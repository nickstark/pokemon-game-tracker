// Runs the real service worker against its own small server, which can change version, stall or stop.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
const PIXEL = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');

let server, site;
test.beforeEach(async ({ context, page }) => {
  site = { title: 'v1', mode: 'ok', spritePath: 'sprite', spriteStatus: 200, swExtra: '' };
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
      return res.end(sw.replace("'img.pokemondb.net'", "'127.0.0.1'") + site.swExtra);
    }
    if (req.url !== '/app/') { res.writeHead(404); return res.end(); }
    // Ten minutes of browser caching, like GitHub Pages.
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'max-age=600' });
    res.end(html.replace('<title>Pokedex Tracker', '<title>' + site.title)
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
  await page.reload();
  await expect(page).toHaveTitle('v1');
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
