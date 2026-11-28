import { runAgent } from "@/lib/agent";

export const maxDuration = 300;

// Streams newline-delimited JSON ChatEvents to the client.
export async function POST(req: Request) {
  let body: { prompt?: unknown; sessionId?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const sessionId = typeof body.sessionId === "string" ? body.sessionId : undefined;
  if (!prompt) return Response.json({ error: "Falta el mensaje" }, { status: 400 });
  if (prompt.length > 20000) return Response.json({ error: "Mensaje demasiado largo" }, { status: 413 });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for await (const event of runAgent(prompt, { sessionId, signal: req.signal })) {
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      }
      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
