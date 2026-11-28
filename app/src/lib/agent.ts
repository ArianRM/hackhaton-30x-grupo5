import { query, type CanUseTool, type HookCallback } from "@anthropic-ai/claude-agent-sdk";
import { BRAIN_DIR, insideBrain, relToBrain } from "./brain";
import { SOURCES, sourceForPath, type SourceId } from "./sources";
import type { Profile } from "./profile";
import type { ResourceCategory } from "./resource-formats";
import { createResourceServer, RESOURCE_READ_TOOL, RESOURCE_SEARCH_TOOL, RESOURCE_TOOLS } from "./resource-tools";

const READ_ONLY_TOOLS = ["Read", "Glob", "Grep", "Skill"];

/** Why a read must be refused, or null when it may go ahead. */
function readDenial(toolName: string, input: Record<string, unknown>, connected: SourceId[]): string | null {
  const target = input.file_path ?? input.path;
  const t = typeof target === "string" ? target : "";
  if (t && !insideBrain(t)) return "Solo se pueden leer archivos dentro de la carpeta brain/.";
  const rel = t ? relToBrain(t) : "";
  const src = rel ? sourceForPath(rel) : undefined;
  if (src && !connected.includes(src.id)) {
    return `La fuente "${src.name}" no está conectada. Dile al usuario que no la consultaste.`;
  }
  const off = SOURCES.filter((s) => !connected.includes(s.id));
  if ((toolName === "Glob" || toolName === "Grep") && off.length) {
    const pattern = `${String(input.pattern ?? "")} ${String(input.glob ?? "")}`;
    const hit = off.find((s) => pattern.includes(s.path));
    if (hit) return `La fuente "${hit.name}" no está conectada.`;
    // A search over the whole brain would also see disconnected folders.
    const scopedToConnected = (src && connected.includes(src.id)) ||
      SOURCES.some((s) => connected.includes(s.id) && pattern.trimStart().startsWith(s.path));
    if (!scopedToConnected && !rel.startsWith("memoria") && rel !== "catalogo.md") {
      const on = SOURCES.filter((s) => connected.includes(s.id)).map((s) => s.path);
      return `Hay fuentes desconectadas: busca dentro de una carpeta concreta (path) entre: ${on.join(", ")}.`;
    }
  }
  return null;
}

/**
 * PreToolUse runs on every tool call, including reads inside cwd that the CLI
 * would auto-approve, so source permissions hold even without a permission prompt.
 */
function makeReadGuard(connected: SourceId[]): HookCallback {
  return async (input) => {
    if (input.hook_event_name !== "PreToolUse") return {};
    const reason = readDenial(input.tool_name, (input.tool_input ?? {}) as Record<string, unknown>, connected);
    if (!reason) return {};
    return { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } };
  };
}

// Fallback for anything that still asks for permission.
function makeCanUseTool(connected: SourceId[], resourcesAllowed: boolean): CanUseTool {
  return async (toolName, input) => {
    if (toolName === "Skill" || (resourcesAllowed && RESOURCE_TOOLS.includes(toolName))) return { behavior: "allow", updatedInput: input };
    if (toolName === "Read" || toolName === "Glob" || toolName === "Grep") {
      const reason = readDenial(toolName, input, connected);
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

function profileContext(p: Profile | undefined, connected: SourceId[]): string {
  const lines = [`Fuentes conectadas: ${SOURCES.filter((s) => connected.includes(s.id)).map((s) => s.name).join(", ") || "ninguna"}.`];
  const off = SOURCES.filter((s) => !connected.includes(s.id));
  if (off.length) lines.push(`Fuentes NO conectadas (no las leas; si hacen falta, dilo): ${off.map((s) => `${s.name} (${s.path})`).join(", ")}.`);
  if (p?.rol) lines.push(`Rol del usuario: ${p.rol}. Ajusta la profundidad a ese rol.`);
  if (p?.cartera) lines.push(`Su cartera: ${p.cartera}.`);
  if (p?.rutina) lines.push(`Lo que más tiempo le quita: ${p.rutina}.`);
  if (p?.reglas) lines.push(`Información que NO debe consultarse ni mostrarse: ${p.reglas}. Respétalo aunque esté en los archivos.`);
  if (p?.exito) lines.push(`Su meta a 30 días: ${p.exito}.`);
  return lines.join("\n");
}

export async function* runAgent(
  prompt: string,
  opts: { sessionId?: string; signal?: AbortSignal; connected: SourceId[]; profile?: Profile; resourceCategory?: ResourceCategory; resourcesAllowed?: boolean },
): AsyncGenerator<ChatEvent> {
  const abortController = new AbortController();
  if (opts.signal?.aborted) abortController.abort();
  opts.signal?.addEventListener("abort", () => abortController.abort());

  const today = new Date().toISOString().slice(0, 10);
  const started = Date.now();
  const resourcesAllowed = opts.resourcesAllowed !== false;

  const stream = query({
    prompt,
    options: {
      cwd: BRAIN_DIR,
      model: process.env.CLAUDE_MODEL ?? "claude-opus-5-5",
      // Only the project: loads brain/CLAUDE.md and brain/.claude/skills,
      // never the developer's ~/.claude settings, hooks or personal skills.
      settingSources: ["project"],
      skills: "all",
      tools: READ_ONLY_TOOLS,
      mcpServers: resourcesAllowed ? { recursos: createResourceServer(abortController.signal, opts.resourceCategory) } : undefined,
      permissionMode: "default",
      canUseTool: makeCanUseTool(opts.connected, resourcesAllowed),
      hooks: {
        PreToolUse: [{ matcher: "Read|Glob|Grep", hooks: [makeReadGuard(opts.connected)], onFailure: "block" }],
      },
      systemPrompt: {
        type: "preset",
        preset: "claude_code",
        append: [
          `Hoy es ${today}. Eres Mycelium, el segundo cerebro del equipo comercial, no un asistente de programación: sigue CLAUDE.md.`,
          profileContext(opts.profile, opts.connected),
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

  try {
    for await (const msg of stream) {
      if (msg.type === "stream_event") {
        const ev = msg.event;
        if (msg.parent_tool_use_id === null && ev.type === "content_block_delta" && ev.delta.type === "text_delta") {
          yield { type: "text", text: ev.delta.text };
        }
      } else if (msg.type === "assistant") {
        for (const block of msg.message.content) {
          if (block.type === "tool_use") {
            yield { type: "tool", label: toolLabel(block.name, block.input as Record<string, unknown>) };
          }
        }
      } else if (msg.type === "result") {
        if (msg.subtype === "success") {
          yield { type: "done", sessionId: msg.session_id, costUsd: msg.total_cost_usd, durationMs: Date.now() - started };
        } else {
          yield { type: "error", message: msg.errors?.join("; ") || msg.subtype };
        }
      }
    }
  } catch (err) {
    yield { type: "error", message: err instanceof Error ? err.message : String(err) };
  }
}
