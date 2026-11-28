"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { ClientDossier } from "@/lib/clients";
import { accessQs } from "@/lib/profile";
import { chipLabel, shortDate, SOURCES } from "@/lib/sources";
import { formatDate, useProfile } from "@/lib/useBrain";
import { contactChip, etapaChip, useClients } from "@/lib/useClients";
import SourceDrawer from "./SourceDrawer";
import StageBar from "./StageBar";
import { IconArrowRight, IconLock, IconSpark } from "./icons";

const TIPO: Record<string, { label: string; color: string }> = {
  chat: { label: "WhatsApp", color: "var(--laura)" },
  audio: { label: "Audio", color: "var(--laura)" },
  correo: { label: "Correo", color: "var(--goal-3)" },
  llamada: { label: "Llamada", color: "var(--goal-2)" },
  mensaje: { label: "Slack", color: "var(--accent-eyebrow)" },
  cotizacion: { label: "Cotización", color: "var(--status-warn)" },
  enviado: { label: "Enviado", color: "var(--decide)" },
  traspaso: { label: "Traspaso", color: "var(--decide)" },
  reactivada: { label: "Reactivada", color: "var(--decide)" },
  evento: { label: "Agendado", color: "var(--accent-eyebrow)" },
};

const ACU: Record<string, { cls: string; label: string }> = {
  hecho: { cls: "chip-ok", label: "Cumplido" },
  abierto: { cls: "chip-warn", label: "Vigente" },
  vencido: { cls: "chip-danger", label: "Vencido" },
};

export default function ClientView() {
  const { cliente } = useParams<{ cliente: string }>();
  const { profile, ready } = useProfile();
  // Without onboarding, read with every sample source connected (and no Finanzas access).
  const viewer = profile ?? (ready ? { connected: SOURCES.map((s) => s.id) } : undefined);
  const c = useClients<ClientDossier>(viewer, cliente);
  const [open, setOpen] = useState<string | null>(null);
  const nombre = profile?.nombre?.trim() || "Sofía";

  if (c === undefined) return <div className="mx-auto max-w-6xl px-6 py-10"><div className="h-48 animate-pulse rounded-[16px] bg-white/[0.03]" /></div>;
  if (c === null) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-ink-2">No encontré ese cliente en las fuentes conectadas.</p>
        <Link href="/clientes" className="btn-ghost mt-4 inline-block">Volver a clientes</Link>
      </div>
    );
  }

  const est = etapaChip(c);
  const abiertos = c.acuerdos.filter((p) => p.estado !== "hecho");
  const vencidos = c.acuerdos.filter((p) => p.estado === "vencido");
  const contacto = contactChip(c.diasSinContacto);
  const ask = (q: string, caso: string) => `/preguntar?q=${encodeURIComponent(q)}&caso=${caso}`;
  const src = (f?: string, label?: string) =>
    f ? (
      <button onClick={() => setOpen(f)} title={f} className="chip chip-neutral hover:text-ink">
        {label ?? chipLabel(f)}
      </button>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/clientes" className="text-xs text-ink-2 hover:text-ink">← Clientes</Link>

      {/* Header */}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow">Customer 360 · {c.segmento || "segmento no consta"}</div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="serif text-[40px] leading-tight">{c.empresa}</h1>
            <span className={`chip ${est.cls}`}>{est.label}</span>
            {c.dependeDeLaura ? <span className="chip chip-laura">Depende de Laura</span> : <span className="chip chip-decide">{nombre} decide</span>}
          </div>
          {c.descripcion && <p className="mt-1 max-w-2xl text-ink-2">{c.descripcion}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {c.proximoEvento && (
            <Link href={ask(`Tengo reunión con ${c.empresa} el ${c.proximoEvento.fecha} a las ${c.proximoEvento.hora}. ¿Qué necesito saber?`, "preparar")} className="btn-cta inline-flex items-center gap-2 text-[13px]">
              <IconSpark className="h-4 w-4" /> Briefing de cliente
            </Link>
          )}
          {abiertos.length > 0 && (
            <Link href={ask(`¿Qué le prometió Laura a ${c.empresa} y qué falta?`, "retomar")} className={`${c.proximoEvento ? "btn-ghost" : "btn-cta"} text-[13px]`}>
              Ver acuerdos
            </Link>
          )}
          {c.etapaKey === "cotizado" && !c.reactivada && (
            <Link href={ask(`¿Por qué no cerramos con ${c.empresa} y cómo lo rescato?`, "rescatar")} className="btn-ghost text-[13px]">
              Reactivar cuenta
            </Link>
          )}
          <Link href={ask(`Me pasaron ${c.empresa}. Hazme el resumen de traspaso.`, "traspaso")} className="btn-ghost text-[13px]">
            Resumen de traspaso
          </Link>
        </div>
      </div>

      {/* Ownership: the handoff story */}
      <div className={`${c.dependeDeLaura ? "panel-laura" : "panel-decide"} mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-[13px]`}>
        <div>
          <span className="text-ink-2">Responsable: </span>
          <span className="font-medium">{c.responsable ?? "no consta"}</span>
          {c.responsableDesde && (
            <span className="text-ink-2"> desde el {c.responsableDesde}{c.diasConResponsable !== undefined ? ` (${c.diasConResponsable} ${c.diasConResponsable === 1 ? "día" : "días"})` : ""}</span>
          )}
        </div>
        {c.responsablesAnteriores.length > 0 && <div className="text-ink-2">Antes: {c.responsablesAnteriores.join(" · ")}</div>}
        {c.dependeMotivo && <div className="w-full text-laura">{c.dependeMotivo}</div>}
      </div>

      {/* Progress */}
      <section className="card mt-4 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="serif text-[22px]">Avance</h2>
          <span className="text-xs text-ink-2">Próximo paso: <span className="text-ink">{c.proximoPaso || "no consta"}</span></span>
        </div>
        <StageBar etapa={c.etapa} perdido={c.perdido} />
        {c.ultimoAvance && (
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
            <span className="text-ink-2">Último avance:</span>
            <span>{c.ultimoAvance.texto}</span>
            {src(c.ultimoAvance.file, c.ultimoAvance.chip)}
          </div>
        )}
      </section>

      {/* KPIs */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Tiempo en el proceso" value={c.diasEnProceso !== undefined ? `${c.diasEnProceso} días` : "no consta"} hint={c.inicio ? `Desde el ${c.inicio}` : undefined} />
        <Kpi label="Último contacto" value={c.ultimoContacto ? shortDate(c.ultimoContacto) : "no consta"} chip={contacto} />
        <Kpi label="Pendientes abiertos" value={String(abiertos.length)} chip={vencidos.length ? { cls: "chip-danger", label: `${vencidos.length} ${vencidos.length === 1 ? "vencido" : "vencidos"}` } : abiertos.length ? undefined : { cls: "chip-ok", label: "Al día" }} />
        <Kpi
          label="Próxima reunión"
          value={c.proximoEvento ? formatDate(c.proximoEvento.fecha) : "Sin agendar"}
          hint={c.proximoEvento ? `${c.proximoEvento.hora} · ${c.proximoEvento.titulo}` : undefined}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Section title="Historial" note="Todo lo que pasó con este cliente, en orden, con su fuente.">
          {c.timeline.length === 0 ? (
            <Empty>No hay interacciones registradas en las fuentes conectadas.</Empty>
          ) : (
            <ol className="relative ml-2 border-l border-line">
              {c.timeline.map((t, i) => {
                const tipo = TIPO[t.tipo] ?? { label: t.tipo, color: "var(--text-secondary)" };
                return (
                  <li key={i} className="relative pb-5 pl-5 last:pb-0">
                    <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface-1" style={{ background: tipo.color }} aria-hidden />
                    <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                      <span>{shortDate(t.fecha)}</span>
                      <span className="uppercase tracking-wider" style={{ color: tipo.color }}>{tipo.label}</span>
                      {t.quien && <span>· {t.quien}</span>}
                    </div>
                    <div className="mt-0.5 text-[14px] font-medium leading-snug">{t.titulo}</div>
                    {t.detalle && <p className="mt-1 whitespace-pre-line text-[13px] leading-snug text-ink-2">{t.detalle}</p>}
                    {t.file && <div className="mt-1.5">{src(t.file, t.chip)}</div>}
                  </li>
                );
              })}
            </ol>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Acuerdos" note="Vencidos primero. Si se traspasan, se ve a nombre de quién quedan.">
            {c.acuerdos.length === 0 ? (
              <Empty>No encontré acuerdos en lo que puedo leer.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {c.acuerdos.map((a, i) => (
                  <li key={i} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className={`chip ${a.reasignado ? "chip-decide" : ACU[a.estado].cls} w-[84px] shrink-0 justify-center`}>{a.reasignado ? "Traspasado" : ACU[a.estado].label}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] leading-snug">{a.texto}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
                        <span className="chip chip-laura">Acordó {a.acordo}</span>
                        {a.fecha && <span>{shortDate(a.fecha)}</span>}
                        {a.estado === "abierto" && !a.due && <span>· Vigente, sin fecha acordada</span>}
                        {src(a.file, a.chip)}
                      </div>
                      {a.reasignado && (
                        <div className="mt-1.5 inline-flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="text-laura">{a.reasignado.de}</span>
                          <IconArrowRight className="h-3.5 w-3.5 text-ink-2" />
                          <span className="text-decide">{a.quien}</span>
                          <span className="text-ink-2">· nueva fecha {a.due ?? "no consta"}</span>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {c.cuenta && (
            <Section title="Estado de la cuenta">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <span className={`chip ${/al d[ií]a/i.test(c.cuenta.estado) ? "chip-ok" : "chip-neutral"}`}>{c.cuenta.estado}</span>
                {src(c.cuenta.file)}
                {c.cuenta.detalle === "restringido" && (
                  <span className="flex items-center gap-1.5 text-xs text-ink-2"><IconLock className="h-3.5 w-3.5" /> Detalle visible solo para Finanzas</span>
                )}
                {c.cuenta.detalle === "visible" && src(c.cuenta.detalleFile, "Detalle de pagos (Finanzas)")}
              </div>
            </Section>
          )}

          <Section title="Contactos">
            {c.contactos.length === 0 ? (
              <Empty>Contacto principal: {c.contactoPrincipal || "no consta"}.</Empty>
            ) : (
              <div className="grid gap-2">
                {c.contactos.map((p) => (
                  <div key={p.nombre} className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold">
                      {p.nombre.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <div className="text-[13px] leading-snug">
                      <div className="font-medium">{p.nombre}</div>
                      <div className="text-ink-2">{p.rol}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Section>

          {(c.cotizaciones.length > 0 || c.objeciones.length > 0) && (
            <Section title="Cotizaciones y objeciones">
              <ul className="space-y-2 text-[13px]">
                {c.cotizaciones.map((q) => (
                  <li key={q.file} className="flex flex-wrap items-center gap-2">
                    <span className="chip chip-neutral">{q.estado === "sin-respuesta" ? (c.reactivada ? "Reactivada" : "Sin respuesta") : q.estado}</span>
                    <span>{q.producto}</span>
                    {src(q.file, q.chip)}
                  </li>
                ))}
                {c.objeciones.map((o, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-2"><span className="chip chip-warn">Objeción</span>{o.texto} {src(o.file, o.chip)}</li>
                ))}
              </ul>
            </Section>
          )}

          {c.enviados.length > 0 && (
            <Section title="Mensajes aprobados" note="Envío simulado: registrado en Mycelium, no salió a WhatsApp ni Gmail.">
              <ul className="space-y-3">
                {c.enviados.map((e) => (
                  <li key={e.id} className="text-[13px]">
                    <div className="text-xs text-ink-2">{e.por} → {e.para || c.empresa} · {e.canal} · {shortDate(e.fecha.slice(0, 10))}</div>
                    <div className="mt-1 whitespace-pre-line leading-snug">{e.texto}</div>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {c.brechas.length > 0 && (
            <div className="panel-laura p-4">
              <div className="mb-2 text-[13px] font-medium text-laura">Brechas, faltantes y candados</div>
              <ul className="space-y-2">
                {c.brechas.map((b, i) => (
                  <li key={i} className="flex flex-wrap items-start gap-2 text-[13px]">
                    <span className={`chip shrink-0 ${b.kind === "candado" ? "chip-neutral" : b.kind === "brecha" ? "chip-laura" : "chip-alt"}`}>
                      {b.kind === "candado" ? "Candado" : b.kind === "brecha" ? "Brecha" : "Falta"}
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">{b.texto}</span>
                    {src(b.file)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <SourceDrawer file={open} access={accessQs(viewer)} onClose={() => setOpen(null)} />
    </div>
  );
}

function Kpi({ label, value, hint, chip }: { label: string; value: string; hint?: string; chip?: { cls: string; label: string } }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2 text-xs text-ink-2">
        <span>{label}</span>
        {chip && <span className={`chip ${chip.cls}`}>{chip.label}</span>}
      </div>
      <div className="serif mt-2 text-[24px] leading-tight first-letter:uppercase">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-2">{hint}</div>}
    </div>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card p-5">
      <h2 className="serif text-[22px]">{title}</h2>
      {note && <p className="mb-3 text-xs text-ink-2">{note}</p>}
      <div className={note ? "" : "mt-3"}>{children}</div>
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-ink-2">{children}</p>;
}
