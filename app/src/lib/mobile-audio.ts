"use client";

let context:AudioContext|undefined;
const pending=new WeakMap<HTMLAudioElement,()=>Promise<void>>();
/** Resume on the actual microphone tap, before any network/permission await. */
export function primeMobileAudio(){
  if(!matchMedia("(pointer:coarse)").matches||typeof AudioContext==="undefined")return;
  try{context??=new AudioContext();void context.resume().catch(()=>{});const source=context.createBufferSource();source.buffer=context.createBuffer(1,1,context.sampleRate);source.connect(context.destination);source.start()}catch{/* HTML audio remains available. */}
}
export function releaseMobileAudio(){void context?.close().catch(()=>{});context=undefined}
export async function resumePreparedAudio(audio:HTMLAudioElement){const resume=pending.get(audio);if(resume)await resume();else await audio.play()}
export function hasMobileAudio(){return !!context&&context.state!=="closed"}
/** Reuse the activated audio session on iOS/Android; no new billable request on Play. */
export async function playMobileAudio(bytes:ArrayBuffer,audio:HTMLAudioElement,signal:AbortSignal,onState:(s:"speaking"|"tap-to-play")=>void){
  const ctx=context;if(!ctx)throw new Error("Activa el micrófono para escuchar la respuesta.");
  const buffer=await ctx.decodeAudioData(bytes);signal.throwIfAborted();
  // Recording may interrupt the output session on a phone. Try the already
  // activated context again, with a bounded wait before offering manual Play.
  if(ctx.state!=="running")await new Promise<void>(resolve=>{const timer=setTimeout(resolve,400);void ctx.resume().then(()=>{clearTimeout(timer);resolve()},()=>{clearTimeout(timer);resolve()})});
  signal.throwIfAborted();
  await new Promise<void>((resolve,reject)=>{
    let source:AudioBufferSourceNode|undefined,started=false;
    const clean=()=>{pending.delete(audio);signal.removeEventListener("abort",abort);source?.disconnect()};
    const abort=()=>{source?.stop();clean();reject(new DOMException("Reproducción detenida","AbortError"))};
    const play=async()=>{if(started)return;await ctx.resume();signal.throwIfAborted();if(ctx.state!=="running"){onState("tap-to-play");return}started=true;source=ctx.createBufferSource();source.buffer=buffer;source.connect(ctx.destination);source.onended=()=>{clean();resolve()};source.start();onState("speaking")};
    pending.set(audio,play);signal.addEventListener("abort",abort,{once:true});
    // Never await resume indefinitely on a suspended mobile audio session.
    if(ctx.state!=="running")onState("tap-to-play");else void play().catch(e=>{clean();reject(e)});
  });
}
