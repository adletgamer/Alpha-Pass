import { MILESTONES, MILESTONE_LABEL, type EscrowState, type Lot, type Milestone } from "@/lib/domain";
import styles from "./Passport.module.css";
import { ProductHero, ProductMetrics } from "./ProductDisplay";

export const dateFormat = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeZone: "America/Lima" });

export function PassportHeader({ id, simulation }: { id: string; simulation: boolean }) {
  return (
    <ProductHero label="Pasaporte de lote" title={id} example={simulation} identifier description="Alpha Pass · Trazabilidad de origen" />
  );
}

export function PassportStats({ parcels, bags, attested }: { parcels: number; bags: number; attested: number }) {
  return (
    <ProductMetrics label="Resumen del pasaporte" items={[
      { label: "Parcelas incluidas", value: parcels },
      { label: "Sacos registrados", value: bags },
      { label: "Hitos atestados", value: `${attested}/${MILESTONES.length}` },
    ]} />
  );
}

export function Milestones({ attestations, released }: {
  attestations: { milestone: Milestone; issuer: string; date: Date }[];
  released?: EscrowState["released"];
}) {
  return (
    <section className={`card ${styles.section}`} aria-labelledby="hitos-del-pasaporte">
      <h2 id="hitos-del-pasaporte">Hitos del lote</h2>
      <ol className={styles.timeline}>
        {MILESTONES.map((milestone) => {
          const proof = attestations.find((attestation) => attestation.milestone === milestone);
          return (
            <li key={milestone}>
              <strong>{MILESTONE_LABEL[milestone]}</strong>
              <span className={`pill ${proof ? "pill-ok" : "pill-wait"}`}>{proof ? "Atestado" : "Pendiente"}</span>
              {proof && (
                <small>
                  {dateFormat.format(proof.date)} · Verificador{" "}
                  {/^G[A-Z2-7]{55}$/.test(proof.issuer) ? (
                    <a className="mono nowrap" href={`https://stellar.expert/explorer/testnet/account/${proof.issuer}`} target="_blank" rel="noreferrer" title={proof.issuer}>
                      {proof.issuer.slice(0, 6)}…{proof.issuer.slice(-4)}
                    </a>
                  ) : <span className="mono">{proof.issuer}</span>}
                </small>
              )}
              {released?.[milestone] && <small>Pago liberado · Ejemplo</small>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function PassportPreview({ lot }: { lot: Lot }) {
  const parcels = lot.parcels.filter((parcel) => parcel.risk === "sin_riesgo");
  return (
    <main className={`container product-shell ${styles.shell}`}>
      <PassportHeader id={lot.id} simulation />
      <PassportStats parcels={parcels.length} bags={parcels.reduce((total, parcel) => total + parcel.bags, 0)} attested={lot.attestations.length} />
      <div className={styles.grid}>
        <section className={`card ${styles.section}`} aria-labelledby="pruebas-lote">
          <h2 id="pruebas-lote" tabIndex={-1}>Evidencia de origen</h2>
          <dl className={styles.root}>
            <dt>Raíz Merkle de ejemplo</dt>
            <dd>{lot.passportRoot}</dd>
          </dl>
        </section>
        <Milestones attestations={lot.attestations.map((proof) => ({ ...proof, date: new Date(proof.timestamp) }))} released={lot.escrow?.released} />
      </div>
    </main>
  );
}
