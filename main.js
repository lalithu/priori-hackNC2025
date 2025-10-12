import { createUI } from './ui.js';
import { initRenderer, attachEngine, clearPlots, removePlotById } from './renderer.js';

const engine = new Worker('/engine.js', { type: 'module' });
attachEngine(engine);
initRenderer();

const ui = createUI({});

ui.plotBtn.addEventListener('click', () => {
  const exprs = Array.from(ui.funcContainer.querySelectorAll('textarea'))
    .map(t => t.value.trim())
    .filter(Boolean);

  // If nothing to plot, clear the scene and update status
  if (exprs.length === 0) {
    clearPlots();
    document.getElementById('status-line').textContent = 'No functions to plot ▷ Scene cleared.';
    return;
  }

  // Collect id+expr pairs from the UI (textarea data-id) and send to engine
  const pairs = Array.from(ui.funcContainer.querySelectorAll('textarea'))
    .map(t => ({ id: t.dataset.id, expr: t.value.trim() }))
    .filter(p => p.expr);

  if (pairs.length === 0) {
    clearPlots();
    document.getElementById('status-line').textContent = 'No functions to plot ▷ Scene cleared.';
    return;
  }

  document.getElementById('status-line').textContent = '⏳ Sending equations to engine...';
  clearPlots();
  pairs.forEach(p => engine.postMessage(p));
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'c') clearPlots(); // quick clear with “C” key
});

// When the user deletes a function input, remove its plotted curve immediately
document.addEventListener('function-removed', (e) => {
  const { id } = e.detail || {};
  if (!id) return;
  removePlotById(id);
  document.getElementById('status-line').textContent = `Removed ${id} ▷ Updated scene.`;
});
