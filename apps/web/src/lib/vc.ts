// Credenciales verificables W3C (VC Data Model 2.0) con prueba Data Integrity
// eddsa-jcs-2022: JSON canónico (JCS, RFC 8785) + SHA-256 + firma Ed25519.
//
// Este módulo no guarda secretos: firma con una función que recibe y verifica con
// la clave pública. Lo usan el emisor del servidor y las pruebas.
import { canonicalJson } from "./merkle";

export const VC_CONTEXT = "https://www.w3.org/ns/credentials/v2";
export const CRYPTOSUITE = "eddsa-jcs-2022" as const;

export interface DataIntegrityProof {
  type: "DataIntegrityProof";
  cryptosuite: typeof CRYPTOSUITE;
  created: string;
  verificationMethod: string;
  proofPurpose: "assertionMethod";
  proofValue: string;
  "@context"?: unknown;
}

export interface LotCredentialSubject {
  /** did:pkh de la wallet de la cooperativa en Stellar. */
  id: string;
  lot: {
    id: string;
    cooperative: string;
    parcels: { id: string; bags: number; deforestation: string }[];
    bags: number;
    passportRoot: string;
    deforestationSource: string;
  };
  anchor: { network: string; contract: string; method: string };
}

export interface LotCredential {
  "@context": string[];
  id: string;
  type: string[];
  issuer: { id: string; name: string };
  validFrom: string;
  credentialSubject: LotCredentialSubject;
  proof?: DataIntegrityProof;
}

// ---------- base58btc / multibase / multikey ----------

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export function base58btc(bytes: Uint8Array): string {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (const byte of bytes) {
    let carry = byte;
    for (let i = 0; i < digits.length; i++) {
      carry += digits[i] << 8;
      digits[i] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((d) => B58[d]).join("");
}

export function fromBase58btc(text: string): Uint8Array {
  let zeros = 0;
  while (zeros < text.length && text[zeros] === "1") zeros++;
  const bytes: number[] = [];
  for (const char of text) {
    const value = B58.indexOf(char);
    if (value < 0) throw new Error("base58 inválido");
    let carry = value;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  return new Uint8Array([...new Array(zeros).fill(0), ...bytes.reverse()]);
}

/** Clave pública Ed25519 como Multikey (prefijo multicodec 0xed01, multibase base58btc "z"). */
export function ed25519Multikey(publicKey: Uint8Array): string {
  if (publicKey.length !== 32) throw new Error("La clave Ed25519 debe tener 32 bytes");
  return `z${base58btc(new Uint8Array([0xed, 0x01, ...publicKey]))}`;
}

export function publicKeyFromMultikey(multikey: string): Uint8Array {
  if (!multikey.startsWith("z")) throw new Error("Multikey sin prefijo base58btc");
  const bytes = fromBase58btc(multikey.slice(1));
  if (bytes.length !== 34 || bytes[0] !== 0xed || bytes[1] !== 0x01) throw new Error("La Multikey no es Ed25519");
  return bytes.slice(2);
}

// ---------- eddsa-jcs-2022 ----------

async function sha256(text: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)));
}

/** hashData de eddsa-jcs-2022: SHA-256(JCS(proofConfig)) ‖ SHA-256(JCS(documento sin proof)). */
export async function proofHash(document: Record<string, unknown>, proofConfig: Record<string, unknown>) {
  const { proof: _ignored, ...unsecured } = document;
  void _ignored;
  const [config, doc] = await Promise.all([sha256(canonicalJson(proofConfig)), sha256(canonicalJson(unsecured))]);
  return new Uint8Array([...config, ...doc]);
}

export async function addProof<T extends Record<string, unknown>>(
  document: T,
  opts: { verificationMethod: string; created: string; sign: (data: Uint8Array) => Uint8Array | Promise<Uint8Array> },
): Promise<T & { proof: DataIntegrityProof }> {
  const config = {
    type: "DataIntegrityProof" as const,
    cryptosuite: CRYPTOSUITE,
    created: opts.created,
    verificationMethod: opts.verificationMethod,
    proofPurpose: "assertionMethod" as const,
    ...(document["@context"] ? { "@context": document["@context"] } : {}),
  };
  const signature = await opts.sign(await proofHash(document, config));
  return { ...document, proof: { ...config, proofValue: `z${base58btc(signature)}` } };
}

/** Comprueba la prueba eddsa-jcs-2022 con la clave pública indicada. */
export async function verifyProof(
  document: Record<string, unknown> & { proof?: DataIntegrityProof },
  verify: (data: Uint8Array, signature: Uint8Array) => boolean,
): Promise<boolean> {
  const proof = document.proof;
  if (!proof || proof.type !== "DataIntegrityProof" || proof.cryptosuite !== CRYPTOSUITE) return false;
  if (proof.proofPurpose !== "assertionMethod" || typeof proof.proofValue !== "string" || !proof.proofValue.startsWith("z")) return false;
  const { proofValue, ...config } = proof;
  // La prueba debe llevar el mismo @context que el documento (eddsa-jcs-2022, 3.3.2).
  if (document["@context"] && canonicalJson(config["@context"]) !== canonicalJson(document["@context"])) return false;
  let signature: Uint8Array;
  try {
    signature = fromBase58btc(proofValue.slice(1));
  } catch {
    return false;
  }
  if (signature.length !== 64) return false;
  return verify(await proofHash(document, config), signature);
}

// ---------- Enlace para compartir ----------

/** Credencial → texto base64url para el fragmento de /verificar (no llega a ningún servidor de terceros). */
export function encodeCredential(vc: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(vc));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeCredential(text: string): unknown {
  const base64 = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0))));
}
