// Explicit server/build-only smoke check. Never runs on a normal build or from a public HTTP route.
// Output contains statuses only: no credentials, raw provider errors, transcripts or customer data.
import { Sol } from "buildsol";
import { GoogleGenAI } from "@google/genai";
import { mkdir, writeFile } from "node:fs/promises";

if(process.env.RUN_CONVERSATION_CHECKS==="1"){
  await import("./check-conversation-providers.mjs");
  process.exit(0);
}
if(process.env.RUN_PRIVATE_PROVIDER_CHECKS!=="1")process.exit(0);
const report={accessCodeValid:(process.env.ASSISTANT_ACCESS_CODE?.length??0)>=16};
const failure=e=>({ok:false,status:typeof e?.status==="number"?e.status:null,kind:e?.name==="AbortError"?"timeout":"provider_error"});
let audio;
if(process.env.SOL_API_KEY){
  const sol=new Sol({apiKey:process.env.SOL_API_KEY,maxRetries:0,timeoutMs:30_000});
  try{
    audio=await sol.speech.create({text:"Hola, soy Truffle.",output_format:"mp3",speed:1,voice_id:process.env.SOL_VOICE_ID||undefined});
    const bytes=audio.content,mp3=(bytes[0]===73&&bytes[1]===68&&bytes[2]===51)||Array.from(bytes.slice(0,1500)).some((v,i,a)=>v===255&&(a[i+1]&224)===224);
    report.speech={ok:mp3&&bytes.length>100,bytes:bytes.length,contentType:audio.headers.get("content-type"),requestId:audio.requestId};
  }catch(e){report.speech=failure(e)}
  if(audio?.content?.length&&report.speech?.ok){
    try{const text=await sol.transcriptions.create({file:{data:audio.content,filename:"truffle-check.mp3",contentType:"audio/mpeg"},model:"sol-transcribe-v1",language:"es"},{idempotencyKey:"mycelium-check-"+crypto.randomUUID()});report.transcription={ok:!!text.text?.trim(),recognizedTruffle:/truf|truff|truffle/i.test(text.text||"")}}
    catch(e){report.transcription=failure(e)}
  }
}else report.speech={ok:false,kind:"missing_configuration"};
if(process.env.GEMINI_API_KEY){
  try{
    const ai=new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
    const result=await ai.interactions.create({model:process.env.GEMINI_MODEL||"gemini-3.5-flash-lite",store:false,input:"En una demo ficticia de Casa Verde responde con reply igual a Listo, inScope true, hypothetical true y citations vacío.",generation_config:{max_output_tokens:120},response_format:{type:"text",mime_type:"application/json",schema:{type:"object",properties:{inScope:{type:"boolean"},reply:{type:"string"},hypothetical:{type:"boolean"},citations:{type:"array",items:{type:"string"}}},required:["inScope","reply","hypothetical","citations"],additionalProperties:false}}},{timeout_ms:20_000,retries:{strategy:"none"}});
    const parsed=JSON.parse(result.output_text||"{}");report.gemini={ok:typeof parsed.reply==="string"&&!!parsed.reply.trim(),structuredOutput:true,model:process.env.GEMINI_MODEL||"gemini-3.5-flash-lite"};
  }catch(e){report.gemini=failure(e)}
}else report.gemini={ok:false,kind:"missing_configuration"};
await mkdir(".voice-check",{recursive:true});
await writeFile(".voice-check/report.json",JSON.stringify(report));
console.log("PRIVATE_PROVIDER_CHECK "+JSON.stringify(report));
