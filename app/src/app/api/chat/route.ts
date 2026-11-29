import { PITCH_DEMO } from "@/lib/pitch-config";
import { runAgent } from "@/lib/agent";
import { parseConnected } from "@/lib/connected";
import type { Profile } from "@/lib/profile";
import { resourceStorageMode, resumeResourceChatSession, signResourceChatSession } from "@/lib/resource-access";

export const maxDuration = 300;

const clip = (v: unknown, n = 400) => (typeof v === "string" ? v.slice(0, n) : undefined);

// Streams newline-delimited JSON ChatEvents to the client.
export async function POST(req: Request) {
  if(PITCH_DEMO)return Response.json({error:"Modo demo: usa el recorrido guiado; no se realizan envíos ni cambios al backend."},{status:405});
  let body: { prompt?: unknown; sessionId?: unknown; connected?: unknown; profile?: Record<string, unknown>; modo?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const resourcesAllowed = resourceStorageMode() !== "disabled";
  const sessionId = resumeResourceChatSession(typeof body.sessionId === "string" ? body.sessionId : undefined);
  if (!prompt) return Response.json({ error: "Falta el mensaje" }, { status: 400 });
  if (prompt.length > 20000) return Response.json({ error: "Mensaje demasiado largo" }, { status: 413 });

  const connected = parseConnected(body.connected);
  const p = body.profile ?? {};
  const access = { connected, finanzas: p.finanzas === true };
  const modo = body.modo === "cerebro" ? "cerebro" : "truffle";
  const profile: Profile = {
    nombre: clip(p.nombre, 60), finanzas: access.finanzas,
    rol: clip(p.rol), cartera: clip(p.cartera), rutina: clip(p.rutina),
    herramientas: clip(p.herramientas), reglas: clip(p.reglas), exito: clip(p.exito),
    ruta: p.ruta === "nuevo" || p.ruta === "actual" ? p.ruta : undefined,
    area: clip(p.area, 80), situacion: clip(p.situacion, 160), equipo: clip(p.equipo, 120), responsabilidades: clip(p.responsabilidades),
    funciones: clip(p.funciones), objetivos: clip(p.objetivos),
    optimizar: clip(p.optimizar), expectativa: clip(p.expectativa),
    modulos: Array.isArray(p.modulos) ? p.modulos.filter((m): m is string => typeof m === "string").slice(0, 20) : undefined,
    connected,
  };

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      for await (const event of runAgent(prompt, { sessionId, signal: req.signal, access, profile, resourcesAllowed, modo })) {
        const reply = event.type === "done"
          ? { ...event, sessionId: signResourceChatSession(event.sessionId) }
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
