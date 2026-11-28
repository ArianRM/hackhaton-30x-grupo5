import { buildClients } from "@/lib/clients";
import { parseAccess } from "@/lib/connected";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const clients = await buildClients(parseAccess(url.searchParams));
  const slug = url.searchParams.get("cliente");
  if (!slug) return Response.json(clients);
  const one = clients.find((c) => c.slug === slug);
  return one ? Response.json(one) : Response.json({ error: "Cliente no encontrado" }, { status: 404 });
}
