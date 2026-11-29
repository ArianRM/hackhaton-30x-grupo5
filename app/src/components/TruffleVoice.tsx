"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSpeech } from "@/lib/voice-playback";
import { speechChunks, speechText } from "@/lib/truffle-speech";

type Status={authenticated:boolean;configured:boolean;voice:boolean;chat:boolean};
type Voice={id:string;name:string;country:string;isDefault:boolean};
const off:Status={authenticated:false,configured:false,voice:false,chat:false};
function Mic(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 10v2a6 6 0 0 0 12 0v-2M12 18v3m-3 0h6"/></svg>}
const aborted=(e:unknown)=>e instanceof DOMException&&e.name==="AbortError";

export default function TruffleVoice({answer,onTranscript,busy}:{answer?:{id:string;text:string};onTranscript:(text:string)=>void;busy:boolean}){
  const [status,setStatus]=useState(off),[panel,setPanel]=useState(false),[dialog,setDialog]=useState(false),[code,setCode]=useState(""),[unlocking,setUnlocking]=useState(false);
  const [error,setError]=useState(""),[recording,setRecording]=useState(false),[transcribing,setTranscribing]=useState(false),[autoSpeak,setAutoSpeak]=useState(false);
  const [playback,setPlayback]=useState<"idle"|"loading"|"speaking"|"tap-to-play">("idle"),[voices,setVoices]=useState<Voice[]>([]),[voiceId,setVoiceId]=useState("");
  const mounted=useRef(true),audio=useRef<HTMLAudioElement|null>(null),speechAbort=useRef<AbortController|null>(null),transcriptAbort=useRef<AbortController|null>(null),lastSpoken=useRef("");
  const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),discard=useRef(false),requestRunning=useRef(false);
  const stopSpeech=useCallback(()=>{speechAbort.current?.abort();speechAbort.current=null;audio.current?.pause();if(mounted.current)setPlayback("idle");delete document.documentElement.dataset.truffleSpeaking},[]);
  const refresh=useCallback(async()=>{try{const r=await fetch("/truffle-api/status",{cache:"no-store"});const s:Status=r.ok?await r.json():off;if(mounted.current)setStatus(s);return s}catch{return off}},[]);
  useEffect(()=>{
    mounted.current=true;
    const initTimer=setTimeout(()=>{if(mounted.current){void refresh();setAutoSpeak(sessionStorage.getItem("mycelium.voice.enabled")==="1");setVoiceId(localStorage.getItem("mycelium.sol.voice")||"")}},0);
    const open=()=>{setDialog(true);setPanel(false);void refresh()};window.addEventListener("mycelium:assistant-unlock",open);
    const hide=()=>{if(document.hidden){transcriptAbort.current?.abort();discard.current=true;if(recorder.current?.state==="recording")recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());stopSpeech()}};document.addEventListener("visibilitychange",hide);
    return()=>{mounted.current=false;clearTimeout(initTimer);window.removeEventListener("mycelium:assistant-unlock",open);document.removeEventListener("visibilitychange",hide);discard.current=true;if(timer.current)clearTimeout(timer.current);if(recorder.current){recorder.current.onstop=null;if(recorder.current.state!=="inactive")recorder.current.stop()}stream.current?.getTracks().forEach(t=>t.stop());transcriptAbort.current?.abort();stopSpeech()};
  },[refresh,stopSpeech]);
  useEffect(()=>{if(playback==="speaking")document.documentElement.dataset.truffleSpeaking="true";else delete document.documentElement.dataset.truffleSpeaking;return()=>{delete document.documentElement.dataset.truffleSpeaking}},[playback]);
  useEffect(()=>{if(!panel||!status.authenticated||!status.voice)return;let alive=true;fetch("/truffle-api/voices").then(async r=>{if(!r.ok)return;const data=await r.json();if(alive)setVoices(data.voices??[])}).catch(()=>{});return()=>{alive=false}},[panel,status.authenticated,status.voice]);

  const speak=useCallback(async(text:string)=>{
    stopSpeech();setError("");const readable=speechText(text);
    if(!readable)return;
    if(Array.from(readable).length>9000){setError("La respuesta es demasiado extensa para leerla completa en esta sesión. Pide una versión más breve.");return}
    const controller=new AbortController();speechAbort.current=controller;const player=new Audio();audio.current=player;
    try{for(const part of speechChunks(readable)){controller.signal.throwIfAborted();await playSpeech(part,voiceId||undefined,player,controller.signal,state=>{if(mounted.current)setPlayback(state)})}}
    catch(e){if(!aborted(e)&&mounted.current)setError(e instanceof Error?e.message:"No pude reproducir la voz.")}
    finally{if(speechAbort.current===controller){speechAbort.current=null;if(mounted.current)setPlayback("idle");delete document.documentElement.dataset.truffleSpeaking}}
  },[stopSpeech,voiceId]);
  useEffect(()=>{
    if(!answer){stopSpeech();lastSpoken.current="";return}
    if(!autoSpeak||!status.authenticated||!status.voice||answer.id===lastSpoken.current)return;
    lastSpoken.current=answer.id;void speak(answer.text);
  },[answer,autoSpeak,status.authenticated,status.voice,speak,stopSpeech]);

  const unlock=async()=>{
    if(unlocking)return;setUnlocking(true);setError("");
    try{const r=await fetch("/truffle-api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});const data=await r.json();if(!r.ok)throw new Error(data.error||"No pude activar la sesión.");await refresh();setDialog(false);setPanel(true);setAutoSpeak(true);sessionStorage.setItem("mycelium.voice.enabled","1")}
    catch(e){setError(e instanceof Error?e.message:"No pude activar la sesión.")}
    finally{setCode("");setUnlocking(false)}
  };
  const finishRecording=(cancel=false)=>{discard.current=cancel;if(timer.current)clearTimeout(timer.current);if(recorder.current?.state==="recording")recorder.current.stop()};
  const record=async()=>{
    if(requestRunning.current||recording||transcribing)return;
    if(!status.authenticated){setDialog(true);return}
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined"){setError("Este navegador no permite grabar aquí. Usa Chrome, Edge o Safari actualizado, o escribe tu pregunta.");return}
    stopSpeech();setError("");requestRunning.current=true;discard.current=false;
    try{
      const media=await navigator.mediaDevices.getUserMedia({audio:true});if(!mounted.current||document.hidden){media.getTracks().forEach(t=>t.stop());return}stream.current=media;
      const mime=["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(m=>MediaRecorder.isTypeSupported(m));if(!mime)throw new Error("El navegador no tiene un formato de grabación compatible.");
      const rec=new MediaRecorder(media,{mimeType:mime,audioBitsPerSecond:64000});recorder.current=rec;const chunks:Blob[]=[];let bytes=0;const started=performance.now();
      rec.ondataavailable=e=>{if(e.data.size){bytes+=e.data.size;if(bytes>3_000_000){discard.current=true;setError("La grabación es demasiado grande. Intenta una pregunta más breve.");if(rec.state==="recording")rec.stop()}else chunks.push(e.data)}};
      rec.onerror=()=>{discard.current=true;setError("La grabación se interrumpió. No se envió audio.");if(rec.state==="recording")rec.stop()};
      rec.onstop=async()=>{
        if(timer.current)clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());stream.current=null;recorder.current=null;
        if(!mounted.current)return;setRecording(false);requestRunning.current=false;if(discard.current)return;
        const blob=new Blob(chunks,{type:mime});if(!blob.size){setError("No se grabó audio.");return}
        const controller=new AbortController();transcriptAbort.current=controller;setTranscribing(true);
        try{const form=new FormData();form.set("file",blob,mime.startsWith("audio/mp4")?"pregunta.m4a":"pregunta.webm");form.set("duration",String(Math.min(45,(performance.now()-started)/1000)));form.set("operationId",crypto.randomUUID());
          const r=await fetch("/truffle-api/transcribe",{method:"POST",body:form,signal:controller.signal}),data=await r.json();if(!r.ok){if(r.status===401)window.dispatchEvent(new Event("mycelium:assistant-unlock"));throw new Error(data.error||"No pude transcribir la pregunta.")}
          if(mounted.current){onTranscript(data.text);setPanel(false)}
        }catch(e){if(!aborted(e)&&mounted.current)setError(e instanceof Error?e.message:"No pude transcribir el audio.")}
        finally{transcriptAbort.current=null;if(mounted.current)setTranscribing(false)}
      };
      rec.start(500);setRecording(true);timer.current=setTimeout(()=>finishRecording(),45_000);
    }catch(e){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(mounted.current)setError(e instanceof DOMException&&e.name==="NotAllowedError"?"No se permitió usar el micrófono. Puedes habilitarlo en tu navegador o escribir la pregunta.":e instanceof Error?e.message:"No pude abrir el micrófono.")}
    finally{if(!recorder.current)requestRunning.current=false}
  };

  const active=recording||transcribing;
  return <>
    <button type="button" className={`truffle-mic-dock ${active?"is-recording":""}`} onClick={()=>recording?finishRecording():setPanel(!panel)} aria-label={recording?"Terminar grabación":"Opciones de voz de Truffle"} aria-expanded={panel} disabled={(busy&&!recording)||transcribing}><Mic/></button>
    {panel&&<section className="truffle-voice-panel" aria-label="Voz de Truffle">
      <header><strong>La voz de Truffle</strong><button type="button" onClick={()=>setPanel(false)} aria-label="Cerrar opciones de voz">×</button></header>
      {!status.configured||(!status.voice&&!status.chat)?<p>La voz y las respuestas privadas todavía no están activadas. Puedes seguir usando el chat escrito del recorrido.</p>:!status.authenticated?<><p>Activa tu sesión privada para hablar con Truffle y usar las respuestas adicionales.</p><button type="button" className="btn-cta" onClick={()=>{setDialog(true);setPanel(false)}}>Activar voz e IA</button></>:<>
        <label className="truffle-voice-switch"><input type="checkbox" checked={autoSpeak} disabled={!status.voice} onChange={e=>{setAutoSpeak(e.target.checked);sessionStorage.setItem("mycelium.voice.enabled",e.target.checked?"1":"0");if(!e.target.checked)stopSpeech()}}/>Escuchar respuestas</label>
        {status.voice&&<><label className="truffle-voice-select">Voz del personaje<select value={voiceId} onChange={e=>{stopSpeech();setVoiceId(e.target.value);localStorage.setItem("mycelium.sol.voice",e.target.value)}}><option value="">Voz configurada de Truffle</option>{voices.map(v=><option key={v.id} value={v.id}>{v.name}{v.country?` · ${v.country}`:""}</option>)}</select></label>
        <button type="button" className="btn-cta" disabled={transcribing||busy} onClick={()=>recording?finishRecording():void record()}>{recording?"Terminar y transcribir":transcribing?"Transcribiendo…":"Grabar pregunta"}</button><small>Hasta 45 segundos. Revisa el texto antes de enviarlo.</small></>}
        <button type="button" className="truffle-lock" onClick={async()=>{stopSpeech();finishRecording(true);transcriptAbort.current?.abort();await fetch("/truffle-api/session",{method:"DELETE"});setStatus(s=>({...s,authenticated:false}));setAutoSpeak(false);sessionStorage.removeItem("mycelium.voice.enabled")}}>Cerrar sesión privada</button>
      </>}
      {error&&<p role="alert">{error}</p>}
    </section>}
    <div className="truffle-voice-status" role="status" aria-live="polite">
      {recording?<><span className="voice-record-dot"/>Grabando tu pregunta… <button type="button" onClick={()=>finishRecording(true)}>Cancelar</button></>:transcribing?<>Transcribiendo al terminar la grabación… <button type="button" onClick={()=>transcriptAbort.current?.abort()}>Cancelar</button></>:playback!=="idle"?<><span>{playback==="loading"?"Preparando la voz…":playback==="tap-to-play"?"La voz está lista":"Truffle está hablando"}</span>{playback==="tap-to-play"&&<button type="button" onClick={()=>{void audio.current?.play().then(()=>setPlayback("speaking")).catch(()=>setError("No pude iniciar el audio. Toca Escuchar para intentarlo de nuevo."))}}>Reproducir</button>}<button type="button" onClick={stopSpeech}>Detener</button></>:answer&&status.authenticated&&status.voice?<button type="button" onClick={()=>void speak(answer.text)}>Escuchar respuesta</button>:null}
      {error&&!panel&&!dialog&&<span className="truffle-voice-error">{error}</span>}
    </div>
    {dialog&&createPortal(<div className="truffle-access-backdrop" onClick={()=>setDialog(false)}><section className="truffle-access-dialog" role="dialog" aria-modal="true" aria-label="Activar voz e IA privadas" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==="Escape")setDialog(false);if(e.key==="Tab"){const nodes=e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input');const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}}}>
      <button type="button" className="truffle-access-close" onClick={()=>{setCode("");setDialog(false)}} aria-label="Cerrar activación">×</button><span className="eyebrow">Truffle · Sesión privada</span><h2>Hablemos de tus clientes.</h2>
      {status.configured&&(status.voice||status.chat)?<form onSubmit={e=>{e.preventDefault();e.stopPropagation();void unlock()}}><p>Introduce tu código de acceso. Las claves del servicio permanecen en el servidor.</p><label>Código privado<input ref={el=>el?.focus()} type="password" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)} maxLength={256}/></label><button className="btn-cta" disabled={unlocking||!code}>{unlocking?"Activando…":"Activar voz e IA"}</button><small>La sesión dura una hora. La grabación requiere permiso del micrófono.</small></form>:<p>Esta función todavía no está activada para la demo. Los recorridos preparados siguen disponibles.</p>}
      {error&&<p role="alert">{error}</p>}
    </section></div>,document.body)}
  </>;
}
