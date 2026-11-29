/** Produce human-readable speech without reading raw visualization JSON, source paths or code aloud. */
export function speechText(markdown:string):string{
  const plain=markdown.replace(/```mycelium\s*\n([\s\S]*?)```/g,(_whole,raw:string)=>{
    try{const b=JSON.parse(raw);if(b.type==="aprobacion-pitch")return "Puedes revisar y autorizar la solicitud de descuento en pantalla. La decisión de Finanzas se simula por separado.";
      const parts:string[]=[];
      const visit=(value:unknown,key="")=>{
        if(["fuente","file","cita","type","estado","postura","efecto","adjuntos","completaPendiente"].includes(key))return;
        if(typeof value==="string")parts.push(value);
        else if(Array.isArray(value))value.forEach(v=>visit(v));
        else if(value&&typeof value==="object")for(const [k,v]of Object.entries(value))visit(v,k);
      };visit(b);return parts.join(". ");
    }catch{return ""}
  }).replace(/```[\s\S]*?```/g,"").replace(/`[^`]*\.md`/g,"").replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/https?:\/\/\S+/g,"").replace(/[*#_`>|]/g," ").replace(/\s+/g," ").trim();
  return plain;
}
/** Unicode-aware sentence chunks; no silent loss, even for long single sentences. */
export function speechChunks(text:string,max=2700):string[]{
  const out:string[]=[];let current="";
  for(const sentence of text.match(/[\s\S]+?(?:[.!?](?=\s|$)|$)/gu)??[]){
    const chars=Array.from(sentence);
    if(Array.from(current+sentence).length<=max){current+=sentence;continue}
    if(current.trim())out.push(current.trim());current="";
    while(chars.length>max)out.push(chars.splice(0,max).join(""));current=chars.join("");
  }
  if(current.trim())out.push(current.trim());return out;
}
