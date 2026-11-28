import { SOURCES, type SourceId } from "./sources";

/** Parses a connected-sources list from untrusted input; defaults to all sources. */
export function parseConnected(v: unknown): SourceId[] {
  const ids = SOURCES.map((s) => s.id);
  if (v === undefined || v === null) return ids;
  const list = Array.isArray(v) ? v : String(v).split(",");
  return list.filter((x): x is SourceId => ids.includes(x as SourceId));
}
