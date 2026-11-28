import fs from "node:fs/promises";
import path from "node:path";
import { BRAIN_DIR, todayIso, WRITABLE_BRAIN_DIR } from "./paths";
import { chipLabel, restriction, SOURCES, sourceForPath, DENY_CHAT, type SourceDef, type SourceId } from "./sources";
import { reassignmentFor, readEstado, type Estado } from "./estado";

export { BRAIN_DIR, todayIso };

/** Who is looking: which sources are connected and whether they work in Finanzas. */
export type Access = { connected: SourceId[]; finanzas: boolean };

/** True when `p` (absolute or relative to brain/) stays inside brain/. */
export function insideBrain(p: string): boolean {
  const rel = path.relative(BRAIN_DIR, path.resolve(BRAIN_DIR, p));
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

export function relToBrain(p: string): string {
  return path.relative(BRAIN_DIR, path.resolve(BRAIN_DIR, p)).replace(/\\/g, "/");
}

export type Frontmatter = Record<string, string | string[]>;

// Minimal frontmatter reader: flat `key: value` and `key: [a, b]` (all this data uses).
export function parseFrontmatter(text: string): { data: Frontmatter; body: string } {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return { data: {}, body: text };
  const data: Frontmatter = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([\w-]+):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if (v.startsWith("[") && v.endsWith("]")) {
      data[kv[1]] = v.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
    } else {
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      data[kv[1]] = v;
    }
  }
  return { data, body: m[2] };
}

export const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v.join(", ") : v ?? "");
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
const isoDate = (s: string) => s.match(/(\d{4}-\d{2}-\d{2})/)?.[1];

export async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  let entries: import("node:fs").Dirent[] = [];
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else if (e.name.endsWith(".md")) out.push(full);
  }
  return out;
}

/** One document of brain/, already checked against the viewer's access. */
export type Doc = {
  file: string; // relative to brain/
  src?: SourceDef; // undefined for memoria/ and other always-on files
  fm: Frontmatter;
  body: string;
  tipo: string;
  cliente: string;
  fecha?: string;
  chip: string; // "WhatsApp de Laura · 24 nov"
};

/** A document the viewer may not read. Only its existence (and client) is shown, never its content. */
export type Blocked = { file: string; cliente: string; reason: string; source: string };

/** Why this file may not be read by this viewer, or null. Checks folder rules and `autorizado: false`. */
export function denial(rel: string, fm: Frontmatter | undefined, access: Access): string | null {
  const src = sourceForPath(rel);
  if (src && !access.connected.includes(src.id)) return `La fuente "${src.name}" no está conectada.`;
  const r = restriction(rel, access.finanzas);
  if (r) return r;
  if (fm && str(fm.autorizado) === "false") return DENY_CHAT;
  return null;
}

export async function loadDocs(access: Access): Promise<{ docs: Doc[]; blocked: Blocked[]; perSource: Map<SourceId, number> }> {
  const files = (await walk(BRAIN_DIR)).filter((f) => !relToBrain(f).startsWith(".claude/"));
  const docs: Doc[] = [];
  const blocked: Blocked[] = [];
  const perSource = new Map<SourceId, number>();
  for (const abs of files) {
    const file = relToBrain(abs);
    const src = sourceForPath(file);
    if (src) perSource.set(src.id, (perSource.get(src.id) ?? 0) + 1);
    if (src && !access.connected.includes(src.id)) continue;
    const { data: fm, body } = parseFrontmatter(await fs.readFile(abs, "utf8"));
    const cliente = str(fm.cliente) || (str(fm.tipo) === "cliente" ? path.basename(file, ".md") : "");
    const reason = denial(file, fm, access);
    if (reason) {
      blocked.push({ file, cliente, reason, source: src?.name ?? "" });
      continue;
    }
    docs.push({ file, src, fm, body, tipo: str(fm.tipo), cliente, fecha: isoDate(str(fm.fecha)) ?? isoDate(path.basename(file)), chip: chipLabel(file) });
  }
  return { docs, blocked, perSource };
}

export type Commitment = {
  texto: string; // without the owner prefix
  linea: string; // original line, used to match reassignments
  quien: string;
  due?: string;
  estado: "hecho" | "vencido" | "abierto";
  file: string;
  cliente: string;
  acordo: string; // who made the agreement (persona of the source)
  fecha?: string; // when it was agreed
  chip: string;
  reasignado?: { de: string; fecha: string; por: string };
};

/** Every `- [ ] Quien: texto` / `- [x]` line in an "Acuerdos" section, with reassignments applied. */
export function commitments(docs: Doc[], estado: Estado, today: string): Commitment[] {
  const out: Commitment[] = [];
  for (const d of docs) {
    const section = d.body.match(/(?:^|\n)## Acuerdos[^\n]*\n([\s\S]*?)(?=\n## |$)/)?.[1] ?? "";
    for (const m of section.matchAll(/^- \[( |x)\] (.+)$/gm)) {
      const linea = m[2].trim();
      const done = m[1] === "x";
      const [owner, ...rest] = linea.split(":");
      let quien = rest.length ? owner.trim() : str(d.fm.persona);
      const texto = (rest.length ? rest.join(":") : linea).trim();
      let due = done ? undefined : texto.match(/antes del (\d{4}-\d{2}-\d{2})/)?.[1];
      let reasignado: Commitment["reasignado"];
      const r = done ? undefined : reassignmentFor(estado, d.cliente, linea);
      if (r) {
        reasignado = { de: quien, fecha: r.fecha, por: r.por };
        quien = r.quien;
        due = r.due;
      }
      const estadoC = done ? "hecho" : due && due < today ? "vencido" : "abierto";
      out.push({ texto, linea, quien, due, estado: estadoC, file: d.file, cliente: d.cliente, acordo: str(d.fm.persona) || quien, fecha: d.fecha, chip: d.chip, reasignado });
    }
  }
  return out;
}

export type MapRow = { file: string; source: string; sourceId: SourceId | "memoria"; entity: string; key: string; blocked?: string };
export type Pending = { text: string; who: string; due?: string; overdue: boolean; file: string; empresa: string };
export type Gap = { text: string; file?: string; kind: "brecha" | "falta" | "candado" };
export type CalendarEvent = { date: string; time: string; empresa: string; title: string; attendees: string };

export type BrainMap = {
  today: string;
  sources: { id: SourceId; name: string; realWorld: string; description: string; documents: number; connected: boolean }[];
  counts: { clientes: number; oportunidadesAbiertas: number; contactos: number; documentos: number; pendientesAbiertos: number; bloqueados: number };
  rows: MapRow[];
  pending: Pending[];
  gaps: Gap[];
  nextEvent?: CalendarEvent;
  events: CalendarEvent[];
};

const TIPO_LABEL: Record<string, string> = {
  chat: "Chat", audio: "Audio", correo: "Correo", cotizacion: "Cotización", "lista-precios": "Lista de precios",
  mensaje: "Mensaje", llamada: "Llamada", "estado-cuenta": "Estado de cuenta", pagos: "Pagos", cliente: "Cliente",
  calendario: "Calendar", catalogo: "Catálogo",
};

export function parseEvents(docs: Doc[]): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const d of docs.filter((d) => d.tipo === "calendario")) {
    for (const m of d.body.matchAll(/^- (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) \| (.+?) \| (.+?) \| (.+)$/gm)) {
      events.push({ date: m[1], time: m[2], empresa: m[3].trim(), title: m[4].trim(), attendees: m[5].trim() });
    }
  }
  return events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

export async function buildMap(access: Access, today = todayIso()): Promise<BrainMap> {
  const isOn = (id: SourceId) => access.connected.includes(id);
  const [{ docs, blocked, perSource }, estado] = await Promise.all([loadDocs(access), readEstado()]);
  const events = parseEvents(docs);
  const cartera = docs.filter((d) => d.tipo === "cliente");
  const contactos = new Set<string>();
  const rows: MapRow[] = [];

  for (const d of docs) {
    if (d.tipo === "catalogo") continue;
    const label = TIPO_LABEL[d.tipo] ?? d.tipo;
    let key = d.fecha ?? "";
    if (d.tipo === "cliente") {
      const c = str(d.fm.contacto_principal);
      if (c && c !== "no consta") contactos.add(c.replace(/\s*\(.*\)$/, ""));
      for (const m of d.body.matchAll(/^- \*\*(.+?)\*\* — /gm)) contactos.add(m[1]);
      key = `${str(d.fm.etapa)} · próximo paso: ${str(d.fm.proximo_paso) || "no consta"}`;
    } else if (d.tipo === "calendario") key = `${events.length} reuniones agendadas`;
    else if (d.tipo === "correo") key = `${d.fecha} · ${str(d.fm.asunto)}`;
    else if (d.tipo === "cotizacion") key = `${d.fecha} · ${str(d.fm.estado)}`;
    else if (d.tipo === "audio") key = `${d.fecha} · transcripción`;
    else if (d.tipo === "organizacion") key = `actualizado ${str(d.fm.actualizado)}`;
    rows.push({
      file: d.file,
      source: d.src?.name ?? (d.tipo === "organizacion" ? "Organización" : "Mi cartera"),
      sourceId: d.src?.id ?? "memoria",
      entity: d.tipo === "organizacion" ? str(d.fm.titulo) || label : d.cliente ? `${label} · ${d.cliente}` : label,
      key,
    });
  }
  for (const b of blocked) {
    rows.push({ file: b.file, source: b.source, sourceId: sourceForPath(b.file)?.id ?? "memoria", entity: `Bloqueado${b.cliente ? ` · ${b.cliente}` : ""}`, key: b.reason, blocked: b.reason });
  }

  const all = commitments(docs, estado, today);
  const open = all.filter((c) => c.estado !== "hecho");
  const pending: Pending[] = open.map((c) => ({ text: c.reasignado ? `${c.quien}: ${c.texto} (traspasado de ${c.reasignado.de}, nueva fecha ${c.due ?? "no consta"})` : `${c.quien}: ${c.texto}`, who: c.quien, due: c.due, overdue: c.estado === "vencido", file: c.file, empresa: c.cliente }));

  // Gaps: data that lives only in an audio or chat, missing data, and what this viewer can't see.
  const gaps: Gap[] = [];
  for (const d of docs.filter((d) => d.tipo === "audio")) {
    gaps.push({ kind: "brecha", text: `${d.cliente}: hay un dato que solo está en un audio de ${str(d.fm.persona) || "alguien"} (${d.chip}), sin respaldo escrito.`, file: d.file });
  }
  for (const c of cartera) {
    if (str(c.fm.contacto_principal) === "no consta" && !/^- \*\*/m.test(c.body)) gaps.push({ kind: "falta", text: `${c.cliente}: no hay nombre de contacto.`, file: c.file });
  }
  for (const c of open.filter((c) => c.estado === "vencido")) gaps.push({ kind: "brecha", text: `Pendiente vencido con ${c.cliente}: ${c.quien}: ${c.texto}`, file: c.file });
  for (const b of blocked) gaps.push({ kind: "candado", text: `${b.cliente ? b.cliente + ": " : ""}${b.reason}` });
  for (const s of SOURCES) if (!isOn(s.id)) gaps.push({ kind: "falta", text: `La fuente "${s.name}" no está conectada: sus datos no se usan.` });

  return {
    today,
    sources: SOURCES.map((s) => ({ id: s.id, name: s.name, realWorld: s.realWorld, description: s.description, documents: perSource.get(s.id) ?? 0, connected: isOn(s.id) })),
    counts: {
      clientes: cartera.length,
      oportunidadesAbiertas: cartera.filter((c) => ["negociacion", "cotizado"].includes(str(c.fm.etapa)) && !estado.reactivados[c.cliente]).length + Object.keys(estado.reactivados).length,
      contactos: contactos.size,
      documentos: rows.filter((r) => !r.blocked).length,
      pendientesAbiertos: pending.length,
      bloqueados: blocked.length,
    },
    rows,
    pending,
    gaps,
    nextEvent: events.find((e) => e.date >= today),
    events,
  };
}

/** Reads one file from brain/ for the source viewer. Returns an error reason when the viewer may not read it. */
export async function readSource(rel: string, access: Access): Promise<{ path: string; content: string; chip: string } | { error: string }> {
  if (!rel || !insideBrain(rel) || rel.includes("\0")) return { error: "Fuente no disponible." };
  const clean = relToBrain(rel);
  if (clean.startsWith(".claude/")) return { error: "Fuente no disponible." };
  const folderReason = denial(clean, undefined, access);
  if (folderReason) return { error: folderReason };
  try {
    const content = await fs.readFile(path.join(BRAIN_DIR, clean), "utf8");
    const reason = denial(clean, parseFrontmatter(content).data, access);
    return reason ? { error: reason } : { path: clean, content, chip: chipLabel(clean) };
  } catch {
    return { error: "Fuente no disponible." };
  }
}

export async function appendCorrection(text: string, context: string) {
  const line = `\n- ${todayIso()} — ${text.replace(/\s+/g, " ").trim()}${context ? ` _(sobre: ${context.replace(/\s+/g, " ").slice(0, 160)})_` : ""}\n`;
  const file = path.join(WRITABLE_BRAIN_DIR, "memoria", "correcciones.md");
  if (WRITABLE_BRAIN_DIR !== BRAIN_DIR) {
    // Vercel: start the writable copy from the corrections already in the repo.
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.copyFile(path.join(BRAIN_DIR, "memoria", "correcciones.md"), file, fs.constants.COPYFILE_EXCL).catch(() => {});
  }
  await fs.appendFile(file, line, "utf8");
}
