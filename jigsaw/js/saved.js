// Progress and settings, kept on this device only.
// Storage can be full or switched off; the game then still works, it just forgets.

const PREFIX = 'jigsaw:';

export function setting(name, fallback) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name)) ?? fallback; } catch { return fallback; }
}
export function setSetting(name, value) {
  try { localStorage.setItem(PREFIX + name, JSON.stringify(value)); } catch { /* nothing more to do */ }
}

// For each picture and size, a 1 for every piece in place and a 0 for every loose one.
const puzzles = setting('puzzles', {});

export function load(id, size, count) {
  const text = puzzles[`${id}/${size}`];
  return Array.from({ length: count }, (_, i) => (text?.length === count ? Number(text[i]) : 0));
}

export function save(id, size, placed) {
  if (placed.includes(1)) puzzles[`${id}/${size}`] = placed.join('');
  else delete puzzles[`${id}/${size}`];
  setSetting('puzzles', puzzles);
}

/** How much of a puzzle is done, 0 to 1. */
export function share(id, size) {
  const text = puzzles[`${id}/${size}`] ?? '';
  return text ? text.replaceAll('0', '').length / text.length : 0;
}
