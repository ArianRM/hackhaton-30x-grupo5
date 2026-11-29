import { PITCH_DEMO } from "@/lib/pitch-config";
import { appendCorrection } from "@/lib/brain";

// "Esto está bien / Esto está mal": corrections land in brain/memoria/correcciones.md,
// which the agent reads before answering.
export async function POST(req: Request) {
  if(PITCH_DEMO)return Response.json({error:"Modo demo: usa el recorrido guiado; no se realizan envíos ni cambios al backend."},{status:405});
  const body = (await req.json().catch(() => ({}))) as { ok?: unknown; text?: unknown; context?: unknown };
  const ok = body.ok === true;
  const text = typeof body.text === "string" ? body.text.slice(0, 1000) : "";
  const context = typeof body.context === "string" ? body.context.slice(0, 300) : "";
  if (!ok && !text.trim()) return Response.json({ error: "Escribe qué está mal" }, { status: 400 });
  if (!ok) await appendCorrection(text, context);
  return Response.json({ saved: !ok });
}
