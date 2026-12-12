// SWARM TIDE: hundreds of swarm drones simulated as packed data (struct-of-arrays), steered by a BFS flow field,
// separated with a spatial hash, drawn from a pre-rendered atlas. Synapse elites sync them into coordinated
// pounce waves; killing a Synapse turns its drones Feral. Drones LATCH onto Hugh instead of having hitboxes:
// each latched drone gnaws the Shield (then Hull) and slows him. Vent sheds all, dash sheds half, swings shed some.
// Every player hit (scene.hit is wrapped, age-6 only) also cuts through the Tide.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Actor } from '../../core/actor.js';
import { WorldScene } from '../../core/worldscene.js';
import { TILE } from '../../core/map.js';
import { clamp, dist, dist2, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { isA6, inA6Region, HUB, S7, wrap, INK, VIOLET, ACID } from './common.js';

const MAX = 512;
const ST = { FREE: 0, SYNC: 1, UNSYNC: 2, FERAL: 3, CROUCH: 4, LEAP: 5, LATCH: 6, DORMANT: 8, FLOAT: 9 };
const T = {
  n: 0, x: new Float32Array(MAX), y: new Float32Array(MAX), vx: new Float32Array(MAX), vy: new Float32Array(MAX),
  hp: new Float32Array(MAX), st: new Uint8Array(MAX), t: new Float32Array(MAX), seed: new Float32Array(MAX),
  owner: new Int16Array(MAX), flash: new Float32Array(MAX), face: new Int8Array(MAX), feral: new Float32Array(MAX),
  cd: new Float32Array(MAX), lx: new Float32Array(MAX), ly: new Float32Array(MAX), slot: new Int8Array(MAX), hx: new Float32Array(MAX), hy: new Float32Array(MAX),
};
const tide = {
  id: 'swarm_tide', scene: null, cap: 400, capBase: 400, synapses: [], killedLast: 0, revealT: 0, zeroG: 0, slowZones: [], decals: 0,
  flow: null, flowT: 0, hashHead: null, hashNext: new Int32Array(MAX), hashW: 0, hashH: 0, latchTick: 0, fps: { acc: 0, n: 0, slow: 0, fast: 0 }, pool: [],
  count() { return T.n; },
  alive(state) { let c = 0; for (let i = 0; i < T.n; i++) if (state == null || T.st[i] === state) c++; return c; },
};
HUB.tide = tide; HUB.TIDE_ST = ST;
R.systems.push(tide);

// --------------------------------------------------------------------------------- spawn / remove
tide.spawn = function (scene, x, y, n = 1, o = {}) {
  if (!scene || scene !== this.scene) this.reset(scene);
  let made = 0;
  for (let k = 0; k < n; k++) {
    if (T.n >= Math.min(MAX, this.cap)) break;
    const i = T.n++, a = rand() * TAU, r = o.spread ?? (8 + rand() * 26);
    let px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (scene.map.walkBlocked(px, py)) { px = x; py = y; }
    T.x[i] = px; T.y[i] = py; T.vx[i] = T.vy[i] = 0; T.hp[i] = o.hp ?? 12; T.st[i] = o.dormant ? ST.DORMANT : ST.UNSYNC; T.t[i] = rand() * .5;
    T.seed[i] = rand(); T.owner[i] = o.owner ?? -1; T.flash[i] = 0; T.face[i] = 1; T.feral[i] = 0; T.cd[i] = .5 + rand(); T.slot[i] = -1; T.hx[i] = px; T.hy[i] = py;
    if (o.owner != null && o.owner >= 0) T.st[i] = ST.SYNC;
    made++;
  }
  return made;
};
function removeAt(i) { const j = --T.n; if (i !== j) for (const k in T) if (T[k] instanceof Float32Array || T[k] instanceof Int16Array || T[k] instanceof Uint8Array || T[k] instanceof Int8Array) T[k][i] = T[k][j]; }
tide.reset = function (scene) { T.n = 0; this.scene = scene || null; this.synapses = []; this.flow = null; this.slowZones = []; this.zeroG = 0; const p = scene?.player; if (p?.r6) p.r6.latched = 0; };
tide.clear = function () { T.n = 0; const p = this.scene?.player; if (p?.r6) p.r6.latched = 0; };
bus.on('region:entered', ({ scene }) => tide.reset(scene));

// --------------------------------------------------------------------------------- synapse registry
tide.addSynapse = function (e) { this.synapses.push(e); return this.synapses.length - 1; };
tide.feralize = function (idx, sec = 8) {
  let n = 0; for (let i = 0; i < T.n; i++) if (T.owner[i] === idx && T.st[i] !== ST.LATCH) { T.st[i] = ST.FERAL; T.feral[i] = sec; T.owner[i] = -1; n++; }
  return n;
};
tide.feralAll = function (sec = 8) { for (let i = 0; i < T.n; i++) if (T.st[i] !== ST.LATCH && T.st[i] !== ST.DORMANT) { T.st[i] = ST.FERAL; T.feral[i] = sec; T.owner[i] = -1; } };
tide.revealAll = function (t) { this.revealT = Math.max(this.revealT, t); };

// --------------------------------------------------------------------------------- flow field (BFS toward the player)
const FW = 36;
function buildFlow(scene, p) {
  const map = scene.map, cx = Math.floor(p.x / TILE), cy = Math.floor(p.y / TILE), x0 = cx - FW / 2, y0 = cy - FW / 2;
  const F = tide.flow || (tide.flow = { d: new Int16Array(FW * FW), x0: 0, y0: 0, q: new Int32Array(FW * FW) });
  F.x0 = x0; F.y0 = y0; F.d.fill(-1);
  const blocked = (tx, ty) => map.walkBlocked(tx * TILE + TILE / 2, ty * TILE + TILE / 2);
  let qh = 0, qt = 0; const si = (cy - y0) * FW + (cx - x0); F.d[si] = 0; F.q[qt++] = si;
  while (qh < qt) { const c = F.q[qh++], x = c % FW, y = (c / FW) | 0, d = F.d[c];
    for (let k = 0; k < 4; k++) { const nx = x + (k === 0 ? 1 : k === 1 ? -1 : 0), ny = y + (k === 2 ? 1 : k === 3 ? -1 : 0); if (nx < 0 || ny < 0 || nx >= FW || ny >= FW) continue; const ni = ny * FW + nx; if (F.d[ni] >= 0) continue; if (blocked(x0 + nx, y0 + ny)) { F.d[ni] = 32000; continue; } F.d[ni] = d + 1; F.q[qt++] = ni; } }
}
function flowDir(x, y, out) {
  const F = tide.flow; out.x = 0; out.y = 0; if (!F) return false;
  const tx = Math.floor(x / TILE) - F.x0, ty = Math.floor(y / TILE) - F.y0; if (tx < 1 || ty < 1 || tx >= FW - 1 || ty >= FW - 1) return false;
  const d0 = F.d[ty * FW + tx]; if (d0 < 0 || d0 >= 32000) return false;
  let best = d0, bx = 0, by = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const d = F.d[(ty + dy) * FW + tx + dx]; if (d >= 0 && d < best) { if (dx && dy && (F.d[ty * FW + tx + dx] >= 32000 || F.d[(ty + dy) * FW + tx] >= 32000)) continue; best = d; bx = dx; by = dy; } }
  if (!bx && !by) return false; const l = Math.hypot(bx, by); out.x = bx / l; out.y = by / l; return true;
}

// --------------------------------------------------------------------------------- spatial hash
const CELL = 32;
function buildHash(scene) {
  const W = Math.ceil(scene.map.pw / CELL) + 1, H = Math.ceil(scene.map.ph / CELL) + 1;
  if (!tide.hashHead || tide.hashW !== W || tide.hashH !== H) { tide.hashHead = new Int32Array(W * H); tide.hashW = W; tide.hashH = H; }
  tide.hashHead.fill(-1);
  for (let i = 0; i < T.n; i++) { const c = clamp((T.y[i] / CELL) | 0, 0, H - 1) * W + clamp((T.x[i] / CELL) | 0, 0, W - 1); tide.hashNext[i] = tide.hashHead[c]; tide.hashHead[c] = i; }
}
function eachNear(x, y, r, fn) {
  if (!tide.hashHead) return; const W = tide.hashW, H = tide.hashH;
  const x0 = clamp(((x - r) / CELL) | 0, 0, W - 1), x1 = clamp(((x + r) / CELL) | 0, 0, W - 1), y0 = clamp(((y - r) / CELL) | 0, 0, H - 1), y1 = clamp(((y + r) / CELL) | 0, 0, H - 1);
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) for (let i = tide.hashHead[cy * W + cx]; i >= 0; i = tide.hashNext[i]) fn(i);
}

// --------------------------------------------------------------------------------- update
const tmp = { x: 0, y: 0 };
tide.update = function (dt, scene) {
  if (scene !== this.scene) this.reset(scene);
  this.killedLast = 0;
  // quality scaler (real frame time)
  const F = this.fps; F.acc += G._frameDt || dt; F.n++;
  if (F.n >= 60) { const avg = F.acc / F.n * 1000; F.acc = 0; F.n = 0; if (avg > 18 && T.n > 150) { this.cap = Math.max(150, this.cap - 50); } else if (avg < 13) this.cap = Math.min(this.capBase, this.cap + 25); }
  if (!T.n) { if (scene.player?.r6) scene.player.r6.latched = 0; return; }
  const p = scene.player; if (!p) return;
  if (this.revealT > 0) this.revealT -= dt; if (this.zeroG > 0) this.zeroG -= dt;
  for (const z of this.slowZones) z.t -= dt; this.slowZones = this.slowZones.filter(z => z.t > 0);
  this.flowT -= dt; if (this.flowT <= 0 || !this.flow) { this.flowT = .25; buildFlow(scene, p); }
  buildHash(scene);
  const pdead = p.dying || p.dead, pinv = p.invuln > 0 || p.z > 30;
  const cam = scene.cam, hw = G.w / 2 / cam.zoom + 200, hh = G.h / 2 / cam.zoom + 200;
  const map = scene.map, S = p.r6 || {}; let latched = 0, latchCap = 0; for (let i = 0; i < T.n; i++) if (T.st[i] === ST.LATCH) latchCap++;
  // synapse waves
  for (let si = 0; si < this.synapses.length; si++) { const sy = this.synapses[si]; if (!sy || sy.dead) continue; sy.waveT = (sy.waveT ?? 2.5) - dt;
    if (sy.waveT <= 0) { sy.waveT = 2.4 + rand(); let m = 0; for (let i = 0; i < T.n && m < 6; i++) if (T.owner[i] === si && T.st[i] === ST.SYNC && T.slot[i] >= 0 && T.cd[i] <= 0) { T.st[i] = ST.CROUCH; T.t[i] = .45; m++; } if (m) sy.called = .4; } }
  const slotsTaken = new Int16Array(12).fill(-1);
  for (let i = 0; i < T.n; i++) {
    let st = T.st[i]; T.t[i] -= dt; if (T.flash[i] > 0) T.flash[i] -= dt; if (T.cd[i] > 0) T.cd[i] -= dt;
    const x = T.x[i], y = T.y[i], dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
    const off = Math.abs(x - cam.x) > hw || Math.abs(y - cam.y) > hh;
    if (off && ((i + (G.time * 10 | 0)) % 6) !== 0 && st !== ST.LATCH && st !== ST.LEAP) continue; // ~10 Hz off screen
    const kdt = off ? dt * 6 : dt;
    let speed = 150 + T.seed[i] * 40;
    for (const z of this.slowZones) if ((x - z.x) ** 2 + (y - z.y) ** 2 < z.r * z.r) speed *= .3;
    const syn = T.owner[i] >= 0 ? this.synapses[T.owner[i]] : null;
    if (syn && (syn.dead || dist(syn.x, syn.y, x, y) > 620)) { T.owner[i] = -1; if (st === ST.SYNC) st = T.st[i] = ST.UNSYNC; }
    if (syn && syn.pulseT > 0) speed *= 1.3;
    if (this.zeroG > 0 && st !== ST.LATCH && st !== ST.DORMANT) { // feed pulse: drones float helplessly
      T.vx[i] *= .995; T.vy[i] *= .995; T.vx[i] += Math.sin(G.time * 2 + T.seed[i] * 9) * 20 * kdt; T.vy[i] += Math.cos(G.time * 2.3 + T.seed[i] * 7) * 20 * kdt;
      if (st === ST.CROUCH || st === ST.LEAP) T.st[i] = ST.UNSYNC;
    } else switch (st) {
      case ST.DORMANT: {
        T.vx[i] = Math.cos(G.time + T.seed[i] * 10) * 10; T.vy[i] = Math.sin(G.time * 1.3 + T.seed[i] * 10) * 8;
        if (d < 380 || T.hp[i] < 12) T.st[i] = ST.UNSYNC;
        break;
      }
      case ST.SYNC: case ST.UNSYNC: {
        let tx = p.x, ty = p.y;
        if (st === ST.SYNC) { // claim a ring slot and wait for the synapse's call
          let s = T.slot[i]; const want = Math.round((Math.atan2(-dy, -dx) / TAU) * 12 + 12) % 12;
          if (s < 0 || slotsTaken[s] >= 0) { s = -1; for (let k = 0; k < 12; k++) { const c = (want + (k % 2 ? -1 : 1) * Math.ceil(k / 2) + 12) % 12; if (slotsTaken[c] < 0) { s = c; break; } } }
          if (s >= 0) { slotsTaken[s] = i; T.slot[i] = s; const ra = s / 12 * TAU, rr = 100 + T.seed[i] * 40; tx = p.x + Math.cos(ra) * rr; ty = p.y + Math.sin(ra) * rr; }
          else T.slot[i] = -1;
        }
        const td = Math.hypot(tx - x, ty - y);
        if (td > 6) {
          let ux = (tx - x) / td, uy = (ty - y) / td;
          if (d > 60 && !map.los(x, y, p.x, p.y) && flowDir(x, y, tmp)) { ux = tmp.x; uy = tmp.y; }
          const k = Math.min(1, td / 30);
          T.vx[i] += (ux * speed * k - T.vx[i]) * Math.min(1, 8 * kdt); T.vy[i] += (uy * speed * k - T.vy[i]) * Math.min(1, 8 * kdt);
        } else { T.vx[i] *= .8; T.vy[i] *= .8; }
        if (st === ST.UNSYNC && d < 120 && T.cd[i] <= 0 && !pdead) { T.st[i] = ST.CROUCH; T.t[i] = .35; }
        break;
      }
      case ST.FERAL: {
        T.feral[i] -= dt; if (T.feral[i] <= 0) { T.st[i] = ST.UNSYNC; break; }
        const a = T.seed[i] * 50 + G.time * (1 + T.seed[i]);
        const bx = Math.cos(a) * .7 + dx / d * .3, by = Math.sin(a) * .7 + dy / d * .3;
        T.vx[i] += (bx * speed * .7 - T.vx[i]) * Math.min(1, 4 * kdt); T.vy[i] += (by * speed * .7 - T.vy[i]) * Math.min(1, 4 * kdt);
        if (rand() < .25 * kdt) eachNear(x, y, 24, j => { if (j !== i && rand() < .5) { T.hp[j] -= 4; T.flash[j] = .1; } });
        if (d < 60 && T.cd[i] <= 0 && !pdead) { T.st[i] = ST.CROUCH; T.t[i] = .35; }
        break;
      }
      case ST.CROUCH: {
        T.vx[i] *= .7; T.vy[i] *= .7;
        if (T.t[i] <= 0) { T.st[i] = ST.LEAP; T.t[i] = .26; T.lx[i] = dx / d; T.ly[i] = dy / d; T.vx[i] = T.lx[i] * 470; T.vy[i] = T.ly[i] * 470; }
        break;
      }
      case ST.LEAP: {
        if (!pdead && !pinv && d < p.r + 12) {
          if (latchCap < 6) { latchCap++; T.st[i] = ST.LATCH; T.t[i] = 0; const a = Math.atan2(-dy, -dx); T.lx[i] = Math.cos(a) * 12; T.ly[i] = Math.sin(a) * 10 - 8 - rand() * 18; G.sfx('hit', { vol: .25, pitch: 1.6 }); }
          else { T.st[i] = ST.UNSYNC; T.vx[i] = -T.vx[i] * .4; T.vy[i] = -T.vy[i] * .4; T.cd[i] = 1; }
        } else if (T.t[i] <= 0) { T.st[i] = T.owner[i] >= 0 ? ST.SYNC : T.feral[i] > 0 ? ST.FERAL : ST.UNSYNC; T.cd[i] = 1.1 + rand() * .6; T.vx[i] *= .3; T.vy[i] *= .3; }
        break;
      }
      case ST.LATCH: {
        if (pdead) { T.st[i] = ST.UNSYNC; break; }
        latched++; T.x[i] = p.x + T.lx[i]; T.y[i] = p.y + T.ly[i] * .5; T.vx[i] = T.vy[i] = 0; T.face[i] = T.lx[i] < 0 ? 1 : -1;
        continue;
      }
    }
    // separation (on-screen only)
    if (!off && st !== ST.LEAP) { let sx = 0, sy = 0, c = 0; eachNear(x, y, 18, j => { if (j === i || c > 8 || T.st[j] === ST.LATCH) return; const ox = x - T.x[j], oy = y - T.y[j], o2 = ox * ox + oy * oy; if (o2 < 324 && o2 > .01) { const o = Math.sqrt(o2); sx += ox / o * (18 - o); sy += oy / o * (18 - o); c++; } }); T.x[i] += sx * .35; T.y[i] += sy * .35; }
    // integrate with wall slide
    const nx = T.x[i] + T.vx[i] * kdt, ny = T.y[i] + T.vy[i] * kdt, stuck = map.walkBlocked(T.x[i], T.y[i]);
    if (stuck || !map.walkBlocked(nx, T.y[i])) T.x[i] = nx; else T.vx[i] *= -.3;
    if (stuck || !map.walkBlocked(T.x[i], ny)) T.y[i] = ny; else T.vy[i] *= -.3;
    if (Math.abs(T.vx[i]) > 8) T.face[i] = T.vx[i] < 0 ? -1 : 1;
    // hazards (lava / acid) kill drones that wander in
    if (HUB.planets?.droneHazard && HUB.planets.droneHazard(scene, T.x[i], T.y[i])) T.hp[i] -= 40 * kdt;
  }
  // latch damage: 3 dps each, Shield first (bypasses block), then Hull
  S.latched = latched; S.latchedPrev = latched;
  if (latched && !pdead) {
    const dps = latched * (G.state.settings7?.hostile ? 3.5 : 2.5) * (G.state.settings7?.courtesy ? .6 : 1); let dmg = dps * dt;
    if (S.shield > 0) { const a = Math.min(S.shield, dmg); S.shield -= a; dmg -= a; S.hurtT = 0; }
    if (dmg > 0) { p.hp -= dmg; p.hurtFlash = Math.max(p.hurtFlash || 0, .15); if (S) S.hurtT = 0; if (p.hp <= 0) { p.hp = 0; p.die(scene, { kind: 'goo', angle: 0 }); } }
    this.latchTick -= dt; if (this.latchTick <= 0) { this.latchTick = .5; G.fx('goo', scene, p.x, p.y - 20, { n: 2 + latched, color: '#9b4dff' }); if (latched >= 6 && rand() < .2) HUB.quip?.(scene, p, 'I\'m wearing several of you now.'); }
  }
  // deaths (feral bites, hazards)
  for (let i = T.n - 1; i >= 0; i--) if (T.hp[i] <= 0) killDrone(scene, i, null, true);
};

// --------------------------------------------------------------------------------- hits
function inside(spec, x, y, r) {
  if (spec.shape === 'line') { const dx = spec.x2 - spec.x, dy = spec.y2 - spec.y, L = dx * dx + dy * dy || 1; const t = clamp(((x - spec.x) * dx + (y - spec.y) * dy) / L, 0, 1); return dist2(x, y, spec.x + dx * t, spec.y + dy * t) <= ((spec.w || 0) + r) ** 2; }
  const d2 = dist2(spec.x, spec.y, x, y); if (d2 > (spec.r + r) ** 2) return false;
  if (spec.shape === 'arc') { const a = angleTo(spec.x, spec.y, x, y); return d2 <= r * r || Math.abs(angleDiff(spec.angle, a)) <= spec.arc / 2 + Math.atan2(r, Math.sqrt(d2)); }
  return true;
}
const splats = [];
function killDrone(scene, i, spec, quiet) {
  const x = T.x[i], y = T.y[i];
  removeAt(i);
  tide.killedLast++;
  if (!quiet || rand() < .5) {
    for (let k = 0; k < 4; k++) { const a = rand() * TAU, s = 60 + rand() * 120; scene.particles.push({ x, y: y - 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: .4, max: .4, size: 4 + rand() * 3, color: rand() < .5 ? '#9b4dff' : '#d8b0ff', grav: 300 }); }
    splats.push({ x, y, life: 14, fade: 4, s: .6 + rand() * .6, r: rand() * 6, draw: drawSplat });
    if (splats.length > 120) splats.shift();
  }
  // story/kill counters still see drones
  if (spec) { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e: { kind: 'swarm_drone', tags: new Set(['enemy', 'tide']), team: 'enemy', x, y, maxHp: 12, tideDrone: true }, spec }); }
}
function drawSplat(ctx, d) { ctx.rotate(d.r); ctx.fillStyle = 'rgba(120,50,200,.45)'; ctx.beginPath(); ctx.ellipse(0, 0, 10 * d.s, 6 * d.s, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(9 * d.s, 3, 3 * d.s, 0, TAU); ctx.arc(-8 * d.s, -3, 2 * d.s, 0, TAU); ctx.fill(); }
// apply a hit spec to the Tide; returns number killed
tide.hit = function (spec, scene, { anyTeam = false } = {}) {
  if (!T.n || scene !== this.scene || spec.projectile?.dead) return 0;
  const team = spec.team ?? spec.owner?.team; if (!anyTeam && team !== 'player') return 0;
  const p = scene.player; let killed = 0, hits = 0;
  const r = spec.shape === 'line' ? Math.hypot(spec.x2 - spec.x, spec.y2 - spec.y) / 2 + (spec.w || 0) + 20 : (spec.r || 0) + 20;
  const cx = spec.shape === 'line' ? (spec.x + spec.x2) / 2 : spec.x, cy = spec.shape === 'line' ? (spec.y + spec.y2) / 2 : spec.y;
  const victims = [];
  eachNear(cx, cy, r, i => { if (T.st[i] === ST.LATCH && !spec.vent && !spec.superBeat && !anyTeam) return; if (inside(spec, T.x[i], T.y[i], 10)) victims.push(i); });
  victims.sort((a, b) => b - a);
  for (const i of victims) {
    let dmg = spec.dmg || 0; if (T.st[i] === ST.FERAL) dmg *= 1.5; if (this.zeroG > 0) dmg *= 1.25;
    T.hp[i] -= dmg; T.flash[i] = .1; hits++;
    if (spec.knock && T.hp[i] > 0) { const a = angleTo(spec.x, spec.y, T.x[i], T.y[i]); T.vx[i] += Math.cos(a) * spec.knock * .6; T.vy[i] += Math.sin(a) * spec.knock * .6; }
    if (T.st[i] === ST.DORMANT) T.st[i] = ST.UNSYNC;
    if (T.hp[i] <= 0) { killDrone(scene, i, spec); killed++; }
  }
  if (killed && p && team === 'player') {
    G.hitstop(Math.min(.06, .008 * killed)); scene.shake(Math.min(8, 1 + killed * .5), .15);
    if (killed >= 2) G.sfx('hit', { pitch: 1.3, vol: .5 });
    HUB.harvest?.(p, killed); HUB.countKills?.(p, killed);
    HUB.chainAdd?.(p, spec.era ?? spec.projectile?.era ?? p.r6?.eraNow ?? HUB.eraOfWeapon?.(p.weapon));
    if (spec.projectile) { const pr = spec.projectile; if ((pr.pierce || 0) >= killed) pr.pierce -= killed; else pr.expire(scene, true); }
  }
  // swings shed latched drones
  if (team === 'player' && spec.owner === p && p?.r6?.latched && !spec.projectile && !spec.vent && (this.shedT || 0) < G.time) this.shedT = G.time + .3, this.shed(scene, p.state === 'attack' && p.atk?.kind === 'heavy' ? 2 : 1);
  return killed;
};
// knock off latched drones (they fall and can be mowed); vent can kill them outright
tide.shed = function (scene, n, viaVent) {
  let c = 0; const p = scene?.player; if (!p) return 0;
  for (let i = T.n - 1; i >= 0 && c < n; i--) if (T.st[i] === ST.LATCH) {
    c++; const a = Math.atan2(T.ly[i], T.lx[i]); T.st[i] = ST.UNSYNC; T.cd[i] = 1.4; T.vx[i] = Math.cos(a) * 320; T.vy[i] = Math.sin(a) * 320; T.flash[i] = .15;
    if (viaVent) { T.hp[i] -= 30; if (T.hp[i] <= 0) killDrone(scene, i, { owner: p, team: 'player', vent: true }); }
  }
  if (c && p.r6) p.r6.latched = Math.max(0, p.r6.latched - c);
  return c;
};
tide.leaping = function (scene, x, y, r) { for (let i = 0; i < T.n; i++) if ((T.st[i] === ST.LEAP || (T.st[i] === ST.CROUCH && T.t[i] < .15)) && dist2(x, y, T.x[i], T.y[i]) < r * r) return true; return false; };
tide.killIn = function (scene, x, y, r, dmg = 999) { return this.hit({ shape: 'circle', x, y, r, dmg, team: 'world' }, scene, { anyTeam: true }); };
tide.nearestDrone = function (x, y, maxD = 9999) { let b = -1, bd = maxD * maxD; for (let i = 0; i < T.n; i++) { const d = dist2(x, y, T.x[i], T.y[i]); if (d < bd) { bd = d; b = i; } } return b < 0 ? null : { x: T.x[b], y: T.y[b] }; };

// every scene.hit (player attacks, projectiles, explosions, vents...) also cuts the Tide in age 6
wrap(WorldScene.prototype, 'hit', orig => function (spec) {
  const out = orig.call(this, spec);
  if (T.n && isA6() && tide.scene === this) { try { tide.hit(spec, this); } catch (e) { console.error('[tide]', e); } }
  return out;
});

// --------------------------------------------------------------------------------- drawing
let atlas = null;
function buildAtlas() {
  const c = document.createElement('canvas'); c.width = 32 * 6; c.height = 32; const g = c.getContext('2d');
  const drawOne = (ox, frame, flash, feral) => {
    g.save(); g.translate(ox + 16, 22); g.lineJoin = 'round'; g.lineCap = 'round';
    const body = flash ? '#ffffff' : feral ? '#a04a8a' : '#7a3ab8', shade = flash ? '#ffffff' : feral ? '#702a5a' : '#4a1f70';
    // wings
    g.globalAlpha = .65; g.fillStyle = '#e8d8ff'; g.strokeStyle = INK; g.lineWidth = 1.5;
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-3, -11 + s * (frame ? 2 : -1), 7, 3, s * (frame ? .5 : -.2), 0, TAU); g.fill(); g.stroke(); }
    g.globalAlpha = 1;
    // legs
    g.strokeStyle = INK; g.lineWidth = 2; for (let k = 0; k < 3; k++) { const lx = -5 + k * 5, sw = (frame ? 1 : -1) * (k % 2 ? 2 : -2); g.beginPath(); g.moveTo(lx, -2); g.lineTo(lx + sw, 4); g.stroke(); }
    // body + head
    g.fillStyle = shade; g.beginPath(); g.ellipse(-4, -5, 8, 6, 0, 0, TAU); g.fill(); g.lineWidth = 2.5; g.stroke();
    g.fillStyle = body; g.beginPath(); g.ellipse(4, -7, 7, 6.5, 0, 0, TAU); g.fill(); g.stroke();
    // big eyes
    g.fillStyle = flash ? '#fff' : '#ffe86a'; g.lineWidth = 1.5; g.beginPath(); g.arc(5, -9, 3.2, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.arc(9.5, -8, 2.6, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(6, -9, 1.4, 0, TAU); g.arc(10, -8, 1.2, 0, TAU); g.fill();
    // mandibles
    g.strokeStyle = '#d8dce8'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, -4); g.lineTo(13, -1); g.moveTo(8, -3); g.lineTo(10, 0); g.stroke();
    g.restore();
  };
  drawOne(0, 0, false, false); drawOne(32, 1, false, false); drawOne(64, 0, true, false); drawOne(96, 1, true, false); drawOne(128, 0, false, true); drawOne(160, 1, false, true);
  atlas = c;
}
tide.drawGround = function (ctx, scene) {
  if (scene !== this.scene) return;
  for (const z of this.slowZones) { ctx.fillStyle = 'rgba(110,80,40,.35)'; ctx.beginPath(); ctx.ellipse(z.x, z.y, z.r, z.r * .8, 0, 0, TAU); ctx.fill(); }
  for (const s of splats) { s.life -= 1 / 60; if (s.life <= 0) continue; ctx.save(); ctx.translate(s.x, s.y); ctx.globalAlpha = Math.min(1, s.life / s.fade); drawSplat(ctx, s); ctx.restore(); }
  while (splats.length && splats[0].life <= 0) splats.shift();
};
tide.drawWorld = function (ctx, scene) {
  if (scene !== this.scene || !T.n) return;
  if (!atlas) buildAtlas();
  const v = scene.view(), t = scene.time, p = scene.player;
  // synapse threads (a handful)
  ctx.save(); ctx.strokeStyle = 'rgba(192,90,255,.22)'; ctx.lineWidth = 1.5; ctx.beginPath(); let th = 0;
  for (let i = 0; i < T.n && th < 50; i++) { const o = T.owner[i]; if (o < 0) continue; const s = this.synapses[o]; if (!s || s.dead) continue; ctx.moveTo(T.x[i], T.y[i] - 12); ctx.lineTo(s.x, s.y - 50); th++; }
  ctx.stroke(); ctx.restore();
  // shadows batched
  ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.beginPath();
  for (let i = 0; i < T.n; i++) { const x = T.x[i], y = T.y[i]; if (x < v.x0 || x > v.x1 || y < v.y0 || y > v.y1 || T.st[i] === ST.LATCH) continue; ctx.moveTo(x + 9, y); ctx.ellipse(x, y, 9, 3.5, 0, 0, TAU); }
  ctx.fill();
  const reveal = this.revealT > 0;
  for (let i = 0; i < T.n; i++) {
    const x = T.x[i], y = T.y[i]; if (x < v.x0 || x > v.x1 || y < v.y0 || y > v.y1) continue;
    const st = T.st[i], fr = ((t * 14 + T.seed[i] * 7) | 0) & 1;
    let sx = T.flash[i] > 0 ? 64 + fr * 32 : st === ST.FERAL ? 128 + fr * 32 : fr * 32;
    let hop = st === ST.LEAP ? -14 * Math.sin(Math.max(0, .26 - T.t[i]) / .26 * Math.PI) : st === ST.FLOAT || this.zeroG > 0 ? -10 - Math.sin(t * 3 + T.seed[i] * 9) * 6 : -Math.abs(Math.sin(t * 12 + T.seed[i] * 20)) * 2;
    if (st === ST.LATCH) hop = -8;
    ctx.save(); ctx.translate(x, y + hop); if (T.face[i] < 0) ctx.scale(-1, 1);
    if (st === ST.CROUCH) { ctx.scale(1.15, .8); ctx.drawImage(atlas, sx, 0, 32, 32, -16, -22, 32, 32); ctx.globalAlpha = .7; ctx.strokeStyle = ACID; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -10, 13, 0, TAU); ctx.stroke(); }
    else ctx.drawImage(atlas, sx, 0, 32, 32, -16, -22, 32, 32);
    ctx.restore();
  }
  if (reveal) { ctx.save(); ctx.globalAlpha = .4; ctx.strokeStyle = '#fff'; ctx.restore(); }
};

// --------------------------------------------------------------------------------- swarm_drone in age-6 regions joins the Tide
const origDrone = R.enemies.swarm_drone;
R.enemies.swarm_drone = (scene, x, y, opts = {}) => {
  if (opts.actor || !origDrone || !isA6() || !scene || !inA6Region(scene) || scene.kind !== 'world') return origDrone ? origDrone(scene, x, y, opts) : new Entity({ x, y, dead: true });
  tide.spawn(scene, x, y, 1, { dormant: !(opts.alert || opts.aggro), spread: 6 });
  const e = new Entity({ x, y, hp: null, body: false, solid: false }); e.dead = true; e.kind = 'swarm_drone'; return e;
};

// --------------------------------------------------------------------------------- Synapse: the horde brain
export class Synapse extends Actor {
  constructor(scene, x, y, opts = {}) {
    super({ x, y, team: 'enemy', r: 18, maxHp: Math.round(180 * (opts.hpMult || 1)), maxPoise: 40, poiseRegen: 20, speed: 120, kind: 'swarm_synapse', name: 'Synapse', bleed: 'goo', bleedColor: '#c05aff', mass: 2, flying: true });
    this.z = 34; this.t = rand() * 10; this.pulseT = 0; this.pulseCd = 4 + rand() * 4; this.tele = 0; this.idx = -1; this.loot = { gold: [900, 1600], xenite: [1, 3] }; this.tags.add('enemy'); this.tags.add('elite');
    this.spawnN = opts.drones ?? 10; this.home = { x, y };
  }
  onAdd(scene) { this.idx = tide.addSynapse(this); if (this.spawnN) tide.spawn(scene, this.x, this.y, this.spawnN, { owner: this.idx, spread: 60 }); }
  update(dt, scene) {
    this.tickActor(dt); this.t += dt; if (this.called > 0) this.called -= dt;
    const p = scene.player; if (!p) return;
    if (this.staggerT > 0) return;
    // hover ~200px behind its drones, away from Hugh
    let cx = 0, cy = 0, c = 0; for (let i = 0; i < T.n; i++) if (T.owner[i] === this.idx) { cx += T.x[i]; cy += T.y[i]; c++; }
    let tx, ty; if (this.anchorFn) { const a = this.anchorFn(); tx = a.x; ty = a.y; } else if (c) { cx /= c; cy /= c; const a = angleTo(p.x, p.y, cx, cy); tx = cx + Math.cos(a) * 160; ty = cy + Math.sin(a) * 160; } else { const a = angleTo(p.x, p.y, this.x, this.y); tx = p.x + Math.cos(a) * 320; ty = p.y + Math.sin(a) * 320; }
    if (!this.anchorFn && scene.map.walkBlocked(tx, ty)) { tx = this.x; ty = this.y; }
    this.moveToward(tx, ty, this.speed, dt, 3); this.face = angleTo(this.x, this.y, p.x, p.y);
    // pulse: speed buff to synced drones
    this.pulseCd -= dt;
    if (this.pulseCd <= 0 && !this.tele) { this.tele = .8; this.telegraph = .8; this.telegraphColor = VIOLET; }
    if (this.tele > 0) { this.tele -= dt; if (this.tele <= 0) { this.tele = 0; this.pulseCd = 8; this.pulseT = 3; G.fx('shockwave', scene, this.x, this.y, { r: 160, color: VIOLET }); G.sfx('ui_open', { pitch: .5 }); } }
    if (this.pulseT > 0) this.pulseT -= dt;
    // keep a few drones around (spawns from the hive floor)
    this.regen = (this.regen ?? 6) - dt; if (this.regen <= 0) { this.regen = 6; let mine = 0; for (let i = 0; i < T.n; i++) if (T.owner[i] === this.idx) mine++; if (mine < 6 && this.spawnN) tide.spawn(scene, this.x, this.y, 4, { owner: this.idx, spread: 40 }); }
  }
  onDeath(scene) {
    const n = tide.feralize(this.idx, 8);
    scene.floatText(this.x, this.y - 70, `SYNAPSE DOWN: ${n} DRONES FERAL`, '#ffc53d', 18, 1.6);
    G.fx('shockwave', scene, this.x, this.y, { r: 200, color: VIOLET }); scene.shake(8, .3); G.hitstop(.06);
    if (rand() < .6) HUB.quip?.(scene, scene.player, 'Who\'s in charge now? Nobody? Great.');
  }
  draw(ctx, scene) {
    const t = this.t, f = this.flash > 0, z = this.z + Math.sin(t * 2) * 6;
    ctx.save(); ctx.translate(0, -z);
    // glow
    const g = ctx.createRadialGradient(0, -10, 2, 0, -10, 46); g.addColorStop(0, `rgba(192,90,255,${this.pulseT > 0 ? .6 : .3})`); g.addColorStop(1, 'rgba(192,90,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -10, 46, 0, TAU); ctx.fill();
    if (this.tele > 0) { ctx.strokeStyle = VIOLET; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -10, 30 + (1 - this.tele / .8) * 30, 0, TAU); ctx.stroke(); }
    // dangling tendrils
    ctx.strokeStyle = INK; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { const x = -12 + i * 8; ctx.beginPath(); ctx.moveTo(x, 4); ctx.quadraticCurveTo(x + Math.sin(t * 3 + i) * 8, 18, x + Math.sin(t * 2 + i) * 5, 30); ctx.stroke(); }
    // brain
    ctx.fillStyle = f ? '#fff' : '#b060e0'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -12, 22, 18, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = f ? '#ddd' : '#7a3ab8'; ctx.lineWidth = 2.5; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 9, -26); ctx.quadraticCurveTo(-10 + i * 9, -14, -15 + i * 9, -2); ctx.stroke(); }
    // eye
    ctx.fillStyle = '#ffe86a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -12, 7, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(Math.cos(this.face) * 3, -12 + Math.sin(this.face) * 2, 3, 0, TAU); ctx.fill();
    if (this.called > 0) { ctx.fillStyle = ACID; ctx.font = "900 14px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.fillText('ENGAGE!', 0, -40); }
    ctx.restore();
    // hp pips
    const k = this.hp / this.maxHp; ctx.fillStyle = INK; ctx.fillRect(-20, -z - 48, 40, 6); ctx.fillStyle = VIOLET; ctx.fillRect(-19, -z - 47, 38 * k, 4);
  }
}
R.enemies.swarm_synapse = (scene, x, y, opts = {}) => new Synapse(scene, x, y, opts);
G._frameDtHook || (G._frameDtHook = (() => { let last = performance.now(); const f = () => { const n = performance.now(); G._frameDt = Math.min(.1, (n - last) / 1000); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f); return true; })());
