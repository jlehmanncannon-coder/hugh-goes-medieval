// Region builder: seeded terrain + hand-authored landmarks, roads that bridge water, towns on a
// street grid, walled boss arenas, camps, secrets, then a reachability fix and safe prop scatter.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { TileMap } from '../core/map.js';
import { T, TILE, fbm, noise2, floodFill, WALKBLOCK, wc } from './util.js';
import { fenceRun } from './props_era.js';
import { BUILDING_TYPES } from './props_build.js';

const GROUNDS = new Set([T.FLOOR, T.GRASS, T.DIRT, T.ROAD, T.FLOOR2, T.FLOOR3, T.BRIDGE]);
export class Builder {
  constructor(scene, rng, o) {
    this.sc = scene; this.rng = rng; this.o = o; this.age = o.age ?? 0;
    const m = scene.map = new TileMap(o.w, o.h, o.biome, o.ground ?? T.GRASS);
    m.under = new Uint8Array(o.w * o.h);
    this.m = m; this.w = o.w; this.h = o.h; this.seed = (rng() * 1e9) | 0;
    this.res = new Uint8Array(o.w * o.h);     // reserved: no scatter here
    this.prot = new Uint8Array(o.w * o.h);    // protected: roads/carving must not touch (arena walls)
    this.occ = new Uint8Array(o.w * o.h);     // solid props
    this.amask = new Uint8Array(o.w * o.h);   // anchor neighbourhoods: never build/scatter here
    scene.world = this.world = { arena: null, secrets: [] }; Object.defineProperty(this.world, 'builder', { value: this, enumerable: false });
    this.camps = []; this.later = [];
  }
  i(x, y) { return y * this.w + x; }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  get(x, y) { return this.m.get(x, y); }
  set(x, y, t) { if (this.inb(x, y) && !this.prot[this.i(x, y)]) this.m.tiles[this.i(x, y)] = t; }
  // ---------- terrain ----------
  noisePaint(type, scale, lo, hi = 1, { seed = 0, only, oct = 3 } = {}) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) { const v = fbm(x * scale, y * scale, this.seed + seed, oct); if (v >= lo && v <= hi && (!only || only.includes(this.get(x, y)))) this.set(x, y, type); }
  }
  border(thick = 3, type = T.WALL, wob = 3, alt = true) {
    if (!this.m.wallAlt) this.m.wallAlt = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const d = Math.min(x, y, this.w - 1 - x, this.h - 1 - y);
      const k = thick + Math.floor(noise2(x * .15, y * .15, this.seed + 99) * wob);
      if (d < k) { this.set(x, y, type); if (alt) this.m.wallAlt[this.i(x, y)] = 1; }
    }
  }
  // paint alt-style walls (e.g. forest canopy) in a blob
  altWalls(cx, cy, r, wob = .3, k = 1, only) { if (!this.m.wallAlt) this.m.wallAlt = new Uint8Array(this.w * this.h); for (let y = Math.floor(cy - r * 1.5); y <= cy + r * 1.5; y++) for (let x = Math.floor(cx - r * 1.5); x <= cx + r * 1.5; x++) { if (!this.inb(x, y)) continue; const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy); const rr = r * (1 + (noise2(Math.cos(a) * 2 + cx, Math.sin(a) * 2 + cy, this.seed + 7) - .5) * 2 * wob); if (d <= rr && (!only || only.includes(this.get(x, y))) && !this.prot[this.i(x, y)] && !this.m.under[this.i(x, y)]) { this.m.tiles[this.i(x, y)] = T.WALL; this.m.wallAlt[this.i(x, y)] = k; } } }
  altStroke(pts, width, k = 2, jit = .12) { if (!this.m.wallAlt) this.m.wallAlt = new Uint8Array(this.w * this.h); this.stroke(this.wobble(pts, jit, 3), width, (x, y) => { if (!this.inb(x, y) || this.prot[this.i(x, y)]) return; this.m.tiles[this.i(x, y)] = T.WALL; this.m.wallAlt[this.i(x, y)] = k; }); }
  // rectangular wall ring; existing roads crossing it become gates. returns gate list [{x,y,side,w}]
  ring(x0, y0, x1, y1, { type = T.WALL, k = 0 } = {}) {
    if (k && !this.m.wallAlt) this.m.wallAlt = new Uint8Array(this.w * this.h);
    const gates = []; let run = null;
    const edge = (x, y, side) => { const i = this.i(x, y), t = this.m.tiles[i]; if (t === T.ROAD || t === T.BRIDGE || this.occ[i]) { if (!run || run.side !== side) { run = { side, tiles: [] }; gates.push(run); } run.tiles.push([x, y]); return; } run = null; this.m.tiles[i] = type; this.m.under[i] = 0; if (k) this.m.wallAlt[i] = k; this.res[i] = 1; };
    for (let x = x0; x <= x1; x++) edge(x, y0, 'n'); run = null; for (let x = x0; x <= x1; x++) edge(x, y1, 's'); run = null;
    for (let y = y0; y <= y1; y++) edge(x0, y, 'w'); run = null; for (let y = y0; y <= y1; y++) edge(x1, y, 'e');
    return gates.filter(g => g.tiles.length >= 2 && !g.tiles.some(([x, y]) => this.occ[this.i(x, y)])).map(g => { const xs = g.tiles.map(t => t[0]), ys = g.tiles.map(t => t[1]); return { side: g.side, x: (Math.min(...xs) + Math.max(...xs) + 1) / 2, y: Math.max(...ys) + 1, w: g.tiles.length }; });
  }
  blob(cx, cy, r, type, wob = .35, only) {
    for (let y = Math.floor(cy - r * 1.5); y <= cy + r * 1.5; y++) for (let x = Math.floor(cx - r * 1.5); x <= cx + r * 1.5; x++) {
      if (!this.inb(x, y)) continue; const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy);
      const rr = r * (1 + (noise2(Math.cos(a) * 2 + cx, Math.sin(a) * 2 + cy, this.seed + 7) - .5) * 2 * wob);
      if (d <= rr && (!only || only.includes(this.get(x, y)))) this.set(x, y, type);
    }
  }
  rect(x0, y0, w, h, type, only) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (this.inb(x, y) && (!only || only.includes(this.get(x, y)))) this.set(x, y, type); }
  disc(cx, cy, r, type, only) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r + .5 && this.inb(x, y) && (!only || only.includes(this.get(x, y)))) this.set(x, y, type); }
  // jittered polyline through points
  wobble(pts, jit = .18, depth = 3) {
    let P = pts.map(p => [p[0], p[1]]);
    for (let d = 0; d < depth; d++) { const N = [P[0]]; for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / (L || 1), ny = (b[0] - a[0]) / (L || 1); const off = (this.rng() - .5) * 2 * jit * L; N.push([(a[0] + b[0]) / 2 + nx * off, (a[1] + b[1]) / 2 + ny * off], b); } P = N; }
    return P;
  }
  stroke(pts, width, fn) {
    const r = width / 2;
    for (let k = 1; k < pts.length; k++) { const [x0, y0] = pts[k - 1], [x1, y1] = pts[k]; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) || 1; for (let s = 0; s <= n; s++) { const cx = x0 + (x1 - x0) * s / n, cy = y0 + (y1 - y0) * s / n; for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) if ((x + .5 - cx) ** 2 + (y + .5 - cy) ** 2 <= r * r + .25) fn(x, y); } }
  }
  river(pts, width = 4, type = T.WATER, jit = .12) { this.stroke(this.wobble(pts, jit, 3), width, (x, y) => this.set(x, y, type)); }
  road(pts, width = 2, { type = T.ROAD, jit = .1, bridge = T.BRIDGE, carve = true, keep } = {}) {
    const P = jit ? this.wobble(pts, jit, 2) : pts;
    this.stroke(P, width, (x, y) => {
      if (!this.inb(x, y) || x < 1 || y < 1 || x >= this.w - 1 || y >= this.h - 1) return;
      const t = this.get(x, y);
      if (keep && keep.includes(t)) return;
      if (t === T.WATER || t === T.PIT) this.set(x, y, bridge);
      else if (t === T.BRIDGE) return;
      else if (t === T.WALL) { if (carve && !this.m.under[this.i(x, y)]) this.set(x, y, type); }
      else this.set(x, y, type);
    });
    for (let k = 0; k < P.length; k += 2) this.reserve(P[k][0], P[k][1], 0);
    return P;
  }
  reserve(cx, cy, r) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if (this.inb(x, y)) this.res[this.i(x, y)] = 1; }
  // ---------- anchors ----------
  spot(tx, ty, rad = 6) {
    for (let r = 0; r <= rad; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; const x = tx + dx, y = ty + dy; if (!this.inb(x, y)) continue; const i = this.i(x, y); if (WALKBLOCK(this.m.tiles[i]) || this.occ[i] || this.amask[i] || this.prot[i]) continue; let ok = true; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = this.i(x + ax, y + ay); if (WALKBLOCK(this.m.tiles[j]) || this.occ[j]) { ok = false; break; } } if (ok) return [x, y]; }
    return [tx, ty];
  }
  anchor(name, tx, ty, { r = 1, ground, find = true } = {}) {
    tx = Math.round(tx); ty = Math.round(ty);
    if (find) [tx, ty] = this.spot(tx, ty, 5);
    for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) { if (!this.inb(x, y)) continue; const t = this.get(x, y); if (WALKBLOCK(t) || this.m.under[this.i(x, y)]) { if (!this.m.under[this.i(x, y)]) this.set(x, y, ground ?? this.o.path ?? T.DIRT); } }
    this.reserve(tx, ty, r + 1);
    for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) if (this.inb(x, y)) this.amask[this.i(x, y)] = 1;
    const p = { x: wc(tx), y: wc(ty) }; this.sc.anchors[name] = p; return p;
  }
  // ---------- buildings ----------
  canBuild(tx0, ty0, tw, td, margin = 0) {
    for (let y = ty0 - margin; y < ty0 + td + margin; y++) for (let x = tx0 - margin; x < tx0 + tw + margin; x++) { if (!this.inb(x, y) || x < 2 || y < 2 || x > this.w - 3 || y > this.h - 3) return false; const i = this.i(x, y), t = this.m.tiles[i]; if (t === T.WALL || t === T.WATER || t === T.PIT || t === T.BRIDGE || this.res[i] || this.occ[i] || this.prot[i]) return false; if (t === T.ROAD && y < ty0 + td && y >= ty0 && x >= tx0 && x < tx0 + tw) return false; }
    return true;
  }
  // bottom-center tile coords (bx = center column, by = first row below the footprint)
  building(type, bx, by, { force, v, margin = 0 } = {}) {
    const def = BT()[type]; if (!def) return null;
    const tw = Math.ceil(def.w / TILE), td = Math.ceil(def.d / TILE), tx0 = Math.round(bx - tw / 2), ty0 = by - td;
    if (!force && !this.canBuild(tx0, ty0, tw, td, margin)) return null;
    for (let y = ty0; y < ty0 + td; y++) for (let x = tx0; x < tx0 + tw; x++) { if (this.get(x, y) === T.ROAD || this.get(x, y) === T.WATER) this.set(x, y, this.o.ground ?? T.GRASS); this.occ[this.i(x, y)] = 1; }
    for (let x = tx0 - 1; x <= tx0 + tw; x++) { if (this.inb(x, by)) this.res[this.i(x, by)] = 1; }
    const e = this.sc.spawnProp('building', (tx0 + tw / 2) * TILE, by * TILE, { type, v });
    return e ? { e, tx0, ty0, tw, td } : null;
  }
  // a town on an east-west street grid; buildings sit on the north side of each street facing south
  town(cx, cy, o = {}) {
    const n = o.streets ?? 3, span = o.span ?? 14, sp = o.spacing ?? 7, road = o.road ?? T.ROAD, types = o.types || ['hut'];
    const ys = []; for (let i = 0; i < n; i++) ys.push(Math.round(cy - (n - 1) / 2 * sp + i * sp));
    for (const y of ys) this.rect(cx - span, y, span * 2 + 1, 2, road);
    this.rect(cx - 1, ys[0] - 1, 3, ys[n - 1] - ys[0] + 3, road);
    if (o.plaza) { const pr = o.plaza; this.rect(cx - pr, cy - Math.floor(pr * .7), pr * 2 + 1, Math.floor(pr * 1.4) + 1, o.plazaTile ?? T.FLOOR2); this.reserve(cx, cy, pr); }
    const placed = [];
    for (const y of ys) {
      let x = cx - span + 1;
      while (x < cx + span - 1) {
        const type = typeof types === 'function' ? types(this.rng, x, y) : types[(this.rng() * types.length) | 0];
        const def = BT()[type]; const tw = Math.ceil(def.w / TILE);
        if (Math.abs(x + tw / 2 - cx) < tw / 2 + 2) { x = cx + 2; continue; }
        if (this.rng() < (o.skip ?? .12)) { placed.push({ garden: true, x, y }); x += 3; continue; }
        const b = this.building(type, x + tw / 2, y, { v: (this.rng() * 3) | 0 });
        if (b) { placed.push(b); x += tw + (o.gap ?? 1); } else x += 1;
      }
    }
    return { ys, placed };
  }
  // walled arena with one entrance; dir = side of the entrance ('s','n','e','w')
  arena(cx, cy, r, dir = 's', { bossId, floor = T.FLOOR2, wall = T.WALL, shape = 'circle', gapW = 3 } = {}) {
    const inside = (x, y) => shape === 'circle' ? (x - cx) ** 2 + (y - cy) ** 2 <= r * r : Math.abs(x - cx) <= r && Math.abs(y - cy) <= r;
    const ring = (x, y) => shape === 'circle' ? (x - cx) ** 2 + (y - cy) ** 2 <= (r + 2.6) ** 2 : Math.abs(x - cx) <= r + 2 && Math.abs(y - cy) <= r + 2;
    for (let y = cy - r - 4; y <= cy + r + 4; y++) for (let x = cx - r - 4; x <= cx + r + 4; x++) {
      if (!this.inb(x, y)) continue; const i = this.i(x, y);
      if (inside(x, y)) { this.m.tiles[i] = floor; this.m.under[i] = 0; this.res[i] = 1; }
      else if (ring(x, y)) { this.m.tiles[i] = wall; this.m.under[i] = 0; this.prot[i] = 1; }
    }
    // entrance gap
    const D = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] }[dir], gap = [];
    const half = Math.floor(gapW / 2);
    for (let k = 0; k <= r + 4; k++) for (let s = -half; s <= half; s++) {
      const x = cx + D[0] * k + (D[1] ? 0 : 0) + (D[0] ? 0 : s), y = cy + D[1] * k + (D[0] ? s : 0);
      if (!this.inb(x, y)) continue; const i = this.i(x, y);
      if (this.prot[i]) { this.prot[i] = 0; this.m.tiles[i] = floor; this.res[i] = 1; gap.push([x, y, floor]); }
      else if (!inside(x, y) && k > r) { if (WALKBLOCK(this.m.tiles[i])) this.m.tiles[i] = this.o.path ?? T.DIRT; }
    }
    let ex = cx, ey = cy, k = 0; while (k < r + 8) { ex = cx + D[0] * k; ey = cy + D[1] * k; if (!inside(ex, ey) && !this.prot[this.i(ex, ey)] && !gap.some(g => g[0] === ex && g[1] === ey)) break; k++; }
    // gate sits on the outer gap row; anchor a little outside
    const outer = gap.filter(g => (D[0] ? g[0] === cx + D[0] * Math.max(...gap.map(q => Math.abs(q[0] - cx))) : g[1] === cy + D[1] * Math.max(...gap.map(q => Math.abs(q[1] - cy)))));
    const gk = Math.max(...gap.map(q => Math.abs(D[0] ? q[0] - cx : q[1] - cy)));
    const gx = cx + D[0] * gk, gy = cy + D[1] * gk;
    const gateAt = { x: wc(gx), y: wc(gy) + (D[1] > 0 ? 18 : D[1] < 0 ? -10 : 0) };
    const insideP = { x: wc(cx + D[0] * (r - 3)), y: wc(cy + D[1] * (r - 3)) };
    const A = { cx, cy, r, gap, center: { x: wc(cx), y: wc(cy) }, inside: insideP, gate: gateAt, gapX: wc(gx), gapY: wc(gy), bossId, dir, gapW };
    this.world.arena = A; void outer;
    this.anchor('boss_arena', cx, cy, { r: 1 });
    this.anchor('boss_gate', gx + D[0] * 3, gy + D[1] * 3, { r: 1 });
    this.reserve(gx + D[0] * 2, gy + D[1] * 2, 2);
    return A;
  }
  camp(n, tx, ty, o = {}) {
    this.disc(tx, ty, o.r ?? 4, o.ground ?? this.o.path ?? T.DIRT, o.only);
    this.anchor('camp_' + n, tx, ty, { r: 1 });
    this.camps.push({ n, tx, ty, diff: o.diff ?? Math.min(3, n), tents: o.tents ?? 2, style: o.style });
    this.reserve(tx, ty, (o.r ?? 4));
  }
  // carve a secret pocket into a wall mass behind a cracked wall; returns true if placed
  secretNook(tx, ty, dx, dy, o = {}) {
    const cells = []; for (let k = 1; k <= 7; k++) cells.push([tx + dx * k, ty + dy * k]);
    const okWall = (x, y) => this.inb(x, y) && this.get(x, y) === T.WALL && !this.prot[this.i(x, y)] && !this.m.under[this.i(x, y)];
    if (!this.inb(tx, ty) || WALKBLOCK(this.get(tx, ty))) return false;
    for (let k = 0; k < 7; k++) { const [x, y] = cells[k]; for (let s = -2; s <= 2; s++) { const xx = x + (dy ? s : 0), yy = y + (dx ? s : 0); if (!okWall(xx, yy)) return false; } }
    // corridor of 3 then a 3x3 pocket
    const g = o.ground ?? this.o.path ?? T.DIRT;
    for (let k = 1; k <= 3; k++) this.set(cells[k][0], cells[k][1], g);
    const [px, py] = cells[4]; this.rect(px - 1, py - 1, 3, 3, g);
    for (let k = 1; k <= 5; k++) this.res[this.i(cells[k][0], cells[k][1])] = 1;
    const [wx, wy] = cells[0];
    this.later.push(() => { this.sc.spawnProp('cracked_wall', wc(wx), wc(wy), { ground: g }); });
    this.later.push(() => this.sc.spawnProp('chest', wc(px), wc(py), { hidden: true, id: `nook${px}_${py}` }));
    this.world.secrets.push({ x: wc(px), y: wc(py), kind: 'nook' });
    return true;
  }
  // try to find a secret nook spot near (tx,ty) by scanning outward for a wall edge
  secretNear(tx, ty, rad = 10, o) {
    const dirs = [[0, -1], [1, 0], [-1, 0], [0, 1]];
    for (let r = 0; r < rad; r++) for (let k = 0; k < 24; k++) { const x = tx + Math.round((this.rng() - .5) * 2 * r), y = ty + Math.round((this.rng() - .5) * 2 * r); for (const [dx, dy] of dirs) if (this.secretNook(x, y, dx, dy, o)) return true; }
    return false;
  }
  // a wall band crossing column x between y0..y1 becomes a breakable shortcut
  shortcut(x, y0, y1, dir = 'v') {
    const tiles = [];
    for (let k = y0; k <= y1; k++) { const [tx, ty] = dir === 'v' ? [x, k] : [k, x]; if (this.get(tx, ty) === T.WALL && !this.m.under[this.i(tx, ty)] && !this.prot[this.i(tx, ty)]) tiles.push([tx, ty]); else if (tiles.length) break; }
    if (!tiles.length) return false;
    const last = tiles[tiles.length - 1];
    this.later.push(() => this.sc.spawnProp('cracked_wall', wc(last[0]), wc(last[1]), { tiles, ground: this.o.path ?? T.DIRT }));
    this.world.secrets.push({ x: wc(last[0]), y: wc(last[1]), kind: 'shortcut' });
    return true;
  }
  // ---------- reachability ----------
  reachFix(from = 'default') {
    const a = this.sc.anchors[from]; if (!a) return;
    const sx = Math.floor(a.x / TILE), sy = Math.floor(a.y / TILE);
    let seen = floodFill(this.m, sx, sy);
    for (const name in this.sc.anchors) {
      const p = this.sc.anchors[name], tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
      if (seen[this.i(tx, ty)]) continue;
      // BFS from anchor through anything except protected/building tiles to the nearest reached tile
      const prev = new Int32Array(this.w * this.h).fill(-1), q = [this.i(tx, ty)]; prev[q[0]] = q[0]; let hit = -1;
      for (let qi = 0; qi < q.length && hit < 0; qi++) { const c = q[qi], x = c % this.w, y = (c / this.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= this.w - 1 || ny >= this.h - 1) continue; const ni = this.i(nx, ny); if (prev[ni] >= 0 || this.prot[ni] || this.m.under[ni]) continue; prev[ni] = c; if (seen[ni]) { hit = ni; break; } q.push(ni); } }
      if (hit < 0) { console.warn('[world] cannot connect anchor', name); continue; }
      for (let c = prev[hit]; c !== prev[c]; c = prev[c]) { const t = this.m.tiles[c]; if (t === T.WATER || t === T.PIT) this.m.tiles[c] = T.BRIDGE; else if (t === T.WALL) this.m.tiles[c] = this.o.path ?? T.DIRT; }
      { const c = this.i(tx, ty); if (WALKBLOCK(this.m.tiles[c])) this.m.tiles[c] = this.o.path ?? T.DIRT; }
      seen = floodFill(this.m, sx, sy);
    }
    return seen;
  }
  // ---------- scatter (connectivity-safe) ----------
  freeFor(x, y, solid) {
    if (x < 2 || y < 2 || x >= this.w - 2 || y >= this.h - 2) return false;
    const i = this.i(x, y), t = this.m.tiles[i];
    if (!GROUNDS.has(t) || t === T.BRIDGE || (this.res[i] && !this._force) || this.occ[i] || this.amask[i]) return false;
    if (solid) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const j = this.i(x + dx, y + dy), tt = this.m.tiles[j]; if (WALKBLOCK(tt) || this.occ[j]) return false; }
    return true;
  }
  place(id, x, y, opts = {}, solid = true) { this._force = true; const e = this.put(id, x, y, { nojit: true, ...opts }, solid); this._force = false; return e; }
  put(id, x, y, opts = {}, solid = true) {
    if (!this.freeFor(x, y, solid)) return null;
    if (solid) this.occ[this.i(x, y)] = 1; else this.res[this.i(x, y)] = 1;
    const jx = opts.nojit ? 0 : (this.rng() - .5) * 14, jy = opts.nojit ? 0 : (this.rng() - .5) * 10;
    return this.sc.spawnProp(id, wc(x) + jx, wc(y) + jy + (solid ? 6 : 0), opts);
  }
  scatter(id, count, { area, on, solid = true, opts, density, tries = 30 } = {}) {
    let n = 0;
    for (let k = 0; k < count * tries && n < count; k++) {
      let x, y; if (area) { x = Math.round(area.x + (this.rng() - .5) * 2 * area.r); y = Math.round(area.y + (this.rng() - .5) * 2 * area.r); if ((x - area.x) ** 2 + (y - area.y) ** 2 > area.r * area.r) continue; } else { x = 2 + ((this.rng() * (this.w - 4)) | 0); y = 2 + ((this.rng() * (this.h - 4)) | 0); }
      if (on && !on.includes(this.get(x, y))) continue;
      if (density && this.rng() > density(x, y)) continue;
      const o = typeof opts === 'function' ? opts(this.rng, x, y) : opts;
      if (this.put(id, x, y, o, solid)) n++;
    }
    return n;
  }
  forest(kinds, count, o = {}) { return this.scatter('tree', count, { ...o, opts: (rng) => ({ kind: kinds[(rng() * kinds.length) | 0] }) }); }
  fence(tiles, style) { const ok = tiles.filter(([x, y]) => this.freeFor(x, y, false) && !WALKBLOCK(this.get(x, y))); for (const [x, y] of ok) this.occ[this.i(x, y)] = 1; fenceRun(this.sc, ok, style); }
  // ---------- final population ----------
  finish(o = {}) {
    const sc = this.sc, A = sc.anchors, age = this.age;
    for (const f of this.later) f();
    // core props
    if (A.outlet) { sc.spawnProp('outlet', A.outlet.x, A.outlet.y, { id: 'outlet' }); sc.spawns.outlet = { x: A.outlet.x, y: A.outlet.y + 50 }; }
    if (A.outlet_2) { sc.spawnProp('outlet', A.outlet_2.x, A.outlet_2.y, { id: 'outlet_2' }); sc.spawns.outlet_2 = { x: A.outlet_2.x, y: A.outlet_2.y + 50 }; }
    if (A.exit) { sc.spawnProp('exit', A.exit.x, A.exit.y); sc.spawns.exit = { x: A.exit.x, y: A.exit.y + 50 }; }
    const Ar = this.world.arena; if (Ar && Ar.bossId) sc.spawnProp('boss_gate', Ar.gate.x, Ar.gate.y, { bossId: Ar.bossId, gapW: Ar.gapW });
    sc.spawns.default = A.default;
    // camps: tents, campfires, crates + enemies
    const campStyle = o.camp || {};
    for (const c of this.camps) {
      this.put('campfire', c.tx, c.ty + 1, {}, false);
      for (let k = 0; k < c.tents; k++) { const a = this.rng() * 6.28; this.put('tent', Math.round(c.tx + Math.cos(a) * 3), Math.round(c.ty + Math.sin(a) * 2.4), campStyle.tent || {}); }
      for (let k = 0; k < 3; k++) this.put(this.rng() < .5 ? 'crate' : 'barrel', Math.round(c.tx + (this.rng() - .5) * 6), Math.round(c.ty + (this.rng() - .5) * 5), {}, false);
      if (campStyle.banner) this.put('banner', c.tx + 2, c.ty - 2, { color: campStyle.banner }, false);
    }
    this.spawnEnemies(o);
    // critters
    for (const [kind, n, where] of (o.critters || [])) { for (let k = 0; k < n; k++) { const c = where ? sc.map.randomFloor(this.rng, where, 240) : sc.map.randomFloor(this.rng); sc.spawnProp('critter', c.x, c.y, { kind }); } }
    // dropped wallet
    const dl = G.state?.droppedLoot; if (dl && dl.region === sc.regionId && dl.gold > 0) sc.spawnProp('lost_wallet', dl.x, dl.y, { gold: dl.gold });
  }
  spawnEnemies(o = {}) {
    const sc = this.sc, age = this.age, A = sc.anchors;
    const api = R.enemyApi, table = R.spawnTables?.[age];
    const fallback = (x, y, diff) => { if (!table || !table.length) return; const tot = table.reduce((s, r) => s + (r.weight || 1), 0); let k = this.rng() * tot, pick = table[0]; for (const r of table) { k -= r.weight || 1; if (k <= 0) { pick = r; break; } } const [lo, hi] = pick.group || [1, 2]; const n = lo + ((this.rng() * (hi - lo + 1)) | 0) + (diff > 2 ? 1 : 0); for (let i = 0; i < n; i++) { const p = sc.map.randomFloor(this.rng, { x, y }, 90); sc.spawnEnemy(pick.id, p.x, p.y, { camp: true }); } };
    const spawn = (x, y, diff) => { try { if (api?.spawnCamp) api.spawnCamp(sc, x, y, age, diff); else fallback(x, y, diff); } catch (e) { console.error('[world] spawnCamp', e); } };
    for (const c of this.camps) { const p = A['camp_' + c.n]; if (p) spawn(p.x, p.y, c.diff); }
    // roamers, away from the spawn point and the town
    const safe = [A.default, A.town, A.outlet, A.exit].filter(Boolean);
    let n = 0, tries = 0; const want = o.roamers ?? 7;
    while (n < want && tries++ < 200) {
      const p = sc.map.randomFloor(this.rng); if (safe.some(s => Math.hypot(s.x - p.x, s.y - p.y) < 14 * TILE)) continue;
      if (this.world.arena && Math.hypot(p.x - this.world.arena.center.x, p.y - this.world.arena.center.y) < (this.world.arena.r + 4) * TILE) continue;
      const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE); if (this.res[this.i(tx, ty)] && this.m.tiles[this.i(tx, ty)] !== T.ROAD) continue;
      if (table && table.length) fallback(p.x, p.y, 0); else spawn(p.x, p.y, 0);
      n++;
    }
  }
}
const BT = () => BUILDING_TYPES;
