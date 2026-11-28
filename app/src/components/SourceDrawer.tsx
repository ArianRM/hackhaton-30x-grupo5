"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { sourceForPath } from "@/lib/sources";
import { IconClose, IconFile } from "./icons";

/** Side panel that shows the original document behind a citation (traceability). */
export default function SourceDrawer({ file, connected, onClose }: { file: string | null; connected: string[]; onClose: () => void }) {
  const [loaded, setLoaded] = useState<{ file: string; content?: string; error?: string } | null>(null);
  const key = connected.join(",");

  useEffect(() => {
    if (!file) return;
    let alive = true;
    fetch(`/api/fuente?path=${encodeURIComponent(file)}&fuentes=${key}`)
      .then(async (r) => {
        const v = r.ok ? { file, content: ((await r.json()) as { content: string }).content } : { file, error: "Esta fuente no está disponible o no está conectada." };
        if (alive) setLoaded(v);
      })
      .catch(() => alive && setLoaded({ file, error: "No pude abrir la fuente." }));
    return () => {
      alive = false;
    };
  }, [file, key]);

  const current = loaded?.file === file ? loaded : null;
  const doc = current?.content !== undefined ? { content: current.content } : null;
  const error = current?.error ?? "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!file) return null;
  const src = sourceForPath(file);
  const fm = doc?.content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta = fm ? fm[1].split(/\r?\n/).map((l) => l.split(/:\s*/)).filter((p) => p[0] && p[0] !== "ejemplo") : [];
  const body = fm ? fm[2] : doc?.content ?? "";

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/40" onClick={onClose} role="dialog" aria-modal="true" aria-label="Fuente">
      <aside className="card-2 m-3 flex w-full max-w-lg flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="eyebrow text-[11px]">{src?.name ?? "Documento"}</div>
            <div className="mt-1 flex items-center gap-2 truncate font-mono text-xs text-ink-2">
              <IconFile className="h-4 w-4 shrink-0" />
              {file}
            </div>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-md p-1 text-ink-2 hover:text-ink">
            <IconClose className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && <p className="text-[13px] text-warn">{error}</p>}
          {!doc && !error && <p className="animate-pulse text-[13px] text-ink-2">Abriendo…</p>}
          {doc && (
            <>
              {meta.length > 0 && (
                <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-[10px] border border-line p-3 text-xs">
                  {meta.map(([k, ...v]) => (
                    <div key={k} className="contents">
                      <dt className="text-ink-2">{k}</dt>
                      <dd className="break-words">{v.join(": ").replace(/^"|"$/g, "")}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <div className="md text-[13px]">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
