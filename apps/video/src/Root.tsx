import { Composition } from "remotion";
import { KitPreview } from "./KitPreview";
import { CaptionedTake } from "./CaptionedTake";
import { S01_DURATION, S01Apertura } from "./sections/S01Apertura";
import { S02_DURATION, S02Problema } from "./sections/S02Problema";
import { S03_DURATION, S03Idea } from "./sections/S03Idea";
import { S04_DURATION, S04Demo } from "./sections/S04Demo";
import { S05_DURATION, S05Stellar } from "./sections/S05Stellar";
import { S06_DURATION, S06Modelo } from "./sections/S06Modelo";
import { S07_DURATION, S07Cierre } from "./sections/S07Cierre";
import { SectionCard } from "./components/SectionCard";
import { LowerThird } from "./components/LowerThird";
import { ScreenStage } from "./components/ScreenStage";
import { Presentacion, PRESENTACION_DURATION } from "./Presentacion";
import { FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Presentacion" component={Presentacion} durationInFrames={PRESENTACION_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="S01-Apertura" component={S01Apertura} durationInFrames={S01_DURATION} fps={FPS} width={WIDTH} height={HEIGHT}
      defaultProps={{ name: "[Tu nombre]", role: "[Tu rol] · Alpha Pass" }} />
    <Composition id="S07-Cierre" component={S07Cierre} durationInFrames={S07_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{}} />
    <Composition id="S06-Modelo" component={S06Modelo} durationInFrames={S06_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{}} />
    <Composition id="S05-Stellar" component={S05Stellar} durationInFrames={S05_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{}} />
    <Composition id="S04-Demo" component={S04Demo} durationInFrames={S04_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{}} />
    <Composition id="S03-Idea" component={S03Idea} durationInFrames={S03_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{}} />
    <Composition id="S02-Problema" component={S02Problema} durationInFrames={S02_DURATION} fps={FPS} width={WIDTH} height={HEIGHT} defaultProps={{}} />
    <Composition id="KitPreview" component={KitPreview} durationInFrames={405} fps={FPS} width={WIDTH} height={HEIGHT} />
    <Composition id="SectionCard" component={SectionCard} durationInFrames={90} fps={FPS} width={WIDTH} height={HEIGHT}
      defaultProps={{ eyebrow: "Sección", title: "Título de la sección", tone: "dark" as const }} />
    <Composition id="LowerThird" component={LowerThird} durationInFrames={120} fps={FPS} width={WIDTH} height={HEIGHT}
      defaultProps={{ name: "Nombre Apellido", role: "Rol · Alpha Pass" }} />
    <Composition id="ScreenStage" component={ScreenStage} durationInFrames={150} fps={FPS} width={WIDTH} height={HEIGHT}
      defaultProps={{ placeholder: "Grabación de pantalla" }} />
    <Composition id="CaptionedTake" component={CaptionedTake} durationInFrames={300} fps={FPS} width={WIDTH} height={HEIGHT}
      defaultProps={{ take: "prueba-voz" }} />
  </>
);
