const EXTENSIONS = ["pdf", "md", "markdown", "txt", "ppt", "pptx", "doc", "docx"] as const;

export const RESOURCE_ACCEPT = EXTENSIONS.map((extension) => `.${extension}`).join(",");
export const MAX_RESOURCE_MB = 25;
export const MAX_RESOURCE_BYTES = MAX_RESOURCE_MB * 1_000_000;
export const MAX_CLOUD_EDIT_BYTES = 4_000_000;
export const RESOURCE_VERSION_HEADER = "X-Resource-Version";
export const CLOUD_EDIT_LIMIT_MESSAGE = "En Vercel, el editor puede guardar hasta 4 MB de texto. Puedes subir los archivos más grandes desde Recursos.";
export const RESOURCE_TITLE_LIMIT = 120;
export const RESOURCE_DESCRIPTION_LIMIT = 500;
export const RESOURCE_TAG_LIMIT = 80;
export const RESOURCE_DOCUMENT_TYPES = ["Propuesta", "Catálogo", "Minuta", "Informe", "Guía", "Otro"] as const;
export const RESOURCE_TAG_SUGGESTIONS = ["Prospección", "Seguimiento", "Preparación"] as const;
const RESOURCE_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const DOWNLOAD_PREFIX = "/api/recursos/";

export function isResourceId(id: string) {
  return RESOURCE_ID.test(id);
}

export function isResourceDownload(path: string) {
  return path.startsWith(DOWNLOAD_PREFIX) && isResourceId(path.slice(DOWNLOAD_PREFIX.length));
}

export function isResourceName(name: unknown): name is string {
  return typeof name === "string" && name.length > 0 && name.length <= 255 && !/[<>:"/\\|?*\p{Cc}]/u.test(name);
}

export function resourceExtension(name: string) {
  const dot = name.lastIndexOf(".");
  if (dot <= 0) return undefined;
  const extension = name.slice(dot + 1).toLowerCase();
  return EXTENSIONS.find((allowed) => allowed === extension);
}

export function isEditableResource(name: string) {
  const extension = resourceExtension(name);
  return extension === "txt" || extension === "md" || extension === "markdown" || extension === "doc";
}

export type WordParagraph = { index: number; text: string; editable: boolean };

export type Resource = {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  details?: ResourceDescription & { tag?: string; category?: string };
};

type ResourceDescription = {
  title: string;
  documentType: (typeof RESOURCE_DOCUMENT_TYPES)[number];
  description: string;
};

export type ResourceDetails = ResourceDescription & { tag: string };

export function resourceTag(details: Resource["details"]) {
  const tag = details?.tag ?? details?.category;
  return typeof tag === "string" ? tag.trim() || undefined : undefined;
}

export function parseResourceDetails(input: unknown): ResourceDetails | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const fields = input as Record<string, unknown>;
  const title = typeof fields.title === "string" ? fields.title.trim() : "";
  const description = typeof fields.description === "string" ? fields.description.trim() : "";
  const documentType = RESOURCE_DOCUMENT_TYPES.find((type) => type === fields.documentType);
  const rawTag = fields.tag ?? fields.category;
  const tag = typeof rawTag === "string" ? rawTag.trim() : "";
  if (!title || title.length > RESOURCE_TITLE_LIMIT || !description || description.length > RESOURCE_DESCRIPTION_LIMIT || !documentType ||
      !tag || tag.length > RESOURCE_TAG_LIMIT || /\p{Cc}/u.test(tag)) {
    return null;
  }

  return { title, documentType, description, tag };
}
