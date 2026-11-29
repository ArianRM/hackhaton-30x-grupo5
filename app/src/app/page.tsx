"use client";

import { PITCH_DEMO } from "@/lib/pitch-config";
import { PitchApprovalSummary } from "@/components/PitchApproval";
import Link from "next/link";
import { useState } from "react";
import type { ClientDossier } from "@/lib/clients";
import { accessQs } from "@/lib/profile";
import { useBrainMap, useProfile, relativeDay } from "@/lib/useBrain";
import { contactChip, etapaChip, useClients } from "@/lib/useClients";
import { shortDate } from "@/lib/sources";
import SourceDrawer from "@/components/SourceDrawer";
import OnboardingGlyph from "@/components/OnboardingGlyph";
import { IconArrowRight } from "@/components/icons";

type Filtro = "todos" | "atencion" | "reunion";

const vencidosDe = (c: ClientDossier) => c.acuerdos.filter((a) => a.estado === "vencido").length;
const requiereAtencion = (c: ClientDossier) => vencidosDe(c) > 0 || c.dependeDeLaura;

/** Mis clientes: one place for the portfolio. Today's meeting, then one short row per client; the detail lives in /clientes/[slug]. */
export default function MisClientes() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile);
  const clients = useClients<ClientDossier[]>(profile?.completedAt ? profile : undefined);
  const [filtro, setFiltro] = useState<Filtro>("todos");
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
        <div className="card mt-8 flex flex-wrap items-center justify-between gap-4 p-6">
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

  const all = clients ?? [];
  const atencion = all.filter(requiereAtencion).length;
  const conReunion = all.filter((c) => c.proximoEvento).length;
  // Clients that need something first, then those with a meeting, then the rest.
  const rank = (c: ClientDossier) => (requiereAtencion(c) ? 0 : c.proximoEvento ? 1 : 2);
  const visibles = all
    .filter((c) => (filtro === "atencion" ? requiereAtencion(c) : filtro === "reunion" ? !!c.proximoEvento : true))
    .sort((a, b) => rank(a) - rank(b));
  const gaps = map?.gaps ?? [];

  const filtros: { id: Filtro; label: string; n: number }[] = [
    { id: "todos", label: "Todos", n: all.length },
    { id: "atencion", label: "Requieren atención", n: atencion },
    { id: "reunion", label: "Con reunión", n: conReunion },
  ];

  return (
    <div className="ui-clients-home mx-auto max-w-5xl px-6 py-10">
      <div className="eyebrow">Mis clientes</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">Hola, {nombre}</h1>
      {clients ? (
        <p className="mt-2 text-ink-2">
          {all.length} {all.length === 1 ? "cliente" : "clientes"}
          {atencion > 0 ? <> · <span className="text-laura">{atencion} {atencion === 1 ? "requiere" : "requieren"} tu atención</span></> : " · todo al día"}
        </p>
      ) : (
        <p className="mt-2 animate-pulse text-ink-2">Leyendo tus fuentes…</p>
      )}

      {clients?.some(c=>c.slug==="casa-verde")&&<PitchApprovalSummary/>}
      {PITCH_DEMO&&clients&&<div className="pitch-value-strip">
        {profile?.connected.includes("whatsapp")&&<Link href="/preguntar?caso=retomar&q=Qu%C3%A9%20qued%C3%B3%20pendiente%20con%20Caf%C3%A9%20Altura"><small>Para hoy · Café Altura</small><strong>Retoma la ficha técnica pendiente</strong><span>Seguimiento de compromisos →</span></Link>}
        {profile?.connected.includes("drive")&&<Link href="/preguntar?caso=rescatar&q=Qu%C3%A9%20oportunidades%20puedo%20recuperar"><small>Valor por capturar</small><strong>2 oportunidades para tu pipeline</strong><span>Hostal La Ceiba y Panadería Trigal →</span></Link>}
      </div>}

      {ev && (
        <Link data-tour="home-dia" href={`/preguntar?q=${encodeURIComponent(guided)}&caso=preparar`} className="ui-next-meeting panel-decide mt-8 flex flex-wrap items-center justify-between gap-4 p-5 transition hover:brightness-110">
          <div>
            <div className="eyebrow text-[11px]"><OnboardingGlyph kind="calendar"/>Próxima reunión · {relativeDay(ev.date, map!.today)} a las {ev.time}</div>
            <div className="serif mt-1 text-[22px]">{ev.empresa} · {ev.title}</div>
            <div className="text-[13px] text-ink-2">{ev.attendees}</div>
          </div>
          <span className="btn-cta"><OnboardingGlyph kind="calendar"/>Ver el briefing<IconArrowRight/></span>
        </Link>
      )}

      <section className="mt-8" data-tour="home-cartera">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar clientes">
          {filtros.map((f) => (
            <button
              key={f.id}
              role="tab"
              aria-selected={filtro === f.id}
              onClick={() => setFiltro(f.id)}
              className={`rounded-[10px] border px-3 py-1.5 text-[13px] transition ${filtro === f.id ? "border-cta/60 bg-cta/10 text-ink" : "border-line text-ink-2 hover:text-ink"}`}
            >
              {f.label} <span className="ml-1 text-ink-2">{f.n}</span>
            </button>
          ))}
        </div>

        <div className="ui-client-list mt-4 overflow-hidden"><div className="ui-client-list-head" aria-hidden="true"><span>Cliente y contacto</span><span>Próximo paso</span><span>Seguimiento</span></div>
          {clients === undefined && <div className="m-4 h-24 animate-pulse rounded-[10px] bg-white/[0.03]" />}
          {clients === null && <p className="p-5 text-danger">No pude cargar tus clientes.</p>}
          {clients && visibles.length === 0 && <p className="p-5 text-[13px] text-ink-2">No hay clientes en este filtro.</p>}
          {visibles.map((c) => {
            const est = etapaChip(c);
            const vencidos = vencidosDe(c);
            const contacto = contactChip(c.perdido ? undefined : c.diasSinContacto);
            const paso = c.proximoEvento ? `${c.proximoEvento.titulo} · ${shortDate(c.proximoEvento.fecha)} ${c.proximoEvento.hora}` : c.proximoPaso !== "no consta" ? c.proximoPaso : "";
            return (
              <Link
                key={c.slug}
                href={`/clientes/${c.slug}`}
                className="ui-client-row group"
              >
                <div className="ui-client-identity min-w-0"><span className="ui-client-initials" aria-hidden="true">{c.empresa.split(" ").map(word=>word[0]).slice(0,2).join("")}</span><div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="serif text-[19px]">{c.empresa}</span>
                    <span className={`ui-client-stage-label ${est.cls}`}>{est.label}</span>
                  </div>
                  <div className="mt-0.5 truncate text-xs text-ink-2">
                    {c.contactoPrincipal !== "no consta" ? c.contactoPrincipal : "Contacto no consta"}
                  </div>
                </div></div>
                <div className="min-w-0 text-[13px]">
                  <div className="ui-client-next-label text-xs text-ink-2"><OnboardingGlyph kind={c.proximoEvento?"calendar":"progress"}/>Próximo paso</div>
                  <div className="truncate">{paso || <span className="text-ink-2">No consta</span>}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2 md:justify-end">
                  {vencidos > 0 && <span className="chip chip-danger"><OnboardingGlyph kind="warning"/>{vencidos} {vencidos === 1 ? "vencido" : "vencidos"}</span>}
                  {c.dependeDeLaura && <span className="chip chip-laura" title={c.dependeMotivo}><OnboardingGlyph kind="equipo"/>Depende de Laura</span>}
                  {!vencidos && !c.dependeDeLaura && !c.perdido && <span className={`chip ${contacto.cls}`}>{contacto.label}</span>}
                  <IconArrowRight className="hidden h-4 w-4 text-ink-2 transition group-hover:translate-x-0.5 group-hover:text-ink md:block" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {gaps.length > 0 && (
        <details className="card mt-6 p-5">
          <summary className="cursor-pointer select-none text-[14px]">
            Lo que no encontré <span className="text-ink-2">· {gaps.length}</span>
          </summary>
          <p className="mt-2 text-[13px] text-ink-2">No lo invento: te aviso para que lo completes o lo confirmes.</p>
          <ul className="mt-3 space-y-2">
            {gaps.map((g, i) => (
              <li key={i} className="flex gap-2 text-[13px]">
                <span className={`chip shrink-0 ${g.kind === "candado" ? "chip-neutral" : g.kind === "brecha" ? "chip-laura" : "chip-alt"}`}>
                  {g.kind === "candado" ? "Candado" : g.kind === "brecha" ? "Brecha" : "Falta"}
                </span>
                {g.file ? <button onClick={() => setOpen(g.file!)} className="text-left hover:underline">{g.text}</button> : <span>{g.text}</span>}
              </li>
            ))}
          </ul>
        </details>
      )}

      <SourceDrawer file={open} access={accessQs(profile)} onClose={() => setOpen(null)} />
    </div>
  );
}
