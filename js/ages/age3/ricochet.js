// IRON IS IMPARTIAL: ricochets, the Courtesy Line, Trick Shots, and gunfight cover (age 3 signature mechanic #2).
// Surfaces tagged iron (rail yards, foundries, the roundhouse, boilers, rail cars, the Iron Matron) bounce bullets once,
// Hugh's and everyone else's. Wooden cover soaks bullets until it breaks. While aiming a revolver, Hugh's dotted
// teal Courtesy Line previews the shot through one bounce (two with Applied Geometry).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Actor } from '../../core/actor.js';
import { Projectile } from '../../core/projectile.js';
import { TILE } from '../../core/map.js';
import { clamp, dist, dist2, rand, TAU } from '../../core/math.js';
import { isA3, tech, hughSay, tutorial, INK, TEAL, GOLD, PAPER, BRASS, rrect, ellipse, line, onA3, pick } from './util3.js';

const WALL = 1;
// ---------------------------------------------------------------- iron tiles
export function ironGrid(scene) {
  if (scene._a3iron && scene._a3ironV === scene.map.version) return scene._a3iron;
  const m = scene.map; if (!scene._a3iron || scene._a3iron.length !== m.w * m.h) scene._a3iron = new Uint8Array(m.w * m.h);
  scene._a3ironV = m.version;
  const zones = scene.a3ironZones || [];
  const g = scene._a3iron;
  for (const z of zones) for (let y = Math.max(0, z.y0); y <= Math.min(m.h - 1, z.y1); y++) for (let x = Math.max(0, z.x0); x <= Math.min(m.w - 1, z.x1); x++) if (m.tiles[y * m.w + x] === WALL) g[y * m.w + x] = 1;
  if (scene.a3allIron) for (let i = 0; i < g.length; i++) if (m.tiles[i] === WALL) g[i] = 1;
  return g;
}
export function ironAt(scene, x, y) {
  const g = scene.a3ironZones || scene.a3allIron ? ironGrid(scene) : null; if (!g) return false;
  const m = scene.map, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
  if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return false;
  return g[ty * m.w + tx] === 1;
}
export function addIronZone(scene, x0, y0, x1, y1) { (scene.a3ironZones ||= []).push({ x0, y0, x1, y1 }); scene._a3ironV = -1; }

// ---------------------------------------------------------------- cover props
// wooden cover: soaks bullets (from both sides) and breaks; iron cover: bounces them
export class WoodCover extends Actor {
  constructor(x, y, o = {}) {
    super({ x, y, team: 'wild', hp: o.hp ?? 70, maxHp: o.hp ?? 70, maxPoise: 999, poise: 999, mass: Infinity, knockResist: 1, r: o.r ?? 17, bleed: 'dust', deathFx: 'dust', body: true, solid: false, autoMove: false });
    this.look = o.look || 'crate'; this.noLock = true; this.isProp = true; this.untargetableByAI = true; this.ignoreAI = true;
    this.tags.add('prop'); this.tags.add('a3_cover'); this.tags.add('breakable'); this.seed = rand() * 10;
    this.resist = { fire: 1.5, explosion: 3, bullet: 1, slash: .6, blunt: 1.2 };
  }
  update(dt) { this.tickActor(dt); this.vx = this.vy = 0; if (this.wob > 0) this.wob -= dt; }
  onHurt() { this.wob = .2; G.sfx('hit', { vol: .25, pitch: .7 }); }
  onDeath(scene) { G.sfx('hit_heavy', { vol: .5 }); if (scene) for (let i = 0; i < 12; i++) scene.particles.push({ x: this.x, y: this.y - 12, vx: (rand() - .5) * 240, vy: (rand() - .5) * 140, z: 10, vz: 120 + rand() * 160, life: 1.2, max: 1.2, size: 6, color: this.look === 'barrel' ? '#7a4a24' : '#b08040', drag: 2 }); }
  draw(ctx, scene) {
    if (this.wob > 0) ctx.rotate(Math.sin(this.wob * 60) * .06);
    const dmg = 1 - this.hp / this.maxHp, fl = this.flash > 0;
    if (this.look === 'barrel') {
      rrect(ctx, -13, -34, 26, 34, 8, fl ? '#fff' : '#9a5a2a', 3); line(ctx, -13, -25, 13, -25, 2.5); line(ctx, -13, -9, 13, -9, 2.5);
      ellipse(ctx, 0, -34, 12, 4, '#7a4a24', 2);
    } else if (this.look === 'sandbag') {
      for (let i = 0; i < 3; i++) ellipse(ctx, -12 + i * 12, -8, 9, 7, fl ? '#fff' : '#b8a070', 2.5);
      for (let i = 0; i < 2; i++) ellipse(ctx, -6 + i * 12, -18, 9, 7, fl ? '#fff' : '#c8b080', 2.5);
    } else {
      rrect(ctx, -17, -30, 34, 30, 3, fl ? '#fff' : '#b08040', 3);
      line(ctx, -17, -30, 17, 0, 2.5); line(ctx, 17, -30, -17, 0, 2.5);
      ctx.fillStyle = '#c03040'; ctx.fillRect(-17, -22, 34, 4); ctx.fillStyle = INK; ctx.fillRect(-17, -18, 34, 2); // Gall stripes
    }
    if (dmg > .3) { ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(0, -14); ctx.lineTo(-3, -6); if (dmg > .6) { ctx.moveTo(8, -26); ctx.lineTo(4, -16); } ctx.stroke(); }
  }
}
export class IronCover extends Entity {
  constructor(x, y, o = {}) {
    super({ x, y, r: o.r ?? 20, body: true, solid: false, mass: Infinity, autoMove: false, team: 'neutral', layer: 1 });
    this.look = o.look || 'boiler'; this.tags.add('prop'); this.tags.add('a3_iron'); this.hot = !!o.hot; this.seed = rand() * 10;
    if (this.hot) this.tags.add('a3_furnace');
  }
  update(dt, scene) { if (this.hot && rand() < dt * 3) scene.particles.push({ x: this.x + (rand() - .5) * 10, y: this.y - 50, z: 0, vx: 0, vy: -30, life: 1, max: 1, size: 9, color: 'rgba(60,56,70,.5)', grav: -20, top: true }); }
  draw(ctx, scene) {
    const t = scene.time + this.seed;
    if (this.look === 'girder') {
      rrect(ctx, -22, -26, 44, 26, 2, '#6a7488', 3); for (let i = -2; i <= 2; i++) ellipse(ctx, i * 8, -20, 1.8, 1.8, '#c8d0dc', 0);
      line(ctx, -22, -6, 22, -6, 3); ctx.fillStyle = '#4a5262'; ctx.fillRect(-20, -13, 40, 4);
    } else if (this.look === 'lamp') {
      line(ctx, 0, 0, 0, -58, 5, '#4a5262'); line(ctx, 0, 0, 0, -58, 2, '#6a7488'); rrect(ctx, -7, -70, 14, 14, 3, '#ffd27a', 2.5);
      ctx.save(); ctx.globalAlpha = .18 + .05 * Math.sin(t * 3); ctx.fillStyle = '#ffd27a'; ctx.beginPath(); ctx.arc(0, -62, 26, 0, TAU); ctx.fill(); ctx.restore();
    } else if (this.look === 'cart') {
      rrect(ctx, -22, -28, 44, 22, 3, '#5a5a66', 3); ellipse(ctx, -12, -4, 6, 6, '#3a3a44', 2.5); ellipse(ctx, 12, -4, 6, 6, '#3a3a44', 2.5);
      for (let i = 0; i < 4; i++) ellipse(ctx, -12 + i * 8, -30, 5, 4, '#2a2630', 1.5);
    } else { // boiler
      rrect(ctx, -18, -44, 36, 44, 12, '#6a7488', 3); for (const y of [-34, -20, -8]) line(ctx, -18, y, 18, y, 2.5, '#4a5262');
      for (let i = -1; i <= 1; i++) ellipse(ctx, i * 10, -27, 1.8, 1.8, '#c8d0dc', 0);
      ellipse(ctx, 0, -44, 8, 3, '#4a5262', 2);
      if (this.hot) { rrect(ctx, -8, -14, 16, 10, 2, Math.sin(t * 12) > 0 ? '#ff8a2a' : '#ffb040', 2); }
    }
  }
}
R.props.a3_crate = (scene, x, y, o) => new WoodCover(x, y, o);
R.props.a3_barrel = (scene, x, y, o) => new WoodCover(x, y, { ...o, look: 'barrel', r: 14, hp: 50 });
R.props.a3_sandbag = (scene, x, y, o) => new WoodCover(x, y, { ...o, look: 'sandbag', r: 18, hp: 140 });
R.props.a3_boiler = (scene, x, y, o) => new IronCover(x, y, o);
R.props.a3_girder = (scene, x, y, o) => new IronCover(x, y, { ...o, look: 'girder', r: 22 });
R.props.a3_lamp = (scene, x, y, o) => new IronCover(x, y, { ...o, look: 'lamp', r: 7 });
R.props.a3_coalcart = (scene, x, y, o) => new IronCover(x, y, { ...o, look: 'cart', r: 20 });
export function coverCluster(scene, x, y, n = 3, kinds = ['a3_crate', 'a3_crate', 'a3_barrel']) {
  const out = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 12; k++) {
      const a = rand() * TAU, d = 30 + rand() * 70, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      if (scene.map.walkBlocked(px, py) || scene.map.walkBlocked(px + 18, py) || scene.map.walkBlocked(px - 18, py)) continue;
      if (out.some(o => dist2(o.x, o.y, px, py) < 40 * 40)) continue;
      out.push(scene.spawnProp(kinds[i % kinds.length], px, py)); break;
    }
  }
  return out;
}

// ---------------------------------------------------------------- bounce rules
function bouncesFor(p) {
  const o = p.owner;
  if (p.kind !== 'bullet') return 0;
  if (o && o.team === 'player') {
    const w = p.a3w;
    if (w === 'revolver') return Math.min(2, 1 + (p.a3steam ? 1 : 0) + (tech('t3_geometry') ? 1 : 0));
    return 0; // shotgun pellets splatter, rifles go through
  }
  if (p.look === 'pebble' || p.a3noBounce) return 0;
  return 1;
}
function reflect(p, nx, ny) {
  const d = p.vx * nx + p.vy * ny; p.vx -= 2 * d * nx; p.vy -= 2 * d * ny; p.angle = Math.atan2(p.vy, p.vx);
}
function onBounce(p, scene, x, y) {
  p.a3b--; p.a3bounced = (p.a3bounced || 0) + 1; p.hitSet.clear(); p.traveled *= .6;
  G.fx('sparks', scene, x, y - 16, { n: 6, angle: p.angle });
  G.sfx('block', { vol: .35, pitch: 1.7 + rand() * .3 });
  if (p.owner?.team === 'player') { p.dmg *= p.a3trick ? 1 : 1.5; p.poise = (p.poise || 0) * (p.a3trick ? 1 : 2); p.a3trick = true; p.color = '#ffe07a'; }
}
const origUpdate = Projectile.prototype.update;
Projectile.prototype.update = function (dt, scene) {
  if (!scene || !(isA3() || scene.a3ironZones || scene.a3allIron)) return origUpdate.call(this, dt, scene);
  if (this.a3b == null) {
    const o = this.owner;
    if (o?.team === 'player' && o.weaponId) { this.a3w = o.weaponId; this.a3steam = o.state === 'fan' && o.a3steam; if (o.a3qd > 0 && !o.a3qdUsed) { this.dmg *= 1.5; o.a3qdUsed = true; this.a3qd = true; } bus.emit('a3:shot', { p: this, owner: o }); }
    this.a3b = bouncesFor(this);
  }
  const nx = this.x + this.vx * dt, ny = this.y + this.vy * dt, L = Math.hypot(nx - this.x, ny - this.y);
  const n = Math.max(1, Math.ceil(L / 8)); let px = this.x, py = this.y;
  const covers = scene._a3covers || (scene._a3covers = []);
  if (scene._a3coverT !== scene.time) { scene._a3coverT = scene.time; covers.length = 0; for (const e of scene.entities) if (!e.dead && e.tags.has('a3_iron')) covers.push(e); }
  for (let i = 1; i <= n; i++) {
    const x = this.x + (nx - this.x) * i / n, y = this.y + (ny - this.y) * i / n;
    // iron props
    for (const c of covers) {
      if (dist2(c.x, c.y, x, y) > (c.r + 3) ** 2) continue;
      if (this.a3b > 0) {
        let ux = x - c.x, uy = y - c.y; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l;
        if (this.vx * ux + this.vy * uy < 0) reflect(this, ux, uy);
        this.x = c.x + ux * (c.r + 4); this.y = c.y + uy * (c.r + 4); onBounce(this, scene, this.x, this.y);
        return origUpdate.call(this, dt * (1 - i / n), scene);
      }
      this.x = x; this.y = y; G.fx('sparks', scene, x, y - 16, { n: 4 }); G.sfx('block', { vol: .2, pitch: 1.4 }); this.expire(scene, true); return;
    }
    if (scene.map.shotBlocked(x, y)) {
      if (this.a3b > 0 && ironAt(scene, x, y)) {
        const T = TILE, ptx = Math.floor(px / T), pty = Math.floor(py / T), tx = Math.floor(x / T), ty = Math.floor(y / T);
        let fx = false, fy = false;
        if (tx !== ptx && ty === pty) fx = true; else if (ty !== pty && tx === ptx) fy = true;
        else { fx = scene.map.shotBlocked(x, py); fy = scene.map.shotBlocked(px, y); if (!fx && !fy) fx = fy = true; }
        if (fx) this.vx = -this.vx; if (fy) this.vy = -this.vy; this.angle = Math.atan2(this.vy, this.vx);
        this.x = px; this.y = py; onBounce(this, scene, px, py);
        return origUpdate.call(this, dt * (1 - i / n), scene);
      }
      break;
    }
    px = x; py = y;
  }
  return origUpdate.call(this, dt, scene);
};

// Trick Shot feedback
onA3('hit', ({ scene, target, spec, res }) => {
  const pr = spec?.projectile; if (!pr || !res?.hit || !isA3()) return;
  if (target?.tags?.has('a3_cover')) return;
  if (pr.a3trick && pr.owner?.team === 'player' && target.team !== 'player') {
    scene.floatText(target.x, target.y - 64, 'TRICK SHOT!', '#ffe07a', 20, 1.1);
    G.hitstop(.083); G.slowmo(.6, .25); G.sfx('ui_click', { pitch: 2 });
    bus.emit('a3:trick', { target });
    hughSay(pick(['Technically I didn\'t shoot you. The wall did. I\'ll be speaking to the wall.', 'The wall and I are a team now.', 'Geometry: undefeated.', 'Bank shot. Like a bank, but faster.']), 8, 'trick');
    const s = G.state.a3; s.tricks = (s.tricks || 0) + 1;
  }
  if (pr.a3qd && pr.owner?.team === 'player') scene.floatText(target.x + 14, target.y - 48, '★ QUICKDRAW', '#ffc53d', 14, .9);
  if (pr.a3trick && target.team === 'player') hughSay('Iron is impartial. I\'ve noticed.', 12, 'enemytrick');
});

// ---------------------------------------------------------------- Courtesy Line + iron overlay
function trace(scene, x, y, a, range, bounces) {
  const pts = [{ x, y }]; let vx = Math.cos(a), vy = Math.sin(a), d = 0, px = x, py = y, hit = null;
  const covers = scene.entities.filter(e => !e.dead && (e.tags.has('a3_iron') || e.tags.has('a3_cover')));
  const foes = scene.entities.filter(e => !e.dead && e.team === 'enemy' && e.hp > 0);
  while (d < range) {
    const step = 8, cx = px + vx * step, cy = py + vy * step; d += step;
    let stop = false;
    for (const c of covers) if (dist2(c.x, c.y, cx, cy) < (c.r + 2) ** 2) {
      if (c.tags.has('a3_iron') && bounces > 0) { let ux = cx - c.x, uy = cy - c.y; const l = Math.hypot(ux, uy) || 1; ux /= l; uy /= l; const dd = vx * ux + vy * uy; if (dd < 0) { vx -= 2 * dd * ux; vy -= 2 * dd * uy; } bounces--; pts.push({ x: px, y: py, b: true }); }
      else { stop = true; } break;
    }
    if (stop) { pts.push({ x: cx, y: cy, end: 'block' }); return pts; }
    for (const f of foes) if (dist2(f.x, f.y, cx, cy) < (f.r + 2) ** 2) { pts.push({ x: cx, y: cy, end: 'foe', bounced: pts.some(q => q.b) }); return pts; }
    if (scene.map.shotBlocked(cx, cy)) {
      if (bounces > 0 && ironAt(scene, cx, cy)) {
        const fx = scene.map.shotBlocked(cx, py), fy = scene.map.shotBlocked(px, cy);
        if (fx || (!fx && !fy)) vx = -vx; if (fy || (!fx && !fy)) vy = -vy; bounces--; pts.push({ x: px, y: py, b: true }); continue;
      }
      pts.push({ x: cx, y: cy, end: 'wall' }); return pts;
    }
    px = cx; py = cy;
  }
  pts.push({ x: px, y: py, end: 'range' }); return pts;
}
R.systems.push({
  id: 'a3_ricochet',
  update(dt, scene) { const p = scene.player; if (!p) return; if (p.aiming) p.a3aimT = (p.a3aimT || 0) + dt; else p.a3aimT = 0; },
  drawGround(ctx, scene) {
    if (!scene.a3ironZones && !scene.a3allIron) return;
    const g = ironGrid(scene), m = scene.map, v = scene.view();
    const x0 = Math.max(0, Math.floor(v.x0 / TILE)), x1 = Math.min(m.w - 1, Math.ceil(v.x1 / TILE)), y0 = Math.max(0, Math.floor(v.y0 / TILE)), y1 = Math.min(m.h - 1, Math.ceil(v.y1 / TILE));
    ctx.save();
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!g[ty * m.w + tx]) continue;
      const X = tx * TILE, Y = ty * TILE;
      ctx.fillStyle = '#5a6272'; ctx.fillRect(X + 1, Y + 1, TILE - 2, TILE - 2);
      ctx.fillStyle = '#6e788c'; ctx.fillRect(X + 3, Y + 3, TILE - 6, 6);
      ctx.fillStyle = '#c8d0dc'; for (const [a, b] of [[6, 6], [TILE - 7, 6], [6, TILE - 7], [TILE - 7, TILE - 7]]) ctx.fillRect(X + a - 1.5, Y + b - 1.5, 3, 3);
      ctx.strokeStyle = 'rgba(27,20,38,.6)'; ctx.lineWidth = 2; ctx.strokeRect(X + 1, Y + 1, TILE - 2, TILE - 2);
    }
    ctx.restore();
  },
  drawWorld(ctx, scene) {
    const p = scene.player; if (!p || !isA3() || p.dying) return;
    if (!p.aiming || p.weaponId !== 'revolver' || (p.a3aimT || 0) < .133) return;
    const b = 1 + (tech('t3_geometry') ? 1 : 0);
    const mx = p.x + Math.cos(p.aim) * 22, my = p.y + Math.sin(p.aim) * 22;
    const pts = trace(scene, mx, my, p.aim, 560, b);
    ctx.save(); ctx.setLineDash([6, 6]); ctx.lineDashOffset = -scene.time * 30; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(27,20,38,.5)'; ctx.lineWidth = 5; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y - 16) : ctx.moveTo(q.x, q.y - 16)); ctx.stroke();
    ctx.strokeStyle = TEAL; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]);
    for (const q of pts) if (q.b) { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(q.x, q.y - 16, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); }
    const e = pts[pts.length - 1];
    if (e.end === 'foe') { ctx.strokeStyle = e.bounced ? '#ffe07a' : TEAL; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y - 16, 10 + Math.sin(scene.time * 12) * 2, 0, TAU); ctx.stroke(); if (e.bounced) { ctx.font = "900 11px Nunito"; ctx.textAlign = 'center'; ctx.fillStyle = '#ffe07a'; ctx.fillText('TRICK', e.x, e.y - 34); } }
    ctx.restore();
  },
});
onA3('weapon:gained', ({ id }) => { if (id === 'revolver' && isA3()) tutorial('ricochet', 'Steel walls (riveted) bounce bullets, both ways. Hold RMB to aim: the dotted Courtesy Line shows the bounce. Bank shots = TRICK SHOTS.', 6000); });
