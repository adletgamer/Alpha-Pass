// Sección 5 · Por qué Stellar (GUION.md).
// A: cámara · B: dos cifras (segundos, menos de un centavo) · C: las piezas apiladas sobre Stellar,
// que al final se desvanecen y dejan solo el pago de la cooperativa.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";

export type S05Props = { camera?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Camera: React.FC<S05Props> = ({ camera }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · "¿Y por qué Stellar?"</AbsoluteFill>}
  </AbsoluteFill>
);

const Figure: React.FC<{ big: string; label: string; at: number }> = ({ big, label, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 200 } });
  return (
    <div style={{ flex: 1, opacity: s, transform: `translateY(${(1 - s) * 40}px)` }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 220, lineHeight: 1, letterSpacing: -10, color: color.paper }}>{big}</div>
      <div style={{ marginTop: 22, fontFamily: mono, fontSize: 32, color: color.sage }}>{label}</div>
    </div>
  );
};

const Figures: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pill = spring({ frame: frame - 95, fps, config: { damping: 12, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ background: color.forest, padding: "0 180px", justifyContent: "center" }}>
      <div style={{ fontFamily: mono, fontSize: 30, letterSpacing: 4, color: color.sage, opacity: interpolate(frame, [0, 15], [0, 1], clamp) }}>CADA OPERACIÓN EN STELLAR</div>
      <div style={{ display: "flex", gap: 120, marginTop: 50 }}>
        <Figure big="≈ 5 s" label="para confirmarse" at={10} />
        <Figure big="< 1 ¢" label="de comisión · la pone Alpha Pass" at={40} />
      </div>
      <div style={{ marginTop: 80, display: "flex", alignItems: "center", gap: 24, transform: `scale(${pill})`, transformOrigin: "left center" }}>
        <span style={{ fontFamily: sans, fontWeight: 600, fontSize: 40, color: color.sage }}>La cooperativa paga</span>
        <span style={{ padding: "12px 30px", borderRadius: 999, background: color.green600, fontFamily: sans, fontWeight: 800, fontSize: 56, color: color.paper }}>0 XLM</span>
      </div>
    </AbsoluteFill>
  );
};

/** Piezas de arriba abajo en pantalla; entran de abajo arriba (Pollar primero), en el orden de la voz. */
const LAYERS = [
  { name: "LotPassport", job: "la prueba del lote · nuestro contrato", tint: color.cherry600, at: 160 },
  { name: "Trustless Work", job: "el escrow que paga por hitos", tint: color.green600, at: 110 },
  { name: "USDC", job: "el pago, en dólares estables", tint: color.importer, at: 70 },
  { name: "Pollar", job: "entrar con un correo", tint: color.sage, at: 30 },
];
const FADE_AT = 240; // las piezas se vuelven invisibles y queda el pago

const Stack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const hide = interpolate(frame, [FADE_AT, FADE_AT + 25], [1, 0.12], clamp);
  const base = spring({ frame, fps, config: { damping: 200 } });
  const coop = spring({ frame: frame - FADE_AT - 10, fps, config: { damping: 14, mass: 0.7 } });
  const amount = Math.round(interpolate(frame, [FADE_AT + 20, FADE_AT + 50], [0, 150], clamp));
  return (
    <AbsoluteFill style={{ background: color.parchment, alignItems: "center", justifyContent: "flex-end", paddingBottom: 110 }}>
      {/* La cooperativa, arriba de todo, aparece cuando lo demás se vuelve invisible */}
      <div style={{ position: "absolute", top: 90, display: "flex", alignItems: "center", gap: 34, padding: "26px 40px", borderRadius: 26, background: color.paper, borderTop: `8px solid ${color.green600}`, boxShadow: "0 30px 50px -30px rgba(0,0,0,0.5)", opacity: coop, transform: `translateY(${(1 - coop) * -30}px)` }}>
        <div>
          <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 46, color: color.green900 }}>La cooperativa</div>
          <div style={{ fontFamily: mono, fontSize: 26, color: color.inkMuted, marginTop: 4 }}>solo ve su pago</div>
        </div>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 96, letterSpacing: -3, color: color.green800 }}>+{amount} <span style={{ fontSize: 40 }}>USDC</span></div>
      </div>

      <div style={{ width: 1100, display: "flex", flexDirection: "column", gap: 16, opacity: hide }}>
        {LAYERS.map((l) => {
          const s = spring({ frame: frame - l.at, fps, config: { damping: 15, mass: 0.7 } });
          return (
            <div key={l.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "24px 36px", borderRadius: 18, background: color.paper, borderLeft: `12px solid ${l.tint}`, boxShadow: "0 18px 30px -24px rgba(0,0,0,0.5)", opacity: s, transform: `translateY(${(1 - s) * -120}px)` }}>
              <span style={{ fontFamily: sans, fontWeight: 800, fontSize: 48, letterSpacing: -1, color: color.green900 }}>{l.name}</span>
              <span style={{ fontFamily: mono, fontSize: 28, color: color.inkMuted }}>{l.job}</span>
            </div>
          );
        })}
        <div style={{ marginTop: 6, padding: "30px 36px", borderRadius: 18, background: color.forest, display: "flex", justifyContent: "space-between", alignItems: "center", opacity: base, transform: `translateY(${(1 - base) * 40}px)` }}>
          <span style={{ fontFamily: sans, fontWeight: 800, fontSize: 56, letterSpacing: -1, color: color.paper }}>Stellar</span>
          <span style={{ fontFamily: mono, fontSize: 28, color: color.sage }}>la red debajo de todo</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const T = linearTiming({ durationInFrames: 15 });
/** ≈ 20 s a 30 fps. */
export const S05_DURATION = 120 + 165 + 345 - 15 * 2;

export const S05Stellar: React.FC<S05Props> = (props) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={120}><Camera {...props} /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={165}><Figures /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={345}><Stack /></TransitionSeries.Sequence>
  </TransitionSeries>
);
