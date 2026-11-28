import { buildGraph } from "@/lib/graph";
import { parseAccess } from "@/lib/connected";

export async function GET(req: Request) {
  return Response.json(await buildGraph(parseAccess(new URL(req.url).searchParams)));
}
