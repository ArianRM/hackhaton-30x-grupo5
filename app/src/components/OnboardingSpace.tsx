"use client";
import { useEffect, useRef } from "react";
import { useTheme } from "./ThemeProvider";

type V3 = { x: number; y: number; z: number };
type View = { x: number; y: number; k: number };
export default function OnboardingSpace({ phase, route, step, total, active }: { phase: string; route?: string; step: number; total: number; active: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ phase, route, step, total, active, dark: false });
  const { dark } = useTheme();
  useEffect(() => { state.current = { phase, route, step, total, active, dark }; }, [phase, route, step, total, active, dark]);
  useEffect(() => {
    const target = canvas.current; const context = target?.getContext("2d");
    if (!target || !context) return;
    const element = target;
    const ctx = context;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let width = 1, height = 1, frame = 0, previous = 0;
    const pointer = { x: 0, y: 0 };
    const camera: V3 = { x: 0, y: 0, z: -1200 };
    const random = (i: number) => { const n = Math.sin(i * 127.1 + 39.4) * 43758.5453; return n - Math.floor(n); };
    const stars = Array.from({ length: 460 }, (_, i) => ({ x: (random(i + 1) - .5) * 3600, y: (random(i + 900) - .5) * 2200, z: random(i + 1900) * 12000, size: .6 + random(i + 3000) * 1.9 }));
    const nodeAt = (index: number, branch: number): V3 => index === 0 ? { x: 0, y: 0, z: 0 } : { x: branch * (260 + Math.sin(index * .9) * 160), y: Math.sin(index * .65) * 160, z: index * 520 };
    const resize = () => { const rect = element.getBoundingClientRect(); width = rect.width; height = rect.height; const dpr = Math.min(devicePixelRatio || 1, 1.5); element.width = Math.round(width * dpr); element.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const observer = new ResizeObserver(resize); observer.observe(element); resize();
    const move = (event: PointerEvent) => { pointer.x = (event.clientX / width - .5) * 2; pointer.y = (event.clientY / (height + 100) - .5) * 2; };
    const leave = () => { pointer.x = pointer.y = 0; };
    window.addEventListener("pointermove", move); document.addEventListener("pointerleave", leave);
    function draw(time: number) {
      frame = requestAnimationFrame(draw);
      if (document.hidden || !state.current.active || time - previous < (reduced.matches ? 100 : 32)) return;
      previous = time;
      const current = state.current;
      const index = current.phase === "preguntas" ? current.step + 1 : current.phase === "modulos" ? current.total + 1 : current.phase === "listo" ? current.total + 2 : 0;
      const branch = current.route === "nuevo" ? -1 : 1;
      const focus = nodeAt(index, branch);
      const ease = reduced.matches ? 1 : .085;
      camera.x += (focus.x - camera.x) * ease;
      camera.y += (focus.y - camera.y) * ease;
      camera.z += (focus.z - 900 - camera.z) * ease;
      element.dataset.node = String(index); element.dataset.branch = current.route ?? "root";
      element.dataset.depth = String(Math.round(camera.z)); element.dataset.ready = "true";
      const yaw = reduced.matches ? 0 : pointer.x * .07;
      const pitch = reduced.matches ? 0 : pointer.y * .04;
      const focal = Math.min(width * 1.1, 800);
      const project = (p: V3): View | null => {
        const dx = p.x - camera.x, dy = p.y - camera.y, dz = p.z - camera.z;
        const x = dx * Math.cos(yaw) - dz * Math.sin(yaw);
        const z = dx * Math.sin(yaw) + dz * Math.cos(yaw);
        const y = dy * Math.cos(pitch) - z * Math.sin(pitch);
        const depth = dy * Math.sin(pitch) + z * Math.cos(pitch);
        if (depth < 50 || depth > 12000) return null;
        const k = focal / depth;
        return { x: width * .5 + x * k, y: height * .42 + y * k, k };
      };
      ctx.clearRect(0, 0, width, height);
      const ink = current.dark ? "184,202,160" : "85,103,70";
      const line = (a: View, b: View, alpha: number) => { ctx.strokeStyle = `rgba(${ink},${alpha})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); };
      const projected = stars.map((p) => project({ ...p, z: ((p.z - camera.z + 12000) % 12000) + camera.z }));
      const buckets = new Map<string, number[]>();
      projected.forEach((p, i) => { if (!p) return; const key = `${Math.floor(p.x / 110)},${Math.floor(p.y / 110)}`; const group = buckets.get(key) ?? []; group.push(i); buckets.set(key, group); });
      ctx.lineWidth = .6;
      for (let i = 0; i < stars.length; i++) {
        const p = projected[i]; if (!p || p.x < -80 || p.x > width + 80 || p.y < -80 || p.y > height + 80) continue;
        const alpha = Math.min(.65, .12 + p.k * .2);
        ctx.fillStyle = `rgba(${ink},${alpha})`;ctx.beginPath();ctx.arc(p.x,p.y,Math.min(3.8,stars[i].size*Math.max(.4,p.k)),0,Math.PI*2);ctx.fill();
        let links = 0;
        const gx = Math.floor(p.x / 110), gy = Math.floor(p.y / 110);
        for (let x = gx - 1; x <= gx + 1 && links < 2; x++) for (let y = gy - 1; y <= gy + 1 && links < 2; y++) for (const j of buckets.get(`${x},${y}`) ?? []) {
          const q = projected[j]; if (!q || j <= i) continue;
          const distance = Math.hypot(p.x-q.x,p.y-q.y);
          if (distance < 110) { line(p,q,(1-distance/110)*.19); links++; }
          if (links >= 2) break;
        }
      }
      // Both routes live in the same 3D coordinate system, with real perspective.
      for (const side of [-1, 1]) for (let n = 0; n <= current.total + 2; n++) {
        const a = project(nodeAt(n,side)), b = project(nodeAt(n+1,side));
        if (!a || !b) continue;
        const selected = !current.route || side === branch;
        const active = n === index && (index === 0 || side === branch);
        ctx.lineWidth = selected ? 1.3 : .65;line(a,b,selected ? .36 : .08);
        if (selected && !reduced.matches) {
          const t = (time / 3500 + n * .13) % 1;
          ctx.fillStyle = `rgba(${ink},.65)`;ctx.beginPath();ctx.arc(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,2,0,Math.PI*2);ctx.fill();
        }
        const radius = Math.min(active ? 36 : 18, Math.max(2, (active ? 35 : 18) * a.k));
        ctx.strokeStyle = `rgba(${ink},${active ? .55 : selected ? .22 : .08})`;
        ctx.beginPath();ctx.arc(a.x,a.y,radius,0,Math.PI*2);ctx.stroke();
        ctx.fillStyle = `rgba(${ink},${active ? .7 : selected ? .35 : .12})`;ctx.beginPath();ctx.arc(a.x,a.y,Math.max(2,radius*.18),0,Math.PI*2);ctx.fill();
        if (active) {ctx.strokeStyle=`rgba(${ink},.12)`;ctx.beginPath();ctx.arc(a.x,a.y,radius+10,0,Math.PI*2);ctx.stroke();}
        if (selected && n > 0 && a.k > .18) { ctx.font = `${Math.max(9,Math.min(13,13*a.k))}px monospace`; ctx.fillStyle = `rgba(${ink},${active ? .65 : .35})`; ctx.fillText(String(n).padStart(2,"0"),a.x+radius+9,a.y+4); }
      }
    }
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); window.removeEventListener("pointermove",move); document.removeEventListener("pointerleave",leave); };
  }, []);
  return <div className="ob-space-layer" aria-hidden="true"><canvas ref={canvas} /></div>;
}
