"use client";

import Link from "next/link";
import { useState } from "react";
import type { Graph } from "@/lib/graph";
import KnowledgeGraph from "@/components/KnowledgeGraph";
import { useAccessFetch, useBrainMap, useProfile } from "@/lib/useBrain";
import { accessQs, type Profile } from "@/lib/profile";
import MapTable from "@/components/MapTable";
import SourceDrawer from "@/components/SourceDrawer";
import { StepIcon } from "@/components/OnboardingVisuals";
import { IconCheck, IconClose, IconMap, IconFlag } from "@/components/icons";

export default function Mapa() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile);
  const [open, setOpen] = useState<string | null>(null);
  const [mode, setMode] = useState<"grafo" | "tabla">("grafo");
  const graph = useGraph(profile);
  const [selection,setSelection]=useState<string|null>(null);
  const [expanded,setExpanded]=useState<"help"|"gaps"|null>(null);
  const [sourcesOpen,setSourcesOpen]=useState(false);

  if (!ready) return null;
  if (!profile?.completedAt) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-ink-2">Primero conecta tus fuentes.</p>
        <Link href="/onboarding" className="btn-cta mt-4 inline-block">Ir al onboarding</Link>
      </div>
    );
  }

  return (
      <div className="ui-map-workspace ui-map-spatial" data-mode={mode}>
      <header className="ui-map-intro">
        <div className="eyebrow">Mapa de información</div>
        <h1>Dónde vive cada dato</h1>
        <p>Cada respuesta sale de estos documentos. Haz clic en una entidad para ver el original.</p>
      </header>
      <div className="ui-map-view-switch" role="group" aria-label="Vista">
        {(["grafo","tabla"] as const).map(m=><button key={m} onClick={()=>setMode(m)} aria-pressed={mode===m}>{m==="grafo"?"Espacio 3D":"Tabla"}</button>)}
      </div>
      {!map?<p className="ui-map-loading">Escaneando…</p>:<>
        <nav className="ui-map-source-dock" aria-label="Fuentes del mapa" data-open={sourcesOpen}>
          <button className="ui-map-source-toggle" aria-label="Mostrar fuentes del mapa" aria-expanded={sourcesOpen} aria-controls="map-source-list" onClick={()=>setSourcesOpen(v=>!v)}><IconMap/></button>
          <ul className="ui-map-sources" id="map-source-list">
            {map.sources.map(s=><li key={s.id} data-connected={s.connected}>
              <button className="ui-map-source-button" onClick={()=>{setMode("grafo");setSelection(`src:${s.id}`);setSourcesOpen(false)}} aria-label={`${s.name}: ${s.connected?'Conectada':'Sin conectar'}, ${s.documents} documentos`}>
                <span className="ui-map-source-icon"><StepIcon id="herramientas" option={s.name}/></span>
                <span className="ui-map-source-state">{s.connected?<IconCheck/>:<IconClose/>}</span>
              </button>
              <div className="ui-map-source-tooltip"><strong>{s.name}</strong><span>{s.realWorld}</span><small>{s.connected?`${s.documents} documentos disponibles`:'Fuente sin conectar'}</small><Link href="/espacio">Revisar permisos →</Link></div>
            </li>)}
          </ul>
        </nav>
        {mode==="grafo"?(graph?<KnowledgeGraph graph={graph} onOpenFile={setOpen} selected={selection} onSelect={setSelection}/>:<p className="ui-map-loading">Preparando conexiones…</p>):<section className="ui-map-table"><MapTable rows={map.rows} onOpen={setOpen}/></section>}
        <div className="ui-map-notes">
          <section className="ui-map-help card">
            <h2><IconMap/>Cómo leer el grafo</h2>
            <p>El tamaño y el color indican la jerarquía.</p>
            <p>Selecciona un punto para ver sus conexiones.</p>
            <p>Arrastra para girar el espacio en 3D.</p>
            <button onClick={()=>setExpanded("help")}>Ver guía completa →</button>
          </section>
          <section className="ui-map-gaps card">
            <h2><IconFlag/>Brechas y candados</h2>
            <ul>{map.gaps.slice(0,2).map((g,i)=><li key={i}><span className={`chip ${g.kind==="candado"?"chip-neutral":g.kind==="brecha"?"chip-laura":"chip-alt"}`}>{g.kind==="candado"?"Candado":g.kind==="brecha"?"Brecha":"Falta"}</span><span>{g.text}</span></li>)}</ul>
            <button onClick={()=>setExpanded("gaps")}>{map.gaps.length?`${map.gaps.length} avisos · Ver todos →`:"Sin brechas detectadas"}</button>
          </section>
        </div>
        {expanded&&<div className="ui-map-modal" onClick={()=>setExpanded(null)}><section role="dialog" aria-modal="true" aria-label={expanded==="help"?"Guía del mapa":"Brechas y candados"} tabIndex={-1} ref={el=>el?.focus()} onKeyDown={e=>{if(e.key==="Escape")setExpanded(null);if(e.key==="Tab"){const buttons=e.currentTarget.querySelectorAll<HTMLElement>('button,a[href]');if(!buttons.length)return;const first=buttons[0],last=buttons[buttons.length-1];if(e.shiftKey&&(document.activeElement===first||document.activeElement===e.currentTarget)){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||document.activeElement===e.currentTarget)){e.preventDefault();first.focus()}}}} onClick={e=>e.stopPropagation()} className="card">
          <button onClick={()=>setExpanded(null)} aria-label="Cerrar guía"><IconClose/></button>
          {expanded==="help"?<GraphHelp/>:<><h2>Brechas y candados</h2><ul>{map.gaps.map((g,i)=><li key={i}><strong>{g.kind==="candado"?"Candado":g.kind==="brecha"?"Brecha":"Falta"}</strong> · {g.text}</li>)}</ul></>}
        </section></div>}
      </>}

      <SourceDrawer file={open} access={accessQs(profile)} onClose={() => setOpen(null)} />
    </div>
  );
}

function useGraph(profile: Profile | null | undefined) {
  return useAccessFetch<Graph>("/api/grafo", profile) ?? null;
}

function GraphHelp() {
  return (
    <section className="ui-map-help card h-fit p-5 text-[13px]">
      <h2 className="serif text-[22px]">Cómo leer el grafo</h2>
      <ul className="mt-3 space-y-2 text-ink-2">
        <li><span className="text-ink">Clientes</span> agrupados con sus documentos, contactos y responsables.</li>
        <li><span className="text-ink">Fuentes</span> compartidas: cada documento se une a la fuente de la que sale. Un punto de fuente tenue no está conectado.</li>
        <li>La <span className="text-ink">línea punteada</span> une a un cliente con quien lo llevaba antes.</li>
        <li>El número junto al nombre de un cliente es su cantidad de <span className="text-ink">alertas</span>.</li>
        <li>Pasa el cursor para resaltar conexiones; haz clic para ver el detalle y abrir el documento.</li>
      </ul>
    </section>
  );
}
