// Prop base classes and helpers shared by every prop file.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { Actor } from '../core/actor.js';
import { T, TILE, blit, invalidate } from './util.js';

export class Prop extends Entity {
  constructor(o = {}) {
    super({ solid: false, body: false, autoMove: false, team: 'neutral', shadow: false, ...o });
    this.tags.add('prop');
  }
  draw(ctx, scene) { const a = fadeAlpha(this, scene); if (a < .99) ctx.globalAlpha = a; if (this.spr) blit(ctx, this.spr); this.drawLive?.(ctx, scene); ctx.globalAlpha = 1; }
}
// tall props fade out when the player walks behind them
export function fadeAlpha(e, scene) {
  if (!e.fadeBox) return 1; const p = scene.player; let a = 1;
  if (p && !p.dead && Math.abs(p.x - e.x) < e.fadeBox.w / 2 && p.y < e.y - (e.fadeBox.y0 ?? 6) && p.y > e.y - e.fadeBox.h) a = .4;
  e._fa = (e._fa ?? 1) + (a - (e._fa ?? 1)) * .15; return e._fa;
}
// Breakable crates/barrels/etc: 'wild' team so any attack can smash them.
export class Breakable extends Actor {
  constructor(o = {}) {
    super({ team: 'wild', hp: 14, maxHp: 14, maxPoise: 999, poise: 999, mass: Infinity, knockResist: 1, friction: 30, r: 14, bleed: 'dust', deathFx: 'dust', shadow: false, ...o });
    this.tags.add('prop'); this.tags.add('breakable'); this.noLock = true; this.isProp = true;
  }
  update(dt) { this.tickActor(dt); this.vx = this.vy = 0; if (this.wob > 0) this.wob -= dt; }
  onHurt() { this.wob = .25; G.sfx('hit', { vol: .4 }); }
  draw(ctx, scene) {
    if (this.wob > 0) ctx.rotate(Math.sin(this.wob * 60) * .08);
    if (this.spr) blit(ctx, this.spr);
    if (this.flash > 0) { ctx.globalAlpha = .5; ctx.globalCompositeOperation = 'lighter'; if (this.spr) blit(ctx, this.spr); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  onDeath(scene) {
    G.sfx('hit_heavy', { vol: .5 });
    if (scene) for (let i = 0; i < 10; i++) scene.particles.push({ x: this.x, y: this.y - 10, vx: (Math.random() - .5) * 220, vy: (Math.random() - .5) * 120, z: 10, vz: 120 + Math.random() * 160, life: 1.2, max: 1.2, size: 5, color: this.chipColor || '#9a6a3a', drag: 2 });
  }
}
// Mark tiles as solid (WALL) while remembering the ground beneath so tiles still draw ground.
export function blockTiles(map, tx, ty, w = 1, h = 1) {
  if (!map.under) map.under = new Uint8Array(map.w * map.h);
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) {
    if (!map.inb(x, y)) continue; const i = y * map.w + x, t = map.tiles[i];
    if (t === T.WALL && !map.under[i]) continue;
    if (!map.under[i]) map.under[i] = (t === T.WATER || t === T.PIT || t === T.BRIDGE ? T.DIRT : t) + 1;
    map.tiles[i] = T.WALL;
  }
}
export function unblockTiles(map, tx, ty, w = 1, h = 1) {
  for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) { if (!map.inb(x, y)) continue; const i = y * map.w + x; if (map.under?.[i]) { map.tiles[i] = map.under[i] - 1; map.under[i] = 0; invalidate(map, x, y); } }
}
export const reg = (id, fn) => { R.props[id] = fn; };
// era of the place a prop lives in (lair follows the current age)
export function eraOf(scene) { if (!scene?.region) return G.age; return scene.regionId === 'lair' ? G.age : (scene.region.age ?? 0); }
export const tileOf = v => Math.floor(v / TILE);
// particle helpers
export function puff(scene, x, y, color = 'rgba(80,80,90,.5)', size = 14, vy = -40) {
  scene.particles.push({ x: x + (Math.random() - .5) * 6, y, vx: (Math.random() - .5) * 12 + 8, vy: vy - Math.random() * 20, life: 2.6, max: 2.6, color, drag: .3, draw(g, p, t) { g.fillStyle = color; g.globalAlpha = Math.min(1, t * 1.5) * .8; g.beginPath(); g.arc(0, 0, size * (1.6 - t), 0, 7); g.fill(); } });
}
export function onScreen(scene, x, y, pad = 200) { const v = scene.view(); return x > v.x0 - pad && x < v.x1 + pad && y > v.y0 - pad && y < v.y1 + pad; }
