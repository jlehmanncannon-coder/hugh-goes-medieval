// Age 3 tech tree (Smoggening): Industry (the four keystones: Steam Engine, Railway, Telegraph, Dynamo),
// Arms (gunplay upgrades that feed the Six-Count, ricochets, hats and the Kettle) and Society (crime + survival).
// Keeps the base ids other modules reference (t3_plates, t3_stetho, t3_works, t3_fixer, t3_saber, t3_knees, t3_cap).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { ageMult } from '../../econ/util.js';
import { TECH_SCALE } from '../../econ/balance.js';
import { isA3, tech } from './util3.js';

const AGE = 3;
const gold = g => Math.round(g * .72 * ageMult(AGE) * TECH_SCALE[AGE] / 5) * 5; // more nodes than the base tree: each is cheaper
function node(id, o) {
  const prev = R.tech[id] || {};
  const cost = { gold: gold(o.g) }; if (o.r) cost.coal = o.r; if (o.o) cost.saltpeter = o.o;
  R.tech[id] = { ...prev, id, age: AGE, name: o.n ?? prev.name, icon: o.icon ?? prev.icon ?? 'gear', cat: o.c ?? prev.cat ?? 'logi', col: o.p[0], row: o.p[1], req: o.q || [], cost, years: o.y, desc: o.d ?? prev.desc, eff: o.eff ?? prev.eff ?? null, bonus: o.bonus ?? prev.bonus ?? null, capstone: o.c === 'cap', keystone: !!o.key };
}
// remove base age-3 nodes the story now covers (revolver from M1, dynamite from M3, shotgun from M7)
for (const id of ['t3_revolver', 't3_shotgun', 't3_dynamite', 't3_tweed', 't3_tonic', 't3_rail']) delete R.tech[id];

// ---- Industry (row 0): the road to the Modern age
node('t3_coal_mining', { n: 'Deep Coal Mining', icon: 'pick', c: 'logi', p: [0, 0], g: 90, r: 3, y: 3, bonus: { income: .08 }, d: 'Dig deeper. Find more darkness. Burn it. Coal from enemies and heaps +50%. Lair income +8%.' });
node('t3_steam_engine', { n: 'The Steam Engine (Safer Edition)', icon: 'gear', c: 'logi', key: true, p: [1, 0], q: ['t3_coal_mining'], g: 130, r: 5, y: 5, d: 'KEYSTONE. Now with a safety valve. Wattle calls it "the coward\'s whistle". Installs the KETTLE on Hugh\'s back if he somehow doesn\'t have one.' });
node('t3_factory', { n: 'The Factory System', icon: 'factory', c: 'logi', p: [2, 0], q: ['t3_steam_engine'], g: 150, r: 6, y: 4, bonus: { income: .25 }, d: 'Everyone does one thing, forever. Productivity soars. So does sadness. Lair income +25%.' });
node('t3_cheap_steel', { n: 'Cheap Steel', icon: 'anvil', c: 'body', p: [3, 0], q: ['t3_factory'], g: 150, r: 6, y: 3, eff: { maxHp: 20, up: { armor: .04 } }, d: 'Iron, but with ambition. +20 HP, slight armor.' });
node('t3_railway', { n: 'The Railway', icon: 'gear', c: 'logi', key: true, p: [4, 0], q: ['t3_cheap_steel'], g: 190, r: 9, o: 4, y: 6, bonus: { yearRate: .04 }, d: 'KEYSTONE. A road that only goes where it\'s told. Hugh relates. Progress 4% faster.' });
node('t3_telegraph', { n: 'The Telegraph', icon: 'bolt', c: 'logi', key: true, p: [5, 0], q: ['t3_railway'], g: 170, r: 6, y: 3, bonus: { research: .05 }, d: 'KEYSTONE. Instant messaging, one beep at a time. STOP. Research 5% cheaper.' });
node('t3_dynamo', { n: 'The Dynamo (Experimental)', icon: 'bolt', c: 'logi', key: true, p: [6, 0], q: ['t3_telegraph'], g: 210, r: 10, o: 5, y: 5, eff: { maxFlasks: 1 }, d: 'KEYSTONE. Electricity! Hugh can finally charge without licking a lightning rod. +1 Flask.' });
node('t3_combustion', { n: 'Internal Combustion (Theory)', icon: 'gear', c: 'logi', p: [7, 0], q: ['t3_dynamo'], g: 150, r: 6, y: 3, bonus: { research: .04, yearRate: .02 }, d: 'A steam engine that\'s angry inside. Research 4% cheaper, progress 2% faster. Modern engines will thank you.' });

// ---- Arms (rows 1-2): gunplay
node('t3_brass', { n: 'Brass Cartridges', icon: 'gun', c: 'weapon', p: [0, 1], g: 80, r: 3, y: 2, eff: { up: { reloadMult: .2 } }, d: 'Bullet, powder and spark in one tidy package. Like a lunchbox of violence. Reloads 20% faster.' });
node('t3_rifled', { n: 'Rifled Barrels', icon: 'gun', c: 'weapon', p: [1, 1], q: ['t3_brass'], g: 110, r: 4, y: 3, eff: { up: { dmgMult: .12 } }, d: 'Spin the bullet. It goes where you mean. Mostly. Damage +12%.' });
node('t3_geometry', { n: 'Applied Geometry', icon: 'scroll', c: 'weapon', p: [2, 1], q: ['t3_rifled'], g: 120, r: 4, y: 2, d: 'Revolver bullets ricochet TWICE off iron, and the Courtesy Line shows both bounces. Angles are just apologies you can plan.' });
node('t3_smokeless', { n: 'Smokeless Powder', icon: 'bomb', c: 'weapon', p: [3, 1], q: ['t3_geometry'], g: 120, o: 5, r: 2, y: 2, eff: { up: { dmgMult: .08 } }, d: 'Finally you can see who you\'re apologising to. Damage +8%.' });
node('t3_saber', { c: 'weapon', p: [0, 2], g: 90, r: 3, o: 3, y: 3 });
node('t3_blasting', { n: 'Blasting Caps', icon: 'bomb', c: 'weapon', p: [1, 2], q: ['t3_brass'], g: 100, o: 4, r: 3, y: 2, eff: { weapon: 'dynamite' }, d: 'Explosions on a schedule. Fingers cried a little. Grants dynamite and +3 sticks whenever you rest.' });
node('t3_hat', { n: 'Reinforced Hat', icon: 'heart', c: 'body', p: [2, 2], q: ['t3_rifled'], g: 100, r: 3, y: 2, d: 'An iron-lined top hat. The Hat Tip window is longer and every caught bullet gives TWO rounds.' });
node('t3_regulator', { n: 'Pressure Regulator', icon: 'gear', c: 'body', p: [3, 2], q: ['t3_steam_engine'], g: 110, r: 4, y: 2, d: 'The Kettle\'s Redline creeps up slower and a blown gasket only stuns briefly. Wattle calls it "cheating". It is.' });

// ---- Body (row 3)
node('t3_waistcoat', { n: 'The Armoured Waistcoat', icon: 'heart', c: 'body', p: [0, 3], g: 100, r: 3, y: 2, eff: { maxHp: 25, up: { armor: .05 } }, d: 'Fashionable. Bulletproof-ish. Pick one, the tailor said. Hugh picked both. +25 HP, armor.' });
node('t3_germ', { n: 'Germ Theory', icon: 'flask', c: 'body', p: [1, 3], q: ['t3_waistcoat'], g: 110, r: 4, y: 3, eff: { maxFlasks: 1, up: { healMult: .3 } }, d: 'Wash your hands. That\'s it. That\'s the whole breakthrough. +1 Flask, heals 30% stronger.' });
node('t3_knees', { c: 'body', p: [2, 3], q: ['t3_waistcoat'], g: 120, r: 5, o: 3, y: 3 });

// ---- Society (row 4): crime and the lair
node('t3_penny', { n: 'The Penny Press', icon: 'quill', c: 'crime', p: [0, 4], g: 80, r: 2, y: 2, bonus: { heatDecay: .25 }, d: 'News for a penny. Truth sold separately. Heat fades 25% faster; tearing down wanted posters cools you more.' });
node('t3_plates', { c: 'crime', p: [1, 4], g: 100, r: 4, o: 3, y: 3 });
node('t3_stetho', { c: 'crime', p: [2, 4], q: ['t3_plates'], g: 140, r: 5, o: 4, y: 3 });
node('t3_standard_time', { n: 'Standard Time', icon: 'gear', c: 'crime', p: [3, 4], q: ['t3_railway'], g: 120, r: 4, y: 2, bonus: { crimeTime: .15, research: .03 }, d: 'Every clock agrees. Except the one in the square. It never will. Crime timers +15%, research 3% cheaper.' });
node('t3_joint_stock', { n: 'The Joint-Stock Company', icon: 'coin', c: 'crime', p: [4, 4], q: ['t3_penny'], g: 150, r: 5, y: 3, bonus: { income: .2, crimeGold: .1 }, d: 'It\'s like a crime, but legal and everyone\'s in it. Income +20%, crime gold +10%.' });
node('t3_works', { c: 'build', p: [5, 4], q: ['t3_steam_engine'], g: 160, r: 7, o: 4, y: 3 });
node('t3_fixer', { c: 'build', p: [6, 4], q: ['t3_stetho'], g: 150, r: 6, o: 4, y: 3 });

// ---- Capstone
node('t3_cap', { n: 'Electricity, Allegedly', icon: 'bolt', c: 'cap', p: [8, 2], q: ['t3_dynamo'], g: 380, r: 20, o: 8, y: 15, d: 'ADVANCE TO THE MODERN ERA (BETA). Requires all four keystones, the Iron Matron derailed and Smogport\'s story finished. Lightning, but in a box, but on purpose.' });

// side effects
bus.on('tech:researched', ({ id }) => {
  if (id === 't3_steam_engine') G.flag('a3_kettle', true);
  if (id === 't3_blasting') { const sp = G.state.player; sp.ammo.dynamite = (sp.ammo.dynamite || 0) + 3; }
});
bus.on('checkpoint:rest', () => { if (tech('t3_blasting') && isA3()) { const sp = G.state.player; sp.ammo.dynamite = Math.max(sp.ammo.dynamite || 0, 3); } });
// coal from enemies +50% with Deep Coal Mining
const origGive = G.give;
G.give = function (bundle, reason, ...rest) {
  if (bundle && isA3() && tech('t3_coal_mining') && bundle.coal > 0 && typeof reason === 'string' && reason.startsWith('loot:')) bundle = { ...bundle, coal: Math.round(bundle.coal * 1.5) };
  return origGive.call(this, bundle, reason, ...rest);
};
