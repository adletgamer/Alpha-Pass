"use client";

// Pasaporte del lote que se va sellando: un sello por cada hecho que queda en la
// cadena. El sello "cae" solo cuando el paso se confirma (responde a la acción de
// la persona), no como decoración.
import styles from "./demo.module.css";

export interface Stamp {
  key: string;
  label: string;
  detail: string;
  done: boolean;
  skipped?: boolean;
  /** Paso que corresponde ahora. */
  current?: boolean;
}

function StampMark({ label, index }: { label: string; index: number }) {
  // Cada sello entra con su propio ángulo, como sellos reales puestos a mano.
  const tilt = [-8, 5, -3, 9, -6, 4, -10][index % 7];
  const id = `stamp-arc-${index}`;
  return (
    <svg className={styles.stampInk} viewBox="0 0 120 120" style={{ "--tilt": `${tilt}deg` } as React.CSSProperties} aria-hidden="true">
      <defs>
        <path id={id} d="M 60 60 m -42 0 a 42 42 0 1 1 84 0 a 42 42 0 1 1 -84 0" />
      </defs>
      <circle cx="60" cy="60" r="55" fill="none" strokeWidth="3" />
      <circle cx="60" cy="60" r="33" fill="none" strokeWidth="1.5" />
      <text className={styles.stampArc}>
        <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">{`${label.toUpperCase()} · ALPHA PASS · STELLAR ·`}</textPath>
      </text>
      <path d="M45 61 l10 10 l21 -24" fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StampPassport({ lotId, stamps, released, total }: { lotId?: string; stamps: Stamp[]; released: number; total: number }) {
  const shares = [30, 50, 20];
  const amounts = shares.map((s) => (total * s) / 100);
  let left = released;
  const filled = amounts.map((a) => {
    const f = Math.max(0, Math.min(1, left / a));
    left -= a;
    return f;
  });
  const stampsDone = stamps.filter((s) => s.done).length;

  return (
    <section className={styles.passport} aria-labelledby="pasaporte-demo">
      <header className={styles.passportHead}>
        <div>
          <h2 id="pasaporte-demo">Pasaporte del lote</h2>
          <p className={styles.passportId}>{lotId ?? "Se emite al evaluar las parcelas"}</p>
        </div>
        <p className={styles.passportCount} aria-label={`${stampsDone} de ${stamps.length} sellos`}>
          <strong>{stampsDone}</strong>/{stamps.length} sellos
        </p>
      </header>

      <ol className={styles.stampGrid}>
        {stamps.map((s, i) => (
          <li key={s.key} className={styles.stampSlot} data-done={s.done} data-current={s.current} data-skipped={s.skipped}>
            {s.done && !s.skipped ? <StampMark label={s.label} index={i} /> : <span className={styles.stampEmpty} aria-hidden="true" />}
            <span className={styles.stampLabel}>{s.label}</span>
            <span className={styles.stampDetail}>{s.skipped ? "Omitido en este entorno" : s.done ? s.detail : s.current ? "Siguiente" : "Pendiente"}</span>
          </li>
        ))}
      </ol>

      <div className={styles.ledger} aria-label={`${released} de ${total} USDC liberados`}>
        <p className={styles.ledgerHead}><span>USDC liberado a la cooperativa</span><strong>{released} / {total}</strong></p>
        <div className={styles.ledgerBar}>
          {amounts.map((a, i) => (
            <span key={i} style={{ flexGrow: shares[i] }} data-full={filled[i] >= 1}>
              <i style={{ transform: `scaleX(${filled[i]})` }} />
              <em>{["Acopio", "Embarque", "Llegada"][i]} {a}</em>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
