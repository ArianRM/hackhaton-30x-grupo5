"use client";

import Link from "next/link";
import { useState } from "react";
import type { ClientDossier } from "@/lib/clients";
import { MODULES } from "@/lib/modules";
import { accessQs } from "@/lib/profile";
import { useBrainMap, useProfile, relativeDay } from "@/lib/useBrain";
import { etapaChip, useClients } from "@/lib/useClients";
import { shortDate } from "@/lib/sources";
import SourceDrawer from "@/components/SourceDrawer";
import { IconLock } from "@/components/icons";

/** Mi cartera: "¿En qué está cada cliente?" One row per client, plus the day-1 guided question and the three cases. */
export default function Home() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile);
  const clients = useClients<ClientDossier[]>(profile?.completedAt ? profile : undefined);
  const [open, setOpen] = useState<string | null>(null);

  if (!ready) return null;

  if (!profile?.completedAt) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="eyebrow">Mycelium Ventas</div>
        <h1 className="serif mt-3 text-[44px] leading-tight">La memoria compartida del equipo comercial</h1>
        <p className="mt-3 max-w-xl text-ink-2">
          Lo que se sabe de cada cliente hoy vive en una persona: su WhatsApp, su correo, su memoria. Truffle lo junta en un solo lugar, con la fuente de cada dato y con permisos.
        </p>
        <div className="panel-laura mt-8 p-5 text-[14px] leading-relaxed">
          Laura se va de vacaciones. Mañana Sofía negocia con Casa Verde. Lo que Laura ofreció está en un audio. Sofía no lo sabe.
        </div>
        <div className="card mt-6 flex flex-wrap items-center justify-between gap-4 p-6">
          <div>
            <div className="font-medium">Empieza por el onboarding</div>
            <div className="text-[13px] text-ink-2">Mapeo tus fuentes, te señalo lo que falta y te dejo lista la primera pregunta.</div>
          </div>
          <Link href="/onboarding" className="btn-cta">Comenzar</Link>
        </div>
      </div>
    );
  }

  const nombre = profile.nombre?.trim() || "Sofía";
  const ev = map?.nextEvent;
  const tomorrow = map ? new Date(Date.parse(map.today) + 86_400_000).toISOString().slice(0, 10) : "";
  const guided = ev ? (ev.date === tomorrow ? `Mañana negocio con ${ev.empresa}. ¿Qué necesito saber?` : `Tengo reunión con ${ev.empresa} el ${ev.date} a las ${ev.time}. ¿Qué necesito saber?`) : "";
  const dependen = clients?.filter((c) => c.dependeDeLaura).length ?? 0;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="eyebrow">Mi cartera</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">Hola, {nombre}. ¿En qué está cada cliente?</h1>
      {clients ? (
        <p className="mt-2 max-w-3xl text-ink-2">
          {clients.length} clientes. {dependen > 0 ? <><span className="text-laura">{dependen} todavía dependen de Laura</span>, que está de vacaciones.</> : "Ninguno depende ya de Laura."}
        </p>
      ) : (
        <p className="mt-2 animate-pulse text-ink-2">Leyendo tus fuentes…</p>
      )}

      {ev ? (
        <Link data-tour="home-dia" href={`/preguntar?q=${encodeURIComponent(guided)}&caso=preparar`} className="panel-decide mt-8 block p-6 transition hover:brightness-110">
          <div className="eyebrow text-[11px]">Pregunta del día 1 · {relativeDay(ev.date, map!.today)} a las {ev.time}</div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="serif text-[26px]">{ev.empresa} · {ev.title}</div>
              <div className="text-[13px] text-ink-2">{ev.attendees}</div>
            </div>
            <span className="btn-cta">✦ Pregúntame por tu reunión de mañana</span>
          </div>
        </Link>
      ) : map ? (
        <Link data-tour="home-dia" href="/preguntar?caso=preparar" className="panel-alt mt-8 block p-6">
          <div className="text-[13px] text-ink-2">No veo reuniones en tu Calendar.</div>
          <div className="serif mt-1 text-[22px]">¿Con qué cliente negocias?</div>
        </Link>
      ) : null}

      <section className="mt-8" data-tour="home-cartera">
        <div className="overflow-x-auto rounded-[16px] border border-line">
          <table className="w-full min-w-[820px] text-[13px]">
            <thead className="text-left text-xs text-ink-2">
              <tr className="border-b border-line">
                <th className="px-4 py-3 font-normal">Cliente</th>
                <th className="px-4 py-3 font-normal">Etapa</th>
                <th className="px-4 py-3 font-normal">Último avance</th>
                <th className="px-4 py-3 font-normal">Próximo paso</th>
                <th className="px-4 py-3 font-normal">¿Depende de Laura?</th>
              </tr>
            </thead>
            <tbody>
              {clients === undefined && (
                <tr><td colSpan={5} className="px-4 py-6"><div className="h-20 animate-pulse rounded-[10px] bg-white/[0.03]" /></td></tr>
              )}
              {clients === null && <tr><td colSpan={5} className="px-4 py-6 text-danger">No pude cargar la cartera.</td></tr>}
              {clients?.map((c) => {
                const est = etapaChip(c);
                return (
                  <tr key={c.slug} className="border-b border-line align-top last:border-0">
                    <td className="px-4 py-3">
                      <Link href={`/clientes/${c.slug}`} className="serif text-[18px] hover:underline">{c.empresa}</Link>
                      <div className="text-xs text-ink-2">{c.contactoPrincipal !== "no consta" ? c.contactoPrincipal : "Contacto no consta"}</div>
                    </td>
                    <td className="px-4 py-3"><span className={`chip ${est.cls}`}>{est.label}</span></td>
                    <td className="max-w-[300px] px-4 py-3">
                      {c.ultimoAvance ? (
                        <>
                          <div className="line-clamp-2 leading-snug">{c.ultimoAvance.texto}</div>
                          {c.ultimoAvance.file ? (
                            <button onClick={() => setOpen(c.ultimoAvance!.file!)} className="chip chip-neutral mt-1 hover:text-ink">{c.ultimoAvance.chip}</button>
                          ) : (
                            <span className="chip chip-neutral mt-1">{c.ultimoAvance.chip} · {shortDate(c.ultimoAvance.fecha)}</span>
                          )}
                        </>
                      ) : (
                        <span className="text-ink-2">No consta</span>
                      )}
                    </td>
                    <td className="max-w-[240px] px-4 py-3 leading-snug">
                      {c.proximoEvento ? `${c.proximoEvento.titulo} · ${shortDate(c.proximoEvento.fecha)} ${c.proximoEvento.hora}` : c.proximoPaso === "no consta" ? <span className="text-ink-2">No consta</span> : c.proximoPaso}
                    </td>
                    <td className="max-w-[260px] px-4 py-3">
                      {c.dependeDeLaura ? (
                        <>
                          <span className="chip chip-laura">Sí</span>
                          <div className="mt-1 text-xs leading-snug text-ink-2">{c.dependeMotivo}</div>
                        </>
                      ) : (
                        <span className="chip chip-decide">No, {nombre} decide</span>
                      )}
                      {c.bloqueados.length > 0 && (
                        <div className="mt-1 flex items-center gap-1 text-xs text-ink-2"><IconLock className="h-3.5 w-3.5" /> {c.bloqueados.length} {c.bloqueados.length === 1 ? "fuente restringida" : "fuentes restringidas"}</div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-ink-2">
          <span className="text-decide">Verde</span>: {nombre} decide · <span className="text-laura">Durazno</span>: depende de Laura · <span className="text-alt">Rosa</span>: estado alternativo.
        </p>
      </section>

      <div className="mt-10 grid gap-4 md:grid-cols-3">
        {MODULES.map((m) => (
          <Link key={m.id} href={`/preguntar?caso=${m.id}`} className={`card flex flex-col p-5 transition hover:border-cta/50 ${m.star ? "ring-1 ring-cta/30" : ""}`}>
            <div className="flex items-center gap-2">
              <span className="chip chip-neutral w-fit" style={{ color: m.color }}>Caso {Number(m.n)} · {m.mira}</span>
              {m.star && <span className="chip chip-decide">★ Estrella</span>}
            </div>
            <div className="serif mt-3 text-[24px]">{m.name}</div>
            <p className="mt-1 flex-1 text-[13px] text-ink-2">{m.desc}</p>
            <p className="mt-3 text-xs text-ink-2">Pregunta: <span className="text-ink">{m.question}</span></p>
          </Link>
        ))}
      </div>
      <p className="mt-3 text-xs text-ink-2">Si la pantalla muestra una reunión, es Briefing de cliente; si muestra acuerdos, Seguimiento de compromisos; si muestra oportunidades, Reactivación de cuentas.</p>

      {map && map.gaps.length > 0 && (
        <section className="card mt-8 p-5">
          <h2 className="serif text-[22px]">Lo que no encontré</h2>
          <p className="text-[13px] text-ink-2">No lo invento: te aviso para que lo completes o lo confirmes.</p>
          <ul className="mt-3 space-y-2">
            {map.gaps.map((g, i) => (
              <li key={i} className="flex gap-2 text-[13px]">
                <span className={`chip shrink-0 ${g.kind === "candado" ? "chip-neutral" : g.kind === "brecha" ? "chip-laura" : "chip-alt"}`}>
                  {g.kind === "candado" ? "Candado" : g.kind === "brecha" ? "Brecha" : "Falta"}
                </span>
                {g.file ? <button onClick={() => setOpen(g.file!)} className="text-left hover:underline">{g.text}</button> : <span>{g.text}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <SourceDrawer file={open} access={accessQs(profile)} onClose={() => setOpen(null)} />
    </div>
  );
}
