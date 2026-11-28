import { CLOUD_EDIT_LIMIT_MESSAGE, MAX_CLOUD_EDIT_BYTES, MAX_RESOURCE_BYTES, MAX_RESOURCE_MB, RESOURCE_VERSION_HEADER } from "@/lib/resource-formats";
import { resourceStorageError, resourceStorageMode } from "@/lib/resource-access";
import { resourceCloudError } from "@/lib/resource-cloud";
import { ResourceWordError } from "@/lib/resource-word";
import { getResourceText, ResourceEditConflict, ResourceNotText, ResourceTooLarge, updateResourceText } from "@/lib/resources";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = { error: "Archivo no encontrado." };
const TOO_LARGE = { error: `El archivo supera el límite de ${MAX_RESOURCE_MB} MB.` };

export async function GET(_request: Request, { params }: Context) {
  const storageError = resourceStorageError();
  if (storageError) return storageError;
  const { id } = await params;
  try {
    const resource = await getResourceText(id);
    if (!resource) return Response.json(NOT_FOUND, { status: 404 });
    // The editor's version tracks the stored file independently of HTTP compression and caching.
    const headers = { "Cache-Control": "no-store", [RESOURCE_VERSION_HEADER]: resource.version, ETag: resource.version };
    if (resource.paragraphs) return Response.json(resource.paragraphs, { headers });
    return new Response(new Blob([resource.text ?? ""]).stream(), {
      headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    const response = resourceCloudError(error);
    if (response) return response;
    if (error instanceof ResourceWordError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ResourceNotText) return Response.json({ error: error.message }, { status: 415 });
    throw error;
  }
}

export async function PUT(request: Request, { params }: Context) {
  const storageError = resourceStorageError();
  if (storageError) return storageError;
  const { id } = await params;
  const version = request.headers.get(RESOURCE_VERSION_HEADER) ?? request.headers.get("If-Match");
  if (!version) return Response.json({ error: "Abre el archivo en el editor antes de guardar." }, { status: 428 });
  if (resourceStorageMode() === "supabase" && Number(request.headers.get("Content-Length")) > MAX_CLOUD_EDIT_BYTES) {
    return Response.json({ error: CLOUD_EDIT_LIMIT_MESSAGE }, { status: 413 });
  }
  if (Number(request.headers.get("Content-Length")) > MAX_RESOURCE_BYTES) {
    return Response.json(TOO_LARGE, { status: 413 });
  }

  try {
    const resource = await updateResourceText(id, version, request.body);
    if (!resource) return Response.json(NOT_FOUND, { status: 404 });
    return Response.json(resource);
  } catch (error) {
    const response = resourceCloudError(error);
    if (response) return response;
    if (error instanceof ResourceWordError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ResourceNotText) return Response.json({ error: error.message }, { status: 415 });
    if (error instanceof ResourceTooLarge) return Response.json(TOO_LARGE, { status: 413 });
    if (error instanceof ResourceEditConflict) {
      return Response.json({ error: "Ya hay otra edición de este archivo. Copia tus cambios y vuelve a abrirlo antes de guardar." }, { status: 412 });
    }
    throw error;
  }
}
