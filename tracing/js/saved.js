// Stars and settings, kept on this device only.
// Storage can be full or switched off; the game then still works, it just forgets.

const PREFIX = 'tracing:';
export const MOST = 3; // stars for each number or letter

export function setting(name, fallback) {
  try { return JSON.parse(localStorage.getItem(PREFIX + name)) ?? fallback; } catch { return fallback; }
}
export function setSetting(name, value) {
  try { localStorage.setItem(PREFIX + name, JSON.stringify(value)); } catch { /* nothing more to do */ }
}

const earned = setting('stars', {});

export const stars = (id) => earned[id] ?? 0;
export function addStar(id) {
  earned[id] = Math.min(stars(id) + 1, MOST);
  setSetting('stars', earned);
}
