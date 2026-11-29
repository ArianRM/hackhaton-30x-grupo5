import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cloudResourceConfig } from "./resource-access";
import { isResourceId, MAX_RESOURCE_BYTES, resourceExtension, type Resource, type ResourceDetails } from "./resource-formats";

const BUCKET = "recursos";
const TABLE = "recursos";
const PAGE_SIZE = 200;

type CloudRow = {
  id: string;
  name: string;
  size: number;
  details: NonNullable<Resource["details"]>;
  object_path: string;
  uploaded_at: string | null;
};

type Upload = Pick<CloudRow, "id" | "name" | "size"> & { details: ResourceDetails };

export class ResourceCloudError extends Error {
  constructor(message: string, readonly status: number = 502) {
    super(message);
  }
}

export function resourceCloudError(error: unknown) {
  return error instanceof ResourceCloudError ? Response.json({ error: error.message }, { status: error.status }) : null;
}

let client: SupabaseClient | undefined;

function storage() {
  const config = cloudResourceConfig();
  if (!config) throw new ResourceCloudError("Supabase todavía no está configurado para Recursos.", 503);
  client ??= createClient(config.url, config.secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return { db: client, bucket: client.storage.from(BUCKET), config };
}

function asResource(row: CloudRow): Resource {
  if (!row.uploaded_at) throw new ResourceCloudError("El archivo todavía no terminó de subirse.", 409);
  return { id: row.id, name: row.name, size: row.size, details: row.details, uploadedAt: row.uploaded_at };
}

async function findCloudRow(id: string) {
  if (!isResourceId(id)) return null;
  const { db } = storage();
  const { data, error } = await db.from(TABLE).select().eq("id", id).maybeSingle();
  if (error) throw new ResourceCloudError("No se pudo consultar la ficha en Supabase.");
  return data as CloudRow | null;
}

export async function listCloudResources() {
  const { db } = storage();
  const rows: Resource[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await db.from(TABLE).select().not("uploaded_at", "is", null)
      .order("uploaded_at", { ascending: false }).order("id").range(offset, offset + PAGE_SIZE - 1);
    if (error) throw new ResourceCloudError("No se pudo cargar la lista de Recursos desde Supabase.");
    rows.push(...(data as CloudRow[]).map(asResource));
    if (data.length < PAGE_SIZE) return rows;
  }
}

async function confirmRow(row: CloudRow) {
  if (row.uploaded_at) return asResource(row);
  const { db, bucket } = storage();
  const { data, error } = await bucket.info(row.object_path);
  if (error) {
    if (error.status === 404 || error.statusCode === "404" || error.statusCode === "NoSuchKey") return null;
    throw new ResourceCloudError("No se pudo verificar la carga en Supabase.");
  }
  if (!data || data.size !== row.size || data.size > MAX_RESOURCE_BYTES) {
    throw new ResourceCloudError("El tamaño guardado no coincide con el archivo seleccionado.", 409);
  }
  const result = await db.from(TABLE).update({ uploaded_at: new Date().toISOString() })
    .eq("id", row.id).is("uploaded_at", null).select().maybeSingle();
  if (result.error) throw new ResourceCloudError("El archivo llegó a Supabase, pero su ficha no se pudo publicar.");
  if (result.data) return asResource(result.data as CloudRow);

  const published = await findCloudRow(row.id);
  return published?.uploaded_at ? asResource(published) : null;
}

export async function startCloudUpload(upload: Upload) {
  const { db, bucket, config } = storage();
  const objectPath = upload.id + "/original." + resourceExtension(upload.name);
  const { error } = await db.from(TABLE).upsert({ ...upload, object_path: objectPath }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw new ResourceCloudError("No se pudo preparar la ficha de carga en Supabase.");
  const row = await findCloudRow(upload.id);
  if (!row || row.name !== upload.name || row.size !== upload.size) {
    throw new ResourceCloudError("La carga no coincide con el archivo. Vuelve a seleccionarlo.", 409);
  }
  if (row.uploaded_at) return { resource: asResource(row) };

  const update = await db.from(TABLE).update({ details: upload.details }).eq("id", row.id).is("uploaded_at", null)
    .select().maybeSingle();
  if (update.error) throw new ResourceCloudError("No se pudo actualizar la ficha de carga.");
  const resource = await confirmRow((update.data ?? row) as CloudRow);
  if (resource) return { resource };

  const signed = await bucket.createSignedUploadUrl(row.object_path);
  if (!signed.data || signed.error) throw new ResourceCloudError("No se pudo autorizar la carga en Supabase.");
  const endpoint = new URL("/storage/v1/upload/resumable/sign", config.url);
  if (/^[^.]+\.supabase\.co$/.test(endpoint.hostname)) {
    endpoint.hostname = endpoint.hostname.replace(".supabase.co", ".storage.supabase.co");
  }
  return {
    upload: {
      id: row.id,
      bucket: BUCKET,
      objectPath: row.object_path,
      endpoint: endpoint.toString(),
      signedUrl: signed.data.signedUrl,
      token: signed.data.token,
      publishableKey: config.publishable,
    },
  };
}

export async function confirmCloudUpload(id: string) {
  const row = await findCloudRow(id);
  if (!row) throw new ResourceCloudError("No se encontró esa carga.", 404);
  const resource = await confirmRow(row);
  if (!resource) throw new ResourceCloudError("Supabase todavía está completando la carga. Intenta guardar nuevamente.", 409);
  return resource;
}

export async function cloudDownloadUrl(id: string) {
  const row = await findCloudRow(id);
  if (!row?.uploaded_at) return null;
  const { data, error } = await storage().bucket.createSignedUrl(row.object_path, 60);
  if (!data || error) throw new ResourceCloudError("No se pudo generar la descarga en Supabase.");
  const url = new URL(data.signedUrl);
  url.searchParams.set("download", row.name);
  return url.toString();
}

export async function openCloudResource(id: string) {
  const row = await findCloudRow(id);
  if (!row?.uploaded_at) return null;
  const { data, error } = await storage().bucket.download(row.object_path);
  if (!data || error) throw new ResourceCloudError("No se pudo leer el archivo guardado en Supabase.");
  return { resource: asResource(row), body: data.stream(), objectPath: row.object_path };
}

export async function replaceCloudResource(resource: Resource, previousPath: string, bytes: Buffer) {
  const { db, bucket } = storage();
  const next = resource.id + "/" + randomUUID() + "." + resourceExtension(resource.name);
  const { error } = await bucket.upload(next, bytes, { contentType: "application/octet-stream", cacheControl: "60" });
  if (error) throw new ResourceCloudError("No se pudo guardar la edición en Supabase.");
  const result = await db.from(TABLE).update({ object_path: next, size: bytes.length })
    .eq("id", resource.id).eq("object_path", previousPath).select().maybeSingle();
  if (result.error) {
    const current = await findCloudRow(resource.id);
    if (current?.object_path === next) return asResource(current);
    await bucket.remove([next]);
    throw new ResourceCloudError("No se pudo actualizar la ficha con la nueva versión del archivo.");
  }
  if (!result.data) {
    await bucket.remove([next]);
    throw new ResourceCloudError("Ya hay otra edición del archivo. Vuelve a abrirlo antes de guardar.", 412);
  }
  await bucket.remove([previousPath]);
  return asResource(result.data as CloudRow);
}
