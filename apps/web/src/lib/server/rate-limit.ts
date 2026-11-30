import "server-only";
// Límite de solicitudes por IP y por acción, en memoria.
//
// Alcance honesto: en Vercel cada instancia lleva su propia cuenta, así que esto
// frena abusos simples y ráfagas, no a un atacante distribuido. Para producción hay
// que moverlo a un almacén compartido (Redis del Marketplace de Vercel) o a reglas
// de rate limit del firewall de Vercel.
const buckets = new Map<string, number[]>();

export function clientIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
}

/** true si la IP superó `max` solicitudes en la ventana (10 minutos por defecto). */
export function limited(request: Request, bucket: string, max: number, windowMs = 10 * 60_000) {
  const key = `${bucket}:${clientIp(request)}`;
  const now = Date.now();
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) {
    for (const [k, times] of buckets) if (times.every((t) => now - t >= windowMs)) buckets.delete(k);
  }
  return recent.length > max;
}

export function tooMany(message = "Demasiadas solicitudes. Espera unos minutos.") {
  return Response.json({ code: "limit", message }, { status: 429, headers: { "Retry-After": "120" } });
}
