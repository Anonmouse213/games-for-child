// Draws the vehicles and trees, all seen from above. One square of the car park is 1 across.

const INK = '#1d2b53';
const box = (x, y, w, h, round, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}" ${more}/>`;
const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;

const wheels = (...rows) => rows.map((y) => box(.05, y, .16, .34, .06, INK) + box(.79, y, .16, .34, .06, INK)).join('');
const lamps = dot(.27, .16, .075, '#fff3b0') + dot(.73, .16, .075, '#fff3b0');
const tail = (y) => box(.2, y, .16, .06, .03, '#ff5a4d') + box(.64, y, .16, .06, .03, '#ff5a4d');
/** The windscreen has eyes looking where the vehicle will go. */
const face = (y) => `<path d="M.24 ${y}Q.5 ${y - .1} .76 ${y}L.72 ${y + .32}H.28Z" fill="#cdeefb"/>`
  + [.375, .625].map((x) => dot(x, y + .13, .115, '#fff') + dot(x, y + .09, .06, INK)).join('');
const arrow = (y, size = 1) => `<path transform="translate(.5 ${y}) scale(${size})" d="M0-.25.25.02H.1V.25H-.1V.02H-.25Z" fill="${INK}" stroke="${INK}" stroke-width=".04" stroke-linejoin="round"/>`;
const body = (length, colour, round = .24) => box(.12, .08, .76, length - .16, round, colour, `stroke="${INK}" stroke-opacity=".28" stroke-width=".035"`);
const roof = (y, h, fill = '#fff', opacity = .5) => box(.22, y, .56, h, .1, fill, `fill-opacity="${opacity}"`);
const rearWindow = '<path d="M.28 1.62H.72L.75 1.76H.25Z" fill="#cdeefb"/>';

const small = (colour, top) => wheels(.36, 1.36) + body(2, colour) + lamps + tail(1.84) + face(.55) + top + rearWindow;
const DRAW = {
  car: ({ colour }) => small(colour, roof(.93, .63) + arrow(1.245)),
  taxi: ({ colour }) => small(colour, roof(.93, .63) + arrow(1.18, .84)
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => box(.22 + i * .07, i % 2 ? 1.42 : 1.49, .07, .07, 0, INK)).join('')),
  police: ({ colour }) => small(colour, roof(.93, .63, '#fff', 1) + box(.26, .95, .24, .11, .04, '#ff5a4d') + box(.5, .95, .24, .11, .04, '#4db4ff') + arrow(1.32, .84)),
  icecream: ({ colour }) => wheels(.36, 1.36) + body(2, colour, .16) + lamps + tail(1.84) + face(.4)
    + box(.12, .8, .76, .1, 0, '#ff8fc0') + arrow(1.14, .84)
    + '<path d="M.38 1.6H.62L.5 1.84Z" fill="#d99a55"/>' + dot(.5, 1.53, .135, '#ff8fc0') + dot(.5, 1.41, .035, '#e83a35'),
  bus: ({ colour }) => wheels(.42, 2.24) + body(3, colour, .16) + lamps + tail(2.84) + face(.3)
    + roof(.74, 2, '#fff', .45) + [.8, 1.2, 1.6, 2, 2.4].map((y) => box(.14, y, .07, .28, .02, '#cdeefb') + box(.79, y, .07, .28, .02, '#cdeefb')).join('')
    + arrow(1.3, 1.1) + box(.34, 1.85, .32, .24, .05, INK, 'fill-opacity=".18"') + box(.34, 2.25, .32, .24, .05, INK, 'fill-opacity=".18"'),
  truck: ({ colour }) => wheels(.34, 1.74, 2.3) + box(.4, .8, .2, .4, 0, INK) + box(.12, .08, .76, .88, .2, colour, `stroke="${INK}" stroke-opacity=".28" stroke-width=".035"`)
    + lamps + face(.42) + box(.1, 1.06, .8, 1.86, .08, '#fbfcff', `stroke="${INK}" stroke-opacity=".28" stroke-width=".035"`)
    + box(.1, 2.5, .8, .2, 0, colour) + arrow(1.75, 1.3) + tail(2.84),
  fire: ({ colour }) => wheels(.42, 2.24) + body(3, colour, .14) + lamps + tail(2.84) + face(.34)
    + box(.24, .76, .26, .12, .04, '#4db4ff') + box(.5, .76, .26, .12, .04, '#ffd93b') + roof(.98, .62) + arrow(1.29)
    + `<path d="M.36 1.7V2.74M.64 1.7V2.74M.36 1.82H.64M.36 2.02H.64M.36 2.22H.64M.36 2.42H.64M.36 2.62H.64" fill="none" stroke="#fff" stroke-width=".07"/>`,
};
const TURN = { up: () => '', right: (long) => `translate(${long} 0) rotate(90)`, down: (long) => `translate(1 ${long}) rotate(180)`, left: () => 'translate(0 1) rotate(-90)' };

/** A vehicle facing dir, with its top left corner at 0, 0. */
export const vehicle = ({ look, long, dir }) => `<g transform="${TURN[dir](long)}">${DRAW[look.kind](look)}</g>`;

/** A whole car park as a picture, for the first page. */
export const picture = ({ n, cars }) => `<svg class="art" viewBox="0 0 ${n} ${n}" aria-hidden="true">${bays(n)}`
  + cars.map((car) => `<g transform="translate(${car.x} ${car.y})">${vehicle(car)}</g>`).join('') + '</svg>';

/** The ground of the car park, with a small cross where the squares meet. */
export function bays(n) {
  let marks = '';
  for (let y = 1; y < n; y++) for (let x = 1; x < n; x++) marks += `M${x - .1} ${y}h.2M${x} ${y - .1}v.2`;
  return box(0, 0, n, n, .22, '#8b96ae') + `<path d="${marks}" fill="none" stroke="#b9c1d2" stroke-width=".05"/>`;
}

// ---- trees and the like, 100 across -----------------------------------------
const around = (count, make) => Array.from({ length: count }, (_, i) => `<g transform="rotate(${360 / count * i})">${make(i)}</g>`).join('');
const clump = (dark, light, spots = '') => around(7, () => dot(0, -26, 19, dark)) + dot(0, 0, 32, dark)
  + around(5, () => dot(0, -15, 13, light)) + dot(0, 0, 16, light) + spots;
const spots = (colour, r) => [[-20, -18], [14, -27], [27, 6], [-4, 4], [-28, 14], [8, 27]].map(([x, y]) => dot(x, y, r, colour)).join('');
const spiky = (...colours) => colours.map((colour, i) => {
  const size = 46 - i * 14;
  const points = Array.from({ length: 20 }, (_, k) => {
    const r = k % 2 ? size * .72 : size, a = Math.PI / 10 * k + i * .3;
    return `${(Math.sin(a) * r).toFixed(1)} ${(Math.cos(a) * r).toFixed(1)}`;
  });
  return `<path d="M${points.join('L')}Z" fill="${colour}"/>`;
}).join('');
const wedges = (one, two, top) => around(8, (i) => `<path d="M0 0-17.600-42.500Q0-50 17.600-42.500Z" fill="${i % 2 ? one : two}"/>`) + dot(0, 0, 6, top);

const TREES = {
  leafy: () => clump('#5fae5a', '#7cc673'),
  apple: () => clump('#6fae45', '#8cc95c', spots('#f4574b', 5.5)),
  blossom: () => clump('#f59ac0', '#ffbdd6', spots('#fff', 4.5)),
  autumn: () => clump('#e8873a', '#f7aa50', spots('#d9622b', 4)),
  pine: () => spiky('#3f8a55', '#55a267', '#74bb80'),
  snowy: () => spiky('#6fa9a8', '#b5dbe0', '#ffffff'),
  palm: () => around(8, () => '<path d="M0 0Q-15-24 0-47 15-24 0 0Z" fill="#3fa564"/><path d="M0-6V-40" fill="none" stroke="#2f8a50" stroke-width="2"/>') + dot(-5, 3, 6, '#a9744a') + dot(6, 4, 6, '#a9744a') + dot(0, -6, 6, '#8f5f3a'),
  cactus: () => around(10, () => '<path d="M0 0-11-34Q0-46 11-34Z" fill="#58a86c"/><path d="M0-8V-36" fill="none" stroke="#d9f0c8" stroke-width="2.500" stroke-dasharray="1 7"/>') + dot(0, 0, 10, '#ff8fc0') + dot(0, 0, 4, '#ffd93b'),
  parasol: () => wedges('#ff6f59', '#ffffff', '#ffd93b'),
  umbrella: () => wedges('#4d9df0', '#ffe27a', '#ffffff'),
  tent: () => wedges('#a37be8', '#ffd93b', '#ff6f59'),
  crater: () => dot(0, 0, 42, '#a79fcd') + dot(3, 4, 33, '#968dc0') + dot(-20, -20, 6, '#b6aeda'),
};
export const tree = (kind) => `<svg class="tree" viewBox="-50 -50 100 100" aria-hidden="true">${TREES[kind]()}</svg>`;
