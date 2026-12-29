// Progress and settings, kept on this device only.
// Storage can be full or switched off; the game then still works, it just forgets.

const PREFIX = 'colour-tile:';

function read(key) {
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}
function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, value);
  } catch { /* nothing more to do */ }
}

export function setting(name, fallback) {
  try { return JSON.parse(read('set:' + name)) ?? fallback; } catch { return fallback; }
}
export const setSetting = (name, value) => write('set:' + name, JSON.stringify(value));

// How much of each picture is done, 0 to 1, for the gallery.
const shares = setting('shares', {});
export const share = (id, size) => shares[id + '/' + size] ?? 0;

/** Tiles are saved four to a letter, as hex. */
export function save(id, size, done) {
  const count = done.reduce((a, b) => a + b, 0);
  if (!count) return;
  let text = '';
  for (let i = 0; i < done.length; i += 4) {
    text += (done[i] | (done[i + 1] || 0) << 1 | (done[i + 2] || 0) << 2 | (done[i + 3] || 0) << 3).toString(16);
  }
  write(`pic:${id}/${size}`, text);
  shares[id + '/' + size] = count / done.length;
  setSetting('shares', shares);
}

export function load(id, size, length) {
  const done = new Uint8Array(length);
  const text = read(`pic:${id}/${size}`);
  if (text?.length === Math.ceil(length / 4)) {
    for (let i = 0; i < length; i++) done[i] = parseInt(text[i >> 2], 16) >> (i & 3) & 1;
  }
  return done;
}

export function clear(id, size) {
  write(`pic:${id}/${size}`, null);
  delete shares[id + '/' + size];
  setSetting('shares', shares);
}
