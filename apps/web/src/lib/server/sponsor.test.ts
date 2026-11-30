import { beforeAll, describe, expect, it, vi } from "vitest";
import { Account, Asset, Contract, Keypair, Networks, Operation, TransactionBuilder, nativeToScVal } from "@stellar/stellar-sdk";

vi.mock("server-only", () => ({}));

const USDC_ISSUER = Keypair.random().publicKey();
const PASSPORT = "CDNM2H5XU3IR5YVE6TJJE36RPFIKWVQ2WEPNRSLAMW2JPAURETVCZ7BO";

beforeAll(() => {
  process.env.NEXT_PUBLIC_USDC_ISSUER = USDC_ISSUER;
  process.env.NEXT_PUBLIC_LOT_PASSPORT_CONTRACT_ID = PASSPORT;
});

const user = Keypair.random();
const build = (op: ReturnType<typeof Operation.payment>, fee = "100") =>
  new TransactionBuilder(new Account(user.publicKey(), "1"), { fee, networkPassphrase: Networks.TESTNET }).addOperation(op).setTimeout(60).build();

describe("assertSponsorable", () => {
  it("patrocina la trustline y los pagos de USDC", async () => {
    const { assertSponsorable } = await import("./sponsor");
    await expect(assertSponsorable(build(Operation.changeTrust({ asset: new Asset("USDC", USDC_ISSUER) })), "classic")).resolves.toBeUndefined();
    await expect(assertSponsorable(build(Operation.payment({ destination: Keypair.random().publicKey(), asset: new Asset("USDC", USDC_ISSUER), amount: "10" })), "classic")).resolves.toBeUndefined();
  });

  it("rechaza pagos de XLM, de otro USDC y montos grandes", async () => {
    const { assertSponsorable } = await import("./sponsor");
    const to = Keypair.random().publicKey();
    await expect(assertSponsorable(build(Operation.payment({ destination: to, asset: Asset.native(), amount: "100" })), "classic")).rejects.toThrow(/solo patrocina/);
    await expect(assertSponsorable(build(Operation.payment({ destination: to, asset: new Asset("USDC", Keypair.random().publicKey()), amount: "1" })), "classic")).rejects.toThrow(/solo patrocina/);
    await expect(assertSponsorable(build(Operation.payment({ destination: to, asset: new Asset("USDC", USDC_ISSUER), amount: "5000" })), "classic")).rejects.toThrow(/solo patrocina/);
  });

  it("rechaza comisiones por encima del tope", async () => {
    const { assertSponsorable } = await import("./sponsor");
    const tx = build(Operation.changeTrust({ asset: new Asset("USDC", USDC_ISSUER) }), String(200_000_000));
    await expect(assertSponsorable(tx, "classic")).rejects.toThrow(/tope/);
  });

  it("solo patrocina create_lot y attest en LotPassport", async () => {
    const { assertSponsorable } = await import("./sponsor");
    const call = (contract: string, fn: string) => new TransactionBuilder(new Account(user.publicKey(), "1"), { fee: "100", networkPassphrase: Networks.TESTNET })
      .addOperation(new Contract(contract).call(fn, nativeToScVal("x", { type: "string" }))).setTimeout(60).build();
    await expect(assertSponsorable(call(PASSPORT, "create_lot"), "soroban")).resolves.toBeUndefined();
    await expect(assertSponsorable(call(PASSPORT, "set_issuer"), "soroban")).rejects.toThrow(/create_lot y attest/);
    await expect(assertSponsorable(call("CAZZOSFFNQQSDOLPPGN5BDITMNSLZITXW4S7V5ISM5EAB2THBD7F2AHR", "create_lot"), "soroban")).rejects.toThrow(/create_lot y attest/);
  });
});
