// ---------- The page: legend, sections and cards ----------
function buildSection(game, section) {
  const wrap = document.createElement('div');
  wrap.className = 'section';
  wrap.id = 'section-' + section.id;

  const header = document.createElement('div');
  header.className = 'section-header';
  header.innerHTML =
    '<h2>' + section.label + '</h2>' +
    '<div class="meta">' +
      '<span class="count" id="count-' + section.id + '">0 / ' + activeSlugs(game, section.slugs).length + '</span>' +
      '<span class="chevron">&#9662;</span>' +
    '</div>';
  header.addEventListener('click', function() { wrap.classList.toggle('collapsed'); });
  wrap.appendChild(header);

  const grid = document.createElement('div');
  grid.className = 'grid';

  let entryNum = 0; // dex number: variants reuse their base's number
  section.slugs.forEach(function(slug) {
    const sp = game.species[slug];
    if (!sp) return;
    if (sp.b && !formsOn(game)) return;
    if (!sp.b) entryNum++;
    const displayNum = sp.num ? sp.num : entryNum;
    const card = document.createElement('div');
    card.className = 'card' + (sp.b ? ' variant' : '') + (countsAsCaught(game, slug) ? ' caught' : '');
    card.dataset.slug = slug;
    const name = formsOn(game) ? formName(sp) : sp.n;
    card.dataset.name = name.toLowerCase();
    let badgeHtml = '';
    const vb = game.versionBadges && game.versionBadges[sp.v];
    if (vb) badgeHtml = '<span class="badge" style="background:' + vb.color + '">' + vb.short + '</span>';
    card.innerHTML =
      '<span class="num">#' + String(displayNum).padStart(3, '0') + '</span>' +
      '<span class="check"></span>' +
      '<img src="' + sp.i + '" alt="' + name + '" loading="lazy" onerror="this.style.visibility=\'hidden\'">' +
      '<div class="name">' + name + '</div>' +
      badgeHtml;
    card.addEventListener('click', function() { openDetailSheet(formToOpen(slug)); });
    grid.appendChild(card);
  });

  wrap.appendChild(grid);
  return wrap;
}

function renderLegend(game) {
  const row = document.getElementById('legendRow');
  const badges = game.versionBadges;
  if (!badges || Object.keys(badges).length === 0) {
    row.style.display = 'none';
    row.innerHTML = '';
    return;
  }
  row.innerHTML = Object.keys(badges).map(function(key) {
    const b = badges[key];
    return '<span><span class="dot" style="background:' + b.color + '"></span> ' + b.label + '</span>';
  }).join('');
  row.style.display = 'flex';
}

function render() {
  const game = currentGame();
  hideUndo(); // the game, its mode or its progress has just been replaced
  document.getElementById('gameTitle').textContent = game.label;
  renderLegend(game);

  const main = document.getElementById('main');
  main.innerHTML = '';
  game.sections.forEach(function(section) { main.appendChild(buildSection(game, section)); });
  updateProgress();
  applyFilters();
  renderGameMenu();
}
