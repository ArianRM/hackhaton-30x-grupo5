"use client";

export type DictationCallbacks={onText:(text:string)=>void;onPhase:(phase:"starting"|"listening"|"finishing")=>void;onFinal:(text:string)=>void};
const aborted=()=>new DOMException("Escucha cancelada","AbortError");
/** Live Sol STT. Provider hypotheses replace the text; only completed can submit a question. */
export async function dictate(signal:AbortSignal,callbacks:DictationCallbacks){
  if(!navigator.mediaDevices?.getUserMedia||typeof AudioWorkletNode==="undefined")throw new Error("Este navegador no admite la escucha en vivo. Puedes escribir tu pregunta.");
  callbacks.onPhase("starting");
  const audio=new AudioContext(),resume=audio.resume();void resume.catch(()=>{});let media:MediaStream|undefined,socket:WebSocket|undefined,node:AudioWorkletNode|undefined,source:MediaStreamAudioSourceNode|undefined;
  let terminal=false,stopping=false,ready=false,latest="",heard=false,voicedFrames=0,silenceFrames=0,frames=0;
  const timers:ReturnType<typeof setTimeout>[]=[];
  const cleanupCapture=()=>{if(node){node.port.onmessage=null;node.disconnect()}source?.disconnect();media?.getTracks().forEach(t=>t.stop());if(audio.state!=="closed")void audio.close().catch(()=>{})};
  let rejectDone:(reason:unknown)=>void=()=>{};
  const abort=()=>{terminal=true;cleanupCapture();socket?.close();rejectDone(aborted())};
  signal.addEventListener("abort",abort,{once:true});
  try{
    media=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    signal.throwIfAborted();if(document.hidden)throw aborted();await resume;
    const response=await fetch("/truffle-api/live",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}",signal});
    const session=await response.json();if(!response.ok){if(response.status===401)window.dispatchEvent(new Event("mycelium:assistant-unlock"));throw new Error(session.error||"No pude iniciar la escucha.")}
    signal.throwIfAborted();socket=new WebSocket(session.url);const ws=socket;
    const done=new Promise<void>((resolve,reject)=>{
      rejectDone=reject;
      const fail=(message:string)=>{if(terminal)return;terminal=true;cleanupCapture();ws.close();reject(new Error(message))};
      const finish=()=>{
        if(stopping||terminal)return;stopping=true;cleanupCapture();callbacks.onPhase("finishing");
        if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify({type:"stop"}));
        timers.push(setTimeout(()=>fail("No llegó la transcripción final. Tu pregunta no se envió."),12000));
      };
      ws.onopen=()=>ws.send(JSON.stringify({type:"start",token:session.token}));
      ws.onerror=()=>fail("La conexión de voz se interrumpió. Puedes volver a intentarlo.");
      ws.onclose=()=>{if(!terminal)fail("La escucha terminó antes de completar tu pregunta. No se envió el texto.")};
      ws.onmessage=async event=>{
        if(terminal)return;let data:{type:string;text?:string};try{data=JSON.parse(String(event.data))}catch{return}
        if(data.type==="error"){fail("El servicio no pudo completar la escucha. Tu pregunta no se envió.");return}
        if(data.type==="transcript"){
          if(typeof data.text!=="string")return;latest=data.text.trim();
          if(latest.length>1800){fail("La pregunta es demasiado larga. Intenta una versión más breve.");return}callbacks.onText(latest);return;
        }
        if(data.type==="completed"){
          if(typeof data.text==="string")latest=data.text.trim();
          terminal=true;cleanupCapture();ws.close();
          if(!heard||!latest||latest.length>1800){reject(new Error("No se reconoció una pregunta clara. Inténtalo de nuevo."));return}
          callbacks.onText(latest);callbacks.onFinal(latest);resolve();return;
        }
        if(data.type!=="ready"||stopping||ready)return;ready=true;
        try{
          await audio.audioWorklet.addModule("/audio/pcm-capture.js");signal.throwIfAborted();if(terminal)return;
          source=audio.createMediaStreamSource(media!);node=new AudioWorkletNode(audio,"truffle-pcm-capture");
          const mute=audio.createGain();mute.gain.value=0;source.connect(node);node.connect(mute);mute.connect(audio.destination);
          node.port.onmessage=event=>{
            if(stopping||terminal||ws.readyState!==WebSocket.OPEN)return;
            const {pcm,rms}=event.data as {pcm:ArrayBuffer;rms:number};frames++;
            if(pcm.byteLength!==3200)return;
            // Two voiced frames ignore clicks; 1.3 seconds of silence submits a completed utterance.
            if(rms>.012){voicedFrames++;silenceFrames=0;if(voicedFrames>=2)heard=true}else{voicedFrames=0;if(heard)silenceFrames++}
            if(ws.bufferedAmount>128000){fail("La conexión es demasiado lenta para escuchar en vivo. No se envió la pregunta.");return}
            ws.send(pcm);
            if(heard&&silenceFrames>=13)finish();
            else if(!heard&&frames>=80)fail("No detecté voz. Pulsa el micrófono cuando estés listo.");
          };
          callbacks.onPhase("listening");
          timers.push(setTimeout(()=>heard?finish():fail("No detecté una pregunta."),Math.min(45,Number(session.maxSeconds)||45)*1000));
        }catch(e){if(!terminal){terminal=true;cleanupCapture();ws.close();reject(e)}}
      };
      timers.push(setTimeout(()=>{if(!node&&!terminal)fail("El servicio de voz tardó demasiado en iniciar.")},10000));
    });
    await done;
  }finally{terminal=true;timers.forEach(clearTimeout);signal.removeEventListener("abort",abort);cleanupCapture();socket?.close()}
}
