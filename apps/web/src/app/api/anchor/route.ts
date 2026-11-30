// Retiro SEP-24 de la cooperativa a través del anchor configurado (Testnet: testanchor.stellar.org).
//   info       dominio del anchor y activo que acepta
//   challenge  challenge SEP-10 para la wallet (la firma la wallet, nunca el servidor)
//   token      canjea el challenge firmado por el JWT del anchor
//   withdraw   abre un retiro interactivo de USDC y devuelve la URL del formulario del anchor
//   status     estado del retiro
//   payment    XDR del pago de USDC al anchor con su memo (se envía con fee-bump por /api/demo)
// El JWT lo guarda el navegador en memoria; este servidor no lo persiste.
import { assertSameOrigin, errorResponse } from "@/lib/server/env";
import { limited, tooMany } from "@/lib/server/rate-limit";
import { assertTestnet } from "@/lib/server/testnet";
import { AnchorError, anchorInfo, buildWithdrawPayment, challenge, startWithdraw, token, transaction } from "@/lib/server/anchor";

function jwtFrom(request: Request) {
  const value = request.headers.get("x-anchor-token")?.trim();
  if (!value || value.length > 4096) throw new AnchorError("Inicia sesión en el anchor primero.", 401);
  return value;
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    assertTestnet();
    if (limited(request, "anchor", 60)) return tooMany();
    const body = (await request.json()) as Record<string, unknown>;
    switch (body.action) {
      case "info": {
        const info = await anchorInfo();
        return Response.json({ domain: info.domain, asset: "USDC" });
      }
      case "challenge":
        return Response.json(await challenge(String(body.account ?? "")));
      case "token":
        if (typeof body.signedXdr !== "string") throw new AnchorError("Falta el challenge firmado.");
        return Response.json(await token(body.signedXdr));
      case "withdraw":
        return Response.json(await startWithdraw(jwtFrom(request), String(body.account ?? ""), Number(body.amount) || undefined));
      case "status":
        return Response.json(await transaction(jwtFrom(request), String(body.id ?? "")));
      case "payment":
        return Response.json(await buildWithdrawPayment(jwtFrom(request), String(body.id ?? ""), String(body.account ?? "")));
      default:
        return Response.json({ code: "invalid", message: "Acción desconocida" }, { status: 400 });
    }
  } catch (err) {
    if (err instanceof AnchorError) return Response.json({ code: "anchor", message: err.message }, { status: err.status });
    return errorResponse(err, 400);
  }
}
