// Explicit server-only, one-shot check. Never print credentials, tokens or transcripts.
import { Sol } from "buildsol";
import { GoogleGenAI } from "@google/genai";
if(process.env.RUN_CONVERSATION_CHECKS!=="1")process.exit(0);
const report={},failure=e=>({ok:false,status:typeof e?.status==="number"?e.status:null,kind:e?.name==="AbortError"?"timeout":"provider_error"});
let live;
try{
  const sol=new Sol({apiKey:process.env.SOL_API_KEY,maxRetries:0,timeoutMs:25000});
  const audio=await sol.speech.create({text:"Casa Verde pide ciento veinte kilos.",output_format:"pcm",speed:1,voice_id:process.env.SOL_VOICE_ID||undefined});
  const rate=Number(audio.headers.get("x-sample-rate"));
  if(![16000,24000,44100,48000].includes(rate))throw new Error("unsupported_sample_rate");
  const source=new DataView(audio.content.buffer,audio.content.byteOffset,audio.content.byteLength);
  const count=Math.floor(audio.content.byteLength/2*16000/rate),pcm=new Uint8Array(count*2),view=new DataView(pcm.buffer);
  for(let i=0;i<count;i++)view.setInt16(i*2,source.getInt16(Math.min(Math.floor(i*rate/16000),Math.floor(audio.content.byteLength/2)-1)*2,true),true);
  const signal=AbortSignal.timeout(25000);
  live=await sol.live.connect({language:"es",timeoutMs:15000,signal});
  let transcript="",completed=false,updates=0;
  const receive=(async()=>{for await(const event of live){if(event.type==="error")throw new Error("live_error");if(event.type==="transcript"){transcript=event.text||transcript;updates++}if(event.type==="completed"){transcript=event.text||transcript;completed=true;break}}})();
  for(let offset=0;offset<pcm.length;offset+=3200){await live.sendAudio(pcm.subarray(offset,offset+3200));await new Promise(r=>setTimeout(r,100))}
  await live.stop();await receive;
  report.live={ok:completed&&!!transcript.trim(),updates,pcmBytes:pcm.length,noSpokenInstructions:!/(eres truffle|lee solamente)/i.test(transcript)};
}catch(e){report.live=failure(e)}finally{await live?.close().catch(()=>{})}
try{
  const ai=new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
  const events=await ai.interactions.create({model:process.env.GEMINI_MODEL||"gemini-3.5-flash-lite",store:false,stream:true,input:"Demo ficticia. Historial: Casa Verde pide 120 kg al mes. Pregunta: dame dos ideas más para preparar esa reunión. Devuelve texto breve con inScope true, hypothetical true, reply y citations vacío, en ese orden.",generation_config:{max_output_tokens:250},response_format:{type:"text",mime_type:"application/json",schema:{type:"object",properties:{inScope:{type:"boolean"},hypothetical:{type:"boolean"},reply:{type:"string"},citations:{type:"array",items:{type:"string"}}},required:["inScope","hypothetical","reply","citations"],additionalProperties:false}}},{timeout_ms:25000,retries:{strategy:"none"}});
  let raw="",chunks=0;
  for await(const event of events){if(event.event_type==="error")throw new Error("stream_error");if(event.event_type==="step.delta"&&event.delta.type==="text"){raw+=event.delta.text;chunks++}}
  const answer=JSON.parse(raw);report.geminiStream={ok:chunks>0&&typeof answer.reply==="string"&&!!answer.reply.trim()&&answer.inScope===true,chunks,structuredOutput:true};
}catch(e){report.geminiStream=failure(e)}
console.log("CONVERSATION_PROVIDER_CHECK "+JSON.stringify(report));
if(!report.live?.ok||!report.geminiStream?.ok)process.exitCode=1;
