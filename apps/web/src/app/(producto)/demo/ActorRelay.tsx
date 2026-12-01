"use client";

// Relevo de la operación: quién actúa ahora, quién espera y quién ya cumplió.
// Responde en un vistazo la pregunta que más se repite en la demo: "¿y ahora a quién le toca?".
import styles from "./demo.module.css";

export type RelayActor = "cooperativa" | "importador" | "verificador" | "alpha";
export type RelayState = "now" | "waiting" | "done";

export interface RelayLane {
  actor: RelayActor;
  name: string;
  job: string;
  /** Qué obtiene este actor al terminar. */
  gets: string;
  state: RelayState;
  you: boolean;
  /** Pasos hechos / pasos del actor. */
  progress: [number, number];
  address?: string | null;
}

const INITIAL: Record<RelayActor, string> = { cooperativa: "C", importador: "I", verificador: "V", alpha: "α" };
const STATE_TEXT: Record<RelayState, string> = { now: "Le toca ahora", waiting: "En espera", done: "Cumplió" };
const EXPLORER = "https://stellar.expert/explorer/testnet/account";

export function ActorRelay({ lanes, now, next, finished }: { lanes: RelayLane[]; now?: string; next?: string; finished: boolean }) {
  return (
    <div className={styles.relay}>
      <p className={styles.relayNow} role="status" aria-live="polite">
        {finished ? "Operación completa: el dinero se movió solo con prueba." : now ? <><strong>Ahora:</strong> {now}</> : "Elige tu rol y conecta tu wallet para empezar."}
        {!finished && next && <span>Después: {next}</span>}
      </p>
      <ol className={styles.relayLanes}>
        {lanes.map((lane) => (
          <li key={lane.actor} className={styles.relayLane} data-state={lane.state} data-actor={lane.actor}>
            <span className={styles.relayAvatar} aria-hidden>{INITIAL[lane.actor]}</span>
            <div className={styles.relayBody}>
              <div className={styles.relayHead}>
                <strong>{lane.name}{lane.you && <span className={styles.you}> · tú</span>}</strong>
                <span className={styles.relayPill}>{STATE_TEXT[lane.state]}</span>
              </div>
              <span className={styles.relayJob}>{lane.job}</span>
              <span className={styles.relayGets}>{lane.gets}</span>
              <span className={styles.relayMeter} aria-label={`${lane.progress[0]} de ${lane.progress[1]} pasos`}>
                {Array.from({ length: lane.progress[1] }, (_, i) => <i key={i} data-on={i < lane.progress[0] || undefined} />)}
              </span>
              {lane.address && (
                <a className={styles.relayAddress} href={`${EXPLORER}/${lane.address}`} target="_blank" rel="noopener">
                  {lane.address.slice(0, 6)}…{lane.address.slice(-4)}{lane.you ? " (tu wallet)" : " (cuenta de prueba)"}
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
