// Configuración de render. Ver https://www.remotion.dev/docs/config
import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(92);
Config.setCodec("h264");
// CRF bajo = más calidad; 18 es visualmente sin pérdidas para una presentación.
Config.setCrf(18);
Config.setOverwriteOutput(true);
