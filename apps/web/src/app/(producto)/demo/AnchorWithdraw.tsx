"use client";

// Retiro SEP-24: la cooperativa convierte el USDC cobrado en moneda local con un anchor.
// 1) inicia sesión en el anchor firmando un challenge SEP-10 con su wallet,
// 2) completa el formulario del anchor en una ventana aparte (sus datos van al anchor, no a Alpha Pass),
// 3) firma el envío del USDC al anchor (Alpha Pass paga la comisión),
// 4) sigue el estado hasta que el anchor confirma el pago en moneda local.
import { useEffect, useRef, useState } from "react";
import styles from "./demo.module.css";

type Phase = "idle" | "auth" | "form" | "send" | "settling" | "done" | "error";

interface AnchorTx {
  id: string;
  status: string;
  amount_in?: string;
  amount_out?: string;
  amount_fee?: string;
  stellar_transaction_id?: string;
  more_info_url?: string;
  message?: string;
}

const STATUS_TEXT: Record<string, string> = {
  incomplete: "Esperando que completes el formulario del anchor.",
  pending_user_transfer_start: "El anchor espera tu envío de USDC.",
  pending_user_transfer_complete: "El anchor recibió el USDC.",
  pending_anchor: "El anchor está procesando el pago en moneda local.",
  pending_external: "El pago está en camino a tu cuenta bancaria.",
  pending_stellar: "El anchor está confirmando en Stellar.",
  completed: "Retiro completado.",
  refunded: "El anchor devolvió el USDC.",
  expired: "El retiro expiró. Inicia uno nuevo.",
  error: "El anchor reportó un error.",
};

const EXPLORER = "https://stellar.expert/explorer/testnet";

async function anchorCall<T>(body: Record<string, unknown>, jwt?: string): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (jwt) headers["x-anchor-token"] = jwt;
  const res = await fetch("/api/anchor", { method: "POST", headers, body: JSON.stringify(body) });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.message ?? `El anchor respondió ${res.status}.`);
  return data as T;
}

export function AnchorWithdraw({ address, onSponsored }: { address: string; onSponsored?: (fee: number) => void }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [jwt, setJwt] = useState<string>();
  const [tx, setTx] = useState<AnchorTx>();
  const [domain, setDomain] = useState<string>();
  const [error, setError] = useState<string>();
  const [paymentHash, setPaymentHash] = useState<string>();
  const popup = useRef<Window | null>(null);

  useEffect(() => {
    anchorCall<{ domain: string }>({ action: "info" }).then((i) => setDomain(i.domain)).catch(() => setDomain(undefined));
  }, []);

  // Sigue el estado del retiro mientras el anchor lo procesa.
  useEffect(() => {
    if (!jwt || !tx?.id || phase === "done" || phase === "idle" || phase === "error") return;
    const timer = window.setInterval(async () => {
      try {
        const next = await anchorCall<AnchorTx>({ action: "status", id: tx.id }, jwt);
        setTx(next);
        if (next.status === "pending_user_transfer_start" && phase === "form") {
          popup.current?.close();
          setPhase("send");
        }
        if (next.status === "completed") setPhase("done");
        if (["error", "expired", "refunded"].includes(next.status)) {
          setPhase("error");
          setError(next.message ?? STATUS_TEXT[next.status]);
        }
      } catch {
        /* reintenta en el siguiente ciclo */
      }
    }, 4000);
    return () => window.clearInterval(timer);
  }, [jwt, tx?.id, phase]);

  async function start() {
    setError(undefined);
    // La ventana se abre en el clic para que el navegador no la bloquee.
    popup.current = window.open("about:blank", "alpha-pass-anchor", "width=480,height=760");
    try {
      setPhase("auth");
      const { signSep10Challenge } = await import("@/lib/wallet");
      const challenge = await anchorCall<{ transaction: string; networkPassphrase: string }>({ action: "challenge", account: address });
      const signed = await signSep10Challenge(challenge.transaction, {
        networkPassphrase: challenge.networkPassphrase, expectedAddress: address, homeDomain: domain,
      });
      const { token } = await anchorCall<{ token: string }>({ action: "token", signedXdr: signed });
      setJwt(token);
      const withdraw = await anchorCall<{ id: string; url: string }>({ action: "withdraw", account: address, amount: 10 }, token);
      setTx({ id: withdraw.id, status: "incomplete" });
      if (popup.current && !popup.current.closed) popup.current.location.href = withdraw.url;
      else popup.current = window.open(withdraw.url, "alpha-pass-anchor", "width=480,height=760");
      setPhase("form");
    } catch (err) {
      popup.current?.close();
      setPhase("error");
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  async function send() {
    if (!jwt || !tx) return;
    setError(undefined);
    try {
      const { signXdr } = await import("@/lib/wallet");
      const payment = await anchorCall<{ unsignedXdr: string }>({ action: "payment", id: tx.id, account: address }, jwt);
      const signedXdr = await signXdr(payment.unsignedXdr, { expectedAddress: address });
      const res = await fetch("/api/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit", kind: "classic", signedXdr }) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.message ?? "No se pudo enviar el USDC al anchor.");
      setPaymentHash(data.hash);
      if (data.sponsoredFee) onSponsored?.(data.sponsoredFee);
      setPhase("settling");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  const statusText = tx ? STATUS_TEXT[tx.status] ?? tx.status : undefined;

  return (
    <section className={styles.cashout} aria-labelledby="retiro-anchor">
      <div>
        <h3 id="retiro-anchor">Cobra en soles</h3>
        <p>
          Un anchor de Stellar convierte el USDC en moneda local y lo deposita en tu cuenta bancaria.
          {domain && <> En Testnet usamos el anchor de referencia de la SDF ({domain}); acepta retiros de 1 a 10 USDC.</>}
        </p>
      </div>

      <ol className={styles.cashoutSteps}>
        <li data-done={Boolean(jwt)}>Inicia sesión en el anchor con tu wallet</li>
        <li data-done={phase === "send" || phase === "settling" || phase === "done"}>Completa el formulario del anchor</li>
        <li data-done={phase === "settling" || phase === "done"}>Envía 10 USDC al anchor</li>
        <li data-done={phase === "done"}>Recibe el pago en tu banco</li>
      </ol>

      {statusText && <p className={styles.cashoutStatus} role="status">{statusText}{tx?.amount_out && phase === "done" ? ` Recibiste ${tx.amount_out}.` : ""}</p>}
      {error && <p className="error" role="alert">{error}</p>}

      <div className="product-inline-actions">
        {(phase === "idle" || phase === "error") && (
          <button className="btn" type="button" onClick={start}>Retirar 10 USDC</button>
        )}
        {phase === "auth" && <button className="btn" type="button" disabled>Firma el inicio de sesión en tu wallet…</button>}
        {phase === "form" && (
          <button className="btn btn-ghost" type="button" onClick={() => popup.current?.focus()}>Volver al formulario del anchor</button>
        )}
        {phase === "send" && <button className="btn" type="button" onClick={send}>Enviar {Number(tx?.amount_in ?? 10)} USDC al anchor</button>}
        {paymentHash && <a className="btn btn-ghost" href={`${EXPLORER}/tx/${paymentHash}`} target="_blank" rel="noreferrer">Ver el envío en Stellar</a>}
        {tx?.more_info_url && <a className="btn btn-ghost" href={tx.more_info_url} target="_blank" rel="noreferrer">Detalle en el anchor</a>}
      </div>
    </section>
  );
}
