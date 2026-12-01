// Demo guiada en Stellar Testnet con una sola wallet.
//   status         qué cuentas de la casa y qué emisora ACTA están configuradas
//   prepare        deja lista la wallet del usuario para su rol (como máximo una firma)
//   start          crea un lote de demo y evalúa sus parcelas con Whisp (FAO)
//   credential     Alpha Pass emite la credencial W3C del lote (did:web); sin clave propia, ACTA
//   anchor         LotPassport.create_lot (firma la cooperativa)
//   escrow-deploy  crea el escrow de 3 hitos en Trustless Work (firma el importador)
//   escrow-fund    deposita los USDC de prueba (firma el importador)
//   attest         atestación de un hito en LotPassport (firma el verificador)
//   release        aprueba y libera el hito si LotPassport lo confirma (firma Alpha Pass)
//   submit         envía un XDR firmado por la wallet del usuario
// Cuando el paso es del rol del usuario, la respuesta trae { signer: "user", unsignedXdr }.
import { assertSameOrigin, errorResponse } from "@/lib/server/env";
import { limited } from "@/lib/server/rate-limit";
import { TW, TrustlessWorkError } from "@/lib/server/trustless-work";
import { assertAddress, assertTestnet, buildGetUsdcTx, buildUsdcTrustlineTx, fundWithFriendbot, submitClassic, walletStatus } from "@/lib/server/testnet";
import { houseConfigured, houseKeypair, payUsdcFromHouse, submitSoroban, usdcBalanceOf } from "@/lib/server/house";
import { buildSponsoredOnboarding, SponsorError, sponsorConfigured, sponsorKeypair, submitSponsored, submitSponsoredOnboarding } from "@/lib/server/sponsor";
import { actaIssuerReady } from "@/lib/server/acta-issuer";
import { issuerDid, vcIssuerConfigured } from "@/lib/server/vc-issuer";
import { WhispError } from "@/lib/server/whisp-assess";
import { TESTNET_ESCROW_AMOUNT } from "@/lib/sample-data";
import * as demo from "@/lib/server/demo";

const ROLES = ["cooperativa", "importador", "verificador"] as const;


function parseRole(role: unknown): demo.DemoRole {
  if (!ROLES.includes(role as demo.DemoRole)) throw new demo.DemoError("Rol inválido.");
  return role as demo.DemoRole;
}

function missingRequirements(role: demo.DemoRole): string[] {
  const common = [
    ["Conexión con Trustless Work", Boolean(process.env.TRUSTLESS_WORK_API_KEY?.trim())],
    ["Emisor USDC de Testnet", Boolean(process.env.NEXT_PUBLIC_USDC_ISSUER?.trim())],
    ["Contrato LotPassport", Boolean(process.env.NEXT_PUBLIC_LOT_PASSPORT_CONTRACT_ID?.trim())],
    ["Cuenta aprobadora de Alpha Pass", Boolean(process.env.ALPHA_APPROVER_SECRET?.trim() && process.env.ALPHA_APPROVER_PUBLIC?.trim())],
    ["Roles del escrow", ["ALPHA_ADMIN_PUBLIC", "ALPHA_DISPUTE_RESOLVER_PUBLIC", "ALPHA_PLATFORM_PUBLIC"].every((name) => Boolean(process.env[name]?.trim()))],
  ] as const;
  const requiredHouse = ROLES.filter((candidate) => candidate !== role);
  const checks = [
    ...common,
    ...requiredHouse.map((houseRole) => [
      `Cuenta de prueba: ${houseRole === "cooperativa" ? "cooperativa" : houseRole === "importador" ? "importador" : "verificador"}`,
      houseConfigured(houseRole),
    ] as const),
    ...(role === "verificador" ? [["Permiso para registrar verificadores", Boolean(process.env.ALPHA_ADMIN_SECRET?.trim())] as const] : []),
  ];
  return checks.filter(([, configured]) => !configured).map(([label]) => label);
}

function assertNotHouse(address: string) {
  for (const role of ROLES) {
    if (houseConfigured(role) && houseKeypair(role).publicKey() === address) {
      throw new demo.DemoError("Esa wallet es una cuenta de la casa. Conecta tu propia wallet de Testnet.");
    }
  }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertTestnet();
    const body = (await request.json()) as Record<string, unknown>;
    const { action } = body;

    if (action === "status") {
      const house = Object.fromEntries(ROLES.map((r) => [r, houseConfigured(r) ? houseKeypair(r).publicKey() : null]));
      const requirements = Object.fromEntries(ROLES.map((role) => [role, missingRequirements(role)]));
      // Con emisor propio, ACTA no se consulta (evita su límite de escrituras).
      const ownIssuer = vcIssuerConfigured();
      const acta = ownIssuer ? { ok: false, reason: undefined } : await actaIssuerReady();
      return Response.json({
        house, acta: acta.ok, actaReason: acta.reason ?? null, approver: process.env.ALPHA_APPROVER_PUBLIC?.trim() || null, requirements,
        credentialIssuer: ownIssuer ? issuerDid() : null,
        sponsor: sponsorConfigured() ? sponsorKeypair().publicKey() : null,
        // Wallet dueña de la API key de ACTA: si es la que está conectada, emite ella en el navegador.
        actaWalletIssuer: process.env.NEXT_PUBLIC_ACTA_ISSUER_ADDRESS?.trim() || null,
      });
    }

    if (action === "submit") {
      if (typeof body.signedXdr !== "string") throw new demo.DemoError("Falta la transacción firmada.");
      if (limited(request, "demo-submit", 80)) {
        return Response.json({ code: "limit", message: "Demasiadas transacciones seguidas. Espera unos minutos." }, { status: 429 });
      }
      if (body.kind === "onboarding") return Response.json(await submitSponsoredOnboarding(body.signedXdr));
      // Con patrocinador configurado, Alpha Pass paga la comisión (fee-bump) y la wallet no gasta XLM.
      // El escrow va por la API de Trustless Work (no acepta fee-bump); su comisión ya la cubrió Alpha Pass en XLM.
      if (sponsorConfigured() && (body.kind === "soroban" || body.kind === "classic")) {
        return Response.json(await submitSponsored(body.signedXdr, body.kind));
      }
      if (body.kind === "soroban") return Response.json({ hash: await submitSoroban(body.signedXdr) });
      if (body.kind === "escrow") {
        const sent = await TW.send(body.signedXdr);
        return Response.json({ hash: sent.txHash, contractId: sent.contractId });
      }
      if (body.kind === "classic") return Response.json(await submitClassic(body.signedXdr));
      throw new demo.DemoError("Tipo de transacción desconocido.");
    }

    const role = parseRole(body.role);
    assertAddress(body.address);
    const user = body.address;
    assertNotHouse(user);
    if (["prepare", "start", "credential", "credential-input", "anchor", "escrow-deploy", "escrow-fund", "attest", "release"].includes(String(action))) {
      const missing = missingRequirements(role);
      if (missing.length > 0) {
        throw new demo.DemoError(`La demo no está configurada para el rol ${role}. El equipo debe revisar: ${missing.join(", ")}.`, 503);
      }
    }
    if (limited(request, "demo", 120)) {
      return Response.json({ code: "limit", message: "Demasiadas solicitudes de demo. Espera unos minutos." }, { status: 429 });
    }

    switch (action) {
      case "prepare": {
        if (sponsorConfigured()) {
          // Cuenta con 0 XLM: Alpha Pass paga reservas y comisiones. Como máximo una firma.
          const onboarding = await buildSponsoredOnboarding(user, { trustline: role !== "verificador" });
          if (onboarding) {
            return Response.json({
              signer: "user", kind: "onboarding", unsignedXdr: onboarding.unsignedXdr,
              note: onboarding.created
                ? "Alpha Pass crea tu cuenta de Testnet sin XLM y paga sus reservas."
                : "Alpha Pass habilita la recepción de USDC y paga la reserva.",
            });
          }
          if (role === "importador") {
            const balance = await usdcBalanceOf(user);
            if (balance < TESTNET_ESCROW_AMOUNT) await payUsdcFromHouse(user, 200);
          }
          if (role === "verificador") await demo.prepareVerifier(user);
          return Response.json({ signer: "house", ready: true, sponsored: true });
        }
        await fundWithFriendbot(user);
        const status = await walletStatus(user);
        if (role === "cooperativa" && !status.hasUsdcTrustline) {
          return Response.json({ signer: "user", kind: "classic", unsignedXdr: await buildUsdcTrustlineTx(user), note: "Habilita la recepción de USDC para cobrar los hitos." });
        }
        if (role === "importador" && Number(status.usdc) < TESTNET_ESCROW_AMOUNT) {
          return Response.json({ signer: "user", kind: "classic", unsignedXdr: await buildGetUsdcTx(user), note: "Cambia XLM de prueba por 200 USDC de prueba para fondear el escrow." });
        }
        if (role === "verificador") await demo.prepareVerifier(user);
        return Response.json({ signer: "house", ready: true });
      }
      case "start":
        if (limited(request, "demo-start", 15)) {
          return Response.json({ code: "limit", message: "Demasiados lotes de demo seguidos. Espera unos minutos." }, { status: 429 });
        }
        return Response.json({ lotId: demo.newDemoLotId(), ...(await demo.assess()) });
      case "credential":
        return Response.json(await demo.credential(body.lotId, body.risks, role, user));
      case "credential-input":
        return Response.json(await demo.credentialInput(body.lotId, body.risks, role, user));
      case "anchor":
        return Response.json(await demo.anchor(body.lotId, body.risks, role, user));
      case "escrow-deploy":
        return Response.json(await demo.escrowDeploy(body.lotId, role, user));
      case "escrow-fund":
        return Response.json(await demo.escrowFund(body.lotId, body.contractId, role, user));
      case "attest":
        return Response.json(await demo.attest(body.lotId, body.milestone, role, user));
      case "release":
        return Response.json(await demo.release(body.lotId, body.contractId, body.milestone));
      default:
        return Response.json({ code: "invalid", message: "Acción desconocida" }, { status: 400 });
    }
  } catch (err) {
    if (err instanceof demo.DemoError) return Response.json({ code: "demo", message: err.message }, { status: err.status });
    if (err instanceof SponsorError) return Response.json({ code: "sponsor", message: err.message }, { status: err.status });
    if (err instanceof TrustlessWorkError) {
      const detail = (err.body as { message?: string } | null)?.message;
      return Response.json({ code: "trustless_work", message: detail ? `Trustless Work: ${detail}` : err.message }, { status: err.status });
    }
    if (err instanceof WhispError) return Response.json({ code: "whisp", message: err.message }, { status: err.status });
    return errorResponse(err, 400);
  }
}
