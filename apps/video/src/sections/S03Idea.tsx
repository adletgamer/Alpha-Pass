// Sección 3 · La idea: el dinero solo se mueve con prueba (GUION.md).
// A: cámara · B: tarjeta con la frase central · C: el mecanismo (escrow, sellos del verificador, tramos a la cooperativa).
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { SectionCard } from "../components/SectionCard";
import { color, mono, sans } from "../theme";

export type S03Props = { camera?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Camera: React.FC<S03Props> = ({ camera }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · "Por eso creamos Alpha Pass."</AbsoluteFill>}
  </AbsoluteFill>
);

/** Tramos del pago y el cuadro en que el verificador sella cada etapa. */
const TRANCHES = [
  { stage: "Acopio", share: 30, at: 120 },
  { stage: "Embarque", share: 50, at: 210 },
  { stage: "Llegada", share: 20, at: 300 },
];
const FLOW = 36; // cuadros que tarda un tramo en viajar del escrow a la cooperativa

const Card: React.FC<{ who: string; job: string; tint: string; children?: React.ReactNode; at: number }> = ({ who, job, tint, children, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { damping: 200 } });
  return (
    <div style={{ width: 440, padding: "30px 34px", borderRadius: 24, background: color.paper, borderTop: `8px solid ${tint}`, boxShadow: "0 24px 40px -28px rgba(0,0,0,0.55)", opacity: s, transform: `translateY(${(1 - s) * 30}px)` }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 46, letterSpacing: -1, color: color.green900 }}>{who}</div>
      <div style={{ fontFamily: sans, fontSize: 28, color: color.inkMuted, marginTop: 6 }}>{job}</div>
      {children}
    </div>
  );
};

const Mechanism: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const deposit = interpolate(frame, [30, 75], [0, 1], clamp);
  // Avance de cada tramo hacia la cooperativa (0 → 1).
  const moved = TRANCHES.map((t) => interpolate(frame, [t.at + 10, t.at + 10 + FLOW], [0, 1], clamp));
  const paid = TRANCHES.reduce((sum, t, i) => sum + t.share * moved[i], 0);

  return (
    <AbsoluteFill style={{ background: color.parchment }}>
      {/* Fila de actores: importador → escrow → cooperativa */}
      <div style={{ position: "absolute", left: 120, right: 120, top: 120, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <Card who="Importador" job="Deposita el pago" tint={color.importer} at={0} />
        <Card who="Escrow" job="El pago queda guardado" tint={color.green800} at={20}>
          <div style={{ display: "flex", gap: 8, marginTop: 24 }}>
            {TRANCHES.map((t, i) => (
              <div key={t.stage} style={{ flex: t.share, height: 30, borderRadius: 8, background: color.green600, opacity: deposit * (1 - moved[i] * 0.85), transform: `scaleY(${deposit})` }} />
            ))}
          </div>
        </Card>
        <Card who="Cooperativa" job="Cobra por etapas" tint={color.green600} at={40}>
          <div style={{ marginTop: 24, height: 30, borderRadius: 8, background: "#E7DFCF", overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${paid}%`, background: color.green600 }} />
          </div>
          <div style={{ fontFamily: mono, fontSize: 40, color: color.green900, marginTop: 14 }}>{Math.round(paid)} %</div>
        </Card>
      </div>

      {/* Flechas y tramos en viaje */}
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <path d="M570 230 L720 230" stroke={color.importer} strokeWidth={4} strokeDasharray="10 8" opacity={deposit} />
        <path d="M1180 230 L1350 230" stroke={color.green600} strokeWidth={4} strokeDasharray="10 8" opacity={0.6} />
      </svg>
      {TRANCHES.map((t, i) => {
        const m = moved[i];
        if (m <= 0 || m >= 1) return null;
        return (
          <div key={t.stage} style={{ position: "absolute", top: 205, left: 1180 + m * 170 - 40, padding: "6px 14px", borderRadius: 999, background: color.green600, fontFamily: mono, fontSize: 26, color: "#fff" }}>{t.share} %</div>
        );
      })}

      {/* La regla que une el sello con el pago */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 500, display: "flex", justifyContent: "center", opacity: interpolate(frame, [95, 115], [0, 1], clamp) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "16px 30px", borderRadius: 999, background: color.green900, fontFamily: sans, fontWeight: 700, fontSize: 36, color: color.paper }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, background: color.cherry600 }} />
          Sin firma, el tramo no se mueve.
        </div>
      </div>

      {/* Verificador: un sello por etapa */}
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 120 }}>
        <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 4, color: color.cherry700, opacity: interpolate(frame, [80, 95], [0, 1], clamp) }}>VERIFICADOR · FIRMA CADA ETAPA</div>
        <div style={{ display: "flex", gap: 24, marginTop: 20 }}>
          {TRANCHES.map((t) => {
            const appear = interpolate(frame, [85, 100], [0, 1], clamp);
            const st = spring({ frame: frame - t.at, fps, config: { damping: 12, mass: 0.6 } });
            const signed = frame >= t.at;
            return (
              <div key={t.stage} style={{ position: "relative", flex: 1, padding: "28px 32px", borderRadius: 20, background: signed ? color.green100 : color.paper, border: `2px solid ${signed ? color.green600 : color.line}`, opacity: appear }}>
                <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 42, color: color.green900 }}>{t.stage}</div>
                <div style={{ fontFamily: mono, fontSize: 26, color: color.inkMuted, marginTop: 4 }}>libera el {t.share} %</div>
                {signed && (
                  <div style={{ position: "absolute", right: 26, top: 24, padding: "8px 16px", border: `4px solid ${color.green600}`, borderRadius: 12, fontFamily: sans, fontWeight: 800, fontSize: 28, color: color.green800, transform: `rotate(-8deg) scale(${1 + (1 - st) * 0.8})`, opacity: st }}>✓ Firmado</div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const T = linearTiming({ durationInFrames: 15 });
/** ≈ 21 s a 30 fps. */
export const S03_DURATION = 120 + 120 + 420 - 15 * 2;

export const S03Idea: React.FC<S03Props> = (props) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={120}><Camera {...props} /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={120}><SectionCard eyebrow="La idea" title="El dinero solo se mueve con prueba." /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={420}><Mechanism /></TransitionSeries.Sequence>
  </TransitionSeries>
);
