// Castlereach set dressing for the Feudal Bit expansion: extra anchors (abbey, smithy, tourney field, siege line,
// toll bridge...), five new crimes (registered with the shared crime runners), and a few interactive POIs
// (the pillory, the indulgence box, the heraldry board). Only touches the castlereach region.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { TYPE } from '../../econ/crimedata.js';
import { rewardFor } from '../../econ/crimes.js';
import { makeRng } from '../../core/math.js';
import { F, TITLES, GOLD, INK, WHITE, TEAL, RED, hughBark, label, addHeatSafe, burst } from './common.js';

const TILE = 40, wc = t => t * TILE + 20;
// tile positions (nudged to the nearest floor at build time)
export const SPOTS = {
  a1_wat: [61, 95], a1_gudrun: [79, 69], a1_pim: [72, 76], a1_odo: [21, 61], a1_abbot: [13, 63], a1_mags: [30, 44],
  a1_tourney: [30, 84], a1_roderick: [32, 82], a1_motte: [22, 42], a1_siege: [70, 40], a1_treb: [66, 42], a1_breach: [73, 32],
  a1_dummy: [82, 72], a1_pillory: [67, 77], a1_indulge: [17, 66], a1_herald: [74, 69],
  a1_crime_7: [24, 56], a1_crime_8: [44, 40], a1_crime_9: [10, 54], a1_crime_10: [98, 84], a1_bell: [46, 56],
  a1_nest: [100, 16], a1_guano_1: [108, 62], a1_guano_2: [12, 22], a1_guano_3: [100, 80],
};

const reg = R.regions.castlereach;
if (reg && !reg.a1wrapped) {
  reg.a1wrapped = true;
  const oBuild = reg.build;
  reg.build = function (scene, rng) {
    oBuild.call(this, scene, rng);
    try {
      const r = makeRng(1066);
      for (const [k, [tx, ty]] of Object.entries(SPOTS)) {
        if (scene.anchors[k]) continue;
        let x = wc(tx), y = wc(ty);
        if (scene.map.walkBlocked(x, y)) { const p = scene.map.randomFloor(r, { x, y }, 140); if (p) { x = p.x; y = p.y; } }
        scene.anchors[k] = { x, y, r: 1 };
      }
    } catch (e) { console.error('[age1 world]', e); }
  };
}

// ---------------------------------------------------------------- crimes (shared runners, new anchors)
const NEW_CRIMES = [
  { id: 'fd_tax_cart', age: 1, region: 'castlereach', anchor: 'crime_6', type: 'highway', cart: 'cart', name: 'Tax Cart Interception',
    desc: 'The Baron\'s tax cart rolls down Castle Road with an escort of men-at-arms. Escorts surrender when the morale breaks. Ransom them. It is basically a refund.' },
  { id: 'fd_relic_forgery', age: 1, region: 'castlereach', anchor: 'a1_crime_7', type: 'forgery', doc: 'will', name: 'Relic Forgery',
    desc: 'The Abbey sells the toe bones of Saint Bertilde. She has, by current count, ninety-one toes. One more cannot hurt.' },
  { id: 'fd_toll_bridge', age: 1, region: 'castlereach', anchor: 'a1_crime_8', type: 'racket', client: 'Toll-keeper Dunstan', name: 'Toll Bridge Racket',
    desc: 'Dunstan charges a toll for crossing his bridge. I charge Dunstan a toll for charging a toll. It is tolls all the way down.' },
  { id: 'fd_scriptorium', age: 1, region: 'castlereach', anchor: 'a1_crime_9', type: 'heist', tech: 't1_guild', name: 'The Scriptorium Job',
    desc: 'The Abbey keeps the Baron\'s deeds, the tithe rolls and a very nice gold chalice in one room. With one lock. Monks are trusting people.' },
  { id: 'fd_iron_smuggling', age: 1, region: 'castlereach', anchor: 'a1_crime_10', type: 'smuggle', tech: 't1_smithy', cargo: 'crate', name: 'Iron Smuggling',
    desc: 'Ironhollow ore, minus the Baron\'s cut, delivered straight to Gudrun. The Baron calls it smuggling. I call it supply-chain optimisation.' },
];
for (const c of NEW_CRIMES) {
  if (R.crimes[c.id]) continue;
  const T = TYPE[c.type]; if (!T) continue;
  R.crimes[c.id] = { ...c, how: T.how, icon: T.icon, heat: T.heat, cooldown: T.cd, estimate() { return rewardFor(this, 1); }, start(scene) { R.econ?.startCrime ? R.econ.startCrime(scene, this) : null; } };
}
// the shared start() closure lives in econ/crimes.js; borrow it from any existing crime so runners stay shared
const donor = Object.values(R.crimes).find(c => c.id === 'rob_caravan');
if (donor) for (const c of NEW_CRIMES) if (R.crimes[c.id]) R.crimes[c.id].start = donor.start;

// Mags itemizes ambush payouts (+10%) once she has joined
bus.on('crime:completed', d => {
  if (!G.state || G.state.age !== 1 || !G.flag('a1_mags')) return;
  const c = R.crimes[d?.id]; if (!c || !['highway', 'heist'].includes(c.type) || !d.reward?.gold) return;
  const extra = Math.round(d.reward.gold * .1); G.give({ gold: extra }, 'mags');
  setTimeout(() => G.toast(`Mags' invoice: bolts ×${3 + (extra % 7)}, "emotional labour" ×1, itemized surcharge +${extra}g`), 1600);
});

// ---------------------------------------------------------------- POIs
class Poi extends Entity {
  constructor(x, y, kind) {
    super({ x, y, r: 16, mass: Infinity, team: 'neutral', layer: 1, solid: false }); this.kind = kind; this.tags.add('a1_poi'); this.t = 0;
    const L = { pillory: 'Inspect the pillory', indulge: 'Buy an Indulgence (−20 Heat)', herald: 'Read the heraldry board' };
    this.interact = { label: L[kind], range: 40, fn: () => this.use() };
  }
  use() {
    const f = F();
    if (this.kind === 'pillory') {
      hughBark(G.flag('a1_pillory_freed') ? 'Empty. The pillory has been rehabilitated. It is a bench now.' : pick2(['"Guilty of: whistling." He has been here three days.', 'I released Ned from the pillory. He thanked me and then put himself back in. "Habit."']), { force: true });
      if (!G.flag('a1_pillory_freed')) { G.flag('a1_pillory_freed', true); G.give({ gold: 15 }, 'pillory'); }
    } else if (this.kind === 'indulge') {
      const cost = 40 * (1 + f.indulgences * .5) | 0;
      if (!G.spend({ gold: cost }, 'indulgence')) { G.toast(`An Indulgence costs ${cost} gold. Sin is a premium product.`); return; }
      f.indulgences++; addHeatSafe(-20, 'indulgence');
      hughBark(pick2(['Forgiveness acquired. Receipt says "Valid for sins up to the date of purchase."', 'Abbot Lucan says future sins are a subscription. I\'m thinking about it.', 'I bought an Indulgence with stolen money. Is that a loop? It feels like a loop.']), { force: true });
    } else {
      const t = TITLES[f.title] || 'Bandit';
      hughBark(`Heraldry board: "${f.lineage || 'HU-9, of no fixed lineage'}" — rank: ${t}. Renown ${f.renown}. Ransoms: ${f.ransoms}.`, { force: true });
    }
  }
  update(dt) { this.t += dt; }
  draw(ctx) {
    const k = this.kind;
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = INK;
    if (k === 'pillory') {
      ctx.fillStyle = '#8a5a2a'; ctx.fillRect(-4, -50, 8, 50); ctx.strokeRect(-4, -50, 8, 50);
      ctx.fillRect(-26, -52, 52, 12); ctx.strokeRect(-26, -52, 52, 12);
      if (!G.flag('a1_pillory_freed')) { ctx.fillStyle = '#f0c0a0'; ctx.beginPath(); ctx.arc(0, -46, 7, 0, 7); ctx.fill(); ctx.stroke(); }
    } else if (k === 'indulge') {
      ctx.fillStyle = '#7a4a8a'; ctx.beginPath(); ctx.roundRect(-14, -30, 28, 30, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = GOLD; ctx.fillRect(-7, -26, 14, 3); label(ctx, '✝', 0, -14, 12, GOLD);
    } else {
      ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-3, -40, 6, 40); ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.roundRect(-24, -60, 48, 30, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3a5ac0'; ctx.beginPath(); ctx.moveTo(-8, -56); ctx.lineTo(8, -56); ctx.lineTo(8, -44); ctx.lineTo(0, -36); ctx.lineTo(-8, -44); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }
}
const pick2 = a => a[Math.floor(Math.random() * a.length)];
bus.on('region:entered', ({ scene }) => {
  if (!scene || scene.regionId !== 'castlereach' || scene.kind !== 'world') return;
  for (const [k, a] of [['pillory', 'a1_pillory'], ['indulge', 'a1_indulge'], ['herald', 'a1_herald']]) { const p = scene.anchors[a]; if (p) scene.add(new Poi(p.x, p.y, k)); }
});
