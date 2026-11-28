import { openResource } from "@/lib/resources";
import { resourceStorageError, resourceStorageMode } from "@/lib/resource-access";
import { cloudDownloadUrl, resourceCloudError } from "@/lib/resource-cloud";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const storageError = resourceStorageError();
  if (storageError) return storageError;
  const { id } = await params;
  if (resourceStorageMode() === "supabase") {
    try {
      const url = await cloudDownloadUrl(id);
      if (!url) return Response.json({ error: "Archivo no encontrado." }, { status: 404 });
      return new Response(null, { status: 307, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
    } catch (error) {
      const response = resourceCloudError(error);
      if (response) return response;
      throw error;
    }
  }
  const file = await openResource(id);
  if (!file) return Response.json({ error: "Archivo no encontrado." }, { status: 404 });

  const name = encodeURIComponent(file.resource.name).replace(/[!'()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return new Response(file.body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(file.resource.size),
      "Content-Disposition": `attachment; filename*=UTF-8''${name}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
