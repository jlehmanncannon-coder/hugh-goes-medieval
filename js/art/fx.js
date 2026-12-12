// FX: every R.fx key from CONTRACTS.md. Particles are pushed into scene.particles, ground marks into scene.decals.
// Call through G.fx(key, scene, x, y, opts).
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { INK, GOLD, TAU, shade, starPath, rgba } from './kit.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[(Math.random() * a.length) | 0];
const MAX_PARTICLES = 1100;

function P(scene, o) {
  if (!scene?.particles || scene.particles.length > MAX_PARTICLES) return null;
  o.max = o.max ?? o.life; scene.particles.push(o); return o;
}
function D(scene, o) { if (!scene?.decals) return; o.fade = o.fade ?? 3; scene.decals.push(o); }
const age = p => p.max - p.life;            // seconds since spawn
const fwd = (t) => 1 - t;                    // progress 0..1

// ---------- particle drawers ----------
function dDot(ctx, p, t) { const s = p.size * (p.shrink === false ? 1 : (.35 + .65 * t)); ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); if (p.ink) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, s + 1.6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); } ctx.fillStyle = p.color; ctx.fill(); }
function dDrop(ctx, p, t) { // droplet stretched along velocity
  const s = p.size * (.4 + .6 * t), sp = Math.hypot(p.vx, p.vy - (p.vz || 0)); const a = Math.atan2(p.vy - (p.vz || 0), p.vx);
  ctx.rotate(a); const st = 1 + Math.min(1.6, sp / 220);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, s * st + 1.5, s + 1.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = p.color; ctx.beginPath(); ctx.ellipse(0, 0, s * st, s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(s * st * .3, -s * .35, s * .3, 0, TAU); ctx.fill();
}
function dStreak(ctx, p, t) { // spark streak
  const l = Math.min(22, Math.hypot(p.vx, p.vy) * .035) + 2; const a = Math.atan2(p.vy, p.vx);
  ctx.rotate(a); ctx.lineCap = 'round';
  ctx.strokeStyle = p.color2 || '#ff9a2a'; ctx.lineWidth = p.size + 2; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(0, 0); ctx.stroke();
  ctx.strokeStyle = p.color || '#fff6b0'; ctx.lineWidth = p.size; ctx.beginPath(); ctx.moveTo(-l * .7, 0); ctx.lineTo(0, 0); ctx.stroke();
}
function dStar(ctx, p, t) {
  const r = p.size * (p.grow ? (1.2 - t * .4) : (.5 + .5 * t)); ctx.rotate((p.rot || 0) + age(p) * (p.spin || 6));
  starPath(ctx, 0, 0, r, p.points || 5, p.inner || .45); ctx.fillStyle = p.color || GOLD; ctx.fill();
  if (p.ink !== false) { ctx.lineWidth = 1.8; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function dCloud(ctx, p, t) { // cartoon smoke puff, grows then shrinks
  const k = fwd(t); const r = p.size * (k < .25 ? .5 + k * 2 : 1 - (k - .25) * .55);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, r + 2.5, 0, TAU); ctx.fill();
  ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.fillStyle = p.hi || 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(-r * .3, -r * .32, r * .38, 0, TAU); ctx.fill();
}
function dSoftCloud(ctx, p, t) { // un-outlined smoke for big plumes
  const k = fwd(t); const r = p.size * (.6 + k * .8);
  ctx.globalAlpha *= p.alpha ?? .7; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
}
function dRing(ctx, p, t) {
  const k = 1 - (1 - fwd(t)) ** 3; const r = p.r0 + (p.r1 - p.r0) * k;
  ctx.scale(1, p.squash ?? .55);
  if (p.ink !== false) { ctx.strokeStyle = INK; ctx.lineWidth = (p.w || 6) * t + 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); }
  ctx.strokeStyle = p.color || '#fff'; ctx.lineWidth = Math.max(.5, (p.w || 6) * t); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
}
function dFlash(ctx, p, t) {
  const r = p.size * (.6 + fwd(t) * .6);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, p.color || 'rgba(255,255,230,1)'); g.addColorStop(.4, p.color2 || 'rgba(255,200,80,.6)'); g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
}
function dBurst(ctx, p, t) { // spiky impact starburst (hit flash / parry)
  const r = p.size * (.7 + fwd(t) * .5); ctx.rotate(p.rot || 0);
  starPath(ctx, 0, 0, r, p.points || 8, p.inner || .35);
  ctx.fillStyle = p.color || '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = p.edge || INK; ctx.lineJoin = 'round'; ctx.stroke();
  if (p.core) { starPath(ctx, 0, 0, r * .5, p.points || 8, .4); ctx.fillStyle = p.core; ctx.fill(); }
}
function dCoin(ctx, p, t) {
  const sp = Math.cos(age(p) * (p.spin || 14)); const w = Math.max(1.2, Math.abs(sp) * 5.5);
  if (p.life < .35) ctx.globalAlpha = p.life / .35;
  ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.beginPath(); ctx.ellipse(0, p.z || 0, 5, 2, 0, 0, TAU); ctx.fill(); // shadow (ctx is lifted by z)
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, w + 1.8, 7.3, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = sp > 0 ? GOLD : '#e0a020'; ctx.beginPath(); ctx.ellipse(0, 0, w, 5.5, 0, 0, TAU); ctx.fill();
  if (w > 3) { ctx.fillStyle = '#fff3b0'; ctx.fillRect(-w * .35, -3, 1.6, 4); }
  // magnet toward the player after landing
  const pl = p.scene?.player; if (pl && age(p) > .55 && !pl.dead) { const k = Math.min(1, (age(p) - .55) * .25); p.x += (pl.x - p.x) * k; p.y += (pl.y - p.y) * k; }
}
function dFlame(ctx, p, t) {
  const s = p.size * (.3 + .7 * t) * (1 + Math.sin(age(p) * 30 + p.seed) * .08);
  const col = t > .6 ? '#fff3a0' : t > .35 ? '#ffb02a' : t > .15 ? '#ff5a2a' : '#8a3a3a';
  ctx.fillStyle = INK; ctx.beginPath(); ctx.moveTo(0, -s * 2.1); ctx.quadraticCurveTo(s * 1.35, -s * .2, 0, s * 1.15); ctx.quadraticCurveTo(-s * 1.35, -s * .2, 0, -s * 2.1); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -s * 1.7); ctx.quadraticCurveTo(s, -s * .2, 0, s * .8); ctx.quadraticCurveTo(-s, -s * .2, 0, -s * 1.7); ctx.fill();
  if (t > .45) { ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.ellipse(0, 0, s * .35, s * .5, 0, 0, TAU); ctx.fill(); }
}
function dPlus(ctx, p, t) {
  const s = p.size * (.6 + .4 * t); ctx.rotate(Math.sin(age(p) * 6) * .2);
  ctx.fillStyle = INK; ctx.fillRect(-s - 1.5, -s / 3 - 1.5, s * 2 + 3, s / 1.5 + 3); ctx.fillRect(-s / 3 - 1.5, -s - 1.5, s / 1.5 + 3, s * 2 + 3);
  ctx.fillStyle = p.color; ctx.fillRect(-s, -s / 3, s * 2, s / 1.5); ctx.fillRect(-s / 3, -s, s / 1.5, s * 2);
}
function dChunk(ctx, p, t) { // debris chunk tumbling
  ctx.rotate(age(p) * (p.spin || 8)); const s = p.size;
  ctx.beginPath(); ctx.moveTo(-s, -s * .6); ctx.lineTo(s * .8, -s); ctx.lineTo(s, s * .7); ctx.lineTo(-s * .6, s); ctx.closePath();
  ctx.fillStyle = p.color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
}
function dSlash(ctx, p, t) {
  const k = Math.min(1, fwd(t) * 2.6), e = 1 - (1 - k) ** 2;
  const a0 = p.angle - p.arc / 2 * p.dir, span = p.arc * e * p.dir;
  const tail = Math.max(0, fwd(t) - .35) / .65; // tail catches up -> crescent thins out
  const N = 16, r = p.r, w = p.w * (1 - tail * .6);
  const pts = [];
  for (let i = 0; i <= N; i++) { const u = i / N; const ue = tail + (1 - tail) * u; const a = a0 + span * ue; const th = w * Math.sin(Math.PI * (.06 + .86 * Math.pow(u, 2.4))); pts.push([a, th]); }
  ctx.scale(1, .78); // ground perspective
  ctx.beginPath();
  for (const [a, th] of pts) ctx.lineTo(Math.cos(a) * (r + th * .5), Math.sin(a) * (r + th * .5));
  for (let i = pts.length - 1; i >= 0; i--) { const [a, th] = pts[i]; ctx.lineTo(Math.cos(a) * (r - th * .5), Math.sin(a) * (r - th * .5)); }
  ctx.closePath();
  ctx.fillStyle = p.color2; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  // inner bright core
  ctx.beginPath();
  for (const [a, th] of pts) ctx.lineTo(Math.cos(a) * (r + th * .15), Math.sin(a) * (r + th * .15));
  for (let i = pts.length - 1; i >= 0; i--) { const [a, th] = pts[i]; ctx.lineTo(Math.cos(a) * (r - th * .25), Math.sin(a) * (r - th * .25)); }
  ctx.fillStyle = p.color; ctx.fill();
}
function dGhost(ctx, p, t) { // dodge afterimage: snapshot the sprite into a tinted offscreen canvas once
  const e = p.e;
  if (!p.img) {
    if (age(p) < p.delay) { ctx.globalAlpha = 0; return; }
    const c = document.createElement('canvas'); c.width = 96; c.height = 112; const g = c.getContext('2d'); g.translate(48, 100);
    const fn = e && e.sprite && R.art[e.sprite];
    if (fn) { const snap = Object.assign(Object.create(Object.getPrototypeOf(e)), e, { flash: 0, telegraph: 0, staggerT: 0 }); try { fn(g, snap, e.animT || 0, p.scene); } catch { } }
    else { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(0, -18, 12, 20, 0, 0, TAU); g.fill(); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(p.color, .6); g.fillRect(0, 0, 96, 112);
    p.img = c; if (e) { p.x = e.x; p.y = e.y - (e.z || 0); }
    return;
  }
  ctx.globalAlpha *= .5 * t; ctx.drawImage(p.img, -48, -100);
}
function dRays(ctx, p, t) { // rotating light rays (level up)
  ctx.globalCompositeOperation = 'lighter'; ctx.rotate(age(p) * .8); const n = 12, r = p.size * (.6 + fwd(t) * .6);
  ctx.fillStyle = rgba(p.color || GOLD, .35 * t);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a - .09) * r, Math.sin(a - .09) * r); ctx.lineTo(Math.cos(a + .09) * r, Math.sin(a + .09) * r); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
}
function dColumn(ctx, p, t) {
  ctx.globalCompositeOperation = 'lighter'; const w = p.size * t;
  const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgba(255,200,60,0)'); g.addColorStop(.5, rgba(p.color || GOLD, .55)); g.addColorStop(1, 'rgba(255,200,60,0)');
  ctx.fillStyle = g; ctx.fillRect(-w, -p.h, w * 2, p.h); ctx.globalCompositeOperation = 'source-over';
}

// ---------- decals ----------
function splatDecal(scene, x, y, color, size = 10, seed = Math.random() * 99) {
  const blobs = []; for (let i = 0; i < 5; i++) blobs.push([rnd(-size, size), rnd(-size, size) * .5, rnd(size * .25, size * .55)]);
  D(scene, { x, y, life: 14, fade: 4, draw(ctx) { ctx.fillStyle = shade(color, -.25); for (const [bx, by, br] of blobs) { ctx.beginPath(); ctx.ellipse(bx, by, br, br * .6, 0, 0, TAU); ctx.fill(); } ctx.fillStyle = color; for (const [bx, by, br] of blobs) { ctx.beginPath(); ctx.ellipse(bx - 1, by - 1, br * .7, br * .4, 0, 0, TAU); ctx.fill(); } } });
}
function scorchDecal(scene, x, y, r) {
  const n = 9, pts = []; for (let i = 0; i < n; i++) pts.push(r * rnd(.75, 1.15));
  D(scene, { x, y, life: 22, fade: 5, draw(ctx) {
    ctx.scale(1, .6); ctx.fillStyle = 'rgba(20,12,24,.5)'; ctx.beginPath(); pts.forEach((rr, i) => { const a = i / n * TAU; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(20,12,24,.45)'; ctx.beginPath(); ctx.arc(0, 0, r * .5, 0, TAU); ctx.fill();
    for (let i = 0; i < n; i++) { const a = i / n * TAU + .3; ctx.fillStyle = 'rgba(20,12,24,.35)'; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2, r * .12, r * .06, a, 0, TAU); ctx.fill(); }
  } });
}

// ---------- building blocks ----------
function flash(scene, x, y, size = 30, color, color2, life = .1) { return P(scene, { x, y, vx: 0, vy: 0, life, size, color, color2, draw: dFlash, top: true, fade: false }); }
function burst(scene, x, y, size = 16, opts = {}) { return P(scene, { x, y, vx: 0, vy: 0, life: opts.life || .11, size, rot: Math.random() * TAU, draw: dBurst, top: true, fade: false, ...opts }); }
function ring(scene, x, y, r0, r1, color = '#fff', life = .35, w = 6, opts = {}) { return P(scene, { x, y, vx: 0, vy: 0, life, r0, r1, color, w, draw: dRing, top: opts.top ?? false, ...opts }); }
function sparkSpray(scene, x, y, angle, n, spread = 1.2, speed = [200, 480], color = '#fff6b0', color2 = '#ff9a2a', z = 0) {
  for (let i = 0; i < n; i++) { const a = (angle ?? Math.random() * TAU) + rnd(-spread, spread) * (angle == null ? Math.PI : 1); const s = rnd(...speed); P(scene, { x, y, z, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rnd(.12, .3), size: rnd(1.6, 2.8), color, color2, drag: 7, grav: 300, draw: dStreak, top: true }); }
}
function droplets(scene, x, y, angle, n, color, size = [2.2, 4], speed = [80, 230], z = 12) {
  for (let i = 0; i < n; i++) { const a = (angle ?? Math.random() * TAU) + rnd(-.9, .9) * (angle == null ? Math.PI : 1); const s = rnd(...speed); P(scene, { x, y: y + 6, z, vz: rnd(80, 220), gz: 700, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7, life: rnd(.45, .8), size: rnd(...size), color, drag: 1.5, draw: dDrop }); }
}
function stars(scene, x, y, n, color = GOLD, size = 5, speed = 120) {
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + rnd(-1.3, 1.3); P(scene, { x, y, vx: Math.cos(a) * rnd(speed * .5, speed), vy: Math.sin(a) * rnd(speed * .5, speed), life: rnd(.5, .8), size: rnd(size * .7, size), color, rot: Math.random() * 3, spin: rnd(-9, 9), drag: 3, grav: 120, draw: dStar, top: true }); }
}
function clouds(scene, x, y, n, size, color = '#f2ecf4', spread = 1, speed = 70, life = [.45, .8], opts = {}) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = rnd(speed * .3, speed); P(scene, { x: x + Math.cos(a) * size * .4 * spread, y: y + Math.sin(a) * size * .25 * spread, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6 - rnd(5, 25), life: rnd(...life), size: rnd(size * .55, size), color, drag: 3.5, draw: dCloud, ...opts }); }
}
function dustBits(scene, x, y, n = 5, color = '#d9c39a', size = 6, angle, speed = 60) {
  for (let i = 0; i < n; i++) { const a = angle != null ? angle + rnd(-.8, .8) : Math.random() * TAU; const s = rnd(speed * .3, speed); P(scene, { x: x + rnd(-4, 4), y: y + rnd(-2, 2), vx: Math.cos(a) * s, vy: Math.sin(a) * s * .5 - 6, life: rnd(.3, .55), size: rnd(size * .6, size), color, hi: 'rgba(255,255,255,.3)', drag: 4, draw: dCloud }); }
}

// ---------- the R.fx table ----------
const KIND_SPARK = { fire: ['#fff3a0', '#ff5a2a'], laser: ['#ffd0d6', '#ff3a5a'], plasma: ['#f4d8ff', '#b04aff'], bullet: ['#ffffff', '#ffc53d'], explosion: ['#fff3a0', '#ff7a2a'], goo: ['#e8c8ff', '#8a3ab8'] };

function blood(scene, x, y, o = {}) {
  const col = o.color || '#e0364c', n = Math.min(o.n || 8, 22);
  droplets(scene, x, y, o.angle, n, col);
  stars(scene, x, y - 4, Math.max(1, Math.round(n / 6)), '#fff3a0', 4.5, 110);
  if (Math.random() < .7) splatDecal(scene, x + Math.cos(o.angle || 0) * 14, y + 8 + Math.sin(o.angle || 0) * 8, col, 7 + n * .4);
}
R.fx.blood = blood;

R.fx.hit = (scene, x, y, o = {}) => {
  const kind = o.kind || 'blunt';
  burst(scene, x, y - 4, o.n > 12 ? 24 : 17, { color: '#fff', core: o.n > 12 ? GOLD : '#fff3a0', points: kind === 'blunt' ? 6 : 8 });
  const sc = KIND_SPARK[kind]; if (sc) sparkSpray(scene, x, y, o.angle, 5, .8, [160, 380], sc[0], sc[1]);
  if (kind === 'fire') R.fx.fire(scene, x, y, { n: 4, r: 10 });
  if (kind === 'blunt' || kind === 'explosion') ring(scene, x, y + 6, 4, 26, '#fff', .2, 5);
  blood(scene, x, y, o);
};

R.fx.sparks = (scene, x, y, o = {}) => { // robots: sparks + oil
  const n = Math.min(o.n || 8, 22);
  burst(scene, x, y - 4, n > 12 ? 20 : 14, { color: '#fff9d0', core: '#ffc53d', points: 6 });
  sparkSpray(scene, x, y, o.angle, n + 2, .9, [180, 520]);
  droplets(scene, x, y, o.angle, Math.ceil(n / 3), o.color || '#2a2433', [2, 3.4]);
  P(scene, { x, y, vx: rnd(-10, 10), vy: -30, life: .6, size: 8, color: '#5a5266', drag: 2, draw: dCloud });
  if (Math.random() < .5) splatDecal(scene, x, y + 10, '#241e2c', 6);
};

R.fx.goo = (scene, x, y, o = {}) => { // the Swarm: purple goo
  const col = o.color || '#9a3ab8', n = Math.min(o.n || 8, 22);
  burst(scene, x, y - 4, 14, { color: '#f0d8ff', edge: '#3a1450', points: 7 });
  droplets(scene, x, y, o.angle, n, col, [2.6, 5], [70, 210]);
  for (let i = 0; i < 3; i++) P(scene, { x: x + rnd(-6, 6), y: y + rnd(-6, 6), vx: rnd(-40, 40), vy: rnd(-40, 10), life: .5, size: rnd(3, 6), color: '#c86aff', ink: true, drag: 3, draw: dDot });
  if (Math.random() < .8) splatDecal(scene, x, y + 8, col, 9 + n * .4);
  const sc = KIND_SPARK[o.kind]; if (sc && o.kind !== 'goo') sparkSpray(scene, x, y, o.angle, 3, .8, [160, 320], sc[0], sc[1]);
};

R.fx.dust = (scene, x, y, o = {}) => dustBits(scene, x, y, Math.min(o.n || 5, 14), o.color || '#d9c39a', o.size || 6, o.angle, o.speed || 60);

R.fx.poof = (scene, x, y, o = {}) => { // cartoon death poof
  const s = Math.max(10, o.size || 14);
  burst(scene, x, y - s, s * 1.4, { color: '#fff', points: 10, inner: .5, life: .09 });
  clouds(scene, x, y - s * .8, 7 + (s > 30 ? 4 : 0), s * .95, '#f2ecf4', 1.2, 60 + s * 2, [.5, .85]);
  clouds(scene, x, y - s * .8, 3, s * .7, o.color ? shade(o.color, .45) : '#d8cfe0', 1, 40, [.4, .7]);
  stars(scene, x, y - s * 1.2, 3, GOLD, 6, 150);
  ring(scene, x, y, s * .5, s * 2.2, '#fff', .3, 5);
};

R.fx.coins = (scene, x, y, o = {}) => {
  const n = Math.min(Math.round(o.n || 8), 24);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = rnd(30, 120); P(scene, { scene, x, y, z: 10, vz: rnd(200, 340), gz: 800, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6, life: rnd(1.3, 1.7), size: 5, spin: rnd(10, 18), drag: 1.2, draw: dCoin, fade: false }); }
  if (o.sound !== false) G.sfx('coin', { n });
};

R.fx.impact = (scene, x, y, o = {}) => {
  const sc = KIND_SPARK[o.kind] || ['#fff6b0', '#ffb03a'];
  const glow = o.kind === 'laser' || o.kind === 'plasma';
  burst(scene, x, y, glow ? 12 : 10, { color: glow ? sc[0] : '#fff', edge: glow ? sc[1] : INK, points: 6 });
  if (glow) flash(scene, x, y, 22, sc[0], sc[1], .12);
  sparkSpray(scene, x, y, o.angle, glow ? 6 : 4, .9, [120, 300], sc[0], sc[1]);
  if (!glow) { for (let i = 0; i < 3; i++) { const a = (o.angle ?? 0) + rnd(-1, 1); P(scene, { x, y, z: 4, vz: rnd(60, 160), gz: 600, vx: Math.cos(a) * rnd(40, 120), vy: Math.sin(a) * rnd(40, 120) * .6, life: .5, size: rnd(1.5, 2.8), color: '#8a7a6a', spin: 12, draw: dChunk }); } dustBits(scene, x, y, 2, '#cfc0a4', 5); }
};

R.fx.muzzle = (scene, x, y, o = {}) => {
  const a = o.angle || 0, big = o.big || o.size > 1;
  const c1 = o.color || '#fff6c0', c2 = o.color2 || '#ffb02a';
  P(scene, { x, y, vx: 0, vy: 0, life: .07, size: big ? 20 : 13, draw(ctx, p, t) {
    ctx.rotate(a); const s = p.size;
    ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(s * .4, -s * .55); ctx.lineTo(s * .7, -s * .2); ctx.lineTo(s * 1.9, 0); ctx.lineTo(s * .7, s * .2); ctx.lineTo(s * .4, s * .55); ctx.closePath();
    ctx.fillStyle = c2; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(s * .55, 0, s * .6, s * .22, 0, 0, TAU); ctx.fillStyle = c1; ctx.fill();
  }, top: true, fade: false });
  flash(scene, x, y, big ? 40 : 26, c1, c2, .07);
  for (let i = 0; i < (big ? 3 : 2); i++) P(scene, { x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 10, vx: Math.cos(a) * rnd(30, 80), vy: Math.sin(a) * rnd(30, 80) - 15, life: rnd(.35, .6), size: rnd(4, big ? 9 : 6), color: '#e8e2ec', drag: 4, draw: dCloud });
  if (big) sparkSpray(scene, x, y, a, 4, .35, [300, 500], c1, c2);
};

R.fx.explosion = (scene, x, y, o = {}) => {
  const r = Math.max(24, Math.min(o.r || 60, 220)), k = r / 60;
  flash(scene, x, y - 10, r * 1.7, 'rgba(255,255,235,1)', 'rgba(255,170,60,.7)', .15);
  burst(scene, x, y - 10, r * .75, { color: '#fff7d0', core: '#ffc53d', points: 12, inner: .5, life: .09 });
  ring(scene, x, y, r * .3, r * 1.35, '#fff', .4, 8);
  ring(scene, x, y, r * .2, r * 1.05, '#ffb03a', .3, 5, { ink: false });
  const nf = Math.round(6 + 4 * k);
  for (let i = 0; i < nf; i++) { const a = Math.random() * TAU, s = rnd(40, 140) * k; P(scene, { x, y: y - 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6 - rnd(20, 60), life: rnd(.35, .6), size: rnd(10, 18) * Math.sqrt(k), color: pick(['#ffb02a', '#ff7a2a', '#ffd24a']), hi: 'rgba(255,255,220,.6)', drag: 4, draw: dCloud, top: true }); }
  for (let i = 0; i < Math.round(5 + 3 * k); i++) { const a = Math.random() * TAU, s = rnd(20, 70) * k; P(scene, { x: x + Math.cos(a) * r * .3, y: y - 10 + Math.sin(a) * r * .2, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .5 - rnd(25, 55), life: rnd(.9, 1.5), size: rnd(12, 22) * Math.sqrt(k), color: pick(['#4a4252', '#5a5266', '#6a6276']), hi: 'rgba(255,255,255,.12)', drag: 2, draw: dCloud }); }
  for (let i = 0; i < Math.round(6 + 3 * k); i++) { const a = Math.random() * TAU, s = rnd(80, 260) * Math.sqrt(k); P(scene, { x, y, z: 8, vz: rnd(150, 380), gz: 700, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6, life: rnd(.7, 1.1), size: rnd(2.5, 5), color: pick(['#5a4a3a', '#7a6a5a', '#3a3440']), spin: rnd(-14, 14), drag: 1, draw: dChunk }); }
  sparkSpray(scene, x, y - 10, null, Math.round(8 * Math.sqrt(k)), 1, [200, 520], '#fff3a0', '#ff7a2a');
  scorchDecal(scene, x, y, r * .55);
};

R.fx.fire = (scene, x, y, o = {}) => {
  const n = Math.min(o.n || 6, 16), r = o.r || 12;
  for (let i = 0; i < n; i++) P(scene, { x: x + rnd(-r, r), y: y + rnd(-r, r) * .5, vx: rnd(-12, 12), vy: rnd(-70, -35), life: rnd(.35, .7), size: rnd(4, 8) * (o.scale || 1), seed: Math.random() * 9, drag: 1, draw: dFlame });
  if (Math.random() < .35) P(scene, { x: x + rnd(-r, r), y: y - 14, vx: rnd(-8, 8), vy: -40, life: .9, size: rnd(5, 8), color: '#5a5266', drag: 1.5, draw: dCloud });
  if (Math.random() < .5) P(scene, { x: x + rnd(-r, r), y, vx: rnd(-30, 30), vy: rnd(-120, -60), life: .6, size: 1.6, color: '#ffe066', color2: '#ff5a2a', drag: 2, draw: dStreak });
};

R.fx.smoke = (scene, x, y, o = {}) => {
  const n = Math.min(o.n || 4, 14);
  for (let i = 0; i < n; i++) P(scene, { x: x + rnd(-8, 8), y: y + rnd(-4, 4), vx: rnd(-15, 15) + (o.wind || 0), vy: rnd(-45, -20), life: rnd(.9, 1.6), size: rnd(6, 12) * (o.scale || 1), color: o.color || pick(['#8a8296', '#9a92a6', '#7a7286']), hi: 'rgba(255,255,255,.2)', drag: 1.2, draw: dCloud });
};

R.fx.heal = (scene, x, y, o = {}) => {
  const r = o.r || 18;
  ring(scene, x, y, 6, r * 2, '#7dff9a', .45, 5);
  for (let i = 0; i < 8; i++) P(scene, { x: x + rnd(-r, r), y: y - rnd(0, 30), vx: rnd(-10, 10), vy: rnd(-90, -50), life: rnd(.6, 1), size: rnd(3.5, 6), color: '#5aff8a', drag: 1.5, draw: dPlus, top: true });
  for (let i = 0; i < 8; i++) P(scene, { x: x + rnd(-r, r), y: y - rnd(0, 40), vx: rnd(-20, 20), vy: rnd(-60, -20), life: rnd(.4, .8), size: rnd(3, 5), color: '#e0fff0', points: 4, inner: .3, spin: 4, ink: false, drag: 2, draw: dStar, top: true });
};

R.fx.levelup = (scene, x, y, o = {}) => {
  const c = o.color || GOLD;
  P(scene, { x, y, vx: 0, vy: 0, life: 1.1, size: 26, h: 220, color: c, draw: dColumn, top: true });
  P(scene, { x, y: y - 24, vx: 0, vy: 0, life: 1, size: 110, color: c, draw: dRays, top: true });
  ring(scene, x, y, 10, 90, c, .7, 8, { top: true });
  ring(scene, x, y, 6, 60, '#fff', .5, 5, { top: true });
  flash(scene, x, y - 24, 70, '#fffbe0', c, .25);
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; P(scene, { x, y: y - 24, vx: Math.cos(a) * 190, vy: Math.sin(a) * 140 - 40, life: rnd(.7, 1), size: rnd(5, 8), color: i % 2 ? c : '#fff3b0', spin: 8, drag: 3.5, grav: 60, draw: dStar, top: true }); }
};

R.fx.slash = (scene, x, y, o = {}) => {
  const heavy = o.heavy;
  P(scene, { x, y, z: o.z ?? 14, vx: 0, vy: 0, life: o.life || (heavy ? .24 : .17), angle: o.angle || 0, arc: o.arc || 2.2, r: o.r || 38, w: o.w || (heavy ? 22 : 16), dir: o.dir || 1,
    color: o.color || '#ffffff', color2: o.color2 || (o.color ? shade(o.color, -.25) : '#bfe9ff'), draw: dSlash, top: true, fade: false });
};

R.fx.dodge = (scene, x, y, o = {}) => {
  const e = o.e || o.entity || null, col = o.color || '#2ec4b6';
  for (let i = 0; i < 3; i++) P(scene, { scene, e, x, y, vx: 0, vy: 0, life: .32 + i * .06, delay: i * .05, color: col, draw: dGhost, fade: false });
  dustBits(scene, x, y + 2, 4, '#d9c39a', 6, o.angle != null ? o.angle + Math.PI : undefined, 70);
};

R.fx.parry = (scene, x, y, o = {}) => {
  flash(scene, x, y, 60, '#ffffff', '#9ae8ff', .14);
  burst(scene, x, y, 30, { color: '#fff', core: '#7dffef', points: 10, inner: .3, life: .14 });
  ring(scene, x, y, 8, 70, '#ffc53d', .35, 7, { top: true, squash: .8 });
  ring(scene, x, y, 4, 46, '#fff', .25, 4, { top: true, squash: .8 });
  sparkSpray(scene, x, y, null, 14, 1, [260, 560], '#ffffff', '#7dffef');
  stars(scene, x, y, 3, '#fff3a0', 5, 160);
};

R.fx.shockwave = (scene, x, y, o = {}) => {
  const r = o.r || 80;
  ring(scene, x, y, r * .15, r, o.color || '#fff', o.life || .45, 7);
  ring(scene, x, y, r * .1, r * .7, '#d9c39a', (o.life || .45) * .8, 4, { ink: false });
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; dustBits(scene, x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .18, 1, '#d9c39a', 8, a, r * 1.4); }
};

// a few handy extras other modules may use
R.fx.splat = (scene, x, y, o = {}) => splatDecal(scene, x, y, o.color || '#e0364c', o.size || 10);
R.fx.scorch = (scene, x, y, o = {}) => scorchDecal(scene, x, y, o.r || 24);
R.fx.stars = (scene, x, y, o = {}) => stars(scene, x, y, o.n || 4, o.color || GOLD, o.size || 6, o.speed || 140);
R.fx.ring = (scene, x, y, o = {}) => ring(scene, x, y, o.r0 || 4, o.r || 40, o.color || '#fff', o.life || .35, o.w || 6, { top: true });
R.fx.flash = (scene, x, y, o = {}) => flash(scene, x, y, o.r || 40, o.color, o.color2, o.life || .12);
