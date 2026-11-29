"use client";

import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { chipLabel, sourceForPath } from "@/lib/sources";
import { IconClose, IconFile, IconLock } from "./icons";

const norm = (s: string) => s.replace(/[«»"“”]/g, "").replace(/\s+/g, " ").trim().toLowerCase();

/** Wraps the quoted fragment in <mark> wherever it appears inside plain-text children. */
function highlight(children: ReactNode, cita: string): ReactNode {
  return Children.map(children, (ch) => {
    if (typeof ch === "string") {
      const i = ch.toLowerCase().indexOf(cita);
      if (i < 0) return ch;
      return (
        <>
          {ch.slice(0, i)}
          <mark className="cita" ref={(el) => el?.scrollIntoView({ block: "center" })}>{ch.slice(i, i + cita.length)}</mark>
          {ch.slice(i + cita.length)}
        </>
      );
    }
    if (isValidElement<{ children?: ReactNode }>(ch) && ch.props.children) {
      return cloneElement(ch, undefined, highlight(ch.props.children, cita));
    }
    return ch;
  });
}

const CitaCtx = createContext("");
type Tag = "p" | "li" | "blockquote" | "td";
function Hl({ tag: T, children }: { tag: Tag; children?: ReactNode }) {
  const q = useContext(CitaCtx);
  return <T>{q ? highlight(children, q) : children}</T>;
}
const components: Components = {
  p: ({ children }) => <Hl tag="p">{children}</Hl>,
  li: ({ children }) => <Hl tag="li">{children}</Hl>,
  blockquote: ({ children }) => <Hl tag="blockquote">{children}</Hl>,
  td: ({ children }) => <Hl tag="td">{children}</Hl>,
};

/** Side panel with the original document behind a citation: channel + date, and the quoted fragment highlighted. */
export default function SourceDrawer({ file, cita, access, onClose }: { file: string | null; cita?: string; access: string | undefined; onClose: () => void }) {
  const [loaded, setLoaded] = useState<{ file: string; access:string; content?: string; error?: string } | null>(null);

  useEffect(() => {
    if (!file || access === undefined) return;
    let alive = true;
    fetch(`/api/fuente?path=${encodeURIComponent(file)}&${access}`)
      .then(async (r) => {
        const v = (await r.json().catch(() => ({}))) as { content?: string; error?: string };
        if (alive) setLoaded(r.ok && v.content !== undefined ? { file, access, content: v.content } : { file, access, error: v.error ?? "Esta fuente no está disponible." });
      })
      .catch(() => alive && setLoaded({ file, access, error: "No pude abrir la fuente." }));
    return () => {
      alive = false;
    };
  }, [file, access]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!file) return null;
  const current = loaded?.file === file && loaded?.access === access ? loaded : null;
  const content = current?.content;
  const error = current?.error ?? "";
  const src = sourceForPath(file);
  const fm = content?.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const hidden = new Set(["ejemplo", "tipo", "canal", "autorizado"]);
  const meta = fm ? fm[1].split(/\r?\n/).map((l) => l.split(/:\s*/)).filter((p) => p[0] && !hidden.has(p[0])) : [];
  const body = fm ? fm[2] : content ?? "";

  const q = cita ? norm(cita) : "";
  const locked = /Finanzas|no autorizado|no puedo leer/i.test(error);

  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-black/40" onClick={onClose} role="dialog" aria-modal="true" aria-label="Fuente">
      <aside className="card-2 m-3 flex w-full max-w-lg flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip chip-neutral">{chipLabel(file)}</span>
              {src && <span className="text-xs text-ink-2">{src.realWorld}</span>}
            </div>
            <div className="mt-2 flex items-center gap-2 truncate font-mono text-xs text-ink-2">
              <IconFile className="h-4 w-4 shrink-0" />
              {file}
            </div>
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="rounded-md p-1 text-ink-2 hover:text-ink">
            <IconClose className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <p className={`flex items-center gap-2 text-[13px] ${locked ? "text-ink-2" : "text-warn"}`}>
              {locked && <IconLock className="h-4 w-4" />} {error}
            </p>
          )}
          {!content && !error && <p className="animate-pulse text-[13px] text-ink-2">Abriendo…</p>}
          {content !== undefined && (
            <>
              {cita && (
                <div className="mb-4 rounded-[10px] border border-line p-3 text-[13px]">
                  <div className="text-xs text-ink-2">Fragmento citado</div>
                  <div className="mt-1">«{cita}»</div>
                </div>
              )}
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
                <CitaCtx.Provider value={q}>
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{body}</ReactMarkdown>
                </CitaCtx.Provider>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
