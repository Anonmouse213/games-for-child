// The stickers to choose from. They come in pages, not a sliding list, so a finger
// on a sticker always picks it up. Drag one onto the picture, or tap it.

export class Tray {
  /** onLift(), onTap(sticker, el), onDrop(sticker, x, y, el) with where its middle is on the screen. */
  constructor(el, on) {
    Object.assign(this, { el, on, stickers: [], first: 0, drags: new Map() });
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      document.addEventListener(type, (e) => this.drags.get(e.pointerId)?.[type](e));
    }
    new ResizeObserver(() => this.draw()).observe(el);
  }

  /** from: the sticker to open at, if not the first. */
  open(stickers, from) {
    this.stickers = stickers;
    this.first = Math.max(stickers.findIndex(({ key }) => key === from), 0);
    this.draw();
  }

  letGo() { for (const drag of [...this.drags.values()]) drag.pointercancel(); }

  get many() { return this.across * this.down; }

  turn(by) {
    const pages = Math.ceil(this.stickers.length / this.many), page = Math.floor(this.first / this.many);
    this.first = ((page + by + pages) % pages) * this.many;
    this.draw();
  }

  draw() {
    const { clientWidth: w, clientHeight: h } = this.el;
    if (!w || !h) return;
    this.letGo();
    const best = Math.min(innerWidth, innerHeight) >= 700 ? 88 : 66;
    this.across = Math.max(Math.floor(w / best), 2);
    this.down = Math.max(Math.floor(h / best), 1);
    this.first = Math.floor(this.first / this.many) * this.many; // the same stickers stay in view after turning the screen
    const side = Math.floor(Math.min(w / this.across, h / this.down));
    this.el.style.cssText = `--side:${side}px;--across:${this.across}`;
    this.el.replaceChildren(...this.stickers.slice(this.first, this.first + this.many).map((sticker) => {
      const el = document.createElement('button');
      el.className = 'pick';
      el.setAttribute('aria-label', `Add ${sticker.name}`);
      el.innerHTML = `<img alt="" draggable="false" src="${sticker.src}">`;
      el.addEventListener('pointerdown', (e) => this.grab(e, sticker, el));
      el.addEventListener('click', (e) => { if (e.detail === 0) this.on.onTap(sticker, el); }); // the keyboard
      return el;
    }));
    this.on.onPages(this.stickers.length > this.many);
  }

  grab(e, sticker, el) {
    if (e.button || this.drags.has(e.pointerId)) return;
    const raise = e.pointerType === 'mouse' ? 0 : 22; // above the finger, so it can be seen
    let copy = null;
    const end = () => {
      this.drags.delete(e.pointerId);
      copy?.remove();
    };
    this.drags.set(e.pointerId, {
      pointermove: (at) => {
        if (!copy) {
          if (Math.hypot(at.clientX - e.clientX, at.clientY - e.clientY) < 8) return;
          copy = document.createElement('img');
          copy.className = 'carried';
          copy.src = sticker.src;
          copy.style.width = this.on.width(sticker) + 'px';
          document.querySelector('#play').append(copy);
        }
        copy.style.left = at.clientX + 'px';
        copy.style.top = at.clientY - raise + 'px';
      },
      pointerup: (at) => {
        end();
        if (copy) this.on.onDrop(sticker, at.clientX, at.clientY - raise);
        else this.on.onTap(sticker, el);
      },
      pointercancel: end,
      lostpointercapture: end,
    });
    el.setPointerCapture(e.pointerId);
    this.on.onLift();
  }
}
