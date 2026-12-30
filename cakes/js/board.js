// Decorating: spreading icing with a finger, shaking on sprinkles, and placing toppings.
// Each finger does its own job, so two hands can help at once.

import { BITS, bitsSvg, foodSvg, itemPlace, itemSvg, paintSvg, regionOf, WIDE } from './draw.js';
import { sizeOf } from './toppings.js';

export const MOST = 60; // toppings on one food, so older tablets keep up
const MOST_BITS = 450, MOST_POINTS = 2600, GRID = 40;
const ENOUGH = 0.8; // once this much is one colour, it spreads over the rest by itself
const clamp = (v) => Math.min(Math.max(v, 0), 1000);
const some = (many) => Math.floor(Math.random() * many);
const ctx = document.createElement('canvas').getContext('2d');

export class Board {
  /** onChange(), onLift(), onTap(topping), onCarry(whether one is being moved), onFull(), onCovered(), onEmpty(x, y). */
  constructor(el, on) {
    Object.assign(this, { el, on, d: null, tool: null, fingers: new Map(), past: [] });
    el.addEventListener('pointerdown', (e) => this.press(e));
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      el.addEventListener(type, (e) => this.fingers.has(e.pointerId) && (type === 'pointermove' ? this.move(e) : this.lift(e)));
    }
  }

  open(d) {
    this.letGo();
    Object.assign(this, { d, tool: null, past: [], region: new Path2D(regionOf(d)) });
    this.spots = [];
    for (let x = GRID / 2; x < 1000; x += GRID) for (let y = GRID / 2; y < 1000; y += GRID) if (this.inside(x, y)) this.spots.push({ x, y, c: '' });
    // Where a tapped topping can land without hanging off the edge.
    this.room = this.spots.filter(({ x, y }) => [[-50, 0], [50, 0], [0, -50], [0, 50]].every(([dx, dy]) => this.inside(x + dx, y + dy)));
    this.draw();
  }
  close() {
    this.letGo();
    this.d = this.tool = null;
    this.past = [];
  }

  draw() {
    this.el.innerHTML = foodSvg(this.d);
    const find = (look) => this.el.querySelector(look);
    Object.assign(this, { paint: find('.paint'), bits: find('.bits'), items: find('.items') });
    for (const spot of this.spots) spot.c = this.d.icing;
    for (const { c, d } of this.d.strokes) for (let i = 0; i < d.length; i += 2) this.cover(c, d.slice(Math.max(i - 2, 0), i + 2));
  }

  inside(x, y) { return ctx.isPointInPath(this.region, x, y); }

  // ---- changes, each of which can be undone ------------------------------------

  now() { const { icing, strokes, bits, items } = this.d; return JSON.stringify({ icing, strokes, bits, items }); }
  changed(before) {
    if (before === this.now()) return;
    this.past.push(before);
    if (this.past.length > 30) this.past.shift();
    this.on.onChange();
  }
  undo() {
    this.letGo();
    if (!this.past.length) return;
    Object.assign(this.d, JSON.parse(this.past.pop()));
    this.draw();
    this.on.onChange();
  }

  /** Add a topping at x and y, or somewhere with room. Returns whether it could. */
  add(p, x, y) {
    const { items } = this.d;
    if (items.length >= MOST) { this.on.onFull(); return false; }
    this.letGo();
    const before = this.now();
    if (x === undefined) {
      const room = (at) => Math.min(...items.map((one) => Math.hypot(one.x - at.x, one.y - at.y)), 400);
      const { top, bottom } = this.reach, high = p === 'candle' ? top + (bottom - top) * 0.3 : bottom - 60;
      const spots = this.room.filter((at) => at.y < high), from = [spots, this.room, this.spots].find((some) => some.length);
      const best = Array.from({ length: 14 }, () => from[some(from.length)]).reduce((a, b) => (room(b) > room(a) ? b : a));
      x = best.x;
      y = p === 'candle' ? best.y - 60 : best.y; // a candle stands on its foot
    }
    const item = { p, x: Math.round(clamp(x)), y: Math.round(clamp(y)), r: p === 'candle' ? 0 : some(25) - 12, v: p === 'candle' ? items.filter((one) => one.p === p).length : some(6) };
    items.push(item);
    this.items.insertAdjacentHTML('beforeend', itemSvg(item));
    this.changed(before);
    return true;
  }
  get reach() { const ys = this.spots.map(({ y }) => y); return { top: Math.min(...ys), bottom: Math.max(...ys) }; }

  /** How much of the food is under one colour of icing, from 0 to 1. */
  share(c) { return this.spots.filter((spot) => spot.c === c).length / this.spots.length; }

  // ---- touch ----------------------------------------------------------------------

  at(e) {
    const box = this.el.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width * 1000, (e.clientY - box.top) / box.height * 1000];
  }
  /** The topping under a finger, front ones first. Small ones are easier to hit than they look. */
  under([x, y]) {
    const least = 26 / this.el.clientWidth * 1000;
    let best = -1, gap = Infinity;
    this.d.items.forEach((item, i) => {
      const half = sizeOf(item.p) / 2, far = Math.hypot(item.x - x, item.y - y);
      if (far > Math.max(half, least) || this.held(item)) return;
      if (far < half * 0.8) { best = i; gap = 0; } else if (far < gap) { best = i; gap = far; }
    });
    return best;
  }
  held(item) { return [...this.fingers.values()].some((finger) => finger.item === item); }

  press(e) {
    if (e.button || !this.d || this.fingers.has(e.pointerId)) return;
    const at = this.at(e), { tool } = this, finger = { from: at, at, moved: false };
    if (!this.fingers.size) this.before = this.now();
    if (tool?.paint) this.spread(finger, tool.paint, at);
    else if (tool?.shake) this.shake(finger, tool.shake, at);
    else {
      const i = this.under(at);
      if (i >= 0) {
        // The one picked up goes on top.
        const [item] = this.d.items.splice(i, 1), el = this.items.children[i];
        this.d.items.push(item);
        this.items.append(el);
        Object.assign(finger, { item, el, dx: item.x - at[0], dy: item.y - at[1] });
      }
    }
    this.fingers.set(e.pointerId, finger);
    try { this.el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
    this.on.onLift();
  }

  move(e) {
    const finger = this.fingers.get(e.pointerId);
    // Fast fingers skip ahead, so ask for every place between.
    const steps = e.getCoalescedEvents?.().map((one) => this.at(one)) ?? [];
    finger.at = this.at(e);
    if (!finger.moved && Math.hypot(finger.at[0] - finger.from[0], finger.at[1] - finger.from[1]) > 8 / this.el.clientWidth * 1000) {
      finger.moved = true;
      if (finger.item) this.on.onCarry(true);
    }
    const places = steps.length ? steps : [finger.at];
    if (finger.paint) for (const at of places) this.spread(finger, finger.paint, at);
    else if (finger.shake) for (const at of places) this.shake(finger, finger.shake, at);
    else if (finger.item && finger.moved) {
      Object.assign(finger.item, { x: finger.at[0] + finger.dx, y: finger.at[1] + finger.dy });
      finger.el.setAttribute('transform', itemPlace(finger.item));
    }
  }

  lift(e) {
    const finger = this.fingers.get(e.pointerId), { item, el, moved, at } = finger;
    this.fingers.delete(e.pointerId);
    if (item) {
      if (moved) this.on.onCarry([...this.fingers.values()].some((one) => one.item && one.moved));
      const gone = e.type === 'pointerup' && moved && (Math.min(...at) < -10 || Math.max(...at) > 1010);
      if (gone) {
        this.d.items.splice(this.d.items.indexOf(item), 1);
        el.remove();
        this.on.onLift();
      } else {
        Object.assign(item, { x: Math.round(clamp(item.x)), y: Math.round(clamp(item.y)) });
        el.setAttribute('transform', itemPlace(item));
        if (!moved && e.type === 'pointerup') this.on.onTap(item, el);
      }
    } else if (e.type === 'pointerup' && !moved && !finger.paint && !finger.shake) this.on.onEmpty(...at);
    this.settle();
  }
  settle() {
    if (this.fingers.size || !this.before) return;
    const { before } = this;
    this.before = null;
    this.changed(before);
  }
  /** Let go of everything, wherever it is. */
  letGo() {
    for (const [id] of [...this.fingers]) this.lift({ pointerId: id, type: 'pointercancel' });
  }

  // ---- icing and sprinkles ------------------------------------------------------------

  spread(finger, c, [x, y]) {
    const { d } = this;
    finger.paint = c;
    if (d.icing === c && !d.strokes.length) return; // it is on everywhere
    x = Math.round(x);
    y = Math.round(y);
    if (!finger.stroke || !d.strokes.includes(finger.stroke)) {
      finger.stroke = { c, d: [x, y] };
      d.strokes.push(finger.stroke);
    } else {
      const [a, b] = finger.stroke.d.slice(-2);
      if (Math.hypot(x - a, y - b) < 16) return;
      finger.stroke.d.push(x, y);
    }
    this.cover(c, finger.stroke.d.slice(-4));
    if (this.share(c) >= ENOUGH && (d.icing !== c || d.strokes.length > 1 || d.strokes[0].c !== c)) {
      Object.assign(d, { icing: c, strokes: [] });
      for (const spot of this.spots) spot.c = c;
      this.on.onCovered();
    }
    // The oldest icing is under the rest by now.
    while (d.strokes.length > 1 && d.strokes.reduce((sum, one) => sum + one.d.length, 0) > MOST_POINTS * 2) d.strokes.shift();
    this.paint.innerHTML = paintSvg(d);
  }
  /** Note which spots a line of icing goes over. */
  cover(c, [ax, ay, bx = ax, by = ay]) {
    const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy || 1;
    for (const spot of this.spots) {
      const t = Math.min(Math.max(((spot.x - ax) * dx + (spot.y - ay) * dy) / long, 0), 1);
      if (Math.hypot(spot.x - ax - t * dx, spot.y - ay - t * dy) < WIDE / 2) spot.c = c;
    }
  }

  shake(finger, kind, [x, y]) {
    const from = finger.shake ? finger.shook : null, far = from ? Math.hypot(x - from[0], y - from[1]) : 0;
    if (from && far < 22) return;
    Object.assign(finger, { shake: kind, shook: [x, y] });
    const { bits } = this.d, stops = Math.max(Math.round(far / 50), 1); // a fast shake still falls all the way along
    for (let i = 0; i < BITS[kind][4] * stops; i++) {
      const back = from ? (i % stops) / stops : 0, angle = Math.random() * 7, out = Math.sqrt(Math.random()) * 62;
      const bx = Math.round(x - (from ? x - from[0] : 0) * back + Math.cos(angle) * out), by = Math.round(y - (from ? y - from[1] : 0) * back + Math.sin(angle) * out);
      if (this.inside(bx, by)) bits.push([kind, bx, by, some(90)]);
    }
    if (bits.length > MOST_BITS) bits.splice(0, bits.length - MOST_BITS);
    this.bits.innerHTML = bitsSvg(this.d);
  }
}
