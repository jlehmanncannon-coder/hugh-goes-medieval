// SIX-COUNT GUNPLAY (age 3 signature mechanic #3).
// - The Courtesy Six (revolver): reloads one round at a time; every round is live at once; firing or dodging
//   keeps what is loaded. Hold R with 30+ PSI for a Piston Reload. Heavy = Fan the Hammer (15 stamina);
//   with 40+ PSI it becomes a Steam Fan (tight spread, every round ricochets twice). Point-blank light = Pistol Whip.
// - The Persuader (shotgun): two barrels. Heavy = Both Barrels with a Recoil Hop; with 40+ PSI a piercing Steam Slug.
// - Hat Tip: every press of aim starts with a 0.1 s parry that CATCHES bullets (+1 round) and parries melee.
// - Quickdraw: the first shot within 0.25 s of swapping to a gun deals x1.5.
// - Saber: a fully charged heavy with 40+ PSI becomes the Kettle Lunge.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Player } from '../../combat/player.js';
import { fireNow, startReload, cancelReload, BASH } from '../../combat/guns.js';
import { Shot } from '../../combat/shots.js';
import { clamp, dist, dist2, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { isA3, kettleOn, tech, hughSay, tutorial, INK, TEAL, GOLD, PAPER, RED, topHat, steamPuff, onA3, pick } from './util3.js';
import { psi, addPressure, spendPressure, SteamCloud } from './kettle.js';

// ---------------------------------------------------------------- age-gated weapon stats
function ageStats(def, vals) {
  for (const k in vals) {
    let base = def[k];
    Object.defineProperty(def, k, { configurable: true, enumerable: true, get: () => (isA3() ? vals[k] : base), set: v => { base = v; } });
  }
}
const W = R.weapons;
if (W.revolver) ageStats(W.revolver, { name: 'The Courtesy Six', desc: 'Six rounds. Each one comes with a sincere apology, delivered at roughly the same speed. Loads one round at a time.',
  reloadStyle: 'shell', reload: .267, dmg: 16, rate: 4.6, speed: 1400, range: 560, spread: .1, aimSpread: .025, poise: 9, knock: 60 });
if (W.shotgun) ageStats(W.shotgun, { name: 'The Persuader', desc: 'A double-barrelled argument. Wins most debates at a range of "quite close". Heavy: both barrels.',
  mag: 2, reload: .367, pellets: 8, dmg: 7, spread: .38, aimSpread: .28, range: 260, speed: 1100, rate: 3.75, poise: 5, knock: 30, pump: false });
if (W.saber) ageStats(W.saber, { name: "The Brigadier's Regret", desc: "Belonged to a brigadier. He regrets lending it to Hugh. Hugh regrets nothing; he has a form for that." });

// ---------------------------------------------------------------- player wrapper
const origUpdate = Player.prototype.update;
Player.prototype.update = function (dt, scene) {
  if (!isA3() || this.dying || !scene) return origUpdate.call(this, dt, scene);
  const sp = G.state.player, d = this.weapon;
  const ctl = !this.frozen && input.enabled && !G.paused;
  // timers
  for (const k of ['a3tip', 'a3tipVis', 'a3qd', 'a3hopT']) if (this[k] > 0) this[k] -= dt;
  // shotgun mag clamp (base pump gun held 5)
  if (sp.mags.shotgun > 2) { sp.ammo.shot = (sp.ammo.shot || 0) + sp.mags.shotgun - 2; sp.mags.shotgun = 2; }
  // quickdraw on swap
  if (this.a3lastW !== this.weaponId) { if (this.a3lastW && d.type === 'ranged') { this.a3qd = .25; this.a3qdUsed = false; } this.a3lastW = this.weaponId; }
  const free = this.state === 'free' && this.swapT <= 0;
  if (ctl) {
    // Hat Tip: every aim press opens a parry window
    if (d.type === 'ranged' && input.pressed('block') && (free || this.state === 'fan')) { this.a3tip = .1 + (tech('t3_hat') ? .033 : 0); this.a3tipVis = .32; G.sfx('swing', { vol: .3, pitch: 1.6 }); }
    // Piston Reload
    if (this.weaponId === 'revolver' && input.down('reload')) {
      this.a3rHold = (this.a3rHold || 0) + dt;
      if (this.a3rHold > .333 && !this.a3piston && kettleOn() && psi(this) >= 30 && (sp.mags.revolver || 0) < 6 && (sp.ammo.rounds || 0) > 0) pistonReload(this, scene);
    } else { this.a3rHold = 0; this.a3piston = false; }
    // heavies
    if (free && input.pressed('heavy')) {
      if (this.weaponId === 'shotgun') { input.consume('heavy'); bothBarrels(this, scene); }
      else if (this.weaponId === 'revolver' && kettleOn() && psi(this) >= 40 && (sp.mags.revolver || 0) > 0) { spendPressure(this, 40); this.a3steam = true; scene.floatText(this.x, this.y - 64, 'STEAM FAN!', '#ffffff', 18, .9); steamPuff(scene, this.x, this.y, 6, 20, 30); }
    }
    // Pistol Whip at point blank
    if (free && this.weaponId === 'revolver' && !input.down('block') && input.pressed('light')) {
      const foe = scene.nearest(this.x, this.y, e => e.team === 'enemy' && e.hp > 0 && !e.isProp && !e.untargetable, 48);
      if (foe && this.canSpend()) { input.consume('light'); this.face = this.aim = angleTo(this.x, this.y, foe.x, foe.y); this.startAttack(scene, BASH.swing, 'bash', { def: BASH }); hughSay(pick(['Personal space, please.', 'Too close! Respectfully.', 'Pardon my elbow. And my revolver.']), 10, 'whip'); }
    }
  }
  const prevState = this.state, prevMag = sp.mags[this.weaponId];
  const r = origUpdate.call(this, dt, scene);
  // Fan the Hammer costs stamina
  if (this.state === 'fan' && prevState !== 'fan') { this.spend(15); if (!this.a3steam) hughSay(pick(['Everyone in this doorway, please.', 'Rapid apologies incoming!', 'Fanning! It\'s a very rude fan.']), 12, 'fan'); }
  if (this.state !== 'fan' && prevState === 'fan') this.a3steam = false;
  // revolver empty bark / sixth shot
  if (this.weaponId === 'revolver' && prevMag > 0 && sp.mags.revolver === 0) { hughSay(pick(["One moment, I'm restocking my apologies.", 'Six! Counted every one.', 'Reloading. Please hold. Your call is important to me.']), 9, 'empty6'); tutorial('sixcount', 'The Courtesy Six reloads ONE round at a time (tap R). Every round is live as soon as it clicks in: fire any time. Hold R with 30+ PSI for a Piston Reload.', 6200); }
  // Kettle Lunge: a full-charge saber heavy with 40+ PSI
  const A = this.atk;
  if (this.state === 'attack' && A && A.kind === 'heavy' && !A.a3chk) {
    A.a3chk = true;
    if (this.weaponId === 'saber' && A.charge >= .95 && kettleOn() && spendPressure(this, 40)) {
      this.a3lunge = .55; this.invuln = Math.max(this.invuln, .17); this.a3hop = { a: A.dir, v: 860, t: .233 }; this.a3hopT = .233;
      scene.add(new SteamCloud({ x: this.x, y: this.y, owner: this, r: 40, dmg: 0, life: .6 }));
      scene.floatText(this.x, this.y - 64, 'KETTLE LUNGE!', '#ffffff', 18, .9);
    }
  }
  // hops (recoil hop, kettle lunge) override velocity for a moment
  if (this.a3hopT > 0 && this.a3hop) { this.vx = Math.cos(this.a3hop.a) * this.a3hop.v; this.vy = Math.sin(this.a3hop.a) * this.a3hop.v; }
  return r;
};

function pistonReload(p, scene) {
  const sp = G.state.player; p.a3piston = true; spendPressure(p, 30); cancelReload(p);
  const take = Math.min(6 - (sp.mags.revolver || 0), sp.ammo.rounds || 0); sp.mags.revolver += take; sp.ammo.rounds -= take;
  G.sfx('reload'); G.sfx('explosion', { vol: .25, pitch: 2 }); steamPuff(scene, p.x, p.y, 10, 50, 20);
  scene.floatText(p.x, p.y - 64, 'PISTON RELOAD!', '#bfe8ff', 17, .9);
  scene.hit({ owner: p, team: 'player', shape: 'circle', x: p.x, y: p.y, r: 60, dmg: 4, poise: 15, knock: 300, kind: 'fire', hitSet: new Set(), a3src: 'piston' });
  scene.shake(4, .15);
}
function bothBarrels(p, scene) {
  const sp = G.state.player, d = p.weapon, m = sp.mags.shotgun || 0;
  if (p.fireCD > 0) return;
  if (m <= 0) { if ((sp.ammo.shot || 0) > 0) startReload(p, d); else G.sfx('empty'); return; }
  cancelReload(p);
  if (kettleOn() && psi(p) >= 40) { // Steam Slug
    spendPressure(p, 40); sp.mags.shotgun = m - 1;
    const a = p.aim, x = p.x + Math.cos(a) * 26, y = p.y + Math.sin(a) * 26;
    scene.add(new Shot({ x, y, angle: a, speed: 1300, owner: p, team: 'player', dmg: 60 * (p.dmgMult || 1), poise: 70, knock: 420, kind: 'bullet', r: 8, range: 500, life: .5, pierce: 2, sprite: 'cb_ball', color: '#ffffff' }));
    G.sfx('gunshot_heavy'); G.fx('muzzle', scene, x, y - 16, { angle: a }); steamPuff(scene, x, y, 8, 20, 16); scene.shake(9, .2);
    scene.floatText(p.x, p.y - 64, 'STEAM SLUG!', '#ffffff', 18, .9);
    p.fireCD = .5; p.recoilT = .25; p.a3hop = { a: a + Math.PI, v: 380, t: .12 }; p.a3hopT = .12;
    return;
  }
  const n = Math.min(2, m), a = p.aim;
  for (let i = 0; i < n; i++) fireNow(p, scene, d, a + (i ? .06 : -.06));
  p.fireCD = .4; p.recoilT = .3;
  if (n === 2) { p.a3hop = { a: a + Math.PI, v: 675, t: .133 }; p.a3hopT = .133; scene.shake(10, .2); hughSay(pick(['Both barrels! For emphasis.', 'Recoil hop! I meant to do that.', 'Persuasion complete.']), 10, 'barrels'); }
}

// tighten Steam Fan spread at the source
onA3('a3:shot', ({ p, owner }) => {
  if (p.a3steam) { const a = owner.aim + clamp(angleDiff(owner.aim, p.angle), -.5, .5) * .3; p.angle = a; p.vx = Math.cos(a) * p.speed; p.vy = Math.sin(a) * p.speed; p.color = '#e8f4ff'; }
});

// ---------------------------------------------------------------- Hat Tip: catch bullets, parry melee
const prevBefore = Player.prototype.onBeforeHit;
Player.prototype.onBeforeHit = function (info, scene) {
  if (isA3() && this.a3tip > 0 && this.weapon?.type === 'ranged' && !this.dying && !info.unparryable && !info.hazard && !info.grab && !['explosion', 'fire', 'goo'].includes(info.kind)) {
    const pr = info.projectile;
    const sx = pr ? pr.x - Math.cos(pr.angle) * 20 : info.srcX ?? info.owner?.x ?? this.x, sy = pr ? pr.y - Math.sin(pr.angle) * 20 : info.srcY ?? info.owner?.y ?? this.y;
    const inc = angleTo(this.x, this.y, sx, sy);
    if (Math.abs(angleDiff(this.aim, inc)) < 1.1) {
      this.a3tip = 0; G.hitstop(.07); scene.shake(4, .15); G.sfx('parry');
      G.fx('parry', scene, (this.x + sx) / 2, (this.y + sy) / 2 - 16, { angle: inc });
      if (pr) {
        pr.dead = true;
        const sp = G.state.player, wd = this.weapon, n = tech('t3_hat') ? 2 : 1;
        if (wd.ammo) { for (let i = 0; i < n; i++) { if (wd.mag && (sp.mags[wd.id] || 0) < wd.mag) sp.mags[wd.id]++; else sp.ammo[wd.ammo] = (sp.ammo[wd.ammo] || 0) + 1; } }
        scene.floatText(this.x, this.y - 60, 'CAUGHT!', '#7ff6ff', 20, 1);
        hughSay(pick(['I believe you dropped this.', 'Returning to sender. No postage required.', 'Caught it! I\'ll file it under "rounds, complimentary".']), 7, 'catch');
        bus.emit('a3:catch', { owner: pr.owner, scene });
        const st = G.state.a3; st.catches = (st.catches || 0) + 1;
        return { hit: false, parried: true };
      }
      const o = info.owner;
      if (o && o !== this && !o.dead) { o.stagger?.(o.isBoss ? .8 : .6); o.riposteT = Math.max(o.riposteT || 0, o.isBoss ? 1.1 : 1.6); o.onParried?.(this, scene); }
      scene.floatText(this.x, this.y - 60, 'HAT TIP!', GOLD, 20, 1);
      addPressure(this, 20, 'parry'); bus.emit('a3:hatparry', { owner: o, scene });
      return { hit: false, parried: true };
    }
  }
  return prevBefore.call(this, info, scene);
};

// ---------------------------------------------------------------- visuals
R.systems.push({
  id: 'a3_guns',
  drawWorld(ctx, scene) {
    const p = scene.player; if (!p || !isA3() || p.dying) return;
    if (p.a3tipVis > 0) { // the polite tip of the hat
      const k = 1 - p.a3tipVis / .32, a = p.aim - 1 + k * 2;
      ctx.save(); ctx.translate(p.x + Math.cos(a) * 24, p.y + Math.sin(a) * 24 - 30); ctx.rotate(a + Math.PI / 2);
      if (p.a3tip > 0) { ctx.globalAlpha = .5; ctx.strokeStyle = '#7ff6ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      topHat(ctx, .8); ctx.restore();
    }
  },
});
onA3('weapon:gained', ({ id }) => {
  if (!isA3()) return;
  if (id === 'revolver') setTimeout(() => tutorial('hattip', 'HAT TIP: every press of aim (RMB) starts with a tiny parry. Time it on an enemy bullet to CATCH it (+1 round).', 6200), 6500);
  if (id === 'shotgun') tutorial('barrels', 'The Persuader: K/heavy fires BOTH BARRELS and hops you backwards. With 40+ PSI it fires a piercing Steam Slug.', 6000);
});
