// "¿Por dónde podemos empezar?": 2–3 first steps built from the onboarding answers and the sources the user authorized.
// Each one points to something Mycelium can answer today (a case or a Cerebro question). Nothing here names
// clients, documents or pending items: the answer comes later, from the sources, with their citations.

import { areaById, firstAnswer, reemplaza, type Answers, type Ruta } from "./onboarding";
import type { SourceId } from "./sources";

export type Reco = {
  id: string;
  title: string;
  desc: string;
  href: string;
  /** Present when it cannot work with the authorized sources. */
  blocked?: string;
};

type Ctx = { area: string; areaId: string };

type Def = {
  id: string;
  title: string;
  desc: string;
  href: (ctx: Ctx) => string;
  /** Needs at least one of these sources. Omit when it only uses organizacion/ and memoria/ (always available). */
  needs?: SourceId[];
  /** Words in the user's priorities that move it up. */
  match?: RegExp;
};

const CONVERSACIONES: SourceId[] = ["whatsapp", "gmail", "llamadas"];
const SOURCE_NAMES: Record<SourceId, string> = { whatsapp: "WhatsApp", gmail: "Gmail", drive: "Drive", slack: "Slack", calendario: "Calendar", llamadas: "Llamadas", reishi: "Reishi" };
const cerebro = (q: string) => `/cerebro?q=${encodeURIComponent(q)}`;

const D: Record<string, Def> = {
  equipo: { id: "equipo", title: "Conoce a tu equipo", desc: "Quién es quién, a quién acudir para cada cosa y cómo se coordinan las áreas.", href: ({ area }) => cerebro(`Soy nuevo en ${area}. ¿Quién es quién y a quién acudo para cada cosa?`), match: /equipo|coordin|personas/i },
  procesos: { id: "procesos", title: "Aprende cómo se trabaja aquí", desc: "Los procesos y políticas que tocan a tu área, explicados con su fuente.", href: ({ area }) => cerebro(`¿Qué procesos y políticas de la empresa involucran a ${area}?`), match: /proceso|pol[ií]tica|procedimiento/i },
  objetivos: { id: "objetivos", title: "Entiende las metas de tu área", desc: "Los objetivos del año, cómo se miden y cuánto se ha avanzado.", href: ({ area }) => cerebro(`¿Cuáles son los objetivos de ${area} este año y cómo vamos?`), match: /objetivo|meta|resultado|decisi/i },
  buscar: { id: "buscar", title: "Encuentra información clave", desc: "Pregúntale al Cerebro por documentos, procesos y referencias de tu equipo.", href: () => "/cerebro", match: /buscar|encontrar|informaci[oó]n|dispers/i },

  traspasoVentas: { id: "traspaso", title: "Retoma lo que dejó tu antecesor", desc: "Antecedentes, conversaciones, acuerdos y pendientes de las cuentas que recibes.", href: () => "/preguntar?caso=traspaso", needs: CONVERSACIONES },
  traspaso: { id: "traspaso", title: "Retoma lo que dejó tu antecesor", desc: "Acuerdos, conversaciones y pendientes del puesto anterior que estén autorizados.", href: () => cerebro("Estoy asumiendo funciones de otra persona. ¿Qué acuerdos y pendientes quedaron abiertos y con quién?"), needs: CONVERSACIONES },

  cartera: { id: "cartera", title: "Conoce tu cartera de clientes", desc: "Encuentra antecedentes, conversaciones y acuerdos disponibles de tus clientes.", href: () => "/clientes", match: /cliente|cartera|conocer/i },
  pendientes: { id: "pendientes", title: "Retoma pendientes", desc: "Identifica acuerdos y tareas que necesitan seguimiento.", href: () => "/preguntar?caso=retomar", needs: CONVERSACIONES, match: /retomar|pendiente|acuerdo|seguimiento|perder/i },
  preparar: { id: "preparar", title: "Prepara tu próxima reunión", desc: "Lo que pidió el cliente, el precio y el estado de la cuenta, antes de negociar.", href: () => "/preguntar?caso=preparar", needs: ["calendario"], match: /reuni[oó]n|negoci|preparar/i },
  rescatar: { id: "rescatar", title: "Rescata oportunidades", desc: "Cotizaciones que no cerraron y por qué vale la pena escribir hoy.", href: () => "/preguntar?caso=rescatar", needs: ["drive"], match: /rescatar|reactivar|cotizaci|oportunidad|cerrar m[aá]s/i },

  cuentas: { id: "cuentas", title: "Revisa el estado de las cuentas", desc: "Qué clientes están al día y cuáles necesitan seguimiento de cobranza.", href: () => cerebro("¿Qué clientes tienen la cuenta atrasada y qué dicen las políticas de crédito?"), needs: ["reishi"], match: /cobr|pago|moros|cuenta/i },
  procFinanzas: { id: "procFinanzas", title: "Consulta los procedimientos de Finanzas", desc: "Cobranza, crédito a clientes, aprobación de descuentos y gastos.", href: () => cerebro("¿Cómo funcionan la cobranza, el crédito a clientes y la aprobación de descuentos?"), match: /procedimiento|factur|concilia|reporte/i },
  antecedentes: { id: "antecedentes", title: "Recupera antecedentes de un cliente", desc: "Historial, acuerdos y conversaciones de un cliente antes de responder.", href: () => "/clientes", needs: CONVERSACIONES, match: /antecedente|historial|consulta/i },

  incorporacion: { id: "incorporacion", title: "Repasa el proceso de incorporación", desc: "Contrato, accesos e inducción: cómo se recibe a una persona nueva.", href: () => cerebro("¿Cómo es el proceso de incorporación de una persona nueva?"), match: /incorpor|bienvenida|onboarding|selecci/i },
  politicasPersonas: { id: "politicasPersonas", title: "Responde con las políticas a mano", desc: "Vacaciones, permisos, horario y gastos, con la fuente de cada regla.", href: () => cerebro("Resúmeme las políticas de vacaciones, permisos, horario y gastos."), match: /pregunta|consulta|vacacion|pol[ií]tica/i },

  clientesDicen: { id: "clientesDicen", title: "Escucha lo que dicen los clientes", desc: "Lo que piden y preguntan los clientes en sus conversaciones con Ventas.", href: () => cerebro("¿Qué están pidiendo y preguntando los clientes últimamente?"), needs: CONVERSACIONES, match: /cliente|mensaje|contenido|leads?/i },
  catalogo: { id: "catalogo", title: "Conoce el catálogo", desc: "Qué vende la empresa, a quién y con qué precios de lista.", href: () => cerebro("¿Qué vende Andina, a qué tipo de clientes y cómo se fijan los precios?"), match: /producto|marca|campa/i },

  despachos: { id: "despachos", title: "Consulta los procedimientos operativos", desc: "De la cotización al despacho, muestras y tiempos comprometidos.", href: () => cerebro("¿Cómo es el proceso desde la cotización hasta el despacho, y cómo se piden muestras?"), match: /despacho|pedido|entrega|muestra|procedimiento/i },
  incidencias: { id: "incidencias", title: "Recupera avisos e incidencias", desc: "Lo que Operaciones ha informado sobre muestras, despachos y problemas.", href: () => cerebro("¿Qué avisos o incidencias de Operaciones hay recientes?"), needs: ["slack"], match: /incidencia|problema|aviso|ventas/i },

  reclamos: { id: "reclamos", title: "Aprende a gestionar reclamos", desc: "Quién resuelve cada caso y en cuánto tiempo hay que responder.", href: () => cerebro("¿Cómo se gestiona un reclamo de cliente y en qué plazo?"), match: /reclam|caso|respuesta|soporte/i },
};

/** Area-specific steps, in default order. Areas without an entry use the general ones. */
const POR_AREA: Record<string, string[]> = {
  ventas: ["cartera", "pendientes", "preparar", "buscar", "rescatar"],
  finanzas: ["cuentas", "procFinanzas", "antecedentes"],
  rrhh: ["incorporacion", "politicasPersonas", "procesos"],
  marketing: ["clientesDicen", "catalogo", "objetivos"],
  operaciones: ["despachos", "incidencias", "objetivos"],
  atencion: ["reclamos", "antecedentes", "despachos"],
  producto: ["clientesDicen", "objetivos", "procesos"],
  tecnologia: ["procesos", "objetivos", "buscar"],
};

export type Situacion = "reemplazo" | "nuevo" | "actual";

export function situacionDe(ruta: Ruta | undefined, a: Answers): Situacion {
  if (reemplaza(a)) return "reemplazo";
  return ruta === "nuevo" ? "nuevo" : "actual";
}

export const SITUACION_LABEL: Record<Situacion, string> = {
  reemplazo: "Reemplaza a otra persona",
  nuevo: "Nuevo en la empresa",
  actual: "Ya trabaja en la empresa",
};

/** The user's main priority: the first thing they picked as objective, expectation or task to improve. */
export function prioridadDe(a: Answers): string {
  return firstAnswer(a, "objetivos") || firstAnswer(a, "expectativa") || firstAnswer(a, "optimizar");
}

export function recommendations(ruta: Ruta | undefined, a: Answers, fuentes: SourceId[]): Reco[] {
  const areaId = firstAnswer(a, "area");
  const ctx: Ctx = { areaId, area: areaById(areaId)?.label ?? (areaId || "tu área") };
  const sit = situacionDe(ruta, a);
  const priorities = [a.objetivos, a.expectativa, a.optimizar, a.responsabilidades, a.funciones].flat().filter(Boolean).join(" ");
  const area = POR_AREA[areaId] ?? ["procesos", "objetivos", "buscar"];

  // Order by situation: replacing someone → recover; new → get to know the place; already there → their work first.
  const base =
    sit === "reemplazo" ? [areaId === "ventas" ? "traspasoVentas" : "traspaso", ...area, "equipo"]
    : sit === "nuevo" ? ["equipo", "procesos", ...area]
    : [...area, "buscar"];
  // The user's own priority moves its match up, keeping the situation's first pick in place.
  const [lead, ...others] = [...new Set(base)];
  const boosted = [...others].sort((x, y) => Number(!!D[y].match?.test(priorities)) - Number(!!D[x].match?.test(priorities)));

  const out: Reco[] = [];
  for (const id of [lead, ...boosted]) {
    const d = D[id];
    const ok = !d.needs || d.needs.some((s) => fuentes.includes(s));
    // Unavailable steps are skipped, except recovering a predecessor's work, which is shown with what it needs.
    if (!ok && !(sit === "reemplazo" && id === lead)) continue;
    if (out.some((r) => r.id === d.id)) continue;
    out.push({
      id: d.id, title: d.title, desc: d.desc, href: d.href(ctx),
      blocked: ok ? undefined : `Necesita que autorices ${d.needs!.map((s) => SOURCE_NAMES[s]).join(", ")}. Sin esas fuentes no tengo información que recuperar.`,
    });
    if (out.length === 3) break;
  }
  return out;
}
