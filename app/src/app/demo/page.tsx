"use client";

import { useRouter } from "next/navigation";
import { PITCH_DEMO, PITCH_TODAY } from "@/lib/pitch-config";
import { parseProfile, saveProfile } from "@/lib/profile";
import { resetPitchState } from "@/lib/pitch-store";
import { SOURCES } from "@/lib/sources";
import { clearChatMemory } from "@/lib/chat-memory";

export default function Demo(){
  const router=useRouter();
  const start=()=>{
    // Explicit entry only: never replace an existing employee profile on page load.
    const previous=localStorage.getItem("mycelium.profile.v1");
    if(previous&&!localStorage.getItem("mycelium.pitch.previous-profile"))localStorage.setItem("mycelium.pitch.previous-profile",previous);
    clearChatMemory();resetPitchState();
    saveProfile({nombre:"Laura",rol:"Ejecutiva comercial",area:"ventas",ruta:"nuevo",situacion:"Recibo la cartera de Marina, que ya no trabaja en la empresa",objetivos:"Preparar la reunión de Casa Verde, retomar compromisos y recuperar oportunidades",connected:SOURCES.map(s=>s.id),finanzas:false,modulos:["truffle"],completedAt:PITCH_TODAY,mapValidated:true});
    localStorage.removeItem("mycelium.onboarding.draft.v2");
    localStorage.setItem("mycelium.tour.v1",JSON.stringify({status:"done",step:0}));
    router.push("/");
  };
  const onboarding=()=>{localStorage.setItem("mycelium.onboarding.draft.v2",JSON.stringify({fase:"bienvenida",paso:0,respuestas:{nombre:["Laura"]}}));router.push("/onboarding")};
  const restore=()=>{const raw=localStorage.getItem("mycelium.pitch.previous-profile"),profile=parseProfile(raw);if(profile){saveProfile(profile);localStorage.removeItem("mycelium.pitch.previous-profile");router.push("/")}};
  return <section className="pitch-entry"><div className="eyebrow">Demo del pitch · 30 nov 2026</div><h1>El conocimiento se queda.</h1><p>Laura acaba de recibir la cartera de Marina. Mañana se reúne con Casa Verde y necesita llegar con el contexto completo.</p><ol><li>Consulta el briefing y abre las fuentes.</li><li>Autoriza la solicitud de descuento y simula la decisión de Martín.</li><li>Vuelve a tu cartera: Café Altura y dos oportunidades esperan.</li></ol><button className="btn-cta" onClick={start} disabled={!PITCH_DEMO}>Entrar como Laura y reiniciar recorrido →</button><button className="btn-ghost pitch-restore" onClick={onboarding}>Ver onboarding</button><button className="btn-ghost pitch-restore" onClick={restore}>Restaurar mi perfil anterior</button><small>{PITCH_DEMO?"Datos de ejemplo y respuestas preparadas. Las decisiones se guardan solo en este navegador. No hay envíos externos ni una respuesta real de Martín.":"Este despliegue no tiene habilitada la demo del pitch."}</small></section>;
}
