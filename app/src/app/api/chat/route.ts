import { runAgent } from "@/lib/agent";
import { parseConnected } from "@/lib/connected";
import type { Profile } from "@/lib/profile";
import { RESOURCE_CATEGORY_BY_CASE } from "@/lib/resource-formats";
import { canAccessResources, resumeResourceChatSession, signResourceChatSession } from "@/lib/resource-access";

export const maxDuration = 300;

const clip = (v: unknown, n = 400) => (typeof v === "string" ? v.slice(0, n) : undefined);

// Streams newline-delimited JSON ChatEvents to the client.
export async function POST(req: Request) {
  let body: { prompt?: unknown; sessionId?: unknown; connected?: unknown; profile?: Record<string, unknown>; caso?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const resourcesAllowed = canAccessResources(req);
  const sessionId = resumeResourceChatSession(typeof body.sessionId === "string" ? body.sessionId : undefined, resourcesAllowed);
  if (!prompt) return Response.json({ error: "Falta el mensaje" }, { status: 400 });
  if (prompt.length > 20000) return Response.json({ error: "Mensaje demasiado largo" }, { status: 413 });

  const connected = parseConnected(body.connected);
  const caso = body.caso;
  const resourceCategory = caso === "prospectar" || caso === "estado" || caso === "preparar" ? RESOURCE_CATEGORY_BY_CASE[caso] : undefined;
  const p = body.profile ?? {};
  const profile: Profile = {
    rol: clip(p.rol), cartera: clip(p.cartera), rutina: clip(p.rutina),
    herramientas: clip(p.herramientas), reglas: clip(p.reglas), exito: clip(p.exito),
    connected,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for await (const event of runAgent(prompt, { sessionId, signal: req.signal, connected, profile, resourceCategory, resourcesAllowed })) {
        const reply = event.type === "done"
          ? { ...event, sessionId: signResourceChatSession(event.sessionId, resourcesAllowed) }
          : event;
        controller.enqueue(encoder.encode(JSON.stringify(reply) + "\n"));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-cache" },
  });
}
