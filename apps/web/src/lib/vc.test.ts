import { describe, expect, it } from "vitest";
import { Keypair } from "@stellar/stellar-sdk";
import {
  addProof, base58btc, decodeCredential, ed25519Multikey, encodeCredential, fromBase58btc, publicKeyFromMultikey, verifyProof, VC_CONTEXT,
} from "./vc";

const key = Keypair.random();
const verify = (data: Uint8Array, sig: Uint8Array) => key.verify(Buffer.from(data), Buffer.from(sig));

const unsigned = {
  "@context": [VC_CONTEXT],
  id: "urn:uuid:00000000-0000-4000-8000-000000000000",
  type: ["VerifiableCredential", "AlphaPassLotCredential"],
  issuer: { id: "did:web:alpha-pass.example", name: "Alpha Pass" },
  validFrom: "2026-11-30T12:00:00Z",
  credentialSubject: { id: "did:pkh:stellar:testnet:GABC", lot: { id: "2026-JAE-014-DTEST01", bags: 30, passportRoot: "ab".repeat(32) } },
};

async function signed() {
  return addProof(unsigned, {
    verificationMethod: "did:web:alpha-pass.example#key-1",
    created: "2026-11-30T12:00:00Z",
    sign: (data) => key.sign(Buffer.from(data)),
  });
}

describe("credenciales W3C (eddsa-jcs-2022)", () => {
  it("base58btc ida y vuelta, con ceros iniciales", () => {
    const bytes = new Uint8Array([0, 0, 1, 2, 255, 128]);
    expect(fromBase58btc(base58btc(bytes))).toEqual(bytes);
  });

  it("Multikey Ed25519 con prefijo z6Mk", () => {
    const multikey = ed25519Multikey(key.rawPublicKey());
    expect(multikey.startsWith("z6Mk")).toBe(true);
    expect(Array.from(publicKeyFromMultikey(multikey))).toEqual(Array.from(key.rawPublicKey()));
  });

  it("firma y verifica", async () => {
    const vc = await signed();
    expect(vc.proof.cryptosuite).toBe("eddsa-jcs-2022");
    expect(vc.proof.proofValue.startsWith("z")).toBe(true);
    expect(await verifyProof(vc, verify)).toBe(true);
  });

  it("el orden de las claves no cambia la firma (JCS)", async () => {
    const vc = await signed();
    const reordered = JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(vc).reverse())));
    expect(await verifyProof(reordered, verify)).toBe(true);
  });

  it("rechaza una credencial alterada", async () => {
    const vc = await signed();
    const tampered = { ...vc, credentialSubject: { ...vc.credentialSubject, lot: { ...vc.credentialSubject.lot, bags: 300 } } };
    expect(await verifyProof(tampered, verify)).toBe(false);
  });

  it("rechaza la firma de otra clave", async () => {
    const vc = await signed();
    const other = Keypair.random();
    expect(await verifyProof(vc, (d, s) => other.verify(Buffer.from(d), Buffer.from(s)))).toBe(false);
  });

  it("rechaza una prueba con otro @context o sin proof", async () => {
    const vc = await signed();
    expect(await verifyProof({ ...vc, proof: { ...vc.proof, "@context": ["https://example.com"] } }, verify)).toBe(false);
    expect(await verifyProof(unsigned, verify)).toBe(false);
  });

  it("enlace de verificación ida y vuelta (con acentos)", async () => {
    const vc = { ...(await signed()), note: "Cooperativa Agraria Cafetalera · Jaén" };
    expect(decodeCredential(encodeCredential(vc))).toEqual(vc);
  });
});
