"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { BrainMap } from "./brain";
import { loadProfileRaw, PROFILE_EVENT, saveProfile, type Profile } from "./profile";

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
  const profile = useMemo<Profile | null>(() => {
    if (!raw) return null;
    try {
      return JSON.parse(raw) as Profile;
    } catch {
      return null;
    }
  }, [raw]);
  const update = useCallback((p: Profile) => saveProfile(p), []);
  return { profile, ready: raw !== null, update };
}

// Shell and page often request the same map together. Share only in-flight reads;
// subsequent navigations still fetch current data and permission sets stay separate.
const mapReads = new Map<string, Promise<BrainMap>>();
function readMap(key: string) {
  const pending = mapReads.get(key);
  if (pending) return pending;
  const request = fetch(`/api/mapa?fuentes=${encodeURIComponent(key)}`)
    .then(async response => {
      if (!response.ok) throw new Error("No se pudo leer el mapa");
      return await response.json() as BrainMap;
    })
    .finally(() => { if (mapReads.get(key) === request) mapReads.delete(key); });
  mapReads.set(key, request);
  return request;
}

export function useBrainMap(connected: string[] | undefined) {
  const [map, setMap] = useState<{ key: string; value: BrainMap } | null>(null);
  const key = connected?.join(",");
  useEffect(() => {
    if (key === undefined) return;
    let alive = true;
    readMap(key)
      .then((value) => alive && setMap({ key, value }))
      .catch(() => alive && setMap(null));
    return () => {
      alive = false;
    };
  }, [key]);
  return map && map.key === key ? map.value : null;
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
