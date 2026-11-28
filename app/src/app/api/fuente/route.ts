import { readSource } from "@/lib/brain";
import { parseAccess } from "@/lib/connected";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const doc = await readSource(url.searchParams.get("path") ?? "", parseAccess(url.searchParams));
  if ("error" in doc) return Response.json(doc, { status: 403 });
  return Response.json(doc);
}
