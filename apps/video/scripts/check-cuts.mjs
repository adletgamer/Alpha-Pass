// Transcribe por separado cada ventana [desde, hasta] de una toma, para revisar dónde caen los cortes.
// Uso: node scripts/check-cuts.mjs recordings/toma.mp4 "21-32" "60-75" …
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { toCaptions, transcribe } from "@remotion/install-whisper-cpp";

const [input, ...windows] = process.argv.slice(2);
const tmp = path.resolve("recordings", ".tmp");
fs.mkdirSync(tmp, { recursive: true });
for (const w of windows) {
  const [a, b] = w.split("-").map(Number);
  const wav = path.join(tmp, `win-${a}.wav`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", String(a), "-to", String(b), "-i", input, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav]);
  const out = await transcribe({ inputPath: wav, whisperPath: path.resolve("whisper"), whisperCppVersion: "1.8.2", model: "large-v3-turbo", modelFolder: path.resolve("whisper"), tokenLevelTimestamps: true, language: "es", splitOnWord: true, printOutput: false });
  const { captions } = toCaptions({ whisperCppOutput: out });
  console.log(`[${a}-${b}] ` + captions.map((c) => `${(a + c.startMs / 1000).toFixed(2)}${c.text}`).join(" "));
}
