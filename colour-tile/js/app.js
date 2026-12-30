import { Board } from './board.js';
import { confetti } from './confetti.js';
import * as saved from './saved.js';
import * as sound from './sound.js';
import { quickTaps } from './taps.js';

const $ = (selector) => document.querySelector(selector);
const SIZES = ['Small', 'Medium', 'Large', 'Giant'];
const KINDS = [['cartoons', 'Characters'], ['animals', 'Animals'], ['landscapes', 'Outdoors']];
const DANCES = ['jump', 'sway', 'twirl', 'squish'];
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

const pictures = await (await fetch('pictures.json')).json();
const byId = new Map(pictures.map((p) => [p.id, p]));
let kind = saved.setting('kind', 'cartoons');
let game = null; // { pic, size, level, done, colour }
let stopConfetti = () => {};

const board = new Board($('#board'), { onPaint: painted, onWrong: () => sound.wrong() });

const unpack = ({ n, pal, grid }) => ({ n, pal, grid: Uint8Array.from(grid, (c) => parseInt(c, 36)) });

/** Dark or white writing, whichever shows up better on this colour. */
function writingOn(hex) {
  const [r, g, b] = [0, 2, 4].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.24 ? '#1d2b53' : '#ffffff';
}

// ---- moving between screens -------------------------------------------------
// The address says what is open (#id for the size picker, #id/2 for a picture),
// so the phone's own back button does what a child expects.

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
  const [id, size] = decodeURIComponent(location.hash.slice(1)).split('/');
  const pic = byId.get(id);
  const playing = pic && pic.levels[size];
  leave();
  $('#play').hidden = !playing;
  $('#gallery').hidden = !!playing;
  if (playing) {
    $('#sizes').close();
    play(pic, Number(size));
  } else {
    drawGallery();
    if (pic) pickSize(pic);
    else $('#sizes').close();
  }
}

// ---- gallery ----------------------------------------------------------------

function drawTabs() {
  $('.tabs').replaceChildren(...KINDS.map(([key, label]) => {
    const tab = document.createElement('button');
    tab.className = 'tab';
    tab.setAttribute('aria-pressed', key === kind);
    const first = pictures.find((p) => p.cat === key);
    tab.innerHTML = `<img alt="" src="thumb/${first?.id}.webp">${label}`;
    tab.onclick = () => {
      sound.pick();
      kind = key;
      saved.setSetting('kind', key);
      scrollTo(0, 0);
      drawTabs();
      drawGallery();
    };
    return tab;
  }));
}

function drawGallery() {
  const wall = $('#wall');
  const wanted = pictures.filter((p) => p.cat === kind);
  if (wall.dataset.kind !== kind) {
    wall.dataset.kind = kind;
    wall.replaceChildren(...wanted.map((pic) => {
      const button = document.createElement('button');
      button.className = 'pic';
      button.onclick = () => { sound.pick(); go(pic.id); };
      button.innerHTML = `<img alt="" loading="lazy" src="thumb/${pic.id}.webp"><span></span>`;
      return button;
    }));
  }
  wanted.forEach((pic, i) => {
    const parts = pic.levels.map((_, size) => saved.share(pic.id, size));
    const best = Math.max(...parts);
    wall.children[i].setAttribute('aria-label', pic.name + (best === 1 ? ', finished' : best ? ', started' : ''));
    wall.children[i].lastElementChild.innerHTML = best === 1 ? `<span class="star">${icon('star')}</span>`
      : best > 0 ? `<span class="part"><i style="width:${Math.max(best * 100, 6)}%"></i></span>` : '';
  });
}

function pickSize(pic) {
  $('#sizes-name').textContent = pic.name;
  $('.sizes').replaceChildren(...pic.levels.map((raw, size) => {
    const { n, pal, grid } = unpack(raw);
    const button = document.createElement('button');
    button.className = 'size';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = n;
    const ctx = canvas.getContext('2d');
    grid.forEach((c, i) => { ctx.fillStyle = '#' + pal[c]; ctx.fillRect(i % n, Math.floor(i / n), 1, 1); });
    const share = saved.share(pic.id, size);
    const note = document.createElement('small');
    note.textContent = share === 1 ? 'Finished' : share ? 'Keep going' : `${pal.length} colours`;
    button.append(canvas, SIZES[size], note);
    button.onclick = () => { sound.pick(); go(`${pic.id}/${size}`, { replace: true }); };
    return button;
  }));
  if (!$('#sizes').open) $('#sizes').showModal();
}

// ---- colouring --------------------------------------------------------------

function play(pic, size) {
  const level = unpack(pic.levels[size]);
  const done = saved.load(pic.id, size, level.grid.length);
  game = { pic, size, level, done, colour: -1 };
  // Fetch the finished picture now so it is ready for the big moment.
  $('#reveal .scene').src = `img/${pic.id}.webp`;
  $('#reveal .hero').hidden = !pic.hero;
  if (pic.hero) $('#reveal .hero').src = `img/${pic.id}-hero.webp`;
  $('#reveal').hidden = $('#cheer').hidden = true;
  $('#tray').hidden = false;
  for (const button of document.querySelectorAll('.zoom')) button.hidden = size === 0;
  $('#find').hidden = false;
  drawTray();
  board.open(level, done, { roomy: size === 0 });
  drawProgress();
  if (done.every(Boolean)) celebrate({ quick: true });
  else choose(nextColour(-1));
}

function leave() {
  if (!game) return;
  store();
  game = null;
  board.close();
  stopConfetti();
}

function store() {
  if (!game) return;
  clearTimeout(store.timer);
  store.timer = null;
  saved.save(game.pic.id, game.size, game.done);
}

function drawTray() {
  $('#tray').replaceChildren(...game.level.pal.map((hex, colour) => {
    const pot = document.createElement('button');
    pot.className = 'pot';
    pot.style.setProperty('--c', '#' + hex);
    pot.style.setProperty('--on', writingOn(hex));
    pot.innerHTML = `${colour + 1}<span class="fill"><i></i></span>`;
    pot.onclick = () => {
      if (board.left[colour] === 0) return;
      sound.pick();
      choose(colour);
    };
    return pot;
  }));
  game.total = game.level.pal.map((_, c) => game.level.grid.reduce((sum, g) => sum + (g === c), 0));
}

function drawProgress() {
  const { grid, pal } = game.level;
  const left = board.left.reduce((a, b) => a + b, 0);
  const percent = Math.floor((1 - left / grid.length) * 100);
  $('.progress i').style.width = percent + '%';
  $('.progress').setAttribute('aria-valuenow', percent);
  pal.forEach((_, c) => {
    const pot = $('#tray').children[c];
    pot.querySelector('.fill i')?.style.setProperty('width', (1 - board.left[c] / game.total[c]) * 100 + '%');
    pot.setAttribute('aria-label', `Colour ${c + 1}, ${board.left[c] ? board.left[c] + ' tiles left' : 'finished'}`);
    if (board.left[c] === 0 && !pot.classList.contains('done')) {
      pot.classList.add('done');
      pot.innerHTML = icon('tick');
    }
  });
}

function nextColour(after) {
  const count = board.left.length;
  for (let step = 1; step <= count; step++) {
    const c = (after + step + count) % count;
    if (board.left[c] > 0) return c;
  }
  return -1;
}

function choose(colour) {
  if (!game || colour < 0) return;
  game.colour = colour;
  [...$('#tray').children].forEach((pot, c) => pot.setAttribute('aria-pressed', c === colour));
  const pot = $('#tray').children[colour];
  const tray = $('#tray');
  tray.scrollTo({
    left: pot.offsetLeft - (tray.clientWidth - pot.offsetWidth) / 2,
    top: pot.offsetTop - (tray.clientHeight - pot.offsetHeight) / 2,
    behavior: 'smooth',
  });
  board.select(colour);
}

function painted() {
  sound.paint();
  drawProgress();
  store.timer ??= setTimeout(store, 600);
  const colour = game.colour;
  if (board.left[colour] > 0) return;
  store();
  navigator.vibrate?.(30);
  if (board.left.every((left) => left === 0)) { celebrate(); return; }
  sound.colourDone();
  const mine = game;
  setTimeout(() => {
    // Move on by itself, unless another colour was chosen meanwhile.
    if (game !== mine || game.colour !== colour) return;
    const next = nextColour(colour);
    choose(next);
    $('#tray').children[next]?.classList.add('nudge');
  }, 450);
}

async function celebrate({ quick = false } = {}) {
  const mine = game;
  $('#find').hidden = true;
  for (const button of document.querySelectorAll('.zoom')) button.hidden = true;
  if (!quick) {
    setTimeout(() => { if (game === mine) sound.finished(); }, 500);
    await board.wave();
  } else {
    board.locked = true;
  }
  if (game !== mine) return;
  $('#tray').hidden = true;
  $('#cheer').hidden = false;
  $('#cheer-name').textContent = mine.pic.name + '!';
  const reveal = $('#reveal');
  const dance = DANCES[pictures.indexOf(mine.pic) % DANCES.length];
  reveal.className = 'reveal ' + (mine.pic.hero ? dance : 'photo');
  reveal.hidden = false;
  placeReveal();
  if (!quick) stopConfetti = confetti($('#confetti'), mine.level.pal);
}

/** Lay the finished picture exactly over its tiles. */
function placeReveal() {
  if (!game || $('#reveal').hidden) return;
  board.resize();
  const { x, y, size } = board.rect();
  Object.assign($('#reveal').style, { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px' });
}
new ResizeObserver(placeReveal).observe($('.stage'));

$('#reveal').onclick = () => {
  const reveal = $('#reveal');
  reveal.classList.remove('poke', ...DANCES);
  void reveal.offsetWidth; // restart the animation
  reveal.classList.add('poke');
  sound.boing();
};
$('#again').onclick = () => {
  sound.pick();
  const { pic, size } = game;
  saved.clear(pic.id, size);
  game = null;
  stopConfetti();
  play(pic, size);
};
$('#next').onclick = () => {
  sound.pick();
  const { pic, size } = game;
  const group = pictures.filter((p) => p.cat === pic.cat);
  const from = group.indexOf(pic);
  const next = group.map((_, i) => group[(from + 1 + i) % group.length])
    .find((p) => saved.share(p.id, size) < 1) ?? group[(from + 1) % group.length];
  go(`${next.id}/${size}`, { replace: true });
};

// ---- buttons ----------------------------------------------------------------

$('#back').onclick = () => { sound.pick(); goBack(); };
$('#home').onclick = (e) => {
  sound.pick();
  // Step back when the games page is where we came from, so the phone's back button stays simple.
  if (!history.state?.depth && document.referrer === $('#home').href) { e.preventDefault(); history.back(); }
};
$('#find').onclick = () => { sound.pick(); board.hint(); };
$('#zoom-in').onclick = () => board.zoomBy(1.6);
$('#zoom-out').onclick = () => board.zoomBy(1 / 1.6);
$('#sound').onclick = () => {
  sound.setMuted(!sound.isMuted());
  saved.setSetting('muted', sound.isMuted());
  drawSound();
  sound.wake();
  sound.pick();
};
function drawSound() {
  $('#sound').innerHTML = icon(sound.isMuted() ? 'mute' : 'sound');
  $('#sound').setAttribute('aria-label', sound.isMuted() ? 'Turn sound on' : 'Turn sound off');
}

$('#sizes').addEventListener('cancel', (e) => { e.preventDefault(); goBack(); });
$('#sizes').addEventListener('click', (e) => { if (e.target === $('#sizes') || e.target.closest('[data-close]')) goBack(); });
$('#help').addEventListener('click', (e) => { if (e.target === $('#help') || e.target.closest('[data-close]')) $('#help').close(); });
$('#grownups').onclick = () => $('#help').showModal();

const inks = ['#ff8d7a', '#ffd93b', '#8fd694', '#7cc4f5', '#c9a6f2', '#ffb3cf'];
$('.wordmark').replaceChildren(...[...'ColourTile'].map((letter, i) => {
  const tile = document.createElement('span');
  tile.textContent = letter;
  tile.style.background = inks[i % inks.length];
  tile.onclick = () => { sound.paint(); tile.className = ''; void tile.offsetWidth; tile.className = 'hop'; };
  return tile;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
addEventListener('pagehide', store);
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); });
quickTaps($('#play'));
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });

sound.setMuted(saved.setting('muted', false));
drawSound();
drawTabs();
document.fonts.load('800 20px Grandstander', '1234567890').then(() => { board.glyphs.clear(); board.draw(); });
show();

// ---- offline ----------------------------------------------------------------

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then((worker) => {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data === 'all-saved') $('#offline').textContent = 'All pictures are saved, so the game works offline.';
    });
    // Wait for a quiet moment, then save every picture for playing offline.
    setTimeout(() => worker.active?.postMessage({
      save: pictures.flatMap((p) => [`thumb/${p.id}.webp`, `img/${p.id}.webp`, ...(p.hero ? [`img/${p.id}-hero.webp`] : [])]),
    }), 4000);
  });
}
