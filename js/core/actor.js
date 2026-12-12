// Actor: shared base for anything that fights (player, enemies, bosses).
// Handles hp, poise/stagger, armor & resistances, knockback, telegraphs, loot and death.
import { Entity } from './entity.js';
import { G } from './game.js';
import { bus } from './bus.js';
import { clamp, angleTo, dist, rand, approach } from './math.js';

export class Actor extends Entity {
  constructor(o = {}) {
    super();
    this.hp = 50; this.maxHp = 50;
    this.maxPoise = 30; this.poise = 30; this.poiseRegen = 15; // poise points/sec after 1.2s without being hit
    this.poiseDelay = 0;
    this.staggerT = 0;          // >0 = staggered (can't act); art should show dizzy stars
    this.riposteT = 0;          // >0 = open to a critical riposte (after parry or heavy stagger)
    this.armor = 0;             // 0..0.9 flat % damage reduction
    this.resist = {};           // kind -> multiplier, e.g. { bullet: .5, fire: 1.5 }
    this.knockResist = 0;       // 0..1
    this.friction = 10;         // velocity damping per second when not driving
    this.speed = 120;
    this.state = 'idle'; this.stateT = 0;
    this.telegraph = 0;         // >0 while winding up an attack; art flashes/glows
    this.telegraphColor = '#ffec5c';
    this.loot = null;           // { gold:[min,max], timber:[min,max], ... } given on death
    this.isBoss = false;
    this.name = '';
    this.lastHitBy = null;
    Object.assign(this, o);
    if (o.maxHp && o.hp == null) this.hp = o.maxHp;
    if (o.maxPoise && o.poise == null) this.poise = o.maxPoise;
  }
  setState(s) { if (this.state !== s) { this.state = s; this.stateT = 0; this.onState?.(s); } }
  tickActor(dt) { // call at the start of update()
    this.stateT += dt;
    if (this.staggerT > 0) this.staggerT -= dt;
    if (this.riposteT > 0) this.riposteT -= dt;
    if (this.telegraph > 0) this.telegraph -= dt;
    if (this.poiseDelay > 0) this.poiseDelay -= dt; else this.poise = Math.min(this.maxPoise, this.poise + this.poiseRegen * dt);
    const f = Math.exp(-this.friction * dt); this.vx *= f; this.vy *= f;
  }
  get busyStaggered() { return this.staggerT > 0; }
  drive(dx, dy, speed, dt, accel = 12) { // steer velocity toward direction * speed
    const l = Math.hypot(dx, dy) || 1; const tx = dx / l * speed, ty = dy / l * speed; const k = 1 - Math.exp(-accel * dt);
    this.vx += (tx - this.vx) * k; this.vy += (ty - this.vy) * k;
  }
  moveToward(x, y, speed, dt, accel) { this.drive(x - this.x, y - this.y, speed, dt, accel); }
  faceToward(x, y, turnRate = 99, dt = 1) { const a = angleTo(this.x, this.y, x, y); const d = Math.atan2(Math.sin(a - this.face), Math.cos(a - this.face)); this.face += clamp(d, -turnRate * dt, turnRate * dt); }
  canSee(t, scene, range = 600) { return t && !t.dead && dist(this.x, this.y, t.x, t.y) < range && scene.map.los(this.x, this.y, t.x, t.y); }
  stagger(time = .6) { this.staggerT = Math.max(this.staggerT, time); this.telegraph = 0; this.onStagger?.(time); }
  // info: { dmg, poise, knock, angle, kind, owner, crit, riposte }
  takeHit(info, scene) {
    if (this.dead || this.invuln > 0) return null;
    if (this.onBeforeHit) { const r = this.onBeforeHit(info, scene); if (r) return r; } // blocks/parries/immunities
    let dmg = (info.dmg || 0) * (1 - this.armor) * (this.resist[info.kind] ?? 1);
    if (this.riposteT > 0 && info.owner?.team === 'player') { dmg *= info.riposteMult || 2.5; info.crit = true; this.riposteT = 0; G.hitstop(.12); scene.shake(10, .3); }
    dmg = Math.max(1, Math.round(dmg));
    this.hp -= dmg; this.flash = .12; this.lastHitBy = info.owner; this.poiseDelay = 1.2;
    this.poise -= (info.poise ?? dmg) * (this.resist.poise ?? 1);
    let staggered = false;
    if (this.poise <= 0) { this.poise = this.maxPoise; staggered = true; this.stagger(this.isBoss ? 1.4 : .7); if (this.isBoss) this.riposteT = 1.4; }
    const kr = staggered ? this.knockResist * .5 : this.knockResist;
    if (info.knock) { const k = info.knock * (1 - kr); this.vx += Math.cos(info.angle) * k; this.vy += Math.sin(info.angle) * k; }
    if (scene) {
      scene.floatText(this.x + (rand() - .5) * 16, this.y - this.r - 18 - (this.z || 0), dmg, info.crit ? '#ffc53d' : this.team === 'player' ? '#ff5a6e' : '#fff', info.crit ? 26 : 18);
      G.fx(this.bleed || 'hit', scene, this.x, this.y - (this.z || 0) - 6, { angle: info.angle, kind: info.kind, n: info.crit ? 18 : 8, color: this.bleedColor });
    }
    this.onHurt?.(info, scene, dmg, staggered);
    if (this.hp <= 0) { this.hp = 0; this.die(scene, info); return { hit: true, killed: true, dmg, staggered }; }
    return { hit: true, killed: false, dmg, staggered };
  }
  die(scene, info) {
    if (this.dead) return;
    this.dead = true;
    if (this.loot && scene) {
      const b = {}; for (const k in this.loot) { const v = this.loot[k]; b[k] = Array.isArray(v) ? Math.round(v[0] + rand() * (v[1] - v[0])) : v; }
      if (this.team !== 'player') G.give(b, 'loot:' + (this.kind || this.name));
      if (b.gold) { G.fx('coins', scene, this.x, this.y, { n: Math.min(20, 3 + b.gold / 5) }); scene.floatText(this.x, this.y - 30, `+${b.gold}g`, '#ffc53d', 16, 1.2); }
    }
    if (scene) G.fx(this.deathFx || 'poof', scene, this.x, this.y, { color: this.bleedColor, size: this.r });
    this.onDeath?.(scene, info);
    bus.emit('entity:died', { e: this, scene, info });
    if (this.team === 'enemy' && !this._killEmitted) { this._killEmitted = true; if (G.state) G.state.stats.kills++; bus.emit('enemy:killed', { scene, e: this, spec: info }); }
    if (this.isBoss) { G.flag('boss_' + this.kind, true); bus.emit('boss:defeated', { id: this.kind, scene, e: this }); if (scene && scene.boss === this) scene.boss = null; }
  }
}
