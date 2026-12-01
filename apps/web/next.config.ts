import type { NextConfig } from "next";

// Encabezados de seguridad para todas las rutas. La CSP completa (script-src) queda
// pendiente: el kit de wallets y WalletConnect cargan recursos de varios dominios y
// hay que medirlos antes de cerrarla. Mientras tanto se bloquea el embebido de la app
// (clickjacking sobre pantallas que piden firmar) y se limitan permisos del navegador.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Las respuestas del API nunca se guardan en cachés intermedias.
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
    ];
  },
  async rewrites() {
    // did:web del emisor de credenciales: https://<dominio>/.well-known/did.json
    return [{ source: "/.well-known/did.json", destination: "/api/did" }];
  },
  async redirects() {
    return [
      { source: "/probar", destination: "/testnet", permanent: true },
      { source: "/practica/cooperativa", destination: "/testnet/cooperativa", permanent: true },
      { source: "/practica/importador", destination: "/testnet/importador", permanent: true },
    ];
  },
};

export default nextConfig;
