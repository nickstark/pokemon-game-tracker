// Runs the real service worker against its own small server, which can change version, stall or stop.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

let server, site;
// A script next to the page, which says which version it is.
const sendFile = (res, version) => {
  res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'max-age=600' });
  res.end(`window.extra = '${version}';`);
};
test.beforeEach(async ({ context, page }) => {
  site = { title: 'v1', mode: 'ok', spritePath: 'sprite', spriteStatus: 200, swFirst: '', swExtra: '', file: null };
  server = http.createServer((req, res) => {
    if (req.url.startsWith('/sprite')) {
      const ok = site.spriteStatus === 200;
      res.writeHead(site.spriteStatus, { 'Content-Type': ok ? 'image/gif' : 'text/html', 'Cache-Control': 'no-store' });
      return res.end(ok ? PIXEL : 'missing');
    }
    if (site.mode === 'stall') return;
    if (site.mode === 'error') { res.writeHead(503); return res.end('down'); }
    if (req.url === '/app/sw.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      return res.end(site.swFirst + sw.replace("'img.pokemondb.net'", "'127.0.0.1'") + site.swExtra);
    }
    if (req.url === '/app/extra.js' && site.file) {
      if (site.file === 'missing') { res.writeHead(404); return res.end(); }
      if (site.file === 'stall') { site.release = () => sendFile(res, 'v2'); return; }
      return sendFile(res, site.file);
    }
    const file = path.join(root, req.url === '/app/' ? 'index.html' : req.url.replace('/app/', ''));
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    // Ten minutes of browser caching, like GitHub Pages.
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)], 'Cache-Control': 'max-age=600' });
    if (path.extname(file) === '.png') return res.end(fs.readFileSync(file));
    res.end(fs.readFileSync(file, 'utf8')
      .replace('<title>Pokedex Tracker', '<title>' + site.title)
      .replace('</head>', site.file ? '<script src="extra.js"></script></head>' : '</head>')
      // Another host than the page's, so sprites are cross-origin as in real use.
      .replaceAll('https://img.pokemondb.net/', `http://127.0.0.1:${server.address().port}/${site.spritePath}/`));
  });
  await new Promise(resolve => server.listen(0, resolve));
  site.url = `http://localhost:${server.address().port}/app/`;
  await page.goto(site.url);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
});
test.afterEach(async () => {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
});

const goOffline = async () => {
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
};
const firstSprite = page => page.locator('.card img').first();
const spriteLoaded = page => expect.poll(() => firstSprite(page).evaluate(i => i.complete && i.naturalWidth)).toBe(1);
const savedSprites = page => page.evaluate(async () =>
  (await (await caches.open('pokedex-tracker-sprites-v1')).keys()).map(r => r.url));

test('opens offline with progress and the sprites already seen', async ({ page }) => {
  await page.reload();
  await spriteLoaded(page);
  await expect.poll(async () => (await savedSprites(page)).length).toBeGreaterThan(0);
  await page.locator('.card').first().click();
  await page.click('#detailToggleBtn');

  await goOffline();
  // Every file has to come from the service worker: the browser's own cache could hide a missing one.
  const loaded = [];
  page.on('response', r => { if (r.url().startsWith(site.url)) loaded.push([r.url(), r.fromServiceWorker()]); });
  await page.reload();
  await expect(page).toHaveTitle('v1');
  expect(loaded.length).toBeGreaterThan(10);
  expect(loaded.filter(([, fromWorker]) => !fromWorker)).toEqual([]);
  await expect(page.locator('.card').first()).toHaveClass(/caught/);
  await spriteLoaded(page);
});

test('a new version shows on the next visit, despite browser caching', async ({ page }) => {
  site.title = 'v2';
  await page.goto('about:blank');
  await page.goto(site.url);
  await expect(page).toHaveTitle('v2');
  await goOffline();
  await page.reload();
  await expect(page).toHaveTitle('v2');
});

test('a server error or stalled connection falls back to the saved page', async ({ page }) => {
  site.mode = 'error';
  await page.reload();
  await expect(page).toHaveTitle('v1');
  site.mode = 'stall';
  await page.reload();
  await expect(page).toHaveTitle('v1');
});

test('when storage is full, sprites make way for a new version of the page', async ({ page, context }) => {
  await page.reload();
  await expect.poll(async () => (await savedSprites(page)).length).toBeGreaterThan(5);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Storage.overrideQuotaForOrigin', { origin: new URL(site.url).origin, quotaSize: 20e6 });

  site.title = 'v2';
  await page.reload();
  await expect(page).toHaveTitle('v2');
  await goOffline();
  await page.reload();
  await expect(page).toHaveTitle('v2');
});

test('a broken sprite is not kept', async ({ page }) => {
  // New addresses, so sprites from the first visit can't be mistaken for these.
  site.spritePath = 'sprite-broken';
  site.spriteStatus = 404;
  await page.reload();
  await expect.poll(() => firstSprite(page).evaluate(i => i.style.visibility)).toBe('hidden');
  await expect.poll(async () => (await savedSprites(page)).filter(u => u.includes('broken'))).toEqual([]);

  site.spriteStatus = 200;
  await page.reload();
  await spriteLoaded(page);
});

test('an updated service worker clears its old caches and nobody else\'s', async ({ page }) => {
  await page.evaluate(async () => {
    await caches.open('another-project');
    await caches.open('pokedex-tracker-page-v0');
  });
  site.swExtra = '\n// changed';
  // Ask again until it lands: a check can merge with one that started before the change.
  await expect.poll(() => page.evaluate(async () => {
    await (await navigator.serviceWorker.getRegistration()).update();
    return caches.keys();
  })).not.toContain('pokedex-tracker-page-v0');
  expect(await page.evaluate(() => caches.keys())).toContain('another-project');
});

test.describe('with a separate script file', () => {
  const versions = page => page.evaluate(() => [document.title, window.extra]);
  test.beforeEach(async ({ page }) => {
    site.file = 'v1';
    await page.reload();
    expect(await versions(page)).toEqual(['v1', 'v1']);
  });

  test('opens offline', async ({ page }) => {
    await goOffline();
    await page.reload();
    expect(await versions(page)).toEqual(['v1', 'v1']);
  });

  test('a change to only that file shows on the next visit, despite browser caching', async ({ page }) => {
    site.file = 'v2';
    await page.goto('about:blank');
    await page.goto(site.url);
    expect(await versions(page)).toEqual(['v1', 'v2']);
    await goOffline();
    await page.reload();
    expect(await versions(page)).toEqual(['v1', 'v2']);
  });

  test('a new page whose file is missing is not used', async ({ page }) => {
    site.title = 'v2';
    site.file = 'missing';
    await page.reload();
    expect(await versions(page)).toEqual(['v1', 'v1']);
    await goOffline();
    await page.reload();
    expect(await versions(page)).toEqual(['v1', 'v1']);
  });

  test('a slow file keeps the old version whole, and the new one shows next time', async ({ page }) => {
    site.title = 'v2';
    site.file = 'stall';
    await page.reload();
    expect(await versions(page)).toEqual(['v1', 'v1']);
    site.release();
    const savedPages = () => page.evaluate(async () => {
      const cache = await caches.open('pokedex-tracker-page-v2');
      const pages = (await cache.keys()).filter(r => new URL(r.url).pathname === '/app/');
      return Promise.all(pages.map(async r => (await (await cache.match(r)).text()).match(/<title>(v\d)/)[1]));
    });
    await expect.poll(savedPages).toContain('v2');
    await goOffline();
    await page.reload();
    expect(await versions(page)).toEqual(['v2', 'v2']);
  });
});

test.describe('Refresh app', () => {
  test('gets out of a service worker stuck on an old version, and keeps progress', async ({ page }) => {
    await page.locator('.card').first().click();
    await page.click('#detailToggleBtn');
    await page.click('#detailModalClose');
    // A worker that only ever answers with the saved page.
    site.swFirst = `self.addEventListener('fetch', e => {
      if (e.request.mode !== 'navigate') return;
      e.stopImmediatePropagation();
      e.respondWith(newestSet().then(id => matchSaved(PAGE_URL, id)));
    });\n`;
    await page.evaluate(async () => {
      const changed = new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r));
      await (await navigator.serviceWorker.getRegistration()).update();
      await changed;
    });
    site.title = 'v2';
    await page.reload();
    await expect(page).toHaveTitle('v1');

    site.swFirst = '';
    await page.click('#refreshBtn');
    await expect(page).toHaveTitle('v2');
    await expect(page.locator('.card').first()).toHaveClass(/caught/);

    // Offline support comes back by itself.
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await goOffline();
    await page.reload();
    await expect(page).toHaveTitle('v2');
  });

  test('offline, it says so and the app keeps working', async ({ page }) => {
    await goOffline();
    const message = new Promise(resolve => page.once('dialog', async d => { resolve(d.message()); await d.accept(); }));
    await page.click('#refreshBtn');
    expect(await message).toContain('Could not get the latest version');
    await expect(page.locator('#refreshBtn')).toBeEnabled();
    await page.reload();
    await expect(page).toHaveTitle('v1');
  });
});
