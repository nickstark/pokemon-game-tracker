// ---------- History ----------
function formatHistoryGroupLabel(ts) {
  const d = new Date(ts);
  const now = new Date();
  const startOfDay = function(dt) { return new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime(); };
  const diffDays = Math.round((startOfDay(now) - startOfDay(d)) / 86400000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays > 1 && diffDays < 7) return d.toLocaleDateString(undefined, { weekday: 'long' });
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function renderHistory() {
  const game = currentGame();
  const map = currentCaughtMap();
  const list = document.getElementById('historyList');
  list.innerHTML = '';

  const entries = Object.keys(map)
    .filter(function(slug) { return game.species[slug]; })
    .map(function(slug) { return { slug: slug, ts: map[slug] }; });

  if (entries.length === 0) {
    list.innerHTML = '<div class="history-empty">No catches logged yet for ' + game.label + '.</div>';
    return;
  }

  const timed = entries.filter(function(e) { return typeof e.ts === 'number'; })
    .sort(function(a, b) { return b.ts - a.ts; });
  const undated = entries.filter(function(e) { return typeof e.ts !== 'number'; })
    .sort(function(a, b) { return a.slug.localeCompare(b.slug); });

  let lastLabel = null;
  timed.forEach(function(entry) {
    const label = formatHistoryGroupLabel(entry.ts);
    if (label !== lastLabel) {
      const groupEl = document.createElement('div');
      groupEl.className = 'history-group-label';
      groupEl.textContent = label;
      list.appendChild(groupEl);
      lastLabel = label;
    }
    list.appendChild(buildHistoryRow(entry.slug, game, entry.ts));
  });

  if (undated.length > 0) {
    const groupEl = document.createElement('div');
    groupEl.className = 'history-group-label';
    groupEl.textContent = 'Date unknown';
    list.appendChild(groupEl);
    undated.forEach(function(entry) {
      list.appendChild(buildHistoryRow(entry.slug, game, null));
    });
  }
}

function buildHistoryRow(slug, game, ts) {
  const sp = game.species[slug];
  const row = document.createElement('div');
  row.className = 'history-row';
  const timeStr = ts ? new Date(ts).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
  row.innerHTML =
    '<img src="' + sp.i + '" alt="' + formName(sp) + '" onerror="this.style.visibility=\'hidden\'">' +
    '<span class="history-name">' + formName(sp) + '</span>' +
    '<span class="history-time">' + timeStr + '</span>';
  row.addEventListener('click', function() {
    closeHistoryModal();
    openDetailSheet(slug);
  });
  return row;
}

function openHistoryModal() {
  renderHistory();
  document.getElementById('historyModalOverlay').classList.add('open');
}
function closeHistoryModal() {
  document.getElementById('historyModalOverlay').classList.remove('open');
}

document.getElementById('historyBtn').addEventListener('click', openHistoryModal);
document.getElementById('historyModalClose').addEventListener('click', closeHistoryModal);
document.getElementById('historyModalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeHistoryModal();
});
