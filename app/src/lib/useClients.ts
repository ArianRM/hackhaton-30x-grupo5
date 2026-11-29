"use client";

import { useMemo } from "react";
import { PITCH_DEMO, PITCH_TODAY } from "./pitch-config";
import { usePitchState } from "./pitch-store";
import type { ClientDossier } from "./clients";
import type { Profile } from "./profile";
import { useAccessFetch } from "./useBrain";

/** Fetches /api/clientes (all, or one by slug) for the viewer's access. `undefined` while loading, `null` if not found. */
export function useClients<T extends ClientDossier | ClientDossier[]>(profile: Profile | null | undefined, slug?: string) {
  const data=useAccessFetch<T>("/api/clientes", profile, slug ? `&cliente=${encodeURIComponent(slug)}` : "");
  const {team,completed}=usePitchState();
  return useMemo(()=>{
    if(!PITCH_DEMO||!data)return data;
    const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const apply=(c:ClientDossier):ClientDossier=>({...c,enviados:team.enviados.filter(e=>e.cliente===c.empresa),reactivada:team.reactivados[c.empresa],fichaConfirmada:team.fichas.filter(f=>f.cliente===c.empresa).at(-1),acuerdos:c.acuerdos.map(a=>{
      const r=[...team.reasignados].reverse().find(r=>r.cliente===c.empresa&&r.pendiente&&norm(a.linea).includes(norm(r.pendiente)));
      if(completed?.some(done=>done.cliente===c.empresa&&done.pendiente&&norm(a.linea).includes(norm(done.pendiente))))return {...a,estado:"hecho",quien:r?.quien??a.quien};
      return r?{...a,quien:r.quien,due:r.due,estado:r.due&&r.due<PITCH_TODAY?"vencido":"abierto",reasignado:{de:r.de,fecha:r.fecha,por:r.por}}:a;
    })});
    return (Array.isArray(data)?data.map(apply):apply(data)) as T;
  },[data,team,completed]);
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
