// Sección 2 · El problema: confianza a ciegas (GUION.md).
// A: Jaén y Hamburgo frente a frente · B: la fecha de la EUDR · C: cámara · D: las tres frases.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";

export type S02Props = { camera?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Side: React.FC<{ place: string; who: string; children: React.ReactNode; delay: number }> = ({ place, who, children, delay }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [delay, delay + 15], [0, 1], clamp);
  return (
    <div style={{ flex: 1, padding: "200px 100px 0", display: "flex", flexDirection: "column", gap: 28, opacity: o }}>
      <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 4, color: color.sage }}>{place.toUpperCase()}</div>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 72, letterSpacing: -2, color: color.paper }}>{who}</div>
      {children}
    </div>
  );
};

const Row: React.FC<{ label: string; value: string; tone: "ok" | "wait"; at: number }> = ({ label, value, tone, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 200 } });
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "22px 28px", borderRadius: 16, background: "rgba(201,222,208,0.08)", border: "2px solid rgba(201,222,208,0.18)", opacity: s, transform: `translateY(${(1 - s) * 20}px)` }}>
      <span style={{ fontFamily: sans, fontSize: 34, color: color.sage }}>{label}</span>
      <span style={{ fontFamily: sans, fontWeight: 800, fontSize: 34, color: tone === "ok" ? "#9FD3B4" : "#F0A59B" }}>{value}</span>
    </div>
  );
};

/** Barra que avanza sin llegar nunca: la cooperativa espera. */
const Waiting: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [at, at + 15], [0, 1], clamp);
  const shimmer = ((frame - at) % 60) / 60;
  return (
    <div style={{ marginTop: 12, opacity: o }}>
      <div style={{ position: "relative", height: 8, borderRadius: 4, background: "rgba(201,222,208,0.12)", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, width: "30%", left: `${-30 + shimmer * 130}%`, background: "linear-gradient(90deg, transparent, rgba(240,165,155,0.7), transparent)" }} />
      </div>
      <div style={{ marginTop: 14, fontFamily: mono, fontSize: 26, color: color.sage }}>esperando al importador…</div>
    </div>
  );
};

const DOCS = [
  { name: "factura_final.pdf", rot: -6 },
  { name: "foto_parcela_3.jpg", rot: 4 },
  { name: "planilla_v3.xlsx", rot: -2 },
];

const TwoSides: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: color.forest, flexDirection: "row" }}>
      <Side place="Jaén · Perú" who="La cooperativa" delay={0}>
        <Row label="Café" value="Listo" tone="ok" at={15} />
        <Row label="Pago" value="Pendiente" tone="wait" at={30} />
        <Waiting at={50} />
      </Side>
      <div style={{ width: 2, margin: "120px 0", background: "rgba(201,222,208,0.2)" }} />
      <Side place="Hamburgo · Alemania" who="El importador" delay={45}>
        <div style={{ position: "relative", height: 560 }}>
          {DOCS.map((d, i) => {
            const s = spring({ frame: frame - 70 - i * 14, fps, config: { damping: 14, mass: 0.7 } });
            const stamp = interpolate(frame, [130 + i * 10, 140 + i * 10], [0, 1], clamp);
            return (
              <div key={d.name} style={{ position: "absolute", left: 10 + i * 60, top: i * 180, width: 560, padding: "26px 30px 70px", borderRadius: 14, background: color.paper, boxShadow: "0 18px 30px -18px rgba(0,0,0,0.6)", transform: `translateY(${(1 - s) * -160}px) rotate(${d.rot}deg)`, opacity: s }}>
                <div style={{ fontFamily: mono, fontSize: 28, color: color.ink }}>{d.name}</div>
                <div style={{ height: 10, width: "70%", marginTop: 16, borderRadius: 5, background: color.line }} />
                <div style={{ position: "absolute", right: 22, bottom: 16, padding: "6px 14px", border: `3px solid ${color.cherry600}`, borderRadius: 10, fontFamily: sans, fontWeight: 800, fontSize: 24, color: color.cherry700, transform: `rotate(-8deg) scale(${1 + (1 - stamp) * 0.6})`, opacity: stamp }}>¿verificable?</div>
              </div>
            );
          })}
        </div>
      </Side>
    </AbsoluteFill>
  );
};

const EudrDate: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  const items = ["Geolocalización de cada parcela", "Sin deforestación después de 2020", "Sin esa prueba, no puede venderse en la UE"];
  return (
    <AbsoluteFill style={{ background: color.parchment, padding: "0 180px", justifyContent: "center" }}>
      <div style={{ fontFamily: mono, fontSize: 30, letterSpacing: 4, color: color.green800, opacity: s }}>REGLAMENTO EUROPEO CONTRA LA DEFORESTACIÓN · EUDR</div>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 200, lineHeight: 1, letterSpacing: -8, color: color.cherry700, margin: "30px 0 50px", opacity: s, transform: `translateY(${(1 - s) * 40}px)` }}>30 dic 2026</div>
      <div style={{ display: "flex", gap: 24 }}>
        {items.map((t, i) => {
          const si = spring({ frame: frame - 30 - i * 14, fps, config: { damping: 200 } });
          return <div key={t} style={{ flex: 1, padding: "24px 28px", borderTop: `4px solid ${color.green800}`, fontFamily: sans, fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: color.green900, opacity: si, transform: `translateY(${(1 - si) * 20}px)` }}>{t}</div>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const Camera: React.FC<S02Props> = ({ camera }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · "Entonces pasa lo de siempre…"</AbsoluteFill>}
  </AbsoluteFill>
);

const LINES = [
  { text: "La cooperativa espera para cobrar.", at: 0 },
  { text: "El importador espera para creer.", at: 55 },
  { text: "Y el dinero se queda quieto.", at: 125 },
];

const ThreeLines: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dim = interpolate(frame, [125, 145], [1, 0.25], clamp);
  return (
    <AbsoluteFill style={{ background: color.forest, padding: "0 180px", justifyContent: "center", gap: 26 }}>
      {LINES.map((l, i) => {
        const s = spring({ frame: frame - l.at, fps, config: { damping: 200 } });
        const last = i === LINES.length - 1;
        return (
          <div key={l.text} style={{ fontFamily: sans, fontWeight: 800, fontSize: last ? 104 : 72, letterSpacing: last ? -4 : -2, lineHeight: 1.05, color: last ? color.paper : color.sage, opacity: s * (last ? 1 : dim), transform: `translateY(${(1 - s) * 30}px)`, marginTop: last ? 30 : 0 }}>
            {l.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const T = linearTiming({ durationInFrames: 15 });
/** ≈ 26 s a 30 fps. */
export const S02_DURATION = 240 + 210 + 150 + 225 - 15 * 3;

export const S02Problema: React.FC<S02Props> = (props) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={240}><TwoSides /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={210}><EudrDate /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={150}><Camera {...props} /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={225}><ThreeLines /></TransitionSeries.Sequence>
  </TransitionSeries>
);
