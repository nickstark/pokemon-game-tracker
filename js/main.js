// ---------- Offline support ----------
// sw.js keeps a copy of the page and of the sprites you have seen. It needs http(s), not file://.
if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  navigator.serviceWorker.register('sw.js').catch(function() { /* the app works without it */ });
}
// Gets the latest version without relying on sw.js, in case it is stuck on an old one. Everything is
// downloaded first, so nothing changes if that fails. Saved progress and sprites are not touched.
async function refreshApp() {
  const controller = new AbortController();
  const timer = setTimeout(function() { controller.abort(); }, 20000);
  const download = async function(url) { // 'reload' skips the browser's cache and replaces what is in it
    const response = await fetch(url, { cache: 'reload', signal: controller.signal });
    if (!response.ok) throw new Error('Not available: ' + url);
    return response.text();
  };
  try {
    const page = new DOMParser().parseFromString(await download(location.href.split('#')[0]), 'text/html');
    const files = Array.from(page.querySelectorAll('link[href], script[src]')).map(function(el) {
      return new URL(el.getAttribute('href') || el.getAttribute('src'), location.href);
    }).filter(function(url) { return url.origin === location.origin; });
    await Promise.all(files.map(function(url) { return download(url.href); }));
  } finally {
    clearTimeout(timer);
  }
  if ('serviceWorker' in navigator) { // it is set up again when the page loads
    const registration = await navigator.serviceWorker.getRegistration();
    if (registration) await registration.unregister();
  }
  location.reload();
}

document.getElementById('refreshBtn').addEventListener('click', function() {
  const btn = this;
  if (location.protocol.indexOf('http') !== 0) { location.reload(); return; }
  btn.disabled = true;
  btn.textContent = 'Refreshing\u2026';
  refreshApp().catch(function() {
    btn.disabled = false;
    btn.textContent = 'Refresh app';
    alert('Could not get the latest version. Check your connection and try again. Nothing was changed.');
  });
});

// A sprite that fails to load may have been saved broken: drop it so the next visit fetches it again.
document.addEventListener('error', function(e) {
  if (e.target.tagName !== 'IMG' || !('caches' in window) || !navigator.onLine) return;
  caches.open('pokedex-tracker-sprites-v1')
    .then(function(cache) { return cache.delete(e.target.src); })
    .catch(function() {});
}, true);

render();
