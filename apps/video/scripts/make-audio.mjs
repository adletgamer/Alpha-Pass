// Genera el audio original del video (sin licencias de terceros): una cama musical suave y tres efectos.
// Uso: node scripts/make-audio.mjs [segundos]
// Salida en public/recordings/presentacion/audio/ (fuera de Git): music.wav, whoosh.wav, stamp.wav, chime.wav
import fs from "node:fs";
import path from "node:path";

const SR = 44100;
const OUT = path.resolve("public", "recordings", "presentacion", "audio");
fs.mkdirSync(OUT, { recursive: true });

function writeWav(file, left, right = left) {
  const n = left.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 4, 4); buf.write("WAVE", 8);
  buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), 46 + i * 4);
  }
  fs.writeFileSync(path.join(OUT, file), buf);
}
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const normalize = (arrs, peak) => {
  const m = Math.max(...arrs.map((a) => a.reduce((x, v) => Math.max(x, Math.abs(v)), 0)));
  arrs.forEach((a) => { for (let i = 0; i < a.length; i++) a[i] *= peak / m; });
};

// ── Cama musical: pad cálido + arpegio suave, Cmaj7 · Am7 · Fmaj7 · G6, 8 s por acorde ──
const seconds = Number(process.argv[2] || 184);
const N = Math.round(seconds * SR);
const L = new Float32Array(N), R = new Float32Array(N);
const CHORDS = [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 52]];
const CH = 8;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const c = Math.floor(t / CH) % 4, local = t % CH;
  const next = (c + 1) % 4;
  const xf = local > CH - 1.5 ? (local - (CH - 1.5)) / 1.5 : 0; // fundido de 1,5 s al acorde siguiente
  let l = 0, r = 0;
  for (const [chord, w] of [[CHORDS[c], 1 - xf], [CHORDS[next], xf]]) {
    if (w <= 0) continue;
    chord.forEach((m, k) => {
      const f = hz(m);
      const v = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * f * 1.003 * t) + 0.25 * Math.sin(2 * Math.PI * f * 2 * t)) * w;
      l += v * (k % 2 ? 0.8 : 1); r += v * (k % 2 ? 1 : 0.8);
    });
    // Bajo
    const b = Math.sin(2 * Math.PI * hz(chord[0] - 12) * t) * 0.9 * w;
    l += b; r += b;
  }
  // Arpegio: una nota cada 0,5 s, una octava arriba, con caída suave
  const step = Math.floor(t / 0.5), tn = t - step * 0.5;
  const note = CHORDS[Math.floor((step * 0.5) / CH) % 4][[0, 2, 1, 3, 2, 1][step % 6]] + 12;
  const pl = Math.sin(2 * Math.PI * hz(note) * t) * Math.exp(-tn * 5) * 0.9;
  l += pl * (step % 2 ? 0.6 : 1); r += pl * (step % 2 ? 1 : 0.6);
  // Respiración lenta del pad
  const breath = 0.85 + 0.15 * Math.sin(2 * Math.PI * t / 16);
  L[i] = l * breath; R[i] = r * breath;
}
// Paso bajo de un polo para quitar brillo, y fundidos de entrada y salida
for (const ch of [L, R]) {
  let y = 0;
  for (let i = 0; i < N; i++) { y += 0.18 * (ch[i] - y); ch[i] = y; }
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    ch[i] *= Math.min(1, t / 2.5, (seconds - t) / 3);
  }
}
normalize([L, R], 0.6);
writeWav("music.wav", L, R);

// ── Whoosh: ruido filtrado que barre de grave a agudo y vuelve ──
{
  const n = Math.round(0.7 * SR); const a = new Float32Array(n); const b = new Float32Array(n);
  let y1 = 0, y2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const k = 0.02 + 0.25 * Math.sin(Math.PI * t); // la "apertura" del filtro sube y baja
    const env = Math.sin(Math.PI * t) ** 2;
    y1 += k * ((Math.random() * 2 - 1) - y1); y2 += k * (y1 - y2);
    a[i] = y2 * env * (1 - t * 0.5); b[i] = y2 * env * (0.5 + t * 0.5);
  }
  normalize([a, b], 0.5); writeWav("whoosh.wav", a, b);
}

// ── Sello: golpe grave con un clic seco ──
{
  const n = Math.round(0.45 * SR); const a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = 110 * Math.exp(-t * 6) + 45;
    a[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 9) + (Math.random() * 2 - 1) * Math.exp(-t * 60) * 0.5;
  }
  normalize([a], 0.85); writeWav("stamp.wav", a);
}

// ── Campanita para el cierre: dos notas con armónicos ──
{
  const n = Math.round(2.2 * SR); const a = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    for (const [m, d] of [[84, 0], [91, 0.12]]) {
      if (t < d) continue;
      const tt = t - d, f = hz(m);
      a[i] += (Math.sin(2 * Math.PI * f * tt) + 0.3 * Math.sin(2 * Math.PI * f * 2.76 * tt)) * Math.exp(-tt * 2.2);
    }
  }
  normalize([a], 0.5); writeWav("chime.wav", a);
}
console.log("Audio listo en", OUT);
