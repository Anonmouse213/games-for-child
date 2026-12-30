// The party: a song, candles to blow out, and then eating it all up.

import * as sound from '../../colour-tile/js/sound.js';
import { foodSvg, regionOf } from './draw.js';

// "Happy Birthday to You": how high each note is, and how many beats it lasts.
const [G, A, B, C, D, E, F, G2] = [392, 440, 494, 523, 587, 659, 698, 784];
const SONG = [[G, 0.75], [G, 0.25], [A, 1], [G, 1], [C, 1], [B, 2], [G, 0.75], [G, 0.25], [A, 1], [G, 1], [D, 1], [C, 2],
  [G, 0.75], [G, 0.25], [G2, 1], [E, 1], [C, 1], [B, 1], [A, 1.5], [F, 0.75], [F, 0.25], [E, 1], [C, 1], [D, 1], [C, 2]];
const BEAT = 360;
// Where each bite is, across and down the food.
const BITES = [[0.95, 0.15], [0.03, 0.3], [0.55, 0.05], [0.95, 0.75], [0.1, 0.9]];

export class Party {
  /** onPuff(how many candles are left), onBite(), onEaten(). */
  constructor(el, on) {
    Object.assign(this, { el, on, going: false, timers: [], sweeping: new Set() });
    el.addEventListener('pointerdown', (e) => {
      if (e.button || !this.going) return;
      this.sweeping.add(e.pointerId);
      this.act(e.clientX, e.clientY);
    });
    el.addEventListener('pointermove', (e) => {
      if (!this.going || !this.sweeping.has(e.pointerId)) return;
      const { flame, far } = this.nearest(e.clientX, e.clientY);
      if (flame && far < 34) this.puff(flame);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(type, (e) => this.sweeping.delete(e.pointerId));
  }

  start(d) {
    this.stop();
    this.el.innerHTML = foodSvg(d, { lit: true });
    Object.assign(this, { going: true, bites: 0, last: 0, region: regionOf(d), svg: this.el.firstChild });
  }
  stop() {
    this.going = false;
    this.sweeping.clear();
    this.hushSong();
  }

  sing() {
    let at = 0;
    for (const [note, beats] of SONG) {
      this.timers.push(setTimeout(() => sound.note?.(note, 0, beats * BEAT / 1000 + 0.12, 0.15, 'triangle'), at));
      at += beats * BEAT;
    }
  }
  hushSong() { this.timers.splice(0).forEach(clearTimeout); }

  get flames() { return [...this.el.querySelectorAll('.flame')]; }
  nearest(x, y) {
    return this.flames.map((flame) => { const box = flame.getBoundingClientRect(); return { flame, far: Math.hypot(box.x + box.width / 2 - x, box.y + box.height / 2 - y) }; })
      .reduce((a, b) => (b.far < a.far ? b : a), { flame: null, far: Infinity });
  }

  /** Blow out a candle, or take a bite once they are all out. */
  act(x = 0, y = 0) {
    if (!this.going) return;
    const { flame } = this.nearest(x, y);
    if (flame) this.puff(flame);
    else if (performance.now() - this.last > 280) this.bite();
  }

  puff(flame) {
    flame.insertAdjacentHTML('beforebegin', '<path class="smoke" d="M0-30C-14-42 12-52-2-66" stroke="#9aa9b8" stroke-width="6"/>');
    flame.remove();
    sound.note?.(520, 0, 0.22, 0.1, 'sine', 0.4);
    this.last = performance.now();
    const left = this.flames.length;
    if (!left) this.hushSong();
    this.on.onPuff(left);
  }

  bite() {
    const { svg } = this;
    this.last = performance.now();
    sound.note?.(190, 0, 0.09, 0.2, 'square', 0.6);
    sound.note?.(150, 0.1, 0.09, 0.2, 'square', 0.6);
    if (this.bites === BITES.length) {
      this.going = false;
      for (const part of svg.querySelectorAll('.eaten')) part.remove();
      this.on.onEaten();
      return;
    }
    if (!this.bites) {
      svg.insertAdjacentHTML('beforeend', `<mask id="bites" maskUnits="userSpaceOnUse" x="-200" y="-200" width="1400" height="1400"><rect x="-200" y="-200" width="1400" height="1400" fill="#fff"/><g></g></mask><path class="size" d="${this.region}"/>`);
      const size = svg.querySelector('.size');
      this.box = size.getBBox();
      size.remove();
      for (const part of svg.querySelectorAll('.eaten')) part.setAttribute('mask', 'url(#bites)');
    }
    const { x, y, width, height } = this.box, [across, down] = BITES[this.bites++], big = Math.max(width, height) * 0.2;
    svg.querySelector('#bites g').insertAdjacentHTML('beforeend', [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${x + width * across + Math.cos(i * 1.05) * big * 0.62}" cy="${y + height * down + Math.sin(i * 1.05) * big * 0.62}" r="${big * 0.62}" fill="#000"/>`).join(''));
    this.on.onBite();
  }
}
