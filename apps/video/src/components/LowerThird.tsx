// Rótulo de quien habla, sobre la cámara. Entra y sale con una máscara horizontal.
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";

export type LowerThirdProps = { name: string; role: string };

export const LowerThird: React.FC<LowerThirdProps> = ({ name, role }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const exit = interpolate(frame, [durationInFrames - 15, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const reveal = Math.min(enter, exit);

  return (
    <div style={{ position: "absolute", left: 96, bottom: 110, display: "flex", alignItems: "stretch", gap: 18, clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)` }}>
      <div style={{ width: 6, borderRadius: 3, background: color.cherry600 }} />
      <div style={{ padding: "18px 28px", borderRadius: 14, background: "rgba(13, 37, 27, 0.86)", backdropFilter: "blur(8px)" }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 44, color: color.paper, letterSpacing: -1 }}>{name}</div>
        <div style={{ fontFamily: mono, fontSize: 24, color: color.sage, marginTop: 4 }}>{role}</div>
      </div>
    </div>
  );
};
