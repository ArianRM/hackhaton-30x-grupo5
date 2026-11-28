"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SOURCES, type SourceId } from "@/lib/sources";
import type { BrainMap } from "@/lib/brain";
import { accessQs, clearProfile, type Profile } from "@/lib/profile";
import { useProfile } from "@/lib/useBrain";
import MapTable from "@/components/MapTable";

type Q = { key: keyof Profile; title: string; why: string; options: string[]; multi?: boolean; placeholder: string };

const QUESTIONS: Q[] = [
  { key: "nombre", title: "¿Cómo te llamas?", why: "Firmo tus borradores con tu nombre y dejo registro de quién aprobó cada envío.", options: ["Sofía"], placeholder: "Tu nombre…" },
  { key: "rol", title: "¿En qué área trabajas?", why: "Define qué puedes ver: el detalle de pagos de Reishi es solo para Finanzas.", options: ["Ventas", "Finanzas", "Operaciones", "Líder comercial"], placeholder: "Otra área…" },
  { key: "cartera", title: "¿Qué clientes recibes o llevas?", why: "Así sé qué cuentas mapear primero.", options: ["Recibo la cartera de Laura", "Tengo mi propia cartera", "Ambas"], placeholder: "Restaurantes, cafeterías, hoteles…" },
  { key: "rutina", title: "¿Qué te quita más tiempo hoy?", why: "Con eso elijo qué mostrarte primero.", options: ["Preparar negociaciones", "Retomar lo que acordó otra persona", "Rescatar cotizaciones olvidadas"], placeholder: "Cuéntame tu semana típica…" },
  { key: "herramientas", title: "¿Dónde vive lo que se sabe de cada cliente?", why: "Es la base del mapa de fuentes.", options: ["WhatsApp", "Gmail", "Drive", "Calendar", "Slack", "Llamadas", "Reishi"], multi: true, placeholder: "Otra herramienta…" },
  { key: "reglas", title: "¿Hay información que no debo consultar?", why: "Configuro los límites desde el inicio. Los chats que Laura no autorizó ya quedan fuera.", options: ["Nada más", "Datos personales de contactos"], placeholder: "Por ejemplo: un cliente o un chat en particular…" },
  { key: "exito", title: "¿Qué te gustaría resolver en 30 días?", why: "Será la métrica de valor.", options: ["Negociar sin depender de Laura", "No perder acuerdos", "Reactivar cotizaciones olvidadas"], placeholder: "Tu meta en tus palabras…" },
];

const SCAN_STEPS = ["Revisando qué chats autorizó Laura", "Clasificando chats, audios, correos, cotizaciones y llamadas", "Enlazando cada dato con su cliente, su canal y su fecha"];

export default function Onboarding() {
  const router = useRouter();
  const { profile, update } = useProfile();
  const [phase, setPhase] = useState<"A" | "B" | "C">("A");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [free, setFree] = useState<Record<string, string>>({});
  const [connected, setConnected] = useState<SourceId[]>([]);
  const [scanStep, setScanStep] = useState(-1);
  const [map, setMap] = useState<BrainMap | null>(null);
  const [validation, setValidation] = useState<"pending" | "ok" | "fix" | "sent">("pending");
  const [fixText, setFixText] = useState("");

  const q = QUESTIONS[step];
  const value = (k: string) => [...(answers[k] ?? []), free[k]?.trim()].filter(Boolean).join(", ");
  const isFinanzas = /finanzas/i.test(value("rol"));
  const nombre = value("nombre").split(",")[0]?.trim() || "Sofía";

  function pick(opt: string) {
    setAnswers((a) => {
      const cur = a[q.key] ?? [];
      if (q.multi) return { ...a, [q.key]: cur.includes(opt) ? cur.filter((x) => x !== opt) : [...cur, opt] };
      return { ...a, [q.key]: cur[0] === opt ? [] : [opt] };
    });
  }

  async function scan() {
    setMap(null);
    for (let i = 0; i < SCAN_STEPS.length; i++) {
      setScanStep(i);
      await new Promise((r) => setTimeout(r, 650));
    }
    const m: BrainMap = await fetch(`/api/mapa?${accessQs({ connected, finanzas: isFinanzas })}`).then((r) => r.json());
    setMap(m);
    setScanStep(SCAN_STEPS.length);
  }

  async function sendFix() {
    if (!fixText.trim()) return;
    await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ok: false, text: fixText, context: "validación del mapa en el onboarding" }) });
    setValidation("sent");
  }

  function finish(to = "/") {
    const p: Profile = {
      nombre, finanzas: isFinanzas,
      rol: value("rol"), cartera: value("cartera"), rutina: value("rutina"),
      herramientas: value("herramientas"), reglas: value("reglas"), exito: value("exito"),
      connected, mapValidated: validation !== "pending", completedAt: new Date().toISOString(),
    };
    update(p);
    router.push(to);
  }

  /** Wipes the saved profile and connected sources so the onboarding starts from zero. */
  function restart() {
    clearProfile();
    setPhase("A");
    setStep(0);
    setAnswers({});
    setFree({});
    setConnected([]);
    setScanStep(-1);
    setMap(null);
    setValidation("pending");
    setFixText("");
  }

  const phases = [
    { id: "A", label: "Entrevista" },
    { id: "B", label: "Mapa de fuentes" },
    { id: "C", label: "Primer día" },
  ];

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="eyebrow">Onboarding</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">Empecemos por entenderte</h1>
      <p className="mt-2 text-ink-2">Mapeo tus fuentes, te señalo lo que falta y te dejo lista tu primera pregunta.</p>

      {profile?.completedAt && (
        <div className="card-2 mt-6 flex flex-wrap items-center justify-between gap-3 p-4 text-[13px]">
          <span className="text-ink-2">
            Ya completaste el onboarding el {new Date(profile.completedAt).toLocaleDateString("es")}. Reiniciar borra tus respuestas y las fuentes conectadas.
          </span>
          <button onClick={restart} className="btn-ghost">Reiniciar onboarding</button>
        </div>
      )}

      <ol className="mt-8 flex gap-6 border-b border-line text-[13px]">
        {phases.map((p, i) => {
          const active = p.id === phase;
          const done = phases.findIndex((x) => x.id === phase) > i;
          return (
            <li key={p.id} className={`-mb-px border-b-2 pb-3 ${active ? "border-cta text-ink" : "border-transparent text-ink-2"}`}>
              {done ? "✓ " : `${i + 1}. `}
              {p.label}
            </li>
          );
        })}
      </ol>

      {phase === "A" && (
        <section className="card mt-8 p-8">
          <div className="flex items-center justify-between text-xs text-ink-2">
            <span>Pregunta {step + 1} de {QUESTIONS.length}</span>
            <div className="flex gap-1" aria-hidden>
              {QUESTIONS.map((_, i) => (
                <span key={i} className={`h-1 w-8 rounded-full ${i <= step ? "bg-cta" : "bg-white/10"}`} />
              ))}
            </div>
          </div>
          <h2 className="serif mt-6 text-[28px] leading-snug">{q.title}</h2>
          <p className="mt-1 text-[13px] text-ink-2">{q.why}</p>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Respuestas rápidas">
            {q.options.map((o) => {
              const on = (answers[q.key] ?? []).includes(o);
              return (
                <button
                  key={o}
                  onClick={() => pick(o)}
                  aria-pressed={on}
                  className={`rounded-[10px] border px-4 py-2 text-[13px] transition ${on ? "border-cta bg-cta/15 text-ink" : "border-line text-ink-2 hover:text-ink"}`}
                >
                  {o}
                </button>
              );
            })}
          </div>
          <input
            value={free[q.key] ?? ""}
            onChange={(e) => setFree((f) => ({ ...f, [q.key]: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && (step < QUESTIONS.length - 1 ? setStep(step + 1) : setPhase("B"))}
            placeholder={q.placeholder}
            aria-label="Respuesta libre"
            className="field mt-4 w-full px-4 py-2.5"
          />
          <div className="mt-8 flex items-center justify-between">
            <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className="btn-ghost text-[13px] disabled:opacity-30">
              Atrás
            </button>
            {step < QUESTIONS.length - 1 ? (
              <button onClick={() => setStep(step + 1)} className="btn-ghost text-[13px]">
                {value(q.key) ? "Siguiente" : "Saltar"}
              </button>
            ) : (
              <button onClick={() => setPhase("B")} className="btn-cta text-[13px]">
                Listo, mapear mi información
              </button>
            )}
          </div>
        </section>
      )}

      {phase === "B" && (
        <section className="mt-8 space-y-6">
          <div className="card p-6">
            <h2 className="serif text-[22px]">Conecta tus fuentes</h2>
            <p className="mt-1 text-[13px] text-ink-2">
              Tú decides qué se lee. Lo que no conectes queda fuera de todas las respuestas.
              <span className="ml-1 chip chip-neutral">Demo: cada fuente son archivos de ejemplo</span>
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SOURCES.map((s) => {
                const on = connected.includes(s.id);
                return (
                  <div key={s.id} className="card-2 flex flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-medium">{s.name}</div>
                        <div className="text-xs text-ink-2">{s.realWorld}</div>
                      </div>
                      <span className={`chip ${on ? "chip-ok" : "chip-neutral"}`}>{on ? "Conectada" : "Sin conectar"}</span>
                    </div>
                    <p className="mt-2 flex-1 text-[13px] text-ink-2">{s.description}</p>
                    <button
                      onClick={() => setConnected((c) => (on ? c.filter((x) => x !== s.id) : [...c, s.id]))}
                      className="btn-ghost mt-3 text-[13px]"
                    >
                      {on ? "Desconectar" : "Autorizar"}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button onClick={() => setConnected(SOURCES.map((s) => s.id))} className="btn-ghost text-[13px]">
                Autorizar todas
              </button>
              <button onClick={scan} disabled={!connected.length || (scanStep >= 0 && scanStep < SCAN_STEPS.length)} className="btn-cta text-[13px]">
                Escanear {connected.length ? `${connected.length} ${connected.length === 1 ? "fuente" : "fuentes"}` : ""}
              </button>
            </div>
          </div>

          {scanStep >= 0 && (
            <div className="card p-6" aria-live="polite">
              <ul className="space-y-2 text-[13px]">
                {SCAN_STEPS.map((s, i) => (
                  <li key={s} className={i <= scanStep ? "text-ink" : "text-ink-2/50"}>
                    {i < scanStep || map ? "✓" : i === scanStep ? "…" : "·"} {s}
                  </li>
                ))}
              </ul>

              {map && (
                <div className="mt-6">
                  <h3 className="serif text-[22px]">
                    Encontré {map.counts.clientes} clientes, {map.counts.contactos} contactos y {map.counts.documentos} documentos. ¿Es correcto?
                  </h3>
                  {validation === "pending" && (
                    <div className="mt-4 flex gap-2">
                      <button onClick={() => setValidation("ok")} className="btn-ghost text-[13px]">Sí, es correcto</button>
                      <button onClick={() => setValidation("fix")} className="btn-ghost text-[13px]">Hay algo mal</button>
                    </div>
                  )}
                  {validation === "ok" && <p className="mt-3 text-[13px] text-ok">Perfecto, lo dejo así.</p>}
                  {validation === "fix" && (
                    <div className="mt-4 flex gap-2">
                      <input value={fixText} onChange={(e) => setFixText(e.target.value)} placeholder="¿Qué está mal? Ej.: Hostal La Ceiba ya no está interesado" className="field flex-1 px-4 py-2" />
                      <button onClick={sendFix} className="btn-ghost text-[13px]">Guardar corrección</button>
                    </div>
                  )}
                  {validation === "sent" && <p className="mt-3 text-[13px] text-ok">Guardé tu corrección en la memoria; la tendré en cuenta en cada respuesta.</p>}

                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    <div className="card-2 p-4 text-[13px]">
                      <div className="font-medium">Permisos</div>
                      <p className="mt-1 text-ink-2">
                        {!connected.includes("whatsapp")
                          ? "WhatsApp no está conectado."
                          : map.gaps.some((g) => g.kind === "candado" && /chat/i.test(g.text))
                            ? "Leo solo los chats de WhatsApp que Laura autorizó. Hay conversación que no puedo leer y no la uso."
                            : "Leo solo los chats de WhatsApp que Laura autorizó."}
                      </p>
                      <p className="mt-1 text-ink-2">
                        {isFinanzas ? "Eres de Finanzas: ves el detalle de pagos de Reishi." : "El detalle de pagos de Reishi es solo para Finanzas; tú ves el estado de cada cuenta (Al día, etc.)."}
                      </p>
                    </div>
                    <div className="card-2 p-4 text-[13px]">
                      <div className="font-medium">Lo que falta</div>
                      <ul className="mt-1 space-y-1.5">
                        {map.gaps.filter((g) => g.kind !== "candado").map((g, i) => (
                          <li key={i} className="flex gap-2 text-ink-2">
                            <span className={`chip shrink-0 ${g.kind === "brecha" ? "chip-laura" : "chip-alt"}`}>{g.kind === "brecha" ? "Brecha" : "Falta"}</span>
                            {g.text}
                          </li>
                        ))}
                        {map.gaps.every((g) => g.kind === "candado") && <li className="text-ink-2">No encontré huecos.</li>}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-6">
                    <MapTable rows={map.rows.slice(0, 8)} />
                    {map.rows.length > 8 && <p className="mt-2 text-xs text-ink-2">Y {map.rows.length - 8} documentos más en el mapa completo.</p>}
                  </div>

                  <div className="mt-6 flex justify-end">
                    <button onClick={() => setPhase("C")} disabled={validation === "pending" || validation === "fix"} className="btn-cta text-[13px]">
                      Continuar
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {phase === "C" && map && (
        <section className="card mt-8 p-8">
          <div className="eyebrow">Tu primer día</div>
          <h2 className="serif mt-2 text-[32px] leading-snug">
            Conecté {connected.length} {connected.length === 1 ? "fuente" : "fuentes"}: {map.counts.clientes} clientes y {map.counts.pendientesAbiertos} acuerdos sin cerrar
            {map.counts.bloqueados > 0 ? `, y ${map.counts.bloqueados} ${map.counts.bloqueados === 1 ? "fuente restringida" : "fuentes restringidas"}` : ""}.
          </h2>
          {map.nextEvent ? (
            <div className="panel-decide mt-6 p-5">
              <div className="text-[13px] text-ink-2">{nombre}, tu próxima reunión es con {map.nextEvent.empresa} ({map.nextEvent.date} a las {map.nextEvent.time}).</div>
              <div className="serif mt-1 text-[24px]">Pregúntame por tu reunión de mañana.</div>
              <button
                onClick={() => finish(`/preguntar?caso=preparar&q=${encodeURIComponent(`Mañana negocio con ${map.nextEvent!.empresa}. ¿Qué necesito saber?`)}`)}
                className="btn-cta mt-4"
              >
                ✦ Preparar mi reunión con {map.nextEvent.empresa}
              </button>
            </div>
          ) : (
            <div className="panel-alt mt-6 p-5">
              <div className="text-[13px] text-ink-2">No veo reuniones en tu Calendar.</div>
              <div className="serif mt-1 text-[24px]">¿Con qué cliente negocias?</div>
              <button onClick={() => finish("/preguntar?caso=preparar")} className="btn-cta mt-4">Preparar una reunión</button>
            </div>
          )}
          <div className="mt-6 flex gap-3">
            <button onClick={() => finish()} className="btn-ghost">Ir a mi cartera</button>
            <Link href="/mapa" className="btn-ghost">Ver el mapa completo</Link>
          </div>
        </section>
      )}
    </div>
  );
}
