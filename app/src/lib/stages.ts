// Sales stages shown as deal progress (shared by server and client code).
export const STAGES = ["Prospecto", "Propuesta", "Negociación", "Cliente"] as const;

/** URL-safe id for a company name: "Clínica Horizonte" → "clinica-horizonte". */
export const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
