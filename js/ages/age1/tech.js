// Feudal Bit tech additions (fills the empty cells of the age-1 grid). The trebuchet is part of the critical path:
// the siege mission needs it, and the capstone now lists it as a prerequisite.
import { R } from '../../core/registry.js';
import { G } from '../../core/game.js';
import { bus } from '../../core/bus.js';
import { TECH_SCALE } from '../../econ/balance.js';
import { ageMult, resOf } from '../../econ/util.js';
import { hughBark } from './common.js';

const NODES = [
  { id: 'a1_bloomery', n: 'Bloomery (Bloom Responsibly)', i: 'anvil', c: 'build', p: [2, 1], q: ['t1_smithy'], g: 120, r: 5, o: 3, y: 2, bonus: { income: .08 },
    d: 'Lair income +8%. A furnace that makes iron "blooms". Gudrun says they are not flowers. I have stopped watering them.' },
  { id: 'a1_trebuchet', n: 'Trebuchet (From First Principles)', i: 'castle', c: 'weapon', p: [3, 0], q: ['t1_crossbow'], g: 160, r: 8, o: 4, y: 2, bonus: { crimeType: { heist: .15 } },
    d: 'Required for the Siege of Castle Bastion. Master Pulley\'s plans say "Counterweight: heavy. Arm: long. Aim: pray." I fixed the fourth one.' },
  { id: 'a1_plate_harness', n: 'Plate Harness (Fitted)', i: 'heart', c: 'body', p: [3, 2], q: ['t1_leeches'], g: 150, r: 7, y: 2, eff: { maxHp: 20, up: { armor: .03 } },
    d: '+20 HP and a little armour. Gudrun measured me twice and cut once. She cut the measuring tape.' },
  { id: 'a1_trip_hammer', n: 'Water-Powered Trip-Hammer', i: 'hammer', c: 'logi', p: [3, 3], q: ['t1_guild'], g: 150, r: 6, o: 4, y: 2, bonus: { crimeGold: .06, income: .05 },
    d: 'Crime gold +6%, income +5%. It hammers iron. It also hammered the floor, the cat and, once, the priest. Scope narrowed.' },
  { id: 'a1_clock', n: 'Mechanical Clock', i: 'gear', c: 'logi', p: [4, 3], q: ['a1_trip_hammer'], g: 180, r: 8, y: 2, bonus: { research: .04, yearRate: .03 },
    d: 'Research 4% cheaper. Peasants can now be late with precision. Monks are furious: they had a monopoly on "when".' },
];
for (const t of NODES) {
  if (R.tech[t.id]) continue;
  const cost = { gold: Math.round(t.g * ageMult(1) * TECH_SCALE[1] / 5) * 5 }; if (t.r) cost[resOf(1)] = t.r; if (t.o) cost[resOf(0)] = t.o;
  R.tech[t.id] = { id: t.id, age: 1, name: t.n, icon: t.i, cat: t.c, col: t.p[0], row: t.p[1], req: t.q || [], cost, years: t.y, desc: t.d, eff: t.eff || null, bonus: t.bonus || null, capstone: false };
}
const cap = R.tech.t1_cap; if (cap && !cap.req.includes('a1_trebuchet')) cap.req = [...cap.req, 'a1_trebuchet'];

const LINES = {
  a1_bloomery: 'Gudrun: "It blooms! Do NOT smell the bloom."',
  a1_trebuchet: 'Hugh: "A trebuchet. The original long-distance delivery service."',
  a1_plate_harness: 'Gudrun: "Breathe in. You don\'t breathe? Even better."',
  a1_trip_hammer: 'Gudrun: "It works! It only hit me twice! Personal best!"',
  a1_clock: 'Hugh: "Now the whole valley knows exactly how late the Baron\'s taxes are."',
};
bus.on('tech:researched', d => { if (G.state?.age === 1 && LINES[d?.id]) setTimeout(() => hughBark(LINES[d.id], { force: true }), 1200); });
