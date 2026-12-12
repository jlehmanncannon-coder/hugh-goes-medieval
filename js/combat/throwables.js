// Throwables: firepot (shatters into fire), dynamite (long fuse, big boom, hurts Hugh too), grenade (bouncy, shrapnel).
// Thrown objects fly on a z-height parabola, bounce off the ground and walls, and tick their fuse.
import { Entity } from '../core/entity.js';
import { G } from '../core/game.js';
import { rand, TAU, clamp, dist, angleTo } from '../core/math.js';
import { drawWeapon } from './weapon_art.js';
import { boom, Shot } from './shots.js';
import { fx, sfx } from './feel.js';

const GRAV = 1100;
export const throwPlan = (def, fromX, fromY, tx, ty) => {
  let d = dist(fromX, fromY, tx, ty); const a = angleTo(fromX, fromY, tx, ty);
  d = clamp(d, 40, def.range); const T = def.flight * (.6 + .4 * d / def.range), z0 = 22;
  return { a, d, T, z0, vx: Math.cos(a) * d / T, vy: Math.sin(a) * d / T, vz: (GRAV * T * T / 2 - z0) / T, x: fromX + Math.cos(a) * d, y: fromY + Math.sin(a) * d };
};

export class Thrown extends Entity {
  constructor(def, owner, x, y, plan) {
    super({ x, y, r: 6, body: false, solid: false, autoMove: false, layer: 1, team: owner.team });
    this.def = def; this.owner = owner; this.z = plan.z0; this.vx = plan.vx; this.vy = plan.vy; this.vz = plan.vz;
    this.fuse = def.fuse ?? 99; this.spin = 0; this.spinV = (rand() < .5 ? -1 : 1) * 14; this.bounces = 0;
  }
  update(dt, scene) {
    const m = scene.map, nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
    if (m.shotBlocked(nx, this.y)) { this.vx *= -.5; if (this.def.shatter) return this.shatter(scene); } else this.x = nx;
    if (m.shotBlocked(this.x, ny)) { this.vy *= -.5; if (this.def.shatter) return this.shatter(scene); } else this.y = ny;
    this.vz -= GRAV * dt; this.z += this.vz * dt; this.spin += this.spinV * dt;
    if (this.z <= 0) {
      this.z = 0;
      if (this.def.shatter) return this.shatter(scene);
      if (Math.abs(this.vz) > 90) { this.vz = -this.vz * (this.def.bounce ?? .4); this.vx *= .4; this.vy *= .4; this.spinV *= .6; this.bounces++; fx('dust', scene, this.x, this.y, { n: 3 }); G.sfx('step'); }
      else { this.vz = 0; const f = Math.exp(-8 * dt); this.vx *= f; this.vy *= f; this.spinV *= f; }
    }
    this.fuse -= dt;
    if (this.def.id === 'dynamite' && rand() < .6) scene.particles.push({ x: this.x + Math.cos(this.spin) * 9, y: this.y, z: this.z + 8, vx: (rand() - .5) * 60, vy: (rand() - .5) * 60 - 20, life: .25, max: .25, size: 2.5, color: rand() < .5 ? '#ffec5c' : '#fff', top: true });
    if (this.fuse <= 0) this.detonate(scene);
  }
  shatter(scene) {
    if (this.dead) return; this.dead = true; const d = this.def, mult = this.owner.dmgMult || 1;
    scene.hit({ owner: this.owner, team: this.team, shape: 'circle', x: this.x, y: this.y, r: 26, dmg: d.dmg * mult, poise: 10, knock: 120, kind: 'fire', hitSet: new Set() });
    for (let i = 0; i < 8; i++) { const a = rand() * TAU; scene.particles.push({ x: this.x, y: this.y, z: 4, vz: 120 + rand() * 120, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: .6, max: .6, size: 4, color: '#c8703a', shrink: false }); }
    G.sfx('fire'); fx('fire', scene, this.x, this.y, { n: 10 });
    scene.add(new FirePool(this.owner, this.x, this.y, d.fire, mult));
  }
  detonate(scene) {
    if (this.dead) return; this.dead = true; const d = this.def, mult = this.owner.dmgMult || 1;
    boom(scene, this.x, this.y, { r: d.explode.r, dmg: d.dmg * mult, owner: this.owner, team: this.team, self: d.selfDamage || 0 });
    if (d.shrapnel) for (let i = 0; i < d.shrapnel; i++) scene.add(new Shot({ x: this.x, y: this.y, angle: i / d.shrapnel * TAU + rand() * .3, speed: 700, owner: this.owner, team: this.team, dmg: 8 * mult, poise: 4, knock: 80, kind: 'bullet', range: 170, life: .5, sprite: 'cb_pellet', hgt: 6 }));
  }
  draw(ctx, scene) {
    ctx.save(); ctx.translate(0, -this.z - 6); ctx.rotate(this.spin); ctx.translate(-6, 0);
    drawWeapon(ctx, this.def.id, { t: scene.time, lit: true });
    ctx.restore();
    if (this.def.fuse && this.fuse < 1) { // blink warning
      if (Math.sin(this.fuse * 40) > 0) { ctx.strokeStyle = '#e0364c'; ctx.lineWidth = 2; ctx.globalAlpha = .6; ctx.beginPath(); ctx.ellipse(0, 0, this.def.explode.r, this.def.explode.r * .7, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    }
  }
}

export class FirePool extends Entity {
  constructor(owner, x, y, f, mult = 1) {
    super({ x, y, r: f.r, body: false, solid: false, autoMove: false, layer: 0, team: owner.team, shadow: false });
    this.owner = owner; this.f = f; this.life = f.life; this.tick = 0; this.mult = mult; this.seed = rand() * 100;
  }
  update(dt, scene) {
    this.life -= dt; this.tick -= dt;
    if (this.tick <= 0) { this.tick = .25; scene.hit({ owner: this.owner, team: this.team, shape: 'circle', x: this.x, y: this.y, r: this.f.r * this.k, dmg: this.f.dps * .25 * this.mult, poise: 2, knock: 0, kind: 'fire', hitSet: new Set() }); }
    if (rand() < .5) { const a = rand() * TAU, rr = rand() * this.f.r * this.k * .8; scene.particles.push({ x: this.x + Math.cos(a) * rr, y: this.y + Math.sin(a) * rr * .7, vx: 0, vy: -10, z: 2, life: .5, max: .5, size: 5, color: rand() < .5 ? '#ff9a2e' : '#ffec5c', grav: -120, top: false }); }
    if (this.life <= 0) this.dead = true;
  }
  get k() { return Math.min(1, (this.f.life - this.life) * 6) * Math.min(1, this.life * 1.5); }
  draw(ctx, scene) {
    const t = scene.time, R0 = this.f.r * this.k;
    ctx.fillStyle = 'rgba(40,16,10,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, R0, R0 * .7, 0, 0, TAU); ctx.fill();
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + this.seed, rr = R0 * (.25 + (i % 3) * .22), x = Math.cos(a) * rr, y = Math.sin(a) * rr * .7, fl = Math.sin(t * 14 + i * 1.7);
      const hgt = (12 + (i % 3) * 5) * (1 + fl * .2) * this.k;
      ctx.fillStyle = '#e0364c'; ctx.beginPath(); ctx.ellipse(x, y - hgt * .4, 6, hgt * .6, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.ellipse(x, y - hgt * .35, 4.2, hgt * .45, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffec5c'; ctx.beginPath(); ctx.ellipse(x, y - hgt * .25, 2.4, hgt * .25, 0, 0, TAU); ctx.fill();
    }
  }
}

export function throwItem(p, scene, def, tx, ty) {
  const plan = throwPlan(def, p.x, p.y, tx, ty);
  const e = new Thrown(def, p, p.x + Math.cos(plan.a) * 8, p.y + Math.sin(plan.a) * 8, plan);
  scene.add(e); sfx('swing'); return e;
}
