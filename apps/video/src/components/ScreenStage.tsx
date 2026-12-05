// Escenario de una demostración: la grabación de pantalla dentro de un navegador limpio,
// con la cámara de quien presenta en una burbuja. Sin archivo aún, muestra un marcador
// para poder diseñar el timing antes de grabar.
import { AbsoluteFill, Img, interpolate, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { color, mono, sans } from "../theme";

/** Captura fija de la toma: entra en el cuadro `at` del tramo; `url` cambia la barra del navegador. */
export type Still = { src: string; at: number; url?: string };

export type ScreenStageProps = {
  /** En lugar de un video: capturas en secuencia, con fundido entre una y otra. */
  stills?: Still[];
  /** Ruta en public/ de la grabación de pantalla, p. ej. "recordings/demo-cooperativa.mp4". */
  screen?: string;
  /** Ruta en public/ del video de cámara. */
  camera?: string;
  url?: string;
  /** Acercamiento de cámara sobre la pantalla: centro en % y escala. */
  zoom?: { x: number; y: number; scale: number; fromFrame: number; toFrame: number };
  placeholder?: string;
  /** Cuadro de la grabación donde empieza este tramo (una sola toma, cortada por tramos). */
  screenFrom?: number;
  /** Velocidad de la grabación en este tramo: 2 = el doble de rápido (esperas de la red). */
  speed?: number;
  /** Oscurece la pantalla para que destaque lo que se pone encima. */
  dim?: number;
  /** Muestra el círculo de cámara. Falso cuando la cámara se monta aparte. */
  bubble?: boolean;
};

const Placeholder: React.FC<{ label: string }> = ({ label }) => (
  <AbsoluteFill style={{ background: `repeating-linear-gradient(135deg, ${color.paper} 0 22px, #F6F1E7 22px 44px)`, justifyContent: "center", alignItems: "center" }}>
    <div style={{ fontFamily: mono, fontSize: 28, color: color.inkMuted }}>{label}</div>
  </AbsoluteFill>
);

const FADE = 8;

/** Las capturas en secuencia: la activa entra con fundido sobre la anterior, con un acercamiento muy lento. */
const StillSequence: React.FC<{ stills: Still[] }> = ({ stills }) => {
  const frame = useCurrentFrame();
  const active = stills.reduce((idx, s, i) => (frame >= s.at ? i : idx), 0);
  const drift = interpolate(frame, [0, 600], [1, 1.03], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ transform: `scale(${drift})`, transformOrigin: "50% 0%" }}>
      {stills.map((s, i) => {
        if (i < active - 1 || i > active) return null;
        const o = i === active ? interpolate(frame, [s.at, s.at + FADE], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
        return <Img key={s.src + i} src={staticFile(s.src)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 0%", opacity: i === 0 ? 1 : o }} />;
      })}
    </AbsoluteFill>
  );
};

export const ScreenStage: React.FC<ScreenStageProps> = ({ stills, screen, camera, url: baseUrl = "alpha-pass-nine.vercel.app/demo", zoom, placeholder = "Grabación de pantalla", screenFrom = 0, speed = 1, dim = 0, bubble = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const url = stills ? ([...stills].reverse().find((s) => frame >= s.at && s.url)?.url ?? baseUrl) : baseUrl;
  const z = zoom
    ? interpolate(frame, [zoom.fromFrame, zoom.fromFrame + 18, zoom.toFrame - 18, zoom.toFrame], [1, zoom.scale, zoom.scale, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 1;

  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 20% 10%, ${color.green800}, ${color.forest} 60%)` }}>
      <div style={{ position: "absolute", left: 120, top: 80, width: 1680, height: 920, borderRadius: 22, overflow: "hidden", background: color.paper, boxShadow: "0 40px 80px -30px rgba(0,0,0,0.55)", transform: `translateY(${(1 - enter) * 60}px) scale(${0.96 + enter * 0.04})`, opacity: enter }}>
        <div style={{ height: 56, display: "flex", alignItems: "center", gap: 10, padding: "0 22px", background: "#EDE6D8", borderBottom: `1px solid ${color.line}` }}>
          {["#E26D5C", "#E8B04B", "#5FA86B"].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: 7, background: c }} />)}
          <div style={{ marginLeft: 24, padding: "8px 18px", borderRadius: 10, background: color.paper, fontFamily: mono, fontSize: 20, color: color.inkMuted }}>{url}</div>
        </div>
        <div style={{ position: "absolute", inset: "56px 0 0 0", overflow: "hidden" }}>
          <AbsoluteFill style={{ transform: `scale(${z})`, transformOrigin: zoom ? `${zoom.x}% ${zoom.y}%` : "50% 50%" }}>
            {stills ? <StillSequence stills={stills} /> : screen ? <OffthreadVideo src={staticFile(screen)} muted trimBefore={screenFrom} playbackRate={speed} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <Placeholder label={placeholder} />}
          </AbsoluteFill>
          {dim > 0 && <AbsoluteFill style={{ background: `rgba(13,37,27,${dim})` }} />}
        </div>
      </div>
      {bubble && <div style={{ position: "absolute", right: 70, bottom: 60, width: 300, height: 300, borderRadius: 150, overflow: "hidden", border: `5px solid ${color.paper}`, boxShadow: "0 20px 40px -18px rgba(0,0,0,0.6)", background: color.green800, opacity: enter }}>
        {camera
          ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: sans, fontWeight: 800, fontSize: 30, color: color.sage }}>Cámara</AbsoluteFill>}
      </div>}
    </AbsoluteFill>
  );
};
