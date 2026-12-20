// Analiza la música que suena para que las ondas del sitio se muevan al ritmo.
export const levels = { bass: 0, mid: 0, high: 0, active: false };

let analyser = null;
let data = null;
let failed = false;

/** Conecta el <audio> a un analizador. Debe llamarse dentro de un toque del usuario. */
export function attach(el) {
  if (analyser || failed) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const src = ctx.createMediaElementSource(el);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.55;
    data = new Uint8Array(analyser.frequencyBinCount);
    src.connect(analyser);
    analyser.connect(ctx.destination);
    ctx.resume?.();
  } catch { failed = true; analyser = null; }
}

const avg = (from, to) => { let s = 0; for (let i = from; i < to; i += 1) s += data[i]; return s / (to - from) / 255; };
const follow = (cur, next) => cur + (next - cur) * (next > cur ? 0.75 : 0.18); // sube rápido con el golpe y baja suave

/** Se llama una vez por cuadro: actualiza graves, medios y agudos. */
export function sample() {
  if (!analyser) return levels;
  analyser.getByteFrequencyData(data);
  levels.bass = follow(levels.bass, Math.min(1, avg(1, 5) ** 1.6 * 1.7));
  levels.mid = follow(levels.mid, Math.min(1, avg(5, 24) ** 1.4 * 2.1));
  levels.high = follow(levels.high, Math.min(1, avg(24, 90) ** 1.2 * 3.2));
  return levels;
}
