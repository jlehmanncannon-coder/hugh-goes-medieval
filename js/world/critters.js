// Neutral ambient critters that flee from Hugh and make noises about it.
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { INK, shade, ol, ell, poly, line } from './util.js';
import { reg } from './propbase.js';

const KINDS = {
  chicken: { r: 9, speed: 150, scare: 110, sounds: ['bawk!', 'BAWK?!', 'bok bok', 'b-gawk!'], col: '#fff4dc' },
  goose: { r: 10, speed: 140, scare: 90, sounds: ['HONK', 'HONK!!', 'hiss', 'honk?'], col: '#f0f0f0', brave: true },
  sheep: { r: 13, speed: 110, scare: 120, sounds: ['baa', 'baaa?', 'meh-eh-eh'], col: '#f4f0e8' },
  crow: { r: 8, speed: 120, scare: 140, fly: true, sounds: ['caw!', 'CAW', 'kraa'], col: '#2a2430' },
  frog: { r: 7, speed: 120, scare: 90, hop: true, sounds: ['ribbit', 'croak', 'rbt'], col: '#6aaa3a' },
  pigeon: { r: 8, speed: 110, scare: 120, fly: true, sounds: ['coo', 'crroo?', 'coo coo'], col: '#8a8aa0' },
  rat: { r: 7, speed: 200, scare: 120, sounds: ['squeak!', 'eek', 'skrrt'], col: '#7a6a6a' },
  robopigeon: { r: 8, speed: 120, scare: 130, fly: true, sounds: ['coo.exe', 'C00', 'bzzt-coo', 'ERR: coo'], col: '#a0a8b8' },
  lizard: { r: 8, speed: 220, scare: 120, sounds: ['hss', 'skitter', '!'], col: '#c8a050' },
  glorp: { r: 10, speed: 90, scare: 100, hop: true, sounds: ['glorp', 'blorp?', 'gloop!'], col: '#ff8ad0' },
  newt: { r: 8, speed: 190, scare: 110, sounds: ['tsss', 'sizzle', 'hiss!'], col: '#ff7a2a' },
  mite: { r: 7, speed: 170, scare: 120, sounds: ['skree', 'click-click', 'chk'], col: '#a05ab0' },
};
class Critter extends Entity {
  constructor(o) {
    const K = KINDS[o.kind] || KINDS.chicken;
    super({ team: 'neutral', solid: true, body: false, r: K.r, hp: 4, maxHp: 4, ...o });
    this.K = K; this.st = 'idle'; this.stT = Math.random() * 2; this.home = { x: o.x, y: o.y }; this.hopZ = 0; this.sayT = 0;
    this.tags.add('critter'); this.noLock = true; this.shadow = true;
  }
  update(dt, sc) {
    const K = this.K, p = sc.player; this.stT -= dt; this.sayT -= dt;
    const d = p ? Math.hypot(p.x - this.x, p.y - this.y) : 9999;
    if (this.st === 'fly') {
      this.flying = true; this.z = Math.min(140, this.z + dt * 160);
      if (this.stT <= 0) { this.z = Math.max(0, this.z - dt * 260); if (this.z <= 0 && !sc.map.walkBlocked(this.x, this.y)) { this.flying = false; this.st = 'idle'; this.stT = 1; } }
      this.x = Math.max(20, Math.min(sc.map.pw - 20, this.x)); this.y = Math.max(20, Math.min(sc.map.ph - 20, this.y));
    } else if (d < K.scare && p && !p.dead) {
      if (K.fly) { this.st = 'fly'; this.stT = 2.2 + Math.random() * 2; const a = Math.atan2(this.y - p.y, this.x - p.x) + (Math.random() - .5); this.vx = Math.cos(a) * 230; this.vy = Math.sin(a) * 230 - 40; this.squawk(sc); }
      else if (K.brave && d < 60 && Math.random() < dt * 2) { this.vx = (p.x - this.x) / d * 160; this.vy = (p.y - this.y) / d * 160; this.squawk(sc, true); }
      else { if (this.st !== 'flee') this.squawk(sc); this.st = 'flee'; this.stT = 1; const a = Math.atan2(this.y - p.y, this.x - p.x) + Math.sin(sc.time * 6 + this.id) * .6; this.vx = Math.cos(a) * K.speed; this.vy = Math.sin(a) * K.speed; }
    } else if (this.stT <= 0) {
      this.st = this.st === 'walk' ? 'idle' : 'walk'; this.stT = .8 + Math.random() * 2.5;
      if (this.st === 'walk') { const hx = this.home.x - this.x, hy = this.home.y - this.y, far = Math.hypot(hx, hy) > 200; const a = far ? Math.atan2(hy, hx) : Math.random() * 6.28; this.vx = Math.cos(a) * K.speed * .3; this.vy = Math.sin(a) * K.speed * .3; }
      else { this.vx = this.vy = 0; if (Math.random() < .08 && d < 500) this.squawk(sc); }
    }
    if (this.st === 'flee' && this.stT <= 0) this.st = 'idle';
    if (K.hop || this.st === 'flee') { const mv = Math.hypot(this.vx, this.vy) > 5; this.hopZ = mv ? Math.abs(Math.sin(sc.time * (K.hop ? 9 : 16) + this.id)) * (K.hop ? 10 : 4) : 0; }
    if (this.vx) this.face = this.vx < 0 ? Math.PI : 0;
  }
  squawk(sc, big) { if (this.sayT > 0) return; this.sayT = 1.6; sc.floatText(this.x, this.y - 26 - this.z, this.K.sounds[(Math.random() * this.K.sounds.length) | 0], big ? '#ffc53d' : '#fff4dc', big ? 15 : 12, 1); }
  die(sc, info) { if (this.dead) return; this.dead = true; if (sc) { for (let i = 0; i < 10; i++) sc.particles.push({ x: this.x, y: this.y - 8, vx: (Math.random() - .5) * 140, vy: -30 - Math.random() * 80, life: 1.4, max: 1.4, size: 4, color: this.K.col, drag: 2, grav: 60 }); sc.floatText(this.x, this.y - 30, 'rude.', '#fff4dc', 13, 1.2); } }
  draw(ctx, sc) {
    const k = this.kind, t = sc.time + this.id, mv = Math.hypot(this.vx, this.vy) > 5, z = this.z + this.hopZ;
    ctx.translate(0, -z); if (this.face === Math.PI) ctx.scale(-1, 1);
    const bob = mv ? Math.sin(t * 18) * 1.5 : Math.sin(t * 3) * .6, peck = !mv && this.st === 'idle' && Math.sin(t * 2) > .8;
    const legs = (y, sp = 4, c = '#e0a020') => { line(ctx, -sp / 2 + (mv ? Math.sin(t * 20) * 2 : 0), y, -sp / 2, y - 6, c, 2); line(ctx, sp / 2 - (mv ? Math.sin(t * 20) * 2 : 0), y, sp / 2, y - 6, c, 2); };
    const eye = (x, y, r = 2.6) => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.lineWidth = 1.2; ctx.strokeStyle = INK; ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + .6, y, r * .5, 0, 7); ctx.fill(); };
    const flap = this.st === 'fly' ? Math.sin(t * 30) * 8 : 0;
    if (k === 'chicken' || k === 'goose') {
      legs(0); ctx.beginPath(); ctx.ellipse(0, -10 + bob, 10, 8, 0, 0, 7); ol(ctx, this.K.col, 2.5);
      const hy = peck ? -6 : k === 'goose' ? -26 : -18; if (k === 'goose') { ctx.beginPath(); ctx.moveTo(4, -12 + bob); ctx.quadraticCurveTo(8, -20, 6, hy + bob); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 4.5; ctx.strokeStyle = this.K.col; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(6, hy + bob, 5.5, 0, 7); ol(ctx, this.K.col, 2.5); eye(7, hy - 1 + bob, 2); poly(ctx, [[10, hy + bob - 1], [15, hy + bob + 1], [10, hy + bob + 2]]); ol(ctx, '#ffa020', 1.5);
      if (k === 'chicken') { ctx.fillStyle = '#e0364c'; ctx.beginPath(); ctx.arc(5, hy - 6 + bob, 2.5, 0, 7); ctx.arc(8, hy - 5 + bob, 2, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(-3, -10 + bob, 5, 3.5, -.4 - flap * .05, 0, 7); ol(ctx, shade(this.K.col, -.1), 1.5);
    } else if (k === 'sheep') {
      legs(0, 10, INK); ctx.fillStyle = INK; for (const [x, y] of [[-8, -14], [0, -18], [8, -14], [-4, -10], [5, -10]]) { ctx.beginPath(); ctx.arc(x, y + bob, 8.5, 0, 7); ctx.fill(); }
      ctx.fillStyle = this.K.col; for (const [x, y] of [[-8, -14], [0, -18], [8, -14], [-4, -10], [5, -10]]) { ctx.beginPath(); ctx.arc(x, y + bob, 6.5, 0, 7); ctx.fill(); }
      ctx.beginPath(); ctx.ellipse(13, (peck ? -8 : -16) + bob, 5, 6, 0, 0, 7); ol(ctx, '#3a3040', 2); eye(14, (peck ? -10 : -18) + bob, 2.2);
    } else if (k === 'crow' || k === 'pigeon' || k === 'robopigeon') {
      if (!this.flying) legs(0, 3); const c = this.K.col; ctx.beginPath(); ctx.ellipse(0, -8 + bob, 8, 6, 0, 0, 7); ol(ctx, c, 2.5);
      ctx.beginPath(); ctx.ellipse(-2, -9 + bob - flap * .4, 6, 3 + Math.abs(flap) * .3, -.3, 0, 7); ol(ctx, shade(c, -.15), 1.5);
      ctx.beginPath(); ctx.arc(6, (peck ? -4 : -13) + bob, 4.5, 0, 7); ol(ctx, c, 2.5); poly(ctx, [[9, (peck ? -5 : -14) + bob], [14, (peck ? -4 : -13) + bob], [9, (peck ? -2 : -11) + bob]]); ol(ctx, k === 'crow' ? '#4a4450' : '#e0a020', 1.2);
      if (k === 'robopigeon') { ctx.fillStyle = '#ff3a3a'; ctx.beginPath(); ctx.arc(7, (peck ? -5 : -14) + bob, 1.8, 0, 7); ctx.fill(); line(ctx, 5, -17 + bob, 3, -22 + bob, INK, 1.2); } else eye(7, (peck ? -5 : -14) + bob, 1.8);
      if (k === 'pigeon') { ctx.fillStyle = '#5aa080'; ctx.fillRect(3, -11 + bob, 4, 2); }
    } else if (k === 'frog' || k === 'glorp') {
      const c = this.K.col; ctx.beginPath(); ctx.ellipse(0, -6, 9, 7, 0, 0, 7); ol(ctx, c, 2.5);
      if (k === 'frog') { eye(-3, -12, 3); eye(4, -12, 3); line(ctx, -3, -4, 4, -4, INK, 1.5); }
      else { line(ctx, 0, -12, 2, -22, INK, 3); line(ctx, 0, -12, 2, -22, c, 1.5); eye(2, -24, 3.2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(-3, -9, 2, 0, 7); ctx.fill(); }
    } else if (k === 'rat' || k === 'lizard' || k === 'newt' || k === 'mite') {
      const c = this.K.col; ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(-18, -2 + Math.sin(t * 10) * 3, -20, -8); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = k === 'rat' ? '#e0a0a0' : c; ctx.stroke();
      if (k === 'mite') { for (let i = -1; i <= 1; i++) { line(ctx, i * 4, -4, i * 6 + (mv ? Math.sin(t * 25 + i) * 2 : 0), 2, INK, 1.5); } }
      ctx.beginPath(); ctx.ellipse(0, -5 + bob * .5, 9, 5, 0, 0, 7); ol(ctx, c, 2.5); ctx.beginPath(); ctx.ellipse(8, -6 + bob * .5, 5, 4, 0, 0, 7); ol(ctx, c, 2.5); eye(9, -7, 1.6);
      if (k === 'rat') { ctx.beginPath(); ctx.arc(5, -10, 3, 0, 7); ol(ctx, '#e0a0a0', 1.5); }
      if (k === 'newt') { ctx.fillStyle = '#ffe070'; ctx.fillRect(-5, -7, 3, 2); ctx.fillRect(1, -7, 3, 2); }
    }
  }
}
reg('critter', (scene, x, y, o = {}) => new Critter({ x, y, kind: o.kind || 'chicken' }));
export const CRITTER_KINDS = Object.keys(KINDS);
void G;
