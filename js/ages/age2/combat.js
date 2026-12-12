// Age 2 signature combat: MEASURE (tip hits / jammed hits), THE BIND (perfect parry with three answers: riposte,
// shove, point-blank pistol), THE ONE GOOD SHOT (off-hand flintlock with a four-step Powder/Ball/Ram/Prime reload
// and smoke clouds that blind enemies), the VOLTE (short sidestep dodge with a perfect-volte counter),
// FEINTS (cancel a lunge to wrong-foot readers) and PANACHE (style meter -> crowd tips -> the Flourish).
// Everything is gated to G.state.age === 2 and calls through to the original player/actor methods.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Actor } from '../../core/actor.js';
import { clamp, dist, angleTo, angleDiff, rand, TAU, lerp } from '../../core/math.js';
import { Player } from '../../combat/player.js';
import { Shot } from '../../combat/shots.js';
import { isA2, A2, addSmoke, gainPanache, losePanache, PAN, pick, GOLD, INK, PAPER, TEAL, hudScale, label, rr, circ } from './core.js';

// ------------------------------------------------------------------ the age-2 rapier moveset (design §3.1)
const SW = o => ({ shape: 'thrust', from: 0, to: 0, wind: .1, act: .08, rec: .2, reach: 1, dmg: 1, poise: 1, knock: 140, lunge: 100, stam: 1, w: 10, ...o });
export const A2_RAPIER = {
  ...R.weapons.rapier, id: 'rapier', a2: true, desc: 'A sword for people who think regular swords are a little vulgar. Pointy end goes in the other person. Ideally only the end.',
  dmg: 14, reach: 72, stam: 10, poise: 7, speed: 1, guard: .55, guardCost: 1.2, parryWin: .15, riposteMult: 2.5, weight: 1, kind: 'pierce',
  combo: [
    SW({ wind: .13, act: .06, rec: .19, lunge: 90, knock: 110, poise: .9 }),                                                            // Thrust
    SW({ shape: 'arc', from: -.87, to: .87, wind: .12, act: .09, rec: .21, reach: .89, dmg: .86, poise: .7, lunge: 80, noTip: true }),  // Cut
    SW({ wind: .15, act: .2, rec: .33, multi: 2, dmg: .86, poise: 1, lunge: 120, stam: 1.4, knock: 180 }),                             // Double thrust
  ],
  heavy: SW({ wind: .26, act: .1, rec: .48, reach: 1.25, w: 12, dmg: 2.1, poise: 3.5, knock: 260, lunge: 540, stam: 2.4, lungeTip: true }),
  run: SW({ wind: .11, act: .08, rec: .34, reach: 1.1, dmg: 1.45, poise: 2, lunge: 420, stam: 1.4 }),
  roll: SW({ wind: .08, act: .06, rec: .22, dmg: 1, poise: 1.7, lunge: 220, stam: .6, volteCounter: true }),
};
const MEASURE = { tipFrac: .22, tipDmg: 1.5, tipPoise: 2, jamGap: 8, jamDmg: .6 };
const RELOAD = { base: .45, perfect: .30, sloppy: .65, notch: [.255, .345] };
const STEPS = { flintlock: ['Powder', 'Ball', 'Ram', 'Prime'], blunderbuss: ['Powder', 'Shot', 'Wad', 'Ram', 'Prime'] };
const PISTOL = { dmg: 80, poise: 60, knock: 260, range: 420, speed: 1100, draw: .12, lock: .11, hip: .157, steady: .026 };
const QUIPS = {
  tip: ['Measured twice, poked once.', 'Customer-facing edge only.'], bind: ["I'm going to have to decline that.", 'Let me stop you right there.'],
  feint: ['Gotcha. Apologies. Gotcha.'], reload: ['Powder, ball, ram, prime. I love a checklist.'], hurt: ['Ow. Logged.', ">_< That's going in the feedback form."],
  jam: ['Sorry, too close, this is awkward.', 'Personal space, please. For the sword.'],
};
let quipT = -99;
function quip(scene, p, list, color = '#9fffe8') { if (G.time - quipT < 6 || !scene) return; quipT = G.time; scene.floatText(p.x, p.y - 66, pick(list), color, 14, 1.8); }
const sp = () => G.state.player;
const ownsPistol = () => sp()?.weapons?.includes('flintlock');

// ------------------------------------------------------------------ extra input: off-hand (C, mouse buttons 4/5)
const extra = { off: false, offT: 0 };
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', e => { if (e.code === 'KeyC' && !e.repeat) { extra.off = true; extra.offT = performance.now(); } });
  window.addEventListener('mousedown', e => { if (e.button === 3 || e.button === 4) { extra.off = true; extra.offT = performance.now(); } });
}
function offhandPressed(p) {
  const r = extra.off && performance.now() - extra.offT < 250; if (r) extra.off = false;
  if (r) return true;
  // fallback chord: hold block + press heavy (when no bind is waiting for a shove answer)
  return input.down('block') && input.pressed('heavy') && !(p._bindT > 0);
}

// ------------------------------------------------------------------ hooks other age-2 modules can add to
export const preHitHooks = [];   // fn(target, info, scene) before Actor.takeHit (mutate info / return result to cancel)
export const postHitHooks = [];  // fn(target, info, scene, res)

// ================================================================== Actor.takeHit wrapper
const origTakeHit = Actor.prototype.takeHit;
Actor.prototype.takeHit = function (info, scene) {
  if (!isA2() || !info) return origTakeHit.call(this, info, scene);
  // perfect volte: a hit that arrives in the first 100 ms of Hugh's sidestep
  if (this instanceof Player && this.state === 'roll' && this.invuln > 0 && this.stateT < .13 && !this._pv && info.owner && info.owner.team !== 'player' && !info.hazard) {
    this._pv = true; this._volteCounterT = .5; G.slowmo(.4, .09); gainPanache(this, 10, scene, 'volte');
    scene?.floatText(this.x, this.y - 58, 'VOLTE!', '#9fffe8', 18, .9); G.fx('dodge', scene, this.x, this.y - 14, {});
  }
  for (const h of preHitHooks) { try { const r = h(this, info, scene); if (r) return r; } catch (e) { console.error('[a2 hit hook]', e); } }
  const o = info.owner; let tip = false;
  if (o instanceof Player && o._a2cur && this !== o) {
    const A = o._a2cur, sw = A.sw;
    if (A.def?.a2 && sw.shape === 'thrust' && !sw.noTip) {
      const reach = A.def.reach * sw.reach, d = dist(o.x, o.y, this.x, this.y), gap = d - (this.r || 14);
      tip = (sw.lungeTip && A.charge >= .9) || (sw.volteCounter && o._volteCounterT > 0) || gap >= reach * (1 - MEASURE.tipFrac) - 4;
      const jam = !tip && d - (this.r || 14) - o.r < MEASURE.jamGap;
      if (tip) { info.dmg *= MEASURE.tipDmg; info.poise = (info.poise ?? info.dmg) * MEASURE.tipPoise; info.a2tip = true; }
      else if (jam) { info.dmg *= MEASURE.jamDmg; info.poise = 0; info.a2jam = true; }
    }
  }
  if (info.projectile?.a2wellSeated) info.a2seated = true;
  const res = origTakeHit.call(this, info, scene);
  if (res?.hit && o instanceof Player && scene) {
    if (info.a2tip) {
      gainPanache(o, 8, scene, 'tip'); bus.emit('a2:tip', { scene, target: this }); G.sfx('parry', { pitch: 1.7, vol: .5 }); o._tipStreak = (o._tipStreak || 0) + 1;
      scene.floatText(this.x + 10, this.y - (this.headH || 50) - 14 - (this.z || 0), 'PUNTA!', GOLD, 15, .7);
      G.fx('sparks', scene, this.x, this.y - 22 - (this.z || 0), { n: 6, color: GOLD });
      if (o._tipStreak >= 3) { quip(scene, o, QUIPS.tip); o._tipStreak = 0; }
    } else if (info.a2jam) { o._tipStreak = 0; scene.floatText(this.x, this.y - (this.headH || 50) - 8, 'jammed', '#c8c0d8', 12, .6); if (rand() < .3) quip(scene, o, QUIPS.jam, '#c8c0d8'); }
    if (info.a2seated) gainPanache(o, 10, scene, 'seated');
    if (res.killed && info.riposte) gainPanache(o, 10, scene, 'riposteKill');
  }
  for (const h of postHitHooks) { try { h(this, info, scene, res); } catch (e) { console.error('[a2 post hook]', e); } }
  return res;
};

// ================================================================== Player wrappers
const P = Player.prototype;
const wrap = (name, fn) => { const orig = P[name]; P[name] = function (...a) { return fn.call(this, orig, ...a); }; };

// weapon: swap in the age-2 rapier moveset while in the Renaissance
wrap('syncWeapon', function (orig, init) {
  const r = orig.call(this, init);
  if (isA2() && this.weaponId === 'rapier' && this.weapon !== A2_RAPIER) this.weapon = A2_RAPIER;
  else if (!isA2() && this.weapon === A2_RAPIER) this.weapon = R.weapons.rapier;
  return r;
});
wrap('refreshStats', function (orig, init) {
  const r = orig.call(this, init);
  if (isA2() && (this.panache || 0) >= PAN.showOff) this.dmgMult *= 1.1;
  return r;
});
wrap('moveSpeed', function (orig) { let s = orig.call(this); if (isA2() && this._rl) s *= .55; return s; });

// melee: remember the current attack so takeHit can measure it
wrap('attackHits', function (orig, scene, A, prog) {
  if (!isA2()) return orig.call(this, scene, A, prog);
  this._a2cur = A; try { return orig.call(this, scene, A, prog); } finally { this._a2cur = null; }
});
// the Bind's second answer: SHOVE (heavy during the bind window)
wrap('tryMelee', function (orig, scene) {
  if (isA2() && this._bindT > 0 && this.peekQ('heavy', 'heavyL')) {
    const t = this._bindTarget;
    if (t && !t.dead && dist(this.x, this.y, t.x, t.y) < 120) { this.takeQ('heavy', 'heavyL'); startShove(this, scene, t); return true; }
  }
  return orig.call(this, scene);
});
// FEINT: press block during the lunge wind-up
wrap('updateCharge', function (orig, dt, scene, mv, ctl) {
  if (isA2() && ctl && this.weapon?.a2 && input.pressed('block')) { doFeint(this, scene); return; }
  return orig.call(this, dt, scene, mv, ctl);
});
// VOLTE: a short sidestep instead of a roll
wrap('startRoll', function (orig, mv, moving) {
  const st0 = this.stamina;
  orig.call(this, mv, moving);
  if (!isA2() || this.state !== 'roll' || !this.roll) return;
  const R0 = this.roll; this._pv = false;
  if (R0.back) { R0.dur = .18; R0.peak = 330; this.invuln = Math.max(0, .12); }
  else {
    R0.dur = .22; R0.peak = 360; this.invuln = .19;
    const L = this.lockTarget;
    if (L && !L.dead) { const a = angleTo(this.x, this.y, L.x, L.y); const side = Math.sign(Math.cos(a) * mv.y - Math.sin(a) * mv.x) || (rand() < .5 ? 1 : -1); R0.dir = a + side * Math.PI / 2 * .92; this.face = a; }
  }
  this.stamina = Math.min(this.maxStamina, st0 - 13 * (R0.back ? .8 : 1));
  this._volteCounterT = 0;
});
wrap('onBeforeHit', function (orig, info, scene) {
  if (!isA2() || this.dying) return orig.call(this, info, scene);
  const pr = info.projectile, melee = this.weapon?.type === 'melee' || this.weapon?.type === 'throw';
  // can't bind while reloading; musket balls only via Ball Cutter (30 Panache)
  let savedParry = null;
  if (this._rl || (pr && info.kind === 'bullet' && (this.panache || 0) < 30)) { savedParry = this.parryT; this.parryT = 0; }
  const res = orig.call(this, info, scene);
  if (savedParry != null && !res?.parried) this.parryT = savedParry;
  if (res?.parried) {
    if (pr) {
      if (info.kind === 'bullet') { this.panache = Math.max(0, (this.panache || 0) - 30); gainPanache(this, 25, scene, 'ballcutter'); scene.floatText(this.x, this.y - 74, 'BALL CUTTER!', GOLD, 18, 1.1); quip(scene, this, ['Physics, I\'m filing a bug report.']); }
      else gainPanache(this, 10, scene, 'deflect');
    } else {
      const o = info.owner;
      G.hitstop(.08); G.slowmo(.5, .17);
      if (o && !o.dead) { o.riposteT = Math.max(o.riposteT || 0, .9); this._bindT = .9; this._bindTarget = o; }
      gainPanache(this, 15, scene, 'bind'); bus.emit('a2:bind', { scene, target: o }); scene.floatText(this.x, this.y - 74, 'BIND!  LMB riposte · K shove · C pistol', GOLD, 13, 1.1);
      if (rand() < .4) quip(scene, this, QUIPS.bind);
    }
    return res;
  }
  // DEFLECT window (150-280 ms after pressing block): no damage, small stamina chip, attacker pushed off
  if (!res && this.state === 'free' && this.blocking && melee && this.blockT <= .28 && !info.unblockable && !info.unparryable && !info.hazard && info.kind !== 'explosion' && info.kind !== 'fire') {
    const sx = pr ? pr.x : info.owner?.x ?? this.x, sy = pr ? pr.y : info.owner?.y ?? this.y, inc = angleTo(this.x, this.y, sx, sy);
    if (Math.abs(angleDiff(this.face, inc)) < 1.75) {
      this.spend(8); G.sfx('block'); G.fx('sparks', scene, (this.x + sx) / 2, (this.y + sy) / 2 - 16, { angle: inc, n: 6 });
      const o = info.owner; if (o && !pr && o.vx != null) { o.vx += Math.cos(inc) * 150; o.vy += Math.sin(inc) * 150; }
      if (pr) pr.pierce = 0;
      scene.floatText(this.x, this.y - 58, 'deflect', '#cfe8ff', 13, .6);
      return { hit: false, blocked: true };
    }
  }
  return res;
});
wrap('onHurt', function (orig, info, scene, dmg, staggered) {
  const soft = this._soft; const r = orig.call(this, info, scene, dmg, staggered);
  if (isA2() && this.hp > 0 && dmg > 0 && !soft) { losePanache(this, PAN.onHit); this._tipStreak = 0; if (this._rl) this._rl.t = 0; if (dmg > this.maxHp * .22) quip(scene, this, QUIPS.hurt, '#ff9aa8'); }
  return r;
});

// ------------------------------------------------------------------ main update wrapper
wrap('update', function (orig, dt, scene) {
  if (!isA2()) {
    if (this.weapon === A2_RAPIER) this.weapon = R.weapons.rapier;
    if (this._rl || this.panache) { this._rl = null; this.panache = 0; }
    return orig.call(this, dt, scene);
  }
  const ctl = !this.frozen && input.enabled && !G.paused && !this.dying;
  const d = this.weapon, gunMain = d && (d.id === 'flintlock' || d.id === 'blunderbuss');
  // --- before the base update: reload taps (R) belong to the step reload in this age
  if (ctl && (gunMain || this._rl || (d?.type === 'melee' && ownsPistol() && !(sp().mags?.flintlock > 0))) && input.pressed('reload')) { input.consume('reload'); reloadTap(this, scene); }
  if (gunMain) { this.reloading = false; this._autoReload = 0; }
  const magBefore = sp().mags?.flintlock ?? 0, magBB = sp().mags?.blunderbuss ?? 0;
  // --- flourish trigger (light + heavy together at full Panache)
  if (ctl) {
    if (input.pressed('light')) this._lp = G.time; if (input.pressed('heavy')) this._hp = G.time;
    if ((this.panache || 0) >= 100 && Math.abs((this._lp ?? -9) - (this._hp ?? -9)) < .18 && G.time - Math.max(this._lp ?? -9, this._hp ?? -9) < .05 && this.state === 'free' && (d?.type === 'melee')) {
      const t = flourishTarget(this, scene); if (t) { this._lp = this._hp = -9; startFlourish(this, scene, t); }
    }
  }
  // --- off-hand flintlock
  if (ctl && !gunMain && d?.type === 'melee' && offhandPressed(this)) tryOffhand(this, scene);
  orig.call(this, dt, scene);
  if (this.dying) { this._rl = null; return; }
  // --- after: custom states, reload progress, timers
  if (gunMain) { this.reloading = false; this._autoReload = 0; }
  const s = sp();
  if (gunMain) {
    const m = s.mags?.[d.id] ?? 0;
    if (d.id === 'flintlock' && magBefore > m) afterMainShot(this, scene, d, 56);
    if (d.id === 'blunderbuss' && magBB > m) afterMainShot(this, scene, d, 90);
    if (m <= 0 && !this._rl && (s.ammo?.shot || 0) > 0 && !this.pending) startReload(this, d.id);
  }
  if (this._rl && !(gunMain && this._rl.w === d.id) && !(this._rl.w === 'flintlock' && ownsPistol() && d?.type === 'melee')) this._rl = null;
  tickReload(this, dt, scene);
  if (this._bindT > 0) { this._bindT -= dt; if (this._bindT <= 0) this._bindTarget = null; }
  if (this._volteCounterT > 0) this._volteCounterT -= dt;
  if (this.panacheFlash > 0) this.panacheFlash -= dt;
  this.panacheIdle = (this.panacheIdle || 0) + dt;
  if (this.panacheIdle > PAN.idleDelay && this.panache > 0 && !this.inDuel) this.panache = Math.max(0, this.panache - PAN.idleDecay * dt);
  switch (this.state) {
    case 'a2_shot': updateShot(this, dt, scene); break;
    case 'a2_shove': updateShove(this, dt, scene); break;
    case 'a2_flourish': updateFlourish(this, dt, scene); break;
  }
  if (this.state.startsWith('a2_')) this.busy = true;
});

// ------------------------------------------------------------------ the one good shot (off-hand)
function tryOffhand(p, scene) {
  if (!ownsPistol()) { if (!p._noPistolSaid) { p._noPistolSaid = true; scene.floatText(p.x, p.y - 60, 'No pistol yet. Pointing finger menacingly.', '#c8c0d8', 13, 1.4); } return; }
  if (p._wetT > 0) { if (!p._wetSaidT || G.time - p._wetSaidT > 1.5) { p._wetSaidT = G.time; G.sfx('empty'); scene.floatText(p.x, p.y - 56, `wet powder (${Math.ceil(p._wetT)}s)`, '#8ad8ff', 13, .9); } return; }
  const okState = p.state === 'free' || (p.state === 'attack' && p.atk && p.atk.t >= p.atk.sw.wind + p.atk.sw.act + p.atk.sw.rec * .5);
  if (!okState) return;
  const s = sp(), m = s.mags.flintlock || 0;
  const bt = p._bindT > 0 ? p._bindTarget : null;
  if (m <= 0) {
    if (!p._rl) { if ((s.ammo.shot || 0) > 0) startReload(p, 'flintlock'); else { G.sfx('empty'); scene.floatText(p.x, p.y - 56, 'out of powder & shot', '#c8c0d8', 13, .9); } }
    else { G.sfx('empty'); scene.floatText(p.x, p.y - 56, 'still reloading', '#c8c0d8', 12, .7); }
    return;
  }
  p.enter('a2_shot'); p.blocking = false; p.sprinting = false;
  p._shot = { t: 0, fire: bt && dist(p.x, p.y, bt.x, bt.y) < 130 ? .07 : PISTOL.draw + PISTOL.lock, pb: bt && dist(p.x, p.y, bt.x, bt.y) < 130 ? bt : null, fired: false, steady: !!p.lockTarget };
  if (p._shot.pb) { scene.floatText(p.x, p.y - 64, 'Pardon me.', '#fff4dc', 15, 1.2); p._bindT = 0; }
  else { G.sfx('reload', { pitch: 1.6, vol: .5 }); }
  p.panT = p._shot.fire + .05;
}
function updateShot(p, dt, scene) {
  const S = p._shot; if (!S) return p.enter('free');
  S.t += dt; p.vx *= Math.exp(-12 * dt); p.vy *= Math.exp(-12 * dt);
  const tg = S.pb || p.lockTarget;
  const a = tg && !tg.dead ? angleTo(p.x, p.y, tg.x, tg.y) : p.aim; p.face = a;
  if (!S.fired && S.t >= S.fire) {
    S.fired = true; const s = sp(); s.mags.flintlock = 0;
    const seated = !!p._wellSeated; p._wellSeated = false;
    const mult = (p.dmgMult || 1) * (seated ? 1.2 : 1);
    const mx = p.x + Math.cos(a) * 26, my = p.y + Math.sin(a) * 26;
    if (S.pb && !S.pb.dead) {
      const t = S.pb;
      const res = t.takeHit({ owner: p, team: 'player', dmg: PISTOL.dmg * 1.5 * mult, poise: 100, knock: 420, kind: 'bullet', angle: a, x: p.x, y: p.y }, scene);
      if (res) { bus.emit('hit', { scene, target: t, spec: { owner: p, kind: 'bullet', pointBlank: true }, res }); if (res.killed && t.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e: t, spec: { owner: p, kind: 'bullet', pointBlank: true } }); } }
      if (!t.dead && !t.isBoss && t.stagger) { t.stagger(1.1); t.riposteT = Math.max(t.riposteT || 0, 1.1); }
      G.hitstop(.12); scene.shake(10, .3); gainPanache(p, seated ? 20 : 10, scene, 'pointblank');
    } else {
      const spread = S.steady ? PISTOL.steady : PISTOL.hip;
      const ang = a + (rand() - .5) * spread;
      const shot = new Shot({ x: mx, y: my, angle: ang, speed: PISTOL.speed, owner: p, team: 'player', dmg: PISTOL.dmg * mult, poise: PISTOL.poise, knock: PISTOL.knock, kind: 'bullet', r: 5, range: PISTOL.range, life: PISTOL.range / PISTOL.speed + .1, sprite: 'cb_ball', color: seated ? '#7ff6ff' : '#ffe066' });
      shot.a2wellSeated = seated; shot.a2pistol = true; scene.add(shot);
    }
    G.sfx('gunshot_heavy'); G.fx('muzzle', scene, mx, my - 16, { angle: a }); addSmoke(scene, mx, my, 56, 4);
    p.vx -= Math.cos(a) * 110; p.vy -= Math.sin(a) * 110; scene.shake(5, .12); p.muzzleT = .08; p.recoilT = .14;
    bus.emit('a2:shot', { p, scene, seated });
  }
  if (S.t >= S.fire + .16) { p._shot = null; p.enter('free'); if ((sp().ammo.shot || 0) > 0) startReload(p, 'flintlock'); }
}
function afterMainShot(p, scene, d, r) {
  const a = p.aim, mx = p.x + Math.cos(a) * 30, my = p.y + Math.sin(a) * 30;
  addSmoke(scene, mx, my, r, d.id === 'blunderbuss' ? 5 : 4);
  if (d.id === 'blunderbuss') { p.vx -= Math.cos(a) * 200; p.vy -= Math.sin(a) * 200; }
  p._wellSeated = false; bus.emit('a2:shot', { p, scene });
}

// ------------------------------------------------------------------ Powder, Ball, Ram, Prime
function startReload(p, w) {
  const s = sp(); if ((s.ammo.shot || 0) <= 0 || (s.mags[w] || 0) >= 1) return false;
  p._rl = { w, steps: STEPS[w], i: 0, t: 0, tapped: false, perfects: 0 };
  return true;
}
function stepTimes(p) { const m = 1 / ((p.reloadMult || 1) * (G.state?.tech?.t2_cartridge ? 1.25 : 1)); return { base: RELOAD.base * m, perfect: RELOAD.perfect * m, sloppy: RELOAD.sloppy * m, n0: RELOAD.notch[0] * m, n1: RELOAD.notch[1] * m }; }
function reloadTap(p, scene) {
  const L = p._rl;
  if (!L) { const d = p.weapon; const w = (d.id === 'flintlock' || d.id === 'blunderbuss') ? d.id : ownsPistol() ? 'flintlock' : null; if (w && !startReload(p, w)) { const s = sp(); if ((s.ammo.shot || 0) <= 0) scene.floatText(p.x, p.y - 56, 'No powder & shot. Rest at an outlet.', '#c8c0d8', 12, 1); } return; }
  if (L.tapped) return;
  const T = stepTimes(p);
  if (L.t >= T.n0 && L.t <= T.n1) { completeStep(p, scene, true); }
  else { L.tapped = true; G.sfx('empty', { vol: .4 }); scene.floatText(p.x + 20, p.y - 50, 'fumble', '#c8c0d8', 11, .5); }
}
function completeStep(p, scene, perfect) {
  const L = p._rl; const step = L.steps[L.i];
  if (perfect) { L.perfects++; G.sfx('ui_click'); scene.floatText(p.x + 24, p.y - 52, step + '!', '#9fffe8', 12, .5); if (step === 'Ram') p._wellSeatedPending = true; }
  else G.sfx('reload', { vol: .35, pitch: 1.2 + L.i * .1 });
  L.i++; L.t = 0; L.tapped = false;
  if (L.i >= L.steps.length) {
    const s = sp();
    if ((s.ammo.shot || 0) > 0) { s.ammo.shot--; s.mags[L.w] = 1; }
    p._wellSeated = !!p._wellSeatedPending; p._wellSeatedPending = false;
    if (p._wellSeated) { scene.floatText(p.x, p.y - 62, 'WELL-SEATED', '#7ff6ff', 14, .9); if (p.weapon?.id === L.w) p.hotShots = 1; }
    if (L.perfects >= L.steps.length) quip(scene, p, QUIPS.reload);
    G.sfx('reload'); p._rl = null;
  }
}
function tickReload(p, dt, scene) {
  const L = p._rl; if (!L) return;
  const ok = p.state === 'free' || p.state === 'heal' || (p.state === 'a2_shot' && false);
  if (!ok) { L.t = 0; L.tapped = false; return; }
  L.t += dt;
  const T = stepTimes(p);
  if (!L.tapped && L.t >= T.base) completeStep(p, scene, false);
  else if (L.tapped && L.t >= T.sloppy) completeStep(p, scene, false);
}

// ------------------------------------------------------------------ the Bind: shove
function startShove(p, scene, t) {
  p.enter('a2_shove'); p._shove = { t: 0, target: t, done: false }; p._bindT = 0; p.face = angleTo(p.x, p.y, t.x, t.y); p.spend(6);
  G.sfx('swing_heavy', { pitch: 1.3 });
}
function updateShove(p, dt, scene) {
  const S = p._shove; if (!S) return p.enter('free');
  S.t += dt; p.vx *= Math.exp(-14 * dt); p.vy *= Math.exp(-14 * dt);
  if (!S.done && S.t >= .06) {
    S.done = true; const t = S.target;
    if (t && !t.dead) {
      const a = angleTo(p.x, p.y, t.x, t.y);
      const res = t.takeHit({ owner: p, team: 'player', dmg: 1, poise: 40, knock: 320, kind: 'blunt', angle: a, x: p.x, y: p.y }, scene);
      if (res) bus.emit('hit', { scene, target: t, spec: { owner: p, kind: 'blunt', shove: true }, res });
      t.guard = 0; if (t.shieldDown != null) t.shieldDown = 2.5;
      G.fx('shockwave', scene, t.x, t.y, { r: 30, color: '#fff4dc' }); scene.shake(5, .15); G.sfx('hit');
      scene.floatText(t.x, t.y - 60, 'SHOVE', '#fff4dc', 14, .6);
    }
  }
  if (S.t >= .34) { p._shove = null; p.enter('free'); }
}

// ------------------------------------------------------------------ feint
function doFeint(p, scene) {
  p.enter('free'); p.hyper = false; p.spend(8); p._chargeDing = false;
  G.sfx('swing', { pitch: .7, vol: .5 }); scene.floatText(p.x, p.y - 60, 'feint', '#9fd8ff', 13, .6);
  let fooled = 0;
  for (const e of scene.entities) {
    if (e.dead || e.team !== 'enemy' || e.hp == null || dist(p.x, p.y, e.x, e.y) > 170) continue;
    const reads = e.a2reads || e.def?.a2reads || e.tags?.has('a2_reader');
    const committing = e.atk && e.atk.phase === 'windup';
    if (!reads && !committing) continue;
    if (Math.abs(angleDiff(e.face ?? 0, angleTo(e.x, e.y, p.x, p.y))) > 1.4) continue;
    if (e.isBoss) { if (!e.a2feintable) continue; e.a2onFeint?.(p, scene); fooled++; continue; }
    e.cancelAttack?.(); const k = e.a2wrongFootMult || 1; e.stagger?.(.45 * k); e.riposteT = Math.max(e.riposteT || 0, .45 * k); e.a2readCount = 0;
    scene.floatText(e.x, e.y - (e.headH || 50) - 12, 'WRONG-FOOTED', '#9fd8ff', 14, .9); fooled++;
    e.bark?.('feinted', 1, true); e.a2onFeint?.(p, scene);
  }
  if (fooled) { bus.emit('a2:feint', { scene, n: fooled }); gainPanache(p, 12, scene, 'feint'); quip(scene, p, QUIPS.feint); }
}

// ------------------------------------------------------------------ the Flourish: "The Customer Satisfaction Sequence"
function flourishTarget(p, scene) {
  if (p.lockTarget && !p.lockTarget.dead && dist(p.x, p.y, p.lockTarget.x, p.lockTarget.y) < 300 && !(p.lockTarget.isBoss && (p.lockTarget.z || 0) > 30)) return p.lockTarget;
  let best = null, bd = 300;
  for (const e of scene.entities) { if (e.dead || e.team !== 'enemy' || e.hp == null || e.untargetable) continue; if (e.isBoss && (e.z || 0) > 30 && !e.a2freeFlourish) continue; const d = dist(p.x, p.y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
  return best;
}
function startFlourish(p, scene, t) {
  p.enter('a2_flourish'); p._fl = { t: 0, n: 0, target: t }; p.invuln = 1.25; p.panache = 0; p.blocking = false;
  G.slowmo(.5, 1); G.sfx('parry', { pitch: 1.4 }); const a2 = A2(); if (a2) a2.flourishes++;
  scene.floatText(p.x, p.y - 80, 'THE CUSTOMER SATISFACTION SEQUENCE', GOLD, 16, 1.6);
  bus.emit('a2:flourish', { p, scene, target: t });
}
const FL_LINES = ['Is there anything else', 'I can help you with?', 'Anything?', 'Anything else?'];
function updateFlourish(p, dt, scene) {
  const F = p._fl; if (!F) return p.enter('free');
  F.t += dt; const t = F.target;
  if (t && !t.dead) {
    const a = angleTo(p.x, p.y, t.x, t.y), want = (t.r || 14) + 56, d = dist(p.x, p.y, t.x, t.y);
    p.face = a; const k = Math.min(1, dt * 12); p.vx = (Math.cos(a) * (d - want)) * k / Math.max(dt, .001) * .5; p.vy = (Math.sin(a) * (d - want)) * k / Math.max(dt, .001) * .5;
    const sp0 = Math.hypot(p.vx, p.vy); if (sp0 > 700) { p.vx *= 700 / sp0; p.vy *= 700 / sp0; }
    while (F.n < 7 && F.t >= .12 + F.n * .125) {
      F.n++;
      const dmg = 33 * (p.dmgMult || 1) * (t.isBoss ? .6 : 1);
      const res = t.takeHit({ owner: p, team: 'player', dmg, poise: 14, knock: 40, kind: 'pierce', angle: a, x: p.x, y: p.y, a2flourish: true, crit: F.n === 7 }, scene);
      if (res) { bus.emit('hit', { scene, target: t, spec: { owner: p, kind: 'pierce', flourish: true }, res }); if (res.killed && t.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e: t, spec: { owner: p, flourish: true } }); } }
      G.sfx('parry', { pitch: 1.5 + F.n * .08, vol: .6 }); G.fx('slash', scene, t.x, t.y - 20, { angle: a + (F.n % 2 ? .4 : -.4), r: 28, color: GOLD }); G.fx('sparks', scene, t.x, t.y - 22, { n: 4, color: GOLD });
      if (F.n % 2 === 0) scene.floatText(p.x, p.y - 70 - F.n * 3, FL_LINES[(F.n / 2 - 1) | 0] || '', '#fff4dc', 13, .9);
      if (t.dead) break;
    }
  } else { p.vx *= .8; p.vy *= .8; }
  if (F.t >= 1.15) { p._fl = null; p.enter('free'); scene.floatText(p.x, p.y - 60, '*bows*', GOLD, 15, 1); G.sfx('victory', { vol: .3 }); }
}

// ------------------------------------------------------------------ bus: riposte kills, ethics pings
bus.on('enemy:killed', ({ scene, spec }) => { if (isA2() && spec?.riposte && spec.owner instanceof Player) gainPanache(spec.owner, 10, scene, 'riposteKill'); });
const ETHICS = ['Have you tried de-escalation?', 'This will reflect on your quarterly review.', "Please consider the smoke's impact on the environment.", 'Have you considered a strongly worded letter?'];
bus.on('hit', ({ scene, target, spec, res }) => {
  if (!isA2() || !res?.hit || spec?.owner?.team !== 'player' || spec.kind !== 'bullet') return;
  if (!target?.isEnemyAI || /sentry|toy/.test(target.kind || '')) return;
  const a2 = A2(); if (!a2 || a2.ethicsPings >= 3) return; a2.ethicsPings++;
  const p = scene.player; if (p) scene.floatText(p.x, p.y - 86, 'ETHICS: ping! ' + ETHICS[a2.ethicsPings - 1], '#ffb3c0', 13, 2.4);
});

// ------------------------------------------------------------------ HUD + measure guide + reload bar
R.systems.push({
  id: 'a2_combat',
  drawGround(ctx, scene) {
    if (!isA2()) return; const p = scene.player; if (!p || p.dying || !p.weapon?.a2 || G.settings?.a2measure === 'off') return;
    const L = p.lockTarget && !p.lockTarget.dead ? p.lockTarget : null;
    const a = L ? angleTo(p.x, p.y, L.x, L.y) : p.aim, reach = A2_RAPIER.reach;
    const r0 = reach * (1 - MEASURE.tipFrac) - 4 + 14, r1 = reach + 10 + 14;
    let inside = false; if (L) { const d = dist(p.x, p.y, L.x, L.y); inside = d >= r0 - 2 && d <= r1 + 4; }
    ctx.save(); ctx.translate(p.x, p.y);
    ctx.globalAlpha = inside ? .55 + .2 * Math.sin(scene.time * 12) : L ? .22 : .1;
    ctx.strokeStyle = GOLD; ctx.lineWidth = r1 - r0; ctx.beginPath(); ctx.ellipse(0, 0, (r0 + r1) / 2, (r0 + r1) / 2 * .78, 0, a - .32, a + .32); ctx.stroke();
    ctx.restore();
  },
  drawWorld(ctx, scene) {
    if (!isA2()) return; const p = scene.player; if (!p || p.dying) return;
    const L = p._rl;
    if (L) {
      const T = stepTimes(p), w = 66, x = p.x - w / 2, y = p.y + 10;
      ctx.save();
      rr(ctx, x - 2, y - 2, w + 4, 12, 5, 'rgba(27,20,38,.85)', 2);
      ctx.fillStyle = '#7ff6ff'; ctx.globalAlpha = .9; ctx.fillRect(x + w * T.n0 / T.sloppy, y + 1, w * (T.n1 - T.n0) / T.sloppy, 6); ctx.globalAlpha = 1;
      ctx.fillStyle = L.tapped ? '#8a7aa8' : GOLD; ctx.fillRect(x + w * Math.min(1, L.t / T.sloppy) - 1.5, y - 2, 3, 12);
      ctx.font = "800 10px Nunito, sans-serif"; ctx.textAlign = 'center'; ctx.fillStyle = PAPER; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      const txt = `${L.steps[L.i] || ''} ${L.i + 1}/${L.steps.length}  (R)`; ctx.strokeText(txt, p.x, y + 22); ctx.fillText(txt, p.x, y + 22);
      ctx.restore();
    }
    if (p._bindT > 0 && p._bindTarget && !p._bindTarget.dead) { const t = p._bindTarget; ctx.save(); ctx.globalAlpha = Math.min(1, p._bindT * 3); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(p.x, p.y - 20); ctx.lineTo(t.x, t.y - 20 - (t.z || 0)); ctx.stroke(); ctx.restore(); }
  },
  drawScreen(ctx, scene) {
    if (!isA2()) return; const p = scene.player; if (!p || p.dying || scene.kind !== 'world') return;
    const s = hudScale(); ctx.save(); ctx.scale(s, s);
    const fm = Math.min(10, p.maxFlasks ?? G.state.player.maxFlasks ?? 3), x = 92 + 10 + fm * 22 + 26, y = 73, w = 130, v = (p.panache || 0) / 100;
    rr(ctx, x, y, w, 12, 6, '#2a2140', 3);
    if (v > 0) { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#c8902a'); g.addColorStop(1, v >= 1 ? '#fff6b0' : GOLD); ctx.fillStyle = g; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * v), 8, 4); else ctx.rect(x + 2, y + 2, (w - 4) * v, 8); ctx.fill(); }
    ctx.fillStyle = 'rgba(27,20,38,.6)'; ctx.fillRect(x + w / 2 - 1, y + 2, 2, 8);
    label(ctx, v >= 1 ? 'PANACHE! L+K' : 'PANACHE', x + w + 40, y + 7, 12, v >= 1 ? '#fff6b0' : v >= .5 ? GOLD : '#cbbfe0');
    if (ownsPistol()) {
      const sp0 = sp(), loaded = (sp0.mags?.flintlock || 0) > 0;
      const px = x + w + 92; circ(ctx, px, y + 6, 10, loaded ? (p._wellSeated ? '#7ff6ff' : GOLD) : '#4a3a6a', 2.5);
      ctx.fillStyle = INK; ctx.fillRect(px - 5, y + 3, 10, 4); ctx.fillRect(px - 5, y + 3, 3, 8);
      label(ctx, `C ×${(sp0.ammo?.shot || 0) + (loaded ? 1 : 0)}`, px + 30, y + 7, 12, loaded ? PAPER : '#8a7aa8');
    }
    ctx.restore();
  },
});

R.a2 = Object.assign(R.a2 || {}, { A2_RAPIER, startReload, gainPanache });
