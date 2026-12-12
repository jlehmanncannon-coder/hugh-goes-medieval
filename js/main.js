// Entry point. Imports every module (each registers itself), then boots.
// Content modules load one by one so a broken module can't take down the others.
import { G, boot } from './core/game.js';
import { R } from './core/registry.js';
import './core/flow.js';
import './core/ui.js';
import './core/canon.js';

window.G = G; window.R = R; // handy for debugging and headless tests
const MODULES = ['art', 'world', 'combat', 'enemies', 'bosses', 'econ', 'story', 'ui', 'ages/age0', 'ages/age1', 'ages/age2', 'ages/age3', 'ages/age4', 'ages/age5', 'ages/age6'];
(async () => {
  for (const m of MODULES) {
    try { await import(`./${m}/index.js`); }
    catch (e) { console.error(`[main] module ${m} failed to load:`, e); }
  }
  document.getElementById('boot')?.remove();
  boot(document.getElementById('c'));
  const params = new URLSearchParams(location.search);
  const title = R.scenes.title;
  if (title && !params.has('skiptitle')) G.setScene(new title()); else G.startNewGame(0);
  window.__ready = true;
})();
