import { BASE_FEATURES } from "@/lib/workspace";
import ModuleIcon from "./ModuleIcon";
import { IconCheck } from "./icons";

/** Cerebro, Recursos and the information map: built into Mycelium for everyone, not selectable. */
export default function BaseFeatures() {
  return (
    <div className="card-2 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[12px] uppercase tracking-wider text-eyebrow">Ya incluido en Mycelium</span>
        <span className="text-[12px] text-ink-2">Disponible para todos, no hace falta elegirlo</span>
      </div>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {BASE_FEATURES.map((f) => (
          <li key={f.id} className="flex gap-3">
            <ModuleIcon icon={f.icon} color={f.color} size="sm" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[14px] font-medium">{f.name} <IconCheck className="h-3.5 w-3.5 text-cta" /></div>
              <p className="text-[12px] text-ink-2">{f.utilidad}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
