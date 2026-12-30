// Draws a whole food, 1000 by 1000, as one SVG: on the board, in the oven, on the shelf and in saved images.
//
// A food is made of parts, back to front. Each part has a body, the outline that icing and
// sprinkles keep to, and shading that goes over the icing.

import { draw, HEART, isTopping, sizeOf, STAR } from './toppings.js';
import { flavourOf, foodOf, paintOf } from './foods.js';

const n = (v) => Math.round(v);
const around = (shape, many = 72) => Array.from({ length: many }, (_, i) => shape(i / many * 2 * Math.PI));
// All of these go round the same way, from -1 to 1 across and down.
const OUTLINES = {
  round: (t) => [Math.cos(t), Math.sin(t)],
  square: (t) => { const x = Math.cos(t), y = Math.sin(t), k = (Math.abs(x) ** 6 + Math.abs(y) ** 6) ** (-1 / 6); return [x * k * (1 + 0.09 * y * k) / 1.09, y * k]; },
  heart: (t) => [Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5],
};
OUTLINES.ring = OUTLINES.round;
const place = (kind, x, y, rx, ry, wave = 0) => around((t) => { const [a, b] = OUTLINES[kind](t), k = 1 + wave * Math.sin(t * 11); return [n(x + a * rx * k), n(y + b * ry * k)]; });
const path = (points) => `M${points.map((one) => one.join(' ')).join('L')}Z`;
const hole = (points) => path([...points].reverse());
const oval = (x, y, rx, ry = rx) => path(place('round', x, y, rx, ry));
const fill = (d, colour, more = '') => `<path d="${d}" fill="${colour}" ${more}/>`;
const line = (d, colour, width, more = '') => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" ${more}/>`;

/** A flat shape made thick: its outline with everything below it, and just the sides that face us. */
function thick(points, h) {
  let sides = '', edge = '', whole = path(points) + path(points.map(([x, y]) => [x, y + h]));
  const right = points.reduce((best, [x], i) => (x > points[best][0] ? i : best), 0);
  points = [...points.slice(right), ...points.slice(0, right)]; // so that the front edge is one line
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length], side = [a, b, [b[0], b[1] + h], [a[0], a[1] + h]];
    if (a[0] === b[0]) return;
    whole += path(b[0] > a[0] ? side : side.reverse());
    if (b[0] < a[0]) { sides += path(side); edge += `${edge ? '' : `M${a[0]} ${a[1]}`}L${b[0]} ${b[1]}`; }
  });
  return { whole, sides, edge };
}

const plate = (y, rx, ry, colour = '#fff') => fill(oval(500, y + 16, rx, ry), '#1d2b5326') + fill(oval(500, y, rx, ry), colour) + line(oval(500, y, rx * 0.88, ry * 0.86), '#cfe3ea', 5);

// ---- each food ------------------------------------------------------------------
// how: 'raw' before cooking, 'plain' when cooked, and nothing for one ready to decorate.

const MAKE = {
  cake(d, { top, side }, how) {
    if (how) {
      const { whole, sides } = thick(place('round', 500, 560, 330, 112), 210);
      return { parts: [{ region: oval(500, 566, 306, 98), body: fill(whole, '#aebccb') + fill(sides, '#1d2b531c') + fill(oval(500, 566, 306, 98), side) + fill(oval(500, 580, 296, 84), top) + (how === 'raw' ? '' : fill('M194 566C200 400 800 400 806 566Q500 690 194 566Z', side) + fill('M206 556C214 402 786 402 794 556Q500 660 206 556Z', top) + line('M330 470Q400 440 470 438', '#ffffff80', 16)), over: '' }] };
    }
    const many = +d.layers, flat = { round: 0.34, square: 0.3, heart: 0.56 }[d.shape], h = [230, 175, 140][many - 1];
    const sizes = [[330], [350, 235], [355, 252, 155]][many - 1], foot = 885 - sizes[0] * flat;
    return { back: plate(foot + 12, 445, sizes[0] * flat + 52), parts: sizes.map((rx, i) => {
      const outline = place(d.shape, 500, foot - h * (i + 1), rx, rx * flat), { whole, sides, edge } = thick(outline, h);
      return { region: whole, body: fill(whole, side) + fill(path(outline), top) + line(edge, '#fff8ea', h * 0.13, `stroke-linecap="butt" transform="translate(0 ${n(h * 0.5)})"`),
        over: fill(sides, '#5a2a0a22') + fill(path(outline), '#ffffff30') + line(edge, '#ffffff80', 7, 'stroke-linecap="butt"') };
    }) };
  },
  cupcake(d, look, how) {
    const paper = caseOf(d, 560, 890, 262, 188);
    if (how) return { back: plate(880, 300, 60), parts: [{ region: oval(500, 560, 262, 60), body: paper + (how === 'raw' ? fill(oval(500, 566, 240, 46), look.top) : dome(look, 262, 400)), over: '' }] };
    const swirl = [[568, 288, 92], [474, 232, 84], [386, 172, 74], [308, 112, 62], [244, 52, 58]];
    const region = swirl.map(([y, rx, ry]) => oval(500, y, rx, ry)).join('');
    return { back: plate(880, 300, 60), parts: [{ region, body: paper + dome(look, 262, 400) + fill(region, '#fffaf0'),
      over: swirl.slice(0, 4).map(([y, rx, ry]) => line(`M${500 - rx * 0.93} ${y + ry * 0.36}Q500 ${y + ry * 1.5} ${500 + rx * 0.93} ${y + ry * 0.2}`, '#5a2a0a22', 13) + line(`M${500 - rx * 0.62} ${y - ry * 0.2}Q${500 - rx * 0.3} ${y + ry * 0.3} ${500 - rx * 0.05} ${y + ry * 0.42}`, '#ffffff70', 13)).join('') }] };
  },
  muffin(d, look, how) {
    const paper = caseOf(d, 590, 890, 250, 185);
    const region = 'M212 600C150 560 190 470 240 440 250 320 370 268 500 268S750 320 760 440C810 470 850 560 788 600 740 640 690 606 640 628 590 648 550 612 500 630 450 648 410 612 360 628 310 640 260 636 212 600Z';
    const bits = [[330, 420], [460, 340], [600, 390], [700, 480], [540, 480], [400, 540], [270, 530], [640, 570], [500, 570]].map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${26 - i % 3 * 4}" ry="${22 - i % 3 * 3}" fill="${look.bits}"/>`).join('');
    if (how === 'raw') return { back: plate(880, 300, 60), parts: [{ region, body: paper + fill(oval(500, 596, 230, 44), look.top) + `<g transform="translate(150 510) scale(.7 .16)">${bits}</g>`, over: '' }] };
    return { back: plate(880, 300, 60), parts: [{ region, body: paper + fill(region, look.side) + `<g transform="translate(35 24) scale(.93 .9)">${fill(region, look.top)}</g>` + bits,
      over: line('M250 560C330 600 420 580 500 594S690 590 750 556', '#5a2a0a22', 16) + line('M330 360Q400 310 480 304', '#ffffff80', 18) }] };
  },
  doughnut(d, look, how) {
    const heart = d.shape === 'heart', y = heart ? 500 : 520, rx = 350, ry = heart ? 320 : 290, open = d.shape === 'ring' || heart;
    const outer = place(d.shape, 500, y, rx, ry), gap = (k) => place(d.shape, 500, y - (heart ? 26 : 8), 98 * k, 80 * k), { whole, sides } = thick(outer, 60);
    const raw = how === 'raw', region = path(place(d.shape, 500, y - 4, rx * 0.88, ry * 0.88, 0.022)) + (open ? hole(gap(1.36)) : '');
    return { back: plate(y + 60, 450, 390), parts: [{ region, body: fill(whole, raw ? '#f3e2bd' : '#cf8f45') + fill(path(outer), raw ? '#fbf0d6' : look.key === 'chocolate' ? look.top : '#e9b368') + (raw ? '' : line(path(place(d.shape, 500, y + 20, rx * 0.985, ry * 0.985)), '#f7d9a0', 12)) + (open ? fill(path(gap(1.16)), raw ? '#ecd8ae' : '#c07f3a') + fill(path(gap(0.86)), '#f4fafb') : ''),
      over: fill(sides, '#5a2a0a14') + line(`M${500 - rx * 0.6} ${y - ry * 0.32}Q${500 - rx * 0.45} ${y - ry * 0.6} ${500 - rx * 0.16} ${y - ry * (heart ? 0.52 : 0.68)}`, '#ffffff90', 20) }] };
  },
  pizza(d, look, how) {
    const ry = d.shape === 'heart' ? 385 : 360, at = (k, wave) => place(d.shape, 500, 500, 420 * k, ry * k, wave), { whole, sides } = thick(at(1, 0.006), 26);
    const done = d.cooked && how !== 'raw', region = path(at(0.84));
    return { back: fill(oval(500, 530, 478, 440), '#1d2b5326') + fill(oval(500, 512, 478, 440), '#c98f55') + line(oval(500, 512, 440, 402), '#b57b43', 6),
      parts: [{ region, body: fill(whole, done ? '#cf8a3c' : '#ecd2a0') + fill(path(at(1, 0.006)), done ? '#e8ab58' : '#f8e6c0') + fill(region, done ? '#f3cf8e' : '#fdf1d8'),
        over: fill(sides, '#5a2a0a1c') + line(region, '#5a2a0a1f', 9) + (done ? at(0.925).filter((_, i) => i % 7 === 2).map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="${20 + i % 3 * 7}" ry="${11 + i % 2 * 5}" fill="#a8642899"/>`).join('') : '') }] };
  },
  icecream(d, look, how) {
    if (how) {
      const { whole, sides } = thick(place('round', 500, 520, 300, 92), 280);
      return { parts: [{ region: oval(500, 526, 276, 78), body: fill(whole, '#8fd0ff') + fill(sides, '#1d2b5318') + fill(oval(500, 526, 276, 78), look.side) + (how === 'raw' ? fill(oval(500, 538, 266, 66), look.top) : [-140, 0, 140].map((x) => fill(oval(500 + x, 500, 120, 92), look.top) + line(`M${430 + x} 470Q${470 + x} 430 ${520 + x} 436`, '#ffffff80', 14)).join('')) + `<path d="${HEART}" transform="translate(500 690) scale(1.3)" fill="#fff"/>`, over: '' }] };
    }
    const flavours = [d.flavour, d.second, d.third].filter((one) => one !== 'none'), many = flavours.length, cup = d.holder === 'cup';
    const spots = [[[500, 440, 200]], [[392, 470, 162], [608, 470, 162]], [[392, 480, 162], [608, 480, 162], [500, 312, 160]]][many - 1];
    const cone = fill('M296 575H704L520 965Q500 990 480 965Z', '#f0b765') + '<g clip-path="url(#ID-cone)">' + [0, 1, 2, 3, 4, 5, 6].map((i) => line(`M${200 + i * 90} 560L${440 + i * 90} 1000M${800 - i * 90} 560L${560 - i * 90} 1000`, '#d3913f', 9)).join('') + '</g>' + fill(path(place('square', 500, 588, 224, 34)), '#e2a24d');
    return {
      defs: '<clipPath id="ID-cone"><path d="M296 575H704L520 965Q500 990 480 965Z"/></clipPath>',
      back: cup ? plate(905, 260, 46) : fill(oval(500, 972, 120, 16), '#1d2b5320'),
      parts: spots.map(([x, y, r], i) => {
        const one = flavourOf(foodOf.get('icecream'), flavours[i]), region = oval(x, y, r) + path(place('round', x, y + r * 0.62, r * 1.06, r * 0.36, 0.035));
        return { region, body: (i || cup ? '' : cone) + fill(region, one.top), over: line(`M${x - r * 0.84} ${y + r * 0.62}Q${x} ${y + r * 1.02} ${x + r * 0.84} ${y + r * 0.6}`, '#5a2a0a20', 15) + line(`M${x - r * 0.62} ${y - r * 0.3}Q${x - r * 0.44} ${y - r * 0.68} ${x - r * 0.04} ${y - r * 0.74}`, '#ffffffa0', 17) };
      }),
      front: cup ? fill('M236 560H764C760 700 660 780 545 800V880H620Q640 905 620 910H380Q360 905 380 880H455V800C340 780 240 700 236 560Z', '#bfe6f7') + line('M300 610C312 690 360 730 420 750', '#ffffffc0', 18) + fill(path(place('square', 500, 566, 290, 24)), '#9fd4ee') : '',
    };
  },
};
const dome = (look, rx, top) => { const d = `M${500 - rx} 566C${500 - rx} ${top} ${500 + rx} ${top} ${500 + rx} 566Q500 640 ${500 - rx} 566Z`; return fill(d, look.side) + `<g transform="translate(30 20) scale(.94)">${fill(d, look.top)}</g>`; };
function caseOf(d, top, foot, wide, narrow) {
  const { colour } = foodOf.get(d.food).rows[0].of.find(({ key }) => key === d.case), many = 9, xs = (w) => Array.from({ length: many + 1 }, (_, i) => n(500 - w + 2 * w * i / many));
  const up = xs(wide), down = xs(narrow);
  return fill(`M${up[0]} ${top}L${down[0]} ${foot - 26}Q500 ${foot + 26} ${down[many]} ${foot - 26}L${up[many]} ${top}Q500 ${top + 90} ${up[0]} ${top}Z`, colour) + fill(oval(500, top, wide, 58), colour) + fill(oval(500, top, wide, 58), '#1d2b5322')
    + up.slice(1, -1).map((x, i) => { const bend = (a) => 1 - ((a - 500) / wide) ** 2; return line(`M${x} ${n(top + 48 * bend(x))}L${down[i + 1]} ${n(foot - 26 + 24 * bend(x))}`, i % 2 ? '#ffffff90' : '#1d2b5326', 11); }).join('');
}

// ---- icing, sprinkles and toppings ------------------------------------------------

export const WIDE = 130; // a line of icing
export const strokePath = (points) => { let d = `M${points[0]} ${points[1]}`; for (let i = 2; i < points.length; i += 2) d += `L${points[i]} ${points[i + 1]}`; return points.length > 2 ? d : d + 'h.1'; };
export function paintSvg(d) {
  const colour = (key) => paintOf(foodOf.get(d.food), key)?.colour;
  return (d.icing ? `<rect width="1000" height="1000" fill="${colour(d.icing)}"/>` : '') + d.strokes.map(({ c, d: points }) => line(strokePath(points), colour(c), WIDE)).join('');
}

// name, colours, how: a line of some length, a dot, or a shape; its width; how many fall at once
export const BITS = {
  rainbow: ['rainbow sprinkles', ['#ff5d8f', '#ffd23f', '#5cc7f5', '#7ddc7a', '#a879ea'], 24, 11, 2],
  chocolate: ['chocolate sprinkles', ['#5a3422', '#7c4a30'], 26, 11, 2],
  stars: ['little stars', ['#ffd23f', '#ff8fb3', '#7cc7f5'], STAR, 0.34, 1],
  hearts: ['little hearts', ['#ff5d8f', '#e8384c', '#ffb3cc'], HEART, 0.32, 1],
  pearls: ['sugar pearls', ['#ffffff', '#dfe8f2', '#ffd3e4'], 0, 22, 1],
  chips: ['chocolate chips', ['#5a3422', '#6f4129'], 0, 27, 1],
  sugar: ['icing sugar', ['#ffffff'], 0, 10, 5],
  cheese: ['grated cheese', ['#ffe08a', '#ffd25a', '#fff0b8'], 44, 14, 2],
  sweetcorn: ['sweetcorn', ['#ffcf33', '#ffdd62'], 0, 26, 1],
  herbs: ['herbs', ['#4f9a45', '#6fb85a'], 13, 9, 3],
};
const turned = (d, x, y, size, angle) => { // a shape's points, moved into place, so that many can share one path
  const cos = Math.cos(angle) * size, sin = Math.sin(angle) * size;
  return d.replace(/(-?\d*\.?\d+)[ ,]?(-?\d*\.?\d+)/g, (_, a, b) => `${n(x + a * cos - b * sin)} ${n(y + a * sin + b * cos)} `);
};
/** A bit is [kind, x, y, v], and v gives both its turn and its colour. */
export function bitsSvg(d) {
  const paths = new Map();
  for (const [kind, x, y, v] of d.bits) {
    const [, colours, how, wide] = BITS[kind], key = `${kind} ${colours[v % colours.length]}`, angle = v * 0.7;
    const melted = kind === 'cheese' && d.cooked;
    const one = typeof how === 'string' ? turned(how, x, y, wide, angle) : how ? `M${n(x - Math.cos(angle) * how / 2)} ${n(y - Math.sin(angle) * how / 2)}l${n(Math.cos(angle) * how)} ${n(Math.sin(angle) * how)}` : `M${x} ${y}h.1`;
    if (!paths.has(key)) paths.set(key, { d: '', solid: typeof how === 'string', wide: melted ? 34 : wide, colour: colours[v % colours.length] });
    paths.get(key).d += one;
  }
  return [...paths.values()].map(({ d: all, solid, wide, colour }) => (solid ? fill(all, colour) : line(all, colour, wide))).join('');
}

export const itemPlace = ({ p, x, y, r }) => `translate(${n(x)} ${n(y)}) rotate(${r}) scale(${sizeOf(p) / 100})`;
export const itemSvg = (item, lit) => `<g transform="${itemPlace(item)}">${draw(item.p, item.v, lit)}</g>`;

// ---- all together -------------------------------------------------------------------

let last = 0;
/** how: 'raw' or 'plain'. lit: candles are burning. */
export function foodSvg(d, { how, lit = false } = {}) {
  const id = `f${++last}`, food = foodOf.get(d.food), { back = '', front = '', defs = '', parts } = MAKE[d.food](d, flavourOf(food, d.flavour), how);
  return `<svg class="food" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" stroke-linecap="round" stroke-linejoin="round" style="fill:none;stroke:none;stroke-width:1">`
    + (`<defs>${defs}${parts.map(({ region }, i) => `<clipPath id="ID-${i}"><path d="${region}"/></clipPath>`).join('')}<g id="ID-paint" class="paint">${paintSvg(d)}</g></defs>${back}<g class="eaten">`
      + parts.map(({ body, over }, i) => `${body}<use href="#ID-paint" clip-path="url(#ID-${i})"/>${over}`).join('')).replaceAll('ID-', `${id}-`)
    + `</g>${front}<g class="eaten"><g class="bits">${bitsSvg(d)}</g><g class="items">${d.items.map((item) => itemSvg(item, lit)).join('')}</g></g></svg>`;
}
/** Where icing and sprinkles can go, as one path. */
export const regionOf = (d) => MAKE[d.food](d, flavourOf(foodOf.get(d.food), d.flavour)).parts.map(({ region }) => region).join('');

/** Only what this version can draw, so that an old or damaged one never stops the game. */
export function usable(d) {
  const food = foodOf.get(d?.food);
  if (!food || !d.id || !['strokes', 'bits', 'items'].every((key) => Array.isArray(d[key]))) return null;
  for (const row of food.rows) if (!row.of.some(({ key }) => key === d[row.key])) d[row.key] = row.of[0].key;
  d.items = d.items.filter((item) => isTopping(item?.p));
  d.bits = d.bits.filter((bit) => BITS[bit?.[0]]);
  d.strokes = d.strokes.filter((stroke) => paintOf(food, stroke?.c) && Array.isArray(stroke.d));
  if (!paintOf(food, d.icing)) d.icing = '';
  return d;
}
