// Subtítulos a partir de la transcripción de Whisper: una frase a la vez, la palabra que suena resaltada.
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { useMemo } from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { color, sans } from "../theme";

const Page: React.FC<{ tokens: { text: string; fromMs: number; toMs: number }[]; startMs: number }> = ({ tokens, startMs }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowMs = startMs + (frame / fps) * 1000;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 70 }}>
      <div style={{ maxWidth: 1400, padding: "14px 28px", borderRadius: 16, background: "rgba(13, 37, 27, 0.72)", fontFamily: sans, fontWeight: 700, fontSize: 46, lineHeight: 1.25, textAlign: "center", whiteSpace: "pre-wrap", color: "rgba(251, 248, 242, 0.78)" }}>
        {tokens.map((t, i) => {
          const active = nowMs >= t.fromMs && nowMs < t.toMs;
          return <span key={i} style={{ color: active ? "#FFFFFF" : undefined, textShadow: active ? `0 0 18px ${color.green600}` : undefined }}>{t.text}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

export const CaptionTrack: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const { fps } = useVideoConfig();
  const { pages } = useMemo(() => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 1400 }), [captions]);
  return (
    <AbsoluteFill>
      {pages.map((page, i) => {
        const next = pages[i + 1]?.startMs ?? page.startMs + page.durationMs;
        const from = Math.round((page.startMs / 1000) * fps);
        const duration = Math.max(1, Math.round(((next - page.startMs) / 1000) * fps));
        return (
          <Sequence key={i} from={from} durationInFrames={duration} layout="none">
            <Page tokens={page.tokens} startMs={page.startMs} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
