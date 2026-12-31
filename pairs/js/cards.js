// What is on the cards, and how a game is dealt.

import { byId, drawing, NUMBER_WORDS } from '../../tracing/js/glyphs.js';
import * as saved from './saved.js';

const ART = '../colour-tile/img/';

// Colour Tile's characters, leaving out ones that are easy to mix up, such as leopard and tiger.
export const CHARACTERS = [
  ['fox', 'c-fox', 'foxes'], ['cat', 'c-cat-face'], ['dog', 'c-dog-face'], ['rabbit', 'c-rabbit-face'], ['cow', 'c-cow-face'],
  ['pig', 'c-pig-face'], ['horse', 'c-horse-face'], ['frog', 'c-frog'], ['duck', 'c-duck'], ['owl', 'c-owl'],
  ['penguin', 'c-penguin'], ['elephant', 'c-elephant'], ['lion', 'c-lion'], ['zebra', 'c-zebra'], ['giraffe', 'c-giraffe'],
  ['monkey', 'c-monkey-face'], ['panda', 'c-panda'], ['koala', 'c-koala'], ['octopus', 'c-octopus', 'octopuses'], ['crab', 'c-crab'],
  ['turtle', 'c-turtle'], ['snail', 'c-snail'], ['bee', 'c-honeybee'], ['butterfly', 'c-butterfly', 'butterflies'],
  ['ladybird', 'c-lady-beetle'], ['unicorn', 'c-unicorn'], ['robot', 'c-robot'], ['rocket', 'c-rocket'],
  ['snowman', 'c-snowman', 'snowmen'], ['whale', 'c-spouting-whale'], ['hedgehog', 'c-hedgehog'], ['mouse', 'c-mouse-face', 'mice'],
  ['dolphin', 'c-dolphin'], ['flamingo', 'c-flamingo'], ['dinosaur', 'c-t-rex'],
].map(([name, id, many = name + 's']) => ({ name, many, src: `${ART}${id}-hero.webp` }));
export const PICTURES = CHARACTERS.map((c) => c.src);

/** How many go in each row, so that things to count sit in a neat pattern. */
const ROWS = [[], [1], [2], [1, 2], [2, 2], [2, 1, 2], [2, 2, 2], [2, 3, 2], [3, 2, 3], [3, 3, 3], [3, 4, 3]];

export function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

const image = (src) => `<img src="${src}" alt="" draggable="false">`;
// Letters sit on writing lines, because c and C differ only in size.
const written = (id) => {
  const glyph = byId.get(id);
  return `<span class="paper">${drawing({ ...glyph, set: { line: 13, bottom: 145 } })}</span>`;
};

// Each kind of game makes the two cards of a pair. `label` is for screen readers and `say` is spoken when the card turns.
// `look` is how long two cards that do not match stay up, and `found` is spoken for a pair.
export const SETS = [
  {
    key: 'pictures', title: 'Pictures', look: 1300, sample: 'fox',
    all: CHARACTERS.map((c) => c.name),
    pair(name) {
      const { src } = CHARACTERS.find((c) => c.name === name);
      const card = { html: image(src), label: name, say: name };
      return { cards: [card, card], found: name };
    },
  },
  {
    key: 'letters', title: 'Letters', look: 1600, sample: 'A',
    all: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'],
    pair(letter) {
      const small = letter.toLowerCase();
      return {
        cards: [{ html: written(letter), label: `capital ${letter}`, say: letter }, { html: written(small), label: `small ${letter}`, say: letter }],
        found: `Capital ${letter}, small ${letter}`,
      };
    },
  },
  {
    key: 'numbers', title: 'Numbers', look: 2300, sample: '3',
    all: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
    // The thing to count changes every game, so she has to count and cannot just remember that ducks go with 3.
    pair(number, thing) {
      const count = Number(number), { src, name, many } = thing;
      const rows = ROWS[count].map((across) => `<span>${image(src).repeat(across)}</span>`).join('');
      const words = `${NUMBER_WORDS[count]} ${count === 1 ? name : many}`;
      return {
        cards: [
          { html: drawing(byId.get(number)), label: NUMBER_WORDS[count], say: NUMBER_WORDS[count] },
          // Not spoken, as that would give the answer away.
          { html: `<span class="count" style="--wide:${Math.max(...ROWS[count], ROWS[count].length)}">${rows}</span>`, label: `${many} to count` },
        ],
        found: words,
      };
    },
  },
];

export const SIZES = [4, 6, 8, 12, 16, 20];

/** The next few things to play with. All of them come up before any comes round again. */
function nextFew(set, many) {
  let bag = saved.setting('bag-' + set.key, []).filter((id) => set.all.includes(id));
  if (bag.length < many) bag = [...bag, ...shuffle(set.all.filter((id) => !bag.includes(id)))];
  saved.setSetting('bag-' + set.key, bag.slice(many));
  return bag.slice(0, many);
}

export function deal(set, size) {
  const things = shuffle([...CHARACTERS]);
  return shuffle(nextFew(set, size / 2).flatMap((id, i) => {
    const { cards, found } = set.pair(id, things[i]);
    return cards.map((card) => ({ ...card, id, found }));
  }));
}

/** Rows and columns that make the cards as big as they can be. */
export function arrange(size, width, height, gap) {
  let best = { side: 0 };
  for (let across = 1; across <= size; across++) {
    if (size % across) continue;
    const down = size / across;
    const side = Math.floor(Math.min((width - gap * (across - 1)) / across, (height - gap * (down - 1)) / down));
    if (side > best.side) best = { side, across };
  }
  return best;
}
