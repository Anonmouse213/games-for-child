// Every number and letter as the strokes a child writes, in order and in the right direction.
//
// Each stroke is an SVG path down the middle of the line. Capitals and numbers stand between
// y 0 and y 100. Small letters are 50 tall, with tall ones from 0 and tails down to 145.
// A stroke may go back over itself, as in b or n, where the pencil stays on the paper.

const DOT = 'h.01'; // a stroke this short is a tap, for the dots on i and j

const NUMBERS = {
  0: ['M32 0C12 0 2 22 2 50S12 100 32 100 62 78 62 50 52 0 32 0'],
  1: ['M10 0V100'],
  2: ['M4 22C7 8 18 0 32 0 48 0 58 10 58 26 58 48 30 70 4 100H62'],
  3: ['M5 14C12 4 21 0 32 0 48 0 56 10 56 23 56 38 44 47 27 47 46 47 60 57 60 73 60 90 48 100 30 100 17 100 7 95 1 85'],
  4: ['M26 0L2 64H64', 'M44 34V100'],
  5: ['M14 0L10 44C18 38 26 36 34 36 50 36 60 50 60 67 60 86 48 100 30 100 18 100 8 95 2 86', 'M14 0H56'],
  6: ['M50 2C24 12 4 38 4 68 4 88 16 100 33 100 50 100 62 88 62 70 62 53 50 42 34 42 18 42 7 53 4 68'],
  7: ['M2 0H60L22 100'],
  8: ['M55 17C51 5 42 0 32 0 17 0 7 9 7 23 7 37 18 43 32 48 48 54 60 60 60 76 60 91 48 100 32 100 16 100 4 91 4 76 4 60 17 54 32 48 46 43 57 37 57 23 57 20 56 18 55 17'],
  9: ['M58 28C58 10 46 0 31 0 14 0 3 12 3 29S14 57 30 57C46 57 58 46 58 28V100'],
  10: ['M6 0V100', 'M72 0C52 0 42 22 42 50S52 100 72 100 102 78 102 50 92 0 72 0'],
};

const CAPITALS = {
  A: ['M38 0L2 100', 'M38 0L74 100', 'M15 64H61'],
  B: ['M6 0V100', 'M6 0H30C46 0 56 9 56 23S46 47 30 47H6H34C52 47 62 58 62 73S52 100 34 100H6'],
  C: ['M68 20C60 7 50 0 38 0 16 0 2 20 2 50S16 100 38 100C50 100 60 93 68 80'],
  D: ['M6 0V100', 'M6 0H26C52 0 68 19 68 50S52 100 26 100H6'],
  E: ['M6 0V100', 'M6 0H58', 'M6 48H50', 'M6 100H58'],
  F: ['M6 0V100', 'M6 0H58', 'M6 48H50'],
  G: ['M70 20C62 7 52 0 40 0 17 0 2 20 2 50S17 100 40 100C60 100 72 84 72 58H44'],
  H: ['M6 0V100', 'M66 0V100', 'M6 48H66'],
  I: ['M30 0V100', 'M8 0H52', 'M8 100H52'],
  J: ['M46 0V72C46 90 37 100 23 100 11 100 4 92 2 80'],
  K: ['M6 0V100', 'M60 0L8 52L64 100'],
  L: ['M6 0V100H58'],
  M: ['M4 0V100', 'M4 0L42 64L80 0V100'],
  N: ['M6 0V100', 'M6 0L68 100V0'],
  O: ['M42 0C18 0 2 20 2 50S18 100 42 100 82 80 82 50 66 0 42 0'],
  P: ['M6 0V100', 'M6 0H32C50 0 60 11 60 27S50 54 32 54H6'],
  Q: ['M42 0C18 0 2 20 2 50S18 100 42 100 82 80 82 50 66 0 42 0', 'M52 70L84 104'],
  R: ['M6 0V100', 'M6 0H32C50 0 60 10 60 25S50 50 32 50H6', 'M28 50L64 100'],
  S: ['M60 18C54 6 44 0 32 0 16 0 5 10 5 25 5 40 17 45 33 49 50 53 62 60 62 75 62 91 49 100 32 100 18 100 7 94 2 82'],
  T: ['M36 0V100', 'M2 0H70'],
  U: ['M6 0V62C6 86 18 100 37 100S68 86 68 62V0'],
  V: ['M2 0L38 100L74 0'],
  W: ['M2 0L26 100L50 10L74 100L98 0'],
  X: ['M4 0L64 100', 'M64 0L4 100'],
  Y: ['M2 0L36 50', 'M70 0L36 50V100'],
  Z: ['M4 0H62L2 100H64'],
};

const SMALL = {
  a: ['M50 66C46 55 38 50 28 50 12 50 2 60 2 75S12 100 28 100C42 100 50 90 50 75V50V100'],
  b: ['M6 0V100V75C6 60 14 50 28 50S52 60 52 75 44 100 28 100 6 90 6 75'],
  c: ['M50 61C45 53 38 50 29 50 12 50 2 60 2 75S12 100 29 100C38 100 45 97 50 89'],
  d: ['M50 66C46 55 38 50 28 50 12 50 2 60 2 75S12 100 28 100C42 100 50 90 50 75V0V100'],
  e: ['M3 75H53C53 59 43 50 28 50 12 50 2 60 2 75S12 100 29 100C38 100 45 97 51 90'],
  f: ['M40 8C36 2 32 0 27 0 18 0 14 7 14 18V100', 'M0 50H34'],
  g: ['M50 66C46 55 38 50 28 50 12 50 2 60 2 75S12 100 28 100C42 100 50 90 50 75V50V120C50 136 42 145 27 145 16 145 8 141 4 133'],
  h: ['M6 0V100V72C8 58 17 50 28 50 42 50 48 59 48 72V100'],
  i: ['M6 50V100', 'M6 26' + DOT],
  j: ['M26 50V122C26 137 20 145 10 145 5 145 1 143 -2 140', 'M26 26' + DOT],
  k: ['M6 0V100', 'M42 50L8 76L46 100'],
  l: ['M6 0V84C6 95 12 100 22 100'],
  m: ['M6 50V100V70C8 57 15 50 24 50 35 50 40 58 40 70V100V70C42 57 49 50 58 50 69 50 74 58 74 70V100'],
  n: ['M6 50V100V72C8 58 17 50 28 50 42 50 48 59 48 72V100'],
  o: ['M28 50C12 50 2 60 2 75S12 100 28 100 54 90 54 75 44 50 28 50'],
  p: ['M6 50V145V75C6 60 14 50 28 50S52 60 52 75 44 100 28 100 6 90 6 75'],
  q: ['M50 66C46 55 38 50 28 50 12 50 2 60 2 75S12 100 28 100C42 100 50 90 50 75V50V145L62 135'],
  r: ['M6 50V100V72C8 58 16 50 27 50 32 50 36 51 40 54'],
  s: ['M44 59C40 53 33 50 24 50 12 50 4 55 4 63 4 71 13 73 24 75 36 77 46 79 46 87 46 95 36 100 24 100 14 100 5 97 1 90'],
  t: ['M14 20V84C14 95 20 100 31 100', 'M0 50H32'],
  u: ['M6 50V78C6 92 13 100 25 100 38 100 48 91 48 76V50V100'],
  v: ['M2 50L25 100L48 50'],
  w: ['M2 50L20 100L38 54L56 100L74 50'],
  x: ['M4 50L46 100', 'M46 50L4 100'],
  y: ['M2 50L26 100', 'M50 50L4.4 145'],
  z: ['M4 50H44L2 100H46'],
};

// Colour Tile's pictures, with a word whose first sound a child can hear (X is at the end of fox).
const WORDS = {
  A: ['alien', 'c-alien'], B: ['bear', 'c-bear'], C: ['cat', 'c-cat-face'], D: ['dog', 'c-dog-face'],
  E: ['elephant', 'c-elephant'], F: ['frog', 'c-frog'], G: ['gorilla', 'c-gorilla'], H: ['hippo', 'c-hippopotamus'],
  I: ['insect', 'c-lady-beetle'], J: ['jellyfish', 'c-jellyfish'], K: ['kangaroo', 'c-kangaroo'], L: ['lion', 'c-lion'],
  M: ['monkey', 'c-monkey-face'], N: ['night', 'c-full-moon-face'], O: ['octopus', 'c-octopus'], P: ['panda', 'c-panda'],
  Q: ['quokka', 'a-quokka-3'], R: ['rabbit', 'c-rabbit-face'], S: ['snail', 'c-snail'], T: ['tiger', 'c-tiger-face'],
  U: ['unicorn', 'c-unicorn'], V: ['van', 'van'], W: ['whale', 'c-spouting-whale'], X: ['fox', 'c-fox'],
  Y: ['yellow', 'c-front-facing-baby-chick'], Z: ['zebra', 'c-zebra'],
};
const COUNT = [
  ['zero', null], ['one', 'c-sun-with-face'], ['two', 'c-owl'], ['three', 'c-duck'], ['four', 'c-butterfly'], ['five', 'c-crab'],
  ['six', 'c-lady-beetle'], ['seven', 'c-tropical-fish'], ['eight', 'c-honeybee'], ['nine', 'c-turtle'], ['ten', 'c-glowing-star'],
];
export const NUMBER_WORDS = COUNT.map(([word]) => word);

const ART = '../colour-tile/';
const picture = (id) => id && (id === 'van' ? 'van.svg' : id.startsWith('c-') ? `${ART}img/${id}-hero.webp` : `${ART}thumb/${id}.webp`);

const letters = (paths) => Object.entries(paths).map(([id, strokes]) => {
  const name = id.toUpperCase();
  const [word, pic] = WORDS[name];
  return { id, name, word, strokes, picture: picture(pic), photo: pic.startsWith('a-') };
});

// line: how thick the line is; bottom: how far down the longest tail goes.
export const SETS = [
  { key: 'numbers', label: '123', title: 'Numbers', noun: 'number', line: 16, bottom: 100,
    glyphs: COUNT.map(([word, pic], n) => ({ id: String(n), name: word, word, count: n, strokes: NUMBERS[n], picture: picture(pic) })) },
  { key: 'capitals', label: 'ABC', title: 'Capital letters', noun: 'letter', line: 16, bottom: 100, glyphs: letters(CAPITALS) },
  { key: 'small', label: 'abc', title: 'Small letters', noun: 'letter', line: 13, bottom: 145, glyphs: letters(SMALL) },
];
for (const set of SETS) for (const glyph of set.glyphs) glyph.set = set;
export const byId = new Map(SETS.flatMap((set) => set.glyphs).map((glyph) => [glyph.id, glyph]));

const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');

/** Points one unit apart along each stroke, and where the pencil turns straight back (`turns`). */
export function measure(glyph) {
  return glyph.measured ??= glyph.strokes.map((d) => {
    ruler.setAttribute('d', d);
    const length = ruler.getTotalLength();
    const last = Math.round(length);
    const points = Array.from({ length: last + 1 }, (_, i) => {
      const { x, y } = ruler.getPointAtLength(last ? i / last * length : 0);
      return { x, y };
    });
    const turns = [];
    for (let i = 3; i < last - 3; i++) {
      const a = points[i - 3], b = points[i], c = points[i + 3];
      const cos = ((b.x - a.x) * (c.x - b.x) + (b.y - a.y) * (c.y - b.y)) / 9;
      if (cos < -0.3 && i - (turns[turns.length - 1] ?? -9) > 6) turns.push(i);
    }
    return { points, turns };
  });
}

/** Left and right edges of the middle of the lines. */
export function span(glyph) {
  const xs = measure(glyph).flatMap(({ points }) => points.map((p) => p.x));
  return [Math.min(...xs), Math.max(...xs)];
}

/** The number or letter as a little picture: a thick line with dots down the middle. */
export function drawing(glyph, { snug = false } = {}) {
  const { line, bottom } = glyph.set;
  const [left, right] = span(glyph), edge = line / 2 + 1;
  const tall = bottom + 2 * edge, wide = snug ? right - left + 2 * edge : tall;
  const paths = glyph.strokes.map((d) => `<path d="${d}"/>`).join('');
  return `<svg aria-hidden="true" viewBox="${(left + right - wide) / 2} ${-edge} ${wide} ${tall}">
    <g class="line" stroke-width="${line}">${paths}</g><g class="dots" stroke-width="${line * .3}" stroke-dasharray="0 ${line * .7}">${paths}</g></svg>`;
}

/** Words in the same letter shapes that are traced, as fonts often draw a and g differently. */
export function writing(text, { line = 11, gap = 17, bold = -1 } = {}) {
  let x = line / 2;
  const letters = [...text].map((letter, i) => {
    const glyph = byId.get(letter);
    if (!glyph) { x += gap; return ''; }
    const [left, right] = span(glyph), shift = x - left;
    x += right - left + gap;
    return `<g transform="translate(${shift})"${i === bold ? ' class="bold"' : ''}>${glyph.strokes.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  }).join('');
  const deep = [...text].some((letter) => 'gjpqy'.includes(letter)) ? 145 : 100;
  return `<svg aria-hidden="true" viewBox="0 ${-line / 2} ${x - gap + line / 2} ${deep + line}" style="--tall:${(deep + line) / 100}" stroke-width="${line}">${letters}</svg>`;
}
