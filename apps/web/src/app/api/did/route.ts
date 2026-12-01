// Documento did:web del emisor de credenciales de Alpha Pass.
// Se sirve en /.well-known/did.json (reescritura en next.config.ts).
import { errorResponse } from "@/lib/server/env";
import { didDocument, vcIssuerConfigured } from "@/lib/server/vc-issuer";

export async function GET() {
  if (!vcIssuerConfigured()) return Response.json({ message: "El emisor de credenciales no está configurado." }, { status: 404 });
  try {
    return Response.json(didDocument(), {
      headers: {
        "Content-Type": "application/did+json",
        // Los resolutores de DID corren en cualquier origen.
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return errorResponse(err);
  }
}
