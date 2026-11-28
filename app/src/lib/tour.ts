// Guided tour shown after onboarding: one stop per feature, on its own page, highlighting the element to use.
// Steps follow the modules the user activated. A step whose element is not on screen shows as a centered card.

import { useCallback, useSyncExternalStore } from "react";

export type TourStep = {
  id: string;
  /** Page to open before showing the step. */
  route?: string;
  /** `data-tour` value of the element to highlight. Omit for a centered card. */
  target?: string;
  /** Only when this module is active (ids from lib/workspace.ts). */
  module?: string;
  title: string;
  body: string;
  /** Short "how to" bullets. */
  how?: string[];
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: "hola",
    title: "Te muestro Mycelium en 3 minutos",
    body: "Te llevo por cada funcionalidad, en su propia pantalla, y te digo cómo usarla. Puedes saltarte el tour cuando quieras y repetirlo desde Mi espacio.",
  },
  {
    id: "cartera",
    route: "/",
    target: "home-cartera",
    title: "Mi cartera: en qué está cada cliente",
    body: "Tu punto de partida cada mañana. Una fila por cliente con su etapa, el último avance y el próximo paso.",
    how: ["Toca el chip de fuente para ver el mensaje o documento original", "En durazno ves lo que todavía depende de Laura", "Toca el nombre del cliente para abrir su ficha"],
  },
  {
    id: "dia",
    route: "/",
    target: "home-dia",
    title: "La pregunta del día",
    body: "Mycelium mira tu Calendar y te propone la pregunta más útil para hoy, por ejemplo preparar la reunión de mañana.",
    how: ["Tócala y Truffle arma la ficha de la reunión"],
  },
  {
    id: "clientes",
    route: "/clientes",
    target: "nav-/clientes",
    title: "Clientes: la vista 360",
    body: "Todo lo que se sabe de cada cliente en un solo lugar: responsable, historial, acuerdos, estado de cuenta y lo que falta.",
    how: ["Elige un cliente de la lista", "Cada dato del historial lleva su fuente y su fecha"],
  },
  {
    id: "truffle-casos",
    route: "/preguntar",
    target: "ask-casos",
    module: "truffle",
    title: "Truffle y sus 3 casos",
    body: "Truffle resuelve tres situaciones del día a día comercial. Te muestro cada una, paso a paso.",
    how: ["¿Ves oportunidades? Es Rescatar", "¿Ves acuerdos? Es Retomar", "¿Ves una reunión? Es Preparar"],
  },
  {
    id: "caso-rescatar",
    route: "/preguntar?caso=rescatar",
    target: "ask-sugerencias",
    module: "truffle",
    title: "Caso 1 · Rescatar oportunidades olvidadas",
    body: "Para cotizaciones que nadie siguió porque vivían en el WhatsApp o el correo de otra persona.",
    how: [
      "Toca «¿Qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?»",
      "Verás una tarjeta por cliente, por prioridad: qué pidió, por qué se paró, último contacto, por qué escribir hoy y a quién",
      "Pide «Prepárame el mensaje» para la tarjeta que elijas. Si no hay contacto, Truffle no inventa uno",
      "Revisa el borrador y toca Aprobar y enviar: la oportunidad pasa a Reactivada",
    ],
  },
  {
    id: "caso-retomar",
    route: "/preguntar?caso=retomar",
    target: "ask-sugerencias",
    module: "truffle",
    title: "Caso 2 · Retomar lo acordado",
    body: "Para saber qué prometió otra persona a un cliente, qué se cumplió y qué falta.",
    how: [
      "Toca la pregunta de un cliente, por ejemplo «¿Qué le prometió Laura a Café Altura y qué falta?»",
      "Los acuerdos aparecen con su estado (Vencido, Vigente o Cumplido), los vencidos primero, cada uno con su fuente",
      "Truffle prepara una respuesta que reconoce el atraso. Edítala si quieres",
      "Al tocar Aprobar y enviar, el pendiente pasa a tu nombre con nueva fecha y queda registrado el traspaso",
    ],
  },
  {
    id: "caso-preparar",
    route: "/preguntar?caso=preparar",
    target: "ask-sugerencias",
    module: "truffle",
    title: "Caso 3 · Preparar una reunión ★",
    body: "La noche antes de negociar: todo lo que necesitas saber del cliente, sin huecos.",
    how: [
      "Toca la reunión de tu Calendar, por ejemplo «Mañana negocio con Casa Verde. ¿Qué necesito saber?»",
      "Truffle arma la ficha: lo que pidió, el precio, el estado de la cuenta, el historial y preguntas para la reunión",
      "Fíjate en la brecha: un dato que solo está en un audio o un chat, con «encontré · falta · recomiendo»",
      "El detalle de pagos tiene candado si no eres de Finanzas. Al final, confirma la ficha con «¿Esto es correcto?»",
    ],
  },
  {
    id: "truffle-preguntar",
    route: "/preguntar",
    target: "ask-input",
    module: "truffle",
    title: "O pregúntale con tus palabras",
    body: "No hace falta elegir un caso: escribe como le hablarías a un compañero y Truffle reconoce cuál es.",
    how: ["Enter para enviar, Shift + Enter para un salto de línea", "Toca un chip de fuente para ver el original con el fragmento resaltado", "Nunca envía nada solo: tú apruebas, editas o descartas"],
  },
  {
    id: "cerebro",
    route: "/cerebro",
    target: "ask-input",
    module: "cerebro",
    title: "Cerebro: pregúntale a toda la organización",
    body: "Para todo lo que no es una venta: políticas, procesos, quién es quién, objetivos de cada área.",
    how: ["Prueba: «¿Quién aprueba un descuento mayor al 5%?»", "Si la información no existe, te lo dice y te sugiere a quién preguntar"],
  },
  {
    id: "mapa",
    route: "/mapa",
    target: "nav-/mapa",
    module: "mapa",
    title: "Mapa de información",
    body: "Qué fuentes están conectadas, qué documentos hay, qué está protegido con candado y qué falta.",
    how: ["Usa el grafo para ver cómo se conectan clientes, personas y documentos", "Los documentos restringidos aparecen con candado: no se leen"],
  },
  {
    id: "recursos",
    route: "/recursos",
    target: "nav-/recursos",
    module: "recursos",
    title: "Recursos: los documentos del equipo",
    body: "Sube presentaciones, listas y plantillas con una ficha. Truffle las encuentra y las cita en sus respuestas.",
    how: ["Ponle título, categoría y una descripción clara", "La categoría decide en qué caso se usa"],
  },
  {
    id: "buscar",
    target: "buscar",
    title: "Pregunta desde cualquier pantalla",
    body: "La barra de arriba siempre está a mano. Escribe y Truffle responde.",
    how: ["Atajo: Ctrl + K"],
  },
  {
    id: "avisos",
    target: "avisos",
    title: "Avisos",
    body: "El punto rojo indica pendientes vencidos. Tócalo para volver a tu cartera y verlos.",
  },
  {
    id: "espacio",
    route: "/espacio",
    target: "nav-/espacio",
    title: "Mi espacio",
    body: "Tu perfil, tus módulos y las fuentes que se pueden leer. Cámbialos cuando quieras.",
    how: ["Desde aquí puedes repetir este tour"],
  },
  {
    id: "fin",
    route: "/",
    title: "¡Listo! Ya sabes usar Mycelium",
    body: "Empieza por la pregunta del día o pregúntale lo que necesites a Truffle o al Cerebro.",
  },
];

export function stepsForModules(active: string[]): TourStep[] {
  return TOUR_STEPS.filter((s) => !s.module || active.includes(s.module));
}

// --- State in localStorage: idle (never offered), offered (show the invitation), running, done ---

export type TourState = { status: "offered" | "running" | "done"; step: number };
const KEY = "mycelium.tour.v1";
const EVENT = "mycelium:tour";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function setTour(s: TourState | null) {
  if (s) window.localStorage.setItem(KEY, JSON.stringify(s));
  else window.localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(EVENT));
}

export const startTour = () => setTour({ status: "running", step: 0 });
export const offerTour = () => setTour({ status: "offered", step: 0 });

export function useTour() {
  const raw = useSyncExternalStore(subscribe, () => window.localStorage.getItem(KEY) ?? "", () => "");
  let state: TourState | null = null;
  try {
    state = raw ? (JSON.parse(raw) as TourState) : null;
  } catch {
    state = null;
  }
  const set = useCallback((s: TourState | null) => setTour(s), []);
  return { state, set };
}
