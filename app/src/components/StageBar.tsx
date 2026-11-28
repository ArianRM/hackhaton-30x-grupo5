import { STAGES } from "@/lib/stages";

/** Deal progress across the sales stages. `compact` is the one-line version used in lists. */
export default function StageBar({ etapa, perdido, compact }: { etapa: number; perdido: boolean; compact?: boolean }) {
  const label = perdido ? `Perdido en ${STAGES[etapa]}` : etapa === STAGES.length - 1 ? "Cerrado" : STAGES[etapa];
  if (compact) {
    return (
      <div className="min-w-[140px]" aria-label={`Avance: ${label}`}>
        <div className="flex gap-1" aria-hidden>
          {STAGES.map((s, i) => (
            <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= etapa ? (perdido ? "bg-danger/70" : "bg-[#4fa865]") : "bg-white/10"}`} />
          ))}
        </div>
        <div className="mt-1 text-xs text-ink-2">{label}</div>
      </div>
    );
  }
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label={`Avance: ${label}`}>
      {STAGES.map((s, i) => {
        const done = i < etapa || (i === etapa && etapa === STAGES.length - 1);
        const current = i === etapa && !done;
        return (
          <li key={s}>
            <div className={`h-2 rounded-full ${i <= etapa ? (perdido ? "bg-danger/70" : "bg-[#4fa865]") : "bg-white/10"}`} />
            <div className={`mt-2 flex items-center gap-1.5 text-xs ${i <= etapa ? "text-ink" : "text-ink-2"}`}>
              {done && <span aria-hidden>✓</span>}
              {current && <span className={`h-1.5 w-1.5 rounded-full ${perdido ? "bg-danger" : "bg-cta"}`} aria-hidden />}
              {s}
              {current && <span className="sr-only">(etapa actual)</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
