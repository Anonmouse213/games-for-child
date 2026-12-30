import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { hush, say } from '../../tracing/js/voice.js';
import { arrange, deal, PICTURES, SETS, SIZES } from './cards.js';
import * as saved from './saved.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

let set = SETS.find((s) => s.key === saved.setting('set', 'pictures')) ?? SETS[0];
let game = null; // { set, size, cards, open, waiting, peeking, found }, a new one for each deal
let stopConfetti = () => {};

// ---- moving between screens -------------------------------------------------
// The address says what is open (#letters-12), so the phone's own back button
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
  const [key, number] = location.hash.slice(1).split('-');
  const wanted = SETS.find((s) => s.key === key), size = SIZES.find((s) => String(s) === number);
  const playing = !!(wanted && size);
  leave();
  $('#play').hidden = !playing;
  $('#gallery').hidden = playing;
  if (playing) play(wanted, size);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

function sample(each) {
  return each.pair(each.sample, { src: PICTURES[8], name: 'duck', many: 'ducks' }).cards;
}

function drawTabs() {
  $('.tabs').replaceChildren(...SETS.map((each) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.setAttribute('aria-pressed', each === set);
    tab.setAttribute('aria-label', each.title);
    tab.innerHTML = sample(each).map((card) => `<span class="face">${card.html}</span>`).join('');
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

/** One tile for each size of game, showing how many cards there are. */
function drawGallery() {
  const two = sample(set);
  $('#wall').dataset.set = set.key;
  $('#wall').replaceChildren(...SIZES.map((size) => {
    const id = `${set.key}-${size}`, { across } = arrange(size, 100, 100, 4);
    const button = document.createElement('button');
    button.className = 'pic';
    button.style.setProperty('--across', across);
    button.style.setProperty('--most', Math.max(across, size / across));
    button.setAttribute('aria-label', `${set.title}, ${size} cards${saved.isWon(id) ? ', finished' : ''}`);
    const up = new Map([[0, two[0]], [size - 1, two[1]]]);
    button.innerHTML = `<span class="mini">${Array.from({ length: size }, (_, i) => (up.has(i)
      ? `<span class="face">${up.get(i).html}</span>` : `<span class="back">${icon('star')}</span>`)).join('')}</span>
      ${saved.isWon(id) ? `<span class="star">${icon('star')}</span>` : ''}`;
    button.onclick = () => { sound.pick(); go(id); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

function play(kind, size) {
  choose(kind);
  const cards = deal(kind, size);
  game = { set: kind, size, cards, open: [], found: 0 };
  $('#board').className = 'board';
  $('#board').dataset.set = kind.key;
  $('#board').replaceChildren(...cards.map((card, i) => {
    const button = card.button = document.createElement('button');
    button.className = 'card';
    button.style.setProperty('--i', i);
    button.innerHTML = `<span class="turn"><span class="back">${icon('star')}</span><span class="face">${card.html}</span></span>`;
    // On the way down, because small fingers often slide or press for too long to count as a click.
    button.onpointerdown = (e) => { if (e.button === 0) tap(card); };
    button.onclick = (e) => { if (e.detail === 0) tap(card); }; // the keyboard
    name(card);
    return button;
  }));
  $('#after').classList.add('wait');
  $('#more').hidden = size === SIZES[SIZES.length - 1];
  $('#peek').disabled = false;
  drawProgress();
  fit();
  say('Find the pairs');
}

function name(card) {
  const place = `Card ${game.cards.indexOf(card) + 1}`;
  card.button.setAttribute('aria-label', card.done ? `${place}, ${card.label}, found` : card.up ? `${place}, ${card.label}` : `${place}, face down`);
}

function fit() {
  if (!game) return;
  const stage = $('.stage'), gap = Math.min(stage.clientWidth, stage.clientHeight) > 500 ? 16 : 10;
  // The 6 keeps the bottom lip of the last row on the screen.
  const { side, across } = arrange(game.size, stage.clientWidth, stage.clientHeight - 6, gap);
  const board = $('#board');
  board.style.setProperty('--side', Math.min(side, 230) + 'px');
  board.style.setProperty('--gap', gap + 'px');
  board.style.setProperty('--across', across);
}
new ResizeObserver(fit).observe($('.stage'));

function turn(card, up) {
  card.up = up;
  card.button.classList.toggle('up', up);
  name(card);
}

function again(element, look) {
  element.classList.remove(look);
  void element.offsetWidth; // restart the animation
  element.classList.add(look);
}

function tap(card) {
  const mine = game;
  if (!mine || mine.peeking) return;
  if (card.done || mine.open.includes(card)) {
    if (card.done) { sound.boing(); again(card.button, 'hop'); }
    if (card.say) say(card.say);
    return;
  }
  if (mine.open.length === 2) {
    if (performance.now() - mine.since < 600) return; // let her see what the second card was
    putBack();
  }
  clearTimeout(mine.hint);
  sound.paint();
  turn(card, true);
  card.seen = true;
  mine.open.push(card);
  const [first, second] = mine.open;
  if (!second) {
    if (card.say) say(card.say); else hush();
    // If she is stuck, the other one gives a little wiggle, as long as she has seen it before.
    const other = mine.cards.find((c) => c.id === card.id && c !== card);
    mine.hint = setTimeout(() => { if (other.seen) again(other.button, 'wiggle'); }, 7000);
  } else if (first.id === second.id) {
    match(mine, first, second);
  } else {
    if (card.say) say(card.say); else hush();
    mine.since = performance.now();
    mine.waiting = setTimeout(putBack, mine.set.look);
  }
}

function putBack() {
  clearTimeout(game.waiting);
  clearTimeout(game.hint);
  if (game.open.length === 2) sound.wrong();
  for (const card of game.open) turn(card, false);
  game.open = [];
}

function match(mine, ...pair) {
  mine.open = [];
  mine.found++;
  for (const card of pair) { card.done = true; name(card); }
  drawProgress();
  say(pair[0].found);
  const last = mine.found === mine.size / 2;
  if (last) $('#peek').disabled = true;
  mine.after = setTimeout(() => {
    for (const card of pair) { card.button.classList.add('done'); again(card.button, 'hop'); }
    navigator.vibrate?.(30);
    if (!last) sound.colourDone();
  }, 380);
  if (last) mine.end = setTimeout(finished, 1000);
}

function drawProgress() {
  const share = Math.round(game.found / (game.size / 2) * 100);
  $('.progress i').style.width = share + '%';
  $('.progress').setAttribute('aria-valuenow', share);
}

function finished() {
  saved.setWon(`${game.set.key}-${game.size}`);
  $('#after').classList.remove('wait');
  $('#board').classList.add('party');
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
}

/** Turn every card up for a moment. */
function peek() {
  const mine = game;
  if (mine.peeking || mine.found === mine.size / 2) return;
  putBack();
  hush();
  mine.peeking = true;
  $('#board').classList.add('peek');
  $('#peek').disabled = true;
  mine.unpeek = setTimeout(() => {
    mine.peeking = false;
    $('#board').classList.remove('peek');
    $('#peek').disabled = false;
    sound.wrong();
  }, 1200 + mine.size * 120);
}

function leave() {
  if (!game) return;
  for (const timer of [game.waiting, game.hint, game.after, game.end, game.unpeek]) clearTimeout(timer);
  game = null;
  stopConfetti();
  hush();
}

$('#again').onclick = () => { sound.pick(); const { set: kind, size } = game; leave(); play(kind, size); };
$('#more').onclick = () => { sound.pick(); go(`${game.set.key}-${SIZES[SIZES.indexOf(game.size) + 1]}`, { replace: true }); };

// ---- buttons ----------------------------------------------------------------

$('#back').onclick = () => { sound.pick(); goBack(); };
$('#home').onclick = (e) => {
  sound.pick();
  // Step back when the games page is where we came from, so the phone's back button stays simple.
  if (!history.state?.depth && document.referrer === $('#home').href) { e.preventDefault(); history.back(); }
};
$('#peek').onclick = () => { sound.pick(); peek(); };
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

$('.wordmark').replaceChildren(...[...'Pairs'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.background = COLOURS[i];
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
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
    setTimeout(() => worker.active?.postMessage({ save: PICTURES }), 4000);
  });
}
