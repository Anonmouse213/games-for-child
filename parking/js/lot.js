// The car park on the screen: tapping cars, driving them out, and trees around the edge.

import { bays, tree, vehicle } from './draw.js';
import { canLeave, ahead, inTheWay, squares, STEP } from './levels.js';

const PACE = 13; // how quickly cars speed up, in squares
const TOUCH = .15; // how far a car goes past its square before it touches the next one
const upper = (text) => text[0].toUpperCase() + text.slice(1);
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export class Lot {
  /** on: { onLeave(car), onBump(car, blocker), onEmpty() } */
  constructor({ stage, pad, trees }, on) {
    Object.assign(this, { stage, pad, trees, on, level: null, left: [], routes: [], timers: new Set() });
    new ResizeObserver(() => this.plant()).observe(stage);
  }

  open(level, park) {
    this.close();
    Object.assign(this, { level, park, left: [...level.cars] });
    const { n } = level;
    this.pad.style.setProperty('--n', n);
    this.pad.innerHTML = `<svg class="ground" viewBox="0 0 ${n} ${n}" aria-hidden="true">${bays(n)}</svg>`;
    this.buttons = new Map(level.cars.map((car) => [car, this.button(car)]));
    this.pad.append(...this.buttons.values());
    this.plant();
  }

  close() {
    for (const timer of this.timers) clearTimeout(timer);
    this.timers.clear();
    Object.assign(this, { level: null, left: [], routes: [] });
    this.pad.replaceChildren();
  }

  button(car) {
    const across = STEP[car.dir][0] !== 0, w = across ? car.long : 1, h = across ? 1 : car.long;
    const button = document.createElement('button');
    button.className = 'car';
    button.setAttribute('aria-label', `${upper(car.look.name)}, facing ${car.dir}`);
    button.style.cssText = `--x:${car.x};--y:${car.y};--w:${w};--h:${h};--dx:${STEP[car.dir][0]};--dy:${STEP[car.dir][1]}`;
    button.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${vehicle(car)}</svg>`;
    button.onclick = () => this.tap(car);
    return button;
  }

  after(ms, action) {
    const timer = setTimeout(() => { this.timers.delete(timer); action(); }, ms);
    this.timers.add(timer);
  }

  /** When a car may set off, so that it never drives through one still moving out of the way. */
  startFor(route, busyFor) {
    const now = performance.now();
    this.routes = this.routes.filter((other) => other.until > now);
    const wait = Math.max(0, ...this.routes.filter((other) => route.some((square) => other.squares.has(square))).map((other) => other.until - now));
    this.routes.push({ squares: new Set(route), until: now + wait + busyFor });
    return wait;
  }

  tap(car) {
    if (car.moving || !this.left.includes(car)) return;
    this.unhint();
    const { n } = this.level, { blocker, gap } = inTheWay(car, this.left, n);
    const route = [...squares(car), ...ahead(car, n).slice(0, gap)].map(String);
    if (blocker) this.bump(car, blocker, gap, route);
    else this.leave(car, gap, route);
  }

  /** Speeds up all the way, so how far it has gone goes with the square of the time. */
  leave(car, gap, route) {
    const button = this.buttons.get(car), [dx, dy] = STEP[car.dir];
    const from = button.getBoundingClientRect(), stage = document.documentElement.getBoundingClientRect(), size = this.pad.clientWidth / this.level.n;
    const room = { up: from.bottom, down: innerHeight - from.top, left: from.right, right: stage.width - from.left }[car.dir];
    const far = Math.max(room / size + .3, gap + car.long), seconds = (squaresAway) => Math.sqrt(squaresAway / PACE);
    const wait = this.startFor(route, seconds(gap + car.long) * 1000), takes = seconds(far) * 1000;
    this.left.splice(this.left.indexOf(car), 1);
    button.classList.add('leaving');
    button.tabIndex = -1;
    button.animate({ transform: ['none', `translate(${dx * far * size}px, ${dy * far * size}px)`] },
      { duration: takes, delay: wait, easing: 'cubic-bezier(.333, 0, .667, .333)', fill: 'forwards' });
    const last = !this.left.length;
    this.after(wait + takes, () => { button.remove(); if (last) this.on.onEmpty(); });
    this.on.onLeave(car);
  }

  bump(car, blocker, gap, route) {
    const [dx, dy] = STEP[car.dir], size = this.pad.clientWidth / this.level.n, far = (gap + TOUCH) * size;
    const out = Math.sqrt((gap + TOUCH) / PACE) * 1000 + 60, back = 200 + gap * 90;
    const wait = this.startFor(route, out + back), there = `translate(${dx * far}px, ${dy * far}px)`;
    car.moving = true;
    this.buttons.get(car).animate([
      { transform: 'none', easing: 'cubic-bezier(.333, 0, .667, .333)' },
      { transform: there, offset: out / (out + back), easing: 'ease-in-out' },
      { transform: 'none' },
    ], { duration: out + back, delay: wait });
    this.after(wait + out, () => {
      if (!calm.matches) {
        this.buttons.get(blocker).firstChild.animate({ transform: ['none', `translate(${dx * 5}%, ${dy * 5}%) rotate(2deg)`, 'rotate(-2deg)', 'none'] }, { duration: 260 });
      }
      this.on.onBump(car, blocker);
    });
    this.after(wait + out + back, () => { car.moving = false; });
  }

  /** Show a car that can leave: the one at the front of the queue holding up car, if there is one. */
  hint(car) {
    this.unhint();
    if (!this.left.length) return null;
    const { n } = this.level;
    let found = this.left.includes(car) ? car : canLeave(this.left, n)[0];
    for (let next = found; next; next = inTheWay(next, this.left, n).blocker) found = next;
    this.buttons.get(found).classList.add('hint');
    return found;
  }
  unhint() { this.pad.querySelector('.hint')?.classList.remove('hint'); }

  /** Trees go in the wider gaps beside the car park, clear of the squares. */
  plant() {
    this.trees.replaceChildren();
    if (!this.level) return;
    this.trees.classList.toggle('flat', this.park.tree === 'crater');
    const { clientWidth: w, clientHeight: h } = this.stage, pad = this.pad.offsetWidth;
    const upright = h > w, gap = ((upright ? h : w) - pad) / 2, along = upright ? w : h, size = Math.min(gap * .74, 150);
    if (size < 34) return;
    const count = Math.max(2, Math.round(along / (size * 1.45)));
    for (const side of [0, 1]) {
      for (let i = 0; i < count; i++) {
        const spot = document.createElement('div'), odd = (i + side) % 2;
        const near = (i + .5) / count * along, deep = gap * (odd ? .4 : .55), big = size * (odd ? .78 : 1);
        const away = side ? (upright ? h : w) - deep : deep;
        spot.innerHTML = tree(this.park.tree);
        spot.style.cssText = `left:${upright ? near : away}px;top:${upright ? away : near}px;width:${big}px;rotate:${i * 47 + side * 20}deg`;
        this.trees.append(spot);
      }
    }
  }
}
