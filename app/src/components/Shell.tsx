"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense } from "react";
import { useEffect, useRef, useState } from "react";
import { IconBrain, IconBell, IconFile, IconFlag, IconHome, IconMap, IconSearch, IconSpark, IconUsers } from "./icons";
import OnboardingGate from "./OnboardingGate";
import Tour from "./Tour";
import ModuleIcon from "./ModuleIcon";
import { WORKSPACE_MODULES, withPrincipal } from "@/lib/workspace";
import { useBrainMap, useProfile } from "@/lib/useBrain";
import { MODULES } from "@/lib/modules";

type NavItem = { href: string; label: string; icon: (p: { className?: string }) => React.ReactNode; module?: string };
const NAV: NavItem[] = [
  { href: "/", label: "Mi cartera", icon: IconHome },
  { href: "/clientes", label: "Clientes", icon: IconUsers },
  { href: "/preguntar", label: "Truffle", icon: IconSpark },
  { href: "/cerebro", label: "Cerebro", icon: IconBrain },
  { href: "/mapa", label: "Mapa de información", icon: IconMap, module: "mapa" },
  { href: "/recursos", label: "Recursos", icon: IconFile, module: "recursos" },
  { href: "/espacio", label: "Mi espacio", icon: IconFlag },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { profile } = useProfile();
  const map = useBrainMap(profile);
  const [q, setQ] = useState("");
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
  // Profiles from before module selection keep every module.
  const active = profile?.modulos ? withPrincipal(profile.modulos) : WORKSPACE_MODULES.map((m) => m.id);
  const nav = NAV.filter((n) => !n.module || active.includes(n.module));
  const previews = WORKSPACE_MODULES.filter((m) => m.status === "vista-previa" && active.includes(m.id));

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
          <div className="px-3 text-xs text-ink-2">Truffle · casos</div>
          <div className="mt-2 space-y-1">
            {team.map((a) => (
              <Link key={a.name} href={a.href} className="flex items-center gap-3 rounded-[10px] px-3 py-2 hover:bg-white/[0.04]">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line" style={{ background: `color-mix(in srgb, ${a.color} 18%, transparent)` }}>
                  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke={a.color} strokeWidth="1.5" aria-hidden>
                    <path d="M4 12a8 6 0 0 1 16 0zM10 12v6a2 2 0 0 0 4 0v-6" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{a.name}</span>
                  <span className="block truncate text-xs text-ink-2">{a.area}</span>
                </span>
                {a.badge ? <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] text-ink-2">{a.badge}</span> : null}
              </Link>
            ))}
          </div>
        </div>

        {previews.length > 0 && (
          <div className="mt-8">
            <div className="flex items-center justify-between px-3 text-xs text-ink-2">
              <span>Otros módulos</span>
              <Link href="/espacio" className="hover:text-ink">Editar</Link>
            </div>
            <div className="mt-2 space-y-1">
              {previews.map((m) => (
                <Link key={m.id} href="/espacio" title={m.utilidad} className="flex items-center gap-3 rounded-[10px] px-3 py-1.5 text-ink-2 hover:bg-white/[0.04] hover:text-ink">
                  <ModuleIcon icon={m.icon} color={m.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-[13px]">{m.name}</span>
                  <span className="text-[10px] uppercase tracking-wide">Pronto</span>
                </Link>
              ))}
            </div>
          </div>
        )}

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
          <Link href="/preguntar" className="btn-ghost flex items-center gap-2 text-[13px]">
            <span aria-hidden>✦</span> Truffle
          </Link>
          <Link href="/cerebro" className="btn-ghost hidden items-center gap-2 text-[13px] sm:flex">
            <IconBrain className="h-4 w-4" /> Cerebro
          </Link>
          {active.includes("recursos") && (
            <Link href="/recursos" aria-label="Recursos" className="btn-ghost shrink-0 md:hidden">
              <IconFile className="h-[18px] w-[18px]" />
            </Link>
          )}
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
