// Works out everything Listen and Find can say, from its own list of scenes, and writes voice/find.json.
// Run it after changing what the game says, then run make.py for the new recordings:
//   node voice/tools/lines.mjs
// A line that is missing here is still said, by the device's own voice.

import { writeFileSync } from 'node:fs';

// Just enough of a browser for the lists to load.
globalThis.window = globalThis;
globalThis.document = { createElementNS: () => ({ setAttribute() {}, getTotalLength: () => 1, getPointAtLength: () => ({ x: 0, y: 0 }) }), baseURI: 'http://localhost/none/' };
globalThis.localStorage = { getItem: () => null, setItem() {} };

const { SCENES } = await import('../../find/js/scenes.js');
const { piecesOf } = await import('../../find/js/voice.js');

const lines = new Set(['You found them all!', ...SCENES.flatMap(({ pool }) => pool).flatMap(({ ask, the }) => [
  `Find ${ask}.`, `Find ${ask},`, `and ${ask}.`, `Yes, ${the}!`, `That's ${the}.`, the])]);

// Check that what the game puts together can be said.
let bad = 0;
for (const { pool } of SCENES) {
  for (const a of pool) for (const b of pool) if (a !== b && !piecesOf(`That's ${b.the}. Find ${a.ask}, and ${b.ask}.`, lines)) { bad++; console.log('cannot say', a.ask, b.ask); }
}

writeFileSync(new URL('../find.json', import.meta.url), JSON.stringify([...lines]).replaceAll('","', '",\n"') + '\n');
console.log(lines.size, 'lines');
if (bad) { console.log(bad, 'could not be said'); process.exit(1); }
