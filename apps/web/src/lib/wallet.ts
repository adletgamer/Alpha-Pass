"use client";

// Conexión y firma de la wallet del usuario. Dos proveedores con la misma interfaz:
//   - "pollar": wallet embebida (correo o Google), firma en el backend de Pollar.
//   - "kit":    Stellar Wallets Kit (Freighter, xBull, Albedo, Lobstr…).
// El resto de la app solo usa connectWallet / currentAddress / signXdr / signSep10Challenge.
// Se carga solo en el navegador.
import { pollarAddress, pollarSep10, pollarSign } from "./pollar";

const PASSPHRASE =
  process.env.NEXT_PUBLIC_STELLAR_NETWORK === "mainnet"
    ? "Public Global Stellar Network ; September 2015"
    : "Test SDF Network ; September 2015";

export type WalletProvider = "kit" | "pollar";
let provider: WalletProvider = "kit";

/** Proveedor activo. Lo fija TestnetWallet al conectar con uno u otro. */
export function setWalletProvider(next: WalletProvider) {
  provider = next;
}
export function walletProvider(): WalletProvider {
  return provider;
}

type Kit = typeof import("@creit.tech/stellar-wallets-kit/sdk").StellarWalletsKit;
let kitPromise: Promise<Kit> | null = null;

async function kit(): Promise<Kit> {
  if (!kitPromise) {
    kitPromise = (async () => {
      const { StellarWalletsKit } = await import("@creit.tech/stellar-wallets-kit/sdk");
      const { defaultModules } = await import("@creit.tech/stellar-wallets-kit/modules/utils");
      const { Networks } = await import("@creit.tech/stellar-wallets-kit/types");
      StellarWalletsKit.init({ modules: defaultModules() });
      StellarWalletsKit.setNetwork(
        process.env.NEXT_PUBLIC_STELLAR_NETWORK === "mainnet" ? Networks.PUBLIC : Networks.TESTNET,
      );
      return StellarWalletsKit;
    })();
  }
  return kitPromise;
}

/** Abre el selector de Stellar Wallets Kit (Freighter y demás). El login con Pollar lo abre TestnetWallet. */
export async function connectWallet(): Promise<string> {
  const k = await kit();
  const { address } = await k.authModal();
  provider = "kit";
  return address;
}

export async function currentAddress(): Promise<string> {
  if (provider === "pollar") return pollarAddress();
  const k = await kit();
  const { address } = await k.getAddress();
  if (!address) throw new Error("Conecta tu wallet primero.");
  return address;
}

/** Firma un XDR con la wallet conectada. Compatible con la firma que piden ACTA y Trustless Work. */
export async function signXdr(unsignedXdr: string, opts?: { networkPassphrase?: string; expectedAddress?: string }): Promise<string> {
  const address = await currentAddress();
  if (opts?.expectedAddress && opts.expectedAddress !== address) {
    throw new Error("Cambiaste de cuenta. Conecta la cuenta seleccionada antes de firmar.");
  }
  if (provider === "pollar") return pollarSign(unsignedXdr);
  const k = await kit();
  const { signedTxXdr } = await k.signTransaction(unsignedXdr, {
    networkPassphrase: opts?.networkPassphrase ?? PASSPHRASE,
    address,
  });
  return signedTxXdr;
}

/**
 * Firma un challenge SEP-10 (inicio de sesión en un anchor). Pollar lo firma con su
 * endpoint específico, que comprueba que el challenge no sea enviable a la red.
 */
export async function signSep10Challenge(challengeXdr: string, opts: { networkPassphrase?: string; expectedAddress?: string; homeDomain?: string; webAuthDomain?: string }) {
  if (provider === "pollar") {
    const address = pollarAddress();
    if (opts.expectedAddress && opts.expectedAddress !== address) throw new Error("Cambiaste de cuenta. Vuelve a iniciar sesión.");
    return pollarSep10(challengeXdr, opts.homeDomain, opts.webAuthDomain);
  }
  return signXdr(challengeXdr, opts);
}

export const NETWORK_PASSPHRASE = PASSPHRASE;
