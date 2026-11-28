import { SOURCES, type SourceId } from "./sources";
import type { Access } from "./brain";

/** Parses a connected-sources list from untrusted input; defaults to all sources. */
export function parseConnected(v: unknown): SourceId[] {
  const ids = SOURCES.map((s) => s.id);
  if (v === undefined || v === null) return ids;
  const list = Array.isArray(v) ? v : String(v).split(",");
  return list.filter((x): x is SourceId => ids.includes(x as SourceId));
}

/**
 * Viewer access from a request's query string (`fuentes`, `finanzas=1`).
 * Prototype only: the area comes from the browser profile. A real deployment
 * would take it from the signed-in user (Amanita), never from the client.
 */
export function parseAccess(params: URLSearchParams): Access {
  return { connected: parseConnected(params.get("fuentes") ?? undefined), finanzas: params.get("finanzas") === "1" };
}
