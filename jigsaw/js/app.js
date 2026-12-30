import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { cut } from './cut.js';
import * as saved from './saved.js';
import { Table } from './table.js';

const $ = (selector) => document.querySelector(selector);
const ART = '../colour-tile/'; // the pictures belong to Colour Tile
// n: pieces along each side; ghost: how strongly the picture shows on the empty board.
const SIZES = [
  { name: 'Small', n: 2, ghost: 0.4, easy: true },
  { name: 'Medium', n: 3, ghost: 0.3, easy: true },
  { name: 'Large', n: 5, ghost: 0.22 },
  { name: 'Giant', n: 7, ghost: 0.14 },
];
const KINDS = [['cartoons', 'Characters'], ['animals', 'Animals'], ['landscapes', 'Outdoors']];
const DANCES = ['jump', 'sway', 'twirl', 'squish'];
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

const pictures = await (await fetch(ART + 'pictures.json')).json();
const byId = new Map(pictures.map((p) => [p.id, p]));
let kind = saved.setting('kind', 'cartoons');
let game = null; // { pic, size, placed }
let stopConfetti = () => {};

const table = new Table(
  { area: $('.table'), stage: $('.stage'), canvas: $('#board'), tray: $('#pieces'), hand: $('#hand') },
  { onLift: () => sound.pick(), onPlace: placed, onMiss: () => sound.wrong() },
);

const thumb = (pic) => `${ART}thumb/${pic.id}.webp`;
const scene = (pic) => `${ART}img/${pic.id}.webp`;
const hero = (pic) => `${ART}img/${pic.id}-hero.webp`;
const seed = (pic, size) => `${pic.id}/${size}`;

async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** The whole picture on one canvas. Characters are stored apart from their background. */
async function paintPicture(pic) {
  const layers = await Promise.all([loadImage(scene(pic)), ...(pic.hero ? [loadImage(hero(pic))] : [])])
    .catch(async () => [await loadImage(thumb(pic))]); // offline and not saved yet
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 640;
  for (const layer of layers) canvas.getContext('2d').drawImage(layer, 0, 0, 640, 640);
  return canvas;
}

// ---- moving between screens -------------------------------------------------
// The address says what is open (#id for the size picker, #id/2 for a puzzle),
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
  const [id, size] = location.hash.slice(1).split('/');
  const pic = byId.get(id);
  const playing = pic && SIZES[size];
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
    tab.innerHTML = `<img alt="" src="${thumb(pictures.find((p) => p.cat === key))}">${label}`;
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
      button.innerHTML = `<img alt="" loading="lazy" src="${thumb(pic)}"><span></span>`;
      return button;
    }));
  }
  wanted.forEach((pic, i) => {
    const best = Math.max(...SIZES.map((_, size) => saved.share(pic.id, size)));
    wall.children[i].setAttribute('aria-label', pic.name + (best === 1 ? ', finished' : best ? ', started' : ''));
    wall.children[i].lastElementChild.innerHTML = best === 1 ? `<span class="star">${icon('star')}</span>`
      : best > 0 ? `<span class="part"><i style="width:${Math.max(best * 100, 6)}%"></i></span>` : '';
  });
}

function pickSize(pic) {
  $('#sizes-name').textContent = pic.name;
  const image = loadImage(thumb(pic));
  image.catch(() => {});
  $('.sizes').replaceChildren(...SIZES.map(({ name, n }, size) => {
    const button = document.createElement('button');
    button.className = 'size';
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 420;
    image.then((img) => drawCuts(canvas, img, cut(seed(pic, size), n), n), () => {});
    const share = saved.share(pic.id, size);
    const note = document.createElement('small');
    note.textContent = share === 1 ? 'Finished' : share ? 'Keep going' : `${n * n} pieces`;
    button.append(canvas, name, note);
    button.onclick = () => { sound.pick(); go(seed(pic, size), { replace: true }); };
    return button;
  }));
  if (!$('#sizes').open) $('#sizes').showModal();
}

/** The picture with its cuts drawn on, to show how big the pieces are. */
function drawCuts(canvas, image, outline, n) {
  const ctx = canvas.getContext('2d');
  const all = canvas.width;
  ctx.drawImage(image, 0, 0, all, all);
  for (const [width, colour] of [[11 - n, '#ffffff'], [3.6 - n / 5, '#1d2b53']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    for (let i = 0; i < n * n; i++) ctx.stroke(outline(Math.floor(i / n), i % n, all / n, 0, 0));
  }
}

// ---- playing ----------------------------------------------------------------

async function play(pic, size) {
  const { n, ghost, easy } = SIZES[size];
  const mine = game = { pic, size, placed: saved.load(pic.id, size, n * n) };
  $('#reveal .scene').src = scene(pic);
  $('#reveal .hero').hidden = !pic.hero;
  if (pic.hero) $('#reveal .hero').src = hero(pic);
  $('#reveal').hidden = $('#cheer').hidden = $('#sorry').hidden = true;
  $('#pieces').hidden = $('#peek').hidden = false;
  drawProgress();
  const picture = await paintPicture(pic).catch(() => null);
  if (game !== mine) return;
  if (!picture) {
    $('#pieces').hidden = $('#peek').hidden = true;
    $('#sorry').hidden = false;
    return;
  }
  table.open({ picture, n, placed: mine.placed, seed: seed(pic, size), ghost, easy });
  if (!mine.placed.includes(0)) celebrate({ quick: true });
}

function leave() {
  if (!game) return;
  game = null;
  table.close();
  stopConfetti();
}

function drawProgress() {
  const percent = Math.floor(game.placed.filter(Boolean).length / game.placed.length * 100);
  $('.progress i').style.width = percent + '%';
  $('.progress').setAttribute('aria-valuenow', percent);
}

function placed() {
  const mine = game;
  saved.save(mine.pic.id, mine.size, mine.placed);
  drawProgress();
  sound.paint();
  navigator.vibrate?.(30);
  if (!mine.placed.includes(0)) setTimeout(() => { if (game === mine) celebrate(); }, 450);
}

function celebrate({ quick = false } = {}) {
  const { pic } = game;
  $('#pieces').hidden = $('#peek').hidden = true;
  $('#cheer').hidden = false;
  $('#cheer-name').textContent = pic.name + '!';
  const reveal = $('#reveal');
  reveal.className = 'reveal ' + (pic.hero ? DANCES[pictures.indexOf(pic) % DANCES.length] : 'photo');
  reveal.hidden = false;
  placeReveal();
  if (quick) return;
  sound.finished();
  stopConfetti = confetti($('#confetti'), pic.levels[0].pal);
}

/** Lay the finished picture exactly over its pieces. */
function placeReveal() {
  if (!game || $('#reveal').hidden) return;
  table.resize();
  const { x, y, size } = table.rect();
  Object.assign($('#reveal').style, { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px' });
}
new ResizeObserver(placeReveal).observe($('.table'));

$('#reveal').onclick = () => {
  const reveal = $('#reveal');
  reveal.classList.remove('poke', ...DANCES);
  void reveal.offsetWidth; // restart the animation
  reveal.classList.add('poke');
  sound.boing();
};
$('#again').onclick = () => {
  sound.pick();
  const { pic, size, placed: old } = game;
  saved.save(pic.id, size, old.map(() => 0));
  leave();
  play(pic, size);
};
$('#next').onclick = () => {
  sound.pick();
  const { pic, size } = game;
  const group = pictures.filter((p) => p.cat === pic.cat);
  const from = group.indexOf(pic);
  const after = group.map((_, i) => group[(from + 1 + i) % group.length]);
  go(seed(after.find((p) => saved.share(p.id, size) < 1) ?? after[0], size), { replace: true });
};

// ---- buttons ----------------------------------------------------------------

$('#back').onclick = () => { sound.pick(); goBack(); };
$('#home').onclick = (e) => {
  sound.pick();
  // Step back when the games page is where we came from, so the phone's back button stays simple.
  if (!history.state?.depth && document.referrer === $('#home').href) { e.preventDefault(); history.back(); }
};
$('#peek').onclick = () => { sound.pick(); table.peek(); };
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
$('.wordmark').replaceChildren(...[...'Jigsaw'].map((letter, i) => {
  const piece = document.createElement('span');
  piece.textContent = letter;
  piece.style.setProperty('--c', inks[i]);
  piece.onclick = () => { sound.paint(); piece.className = ''; void piece.offsetWidth; piece.className = 'hop'; };
  return piece;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
quickTaps($('#play'));
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });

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
    setTimeout(() => worker.active?.postMessage({
      save: pictures.flatMap((p) => [thumb(p), scene(p), ...(p.hero ? [hero(p)] : [])]),
    }), 4000);
  });
}
