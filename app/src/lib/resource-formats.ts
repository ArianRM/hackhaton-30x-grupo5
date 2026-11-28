const EXTENSIONS = ["pdf", "md", "markdown", "txt", "ppt", "pptx", "doc", "docx"] as const;

export const RESOURCE_ACCEPT = EXTENSIONS.map((extension) => `.${extension}`).join(",");
export const MAX_RESOURCE_MB = 25;
export const MAX_RESOURCE_BYTES = MAX_RESOURCE_MB * 1_000_000;
export const RESOURCE_TITLE_LIMIT = 120;
export const RESOURCE_DESCRIPTION_LIMIT = 500;
export const RESOURCE_DOCUMENT_TYPES = ["Propuesta", "Catálogo", "Minuta", "Informe", "Guía", "Otro"] as const;
export const RESOURCE_CATEGORIES = ["Prospección", "Seguimiento", "Preparación"] as const;
export const RESOURCE_CATEGORY_BY_CASE = { prospectar: "Prospección", estado: "Seguimiento", preparar: "Preparación" } as const;
const RESOURCE_DOWNLOAD = /^\/api\/recursos\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export function isResourceDownload(path: string) {
  return RESOURCE_DOWNLOAD.test(path);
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
  details?: ResourceDescription & { category?: ResourceCategory };
};

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

type ResourceDescription = {
  title: string;
  documentType: (typeof RESOURCE_DOCUMENT_TYPES)[number];
  description: string;
};

export type ResourceDetails = ResourceDescription & { category: ResourceCategory };

export function parseResourceDetails(input: unknown): ResourceDetails | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const fields = input as Record<string, unknown>;
  const title = typeof fields.title === "string" ? fields.title.trim() : "";
  const description = typeof fields.description === "string" ? fields.description.trim() : "";
  const documentType = RESOURCE_DOCUMENT_TYPES.find((type) => type === fields.documentType);
  const category = RESOURCE_CATEGORIES.find((option) => option === fields.category);
  if (!title || title.length > RESOURCE_TITLE_LIMIT || !description || description.length > RESOURCE_DESCRIPTION_LIMIT || !documentType || !category) {
    return null;
  }

  return { title, documentType, description, category };
}
