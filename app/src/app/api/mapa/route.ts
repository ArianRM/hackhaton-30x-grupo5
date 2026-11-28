import { buildMap } from "@/lib/brain";
import { parseConnected } from "@/lib/connected";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const connected = parseConnected(url.searchParams.get("fuentes") ?? undefined);
  return Response.json(await buildMap(connected));
}
