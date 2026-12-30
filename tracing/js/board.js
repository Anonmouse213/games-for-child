// The writing paper: draws one number or letter and lets a finger trace it.
//
// Ink runs along the stroke only as far as the finger has followed it, so it always looks
// neat. Straying off just stops the ink, and the yellow spot waits where it got to.

import { measure, span } from './glyphs.js';

const INKS = [[255, 111, 89], [255, 159, 46], [245, 196, 0], [79, 191, 107], [47, 168, 224], [138, 111, 232], [239, 111, 176]];
const calm = matchMedia('(prefers-reduced-motion: reduce)');

function inkAt(distance) {
  const at = distance / 45, i = Math.floor(at), part = at - i;
  const a = INKS[i % INKS.length], b = INKS[(i + 1) % INKS.length];
  return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * part)).join()})`;
}

/**
 * How far along a stroke the finger has got, given where it had got to.
 * Returns the same place if the finger is not on the line there.
 */
export function follow(points, from, x, y, line) {
  const away = (i) => Math.hypot(points[i].x - x, points[i].y - y);
  const reach = line * 1.1, last = points.length - 1;
  if (away(from) > reach * 1.3) return from;
  let to = from;
  while (to < last && to < from + 14 && away(to + 1) <= away(to)) to++;
  // Look a little further, so turning back just short of a corner still counts as reaching it.
  let best = to;
  for (let i = to + 1; i <= Math.min(last, to + line * 1.7); i++) if (away(i) < away(best) - (best === to ? 1.5 : 0)) best = i;
  return away(best) <= reach ? best : from;
}

/** Whether a movement goes roughly the way the stroke does there, so scribbling across it does not count. */
function along(points, from, to, dx, dy) {
  const same = (a, b) => dx * (b.x - a.x) + dy * (b.y - a.y) >= 0.3 * Math.hypot(dx, dy) * Math.hypot(b.x - a.x, b.y - a.y);
  // At a sharp corner, going straight to the new place counts too.
  return same(points[Math.max(to - 2, 0)], points[Math.min(to + 2, points.length - 1)])
    || (to > from + 5 && same(points[from], points[to]));
}

export class Board {
  /** on: { ink, stroke, done, slip, poke }, called as things happen. */
  constructor(canvas, on) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.on = on;
    this.glyph = null;
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.press(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => this.lift(e));
  }

  /** help: 2 shows the path, dots and arrows, 1 just the path, 0 just dots. */
  open(glyph, help) {
    this.close();
    Object.assign(this, {
      glyph, help, strokes: measure(glyph), stroke: 0, at: 0, slips: 0, finger: null, finished: false, demo: null, danced: null, silent: 0,
    });
    this.resize();
    this.wait(help === 2 ? 700 : 4000);
  }

  close() {
    this.glyph = null;
    clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  resize() {
    if (!this.glyph) return;
    const { canvas } = this, { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const { line, bottom } = this.glyph.set;
    const [left, right] = span(this.glyph);
    // Every glyph in a set is the same size, unless it is too wide to fit.
    const scale = Math.min(h / (bottom + line * 2.6), w / (right - left + line * 2.6), 6.5);
    this.view = { dpr, w, h, scale, x: w / 2 - (left + right) / 2 * scale, y: h / 2 - bottom / 2 * scale };
    this.redraw();
  }

  // ---- the finger -----------------------------------------------------------

  place(e) {
    const box = this.canvas.getBoundingClientRect(), { scale, x, y } = this.view;
    return { x: (e.clientX - box.left - x) / scale, y: (e.clientY - box.top - y) / scale };
  }

  spot() { return this.strokes[this.stroke].points[this.at]; }

  press(e) {
    if (!this.glyph) return;
    if (this.finished) { this.dance(); this.on.poke(); return; }
    // A resting palm must not block the finger that is writing.
    if (this.finger?.moved) return;
    e.preventDefault();
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
    const here = this.place(e), spot = this.spot();
    const near = Math.hypot(here.x - spot.x, here.y - spot.y) < this.glyph.set.line * 1.6;
    this.finger = { id: e.pointerId, here, moved: false, on: near, missed: !near };
    this.stopDemo();
    if (near) this.trace(here);
    this.redraw();
  }

  move(e) {
    const { finger } = this;
    if (!finger || finger.id !== e.pointerId || this.finished) return;
    const all = e.getCoalescedEvents?.() ?? [];
    for (const step of all.length ? all : [e]) {
      const to = this.place(step), from = finger.here;
      const pieces = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3));
      for (let i = 1; i <= pieces && !this.finished; i++) {
        this.trace({ x: from.x + (to.x - from.x) * i / pieces, y: from.y + (to.y - from.y) * i / pieces }, to.x - from.x, to.y - from.y);
      }
      finger.here = to;
    }
    this.redraw();
  }

  lift(e) {
    const { finger } = this;
    if (!finger || finger.id !== e.pointerId) return;
    this.finger = null;
    if (this.finished) return;
    if (finger.missed) this.slip();
    this.wait(this.slips >= 2 ? 500 : 3500);
    this.redraw();
  }

  trace(here, dx = 0, dy = 0) {
    const { finger } = this, { line } = this.glyph.set, { points } = this.strokes[this.stroke];
    const spot = points[this.at], away = Math.hypot(here.x - spot.x, here.y - spot.y);
    let to = follow(points, this.at, here.x, here.y, line);
    if (!along(points, this.at, to, dx, dy)) to = this.at;
    if (away < line * 1.6) { finger.on = true; finger.missed = false; }
    else if (to === this.at && finger.on && away > line * 2.2) { finger.on = false; finger.missed = true; }
    if (to > this.at) {
      finger.moved = true;
      this.silent += to - this.at;
      this.at = to;
      if (this.silent > 14) { this.silent = 0; this.on.ink(); }
    }
    if (this.at >= points.length - 1 - (points.length > 12 ? line * .4 : 12)) {
      if (points.length <= 12 && away > line * 1.6) return; // a dot needs a tap on it
      this.endStroke();
    }
  }

  endStroke() {
    this.stroke++;
    this.at = 0;
    // The next stroke starts somewhere else, so getting there is not a slip.
    Object.assign(this.finger, { on: false, missed: false });
    if (this.stroke < this.strokes.length) { this.on.stroke(); return; }
    this.finished = true;
    this.finger = null;
    clearTimeout(this.timer);
    this.dance();
    this.on.done();
  }

  slip() {
    this.slips++;
    this.on.slip();
  }

  // ---- showing how ----------------------------------------------------------

  /** After a quiet moment, show how the rest of the stroke goes. */
  wait(ms) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (!this.glyph || this.finished || this.finger) return;
      if (this.help === 2 || this.slips >= 2) this.show();
      else { this.pulse = performance.now(); this.redraw(); this.wait(5000); }
    }, ms);
  }

  show() {
    if (!this.glyph || this.finished || this.finger) return;
    clearTimeout(this.timer);
    const left = this.strokes[this.stroke].points.length - 1 - this.at;
    this.demo = { began: performance.now(), left, time: 350 + left * 11 };
    this.redraw();
  }

  stopDemo() {
    clearTimeout(this.timer);
    this.demo = null;
  }

  dance() {
    if (!calm.matches) this.danced = performance.now();
    this.redraw();
  }

  // ---- drawing --------------------------------------------------------------

  redraw() { this.frame ||= requestAnimationFrame((now) => { this.frame = 0; if (this.glyph) this.draw(now); }); }

  line(points, from, to, width, colour) {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(points[from].x, points[from].y);
    ctx.lineTo(points[from].x + .01, points[from].y);
    for (let i = from + 1; i <= to; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
  }

  disc({ x, y }, r, colour) {
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, 7);
    this.ctx.fillStyle = colour;
    this.ctx.fill();
  }

  /** An arrow at a point on a stroke, pointing the way it goes: an arrowhead, or with a tail too. */
  arrow(points, i, size, colour, width, tail = false) {
    const a = points[i], b = points[Math.min(i + 5, points.length - 1)];
    if (a === b) return;
    const { ctx } = this;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    ctx.beginPath();
    ctx.lineWidth = width;
    ctx.strokeStyle = ctx.fillStyle = colour;
    if (tail) {
      ctx.moveTo(-size * 1.3, 0);
      ctx.lineTo(size * 1.3, 0);
      ctx.moveTo(size * .3, -size);
      ctx.lineTo(size * 1.3, 0);
      ctx.lineTo(size * .3, size);
    } else {
      ctx.moveTo(-size, -size * .8);
      ctx.lineTo(size, 0);
      ctx.lineTo(-size, size * .8);
      ctx.closePath();
      ctx.fill();
    }
    ctx.stroke();
    ctx.restore();
  }

  drawPaper() {
    const { ctx, view } = this, { line, bottom } = this.glyph.set, half = line / 2;
    const from = -view.x / view.scale, to = (view.w - view.x) / view.scale;
    const rule = (y, colour, dash = []) => {
      ctx.beginPath();
      ctx.moveTo(from, y);
      ctx.lineTo(to, y);
      ctx.setLineDash(dash);
      ctx.lineWidth = .9;
      ctx.strokeStyle = colour;
      ctx.stroke();
    };
    rule(-half, '#c3dfe8');
    rule(50 - (bottom > 100 ? half : 0), '#c3dfe8', [4, 4]);
    rule(100 + half, '#ff9d8c');
    ctx.setLineDash([]);
  }

  draw(now) {
    const { ctx, view, strokes } = this, { line } = this.glyph.set;
    if (!view) return;
    const help = this.slips >= 2 ? 2 : this.help;
    let moving = false;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const zoom = view.dpr * view.scale;
    ctx.setTransform(zoom, 0, 0, zoom, view.dpr * view.x, view.dpr * view.y);
    ctx.lineCap = ctx.lineJoin = 'round';
    this.drawPaper();

    const t = this.danced === null ? 9 : (now - this.danced) / 1000;
    if (t < 1.3) {
      const wobble = Math.sin(t * 15) * .13 * (1 - t / 1.3), middle = (view.w / 2 - view.x) / view.scale;
      ctx.translate(middle, 100);
      ctx.scale(1 - wobble, 1 + wobble);
      ctx.translate(-middle, -100);
      moving = true;
    }

    // The path to trace.
    const todo = strokes.slice(this.stroke);
    if (help) {
      for (const { points } of todo) this.line(points, 0, points.length - 1, line + 3, '#b4ccd8');
      for (const { points } of todo.slice().reverse()) this.line(points, 0, points.length - 1, line, points === todo[0].points ? '#ffffff' : '#e6eff4');
    } else {
      for (const { points } of todo) {
        const last = points.length - 1, dots = Math.round(last / 9) || 1;
        for (let i = 0; i <= dots; i++) this.disc(points[Math.round(i / dots * last)], line * .13, '#9fbccb');
      }
    }

    // The ink, changing colour as it goes.
    let before = 0;
    strokes.forEach(({ points }, n) => {
      const end = n < this.stroke ? points.length - 1 : n === this.stroke ? this.at : 0;
      if (n < this.stroke || end) for (let i = 0; i <= end; i += 3) this.line(points, i, Math.min(i + 3, end), line, inkAt(before + i));
      before += points.length;
    });
    if (!this.finished) moving = this.drawGuide(now, help, todo[0]) || moving;
    if (moving) this.redraw();
  }

  /** The yellow spot, the arrows ahead of it and the moving demonstration. */
  drawGuide(now, help, { points, turns }) {
    const { ctx, demo } = this, { line } = this.glyph.set;
    const last = points.length - 1;
    if (help === 2) {
      // Only as far as the next turn: a line gone over twice would have arrows both ways.
      const end = turns.find((i) => i > this.at + 4) ?? last;
      for (let i = this.at + 20; i < end - 3; i += 20) this.arrow(points, i, line * .17, '#8fabba', line * .08);
    }
    let shown = this.at, moving = false, grow = 1;
    if (demo) {
      const t = (now - demo.began) / demo.time;
      if (t < 1.25) {
        const k = Math.min(t, 1);
        shown = this.at + Math.round(demo.left * k * k * (3 - 2 * k));
        ctx.globalAlpha = .55;
        this.line(points, this.at, shown, line * .5, '#ffd93b');
        ctx.globalAlpha = 1;
        if (!demo.left) grow = 1 + .3 * Math.abs(Math.sin(t * 9));
        moving = true;
      } else {
        this.demo = null;
        this.wait(this.slips >= 2 ? 1800 : 3500);
      }
    }
    const pulse = (now - (this.pulse ?? -9999)) / 1000;
    if (pulse < 1.2) { grow = 1 + .3 * Math.abs(Math.sin(pulse * 5.2)); moving = true; }
    const spot = points[shown], r = line * .66 * grow;
    this.disc({ x: spot.x, y: spot.y + line * .1 }, r, '#1d2b5340');
    this.disc(spot, r, '#1d2b53');
    this.disc(spot, r - line * .1, '#ffd93b');
    if (last) this.arrow(points, Math.min(shown, last - 1), line * .25, '#1d2b53', line * .13, true);
    return moving;
  }
}
