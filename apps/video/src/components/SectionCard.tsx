// Tarjeta de apertura de cada sección: etiqueta, título que entra palabra por palabra y una línea que se dibuja.
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";

export type SectionCardProps = { eyebrow: string; title: string; tone?: "dark" | "light" };

export const SectionCard: React.FC<SectionCardProps> = ({ eyebrow, title, tone = "dark" }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const dark = tone === "dark";
  const words = title.split(" ");
  const line = interpolate(frame, [6, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const out = interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: dark ? color.forest : color.parchment, justifyContent: "center", padding: "0 180px", opacity: out }}>
      <div style={{ fontFamily: mono, fontSize: 30, letterSpacing: 4, textTransform: "uppercase", color: dark ? color.sage : color.green800, opacity: interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp" }) }}>
        {eyebrow}
      </div>
      <div style={{ height: 4, width: 220 * line, background: color.cherry600, borderRadius: 2, margin: "28px 0 40px" }} />
      <h1 style={{ margin: 0, fontFamily: sans, fontWeight: 800, fontSize: 112, lineHeight: 1.02, letterSpacing: -4, color: dark ? color.paper : color.green900, maxWidth: 1400 }}>
        {words.map((word, i) => {
          const s = spring({ frame: frame - 10 - i * 3, fps, config: { damping: 200 } });
          return (
            <span key={i} style={{ display: "inline-block", marginRight: 28, opacity: s, transform: `translateY(${(1 - s) * 40}px)` }}>{word}</span>
          );
        })}
      </h1>
    </AbsoluteFill>
  );
};
