// What she has made, her stars and the settings, kept on this device only.
// Storage can be full or switched off; the game then still works, it just forgets.

import { usable } from './draw.js';

const PREFIX = 'cakes:';
export const FULL = 40; // things kept; none is ever thrown away to make room
export const MOST = 3; // stars

export function setting(name, fallback) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name)) ?? fallback; } catch { return fallback; }
}
export function setSetting(name, value) {
  try { localStorage.setItem(PREFIX + name, JSON.stringify(value)); } catch { /* nothing more to do */ }
}

// ---- stars, one for each order a friend has had ----------------------------------

const won = setting('stars', {});
export const stars = (name) => won[name] ?? 0;
export function addStar(name) {
  Object.assign(won, setting('stars', {})); // the game may be open twice
  won[name] = Math.min(stars(name) + 1, MOST);
  setSetting('stars', won);
}

// ---- the shelf ---------------------------------------------------------------------

const read = (list) => list.map(usable).filter(Boolean);
let kept = read(setting('made', []));
let forgets = false; // once saving fails, what is in memory is newer than what is saved

function refresh() {
  const now = forgets ? null : setting('made', null);
  if (now) kept = read(now);
}
function write() {
  try { localStorage.setItem(PREFIX + 'made', JSON.stringify(kept)); } catch { forgets = true; }
}

/** Newest first. */
export function made() { refresh(); return kept; }
export const find = (id) => made().find((one) => one.id === id);
/** Keep something as it is now. Returns whether there was room. */
export function keep(one) {
  refresh();
  const at = kept.findIndex(({ id }) => id === one.id);
  if (at >= 0) kept[at] = one;
  else if (kept.length < FULL) kept.unshift(one);
  else return false;
  write();
  return true;
}
export function remove(gone) {
  refresh();
  kept = kept.filter(({ id }) => id !== gone);
  write();
}
