// The picture being made: dragging stickers about, and two fingers to resize and turn them.
//
// The background takes every touch and works out which sticker is under it, because the
// see-through corners of one sticker often cover another.

import { groundOf, sizeOf, stickerOf } from './things.js';

export const MOST = 50; // stickers in one picture, so older tablets keep up
const SMALLEST = 80, BIGGEST = 1000;
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const round = (v) => Math.round(v * 10) / 10;

function placeAt(el, { x, y, s, r, f }, [w, h]) {
  el.style.cssText = `left:${x / w * 100}%;top:${y / h * 100}%;width:${s / w * 100}%;rotate:${r}deg`;
  el.firstChild.style.scale = f ? '-1 1' : '';
}

/** A sticker or a whole picture to look at. */
function stickerEl(sticker, tag, size) {
  const el = document.createElement(tag), { src, name } = stickerOf.get(sticker.p);
  el.className = 'sticker';
  el.innerHTML = `<span><img alt="" draggable="false" src="${src}"></span>`;
  if (tag === 'button') el.setAttribute('aria-label', name);
  placeAt(el, sticker, size);
  return el;
}
export function pictureEl(picture) {
  const el = document.createElement('span'), size = sizeOf(picture);
  el.className = 'picture';
  el.style.setProperty('--ratio', size[0] / size[1]);
  el.innerHTML = `<img alt="" loading="lazy" src="${groundOf(picture)}">`;
  el.append(...picture.stickers.map((sticker) => stickerEl(sticker, 'span', size)));
  return el;
}

// Which parts of each picture are not see-through, as a small grid.
const GRID = 32, solids = new Map();
function solid(src) {
  if (!solids.has(src)) {
    solids.set(src, null);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = GRID;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, GRID, GRID);
      const { data } = ctx.getImageData(0, 0, GRID, GRID);
      solids.set(src, Array.from({ length: GRID * GRID }, (_, i) => data[i * 4 + 3] > 40));
    };
    image.src = src;
  }
  return solids.get(src);
}

export class Scene {
  /** onChange() after anything changes, onSelect(sticker or null), onTap(sticker), onLift(). */
  constructor(el, on) {
    Object.assign(this, { el, on, picture: null, chosen: null, fingers: new Map(), els: new Map(), past: [] });
    el.addEventListener('pointerdown', (e) => this.press(e));
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(type, (e) => this.fingers.has(e.pointerId) && (type === 'pointermove' ? this.move(e) : this.lift(e)));
    }
    el.addEventListener('click', (e) => { // only the keyboard reaches a sticker itself
      const sticker = this.stickerOf(e.target);
      if (sticker) on.onTap(sticker);
    });
    el.addEventListener('focusin', (e) => {
      const sticker = this.stickerOf(e.target);
      if (sticker && e.target.matches(':focus-visible')) this.choose(sticker);
    });
  }

  stickerOf(el) { return [...this.els].find(([, one]) => one === el)?.[0]; }

  open(picture) {
    this.close();
    this.picture = picture;
    this.size = sizeOf(picture);
    this.el.style.setProperty('--ratio', this.size[0] / this.size[1]);
    this.draw();
  }

  close() {
    this.letGo();
    this.picture = this.chosen = null;
    this.past = [];
    this.els.clear();
    this.el.replaceChildren();
  }

  draw() {
    const { stickers } = this.picture;
    this.el.innerHTML = `<img class="ground" alt="" draggable="false" src="${groundOf(this.picture)}">`;
    this.els = new Map(stickers.map((sticker) => [sticker, stickerEl(sticker, 'button', this.size)]));
    this.el.append(...this.els.values());
    for (const { p } of stickers) solid(stickerOf.get(p).src);
    this.choose(null);
  }

  choose(sticker) {
    this.els.get(this.chosen)?.classList.remove('chosen');
    this.chosen = sticker;
    this.els.get(sticker)?.classList.add('chosen');
    this.on.onSelect(sticker);
  }

  // ---- changes, each of which can be undone -----------------------------------

  /** Make a change, and remember how things were before it. */
  change(make) {
    this.letGo();
    const before = this.now();
    make(this.picture, this.chosen);
    this.changed(before);
  }

  now() { return JSON.stringify([this.picture.scene, this.picture.stickers]); }

  changed(before) {
    if (before === this.now()) return;
    this.past.push(before);
    if (this.past.length > 40) this.past.shift();
    this.on.onChange();
  }

  undo() {
    this.letGo();
    const before = this.past.pop();
    if (!before) return;
    [this.picture.scene, this.picture.stickers] = JSON.parse(before);
    this.draw();
    this.on.onChange();
  }

  /** Add a sticker, at x and y or in the emptiest place. Returns its element, or nothing if there are too many. */
  add(key, x, y) {
    const { stickers } = this.picture, [w, h] = this.size;
    if (stickers.length >= MOST) return null;
    if (x === undefined) {
      const room = (at) => Math.min(...stickers.map((one) => Math.hypot(one.x - at.x, one.y - at.y)), Infinity);
      const spots = Array.from({ length: 12 }, () => ({ x: w * (0.2 + Math.random() * 0.6), y: h * (0.33 + Math.random() * 0.48) }));
      ({ x, y } = spots.reduce((best, spot) => (room(spot) > room(best) ? spot : best)));
    }
    const sticker = { p: key, x: round(clamp(x, 0, w)), y: round(clamp(y, 0, h)), s: stickerOf.get(key).size, r: 0, f: 0 };
    const el = stickerEl(sticker, 'button', this.size);
    solid(stickerOf.get(key).src);
    this.change(() => {
      stickers.push(sticker);
      this.els.set(sticker, el);
      this.el.append(el);
    });
    this.choose(sticker);
    return el;
  }

  /** Change the chosen sticker, given a function that takes it. */
  adjust(make) {
    if (!this.chosen) return;
    this.change((_, sticker) => {
      make(sticker);
      sticker.s = round(clamp(sticker.s, SMALLEST, BIGGEST));
      this.place(sticker);
    });
  }

  place(sticker) { placeAt(this.els.get(sticker), sticker, this.size); }

  remove() {
    if (!this.chosen) return;
    this.change(({ stickers }, sticker) => {
      stickers.splice(stickers.indexOf(sticker), 1);
      this.els.get(sticker).remove();
      this.els.delete(sticker);
    });
    this.choose(null);
  }

  /** To the front, or to the back if it is there already. */
  reorder() {
    if (!this.chosen) return;
    this.change(({ stickers }, sticker) => {
      const el = this.els.get(sticker);
      stickers.splice(stickers.indexOf(sticker), 1);
      if (el === this.el.lastChild) { stickers.unshift(sticker); this.el.firstChild.after(el); } else { stickers.push(sticker); this.el.append(el); }
    });
  }

  ground(scene) {
    this.change((picture) => { picture.scene = scene; });
    this.el.firstChild.src = groundOf(this.picture);
  }

  // ---- touch --------------------------------------------------------------------

  /** How many of the picture's own units fit in this much of the screen. */
  units(pixels) { return pixels / this.el.clientWidth * this.size[0]; }

  /** Where a finger is, in the picture's own units. */
  at(e) {
    const box = this.el.getBoundingClientRect();
    return { x: this.units(e.clientX - box.left), y: this.units(e.clientY - box.top) };
  }

  /** Whether a place is on the picture, or only just off it. */
  near({ x, y }) {
    const edge = 60, [w, h] = this.size;
    return x > -edge && y > -edge && x < w + edge && y < h + edge;
  }

  /** The sticker under a finger: the front one it really touches, or else the nearest within reach. */
  under(at) {
    const reach = this.units(22); // small stickers are easier to hit than they look
    let near = null, gap = Infinity;
    for (const sticker of [...this.picture.stickers].reverse()) {
      const turn = -sticker.r * Math.PI / 180, dx = at.x - sticker.x, dy = at.y - sticker.y;
      const x = (dx * Math.cos(turn) - dy * Math.sin(turn)) * (sticker.f ? -1 : 1), y = dx * Math.sin(turn) + dy * Math.cos(turn);
      const half = sticker.s / 2;
      if (Math.max(Math.abs(x), Math.abs(y)) > Math.max(half, reach)) continue;
      const map = solid(stickerOf.get(sticker.p).src), cell = (v) => Math.floor((v / sticker.s + 0.5) * GRID);
      if (map && Math.abs(x) < half && Math.abs(y) < half && map[cell(y) * GRID + cell(x)]) return sticker;
      const far = Math.hypot(x, y);
      if (far < Math.max(half * 0.8, reach) && far < gap) { near = sticker; gap = far; }
    }
    return near;
  }

  press(e) {
    if (e.button || !this.picture) return;
    const at = this.at(e), holding = [...this.fingers.values()];
    let sticker = this.under(at);
    // A second finger beside a held sticker helps to resize it. On another sticker it moves that one.
    const alone = holding.filter((one) => holding.filter((two) => two.sticker === one.sticker).length === 1);
    if (!sticker) sticker = alone.at(-1)?.sticker;
    if (holding.filter((one) => one.sticker === sticker).length > 1) return;
    if (!sticker) { this.choose(null); return; }
    try { this.el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
    const first = !holding.length;
    if (first) this.before = this.now();
    this.fingers.set(e.pointerId, { sticker, at, from: at, moved: false });
    this.start(sticker);
    if (sticker !== this.chosen) this.choose(sticker);
    this.els.get(sticker).classList.add('held');
    this.on.onLift();
  }

  held(sticker) { return [...this.fingers.values()].filter((finger) => finger.sticker === sticker); }

  /** Measure from here on, after a finger joins or leaves. */
  start(sticker) {
    const fingers = this.held(sticker);
    for (const finger of fingers) Object.assign(finger, { from: finger.at, was: { ...sticker } });
  }

  move(e) {
    const finger = this.fingers.get(e.pointerId), { sticker } = finger;
    finger.at = this.at(e);
    if (!finger.moved && Math.hypot(finger.at.x - finger.from.x, finger.at.y - finger.from.y) < this.units(7)) return;
    if (!finger.moved) this.raise(sticker);
    finger.moved = true;
    const [a, b] = this.held(sticker), { was } = a;
    if (!b) {
      sticker.x = was.x + a.at.x - a.from.x;
      sticker.y = was.y + a.at.y - a.from.y;
    } else {
      const old = { x: b.from.x - a.from.x, y: b.from.y - a.from.y }, now = { x: b.at.x - a.at.x, y: b.at.y - a.at.y };
      const grow = Math.hypot(now.x, now.y) / Math.max(Math.hypot(old.x, old.y), 30);
      const turn = (Math.atan2(now.y, now.x) - Math.atan2(old.y, old.x)) * 180 / Math.PI;
      sticker.s = clamp(was.s * grow, SMALLEST, BIGGEST);
      sticker.r = was.r + turn;
      sticker.x = was.x + (a.at.x + b.at.x - a.from.x - b.from.x) / 2;
      sticker.y = was.y + (a.at.y + b.at.y - a.from.y - b.from.y) / 2;
    }
    // Its middle always stays on the picture, so none can be lost over the edge.
    this.keepOn(sticker);
    this.place(sticker);
  }

  keepOn(sticker) { Object.assign(sticker, { x: clamp(sticker.x, 0, this.size[0]), y: clamp(sticker.y, 0, this.size[1]) }); }

  /** A sticker that is picked up goes on top of the rest. */
  raise(sticker) {
    const { stickers } = this.picture;
    if (stickers.at(-1) === sticker) return;
    stickers.splice(stickers.indexOf(sticker), 1);
    stickers.push(sticker);
    this.el.append(this.els.get(sticker));
  }

  lift(e) {
    const { sticker, moved } = this.fingers.get(e.pointerId);
    const alone = this.held(sticker).length === 1;
    this.fingers.delete(e.pointerId);
    this.start(sticker);
    if (alone) this.els.get(sticker).classList.remove('held');
    sticker.used ||= moved;
    if (alone) {
      if (e.type === 'pointerup' && !sticker.used) this.on.onTap(sticker);
      delete sticker.used;
      this.tidy(sticker);
    }
    if (!this.fingers.size) this.settle();
  }

  tidy(sticker) {
    let r = ((sticker.r % 360) + 540) % 360 - 180;
    if (Math.abs(r) < 6) r = 0; // nearly upright was meant to be upright
    Object.assign(sticker, { x: round(sticker.x), y: round(sticker.y), s: round(sticker.s), r: round(r) });
    this.place(sticker);
  }

  settle() {
    const { before } = this;
    this.before = null;
    if (before) this.changed(before);
  }

  /** Let go of everything, wherever it is. */
  letGo() {
    if (!this.fingers.size) return;
    const stickers = new Set([...this.fingers.values()].map((finger) => finger.sticker));
    this.fingers.clear();
    for (const sticker of stickers) {
      delete sticker.used;
      this.els.get(sticker).classList.remove('held');
      this.tidy(sticker);
    }
    this.settle();
  }

  // ---- keyboard -----------------------------------------------------------------

  key(e) {
    const step = { ArrowLeft: [-25, 0], ArrowRight: [25, 0], ArrowUp: [0, -25], ArrowDown: [0, 25] }[e.key];
    if (!this.chosen) return;
    if (step) this.adjust((sticker) => { sticker.x += step[0]; sticker.y += step[1]; this.keepOn(sticker); });
    else if (e.key === 'Delete' || e.key === 'Backspace') this.remove();
    else return;
    e.preventDefault();
  }
}

/** Draw a picture as an image file, for keeping outside the game. */
export async function paintFile(picture) {
  const { stickers } = picture, k = 1.2, [w, h] = sizeOf(picture).map((side) => Math.round(side * k)), canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
  Object.assign(canvas, { width: w, height: h });
  const load = async (src) => { const image = new Image(); image.src = src; await image.decode(); return image; };
  const [ground, ...images] = await Promise.all([groundOf(picture), ...stickers.map(({ p }) => stickerOf.get(p).src)].map(load));
  ctx.drawImage(ground, 0, 0, w, h);
  stickers.forEach(({ x, y, s, r, f }, i) => {
    ctx.save();
    ctx.translate(x * k, y * k);
    ctx.rotate(r * Math.PI / 180);
    ctx.scale(f ? -1 : 1, 1);
    ctx.drawImage(images[i], -s * k / 2, -s * k / 2, s * k, s * k);
    ctx.restore();
  });
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}
