"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconBell, IconFlag, IconHome, IconMap, IconSearch, IconSpark } from "./icons";
import { useBrainMap, useProfile } from "@/lib/useBrain";

const NAV = [
  { href: "/", label: "Inicio", icon: IconHome },
  { href: "/preguntar?caso=prospectar", label: "Prospección", icon: IconSpark },
  { href: "/preguntar?caso=estado", label: "Seguimiento", icon: IconFlag },
  { href: "/preguntar?caso=preparar", label: "Reuniones", icon: IconHome },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { profile } = useProfile();
  const map = useBrainMap(profile?.connected);
  const [q, setQ] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen(true); }
      if (e.key === "Escape") setSearchOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (searchOpen) searchRef.current?.focus(); }, [searchOpen]);
  const overdue = map?.pending.filter((p) => p.overdue).length ?? 0;

  return (
    <div className="ui-shell">
      <aside className="ui-rail" aria-label="Herramientas">
        <Link href="/" className="ui-rail-brand" aria-label="Mycelium · Inicio"><Image src="/brand/mycelium-mark.svg" width={36} height={36} alt="" /></Link>
        <span className="ui-rail-separator" /><span className="ui-workspace" title="Grupo 5 · Ventas">G5</span>
        <nav className="ui-rail-nav" aria-label="Conocimiento">
          <Link href="/mapa" title="Mapa de información" aria-label="Mapa de información" aria-current={pathname === "/mapa" ? "page" : undefined}><IconMap /></Link>
          <Link href="/onboarding" title="Onboarding y fuentes" aria-label="Onboarding y fuentes" aria-current={pathname === "/onboarding" ? "page" : undefined}><IconFlag /></Link>
          <Link href="/preguntar" title="Pregúntale" aria-label="Pregúntale"><IconSpark /></Link>
        </nav>
        <div className="ui-rail-bottom"><Image src="/brand/truffle.jpg" width={38} height={38} className="ui-agent" alt="Truffle, ventas" /><span className="ui-group-avatar" title="Grupo 5">G5</span></div>
      </aside>
      <div className="ui-main">
        <header className="ui-header">
          <Link href="/" className="ui-logo"><Image src="/brand/mycelium-logo.svg" width={141} height={37} alt="Mycelium AI" priority /></Link>
          <nav className="ui-tabs" aria-label="Principal">{NAV.map(({href,label,icon:Icon}) => <Link key={href} href={href} className={href === "/" && pathname === "/" ? "active" : ""} aria-current={href === "/" && pathname === "/" ? "page" : undefined}><Icon /><span>{label}</span></Link>)}</nav>
          <div className="ui-header-actions"><button type="button" onClick={() => setSearchOpen(!searchOpen)} aria-label="Buscar o preguntar" aria-expanded={searchOpen} className="ui-icon-button"><IconSearch /></button><Link href="/" aria-label={overdue ? `${overdue} pendientes vencidos` : "Ver pendientes"} className="ui-icon-button"><IconBell />{overdue > 0 && <span className="ui-notification-dot" />}</Link><span className="ui-demo-tag">Demo</span></div>
          {searchOpen && <form className="ui-search-popover" onSubmit={(e) => {e.preventDefault();if(q.trim())router.push(`/preguntar?q=${encodeURIComponent(q.trim())}`);setQ("");setSearchOpen(false);}}><label htmlFor="ui-search">Cliente o pregunta</label><div><input ref={searchRef} id="ui-search" className="field" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Busca en el contexto del equipo…" /><button className="btn-cta">Buscar</button></div></form>}
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
