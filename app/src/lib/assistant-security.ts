import "server-only";
import { createHash, createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export class AssistantError extends Error {
  constructor(public status:number,message:string,public retryAfter?:number){super(message)}
}
const COOKIE="mycelium_assistant";
const HOUR=3600_000;
const SESSION_MS=30*24*HOUR;
const buckets=new Map<string,{used:number;until:number}>();
export function configuredAccess(){return (process.env.ASSISTANT_ACCESS_CODE?.length??0)>=16}
function signingKey(){return createHash("sha256").update(process.env.ASSISTANT_SESSION_SECRET||`${process.env.ASSISTANT_ACCESS_CODE}\0${process.env.SOL_API_KEY||process.env.GEMINI_API_KEY||""}`).digest()}
function signature(value:string){return createHmac("sha256",signingKey()).update(value).digest("base64url")}
function equals(a:string,b:string){const x=createHash("sha256").update(a).digest(),y=createHash("sha256").update(b).digest();return timingSafeEqual(x,y)}

/** Per-session limits are per warm server instance, not a distributed quota or provider spending cap. */
export function consume(key:string,amount:number,limit:number,windowMs=HOUR){
  const now=Date.now();
  if(buckets.size>4000){for(const [k,b]of buckets)if(b.until<=now)buckets.delete(k);if(buckets.size>4000)throw new AssistantError(429,"La demo está ocupada. Intenta más tarde.",60)}
  const old=buckets.get(key),bucket=old&&old.until>now?old:{used:0,until:now+windowMs};
  if(bucket.used+amount>limit)throw new AssistantError(429,"Alcanzaste el límite de esta sesión. Espera antes de continuar.",Math.ceil((bucket.until-now)/1000));
  bucket.used+=amount;buckets.set(key,bucket);
}
export function sameOrigin(req:Request){
  const origin=req.headers.get("origin"),site=req.headers.get("sec-fetch-site");
  if(site==="cross-site"||(origin&&origin!==new URL(req.url).origin)||(req.method==="POST"&&!origin))throw new AssistantError(403,"Esta operación debe iniciarse desde la plataforma.");
}
export function session(req:Request):string|null{
  if(!configuredAccess())return null;
  const token=req.headers.get("cookie")?.split(";").map(s=>s.trim()).find(s=>s.startsWith(COOKIE+"="))?.slice(COOKIE.length+1);
  if(!token||token.length>600)return null;
  const [payload,sig]=token.split(".");if(!payload||!sig||!equals(sig,signature(payload)))return null;
  try{const value=JSON.parse(Buffer.from(payload,"base64url").toString()) as {id?:string;exp?:number};return typeof value.id==="string"&&typeof value.exp==="number"&&value.exp>Date.now()?value.id:null}catch{return null}
}
export function authorize(req:Request){
  sameOrigin(req);
  if(!configuredAccess())throw new AssistantError(503,"La voz y la IA privadas todavía no están activadas para esta demo.");
  const id=session(req);if(!id)throw new AssistantError(401,"Activa voz e IA con tu código privado para continuar.");return id;
}
export function unlock(req:Request,code:string){
  sameOrigin(req);if(!configuredAccess())throw new AssistantError(503,"La voz y la IA privadas todavía no están activadas.");
  const ip=req.headers.get("x-forwarded-for")?.split(",")[0].trim()||"local";
  consume(`unlock:${ip}`,1,6,10*60_000);
  if(!equals(code,process.env.ASSISTANT_ACCESS_CODE!))throw new AssistantError(401,"El código no es correcto.");
  return sessionCookie(req,randomUUID());
}
function sessionCookie(req:Request,id:string){
  const payload=Buffer.from(JSON.stringify({id,exp:Date.now()+SESSION_MS})).toString("base64url");
  return `${COOKIE}=${payload}.${signature(payload)}; Path=/truffle-api; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MS/1000}${new URL(req.url).protocol==="https:"?"; Secure":""}`;
}
export function renewSession(req:Request){const id=session(req);return id?sessionCookie(req,id):undefined}
export const clearSessionCookie=`${COOKIE}=; Path=/truffle-api; HttpOnly; SameSite=Strict; Max-Age=0`;
export async function readJson(req:Request,max=16_000):Promise<unknown>{
  const reader=req.body?.getReader();if(!reader)throw new AssistantError(400,"Falta el contenido.");
  const chunks:Uint8Array[]=[];let size=0;
  try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>max){await reader.cancel();throw new AssistantError(413,"El contenido supera el límite de la demo.")}chunks.push(part.value)}}finally{reader.releaseLock()}
  try{return JSON.parse(Buffer.concat(chunks).toString("utf8"))}catch{throw new AssistantError(400,"El contenido no es válido.")}
}
export function privateJson(value:unknown,status=200,extra:Record<string,string>={}){return Response.json(value,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff",...extra}})}
export function assistantFailure(error:unknown){
  if(error instanceof AssistantError)return privateJson({error:error.message},error.status,error.retryAfter?{"Retry-After":String(error.retryAfter)}:{});
  // Provider responses may contain request payloads or account details; never forward them or log credentials.
  const status=error&&typeof error==="object"&&"status"in error?Number(error.status):0;
  const message=status===402?"Sol no tiene saldo disponible para esta operación. La transcripción usa un saldo distinto al de voz.":status===429?"El proveedor alcanzó su límite. Intenta más tarde.":status===401||status===403?"El proveedor no pudo autorizar esta operación. Revisa su configuración privada.":"No pude completar la operación. Puedes seguir escribiendo y volver a intentarlo.";
  return privateJson({error:message},status===429?429:502,status===429?{"Retry-After":"60"}:{});
}
