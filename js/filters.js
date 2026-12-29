// ---------- View state (search + all/caught/uncaught toggle) ----------
const VIEW_MODES = ["all", "uncaught"];
const VIEW_LABELS = { all: "All", uncaught: "Not caught" };
let viewMode = "all";

function applyFilters() {
  const q = document.getElementById('searchBox').value.trim().toLowerCase();
  updateCharts(); // hidden while searching
  document.querySelectorAll('.card').forEach(function(card) {
    const matchesText = !q || card.dataset.name.indexOf(q) !== -1;
    const caught = card.classList.contains('caught');
    let matchesMode = true;
    if (!q) {
      if (viewMode === 'caught') matchesMode = caught;
      if (viewMode === 'uncaught') matchesMode = !caught;
    }
    card.classList.toggle('hidden', !(matchesText && matchesMode));
  });

  // Section-level empty states
  let anyVisible = false;
  updateProgress(); // resets section counts before "Complete" is applied
  document.querySelectorAll('#main .section').forEach(function(sec) {
    const visible = sec.querySelectorAll('.card:not(.hidden)').length;
    const total = sec.querySelectorAll('.card').length;
    if (visible) anyVisible = true;
    sec.classList.remove('no-match', 'complete');
    if (!visible) {
      if (q) sec.classList.add('no-match');
      else if (viewMode === 'uncaught' && total) sec.classList.add('complete');
    }
  });
  document.querySelectorAll('#main .section.complete .count').forEach(function(el) {
    el.textContent = '✓ Complete';
  });

  let empty = document.getElementById('emptyState');
  if (!empty) {
    empty = document.createElement('div');
    empty.id = 'emptyState';
    empty.className = 'empty-state';
    document.getElementById('main').appendChild(empty);
  }
  if (anyVisible) {
    empty.style.display = 'none';
  } else if (q) {
    empty.innerHTML = '<strong>No matches</strong>Nothing called “' + q.replace(/[<>&]/g, '') + '” in this game.';
    empty.style.display = '';
  } else {
    empty.innerHTML = '<strong>All caught \u{1F389}</strong>Nothing left to catch in this game.';
    empty.style.display = '';
  }
}

document.getElementById('searchBox').addEventListener('input', function() {
  document.getElementById('searchClear').classList.toggle('visible', this.value.length > 0);
  applyFilters();
});
document.getElementById('searchClear').addEventListener('click', function() {
  const box = document.getElementById('searchBox');
  box.value = '';
  box.focus();
  this.classList.remove('visible');
  applyFilters();
});

document.getElementById('searchFab').addEventListener('click', function() {
  const box = document.getElementById('searchBox');
  box.value = '';
  document.getElementById('searchClear').classList.remove('visible');
  applyFilters();
  box.focus();
  // Focusing the input can make mobile browsers auto-scroll it into view above
  // the keyboard, which cancels a scroll-to-top called beforehand. Re-assert
  // the jump after the keyboard/focus settles so it reliably lands at top.
  window.scrollTo(0, 0);
  setTimeout(function() { window.scrollTo(0, 0); }, 350);
});

document.getElementById('viewToggleBtn').addEventListener('click', function() {
  const idx = VIEW_MODES.indexOf(viewMode);
  viewMode = VIEW_MODES[(idx + 1) % VIEW_MODES.length];
  this.textContent = VIEW_LABELS[viewMode];
  applyFilters();
});
