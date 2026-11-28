"use client";
import { useState } from "react";
import { areaById, joinAns, stepsFor, type Draft } from "@/lib/onboarding";
import { prioridadDe, recommendations, situacionDe, SITUACION_LABEL } from "@/lib/recommendations";
import { SOURCES, type SourceId } from "@/lib/sources";
import { BASE_FEATURES, withPrincipal, WORKSPACE_MODULES } from "@/lib/workspace";
import OnboardingGlyph from "./OnboardingGlyph";
import { AreaPortrait, ChoiceMark, StepIcon } from "./OnboardingVisuals";
import { IconArrowRight, IconCheck, IconEdit, IconLock } from "./icons";
export default function OnboardingSummary({ draft,set,onEnter,editing }: {draft:Draft;set(p:Partial<Draft>):void;onEnter(to?:string):void;editing:boolean}) {
  const [tab,setTab]=useState("tablero");
  const [view,setView]=useState("contexto");
  const a=draft.respuestas, fuentes=draft.fuentes??[], modules=withPrincipal(draft.modulos).map(id=>WORKSPACE_MODULES.find(m=>m.id===id)!).filter(Boolean);
  const steps=stepsFor(draft.ruta,a), answered=steps.filter(s=>joinAns(a[s.id])).length, percent=Math.round(answered/steps.length*100);
  const recos=recommendations(draft.ruta,a,fuentes), missing=SOURCES.filter(s=>!fuentes.includes(s.id));
  const rows=([['Nombre',joinAns(a.nombre)],['Área',areaById(a.area?.[0])?.label??joinAns(a.area)],['Puesto',joinAns(a.puesto)],['Equipo',joinAns(a.equipo)],['Situación',SITUACION_LABEL[situacionDe(draft.ruta,a)]],['Prioridad',prioridadDe(a)]] as [string,string][]).filter(([,v])=>v);
  const toggle=(id:SourceId)=>set({fuentes:fuentes.includes(id)?fuentes.filter(x=>x!==id):[...fuentes,id]});
  return <section className="ob-summary-board">
    <header className="ob-summary-heading"><div><span className="eyebrow">Tu punto de partida</span><h1>{a.nombre?.[0] ? `${a.nombre[0]}, este es tu espacio` : "Tu espacio está listo"}</h1><p>Tu perfil, tus herramientas y lo que quieres hacer, en un solo lugar.</p></div><span className="ob-ready-badge"><IconCheck />Configuración lista</span></header>
    <div className="ob-summary-tabs" role="tablist" aria-label="Resumen de tu espacio">{[['tablero','Tu tablero'],['perfil','Tu perfil'],['fuentes','Fuentes y permisos']].map(([id,label])=><button key={id} role="tab" aria-selected={tab===id} aria-controls="ob-summary-panel" onClick={()=>setTab(id)}>{label}</button>)}</div>
    <div id="ob-summary-panel" role="tabpanel" aria-label={tab==='tablero'?'Tu tablero':tab==='perfil'?'Tu perfil':'Fuentes y permisos'}>
    {tab==='tablero' && <div className="ob-console" data-view={view}>
      <div className="ob-console-stats">{[
        {icon:'nombre',value:`${answered}/${steps.length}`,label:'Respuestas'},
        {icon:'sources',value:`${fuentes.length}/${SOURCES.length}`,label:'Fuentes autorizadas'},
        {icon:'modules',value:modules.length,label:'Módulos elegidos'},
        {icon:'objetivos',value:recos.length,label:'Primeros pasos'},
      ].map(stat=><div key={stat.icon}><OnboardingGlyph kind={stat.icon}/><span><strong>{stat.value}</strong><small>{stat.label}</small></span></div>)}</div>
      <div className="ob-console-mobile-switch" role="group" aria-label="Vista del tablero"><button aria-pressed={view==='contexto'} onClick={()=>setView('contexto')}>Tu contexto</button><button aria-pressed={view==='plan'} onClick={()=>setView('plan')}>Para empezar<IconArrowRight/></button></div>
      <div className="ob-console-stage">
        <aside className="ob-console-identity"><div className="ob-console-person"><AreaPortrait area={a.area?.[0]}/><strong>{a.nombre?.[0]||'Tu perfil'}</strong><span>{areaById(a.area?.[0])?.label||'Área por definir'}</span></div><div className="ob-console-module-rail">{modules.map(m=><button key={m.id} title={`Editar módulos: ${m.name}`} aria-label={`Editar módulos: ${m.name}`} onClick={()=>set({fase:'modulos'})}><OnboardingGlyph kind={m.icon}/><span>{m.name}</span></button>)}{modules.length>3&&<button className="ob-console-more" aria-label="Revisar todos mis módulos" onClick={()=>set({fase:'modulos'})}>+{modules.length-3}</button>}</div></aside>
        <div className="ob-console-center"><span className="ob-console-label"><span/>Tu contexto, conectado</span>
          <div className="ob-console-orbit"><svg viewBox="0 0 240 240" aria-hidden="true"><circle className="ob-console-track" cx="120" cy="120" r="102"/><circle className="ob-console-value" cx="120" cy="120" r="102" strokeDasharray={`${percent*6.409} 640.9`}/>{Array.from({length:60},(_,i)=>{const angle=i*Math.PI/30;return <circle key={i} cx={120+112*Math.cos(angle)} cy={120+112*Math.sin(angle)} r="1.1"/>;})}</svg><div><span>Perfil compartido</span><strong>{percent}<small>%</small></strong><span>{answered} de {steps.length} respuestas</span></div></div>
          <div className="ob-console-shortcuts"><button onClick={()=>setTab('perfil')} aria-label="Revisar mi perfil" title="Revisar mi perfil"><OnboardingGlyph kind="nombre"/></button><button onClick={()=>setTab('fuentes')} aria-label="Revisar mis fuentes" title="Revisar mis fuentes"><OnboardingGlyph kind="sources"/></button><button onClick={()=>set({fase:'modulos'})} aria-label="Cambiar mis módulos" title="Cambiar mis módulos"><OnboardingGlyph kind="modules"/></button></div>
          <div className="ob-console-priority"><OnboardingGlyph kind="objetivos"/><div><span>Tu prioridad</span><strong>{prioridadDe(a)||'Define tu prioridad en tu perfil'}</strong></div></div>
        </div>
        <div className="ob-console-plan"><header><span>Tu próximo movimiento</span><h2>De contexto a acción</h2><p>Un punto de partida según lo que compartiste.</p></header>
          <div className="ob-console-connections"><div><span>Fuentes autorizadas</span><strong>{fuentes.length}<small> / {SOURCES.length}</small></strong></div><div className="ob-console-source-bars" aria-label={`${fuentes.length} de ${SOURCES.length} fuentes autorizadas`}>{SOURCES.map(source=><button key={source.id} data-on={fuentes.includes(source.id)} onClick={()=>setTab('fuentes')} aria-label={`${source.name}: ${fuentes.includes(source.id)?'autorizada':'sin autorizar'}`} title={source.name}><StepIcon id="herramientas" option={source.name}/></button>)}</div><button className="ob-console-source-note" onClick={()=>setTab('fuentes')}>{missing.length?`${missing.length} pendientes de autorización`:'Revisar permisos'}<IconArrowRight/></button></div>
          <div className="ob-console-recommendations">{recos.map((r,i)=><button key={r.id} onClick={()=>onEnter(r.href)} disabled={!!r.blocked} title={r.blocked??r.desc}><span>0{i+1}</span><div><strong>{r.title}</strong><small>{r.blocked??r.desc}</small></div>{r.blocked?<IconLock/>:<IconArrowRight/>}</button>)}</div>
        </div>
      </div>
    </div>}
    {tab==='perfil' && <div className="ob-profile-panel"><div className="ob-profile-panel-head"><AreaPortrait area={a.area?.[0]}/><h2>Así te conoce Mycelium</h2><button onClick={()=>set({fase:'preguntas',paso:0})}><IconEdit/>Editar respuestas</button></div><dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="ob-profile-modules"><span>Tus módulos</span><strong>{modules.map(m=>m.name).join(' · ')}</strong><small>Incluye {BASE_FEATURES.map(f=>f.name).join(', ')}.</small><button onClick={()=>set({fase:'modulos'})}>Cambiar módulos</button></div></div>}
    {tab==='fuentes' && <div className="ob-sources-panel"><div className="ob-source-heading"><h2>Tú decides qué puede consultar</h2>{missing.length>0&&<button onClick={()=>set({fuentes:SOURCES.map(s=>s.id)})}>Autorizar todas</button>}</div><div className="ob-source-grid">{SOURCES.map(s=><button key={s.id} onClick={()=>toggle(s.id)} aria-pressed={fuentes.includes(s.id)}><StepIcon id="herramientas" option={s.name}/><span><strong>{s.name}</strong><small>{fuentes.includes(s.id)?'Autorizada':'Sin autorizar'}</small></span><ChoiceMark on={fuentes.includes(s.id)}/></button>)}</div><p className="ob-source-permissions"><IconLock/>{a.area?.[0]==='finanzas'?'Eres de Finanzas: ves el detalle de pagos.':'El detalle de pagos es solo para Finanzas. Los chats no autorizados nunca se leen.'}</p></div>}
    </div>
    <footer className="ob-step-footer"><span>Puedes ajustar tu perfil después en Mi espacio.</span><button className="btn-cta" onClick={()=>onEnter()}>{editing?'Guardar e ir a mi espacio de trabajo':'Ir a mi espacio de trabajo'}<IconArrowRight/></button></footer>
  </section>;
}
