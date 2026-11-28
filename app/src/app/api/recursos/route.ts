import { connection } from "next/server";
import { isResourceName, MAX_RESOURCE_BYTES, MAX_RESOURCE_MB, parseResourceDetails, resourceExtension } from "@/lib/resource-formats";
import { listResources, ResourceTooLarge, saveResource } from "@/lib/resources";
import { resourceStorageError, resourceStorageMode } from "@/lib/resource-access";
import { resourceCloudError } from "@/lib/resource-cloud";

const TOO_LARGE = { error: `El archivo supera el límite de ${MAX_RESOURCE_MB} MB.` };
const INVALID_DETAILS = { error: "Completa el título, el tipo, la descripción y la categoría del documento." };

export async function GET() {
  await connection();
  const storageError = resourceStorageError();
  if (storageError) return storageError;
  try {
    return Response.json(await listResources(), {
      headers: { "Cache-Control": "no-store", "X-Resource-Storage": resourceStorageMode() },
    });
  } catch (error) {
    const response = resourceCloudError(error);
    if (response) return response;
    throw error;
  }
}

export async function POST(request: Request) {
  const storageError = resourceStorageError();
  if (storageError) return storageError;
  if (resourceStorageMode() === "supabase") {
    return Response.json({ error: "Usa la carga directa a Supabase." }, { status: 400 });
  }
  let name: string;
  try {
    name = decodeURIComponent(request.headers.get("X-Resource-Name") ?? "");
  } catch {
    return Response.json({ error: "El nombre del archivo no es válido." }, { status: 400 });
  }
  if (!request.body || !isResourceName(name)) {
    return Response.json({ error: "Selecciona un archivo con un nombre válido." }, { status: 400 });
  }
  if (!resourceExtension(name)) {
    return Response.json({ error: "El formato del archivo no es compatible." }, { status: 415 });
  }
  if (Number(request.headers.get("Content-Length")) > MAX_RESOURCE_BYTES) {
    return Response.json(TOO_LARGE, { status: 413 });
  }

  let fields: unknown;
  try {
    fields = JSON.parse(decodeURIComponent(request.headers.get("X-Resource-Details") ?? ""));
  } catch {
    return Response.json(INVALID_DETAILS, { status: 400 });
  }
  const details = parseResourceDetails(fields);
  if (!details) return Response.json(INVALID_DETAILS, { status: 400 });

  try {
    return Response.json(await saveResource(name, details, request.body), { status: 201 });
  } catch (error) {
    if (error instanceof ResourceTooLarge) return Response.json(TOO_LARGE, { status: 413 });
    throw error;
  }
}
