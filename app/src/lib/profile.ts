// The onboarding result, kept in the browser (localStorage) and sent with each question.
import type { SourceId } from "./sources";

export type Profile = {
  nombre?: string;
  /** Works in Finanzas: may see payment detail (reishi/detalle). */
  finanzas?: boolean;
  rol?: string;
  /** "nuevo" = just joined the company; "actual" = already works there, new to Mycelium. */
  ruta?: "nuevo" | "actual";
  area?: string;
  /** Whether they take over someone else's role (answer text). */
  situacion?: string;
  equipo?: string;
  responsabilidades?: string;
  funciones?: string;
  objetivos?: string;
  optimizar?: string;
  expectativa?: string;
  /** Workspace modules the user activated (ids from lib/workspace.ts). Truffle is always on. */
  modulos?: string[];
  /** Raw onboarding answers, so the flow can be reopened and edited. */
  respuestas?: Record<string, string[]>;
  cartera?: string;
  rutina?: string;
  herramientas?: string;
  reglas?: string;
  exito?: string;
  connected: SourceId[];
  mapValidated?: boolean;
  completedAt?: string;
};

const KEY = "mycelium.profile.v1";

export function loadProfileRaw(): string | null {
  return window.localStorage.getItem(KEY);
}

export function loadProfile(): Profile | null {
  if (typeof window === "undefined") return null;
  try {
    return parseProfile(loadProfileRaw());
  } catch {
    return null;
  }
}

export function parseProfile(raw: string | null): Profile | null {
  if (!raw) return null;
  try {
    const profile = JSON.parse(raw) as Profile & { interacciones?: unknown };
    if (!profile || typeof profile !== "object" || Array.isArray(profile)) return null;
    delete profile.interacciones;
    delete profile.respuestas?.interacciones;
    return profile;
  } catch {
    return null;
  }
}

export const PROFILE_EVENT = "mycelium:profile";

export function saveProfile(p: Profile) {
  window.localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new Event(PROFILE_EVENT));
}

export function clearProfile() {
  window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(PROFILE_EVENT));
}

/** Query string with the viewer's access (sources + area) for the data APIs. */
export function accessQs(p: Pick<Profile, "connected" | "finanzas"> | null | undefined): string | undefined {
  if (!p) return undefined;
  return `fuentes=${encodeURIComponent(p.connected.join(","))}${p.finanzas ? "&finanzas=1" : ""}`;
}
