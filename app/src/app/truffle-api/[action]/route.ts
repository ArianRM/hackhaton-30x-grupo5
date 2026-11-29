import { z } from "zod";
import { answerCase } from "@/lib/gemini-case";
import { solClient, speechResponse } from "@/lib/sol-client";
import { AssistantError, assistantFailure, authorize, clearSessionCookie, configuredAccess, consume, privateJson, readJson, sameOrigin, session, unlock, renewSession } from "@/lib/assistant-security";

export const maxDuration=60;
type Context={params:Promise<{action:string}>};
const querySchema=z.object({prompt:z.string().trim().min(1).max(1800),connected:z.array(z.enum(["whatsapp","gmail","drive","slack","calendario","llamadas","reishi"])).max(7),history:z.array(z.object({role:z.enum(["user","assistant"]),text:z.string().max(1500)})).max(6).default([]),approval:z.enum(["draft","pending","approved","rejected"]).default("draft")}).strict();
function valid<T>(schema:z.ZodType<T>,input:unknown):T{const result=schema.safeParse(input);if(!result.success)throw new AssistantError(400,"Revisa el contenido: no cumple los límites de esta demo.");return result.data}

/** This first-party route intentionally lives outside /api, whose legacy routes proxy to the team's backend. */
export async function GET(req:Request,{params}:Context){
  try{
    sameOrigin(req);const {action}=await params;
    if(action==="status"){const cookie=renewSession(req);return privateJson({authenticated:!!session(req),configured:configuredAccess(),voice:configuredAccess()&&!!process.env.SOL_API_KEY,chat:configuredAccess()&&!!process.env.GEMINI_API_KEY},200,cookie?{"Set-Cookie":cookie}:{})}
    if(action!=="voices")return privateJson({error:"No encontrado"},404);
    const id=authorize(req);consume(`${id}:catalog`,1,15);
    const {voices}=await solClient().voices.list();
    return privateJson({voices:voices.slice(0,100).map(v=>({id:v.id,name:v.name,country:v.country,isDefault:v.id===process.env.SOL_VOICE_ID||(!process.env.SOL_VOICE_ID&&v.is_default)}))});
  }catch(error){return assistantFailure(error)}
}
export async function POST(req:Request,{params}:Context){
  try{
    const {action}=await params;
    if(action==="session"){
      const {code}=valid(z.object({code:z.string().min(1).max(256)}).strict(),await readJson(req,1500));
      return privateJson({authenticated:true},200,{"Set-Cookie":unlock(req,code)});
    }
    const id=authorize(req);consume("assistant:global",1,60,60_000);
    if(action==="question"){
      const input=valid(querySchema,await readJson(req,18000));consume(`${id}:question`,1,24);
      const abort=new AbortController();req.signal.addEventListener("abort",()=>abort.abort(),{once:true});
      const encoder=new TextEncoder();
      const stream=new ReadableStream<Uint8Array>({
        async start(controller){
          const emit=(event:unknown)=>{if(!abort.signal.aborted)controller.enqueue(encoder.encode(JSON.stringify(event)+"\n"))};
          try{emit({type:"start"});const answer=await answerCase(input,abort.signal,text=>emit({type:"replace",text}));emit({type:"replace",text:answer.text});emit({type:"done"})}
          catch(error){if(!abort.signal.aborted){const failure=await assistantFailure(error).json();emit({type:"error",message:failure.error})}}
          finally{if(!abort.signal.aborted)controller.close()}
        },
        cancel(){abort.abort()},
      });
      return new Response(stream,{headers:{"Content-Type":"application/x-ndjson; charset=utf-8","Cache-Control":"private, no-store, no-transform","X-Accel-Buffering":"no","X-Content-Type-Options":"nosniff"}});
    }
    if(action==="live"){
      consume(`${id}:transcription`,1,6);
      const live=await solClient().live.createSession({model:"sol-transcribe-v1",language:"es"},{signal:req.signal});
      const url=new URL(live.url);
      if(url.protocol!=="wss:"||url.username||url.password||live.audio_format?.sample_rate!==16000||live.audio_format?.encoding!=="pcm_s16le"||live.audio_format?.channels!==1)throw new AssistantError(502,"La sesión de voz no es compatible.");
      return privateJson({url:live.url,token:live.token,maxSeconds:Math.min(45,live.max_seconds)});
    }
    if(action==="speech"){
      const input=valid(z.object({text:z.string().trim().min(1).refine(v=>Array.from(v).length<=2800),voiceId:z.string().trim().min(1).max(128).optional()}).strict(),await readJson(req,13000));
      consume(`${id}:speech-characters`,Array.from(input.text).length,9000);
      return await speechResponse(input.text,input.voiceId,req.signal);
    }
    if(action==="transcribe"){
      if(Number(req.headers.get("content-length")||0)>3_200_000)throw new AssistantError(413,"La grabación es demasiado grande. Graba una pregunta más breve.");
      const form=await req.formData(),file=form.get("file"),duration=Number(form.get("duration")),operation=String(form.get("operationId")||"");
      if(!(file instanceof File)||!file.size||file.size>3_000_000||!Number.isFinite(duration)||duration<=0||duration>46||!/^[-\w]{16,64}$/.test(operation))throw new AssistantError(400,"Graba una pregunta de hasta 45 segundos.");
      const mime=file.type.split(";")[0],header=new Uint8Array(await file.slice(0,12).arrayBuffer());
      const webm=header[0]===0x1a&&header[1]===0x45&&header[2]===0xdf&&header[3]===0xa3;
      const wav=Buffer.from(header.slice(0,4)).toString()==="RIFF"&&Buffer.from(header.slice(8,12)).toString()==="WAVE";
      const mp4=Buffer.from(header.slice(4,8)).toString()==="ftyp";
      if(!((mime==="audio/webm"&&webm)||(mime==="audio/wav"&&wav)||((mime==="audio/mp4"||mime==="audio/x-m4a")&&mp4)))throw new AssistantError(400,"El formato de la grabación no es compatible.");
      consume(`${id}:transcription`,1,6);
      // The same operation key can recover a failed network request; the UI never retries a billable operation automatically.
      const result=await solClient().transcriptions.create({file,model:"sol-transcribe-v1",language:"es",transcription_style:"clean"},{signal:req.signal,idempotencyKey:operation});
      if(!result.text?.trim())throw new AssistantError(422,"No se reconoció una pregunta. Intenta hablar más cerca del micrófono.");
      if(result.text.length>1800)throw new AssistantError(413,"La transcripción es demasiado larga para una pregunta. Graba una versión más breve.");
      return privateJson({text:result.text});
    }
    return privateJson({error:"No encontrado"},404);
  }catch(error){
    return assistantFailure(error);
  }
}
export async function DELETE(req:Request){try{authorize(req);return privateJson({authenticated:false},200,{"Set-Cookie":clearSessionCookie})}catch(error){return assistantFailure(error)}}
