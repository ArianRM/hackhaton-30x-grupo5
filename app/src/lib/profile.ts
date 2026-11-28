// The onboarding result, kept in the browser (localStorage) and sent with each question.
import type { SourceId } from "./sources";

export type Profile = {
  rol?: string;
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
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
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
