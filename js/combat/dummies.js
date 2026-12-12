// R.props.training_dummy: never dies, shows damage + DPS, resets. opts.swing = true makes it throw a slow,
// telegraphed punch every few seconds (parry practice). R.enemies.test_brute: TEST-ONLY enemy for combat tuning.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Actor } from '../core/actor.js';
import { Projectile } from '../core/projectile.js';
import { angleTo, dist, rand, TAU, clamp } from '../core/math.js';
import { fx, sfx } from './feel.js';

const INK = '#1b1426';
function fs(ctx, fill, lw = 2.6) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function stars(ctx, t, y) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; ctx.fillStyle = '#ffec5c'; ctx.save(); ctx.translate(Math.cos(a) * 12, y + Math.sin(a) * 4); ctx.rotate(t * 4); ctx.beginPath(); for (let k = 0; k < 10; k++) { const r = k & 1 ? 1.6 : 4; ctx.lineTo(Math.cos(k / 10 * TAU) * r, Math.sin(k / 10 * TAU) * r); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); } }

// ---------------- training dummy ----------------
class Dummy extends Actor {
  constructor(x, y, opts = {}) {
    super({ x, y, r: 14, team: 'enemy', maxHp: 99999, hp: 99999, maxPoise: 45, poiseRegen: 30, knockResist: 1, mass: Infinity, speed: 0, name: 'Training Dummy', kind: 'training_dummy', sprite: 'cb_dummy', bleed: 'dust' });
    this.tags.add('dummy'); this.tags.add('prop'); this.total = 0; this.first = 0; this.lastHit = -99; this.hits = 0; this.wob = 0; this.wobV = 0;
    this.swing = !!opts.swing; this.swingT = 2 + rand(); this.noLock = false; this.lastDmg = 0; this.hasLoot = false;
  }
  update(dt, scene) {
    this.tickActor(dt); this.vx = this.vy = 0;
    this.wobV += (-this.wob * 160 - this.wobV * 7) * dt; this.wob += this.wobV * dt;
    if (this.total && G.time - this.lastHit > 3.2) { this.total = 0; this.hits = 0; this.hp = this.maxHp; }
    if (this.hp < this.maxHp * .5) this.hp = this.maxHp;
    const p = scene.player;
    if (this.swing && p && !p.dying && this.staggerT <= 0) {
      this.swingT -= dt;
      if (this.swingT <= .7 && this.swingT + dt > .7) { this.telegraph = .7; this.telegraphColor = '#ffec5c'; this.face = angleTo(this.x, this.y, p.x, p.y); sfx('swing', { pitch: .7 }); }
      if (this.swingT <= 0) {
        this.swingT = 3 + rand(); this.punchT = .25;
        if (dist(this.x, this.y, p.x, p.y) < 70) scene.hit({ owner: this, team: 'enemy', shape: 'arc', x: this.x, y: this.y, r: 62, angle: this.face, arc: 1.6, dmg: 6, poise: 8, knock: 220, kind: 'blunt', hitSet: new Set() });
        sfx('swing');
      }
    } else if (this.staggerT > 0) this.swingT = Math.max(this.swingT, 1.5);
    if (this.punchT > 0) this.punchT -= dt;
  }
  onHurt(info, scene, dmg) {
    if (!this.total) this.first = G.time; this.total += dmg; this.hits++; this.lastHit = G.time; this.lastDmg = dmg;
    this.wobV += (Math.cos(info.angle || 0) >= 0 ? 1 : -1) * (4 + Math.min(10, dmg / 4));
    if (this.hp < this.maxHp * .5) this.hp = this.maxHp;
  }
  die() { this.hp = this.maxHp; } // refuses to die. Very motivational.
  get dps() { const t = Math.max(1, G.time - this.first); return this.total / t; }
}
R.props.training_dummy = (scene, x, y, opts) => new Dummy(x, y, opts);
R.art.cb_dummy = (ctx, e, t, scene) => {
  const W = e.flash > 0;
  ctx.save(); ctx.rotate(e.wob * .5);
  // post
  ctx.beginPath(); ctx.rect(-3, -30, 6, 30); fs(ctx, '#8a5a2a', 2.2);
  ctx.beginPath(); ctx.rect(-17, -28, 34, 5); fs(ctx, '#8a5a2a', 2.2); // arms
  if (e.swing) { const k = e.punchT > 0 ? 1 : e.telegraph > 0 ? -.4 : 0; ctx.save(); ctx.translate(Math.cos(e.face) * 6 * k, 0); circ(ctx, 18 * (Math.cos(e.face) >= 0 ? 1 : -1) + Math.cos(e.face) * 14 * k, -26 + Math.sin(e.face) * 8 * k, 6); fs(ctx, W ? '#fff' : '#e0364c', 2.2); ctx.restore(); }
  // sack body
  ctx.beginPath(); ctx.moveTo(-11, -33); ctx.quadraticCurveTo(-14, -16, -9, -8); ctx.lineTo(9, -8); ctx.quadraticCurveTo(14, -16, 11, -33); ctx.closePath(); fs(ctx, W ? '#fff' : '#d8b878');
  if (!W) { circ(ctx, 0, -20, 6.5); ctx.strokeStyle = '#e0364c'; ctx.lineWidth = 2.5; ctx.stroke(); circ(ctx, 0, -20, 2.2); ctx.fillStyle = '#e0364c'; ctx.fill(); ctx.strokeStyle = 'rgba(27,20,38,.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(-6, -10); ctx.moveTo(8, -29); ctx.lineTo(5, -27); ctx.stroke(); }
  // head
  circ(ctx, 0, -42, 10); fs(ctx, W ? '#fff' : '#e0c890');
  if (!W) { ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); for (const x of [-4, 4]) { ctx.moveTo(x - 2, -46); ctx.lineTo(x + 2, -42); ctx.moveTo(x + 2, -46); ctx.lineTo(x - 2, -42); } ctx.moveTo(-3, -37); ctx.quadraticCurveTo(0, -39.5, 3, -37); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(-10, -45); ctx.quadraticCurveTo(0, -56, 10, -45); ctx.closePath(); fs(ctx, '#c8703a', 2); // little bucket hat
  ctx.restore();
  if (e.staggerT > 0) stars(ctx, t, -58);
  if (e.telegraph > 0) { ctx.globalAlpha = .5 + Math.sin(t * 30) * .3; ctx.strokeStyle = e.telegraphColor; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 22, 12, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  // damage readout
  if (e.total && G.time - e.lastHit < 3.2) {
    ctx.font = '900 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3.5; ctx.strokeStyle = INK;
    const s1 = `${Math.round(e.total)} dmg · ${e.hits} hit${e.hits > 1 ? 's' : ''}`, s2 = `${e.dps.toFixed(1)} DPS`;
    ctx.strokeText(s1, 0, -68); ctx.fillStyle = '#fff4dc'; ctx.fillText(s1, 0, -68);
    ctx.strokeText(s2, 0, -82); ctx.fillStyle = '#ffc53d'; ctx.fillText(s2, 0, -82);
  }
};

// ---------------- TEST BRUTE (test-only) ----------------
class TestBrute extends Actor {
  constructor(x, y, opts = {}) {
    super({ x, y, r: 16, team: 'enemy', maxHp: 90, maxPoise: 40, speed: 88, mass: 2, knockResist: .3, name: 'TEST BRUTE', kind: 'test_brute', sprite: 'cb_test_brute', loot: { gold: [2, 5] }, ...opts });
    this.tags.add('test'); this.cd = 1; this.shootCD = 2.5; this.hs = null; this.passive = !!opts.passive;
  }
  update(dt, scene) {
    this.tickActor(dt);
    const p = scene.player; if (!p || this.passive) return;
    if (this.staggerT > 0) { this.setState('stunned'); return; }
    if (this.state === 'stunned') this.setState('chase');
    const d = dist(this.x, this.y, p.x, p.y), a = angleTo(this.x, this.y, p.x, p.y);
    this.cd -= dt; this.shootCD -= dt;
    switch (this.state) {
      case 'idle': case 'chase':
        if (p.dying) return;
        this.faceToward(p.x, p.y, 8, dt);
        if (d > 52) this.moveToward(p.x, p.y, this.speed, dt);
        if (d < 64 && this.cd <= 0) { this.setState('windup'); this.telegraph = .55; this.telegraphColor = '#ffec5c'; sfx('swing', { pitch: .6 }); }
        else if (d > 170 && d < 480 && this.shootCD <= 0 && this.canSee(p, scene)) { this.setState('aim'); this.telegraph = .6; this.telegraphColor = '#ff9a2e'; }
        break;
      case 'windup': this.faceToward(p.x, p.y, 3, dt); if (this.stateT >= .55) { this.setState('swing'); this.hs = new Set(); this.vx += Math.cos(this.face) * 160; this.vy += Math.sin(this.face) * 160; sfx('swing_heavy'); } break;
      case 'swing':
        if (this.stateT < .12) scene.hit({ owner: this, team: 'enemy', shape: 'arc', x: this.x, y: this.y, r: 60, angle: this.face, arc: 1.7, dmg: 14, poise: 22, knock: 280, kind: 'blunt', hitSet: this.hs });
        if (this.stateT > .6) { this.setState('chase'); this.cd = 1.2 + rand() * .6; }
        break;
      case 'aim': this.faceToward(p.x, p.y, 6, dt); if (this.stateT >= .6) {
        scene.add(new Projectile({ x: this.x + Math.cos(this.face) * 20, y: this.y + Math.sin(this.face) * 20, angle: this.face, speed: 240, owner: this, team: 'enemy', dmg: 12, poise: 15, knock: 180, kind: 'fire', r: 9, life: 3, deflectable: true, sprite: 'cb_test_orb' }));
        sfx('fire'); this.setState('chase'); this.shootCD = 3 + rand() * 2; } break;
    }
  }
}
R.enemies.test_brute = (scene, x, y, opts) => new TestBrute(x, y, opts);
R.art.cb_test_orb = (ctx, e, t) => { ctx.save(); ctx.translate(0, -16); ctx.globalAlpha = .4; ctx.fillStyle = e.team === 'player' ? '#7ff6ff' : '#ff9a2e'; circ(ctx, 0, 0, 13 + Math.sin(t * 30) * 2); ctx.fill(); ctx.globalAlpha = 1; circ(ctx, 0, 0, 8); fs(ctx, e.team === 'player' ? '#7ff6ff' : '#ff9a2e', 2); ctx.fillStyle = '#fff'; circ(ctx, -2, -2, 3); ctx.fill(); ctx.restore(); };
R.art.cb_test_brute = (ctx, e, t) => {
  const W = e.flash > 0, sx = Math.cos(e.face) < 0 ? -1 : 1, bob = Math.sin(t * 5) * 1.2;
  const lunge = e.state === 'swing' ? 4 : e.state === 'windup' ? -3 : 0;
  ctx.save(); ctx.scale(sx, 1); ctx.translate(lunge, 0);
  for (const x of [-7, 7]) { ctx.beginPath(); ctx.rect(x - 4, -12, 8, 12); fs(ctx, W ? '#fff' : '#5a6470', 2.2); }
  ctx.beginPath(); ctx.roundRect(-17, -44 + bob, 34, 34, 8); fs(ctx, W ? '#fff' : '#8a94a0');
  if (!W) { ctx.save(); ctx.beginPath(); ctx.roundRect(-17, -22 + bob, 34, 8, 2); ctx.clip(); ctx.fillStyle = '#ffc53d'; ctx.fillRect(-17, -22 + bob, 34, 8); ctx.fillStyle = INK; for (let x = -20; x < 20; x += 8) { ctx.beginPath(); ctx.moveTo(x, -14 + bob); ctx.lineTo(x + 4, -22 + bob); ctx.lineTo(x + 8, -22 + bob); ctx.lineTo(x + 4, -14 + bob); ctx.fill(); } ctx.restore(); }
  ctx.fillStyle = W ? '#fff' : '#fff4dc'; circ(ctx, 4, -34 + bob, 5); ctx.fill(); circ(ctx, 13, -34 + bob, 4); ctx.fill();
  ctx.fillStyle = INK; circ(ctx, 5.5, -34 + bob, 2.2); ctx.fill(); circ(ctx, 13.5, -34 + bob, 1.8); ctx.fill();
  ctx.font = '900 7px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText('TEST', -6, -25 + bob);
  // club arm
  const arm = e.state === 'windup' ? -2.2 : e.state === 'swing' ? .9 : -.6;
  ctx.save(); ctx.translate(14, -28 + bob); ctx.rotate(arm); ctx.beginPath(); ctx.roundRect(0, -4, 28, 8, 4); fs(ctx, W ? '#fff' : '#a0703a', 2.2); ctx.restore();
  ctx.restore();
  if (e.telegraph > 0) { ctx.globalAlpha = .5 + Math.sin(t * 30) * .4; ctx.strokeStyle = e.telegraphColor; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -24, 24, 28, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
  if (e.staggerT > 0) stars(ctx, t, -54);
  ctx.font = '900 9px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText('TEST ONLY', 0, -54); ctx.fillStyle = '#ffc53d'; ctx.fillText('TEST ONLY', 0, -54);
};
