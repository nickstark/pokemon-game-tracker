// Offline support.
// The page is network-first, so an online visit always gets the latest version and nobody is stuck on
// an old one. Sprites are cache-first, because they never change.
// The page and the scripts, styles and icons it links to are fetched, saved and served together as one
// "set", so files from different versions never mix.
const PREFIX = 'pokedex-tracker-'; // other projects on the same github.io origin share cache storage
const PAGE_CACHE = PREFIX + 'page-v2';
const SPRITE_CACHE = PREFIX + 'sprites-v1'; // index.html uses this name too
const SPRITE_HOST = 'img.pokemondb.net';
const PAGE_URL = self.registration.scope;
const SET_PARAM = 'app-set'; // saved files are stored under their address plus the id of their set
const NETWORK_TIMEOUT_MS = 4000; // on a slow connection, show the saved page after this long

// The set the open page was served from. null: load its files from the network. undefined: not known,
// because this worker has just started.
let servingSet;

self.addEventListener('install', function(event) {
  self.skipWaiting();
  event.waitUntil(Promise.all([fetch(PAGE_URL, { cache: 'no-cache' }), newestSet()]).then(async function(results) {
    if (!results[0].ok) throw new Error('Page not available');
    await saveSet(await fetchFiles(results[0]), nextSetId(results[1]));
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
  } else if (event.request.method === 'GET' && event.request.mode !== 'navigate' &&
      event.request.cache !== 'reload' && url.href.startsWith(PAGE_URL)) { // "Refresh app" uses 'reload'
    event.respondWith(getFile(event.request));
  }
});

async function getPage(event) {
  const saved = await newestSet().catch(function() { return null; });
  servingSet = saved || undefined; // also protects this set from being cleaned up while it may be needed
  const network = loadFromNetwork(event.request, nextSetId(saved));
  // Keep running after a timeout, so the next visit gets the version that was slow to arrive.
  event.waitUntil(network.catch(function() {}));

  if (!saved) {
    const loaded = await network;
    servingSet = loaded.set;
    return loaded.response;
  }
  const timeout = new Promise(function(resolve) { setTimeout(resolve, NETWORK_TIMEOUT_MS); });
  const loaded = await Promise.race([network, timeout]).catch(function() {});
  if (!loaded || loaded.incomplete || loaded.response.status >= 500) {
    return (await matchSaved(PAGE_URL, saved)) || (await network).response;
  }
  servingSet = loaded.set;
  return loaded.response;
}

// Gets the page and its files, and saves them if they all arrived.
async function loadFromNetwork(request, id) {
  const response = await fetch(request, { cache: 'no-cache' });
  if (!response.ok || response.redirected) return { response: response };
  const page = response.clone();
  let files;
  try {
    files = await fetchFiles(response);
  } catch (e) {
    return { response: page, incomplete: true };
  }
  try {
    await saveSet(files, id);
  } catch (e) { // storage is full: show it without saving it
    return { response: page, set: null };
  }
  return { response: page, set: id };
}

async function getFile(request) {
  const id = servingSet === undefined ? await newestSet().catch(function() { return null; }) : servingSet;
  const saved = id && await matchSaved(request.url, id);
  return saved || fetch(request);
}

async function getSprite(event) {
  const saved = await caches.match(event.request.url, { cacheName: SPRITE_CACHE });
  if (saved) return saved;
  const response = await fetch(event.request);
  // Sprites are cross-origin, so their status can't be read ("opaque"). If one turns out to be broken,
  // the page removes it from the cache. So finish saving first, or that removal could come too early.
  if (response.ok || response.type === 'opaque') {
    await saveSprite(event.request.url, response.clone());
  }
  return response;
}

// The page and every file of ours that it links to, completely downloaded. Fails if any is missing.
async function fetchFiles(pageResponse) {
  const page = await readFile(PAGE_URL, pageResponse);
  const html = await page.body.text();
  const urls = new Set();
  for (const match of html.matchAll(/<(?:link|script)\b[^>]*?\s(?:href|src)="([^"]+)"/g)) {
    const url = new URL(match[1], PAGE_URL).href;
    if (url.startsWith(PAGE_URL) && url !== PAGE_URL) urls.add(url);
  }
  const files = await Promise.all(Array.from(urls).map(async function(url) {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) throw new Error('Not available: ' + url);
    return readFile(url, response);
  }));
  return files.concat(page); // the page goes last, see saveSet
}

async function readFile(url, response) {
  return { url: url, type: response.headers.get('Content-Type') || '', body: await response.blob() };
}

// Some browsers count every opaque sprite as several MB, so sprites can use up the storage allowance.
// The app matters more: if it doesn't fit, clear the sprites and try again.
async function saveSet(files, id) {
  const cache = await caches.open(PAGE_CACHE);
  try {
    await putFiles(cache, files, id);
  } catch (e) {
    // Entry by entry: deleting a whole cache frees nothing while it is still open somewhere.
    const sprites = await caches.open(SPRITE_CACHE);
    await Promise.all((await sprites.keys()).map(function(key) { return sprites.delete(key); }));
    await putFiles(cache, files, id);
  }
  // Older sets can go, except the one that an open page may still be loading from.
  await Promise.all((await cache.keys()).map(function(key) {
    const old = setIdOf(key);
    if (old < id && old !== servingSet) return cache.delete(key);
  }));
}

// The page is saved after its files, so a set that has its page is complete.
async function putFiles(cache, files, id) {
  for (const file of files) {
    await cache.put(savedUrl(file.url, id), new Response(file.body, { headers: { 'Content-Type': file.type } }));
  }
}

function savedUrl(url, id) {
  const saved = new URL(url);
  saved.searchParams.set(SET_PARAM, id);
  return saved.href;
}

function setIdOf(request) {
  return Number(new URL(request.url).searchParams.get(SET_PARAM));
}

async function matchSaved(url, id) {
  return caches.match(savedUrl(url, id), { cacheName: PAGE_CACHE });
}

// The id of the newest complete set, or null.
async function newestSet() {
  const cache = await caches.open(PAGE_CACHE);
  const ids = (await cache.keys()).filter(function(key) {
    return key.url === savedUrl(PAGE_URL, setIdOf(key));
  }).map(setIdOf);
  return ids.length ? Math.max.apply(null, ids) : null;
}

// Ids are times, but always go up, even if the device's clock is set back.
function nextSetId(newest) {
  return Math.max(Date.now(), (newest || 0) + 1);
}

async function saveSprite(url, response) {
  try {
    const cache = await caches.open(SPRITE_CACHE);
    await cache.put(url, response);
  } catch (e) { /* storage is full: show it without saving it */ }
}
