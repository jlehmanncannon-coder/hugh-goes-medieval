// World toolkit: colors, wobbly shapes, sprite cache, value noise, flood fill.
import { T, TILE } from '../core/map.js';
import { makeRng, hashStr } from '../core/math.js';

export const INK = '#1b1426';
export { T, TILE, makeRng, hashStr };

// ---------- color ----------
const shadeCache = new Map();
function parse(hex) {
  if (hex.startsWith('rgb')) { const m = hex.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]]; }
  let c = hex.slice(1); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}
const toHex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
// amt in -1..1: negative darkens toward black (slightly purple ink), positive lightens toward white
export function shade(hex, amt) {
  const k = hex + amt; let v = shadeCache.get(k); if (v) return v;
  const [r, g, b] = parse(hex);
  v = amt < 0 ? toHex(r * (1 + amt) + 27 * -amt * .4, g * (1 + amt) + 20 * -amt * .4, b * (1 + amt) + 38 * -amt * .4) : toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  shadeCache.set(k, v); return v;
}
export function mix(a, b, t) { const A = parse(a), B = parse(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
export function rgba(hex, a) { const [r, g, b] = parse(hex); return `rgba(${r},${g},${b},${a})`; }

// ---------- shapes ----------
export function ol(g, fill, lw = 3, stroke = INK) { if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); }
// wobbly closed blob through n points around an ellipse
export function blob(g, cx, cy, rx, ry, rng, wob = .12, n = 10, rot = 0) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = rot + i / n * Math.PI * 2; const k = 1 + (rng() - .5) * 2 * wob; pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
  g.beginPath();
  for (let i = 0; i <= n; i++) { const p = pts[i % n], q = pts[(i + 1) % n]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 0) g.moveTo(mx, my); else g.quadraticCurveTo(p[0], p[1], mx, my); }
  g.closePath();
}
export function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); }
export function poly(g, pts) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); }
export function line(g, x0, y0, x1, y1, color = INK, w = 3) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = color; g.stroke(); }
export function shadowEll(g, x, y, rx, ry, a = .28) { g.fillStyle = `rgba(10,5,20,${a})`; ell(g, x, y, rx, ry); g.fill(); }

// ---------- sprite cache (prerendered at 2x) ----------
const SPR = new Map();
export function sprite(key, w, h, ax, ay, fn, scale = 2) {
  let s = SPR.get(key);
  if (!s) {
    const c = document.createElement('canvas'); c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
    const g = c.getContext('2d'); g.scale(scale, scale); g.translate(ax, ay); g.lineJoin = 'round'; g.lineCap = 'round';
    try { fn(g, makeRng(hashStr(key))); } catch (e) { console.error('[world sprite]', key, e); }
    s = { c, w, h, ax, ay }; SPR.set(key, s);
  }
  return s;
}
export function blit(ctx, s, x = 0, y = 0) { ctx.drawImage(s.c, x - s.ax, y - s.ay, s.w, s.h); }

// ---------- noise ----------
function ih(x, y, s) { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function noise2(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = ih(xi, yi, s), b = ih(xi + 1, yi, s), c = ih(xi, yi + 1, s), d = ih(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, s = 0, oct = 3) { let t = 0, amp = 1, f = 1, norm = 0; for (let i = 0; i < oct; i++) { t += noise2(x * f, y * f, s + i * 17) * amp; norm += amp; amp *= .5; f *= 2; } return t / norm; }
export const hash01 = (x, y, s = 0) => ih(x, y, s);

// ---------- map helpers ----------
export const WALKBLOCK = t => t === T.WALL || t === T.WATER || t === T.PIT;
export function floodFill(map, sx, sy) {
  const w = map.w, h = map.h, seen = new Uint8Array(w * h);
  if (!map.inb(sx, sy) || WALKBLOCK(map.get(sx, sy))) return seen;
  const st = [sx + sy * w]; seen[sx + sy * w] = 1;
  while (st.length) {
    const i = st.pop(), x = i % w, y = (i / w) | 0;
    if (x > 0 && !seen[i - 1] && !WALKBLOCK(map.tiles[i - 1])) { seen[i - 1] = 1; st.push(i - 1); }
    if (x < w - 1 && !seen[i + 1] && !WALKBLOCK(map.tiles[i + 1])) { seen[i + 1] = 1; st.push(i + 1); }
    if (y > 0 && !seen[i - w] && !WALKBLOCK(map.tiles[i - w])) { seen[i - w] = 1; st.push(i - w); }
    if (y < h - 1 && !seen[i + w] && !WALKBLOCK(map.tiles[i + w])) { seen[i + w] = 1; st.push(i + w); }
  }
  return seen;
}
// drop cached chunks around a tile (neighbour-aware tiles need it)
export function invalidate(map, tx, ty) {
  for (let y = ty - 1; y <= ty + 1; y++) for (let x = tx - 1; x <= tx + 1; x++) map.chunks.delete(`${Math.floor(x / 16)},${Math.floor(y / 16)}`);
  map.version = (map.version || 0) + 1;
}
export const tc = v => Math.floor(v / TILE);        // world px -> tile
export const wc = t => t * TILE + TILE / 2;          // tile -> world px (center)
