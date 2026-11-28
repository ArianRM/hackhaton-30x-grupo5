import type { Resource, ResourceDetails } from "./resource-formats";

type CloudTicket = {
  id: string;
  bucket: string;
  objectPath: string;
  endpoint: string;
  signedUrl: string;
  token: string;
  publishableKey: string;
};

async function result<T>(response: Response, fallback: string): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? fallback);
  return data as T;
}

async function sendToSupabase(file: File, ticket: CloudTicket, progress: (percent: number) => void) {
  if (file.size <= 6_000_000) {
    const form = new FormData();
    form.append("cacheControl", "60");
    form.append("", file);
    const response = await fetch(ticket.signedUrl, {
      method: "PUT",
      headers: { apikey: ticket.publishableKey, "x-upsert": "false" },
      body: form,
    });
    if (!response.ok) throw new Error("Supabase no pudo recibir el archivo. Intenta de nuevo.");
    progress(100);
    return;
  }

  const { Upload } = await import("tus-js-client");
  await new Promise<void>((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint: ticket.endpoint,
      headers: { apikey: ticket.publishableKey, "x-signature": ticket.token },
      metadata: { bucketName: ticket.bucket, objectName: ticket.objectPath, contentType: file.type || "application/octet-stream", cacheControl: "60" },
      chunkSize: 6 * 1024 * 1024,
      uploadDataDuringCreation: true,
      retryDelays: [0, 1000, 3000, 5000],
      fingerprint: async () => "mycelium-recursos-" + ticket.id,
      removeFingerprintOnSuccess: true,
      onProgress: (sent, total) => progress(Math.floor((sent / total) * 100)),
      onError: () => reject(new Error("Se interrumpió la carga. Pulsa Guardar y subir para reanudarla.")),
      onSuccess: () => resolve(),
    });
    void upload.findPreviousUploads().then((previous) => {
      if (previous[0]) upload.resumeFromPreviousUpload(previous[0]);
    }).catch(() => {}).finally(() => upload.start());
  });
}

export async function uploadResourceFile(
  file: File,
  details: ResourceDetails,
  cloud: { id: string; progress: (percent: number) => void } | null,
) {
  if (!cloud) {
    return result<Resource>(await fetch("/api/recursos", {
      method: "POST",
      headers: {
        "X-Resource-Name": encodeURIComponent(file.name),
        "X-Resource-Details": encodeURIComponent(JSON.stringify(details)),
      },
      body: file,
    }), "No se pudo guardar el archivo.");
  }

  const headers = { "Content-Type": "application/json" };
  const prepared = await result<{ upload: CloudTicket } | { resource: Resource }>(await fetch("/api/recursos/carga", {
    method: "POST", headers, body: JSON.stringify({ id: cloud.id, name: file.name, size: file.size, details }),
  }), "No se pudo preparar la carga.");
  if ("resource" in prepared) return prepared.resource;

  await sendToSupabase(file, prepared.upload, cloud.progress);
  return result<Resource>(await fetch("/api/recursos/carga", {
    method: "PUT", headers, body: JSON.stringify({ id: cloud.id }),
  }), "No se pudo confirmar la carga.");
}
