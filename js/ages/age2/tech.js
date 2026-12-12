// Age 2 tech: five new nodes and a rebalance of the age's calendar years to ~110 (was 146).
import { R } from '../../core/registry.js';
import { TECH_SCALE } from '../../econ/balance.js';
import { ageMult, resOf } from '../../econ/util.js';

const AGE = 2;
const NEW = [
  { id: 't2_cartridge', n: 'Waxed Paper Cartridges', i: 'gun', c: 'weapon', p: [2, 0], q: ['t2_flintlock'], g: 120, r: 5, o: 2, y: 3, d: 'Reload steps 25% faster. Powder and ball pre-wrapped in paper. Bite, pour, ram. I do not have teeth, so I use a small tasteful clamp.' },
  { id: 't2_escapement', n: 'Clockwork Escapement', i: 'gear', c: 'body', p: [3, 0], q: ['t2_cartridge'], g: 140, r: 6, y: 3, eff: { maxStamina: 10 }, d: '+10 Stamina, and Unwinding a clockwork sentry takes half as long. Lucia drew this in the margin. Of the margin.' },
  { id: 't2_credit', n: 'Letters of Credit', i: 'scroll', c: 'crime', p: [3, 3], q: ['t2_press'], g: 150, r: 6, y: 2, bonus: { crimeGold: .05 }, d: 'Bank interest doubled, crime gold +5%. A piece of paper that says another piece of paper is money. Nobody question this. Ever.' },
  { id: 't2_jointstock', n: 'Joint-Stock Company', i: 'coin', c: 'logi', p: [3, 1], q: ['t2_banking'], g: 170, r: 7, o: 3, y: 3, bonus: { income: .2 }, d: 'Lair income +20%. Many people own a small piece of my crimes. If it explodes, it is nobody\'s fault. Required for the Charter.' },
  { id: 't2_helio', n: 'Heliocentrism', i: 'star', c: 'logi', p: [4, 3], q: ['t2_persp'], g: 110, r: 4, y: 0, bonus: { research: .05 }, d: 'Research 5% cheaper. Costs zero years: the sun was always in the middle, we just had to stop arguing about it.' },
];
NEW.forEach(t => {
  const cost = { gold: Math.round(t.g * ageMult(AGE) * TECH_SCALE[AGE] / 5) * 5 }; if (t.r) cost[resOf(AGE)] = t.r; if (t.o) cost[resOf(AGE - 1)] = t.o;
  R.tech[t.id] = { id: t.id, age: AGE, name: t.n, icon: t.i, cat: t.c, col: t.p[0], row: t.p[1], req: t.q || [], cost, years: t.y, desc: t.d, eff: t.eff || null, bonus: t.bonus || null, capstone: false };
});
// calendar rebalance (years per node): base 146 -> 99, plus 11 for the new nodes = 110
const YEARS = { t2_rapier: 6, t2_flintlock: 7, t2_ruff: 6, t2_quill: 6, t2_blunder: 7, t2_persp: 6, t2_cardio: 6, t2_banking: 7, t2_powder: 7, t2_tincture: 7, t2_press: 8, t2_patron: 8, t2_cap: 18 };
for (const id in YEARS) if (R.tech[id]) R.tech[id].years = YEARS[id];
if (R.tech.t2_cap && !R.tech.t2_cap.req.includes('t2_jointstock')) R.tech.t2_cap.req = [...R.tech.t2_cap.req, 't2_jointstock'];
