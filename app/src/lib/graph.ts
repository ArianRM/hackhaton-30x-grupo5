// Knowledge graph of the brain: sources, clients, documents and people, with the links between them.
import { buildClients } from "./clients";
import { SOURCES, sourceForPath, type SourceId } from "./sources";

export type NodeKind = "fuente" | "cliente" | "documento" | "contacto" | "responsable";

export type GraphNode = {
  id: string;
  kind: NodeKind;
  label: string;
  /** Short line under the label in the detail panel. */
  sub?: string;
  sourceId?: SourceId;
  connected?: boolean;
  file?: string;
  slug?: string;
  estado?: string;
  alertas?: number;
  fecha?: string;
};

export type GraphLink = { source: string; target: string; kind: "pertenece" | "sobre" | "contacto" | "responsable" | "anterior" };

export type Graph = { nodes: GraphNode[]; links: GraphLink[] };

const TIPO_LABEL: Record<string, string> = { reunion: "Reunión", correo: "Correo", propuesta: "Propuesta", evento: "Calendario" };

export async function buildGraph(connected: SourceId[], today?: string): Promise<Graph> {
  const clients = await buildClients(connected, today);
  const nodes = new Map<string, GraphNode>();
  const links: GraphLink[] = [];
  const seen = new Set<string>();
  const link = (source: string, target: string, kind: GraphLink["kind"]) => {
    const k = `${source}>${target}`;
    if (seen.has(k) || !nodes.has(source) || !nodes.has(target)) return;
    seen.add(k);
    links.push({ source, target, kind });
  };
  const add = (n: GraphNode) => {
    if (!nodes.has(n.id)) nodes.set(n.id, n);
    return n.id;
  };

  for (const s of SOURCES) {
    add({ id: `src:${s.id}`, kind: "fuente", label: s.name, sub: s.realWorld, sourceId: s.id, connected: connected.includes(s.id) });
  }

  for (const c of clients) {
    const cid = add({
      id: `cli:${c.slug}`, kind: "cliente", label: c.empresa, slug: c.slug, estado: c.estado,
      sub: [c.sector, c.responsable ? `Responsable: ${c.responsable}` : ""].filter(Boolean).join(" · "),
      alertas: c.brechas.length,
    });

    const card = add({ id: `doc:${c.file}`, kind: "documento", label: "Ficha CRM", sub: c.empresa, file: c.file, sourceId: "crm" });
    link(card, "src:crm", "pertenece");
    link(card, cid, "sobre");

    for (const t of c.timeline) {
      if (!t.file) continue;
      const src = sourceForPath(t.file);
      const isCal = t.tipo === "evento";
      const id = add({
        id: `doc:${t.file}`, kind: "documento", file: t.file, sourceId: src?.id, fecha: isCal ? undefined : t.fecha,
        label: isCal ? "Calendario" : `${TIPO_LABEL[t.tipo] ?? t.tipo} ${t.fecha.slice(5)}`,
        sub: isCal ? "Próximas reuniones" : t.titulo,
      });
      if (src) link(id, `src:${src.id}`, "pertenece");
      link(id, cid, "sobre");
    }

    for (const p of c.contactos) {
      const id = add({ id: `per:${p.nombre}`, kind: "contacto", label: p.nombre, sub: `${p.rol.split(".")[0]} · ${c.empresa}` });
      link(id, cid, "contacto");
    }

    if (c.responsable) {
      const id = add({ id: `own:${c.responsable}`, kind: "responsable", label: c.responsable, sub: "Nuestro equipo" });
      link(id, cid, "responsable");
    }
    for (const prev of c.responsablesAnteriores) {
      const name = prev.replace(/\s*\(.*$/, "").trim();
      const id = add({ id: `own:${name}`, kind: "responsable", label: name, sub: prev.match(/\((.*)\)/)?.[1] ?? "Responsable anterior" });
      link(id, cid, "anterior");
    }
  }

  return { nodes: [...nodes.values()], links };
}
