// First-run onboarding: areas, the two routes and their adaptive questions, the saved draft and the profile it builds.
// To add an area, add it to AREAS (and, if you want, its own suggestions). To add a question, add a Step to a route.

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Profile } from "./profile";
import type { SourceId } from "./sources";
import { withPrincipal } from "./workspace";

export type Ruta = "nuevo" | "actual";
export type Answers = Record<string, string[]>;

type Suggestions = Partial<Record<
  "puesto" | "equipo" | "responsabilidades" | "funciones" | "objetivos" | "herramientas" | "interacciones" | "optimizar" | "expectativa",
  string[]
>>;

export type AreaDef = { id: string; label: string; hint: string; s: Suggestions };

const COMMON: Required<Suggestions> = {
  puesto: ["Analista", "Coordinador/a", "Especialista", "Jefe/a de área", "Gerente"],
  equipo: ["Equipo de mi área", "Equipo de proyectos", "Equipo regional", "Trabajo solo/a"],
  responsabilidades: ["Coordinar con otras áreas", "Preparar reportes", "Atender solicitudes", "Hacer seguimiento de pendientes"],
  funciones: ["Reuniones", "Responder correos y mensajes", "Revisar documentos", "Actualizar planillas"],
  objetivos: ["Ordenar mi información", "Ahorrar tiempo en tareas repetitivas", "No perder pendientes", "Tomar mejores decisiones"],
  herramientas: ["Gmail", "Google Drive", "Google Calendar", "WhatsApp", "Slack", "Excel", "Teams", "Notion"],
  interacciones: ["Ventas", "Finanzas", "Operaciones", "Marketing", "Mi jefatura", "Clientes", "Proveedores"],
  optimizar: ["Buscar información dispersa", "Escribir correos y respuestas", "Preparar reuniones", "Hacer resúmenes", "Hacer seguimiento"],
  expectativa: ["Encontrar información rápido", "Prepararme antes de reunirme", "Que no se me pase nada", "Automatizar lo repetitivo"],
};

export const AREAS: AreaDef[] = [
  {
    id: "ventas", label: "Ventas y Comercial", hint: "Clientes, cotizaciones, negociaciones",
    s: {
      puesto: ["Ejecutivo/a comercial", "Key account manager", "Preventa", "Jefe/a comercial", "Gerente de ventas"],
      equipo: ["Ventas en terreno", "Cuentas clave", "Ventas internas", "Canal distribuidores"],
      responsabilidades: ["Llevar una cartera de clientes", "Cotizar y negociar", "Conseguir clientes nuevos", "Cumplir la meta de ventas"],
      funciones: ["Reuniones con clientes", "Enviar cotizaciones", "Seguir acuerdos", "Responder WhatsApp de clientes", "Actualizar el pipeline"],
      objetivos: ["Cerrar más ventas", "No perder acuerdos", "Negociar sin depender de otra persona", "Reactivar clientes"],
      herramientas: ["WhatsApp", "Gmail", "Google Drive", "Google Calendar", "Grabador de llamadas", "Slack", "Reishi", "HubSpot", "Excel"],
      interacciones: ["Clientes", "Operaciones", "Finanzas", "Marketing", "Mi jefatura"],
      optimizar: ["Llegar a las negociaciones con el briefing listo", "Dar seguimiento a lo que acordó otra persona", "Reactivar cotizaciones sin cierre", "Escribir seguimientos"],
      expectativa: ["Prepararme antes de cada reunión", "Saber qué se acordó con cada cliente", "Encontrar oportunidades olvidadas"],
    },
  },
  {
    id: "finanzas", label: "Finanzas y Administración", hint: "Pagos, facturación, presupuesto",
    s: {
      puesto: ["Analista financiero/a", "Contador/a", "Tesorero/a", "Jefe/a de administración", "Controller"],
      responsabilidades: ["Cobranza", "Facturación", "Pagos a proveedores", "Presupuesto y reportes"],
      funciones: ["Conciliar pagos", "Emitir facturas", "Revisar cuentas vencidas", "Preparar reportes"],
      objetivos: ["Reducir la morosidad", "Cerrar el mes a tiempo", "Tener reportes confiables"],
      herramientas: ["Excel", "Reishi", "Gmail", "Google Drive", "ERP / SAP", "Slack"],
      optimizar: ["Conciliar pagos", "Avisar atrasos a Ventas", "Preparar reportes", "Responder consultas de pagos"],
    },
  },
  {
    id: "marketing", label: "Marketing", hint: "Campañas, contenido, marca",
    s: {
      puesto: ["Analista de marketing", "Community manager", "Diseñador/a", "Jefe/a de marketing"],
      responsabilidades: ["Planificar campañas", "Crear contenido", "Generar leads", "Cuidar la marca"],
      funciones: ["Publicar en redes", "Revisar métricas", "Coordinar con agencias", "Preparar materiales para Ventas"],
      objetivos: ["Generar más leads", "Medir qué funciona", "Alinear el mensaje con Ventas"],
      herramientas: ["Google Drive", "Canva", "Meta Ads", "Google Analytics", "Slack", "Notion"],
      optimizar: ["Hacer reportes de campañas", "Escribir contenido", "Saber qué preguntan los clientes"],
    },
  },
  {
    id: "rrhh", label: "Recursos Humanos", hint: "Personas, selección, cultura",
    s: {
      puesto: ["Analista de personas", "Reclutador/a", "Jefe/a de RR. HH.", "Business partner"],
      responsabilidades: ["Selección", "Incorporación de personas", "Clima y cultura", "Nómina y beneficios"],
      funciones: ["Entrevistas", "Responder consultas del equipo", "Preparar contratos", "Organizar capacitaciones"],
      objetivos: ["Incorporar más rápido", "Mejorar el clima", "Ordenar las políticas"],
      herramientas: ["Gmail", "Google Drive", "Excel", "Slack", "Software de nómina"],
      optimizar: ["Responder preguntas repetidas", "Preparar la bienvenida de nuevos", "Hacer traspasos cuando alguien se va"],
    },
  },
  {
    id: "operaciones", label: "Operaciones", hint: "Pedidos, logística, proveedores",
    s: {
      puesto: ["Analista de operaciones", "Coordinador/a logístico", "Jefe/a de bodega", "Gerente de operaciones"],
      responsabilidades: ["Despachos y entregas", "Inventario", "Proveedores", "Muestras para clientes"],
      funciones: ["Coordinar despachos", "Avisar a Ventas", "Revisar stock", "Resolver incidencias"],
      objetivos: ["Entregar a tiempo", "Reducir incidencias", "Comunicar mejor con Ventas"],
      herramientas: ["Slack", "Excel", "WhatsApp", "Gmail", "ERP / SAP"],
      optimizar: ["Avisar estados de pedidos", "Registrar incidencias", "Coordinar con Ventas"],
    },
  },
  {
    id: "producto", label: "Producto", hint: "Roadmap, investigación, prioridades",
    s: {
      puesto: ["Product manager", "Product owner", "Investigador/a UX", "Head of product"],
      responsabilidades: ["Definir prioridades", "Investigar usuarios", "Escribir requisitos", "Coordinar lanzamientos"],
      funciones: ["Entrevistas con clientes", "Planificar el roadmap", "Revisar métricas", "Reuniones con Tecnología"],
      objetivos: ["Construir lo que piden los clientes", "Lanzar más rápido", "Decidir con datos"],
      herramientas: ["Notion", "Jira", "Figma", "Slack", "Google Drive"],
      optimizar: ["Juntar pedidos de clientes", "Escribir requisitos", "Resumir entrevistas"],
    },
  },
  {
    id: "tecnologia", label: "Tecnología e Ingeniería", hint: "Sistemas, desarrollo, datos",
    s: {
      puesto: ["Desarrollador/a", "Analista de datos", "Soporte TI", "Líder técnico", "CTO"],
      responsabilidades: ["Mantener sistemas", "Desarrollar funcionalidades", "Integraciones", "Seguridad y permisos"],
      funciones: ["Resolver incidencias", "Programar", "Revisar accesos", "Documentar"],
      objetivos: ["Menos interrupciones", "Sistemas ordenados", "Documentación al día"],
      herramientas: ["GitHub", "Jira", "Slack", "Google Drive", "Notion"],
      optimizar: ["Responder preguntas repetidas", "Documentar", "Gestionar accesos"],
    },
  },
  {
    id: "atencion", label: "Atención al cliente", hint: "Consultas, reclamos, soporte",
    s: {
      puesto: ["Ejecutivo/a de atención", "Supervisor/a de soporte", "Jefe/a de servicio al cliente"],
      responsabilidades: ["Responder consultas", "Resolver reclamos", "Seguimiento de casos", "Medir la satisfacción"],
      funciones: ["Responder WhatsApp y correos", "Escalar casos", "Registrar reclamos", "Llamar a clientes"],
      objetivos: ["Responder más rápido", "Resolver a la primera", "Clientes más satisfechos"],
      herramientas: ["WhatsApp", "Gmail", "Zendesk", "Excel", "Slack"],
      optimizar: ["Escribir respuestas", "Encontrar el historial del cliente", "Hacer seguimiento de casos"],
    },
  },
  { id: "otra", label: "Otra área", hint: "Cuéntame con tus palabras", s: {} },
];

export const areaById = (id: string | undefined) => AREAS.find((a) => a.id === id);

export type Step = {
  id: string;
  /** Profile field it fills. */
  field: keyof Profile;
  title: (a: Answers) => string;
  why: string;
  multi?: boolean;
  /** Suggestions for the chosen area. */
  options: (areaId: string | undefined) => string[];
  placeholder: string;
  /** Hide the question when it does not apply. */
  when?: (a: Answers) => boolean;
  /** Required before continuing. */
  required?: boolean;
};

const sug = (k: keyof Suggestions) => (areaId: string | undefined) => areaById(areaId)?.s[k] ?? COMMON[k];
export const firstAnswer = (a: Answers, k: string) => a[k]?.[0]?.trim() ?? "";
const nombreDe = (a: Answers) => firstAnswer(a, "nombre");
const areaLabel = (a: Answers) => areaById(firstAnswer(a, "area"))?.label ?? (firstAnswer(a, "area") || "tu área");
const isVentas = (a: Answers) => firstAnswer(a, "area") === "ventas";

export const REEMPLAZO_SI = "Sí, asumo funciones de otra persona";
const REEMPLAZO: Step = {
  id: "reemplazo", field: "situacion",
  title: () => "¿Estás reemplazando a alguien en este puesto?",
  why: "Si es así, te ayudo primero a recuperar los antecedentes, acuerdos y pendientes que dejó, siempre que estén autorizados.",
  options: () => [REEMPLAZO_SI, "No, el puesto es nuevo o ya era mío"], placeholder: "Por ejemplo: cubro a Laura mientras está de vacaciones",
};
/** True when the user takes over someone else's work. */
export const reemplaza = (a: Answers) => firstAnswer(a, "reemplazo") === REEMPLAZO_SI || /reempla|cubro|asumo|otra persona/i.test(firstAnswer(a, "reemplazo")) || /otra persona/i.test(firstAnswer(a, "cartera"));

const NOMBRE: Step = { id: "nombre", field: "nombre", title: () => "Para empezar, ¿cómo te llamas?", why: "Así firmo tus borradores y saludo por tu nombre.", options: () => [], placeholder: "Tu nombre", required: true };
const AREA: Step = { id: "area", field: "area", title: (a) => `Un gusto, ${nombreDe(a) || "bienvenido/a"}. ¿A qué área perteneces?`, why: "Con esto adapto las siguientes preguntas y los módulos que te recomiendo.", options: () => AREAS.map((x) => x.id), placeholder: "Otra área…", required: true };

/** Ruta A: new to the company. Deeper, builds the context from zero. */
export const STEPS_NUEVO: Step[] = [
  NOMBRE,
  AREA,
  { id: "puesto", field: "rol", title: (a) => `¿Cuál será tu puesto en ${areaLabel(a)}?`, why: "Me ayuda a hablarte en el nivel de detalle correcto.", options: sug("puesto"), placeholder: "Tu puesto…", required: true },
  REEMPLAZO,
  { id: "equipo", field: "equipo", title: () => "¿A qué equipo te sumas?", why: "Así sé con quién compartes información.", options: sug("equipo"), placeholder: "Nombre del equipo…" },
  { id: "responsabilidades", field: "responsabilidades", multi: true, title: () => "¿Cuáles serán tus principales responsabilidades?", why: "Elige todas las que apliquen o escribe las tuyas.", options: sug("responsabilidades"), placeholder: "Otra responsabilidad…" },
  { id: "cartera", field: "cartera", when: isVentas, title: () => "¿Recibes una cartera de clientes?", why: "Si heredas clientes de otra persona, Truffle te pone al día con cada uno.", options: () => ["Recibo la cartera de otra persona", "Empiezo una cartera nueva", "Ambas"], placeholder: "Restaurantes, cafeterías, hoteles…" },
  { id: "funciones", field: "funciones", multi: true, title: () => "¿Qué harás en tu día a día?", why: "Con esto sé qué mostrarte primero.", options: sug("funciones"), placeholder: "Otra tarea…" },
  { id: "objetivos", field: "objetivos", multi: true, title: (a) => `${nombreDe(a) || "Y"}, ¿cuáles son tus principales objetivos?`, why: "Serán la vara con la que mido si Mycelium te sirve.", options: sug("objetivos"), placeholder: "Tu objetivo…" },
  { id: "herramientas", field: "herramientas", multi: true, title: () => "¿Qué herramientas o sistemas vas a usar?", why: "Las que Truffle sabe leer se proponen como fuentes. Tú decides cuáles autorizas.", options: sug("herramientas"), placeholder: "Otra herramienta…" },
  { id: "interacciones", field: "interacciones", multi: true, title: () => "¿Con qué áreas o personas trabajarás más?", why: "Así entiendo de quién depende tu trabajo.", options: sug("interacciones"), placeholder: "Un área o persona…" },
  { id: "optimizar", field: "optimizar", multi: true, title: () => "¿Qué te gustaría optimizar o automatizar?", why: "Es lo primero que voy a intentar resolverte.", options: sug("optimizar"), placeholder: "Otra tarea…" },
];

/** Ruta B: already works there. Shorter, about how they work today and what they expect. */
export const STEPS_ACTUAL: Step[] = [
  NOMBRE,
  AREA,
  { id: "puesto", field: "rol", title: () => "¿Cuál es tu rol actual?", why: "Me ayuda a hablarte en el nivel de detalle correcto.", options: sug("puesto"), placeholder: "Tu rol…", required: true },
  REEMPLAZO,
  { id: "funciones", field: "funciones", multi: true, title: () => "¿Cuáles son tus principales funciones?", why: "Elige todas las que apliquen.", options: sug("responsabilidades"), placeholder: "Otra función…" },
  { id: "frecuentes", field: "rutina", multi: true, title: () => "¿Qué tareas haces con más frecuencia?", why: "Lo repetitivo es lo primero que puedo aliviar.", options: sug("funciones"), placeholder: "Otra tarea…" },
  { id: "optimizar", field: "optimizar", multi: true, title: () => "¿Qué procesos te gustaría optimizar?", why: "Es lo primero que voy a intentar resolverte.", options: sug("optimizar"), placeholder: "Otro proceso…" },
  { id: "herramientas", field: "herramientas", multi: true, title: () => "¿Qué herramientas usas habitualmente?", why: "Las que Truffle sabe leer se proponen como fuentes. Tú decides cuáles autorizas.", options: sug("herramientas"), placeholder: "Otra herramienta…" },
  { id: "expectativa", field: "expectativa", multi: true, title: (a) => `Última, ${nombreDe(a) || ""}: ¿qué esperas que Mycelium te ayude a hacer?`.replace(" :", ":"), why: "Con esto elijo qué recomendarte.", options: sug("expectativa"), placeholder: "En tus palabras…" },
];

export const stepsFor = (ruta: Ruta | undefined, a: Answers) => (ruta === "actual" ? STEPS_ACTUAL : STEPS_NUEVO).filter((s) => !s.when || s.when(a));

/** Tools Truffle can read, mapped to its sources. */
const TOOL_SOURCE: Record<string, SourceId> = {
  whatsapp: "whatsapp", gmail: "gmail", outlook: "gmail", "google drive": "drive", drive: "drive",
  "google calendar": "calendario", calendar: "calendario", slack: "slack", "grabador de llamadas": "llamadas", reishi: "reishi",
};
export function sourcesFromTools(tools: string[] = []): SourceId[] {
  return [...new Set(tools.map((t) => TOOL_SOURCE[t.trim().toLowerCase()]).filter((x): x is SourceId => !!x))];
}

// --- Draft, saved on every change so the user can leave and come back ---

export type Fase = "bienvenida" | "ruta" | "preguntas" | "modulos" | "listo";
export type Draft = {
  fase: Fase;
  ruta?: Ruta;
  paso: number;
  respuestas: Answers;
  modulos?: string[];
  fuentes?: SourceId[];
  updatedAt?: string;
};

const DRAFT_KEY = "mycelium.onboarding.draft.v2";
const DRAFT_EVENT = "mycelium:onboarding-draft";
export const EMPTY_DRAFT: Draft = { fase: "bienvenida", paso: 0, respuestas: {} };

function subscribe(cb: () => void) {
  window.addEventListener(DRAFT_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(DRAFT_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

export function saveDraft(d: Draft) {
  window.localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...d, updatedAt: new Date().toISOString() }));
  window.dispatchEvent(new Event(DRAFT_EVENT));
}
export function clearDraft() {
  window.localStorage.removeItem(DRAFT_KEY);
  window.dispatchEvent(new Event(DRAFT_EVENT));
}

/** The saved draft (null while rendering on the server). */
export function useDraft() {
  const raw = useSyncExternalStore(subscribe, () => window.localStorage.getItem(DRAFT_KEY) ?? "", () => null);
  const draft = useMemo<Draft | null>(() => {
    if (raw === null) return null;
    if (!raw) return EMPTY_DRAFT;
    try {
      return { ...EMPTY_DRAFT, ...(JSON.parse(raw) as Draft) };
    } catch {
      return EMPTY_DRAFT;
    }
  }, [raw]);
  const save = useCallback((d: Draft) => saveDraft(d), []);
  return { draft, hasSaved: !!raw, save };
}

export const joinAns = (v: string[] | undefined) => (v ?? []).map((x) => x.trim()).filter(Boolean).join(", ");

/** All answers as one text, for module recommendations. */
export const answersText = (a: Answers) => Object.values(a).flat().join(" ");

/** Builds the shared profile. Both routes produce the same structure. */
export function buildProfile(d: Draft, prev?: Profile | null): Profile {
  const a = d.respuestas;
  const areaId = firstAnswer(a, "area");
  const area = areaById(areaId)?.label ?? areaId;
  const p: Profile = {
    nombre: firstAnswer(a, "nombre") || undefined,
    ruta: d.ruta,
    area: area || undefined,
    finanzas: areaId === "finanzas",
    rol: undefined,
    connected: d.fuentes ?? sourcesFromTools(a.herramientas),
    modulos: withPrincipal(d.modulos),
    respuestas: a,
    reglas: prev?.reglas,
    mapValidated: prev?.mapValidated,
    completedAt: prev?.completedAt ?? new Date().toISOString(),
  };
  for (const s of d.ruta === "actual" ? STEPS_ACTUAL : STEPS_NUEVO) {
    if (s.id === "nombre" || s.id === "area") continue;
    if (s.when && !s.when(a)) continue;
    const v = joinAns(a[s.id]);
    if (v) (p as Record<string, unknown>)[s.field] = v;
  }
  // Older fields the assistant already reads.
  p.exito = p.objetivos ?? p.expectativa;
  if (!p.rutina) p.rutina = p.optimizar;
  return p;
}

/** Turns a saved profile back into a draft so the flow can be edited. */
export function draftFromProfile(p: Profile, fase: Fase = "listo"): Draft {
  return { fase, ruta: p.ruta ?? "actual", paso: 0, respuestas: p.respuestas ?? { nombre: p.nombre ? [p.nombre] : [] }, modulos: withPrincipal(p.modulos), fuentes: p.connected };
}
