// The table: the board the picture is built on, the loose pieces beside it, and
// dragging pieces from one to the other. A piece dropped near its place snaps in;
// dropped anywhere else it glides back, so none can get lost.

import { cut, KNOB } from './cut.js';

const LIT = '#ffd93b', INK = '#1d2b53';
const SMALLEST = 76; // loose pieces are never drawn smaller than this; the tray scrolls instead
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Table {
  /** onLift() as a piece is picked up, onPlace() as it snaps in, onMiss() after a wrong drop on the board. */
  constructor({ area, stage, canvas, tray, hand }, { onLift, onPlace, onMiss }) {
    Object.assign(this, { area, stage, canvas, tray, hand, onLift, onPlace, onMiss });
    this.ctx = canvas.getContext('2d');
    this.drags = new Map(); // pointer id to the piece it holds
    this.pieces = [];
    this.picture = null;
    new ResizeObserver(() => this.resize()).observe(area);
    for (const type of ['pointermove', 'pointerup', 'pointercancel']) {
      tray.addEventListener(type, (e) => this.drags.get(e.pointerId)?.[type](e));
    }
    tray.addEventListener('wheel', (e) => {
      if (tray.dataset.scroll === 'x' && !e.deltaX) tray.scrollLeft += e.deltaY;
    }, { passive: true });
  }

  /**
   * picture: a square canvas; placed: array of 0/1, changed in place;
   * ghost: how strongly the finished picture shows on the board, 0 to 1;
   * easy: draw the outlines and always light up where a held piece goes.
   */
  open({ picture, n, placed, seed, ghost, easy }) {
    this.close();
    Object.assign(this, { picture, n, placed, ghost, easy, outline: cut(seed, n) });
    this.pieces = placed.map((_, i) => {
      const el = document.createElement('canvas');
      el.className = 'piece';
      const piece = { i, r: Math.floor(i / n), c: i % n, el, misses: 0 };
      el.addEventListener('pointerdown', (e) => this.grab(e, piece));
      return piece;
    });
    this.order = this.pieces.filter((p) => !placed[p.i]);
    for (let i = this.order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    }
    this.resize();
  }

  close() {
    for (const drag of [...this.drags.values()]) drag.stop();
    clearTimeout(this.peeking);
    this.peeking = null;
    this.picture = null;
    this.pieces = [];
    this.hand.replaceChildren();
    this.tray.replaceChildren();
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  // ---- layout -----------------------------------------------------------------

  /** Upright screens have the pieces under the board, wide ones beside it. */
  resize() {
    const { clientWidth: w, clientHeight: h } = this.area;
    if (!w || !h) return;
    this.wide = w > h;
    const room = Math.floor(this.wide ? Math.min(h, w - 190, w * 0.7) : Math.min(w, h - 150, h * 0.74));
    this.area.style.gridTemplate = this.wide ? `minmax(0, 1fr) / ${room}px minmax(0, 1fr)` : `${room}px minmax(0, 1fr) / minmax(0, 1fr)`;
    if (!this.picture) return;
    for (const drag of [...this.drags.values()]) drag.stop();
    const sw = this.stage.clientWidth, sh = this.stage.clientHeight;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(sw * this.dpr);
    this.canvas.height = Math.round(sh * this.dpr);
    this.cell = Math.floor((Math.min(sw, sh) - 20) / this.n);
    this.size = this.cell * this.n;
    this.x = Math.round((sw - this.size) / 2);
    this.y = Math.round((sh - this.size) / 2);
    this.box = this.cell * (1 + 2 * KNOB);
    for (const piece of this.order) this.cutOut(piece);
    this.arrange();
    this.draw();
  }

  /** Where the picture is within the stage. */
  rect() { return { x: this.x, y: this.y, size: this.size }; }

  /** Lay the loose pieces out as large as will fit. */
  arrange() {
    const { tray, order } = this;
    const before = new Map(order.map(({ el }) => [el, el.isConnected && el.getBoundingClientRect()]));
    const style = getComputedStyle(tray);
    const w = tray.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const h = tray.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    let size = Math.floor(this.box);
    while (size > SMALLEST && Math.floor(w / size) * Math.floor(h / size) < order.length) size--;
    const cols = Math.max(1, Math.floor(w / size)), rows = Math.max(1, Math.floor(h / size));
    const scroll = cols * rows >= order.length ? 'none' : this.wide ? 'y' : 'x';
    if (scroll === 'x') size = Math.min(this.box, h / rows);
    if (scroll === 'y') size = Math.min(this.box, w / cols);
    tray.dataset.scroll = scroll;
    tray.style.gridTemplate = scroll === 'x' ? `repeat(${rows}, ${size}px) / none`
      : `none / repeat(${Math.min(cols, order.length) || 1}, ${size}px)`;
    tray.style.gridAutoRows = tray.style.gridAutoColumns = size + 'px';
    this.slots = order.length;
    tray.replaceChildren(...order.map(({ el }) => el));
    for (const { el } of order) {
      const from = before.get(el), to = el.getBoundingClientRect();
      if (!from || calm.matches) continue;
      el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, {}], { duration: 350, easing: 'ease-out' });
    }
  }

  // ---- drawing ----------------------------------------------------------------

  drawPiece(ctx, { r, c }, x, y) {
    const path = this.outline(r, c, this.cell, x, y);
    ctx.save();
    ctx.clip(path);
    ctx.drawImage(this.picture, x, y, this.size, this.size);
    // A light top edge and a dark bottom edge make it look like thick card.
    ctx.lineWidth = 2.5;
    ctx.translate(1, 1);
    ctx.strokeStyle = '#ffffff8c';
    ctx.stroke(path);
    ctx.translate(-2, -2);
    ctx.strokeStyle = '#1d2b534d';
    ctx.stroke(path);
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#1d2b5366';
    ctx.stroke(path);
  }

  cutOut(piece) {
    const { el, r, c } = piece;
    el.width = el.height = Math.ceil(this.box * this.dpr);
    const ctx = el.getContext('2d');
    ctx.scale(this.dpr, this.dpr);
    this.drawPiece(ctx, piece, (KNOB - c) * this.cell, (KNOB - r) * this.cell);
  }

  draw() {
    if (!this.picture) return;
    const { ctx, x, y, size, cell } = this;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = '#c3d3de';
    ctx.fillRect(x - 5, y - 5, size + 10, size + 10);
    ctx.fillStyle = '#fbfdff';
    ctx.fillRect(x, y, size, size);
    ctx.globalAlpha = this.peeking ? 1 : this.ghost;
    ctx.drawImage(this.picture, x, y, size, size);
    ctx.globalAlpha = 1;
    if (this.easy && !this.peeking) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#66758d80';
      for (const { r, c } of this.pieces) ctx.stroke(this.outline(r, c, cell, x, y));
    }
    for (const piece of this.pieces) if (this.placed[piece.i] && !piece.flying) this.drawPiece(ctx, piece, x, y);
    for (const { piece, held } of this.drags.values()) {
      if (!held || !(this.easy || piece.misses > 1)) continue;
      const path = this.outline(piece.r, piece.c, cell, x, y);
      ctx.fillStyle = LIT + '99';
      ctx.fill(path);
      ctx.lineWidth = 3;
      ctx.strokeStyle = INK;
      ctx.stroke(path);
    }
  }

  /** Show the whole picture for a moment. */
  peek() {
    clearTimeout(this.peeking);
    this.peeking = setTimeout(() => { this.peeking = null; this.draw(); }, 1800);
    this.draw();
  }

  // ---- dragging ---------------------------------------------------------------

  grab(e, piece) {
    if (e.button || this.drags.has(e.pointerId) || piece.busy) return;
    piece.landNow?.(); // caught while still gliding back
    const scroll = this.tray.dataset.scroll;
    const touch = e.pointerType !== 'mouse';
    const start = piece.el.getBoundingClientRect();
    const gripX = e.clientX - (start.x + start.width / 2), gripY = e.clientY - (start.y + start.height / 2);
    // Hold small pieces a little above the finger so they can be seen.
    const raise = touch && this.cell < 110 ? this.cell * 0.5 + 20 : 0;
    const shrunk = start.width / this.box;
    const time = calm.matches ? 0 : 140;
    let float = null, x = 0, y = 0;

    const follow = (at) => {
      x = at.clientX - gripX;
      y = at.clientY - gripY - raise;
      float.style.translate = `${x - this.box / 2}px ${y - this.box / 2}px`;
    };
    const lift = (at) => {
      float = document.createElement('canvas');
      float.width = piece.el.width;
      float.height = piece.el.height;
      float.style.width = float.style.height = this.box + 'px';
      float.getContext('2d').drawImage(piece.el, 0, 0);
      this.hand.append(float);
      follow(at);
      float.animate([{ transform: `translateY(${raise}px) scale(${shrunk})` }, { transform: 'none' }], { duration: time, easing: 'ease-out' });
      piece.el.classList.add('held');
      piece.busy = drag.held = true;
      this.draw();
      this.onLift();
    };
    /** Slide the floating piece so its middle is at toX, toY, then remove it. */
    const land = (toX, toY, scale, then) => {
      const mine = float;
      const flight = mine.animate([{}, { translate: `${toX - this.box / 2}px ${toY - this.box / 2}px`, transform: `scale(${scale})` }],
        { duration: calm.matches ? 0 : scale === 1 ? 110 : 260, easing: 'ease-out', fill: 'forwards' });
      piece.landNow = () => { piece.landNow = null; flight.onfinish = null; mine.remove(); then(); };
      flight.onfinish = piece.landNow;
    };
    const finish = (dropped) => {
      this.drags.delete(e.pointerId);
      if (!float) return;
      const board = this.canvas.getBoundingClientRect();
      const left = board.x + this.x, top = board.y + this.y;
      const homeX = left + (piece.c + 0.5) * this.cell, homeY = top + (piece.r + 0.5) * this.cell;
      if (dropped && Math.hypot(x - homeX, y - homeY) < this.cell * (this.n <= 3 ? 0.55 : 0.42)) {
        this.placed[piece.i] = 1;
        this.order = this.order.filter((p) => p !== piece);
        piece.flying = true;
        this.draw();
        land(homeX, homeY, 1, () => { piece.flying = false; this.draw(); });
        // Close the gaps now and then, not after every piece, so pieces do not keep moving.
        if (this.slots > 9 && this.order.length <= this.slots / 2) this.untidy = true;
        this.onPlace();
      } else {
        const over = x > left && x < left + this.size && y > top && y < top + this.size;
        if (dropped && over) { piece.misses++; this.onMiss(); }
        this.draw();
        piece.busy = false;
        const back = piece.el.getBoundingClientRect();
        land(back.x + back.width / 2, back.y + back.height / 2, back.width / this.box, () => piece.el.classList.remove('held'));
      }
      if (this.untidy && !this.drags.size) { this.untidy = false; this.arrange(); }
    };

    const drag = {
      piece,
      held: false,
      pointermove: (at) => {
        if (!float) {
          // In a tray that scrolls, sideways is a scroll and outwards is a lift.
          const dx = Math.abs(at.clientX - e.clientX), dy = Math.abs(at.clientY - e.clientY);
          const [along, out] = scroll === 'x' ? [dx, dy] : [dy, dx];
          if (!(out > 6 && out > along) && Math.hypot(dx, dy) < 24) return;
          lift(at);
        }
        follow(at);
      },
      pointerup: () => {
        if (!float) piece.el.animate([{}, { transform: 'translateY(-8px)' }, {}], { duration: 250 });
        finish(true);
      },
      pointercancel: () => finish(false),
      /** Let go at once: the table is closing or changing size. */
      stop: () => {
        this.drags.delete(e.pointerId);
        float?.remove();
        piece.el.classList.remove('held');
        piece.busy = false;
      },
    };
    this.drags.set(e.pointerId, drag);
    piece.el.setPointerCapture(e.pointerId);
    if (scroll === 'none' || !touch) lift(e);
  }
}
