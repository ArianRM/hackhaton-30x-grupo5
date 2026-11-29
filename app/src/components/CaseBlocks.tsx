"use client";

// Visual blocks from the case boards: rescue cards, agreements, gap ("encontré · falta · recomiendo"),
// lock, draft (approve / edit / discard, never sent automatically) and "¿Esto es correcto?".
import { PITCH_DEMO, PREDECESSOR } from "@/lib/pitch-config";
import { recordPitchAction } from "@/lib/pitch-store";
import { useState } from "react";
import type { Estado as Shared } from "@/lib/estado";
import { notifyDataChanged } from "@/lib/useBrain";
import { shortDate } from "@/lib/sources";
import type { VizBlock } from "@/lib/viz";
import { IconArrowRight, IconCheck, IconLock } from "./icons";
import { Src } from "./Src";
import { useViz } from "./VizContext";

type B<T extends VizBlock["type"]> = { b: Extract<VizBlock, { type: T }> };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const same = (a: string, b: string) => norm(a) === norm(b);
const when = (iso: string) => `${shortDate(iso.slice(0, 10))}, ${iso.slice(11, 16)}`;

async function postEstado(body: Record<string, unknown>): Promise<Shared> {
  if(PITCH_DEMO)return recordPitchAction(body);
  const r = await fetch("/api/estado", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  // The server can answer with an empty body when it fails (e.g. on Vercel): show a clear message, not a JSON error.
  const v = r ? ((await r.json().catch(() => null)) as (Shared & { error?: string }) | null) : null;
  if (!r || !r.ok || !v) throw new Error(v?.error ?? "No pude guardar el cambio. Inténtalo de nuevo en unos segundos.");
  notifyDataChanged();
  return v as Shared;
}

export function Seccion({ b }: B<"seccion">) {
  return (
    <div className="mt-6 flex items-center gap-3">
      {b.n !== undefined && <span className="grid h-6 w-6 place-items-center rounded-full bg-white/10 text-xs font-semibold">{b.n}</span>}
      <h3 className="serif text-[22px] leading-tight">{b.titulo}</h3>
    </div>
  );
}

export function Tarjetas({ b }: B<"tarjetas">) {
  const { estado, ask } = useViz();
  const items = [...b.items].sort((x, y) => (x.prioridad ?? 99) - (y.prioridad ?? 99));
  return (
    <div className="grid gap-3">
      {b.titulo && <div className="text-[13px] font-medium">{b.titulo}</div>}
      {items.map((t, i) => {
        const reactivada = estado && Object.keys(estado.reactivados).find((k) => same(k, t.cliente));
        const sinContacto = !t.aQuien?.trim();
        return (
          <div key={i} className={`${sinContacto ? "panel-alt" : "card"} p-4`}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="serif text-[20px]">{t.prioridad ?? i + 1}. {t.cliente}</span>
              {reactivada ? <span className="chip chip-decide">Reactivada</span> : <span className="chip chip-neutral">Cotización sin cierre</span>}
              {sinContacto && <span className="chip chip-alt">Sin contacto</span>}
            </div>
            <dl className="mt-3 grid gap-x-4 gap-y-1.5 text-[13px] sm:grid-cols-[150px_1fr]">
              <dt className="text-ink-2">Qué pidió</dt><dd>{t.quePidio}</dd>
              <dt className="text-ink-2">Por qué se paró</dt><dd>{t.porQueSeParo}</dd>
              <dt className="text-ink-2">Último contacto</dt><dd><span className="chip chip-laura mr-1.5">{PREDECESSOR}</span>{t.ultimoContacto}</dd>
              {t.porQueHoy && <><dt className="text-ink-2">Por qué hoy</dt><dd className="text-eyebrow">{t.porQueHoy}</dd></>}
              <dt className="text-ink-2">A quién escribir</dt>
              <dd>{sinContacto ? <span className="text-alt">No encontré a quién escribir</span> : t.aQuien}</dd>
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Src f={t.fuente} cita={t.cita} />
              {!sinContacto && !reactivada && ask && (
                <button onClick={() => ask(`Prepara el mensaje para reactivar a ${t.cliente}.`)} className="btn-ghost ml-auto inline-flex items-center gap-1.5 text-[13px]">
                  Redactar mensaje <IconArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const ACUERDO = {
  vencido: { chip: "chip-danger", label: "Vencido" },
  vigente: { chip: "chip-warn", label: "Vigente" },
  cumplido: { chip: "chip-ok", label: "Cumplido" },
} as const;

export function Acuerdos({ b }: B<"acuerdos">) {
  const { estado } = useViz();
  const order = { vencido: 0, vigente: 1, cumplido: 2 };
  const items = [...b.items].sort((x, y) => order[x.estado] - order[y.estado]);
  return (
    <div className="card p-5">
      <div className="mb-3 text-[13px] font-medium">{b.titulo ?? `Acuerdos con ${b.cliente}`}</div>
      <ul className="divide-y divide-line">
        {items.map((a, i) => {
          const r = a.estado !== "cumplido" && estado ? [...estado.reasignados].reverse().find((x) => same(x.cliente, b.cliente) && norm(a.que).includes(norm(x.pendiente)) ) : undefined;
          const s = ACUERDO[a.estado] ?? ACUERDO.vigente;
          return (
            <li key={i} className="flex flex-wrap items-start gap-3 py-3 first:pt-0 last:pb-0">
              <span className={`chip ${r ? "chip-decide" : s.chip} w-[92px] justify-center`}>{r ? "Traspasado" : s.label}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] leading-snug">{a.que}</div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-ink-2">
                  <span className="chip chip-laura">Acordó {a.acordo}</span>
                  {a.fecha && <span>{a.fecha}</span>}
                  {a.estado === "vigente" && !a.due && !r && <span>· Vigente, sin fecha acordada</span>}
                  {a.due && !r && <span>· vence {a.due}</span>}
                </div>
                {r && (
                  <div className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-[8px] border border-line px-2 py-1 text-xs">
                    <span className="text-laura">{r.de}</span>
                    <IconArrowRight className="h-3.5 w-3.5 text-ink-2" />
                    <span className="text-decide">{r.quien}</span>
                    <span className="text-ink-2">· nueva fecha {r.due ?? "no consta"} · {when(r.fecha)}</span>
                  </div>
                )}
              </div>
              <Src f={a.fuente} cita={a.cita} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Brecha({ b }: B<"brecha">) {
  return (
    <div className="panel-laura p-5">
      <div className="flex items-center gap-2">
        <span className="chip chip-laura">Brecha</span>
        <span className="text-[14px] font-medium">{b.titulo ?? "Hay un dato sin respaldo escrito"}</span>
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <div>
          <div className="eyebrow text-[11px]">Encontré</div>
          <ul className="mt-2 space-y-2">
            {b.encontre.map((e, i) => (
              <li key={i} className="text-[13px] leading-snug">
                {e.texto}
                {e.fuente && <div className="mt-1"><Src f={e.fuente} cita={e.cita} /></div>}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <div className="eyebrow text-[11px] text-laura">Falta</div>
          <p className="mt-2 text-[13px] leading-snug">{b.falta}</p>
        </div>
        <div>
          <div className="eyebrow text-[11px] text-decide">Recomiendo</div>
          <p className="mt-2 text-[13px] leading-snug">{b.recomiendo}</p>
        </div>
      </div>
    </div>
  );
}

export function Candado({ b }: B<"candado">) {
  return (
    <div className="card flex flex-wrap items-center gap-3 p-4">
      <IconLock className="h-5 w-5 text-ink-2" />
      {b.titulo && <span className="text-[13px] text-ink-2">{b.titulo}</span>}
      <span className={`chip ${/al d[ií]a/i.test(b.valor) ? "chip-ok" : "chip-neutral"}`}>{b.valor}</span>
      {b.detalle && <span className="text-[13px] text-ink-2">{b.detalle}</span>}
      <span className="ml-auto"><Src f={b.fuente} /></span>
    </div>
  );
}

export function Areas({ b }: B<"areas">) {
  return (
    <div>
      {b.titulo && <div className="mb-3 text-[13px] font-medium">{b.titulo}</div>}
      <div className="grid gap-3 md:grid-cols-3">
        {b.items.map((a, i) => (
          <div key={i} className="card p-4">
            <div className="eyebrow text-[11px]">{a.area}</div>
            <div className="mt-2 text-[13px] leading-snug">{a.texto}</div>
            {a.quien && <div className="mt-1 text-xs text-ink-2">{a.quien}</div>}
            {a.candado && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-ink-2">
                <IconLock className="h-3.5 w-3.5" /> {a.candado}
              </div>
            )}
            {a.fuente && <div className="mt-2"><Src f={a.fuente} cita={a.cita} /></div>}
          </div>
        ))}
      </div>
    </div>
  );
}

const EFECTO_TXT = {
  reactivar: (c: string) => `${c} pasa a Reactivada y entra a tu pipeline.`,
  reasignar: (_c: string, n: string, due?: string) => `El pendiente pasa a nombre de ${n}${due ? ` con nueva fecha ${due}` : ""}.`,
  ninguno: () => "",
};

export function Borrador({ b }: B<"borrador">) {
  const { estado, nombre } = useViz();
  const [texto, setTexto] = useState(b.texto);
  const [editing, setEditing] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const efecto = b.efecto ?? "ninguno";
  const sent = estado?.enviados.find((e) => same(e.cliente, b.cliente) && (norm(e.texto) === norm(texto) || norm(e.texto) === norm(b.texto)));

  if (discarded) {
    return (
      <div className="panel-alt flex items-center justify-between gap-3 p-3 text-[13px]">
        <span className="text-ink-2">Borrador descartado. No se envió nada.</span>
        <button onClick={() => setDiscarded(false)} className="btn-ghost text-[13px]">Deshacer</button>
      </div>
    );
  }

  const approve = async () => {
    setBusy(true);
    setError("");
    try {
      await postEstado({ accion: "enviar", cliente: b.cliente, para: b.para, canal: b.canal, texto, efecto, pendiente: b.pendiente, due: b.due, por: nombre, adjuntos:b.adjuntos, completaPendiente:b.completaPendiente });
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pude registrar el envío.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="panel-decide p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip chip-decide">{sent ? "Enviado" : "Borrador"}</span>
        <span className="text-[14px] font-medium">Para {b.para}</span>
        <span className="text-[13px] text-ink-2">· {b.canal}</span>
      </div>
      {b.contexto && <p className="mt-2 text-[13px] text-ink-2">{b.contexto}</p>}
      {editing && !sent ? (
        <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={Math.min(10, texto.split("\n").length + 2)} aria-label="Editar borrador"
          className="mt-3 w-full rounded-[10px] border border-line bg-black/20 p-3 text-[13px] leading-relaxed outline-none focus:border-cta/60" />
      ) : (
        <div className="mt-3 whitespace-pre-wrap rounded-[10px] border border-line bg-black/20 p-3 text-[13px] leading-relaxed">{sent?.texto ?? texto}</div>
      )}

      {b.adjuntos?.length&&<div className="pitch-evidence" aria-label="Documentos adjuntos del borrador">{b.adjuntos.map(f=><Src key={f} f={f}/>)}</div>}
      {sent ? (
        <div className="mt-3 space-y-1 text-[13px]">
          <div className="flex items-center gap-1.5 text-decide"><IconCheck className="h-4 w-4" /> Enviado por {sent.por} · {when(sent.fecha)}</div>
          {PITCH_DEMO&&b.completaPendiente?<div className="text-ink-2">Pendiente completado en la demo · ficha técnica adjunta.</div>:efecto !== "ninguno" && <div className="text-ink-2">{EFECTO_TXT[efecto](b.cliente, sent.por, b.due)}</div>}
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <button onClick={approve} disabled={busy || !texto.trim()} className="btn-cta text-[13px]">{busy ? "Enviando…" : "Aprobar y enviar"}</button>
            <button onClick={() => setEditing((v) => !v)} className="btn-ghost text-[13px]">{editing ? "Listo" : "Editar"}</button>
            <button onClick={() => setDiscarded(true)} className="btn-ghost text-[13px]">Descartar</button>
          </div>
          {error && <p className="mt-2 text-[13px] text-danger">{error}</p>}
          <p className="mt-2 text-xs text-ink-2">Nunca envío automático: sale solo cuando lo apruebas. En este prototipo el envío es simulado: queda registrado con su fecha, no sale a WhatsApp ni a Gmail.</p>
        </>
      )}
    </div>
  );
}

export function Confirmar({ b }: B<"confirmar">) {
  const { estado, nombre } = useViz();
  const [mode, setMode] = useState<"ask" | "fix">("ask");
  const [nota, setNota] = useState("");
  const [busy, setBusy] = useState(false);
  const last = estado?.fichas.filter((f) => same(f.cliente, b.cliente)).pop();

  const save = async (correcto: boolean) => {
    setBusy(true);
    try {
      await postEstado({ accion: "confirmar", cliente: b.cliente, correcto, nota, por: nombre });
      // A correction also goes to the team's corrections file, which the agent reads before answering.
      if (!PITCH_DEMO && !correcto && nota.trim()) {
        await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: false, text: nota, context: `Ficha de ${b.cliente}` }) });
      }
      setMode("ask");
    } finally {
      setBusy(false);
    }
  };

  if (last && mode === "ask") {
    return (
      <div className="card flex flex-wrap items-center gap-2 p-4 text-[13px]">
        <IconCheck className="h-4 w-4 text-decide" />
        {last.correcto ? `Ficha confirmada por ${last.por}` : `Ficha corregida por ${last.por}: ${last.nota ?? ""}`}
        <span className="text-ink-2">· {when(last.fecha)}</span>
        <button onClick={() => setMode("fix")} className="btn-ghost ml-auto text-[13px]">Corregir algo más</button>
      </div>
    );
  }

  return (
    <div className="panel-decide p-4">
      <div className="text-[14px] font-medium">{b.pregunta ?? "¿Esto es correcto?"}</div>
      {mode === "ask" ? (
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={() => save(true)} disabled={busy} className="btn-cta text-[13px]">Sí, es correcto</button>
          <button onClick={() => setMode("fix")} className="btn-ghost text-[13px]">No, corregir</button>
        </div>
      ) : (
        <div className="mt-3">
          <textarea value={nota} onChange={(e) => setNota(e.target.value)} rows={3} placeholder="¿Qué está mal o qué falta?" aria-label="Corrección"
            className="w-full rounded-[10px] border border-line bg-black/20 p-3 text-[13px] outline-none focus:border-cta/60" />
          <div className="mt-2 flex gap-2">
            <button onClick={() => save(false)} disabled={busy || !nota.trim()} className="btn-cta text-[13px]">Guardar corrección</button>
            <button onClick={() => setMode("ask")} className="btn-ghost text-[13px]">Cancelar</button>
          </div>
        </div>
      )}
    </div>
  );
}
