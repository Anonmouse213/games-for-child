// Cuts a square picture into jigsaw pieces. The same seed always gives the same cut.

/** How far a knob can stick out of its piece, as a share of the piece's width. */
export const KNOB = 0.32;

function randomFrom(seed) {
  let s = 2166136261;
  for (const letter of seed) s = Math.imul(s ^ letter.charCodeAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One wavy side with a knob, as three bezier curves: [distance along, distance out]. */
function side(random) {
  const way = random() < 0.5 ? -1 : 1;
  const [a, b, c, d, e] = Array.from({ length: 5 }, () => (random() - 0.5) * 0.08);
  return [
    [0, 0], [0.2, a], [0.5 + b + d, -0.1 + c],
    [0.4 + b, 0.1 + c], [0.3 + b - d, 0.3 + c], [0.7 + b - d, 0.3 + c],
    [0.6 + b, 0.1 + c], [0.5 + b + d, -0.1 + c], [0.8, e], [1, 0],
  ].map(([along, out]) => [along, out * way]);
}

/** Returns outline(row, col, cell, x, y): a piece's outline when the picture's corner is at x, y. */
export function cut(seed, n) {
  const random = randomFrom(seed);
  const sides = () => Array.from({ length: n - 1 }, () => Array.from({ length: n }, () => side(random)));
  const across = sides(); // across[r][c] is under row r
  const down = sides();   // down[c][r] is to the right of column c

  return (r, c, cell, x, y) => {
    const flat = [[0, 0], [1, 0]];
    const level = (row) => (across[row - 1]?.[c] ?? flat).map(([along, out]) => [c + along, row + out]);
    const upright = (col) => (down[col - 1]?.[r] ?? flat).map(([along, out]) => [col + out, r + along]);
    const path = new Path2D();
    path.moveTo(x + c * cell, y + r * cell);
    for (const line of [level(r), upright(c + 1), level(r + 1).reverse(), upright(c).reverse()]) {
      const p = line.flatMap(([px, py]) => [x + px * cell, y + py * cell]);
      if (line.length === 2) path.lineTo(p[2], p[3]);
      else for (let i = 2; i < p.length; i += 6) path.bezierCurveTo(...p.slice(i, i + 6));
    }
    path.closePath();
    return path;
  };
}
