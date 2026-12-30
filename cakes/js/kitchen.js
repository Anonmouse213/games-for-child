// The mixing bowl, the oven and the freezer, and rubbing with a finger to stir or roll.

import { foodSvg } from './draw.js';
import { flavourOf } from './foods.js';

const page = (inside) => `<svg class="food" viewBox="0 0 1000 1000" stroke-linecap="round" stroke-linejoin="round" style="fill:none;stroke:none;stroke-width:1">${inside}</svg>`;
const SPOTS = [[330, 480], [500, 520], [670, 480], [420, 440], [590, 445]];

export function bowl(food) {
  return page(`<ellipse cx="500" cy="905" rx="290" ry="34" fill="#1d2b5322"/><path d="M130 470C140 720 300 900 420 905H580C700 900 860 720 870 470Z" fill="#ff8d7a"/><path d="M180 640C240 800 340 890 420 905H580C660 890 760 800 820 640 700 720 300 720 180 640Z" fill="#1d2b5312"/><path d="M190 560Q220 690 300 780" stroke="#ffffff90" stroke-width="22"/>
    <ellipse cx="500" cy="470" rx="370" ry="132" fill="#e8705c"/><ellipse cx="500" cy="478" rx="340" ry="112" fill="#fff"/>
    <clipPath id="in-bowl"><ellipse cx="500" cy="478" rx="340" ry="112"/></clipPath>
    <g clip-path="url(#in-bowl)"><g id="lumps">${food.into.map(([key, colour], i) => `<g class="lump" data-lump="${key}" hidden><ellipse cx="${SPOTS[i][0]}" cy="${SPOTS[i][1] + 8}" rx="150" ry="64" fill="#1d2b5316"/><ellipse cx="${SPOTS[i][0]}" cy="${SPOTS[i][1]}" rx="150" ry="62" fill="${key === 'egg' ? '#fdfdf4' : colour}"/>${key === 'egg' ? `<circle cx="${SPOTS[i][0] - 34}" cy="${SPOTS[i][1] - 4}" r="34" fill="${colour}"/><circle cx="${SPOTS[i][0] + 44}" cy="${SPOTS[i][1] + 6}" r="34" fill="${colour}"/>` : ''}</g>`).join('')}</g>
    <g id="batter" opacity="0"><rect y="300" width="1000" height="400" fill="#fff"/><g transform="translate(500 478) scale(1 .33)"><path id="swirl" d="M0 0C40-50 110-20 100 50 90 130-30 160-110 110-210 40-190-120-70-190 80-260 260-190 290-40" stroke="#ffffff80" stroke-width="26"/></g></g></g>
    <g id="spoon" transform="translate(620 470)"><g transform="rotate(24)"><rect x="-17" y="-400" width="34" height="380" rx="17" fill="#d9a566"/><ellipse rx="52" ry="66" fill="#c98f4c"/><ellipse cy="-6" rx="34" ry="46" fill="#b57b3b"/></g></g>`);
}

/** Show the bowl part stirred, from 0 to 1. */
export function stirred(el, food, d, share, turn) {
  const { top } = flavourOf(food, d.flavour);
  el.querySelector('#batter').setAttribute('opacity', Math.min(share * 1.3, 1));
  el.querySelector('#batter rect').setAttribute('fill', top);
  el.querySelector('#swirl').setAttribute('transform', `rotate(${turn})`);
}

const flake = (x, y, size) => `<path transform="translate(${x} ${y}) scale(${size})" d="M0-10V10M-8.700-5L8.700 5M8.700-5L-8.700 5" stroke="#fff" stroke-width="2.500"/>`;

export function oven(cold) {
  const [body, dark, trim] = cold ? ['#bfe3fb', '#e9f7ff', '#8cc4e4'] : ['#ff8d7a', '#4a3a4c', '#e06a57'];
  return page(`<ellipse cx="500" cy="958" rx="420" ry="26" fill="#1d2b5322"/><rect x="100" y="50" width="800" height="900" rx="46" fill="${body}"/><rect x="100" y="50" width="800" height="150" rx="46" fill="#ffffff66"/>
    ${cold ? flake(200, 125, 4) + flake(800, 125, 4) : [200, 800].map((x) => `<circle cx="${x}" cy="125" r="40" fill="#fff"/><path d="M${x} 125V100" stroke="#1d2b53" stroke-width="12"/>`).join('')}
    <circle cx="500" cy="125" r="56" fill="#fff"/><path id="timer" d="M500 125m0-40a40 40 0 1 1-.1 0" pathLength="100" stroke="#ffd93b" stroke-width="18" stroke-dasharray="0 200" stroke-linecap="butt"/>
    <rect x="160" y="235" width="680" height="620" rx="30" fill="${dark}"/><rect id="glow" x="160" y="235" width="680" height="620" rx="30" fill="${cold ? '#8fd0ff' : '#ff9d2e'}" opacity="0"/>
    <path d="M175 800H825" stroke="${cold ? '#a9d5ee' : '#8d7a8c'}" stroke-width="12"/><g id="inside" transform="translate(220 262) scale(.56)"></g>
    <g id="shut"><rect x="140" y="215" width="720" height="660" rx="34" fill="${trim}" fill-opacity=".45" stroke="${trim}" stroke-width="34"/><path d="M230 300L330 260M230 380L430 268" stroke="#ffffff70" stroke-width="18"/><rect x="300" y="180" width="400" height="34" rx="17" fill="#fff"/></g>
    <g id="wide"><path d="M140 860H860L930 985H70Z" fill="${trim}"/><path d="M230 885H770L805 955H195Z" fill="#ffffff55"/></g>`);
}
export const putInside = (el, d, how) => { el.querySelector('#inside').innerHTML = foodSvg(d, { how }); };

/** Rub with a finger, or press Enter, until something is done. onRub(share, x, y, distance), then onDone(). */
export class Rub {
  constructor(el) {
    Object.assign(this, { el, job: null, fingers: new Map() });
    el.addEventListener('pointerdown', (e) => {
      if (e.button || !this.job) return;
      this.fingers.set(e.pointerId, this.at(e));
      try { el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
      this.job.onRub(this.done / this.job.far, ...this.at(e), 0);
    });
    el.addEventListener('pointermove', (e) => {
      const was = this.fingers.get(e.pointerId);
      if (!was || !this.job) return;
      const at = this.at(e), far = Math.hypot(at[0] - was[0], at[1] - was[1]);
      this.fingers.set(e.pointerId, at);
      this.more(Math.min(far, 260), at);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, (e) => this.fingers.delete(e.pointerId));
  }
  at(e) {
    const box = this.el.getBoundingClientRect();
    return [(e.clientX - box.left) / box.width * 1000, (e.clientY - box.top) / box.height * 1000];
  }
  /** job: { far (how much rubbing it takes, 1000 is right across), onRub, onDone }. */
  start(job) { this.job = job; this.done = 0; this.fingers.clear(); }
  stop() { this.job = null; this.fingers.clear(); }
  more(far, at) {
    const { job } = this;
    this.done += far;
    job.onRub(Math.min(this.done / job.far, 1), ...at, far);
    if (this.done < job.far) return;
    this.stop();
    job.onDone();
  }
}
