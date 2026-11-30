// Proxy hacia la API de ACTA: el navegador usa el SDK oficial apuntando a
// /api/acta y este servidor agrega la clave X-ACTA-Key, que nunca llega al cliente.
//
// Endurecido para que no sea un relay abierto de nuestra clave:
//   - solo rutas que usa el SDK (config, health, contracts/*) y solo GET/POST;
//   - en producción exige que la solicitud venga de la propia app: Origin igual al
//     host, o Sec-Fetch-Site: same-origin (los navegadores no envían Origin en un
//     GET al mismo sitio, y el SDK empieza con GET /config);
//   - cuerpo de hasta 64 KB y límite de solicitudes por IP.
import { assertSameOrigin, errorResponse, serverEnv } from "@/lib/server/env";
import { limited, tooMany } from "@/lib/server/rate-limit";

const ALLOWED_ROOTS = new Set(["config", "health", "contracts"]);
const MAX_BODY = 64 * 1024;

/** true si el navegador declara que la solicitud sale de la propia app. */
function fromOwnApp(headers: Headers) {
  return Boolean(headers.get("origin")) || headers.get("sec-fetch-site") === "same-origin";
}

async function forward(request: Request, path: string[]) {
  try {
    assertSameOrigin(request);
    if (process.env.NODE_ENV === "production" && !fromOwnApp(request.headers)) {
      return Response.json({ code: "forbidden", message: "Origen no permitido" }, { status: 403 });
    }
    if (!path.length || !ALLOWED_ROOTS.has(path[0]) || path.some((p) => p === ".." || p.includes("/"))) {
      return Response.json({ code: "not_found", message: "Ruta de ACTA no permitida" }, { status: 404 });
    }
    if (limited(request, "acta", 90)) return tooMany();
    const { url, key } = serverEnv.acta();
    const search = new URL(request.url).search;
    const target = `${url}/${path.map(encodeURIComponent).join("/")}${search}`;
    const init: RequestInit = {
      method: request.method,
      headers: {
        "Content-Type": request.headers.get("content-type") ?? "application/json",
        Accept: "application/json",
        "X-ACTA-Key": key,
      },
      signal: AbortSignal.timeout(30_000),
    };
    if (request.method === "POST") {
      const body = await request.text();
      if (body.length > MAX_BODY) return Response.json({ code: "too_large", message: "Solicitud demasiado grande" }, { status: 413 });
      init.body = body;
    }
    const res = await fetch(target, init);
    return new Response(await res.text(), {
      status: res.status,
      headers: { "Content-Type": res.headers.get("content-type") ?? "application/json" },
    });
  } catch (err) {
    return errorResponse(err, 502);
  }
}

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, { params }: Ctx) {
  return forward(request, (await params).path);
}
export async function POST(request: Request, { params }: Ctx) {
  return forward(request, (await params).path);
}
