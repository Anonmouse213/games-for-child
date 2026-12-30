// The backgrounds, the stickers, and what the voice calls them.

export const SCENES = [
  ['meadow', 'Meadow'], ['beach', 'Beach'], ['sea', 'Under the sea'], ['jungle', 'Jungle'],
  ['snow', 'Snow'], ['space', 'Space'], ['bedroom', 'Bedroom'], ['party', 'Party'],
].map(([key, name]) => ({ key, name, src: `img/bg-${key}.svg` }));
export const sceneOf = new Map(SCENES.map((scene) => [scene.key, scene]));

// Each sticker is written as its picture, then = and its name where that is different.
// size: how wide it is at first, out of 1000 for the whole background.
const read = (folder, size, list) => list.trim().split(/\s*,\s*/).map((item) => {
  const [id, name = id.replaceAll('-', ' ')] = item.split('=');
  const [path, end] = { c: ['../colour-tile/img/c-', '-hero.webp'], f: ['../feed/img/', '.svg'], s: ['img/', '.svg'] }[folder];
  return { key: `${folder}-${id}`, name, size, src: path + id + end };
});

export const SETS = [
  { key: 'animals', title: 'Animals', stickers: read('c', 270, `
    fox, rabbit-face=rabbit, cat-face=cat, dog-face=dog, panda, unicorn, cow-face=cow, pig-face=pig, horse-face=horse, ewe=sheep,
    duck, chicken, front-facing-baby-chick=chick, hatching-chick, lion, tiger-face=tiger, monkey-face=monkey, elephant, giraffe, zebra,
    koala, kangaroo, bear, polar-bear, hedgehog, mouse-face=mouse, hamster, chipmunk, raccoon, badger, deer, moose, wolf, owl, bat,
    parrot, flamingo, peacock, swan, frog, turtle, crocodile, hippopotamus=hippo, rhinoceros=rhino, gorilla, sloth, leopard, camel,
    llama, poodle, black-cat, butterfly, honeybee=bee, lady-beetle=ladybird, snail`) },
  { key: 'sea', title: 'Sea animals', stickers: read('c', 270, `
    tropical-fish=fish, dolphin, spouting-whale=whale, octopus, crab, shark, seal, penguin, jellyfish, squid, blowfish, otter, turtle`) },
  { key: 'magic', title: 'Space and magic', stickers: read('c', 270, `
    rocket, dragon, t-rex=dinosaur, sauropod=long neck dinosaur, robot, alien, flying-saucer, ringed-planet=planet, sun-with-face=sun,
    full-moon-face=moon, glowing-star=star, unicorn, dragon-face=dragon, ghost, snowman, teddy-bear`) },
  { key: 'outdoors', title: 'Outdoors', stickers: read('s', 330, `
    tree, house, flower, rainbow, castle, cloud, car, boat, pine=pine tree, palm=palm tree, mushroom, hot-air-balloon`) },
  { key: 'dressing', title: 'Dressing up', stickers: read('s', 170, `
    crown, party-hat, sunglasses, bow, top-hat, balloon, present, magic-wand, umbrella, heart`) },
  { key: 'food', title: 'Food', stickers: read('f', 170, `
    apple, banana, strawberry, cherry, melon, carrot, cheese, honey, fish, leaf, acorn, bone`) },
];
export const stickerOf = new Map(SETS.flatMap((set) => set.stickers).map((sticker) => [sticker.key, sticker]));
