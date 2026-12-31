// Lets the game open and play with no internet.
// The game itself: newest version when online, saved copy when not.
// Pictures, font and recordings of the voice: saved copy first.

const GAME = 'cakes-game';
// Shared with Colour Tile so each picture is saved once. Keep the same as in colour-tile/sw.js.
const PICTURES = 'colour-tile-pictures-1';
const FILES = ['./', 'index.html', 'style.css', 'js/app.js', 'js/board.js', 'js/draw.js', 'js/foods.js', 'js/kitchen.js',
  'js/orders.js', 'js/party.js', 'js/samples.js', 'js/saved.js', 'js/toppings.js', 'js/tray.js',
  '../colour-tile/style.css', '../colour-tile/fonts/grandstander.woff2',
  '../colour-tile/js/confetti.js', '../colour-tile/js/sound.js', '../colour-tile/js/taps.js',
  '../tracing/js/voice.js', '../voice/cakes.json', '../icons/icon-192.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(GAME).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))));
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

const isPicture = (url) => /\/(img|thumb|fonts|icons|emma)\//.test(url.pathname);

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(isPicture(url) ? savedFirst(e.request) : newestFirst(e.request));
});

async function savedFirst(request) {
  const found = await caches.match(request);
  if (found) return found;
  const res = await fetch(request);
  if (res.ok) (await caches.open(PICTURES)).put(request, res.clone());
  return res;
}

async function newestFirst(request) {
  const cache = await caches.open(GAME);
  // One copy per page, whatever follows the ? in a shared link, so an old copy is never picked.
  const page = request.url.split(/[?#]/)[0];
  const saved = await cache.match(page);
  // no-cache: ask the server every time, or the browser may use its own old copy for hours. An open tab keeps copies
  // too, without asking here, so what it is given says the same.
  const fresh = fetch(request, { cache: 'no-cache' }).then((res) => {
    if (!res.ok) return res;
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', 'no-cache');
    const latest = new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    cache.put(page, latest.clone());
    return latest;
  });
  if (!saved) return fresh;
  // On a weak signal, do not keep the child waiting.
  const slow = new Promise((done) => setTimeout(done, 3000, saved));
  return Promise.race([fresh.catch(() => saved), slow]);
}

// The browser can shut this script down before everything is saved, so the voice is asked for again until it is.
let savingVoice = false;
self.addEventListener('message', (e) => {
  if (!e.data?.save || (e.data.quiet && savingVoice)) return;
  if (e.data.quiet) savingVoice = true;
  e.waitUntil((async () => {
    const cache = await caches.open(PICTURES);
    const have = new Set((await cache.keys()).map((r) => r.url));
    const want = e.data.save.map((path) => new URL(path, self.registration.scope).href);
    const missing = want.filter((url) => !have.has(url));
    let failed = 0;
    const worker = async () => {
      while (missing.length) await cache.add(missing.shift()).catch(() => { failed++; });
    };
    await Promise.all([worker(), worker(), worker()]);
    if (!failed) e.source?.postMessage(e.data.quiet ? 'voice-saved' : 'all-saved');
  })().finally(() => { if (e.data.quiet) savingVoice = false; }));
});
