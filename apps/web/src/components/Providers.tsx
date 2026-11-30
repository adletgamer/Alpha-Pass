"use client";

import { PollarProvider } from "@pollar/react";
import "@pollar/react/styles.css";
import { LotProvider } from "@/lib/store";
import { ActaProvider } from "@/lib/acta-bridge";
import { MODE } from "@/lib/adapters";
import { POLLAR_NETWORK, POLLAR_PUBLISHABLE_KEY, pollarEnabled } from "@/lib/pollar";

export function Providers({ children }: { children: React.ReactNode }) {
  const app = <LotProvider>{children}</LotProvider>;
  const withActa = MODE === "testnet" ? <ActaProvider>{app}</ActaProvider> : app;
  // Pollar (login con correo) solo se monta si el entorno tiene su publishable key.
  return pollarEnabled()
    ? <PollarProvider client={{ apiKey: POLLAR_PUBLISHABLE_KEY, stellarNetwork: POLLAR_NETWORK, deviceLabel: "Alpha Pass" }}>{withActa}</PollarProvider>
    : withActa;
}
