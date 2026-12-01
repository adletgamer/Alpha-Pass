// Recorre la demo guiada (/api/demo) como lo haría una persona con UNA sola wallet.
// Por cada rol crea una cuenta nueva en memoria, la prepara y recorre los 12 pasos:
// las firmas del rol las hace esa cuenta; el resto lo firman las cuentas de la casa.
// Uso: node scripts/e2e-demo.mjs http://localhost:3000 [cooperativa|importador|verificador ...]
// No imprime secretos.
import { Keypair, Networks, TransactionBuilder } from "@stellar/stellar-sdk";

const args = process.argv.slice(2);
const BASE = new URL(args.find((a) => a.startsWith("http")) ?? "http://localhost:3000").origin;
const ROLES = args.filter((a) => !a.startsWith("http"));
const MILESTONES = ["acopio", "embarque", "llegada"];
let failures = 0;

async function call(body) {
  const res = await fetch(`${BASE}/api/demo`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(180000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.message ?? `HTTP ${res.status}`), { status: res.status });
  return json;
}

async function signed(kp, result) {
  if (result.signer !== "user") return result;
  const tx = TransactionBuilder.fromXDR(result.unsignedXdr, Networks.TESTNET);
  tx.sign(kp);
  return call({ action: "submit", kind: result.kind, signedXdr: tx.toXDR() });
}

async function run(role, acta, ownIssuer) {
  const kp = Keypair.random();
  const base = { role, address: kp.publicKey() };
  const state = {};
  const step = async (name, fn) => {
    try {
      const detail = await fn();
      console.log(`OK   [${role}] ${name}${detail ? ` · ${detail}` : ""}`);
    } catch (err) {
      failures++;
      console.log(`FAIL [${role}] ${name} · ${err.message}`);
      throw err;
    }
  };
  await step("Preparar la wallet del usuario", async () => {
    let signatures = 0;
    for (let i = 0; i < 3; i++) {
      const r = await call({ action: "prepare", ...base });
      if (r.signer !== "user") return `${signatures} firma(s)${r.sponsored ? " · cuenta patrocinada" : ""}`;
      await signed(kp, r);
      signatures++;
    }
    throw new Error("la preparación no terminó");
  });
  await step("Whisp (FAO)", async () => {
    const r = await call({ action: "start", ...base });
    Object.assign(state, { lotId: r.lotId, risks: r.risks });
    return `${r.lotId} · fuente ${r.source}`;
  });
  const verifyVc = async () => {
    const res = await fetch(`${BASE}/api/credenciales/verificar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ credential: state.credential }) });
    return res.json();
  };
  if (ownIssuer) {
    await step("Alpha Pass: credencial W3C del lote (did:web)", async () => {
      const r = await call({ action: "credential", ...base, lotId: state.lotId, risks: state.risks });
      if (r.credential?.proof?.cryptosuite !== "eddsa-jcs-2022") throw new Error("sin prueba eddsa-jcs-2022");
      state.credential = r.credential;
      const report = await verifyVc();
      const anchor = report.checks?.find((c) => c.id === "anchor")?.status;
      if (anchor !== "pending" || report.checks.some((c) => c.status === "fail")) throw new Error(`verificación antes de anclar: ${JSON.stringify(report.checks)}`);
      return `${r.credential.issuer.id} · firma ok, anclaje pendiente`;
    });
  } else if (acta) {
    await step("ACTA: credencial del lote", async () => {
      const r = await call({ action: "credential", ...base, lotId: state.lotId, risks: state.risks });
      if (r.status !== "valid") throw new Error(`estado ${r.status}`);
      return `${r.vcId} · tx ${r.txId}`;
    });
  }
  await step("LotPassport.create_lot", async () => (await signed(kp, await call({ action: "anchor", ...base, lotId: state.lotId, risks: state.risks }))).hash);
  if (ownIssuer) {
    await step("Credencial verificada contra LotPassport", async () => {
      const report = await verifyVc();
      if (!report.valid) throw new Error(JSON.stringify(report.checks));
      const forged = structuredClone(state.credential);
      forged.credentialSubject.lot.bags += 100;
      state.credential = forged;
      const tampered = await verifyVc();
      if (tampered.valid) throw new Error("aceptó una credencial alterada");
      return "válida · alterada → rechazada";
    });
  }
  await step("Escrow: deploy", async () => {
    const r = await signed(kp, await call({ action: "escrow-deploy", ...base, lotId: state.lotId }));
    state.contractId = r.contractId;
    if (!state.contractId) throw new Error("sin contractId");
    return state.contractId;
  });
  await step("Escrow: fondeo", async () => (await signed(kp, await call({ action: "escrow-fund", ...base, lotId: state.lotId, contractId: state.contractId }))).hash);
  await step("Liberar sin prueba → 409", async () => {
    try {
      await call({ action: "release", ...base, lotId: state.lotId, contractId: state.contractId, milestone: "acopio" });
    } catch (err) {
      if (err.status === 409) return "rechazado";
      throw err;
    }
    throw new Error("se liberó sin atestación");
  });
  for (const m of MILESTONES) {
    await step(`Atestar ${m}`, async () => (await signed(kp, await call({ action: "attest", ...base, lotId: state.lotId, milestone: m }))).hash);
    await step(`Liberar ${m}`, async () => (await call({ action: "release", ...base, lotId: state.lotId, contractId: state.contractId, milestone: m })).hash);
  }
  await step("La wallet del usuario no gastó XLM", async () => {
    const acc = await fetch(`https://horizon-testnet.stellar.org/accounts/${kp.publicKey()}`).then((x) => x.json());
    const xlm = Number(acc.balances?.find((b) => b.asset_type === "native")?.balance ?? NaN);
    const usdc = acc.balances?.find((b) => b.asset_code === "USDC")?.balance;
    // El importador puede conservar el margen (< 1 XLM) que Alpha Pass envió para las comisiones del escrow.
    if (status.sponsor && (role === "importador" ? xlm >= 1 : xlm !== 0)) throw new Error(`saldo XLM ${xlm}`);
    return `XLM ${xlm} · USDC ${usdc ?? "sin trustline"}`;
  });
  await step("Pasaporte público", async () => {
    const r = await fetch(`${BASE}/api/lote/${state.lotId}`).then((x) => x.json());
    if (r.attestations?.length !== 3) throw new Error(`atestaciones ${r.attestations?.length}`);
    return `${r.parcels} parcelas · ${r.bags} sacos · 3/3 hitos`;
  });
}

const status = await call({ action: "status" });
console.log(`Cuentas de la casa: ${Object.entries(status.house).map(([r, a]) => `${r}=${a ? "sí" : "no"}`).join(" ")} · credenciales=${status.credentialIssuer ?? (status.acta ? "ACTA" : "no")}\n`);
for (const role of ROLES.length ? ROLES : ["cooperativa", "importador", "verificador"]) {
  await run(role, status.acta, Boolean(status.credentialIssuer)).catch(() => {});
}
console.log(failures ? `\n${failures} paso(s) fallaron` : "\nTodos los pasos OK");
process.exit(failures ? 1 : 0);
