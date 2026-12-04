// Sección 6 · El modelo: confianza que se puede pagar (GUION.md).
// A: cámara · B: el 1 % repartido en los hitos, quién paga y el tope · C: frente a la carta de crédito · D: remate.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";

export type S06Props = { camera?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Camera: React.FC<S06Props> = ({ camera }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · "¿Y cómo gana Alpha Pass?"</AbsoluteFill>}
  </AbsoluteFill>
);

const useIn = (at: number, bouncy = false) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: bouncy ? { damping: 12, mass: 0.6 } : { damping: 200 } });
};

const MILESTONES = [
  { stage: "Acopio", fee: "0,3 %", at: 40 },
  { stage: "Embarque", fee: "0,5 %", at: 58 },
  { stage: "Llegada", fee: "0,2 %", at: 76 },
];
const NO_PROOF_AT = 225; // "si un hito no tiene prueba… no cobramos"

const Milestone: React.FC<{ stage: string; fee: string; at: number; unpaid: boolean }> = ({ stage, fee, at, unpaid }) => {
  const frame = useCurrentFrame();
  const s = useIn(at);
  const off = unpaid ? interpolate(frame, [NO_PROOF_AT, NO_PROOF_AT + 15], [0, 1], clamp) : 0;
  const tag = useIn(NO_PROOF_AT + 8, true);
  return (
    <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "26px 34px", borderRadius: 20, background: off > 0.5 ? "#7C8A80" : color.paper, borderLeft: `10px solid ${off > 0.5 ? color.line : color.green600}`, opacity: s, transform: `translateX(${(1 - s) * 60}px)` }}>
      <span style={{ fontFamily: sans, fontWeight: 800, fontSize: 46, color: color.green900, opacity: 1 - off * 0.45 }}>{stage}</span>
      <span style={{ fontFamily: mono, fontSize: 44, color: color.green800, opacity: 1 - off * 0.45, textDecoration: off > 0.5 ? "line-through" : "none" }}>{fee}</span>
      {unpaid && frame >= NO_PROOF_AT && (
        <span style={{ position: "absolute", right: -30, top: -26, padding: "8px 18px", borderRadius: 12, border: `4px solid ${color.cherry600}`, background: "#F8E3E0", fontFamily: sans, fontWeight: 800, fontSize: 28, color: color.cherry700, transform: `rotate(-6deg) scale(${tag})` }}>sin prueba · US$0</span>
      )}
    </div>
  );
};

const Tag: React.FC<{ text: string; at: number; strong?: boolean }> = ({ text, at, strong }) => {
  const s = useIn(at, true);
  return (
    <span style={{ padding: "14px 28px", borderRadius: 999, background: strong ? color.green600 : "rgba(201,222,208,0.14)", border: strong ? "none" : "2px solid rgba(201,222,208,0.35)", fontFamily: sans, fontWeight: strong ? 800 : 600, fontSize: strong ? 40 : 34, color: color.paper, transform: `scale(${s})`, opacity: Math.min(1, s * 1.5) }}>{text}</span>
  );
};

const Fee: React.FC = () => {
  const big = useIn(0);
  return (
    <AbsoluteFill style={{ background: color.forest, padding: "0 160px", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 120 }}>
        <div style={{ opacity: big, transform: `translateY(${(1 - big) * 40}px)` }}>
          <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 300, lineHeight: 1, letterSpacing: -12, color: color.paper }}>1 %</div>
          <div style={{ marginTop: 16, fontFamily: mono, fontSize: 34, color: color.sage }}>por hito liberado</div>
        </div>
        <div style={{ flex: 1, display: "grid", gap: 18 }}>
          {MILESTONES.map((m, i) => <Milestone key={m.stage} {...m} unpaid={i === MILESTONES.length - 1} />)}
        </div>
      </div>
      <div style={{ display: "flex", gap: 22, marginTop: 90, alignItems: "center" }}>
        <Tag text="Paga el importador" at={110} />
        <Tag text="Tope US$1.500 por lote" at={140} />
        <Tag text="Cooperativa · 0 %" at={180} strong />
      </div>
    </AbsoluteFill>
  );
};

/** Escala de 0 a 2 % a lo ancho de la barra. */
const SCALE = 2;
const BAR_W = 1100;
const pct = (v: number) => (v / SCALE) * BAR_W;

const Compare: React.FC = () => {
  const frame = useCurrentFrame();
  const lc = interpolate(frame, [10, 45], [0, 1], clamp);
  const ap = interpolate(frame, [60, 95], [0, 1], clamp);
  const ew = interpolate(frame, [95, 115], [0, 1], clamp);
  const row = (o: number) => ({ display: "flex", alignItems: "center", gap: 40, opacity: o });
  const name = { width: 380, fontFamily: sans, fontWeight: 800, fontSize: 44, color: color.green900 } as const;
  const note = { fontFamily: mono, fontSize: 28, marginTop: 14 } as const;
  return (
    <AbsoluteFill style={{ background: color.parchment, padding: "0 160px", justifyContent: "center", gap: 90 }}>
      <div style={{ fontFamily: mono, fontSize: 30, letterSpacing: 4, color: color.green800 }}>LO QUE PAGA HOY EL IMPORTADOR POR CONFIAR</div>
      <div style={row(Math.min(1, lc * 3))}>
        <div style={name}>Carta de crédito</div>
        <div>
          <div style={{ position: "relative", width: BAR_W, height: 56, borderRadius: 12, background: "#E7DFCF" }}>
            <div style={{ position: "absolute", left: pct(0.5), top: 0, bottom: 0, width: pct(1) * lc, borderRadius: 12, background: color.inkMuted }} />
            <span style={{ position: "absolute", left: pct(0.5) + pct(1) * lc + 20, top: 8, fontFamily: sans, fontWeight: 800, fontSize: 34, color: color.ink, opacity: lc }}>0,5–1,5 %</span>
          </div>
          <div style={{ ...note, color: color.cherry700 }}>sin ninguna prueba del lote</div>
        </div>
      </div>
      <div style={row(Math.min(1, ap * 3))}>
        <div style={name}>Alpha Pass</div>
        <div>
          <div style={{ position: "relative", width: BAR_W, height: 56, borderRadius: 12, background: "#E7DFCF" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: pct(1) * ap, borderRadius: "12px 0 0 12px", background: color.green600 }} />
            <div style={{ position: "absolute", left: pct(1), top: 0, bottom: 0, width: pct(0.3) * ew, borderRadius: "0 12px 12px 0", background: color.sage }} />
            <span style={{ position: "absolute", left: pct(1.3) + 20, top: 8, fontFamily: sans, fontWeight: 800, fontSize: 34, color: color.ink, opacity: ew }}>1 % + 0,3 % escrow</span>
          </div>
          <div style={{ ...note, color: color.green800 }}>con la prueba del lote · y solo si se libera</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const WORDS = ["pagar,", "financiar", "y asegurar."];

const Closing: React.FC = () => {
  const head = useIn(0);
  return (
    <AbsoluteFill style={{ background: color.forest, padding: "0 180px", justifyContent: "center" }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 96, letterSpacing: -3, lineHeight: 1.1, color: color.paper, opacity: head, transform: `translateY(${(1 - head) * 30}px)` }}>Lo verificable se puede</div>
      <div style={{ display: "flex", gap: 34, marginTop: 10 }}>
        {WORDS.map((w, i) => <Word key={w} text={w} at={25 + i * 18} first={i === 0} />)}
      </div>
    </AbsoluteFill>
  );
};

const Word: React.FC<{ text: string; at: number; first: boolean }> = ({ text, at, first }) => {
  const s = useIn(at);
  return <span style={{ fontFamily: sans, fontWeight: 800, fontSize: 96, letterSpacing: -3, lineHeight: 1.1, color: first ? color.sage : "rgba(201,222,208,0.55)", opacity: s, transform: `translateY(${(1 - s) * 30}px)` }}>{text}</span>;
};

const T = linearTiming({ durationInFrames: 15 });
/** ≈ 24 s a 30 fps. */
export const S06_DURATION = 120 + 300 + 210 + 150 - 15 * 3;

export const S06Modelo: React.FC<S06Props> = (props) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={120}><Camera {...props} /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={300}><Fee /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={210}><Compare /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={150}><Closing /></TransitionSeries.Sequence>
  </TransitionSeries>
);
