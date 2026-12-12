// MAKE DO, part 2: Hugh's side. Wraps the shared Player (gated to the Muck Ages / bogmire):
// grab junk (F or Roll-Grab), durability, the Snap, Yeet (X), disarm on parry, shallow muck, Mud Coat,
// Glazed, Burning, plus the HUD for all of it.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Player } from '../../combat/player.js';
import { lerp, angleTo, clamp } from '../../core/math.js';
import { input } from '../../core/input.js';
import { INK, GOLD, PAPER, RED, TAU, MUD, ell, circ, rrect, txt, rand, isMuck, hughBark, A0 } from './util.js';
import { JUNK, wid, junkOf, ThrownJunk, dropJunk, snapEffect, drawJunk, JunkProp } from './junk.js';
import { inMuck, igniteNear } from './muck.js';

R.a0 = R.a0 || {};
const P = Player.prototype;
const on = p => isMuck(G.scene) && !!p && !p.dying;

export const BARK = {
  snap: ['It was a good stool.', 'That\'s showbiz.', 'Warranty void.', 'Recycling!', 'It had a good run.', 'Structural feedback received.'],
  yeet: ['Catch!', 'Incoming!', 'Return to sender!', 'Express delivery!'],
  disarm: ['I\'ll just hold onto this for you.', 'Borrowing! Not stealing. Borrowing.', 'You dropped this. It\'s mine now. Sorry.'],
  mud: ['This is fine. This is a spa.', 'Exfoliating.', 'Mud: the original fire retardant.', 'Applying a protective finish.'],
  glazed: ['I have been fired. Professionally, this is new.', 'I am now dishwasher safe.'],
  burn: ['I appear to be on fire. Logging that.', 'Hot. Hot! Rolling now.', 'Thermal event! Stop, drop, and apologise!'],
  low: ['Battery at 4%.', 'Please plug me into... a tree? Is that how this works?', 'Low power mode. Politely.'],
  big: ['Ow. Noted.', 'I\'ll be filing feedback.', 'That was not in the brochure.'],
};

// ------------------------------------------------------------------ holding junk
const oCur = P.currentId;
P.currentId = function () { const j = this.a0junk; if (j && R.weapons[wid(j.id)]) return wid(j.id); return oCur.call(this); };

export function grabJunk(p, prop) {
  const scene = G.scene; if (!p || !prop || prop.dead || !scene) return;
  if (p.a0junk) { const dj = dropJunk(scene, p.x + rand(-6, 6), p.y + 10, p.a0junk.id, p.a0junk.dur); if (dj && p.a0junk.gyro) dj.a0gyro = true; }
  const gyro = G.state?.tech?.muck_gyro && !prop.a0gyro ? 1 : 0;
  p.a0junk = { id: prop.junkId, dur: prop.dur + gyro, max: prop.max + gyro, gyro: prop.a0gyro || !!gyro };
  prop.dead = true; p.syncWeapon(); p.swapT = .1;
  G.sfx('pickup'); scene.floatText(p.x, p.y - 56, JUNK[prop.junkId].name, PAPER, 14, 1);
  hughBark('pick_' + prop.junkId, [JUNK[prop.junkId].bark], { cd: 3 });
  bus.emit('a0:grab', { id: prop.junkId });
  tip('junk', 'MAKE DO: junk breaks, but its last hit SNAPS for double damage. X: Yeet it. Roll through junk to grab it.');
}
R.a0.grabJunk = grabJunk;
function loseJunk(p) { p.a0junk = null; p.syncWeapon(); }

function yeet(p) {
  const scene = G.scene, j = p.a0junk; if (!j || !scene) return;
  const a = p.lockTarget && !p.lockTarget.dead ? angleTo(p.x, p.y, p.lockTarget.x, p.lockTarget.y) : p.aim;
  scene.add(new ThrownJunk(p, j.id, j.dur, a));
  loseJunk(p); p.face = a; p.enter('throw'); G.sfx('swing_heavy');
  hughBark('yeet', BARK.yeet, { cd: 4 });
}
const oCycle = P.cycleSlot;
P.cycleSlot = function () { if (this.a0junk && on(this)) return yeet(this); return oCycle.call(this); };
const oSel = P.selectSlot;
P.selectSlot = function (i) {
  if (this.a0junk && on(this)) { const sc = G.scene; dropJunk(sc, this.x, this.y + 12, this.a0junk.id, this.a0junk.dur); loseJunk(this); sc?.floatText(this.x, this.y - 50, 'Dropped politely.', PAPER, 12); }
  return oSel.call(this, i);
};

// ------------------------------------------------------------------ durability + Snap
function guardBreak(scene, e) {
  if (e.shieldDown != null || e.guard != null || e.kind === 'muck_knight' || e.kind === 'goblin_bigboss') {
    e.shieldDown = Math.max(e.shieldDown || 0, 3.5); e.guard = e.guard != null ? e.guard : 0;
    scene.floatText(e.x, e.y - (e.headH || 50) - 14, 'GUARD BREAK!', GOLD, 18, 1.1);
    R.a0.onGuardBreak?.(e, scene);
  }
}
function doSnap(p, scene, A, target, spec) {
  const j = p.a0junk; if (!j) return; const id = j.id;
  loseJunk(p); A0().junkSnaps++;
  G.hitstop(.12); scene.shake(9, .22); G.sfx('hit_heavy'); G.sfx('stagger', { pitch: 1.4 });
  const x = target ? (p.x + target.x) / 2 : p.x + Math.cos(A.dir) * 30, y = target ? (p.y + target.y) / 2 : p.y + Math.sin(A.dir) * 30;
  for (let i = 0; i < 16; i++) { const a = rand(TAU), s = rand(80, 260); scene.particles.push({ x, y, z: 20, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: rand(80, 220), life: .8, max: .8, size: rand(3, 6), color: i % 3 ? '#c89a5a' : PAPER, grav: 0 }); }
  G.fx('shockwave', scene, x, y, { r: 50, color: GOLD });
  scene.floatText(x, y - 50, 'SNAP!', GOLD, 28, 1.1);
  snapEffect(id, scene, p, target, A.dir, spec);
  bus.emit('a0:snap', { id, scene, target, x, y });
  hughBark('snap', BARK.snap, { cd: 5 });
}
const oHits = P.attackHits;
P.attackHits = function (scene, A, prog) {
  if (!A?.def?.junk || !on(this) || (!this.a0junk && !A.a0snapping)) return oHits.call(this, scene, A, prog);
  const j = this.a0junk, cost = A.kind === 'heavy' ? 2 : 1;
  if (A.a0snapping == null && j) A.a0snapping = j.dur <= cost;
  const snapping = A.a0snapping;
  const own = Object.prototype.hasOwnProperty.call(scene, 'hit'), base = scene.hit;
  let first = null;
  scene.hit = spec => {
    if (snapping) { spec.dmg *= 2; spec.poise = (spec.poise || 0) * 3; spec.snap = true; spec.junkId = A.def.junkId; spec.unblockable = true; spec.knock = (spec.knock || 0) * 1.5; }
    else spec.junkId = A.def.junkId;
    const res = base.call(scene, spec);
    for (const h of res) {
      if (!h.res || (h.res.hit === false && !h.res.blocked)) continue;
      if (!first) first = h.target;
      if (snapping && !h.target.isBoss && !h.target.dead) { guardBreak(scene, h.target); h.target.stagger?.(1.0); }
    }
    return res;
  };
  try { oHits.call(this, scene, A, prog); } finally { if (own) scene.hit = base; else delete scene.hit; }
  if (first && !A.a0paid && this.a0junk) {
    A.a0paid = true; this.a0junk.dur -= cost;
    if (this.a0junk.dur <= 0) doSnap(this, scene, A, first, { owner: this, team: 'player', dmg: A.def.dmg * 2, poise: A.def.poise * 3, kind: A.def.kind });
    else if (this.a0junk.dur === 1) { G.sfx('ui_click', { pitch: 1.6 }); scene.floatText(this.x, this.y - 58, 'Snap ready!', GOLD, 13, .9); }
  }
};
const oRip = P.updateRiposte;
P.updateRiposte = function (dt, scene) {
  const A = this.atk, had = A?.hit; oRip.call(this, dt, scene);
  if (A && !had && A.hit && A.def?.junk && this.a0junk && on(this)) { this.a0junk.dur -= 1; if (this.a0junk.dur <= 0) doSnap(this, scene, { dir: this.face }, A.target, { owner: this, dmg: A.def.dmg * 2, kind: A.def.kind }); }
};

// ------------------------------------------------------------------ roll: muck, Mud Coat, Roll-Grab
const oStartRoll = P.startRoll;
P.startRoll = function (mv, moving) {
  oStartRoll.call(this, mv, moving);
  if (!on(this)) return;
  const sc = G.scene, m = inMuck(sc, this.x, this.y);
  this.a0roll = { pts: [{ x: this.x, y: this.y }], muck: !!m };
  if (m && this.roll) this.roll.peak *= .75;
  if (this.a0burn > 0) { this.a0burnRolls = (this.a0burnRolls || 0) + 1; if (this.a0burnRolls >= 2) { this.a0burn = 0; sc.floatText(this.x, this.y - 50, 'Extinguished!', PAPER, 13); } }
};
const oRoll = P.updateRoll;
P.updateRoll = function (dt, scene, mv, ctl) {
  oRoll.call(this, dt, scene, mv, ctl);
  const R0 = this.a0roll; if (!R0 || !on(this)) return;
  if (this.state === 'roll') { R0.pts.push({ x: this.x, y: this.y }); return; }
  // roll finished
  this.a0roll = null;
  if (R0.muck || inMuck(scene, this.x, this.y)) coat(this, scene);
  if (!this.a0junk) {
    let best = null, bd = 1e9;
    for (const e of scene.entities) { if (!(e instanceof JunkProp) || e.dead) continue; for (let i = 0; i < R0.pts.length; i += 2) { const q = R0.pts[i], d = (e.x - q.x) ** 2 + (e.y - q.y) ** 2; if (d < 30 * 30 && d < bd) { bd = d; best = e; } } }
    if (best) { grabJunk(this, best); scene.floatText(this.x, this.y - 74, 'ROLL-GRAB!', '#7ff6ff', 15, .9); }
  }
};
function coat(p, scene) {
  if (!(p.a0mud > 0)) hughBark('mud', BARK.mud, { cd: 8 });
  const art = !!G.state?.tech?.muck_mudcoat; p.a0mud = art ? 18 : 12; p.a0mudHits = art ? 4 : 3; p.a0burn = 0; p.a0glaze = 0;
  for (let i = 0; i < 8; i++) scene.particles.push({ x: p.x + rand(-10, 10), y: p.y, z: 6, vx: rand(-80, 80), vy: rand(-40, 20), vz: rand(60, 160), life: .6, max: .6, size: 5, color: MUD, grav: 0 });
  tip('mud', 'MUD COAT: rolling in muck coats Hugh. Fire does 65% less and cannot set him alight.');
}

// ------------------------------------------------------------------ movement
const oSpeed = P.moveSpeed;
P.moveSpeed = function () { let s = oSpeed.call(this); if (!on(this)) return s; if (this.a0inMuck) s *= .8; if (this.a0glaze > 0) s *= .9; if (this.a0carry) s *= this.a0carry; return s; };
const oCanRoll = P.canRoll;
P.canRoll = function () { if (this.a0carry && on(this) && !G.state?.tech?.muck_wheelbarrow) return false; return oCanRoll.call(this); };

// ------------------------------------------------------------------ getting hit: fire armour, burning, junk blocks, disarm
const oBefore = P.onBeforeHit;
P.onBeforeHit = function (info, scene) {
  if (!on(this)) return oBefore.call(this, info, scene);
  const fire = info.kind === 'fire';
  if (fire && this.a0mud > 0) { info.dmg = (info.dmg || 0) * .35; this.a0mud = 0; this.a0glaze = 8; hughBark('glazed', BARK.glazed, { cd: 10 }); scene.floatText(this.x, this.y - 60, 'GLAZED', '#e8a070', 16); }
  else if (fire && this.a0glaze > 0) info.dmg = (info.dmg || 0) * .6;
  else if (this.a0glaze > 0) info.dmg = (info.dmg || 0) * .85;
  const bf = this.blockFlash;
  const r = oBefore.call(this, info, scene);
  // blocking with junk wears it
  if (this.a0junk && !r?.parried && (r?.blocked || this.blockFlash > bf)) {
    this.a0junk.dur -= 1;
    if (this.a0junk.dur <= 0) { const id = this.a0junk.id; loseJunk(this); G.sfx('hit_heavy'); scene.floatText(this.x, this.y - 56, JUNK[id].shield ? 'Shield splits!' : 'It broke!', PAPER, 15); G.fx('dust', scene, this.x, this.y - 10, { n: 10 }); }
  }
  // Polite Decline: parrying an armed humanoid disarms it
  if (r?.parried && !info.projectile && info.owner && !info.owner.dead) { try { R.a0.tryDisarm?.(info.owner, this, scene); } catch (e) { console.error(e); } }
  if (!r) {
    if (fire && !(this.a0mud > 0) && !(this.a0glaze > 0) && !info.hazardNoBurn) { if (!(this.a0burn > 0)) hughBark('burn', BARK.burn, { cd: 8 }); this.a0burn = 3; this.a0burnRolls = 0; }
    if (!fire && this.a0mud > 0) { this.a0mudHits = (this.a0mudHits || 3) - 1; if (this.a0mudHits <= 0) { this.a0mud = 0; scene.floatText(this.x, this.y - 50, 'Mud flaked off', '#c8a070', 12); } }
    if ((info.dmg || 0) > this.maxHp * .2) hughBark('big', BARK.big, { cd: 10 });
  }
  return r;
};

// ------------------------------------------------------------------ per-frame upkeep
const oUpd = P.update;
P.update = function (dt, scene) {
  oUpd.call(this, dt, scene);
  if (!on(this) || !scene?.map) { this.a0inMuck = null; return; }
  this.a0inMuck = inMuck(scene, this.x, this.y);
  if (this.a0mud > 0) { this.a0mud -= dt; if (this.a0mud <= 0) scene.floatText(this.x, this.y - 50, 'Mud dried off', '#c8a070', 12); }
  if (this.a0glaze > 0) { this.a0glaze -= dt; if (this.a0glaze <= 0) { for (let i = 0; i < 10; i++) scene.particles.push({ x: this.x, y: this.y - 20, z: 10, vx: rand(-120, 120), vy: rand(-80, 40), vz: rand(60, 200), life: .7, max: .7, size: 4, color: '#c8703a' }); G.sfx('block', { pitch: 1.5 }); } }
  if (this.a0burn > 0) {
    if (this.a0inMuck) { this.a0burn = 0; coat(this, scene); }
    else {
      this.a0burn -= dt; this.hp -= (G.state?.tech?.muck_soap ? 2.5 : 5) * dt; this.hurtFlash = Math.max(this.hurtFlash || 0, .08);
      if (Math.random() < dt * 18) scene.particles.push({ x: this.x + rand(-9, 9), y: this.y, z: rand(10, 36), vx: rand(-10, 10), vy: -10, life: .45, max: .45, size: 5, color: Math.random() < .5 ? '#ff8a2a' : '#ffec5c', grav: -200, top: true });
      if (this.hp <= 0) { this.hp = 0; this.die(scene, { kind: 'fire', angle: this.face + Math.PI }); }
    }
  }
  if (this.exhausted && !this.a0wasEx) hughBark('low', BARK.low, { cd: 20 });
  this.a0wasEx = this.exhausted;
};

// ------------------------------------------------------------------ art overlays
const baseHugh = R.art.hugh;
if (baseHugh) R.art.hugh = (ctx, e, t, scene) => {
  baseHugh(ctx, e, t, scene);
  if (!e.a0junk && !(e.a0mud > 0) && !(e.a0glaze > 0) && !(e.a0burn > 0)) return;
  if (e.dying) return;
  ctx.save(); const sc = e.scale || 1; ctx.scale(sc, sc);
  const sx = Math.cos(e.face) < -0.05 ? -1 : 1;
  if (e.a0mud > 0 || e.a0glaze > 0) {
    const g = e.a0glaze > 0, col = g ? '#c8703a' : MUD;
    ctx.globalAlpha = g ? .8 : .85;
    for (const [x, y, r] of [[-6, -12, 7], [5, -16, 6], [-2, -24, 5], [7, -6, 5], [-8, -30, 4], [3, -36, 5], [0, -4, 6]]) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x * sx, y, r, r * .8, 0, 0, TAU); ctx.fill(); }
    if (g) { ctx.fillStyle = 'rgba(255,240,220,.6)'; ctx.fillRect(-6 * sx, -30, 3, 10); }
    else if (Math.sin(t * 3) > .6) { ctx.fillStyle = MUD; ctx.fillRect(4 * sx, -6 + (t * 20 % 8), 2, 4); }
    ctx.globalAlpha = 1;
    if (!g) txt(ctx, '-_-', 0, -48, 10, '#7ff6ff');
  }
  if (e.a0burn > 0) for (let i = 0; i < 3; i++) { const fl = Math.sin(t * 18 + i * 2) * 3; ell(ctx, (-7 + i * 7) * sx, -26 - fl, 4, 9 + fl, '#ff8a2a', 2); }
  if (e.a0junk && e.state !== 'heal' && e.state !== 'healEmpty' && e.state !== 'throw') {
    let wa = e.face + .7 * sx;
    if (e.state === 'attack' && e.atk?.sw) { const A = e.atk, sw = A.sw; if (sw.shape === 'arc') { const f0 = sw.from * A.sgn, f1 = sw.to * A.sgn; wa = A.t < sw.wind ? A.dir + f0 * 1.25 : A.dir + lerp(f0, f1, clamp((A.t - sw.wind) / sw.act, 0, 1)); } else wa = A.dir; }
    else if (e.state === 'charge') wa = e.face - 1.6 * sx;
    else if (e.blocking) wa = e.face - .2 * sx;
    else if (e.state === 'roll') wa = e.face;
    const hx = 5 * sx + Math.cos(wa) * 13, hy = -18 + Math.sin(wa) * 10;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa); if (Math.cos(wa) < 0) ctx.scale(1, -1);
    if (e.a0junk.dur === 1 && e.a0junk.max > 1) { ctx.shadowColor = GOLD; ctx.shadowBlur = 12 + Math.sin(t * 10) * 6; }
    drawJunk(ctx, e.a0junk.id, t); ctx.restore();
  }
  ctx.restore();
};

// ------------------------------------------------------------------ HUD + tips
const tips = {};
export function tip(id, text, force) { const a = A0(); if (!force && (a.tips?.[id] || tips[id])) return; tips[id] = 1; if (a.tips) a.tips[id] = 1; G.toast?.(text, 5200); }
R.a0.tip = tip;
R.systems.push({
  id: 'a0_makedo_hud',
  drawScreen(ctx, scene) {
    const p = scene.player; if (!p || !isMuck(scene) || scene.hideHud || R.hud?.hidden) return;
    const w = G.w, h = G.h, s = clamp(Math.min(w / 1280, h / 760) * 1.05, .62, 1.3);
    ctx.save(); ctx.scale(s, s); const W = w / s, H = h / s;
    if (p.a0junk) {
      const j = p.a0junk, d = JUNK[j.id], x = W - 330, y = H - 200, last = j.dur === 1 && j.max > 1;
      ctx.globalAlpha = .94; rrect(ctx, x, y, 310, 52, 14, '#2a2140', 3); ctx.globalAlpha = 1;
      ctx.save(); ctx.translate(x + 12, y + 28); ctx.scale(.8, .8); if (last) { ctx.shadowColor = GOLD; ctx.shadowBlur = 12; } drawJunk(ctx, j.id, scene.time); ctx.restore();
      ctx.font = "900 15px Nunito, sans-serif"; ctx.textAlign = 'left'; ctx.fillStyle = last ? GOLD : PAPER; ctx.fillText(d.name, x + 74, y + 21);
      const n = j.max; for (let i = 0; i < n; i++) { const on2 = i < j.dur; rrect(ctx, x + 74 + i * (150 / n), y + 30, 150 / n - 3, 10, 3, on2 ? (last ? GOLD : '#7ff6ff') : '#3e2f5c', 2); }
      ctx.font = "900 12px Nunito, sans-serif"; ctx.fillStyle = '#c8c0d8'; ctx.fillText(last ? 'SNAP READY' : 'X: Yeet', x + 236, y + 39);
    }
    let cy = 150; const chip = (label, col, k) => { rrect(ctx, 14, cy, 128, 22, 10, '#2a2140', 2.5); rrect(ctx, 16, cy + 2, 124 * clamp(k, 0, 1), 18, 9, col, 0); ctx.font = "900 12px Nunito, sans-serif"; ctx.textAlign = 'left'; ctx.fillStyle = PAPER; ctx.fillText(label, 22, cy + 15); cy += 26; };
    if (p.a0mud > 0) chip(`MUD COAT (${p.a0mudHits || 0})`, '#7a5a3a', p.a0mud / 12);
    if (p.a0glaze > 0) chip('GLAZED', '#c8703a', p.a0glaze / 8);
    if (p.a0burn > 0) chip('BURNING! Roll x2', '#e0364c', p.a0burn / 3);
    if (p.a0inMuck && !(p.a0mud > 0)) chip('In muck: roll to coat', '#5a4a2a', 1);
    ctx.restore();
  },
});
void RED; void circ; void igniteNear; void junkOf; void INK;

// The base HUD's weapon card can't draw junk (unknown id = generic sword). Paint our junk over it, after the HUD.
if (R.hud?.draw) {
  const oDraw = R.hud.draw;
  R.hud.draw = function (ctx, scene, w, h) {
    const r = oDraw.apply(this, arguments);
    try {
      const p = scene?.player; if (!p?.a0junk || !isMuck(scene) || scene.hideHud || R.hud.hidden || input.usingTouch) return r;
      const s = clamp(Math.min(w / 1280, h / 760) * 1.05, .62, 1.3), W = w / s, H = h / s, x = W - 240, y = H - 132, size = 64;
      ctx.save(); ctx.scale(s, s);
      rrect(ctx, x + 3, y + 3, size - 6, size - 6, 12, '#3a2f55', 0);
      ctx.translate(x + size / 2 - 4, y + size / 2 + 8); ctx.rotate(-.5); ctx.scale(.8, .8); ctx.translate(-16, 0); drawJunk(ctx, p.a0junk.id, G.time);
      ctx.restore();
    } catch (e) { /* never break the HUD */ }
    return r;
  };
}
