import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { hush, say } from '../../tracing/js/voice.js';
import * as saved from './saved.js';
import { Table } from './table.js';
import { byText, lettersFor, SETS } from './words.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const EXTRA = 3; // letters that are not needed, for the last star
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

let set = SETS.find((s) => s.key === saved.setting('set', 'three')) ?? SETS[0];
let game = null; // { word, misses }, a new one each time a word is opened
let stopConfetti = () => {};
const table = new Table({ slots: $('#slots'), tray: $('#tray') }, { onLift: () => sound.pick(), onPlace: placed, onMiss: missed });

// ---- moving between screens -------------------------------------------------
// The address says what is open (#fox), so the phone's own back button does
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
  const word = byText.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !word;
  $('#gallery').hidden = !!word;
  if (word) play(word);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

function drawTabs() {
  $('.tabs').replaceChildren(...SETS.map((each) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.textContent = each.words[0].text;
    tab.setAttribute('aria-pressed', each === set);
    tab.setAttribute('aria-label', each.title);
    tab.onclick = () => { sound.pick(); choose(each); scrollTo(0, 0); drawGallery(); };
    return tab;
  }));
}

function choose(next) {
  if (next === set) return;
  set = next;
  saved.setSetting('set', set.key);
  drawTabs();
}

const starRow = (won, latest) => Array.from({ length: saved.MOST }, (_, i) => icon('star', (i < won ? 'won' : '') + (i === latest ? ' new' : ''))).join('');

function drawGallery() {
  $('#wall').replaceChildren(...set.words.map((word) => {
    const won = saved.stars(word.text), button = document.createElement('button');
    button.className = 'pic';
    button.setAttribute('aria-label', `${word.text}, ${won} of ${saved.MOST} stars`);
    button.innerHTML = `<img alt="" loading="lazy" src="${word.picture}"><span class="stars">${starRow(won)}</span>`;
    button.onclick = () => { sound.pick(); go(word.text); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

/** Each star gives less help: letters to copy, then empty spaces, then extra letters too. */
function play(word) {
  choose(word.set);
  const won = saved.stars(word.text);
  game = { word, misses: 0 };
  $('#play').classList.remove('won');
  $('#play').style.setProperty('--long', word.text.length);
  $('#friend').setAttribute('aria-label', `Say ${word.text}`);
  $('#picture').src = word.picture;
  table.open(word.text, lettersFor(word.text, won > 1 ? EXTRA : 0), won === 0);
  drawStars(won);
  say(word.text);
  waitThenHint();
}

function drawStars(won, latest) {
  $('#stars').innerHTML = starRow(won, latest);
  $('#stars').setAttribute('aria-label', `${won} of ${saved.MOST} stars`);
}

/** If nothing happens for a while, show which letter is next. */
function waitThenHint() {
  clearTimeout(game.hint);
  game.hint = setTimeout(() => table.hint(), 8000);
}

const spoken = (letter) => letter.toUpperCase(); // a small "a" on its own can be read as "uh"

function placed(letter, left) {
  game.misses = 0;
  sound.paint();
  navigator.vibrate?.(20);
  say(spoken(letter));
  if (left) waitThenHint();
  else finished();
}

function missed() {
  sound.wrong();
  waitThenHint();
  if (++game.misses < 2) return say(game.word.text);
  say(`Find ${spoken(table.next.letter)}`);
  table.hint();
}

function again(element, look) {
  element.classList.remove(look);
  void element.offsetWidth; // restart the animation
  element.classList.add(look);
}

/** Say each letter in turn, then the whole word. */
async function finished() {
  const mine = game, { text } = mine.word, before = saved.stars(text);
  clearTimeout(mine.hint);
  saved.addStar(text);
  const won = saved.stars(text);
  await pause(900);
  if (game !== mine) return;
  $('#play').classList.add('won'); // the buttons are there at once, so nobody has to wait for the spelling
  for (const { el, letter } of table.spaces) {
    again(el, 'hop');
    // Some voices never say they have finished, so do not wait long.
    await Promise.all([Promise.race([say(spoken(letter)), pause(1000)]), pause(420)]);
    if (game !== mine) return;
  }
  drawStars(won, won > before ? won - 1 : undefined);
  say(text);
  again($('#picture'), 'jump');
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
}

function leave() {
  if (!game) return;
  clearTimeout(game.hint);
  game = null;
  table.close();
  $('#picture').className = '';
  stopConfetti();
  hush();
}

$('#friend').onclick = () => { say(game.word.text); again($('#picture'), 'jump'); };
$('#again').onclick = () => { sound.pick(); const { word } = game; leave(); play(word); };
$('#next').onclick = () => {
  sound.pick();
  const { words } = game.word.set;
  go(words[(words.indexOf(game.word) + 1) % words.length].text, { replace: true });
};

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

$('.wordmark').replaceChildren(...[...'FirstWords'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
quickTaps($('#play'), '.tile');
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

sound.setMuted(saved.setting('muted', false));
drawSound();
drawTabs();
show();

// ---- offline ----------------------------------------------------------------

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then((worker) => {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data === 'all-saved') $('#offline').textContent = 'All pictures are saved, so the game works offline.';
    });
    // Wait for a quiet moment, then save every picture for playing offline.
    setTimeout(() => worker.active?.postMessage({ save: [...byText.values()].map((word) => word.picture) }), 4000);
  });
}
