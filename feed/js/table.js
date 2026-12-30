// The plate, the food below it, and moving food between them by dragging or tapping.
// Food changes places at once and only its picture glides, so none can get stuck on the way.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const cells = (many) => Array.from({ length: many }, () => {
  const cell = document.createElement('span');
  cell.className = 'cell';
  return cell;
});

export class Table {
  /** onLift() as food is picked up, onChange(count) when the amount on the plate changes. */
  constructor({ plate, tray, below }, { onLift, onChange }) {
    Object.assign(this, { plate, tray, below, onLift, onChange, drags: new Map(), locked: false });
    for (const type of ['pointermove', 'pointerup', 'pointercancel', 'lostpointercapture']) {
      document.addEventListener(type, (e) => this.drags.get(e.pointerId)?.[type](e));
    }
  }

  open(picture, name, many) {
    this.close();
    this.places = cells(many);
    this.plate.replaceChildren(...this.places);
    this.foods = cells(many).map((home) => {
      const el = document.createElement('button');
      el.className = 'food';
      el.innerHTML = `<img alt="" draggable="false" src="${picture}">`;
      const food = { el, home, name, given: false };
      label(food);
      el.addEventListener('pointerdown', (e) => this.grab(e, food));
      el.addEventListener('click', (e) => { if (e.detail === 0) this.move(food); }); // the keyboard
      home.append(el);
      return food;
    });
    this.tray.replaceChildren(...this.foods.map((food) => food.home));
    this.locked = false;
  }

  close() {
    this.letGoOfAll();
    this.foods = [];
    this.places = [];
    this.plate.replaceChildren();
    this.tray.replaceChildren();
  }

  get count() { return this.foods.filter((food) => food.given).length; }

  /** Show how much is wanted: some places, then some more in another colour. */
  showPlaces(first = 0, more = 0) {
    this.places.forEach((place, i) => {
      place.classList.toggle('want', i < first + more);
      place.classList.toggle('more', i >= first && i < first + more);
    });
  }

  move(food, from = food.el.getBoundingClientRect()) {
    if (this.locked) return;
    const to = food.given ? food.home : this.places.find((place) => !place.firstChild);
    if (!to) return;
    food.given = !food.given;
    to.append(food.el);
    label(food);
    this.glide(food.el, from);
    this.onChange(this.count);
  }

  /** Slide from where it was to where it is. It must not take a tap meant for food it passes over. */
  glide(el, from) {
    const to = el.getBoundingClientRect(), x = from.x - to.x, y = from.y - to.y;
    if (calm.matches || Math.hypot(x, y) < 2) return;
    el.classList.add('gliding');
    const slide = el.animate([{ transform: `translate(${x}px, ${y}px)` }, {}], { duration: 240, easing: 'ease-out' });
    slide.onfinish = slide.oncancel = () => el.classList.remove('gliding');
  }

  letGoOfAll() { for (const drag of [...this.drags.values()]) drag.back(); }

  grab(e, food) {
    if (e.button || this.locked || food.held || this.drags.has(e.pointerId)) return;
    const { el } = food;
    // Hold the food a little above the finger so it can be seen.
    const raise = e.pointerType === 'mouse' ? 0 : 22;
    let moved = false;
    const letGo = () => {
      const from = el.getBoundingClientRect();
      this.drags.delete(e.pointerId);
      food.held = false;
      el.classList.remove('held');
      el.style.translate = '';
      return from;
    };
    const back = () => this.glide(el, letGo());
    this.drags.set(e.pointerId, {
      back,
      pointermove: (at) => {
        const x = at.clientX - e.clientX, y = at.clientY - e.clientY;
        if (!moved && Math.hypot(x, y) < 8) return;
        moved = true;
        el.style.translate = `${x}px ${y - raise}px`;
      },
      pointerup: () => {
        const at = el.getBoundingClientRect(), edge = this.below.getBoundingClientRect();
        const x = at.x + at.width / 2, y = at.y + at.height / 2;
        // Anywhere outside the panel the food comes from counts as giving it.
        const giving = !(x > edge.left && x < edge.right && y > edge.top && y < edge.bottom);
        if (moved && giving === food.given) return back();
        this.move(food, letGo());
      },
      pointercancel: back,
      lostpointercapture: back,
    });
    food.held = true;
    el.classList.add('held');
    el.setPointerCapture(e.pointerId);
    this.onLift();
  }

  /** Send the food on the plate into the animal's mouth, one at a time. */
  async eat(mouth, onBite) {
    const { foods } = this;
    for (const place of this.places) {
      const el = place.firstChild;
      if (!el) continue;
      const from = el.getBoundingClientRect(), to = mouth();
      const x = to.x - from.x - from.width / 2, y = to.y - from.y - from.height / 2;
      el.classList.add('gliding');
      el.animate([{}, { transform: `translate(${x}px, ${y}px) scale(.2)`, opacity: 1, offset: .95 }, { transform: `translate(${x}px, ${y}px) scale(0)`, opacity: 0 }], { duration: 340, easing: 'ease-in', fill: 'forwards' });
      await pause(230);
      if (this.foods !== foods) return;
      onBite();
    }
    await pause(400);
  }

  /** Clear the plate and fill the tray again. */
  refill() {
    this.showPlaces();
    for (const food of this.foods) {
      for (const old of food.el.getAnimations()) old.cancel();
      food.el.classList.remove('gliding');
      if (!food.given) continue;
      food.given = false;
      food.home.append(food.el);
      label(food);
      if (!calm.matches) food.el.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: .7 }, {}], { duration: 350 });
    }
    this.locked = false;
  }
}

function label({ el, name, given }) { el.setAttribute('aria-label', given ? `Take back ${name}` : `Give ${name}`); }
