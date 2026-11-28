"use client";

import Link from "next/link";
import type { ClientDossier } from "@/lib/clients";
import { useProfile } from "@/lib/useBrain";
import { contactChip, ESTADO_CHIP, useClients } from "@/lib/useClients";
import StageBar from "@/components/StageBar";

export default function Clientes() {
  const { profile, ready } = useProfile();
  const clients = useClients<ClientDossier[]>(ready ? profile?.connected ?? ["crm", "reuniones", "correos", "propuestas", "calendario"] : undefined);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="eyebrow">Clientes</div>
      <h1 className="serif mt-2 text-[40px] leading-tight">Cada cuenta, con todo su contexto</h1>
      <p className="mt-2 max-w-2xl text-ink-2">
        Avance, historial, acuerdos y tiempo de cada cliente. Si recibes una cuenta de otra persona, aquí está todo lo que pasó.
      </p>

      {clients === undefined && <div className="mt-8 h-40 animate-pulse rounded-[16px] bg-white/[0.03]" />}
      {clients === null && <p className="mt-8 text-danger">No pude cargar los clientes.</p>}
      {clients && clients.length === 0 && <p className="mt-8 text-ink-2">No hay clientes en las fuentes conectadas. ¿Está conectado el CRM?</p>}

      {clients && clients.length > 0 && (
        <div className="mt-8 grid gap-3">
          {clients.map((c) => {
            const est = ESTADO_CHIP[c.estado] ?? { cls: "chip-neutral", label: c.estado || "Sin estado" };
            const vencidos = c.pendientes.filter((p) => p.estado === "vencido").length;
            const abiertos = c.pendientes.filter((p) => p.estado !== "hecho").length;
            const contacto = contactChip(c.perdido ? undefined : c.diasSinContacto);
            return (
              <Link key={c.slug} href={`/clientes/${c.slug}`} className="card grid items-center gap-4 p-5 transition hover:border-cta/50 md:grid-cols-[1.4fr_1fr_1fr_auto]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="serif text-[22px]">{c.empresa}</span>
                    <span className={`chip ${est.cls}`}>{est.label}</span>
                    {c.responsablesAnteriores.length > 0 && <span className="chip chip-neutral">Cambió de responsable</span>}
                  </div>
                  <div className="mt-1 text-[13px] text-ink-2">
                    {c.sector || "Sector no consta"} · Responsable: {c.responsable ?? "no consta"}
                  </div>
                </div>
                <StageBar etapa={c.etapa} perdido={c.perdido} compact />
                <div className="space-y-1 text-[13px]">
                  <div className="text-ink-2">
                    {c.diasEnProceso !== undefined ? <><span className="text-ink">{c.diasEnProceso} días</span> desde el primer contacto</> : "Inicio no consta"}
                  </div>
                  {!c.perdido && <span className={`chip ${contacto.cls}`}>{contacto.label}</span>}
                </div>
                <div className="flex flex-wrap gap-2 md:flex-col md:items-end">
                  {vencidos > 0 && <span className="chip chip-danger">{vencidos} {vencidos === 1 ? "vencido" : "vencidos"}</span>}
                  <span className="chip chip-neutral">{abiertos} {abiertos === 1 ? "pendiente" : "pendientes"}</span>
                  {c.proximoEvento && <span className="chip chip-ok">Reunión {c.proximoEvento.fecha}</span>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
