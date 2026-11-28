"use client";
import { useState } from "react";
import { areaById, joinAns, stepsFor, type Draft } from "@/lib/onboarding";
import { prioridadDe, recommendations, situacionDe, SITUACION_LABEL } from "@/lib/recommendations";
import { SOURCES, type SourceId } from "@/lib/sources";
import { BASE_FEATURES, withPrincipal, WORKSPACE_MODULES } from "@/lib/workspace";
import { AreaPortrait, ChoiceMark, StepIcon } from "./OnboardingVisuals";
import { IconArrowRight, IconCheck, IconEdit, IconLock, IconMap } from "./icons";
export default function OnboardingSummary({ draft,set,onEnter,editing }: {draft:Draft;set(p:Partial<Draft>):void;onEnter(to?:string):void;editing:boolean}) {
  const [tab,setTab]=useState("tablero");
  const a=draft.respuestas, fuentes=draft.fuentes??[], modules=withPrincipal(draft.modulos).map(id=>WORKSPACE_MODULES.find(m=>m.id===id)!).filter(Boolean);
  const steps=stepsFor(draft.ruta,a), answered=steps.filter(s=>joinAns(a[s.id])).length, percent=Math.round(answered/steps.length*100);
  const recos=recommendations(draft.ruta,a,fuentes), missing=SOURCES.filter(s=>!fuentes.includes(s.id));
  const rows=([['Nombre',joinAns(a.nombre)],['Área',areaById(a.area?.[0])?.label??joinAns(a.area)],['Puesto',joinAns(a.puesto)],['Equipo',joinAns(a.equipo)],['Situación',SITUACION_LABEL[situacionDe(draft.ruta,a)]],['Prioridad',prioridadDe(a)]] as [string,string][]).filter(([,v])=>v);
  const toggle=(id:SourceId)=>set({fuentes:fuentes.includes(id)?fuentes.filter(x=>x!==id):[...fuentes,id]});
  return <section className="ob-summary-board">
    <header className="ob-summary-heading"><div><span className="eyebrow">Tu punto de partida</span><h1>{a.nombre?.[0] ? `${a.nombre[0]}, este es tu espacio` : "Tu espacio está listo"}</h1><p>Tu perfil, tus herramientas y lo que quieres hacer, en un solo lugar.</p></div><span className="ob-ready-badge"><IconCheck />Configuración lista</span></header>
    <div className="ob-summary-tabs" role="tablist" aria-label="Resumen de tu espacio">{[['tablero','Tu tablero'],['perfil','Tu perfil'],['fuentes','Fuentes y permisos']].map(([id,label])=><button key={id} role="tab" aria-selected={tab===id} aria-controls="ob-summary-panel" onClick={()=>setTab(id)}>{label}</button>)}</div>
    <div id="ob-summary-panel" role="tabpanel" aria-label={tab==='tablero'?'Tu tablero':tab==='perfil'?'Tu perfil':'Fuentes y permisos'}>
    {tab==='tablero' && <div className="ob-summary-layout">
      <div className="ob-summary-context"><div className="ob-context-top"><AreaPortrait area={a.area?.[0]} /><div><strong>{a.nombre?.[0]||'Tu perfil'}</strong><span>{areaById(a.area?.[0])?.label||'Área por definir'}</span></div></div>
        <div className="ob-context-ring"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="66" className="ob-ring-track"/><circle cx="80" cy="80" r="66" className="ob-ring-value" strokeDasharray={`${percent*4.147} 414.7`}/></svg><div><strong>{percent}%</strong><span>Contexto compartido</span></div></div>
        <p>{answered} de {steps.length} preguntas respondidas</p><div className="ob-own-priority"><span>Lo que quieres conseguir</span><strong>{prioridadDe(a)||'Puedes definir tu prioridad al editar tu perfil.'}</strong></div>
      </div>
      <div className="ob-summary-work"><div className="ob-summary-metrics"><div><StepIcon id="herramientas"/><strong>{fuentes.length}<small>/{SOURCES.length}</small></strong><span>Fuentes autorizadas</span></div><div><StepIcon id="area"/><strong>{modules.length}</strong><span>Módulos elegidos</span></div></div>
        <div className="ob-summary-actions"><h2>Por dónde empezar</h2>{recos.map((r,i)=><button key={r.id} onClick={()=>onEnter(r.href)} disabled={!!r.blocked} title={r.blocked??r.desc}><span className="ob-reco-number">0{i+1}</span><div><strong>{r.title}</strong><span>{r.blocked??r.desc}</span></div>{r.blocked?<IconLock/>:<IconArrowRight/>}</button>)}</div>
        <div className={`ob-connection-gap ${missing.length?'has-gaps':''}`}><IconMap/><div><strong>{missing.length?`${missing.length} fuentes por autorizar`:'Tus fuentes están autorizadas'}</strong><span>{missing.length?missing.map(s=>s.name).join(' · '):'Mycelium respetará las fuentes que seleccionaste.'}</span></div><button onClick={()=>setTab('fuentes')}>{missing.length?'Completar':'Revisar'}</button></div>
      </div>
    </div>}
    {tab==='perfil' && <div className="ob-profile-panel"><div className="ob-profile-panel-head"><AreaPortrait area={a.area?.[0]}/><h2>Así te conoce Mycelium</h2><button onClick={()=>set({fase:'preguntas',paso:0})}><IconEdit/>Editar respuestas</button></div><dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="ob-profile-modules"><span>Tus módulos</span><strong>{modules.map(m=>m.name).join(' · ')}</strong><small>Incluye {BASE_FEATURES.map(f=>f.name).join(', ')}.</small><button onClick={()=>set({fase:'modulos'})}>Cambiar módulos</button></div></div>}
    {tab==='fuentes' && <div className="ob-sources-panel"><div className="ob-source-heading"><h2>Tú decides qué puede consultar</h2>{missing.length>0&&<button onClick={()=>set({fuentes:SOURCES.map(s=>s.id)})}>Autorizar todas</button>}</div><div className="ob-source-grid">{SOURCES.map(s=><button key={s.id} onClick={()=>toggle(s.id)} aria-pressed={fuentes.includes(s.id)}><StepIcon id="herramientas" option={s.name}/><span><strong>{s.name}</strong><small>{fuentes.includes(s.id)?'Autorizada':'Sin autorizar'}</small></span><ChoiceMark on={fuentes.includes(s.id)}/></button>)}</div><p className="ob-source-permissions"><IconLock/>{a.area?.[0]==='finanzas'?'Eres de Finanzas: ves el detalle de pagos.':'El detalle de pagos es solo para Finanzas. Los chats no autorizados nunca se leen.'}</p></div>}
    </div>
    <footer className="ob-step-footer"><span>Puedes ajustar tu perfil después en Mi espacio.</span><button className="btn-cta" onClick={()=>onEnter()}>{editing?'Guardar e ir a mi espacio de trabajo':'Ir a mi espacio de trabajo'}<IconArrowRight/></button></footer>
  </section>;
}
