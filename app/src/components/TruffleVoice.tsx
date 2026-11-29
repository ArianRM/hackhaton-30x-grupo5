"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { playSpeech } from "@/lib/voice-playback";
import { speechChunks, speechText } from "@/lib/truffle-speech";
import { dictate } from "@/lib/live-dictation";
import { primeMobileAudio, releaseMobileAudio, resumePreparedAudio } from "@/lib/mobile-audio";

type Status={authenticated:boolean;configured:boolean;voice:boolean;chat:boolean};
const off:Status={authenticated:false,configured:false,voice:false,chat:false};
function Mic(){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M6 10v2a6 6 0 0 0 12 0v-2M12 18v3m-3 0h6"/></svg>}
const aborted=(e:unknown)=>e instanceof DOMException&&e.name==="AbortError";
type Props={answer?:{id:string;text:string;voice:boolean};draftText:string;onInterim:(text:string)=>void;onFinal:(text:string)=>void;onListeningChange:(active:boolean)=>void;busy:boolean};

export default function TruffleVoice({answer,draftText,onInterim,onFinal,onListeningChange,busy}:Props){
  const [status,setStatus]=useState(off),[dialog,setDialog]=useState(false),[code,setCode]=useState(""),[unlocking,setUnlocking]=useState(false),[error,setError]=useState("");
  const [voiceId,setVoiceId]=useState("");
  const [phase,setPhase]=useState<"idle"|"starting"|"listening"|"finishing">("idle");
  const [playback,setPlayback]=useState<"idle"|"loading"|"speaking"|"tap-to-play">("idle");
  const mounted=useRef(true),audio=useRef<HTMLAudioElement|null>(null),speechAbort=useRef<AbortController|null>(null),dictationAbort=useRef<AbortController|null>(null),lastSpoken=useRef("");
  const startAfterUnlock=useRef(false),originalDraft=useRef("");
  const stopSpeech=useCallback(()=>{speechAbort.current?.abort();speechAbort.current=null;audio.current?.pause();if(mounted.current)setPlayback("idle");delete document.documentElement.dataset.truffleSpeaking},[]);
  const refresh=useCallback(async()=>{try{const r=await fetch("/truffle-api/status",{cache:"no-store"});const s:Status=r.ok?await r.json():off;if(mounted.current)setStatus(s);return s}catch{return off}},[]);
  useEffect(()=>{
    mounted.current=true;const init=setTimeout(()=>{void refresh();setVoiceId(localStorage.getItem("mycelium.sol.voice")||"")},0);
    const open=()=>{setDialog(true);void refresh()};window.addEventListener("mycelium:assistant-unlock",open);
    const hide=()=>{if(document.hidden){dictationAbort.current?.abort();stopSpeech()}};document.addEventListener("visibilitychange",hide);
    return()=>{mounted.current=false;clearTimeout(init);window.removeEventListener("mycelium:assistant-unlock",open);document.removeEventListener("visibilitychange",hide);dictationAbort.current?.abort();stopSpeech();releaseMobileAudio()};
  },[refresh,stopSpeech]);
  useEffect(()=>{if(playback==="speaking")document.documentElement.dataset.truffleSpeaking="true";else delete document.documentElement.dataset.truffleSpeaking;return()=>{delete document.documentElement.dataset.truffleSpeaking}},[playback]);
  const speak=useCallback(async(text:string)=>{
    stopSpeech();setError("");const readable=speechText(text);if(!readable)return;
    if(Array.from(readable).length>9000){setError("Pide una respuesta más breve para escucharla completa.");return}
    const controller=new AbortController();speechAbort.current=controller;const player=new Audio();audio.current=player;
    const first=speechChunks(readable,300)[0];const rest=Array.from(readable).slice(Array.from(first).length).join("").trim();
    try{for(const part of [first,...speechChunks(rest,900)]){controller.signal.throwIfAborted();await playSpeech(part,voiceId||undefined,player,controller.signal,state=>{if(mounted.current)setPlayback(state)})}}
    catch(e){if(!aborted(e)&&mounted.current)setError(e instanceof Error?e.message:"No pude reproducir la voz.")}
    finally{if(speechAbort.current===controller){speechAbort.current=null;if(mounted.current)setPlayback("idle");delete document.documentElement.dataset.truffleSpeaking}}
  },[stopSpeech,voiceId]);
  useEffect(()=>{
    if(!answer?.voice){stopSpeech();return}
    if(!status.authenticated||!status.voice||answer.id===lastSpoken.current)return;
    lastSpoken.current=answer.id;void speak(answer.text);
  },[answer,status.authenticated,status.voice,speak,stopSpeech]);

  const startListening=async(access=status)=>{
    if(dictationAbort.current||busy)return;
    primeMobileAudio();
    if(!access.authenticated){startAfterUnlock.current=true;setDialog(true);return}
    if(!access.voice){setError("La escucha todavía no está disponible.");return}
    stopSpeech();setError("");const controller=new AbortController();dictationAbort.current=controller;originalDraft.current=draftText;onListeningChange(true);
    const prefix=draftText.trim();const combine=(text:string)=>prefix?`${prefix} ${text}`:text;
    try{await dictate(controller.signal,{onPhase:value=>{if(mounted.current)setPhase(value)},onText:text=>{if(mounted.current)onInterim(combine(text))},onFinal:text=>{if(mounted.current)onFinal(combine(text))}})}
    catch(e){if(mounted.current){if(aborted(e))onInterim(originalDraft.current);else setError(e instanceof DOMException&&e.name==="NotAllowedError"?"Permite el micrófono en tu navegador para hablar con Truffle.":e instanceof Error?e.message:"No pude escuchar la pregunta.")}}
    finally{if(dictationAbort.current===controller){dictationAbort.current=null;if(mounted.current){setPhase("idle");onListeningChange(false)}}}
  };
  const unlock=async()=>{
    if(unlocking)return;setUnlocking(true);setError("");
    primeMobileAudio();
    try{const r=await fetch("/truffle-api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code})});const data=await r.json();if(!r.ok)throw new Error(data.error||"No pude activar la sesión.");const access=await refresh();setDialog(false);if(startAfterUnlock.current){startAfterUnlock.current=false;void startListening(access)}}
    catch(e){setError(e instanceof Error?e.message:"No pude activar la sesión.")}
    finally{setCode("");setUnlocking(false)}
  };
  const closeDialog=()=>{setCode("");setDialog(false);startAfterUnlock.current=false};
  return <>
    <button type="button" className={`truffle-mic-dock ${phase!=="idle"?"is-recording":""}`} onClick={()=>dictationAbort.current?dictationAbort.current.abort():void startListening()} aria-label={phase!=="idle"?"Cancelar escucha":"Hablar con Truffle"} aria-pressed={phase!=="idle"} disabled={busy&&phase==="idle"}><Mic/></button>
    <div className="truffle-voice-status" role="status" aria-live="polite">
      {phase!=="idle"?<><span className="voice-record-dot"/>{phase==="starting"?"Conectando micrófono…":phase==="listening"?"Escuchando… se enviará al terminar de hablar":"Terminando tu pregunta…"}<button type="button" onClick={()=>dictationAbort.current?.abort()}>Cancelar</button></>:playback!=="idle"?<><span>{playback==="loading"?"Preparando la voz…":playback==="tap-to-play"?"La voz está lista":"Truffle está hablando"}</span>{playback==="tap-to-play"&&<button type="button" onClick={()=>{if(audio.current)void resumePreparedAudio(audio.current).catch(()=>setError("Toca de nuevo para reproducir el audio."))}}>Reproducir</button>}<button type="button" onClick={stopSpeech}>Detener voz</button></>:answer?.voice&&status.authenticated&&status.voice?<button type="button" onClick={()=>{primeMobileAudio();void speak(answer.text)}}>Escuchar otra vez</button>:null}
      {error&&!dialog&&<span className="truffle-voice-error">{error}</span>}
    </div>
    {dialog&&createPortal(<div className="truffle-access-backdrop" onClick={()=>closeDialog()}><section className="truffle-access-dialog" role="dialog" aria-modal="true" aria-label="Activar voz e IA privadas" onClick={e=>e.stopPropagation()} onKeyDown={e=>{if(e.key==="Escape")closeDialog();if(e.key==="Tab"){const nodes=e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),input');const first=nodes[0],last=nodes[nodes.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}}}>
      <button type="button" className="truffle-access-close" onClick={()=>{setCode("");closeDialog()}} aria-label="Cerrar activación">×</button><span className="eyebrow">Truffle · Sesión privada</span><h2>Hablemos de tus clientes.</h2>
      {status.configured&&(status.voice||status.chat)?<form onSubmit={e=>{e.preventDefault();e.stopPropagation();void unlock()}}><p>Introduce tu código de acceso. Las claves del servicio permanecen en el servidor.</p><label>Código privado<input ref={el=>el?.focus()} type="password" autoComplete="off" value={code} onChange={e=>setCode(e.target.value)} maxLength={256}/></label><button className="btn-cta" disabled={unlocking||!code}>{unlocking?"Activando…":"Activar voz e IA"}</button><small>Recordaremos este navegador durante 30 días. Solo responde con voz a las preguntas que dictes.</small></form>:<p>Esta función todavía no está activada para la demo. Los recorridos preparados siguen disponibles.</p>}
      {error&&<p role="alert">{error}</p>}
    </section></div>,document.body)}
  </>;
}
