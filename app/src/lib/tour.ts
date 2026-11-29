// Guided tour that starts after onboarding. It is built around the 3 use cases (Briefing de cliente, Seguimiento de compromisos, Reactivación de cuentas):
// for each one, what to ask and what to do with the answer, on the real screen.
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
  /** Optional button that ends the tour and opens a page (last step). */
  action?: { label: string; href: string };
};

export const TOUR_STEPS: TourStep[] = [
  {
    id: "hola",
    title: "Te muestro cómo sacarle provecho a Mycelium",
    body: "Lo más valioso son los 3 casos de Truffle: Briefing de cliente, Seguimiento de compromisos y Reactivación de cuentas. Te muestro cada uno en su pantalla: qué preguntar, qué vas a recibir y qué hacer con eso.",
    how: ["Son unos minutos", "Puedes salir con Esc y repetirlo desde Mi espacio"],
  },
  {
    id: "casos",
    route: "/preguntar",
    target: "ask-casos",
    module: "truffle",
    title: "Los 3 casos de uso",
    body: "Cada caso responde a una situación distinta. Para saber cuál usar, mira qué necesitas ver:",
    how: ["Una reunión que se acerca → Briefing de cliente", "Acuerdos con un cliente y qué falta → Seguimiento de compromisos", "Oportunidades que no cerraron → Reactivación de cuentas"],
  },

  {
    id: "preparar-1",
    route: "/preguntar?caso=preparar",
    target: "ask-sugerencias",
    module: "truffle",
    title: "Caso 1 · Briefing de cliente ★ · Qué preguntar",
    body: "Para la noche antes de negociar. Truffle toma la reunión de tu Calendar.",
    how: ["Toca «Mañana negocio con Casa Verde. ¿Qué necesito saber?»", "Úsalo el día antes de cada reunión importante"],
  },
  {
    id: "preparar-2",
    route: "/preguntar?caso=preparar",
    target: "ask-input",
    module: "truffle",
    title: "Caso 1 · Briefing de cliente ★ · Qué hacer con la respuesta",
    body: "Recibes la ficha de la reunión: lo que pidió el cliente, el precio, el estado de la cuenta, el historial y preguntas para la reunión.",
    how: ["Busca la brecha: un dato que solo está en un audio o un chat («encontré · falta · recomiendo»)", "El detalle de pagos tiene candado si no eres de Finanzas", "Confirma con «¿Esto es correcto?» o corrígela: Truffle lo recuerda"],
  },

  {
    id: "retomar-1",
    route: "/preguntar?caso=retomar",
    target: "ask-sugerencias",
    module: "truffle",
    title: "Caso 2 · Seguimiento de compromisos · Qué preguntar",
    body: "Para saber qué le prometió otra persona a un cliente, qué se cumplió y qué falta, sin tener que preguntarle.",
    how: ["Toca la pregunta de un cliente, por ejemplo «¿Qué le prometió tu antecesora a Café Altura y qué falta?»", "Úsalo apenas recibes una cuenta o antes de escribirle a un cliente"],
  },
  {
    id: "retomar-2",
    route: "/preguntar?caso=retomar",
    target: "ask-input",
    module: "truffle",
    title: "Caso 2 · Seguimiento de compromisos · Qué hacer con la respuesta",
    body: "Ves los acuerdos con su estado (Vencido, Vigente o Cumplido), con los vencidos primero.",
    how: ["Toca un chip de fuente para ver dónde se acordó", "Truffle prepara una respuesta que reconoce el atraso: edítala si quieres", "Al tocar Aprobar y enviar, el pendiente pasa a tu nombre con nueva fecha y queda registrado el traspaso"],
  },

  {
    id: "rescatar-1",
    route: "/preguntar?caso=rescatar",
    target: "ask-sugerencias",
    module: "truffle",
    title: "Caso 3 · Reactivación de cuentas · Qué preguntar",
    body: "Para recuperar cotizaciones que nadie siguió porque vivían en el WhatsApp o el correo de otra persona.",
    how: ["Toca «¿Qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?»", "Si no hay resultados, pide ampliar a 12 meses", "Úsalo una vez por semana, por ejemplo el lunes"],
  },
  {
    id: "rescatar-2",
    route: "/preguntar?caso=rescatar",
    target: "ask-input",
    module: "truffle",
    title: "Caso 3 · Reactivación de cuentas · Qué hacer con la respuesta",
    body: "Recibes una tarjeta por cliente, ordenadas por prioridad, con la fuente de cada dato.",
    how: ["Lee qué pidió, por qué se paró y por qué escribir hoy", "Escribe «Prepárame el mensaje para <cliente>»", "Revisa el borrador y toca Aprobar y enviar: la oportunidad pasa a Reactivada", "Si no hay contacto, Truffle te lo dice y no inventa uno"],
  },

  {
    id: "cartera",
    route: "/",
    target: "home-cartera",
    title: "Los casos también empiezan en Mis clientes",
    body: "Cada mañana ves tu próxima reunión y tus clientes, con los que requieren atención primero. Toca uno para ver su detalle.",
    how: ["«Depende de tu antecesora» o un acuerdo vencido: un buen candidato para Seguimiento de compromisos"],
  },
  {
    id: "incluido",
    target: "nav-/cerebro",
    title: "También incluido: Cerebro, Recursos y Mapa",
    body: "El Cerebro responde cualquier pregunta sobre la organización. En Recursos están los documentos del equipo y en el Mapa, las fuentes y sus permisos.",
    how: ["Prueba en el Cerebro: «¿Quién aprueba un descuento mayor al 5%?»"],
  },
  {
    id: "fin",
    route: "/",
    title: "Listo. Empieza por el caso estrella",
    body: "Pide el briefing de tu próxima reunión a Truffle y verás todo lo que Mycelium junta por ti. Puedes repetir este tour desde Mi espacio.",
    action: { label: "Ver el briefing de mi próxima reunión", href: "/preguntar?caso=preparar" },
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
