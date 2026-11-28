// Shared between client and server: the "sources" a seller connects in onboarding.
// In this prototype each source is a folder (or file) of example data under brain/.

export type SourceId = "crm" | "reuniones" | "correos" | "propuestas" | "calendario";

export type SourceDef = {
  id: SourceId;
  name: string; // what a seller would call it
  realWorld: string; // the real tool it stands for
  path: string; // folder or file inside brain/
  description: string;
};

export const SOURCES: SourceDef[] = [
  { id: "crm", name: "CRM", realWorld: "Salesforce, HubSpot, Pipedrive", path: "crm", description: "Clientes, contactos y oportunidades" },
  { id: "correos", name: "Correo", realWorld: "Gmail, Outlook", path: "correos", description: "Correos con clientes" },
  { id: "calendario", name: "Calendario", realWorld: "Google Calendar, Outlook", path: "calendario.md", description: "Próximas reuniones y asistentes" },
  { id: "reuniones", name: "Notas de reunión", realWorld: "Notion, Granola, Word", path: "reuniones", description: "Resúmenes, acuerdos y pendientes" },
  { id: "propuestas", name: "Propuestas", realWorld: "SharePoint, Google Drive", path: "propuestas", description: "Versiones, montos y estado" },
];

// Always readable: rules, catalog, skills and the team's corrections.
export const ALWAYS_ON = ["CLAUDE.md", "catalogo.md", "memoria", ".claude"];

export function sourceForPath(rel: string): SourceDef | undefined {
  const p = rel.replace(/\\/g, "/");
  return SOURCES.find((s) => p === s.path || p.startsWith(s.path + "/"));
}
