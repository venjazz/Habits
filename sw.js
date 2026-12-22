// Offline support for the Habits app. It only caches the app page, never your habit data.
const CACHE = 'habits-app-v1';
const PAGE = './index.html';

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(c => c.add(new Request(PAGE, { cache: 'reload' })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// Online: fetch the newest version and keep a copy. Offline or slow: use the copy.
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const root = new URL('./', self.location).pathname;
  if (event.request.method !== 'GET' || url.origin !== self.location.origin ||
      (url.pathname !== root && url.pathname !== root + 'index.html')) return;

  const fresh = fetch(PAGE, { cache: 'no-cache' }).then(async res => {
    if (!res.ok) throw new Error('bad response');
    const cache = await caches.open(CACHE);
    await cache.put(PAGE, res.clone());
    return res;
  });
  event.waitUntil(fresh.catch(() => {}));

  const saved = () => caches.match(PAGE, { cacheName: CACHE });
  const slow = new Promise(resolve => setTimeout(resolve, 3000))
    .then(saved).then(res => res || fresh);

  event.respondWith(Promise.race([fresh, slow]).catch(async () => (await saved()) || Response.error()));
});
