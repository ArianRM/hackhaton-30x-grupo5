"use client";

import type { MapRow } from "@/lib/brain";

const SOURCE_COLOR: Record<string, string> = {
  crm: "var(--goal-1)",
  reuniones: "var(--goal-2)",
  correos: "var(--goal-3)",
  propuestas: "var(--status-warn)",
  calendario: "var(--accent-eyebrow)",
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
                {onOpen ? (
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
