// Prueba del retiro SEP-24 contra la app (/api/anchor) y el anchor de Testnet.
// Recorre SEP-10 (challenge firmado por una wallet nueva), JWT, retiro interactivo
// y consulta de estado. El formulario del anchor (KYC y banco) lo completa una persona.
// Uso: node scripts/e2e-anchor.mjs http://localhost:3150
import { Keypair, Networks, TransactionBuilder } from "@stellar/stellar-sdk";

const BASE = new URL(process.argv[2] ?? "http://localhost:3150").origin;
const kp = Keypair.random();
let jwt;

async function call(body) {
  const headers = { "Content-Type": "application/json" };
  if (jwt) headers["x-anchor-token"] = jwt;
  const res = await fetch(`${BASE}/api/anchor`, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(60000) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.message ?? `HTTP ${res.status}`);
  return json;
}

const out = (ok, step, detail = "") => console.log(`${ok ? "OK  " : "FAIL"} ${step}${detail ? ` · ${detail}` : ""}`);

try {
  const info = await call({ action: "info" });
  out(true, "stellar.toml del anchor", `${info.domain} · ${info.asset}`);
  const ch = await call({ action: "challenge", account: kp.publicKey() });
  const tx = TransactionBuilder.fromXDR(ch.transaction, Networks.TESTNET);
  tx.sign(kp);
  out(true, "Challenge SEP-10 firmado por la wallet");
  jwt = (await call({ action: "token", signedXdr: tx.toXDR() })).token;
  out(Boolean(jwt), "JWT del anchor", `${jwt.slice(0, 16)}…`);
  const w = await call({ action: "withdraw", account: kp.publicKey(), amount: 10 });
  out(true, "Retiro interactivo creado", `${w.id} · ${new URL(w.url).host}`);
  const st = await call({ action: "status", id: w.id });
  out(st.status === "incomplete", "Estado inicial del retiro", st.status);
  console.log(`\nFormulario del anchor: ${new URL(w.url).origin}${new URL(w.url).pathname} (la URL completa lleva un token de un solo uso)`);
} catch (err) {
  out(false, "Flujo SEP-24", err.message);
  process.exit(1);
}
