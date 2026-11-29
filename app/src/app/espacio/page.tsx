"use client";

import { useRouter } from "next/navigation";
import { AREAS, clearDraft, draftFromProfile, joinAns, saveDraft, type Draft } from "@/lib/onboarding";
import { clearProfile, type Profile } from "@/lib/profile";
import { useProfile } from "@/lib/useBrain";
import { setTour, startTour } from "@/lib/tour";
import OnboardingSummary from "@/components/OnboardingSummary";
import OnboardingGlyph from "@/components/OnboardingGlyph";

/** The onboarding dashboard, laid out directly on the workspace canvas. */
export default function Espacio() {
  const router = useRouter();
  const { profile, ready, update } = useProfile();
  if (!ready || !profile?.completedAt) return null;

  const draft=draftFromProfile(profile);
  const answers={...draft.respuestas};
  // Preserve the visible context for profiles saved before raw answers existed.
  const fields: [string,keyof Profile][]=[['nombre','nombre'],['puesto','rol'],['equipo','equipo'],['responsabilidades','responsabilidades'],['funciones','funciones'],['objetivos','objetivos'],['herramientas','herramientas'],['optimizar','optimizar'],['expectativa','expectativa'],['cartera','cartera']];
  for(const [answer,field] of fields){const value=profile[field];if(!joinAns(answers[answer])&&typeof value==='string'&&value.trim())answers[answer]=[value];}
  if(!answers.area?.[0]){const area=AREAS.find(a=>a.id===profile.area||a.label===profile.area);if(area)answers.area=[area.id];else if(profile.finanzas)answers.area=['finanzas'];else if(profile.area)answers.area=[profile.area];}
  const workspaceDraft={...draft,respuestas:answers};
  function change(patch:Partial<Draft>){
    if(patch.fuentes!==undefined)update({...profile!,connected:patch.fuentes});
    if(patch.fase){saveDraft({...workspaceDraft,...patch});router.push('/onboarding');}
  }
  function restart() {
    if (!window.confirm("Se borrarán tu perfil, tus módulos y las fuentes autorizadas, y volverás a la bienvenida. ¿Continuar?")) return;
    clearDraft(); clearProfile(); setTour(null); router.push("/onboarding");
  }
  const rows=([
    ['Responsabilidades',profile.responsabilidades??joinAns(answers.responsabilidades)],
    ['Funciones',profile.funciones??joinAns(answers.funciones)],
    ['Tareas frecuentes',profile.ruta==='actual'?profile.rutina??joinAns(answers.frecuentes):''],
    ['Objetivos',profile.objetivos??joinAns(answers.objetivos)],
    ['Herramientas',profile.herramientas??joinAns(answers.herramientas)],
    ['Quiere optimizar',profile.optimizar??joinAns(answers.optimizar)],
    ['Espera de Mycelium',profile.expectativa??joinAns(answers.expectativa)],
  ] as [string,string][]).filter(([,value])=>value);
  return <article className="ui-space-workspace">
    <OnboardingSummary variant="workspace" draft={workspaceDraft} set={change} onEnter={to=>router.push(to??'/')} editing/>
    {rows.length>0&&<details className="ui-space-full-context"><summary><OnboardingGlyph kind="funciones"/><span>Tu contexto completo<small>Responsabilidades, objetivos y forma de trabajar</small></span><span className="ui-space-expand" aria-hidden="true">+</span></summary><dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></details>}
    <footer className="ui-space-actions"><button className="btn-ghost" onClick={()=>{startTour();router.push('/');}}>Ver el tour de nuevo</button><button className="ui-space-restart" onClick={restart}>Volver a empezar el onboarding desde cero</button></footer>
  </article>;
}
