import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { hush, say } from '../../tracing/js/voice.js';
import { byKey, drawing, KINDS, PICTURES } from './pictures.js';
import * as saved from './saved.js';
import { Table } from './table.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const PATIENCE = [9000, 12000, 18000]; // with nothing touched for this long, show where a shape goes
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;

let game = null; // a new one each time a picture is opened
let stopConfetti = () => {};
const nameOf = ({ kind }) => KINDS[kind].name;
const table = new Table({ stage: $('#stage'), board: $('#board'), tray: $('#tray') }, {
  onLift: () => { sound.pick(); waitThenHelp(); },
  onTurn: () => { sound.paint(); waitThenHelp(); },
  onTap: (piece) => say(nameOf(piece)),
  onAway: () => { sound.boing(); waitThenHelp(); },
  onMiss: (piece, onlyNeedsTurning) => {
    sound.boing();
    if (onlyNeedsTurning) say('Tap it to turn it.');
    waitThenHelp();
  },
  onPlace: placed,
});

// ---- moving between screens -------------------------------------------------
// The address says what is open (#house), so the phone's own back button does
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
  const picture = byKey.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !picture;
  $('#gallery').hidden = !!picture;
  if (picture) play(picture);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

const starRow = (won, latest) => Array.from({ length: saved.MOST }, (_, i) => icon('star', (i < won ? 'won' : '') + (i === latest ? ' new' : ''))).join('');

function drawGallery() {
  $('#wall').replaceChildren(...PICTURES.map((picture) => {
    const won = saved.stars(picture.key), button = document.createElement('button');
    button.className = 'pic';
    button.setAttribute('aria-label', `${picture.name}, ${won} of ${saved.MOST} stars`);
    button.innerHTML = `${drawing(picture, picture.slots)}<span class="stars">${starRow(won)}</span>`;
    button.onclick = () => { sound.pick(); go(picture.key); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

/** Each star gives less help: lines to follow, then shapes to turn, then only the outside edge. */
function play(picture) {
  const won = saved.stars(picture.key), level = Math.min(won, 2);
  game = { picture, level };
  $('#built').hidden = $('#after').hidden = true;
  $('#play').className = `level${level}`;
  table.open(picture, level);
  drawStars(won);
  say([`Let's build ${picture.name}. Drag the shapes into place.`, `Let's build ${picture.name}. Tap a shape to turn it.`, `Can you build ${picture.name}?`][level]);
  waitThenHelp();
}

function drawStars(won, latest) {
  $('#stars').innerHTML = starRow(won, latest);
  $('#stars').setAttribute('aria-label', `${won} of ${saved.MOST} stars`);
}

function waitThenHelp() {
  const mine = game;
  clearTimeout(mine.wait);
  mine.wait = setTimeout(() => {
    if (!table.drags.size) table.hint();
    waitThenHelp();
  }, PATIENCE[mine.level]);
}

function again(element, look) {
  element.classList.remove(look);
  void element.getBoundingClientRect(); // restart the animation
  element.classList.add(look);
}

function placed(piece) {
  sound.paint();
  navigator.vibrate?.(20);
  if (table.done) return finished();
  say(nameOf(piece));
  waitThenHelp();
}

/** Swap the shapes for one picture made of them, with its face, windows or wheels added. */
function finished() {
  const { picture } = game, before = saved.stars(picture.key);
  clearTimeout(game.wait);
  saved.addStar(picture.key);
  const slots = table.slots, won = saved.stars(picture.key);
  table.close();
  $('#built').innerHTML = drawing(picture, slots);
  $('#built').setAttribute('aria-label', picture.name);
  $('#built').hidden = $('#after').hidden = false;
  $('#play').classList.add('won');
  again($('#built'), 'jump');
  drawStars(won, won > before ? won - 1 : undefined);
  say(`You built ${picture.name}!`);
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
}

function leave() {
  if (!game) return;
  clearTimeout(game.wait);
  game = null;
  table.close();
  stopConfetti();
  hush();
}

$('#built').onclick = () => { sound.boing(); again($('#built'), 'jump'); say(game.picture.name); };
$('#again').onclick = () => { sound.pick(); const { picture } = game; leave(); play(picture); };
$('#next').onclick = () => { sound.pick(); go(PICTURES[(PICTURES.indexOf(game.picture) + 1) % PICTURES.length].key, { replace: true }); };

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

$('.wordmark').replaceChildren(...[...'ShapeBuilder'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
quickTaps($('#play'), '.piece');
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hush(); clearTimeout(game?.wait); } else if (game && !table.locked) waitThenHelp();
});

sound.setMuted(saved.setting('muted', false));
drawSound();
show();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {}); // for playing offline
