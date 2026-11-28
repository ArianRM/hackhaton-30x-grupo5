"use client";

import Link from "next/link";
import { useState } from "react";
import { useBrainMap, useProfile } from "@/lib/useBrain";
import MapTable from "@/components/MapTable";
import SourceDrawer from "@/components/SourceDrawer";

export default function Mapa() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile?.connected);
  const [open, setOpen] = useState<string | null>(null);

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

          <div className="mt-8 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <MapTable rows={map.rows} onOpen={setOpen} />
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
