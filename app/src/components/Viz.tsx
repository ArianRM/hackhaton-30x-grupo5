"use client";

import PitchApproval from "./PitchApproval";
import { useState } from "react";
import { parseViz, type Estado, type EstadoPaso, type VizBlock } from "@/lib/viz";
import { IconCopy } from "./icons";
import { useViz } from "./VizContext";
import { Src } from "./Src";
import { Acuerdos, Areas, Borrador, Brecha, Candado, Confirmar, Seccion, Tarjetas } from "./CaseBlocks";

type Open = (file: string, cita?: string) => void;

const PASO: Record<EstadoPaso, { chip: string; label: string; dot: string }> = {
  hecho: { chip: "chip-ok", label: "Hecho", dot: "bg-ok" },
  abierto: { chip: "chip-warn", label: "Abierto", dot: "bg-warn" },
  vencido: { chip: "chip-danger", label: "Vencido", dot: "bg-danger" },
  cambiado: { chip: "chip-neutral", label: "Cambiado", dot: "bg-ink-2" },
  futuro: { chip: "chip-neutral", label: "Próximo", dot: "bg-white/25" },
};
const KPI: Record<Estado, string> = { ok: "chip-ok", warn: "chip-warn", danger: "chip-danger", neutral: "chip-neutral" };
const KPI_TXT: Record<Estado, string> = { ok: "Bien", warn: "Atención", danger: "Crítico", neutral: "" };

function Title({ t }: { t?: string }) {
  return t ? <div className="mb-3 text-[13px] font-medium text-ink">{t}</div> : null;
}

/** Renders one ```mycelium block. While streaming the JSON is incomplete, so show a placeholder. */
export default function Viz({ raw, pending }: { raw: string; pending: boolean }) {
  const { onOpen } = useViz();
  const b = parseViz(raw);
  if (!b) {
    return pending ? (
      <div className="my-3 h-24 animate-pulse rounded-[16px] border border-line bg-white/[0.03]" aria-label="Armando visual" />
    ) : (
      <pre className="my-3 overflow-x-auto rounded-[10px] border border-line p-3 text-xs text-ink-2">{raw}</pre>
    );
  }
  return <div className="viz my-4">{render(b, onOpen)}</div>;
}

function render(b: VizBlock, onOpen: Open) {
  switch (b.type) {
    case "resumen":
      return (
        <div className="card p-5">
          <div className="serif text-[22px] leading-snug">{b.titulo}</div>
          {b.subtitulo && <div className="mt-1 text-[13px] text-ink-2">{b.subtitulo}</div>}
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {b.kpis.map((k, i) => (
              <div key={i} className="card-2 p-3">
                <div className="flex items-start justify-between gap-2 text-xs text-ink-2">
                  <span>{k.label}</span>
                  {k.estado && k.estado !== "neutral" && <span className={`chip ${KPI[k.estado]}`}>{KPI_TXT[k.estado]}</span>}
                </div>
                <div className="serif mt-2 text-[22px] leading-tight">{k.valor}</div>
                {k.fuente && <div className="mt-2"><Src f={k.fuente} cita={k.cita} onOpen={onOpen} /></div>}
              </div>
            ))}
          </div>
        </div>
      );

    case "flujo":
      return (
        <div className="card p-5">
          <Title t={b.titulo} />
          <ol className="flex flex-col gap-0 md:flex-row md:items-stretch">
            {b.pasos.map((p, i) => {
              const s = PASO[p.estado] ?? PASO.futuro;
              return (
                <li key={i} className="flex flex-1 items-stretch md:flex-col">
                  <div className="flex items-center md:mb-3 md:w-full">
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold text-[var(--bg-base)] ${s.dot}`}>{i + 1}</span>
                    {i < b.pasos.length - 1 && <span className="mx-2 hidden h-px flex-1 bg-line md:block" aria-hidden />}
                  </div>
                  <div className="ml-3 pb-4 md:ml-0 md:pr-4">
                    <span className={`chip ${s.chip}`}>{s.label}</span>
                    <div className="mt-1.5 text-[13px] leading-snug">{p.texto}</div>
                    {(p.quien || p.fecha) && <div className="mt-1 text-xs text-ink-2">{[p.quien, p.fecha].filter(Boolean).join(" · ")}</div>}
                    {p.fuente && <div className="mt-1.5"><Src f={p.fuente} cita={p.cita} onOpen={onOpen} /></div>}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      );

    case "linea-tiempo":
      return (
        <div className="card p-5">
          <Title t={b.titulo} />
          <ol className="relative ml-2 border-l border-line">
            {b.items.map((it, i) => (
              <li key={i} className="relative pb-4 pl-5 last:pb-0">
                <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface-1 bg-eyebrow" aria-hidden />
                <div className="text-xs text-ink-2">
                  {it.fecha}
                  {it.tipo && <span className="ml-2 uppercase tracking-wider text-eyebrow">{it.tipo}</span>}
                </div>
                <div className="mt-0.5 text-[13px] leading-snug">{it.texto}</div>
                {it.fuente && <div className="mt-1"><Src f={it.fuente} cita={it.cita} onOpen={onOpen} /></div>}
              </li>
            ))}
          </ol>
        </div>
      );

    case "pendientes":
      return (
        <div className="card p-5">
          <Title t={b.titulo ?? "Pendientes"} />
          <ul className="divide-y divide-line">
            {b.items.map((it, i) => {
              const s = PASO[it.estado] ?? PASO.abierto;
              return (
                <li key={i} className="flex flex-wrap items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                  <span className={`chip ${s.chip} w-[88px] justify-center`}>{s.label}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] leading-snug">{it.que}</div>
                    <div className="mt-0.5 text-xs text-ink-2">{it.quien}{it.fecha ? ` · ${it.fecha}` : " · fecha no consta"}</div>
                  </div>
                  <Src f={it.fuente} cita={it.cita} onOpen={onOpen} />
                </li>
              );
            })}
          </ul>
        </div>
      );

    case "personas": {
      const POST: Record<string, { chip: string; label: string }> = {
        "a-favor": { chip: "chip-ok", label: "A favor" },
        neutral: { chip: "chip-neutral", label: "Neutral" },
        "en-contra": { chip: "chip-danger", label: "En contra" },
        "no-consta": { chip: "chip-neutral", label: "No consta" },
      };
      return (
        <div className="card p-5">
          <Title t={b.titulo ?? "Quién es quién"} />
          <div className="grid gap-3 sm:grid-cols-2">
            {b.items.map((p, i) => (
              <div key={i} className="card-2 flex gap-3 p-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-[13px] font-semibold">
                  {p.nombre.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{p.nombre}</span>
                    {p.postura && <span className={`chip ${POST[p.postura]?.chip ?? "chip-neutral"}`}>{POST[p.postura]?.label ?? p.postura}</span>}
                  </div>
                  <div className="text-xs text-ink-2">{p.rol}</div>
                  {p.leImporta && <div className="mt-1.5 text-[13px] leading-snug">{p.leImporta}</div>}
                  {p.fuente && <div className="mt-1.5"><Src f={p.fuente} cita={p.cita} onOpen={onOpen} /></div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "barras": {
      const max = Math.max(...b.items.map((i) => i.valor), 0) || 1;
      const fmt = (v: number) => `${v.toLocaleString("es")}${b.unidad ? " " + b.unidad : ""}`;
      return (
        <figure className="card p-5" role="img" aria-label={`${b.titulo}: ${b.items.map((i) => `${i.label} ${fmt(i.valor)}`).join(", ")}`}>
          <figcaption className="mb-4 text-[13px] font-medium">{b.titulo}</figcaption>
          <div className="space-y-2.5">
            {b.items.map((it, i) => (
              <div key={i} className="group grid grid-cols-[minmax(90px,30%)_1fr] items-center gap-3" title={`${it.label}: ${fmt(it.valor)}`}>
                <div className="truncate text-[13px] text-ink-2">{it.label}</div>
                <div className="flex items-center gap-2">
                  <div className="h-3 rounded-r-[4px] bg-[#4fa865] transition-[filter] group-hover:brightness-110" style={{ width: `${Math.max(2, (it.valor / max) * 100)}%` }} />
                  <span className="shrink-0 text-xs tabular-nums text-ink">{fmt(it.valor)}</span>
                  {it.fuente && <Src f={it.fuente} cita={it.cita} onOpen={onOpen} />}
                </div>
              </div>
            ))}
          </div>
        </figure>
      );
    }

    case "oportunidades": {
      const PRI: Record<string, string> = { alta: "chip-ok", media: "chip-warn", baja: "chip-neutral" };
      return (
        <div className="grid gap-3">
          {b.titulo && <div className="text-[13px] font-medium">{b.titulo}</div>}
          {b.items.map((o, i) => (
            <div key={i} className="card p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="serif text-[20px]">{i + 1}. {o.empresa}</span>
                <span className="chip chip-neutral">{o.tipo}</span>
                {o.prioridad && <span className={`chip ${PRI[o.prioridad]}`}>Prioridad {o.prioridad}</span>}
              </div>
              <div className="mt-2 text-[13px] leading-snug">{o.motivo}</div>
              <dl className="mt-3 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-[auto_1fr]">
                {o.solucion && <><dt className="text-ink-2">Solución</dt><dd>{o.solucion}</dd></>}
                {o.contacto && <><dt className="text-ink-2">Contacto</dt><dd>{o.contacto}</dd></>}
                {o.porQueHoy && <><dt className="text-ink-2">Por qué hoy</dt><dd className="text-eyebrow">{o.porQueHoy}</dd></>}
              </dl>
              {o.fuente && <div className="mt-2"><Src f={o.fuente} cita={o.cita} onOpen={onOpen} /></div>}
            </div>
          ))}
        </div>
      );
    }

    case "alertas":
      return (
        <div className="rounded-[16px] border border-warn/30 bg-warn/[0.06] p-4">
          <div className="mb-2 text-[13px] font-medium text-warn">{b.titulo ?? "Brechas y alertas"}</div>
          <ul className="space-y-2">
            {b.items.map((a, i) => (
              <li key={i} className="flex flex-wrap items-start gap-2 text-[13px]">
                <span className={`chip ${a.nivel === "danger" ? "chip-danger" : "chip-warn"} shrink-0`}>{a.nivel === "danger" ? "Crítico" : "Atención"}</span>
                <span className="min-w-0 flex-1 leading-snug">{a.texto}</span>
                <Src f={a.fuente} cita={a.cita} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        </div>
      );

    case "correo":
      return <Correo b={b} />;
    case "seccion":
      return <Seccion b={b} />;
    case "tarjetas":
      return <Tarjetas b={b} />;
    case "acuerdos":
      return <Acuerdos b={b} />;
    case "brecha":
      return <Brecha b={b} />;
    case "candado":
      return <Candado b={b} />;
    case "areas":
      return <Areas b={b} />;
    case "aprobacion-pitch":
      return <PitchApproval/>;
    case "borrador":
      return <Borrador b={b} />;
    case "confirmar":
      return <Confirmar b={b} />;
  }
}

function Correo({ b }: { b: Extract<VizBlock, { type: "correo" }> }) {
  const [copied, setCopied] = useState(false);
  return (
    <details className="card group p-4">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <span className="text-[13px] font-medium">{b.titulo ?? "Borrador de correo"} <span className="font-normal text-ink-2">· {b.asunto}</span></span>
        <span className="text-xs text-ink-2 group-open:hidden">Ver</span>
      </summary>
      <div className="mt-3 whitespace-pre-wrap rounded-[10px] border border-line bg-black/20 p-3 text-[13px] leading-relaxed">{b.cuerpo}</div>
      <button
        onClick={async () => {
          await navigator.clipboard.writeText(`Asunto: ${b.asunto}\n\n${b.cuerpo}`);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
        className="btn-ghost mt-3 inline-flex items-center gap-1.5 text-[13px]"
      >
        <IconCopy className="h-4 w-4" /> {copied ? "Copiado" : "Copiar correo"}
      </button>
    </details>
  );
}
