import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { hush, say } from '../../tracing/js/voice.js';
import { picture, tree, vehicle } from './draw.js';
import { byKey, makeLevel, PARKS } from './levels.js';
import { Lot } from './lot.js';
import * as saved from './saved.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const PATIENCE = [7000, 11000, 16000]; // with nothing tapped for this long, show a car that can leave
const BUMPS = 3; // or after this many bumps in a row
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;

const engine = () => { sound.note(75, 0, 0.55, 0.13, 'sawtooth', 2.6); sound.paint(); };
const beep = () => { sound.note(120, 0, 0.12, 0.2, 'sine', 0.6); for (const at of [0.05, 0.2]) { sound.note(392, at, 0.11, 0.05, 'square'); sound.note(494, at, 0.11, 0.05, 'square'); } };

let game = null; // a new one each time a car park is opened
let stopConfetti = () => {};
const lot = new Lot({ stage: $('#stage'), pad: $('#pad'), trees: $('#trees') }, {
  onLeave: (car) => {
    game.bumps = 0;
    engine();
    navigator.vibrate?.(20);
    say(`The ${car.look.name}`);
    waitThenHelp();
  },
  onBump: (car, blocker) => {
    game.stuck = car;
    beep();
    navigator.vibrate?.(40);
    say(`The ${blocker.look.name} is in the way.`);
    waitThenHelp();
    if (++game.bumps >= BUMPS) lot.hint(car);
  },
  onEmpty: finished,
});

// ---- moving between screens -------------------------------------------------
// The address says what is open (#beach), so the phone's own back button does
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
  const park = byKey.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !park;
  $('#gallery').hidden = !!park;
  if (park) play(park);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

const starRow = (won, latest) => Array.from({ length: saved.MOST }, (_, i) => icon('star', (i < won ? 'won' : '') + (i === latest ? ' new' : ''))).join('');

function drawGallery() {
  $('#wall').replaceChildren(...PARKS.map((park) => {
    const won = saved.stars(park.key), button = document.createElement('button');
    button.className = 'pic';
    button.style.setProperty('--ground', park.ground);
    button.setAttribute('aria-label', `${park.name}, ${won} of ${saved.MOST} stars`);
    button.innerHTML = `${picture(makeLevel(park, 0))}${tree(park.tree).repeat(2)}<span class="stars">${starRow(won)}</span>`;
    button.onclick = () => { sound.pick(); go(park.key); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

/** Each star has more cars. Once all three are won, every puzzle is a new one. */
function play(park) {
  const won = saved.stars(park.key), star = Math.min(won, saved.MOST - 1);
  const seed = won < saved.MOST ? 0 : 1 + Math.floor(Math.random() * 1e6);
  game = { park, star, bumps: 0, stuck: null, level: makeLevel(park, star, seed) };
  $('#after').hidden = true;
  $('#play').style.setProperty('--ground', park.ground);
  lot.open(game.level, park);
  drawStars(won);
  say(star ? `Can you get every car out of ${park.name}?` : `The cars at ${park.name} are stuck! Tap one with nothing in its way.`);
  waitThenHelp();
}

function drawStars(won, latest) {
  $('#stars').innerHTML = starRow(won, latest);
  $('#stars').setAttribute('aria-label', `${won} of ${saved.MOST} stars`);
}

function waitThenHelp() {
  const mine = game;
  clearTimeout(mine.wait);
  mine.wait = setTimeout(() => lot.hint(mine.stuck), PATIENCE[mine.star]);
}

function again(element, look) {
  element.classList.remove(look);
  void element.getBoundingClientRect(); // restart the animation
  element.classList.add(look);
}

function finished() {
  const { park } = game, before = saved.stars(park.key);
  clearTimeout(game.wait);
  saved.addStar(park.key);
  const won = saved.stars(park.key);
  $('#after').hidden = false;
  drawStars(won, won > before ? won - 1 : undefined);
  parade(game.level.cars);
  say('Every car is out! Well done!');
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
}

/** The cars come past one more time, nose to tail. */
function parade(cars) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const line = $('#parade'), wide = line.clientWidth;
  let behind = 0;
  const all = cars.slice(0, 8).map((car) => {
    const one = document.createElement('div');
    behind += car.long;
    one.innerHTML = `<svg viewBox="0 0 ${car.long} 1">${vehicle({ ...car, dir: 'right' })}</svg>`;
    one.style.cssText = `width:calc(var(--unit) * ${car.long});left:calc(var(--unit) * ${-behind})`;
    return one;
  });
  line.replaceChildren(...all);
  const unit = all[0].clientHeight, far = wide + behind * unit;
  for (const one of all) one.animate({ transform: ['none', `translateX(${far}px)`] }, { duration: far / unit * 330, fill: 'forwards' });
}

function leave() {
  if (!game) return;
  clearTimeout(game.wait);
  game = null;
  lot.close();
  $('#parade').replaceChildren();
  stopConfetti();
  hush();
}

$('#again').onclick = () => { sound.pick(); const { park } = game; leave(); play(park); };
$('#next').onclick = () => { sound.pick(); go(PARKS[(PARKS.indexOf(game.park) + 1) % PARKS.length].key, { replace: true }); };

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
  if (sound.isMuted()) hush();
  sound.wake();
  sound.pick();
};
function drawSound() {
  $('#sound').innerHTML = icon(sound.isMuted() ? 'mute' : 'sound');
  $('#sound').setAttribute('aria-label', sound.isMuted() ? 'Turn sound on' : 'Turn sound off');
}

$('#help').addEventListener('click', (e) => { if (e.target === $('#help') || e.target.closest('[data-close]')) $('#help').close(); });
$('#grownups').onclick = () => $('#help').showModal();

$('.wordmark').replaceChildren(...[...'CarPark'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
quickTaps($('#play'));
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hush(); clearTimeout(game?.wait); } else if (game && lot.left.length) waitThenHelp();
});

sound.setMuted(saved.setting('muted', false));
drawSound();
show();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // for playing offline
