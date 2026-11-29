import { PREDECESSOR } from "./pitch-config";
// Shared between client and server: the "sources" a seller connects in onboarding.
// In this prototype each source is a folder (or file) of example data under brain/.

export type SourceId = "whatsapp" | "gmail" | "drive" | "slack" | "calendario" | "llamadas" | "reishi";

export type SourceDef = {
  id: SourceId;
  name: string; // what a seller would call it
  realWorld: string; // the real tool it stands for
  path: string; // folder or file inside brain/
  description: string;
};

export const SOURCES: SourceDef[] = [
  { id: "whatsapp", name: `WhatsApp de ${PREDECESSOR}`, realWorld: "WhatsApp Business", path: "whatsapp", description: "Chats y audios transcritos; solo los chats autorizados" },
  { id: "gmail", name: "Gmail", realWorld: "Gmail, Outlook", path: "gmail", description: "Correos con clientes" },
  { id: "drive", name: "Drive", realWorld: "Google Drive", path: "drive", description: "Cotizaciones y lista de precios" },
  { id: "calendario", name: "Calendar", realWorld: "Google Calendar", path: "calendario.md", description: "Próximas reuniones y asistentes" },
  { id: "llamadas", name: "Llamadas", realWorld: "Grabador de llamadas", path: "llamadas", description: "Resúmenes, acuerdos y objeciones" },
  { id: "slack", name: "Slack", realWorld: "Slack", path: "slack", description: "Avisos de Operaciones (muestras, despachos)" },
  { id: "reishi", name: "Reishi", realWorld: "Pagos y facturación", path: "reishi", description: "Estado de cuenta; el detalle solo para Finanzas" },
];

// Always readable: rules, catalog, skills and the team's memory (cartera, corrections, state).
export const ALWAYS_ON = ["CLAUDE.md", "catalogo.md", "organizacion", "memoria", ".claude"];

/** Folders nobody reads through Mycelium: chats Laura did not authorize. */
export const UNAUTHORIZED_DIR = "whatsapp/no-autorizados";
/** Folder only people with the Finanzas area can read. */
export const FINANCE_DIR = "reishi/detalle";

export const DENY_CHAT = "Chat no autorizado: hay conversación que no puedo leer.";
export const DENY_FINANCE = "Detalle visible solo para Finanzas.";

export function sourceForPath(rel: string): SourceDef | undefined {
  const p = rel.replace(/\\/g, "/");
  return SOURCES.find((s) => p === s.path || p.startsWith(s.path + "/"));
}

const under = (p: string, dir: string) => p === dir || p.startsWith(dir + "/");

/** Why a brain-relative path is off limits for this person, or null. Folder-level only (the frontmatter check lives on the server). */
export function restriction(rel: string, finanzas: boolean): string | null {
  const p = rel.replace(/\\/g, "/");
  if (under(p, UNAUTHORIZED_DIR)) return DENY_CHAT;
  if (!finanzas && under(p, FINANCE_DIR)) return DENY_FINANCE;
  return null;
}

/** True when a search rooted at `rel` would walk into a restricted folder. */
export function coversRestricted(rel: string, finanzas: boolean): boolean {
  const p = rel.replace(/\\/g, "/").replace(/\/$/, "");
  const dirs = finanzas ? [UNAUTHORIZED_DIR] : [UNAUTHORIZED_DIR, FINANCE_DIR];
  return dirs.some((d) => p === "" || p === "." || d.startsWith(p + "/"));
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** "24 nov" from an ISO date. */
export function shortDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]}` : iso;
}

/** Source chip label, "WhatsApp de Laura · 24 nov", from a brain-relative path. */
export function chipLabel(rel: string): string {
  const p = rel.replace(/\\/g, "/");
  const src = sourceForPath(p);
  const date = p.split("/").pop()?.match(/^(\d{4}-\d{2}-\d{2})/)?.[1];
  if (p.startsWith("memoria/cartera/")) return "Mi cartera";
  if (!src) return p.split("/").pop()?.replace(/\.md$/, "") ?? p;
  if (src.id === "llamadas") return date ? `Llamada · ${shortDate(date)}` : "Llamada";
  return date ? `${src.name} · ${shortDate(date)}` : src.name;
}
