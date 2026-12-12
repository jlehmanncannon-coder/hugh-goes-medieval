// Bogmire dressing for the Muck Ages: muck pools, dry reeds, junk scattered where it makes sense, and the
// "every fight has junk nearby" guarantee. Runs on region:entered for bogmire only.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { T, TILE } from '../../core/map.js';
import { makeRng, hashStr } from '../../core/math.js';
import { MuckPool, Reeds, spawnMuck } from './muck.js';
import { JunkProp, dropJunk, junkPick } from './junk.js';
import { inBog, rand } from './util.js';

const GROUND = new Set([T.GRASS, T.DIRT, T.FLOOR]);
function nearWater(m, tx, ty, r = 2) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (m.get(tx + x, ty + y) === T.WATER) return true; return false; }
function far(list, x, y, d) { for (const p of list) if ((p.x - x) ** 2 + (p.y - y) ** 2 < d * d) return false; return true; }

export function dressBogmire(scene) {
  const m = scene.map, A = scene.anchors, rng = makeRng(hashStr('a0dress') ^ (G.state?.created || 7));
  const arena = scene.world?.arena?.center, arenaR = (scene.world?.arena?.r || 8) * TILE + 60;
  const nogo = [A.town, A.default, A.outlet, A.shop, A.exit].filter(Boolean);
  const okSpot = (x, y, pad = 0) => !m.walkBlocked(x, y) && (!arena || (x - arena.x) ** 2 + (y - arena.y) ** 2 > arenaR * arenaR) && nogo.every(a => (a.x - x) ** 2 + (a.y - y) ** 2 > (160 + pad) ** 2);
  // ---- muck pools by the water + one at each camp
  const pools = [];
  for (let i = 0; i < 900 && pools.length < 34; i++) {
    const tx = 4 + Math.floor(rng() * (m.w - 8)), ty = 4 + Math.floor(rng() * (m.h - 8));
    if (!GROUND.has(m.get(tx, ty)) || !nearWater(m, tx, ty)) continue;
    const x = tx * TILE + 20, y = ty * TILE + 20; if (!okSpot(x, y) || !far(pools, x, y, 260)) continue;
    pools.push({ x, y }); scene.add(new MuckPool(x, y, 46 + rng() * 30));
  }
  for (const k of ['camp_1', 'camp_2', 'camp_3', 'camp_4']) { const a = A[k]; if (!a) continue; const p = m.randomFloor(rng, a, 160); spawnMuck(scene, p.x, p.y, 58); }
  // a muck wallow right by the start so the Mud Coat is discoverable early
  if (A.default) { const p = m.randomFloor(rng, { x: A.default.x - 160, y: A.default.y - 60 }, 90); spawnMuck(scene, p.x, p.y, 64); }
  // ---- dry reeds near water
  const reeds = [];
  for (let i = 0; i < 600 && reeds.length < 26; i++) {
    const tx = 4 + Math.floor(rng() * (m.w - 8)), ty = 4 + Math.floor(rng() * (m.h - 8));
    if (!GROUND.has(m.get(tx, ty)) || !nearWater(m, tx, ty, 1)) continue;
    const x = tx * TILE + 20, y = ty * TILE + 20; if (!okSpot(x, y) || !far(reeds, x, y, 120)) continue;
    reeds.push({ x, y }); scene.add(new Reeds(x, y));
  }
  // ---- junk: the village is full of it, camps have some, bog edges have eels
  const put = (kind, near, r, n) => { for (let i = 0; i < n; i++) { const p = m.randomFloor(rng, near, r); if (p && !(arena && (p.x - arena.x) ** 2 + (p.y - arena.y) ** 2 < arenaR * arenaR)) scene.add(new JunkProp(p.x, p.y, junkPick(kind))); } };
  if (A.town) put('town', A.town, 340, 12);
  for (const k of ['camp_1', 'camp_2', 'camp_3', 'camp_4']) if (A[k]) put('wild', A[k], 200, 3);
  for (const k of ['crime_1', 'crime_2', 'crime_3', 'crime_4', 'crime_5', 'crime_6']) if (A[k]) put('wild', A[k], 220, 1);
  for (const p of pools.slice(0, 10)) put('bog', p, 90, 1);
  if (A.default) { const p = m.randomFloor(rng, A.default, 120); scene.add(new JunkProp(p.x, p.y, 'stool')); }
  if (A.npc_5) { const p = m.randomFloor(rng, A.npc_5, 80); scene.add(new JunkProp(p.x, p.y, 'lute')); }
}

bus.on('region:entered', ({ scene }) => {
  if (scene?.regionId !== 'bogmire') return;
  try { dressBogmire(scene); } catch (e) { console.error('[a0 region]', e); }
  try { R.a0?.dressArena?.(scene); } catch (e) { console.error('[a0 arena]', e); }
  try { R.a0?.onBogmire?.(scene); } catch (e) { console.error('[a0 bogmire hooks]', e); }
});

// every fight should have junk in reach (2 items within ~6 tiles), topped up gently
let guarT = 0;
R.systems.push({
  id: 'a0_junk_guarantee',
  update(dt, scene) {
    if (!inBog(scene) || !scene.player || scene.boss) return;
    guarT -= dt; if (guarT > 0) return; guarT = 1.5;
    const p = scene.player; let fight = false, near = 0, total = 0;
    for (const e of scene.entities) {
      if (e instanceof JunkProp && !e.dead) { total++; if ((e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 240 * 240) near++; }
      else if (e.isEnemyAI && !e.dead && e.engaged && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < 420 * 420) fight = true;
    }
    if (!fight || near >= 2 || total > 80 || p.a0junk && near >= 1) return;
    const q = scene.map.randomFloor(scene.rng, p, 200);
    if (!q || (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 60 * 60) return;
    const j = dropJunk(scene, q.x, q.y, junkPick('wild')); if (j) { G.fx('dust', scene, q.x, q.y, { n: 8 }); j.age = 0; }
    guarT = 5 + rand(3);
  },
});
