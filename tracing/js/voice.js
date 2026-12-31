// Says letters and words. They were recorded ahead with a made-up voice called Emma: see "The voice" in README.md.
// voice/<game>.json lists the lines recorded for each game. Longer ones are joined from several recordings.
// Anything not recorded is said by the device's own voice, and only by one that lives on the device: others would
// send the words to a server.

import * as sound from '../../colour-tile/js/sound.js'; // all of it, as an older saved copy may not have ready()

const VOICE = new URL('../../voice/', import.meta.url);
const GAME = new URL('.', document.baseURI).pathname.split('/').at(-2);
let lines = null; // the lines recorded for this game, once they are known
const known = fetch(new URL(`${GAME}.json`, VOICE)).then((res) => (res.ok ? res.json() : [])).catch(() => [])
  .then((list) => { lines = new Set(list); });

let spoken = false; // whether anything has ever been heard
let turn = 0; // goes up each time something new is said or it is told to hush
let stop = null; // stops the recording being played

// ---- recordings ----------------------------------------------------------------

/** The file a line is in. voice/tools/make.py names them the same way. */
const fileOf = (line) => `emma/${line.toLowerCase().replaceAll('é', 'e').replaceAll("'", '').replaceAll('.', '_s').replaceAll(',', '_c').replaceAll('!', '_x').replaceAll('?', '_q').replaceAll(' ', '-')}.mp3`;

/** The fewest recordings that make up a text, or null if part of it was never recorded. */
export function piecesOf(text, has) {
  const words = text.trim().split(/ +/), best = [[]];
  for (let end = 1; end <= words.length; end++) {
    for (let from = 0; from < end; from++) {
      const line = words.slice(from, end).join(' ');
      if (best[from] && has.has(line) && !(best[end]?.length <= best[from].length + 1)) best[end] = [...best[from], line];
    }
  }
  return best[words.length] ?? null;
}

const kept = new Map(); // recordings ready to play, newest last
function recording(ctx, line) {
  const had = kept.get(line);
  if (had) return had;
  const clip = fetch(new URL(fileOf(line), VOICE)).then((res) => { if (!res.ok) throw new Error(line); return res.arrayBuffer(); })
    .then((data) => new Promise((yes, no) => { ctx.decodeAudioData(data, yes, no)?.catch?.(no); })) // older Safari has no promise
    .then(withoutQuiet);
  kept.set(line, clip);
  clip.catch(() => kept.delete(line));
  if (kept.size > 80) kept.delete(kept.keys().next().value);
  return clip;
}
/** Sound files have a little quiet at each end, which would leave gaps in the middle of a joined line. */
function withoutQuiet(buffer) {
  const heard = (value) => Math.abs(value) > 0.004, data = buffer.getChannelData(0);
  let from = 0, to = data.length - 1;
  while (from < to && !heard(data[from])) from++;
  while (to > from && !heard(data[to])) to--;
  return { buffer, from: from / buffer.sampleRate, length: (to - from + 1) / buffer.sampleRate };
}

const PAUSES = { '.': 0.3, '!': 0.3, '?': 0.3, ',': 0.14 };
function play(ctx, pieces, clips) {
  return new Promise((done) => {
    const out = ctx.createGain();
    out.connect(ctx.destination);
    let at = ctx.currentTime + 0.02;
    const sources = clips.map(({ buffer, from, length }, i) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(out);
      source.start(at, from, length);
      at += length + (PAUSES[pieces[i].at(-1)] ?? 0.02);
      return source;
    });
    sources.at(-1).onended = done;
    setTimeout(done, (at - ctx.currentTime) * 1000 + 300); // in case the sound is stopped by something else
    stop = () => {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.008); // fading for a moment avoids a click
      for (const source of sources) source.stop(ctx.currentTime + 0.05);
      done();
    };
  });
}

// Save them for playing offline, once the pictures have had their turn. Keep asking until they all are: sw.js says why.
const helper = globalThis.navigator?.serviceWorker;
helper?.ready.then(async (worker) => {
  await known;
  const save = [...lines].map((line) => new URL(fileOf(line), VOICE).href);
  if (!save.length) return;
  let asked = 0;
  const ask = () => {
    if (++asked > 40) return clearInterval(asking);
    if (navigator.onLine) worker.active?.postMessage({ save, quiet: true });
  };
  const asking = setInterval(ask, 15000);
  setTimeout(ask, 8000);
  helper.addEventListener('message', ({ data }) => { if (data === 'voice-saved') clearInterval(asking); });
});

// ---- the device's own voice ----------------------------------------------------

const speech = window.speechSynthesis;
let current = null; // kept here because some browsers stop talking if it is thrown away

// Devices do not say whether a voice is a woman's, so go by the names Windows and Apple use.
const WOMAN = /\b(female|sonia|libby|hazel|susan|serena|kate|stephanie|martha|fiona|karen|matilda|catherine|moira|tessa|samantha|ava|allison|zoe|nicky|joelle|zira|jenny|aria|michelle|linda|heera|veena|isha)\b/i;
const MAN = /\b(male|george|ryan|thomas|daniel|arthur|oliver|malcolm|jamie|gordon|lee|james|alex|aaron|evan|nathan|tom|david|mark|guy|richard|ravi|rishi)\b/i;
// Apple's joke voices, and some very robotic ones that come in British English too.
const SILLY = /\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;

/** How nice a voice is likely to be: a woman's first, then British, then any accent that says "zed", then better quality. */
function niceness({ name, lang }) {
  if (SILLY.test(name)) return -100;
  return (WOMAN.test(name) ? 8 : MAN.test(name) ? -8 : 0)
    + (/GB/i.test(lang) ? 4 : /US|CA/i.test(lang) ? 0 : 2)
    + (/premium|enhanced|natural/i.test(name) ? 1 : 0);
}

function findVoice() {
  const all = speech.getVoices();
  const english = all.filter((v) => v.localService && /^en\b|^en_/i.test(v.lang));
  const voice = english.reduce((best, v) => (best && niceness(best) >= niceness(v) ? best : v), undefined);
  return { none: all.length > 0 && !english.length, voice };
}
speech?.getVoices(); // some browsers only start looking for voices when first asked

function sayWithDevice(text) {
  if (!speech) return Promise.resolve();
  const { none, voice } = findVoice();
  if (none) return Promise.resolve();
  return new Promise((done) => {
    const words = current = new SpeechSynthesisUtterance(text);
    words.lang = voice?.lang ?? 'en-GB';
    if (voice) words.voice = voice;
    words.rate = 0.92;
    words.onstart = () => { spoken = true; };
    words.onend = words.onerror = done;
    setTimeout(done, 4000); // some browsers never say they have finished
    speech.speak(words);
  });
}

// ---- for the games -------------------------------------------------------------

export function hush() {
  turn++;
  stop?.();
  stop = current = null;
  speech?.cancel();
}

/** Whether to expect a voice: not when the sound is off, or there are no recordings and no voice on the device. */
export const canSpeak = () => !sound.isMuted() && (lines?.size !== 0 || (!!speech && !findVoice().none));
/** Some devices only show that they have no voice by staying quiet. */
export const hasSpoken = () => spoken;

/** Say something. Resolves when it has been said, or straight away if it cannot be. */
export async function say(text) {
  if (sound.isMuted()) return;
  hush();
  const mine = turn;
  await known;
  const pieces = piecesOf(text, lines);
  if (pieces && sound.ready) {
    try {
      const ctx = await sound.ready();
      if (!ctx) return; // nothing has been touched yet, so no sound is allowed
      const clips = await Promise.all(pieces.map((line) => recording(ctx, line)));
      if (mine !== turn) return;
      spoken = true;
      await play(ctx, pieces, clips);
      return;
    } catch { /* not saved yet and no internet: use the device's voice */ }
  }
  if (mine === turn) await sayWithDevice(text);
}
