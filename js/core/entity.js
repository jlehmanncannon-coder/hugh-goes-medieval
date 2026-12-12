// Base Entity. Subclass or Object.assign behaviors onto it.
import { R } from './registry.js';
import { bus } from './bus.js';
let NEXT_ID = 1;
export class Entity {
  constructor(o = {}) {
    this.id = NEXT_ID++;
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.z = 0;              // visual height (jumping, flying). Hits ignore z unless spec.z.
    this.r = 14;             // collision/hurt radius (world px; a tile is 40px)
    this.mass = 1;           // for body pushing; Infinity = immovable
    this.solid = true;       // collides with map walls/water
    this.body = true;        // pushes/gets pushed by other bodies
    this.autoMove = true;    // scene integrates x+=vx*dt and resolves collisions
    this.flying = false;     // ignores water/chasm tiles
    this.team = 'neutral';   // 'player' | 'enemy' | 'neutral' | 'wild'(hostile to all)
    this.hp = null; this.maxHp = null; // null = not damageable
    this.sprite = null;      // key into R.art
    this.face = 0;           // facing angle (radians)
    this.flash = 0;          // hit flash timer (seconds)
    this.invuln = 0;         // i-frame timer (seconds); >0 means hits pass through
    this.layer = 1;          // 0 = ground decal, 1 = y-sorted, 2 = above everything
    this.dead = false;       // removed from the scene at end of frame
    this.interact = null;    // { label, range?, fn(scene, player) }
    this.tags = new Set();
    this.anim = 'idle'; this.animT = 0; // free for art/combat to use
    this.scale = 1;
    Object.assign(this, o);
  }
  update(dt, scene) {}
  draw(ctx, scene) {
    const fn = this.sprite && R.art[this.sprite];
    if (fn) fn(ctx, this, scene.time, scene);
    else { ctx.fillStyle = this.team === 'enemy' ? '#e0364c' : this.team === 'player' ? '#2ec4b6' : '#aaa'; ctx.beginPath(); ctx.arc(0, -this.z, this.r, 0, Math.PI * 2); ctx.fill(); }
  }
  // Default damage handling. Combat entities override this for poise/stagger/blocks.
  // info: { dmg, poise, knock, angle, kind, owner, crit } ; return { hit:true, killed:bool } or null to ignore.
  takeHit(info, scene) {
    if (this.hp == null || this.dead || this.invuln > 0) return null;
    this.hp -= info.dmg || 0; this.flash = .12;
    if (info.knock) { this.vx += Math.cos(info.angle) * info.knock / this.mass; this.vy += Math.sin(info.angle) * info.knock / this.mass; }
    if (this.hp <= 0) { this.hp = 0; this.die(scene, info); return { hit: true, killed: true }; }
    return { hit: true, killed: false };
  }
  die(scene, info) { if (this.dead) return; this.dead = true; this.onDeath?.(scene, info); bus.emit('entity:died', { e: this, scene, info }); }
}
