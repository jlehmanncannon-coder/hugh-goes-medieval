// Player projectiles (bullets, bolts, lasers, plasma, stones), their art, and the shared explosion helper.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Projectile } from '../core/projectile.js';
import { rand, TAU, dist, angleTo } from '../core/math.js';
import { fx, sfx, scorch, hitstopFor } from './feel.js';

const INK = '#1b1426';
const H = 16; // visual height of shots above the ground plane

export class Shot extends Projectile {
  constructor(o) { super(o); this.hgt = o.hgt ?? H; this.t0 = 0; }
  update(dt, scene) {
    this.t0 += dt; super.update(dt, scene);
    if (!this.dead && this.trailFx) this.trailFx(scene, this, dt);
  }
}

// Explosion: damages hostiles of `team`; optional self-damage to the player (fraction).
export function boom(scene, x, y, { r = 80, dmg = 50, owner = null, team = 'player', self = 0, poise, knock = 420, quiet = false } = {}) {
  const hits = scene.hit({ owner, team, shape: 'circle', x, y, r, dmg, poise: poise ?? dmg, knock, kind: 'explosion', hitSet: new Set() });
  const p = scene.player;
  if (self && p && !p.dying && p.invuln <= 0) { const d = dist(x, y, p.x, p.y); if (d < r + p.r) p.takeHit({ dmg: dmg * self * (1 - d / (r + p.r) * .6), kind: 'explosion', poise: 25, knock: knock * .8, angle: angleTo(x, y, p.x, p.y), srcX: x, srcY: y, owner: null }, scene); }
  fx('explosion', scene, x, y, { r }); fx('smoke', scene, x, y, { n: 10 });
  if (!quiet) sfx('explosion');
  scene.shake(Math.min(18, r / 5), .4); scorch(scene, x, y, r);
  if (hits.length) hitstopFor(2);
  return hits;
}

// ---- art ----
function streak(ctx, e, len, w, color, core = '#fff', glowA = .35) {
  const c = Math.cos(e.angle), s = Math.sin(e.angle), L = Math.min(len, (e.t0 || 0) * e.speed + 4), h = e.hgt ?? H;
  ctx.lineCap = 'round';
  if (glowA) { ctx.globalAlpha = glowA; ctx.strokeStyle = color; ctx.lineWidth = w * 3; ctx.beginPath(); ctx.moveTo(-c * L, -h - s * L); ctx.lineTo(0, -h); ctx.stroke(); ctx.globalAlpha = 1; }
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-c * L, -h - s * L); ctx.lineTo(0, -h); ctx.stroke();
  ctx.strokeStyle = core; ctx.lineWidth = Math.max(1, w * .45); ctx.beginPath(); ctx.moveTo(-c * L * .6, -h - s * L * .6); ctx.lineTo(0, -h); ctx.stroke();
}
R.art.cb_bullet = (ctx, e) => streak(ctx, e, 34, 3, e.color || '#ffd23d', '#fff', .25);
R.art.cb_pellet = (ctx, e) => streak(ctx, e, 16, 2.6, e.color || '#ffd23d', '#fff', .2);
R.art.cb_laser = (ctx, e) => streak(ctx, e, 46, 4, e.color || '#7ff6ff', '#fff', .45);
R.art.cb_ball = (ctx, e) => { streak(ctx, e, 26, 2, 'rgba(255,240,200,.7)', '#fff', 0); ctx.fillStyle = '#3a3a48'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, -(e.hgt ?? H), 3.5, 0, TAU); ctx.fill(); ctx.stroke(); };
R.art.cb_stone = (ctx, e) => { const h = e.hgt ?? H; ctx.save(); ctx.translate(0, -h); ctx.rotate((e.t0 || 0) * 20); ctx.fillStyle = '#b8b0b0'; ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(0, -4.5); ctx.lineTo(4.5, -1); ctx.lineTo(3, 4); ctx.lineTo(-3, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); };
R.art.cb_bolt = (ctx, e) => {
  const h = e.hgt ?? H; ctx.save(); ctx.translate(0, -h); ctx.rotate(e.angle);
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(2, 0); ctx.stroke(); ctx.strokeStyle = '#d0a070'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#c8d0dc'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(1, -3); ctx.lineTo(7, 0); ctx.lineTo(1, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e0364c'; ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-17, -4); ctx.lineTo(-15, 0); ctx.lineTo(-17, 4); ctx.closePath(); ctx.fill(); ctx.restore();
};
R.art.cb_plasma = (ctx, e, t) => {
  const h = e.hgt ?? H, r = e.r * 1.25; ctx.save(); ctx.translate(0, -h);
  ctx.globalAlpha = .35; ctx.fillStyle = e.color || '#d27bff'; ctx.beginPath(); ctx.arc(0, 0, r * 1.8 + Math.sin(t * 40) * 2, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, rr = r * (1 + Math.sin(t * 30 + i * 2.1) * .15); i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath();
  ctx.fillStyle = e.color || '#d27bff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-r * .2, -r * .2, r * .45, 0, TAU); ctx.fill(); ctx.restore();
};
R.art.cb_wave = (ctx, e, t) => {
  const h = e.hgt ?? H; ctx.save(); ctx.translate(0, -h); ctx.rotate(e.angle); const a = Math.max(0, Math.min(1, e.life / .4));
  ctx.globalAlpha = .4 * a; ctx.strokeStyle = e.color || '#7ff6ff'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-20, 0, 34, -1, 1); ctx.stroke();
  ctx.globalAlpha = a; ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.stroke(); ctx.restore();
};
R.art.cb_overcharge = (ctx, e) => streak(ctx, e, 90, 9, e.color || '#ff5af0', '#fff', .5);

// trails
export const plasmaTrail = (scene, s) => { if (rand() < .7) scene.particles.push({ x: s.x + (rand() - .5) * s.r, y: s.y + (rand() - .5) * s.r, z: s.hgt, vx: -s.vx * .1, vy: -s.vy * .1, life: .35, max: .35, size: 5 + s.r * .2, color: rand() < .5 ? '#d27bff' : '#f0c8ff', drag: 3 }); };
export const smokeTrail = (scene, s) => { if (rand() < .35) scene.particles.push({ x: s.x, y: s.y, z: s.hgt, vx: 0, vy: 0, life: .4, max: .4, size: 4, color: 'rgba(230,230,230,.35)', grav: -30 }); };
