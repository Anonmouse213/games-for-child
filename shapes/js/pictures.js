// The shapes, and the pictures they build.
//
// Everything is measured in units, one square of an unseen grid. Shapes sit on whole units and turn a
// quarter at a time, so what fits can be worked out exactly.

const C = { red: '#f2604d', orange: '#ff9a3d', yellow: '#ffcf33', green: '#4cb85c', teal: '#35b3b0', blue: '#4a9df0', purple: '#9a72e6', pink: '#ff83b5', brown: '#a9744a', cream: '#f7d9a0', grey: '#9aa8c4' };

// w, h: size before turning. same: quarter turns until it looks the same again. has: whether a point is inside.
const square = (n) => ({ name: 'square', w: n, h: n, same: 1, path: `M0 0H${n}V${n}H0Z`, has: () => true });
const oblong = (w) => ({ name: 'rectangle', w, h: 1, same: 2, path: `M0 0H${w}V1H0Z`, has: () => true });
const corner = (n) => ({ name: 'triangle', w: n, h: n, same: 4, path: `M0 0L${n} ${n}H0Z`, has: (x, y) => y > x }); // the square corner is at the bottom left
const roof = (n) => ({ name: 'triangle', w: 2 * n, h: n, same: 4, path: `M0 ${n}L${n} 0 ${2 * n} ${n}Z`, has: (x, y) => Math.abs(x - n) < y });
const half = (n) => ({ name: 'half circle', w: 2 * n, h: n, same: 4, path: `M0 ${n}A${n} ${n} 0 0 1 ${2 * n} ${n}Z`, has: (x, y) => Math.hypot(x - n, y - n) < n });
const quarter = (n) => ({ name: 'quarter circle', w: n, h: n, same: 4, path: `M0 0A${n} ${n} 0 0 1 ${n} ${n}H0Z`, has: (x, y) => Math.hypot(x, y - n) < n });

export const KINDS = {
  square1: square(1), square2: square(2), oblong2: oblong(2), oblong3: oblong(3), corner1: corner(1), corner2: corner(2),
  roof1: roof(1), roof2: roof(2), half1: half(1), half2: half(2), quarter1: quarter(1), quarter2: quarter(2),
};

/** Width and height after some quarter turns. */
export function sizeOf(kind, turn) {
  const { w, h } = KINDS[kind];
  return turn % 2 ? [h, w] : [w, h];
}

// Points spread over each unit, leaving out its diagonals because the edges of triangles run along them.
const FINE = 6, SPOTS = [];
for (let i = 0; i < FINE; i++) for (let j = 0; j < FINE; j++) if (i !== j && i + j !== FINE - 1) SPOTS.push([(i + 0.5) / FINE, (j + 0.5) / FINE]);

/** The points a shape covers with its top left corner at x and y, each as a number. */
export function covers({ kind, x, y, turn }) {
  const { w, h, has } = KINDS[kind], [across, down] = sizeOf(kind, turn), found = [];
  for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) for (const [a, b] of SPOTS) {
    const u = i + a, v = j + b; // turn the point back to find it on the shape as it was drawn
    const [p, q] = [[u, v], [v, h - u], [w - u, h - v], [w - v, u]][turn % 4];
    if (has(p, q)) found.push(Math.round((y + v) * 2 * FINE) * 1000 + Math.round((x + u) * 2 * FINE));
  }
  return found;
}

/** A shape drawn in place, as SVG. */
export function shapeAt({ kind, x, y, turn }, look = '') {
  const { w, h, path } = KINDS[kind], [across, down] = sizeOf(kind, turn);
  return `<path ${look} d="${path}" transform="translate(${x + across / 2} ${y + down / 2}) rotate(${turn % 4 * 90}) translate(${-w / 2} ${-h / 2})"/>`;
}

const eye = (x, y, r = 0.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1d2b53"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;
const smile = (x, y, r = 0.35) => `<path d="M${x - r} ${y}Q${x} ${y + r * 1.3} ${x + r} ${y}" fill="none" stroke="#1d2b53" stroke-width=".11" stroke-linecap="round"/>`;
const pane = (x, y, s = 0.8) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx=".08" fill="#c9ecff" stroke="#fff" stroke-width=".1"/>`;
const wheel = (x, y) => `<circle cx="${x}" cy="${y}" r=".42" fill="#fff"/><circle cx="${x}" cy="${y}" r=".16" fill="#1d2b53"/>`;
const spot = (x, y, r, c = '#fff') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const line = (d, c, w = 0.12) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// shapes: [kind, x, y, quarter turns, colour]. extras: drawn on top once it is built.
export const PICTURES = [
  { key: 'heart', name: 'a heart', shapes: [['half1', 0, 0, 0, C.red], ['half1', 2, 0, 0, C.pink], ['roof2', 0, 1, 2, C.red]],
    extras: eye(1.35, 1.25) + eye(2.65, 1.25) + smile(2, 1.6) },
  { key: 'mushroom', name: 'a mushroom', shapes: [['quarter2', 0, 0, 3, C.red], ['quarter2', 2, 0, 0, C.red], ['square2', 1, 2, 0, C.cream]],
    extras: spot(1.2, 1.1, 0.3) + spot(2.5, 0.65, 0.24) + spot(3.2, 1.45, 0.26) + spot(2.1, 1.55, 0.18) + eye(1.6, 2.8, 0.17) + eye(2.4, 2.8, 0.17) + smile(2, 3.1, 0.28) },
  { key: 'house', name: 'a house', shapes: [['roof2', 0, 0, 0, C.red], ['square2', 0, 2, 0, C.cream], ['square2', 2, 2, 0, C.yellow]],
    extras: pane(0.55, 2.5) + `<path d="M2.6 4V3a.5.5 0 0 1 1 0V4Z" fill="${C.brown}"/>` + spot(3.4, 3.45, 0.06, '#fff') + spot(2, 1.25, 0.32, '#fff') + spot(2, 1.25, 0.21, '#c9ecff') },
  { key: 'pinwheel', name: 'a pinwheel', shapes: [['corner2', 0, 0, 0, C.pink], ['corner2', 2, 0, 1, C.yellow], ['corner2', 2, 2, 2, C.blue], ['corner2', 0, 2, 3, C.green]],
    extras: spot(2, 2, 0.32, '#fff') + spot(2, 2, 0.16, C.red) },
  { key: 'ice-cream', name: 'an ice cream', shapes: [['quarter2', 0, 0, 3, C.pink], ['quarter2', 2, 0, 0, C.brown], ['corner2', 0, 2, 2, C.orange], ['corner2', 2, 2, 1, C.yellow]],
    extras: line('M.9 1.2l.25.2M1.500.6l.1.3M2.500.5l.25.15M3.200 1.200l-.1.300M1.500 1.500h.3M2.400 1.350l.200-.200', '#fff', 0.13) + line('M1 2.080L2.500 3.450M2 2.080L3 2.950M3 2.080L1.500 3.450M2 2.080L1 2.950', '#c9762d', 0.07) },
  { key: 'fish', name: 'a fish', shapes: [['half2', 0, 0, 0, C.orange], ['half2', 0, 2, 2, C.yellow], ['roof1', 4, 1, 3, C.red]],
    extras: eye(1, 1.3, 0.26) + smile(0.95, 2.35, 0.4) + line('M2.300 1.500Q2.700 2 2.300 2.500M3 1.500Q3.400 2 3 2.500', '#ffffffb0') },
  { key: 'butterfly', name: 'a butterfly', shapes: [['quarter2', 0, 0, 3, C.purple], ['quarter2', 3, 0, 0, C.purple], ['oblong3', 2, 0, 1, C.brown], ['quarter1', 1, 2, 2, C.pink], ['quarter1', 3, 2, 1, C.pink]],
    extras: spot(1.2, 1.2, 0.34, C.yellow) + spot(3.8, 1.2, 0.34, C.yellow) + eye(2.3, 0.5, 0.12) + eye(2.7, 0.5, 0.12) + smile(2.5, 0.75, 0.18) + line('M2.300 0Q2.200-.4 1.900-.45M2.700 0Q2.800-.4 3.100-.45', C.brown, 0.1) },
  { key: 'boat', name: 'a boat', shapes: [['corner1', 1, 1, 3, C.yellow], ['corner2', 2, 0, 0, C.orange], ['corner1', 0, 2, 2, C.blue], ['oblong2', 1, 2, 0, C.blue], ['corner1', 3, 2, 1, C.blue]],
    extras: spot(1.35, 2.45, 0.17) + spot(2, 2.45, 0.17) + spot(2.65, 2.45, 0.17) + line('M-.2 3.150Q.150 2.900.500 3.150T1.200 3.150 1.900 3.150 2.600 3.150 3.300 3.150 4 3.150', C.teal, 0.14) },
  { key: 'duck', name: 'a duck', shapes: [['quarter2', 2, 0, 3, C.yellow], ['corner1', 4, 1, 0, C.orange], ['corner1', 0, 1, 0, C.yellow], ['quarter2', 0, 2, 2, C.yellow], ['quarter2', 2, 2, 1, C.yellow]],
    extras: eye(3.3, 0.95, 0.2) + line('M1.200 2.500Q1.900 3.500 2.800 2.600', '#e0a010') },
  { key: 'robot', name: 'a robot', shapes: [['square2', 1, 0, 0, C.grey], ['oblong2', 0, 2, 1, C.orange], ['square2', 1, 2, 0, C.teal], ['oblong2', 3, 2, 1, C.orange], ['square1', 1, 4, 0, C.purple], ['square1', 2, 4, 0, C.purple]],
    extras: spot(1.55, 0.8, 0.28) + spot(2.45, 0.8, 0.28) + eye(1.55, 0.8, 0.15) + eye(2.45, 0.8, 0.15) + line('M1.500 1.450H2.500', '#1d2b53') + spot(1.6, 2.6, 0.16, C.red) + spot(2.05, 2.6, 0.16, C.yellow) + spot(2.5, 2.6, 0.16, C.green) + line('M1.500 3.200H2.500M1.500 3.500H2.500', '#ffffffb0', 0.1) + line('M2 0V-.3', C.grey) + spot(2, -0.35, 0.14, C.red) },
  { key: 'rocket', name: 'a rocket', shapes: [['roof1', 1, 0, 0, C.red], ['square2', 1, 1, 0, C.blue], ['square2', 1, 3, 0, C.teal], ['corner1', 0, 4, 3, C.red], ['corner1', 3, 4, 0, C.red], ['roof1', 1, 5, 2, C.yellow]],
    extras: spot(2, 2, 0.55) + spot(2, 2, 0.4, '#c9ecff') + spot(2, 3.7, 0.18) + spot(2, 4.3, 0.18) + `<path d="M1.500 5H2.500L2 5.500Z" fill="${C.orange}"/>` },
  { key: 'tree', name: 'a tree', shapes: [['roof1', 1, 0, 0, C.green], ['corner2', 0, 1, 3, C.teal], ['corner2', 2, 1, 0, C.green], ['corner2', 0, 3, 3, C.green], ['corner2', 2, 3, 0, C.teal], ['oblong2', 1, 5, 0, C.brown]],
    extras: spot(1.4, 2.5, 0.17, C.red) + spot(2.5, 2.2, 0.17, C.yellow) + spot(1.2, 4.6, 0.17, C.yellow) + spot(2.1, 4.1, 0.17, C.pink) + spot(3.1, 4.6, 0.17, C.red) + `<path transform="translate(2 -.05) scale(.42)" fill="${C.yellow}" d="M0-1L.29-.4.95-.31.48.15.59.81 0 .5-.59.81-.48.15-.95-.31-.29-.4Z"/>` },
  { key: 'cat', name: 'a cat', shapes: [['corner1', 0, 0, 0, C.orange], ['corner1', 3, 0, 3, C.orange], ['square2', 0, 1, 0, C.orange], ['square2', 2, 1, 0, C.orange], ['corner1', 0, 3, 2, C.orange], ['oblong2', 1, 3, 0, C.cream], ['corner1', 3, 3, 1, C.orange]],
    extras: eye(1.1, 1.9, 0.26) + eye(2.9, 1.9, 0.26) + `<path d="M1.780 2.450H2.220L2 2.700Z" fill="${C.pink}" stroke="${C.pink}" stroke-width=".1" stroke-linejoin="round"/>` + smile(1.78, 2.85, 0.22) + smile(2.22, 2.85, 0.22) + line('M.8 2.600L-.1 2.450M.8 2.850L-.1 3M3.200 2.600L4.100 2.450M3.200 2.850L4.100 3', '#1d2b53', 0.07) },
  { key: 'castle', name: 'a castle', shapes: [['roof1', 0, 0, 0, C.pink], ['roof1', 4, 0, 0, C.pink], ['square2', 0, 1, 0, C.purple], ['square2', 4, 1, 0, C.purple], ['square2', 0, 3, 0, C.grey], ['square2', 2, 3, 0, C.purple], ['square2', 4, 3, 0, C.grey]],
    extras: pane(0.65, 1.6, 0.7) + pane(4.65, 1.6, 0.7) + `<path d="M2.400 5V4.200a.6.6 0 0 1 1.200 0V5Z" fill="${C.brown}"/>` + line('M1 0V-.45M5 0V-.45', C.brown, 0.08) + `<path d="M1-.45L1.500-.3 1-.15ZM5-.45L5.500-.3 5-.15Z" fill="${C.red}"/>` },
  { key: 'car', name: 'a car', shapes: [['corner1', 1, 0, 3, C.blue], ['oblong2', 2, 0, 0, C.blue], ['corner1', 4, 0, 0, C.blue], ['oblong3', 0, 1, 0, C.red], ['oblong3', 3, 1, 0, C.red], ['half1', 0, 2, 2, C.grey], ['half1', 4, 2, 2, C.grey]],
    extras: pane(2.15, 0.18, 0.72) + pane(3.13, 0.18, 0.72) + wheel(1, 2.35) + wheel(5, 2.35) + spot(5.75, 1.4, 0.16, C.yellow) },
  { key: 'train', name: 'a train', shapes: [['square2', 0, 0, 0, C.red], ['square1', 3, 0, 0, C.yellow], ['oblong2', 2, 1, 0, C.green], ['quarter1', 4, 1, 0, C.green], ['oblong3', 0, 2, 0, C.blue], ['oblong2', 3, 2, 0, C.blue], ['half1', 0, 3, 2, C.grey], ['half1', 3, 3, 2, C.grey]],
    extras: pane(0.5, 0.5, 1) + wheel(1, 3.35) + wheel(4, 3.35) + spot(3.4, -0.4, 0.22) + spot(3, -0.6, 0.3) },
].map(({ shapes, ...picture }) => {
  const slots = shapes.map(([kind, x, y, turn, colour]) => ({ kind, x, y, turn, colour }));
  return { ...picture, slots, w: Math.max(...slots.map((s) => s.x + sizeOf(s.kind, s.turn)[0])), h: Math.max(...slots.map((s) => s.y + sizeOf(s.kind, s.turn)[1])) };
});
export const byKey = new Map(PICTURES.map((picture) => [picture.key, picture]));

export const MARGIN = 0.7; // room round a picture, for what sticks out

/** A finished picture, as SVG. */
export function drawing({ w, h, extras }, slots) {
  return `<svg class="art" viewBox="${-MARGIN} ${-MARGIN} ${w + 2 * MARGIN} ${h + 2 * MARGIN}" aria-hidden="true">${slots.map((slot) => shapeAt(slot, `class="tile" style="--c:${slot.colour}"`)).join('')}${extras}</svg>`;
}
