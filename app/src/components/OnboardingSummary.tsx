"use client";
import { areaById, joinAns, stepsFor, type Draft } from "@/lib/onboarding";
import { prioridadDe, recommendations, situacionDe, SITUACION_LABEL } from "@/lib/recommendations";
import { SOURCES, type SourceId } from "@/lib/sources";
import { BASE_FEATURES, withPrincipal, WORKSPACE_MODULES } from "@/lib/workspace";
import OnboardingGlyph from "./OnboardingGlyph";
import { AREA_CHARACTERS, AreaPortrait, ChoiceMark, StepIcon } from "./OnboardingVisuals";
import { IconArrowRight, IconCheck, IconEdit, IconLock } from "./icons";

export default function OnboardingSummary({ draft,set,onEnter,editing,variant="onboarding" }: {draft:Draft;set(p:Partial<Draft>):void;onEnter(to?:string):void;editing:boolean;variant?:"onboarding"|"workspace"}) {
  const workspace=variant==="workspace";
  const a=draft.respuestas, fuentes=draft.fuentes??[];
  const modules=withPrincipal(draft.modulos).map(id=>WORKSPACE_MODULES.find(m=>m.id===id)!).filter(Boolean);
  const steps=stepsFor(draft.ruta,a), answered=steps.filter(s=>joinAns(a[s.id])).length, percent=Math.round(answered/steps.length*100);
  const recos=recommendations(draft.ruta,a,fuentes), missing=SOURCES.filter(s=>!fuentes.includes(s.id));
  const character=AREA_CHARACTERS[a.area?.[0]??'']??{name:'Myko'};
  const area=areaById(a.area?.[0])?.label??joinAns(a.area), role=joinAns(a.puesto);
  const rows=([['Área',area],['Equipo',joinAns(a.equipo)],['Situación',SITUACION_LABEL[situacionDe(draft.ruta,a)]]] as [string,string][]).filter(([,value])=>value);
  const toggle=(id:SourceId)=>set({fuentes:fuentes.includes(id)?fuentes.filter(x=>x!==id):[...fuentes,id]});
  const content=<>
      <header className="ob-unified-hero">
        <div className="ob-unified-agent"><AreaPortrait area={a.area?.[0]}/><span>{character.name}<small>Tu agente de área</small></span></div>
        <div className="ob-unified-employee"><span className="eyebrow">{workspace?"Mi espacio":"Tu espacio en Mycelium"}</span><h1>{joinAns(a.nombre)||'Tu perfil'}</h1><p>{role||'Rol por definir'}{role&&area&&<span> · {area}</span>}</p></div>
        <span className="ob-unified-ready"><IconCheck/>{workspace?"Perfil activo":"Configuración lista"}</span>
      </header>
      <div className="ob-unified-metrics" aria-label="Resumen de configuración">
        {[{icon:'nombre',value:`${answered}/${steps.length}`,label:'Respuestas'}, {icon:'sources',value:`${fuentes.length}/${SOURCES.length}`,label:'Fuentes autorizadas'}, {icon:'modules',value:modules.length,label:'Módulos elegidos'}].map(stat=><div key={stat.icon}><OnboardingGlyph kind={stat.icon}/><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
      </div>
      <div className="ob-unified-body">
        <section className="ob-unified-profile" aria-labelledby="ob-profile-title">
          <div className="ob-unified-section-title"><h2 id="ob-profile-title">Tu perfil</h2><button onClick={()=>set({fase:'preguntas',paso:0})}><IconEdit/>Editar respuestas</button></div>
          <dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <div className="ob-unified-section-title"><h2>Tus módulos</h2><button onClick={()=>set({fase:'modulos'})} aria-label="Cambiar módulos"><IconEdit/></button></div>
          <div className="ob-unified-modules">{modules.map(m=><button key={m.id} onClick={()=>set({fase:'modulos'})} aria-label={`Editar módulos: ${m.name}`} title={`${m.name}: ${m.tag}${m.status==='vista-previa'?' · Vista previa':''}`}><OnboardingGlyph kind={m.icon}/><span>{m.name}</span>{m.status==='vista-previa'&&<small>Vista previa</small>}</button>)}</div>
          <div className="ob-unified-included"><span>Siempre incluidos</span>{BASE_FEATURES.map(f=><span key={f.id}><OnboardingGlyph kind={f.icon}/>{f.name}</span>)}</div>
        </section>
        <section className="ob-unified-context" aria-label="Contexto compartido">
          <span className="ob-unified-kicker">Tu contexto, conectado</span>
          <div className="ob-unified-orbit"><svg viewBox="0 0 240 240" aria-hidden="true"><circle className="ob-unified-track" cx="120" cy="120" r="102"/><circle className="ob-unified-value" cx="120" cy="120" r="102" strokeDasharray={`${percent*6.409} 640.9`}/>{Array.from({length:60},(_,i)=>{const angle=i*Math.PI/30;return <circle key={i} cx={120+112*Math.cos(angle)} cy={120+112*Math.sin(angle)} r="1.1"/>;})}</svg><div><span>Perfil compartido</span><strong>{percent}<small>%</small></strong><span>{answered} de {steps.length} respuestas</span></div></div>
          <div className="ob-unified-priority"><OnboardingGlyph kind="objetivos"/><div><span>Tu prioridad</span><strong>{prioridadDe(a)||'Define tu prioridad al editar tus respuestas'}</strong></div></div>
        </section>
        <section className="ob-unified-connections" aria-labelledby="ob-sources-title">
          <div className="ob-unified-section-title"><h2 id="ob-sources-title">Fuentes y permisos</h2>{missing.length>0&&<button onClick={()=>set({fuentes:SOURCES.map(s=>s.id)})}>Autorizar todas</button>}</div>
          <div className="ob-unified-sources">{SOURCES.map(s=><button key={s.id} onClick={()=>toggle(s.id)} aria-pressed={fuentes.includes(s.id)} aria-label={`${s.name}: ${fuentes.includes(s.id)?'autorizada':'sin autorizar'}`} title={s.description}><StepIcon id="herramientas" option={s.name}/><span>{s.name}</span><ChoiceMark on={fuentes.includes(s.id)}/></button>)}</div>
          <p className="ob-unified-permissions"><IconLock/>{a.area?.[0]==='finanzas'?'Detalle de pagos visible para Finanzas.':'Detalle de pagos solo para Finanzas.'} Los chats no autorizados nunca se leen.</p>
          <div className="ob-unified-section-title ob-unified-next-title"><h2>Por dónde empezar</h2><span>{recos.length} sugerencias</span></div>
          <div className="ob-unified-recommendations">{recos.map((r,i)=><button key={r.id} onClick={()=>onEnter(r.href)} disabled={!!r.blocked} title={r.blocked??r.desc}><span>0{i+1}</span><strong>{r.title}</strong>{r.blocked?<IconLock/>:<IconArrowRight/>}</button>)}</div>
        </section>
      </div>
    </>;
  return <section className={`ob-unified-summary${workspace?" ui-space-summary":""}`} aria-label={workspace?"Mi espacio":"Tu tablero de configuración"}>
    {workspace?content:<div className="ob-unified-board">{content}</div>}
    {!workspace&&<footer className="ob-unified-footer"><span>Tu perfil y tus permisos se pueden ajustar después.</span><button className="btn-cta" onClick={()=>onEnter()}>{editing?'Guardar e ir a mi espacio de trabajo':'Ir a mi espacio de trabajo'}<IconArrowRight/></button></footer>}
  </section>;
}
