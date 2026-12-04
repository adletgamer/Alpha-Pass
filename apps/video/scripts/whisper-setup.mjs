// Instala whisper.cpp y el modelo de voz en ./whisper (ignorado por Git).
// Corre en CPU: este equipo no tiene GPU NVIDIA, y whisper.cpp es la opción rápida en CPU.
//
// Uso: npm run whisper:setup            → modelo large-v3-turbo (~1,6 GB, mejor calidad en español)
//      WHISPER_MODEL=medium npm run whisper:setup   → alternativa (~1,5 GB, algo más lenta)
import fs from "node:fs";
import path from "node:path";
import { downloadWhisperModel, installWhisperCpp } from "@remotion/install-whisper-cpp";

export const WHISPER_DIR = path.resolve("whisper");
export const WHISPER_VERSION = "1.8.2";
export const WHISPER_MODEL = process.env.WHISPER_MODEL || "large-v3-turbo";

// En Windows, el zip de whisper.cpp 1.8 trae los ejecutables en Release/, pero Remotion los busca en build/bin/.
const fixLayout = () => {
  const release = path.join(WHISPER_DIR, "Release");
  const bin = path.join(WHISPER_DIR, "build", "bin");
  if (fs.existsSync(release) && !fs.existsSync(path.join(bin, "whisper-cli.exe"))) {
    fs.mkdirSync(path.dirname(bin), { recursive: true });
    fs.renameSync(release, bin);
  }
};
fixLayout();
await installWhisperCpp({ to: WHISPER_DIR, version: WHISPER_VERSION, printOutput: true });
fixLayout();
const { alreadyExisted } = await downloadWhisperModel({ model: WHISPER_MODEL, folder: WHISPER_DIR, printOutput: true });
console.log(`\nwhisper.cpp ${WHISPER_VERSION} listo en ${WHISPER_DIR}. Modelo ${WHISPER_MODEL}${alreadyExisted ? " (ya estaba)" : " descargado"}.`);
