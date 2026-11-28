import { createSdkMcpServer, tool } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { RESOURCE_CATEGORIES, type Resource, type ResourceCategory } from "./resource-formats";
import { readResourceForAgent, ResourceExtractionError } from "./resource-extraction";
import { listResources } from "./resources";

export const RESOURCE_SEARCH_TOOL = "mcp__recursos__buscar";
export const RESOURCE_READ_TOOL = "mcp__recursos__leer";
export const RESOURCE_TOOLS = [RESOURCE_SEARCH_TOOL, RESOURCE_READ_TOOL];

const READ_ONLY = { annotations: { readOnlyHint: true, openWorldHint: false } };
const PASSAGE_LENGTH = 8_000;
const COMMON_WORDS = new Set(["con", "cual", "del", "las", "los", "para", "por", "que", "sobre", "una", "unos"]);

function normalize(text: string) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function resourceInfo(resource: Resource) {
  return {
    id: resource.id,
    titulo: resource.details?.title ?? resource.name,
    archivo: resource.name,
    categoria: resource.details?.category,
    descripcion: resource.details?.description,
    tipo: resource.details?.documentType,
    enlace: `/api/recursos/${resource.id}`,
  };
}

function result(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value) }] };
}

function failure(message: string) {
  return { ...result({ error: message }), isError: true };
}

export function createResourceServer(signal: AbortSignal, preferred?: ResourceCategory) {
  const documents = new Map<string, ReturnType<typeof readResourceForAgent>>();

  const search = tool("buscar", "Busca archivos de Recursos por título, nombre, categoría o descripción, sin abrir su contenido. Úsalo si hacen falta datos de documentos cargados.", {
    consulta: z.string().trim().max(240).optional().describe("Nombre o palabras clave del documento, cliente o tema"),
    categoria: z.enum(RESOURCE_CATEGORIES).optional().describe("Filtra por esta categoría cuando la pregunta se refiere a ella"),
  }, async ({ consulta, categoria }) => {
    const terms = new Set((normalize(consulta ?? "").match(/[\p{L}\p{N}]{2,}/gu) ?? []).filter((word) => !COMMON_WORDS.has(word)));
    try {
      const matches = (await listResources())
        .filter((item) => !categoria || item.details?.category === categoria)
        .map((item) => {
          const title = normalize(`${item.name} ${item.details?.title ?? ""}`);
          const details = normalize(`${item.details?.description ?? ""} ${item.details?.category ?? ""} ${item.details?.documentType ?? ""}`);
          const score = [...terms].reduce((total, word) => total + (title.includes(word) ? 3 : details.includes(word) ? 1 : 0), 0);
          const priority = preferred && item.details?.category === preferred ? 1 : 0;
          return { item, score, priority };
        })
        .filter(({ score }) => !terms.size || score > 0)
        .sort((a, b) => b.score - a.score || b.priority - a.priority);
      return result({ recursos: matches.slice(0, 8).map(({ item }) => resourceInfo(item)), total: matches.length });
    } catch {
      return failure("No se pudo consultar el listado de Recursos.");
    }
  }, READ_ONLY);

  const read = tool("leer", "Lee un fragmento del texto de un archivo encontrado en Recursos. Cita su enlace al apoyar una afirmación en el documento.", {
    id: z.uuid().describe("Identificador devuelto por buscar"),
    desde: z.number().int().nonnegative().optional().describe("Usa siguiente para continuar leyendo el documento"),
    buscar_texto: z.string().trim().min(1).max(120).optional().describe("Intenta localizar una frase dentro del documento"),
  }, async ({ id, desde, buscar_texto }) => {
    try {
      let pending = documents.get(id);
      if (!pending) {
        if (documents.size >= 3) {
          const oldest = documents.keys().next();
          if (!oldest.done) documents.delete(oldest.value);
        }
        pending = readResourceForAgent(id, signal);
        documents.set(id, pending);
      }
      const document = await pending;
      if (!document) return failure("El recurso no está disponible.");
      const { resource, text, limited } = document;
      const match = buscar_texto ? text.toLowerCase().indexOf(buscar_texto.toLowerCase()) : -1;
      const start = Math.min(desde ?? Math.max(0, match - 500), text.length);
      const end = Math.min(start + PASSAGE_LENGTH, text.length);
      return result({
        ...resourceInfo(resource),
        texto: text.slice(start, end),
        desde: start,
        siguiente: end < text.length ? end : null,
        ...(buscar_texto ? { frase_encontrada: match >= 0 } : {}),
        ...(limited ? { extraccion_parcial: true } : {}),
      });
    } catch (error) {
      return failure(error instanceof ResourceExtractionError ? error.message : "No se pudo leer el recurso.");
    }
  }, READ_ONLY);

  return createSdkMcpServer({ name: "recursos", tools: [search, read] });
}
