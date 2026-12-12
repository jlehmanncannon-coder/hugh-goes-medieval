// Derived econ bonuses: recomputed from researched tech + building levels + crew perks/assignments.
// Player-stat effects (hp, flasks, weapons, upgrades) are applied once as deltas when bought (see tech.js / buildings.js);
// everything here is "soft" economy modifiers that are cheap to recompute and never stored.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';

let cache = null, cacheKey = '';
function key() { const s = G.state; return Object.keys(s.tech).length + '|' + JSON.stringify(s.lair.buildings) + '|' + JSON.stringify(s.crew); }
export function bonuses() {
  if (!G.state) return blank();
  const k = key(); if (cache && k === cacheKey) return cache;
  const b = blank();
  const add = (eff, k = 1) => { if (!eff) return; for (const f in eff) { if (f === 'crimeType') { for (const t in eff.crimeType) b.crimeType[t] = (b.crimeType[t] || 0) + eff.crimeType[t] * k; } else if (typeof eff[f] === 'number' && f in b) b[f] += eff[f] * k; } };
  for (const id in G.state.tech) add(R.tech[id]?.bonus);
  for (const id in G.state.lair.buildings) { const st = G.state.lair.buildings[id], def = R.buildings[id]; if (!def || !st) continue; const lv = st.level || 1; const boosted = Object.values(G.state.crew).some(c => c.recruited && c.assigned === id) ? 1.5 : 1; add(def.bonus, lv * boosted); }
  for (const id in G.state.crew) { const c = G.state.crew[id], def = R.crew[id]; if (!c?.recruited || !def) continue; add(def.perk); if (c.assigned === 'crimes') add(def.crimePerk); }
  b.research = Math.min(.45, b.research); b.yearRate = Math.min(.4, b.yearRate); b.heatGain = Math.min(.6, b.heatGain); b.shop = Math.min(.4, b.shop);
  cache = b; cacheKey = k; return b;
}
function blank() { return { research: 0, income: 0, heatDecay: 0, heatGain: 0, crimeLoot: 0, crimeGold: 0, yearRate: 0, shop: 0, squadLess: 0, crimeTime: 0, crimeType: {} }; }
export const researchMult = () => 1 - bonuses().research;
export const crimeMult = type => 1 + bonuses().crimeLoot + (bonuses().crimeType[type] || 0);
export function invalidate() { cache = null; }
