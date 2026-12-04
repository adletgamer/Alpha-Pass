// Sección 4 · La demo: un lote de principio a fin (GUION.md).
// Montada con las capturas de la toma real del 4 dic. 2026 (lote 2026-JAE-014-D3KPZDQ, Stellar Testnet),
// grabada con Claude in Chrome. Las capturas viven en public/recordings/s04/ (fuera de Git):
//   d01…d36 = alpha-pass-demo-1.gif · x01…x12 = alpha-pass-demo-2-stellar.gif
// Para regenerarlas: ffmpeg -i recordings/<toma>.gif -fps_mode passthrough public/recordings/s04/d%02d.png
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, Series, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ScreenStage, type Still } from "../components/ScreenStage";
import { Spotlight } from "../components/Spotlight";
import { color, mono, sans } from "../theme";

export type S04Props = { camera?: string; bubble?: boolean };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const d = (n: number) => `recordings/s04/d${String(n).padStart(2, "0")}.png`;
const x = (n: number) => `recordings/s04/x${String(n).padStart(2, "0")}.png`;

/** Etiqueta grande que entra con rebote: "0 XLM", "150 USDC"… */
const Badge: React.FC<{ text: string; sub?: string; tone?: "green" | "red"; x: number; y: number }> = ({ text, sub, tone = "green", x: left, y: top }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12, mass: 0.6 } });
  const bg = tone === "green" ? color.green800 : color.cherry600;
  return (
    <div style={{ position: "absolute", left, top, padding: "20px 30px", borderRadius: 20, background: bg, boxShadow: "0 24px 40px -20px rgba(0,0,0,0.6)", transform: `scale(${s})`, transformOrigin: "left top" }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 64, letterSpacing: -2, color: color.paper, lineHeight: 1 }}>{text}</div>
      {sub && <div style={{ fontFamily: mono, fontSize: 24, color: "rgba(251,248,242,0.8)", marginTop: 8 }}>{sub}</div>}
    </div>
  );
};

/** El momento clave: la pantalla se oscurece y cae el sello rojo. */
const Rejected: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 10, mass: 0.8 } });
  const shake = frame < 20 ? Math.sin(frame * 1.6) * (20 - frame) * 0.6 : 0;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", background: `rgba(13,37,27,${interpolate(frame, [0, 10], [0, 0.45], clamp)})` }}>
      <div style={{ padding: "26px 56px", border: `10px solid ${color.cherry600}`, borderRadius: 28, background: "rgba(248,227,224,0.96)", transform: `rotate(-6deg) scale(${0.6 + s * 0.4}) translateX(${shake}px)`, opacity: Math.min(1, s * 1.4) }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 130, letterSpacing: -4, color: color.cherry700, lineHeight: 1 }}>Rechazado</div>
        <div style={{ fontFamily: mono, fontSize: 34, color: color.cherry700, marginTop: 12, textAlign: "center" }}>409 · sin atestación, no se libera</div>
      </div>
    </AbsoluteFill>
  );
};

/** Cuadros del tramo de cobro en que cada hito se libera (coinciden con las capturas). */
const PAID = [{ at: 30, v: 45, m: "Acopio" }, { at: 120, v: 120, m: "Embarque" }, { at: 210, v: 150, m: "Llegada" }];

/** Contador de lo cobrado por la cooperativa en los tres hitos. */
const Paid: React.FC = () => {
  const frame = useCurrentFrame();
  const current = [...PAID].reverse().find((s) => frame >= s.at);
  const prev = current ? PAID[PAID.indexOf(current) - 1]?.v ?? 0 : 0;
  const value = current ? Math.round(interpolate(frame, [current.at, current.at + 20], [prev, current.v], clamp)) : 0;
  return (
    <div style={{ position: "absolute", left: 1180, top: 150, padding: "26px 34px", borderRadius: 22, background: color.green800, boxShadow: "0 24px 40px -20px rgba(0,0,0,0.6)" }}>
      <div style={{ fontFamily: mono, fontSize: 24, color: color.sage }}>LIBERADO A LA COOPERATIVA</div>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 96, letterSpacing: -3, color: color.paper, lineHeight: 1.05 }}>{value} <span style={{ fontSize: 40 }}>USDC</span></div>
      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        {PAID.map((s) => (
          <span key={s.m} style={{ padding: "6px 14px", borderRadius: 999, fontFamily: sans, fontWeight: 700, fontSize: 24, background: frame >= s.at ? color.sage : "rgba(201,222,208,0.2)", color: frame >= s.at ? color.green900 : color.sage }}>✓ {s.m}</span>
        ))}
      </div>
    </div>
  );
};

const CameraCut: React.FC<{ camera?: string }> = ({ camera }) => (
  <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
    {camera
      ? <OffthreadVideo src={staticFile(camera)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      : <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", fontFamily: mono, fontSize: 32, color: color.sage }}>Cámara · "Rechazado."</AbsoluteFill>}
  </AbsoluteFill>
);

const EXPERT = "stellar.expert/explorer/testnet";

/** Tramos de la sección: duración y capturas de cada uno (`at` en cuadros del tramo). */
const BEATS: Record<string, { frames: number; stills?: Still[] }> = {
  login: { frames: 300, stills: [{ src: d(1), at: 0 }, { src: d(3), at: 60 }, { src: d(5), at: 120 }, { src: d(10), at: 170 }, { src: d(12), at: 230 }] },
  whisp: { frames: 360, stills: [{ src: d(14), at: 0 }, { src: d(15), at: 70 }] },
  anchor: { frames: 240, stills: [{ src: d(17), at: 0 }, { src: d(19), at: 50 }, { src: d(21), at: 130 }] },
  escrow: { frames: 180, stills: [{ src: d(22), at: 0 }] },
  gate: { frames: 300, stills: [{ src: d(35), at: 0 }] },
  camera: { frames: 60 },
  release: { frames: 300, stills: [{ src: d(24), at: 0 }, { src: d(25), at: 30 }, { src: d(27), at: 120 }, { src: d(28), at: 210 }, { src: d(31), at: 255 }] },
  verify: {
    frames: 420,
    stills: [
      { src: x(2), at: 0, url: "alpha-pass-nine.vercel.app/lote/2026-JAE-014-D3KPZDQ" },
      { src: x(3), at: 75 },
      { src: x(5), at: 160, url: `${EXPERT}/tx/e042af41…` },
      { src: x(10), at: 270, url: `${EXPERT}/contract/CCFYFVS6…` },
      { src: x(12), at: 330 },
    ],
  },
};
export const S04_DURATION = Object.values(BEATS).reduce((sum, b) => sum + b.frames, 0);

export const S04Demo: React.FC<S04Props> = ({ camera, bubble = true }) => {
  const stage = (key: keyof typeof BEATS, extra: Partial<React.ComponentProps<typeof ScreenStage>> = {}) => (
    <ScreenStage stills={BEATS[key].stills} camera={camera} bubble={bubble} {...extra} />
  );
  return (
    <Series>
      <Series.Sequence durationInFrames={BEATS.login.frames}>
        {stage("login")}
        <Sequence from={235}><Badge text="0 XLM" sub="comisiones pagadas por Alpha Pass" x={1180} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.whisp.frames}>
        {stage("whisp")}
        <Sequence from={90} durationInFrames={150}><Spotlight x={300} y={640} w={240} h={200} label="4 de 5 parcelas aptas · 1 con alerta" side="top" /></Sequence>
        <Sequence from={245}><Badge text="58 sacos" sub="Whisp (Open Foris) · una parcela fuera" x={1180} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.anchor.frames}>
        {stage("anchor")}
        <Sequence from={140}><Badge text="Pasaporte anclado" sub="en Stellar · una sola firma" x={1100} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.escrow.frames}>
        {stage("escrow")}
        <Sequence from={40}><Badge text="150 USDC" sub="en escrow · Trustless Work" x={1180} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.gate.frames}>
        {stage("gate")}
        <Sequence from={20} durationInFrames={90}><Spotlight x={300} y={480} w={760} h={110} label="El pago intenta salir sin prueba de acopio" side="bottom" /></Sequence>
        <Sequence from={120}><Rejected /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.camera.frames}>
        <CameraCut camera={camera} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.release.frames}>
        {stage("release")}
        <Paid />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.verify.frames}>
        {stage("verify", { zoom: { x: 5, y: 75, scale: 1.3, fromFrame: 175, toFrame: 265 } })}
        <Sequence from={300}><Badge text="Público en Stellar" sub="cada firma y cada pago, verificables" x={1100} y={150} /></Sequence>
      </Series.Sequence>
    </Series>
  );
};
