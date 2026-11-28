import { MAX_RESOURCE_BYTES, MAX_RESOURCE_MB } from "@/lib/resource-formats";
import { ResourceWordError } from "@/lib/resource-word";
import { getResourceText, ResourceEditConflict, ResourceNotText, ResourceTooLarge, updateResourceText } from "@/lib/resources";

type Context = { params: Promise<{ id: string }> };
const NOT_FOUND = { error: "Archivo no encontrado." };
const TOO_LARGE = { error: `El archivo supera el límite de ${MAX_RESOURCE_MB} MB.` };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  try {
    const resource = await getResourceText(id);
    if (!resource) return Response.json(NOT_FOUND, { status: 404 });
    const headers = { "Cache-Control": "no-store", ETag: resource.version };
    if (resource.paragraphs) return Response.json(resource.paragraphs, { headers });
    return new Response(resource.text, {
      headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    if (error instanceof ResourceWordError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ResourceNotText) return Response.json({ error: error.message }, { status: 415 });
    throw error;
  }
}

export async function PUT(request: Request, { params }: Context) {
  const { id } = await params;
  const version = request.headers.get("If-Match");
  if (!version) return Response.json({ error: "Abre el archivo en el editor antes de guardar." }, { status: 428 });
  if (Number(request.headers.get("Content-Length")) > MAX_RESOURCE_BYTES) {
    return Response.json(TOO_LARGE, { status: 413 });
  }

  try {
    const resource = await updateResourceText(id, version, request.body);
    if (!resource) return Response.json(NOT_FOUND, { status: 404 });
    return Response.json(resource);
  } catch (error) {
    if (error instanceof ResourceWordError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof ResourceNotText) return Response.json({ error: error.message }, { status: 415 });
    if (error instanceof ResourceTooLarge) return Response.json(TOO_LARGE, { status: 413 });
    if (error instanceof ResourceEditConflict) {
      return Response.json({ error: "Ya hay otra edición de este archivo. Copia tus cambios y vuelve a abrirlo antes de guardar." }, { status: 412 });
    }
    throw error;
  }
}
