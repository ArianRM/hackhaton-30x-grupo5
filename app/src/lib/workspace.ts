// Mycelium workspace modules. Add a module here and it shows up in onboarding, "Mi espacio" and the sidebar.

export type ModuleIcon = "brain" | "spark" | "file" | "map" | "coins" | "truck" | "people" | "megaphone" | "headset" | "cube";

export type WorkspaceModule = {
  id: string;
  name: string;
  icon: ModuleIcon;
  /** Short tagline under the name. */
  tag: string;
  /** What problem it solves. */
  problema: string;
  /** What the user gets from it. */
  utilidad: string;
  /** "activo" works today; "vista-previa" is shown and selectable but not built yet. */
  status: "activo" | "vista-previa";
  href?: string;
  /** Always on, featured. */
  principal?: boolean;
  /** Always on for everyone, but not the featured one. */
  incluido?: boolean;
  /** Areas (ids from lib/onboarding.ts) it is recommended for. */
  areas: string[];
  /** Words in the user's answers that also make it a recommendation. */
  señales?: RegExp;
  color: string;
};

export const WORKSPACE_MODULES: WorkspaceModule[] = [
  {
    id: "truffle",
    name: "Truffle",
    icon: "spark",
    tag: "Asistente comercial",
    problema: "Lo que se sabe de cada cliente vive en el WhatsApp, el correo o la memoria de una persona.",
    utilidad: "Prepara tus reuniones, retoma acuerdos y rescata cotizaciones olvidadas, con la fuente de cada dato.",
    status: "activo",
    href: "/preguntar",
    principal: true,
    areas: ["ventas"],
    color: "var(--decide)",
  },
  {
    id: "cerebro",
    name: "Cerebro",
    icon: "brain",
    tag: "Pregúntale a toda la organización",
    problema: "Para saber una política, un proceso o quién lleva qué, hay que preguntarle a alguien y esperar.",
    utilidad: "Responde cualquier pregunta sobre la organización, de cualquier área, con la fuente de cada dato.",
    status: "activo",
    href: "/cerebro",
    incluido: true,
    areas: [],
    color: "var(--accent-eyebrow)",
  },
  {
    id: "recursos",
    name: "Recursos",
    icon: "file",
    tag: "Documentos del equipo",
    problema: "Los documentos útiles quedan dispersos y nadie sabe cuál es la versión vigente.",
    utilidad: "Un lugar para subir presentaciones, listas y plantillas que Truffle puede citar.",
    status: "activo",
    href: "/recursos",
    areas: ["ventas", "marketing", "producto", "rrhh", "operaciones", "atencion"],
    señales: /document|presentaci|plantilla|archivo|propuesta/i,
    color: "var(--goal-3)",
  },
  {
    id: "mapa",
    name: "Mapa de información",
    icon: "map",
    tag: "Fuentes y permisos",
    problema: "No se ve qué información existe, de dónde viene ni quién puede verla.",
    utilidad: "Ves cada fuente conectada, los documentos, los candados y lo que falta.",
    status: "activo",
    href: "/mapa",
    areas: ["tecnologia", "operaciones", "finanzas"],
    señales: /permis|fuente|dato|orden|informaci/i,
    color: "var(--goal-2)",
  },
  {
    id: "cobranza",
    name: "Cobranza",
    icon: "coins",
    tag: "Cuentas por cobrar",
    problema: "Los atrasos de pago se descubren tarde y la conversación con el cliente queda en otra área.",
    utilidad: "Alertas de cuentas vencidas y un resumen de pagos para hablar con el cliente sin sorpresas.",
    status: "vista-previa",
    areas: ["finanzas", "ventas"],
    señales: /pago|cobr|factur|conciliar|presupuesto/i,
    color: "var(--status-warn)",
  },
  {
    id: "operaciones",
    name: "Operaciones",
    icon: "truck",
    tag: "Pedidos y entregas",
    problema: "Muestras, despachos e incidencias se pierden entre Slack y el correo.",
    utilidad: "Sigue cada pedido de punta a punta y avisa a Ventas cuando algo se atrasa.",
    status: "vista-previa",
    areas: ["operaciones", "atencion"],
    señales: /pedido|despacho|entrega|inventario|log[ií]stic|proveedor/i,
    color: "var(--laura)",
  },
  {
    id: "personas",
    name: "Personas",
    icon: "people",
    tag: "Equipo e incorporación",
    problema: "Quien llega nuevo tarda semanas en saber a quién preguntar y dónde está cada cosa.",
    utilidad: "Guías de bienvenida, políticas y traspasos de responsabilidades en un solo lugar.",
    status: "vista-previa",
    areas: ["rrhh"],
    señales: /contrat|selecci|incorpor|onboarding|n[oó]mina|vacacion|traspaso/i,
    color: "var(--goal-1)",
  },
  {
    id: "marketing",
    name: "Campañas",
    icon: "megaphone",
    tag: "Marketing",
    problema: "Lo que funciona en una campaña no llega a Ventas, y lo que oye Ventas no llega a Marketing.",
    utilidad: "Une campañas, contenido y comentarios de clientes para decidir qué comunicar.",
    status: "vista-previa",
    areas: ["marketing", "producto"],
    señales: /campa|contenido|redes|marca|anuncio|leads?/i,
    color: "var(--alt)",
  },
  {
    id: "atencion",
    name: "Atención",
    icon: "headset",
    tag: "Casos de clientes",
    problema: "Cada reclamo se resuelve desde cero, sin el historial del cliente.",
    utilidad: "Respuestas sugeridas con el contexto del cliente y seguimiento de cada caso.",
    status: "vista-previa",
    areas: ["atencion", "ventas"],
    señales: /reclam|ticket|soporte|cliente|respuesta/i,
    color: "var(--status-ok)",
  },
  {
    id: "producto",
    name: "Producto",
    icon: "cube",
    tag: "Ideas y prioridades",
    problema: "Lo que piden los clientes queda en conversaciones sueltas y nadie lo prioriza.",
    utilidad: "Junta pedidos y comentarios de clientes para decidir qué construir después.",
    status: "vista-previa",
    areas: ["producto", "tecnologia"],
    señales: /roadmap|priori|requisit|feature|funcionalidad|backlog/i,
    color: "var(--accent-eyebrow)",
  },
];

export const PRINCIPAL_ID = "truffle";

export function moduleById(id: string) {
  return WORKSPACE_MODULES.find((m) => m.id === id);
}

/** Why a module fits this user, or null. Recommendations never restrict the choice. */
export function recommendationReason(m: WorkspaceModule, area: string | undefined, text: string): string | null {
  if (m.principal) return "Módulo principal de Mycelium";
  if (m.incluido) return "Incluido para todos";
  if (area && m.areas.includes(area)) return "Recomendado para tu área";
  if (m.señales && m.señales.test(text)) return "Recomendado por lo que me contaste";
  return null;
}

/** Ids of the selected modules, always including the principal one. */
export function withPrincipal(ids: string[] | undefined): string[] {
  const fixed = WORKSPACE_MODULES.filter((m) => m.principal || m.incluido).map((m) => m.id);
  const valid = (ids ?? []).filter((id) => moduleById(id) && !fixed.includes(id));
  return [PRINCIPAL_ID, ...fixed.filter((id) => id !== PRINCIPAL_ID), ...valid];
}
