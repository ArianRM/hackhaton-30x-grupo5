import fs from "node:fs/promises";
import path from "node:path";
import { SOURCES, sourceForPath, type SourceId } from "./sources";

export const BRAIN_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.BRAIN_DIR ?? path.join(process.cwd(), "..", "brain"),
);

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
export const empresaOf = (fm: Frontmatter) => str(fm.empresa).replace(/^\[\[(?:.*\/)?(.+?)\]\]$/, "$1");
export const daysBetween = (a: string, b: string) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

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

export type MapRow = { file: string; source: string; sourceId: SourceId; entity: string; key: string };
export type Pending = { text: string; who: string; due?: string; overdue: boolean; file: string; empresa: string };
export type Gap = { text: string; file?: string };
export type CalendarEvent = { date: string; time: string; empresa: string; title: string; attendees: string };

export type BrainMap = {
  today: string;
  sources: { id: SourceId; name: string; realWorld: string; description: string; documents: number; connected: boolean }[];
  counts: { clientes: number; oportunidadesAbiertas: number; contactos: number; reuniones: number; propuestas: number; correos: number; documentos: number; pendientesAbiertos: number };
  rows: MapRow[];
  pending: Pending[];
  gaps: Gap[];
  nextEvent?: CalendarEvent;
  events: CalendarEvent[];
};

export async function buildMap(connected: SourceId[], today = new Date().toISOString().slice(0, 10)): Promise<BrainMap> {
  const isOn = (id: SourceId) => connected.includes(id);
  const files = (await walk(BRAIN_DIR)).filter((f) => !relToBrain(f).startsWith(".claude/"));

  const rows: MapRow[] = [];
  const pending: Pending[] = [];
  const gaps: Gap[] = [];
  const events: CalendarEvent[] = [];
  const docsPerSource = new Map<SourceId, number>();
  const empresas: { name: string; fm: Frontmatter; file: string }[] = [];
  const touches = new Map<string, Set<string>>(); // empresa -> kinds seen (reunion, propuesta, correo)
  const contactos = new Set<string>();
  let reuniones = 0, propuestas = 0, correos = 0;

  for (const abs of files) {
    const rel = relToBrain(abs);
    const src = sourceForPath(rel);
    if (!src) continue;
    docsPerSource.set(src.id, (docsPerSource.get(src.id) ?? 0) + 1);
    if (!isOn(src.id)) continue;

    const { data: fm, body } = parseFrontmatter(await fs.readFile(abs, "utf8"));
    const tipo = str(fm.tipo);
    const empresa = empresaOf(fm);
    if (empresa) {
      if (!touches.has(empresa)) touches.set(empresa, new Set());
      touches.get(empresa)!.add(tipo);
    }

    if (tipo === "empresa") {
      const name = path.basename(rel, ".md");
      empresas.push({ name, fm, file: rel });
      const contacto = str(fm.contacto_principal);
      if (contacto) contactos.add(contacto);
      for (const m of body.matchAll(/^- \*\*(.+?)\*\* — /gm)) contactos.add(m[1]);
      rows.push({ file: rel, source: src.name, sourceId: src.id, entity: `Cliente · ${name}`, key: `${str(fm.estado)} · próximo paso: ${str(fm.proximo_paso) || "no consta"}` });
    } else if (tipo === "reunion") {
      reuniones++;
      const open = [...body.matchAll(/^- \[ \] (.+)$/gm)].map((m) => m[1]);
      rows.push({ file: rel, source: src.name, sourceId: src.id, entity: `Reunión · ${empresa}`, key: `${str(fm.fecha)} · ${open.length} pendientes abiertos` });
      for (const t of open) {
        const who = t.split(":")[0].trim();
        const due = t.match(/(\d{4}-\d{2}-\d{2})/)?.[1];
        pending.push({ text: t, who, due, overdue: !!due && due < today, file: rel, empresa });
      }
    } else if (tipo === "propuesta") {
      propuestas++;
      rows.push({ file: rel, source: src.name, sourceId: src.id, entity: `Propuesta · ${empresa}`, key: `v${str(fm.version)} · ${Number(str(fm.monto)).toLocaleString("es")} USD · ${str(fm.estado)}` });
    } else if (tipo === "correo") {
      correos++;
      rows.push({ file: rel, source: src.name, sourceId: src.id, entity: `Correo · ${empresa}`, key: `${str(fm.fecha)} · ${str(fm.asunto)}` });
    } else if (tipo === "calendario") {
      for (const m of body.matchAll(/^- (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) \| (.+?) \| (.+?) \| (.+)$/gm)) {
        events.push({ date: m[1], time: m[2], empresa: m[3].trim(), title: m[4].trim(), attendees: m[5].trim() });
      }
      rows.push({ file: rel, source: src.name, sourceId: src.id, entity: "Calendario", key: `${events.length} reuniones agendadas` });
    }
  }

  // Gaps: what a seller would expect to find but isn't there.
  for (const e of empresas) {
    const seen = touches.get(e.name) ?? new Set();
    const estado = str(e.fm.estado);
    if (isOn("propuestas") && estado !== "perdido" && !seen.has("propuesta")) {
      gaps.push({ text: `No encuentro propuestas de ${e.name} (${estado}).`, file: e.file });
    }
    if (isOn("reuniones") && !seen.has("reunion")) {
      gaps.push({ text: `${e.name} no tiene notas de reunión registradas.`, file: e.file });
    }
    const ultimo = str(e.fm.ultimo_contacto);
    if (ultimo && estado !== "perdido") {
      const d = daysBetween(ultimo, today);
      if (d > 60) gaps.push({ text: `${e.name} lleva ${d} días sin contacto.`, file: e.file });
    }
  }
  for (const p of pending.filter((p) => p.overdue)) {
    gaps.push({ text: `Pendiente vencido con ${p.empresa}: ${p.text}`, file: p.file });
  }
  for (const s of SOURCES) if (!isOn(s.id)) gaps.push({ text: `La fuente "${s.name}" no está conectada: sus datos no se usan.` });

  events.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const nextEvent = events.find((e) => e.date >= today);

  return {
    today,
    sources: SOURCES.map((s) => ({ id: s.id, name: s.name, realWorld: s.realWorld, description: s.description, documents: docsPerSource.get(s.id) ?? 0, connected: isOn(s.id) })),
    counts: {
      clientes: empresas.length,
      oportunidadesAbiertas: empresas.filter((e) => ["prospecto", "negociacion"].includes(str(e.fm.estado))).length,
      contactos: contactos.size,
      reuniones,
      propuestas,
      correos,
      documentos: rows.length,
      pendientesAbiertos: pending.length,
    },
    rows,
    pending,
    gaps,
    nextEvent,
    events,
  };
}

/** Reads one file from brain/ for the source viewer. Returns null when outside or disconnected. */
export async function readSource(rel: string, connected: SourceId[]): Promise<{ path: string; content: string } | null> {
  if (!rel || !insideBrain(rel) || rel.includes("\0")) return null;
  const clean = relToBrain(rel);
  if (clean.startsWith(".claude/")) return null;
  const src = sourceForPath(clean);
  if (src && !connected.includes(src.id)) return null;
  try {
    return { path: clean, content: await fs.readFile(path.join(BRAIN_DIR, clean), "utf8") };
  } catch {
    return null;
  }
}

export async function appendCorrection(text: string, context: string) {
  const line = `\n- ${new Date().toISOString().slice(0, 10)} — ${text.replace(/\s+/g, " ").trim()}${context ? ` _(sobre: ${context.replace(/\s+/g, " ").slice(0, 160)})_` : ""}\n`;
  await fs.appendFile(path.join(BRAIN_DIR, "memoria", "correcciones.md"), line, "utf8");
}
