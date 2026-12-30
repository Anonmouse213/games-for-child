// The scenes, what can be found in each, and what the voice calls it.
//
// back:  shapes stretched to fill the scene, in a box 100 wide and 100 tall
// decor: things that are only there to look at, as [picture, left %, top %, size]
// pool:  what may be in the scene; each round takes some of them at random

import { byId } from '../../tracing/js/glyphs.js';

const ART = '../colour-tile/img/';
const INKS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#8fcdf7', '#cdb5f7', '#ffb3d1'];

// "high" things fly or hang, so they go near the top. "low" ones stay at the bottom.
const animals = (list) => Object.entries(list).map(([name, picture]) => {
  const [id, place = ''] = picture.split(' ');
  const src = `${ART}c-${id}-hero.webp`;
  return { name, the: `the ${name}`, ask: `the ${name}`, place, src, html: `<img alt="" draggable="false" src="${src}">`, turns: true };
});
const mark = (name, i, ask, small) => ({ name, the: name, ask, place: '', html: `<b class="mark${small ? ' small' : ''}" style="--c:${INKS[i % INKS.length]}">${name}</b>` });

// Many letters sound alike (B, D, P, T), so each comes with a word that starts with it.
const letters = (small) => Array.from({ length: 26 }, (_, i) => {
  const capital = String.fromCharCode(65 + i), { word } = byId.get(capital);
  const ask = `the letter ${capital}. ${capital}, ${capital === 'X' ? 'at the end of' : 'for'} ${word}`;
  return { ...mark(small ? capital.toLowerCase() : capital, i, ask, small), the: capital };
});
const numbers = Array.from({ length: 20 }, (_, i) => mark(String(i + 1), i, `number ${i + 1}`));

const COLOURS = { red: '#ee4b3c', blue: '#2f86e0', green: '#35ad55', yellow: '#ffd21f', purple: '#8e5bd6', orange: '#ff9226' };
const SHAPES = {
  circle: '<circle cx="50" cy="50" r="43"/>',
  square: '<path d="M11 11H89V89H11Z"/>',
  triangle: '<path d="M50 9L94 88H6Z"/>',
  star: '<path d="M50 5L63 36 96 39 71 61 79 94 50 76 21 94 29 61 4 39 37 36Z"/>',
  heart: '<path d="M50 90C15 64 6 48 6 32 6 17 17 9 28 9 38 9 46 15 50 24 54 15 62 9 72 9 83 9 94 17 94 32 94 48 85 64 50 90Z"/>',
  diamond: '<path d="M50 4L86 50 50 96 14 50Z"/>',
};
const shapes = Object.entries(COLOURS).flatMap(([colour, c]) => Object.entries(SHAPES).map(([shape, path]) => {
  const name = `${colour} ${shape}`;
  return { name, the: `the ${name}`, ask: `the ${name}`, place: '', html: `<svg class="shape" viewBox="0 0 100 100" style="--c:${c}">${path}</svg>` };
}));

const rect = (fill) => `<rect width="100" height="100" fill="${fill}"/>`;
const fill = (colour, d) => `<path fill="${colour}" d="${d}"/>`;

export const SCENES = [
  { key: 'farm', title: 'The farm', show: ['cow', 'hen', 'pig'],
    back: rect('#bfe6fb') + fill('#a5dc8a', 'M0 12Q25 3 52 10T100 7V100H0Z') + fill('#92d077', 'M0 42Q30 32 60 41T100 36V100H0Z') + fill('#81c468', 'M0 74Q35 64 66 72T100 68V100H0Z'),
    decor: [['cloud', 14, 1, 15], ['cloud', 66, 0, 18], ['barn', 40, 3, 17], ['flower', 5, 36, 7], ['flower', 90, 56, 7], ['flower', 47, 64, 6], ['flower', 20, 90, 7], ['bush', 78, 27, 14], ['bush', 2, 68, 15], ['flower', 70, 92, 6]],
    pool: animals({ cow: 'cow-face', pig: 'pig-face', horse: 'horse-face', sheep: 'ewe', hen: 'chicken', duck: 'duck', chick: 'front-facing-baby-chick', dog: 'dog-face', cat: 'cat-face', mouse: 'mouse-face', rabbit: 'rabbit-face', bee: 'honeybee high', frog: 'frog' }) },
  { key: 'sea', title: 'The sea', show: ['whale', 'crab', 'fish'],
    back: rect('#8fdcf2') + fill('#74cdec', 'M0 24Q25 18 50 24T100 24V100H0Z') + fill('#5bbde4', 'M0 54Q25 48 50 54T100 54V100H0Z') + fill('#f5dfa4', 'M0 91Q30 84 58 90T100 87V100H0Z'),
    decor: [['weed', 3, 76, 22], ['weed', 86, 72, 24], ['weed', 44, 82, 16], ['bubble', 20, 12, 5], ['bubble', 24, 5, 3], ['bubble', 73, 33, 5], ['bubble', 70, 26, 3], ['bubble', 40, 56, 4], ['bubble', 92, 10, 4], ['bubble', 8, 48, 4]],
    pool: animals({ whale: 'spouting-whale', dolphin: 'dolphin', shark: 'shark', crab: 'crab low', octopus: 'octopus', squid: 'squid', jellyfish: 'jellyfish', seal: 'seal', turtle: 'turtle', fish: 'tropical-fish', otter: 'otter high', penguin: 'penguin' }) },
  { key: 'jungle', title: 'The jungle', show: ['lion', 'parrot', 'elephant'],
    back: rect('#d5f0b8') + fill('#9fd27c', 'M0 16Q16 4 32 13T66 10 100 12V100H0Z') + fill('#ecd595', 'M0 34Q30 26 62 35T100 30V100H0Z') + fill('#e3c880', 'M0 70Q36 61 66 70T100 66V100H0Z'),
    decor: [['palm', 2, 2, 26], ['palm', 74, 0, 28], ['bush', 42, 22, 16], ['fern', 0, 58, 15], ['fern', 86, 60, 16], ['fern', 40, 86, 14], ['fern', 62, 45, 10]],
    pool: animals({ lion: 'lion', tiger: 'tiger-face', monkey: 'monkey-face', elephant: 'elephant', giraffe: 'giraffe', zebra: 'zebra', gorilla: 'gorilla', leopard: 'leopard', hippo: 'hippopotamus', rhino: 'rhinoceros', crocodile: 'crocodile', parrot: 'parrot high', flamingo: 'flamingo', sloth: 'sloth high' }) },
  { key: 'woods', title: 'The woods', show: ['fox', 'owl', 'snail'],
    back: rect('#d9eeda') + fill('#a8d5a0', 'M0 14Q20 6 44 13T100 9V100H0Z') + fill('#93c98b', 'M0 46Q30 37 62 46T100 41V100H0Z') + fill('#80bb79', 'M0 76Q36 67 68 75T100 71V100H0Z'),
    decor: [['tree', 1, 0, 25], ['tree', 30, 1, 20], ['tree', 78, 0, 26], ['mushroom', 48, 38, 8], ['mushroom', 6, 66, 9], ['mushroom', 88, 88, 9], ['fern', 88, 46, 13], ['fern', 32, 88, 13], ['flower', 66, 66, 6]],
    pool: animals({ fox: 'fox', owl: 'owl high', bear: 'bear', deer: 'deer', hedgehog: 'hedgehog', badger: 'badger', wolf: 'wolf', raccoon: 'raccoon', chipmunk: 'chipmunk', moose: 'moose', snail: 'snail', butterfly: 'butterfly high', ladybird: 'lady-beetle', bat: 'bat high' }) },
  { key: 'space', title: 'Space', show: ['rocket', 'alien', 'planet'],
    back: rect('#2b3a78') + fill('#37498f', 'M0 40Q30 24 56 42T100 34V100H0Z') + fill('#4659a5', 'M0 76Q30 64 60 76T100 70V100H0Z'),
    decor: [['spark', 6, 8, 4], ['spark', 28, 22, 3], ['spark', 48, 5, 4], ['spark', 70, 17, 3], ['spark', 92, 9, 4], ['spark', 12, 46, 3], ['spark', 38, 58, 4], ['spark', 62, 48, 3], ['spark', 90, 54, 4], ['spark', 20, 82, 4], ['spark', 52, 90, 3], ['spark', 80, 84, 4]],
    pool: animals({ rocket: 'rocket high', planet: 'ringed-planet', star: 'glowing-star', moon: 'full-moon-face high', sun: 'sun-with-face', robot: 'robot', alien: 'alien', 'flying saucer': 'flying-saucer high', unicorn: 'unicorn', ghost: 'ghost', dragon: 'dragon', dinosaur: 't-rex', teddy: 'teddy-bear', snowman: 'snowman' }) },
  { key: 'shapes', title: 'Colours and shapes', show: ['red heart', 'blue circle', 'yellow star'],
    back: rect('#fbf3e4') + fill('#f5e8d0', 'M0 30Q25 20 50 30T100 30V100H0Z') + fill('#efddbf', 'M0 68Q25 58 50 68T100 68V100H0Z'), decor: [], pool: shapes },
  { key: 'numbers', title: 'Numbers', show: ['1', '2', '3'],
    back: rect('#d3effa') + fill('#c0e6f5', 'M0 34Q25 24 50 34T100 34V100H0Z') + fill('#addcef', 'M0 70Q25 60 50 70T100 70V100H0Z'),
    decor: [['cloud', 4, 4, 17], ['cloud', 64, 24, 20], ['cloud', 18, 55, 20], ['cloud', 70, 78, 18]], pool: numbers, easy: 10 },
  { key: 'capitals', title: 'Capital letters', show: ['A', 'B', 'C'],
    back: rect('#e3f5dd') + fill('#d3eecb', 'M0 34Q25 24 50 34T100 34V100H0Z') + fill('#c2e6b8', 'M0 70Q25 60 50 70T100 70V100H0Z'),
    decor: [['flower', 8, 12, 8], ['flower', 84, 30, 8], ['flower', 30, 48, 7], ['flower', 62, 72, 8], ['flower', 10, 86, 8]], pool: letters(false) },
  { key: 'small', title: 'Small letters', show: ['a', 'b', 'c'],
    back: rect('#f1e8fc') + fill('#e6d9f8', 'M0 34Q25 24 50 34T100 34V100H0Z') + fill('#d9c9f3', 'M0 70Q25 60 50 70T100 70V100H0Z'),
    decor: [['cloud', 8, 10, 16], ['cloud', 70, 38, 18], ['cloud', 12, 68, 18]], pool: letters(true) },
];
export const byKey = new Map(SCENES.map((scene) => [scene.key, scene]));

const DECOR = {
  cloud: '<path fill="#fff" d="M22 72a17 17 0 0 1 2-34 24 24 0 0 1 45-6 20 20 0 0 1 9 40z"/>',
  flower: '<g fill="#fff"><circle cx="50" cy="24" r="17"/><circle cx="75" cy="43" r="17"/><circle cx="66" cy="73" r="17"/><circle cx="34" cy="73" r="17"/><circle cx="25" cy="43" r="17"/></g><circle cx="50" cy="51" r="14" fill="#ffcf3f"/>',
  bush: '<path fill="#5fae58" d="M4 84a20 20 0 0 1 14-35 25 25 0 0 1 46-10 24 24 0 0 1 31 25 18 18 0 0 1-3 20z"/>',
  barn: '<path fill="#d9614f" d="M12 94V44L50 14 88 44V94Z"/><path fill="#fff" d="M50 4L98 42 92 50 50 17 8 50 2 42Z"/><path fill="#a8453a" d="M34 94V58H66V94Z"/>',
  tree: '<path fill="#9a7049" d="M43 60H57V98H43Z"/><circle cx="50" cy="36" r="33" fill="#6db565"/><circle cx="29" cy="52" r="20" fill="#6db565"/><circle cx="71" cy="52" r="20" fill="#6db565"/>',
  palm: '<path fill="#b08a55" d="M46 38Q54 66 44 98H58Q66 64 54 38Z"/><path fill="#58a95a" d="M50 40Q30 14 4 34 28 30 50 40 30 40 16 64 34 48 50 40 46 18 28 6 50 10 50 40 60 12 80 8 62 20 50 40 74 20 97 38 72 32 50 40 74 42 84 66 66 48 50 40Z"/>',
  fern: '<path fill="#5a9f55" d="M50 98Q46 50 14 34 40 40 48 66 44 30 50 6 58 32 53 66 62 40 88 34 56 50 50 98Z"/>',
  mushroom: '<path fill="#fff3e0" d="M38 50H62L66 94H34Z"/><path fill="#e2604f" d="M6 56Q10 12 50 12T94 56Z"/><circle cx="34" cy="38" r="7" fill="#fff"/><circle cx="62" cy="32" r="8" fill="#fff"/>',
  weed: '<path fill="none" stroke="#3fa777" stroke-width="9" d="M30 98Q16 78 30 60T28 24M54 98Q68 74 54 54T58 8M78 98Q66 82 78 66T76 38"/>',
  bubble: '<circle cx="50" cy="50" r="42" fill="#ffffff59" stroke="#ffffffb3" stroke-width="7"/>',
  spark: '<path fill="#fff6c9" d="M50 2Q54 46 98 50 54 54 50 98 46 54 2 50 46 46 50 2Z"/>',
};

/** The background of a scene, to go behind the things in it. */
export function backdrop({ back, decor }) {
  return `<svg class="back" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${back}</svg>`
    + decor.map(([name, x, y, size]) => `<svg class="decor" viewBox="0 0 100 100" aria-hidden="true" style="left:${x}%;top:${y}%;--size:${size}">${DECOR[name]}</svg>`).join('');
}
