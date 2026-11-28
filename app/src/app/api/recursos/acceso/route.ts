import { clearResourceAccess, resourceSignIn, resourceStorageMode } from "@/lib/resource-access";

export async function POST(request: Request) {
  if (resourceStorageMode() !== "supabase") {
    return Response.json({ error: "El almacenamiento de Recursos no está configurado." }, { status: 503 });
  }
  const body = await request.json().catch(() => null);
  const password = body?.password;
  const cookie = typeof password === "string" && password.length <= 512 ? resourceSignIn(password, request) : null;
  if (!cookie) return Response.json({ error: "La clave de Recursos es incorrecta." }, { status: 401 });
  return Response.json({ ok: true }, { headers: { "Set-Cookie": cookie, "Cache-Control": "no-store" } });
}

export async function DELETE(request: Request) {
  return new Response(null, { status: 204, headers: { "Set-Cookie": clearResourceAccess(request), "Cache-Control": "no-store" } });
}
