"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { IconBrain, IconBell, IconFile, IconFlag, IconHome, IconMap, IconSearch, IconUsers } from "./icons";
import OnboardingGate from "./OnboardingGate";
import Tour from "./Tour";
import ModuleIcon from "./ModuleIcon";
import { WORKSPACE_MODULES, type WorkspaceModule } from "@/lib/workspace";
import { useBrainMap, useProfile } from "@/lib/useBrain";
import { MODULES } from "@/lib/modules";

type NavItem = { href: string; label: string; icon: (p: { className?: string }) => React.ReactNode };
const NAV: NavItem[] = [
  { href: "/", label: "Mi cartera", icon: IconHome },
  { href: "/clientes", label: "Clientes", icon: IconUsers },
  { href: "/cerebro", label: "Cerebro", icon: IconBrain },
  { href: "/mapa", label: "Mapa de información", icon: IconMap },
  { href: "/recursos", label: "Recursos", icon: IconFile },
  { href: "/espacio", label: "Mi espacio", icon: IconFlag },
];

const OTHER_MODULES: Pick<WorkspaceModule, "name" | "tag" | "icon" | "color">[] = [
  { name: "Myko", tag: "La voz de Mycelium", icon: "spark", color: "var(--decide)" },
  { name: "Celia", tag: "Jefa de gabinete", icon: "brain", color: "var(--accent-eyebrow)" },
  { name: "Reishi", tag: "Finanzas", icon: "coins", color: "var(--status-warn)" },
  { name: "Spore", tag: "Marketing", icon: "megaphone", color: "var(--alt)" },
  { name: "Muscaria", tag: "Legal", icon: "file", color: "var(--goal-3)" },
  { name: "Morel", tag: "Investigación", icon: "brain", color: "var(--accent-eyebrow)" },
  { name: "Mane", tag: "Datos", icon: "map", color: "var(--goal-2)" },
  { name: "Cordy", tag: "Tecnología", icon: "cube", color: "var(--accent-eyebrow)" },
  { name: "Shiitake", tag: "Personas", icon: "people", color: "var(--goal-1)" },
  { name: "Chanterelle", tag: "Marca", icon: "megaphone", color: "var(--alt)" },
  { name: "Enoki", tag: "Comunidad", icon: "headset", color: "var(--status-ok)" },
  { name: "Bolete", tag: "Operaciones", icon: "truck", color: "var(--laura)" },
  { name: "Inkcap", tag: "Escritura", icon: "file", color: "var(--goal-2)" },
  { name: "Maitake", tag: "Coach de vida", icon: "people", color: "var(--goal-1)" },
  { name: "Chaga", tag: "Salud", icon: "people", color: "var(--status-ok)" },
];
const VISIBLE_OTHER_MODULES = 3;

export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { profile } = useProfile();
  const map = useBrainMap(profile);
  const [q, setQ] = useState("");
  const [casesOpen, setCasesOpen] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const overdue = map?.pending.filter((p) => p.overdue).length ?? 0;
  const badges: Record<string, number | undefined> = {
    preparar: map?.events.filter((e) => e.date >= map.today).length,
    retomar: map?.counts.pendientesAbiertos,
    rescatar: map?.rows.filter((r) => r.entity.startsWith("Cotización") && r.key.includes("sin-respuesta")).length,
  };
  const team = MODULES.map((m) => ({ name: m.star ? `${m.name} ★` : m.name, area: m.mira, color: m.color, badge: badges[m.id], href: `/preguntar?caso=${m.id}` }));
  const nombre = profile?.nombre?.trim() || "Sofía";
  // Cerebro, Recursos and the map come with Mycelium: always in the menu.
  const nav = NAV;
  const truffle = WORKSPACE_MODULES.find((m) => m.principal);
  const openCases = team.reduce((n, t) => n + (t.badge ?? 0), 0);

  return (
    <div className="flex min-h-dvh">
      <Suspense fallback={null}>
        <OnboardingGate />
        <Tour />
      </Suspense>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface-1/70 px-4 py-5 backdrop-blur md:flex">
        <div className="flex items-center gap-3 rounded-[10px] border border-line px-3 py-2.5">
          <div className="grid h-8 w-8 place-items-center rounded-full bg-cta text-cta-ink serif text-lg">M</div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium">Mycelium Ventas</div>
            <div className="truncate text-xs text-ink-2">Andina · {nombre}{profile?.area ? ` · ${profile.area}` : profile?.finanzas ? " · Finanzas" : ""}</div>
          </div>
        </div>

        {/* The active link depends on the URL, which must stay inside Suspense for prerendering. */}
        <Suspense fallback={<Nav items={nav} pathname={null} />}>
          <ActiveNav items={nav} />
        </Suspense>

        <div className="mt-8">
          <div className="flex items-center justify-between px-3 text-xs text-ink-2">
            <span>Módulos</span>
            <Link href="/espacio" className="hover:text-ink">Editar</Link>
          </div>
          <div className="mt-2 space-y-1">
            {truffle && (
              <div>
                <div className="flex items-center rounded-[10px] hover:bg-white/[0.04]">
                  <Link href="/preguntar" data-tour="nav-truffle" className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2">
                    <ModuleIcon icon={truffle.icon} color={truffle.color} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px]">{truffle.name}</span>
                      <span className="block truncate text-xs text-ink-2">{truffle.tag}</span>
                    </span>
                    {openCases > 0 && !casesOpen ? <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] text-ink-2">{openCases}</span> : null}
                  </Link>
                  <button
                    onClick={() => setCasesOpen((v) => !v)}
                    aria-expanded={casesOpen}
                    aria-controls="truffle-casos"
                    aria-label={casesOpen ? "Ocultar los casos de Truffle" : "Mostrar los casos de Truffle"}
                    className="mr-1 rounded-md p-1.5 text-ink-2 hover:bg-white/[0.06] hover:text-ink"
                  >
                    <svg viewBox="0 0 24 24" className={`h-4 w-4 transition-transform ${casesOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                </div>
                {casesOpen && (
                  <div id="truffle-casos" className="ml-[26px] mt-0.5 space-y-0.5 border-l border-line pl-3">
                    {team.map((a) => (
                      <Link key={a.name} href={a.href} className="flex items-center gap-2.5 rounded-[8px] px-2 py-1.5 hover:bg-white/[0.04]">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: a.color }} aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px]">{a.name}</span>
                          <span className="block truncate text-[11px] text-ink-2">{a.area}</span>
                        </span>
                        {a.badge ? <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] text-ink-2">{a.badge}</span> : null}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <OtherModules />

        <p className="mt-auto pt-6 px-3 text-[11px] leading-relaxed text-ink-2">Prototipo con datos de ejemplo. Truffle cita la fuente de cada dato y nunca envía nada sin tu aprobación.</p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-base/70 px-4 py-3 backdrop-blur sm:px-6">
          <form
            data-tour="buscar"
            className="relative min-w-0 flex-1 max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) router.push(`/preguntar?q=${encodeURIComponent(q.trim())}`);
              setQ("");
            }}
          >
            <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-2" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Pregúntale a Truffle…"
              aria-label="Buscar o preguntar"
              className="field w-full py-2 pl-9 pr-3 text-[13px] sm:pr-14"
            />
            <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-line px-1.5 text-[11px] text-ink-2 sm:block">Ctrl K</kbd>
          </form>
          <Link href="/recursos" aria-label="Recursos" className="btn-ghost shrink-0 md:hidden">
            <IconFile className="h-[18px] w-[18px]" />
          </Link>
          <Link href="/" data-tour="avisos" aria-label={overdue ? `${overdue} pendientes vencidos` : "Notificaciones"} className="relative rounded-[10px] p-2 text-ink-2 hover:bg-white/[0.05] hover:text-ink">
            <IconBell className="h-[18px] w-[18px]" />
            {overdue > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" />}
          </Link>
        </header>
        <main className="flex-1">{children}</main>
      </div>
    </div>
  );
}

function OtherModules() {
  const rows = OTHER_MODULES.map(({ name, tag, icon, color }) => (
    <li key={name}>
      <Link href="/espacio" className="flex items-center gap-3 rounded-[10px] px-3 py-1.5 text-ink-2 hover:bg-white/[0.04] hover:text-ink">
        <ModuleIcon icon={icon} color={color} size="sm" />
        <span className="min-w-0">
          <span className="block text-[13px]">{name}</span>
          <span className="block text-xs text-ink-2">{tag}</span>
        </span>
      </Link>
    </li>
  ));
  const more = rows.slice(VISIBLE_OTHER_MODULES);

  return (
    <section className="mt-8" aria-labelledby="other-modules-title">
      <h2 id="other-modules-title" className="px-3 text-xs text-ink-2">Otros módulos</h2>
      <ul className="mt-2 space-y-1">{rows.slice(0, VISIBLE_OTHER_MODULES)}</ul>
      <details className="group mt-1">
        <summary className="cursor-pointer rounded-[10px] px-3 py-2 text-xs text-ink-2 hover:bg-white/[0.04] hover:text-ink focus-visible:outline-2 focus-visible:outline-cta">
          <span className="group-open:hidden">Ver {more.length} módulos más</span>
          <span className="hidden group-open:inline">Ver menos</span>
        </summary>
        <ul className="mt-1 space-y-1">{more}</ul>
      </details>
    </section>
  );
}

function ActiveNav({ items }: { items: NavItem[] }) {
  return <Nav items={items} pathname={usePathname()} />;
}

function Nav({ items, pathname }: { items: NavItem[]; pathname: string | null }) {
  return (
    <nav className="mt-6 space-y-1" aria-label="Principal">
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname !== null && (href === "/" ? pathname === "/" : pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            data-tour={`nav-${href}`}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-[10px] px-3 py-2 text-[13px] transition ${active ? "bg-white/[0.07] text-ink" : "text-ink-2 hover:bg-white/[0.04] hover:text-ink"}`}
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
