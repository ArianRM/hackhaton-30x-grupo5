import { buildMap } from "@/lib/brain";
import { parseAccess } from "@/lib/connected";

export async function GET(req: Request) {
  return Response.json(await buildMap(parseAccess(new URL(req.url).searchParams)));
}
