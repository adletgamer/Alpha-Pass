// Sección 4 · La demo: un lote de principio a fin (GUION.md).
// Siete tramos sobre una sola toma de pantalla (recordings/04-demo-pantalla.mp4), con capas encima.
// Mientras no exista la grabación, cada tramo muestra un marcador con lo que debe verse.
// Al tener la toma: copiarla a public/recordings/, pasar `screen` y fijar `from` de cada tramo
// con los tiempos reales (en cuadros, 30 fps).
import { AbsoluteFill, interpolate, OffthreadVideo, Sequence, Series, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ScreenStage } from "../components/ScreenStage";
import { Spotlight } from "../components/Spotlight";
import { color, mono, sans } from "../theme";

export type S04Props = { screen?: string; camera?: string };

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Etiqueta grande que entra con rebote: "0 XLM", "+45 USDC"… */
const Badge: React.FC<{ text: string; sub?: string; tone?: "green" | "red"; x: number; y: number }> = ({ text, sub, tone = "green", x, y }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 12, mass: 0.6 } });
  const bg = tone === "green" ? color.green800 : color.cherry600;
  return (
    <div style={{ position: "absolute", left: x, top: y, padding: "20px 30px", borderRadius: 20, background: bg, boxShadow: "0 24px 40px -20px rgba(0,0,0,0.6)", transform: `scale(${s})`, transformOrigin: "left top" }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 64, letterSpacing: -2, color: color.paper, lineHeight: 1 }}>{text}</div>
      {sub && <div style={{ fontFamily: mono, fontSize: 24, color: "rgba(251,248,242,0.8)", marginTop: 8 }}>{sub}</div>}
    </div>
  );
};

/** El momento clave: sello rojo sobre la pantalla congelada. */
const Rejected: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 10, mass: 0.8 } });
  const shake = frame < 20 ? Math.sin(frame * 1.6) * (20 - frame) * 0.6 : 0;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ padding: "26px 56px", border: `10px solid ${color.cherry600}`, borderRadius: 28, background: "rgba(248,227,224,0.94)", transform: `rotate(-6deg) scale(${0.6 + s * 0.4}) translateX(${shake}px)`, opacity: Math.min(1, s * 1.4) }}>
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 130, letterSpacing: -4, color: color.cherry700, lineHeight: 1 }}>Rechazado</div>
        <div style={{ fontFamily: mono, fontSize: 34, color: color.cherry700, marginTop: 12, textAlign: "center" }}>409 · sin atestación, no se libera</div>
      </div>
    </AbsoluteFill>
  );
};

/** Contador de lo cobrado por la cooperativa en los tres hitos. */
const Paid: React.FC = () => {
  const frame = useCurrentFrame();
  const steps = [{ at: 0, v: 45, m: "Acopio" }, { at: 90, v: 120, m: "Embarque" }, { at: 180, v: 150, m: "Llegada" }];
  const current = [...steps].reverse().find((s) => frame >= s.at) ?? steps[0];
  const prev = steps[steps.indexOf(current) - 1]?.v ?? 0;
  const value = Math.round(interpolate(frame, [current.at, current.at + 20], [prev, current.v], clamp));
  return (
    <div style={{ position: "absolute", left: 180, top: 150, padding: "26px 34px", borderRadius: 22, background: color.green800, boxShadow: "0 24px 40px -20px rgba(0,0,0,0.6)" }}>
      <div style={{ fontFamily: mono, fontSize: 24, color: color.sage }}>COBRADO POR LA COOPERATIVA</div>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 96, letterSpacing: -3, color: color.paper, lineHeight: 1.05 }}>{value} <span style={{ fontSize: 40 }}>USDC</span></div>
      <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
        {steps.map((s) => (
          <span key={s.m} style={{ padding: "6px 14px", borderRadius: 999, fontFamily: sans, fontWeight: 700, fontSize: 24, background: frame >= s.at ? color.sage : "rgba(201,222,208,0.2)", color: frame >= s.at ? color.green900 : color.sage }}>✓ {s.m}</span>
        ))}
      </div>
    </div>
  );
};

/** Los cuatro chequeos de /verificar, uno a uno. */
const Checks: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = ["Emisor: Alpha Pass (did:web)", "Firma válida: nadie la alteró", "Vigente", "Anclada en Stellar (LotPassport)"];
  return (
    <div style={{ position: "absolute", right: 160, top: 170, width: 760, padding: "30px 36px", borderRadius: 24, background: color.paper, boxShadow: "0 30px 50px -24px rgba(0,0,0,0.6)", display: "grid", gap: 18 }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 40, color: color.green900 }}>Credencial válida</div>
      {items.map((t, i) => {
        const s = spring({ frame: frame - 20 - i * 18, fps, config: { damping: 200 } });
        return (
          <div key={t} style={{ display: "flex", alignItems: "center", gap: 18, opacity: s, transform: `translateX(${(1 - s) * 30}px)` }}>
            <span style={{ width: 46, height: 46, borderRadius: 23, display: "grid", placeItems: "center", background: color.green100, color: color.green800, fontFamily: sans, fontWeight: 800, fontSize: 28 }}>✓</span>
            <span style={{ fontFamily: sans, fontSize: 32, color: color.ink }}>{t}</span>
          </div>
        );
      })}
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

/**
 * Tramos de la sección. `from` = cuadro de la grabación donde empieza (se fija al tener la toma),
 * `speed` acelera las esperas de la red.
 */
const BEATS = {
  login: { frames: 300, from: 0, speed: 1.5 },
  whisp: { frames: 360, from: 0, speed: 1.5 },
  anchor: { frames: 240, from: 0, speed: 1.5 },
  escrow: { frames: 180, from: 0, speed: 2 },
  gate: { frames: 300, from: 0, speed: 1 },
  camera: { frames: 60 },
  release: { frames: 300, from: 0, speed: 4 },
  verify: { frames: 360, from: 0, speed: 1 },
};
export const S04_DURATION = Object.values(BEATS).reduce((sum, b) => sum + b.frames, 0);

export const S04Demo: React.FC<S04Props> = ({ screen, camera }) => {
  const stage = (b: { from: number; speed: number }, placeholder: string, extra: Partial<React.ComponentProps<typeof ScreenStage>> = {}) => (
    <ScreenStage screen={screen} camera={camera} screenFrom={b.from} speed={b.speed} placeholder={placeholder} {...extra} />
  );
  return (
    <Series>
      <Series.Sequence durationInFrames={BEATS.login.frames}>
        {stage(BEATS.login, "Cooperativa → Entrar con correo → Preparar mi wallet")}
        <Sequence from={150}><Badge text="0 XLM" sub="comisiones pagadas por Alpha Pass" x={1290} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.whisp.frames}>
        {stage(BEATS.whisp, "Continuar: evaluar las 5 parcelas con Whisp", { zoom: { x: 30, y: 55, scale: 1.3, fromFrame: 60, toFrame: 340 } })}
        <Sequence from={150} durationInFrames={190}><Spotlight x={300} y={560} w={600} h={150} label="Chontalí · alerta: queda fuera" /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.anchor.frames}>
        {stage(BEATS.anchor, "Firmar: anclar la raíz del pasaporte (Pollar)")}
        <Sequence from={120}><Badge text="Pasaporte anclado" sub="en Stellar · una sola firma" x={1180} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.escrow.frames}>
        {stage(BEATS.escrow, "El importador deposita en el escrow")}
        <Sequence from={40}><Badge text="150 USDC" sub="en escrow · Trustless Work" x={1290} y={150} /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.gate.frames}>
        {stage(BEATS.gate, "Imagen congelada: “Intentar liberar el acopio sin prueba” ✕", { dim: 0.35 })}
        <Sequence from={90}><Rejected /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.camera.frames}>
        <CameraCut camera={camera} />
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.release.frames}>
        {stage(BEATS.release, "El verificador firma y se liberan los tres hitos (acelerado)")}
        <Sequence from={30}><Paid /></Sequence>
      </Series.Sequence>
      <Series.Sequence durationInFrames={BEATS.verify.frames}>
        {stage(BEATS.verify, "/verificar · la credencial del lote", { url: "alpha-pass-nine.vercel.app/verificar" })}
        <Sequence from={60}><Checks /></Sequence>
      </Series.Sequence>
    </Series>
  );
};
