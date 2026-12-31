// Checks that every level, and many of the endless extra ones, can be finished. From the main folder:
//   node parking/tools/check.mjs
// Add 1, 2 or 3 to check only that star.
// It plays each level by its own simple rules on a grid, not with the game's own code, so a mistake in one shows up.

import { makeLevel, PARKS } from '../js/levels.js';

const STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const EXTRA = 100;
const STARS = process.argv[2] ? [Number(process.argv[2]) - 1] : [0, 1, 2];
const problems = [], notes = [[], [], []];

function play({ n, cars }, pick) {
  const grid = Array.from({ length: n }, () => Array(n).fill(null));
  cars.forEach((car, id) => {
    const across = car.dir === 'left' || car.dir === 'right';
    for (let i = 0; i < car.long; i++) {
      const x = car.x + (across ? i : 0), y = car.y + (across ? 0 : i);
      if (grid[y]?.[x] !== null) throw new Error('a car is on top of another, or outside');
      grid[y][x] = id;
    }
  });
  const left = new Set(cars.keys());
  let first = null;
  while (left.size) {
    const free = [...left].filter((id) => {
      const { x, y, dir } = cars[id], [dx, dy] = STEP[dir];
      for (let cx = x, cy = y; cx >= 0 && cy >= 0 && cx < n && cy < n; cx += dx, cy += dy) {
        if (grid[cy][cx] !== null && grid[cy][cx] !== id) return false;
      }
      return true;
    });
    first ??= free.length;
    if (!free.length) throw new Error(`stuck with ${left.size} left`);
    const gone = pick(free);
    left.delete(gone);
    for (const row of grid) row.forEach((id, x) => { if (id === gone) row[x] = null; });
  }
  return first;
}

let levels = 0;
for (const park of PARKS) {
  for (const star of STARS) {
    for (let seed = 0; seed <= EXTRA; seed++) {
      const level = makeLevel(park, star, seed), where = `${park.key}, star ${star + 1}, seed ${seed}`;
      levels++;
      try {
        const names = level.cars.map((car) => car.look?.name);
        if (names.includes(undefined) || new Set(names).size !== names.length) throw new Error('two vehicles the same, or one with no look');
        const first = play(level, (free) => free[0]);
        // However the child plays, it must come out.
        for (let i = 0; i < 5; i++) play(level, (free) => free[Math.floor(Math.random() * free.length)]);
        if (!seed) notes[star].push(`${level.cars.length}/${first}`);
      } catch (e) { problems.push(`${where}: ${e.message}`); }
    }
  }
}
STARS.forEach((star) => console.log(`star ${star + 1}, vehicles/can leave at the start: ${notes[star].join('  ')}`));
console.log(problems.length ? problems.join('\n') : `All ${levels} levels can be finished.`);
process.exitCode = problems.length ? 1 : 0;
