// Tech tree logic: registers R.tech from techdata, status, costs, research (with effects & age advancement).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { TECH_AGES } from './techdata.js';
import { TECH_SCALE } from './balance.js';
import { ageMult, resOf, bark } from './util.js';
import { researchMult, invalidate } from './stats.js';
import { addYears } from './systems.js';

const CAT_ICON = { weapon: 'sword', body: 'heart', crime: 'mask', build: 'house', logi: 'coin', cap: 'star' };
TECH_AGES.forEach((nodes, age) => {
  for (const t of nodes) {
    const cost = { gold: Math.round(t.g * ageMult(age) * TECH_SCALE[age] / 5) * 5 };
    if (t.r) cost[resOf(age)] = t.r;
    if (t.o && age > 0) cost[resOf(age - 1)] = t.o;
    R.tech[t.id] = { id: t.id, age, name: t.n, icon: t.i || CAT_ICON[t.c], cat: t.c, col: t.p[0], row: t.p[1], req: t.q || [], cost, years: t.y, desc: t.d, eff: t.eff || null, bonus: t.bonus || null, capstone: t.c === 'cap' };
  }
});
export const techOfAge = age => Object.values(R.tech).filter(t => t.age === age);

export function capFlags(t) {
  const a = R.ages[t.age]; if (!a) return [];
  const out = [];
  if (t.age < 6) out.push({ flag: 'boss_' + a.boss, label: `Defeat ${bossName(a.boss)}` });
  out.push({ flag: `story_age${t.age}_ready`, label: t.age < 6 ? `Finish the ${a.name.replace(/^The /, '')} story` : 'Rally the galaxy (story)' });
  return out;
}
const bossName = id => ({ gristlemaw: 'Gristlemaw', baron_bastion: 'Baron Bastion', maestro_volo: 'Maestro Volo', iron_matron: 'the Iron Matron', general_tantrum: 'General Tantrum', rival_rocket: 'the Rival Rocket', swarm_overmind: 'the Overmind' }[id] || id);

export function techCost(t) { const m = researchMult(); const c = {}; for (const k in t.cost) c[k] = k === 'gold' ? Math.ceil(t.cost[k] * m / 5) * 5 : t.cost[k]; return c; }
// status: researched | available (prereqs ok, can afford) | ready (prereqs ok, can't afford) | gated (capstone flags missing) | locked (prereqs missing / future age)
export function techStatus(t) {
  const s = G.state; if (s.tech[t.id]) return 'researched';
  if (t.age > s.age) return 'future';
  if (!t.req.every(r => s.tech[r])) return 'locked';
  if (t.capstone && !capFlags(t).every(f => G.flag(f.flag))) return 'gated';
  return G.canAfford(techCost(t)) ? 'available' : 'ready';
}

export function research(id, { free = false, silent = false } = {}) {
  const t = R.tech[id], s = G.state; if (!t || s.tech[id]) return false;
  if (!free) { const st = techStatus(t); if (st !== 'available') return false; if (!G.spend(techCost(t), 'tech:' + id)) return false; }
  s.tech[id] = true; invalidate();
  applyEffects(t);
  addYears(t.years, 'tech');
  if (!silent) { G.sfx('research'); const p = G.scene?.player; if (p) G.fx('levelup', G.scene, p.x, p.y); }
  bus.emit('tech:researched', { id });
  if (t.capstone) {
    if (t.age >= 6) { G.flag('econ_hive_assault', true); if (!silent) bark('Fleet assembled. Unsubscribe link located. Proceeding to the Hive. Politely.'); }
    else setTimeout(() => G.advanceAge(), silent ? 0 : 900);
  }
  return true;
}
export function grantWeapon(id) {
  const p = G.state.player;
  if (R.weaponsApi?.grant) { try { R.weaponsApi.grant(id); return; } catch (e) { console.error(e); } }
  if (!p.weapons.includes(id)) { p.weapons.push(id); if (p.equipped.length < 4) p.equipped.push(id); bus.emit('weapon:gained', { id }); }
}
export function applyEffects(e) {
  const eff = e.eff; if (!eff) return;
  const p = G.state.player, ent = G.scene?.player;
  if (eff.weapon) grantWeapon(eff.weapon);
  if (eff.maxHp) { p.maxHp += eff.maxHp; if (ent && ent.maxHp != null) { ent.maxHp += eff.maxHp; ent.hp = Math.min(ent.maxHp, (ent.hp || 0) + eff.maxHp); } }
  if (eff.maxStamina) { p.maxStamina += eff.maxStamina; if (ent && ent.maxStamina != null) ent.maxStamina += eff.maxStamina; }
  if (eff.maxFlasks) { p.maxFlasks += eff.maxFlasks; p.flasks = (p.flasks || 0) + eff.maxFlasks; if (ent && ent.flasks != null) ent.flasks += eff.maxFlasks; }
  if (eff.up) { const u = p.upgrades; for (const k in eff.up) { const mult = /Mult$/.test(k); u[k] = (u[k] ?? (mult ? 1 : 0)) + eff.up[k]; } }
  bus.emit('upgrades:changed', {});
}
// what a node unlocks (crimes & buildings that name it as their tech)
export function unlocksOf(id) {
  const out = [];
  for (const c of Object.values(R.crimes)) if (c.tech === id) out.push('Crime: ' + c.name);
  for (const b of Object.values(R.buildings)) if (b.tech === id) out.push('Building: ' + b.name);
  return out;
}
R.econ = Object.assign(R.econ || {}, { research, techStatus, techCost, grantWeapon });
