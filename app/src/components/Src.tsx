"use client";

import { chipLabel } from "@/lib/sources";
import { isResourceDownload } from "@/lib/resource-formats";
import { useViz } from "./VizContext";

type Open = (file: string, cita?: string) => void;

/** Source chip: channel + date. Tapping it opens the original with the quoted fragment highlighted. */
export function Src({ f, cita, onOpen }: { f?: string; cita?: string; onOpen?: Open }) {
  const env = useViz();
  if (!f) return null;
  if (isResourceDownload(f)) {
    return <a href={f} download className="chip chip-neutral hover:text-ink">Descargar recurso</a>;
  }
  const open = onOpen ?? env.onOpen;
  return (
    <button onClick={() => open(f, cita)} title={cita ? `«${cita}» — ${f}` : f} className="chip chip-neutral hover:text-ink">
      {chipLabel(f)}
    </button>
  );
}
