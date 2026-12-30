import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import * as voice from '../../tracing/js/voice.js';
import * as saved from './saved.js';
import { backdrop, byKey, SCENES } from './scenes.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
// Each star is harder: more to look through, then two things to remember at once.
const LEVELS = [{ things: 7, turns: 5, each: 1 }, { things: 10, turns: 6, each: 1 }, { things: 12, turns: 4, each: 2 }];
const PATIENCE = 9000; // with nothing tapped for this long, ask again, then show where it is
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
const pick = (list, many) => {
  const from = [...list];
  return Array.from({ length: many }, () => from.splice(Math.floor(Math.random() * from.length), 1)[0]);
};

let game = null; // a new one each time a scene is opened
let stopConfetti = () => {};

// ---- moving between screens -------------------------------------------------
// The address says what is open (#farm), so the phone's own back button does
// what a child expects.

function go(hash, { replace = false } = {}) {
  const depth = (history.state?.depth ?? 0) + (replace ? 0 : 1);
  history[replace ? 'replaceState' : 'pushState']({ depth }, '', hash ? '#' + hash : location.pathname + location.search);
  show();
}
function goBack() {
  if (history.state?.depth) history.back();
  else go('', { replace: true });
}
addEventListener('popstate', show);

function show() {
  const scene = byKey.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !scene;
  $('#gallery').hidden = !!scene;
  if (scene) play(scene);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

const starRow = (won, latest) => Array.from({ length: saved.MOST }, (_, i) => icon('star', (i < won ? 'won' : '') + (i === latest ? ' new' : ''))).join('');

function drawGallery() {
  $('#wall').replaceChildren(...SCENES.map((scene) => {
    const won = saved.stars(scene.key), button = document.createElement('button');
    button.className = 'pic scene';
    button.setAttribute('aria-label', `${scene.title}, ${won} of ${saved.MOST} stars`);
    const shown = scene.show.map((name) => `<span class="thing">${scene.pool.find((thing) => thing.name === name).html}</span>`).join('');
    button.innerHTML = `${backdrop(scene)}<span class="few">${shown}</span><span class="stars">${starRow(won)}</span>`;
    button.onclick = () => { sound.pick(); go(scene.key); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

function play(scene) {
  const won = saved.stars(scene.key), level = Math.min(won, LEVELS.length - 1), { things, turns, each } = LEVELS[level];
  const pool = level === 0 && scene.easy ? scene.pool.slice(0, scene.easy) : scene.pool;
  const here = pick(pool, things).map((thing) => {
    const el = document.createElement('button');
    el.className = 'thing';
    el.setAttribute('aria-label', thing.name);
    el.innerHTML = thing.html;
    const one = { ...thing, el, size: 1 - Math.random() * .16, x: Math.random(), y: Math.random() };
    if (thing.turns && level && Math.random() < .5) el.classList.add('turned');
    el.addEventListener('pointerdown', (e) => { if (!e.button) tapped(one); });
    el.addEventListener('click', (e) => { if (e.detail === 0) tapped(one); }); // the keyboard
    return one;
  });
  const rank = { high: 0, '': 1, low: 2 };
  here.sort((a, b) => rank[a.place] - rank[b.place]); // the sort keeps the rest in their random order
  const wanted = pick(here, turns * each);
  game = { scene, things: here, turns: Array.from({ length: turns }, (_, i) => wanted.slice(i * each, (i + 1) * each)), turn: 0, left: [], misses: 0, waits: 0 };
  $('#scene').innerHTML = backdrop(scene);
  $('#scene').append(...here.map(({ el }) => el));
  $('#play').classList.remove('won');
  $('#pips').innerHTML = '<i></i>'.repeat(turns * each);
  drawStars(won);
  place();
  ask();
}

/** Give each thing its own part of the scene, so none is ever on top of another. */
function place() {
  if (!game) return;
  const { things } = game, many = things.length, edge = 6;
  const wide = $('#scene').clientWidth - edge * 2, high = $('#scene').clientHeight - edge * 2;
  if (wide <= 0 || high <= 0) return;
  let rows = 1, best = 0;
  for (let r = 1; r <= many; r++) {
    const side = Math.min(wide / Math.ceil(many / r), high / r);
    if (side > best) { best = side; rows = r; }
  }
  for (let row = 0; row < rows; row++) {
    const from = Math.round(row * many / rows), to = Math.round((row + 1) * many / rows), cell = wide / (to - from);
    things.slice(from, to).forEach(({ el, size, x, y }, i) => {
      const side = Math.min(best * .97, 210) * size;
      el.style.width = el.style.height = side + 'px';
      el.style.left = edge + cell * i + (cell - side) * x + 'px';
      el.style.top = edge + high / rows * row + (high / rows - side) * y + 'px';
      el.style.setProperty('--side', side + 'px');
    });
  }
}
new ResizeObserver(place).observe($('#scene'));

function drawStars(won, latest) {
  $('#stars').innerHTML = starRow(won, latest);
  $('#stars').setAttribute('aria-label', `${won} of ${saved.MOST} stars`);
}

/** Older saved copies of the voice cannot say whether they work. */
const canSpeak = () => voice.canSpeak?.() ?? true;
const write = (things, look) => {
  $('#word').textContent = things.map(({ name }) => name).join(' + ');
  $('#word').className = look;
};
const request = () => `Find ${game.left.map(({ ask }) => ask).join(', and ')}.`;

/** Say what to find next. */
function ask() {
  const mine = game;
  Object.assign(mine, { left: [...mine.turns[mine.turn]], misses: 0, waits: 0, busy: false });
  write([], '');
  askAgain();
  // If this device turns out to have no voice, write it down instead.
  setTimeout(() => { if (game === mine && !mine.busy && !mine.won && voice.hasSpoken?.() === false) writeWanted(); }, 2500);
}
const writeWanted = () => write(game.left, 'wanted');

function askAgain(before = '') {
  if (!canSpeak()) writeWanted();
  voice.say(before + request());
  again($('#ear'), 'talk');
  waitThenHelp();
}

function waitThenHelp() {
  const mine = game;
  clearTimeout(mine.wait);
  mine.wait = setTimeout(() => {
    if (++mine.waits > 1) point();
    askAgain();
  }, PATIENCE);
}

/** Show where the next thing is. */
const point = () => game.left[0].el.classList.add('here');

function again(element, look) {
  element.classList.remove(look);
  void element.offsetWidth; // restart the animation
  element.classList.add(look);
}

function tapped(thing) {
  const mine = game;
  if (mine.won) { // all found: every tap just says what it is
    sound.paint();
    again(thing.el, 'right');
    voice.say(thing.the);
    write([thing], 'found');
    return;
  }
  if (mine.busy) return;
  if (mine.left.includes(thing)) return found(thing);
  if (mine.turns[mine.turn].includes(thing)) return again(thing.el, 'right'); // the first of two, tapped again
  sound.wrong();
  again(thing.el, 'no');
  if (++mine.misses > 1) point();
  askAgain(`That's ${thing.the}. `);
}

async function found(thing) {
  const mine = game;
  mine.left = mine.left.filter((other) => other !== thing);
  mine.misses = mine.waits = 0;
  thing.el.classList.remove('here');
  again(thing.el, 'right');
  $('#pips i:not(.on)').className = 'on';
  sound.colourDone();
  navigator.vibrate?.(30);
  write([thing], 'found');
  if (mine.left.length) { // one of two: the other still has to be remembered
    thing.el.classList.add('got');
    voice.say(`Yes, ${thing.the}!`);
    if (!canSpeak()) setTimeout(() => { if (game === mine && !mine.busy) writeWanted(); }, 1200);
    return waitThenHelp();
  }
  mine.busy = true;
  clearTimeout(mine.wait);
  const last = mine.turn === mine.turns.length - 1, before = saved.stars(mine.scene.key);
  if (last) saved.addStar(mine.scene.key);
  // Some voices never say they have finished, so do not wait long.
  await Promise.all([Promise.race([voice.say(`Yes, ${thing.the}!`), pause(2200)]), pause(900)]);
  if (game !== mine) return;
  for (const { el } of mine.things) el.classList.remove('got', 'right');
  if (last) return finished(before);
  mine.turn++;
  ask();
}

function finished(before) {
  const won = saved.stars(game.scene.key);
  game.won = true;
  $('#play').classList.add('won');
  drawStars(won, won > before ? won - 1 : undefined);
  for (const { el } of game.things) el.classList.add('dance');
  voice.say('You found them all!');
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
}

function leave() {
  if (!game) return;
  clearTimeout(game.wait);
  game = null;
  $('#scene').replaceChildren();
  stopConfetti();
  voice.hush();
}

$('#ear').onclick = () => { if (game.busy || game.won) return; askAgain(); };
$('#again').onclick = () => { sound.pick(); const { scene } = game; leave(); play(scene); };
$('#next').onclick = () => { sound.pick(); go(SCENES[(SCENES.indexOf(game.scene) + 1) % SCENES.length].key, { replace: true }); };

// ---- buttons ----------------------------------------------------------------

$('#back').onclick = () => { sound.pick(); goBack(); };
$('#home').onclick = (e) => {
  sound.pick();
  // Step back when the games page is where we came from, so the phone's back button stays simple.
  if (!history.state?.depth && document.referrer === $('#home').href) { e.preventDefault(); history.back(); }
};
$('#sound').onclick = () => {
  sound.setMuted(!sound.isMuted());
  saved.setSetting('muted', sound.isMuted());
  drawSound();
  if (sound.isMuted()) voice.hush();
  sound.wake();
  sound.pick();
  if (game.busy || game.won) return;
  write([], '');
  askAgain(); // written down when the sound is off, out loud when it is on
};
function drawSound() {
  $('#sound').innerHTML = icon(sound.isMuted() ? 'mute' : 'sound');
  $('#sound').setAttribute('aria-label', sound.isMuted() ? 'Turn sound on' : 'Turn sound off');
}

$('#help').addEventListener('click', (e) => { if (e.target === $('#help') || e.target.closest('[data-close]')) $('#help').close(); });
$('#grownups').onclick = () => $('#help').showModal();

$('.wordmark').replaceChildren(...[...'ListenandFind'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (!game || game.busy || game.won) return document.hidden && voice.hush();
  if (document.hidden) { clearTimeout(game.wait); voice.hush(); } else askAgain();
});

sound.setMuted(saved.setting('muted', false));
drawSound();
show();

// ---- offline ----------------------------------------------------------------

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then((worker) => {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data === 'all-saved') $('#offline').textContent = 'All pictures are saved, so the game works offline.';
    });
    // Wait for a quiet moment, then save every picture for playing offline.
    const pictures = SCENES.flatMap(({ pool }) => pool.map(({ src }) => src)).filter(Boolean);
    setTimeout(() => worker.active?.postMessage({ save: [...new Set(pictures)] }), 4000);
  });
}
