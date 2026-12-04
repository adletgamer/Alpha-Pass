// Señala un elemento de la pantalla: oscurece el resto, recorta un rectángulo y pone una etiqueta.
// Coordenadas en píxeles del lienzo de 1920×1080.
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { color, sans } from "../theme";

export type SpotlightProps = { x: number; y: number; w: number; h: number; label: string; side?: "top" | "bottom" };

export const Spotlight: React.FC<SpotlightProps> = ({ x, y, w, h, label, side = "bottom" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 200 } });
  const out = interpolate(frame, [durationInFrames - 10, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o = Math.min(s, out);
  const pad = 14;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <svg width="1920" height="1080" style={{ position: "absolute", inset: 0 }}>
        <defs>
          <mask id="hole">
            <rect width="1920" height="1080" fill="white" />
            <rect x={x - pad} y={y - pad} width={w + pad * 2} height={h + pad * 2} rx="16" fill="black" />
          </mask>
        </defs>
        <rect width="1920" height="1080" fill="rgba(13,37,27,0.55)" mask="url(#hole)" />
        <rect x={x - pad} y={y - pad} width={w + pad * 2} height={h + pad * 2} rx="16" fill="none" stroke={color.cherry600} strokeWidth="4" />
      </svg>
      <div style={{ position: "absolute", left: x - pad, top: side === "bottom" ? y + h + pad + 18 : y - pad - 78, padding: "12px 20px", borderRadius: 12, background: color.paper, fontFamily: sans, fontWeight: 700, fontSize: 32, color: color.green900, transform: `translateY(${(1 - s) * 16}px)`, boxShadow: "0 12px 24px -12px rgba(0,0,0,0.4)" }}>
        {label}
      </div>
    </AbsoluteFill>
  );
};
