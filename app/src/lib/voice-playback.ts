"use client";
import { hasMobileAudio, playMobileAudio } from "./mobile-audio";

type PlaybackState="loading"|"speaking"|"tap-to-play";
const abortError=()=>new DOMException("Reproducción detenida","AbortError");
/** Continuous MP3 stream through MediaSource where supported; buffered playback is the explicit fallback. */
export async function playSpeech(text:string,voiceId:string|undefined,audio:HTMLAudioElement,signal:AbortSignal,onState:(s:PlaybackState)=>void){
  onState("loading");
  const response=await fetch("/truffle-api/speech",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text,voiceId}),signal});
  if(!response.ok){if(response.status===401)window.dispatchEvent(new Event("mycelium:assistant-unlock"));const data=await response.json().catch(()=>({}));throw new Error(data.error||"No pude preparar la voz.")}
  if(!response.headers.get("content-type")?.startsWith("audio/mpeg"))throw new Error("No se recibió audio compatible.");
  if(hasMobileAudio()){const bytes=await response.arrayBuffer();signal.throwIfAborted();if(!bytes.byteLength)throw new Error("El proveedor devolvió un audio vacío.");await playMobileAudio(bytes,audio,signal,onState);return}
  let url:string|undefined;
  const ended=new Promise<void>((resolve,reject)=>{
    audio.onended=()=>resolve();audio.onerror=()=>reject(new Error("El audio se interrumpió. Puedes volver a escucharlo manualmente."));
    signal.addEventListener("abort",()=>{audio.pause();reject(abortError())},{once:true});
  });
  // Attach a rejection handler immediately while the network/SourceBuffer are still loading.
  void ended.catch(()=>{});
  const start=async()=>{try{await audio.play();onState("speaking")}catch(e){if(e instanceof DOMException&&e.name==="NotAllowedError")onState("tap-to-play");else throw e}};
  try{
    if(typeof MediaSource!=="undefined"&&MediaSource.isTypeSupported("audio/mpeg")&&response.body){
      const media=new MediaSource();url=URL.createObjectURL(media);audio.src=url;
      await new Promise<void>((resolve,reject)=>{media.addEventListener("sourceopen",()=>resolve(),{once:true});signal.addEventListener("abort",()=>reject(abortError()),{once:true})});
      const buffer=media.addSourceBuffer("audio/mpeg"),reader=response.body.getReader();let started=false;
      try{for(;;){signal.throwIfAborted();const chunk=await reader.read();if(chunk.done)break;
        await new Promise<void>((resolve,reject)=>{
          const done=()=>{cleanup();resolve()},fail=()=>{cleanup();reject(new Error("El navegador no pudo reproducir el flujo de voz."))},abort=()=>{cleanup();reject(abortError())};
          const cleanup=()=>{buffer.removeEventListener("updateend",done);buffer.removeEventListener("error",fail);signal.removeEventListener("abort",abort)};
          buffer.addEventListener("updateend",done,{once:true});buffer.addEventListener("error",fail,{once:true});signal.addEventListener("abort",abort,{once:true});
          try{buffer.appendBuffer(new Uint8Array(chunk.value).buffer)}catch(e){cleanup();reject(e)}
        });
        if(!started){started=true;await start()}
      }
      if(!started)throw new Error("El proveedor devolvió un audio vacío.");
      if(media.readyState==="open")media.endOfStream();
      }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
    }else{
      const blob=await response.blob();signal.throwIfAborted();if(!blob.size)throw new Error("El proveedor devolvió un audio vacío.");
      url=URL.createObjectURL(blob);audio.src=url;await start();
    }
    await ended;
  }finally{audio.onended=null;audio.onerror=null;audio.pause();audio.removeAttribute("src");audio.load();if(url)URL.revokeObjectURL(url)}
}
