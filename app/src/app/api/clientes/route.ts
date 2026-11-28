import { buildClients } from "@/lib/clients";
import { parseConnected } from "@/lib/connected";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const clients = await buildClients(parseConnected(url.searchParams.get("fuentes")));
  const slug = url.searchParams.get("cliente");
  if (!slug) return Response.json(clients);
  const one = clients.find((c) => c.slug === slug);
  return one ? Response.json(one) : Response.json({ error: "Cliente no encontrado" }, { status: 404 });
}
