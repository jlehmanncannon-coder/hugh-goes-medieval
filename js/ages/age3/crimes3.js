// Age 3 repeatable crimes built on the encounter director: the Coal Barge, the Picket Line, Dr. Hugh's Miracle
// Tonic, the Payroll Wagon (a short moving-train job) and Rookery Ring rematches. They pay like the base crime types
// they resemble (rewardFor), raise Heat, count for missions (crime:completed) and use the standard brief/result cards.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { rewardFor } from '../../econ/crimes.js';
import { addHeat } from '../../econ/systems.js';
import { REGION, INK, GOLD, RED, PAPER, TEAL, isA3, A3, rrect, ellipse, line, text, hughSay, pick, onA3 } from './util3.js';
import { startEncounter, ENC } from './encounter.js';
import { board, leaveTrain } from './train.js';

const done = id => G.state?.missions?.[id]?.status === 'done';
const CRIMES = [
  { id: 'a3_coal_barge', name: 'The Coal Barge', base: 'smuggle', site: 'a3_barge', off: [-60, 0], unlock: () => G.flag('a3_crime_barge'), icon: 'crate',
    desc: 'A Gall Consolidated barge sits low in the water with forty tons of coal and four men who are paid to care. They care about lunch.',
    how: 'Clear the barge guards, then crack the strongboxes in the hold (stand still and hold position). Pays coal.',
    enc: { kind: 'loot', title: 'The Coal Barge', boxes: [[50, 30], [120, -20]], boxTime: 3, spawnR: 200, loopWaves: 14, cap: 4, waves: [{ spawn: [['gunslinger', 2], ['constable', 1]], after: 0 }], trigger: 99999 },
    bonus: { coal: 6 } },
  { id: 'a3_picket', name: 'The Picket Line', base: 'racket', site: 'a3_mill', off: [80, 40], unlock: () => G.flag('a3_crime_picket'), icon: 'mask',
    desc: 'The Society is striking again. Gall has hired goons again. Someone has to stand on the box and talk until the goons go home.',
    how: 'Stand in the circle on the soapbox to raise Solidarity while the goons try to break up the crowd. Leaving the box drains the meter.',
    enc: { kind: 'hold', title: 'The Picket Line', prop: 'soapbox', time: 40, radius: 75, drain: .5, spawnR: 330, loopWaves: 9, cap: 5, waves: [{ spawn: [['constable', 2]], after: 2 }, { spawn: [['gunslinger', 1], ['a3_hammer_zealot', 1]], after: 12 }], trigger: 99999 },
    bonus: {} },
  { id: 'a3_tonic', name: 'Dr. Hugh\'s Miracle Tonic', base: 'pickpocket', site: 'a3_tonic', off: [40, 30], unlock: () => done('ind_union'), icon: 'flask',
    desc: 'Coloured water, a lot of sugar, and a label that says "CURES: EVERYTHING (LEGALLY: NOTHING)". The crowd loves it. The constables less so.',
    how: 'Hold your pitch in the circle while the crowd buys. Constables move you on; urchins steal the takings. 30 seconds of salesmanship.',
    enc: { kind: 'hold', title: 'Miracle Tonic', time: 30, radius: 60, drain: 1, spawnR: 280, loopWaves: 8, cap: 4, waves: [{ spawn: [['urchin_gang', 1]], after: 4 }, { spawn: [['constable', 2]], after: 10 }], trigger: 99999,
      tick: (dt) => { if (Math.random() < dt * .3) hughSay(pick(['Cures gout! Cures doubt! Cures sprouts!', 'Side effects include: hope.', 'One bottle per customer! Two if you\'re rich!', 'Contains no mercury! I checked! Once!']), 3, 'tonic'); } },
    bonus: {} },
  { id: 'a3_payroll', name: 'The Payroll Wagon', base: 'highway', site: 'a3_signal', off: [-90, 40], unlock: () => done('ind_bank'), icon: 'vault', train: true,
    desc: 'Gall\'s weekly payroll rides a short train through the Cinderyards. Three cars, some constables, one low bridge. The wages are real this time.',
    how: 'Board the moving train, crack the payroll strongboxes (stand still), dodge through Low Bridges, brace (block/aim) for brake slams.',
    bonus: { coal: 4 } },
  { id: 'a3_rookery', name: 'Rookery Ring Rematch', base: 'heist', site: 'a3_ring', off: [60, -40], unlock: () => G.flag('a3_champion'), icon: 'hand',
    desc: 'Lucky Sal has new challengers who think the champion is "mostly hat". Defend the title, collect the purse.',
    how: 'Two rounds of pit fighters, then a returning Smelter. Fists recommended. Guns frowned upon. Dynamite ejected.',
    enc: { kind: 'waves', title: 'Title Defence', spawnR: 170, waves: [{ spawn: [['a3_pit_bruiser', 2]] }, { spawn: [['a3_pit_bruiser', 1], ['a3_smelter', 1]] }], trigger: 99999 },
    bonus: {} },
];
for (const c of CRIMES) {
  const T = { smuggle: 10, racket: 8, pickpocket: 8, highway: 16, heist: 18 };
  R.crimes[c.id] = { ...c, age: 3, region: REGION, anchor: 'a3x_' + c.id, type: c.base, a3: true, heat: T[c.base] || 10, cooldown: 150,
    estimate() { return { ...rewardFor(this, 1), ...this.bonus }; }, start() { begin(this); } };
}
const crimeState = id => G.state.crimes[id] || (G.state.crimes[id] = { done: 0, cooldownUntil: 0 });
let running = null;
function begin(c) {
  if (running || ENC.cur) { G.toast('One job at a time. I am a professional.'); return; }
  running = c; bus.emit('crime:started', { id: c.id }); G.sfx('ui_open');
  if (c.train) { board('payroll'); return; }
  const sc = G.scene;
  startEncounter(sc, { ...c.enc, id: c.id, anchor: c.site, off: c.off, winText: false, leash: 1300, onWin: (s, e, got) => finish(true, got != null ? got / (c.enc.boxes?.length || 1) : 1), onFail: () => finish(false, 0) });
}
function finish(ok, quality = 1) {
  const c = running; running = null; if (!c) return;
  const s = G.state, st = crimeState(c.id);
  if (!ok) { st.cooldownUntil = s.stats.playTime + 45; bus.emit('crime:failed', { id: c.id }); setTimeout(() => R.screens.crime?.open({ mode: 'result', crime: c, reward: null, success: false, text: pick(['Hugh retreats politely. The crime will keep.', 'A tactical withdrawal, as the Clarion will not report.']) }), 400); return; }
  const reward = { ...rewardFor(c, Math.max(.4, quality)) }; for (const k in c.bonus) reward[k] = (reward[k] || 0) + c.bonus[k];
  G.give(reward, 'crime:' + c.id);
  st.done++; st.cooldownUntil = s.stats.playTime + c.cooldown; s.stats.crimes++; s.notoriety = (s.notoriety || 0) + 1;
  s.econ?.crimeLog?.push({ id: c.id, t: Math.round(s.stats.playTime), g: reward.gold });
  addHeat(c.heat * (G.flag('a3_thimble_friends') ? .9 : 1), 'crime');
  G.sfx('victory'); bus.emit('crime:completed', { id: c.id, reward });
  setTimeout(() => R.screens.crime?.open({ mode: 'result', crime: c, reward, success: true, text: RESULT[c.id] || 'A clean job. Well, a sooty one.' }), 500);
}
const RESULT = {
  a3_coal_barge: 'Forty tons of coal, liberated. Gall\'s quarterly report will call it "evaporation".',
  a3_picket: 'The goons go home. The Society cheers. Somebody starts singing. Hugh joins in, in four-part harmony, alone.',
  a3_tonic: 'Every bottle sold. Three customers report feeling "basically the same". A triumph.',
  a3_payroll: 'The wages are real this time. Hugh hands most of them to the Society and keeps a "logistics fee".',
  a3_rookery: 'The champion retains the title, the hat, and an alarming amount of Lucky Sal\'s money.',
};
R.a3crime = {
  finishTrain(ok, got) { const sc = G.scene; finish(ok, ok ? Math.max(.5, got / 2) : 0); if (sc?.regionId === 'a3_express') setTimeout(() => leaveTrain(sc, 'a3_signal'), 2200); },
};
bus.on('player:died', () => { if (running) { bus.emit('crime:failed', { id: running.id }); running = null; } });
onA3('region:exited', ({ scene }) => { if (running && !running.train) { running = null; } });

// ---------------------------------------------------------------- crime-site signs
class A3Site extends Entity {
  constructor(x, y, c) { super({ x, y, r: 16, team: 'neutral', body: false, solid: false, autoMove: false, layer: 1 }); this.c = c;
    this.interact = { get label() { const st = G.state.crimes[c.id]; return st?.cooldownUntil > G.state.stats.playTime ? `${c.name} (cooling down)` : `Crime: ${c.name}`; }, range: 30, get hidden() { return !c.unlock() || !!running; }, fn: () => this.use() }; }
  use() {
    const c = this.c, st = G.state.crimes[c.id];
    if (st?.cooldownUntil > G.state.stats.playTime) { G.toast('Lying low. This job needs a little time to forget me.'); G.sfx('empty'); return; }
    R.screens.crime?.open({ mode: 'brief', crime: R.crimes[c.id], onStart: () => begin(R.crimes[c.id]) });
  }
  draw(ctx, sc) {
    if (!this.c.unlock()) return;
    line(ctx, 0, 0, 0, -50, 5, '#5a3a22'); rrect(ctx, -26, -76, 52, 28, 5, PAPER, 3);
    text(ctx, this.c.name.length > 14 ? this.c.name.slice(0, 13) + '…' : this.c.name, 0, -62, 8, INK);
    const st = G.state.crimes[this.c.id], cd = st?.cooldownUntil > G.state.stats.playTime;
    if (!cd && !running) text(ctx, '!', 18, -88 + Math.sin(sc.time * 3) * 3, 18, GOLD);
  }
}
onA3('region:entered', ({ scene }) => {
  if (scene?.regionId !== REGION) return;
  for (const c of CRIMES) { const a = scene.anchors[c.site]; if (a) scene.add(new A3Site(a.x + c.off[0], a.y + c.off[1], c)); }
});
// announce unlocks
onA3('mission:completed', () => setTimeout(() => { if (!isA3()) return; for (const c of CRIMES) { const k = 'a3_told_' + c.id; if (!G.flag(k) && c.unlock()) { G.flag(k, true); G.toast(`New crime unlocked in Smogport: ${c.name}`, 3600); } } }, 1500));
