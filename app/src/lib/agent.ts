import path from "node:path";
import { query, type CanUseTool } from "@anthropic-ai/claude-agent-sdk";

// The commercial "brain": CLAUDE.md + .claude/skills + crm/ + reuniones/.
// Defaults to ../brain next to this app; override with BRAIN_DIR.
export const BRAIN_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.env.BRAIN_DIR ?? path.join(process.cwd(), "..", "brain"),
);

const READ_ONLY_TOOLS = ["Read", "Glob", "Grep", "Skill"];

function insideBrain(p: unknown): boolean {
  if (typeof p !== "string" || p.length === 0) return true; // tool defaults to cwd
  const resolved = path.resolve(BRAIN_DIR, p);
  const rel = path.relative(BRAIN_DIR, resolved);
  return rel === "" || (!rel.startsWith("..") && !path.isAbsolute(rel));
}

// Every tool call that is not pre-approved lands here: only read inside the brain.
const canUseTool: CanUseTool = async (toolName, input) => {
  if (toolName === "Skill") return { behavior: "allow", updatedInput: input };
  if (toolName === "Read" || toolName === "Glob" || toolName === "Grep") {
    const target = input.file_path ?? input.path;
    if (insideBrain(target)) return { behavior: "allow", updatedInput: input };
    return { behavior: "deny", message: "Solo se pueden leer archivos dentro de la carpeta brain/." };
  }
  return { behavior: "deny", message: `La herramienta ${toolName} no está permitida.` };
};

export type ChatEvent =
  | { type: "text"; text: string }
  | { type: "tool"; label: string }
  | { type: "done"; sessionId: string; costUsd?: number }
  | { type: "error"; message: string };

function toolLabel(name: string, input: Record<string, unknown>): string {
  const rel = (p: unknown) =>
    typeof p === "string" ? path.relative(BRAIN_DIR, path.resolve(BRAIN_DIR, p)) || "." : "";
  switch (name) {
    case "Skill":
      return `Usando la skill ${String(input.skill ?? input.command ?? "")}`.trim();
    case "Read":
      return `Leyendo ${rel(input.file_path)}`;
    case "Glob":
      return `Buscando archivos ${String(input.pattern ?? "")}`;
    case "Grep":
      return `Buscando "${String(input.pattern ?? "")}"`;
    default:
      return name;
  }
}

export async function* runAgent(
  prompt: string,
  opts: { sessionId?: string; signal?: AbortSignal } = {},
): AsyncGenerator<ChatEvent> {
  const abortController = new AbortController();
  opts.signal?.addEventListener("abort", () => abortController.abort());

  const today = new Date().toISOString().slice(0, 10);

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
      permissionMode: "default",
      canUseTool,
      systemPrompt: {
        type: "preset",
        preset: "claude_code",
        append: `Hoy es ${today}. Eres un asistente comercial, no un asistente de programación: sigue CLAUDE.md.`,
      },
      includePartialMessages: true,
      maxTurns: 25,
      resume: opts.sessionId,
      abortController,
    },
  });

  try {
    for await (const msg of stream) {
      if (msg.type === "stream_event") {
        const ev = msg.event;
        // Only the top-level agent's text; subagent text has a parent_tool_use_id.
        if (
          msg.parent_tool_use_id === null &&
          ev.type === "content_block_delta" &&
          ev.delta.type === "text_delta"
        ) {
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
          yield { type: "done", sessionId: msg.session_id, costUsd: msg.total_cost_usd };
        } else {
          yield { type: "error", message: msg.errors?.join("; ") || msg.subtype };
        }
      }
    }
  } catch (err) {
    yield { type: "error", message: err instanceof Error ? err.message : String(err) };
  }
}
