// ---------- Undo ----------
// Covers the last tap on the caught button. Undo puts back the exact earlier value, so a Pokémon
// unmarked by mistake keeps its original catch date.
const UNDO_MS = 6000;
let undoAction = null; // { slug, previous }
let undoTimer = null;

function showUndo(slug, previous) {
  undoAction = { slug: slug, previous: previous };
  const name = formName(currentGame().species[slug]);
  document.getElementById('undoText').textContent = isCaught(slug) ? name + ' caught' : name + ' unmarked';
  document.getElementById('undoToast').classList.add('open');
  clearTimeout(undoTimer);
  undoTimer = setTimeout(hideUndo, UNDO_MS);
}

function hideUndo() {
  clearTimeout(undoTimer);
  undoAction = null;
  document.getElementById('undoToast').classList.remove('open');
}

document.getElementById('undoBtn').addEventListener('click', function() {
  if (!undoAction) return;
  setCaught(undoAction.slug, undoAction.previous);
  hideUndo();
  renderDetailSheet();
});
