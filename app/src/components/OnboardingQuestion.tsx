"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { AREAS, type Answers, type Step } from "@/lib/onboarding";
import { AreaPortrait, ChoiceMark, StepIcon } from "./OnboardingVisuals";
import { IconArrowLeft, IconArrowRight } from "./icons";
export default function OnboardingQuestion({step,answers,areaId,value,onChange}:{step:Step;answers:Answers;areaId?:string;value:string[];onChange(v:string[],advance?:boolean):void}){
 const [text,setText]=useState(step.id==='nombre'?value[0]??'':'');const [page,setPage]=useState(0);
 const [limit,setLimit]=useState(8);
 useEffect(()=>{const resize=()=>{setLimit(innerWidth<600&&innerHeight<740?4:8);setPage(0);};resize();window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
 const options=step.options(areaId),custom=value.filter(v=>!options.includes(v)),choices=[...options,...custom];
 function toggle(option:string){if(step.multi)onChange(value.includes(option)?value.filter(x=>x!==option):[...value,option]);else onChange(value[0]===option?[]:[option],value[0]!==option);}
 function submit(){const t=text.trim();if(!t)return;if(step.multi){if(!value.includes(t))onChange([...value,t]);setText('');}else{onChange([t],true);if(step.id!=='nombre')setText('');}}
 return <div className="ob-question-card"><div className="ob-question-voice"><Image src="/brand/truffle.jpg" width={25} height={25} alt="" unoptimized/>Truffle</div><h2>{step.title(answers)}</h2><p>{step.why}</p>
 {step.id==='nombre'?<form className="ob-name-form" onSubmit={e=>{e.preventDefault();submit();}}><input autoFocus className="field" value={text} onChange={e=>{setText(e.target.value);onChange([e.target.value]);}} placeholder={step.placeholder} aria-label={step.placeholder}/></form>:<>
 {step.id==='area'?<div className="ob-area-grid" role="group" aria-label="Áreas">{AREAS.filter(a=>a.id!=='otra').slice(page*limit,page*limit+limit).map(a=><button key={a.id} className="ob-area-card ob-option" onClick={()=>toggle(a.id)} aria-pressed={value[0]===a.id}><AreaPortrait area={a.id}/><span className="ob-area-copy"><strong>{a.label}</strong><small>{a.hint}</small></span><ChoiceMark on={value[0]===a.id}/></button>)}</div>:<div className="ob-answer-grid" role="group" aria-label="Respuestas sugeridas">{choices.slice(page*limit,page*limit+limit).map(option=><button key={option} className="ob-answer-card ob-option" onClick={()=>toggle(option)} aria-pressed={value.includes(option)} title={option}><StepIcon id={step.id} option={option}/><span>{option}</span><ChoiceMark on={value.includes(option)}/></button>)}</div>}
 {(step.id==='area'?8:choices.length)>limit&&<div className="ob-choice-pages"><button onClick={()=>setPage(p=>p-1)} disabled={!page} aria-label="Opciones anteriores"><IconArrowLeft/></button><span>{page+1} / {Math.ceil((step.id==='area'?8:choices.length)/limit)}</span><button onClick={()=>setPage(p=>p+1)} disabled={(page+1)*limit>=(step.id==='area'?8:choices.length)} aria-label="Opciones siguientes"><IconArrowRight/></button></div>}
 <form className="ob-custom-answer" onSubmit={e=>{e.preventDefault();submit();}}><input className="field" value={text} onChange={e=>setText(e.target.value)} placeholder={step.id==='area'?'¿Otra área? Escríbela':step.placeholder} aria-label="Escribe tu propia respuesta"/><button className="btn-ghost" type="submit" disabled={!text.trim()}>{step.multi?'Agregar':'Usar'}</button></form>
 </>}</div>;
}
