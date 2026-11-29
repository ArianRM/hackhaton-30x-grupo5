"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { PITCH_DEMO } from "./pitch-config";
import { usePitchState } from "./pitch-store";
import type { BrainMap } from "./brain";
import type { Estado } from "./estado";
import { accessQs, loadProfileRaw, parseProfile, PROFILE_EVENT, saveProfile, type Profile } from "./profile";

function subscribe(cb: () => void) {
  window.addEventListener(PROFILE_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PROFILE_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Profile from localStorage, shared by every component. `ready` is false during SSR/hydration. */
export function useProfile() {
  const raw = useSyncExternalStore(subscribe, () => loadProfileRaw() ?? "", () => null);
  const profile = useMemo(() => parseProfile(raw), [raw]);
  const update = useCallback((p: Profile) => saveProfile(p), []);
  return { profile, ready: raw !== null, update };
}

/** Re-fetch signal for data that depends on the shared state (after approving a draft, etc.). */
export const DATA_EVENT = "mycelium:data";
export const notifyDataChanged = () => window.dispatchEvent(new Event(DATA_EVENT));

/** Bumps whenever shared state changes, so data hooks re-fetch. */
export function useDataVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const on = () => setV((x) => x + 1);
    window.addEventListener(DATA_EVENT, on);
    return () => window.removeEventListener(DATA_EVENT, on);
  }, []);
  return v;
}

/** GETs `${path}?${access}` and keeps the result keyed by the request, so stale data never shows. */
export function useAccessFetch<T>(path: string, profile: Profile | null | undefined, extra = ""): T | null | undefined {
  const qs = accessQs(profile);
  const version = useDataVersion();
  const url = qs === undefined ? undefined : `${path}?${qs}${extra}`;
  const [state, setState] = useState<{ url: string; value: T | null } | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
      .then((value) => alive && setState({ url, value }))
      .catch(() => alive && setState({ url, value: null }));
    return () => {
      alive = false;
    };
  }, [url, version]);
  // Keep showing the previous value for the same URL while a version re-fetch runs.
  return state && state.url === url ? state.value : undefined;
}

export function useBrainMap(profile: Profile | null | undefined) {
  const map=useAccessFetch<BrainMap>("/api/mapa", profile) ?? null;
  const {completed}=usePitchState();
  return useMemo(()=>{
    if(!PITCH_DEMO||!map||!completed?.length)return map;
    const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const pending=map.pending.filter(p=>!completed.some(done=>done.cliente===p.empresa&&done.pendiente&&norm(p.text).includes(norm(done.pendiente))));
    const gaps=map.gaps.filter(g=>!completed.some(done=>done.pendiente&&g.text.includes(done.cliente)&&norm(g.text).includes(norm(done.pendiente))));
    return {...map,pending,gaps,counts:{...map.counts,pendientesAbiertos:pending.length}};
  },[map,completed]);
}

export function formatDate(iso: string) {
  return new Date(iso + "T12:00:00").toLocaleDateString("es", { weekday: "long", day: "numeric", month: "long" });
}

export function relativeDay(iso: string, today: string) {
  const d = Math.round((Date.parse(iso) - Date.parse(today)) / 86_400_000);
  if (d === 0) return "hoy";
  if (d === 1) return "mañana";
  if (d > 1 && d < 7) return `en ${d} días`;
  return `el ${formatDate(iso)}`;
}

/** Shared team state (approved messages, reactivations, reassignments). Re-fetches on DATA_EVENT. */
export function useEstado(): Estado | null {
  const pitch=usePitchState();
  const version = useDataVersion();
  const [estado, setEstado] = useState<Estado | null>(null);
  useEffect(() => {
    let alive = true;
    if(PITCH_DEMO)return;
    fetch("/api/estado")
      .then((r) => (r.ok ? (r.json() as Promise<Estado>) : null))
      .then((v) => alive && v && setEstado(v))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [version]);
  return PITCH_DEMO ? pitch.team : estado;
}
