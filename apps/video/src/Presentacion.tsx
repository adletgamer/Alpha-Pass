// Presentación con demo: la toma de Alejandra (4 dic. 2026), cortada frase por frase y montada
// sobre las diapositivas del artifact y la demo real de la sección 4.
// La toma vive en public/recordings/presentacion/ (fuera de Git):
//   cam.mp4      → el círculo de cámara recortado de la grabación de pantalla, con su audio
//   slides/*.png → las diapositivas exportadas a 1920×1080
import { AbsoluteFill, Audio, Img, interpolate, OffthreadVideo, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { S04Demo } from "./sections/S04Demo";
import { color, FPS, mono, sans } from "./theme";

const CAM = "recordings/presentacion/cam.mp4";
const SFX = (n: string) => staticFile(`recordings/presentacion/audio/${n}.wav`);
const slide = (n: string) => `recordings/presentacion/slides/${n}.png`;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Lo que se ve mientras habla: cámara grande, una diapositiva o la demo desde un cuadro dado. */
type Visual = { kind: "cam" } | { kind: "slide"; src: string } | { kind: "demo"; from: number };
/** Un corte de la toma: desde/hasta en segundos de la grabación original. */
export type Cut = { from: number; to: number; visual: Visual; name?: boolean };

export const CUTS: Cut[] = [
  // 1 · Apertura a cámara
  { from: 1.9, to: 14.3, visual: { kind: "cam" } }, // Hoy un contenedor… para cobrar.
  { from: 14.3, to: 21.18, visual: { kind: "cam" }, name: true }, // Yo soy Alejandra Catacora…
  { from: 21.18, to: 26.3, visual: { kind: "slide", src: slide("01-cover") } }, // Nuestra regla es simple…
  // 2 · La demo (cuadros de S04)
  { from: 27.35, to: 30.14, visual: { kind: "demo", from: 0 } }, // Entonces ahora vamos a verlo…
  { from: 30.14, to: 37.22, visual: { kind: "demo", from: 60 } }, // Entro como cooperativa…
  { from: 37.22, to: 51.58, visual: { kind: "demo", from: 240 } }, // Whisp… 58 sacos.
  { from: 51.58, to: 56.18, visual: { kind: "demo", from: 700 } }, // Con una sola firma…
  { from: 56.56, to: 62.18, visual: { kind: "demo", from: 900 } }, // El importador deposita 150 USDC…
  { from: 62.18, to: 67.3, visual: { kind: "demo", from: 1060 } }, // Ahora voy a intentar liberar el pago…
  { from: 69.2, to: 72.45, visual: { kind: "demo", from: 1165 } }, // El resultado es claro y rechazado.
  // 3 · Los pagos y la prueba pública
  { from: 72.5, to: 80.2, visual: { kind: "demo", from: 1440 } }, // Con el verificador firme cada hito…
  { from: 83.8, to: 91.02, visual: { kind: "demo", from: 1640 } }, // 150 dólares… dentro de la red de Stellar.
  // 4 · El stack
  { from: 91.02, to: 101.22, visual: { kind: "slide", src: slide("09-stack") } }, // No reinventamos nada… Pollar…
  { from: 103.25, to: 116.1, visual: { kind: "slide", src: slide("09-stack") } }, // Whisp, Trustless Work, USDC, LotPassport
  { from: 116.1, to: 122.95, visual: { kind: "slide", src: slide("10-flujo") } }, // Todo esto sobre Stellar…
  // 5 · El modelo de negocio
  { from: 122.95, to: 124.95, visual: { kind: "slide", src: slide("03-tarifa") } }, // ¿Y cómo nosotros ganamos?
  { from: 126.95, to: 133.5, visual: { kind: "slide", src: slide("03-tarifa") } }, // Nosotros tenemos una tarifa de éxito…
  { from: 135.2, to: 143.05, visual: { kind: "slide", src: slide("03-tarifa") } }, // y la paga el importador…
  { from: 143.05, to: 154.9, visual: { kind: "slide", src: slide("04-costo") } }, // Hoy una carta de crédito…
  { from: 157.7, to: 163.75, visual: { kind: "slide", src: slide("05-contenedor") } }, // Entonces la cooperativa cobra el 30 %…
  { from: 163.75, to: 169.85, visual: { kind: "slide", src: slide("08-frase") } }, // lo verificable se puede pagar…
  // 6 · Próximos pasos y cierre
  { from: 169.9, to: 178.3, visual: { kind: "slide", src: slide("11-proximos") } }, // integrar ACTA…
  { from: 179.8, to: 182.05, visual: { kind: "slide", src: slide("11-proximos") } }, // Todo esto directamente en Stellar.
  { from: 182.05, to: 193.8, visual: { kind: "slide", src: slide("12-cierre") } }, // Buscamos un primer lote…
  { from: 193.8, to: 198.7, visual: { kind: "cam" } }, // Alpha Pass… Gracias.
];

const frames = (s: number) => Math.round(s * FPS);
export const PRESENTACION_DURATION = CUTS.reduce((sum, c) => sum + frames(c.to - c.from), 0);

/** Hay transición cuando cambia lo que se ve: de cámara a diapositiva, de una diapositiva a otra, o al entrar a la demo. */
const changes = (a: Visual | undefined, b: Visual) => !a || a.kind !== b.kind || (a.kind === "slide" && b.kind === "slide" && a.src !== b.src);
/** Cuadro de S04 en que cae el sello de "Rechazado". */
const STAMP_AT = 1200;
const OUTRO = 45;

/** La cara de Alejandra en un círculo, con el audio de ese corte; `big` la pone al centro. */
const Bubble: React.FC<{ from: number; len: number; mode: "big" | "slide" | "demo" }> = ({ from, len, mode }) => {
  const size = mode === "big" ? 760 : mode === "slide" ? 270 : 300;
  const place: React.CSSProperties = mode === "big" ? { left: (1920 - size) / 2, top: (1080 - size) / 2 - 20 } : mode === "slide" ? { right: 36, bottom: 36 } : { right: 70, bottom: 60 };
  // Fundido de audio de 2 cuadros en cada borde, para que los cortes no hagan clic.
  const volume = (f: number) => interpolate(f, [0, 2, len - 2, len], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", ...place, width: size, height: size, borderRadius: size / 2, overflow: "hidden", border: `6px solid ${color.paper}`, boxShadow: "0 30px 60px -24px rgba(0,0,0,0.6)", background: color.green800 }}>
      <OffthreadVideo src={staticFile(CAM)} trimBefore={frames(from)} volume={volume} style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.05)" }} />
    </div>
  );
};

const NameTag: React.FC = () => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [10, 25, 170, 185], [0, 1, 1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 140, bottom: 110, padding: "22px 34px", borderRadius: 18, background: "rgba(13,37,27,0.85)", borderLeft: `8px solid ${color.cherry600}`, opacity: o, transform: `translateX(${(1 - o) * -24}px)` }}>
      <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 48, color: color.paper }}>Alejandra Catacora</div>
      <div style={{ fontFamily: mono, fontSize: 26, color: color.sage, marginTop: 6 }}>CEO · Alpha Pass</div>
    </div>
  );
};

const Shot: React.FC<{ cut: Cut; len: number; fadeIn: boolean }> = ({ cut, len, fadeIn }) => {
  const frame = useCurrentFrame();
  const v = cut.visual;
  const o = fadeIn ? interpolate(frame, [0, 10], [0, 1], clamp) : 1;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 35% 30%, ${color.green800}, ${color.forest} 70%)` }}>
      <AbsoluteFill style={{ opacity: o }}>
        {v.kind === "slide" && (
          // La diapositiva al 84 %, para que la cámara quepa en la esquina sin tapar contenido.
          <div style={{ position: "absolute", left: 60, top: 86, width: 1613, height: 907, borderRadius: 22, overflow: "hidden", boxShadow: "0 40px 80px -30px rgba(0,0,0,0.6)" }}>
            <Img src={staticFile(v.src)} style={{ width: "100%", height: "100%" }} />
          </div>
        )}
        {v.kind === "demo" && (
          <Sequence from={-v.from} layout="none">
            <S04Demo bubble={false} />
          </Sequence>
        )}
      </AbsoluteFill>
      <Bubble from={cut.from} len={len} mode={v.kind === "cam" ? "big" : v.kind} />
      {cut.name && <NameTag />}
    </AbsoluteFill>
  );
};

/** Cierre: el video se funde al verde de marca con el logo, mientras ella dice "Gracias". */
const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bg = interpolate(frame, [0, 15], [0, 1], clamp);
  const logo = spring({ frame: frame - 8, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: `rgba(13,37,27,${bg})`, justifyContent: "center", alignItems: "center", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 24, opacity: logo, transform: `translateY(${(1 - logo) * 20}px)` }}>
        <Img src={staticFile("brand/alpha-pass-symbol.svg")} style={{ width: 110, height: 110, filter: "brightness(0) invert(1)" }} />
        <div style={{ fontFamily: sans, fontWeight: 800, fontSize: 96, letterSpacing: -4, color: color.paper }}>Alpha Pass</div>
      </div>
      <div style={{ fontFamily: mono, fontSize: 28, letterSpacing: 3, color: color.sage, opacity: logo }}>PRUEBAS POR CADA LOTE · PAGOS POR CADA ETAPA</div>
    </AbsoluteFill>
  );
};

export const Presentacion: React.FC = () => {
  const starts: number[] = [];
  CUTS.reduce((at, c) => { starts.push(at); return at + frames(c.to - c.from); }, 0);
  const total = PRESENTACION_DURATION;
  const music = (f: number) => interpolate(f, [0, 30, total - OUTRO, total - 10, total], [0, 0.09, 0.09, 0.22, 0], clamp);
  const fadeFromBlack = (f: number) => interpolate(f, [0, 12], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: color.forest }}>
      <Audio src={SFX("music")} volume={music} />
      {CUTS.map((cut, i) => {
        const len = frames(cut.to - cut.from);
        const fade = changes(CUTS[i - 1]?.visual, cut.visual);
        const stamp = cut.visual.kind === "demo" && cut.visual.from < STAMP_AT && cut.visual.from + len > STAMP_AT ? STAMP_AT - cut.visual.from : null;
        return (
          <Sequence key={i} from={starts[i]} durationInFrames={len}>
            <Shot cut={cut} len={len} fadeIn={fade} />
            {fade && i > 0 && <Audio src={SFX("whoosh")} volume={0.35} />}
            {stamp !== null && <Sequence from={stamp}><Audio src={SFX("stamp")} volume={0.7} /></Sequence>}
          </Sequence>
        );
      })}
      <Sequence from={total - OUTRO}>
        <Outro />
        <Sequence from={10}><Audio src={SFX("chime")} volume={0.45} /></Sequence>
      </Sequence>
      <FadeIn fade={fadeFromBlack} />
    </AbsoluteFill>
  );
};

const FadeIn: React.FC<{ fade: (f: number) => number }> = ({ fade }) => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ background: "#000", opacity: fade(frame), pointerEvents: "none" }} />;
};
