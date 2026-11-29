"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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
  const [status,setStatus]=useState(off),[error,setError]=useState("");
  const [voiceId,setVoiceId]=useState("");
  const [phase,setPhase]=useState<"idle"|"starting"|"listening"|"finishing">("idle");
  const [playback,setPlayback]=useState<"idle"|"loading"|"speaking"|"tap-to-play">("idle");
  const mounted=useRef(true),audio=useRef<HTMLAudioElement|null>(null),speechAbort=useRef<AbortController|null>(null),dictationAbort=useRef<AbortController|null>(null),lastSpoken=useRef(answer?.id??"");
  const originalDraft=useRef("");
  const stopSpeech=useCallback(()=>{speechAbort.current?.abort();speechAbort.current=null;audio.current?.pause();if(mounted.current)setPlayback("idle");delete document.documentElement.dataset.truffleSpeaking},[]);
  const refresh=useCallback(async()=>{try{const r=await fetch("/truffle-api/status",{cache:"no-store"});const s:Status=r.ok?await r.json():off;if(mounted.current)setStatus(s);return s}catch{return off}},[]);
  useEffect(()=>{
    mounted.current=true;const init=setTimeout(()=>{void refresh();setVoiceId(localStorage.getItem("mycelium.sol.voice")||"")},0);

    const hide=()=>{if(document.hidden){dictationAbort.current?.abort();stopSpeech()}};document.addEventListener("visibilitychange",hide);
    return()=>{mounted.current=false;clearTimeout(init);document.removeEventListener("visibilitychange",hide);dictationAbort.current?.abort();stopSpeech();releaseMobileAudio()};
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

  const startListening=async()=>{
    if(dictationAbort.current||busy)return;
    primeMobileAudio();
    if(status.configured&&!status.voice){setError("La escucha todavía no está disponible.");return}
    stopSpeech();setError("");const controller=new AbortController();dictationAbort.current=controller;originalDraft.current=draftText;onListeningChange(true);
    const prefix=draftText.trim();const combine=(text:string)=>prefix?`${prefix} ${text}`:text;
    try{await dictate(controller.signal,{onPhase:value=>{if(mounted.current)setPhase(value)},onText:text=>{if(mounted.current)onInterim(combine(text))},onFinal:text=>{if(mounted.current)onFinal(combine(text))}})}
    catch(e){if(mounted.current){if(aborted(e))onInterim(originalDraft.current);else setError(e instanceof DOMException&&e.name==="NotAllowedError"?"Permite el micrófono en tu navegador para hablar con Truffle.":e instanceof Error?e.message:"No pude escuchar la pregunta.")}}
    finally{if(dictationAbort.current===controller){dictationAbort.current=null;if(mounted.current){setPhase("idle");onListeningChange(false)}}}
  };
  return <>
    <button type="button" className={`truffle-mic-dock ${phase!=="idle"?"is-recording":""}`} onClick={()=>dictationAbort.current?dictationAbort.current.abort():void startListening()} aria-label={phase!=="idle"?"Cancelar escucha":"Hablar con Truffle"} aria-pressed={phase!=="idle"} disabled={busy&&phase==="idle"}><Mic/></button>
    <div className="truffle-voice-status" role="status" aria-live="polite">
      {phase!=="idle"?<><span className="voice-record-dot"/>{phase==="starting"?"Conectando micrófono…":phase==="listening"?"Escuchando… se enviará al terminar de hablar":"Terminando tu pregunta…"}<button type="button" onClick={()=>dictationAbort.current?.abort()}>Cancelar</button></>:playback!=="idle"?<><span>{playback==="loading"?"Preparando la voz…":playback==="tap-to-play"?"La voz está lista":"Truffle está hablando"}</span>{playback==="tap-to-play"&&<button type="button" onClick={()=>{if(audio.current)void resumePreparedAudio(audio.current).catch(()=>setError("Toca de nuevo para reproducir el audio."))}}>Reproducir</button>}<button type="button" onClick={stopSpeech}>Detener voz</button></>:answer?.voice&&status.authenticated&&status.voice?<button type="button" onClick={()=>{primeMobileAudio();void speak(answer.text)}}>Escuchar otra vez</button>:null}
      {error&&<span className="truffle-voice-error">{error}</span>}
    </div>
  </>;
}
