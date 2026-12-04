// Una toma con subtítulos: la cámara (o un fondo de marca) y los captions que generó Whisper.
// Props: el nombre de la toma, igual al archivo de public/captions/<take>.json.
import type { Caption } from "@remotion/captions";
import { useCallback, useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, OffthreadVideo, staticFile } from "remotion";
import { CaptionTrack } from "./components/CaptionTrack";
import { color } from "./theme";

export type CaptionedTakeProps = { take: string; camera?: string };

export const CaptionedTake: React.FC<CaptionedTakeProps> = ({ take, camera }) => {
  const [captions, setCaptions] = useState<Caption[] | null>(null);
  const [handle] = useState(() => delayRender(`captions ${take}`));
  const load = useCallback(async () => {
    const res = await fetch(staticFile(`captions/${take}.json`));
    setCaptions((await res.json()) as Caption[]);
    continueRender(handle);
  }, [take, handle]);
  useEffect(() => { void load(); }, [load]);

  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 30% 20%, ${color.green800}, ${color.forest} 65%)` }}>
      {camera && <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      {captions && <CaptionTrack captions={captions} />}
    </AbsoluteFill>
  );
};
