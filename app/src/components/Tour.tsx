"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { stepsForModules, useTour, type TourStep } from "@/lib/tour";
import { useProfile } from "@/lib/useBrain";
import { WORKSPACE_MODULES, withPrincipal } from "@/lib/workspace";
import { IconArrowLeft, IconArrowRight, IconCheck, IconClose } from "./icons";

type Rect = { top: number; left: number; width: number; height: number };
type Found = { key: string; rect: Rect | null };

const CARD_W = 360;
const PAD = 8;

/** Step-by-step tour over the real screens. Lives in the Shell; hidden during onboarding. */
export default function Tour() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const here = search ? `${pathname}?${search}` : pathname;
  const router = useRouter();
  const { profile } = useProfile();
  const { state, set } = useTour();
  const [found, setFound] = useState<Found | null>(null);

  const active = profile?.modulos ? withPrincipal(profile.modulos) : WORKSPACE_MODULES.map((m) => m.id);
  const steps = stepsForModules(active);
  const running = state?.status === "running" && !pathname.startsWith("/onboarding");
  const index = running ? Math.min(state!.step, steps.length - 1) : 0;
  const step: TourStep | undefined = running ? steps[index] : undefined;
  // Routes with a query (a case) must match it; plain routes match the path alone.
  const onRoute = !step?.route || (step.route.includes("?") ? step.route === here : step.route === pathname);
  const key = step ? `${step.id}@${here}` : "";

  // Open the step's page.
  useEffect(() => {
    if (step?.route && !onRoute) router.push(step.route);
  }, [step, onRoute, router]);

  // Find the element (pages render after navigation, so retry for a moment) and follow it on scroll/resize.
  useEffect(() => {
    if (!step || !onRoute) return;
    let raf = 0;
    let tries = 0;
    let el: Element | null = null;
    const measure = () => {
      const r = el?.getBoundingClientRect();
      setFound({ key, rect: r && r.width > 0 ? { top: r.top, left: r.left, width: r.width, height: r.height } : null });
    };
    const look = () => {
      el = step.target ? document.querySelector(`[data-tour="${CSS.escape(step.target)}"]`) : null;
      const visible = el && el.getBoundingClientRect().width > 0;
      if (step.target && !visible && tries++ < 90) {
        raf = requestAnimationFrame(look);
        return;
      }
      if (el && visible) {
        el.scrollIntoView({ block: "center", behavior: "smooth" });
        setTimeout(measure, 350);
      }
      measure();
    };
    raf = requestAnimationFrame(look);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step, onRoute, key]);

  const go = (n: number) => {
    if (n >= steps.length) return set({ status: "done", step: 0 });
    set({ status: "running", step: Math.max(0, n) });
  };
  const skip = () => set({ status: "done", step: 0 });

  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") set({ status: "done", step: 0 });
      else if (e.key === "ArrowRight") set(index + 1 >= steps.length ? { status: "done", step: 0 } : { status: "running", step: index + 1 });
      else if (e.key === "ArrowLeft" && index > 0) set({ status: "running", step: index - 1 });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [running, index, steps.length, set]);

  // Offered after onboarding, and also to anyone already set up who has never seen it (profiles from before the tour).
  const offered = state?.status === "offered" || (!state && !!profile?.completedAt);
  if (offered && !pathname.startsWith("/onboarding")) {
    return (
      <div className="ob-in fixed bottom-5 right-5 z-[70] w-[min(360px,calc(100vw-2.5rem))] rounded-[16px] border border-line bg-surface-1 p-5 shadow-2xl" role="dialog" aria-label="Tour de Mycelium">
        <div className="text-[12px] uppercase tracking-wider text-eyebrow">Tour guiado</div>
        <div className="serif mt-1 text-[22px] leading-snug">¿Te muestro cómo aprovechar los 3 casos de uso?</div>
        <p className="mt-1 text-[13px] text-ink-2">Briefing de cliente, Seguimiento de compromisos y Reactivación de cuentas, paso a paso en las pantallas reales. Puedes repetirlo desde Mi espacio.</p>
        <div className="mt-4 flex gap-2">
          <button onClick={() => set({ status: "running", step: 0 })} className="btn-cta text-[13px]">Empezar el tour</button>
          <button onClick={skip} className="btn-ghost text-[13px]">Ahora no</button>
        </div>
      </div>
    );
  }

  if (!step) return null;

  const rect = onRoute && found?.key === key ? found.rect : null;
  const waiting = !onRoute || found?.key !== key;
  const last = index === steps.length - 1;

  // Card placement: beside the element if there is room (sidebar), else below or above; centered without an element.
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  const w = Math.min(CARD_W, vw - 24);
  let style: React.CSSProperties = { left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: w };
  if (rect) {
    const clampX = (x: number) => Math.max(12, Math.min(x, vw - w - 12));
    if (rect.left + rect.width + w + 24 < vw && rect.width < vw / 3) {
      style = { left: rect.left + rect.width + 16, top: Math.max(12, Math.min(rect.top, vh - 320)), width: w };
    } else if (rect.top + rect.height + 280 < vh) {
      style = { left: clampX(rect.left), top: rect.top + rect.height + 14, width: w };
    } else {
      style = { left: clampX(rect.left), bottom: vh - rect.top + 14, width: w };
    }
  }

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={`Tour, paso ${index + 1} de ${steps.length}`}>
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-[12px] ring-2 ring-cta transition-all duration-300"
          style={{ top: rect.top - PAD, left: rect.left - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2, boxShadow: "0 0 0 9999px rgba(10, 8, 6, 0.72)" }}
        />
      ) : (
        <div className="fixed inset-0 bg-[rgba(10,8,6,0.72)]" />
      )}

      {!waiting && (
        <div key={step.id} className="ob-in fixed rounded-[16px] border border-line bg-surface-1 p-5 shadow-2xl" style={style}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[12px] text-ink-2">Paso {index + 1} de {steps.length}</span>
            <button onClick={skip} aria-label="Cerrar el tour" className="rounded-md p-1 text-ink-2 hover:bg-white/5 hover:text-ink"><IconClose className="h-4 w-4" /></button>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
            <div className="h-full rounded-full bg-cta transition-all duration-500" style={{ width: `${((index + 1) / steps.length) * 100}%` }} />
          </div>
          <h2 className="serif mt-4 text-[22px] leading-snug">{step.title}</h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{step.body}</p>
          {step.how && (
            <ul className="mt-3 space-y-1.5 text-[13px]">
              {step.how.map((h) => (
                <li key={h} className="flex gap-2"><IconCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cta" />{h}</li>
              ))}
            </ul>
          )}
          <div className="mt-5 flex items-center justify-between gap-2">
            {index > 0 ? (
              <button onClick={() => go(index - 1)} className="flex items-center gap-1 text-[13px] text-ink-2 hover:text-ink"><IconArrowLeft className="h-3.5 w-3.5" /> Atrás</button>
            ) : (
              <button onClick={skip} className="text-[13px] text-ink-2 hover:text-ink">Saltar tour</button>
            )}
            {step.action ? (
              <span className="flex items-center gap-2">
                <button onClick={() => go(index + 1)} className="btn-ghost text-[13px]">Terminar</button>
                <button onClick={() => { set({ status: "done", step: 0 }); router.push(step.action!.href); }} className="btn-cta flex items-center gap-1.5 text-[13px]" autoFocus>
                  {step.action.label} <IconArrowRight className="h-3.5 w-3.5" />
                </button>
              </span>
            ) : (
              <button onClick={() => go(index + 1)} className="btn-cta flex items-center gap-1.5 text-[13px]" autoFocus>
                {last ? "Terminar" : index === 0 ? "Empezar" : "Siguiente"} {!last && <IconArrowRight className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
