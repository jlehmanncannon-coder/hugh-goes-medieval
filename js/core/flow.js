// Game flow: new game, load, death & respawn, checkpoints, age advancement.
import { G } from './game.js';
import { R } from './registry.js';
import { bus } from './bus.js';
import { newState, saveGame } from './save.js';
import { WorldScene } from './worldscene.js';

export function startNewGame(slot = 0) {
  G.state = newState(); G.state.slot = slot;
  bus.emit('game:new', G.state);
  const intro = R.missions.intro ? null : null; // story module listens to game:new to start its intro
  enterWorld(G.state.region, G.state.spawn);
  saveGame(slot);
}
export function loadState(state) {
  G.state = state; bus.emit('game:loaded', state);
  enterWorld(state.region || 'lair', state.spawn || 'default');
}
export function enterWorld(regionId, spawn = 'default') {
  if (!R.regions[regionId]) { console.warn('missing region', regionId, '-> lair'); regionId = 'lair'; spawn = 'default'; }
  G.setScene(new WorldScene(regionId, spawn));
}
// Called by the player entity when hp hits 0.
export function playerDied(scene, info) {
  const s = G.state; s.stats.deaths++;
  bus.emit('player:died', { scene, info });
  // soulslike: drop half your gold where you fell; lose any previously dropped pile
  const p = scene.player;
  const lost = Math.floor(s.gold / 2);
  s.droppedLoot = lost > 0 ? { region: scene.regionId, x: p.x, y: p.y, gold: lost } : null;
  s.gold -= lost;
  s.heat = Math.max(0, s.heat - 25);
  setTimeout(() => {
    const show = R.screens.death;
    if (show) show.open({ lost, info, respawn }); else respawn();
  }, 1600);
}
export function respawn() {
  const s = G.state, cp = s.checkpoint;
  s.player.flasks = s.player.maxFlasks;
  bus.emit('player:respawn', {});
  if (cp && R.regions[cp.region]) G.setScene(new WorldScene(cp.region, { x: cp.x, y: cp.y + 50 }));
  else G.setScene(new WorldScene('lair', 'default'));
}
// Checkpoint ("charging outlet"): refill, set respawn, respawn enemies by reloading the region.
export function restAtCheckpoint(scene, x, y, { reload = true } = {}) {
  const s = G.state; s.checkpoint = { region: scene.regionId, x, y };
  s.player.flasks = s.player.maxFlasks;
  bus.emit('checkpoint:rest', { scene, x, y });
  if (reload) G.setScene(new WorldScene(scene.regionId, { x, y: y + 50 }));
  else if (scene.player) scene.player.hp = scene.player.maxHp;
}
export function advanceAge() {
  const s = G.state; if (s.age >= R.ages.length - 1) return false;
  s.stats.ageTimes[s.age] = s.stats.playTime;
  s.age++;
  bus.emit('age:advanced', { age: s.age, def: R.ages[s.age] });
  return true;
}
Object.assign(G, { startNewGame, loadState, enterWorld, playerDied, respawn, restAtCheckpoint, advanceAge });
