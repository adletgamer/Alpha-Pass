"use client";

// Recorrido de un lote en el home: los tres actores en escena, seis etapas y el
// dinero moviéndose del escrow a la cooperativa solo cuando hay prueba.
// Avanza solo mientras está en pantalla; se pausa al elegir una etapa o con
// "Pausar", y con movimiento reducido no avanza ni anima.
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { HomeLocale } from "./home-copy";

type Actor = "cooperativa" | "importador" | "verificador" | "alpha";
type Scene = "origin" | "passport" | "escrow" | "acopio" | "embarque" | "llegada";

interface Stage {
  scene: Scene;
  actor: Actor;
  label: string;
  title: string;
  text: string;
  chain: string;
  escrow: number;
  coop: number;
}

const TOTAL = 150;
const STAGE_MS: Record<Scene, number> = { origin: 5200, passport: 5200, escrow: 5200, acopio: 7600, embarque: 5200, llegada: 6400 };

const COPY = {
  es: {
    cast: {
      cooperativa: { name: "Cooperativa", role: "Registra el lote y cobra por etapas" },
      importador: { name: "Importador", role: "Deposita el pago en escrow" },
      verificador: { name: "Verificador", role: "Firma la prueba de cada hito" },
      alpha: { name: "Alpha Pass", role: "Sin prueba, no libera" },
    },
    stages: [
      { scene: "origin", actor: "cooperativa", label: "Origen", title: "La cooperativa registra el lote",
        text: "Cinco parcelas georreferenciadas. Whisp, de la FAO, revisa la deforestación con datos satelitales: cuatro quedan aptas y una se excluye.",
        chain: "Whisp · FAO", escrow: 0, coop: 0 },
      { scene: "passport", actor: "cooperativa", label: "Pasaporte", title: "El lote recibe su pasaporte",
        text: "Alpha Pass firma la credencial W3C del lote y la cooperativa ancla su huella en Stellar. Desde aquí, cualquiera puede verificarla.",
        chain: "LotPassport.create_lot · did:web", escrow: 0, coop: 0 },
      { scene: "escrow", actor: "importador", label: "Escrow", title: "El importador deposita el pago",
        text: "150 USDC quedan en un escrow de Trustless Work. Nadie puede moverlos sin prueba, ni siquiera Alpha Pass.",
        chain: "Trustless Work · 30 / 50 / 20", escrow: 150, coop: 0 },
      { scene: "acopio", actor: "verificador", label: "Acopio", title: "Sin prueba, el pago se bloquea",
        text: "Un intento de liberar sin firma se rechaza. Cuando el verificador atesta el acopio, LotPassport lo confirma y salen 45 USDC a la cooperativa.",
        chain: "LotPassport.is_attested → true", escrow: 105, coop: 45 },
      { scene: "embarque", actor: "verificador", label: "Embarque", title: "Embarque: 75 USDC más",
        text: "El mismo ciclo: el verificador firma la prueba, la cadena la confirma y el siguiente tramo llega a la cooperativa.",
        chain: "LotPassport.attest · embarque", escrow: 30, coop: 120 },
      { scene: "llegada", actor: "verificador", label: "Llegada", title: "Operación sellada",
        text: "Los tres pagos salieron solo con prueba. La cooperativa cobró por etapas y el importador tiene el expediente verificable del lote.",
        chain: "3 / 3 hitos · 0 XLM para la cooperativa", escrow: 0, coop: 150 },
    ] as Stage[],
    escrow: "En el escrow",
    coop: "Cobrado por la cooperativa",
    net: "Neto 149,55 USDC tras el 0,3 % de Trustless Work",
    now: "Actúa",
    blocked: "Intento sin prueba · rechazado",
    signed: "Prueba firmada",
    released: "liberados",
    play: "Reproducir",
    pause: "Pausar",
    prev: "Etapa anterior",
    next: "Etapa siguiente",
    cta: "Recórrelo tú en Testnet",
    track: "Etapas de un lote",
    step: "Etapa",
    of: "de",
    parcels: "parcelas aptas",
    anchored: "Anclado en Stellar",
    credential: "Credencial firmada",
    vault: "Escrow",
  },
  en: {
    cast: {
      cooperativa: { name: "Cooperative", role: "Registers the lot, gets paid in stages" },
      importador: { name: "Importer", role: "Deposits payment into escrow" },
      verificador: { name: "Verifier", role: "Signs the proof of each milestone" },
      alpha: { name: "Alpha Pass", role: "No proof, no release" },
    },
    stages: [
      { scene: "origin", actor: "cooperativa", label: "Origin", title: "The cooperative registers the lot",
        text: "Five georeferenced plots. FAO Whisp checks deforestation with satellite data: four are eligible and one is excluded.",
        chain: "Whisp · FAO", escrow: 0, coop: 0 },
      { scene: "passport", actor: "cooperativa", label: "Passport", title: "The lot gets its passport",
        text: "Alpha Pass signs the lot’s W3C credential and the cooperative anchors its fingerprint on Stellar. Anyone can verify it from here.",
        chain: "LotPassport.create_lot · did:web", escrow: 0, coop: 0 },
      { scene: "escrow", actor: "importador", label: "Escrow", title: "The importer deposits payment",
        text: "150 USDC sit in a Trustless Work escrow. No one can move them without proof, not even Alpha Pass.",
        chain: "Trustless Work · 30 / 50 / 20", escrow: 150, coop: 0 },
      { scene: "acopio", actor: "verificador", label: "Collection", title: "No proof, payment blocked",
        text: "A release without a signature is rejected. Once the verifier attests collection, LotPassport confirms it and 45 USDC go to the cooperative.",
        chain: "LotPassport.is_attested → true", escrow: 105, coop: 45 },
      { scene: "embarque", actor: "verificador", label: "Shipment", title: "Shipment: 75 USDC more",
        text: "Same cycle: the verifier signs the proof, the chain confirms it and the next tranche reaches the cooperative.",
        chain: "LotPassport.attest · shipment", escrow: 30, coop: 120 },
      { scene: "llegada", actor: "verificador", label: "Arrival", title: "Deal sealed",
        text: "All three payments moved only with proof. The cooperative was paid in stages and the importer holds the lot’s verifiable file.",
        chain: "3 / 3 milestones · 0 XLM for the cooperative", escrow: 0, coop: 150 },
    ] as Stage[],
    escrow: "In escrow",
    coop: "Paid to the cooperative",
    net: "149.55 USDC net after Trustless Work’s 0.3%",
    now: "Acting",
    blocked: "Release without proof · rejected",
    signed: "Proof signed",
    released: "released",
    play: "Play",
    pause: "Pause",
    prev: "Previous stage",
    next: "Next stage",
    cta: "Walk it yourself on Testnet",
    track: "Stages of a lot",
    step: "Stage",
    of: "of",
    parcels: "eligible plots",
    anchored: "Anchored on Stellar",
    credential: "Credential signed",
    vault: "Escrow",
  },
} as const;

const AVATAR: Record<Actor, string> = { cooperativa: "C", importador: "I", verificador: "V", alpha: "α" };
const ACTORS: Actor[] = ["cooperativa", "importador", "verificador", "alpha"];

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function LotJourney({ locale }: { locale: HomeLocale }) {
  const t = COPY[locale];
  const stages = t.stages;
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [inView, setInView] = useState(false);
  const reduced = usePrefersReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const stage = stages[active];
  const running = playing && inView && !reduced;

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => setActive((i) => (i + 1) % stages.length), STAGE_MS[stage.scene]);
    return () => window.clearTimeout(timer);
  }, [running, active, stage.scene, stages.length]);

  const go = useCallback((index: number) => {
    setPlaying(false);
    setActive((index + stages.length) % stages.length);
  }, [stages.length]);

  const pct = (value: number) => `${(value / TOTAL) * 100}%`;

  return (
    <div
      ref={root}
      className="journey"
      data-scene={stage.scene}
      data-running={running || undefined}
      style={{ "--stage-ms": `${STAGE_MS[stage.scene]}ms` } as React.CSSProperties}
    >
      <ul className="journey-cast" aria-label={locale === "en" ? "Who takes part" : "Quién participa"}>
        {ACTORS.map((actor) => (
          <li key={actor} className="journey-actor" data-actor={actor} data-active={stage.actor === actor || (actor === "alpha" && stage.scene === "acopio") || undefined}>
            <span className="journey-avatar" aria-hidden="true">{AVATAR[actor]}</span>
            <span className="journey-actor-text">
              <strong>{t.cast[actor].name}</strong>
              <small>{t.cast[actor].role}</small>
            </span>
            {stage.actor === actor && <span className="journey-now">{t.now}</span>}
          </li>
        ))}
      </ul>

      <ol className="journey-track" aria-label={t.track} style={{ "--fill-n": active / (stages.length - 1) } as React.CSSProperties}>
        {stages.map((s, i) => (
          <li key={s.scene}>
            <button
              type="button"
              className="journey-stop"
              aria-current={i === active ? "step" : undefined}
              data-done={i < active || undefined}
              onClick={() => go(i)}
            >
              <span className="journey-dot" aria-hidden="true">{i < active ? "✓" : i + 1}</span>
              <span className="journey-stop-label">{s.label}</span>
              {i === active && <span className="journey-timer" key={`${active}-${running}`} aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ol>

      <div className="journey-stage" key={stage.scene} aria-live="polite">
        <div className="journey-copy">
          <p className="journey-step mono">{t.step} {active + 1} {t.of} {stages.length} · <span data-actor={stage.actor}>{t.cast[stage.actor].name}</span></p>
          <h3>{stage.title}</h3>
          <p>{stage.text}</p>
          <code className="journey-chain">{stage.chain}</code>
        </div>
        <SceneVisual scene={stage.scene} t={t} />
      </div>

      <div className="journey-ledger">
        <div className="journey-account">
          <span>{t.escrow}</span>
          <strong className="mono">{stage.escrow} <small>USDC</small></strong>
          <span className="journey-bar"><i style={{ width: pct(stage.escrow) }} /></span>
        </div>
        <span className="journey-flow" aria-hidden="true">→</span>
        <div className="journey-account is-coop">
          <span>{t.coop}</span>
          <strong className="mono">{stage.coop} <small>USDC</small></strong>
          <span className="journey-bar"><i style={{ width: pct(stage.coop) }} /></span>
          {stage.scene === "llegada" && <small className="journey-net">{t.net}</small>}
        </div>
      </div>

      <div className="journey-controls">
        <div className="journey-buttons">
          <button type="button" onClick={() => go(active - 1)} aria-label={t.prev}>←</button>
          <button type="button" onClick={() => setPlaying((p) => !p)} disabled={reduced} aria-pressed={!playing}>
            {playing && !reduced ? t.pause : t.play}
          </button>
          <button type="button" onClick={() => go(active + 1)} aria-label={t.next}>→</button>
        </div>
        <Link className="journey-cta" href="/demo">{t.cta} <span aria-hidden="true">→</span></Link>
      </div>
    </div>
  );
}

type Copy = (typeof COPY)[HomeLocale];

const PARCELS = ["P-01", "P-02", "P-03", "P-04", "P-05"];
const SEGMENTS: { scene: Scene; share: number }[] = [
  { scene: "acopio", share: 30 }, { scene: "embarque", share: 50 }, { scene: "llegada", share: 20 },
];

function SceneVisual({ scene, t }: { scene: Scene; t: Copy }) {
  if (scene === "origin") {
    return (
      <div className="scene scene-origin" aria-hidden="true">
        <span className="scene-scan" />
        <div className="scene-plots">
          {PARCELS.map((id, i) => (
            <span key={id} className="scene-plot" data-alert={id === "P-05" || undefined} style={{ "--i": i } as React.CSSProperties}>
              <span className="mono">{id}</span>
            </span>
          ))}
        </div>
        <p className="scene-caption"><b className="mono">4/5</b> {t.parcels}</p>
      </div>
    );
  }
  if (scene === "passport") {
    return (
      <div className="scene scene-passport" aria-hidden="true">
        <div className="scene-card">
          <span className="mono scene-card-id">2026-JAE-014</span>
          <span className="scene-card-line" /><span className="scene-card-line is-short" />
          <span className="mono scene-root">42a439f1…98017bb</span>
          <span className="scene-stamp">{t.credential}</span>
        </div>
        <p className="scene-caption"><b>✓</b> {t.anchored}</p>
      </div>
    );
  }
  if (scene === "escrow") {
    return (
      <div className="scene scene-escrow" aria-hidden="true">
        <div className="scene-coins">{[0, 1, 2].map((i) => <span key={i} style={{ "--i": i } as React.CSSProperties}>$</span>)}</div>
        <div className="scene-vault"><span className="scene-lock" /><b className="mono">150 USDC</b><small>{t.vault}</small></div>
      </div>
    );
  }
  const current = SEGMENTS.findIndex((s) => s.scene === scene);
  return (
    <div className="scene scene-milestone" aria-hidden="true">
      {scene === "acopio" && <p className="scene-blocked">✕ {t.blocked}</p>}
      <p className="scene-signed">✓ {t.signed}</p>
      <div className="scene-segments">
        {SEGMENTS.map((s, i) => (
          <span key={s.scene} className="scene-segment" style={{ flexGrow: s.share }} data-state={i < current ? "done" : i === current ? "now" : "wait"}>
            <b className="mono">{s.share}%</b>
            <i />
          </span>
        ))}
      </div>
      <p className="scene-caption"><b className="mono">+{(TOTAL * SEGMENTS[current].share) / 100} USDC</b> {t.released}</p>
    </div>
  );
}
