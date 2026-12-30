// The words, easiest first in each set, and the pictures that go with them.
// Only pictures a child would call by that word are used, and only words that are spelt with small letters.

const ART = '../colour-tile/img/';
const LISTS = [
  ['three', 'Words with 3 letters', { cat: 'cat-face', dog: 'dog-face', pig: 'pig-face', sun: 'sun-with-face', fox: 'fox', hen: 'chicken', bat: 'bat', bug: 'lady-beetle', bee: 'honeybee', cow: 'cow-face', owl: 'owl' }],
  ['four', 'Words with 4 letters', { frog: 'frog', duck: 'duck', fish: 'tropical-fish', crab: 'crab', moon: 'full-moon-face', star: 'glowing-star', lion: 'lion', wolf: 'wolf', swan: 'swan', bear: 'bear', deer: 'deer', seal: 'seal' }],
  ['five', 'Words with 5 letters', { tiger: 'tiger-face', panda: 'panda', robot: 'robot', zebra: 'zebra', snail: 'snail', shark: 'shark', sheep: 'ewe', camel: 'camel', koala: 'koala', horse: 'horse-face', mouse: 'mouse-face', whale: 'spouting-whale' }],
  ['six', 'Words with 6 letters', { rabbit: 'rabbit-face', rocket: 'rocket', parrot: 'parrot', planet: 'ringed-planet', dragon: 'dragon-face', monkey: 'monkey-face', turtle: 'turtle', badger: 'badger' }],
];

export const SETS = LISTS.map(([key, title, list]) => {
  const set = { key, title };
  set.words = Object.entries(list).map(([text, picture]) => ({ text, set, picture: `${ART}c-${picture}-hero.webp` }));
  return set;
});
export const byText = new Map(SETS.flatMap((set) => set.words).map((word) => [word.text, word]));

export function shuffle(list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** The letters to choose from, never already in the right order, with some that are not needed. */
export function lettersFor(text, extra) {
  const others = shuffle([...'abcdefghijklmnopqrstuvwxyz'].filter((letter) => !text.includes(letter))).slice(0, extra);
  let letters;
  do letters = shuffle([...text, ...others]); while (letters.join('').startsWith(text));
  return letters;
}
