// Her pictures and the settings, kept on this device only.
// Storage can be full or switched off; the game then still works, it just forgets.
//
// A picture is { id, scene, shape, stickers }, and each sticker is { p, x, y, s, r, f }: which one, where its
// middle is and how wide it is in the units SHAPES gives, how far it is turned, and whether it is flipped.
// Stickers later in the list are in front.

import { sceneOf, stickerOf } from './things.js';

const PREFIX = 'stickers:';
export const FULL = 60; // pictures kept; none is ever thrown away to make room

export function setting(name, fallback) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name)) ?? fallback; } catch { return fallback; }
}
export function setSetting(name, value) {
  try { localStorage.setItem(PREFIX + name, JSON.stringify(value)); } catch { /* nothing more to do */ }
}

const usable = (list) => list.filter((one) => sceneOf.has(one.scene))
  .map((one) => ({ ...one, stickers: one.stickers.filter(({ p }) => stickerOf.has(p)) }));

let kept = usable(setting('pictures', []));
let forgets = false; // once saving fails, what is in memory is newer than what is saved

/** The game may be open twice, so look at what is saved now before changing it. */
function refresh() {
  const now = forgets ? null : setting('pictures', null);
  if (now) kept = usable(now);
}
function write() {
  try { localStorage.setItem(PREFIX + 'pictures', JSON.stringify(kept)); } catch { forgets = true; }
}

/** Newest first. */
export function pictures() { refresh(); return kept; }
export const picture = (id) => pictures().find((one) => one.id === id);

/** Keep a picture as it is now. An empty one is not kept. */
export function keep(one) {
  refresh();
  const at = kept.findIndex(({ id }) => id === one.id);
  if (!one.stickers.length) kept = kept.filter(({ id }) => id !== one.id);
  else if (at < 0) kept.unshift(one);
  else kept[at] = one;
  write();
}
export function remove(gone) {
  refresh();
  kept = kept.filter(({ id }) => id !== gone);
  write();
}
