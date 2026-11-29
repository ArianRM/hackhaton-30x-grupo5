import type { VizBlock } from "./viz";
import type { SourceId } from "./sources";
import type { Caso } from "./modules";

export const PITCH_FILES={call:"llamadas/2026-11-23-casa-verde.md",audio:"whatsapp/2026-11-24-casa-verde-audio.md",ops:"slack/2026-11-25-ops-casa-verde.md",prices:"drive/2026-09-01-lista-precios.md",policy:"organizacion/politicas.md",followup:"whatsapp/2026-11-15-cafe-altura.md",hostal:"drive/2026-08-14-cotizacion-hostal-la-ceiba.md",hostalChat:"whatsapp/2026-08-12-hostal-la-ceiba.md",trigal:"drive/2026-06-11-cotizacion-panaderia-trigal.md"};
const block=(b:VizBlock)=>"```mycelium\n"+JSON.stringify(b)+"\n```";
const sections=(data:string[],suggestions:string[])=>["## Lo que dicen los datos",...data,"## Mi sugerencia",...suggestions].join("\n\n");
const cited=(text:string,file:string)=>`${text} \`${file}\``;

/** Preloaded complete briefing. Facts stay gated by their source; recommendations never authorize actions. */
export function pitchBriefing(connected:SourceId[],finanzas=false):string{
  const on=(id:SourceId)=>connected.includes(id),data:string[]=[],suggestions:string[]=[];
  data.push(block({type:"resumen",titulo:"Laura, este es el contexto para negociar con Casa Verde",subtitulo:on("calendario")?"Martes 1 dic 2026 · 10:00 · Paula Ríos, Compras · Calendar":"Conecta Calendar para consultar la reunión",kpis:[
    {label:"Pide",valor:on("llamadas")?"120 kg/mes":"Llamadas sin conectar",fuente:on("llamadas")?PITCH_FILES.call:undefined},
    {label:"Muestra",valor:on("slack")?"Recibida · 25 nov":"Slack sin conectar",estado:on("slack")?"ok":"neutral",fuente:on("slack")?PITCH_FILES.ops:undefined},
    {label:"Decisión",valor:on("calendario")?"Mañana · 1 dic":"Fecha no disponible",fuente:on("calendario")?"calendario.md":undefined},
  ]}));
  if(on("llamadas"))data.push(cited("Paula Ríos, de Compras, pidió 120 kg/mes para tres locales, entrega semanal y precio por volumen. Le preocupa la consistencia del tueste entre lotes. Fuente: Llamada · 23 nov 2026.",PITCH_FILES.call));
  if(on("whatsapp"))data.push(cited("Marina ofreció $16.500/kg si cierran 120 kg mensuales. Ese precio solo quedó en el audio; no hay propuesta escrita. Fuente: WhatsApp de Marina · 24 nov 2026.",PITCH_FILES.audio));
  if(on("drive"))data.push(cited("La lista es $17.500/kg. Fuente: Drive · 1 sep 2026.",PITCH_FILES.prices),cited("Un descuento entre 5% y 10% requiere aprobación de Martín Lagos antes de enviar la propuesta; los precios especiales deben quedar por escrito. Fuente: Políticas internas · actualización 15 oct 2026.",PITCH_FILES.policy));
  if(on("slack"))data.push(block({type:"areas",titulo:"Operaciones ya confirmó",items:[{area:"Operaciones",texto:"La muestra de 2 kg fue entregada y recibida el 25 de noviembre. Slack · 25 nov 2026.",quien:"Diego",fuente:PITCH_FILES.ops,cita:"Entregada y recibida la muestra"}]}));
  if(on("reishi"))data.push(block(finanzas?{type:"resumen",titulo:"Cuenta al día",subtitulo:"Reishi · 28 nov 2026",kpis:[{label:"Detalle",valor:"Facturas y pagos",fuente:"reishi/detalle/casa-verde.md"}]}:{type:"candado",titulo:"Estado de cuenta · Reishi · 28 nov 2026",valor:"Al día",detalle:"Detalle visible solo para Finanzas",fuente:"reishi/resumen.md"}));
  suggestions.push("**Objetivo de la reunión:** confirmar las condiciones del pedido y acordar el siguiente paso hacia una propuesta escrita. No comprometer un precio especial ni un envío sin la validación correspondiente.");
  if(on("llamadas")){
    suggestions.push(cited("**Objeción probable: consistencia del tueste.** Es la preocupación documentada de Paula, no una objeción nueva supuesta. Sugiero preguntar qué observó en la muestra y acordar qué necesita validar. No hay una evaluación del cliente ni garantía de consistencia registrada; confirmar con Operaciones antes de prometerla.",PITCH_FILES.call));
    suggestions.push(cited("**Necesidad a tratar: precio por volumen.** Sugiero explicar el proceso de validación del precio especial y presentar por escrito solo las condiciones autorizadas. El historial confirma que pidió precio por volumen; no consta que haya rechazado la propuesta.",PITCH_FILES.call));
  }else suggestions.push("No tengo acceso a la llamada para fundamentar objeciones probables. Conecta Llamadas antes de preparar respuestas sobre el historial.");
  if(on("whatsapp")&&on("drive"))suggestions.push("**Siguiente paso sugerido:** la diferencia entre $17.500 y $16.500 es un descuento de 5,71%. Solicita la autorización de Martín antes de comunicar ese precio como confirmado. No hay confirmación de capacidad para entregas semanales: valídala antes de comprometerla.");
  if(on("whatsapp")&&on("drive")&&on("llamadas"))suggestions.push(block({type:"aprobacion-pitch"}));
  else suggestions.push("Falta conectar WhatsApp, Drive o Llamadas para preparar la solicitud con sus evidencias. No completo los datos ausentes ni solicito aprobación sin esas fuentes.");
  return sections(data,suggestions);
}

export function pitchAnswer(text:string,caso:Caso|undefined,connected:SourceId[],finanzas=false):string{
  const on=(id:SourceId)=>connected.includes(id);
  const missing=(detail:string,next:string)=>sections([detail],[next]);
  if(/casa verde|descuento|mart[ií]n|16[.,]?500|precio.*audio/i.test(text))return pitchBriefing(connected,finanzas);
  if(/caf[eé] altura|ficha t[eé]cnica/i.test(text)||caso==="retomar"){
    if(!on("whatsapp"))return missing("WhatsApp no está conectado. No puedo verificar los compromisos de Café Altura.","Conecta WhatsApp en Mi espacio para identificar acuerdos, responsables y fechas antes de proponer un mensaje.");
    if(!on("drive"))return missing(cited("La ficha técnica quedó pendiente a cargo de Marina y venció el 20 nov. Fuente: WhatsApp · 15 nov 2026.",PITCH_FILES.followup),"Conecta Drive para revisar la ficha antes de preparar un envío; todavía no puedo comprobar el adjunto.");
    return sections([block({type:"resumen",titulo:"Café Altura: una ficha técnica que puedes enviar hoy",subtitulo:"Compromiso heredado de Marina · WhatsApp · 15 nov 2026",kpis:[{label:"Cliente",valor:"Café Altura"},{label:"Pendiente",valor:"Ficha técnica de harina",estado:"warn",fuente:PITCH_FILES.followup}]}),block({type:"acuerdos",cliente:"Café Altura",items:[{que:"Enviar ficha técnica de la harina",acordo:"Marina",due:"2026-11-20",estado:"vencido",fuente:PITCH_FILES.followup},{que:"Mantener el precio del café de 2026 en enero",acordo:"Marina",estado:"vigente",fuente:PITCH_FILES.followup}]}),cited("Jorge recordó el pendiente el 27 nov 2026 por WhatsApp. No consta que se haya entregado la ficha en esa conversación.",PITCH_FILES.followup),cited("La ficha técnica de ejemplo está disponible en Drive · 30 nov 2026.","drive/2026-11-30-ficha-tecnica-harina.md")],["Sugiero que Laura retome el pendiente hoy y revise el documento antes de aprobar el borrador. Responsable anterior: Marina; responsable propuesto para el siguiente paso: Laura. Nada se envía ni se reasigna sin aprobación.",block({type:"borrador",cliente:"Café Altura",para:"Jorge Salinas",canal:"WhatsApp",efecto:"reasignar",pendiente:"enviar ficha técnica de la harina",due:"2026-11-30",contexto:"Demo · al autorizar se registra la entrega simulada de la ficha técnica",adjuntos:["drive/2026-11-30-ficha-tecnica-harina.md"],completaPendiente:true,texto:"Hola Jorge, soy Laura y desde hoy llevo tu cuenta. Te comparto la ficha técnica de la harina que quedó pendiente con Marina. Quedo atenta para coordinar la prueba de pan. Gracias por la espera."})]);
  }
  if(/hostal la ceiba/i.test(text)&&/mensaje|redact|reactiv/i.test(text)){
    if(!on("drive")||!on("whatsapp"))return missing("Falta conectar Drive o WhatsApp para comprobar la cotización y el contacto.","Verifica ambas fuentes antes de preparar un mensaje.");
    return sections([cited("Hostal La Ceiba tiene una cotización de café de origen de 30 kg/mes sin respuesta. Drive · 14 ago 2026.",PITCH_FILES.hostal),cited("Andrés Mejía dijo que no quería cambiar de proveedor durante la temporada baja y que en diciembre se llena el hostal. WhatsApp · 20 ago 2026. No es un rechazo definitivo documentado.",PITCH_FILES.hostalChat)],["Sugiero preguntar hoy por WhatsApp si tiene sentido revisar la propuesta antes de diciembre. Borrador sujeto a tu aprobación; no se envía automáticamente.",block({type:"borrador",cliente:"Hostal La Ceiba",para:"Andrés Mejía",canal:"WhatsApp",efecto:"reactivar",contexto:"Demo · oportunidad heredada, sin cierre",texto:"Hola Andrés, soy Laura y recibí tu cuenta de Marina. Vi la cotización de café de origen de 30 kg al mes y que preferías retomarla después de la temporada baja. ¿Sigue siendo un buen momento para revisar la propuesta antes de diciembre?"})]);
  }
  if(caso==="rescatar"||/oportunidad|pipeline|cotizaci[oó]n|reactiva/i.test(text)){
    if(!on("drive"))return missing("Drive no está conectado. No puedo verificar las cotizaciones pendientes.","Conecta Drive antes de priorizar cuentas; no puedo sugerir un ranking sin sus datos.");
    const data=[block({type:"resumen",titulo:"Dos oportunidades para recuperar en tu pipeline",subtitulo:"Cotizaciones existentes sin respuesta · no son ventas cerradas",kpis:[{label:"Oportunidades",valor:"2"},{label:"Origen",valor:"Drive · cotizaciones"}]}),cited("Hostal La Ceiba: 30 kg/mes de café de origen, cotización sin respuesta. Drive · 14 ago 2026.",PITCH_FILES.hostal),cited("Panadería Trigal: 500 kg/mes de harina de fuerza, cotización sin respuesta y sin nombre de contacto. El motivo de pausa o rechazo no consta. Drive · 11 jun 2026.",PITCH_FILES.trigal)];
    if(on("whatsapp"))data.push(cited("Andrés Mejía no quería cambiar de proveedor en temporada baja; mencionó mayor ocupación en diciembre. WhatsApp · 20 ago 2026. No hay rechazo definitivo documentado.",PITCH_FILES.hostalChat));
    else data.push("WhatsApp está desconectado: no puedo comprobar el contacto ni el motivo de pausa de Hostal La Ceiba.");
    return sections(data,on("whatsapp")?["**Ranking sugerido y criterio:** priorizo contacto identificado y una ventana comercial documentada, no solo el tamaño del pedido.","**1. Hostal La Ceiba:** retomar hoy, 30 nov de la demo, por WhatsApp con Andrés. Qué decir: «¿Te parece revisar la propuesta antes de diciembre?». Motivo: se acerca la temporada que él mencionó. Requiere revisar y aprobar el mensaje.","**2. Panadería Trigal:** primero identificar contacto y confirmar el motivo de la pausa. No propongo canal ni fecha de envío sin esos datos. La falta de respuesta no prueba rechazo."]:["No tengo datos suficientes para ordenar las cuentas por contacto e intención. Conecta WhatsApp para comprobar la pausa de Hostal; en Trigal identifica primero quién decide. No doy por rechazadas las cotizaciones sin respuesta."]);
  }
  return sections(["No tengo una fuente que confirme lo que preguntas dentro de este recorrido preparado."],["Podemos preparar el briefing de Casa Verde, revisar compromisos de Café Altura o priorizar las dos cuentas por reactivar."]);
}

/** These entry questions keep the complete prepared demo; follow-ups use the commercial assistant. */
export function isPreparedPitchQuestion(text:string):boolean{
  if(/\b(?:otra[s]?|ideas?|alternativas?|contin[uú]a|siguiente|m[aá]s)\b/i.test(text))return false;
  return (/casa verde/i.test(text)&&/(reuni[oó]|reunirme|negoci|briefing|necesito saber|debo saber|prepar|ficha)/i.test(text))
    || (/caf[eé] altura/i.test(text)&&/(pendiente|prometi[oó]|qu[eé] falta|qu[eé] qued[oó])/i.test(text))
    || /(qu[eé] (?:clientes|oportunidades)|oportunidades puedo|cotizaci[oó]n.*(?:no cerr|sin respuesta)|clientes.*no cerramos)/i.test(text)
    || (/hostal la ceiba/i.test(text)&&/mensaje|redact|reactiv/i.test(text));
}
