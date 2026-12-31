// Says letters and words with the device's own voice, so there are no recordings to load.
// Only voices that live on the device are used: others would send the words to a server.

import { isMuted } from '../../colour-tile/js/sound.js';

const speech = window.speechSynthesis;
let spoken = false; // whether anything has ever been heard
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

export function hush() {
  current = null;
  speech?.cancel();
}

/** Whether to expect a voice: not when the sound is off or no voice lives on the device. */
export const canSpeak = () => !!speech && !isMuted() && !findVoice().none;
/** Some devices only show that they have no voice by staying quiet. */
export const hasSpoken = () => spoken;

/** Say something. Resolves when it has been said, or straight away if it cannot be. */
export function say(text) {
  if (!speech || isMuted()) return Promise.resolve();
  const { none, voice } = findVoice();
  if (none) return Promise.resolve();
  hush();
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
