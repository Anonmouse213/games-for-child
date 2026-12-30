import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { hush, say } from '../../tracing/js/voice.js';
import { ANIMALS, byName, MOST, ordersFor } from './animals.js';
import * as saved from './saved.js';
import { Table } from './table.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const PATIENCE = 10000; // with nothing touched for this long, ask again, then show how many
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
// Some voices never say they have finished, so do not wait long.
const sayFor = (text, least, most) => Promise.all([Promise.race([say(text), pause(most)]), pause(least)]);

let game = null; // a new one each time an animal is opened
let stopConfetti = () => {};
const table = new Table({ plate: $('#plate'), tray: $('#tray'), below: $('#below') }, { onLift: () => sound.pick(), onChange: changed });

// ---- moving between screens -------------------------------------------------
// The address says what is open (#panda), so the phone's own back button does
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
  const animal = byName.get(location.hash.slice(1));
  leave();
  $('#play').hidden = !animal;
  $('#gallery').hidden = !!animal;
  if (animal) play(animal);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

const starRow = (won, latest) => Array.from({ length: saved.MOST }, (_, i) => icon('star', (i < won ? 'won' : '') + (i === latest ? ' new' : ''))).join('');

function drawGallery() {
  $('#wall').replaceChildren(...ANIMALS.map((animal) => {
    const won = saved.stars(animal.name), button = document.createElement('button');
    button.className = 'pic';
    button.setAttribute('aria-label', `${animal.name}, ${won} of ${saved.MOST} stars`);
    button.innerHTML = `<img alt="" loading="lazy" src="${animal.picture}"><img alt="" class="bite" src="${animal.food}"><span class="stars">${starRow(won)}</span>`;
    button.onclick = () => { sound.pick(); go(animal.name); };
    return button;
  }));
}

// ---- playing ----------------------------------------------------------------

/** Each star gives less help: places to fill, then deciding when to stop, then adding. */
function play(animal) {
  const won = saved.stars(animal.name), level = Math.min(won, 2);
  game = { animal, level, orders: ordersFor(level), turn: 0 };
  $('#play').className = `level${level}`;
  $('#animal').src = animal.picture;
  $('#animal').className = '';
  $('#ask').setAttribute('aria-label', `Ask the ${animal.name} again`);
  $('#pips').innerHTML = '<i></i>'.repeat(game.orders.length);
  table.open(animal.food, animal.words[0], MOST);
  drawStars(won);
  serve();
}

function drawStars(won, latest) {
  $('#stars').innerHTML = starRow(won, latest);
  $('#stars').setAttribute('aria-label', `${won} of ${saved.MOST} stars`);
}

const amount = (many) => `${many} ${game.animal.words[many === 1 ? 0 : 1]}`;
const request = ({ first, more } = game.order) => `The ${game.animal.name} wants ${amount(first)}${more ? `, and ${more} more` : ''}.`;

/** The next thing the animal asks for. */
function serve() {
  const order = game.orders[game.turn], { first, more } = order;
  Object.assign(game, { order, misses: 0, waits: 0, busy: false });
  $('#wants').innerHTML = `<b>${first}</b>${more ? `<i>+</i><b class="more">${more}</b>` : ''}<img alt="" src="${game.animal.food}">`;
  $('#wants').setAttribute('aria-label', request());
  again($('#wants'), 'hop');
  if (game.level === 0) table.showPlaces(first);
  $('#done').classList.remove('nudge');
  ask();
}

function ask(before = '') {
  say(before + request());
  waitThenHelp();
}

function waitThenHelp() {
  const mine = game;
  clearTimeout(mine.wait);
  mine.wait = setTimeout(() => {
    if (++mine.waits > 1) help();
    ask();
  }, PATIENCE);
}

/** Show how many are wanted, and the tick once they are there. */
function help() {
  const { first, more, total } = game.order;
  table.showPlaces(first, more);
  if (table.count === total) again($('#done'), 'nudge');
}

function again(element, look) {
  element.classList.remove(look);
  void element.offsetWidth; // restart the animation
  element.classList.add(look);
}

/** Count what is on the plate out loud. */
function changed(count) {
  const mine = game;
  sound.paint();
  navigator.vibrate?.(20);
  mine.waits = 0;
  $('#done').classList.remove('nudge');
  $('#play').classList.toggle('some', count > 0);
  if (mine.level === 0 && count === mine.order.total) return right(sayFor(String(count), 700, 1100));
  if (count) say(String(count)); else hush();
  waitThenHelp();
}

$('#done').onclick = () => {
  if (game.busy) return;
  const { count } = table, { total } = game.order;
  if (!count) { sound.pick(); return ask(); }
  if (count === total) { sound.pick(); return right(); }
  sound.wrong();
  again($('#animal'), 'no');
  if (++game.misses > 1) help();
  ask(`That's ${count}. ${count > total ? 'Too many!' : 'Not enough yet.'} `);
};

async function right(first) {
  const mine = game, { animal, order } = mine, last = mine.turn === mine.orders.length - 1;
  mine.busy = table.locked = true;
  table.letGoOfAll();
  clearTimeout(mine.wait);
  const before = saved.stars(animal.name);
  if (last) saved.addStar(animal.name);
  await first;
  if (game !== mine) return;
  sound.colourDone();
  await sayFor(order.more ? `${order.first} and ${order.more} makes ${order.total}!` : `${amount(order.total)}! Yum, yum!`, 900, 2600);
  if (game !== mine) return;
  await table.eat(() => {
    const box = $('#animal').getBoundingClientRect(), side = Math.min(box.width, box.height), [x, y] = animal.mouth;
    return { x: box.x + (box.width - side) / 2 + side * x, y: box.y + (box.height - side) / 2 + side * y };
  }, () => { sound.paint(); again($('#animal'), 'munch'); });
  if (game !== mine) return;
  $('#pips i:not(.on)').className = 'on';
  $('#play').classList.remove('some');
  table.refill();
  if (last) return finished(before);
  mine.turn++;
  serve();
}

function finished(before) {
  const { animal } = game, won = saved.stars(animal.name);
  table.locked = true;
  $('#play').classList.add('won');
  $('#wants').innerHTML = icon('heart');
  drawStars(won, won > before ? won - 1 : undefined);
  say(`The ${animal.name} is full. Thank you!`);
  again($('#animal'), 'jump');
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

$('#ask').onclick = () => {
  if (!game.busy) return ask();
  if ($('#play').classList.contains('won')) { sound.boing(); again($('#animal'), 'jump'); }
};
$('#again').onclick = () => { sound.pick(); const { animal } = game; leave(); play(animal); };
$('#next').onclick = () => { sound.pick(); go(ANIMALS[(ANIMALS.indexOf(game.animal) + 1) % ANIMALS.length].name, { replace: true }); };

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

$('.wordmark').replaceChildren(...[...'FeedtheAnimals'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
// After a quick flick Chrome can send no click for the next tap, so while playing, buttons act as the finger lifts.
const pressed = new Map(); // the button under each finger
let ignoreClick = false; // the browser may still send its own click for a tap already acted on
addEventListener('pointerdown', (e) => {
  ignoreClick = false;
  const button = e.target.closest('#play button:not(.food)');
  if (button && e.pointerType !== 'mouse') pressed.set(e.pointerId, button);
}, { capture: true });
addEventListener('pointerup', (e) => {
  const button = pressed.get(e.pointerId);
  pressed.delete(e.pointerId);
  if (!button?.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
  button.click();
  ignoreClick = true;
});
addEventListener('pointercancel', (e) => pressed.delete(e.pointerId));
addEventListener('click', (e) => {
  if (!ignoreClick || !e.isTrusted || !e.detail) return; // detail is 0 for the keyboard
  ignoreClick = false;
  e.preventDefault();
  e.stopPropagation();
}, { capture: true });
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hush(); clearTimeout(game?.wait); } else if (game && !game.busy) waitThenHelp();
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
    setTimeout(() => worker.active?.postMessage({ save: ANIMALS.flatMap(({ picture, food }) => [picture, food]) }), 4000);
  });
}
