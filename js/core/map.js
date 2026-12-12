// Tile map with collision, line of sight and chunked pre-rendering.
import { R } from './registry.js';
import { makeRng, hashStr } from './math.js';
export const T = { FLOOR: 0, WALL: 1, WATER: 2, ROAD: 3, GRASS: 4, DIRT: 5, FLOOR2: 6, PIT: 7, BRIDGE: 8, FLOOR3: 9 };
// walk-blocking tiles; shot-blocking tiles
const WALK_BLOCK = new Set([T.WALL, T.WATER, T.PIT]);
const SHOT_BLOCK = new Set([T.WALL]);
export const TILE = 40;
const CHUNK = 16;
export class TileMap {
  constructor(w, h, biome = 'default', fill = T.FLOOR) {
    this.w = w; this.h = h; this.size = TILE; this.biome = biome;
    this.tiles = new Uint8Array(w * h).fill(fill);
    this.chunks = new Map(); this.dirty = true;
  }
  get pw() { return this.w * TILE; } get ph() { return this.h * TILE; }
  inb(tx, ty) { return tx >= 0 && ty >= 0 && tx < this.w && ty < this.h; }
  get(tx, ty) { return this.inb(tx, ty) ? this.tiles[ty * this.w + tx] : T.WALL; }
  set(tx, ty, v) { if (this.inb(tx, ty)) { this.tiles[ty * this.w + tx] = v; this.chunks.delete(`${tx / CHUNK | 0},${ty / CHUNK | 0}`); } }
  fillRect(tx, ty, w, h, v) { for (let y = ty; y < ty + h; y++) for (let x = tx; x < tx + w; x++) this.set(x, y, v); }
  fillCircle(cx, cy, r, v) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) this.set(x, y, v); }
  at(x, y) { return this.get(Math.floor(x / TILE), Math.floor(y / TILE)); }
  walkBlocked(x, y, flying) { const t = this.at(x, y); return flying ? t === T.WALL : WALK_BLOCK.has(t); }
  shotBlocked(x, y) { return SHOT_BLOCK.has(this.at(x, y)); }
  // push circle out of blocking tiles. Returns true if collided.
  collide(e) {
    let hit = false; const r = e.r;
    const minX = Math.floor((e.x - r) / TILE), maxX = Math.floor((e.x + r) / TILE);
    const minY = Math.floor((e.y - r) / TILE), maxY = Math.floor((e.y + r) / TILE);
    for (let ty = minY; ty <= maxY; ty++) for (let tx = minX; tx <= maxX; tx++) {
      const t = this.get(tx, ty); if (e.flying ? t !== T.WALL : !WALK_BLOCK.has(t)) continue;
      const nx = Math.max(tx * TILE, Math.min(e.x, tx * TILE + TILE)), ny = Math.max(ty * TILE, Math.min(e.y, ty * TILE + TILE));
      let dx = e.x - nx, dy = e.y - ny; const d2 = dx * dx + dy * dy;
      if (d2 < r * r) {
        hit = true;
        if (d2 === 0) { // center inside tile: push out along shortest axis
          const cx = tx * TILE + TILE / 2, cy = ty * TILE + TILE / 2; dx = e.x - cx; dy = e.y - cy;
          if (Math.abs(dx) > Math.abs(dy)) e.x = cx + Math.sign(dx || 1) * (TILE / 2 + r); else e.y = cy + Math.sign(dy || 1) * (TILE / 2 + r);
        } else { const d = Math.sqrt(d2); e.x += dx / d * (r - d); e.y += dy / d * (r - d); }
      }
    }
    return hit;
  }
  // line of sight for shots / AI vision
  los(x0, y0, x1, y1, step = TILE / 3) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / step);
    for (let i = 1; i < n; i++) { const t = i / n; if (this.shotBlocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)) return false; }
    return true;
  }
  // find a random walkable point (world px) via rng, optionally near (x,y) within radius
  randomFloor(rng, near, radius = 400, tries = 200) {
    if (!rng.range) { const f = rng; rng = () => f(); rng.range = (lo, hi) => lo + f() * (hi - lo); }
    for (let i = 0; i < tries; i++) {
      const x = near ? near.x + rng.range(-radius, radius) : rng.range(TILE, this.pw - TILE);
      const y = near ? near.y + rng.range(-radius, radius) : rng.range(TILE, this.ph - TILE);
      if (!this.walkBlocked(x, y) && !this.walkBlocked(x + 16, y) && !this.walkBlocked(x - 16, y) && !this.walkBlocked(x, y + 16) && !this.walkBlocked(x, y - 16)) return { x, y };
    }
    return near ? { x: near.x, y: near.y } : { x: this.pw / 2, y: this.ph / 2 };
  }
  // draw visible chunks. view = {x0,y0,x1,y1} world rect
  draw(ctx, view) {
    const ts = R.tiles[this.biome] || R.tiles.default;
    const cs = CHUNK * TILE;
    for (let cy = Math.max(0, Math.floor(view.y0 / cs)); cy <= Math.min(Math.ceil(this.h / CHUNK) - 1, Math.floor(view.y1 / cs)); cy++)
      for (let cx = Math.max(0, Math.floor(view.x0 / cs)); cx <= Math.min(Math.ceil(this.w / CHUNK) - 1, Math.floor(view.x1 / cs)); cx++) {
        const key = `${cx},${cy}`; let c = this.chunks.get(key);
        if (!c) { c = this.renderChunk(cx, cy, ts); this.chunks.set(key, c); }
        ctx.drawImage(c, cx * cs - 2, cy * cs - 2, c.width + 1, c.height + 1);
      }
  }
  renderChunk(cx, cy, ts) {
    const pad = 2, c = document.createElement('canvas'); c.width = c.height = CHUNK * TILE + pad * 2;
    const g = c.getContext('2d'); g.translate(pad, pad);
    for (let ty = 0; ty < CHUNK; ty++) for (let tx = 0; tx < CHUNK; tx++) {
      const gx = cx * CHUNK + tx, gy = cy * CHUNK + ty; if (!this.inb(gx, gy)) continue;
      const t = this.get(gx, gy); const rng = makeRng(hashStr(`${gx},${gy},${this.biome}`));
      g.save(); g.translate(tx * TILE, ty * TILE);
      if (ts?.draw) ts.draw(g, t, gx, gy, TILE, rng, this); else { g.fillStyle = ['#6a8a4a', '#3b3347', '#2f6db5', '#b09a6a', '#5c8a3c', '#8a6a4a', '#7a7a7a', '#111', '#8a5a2a', '#666'][t] || '#f0f'; g.fillRect(0, 0, TILE, TILE); }
      g.restore();
    }
    return c;
  }
}
