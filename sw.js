// Lets the games page open with no internet. Each game has its own sw.js for its own files.

const CACHE = 'games-home';
const FILES = ['./', 'games.json', 'manifest.webmanifest', 'icons/icon-192.png', 'colour-tile/fonts/grandstander.woff2'];
const scope = self.registration.scope;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const games = await (await fetch('games.json', { cache: 'no-cache' })).json();
    const all = [...FILES, ...games.map((g) => `${g.folder}/cover.webp`)];
    await (await caches.open(CACHE)).addAll(all.map((file) => new Request(file, { cache: 'no-cache' })));
  })());
});

self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (e) => {
  const url = e.request.url.split(/[?#]/)[0];
  const ours = FILES.some((file) => new URL(file, scope).href === url)
    || (url.startsWith(scope) && /^[^/]+\/cover\.webp$/.test(url.slice(scope.length)));
  if (e.request.method === 'GET' && ours) e.respondWith(newestFirst(e.request));
});

async function newestFirst(request) {
  const cache = await caches.open(CACHE);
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
