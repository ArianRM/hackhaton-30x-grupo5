import { PREDECESSOR } from "@/lib/pitch-config";
// The three cases from the flow boards, plus the handoff mode.
// Visible names: 1 Briefing de cliente (id preparar), 2 Seguimiento de compromisos (id retomar), 3 Reactivación de cuentas (id rescatar).
// The ids stay as they are so existing links (?caso=preparar) keep working.
// Rule to keep them apart: a meeting → Briefing; agreements → Seguimiento; opportunities → Reactivación.

export type Caso = "rescatar" | "retomar" | "preparar" | "traspaso";

export type ModuleDef = {
  id: Exclude<Caso, "traspaso">;
  n: string;
  name: string;
  /** What it looks at. */
  mira: string;
  desc: string;
  question: string;
  short: string;
  color: string;
  star?: boolean;
};

export const MODULES: ModuleDef[] = [
  {
    id: "preparar",
    n: "01",
    name: "Briefing de cliente",
    mira: "Antes de la reunión",
    desc: "La noche antes de negociar: lo que pidió el cliente, el precio, el estado de la cuenta y las preguntas, sin huecos.",
    question: "Mañana negocio con Casa Verde. ¿Qué necesito saber?",
    short: "Antes de tu reunión",
    color: "var(--goal-3)",
    star: true,
  },
  {
    id: "retomar",
    n: "02",
    name: "Seguimiento de compromisos",
    mira: "Acuerdos y pendientes",
    desc: `Qué prometió ${PREDECESSOR} a un cliente, qué se cumplió y qué falta, con la respuesta lista para aprobar.`,
    question: `¿Qué le prometió ${PREDECESSOR} a Café Altura y qué falta?`,
    short: "Acuerdos y pendientes",
    color: "var(--goal-2)",
  },
  {
    id: "rescatar",
    n: "03",
    name: "Reactivación de cuentas",
    mira: "Oportunidades sin cierre",
    desc: "Cotizaciones que nunca cerraron, por qué se pararon y por qué escribir hoy.",
    question: "¿Qué clientes nos pidieron cotización en los últimos 6 meses y no cerramos?",
    short: "Oportunidades sin cierre",
    color: "var(--goal-1)",
  },
];

export const CASE_INFO: Record<Caso, { eyebrow: string; title: string }> = {
  preparar: { eyebrow: "Caso 1 · Briefing de cliente ★", title: "¿Qué necesito saber antes de negociar?" },
  retomar: { eyebrow: "Caso 2 · Seguimiento de compromisos", title: "¿Qué se acordó y qué falta?" },
  rescatar: { eyebrow: "Caso 3 · Reactivación de cuentas", title: "¿Qué oportunidades se nos quedaron atrás?" },
  traspaso: { eyebrow: "Traspaso", title: "Ponte al día con una cuenta" },
};

/** Manual-effort estimates per case (minutes). Shown labelled as estimates, never as measurements. */
export const ESTIMATE_MIN: Record<Caso, number> = { rescatar: 45, retomar: 30, preparar: 40, traspaso: 90 };

/** Accepts current ids and older ones so existing links keep working. */
export function parseCaso(v: string | null): Caso | undefined {
  switch (v) {
    case "rescatar":
    case "retomar":
    case "preparar":
    case "traspaso":
      return v;
    case "prospectar":
    case "customer360":
      return "rescatar";
    case "estado":
    case "followup":
      return "retomar";
    case "meeting":
      return "preparar";
    default:
      return undefined;
  }
}

export function guessCaso(text: string): Caso | undefined {
  const t = text.toLowerCase();
  if (/(traspaso|nuevo responsable|me pasaron|ponme al d[ií]a)/.test(t)) return "traspaso";
  if (/(reuni[oó]n|negocio|negociar|ficha|reunirme|prep[aá]rame|mañana)/.test(t)) return "preparar";
  if (/(prometi[oó]|acordamos|acord[oó]|quedamos|acuerdos?|pendiente|qu[eé] falta)/.test(t)) return "retomar";
  if (/(cotizaci[oó]n|no cerramos|reactivar|rescatar|oportunidad|olvidad)/.test(t)) return "rescatar";
}
