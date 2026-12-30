// Things to choose from, all shown at once so a finger on one always picks it up.
// Some are dragged or tapped onto the board. Others, like icing, stay chosen once tapped.

export class Tray {
  /** onLift(), onGive(thing, x, y): dropped at x and y on the screen, or tapped with neither. */
  constructor(el, on) {
    Object.assign(this, { el, on, things: [], drags: new Map(), chosen: null });
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      document.addEventListener(type, (e) => this.drags.get(e.pointerId)?.[type](e));
    }
    new ResizeObserver(() => this.fit()).observe(el);
  }

  /** things: { name, src, wide (when carried, in pixels), stays (chosen, not carried) }. */
  open(things) {
    this.letGo();
    this.things = things;
    this.chosen = null;
    this.el.replaceChildren(...things.map((thing) => {
      const el = document.createElement('button');
      el.className = 'pick';
      el.setAttribute('aria-label', thing.name);
      el.innerHTML = `<img alt="" draggable="false" src="${thing.src}">`;
      el.addEventListener('pointerdown', (e) => this.grab(e, thing, el));
      el.addEventListener('click', (e) => { if (e.detail === 0) this.on.onGive(thing, undefined, undefined, true); }); // the keyboard
      return el;
    }));
    this.fit();
  }

  choose(thing) {
    this.chosen = thing;
    this.things.forEach((one, i) => this.el.children[i].setAttribute('aria-pressed', one === thing));
  }
  take(thing) { this.el.children[this.things.indexOf(thing)].classList.add('gone'); }
  letGo() { for (const drag of [...this.drags.values()]) drag.pointercancel(); }

  fit() {
    const { clientWidth: w, clientHeight: h } = this.el, many = this.things.length;
    if (!w || !h || !many) return;
    let side = 0, best = 1;
    for (let across = 1; across <= many; across++) {
      const size = Math.min(w / across, h / Math.ceil(many / across), 130);
      if (size > side + 0.5) { side = size; best = across; }
    }
    this.el.style.cssText = `--side:${Math.floor(side)}px;--across:${best}`;
  }

  grab(e, thing, el) {
    if (e.button || this.drags.has(e.pointerId)) return;
    const raise = e.pointerType === 'mouse' ? 0 : 22; // above the finger, so it can be seen
    let copy = null;
    const end = () => {
      this.drags.delete(e.pointerId);
      copy?.remove();
    };
    this.drags.set(e.pointerId, {
      pointermove: (at) => {
        if (thing.stays) return;
        if (!copy) {
          if (Math.hypot(at.clientX - e.clientX, at.clientY - e.clientY) < 8) return;
          copy = new Image();
          copy.className = 'carried';
          copy.src = thing.src;
          copy.style.width = `${thing.wide?.() ?? el.clientWidth}px`;
          document.querySelector('#play').append(copy);
        }
        copy.style.left = `${at.clientX}px`;
        copy.style.top = `${at.clientY - raise}px`;
      },
      pointerup: (at) => {
        end();
        if (copy) this.on.onGive(thing, at.clientX, at.clientY - raise); else this.on.onGive(thing);
      },
      pointercancel: end,
      lostpointercapture: end,
    });
    el.setPointerCapture(e.pointerId);
    this.on.onLift();
  }
}
