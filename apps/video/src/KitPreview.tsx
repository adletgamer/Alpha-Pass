// Muestra del kit visual con transiciones, para revisar el estilo antes de grabar.
import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { AbsoluteFill, Sequence } from "remotion";
import { SectionCard } from "./components/SectionCard";
import { LowerThird } from "./components/LowerThird";
import { ScreenStage } from "./components/ScreenStage";
import { Spotlight } from "./components/Spotlight";
import { color } from "./theme";

const T = linearTiming({ durationInFrames: 15 });

export const KitPreview: React.FC = () => (
  <TransitionSeries>
    <TransitionSeries.Sequence durationInFrames={90}>
      <SectionCard eyebrow="Alpha Pass" title="El dinero solo se mueve con prueba." />
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={120}>
      <AbsoluteFill style={{ background: color.green800 }}>
        <Sequence from={10} durationInFrames={100}><LowerThird name="Nombre Apellido" role="Fundadora · Alpha Pass" /></Sequence>
      </AbsoluteFill>
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={T} />
    <TransitionSeries.Sequence durationInFrames={150}>
      <ScreenStage placeholder="Grabación de /demo" zoom={{ x: 30, y: 40, scale: 1.35, fromFrame: 40, toFrame: 140 }} />
      <Sequence from={55} durationInFrames={80}><Spotlight x={300} y={420} w={560} h={120} label="Le toca a la cooperativa" /></Sequence>
    </TransitionSeries.Sequence>
    <TransitionSeries.Transition presentation={fade()} timing={T} />
    <TransitionSeries.Sequence durationInFrames={90}>
      <SectionCard tone="light" eyebrow="Siguiente" title="Sin prueba, no hay pago." />
    </TransitionSeries.Sequence>
  </TransitionSeries>
);
