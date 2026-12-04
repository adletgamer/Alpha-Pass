import { Composition } from "remotion";
import { KitPreview } from "./KitPreview";
import { CaptionedTake } from "./CaptionedTake";
import { SectionCard } from "./components/SectionCard";
import { LowerThird } from "./components/LowerThird";
import { ScreenStage } from "./components/ScreenStage";
import { FPS, HEIGHT, WIDTH } from "./theme";

export const RemotionRoot: React.FC = () => (
  <>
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
