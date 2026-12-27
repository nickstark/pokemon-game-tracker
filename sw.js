// Offline support.
// The page is network-first, so an online visit always gets the latest version and nobody is stuck on
// an old one. Sprites are cache-first, because they never change.
const PREFIX = 'pokedex-tracker-'; // other projects on the same github.io origin share cache storage
const PAGE_CACHE = PREFIX + 'page-v1';
const SPRITE_CACHE = PREFIX + 'sprites-v1'; // index.html uses this name too
const SPRITE_HOST = 'img.pokemondb.net';
const PAGE_URL = self.registration.scope;
const NETWORK_TIMEOUT_MS = 4000; // on a slow connection, show the saved page after this long

self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(caches.open(PAGE_CACHE).then(function(cache) {
    return cache.add(new Request(PAGE_URL, { cache: 'no-cache' }));
  }));
});

self.addEventListener('activate', function(event) {
  event.waitUntil(caches.keys().then(function(names) {
    return Promise.all(names.filter(function(name) {
      return name.startsWith(PREFIX) && name !== PAGE_CACHE && name !== SPRITE_CACHE;
    }).map(function(name) { return caches.delete(name); }));
  }).then(function() { return self.clients.claim(); }));
});

self.addEventListener('fetch', function(event) {
  const url = new URL(event.request.url);
  const pageUrl = url.origin + url.pathname;
  if (event.request.mode === 'navigate' && (pageUrl === PAGE_URL || pageUrl === PAGE_URL + 'index.html')) {
    event.respondWith(getPage(event));
  } else if (event.request.method === 'GET' && url.hostname === SPRITE_HOST) {
    event.respondWith(getSprite(event));
  }
});

async function getPage(event) {
  const network = fetch(event.request, { cache: 'no-cache' }).then(async function(response) {
    if (response.ok && !response.redirected) await save(PAGE_CACHE, PAGE_URL, response.clone());
    return response;
  });
  // Keep running after a timeout, so the next visit gets the version that was slow to arrive.
  event.waitUntil(network.catch(function() {}));

  const saved = await caches.match(PAGE_URL, { cacheName: PAGE_CACHE });
  if (!saved) return network;
  const timeout = new Promise(function(resolve) { setTimeout(resolve, NETWORK_TIMEOUT_MS); });
  const response = await Promise.race([network, timeout]).catch(function() {});
  return response && response.status < 500 ? response : saved;
}

async function getSprite(event) {
  const saved = await caches.match(event.request.url, { cacheName: SPRITE_CACHE });
  if (saved) return saved;
  const response = await fetch(event.request);
  // Sprites are cross-origin, so their status can't be read ("opaque"). If one turns out to be broken,
  // the page removes it from the cache. So finish saving first, or that removal could come too early.
  if (response.ok || response.type === 'opaque') {
    await save(SPRITE_CACHE, event.request.url, response.clone());
  }
  return response;
}

// Failing to save (for example, storage is full) must not break the request itself.
async function save(cacheName, url, response) {
  try {
    const cache = await caches.open(cacheName);
    await cache.put(url, response);
  } catch (e) { /* carry on without a saved copy */ }
}
