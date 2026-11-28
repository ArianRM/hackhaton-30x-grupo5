"use client";

import type { ClientDossier } from "./clients";
import type { Profile } from "./profile";
import { useAccessFetch } from "./useBrain";

/** Fetches /api/clientes (all, or one by slug) for the viewer's access. `undefined` while loading, `null` if not found. */
export function useClients<T extends ClientDossier | ClientDossier[]>(profile: Profile | null | undefined, slug?: string) {
  return useAccessFetch<T>("/api/clientes", profile, slug ? `&cliente=${encodeURIComponent(slug)}` : "");
}

/** True when the user's onboarding rules say amounts are confidential. */
export const hidesMoney = (reglas?: string) => !!reglas && /monto|precio/i.test(reglas);

export const money = (v: number | undefined, hide: boolean) =>
  v === undefined ? "no consta" : hide ? "Oculto por tus reglas" : `${v.toLocaleString("es")} USD`;

export const ESTADO_CHIP: Record<string, { cls: string; label: string }> = {
  prospecto: { cls: "chip-neutral", label: "Prospecto" },
  cotizado: { cls: "chip-neutral", label: "Cotizado, sin cierre" },
  reactivada: { cls: "chip-decide", label: "Reactivada" },
  negociacion: { cls: "chip-warn", label: "En negociación" },
  cliente: { cls: "chip-ok", label: "Cliente" },
  perdido: { cls: "chip-danger", label: "Perdido" },
};

/** Stage chip, with "Reactivada" taking over a quoted-but-lost deal once someone writes again. */
export const etapaChip = (c: { etapaKey: string; reactivada?: unknown }) =>
  ESTADO_CHIP[c.reactivada ? "reactivada" : c.etapaKey] ?? { cls: "chip-neutral", label: c.etapaKey || "Sin etapa" };

export function contactChip(days?: number): { cls: string; label: string } {
  if (days === undefined) return { cls: "chip-neutral", label: "Sin datos" };
  if (days > 30) return { cls: "chip-danger", label: `${days} días sin contacto` };
  if (days > 14) return { cls: "chip-warn", label: `${days} días sin contacto` };
  return { cls: "chip-ok", label: days === 0 ? "Contacto hoy" : `${days} días sin contacto` };
}
