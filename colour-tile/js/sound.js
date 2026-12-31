// Small sounds made on the spot, so there are no audio files to load.

let ctx = null;
let step = 0, lastPop = 0;
let muted = false;
const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319]; // C pentatonic: always in tune

export const isMuted = () => muted;
export function setMuted(value) { muted = value; }

/** Browsers only allow sound after a touch; call this from one. */
export function wake() {
  if (muted) return;
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  } catch { ctx = null; }
}
/** What sounds are played with, once it is running, or null if nothing has been touched yet. Used by the voice. */
export async function ready() {
  if (muted || !ctx) return null;
  if (ctx.state !== 'running') await Promise.race([ctx.resume().catch(() => {}), new Promise((done) => setTimeout(done, 1000))]);
  return ctx.state === 'running' ? ctx : null;
}

export function note(freq, at = 0, length = 0.14, volume = 0.16, type = 'sine', slide = 1) {
  if (muted || !ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

export function paint() {
  const now = performance.now();
  if (now - lastPop < 55) return;
  if (now - lastPop > 900) step = 0;
  lastPop = now;
  note(SCALE[step++ % SCALE.length], 0, 0.13, 0.13, 'triangle', 1.12);
}
export const pick = () => note(440, 0, 0.09, 0.12, 'triangle', 1.5);
export const wrong = () => note(210, 0, 0.16, 0.1, 'sine', 0.75);
export const colourDone = () => [784, 988, 1175].forEach((f, i) => note(f, i * 0.08, 0.24, 0.13, 'triangle'));
export const boing = () => note(260, 0, 0.3, 0.16, 'sine', 2.4);
export const finished = () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => {
  note(f, i * 0.13, i === 6 ? 0.7 : 0.26, 0.15, 'triangle');
  note(f / 2, i * 0.13, 0.26, 0.07);
});
