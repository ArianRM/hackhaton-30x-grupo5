// Preloaded demo answer for the star case (Briefing de cliente), so the demo shows a complete brief
// even without the AI or a connected Calendar. Every data point cites its file (channel and date).

import type { VizBlock } from "./viz";

const b = (v: VizBlock) => "```mycelium\n" + JSON.stringify(v) + "\n```";

export const DEMO_BRIEFING_QUESTION = "Mañana negocio con Casa Verde. ¿Qué necesito saber?";

export const DEMO_STEPS = [
  "Leí la ficha de Casa Verde (memoria)",
  "Busqué la reunión en Calendar",
  "Crucé la llamada, el correo y el audio de WhatsApp de Laura",
  "Revisé la muestra en Slack #operaciones",
  "Comparé con la lista de precios en Drive",
  "Consulté el estado de cuenta en Reishi",
];

/** True when a question asks for the Casa Verde briefing. */
export function isDemoBriefing(text: string): boolean {
  return /casa verde/i.test(text) && /(reuni[oó]n|negoci|necesito saber|briefing|prep[aá]r|ficha)/i.test(text);
}

export function demoBriefing(finanzas: boolean): string {
  const cuenta: VizBlock = finanzas
    ? { type: "resumen", titulo: "Al día", subtitulo: "Reishi · 28 nov 2026", kpis: [{ label: "Estado", valor: "Al día", estado: "ok", fuente: "reishi/resumen.md" }, { label: "Detalle", valor: "Ver facturas y pagos", fuente: "reishi/detalle/casa-verde.md" }] }
    : { type: "candado", titulo: "Estado en Reishi", valor: "Al día", detalle: "Detalle de facturas y pagos visible solo para Finanzas", fuente: "reishi/resumen.md" };

  return [
    b({
      type: "resumen",
      titulo: "Llegas bien, salvo el precio: confírmalo con Laura antes de ofrecerlo",
      subtitulo: "Casa Verde · domingo 29 nov 2026, 10:00 · con Paula Ríos (Compras) · Calendar",
      kpis: [
        { label: "Etapa", valor: "Negociación", estado: "neutral", fuente: "memoria/cartera/Casa Verde.md" },
        { label: "Pide", valor: "200 kg/mes de tostado", estado: "neutral", fuente: "llamadas/2026-11-23-casa-verde.md", cita: "unos 200 kg al mes con entrega semanal" },
        { label: "Cuenta", valor: "Al día", estado: "ok", fuente: "reishi/resumen.md" },
        { label: "Pendientes", valor: "1 abierto: propuesta escrita", estado: "warn", fuente: "llamadas/2026-11-23-casa-verde.md", cita: "enviar propuesta escrita con precio por volumen antes del 2026-11-29" },
      ],
    }),
    b({
      type: "areas",
      titulo: "Lo que crucé",
      items: [
        { area: "Ventas", texto: "Llamada del 23 nov: quiere proveedor único para 3 locales, entrega semanal y precio por volumen.", quien: "Laura", fuente: "llamadas/2026-11-23-casa-verde.md", cita: "Paula pidió precio por volumen" },
        { area: "Operaciones", texto: "Muestra de 2 kg despachada el 25 nov; llegó el 26 y el tueste les gustó.", quien: "Diego", fuente: "slack/2026-11-25-ops-casa-verde.md", cita: "Despachada la muestra de 2 kg de tostado para Casa Verde" },
        { area: "Finanzas", texto: "Cuenta al día.", fuente: "reishi/resumen.md", candado: finanzas ? undefined : "Detalle solo para Finanzas" },
      ],
    }),
    b({ type: "seccion", n: 1, titulo: "Con quién te reúnes" }),
    b({ type: "personas", items: [{ nombre: "Paula Ríos", rol: "Compras · decide el proveedor", postura: "a-favor", leImporta: "precio por volumen y que el tueste sea igual entre lotes", fuente: "memoria/cartera/Casa Verde.md" }] }),
    b({ type: "seccion", n: 2, titulo: "Lo que pidió" }),
    b({
      type: "flujo",
      pasos: [
        { texto: "Café tostado, 200 kg al mes para 3 locales", estado: "hecho", quien: "Paula Ríos", fecha: "2026-11-23", fuente: "llamadas/2026-11-23-casa-verde.md", cita: "Café tostado, 200 kg/mes para 3 locales." },
        { texto: "Entrega semanal", estado: "hecho", quien: "Paula Ríos", fecha: "2026-11-23", fuente: "llamadas/2026-11-23-casa-verde.md", cita: "Entrega semanal." },
        { texto: "Traer precio por volumen a la reunión", estado: "abierto", quien: "Paula Ríos", fecha: "2026-11-26", fuente: "gmail/2026-11-26-casa-verde.md", cita: "Traigan por favor el precio por volumen para 200 kg al mes." },
      ],
    }),
    b({ type: "seccion", n: 3, titulo: "Precio" }),
    b({
      type: "brecha",
      encontre: [
        { texto: "Precio de lista del tostado: $17.500/kg (Drive, 1 sep 2026)", fuente: "drive/2026-09-01-lista-precios.md", cita: "Café tostado (operación diaria) | $17.500/kg" },
        { texto: "Laura le ofreció $16.500/kg por 200 kg al mes en un audio de WhatsApp (24 nov 2026)", fuente: "whatsapp/2026-11-24-casa-verde-audio.md", cita: "te lo puedo dejar en dieciséis mil quinientos el kilo" },
      ],
      falta: "No hay propuesta escrita a Paula Ríos con ese precio, y la propuesta que Laura debía enviar antes del 29 no consta.",
      recomiendo: "Confírmalo con Laura antes de ofrecerlo. Si no responde, no ofrezcas $16.500 todavía: lleva la lista y negocia sobre volumen.",
    }),
    b({ type: "seccion", n: 4, titulo: "Estado de la cuenta" }),
    b(cuenta),
    b({ type: "seccion", n: 5, titulo: "Historial" }),
    b({
      type: "linea-tiempo",
      items: [
        { fecha: "2026-11-23", tipo: "Llamada", texto: "Laura y Paula: 200 kg/mes, entrega semanal, duda por la consistencia del tueste", fuente: "llamadas/2026-11-23-casa-verde.md" },
        { fecha: "2026-11-24", tipo: "WhatsApp", texto: "Audio de Laura con el precio de $16.500/kg", fuente: "whatsapp/2026-11-24-casa-verde-audio.md" },
        { fecha: "2026-11-25", tipo: "Slack", texto: "Diego despacha la muestra de 2 kg", fuente: "slack/2026-11-25-ops-casa-verde.md" },
        { fecha: "2026-11-26", tipo: "Gmail", texto: "Paula confirma la reunión y dice que el tueste les gustó", fuente: "gmail/2026-11-26-casa-verde.md" },
        { fecha: "2026-11-27", tipo: "Cartera", texto: "La cuenta pasa de Laura (vacaciones) a ti", fuente: "memoria/cartera/Casa Verde.md" },
      ],
    }),
    b({ type: "seccion", n: 6, titulo: "Preguntas para la reunión" }),
    b({
      type: "flujo",
      pasos: [
        { texto: "¿Cómo midieron el tueste de la muestra y qué tolerancia aceptan entre lotes?", estado: "futuro", fuente: "llamadas/2026-11-23-casa-verde.md", cita: "Consistencia del tueste entre lotes." },
        { texto: "¿Los 200 kg se reparten igual entre los 3 locales o hay uno que pide más?", estado: "futuro" },
        { texto: "¿Qué día de la semana les conviene la entrega?", estado: "futuro" },
        { texto: "¿Con qué plazo firmarían si el precio por volumen les cierra?", estado: "futuro" },
      ],
    }),
    b({ type: "seccion", n: 7, titulo: "Siguiente paso" }),
    b({
      type: "borrador",
      cliente: "Casa Verde",
      para: "Laura",
      canal: "WhatsApp",
      efecto: "ninguno",
      texto: "Hola Laura, mañana a las 10 negocio con Paula de Casa Verde. Vi tu audio del 24 donde le ofreces $16.500/kg por 200 kg al mes. ¿Lo confirmas para llevarlo por escrito? Gracias.",
      contexto: "El precio solo está en un audio de WhatsApp",
    }),
    b({ type: "confirmar", cliente: "Casa Verde", pregunta: "¿Esto es correcto?" }),
    "Tú decides: confirma el precio con Laura o no lo ofrezcas todavía.",
  ].join("\n\n");
}
