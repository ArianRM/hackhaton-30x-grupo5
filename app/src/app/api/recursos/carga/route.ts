import { resourceAccessError, resourceStorageMode } from "@/lib/resource-access";
import { confirmCloudUpload, resourceCloudError, startCloudUpload } from "@/lib/resource-cloud";
import { isResourceId, isResourceName, MAX_RESOURCE_BYTES, MAX_RESOURCE_MB, parseResourceDetails, resourceExtension } from "@/lib/resource-formats";

export async function POST(request: Request) {
  const denied = resourceAccessError(request);
  if (denied) return denied;
  if (resourceStorageMode() !== "supabase") return Response.json({ error: "Supabase todavía no está configurado." }, { status: 503 });

  const body = await request.json().catch(() => null);
  const details = parseResourceDetails(body?.details);
  if (!isResourceName(body?.name) || !details || typeof body?.id !== "string" || !isResourceId(body.id) ||
      !Number.isInteger(body.size) || body.size < 0) {
    return Response.json({ error: "Completa la ficha y selecciona un archivo válido." }, { status: 400 });
  }
  if (!resourceExtension(body.name)) return Response.json({ error: "Formato no compatible." }, { status: 415 });
  if (body.size > MAX_RESOURCE_BYTES) return Response.json({ error: "El archivo supera el límite de " + MAX_RESOURCE_MB + " MB." }, { status: 413 });

  try {
    return Response.json(await startCloudUpload({ id: body.id, name: body.name, size: body.size, details }));
  } catch (error) {
    const response = resourceCloudError(error);
    if (response) return response;
    throw error;
  }
}

export async function PUT(request: Request) {
  const denied = resourceAccessError(request);
  if (denied) return denied;
  if (resourceStorageMode() !== "supabase") return Response.json({ error: "Supabase todavía no está configurado." }, { status: 503 });
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string" || !isResourceId(body.id)) return Response.json({ error: "Carga inválida." }, { status: 400 });

  try {
    return Response.json(await confirmCloudUpload(body.id), { status: 201 });
  } catch (error) {
    const response = resourceCloudError(error);
    if (response) return response;
    throw error;
  }
}
