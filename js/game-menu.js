// ---------- Game switcher ----------
// Each game has a mode: "dex", "formdex" or "hidden" (store.gameModes). Hidden games are left out of
// the quick-switch menu. The current game is always shown so the menu never hides where you are.
function enabledGameIds() {
  return Object.keys(GAMES).filter(function(gid) {
    return gid === currentGameId() || gameMode(gid) !== 'hidden';
  });
}

function renderGameMenu() {
  const menu = document.getElementById('gameMenu');
  menu.innerHTML = '';
  enabledGameIds().forEach(function(gid) {
    const btn = document.createElement('button');
    btn.textContent = GAMES[gid].shortLabel || GAMES[gid].label;
    if (gid === currentGameId()) btn.className = 'active';
    btn.addEventListener('click', function() {
      store.currentGame = gid;
      saveStore(store);
      menu.classList.remove('open');
      render();
    });
    menu.appendChild(btn);
  });
  const manage = document.createElement('button');
  manage.className = 'manage';
  manage.textContent = '\u2699 Manage games\u2026';
  manage.addEventListener('click', function() {
    menu.classList.remove('open');
    openGamesModal();
  });
  menu.appendChild(manage);
}

const MODE_OPTIONS = [
  { id: 'dex', label: 'Dex' },
  { id: 'formdex', label: 'Forms' },
  { id: 'hidden', label: 'Hidden' }
];

function setGameMode(gid, mode) {
  if (!store.gameModes) store.gameModes = {};
  store.gameModes[gid] = mode;
  saveStore(store);
  if (gid === currentGameId()) render(); // counts and cards change with the mode
  renderGamesList();
  renderGameMenu();
}

function renderGamesList() {
  const list = document.getElementById('gamesList');
  list.innerHTML = '';
  Object.keys(GAMES).forEach(function(gid) {
    const game = GAMES[gid];
    const all = totalUniqueSlugs(game);
    let c = 0;
    all.forEach(function(slug) { if (countsAsCaught(game, slug)) c++; });
    const isCurrent = gid === currentGameId();
    const mode = gameMode(gid);
    const row = document.createElement('div');
    row.className = 'game-row';
    row.innerHTML =
      '<div class="g-name">' + (game.shortLabel || game.label) + '</div>' +
      '<div class="g-sub">' + c + ' / ' + all.size + ' caught' + (isCurrent ? ' \u00b7 current game' : '') + '</div>';
    const seg = document.createElement('div');
    seg.className = 'seg';
    MODE_OPTIONS.forEach(function(opt) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = opt.label;
      if (mode === opt.id) btn.className = 'on';
      if (opt.id === 'formdex' && !hasForms(game)) { btn.disabled = true; btn.title = 'No form data for this game yet'; }
      if (opt.id === 'hidden' && isCurrent) { btn.disabled = true; btn.title = 'Switch to another game first'; }
      btn.addEventListener('click', function() { setGameMode(gid, opt.id); });
      seg.appendChild(btn);
    });
    row.appendChild(seg);
    list.appendChild(row);
  });
}

function openGamesModal() {
  renderGamesList();
  document.getElementById('gamesModalOverlay').classList.add('open');
}
function closeGamesModal() {
  document.getElementById('gamesModalOverlay').classList.remove('open');
}
document.getElementById('gamesModalClose').addEventListener('click', closeGamesModal);
document.getElementById('gamesModalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeGamesModal();
});

document.getElementById('gameSwitchBtn').addEventListener('click', function() {
  document.getElementById('gameMenu').classList.toggle('open');
});
