/**
 * Keeps a copy of the whole site on the device, so that it opens and the computer can be played
 * without internet. The build fills in VERSION and FILES, see offline-copy.ts.
 *
 * A new version waits until the old one is closed everywhere, so files never change under a game
 * in progress. The page itself is fetched fresh whenever there is a connection.
 */
const VERSION = '__VERSION__';
const FILES = ['__FILES__'];
const PREFIX = 'mahbouseh-site-';
const CACHE = PREFIX + VERSION;
/** On a very slow connection, use the saved page after this long. */
const PATIENCE = 4000;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((file) => new Request(file, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name.startsWith(PREFIX) && name !== CACHE).map((name) => caches.delete(name))))
      // The very first visit becomes usable offline without opening the site again.
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  event.respondWith(request.mode === 'navigate' ? page(request) : file(request));
});

async function page(request) {
  const saved = await caches.open(CACHE).then((cache) => cache.match('./'));
  if (!saved) return fetch(request);
  const late = new Promise((resolve) => setTimeout(() => resolve(saved), PATIENCE));
  const fresh = fetch(request).then((response) => (response.ok ? response : saved), () => saved);
  return Promise.race([fresh, late]);
}

async function file(request) {
  const cache = await caches.open(CACHE);
  return (await cache.match(request)) ?? fetch(request);
}
