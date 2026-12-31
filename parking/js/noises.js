// The engine and the horn, made on the spot like Colour Tile's sounds.

import * as sound from '../../colour-tile/js/sound.js';

/** Sounds a car driving off. Long ones, such as buses, sound deeper. */
export async function engine(car) {
  const ctx = await sound.ready();
  if (ctx) playEngine(ctx, car.long > 2);
}
/** Two short, very quiet toots. */
export async function horn(car) {
  const ctx = await sound.ready();
  if (ctx) playHorn(ctx, car.long > 2);
}

export function playEngine(ctx, big, volume = 0.2) {
  const t = ctx.currentTime + 0.01, length = big ? 1.5 : 1.2, low = big ? 0.68 : 1;
  const out = ctx.createGain(), tone = ctx.createBiquadFilter(), chug = ctx.createGain();
  // Revs up, changes gear, then gets quieter as it drives away.
  const revs = (param, times) => {
    param.setValueAtTime(48 * low * times, t);
    param.exponentialRampToValueAtTime(125 * low * times, t + length * 0.42);
    param.exponentialRampToValueAtTime(88 * low * times, t + length * 0.5);
    param.exponentialRampToValueAtTime(150 * low * times, t + length);
  };
  tone.type = 'lowpass';
  tone.frequency.setValueAtTime(420, t);
  tone.frequency.linearRampToValueAtTime(1000, t + length * 0.42); // small speakers only play the higher part
  tone.frequency.linearRampToValueAtTime(500, t + length);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(volume, t + 0.07);
  out.gain.setValueAtTime(volume, t + length * 0.45);
  out.gain.exponentialRampToValueAtTime(0.0001, t + length);
  chug.gain.value = 0.6;
  chug.connect(tone).connect(out).connect(ctx.destination);

  const start = (type, times, into) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    revs(osc.frequency, times);
    osc.connect(into);
    osc.start(t);
    osc.stop(t + length + 0.02);
  };
  start('sawtooth', 1, chug);
  start('sawtooth', 1.012, chug); // a little out of tune, so it rumbles
  const depth = ctx.createGain();
  depth.gain.value = 0.35;
  depth.connect(chug.gain);
  start('sine', 0.25, depth); // the putt-putt-putt
}

export function playHorn(ctx, big, volume = 0.01) {
  const tone = ctx.createBiquadFilter();
  tone.type = 'lowpass';
  tone.frequency.value = 1500;
  tone.connect(ctx.destination);
  for (const [at, length] of [[0.04, 0.11], [0.21, 0.2]]) {
    const t = ctx.currentTime + at, out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(volume, t + 0.015);
    out.gain.setValueAtTime(volume, t + length - 0.04);
    out.gain.linearRampToValueAtTime(0, t + length);
    out.connect(tone);
    for (const freq of big ? [277, 349] : [415, 523]) {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = freq;
      osc.connect(out);
      osc.start(t);
      osc.stop(t + length + 0.02);
    }
  }
}
