import { STAGES } from "@/lib/stages";
import { IconCheck } from "./icons";

/** Stage-based progress, not a predicted probability of closing. */
export default function StageBar({ etapa, perdido, compact }: { etapa: number; perdido: boolean; compact?: boolean }) {
  const stage=Math.max(0,Math.min(etapa,STAGES.length-1));
  const label=perdido?`Perdido en ${STAGES[stage]}`:STAGES[stage];
  const tone=perdido||stage===0?'prospect':stage===STAGES.length-1?'active':'progress';
  return <div className={`ui-stage-progress${compact?' is-compact':''}`} data-tone={tone}>
    <div className="ui-stage-track" role="progressbar" aria-label="Avance comercial" aria-valuemin={0} aria-valuemax={STAGES.length} aria-valuenow={stage+1} aria-valuetext={`${label}, etapa ${stage+1} de ${STAGES.length}`}><span style={{width:`${(stage+1)/STAGES.length*100}%`}}/></div>
    {compact?<span className="ui-stage-compact-label">{label}</span>:<ol className="ui-stage-labels" aria-label="Etapas comerciales">{STAGES.map((name,i)=><li key={name} data-complete={i<stage||i===stage&&stage===STAGES.length-1} aria-current={i===stage?'step':undefined}><span>{i<stage||i===stage&&stage===STAGES.length-1?<IconCheck/>:String(i+1).padStart(2,'0')}</span>{name}</li>)}</ol>}
  </div>;
}
