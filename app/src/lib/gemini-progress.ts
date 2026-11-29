/** Decode only the reply string from a partial JSON response; incomplete escapes stay buffered. */
export function partialReply(raw:string):string{
  const match=/(?<!\\)"reply"\s*:\s*"/.exec(raw);if(!match)return "";
  let out="";
  for(let i=match.index+match[0].length;i<raw.length;i++){
    const c=raw[i];if(c==='"')return out;
    if(c!=="\\"){out+=c;continue}
    const next=raw[++i];if(next===undefined)break;
    if(next==="u"){const hex=raw.slice(i+1,i+5);if(!/^[0-9a-f]{4}$/i.test(hex))break;out+=String.fromCharCode(parseInt(hex,16));i+=4}
    else{const escapes:Record<string,string>={'"':'"',"\\":"\\","/":"/",n:"\n",r:"\r",t:"\t",b:"\b",f:"\f"};if(!(next in escapes))break;out+=escapes[next]}
  }
  // Avoid exposing half a surrogate pair when the provider splits Unicode escapes.
  return out.replace(/[\uD800-\uDBFF]$/,"");
}
export function partialDecision(raw:string,key:"inScope"|"hypothetical"):boolean|undefined{
  const match=new RegExp(`(?<!\\\\)"${key}"\\s*:\\s*(true|false)(?=\\s*[,}])`).exec(raw);
  return match?match[1]==="true":undefined;
}
