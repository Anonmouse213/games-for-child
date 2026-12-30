import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { hush, say } from '../../tracing/js/voice.js';
import { dotsOf, Page } from './page.js';
import * as saved from './saved.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const DANCES = ['jump', 'sway', 'twirl', 'squish'];
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const upTo = (most) => Array.from({ length: most }, (_, i) => String(i + 1));
const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
// The keys match SETS in tools/outlines.py.
const SETS = [
  { key: 'ten', tab: '1–10', title: 'Numbers to 10', labels: upTo(10) },
  { key: 'twenty', tab: '1–20', title: 'Numbers to 20', labels: upTo(20) },
  { key: 'capitals', tab: 'A–Z', title: 'Capital letters', labels: LETTERS },
  { key: 'small', tab: 'a–z', title: 'Small letters', labels: LETTERS.map((l) => l.toLowerCase()) },
];

const pictures = await (await fetch('pictures.json')).json();
const byId = new Map(pictures.map((p) => [p.id, p]));
const setOf = (pic) => SETS.find((s) => s.key === pic.set);
const hero = (pic) => `../colour-tile/img/${pic.id}-hero.webp`;

let set = SETS.find((s) => s.key === saved.setting('set', 'ten')) ?? SETS[0];
let game = null; // { pic, set, misses }, a new one each time a picture is opened
let stopConfetti = () => {};
const page = new Page($('#page'), { onJoin: joined, onWrong: wrong, onDone: finished });

// ---- moving between screens -------------------------------------------------
// The address says what is open (#c-fox), so the phone's own back button does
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
  const pic = byId.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !pic;
  $('#gallery').hidden = !!pic;
  if (pic) play(pic);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

function drawTabs() {
  $('.tabs').replaceChildren(...SETS.map((each) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.textContent = each.tab;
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

/** Only the dots show until a picture has been finished, so it stays a surprise. */
function drawGallery() {
  $('#wall').replaceChildren(...pictures.filter((p) => p.set === set.key).map((pic, i) => {
    const button = document.createElement('button'), won = saved.isWon(pic.id);
    button.className = 'pic';
    button.setAttribute('aria-label', won ? `${pic.name}, finished` : `Picture ${i + 1}`);
    button.innerHTML = won ? `<img alt="" loading="lazy" src="${hero(pic)}"><span class="star">${icon('star')}</span>`
      : `<svg class="mini" viewBox="0 0 1000 1000" aria-hidden="true">${dotsOf(pic).map(({ x, y }) => `<circle cx="${x}" cy="${y}" r="${pic.r * .75}"/>`).join('')}</svg>`;
    button.onclick = () => { sound.pick(); go(pic.id); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

const spoken = (k) => game.set.labels[k].toUpperCase(); // a small "a" on its own can be read as "uh"

function play(pic) {
  choose(setOf(pic));
  game = { pic, set, misses: 0 };
  $('#play').classList.remove('won');
  $('#page').querySelector('.reveal')?.remove();
  page.open(pic, set.labels);
  new Image().src = hero(pic); // have it ready for the end
  $('#strip').dataset.set = set.key;
  $('#strip').replaceChildren(...set.labels.map((label, k) => {
    const tile = document.createElement('button');
    tile.textContent = label;
    tile.onclick = () => { say(spoken(k)); page.wiggle(k); };
    return tile;
  }));
  drawProgress();
  page.hint();
  say(`Start at ${spoken(0)}`);
}

function drawProgress() {
  const share = Math.round(page.joined / game.set.labels.length * 100);
  $('.progress i').style.width = share + '%';
  $('.progress').setAttribute('aria-valuenow', share);
  [...$('#strip').children].forEach((tile, k) => {
    tile.className = k < page.joined ? 'joined' : k === page.joined ? 'next' : '';
  });
}

function joined(k) {
  game.misses = 0;
  sound.paint();
  navigator.vibrate?.(12);
  say(spoken(k));
  drawProgress();
  waitThenHint();
}

/** If nothing happens for a while, the next dot glows. */
function waitThenHint() {
  clearTimeout(game.hint);
  game.hint = setTimeout(() => page.hint(), 5000);
}

function wrong() {
  sound.wrong();
  say(`Find ${spoken(page.joined)}`);
  if (++game.misses > 1) page.hint();
}

function finished() {
  const { pic } = game;
  clearTimeout(game.hint);
  saved.setWon(pic.id);
  // Let the last line finish before the character pops up.
  game.end = setTimeout(() => {
    const [x, y, size] = pic.box.map((v) => v / 10 + '%');
    const reveal = document.createElement('button');
    reveal.className = 'reveal ' + DANCES[pictures.indexOf(pic) % DANCES.length];
    reveal.setAttribute('aria-label', pic.name);
    reveal.innerHTML = `<img class="hero" alt="" src="${hero(pic)}" style="left:${x};top:${y};width:${size};height:${size}">`;
    reveal.onclick = () => {
      sound.boing();
      reveal.className = 'reveal';
      void reveal.offsetWidth; // restart the animation
      reveal.className = 'reveal poke';
    };
    $('#page').append(reveal);
    $('#cheer-name').textContent = pic.name + '!';
    $('#play').classList.add('won');
    navigator.vibrate?.(60);
    sound.finished();
    say(`You did it! ${pic.name}!`);
    stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
  }, 650);
}

function leave() {
  if (!game) return;
  clearTimeout(game.hint);
  clearTimeout(game.end);
  game = null;
  page.close();
  stopConfetti();
  hush();
}

$('#again').onclick = () => { sound.pick(); const { pic } = game; leave(); play(pic); };
$('#next').onclick = () => {
  sound.pick();
  const group = pictures.filter((p) => p.set === game.set.key), from = group.indexOf(game.pic);
  const after = group.map((_, i) => group[(from + 1 + i) % group.length]);
  go((after.find((p) => !saved.isWon(p.id)) ?? after[0]).id, { replace: true });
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

$('.wordmark').replaceChildren(...['Dot', 'to', 'Dot'].map((word, w) => {
  const group = document.createElement('b');
  group.append(...[...word].map((letter, i) => {
    const mark = document.createElement('span');
    mark.textContent = letter;
    mark.style.background = COLOURS[(w * 3 + i) % COLOURS.length];
    mark.onclick = () => { sound.paint(); mark.className = ''; void mark.offsetWidth; mark.className = 'hop'; };
    return mark;
  }));
  return group;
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
    setTimeout(() => worker.active?.postMessage({ save: pictures.map(hero) }), 4000);
  });
}
