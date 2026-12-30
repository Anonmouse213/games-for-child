// The spaces for the word and the loose letters, and dragging or tapping letters into place.
// A letter changes hands at once and only its picture glides, so none can get stuck on the way.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const middle = (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, side: r.width }; };

export class Table {
  /** onLift() as a letter is picked up, onPlace(letter, left) as one goes in, onMiss() after a wrong one. */
  constructor({ slots, tray }, { onLift, onPlace, onMiss }) {
    Object.assign(this, { slots, tray, onLift, onPlace, onMiss, drags: new Map() });
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      tray.addEventListener(type, (e) => this.drags.get(e.pointerId)?.[type](e));
    }
  }

  open(text, letters, ghosts) {
    this.close();
    this.spaces = [...text].map((letter) => {
      const el = document.createElement('span');
      el.className = ghosts ? 'slot ghost' : 'slot';
      el.innerHTML = `<i>${letter}</i>`;
      return { el, letter, full: false };
    });
    this.tiles = letters.map((letter) => {
      const el = document.createElement('button');
      el.className = 'tile';
      el.textContent = letter;
      el.setAttribute('aria-label', `letter ${letter.toUpperCase()}`);
      const tile = { el, letter, used: false };
      el.addEventListener('pointerdown', (e) => this.grab(e, tile));
      el.addEventListener('click', (e) => { if (e.detail === 0) this.tap(tile); }); // the keyboard
      return tile;
    });
    this.slots.replaceChildren(...this.spaces.map((s) => s.el));
    this.tray.replaceChildren(...this.tiles.map((t) => t.el));
  }

  close() {
    this.drags.clear();
    this.spaces = this.tiles = [];
    this.slots.replaceChildren();
    this.tray.replaceChildren();
  }

  /** The first empty space. */
  get next() { return this.spaces.find((s) => !s.full); }

  /** Show the letter that goes in the next space, and wiggle it. */
  hint() {
    const { next } = this;
    if (!next) return;
    next.el.classList.add('ghost', 'glow');
    const tile = this.tiles.find((t) => !t.used && t.letter === next.letter && !t.held);
    if (tile) this.wiggle(tile);
  }

  wiggle({ el }) {
    for (const tile of this.tiles) tile.el.classList.remove('wiggle'); // only ever one at a time
    void el.offsetWidth; // restart the animation
    el.classList.add('wiggle');
  }

  tap(tile) {
    if (tile.used || !this.next) return;
    if (tile.letter === this.next.letter) return this.place(tile, this.next);
    this.wiggle(tile);
    this.onMiss();
  }

  place(tile, space) {
    const from = tile.el.getBoundingClientRect(), to = space.el.getBoundingClientRect();
    tile.used = space.full = true;
    tile.el.classList.add('used');
    tile.el.disabled = true;
    const put = document.createElement('b');
    put.className = 'tile';
    put.textContent = tile.letter;
    space.el.classList.remove('glow');
    space.el.append(put);
    const start = `translate(${from.x + from.width / 2 - to.x - to.width / 2}px, ${from.y + from.height / 2 - to.y - to.height / 2}px)`;
    if (!calm.matches) put.animate([{ transform: start }, { transform: 'scale(1.12)', offset: .75 }, {}], { duration: 260, easing: 'ease-out' });
    this.onPlace(tile.letter, this.spaces.filter((s) => !s.full).length);
  }

  /** The space a letter was dropped on. A right one close by beats a wrong one that is nearer. */
  under(tile) {
    const at = middle(tile.el);
    const near = this.spaces.filter((s) => !s.full).map((space) => {
      const to = middle(space.el);
      return { space, far: Math.hypot(to.x - at.x, to.y - at.y) };
    }).filter(({ far }) => far < at.side * 1.05).sort((a, b) => a.far - b.far);
    return (near.find(({ space }) => space.letter === tile.letter) ?? near[0])?.space;
  }

  grab(e, tile) {
    if (e.button || tile.used || tile.held || this.drags.has(e.pointerId)) return;
    const { el } = tile;
    // Hold the letter a little above the finger so it can be seen.
    const raise = e.pointerType === 'mouse' ? 0 : 22;
    // It may still be gliding home from last time: carry on from where it is.
    const was = middle(el);
    el.classList.remove('wiggle');
    for (const glide of el.getAnimations()) glide.cancel();
    const home = middle(el), offX = was.x - home.x, offY = was.y - home.y;
    let moved = Math.hypot(offX, offY) > 8, x = offX, y = offY;
    if (moved) el.style.translate = `${x}px ${y}px`;
    const letGo = () => {
      this.drags.delete(e.pointerId);
      tile.held = false;
      el.classList.remove('held');
      el.style.translate = '';
    };
    const back = () => {
      letGo();
      if (moved && !calm.matches) el.animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], { duration: 240, easing: 'ease-out' });
    };
    this.drags.set(e.pointerId, {
      pointermove: (at) => {
        const dx = at.clientX - e.clientX, dy = at.clientY - e.clientY;
        if (!moved && Math.hypot(dx, dy) < 8) return;
        moved = true;
        x = offX + dx;
        y = offY + dy - raise;
        el.style.translate = `${x}px ${y}px`;
      },
      pointerup: () => {
        if (!moved) {
          letGo();
          this.tap(tile);
          return;
        }
        const space = this.under(tile);
        if (space?.letter === tile.letter) {
          this.place(tile, space);
          letGo();
        } else {
          back();
          if (space) this.onMiss();
        }
      },
      pointercancel: back,
      lostpointercapture: back,
    });
    tile.held = true;
    el.classList.add('held');
    el.setPointerCapture(e.pointerId);
    this.onLift();
  }
}
