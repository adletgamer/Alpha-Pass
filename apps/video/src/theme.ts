// Marca Alpha Pass para el video: los mismos tokens que la web.
import { loadFont as loadManrope } from "@remotion/google-fonts/Manrope";
import { loadFont as loadPlexMono } from "@remotion/google-fonts/IBMPlexMono";

export const sans = loadManrope("normal", { weights: ["400", "600", "800"], subsets: ["latin", "latin-ext"] }).fontFamily;
export const mono = loadPlexMono("normal", { weights: ["400", "500"], subsets: ["latin", "latin-ext"] }).fontFamily;

export const color = {
  forest: "#0D251B",
  green900: "#12301F",
  green800: "#1F4D3A",
  green600: "#2E6B52",
  green100: "#E3EFE7",
  sage: "#C9DED0",
  cherry700: "#8E2E24",
  cherry600: "#B23A2E",
  parchment: "#F3EDE2",
  paper: "#FBF8F2",
  ink: "#1C1B19",
  inkMuted: "#5A574F",
  line: "#E2D9C8",
  importer: "#2F5F8A",
} as const;

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
