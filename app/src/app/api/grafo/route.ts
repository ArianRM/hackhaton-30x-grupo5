import { buildGraph } from "@/lib/graph";
import { parseConnected } from "@/lib/connected";

export async function GET(req: Request) {
  const url = new URL(req.url);
  return Response.json(await buildGraph(parseConnected(url.searchParams.get("fuentes"))));
}
