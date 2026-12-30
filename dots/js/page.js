// The page of dots: drawing it, and joining the dots by dragging or tapping.
// The page is 1000 wide and 1000 high, whatever size it is on the screen.

const make = (name, attributes = {}, parent) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  parent?.append(el);
  return el;
};
const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/** The dots of a picture as { x, y }. */
export const dotsOf = ({ path, dots }) => dots.map((i) => ({ x: path[i * 2], y: path[i * 2 + 1] }));

/** The outline from one dot to the next, as a smooth SVG path. */
function curve({ path, dots }, k) {
  const total = path.length / 2, from = dots[k], to = dots[k + 1] ?? total;
  const at = (i) => [path[i % total * 2], path[i % total * 2 + 1]];
  let d = `M${at(from)}`;
  for (let i = from + 1; i < to; i++) {
    const [x, y] = at(i), [nx, ny] = at(i + 1);
    d += `Q${x},${y} ${i + 1 === to ? [nx, ny] : [(x + nx) / 2, (y + ny) / 2]}`;
  }
  return to === from + 1 ? `${d}L${at(to)}` : d;
}

export class Page {
  /** onJoin(k) as dot k is reached, onWrong(k) when another dot is tapped, onDone() when the outline is closed. */
  constructor(holder, { onJoin, onWrong, onDone }) {
    Object.assign(this, { onJoin, onWrong, onDone, fingers: new Map() });
    this.svg = make('svg', { viewBox: '0 0 1000 1000', role: 'group', 'aria-label': 'Dots' }, holder);
    this.svg.addEventListener('pointerdown', (e) => this.press(e));
    this.svg.addEventListener('pointermove', (e) => this.move(e));
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      this.svg.addEventListener(type, (e) => this.release(e));
    }
  }

  open(picture, labels) {
    this.close();
    Object.assign(this, { picture, r: picture.r, joined: 0, dots: dotsOf(picture) });
    this.lines = make('g', { class: 'lines' }, this.svg);
    this.string = make('line', { class: 'string', visibility: 'hidden' }, this.svg);
    const group = make('g', {}, this.svg);
    this.marks = this.dots.map(({ x, y }, k) => {
      const place = make('g', { transform: `translate(${x} ${y})` }, group);
      const mark = make('g', { class: 'dot', role: 'button', tabindex: 0, 'aria-label': labels[k] }, place);
      make('circle', { class: 'glow', r: this.r * 1.45 }, mark);
      make('circle', { class: 'disc', r: this.r }, mark);
      make('text', { 'font-size': this.r * (labels[k].length > 1 ? 1.12 : 1.4), y: this.r * 0.09 }, mark).textContent = labels[k];
      mark.addEventListener('keydown', (e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        this.touch(k);
      });
      return mark;
    });
  }

  close() {
    this.svg.replaceChildren();
    this.fingers.clear();
    this.picture = null;
  }

  get done() { return !this.picture || this.joined === this.dots.length; }

  /** Make the next dot glow. */
  hint() { this.marks[this.joined]?.classList.add('next'); }

  wiggle(k) {
    const mark = this.marks[k];
    mark.classList.remove('wiggle');
    void mark.getBoundingClientRect(); // restart the animation
    mark.classList.add('wiggle');
  }

  // ---- fingers ----------------------------------------------------------------
  // Every finger counts, so a hand resting on the screen does not stop the game.

  where(e) {
    const box = this.svg.getBoundingClientRect();
    return { x: (e.clientX - box.x) / box.width * 1000, y: (e.clientY - box.y) / box.height * 1000, unit: 1000 / box.width };
  }

  press(e) {
    if (e.button || this.done) return;
    this.svg.setPointerCapture(e.pointerId);
    const at = this.where(e);
    this.fingers.set(e.pointerId, at);
    // Small fingers miss, so a dot can be touched a little way outside its edge.
    const reach = Math.max(this.r * 1.5, 30 * at.unit);
    const far = this.dots.map((dot) => apart(dot, at));
    const nearest = far.indexOf(Math.min(...far));
    if (far[nearest] <= reach) {
      const next = this.joined;
      this.touch(far[next] <= reach && far[next] < far[nearest] * 1.25 ? next : nearest);
    }
    this.pull(at);
  }

  touch(k) {
    if (this.done || k < this.joined) return; // one that is already joined
    if (k === this.joined) return this.join();
    this.wiggle(k);
    this.onWrong(k);
  }

  move(e) {
    const from = this.fingers.get(e.pointerId);
    if (!from || this.done) return;
    const to = this.where(e);
    this.fingers.set(e.pointerId, to);
    // Look all along the way, because a quick finger can jump right over a dot between two events.
    const steps = Math.ceil(apart(from, to) / (this.r / 2)) || 1;
    for (let s = 1; s <= steps && !this.done; s++) {
      const at = { x: from.x + (to.x - from.x) * s / steps, y: from.y + (to.y - from.y) * s / steps };
      if (apart(this.dots[this.joined], at) <= this.r * 1.15) this.join();
    }
    this.pull(to);
  }

  release(e) {
    this.fingers.delete(e.pointerId);
    if (!this.fingers.size) this.string?.setAttribute('visibility', 'hidden');
  }

  /** The loose end of the line, from the last dot to the finger. */
  pull({ x, y }) {
    const last = this.dots[this.joined - 1];
    this.string.setAttribute('visibility', last && !this.done ? 'visible' : 'hidden');
    if (last) for (const [key, value] of Object.entries({ x1: last.x, y1: last.y, x2: x, y2: y })) this.string.setAttribute(key, value);
  }

  // ---- joining ----------------------------------------------------------------

  line(k) { make('path', { d: curve(this.picture, k), pathLength: 1 }, this.lines); }

  join() {
    const k = this.joined++;
    this.marks[k].classList.remove('next', 'wiggle');
    this.marks[k].classList.add('joined');
    if (k) this.line(k - 1);
    this.onJoin(k);
    if (!this.done) return;
    this.string.setAttribute('visibility', 'hidden');
    this.line(k); // from the last dot back to the first
    this.onDone();
  }
}
