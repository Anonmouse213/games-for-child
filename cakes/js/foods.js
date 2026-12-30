// What can be made: how each food is mixed, the choices for it, and what goes on top.

const SPONGE = [
  { key: 'vanilla', icon: 'vanilla', top: '#fbdf9f', side: '#efc572' },
  { key: 'chocolate', icon: 'chocolate', top: '#8f5e40', side: '#744831' },
  { key: 'strawberry', icon: 'strawberry', top: '#fbb6c4', side: '#ef93a8' },
];
const ICINGS = [['pink', '#ff9fc0'], ['white', '#fffdf8'], ['chocolate', '#7c4a30'], ['blue', '#7cc7f5'], ['yellow', '#ffdf5e'], ['green', '#9be08a'], ['purple', '#c3a0f2'], ['orange', '#ffb15c']]
  .map(([key, colour]) => ({ key, colour, name: `${key} icing` }));
const SAUCES = [['chocolate', '#6b3f29'], ['strawberry', '#ee4d6e'], ['caramel', '#d9923a'], ['lime', '#a5d94a'], ['blueberry', '#6f74d6']]
  .map(([key, colour]) => ({ key, colour, name: `${key} sauce` }));
const PIZZA_SAUCES = [['tomato', '#e2523a'], ['cheese', '#ffd977'], ['green', '#8fb84a']].map(([key, colour]) => ({ key, colour, name: `${key} sauce` }));

const CASES = [['pink', '#ff9fc0'], ['blue', '#7cc7f5'], ['yellow', '#ffd84a'], ['green', '#86d68c'], ['purple', '#b995ee']]
  .map(([key, colour]) => ({ key, colour, words: `in a ${key} case`, name: `${key} case` }));
const SHAPES = [['round', 'in a round shape'], ['square', 'in a square shape'], ['heart', 'in a heart shape']].map(([key, words]) => ({ key, words, name: key }));

const FRUIT = ['strawberry', 'cherry', 'raspberry', 'blueberry', 'banana', 'orange', 'kiwi', 'pineapple'];
const SWEETS = ['cream', 'button', 'sweetheart', 'star', 'jelly', 'marshmallow', 'flake', 'wafer', 'lolly', 'flower'];
const PARTY = ['candle', 'flag', 'parasol', 'crown', 'bow', 'butterfly'];
const SPRINKLES = ['rainbow', 'chocolate', 'stars', 'hearts', 'pearls', 'chips', 'sugar'];
const sweetTabs = (paints, name) => [
  { key: 'paint', name, paints }, { key: 'shake', name: 'Sprinkles', shakes: SPRINKLES },
  { key: 'fruit', name: 'Fruit', toppings: FRUIT }, { key: 'sweets', name: 'Sweets', toppings: SWEETS }, { key: 'party', name: 'Party things', toppings: PARTY },
];
const CAKE_MIX = [['flour', '#fffdf6'], ['egg', '#ffc83d'], ['milk', '#fff'], ['butter', '#ffdf70'], ['sugar', '#f1f6fb']];

export const FOODS = [
  { key: 'cake', name: 'cake', a: 'a', steps: ['mix', 'cook', 'choose', 'decorate', 'party'], into: CAKE_MIX, flavours: SPONGE,
    rows: [{ key: 'shape', of: SHAPES }, { key: 'layers', of: [1, 2, 3].map((n) => ({ key: String(n), words: `with ${n} layer${n > 1 ? 's' : ''}`, name: `${n} layer${n > 1 ? 's' : ''}` })) }],
    tabs: sweetTabs(ICINGS, 'Icing') },
  { key: 'cupcake', name: 'cupcake', a: 'a', steps: ['mix', 'choose', 'cook', 'decorate', 'party'], into: CAKE_MIX, flavours: SPONGE,
    rows: [{ key: 'case', of: CASES }], tabs: sweetTabs(ICINGS, 'Icing') },
  { key: 'muffin', name: 'muffin', a: 'a', steps: ['mix', 'choose', 'cook', 'decorate', 'party'], into: CAKE_MIX,
    flavours: [{ key: 'blueberry', icon: 'blueberry', top: '#f0c77c', side: '#dca957', bits: '#5a68c0' }, { key: 'chocolate', icon: 'chocolate', top: '#8f5e40', side: '#744831', bits: '#4a2a1a' }, { key: 'banana', icon: 'banana', top: '#fbe08a', side: '#eec35e', bits: '#d9a441' }],
    rows: [{ key: 'case', of: CASES }], tabs: sweetTabs(ICINGS, 'Icing') },
  { key: 'doughnut', name: 'doughnut', a: 'a', steps: ['mix', 'choose', 'cook', 'decorate', 'party'], into: CAKE_MIX, flavours: SPONGE,
    rows: [{ key: 'shape', of: [{ key: 'ring', words: 'in a ring shape', name: 'ring' }, { key: 'round', words: 'with no hole', name: 'no hole' }, { key: 'heart', words: 'in a heart shape', name: 'heart' }] }],
    tabs: sweetTabs(ICINGS, 'Icing') },
  { key: 'pizza', name: 'pizza', a: 'a', steps: ['mix', 'choose', 'roll', 'decorate', 'cook', 'party'],
    into: [['flour', '#fffdf6'], ['water', '#bfe6ff'], ['oil', '#d8d860'], ['salt', '#f6f9fc']], flavours: [{ key: 'plain', top: '#f7dfae', side: '#e3b56b' }],
    rows: [{ key: 'shape', of: SHAPES }],
    tabs: [{ key: 'paint', name: 'Sauce', paints: PIZZA_SAUCES }, { key: 'shake', name: 'Cheese and herbs', shakes: ['cheese', 'sweetcorn', 'herbs'] },
      { key: 'veg', name: 'Toppings', toppings: ['tomato', 'mushroom', 'pepper', 'olive', 'basil', 'pineapple', 'onion', 'broccoli', 'mozzarella'] }, { key: 'party', name: 'Party things', toppings: PARTY }] },
  { key: 'icecream', name: 'ice cream', a: 'an', steps: ['mix', 'cook', 'choose', 'decorate', 'party'], cold: true,
    into: [['milk', '#fff'], ['pot', '#fff6e2'], ['sugar', '#f1f6fb']],
    flavours: [{ key: 'vanilla', icon: 'vanilla', top: '#fff1c9', side: '#f3d999' }, { key: 'chocolate', icon: 'chocolate', top: '#9a6a4c', side: '#7c5038' }, { key: 'strawberry', icon: 'strawberry', top: '#ffb9cb', side: '#f394ad' }, { key: 'mint', icon: 'mint', top: '#b6f0d2', side: '#8bdab2' }],
    rows: [{ key: 'holder', of: [{ key: 'cone', words: 'in a cone', name: 'cone' }, { key: 'cup', words: 'in a cup', name: 'cup' }] },
      ...['second', 'third'].map((key) => ({ key, extra: true, of: [['none', 'no more'], ['vanilla'], ['chocolate'], ['strawberry'], ['mint']].map(([one, name = `${one} scoop`]) => ({ key: one, name })) }))],
    tabs: sweetTabs(SAUCES, 'Sauce') },
];
// The part of the picture to show on a small button, where the whole of it would be too little to see.
const CROPS = { case: '180 440 640 560', holder: '210 200 580 800', second: '250 200 500 800', third: '250 200 500 800' };
export const cropFor = (svg, row) => (CROPS[row.key] ? svg.replace('viewBox="0 0 1000 1000"', `viewBox="${CROPS[row.key]}"`) : svg);
export const foodOf = new Map(FOODS.map((food) => [food.key, food]));
export const paintOf = (food, key) => food.tabs[0].paints.find((one) => one.key === key);
export const flavourOf = (food, key) => food.flavours.find((one) => one.key === key) ?? food.flavours[0];

/** Something new to make, with the first of every choice. */
export const fresh = (food, who) => ({
  id: 'c' + Date.now().toString(36), food: food.key, who, flavour: food.flavours[0].key,
  ...Object.fromEntries(food.rows.map((row) => [row.key, row.of[0].key])), icing: '', strokes: [], bits: [], items: [],
});

// ---- friends ------------------------------------------------------------------

export const FRIENDS = [['panda'], ['rabbit', 'rabbit-face'], ['fox'], ['cat', 'cat-face'], ['bear'], ['unicorn'], ['monkey', 'monkey-face'], ['penguin'], ['dog', 'dog-face'], ['elephant'], ['lion'], ['koala']]
  .map(([name, picture = name]) => ({ name, picture: `../colour-tile/img/c-${picture}-hero.webp` }));
export const friendOf = new Map(FRIENDS.map((friend) => [friend.name, friend]));
