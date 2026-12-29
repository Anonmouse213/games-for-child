// Lets the games page open with no internet. Each game has its own sw.js for its own files.

const CACHE = 'games-home';
const FILES = ['./', 'games.json', 'manifest.webmanifest', 'icons/icon-192.png', 'colour-tile/fonts/grandstander.woff2'];
const scope = self.registration.scope;

self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil((async () => {
    const games = await (await fetch('games.json')).json();
    await (await caches.open(CACHE)).addAll([...FILES, ...games.map((g) => `${g.folder}/cover.webp`)]);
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
  const fresh = fetch(request).then((res) => {
    if (res.ok) cache.put(request, res.clone());
    return res;
  });
  if (!saved) return fresh;
  // On a weak signal, do not keep the child waiting.
  const slow = new Promise((done) => setTimeout(done, 3000, saved));
  return Promise.race([fresh.catch(() => saved), slow]);
}
