// Checks on the GAMES data itself. No browser needed.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const GAMES = JSON.parse(html.match(/^const GAMES = (.*);$/m)[1]);

// Unique Pokémon, then the size of each section.
const EXPECTED = {
  'sword-shield': [584, [400, 211, 210]],
  'scarlet-violet': [849, [500, 238, 351]],
  'pokemon-go': [1025, [151, 100, 135, 107, 156, 72, 88, 96, 120]],
  'fire-leaf': [151, [151]],
  'brilliant-shining': [493, [151, 493]],
  'legends-za': [364, [232, 132]],
  'sword-shield-gmax': [33, [33]],
  'legends-za-forms': [445, [289, 156]],
};

test('every game has an expected size here', () => {
  expect(Object.keys(GAMES)).toEqual(Object.keys(EXPECTED));
});

for (const [id, game] of Object.entries(GAMES)) {
  test.describe(id, () => {
    const listed = game.sections.flatMap(s => s.slugs);

    test('has the right number of Pokémon', () => {
      const [unique, sections] = EXPECTED[id];
      expect(new Set(listed).size).toBe(unique);
      expect(game.sections.map(s => s.slugs.length)).toEqual(sections);
    });

    test('sections and species match, without repeats in a section', () => {
      expect([...new Set(listed)].sort()).toEqual(Object.keys(game.species).sort());
      for (const s of game.sections) expect(new Set(s.slugs).size).toBe(s.slugs.length);
    });

    test('every species is complete', () => {
      for (const [slug, sp] of Object.entries(game.species)) {
        expect(slug).toMatch(/^[a-z0-9-]+$/);
        expect(sp.n, slug).toBeTruthy();
        expect(sp.i, slug).toMatch(/^https:\/\/img\.pokemondb\.net\//);
        expect(sp.t.length, slug).toBeGreaterThan(0);
        if (sp.c) expect(game.chains, slug).toHaveProperty([sp.c]);
        if (sp.v) expect(game.versionBadges, slug).toHaveProperty([sp.v]);
      }
    });

    test('regional forms follow their base Pokémon', () => {
      for (const { slugs } of game.sections) {
        slugs.forEach((slug, i) => {
          const base = game.species[slug].b;
          if (!base) return;
          expect(game.species[slug].fl, slug).toBeTruthy();
          const before = slugs[i - 1];
          expect([before, game.species[before].b], slug).toContain(base);
        });
      }
    });
  });
}

test('Scarlet & Violet without its forms is the three regional dexes', () => {
  const { species, sections } = GAMES['scarlet-violet'];
  const dexes = sections.map(s => s.slugs.filter(slug => !species[slug].b));
  expect(dexes.map(d => d.length)).toEqual([400, 200, 243]);
  expect(new Set(dexes.flat()).size).toBe(664);
  expect(dexes.map(d => [d[0], d[d.length - 1]])).toEqual([
    ['sprigatito', 'miraidon'], ['spinarak', 'ogerpon'], ['doduo', 'pecharunt'],
  ]);
});

test('the forms test game is the Z-A dex plus forms', () => {
  const forms = GAMES['legends-za-forms'];
  const withoutForms = forms.sections.map(s => s.slugs.filter(slug => !forms.species[slug].b));
  expect(withoutForms).toEqual(GAMES['legends-za'].sections.map(s => s.slugs));
});
