"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { Graph, GraphLink, GraphNode, NodeKind } from "@/lib/graph";
import { IconClose, IconSearch } from "./icons";

// Categorical hues validated against the dark surface (dataviz validator). Kinds also differ by shape,
// so identity never rests on color alone.
const KIND: Record<NodeKind, { label: string; color: string; r: number }> = {
  cliente: { label: "Clientes", color: "#4fa865", r: 15 },
  responsable: { label: "Nuestro equipo", color: "#9a7be0", r: 9 },
  fuente: { label: "Fuentes", color: "#b8862f", r: 13 },
  documento: { label: "Documentos", color: "#4a8fd6", r: 6 },
  contacto: { label: "Contactos del cliente", color: "#d0679a", r: 7 },
};
const KIND_ORDER: NodeKind[] = ["cliente", "responsable", "fuente", "documento", "contacto"];
const LINK_LEN: Record<GraphLink["kind"], number> = { pertenece: 120, sobre: 55, contacto: 50, responsable: 85, anterior: 95 };
const ESTADO: Record<string, string> = { prospecto: "Prospecto", cotizado: "Cotizado, sin cierre", negociacion: "En negociación", cliente: "Cliente", perdido: "Perdido" };

type SimNode = GraphNode & { x: number; y: number; vx: number; vy: number; fx?: number; fy?: number };
type View = { k: number; x: number; y: number };

function Shape({ n, r, fill, stroke, dash }: { n: SimNode; r: number; fill: string; stroke: string; dash?: string }) {
  const common = { fill, stroke, strokeWidth: 2, strokeDasharray: dash };
  switch (n.kind) {
    case "fuente":
      return <rect x={n.x - r} y={n.y - r} width={r * 2} height={r * 2} rx={4} {...common} />;
    case "documento":
      return <rect x={n.x - r} y={n.y - r} width={r * 2} height={r * 2} rx={1.5} transform={`rotate(45 ${n.x} ${n.y})`} {...common} />;
    case "responsable": {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        return `${n.x + r * Math.cos(a)},${n.y + r * Math.sin(a)}`;
      }).join(" ");
      return <polygon points={pts} {...common} />;
    }
    default:
      return <circle cx={n.x} cy={n.y} r={r} {...common} />;
  }
}

export default function KnowledgeGraph({ graph, onOpenFile }: { graph: Graph; onOpenFile: (file: string) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const nodesRef = useRef<SimNode[]>([]);
  const alphaRef = useRef(1);
  const rafRef = useRef<number | null>(null);
  const [snap, setSnap] = useState<SimNode[]>([]);
  const [size, setSize] = useState({ w: 900, h: 580 });
  const [view, setView] = useState<View>({ k: 1, x: 0, y: 0 });
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<NodeKind>>(new Set());
  const [query, setQuery] = useState("");
  const drag = useRef<{ id?: string; panFrom?: { x: number; y: number; vx: number; vy: number }; moved: boolean } | null>(null);

  const byId = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  const neighbors = useMemo(() => {
    const m = new Map<string, Set<string>>();
    for (const l of graph.links) {
      if (!m.has(l.source)) m.set(l.source, new Set());
      if (!m.has(l.target)) m.set(l.target, new Set());
      m.get(l.source)!.add(l.target);
      m.get(l.target)!.add(l.source);
    }
    return m;
  }, [graph]);

  // --- Force simulation (small graph: plain O(n²) repulsion is fine) ---
  const tick = useCallback(() => {
    const ns = nodesRef.current;
    const idx = new Map(ns.map((n, i) => [n.id, i]));
    const a = alphaRef.current;
    for (let i = 0; i < ns.length; i++) {
      for (let j = i + 1; j < ns.length; j++) {
        const p = ns[i], q = ns[j];
        let dx = q.x - p.x, dy = q.y - p.y;
        let d2 = dx * dx + dy * dy;
        if (d2 < 0.01) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 0.25; }
        const minD = KIND[p.kind].r + KIND[q.kind].r + 14;
        const f = (2400 * a) / d2 + (d2 < minD * minD ? 0.5 * a : 0);
        const d = Math.sqrt(d2);
        const ux = dx / d, uy = dy / d;
        p.vx -= ux * f; p.vy -= uy * f; q.vx += ux * f; q.vy += uy * f;
      }
    }
    for (const l of graph.links) {
      const si = idx.get(l.source), ti = idx.get(l.target);
      if (si === undefined || ti === undefined) continue;
      const s = ns[si], t = ns[ti];
      const dx = t.x - s.x, dy = t.y - s.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const k = ((d - LINK_LEN[l.kind]) / d) * 0.06 * a;
      s.vx += dx * k; s.vy += dy * k; t.vx -= dx * k; t.vy -= dy * k;
    }
    for (const n of ns) {
      n.vx -= n.x * 0.004 * a; n.vy -= n.y * 0.004 * a;
      if (n.fx !== undefined && n.fy !== undefined) { n.x = n.fx; n.y = n.fy; n.vx = 0; n.vy = 0; continue; }
      n.vx *= 0.82; n.vy *= 0.82;
      n.x += n.vx; n.y += n.vy;
    }
    alphaRef.current = Math.max(0, a * 0.985);
  }, [graph]);

  const run = useCallback(() => {
    if (rafRef.current !== null) return;
    const loop = () => {
      tick();
      setSnap(nodesRef.current.map((n) => ({ ...n })));
      rafRef.current = alphaRef.current > 0.02 ? requestAnimationFrame(loop) : null;
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [tick]);

  const reheat = useCallback((to = 0.5) => {
    alphaRef.current = Math.max(alphaRef.current, to);
    run();
  }, [run]);

  // Seed positions: clients on an inner ring, sources outside, everything else next to what it links to.
  useEffect(() => {
    const prev = new Map(nodesRef.current.map((n) => [n.id, n]));
    const clients = graph.nodes.filter((n) => n.kind === "cliente");
    const sources = graph.nodes.filter((n) => n.kind === "fuente");
    const pos = new Map<string, { x: number; y: number }>();
    clients.forEach((n, i) => { const t = (2 * Math.PI * i) / Math.max(clients.length, 1); pos.set(n.id, { x: 170 * Math.cos(t), y: 170 * Math.sin(t) }); });
    sources.forEach((n, i) => { const t = (2 * Math.PI * i) / Math.max(sources.length, 1) + 0.4; pos.set(n.id, { x: 340 * Math.cos(t), y: 300 * Math.sin(t) }); });
    nodesRef.current = graph.nodes.map((n) => {
      const old = prev.get(n.id);
      if (old) return { ...n, x: old.x, y: old.y, vx: 0, vy: 0 };
      const anchor = [...(neighbors.get(n.id) ?? [])].map((id) => pos.get(id)).find(Boolean);
      const p = pos.get(n.id) ?? { x: (anchor?.x ?? 0) + (Math.random() - 0.5) * 80, y: (anchor?.y ?? 0) + (Math.random() - 0.5) * 80 };
      return { ...n, ...p, vx: 0, vy: 0 };
    });
    alphaRef.current = 1;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      for (let i = 0; i < 320; i++) tick();
      alphaRef.current = 0;
      const id = requestAnimationFrame(() => setSnap(nodesRef.current.map((n) => ({ ...n }))));
      return () => cancelAnimationFrame(id);
    }
    run();
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [graph, neighbors, run, tick]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: Math.max(460, Math.min(720, e.contentRect.width * 0.62)) }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // --- Pointer: drag nodes, pan background, wheel zoom ---
  const toWorld = (clientX: number, clientY: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: (clientX - r.left - size.w / 2 - view.x) / view.k, y: (clientY - r.top - size.h / 2 - view.y) / view.k };
  };
  const onDown = (e: RPointerEvent, id?: string) => {
    e.stopPropagation();
    (e.target as Element).setPointerCapture?.(e.pointerId);
    drag.current = id ? { id, moved: false } : { panFrom: { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }, moved: false };
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    if (d.id) {
      const n = nodesRef.current.find((x) => x.id === d.id);
      if (!n) return;
      const w = toWorld(e.clientX, e.clientY);
      n.fx = w.x; n.fy = w.y; d.moved = true;
      reheat(0.3);
    } else if (d.panFrom) {
      const dx = e.clientX - d.panFrom.x, dy = e.clientY - d.panFrom.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
      setView((v) => ({ ...v, x: d.panFrom!.vx + dx, y: d.panFrom!.vy + dy }));
    }
  };
  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.id) {
      const n = nodesRef.current.find((x) => x.id === d.id);
      if (n) { delete n.fx; delete n.fy; }
      if (!d.moved) setSelected((s) => (s === d.id ? null : d.id!));
    } else if (!d.moved) setSelected(null);
  };

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      const mx = e.clientX - r.left - r.width / 2, my = e.clientY - r.top - r.height / 2;
      setView((v) => {
        const k = Math.min(3, Math.max(0.4, v.k * Math.exp(-e.deltaY * 0.0015)));
        return { k, x: mx - ((mx - v.x) * k) / v.k, y: my - ((my - v.y) * k) / v.k };
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const zoom = (f: number) => setView((v) => { const k = Math.min(3, Math.max(0.4, v.k * f)); return { k, x: (v.x * k) / v.k, y: (v.y * k) / v.k }; });
  const centerOn = (id: string) => {
    const n = nodesRef.current.find((x) => x.id === id);
    if (n) setView((v) => ({ k: Math.max(v.k, 1.3), x: -n.x * Math.max(v.k, 1.3), y: -n.y * Math.max(v.k, 1.3) }));
  };

  // --- Highlight logic ---
  const q = query.trim().toLowerCase();
  const matches = useMemo(() => (q ? new Set(graph.nodes.filter((n) => `${n.label} ${n.sub ?? ""}`.toLowerCase().includes(q)).map((n) => n.id)) : null), [graph, q]);
  const focus = hover ?? selected;
  const focusSet = useMemo(() => (focus ? new Set([focus, ...(neighbors.get(focus) ?? [])]) : null), [focus, neighbors]);
  const isLit = (id: string) => (focusSet ? focusSet.has(id) : matches ? matches.has(id) : true);
  const visible = (n: GraphNode) => !hidden.has(n.kind);

  const ns = snap;
  const pos = new Map(ns.map((n) => [n.id, n]));
  const sel = selected ? byId.get(selected) : undefined;
  const selNeighbors = selected ? [...(neighbors.get(selected) ?? [])].map((id) => byId.get(id)!).filter(Boolean) : [];

  return (
    <div ref={wrapRef} className="knowledge-graph card relative overflow-hidden" style={{ height: size.h }}>
      {/* Toolbar */}
      <div className="absolute left-4 right-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <label className="field flex items-center gap-2 px-3 py-1.5">
          <IconSearch className="h-4 w-4 text-ink-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && matches?.size) {
                const id = [...matches][0];
                setSelected(id);
                centerOn(id);
              }
            }}
            placeholder="Buscar en el grafo…"
            aria-label="Buscar en el grafo"
            className="w-40 bg-transparent text-[13px] outline-none placeholder:text-ink-2"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Mostrar u ocultar tipos">
          {KIND_ORDER.map((k) => {
            const on = !hidden.has(k);
            const count = graph.nodes.filter((n) => n.kind === k).length;
            return (
              <button
                key={k}
                onClick={() => setHidden((h) => { const s = new Set(h); if (on) s.add(k); else s.delete(k); return s; })}
                aria-pressed={on}
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-xs transition ${on ? "border-line bg-black/30 text-ink" : "border-transparent text-ink-2 line-through opacity-60"}`}
              >
                <svg width="12" height="12" aria-hidden>
                  <Shape n={{ id: "", kind: k, label: "", x: 6, y: 6, vx: 0, vy: 0 }} r={4.5} fill={KIND[k].color} stroke="transparent" />
                </svg>
                {KIND[k].label} <span className="text-ink-2">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-10 flex gap-1">
        <button onClick={() => zoom(1.25)} className="btn-ghost h-8 w-8 p-0 text-[15px]" aria-label="Acercar">+</button>
        <button onClick={() => zoom(0.8)} className="btn-ghost h-8 w-8 p-0 text-[15px]" aria-label="Alejar">−</button>
        <button onClick={() => { setView({ k: 1, x: 0, y: 0 }); reheat(0.6); }} className="btn-ghost h-8 px-2.5 py-0 text-xs">Reordenar</button>
      </div>
      <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden text-xs text-ink-2 sm:block">
        Arrastra nodos · rueda para zoom · clic para ver detalle
      </div>

      <svg
        ref={svgRef}
        width={size.w}
        height={size.h}
        className="block cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(e) => onDown(e)}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`Grafo de información: ${graph.nodes.length} nodos y ${graph.links.length} conexiones. La tabla de abajo tiene los mismos datos.`}
      >
        <defs>
          <radialGradient id="kg-glow">
            <stop offset="0%" stopColor="#b9e3a0" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#b9e3a0" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={`translate(${size.w / 2 + view.x},${size.h / 2 + view.y}) scale(${view.k})`}>
          {graph.links.map((l, i) => {
            const s = pos.get(l.source), t = pos.get(l.target);
            if (!s || !t || !visible(s) || !visible(t)) return null;
            const lit = focusSet ? focusSet.has(l.source) && focusSet.has(l.target) && (l.source === focus || l.target === focus) : !matches;
            return (
              <line
                key={i}
                x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                stroke={lit && focusSet ? "#f3eee4" : "rgba(243,238,228,0.16)"}
                strokeOpacity={focusSet && !lit ? 0.25 : lit && focusSet ? 0.55 : 1}
                strokeWidth={(l.kind === "responsable" ? 1.6 : 1) / Math.sqrt(view.k)}
                strokeDasharray={l.kind === "anterior" ? "4 4" : undefined}
              />
            );
          })}

          {ns.filter(visible).map((n) => {
            const k = KIND[n.kind];
            const lit = isLit(n.id);
            const isSel = n.id === selected;
            const ghost = n.kind === "fuente" && n.connected === false;
            const showLabel = n.kind === "cliente" || n.kind === "fuente" || n.kind === "responsable" || isSel || n.id === hover || (focusSet?.has(n.id) ?? false) || (matches?.has(n.id) ?? false) || view.k > 1.6;
            const r = k.r + (isSel ? 2 : 0);
            return (
              <g
                key={n.id}
                opacity={lit ? 1 : 0.18}
                className="cursor-pointer transition-opacity duration-200"
                onPointerDown={(e) => onDown(e, n.id)}
                onPointerEnter={() => setHover(n.id)}
                onPointerLeave={() => setHover((h) => (h === n.id ? null : h))}
                tabIndex={0}
                role="button"
                aria-label={`${k.label.replace(/s$/, "")}: ${n.label}`}
                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(n.id); } }}
              >
                {(isSel || (n.kind === "cliente" && lit && !focusSet)) && <circle cx={n.x} cy={n.y} r={r * (isSel ? 2.6 : 2)} fill="url(#kg-glow)" />}
                <Shape n={n} r={r} fill={ghost ? "transparent" : k.color} stroke={isSel ? "#f3eee4" : ghost ? k.color : "#1e1a15"} dash={ghost ? "3 3" : undefined} />
                {n.kind === "cliente" && (n.alertas ?? 0) > 0 && (
                  <g>
                    <circle cx={n.x + r * 0.75} cy={n.y - r * 0.75} r={6} fill="#e8b84b" stroke="#1e1a15" strokeWidth={2} />
                    <text x={n.x + r * 0.75} y={n.y - r * 0.75 + 3} textAnchor="middle" fontSize={8} fontWeight={700} fill="#1e1a15">{n.alertas}</text>
                  </g>
                )}
                {showLabel && (
                  <text
                    x={n.x}
                    y={n.y + r + 13 / Math.sqrt(view.k)}
                    textAnchor="middle"
                    fontSize={(n.kind === "cliente" ? 13 : 11) / Math.sqrt(view.k)}
                    fontWeight={n.kind === "cliente" ? 600 : 400}
                    fill={n.kind === "cliente" ? "#f3eee4" : "#b3ab9f"}
                    stroke="#1e1a15"
                    strokeWidth={3 / Math.sqrt(view.k)}
                    paintOrder="stroke"
                    className="pointer-events-none"
                  >
                    {n.label}{ghost ? " (sin conectar)" : ""}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Detail panel */}
      {sel && (
        <aside className="card-2 absolute bottom-4 right-4 top-16 z-20 flex w-[300px] max-w-[calc(100%-2rem)] flex-col overflow-hidden shadow-2xl">
          <div className="flex items-start justify-between gap-2 border-b border-line p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs" style={{ color: KIND[sel.kind].color }}>
                <svg width="12" height="12" aria-hidden>
                  <Shape n={{ ...sel, x: 6, y: 6, vx: 0, vy: 0 }} r={4.5} fill={KIND[sel.kind].color} stroke="transparent" />
                </svg>
                {KIND[sel.kind].label.replace(/s$/, "").replace(/s del cliente$/, " del cliente")}
              </div>
              <div className="serif mt-1 text-[22px] leading-tight">{sel.label}</div>
              {sel.sub && <div className="mt-1 text-xs text-ink-2">{sel.sub}</div>}
            </div>
            <button onClick={() => setSelected(null)} className="rounded-md p-1 text-ink-2 hover:text-ink" aria-label="Cerrar detalle">
              <IconClose className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4 text-[13px]">
            {sel.kind === "cliente" && (
              <>
                <div className="flex flex-wrap gap-2">
                  {sel.estado && <span className={`chip ${sel.estado === "cliente" ? "chip-ok" : sel.estado === "perdido" ? "chip-danger" : sel.estado === "negociacion" ? "chip-warn" : "chip-neutral"}`}>{ESTADO[sel.estado] ?? sel.estado}</span>}
                  {(sel.alertas ?? 0) > 0 && <span className="chip chip-warn">{sel.alertas} {sel.alertas === 1 ? "alerta" : "alertas"}</span>}
                </div>
                <Link href={`/clientes/${sel.slug}`} className="btn-cta block text-center text-[13px]">Ver cliente completo</Link>
              </>
            )}
            {sel.kind === "documento" && sel.file && (
              <button onClick={() => onOpenFile(sel.file!)} className="btn-cta w-full text-[13px]">Abrir documento</button>
            )}
            {sel.kind === "fuente" && (
              <span className={`chip ${sel.connected ? "chip-ok" : "chip-neutral"}`}>{sel.connected ? "Conectada" : "Sin conectar"}</span>
            )}
            <div>
              <div className="mb-1.5 text-xs text-ink-2">Conectado con ({selNeighbors.length})</div>
              <ul className="space-y-1">
                {selNeighbors.map((n) => (
                  <li key={n.id}>
                    <button
                      onClick={() => { setSelected(n.id); centerOn(n.id); }}
                      className="flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left hover:bg-white/[0.05]"
                    >
                      <svg width="12" height="12" className="shrink-0" aria-hidden>
                        <Shape n={{ ...n, x: 6, y: 6, vx: 0, vy: 0 }} r={4.5} fill={KIND[n.kind].color} stroke="transparent" />
                      </svg>
                      <span className="min-w-0 flex-1 truncate">{n.label}</span>
                      {n.sub && n.kind === "documento" && <span className="max-w-[45%] truncate text-xs text-ink-2">{n.sub}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
