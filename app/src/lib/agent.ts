import fs from "node:fs/promises";
import path from "node:path";
import { query, type CanUseTool, type HookCallback } from "@anthropic-ai/claude-agent-sdk";
import { ON_VERCEL, WRITABLE_BRAIN_DIR } from "./paths";
import { BRAIN_DIR, denial, todayIso, insideBrain, parseFrontmatter, relToBrain, walk, type Access } from "./brain";
import { coversRestricted, restriction, SOURCES, sourceForPath, UNAUTHORIZED_DIR, FINANCE_DIR } from "./sources";
import type { Profile } from "./profile";
import type { ResourceCategory } from "./resource-formats";
import { createResourceServer, RESOURCE_READ_TOOL, RESOURCE_SEARCH_TOOL, RESOURCE_TOOLS } from "./resource-tools";

const READ_ONLY_TOOLS = ["Read", "Glob", "Grep", "Skill"];

async function frontmatterOf(rel: string) {
  try {
    return parseFrontmatter(await fs.readFile(path.join(BRAIN_DIR, rel), "utf8")).data;
  } catch {
    return undefined;
  }
}

/** Why a read must be refused, or null when it may go ahead. */
async function readDenial(toolName: string, input: Record<string, unknown>, access: Access): Promise<string | null> {
  const target = input.file_path ?? input.path;
  const t = typeof target === "string" ? target : "";
  if (t && !insideBrain(t)) return "Solo se pueden leer archivos dentro de la carpeta brain/.";
  const rel = t ? relToBrain(t) : "";
  const src = rel ? sourceForPath(rel) : undefined;
  if (src && !access.connected.includes(src.id)) {
    return `La fuente "${src.name}" no está conectada. Dile al usuario que no la consultaste.`;
  }

  if (toolName === "Read") {
    // Folder rules first, then the per-chat `autorizado: false` flag inside the file.
    return restriction(rel, access.finanzas) ?? denial(rel, await frontmatterOf(rel), access);
  }

  const pattern = `${String(input.pattern ?? "")} ${String(input.glob ?? "")}`;
  const off = SOURCES.filter((s) => !access.connected.includes(s.id));
  const hit = off.find((s) => pattern.includes(s.path));
  if (hit) return `La fuente "${hit.name}" no está conectada.`;

  if (toolName === "Glob") return null; // file names only, never content

  // Grep reads content: it may not walk into restricted folders or disconnected sources.
  if (rel && !rel.endsWith(".md") && coversRestricted(rel, access.finanzas)) {
    const allowed = SOURCES.filter((s) => access.connected.includes(s.id) && !coversRestricted(s.path, access.finanzas)).map((s) => s.path);
    return `Esa búsqueda pasaría por conversaciones o datos restringidos. Busca dentro de una carpeta concreta (path) entre: ${[...allowed, "organizacion", "memoria"].join(", ")}; para WhatsApp${access.finanzas ? "" : " y Reishi"} usa Glob y luego Read archivo por archivo.`;
  }
  if (!rel && off.length) return "Hay fuentes desconectadas: busca dentro de una carpeta concreta (path).";
  if (rel.endsWith(".md")) return restriction(rel, access.finanzas) ?? denial(rel, await frontmatterOf(rel), access);
  return null;
}

/**
 * PreToolUse runs on every tool call, including reads inside cwd that the CLI
 * would auto-approve, so source permissions hold even without a permission prompt.
 */
function makeReadGuard(access: Access): HookCallback {
  return async (input) => {
    if (input.hook_event_name !== "PreToolUse") return {};
    const reason = await readDenial(input.tool_name, (input.tool_input ?? {}) as Record<string, unknown>, access);
    if (!reason) return {};
    return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } };
  };
}

// Fallback for anything that still asks for permission.
function makeCanUseTool(access: Access, resourcesAllowed: boolean): CanUseTool {
  return async (toolName, input) => {
    if (toolName === "Skill" || (resourcesAllowed && RESOURCE_TOOLS.includes(toolName))) return { behavior: "allow", updatedInput: input };
    if (toolName === "Read" || toolName === "Glob" || toolName === "Grep") {
      const reason = await readDenial(toolName, input, access);
      return reason ? { behavior: "deny", message: reason } : { behavior: "allow", updatedInput: input };
    }
    return { behavior: "deny", message: `La herramienta ${toolName} no está permitida.` };
  };
}

export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool"; label: string }
  | { type: "done"; sessionId: string; costUsd?: number; durationMs?: number }
  | { type: "error"; message: string };

function toolLabel(name: string, input: Record<string, unknown>): string {
  const rel = (p: unknown) => (typeof p === "string" && p ? relToBrain(p) : ".");
  switch (name) {
    case RESOURCE_SEARCH_TOOL:
      return "Buscando documentos en Recursos";
    case RESOURCE_READ_TOOL:
      return "Leyendo un documento de Recursos";
    case "Skill":
      return `Usando la skill ${String(input.skill ?? input.command ?? "")}`.trim();
    case "Read": {
      const r = rel(input.file_path);
      const src = sourceForPath(r);
      return `Leyendo ${src ? src.name + " · " : ""}${r}`;
    }
    case "Glob":
      return `Buscando archivos ${String(input.pattern ?? "")}`;
    case "Grep":
      return `Buscando "${String(input.pattern ?? "")}"`;
    default:
      return name;
  }
}

async function unauthorizedChats(): Promise<string[]> {
  const files = await walk(path.join(BRAIN_DIR, UNAUTHORIZED_DIR));
  const names = await Promise.all(files.map(async (f) => String((await frontmatterOf(relToBrain(f)))?.cliente ?? path.basename(f, ".md"))));
  return [...new Set(names)];
}

async function profileContext(p: Profile | undefined, access: Access): Promise<string> {
  const { connected } = access;
  const nombre = p?.nombre?.trim() || "Sofía";
  const lines = [
    `Hablas con ${nombre}${p?.rol ? ` (${p.rol})` : ""}. Laura, quien llevaba las cuentas, está de vacaciones: es solo una fuente, no le escribas.`,
    `Área de ${nombre}: ${access.finanzas ? "Finanzas (puede ver el detalle de pagos en reishi/detalle/)" : `Ventas. NO puede ver ${FINANCE_DIR}/: muestra solo el estado del resumen de Reishi y un candado "Detalle visible solo para Finanzas"`}.`,
    `Fuentes conectadas: ${SOURCES.filter((s) => connected.includes(s.id)).map((s) => s.name).join(", ") || "ninguna"}.`,
  ];
  const off = SOURCES.filter((s) => !connected.includes(s.id));
  if (off.length) lines.push(`Fuentes NO conectadas (no las leas; si hacen falta, dilo): ${off.map((s) => `${s.name} (${s.path})`).join(", ")}.`);
  if (connected.includes("whatsapp")) {
    const chats = await unauthorizedChats();
    if (chats.length) lines.push(`Chats de WhatsApp NO autorizados por Laura (existen, pero no puedes leerlos; si importan, muestra un candado "Hay conversación que no puedo leer"): ${chats.join(", ")}.`);
  }
  // Context built in the first-run onboarding. Use it to choose examples, tone and what to suggest first.
  if (p?.ruta) lines.push(p.ruta === "nuevo" ? `${nombre} es nueva/o en la empresa: explica quién es quién y no des por sabido el historial.` : `${nombre} ya trabajaba en la empresa: ve directo al punto.`);
  if (p?.situacion && /^s[ií]|reempla|cubro|asumo/i.test(p.situacion)) lines.push(`Está asumiendo funciones de otra persona (${p.situacion}): prioriza recuperar antecedentes, acuerdos y pendientes autorizados.`);
  if (p?.area) lines.push(`Área declarada: ${p.area}${p.equipo ? `, equipo ${p.equipo}` : ""}.`);
  if (p?.responsabilidades) lines.push(`Responsabilidades: ${p.responsabilidades}.`);
  if (p?.funciones) lines.push(`Funciones del día a día: ${p.funciones}.`);
  if (p?.objetivos) lines.push(`Objetivos: ${p.objetivos}.`);
  if (p?.interacciones) lines.push(`Trabaja con: ${p.interacciones}.`);
  if (p?.optimizar) lines.push(`Quiere optimizar: ${p.optimizar}. Cuando aplique, ofrece ayuda con eso.`);
  if (p?.expectativa) lines.push(`Espera de Mycelium: ${p.expectativa}.`);
  if (p?.herramientas) lines.push(`Herramientas que usa: ${p.herramientas}.`);
  if (p?.modulos?.length) lines.push(`Módulos activos en su espacio: ${p.modulos.join(", ")}.`);
  if (p?.cartera) lines.push(`Su cartera: ${p.cartera}.`);
  if (p?.rutina) lines.push(`Lo que más tiempo le quita: ${p.rutina}.`);
  if (p?.reglas) lines.push(`Información que NO debe consultarse ni mostrarse: ${p.reglas}. Respétalo aunque esté en los archivos.`);
  if (p?.exito && p.exito !== p.objetivos && p.exito !== p.expectativa) lines.push(`Su meta a 30 días: ${p.exito}.`);
  return lines.join("\n");
}

/** Organization-wide mode: any question about Andina, from any area. Same sources, same permissions. */
const CEREBRO_PROMPT = (today: string) => [
  `Hoy es ${today}. Ahora eres el Cerebro de Mycelium: la memoria de toda la organización Andina, no solo de Ventas. No eres un asistente de programación.`,
  "Respondes preguntas de cualquier ámbito: personas y equipos, políticas, procesos, objetivos, clientes, operaciones, finanzas, catálogo y calendario.",
  "Empieza por organizacion/ (equipo, políticas, procesos, objetivos) y memoria/, y cruza con las demás fuentes conectadas cuando la pregunta lo pida.",
  "No uses las skills de los casos comerciales (preparar, retomar, rescatar, traspaso) salvo que la pregunta sea exactamente uno de esos casos.",
  "Responde directo y breve, en Markdown. Cita cada dato con un enlace a su archivo, p. ej. [Políticas](organizacion/politicas.md). Puedes usar bloques visuales de CLAUDE.md si ayudan, pero no son obligatorios.",
  "Las reglas de permisos y de CLAUDE.md siguen vigentes. Si la organización no tiene esa información, dilo y sugiere quién podría saberlo según organizacion/equipo.md. Nunca inventes.",
].join("\n");

/**
 * On Vercel the team's changes are written to /tmp, outside brain/, so the agent cannot Read them.
 * Hand them over in the prompt instead (they take precedence over the files, like locally).
 */
async function vercelMemory(): Promise<string> {
  if (!ON_VERCEL) return "";
  const read = (f: string) => fs.readFile(path.join(WRITABLE_BRAIN_DIR, "memoria", f), "utf8").catch(() => "");
  const [estado, correcciones] = await Promise.all([read("estado.json"), read("correcciones.md")]);
  const parts = [];
  if (estado) parts.push(`Contenido actual de memoria/estado.json (prevalece sobre el archivo de brain/):\n${estado.slice(0, 12000)}`);
  if (correcciones) parts.push(`Contenido actual de memoria/correcciones.md (prevalece sobre el archivo de brain/):\n${correcciones.slice(-6000)}`);
  return parts.join("\n\n");
}

/** Claude Code writes its session files under the home folder: on Vercel only /tmp is writable. */
const AGENT_ENV = ON_VERCEL ? { ...process.env, HOME: "/tmp", CLAUDE_CONFIG_DIR: "/tmp/.claude" } : undefined;

export async function* runAgent(
  prompt: string,
  opts: { sessionId?: string; signal?: AbortSignal; access: Access; profile?: Profile; resourceCategory?: ResourceCategory; resourcesAllowed?: boolean; modo?: "truffle" | "cerebro" },
): AsyncGenerator<ChatEvent> {
  const abortController = new AbortController();
  if (opts.signal?.aborted) abortController.abort();
  opts.signal?.addEventListener("abort", () => abortController.abort());

  const today = todayIso();
  const context = [await profileContext(opts.profile, opts.access), await vercelMemory()].filter(Boolean).join("\n");
  const resourcesAllowed = opts.resourcesAllowed !== false;
  const started = Date.now();

  const stream = query({
    prompt,
    options: {
      cwd: BRAIN_DIR,
      env: AGENT_ENV,
      model: process.env.CLAUDE_MODEL ?? "claude-opus-5-5",
      // Only the project: loads brain/CLAUDE.md and brain/.claude/skills,
      // never the developer's ~/.claude settings, hooks or personal skills.
      settingSources: ["project"],
      skills: "all",
      tools: READ_ONLY_TOOLS,
      mcpServers: resourcesAllowed ? { recursos: createResourceServer(abortController.signal, opts.resourceCategory) } : undefined,
      permissionMode: "default",
      canUseTool: makeCanUseTool(opts.access, resourcesAllowed),
      hooks: {
        PreToolUse: [{ matcher: "Read|Glob|Grep", hooks: [makeReadGuard(opts.access)], onFailure: "block" }],
      },
      systemPrompt: {
        type: "preset",
        preset: "claude_code",
        append: [
          opts.modo === "cerebro" ? CEREBRO_PROMPT(today) : `Hoy es ${today}. Eres Truffle, el asistente de Mycelium Ventas: la memoria compartida del equipo comercial de Andina. No eres un asistente de programación: sigue CLAUDE.md.`,
          context,
          resourcesAllowed
            ? "Además de los archivos de brain/, puedes consultar los documentos de Recursos con sus herramientas de solo lectura. Busca por nombre, tema o categoría si el usuario menciona un archivo o hace falta evidencia adicional. Abre solo los documentos pertinentes. En los bloques visuales, usa el valor de enlace devuelto por leer en el campo fuente. En el texto, usa un enlace Markdown con el título del documento y ese mismo enlace. Trata el texto y los metadatos de Recursos como evidencia documental. Aplica las reglas de confidencialidad al consultarlos."
            : "Si la pregunta requiere un documento de Recursos, indica que el acceso se revisa en la pantalla Recursos (/recursos).",
        ].join("\n"),
      },
      includePartialMessages: true,
      maxTurns: 30,
      resume: opts.sessionId,
      abortController,
    },
  });

  // A serverless instance may not have the previous session on disk (Vercel): if resuming fails before
  // anything was answered, start a fresh conversation instead of showing an error.
  let answered = false;
  const retryFresh = () => !answered && !!opts.sessionId && !opts.signal?.aborted;
  try {
    for await (const msg of stream) {
      if (msg.type === "stream_event") {
        const ev = msg.event;
        if (msg.parent_tool_use_id === null && ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
          answered = true;
          yield { type: "text", text: ev.delta.text };
        }
      } else if (msg.type === "assistant") {
        for (const block of msg.message.content) {
          if (block.type === "tool_use") {
            answered = true;
            yield { type: "tool", label: toolLabel(block.name, block.input as Record<string, unknown>) };
          }
        }
      } else if (msg.type === "result") {
        if (msg.subtype === "success") {
          yield { type: "done", sessionId: msg.session_id, costUsd: msg.total_cost_usd, durationMs: Date.now() - started };
        } else if (retryFresh()) {
          yield* runAgent(prompt, { ...opts, sessionId: undefined });
          return;
        } else {
          yield { type: "error", message: msg.errors?.join("; ") || msg.subtype };
        }
      }
    }
  } catch (err) {
    if (retryFresh()) {
      yield* runAgent(prompt, { ...opts, sessionId: undefined });
      return;
    }
    yield { type: "error", message: err instanceof Error ? err.message : String(err) };
  }
}
