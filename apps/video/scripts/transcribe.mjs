// Transcribe una toma (video o audio) y deja los subtítulos listos para Remotion.
//
// Uso: npm run transcribe -- recordings/01-apertura.mp4
// Salida:
//   public/captions/01-apertura.json  → captions con tiempos por palabra (para <Captions />)
//   public/captions/01-apertura.srt   → subtítulos estándar
//   public/captions/01-apertura.txt   → texto plano, para comparar con el guion
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { toCaptions, transcribe } from "@remotion/install-whisper-cpp";

const WHISPER_DIR = path.resolve("whisper");
const WHISPER_VERSION = "1.8.2";
const WHISPER_MODEL = process.env.WHISPER_MODEL || "large-v3-turbo";
// Vocabulario del guion: orienta a Whisper para escribir bien las marcas y términos técnicos.
const VOCABULARY = "Alpha Pass, Stellar, Soroban, LotPassport, Trustless Work, Pollar, Whisp, FAO, ACTA, USDC, escrow, EUDR, Jaén, cooperativa, contenedor, verificador, importador.";

const input = process.argv[2];
if (!input || !fs.existsSync(input)) {
  console.error("Indica el archivo de la toma: npm run transcribe -- recordings/01-apertura.mp4");
  process.exit(1);
}
if (!fs.existsSync(WHISPER_DIR)) {
  console.error("Falta whisper.cpp. Ejecuta primero: npm run whisper:setup");
  process.exit(1);
}

const name = path.parse(input).name;
const tmpDir = path.resolve("recordings", ".tmp");
fs.mkdirSync(tmpDir, { recursive: true });
const wav = path.join(tmpDir, `${name}.wav`);

// whisper.cpp necesita WAV mono a 16 kHz.
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", input, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav], { stdio: "inherit" });

const started = Date.now();
const output = await transcribe({
  inputPath: wav,
  whisperPath: WHISPER_DIR,
  whisperCppVersion: WHISPER_VERSION,
  model: WHISPER_MODEL,
  modelFolder: WHISPER_DIR,
  tokenLevelTimestamps: true,
  language: "es",
  splitOnWord: true,
  additionalArgs: ["--prompt", VOCABULARY],
  printOutput: false,
  onProgress: (p) => process.stdout.write(`\rTranscribiendo… ${Math.round(p * 100)} %`),
});
const { captions } = toCaptions({ whisperCppOutput: output });

const outDir = path.resolve("public", "captions");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, `${name}.json`), JSON.stringify(captions, null, 2));

const stamp = (ms) => {
  const h = String(Math.floor(ms / 3_600_000)).padStart(2, "0");
  const m = String(Math.floor(ms / 60_000) % 60).padStart(2, "0");
  const s = String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  return `${h}:${m}:${s},${String(Math.floor(ms % 1000)).padStart(3, "0")}`;
};
// SRT por frases de hasta ~7 palabras.
const lines = [];
for (let i = 0; i < captions.length; i += 7) lines.push(captions.slice(i, i + 7));
const srt = lines.map((group, i) => `${i + 1}\n${stamp(group[0].startMs)} --> ${stamp(group.at(-1).endMs)}\n${group.map((c) => c.text).join("").trim()}\n`).join("\n");
fs.writeFileSync(path.join(outDir, `${name}.srt`), srt);
fs.writeFileSync(path.join(outDir, `${name}.txt`), captions.map((c) => c.text).join("").trim() + "\n");
fs.rmSync(wav, { force: true });

console.log(`\nListo en ${((Date.now() - started) / 1000).toFixed(0)} s: ${captions.length} palabras → public/captions/${name}.{json,srt,txt}`);
