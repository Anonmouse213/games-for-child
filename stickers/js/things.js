// The backgrounds, the stickers, and what the voice calls them.

// set: the kind of sticker the tray opens on. from: the sticker it opens at, if not the first.
export const SCENES = [
  { key: 'meadow', name: 'Meadow', set: 'animals' },
  { key: 'beach', name: 'Beach', set: 'sea', from: 'e-bucket' },
  { key: 'sea', name: 'Under the sea', set: 'sea' },
  { key: 'jungle', name: 'Jungle', set: 'animals', from: 'c-monkey-face' },
  { key: 'snow', name: 'Snow', set: 'outdoors', from: 'c-snowman' },
  { key: 'space', name: 'Space', set: 'magic' },
  { key: 'bedroom', name: 'Bedroom', set: 'home' },
  { key: 'party', name: 'Party', set: 'food' },
];
export const sceneOf = new Map(SCENES.map((scene) => [scene.key, scene]));

// A picture is made in the shape that best fills the screen, and keeps it. A sticker's place and size
// are in these units, so it is about as big in any shape.
export const SHAPES = { wide: [1333, 1000], square: [1000, 1000], tall: [1000, 1200] };
/** Pictures made before there were shapes have none. They are square, and keep the backgrounds they were made with. */
export const sizeOf = ({ shape }) => SHAPES[shape] ?? SHAPES.square;
export const groundOf = ({ scene, shape }) => `img/bg-${scene}${shape in SHAPES ? '-' + shape : ''}.svg`;

// Each sticker is written as its picture, then = and its name where that is different.
// size: how wide it is at first. The e ones are fetched by tools/stickers.py.
// Pictures already made hold a sticker's folder and picture name, so those must not change.
const read = (folder, size, list) => list.trim().split(/\s*,\s*/).map((item) => {
  const [id, name = id.replaceAll('-', ' ')] = item.split('=');
  const [path, end] = { c: ['../colour-tile/img/c-', '-hero.webp'], f: ['../feed/img/', '.svg'], s: ['img/', '.svg'], e: ['img/e-', '.webp'] }[folder];
  return { key: `${folder}-${id}`, name, size, src: path + id + end };
});

export const SETS = [
  { key: 'animals', title: 'Animals', stickers: read('c', 270, `
    fox, rabbit-face=rabbit, cat-face=cat, dog-face=dog, panda, unicorn, cow-face=cow, pig-face=pig, horse-face=horse, ewe=sheep,
    duck, chicken, front-facing-baby-chick=chick, hatching-chick, lion, tiger-face=tiger, monkey-face=monkey, elephant, giraffe, zebra,
    koala, kangaroo, bear, polar-bear, hedgehog, mouse-face=mouse, hamster, chipmunk, raccoon, badger, deer, moose, wolf, owl, bat,
    parrot, flamingo, peacock, swan, frog, turtle, crocodile, hippopotamus=hippo, rhinoceros=rhino, gorilla, sloth, leopard, camel,
    llama, poodle, black-cat, butterfly, honeybee=bee, lady-beetle=ladybird, snail`) },
  { key: 'sea', title: 'Sea and beach', stickers: [
    ...read('c', 270, `
      tropical-fish=fish, dolphin, spouting-whale=whale, octopus, crab, shark, seal, penguin, jellyfish, squid, blowfish, otter, turtle`),
    ...read('e', 200, `fish=blue fish, lobster, shrimp=prawn, coral, spiral-shell=shell, bucket, umbrella-on-ground=beach umbrella,
      ring-buoy=rubber ring, anchor, pirate-flag`),
    ...read('e', 330, 'desert-island=island, water-wave=wave')] },
  { key: 'people', title: 'People', stickers: read('e', 270, `
    girl, boy, baby, princess, prince, person-fairy=fairy, woman-merpeople=mermaid, person-superhero=superhero, person-mage=wizard,
    astronaut, firefighter, police-officer, farmer, cook=chef, health-worker=doctor, person-surfing=surfer, old-woman=grandma,
    old-man=grandpa, santa-claus=Santa`) },
  { key: 'magic', title: 'Space and magic', stickers: [
    ...read('c', 270, `
      rocket, alien, flying-saucer, ringed-planet=planet, robot, sun-with-face=sun, full-moon-face=moon, glowing-star=star`),
    ...read('e', 270, 'comet, satellite, globe-showing-europe-africa=Earth, telescope'),
    ...read('c', 270, 'dragon, dragon-face=dragon, t-rex=dinosaur, sauropod=long neck dinosaur, unicorn, ghost'),
    ...read('e', 270, 'person-genie=genie, person-elf=elf, crystal-ball')] },
  { key: 'outdoors', title: 'Outdoors', stickers: [
    ...read('s', 330, 'tree, house, flower, rainbow, castle, cloud, pine=pine tree, palm=palm tree, mushroom'),
    ...read('e', 220, 'sunflower, tulip, rose, cherry-blossom=blossom, cactus, nest-with-eggs=nest'),
    ...read('c', 270, 'snowman'),
    ...read('e', 220, 'snowflake, sled=sledge, ice-skate, christmas-tree=Christmas tree'),
    ...read('e', 270, `cloud-with-rain=rain cloud, high-voltage=lightning, jack-o-lantern=pumpkin, tent, playground-slide=slide,
      ferris-wheel=big wheel, circus-tent, volcano`)] },
  { key: 'go', title: 'Things that go', stickers: [
    ...read('s', 330, 'car, boat, hot-air-balloon'),
    ...read('e', 300, `bus, fire-engine, police-car, ambulance, taxi, racing-car, tractor, delivery-truck=lorry, locomotive=steam train, train,
      helicopter, airplane=aeroplane, sailboat=sailing boat, bicycle=bike, motorcycle=motorbike, motor-scooter=scooter, skateboard, parachute`)] },
  { key: 'home', title: 'Toys and dressing up', stickers: [
    ...read('c', 270, 'teddy-bear'),
    ...read('e', 330, 'bed, couch-and-lamp=sofa, bathtub=bath'),
    ...read('e', 200, `books, soccer-ball=football, basketball, kite, drum, guitar, trumpet, yo-yo, puzzle-piece=jigsaw piece, crayon,
      artist-palette=paints, backpack=school bag, alarm-clock=clock, television, potted-plant=plant`),
    ...read('s', 170, 'crown, party-hat, sunglasses, bow, top-hat, balloon, present, magic-wand, umbrella, heart'),
    ...read('e', 170, 'billed-cap=cap, scarf, party-popper, pinata, candle')] },
  { key: 'food', title: 'Food and treats', stickers: [
    ...read('e', 200, `birthday-cake, cupcake, soft-ice-cream=ice cream cone, lollipop, doughnut, cookie=biscuit, candy=sweet, popcorn, pizza,
      hamburger=burger, french-fries=chips, pancakes, cup-with-straw=drink, ice-cream=bowl of ice cream`),
    ...read('f', 170, 'apple, banana, strawberry, cherry, melon, carrot, cheese, honey, fish, leaf, acorn, bone'),
    ...read('e', 170, 'watermelon, grapes, pineapple, tangerine=orange, pear')] },
];
export const stickerOf = new Map(SETS.flatMap((set) => set.stickers).map((sticker) => [sticker.key, sticker]));
