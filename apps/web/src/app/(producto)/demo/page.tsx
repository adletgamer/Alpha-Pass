"use client";

// Demo guiada en Stellar Testnet con una sola wallet.
// Eliges un rol y firmas solo lo que le toca a ese rol. Las demás partes de la
// operación las firma el servidor con cuentas de prueba de Alpha Pass.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MODE } from "@/lib/adapters";
import { MILESTONE_LABEL, MILESTONES, type Milestone } from "@/lib/domain";
import { TESTNET_ESCROW_AMOUNT } from "@/lib/sample-data";
import { milestoneAmount } from "@/lib/release-gate";
import { useTestnetWallet } from "@/components/TestnetWallet";
import { ProductHero } from "@/components/ProductDisplay";
import styles from "./demo.module.css";
import { StampPassport, type Stamp } from "./StampPassport";
import { AnchorWithdraw } from "./AnchorWithdraw";
import { ActorRelay, type RelayActor, type RelayLane } from "./ActorRelay";
import { encodeCredential } from "@/lib/vc";

/** Guarda la credencial como .json para presentarla fuera de Alpha Pass. */
function downloadCredential(vc: Record<string, unknown>, lotId?: string) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(vc, null, 2)], { type: "application/vc+json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `credencial-${lotId ?? "lote"}.json` });
  a.click();
  URL.revokeObjectURL(url);
}

type Role = "cooperativa" | "importador" | "verificador";
type Risks = Record<string, "sin_riesgo" | "alerta">;
type Actor = Role | "alpha" | "acta";
type DemoStatus = {
  house: Record<Role, string | null>;
  acta: boolean;
  approver: string | null;
  requirements: Record<Role, string[]>;
  sponsor?: string | null;
  actaReason?: string | null;
  /** Wallet dueña de la API key de ACTA: si es la conectada, emite la credencial en el navegador. */
  actaWalletIssuer?: string | null;
  /** did:web del emisor propio de Alpha Pass (si está configurado, la credencial la firma Alpha Pass). */
  credentialIssuer?: string | null;
};

const ROLE_LABEL: Record<Role, string> = { cooperativa: "Cooperativa", importador: "Importador", verificador: "Verificador" };
const ROLE_PITCH: Record<Role, string> = {
  cooperativa: "Anclas el pasaporte del lote y cobras los tres hitos en tu wallet.",
  importador: "Fondeas el escrow con USDC de prueba y ves cómo se libera contra cada prueba.",
  verificador: "Firmas acopio, embarque y llegada; sin tu firma, el dinero no se mueve.",
};
const ACTOR_LABEL: Record<Actor, string> = {
  cooperativa: "Cooperativa de la casa", importador: "Importador de la casa", verificador: "Verificador de la casa",
  alpha: "Alpha Pass (servidor)", acta: "Emisora ACTA de Alpha Pass",
};

interface DemoState {
  lotId?: string;
  risks?: Risks;
  source?: string;
  contractId?: string;
  /** Momento en que empezó la operación (para el tiempo total). */
  startedAt?: number;
  finishedAt?: number;
  /** Firmas hechas con la wallet del usuario y comisiones que pagó Alpha Pass (stroops). */
  signatures?: number;
  sponsoredFee?: number;
  sponsoredTx?: number;
  /** Credencial W3C del lote firmada por Alpha Pass (queda solo en este navegador). */
  credential?: Record<string, unknown>;
  done: Record<string, { hash?: string; note?: string; skipped?: boolean; rejected?: boolean }>;
}

interface Step {
  key: string;
  label: string;
  actor: Actor;
  optional?: boolean;
}

const STEPS: Step[] = [
  { key: "start", label: "Evaluar las 5 parcelas con Whisp (FAO)", actor: "alpha" },
  { key: "credential", label: "Emitir la credencial W3C del lote", actor: "alpha", optional: true },
  { key: "anchor", label: "Anclar la raíz del pasaporte en LotPassport", actor: "cooperativa" },
  { key: "escrow-deploy", label: `Crear el escrow de ${TESTNET_ESCROW_AMOUNT} USDC en Trustless Work`, actor: "importador" },
  { key: "escrow-fund", label: `Depositar ${TESTNET_ESCROW_AMOUNT} USDC de prueba en el escrow`, actor: "importador" },
  { key: "gate", label: "Intentar liberar el acopio sin prueba", actor: "alpha" },
  ...MILESTONES.flatMap((m): Step[] => [
    { key: `attest-${m}`, label: `Firmar el hito de ${MILESTONE_LABEL[m].toLowerCase()}`, actor: "verificador" },
    { key: `release-${m}`, label: `Liberar ${milestoneAmount(TESTNET_ESCROW_AMOUNT, m)} USDC de ${MILESTONE_LABEL[m].toLowerCase()}`, actor: "alpha" },
  ]),
];

const EXPLORER = "https://stellar.expert/explorer/testnet";

/** Qué hace y qué obtiene cada actor, en una línea cada cosa. */
const RELAY_COPY: Record<RelayActor, { name: string; job: string; gets: string }> = {
  cooperativa: { name: "Cooperativa", job: "Ancla el pasaporte del lote en Stellar.", gets: "Cobra 30 % en acopio, 50 % en embarque y 20 % en llegada." },
  importador: { name: "Importador", job: `Deposita ${TESTNET_ESCROW_AMOUNT} USDC en un escrow.`, gets: "Paga cada tramo solo cuando hay prueba." },
  verificador: { name: "Verificador", job: "Firma acopio, embarque y llegada.", gets: "Su firma es la llave de cada pago." },
  alpha: { name: "Alpha Pass", job: "Evalúa con Whisp, emite la credencial y libera si LotPassport confirma.", gets: "Ninguna liberación sin atestación." },
};
const storageKey = (role: Role, address: string) => `alpha-pass-demo-${role}-${address}`;

async function callDemo<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/demo", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.message ?? `La demo respondió ${response.status}.`) as Error & { status?: number };
    error.status = response.status;
    throw error;
  }
  return data as T;
}

type StepResult = { signer: "user"; unsignedXdr: string; kind: string; sponsoredFee?: number } | { signer: "house"; hash?: string; contractId?: string; [k: string]: unknown };

export default function DemoPage() {
  const { address, connect, connectEmail, emailAvailable, provider, awaitingPollar, connecting, error: walletError } = useTestnetWallet();
  const [role, setRole] = useState<Role>("cooperativa");
  const [state, setState] = useState<DemoState>({ done: {} });
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [status, setStatus] = useState<DemoStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState<string | null>(null);

  const refreshStatus = useCallback(async () => {
    setStatusLoading(true);
    setStatusError(null);
    try {
      setStatus(await callDemo<DemoStatus>({ action: "status" }));
    } catch (err) {
      setStatus(null);
      setStatusError(err instanceof Error ? err.message : "No se pudo diagnosticar el entorno.");
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => { void refreshStatus(); }, [refreshStatus]);

  useEffect(() => {
    if (!address) return;
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(role, address)) ?? "null") as DemoState | null;
      setState(saved?.done ? saved : { done: {} });
    } catch {
      setState({ done: {} });
    }
    setReady(false);
    setMsg(null);
  }, [address, role]);

  const save = useCallback((next: DemoState) => {
    setState(next);
    if (address) localStorage.setItem(storageKey(role, address), JSON.stringify(next));
  }, [address, role]);

  const nextIndex = STEPS.findIndex((s) => !state.done[s.key]);
  const ownIssuer = Boolean(status?.credentialIssuer);
  // Sin emisor propio, la wallet dueña de la API key de ACTA puede emitir en el navegador.
  const walletIssues = !ownIssuer && Boolean(address && status?.actaWalletIssuer && address === status.actaWalletIssuer);
  const canIssue = ownIssuer || Boolean(status?.acta) || walletIssues;
  const isMine = (step: Step) => step.actor === role || (step.key === "credential" && walletIssues);
  const finished = nextIndex === -1;
  const started = Boolean(state.lotId);

  /** Firma con la wallet conectada y envía. */
  async function signAndSubmit(result: Extract<StepResult, { signer: "user" }>) {
    const { signXdr } = await import("@/lib/wallet");
    const signedXdr = await signXdr(result.unsignedXdr, { expectedAddress: address! });
    return callDemo<{ hash: string; contractId?: string; sponsoredFee?: number }>({ action: "submit", kind: result.kind, signedXdr });
  }

  async function prepare() {
    if (!address) return;
    setBusy("prepare");
    setMsg(null);
    try {
      // Con Pollar la cuenta ya está activa: la trustline de USDC la abre y la patrocina Pollar.
      if (provider === "pollar" && role !== "verificador") {
        const issuer = process.env.NEXT_PUBLIC_USDC_ISSUER;
        if (issuer) {
          setMsg({ kind: "ok", text: "Habilitando la recepción de USDC en tu wallet…" });
          const { pollarTrustline } = await import("@/lib/pollar");
          await pollarTrustline("USDC", issuer);
        }
      }
      // Puede tomar dos rondas: crear la cuenta patrocinada y luego recibir USDC o permisos.
      for (let round = 0; round < 3; round++) {
        const result = await callDemo<StepResult & { note?: string }>({ action: "prepare", role, address });
        if (result.signer !== "user") break;
        setMsg({ kind: "ok", text: `${result.note ?? "Firma la preparación de tu cuenta."} Revisa tu wallet.` });
        await signAndSubmit(result);
      }
      setReady(true);
      setMsg({ kind: "ok", text: "Tu wallet está lista. Ya puedes recorrer la operación." });
    } catch (err) {
      setMsg({ kind: "error", text: err instanceof Error ? err.message : String(err) });
    } finally {
      setBusy(null);
    }
  }

  /** Ejecuta un paso. Devuelve el nuevo estado. */
  async function runStep(step: Step, current: DemoState): Promise<DemoState> {
    const base = { role, address };
    const milestone = step.key.split("-")[1] as Milestone;
    let result: StepResult;
    switch (step.key) {
      case "start": {
        const r = await callDemo<{ lotId: string; risks: Risks; source: string }>({ action: "start", ...base });
        const alerts = Object.values(r.risks).filter((v) => v === "alerta").length;
        const note = `${5 - alerts} parcelas aptas, ${alerts} con alerta${r.source === "grabada" ? " (Whisp no respondió: respuesta grabada)" : ""}.`;
        return { ...current, startedAt: Date.now(), lotId: r.lotId, risks: r.risks, source: r.source, done: { ...current.done, start: { note } } };
      }
      case "credential":
        if (walletIssues) {
          // La firma la wallet dueña de la API key de ACTA: el secreto nunca sale de ella.
          const input = await callDemo<{ lotId: string; cooperative: string; cooperativeAddress: string; passportRoot: string; parcels: { id: string; bags: number; risk: string }[] }>(
            { action: "credential-input", ...base, lotId: current.lotId, risks: current.risks });
          setMsg({ kind: "ok", text: "Firma en tu wallet la credencial del lote. La primera vez ACTA también registra tu identidad." });
          const { getActaBridge } = await import("@/lib/acta-bridge");
          const acta = getActaBridge();
          const issued = await acta.issuePassport({ ...input, verifiedWith: "Whisp (FAO)" }, address!);
          const verified = await acta.verifyPassport(address!, issued.vcId).catch(() => null) as { status?: string } | null;
          return {
            ...current,
            signatures: (current.signatures ?? 0) + 1,
            done: { ...current.done, credential: { hash: issued.txId, note: `Credencial ${issued.vcId} · estado ${verified?.status ?? "emitida"}` } },
          };
        }
        result = await callDemo({ action: "credential", ...base, lotId: current.lotId, risks: current.risks });
        break;
      case "anchor":
        result = await callDemo({ action: "anchor", ...base, lotId: current.lotId, risks: current.risks });
        break;
      case "escrow-deploy":
        result = await callDemo({ action: "escrow-deploy", ...base, lotId: current.lotId });
        break;
      case "escrow-fund":
        result = await callDemo({ action: "escrow-fund", ...base, lotId: current.lotId, contractId: current.contractId });
        break;
      case "gate":
        try {
          await callDemo({ action: "release", ...base, lotId: current.lotId, contractId: current.contractId, milestone: "acopio" });
          throw new Error("La liberación sin prueba no fue rechazada.");
        } catch (err) {
          if ((err as { status?: number }).status !== 409) throw err;
          return { ...current, done: { ...current.done, gate: { rejected: true, note: `Rechazado con 409: ${(err as Error).message}` } } };
        }
      default:
        result = step.key.startsWith("attest")
          ? await callDemo({ action: "attest", ...base, lotId: current.lotId, milestone })
          : await callDemo({ action: "release", ...base, lotId: current.lotId, contractId: current.contractId, milestone });
    }
    let hash: string | undefined;
    let contractId = current.contractId;
    let tally = {};
    if (result.signer === "user") {
      setMsg({ kind: "ok", text: "Firma la transacción en tu wallet." });
      const sent = await signAndSubmit(result);
      hash = sent.hash;
      contractId = sent.contractId ?? contractId;
      tally = {
        signatures: (current.signatures ?? 0) + 1,
        sponsoredFee: (current.sponsoredFee ?? 0) + (sent.sponsoredFee ?? result.sponsoredFee ?? 0),
        sponsoredTx: (current.sponsoredTx ?? 0) + (sent.sponsoredFee || result.sponsoredFee ? 1 : 0),
      };
    } else {
      hash = result.hash;
      contractId = (result.contractId as string | undefined) ?? contractId;
    }
    const issued = step.key === "credential" ? (result as { credential?: Record<string, unknown>; vcId?: string; status?: string }) : undefined;
    const note = issued
      ? issued.credential
        ? "Firmada por Alpha Pass (did:web, eddsa-jcs-2022). Se verifica contra la raíz que anclas en el paso siguiente."
        : `Credencial ${String(issued.vcId ?? "")} · estado ${String(issued.status ?? "emitida")}`
      : undefined;
    const credential = issued?.credential ?? current.credential;
    const finishedAt = step.key === "release-llegada" ? Date.now() : current.finishedAt;
    return { ...current, ...tally, contractId, finishedAt, credential, done: { ...current.done, [step.key]: { hash, note } } };
  }

  /** Corre el paso actual y sigue solo con los pasos que no firma el usuario. */
  async function advance() {
    let current = state;
    setMsg(null);
    for (let i = STEPS.findIndex((s) => !current.done[s.key]); i !== -1 && i < STEPS.length; i++) {
      const step = STEPS[i];
      if (i !== nextIndex && isMine(step)) break;
      if (step.key === "credential" && status && !canIssue) break;
      setBusy(step.key);
      try {
        current = await runStep(step, current);
        save(current);
      } catch (err) {
        setMsg({ kind: "error", text: err instanceof Error ? err.message : String(err) });
        setBusy(null);
        return;
      }
    }
    setBusy(null);
    setMsg(null);
  }

  function skipCredential() {
    save({ ...state, done: { ...state.done, credential: { skipped: true, note: "Omitido: no hay emisor de credenciales configurado en este entorno." } } });
  }

  function reset() {
    save({ done: {} });
    setMsg(null);
  }

  if (MODE !== "testnet") {
    return (
      <main className="container product-shell">
        <ProductHero label="Demo guiada" title="Testnet no disponible" description="Este despliegue necesita la configuración de Stellar Testnet." />
      </main>
    );
  }

  const current = finished ? null : STEPS[nextIndex];
  const lanes: RelayLane[] = (["cooperativa", "importador", "verificador", "alpha"] as const).map((actor) => {
    const own = STEPS.filter((s) => s.actor === actor);
    const doneCount = own.filter((s) => state.done[s.key]).length;
    return {
      actor,
      ...RELAY_COPY[actor],
      you: actor === role,
      state: current?.actor === actor && Boolean(address) ? "now" : doneCount === own.length ? "done" : "waiting",
      progress: [doneCount, own.length] as [number, number],
      address: actor === "alpha" ? status?.approver : actor === role ? address : status?.house[actor] ?? null,
    };
  });
  const actorName = (step: Step) => isMine(step) ? "tú" : RELAY_COPY[step.actor === "acta" ? "alpha" : step.actor].name;
  const nowText = address && current ? `${actorName(current)} · ${current.label.toLowerCase()}` : undefined;
  const following = current ? STEPS[nextIndex + 1] : undefined;
  const nextText = address && following ? `${actorName(following)} · ${following.label.toLowerCase()}` : undefined;
  const eligible = state.risks ? Object.values(state.risks).filter((r) => r === "sin_riesgo").length : 0;
  const isDone = (key: string) => Boolean(state.done[key]);
  const stampDefs: Omit<Stamp, "done" | "current">[] = [
    { key: "start", label: "Origen", detail: `${eligible} de 5 parcelas aptas` },
    { key: "credential", label: "Credencial", detail: state.credential ? "Firmada por Alpha Pass" : "Emitida en ACTA", skipped: Boolean(state.done.credential?.skipped) },
    { key: "anchor", label: "Pasaporte", detail: "Anclado en Stellar" },
    { key: "escrow-fund", label: "Garantía", detail: `${TESTNET_ESCROW_AMOUNT} USDC en escrow` },
    ...MILESTONES.map((m) => ({ key: `release-${m}`, label: MILESTONE_LABEL[m], detail: `${milestoneAmount(TESTNET_ESCROW_AMOUNT, m)} USDC liberados` })),
  ];
  const stampKeyOfStep = (key: string) => key === "escrow-deploy" ? "escrow-fund" : key.startsWith("attest-") ? key.replace("attest-", "release-") : key === "gate" ? "release-acopio" : key;
  const stamps: Stamp[] = stampDefs.map((d) => ({ ...d, done: isDone(d.key), current: Boolean(current && stampKeyOfStep(current.key) === d.key) }));
  const released = MILESTONES.filter((m) => isDone(`release-${m}`)).reduce((sum, m) => sum + milestoneAmount(TESTNET_ESCROW_AMOUNT, m), 0);
  const elapsed = state.startedAt ? Math.max(0, ((state.finishedAt ?? Date.now()) - state.startedAt) / 1000) : 0;
  const elapsedText = elapsed >= 60 ? `${Math.floor(elapsed / 60)} min ${Math.round(elapsed % 60)} s` : `${Math.round(elapsed)} s`;
  const sponsoredXlm = (state.sponsoredFee ?? 0) / 1e7;
  const credentialBlocked = current?.key === "credential" && status && !canIssue;
  const verifyHref = state.credential ? `/verificar#vc=${encodeCredential(state.credential)}` : null;
  const missingRequirements = status?.requirements?.[role] ?? [];
  const demoAvailable = Boolean(status && !statusLoading && !statusError && missingRequirements.length === 0);

  return (
    <main className="container product-shell">
      <ProductHero
        label="Demo guiada"
        title="Una operación completa con una sola wallet"
        description="Elige tu rol y firma solo lo que le toca. Alpha Pass firma las demás partes con cuentas de prueba propias, en la misma red y con las mismas reglas."
      />

      <fieldset className="testnet-role-picker">
        <legend>Tu rol</legend>
        {(Object.keys(ROLE_LABEL) as Role[]).map((value) => (
          <label key={value} className="testnet-role-choice">
            <input type="radio" name="demo-role" checked={role === value} disabled={busy !== null || started} onChange={() => setRole(value)} />
            <span><strong>{ROLE_LABEL[value]}</strong><small>{ROLE_PITCH[value]}</small></span>
          </label>
        ))}
      </fieldset>

      <div className={styles.layout}>
        <section className="card" aria-labelledby="demo-operacion">
          <div className="product-card-heading">
            <h2 id="demo-operacion">{state.lotId ? `Lote ${state.lotId}` : "Operación"}</h2>
            {finished ? <span className="pill pill-ok">Operación completa</span> : started ? <span className="pill pill-wait">En curso</span> : null}
          </div>

          {/* Solo aparece si falta algo: con el entorno listo, lo primero es la acción. */}
          {(statusLoading || statusError || missingRequirements.length > 0) && (
          <section className={styles.readiness} aria-labelledby="demo-diagnostico" aria-live="polite">
            <div className={styles.readinessHeading}>
              <div>
                <h3 id="demo-diagnostico">Antes de empezar</h3>
                <p>{statusLoading ? "Comprobando la configuración de la demo…" : statusError ? "No se pudo comprobar si el entorno está listo." : demoAvailable ? "El entorno está listo para completar esta demo." : `Falta configuración para completar la demo como ${ROLE_LABEL[role].toLowerCase()}.`}</p>
              </div>
              {(statusError || missingRequirements.length > 0) && (
                <button className="btn btn-ghost" type="button" disabled={statusLoading} onClick={() => void refreshStatus()}>
                  {statusLoading ? "Comprobando…" : "Reintentar diagnóstico"}
                </button>
              )}
            </div>
            {statusError && <p className="error" role="alert">{statusError} Puedes reintentar; conectar la wallet seguirá disponible cuando el diagnóstico responda.</p>}
            {missingRequirements.length > 0 && (
              <div className={styles.readinessIssue}>
                <p>El equipo que administra la demo debe revisar:</p>
                <ul>{missingRequirements.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            )}
            {status && <p className={styles.optionalStatus}>Credenciales: {ownIssuer ? "las firma Alpha Pass (did:web)" : status.acta ? "ACTA" : "opcional, no configurada"}.</p>}
          </section>
          )}

          {!finished && (
            <div className={styles.nextAction}>
          {!address ? (
            <>
              {emailAvailable ? (
                <>
                  <p className="product-subtitle">Entra con tu correo o con Google. Pollar crea tu wallet de Stellar al instante: sin extensión, sin frase semilla y sin XLM.</p>
                  <div className="product-inline-actions">
                    <button className="btn" type="button" disabled={connecting || !demoAvailable} onClick={connectEmail}>
                      {awaitingPollar ? "Creando tu wallet…" : "Entrar con correo"}
                    </button>
                    <button className="btn btn-ghost" type="button" disabled={connecting || !demoAvailable} onClick={() => void connect()}>Usar Freighter u otra wallet</button>
                  </div>
                </>
              ) : (
                <>
                  <p className="product-subtitle">Conecta Freighter, xBull, Albedo u otra wallet de Stellar en Testnet. Solo necesitas una.</p>
                  <div><button className="btn" type="button" disabled={connecting || !demoAvailable} onClick={() => void connect()}>{connecting ? "Conectando…" : "Conectar wallet"}</button></div>
                </>
              )}
              {walletError && <p className="error" role="alert">{walletError}</p>}
            </>
          ) : !ready && !started ? (
            <>
              <p className="product-subtitle">
                {provider === "pollar"
                  ? <>Tu wallet de Pollar ya está activa en Stellar. {role === "verificador" ? "Alpha Pass te registra como verificadora de los tres hitos." : role === "importador" ? "Habilitamos la recepción de USDC y te enviamos 200 USDC de prueba para el escrow." : "Habilitamos la recepción de USDC para que cobres los hitos."} Las comisiones las paga Alpha Pass.</>
                  : status?.sponsor
                  ? <>Tu wallet no necesita XLM: Alpha Pass crea tu cuenta de Testnet, paga sus reservas y todas las comisiones. Firmas una vez para aceptar la cuenta{role === "cooperativa" ? " y la recepción de USDC" : role === "importador" ? " y recibes 200 USDC de prueba para el escrow" : "; después te registra como verificadora de los tres hitos"}.</>
                  : <>Alpha Pass pide XLM a Friendbot para tu cuenta{role === "cooperativa" ? " y te pide una firma para habilitar la recepción de USDC." : role === "importador" ? " y te pide una firma para cambiar XLM de prueba por 200 USDC de prueba." : " y la registra como verificadora de los tres hitos."}</>}
              </p>
              <div><button className="btn" type="button" disabled={busy !== null || !demoAvailable} onClick={prepare}>{busy === "prepare" ? "Preparando…" : "Preparar mi wallet"}</button></div>
            </>
          ) : null}
          {msg && <p className={msg.kind === "error" ? "error" : "product-subtitle"} role={msg.kind === "error" ? "alert" : "status"}>{msg.text}</p>}
          {address && (ready || started) && (
            <div className={`product-inline-actions ${styles.actions}`}>
              {current && (
                <button className="btn" type="button" disabled={busy !== null || !demoAvailable || Boolean(credentialBlocked)} onClick={advance}>
                  {busy ? "Procesando en Stellar Testnet…" : isMine(current) ? `Firmar: ${current.label.toLowerCase()}` : `Continuar: ${current.label.toLowerCase()}`}
                </button>
              )}
              {current?.optional && credentialBlocked && (
                <button className="btn btn-ghost" type="button" disabled={busy !== null} onClick={skipCredential}>Omitir este paso</button>
              )}
              {state.lotId && <Link className="btn btn-ghost" href={`/lote/${state.lotId}`}>Ver pasaporte público</Link>}
              {verifyHref && !finished && <a className="btn btn-ghost" href={verifyHref} target="_blank" rel="noopener">Verificar la credencial</a>}
              {(finished || started) && <button className="btn btn-ghost" type="button" disabled={busy !== null} onClick={reset}>Nueva demo</button>}
            </div>
          )}
          {credentialBlocked && <p className="product-subtitle">No hay emisor de credenciales configurado en este entorno. Puedes omitir la credencial y seguir con el resto del flujo.</p>}
            </div>
          )}
          {finished && (
            <div className={styles.sealed} role="status">
              <h3>Operación sellada</h3>
              <p>
                Los tres pagos se liberaron solo después de cada atestación en LotPassport, en {elapsedText}.
                {role === "cooperativa" ? " Los 149,55 USDC ya están en tu wallet." : role === "importador" ? " Pagaste contra prueba: ningún hito salió sin su sello." : " Sin tus tres firmas, el dinero no se habría movido."}
              </p>
              <div className="product-inline-actions">
                {state.lotId && <Link className="btn" href={`/lote/${state.lotId}`}>Ver el pasaporte público</Link>}
                {verifyHref && <a className="btn btn-ghost" href={verifyHref} target="_blank" rel="noopener">Verificar la credencial</a>}
                {state.credential && <button className="btn btn-ghost" type="button" onClick={() => downloadCredential(state.credential!, state.lotId)}>Descargar credencial</button>}
                <button className="btn btn-ghost" type="button" onClick={reset}>Probar con otro rol</button>
              </div>
            </div>
          )}

          <StampPassport lotId={state.lotId} stamps={stamps} released={released} total={TESTNET_ESCROW_AMOUNT} />

          {started && (
            <dl className={styles.feats} aria-label="Tu operación en números">
              <div><dt>Firmas con tu wallet</dt><dd>{state.signatures ?? 0}</dd></div>
              <div className={status?.sponsor ? styles.featHighlight : undefined}>
                <dt>XLM que gastaste</dt>
                <dd>0 <small>{state.sponsoredTx ? `Alpha Pass pagó ${state.sponsoredTx} comisiones (${sponsoredXlm.toFixed(2)} XLM)` : "comisiones patrocinadas"}</small></dd>
              </div>
              <div><dt>{finished ? "Tiempo total" : "Tiempo en curso"}</dt><dd>{elapsedText}</dd></div>
            </dl>
          )}

          <details className={styles.techLog} open={!finished && Boolean(address)}>
            <summary>Detalle técnico: los 12 pasos en Stellar Testnet</summary>
          <ol className={styles.steps}>
            {STEPS.map((step, i) => {
              const done = state.done[step.key];
              const mine = isMine(step);
              const dataState = done ? (done.rejected ? "rejected" : "done") : i === nextIndex ? "current" : "pending";
              return (
                <li key={step.key} className={styles.step} data-state={dataState}>
                  <span className={styles.index}>{done ? (done.rejected ? "✕" : "✓") : String(i + 1).padStart(2, "0")}</span>
                  <div className={styles.body}>
                    <span className={styles.label}>{step.label}</span>
                    <span className={styles.who}>Firma: <strong>{mine ? "tú" : ACTOR_LABEL[step.actor]}</strong></span>
                    {done?.note && <span className={styles.note}>{done.note}</span>}
                    {(done?.hash || (step.key === "escrow-deploy" && done && state.contractId)) && (
                      <span className={styles.links}>
                        {done.hash && <a href={`${EXPLORER}/tx/${done.hash}`} target="_blank" rel="noopener">tx {done.hash.slice(0, 10)}…</a>}
                        {step.key === "escrow-deploy" && state.contractId && <a href={`${EXPLORER}/contract/${state.contractId}`} target="_blank" rel="noopener">escrow {state.contractId.slice(0, 8)}…</a>}
                      </span>
                    )}
                  </div>
                  <span className={`${styles.badge} ${mine ? styles.badgeUser : ""}`}>{mine ? "Tu firma" : "Automático"}</span>
                </li>
              );
            })}
          </ol>
          </details>

          {finished && role === "cooperativa" && address && <AnchorWithdraw address={address} />}
        </section>

        <aside className="card" aria-labelledby="demo-reparto">
          <h2 id="demo-reparto">Quién hace qué</h2>
          <ActorRelay lanes={lanes} now={nowText} next={nextText} finished={finished} />
          <p className={styles.relayFoot}>Alpha Pass no custodia el dinero: queda en un escrow de Trustless Work y solo se libera si LotPassport confirma la prueba del hito.</p>
        </aside>
      </div>
    </main>
  );
}
