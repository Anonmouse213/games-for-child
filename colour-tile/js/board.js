// The picture being coloured: draws the tiles and turns touches into painting,
// moving and zooming.

const GROUT = '#c3d3de', BLANK = '#fbfdff', NUMBER = '#66758d';
const LIT = '#ffd93b', LIT_EDGE = '#e0a400', INK = '#1d2b53';
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// 0 to 1 with a little overshoot, for tiles popping into place.
const pop = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;

export class Board {
  /**
   * onPaint(count) after tiles are filled, onWrong() after tapping a tile that
   * needs a different colour.
   */
  constructor(canvas, { onPaint, onWrong }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onPaint = onPaint;
    this.onWrong = onWrong;
    this.pointers = new Map();
    this.glyphs = new Map();
    this.level = null;
    new ResizeObserver(() => this.resize()).observe(canvas);
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, (e) => this.up(e));
    }
    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const { x, y } = this.at(e);
      this.zoomAt(x, y, Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });
  }

  /** level: {n, pal, grid: Uint8Array}; done: Uint8Array of 0/1, changed in place. */
  open(level, done, { roomy }) {
    this.level = level;
    this.done = done;
    this.roomy = roomy; // youngest size: fat brush, no zooming by accident
    this.colour = -1;
    this.left = level.pal.map((_, c) => {
      let count = 0;
      for (let i = 0; i < done.length; i++) if (level.grid[i] === c && !done[i]) count++;
      return count;
    });
    this.popped = new Map();
    this.wobble = null;
    this.target = null;
    this.waveAt = 0;
    this.locked = false;
    this.pointers.clear();
    this.mode = null;
    this.zoomed = false;
    this.resize();
  }

  close() { this.level = null; }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.w = w;
    this.h = h;
    if (!this.level) return;
    this.fit = (Math.min(w, h) - 16) / this.level.n;
    this.most = Math.max(this.fit, 54);
    if (!this.zoomed) this.cell = this.fit;
    this.cell = clamp(this.cell, this.fit, this.most);
    this.settle();
    this.draw();
  }

  /** Keep the picture on screen: centred when it fits, otherwise edge to edge. */
  settle() {
    const size = this.cell * this.level.n;
    const keep = (pos, room) => size + 16 <= room ? (room - size) / 2 : clamp(pos, room - size - 8, 8);
    this.x = keep(this.x || 0, this.w);
    this.y = keep(this.y || 0, this.h);
    this.zoomed = this.cell > this.fit * 1.02;
  }

  zoomAt(px, py, factor) {
    if (!this.level || this.locked || this.roomy) return;
    const cell = clamp(this.cell * factor, this.fit, this.most);
    const k = cell / this.cell;
    this.x = px - (px - this.x) * k;
    this.y = py - (py - this.y) * k;
    this.cell = cell;
    this.settle();
    this.draw();
  }

  zoomBy(factor) { this.zoomAt(this.w / 2, this.h / 2, factor); }

  fitView() { this.cell = this.fit; this.settle(); this.draw(); }

  /** Where the whole picture sits, in page-independent canvas pixels. */
  rect() { return { x: this.x, y: this.y, size: this.cell * this.level.n }; }

  select(colour) {
    this.colour = colour;
    this.litAt = performance.now();
    this.target = null;
    this.draw();
  }

  /** Point out one tile that still needs the chosen colour. */
  hint() {
    const { n, grid } = this.level;
    const cx = (this.w / 2 - this.x) / this.cell, cy = (this.h / 2 - this.y) / this.cell;
    let best = -1, bestGap = Infinity;
    for (let i = 0; i < grid.length; i++) {
      if (this.done[i] || grid[i] !== this.colour) continue;
      const gap = Math.hypot(i % n + 0.5 - cx, Math.floor(i / n) + 0.5 - cy);
      if (gap < bestGap) { best = i; bestGap = gap; }
    }
    if (best < 0) return;
    if (this.cell < 26 && !this.roomy) this.cell = Math.min(34, this.most);
    if (this.cell > this.fit) {
      this.x = this.w / 2 - (best % n + 0.5) * this.cell;
      this.y = this.h / 2 - (Math.floor(best / n) + 0.5) * this.cell;
    }
    this.settle();
    this.target = { i: best, at: performance.now() };
    this.draw();
  }

  /** Every tile hops in turn. Resolves when the last one lands. */
  wave() {
    this.locked = true;
    this.colour = -1;
    this.fitView();
    if (calm.matches) return Promise.resolve();
    this.waveAt = performance.now();
    this.draw();
    return new Promise((done) => setTimeout(() => { this.waveAt = 0; this.draw(); done(); }, 1500));
  }

  // ---- touch -------------------------------------------------------------

  /** Where an event happened, in canvas pixels. */
  at(e) {
    const box = this.canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }

  down(e) {
    if (!this.level || this.locked || (e.pointerType === 'mouse' && e.button)) return;
    try { this.canvas.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const { x, y } = this.at(e);
    const p = { x, y, x0: x, y0: y };
    this.pointers.set(e.pointerId, p);
    if (this.roomy) {
      p.hit = this.paint(p, p) > 0;
      return;
    }
    if (this.pointers.size === 1) {
      p.hit = this.paint(p, p) > 0;
      // With the picture zoomed in, a drag that starts off the lit tiles moves it.
      this.mode = p.hit || !this.zoomed ? 'paint' : 'pan';
    } else {
      this.mode = 'pinch';
      this.pinch = null;
    }
  }

  move(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p || !this.level || this.locked) return;
    const from = { x: p.x, y: p.y };
    Object.assign(p, this.at(e));
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 9) p.moved = true;
    if (this.roomy || this.mode === 'paint') {
      if (this.paint(from, p)) p.hit = true;
    } else if (this.mode === 'pan') {
      if (!p.moved) return;
      this.x += p.x - from.x;
      this.y += p.y - from.y;
      this.settle();
      this.draw();
    } else if (this.mode === 'pinch') {
      const [a, b] = this.pointers.values();
      if (!b) return;
      const now = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(Math.hypot(a.x - b.x, a.y - b.y), 1) };
      if (this.pinch) {
        this.x += now.x - this.pinch.x;
        this.y += now.y - this.pinch.y;
        this.zoomAt(now.x, now.y, now.gap / this.pinch.gap);
      }
      this.pinch = now;
    }
  }

  up(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p) return;
    this.pointers.delete(e.pointerId);
    if (!this.level || this.locked) return;
    if (e.type === 'pointerup' && !p.hit && !p.moved && (this.roomy || this.mode !== 'pinch')) {
      const i = this.tileAt(p.x, p.y);
      if (i >= 0 && !this.done[i] && this.level.grid[i] !== this.colour) {
        this.wobble = { i, at: performance.now() };
        this.draw();
        this.onWrong();
      }
    }
    this.pinch = null;
    // After a pinch, a finger left on the glass must not start painting.
    if (this.pointers.size === 0) this.mode = null;
    else if (this.mode === 'pinch' && this.pointers.size === 1) this.mode = 'rest';
  }

  tileAt(px, py) {
    const { n } = this.level;
    const col = Math.floor((px - this.x) / this.cell), row = Math.floor((py - this.y) / this.cell);
    return col < 0 || row < 0 || col >= n || row >= n ? -1 : row * n + col;
  }

  /** Fill every lit tile touched on the way from a to b. Returns how many. */
  paint(a, b) {
    if (this.colour < 0) return 0;
    const { n, grid } = this.level, c = this.cell;
    // Fingers are bigger than small tiles, so allow a near miss.
    const reach = this.roomy ? c * 0.7 : clamp(15 - c / 2, 2, 9);
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(c / 2, 4)) || 1;
    let count = 0;
    for (let s = 0; s <= steps; s++) {
      const px = a.x + (b.x - a.x) * s / steps - this.x, py = a.y + (b.y - a.y) * s / steps - this.y;
      const c0 = Math.max(Math.floor((px - reach) / c), 0), c1 = Math.min(Math.floor((px + reach) / c), n - 1);
      const r0 = Math.max(Math.floor((py - reach) / c), 0), r1 = Math.min(Math.floor((py + reach) / c), n - 1);
      for (let r = r0; r <= r1; r++) {
        for (let q = c0; q <= c1; q++) {
          const i = r * n + q;
          if (this.done[i] || grid[i] !== this.colour) continue;
          this.done[i] = 1;
          this.popped.set(i, performance.now());
          if (this.target?.i === i) this.target = null;
          count++;
        }
      }
    }
    if (count) {
      this.left[this.colour] -= count;
      this.draw();
      this.onPaint(count);
    }
    return count;
  }

  // ---- drawing -----------------------------------------------------------

  draw() {
    this.frame ??= requestAnimationFrame((now) => {
      this.frame = null;
      if (this.level && this.w && this.render(now)) this.draw();
    });
  }

  /** Numbers are drawn once and reused, which keeps big pictures quick. */
  glyph(number, colour, bold) {
    const size = Math.max(Math.round(this.cell * this.dpr), 1);
    if (this.glyphSize !== size) { this.glyphs.clear(); this.glyphSize = size; }
    const key = number + colour;
    let made = this.glyphs.get(key);
    if (!made) {
      made = document.createElement('canvas');
      made.width = made.height = size;
      const g = made.getContext('2d');
      g.font = `${bold ? 800 : 600} ${size * (number > 9 ? 0.5 : 0.58)}px Grandstander, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = colour;
      g.fillText(number, size / 2, size * 0.55);
      this.glyphs.set(key, made);
    }
    return made;
  }

  /** Draw one frame. Returns true while something is still moving. */
  render(now) {
    const { ctx, dpr, cell: c, x: ox, y: oy } = this, { n, grid, pal } = this.level;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.fillStyle = GROUT;
    ctx.fillRect(ox - 3, oy - 3, c * n + 6, c * n + 6);
    const gap = c > 16 ? 1 : c > 9 ? 0.5 : 0.25;
    const numbers = c >= 10.5;
    const still = calm.matches;
    const c0 = clamp(Math.floor(-ox / c), 0, n - 1), c1 = clamp(Math.floor((this.w - ox) / c), 0, n - 1);
    const r0 = clamp(Math.floor(-oy / c), 0, n - 1), r1 = clamp(Math.floor((this.h - oy) / c), 0, n - 1);
    let moving = false;
    const hopping = [];

    const tile = (i, lift = 0, scale = 1, turn = 0) => {
      const cx = ox + (i % n + 0.5) * c, cy = oy + (Math.floor(i / n) + 0.5) * c - lift;
      const s = c * scale - gap * 2, half = s / 2, k = grid[i];
      const lit = !this.done[i] && k === this.colour;
      if (turn) { ctx.save(); ctx.translate(cx, cy); ctx.rotate(turn); ctx.translate(-cx, -cy); }
      if (this.done[i]) {
        ctx.fillStyle = '#' + pal[k];
        ctx.fillRect(cx - half, cy - half, s, s);
        if (c > 9) { // a glazed edge
          const edge = Math.max(c * 0.07, 1);
          ctx.fillStyle = 'rgba(255,255,255,.28)';
          ctx.fillRect(cx - half, cy - half, s, edge);
          ctx.fillStyle = 'rgba(20,30,70,.14)';
          ctx.fillRect(cx - half, cy + half - edge, s, edge);
        }
      } else {
        ctx.fillStyle = lit ? LIT_EDGE : BLANK;
        ctx.fillRect(cx - half, cy - half, s, s);
        if (lit) {
          const rim = c > 14 ? 1.5 : 0.5;
          ctx.fillStyle = LIT;
          ctx.fillRect(cx - half + rim, cy - half + rim, s - rim * 2, s - rim * 2);
        }
        if (numbers) ctx.drawImage(this.glyph(k + 1, lit ? INK : NUMBER, lit), cx - c * scale / 2, cy - c * scale / 2, c * scale, c * scale);
      }
      if (turn) ctx.restore();
    };

    for (let r = r0; r <= r1; r++) {
      for (let q = c0; q <= c1; q++) {
        const i = r * n + q;
        if (this.waveAt) {
          const t = (now - this.waveAt - (q + r) / (2 * n) * 1000) / 420;
          moving = true;
          if (t > 0 && t < 1) { hopping.push([i, Math.sin(Math.PI * t) * Math.max(c * 0.9, 12), 1.08]); continue; }
        } else if (this.popped.has(i)) {
          const t = still ? 1 : (now - this.popped.get(i)) / 260;
          if (t < 1) { hopping.push([i, 0, 0.55 + 0.45 * pop(t)]); moving = true; continue; }
          this.popped.delete(i);
        } else if (this.wobble?.i === i) {
          const t = still ? 1 : (now - this.wobble.at) / 380;
          if (t < 1) { hopping.push([i, 0, 1, Math.sin(t * 18) * 0.22 * (1 - t)]); moving = true; continue; }
          this.wobble = null;
        } else if (!this.done[i] && grid[i] === this.colour && !still) {
          // Choosing a colour lights its tiles in a quick sweep.
          const t = (now - this.litAt - (q + n - r) * 220 / n) / 220;
          if (t < 1) { hopping.push([i, 0, 0.7 + 0.3 * pop(clamp(t, 0, 1))]); moving = true; continue; }
        }
        tile(i);
      }
    }
    for (const args of hopping) tile(...args);

    // Ring the hinted tile, and the last few of a colour so they are easy to find.
    const ring = (i, strength) => {
      const beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(now / 170);
      const s = Math.max(c, 14) * (1.25 + beat * 0.5 * strength);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#e8366f';
      ctx.beginPath();
      ctx.roundRect(ox + (i % n + 0.5) * c - s / 2, oy + (Math.floor(i / n) + 0.5) * c - s / 2, s, s, s * 0.18);
      ctx.stroke();
      moving ||= !still;
    };
    if (this.target && now - this.target.at < 6000) ring(this.target.i, 1.6);
    else if (this.colour >= 0 && this.left[this.colour] <= 5) {
      for (let i = 0; i < grid.length; i++) if (!this.done[i] && grid[i] === this.colour) ring(i, 0.7);
    }
    return moving;
  }
}
