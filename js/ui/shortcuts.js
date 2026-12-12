// Global shortcuts (as an R.systems entry so they only run in the world and never while a modal is open):
// T tech, M worldmap/starmap, N journal, I inventory, Esc/P pause. Does nothing if a screen isn't registered.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { input } from '../core/input.js';

const open = (id, arg) => { const s = R.screens[id]; if (!s?.open) return false; try { s.open(arg); } catch (e) { console.error(`[ui] screen ${id} failed`, e); } return true; };
export const shortcuts = {
  id: 'ui-shortcuts',
  update(dt, scene) {
    if (G.paused) return;
    const p = scene.player;
    if (input.pressed('pause')) { input.consume('pause'); open('pause'); return; }
    if (p?.busy === 'cutscene' || scene.cutscene) return;
    if (input.pressed('tech')) { input.consume('tech'); open('tech', { scene }); }
    else if (input.pressed('map')) { input.consume('map'); if (!((G.state?.age ?? 0) >= 6 && open('starmap', { scene }))) open('worldmap', { scene }); }
    else if (input.pressed('journal')) { input.consume('journal'); open('journal', { scene }); }
    else if (input.pressed('inventory')) { input.consume('inventory'); open('inventory', { scene }) || open('journal', { scene, tab: 'inventory' }); }
  },
};
if (!R.systems.some(s => s.id === shortcuts.id)) R.systems.push(shortcuts);
R.ui = Object.assign(R.ui || {}, { openScreen: open });
