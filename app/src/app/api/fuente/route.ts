import { readSource } from "@/lib/brain";
import { parseConnected } from "@/lib/connected";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const file = url.searchParams.get("path") ?? "";
  const connected = parseConnected(url.searchParams.get("fuentes") ?? undefined);
  const doc = await readSource(file, connected);
  if (!doc) return Response.json({ error: "Fuente no disponible" }, { status: 404 });
  return Response.json(doc);
}
