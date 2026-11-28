"use client";

import type { MapRow } from "@/lib/brain";
import { IconLock } from "./icons";

const SOURCE_COLOR: Record<string, string> = {
  whatsapp: "var(--laura)",
  gmail: "var(--goal-3)",
  drive: "var(--status-warn)",
  calendario: "var(--accent-eyebrow)",
  llamadas: "var(--goal-2)",
  slack: "var(--goal-1)",
  reishi: "var(--decide)",
  memoria: "var(--text-secondary)",
};

export default function MapTable({ rows, onOpen }: { rows: MapRow[]; onOpen?: (file: string) => void }) {
  return (
    <div className="overflow-x-auto rounded-[12px] border border-line">
      <table className="w-full text-[13px]">
        <thead className="text-left text-xs text-ink-2">
          <tr className="border-b border-line">
            <th className="px-4 py-2.5 font-normal">Fuente</th>
            <th className="px-4 py-2.5 font-normal">Entidad</th>
            <th className="px-4 py-2.5 font-normal">Dato clave</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.file} className="border-b border-line last:border-0">
              <td className="px-4 py-2.5 whitespace-nowrap">
                <span className="inline-flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full" style={{ background: SOURCE_COLOR[r.sourceId] }} />
                  {r.source}
                </span>
              </td>
              <td className="px-4 py-2.5">
                {r.blocked ? (
                  <span className="inline-flex items-center gap-1.5 text-ink-2"><IconLock className="h-3.5 w-3.5" /> {r.entity}</span>
                ) : onOpen ? (
                  <button onClick={() => onOpen(r.file)} className="text-left underline decoration-line underline-offset-4 hover:decoration-ink">
                    {r.entity}
                  </button>
                ) : (
                  r.entity
                )}
              </td>
              <td className="px-4 py-2.5 text-ink-2">{r.key}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
