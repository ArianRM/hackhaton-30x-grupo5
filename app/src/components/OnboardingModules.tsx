"use client";
import Image from "next/image";
import { answersText, sourcesFromTools, type Draft } from "@/lib/onboarding";
import { BASE_FEATURES, recommendationReason, withPrincipal, WORKSPACE_MODULES } from "@/lib/workspace";
import ModuleIcon from "./ModuleIcon";
import { ChoiceMark, DoubleCheck } from "./OnboardingVisuals";
import { IconArrowLeft, IconArrowRight, IconCheck } from "./icons";
export default function OnboardingModules({ draft, set }: { draft: Draft; set(patch: Partial<Draft>): void }) {
  const text = answersText(draft.respuestas);
  const reasons = Object.fromEntries(WORKSPACE_MODULES.map(m => [m.id, recommendationReason(m,draft.respuestas.area?.[0],text)]));
  const selected = withPrincipal(draft.modulos ?? WORKSPACE_MODULES.filter(m => reasons[m.id]).map(m => m.id));
  const modules = WORKSPACE_MODULES.filter(m => !m.principal).sort((a,b)=>Number(!!reasons[b.id])-Number(!!reasons[a.id]));
  const toggle = (id: string) => set({ modulos:selected.includes(id)?selected.filter(x=>x!==id):[...selected,id] });
  return <section className="ob-modules-board">
    <div className="ob-section-heading"><button className="ob-back" onClick={()=>set({fase:"preguntas"})}><IconArrowLeft />Atrás</button><span className="ob-multiple-hint"><DoubleCheck />Puedes elegir varios módulos</span></div>
    <header className="ob-section-title"><h1>{draft.respuestas.nombre?.[0] ? `${draft.respuestas.nombre[0]}, arma` : "Arma"} tu espacio de trabajo</h1><p>Truffle ya está contigo. Elige qué más quieres sumar a tu día.</p></header>
    <div className="ob-principal-banner"><Image src="/brand/avatars/truffle.webp" width={48} height={48} alt="Truffle" unoptimized /><div><strong>Truffle</strong><span>Briefings de clientes, seguimiento de compromisos y reactivación de cuentas.</span></div><span><IconCheck />Siempre activo</span></div>
    <div className="ob-included-features">{BASE_FEATURES.map(f=><span key={f.id} title={f.utilidad}><ModuleIcon icon={f.icon} color={f.color} size="sm" />{f.name}<IconCheck /></span>)}</div>
    <h2 className="ob-modules-title">Elige tus módulos</h2>
    <div className="ob-module-grid">{modules.map(m=><button key={m.id} onClick={()=>toggle(m.id)} aria-pressed={selected.includes(m.id)} data-recommended={!!reasons[m.id]} className="ob-module-tile" title={`${m.problema}\n${m.utilidad}\n${reasons[m.id]??''}`}>
      <span className="ob-module-tile-top"><ModuleIcon icon={m.icon} color={m.color} /><ChoiceMark on={selected.includes(m.id)} /></span>
      <strong>{m.name}</strong><span className="ob-module-tag">{m.tag}</span><span className="ob-module-preview">Vista previa</span>
      {reasons[m.id] && <small>Recomendado para ti</small>}
    </button>)}</div>
    <footer className="ob-step-footer"><span>{selected.length} módulos en tu espacio</span><button className="btn-cta" onClick={()=>set({fase:"listo",modulos:selected,fuentes:draft.fuentes??sourcesFromTools(draft.respuestas.herramientas)})}>Continuar<IconArrowRight /></button></footer>
  </section>;
}
