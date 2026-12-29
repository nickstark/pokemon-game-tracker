// ---------- Progress counts and completion charts ----------
function updateProgress() {
  const game = currentGame();
  game.sections.forEach(function(s) {
    let c = 0;
    const act = activeSlugs(game, s.slugs);
    act.forEach(function(slug) { if (countsAsCaught(game, slug)) c++; });
    const el = document.getElementById('count-' + s.id);
    if (el) el.textContent = c + ' / ' + act.length;
  });
  updateCharts();
}

function ringHtml(pct, label, caught, total) {
  const r = 26, c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  const aria = label + ': ' + caught + ' of ' + total + ' caught, ' + pct + ' percent';
  return '<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="' + aria + '">' +
      '<circle class="track" cx="32" cy="32" r="' + r + '" fill="none" stroke-width="7"/>' +
      '<circle class="arc" cx="32" cy="32" r="' + r + '" fill="none" stroke-width="7" stroke-linecap="' + (pct ? 'round' : 'butt') + '"' + // round caps would draw a dot at 0%
        ' stroke-dasharray="' + dash.toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 32 32)"/>' +
      '<text x="32" y="38" text-anchor="middle">' + pct + '%</text>' +
    '</svg>' +
    '<div><div class="chart-label">' + label + '</div><div class="chart-val">' + caught + ' / ' + total + '</div></div>';
}

// Completion charts: dex entries for every game, plus total forms in Forms mode (where any form counts for its entry).
function updateCharts() {
  const game = currentGame();
  const box = document.getElementById('formCharts');
  const q = document.getElementById('searchBox').value.trim();
  if (q) { box.style.display = 'none'; return; }
  const showForms = formsOn(game);
  const slugs = Array.from(totalUniqueSlugs(game));
  const entries = {}; // dex entry (base slug) -> caught if any of its forms is
  let formsCaught = 0;
  slugs.forEach(function(slug) {
    const sp = game.species[slug];
    const key = sp.b || slug;
    const got = countsAsCaught(game, slug);
    if (got) formsCaught++;
    entries[key] = entries[key] || got;
  });
  const entryKeys = Object.keys(entries);
  const entriesCaught = entryKeys.filter(function(k) { return entries[k]; }).length;
  const pct = function(n, t) { return t ? Math.round((n / t) * 100) : 0; };
  document.getElementById('chartDex').innerHTML = ringHtml(pct(entriesCaught, entryKeys.length), 'Dex entries', entriesCaught, entryKeys.length);
  document.getElementById('chartForms').style.display = showForms ? '' : 'none';
  document.getElementById('chartNote').style.display = showForms ? '' : 'none';
  if (showForms) document.getElementById('chartForms').innerHTML = ringHtml(pct(formsCaught, slugs.length), 'Total forms', formsCaught, slugs.length);
  box.style.display = '';
}
