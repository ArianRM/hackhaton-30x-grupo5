"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Estado } from "./estado";
import { PITCH_TODAY } from "./pitch-config";

const KEY="mycelium.pitch.v1";
const EVENT="mycelium:pitch";
export type PitchState={approval:{status:"draft"|"pending"|"approved"|"rejected";requestedBy?:string;text?:string};team:Estado;completed?:{cliente:string;pendiente:string}[]};
export function emptyPitchState():PitchState{return {approval:{status:"draft"},team:{enviados:[],reactivados:{},reasignados:[],fichas:[]}}}
function raw(){return window.localStorage.getItem(KEY)??""}
function parse(value:string):PitchState{
  try{const s=JSON.parse(value) as PitchState;if(["draft","pending","approved","rejected"].includes(s.approval?.status)&&Array.isArray(s.team?.enviados)&&Array.isArray(s.team?.reasignados)&&Array.isArray(s.team?.fichas)&&s.team?.reactivados)return s}catch{}
  return emptyPitchState();
}
export function readPitchState(){return parse(raw())}
function subscribe(cb:()=>void){window.addEventListener(EVENT,cb);window.addEventListener("storage",cb);return()=>{window.removeEventListener(EVENT,cb);window.removeEventListener("storage",cb)}}
export function usePitchState(){const value=useSyncExternalStore(subscribe,raw,()=>"");return useMemo(()=>parse(value),[value])}
function write(state:PitchState){window.localStorage.setItem(KEY,JSON.stringify(state));window.dispatchEvent(new Event(EVENT));window.dispatchEvent(new Event("mycelium:data"))}
/** Explicit demo transitions; a finance response cannot precede the employee's authorization. */
export function advancePitch(action:"request"|"approve"|"reject",by:string,text?:string){
  const state=readPitchState(),status=state.approval.status;
  if(action==="request"&&(status==="draft"||status==="rejected")){
    if(!text?.trim())throw new Error("Revisa la solicitud antes de autorizarla.");
    state.approval={status:"pending",requestedBy:by,text:text.trim()};
  }else if((action==="approve"||action==="reject")&&status==="pending")state.approval.status=action==="approve"?"approved":"rejected";
  else throw new Error("Esta acción no corresponde al estado actual de la solicitud.");
  write(state);
}
export function resetPitchState(){write(emptyPitchState())}
/** Existing draft buttons work locally in the pitch, never writing to the shared team backend. */
export function recordPitchAction(body:Record<string,unknown>):Estado{
  const s=readPitchState(),e=s.team,cliente=String(body.cliente??""),por=String(body.por??"Laura"),fecha=PITCH_TODAY+"T09:30:00";
  if(!cliente)throw new Error("Falta el cliente.");
  if(body.accion==="enviar"){
    const texto=String(body.texto??"").trim();if(!texto)throw new Error("El mensaje está vacío.");
    const efecto=body.efecto==="reactivar"||body.efecto==="reasignar"?body.efecto:"ninguno";
    e.enviados.push({id:crypto.randomUUID(),cliente,para:String(body.para??""),canal:String(body.canal??"Correo"),texto,fecha,por,efecto,adjuntos:Array.isArray(body.adjuntos)?body.adjuntos.filter((f):f is string=>typeof f==="string"):undefined});
    if(body.completaPendiente===true){s.completed??=[];s.completed.push({cliente,pendiente:String(body.pendiente??"")})}
    if(efecto==="reactivar")e.reactivados[cliente]={fecha,por};
    if(efecto==="reasignar")e.reasignados.push({cliente,pendiente:String(body.pendiente??""),de:String(body.de??"Marina"),quien:por,due:typeof body.due==="string"?body.due:undefined,fecha,por});
  }else if(body.accion==="confirmar")e.fichas.push({cliente,correcto:body.correcto===true,nota:typeof body.nota==="string"?body.nota:undefined,fecha,por});
  else throw new Error("Acción de demo desconocida.");
  write(s);return e;
}
