"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AREAS, answersText, areaById, buildProfile, clearDraft, EMPTY_DRAFT, joinAns, sourcesFromTools, stepsFor, useDraft,
  type Answers, type Draft, type Ruta, type Step,
} from "@/lib/onboarding";
import { SOURCES, type SourceId } from "@/lib/sources";
import { useProfile } from "@/lib/useBrain";
import { offerTour, startTour } from "@/lib/tour";
import { BASE_FEATURES, recommendationReason, withPrincipal, WORKSPACE_MODULES } from "@/lib/workspace";
import ModuleIcon from "@/components/ModuleIcon";
import ModuleCard from "@/components/ModuleCard";
import BaseFeatures from "@/components/BaseFeatures";
import { prioridadDe, recommendations, situacionDe, SITUACION_LABEL } from "@/lib/recommendations";
import { IconArrowLeft, IconArrowRight, IconCheck, IconLock } from "@/components/icons";

/**
 * First-run onboarding, separate from the dashboard (it covers the whole screen).
 * Bienvenida → ¿nuevo o ya trabajas aquí? → preguntas de esa ruta → módulos → listo.
 * Every change is saved as a draft, so leaving and coming back resumes where the user was.
 */
export default function Onboarding() {
  const router = useRouter();
  const { profile, ready, update } = useProfile();
  const { draft, hasSaved, save } = useDraft();

  if (!ready || !draft) return <Frame />;

  const set = (patch: Partial<Draft>) => save({ ...draft, ...patch });

  // Already set up and not editing: nothing to do here.
  if (profile?.completedAt && !hasSaved) {
    return (
      <Frame>
        <div className="ob-in mx-auto max-w-xl text-center">
          <div className="eyebrow">Tu espacio</div>
          <h1 className="serif mt-3 text-[40px] leading-tight">Ya configuraste Mycelium{profile.nombre ? `, ${profile.nombre}` : ""}</h1>
          <p className="mt-3 text-ink-2">Puedes cambiar tu perfil y tus módulos cuando quieras desde Mi espacio.</p>
          <div className="mt-8 flex justify-center gap-3">
            <Link href="/espacio" className="btn-ghost">Ir a Mi espacio</Link>
            <Link href="/" className="btn-cta">Ingresar a Mycelium</Link>
          </div>
        </div>
      </Frame>
    );
  }

  function enter(to = "/") {
    // First time: the main button starts the guided tour; a recommendation keeps the user on it and offers the tour.
    if (!profile?.completedAt) {
      if (to === "/") startTour();
      else offerTour();
    }
    update(buildProfile(draft!, profile));
    clearDraft();
    router.push(to);
  }

  const editing = !!profile?.completedAt;

  return (
    <Frame onExit={editing ? () => { clearDraft(); router.push("/espacio"); } : undefined}>
      {draft.fase === "bienvenida" && (
        <Welcome
          resumable={hasSaved && (draft.paso > 0 || Object.keys(draft.respuestas).length > 0)}
          onStart={() => set({ fase: "ruta" })}
          onResume={() => set({ fase: draft.ruta ? "preguntas" : "ruta" })}
          onRestart={() => save({ ...EMPTY_DRAFT, fase: "ruta" })}
        />
      )}
      {draft.fase === "ruta" && (
        <RouteChoice
          value={draft.ruta}
          onBack={() => set({ fase: "bienvenida" })}
          onPick={(ruta) => set({ ruta, fase: "preguntas", paso: draft.ruta === ruta ? draft.paso : 0 })}
        />
      )}
      {draft.fase === "preguntas" && draft.ruta && <Questions draft={draft} save={save} />}
      {draft.fase === "modulos" && <Modules draft={draft} set={set} />}
      {draft.fase === "listo" && <Ready draft={draft} set={set} onEnter={enter} editing={editing} />}
    </Frame>
  );
}

/* ---------- Layout ---------- */

function Frame({ children, onExit }: { children?: React.ReactNode; onExit?: () => void }) {
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-base" style={{ background: "radial-gradient(70rem 50rem at 10% -10%, color-mix(in srgb, var(--bg-glow-1) 80%, transparent), transparent 60%), radial-gradient(60rem 50rem at 110% 110%, color-mix(in srgb, var(--bg-glow-2) 90%, transparent), transparent 60%), var(--bg-base)" }}>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2.5">
          <div className="serif grid h-8 w-8 place-items-center rounded-full bg-cta text-lg text-cta-ink">M</div>
          <span className="text-[13px] font-medium tracking-wide">Mycelium</span>
        </div>
        {onExit && <button onClick={onExit} className="btn-ghost text-[13px]">Salir sin guardar</button>}
      </header>
      <main className="mx-auto max-w-6xl px-6 pb-16 pt-6 sm:pt-12">{children}</main>
    </div>
  );
}

function Mycelia() {
  // A small network that draws itself: the brand's idea of connected knowledge.
  const nodes: [number, number][] = [[60, 120], [150, 60], [250, 110], [330, 50], [200, 190], [320, 170], [110, 210], [400, 120]];
  const links: [number, number][] = [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [4, 6], [0, 6], [3, 7], [5, 7], [1, 4]];
  return (
    <svg viewBox="0 0 460 250" className="h-auto w-full max-w-md" aria-hidden>
      {links.map(([a, b], i) => (
        <path key={i} className="ob-line" style={{ animationDelay: `${i * 0.12}s` }} d={`M${nodes[a][0]} ${nodes[a][1]} Q ${(nodes[a][0] + nodes[b][0]) / 2} ${(nodes[a][1] + nodes[b][1]) / 2 - 18} ${nodes[b][0]} ${nodes[b][1]}`} fill="none" stroke="var(--accent-eyebrow)" strokeOpacity="0.45" strokeWidth="1.2" />
      ))}
      {nodes.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={i === 2 ? 9 : 5} fill={i === 2 ? "var(--cta-bg)" : "var(--surface-2)"} stroke="var(--accent-eyebrow)" strokeOpacity="0.7" />
          <circle cx={x} cy={y} r={i === 2 ? 16 : 10} fill="none" stroke="var(--cta-bg)" strokeOpacity="0.35" className="ob-node" style={{ animationDelay: `${i * 0.4}s` }} />
        </g>
      ))}
    </svg>
  );
}

/* ---------- 1. Bienvenida ---------- */

function Welcome({ resumable, onStart, onResume, onRestart }: { resumable: boolean; onStart: () => void; onResume: () => void; onRestart: () => void }) {
  return (
    <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <div className="eyebrow ob-in">Primer ingreso</div>
        <h1 className="serif ob-in-2 mt-4 text-[52px] leading-[1.05] sm:text-[64px]">Bienvenido a Mycelium</h1>
        <p className="ob-in-3 mt-5 max-w-lg text-[16px] leading-relaxed text-ink-2">
          Antes de entrar, quiero conocerte: tu área, lo que haces y lo que te quita tiempo. Con eso preparo tu espacio de trabajo, te recomiendo módulos y adapto cómo te respondo.
        </p>
        <ul className="ob-in-3 mt-6 space-y-2 text-[14px] text-ink-2">
          {["Unas pocas preguntas, con respuestas sugeridas", "Sirve para cualquier área, no solo tecnología", "Tu progreso se guarda: puedes volver cuando quieras"].map((t) => (
            <li key={t} className="flex items-center gap-2"><IconCheck className="h-4 w-4 text-cta" /> {t}</li>
          ))}
        </ul>
        <div className="ob-in-3 mt-10 flex flex-wrap items-center gap-3">
          {resumable ? (
            <>
              <button onClick={onResume} className="btn-cta flex items-center gap-2 px-6 py-3 text-[15px]">Continuar donde lo dejé <IconArrowRight className="h-4 w-4" /></button>
              <button onClick={onRestart} className="btn-ghost">Empezar de nuevo</button>
            </>
          ) : (
            <button onClick={onStart} className="btn-cta flex items-center gap-2 px-6 py-3 text-[15px]" autoFocus>Comenzar <IconArrowRight className="h-4 w-4" /></button>
          )}
        </div>
      </div>
      <div className="ob-in-2 card hidden place-items-center p-8 lg:grid">
        <Mycelia />
        <p className="mt-4 text-center text-[13px] text-ink-2">Lo que sabe tu equipo, conectado y con la fuente de cada dato.</p>
      </div>
    </section>
  );
}

/* ---------- 2. Ruta ---------- */

const ROUTES: { id: Ruta; title: string; desc: string; detail: string }[] = [
  { id: "nuevo", title: "Soy nuevo en la empresa", desc: "Me estoy incorporando y quiero que Mycelium sepa quién soy, qué haré y con quién trabajaré.", detail: "Unas 11 preguntas · 3 minutos" },
  { id: "actual", title: "Ya trabajo en esta empresa", desc: "Conozco los procesos y herramientas; quiero que Mycelium entienda cómo trabajo y qué espero de él.", detail: "9 preguntas · 2 minutos" },
];

function RouteChoice({ value, onPick, onBack }: { value?: Ruta; onPick: (r: Ruta) => void; onBack: () => void }) {
  return (
    <section className="mx-auto max-w-3xl">
      <BackLink onClick={onBack} />
      <h1 className="serif ob-in mt-6 text-[40px] leading-tight">¿Qué describe mejor tu situación?</h1>
      <p className="ob-in-2 mt-2 text-ink-2">Así ajusto las preguntas: no te pido lo que ya sabes ni lo que no necesitas contarme.</p>
      <div className="ob-in-3 mt-8 grid gap-4 sm:grid-cols-2">
        {ROUTES.map((r) => (
          <button key={r.id} onClick={() => onPick(r.id)} aria-pressed={value === r.id} className="ob-option card group flex flex-col p-6 text-left hover:border-white/20">
            <span className="serif text-[24px] leading-snug">{r.title}</span>
            <span className="mt-2 flex-1 text-[14px] leading-relaxed text-ink-2">{r.desc}</span>
            <span className="mt-6 flex items-center justify-between text-[12px] text-ink-2">
              {r.detail}
              <IconArrowRight className="h-4 w-4 text-cta transition group-hover:translate-x-1" />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ---------- 3. Preguntas ---------- */

function Questions({ draft, save }: { draft: Draft; save: (d: Draft) => void }) {
  const steps = stepsFor(draft.ruta, draft.respuestas);
  const paso = Math.min(draft.paso, steps.length - 1);
  const step = steps[paso];
  const value = draft.respuestas[step.id] ?? [];
  const areaId = draft.respuestas.area?.[0];

  const setAnswers = (a: Answers, extra: Partial<Draft> = {}) => save({ ...draft, respuestas: a, ...extra });
  const go = (n: number) => {
    if (n < 0) return save({ ...draft, fase: "ruta" });
    if (n >= steps.length) return save({ ...draft, fase: "modulos", paso: steps.length - 1 });
    save({ ...draft, paso: n });
  };
  const canNext = !step.required || joinAns(value).length > 0;

  return (
    <section className="grid gap-10 lg:grid-cols-[1fr_280px]">
      <div className="min-w-0">
        <div className="flex items-center justify-between gap-4">
          <BackLink onClick={() => go(paso - 1)} />
          <span className="text-[12px] text-ink-2">{draft.ruta === "nuevo" ? "Nuevo en la empresa" : "Ya trabajo aquí"} · {paso + 1} de {steps.length}</span>
        </div>
        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/[0.06]" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={paso + 1}>
          <div className="h-full rounded-full bg-cta transition-all duration-500" style={{ width: `${((paso + 1) / steps.length) * 100}%` }} />
        </div>

        <QuestionCard
          key={step.id}
          step={step}
          answers={draft.respuestas}
          areaId={areaId}
          value={value}
          onChange={(v, advance) => {
            const a = { ...draft.respuestas, [step.id]: v };
            // Changing area resets the suggestions that depended on it.
            if (step.id === "area" && v[0] !== areaId) for (const k of ["puesto", "reemplazo", "equipo", "responsabilidades", "funciones", "frecuentes", "objetivos", "herramientas", "interacciones", "optimizar", "expectativa", "cartera"]) delete a[k];
            const total = stepsFor(draft.ruta, a).length;
            if (!advance) setAnswers(a);
            else if (paso + 1 >= total) setAnswers(a, { fase: "modulos" });
            else setAnswers(a, { paso: paso + 1 });
          }}
        />

        <div className="mt-10 flex items-center justify-between">
          <span className="text-[12px] text-ink-2">{step.multi ? "Puedes elegir varias" : step.required ? "Necesaria para continuar" : "Opcional"}</span>
          <button onClick={() => go(paso + 1)} disabled={!canNext} className={`flex items-center gap-2 ${value.length ? "btn-cta" : "btn-ghost"} disabled:opacity-40`}>
            {paso === steps.length - 1 ? "Ver mis módulos" : value.length || step.required ? "Continuar" : "Saltar"} <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <aside className="hidden lg:block">
        <div className="card sticky top-6 p-5">
          <div className="text-[12px] uppercase tracking-wider text-eyebrow">Lo que sé de ti</div>
          <ul className="mt-3 space-y-3 text-[13px]">
            {steps.map((s, i) => {
              const v = s.id === "area" ? areaById(draft.respuestas.area?.[0])?.label ?? joinAns(draft.respuestas.area) : joinAns(draft.respuestas[s.id]);
              return (
                <li key={s.id}>
                  <button onClick={() => go(i)} className={`block w-full text-left ${i === paso ? "text-ink" : v ? "text-ink-2 hover:text-ink" : "text-ink-2/40"}`} disabled={i > paso && !v}>
                    <span className="block text-[11px] uppercase tracking-wide opacity-70">{LABELS[s.id] ?? s.id}</span>
                    <span className="line-clamp-2">{v || (i === paso ? "…" : "—")}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </aside>
    </section>
  );
}

const LABELS: Record<string, string> = {
  nombre: "Nombre", area: "Área", puesto: "Rol", reemplazo: "Reemplaza a alguien", equipo: "Equipo", responsabilidades: "Responsabilidades", cartera: "Cartera",
  funciones: "Funciones", frecuentes: "Tareas frecuentes", objetivos: "Objetivos", herramientas: "Herramientas",
  interacciones: "Trabaja con", optimizar: "Quiere optimizar", expectativa: "Espera de Mycelium",
};

function QuestionCard({ step, answers, areaId, value, onChange }: { step: Step; answers: Answers; areaId?: string; value: string[]; onChange: (v: string[], advance?: boolean) => void }) {
  const [text, setText] = useState(step.id === "nombre" ? value[0] ?? "" : "");
  const options = step.options(areaId);
  const custom = value.filter((v) => !options.includes(v));

  function toggle(opt: string) {
    if (step.multi) onChange(value.includes(opt) ? value.filter((x) => x !== opt) : [...value, opt]);
    else onChange(value[0] === opt ? [] : [opt], value[0] !== opt);
  }
  function submitText() {
    const t = text.trim();
    if (!t) return;
    if (step.multi) {
      if (!value.includes(t)) onChange([...value, t]);
      setText("");
    } else {
      onChange([t], true);
      if (step.id !== "nombre") setText("");
    }
  }

  return (
    <div className="mt-10">
      <div className="ob-in flex items-center gap-2 text-[13px] text-ink-2">
        <span className="serif grid h-6 w-6 place-items-center rounded-full bg-cta/20 text-[13px] text-cta">T</span>
        Truffle
      </div>
      <h2 className="serif ob-in mt-3 text-[34px] leading-tight sm:text-[40px]">{step.title(answers)}</h2>
      <p className="ob-in-2 mt-2 text-[14px] text-ink-2">{step.why}</p>

      {step.id === "nombre" ? (
        <form className="ob-in-3 mt-8 max-w-md" onSubmit={(e) => { e.preventDefault(); submitText(); }}>
          <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={step.placeholder} aria-label={step.placeholder} className="field w-full px-5 py-4 text-[18px]" />
          <button type="submit" disabled={!text.trim()} className="btn-cta mt-4 flex items-center gap-2 disabled:opacity-40">Continuar <IconArrowRight className="h-4 w-4" /></button>
        </form>
      ) : (
        <>
          {step.id === "area" ? (
            <div className="ob-in-3 mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="group" aria-label="Áreas">
              {AREAS.filter((a) => a.id !== "otra").map((a) => (
                <button key={a.id} onClick={() => toggle(a.id)} aria-pressed={value[0] === a.id} className="ob-option card-2 p-4 text-left hover:border-white/20">
                  <span className="block font-medium">{a.label}</span>
                  <span className="mt-0.5 block text-[12px] text-ink-2">{a.hint}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="ob-in-3 mt-8 flex flex-wrap gap-2" role="group" aria-label="Respuestas sugeridas">
              {[...options, ...custom].map((o) => (
                <button key={o} onClick={() => toggle(o)} aria-pressed={value.includes(o)} className="ob-option flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[14px] text-ink-2 hover:text-ink">
                  {value.includes(o) && <IconCheck className="h-3.5 w-3.5 text-cta" />}
                  {o}
                </button>
              ))}
            </div>
          )}
          <form className="ob-in-3 mt-5 flex max-w-xl gap-2" onSubmit={(e) => { e.preventDefault(); submitText(); }}>
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={step.id === "area" ? (custom[0] ? `Otra área: ${custom[0]}` : "¿Otra área? Escríbela") : step.placeholder}
              aria-label="Escribe tu propia respuesta"
              className="field min-w-0 flex-1 px-4 py-2.5"
            />
            <button type="submit" disabled={!text.trim()} className="btn-ghost text-[13px] disabled:opacity-40">{step.multi ? "Agregar" : "Usar"}</button>
          </form>
        </>
      )}
    </div>
  );
}

/* ---------- 4. Módulos ---------- */

function Modules({ draft, set }: { draft: Draft; set: (p: Partial<Draft>) => void }) {
  const areaId = draft.respuestas.area?.[0];
  const text = answersText(draft.respuestas);
  const reasons = Object.fromEntries(WORKSPACE_MODULES.map((m) => [m.id, recommendationReason(m, areaId, text)]));
  // First visit: start with Truffle plus what I recommend. The user can change anything.
  const selected = withPrincipal(draft.modulos ?? WORKSPACE_MODULES.filter((m) => reasons[m.id]).map((m) => m.id));
  const toggle = (id: string) => set({ modulos: selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id] });
  const [principal, ...rest] = WORKSPACE_MODULES;
  const sorted = [...rest].sort((a, b) => Number(!!reasons[b.id]) - Number(!!reasons[a.id]));
  const nombre = draft.respuestas.nombre?.[0];

  return (
    <section>
      <BackLink onClick={() => set({ fase: "preguntas", modulos: selected })} />
      <h1 className="serif ob-in mt-6 text-[40px] leading-tight">{nombre ? `${nombre}, arma` : "Arma"} tu espacio de trabajo</h1>
      <p className="ob-in-2 mt-2 max-w-2xl text-ink-2">Marqué lo que te recomiendo según lo que me contaste. Puedes activar cualquier otro, aunque sea de otra área, y cambiarlo después en Mi espacio.</p>

      <div className="ob-in-2 panel-decide mt-8 grid gap-6 p-7 md:grid-cols-[auto_1fr_auto] md:items-center">
        <ModuleIcon icon={principal.icon} color={principal.color} size="lg" />
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="serif text-[30px] leading-none">{principal.name}</span>
            <span className="chip chip-decide">Módulo principal</span>
            <span className="text-[13px] text-ink-2">{principal.tag}</span>
          </div>
          <p className="mt-3 text-[14px] text-ink-2"><span className="text-ink">Resuelve:</span> {principal.problema}</p>
          <p className="mt-1 text-[14px] text-ink-2"><span className="text-ink">Para ti:</span> {principal.utilidad}</p>
        </div>
        <span className="flex items-center gap-2 text-[13px] text-cta"><IconCheck className="h-4 w-4" /> Siempre activo</span>
      </div>

      <div className="ob-in-3 mt-4">
        <BaseFeatures />
      </div>

      <h2 className="serif ob-in-3 mt-10 text-[24px]">Elige tus módulos</h2>
      <div className="ob-in-3 mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((m) => <ModuleCard key={m.id} m={m} on={selected.includes(m.id)} reason={reasons[m.id]} onToggle={() => toggle(m.id)} />)}
      </div>

      <div className="mt-10 flex items-center justify-between">
        <span className="text-[13px] text-ink-2">{selected.length} {selected.length === 1 ? "módulo" : "módulos"} en tu espacio</span>
        <button onClick={() => set({ fase: "listo", modulos: selected, fuentes: draft.fuentes ?? sourcesFromTools(draft.respuestas.herramientas) })} className="btn-cta flex items-center gap-2">
          Continuar <IconArrowRight className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}

/* ---------- 5. Listo ---------- */

function Ready({ draft, set, onEnter, editing }: { draft: Draft; set: (p: Partial<Draft>) => void; onEnter: (to?: string) => void; editing: boolean }) {
  const a = draft.respuestas;
  const nombre = a.nombre?.[0] ?? "";
  const fuentes = draft.fuentes ?? [];
  const modulos = withPrincipal(draft.modulos).map((id) => WORKSPACE_MODULES.find((m) => m.id === id)!).filter(Boolean);
  const isFinanzas = a.area?.[0] === "finanzas";
  const sit = situacionDe(draft.ruta, a);
  const recos = recommendations(draft.ruta, a, fuentes);
  const rows = ([
    ["Nombre", nombre],
    ["Área", areaById(a.area?.[0])?.label ?? joinAns(a.area)],
    ["Puesto", joinAns(a.puesto)],
    ["Equipo", joinAns(a.equipo)],
    ["Situación", SITUACION_LABEL[sit]],
    ["Prioridad", prioridadDe(a)],
  ] as [string, string][]).filter(([, v]) => v);
  const toggleSource = (id: SourceId) => set({ fuentes: fuentes.includes(id) ? fuentes.filter((x) => x !== id) : [...fuentes, id] });
  const lead = sit === "reemplazo" ? "Como reemplazas a alguien, empecemos por recuperar lo que dejó." : sit === "nuevo" ? "Como eres nuevo, empecemos por conocer cómo funciona todo." : "Como ya conoces la empresa, vamos directo a tu trabajo.";

  return (
    <section className="mx-auto max-w-5xl">
      <div className="text-center">
        <div className="ob-in mx-auto grid h-12 w-12 place-items-center rounded-full bg-cta text-cta-ink"><IconCheck className="h-6 w-6" /></div>
        <h1 className="serif ob-in-2 mt-5 text-[48px] leading-tight">¡Hola{nombre ? `, ${nombre}` : ""}!</h1>
        <p className="ob-in-2 mt-1 text-[20px]">Tu espacio de trabajo está listo.</p>
        <p className="ob-in-3 mx-auto mt-3 max-w-xl text-ink-2">Ya sabemos tu rol, tus responsabilidades y cómo podemos ayudarte a encontrar el conocimiento de tu organización.</p>
      </div>

      <div className="ob-in-3 card mt-10 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="text-[12px] uppercase tracking-wider text-eyebrow">Tu perfil</div>
          <button onClick={() => set({ fase: "preguntas", paso: 0 })} className="text-[13px] text-ink-2 underline-offset-4 hover:text-ink hover:underline">Editar</button>
        </div>
        <dl className="mt-3 grid gap-x-8 gap-y-3 sm:grid-cols-3">
          {rows.map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[12px] text-ink-2">{k}</dt>
              <dd className="truncate text-[14px]" title={v}>{v}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="ob-in-3 mt-10">
        <h2 className="serif text-[30px]">¿Por dónde podemos empezar?</h2>
        <p className="mt-1 text-[14px] text-ink-2">{lead}</p>
        <div className={`mt-5 grid gap-4 ${recos.length === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
          {recos.map((r, i) =>
            r.blocked ? (
              <div key={r.id} className="panel-alt flex flex-col p-5">
                <span className="serif text-[22px] leading-none text-ink-2">{i + 1}</span>
                <span className="mt-3 text-[16px] font-medium">{r.title}</span>
                <span className="mt-1 flex-1 text-[13px] text-ink-2">{r.desc}</span>
                <span className="mt-4 flex items-start gap-2 text-[12px] text-ink-2"><IconLock className="mt-0.5 h-3.5 w-3.5 shrink-0" />{r.blocked}</span>
              </div>
            ) : (
              <button key={r.id} onClick={() => onEnter(r.href)} className="ob-option card group flex flex-col p-5 text-left hover:border-cta/50">
                <span className="serif text-[22px] leading-none text-cta">{i + 1}</span>
                <span className="mt-3 text-[16px] font-medium">{r.title}</span>
                <span className="mt-1 flex-1 text-[13px] text-ink-2">{r.desc}</span>
                <span className="mt-4 flex items-center gap-1.5 text-[13px] text-cta">Empezar aquí <IconArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" /></span>
              </button>
            ),
          )}
        </div>
        {fuentes.length === 0 && (
          <p className="mt-4 text-[13px] text-ink-2">No autorizaste fuentes: por ahora solo puedo responder con la información general de la organización (equipo, políticas, procesos y objetivos).</p>
        )}
      </div>

      <details className="ob-in-3 card mt-8 p-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px]">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-[12px] uppercase tracking-wider text-eyebrow">Tu espacio</span>
            <span className="text-ink-2">{modulos.map((m) => m.name).join(" · ")}</span>
            <span className="text-ink-2">· incluye {BASE_FEATURES.map((f) => f.name).join(", ")}</span>
            <span className="text-ink-2">· {fuentes.length} {fuentes.length === 1 ? "fuente autorizada" : "fuentes autorizadas"}</span>
          </span>
          <span className="text-ink-2">Ver y ajustar</span>
        </summary>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium">Módulos</span>
              <button onClick={() => set({ fase: "modulos" })} className="text-[12px] text-ink-2 underline underline-offset-4 hover:text-ink">Cambiar módulos</button>
            </div>
            <ul className="mt-3 space-y-2">
              {modulos.map((m) => (
                <li key={m.id} className="flex items-center gap-3 text-[13px]">
                  <ModuleIcon icon={m.icon} color={m.color} size="sm" />
                  <span className="flex-1">{m.name}{m.principal && <span className="ml-2 text-[12px] text-cta">principal</span>}</span>
                  {m.status === "vista-previa" && <span className="chip chip-neutral">Vista previa</span>}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <span className="text-[13px] font-medium">Fuentes que Truffle y el Cerebro pueden leer</span>
            <p className="mt-1 text-[12px] text-ink-2">Lo que no autorices queda fuera de todas las respuestas y recomendaciones. <span className="chip chip-neutral ml-1">Demo: archivos de ejemplo</span></p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SOURCES.map((s) => (
                <button key={s.id} onClick={() => toggleSource(s.id)} aria-pressed={fuentes.includes(s.id)} className="ob-option flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px] text-ink-2 hover:text-ink">
                  {fuentes.includes(s.id) && <IconCheck className="h-3.5 w-3.5 text-cta" />}
                  {s.name}
                </button>
              ))}
            </div>
            {fuentes.length < SOURCES.length && <button onClick={() => set({ fuentes: SOURCES.map((s) => s.id) })} className="mt-3 text-[12px] text-ink-2 underline underline-offset-4 hover:text-ink">Autorizar todas</button>}
            <p className="mt-3 flex items-start gap-2 text-[12px] text-ink-2">
              <IconLock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {isFinanzas ? "Eres de Finanzas: ves el detalle de pagos." : "El detalle de pagos es solo para Finanzas. Los chats no autorizados nunca se leen."}
            </p>
          </div>
        </div>
      </details>

      <div className="mt-10 flex flex-col items-center gap-3">
        <button onClick={() => onEnter()} className="btn-cta flex items-center gap-2 px-8 py-3.5 text-[16px]" autoFocus>
          {editing ? "Guardar e ir a mi espacio de trabajo" : "Ir a mi espacio de trabajo"} <IconArrowRight className="h-4 w-4" />
        </button>
        <span className="text-[12px] text-ink-2">Puedes editar tu perfil cuando quieras desde Mi espacio.</span>
      </div>
    </section>
  );
}

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 text-[13px] text-ink-2 hover:text-ink">
      <IconArrowLeft className="h-4 w-4" /> Atrás
    </button>
  );
}
