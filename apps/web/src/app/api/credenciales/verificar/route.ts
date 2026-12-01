// Verificación pública de una credencial de lote de Alpha Pass.
// Solo lee: comprueba emisor, firma eddsa-jcs-2022, vigencia y la raíz anclada en LotPassport.
// No guarda la credencial.
import { errorResponse } from "@/lib/server/env";
import { limited, tooMany } from "@/lib/server/rate-limit";
import { verifyLotCredential, vcIssuerConfigured } from "@/lib/server/vc-issuer";

const MAX_BYTES = 32 * 1024;

export async function POST(request: Request) {
  try {
    if (limited(request, "vc-verify", 60)) return tooMany();
    if (!vcIssuerConfigured()) return Response.json({ message: "El emisor de credenciales no está configurado." }, { status: 503 });
    const text = await request.text();
    if (text.length > MAX_BYTES) return Response.json({ message: "La credencial es demasiado grande." }, { status: 413 });
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return Response.json({ message: "La credencial no es JSON válido." }, { status: 400 });
    }
    const credential = (body as { credential?: unknown })?.credential ?? body;
    return Response.json(await verifyLotCredential(credential));
  } catch (err) {
    return errorResponse(err);
  }
}
