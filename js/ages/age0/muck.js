// Muck pools (shallow muck: slows, gives the Mud Coat) and dry reeds (flammable, block sight) for the bogmire.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { Entity } from '../../core/entity.js';
import { INK, MUD, MUD2, TAU, ell, rand, isMuck } from './util.js';

export class MuckPool extends Entity {
  constructor(x, y, r = 60, life = Infinity) {
    super({ x, y, r, body: false, solid: false, autoMove: false, layer: 0, team: 'neutral', shadow: false });
    this.tags.add('muck'); this.life = life; this.max = life; this.seed = Math.random() * 100; this.grow = 0;
    this.blobs = []; const n = 5 + (r / 20 | 0);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(.4), d = r * rand(.25, .55); this.blobs.push([Math.cos(a) * d, Math.sin(a) * d * .7, r * rand(.35, .55)]); }
  }
  get k() { return Math.min(1, this.grow * 3) * (this.life === Infinity ? 1 : Math.min(1, this.life / 1.5)); }
  update(dt) { this.grow += dt; if (this.life !== Infinity) { this.life -= dt; if (this.life <= 0) this.dead = true; } }
  contains(x, y, pad = 0) { const R0 = (this.r + pad) * this.k; return (x - this.x) ** 2 + ((y - this.y) / .72) ** 2 < R0 * R0; }
  draw(ctx, scene) {
    const t = scene.time, k = this.k; if (k <= 0) return;
    ctx.save(); ctx.scale(k, k);
    ctx.fillStyle = INK; for (const [x, y, r] of this.blobs) { ctx.beginPath(); ctx.ellipse(x, y, r + 3, (r + 3) * .62, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = MUD; for (const [x, y, r] of this.blobs) { ctx.beginPath(); ctx.ellipse(x, y, r, r * .62, 0, 0, TAU); ctx.fill(); }
    ctx.fillStyle = MUD2; for (const [x, y, r] of this.blobs) { ctx.beginPath(); ctx.ellipse(x + 3, y + 3, r * .6, r * .32, 0, 0, TAU); ctx.fill(); }
    // glossy highlights + bubbles
    ctx.fillStyle = 'rgba(255,240,200,.22)'; for (const [x, y, r] of this.blobs.slice(0, 3)) { ctx.beginPath(); ctx.ellipse(x - r * .3, y - r * .25, r * .3, r * .1, -.2, 0, TAU); ctx.fill(); }
    for (let i = 0; i < 3; i++) { const ph = (t * .7 + i * .37 + this.seed) % 1, [bx, by] = this.blobs[i % this.blobs.length]; if (ph < .7) { ctx.strokeStyle = 'rgba(30,18,8,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx + i * 6, by, 2 + ph * 4, 0, TAU); ctx.stroke(); } }
    ctx.restore();
  }
}
export function inMuck(scene, x, y, pad = 0) {
  for (const e of scene.entities) if (e instanceof MuckPool && !e.dead && e.contains(x, y, pad)) return e;
  return null;
}
export function spawnMuck(scene, x, y, r = 60, life = Infinity) {
  if (!scene?.map || scene.map.walkBlocked(x, y)) return null;
  return scene.add(new MuckPool(x, y, r, life));
}

// ---- dry reeds: flammable, hide Hugh, regrow ----
export class Reeds extends Entity {
  constructor(x, y) {
    super({ x, y, r: 22, body: false, solid: false, autoMove: false, layer: 1, team: 'neutral' });
    this.tags.add('reeds'); this.burnT = 0; this.ashT = 0; this.seed = Math.random() * 10; this.tick = 0;
  }
  ignite() { if (this.burnT <= 0 && this.ashT <= 0) { this.burnT = 6; G.sfx('fire', { vol: .4 }); } }
  update(dt, scene) {
    if (this.burnT > 0) {
      this.burnT -= dt; this.tick -= dt;
      if (this.tick <= 0) { this.tick = .25; scene.hit({ owner: null, team: 'wild', shape: 'circle', x: this.x, y: this.y, r: this.r + 6, dmg: 7 * .25, poise: 1, knock: 0, kind: 'fire', hitSet: new Set(), hazard: true, srcX: this.x, srcY: this.y });
        for (const o of scene.entities) if (o instanceof Reeds && o !== this && (o.x - this.x) ** 2 + (o.y - this.y) ** 2 < 70 * 70 && Math.random() < .08) o.ignite(); }
      if (Math.random() < dt * 14) scene.particles.push({ x: this.x + rand(-14, 14), y: this.y, z: 4, vx: rand(-8, 8), vy: -10, life: .6, max: .6, size: 6, color: Math.random() < .5 ? '#ff9a2e' : '#ffec5c', grav: -160 });
      if (this.burnT <= 0) this.ashT = 60;
    } else if (this.ashT > 0) this.ashT -= dt;
  }
  draw(ctx, scene) {
    const t = scene.time;
    if (this.ashT > 0 && this.burnT <= 0) { ell(ctx, 0, 0, 20, 8, '#3a3030', 2); return; }
    const burn = this.burnT > 0;
    for (let i = 0; i < 9; i++) {
      const x = -16 + i * 4, h = 26 + ((i * 7 + 3) % 5) * 5, sw = Math.sin(t * 2 + i + this.seed) * 3;
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + sw * .5, -h * .5, x + sw, -h); ctx.stroke();
      ctx.strokeStyle = burn ? '#5a3a2a' : '#c8b060'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + sw * .5, -h * .5, x + sw, -h); ctx.stroke();
      if (i % 3 === 1) ell(ctx, x + sw, -h - 3, 2.6, 6, burn ? '#3a2a2a' : '#8a5a2a', 2);
    }
    if (burn) for (let i = 0; i < 4; i++) { const fl = Math.sin(t * 16 + i * 2) * 3; ell(ctx, -12 + i * 8, -14 - fl, 5, 11 + fl, '#ff8a2a', 2); ell(ctx, -12 + i * 8, -11 - fl, 2.5, 6, '#ffec5c', 0); }
  }
}
// any fire hit near reeds lights them
export function igniteNear(scene, x, y, r = 40) { for (const e of scene.entities) if (e instanceof Reeds && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + e.r) ** 2) e.ignite(); }

R.props.a0_muck = (scene, x, y, o = {}) => new MuckPool(x, y, o.r || 60, o.life ?? Infinity);
R.props.a0_reeds = (scene, x, y) => new Reeds(x, y);

// fire hits light reeds (any source), only in our region
import { bus } from '../../core/bus.js';
bus.on('hit', ({ scene, spec }) => { if (spec?.kind === 'fire' && isMuck(scene) && !spec.hazard) igniteNear(scene, spec.x ?? 0, spec.y ?? 0, 30); });
