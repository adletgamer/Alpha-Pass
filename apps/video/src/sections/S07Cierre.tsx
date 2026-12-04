// Sección 7 · Cierre: volver al lote (GUION.md).
// A: cámara · B: el mapa de la apertura, ahora con pruebas (Chontalí fuera, 60 sacos)
// · C: la ruta de la apertura, con el pago en cada etapa · D: tarjeta final con el enlace.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";
import { contour, PARCELS } from "./S01Apertura";

export type S07Props = { camera?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Camera: React.FC<S07Props> = ({ camera }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · "Volvamos a Jaén."</AbsoluteFill>}
  </AbsoluteFill>
);

const CHECK_AT = 40; // cada parcela recibe su prueba, una tras otra
const OUT = "Chontalí";

/** El mapa de la apertura, ya dibujado: ahora cada parcela tiene su prueba. */
const MapWithProof: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sacks = Math.round(interpolate(frame, [150, 185], [70, 60], clamp));
  return (
    <AbsoluteFill style={{ background: color.forest }}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={contour(1000, 520, 70 + i * 62, i * 0.9)} fill="none" stroke={color.green600} strokeOpacity={0.55 - i * 0.04} strokeWidth={2} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 140, top: 130, fontFamily: mono, fontSize: 30, letterSpacing: 4, color: color.sage }}>JAÉN · CAJAMARCA · PERÚ</div>
      {PARCELS.map((p, i) => {
        const at = CHECK_AT + i * 20;
        const s = spring({ frame: frame - at, fps, config: { damping: 12, mass: 0.6 } });
        const out = p.town === OUT;
        const label = i === 0 || PARCELS[i - 1].town !== p.town;
        return (
          <div key={i} style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%, -50%)" }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: out && frame >= at ? "transparent" : color.sage, border: `3px solid ${out && frame >= at ? color.cherry600 : color.paper}`, opacity: out ? 1 - s * 0.4 : 1 }} />
            <div style={{ position: "absolute", left: -8, top: -8, width: 50, height: 50, borderRadius: 25, display: "grid", placeItems: "center", background: out ? color.cherry600 : color.green600, color: color.paper, fontFamily: sans, fontWeight: 800, fontSize: 28, transform: `translate(18px, -26px) scale(${s})` }}>{out ? "✕" : "✓"}</div>
            {label && <div style={{ position: "absolute", left: 60, top: -4, whiteSpace: "nowrap", fontFamily: sans, fontWeight: 700, fontSize: 34, color: out ? "#F0A59B" : color.paper }}>{p.town}{out && frame >= at ? " · fuera" : ""}</div>}
          </div>
        );
      })}
      <div style={{ position: "absolute", right: 150, bottom: 140, textAlign: "right" }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 150, lineHeight: 1, letterSpacing: -6, color: color.paper }}>{sacks}</div>
        <div style={{ fontFamily: mono, fontSize: 30, color: color.sage }}>sacos de café · 4 parcelas con prueba</div>
      </div>
    </AbsoluteFill>
  );
};

const STAGES = ["Acopio", "Embarque", "Llegada"];

/** La ruta de la apertura: ahora cada etapa se pone en verde y el pago llega en cada una. */
const RouteResolved: React.FC = () => {
  const frame = useCurrentFrame();
  const flip = interpolate(frame, [110, 130], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: color.forest }}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <path d="M300 520 Q960 880 1620 300" fill="none" stroke={color.paper} strokeWidth={4} />
        <circle cx={300} cy={520} r={12} fill={color.sage} />
        <circle cx={1620} cy={300} r={12} fill={color.sage} />
      </svg>
      <div style={{ position: "absolute", left: 230, top: 560, fontFamily: sans, fontWeight: 700, fontSize: 34, color: color.paper }}>Jaén</div>
      <div style={{ position: "absolute", left: 1560, top: 220, fontFamily: sans, fontWeight: 700, fontSize: 34, color: color.paper }}>Hamburgo</div>

      <div style={{ position: "absolute", left: 220, right: 220, bottom: 120, display: "flex", alignItems: "center", gap: 18 }}>
        {STAGES.map((s, i) => {
          const on = interpolate(frame, [20 + i * 28, 34 + i * 28], [0, 1], clamp);
          return (
            <div key={s} style={{ flex: 1, padding: "18px 22px", borderRadius: 14, background: on > 0.5 ? color.green600 : "rgba(201,222,208,0.1)", border: `2px solid ${on > 0.5 ? color.green600 : "rgba(201,222,208,0.25)"}`, fontFamily: sans, fontWeight: 700, fontSize: 30, color: on > 0.5 ? color.paper : color.sage }}>
              {on > 0.5 ? "✓ " : ""}{s}
              <div style={{ fontFamily: mono, fontWeight: 400, fontSize: 22, opacity: on * 0.85 }}>probada · cobrada</div>
            </div>
          );
        })}
        <div style={{ width: 180, borderTop: `3px dotted ${color.sage}`, opacity: 0.6 }} />
        <div style={{ position: "relative", width: 300, height: 92 }}>
          <div style={{ position: "absolute", inset: 0, padding: "18px 28px", borderRadius: 14, background: color.cherry600, fontFamily: sans, fontWeight: 800, fontSize: 32, color: color.paper, opacity: 1 - flip }}>
            Pago<div style={{ fontFamily: mono, fontWeight: 400, fontSize: 22, opacity: 0.85 }}>semanas después</div>
          </div>
          <div style={{ position: "absolute", inset: 0, padding: "18px 28px", borderRadius: 14, background: color.paper, fontFamily: sans, fontWeight: 800, fontSize: 32, color: color.green800, opacity: flip, transform: `translateY(${(1 - flip) * 16}px)` }}>
            Pago<div style={{ fontFamily: mono, fontWeight: 400, fontSize: 22, color: color.green600 }}>en cada etapa</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  const link = spring({ frame: frame - 45, fps, config: { damping: 14, mass: 0.6 } });
  return (
    <AbsoluteFill style={{ background: color.parchment, justifyContent: "center", alignItems: "center", gap: 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: s, transform: `translateY(${(1 - s) * 30}px)` }}>
        <Img src={staticFile("brand/alpha-pass-symbol.svg")} style={{ width: 130, height: 130 }} />
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 120, letterSpacing: -5, color: color.green900 }}>Alpha Pass</div>
      </div>
      <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 44, color: color.inkMuted, opacity: interpolate(frame, [20, 40], [0, 1], clamp) }}>
        Pruebas por cada lote. Pagos por cada etapa.
      </div>
      <div style={{ marginTop: 40, padding: "18px 36px", borderRadius: 999, background: color.green900, fontFamily: mono, fontSize: 38, color: color.paper, transform: `scale(${link})` }}>
        alpha-pass-nine.vercel.app/demo
      </div>
      <div style={{ fontFamily: mono, fontSize: 26, letterSpacing: 3, color: color.green800, opacity: interpolate(frame, [70, 90], [0, 1], clamp) }}>HECHO EN STELLAR</div>
    </AbsoluteFill>
  );
};

const T = linearTiming({ durationInFrames: 15 });
/** ≈ 23 s a 30 fps. */
export const S07_DURATION = 120 + 240 + 180 + 210 - 15 * 3;

export const S07Cierre: React.FC<S07Props> = (props) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={120}><Camera {...props} /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={240}><MapWithProof /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={180}><RouteResolved /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={210}><EndCard /></TransitionSeries.Sequence>
  </TransitionSeries>
);
