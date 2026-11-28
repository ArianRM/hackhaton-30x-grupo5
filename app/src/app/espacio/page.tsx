"use client";

import { useRouter } from "next/navigation";
import { answersText, areaById, clearDraft, draftFromProfile, joinAns, saveDraft } from "@/lib/onboarding";
import { clearProfile } from "@/lib/profile";
import { SOURCES, type SourceId } from "@/lib/sources";
import { useProfile } from "@/lib/useBrain";
import { setTour, startTour } from "@/lib/tour";
import { recommendationReason, withPrincipal, WORKSPACE_MODULES } from "@/lib/workspace";
import ModuleCard from "@/components/ModuleCard";
import BaseFeatures from "@/components/BaseFeatures";
import ModuleIcon from "@/components/ModuleIcon";
import { IconCheck, IconLock } from "@/components/icons";

/** Mi espacio: the context Mycelium built in onboarding, the active modules and the sources Truffle reads. */
export default function Espacio() {
  const router = useRouter();
  const { profile, ready, update } = useProfile();
  if (!ready || !profile?.completedAt) return null;

  const a = profile.respuestas ?? {};
  const areaId = a.area?.[0];
  const text = answersText(a);
  const modulos = profile.modulos ? withPrincipal(profile.modulos) : WORKSPACE_MODULES.map((m) => m.id);
  const [principal, ...rest] = WORKSPACE_MODULES;

  const toggleModule = (id: string) => update({ ...profile, modulos: modulos.includes(id) ? modulos.filter((x) => x !== id) : [...modulos, id] });
  const toggleSource = (id: SourceId) => update({ ...profile, connected: profile.connected.includes(id) ? profile.connected.filter((x) => x !== id) : [...profile.connected, id] });

  function edit() {
    saveDraft(draftFromProfile(profile!, "preguntas"));
    router.push("/onboarding");
  }
  function restart() {
    if (!window.confirm("Se borrarán tu perfil, tus módulos y las fuentes autorizadas, y volverás a la bienvenida. ¿Continuar?")) return;
    clearDraft();
    clearProfile();
    setTour(null);
    router.push("/onboarding");
  }

  const rows = ([
    ["Situación", profile.ruta === "nuevo" ? "Nuevo en la empresa" : profile.ruta === "actual" ? "Ya trabajaba en la empresa" : ""],
    ["Área", areaById(areaId)?.label ?? profile.area ?? ""],
    ["Rol", profile.rol ?? ""], ["Equipo", profile.equipo ?? ""],
    ["Responsabilidades", profile.responsabilidades ?? ""], ["Funciones", profile.funciones ?? ""],
    ["Tareas frecuentes", profile.ruta === "actual" ? profile.rutina ?? "" : ""],
    ["Objetivos", profile.objetivos ?? ""], ["Herramientas", profile.herramientas ?? joinAns(a.herramientas)],
    ["Trabaja con", profile.interacciones ?? ""], ["Quiere optimizar", profile.optimizar ?? ""],
    ["Espera de Mycelium", profile.expectativa ?? ""],
  ] as [string, string][]).filter(([, v]) => v);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="eyebrow">Mi espacio</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">{profile.nombre ? `${profile.nombre}, así` : "Así"} te conoce Mycelium</h1>
      <p className="mt-2 max-w-2xl text-ink-2">Truffle usa este contexto en cada respuesta. Cambia tus módulos o tus fuentes cuando quieras; se guarda al instante.</p>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <section className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] uppercase tracking-wider text-eyebrow">Tu perfil</h2>
            <button onClick={edit} className="btn-ghost text-[13px]">Editar respuestas</button>
          </div>
          {rows.length ? (
            <dl className="mt-4 grid gap-x-6 gap-y-3 text-[13px] sm:grid-cols-[150px_1fr]">
              {rows.map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-ink-2">{k}</dt><dd>{v}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 text-[13px] text-ink-2">Tu perfil es de la versión anterior del onboarding. Edita tus respuestas para completarlo.</p>
          )}
        </section>

        <section className="card p-6">
          <h2 className="text-[12px] uppercase tracking-wider text-eyebrow">Fuentes que Truffle puede leer</h2>
          <p className="mt-1 text-[12px] text-ink-2">Lo que no autorices queda fuera de todas las respuestas.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {SOURCES.map((s) => {
              const on = profile.connected.includes(s.id);
              return (
                <button key={s.id} onClick={() => toggleSource(s.id)} aria-pressed={on} className="ob-option flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[13px] text-ink-2 hover:text-ink">
                  {on && <IconCheck className="h-3.5 w-3.5 text-cta" />}
                  {s.name}
                </button>
              );
            })}
          </div>
          <p className="mt-4 flex items-start gap-2 text-[12px] text-ink-2">
            <IconLock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {profile.finanzas ? "Eres de Finanzas: ves el detalle de pagos." : "El detalle de pagos es solo para Finanzas. Los chats no autorizados nunca se leen."}
          </p>
        </section>
      </div>

      <section className="mt-10">
        <h2 className="serif text-[26px]">Tus módulos</h2>
        <p className="mt-1 text-[13px] text-ink-2">Las recomendaciones salen de tu perfil, pero puedes activar cualquiera.</p>
        <div className="panel-decide mt-5 flex flex-wrap items-center gap-4 p-5">
          <ModuleIcon icon={principal.icon} color={principal.color} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2"><span className="text-[16px] font-medium">{principal.name}</span><span className="chip chip-decide">Módulo principal</span></div>
            <p className="mt-1 text-[13px] text-ink-2">{principal.utilidad}</p>
          </div>
          <span className="flex items-center gap-2 text-[13px] text-cta"><IconCheck className="h-4 w-4" /> Siempre activo</span>
        </div>
        <div className="mt-4"><BaseFeatures /></div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((m) => <ModuleCard key={m.id} m={m} on={modulos.includes(m.id)} reason={recommendationReason(m, areaId, text)} onToggle={() => toggleModule(m.id)} />)}
        </div>
      </section>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <button onClick={() => { startTour(); router.push("/"); }} className="btn-ghost text-[13px]">Ver el tour de nuevo</button>
        <button onClick={restart} className="text-[13px] text-ink-2 underline-offset-4 hover:text-danger hover:underline">Volver a empezar el onboarding desde cero</button>
      </div>
    </div>
  );
}
