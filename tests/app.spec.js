const { test, expect } = require('@playwright/test');
const fs = require('fs');

const KEY = 'pokemon-tracker-v2';
const DATE = new Date(2026, 0, 15, 12).getTime();

test.use({ serviceWorkers: 'block' }); // offline.spec.js covers the service worker

let errors;
test.beforeEach(async ({ page, context }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await context.route('https://**', route => route.abort()); // no real sprite requests
});
test.afterEach(() => expect(errors).toEqual([]));

// Opens the app with this saved data, once: later reloads keep what the app saved.
async function open(page, saved, key = KEY) {
  await page.addInitScript(([k, value]) => {
    if (value && !sessionStorage.seeded) localStorage.setItem(k, JSON.stringify(value));
    sessionStorage.seeded = '1';
  }, [key, saved]);
  await page.goto('');
}
const save = (currentGame, caught = {}, extra = {}) =>
  ({ schemaVersion: 2, currentGame, games: { [currentGame]: { caught } }, ...extra });
const stored = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const card = (page, slug) => page.locator(`.card[data-slug="${slug}"]`);
const visibleCards = page => page.locator('.card:visible');
const toast = page => page.locator('#undoToast');
const undo = page => page.getByRole('button', { name: 'Undo' });
const setMode = (page, game, mode) => page.locator('.game-row')
  .filter({ has: page.getByText(game, { exact: true }) }).getByRole('button', { name: mode });
async function openManageGames(page) {
  await page.click('#gameSwitchBtn');
  await page.getByText('Manage games…').click();
}

test.describe('catching', () => {
  test('a shared Pokémon is one check across sections, and is saved', async ({ page }) => {
    await open(page);
    await card(page, 'pikachu').first().click();
    await page.click('#detailToggleBtn');
    expect(await card(page, 'pikachu').count()).toBeGreaterThan(1);
    for (const c of await card(page, 'pikachu').all()) await expect(c).toHaveClass(/caught/);
    await expect(page.locator('#chartDex')).toContainText('1 / 584');

    await page.reload();
    await expect(card(page, 'pikachu').first()).toHaveClass(/caught/);
  });

  test('games keep separate progress', async ({ page }) => {
    await open(page, save('sword-shield', { pikachu: DATE }));
    await page.click('#gameSwitchBtn');
    await page.locator('#gameMenu').getByText('Pokémon GO').click();
    await expect(page.locator('#chartDex')).toContainText('0 / 1025');
    await expect(card(page, 'pikachu')).not.toHaveClass(/caught/);
  });
});

test.describe('undo', () => {
  test('restores the original catch date', async ({ page }) => {
    await open(page, save('fire-leaf', { pikachu: DATE }));
    await card(page, 'pikachu').click();
    await page.click('#detailToggleBtn');
    await expect(toast(page)).toContainText('Pikachu unmarked');
    expect((await stored(page)).games['fire-leaf'].caught).toEqual({});

    await undo(page).click();
    await expect(toast(page)).toBeHidden();
    await expect(page.locator('#detailToggleBtn')).toHaveText('Caught ✓');
    await expect(card(page, 'pikachu')).toHaveClass(/caught/);
    await expect(page.locator('#chartDex')).toContainText('1 / 151');
    expect((await stored(page)).games['fire-leaf'].caught).toEqual({ pikachu: DATE });
  });

  test('restores a catch without a date', async ({ page }) => {
    await open(page, save('fire-leaf', { pikachu: true }));
    await card(page, 'pikachu').click();
    await page.click('#detailToggleBtn');
    await undo(page).click();
    expect((await stored(page)).games['fire-leaf'].caught).toEqual({ pikachu: true });
  });

  test('takes back a new catch, also after closing the sheet', async ({ page }) => {
    await open(page, save('fire-leaf'));
    await card(page, 'pikachu').click();
    await page.click('#detailToggleBtn');
    await expect(toast(page)).toContainText('Pikachu caught');
    await page.click('#detailModalClose');
    await undo(page).click();
    await expect(card(page, 'pikachu')).not.toHaveClass(/caught/);
    expect((await stored(page)).games['fire-leaf'].caught).toEqual({});
  });

  test('disappears after a few seconds', async ({ page }) => {
    await page.clock.install();
    await open(page, save('fire-leaf'));
    await card(page, 'pikachu').click();
    await page.click('#detailToggleBtn');
    await page.clock.runFor(5000);
    await expect(toast(page)).toBeVisible();
    await page.clock.runFor(1500);
    await expect(toast(page)).toBeHidden();
  });

  test('is withdrawn when the game changes', async ({ page }) => {
    await open(page, save('fire-leaf'));
    await card(page, 'pikachu').click();
    await page.click('#detailToggleBtn');
    await page.click('#detailModalClose');
    await expect(toast(page)).toBeVisible();
    await page.evaluate(() => document.getElementById('gameSwitchBtn').click()); // the toast is on top of it
    await page.locator('#gameMenu').getByText('Pokémon GO').click();
    await expect(toast(page)).toBeHidden();
  });
});

test.describe('search and filter', () => {
  test('search ignores the filter and hides the charts', async ({ page }) => {
    await open(page, save('fire-leaf', { pikachu: DATE }));
    await page.click('#viewToggleBtn');
    await expect(visibleCards(page)).toHaveCount(150);
    await page.fill('#searchBox', 'PIKA');
    await expect(visibleCards(page)).toHaveCount(1);
    await expect(page.locator('#formCharts')).toBeHidden();
    await page.fill('#searchBox', 'zzz');
    await expect(page.locator('#emptyState')).toContainText('No matches');
    await page.click('#searchClear');
    await expect(visibleCards(page)).toHaveCount(150);
    await expect(page.locator('#formCharts')).toBeVisible();
  });

  test('the filter is kept after a reload', async ({ page }) => {
    await open(page, save('fire-leaf', { pikachu: DATE }));
    const toggle = page.locator('#viewToggleBtn');
    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveText('Not caught');
    await expect(visibleCards(page)).toHaveCount(150);

    await toggle.click();
    await page.reload();
    await expect(toggle).toHaveText('All');
    await expect(visibleCards(page)).toHaveCount(151);
  });
});

test.describe('regional forms', () => {
  test('Forms mode counts each form, Dex mode counts a species once for any form', async ({ page }) => {
    await open(page, save('legends-za', { raichu: DATE, 'raichu-alolan': DATE, 'meowth-galarian': DATE }));
    await expect(page.locator('.card')).toHaveCount(445);
    await expect(page.locator('#chartDex')).toContainText('2 / 364');
    await expect(page.locator('#chartForms')).toContainText('3 / 445');
    const number = await card(page, 'raichu').locator('.num').textContent();
    await expect(card(page, 'raichu-alolan').locator('.num')).toHaveText(number);

    await openManageGames(page);
    await setMode(page, 'Legends Z-A', 'Dex').click();
    await expect(page.locator('.card')).toHaveCount(364);
    await expect(page.locator('#chartDex')).toContainText('2 / 364');
    await expect(page.locator('#chartForms')).toBeHidden();
    await expect(page.locator('.game-row').filter({ hasText: 'Legends Z-A' })).toContainText('2 / 364');
    await expect(page.locator('#count-lumiose')).toHaveText('1 / 232');
    await expect(card(page, 'meowth')).toHaveClass(/caught/); // only its Galarian form is caught

    await setMode(page, 'Legends Z-A', 'Forms').click();
    await expect(page.locator('#chartForms')).toContainText('3 / 445');
  });

  test('in Dex mode the sheet logs the exact form', async ({ page }) => {
    await open(page, save('legends-za', { 'raichu-alolan': DATE }, { gameModes: { 'legends-za': 'dex' } }));
    const line = page.locator('#detailLineRow .line-member');
    const button = page.locator('#detailToggleBtn');

    // Opens on the caught form. Unmarking it clears the species, and undo brings both back.
    await card(page, 'raichu').click();
    await expect(page.locator('#detailName')).toHaveText('Alolan Raichu');
    await expect(line).toHaveText(['Pichu', 'Pikachu', 'Raichu', 'Alolan Raichu']);
    await button.click();
    await expect(card(page, 'raichu')).not.toHaveClass(/caught/);
    await undo(page).click();
    await expect(card(page, 'raichu')).toHaveClass(/caught/);
    await page.click('#detailModalClose');

    // Logging a form of an uncaught species.
    await card(page, 'meowth').click();
    await expect(page.locator('#detailName')).toHaveText('Meowth');
    await expect(line).toHaveText(['Meowth', 'Alolan Meowth', 'Galarian Meowth', 'Persian', 'Alolan Persian', 'Perrserker']);
    await line.nth(2).click();
    await button.click();
    await expect(page.locator('#detailLineRow .caught')).toHaveText(['Galarian Meowth']);
    await expect(card(page, 'meowth')).toHaveClass(/caught/);
    expect(Object.keys((await stored(page)).games['legends-za'].caught).sort())
      .toEqual(['meowth-galarian', 'raichu-alolan']);
  });

  test('in Forms mode cards stay separate', async ({ page }) => {
    await open(page, save('legends-za', { 'raichu-alolan': DATE }));
    await expect(card(page, 'raichu')).not.toHaveClass(/caught/);
    await card(page, 'raichu').click();
    await expect(page.locator('#detailName')).toHaveText('Raichu');
    await expect(page.locator('#detailLineRow .caught')).toHaveText(['Alolan Raichu']);
    await page.click('#detailModalClose');
    await card(page, 'stunfisk').click(); // forms, but no evolutions
    await expect(page.locator('#detailLineRow .line-member')).toHaveText(['Stunfisk', 'Galarian Stunfisk']);
    await page.click('#detailModalClose');
    await card(page, 'mewtwo').click(); // neither
    await expect(page.locator('#detailLineSection')).toBeHidden();
  });

  test('other forms are named, searchable and logged separately', async ({ page }) => {
    await open(page, save('legends-za'));
    await expect(card(page, 'squawkabilly').locator('.name')).toHaveText('Squawkabilly (Green)');
    await page.fill('#searchBox', 'squawk');
    await expect(visibleCards(page)).toHaveCount(4);
    await page.fill('#searchBox', 'rotom');
    await expect(visibleCards(page)).toHaveCount(6);
    await card(page, 'rotom-wash').click();
    await page.click('#detailToggleBtn');
    await expect(toast(page)).toContainText('Wash Rotom caught');
    await expect(card(page, 'rotom')).not.toHaveClass(/caught/);
    await page.click('#detailModalClose');
    await page.click('#searchClear');

    await openManageGames(page);
    await setMode(page, 'Legends Z-A', 'Dex').click();
    await page.click('#gamesModalClose');
    await expect(card(page, 'rotom')).toHaveClass(/caught/);
    await expect(card(page, 'squawkabilly').locator('.name')).toHaveText('Squawkabilly');
    await card(page, 'squawkabilly').click();
    await expect(page.locator('#detailLineRow .line-member')).toHaveText(
      ['Squawkabilly (Green)', 'Squawkabilly (Blue)', 'Squawkabilly (Yellow)', 'Squawkabilly (White)']);
  });

  test('a hidden game leaves the menu, also after a reload', async ({ page }) => {
    await open(page);
    await openManageGames(page);
    await expect(setMode(page, 'Sword & Shield', 'Hidden')).toBeDisabled(); // current game
    await expect(setMode(page, 'Pokémon GO', 'Forms')).toBeDisabled(); // no form data
    await setMode(page, 'Pokémon GO', 'Hidden').click();
    await page.reload();
    await page.click('#gameSwitchBtn');
    await expect(page.locator('#gameMenu')).toContainText('Legends Z-A');
    await expect(page.locator('#gameMenu')).not.toContainText('Pokémon GO');
  });
});

test.describe('box position', () => {
  const boxes = page => page.locator('#detailBoxes .box-row');
  const openCard = (page, slug) => page.evaluate(s => openDetailSheet(s), slug);
  // The slug at a 1-based place in a section, in the current mode.
  const at = (page, section, place) => page.evaluate(([s, p]) =>
    activeSlugs(currentGame(), currentGame().sections[s].slugs)[p - 1], [section, place]);

  test('counts every form, and each section starts a new box', async ({ page }) => {
    await open(page, save('legends-za'));
    for (const [section, place, text] of [
      [0, 1, 'Box 1 · Row 1 · Col 1'],
      [0, 6, 'Box 1 · Row 1 · Col 6'],
      [0, 7, 'Box 1 · Row 2 · Col 1'],
      [0, 30, 'Box 1 · Row 5 · Col 6'],
      [0, 34, 'Box 2 · Row 1 · Col 4'],
      [0, 289, 'Box 10 · Row 4 · Col 1'],
      [1, 1, 'Box 11 · Row 1 · Col 1'],
    ]) {
      await openCard(page, await at(page, section, place));
      await expect(boxes(page).locator('.box-place')).toHaveText([text]);
    }
  });

  test('in Dex mode all forms share the slot of their species', async ({ page }) => {
    await open(page, save('legends-za', {}, { gameModes: { 'legends-za': 'dex' } }));
    await openCard(page, await at(page, 1, 1));
    await expect(boxes(page)).toContainText(['Box 9 · Row 1 · Col 1']); // 232 species fill 8 boxes
    await openCard(page, 'raichu');
    const place = await boxes(page).textContent();
    await page.locator('#detailLineRow').getByText('Alolan Raichu').click();
    await expect(boxes(page)).toHaveText([place]);
  });

  test('a Pokémon in several sections has a place in each', async ({ page }) => {
    await open(page, save('brilliant-shining'));
    await openCard(page, 'turtwig');
    await expect(boxes(page)).toHaveText([
      'Sinnoh DexBox 1 · Row 1 · Col 1', 'National DexBox 19 · Row 5 · Col 3']); // after 6 Sinnoh boxes: #387 is 12 boxes and 27 slots in
  });

  test('long section names are shortened, keeping the position on one line, at the right', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 });
    await open(page, save('scarlet-violet'));
    await openCard(page, 'dunsparce');
    await expect(boxes(page).locator('.box-section')).toHaveText(['Paldea Dex (Base Game)', 'Kitakami Dex']);
    const places = boxes(page).locator('.box-place');
    await expect(places).toHaveCount(2);
    const [a, b] = await places.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()));
    expect(b.right).toBeCloseTo(a.right, 0);
    expect(b.height).toBe(a.height);
  });
});

test.describe('saved data from older versions', () => {
  test('the enabledGames list becomes game modes', async ({ page }) => {
    await open(page, save('pokemon-go', { pikachu: DATE }, { enabledGames: ['pokemon-go', 'legends-za'] }));
    const data = await stored(page);
    expect(data.enabledGames).toBeUndefined();
    expect(Object.keys(data.gameModes).sort()).toEqual(
      ['brilliant-shining', 'fire-leaf', 'scarlet-violet', 'sword-shield', 'sword-shield-gmax']);
    expect(data.games['pokemon-go'].caught).toEqual({ pikachu: DATE });
  });

  test.describe('the separate Z-A forms test game is merged into Z-A', () => {
    const LATER = DATE + 1000;
    const both = (regular, forms) => ({ 'legends-za': { caught: regular }, 'legends-za-forms': { caught: forms } });
    const cases = {
      'separate progress is combined': [
        { meowth: DATE, pikachu: true }, { 'meowth-alolan': LATER, pikachu: LATER },
        { meowth: DATE, pikachu: true, 'meowth-alolan': LATER }],
      'corrections in a filled-in copy are kept': [
        { meowth: DATE, raichu: true, rotom: DATE, pikachu: true, eevee: LATER },
        { 'meowth-galarian': LATER, raichu: true, 'raichu-alolan': LATER, rotom: DATE, pikachu: true },
        { 'meowth-galarian': LATER, raichu: true, 'raichu-alolan': LATER, rotom: DATE, pikachu: true, eevee: LATER }],
    };
    for (const [name, [regular, forms, merged]] of Object.entries(cases)) {
      test(name, async ({ page }) => {
        await open(page, { schemaVersion: 2, currentGame: 'legends-za-forms', games: both(regular, forms), gameModes: { 'legends-za': 'hidden' } });
        await expect(page.locator('#gameTitle')).toHaveText('Pokémon Legends: Z-A');
        await expect(page.locator('#chartForms')).toContainText(Object.keys(merged).length + ' / 445');
        await page.reload();
        const data = await stored(page);
        expect(data.games).toEqual({ 'legends-za': { caught: merged } });
        expect(data.gameModes).toEqual({});
        expect(data.currentGame).toBe('legends-za');
      });

      test('importing a backup: ' + name, async ({ page }) => {
        await open(page, save('fire-leaf', {}, { gameModes: { 'legends-za': 'dex' } }));
        page.on('dialog', d => { expect(d.message()).not.toContain('legends-za'); d.accept(); });
        const backup = { schemaVersion: 2, currentGame: 'legends-za-forms', games: both(regular, forms) };
        await page.setInputFiles('#importFile', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
        await expect(page.locator('#gameTitle')).toHaveText('Pokémon Legends: Z-A');
        const data = await stored(page);
        expect(data.games).toEqual({ 'legends-za': { caught: merged } });
        expect(data.gameModes).toEqual({ 'legends-za': 'dex' });
      });
    }

    test('a mode set for the test game is kept', async ({ page }) => {
      await open(page, save('pokemon-go', {}, { gameModes: { 'legends-za-forms': 'dex', 'legends-za': 'hidden' } }));
      expect((await stored(page)).gameModes).toEqual({ 'legends-za': 'dex' });
    });
  });

  test('the first single-game format is converted', async ({ page }) => {
    await open(page, { pikachu: DATE }, 'pokedex-sword-shield-v1');
    await expect(card(page, 'pikachu').first()).toHaveClass(/caught/);
    expect((await stored(page)).games['sword-shield'].caught).toEqual({ pikachu: DATE });
  });
});

test.describe('history and backups', () => {
  test('history lists dated and undated catches', async ({ page }) => {
    await open(page, save('fire-leaf', { pikachu: DATE, eevee: true }));
    await page.click('#historyBtn');
    await expect(page.locator('.history-row')).toHaveText([/Pikachu/, /Eevee/]);
    await expect(page.locator('.history-group-label').last()).toHaveText('Date unknown');
  });

  test('an export can be imported again', async ({ page }) => {
    const caught = { pikachu: DATE, eevee: true };
    await open(page, save('fire-leaf', caught));
    await page.evaluate(() => { navigator.canShare = undefined; }); // force the download path
    const downloading = page.waitForEvent('download');
    await page.click('#exportBtn');
    const file = await (await downloading).path();
    expect(JSON.parse(fs.readFileSync(file, 'utf8')).games['fire-leaf'].caught).toEqual(caught);

    page.on('dialog', d => d.accept());
    await page.click('#resetBtn');
    await expect(page.locator('#chartDex')).toContainText('0 / 151');
    await page.setInputFiles('#importFile', file);
    await expect(page.locator('#chartDex')).toContainText('2 / 151');
    expect((await stored(page)).games['fire-leaf'].caught).toEqual(caught);
  });

  test('a file that is not a backup changes nothing', async ({ page }) => {
    await open(page, save('fire-leaf', { pikachu: DATE }));
    for (const text of ['not json', '{"hello":1}']) {
      const dialog = page.waitForEvent('dialog').then(async d => { await d.accept(); return d.type(); });
      await page.setInputFiles('#importFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) });
      expect(await dialog).toBe('alert');
    }
    expect((await stored(page)).games['fire-leaf'].caught).toEqual({ pikachu: DATE });
  });
});
