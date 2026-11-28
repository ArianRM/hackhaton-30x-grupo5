"use client";

import { useEffect, useRef, useState } from "react";

type Animation = {
  goToAndStop(frame: number, isFrame: boolean): void;
  playSegments(frames: number[], force: boolean): void;
  addEventListener(name: string, callback: () => void): void;
  destroy(): void;
};
type Lottie = { loadAnimation(options: Record<string, unknown>): Animation };
declare global { interface Window { lottie?: Lottie } }

export default function ThemeToggle({ dark, onChange }: { dark: boolean; onChange(): void }) {
  const container = useRef<HTMLSpanElement>(null);
  const animation = useRef<Animation | null>(null);
  const currentDark = useRef(dark);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    currentDark.current = dark;
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    if (!animation.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      animation.current.goToAndStop(dark ? 78 : 0, true);
    } else {
      animation.current.playSegments(dark ? [0, 78] : [78, 153], true);
    }
  }, [dark]);

  useEffect(() => {
    let disposed = false;
    const load = () => {
      if (disposed || !container.current || !window.lottie || animation.current) return;
      const instance = window.lottie.loadAnimation({
        container: container.current,
        renderer: "svg",
        loop: false,
        autoplay: false,
        path: "/brand/theme-toggle.json",
        rendererSettings: { title: "", description: "" },
      });
      animation.current = instance;
      instance.addEventListener("DOMLoaded", () => {
        if (disposed) return;
        instance.goToAndStop(currentDark.current ? 78 : 0, true);
        setReady(true);
      });
    };
    if (window.lottie) load();
    else {
      let script = document.querySelector<HTMLScriptElement>("script[data-mycelium-lottie]");
      if (!script) {
        script = document.createElement("script");
        script.src = "/brand/vendor/lottie.min.js";
        script.dataset.myceliumLottie = "true";
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", load, { once: true });
    }
    return () => { disposed = true; animation.current?.destroy(); animation.current = null; };
  }, []);

  return (
    <button type="button" className="ui-theme-toggle ui-soft-button" onClick={onChange}
      aria-label={dark ? "Activar modo claro" : "Activar modo oscuro"}
      aria-pressed={dark} data-ready={ready} title={dark ? "Modo claro" : "Modo oscuro"}>
      <span className="ui-theme-animation" ref={container} aria-hidden="true" />
      <svg className="ui-theme-fallback" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        {dark ? <path d="M20 15.8A8.5 8.5 0 0 1 8.2 4 8.5 8.5 0 1 0 20 15.8Z" /> : <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>}
      </svg>
    </button>
  );
}
