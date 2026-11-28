"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { IconUsers, IconFlag, IconFile, IconCoins, IconMail, IconMap, IconCube, IconBrain, IconCheck, IconHeadset, IconSpark } from "./icons";

export const AREA_CHARACTERS: Record<string, { image: string; name: string }> = {
  ventas: { image: "truffle", name: "Truffle" }, finanzas: { image: "reishi", name: "Reishi" }, marketing: { image: "spore", name: "Spore" },
  rrhh: { image: "shiitake", name: "Shiitake" }, operaciones: { image: "bolete", name: "Bolete" }, producto: { image: "myko", name: "Myko" },
  tecnologia: { image: "cordy", name: "Cordy" }, atencion: { image: "enoki", name: "Enoki" },
};
export function AreaPortrait({ area }: { area?: string }) {
  const character = AREA_CHARACTERS[area ?? ""] ?? { image: "myko", name: "Myko" };
  return <span className="ob-area-portrait"><Image src={`/brand/${character.image}.jpg`} width={64} height={64} alt={character.name} unoptimized /></span>;
}
export function DoubleCheck() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m2 12 4 4L16 6m-5 10 3 3L23 9" /></svg>; }
export function StepIcon({ id, option = "" }: { id: string; option?: string }) {
  const text = option.toLowerCase();
  if (id === "herramientas" && /gmail|outlook|correo/.test(text)) return <IconMail />;
  if (id === "herramientas" && /drive|notion|excel/.test(text)) return <IconFile />;
  if (id === "herramientas" && /reishi|sap|erp/.test(text)) return <IconCoins />;
  if (/nombre|equipo|interacciones|reemplazo/.test(id)) return <IconUsers />;
  if (/objetivos|expectativa|optimizar/.test(id)) return <IconFlag />;
  if (id === "area") return <IconMap />;
  if (id === "cartera") return <IconHeadset />;
  if (id === "puesto") return <IconCube />;
  if (id === "herramientas") return <IconBrain />;
  if (/responsabilidades|funciones|frecuentes/.test(id)) return <DoubleCheck />;
  return <IconSpark />;
}
export function LivingBackground() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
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
    return () => { cancelAnimationFrame(frame); window.removeEventListener("pointermove", move); };
  }, []);
  return <div className="ob-living-background" ref={root} aria-hidden="true"><div /></div>;
}
export function ChoiceMark({ on }: { on: boolean }) { return <span className="ob-choice-mark" aria-hidden="true">{on && <IconCheck />}</span>; }
