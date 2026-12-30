// The outline and the shapes: dragging, turning, and working out what fits.
//
// With lines shown, a shape goes only where its own lines are. With just the outside edge shown,
// it may go anywhere it fits, because there is often more than one way to fill a picture.

import { covers, KINDS, MARGIN, shapeAt, sizeOf } from './pictures.js';

const REACH = 0.85; // how close is close enough, in units
const TAP = 8;

const looksSame = (kind, a, b) => (a - b) % KINDS[kind].same === 0;
const shuffle = (list) => list.map((one) => [Math.random(), one]).sort(([a], [b]) => a - b).map(([, one]) => one);

export class Table {
  /** onLift(), onTurn(piece), onPlace(piece), onAway(), onMiss(piece, onlyNeedsTurning), onTap(piece). */
  constructor({ stage, board, tray }, on) {
    Object.assign(this, { stage, board, tray, on, pieces: [], drags: new Map(), locked: true });
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      document.addEventListener(type, (e) => this.drags.get(e.pointerId)?.[type](e));
    }
    new ResizeObserver(() => this.layout()).observe(stage);
  }

  /** level 0: lines, and shapes already turned. 1: lines. 2: just the outside edge. */
  open(picture, level) {
    this.close();
    Object.assign(this, { picture, level, locked: false, inside: new Set(picture.slots.flatMap(covers)) });
    this.board.innerHTML = `<svg class="art" viewBox="${-MARGIN} ${-MARGIN} ${picture.w + 2 * MARGIN} ${picture.h + 2 * MARGIN}">`
      + picture.slots.map((slot) => shapeAt(slot, 'class="edge"')).join('') + picture.slots.map((slot) => shapeAt(slot, 'class="fill"')).join('')
      + (level < 2 ? picture.slots.map((slot) => shapeAt(slot, 'class="line"')).join('') : '') + '<g class="hint"></g></svg>';
    this.pieces = shuffle(picture.slots).map(({ kind, turn, colour }) => {
      const { same } = KINDS[kind];
      const piece = { kind, colour, turn: level && same > 1 ? turn + 1 + Math.floor(Math.random() * (same - 1)) : turn, at: null };
      piece.el = this.element(piece);
      return piece;
    });
    this.stage.append(...this.pieces.map((piece) => piece.el));
    this.layout();
  }

  close() {
    this.letGoOfAll();
    for (const { el } of this.pieces) el.remove();
    this.pieces = [];
    this.board.replaceChildren();
    this.locked = true;
  }

  element(piece) {
    const { name, w, h, path } = KINDS[piece.kind], el = document.createElement('button');
    el.className = 'piece';
    el.setAttribute('aria-label', name);
    el.innerHTML = `<svg class="art" viewBox="0 0 ${w} ${h}"><path class="tile" style="--c:${piece.colour}" d="${path}"/></svg><i></i>`;
    el.addEventListener('pointerdown', (e) => this.grab(e, piece));
    el.addEventListener('click', (e) => { if (e.detail === 0 && !this.locked) this.byKeyboard(piece); });
    return el;
  }

  // ---- where things are -----------------------------------------------------------

  layout() {
    if (!this.pieces.length) return;
    this.letGoOfAll();
    const outer = this.stage.getBoundingClientRect(), { picture: { w, h }, pieces } = this;
    const inner = (el) => { const box = el.getBoundingClientRect(); return { x: box.x - outer.x, y: box.y - outer.y, w: box.width, h: box.height }; };
    const board = inner(this.board), tray = inner(this.tray);
    if (!board.w || !tray.w) return;
    const unit = this.unit = Math.min(board.w / (w + 2 * MARGIN), board.h / (h + 2 * MARGIN), 125);
    this.corner = { x: board.x + (board.w - w * unit) / 2, y: board.y + (board.h - h * unit) / 2 };
    this.board.firstChild.style.width = `${(w + 2 * MARGIN) * unit}px`;

    // Shapes wait in rows, all made smaller by the same amount so that big ones still look big.
    const longest = Math.max(...pieces.map(({ kind }) => KINDS[kind].w)), many = pieces.length;
    let best = { side: 0 };
    for (let across = 1; across <= many; across++) {
      const down = Math.ceil(many / across), side = Math.min(tray.w / across, tray.h / down);
      if (side > best.side) best = { side, across, down };
    }
    const { across, down } = best, cell = { w: Math.min(tray.w / across, best.side * 1.5), h: Math.min(tray.h / down, best.side * 1.5) };
    this.small = Math.min(1, best.side * 0.88 / (longest * unit));
    pieces.forEach((piece, i) => {
      const row = Math.floor(i / across), inRow = row === down - 1 ? many - row * across : across;
      piece.home = { x: tray.x + tray.w / 2 + (i % across - (inRow - 1) / 2) * cell.w, y: tray.y + tray.h / 2 + (row - (down - 1) / 2) * cell.h };
      const { w: wide, h: high } = KINDS[piece.kind], touch = Math.min(cell.w, cell.h) / this.small;
      piece.el.style.width = `${wide * unit}px`;
      piece.el.style.height = `${high * unit}px`;
      piece.el.lastChild.style.cssText = `width:${touch}px;height:${touch}px`; // the whole space round it can be touched
      this.settle(piece);
    });
  }

  put({ el, turn }, x, y, scale) {
    Object.assign(el.style, { left: `${x}px`, top: `${y}px`, rotate: `${turn * 90}deg`, scale });
  }
  centre({ kind, at, turn }) {
    const [w, h] = sizeOf(kind, turn);
    return { x: this.corner.x + (at.x + w / 2) * this.unit, y: this.corner.y + (at.y + h / 2) * this.unit };
  }
  /** Put a shape where it belongs: in the picture, or back with the others. */
  settle(piece) {
    const { x, y } = piece.at ? this.centre(piece) : piece.home;
    this.put(piece, x, y, piece.at ? 1 : this.small);
    piece.el.classList.toggle('placed', !!piece.at);
    piece.el.classList.toggle('fixed', !!piece.at && this.level < 2);
  }

  /** The same, but on the way it passes over other shapes and must not take a tap meant for them. */
  goBack(piece) {
    this.settle(piece);
    piece.el.classList.add('gliding');
    setTimeout(() => piece.el.classList.remove('gliding'), 230);
  }

  // ---- what fits --------------------------------------------------------------------

  get done() { return this.pieces.every((piece) => piece.at); }

  /** Places this shape could go, turned as it is, or turned any way at all. */
  spaces(piece, anyWay = false) {
    const { kind, turn } = piece, others = this.pieces.filter((one) => one !== piece && one.at);
    if (this.level < 2) {
      return this.picture.slots.filter((slot) => slot.kind === kind && (anyWay || looksSame(kind, slot.turn, turn))
        && !others.some(({ at }) => at.x === slot.x && at.y === slot.y));
    }
    const taken = new Set(others.flatMap((one) => covers({ ...one, ...one.at }))), found = [];
    for (let t = 0; t < (anyWay ? KINDS[kind].same : 1); t++) {
      const [w, h] = sizeOf(kind, turn + t);
      for (let x = 0; x <= this.picture.w - w; x++) for (let y = 0; y <= this.picture.h - h; y++) {
        const space = { kind, x, y, turn: turn + t };
        if (covers(space).every((spot) => this.inside.has(spot) && !taken.has(spot))) found.push(space);
      }
    }
    return found;
  }

  /** The nearest of some spaces to a point on the stage, if near enough. */
  nearest(spaces, x, y) {
    let best = null, gap = REACH;
    for (const space of spaces) {
      const [w, h] = sizeOf(space.kind, space.turn);
      const far = Math.hypot((x - this.corner.x) / this.unit - space.x - w / 2, (y - this.corner.y) / this.unit - space.y - h / 2);
      if (far < gap) { best = space; gap = far; }
    }
    return best;
  }

  // ---- touch --------------------------------------------------------------------------

  grab(e, piece) {
    if (e.button || this.locked || piece.held || this.drags.has(e.pointerId)) return;
    const box = this.stage.getBoundingClientRect(), { el } = piece, stuck = piece.at && this.level < 2;
    const start = piece.at ? this.centre(piece) : piece.home, scale = piece.at ? 1 : this.small;
    // Keep the same part of the shape under the finger as it grows, and lift it so it can be seen.
    const dx = (start.x - (e.clientX - box.x)) / scale, dy = (start.y - (e.clientY - box.y)) / scale - (e.pointerType === 'mouse' ? 0 : 22);
    let moved = false, x = 0, y = 0;
    const end = () => {
      this.drags.delete(e.pointerId);
      piece.held = false;
      el.classList.remove('held');
    };
    const back = () => { end(); this.goBack(piece); };
    piece.held = true;
    this.drags.set(e.pointerId, {
      pointermove: (at) => {
        if (stuck || !moved && Math.hypot(at.clientX - e.clientX, at.clientY - e.clientY) < TAP) return;
        moved = true;
        el.classList.add('held');
        x = at.clientX - box.x + dx;
        y = at.clientY - box.y + dy;
        this.put(piece, x, y, 1);
      },
      pointerup: () => {
        end();
        if (moved) this.drop(piece, x, y); else this.tap(piece);
      },
      pointercancel: back,
      lostpointercapture: back,
    });
    el.setPointerCapture(e.pointerId);
    this.clearHint();
    this.on.onLift();
  }

  drop(piece, x, y) {
    const space = this.nearest(this.spaces(piece), x, y);
    if (space) return this.place(piece, space);
    const turned = this.nearest(this.spaces(piece, true), x, y), was = piece.at;
    piece.at = null;
    this.goBack(piece);
    if (was && !turned) this.on.onAway(); else this.on.onMiss(piece, !!turned);
  }

  place(piece, { x, y }) {
    piece.at = { x, y };
    this.settle(piece);
    this.on.onPlace(piece);
  }

  tap(piece) {
    if (piece.at && this.level < 2) return this.on.onTap(piece);
    if (piece.at) {
      piece.at = null;
      this.goBack(piece);
      return this.on.onAway();
    }
    if (!this.level) { this.hint(piece); return this.on.onTap(piece); }
    piece.turn++;
    this.settle(piece);
    this.on.onTurn(piece);
  }

  /** With the keyboard, a shape that fits goes in, and one that does not is turned. */
  byKeyboard(piece) {
    this.clearHint();
    const spaces = this.spaces(piece), own = spaces.find((space) => this.picture.slots.some((slot) => slot.kind === space.kind && slot.x === space.x && slot.y === space.y && looksSame(slot.kind, slot.turn, space.turn)));
    if (piece.at || !own) this.tap(piece); else this.place(piece, own);
  }

  letGoOfAll() { for (const drag of [...this.drags.values()]) drag.pointercancel(); }

  // ---- help ------------------------------------------------------------------------------

  /** Show where a shape could go, or wobble one that is in the way. */
  hint(piece = null) {
    this.clearHint();
    void this.stage.offsetWidth; // so that the same shape can wobble again
    const taken = new Set(this.pieces.filter((one) => one.at).flatMap((one) => covers({ ...one, ...one.at })));
    const open = this.picture.slots.filter((slot) => covers(slot).every((spot) => !taken.has(spot)));
    const free = this.pieces.filter((one) => !one.at && !one.held);
    const next = (piece ? [piece] : free).find((one) => open.some((slot) => slot.kind === one.kind));
    if (next) {
      const slot = open.find(({ kind, turn }) => kind === next.kind && looksSame(kind, turn, next.turn)) ?? open.find(({ kind }) => kind === next.kind);
      this.board.querySelector('.hint').innerHTML = shapeAt(slot, `style="--c:${next.colour}"`);
      next.el.classList.add('wobble');
      return;
    }
    const inTheWay = this.pieces.find((one) => one.at && !this.picture.slots.some((slot) => slot.kind === one.kind && slot.x === one.at.x && slot.y === one.at.y && looksSame(one.kind, slot.turn, one.turn)));
    inTheWay?.el.classList.add('wobble');
  }
  clearHint() {
    this.board.querySelector('.hint')?.replaceChildren();
    for (const { el } of this.pieces) el.classList.remove('wobble');
  }

  /** The shapes as they are in the picture now. */
  get slots() { return this.pieces.map(({ kind, colour, turn, at }) => ({ kind, colour, turn, ...at })); }
}
