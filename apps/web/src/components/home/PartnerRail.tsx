import type { HomeLocale } from "./home-copy";

// Integraciones del prototipo, agrupadas por la etapa de la operación que resuelven.
// Sin numeración: el orden lo da la etapa (acceso → origen → evidencia → pago).
type Key = "pollar" | "whisp" | "acta" | "trustless";

interface Integration {
  key: Key;
  stage: string;
  name: string;
  role: string;
  description: string;
  use: string;
}

const INTEGRATIONS: Integration[] = [
  {
    key: "pollar", stage: "Acceso", name: "Pollar", role: "Wallet embebida",
    description: "Cada actor entra con su correo o con Google y recibe una wallet de Stellar al instante.",
    use: "Sin extensión, sin frase semilla y sin comprar XLM.",
  },
  {
    key: "whisp", stage: "Origen", name: "FAO Whisp", role: "Análisis satelital",
    description: "Cada parcela recibe una evaluación de riesgo de deforestación con datos satelitales.",
    use: "La parcela con alerta queda fuera del lote.",
  },
  {
    key: "acta", stage: "Evidencia", name: "ACTA", role: "Credenciales verificables",
    description: "Las afirmaciones sobre el lote se vuelven credenciales W3C firmadas que cualquiera puede comprobar.",
    use: "En la demo firma Alpha Pass con did:web; ACTA la emite desde la wallet emisora.",
  },
  {
    key: "trustless", stage: "Pago", name: "Trustless Work", role: "Escrow por hitos",
    description: "El pago queda reservado en un escrow y se libera por tramos: 30 %, 50 % y 20 %.",
    use: "Ningún tramo sale sin la atestación del hito en LotPassport.",
  },
];

const INTEGRATIONS_EN: Integration[] = [
  {
    key: "pollar", stage: "Access", name: "Pollar", role: "Embedded wallet",
    description: "Every party signs in with email or Google and gets a Stellar wallet instantly.",
    use: "No extension, no seed phrase, no XLM to buy.",
  },
  {
    key: "whisp", stage: "Origin", name: "FAO Whisp", role: "Satellite analysis",
    description: "Each plot receives a deforestation risk assessment from satellite data.",
    use: "A flagged plot is left out of the lot.",
  },
  {
    key: "acta", stage: "Evidence", name: "ACTA", role: "Verifiable credentials",
    description: "Claims about the lot become signed W3C credentials that anyone can check.",
    use: "In the demo Alpha Pass signs with did:web; ACTA issues from the issuer wallet.",
  },
  {
    key: "trustless", stage: "Payment", name: "Trustless Work", role: "Milestone escrow",
    description: "Payment is held in escrow and released in tranches: 30%, 50% and 20%.",
    use: "No tranche moves without the milestone’s attestation in LotPassport.",
  },
];

function IntegrationIcon({ kind }: { kind: Key }) {
  if (kind === "pollar") return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="7" y="13" width="34" height="24" rx="4" /><path d="M7 19h34M30 28h5" /><circle cx="17" cy="28" r="3" /></svg>;
  if (kind === "trustless") return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><path d="M24 5 39 11v12c0 10-6 16-15 20C15 39 9 33 9 23V11L24 5Z" /><path d="m17 24 5 5 10-11" /></svg>;
  if (kind === "acta") return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><rect x="10" y="6" width="28" height="36" rx="3" /><path d="M16 16h16M16 22h10m-10 9 4 4 11-10" /></svg>;
  return <svg viewBox="0 0 48 48" fill="none" aria-hidden="true"><circle cx="24" cy="24" r="5" /><path d="M7 24c4-9 11-14 17-14s13 5 17 14c-4 9-11 14-17 14S11 33 7 24ZM24 4v7m0 26v7M4 24h7m26 0h7" /></svg>;
}

export function PartnerRail({ locale }: { locale: HomeLocale }) {
  const items = locale === "en" ? INTEGRATIONS_EN : INTEGRATIONS;
  return (
    <ol className="partners" aria-label={locale === "en" ? "Integrated technologies" : "Tecnologías integradas"}>
      {items.map((item, index) => (
        <li className="partner-card" key={item.key} data-key={item.key} style={{ "--i": index } as React.CSSProperties}>
          <div className="partner-card-top">
            <span className="partner-stage">{item.stage}</span>
            <span className="partner-icon"><IntegrationIcon kind={item.key} /></span>
          </div>
          <div>
            <h3>{item.name}</h3>
            <p className="partner-role">{item.role}</p>
          </div>
          <p className="partner-description">{item.description}</p>
          <p className="partner-use">{item.use}</p>
        </li>
      ))}
    </ol>
  );
}
