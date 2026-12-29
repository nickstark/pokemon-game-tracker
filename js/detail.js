// ---------- Detail sheet ----------
let openSlug = null;

function renderDetailSheet() {
  if (!openSlug) return;
  const game = currentGame();
  const sp = game.species[openSlug];
  if (!sp) return;

  document.getElementById('detailName').textContent = formName(sp);
  document.getElementById('detailImg').src = sp.i;
  document.getElementById('detailImg').alt = formName(sp);
  document.getElementById('detailDbLink').href = 'https://www.serebii.net/pokemon/' + (sp.b || openSlug) + '/';
  document.getElementById('detailImg').className = isCaught(openSlug) ? 'caught' : '';

  const toggleBtn = document.getElementById('detailToggleBtn');
  const caught = isCaught(openSlug);
  toggleBtn.textContent = caught ? 'Caught ✓' : 'Mark as caught';
  toggleBtn.className = 'detail-toggle-btn' + (caught ? ' caught' : '');

  // Every evolution and every form of each, in both modes, so the exact one can be logged.
  const line = (sp.c && game.chains && game.chains[sp.c]) || [openSlug];
  const members = [];
  line.forEach(function(slug) {
    if (game.species[slug]) members.push.apply(members, formsOf(game, slug));
  });
  const row = document.getElementById('detailLineRow');
  row.innerHTML = '';
  members.forEach(function(slug) { row.appendChild(buildLineMember(game, slug)); });
  document.getElementById('detailLineSection').style.display = members.length > 1 ? '' : 'none';

  document.getElementById('detailBoxes').innerHTML = boxPositions(game, openSlug).map(function(p) {
    return '<div class="box-row"><span class="box-section">' + p.section + '</span>' +
      '<span class="box-place">Box ' + p.box + ' · Row ' + p.row + ' · Col ' + p.column + '</span></div>';
  }).join('');
}

// Where a Pokémon goes when the whole dex is stored in order, one place per section that lists it.
// Every section starts a new box, and box numbers carry on from the section before. In Dex mode
// a species has one slot, shared by all its forms.
const BOX_ROWS = 5;
const BOX_COLUMNS = 6;
function boxPositions(game, slug) {
  const wanted = formsOn(game) ? slug : game.species[slug].b || slug;
  const size = BOX_ROWS * BOX_COLUMNS;
  const found = [];
  let boxesBefore = 0;
  game.sections.forEach(function(section) {
    const slugs = activeSlugs(game, section.slugs);
    const i = slugs.indexOf(wanted);
    if (i !== -1) {
      found.push({
        section: section.label.split(' · ').pop(), // just "Kitakami Dex", to fit on one line
        box: boxesBefore + Math.floor(i / size) + 1,
        row: Math.floor(i % size / BOX_COLUMNS) + 1,
        column: i % BOX_COLUMNS + 1
      });
    }
    boxesBefore += Math.ceil(slugs.length / size);
  });
  return found;
}

// One Pokémon in the sheet's list. Tapping it switches the sheet to it.
function buildLineMember(game, slug) {
  const sp = game.species[slug];
  const el = document.createElement('div');
  el.className = 'line-member' + (isCaught(slug) ? ' caught' : '') + (slug === openSlug ? ' current' : '');
  el.innerHTML =
    '<img src="' + sp.i + '" alt="' + formName(sp) + '" onerror="this.style.visibility=\'hidden\'">' +
    '<div class="name">' + formName(sp) + '</div>';
  el.addEventListener('click', function() { openSlug = slug; renderDetailSheet(); });
  return el;
}

// In Dex mode a card stands for all forms of a species, so open it on the one that was caught.
function formToOpen(slug) {
  const game = currentGame();
  if (formsOn(game) || isCaught(slug)) return slug;
  return formsOf(game, slug).find(isCaught) || slug;
}

function openDetailSheet(slug) {
  openSlug = slug;
  renderDetailSheet();
  document.getElementById('detailModalOverlay').classList.add('open');
}

function closeDetailSheet() {
  openSlug = null;
  document.getElementById('detailModalOverlay').classList.remove('open');
}

document.getElementById('detailToggleBtn').addEventListener('click', function() {
  const previous = currentCaughtMap()[openSlug];
  toggleCaught(openSlug);
  renderDetailSheet();
  showUndo(openSlug, previous);
});

document.getElementById('detailModalClose').addEventListener('click', closeDetailSheet);
document.getElementById('detailModalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeDetailSheet();
});
