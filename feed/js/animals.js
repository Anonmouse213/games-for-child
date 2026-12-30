// The animals, what each one eats, and how much they ask for.
// mouth: where the food goes, as a share of the picture from its left and top.

const LIST = [
  ['panda', 'panda', 'apple', ['apple', 'apples'], [.5, .68]],
  ['rabbit', 'rabbit-face', 'carrot', ['carrot', 'carrots'], [.5, .74]],
  ['monkey', 'monkey-face', 'banana', ['banana', 'bananas'], [.5, .66]],
  ['mouse', 'mouse-face', 'cheese', ['piece of cheese', 'pieces of cheese'], [.5, .78]],
  ['dog', 'dog-face', 'bone', ['bone', 'bones'], [.5, .7]],
  ['elephant', 'elephant', 'melon', ['slice of melon', 'slices of melon'], [.2, .6]],
  ['cat', 'cat-face', 'fish', ['fish', 'fish'], [.5, .66]],
  ['bear', 'bear', 'honey', ['pot of honey', 'pots of honey'], [.5, .74]],
  ['parrot', 'parrot', 'cherry', ['cherry', 'cherries'], [.16, .3]],
  ['giraffe', 'giraffe', 'leaf', ['leaf', 'leaves'], [.2, .18]],
  ['chipmunk', 'chipmunk', 'acorn', ['acorn', 'acorns'], [.24, .4]],
  ['hedgehog', 'hedgehog', 'strawberry', ['strawberry', 'strawberries'], [.18, .68]],
];
export const ANIMALS = LIST.map(([name, picture, food, words, mouth]) => ({
  name, words, mouth, picture: `../colour-tile/img/c-${picture}-hero.webp`, food: `img/${food}.svg`,
}));
export const byName = new Map(ANIMALS.map((animal) => [animal.name, animal]));

export const MOST = 10; // the plate has two rows of five
export const ORDERS = 3; // how often each animal asks before it is full

const between = (from, to) => from + Math.floor(Math.random() * (to - from + 1));

/** What an animal asks for, smallest first: how many, and at the last level how many more. */
export function ordersFor(level) {
  const [from, to] = [[1, 5], [3, 9], [3, 9]][level];
  const totals = new Set();
  while (totals.size < ORDERS) totals.add(between(from, to));
  return [...totals].sort((a, b) => a - b).map((total) => {
    const more = level === 2 ? between(1, Math.min(total - 1, 4)) : 0; // small enough to count on
    return { total, first: total - more, more };
  });
}
