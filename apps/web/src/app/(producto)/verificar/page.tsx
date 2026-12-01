"use client";

// Verificación pública de una credencial de lote de Alpha Pass.
// La credencial llega en el fragmento del enlace (#vc=…), pegada o como archivo .json.
// El fragmento no viaja en la URL hacia el servidor: solo se envía al verificador de Alpha Pass.
import { useEffect, useState } from "react";
import Link from "next/link";
import { ProductHero } from "@/components/ProductDisplay";
import { decodeCredential } from "@/lib/vc";
import styles from "./verificar.module.css";

type Status = "ok" | "fail" | "pending";
interface Report {
  valid: boolean;
  checks: { id: string; label: string; status: Status; detail: string }[];
  lot?: { id: string; cooperative: string; bags: number; parcels: number; passportRoot: string; cooperativeAddress: string };
}

const ICON: Record<Status, string> = { ok: "✓", fail: "✕", pending: "…" };

async function requestVerification(credential: unknown): Promise<Report> {
  const res = await fetch("/api/credenciales/verificar", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.message ?? `El verificador respondió ${res.status}.`);
  return data as Report;
}

export default function VerificarPage() {
  const [text, setText] = useState("");
  const [report, setReport] = useState<Report>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function verify(credential: unknown) {
    setBusy(true);
    setError(undefined);
    setReport(undefined);
    try {
      setReport(await requestVerification(credential));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    const match = window.location.hash.match(/^#vc=([A-Za-z0-9_-]+)$/);
    if (!match) return;
    let vc: unknown;
    try {
      vc = decodeCredential(match[1]);
    } catch {
      queueMicrotask(() => setError("El enlace no contiene una credencial legible."));
      return;
    }
    queueMicrotask(() => {
      setText(JSON.stringify(vc, null, 2));
      void verify(vc);
    });
  }, []);

  function parseAndVerify(raw: string, message: string) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      setError(message);
      return;
    }
    void verify(parsed);
  }

  async function verifyFile(file: File) {
    if (file.size > 32 * 1024) {
      setError("La credencial debe pesar menos de 32 KB.");
      return;
    }
    const raw = await file.text();
    setText(raw);
    parseAndVerify(raw, "El archivo no es JSON válido.");
  }

  const anchorPending = report?.checks.some((c) => c.id === "anchor" && c.status === "pending");
  const verdict = !report ? null
    : report.valid ? "valid"
    : anchorPending && report.checks.every((c) => c.status !== "fail") ? "pending"
    : "invalid";

  return (
    <main className="container product-shell">
      <ProductHero
        label="Verificar credencial"
        title="¿Este lote es lo que dice ser?"
        description="Comprueba una credencial W3C de Alpha Pass sin cuenta ni wallet: quién la firmó, que nadie la alteró y que su pasaporte es el mismo que está anclado en Stellar."
      />

      <div className={styles.layout}>
        <section className="card" aria-labelledby="credencial">
          <h2 id="credencial">Credencial</h2>
          <label className={styles.field}>
            <span>Pega el JSON de la credencial</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={12}
              spellCheck={false}
              placeholder={'{"@context": ["https://www.w3.org/ns/credentials/v2"], …}'}
            />
          </label>
          <div className="product-inline-actions">
            <button className="btn" type="button" disabled={busy || !text.trim()} onClick={() => parseAndVerify(text, "Pega el JSON completo de la credencial.")}>
              {busy ? "Verificando…" : "Verificar"}
            </button>
            <label className={`btn btn-ghost ${styles.upload}`}>
              Subir archivo .json
              <input className={styles.file} type="file" accept="application/json,.json" onChange={(e) => e.target.files?.[0] && void verifyFile(e.target.files[0])} />
            </label>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </section>

        <section className="card" aria-labelledby="resultado" aria-live="polite">
          <div className="product-card-heading">
            <h2 id="resultado">Resultado</h2>
            {verdict === "valid" && <span className="pill pill-ok">Credencial válida</span>}
            {verdict === "pending" && <span className="pill pill-wait">Firmada, falta anclar</span>}
            {verdict === "invalid" && <span className="pill pill-alert">No válida</span>}
          </div>
          {!report && !busy && <p className="muted">Abre el enlace que comparte la cooperativa, pega la credencial o sube su archivo.</p>}
          {busy && <p className="muted">Comprobando la firma y leyendo LotPassport en Stellar…</p>}
          {report && (
            <>
              <ol className={styles.checks}>
                {report.checks.map((c) => (
                  <li key={c.id} data-status={c.status}>
                    <span className={styles.icon} aria-hidden>{ICON[c.status]}</span>
                    <div><strong>{c.label}</strong><p>{c.detail}</p></div>
                  </li>
                ))}
              </ol>
              {report.lot && (
                <dl className={styles.lot}>
                  <div><dt>Lote</dt><dd>{report.lot.id}</dd></div>
                  <div><dt>Cooperativa</dt><dd>{report.lot.cooperative}</dd></div>
                  <div><dt>Parcelas aptas</dt><dd>{report.lot.parcels} · {report.lot.bags} sacos</dd></div>
                  <div><dt>Raíz del pasaporte</dt><dd className="mono">{report.lot.passportRoot}</dd></div>
                </dl>
              )}
              {report.lot && <div><Link className="btn btn-ghost" href={`/lote/${report.lot.id}`}>Ver el pasaporte público del lote</Link></div>}
            </>
          )}
          <p className={styles.howto}>
            Emisor: <a href="/.well-known/did.json" target="_blank" rel="noopener">did:web de Alpha Pass</a>. Prueba Data Integrity{" "}
            <code>eddsa-jcs-2022</code> (W3C): cualquier verificador compatible comprueba la firma con esa clave pública.
          </p>
        </section>
      </div>
    </main>
  );
}
