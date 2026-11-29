"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { IconCheck } from "./icons";
import OnboardingGlyph from "./OnboardingGlyph";

export const AREA_CHARACTERS: Record<string, { image: string; name: string }> = {
  ventas: { image: "truffle", name: "Truffle" }, finanzas: { image: "reishi", name: "Reishi" }, marketing: { image: "spore", name: "Spore" },
  rrhh: { image: "shiitake", name: "Shiitake" }, operaciones: { image: "bolete", name: "Bolete" }, producto: { image: "myko", name: "Myko" },
  tecnologia: { image: "cordy", name: "Cordy" }, atencion: { image: "enoki", name: "Enoki" },
};
export function AreaPortrait({ area }: { area?: string }) {
  const character = AREA_CHARACTERS[area ?? ""] ?? { image: "myko", name: "Myko" };
  return <span className="ob-area-portrait"><Image src={`/brand/avatars/${character.image}.webp`} width={64} height={64} alt={character.name} unoptimized loading="eager" /></span>;
}
export function DoubleCheck() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 12 4 4L16 6m-5 10 3 3L23 9" /></svg>; }
export function StepIcon({ id, option = "" }: { id: string; option?: string }) {
  const text = option.toLowerCase();
  const tools: [RegExp,string][] = [[/whatsapp/,'whatsapp'],[/gmail|outlook|correo/,'mail'],[/drive/,'drive'],[/calendar/,'calendar'],[/llamada/,'calls'],[/slack/,'slack'],[/excel|sheet/,'sheet'],[/reishi|sap|erp/,'coins'],[/notion/,'file']];
  const kind = id==='herramientas' ? tools.find(([pattern])=>pattern.test(text))?.[1]??id : id;
  return <OnboardingGlyph kind={kind}/>;
}
export function LivingBackground() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const preload = window.setTimeout(() => {
      Object.values(AREA_CHARACTERS).forEach(({image}) => { const avatar=new window.Image(); avatar.src=`/brand/avatars/${image}.webp`; });
    }, 1000);
    let frame = 0;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const move = (event: PointerEvent) => {
      if (motion.matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        root.current?.style.setProperty("--ob-mouse-x", `${(event.clientX / innerWidth - .5) * 65}px`);
        root.current?.style.setProperty("--ob-mouse-y", `${(event.clientY / innerHeight - .5) * 45}px`);
      });
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => { clearTimeout(preload); cancelAnimationFrame(frame); window.removeEventListener("pointermove", move); };
  }, []);
  return <div className="ob-living-background" ref={root} aria-hidden="true"><div /></div>;
}
export function ChoiceMark({ on }: { on: boolean }) { return <span className="ob-choice-mark" aria-hidden="true">{on && <IconCheck />}</span>; }
