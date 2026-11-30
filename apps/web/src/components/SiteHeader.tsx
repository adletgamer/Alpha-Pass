"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { MODE } from "@/lib/adapters";
import { WalletButton } from "./WalletButton";
import { useLot } from "@/lib/store";
import { PUBLIC_TESTNET_LOT_PATH } from "@/lib/sample-data";
import { useTestnetWallet } from "./TestnetWallet";

export function SiteHeader() {
  const path = usePathname();
  const inTestnetRole = path.startsWith("/testnet/");
  const { lot } = useLot();
  const { address } = useTestnetWallet();
  const [open, setOpen] = useState(false);
  const LINKS = [
    ...(MODE === "testnet" ? [{ href: "/demo", label: "Demo guiada" }, { href: "/testnet", label: "Entorno Testnet" }] : []),
    { href: "/cooperativa", label: "Cooperativa" },
    { href: "/importador", label: "Importador" },
    { href: "/verificador", label: "Verificador" },
    { href: lot.passportRoot ? `/lote/${lot.id}` : PUBLIC_TESTNET_LOT_PATH, label: "Pasaporte público" },
  ];
  const showWallet = Boolean(address) && path !== "/testnet" && !path.startsWith("/lote/");

  // Cerrar el menú al navegar o con Escape.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      {MODE === "testnet" && (
        <div className="site-network"><strong>Stellar Testnet</strong><span>Transacciones de prueba</span></div>
      )}
      <header className="site">
        <div className="inner">
          <Link href="/" aria-label="Alpha Pass, inicio" className="site-logo">
            <Logo size={32} />
          </Link>
          <nav id="site-nav" className={`site-nav${open ? " is-open" : ""}`} aria-label="Vistas por rol">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : l.href === "/testnet" && inTestnetRole ? "location" : undefined}>
                {l.label}
              </Link>
            ))}
            {showWallet && <WalletButton />}
          </nav>
          <button
            type="button"
            className="site-nav-toggle"
            aria-expanded={open}
            aria-controls="site-nav"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </header>
    </>
  );
}
