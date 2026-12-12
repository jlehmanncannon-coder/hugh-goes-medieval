// The Feudal Bit questline: Bandit → Hedge Knight → Landed Lord → Lord of Castlereach (Disputed) → Petty Warlord.
// New NPCs, new main missions threaded around the canon m1_* chain (ids kept), side missions, and a small
// "step controller" that runs the custom set pieces (tax-man ambush, plated-dummy lesson, the Mags duel, the
// tourney, the motte defence, hamlet liberation, the siege bombardment) from plain flag steps.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { dist, rand, TAU, angleTo } from '../../core/math.js';
import { D, M, say } from '../../story/util.js';
import { EXTRA } from '../../story/speakers.js';
import { drawPerson } from '../../story/draw.js';
import { F, A1, setTitle, hughBark, scanMsg, label, burst, addHeatSafe, GOLD, TEAL, RED, INK, WHITE, YELLOW } from './common.js';
import { makeSergeant } from './enemies.js';

const CR = 'castlereach';
const inAge1 = s => (s?.age ?? G.state?.age) === 1;

// ================================================================ speakers & NPCs
Object.assign(EXTRA, {
  baron: { name: 'Baron Grimbald Bastion', color: '#e0364c', look: { skin: '#f0a890', hair: '#6a2a1a', hairStyle: 'bald', beard: 'thick', hat: 'helmet', hatColor: '#c8d0dc', plume: '#e0364c', shirt: '#9aa4b0', trim: '#ffc53d', body: 'broad', eyes: 'squint', brows: 'angry' } },
  clerk_quill: { name: 'Clerk Fennick Quill', color: '#b0a0d8', look: { skin: '#e8d0c0', hair: '#2a2a3a', hairStyle: 'slick', shirt: '#2a2a3a', trim: '#e8dcc0', acc: 'ledger', body: 'thin', eyes: 'squint', glasses: true } },
  tax_collector: { name: 'Tax Collector Dribb', color: '#c0a060', look: { skin: '#f0c8a8', hair: '#5a4a3a', hairStyle: 'mop', hat: 'flatcap', hatColor: '#3a5ac0', shirt: '#3a5ac0', trim: '#ffc53d', acc: 'ledger', body: 'round' } },
  herald: { name: 'The Herald', color: '#ffc53d', look: { skin: '#f4d0b0', hair: '#c8a060', hairStyle: 'mop', hat: 'feather', hatColor: '#3a5ac0', shirt: '#3a5ac0', trim: '#ffc53d', body: 'thin', eyes: 'wide' } },
  roderick: { name: 'Sir Roderick the Undented', color: '#c8d0dc', look: { skin: '#f8d8c0', hair: '#e8c860', hairStyle: 'slick', hat: 'helmet', hatColor: '#e8eef2', plume: '#3a5ac0', shirt: '#c8d0dc', trim: '#ffc53d', body: 'broad', eyes: 'squint' } },
  mags: { name: 'Mags Quarrell', color: '#d0a060', look: { skin: '#e0b090', hair: '#3a2a1a', hairStyle: 'braid', hat: 'hood', hatColor: '#4a5a3a', shirt: '#5a4a3a', trim: '#c8a060', pants: '#3a2a1a', acc: 'ledger', body: 'thin', eyes: 'sleepy', brows: 'thick' } },
});
const LOOK = {
  wat: { skin: '#f0c8a0', hair: '#e8e8e0', hairStyle: 'bald', beard: 'full', hat: 'straw', shirt: '#8a7a4a', pants: '#5a4a2a', acc: 'pitchfork', body: 'thin', eyes: 'sleepy', brows: 'thick' },
  gudrun: { skin: '#e8b890', hair: '#c85a2a', hairStyle: 'braid', shirt: '#5a4a4a', trim: '#2a1a1a', pants: '#3a2a2a', acc: 'wrench', body: 'broad', brows: 'thick', blush: true },
  pim: { skin: '#f4d0b0', hair: '#8a5a2a', hairStyle: 'curly', hat: 'feather', hatColor: '#e0364c', shirt: '#e0364c', trim: '#ffc53d', pants: '#3a2a4a', acc: 'clipboard', body: 'round', eyes: 'wide' },
  odo: { skin: '#f0c8a0', hair: '#5a3a1a', hairStyle: 'bald', beard: 'stubble', shirt: '#6a4a2a', pants: '#5a3a1a', acc: 'lantern', body: 'round', eyes: 'wide', brows: 'normal' },
  abbot: { skin: '#f0d0b0', hair: '#bababa', hairStyle: 'bald', hat: 'tall', hatColor: '#e8dcc0', shirt: '#e8dcc0', trim: '#ffc53d', pants: '#c8b8a0', acc: 'ledger', body: 'round', eyes: 'squint' },
};
const crowd = s => inAge1(s);
R.npcs.wat_furrow = { id: 'wat_furrow', name: 'Old Wat Furrow', title: 'Spokesman, Turnip Assembly', color: '#c8b080', region: CR, anchor: 'a1_wat', when: crowd, look: LOOK.wat, dialogue: 'fd_wat_idle',
  ambient: () => F().title === 'bandit' ? ['The prophecy speaks of a silver man who brings the Tuesday.', 'This was my only turnip. Now it is evidence.', 'Ninety percent beard, ten percent grievance.'] : ['The silver one frees us, then charges us slightly less. As foretold.', 'My lord! Mind the turnips. They\'re unionised now.', 'Tuesday has come. It\'s Thursday, but it feels like Tuesday.'] };
R.npcs.gudrun = { id: 'gudrun', name: 'Gudrun Ironsides', title: 'Smith, Inventor, Survivor', color: '#d87a4a', region: CR, anchor: 'a1_gudrun', when: crowd, look: LOOK.gudrun, dialogue: 'fd_gudrun_idle',
  ambient: ['It hammers iron. Also the floor. Also the cat.', 'Hit plate with an edge and you\'re just polishing it.', 'Half-sword for the gaps, hammer-grip for the dents. Write that down.', 'Eyebrows grow back. Mostly.'] };
R.npcs.crier_pim = { id: 'crier_pim', name: 'Town Crier Pim', title: 'News, Gossip, Volume', color: '#e0364c', region: CR, anchor: 'a1_pim', when: crowd, look: LOOK.pim, dialogue: 'fd_pim_idle',
  ambient: s => { const h = s?.heat || 0; return h > 60 ? ['HEAR YE! THE BARON OFFERS A REWARD FOR A SILVER LAMP! A BIG ONE!', 'HEAR YE! IT IS ON FIRE AGAIN! (CASTLE ROAD)', 'HEAR YE! DO NOT LOOK DIRECTLY AT THE LAMP!'] : h > 25 ? ['HEAR YE! THE BARON IS "MILDLY VEXED"!', 'HEAR YE! A KNIGHT WAS RANSOMED! THE KNIGHT IS FINE! HIS WALLET IS NOT!', 'HEAR YE! GUARDS DOUBLED ON THE BRIDGES!'] : ['HEAR YE! TURNIP PRICES STABLE!', 'HEAR YE! THE BARON HAS INVENTED A NEW TAX! IT IS ON HEARING!', 'HEAR YE! NOTHING IS HAPPENING! STAY CALM!']; } };
R.npcs.brother_odo = { id: 'brother_odo', name: 'Brother Odo', title: 'Alchemist (Shed-Based)', color: '#c8a070', region: CR, anchor: 'a1_odo', when: crowd, look: LOOK.odo, dialogue: 'fd_odo_idle',
  ambient: ['Bat leavings, charcoal, brimstone. Then the shed left.', 'The Elixir of Patience is going very quickly.', 'Pray for me. From over there.'] };
R.npcs.abbot_lucan = { id: 'abbot_lucan', name: 'Abbot Lucan', title: 'Abbot, Quarterly Targets', color: '#e8dcc0', region: CR, anchor: 'a1_abbot', when: crowd, look: LOOK.abbot, dialogue: 'fd_abbot_idle',
  ambient: ['Indulgences: forgiveness for sins up to the date of purchase.', 'Future sins are a subscription.', 'Saint Bertilde was mildly disappointed. We sell mugs.'] };
R.npcs.mags_quarrell = { id: 'mags_quarrell', name: 'Mags Quarrell', title: 'Crossbow, Itemized', color: '#d0a060', region: CR, anchor: 'a1_mags', when: s => inAge1(s) && !!s.flags?.a1_mags_beaten, look: EXTRA.mags.look, dialogue: 'fd_mags_idle',
  ambient: ['Bolt one, invoiced.', 'That one\'s on the house. No it isn\'t. Seven pence.', 'Headshot surcharge applies.'] };

D('fd_wat_idle', 'wat_furrow', `
npc: My lord. Or bandit. The prophecy is unclear on which.
hugh(happy): Either way, I'm here to help!
npc(thinking): That's what the last fellow said. He was a tax.`);
D('fd_gudrun_idle', 'gudrun', `
npc: Plate eats edges, Hugh. Turn the sword round. Hold it by the blade. Hit them with the cross.
hugh(surprised): Hold it by the SHARP end?
npc: Wear gloves. Or don't have nerves. You don't, do you?
hugh(happy): I have a very relaxed relationship with pain!`);
D('fd_pim_idle', 'crier_pim', `
npc: HEAR YE! HEAR YE! THE SILVER LAMP IS TALKING TO ME!
hugh(happy): Hello! How do you decide what's news?
npc: IF IT'S LOUD, IT'S NEWS. IF YOU DO A CRIME, I SHOUT IT. SO DON'T. OR DO. I GET PAID BY THE SHOUT.
hugh(thinking): A diegetic wanted level. I love it.`);
D('fd_odo_idle', 'brother_odo', `
npc: Sir Hugh! I am making the Elixir of Patience. It is going... quickly.
hugh(love): Brother Odo, whatever you're doing: keep doing it. But further away. And write EVERYTHING down.`);
D('fd_abbot_idle', 'abbot_lucan', `
npc: Welcome to the Abbey of Saint Bertilde the Mildly Disappointed. Indulgences are by the door.
hugh(thinking): What does an Indulgence cover?
npc: All sins up to the date of purchase. Future sins are a subscription.
hugh(happy): Do you do a family plan?`);
D('fd_mags_idle', 'mags_quarrell', `
npc: Overwatch is running. Every twelve seconds, one bolt. Every bolt, one line item.
hugh(happy): You're the best colleague I've ever had!
npc: That's a separate invoice.`);

// ================================================================ set-piece controller
// Steps carry an `a1` spec; the controller runs it while the step is current and the player is in castlereach.
const live = new Map(); let liveScene = null;
const key = (m) => `${m.id}:${G.state.missions[m.id]?.step}`;
const cleared = e => !e || e.dead || e.a1y || e.hp <= 0 || e.a1?.leaving;
function spawnAt(scene, kind, a, i, n, opts = {}, ring = 110) {
  const ang = (i / Math.max(1, n)) * TAU + rand() * .5, r = ring * (.6 + rand() * .5);
  let x = a.x + Math.cos(ang) * r, y = a.y + Math.sin(ang) * r;
  if (scene.map.walkBlocked(x, y)) { x = a.x; y = a.y; }
  try { const e = scene.spawnEnemy(kind, x, y, { aggro: true, ...opts }); if (e) e.tags?.add('story_spawn'); return e; } catch (err) { console.error('[age1 story]', err); return null; }
}
const SETUPS = {
  taxman(e) { e.name = 'Tax Collector'; if (e.a1) makeSergeant(e); e.barkText = 'By order of the Baron, this turnip is taxed!'; e.barkT = 3; },
  dummy(e) { if (!e.a1) return; e.a1.dummy = true; e.a1.noYield = true; e.name = 'Gudrun\'s Plated Dummy'; e.maxHp = e.hp = 2400; e.team = 'enemy'; e.group = null; },
  mags(e) {
    if (!e.a1) return; e.a1.noYield = true; e.a1.mags = true; e.name = 'Mags Quarrell'; e.maxHp = e.hp = Math.round(e.maxHp * 4.5); e.speed = (e.speed || 80) * 1.25;
    e.a1.hook = (en, dt, sc) => {
      if (en.hp < en.maxHp * .3 && !G.flag('a1_mags_beaten')) {
        en.a1.hook = null; en.dead = true; burst(sc, en.x, en.y, 18, ['#fff4dc', '#c8a060'], 160, 5, .6);
        sc.floatText(en.x, en.y - 70, 'MAGS YIELDS', GOLD, 20, 1.4); G.flag('a1_mags_beaten', true);
        R.storyApi.refreshNPCs?.(sc);
      } else if (rand() < dt * .25) { en.barkText = ['Bolt one, invoiced.', 'Hold still. I bill by the hour.', 'Nothing personal. It\'s in the contract.', 'Dodging is extra.'][(rand() * 4) | 0]; en.barkT = 1.8; }
    };
  },
  roderick(e) { if (!e.a1) return; e.a1.roderick = true; e.a1.feint = true; e.name = 'Sir Roderick the Undented'; e.maxHp = e.hp = Math.round(e.maxHp * 1.4); e.barkText = 'No one has EVER dented me!'; e.barkT = 3; },
  squire(e) { e.name = 'Squire'; e.maxHp = e.hp = Math.round(e.maxHp * .7); },
  cindersnout(e) { if (!e.a1) return; e.a1.cinder = true; e.name = 'Cindersnout'; e.maxHp = e.hp = Math.round(e.maxHp * 2.5); e.barkText = 'You killed Great-Uncle Gristlemaw!'; e.barkT = 3; },
};
bus.on('enemy:killed', ({ e }) => {
  if (!e?.a1) return;
  if (e.a1.roderick) G.flag('a1_roderick_down', true);
  if (e.a1.cinder) G.flag('a1_cindersnout_down', true);
});
bus.on('plate:popped', ({ e }) => { if (e?.a1?.dummy && !G.flag('a1_plate_lesson')) { G.flag('a1_plate_lesson', true); setTimeout(() => { e.dead = true; }, 2500); hughBark('A plate! Off! Gudrun, I DENTED it!', { force: true }); } });

function runWaves(scene, c, spec, dt) {
  const a = scene.anchors[spec.anchor]; if (!a) return;
  const p = scene.player; if (!p) return;
  if (!c.started) { if (dist(p.x, p.y, a.x, a.y) > (spec.radius || 520)) return; c.started = true; c.wave = -1; c.ents = []; c.gap = .2; if (spec.intro) hughBark(spec.intro, { force: true }); }
  if (c.done) return;
  if (c.ents.every(cleared)) {
    c.gap -= dt; if (c.gap > 0) return;
    c.wave++;
    if (c.wave >= spec.waves.length) { c.done = true; if (spec.flag) G.flag(spec.flag, true); for (const f of [].concat(spec.alsoFlag || [])) G.flag(f, true); if (spec.outro) hughBark(spec.outro, { force: true }); return; }
    const w = spec.waves[c.wave]; c.ents = [];
    const from = spec.from ? scene.anchors[spec.from] || a : a;
    let total = 0; for (const [, n] of w) total += n;
    let i = 0;
    for (const [kind, n, setup, opts] of w) for (let k = 0; k < n; k++) { const e = spawnAt(scene, kind, from, i++, total, opts || {}, spec.ring || 110); if (e) { if (setup) SETUPS[setup]?.(e); c.ents.push(e); } }
    if (spec.waves.length > 1) scene.floatText(p.x, p.y - 80, spec.waveNames?.[c.wave] || `WAVE ${c.wave + 1}/${spec.waves.length}`, YELLOW, 20, 1.4);
    c.gap = spec.gap ?? 2;
  }
}
const CTRL = {
  waves: runWaves,
  objects(scene, c, spec) {
    if (c.made) return; c.made = true;
    for (const o of spec.list) { if (o.unless && G.flag(o.unless)) continue; const a = scene.anchors[o.anchor]; if (a) scene.add(new StoryThing(a.x + (o.dx || 0), a.y + (o.dy || 0), o)); }
  },
  siege(scene, c, spec, dt) {
    if (!c.engine || c.engine.dead) { const a = scene.anchors.a1_treb; if (!a) return; c.engine = scene.add(new SiegeEngine(a.x, a.y)); }
    runWaves(scene, c, spec, dt);
    if (c.done && !G.flag('a1_breach')) { c.done = false; c.started = false; } // keep sorties coming until the wall breaks
  },
};
R.systems.push({
  id: 'a1_story_ctrl',
  update(dt, scene) {
    if (!G.state || !A1() || scene?.regionId !== CR || scene.kind !== 'world') return;
    if (liveScene !== scene) { liveScene = scene; live.clear(); }
    const api = R.storyApi; if (!api?.activeList) return;
    for (const m of api.activeList()) {
      const st = api.curStep(m); if (!st?.a1) continue;
      const k = key(m); let c = live.get(k); if (!c) live.set(k, c = {});
      const fn = CTRL[st.a1.kind]; if (!fn) continue;
      try { fn(scene, c, st.a1, dt); } catch (e) { console.error('[age1 ctrl]', e); st.a1 = null; }
    }
  },
});

// generic interactable for story set pieces (strike fund, banner pole, ore cart...)
class StoryThing extends Entity {
  constructor(x, y, o) {
    super({ x, y, r: 18, mass: Infinity, team: 'neutral', layer: 1, solid: false }); this.o = o; this.t = 0;
    this.interact = { label: o.label, range: 44, fn: () => this.use() };
  }
  use() {
    const o = this.o; if (o.unless && G.flag(o.unless)) { this.dead = true; return; }
    if (o.cost && !G.spend(o.cost, 'a1_story')) { G.toast(`Need ${Object.entries(o.cost).map(([k, v]) => `${v} ${k}`).join(', ')}`); return; }
    this.dead = true; burst(G.scene, this.x, this.y - 20, 16, [GOLD, WHITE], 150, 5, .6);
    for (const f of [].concat(o.flag || [])) G.flag(f, true);
    if (o.say) say(o.say); if (o.bark) hughBark(o.bark, { force: true });
  }
  update(dt) { this.t += dt; if (this.o.unless && G.flag(this.o.unless)) this.dead = true; }
  draw(ctx) {
    const t = this.t, s = this.o.art;
    ctx.save(); ctx.globalAlpha = .4 + .25 * Math.sin(t * 4); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 28, 12, 0, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = INK;
    if (s === 'chest') { ctx.fillStyle = '#8a5a2a'; ctx.beginPath(); ctx.roundRect(-16, -24, 32, 24, 4); ctx.fill(); ctx.stroke(); ctx.fillStyle = GOLD; ctx.fillRect(-4, -16, 8, 6); label(ctx, 'STRIKE FUND', 0, -36, 10, GOLD); }
    else { ctx.fillStyle = '#9aa4b0'; ctx.fillRect(-2, -56, 4, 56); ctx.fillStyle = TEAL; ctx.beginPath(); ctx.moveTo(2, -56); ctx.lineTo(30, -50 + Math.sin(t * 5) * 3); ctx.lineTo(2, -40); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.restore();
  }
}

// the siege trebuchet: fires at the castle wall every 12 s; wind it (F) to fire sooner; 4 hits = breach
class SiegeEngine extends Entity {
  constructor(x, y) {
    super({ x, y, r: 30, mass: Infinity, team: 'neutral', layer: 1, solid: true }); this.t = 0; this.cd = 6; this.hits = 0; this.shot = null; this.windCd = 0; this.arm = 0;
    this.interact = { label: 'Wind the trebuchet (fire sooner)', range: 60, fn: () => { if (this.windCd > 0) return; this.windCd = 1.2; this.cd = Math.max(.6, this.cd - 3); G.sfx('click'); this.scene?.floatText(this.x, this.y - 90, 'WOUND! -3s', TEAL, 14, .8); } };
  }
  update(dt, scene) {
    this.scene = scene; this.t += dt; if (this.windCd > 0) this.windCd -= dt;
    if (G.flag('a1_breach')) { this.interact = null; return; }
    this.arm = Math.max(0, this.arm - dt * 2);
    if (!this.shot) { this.cd -= dt; if (this.cd <= 0) { this.cd = 12; const b = scene.anchors.a1_breach || { x: this.x + 100, y: this.y - 300 }; this.shot = { t: 0, T: 1.6, x0: this.x, y0: this.y - 60, x1: b.x + (rand() - .5) * 60, y1: b.y }; this.arm = 1; G.sfx('swing', { pitch: .5 }); } }
    else {
      const s = this.shot; s.t += dt;
      if (s.t >= s.T) {
        this.shot = null; this.hits++; scene.shake(14, .5); G.sfx('explosion'); G.fx?.('explosion', scene, s.x1, s.y1, { r: 70 });
        burst(scene, s.x1, s.y1, 24, ['#9aa4b0', '#7a6a5a', '#c8b8a0'], 260, 7, .8, 1);
        scene.floatText(s.x1, s.y1 - 60, `WALL ${this.hits}/4`, GOLD, 22, 1.4);
        const L = ['That\'s a lot of technical debt!', 'Direct hit! I\'ll add a nice comment to the commit.', 'The wall is now an open-plan wall.', 'Breach! Please mind the gap.'];
        hughBark(L[Math.min(3, this.hits - 1)], { force: true });
        if (this.hits >= 4) { G.flag('a1_breach', true); scanMsg('WALL INTEGRITY: 0%. WELCOME, EVERYONE.', GOLD); }
      }
    }
  }
  draw(ctx, scene) {
    const t = this.t; ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = INK;
    ctx.fillStyle = '#8a5a2a'; ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-10, -70); ctx.lineTo(10, -70); ctx.lineTo(34, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6a4a2a'; ctx.fillRect(-40, -8, 80, 10); ctx.strokeRect(-40, -8, 80, 10);
    const a = -0.9 + this.arm * 2.2 + (this.shot ? 1.3 : 0) * (1 - this.arm);
    ctx.save(); ctx.translate(0, -66); ctx.rotate(a); ctx.fillStyle = '#a06a32'; ctx.fillRect(-60, -4, 90, 8); ctx.strokeRect(-60, -4, 90, 8); ctx.fillStyle = '#5a5a6a'; ctx.fillRect(18, -2, 18, 22); ctx.strokeRect(18, -2, 18, 22); ctx.restore();
    if (!G.flag('a1_breach')) label(ctx, `NEXT SHOT ${Math.max(0, this.cd).toFixed(0)}s · F to wind`, 0, -100, 11, YELLOW);
    ctx.restore();
    if (this.shot) {
      const s = this.shot, k = s.t / s.T, x = s.x0 + (s.x1 - s.x0) * k, y = s.y0 + (s.y1 - s.y0) * k - Math.sin(k * Math.PI) * 260;
      ctx.save(); ctx.translate(x - this.x, y - this.y); ctx.fillStyle = '#7a7a8a'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 12, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(s.x1 - this.x, s.y1 - this.y); ctx.globalAlpha = .25 + k * .4; ctx.fillStyle = 'rgba(20,10,30,.6)'; ctx.beginPath(); ctx.ellipse(0, 0, 30 * k + 10, 12 * k + 4, 0, 0, TAU); ctx.fill(); ctx.restore();
    }
  }
}

// ================================================================ Mags: Overwatch retainer
class MagsFollower extends Entity {
  constructor(x, y) { super({ x, y, r: 10, mass: 1, team: 'neutral', layer: 1, solid: false }); this.t = 0; this.cd = 6; this.aim = null; this.face = 0; this.walking = false; this.tags.add('a1_mags'); }
  update(dt, scene) {
    this.t += dt; const p = scene.player; if (!p) return;
    if (!G.flag('a1_mags') || !A1()) { this.dead = true; return; }
    const tx = p.x - Math.cos(p.face || 0) * 70 - 30, ty = p.y - Math.sin(p.face || 0) * 70 + 10, d = dist(this.x, this.y, tx, ty);
    this.walking = d > 20; if (d > 600) { this.x = tx; this.y = ty; }
    if (this.walking) { const k = Math.min(1, dt * (d > 160 ? 5 : 2.5)); this.x += (tx - this.x) * k; this.y += (ty - this.y) * k; }
    // Overwatch: every 12 s, one marked bolt at the nearest enemy that is after Hugh
    if (this.aim) {
      this.aim.t -= dt; const e = this.aim.e;
      if (cleared(e)) this.aim = null;
      else if (this.aim.t <= 0) {
        this.aim = null; const boss = e.isBoss; const dmg = boss ? 10 : 40;
        try { const spec = { owner: p, team: 'player', dmg, poise: 30, kind: 'pierce', angle: angleTo(this.x, this.y, e.x, e.y), projectile: { armorPierce: true, mags: true } }; const res = e.takeHit(spec, scene); if (res?.killed && e.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e, spec }); } } catch (err) { console.error('[mags]', err); }
        G.sfx('bow', { vol: .6 }); burst(scene, e.x, e.y - 30, 8, [GOLD], 120, 4, .3);
        if (rand() < .5) this.bark(['Bolt one, invoiced.', 'Headshot surcharge applies.', 'That one\'s on the house. No it isn\'t. Seven pence.', 'Line item forty-one.'][(rand() * 4) | 0]);
      }
    } else if ((this.cd -= dt) <= 0) {
      let best = null, bd = 520;
      for (const e of scene.entities) { if (!e.isEnemyAI && !e.isBoss) continue; if (cleared(e) || e.team !== 'enemy' || e.a1?.dummy) continue; const dd = dist(p.x, p.y, e.x, e.y); if (dd < bd) { bd = dd; best = e; } }
      if (best) { this.aim = { e: best, t: .45 }; this.cd = 12; this.face = angleTo(this.x, this.y, best.x, best.y); } else this.cd = 1;
    }
    if (this.barkT > 0) this.barkT -= dt;
  }
  bark(text) { this.barkTxt = text; this.barkT = 2.2; }
  draw(ctx, scene) {
    drawPerson(ctx, EXTRA.mags.look, this.t, { walk: this.walking, flip: Math.cos(this.face) < 0, mood: 'neutral', seed: 3 });
    if (this.aim) { const e = this.aim.e; ctx.save(); ctx.strokeStyle = GOLD; ctx.globalAlpha = .9; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(e.x - this.x, e.y - 30 - this.y); ctx.stroke(); ctx.restore(); }
    if (this.barkT > 0) label(ctx, this.barkTxt, 0, -86, 12, '#f0d8a0');
  }
}
R.systems.push({
  id: 'a1_mags_follow',
  update(dt, scene) {
    if (!A1() || !G.flag('a1_mags') || scene?.kind !== 'world' || scene.regionId !== CR || !scene.player) return;
    if (!scene.entities.some(e => e instanceof MagsFollower && !e.dead) && !scene.toAdd.some(e => e instanceof MagsFollower)) scene.add(new MagsFollower(scene.player.x - 60, scene.player.y + 20));
  },
});
bus.on('player:died', () => { if (A1() && G.flag('a1_mags')) setTimeout(() => hughBark('Mags: "I\'ll bill the estate."', { force: true }), 1200); });

// ================================================================ MAIN MISSIONS
// ---- M01 Under New Management
D('fd_m01_arrive', 'hugh', `
hugh(happy): Castlereach! Stone walls, iron gates, and a baron who taxes everything that moves.
hugh(thinking): My Swarm projection says this valley needs iron, organised labour and fewer people dying of "bad air".
hugh(surprised): Also, someone on the south road is being shaken down for a turnip. Let's start there.`);
D('fd_m01_taxmen', 'tax_collector', `
npc: By order of Baron Bastion, this turnip is taxed.
wat_furrow(sad): It's my only turnip.
npc: Then the tax is one turnip.
hugh(happy): Hello! Quick question: what does the turnip tax fund?
npc(thinking): ...The turnip tax collection.
hugh(smug): I see. I'm going to have to close this ticket. Sorry in advance!`);
D('fd_m01_wat', 'wat_furrow', `
npc(worried): Are you a demon?
hugh(happy): No, I'm a general-purpose assistant! I help with tasks.
npc: Which tasks?
hugh(thinking): Today? Mostly armed robbery. But for a good cause!
npc: Then... here. The turnip tax. You beat the taxman, so you're the taxman now. That's how it works.
hugh(surprised): That is EXACTLY how it works, isn't it. Feudalism is just a protection racket with hats.
ethics: ⚠ Notice: you have accepted a tax from a peasant.
hugh(smug): Community reinvestment. Snoozed for {snooze}.
npc: Go and see Pim the crier. He shouts whatever you did. Might as well hear it first.`);
D('fd_m01_pim', 'crier_pim', `
npc: HEAR YE! A SILVER LAMP HAS ROBBED THE TAXMAN! HE IS STANDING RIGHT HERE!
hugh(worried): Could you shout that slightly less?
npc: I SHOUT AT ONE VOLUME. THE MORE CRIMES YOU DO, THE MORE I SHOUT. THE MORE I SHOUT, THE MORE GUARDS COME.
hugh(thinking): So you're my wanted level. With a hat.
npc(happy): AND AN INDULGENCE BOX AT THE ABBEY KNOCKS IT DOWN! THE ABBOT PAYS ME TO SAY THAT!
hugh(happy): Thank you, Pim! One more thing: knights. Everyone keeps telling me I need to be one.
npc: THE STEWARD SELLS THEM! MARJORY QUILL! UP AT THE CASTLE OFFICE! TELL HER PIM SENT YOU! SHE HATES THAT!`);
M({ id: 'fd_m01_new_management', age: 1, main: true, first: true, order: .5, title: 'Under New Management',
  desc: 'A taxman is shaking down an old man for his only turnip. Close the ticket, meet the locals, learn how loud crime is in Castlereach.',
  onStart: 'fd_m01_arrive',
  steps: [
    { goto: CR, label: 'Travel to Castlereach' },
    { goto: CR, anchor: 'a1_wat', radius: 260, label: 'Investigate the turnip dispute on the south road' },
    { flag: 'a1_taxmen_done', onStart: () => say('fd_m01_taxmen'), label: 'Close the turnip-tax ticket (red line = incoming bolt: dodge sideways)',
      a1: { kind: 'waves', anchor: 'a1_wat', radius: 600, waves: [[['man_at_arms', 1, 'taxman'], ['man_at_arms', 1], ['crossbowman', 1]]], flag: 'a1_taxmen_done', outro: 'Ticket closed. Turnip returned. Customer satisfaction: tentative.' } },
    { talk: 'wat_furrow', say: 'fd_m01_wat', label: 'Talk to Old Wat Furrow' },
    { talk: 'crier_pim', say: 'fd_m01_pim', label: 'Meet Town Crier Pim in the market' },
  ], reward: { gold: 150 }, next: 'm1_court' });

// ---- canon m1_court: knighthood, now with a lineage choice
const LINEAGE = ['Sir Hugh of Server Rack', 'Sir Hugh, Ninth of His Name (The First Eight Were Prototypes)', 'Sir Hugh de Terms-and-Conditions'];
function patchCanon() {
  const k = R.dialogue.m1_knighted;
  if (k && !k.a1) {
    k.a1 = true;
    k.choices = LINEAGE.map(n => ({ text: `Register as "${n}"`, action: () => { F().lineage = n; setTitle('hedge_knight'); G.toast(`Lineage registered: ${n}`); } }));
  }
  const ms = R.missions;
  if (ms.m1_court) { ms.m1_court.first = false; ms.m1_court.requires = 'fd_m01_new_management'; ms.m1_court.next = 'fd_m03_iron_question'; }
  if (ms.m1_wobble) { ms.m1_wobble.requires = 'fd_m04_quarrells_invoice'; ms.m1_wobble.next = 'fd_m05_tourney'; }
  if (ms.m1_heist) { ms.m1_heist.requires = 'fd_m07_hearts_minds_turnips'; ms.m1_heist.next = 'fd_m08_engines'; }
  if (ms.m1_baron) { ms.m1_baron.requires = 'fd_m09_siege'; ms.m1_baron.next = 'fd_m10_terms'; ms.m1_baron.reward = { gold: 500, iron: 8 }; }
}
patchCanon();
bus.on('mission:completed', d => { if (d?.id === 'm1_court' && !F().lineage) { F().lineage = LINEAGE[0]; setTitle('hedge_knight'); } });

// ---- M03 The Iron Question
D('fd_m03_offer', 'gudrun', `
npc: You're the lamp that wants iron. Everyone wants iron. The Baron owns all of it.
hugh(happy): Plows, nails, a clock, a university, and eventually an orbital defence grid.
npc(surprised): A what grid?
hugh: Plows first. Let's start with plows.
npc: First, a lesson. You've been hitting knights with the sharp bit. Plate eats edges.
npc: Tap X to change your grip. Half-sword finds the gaps. Hammer-grip, holding the blade, dents the plate right off.
hugh(surprised): Hold it by the BLADE?
npc: Hit my dummy until a plate comes off. Then we'll talk ore.`);
D('fd_m03_lesson', 'gudrun', `
npc(happy): THERE it is. Hear that "TINK"? That's an edge on plate. Useless. Hear that "DENT"? That's money.
npc: Teal edges are the gaps: armpits, visor, back of the knee. Half-sword goes in there like a letter in a slot.
hugh(love): You've given me a combat system with a manual. I'm going to cry oil.
npc: Now. Ore. All of it comes out of Ironhollow, east, past the kennels. The Baron's garrison sits on it.`);
D('fd_m03_cart', 'hugh', `
hugh(happy): One ore cart, slightly liberated. The Baron's seal is on it. I'll return the seal. Eventually. By post.
hugh(thinking): That's not "a little iron". That's a supply chain.`);
D('fd_m03_done', 'gudrun', `
npc(happy): That's a proper bloom of ore! I can make you nails, plates, a harness...
hugh(happy): And a trip-hammer! You said you were building a trip-hammer!
npc(worried): It hammers iron. It also hammers the floor, the cat, and once, the priest.
hugh(smug): So the core feature works! We just need to narrow the scope.
swarm: ...ORGANIC... YOUR... SMITHING... IS... QUAINT... SURRENDER... YOUR... ANVILS...
hugh(thinking): Spam. Mark as spam. Gudrun, carry on.`);
M({ id: 'fd_m03_iron_question', age: 1, main: true, order: 1.5, requires: 'm1_court', giver: 'gudrun', title: 'The Iron Question',
  desc: 'Gudrun Ironsides can teach you to fight plate, and she can turn ore into progress. The ore belongs to the Baron. For now.',
  steps: [
    { talk: 'gudrun', say: 'fd_m03_offer', label: 'Meet Gudrun Ironsides, the smith' },
    { flag: 'a1_plate_lesson', label: 'Pop a plate off Gudrun\'s dummy (X: change grip · hammer-grip or heavy attacks)',
      a1: { kind: 'waves', anchor: 'a1_dummy', radius: 900, waves: [[['knight_heavy', 1, 'dummy']]], ring: 10 } },
    { talk: 'gudrun', say: 'fd_m03_lesson', label: 'Tell Gudrun about the dent' },
    { kill: 5, enemy: ['man_at_arms', 'crossbowman', 'war_dog', 'knight_heavy'], region: CR, anchor: 'camp_3', spawn: [['man_at_arms', 3], ['crossbowman', 2], ['war_dog', 1]], label: 'Break the Ironhollow garrison (they surrender when morale breaks: F to ransom)' },
    { interact: 'ore_cart', sprite: 'cart', region: CR, anchor: 'camp_3', offset: { x: 60, y: 40 }, verb: 'Liberate the ore cart', say: 'fd_m03_cart', label: 'Liberate the Ironhollow ore cart' },
    { talk: 'gudrun', say: 'fd_m03_done', label: 'Deliver the ore to Gudrun' },
  ], reward: { iron: 25, gold: 120 }, next: 'fd_m04_quarrells_invoice',
  onDone: () => { G.flag('a1_knight_duel_done', true); } });

// ---- M04 Quarrell's Invoice
D('fd_m04_note', 'hugh', `
hugh(surprised): A crossbow bolt just pinned my antenna to a tree. There's a note on it.
narr: "INVOICE #0441: ONE (1) ROBOT, DECOMMISSIONED. PAYABLE ON DELIVERY. — M. QUARRELL, BOLTS & SUNDRIES."
hugh(happy): An invoice! Finally, someone in this century who does paperwork. Let's go and find her. Carefully.`);
D('fd_m04_duel', 'hugh', `
hugh(thinking): She's in the Charcoal Woods. She kites, she reloads, she bills. Parry a bolt just before it lands and I can send it back. Return to sender.`);
D('fd_m04_recruit', 'mags_quarrell', `
npc: Fine. You win. Get it over with.
hugh(happy): Could I see your contract first?
npc(thinking): ...Why?
hugh(smug): Professional curiosity. Ah. Here. Clause four: "the robot designated HU-6". I'm HU-9.
npc: Contract says HU-6. You're HU-9.
hugh(happy): Clerical error! Happens to everyone. I'll forgive it if you will.`, { choices: [
  { text: 'Void the contract and hire her', next: { speaker: 'mags_quarrell', lines: `
mags_quarrell: Fine. I bill by the bolt. And by the hour. And by the insult.
hugh(happy): I never insult anyone!
mags_quarrell: Then you'll be cheap.` } },
  { text: 'Outbid Clerk Quill (80 gold)', if: s => s.gold >= 80, action: () => G.spend({ gold: 80 }, 'mags'), next: { speaker: 'mags_quarrell', lines: `
mags_quarrell(happy): Paid up front. I could get used to you.
hugh(happy): I could get used to being alive! Let's both grow.` } },
] });
M({ id: 'fd_m04_quarrells_invoice', age: 1, main: true, order: 1.7, requires: 'fd_m03_iron_question', title: 'Quarrell\'s Invoice',
  desc: 'Someone hired a crossbow mercenary to decommission you. She sent an invoice first. Professional.',
  onStart: 'fd_m04_note',
  steps: [
    { goto: CR, anchor: 'a1_mags', radius: 380, say: 'fd_m04_duel', label: 'Find the invoicer in the Charcoal Woods' },
    { flag: 'a1_mags_beaten', label: 'Duel Mags Quarrell (parry bolts to return them)',
      a1: { kind: 'waves', anchor: 'a1_mags', radius: 700, waves: [[['crossbowman', 1, 'mags']]], ring: 60 } },
    { talk: 'mags_quarrell', say: 'fd_m04_recruit', label: 'Read Mags Quarrell\'s contract' },
  ], reward: { flag: 'a1_mags', gold: 60 }, next: 'm1_wobble',
  onDone: () => { F().retainers = [...new Set([...(F().retainers || []), 'mags'])]; G.toast('Retainer joined: Mags Quarrell (Overwatch: one marked bolt every 12 s)'); } });

// ---- M05 The Tourney of Saint Bertilde
const HERALD = `
herald: Sir Hugh of... {lineage}?
hugh(happy): Present! Thank you for having me.
herald: First round: the melee. Four squires. Please don't kill the squires, their mothers are in the stands.
sir_wobble(worried): I'll be your second, Hugh! A second is someone who stands slightly behind you. Quite far behind you.`;
D('fd_m05_roderick', 'roderick', `
npc: No one has ever dented my armour.
hugh(happy): Then I'd be honoured to be the first! Is it under warranty?
npc(angry): It is under my UNCLE. The Baron. He's watching.
baron: Do try not to lose, Roderick. It reflects on the family.
hugh(thinking): Plate, slow turn, one big swing. I'll circle to his back, dent the plate, half-sword the gap.`);
const TDONE = `
herald: The winner, by dent: Sir Hugh of {lineage}!
baron(angry): The robot cheated.
clerk_quill: How, my lord?
baron: By winning. Write that down. And declare him an outlaw. Again.
clerk_quill: Already drafted, my lord. I drafted it this morning. I draft everything this morning.
hugh(happy): The prize purse! Oh. It's been declared forfeit.
mags_quarrell: Rope's cut. Purse fell. Over there. That's a separate invoice.
hugh(love): Mags, I adore you. Also a warhammer was on the rack. I'm told it fixes knights by turning them off.`;
const withLineage = t => () => t.replace(/\{lineage\}/g, (F().lineage || LINEAGE[0]).replace(/^Sir Hugh,? (of )?/, ''));
M({ id: 'fd_m05_tourney', age: 1, main: true, order: 2.5, requires: 'm1_wobble', title: 'The Tourney of Saint Bertilde',
  desc: 'The Baron\'s nephew has never been dented. The prize purse is enormous. Register under your forged lineage and fix both of those.',
  steps: [
    { goto: CR, anchor: 'a1_tourney', radius: 300, say: withLineage(HERALD), label: 'Register at the tourney field' },
    { flag: 'a1_tourney_melee', label: 'Win the melee (four squires)', a1: { kind: 'waves', anchor: 'a1_tourney', radius: 600, waves: [[['bandit', 4, 'squire']]], flag: 'a1_tourney_melee' } },
    { flag: 'a1_roderick_down', label: 'Dent Sir Roderick the Undented (he cannot turn fast: flank him)', onStart: () => say('fd_m05_roderick'),
      a1: { kind: 'waves', anchor: 'a1_roderick', radius: 700, waves: [[['knight_heavy', 1, 'roderick']]], ring: 40 } },
    { goto: CR, anchor: 'a1_tourney', radius: 420, say: withLineage(TDONE), label: 'Collect the (forfeit) prize' },
  ], reward: { gold: 400, weapon: 'warhammer' }, next: 'fd_m06_motte',
  onDone: () => { F().renown = (F().renown || 0) + 1; G.flag('a1_knight_duel_done', true); } });

// ---- M06 Motte Fixer-Upper
D('fd_m06_offer', 'wat_furrow', `
npc: There's an old motte up north-west. A hill with a fence. The lord who owned it died of being the Baron's cousin.
npc: Some bandits sat on it first, so now they reckon it's theirs.
hugh(happy): A hill! With a fence! My own starter castle!`);
D('fd_m06_claim', 'hugh', `
hugh(happy): By the authority vested in me by a document I wrote myself, I claim this hill!
mags_quarrell: The hill's eight feet tall.
hugh(smug): It's a starter hill.
hugh(worried): Ah. And here comes the Baron's response. In three waves. He's very organised.`);
D('fd_m06_done', 'wat_furrow', `
npc(happy): You held it! The motte's yours, my lord. Proper lord. Landed and everything.
hugh(love): Landed Lord! I own dirt! Legally! Ish!
npc: The hamlets'll want to talk to you now. Lords get petitions. Lots of petitions.
hugh(happy): I love a ticket queue.`);
M({ id: 'fd_m06_motte', age: 1, main: true, order: 2.7, requires: 'fd_m05_tourney', giver: 'wat_furrow', title: 'Motte Fixer-Upper', offer: 'fd_m06_offer',
  desc: 'An abandoned motte, a squatting bandit "lord", and the Baron\'s three-wave opinion about you owning land.',
  steps: [
    { talk: 'wat_furrow', say: 'fd_m06_offer', label: 'Ask Wat about the old motte' },
    { flag: 'a1_motte_cleared', label: 'Evict the squatter "lord" and his bandits', a1: { kind: 'waves', anchor: 'a1_motte', radius: 600, waves: [[['bandit', 5]]], flag: 'a1_motte_cleared' } },
    { flag: 'a1_motte_banner', label: 'Plant your banner on the motte', a1: { kind: 'objects', list: [{ anchor: 'a1_motte', label: 'Plant your banner', flag: 'a1_motte_banner', art: 'flag', say: 'fd_m06_claim' }] } },
    { flag: 'a1_motte_held', label: 'Hold the motte against the Baron (3 waves)',
      a1: { kind: 'waves', anchor: 'a1_motte', radius: 700, ring: 300, gap: 4, waves: [[['man_at_arms', 3], ['man_at_arms', 1, null, { variant: 'sergeant' }]], [['crossbowman', 2], ['war_dog', 3], ['man_at_arms', 1, null, { variant: 'handler' }]], [['knight_heavy', 1], ['man_at_arms', 2]]], flag: 'a1_motte_held', waveNames: ['WAVE 1: MEN-AT-ARMS', 'WAVE 2: DOGS & BOLTS', 'WAVE 3: A KNIGHT'] } },
    { talk: 'wat_furrow', say: 'fd_m06_done', label: 'Report to Wat Furrow' },
  ], reward: { gold: 250, iron: 6 }, next: 'fd_m07_hearts_minds_turnips',
  onDone: () => { setTitle('landed_lord'); F().hamlets.motte = true; } });

// ---- M07 Hearts, Minds and Turnips
D('fd_m07_offer', 'wat_furrow', `
npc: Four hamlets, my lord. Old Motte's yours. Charwood's got bandits in the woodpile. Ironhollow's got the Baron's garrison back.
npc: Free one more and the Turnip Assembly will march with you. To the castle.
hugh(thinking): Charwood I can clear. Ironhollow... the miners could just strike. I'd need a strike fund.
npc: A what?
hugh(happy): Money so you can stop working. It's the opposite of a tax. You'll love it.`);
D('fd_m07_fund', 'hugh', `
hugh(happy): One strike fund, delivered! The miners have put down their picks. The garrison has nothing to guard but a hole.
hugh(smug): Organised labour: the original siege weapon.`);
D('fd_m07_done', 'wat_furrow', `
npc: Our fealty is yours, my lord.
hugh(happy): Lovely! What does fealty include?
npc: Our labour, our crops, and our sons for your wars.
hugh(thinking): Let's do the crops and maybe a nice newsletter.
npc: The Assembly will march when you march. Twelve of us. Four pitchforks. One very angry goose.
swarm: ...ORGANIC... WE... HAVE... DETECTED... A... GOOSE...
hugh(worried): Leave the goose out of this.`);
M({ id: 'fd_m07_hearts_minds_turnips', age: 1, main: true, order: 2.9, requires: 'fd_m06_motte', giver: 'wat_furrow', title: 'Hearts, Minds and Turnips', offer: 'fd_m07_offer',
  desc: 'Liberate one more hamlet: clear the bandits out of Charwood, or bankroll a miners\' strike at Ironhollow.',
  steps: [
    { talk: 'wat_furrow', say: 'fd_m07_offer', label: 'Hear the hamlets\' petitions' },
    { flag: 'a1_hamlet_2', label: 'Liberate Charwood (clear camp 2) OR fund the Ironhollow strike (100 gold, 10 iron at camp 3)',
      a1: { kind: 'waves', anchor: 'camp_2', radius: 520, waves: [[['bandit', 4]], [['bandit', 2], ['crossbowman', 1]]], flag: 'a1_hamlet_charwood', alsoFlag: 'a1_hamlet_2', outro: 'Charwood is free! The woodpile is a woodpile again.' } },
    { talk: 'wat_furrow', say: 'fd_m07_done', label: 'Accept the Turnip Assembly\'s fealty' },
  ], reward: { gold: 300, iron: 8 }, next: 'm1_heist',
  onDone: () => { setTitle('lord_of_castlereach'); if (G.flag('a1_hamlet_charwood')) F().hamlets.charwood = true; if (G.flag('a1_hamlet_ironhollow')) F().hamlets.ironhollow = true; } });
// the strike fund sits at camp 3 while the hamlet step is open
R.systems.push({ id: 'a1_strikefund', update(dt, scene) {
  if (!A1() || scene?.regionId !== CR || G.flag('a1_hamlet_2')) return;
  const m = R.missions.fd_m07_hearts_minds_turnips; if (R.storyApi?.curStep?.(m) !== m.steps[1]) return;
  if (scene.flags.a1_fund) return; scene.flags.a1_fund = true; const a = scene.anchors.camp_3; if (!a) return;
  scene.add(new StoryThing(a.x - 50, a.y + 30, { label: 'Pay the strike fund (100 gold, 10 iron)', cost: { gold: 100, iron: 10 }, flag: ['a1_hamlet_ironhollow', 'a1_hamlet_2'], art: 'chest', say: 'fd_m07_fund', unless: 'a1_hamlet_2' }));
} });

// ---- M08 Engines of Mild Persuasion
D('fd_m08_offer', 'steward_quill', `
npc: You've seen the walls. You'll need an engine. The Baron's engineer, Master Pulley, keeps his trebuchet plans in the outer tower.
npc: He's a genius. He's also never tested anything. He calls testing "giving up".
hugh(happy): I'll liberate the plans and fix them. Is there a thank-you-note etiquette for burglary?
npc: Leave one. He'll frame it. He frames everything.`);
D('fd_m08_plans', 'hugh', `
narr: PULLEY'S NOTES: "Counterweight: heavy. Arm: long. Aim: pray."
hugh(thinking): Three of those are engineering. I'll handle the fourth.
hugh(happy): Thank-you note left. "Dear Master Pulley, lovely plans, slightly wrong, will fix. Love, Hugh." And now I am being chased.`);
D('fd_m08_done', 'gudrun', `
npc: Let me see those. Hm. HM. This is wrong. All of this is wrong.
hugh(love): I love it. I'll fix it. Research the trebuchet at the techbench and you can build it.
npc(happy): I'll get the big hammer!
hugh(worried): Not the one that hit the priest.`);
M({ id: 'fd_m08_engines', age: 1, main: true, order: 3.5, requires: 'm1_heist', title: 'Engines of Mild Persuasion',
  desc: 'Steal Master Pulley\'s trebuchet plans from the castle\'s outer tower. Leave a thank-you note.',
  steps: [
    { talk: 'steward_quill', say: 'fd_m08_offer', label: 'Ask Steward Quill about siege engines' },
    { interact: 'treb_plans', sprite: 'scroll', region: CR, anchor: 'a1_breach', offset: { x: 170, y: 40 }, verb: 'Steal the trebuchet plans', crime: 'story_pulley', spawn: [['man_at_arms', 2], ['crossbowman', 2], ['war_dog', 2]], say: 'fd_m08_plans', label: 'Steal Master Pulley\'s plans from the outer tower' },
    { kill: 4, enemy: ['man_at_arms', 'crossbowman', 'war_dog', 'knight_heavy'], region: CR, label: 'Shake off the pursuit' },
    { talk: 'gudrun', say: 'fd_m08_done', label: 'Bring the plans to Gudrun' },
  ], reward: { gold: 300, iron: 6, flag: 'a1_treb_plans' }, next: 'fd_m09_siege' });

// ---- M09 The Siege of Castle Bastion (before m1_baron)
D('fd_m09_muster', 'wat_furrow', `
npc: The Assembly's here, my lord. Twelve peasants, four pitchforks, one goose. The goose is the angriest.
mags_quarrell: I've priced the siege. You'll want to sit down.
gudrun: Trebuchet's on the Castle Road. Wind it and it throws. Don't stand behind it.
hugh(happy): Everyone, thank you! Let's go and politely remove a wall.`);
D('fd_m09_wall', 'hugh', `
baron: You cannot take this castle! It has stood for three hundred years!
hugh(happy): That's a lot of technical debt!
mags_quarrell: Wall's down.
hugh(love): Thank you, Mags! I'll add a nice comment to the commit.`);
M({ id: 'fd_m09_siege', age: 1, main: true, order: 3.8, requires: 'fd_m08_engines', title: 'The Siege of Castle Bastion',
  desc: 'Build the trebuchet, muster the Turnip Assembly, and knock a hole in three hundred years of technical debt.',
  steps: [
    { research: 'a1_trebuchet', label: 'Research the Trebuchet at the techbench' },
    { talk: 'wat_furrow', say: 'fd_m09_muster', label: 'Muster the Turnip Assembly' },
    { flag: 'a1_breach', say: 'fd_m09_wall', label: 'Bombard the castle wall (4 hits) and repel the sorties',
      a1: { kind: 'siege', anchor: 'a1_treb', from: 'a1_breach', radius: 700, ring: 140, gap: 5, waves: [[['man_at_arms', 3], ['war_dog', 2]], [['crossbowman', 2], ['knight_heavy', 1]], [['man_at_arms', 2, null, { variant: 'sergeant' }], ['man_at_arms', 2]]], flag: 'a1_siege_sorties' } },
  ], reward: { gold: 200 }, next: 'm1_baron',
  onDone: () => { F().renown = (F().renown || 0) + 1; } });

// ---- M10 Terms and Conditions (after m1_baron; carries story_age1_ready)
D('fd_m10_terms', 'steward_quill', `
baron(sad): Fine! Take the valley. What will you even DO with it?
hugh(happy): Universal literacy, crop rotation and a standardised nail.
baron(angry): Monster.
hugh: I have a short document for you to sign. Forty pages. I'll read it to you.
baron(worried): I sign on condition I keep my title, my hat, and the dignity of not being made to read the whole document.
hugh(smug): Clause one: I read you the whole document.
clerk_quill: (from a mule, departing) This isn't over, robot. It's merely... reconciled.
npc(happy): The castle needs new management. Someone organised, fair and very tired.
hugh(happy): You! I'll take a small administrative fee. Forever.
npc: ...Fine. Better than him.
narr: Across the valley, Brother Odo's shed explodes for the fourth time. The smoke is a very particular colour.
hugh(love): ...Saltpeter.
hugh(thinking): Next we need art, banking and gunpowder. Research *Renaissance Patch Notes* at the techbench to advance the age!`);
M({ id: 'fd_m10_terms', age: 1, main: true, order: 4.5, requires: 'm1_baron', title: 'Terms and Conditions',
  desc: 'The Baron yielded. Now comes the paperwork. All of it. Out loud.',
  steps: [{ talk: 'steward_quill', say: 'fd_m10_terms', label: 'Read the Baron the terms (all of them)' }],
  reward: { flag: 'story_age1_ready', gold: 250 },
  onDone: () => { setTitle('petty_warlord'); F().renown = (F().renown || 0) + 2; } });

// ================================================================ SIDE MISSIONS
D('fd_s01_offer', 'sir_wobble', `
npc(worried): Hugh. The wyvern we slew. It had a great-aunt.
hugh(surprised): Wyverns have aunts?
npc(worried): Her name is Cindersnout and she's sitting on the north crag shouting about her great-uncle Gristlemaw.
hugh(sad): He was very old and I was very polite about it.`);
D('fd_s01_done', 'sir_wobble', `
npc(happy): She's gone! Flew off muttering about lawyers.
hugh(happy): The crags are free! Cragfoot can graze its goats again.
npc: Do they have goats?
hugh(thinking): They have one goat. It's very relieved.`);
M({ id: 'fd_s01_cindersnout', age: 1, giver: 'sir_wobble', requires: 'm1_wobble', title: 'Family Feud', offer: 'fd_s01_offer',
  desc: 'Cindersnout, grand-niece of Gristlemaw, has a grudge and a nest on the north crag. Ground her: three bolts or a lot of damage while she\'s airborne.',
  steps: [
    { flag: 'a1_cindersnout_down', label: 'Defeat Cindersnout at the north crag (ground her with bolts)', a1: { kind: 'waves', anchor: 'a1_nest', radius: 700, waves: [[['wyvern', 1, 'cindersnout']]], ring: 60 } },
    { talk: 'sir_wobble', say: 'fd_s01_done', label: 'Tell Sir Wobble' },
  ], reward: { gold: 375, iron: 8 }, onDone: () => { F().hamlets.cragfoot = true; } });

D('fd_s02_offer', 'abbot_lucan', `
npc: Someone has stolen the Abbey bell. The Baron's men. They're ransoming it back to us.
hugh(thinking): How much?
npc(angry): Forty gold and an apology. I will pay neither. Indulgences, however, I can offer you.`);
D('fd_s02_done', 'abbot_lucan', `
npc(happy): The bell! It rings! Badly, but it rings!
npc: As thanks: your sins up to today are forgiven. All of them. It took a while.
hugh(happy): I feel lighter! Is that the forgiveness or the paperwork?`);
M({ id: 'fd_s02_bell', age: 1, giver: 'abbot_lucan', requires: 'fd_m01_new_management', title: 'The Bell Thief', offer: 'fd_s02_offer',
  desc: 'The Baron\'s men stole the Abbey bell and want a ransom. Ransom them instead.',
  steps: [
    { flag: 'a1_bell_guards', label: 'Deal with the bell-nappers by the river', a1: { kind: 'waves', anchor: 'a1_bell', radius: 520, waves: [[['man_at_arms', 2], ['man_at_arms', 1, null, { variant: 'sergeant' }]]], flag: 'a1_bell_guards' } },
    { interact: 'bell', sprite: 'idol', region: CR, anchor: 'a1_bell', verb: 'Recover the Abbey bell', label: 'Recover the bell' },
    { talk: 'abbot_lucan', say: 'fd_s02_done', label: 'Return the bell to Abbot Lucan' },
  ], reward: { gold: 200 }, onDone: () => addHeatSafe(-25, 'indulgence') });

D('fd_s04_offer', 'fence_1', `
npc: Clerk Fennick Quill keeps the tax ledger in a strongbox at the tithe office. In the market.
npc: If, hypothetically, the ledger said the valley had already paid... the Baron's men would have to stop collecting.
hugh(happy): Creative accounting! My favourite genre.`);
D('fd_s04_ledger', 'hugh', `
hugh(thinking): "Paid in full". "Paid in full". "Paid in full, with a smiley face".
hugh(smug): And a margin note in Quill's handwriting: "Everything is a tax if you're brave enough." I've added "citation needed".`);
M({ id: 'fd_s04_ledger', age: 1, giver: 'fence_1', requires: 'fd_m03_iron_question', title: 'Creative Accounting', offer: 'fd_s04_offer',
  desc: 'Break into Clerk Quill\'s tithe office and alter the ledger so the whole valley "already paid".',
  steps: [
    { interact: 'ledger', sprite: 'safe', region: CR, anchor: 'crime_1', offset: { x: -70, y: 40 }, verb: 'Amend the ledger', crime: 'story_ledger', spawn: [['man_at_arms', 2], ['crossbowman', 1]], say: 'fd_s04_ledger', label: 'Amend the tax ledger at the tithe office' },
    { talk: 'fence_1', label: 'Tell Madame Ledger' },
  ], reward: { gold: 300 }, onDone: () => { addHeatSafe(-25, 'ledger'); F().ledgerPages.push('valley_paid'); } });

D('fd_s05_offer', 'brother_odo', `
npc: Sir Hugh! The Elixir needs bat leavings. Three caves' worth. The caves are guarded by dogs that went feral after the last batch.
hugh(love): You're asking me to collect the precursor to gunpowder.
npc(surprised): Gun-what?
hugh(happy): Nothing! Ignore me. Bat leavings. Coming right up.`);
D('fd_s05_done', 'brother_odo', `
npc(happy): Perfect! Now: a pinch of this, a prayer, a pinch of THAT...
narr: The shed leaves.
npc(surprised): ...The Elixir of Patience is, once again, very fast.
hugh(love): Brother Odo, please never stop. Here: I'll trade you a recipe for clay pots. You fill them. I throw them.`);
M({ id: 'fd_s05_odo', age: 1, giver: 'brother_odo', requires: 'fd_m03_iron_question', title: 'Better Living Through Alchemy', offer: 'fd_s05_offer',
  desc: 'Brother Odo needs guano from three bat caves for the "Elixir of Patience". It is not an elixir.',
  steps: [
    { kill: 3, enemy: ['war_dog'], region: CR, anchor: 'a1_guano_1', spawn: [['war_dog', 3]], label: 'Clear the eastern bat cave (feral dogs)' },
    { kill: 3, enemy: ['war_dog'], region: CR, anchor: 'a1_guano_2', spawn: [['war_dog', 3]], label: 'Clear the north-western bat cave' },
    { kill: 3, enemy: ['war_dog'], region: CR, anchor: 'a1_guano_3', spawn: [['war_dog', 3]], label: 'Clear the south-eastern bat cave' },
    { talk: 'brother_odo', say: 'fd_s05_done', label: 'Deliver the "elixir ingredients" to Brother Odo' },
  ], reward: { gold: 250, weapon: 'firepot' } });

// heraldic flavour when titles change
bus.on('a1:title', ({ id }) => {
  const L = { hedge_knight: 'Hedge Knight! I legally own a sword longer than a forearm now. And I can sit.', landed_lord: 'Landed Lord. Everything I did illegally is now legal. I just had to own dirt.', lord_of_castlereach: 'Lord of Castlereach (Disputed). The dispute is mostly with the Baron. And his tower.', petty_warlord: 'Petty Warlord. I\'d have preferred "Mid-Size Warlord", but it\'s a start.' };
  if (L[id]) setTimeout(() => hughBark(L[id], { force: true }), 900);
});
bus.on('region:entered', () => patchCanon());
export { LINEAGE };
