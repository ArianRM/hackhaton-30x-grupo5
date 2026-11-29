import { PITCH_DEMO } from "@/lib/pitch-config";
import { readEstado, updateEstado, type Efecto } from "@/lib/estado";

// Shared team state (brain/memoria/estado.json). "Aprobar y enviar" is simulated:
// nothing goes out to WhatsApp or Gmail, the message is recorded as sent with its date.

const clip = (v: unknown, n = 2000) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const isoDay = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);

export async function GET() {
  return Response.json(await readEstado());
}

export async function POST(req: Request) {
  if(PITCH_DEMO)return Response.json({error:"Modo demo: usa el recorrido guiado; no se realizan envíos ni cambios al backend."},{status:405});
  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const cliente = clip(b.cliente, 120);
  const por = clip(b.por, 60) || "Sofía";
  const now = new Date().toISOString();
  if (!cliente) return Response.json({ error: "Falta el cliente" }, { status: 400 });

  if (b.accion === "enviar") {
    const texto = clip(b.texto, 4000);
    if (!texto) return Response.json({ error: "El mensaje está vacío" }, { status: 400 });
    const efecto: Efecto = b.efecto === "reactivar" || b.efecto === "reasignar" ? b.efecto : "ninguno";
    const pendiente = clip(b.pendiente, 300);
    if (efecto === "reasignar" && !pendiente) return Response.json({ error: "Falta el pendiente a reasignar" }, { status: 400 });
    const estado = await updateEstado((e) => {
      e.enviados.push({ id: crypto.randomUUID(), cliente, para: clip(b.para, 120), canal: clip(b.canal, 60) || "WhatsApp", texto, fecha: now, por, efecto });
      if (efecto === "reactivar") e.reactivados[cliente] = { fecha: now, por };
      if (efecto === "reasignar") e.reasignados.push({ cliente, pendiente, de: clip(b.de, 60) || "Laura", quien: por, due: isoDay(b.due), fecha: now, por });
    });
    return Response.json(estado);
  }

  if (b.accion === "confirmar") {
    const estado = await updateEstado((e) => {
      e.fichas.push({ cliente, correcto: b.correcto === true, nota: clip(b.nota, 1000) || undefined, fecha: now, por });
    });
    return Response.json(estado);
  }

  return Response.json({ error: "Acción desconocida" }, { status: 400 });
}
