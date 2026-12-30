// Birthday orders: what each friend asks for, and whether they have got it.

import { FOODS, foodOf, FRIENDS } from './foods.js';
import { several, topping } from './toppings.js';

const between = (from, to) => from + Math.floor(Math.random() * (to - from + 1));
const any = (list) => list[between(0, list.length - 1)];

/** Each star asks for more: a topping to count, then icing too, then two toppings and candles. */
export function orderFor(who, stars) {
  const level = Math.min(stars, 2), at = FRIENDS.findIndex(({ name }) => name === who);
  const food = stars > 2 ? any(FOODS) : FOODS[(at + stars * 2) % FOODS.length], wants = [];
  if (food.flavours.length > 1) wants.push({ kind: 'flavour', key: any(food.flavours).key });
  if (level || food.flavours.length === 1) {
    const row = any(food.rows.filter(({ extra }) => !extra));
    wants.push({ kind: 'choice', row: row.key, key: any(row.of.slice(1)).key }); // never what it starts as
  }
  if (level) wants.push({ kind: 'paint', key: any(food.tabs[0].paints).key });
  const kinds = food.tabs[2].toppings, first = any(kinds);
  wants.push({ kind: 'topping', key: first, many: level ? between(2, 5) : between(1, 3) });
  if (level > 1) wants.push({ kind: 'topping', key: any(kinds.filter((one) => one !== first)), many: between(2, 4) }, { kind: 'topping', key: 'candle', many: between(3, 6) });
  return { food: food.key, wants };
}

export const optionOf = (food, want) => food.rows.find(({ key }) => key === want.row).of.find(({ key }) => key === want.key);
const paintName = (food, key) => food.tabs[0].paints.find((one) => one.key === key).name;
const list = (words) => (words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words[0]);

/** "The fox wants a chocolate cake in a heart shape, with pink icing and 3 cherries." */
export function sentence(who, order) {
  const food = foodOf.get(order.food), flavour = order.wants.find(({ kind }) => kind === 'flavour'), choice = order.wants.find(({ kind }) => kind === 'choice');
  const top = order.wants.filter(({ kind }) => kind === 'paint' || kind === 'topping').map((want) => (want.kind === 'paint' ? paintName(food, want.key) : several(want.key, want.many)));
  return `The ${who} wants ${flavour ? 'a' : food.a} ${flavour ? `${flavour.key} ` : ''}${food.name}${choice ? ` ${optionOf(food, choice).words}` : ''}, with ${list(top)}.`;
}

/** What is still not right, in words, or nothing. iced(key): whether that icing is on. */
export function missing(order, want, d, iced) {
  const food = foodOf.get(order.food);
  if (want.kind === 'flavour') return d.flavour === want.key ? '' : `${want.key}, please!`;
  if (want.kind === 'choice') return d[want.row] === want.key ? '' : `${food.a === 'an' ? 'An' : 'A'} ${food.name} ${optionOf(food, want).words}, please!`;
  if (want.kind === 'paint') return iced(want.key) ? '' : `${paintName(food, want.key)}, please!`;
  const many = d.items.filter(({ p }) => p === want.key).length;
  if (many === want.many) return '';
  return `${several(want.key, want.many)}, please! ${many ? `There ${many === 1 ? 'is' : 'are'} ${many}. ${many > want.many ? 'Too many!' : 'Not enough yet.'}` : `There is no ${topping(want.key)} yet.`}`;
}
