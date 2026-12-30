// Small drawings: ingredients, toppings and candles. Each is drawn in a box from -50 to 50.

const c = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const e = (x, y, rx, ry, fill, turn = 0) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"${turn ? ` transform="rotate(${turn} ${x} ${y})"` : ''}/>`;
const p = (d, fill, line = '', width = 0) => `<path d="${d}" fill="${fill}"${line ? ` stroke="${line}" stroke-width="${width}"` : ''}/>`;
const l = (d, line, width) => p(d, 'none', line, width);
const r = (x, y, w, h, round, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${fill}"/>`;
const round = (many, draw) => Array.from({ length: many }, (_, i) => `<g transform="rotate(${i * 360 / many})">${draw(i)}</g>`).join('');

export const STAR = 'M0-50L14.700-20.200 47.600-15.500 23.800 7.700 29.400 40.500 0 25-29.400 40.500-23.800 7.700-47.600-15.500-14.700-20.200Z';
export const HEART = 'M0 44C-70-4-48-44-24-44-10-44-2-34 0-26 2-34 10-44 24-44 48-44 70-4 0 44Z';
const CANDLES = ['#ff8fb3', '#6cc1f5', '#ffd23f', '#8fdc9b', '#c3a6f5'];
const shine = (x, y, turn = -30) => e(x, y, 9, 5, '#ffffffa0', turn);

// name, plural, how wide it is on the board (out of 1000), and the drawing. v: a number that varies the colour.
const LIST = {
  // ---- fruit
  strawberry: ['strawberry', 'strawberries', 125, () => p('M0 46C-34 26-44-4-34-20-22-34-8-28 0-24 8-28 22-34 34-20 44-4 34 26 0 46Z', '#f0433a') + [[-18, -4], [0, -8], [18, -4], [-10, 12], [10, 12], [0, 28]].map(([x, y]) => e(x, y, 2.4, 3.8, '#ffe08a')).join('') + p('M0-20C-14-14-28-18-32-28-20-30-14-32-8-32L-4-46H4L8-32C14-32 20-30 32-28 28-18 14-14 0-20Z', '#4cae4f')],
  cherry: ['cherry', 'cherries', 120, () => l('M-16 14C-14-12 0-34 14-42M20 18C22-8 20-28 14-42', '#5b8c3a', 5) + c(-18, 24, 20, '#d9263b') + c(22, 28, 20, '#e8384c') + shine(-24, 16) + shine(16, 20) + p('M14-42C24-54 42-46 44-34 32-30 20-32 14-42Z', '#5cb85f')],
  raspberry: ['raspberry', 'raspberries', 100, () => [[-18, -14], [0, -18], [18, -14], [-24, 2], [-8, 0], [8, 0], [24, 2], [-16, 16], [0, 16], [16, 16], [-8, 30], [8, 30], [0, 40]].map(([x, y], i) => c(x, y, 11.5, i % 2 ? '#e0346b' : '#ee4d80') + c(x - 3, y - 3, 3, '#ffffff70')).join('') + p('M-20-24L-8-26 0-40 8-26 20-24 0-14Z', '#5cb85f')],
  blueberry: ['blueberry', 'blueberries', 85, () => c(0, 0, 38, '#4a62c4') + e(-6, -6, 26, 22, '#6279d8') + p('M0-20L6-10 17-10 9-2 13 9 0 3-13 9-9-2-17-10-6-10Z', '#2d3f94')],
  banana: ['slice of banana', 'slices of banana', 110, () => c(0, 0, 40, '#f5d76a') + c(0, 0, 34, '#fff3c4') + round(3, () => l('M0-4V-17', '#e2c26a', 5)) + round(6, () => c(0, -14, 2.2, '#8a6a3a'))],
  orange: ['slice of orange', 'slices of orange', 125, () => c(0, 0, 44, '#ff9a2e') + c(0, 0, 37, '#fff0d6') + round(8, () => p('M0-6C-14-18-12-32 0-33 12-32 14-18 0-6Z', '#ffb14a'))],
  kiwi: ['slice of kiwi', 'slices of kiwi', 115, () => c(0, 0, 42, '#8a6a43') + c(0, 0, 37, '#8fd14f') + c(0, 0, 27, '#a9e06b') + round(14, () => e(0, -20, 2, 4, '#26331a')) + c(0, 0, 11, '#f3f8dc')],
  pineapple: ['ring of pineapple', 'rings of pineapple', 130, () => p('M0-44A44 44 0 1 0 0 44 44 44 0 1 0 0-44ZM0-15A15 15 0 1 1 0 15 15 15 0 1 1 0-15Z', '#ffd84a') + round(12, () => l('M0-22V-37', '#f0b92c', 4)) + round(12, (i) => (i % 2 ? '' : c(0, -43, 5, '#f0b92c')))],
  // ---- sweets
  cream: ['swirl of cream', 'swirls of cream', 125, () => e(0, 28, 42, 17, '#fff') + e(0, 28, 42, 17, '#f0e6da80') + e(0, 9, 32, 15, '#fffaf2') + e(0, -9, 22, 13, '#fff') + p('M-12-16C-8-34 2-34 6-46 16-32 14-22 12-14Z', '#fffaf2') + l('M-34 32Q0 46 34 30M-26 13Q0 25 26 11M-17-6Q0 3 17-8', '#e3d3c2', 4)],
  button: ['chocolate button', 'chocolate buttons', 95, () => c(0, 3, 40, '#5a3422') + c(0, -2, 40, '#7c4a30') + c(0, -2, 28, '#8d583b') + shine(-14, -16)],
  sweetheart: ['heart', 'hearts', 100, () => p(HEART, '#ff5d8f') + shine(-24, -24)],
  star: ['star', 'stars', 105, () => p(STAR, '#ffd23f', '#f0b31c', 5) + shine(-6, -14)],
  jelly: ['jelly bean', 'jelly beans', 85, (v) => p('M-38 6C-42-18-22-28-4-22 14-16 20-26 32-18 48-6 40 20 18 24-6 28-34 30-38 6Z', ['#ff6f59', '#5cc7b2', '#a879ea', '#ffb52e', '#6cc1f5'][v % 5]) + shine(-20, -8)],
  marshmallow: ['marshmallow', 'marshmallows', 95, (v) => { const [a, b] = [['#ffd3e0', '#ffe9f0'], ['#fff', '#fffaf2'], ['#cfeaff', '#e8f6ff']][v % 3]; return p('M-36-16V20C-36 40 36 40 36 20V-16Z', a) + e(0, -16, 36, 17, b) + l('M-36-14V20C-36 40 36 40 36 20V-14', '#00000014', 3); }],
  flake: ['chocolate flake', 'chocolate flakes', 150, () => `<g transform="rotate(20)">${r(-14, -48, 28, 96, 8, '#7a4a30') + l('M-7-42V42M1-44V38M8-40V43', '#5f3722', 4) + l('M-3-38V30', '#a06a48', 3)}</g>`],
  wafer: ['wafer', 'wafers', 140, () => p('M0 46L-40-30Q0-60 40-30Z', '#f2bd6b', '#d9983f', 5) + l('M-26-36L10 26M-2-44L20 6M26-36L-10 26M2-44L-20 6', '#d9983f', 3.5)],
  lolly: ['lollipop', 'lollipops', 150, () => r(-4, 0, 8, 50, 4, '#fff') + l('M-4 34V46M4 34V46', '#0000001c', 1.500) + c(0, -16, 32, '#ff7fa8') + l('M0-16C6-22 14-14 8-6 0 4-18-4-16-20-12-40 14-42 22-24 26-12 24-2 18 6', '#fff', 6)],
  flower: ['sugar flower', 'sugar flowers', 105, (v) => round(5, () => e(0, -25, 16, 20, ['#c9a5f7', '#ffa3c4', '#8fd0ff'][v % 3])) + c(0, 0, 13, '#ffd23f')],
  // ---- party things
  candle: ['candle', 'candles', 175, (v, lit) => r(-8, -18, 16, 68, 4, CANDLES[v % 5]) + l('M-7 0L7-10M-7 18L7 8M-7 36L7 26', '#ffffffc0', 5) + l('M0-18V-26', '#4a3a30', 3) + (lit ? `<g class="flame">${p('M0-50C12-38 11-24 0-24-11-24-12-38 0-50Z', '#ffb52e') + p('M0-41C6-34 5-26 0-26-5-26-6-34 0-41Z', '#fff2a8')}</g>` : '')],
  flag: ['flag', 'flags', 150, () => r(-22, -48, 6, 98, 3, '#a9744a') + p('M-16-46L38-28-16-10Z', '#ff6f59') + c(-2, -28, 6, '#fff')],
  parasol: ['paper umbrella', 'paper umbrellas', 165, () => `<g transform="rotate(18)">${r(-2.500, -20, 5, 70, 2, '#c99a5b') + p('M-46-8C-38-40-16-48 0-48 16-48 38-40 46-8 36-16 26-16 16-8 8-16-8-16-16-8-26-16-36-16-46-8Z', '#ff8fb3') + p('M-16-8C-14-34-6-46 0-48 6-46 14-34 16-8 8-16-8-16-16-8Z', '#ffe27a')}</g>`],
  crown: ['crown', 'crowns', 170, () => p('M-42 28L-46-22-22 0 0-36 22 0 46-22 42 28Z', '#ffd23f', '#e8ac1b', 4) + c(-46, -24, 6, '#ff6f8f') + c(0, -38, 7, '#6cc1f5') + c(46, -24, 6, '#ff6f8f') + c(0, 14, 7, '#ff6f59') + c(-22, 16, 5, '#5cc7b2') + c(22, 16, 5, '#5cc7b2')],
  bow: ['bow', 'bows', 150, () => p('M0 0C-20-28-46-28-46-14V18C-46 30-20 26 0 4 20 26 46 30 46 18V-14C46-28 20-28 0 0Z', '#a879ea') + l('M-34-8Q-20-6-10 0M34-8Q20-6 10 0', '#7f51c4', 4) + r(-10, -11, 20, 24, 8, '#8c5fd6')],
  butterfly: ['butterfly', 'butterflies', 145, () => [1, -1].map((s) => `<g transform="scale(${s} 1)">${p('M3-4C14-42 46-42 44-16 43 0 22 6 3 2Z', '#6cc1f5') + p('M3 2C22 4 36 14 28 30 20 42 6 26 3 6Z', '#a5dbff') + c(28, -18, 6, '#fff') + l('M2-16Q6-32 16-36', '#4a3a5c', 3)}</g>`).join('') + e(0, 2, 5, 20, '#4a3a5c')],
  // ---- pizza
  tomato: ['slice of tomato', 'slices of tomato', 135, () => c(0, 0, 43, '#e23b2e') + c(0, 0, 36, '#f56a50') + round(3, () => p('M-14-12C-16-28 16-28 14-12 6-6-6-6-14-12Z', '#ffa07a') + e(-6, -18, 2, 4, '#ffe9a8') + e(6, -18, 2, 4, '#ffe9a8'))],
  mushroom: ['mushroom', 'mushrooms', 130, () => p('M-10-2V32C-10 44 10 44 10 32V-2Z', '#f4e6d2', '#c9ac88', 4) + p('M-44 4C-44-52 44-52 44 4 32 14 18 6 10 4H-10C-18 6-32 14-44 4Z', '#f4e6d2', '#c9ac88', 4) + l('M-26-6Q0-22 26-6', '#d8bf9e', 4)],
  pepper: ['ring of pepper', 'rings of pepper', 135, (v) => p('M0-40C12-50 40-44 38-18 46-4 38 34 16 34 8 44-8 44-16 34-38 34-46-4-38-18-40-44-12-50 0-40Z', 'none', ['#4fb551', '#ffb52e', '#e8443a'][v % 3], 12)],
  olive: ['olive', 'olives', 85, () => p('M0-36A34 36 0 1 0 0 36 34 36 0 1 0 0-36ZM0-14A13 14 0 1 1 0 14 13 14 0 1 1 0-14Z', '#4a4458') + shine(-20, -16)],
  basil: ['basil leaf', 'basil leaves', 120, () => p('M0 46C-40 20-38-22 0-48 38-22 40 20 0 46Z', '#4fae4f') + l('M0 44V-30M0 18L-18 4M0 18L18 4M0-4L-15-16M0-4L15-16', '#357f3a', 3.5)],
  onion: ['ring of onion', 'rings of onion', 120, () => p('M0-40A40 40 0 1 0 0 40 40 40 0 1 0 0-40', 'none', '#c77bc4', 7) + c(0, 0, 32, '#ffffff00') + p('M0-31A31 31 0 1 0 0 31 31 31 0 1 0 0-31', 'none', '#f1dcf2', 9)],
  broccoli: ['piece of broccoli', 'pieces of broccoli', 125, () => p('M-9 0L-12 38C-12 48 12 48 12 38L9 0Z', '#9ccb6a') + [[-24, -4], [24, -4], [-14, -22], [14, -22], [0, -6], [0, -32]].map(([x, y], i) => c(x, y, 17, i % 2 ? '#3f9a46' : '#4cae52')).join('')],
  mozzarella: ['slice of cheese', 'slices of cheese', 140, () => p('M-40-6C-42-34-18-44 4-40 30-40 46-20 42 4 44 30 18 44-4 40-30 42-44 20-40-6Z', '#fff6d8', '#f1dfae', 4) + e(-12, -14, 9, 6, '#fffdf2')],
  // ---- into the bowl
  flour: ['flour', '', 0, () => p('M-30-38H30L36 44H-36Z', '#f4ead8', '#cdb48c', 4) + p('M-30-38Q0-50 30-38L32-24H-32Z', '#fff') + r(-22, -8, 44, 30, 5, '#6cc1f5') + l('M0 18V0M0 8L-9 0M0 8L9 0M0 16L-10 8M0 16L10 8', '#fff', 4)],
  egg: ['eggs', '', 0, () => e(12, 8, 24, 32, '#f3cfa4') + e(-14, 10, 26, 34, '#ffe3c2') + shine(-22, -6)],
  milk: ['milk', '', 0, () => p('M-24-16L-14-34V-46H14V-34L24-16V46H-24Z', '#fff', '#a9c9dd', 4) + r(-16, -50, 32, 11, 4, '#4a9df2') + r(-22, -2, 44, 28, 0, '#bfe3fb') + p('M-8 18C-8 8 0 4 0-2 0 4 8 8 8 18Z', '#fff')],
  butter: ['butter', '', 0, () => p('M-44 6L-28-16H44L28 6Z', '#ffeb9a') + r(-44, 6, 72, 26, 3, '#ffd95c') + p('M28 6L44-16V10L28 32Z', '#f0c23f') + l('M-20 6V32M4 6V32', '#f0c23f', 3)],
  sugar: ['sugar', '', 0, () => p('M-30-22H30V34C30 46-30 46-30 34Z', '#ffffffe0', '#a9c9dd', 4) + r(-34, -38, 68, 17, 6, '#ff8fb3') + [[-16, -6], [4, -10], [18, 2], [-8, 10], [10, 20], [-18, 24]].map(([x, y]) => r(x - 5, y - 5, 10, 10, 2, '#e3eef6')).join('')],
  water: ['water', '', 0, () => p('M-30-34H26L22 44H-24Z', '#e8f7ff', '#8cc4e4', 4) + p('M-27-10Q-12-18 0-10T24-10L20 41H-22Z', '#8fd0ff') + l('M26-22C46-24 46 12 24 12', '#8cc4e4', 6)],
  oil: ['olive oil', '', 0, () => p('M-9-48H9V-28C22-18 24-8 24 4V46H-24V4C-24-8-22-18-9-28Z', '#c9cf4b', '#949a2a', 4) + r(-11, -50, 22, 10, 3, '#8a6a43') + e(0, 18, 12, 15, '#6f8f3a')],
  salt: ['salt', '', 0, () => p('M-22-24H22L30 46H-30Z', '#fff', '#a9b8c9', 4) + p('M-22-24C-22-54 22-54 22-24Z', '#c3d0dd') + c(-8, -36, 3, '#5d6b7d') + c(8, -36, 3, '#5d6b7d') + c(0, -42, 3, '#5d6b7d') + l('M7 0C-10-8-14 6 0 10 14 14 8 28-8 21', '#6d8bb0', 5)],
  pot: ['cream', '', 0, () => p('M-34-20H34L26 44H-26Z', '#fff', '#a9c9dd', 4) + e(0, -20, 34, 12, '#fff6e2') + p('M-14-22C-12-34 2-32 4-44 14-34 12-26 12-20Z', '#fffdf6', '#ecdcc0', 3) + p('M-30 4H30L28 22H-28Z', '#6cc1f5')],
  // ---- flavours
  vanilla: ['vanilla', '', 0, () => round(6, () => e(0, -26, 13, 21, '#fff3c4') + l('M0-14V-36', '#efd889', 2.500)) + c(0, 0, 13, '#ffc93b')],
  chocolate: ['chocolate', '', 0, () => r(-38, -42, 76, 84, 8, '#6b3f29') + [[-32, -36], [2, -36], [-32, -10], [2, -10], [-32, 16], [2, 16]].map(([x, y]) => r(x, y, 30, 21, 4, '#8a5638')).join('')],
  mint: ['mint', '', 0, () => `<g transform="translate(-14 6) rotate(-35) scale(.8)">${p('M0 40C-34 16-32-18 0-44 32-18 34 16 0 40Z', '#5fcf9a') + l('M0 40V-28M0 14L-16 2M0 14L16 2', '#2f9a6c', 4)}</g><g transform="translate(18 0) rotate(30) scale(.85)">${p('M0 40C-34 16-32-18 0-44 32-18 34 16 0 40Z', '#7be0b0') + l('M0 40V-28M0 14L-16 2M0 14L16 2', '#2f9a6c', 4)}</g>`],
};

export const topping = (key) => LIST[key][0];
export const several = (key, many) => `${many} ${LIST[key][many === 1 ? 0 : 1]}`;
export const sizeOf = (key) => LIST[key][2];
export const isTopping = (key) => !!LIST[key]?.[2];
export const draw = (key, v = 0, lit = false) => LIST[key][3](v, lit);

export const asImage = (svg) => 'data:image/svg+xml,' + encodeURIComponent(svg);
const frame = (inside) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-54 -54 108 108" stroke-linecap="round" stroke-linejoin="round">${inside}</svg>`;
export const picture = (key) => asImage(frame(draw(key, 0, true)));
export const blobOf = (colour) => asImage(frame(p('M-42 4C-46-22-22-44 4-42 34-42 48-16 42 8 40 34 16 44-8 41-30 40-40 24-42 4Z', colour, '#1d2b5330', 3) + e(-14, -20, 13, 7, '#ffffff80', -30)));
export const shakerOf = (dots) => asImage(frame(p('M-24-14H24L20 46H-20Z', '#ffffffd8', '#8fb3c4', 4) + p('M-24-14C-24-46 24-46 24-14Z', '#a9b8c9') + c(-9, -26, 3, '#fff') + c(9, -26, 3, '#fff') + c(0, -33, 3, '#fff') + `<g transform="translate(0 18)">${dots}</g>`));
