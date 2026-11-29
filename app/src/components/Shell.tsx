"use client";

import { PITCH_DEMO } from "@/lib/pitch-config";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { IconBrain, IconBell, IconFlag, IconSearch, IconSpark, IconUsers } from "./icons";
import OnboardingGate from "./OnboardingGate";
import Tour from "./Tour";
import { MODULES, parseCaso } from "@/lib/modules";
import { useBrainMap, useProfile } from "@/lib/useBrain";
import ThemeToggle from "./ThemeToggle";
import { useTheme } from "./ThemeProvider";
import { flyAskToComposer } from "./askMotion";

type NavItem = { href: string; label: string; icon: (p: { className?: string }) => React.ReactNode };
const NAV: NavItem[] = [
  { href: "/", label: "Mis clientes", icon: IconUsers },
  { href: "/cerebro", label: "Cerebro", icon: IconBrain },
  { href: "/espacio", label: "Mi espacio", icon: IconFlag },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={null}><ShellContent>{children}</ShellContent></Suspense>;
}

function ShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const currentCase=parseCaso(useSearchParams().get("caso"));
  const router = useRouter();
  const { profile } = useProfile();
  const map = useBrainMap(profile);
  const [q, setQ] = useState("");
  const { dark, toggle } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const mobileMenuButtonRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(()=>{const resize=()=>{document.documentElement.style.setProperty("--app-height",`${window.visualViewport?.height??window.innerHeight}px`)};resize();window.visualViewport?.addEventListener("resize",resize);window.addEventListener("resize",resize);return()=>{window.visualViewport?.removeEventListener("resize",resize);window.removeEventListener("resize",resize)}},[]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const dismiss = (event: PointerEvent) => {
      if (!mobileMenuRef.current?.contains(event.target as Node)) setMobileMenuOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setMobileMenuOpen(false); mobileMenuButtonRef.current?.focus(); }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape); };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const overdue = map?.pending.filter(p => p.overdue).length ?? 0;
  const badges: Record<string, number | undefined> = { rescatar: map?.rows.filter(row => row.entity.startsWith("Cotización") && row.key.includes("sin-respuesta")).length, retomar: map?.counts.pendientesAbiertos, preparar: map?.events.filter(e => e.date >= map.today).length };
  const caseIcons: Record<string, string> = { rescatar: "case-reactivation.svg", retomar: "case-followup.svg", preparar: "case-briefing.svg" };
  const team = MODULES.map(item => ({name:item.name,mobileName:({preparar:"Briefing",retomar:"Seguimiento",rescatar:"Reactivación"} as Record<string,string>)[item.id],area:item.mira,icon:caseIcons[item.id],badge:badges[item.id],href:`/preguntar?caso=${item.id}`}));

  return (
    <div className={`ui-shell ${pathname === "/mapa" ? "is-map" : ""} ${pathname === "/preguntar" || pathname === "/cerebro" ? "is-chat" : ""}`}>
      <OnboardingGate />
      {pathname!=="/demo"&&<Tour />}
      <aside className="ui-rail" aria-label="Menú principal" inert={pathname.startsWith("/onboarding")}>
        <Link href="/" className="ui-brand-link ui-rail-link" aria-label="Mycelium · Grupo 5">
          <Image src={dark ? "/brand/mycelium-mark-dark.svg" : "/brand/mycelium-mark.svg"} width={36} height={36} alt="" unoptimized />
          <span className="ui-tooltip"><strong>Mycelium</strong><small>Grupo 5 · Ventas</small></span>
        </Link>
        <nav className="ui-primary-nav" aria-label="Principal">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return <Link key={href} href={href} data-tour={`nav-${href}`} className={`ui-rail-link ${active ? "active" : ""}`} aria-label={label} aria-current={active ? "page" : undefined}>
              <Icon /><span className="ui-tooltip">{label}</span>
            </Link>;
          })}
        </nav>
        <div className="ui-team-divider" aria-label="Tu equipo" />
        <nav className="ui-team-nav ui-sales-pill" aria-label="Tu equipo">
          {team.map((item, index) => <Link key={item.name} href={item.href} className={`ui-rail-link ui-team-${index}`} aria-label={item.name} aria-current={pathname==="/preguntar"&&currentCase===MODULES[index].id?"page":undefined}>
            <span className="ui-sales-disc"><Image src={`/brand/${item.icon}`} width={32} height={32} alt="" className="ui-sales-icon" unoptimized /></span>
            <span className="ui-sales-label">{item.mobileName}</span>
            {item.badge ? <span className="ui-rail-count">{item.badge}</span> : null}
            <span className="ui-tooltip"><strong>{item.name}</strong><small>{item.area}</small></span>
          </Link>)}
          <Link href="/preguntar" data-tour="nav-truffle" className="ui-rail-link ui-truffle-link" aria-label="Truffle · Ventas">
            <span className="ui-sales-disc"><Image src="/brand/avatars/truffle.webp" width={40} height={40} className="ui-agent" alt="Truffle" unoptimized /></span>
            <span className="ui-sales-label">Truffle</span>
            <span className="ui-tooltip"><strong>Truffle</strong><small>Tu compañero de ventas</small></span>
          </Link>
        </nav>
        <div className="ui-rail-bottom">
          <span className="ui-rail-caption" title="Prototipo con datos de ejemplo. Cada respuesta cita su fuente.">G5</span>
        </div>
      </aside>

      <div className="ui-main">
        <header className="ui-header" inert={pathname.startsWith("/onboarding")}>
          <Link href="/" className="ui-mobile-logo"><Image src={dark ? "/brand/mycelium-logo-dark.svg" : "/brand/mycelium-logo.svg"} width={130} height={34} alt="Mycelium AI" unoptimized /></Link>
          <div className="ui-mobile-navigation" ref={mobileMenuRef}>
            <button ref={mobileMenuButtonRef} type="button" className="ui-mobile-menu-button" aria-label="Menú principal" aria-expanded={mobileMenuOpen} aria-controls="mobile-primary-navigation" onClick={() => setMobileMenuOpen(value => !value)}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d={mobileMenuOpen ? "m6 6 12 12M6 18 18 6" : "M5 7h14M5 12h14M5 17h14"} /></svg>
              <span>Menú</span>
            </button>
            {mobileMenuOpen && <nav id="mobile-primary-navigation" className="ui-mobile-menu-panel" aria-label="Navegación principal móvil">
              {NAV.map(({ href, label, icon: Icon }) => {
                const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
                return <Link key={href} href={href} aria-current={active ? "page" : undefined} onClick={() => setMobileMenuOpen(false)}><Icon /><span>{label}</span></Link>;
              })}
            </nav>}
          </div>
          <form className="ui-header-search" data-tour="buscar" onSubmit={event => {
            event.preventDefault();
            if (q.trim()) router.push(`/preguntar?q=${encodeURIComponent(q.trim())}`);
            setQ("");
          }}>
            <IconSearch />
            <input ref={searchRef} value={q} onChange={event => setQ(event.target.value)} placeholder="Busca un cliente o pregunta algo…" aria-label="Buscar o preguntar" />
            <kbd>Ctrl K</kbd>
          </form>
          <div className="ui-header-actions">
            <Link href="/preguntar" className="ui-ask-button ui-soft-button" data-chat-open={pathname === "/preguntar"}
              aria-hidden={pathname === "/preguntar"} tabIndex={pathname === "/preguntar" ? -1 : undefined}
              onClick={event => {
                if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                void flyAskToComposer(event.currentTarget, () => router.push("/preguntar"));
              }}><IconSpark /><span>Pregúntale</span></Link>
            <Link href="/" data-tour="avisos" className="ui-icon-button ui-soft-button" aria-label={overdue ? `${overdue} pendientes vencidos` : "Notificaciones"}>
              <IconBell />{overdue > 0 && <span className="ui-notification-dot" />}
            </Link>
            <ThemeToggle dark={dark} onChange={toggle} />
          </div>
        </header>
        <main>{PITCH_DEMO&&<Link href="/demo" className="pitch-mode-label" aria-label="Preparar demo del pitch">Demo del pitch · datos de ejemplo</Link>}{children}</main>
      </div>
    </div>
  );
}
