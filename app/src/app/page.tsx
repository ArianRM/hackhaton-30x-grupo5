"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useBrainMap, useProfile, relativeDay } from "@/lib/useBrain";
import SourceDrawer from "@/components/SourceDrawer";
import { IconMap, IconSpark } from "@/components/icons";

const CASES = [
  { caso: "prospectar", title: "Prospección", text: "Encuentra una conversación que vale la pena retomar." },
  { caso: "estado", title: "Seguimiento", text: "Recupera los acuerdos antes de decidir qué sigue." },
  { caso: "preparar", title: "Preparación", text: "Llega a la próxima reunión con toda la historia." },
];

export default function Home() {
  const { profile, ready } = useProfile();
  const map = useBrainMap(profile?.connected);
  const [open, setOpen] = useState<string | null>(null);
  if (!ready) return null;
  if (!profile?.completedAt) return <section className="ui-home ui-welcome"><div className="eyebrow">Grupo 5 / Tu espacio comercial</div><h1>Menos ruido.<br />Más contexto para vender.</h1><p>Conecta tus fuentes de ejemplo. Recupera el historial de cada cliente y encuentra un siguiente paso con evidencia.</p><Link href="/onboarding" className="btn-cta">Configurar mi espacio</Link><div className="ui-welcome-note"><IconMap /><span>CRM, reuniones, correos, propuestas y calendario. Tú decides qué fuentes se consultan.</span></div></section>;

  const ev = map?.nextEvent;
  const overdue = map?.pending.filter(p => p.overdue) ?? [];
  const guided = ev ? `Prepárame la ficha de mi reunión con ${ev.empresa} del ${ev.date} a las ${ev.time}.` : "";

  return (
    <div className="ui-home">
      <div className="ui-heading"><div><div className="eyebrow">Grupo 5 / Espacio comercial</div><h1>Tu día, con claridad.</h1><p>Menos ruido. Más contexto para tu próxima conversación.</p></div><Link href="/mapa" className="btn-ghost">Revisar mis fuentes</Link></div>
      {!map ? <p role="status" className="ui-loading">Leyendo tus fuentes…</p> : <>
        <section className="ui-overview" aria-label="Resumen comercial">
          <article className="ui-portfolio"><div>Oportunidades abiertas</div><strong className="ui-big-number">{String(map.counts.oportunidadesAbiertas).padStart(2,"0")}</strong><p>Contexto de {map.counts.clientes} clientes</p><div className="ui-portfolio-foot"><span>{profile.connected.length} fuentes conectadas</span><Link href="/preguntar?caso=prospectar">Explorar oportunidades</Link></div></article>
          <article className="ui-status"><span className="ui-module-label">Lo que necesita avanzar</span><strong className="ui-big-number">{String(map.counts.pendientesAbiertos).padStart(2,"0")}</strong><p>pendientes en las fuentes conectadas</p><div className="ui-status-foot"><span className={overdue.length ? "chip chip-warn" : "chip chip-ok"}>{overdue.length ? `${overdue.length} vencidos` : "Sin vencidos"}</span><Link href="/preguntar?caso=estado">Revisar acuerdos</Link></div></article>
          <article className="ui-meeting"><span className="ui-module-label">Tu próxima conversación</span>{ev ? <><span className="ui-meeting-date">{relativeDay(ev.date,map.today)} · {ev.time}</span><h2>{ev.empresa}</h2><p>{ev.title}</p><span className="ui-attendees">{ev.attendees}</span><Link href={`/preguntar?q=${encodeURIComponent(guided)}&caso=preparar`} className="ui-dark-button">Preparar mi reunión</Link></> : <><h2>Espacio para una buena conversación.</h2><p>No consta una próxima reunión en las fuentes conectadas.</p><Link href="/onboarding" className="btn-ghost">Revisar conexiones</Link></>}</article>
        </section>
        <div className="ui-work-grid">
          <section><div className="ui-section-heading"><div><h2>Un siguiente paso claro.</h2><p>Pendientes tal como aparecen en las fuentes. Revisa los correos posteriores antes de actuar.</p></div><Link href="/preguntar?caso=estado">Ver contexto</Link></div><div className="ui-pending-list">{map.pending.length ? map.pending.map((p,i) => <article key={`${p.file}-${i}`} className="ui-pending"><span className="ui-index">{String(i+1).padStart(2,"0")}</span><div><h3>{p.text}</h3><p>{p.empresa} · {p.who}</p><button onClick={() => setOpen(p.file)} className="ui-source-button">{p.file}</button></div>{p.overdue && <span className="chip chip-warn">Vencido</span>}</article>) : <p className="ui-empty">No hay pendientes abiertos en las fuentes conectadas.</p>}</div></section>
          <aside className="ui-context"><div className="ui-truffle-heading"><Image src="/brand/truffle.jpg" width={42} height={42} className="ui-agent" alt="Truffle" /><div><h3>El contexto también tiene límites.</h3><p>Brechas de información</p></div></div><h2>Lo que falta,<br />también importa.</h2><p>No completamos la historia con suposiciones. Estas son las brechas detectadas en tus fuentes.</p><ul className="ui-gaps">{map.gaps.map((g,i) => <li key={i}>{g.file ? <button onClick={() => setOpen(g.file!)}>{g.text}</button> : g.text}</li>)}{!map.gaps.length && <li>Sin brechas detectadas.</li>}</ul><Link href="/mapa" className="ui-context-link">Explorar el mapa de información</Link><section className="ui-source-summary"><span className="eyebrow">Tu memoria comercial</span><h3>{map.counts.documentos} documentos,<br />una misma conversación.</h3><p>Cada dato conserva su origen. Cada respuesta puede revisarse.</p></section></aside>
        </div>
        <nav className="ui-cases" aria-label="Casos de uso">{CASES.map(c => <Link key={c.caso} href={`/preguntar?caso=${c.caso}`}><IconSpark /><h3>{c.title}</h3><p>{c.text}</p></Link>)}</nav>
      </>}
      <footer className="ui-footer">Datos ficticios del equipo · Respuestas con fuentes <span>Mycelium / Grupo 5</span></footer>
      <SourceDrawer file={open} connected={profile.connected} onClose={() => setOpen(null)} />
    </div>
  );
}
