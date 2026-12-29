const STORAGE_KEY = "pokemon-tracker-v2";
const OLD_SWSH_KEY = "pokedex-sword-shield-v1"; // legacy single-game key

// ---------- Storage: load, migrate, save ----------
function loadStore() {
  let store = null;
  try {
    store = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
  } catch (e) { store = null; }

  if (!store) {
    store = { schemaVersion: 2, currentGame: "sword-shield", games: {} };
    // Migrate legacy Sword & Shield-only save into the new multi-game format.
    try {
      const legacy = JSON.parse(localStorage.getItem(OLD_SWSH_KEY) || "null");
      if (legacy && typeof legacy === "object") {
        store.games["sword-shield"] = { caught: legacy };
        store.migratedFromV1 = true;
      }
    } catch (e) { /* no legacy data, ignore */ }
    saveStore(store);
  }
  if (!store.games) store.games = {};
  if (!store.gameModes) store.gameModes = {};
  if (Array.isArray(store.enabledGames)) { // migrate the old on/off quick-switch list
    Object.keys(GAMES).forEach(function(gid) {
      if (store.enabledGames.indexOf(gid) === -1 && !store.gameModes[gid]) store.gameModes[gid] = 'hidden';
    });
    delete store.enabledGames;
    saveStore(store);
  }
  if (store.games[ZA_FORMS_TEST] || store.gameModes[ZA_FORMS_TEST]) {
    const mode = store.gameModes[ZA_FORMS_TEST];
    if (mode !== 'hidden') { // keep how the test game was shown; unset means Forms, the default
      if (mode) store.gameModes['legends-za'] = mode; else delete store.gameModes['legends-za'];
    }
    delete store.gameModes[ZA_FORMS_TEST];
    mergeZaFormsTest(store);
    saveStore(store);
  }
  if (!store.currentGame || !GAMES[store.currentGame]) store.currentGame = Object.keys(GAMES)[0];
  return store;
}

// Forms were first tried in a separate copy of Legends: Z-A. Moves its progress into the real game.
// Works on saved data and on backups, which can still hold both.
const ZA_FORMS_TEST = 'legends-za-forms';
function mergeZaFormsTest(data) {
  if (data.currentGame === ZA_FORMS_TEST) data.currentGame = 'legends-za';
  if (!data.games || !data.games[ZA_FORMS_TEST]) return;
  const test = data.games[ZA_FORMS_TEST].caught || {};
  const regular = (data.games['legends-za'] && data.games['legends-za'].caught) || {};
  const game = GAMES['legends-za'];
  const caught = Object.assign({}, test);
  // An identical entry in both means the test game was filled in from the regular one. From then on, a
  // species caught there in another form only is a correction, so its default form must not come back.
  const wasCopied = Object.keys(regular).some(function(slug) { return test[slug] === regular[slug]; });
  Object.keys(regular).forEach(function(slug) {
    const corrected = wasCopied && game.species[slug] &&
      formsOf(game, slug).some(function(form) { return !!test[form]; });
    if (!corrected) caught[slug] = regular[slug];
  });
  data.games['legends-za'] = { caught: caught };
  delete data.games[ZA_FORMS_TEST];
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) { /* storage unavailable, ignore */ }
}

let store = loadStore();

function currentGameId() { return store.currentGame; }
function currentGame() { return GAMES[currentGameId()]; }
function currentCaughtMap() {
  const gid = currentGameId();
  if (!store.games[gid]) store.games[gid] = { caught: {} };
  if (!store.games[gid].caught) store.games[gid].caught = {};
  return store.games[gid].caught;
}

function isCaught(slug) {
  return !!currentCaughtMap()[slug];
}

function toggleCaught(slug) {
  setCaught(slug, isCaught(slug) ? undefined : Date.now());
}

// value: a timestamp, true (caught, date unknown) or undefined (not caught)
function setCaught(slug, value) {
  const map = currentCaughtMap();
  if (value) map[slug] = value; else delete map[slug];
  saveStore(store);
  updateCardEls(slug);
  updateProgress();
  applyFilters();
}

function updateCardEls(slug) {
  formsOf(currentGame(), slug).forEach(function(form) { // in Dex mode a form also changes its base's card
    document.querySelectorAll('.card[data-slug="' + form + '"]').forEach(function(el) {
      el.classList.toggle('caught', countsAsCaught(currentGame(), form));
    });
  });
}
