// Projectile: bullets, bolts, fireballs, lasers. Swept hit test each frame.
import { Entity } from './entity.js';
import { G } from './game.js';
export class Projectile extends Entity {
  // o: { x,y, angle, speed, owner, team, dmg, poise, knock, kind, r (hit radius), life (s), range (px),
  //      pierce (int), sprite, color, width, trail:bool, gravity, deflectable, explode:{r,dmg,poise,knock}, onHit, onExpire, homing:{target, turn} }
  constructor(o) {
    super({ r: 4, body: false, solid: false, autoMove: false, layer: 2, shadow: false, life: 2, speed: 600, dmg: 10, kind: 'bullet', pierce: 0, color: '#ffe066', width: 3, trail: true, ...o });
    this.team = o.team ?? o.owner?.team; this.hitSet = new Set(); this.vx = Math.cos(this.angle) * this.speed; this.vy = Math.sin(this.angle) * this.speed;
    this.traveled = 0; this.px = this.x; this.py = this.y;
  }
  update(dt, scene) {
    if (this.homing?.target && !this.homing.target.dead) { const t = this.homing.target; const a = Math.atan2(t.y - this.y, t.x - this.x); const d = Math.atan2(Math.sin(a - this.angle), Math.cos(a - this.angle)); this.angle += Math.max(-this.homing.turn * dt, Math.min(this.homing.turn * dt, d)); this.vx = Math.cos(this.angle) * this.speed; this.vy = Math.sin(this.angle) * this.speed; }
    if (this.gravity) this.vy += this.gravity * dt;
    this.px = this.x; this.py = this.y;
    const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt;
    const hits = scene.hit({ owner: this.owner, team: this.team, shape: 'line', x: this.x, y: this.y, x2: nx, y2: ny, w: this.r, dmg: this.dmg, poise: this.poise, knock: this.knock, kind: this.kind, hitSet: this.hitSet, projectile: this, angle: this.angle });
    this.x = nx; this.y = ny; this.traveled += this.speed * dt; this.life -= dt;
    const real = hits.filter(h => h.res?.hit !== false);
    if (real.length) { for (const h of real) this.onHit?.(scene, h.target, h.res); if (this.pierce-- <= 0) return this.expire(scene, true); }
    if (scene.map.shotBlocked(this.x, this.y)) return this.expire(scene, true);
    if (this.life <= 0 || (this.range && this.traveled >= this.range)) this.expire(scene, false);
  }
  expire(scene, impact) {
    if (this.dead) return; this.dead = true;
    if (this.explode) { const e = this.explode; scene.hit({ owner: this.owner, team: e.friendlyFire ? 'wild' : this.team, shape: 'circle', x: this.x, y: this.y, r: e.r, dmg: e.dmg, poise: e.poise ?? e.dmg, knock: e.knock ?? 400, kind: 'explosion', hitSet: new Set(this.hitSet) }); G.fx('explosion', scene, this.x, this.y, { r: e.r }); G.sfx('explosion'); scene.shake(Math.min(18, e.r / 6), .35); }
    else if (impact) G.fx('impact', scene, this.x, this.y, { kind: this.kind, angle: this.angle + Math.PI, color: this.color });
    this.onExpire?.(scene, impact);
  }
  // Called by a parry/deflect: turn the projectile around and change sides.
  deflect(newOwner, angle) { this.owner = newOwner; this.team = newOwner.team; this.angle = angle ?? this.angle + Math.PI; this.vx = Math.cos(this.angle) * this.speed * 1.2; this.vy = Math.sin(this.angle) * this.speed * 1.2; this.hitSet.clear(); this.life = Math.max(this.life, 1.5); this.dmg *= 1.5; }
  draw(ctx, scene) {
    if (this.sprite) return super.draw(ctx, scene);
    const tl = Math.min(this.speed * .03, 26);
    ctx.strokeStyle = this.color; ctx.lineWidth = this.width; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-Math.cos(this.angle) * tl, -Math.sin(this.angle) * tl); ctx.lineTo(0, 0); ctx.stroke();
  }
}
