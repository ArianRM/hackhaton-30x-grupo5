// One dossier per client, built straight from the brain files (no AI): the account's status,
// history, agreements and elapsed time, so a new owner can pick it up without asking anyone.
import fs from "node:fs/promises";
import path from "node:path";
import { BRAIN_DIR, daysBetween, empresaOf, parseFrontmatter, relToBrain, str, walk } from "./brain";
import { SOURCES, sourceForPath, type SourceId } from "./sources";
import { slugify } from "./stages";

export { STAGES } from "./stages";

export type TimelineItem = { fecha: string; tipo: "reunion" | "correo" | "propuesta" | "evento"; titulo: string; detalle?: string; file?: string };
export type ClientPending = { texto: string; quien: string; due?: string; estado: "abierto" | "hecho" | "vencido"; fecha: string; file: string };

export type ClientDossier = {
  empresa: string;
  slug: string;
  file: string;
  estado: string;
  sector: string;
  interes: string[];
  descripcion: string;
  necesidades: string[];
  contactoPrincipal: string;
  contactos: { nombre: string; rol: string }[];
  valorEstimado?: number;
  proximoPaso: string;
  responsable?: string;
  responsableDesde?: string;
  responsablesAnteriores: string[];
  /** Index in STAGES of the furthest stage reached; `perdido` marks a lost deal. */
  etapa: number;
  perdido: boolean;
  inicio?: string;
  diasEnProceso?: number;
  ultimoContacto?: string;
  diasSinContacto?: number;
  diasConResponsable?: number;
  proximoEvento?: { fecha: string; hora: string; titulo: string; asistentes: string };
  timeline: TimelineItem[];
  acuerdos: { texto: string; fecha: string; file: string }[];
  pendientes: ClientPending[];
  objeciones: { texto: string; fecha: string; file: string }[];
  propuestas: { version: string; fecha: string; monto?: number; estado: string; motivo?: string; file: string }[];
  brechas: { texto: string; file?: string }[];
};

export { slugify };

function section(body: string, title: string): string[] {
  const m = body.match(new RegExp(`^## ${title}\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m"));
  if (!m) return [];
  return m[1].split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim());
}

const num = (v: string) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

export async function buildClients(connected: SourceId[], today = new Date().toISOString().slice(0, 10)): Promise<ClientDossier[]> {
  const isOn = (id: SourceId) => connected.includes(id);
  const files = (await walk(BRAIN_DIR)).filter((f) => !relToBrain(f).startsWith(".claude/"));
  const docs: { rel: string; src: SourceId; fm: ReturnType<typeof parseFrontmatter>["data"]; body: string }[] = [];
  for (const abs of files) {
    const rel = relToBrain(abs);
    const src = sourceForPath(rel);
    if (!src || !isOn(src.id)) continue;
    const { data, body } = parseFrontmatter(await fs.readFile(abs, "utf8"));
    docs.push({ rel, src: src.id, fm: data, body });
  }

  const events: { date: string; time: string; empresa: string; title: string; attendees: string; file: string }[] = [];
  for (const d of docs.filter((d) => str(d.fm.tipo) === "calendario")) {
    for (const m of d.body.matchAll(/^- (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) \| (.+?) \| (.+?) \| (.+)$/gm)) {
      events.push({ date: m[1], time: m[2], empresa: m[3].trim(), title: m[4].trim(), attendees: m[5].trim(), file: d.rel });
    }
  }

  const missing = SOURCES.filter((s) => !isOn(s.id)).map((s) => s.name);
  const out: ClientDossier[] = [];

  for (const card of docs.filter((d) => str(d.fm.tipo) === "empresa")) {
    const empresa = path.basename(card.rel, ".md");
    const fm = card.fm;
    const mine = docs.filter((d) => empresaOf(d.fm) === empresa);
    const timeline: TimelineItem[] = [];
    const acuerdos: ClientDossier["acuerdos"] = [];
    const pendientes: ClientPending[] = [];
    const objeciones: ClientDossier["objeciones"] = [];
    const propuestas: ClientDossier["propuestas"] = [];

    for (const d of mine) {
      const tipo = str(d.fm.tipo);
      const fecha = str(d.fm.fecha);
      const titulo = d.body.match(/^# (.+)$/m)?.[1].replace(/\s*\(ejemplo\)\s*$/, "").trim() ?? tipo;
      if (tipo === "reunion") {
        const resumen = d.body.match(/^## Resumen\s*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m)?.[1].trim();
        timeline.push({ fecha, tipo: "reunion", titulo, detalle: resumen || `Asistentes: ${str(d.fm.asistentes)}`, file: d.rel });
        for (const a of section(d.body, "Acuerdos")) acuerdos.push({ texto: a, fecha, file: d.rel });
        for (const o of section(d.body, "Objeciones")) objeciones.push({ texto: o, fecha, file: d.rel });
        for (const m of d.body.matchAll(/^- \[( |x)\] (.+)$/gim)) {
          const texto = m[2].trim();
          const due = texto.match(/(\d{4}-\d{2}-\d{2})/)?.[1];
          const hecho = m[1].toLowerCase() === "x";
          pendientes.push({ texto, quien: texto.split(":")[0].trim(), due, estado: hecho ? "hecho" : due && due < today ? "vencido" : "abierto", fecha, file: d.rel });
        }
      } else if (tipo === "correo") {
        const cuerpo = d.body.replace(/^# .+$/m, "").replace(/^(Hola|Saludos)[^\n]*$/gim, "").trim().split(/\n\s*\n/)[0]?.trim();
        timeline.push({ fecha, tipo: "correo", titulo: `${str(d.fm.asunto) || "Correo"} — ${str(d.fm.de).replace(/\s*<.*>$/, "")}`, detalle: cuerpo, file: d.rel });
      } else if (tipo === "propuesta") {
        const motivo = str(d.fm.motivo) || undefined;
        propuestas.push({ version: str(d.fm.version), fecha, monto: num(str(d.fm.monto)), estado: str(d.fm.estado), motivo, file: d.rel });
        timeline.push({ fecha, tipo: "propuesta", titulo: `Propuesta v${str(d.fm.version)} · ${str(d.fm.estado)}`, detalle: motivo, file: d.rel });
      }
    }
    const evs = events.filter((e) => e.empresa === empresa);
    for (const e of evs) timeline.push({ fecha: e.date, tipo: "evento", titulo: `${e.title} (${e.time})`, detalle: e.attendees, file: e.file });
    timeline.sort((a, b) => a.fecha.localeCompare(b.fecha));

    const pasadas = timeline.filter((t) => t.fecha <= today).map((t) => t.fecha);
    const ultimoCrm = str(fm.ultimo_contacto);
    const ultimoContacto = [...pasadas, ultimoCrm].filter(Boolean).sort().pop();
    const inicio = [...pasadas, ultimoCrm].filter(Boolean).sort()[0];
    const next = evs.filter((e) => e.date >= today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];

    const estado = str(fm.estado);
    const perdido = estado === "perdido";
    const hasProposal = propuestas.length > 0;
    const etapa = estado === "cliente" ? 3 : estado === "negociacion" ? 2 : hasProposal ? 1 : 0;

    const contactos = [...card.body.matchAll(/^- \*\*(.+?)\*\* — (.+)$/gm)].map((m) => ({ nombre: m[1], rol: m[2].trim() }));
    const descripcion = card.body.replace(/^# .+$/m, "").trim().split(/\n\s*\n/)[0]?.trim() ?? "";
    const responsableDesde = str(fm.responsable_desde) || undefined;

    const brechas: ClientDossier["brechas"] = [];
    if (!str(fm.responsable)) brechas.push({ texto: "No consta quién es el responsable de la cuenta.", file: card.rel });
    if (isOn("propuestas") && !perdido && !hasProposal) brechas.push({ texto: "No hay propuestas registradas.", file: card.rel });
    if (isOn("reuniones") && !mine.some((d) => str(d.fm.tipo) === "reunion")) brechas.push({ texto: "No hay notas de reunión registradas.", file: card.rel });
    for (const p of pendientes.filter((p) => p.estado === "vencido")) brechas.push({ texto: `Pendiente vencido: ${p.texto}`, file: p.file });
    if (ultimoCrm && ultimoContacto && ultimoContacto > ultimoCrm) {
      brechas.push({ texto: `El CRM dice último contacto ${ultimoCrm}, pero hay actividad del ${ultimoContacto}: la ficha está desactualizada.`, file: card.rel });
    }
    for (const s of missing) brechas.push({ texto: `La fuente "${s}" no está conectada: puede faltar historial.` });

    out.push({
      empresa,
      slug: slugify(empresa),
      file: card.rel,
      estado,
      sector: str(fm.sector),
      interes: Array.isArray(fm.interes) ? fm.interes : str(fm.interes) ? [str(fm.interes)] : [],
      descripcion,
      necesidades: section(card.body, "Necesidades identificadas"),
      contactoPrincipal: str(fm.contacto_principal),
      contactos,
      valorEstimado: num(str(fm.valor_estimado)),
      proximoPaso: str(fm.proximo_paso),
      responsable: str(fm.responsable) || undefined,
      responsableDesde,
      responsablesAnteriores: Array.isArray(fm.responsables_anteriores) ? fm.responsables_anteriores : str(fm.responsables_anteriores) ? [str(fm.responsables_anteriores)] : [],
      etapa,
      perdido,
      inicio,
      diasEnProceso: inicio ? daysBetween(inicio, today) : undefined,
      ultimoContacto,
      diasSinContacto: ultimoContacto ? daysBetween(ultimoContacto, today) : undefined,
      diasConResponsable: responsableDesde ? daysBetween(responsableDesde, today) : undefined,
      proximoEvento: next ? { fecha: next.date, hora: next.time, titulo: next.title, asistentes: next.attendees } : undefined,
      timeline,
      acuerdos,
      pendientes,
      objeciones,
      propuestas: propuestas.sort((a, b) => a.fecha.localeCompare(b.fecha)),
      brechas,
    });
  }

  const order = { negociacion: 0, prospecto: 1, cliente: 2, perdido: 3 } as Record<string, number>;
  return out.sort((a, b) => (order[a.estado] ?? 9) - (order[b.estado] ?? 9) || a.empresa.localeCompare(b.empresa));
}
