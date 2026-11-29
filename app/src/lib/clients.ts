import { PREDECESSOR } from "./pitch-config";
// One dossier per client, built straight from the brain files (no AI): stage, last progress,
// next step, agreements and whether it still depends on Laura, so whoever takes over the
// account can pick it up without asking anyone. Shared state (memoria/estado.json) is applied
// on top: reactivated opportunities, reassigned commitments and approved messages.
import { commitments, daysBetween, loadDocs, parseEvents, str, todayIso, type Access, type Blocked, type Commitment, type Doc } from "./brain";
import { readEstado, sameClient, type Enviado } from "./estado";
import { SOURCES, chipLabel, shortDate } from "./sources";
import { slugify } from "./stages";

export { STAGES } from "./stages";
export { slugify };

export type TimelineItem = { fecha: string; tipo: string; titulo: string; detalle?: string; file?: string; chip?: string; quien?: string };

export type ClientDossier = {
  empresa: string;
  slug: string;
  file: string;
  /** cartera stage key: cotizado | negociacion | cliente */
  etapaKey: string;
  /** Index in STAGES. */
  etapa: number;
  perdido: boolean;
  reactivada?: { fecha: string; por: string };
  segmento: string;
  interes: string[];
  descripcion: string;
  contactoPrincipal: string;
  contactos: { nombre: string; rol: string }[];
  proximoPaso: string;
  responsable?: string;
  responsableDesde?: string;
  responsablesAnteriores: string[];
  inicio?: string;
  diasEnProceso?: number;
  ultimoContacto?: string;
  diasSinContacto?: number;
  diasConResponsable?: number;
  ultimoAvance?: { texto: string; fecha: string; chip: string; file?: string; quien?: string };
  dependeDeLaura: boolean;
  dependeMotivo?: string;
  proximoEvento?: { fecha: string; hora: string; titulo: string; asistentes: string };
  timeline: TimelineItem[];
  acuerdos: Commitment[];
  objeciones: { texto: string; fecha?: string; file: string; chip: string }[];
  cotizaciones: { fecha?: string; producto: string; estado: string; file: string; chip: string }[];
  cuenta?: { estado: string; file: string; detalle: "visible" | "restringido" | "no-consta"; detalleFile?: string };
  enviados: Enviado[];
  fichaConfirmada?: { correcto: boolean; fecha: string; por: string; nota?: string };
  brechas: { texto: string; file?: string; kind: "brecha" | "falta" | "candado" }[];
  bloqueados: Blocked[];
};

const STAGE_IDX: Record<string, number> = { prospecto: 0, cotizado: 1, negociacion: 2, cliente: 3 };

const titleOf = (d: Doc) => d.body.match(/^# (.+)$/m)?.[1].replace(/\s*\(ejemplo\)\s*$/, "").replace(/\s*—\s*no autorizado$/, "").trim() ?? d.tipo;
const lastDate = (d: Doc) => str(d.fm.ultimo_mensaje).match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? d.fecha;

/** One line saying what this document adds, for "último avance" and the timeline. */
function gist(d: Doc): string {
  if (d.tipo === "chat") {
    const last = [...d.body.matchAll(/^- \*\*\d{4}-\d{2}-\d{2} · (.+?):\*\* (.+)$/gm)].pop();
    return last ? `${last[1]}: ${last[2]}` : titleOf(d);
  }
  if (d.tipo === "correo") return `${str(d.fm.de).replace(/\s*<.*>$/, "")}: ${str(d.fm.asunto)}`;
  if (d.tipo === "llamada") return d.body.match(/## Resumen\s*\n([^\n]+)/)?.[1].split(". ")[0] ?? titleOf(d);
  if (d.tipo === "audio") return `Audio de ${str(d.fm.persona) || "alguien"} (transcrito)`;
  if (d.tipo === "mensaje") return d.body.match(/^- \*\*.+?:\*\* (.+)$/m)?.[1] ?? titleOf(d);
  if (d.tipo === "cotizacion") return `Cotización de ${str(d.fm.producto) || "producto"} · ${str(d.fm.estado)}`;
  return titleOf(d);
}

function bullets(body: string, title: string): string[] {
  const m = body.match(new RegExp(`(?:^|\\n)## ${title}[^\\n]*\\n([\\s\\S]*?)(?=\\n## |$)`));
  return m ? m[1].split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith("- ")).map((l) => l.slice(2).trim()) : [];
}

function accountStates(docs: Doc[]): Map<string, { estado: string; file: string }> {
  const out = new Map<string, { estado: string; file: string }>();
  for (const d of docs.filter((d) => d.tipo === "estado-cuenta")) {
    for (const m of d.body.matchAll(/^\| (.+?) \| (.+?) \|$/gm)) {
      if (m[1] === "Cliente" || m[1].startsWith("---")) continue;
      out.set(m[1].trim(), { estado: m[2].trim(), file: d.file });
    }
  }
  return out;
}

export async function buildClients(access: Access, today = todayIso()): Promise<ClientDossier[]> {
  const [{ docs, blocked }, estado] = await Promise.all([loadDocs(access), readEstado()]);
  const events = parseEvents(docs);
  const calFile = docs.find((d) => d.tipo === "calendario")?.file;
  const allCommitments = commitments(docs, estado, today);
  const cuentas = accountStates(docs);
  const missing = SOURCES.filter((s) => !access.connected.includes(s.id)).map((s) => s.name);
  const out: ClientDossier[] = [];

  for (const card of docs.filter((d) => d.tipo === "cliente")) {
    const empresa = card.cliente;
    const fm = card.fm;
    const mine = docs.filter((d) => d !== card && d.cliente && sameClient(d.cliente, empresa));
    const acuerdos = allCommitments.filter((c) => sameClient(c.cliente, empresa));
    const enviados = estado.enviados.filter((e) => sameClient(e.cliente, empresa));
    const reactivada = Object.entries(estado.reactivados).find(([k]) => sameClient(k, empresa))?.[1];
    const fichas = estado.fichas.filter((f) => sameClient(f.cliente, empresa));
    const bloqueados = blocked.filter((b) => b.cliente && sameClient(b.cliente, empresa));

    const timeline: TimelineItem[] = [];
    for (const d of mine) {
      if (!d.fecha || d.tipo === "estado-cuenta") continue;
      const fecha = lastDate(d) ?? d.fecha;
      // A chat's chip shows the date of its last message, the one the gist quotes.
      const chip = fecha !== d.fecha && d.src ? `${d.src.name} · ${shortDate(fecha)}` : d.chip;
      timeline.push({ fecha, tipo: d.tipo, titulo: titleOf(d), detalle: gist(d), file: d.file, chip, quien: str(d.fm.persona) || undefined });
    }
    for (const e of enviados) {
      timeline.push({ fecha: e.fecha.slice(0, 10), tipo: "enviado", titulo: `${e.por} envió un mensaje a ${e.para || empresa}`, detalle: e.texto, chip: `${e.canal} · Mycelium`, quien: e.por });
    }
    for (const r of estado.reasignados.filter((r) => sameClient(r.cliente, empresa))) {
      timeline.push({ fecha: r.fecha.slice(0, 10), tipo: "traspaso", titulo: `Pendiente pasa de ${r.de} a ${r.quien}`, detalle: `${r.pendiente}${r.due ? ` · nueva fecha ${r.due}` : ""}`, quien: r.por });
    }
    if (reactivada) timeline.push({ fecha: reactivada.fecha.slice(0, 10), tipo: "reactivada", titulo: "Oportunidad reactivada", detalle: `Por ${reactivada.por}`, quien: reactivada.por });
    const evs = events.filter((e) => sameClient(e.empresa, empresa));
    for (const e of evs) timeline.push({ fecha: e.date, tipo: "evento", titulo: `${e.title} (${e.time})`, detalle: e.attendees, file: calFile, chip: calFile ? chipLabel(calFile) : "Calendar" });
    timeline.sort((a, b) => a.fecha.localeCompare(b.fecha));

    const pasadas = timeline.filter((t) => t.fecha <= today && t.tipo !== "evento");
    const ultimo = pasadas[pasadas.length - 1];
    const inicio = pasadas[0]?.fecha;
    const next = evs.find((e) => e.date >= today);

    // Does picking up this account still need Laura?
    const openLaura = acuerdos.filter((a) => a.estado !== "hecho" && a.quien === PREDECESSOR);
    const audios = mine.filter((d) => d.tipo === "audio");
    const teamActed = enviados.length > 0;
    const allFromLaura = mine.filter((d) => str(d.fm.persona)).every((d) => str(d.fm.persona) === PREDECESSOR) && mine.some((d) => str(d.fm.persona) === PREDECESSOR);
    let dependeMotivo: string | undefined;
    if (openLaura.length) dependeMotivo = `Pendiente a nombre de ${PREDECESSOR}: ${openLaura[0].texto}`;
    else if (audios.length && !teamActed) dependeMotivo = `Hay un dato que solo está en un audio de ${PREDECESSOR} (${audios[0].chip}).`;
    else if (allFromLaura && !teamActed) dependeMotivo = `Todo lo que se sabe viene de conversaciones de ${PREDECESSOR}.`;

    const contactos = [...card.body.matchAll(/^- \*\*(.+?)\*\* — (.+)$/gm)].map((m) => ({ nombre: m[1], rol: m[2].trim() }));
    const descripcion = card.body.replace(/^# .+$/m, "").trim().split(/\n\s*\n/)[0]?.trim() ?? "";
    const responsableDesde = str(fm.responsable_desde) || undefined;
    const etapaKey = str(fm.etapa);

    const cuentaBase = [...cuentas.entries()].find(([k]) => sameClient(k, empresa))?.[1];
    const detalleDoc = docs.find((d) => d.tipo === "pagos" && sameClient(d.cliente, empresa));
    const detalleBloq = bloqueados.find((b) => b.file.startsWith("reishi/"));
    const cuenta = cuentaBase
      ? { ...cuentaBase, detalle: detalleDoc ? ("visible" as const) : detalleBloq ? ("restringido" as const) : ("no-consta" as const), detalleFile: detalleDoc?.file }
      : undefined;

    const brechas: ClientDossier["brechas"] = [];
    for (const d of audios) brechas.push({ kind: "brecha", texto: `Hay un dato que solo está en un audio de ${str(d.fm.persona) || "alguien"} (${d.chip}), sin propuesta escrita.`, file: d.file });
    if (str(fm.contacto_principal) === "no consta" && !contactos.length) brechas.push({ kind: "falta", texto: "No hay nombre de contacto: no sé a quién escribir.", file: card.file });
    for (const a of acuerdos.filter((a) => a.estado === "vencido")) brechas.push({ kind: "brecha", texto: `Pendiente vencido: ${a.quien}: ${a.texto}`, file: a.file });
    for (const b of bloqueados) brechas.push({ kind: "candado", texto: b.file.startsWith("reishi/") ? "Detalle de pagos visible solo para Finanzas." : "Hay conversación que no puedo leer (chat no autorizado)." });
    for (const s of missing) brechas.push({ kind: "falta", texto: `La fuente "${s}" no está conectada: puede faltar historial.` });

    const lastFicha = fichas[fichas.length - 1];
    out.push({
      empresa,
      slug: slugify(empresa),
      file: card.file,
      etapaKey,
      etapa: STAGE_IDX[etapaKey] ?? 0,
      perdido: etapaKey === "perdido",
      reactivada,
      segmento: str(fm.segmento),
      interes: Array.isArray(fm.interes) ? fm.interes : str(fm.interes) ? [str(fm.interes)] : [],
      descripcion,
      contactoPrincipal: str(fm.contacto_principal),
      contactos,
      proximoPaso: reactivada && str(fm.proximo_paso) === "no consta" ? "Esperar respuesta al mensaje de reactivación" : str(fm.proximo_paso),
      responsable: str(fm.responsable) || undefined,
      responsableDesde,
      responsablesAnteriores: Array.isArray(fm.responsables_anteriores) ? fm.responsables_anteriores : str(fm.responsables_anteriores) ? [str(fm.responsables_anteriores)] : [],
      inicio,
      diasEnProceso: inicio ? daysBetween(inicio, today) : undefined,
      ultimoContacto: ultimo?.fecha,
      diasSinContacto: ultimo ? daysBetween(ultimo.fecha, today) : undefined,
      diasConResponsable: responsableDesde ? daysBetween(responsableDesde, today) : undefined,
      ultimoAvance: ultimo ? { texto: ultimo.detalle ?? ultimo.titulo, fecha: ultimo.fecha, chip: ultimo.chip ?? "Mycelium", file: ultimo.file, quien: ultimo.quien } : undefined,
      dependeDeLaura: !!dependeMotivo,
      dependeMotivo,
      proximoEvento: next ? { fecha: next.date, hora: next.time, titulo: next.title, asistentes: next.attendees } : undefined,
      timeline,
      acuerdos: acuerdos.sort((a, b) => ({ vencido: 0, abierto: 1, hecho: 2 })[a.estado] - ({ vencido: 0, abierto: 1, hecho: 2 })[b.estado]),
      objeciones: mine.flatMap((d) => bullets(d.body, "Objeciones").map((texto) => ({ texto, fecha: d.fecha, file: d.file, chip: d.chip }))),
      cotizaciones: mine.filter((d) => d.tipo === "cotizacion").map((d) => ({ fecha: d.fecha, producto: str(d.fm.producto), estado: str(d.fm.estado), file: d.file, chip: d.chip })),
      cuenta,
      enviados,
      fichaConfirmada: lastFicha ? { correcto: lastFicha.correcto, fecha: lastFicha.fecha, por: lastFicha.por, nota: lastFicha.nota } : undefined,
      brechas,
      bloqueados,
    });
  }

  // Meetings first, then open negotiations, then what's waiting to be rescued.
  const rank = (c: ClientDossier) => (c.proximoEvento ? 0 : c.etapaKey === "negociacion" ? 1 : c.etapaKey === "cliente" ? 2 : 3);
  return out.sort((a, b) => rank(a) - rank(b) || a.empresa.localeCompare(b.empresa));
}
