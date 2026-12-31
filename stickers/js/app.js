import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { hush, say } from '../../tracing/js/voice.js';
import * as saved from './saved.js';
import { paintFile, pictureEl, Scene } from './scene.js';
import { groundOf, SCENES, sceneOf, SETS, SHAPES, stickerOf } from './things.js';
import { Tray } from './tray.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const DANCE = 4000;
const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;

let open = null; // the picture on the screen
let latest = null; // the last one started; it is not saved until it has a sticker
let stopDancing = () => {};

const scene = new Scene($('#scene'), {
  onChange: () => { saved.keep(open); drawButtons(); },
  onSelect: drawButtons,
  onLift: () => { stopDancing(); sound.pick(); },
  onTap: (sticker) => { sound.boing(); poke(sticker); say(stickerOf.get(sticker.p).name); },
});
const tray = new Tray($('#tray'), {
  onLift: () => { stopDancing(); sound.pick(); },
  onTap: (sticker) => add(sticker),
  onDrop: (sticker, x, y) => {
    const at = scene.at({ clientX: x, clientY: y });
    if (scene.near(at)) add(sticker, at.x, at.y);
  },
  onPages: (many) => { for (const id of ['#before', '#after']) $(id).style.visibility = many ? '' : 'hidden'; },
  width: ({ size }) => size / scene.units(1),
});

// ---- moving between screens -------------------------------------------------
// The address says what is open (#p1abc), so the phone's own back button does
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
  const id = location.hash.slice(1), picture = saved.picture(id) ?? (latest?.id === id ? latest : null);
  leave();
  $('#play').hidden = !picture;
  $('#gallery').hidden = !!picture;
  if (picture) play(picture);
  else drawGallery();
}

// ---- gallery ----------------------------------------------------------------

function tile(label, inside, onclick) {
  const button = document.createElement('button');
  button.className = 'pic';
  button.setAttribute('aria-label', label);
  button.append(...inside);
  button.onclick = () => { sound.pick(); onclick(); };
  return button;
}
const sceneTiles = (label, shape, pick) => SCENES.map(({ key, name }) => tile(`${label} ${name}`, [pictureEl({ scene: key, shape, stickers: [] })], () => pick(key, shape)));

/** The shape that would be biggest on this screen. */
function bestShape() {
  const { clientWidth: w, clientHeight: h } = $('#room');
  const width = (shape) => Math.min(w, h * SHAPES[shape][0] / SHAPES[shape][1]);
  const area = (shape) => width(shape) ** 2 * SHAPES[shape][1] / SHAPES[shape][0];
  return Object.keys(SHAPES).reduce((best, shape) => (area(shape) > area(best) ? shape : best));
}

/** Her pictures, after a tile to start another. With none yet, the backgrounds themselves. */
function drawGallery() {
  const pictures = saved.pictures();
  if (!pictures.length) { $('#wall').replaceChildren(...sceneTiles('New picture:', bestShape(), start)); return; }
  const plus = document.createElement('span');
  plus.className = 'plus';
  plus.innerHTML = icon('bigger');
  $('#wall').replaceChildren(
    tile('New picture', [plus], () => (pictures.length < saved.FULL ? choose(bestShape(), start) : full())),
    ...pictures.map((picture, i) => tile(`Picture ${pictures.length - i}, ${sceneOf.get(picture.scene).name}`, [pictureEl(picture)], () => go(picture.id))),
  );
}

function start(key, shape) {
  latest = { id: 'p' + Date.now().toString(36), scene: key, shape, stickers: [] };
  go(latest.id);
  say('Put some stickers on your picture.');
}

function full() {
  say('There is no more room. Ask a grown-up to help.');
  grownUps();
  $('#made').scrollIntoView();
}

/** Ask for a background, then do something with it. */
function choose(shape, then) {
  $('#choices').replaceChildren(...sceneTiles('', shape, (key) => { $('#scenes').close(); then(key, shape); }));
  $('#scenes').showModal();
}

// ---- making a picture ---------------------------------------------------------

function play(picture) {
  open = picture;
  scene.open(picture);
  const { set, from } = sceneOf.get(picture.scene);
  pickSet(SETS.find(({ key }) => key === set), from);
}

function leave() {
  if (!open) return;
  stopDancing();
  tray.letGo();
  scene.close();
  open = null;
  if ($('#scenes').open) $('#scenes').close();
  hush();
}

function drawButtons() {
  for (const button of $('#tools').children) button.disabled = !scene.chosen;
  $('#undo').disabled = !scene.past.length;
  $('#dance').disabled = !open?.stickers.length;
}

function add(sticker, x, y) {
  stopDancing();
  const el = scene.add(sticker.key, x, y);
  if (!el) { sound.wrong(); say('This picture is full.'); return; }
  sound.paint();
  navigator.vibrate?.(20);
  again(el, 'landed');
  say(sticker.name);
}

function poke(sticker) { again(scene.els.get(sticker), 'poked'); }

function again(element, look) {
  element.classList.remove(look);
  void element.offsetWidth; // restart the animation
  element.classList.add(look);
}

const tool = (id, act, noise = sound.pick) => { $(id).onclick = () => { stopDancing(); noise(); act(); }; };
tool('#smaller', () => scene.adjust((sticker) => { sticker.s /= 1.2; }));
tool('#bigger', () => scene.adjust((sticker) => { sticker.s *= 1.2; }));
tool('#turn', () => scene.adjust((sticker) => { sticker.r = (Math.round(sticker.r / 15) * 15 + 15) % 360; }));
tool('#flip', () => scene.adjust((sticker) => { sticker.f = sticker.f ? 0 : 1; }));
tool('#layer', () => scene.reorder());
tool('#bin', () => scene.remove(), sound.boing);
tool('#undo', () => scene.undo());
tool('#ground', () => choose(open.shape, (key) => scene.ground(key)));
tool('#before', () => tray.turn(-1));
tool('#after', () => tray.turn(1));

$('#dance').onclick = () => {
  stopDancing();
  scene.letGo();
  scene.choose(null);
  $('#scene').classList.add('dancing');
  sound.finished();
  const stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
  const wait = setTimeout(() => stopDancing(), DANCE);
  stopDancing = () => {
    stopDancing = () => {};
    clearTimeout(wait);
    stopConfetti();
    $('#scene').classList.remove('dancing');
  };
};

$('#sets').replaceChildren(...SETS.map((set) => {
  const button = document.createElement('button');
  button.className = 'tab';
  button.setAttribute('aria-label', set.title);
  button.innerHTML = `<img alt="" draggable="false" src="${set.stickers[0].src}">`;
  button.onclick = () => { sound.pick(); pickSet(set); say(set.title); };
  return button;
}));
function pickSet(set, from) {
  SETS.forEach((one, i) => $('#sets').children[i].setAttribute('aria-pressed', one === set));
  tray.open(set.stickers, from);
}

// Where there is room, the buttons that change a sticker go in the bar, which leaves more for the picture.
const roomInBar = matchMedia('(orientation: landscape), (min-width: 700px) and (min-height: 700px)');
function placeTools() { $(roomInBar.matches ? '.bar > span' : '.under').prepend($('#tools')); }
roomInBar.addEventListener('change', placeTools);
placeTools();

// ---- for grown-ups --------------------------------------------------------------

function grownUps() {
  drawMade();
  $('#help').showModal();
}

function drawMade() {
  const pictures = saved.pictures();
  $('#none').hidden = !!pictures.length;
  $('#made').replaceChildren(...pictures.map((picture, i) => {
    const row = document.createElement('li'), name = `picture ${pictures.length - i}`;
    const save = document.createElement('button'), bin = document.createElement('button');
    save.className = bin.className = 'plain';
    save.textContent = 'Save image';
    save.setAttribute('aria-label', `Save ${name} as an image`);
    save.onclick = async () => {
      save.disabled = true;
      save.textContent = await saveImage(picture, `${name}.png`).then(() => 'Save image', () => 'Could not save');
      save.disabled = false;
    };
    bin.textContent = 'Delete';
    bin.setAttribute('aria-label', `Delete ${name}`);
    bin.onclick = () => {
      if (!bin.classList.contains('sure')) {
        bin.className = 'plain sure';
        bin.textContent = 'Tap again to delete';
        bin.setAttribute('aria-label', `Tap again to delete ${name}`);
        return;
      }
      saved.remove(picture.id);
      if (latest?.id === picture.id) latest = null;
      drawMade();
      drawGallery();
    };
    row.append(pictureEl(picture), save, bin);
    return row;
  }));
}

/** A phone or tablet offers its own ways to keep an image. Elsewhere it is downloaded. */
async function saveImage(picture, name) {
  const file = new File([await paintFile(picture)], name, { type: 'image/png' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }); } catch (error) { if (error.name === 'AbortError') return; }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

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

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
}
$('#grownups').onclick = grownUps;

$('.wordmark').replaceChildren(...[...'StickerScenes'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
addEventListener('keydown', (e) => { if (open && !$('dialog[open]')) scene.key(e); });
quickTaps($('#play'), '.pick');
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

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
    const grounds = SCENES.flatMap(({ key }) => [undefined, ...Object.keys(SHAPES)].map((shape) => groundOf({ scene: key, shape })));
    // Wait for a quiet moment, then save every picture for playing offline.
    setTimeout(() => worker.active?.postMessage({ save: [...grounds, ...[...stickerOf.values()].map(({ src }) => src)] }), 4000);
  });
}
