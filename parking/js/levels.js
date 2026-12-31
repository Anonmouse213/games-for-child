// The car parks, the vehicles, and how a full car park is made.
// A level is { n, cars }: n squares each way, and each car { x, y, dir, long, look }, where x and y are its top left square.

export const PARKS = [
  { key: 'park', name: 'the park', ground: '#b7de93', tree: 'leafy' },
  { key: 'beach', name: 'the beach', ground: '#f8e2ab', tree: 'parasol' },
  { key: 'orchard', name: 'the orchard', ground: '#d3e492', tree: 'apple' },
  { key: 'snow', name: 'the snow', ground: '#e4f1fa', tree: 'snowy' },
  { key: 'funfair', name: 'the funfair', ground: '#f9cfdf', tree: 'tent' },
  { key: 'forest', name: 'the forest', ground: '#93c988', tree: 'pine' },
  { key: 'desert', name: 'the desert', ground: '#f3bd8a', tree: 'cactus' },
  { key: 'garden', name: 'the garden', ground: '#cfecb8', tree: 'blossom' },
  { key: 'island', name: 'the island', ground: '#a4e0d8', tree: 'palm' },
  { key: 'cafe', name: 'the café', ground: '#d5daea', tree: 'umbrella' },
  { key: 'autumn', name: 'the autumn woods', ground: '#ecd7a6', tree: 'autumn' },
  { key: 'moon', name: 'the moon', ground: '#c3bde0', tree: 'crater' },
];
export const byKey = new Map(PARKS.map((park) => [park.key, park]));

const paint = { red: '#f4574b', blue: '#4d9df0', green: '#4fbf6b', orange: '#ff9a3d', purple: '#a37be8', pink: '#ff8fc0', white: '#f7f9fc', yellow: '#ffd93b' };
const painted = (kind, ...names) => names.map((name) => ({ kind, colour: paint[name], name: `${name} ${kind}` }));
// No two in a car park are the same, so the voice can say which one is in the way.
const SHORT = [
  ...painted('car', 'red', 'blue', 'green', 'orange', 'purple', 'pink', 'white'),
  { kind: 'taxi', colour: paint.yellow, name: 'taxi' },
  { kind: 'police', colour: '#3b57b0', name: 'police car' },
  { kind: 'icecream', colour: '#fff0d2', name: 'ice cream van' },
];
const LONG = [
  ...painted('bus', 'red', 'blue', 'green'),
  ...painted('truck', 'yellow', 'orange', 'purple'),
  { kind: 'fire', colour: '#e83a35', name: 'fire engine' },
];
export const LOOKS = [...SHORT, ...LONG];

export const STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const DIRS = Object.keys(STEP);

/** The squares a car stands on. */
export function squares({ x, y, dir, long }) {
  const across = STEP[dir][0] !== 0;
  return Array.from({ length: long }, (_, i) => (across ? [x + i, y] : [x, y + i]));
}
/** The squares between a car and the way out, nearest first. */
export function ahead({ x, y, dir, long }, n) {
  const [dx, dy] = STEP[dir], found = [];
  let cx = dx > 0 ? x + long : dx < 0 ? x - 1 : x, cy = dy > 0 ? y + long : dy < 0 ? y - 1 : y;
  for (; cx >= 0 && cy >= 0 && cx < n && cy < n; cx += dx, cy += dy) found.push([cx, cy]);
  return found;
}

/** What stops a car, and how many empty squares it has first. */
export function inTheWay(car, cars, n) {
  const path = ahead(car, n);
  for (const [gap, [x, y]] of path.entries()) {
    const blocker = cars.find((other) => other !== car && squares(other).some(([a, b]) => a === x && b === y));
    if (blocker) return { blocker, gap };
  }
  return { blocker: null, gap: path.length };
}

/** For each direction, which squares have nothing on them or between them and the way out. */
function clearWays(cars, n) {
  const full = new Uint8Array(n * n), clear = {};
  for (const car of cars) for (const [x, y] of squares(car)) full[y * n + x] = 1;
  for (const dir of DIRS) {
    const [dx, dy] = STEP[dir], ways = clear[dir] = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) {
      const at = dx + dy > 0 ? n * n - 1 - i : i, x = at % n + dx, y = Math.floor(at / n) + dy; // from the way out inwards
      ways[at] = !full[at] && (x < 0 || y < 0 || x >= n || y >= n || ways[y * n + x]) ? 1 : 0;
    }
  }
  return clear;
}
/** The cars with nothing in their way. */
export function canLeave(cars, n) {
  const clear = clearWays(cars, n);
  return cars.filter((car) => {
    const [next] = ahead(car, n);
    return !next || clear[car.dir][next[1] * n + next[0]];
  });
}

/** How many turns it takes when every car that can leave goes at once. Infinity if some never can. */
export function turnsToEmpty({ n, cars }) {
  let left = cars, turns = 0;
  while (left.length) {
    const going = new Set(canLeave(left, n));
    if (!going.size) return Infinity;
    left = left.filter((car) => !going.has(car));
    turns++;
  }
  return turns;
}

function randomFrom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle(list, random) {
  const mixed = [...list];
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [mixed[i], mixed[j]] = [mixed[j], mixed[i]];
  }
  return mixed;
}

/** Fill the car park starting with the car that will leave last. Each one added has a clear way out past those already
    there, so taking them out again in the opposite order always works. */
function fill(n, lengths, random) {
  const cars = [];
  for (const long of lengths) {
    const clear = clearWays(cars, n), crossed = new Uint32Array(n * n); // which cars that can leave go over each square
    canLeave(cars, n).forEach((car, i) => { for (const [x, y] of ahead(car, n)) crossed[y * n + x] |= 1 << i; });
    let best = null, most = -1;
    for (const dir of DIRS) {
      const [dx, dy] = STEP[dir], wide = dx ? long : 1, tall = dx ? 1 : long, step = dx ? 1 : n;
      for (let y = 0; y <= n - tall; y++) {
        for (let x = 0; x <= n - wide; x++) {
          const first = y * n + x, back = dx + dy > 0 ? first : first + step * (long - 1);
          if (!clear[dir][back]) continue; // so the squares it stands on are empty too
          // Best is to stand in the way of cars that could have left.
          let across = 0, blocks = 0;
          for (let i = 0; i < long; i++) across |= crossed[first + i * step];
          for (; across; across &= across - 1) blocks++;
          const worth = blocks + random() * 1.4;
          if (worth > most) { most = worth; best = { x, y, dir, long }; }
        }
      }
    }
    if (!best) return null;
    cars.push(best);
  }
  return cars;
}

const BACK = { up: 'down', down: 'up', left: 'right', right: 'left' };
/** Good levels take many turns, with two cars able to leave at the start. */
const score = (cars, n) => turnsToEmpty({ n, cars }) - Math.abs(canLeave(cars, n).length - 2) * 1.5;

/** Turn cars to face the other way while that makes a better level that can still be finished. */
function tighten(cars, n) {
  let most = score(cars, n);
  for (let better = true; better;) {
    better = false;
    for (let i = 0; i < cars.length; i++) {
      const turned = cars.map((car, k) => (k === i ? { ...car, dir: BACK[car.dir] } : car));
      if (turnsToEmpty({ n, cars: turned }) === Infinity) continue;
      const now = score(turned, n);
      if (now > most) { most = now; cars = turned; better = true; }
    }
  }
  return { cars, most };
}

// For each star: squares each way, fewest and most vehicles, and how many of them are long.
const SIZES = [
  { n: 5, few: 4, many: 6, long: 0 },
  { n: 6, few: 8, many: 10, long: 2 },
  { n: 7, few: 13, many: 16, long: 6 },
];
const TRIES = 6;

/** The same car park, star and seed always make the same level. */
export function makeLevel(park, star, seed = 0) {
  const { n, few, many, long } = SIZES[star], place = PARKS.indexOf(park);
  const random = randomFrom(place * 1000 + star * 100 + seed * 7919 + 1);
  const count = few + Math.round((many - few) * place / (PARKS.length - 1));
  let best = null;
  for (let i = 0; i < TRIES || !best; i++) {
    const cars = fill(n, shuffle(Array.from({ length: count }, (_, k) => (k < long ? 3 : 2)), random), random);
    if (!cars) continue; // no room for them all this time
    const found = tighten(cars, n);
    if (!best || found.most > best.most) best = found;
  }
  const short = shuffle(SHORT, random), tall = shuffle(LONG, random);
  return { n, cars: best.cars.map((car) => ({ ...car, look: (car.long === 3 ? tall : short).pop() })) };
}
