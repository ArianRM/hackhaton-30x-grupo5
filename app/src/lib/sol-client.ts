import "server-only";
import { Sol } from "buildsol";
import { AssistantError } from "./assistant-security";

/** Only server routes import this module. No API keys, references or provider URLs come from the browser. */
export function solClient(){
  if(!process.env.SOL_API_KEY)throw new AssistantError(503,"La voz de Truffle aún no está disponible en esta demo.");
  return new Sol({apiKey:process.env.SOL_API_KEY,timeoutMs:45_000,maxRetries:0});
}

export async function speechResponse(text:string,voiceId:string|undefined,signal:AbortSignal){
  const audio=await solClient().speech.stream({text,speed:1,output_format:"mp3",voice_id:voiceId||process.env.SOL_VOICE_ID||undefined,instruction:"Habla en español latinoamericano con tono cálido, cercano y profesional. Eres Truffle, un asistente comercial. Lee solamente el texto indicado."},{signal});
  const type=audio.headers.get("content-type")?.split(";")[0];
  if(type!=="audio/mpeg"){await audio.close();throw new AssistantError(502,"El proveedor no devolvió audio MP3 válido.")}
  const iterator=audio[Symbol.asyncIterator]();
  const stream=new ReadableStream<Uint8Array>({
    async pull(controller){try{const result=await iterator.next();if(result.done){controller.close();await audio.close()}else controller.enqueue(result.value)}catch{controller.error(new Error("El flujo de voz se interrumpió."));await audio.close()}},
    async cancel(){await iterator.return(undefined);await audio.close()},
  });
  const headers=new Headers({"Content-Type":"audio/mpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"});
  for(const key of ["X-Request-Id","X-Characters","X-Sample-Rate","X-Voice-Id","X-Model-Version","X-Sol-Warning"]){const value=audio.headers.get(key);if(value)headers.set(key,value)}
  return new Response(stream,{headers});
}
