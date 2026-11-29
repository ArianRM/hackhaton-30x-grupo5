import type { VizBlock } from "./viz";
import type { SourceId } from "./sources";
import type { Caso } from "./modules";

export const PITCH_FILES={call:"llamadas/2026-11-23-casa-verde.md",audio:"whatsapp/2026-11-24-casa-verde-audio.md",ops:"slack/2026-11-25-ops-casa-verde.md",prices:"drive/2026-09-01-lista-precios.md",policy:"organizacion/politicas.md",followup:"whatsapp/2026-11-15-cafe-altura.md"};
const block=(b:VizBlock)=>"```mycelium\n"+JSON.stringify(b)+"\n```";

/** Every group is gated by the sources it needs. This is scripted example content, not a live model. */
export function pitchBriefing(connected:SourceId[],finanzas=false):string{
  const on=(id:SourceId)=>connected.includes(id),out:string[]=[];
  out.push(block({type:"resumen",titulo:"Laura, este es el contexto para negociar con Casa Verde",subtitulo:on("calendario")?"Martes 1 dic 2026 · 10:00 · Paula Ríos, Compras · Calendar":"Conecta Calendar para consultar la reunión",kpis:[
    {label:"Pide",valor:on("llamadas")?"120 kg/mes":"Llamadas sin conectar",fuente:on("llamadas")?PITCH_FILES.call:undefined},
    {label:"Muestra",valor:on("slack")?"Recibida · 25 nov":"Slack sin conectar",estado:on("slack")?"ok":"neutral",fuente:on("slack")?PITCH_FILES.ops:undefined},
    {label:"Decisión",valor:on("calendario")?"Mañana · 1 dic":"Fecha no disponible",fuente:on("calendario")?"calendario.md":undefined},
  ]}));
  if(on("llamadas"))out.push(block({type:"personas",items:[{nombre:"Paula Ríos",rol:"Compras · decide el proveedor",leImporta:"precio por volumen y consistencia del tueste",fuente:PITCH_FILES.call,cita:"120 kg al mes"}]}));
  if(on("whatsapp"))out.push(block({type:"brecha",titulo:"El precio quedó en un audio",encontre:[{texto:"Marina, tu antecesora, ofreció $16.500/kg por 120 kg al mes el 24 de noviembre.",fuente:PITCH_FILES.audio,cita:"dieciséis mil quinientos el kilo"}],falta:"No existe una propuesta escrita con ese precio. Marina ya no trabaja en la empresa.",recomiendo:on("drive")?"Solicita autorización a Martín antes de enviar la propuesta. La lista es $17.500/kg: el descuento es de 5,71%.":"Conecta Drive para comprobar el precio de lista antes de solicitar una autorización."}));
  if(on("whatsapp")&&on("drive")&&on("llamadas"))out.push(block({type:"aprobacion-pitch"}));
  else out.push("Conecta WhatsApp, Drive y Llamadas en Mi espacio para preparar la solicitud con sus evidencias. No se completa información de fuentes desconectadas.");
  if(on("slack"))out.push(block({type:"areas",titulo:"Operaciones ya confirmó",items:[{area:"Operaciones",texto:"La muestra de 2 kg fue entregada y recibida el 25 de noviembre.",quien:"Diego",fuente:PITCH_FILES.ops,cita:"Entregada y recibida la muestra"}]}));
  if(on("reishi"))out.push(block(finanzas?{type:"resumen",titulo:"Cuenta al día",kpis:[{label:"Detalle",valor:"Facturas y pagos",fuente:"reishi/detalle/casa-verde.md"}]}:{type:"candado",titulo:"Estado de cuenta",valor:"Al día",detalle:"Detalle visible solo para Finanzas",fuente:"reishi/resumen.md"}));
  return out.join("\n\n");
}

export function pitchAnswer(text:string,caso:Caso|undefined,connected:SourceId[],finanzas=false):string{
  const on=(id:SourceId)=>connected.includes(id);
  if(/casa verde|descuento|mart[ií]n|16[.,]?500|precio.*audio/i.test(text))return pitchBriefing(connected,finanzas);
  if(/caf[eé] altura|ficha t[eé]cnica/i.test(text)||caso==="retomar"){
    if(!on("whatsapp"))return "WhatsApp no está conectado. Actívalo en Mi espacio para consultar los compromisos de Café Altura.";
    if(!on("drive"))return "El compromiso de Café Altura está en WhatsApp, pero necesitas conectar Drive para revisar la ficha técnica antes de preparar su envío.";
    return [block({type:"resumen",titulo:"Café Altura: una ficha técnica que puedes enviar hoy",subtitulo:"Compromiso heredado de Marina · venció el 20 nov",kpis:[{label:"Cliente",valor:"Café Altura"},{label:"Pendiente",valor:"Ficha técnica de harina",estado:"warn",fuente:PITCH_FILES.followup}]}),block({type:"acuerdos",cliente:"Café Altura",items:[{que:"Enviar ficha técnica de la harina",acordo:"Marina",due:"2026-11-20",estado:"vencido",fuente:PITCH_FILES.followup},{que:"Mantener el precio del café de 2026 en enero",acordo:"Marina",estado:"vigente",fuente:PITCH_FILES.followup}]}),"La ficha técnica de ejemplo ya está disponible en Drive. Revísala antes de autorizar su envío simulado.",block({type:"borrador",cliente:"Café Altura",para:"Jorge Salinas",canal:"WhatsApp",efecto:"reasignar",pendiente:"enviar ficha técnica de la harina",due:"2026-11-30",contexto:"Demo · al autorizar se registra la entrega simulada de la ficha técnica",adjuntos:["drive/2026-11-30-ficha-tecnica-harina.md"],completaPendiente:true,texto:"Hola Jorge, soy Laura y desde hoy llevo tu cuenta. Te comparto la ficha técnica de la harina que quedó pendiente con Marina. Quedo atenta para coordinar la prueba de pan. Gracias por la espera."})].join("\n\n");
  }
  if(/hostal la ceiba/i.test(text)&&/mensaje|redact|reactiv/i.test(text)){
    if(!on("drive")||!on("whatsapp"))return "Conecta Drive y WhatsApp antes de preparar un mensaje para Hostal La Ceiba: necesitamos revisar la cotización y el contacto.";
    return block({type:"borrador",cliente:"Hostal La Ceiba",para:"Andrés Mejía",canal:"WhatsApp",efecto:"reactivar",contexto:"Demo · oportunidad heredada, sin cierre",texto:"Hola Andrés, soy Laura y recibí tu cuenta de Marina. Vi la cotización de café de origen de 30 kg al mes y que preferías retomarla antes de diciembre. ¿Sigue siendo un buen momento para revisar la propuesta?"});
  }
  if(caso==="rescatar"||/oportunidad|pipeline|cotizaci[oó]n|reactiva/i.test(text)){
    if(!on("drive"))return "Conecta Drive para ver las cotizaciones pendientes. No se muestran oportunidades sin su fuente.";
    return [block({type:"resumen",titulo:"Dos oportunidades para recuperar en tu pipeline",subtitulo:"Cotizaciones existentes sin respuesta · no son ventas cerradas",kpis:[{label:"Oportunidades",valor:"2"},{label:"Origen",valor:"Drive · cotizaciones"}]}),block({type:"tarjetas",items:[{cliente:"Hostal La Ceiba",quePidio:"Café de origen · 30 kg/mes",porQueSeParo:"Cotización sin respuesta; confirmar el interés actual antes de darla por activa",ultimoContacto:"Cotización · 14 ago",aQuien:on("whatsapp")?"Andrés Mejía":undefined,fuente:"drive/2026-08-14-cotizacion-hostal-la-ceiba.md"},{cliente:"Panadería Trigal",quePidio:"Harina de fuerza · 500 kg/mes",porQueSeParo:"Cotización sin respuesta y sin nombre de contacto",ultimoContacto:"Cotización · 11 jun",fuente:"drive/2026-06-11-cotizacion-panaderia-trigal.md"}]}),"El siguiente paso es validar contacto e interés. Las oportunidades todavía no se marcan como reactivadas ni cerradas."].join("\n\n");
  }
  return "Este es el recorrido guiado del pitch con datos de ejemplo, sin un modelo de IA en vivo. Puedes pedirme el briefing de Casa Verde, el pendiente de Café Altura o las dos oportunidades por recuperar. Cada dato disponible lleva su fuente.";
}

/** These three entry questions keep the deterministic pitch; follow-ups go to the private assistant. */
export function isPreparedPitchQuestion(text:string):boolean{
  if(/\b(?:otra[s]?|ideas?|alternativas?|contin[uú]a|siguiente|m[aá]s)\b/i.test(text))return false;
  return (/casa verde/i.test(text)&&/(reuni[oó]|reunirme|negoci|briefing|necesito saber|debo saber|prepar|ficha)/i.test(text))
    || (/caf[eé] altura/i.test(text)&&/(pendiente|prometi[oó]|qu[eé] falta|qu[eé] qued[oó])/i.test(text))
    || /(qu[eé] (?:clientes|oportunidades)|oportunidades puedo|cotizaci[oó]n.*(?:no cerr|sin respuesta)|clientes.*no cerramos)/i.test(text)
    || (/hostal la ceiba/i.test(text)&&/mensaje|redact|reactiv/i.test(text));
}
