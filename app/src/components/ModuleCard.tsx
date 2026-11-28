"use client";

import type { WorkspaceModule } from "@/lib/workspace";
import ModuleIcon from "./ModuleIcon";
import { IconCheck } from "./icons";

/** A selectable module: icon, what it solves, what it does for the user, and why it is recommended. */
export default function ModuleCard({ m, on, reason, onToggle }: { m: WorkspaceModule; on: boolean; reason: string | null; onToggle: () => void }) {
  return (
    <button onClick={m.incluido ? undefined : onToggle} aria-pressed={on} aria-disabled={m.incluido || undefined} className="ob-option card flex flex-col p-5 text-left hover:border-white/20">
      <div className="flex items-start justify-between gap-3">
        <ModuleIcon icon={m.icon} color={m.color} />
        <span className={`grid h-6 w-6 place-items-center rounded-full border ${on ? "border-cta bg-cta text-cta-ink" : "border-line"}`} aria-hidden>
          {on && <IconCheck className="h-3.5 w-3.5" />}
        </span>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-[16px] font-medium">{m.name}</span>
        {m.status === "vista-previa" && <span className="chip chip-neutral">Vista previa</span>}
        {m.incluido && <span className="chip chip-decide">Incluido</span>}
      </div>
      <span className="text-[12px] text-ink-2">{m.tag}</span>
      <p className="mt-3 text-[13px] text-ink-2"><span className="text-ink">Resuelve:</span> {m.problema}</p>
      <p className="mt-1 flex-1 text-[13px] text-ink-2"><span className="text-ink">Para ti:</span> {m.utilidad}</p>
      {reason && <span className="chip chip-decide mt-4 self-start">{reason}</span>}
    </button>
  );
}
