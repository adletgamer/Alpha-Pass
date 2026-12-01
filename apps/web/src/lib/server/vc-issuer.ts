import "server-only";
// Emisor propio de Alpha Pass: credencial W3C del lote firmada con did:web.
//
//   - La clave de firma (ALPHA_VC_SIGNING_SECRET) es Ed25519 y solo firma credenciales:
//     no tiene fondos ni controla cuentas ni contratos.
//   - El DID del emisor es did:web:<dominio de Alpha Pass>; su documento se publica en
//     /.well-known/did.json, así cualquiera puede comprobar la firma sin Alpha Pass.
//   - La credencial no se guarda en la red: lleva la raíz Merkle del pasaporte, y esa
//     raíz sí está en LotPassport. Verificar = firma válida + raíz igual a la de la cadena.
import { Keypair } from "@stellar/stellar-sdk";
import { MissingEnvError, serverEnv } from "./env";
import { readLotOnChain } from "./stellar";
import {
  addProof, ed25519Multikey, verifyProof, VC_CONTEXT, type LotCredential,
} from "../vc";

export interface LotCredentialInput {
  lotId: string;
  owner: string;
  cooperative: string;
  passportRoot: string;
  parcels: { id: string; bags: number; risk: string }[];
}

function signingKey(): Keypair {
  const secret = process.env.ALPHA_VC_SIGNING_SECRET?.trim();
  if (!secret) throw new MissingEnvError("ALPHA_VC_SIGNING_SECRET");
  return Keypair.fromSecret(secret);
}

export function vcIssuerConfigured() {
  return Boolean(process.env.ALPHA_VC_SIGNING_SECRET?.trim());
}

/** Dominio del did:web. Uno solo para producción, previews y local: así las credenciales verifican en todos. */
export function issuerHost() {
  return (process.env.ALPHA_DID_WEB_HOST?.trim() || process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || "localhost:3000").toLowerCase();
}

export function issuerDid() {
  return `did:web:${issuerHost().replace(/:/g, "%3A")}`;
}

const keyId = () => `${issuerDid()}#key-1`;
const network = () => (serverEnv.network === "mainnet" ? "stellar:pubnet" : "stellar:testnet");

/** Documento DID publicado en /.well-known/did.json. */
export function didDocument() {
  const did = issuerDid();
  return {
    "@context": ["https://www.w3.org/ns/did/v1", "https://w3id.org/security/multikey/v1"],
    id: did,
    verificationMethod: [{
      id: keyId(),
      type: "Multikey",
      controller: did,
      publicKeyMultibase: ed25519Multikey(signingKey().rawPublicKey()),
    }],
    assertionMethod: [keyId()],
  };
}

export async function issueOwnLotCredential(input: LotCredentialInput): Promise<LotCredential> {
  const key = signingKey();
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const credential: LotCredential = {
    "@context": [VC_CONTEXT],
    id: `urn:uuid:${crypto.randomUUID()}`,
    type: ["VerifiableCredential", "AlphaPassLotCredential"],
    issuer: { id: issuerDid(), name: "Alpha Pass" },
    validFrom: now,
    credentialSubject: {
      id: `did:pkh:${network()}:${input.owner}`,
      lot: {
        id: input.lotId,
        cooperative: input.cooperative,
        parcels: input.parcels.map(({ id, bags, risk }) => ({ id, bags, deforestation: risk })),
        bags: input.parcels.reduce((sum, p) => sum + p.bags, 0),
        passportRoot: input.passportRoot,
        deforestationSource: "Whisp (FAO)",
      },
      anchor: { network: network(), contract: serverEnv.lotPassportId(), method: "get_lot" },
    },
  };
  return addProof(credential as unknown as Record<string, unknown>, {
    verificationMethod: keyId(),
    created: now,
    sign: (data) => key.sign(Buffer.from(data)),
  }) as unknown as Promise<LotCredential>;
}

// ---------- Verificación ----------

export type CheckStatus = "ok" | "fail" | "pending";
export interface VerificationCheck { id: string; label: string; status: CheckStatus; detail: string }
export interface VerificationReport {
  valid: boolean;
  checks: VerificationCheck[];
  lot?: { id: string; cooperative: string; bags: number; parcels: number; passportRoot: string; cooperativeAddress: string };
}

const STELLAR_ADDRESS = /^G[A-Z2-7]{55}$/;
const HEX64 = /^[0-9a-f]{64}$/;

function asCredential(input: unknown): LotCredential | null {
  const vc = input as LotCredential;
  const lot = vc?.credentialSubject?.lot;
  if (!vc || typeof vc !== "object" || !Array.isArray(vc["@context"]) || vc["@context"][0] !== VC_CONTEXT) return null;
  if (!Array.isArray(vc.type) || !vc.type.includes("AlphaPassLotCredential") || typeof vc.issuer?.id !== "string") return null;
  if (!lot || typeof lot.id !== "string" || typeof lot.passportRoot !== "string" || !Array.isArray(lot.parcels)) return null;
  if (typeof vc.credentialSubject.id !== "string" || typeof vc.validFrom !== "string") return null;
  return vc;
}

/**
 * Verifica una credencial de lote: emisor, firma eddsa-jcs-2022, vigencia y que la raíz
 * del pasaporte y la cooperativa coincidan con lo anclado en LotPassport.
 */
export async function verifyLotCredential(input: unknown): Promise<VerificationReport> {
  const vc = asCredential(input);
  if (!vc) {
    return { valid: false, checks: [{ id: "format", label: "Formato", status: "fail", detail: "No es una credencial de lote de Alpha Pass (W3C VC 2.0)." }] };
  }
  const checks: VerificationCheck[] = [];
  const lot = vc.credentialSubject.lot;
  const holder = vc.credentialSubject.id.split(":").pop() ?? "";

  const issuerOk = vc.issuer.id === issuerDid() && vc.proof?.verificationMethod === keyId();
  checks.push({
    id: "issuer", label: "Emisor", status: issuerOk ? "ok" : "fail",
    detail: issuerOk ? `Alpha Pass (${issuerDid()}).` : `El emisor ${vc.issuer.id} no es Alpha Pass.`,
  });

  const key = signingKey();
  const signatureOk = issuerOk && await verifyProof(vc as unknown as Record<string, never>, (data, sig) => key.verify(Buffer.from(data), Buffer.from(sig)));
  checks.push({
    id: "signature", label: "Firma", status: signatureOk ? "ok" : "fail",
    detail: signatureOk ? "Firma Ed25519 válida (eddsa-jcs-2022): nadie alteró la credencial." : "La firma no corresponde al contenido: la credencial fue alterada o no la emitió Alpha Pass.",
  });

  const from = Date.parse(vc.validFrom);
  const inForce = Number.isFinite(from) && from <= Date.now() + 60_000;
  checks.push({ id: "validity", label: "Vigencia", status: inForce ? "ok" : "fail", detail: inForce ? `Vigente desde ${vc.validFrom}.` : "La fecha de inicio no es válida." });

  if (!HEX64.test(lot.passportRoot) || !STELLAR_ADDRESS.test(holder)) {
    checks.push({ id: "anchor", label: "Anclaje en Stellar", status: "fail", detail: "La credencial no trae una raíz o una cooperativa válidas." });
  } else {
    try {
      const onChain = await readLotOnChain(lot.id);
      if (!onChain) {
        checks.push({ id: "anchor", label: "Anclaje en Stellar", status: "pending", detail: "El lote todavía no está anclado en LotPassport." });
      } else if (onChain.passportRoot !== lot.passportRoot) {
        checks.push({ id: "anchor", label: "Anclaje en Stellar", status: "fail", detail: "La raíz del pasaporte no coincide con la anclada en LotPassport." });
      } else if (onChain.cooperative !== holder) {
        checks.push({ id: "anchor", label: "Anclaje en Stellar", status: "fail", detail: "La cooperativa de la credencial no es la que ancló el lote." });
      } else {
        checks.push({ id: "anchor", label: "Anclaje en Stellar", status: "ok", detail: `LotPassport guarda la misma raíz, anclada por la cooperativa ${holder.slice(0, 6)}…${holder.slice(-4)}.` });
      }
    } catch {
      checks.push({ id: "anchor", label: "Anclaje en Stellar", status: "pending", detail: "No se pudo leer LotPassport ahora. Inténtalo en un momento." });
    }
  }

  return {
    valid: checks.every((c) => c.status === "ok"),
    checks,
    lot: { id: lot.id, cooperative: lot.cooperative, bags: lot.bags, parcels: lot.parcels.length, passportRoot: lot.passportRoot, cooperativeAddress: holder },
  };
}
