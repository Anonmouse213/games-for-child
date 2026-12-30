import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { Board } from './board.js';
import { byId, drawing, NUMBER_WORDS, SETS, writing } from './glyphs.js';
import * as saved from './saved.js';
import { hush, say } from './voice.js';

const $ = (selector) => document.querySelector(selector);
const INKS = ['#ff6f59', '#f2972b', '#e0b000', '#45b264', '#2a9bd6', '#8a6fe8', '#e765a8'];
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));

let set = SETS.find((s) => s.key === saved.setting('set', 'numbers')) ?? SETS[0];
let game = null; // { glyph }, a new one each time a number or letter is opened
let stopConfetti = () => {};

const board = new Board($('#board'), {
  ink: () => sound.paint(),
  stroke: () => { sound.colourDone(); navigator.vibrate?.(30); },
  slip: () => sound.wrong(),
  poke: () => sound.boing(),
  done: finished,
});

// ---- moving between screens -------------------------------------------------
// The address says what is open (#A, #a or #7), so the phone's own back button
// does what a child expects.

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
  const glyph = byId.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !glyph;
  $('#gallery').hidden = !!glyph;
  if (glyph) play(glyph);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

function drawTabs() {
  $('.tabs').replaceChildren(...SETS.map((each) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.setAttribute('aria-pressed', each === set);
    tab.setAttribute('aria-label', each.title);
    tab.innerHTML = writing(each.label, { gap: 26 });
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
  $('#wall').replaceChildren(...set.glyphs.map((glyph, i) => {
    const won = saved.stars(glyph.id);
    const button = document.createElement('button');
    button.className = won ? 'pic done' : 'pic';
    button.style.setProperty('--c', INKS[i % INKS.length]);
    button.setAttribute('aria-label', `${set.key === 'capitals' ? 'Capital ' : ''}${glyph.name}, ${won} of ${saved.MOST} stars`);
    button.innerHTML = `${drawing(glyph)}<span class="stars">${starRow(won)}</span>`;
    button.onclick = () => { sound.pick(); go(glyph.id); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

function play(glyph) {
  game = { glyph };
  choose(glyph.set);
  const won = saved.stars(glyph.id);
  board.open(glyph, Math.max(2 - won, 0));
  $('#board').setAttribute('aria-label', `Trace the ${glyph.set.noun} ${glyph.name}`);
  $('#after').classList.add('wait');
  $('#show').disabled = false;
  drawStars(won);
  drawFriend(glyph);
  say(glyph.name);
}

function drawStars(won, latest) {
  $('#stars').innerHTML = starRow(won, latest);
  $('#stars').setAttribute('aria-label', `${won} of ${saved.MOST} stars`);
}

/** The picture and word for a letter, or things to count for a number. */
function drawFriend(glyph) {
  const pictures = $('.pictures'), word = $('.word');
  const many = glyph.count ?? 1, across = Math.min(many, 5);
  pictures.className = glyph.count === undefined ? 'pictures' : 'pictures count';
  pictures.style.setProperty('--across', across || 1);
  pictures.style.setProperty('--each', (many > 5 ? 40 : many > 3 ? 42 : many > 1 ? 58 : 100) + 'px');
  pictures.replaceChildren(...Array.from({ length: many }, () => {
    const image = new Image();
    image.src = glyph.picture;
    image.alt = '';
    if (glyph.photo) image.className = 'photo';
    return image;
  }));
  const text = glyph.set.key === 'capitals' ? glyph.word[0].toUpperCase() + glyph.word.slice(1) : glyph.word;
  word.innerHTML = writing(text, { bold: glyph.count === undefined ? glyph.word.indexOf(glyph.name.toLowerCase()) : -1 });
  $('#friend').setAttribute('aria-label', text);
}

function finished() {
  const mine = game, { glyph } = mine;
  const before = saved.stars(glyph.id);
  saved.addStar(glyph.id);
  const won = saved.stars(glyph.id);
  drawStars(won, won > before ? won - 1 : undefined);
  $('#next span').textContent = `Next ${glyph.set.noun}`;
  $('#after').classList.remove('wait');
  $('#show').disabled = true;
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), INKS.map((c) => c.slice(1)));
  pause(1500).then(() => { if (game === mine) tell(mine); });
}

/** Count the things out loud, or say what the letter is for. */
async function tell(mine) {
  const { glyph } = mine, pictures = $('.pictures');
  const turn = mine.turn = {}; // a second tap starts again and stops the first
  if (!glyph.count) {
    if (glyph.count === undefined) {
      pictures.classList.remove('jump');
      void pictures.offsetWidth; // restart the animation
      pictures.classList.add('jump');
    }
    say(glyph.count === 0 ? 'zero' : glyph.id.toUpperCase() === 'X' ? 'X, is at the end of fox' : `${glyph.name}, is for ${glyph.word}`);
    return;
  }
  for (const image of pictures.children) image.classList.remove('counted');
  await pause(200);
  for (let i = 0; i < glyph.count; i++) {
    if (game !== mine || mine.turn !== turn) return;
    pictures.children[i].classList.add('counted');
    sound.paint();
    await Promise.all([say(NUMBER_WORDS[i + 1]), pause(480)]);
  }
}

function leave() {
  if (!game) return;
  game = null;
  board.close();
  stopConfetti();
  hush();
}

$('#friend').onclick = () => tell(game);
$('#next').onclick = () => {
  sound.pick();
  const { glyphs } = game.glyph.set;
  go(glyphs[(glyphs.indexOf(game.glyph) + 1) % glyphs.length].id, { replace: true });
};
$('#again').onclick = () => { sound.pick(); const { glyph } = game; leave(); play(glyph); };

// ---- buttons ----------------------------------------------------------------

$('#back').onclick = () => { sound.pick(); goBack(); };
$('#home').onclick = (e) => {
  sound.pick();
  // Step back when the games page is where we came from, so the phone's back button stays simple.
  if (!history.state?.depth && document.referrer === $('#home').href) { e.preventDefault(); history.back(); }
};
$('#show').onclick = () => { sound.pick(); board.show(); };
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

$('.wordmark').replaceChildren(...[...'Tracing'].map((letter, i) => {
  const mark = document.createElement('span');
  // Drawn at small-letter size, so the capital sits on the same line.
  mark.innerHTML = drawing({ ...byId.get(letter), measured: undefined, set: { line: 15, bottom: 145 } }, { snug: true });
  mark.style.setProperty('--c', INKS[i]);
  mark.onclick = () => { sound.paint(); mark.className = ''; void mark.offsetWidth; mark.className = 'hop'; };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
quickTaps($('#play'));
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
    const pictures = new Set([...byId.values()].map((glyph) => glyph.picture).filter((path) => path?.startsWith('../')));
    setTimeout(() => worker.active?.postMessage({ save: [...pictures] }), 4000);
  });
}
