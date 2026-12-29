// ---------- Forms (regional and other variants) ----------
// A variant is a species entry with `b` (base slug) and `fl` (form label, e.g. "Alolan").
// The base of a non-regional variant can have `fl` too, to say which form it is, e.g. "Green".
// Variants share their base's dex number, have their own image, and their own caught check.
// A game's form mode is "dex" (one entry per species, caught if any of its forms is), "formdex" (variants shown + counted) or "hidden".
Object.keys(GAMES).forEach(function(gid) { GAMES[gid].id = gid; });

function hasForms(game) {
  if (game._hasForms === undefined) {
    game._hasForms = Object.keys(game.species).some(function(k) { return !!game.species[k].b; });
  }
  return game._hasForms;
}

function gameMode(gid) {
  const modes = store.gameModes || {};
  if (modes[gid]) return modes[gid];
  return GAMES[gid].defaultMode || 'dex';
}

function formsOn(game) {
  return hasForms(game) && gameMode(game.id) === 'formdex';
}

function isVariantSlug(game, slug) {
  const sp = game.species[slug];
  return !!(sp && sp.b);
}

// A species' base slug followed by its variants, given any one of them.
function formsOf(game, slug) {
  if (!game._formsOf) {
    game._formsOf = {};
    Object.keys(game.species).forEach(function(k) {
      const base = game.species[k].b;
      if (base) (game._formsOf[base] = game._formsOf[base] || [base]).push(k);
    });
  }
  const base = game.species[slug].b || slug;
  return game._formsOf[base] || [base];
}

// A form's full name. Variants already have one; a labelled base gets it here, e.g. "Squawkabilly (Green)".
function formName(sp) {
  return sp.fl && !sp.b ? sp.n + ' (' + sp.fl + ')' : sp.n;
}

// Whether a card shows and counts as caught. Forms mode looks at that exact form; in Dex mode any form
// of the species will do. Only the display differs: each form always keeps its own saved check.
function countsAsCaught(game, slug) {
  const caught = (store.games[game.id] && store.games[game.id].caught) || {};
  if (formsOn(game)) return !!caught[slug];
  return formsOf(game, slug).some(function(form) { return !!caught[form]; });
}

// Slugs that count/display for this game's current mode.
function activeSlugs(game, slugs) {
  if (formsOn(game)) return slugs;
  return slugs.filter(function(slug) { return !isVariantSlug(game, slug); });
}

function totalUniqueSlugs(game) {
  const all = new Set();
  game.sections.forEach(function(s) { activeSlugs(game, s.slugs).forEach(function(slug) { all.add(slug); }); });
  return all;
}
