// Extra Muck Ages tech (free cells of the age-0 tree). Cheap in years on purpose: the base
// tree already spends ~122 years, so the seven extra nodes cost 9 years in all (131 total). Effects are read by the
// age-0 code (makedo.js, enemies.js, gristlemaw.js) via G.state.tech[id].
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';

const NODES = [
  { id: 'muck_gyro', n: 'Load-Bearing Furniture', i: 'gear', c: 'weapon', p: [2, 1], q: ['t0_sword'], g: 95, r: 4, y: 1,
    d: 'Junk picked up fresh gains +1 durability. Hugh tightens every stool leg he meets. He cannot help it.' },
  { id: 'muck_wheelbarrow', n: 'The Wheelbarrow', i: 'boot', c: 'body', p: [3, 0], q: ['t0_legday'], g: 90, r: 4, y: 1,
    d: 'Hugh can roll while carrying heavy loot. One wheel, two handles, infinite smugness.' },
  { id: 'muck_dragon_lore', n: 'Dragon Lore (Mostly Gossip)', i: 'scroll', c: 'weapon', p: [4, 0], q: ['muck_wheelbarrow'], g: 110, r: 4, y: 2,
    d: 'Gristlemaw\'s "Ow, My Back" stun lasts 1.7 s instead of 1.2, and blunt hits ground whelps for 3 s. Sourced from three grandmothers and a goat.' },
  { id: 'muck_soap', n: 'Soap', i: 'flask', c: 'body', p: [3, 2], q: ['t0_still'], g: 90, r: 3, y: 1, discountFlag: 'a0_soap_discount',
    d: 'Burning hurts half as much. Ash, fat, boiling water and a hygiene revolution. Half price after "Second Opinion".' },
  { id: 'muck_mudcoat', n: 'Artisanal Mud', i: 'heart', c: 'body', p: [4, 2], q: ['muck_soap'], g: 70, r: 3, y: 1,
    d: 'Mud Coat lasts 18 s and absorbs 4 hits. Having invented soap, Hugh immediately reinvents mud. Small-batch, locally sourced.' },
  { id: 'muck_numerals', n: 'The Number Zero', i: 'coin', c: 'logi', p: [3, 3], q: ['t0_ledger'], g: 120, r: 5, y: 1, bonus: { research: .04, crimeGold: .05, crimeType: { forgery: .25 } }, discountFlag: 'a0_zero_discount',
    d: 'Research 4% cheaper, crime gold +5%, forgery +25%. Nothing, finally, is something. Half price after "Zero Day".' },
  { id: 'muck_watermill', n: "Edwyna's Watermill", i: 'house', c: 'logi', p: [4, 3], q: ['muck_numerals'], g: 130, r: 5, y: 2, bonus: { income: .15, heatGain: .05 }, discountFlag: 'a0_mill_ally',
    d: 'Lair income +15%, Heat gain -5%. A mill that grinds grain and, on weekends, alibis. Half price once the mill is safe.' },
];

const CAT_ICON = { weapon: 'sword', body: 'heart', crime: 'mask', build: 'house', logi: 'coin', cap: 'star' };
for (const t of NODES) {
  const base = { gold: Math.round(t.g * .7 / 5) * 5, timber: t.r };
  const def = { id: t.id, age: 0, name: t.n, icon: t.i || CAT_ICON[t.c], cat: t.c, col: t.p[0], row: t.p[1], req: t.q || [], years: t.y, desc: t.d, eff: t.eff || null, bonus: t.bonus || null, capstone: false, a0: true };
  Object.defineProperty(def, 'cost', { enumerable: true, get() { const half = t.discountFlag && G.state && G.flag(t.discountFlag); return half ? { gold: Math.max(5, Math.round(base.gold / 10) * 5), timber: Math.ceil(base.timber / 2) } : base; } });
  R.tech[t.id] = def;
}
export const MUCK_TECH = NODES.map(t => t.id);
