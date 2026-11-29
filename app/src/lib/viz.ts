// Visual blocks the agent can emit inside its Markdown as a fenced ```mycelium block holding JSON.
// The chat renders them as components; copy/export/email turn them back into plain Markdown.

import { isResourceDownload } from "./resource-formats";

export type Estado = "ok" | "warn" | "danger" | "neutral";
export type EstadoPaso = "hecho" | "abierto" | "vencido" | "cambiado" | "futuro";

export type VizBlock =
  | { type: "aprobacion-pitch" }
  | { type: "resumen"; titulo: string; subtitulo?: string; kpis: { label: string; valor: string; estado?: Estado; fuente?: string; cita?: string }[] }
  | { type: "flujo"; titulo?: string; pasos: { texto: string; estado: EstadoPaso; quien?: string; fecha?: string; fuente?: string; cita?: string }[] }
  | { type: "linea-tiempo"; titulo?: string; items: { fecha: string; tipo?: string; texto: string; fuente?: string; cita?: string }[] }
  | { type: "pendientes"; titulo?: string; items: { quien: string; que: string; fecha?: string; estado: EstadoPaso; fuente?: string; cita?: string }[] }
  | { type: "personas"; titulo?: string; items: { nombre: string; rol: string; postura?: "a-favor" | "neutral" | "en-contra" | "no-consta"; leImporta?: string; fuente?: string; cita?: string }[] }
  | { type: "barras"; titulo: string; unidad?: string; items: { label: string; valor: number; fuente?: string; cita?: string }[] }
  | { type: "oportunidades"; titulo?: string; items: { empresa: string; tipo: string; prioridad?: "alta" | "media" | "baja"; motivo: string; solucion?: string; contacto?: string; porQueHoy?: string; fuente?: string; cita?: string }[] }
  | { type: "alertas"; titulo?: string; items: { texto: string; nivel?: "warn" | "danger"; fuente?: string; cita?: string }[] }
  | { type: "correo"; titulo?: string; asunto: string; cuerpo: string }
  // Blocks from the case boards (Rescatar / Retomar / Preparar).
  | { type: "seccion"; n?: number; titulo: string }
  | { type: "tarjetas"; titulo?: string; items: Tarjeta[] }
  | { type: "acuerdos"; titulo?: string; cliente: string; items: Acuerdo[] }
  | { type: "brecha"; titulo?: string; encontre: Fuente[]; falta: string; recomiendo: string }
  | { type: "candado"; titulo?: string; valor: string; detalle?: string; fuente?: string }
  | { type: "areas"; titulo?: string; items: { area: string; texto: string; quien?: string; fuente?: string; cita?: string; candado?: string }[] }
  | { type: "borrador"; cliente: string; para: string; canal: string; texto: string; efecto?: "reactivar" | "reasignar" | "ninguno"; pendiente?: string; due?: string; contexto?: string; adjuntos?:string[]; completaPendiente?:boolean }
  | { type: "confirmar"; cliente: string; pregunta?: string };

export type Fuente = { texto: string; fuente?: string; cita?: string };
export type Tarjeta = {
  cliente: string;
  prioridad?: number;
  quePidio: string;
  porQueSeParo: string;
  ultimoContacto: string;
  porQueHoy?: string;
  aQuien?: string; // empty: "No encontré a quién escribir"
  fuente?: string;
  cita?: string;
};
export type Acuerdo = { que: string; acordo: string; fecha?: string; estado: "vigente" | "cumplido" | "vencido"; due?: string; fuente?: string; cita?: string };

export const VIZ_LANG = "mycelium";
const BLOCK_RE = /```mycelium\s*\n([\s\S]*?)```/g;

export function parseViz(raw: string): VizBlock | null {
  try {
    const v = JSON.parse(raw) as VizBlock;
    return v && typeof v === "object" && "type" in v ? v : null;
  } catch {
    return null;
  }
}

/** Source paths and resource links cited in text or visual blocks. */
export function citedPaths(md: string): string[] {
  const inText = [...md.matchAll(/`([^`\n]+\.md)`/g)].map((m) => m[1]);
  const inLinks = [...md.matchAll(/\]\((\/api\/recursos\/[^)\s]+)\)/g)].map((m) => m[1]).filter(isResourceDownload);
  const inBlocks = [...md.matchAll(/"fuente"\s*:\s*"([^"\n]+)"/g)]
    .map((m) => m[1]).filter((source) => source.endsWith(".md") || isResourceDownload(source));
  return [...new Set([...inText, ...inLinks, ...inBlocks])];
}

const ESTADO_TXT: Record<string, string> = {
  hecho: "Hecho", abierto: "Abierto", vencido: "Vencido", cambiado: "Cambiado", futuro: "Próximo",
  ok: "OK", warn: "Atención", danger: "Crítico", neutral: "",
};
const sourceMarkdown = (f: string) => isResourceDownload(f) ? `[Recurso](${f})` : `\`${f}\``;
const src = (f?: string) => (f ? ` (${sourceMarkdown(f)})` : "");

function blockToMarkdown(b: VizBlock): string {
  const h = (t?: string) => (t ? `### ${t}\n` : "");
  switch (b.type) {
    case "resumen":
      return `### ${b.titulo}\n${b.subtitulo ? b.subtitulo + "\n" : ""}` + b.kpis.map((k) => `- **${k.label}:** ${k.valor}${src(k.fuente)}`).join("\n");
    case "flujo":
      return h(b.titulo) + b.pasos.map((p, i) => `${i + 1}. [${ESTADO_TXT[p.estado] ?? p.estado}] ${p.texto}${p.quien ? ` — ${p.quien}` : ""}${p.fecha ? ` · ${p.fecha}` : ""}${src(p.fuente)}`).join("\n");
    case "linea-tiempo":
      return h(b.titulo) + b.items.map((i) => `- ${i.fecha}${i.tipo ? ` · ${i.tipo}` : ""} — ${i.texto}${src(i.fuente)}`).join("\n");
    case "pendientes":
      return h(b.titulo) + "| Quién | Qué | Fecha | Estado | Fuente |\n|---|---|---|---|---|\n" +
        b.items.map((i) => `| ${i.quien} | ${i.que} | ${i.fecha ?? "no consta"} | ${ESTADO_TXT[i.estado] ?? i.estado} | ${i.fuente ? sourceMarkdown(i.fuente) : ""} |`).join("\n");
    case "personas":
      return h(b.titulo) + b.items.map((p) => `- **${p.nombre}** — ${p.rol}${p.postura ? ` (${p.postura})` : ""}${p.leImporta ? `. Le importa: ${p.leImporta}` : ""}${src(p.fuente)}`).join("\n");
    case "barras":
      return `### ${b.titulo}\n` + b.items.map((i) => `- ${i.label}: ${i.valor}${b.unidad ? " " + b.unidad : ""}${src(i.fuente)}`).join("\n");
    case "oportunidades":
      return h(b.titulo) + b.items.map((o, n) =>
        `${n + 1}. **${o.empresa}** — ${o.tipo}${o.prioridad ? ` (prioridad ${o.prioridad})` : ""}\n   - Motivo: ${o.motivo}${src(o.fuente)}` +
        (o.solucion ? `\n   - Solución: ${o.solucion}` : "") + (o.contacto ? `\n   - Contacto: ${o.contacto}` : "") + (o.porQueHoy ? `\n   - Por qué hoy: ${o.porQueHoy}` : "")).join("\n");
    case "alertas":
      return h(b.titulo ?? "Alertas") + b.items.map((a) => `- ${a.texto}${src(a.fuente)}`).join("\n");
    case "correo":
      return h(b.titulo ?? "Borrador de correo") + `**Asunto:** ${b.asunto}\n\n${b.cuerpo}`;
    case "seccion":
      return `### ${b.n ? b.n + ". " : ""}${b.titulo}`;
    case "tarjetas":
      return h(b.titulo) + b.items.map((t, n) =>
        `${n + 1}. **${t.cliente}**\n   - Qué pidió: ${t.quePidio}${src(t.fuente)}\n   - Por qué se paró: ${t.porQueSeParo}\n   - Último contacto: ${t.ultimoContacto}` +
        (t.porQueHoy ? `\n   - Por qué hoy: ${t.porQueHoy}` : "") + `\n   - A quién escribir: ${t.aQuien || "No encontré a quién escribir"}`).join("\n");
    case "acuerdos":
      return h(b.titulo ?? `Acuerdos con ${b.cliente}`) + b.items.map((a) =>
        `- [${a.estado === "cumplido" ? "x" : " "}] ${a.que} · Acordó ${a.acordo}${a.fecha ? ` · ${a.fecha}` : ""} · ${a.estado === "vigente" && !a.due ? "Vigente, sin fecha acordada" : a.estado}${src(a.fuente)}`).join("\n");
    case "brecha":
      return h(b.titulo ?? "Brecha") + `**Encontré:**\n${b.encontre.map((e) => `- ${e.texto}${src(e.fuente)}`).join("\n")}\n\n**Falta:** ${b.falta}\n\n**Recomiendo:** ${b.recomiendo}`;
    case "candado":
      return h(b.titulo) + `${b.valor}${b.detalle ? ` — ${b.detalle}` : ""}${src(b.fuente)}`;
    case "areas":
      return h(b.titulo) + b.items.map((a) => `- **${a.area}:** ${a.texto}${a.quien ? ` (${a.quien})` : ""}${a.candado ? ` — ${a.candado}` : ""}${src(a.fuente)}`).join("\n");
    case "borrador":
      return `### Borrador para ${b.para} (${b.canal})\n${b.texto}`+(b.adjuntos?.length?"\n\nReferencias adjuntas: "+b.adjuntos.map(sourceMarkdown).join(", "):"");
    case "aprobacion-pitch":
      return "### Solicitud de descuento · Demo\nCasa Verde: $16.500/kg por 120 kg al mes (5,71%). Requiere autorización de Martín (Finanzas). Consulta el estado en la plataforma; esta copia no certifica su aprobación.\n";
    case "confirmar":
      return "";
  }
}

/** Replaces visual blocks with readable Markdown, for copy, export and email. */
export function vizToMarkdown(md: string): string {
  return md.replace(BLOCK_RE, (whole, raw: string) => {
    const b = parseViz(raw);
    return b ? blockToMarkdown(b) : whole;
  });
}
