"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useProfile } from "@/lib/useBrain";
import { PITCH_DEMO } from "@/lib/pitch-config";
import { advancePitch, usePitchState } from "@/lib/pitch-store";
import { PITCH_FILES } from "@/lib/pitch-content";
import { Src } from "./Src";
import { IconCheck, IconLock } from "./icons";

const initial="Martín, solicito autorizar $16.500/kg para Casa Verde por 120 kg al mes (5,71% sobre lista de $17.500). Marina lo ofreció en el audio de WhatsApp del 24 nov y no hay propuesta escrita. Paula decide mañana, 1 dic. Adjunto la referencia a la transcripción y la lista de precios para tu revisión. — Laura";

export default function PitchApproval(){
  const {profile}=useProfile(),{approval}=usePitchState();
  const [text,setText]=useState(initial),[editing,setEditing]=useState(false),[error,setError]=useState("");
  const resultRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(approval.status==="pending"||approval.status==="approved")resultRef.current?.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})},[approval.status]);
  const allowed=["whatsapp","drive","llamadas"].every(id=>profile?.connected.includes(id as "whatsapp"|"drive"|"llamadas"));
  if(!PITCH_DEMO)return null;
  if(!allowed)return <p className="text-sm text-ink-2">Conecta WhatsApp, Drive y Llamadas para preparar la autorización con sus evidencias.</p>;
  const act=(action:"request"|"approve"|"reject")=>{try{advancePitch(action,profile?.nombre||"Laura",text);setEditing(false);setError("")}catch(e){setError(e instanceof Error?e.message:"No pude guardar el paso de la demo.")}};
  return <section className={`pitch-approval is-${approval.status}`} aria-label="Autorización de descuento de Casa Verde">
    <div className="pitch-approval-heading"><span className="pitch-kicker">Decisión comercial</span><span className="chip chip-neutral">Simulación de demo</span></div>
    <h3>{approval.status==="approved"?"Lista para negociar":approval.status==="pending"?"Solicitud pendiente de Martín":"Un precio especial necesita autorización"}</h3>
    <div className="pitch-price-row"><div><small>Precio propuesto</small><strong>$16.500 <span>/ kg</span></strong></div><div><small>Sobre lista de $17.500</small><strong>5,71% <span>de descuento</span></strong></div></div>
    <p>120 kg al mes · Entre 5% y 10% autoriza Martín Lagos, Finanzas. La propuesta al cliente solo se prepara después de su aprobación.</p>
    <div className="pitch-evidence" aria-label="Evidencias de la solicitud"><Src f={PITCH_FILES.audio}/><Src f={PITCH_FILES.prices}/><Src f={PITCH_FILES.policy}/></div>
    {(approval.status==="draft"||approval.status==="rejected")&&<>
      {approval.status==="rejected"&&<p className="pitch-decision" role="status">Martín rechazó la solicitud en la simulación. Revisa el borrador antes de volver a pedir autorización.</p>}
      {editing?<textarea value={text} onChange={e=>setText(e.target.value)} aria-label="Editar solicitud de descuento" rows={5}/>:<p className="pitch-request-text">{text}</p>}
      <div className="pitch-actions"><button className="btn-cta" onClick={()=>act("request")} disabled={!text.trim()}>Autorizar solicitud a Martín</button><button className="btn-ghost" onClick={()=>setEditing(!editing)}>{editing?"Guardar edición":"Editar solicitud"}</button></div>
      <small><IconLock/>Nada sale sin tu aprobación. Se adjuntan referencias consultables; el audio está representado por su transcripción de ejemplo.</small>
    </>}
    {approval.status==="pending"&&<div ref={resultRef} className="pitch-pending" role="status"><p><IconCheck/>Solicitud autorizada por {approval.requestedBy} · 30 nov</p><details><summary>Ver solicitud y evidencias adjuntas</summary><p>{approval.text}</p></details><p>Esperando la decisión de Finanzas. El descuento aún no está aprobado.</p><div className="pitch-actions"><button className="btn-cta" onClick={()=>act("approve")}>Simular aprobación de Martín</button><button className="btn-ghost" onClick={()=>act("reject")}>Simular rechazo</button></div></div>}
    {approval.status==="approved"&&<div ref={resultRef} className="pitch-decision" role="status"><strong><IconCheck/>Aprobado por Martín (Finanzas) · 30 nov</strong><p>Precio autorizado: $16.500/kg por 120 kg al mes. Laura puede preparar la propuesta escrita para Paula y llegar mañana lista para negociar.</p><small>Respuesta simulada: no se contactó a Martín ni se envió una propuesta al cliente.</small></div>}
    {error&&<p role="alert">{error}</p>}
    <footer>Recorrido de ejemplo · Estado guardado solo en este navegador.</footer>
  </section>;
}

export function PitchApprovalSummary(){
  const {approval}=usePitchState();
  if(!PITCH_DEMO)return null;
  return <aside className="pitch-approval-summary" aria-label="Estado de autorización de Casa Verde"><span className="pitch-kicker">Casa Verde · Demo del pitch</span><strong>{approval.status==="approved"?"Aprobado por Martín (Finanzas) · 30 nov":approval.status==="pending"?"Solicitud enviada a Martín · Pendiente de aprobación":approval.status==="rejected"?"Solicitud rechazada · Revisa el borrador":"Precio del audio pendiente de autorización"}</strong><p>{approval.status==="approved"?"Laura llega lista para negociar: $16.500/kg por 120 kg al mes.":"No se envía la propuesta al cliente sin el visto bueno de Finanzas."}</p><Link className="btn-ghost" href="/preguntar?caso=preparar&q=%C2%BFQu%C3%A9%20debo%20saber%20antes%20de%20reunirme%20con%20Casa%20Verde%3F">{approval.status==="approved"?"Ver autorización y fuentes":"Revisar solicitud"} →</Link></aside>;
}
