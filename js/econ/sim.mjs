// Headless economy sanity check: `node js/econ/sim.mjs` (not loaded by the game).
// Simulates income vs. tech costs per age for three player profiles and prints minutes-to-capstone,
// share of the tree researched, and the calendar year at the end of each age.
import { TECH_AGES } from './techdata.js';
import { TYPE, CRIME_DEFS } from './crimedata.js';
import { AGE_MULT, SIM_INCOME_BUILDINGS, SIM_KILL_GOLD, TECH_SCALE, PASSIVE_SECONDS_PER_YEAR, DEATH_YEARS } from './balance.js';

const PROFILES = {
  speedy: { minPerAge: 16, killsPerMin: 3, crimeEvery: 2.5, success: .9, deaths: 2, buyAll: false },
  decent: { minPerAge: 20, killsPerMin: 2.5, crimeEvery: 2, success: .85, deaths: 3, buyAll: true },
  sloppy: { minPerAge: 32, killsPerMin: 2, crimeEvery: 3, success: .6, deaths: 8, buyAll: true },
};
function capPath(age) {
  const nodes = TECH_AGES[age], byId = Object.fromEntries(nodes.map(n => [n.id, n])), need = new Set();
  const walk = id => { if (need.has(id)) return; need.add(id); for (const q of byId[id].q || []) walk(q); };
  walk(nodes.find(n => n.c === 'cap').id); return need;
}
function run(name, P, quiet) {
  let total = 0, gold = 0, res = new Array(7).fill(0), year = 1066, disc = 0, yr = 0, out = [];
  for (let age = 0; age < 7; age++) {
    const M = AGE_MULT[age], TS = TECH_SCALE[age], nodes = TECH_AGES[age], path = capPath(age), crimes = CRIME_DEFS.filter(c => c.age === age);
    const bought = new Set(); let capAt = null, done = new Map();
    const capCost = () => [...path].filter(id => !bought.has(id)).reduce((a, id) => a + nodes.find(n => n.id === id).g * M * TS * (1 - disc), 0);
    for (let min = 0; min < 90; min += .25) {
      // income for this quarter minute
      gold += P.killsPerMin * .25 * SIM_KILL_GOLD * M; if (Math.random() < P.killsPerMin * .25 * .3) res[age]++;
      const bLvl = Math.min(3, 1 + Math.floor(min / 8)); gold += SIM_INCOME_BUILDINGS[age] * M * bLvl * .25 * (min > 3 ? 1 : 0);
      if (Math.random() < .25 / P.crimeEvery && Math.random() < P.success) {
        const c = crimes[Math.floor(Math.random() * crimes.length)], T = TYPE[c.type], n = done.get(c.id) || 0, k = n ? .8 : 1.25;
        gold += T.gold * M * k * 1.15; res[age] += Math.round(T.res * k); if (age) res[age - 1] += Math.round(T.old * k); done.set(c.id, n + 1);
      }
      // spend: capstone path first, then (if buyAll) the rest, cheapest first
      const cands = nodes.filter(n => !bought.has(n.id) && (n.q || []).every(q => bought.has(q))).sort((a, b) => (path.has(b.id) - path.has(a.id)) || a.g - b.g);
      for (const n of cands) {
        if (!path.has(n.id) && (!P.buyAll || gold < n.g * M * TS * (1 - disc) + .5 * capCost())) continue;
        const g = Math.ceil(n.g * M * TS * (1 - disc)), r = n.r || 0, o = age ? (n.o || 0) : 0;
        // the fence sells materials at 1.7x value (8u each): buy any shortfall if gold allows
        const price = 8 * 1.7 * M, shortR = Math.max(0, r - res[age]), shortO = age ? Math.max(0, o - res[age - 1]) * (8 * 1.7 * AGE_MULT[age - 1]) / price : 0;
        if (gold - g >= (shortR + shortO) * price && (shortR + shortO) > 0) { gold -= (shortR + shortO) * price; res[age] += shortR; if (age) res[age - 1] = Math.max(res[age - 1], o); }
        if (gold >= g && res[age] >= r && (!age || res[age - 1] >= o)) {
          if (n.c === 'cap' && min < P.minPerAge * .75) continue; // capstone also waits on boss + story (~75% of the age)
          gold -= g; res[age] -= r; if (age) res[age - 1] -= o; bought.add(n.id);
          disc = Math.min(.45, disc + (n.bonus?.research || 0)); yr = Math.min(.4, yr + (n.bonus?.yearRate || 0));
          year += n.y * (1 - yr);
          if (n.c === 'cap') capAt = min;
        }
      }
      if (capAt != null) break;
    }
    const spent = capAt ?? 90;
    year += spent * 60 / PASSIVE_SECONDS_PER_YEAR + P.deaths * DEATH_YEARS;
    total += spent; out.push({ age, capAt: capAt == null ? 'NOT YET' : capAt.toFixed(1) + 'm', tree: `${bought.size}/${nodes.length}`, year: Math.round(year), leftover: Math.round(gold / M) + 'u' });
  }
  if (!quiet) { console.log(`\n== ${name} == (total ${Math.round(total)} min)`); console.table(out); }
  return Math.round(year);
}
const results = {};
for (const [n, P] of Object.entries(PROFILES)) { const ys = []; for (let i = 0; i < 20; i++) ys.push(run(n, P, i > 0)); results[n] = { min: Math.min(...ys), avg: Math.round(ys.reduce((a, b) => a + b) / ys.length), max: Math.max(...ys) }; }
console.log('\nFinal year (score) over 20 runs:'); console.table(results);
