"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTheme } from "./ThemeProvider";

type Point = { u: number; v: number; x: number; y: number; vx: number; vy: number; seed: number };

/** Samples the actual brand SVG; the particle silhouette isn't an approximation. */
function ParticleMark({ leaving, dark }: { leaving: boolean; dark: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const exploding = useRef(false);
  const theme = useRef(dark);
  useEffect(() => { exploding.current = leaving; }, [leaving]);
  useEffect(() => { theme.current = dark; }, [dark]);
  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d", { alpha: true });
    if (!node || !context) return;
    const ctx = context;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const points: Point[] = [];
    let frame = 0, disposed = false, last = 0, width = 1, height = 1;
    let burst = 0;
    const pointer = { x: -1000, y: -1000 };
    const random = (n: number) => { const value = Math.sin(n * 127.1 + 311.7) * 43758.5453; return value - Math.floor(value); };
    const resize = () => {
      const rect = node.getBoundingClientRect(); width = rect.width; height = rect.height;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
      node.width = Math.round(width * ratio); node.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      last = 0;
    };
    const observer = new ResizeObserver(resize); observer.observe(node);
    const image = new window.Image();
    image.onload = () => {
      if (disposed) return;
      const sample = document.createElement("canvas"); sample.width = sample.height = 300;
      const brush = sample.getContext("2d"); if (!brush) return;
      brush.drawImage(image, 0, 0, 300, 300);
      const pixels = brush.getImageData(0, 0, 300, 300).data;
      const step = width < 600 ? 4 : 3;
      for (let y = 0; y < 300; y += step) for (let x = 0; x < 300; x += step) {
        if (pixels[(y * 300 + x) * 4 + 3] < 100) continue;
        const seed = points.length + 1;
        points.push({ u: (x / 3 - 44) / 100, v: (y / 3 - 50) / 100, x: width / 2 + (random(seed) - .5) * width, y: height / 2 + (random(seed + 1000) - .5) * height, vx: 0, vy: 0, seed });
      }
      node.dataset.ready = "true";
      node.dataset.points = String(points.length);
    };
    image.onerror = () => { node.dataset.fallback = "true"; };
    image.src = "/brand/mycelium-mark.svg";
    resize();
    const move = (event: PointerEvent) => { const rect = node.getBoundingClientRect(); pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top; };
    const leave = () => { pointer.x = pointer.y = -1000; };
    node.addEventListener("pointermove", move); node.addEventListener("pointerleave", leave);
    function draw(time: number) {
      if (disposed) return;
      frame = requestAnimationFrame(draw);
      if (document.hidden || time - last < (motion.matches ? 200 : 32)) return;
      last = time;
      const reduced = motion.matches;
      const size = Math.min(width * .82, height * .76, 650);
      const centerX = width / 2, centerY = height * .46;
      if (exploding.current && !burst) burst = time;
      const progress = burst ? Math.min((time - burst) / 850, 1) : 0;
      ctx.clearRect(0, 0, width, height);
      const color = theme.current ? "190,207,170" : "74,98,60";
      const grid = new Map<string, Point[]>();
      for (const p of points) {
        let tx = centerX + p.u * size, ty = centerY + p.v * size;
        if (!reduced) {
          tx += Math.sin(time / 2400 + p.seed * .7) * 1.2; ty += Math.cos(time / 2900 + p.seed * .4) * 1.2;
          const dx = tx - pointer.x, dy = ty - pointer.y, distance = Math.hypot(dx, dy);
          if (distance < 100 && distance > 0) { const force = (1 - distance / 100) * 48; tx += dx / distance * force; ty += dy / distance * force; }
        }
        if (progress) {
          const angle = Math.atan2(p.v, p.u) + (random(p.seed) - .5) * .8;
          const spread = progress * progress * Math.max(width, height) * (1 + random(p.seed + 50));
          tx += Math.cos(angle) * spread; ty += Math.sin(angle) * spread;
        }
        if (reduced) { p.x = tx; p.y = ty; }
        else { p.vx = (p.vx + (tx - p.x) * .028) * .78; p.vy = (p.vy + (ty - p.y) * .028) * .78; p.x += p.vx; p.y += p.vy; }
        const key = `${Math.floor(p.x / 22)},${Math.floor(p.y / 22)}`;
        const group = grid.get(key) ?? []; group.push(p); grid.set(key, group);
      }
      // Spatial buckets keep connection checks bounded as the cloud disperses.
      ctx.lineWidth = .55;
      for (const p of points) {
        const gx = Math.floor(p.x / 22), gy = Math.floor(p.y / 22);
        let links = 0;
        for (let x = gx - 1; x <= gx + 1 && links < 3; x++) for (let y = gy - 1; y <= gy + 1 && links < 3; y++) for (const q of grid.get(`${x},${y}`) ?? []) {
          if (q.seed <= p.seed) continue;
          const distance = Math.hypot(q.x - p.x, q.y - p.y);
          if (distance > 22) continue;
          ctx.strokeStyle = `rgba(${color},${(1 - distance / 22) * .22 * (1 - progress)})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); links++;
          if (links >= 3) break;
        }
        ctx.fillStyle = `rgba(${color},${(.5 + random(p.seed) * .48) * (1 - progress)})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, .75 + random(p.seed + 40) * .8, 0, Math.PI * 2); ctx.fill();
      }
    }
    frame = requestAnimationFrame(draw);
    return () => { disposed = true; cancelAnimationFrame(frame); observer.disconnect(); node.removeEventListener("pointermove", move); node.removeEventListener("pointerleave", leave); };
  }, []);
  return <div className="ob-particle-stage" aria-hidden="true"><canvas ref={canvas} data-testid="particle-mark" /><Image className="ob-particle-fallback" src={dark ? "/brand/mycelium-mark-dark.svg" : "/brand/mycelium-mark.svg"} width={360} height={360} alt="" unoptimized /></div>;
}

export default function ParticleWelcome({ onStart, onExpand }: { onStart(): void; onExpand?(): void }) {
  const { dark } = useTheme();
  const [leaving, setLeaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  function begin() {
    if (leaving) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { onStart(); return; }
    setLeaving(true);
    onExpand?.();
    timer.current = setTimeout(onStart, 900);
  }
  return <section className="ob-particle-welcome" data-leaving={leaving}>
    <h1 className="sr-only">Bienvenido a Mycelium</h1>
    <ParticleMark dark={dark} leaving={leaving} />
    <div className="ob-particle-action"><button type="button" className="ob-begin" onClick={begin} disabled={leaving} aria-busy={leaving}>Comenzar <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg></button></div>
  </section>;
}
