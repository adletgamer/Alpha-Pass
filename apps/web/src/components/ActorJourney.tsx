"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLot } from "@/lib/store";
import type { OperationRole } from "@/lib/operation";

const ACTORS: { role: OperationRole; title: string; action: string; href: string }[] = [
  { role: "cooperativa", title: "1 · Cooperativa", action: "Valida parcelas y ancla el pasaporte", href: "/cooperativa" },
  { role: "importador", title: "2 · Importador", action: "Revisa el lote y fondea el escrow", href: "/importador" },
  { role: "verificador", title: "3 · Verificador", action: "Aporta evidencia y firma cada hito", href: "/verificador" },
];

export function ActorJourney() {
  const { lot, operation, preview } = useLot();
  const path = usePathname();
  const currentRole = path.includes("cooperativa") ? "cooperativa" : path.includes("importador") ? "importador" : path.includes("verificador") ? "verificador" : undefined;
  const progress = operation.view?.progress;
  const parcelsChecked = Boolean(progress?.risks) || lot.parcels.some((parcel) => parcel.risk !== "pendiente");
  const passportReady = Boolean(progress?.anchorHash || lot.passportRoot);
  const escrowFunded = Boolean(progress?.escrow?.fundConfirmed || lot.escrow?.funded);
  const attestedCount = Math.max(Object.keys(progress?.attestationHashes ?? {}).length, lot.attestations.length);
  const releasedCount = Math.max(Object.keys(progress?.releaseHashes ?? {}).length, Object.values(lot.escrow?.released ?? {}).filter(Boolean).length);

  const actorState: Record<OperationRole, { status: string; done: boolean; note: string }> = {
    cooperativa: {
      status: passportReady ? "Pasaporte anclado" : parcelsChecked ? "Parcelas revisadas" : "Pendiente",
      done: passportReady,
      note: passportReady ? "Origen registrado" : parcelsChecked ? "Falta anclar el pasaporte" : "Empieza verificando las parcelas",
    },
    importador: {
      status: escrowFunded ? "Pago fondeado" : progress?.escrow?.contractId || lot.escrow ? "Escrow creado" : "Pendiente",
      done: escrowFunded,
      note: escrowFunded ? `${releasedCount}/3 pagos liberados` : progress?.escrow?.contractId || lot.escrow ? "Falta confirmar el fondeo" : passportReady ? "Falta crear y fondear el escrow" : "Se habilita al anclar el pasaporte",
    },
    verificador: {
      status: attestedCount === 3 ? "3 hitos firmados" : `${attestedCount}/3 hitos firmados`,
      done: attestedCount === 3,
      note: attestedCount === 3 ? "Pruebas registradas" : "Firma evidencia en cada hito",
    },
  };

  return (
    <section className="actor-journey" aria-labelledby="actor-journey-title">
      <div className="actor-journey-heading">
        <div>
          <p className="actor-journey-eyebrow">Un lote · tres actores · pagos por evidencia</p>
          <h2 id="actor-journey-title">Así avanza la operación</h2>
        </div>
        <span className="actor-journey-total">{releasedCount}/3 pagos completados</span>
      </div>
      <ol className="actor-journey-steps">
        {ACTORS.map((actor) => {
          const state = actorState[actor.role];
          const current = actor.role === currentRole;
          const href = preview ? undefined : operation.invite(actor.role) ?? actor.href;
          return (
            <li key={actor.role} className="actor-journey-step" data-current={current || undefined} data-done={state.done || undefined}>
              <div className="actor-journey-step-top">
                <h3>{actor.title}</h3>
                <span className={`pill ${state.done ? "pill-ok" : "pill-wait"}`}>{state.status}</span>
              </div>
              <p>{actor.action}</p>
              <small>{state.note}</small>
              {href && !currentRole && <Link href={href}>Abrir vista</Link>}
              {href && currentRole && !current && <Link href={href}>Ver esta vista</Link>}
            </li>
          );
        })}
      </ol>
      <p className="actor-journey-cycle">Para cada hito: el verificador firma la prueba → el importador libera el tramo acordado.</p>
      <p className="actor-journey-trust">El dinero espera en un escrow de Trustless Work y solo se mueve con prueba. Alpha Pass no custodia fondos ni es una aseguradora: aporta la evidencia verificable de cada pago.</p>
    </section>
  );
}
