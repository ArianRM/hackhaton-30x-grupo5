"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction, type PointerEvent as RPointerEvent } from "react";
import type { Graph, GraphNode, NodeKind } from "@/lib/graph";
import { layoutGraph3D, projectGraph3D } from "@/lib/graph-layout3d";
import { IconClose, IconSearch } from "./icons";

// Brand dots: hierarchy is conveyed by size, tone and the visible legend.
const KIND: Record<NodeKind, { label: string; color: string; r: number }> = {
  cliente: { label: "Clientes", color: "var(--kg-cliente)", r: 14 },
  responsable: { label: "Nuestro equipo", color: "var(--kg-responsable)", r: 8 },
  fuente: { label: "Fuentes", color: "var(--kg-fuente)", r: 10 },
  documento: { label: "Documentos", color: "var(--kg-documento)", r: 4 },
  contacto: { label: "Contactos del cliente", color: "var(--kg-contacto)", r: 6 },
};
const KIND_ORDER: NodeKind[] = ["cliente", "responsable", "fuente", "documento", "contacto"];
const ESTADO: Record<string, string> = { prospecto: "Prospecto", cotizado: "Cotizado, sin cierre", negociacion: "En negociación", cliente: "Cliente", perdido: "Perdido" };
type SimNode = GraphNode & { x:number; y:number; z?:number; depth?:number; scale?:number };

function Shape({n,r,fill}:{n:SimNode;r:number;fill:string}){
  return <circle cx={n.x} cy={n.y} r={r} fill={fill} stroke="none"/>;
}

export default function KnowledgeGraph({ graph, onOpenFile, selected, onSelect: setSelected }: { graph: Graph; onOpenFile: (file: string) => void; selected:string|null; onSelect:Dispatch<SetStateAction<string|null>> }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ w:900,h:700 });
  const [view,setView] = useState({rx:.22,ry:-.3,k:1});
  const [hover,setHover] = useState<string|null>(null);
  const [hidden,setHidden] = useState<Set<NodeKind>>(new Set());
  const [query,setQuery] = useState("");
  const drag = useRef<{id?:string;x:number;y:number;rx:number;ry:number;moved:boolean}|null>(null);
  const space = useMemo(()=>layoutGraph3D(graph),[graph]);
  const snap = useMemo(()=>projectGraph3D(space,view),[space,view]);
  const compact=size.w<780;
  const phone=size.w<=600;
  const radius=Math.max(24,Math.min(phone?(size.w-34)/2:compact?(size.w-85)/2:(size.w-470)/2,phone?(size.h-260)/2:compact?(size.h-330)/2:(size.h-100)/2));
  const unit=radius/300;
  const center={x:phone?size.w/2:compact?(size.w-45)/2:350+(size.w-450)/2,y:phone?195+Math.max(40,size.h-260)/2:compact?230+Math.max(50,size.h-330)/2:size.h/2};
  const pointers=useRef(new Map<number,{x:number;y:number}>());
  const pinch=useRef<{distance:number;k:number}|null>(null);
  useEffect(()=>{const el=wrapRef.current;if(!el)return;const ro=new ResizeObserver(([e])=>setSize({w:e.contentRect.width,h:e.contentRect.height}));ro.observe(el);return()=>ro.disconnect()},[]);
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

  // Rotate the complete 3D network: node positions and topology stay intact.
  const onDown=(e:RPointerEvent,id?:string)=>{
    if(e.button!==0)return;
    e.stopPropagation();svgRef.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.current.size>=2){const [a,b]=[...pointers.current.values()];pinch.current={distance:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),k:view.k};drag.current=null;return}
    drag.current={id,x:e.clientX,y:e.clientY,rx:view.rx,ry:view.ry,moved:false};
  };
  const onMove=(e:RPointerEvent)=>{if(pointers.current.has(e.pointerId))pointers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pinch.current&&pointers.current.size>=2){const [a,b]=[...pointers.current.values()];const k=pinch.current.k*Math.hypot(a.x-b.x,a.y-b.y)/pinch.current.distance;setView(v=>({...v,k:Math.min(2.2,Math.max(.6,k))}));return}const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)<4&&!d.moved)return;d.moved=true;setHover(null);setView(v=>({...v,rx:d.rx+dy*.007,ry:d.ry+dx*.007}))};
  const onUp=(e:RPointerEvent)=>{pointers.current.delete(e.pointerId);if(pinch.current){if(pointers.current.size===0)pinch.current=null;drag.current=null;return}const d=drag.current;drag.current=null;if(d&&!d.moved)setSelected(s=>d.id?(s===d.id?null:d.id):null)};
  useEffect(()=>{const el=svgRef.current;if(!el)return;const wheel=(e:WheelEvent)=>{e.preventDefault();setView(v=>({...v,k:Math.min(2.2,Math.max(.6,v.k*Math.exp(-e.deltaY*.001)))}))};el.addEventListener("wheel",wheel,{passive:false});return()=>el.removeEventListener("wheel",wheel)},[]);
  const zoom=(f:number)=>setView(v=>({...v,k:Math.min(2.2,Math.max(.6,v.k*f))}));
  const centerOn=(id:string)=>{const n=space.find(n=>n.id===id);if(n)setView(v=>({...v,ry:-Math.atan2(n.x,n.z),rx:0}))};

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

  // Reserve label space in screen pixels, prioritizing the selected entity and clients.
  const labelIds=new Set<string>();
  const occupied:{x:number;y:number;w:number;h:number}[]=[];
  const priority=(n:SimNode)=>n.id===selected?0:n.id===hover?1:n.kind==="cliente"?2:n.kind==="fuente"?3:4;
  for(const n of [...ns].filter(visible).sort((a,b)=>priority(a)-priority(b))){
    const important=n.id===selected||n.id===hover;
    if(!important&&n.kind!=="cliente"&&(compact||!["fuente","responsable"].includes(n.kind)))continue;
    const font=n.kind==="cliente"?12:10;
    const w=(n.label.length+(n.alertas?4:0))*font*.57+12;
    const x=center.x+n.x*unit-w/2,y=center.y+n.y*unit+KIND[n.kind].r*Math.sqrt(unit)*(n.scale??1)+5;
    const box={x,y,w,h:font+7};
    if(!important&&occupied.some(b=>box.x<b.x+b.w&&box.x+box.w>b.x&&box.y<b.y+b.h&&box.y+box.h>b.y))continue;
    labelIds.add(n.id);occupied.push(box);
  }

  return (
    <div ref={wrapRef} className="knowledge-graph relative overflow-hidden" data-rotation={`${view.rx.toFixed(4)},${view.ry.toFixed(4)}`}>
      {/* Toolbar */}
      <div className="kg-toolbar absolute left-4 right-4 top-4 z-10 flex flex-wrap items-center gap-2">
        <label className="kg-search field flex items-center gap-2 px-3 py-1.5">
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
                className={`kg-type-pill ${on?"is-on":"is-off"}`}
              >
                <svg width="12" height="12" aria-hidden>
                  <Shape n={{ id: "", kind: k, label: "", x: 6, y: 6 }} r={Math.max(2,KIND[k].r/3)} fill={KIND[k].color} />
                </svg>
                {k==="responsable"?"Equipo":k==="contacto"?"Contactos":KIND[k].label} <span className="text-ink-2">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="kg-zoom-controls absolute bottom-4 left-4 z-10 flex gap-1">
        <button onClick={() => zoom(1.25)} className="btn-ghost h-8 w-8 p-0 text-[15px]" aria-label="Acercar">+</button>
        <button onClick={() => zoom(0.8)} className="btn-ghost h-8 w-8 p-0 text-[15px]" aria-label="Alejar">−</button>
        <button onClick={() => { setView({rx:.22,ry:-.3,k:1}); }} className="btn-ghost h-8 px-2.5 py-0 text-xs">Centrar vista</button>
      </div>
      <div className="kg-gesture-hint pointer-events-none absolute bottom-4 right-4 z-10 hidden text-xs text-ink-2 sm:block">
        Arrastra para girar en 3D · rueda para acercar
      </div>

      <svg
        ref={svgRef}
        width={size.w}
        height={size.h}
        className="kg-canvas block cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(e) => onDown(e)}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={()=>{drag.current=null;pointers.current.clear();pinch.current=null}}
        tabIndex={0}
        onKeyDown={e=>{if(["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"].includes(e.key)){e.preventDefault();setView(v=>({...v,ry:v.ry+(e.key==="ArrowLeft"?-.15:e.key==="ArrowRight"?.15:0),rx:v.rx+(e.key==="ArrowUp"?-.15:e.key==="ArrowDown"?.15:0)}))}}}
        onPointerLeave={() => setHover(null)}
        role="img"
        aria-label={`Grafo de información: ${graph.nodes.length} nodos y ${graph.links.length} conexiones. Arrastra o usa las flechas para girar en 3D. La vista Tabla tiene los mismos datos.`}
      >
        <g transform={`translate(${center.x},${center.y}) scale(${unit})`}>
          {graph.links.map((l, i) => {
            const s = pos.get(l.source), t = pos.get(l.target);
            if (!s || !t || !visible(s) || !visible(t)) return null;
            const lit = focusSet ? focusSet.has(l.source) && focusSet.has(l.target) && (l.source === focus || l.target === focus) : !matches;
            return (
              <line
                key={i}
                x1={s.x} y1={s.y} x2={t.x} y2={t.y}
                className="kg-edge" stroke={lit && focusSet ? "var(--kg-edge-active)" : "var(--kg-edge)"}
                strokeOpacity={focusSet && !lit ? 0.08 : lit && focusSet ? .95 : .25+((s.depth??0)+(t.depth??0)+2)*.14}
                strokeWidth={(lit && focusSet ? 1.8 : 1) / unit}
                strokeDasharray={l.kind === "anterior" ? "4 4" : undefined}
              />
            );
          })}

          {[...ns].sort((a,b)=>(a.depth??0)-(b.depth??0)).filter(visible).map((n) => {
            const k = KIND[n.kind];
            const lit = isLit(n.id);
            const isSel = n.id === selected;
            const ghost = n.kind === "fuente" && n.connected === false;
            const showLabel = labelIds.has(n.id);
            const r = (k.r + (isSel ? 2 : 0)) * Math.max(.7,n.scale??1) / Math.sqrt(unit);
            return (
              <g
                key={n.id}
                opacity={lit ? .55+((n.depth??0)+1)*.225 : .13}
                className="kg-node cursor-pointer transition-opacity duration-200" data-kind={n.kind} data-node-id={n.id} data-selected={isSel} data-ghost={ghost}
                onPointerDown={(e) => onDown(e, n.id)}
                onPointerEnter={() => {if(!drag.current)setHover(n.id)}}
                onPointerLeave={() => setHover((h) => (h === n.id ? null : h))}
                tabIndex={0}
                role="button"
                aria-label={`${k.label.replace(/s$/, "")}: ${n.label}${n.kind==="cliente"&&(n.alertas??0)>0?`, ${n.alertas} alertas`:""}`}
                onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setSelected(n.id); } }}
              >
                <g className="kg-node-body" opacity={ghost ? .3 : 1}><Shape n={n} r={r} fill={k.color}/></g>
                {showLabel && (
                  <text
                    x={n.x}
                    y={n.y + r + 13 / unit}
                    textAnchor="middle"
                    fontSize={(n.kind==="cliente"?12:10)/unit}
                    fontWeight={n.kind === "cliente" ? 600 : 400}
                    fill={n.kind === "cliente" ? "var(--text-primary)" : "var(--text-secondary)"}
                    className="kg-node-label pointer-events-none"
                  >
                    {n.label}{n.kind==="cliente"&&(n.alertas??0)>0?` · ${n.alertas}`:""}{ghost ? " (sin conectar)" : ""}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* Detail panel */}
      {sel && (
        <aside aria-label="Detalle de la conexión" className="kg-detail card-2 absolute bottom-4 right-4 top-16 z-20 flex w-[300px] max-w-[calc(100%-2rem)] flex-col overflow-hidden shadow-2xl">
          <div className="flex items-start justify-between gap-2 border-b border-line p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs" style={{ color: KIND[sel.kind].color }}>
                <svg width="12" height="12" aria-hidden>
                  <Shape n={{ ...sel, x: 6, y: 6 }} r={4.5} fill={KIND[sel.kind].color} />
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
                        <Shape n={{ ...n, x: 6, y: 6 }} r={4.5} fill={KIND[n.kind].color} />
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
