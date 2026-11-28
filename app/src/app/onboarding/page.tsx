"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import Image from "next/image";
import ParticleWelcome from "@/components/ParticleWelcome";
import OnboardingModules from "@/components/OnboardingModules";
import OnboardingSummary from "@/components/OnboardingSummary";
import QuestionCard from "@/components/OnboardingQuestion";
import { DoubleCheck, LivingBackground, StepIcon } from "@/components/OnboardingVisuals";
import ThemeToggle from "@/components/ThemeToggle";
import { useTheme } from "@/components/ThemeProvider";
import {
  areaById, buildProfile, clearDraft, joinAns, stepsFor, useDraft,
  type Answers, type Draft, type Ruta,
} from "@/lib/onboarding";
import { useProfile } from "@/lib/useBrain";
import { startTour } from "@/lib/tour";
import { IconArrowLeft, IconArrowRight, IconCheck } from "@/components/icons";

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
    // Finishing the onboarding (not editing it later) always starts the guided tour.
    if (!profile?.completedAt) startTour();
    update(buildProfile(draft!, profile));
    clearDraft();
    router.push(to);
  }

  const editing = !!profile?.completedAt;

  return (
    <Frame phase={draft.fase} step={draft.paso} onExit={editing ? () => { clearDraft(); router.push("/espacio"); } : undefined}>
      {draft.fase === "bienvenida" && (
        <ParticleWelcome onStart={() => set({ fase: hasSaved && draft.ruta && (draft.paso > 0 || Object.keys(draft.respuestas).length > 0) ? "preguntas" : "ruta" })} />
      )}
      {draft.fase === "ruta" && (
        <RouteChoice
          value={draft.ruta}
          onBack={() => set({ fase: "bienvenida" })}
          onPick={(ruta) => set({ ruta, fase: "preguntas", paso: draft.ruta === ruta ? draft.paso : 0 })}
        />
      )}
      {draft.fase === "preguntas" && draft.ruta && <Questions draft={draft} save={save} />}
      {draft.fase === "modulos" && <OnboardingModules draft={draft} set={set} />}
      {draft.fase === "listo" && <OnboardingSummary draft={draft} set={set} onEnter={enter} editing={editing} />}
    </Frame>
  );
}

/* ---------- Layout ---------- */

function Frame({ children, onExit, phase, step = 0 }: { children?: React.ReactNode; onExit?: () => void; phase?: string; step?: number }) {
  const { dark, toggle } = useTheme();
  const content = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!phase || phase === "bienvenida") return;
    const heading = content.current?.querySelector<HTMLElement>("h1, h2");
    heading?.setAttribute("tabindex", "-1");
    heading?.focus({ preventScroll: true });
  }, [phase, step]);
  const nodeKey = `${phase}-${phase === "preguntas" ? step : 0}`;
  return (
    <div className="ob-frame ob-studio fixed inset-0 z-50 bg-base" data-welcome={phase === "bienvenida"} data-phase={phase}>
      <LivingBackground />
      <header className="ob-frame-header">
        <Image className="ob-frame-logo" src={dark ? "/brand/mycelium-logo-dark.svg" : "/brand/mycelium-logo.svg"} width={156} height={40} alt="Mycelium AI" unoptimized loading="eager" />
        <div className="ob-frame-actions">{onExit && <button onClick={onExit} className="btn-ghost text-[13px]">Salir sin guardar</button>}<ThemeToggle dark={dark} onChange={toggle} /></div>
      </header>
      <main ref={content} className="ob-frame-main mx-auto max-w-6xl px-6 pb-16 pt-6 sm:pt-12">
        {phase && phase !== "bienvenida" ? <div className="ob-studio-content" key={nodeKey}>{children}</div> : children}
      </main>
    </div>
  );
}

/* ---------- 2. Ruta ---------- */

const ROUTES: { id: Ruta; title: string; desc: string; detail: string }[] = [
  { id: "nuevo", title: "Soy nuevo en la empresa", desc: "Me estoy incorporando y quiero que Mycelium sepa quién soy, qué haré y con quién trabajaré.", detail: "Unas 11 preguntas · 3 minutos" },
  { id: "actual", title: "Ya trabajo en esta empresa", desc: "Conozco los procesos y herramientas; quiero que Mycelium entienda cómo trabajo y qué espero de él.", detail: "9 preguntas · 2 minutos" },
];

function RouteChoice({ value, onPick, onBack }: { value?: Ruta; onPick: (r: Ruta) => void; onBack: () => void }) {
  return (
    <section className="ob-route-choice mx-auto max-w-3xl">
      <BackLink onClick={onBack} />
      <h1 className="serif ob-in mt-6 text-[40px] leading-tight">¿Qué describe mejor tu situación?</h1>
      <p className="ob-in-2 mt-2 text-ink-2">Así ajusto las preguntas: no te pido lo que ya sabes ni lo que no necesitas contarme.</p>
      <div className="ob-route-options">
        {ROUTES.map((r) => (
          <button key={r.id} onClick={() => onPick(r.id)} aria-pressed={value === r.id} className="ob-route-card ob-option group">
            <span className="ob-route-symbol"><StepIcon id={r.id === "nuevo" ? "expectativa" : "puesto"}/></span>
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
    <section className="ob-question-layout">
      <div className="ob-question-main">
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

        <div className="ob-step-footer">
          <span className={step.multi ? "ob-multiple-hint" : "ob-step-note"}>{step.multi && <DoubleCheck />}{step.multi ? "Puedes elegir varias" : step.required ? "Necesaria para continuar" : "Opcional"}</span>
          <button onClick={() => go(paso + 1)} disabled={!canNext} className={`flex items-center gap-2 ${value.length ? "btn-cta" : "btn-ghost"} disabled:opacity-40`}>
            {paso === steps.length - 1 ? "Ver mis módulos" : value.length || step.required ? "Continuar" : "Saltar"} <IconArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <aside className="ob-review">
        <div className="ob-review-glass">
          <div className="ob-review-heading"><StepIcon id="herramientas"/><div><strong>Lo que sé de ti</strong><span>{steps.filter(s=>joinAns(draft.respuestas[s.id])).length} de {steps.length} respuestas</span></div></div>
          <ul className="mt-3 space-y-3 text-[13px]">
            {steps.map((s, i) => {
              const v = s.id === "area" ? areaById(draft.respuestas.area?.[0])?.label ?? joinAns(draft.respuestas.area) : joinAns(draft.respuestas[s.id]);
              return (
                <li key={s.id}>
                  <button onClick={() => go(i)} aria-label={`Ir a ${LABELS[s.id] ?? s.id}`} aria-current={i===paso ? "step" : undefined} data-complete={!!v} disabled={i > paso && !v} title={`${LABELS[s.id]??s.id}: ${v||'Pendiente'}`}>
                    <span className="ob-review-dot">{v && i!==paso ? <IconCheck/> : <StepIcon id={s.id}/>}</span>
                    <span className="ob-review-copy">
                    <span className="block text-[11px] uppercase tracking-wide opacity-70">{LABELS[s.id] ?? s.id}</span>
                    <span className="line-clamp-2">{v || (i === paso ? "…" : "—")}</span>
                    </span>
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

function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex items-center gap-1.5 text-[13px] text-ink-2 hover:text-ink">
      <IconArrowLeft className="h-4 w-4" /> Atrás
    </button>
  );
}
