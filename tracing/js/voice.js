// Says letters and words with the device's own voice, so there are no recordings to load.
// Only voices that live on the device are used: others would send the words to a server.

import { isMuted } from '../../colour-tile/js/sound.js';

const speech = window.speechSynthesis;
let spoken = false; // whether anything has ever been heard
let current = null; // kept here because some browsers stop talking if it is thrown away

function findVoice() {
  const all = speech.getVoices();
  const english = all.filter((v) => v.localService && /^en\b/i.test(v.lang));
  return { none: all.length > 0 && !english.length, voice: english.find((v) => /^en[-_]GB/i.test(v.lang)) ?? english[0] };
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
    words.rate = 0.85;
    words.onstart = () => { spoken = true; };
    words.onend = words.onerror = done;
    setTimeout(done, 4000); // some browsers never say they have finished
    speech.speak(words);
  });
}
