"use client";

// Pollar: wallet embebida de Stellar (login con correo o Google, sin extensión ni frase semilla).
// El cliente lo crea <PollarProvider> y lo registra <PollarBridge>; aquí solo se guarda la
// referencia para que wallet.ts firme con él. La publishable key es pública por diseño.
import type { PollarClient } from "@pollar/core";

export const POLLAR_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY?.trim() ?? "";
export const POLLAR_NETWORK: "testnet" | "mainnet" = process.env.NEXT_PUBLIC_STELLAR_NETWORK === "mainnet" ? "mainnet" : "testnet";

export const pollarEnabled = () => Boolean(POLLAR_PUBLISHABLE_KEY);

let client: PollarClient | null = null;
let openLogin: (() => void) | null = null;

export function registerPollar(next: PollarClient | null, open?: () => void) {
  client = next;
  openLogin = open ?? null;
}

export function getPollar(): PollarClient {
  if (!client) throw new Error("Pollar todavía no está listo. Recarga la página.");
  return client;
}

export function openPollarLogin() {
  if (!openLogin) throw new Error("Pollar no está configurado en este entorno.");
  openLogin();
}

/** Dirección Stellar clásica (G…) de la wallet de Pollar, o un error claro si no sirve para Alpha Pass. */
export function pollarAddress(): string {
  const wallet = getPollar().getWallet();
  if (!wallet) throw new Error("Inicia sesión con tu correo para continuar.");
  if (wallet.custody === "smart") {
    throw new Error("Las wallets con passkey (C…) no firman transacciones clásicas. Entra con tu correo o con Google.");
  }
  if (wallet.provisioning && wallet.provisioning !== "READY") {
    throw new Error("Tu wallet se está activando en Stellar. Espera unos segundos y vuelve a intentarlo.");
  }
  return wallet.address;
}

/** Firma un XDR con la wallet de Pollar. Sin su patrocinio: las comisiones las paga el fee-bump de Alpha Pass. */
export async function pollarSign(unsignedXdr: string): Promise<string> {
  const outcome = await getPollar().signTx(unsignedXdr, { skipSponsorship: true });
  if (outcome.status === "signed") return outcome.signedXdr;
  if (outcome.status === "cosign_pending") throw new Error("Pollar pide aprobar esta firma en tu otro dispositivo.");
  throw new Error(pollarError(outcome, "Pollar no firmó la transacción."));
}

/** Firma un challenge SEP-10 con el endpoint de Pollar, que valida que no sea una transacción enviable. */
export async function pollarSep10(challengeXdr: string, homeDomain?: string, webAuthDomain?: string): Promise<string> {
  const proof = await getPollar().stellar.sep10.sign({ challengeXdr, homeDomains: homeDomain, webAuthDomain });
  if (proof.status === "signed") return proof.signedXdr;
  throw new Error(pollarError(proof, "Pollar no firmó el inicio de sesión en el anchor."));
}

/** Abre la trustline de un activo con el patrocinio de Pollar (la cuenta no necesita XLM). */
export async function pollarTrustline(code: string, issuer: string) {
  const outcome = await getPollar().setTrustline({ code, issuer });
  if (outcome.status === "success" || outcome.status === "pending") return outcome.hash ?? null;
  if (outcome.status === "cosign_pending") throw new Error("Pollar pide aprobar la trustline en tu otro dispositivo.");
  throw new Error(pollarError(outcome, `Pollar no pudo habilitar ${code}.`));
}

function pollarError(outcome: { code?: string; details?: string; message?: string }, fallback: string) {
  const detail = outcome.message ?? outcome.details;
  return detail ? `${fallback} ${detail}${outcome.code ? ` (${outcome.code})` : ""}` : `${fallback}${outcome.code ? ` (${outcome.code})` : ""}`;
}
