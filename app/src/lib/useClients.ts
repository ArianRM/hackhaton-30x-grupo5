"use client";

import { useEffect, useState } from "react";
import type { ClientDossier } from "./clients";

/** Fetches /api/clientes (all, or one by slug) for the connected sources. `undefined` while loading, `null` if not found. */
export function useClients<T extends ClientDossier | ClientDossier[]>(connected: string[] | undefined, slug?: string) {
  const [data, setData] = useState<{ key: string; value: T | null } | null>(null);
  const key = connected ? `${connected.join(",")}|${slug ?? ""}` : undefined;
  useEffect(() => {
    if (key === undefined) return;
    let alive = true;
    const [fuentes, s] = key.split("|");
    fetch(`/api/clientes?fuentes=${encodeURIComponent(fuentes)}${s ? `&cliente=${encodeURIComponent(s)}` : ""}`)
      .then(async (r) => (r.ok ? ((await r.json()) as T) : null))
      .then((value) => alive && setData({ key, value }))
      .catch(() => alive && setData({ key, value: null }));
    return () => {
      alive = false;
    };
  }, [key]);
  return data && data.key === key ? data.value : undefined;
}

/** True when the user's onboarding rules say amounts are confidential. */
export const hidesMoney = (reglas?: string) => !!reglas && /monto|precio/i.test(reglas);

export const money = (v: number | undefined, hide: boolean) =>
  v === undefined ? "no consta" : hide ? "Oculto por tus reglas" : `${v.toLocaleString("es")} USD`;

export const ESTADO_CHIP: Record<string, { cls: string; label: string }> = {
  prospecto: { cls: "chip-neutral", label: "Prospecto" },
  negociacion: { cls: "chip-warn", label: "En negociación" },
  cliente: { cls: "chip-ok", label: "Cliente" },
  perdido: { cls: "chip-danger", label: "Perdido" },
};

export function contactChip(days?: number): { cls: string; label: string } {
  if (days === undefined) return { cls: "chip-neutral", label: "Sin datos" };
  if (days > 30) return { cls: "chip-danger", label: `${days} días sin contacto` };
  if (days > 14) return { cls: "chip-warn", label: `${days} días sin contacto` };
  return { cls: "chip-ok", label: days === 0 ? "Contacto hoy" : `${days} días sin contacto` };
}
