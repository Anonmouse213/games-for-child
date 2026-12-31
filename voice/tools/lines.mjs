// Works out everything the games can say, from the games' own lists, and writes voice/<game>.json for each.
// Run it after changing what a game says, then run make.py for the new recordings:
//   node voice/tools/lines.mjs
// A line that is missing here is still said, by the device's own voice.

import { writeFileSync } from 'node:fs';

// Just enough of a browser for the lists to load.
globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ setAttribute() {}, getTotalLength: () => 1, getPointAtLength: () => ({ x: 0, y: 0 }) }), baseURI: 'http://localhost/none/' };
globalThis.localStorage = { getItem: () => null, setItem() {} };

const load = (path) => import(`../../${path}`);
const { SETS: GLYPHS, NUMBER_WORDS } = await load('tracing/js/glyphs.js');
const { SETS: WORDS } = await load('words/js/words.js');
const { CHARACTERS, SETS: CARDS } = await load('pairs/js/cards.js');
const { SCENES } = await load('find/js/scenes.js');
const { ANIMALS, MOST } = await load('feed/js/animals.js');
const { SETS: STICKERS } = await load('stickers/js/things.js');
const { KINDS, PICTURES } = await load('shapes/js/pictures.js');
const { FOODS, FRIENDS } = await load('cakes/js/foods.js');
const { several, topping } = await load('cakes/js/toppings.js');
const { missing, orderFor, sentence } = await load('cakes/js/orders.js');
const { LOOKS, PARKS } = await load('parking/js/levels.js');
const { piecesOf } = await load('tracing/js/voice.js');
const { default: dots } = await import('../../dots/pictures.json', { with: { type: 'json' } });

const upTo = (most, from = 1) => Array.from({ length: most - from + 1 }, (_, i) => i + from);
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const numbers = (most) => upTo(most).map(String);

const LINES = {
  tracing: [
    ...NUMBER_WORDS, ...LETTERS, 'X, is at the end of fox',
    ...GLYPHS.flatMap(({ glyphs }) => glyphs).filter(({ id, count }) => count === undefined && id.toUpperCase() !== 'X').map(({ name, word }) => `${name}, is for ${word}`),
  ],
  words: [...WORDS.flatMap(({ words }) => words.map(({ text }) => text)), ...LETTERS, ...LETTERS.map((letter) => `Find ${letter}`)],
  dots: [
    ...[...numbers(20), ...LETTERS].flatMap((label) => [label, `Find ${label}`]),
    'Start at 1', 'Start at A', ...dots.map(({ name }) => `You did it! ${name}!`),
  ],
  pairs: [
    'Find the pairs',
    ...CARDS[0].all, ...LETTERS, ...LETTERS.map((letter) => CARDS[1].pair(letter).found), ...NUMBER_WORDS.slice(1),
    ...CARDS[2].all.flatMap((number) => CHARACTERS.map((thing) => CARDS[2].pair(number, thing).found)),
  ],
  find: ['You found them all!', ...SCENES.flatMap(({ pool }) => pool).flatMap(({ ask, the }) => [
    `Find ${ask}.`, `Find ${ask},`, `and ${ask}.`, `Yes, ${the}!`, `That's ${the}.`, the])],
  feed: [
    ...numbers(MOST), ...upTo(MOST).map((n) => `That's ${n}.`), 'Too many!', 'Not enough yet.', 'Yum, yum!', 'Thank you!',
    ...upTo(4).map((more) => `and ${more} more.`),
    ...upTo(9, 3).flatMap((total) => upTo(Math.min(total - 1, 4)).map((more) => `${total - more} and ${more} makes ${total}!`)),
    ...ANIMALS.flatMap(({ name, words }) => [`The ${name} is full.`, ...upTo(9).flatMap((n) => {
      const amount = `${n} ${words[n === 1 ? 0 : 1]}`;
      return [`The ${name} wants ${amount}.`, ...(n < 9 ? [`The ${name} wants ${amount},`] : []), `${amount}!`];
    })]),
  ],
  stickers: [
    'Put some stickers on your picture.', 'There is no more room.', 'Ask a grown-up to help.', 'This picture is full.',
    ...STICKERS.flatMap(({ title, stickers }) => [title, ...stickers.map(({ name }) => name)]),
  ],
  shapes: [
    'Tap it to turn it.', 'Drag the shapes into place.', 'Tap a shape to turn it.', ...Object.values(KINDS).map(({ name }) => name),
    ...PICTURES.flatMap(({ name }) => [name, `Let's build ${name}.`, `Can you build ${name}?`, `You built ${name}!`]),
  ],
  parking: [
    'Tap one with nothing in its way.', 'Every car is out! Well done!',
    ...PARKS.flatMap(({ name }) => [`The cars at ${name} are stuck!`, `Can you get every car out of ${name}?`]),
    ...LOOKS.flatMap(({ name }) => [`The ${name}`, `The ${name} is in the way.`]),
  ],
  cakes: cakeLines(),
};

function cakeLines() {
  const lines = [
    'There is no more room.', 'The shelf is full.', 'Ask a grown-up to help.', 'Put everything in the bowl.', 'Which flavour would you like?',
    'Now stir it round and round.', 'Lovely dough!', 'Lovely and smooth!', 'What shape, and how many layers?', 'Cone or cup?', 'Would you like more scoops?',
    'Which colour case?', 'Which shape would you like?', 'Roll out the dough.', 'Nice and flat!', 'Put it in the oven.', 'Put it in the freezer.',
    'Brrr!', 'It is freezing.', 'It is baking.', 'Watch it rise!', 'Ding!', 'It is ready.', 'Now decorate it.', 'Spread the sauce with your finger.',
    'Then add some toppings.', 'Spread and shake with your finger.', 'Blow out the candles.', 'Hooray!', 'Now eat it all up!', 'Yum, yum!', 'Thank you!',
    'Too many!', 'Not enough yet.', 'There is 1.', ...upTo(20, 2).map((n) => `There are ${n}.`), ...numbers(20),
  ];
  for (const { name } of FRIENDS) lines.push(`The ${name} wants`, `Happy birthday, ${name}!`);
  const paints = new Set(), kinds = new Set();
  for (const food of FOODS) {
    lines.push(`Who is the ${food.name} for?`, `Let's make ${food.a} ${food.name}!`, ...FRIENDS.map(({ name }) => `Here is your ${food.name}, ${name}!`));
    const choices = food.rows.filter(({ extra }) => !extra).flatMap(({ of }) => of.slice(1)).map(({ words }) => words);
    for (const { key } of food.flavours) {
      const what = food.flavours.length > 1 ? `a ${key} ${food.name}` : `${food.a} ${food.name}`;
      if (food.flavours.length > 1) lines.push(`${what},`, `Now add the ${key}.`, `${key}, please!`);
      lines.push(...choices.map((words) => `${what} ${words},`));
    }
    lines.push(...choices.map((words) => `${food.a === 'an' ? 'An' : 'A'} ${food.name} ${words}, please!`));
    food.tabs[0].paints.forEach(({ name }) => paints.add(name));
    food.tabs[2].toppings.forEach((key) => kinds.add(key));
  }
  for (const name of paints) lines.push(`with ${name}`, `with ${name},`, `${name}, please!`);
  for (const key of kinds) {
    lines.push(`There is no ${topping(key)} yet.`, ...upTo(5).map((n) => `${several(key, n)}, please!`), ...upTo(3).map((n) => `with ${several(key, n)}.`),
      ...upTo(5, 2).flatMap((n) => [`and ${several(key, n)}.`, `${several(key, n)},`]), ...upTo(4, 2).map((n) => several(key, n)));
  }
  lines.push('There is no candle yet.', ...upTo(6, 3).flatMap((n) => [`and ${several('candle', n)}.`, `${several('candle', n)}, please!`]));
  return lines;
}

// ---- check that what the games put together can be said ------------------------

let bad = 0;
const check = (game, text) => {
  const has = new Set(LINES[game]);
  if (!piecesOf(text, has)) { bad++; console.log(`${game} cannot say: ${text}`); }
};
const seen = new Set();
for (let i = 0; i < 6000; i++) {
  const { name } = FRIENDS[i % FRIENDS.length], order = orderFor(name, i % 5);
  seen.add(sentence(name, order) + ' Put everything in the bowl.');
  for (const want of order.wants) for (const items of [[], Array(1).fill({ p: want.key }), Array(9).fill({ p: want.key })]) {
    const text = missing(order, want, { items }, () => false);
    if (text) seen.add(text);
  }
}
const cakes = LINES.cakes;
{ const has = new Set(cakes); for (const text of seen) if (!piecesOf(text, has)) { if (bad++ < 20) console.log(`cakes cannot say: ${text}`); } }
for (const { pool } of SCENES) {
  const has = new Set(LINES.find);
  for (const a of pool) for (const b of pool) if (a !== b && !piecesOf(`That's ${b.the}. Find ${a.ask}, and ${b.ask}.`, has)) { bad++; console.log('find cannot say', a.ask, b.ask); }
}
check('feed', "That's 4. Not enough yet. The panda wants 3 apples, and 2 more.");
check('feed', 'The mouse is full. Thank you!');
check('feed', '7 pieces of cheese! Yum, yum!');
check('parking', 'The cars at the café are stuck! Tap one with nothing in its way.');
check('shapes', "Let's build a heart. Drag the shapes into place.");
check('stickers', 'There is no more room. Ask a grown-up to help.');

// ---- write them ----------------------------------------------------------------

const all = new Set();
for (const [game, lines] of Object.entries(LINES)) {
  const each = [...new Set(lines)];
  each.forEach((line) => all.add(line));
  writeFileSync(new URL(`../${game}.json`, import.meta.url), JSON.stringify(each).replaceAll('","', '",\n"') + '\n');
  console.log(game.padEnd(10), each.length);
}
console.log('different lines', all.size, '- checked', seen.size, 'cake orders and answers');
if (bad) { console.log(bad, 'could not be said'); process.exit(1); }
