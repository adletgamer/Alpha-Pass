// Sección 1 · Apertura: un lote, una espera (GUION.md).
// A: mapa de Jaén y sus parcelas · B: cámara con rótulo · C: la ruta y la espera del pago · D: marca.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { AbsoluteFill, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { LowerThird } from "../components/LowerThird";
import { color, mono, sans } from "../theme";

export type S01Props = { camera?: string; name: string; role: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Curvas de nivel deterministas: elipses deformadas alrededor de un centro. */
export function contour(cx: number, cy: number, r: number, seed: number) {
  const pts: string[] = [];
  for (let a = 0; a <= 64; a++) {
    const t = (a / 64) * Math.PI * 2;
    const k = 1 + 0.12 * Math.sin(3 * t + seed) + 0.07 * Math.sin(5 * t + seed * 1.7);
    pts.push(`${(cx + Math.cos(t) * r * 1.35 * k).toFixed(1)},${(cy + Math.sin(t) * r * k).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
}

export const PARCELS = [
  { x: 760, y: 470, town: "Huabal" },
  { x: 840, y: 420, town: "Huabal" },
  { x: 1010, y: 520, town: "Las Pirias" },
  { x: 1080, y: 455, town: "Las Pirias" },
  { x: 1240, y: 610, town: "Chontalí" },
];

const OriginMap: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const draw = interpolate(frame, [0, 70], [1, 0], clamp);
  const sacks = Math.round(interpolate(frame, [190, 240], [0, 70], clamp));
  return (
    <AbsoluteFill style={{ background: color.forest }}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={contour(1000, 520, 70 + i * 62, i * 0.9)} fill="none" stroke={color.green600} strokeOpacity={0.55 - i * 0.04} strokeWidth={2}
            pathLength={1} strokeDasharray={1} strokeDashoffset={draw} />
        ))}
      </svg>
      <div style={{ position: "absolute", left: 140, top: 130, fontFamily: mono, fontSize: 30, letterSpacing: 4, color: color.sage, opacity: interpolate(frame, [20, 40], [0, 1], clamp) }}>
        JAÉN · CAJAMARCA · PERÚ
      </div>
      {PARCELS.map((p, i) => {
        const s = spring({ frame: frame - 80 - i * 22, fps, config: { damping: 14, mass: 0.6 } });
        const label = i === 0 || PARCELS[i - 1].town !== p.town;
        return (
          <div key={i} style={{ position: "absolute", left: p.x, top: p.y, transform: `translate(-50%, -50%) scale(${s})` }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: color.sage, border: `3px solid ${color.paper}`, boxShadow: `0 0 0 10px rgba(201,222,208,0.15)` }} />
            {label && <div style={{ position: "absolute", left: 48, top: -4, whiteSpace: "nowrap", fontFamily: sans, fontWeight: 700, fontSize: 34, color: color.paper }}>{p.town}</div>}
          </div>
        );
      })}
      <div style={{ position: "absolute", right: 150, bottom: 140, textAlign: "right", opacity: interpolate(frame, [185, 200], [0, 1], clamp) }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 150, lineHeight: 1, letterSpacing: -6, color: color.paper }}>{sacks}</div>
        <div style={{ fontFamily: mono, fontSize: 30, color: color.sage }}>sacos de café · 5 parcelas</div>
      </div>
    </AbsoluteFill>
  );
};

const Camera: React.FC<S01Props> = ({ camera, name, role }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · plano medio</AbsoluteFill>}
    <Sequence from={20} durationInFrames={150}><LowerThird name={name} role={role} /></Sequence>
  </AbsoluteFill>
);

const STAGES = ["Acopio", "Embarque", "Llegada"];

const RouteAndWait: React.FC = () => {
  const frame = useCurrentFrame();
  const route = interpolate(frame, [10, 120], [1, 0], clamp);
  const ship = interpolate(frame, [10, 120], [0, 1], clamp);
  // Punto sobre la curva cuadrática de Jaén (300,520) a Hamburgo (1620,300), control (960,880).
  const bx = (1 - ship) ** 2 * 300 + 2 * (1 - ship) * ship * 960 + ship ** 2 * 1620;
  const by = (1 - ship) ** 2 * 520 + 2 * (1 - ship) * ship * 880 + ship ** 2 * 300;
  const pay = interpolate(frame, [140, 165], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: color.forest }}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <path d="M300 520 Q960 880 1620 300" fill="none" stroke={color.sage} strokeWidth={4} strokeDasharray="14 12" opacity={0.35} />
        <path d="M300 520 Q960 880 1620 300" fill="none" stroke={color.paper} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={route} />
        <circle cx={300} cy={520} r={12} fill={color.sage} />
        <circle cx={1620} cy={300} r={12} fill={color.sage} opacity={interpolate(frame, [100, 120], [0.3, 1], clamp)} />
        <circle cx={bx} cy={by} r={16} fill={color.paper} />
      </svg>
      <div style={{ position: "absolute", left: 230, top: 560, fontFamily: sans, fontWeight: 700, fontSize: 34, color: color.paper }}>Jaén</div>
      <div style={{ position: "absolute", left: 1560, top: 220, fontFamily: sans, fontWeight: 700, fontSize: 34, color: color.paper }}>Hamburgo</div>
      <div style={{ position: "absolute", left: 860, top: 700, fontFamily: mono, fontSize: 28, color: color.sage, opacity: interpolate(frame, [60, 80], [0, 1], clamp) }}>más de 10 000 km</div>

      <div style={{ position: "absolute", left: 220, right: 220, bottom: 120, display: "flex", alignItems: "center", gap: 18 }}>
        {STAGES.map((s, i) => (
          <div key={s} style={{ flex: 1, padding: "18px 22px", borderRadius: 14, background: "rgba(201,222,208,0.1)", border: "2px solid rgba(201,222,208,0.25)", fontFamily: sans, fontWeight: 700, fontSize: 30, color: color.sage, opacity: interpolate(frame, [40 + i * 25, 55 + i * 25], [0, 1], clamp) }}>{s}</div>
        ))}
        <div style={{ width: 180, borderTop: `3px dotted ${color.sage}`, opacity: pay * 0.6 }} />
        <div style={{ padding: "18px 28px", borderRadius: 14, background: color.cherry600, fontFamily: sans, fontWeight: 800, fontSize: 32, color: color.paper, opacity: pay, transform: `translateX(${(1 - pay) * 40}px)` }}>
          Pago
          <div style={{ fontFamily: mono, fontWeight: 400, fontSize: 22, opacity: 0.85 }}>semanas después</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const BrandReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: color.parchment, justifyContent: "center", alignItems: "center", gap: 28 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 28, opacity: s, transform: `translateY(${(1 - s) * 30}px)` }}>
        <Img src={staticFile("brand/alpha-pass-symbol.svg")} style={{ width: 130, height: 130 }} />
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 120, letterSpacing: -5, color: color.green900 }}>Alpha Pass</div>
      </div>
      <div style={{ fontFamily: sans, fontWeight: 600, fontSize: 44, color: color.inkMuted, opacity: interpolate(frame, [20, 40], [0, 1], clamp) }}>
        Pruebas por cada lote. Pagos por cada etapa.
      </div>
    </AbsoluteFill>
  );
};

const T = linearTiming({ durationInFrames: 15 });
/** 810 cuadros = 27 s a 30 fps (cada transición resta 15). */
export const S01_DURATION = 285 + 225 + 225 + 120 - 15 * 3;

export const S01Apertura: React.FC<S01Props> = (props) => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={285}><OriginMap /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={225}><Camera {...props} /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={225}><RouteAndWait /></TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={120}><BrandReveal /></TransitionSeries.Sequence>
  </TransitionSeries>
);
