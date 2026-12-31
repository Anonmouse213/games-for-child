// Lets the game open and play with no internet.
// The game itself: newest version when online, saved copy when not.
// Pictures and font: saved copy first. If a picture is redrawn under the same name,
// raise PICTURES, here and in every other game's sw.js, so devices fetch it again.

const GAME = 'colour-tile-game';
const PICTURES = 'colour-tile-pictures-1';
const FILES = ['./', 'index.html', 'style.css', 'pictures.json', 'fonts/grandstander.woff2',
  'js/app.js', 'js/board.js', 'js/confetti.js', 'js/saved.js', 'js/sound.js', 'js/taps.js', 'icons/icon-192.png'];

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(GAME).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'no-cache' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('colour-tile-') && name !== GAME && name !== PICTURES) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

const isPicture = (url) => /\/(img|thumb|fonts|icons)\//.test(url.pathname);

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
  const saved = await cache.match(request, { ignoreSearch: true });
  // no-cache: ask the server every time, or the browser may use its own old copy for hours. An open tab keeps copies
  // too, without asking here, so what it is given says the same.
  const fresh = fetch(request, { cache: 'no-cache' }).then((res) => {
    if (!res.ok) return res;
    const headers = new Headers(res.headers);
    headers.set('Cache-Control', 'no-cache');
    const latest = new Response(res.body, { status: res.status, statusText: res.statusText, headers });
    cache.put(request, latest.clone());
    return latest;
  });
  if (!saved) return fresh;
  // On a weak signal, do not keep the child waiting.
  const slow = new Promise((done) => setTimeout(done, 3000, saved));
  return Promise.race([fresh.catch(() => saved), slow]);
}

self.addEventListener('message', (e) => {
  if (!e.data?.save) return;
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
    if (!failed) e.source?.postMessage('all-saved');
  })());
});
