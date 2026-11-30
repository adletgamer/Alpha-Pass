import "server-only";
// Patrocinio de comisiones y reservas (fee-bump y reservas patrocinadas, CAP-15 y CAP-33).
//
// Una cooperativa no debería tener que comprar XLM para cobrar en USDC. Alpha Pass
// actúa como patrocinador:
//   1. Onboarding: crea la cuenta del usuario con 0 XLM y le abre la trustline de
//      USDC, pagando las reservas (BeginSponsoringFutureReserves). El usuario firma
//      una sola vez; el patrocinador firma y paga la comisión.
//   2. Fee-bump: cada transacción que firma la wallet del usuario se envuelve en una
//      FeeBumpTransaction pagada por el patrocinador. La cuenta del usuario no gasta XLM.
//
// Seguridad: el patrocinador solo paga transacciones que pasan `assertSponsorable`
// (lista cerrada de operaciones y contratos, y un tope de comisión). Sin esa lista,
// cualquiera podría usar el endpoint para que Alpha Pass pague sus transacciones.
import {
  Asset,
  FeeBumpTransaction,
  Horizon,
  Keypair,
  Networks,
  Operation,
  StrKey,
  Transaction,
  TransactionBuilder,
  rpc,
} from "@stellar/stellar-sdk";
import { MissingEnvError, serverEnv } from "./env";
import { escrowEngagementId } from "./stellar";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const PASSPHRASE = Networks.TESTNET;
/** Tope de comisión que paga el patrocinador por transacción: 10 XLM. */
const MAX_SPONSORED_FEE = 100_000_000;
/** Lotes de demo y de Testnet: solo para ellos se patrocinan escrows. */
const SPONSORED_LOT = /^2026-JAE-014-[A-Z0-9]{4,16}$/;
const ALLOWED_PASSPORT_FNS = new Set(["create_lot", "attest"]);
const TW_DEPLOY_FN = "tw_new_multi_release_escrow";
const TW_FUND_FNS = new Set(["fund_escrow"]);

export class SponsorError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export function sponsorConfigured() {
  return Boolean(process.env.ALPHA_FEE_SPONSOR_SECRET?.trim());
}

export function sponsorKeypair(): Keypair {
  const secret = process.env.ALPHA_FEE_SPONSOR_SECRET?.trim();
  if (!secret) throw new MissingEnvError("ALPHA_FEE_SPONSOR_SECRET");
  return Keypair.fromSecret(secret);
}

function usdc() {
  const issuer = process.env.NEXT_PUBLIC_USDC_ISSUER;
  if (!issuer) throw new MissingEnvError("NEXT_PUBLIC_USDC_ISSUER");
  return new Asset("USDC", issuer);
}

const horizon = () => new Horizon.Server(HORIZON_URL);

async function accountExists(address: string) {
  try {
    await horizon().loadAccount(address);
    return true;
  } catch {
    return false;
  }
}

// ---------- Onboarding con reservas patrocinadas ----------

/**
 * Transacción (fuente: patrocinador) que crea la cuenta del usuario con 0 XLM
 * y, si se pide, abre su trustline de USDC con la reserva pagada por Alpha Pass.
 * Devuelve null si no hay nada que hacer.
 */
export async function buildSponsoredOnboarding(user: string, opts: { trustline: boolean }) {
  if (!StrKey.isValidEd25519PublicKey(user)) throw new SponsorError("Dirección Stellar inválida.");
  const sponsor = sponsorKeypair();
  const exists = await accountExists(user);
  let needsTrustline = opts.trustline;
  if (exists && opts.trustline) {
    const acc = await horizon().loadAccount(user);
    const u = usdc();
    needsTrustline = !acc.balances.some((b) => "asset_code" in b && b.asset_code === u.code && "asset_issuer" in b && b.asset_issuer === u.issuer);
  }
  if (exists && !needsTrustline) return null;

  const source = await horizon().loadAccount(sponsor.publicKey());
  const builder = new TransactionBuilder(source, { fee: "10000", networkPassphrase: PASSPHRASE })
    .addOperation(Operation.beginSponsoringFutureReserves({ sponsoredId: user }));
  if (!exists) builder.addOperation(Operation.createAccount({ destination: user, startingBalance: "0" }));
  if (needsTrustline) builder.addOperation(Operation.changeTrust({ asset: usdc(), source: user }));
  builder.addOperation(Operation.endSponsoringFutureReserves({ source: user }));
  return {
    unsignedXdr: builder.setTimeout(300).build().toXDR(),
    created: !exists,
    trustline: needsTrustline,
  };
}

/** Comprueba que la transacción sea exactamente un onboarding patrocinado, la firma el patrocinador y la envía. */
export async function submitSponsoredOnboarding(signedXdr: string) {
  const sponsor = sponsorKeypair();
  const tx = parse(signedXdr);
  if (tx instanceof FeeBumpTransaction) throw new SponsorError("Transacción de onboarding inválida.");
  if (tx.source !== sponsor.publicKey()) throw new SponsorError("La transacción no fue creada por Alpha Pass.");
  const ops = tx.operations;
  const first = ops[0];
  const last = ops[ops.length - 1];
  if (ops.length < 2 || ops.length > 4 || first.type !== "beginSponsoringFutureReserves" || last.type !== "endSponsoringFutureReserves") {
    throw new SponsorError("La transacción no tiene la forma de un onboarding patrocinado.");
  }
  const user = first.sponsoredId;
  for (const op of ops.slice(1, -1)) {
    const ok = (op.type === "createAccount" && op.destination === user && Number(op.startingBalance) === 0) ||
      (op.type === "changeTrust" && op.source === user && "code" in op.line && op.line.code === "USDC" && op.line.issuer === usdc().issuer);
    if (!ok) throw new SponsorError("La transacción incluye operaciones que Alpha Pass no patrocina.");
  }
  if (last.source !== user) throw new SponsorError("El cierre del patrocinio debe firmarlo el usuario.");
  tx.sign(sponsor);
  return submitClassicTx(tx);
}

/**
 * Trustless Work no acepta transacciones con fee-bump en su API de envío y solo
 * indexa los escrows que pasan por ella. Para esas dos transacciones (deploy y fondeo
 * del importador) el patrocinador le envía a la cuenta el XLM exacto de la comisión
 * más un margen, justo antes de que firme. Devuelve los stroops enviados.
 */
export async function coverFeeWithXlm(user: string, unsignedXdr: string) {
  const tx = parse(unsignedXdr);
  const fee = Number(tx.fee);
  if (fee > MAX_SPONSORED_FEE) throw new SponsorError("La comisión supera el tope que patrocina Alpha Pass.");
  const acc = await horizon().loadAccount(user);
  const native = Number(acc.balances.find((b) => b.asset_type === "native")?.balance ?? 0);
  // Con reservas patrocinadas la cuenta no necesita saldo propio para sus reservas.
  const needed = fee / 1e7 + 0.5;
  if (native >= needed) return 0;
  const topUp = Math.ceil((needed - native) * 1e7);
  const sponsor = sponsorKeypair();
  const source = await horizon().loadAccount(sponsor.publicKey());
  const payment = new TransactionBuilder(source, { fee: "10000", networkPassphrase: PASSPHRASE })
    .addOperation(Operation.payment({ destination: user, asset: Asset.native(), amount: (topUp / 1e7).toFixed(7) }))
    .setTimeout(120)
    .build();
  payment.sign(sponsor);
  await submitClassicTx(payment);
  return topUp;
}

// ---------- Fee-bump ----------

function parse(xdr: string): Transaction | FeeBumpTransaction {
  try {
    return TransactionBuilder.fromXDR(xdr, PASSPHRASE);
  } catch {
    throw new SponsorError("La transacción firmada no es válida para Stellar Testnet.");
  }
}

/** Datos de una invocación a contrato, leídos del XDR. */
function invocation(tx: Transaction) {
  if (tx.operations.length !== 1 || tx.operations[0].type !== "invokeHostFunction") return null;
  const raw = JSON.parse(JSON.stringify((tx.operations[0] as Operation.InvokeHostFunction).func,
    (_, v) => (typeof v === "bigint" ? String(v) : v))) as { invoke_contract?: { contract_address?: string; function_name?: string } };
  const call = raw.invoke_contract;
  if (!call?.contract_address || !call.function_name) return null;
  return { contract: call.contract_address, fn: call.function_name, json: JSON.stringify(raw) };
}

/**
 * Lista cerrada de lo que el patrocinador paga. Lanza SponsorError si la
 * transacción no corresponde a la operación de Alpha Pass.
 */
export async function assertSponsorable(tx: Transaction, kind: "soroban" | "escrow" | "classic") {
  if (Number(tx.fee) > MAX_SPONSORED_FEE) throw new SponsorError("La comisión supera el tope que patrocina Alpha Pass.");
  if (kind === "classic") {
    const allowed = tx.operations.every((op) =>
      (op.type === "changeTrust" && "code" in op.line && op.line.code === "USDC" && op.line.issuer === usdc().issuer) ||
      (op.type === "payment" && op.asset.code === "USDC" && op.asset.issuer === usdc().issuer && Number(op.amount) <= 1000));
    if (!allowed || tx.operations.length > 2) throw new SponsorError("Alpha Pass solo patrocina trustlines y pagos de USDC.");
    return;
  }
  const call = invocation(tx);
  if (!call) throw new SponsorError("Alpha Pass solo patrocina una invocación de contrato por transacción.");
  if (kind === "soroban") {
    if (call.contract !== serverEnv.lotPassportId() || !ALLOWED_PASSPORT_FNS.has(call.fn)) {
      throw new SponsorError("Alpha Pass solo patrocina create_lot y attest en LotPassport.");
    }
    return;
  }
  if (call.fn === TW_DEPLOY_FN) {
    const lot = /"engagement_id"\},"val":\{"string":"([^"]+)"/.exec(call.json)?.[1];
    if (!lot || !SPONSORED_LOT.test(lot)) throw new SponsorError("El escrow no corresponde a un lote de Alpha Pass.");
    return;
  }
  if (TW_FUND_FNS.has(call.fn)) {
    const lot = await escrowEngagementId(call.contract);
    if (!lot || !SPONSORED_LOT.test(lot)) throw new SponsorError("El escrow no corresponde a un lote de Alpha Pass.");
    return;
  }
  throw new SponsorError("Alpha Pass no patrocina esa función de Trustless Work.");
}

/** Envuelve la transacción firmada por el usuario en un fee-bump pagado por el patrocinador. */
export async function feeBump(signedXdr: string, kind: "soroban" | "escrow" | "classic") {
  const inner = parse(signedXdr);
  if (inner instanceof FeeBumpTransaction) throw new SponsorError("La transacción ya tiene un fee-bump.");
  if (inner.signatures.length === 0) throw new SponsorError("Falta la firma de la wallet.");
  await assertSponsorable(inner, kind);
  const sponsor = sponsorKeypair();
  // Tarifa por operación: suficiente para cubrir la comisión de recursos de Soroban del inner.
  const baseFee = String(Math.max(Number(inner.fee), 10_000));
  const bump = TransactionBuilder.buildFeeBumpTransaction(sponsor, baseFee, inner, PASSPHRASE);
  bump.sign(sponsor);
  return bump;
}

async function submitClassicTx(tx: Transaction | FeeBumpTransaction) {
  try {
    const res = await horizon().submitTransaction(tx);
    return { hash: res.hash };
  } catch (err) {
    const codes = (err as { response?: { data?: { extras?: { result_codes?: unknown } } } }).response?.data?.extras?.result_codes;
    throw new SponsorError(`Horizon rechazó la transacción${codes ? `: ${JSON.stringify(codes)}` : ""}.`);
  }
}

/** Envía un fee-bump de Soroban y devuelve el hash y el valor de retorno (por ejemplo, el contrato del escrow). */
async function submitSorobanBump(tx: FeeBumpTransaction) {
  const server = new rpc.Server(serverEnv.rpcUrl);
  const sent = await server.sendTransaction(tx);
  if (sent.status === "ERROR") throw new SponsorError("La red rechazó la transacción patrocinada.");
  for (let i = 0; i < 40; i++) {
    const res = await server.getTransaction(sent.hash);
    if (res.status === rpc.Api.GetTransactionStatus.SUCCESS) {
      return { hash: sent.hash };
    }
    if (res.status === rpc.Api.GetTransactionStatus.FAILED) throw new SponsorError("El contrato rechazó la transacción patrocinada.");
    await new Promise((r) => setTimeout(r, 1500));
  }
  throw new SponsorError("La transacción patrocinada no se confirmó a tiempo.");
}


/** Fee-bump y envío. Devuelve el hash, la comisión pagada por Alpha Pass y, si aplica, el contrato creado. */
export async function submitSponsored(signedXdr: string, kind: "soroban" | "escrow" | "classic") {
  const bump = await feeBump(signedXdr, kind);
  const fee = Number(bump.fee);
  if (kind === "classic") return { ...(await submitClassicTx(bump)), sponsoredFee: fee };
  const { hash } = await submitSorobanBump(bump);
  return { hash, sponsoredFee: fee };
}
