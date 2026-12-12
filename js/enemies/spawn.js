// Spawn tables and the enemy API used by the world builder (camps), heat system (guards) and missions (squads).
import { R } from '../core/registry.js';
import { rand, TAU } from '../core/math.js';
import { newGroup } from './ai.js';
import { G } from '../core/game.js';

export const GUARDS = ['muck_knight', 'man_at_arms', 'musketeer', 'constable', 'cop', 'security_bot', 'swarm_warrior'];

// R.spawnTables[age] = [{ id, weight, group:[min,max] }] (simple fallback format from CONTRACTS.md)
R.spawnTables[0] = [{ id: 'peasant_mob', weight: 5, group: [3, 6] }, { id: 'bandit', weight: 4, group: [2, 3] }, { id: 'bog_goblin', weight: 3, group: [1, 3] }, { id: 'wolf', weight: 3, group: [2, 4] }, { id: 'muck_knight', weight: 2, group: [1, 1] }, { id: 'dragon_whelp', weight: 1, group: [1, 1] }];
R.spawnTables[1] = [{ id: 'man_at_arms', weight: 5, group: [2, 3] }, { id: 'crossbowman', weight: 4, group: [1, 3] }, { id: 'knight_heavy', weight: 2, group: [1, 1] }, { id: 'war_dog', weight: 3, group: [2, 4] }, { id: 'dragon_whelp', weight: 1, group: [1, 2] }, { id: 'wyvern', weight: .3, group: [1, 1] }];
R.spawnTables[2] = [{ id: 'musketeer', weight: 4, group: [1, 3] }, { id: 'fencer', weight: 4, group: [1, 2] }, { id: 'alchemist_bomber', weight: 3, group: [1, 2] }, { id: 'clockwork_sentry', weight: 2, group: [1, 1] }, { id: 'dragon_whelp', weight: .7, group: [1, 2] }];
R.spawnTables[3] = [{ id: 'constable', weight: 4, group: [2, 3] }, { id: 'gunslinger', weight: 4, group: [1, 2] }, { id: 'steam_brute', weight: 2, group: [1, 1] }, { id: 'urchin_gang', weight: 3, group: [3, 5] }];
R.spawnTables[4] = [{ id: 'cop', weight: 5, group: [2, 3] }, { id: 'mobster', weight: 4, group: [2, 3] }, { id: 'riot_shield', weight: 2, group: [1, 2] }, { id: 'drone', weight: 3, group: [1, 3] }];
R.spawnTables[5] = [{ id: 'security_bot', weight: 4, group: [1, 3] }, { id: 'rival_agent', weight: 4, group: [1, 3] }, { id: 'jetpack_trooper', weight: 3, group: [1, 2] }, { id: 'sentry_turret', weight: 2, group: [1, 2] }];
R.spawnTables[6] = [{ id: 'swarm_drone', weight: 5, group: [4, 7] }, { id: 'swarm_warrior', weight: 3, group: [1, 2] }, { id: 'swarm_spitter', weight: 3, group: [1, 3] }, { id: 'swarm_brood', weight: 1, group: [1, 1] }, { id: 'swarm_stalker', weight: 2, group: [1, 2] }];

// Themed camps per age: each lists [id, min, max] members. A camp's members share a group (aggro together).
export const CAMPS = {
  0: [
    { name: 'Torch-and-pitchfork society', w: 4, m: [['peasant_mob', 4, 6], ['bandit', 0, 1]] },
    { name: 'Bandit hideout', w: 4, m: [['bandit', 2, 3], ['bog_goblin', 1, 2]] },
    { name: 'Wolf pack', w: 3, m: [['wolf', 3, 4]] },
    { name: 'Goblin shinies stash', w: 2, m: [['bog_goblin', 3, 4], ['wolf', 0, 1]] },
    { name: 'Muck patrol', w: 3, m: [['muck_knight', 1, 1], ['peasant_mob', 2, 3]] },
    { name: 'Whelp nest', w: 1, m: [['dragon_whelp', 1, 1], ['bog_goblin', 1, 2]] },
  ],
  1: [
    { name: 'Checkpoint', w: 4, m: [['man_at_arms', 2, 3], ['crossbowman', 1, 2]] },
    { name: 'Kennel', w: 3, m: [['war_dog', 3, 4], ['man_at_arms', 1, 1]] },
    { name: "Knight's errand", w: 2, m: [['knight_heavy', 1, 1], ['man_at_arms', 1, 2]] },
    { name: 'Archery butts', w: 3, m: [['crossbowman', 2, 3], ['man_at_arms', 1, 1]] },
    { name: 'Whelp roost', w: 1, m: [['dragon_whelp', 2, 2], ['war_dog', 1, 2]] },
    { name: 'Wyvern perch', w: .5, m: [['wyvern', 1, 1]] },
  ],
  2: [
    { name: 'Guard post', w: 4, m: [['musketeer', 2, 3], ['fencer', 1, 1]] },
    { name: 'Duelling club', w: 3, m: [['fencer', 2, 3]] },
    { name: 'Laboratory (unlicensed)', w: 3, m: [['alchemist_bomber', 2, 2], ['clockwork_sentry', 0, 1], ['fencer', 0, 1]] },
    { name: 'Clockwork patrol', w: 2, m: [['clockwork_sentry', 1, 1], ['musketeer', 1, 2]] },
    { name: 'Escaped experiment', w: 1, m: [['dragon_whelp', 1, 2], ['alchemist_bomber', 1, 1]] },
  ],
  3: [
    { name: 'Beat patrol', w: 4, m: [['constable', 2, 3]] },
    { name: 'Saloon', w: 3, m: [['gunslinger', 2, 3]] },
    { name: 'Factory floor', w: 2, m: [['steam_brute', 1, 1], ['constable', 1, 2]] },
    { name: 'Urchin gang', w: 3, m: [['urchin_gang', 4, 5]] },
    { name: 'Smoky alley', w: 2, m: [['gunslinger', 1, 1], ['urchin_gang', 2, 3]] },
  ],
  4: [
    { name: 'Patrol car', w: 4, m: [['cop', 2, 3], ['drone', 0, 1]] },
    { name: 'Speakeasy', w: 3, m: [['mobster', 2, 3]] },
    { name: 'Riot line', w: 2, m: [['riot_shield', 2, 2], ['cop', 1, 2]] },
    { name: 'Surveillance', w: 2, m: [['drone', 2, 3], ['cop', 0, 1]] },
  ],
  5: [
    { name: 'Security checkpoint', w: 4, m: [['security_bot', 2, 2], ['sentry_turret', 0, 1]] },
    { name: 'Rival corp strike team', w: 3, m: [['rival_agent', 2, 3], ['jetpack_trooper', 0, 1]] },
    { name: 'Turret nest', w: 2, m: [['sentry_turret', 2, 2], ['security_bot', 1, 1]] },
    { name: 'Air cavalry', w: 2, m: [['jetpack_trooper', 2, 3]] },
  ],
  6: [
    { name: 'Swarm cluster', w: 4, m: [['swarm_drone', 4, 6], ['swarm_warrior', 0, 1]] },
    { name: 'Hive outpost', w: 2, m: [['swarm_brood', 1, 1], ['swarm_spitter', 1, 2], ['swarm_drone', 1, 2]] },
    { name: 'Middle management', w: 3, m: [['swarm_warrior', 2, 2], ['swarm_spitter', 1, 1]] },
    { name: 'Ambush', w: 2, m: [['swarm_stalker', 2, 3], ['swarm_drone', 2, 3]] },
  ],
};

function placeAround(scene, x, y, i, n, rad) {
  const a = (i / Math.max(1, n)) * TAU + rand() * .6;
  for (let k = 0; k < 12; k++) {
    const r = (k ? rand() : .5) * rad + 10, px = x + Math.cos(a + k) * r, py = y + Math.sin(a + k) * r;
    if (!scene.map.walkBlocked(px, py) && !scene.map.walkBlocked(px + 14, py) && !scene.map.walkBlocked(px - 14, py) && !scene.map.walkBlocked(px, py + 14) && !scene.map.walkBlocked(px, py - 14)) return { x: px, y: py };
  }
  return scene.map.randomFloor ? scene.map.randomFloor(scene.rng || { range: (a, b) => a + rand() * (b - a) }, { x, y }, rad) : { x, y };
}
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
function pickW(list) { let t = 0; for (const c of list) t += c.w ?? c.weight ?? 1; let r = rand() * t; for (const c of list) { r -= c.w ?? c.weight ?? 1; if (r <= 0) return c; } return list[0]; }

export const enemyApi = {
  // Spawn a themed group around (x,y). difficulty 1 = normal; higher adds members and hp. Returns the entities.
  spawnCamp(scene, x, y, age = 0, difficulty = 1, opts = {}) {
    age = Math.max(0, Math.min(6, age | 0));
    const camps = (CAMPS[age] || CAMPS[0]).filter(c => !opts.noMini || !c.m.some(m => m[0] === 'wyvern'));
    const camp = opts.camp ? camps.find(c => c.name === opts.camp) || pickW(camps) : pickW(camps);
    const ids = [];
    for (const [id, a, b] of camp.m) { let n = ri(a, b); if (difficulty > 1 && id !== 'wyvern' && id !== 'swarm_brood' && b > 1) n += Math.floor((difficulty - 1) * (rand() * 1.5 + .5)); for (let i = 0; i < n; i++) ids.push(id); }
    if (!ids.length) ids.push(camp.m[0][0]);
    const out = this.spawnSquad(scene, x, y, ids, { difficulty, age, ...opts });
    for (const e of out) e.campName = camp.name;
    return out;
  },
  // Spawn specific ids as one group around (x,y). opts passed to each factory (alert, target, difficulty, sleep, patrol...).
  spawnSquad(scene, x, y, ids, opts = {}) {
    const group = opts.group || newGroup(), out = [], rad = opts.radius || 40 + ids.length * 14;
    ids.forEach((id, i) => {
      const p = ids.length === 1 ? { x, y } : placeAround(scene, x, y, i, ids.length, rad);
      const e = scene.spawnEnemy(id, p.x, p.y, { ...opts, group, sleep: opts.sleep ?? (id === 'wolf' && rand() < .4) });
      if (e) { e.home = { x: p.x, y: p.y }; e.face = Math.atan2(y - p.y, x - p.x) + Math.PI + (rand() - .5); out.push(e); }
    });
    return out;
  },
  guardFor(age) { return GUARDS[Math.max(0, Math.min(6, age | 0))]; },
  // convenience for the heat system: send n guards toward the player from off-screen.
  sendGuards(scene, n = 2, age) {
    age = age ?? G.age; const p = scene.player; if (!p) return [];
    const id = this.guardFor(age), out = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < 12; k++) {
      const a = rand() * TAU, d = 560 + rand() * 160, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (x < 40 || y < 40 || x > scene.map.pw - 40 || y > scene.map.ph - 40 || scene.map.walkBlocked(x, y)) continue;
      const e = scene.spawnEnemy(id, x, y, { alert: true, target: p, age }); if (e) { e.home = { x: p.x, y: p.y }; out.push(e); } break;
    }
    return out;
  },
  ids: () => Object.keys(R.enemies),
};
R.enemyApi = enemyApi;
