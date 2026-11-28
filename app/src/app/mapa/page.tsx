"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Graph } from "@/lib/graph";
import KnowledgeGraph from "@/components/KnowledgeGraph";
import { useBrainMap, useProfile } from "@/lib/useBrain";
import MapTable from "@/components/MapTable";
import SourceDrawer from "@/components/SourceDrawer";

export default function Mapa() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile?.connected);
  const [open, setOpen] = useState<string | null>(null);
  const [mode, setMode] = useState<"grafo" | "tabla">("grafo");
  const graph = useGraph(profile?.connected);

  if (!ready) return null;
  if (!profile?.completedAt) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-ink-2">Primero conecta tus fuentes.</p>
        <Link href="/onboarding" className="btn-cta mt-4 inline-block">Ir al onboarding</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="eyebrow">03 · Mapa de información</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">Dónde vive cada dato</h1>
      <p className="mt-2 text-ink-2">Cada respuesta sale de estos documentos. Haz clic en una entidad para ver el original.</p>

      {!map ? (
        <p className="mt-8 animate-pulse text-ink-2">Escaneando…</p>
      ) : (
        <>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {map.sources.map((s) => (
              <div key={s.id} className="card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-medium">{s.name}</div>
                  <span className={`chip ${s.connected ? "chip-ok" : "chip-neutral"}`}>{s.connected ? "Conectada" : "Sin conectar"}</span>
                </div>
                <div className="text-xs text-ink-2">{s.realWorld}</div>
                <div className="serif mt-3 text-[28px] leading-none">{s.connected ? s.documents : "—"}</div>
                <div className="text-xs text-ink-2">documentos</div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-2">
            Para cambiar qué fuentes se leen, <Link href="/onboarding" className="underline underline-offset-4">vuelve al onboarding</Link>.
          </p>

          <div className="mt-8 flex items-center justify-between gap-3">
            <h2 className="serif text-[24px]">{mode === "grafo" ? "Cómo se conecta todo" : "Documentos"}</h2>
            <div className="flex rounded-[10px] border border-line p-0.5 text-[13px]" role="group" aria-label="Vista">
              {(["grafo", "tabla"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`rounded-[8px] px-3 py-1.5 capitalize ${mode === m ? "bg-white/[0.08] text-ink" : "text-ink-2 hover:text-ink"}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          {mode === "grafo" && (
            <div className="mt-4">
              {graph ? <KnowledgeGraph graph={graph} onOpenFile={setOpen} /> : <div className="h-[520px] animate-pulse rounded-[16px] bg-white/[0.03]" />}
            </div>
          )}

          <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
            {mode === "tabla" ? <MapTable rows={map.rows} onOpen={setOpen} /> : <GraphHelp />}
            <section className="card h-fit p-5">
              <h2 className="serif text-[22px]">Brechas</h2>
              <ul className="mt-3 space-y-2">
                {map.gaps.map((g, i) => (
                  <li key={i} className="flex gap-2 text-[13px]">
                    <span className="chip chip-warn shrink-0">Brecha</span>
                    <span>{g.text}</span>
                  </li>
                ))}
                {map.gaps.length === 0 && <li className="text-[13px] text-ink-2">Sin brechas detectadas.</li>}
              </ul>
            </section>
          </div>
        </>
      )}

      <SourceDrawer file={open} connected={profile.connected} onClose={() => setOpen(null)} />
    </div>
  );
}

function useGraph(connected: string[] | undefined) {
  const [g, setG] = useState<{ key: string; value: Graph } | null>(null);
  const key = connected?.join(",");
  useEffect(() => {
    if (key === undefined) return;
    let alive = true;
    fetch(`/api/grafo?fuentes=${encodeURIComponent(key)}`)
      .then((r) => r.json())
      .then((value: Graph) => alive && setG({ key, value }))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [key]);
  return g && g.key === key ? g.value : null;
}

function GraphHelp() {
  return (
    <section className="card h-fit p-5 text-[13px]">
      <h2 className="serif text-[22px]">Cómo leer el grafo</h2>
      <ul className="mt-3 space-y-2 text-ink-2">
        <li><span className="text-ink">Clientes</span> al centro; a su alrededor sus documentos, contactos y responsables.</li>
        <li><span className="text-ink">Fuentes</span> afuera: cada documento se une a la fuente de la que sale. Una fuente punteada no está conectada.</li>
        <li>La <span className="text-ink">línea punteada</span> une a un cliente con quien lo llevaba antes.</li>
        <li>El número ámbar sobre un cliente es su cantidad de <span className="text-ink">alertas</span>.</li>
        <li>Pasa el cursor para resaltar conexiones; haz clic para ver el detalle y abrir el documento.</li>
      </ul>
    </section>
  );
}
