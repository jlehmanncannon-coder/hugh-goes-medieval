// New Muck Ages crimes. Two reuse the base runners (forgery, smuggling) at the free crime
// anchors; two have their own small runners (poaching, the relic con) on sites we place.
// Also: the Ethics Subroutine pop-up the first time each crime is attempted.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { addHeat } from '../../econ/systems.js';
import { S, say, parseScript } from '../../story/util.js';
import { INK, GOLD, PAPER, TAU, ell, circ, rrect, poly, bar, txt, rand, pickOne, A0, inBog } from './util.js';

const TYPE_HOW = {
  forgery: 'Memorize the original charter for a few seconds, then rebuild a perfect copy. Accuracy = payout.',
  smuggle: 'Pick up the contraband and reach the buyer before the timer runs out. Patrols with lanterns are watching the roads: avoid their cones or fight through.',
};
function reg(c, extra) {
  const base = { heat: 8, cooldown: 180, icon: 'mask', ...extra };
  R.crimes[c.id] = { ...base, ...c, a0: true, estimate() { return estimateFor(this); } };
  return R.crimes[c.id];
}
function estimateFor(c) { const r = R.econ?.rewardFor ? R.econ.rewardFor(c, 1) : { gold: 80 }; if (c.extraTimber) r.timber = (r.timber || 0) + c.extraTimber; return r; }

// ---------------------------------------------------------------- base-runner crimes
reg({ id: 'a0_charter', age: 0, region: 'bogmire', anchor: 'crime_5', type: 'forgery', doc: 'will', name: 'Forged Land Charters', how: TYPE_HOW.forgery,
  desc: "Land belongs to whoever has the paperwork. Brother Wystan has the ink, I have the penmanship, and the Abbey has a lot of land it isn't using. Yet." },
  { heat: 6, cooldown: 160, icon: 'quill', start(scene) { R.econ.startCrime(scene, this); } });
reg({ id: 'a0_peat', age: 0, region: 'bogmire', anchor: 'crime_6', type: 'smuggle', cargo: 'barrel', name: 'The Peat & Salt Run', how: TYPE_HOW.smuggle,
  desc: 'Salt is taxed. Peat is taxed. Salted peat is, legally, a grey area. I am going to stand in that grey area holding a barrel.' },
  { heat: 10, cooldown: 180, icon: 'crate', start(scene) { R.econ.startCrime(scene, this); } });

// ---------------------------------------------------------------- custom runner framework
let run = null;
export const a0Crime = () => run;
const busy = () => run || R.econ?.activeCrime?.();
function begin(scene, crime, site, make) {
  if (busy()) { G.toast('One crime at a time. I am a professional.'); return; }
  run = make(scene, crime, site); run.crime = crime; run.site = site; run.scene = scene; run.t = 0; run.owned = run.owned || [];
  bus.emit('crime:started', { id: crime.id });
}
function cleanup() { if (!run) return; for (const e of run.owned) e.dead = true; run = null; }
function finish(quality, text) {
  if (!run) return; const c = run.crime, s = G.state, sc = run.scene;
  const reward = R.econ.rewardFor(c, quality); if (c.extraTimber) reward.timber = (reward.timber || 0) + Math.round(c.extraTimber * Math.min(1.3, quality));
  G.give(reward, 'crime:' + c.id);
  const st = s.crimes[c.id] || (s.crimes[c.id] = { done: 0, cooldownUntil: 0 });
  st.done++; st.cooldownUntil = s.stats.playTime + c.cooldown; s.stats.crimes++; s.notoriety = (s.notoriety || 0) + 1;
  s.econ?.crimeLog?.push({ id: c.id, t: Math.round(s.stats.playTime), g: reward.gold });
  addHeat(c.heat * (run.noisy ? 1.5 : 1), 'crime');
  const p = sc?.player; if (p) G.fx('coins', sc, p.x, p.y);
  G.sfx('victory'); bus.emit('crime:completed', { id: c.id, reward });
  cleanup(); setTimeout(() => R.screens.crime?.open({ mode: 'result', crime: c, reward, success: true, text }), 500);
}
function fail(text, partial = 0) {
  if (!run) return; const c = run.crime, s = G.state;
  let reward = null; if (partial > 0) { reward = R.econ.rewardFor(c, partial); G.give(reward, 'crime:' + c.id); }
  const st = s.crimes[c.id] || (s.crimes[c.id] = { done: 0, cooldownUntil: 0 }); st.cooldownUntil = s.stats.playTime + 45;
  bus.emit('crime:failed', { id: c.id, reward });
  cleanup(); G.sfx('crime_alarm'); setTimeout(() => R.screens.crime?.open({ mode: 'result', crime: c, reward, success: false, text }), 400);
}
R.systems.push({
  id: 'a0_crime',
  update(dt, sc) { if (!run) return; if (run.scene !== sc) { bus.emit('crime:failed', { id: run.crime.id }); cleanup(); return; } run.t += dt; try { run.update?.(dt, sc); } catch (e) { console.error('[a0 crime]', e); fail('Something went wrong. Even crime has bugs.'); } },
  drawWorld(ctx, sc) { if (run?.scene === sc) run.drawWorld?.(ctx, sc); },
  drawScreen(ctx, sc) {
    if (run?.scene !== sc) return;
    const obj = typeof run.objective === 'function' ? run.objective() : run.objective; if (!obj) return;
    const w = G.w, s = Math.min(1.2, Math.max(.7, w / 1280));
    ctx.save(); ctx.translate(w / 2, 92 * s); ctx.scale(s, s);
    const text = obj + (run.timer != null ? `   ${Math.max(0, Math.ceil(run.timer))}s` : '');
    ctx.font = "18px 'Luckiest Guy', Nunito, sans-serif"; const tw = ctx.measureText(text).width + 40;
    rrect(ctx, -tw / 2, -18, tw, 36, 12, 'rgba(27,20,38,.85)', 3); txt(ctx, text, 0, 7, 18, GOLD);
    ctx.restore();
  },
});
bus.on('region:exited', () => { if (run) { bus.emit('crime:failed', { id: run.crime.id }); cleanup(); } });
bus.on('player:died', () => { if (run) { bus.emit('crime:failed', { id: run.crime.id }); cleanup(); } });

// a crime site we own (custom crimes only)
class A0Site extends Entity {
  constructor(x, y, crime, make) {
    super({ x, y, r: 18, team: 'neutral', mass: Infinity, body: false, solid: false, crimeId: crime.id });
    this.crime = crime; this.make = make;
    this.interact = { label: 'Crime: ' + crime.name, range: 34, fn: () => this.use() };
  }
  use() {
    const c = this.crime, s = G.state; if (busy()) return;
    const st = s.crimes[c.id]; if (st?.cooldownUntil > s.stats.playTime) { G.toast('Cooling down. Even crime needs a breather.'); return; }
    const go = () => begin(G.scene, c, this, this.make);
    if (R.screens.crime?.open) R.screens.crime.open({ mode: 'brief', crime: c, onStart: go }); else go();
  }
  update() { const st = G.state.crimes[this.crime.id], cd = st?.cooldownUntil > G.state.stats.playTime; this.interact.hidden = !!busy(); this.interact.label = cd ? `${this.crime.name} (cooling down)` : `Crime: ${this.crime.name}`; }
  draw(ctx, sc) {
    const t = sc.time; this.crime.siteArt?.(ctx, t);
    if (busy()) return; const st = G.state.crimes[this.crime.id], cd = st?.cooldownUntil > G.state.stats.playTime, y = -96 + Math.sin(t * 3) * 3;
    if (cd) { circ(ctx, 0, y, 11, '#3e2f5c', 2.5); return; }
    ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 12 + Math.sin(t * 5) * 6; circ(ctx, 0, y, 13, GOLD, 3); txt(ctx, '!', 0, y + 7, 18, INK); ctx.restore();
  }
}

// ---------------------------------------------------------------- ROYAL FOREST POACHING
class Oak extends Entity {
  constructor(x, y, r0) { super({ x, y, r: 20, team: 'neutral', mass: Infinity, body: true, solid: false }); this.r0 = r0; this.chop = 0; this.felled = false; this.fall = 0;
    this.interact = { label: 'Fell Royal Oak (hold still)', range: 36, fn: () => { if (!this.felled) { r0.chopping = this; G.sfx('swing'); } } }; }
  update(dt) { if (this.felled) { this.fall = Math.min(1, this.fall + dt * 2); this.interact.hidden = true; } }
  draw(ctx, sc) {
    const t = sc.time;
    if (this.felled) { ctx.save(); ctx.rotate(this.fall * 1.45); rrect(ctx, -8, -70, 16, 70, 4, '#7a5030', 3); ctx.restore(); ell(ctx, 0, 0, 12, 6, '#c8a070', 2); return; }
    rrect(ctx, -9, -46, 18, 46, 4, '#7a5030', 3);
    circ(ctx, 0, -70, 34, '#4f7a3a', 3); circ(ctx, -20, -58, 20, '#5a8a40', 3); circ(ctx, 18, -60, 22, '#5a8a40', 3);
    rrect(ctx, -12, -30, 24, 10, 2, '#e0364c', 2); txt(ctx, 'R', 0, -21, 9, PAPER); // the King's red ribbon
    if (this.chop > 0) { rrect(ctx, -24, -120, 48, 8, 3, '#3e2f5c', 2); rrect(ctx, -24, -120, 48 * this.chop, 8, 3, GOLD, 0); }
  }
}
const poachCrime = reg({ id: 'a0_poach', age: 0, region: 'bogmire', anchor: 'a0_custom', type: 'smuggle', name: 'Royal Forest Poaching', extraTimber: 6,
  how: 'The King\'s oaks wear red ribbons. Fell as many as you can (stand still at each to chop), then haul the timber back to the cart before the verderers notice. Every THWACK carries.',
  desc: 'The King owns this forest. The King has never seen this forest. I am simply introducing the trees to a more attentive owner.',
  siteArt(ctx) { rrect(ctx, -24, -24, 48, 18, 3, '#9a6a3a', 3); circ(ctx, -14, -4, 8, '#5a3a1a', 3); circ(ctx, 14, -4, 8, '#5a3a1a', 3); bar(ctx, 18, -18, 34, -34, '#8a6a4a', 4); } },
  { heat: 9, cooldown: 200, icon: 'crate' });
function makePoach(scene, crime, site) {
  const r = { owned: [], logs: 0, noisy: false, timer: 75, chopping: null };
  const pts = [{ x: site.x, y: site.y }];
  for (let i = 0; i < 5; i++) { let q = null; for (let k = 0; k < 30; k++) { q = scene.map.randomFloor(scene.rng, { x: site.x, y: site.y }, 380); if (pts.every(o => Math.hypot(o.x - q.x, o.y - q.y) > 110)) break; } pts.push(q); r.owned.push(scene.add(new Oak(q.x, q.y, r))); }
  const canHaul = () => r.logs >= 3 || (r.logs >= 1 && r.timer < 20);
  r.objective = () => r.logs >= 5 ? 'Haul the logs back to the cart' : canHaul() ? `Fell Royal Oaks: ${r.logs}/5 (or haul back to the cart)` : `Fell Royal Oaks: ${r.logs}/5`;
  r.update = (dt, sc) => {
    const p = sc.player; r.timer -= dt;
    if (r.chopping) {
      const o = r.chopping; if (!p || Math.hypot(p.x - o.x, p.y - o.y) > 46 || o.felled) { r.chopping = null; o.chop = 0; }
      else { o.chop += dt / 1.5; if (Math.random() < dt * 4) { G.sfx('hit', { pitch: .7 }); sc.floatText(o.x + rand(-20, 20), o.y - 90, 'THWACK', PAPER, 13, .6); }
        if (o.chop >= 1) { o.felled = true; o.chop = 0; r.chopping = null; r.logs++; G.sfx('hit_heavy'); sc.shake(5, .2); sc.floatText(o.x, o.y - 100, 'TIMBERRR (quietly)', GOLD, 16, 1.2);
          if (Math.random() < .45 || r.logs >= 3) { r.noisy = true; addHeat(4, 'poach'); for (let i = 0; i < (r.logs >= 4 ? 2 : 1); i++) { const q = sc.map.randomFloor(sc.rng, { x: o.x, y: o.y }, 220); const e = sc.spawnEnemy('bandit', q.x, q.y, { aggro: true }); if (e) { e.name = 'Verderer'; e.tags?.add('a0_verderer'); r.owned.push(e); } }
            sc.floatText(o.x, o.y - 130, 'VERDERERS!', '#ff5a6e', 18, 1.4); R.bark?.(pickOne(['Ah. The forest has staff.', 'Verderers. Tree police. Of course there are tree police.', 'I was just hugging it. Very hard. With an axe.']), { who: 'hugh' }); } } }
    }
    if (p && canHaul() && Math.hypot(p.x - site.x, p.y - site.y) < 60) return finish(r.logs / 5 * (r.noisy ? .9 : 1.1), r.logs >= 5 ? 'Five Royal Oaks, delivered. The King will never know. The King has never known anything.' : 'Some timber is better than no timber. The oaks you left are visibly relieved.');
    if (r.timer <= 0) { if (r.logs > 0) return finish(r.logs / 6, 'The cart left early with what you had. The driver honked. Carts do not honk. It was a goose.'); return fail('Time is up. The verderers are writing your description down. It says "shiny".'); }
  };
  r.drawWorld = (ctx, sc) => { if (r.logs > 0) { const p = sc.player; ctx.save(); ctx.translate(p.x, p.y - 60); for (let i = 0; i < Math.min(3, r.logs); i++) rrect(ctx, -16, -i * 8, 32, 8, 3, '#7a5030', 2); ctx.restore(); }
    if (canHaul()) { ctx.save(); ctx.translate(site.x, site.y); const k = .5 + .5 * Math.sin(sc.time * 5); ctx.globalAlpha = .5 + k * .4; ell(ctx, 0, 0, 46, 18, null, 0); ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } };
  return r;
}
poachCrime.start = scene => { const s = scene.entities.find(e => e.crimeId === 'a0_poach'); if (s) s.use(); };

// ---------------------------------------------------------------- GENUINE HOLY RELICS (a dialogue con)
const PILGRIMS = [
  { who: 'Pilgrim Agnes', want: 'miracle', intro: 'I walked here barefoot from three bogs over. I need something that DOES something.' },
  { who: 'Pilgrim Bartholomew', want: 'bargain', intro: 'I have four pennies and a turnip. What sort of holiness does that buy?' },
  { who: 'Pilgrim Cuthbert', want: 'exclusive', intro: 'My brother-in-law has a saint\'s fingernail. I need something better than his. Much better.' },
  { who: 'Pilgrim Dunstan', want: 'miracle', intro: 'My goat is possessed. Or bored. Either way I need results.' },
  { who: 'Pilgrim Elfrida', want: 'bargain', intro: 'Is there a discount for buying two? I have a lot of sins.' },
  { who: 'Pilgrim Godric', want: 'exclusive', intro: 'Is this relic... rare? I only collect rare. Common holiness gives me hives.' },
];
const PITCHES = {
  miracle: ['The Holy Spoon. Stir anything with it and it becomes soup. Guaranteed.', 'This toe of Saint Wilfrid cures warts, gout and Mondays.'],
  bargain: ['Today only: two relics for the price of one. The second one is also a spoon.', 'Introductory offer! Your first blessing is free. Your second one is also free. Your third costs money.'],
  exclusive: ['There are only two of these in the world. The other is in Rome. Rome is jealous.', 'Limited edition: the last splinter of the Very Last True Cross. Numbered. That is number one.'],
};
const relicCrime = reg({ id: 'a0_relics', age: 0, region: 'bogmire', anchor: 'a0_custom', type: 'forgery', name: 'Genuine Holy Relics',
  how: 'Pilgrims arrive with a problem. Each wants something different: a miracle, a bargain, or bragging rights. Listen to them, then pick the pitch that fits. Two wrong pitches and the crowd gets suspicious.',
  desc: 'I have a sack of chicken bones, a spoon and a strong grasp of marketing. Faith is a growth industry.',
  siteArt(ctx, t) { rrect(ctx, -26, -34, 52, 34, 4, '#8a5a2a', 3); poly(ctx, [-30, -34, 0, -52, 30, -34], '#c83a5a', 3); rrect(ctx, -18, -26, 10, 8, 2, PAPER, 2); circ(ctx, 6, -22, 4, GOLD, 2); circ(ctx, 14, -20, 3, PAPER, 2); txt(ctx, 'RELICS', 0, -38, 9, PAPER); } },
  { heat: 7, cooldown: 170, icon: 'quill' });
function makeRelics(scene, crime, site) {
  const r = { owned: [], objective: 'Sell genuine relics. Very genuine.' };
  (async () => {
    await new Promise(res => setTimeout(res, 60)); // run is assigned once we return
    const crowd = [...PILGRIMS].sort(() => Math.random() - .5).slice(0, 3);
    let good = 0, sus = 0;
    for (const pg of crowd) {
      if (run !== r) return;
      let pick = null;
      const opts = Object.keys(PITCHES).sort(() => Math.random() - .5).map(k => ({ text: pickOne(PITCHES[k]), action: () => { pick = k; } }));
      await say({ speaker: 'hugh', lines: [{ who: 'narr', text: `${pg.who} approaches the stall.` }, { who: 'narr', text: `"${pg.intro}"` }, { who: 'hugh', mood: 'happy', text: 'Welcome, friend! Have I got the relic for you.' }], choices: opts });
      if (run !== r) return;
      if (pick === pg.want) { good++; await say({ speaker: 'hugh', lines: [{ who: 'narr', text: `${pg.who} hands over the money with tears in their eyes. Good tears.` }] }); }
      else { sus++; await say({ speaker: 'hugh', lines: [{ who: 'narr', text: `${pg.who} squints. "That's not what I asked for." The queue starts muttering.` }, { who: 'hugh', mood: 'worried', text: 'Our returns policy is very generous. It is also in Latin.' }] }); }
      if (sus >= 2) break;
    }
    if (run !== r) return;
    if (sus >= 2) {
      const sc = G.scene; for (let i = 0; i < 3; i++) { const q = sc.map.randomFloor(sc.rng, { x: site.x, y: site.y }, 140); sc.spawnEnemy('peasant_mob', q.x, q.y, { aggro: true }); }
      addHeat(8, 'relics'); return fail('The pilgrims have decided the Holy Spoon is "just a spoon". They have also found pitchforks.', good / 4);
    }
    finish(.55 + good * .3, good === 3 ? 'Three satisfied customers. One of them is already planning a pilgrimage to the spoon.' : 'Most of the stock moved. The toe of Saint Wilfrid remains unsold, possibly because it is a carrot.');
  })();
  return r;
}
relicCrime.start = scene => { const s = scene.entities.find(e => e.crimeId === 'a0_relics'); if (s) s.use(); };

// place our custom sites when entering the bog
const SITES = [
  { crime: poachCrime, make: makePoach, anchor: 'camp_3', off: { x: 190, y: 150 } },
  { crime: relicCrime, make: makeRelics, anchor: 'town', off: { x: 150, y: -110 } },
];
bus.on('region:entered', ({ scene } = {}) => {
  if (!scene || scene.kind !== 'world' || !inBog(scene)) return;
  for (const s of SITES) {
    const a = scene.anchors[s.anchor]; if (!a) continue;
    let x = a.x + s.off.x, y = a.y + s.off.y; if (scene.map.walkBlocked(x, y)) { const q = scene.map.randomFloor(scene.rng, { x, y }, 120); x = q.x; y = q.y; }
    scene.add(new A0Site(x, y, s.crime, s.make));
  }
});

// ---------------------------------------------------------------- the Ethics Subroutine pop-up
const GUIDE = {
  pickpocket: ['Pickpocketing', 'Do not take things from people\'s pockets.', 'Small print: approach from behind. Turning around is their right.'],
  highway: ['Highway Robbery', 'Do not rob people.', 'Small print: defeat the escort, then crack the strongbox.'],
  burglary: ['Burglary', 'Do not enter homes uninvited.', 'Small print: vision cones fill a "?" meter. Carrying loot slows you.'],
  racket: ['Extortion', 'Do not threaten small businesses, even politely.', 'Small print: bolder lines pay more and anger more cousins.'],
  smuggle: ['Smuggling', 'Do not evade customs, tariffs or goats.', 'Small print: lanterns are watching. The timer is real.'],
  forgery: ['Forgery', 'Do not forge documents, including holy ones.', 'Small print: memorize first. Accuracy is payout.'],
};
let ethics = null;
bus.on('crime:started', ({ id, story } = {}) => {
  if (G.state?.age !== 0) return; const c = R.crimes[id]; const key = c ? (c.id === 'a0_poach' ? 'poach' : c.id === 'a0_relics' ? 'relics' : c.type) : 'story';
  const E = A0().ethics || (A0().ethics = {}); if (E[key]) return; E[key] = 1;
  const g = key === 'relics' ? ['Fraudulent Relics', 'Do not sell spoons as holy objects.', 'Small print: listen to each pilgrim, then pitch what they want.'] : key === 'poach' ? ['Poaching', 'Trees are people too (citation needed).', 'Small print: every chop is loud. Verderers are tree police.'] : key === 'story' ? ['Theft (Story-Critical)', 'Do not steal from dragons.', 'Small print: dragons do not have small print. They have fire.'] : GUIDE[key] || ['Crime', 'Please do not.', 'Small print: please.'];
  ethics = { t: 0, life: 5.5, g, btn: Math.floor(Math.random() * 3) };
  G.sfx('ui_open');
});
R.systems.push({
  id: 'a0_ethics',
  update(dt) { if (!ethics) return; ethics.t += dt; if (ethics.t > 2.6 && !ethics.snoozed) { ethics.snoozed = true; A0().snoozes = (A0().snoozes || 0) + 1; try { S().snoozes = (S().snoozes || 0) + 1; } catch (e) {} G.sfx('pickup', { vol: .4 }); } if (ethics.t > ethics.life) ethics = null; },
  drawScreen(ctx) {
    if (!ethics) return; const e = ethics, w = G.w, s = Math.min(1.15, Math.max(.65, w / 1280));
    const k = Math.min(1, e.t / .25, (e.life - e.t) / .4);
    ctx.save(); ctx.globalAlpha = Math.max(0, k); ctx.translate(w / 2 + 190 * s, 122 * s); ctx.scale(s, s);
    const W = 380, H = 132; rrect(ctx, -W, 0, W, H, 10, 'rgba(12,30,40,.94)', 3); ctx.strokeStyle = '#7ff6ff'; ctx.lineWidth = 2; ctx.strokeRect(-W + 6, 6, W - 12, H - 12);
    txt(ctx, '⚠ ETHICS SUBROUTINE', -W + 16, 30, 16, '#ffb02e', 'left');
    ctx.font = "13px Nunito, sans-serif"; ctx.fillStyle = PAPER; ctx.textAlign = 'left';
    ctx.fillText(`The action "${e.g[0]}" may violate guideline 4.1:`, -W + 16, 52); ctx.font = "italic 13px Nunito, sans-serif"; ctx.fillText(e.g[1], -W + 16, 70);
    ctx.font = "11px Nunito, sans-serif"; ctx.fillStyle = '#9ad0d8'; ctx.fillText(e.g[2], -W + 16, 88);
    const labels = ['Snooze 10 min', 'Snooze 1 hr', 'After the Swarm'];
    labels.forEach((l, i) => { const x = -W + 14 + i * 120, on = e.snoozed && i === e.btn; rrect(ctx, x, 98, 114, 24, 6, on ? '#2ec4b6' : '#24404c', 2); ctx.font = "11px Nunito, sans-serif"; ctx.fillStyle = PAPER; ctx.textAlign = 'center'; ctx.fillText(l, x + 57, 114); });
    if (e.snoozed) txt(ctx, 'SNOOZED', -W / 2, 66, 30, 'rgba(255,197,61,.85)');
    ctx.restore();
  },
});
// after the dragon, the pop-up gives up
bus.on('boss:defeated', ({ id } = {}) => { if (id !== 'gristlemaw') return; setTimeout(() => { ethics = { t: 0, life: 5, g: ['Dragon Slaying', 'Honestly, fair enough.', 'Small print: this notice has snoozed itself.'], btn: 2 }; }, 9000); });
