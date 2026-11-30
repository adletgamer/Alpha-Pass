import "server-only";
// Retiro de la cooperativa a moneda local con un anchor SEP-24.
//
// Flujo (https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0024.md):
//   1. SEP-10: el anchor entrega un challenge; la wallet de la cooperativa lo firma y
//      recibe un JWT. Alpha Pass solo lo reenvía: nunca firma por la cooperativa.
//   2. POST /transactions/withdraw/interactive: el anchor devuelve la URL de su
//      formulario (KYC y cuenta bancaria). Eso vive en el anchor, no en Alpha Pass.
//   3. Cuando el retiro queda en `pending_user_transfer_start`, la cooperativa envía
//      el USDC a la cuenta del anchor con el memo indicado (Alpha Pass paga la comisión).
//   4. El anchor liquida en moneda local y marca la transacción `completed`.
//
// En Testnet se usa el anchor de referencia de la SDF (testanchor.stellar.org), que
// acepta el mismo USDC de prueba de Circle que usa el escrow.
import { Asset, Horizon, Memo, Networks, Operation, StrKey, TransactionBuilder } from "@stellar/stellar-sdk";
import { MissingEnvError } from "./env";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const DEFAULT_DOMAIN = "testanchor.stellar.org";

export class AnchorError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

interface AnchorInfo {
  domain: string;
  webAuth: string;
  sep24: string;
  signingKey: string;
  usdcIssuer: string;
}

let cached: { info: AnchorInfo; at: number } | null = null;

/** Lee y valida el stellar.toml del anchor (en caché 10 minutos). */
export async function anchorInfo(): Promise<AnchorInfo> {
  if (cached && Date.now() - cached.at < 10 * 60_000) return cached.info;
  const domain = (process.env.ANCHOR_HOME_DOMAIN?.trim() || DEFAULT_DOMAIN).replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  const res = await fetch(`https://${domain}/.well-known/stellar.toml`, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new AnchorError(`El anchor ${domain} no publicó su stellar.toml.`, 502);
  const toml = await res.text();
  const value = (key: string) => new RegExp(`^${key}\\s*=\\s*"([^"]+)"`, "m").exec(toml)?.[1];
  const usdcBlock = toml.split("[[CURRENCIES]]").find((b) => /code\s*=\s*"USDC"/.test(b));
  const info = {
    domain,
    webAuth: value("WEB_AUTH_ENDPOINT") ?? "",
    sep24: value("TRANSFER_SERVER_SEP0024") ?? "",
    signingKey: value("SIGNING_KEY") ?? "",
    usdcIssuer: /issuer\s*=\s*"([^"]+)"/.exec(usdcBlock ?? "")?.[1] ?? "",
  };
  if (!info.webAuth.startsWith("https://") || !info.sep24.startsWith("https://") || !StrKey.isValidEd25519PublicKey(info.signingKey)) {
    throw new AnchorError("El stellar.toml del anchor no declara SEP-10 y SEP-24.", 502);
  }
  const ours = process.env.NEXT_PUBLIC_USDC_ISSUER;
  if (!ours) throw new MissingEnvError("NEXT_PUBLIC_USDC_ISSUER");
  if (info.usdcIssuer !== ours) throw new AnchorError("El anchor no opera el mismo USDC que el escrow.", 502);
  cached = { info, at: Date.now() };
  return info;
}

async function json<T>(res: Response): Promise<T> {
  const body = (await res.json().catch(() => ({}))) as T & { error?: string; message?: string };
  if (!res.ok) throw new AnchorError(`Anchor: ${body.error ?? body.message ?? `HTTP ${res.status}`}`, res.status >= 500 ? 502 : 400);
  return body;
}

/** 1a. Challenge SEP-10 para la cuenta. Se valida que lo firme el anchor y no mueva fondos. */
export async function challenge(account: string) {
  if (!StrKey.isValidEd25519PublicKey(account)) throw new AnchorError("Dirección Stellar inválida.");
  const info = await anchorInfo();
  const url = new URL(info.webAuth);
  url.searchParams.set("account", account);
  url.searchParams.set("home_domain", info.domain);
  const body = await json<{ transaction: string; network_passphrase?: string }>(await fetch(url, { signal: AbortSignal.timeout(15_000) }));
  const tx = TransactionBuilder.fromXDR(body.transaction, Networks.TESTNET);
  if ("innerTransaction" in tx) throw new AnchorError("Challenge SEP-10 inválido.", 502);
  const sequenceZero = tx.sequence === "0";
  const onlyManageData = tx.operations.every((op) => op.type === "manageData");
  if (tx.source !== info.signingKey || !sequenceZero || !onlyManageData) throw new AnchorError("El challenge SEP-10 no tiene la forma esperada.", 502);
  return { transaction: body.transaction, networkPassphrase: Networks.TESTNET };
}

/** 1b. Canjea el challenge firmado por la wallet por un JWT del anchor. */
export async function token(signedXdr: string) {
  const info = await anchorInfo();
  const body = await json<{ token: string }>(await fetch(info.webAuth, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transaction: signedXdr }),
    signal: AbortSignal.timeout(15_000),
  }));
  return { token: body.token };
}

/** 2. Inicia un retiro interactivo de USDC y devuelve la URL del formulario del anchor. */
export async function startWithdraw(jwt: string, account: string, amount?: number) {
  const info = await anchorInfo();
  const request: Record<string, string> = { asset_code: "USDC", asset_issuer: info.usdcIssuer, account, lang: "es" };
  if (amount && amount > 0) request.amount = amount.toFixed(2);
  const body = await json<{ type: string; url: string; id: string }>(await fetch(`${info.sep24}/transactions/withdraw/interactive`, {
    method: "POST",
    headers: { Authorization: `Bearer ${jwt}`, "Content-Type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(15_000),
  }));
  // El formulario puede vivir en un subdominio del mismo dominio registrado (p. ej. anchor-ref-ui-testanchor.stellar.org).
  const url = new URL(body.url);
  const registrable = info.domain.split(".").slice(-2).join(".");
  if (url.protocol !== "https:" || !(url.hostname === info.domain || url.hostname.endsWith(`.${registrable}`))) {
    throw new AnchorError("El anchor devolvió una URL fuera de su dominio.", 502);
  }
  return { id: body.id, url: body.url };
}

export interface AnchorTransaction {
  id: string;
  status: string;
  amount_in?: string;
  amount_out?: string;
  amount_fee?: string;
  withdraw_anchor_account?: string;
  withdraw_memo?: string;
  withdraw_memo_type?: string;
  stellar_transaction_id?: string;
  more_info_url?: string;
  message?: string;
}

/** 3. Estado del retiro. */
export async function transaction(jwt: string, id: string) {
  if (!/^[A-Za-z0-9-]{8,80}$/.test(id)) throw new AnchorError("Identificador de retiro inválido.");
  const info = await anchorInfo();
  const url = new URL(`${info.sep24}/transaction`);
  url.searchParams.set("id", id);
  const body = await json<{ transaction: AnchorTransaction }>(await fetch(url, {
    headers: { Authorization: `Bearer ${jwt}` },
    signal: AbortSignal.timeout(15_000),
  }));
  return body.transaction;
}

/** 4. Pago del USDC al anchor con el memo del retiro, para que lo firme la cooperativa. */
export async function buildWithdrawPayment(jwt: string, id: string, account: string) {
  const tx = await transaction(jwt, id);
  if (tx.status !== "pending_user_transfer_start") throw new AnchorError("El anchor todavía no está esperando el pago.");
  if (!tx.withdraw_anchor_account || !StrKey.isValidEd25519PublicKey(tx.withdraw_anchor_account) || !tx.amount_in) {
    throw new AnchorError("El anchor no indicó la cuenta o el monto del retiro.", 502);
  }
  const info = await anchorInfo();
  const memo = !tx.withdraw_memo ? Memo.none()
    : tx.withdraw_memo_type === "id" ? Memo.id(tx.withdraw_memo)
      : tx.withdraw_memo_type === "hash" ? Memo.hash(Buffer.from(tx.withdraw_memo, "base64").toString("hex"))
        : Memo.text(tx.withdraw_memo);
  const source = await new Horizon.Server(HORIZON_URL).loadAccount(account);
  const unsigned = new TransactionBuilder(source, { fee: "10000", networkPassphrase: Networks.TESTNET, memo })
    .addOperation(Operation.payment({ destination: tx.withdraw_anchor_account, asset: new Asset("USDC", info.usdcIssuer), amount: Number(tx.amount_in).toFixed(7) }))
    .setTimeout(300)
    .build();
  return { unsignedXdr: unsigned.toXDR(), amount: tx.amount_in, destination: tx.withdraw_anchor_account };
}
