"use client";

import Link from "next/link";
import { useState } from "react";
import { useBrainMap, useProfile, relativeDay } from "@/lib/useBrain";
import SourceDrawer from "@/components/SourceDrawer";
import { slugify } from "@/lib/stages";

const CASES = [
  { caso: "prospectar", eyebrow: "Prospección", title: "¿A quién le vendo hoy?", text: "Empresas del historial con interés en lo que ofrecemos, con motivo y contacto sugerido." },
  { caso: "estado", eyebrow: "Seguimiento", title: "¿Qué quedó pendiente?", text: "Acuerdos, compromisos y alertas de un cliente, cada uno con su fuente." },
  { caso: "preparar", eyebrow: "Preparación", title: "Ficha de mi próxima reunión", text: "Contexto, quién es quién, historial, objeciones y preguntas sugeridas." },
];

export default function Home() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile?.connected);
  const [open, setOpen] = useState<string | null>(null);

  if (!ready) return null;

  if (!profile?.completedAt) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="eyebrow">01 · Inicio</div>
        <h1 className="serif mt-3 text-[44px] leading-tight">Tu segundo cerebro comercial</h1>
        <p className="mt-3 max-w-xl text-ink-2">
          Mycelium lee tu CRM, notas de reunión, correos y propuestas, y responde con fuentes citadas. Nunca inventa: si falta un dato, te lo dice.
        </p>
        <div className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <div className="font-medium">Empieza por el onboarding</div>
            <div className="text-[13px] text-ink-2">6 preguntas, conectas tus fuentes y ves tu primer resultado en menos de 15 minutos.</div>
          </div>
          <Link href="/onboarding" className="btn-cta">Comenzar</Link>
        </div>
      </div>
    );
  }

  const ev = map?.nextEvent;
  const overdue = map?.pending.filter((p) => p.overdue) ?? [];
  const guided = ev ? `Prepárame la ficha de mi reunión con ${ev.empresa} del ${ev.date} a las ${ev.time}.` : "";

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="eyebrow">01 · Inicio</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">Hola. Esto es lo que importa hoy.</h1>
      {map ? (
        <p className="mt-2 max-w-3xl text-ink-2">
          Tengo {profile.connected.length} {profile.connected.length === 1 ? "fuente conectada" : "fuentes conectadas"}: {map.counts.clientes} clientes,{" "}
          {map.counts.oportunidadesAbiertas} oportunidades abiertas y {map.counts.pendientesAbiertos} pendientes sin cerrar
          {overdue.length > 0 && <span className="text-warn"> ({overdue.length} {overdue.length === 1 ? "vencido" : "vencidos"})</span>}.
        </p>
      ) : (
        <p className="mt-2 animate-pulse text-ink-2">Leyendo tus fuentes…</p>
      )}

      {ev && (
        <Link href={`/preguntar?q=${encodeURIComponent(guided)}&caso=preparar`} className="card mt-8 block p-6 transition hover:border-cta/50">
          <div className="eyebrow text-[11px]">Tu próxima reunión · {relativeDay(ev.date, map!.today)} a las {ev.time}</div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="serif text-[26px]">{ev.empresa} — {ev.title}</div>
              <div className="text-[13px] text-ink-2">{ev.attendees}</div>
            </div>
            <span className="btn-cta">✦ Pregúntame por tu reunión</span>
          </div>
        </Link>
      )}

      {map && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Clientes" value={map.counts.clientes} />
          <Kpi label="Oportunidades abiertas" value={map.counts.oportunidadesAbiertas} />
          <Kpi label="Pendientes abiertos" value={map.counts.pendientesAbiertos} chip={overdue.length ? { cls: "chip-warn", text: `${overdue.length} ${overdue.length === 1 ? "vencido" : "vencidos"}` } : { cls: "chip-ok", text: "Al día" }} />
          <Kpi label="Brechas de información" value={map.gaps.length} chip={map.gaps.length ? { cls: "chip-warn", text: "Revisar" } : { cls: "chip-ok", text: "Completo" }} />
        </div>
      )}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {CASES.map((c) => (
          <Link key={c.caso} href={`/preguntar?caso=${c.caso}`} className="card p-5 transition hover:border-cta/50">
            <div className="eyebrow text-[11px]">{c.eyebrow}</div>
            <div className="serif mt-2 text-[22px]">{c.title}</div>
            <p className="mt-1 text-[13px] text-ink-2">{c.text}</p>
          </Link>
        ))}
      </div>

      {map && (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <section className="card p-5">
            <h2 className="serif text-[22px]">Pendientes</h2>
            {map.pending.length === 0 ? (
              <p className="mt-3 text-[13px] text-ink-2">No hay pendientes abiertos en las fuentes conectadas.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {map.pending.map((p, i) => (
                  <li key={i} className="flex items-start gap-3 text-[13px]">
                    <span className={`chip ${p.overdue ? "chip-danger" : "chip-neutral"} shrink-0`}>{p.overdue ? "Vencido" : p.due ? `Antes del ${p.due}` : "Abierto"}</span>
                    <div className="min-w-0">
                      <div>{p.text}</div>
                      <div className="flex flex-wrap gap-x-2 text-xs text-ink-2">
                        <Link href={`/clientes/${slugify(p.empresa)}`} className="font-medium text-ink hover:underline">{p.empresa}</Link>
                        <button onClick={() => setOpen(p.file)} className="underline decoration-line underline-offset-4 hover:text-ink">
                          {p.who} · {p.file}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-5">
            <h2 className="serif text-[22px]">Brechas</h2>
            <p className="text-[13px] text-ink-2">Lo que no encontré. No lo invento: te aviso para que lo completes.</p>
            <ul className="mt-3 space-y-2">
              {map.gaps.map((g, i) => (
                <li key={i} className="flex gap-2 text-[13px]">
                  <span className="chip chip-warn shrink-0">Brecha</span>
                  {g.file ? (
                    <button onClick={() => setOpen(g.file!)} className="text-left hover:underline">{g.text}</button>
                  ) : (
                    <span>{g.text}</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      <SourceDrawer file={open} connected={profile.connected} onClose={() => setOpen(null)} />
    </div>
  );
}

function Kpi({ label, value, chip }: { label: string; value: number; chip?: { cls: string; text: string } }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[13px] text-ink-2">{label}</div>
        {chip && <span className={`chip ${chip.cls}`}>{chip.text}</span>}
      </div>
      <div className="serif mt-3 text-[36px] leading-none">{value}</div>
    </div>
  );
}
