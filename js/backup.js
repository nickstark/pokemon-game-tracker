// ---------- Reset, export and import ----------
document.getElementById('resetBtn').addEventListener('click', function() {
  const game = currentGame();
  if (confirm('Reset all catch progress for ' + game.label + '? This cannot be undone.')) {
    store.games[currentGameId()] = { caught: {} };
    saveStore(store);
    render();
  }
});

document.getElementById('exportBtn').addEventListener('click', function() {
  const payload = {
    exportedFrom: 'pokedex-tracker',
    exportedAt: new Date().toISOString(),
    schemaVersion: store.schemaVersion || 2,
    currentGame: store.currentGame,
    games: store.games
  };
  const json = JSON.stringify(payload, null, 2);
  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = 'pokedex-tracker-backup-' + dateStr + '.json';

  function downloadFallback() {
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    // Don't revoke right away: iOS loads the blob asynchronously and would show an empty file.
    setTimeout(function() { URL.revokeObjectURL(url); }, 60000);
  }

  // Prefer the share sheet (iOS: "Save to Files"), which works in home-screen apps.
  try {
    const file = new File([json], fileName, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: fileName }).catch(function(err) {
        if (err && err.name === 'AbortError') return; // user closed the share sheet
        downloadFallback();
      });
      return;
    }
  } catch (e) { /* fall through to download */ }
  downloadFallback();
});

document.getElementById('importBtn').addEventListener('click', function() {
  document.getElementById('importFile').click();
});

document.getElementById('importFile').addEventListener('change', function(e) {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function() {
    let data;
    try {
      data = JSON.parse(reader.result);
    } catch (err) {
      alert('That file is not valid JSON.');
      e.target.value = '';
      return;
    }
    if (!data || typeof data !== 'object' || typeof data.games !== 'object') {
      alert('That file does not look like a Pokedex Tracker backup.');
      e.target.value = '';
      return;
    }
    mergeZaFormsTest(data);
    const gameNames = Object.keys(data.games).map(function(gid) {
      return (GAMES[gid] && GAMES[gid].label) || gid;
    }).join(', ') || '(none)';
    if (!confirm('Import backup and replace current progress for: ' + gameNames + '? This cannot be undone.')) {
      e.target.value = '';
      return;
    }
    store.games = data.games;
    if (data.currentGame && GAMES[data.currentGame]) {
      store.currentGame = data.currentGame;
    }
    saveStore(store);
    render();
    e.target.value = '';
  };
  reader.onerror = function() {
    alert('Could not read that file.');
    e.target.value = '';
  };
  reader.readAsText(file);
});
