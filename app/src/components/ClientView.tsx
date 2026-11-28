"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { ClientDossier, TimelineItem } from "@/lib/clients";
import { sourceForPath, SOURCES } from "@/lib/sources";
import { formatDate, useProfile } from "@/lib/useBrain";
import { contactChip, ESTADO_CHIP, hidesMoney, money, useClients } from "@/lib/useClients";
import SourceDrawer from "./SourceDrawer";
import StageBar from "./StageBar";
import { IconSpark } from "./icons";

const TIPO: Record<TimelineItem["tipo"], { label: string; color: string }> = {
  reunion: { label: "Reunión", color: "var(--goal-2)" },
  correo: { label: "Correo", color: "var(--goal-3)" },
  propuesta: { label: "Propuesta", color: "var(--status-warn)" },
  evento: { label: "Agendado", color: "var(--accent-eyebrow)" },
};

const PEND: Record<string, { cls: string; label: string }> = {
  hecho: { cls: "chip-ok", label: "Hecho" },
  abierto: { cls: "chip-warn", label: "Abierto" },
  vencido: { cls: "chip-danger", label: "Vencido" },
};

export default function ClientView() {
  const { cliente } = useParams<{ cliente: string }>();
  const { profile, ready } = useProfile();
  const connected = profile?.connected ?? SOURCES.map((s) => s.id);
  const c = useClients<ClientDossier>(ready ? connected : undefined, cliente);
  const [open, setOpen] = useState<string | null>(null);
  const hide = hidesMoney(profile?.reglas);

  if (c === undefined) return <div className="mx-auto max-w-6xl px-6 py-10"><div className="h-48 animate-pulse rounded-[16px] bg-white/[0.03]" /></div>;
  if (c === null) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-ink-2">No encontré ese cliente en las fuentes conectadas.</p>
        <Link href="/clientes" className="btn-ghost mt-4 inline-block">Volver a clientes</Link>
      </div>
    );
  }

  const est = ESTADO_CHIP[c.estado] ?? { cls: "chip-neutral", label: c.estado || "Sin estado" };
  const abiertos = c.pendientes.filter((p) => p.estado !== "hecho");
  const vencidos = c.pendientes.filter((p) => p.estado === "vencido");
  const contacto = contactChip(c.diasSinContacto);
  const ask = (q: string, caso: string) => `/preguntar?q=${encodeURIComponent(q)}&caso=${caso}`;
  const src = (f?: string) =>
    f ? (
      <button onClick={() => setOpen(f)} title={f} className="chip chip-neutral hover:text-ink">
        {sourceForPath(f)?.name ?? "Fuente"} · {f.split("/").pop()?.replace(/\.md$/, "")}
      </button>
    ) : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/clientes" className="text-xs text-ink-2 hover:text-ink">← Clientes</Link>

      {/* Header */}
      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="eyebrow">Cliente · {c.sector || "sector no consta"}</div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="serif text-[40px] leading-tight">{c.empresa}</h1>
            <span className={`chip ${est.cls}`}>{est.label}</span>
          </div>
          {c.descripcion && <p className="mt-1 max-w-2xl text-ink-2">{c.descripcion}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={ask(`Soy el nuevo responsable de ${c.empresa}. Hazme el resumen de traspaso.`, "traspaso")} className="btn-cta inline-flex items-center gap-2 text-[13px]">
            <IconSpark className="h-4 w-4" /> Resumen de traspaso
          </Link>
          {c.proximoEvento && (
            <Link href={ask(`Prepárame la ficha de mi reunión con ${c.empresa} del ${c.proximoEvento.fecha} a las ${c.proximoEvento.hora}.`, "preparar")} className="btn-ghost text-[13px]">
              Preparar reunión
            </Link>
          )}
        </div>
      </div>

      {/* Ownership: the handoff story */}
      <div className="card-2 mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-[13px]">
        <div>
          <span className="text-ink-2">Responsable: </span>
          <span className="font-medium">{c.responsable ?? "no consta"}</span>
          {c.responsableDesde && (
            <span className="text-ink-2"> desde el {c.responsableDesde}{c.diasConResponsable !== undefined ? ` (${c.diasConResponsable} ${c.diasConResponsable === 1 ? "día" : "días"})` : ""}</span>
          )}
        </div>
        {c.responsablesAnteriores.length > 0 && (
          <div className="text-ink-2">
            <span>Antes: </span>
            {c.responsablesAnteriores.join(" · ")}
          </div>
        )}
        {c.responsablesAnteriores.length > 0 && (
          <span className="chip chip-warn">Cuenta recibida: revisa pendientes y alertas</span>
        )}
      </div>

      {/* Progress */}
      <section className="card mt-4 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="serif text-[22px]">Avance</h2>
          <span className="text-xs text-ink-2">Próximo paso: <span className="text-ink">{c.proximoPaso || "no consta"}</span></span>
        </div>
        <StageBar etapa={c.etapa} perdido={c.perdido} />
      </section>

      {/* Time KPIs */}
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Tiempo en el proceso" value={c.diasEnProceso !== undefined ? `${c.diasEnProceso} días` : "no consta"} hint={c.inicio ? `Desde el ${c.inicio}` : undefined} />
        <Kpi label="Último contacto" value={c.ultimoContacto ?? "no consta"} chip={c.perdido ? undefined : contacto} />
        <Kpi label="Pendientes abiertos" value={String(abiertos.length)} chip={vencidos.length ? { cls: "chip-danger", label: `${vencidos.length} ${vencidos.length === 1 ? "vencido" : "vencidos"}` } : abiertos.length ? undefined : { cls: "chip-ok", label: "Al día" }} />
        <Kpi
          label="Próxima reunión"
          value={c.proximoEvento ? formatDate(c.proximoEvento.fecha) : "Sin agendar"}
          hint={c.proximoEvento ? `${c.proximoEvento.hora} · ${c.proximoEvento.titulo}` : undefined}
          chip={c.proximoEvento || c.perdido ? undefined : { cls: "chip-warn", label: "Agendar" }}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        {/* History */}
        <Section title="Historial" note="Todo lo que pasó con este cliente, en orden.">
          {c.timeline.length === 0 ? (
            <Empty>No hay interacciones registradas en las fuentes conectadas.</Empty>
          ) : (
            <ol className="relative ml-2 border-l border-line">
              {c.timeline.map((t, i) => (
                <li key={i} className="relative pb-5 pl-5 last:pb-0">
                  <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface-1" style={{ background: TIPO[t.tipo].color }} aria-hidden />
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                    <span>{t.fecha}</span>
                    <span className="uppercase tracking-wider" style={{ color: TIPO[t.tipo].color }}>{TIPO[t.tipo].label}</span>
                  </div>
                  <div className="mt-0.5 text-[14px] font-medium leading-snug">{t.titulo}</div>
                  {t.detalle && <p className="mt-1 text-[13px] leading-snug text-ink-2">{hide ? t.detalle.replace(/\d[\d.,]*\s*USD/g, "[monto oculto]") : t.detalle}</p>}
                  <div className="mt-1.5">{src(t.file)}</div>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <div className="space-y-6">
          <Section title="Pendientes" note="Según las notas de reunión. El resumen de traspaso los cruza con los correos.">
            {c.pendientes.length === 0 ? (
              <Empty>No hay pendientes registrados.</Empty>
            ) : (
              <ul className="divide-y divide-line">
                {[...c.pendientes].sort((a, b) => order(a.estado) - order(b.estado)).map((p, i) => (
                  <li key={i} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className={`chip ${PEND[p.estado].cls} w-[76px] shrink-0 justify-center`}>{PEND[p.estado].label}</span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] leading-snug">{p.texto}</div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-2">
                        <span>Acordado el {p.fecha}</span>
                        {src(p.file)}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Acuerdos">
            {c.acuerdos.length === 0 ? (
              <Empty>No constan acuerdos.</Empty>
            ) : (
              <ul className="space-y-2.5">
                {c.acuerdos.map((a, i) => (
                  <li key={i} className="text-[13px] leading-snug">
                    <span className="mr-2 text-ok" aria-hidden>✓</span>
                    {hide ? a.texto.replace(/~?\d[\d.,]*\s*USD/g, "[monto oculto]") : a.texto}
                    <div className="mt-1 flex items-center gap-2 text-xs text-ink-2">{a.fecha} {src(a.file)}</div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Contactos">
            {c.contactos.length === 0 ? (
              <Empty>Contacto principal: {c.contactoPrincipal || "no consta"}.</Empty>
            ) : (
              <div className="grid gap-2">
                {c.contactos.map((p) => (
                  <div key={p.nombre} className="flex items-start gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold">
                      {p.nombre.replace(/^Dr[a]?\.\s*/, "").split(" ").map((w) => w[0]).slice(0, 2).join("")}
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

          <Section title="Propuestas">
            {c.propuestas.length === 0 ? (
              <Empty>No hay propuestas registradas.</Empty>
            ) : (
              <ul className="space-y-2.5">
                {c.propuestas.map((p) => (
                  <li key={p.file} className="flex flex-wrap items-center gap-2 text-[13px]">
                    <span className="font-medium">v{p.version}</span>
                    <span className="text-ink-2">{p.fecha}</span>
                    <span>{money(p.monto, hide)}</span>
                    <span className={`chip ${p.estado === "firmada" ? "chip-ok" : p.estado === "perdida" ? "chip-danger" : "chip-warn"}`}>{p.estado}</span>
                    {src(p.file)}
                    {p.motivo && <div className="w-full text-xs text-ink-2">Motivo: {p.motivo}</div>}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-3 text-xs text-ink-2">Valor estimado en el CRM: <span className="text-ink">{money(c.valorEstimado, hide)}</span></div>
          </Section>

          {(c.objeciones.length > 0 || c.necesidades.length > 0) && (
            <Section title="Necesidades y objeciones">
              {c.necesidades.length > 0 && (
                <ul className="space-y-1.5 text-[13px]">
                  {c.necesidades.map((n) => <li key={n}><span className="mr-2 text-eyebrow">●</span>{n}</li>)}
                </ul>
              )}
              {c.objeciones.length > 0 && (
                <ul className="mt-3 space-y-1.5 text-[13px]">
                  {c.objeciones.map((o, i) => (
                    <li key={i} className="flex flex-wrap items-center gap-2"><span className="chip chip-warn">Objeción</span>{o.texto}</li>
                  ))}
                </ul>
              )}
            </Section>
          )}

          {c.brechas.length > 0 && (
            <div className="rounded-[16px] border border-warn/30 bg-warn/[0.06] p-4">
              <div className="mb-2 text-[13px] font-medium text-warn">Brechas y alertas</div>
              <ul className="space-y-2">
                {c.brechas.map((b, i) => (
                  <li key={i} className="flex flex-wrap items-start gap-2 text-[13px]">
                    <span className="chip chip-warn shrink-0">Atención</span>
                    <span className="min-w-0 flex-1 leading-snug">{b.texto}</span>
                    {src(b.file)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      <SourceDrawer file={open} connected={connected} onClose={() => setOpen(null)} />
    </div>
  );
}

const order = (e: string) => (e === "vencido" ? 0 : e === "abierto" ? 1 : 2);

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
