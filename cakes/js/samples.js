// One finished example of each food, for the first screen and the picture on the games page.

import { regionOf } from './draw.js';
import { foodOf, fresh } from './foods.js';

const ctx = document.createElement('canvas').getContext('2d');
/** Sprinkles that fall in the same places every time. */
function sprinkle(d, kinds, many) {
  const region = new Path2D(regionOf(d));
  let seed = 7;
  const next = (below) => { seed = (seed * 16807) % 2147483647; return seed % below; };
  while (d.bits.length < many) {
    const x = next(1000), y = next(1000);
    if (ctx.isPointInPath(region, x, y)) d.bits.push([kinds[d.bits.length % kinds.length], x, y, next(90)]);
  }
  return d;
}
const make = (key, more, ...items) => ({ ...fresh(foodOf.get(key), 'panda'), ...more, items: items.map(([p, x, y, r = 0], v) => ({ p, x, y, r, v })) });

export const SAMPLES = new Map([
  ['cake', sprinkle(make('cake', { layers: '2', icing: 'pink' }, ['candle', 420, 290], ['candle', 580, 290], ['candle', 500, 315], ['cream', 300, 720], ['strawberry', 433, 755], ['cream', 567, 755], ['strawberry', 700, 720]), ['rainbow'], 70)],
  ['cupcake', sprinkle(make('cupcake', { case: 'blue', icing: 'white' }, ['cherry', 500, 190]), ['stars', 'hearts', 'rainbow'], 45)],
  ['muffin', make('muffin', { case: 'yellow' }, ['blueberry', 455, 265], ['blueberry', 540, 262])],
  ['doughnut', sprinkle(make('doughnut', { icing: 'chocolate' }), ['rainbow'], 90)],
  ['pizza', sprinkle(make('pizza', { icing: 'tomato', cooked: true }, ['tomato', 330, 350], ['mushroom', 560, 310], ['olive', 700, 440], ['basil', 470, 480, 30], ['pepper', 300, 560], ['tomato', 640, 620], ['mushroom', 450, 680, -20], ['basil', 740, 560, -40]), ['cheese'], 110)],
  ['icecream', sprinkle(make('icecream', { flavour: 'strawberry', second: 'mint', third: 'vanilla' }, ['wafer', 610, 180, 20], ['cherry', 480, 130]), ['rainbow'], 30)],
]);
