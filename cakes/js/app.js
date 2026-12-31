import { confetti } from '../../colour-tile/js/confetti.js';
import * as sound from '../../colour-tile/js/sound.js';
import { quickTaps } from '../../colour-tile/js/taps.js';
import { hush, say as speak } from '../../tracing/js/voice.js';
import { Board } from './board.js';
import { BITS, foodSvg } from './draw.js';
import { cropFor, flavourOf, foodOf, FOODS, fresh, FRIENDS, friendOf, paintOf } from './foods.js';
import { bowl, oven, putInside, Rub, stirred } from './kitchen.js';
import { missing, optionOf, orderFor, sentence } from './orders.js';
import { Party } from './party.js';
import { SAMPLES } from './samples.js';
import * as saved from './saved.js';
import { asImage, blobOf, picture, shakerOf, sizeOf, topping } from './toppings.js';
import { Tray } from './tray.js';

const $ = (selector) => document.querySelector(selector);
const COLOURS = ['#ff8d7a', '#ffd93b', '#8fdc9b', '#7cc3f5', '#c3a6f5'];
const PATIENCE = 14000; // with nothing touched for this long, wobble the board
const icon = (name, look = '') => `<svg aria-hidden="true" class="${look}"><use href="#i-${name}"/></svg>`;

// What is being made: { d (the food), food, who, order (or nothing), steps, at (which step) }.
let game = null;
let latest = null; // the last one started, which may not be on the shelf yet
let stopConfetti = () => {};
let talks = saved.setting('voice', true) !== false; // the voice can be off while the other sounds are on
const say = (text) => { if (talks) speak(text); };

const scene = $('#scene');
const tray = new Tray($('#tray'), { onLift: () => sound.pick(), onGive: (...given) => give(...given) });
let give = () => {};
const rub = new Rub(scene);
const board = new Board(scene, {
  onChange: () => { if (!game.order) saved.keep(game.d); drawDecorating(); },
  onLift: () => sound.pick(),
  onTap: (item, el) => { sound.boing(); again(el.firstElementChild, 'poked'); },
  onCarry: (yes) => $('#play').classList.toggle('carrying', yes),
  onFull: () => { sound.wrong(); say('There is no more room.'); },
  onCovered: () => { sound.colourDone(); navigator.vibrate?.(30); again(scene, 'covered'); },
  onEmpty: (x, y) => { if (game.last && board.inside(x, y) && board.add(game.last, x, y)) sound.paint(); },
});
const party = new Party(scene, {
  onPuff: (left) => { if (!left) eat(); },
  onBite: () => { navigator.vibrate?.(20); again($('#guests').firstChild, 'munch'); remind(); },
  onEaten: partyOver,
});

// ---- moving between screens -------------------------------------------------
// The address says what is open (#orders, or #c1abc for a food), so the phone's
// own back button does what a child expects.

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
  const id = location.hash.slice(1), kept = saved.find(id);
  leave();
  const next = latest?.d.id === id ? latest : kept ? { d: kept, food: foodOf.get(kept.food), who: kept.who, steps: ['decorate', 'party'], at: 0 } : null;
  $('#play').hidden = !next;
  $('#gallery').hidden = !!next;
  if (next) play(next);
  else drawGallery(id === 'orders');
}

// ---- first screen -------------------------------------------------------------

function tile(label, inside, onclick, look = '') {
  const button = document.createElement('button');
  button.className = `pic ${look}`;
  button.setAttribute('aria-label', label);
  button.innerHTML = inside;
  button.onclick = () => { sound.pick(); onclick(); };
  return button;
}
const starRow = (won, fresh) => Array.from({ length: saved.MOST }, (_, i) => icon('star', (i < won ? 'won' : '') + (i === fresh ? ' new' : ''))).join('');

function drawGallery(orders) {
  $('#kitchen').setAttribute('aria-pressed', !orders);
  $('#orders').setAttribute('aria-pressed', orders);
  $('#wall').classList.toggle('foods', !orders);
  $('#wall').replaceChildren(...(orders
    ? FRIENDS.map(({ name, picture: src }) => { const won = saved.stars(name); return tile(`${name}, ${won} of ${saved.MOST} stars`, `<img alt="" src="${src}"><span class="stars">${starRow(won)}</span>`, () => takeOrder(name), 'friend'); })
    : FOODS.map((food) => tile(`Make ${food.a} ${food.name}`, foodSvg(SAMPLES.get(food.key), { lit: true }), () => chooseFriend(food)))));
  const made = orders ? [] : saved.made();
  $('#shelf').hidden = !made.length;
  $('#shelf .wall').replaceChildren(...made.map((d, i) => tile(`${foodOf.get(d.food).name} ${made.length - i}`, foodSvg(d, { lit: true }), () => go(d.id))));
}
$('#kitchen').onclick = () => { sound.pick(); if (location.hash) goBack(); };
$('#orders').onclick = () => { sound.pick(); if (location.hash !== '#orders') go('orders'); };

function chooseFriend(food) {
  if (saved.made().length >= saved.FULL) {
    say('The shelf is full. Ask a grown-up to help.');
    grownUps();
    $('#made').scrollIntoView();
    return;
  }
  say(`Who is the ${food.name} for?`);
  $('#choices').replaceChildren(...FRIENDS.map(({ name, picture: src }) => tile(name, `<img alt="" src="${src}">`, () => { $('#friends').close(); start(food, name); }, 'friend')));
  $('#friends').showModal();
}
function takeOrder(who) {
  const order = orderFor(who, saved.stars(who));
  start(foodOf.get(order.food), who, order);
}
function start(food, who, order = null) {
  latest = { d: fresh(food, who), food, who, order, steps: food.steps, at: 0 };
  go(latest.d.id);
}

// ---- making something, a step at a time ------------------------------------------

function play(next) {
  game = next;
  drawTicket();
  $('#watch').innerHTML = `<img alt="" src="${friendOf.get(game.who).picture}">`;
  $('#stars').innerHTML = '';
  begin();
}

const STEPS = { mix, choose, roll, cook, decorate, party: haveParty };
function begin() {
  tidy();
  const step = game.steps[game.at];
  $('#play').dataset.step = step;
  $('#play').classList.toggle('ordered', !!game.order);
  scene.scrollIntoView?.({ block: 'nearest' });
  game.began = performance.now();
  STEPS[step]();
}
function nextStep() {
  game.at++;
  begin();
}

/** Stop everything the last step was doing. */
function tidy() {
  clearTimeout(game?.wait);
  clearTimeout(game?.later);
  cancelAnimationFrame(game?.frame);
  rub.stop();
  party.stop();
  board.close();
  tray.open([]);
  give = () => {};
  stopConfetti();
  hush();
  $('#play').classList.remove('carrying', 'won');
  scene.className = '';
}
function leave() {
  if ($('#friends').open) $('#friends').close();
  if (!game) return;
  tidy();
  scene.replaceChildren();
  // A party that is over starts again from the decorating.
  if (game.steps[game.at] === 'party') { if (game.order) latest = null; else game.at = game.steps.indexOf('decorate'); }
  game = null;
}

/** What is under the board: tray, watch (the friend looks on), rows, decorate or party. */
const under = (what) => { $('#play').dataset.under = what; };
const later = (act, ms) => { clearTimeout(game.later); game.later = setTimeout(act, ms); };

/** Say what to do, once. If nothing happens the board wobbles, without a word. */
function ask(text) {
  game.asking = true;
  say(text);
  remind();
}
function remind() {
  clearTimeout(game.wait);
  let times = 0;
  const repeat = () => {
    if (!game.asking || ++times > 3) return;
    again(scene, 'nudge');
    game.wait = setTimeout(repeat, PATIENCE);
  };
  game.wait = setTimeout(repeat, PATIENCE);
}

function again(element, look) {
  element.classList.remove(look);
  void element.getBoundingClientRect(); // restart the animation
  element.classList.add(look);
}
/** Whether something was dropped on the board, or tapped. */
const landed = (x, y) => { if (x === undefined) return true; const box = scene.getBoundingClientRect(); return x > box.left - 20 && x < box.right + 20 && y > box.top - 20 && y < box.bottom + 20; };

// ---- mixing

function mix() {
  const { food, d, order, who } = game, left = new Set(food.into.map(([key]) => key));
  scene.innerHTML = bowl(food);
  $('#spoon').setAttribute('hidden', '');
  under('tray');
  tray.open(food.into.map(([key]) => ({ key, name: topping(key), src: picture(key) })));
  ask(order ? `${sentence(who, order)} Put everything in the bowl.` : `Let's make ${food.a} ${food.name}! Put everything in the bowl.`);
  give = (thing, x, y) => {
    if (!left.has(thing.key) || !landed(x, y)) return;
    left.delete(thing.key);
    tray.take(thing);
    scene.querySelector(`[data-lump=${thing.key}]`).removeAttribute('hidden');
    plop();
    remind();
    if (!left.size) later(food.flavours.length > 1 ? pickFlavour : stir, 800);
  };

  function pickFlavour() {
    tray.open(food.flavours.map((one) => ({ key: one.key, name: one.key, src: picture(one.icon) })));
    const want = order?.wants.find(({ kind }) => kind === 'flavour');
    ask(want ? `Now add the ${want.key}.` : 'Which flavour would you like?');
    give = (thing, x, y) => {
      if (!landed(x, y)) return;
      if (want && thing.key !== want.key) return refuse(want, `${want.key}, please!`);
      d.flavour = thing.key;
      give = () => {};
      plop();
      stirred(scene, food, d, 0.2, 0);
      drawTicket();
      later(stir, 900);
    };
  }

  function stir() {
    tray.open([]);
    under('watch');
    const spoon = $('#spoon');
    let turn = 0, noise = 0;
    spoon.removeAttribute('hidden');
    scene.classList.add('stir');
    ask('Now stir it round and round.');
    rub.start({
      far: 5200,
      onRub: (share, x, y, far) => {
        scene.classList.remove('stir');
        const dx = x - 500, dy = (y - 478) / 0.33, k = Math.min(1, 270 / Math.hypot(dx, dy));
        spoon.setAttribute('transform', `translate(${500 + dx * k} ${470 + dy * k * 0.33})`);
        turn += far * 0.22;
        noise += far;
        stirred(scene, food, d, 0.2 + share * 0.8, turn);
        if (noise > 420) { noise = 0; sound.paint(); remind(); }
      },
      onDone: () => { sound.colourDone(); ask(food.key === 'pizza' ? 'Lovely dough!' : 'Lovely and smooth!'); later(nextStep, 1500); },
    });
  }
}
function plop() {
  sound.paint();
  navigator.vibrate?.(20);
  again(scene, 'plop');
}
/** Say what the friend asked for, and point to it. */
function refuse(want, text = missing(game.order, want, game.d, (key) => board.share(key) >= 0.5)) {
  sound.wrong();
  again($('#ticket').children[game.order.wants.indexOf(want) + 1], 'hop');
  ask(text);
}

// ---- choosing a shape, layers, scoops or a case

const rawNow = () => (game.steps.indexOf('cook') > game.at && game.food.key !== 'pizza' ? 'raw' : undefined);
function choose() {
  const { d, food } = game, how = rawNow();
  under('rows');
  const draw = () => {
    scene.innerHTML = foodSvg(d, { how });
    $('#rows').replaceChildren(...food.rows.map((row) => {
      const el = document.createElement('div');
      el.append(...row.of.map((option) => {
        const button = document.createElement('button');
        button.className = 'option';
        button.setAttribute('aria-label', option.name);
        button.setAttribute('aria-pressed', d[row.key] === option.key);
        button.innerHTML = option.key === 'none' ? icon('none') : `<img alt="" src="${asImage(cropFor(foodSvg(row.extra ? { ...d, flavour: option.key, second: 'none', third: 'none' } : { ...d, [row.key]: option.key }, { how }), row))}">`;
        button.onclick = () => {
          const at = [...$('#rows').querySelectorAll('button')].indexOf(button);
          sound.paint();
          d[row.key] = option.key;
          draw();
          $('#rows').querySelectorAll('button')[at].focus({ preventScroll: true });
          again(scene, 'plop');
          drawTicket();
          remind();
        };
        return button;
      }));
      return el;
    }));
  };
  draw();
  const words = { cake: 'What shape, and how many layers?', icecream: 'Cone or cup? Would you like more scoops?', cupcake: 'Which colour case?', muffin: 'Which colour case?' };
  ask(words[food.key] ?? 'Which shape would you like?');
}

// ---- rolling out pizza dough

function roll() {
  scene.innerHTML = foodSvg(game.d);
  under('watch');
  const parts = scene.querySelectorAll('.eaten'), size = (k) => parts.forEach((part) => part.setAttribute('transform', `translate(500 500) scale(${k}) translate(-500 -500)`));
  scene.firstChild.insertAdjacentHTML('beforeend', '<g id="pin" transform="translate(500 500)"><rect x="-300" y="-20" width="600" height="40" rx="20" fill="#b57b3b"/><rect x="-215" y="-48" width="430" height="96" rx="30" fill="#e0ae70"/><path d="M-180-22H180" stroke="#ffffff70" stroke-width="12"/></g>');
  let noise = 0;
  size(0.42);
  scene.classList.add('stir');
  ask('Roll out the dough.');
  rub.start({
    far: 4600,
    onRub: (share, x, y, far) => {
      scene.classList.remove('stir');
      $('#pin').setAttribute('transform', `translate(${Math.min(Math.max(x, 300), 700)} ${Math.min(Math.max(y, 150), 850)})`);
      size(0.42 + share * 0.58);
      noise += far;
      if (noise > 420) { noise = 0; sound.paint(); remind(); }
    },
    onDone: () => { $('#pin').remove(); sound.colourDone(); ask('Nice and flat!'); later(nextStep, 1200); },
  });
}

// ---- the oven or the freezer

function cook() {
  const { d, food } = game, place = food.cold ? 'freezer' : 'oven', pizza = food.key === 'pizza', raw = pizza ? undefined : 'raw';
  scene.innerHTML = oven(food.cold);
  $('#shut').setAttribute('hidden', '');
  under('tray');
  tray.open([{ name: `Put it in the ${place}`, src: asImage(foodSvg(d, { how: raw })), wide: () => scene.clientWidth * 0.5 }]);
  ask(`Put it in the ${place}.`);
  give = (thing, x, y) => {
    if (!landed(x, y)) return;
    give = () => {};
    tray.open([]);
    under('watch');
    putInside(scene, d, raw);
    $('#shut').removeAttribute('hidden');
    $('#wide').setAttribute('hidden', '');
    plop();
    ask(food.cold ? 'Brrr! It is freezing.' : 'It is baking. Watch it rise!');
    const began = performance.now(), mine = game;
    let done = false;
    // Timed by the clock, so a slow device still finishes.
    mine.frame = requestAnimationFrame(function draw() {
      const share = Math.min((performance.now() - began) / 4200, 1);
      $('#timer').setAttribute('stroke-dasharray', `${share * 100} 200`);
      $('#glow').setAttribute('opacity', 0.55 * Math.sin(share * Math.PI));
      if (share > 0.6 && !done) {
        done = true;
        if (pizza) d.cooked = true;
        putInside(scene, d, pizza ? undefined : 'plain');
        again($('#inside').firstChild, 'rise');
        sound.boing();
      }
      if (share < 1) { mine.frame = requestAnimationFrame(draw); return; }
      $('#shut').setAttribute('hidden', '');
      $('#wide').removeAttribute('hidden');
      sound.colourDone();
      navigator.vibrate?.(40);
      ask('Ding! It is ready.');
      if (!game.order && pizza) saved.keep(d);
      later(nextStep, 1700);
    });
  };
}

// ---- decorating

const DOTS = '-14,-8 2,-12 14,-2 -4,4 10,12 -12,16'.split(' ').map((one) => one.split(','));
const shaker = (kind) => { const [, colours] = BITS[kind]; return shakerOf(DOTS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="6" fill="${colours[i % colours.length]}" stroke="#1d2b5330" stroke-width="1.500"/>`).join('')); };
function thingsIn(tab) {
  if (tab.paints) return tab.paints.map((one) => ({ name: one.name, src: blobOf(one.colour), stays: true, tool: { paint: one.key } }));
  if (tab.shakes) return tab.shakes.map((kind) => ({ name: BITS[kind][0], src: shaker(kind), stays: true, tool: { shake: kind } }));
  return tab.toppings.map((key) => ({ name: topping(key), src: picture(key), key, wide: () => sizeOf(key) / 1000 * scene.clientWidth * 1.08 }));
}
const tabPicture = (tab) => { const [first] = thingsIn(tab); return first.src; };

function decorate() {
  const { food, d, order } = game;
  board.open(d);
  under('decorate');
  if (!order) saved.keep(d);
  $('#sets').replaceChildren(...food.tabs.map((tab) => {
    const button = document.createElement('button');
    button.className = 'tab';
    button.setAttribute('aria-label', tab.name);
    button.innerHTML = `<img alt="" draggable="false" src="${tabPicture(tab)}">`;
    button.onclick = () => { sound.pick(); openTab(tab); };
    return button;
  }));
  give = (thing, x, y, byKey) => {
    if (thing.stays) {
      if (byKey && tray.chosen === thing) fillWith(thing.tool); // with no finger to spread it
      tray.choose(thing);
      board.tool = thing.tool;
      return;
    }
    if (!landed(x, y)) return;
    game.last = thing.key;
    if (!board.add(thing.key, ...(x === undefined ? [] : board.at({ clientX: x, clientY: y })))) return;
    sound.paint();
    navigator.vibrate?.(20);
    // Count along when the friend asked for these.
    if (order?.wants.some(({ kind, key }) => kind === 'topping' && key === thing.key)) say(String(d.items.filter(({ p }) => p === thing.key).length));
  };
  openTab(food.tabs[0]);
  drawDecorating();
  ask(order ? 'Now decorate it.' : food.key === 'pizza' ? 'Spread the sauce with your finger. Then add some toppings.' : 'Now decorate it. Spread and shake with your finger.');
  if (!order) game.asking = false; // no hurrying
}
function openTab(tab) {
  const things = thingsIn(tab);
  game.food.tabs.forEach((one, i) => $('#sets').children[i].setAttribute('aria-pressed', one === tab));
  board.tool = null;
  game.last = null;
  tray.open(things);
  if (things[0].stays) { tray.choose(things[0]); board.tool = things[0].tool; }
}
function fillWith({ paint, shake }) {
  const before = board.now(), spots = [...board.spots].sort(() => Math.random() - 0.5);
  if (paint) for (const { x, y } of spots) { if (board.share(paint) >= 0.99) break; board.spread({}, paint, [x, y]); }
  else for (const { x, y } of spots.slice(0, 12)) board.shake({}, shake, [x, y]);
  board.changed(before);
}
function drawDecorating() {
  $('#undo').disabled = !board.past.length;
  drawTicket();
}

$('#next').onclick = () => {
  const { order, d } = game, step = game.steps[game.at];
  if (performance.now() - game.began < 700) return; // a second tap was meant for the last step
  sound.pick();
  if (!['choose', 'decorate'].includes(step)) return;
  board.letGo();
  const wants = order?.wants.filter(({ kind }) => (step === 'choose' ? kind === 'choice' : true)) ?? [];
  const not = wants.find((want) => missing(order, want, d, (key) => board.share(key) >= 0.5));
  if (not) return refuse(not);
  nextStep();
};
$('#undo').onclick = () => { sound.pick(); board.undo(); };

// ---- the order, always in sight

function drawTicket() {
  const { order, food, d, who } = game;
  $('#ticket').hidden = !order;
  if (!order) return;
  const pictures = {
    flavour: ({ key }) => picture(flavourOf(food, key).icon),
    choice: (want) => asImage(cropFor(foodSvg({ ...fresh(food, who), flavour: d.flavour, [want.row]: optionOf(food, want).key }), { key: want.row })),
    paint: ({ key }) => blobOf(paintOf(food, key).colour),
    topping: ({ key }) => picture(key),
  };
  const step = game.steps[game.at], decorating = step === 'decorate' || game.steps.indexOf('decorate') < game.at;
  const done = (want) => (want.kind === 'flavour' ? step !== 'mix' || d.flavour === want.key && !!scene.querySelector('#batter[opacity]:not([opacity="0"])') : want.kind === 'choice' || decorating) && (!board.d && decorating ? true : !missing(order, want, d, (key) => !!board.d && board.share(key) >= 0.5));
  $('#ticket').innerHTML = `<img class="face" alt="" src="${friendOf.get(who).picture}">` + order.wants.map((want) => `<span class="want${done(want) ? ' done' : ''}"><img alt="" src="${pictures[want.kind](want)}">${want.many ? `<b>${want.many}</b>` : ''}${icon('tick')}</span>`).join('');
  $('#ticket').setAttribute('aria-label', sentence(who, order));
}
$('#ticket').onclick = () => { sound.pick(); say(sentence(game.who, game.order)); };

// ---- the party

function haveParty() {
  const { d, who, order, food } = game, others = FRIENDS.filter(({ name }) => name !== who).sort(() => Math.random() - 0.5).slice(0, 2);
  $('#guests').innerHTML = [friendOf.get(who), ...others].map(({ picture: src }) => `<img alt="" src="${src}">`).join('');
  $('#guests').className = 'singing';
  under('party');
  $('#act').hidden = false;
  $('#home-again').hidden = true;
  saved.keep(d);
  if (order) {
    game.won = saved.stars(who);
    saved.addStar(who);
  }
  party.start(d);
  if (!party.flames.length) return eat(`Here is your ${food.name}, ${who}!`);
  $('#act').innerHTML = `${icon('blow')}<span>Blow</span>`;
  ask(`Happy birthday, ${who}! Blow out the candles.`);
  later(() => party.sing(), 2600);
}
function eat(before = 'Hooray!') {
  clearTimeout(game.later);
  $('#guests').className = '';
  $('#act').innerHTML = `${icon('eat')}<span>Eat</span>`;
  sound.colourDone();
  ask(`${before} Now eat it all up!`);
}
$('#act').onclick = () => party.act();

function partyOver() {
  const { order, who, won } = game;
  game.began = performance.now();
  game.asking = false;
  clearTimeout(game.wait);
  $('#play').classList.add('won');
  $('#act').hidden = true;
  $('#home-again').hidden = false;
  $('#home-again span').textContent = order ? 'More orders' : 'Make more';
  for (const guest of $('#guests').children) again(guest, 'jump');
  if (order) $('#stars').innerHTML = starRow(saved.stars(who), saved.stars(who) > won ? won : undefined);
  say('Yum, yum! Thank you!');
  navigator.vibrate?.(60);
  sound.finished();
  stopConfetti = confetti($('#confetti'), COLOURS.map((c) => c.slice(1)));
}
$('#home-again').onclick = () => {
  // Still tapping to eat, unless it has gone on for a while.
  const now = performance.now(), since = now - game.began, gap = now - (game.tapped ?? game.began);
  game.tapped = now;
  if (since < 1200 || (gap < 600 && since < 4000)) return;
  sound.pick();
  goBack();
};

// ---- for grown-ups --------------------------------------------------------------

function grownUps() {
  drawMade();
  $('#help').showModal();
}
function drawMade() {
  const made = saved.made();
  $('#none').hidden = !!made.length;
  $('#made').replaceChildren(...made.map((d, i) => {
    const row = document.createElement('li'), name = `${foodOf.get(d.food).name} ${made.length - i}`;
    const save = document.createElement('button'), bin = document.createElement('button');
    save.className = bin.className = 'plain';
    save.textContent = 'Save image';
    save.setAttribute('aria-label', `Save ${name} as an image`);
    save.onclick = async () => {
      save.disabled = true;
      save.textContent = await saveImage(d, `${name}.png`).then(() => 'Save image', () => 'Could not save');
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
      saved.remove(d.id);
      if (latest?.d.id === d.id) latest = null;
      drawMade();
      drawGallery(location.hash === '#orders');
    };
    row.innerHTML = foodSvg(d, { lit: true });
    row.append(save, bin);
    return row;
  }));
}

export async function paintFile(d) {
  const side = 1200, canvas = document.createElement('canvas'), ctx = canvas.getContext('2d'), image = new Image();
  canvas.width = canvas.height = side;
  image.src = asImage(foodSvg(d, { lit: true }).replace('<svg ', `<svg width="${side}" height="${side}" `));
  await image.decode();
  ctx.fillStyle = '#fff3dc';
  ctx.fillRect(0, 0, side, side);
  ctx.drawImage(image, 0, 0, side, side);
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}
/** A phone or tablet offers its own ways to keep an image. Elsewhere it is downloaded. */
async function saveImage(d, name) {
  const file = new File([await paintFile(d)], name, { type: 'image/png' });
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
$('#sound').onclick = () => setSounds(!sound.isMuted(), talks);
// With every sound off there is no voice either, so turning the voice on turns the sound on too.
$('#voice').onclick = () => { const on = sound.isMuted() || !talks; setSounds(false, on); };
function setSounds(muted, voice) {
  talks = voice;
  sound.setMuted(muted);
  saved.setSetting('muted', muted);
  saved.setSetting('voice', voice);
  drawSound();
  if (muted || !voice) hush();
  sound.wake();
  sound.pick();
}
function drawSound() {
  const talking = talks && !sound.isMuted();
  $('#voice').innerHTML = icon(talking ? 'voice' : 'quiet');
  $('#voice').setAttribute('aria-label', talking ? 'Turn voice off' : 'Turn voice on');
  $('#sound').innerHTML = icon(sound.isMuted() ? 'mute' : 'sound');
  $('#sound').setAttribute('aria-label', sound.isMuted() ? 'Turn sound on' : 'Turn sound off');
}

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.addEventListener('click', (e) => { if (e.target === dialog || e.target.closest('[data-close]')) dialog.close(); });
}
$('#grownups').onclick = grownUps;
$('#kitchen img').src = asImage(foodSvg(SAMPLES.get('cupcake')));
$('#orders img').src = picture('candle');

$('.wordmark').replaceChildren(...[...'CakeMaker'].map((letter, i) => {
  const mark = document.createElement('span');
  mark.textContent = letter;
  mark.style.setProperty('--c', COLOURS[i % COLOURS.length]);
  mark.onclick = () => { sound.paint(); again(mark, 'hop'); };
  return mark;
}));

for (const type of ['pointerdown', 'pointerup', 'keydown']) addEventListener(type, () => sound.wake(), { capture: true });
addEventListener('pointerdown', () => { if (game?.asking) remind(); });
addEventListener('keydown', (e) => { // stirring and rolling without a finger
  if (!rub.job || !['Enter', ' '].includes(e.key) || e.target.closest('button, a')) return;
  e.preventDefault();
  const angle = Math.random() * 7;
  rub.more(700, [500 + Math.cos(angle) * 220, 480 + Math.sin(angle) * 80]);
});
quickTaps($('#play'), '.pick');
document.addEventListener('gesturestart', (e) => e.preventDefault()); // Safari's own pinch zoom
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('#help')) e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { hush(); party.hushSong(); clearTimeout(game?.wait); } else if (game?.asking) remind(); });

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
    // Wait for a quiet moment, then save every friend for playing offline.
    setTimeout(() => worker.active?.postMessage({ save: FRIENDS.map(({ picture: src }) => src) }), 4000);
  });
}
