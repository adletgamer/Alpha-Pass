"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePollar } from "@pollar/react";
import type { Milestone } from "@/lib/domain";
import { openPollarLogin, pollarEnabled, registerPollar } from "@/lib/pollar";
import type { WalletProvider } from "@/lib/wallet";

type WalletStatus = {
  exists: boolean;
  xlm: string;
  hasUsdcTrustline: boolean;
  usdc: string;
  verifierFor: Milestone[];
};

export async function callTestnet<T>(body: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/testnet", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message ?? `Error de Stellar Testnet (${response.status}).`);
  return data as T;
}

function useWalletSession() {
  const [address, setAddress] = useState<string | null>(null);
  const [provider, setProvider] = useState<WalletProvider | null>(null);
  const [status, setStatus] = useState<WalletStatus | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  /** true mientras esperamos que Pollar termine el login y active la cuenta. */
  const [awaitingPollar, setAwaitingPollar] = useState(false);

  const refresh = useCallback(() => {
    setStatus(null);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!address) return;
    const controller = new AbortController();
    setReading(true);
    setError(null);
    callTestnet<WalletStatus>({ action: "status", address }, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setStatus(result); })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "No se pudo consultar la cuenta.");
      })
      .finally(() => { if (!controller.signal.aborted) setReading(false); });
    return () => controller.abort();
  }, [address, revision]);

  /** Freighter, xBull, Albedo… (Stellar Wallets Kit). */
  async function connect() {
    setConnecting(true);
    setError(null);
    try {
      const { connectWallet } = await import("@/lib/wallet");
      setAddress(await connectWallet());
      setProvider("kit");
      refresh();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "No se pudo conectar la wallet.");
    } finally {
      setConnecting(false);
    }
  }

  /** Correo o Google con la wallet embebida de Pollar: sin extensión, sin frase semilla, sin XLM. */
  function connectEmail() {
    setError(null);
    try {
      setAwaitingPollar(true);
      setConnecting(true);
      openPollarLogin();
    } catch (failure) {
      setAwaitingPollar(false);
      setConnecting(false);
      setError(failure instanceof Error ? failure.message : "No se pudo abrir el inicio de sesión.");
    }
  }

  /** Lo llama PollarBridge cuando la wallet de Pollar está lista en Stellar. */
  const adoptPollar = useCallback(async (next: string) => {
    const { setWalletProvider } = await import("@/lib/wallet");
    setWalletProvider("pollar");
    setProvider("pollar");
    setAddress(next);
    setAwaitingPollar(false);
    setConnecting(false);
    refresh();
  }, [refresh]);

  const stopAwaiting = useCallback((message?: string) => {
    setAwaitingPollar(false);
    setConnecting(false);
    if (message) setError(message);
  }, []);

  return {
    address, provider, status, connecting, reading, error, connect, connectEmail, refresh,
    awaitingPollar, adoptPollar, stopAwaiting, emailAvailable: pollarEnabled(),
  };
}

type Session = ReturnType<typeof useWalletSession>;
const TestnetWalletContext = createContext<Session | null>(null);

/**
 * Une Pollar con la sesión de wallet: registra el cliente para wallet.ts y adopta la
 * dirección cuando el login termina y la cuenta quedó activa (provisioning READY).
 */
function PollarBridge({ session }: { session: Session }) {
  const { getClient, openLoginModal, wallet, isAuthenticated } = usePollar();
  const { awaitingPollar, adoptPollar, stopAwaiting, provider, address } = session;
  const adopted = useRef<string | null>(null);

  useEffect(() => {
    registerPollar(getClient(), openLoginModal);
    return () => registerPollar(null);
  }, [getClient, openLoginModal]);

  useEffect(() => {
    // Un login de Pollar que sigue vivo al volver a la página se recupera solo.
    const resumable = provider === null && !address && isAuthenticated;
    if ((!awaitingPollar && !resumable) || !wallet) return;
    if (wallet.custody === "smart") {
      stopAwaiting("Las wallets con passkey (C…) no sirven para esta demo. Entra con tu correo o con Google.");
      return;
    }
    if (wallet.provisioning && wallet.provisioning !== "READY") {
      if (wallet.provisioning === "FAILED") stopAwaiting("Pollar no pudo activar tu wallet. Vuelve a intentarlo.");
      return;
    }
    if (adopted.current === wallet.address) return;
    adopted.current = wallet.address;
    void adoptPollar(wallet.address);
  }, [awaitingPollar, wallet, isAuthenticated, provider, address, adoptPollar, stopAwaiting]);

  return null;
}

export function TestnetWalletProvider({ children }: { children: React.ReactNode }) {
  const session = useWalletSession();
  return (
    <TestnetWalletContext.Provider value={session}>
      {session.emailAvailable && <PollarBridge session={session} />}
      {children}
    </TestnetWalletContext.Provider>
  );
}

export function useTestnetWallet() {
  const session = useContext(TestnetWalletContext);
  if (!session) throw new Error("Falta el proveedor de wallet del producto.");
  return session;
}
