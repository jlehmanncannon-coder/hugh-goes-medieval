// World systems: region title cards, minimap, ambient particles, water/lava shimmer, chunk eviction.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { T, TILE, INK, shade, rgba, hash01 } from './util.js';
import { outletKey } from './props_interact.js';

// ---------------- title card ----------------
const card = { t: -1, name: '', sub: '', tag: '', color: '#ffc53d' };
let lastRegion = null;
bus.on('region:entered', ({ scene, region }) => {
  if (!scene || scene.kind !== 'world') return;
  scene.darkness = region.darkness ?? scene.darkness;
  if (scene.regionId === lastRegion) return; lastRegion = scene.regionId;
  const age = R.ages[region.age ?? 0];
  card.t = 0; card.name = region.name || scene.regionId;
  card.sub = scene.regionId === 'lair' ? `${R.ages[G.age]?.name || ''} · Year ${G.state?.year ?? ''}` : region.age != null ? `${age?.name || ''}${age ? ` · ${age.years[0]}–${age.years[1]}` : ''}` : '';
  card.tag = region.tagline || ''; card.color = age?.color || '#ffc53d';
});
bus.on('game:new', () => { lastRegion = null; });
bus.on('game:loaded', () => { lastRegion = null; });
function drawCard(ctx, scene) {
  if (card.t < 0) return; card.t += 1 / 60; const T_ = 2.6; if (card.t > T_) { card.t = -1; return; }
  const k = card.t, a = k < .35 ? k / .35 : k > T_ - .6 ? (T_ - k) / .6 : 1, W = G.w, H = G.h;
  const y = H * .24 + (1 - a) * -14;
  ctx.save(); ctx.globalAlpha = a;
  const grd = ctx.createLinearGradient(0, y - 70, 0, y + 70); grd.addColorStop(0, 'rgba(18,13,28,0)'); grd.addColorStop(.5, 'rgba(18,13,28,.55)'); grd.addColorStop(1, 'rgba(18,13,28,0)'); ctx.fillStyle = grd; ctx.fillRect(0, y - 70, W, 140);
  const size = Math.min(64, W / 11);
  ctx.font = `${size}px 'Luckiest Guy', Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(card.name, W / 2, y + 4); ctx.strokeText(card.name, W / 2, y);
  ctx.fillStyle = card.color; ctx.fillText(card.name, W / 2, y + 3); ctx.fillStyle = '#fff4dc'; ctx.fillText(card.name, W / 2, y);
  const tw = Math.min(W * .7, ctx.measureText(card.name).width + 120) * Math.min(1, k * 2);
  ctx.fillStyle = card.color; ctx.fillRect(W / 2 - tw / 2, y + size * .55, tw, 4); ctx.fillStyle = INK; ctx.fillRect(W / 2 - tw / 2, y + size * .55 + 4, tw, 2);
  ctx.font = `900 ${Math.round(size * .3)}px Nunito, sans-serif`; ctx.lineWidth = 5; ctx.strokeText(card.sub, W / 2, y + size * .85); ctx.fillStyle = '#ffc53d'; ctx.fillText(card.sub, W / 2, y + size * .85);
  if (card.tag) { ctx.font = `italic 700 ${Math.round(size * .26)}px Nunito, sans-serif`; ctx.strokeText(card.tag, W / 2, y + size * 1.25); ctx.fillStyle = '#e8e0f0'; ctx.fillText(card.tag, W / 2, y + size * 1.25); }
  ctx.restore(); ctx.textBaseline = 'alphabetic';
}

// ---------------- minimap ----------------
function tileColor(ts, t, under) {
  const P = ts?.P; if (!P) return '#555';
  if (t === T.WALL) { if (under) return shade(P.g[under - 1]?.base || '#556', -.35); return shade(P.wall.top, -.15); }
  if (t === T.WATER) return P.water.base;
  if (t === T.PIT) return P.pit?.base || '#08060c';
  if (t === T.BRIDGE) return P.bridge?.color || '#8a6034';
  const c = P.g[t]?.base || '#666';
  return t === T.ROAD ? shade(c, .12) : c;
}
const mmCache = new WeakMap();
function mmCanvas(map) {
  let c = mmCache.get(map); const ver = map.version || 0;
  if (c && c.ver === ver) return c.cv;
  const ts = R.tiles[map.biome]; const cv = c?.cv || document.createElement('canvas'); cv.width = map.w; cv.height = map.h;
  const g = cv.getContext('2d'), img = g.createImageData(map.w, map.h), d = img.data, cache = new Map();
  for (let i = 0; i < map.w * map.h; i++) {
    const t = map.tiles[i], u = map.under ? map.under[i] : 0, key = t * 64 + u;
    let rgb = cache.get(key); if (!rgb) { const hx = tileColor(ts, t, u); const m = hx.match(/^#(..)(..)(..)$/); rgb = m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : (hx.match(/\d+/g) || [80, 80, 80]).map(Number); cache.set(key, rgb); }
    d[i * 4] = rgb[0]; d[i * 4 + 1] = rgb[1]; d[i * 4 + 2] = rgb[2]; d[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0); mmCache.set(map, { cv, ver }); return cv;
}
function marker(ctx, x, y, kind, t) {
  ctx.lineWidth = 2; ctx.strokeStyle = INK;
  if (kind === 'outlet' || kind === 'outlet?') { ctx.fillStyle = kind === 'outlet' ? '#7affea' : 'rgba(122,255,234,.35)'; ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 4, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (kind === 'exit') { ctx.fillStyle = '#ffc53d'; ctx.beginPath(); ctx.rect(x - 3.5, y - 3.5, 7, 7); ctx.fill(); ctx.stroke(); }
  else if (kind === 'boss') { ctx.fillStyle = '#e0364c'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - 2, y - 1.5, 1.5, 1.5); ctx.fillRect(x + .5, y - 1.5, 1.5, 1.5); }
  else if (kind === 'wallet') { ctx.fillStyle = '#c05aff'; ctx.beginPath(); ctx.arc(x, y, 4 + Math.sin(t * 6), 0, 7); ctx.fill(); ctx.stroke(); }
  else if (kind === 'enemy') { ctx.fillStyle = '#ff5a6e'; ctx.fillRect(x - 1.2, y - 1.2, 2.4, 2.4); }
  else if (kind === 'npc') { ctx.fillStyle = '#ffe9a0'; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); }
}
function star(ctx, x, y, r, col) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
R.minimap = {
  scale: 3,
  draw(ctx, scene, x, y, w, h) {
    if (!scene?.map) return; const map = scene.map, p = scene.player || { x: map.pw / 2, y: map.ph / 2 };
    const s = this.scale, cv = mmCanvas(map), ptx = p.x / TILE, pty = p.y / TILE;
    const ox = x + w / 2 - ptx * s, oy = y + h / 2 - pty * s;
    ctx.save(); ctx.fillStyle = R.tiles[map.biome]?.void || '#111'; ctx.fillRect(x, y, w, h);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, ox, oy, map.w * s, map.h * s); ctx.imageSmoothingEnabled = true;
    const toM = (wx, wy) => [ox + wx / TILE * s, oy + wy / TILE * s];
    const inBox = (mx, my) => mx > x + 3 && mx < x + w - 3 && my > y + 3 && my < y + h - 3;
    for (const e of scene.entities) {
      if (e.dead) continue; let k = null;
      if (e.tags?.has('outlet')) k = e.discovered ? 'outlet' : 'outlet?'; else if (e.tags?.has('exit')) k = 'exit'; else if (e.tags?.has('boss_gate')) k = e.isOpen ? null : 'boss'; else if (e.tags?.has('lost_wallet')) k = 'wallet'; else if (e.team === 'enemy' && Math.hypot(e.x - p.x, e.y - p.y) < 700) k = 'enemy'; else if (e.npcId || e.tags?.has('npc')) k = 'npc';
      if (!k) continue; const [mx, my] = toM(e.x, e.y); if (inBox(mx, my)) marker(ctx, mx, my, k, scene.time);
    }
    // objective: on map, or an arrow at the edge
    const o = R.objective;
    if (o && o.x != null && (!o.region || o.region === scene.regionId)) {
      let [mx, my] = toM(o.x, o.y); const pulse = 5 + Math.sin(scene.time * 5) * 1.2;
      if (inBox(mx, my)) star(ctx, mx, my, pulse + 1, '#ffc53d');
      else { const cx = x + w / 2, cy = y + h / 2, a = Math.atan2(my - cy, mx - cx), r = Math.min(w, h) / 2 - 9; mx = cx + Math.cos(a) * r; my = cy + Math.sin(a) * r; ctx.save(); ctx.translate(mx, my); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-5, -6); ctx.lineTo(-2, 0); ctx.lineTo(-5, 6); ctx.closePath(); ctx.fillStyle = '#ffc53d'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore(); }
    }
    // player arrow
    const cx = x + w / 2, cy = y + h / 2, a = p.face ?? 0;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -6); ctx.lineTo(-3, 0); ctx.lineTo(-6, 6); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
    // region name strip
    const nm = scene.region?.name || ''; ctx.font = '900 10px Nunito, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(18,13,28,.7)'; ctx.fillRect(x, y + h - 15, w, 15); ctx.fillStyle = '#fff4dc'; ctx.fillText(nm, x + 5, y + h - 4);
    ctx.restore();
  },
  // full map snapshot for the world map screen
  canvas(map) { return mmCanvas(map); },
};

// ---------------- ambient particles ----------------
const AMB = {
  fireflies: { n: 40, col: ['#e8ff80', '#b8ff60'], size: 2.4, glow: true, vy: [-6, 6], vx: [-8, 8], wob: 1.5 },
  leaves: { n: 26, col: ['#e0a040', '#c06a2a', '#8ac040'], size: 4, vy: [20, 34], vx: [20, 40], spin: true },
  petals: { n: 30, col: ['#ff9ac0', '#fff0f4', '#ffd0e0'], size: 3.2, vy: [16, 26], vx: [14, 30], spin: true },
  soot: { n: 60, col: ['#2a2428', '#4a4448', '#1a1418'], size: 2.6, vy: [10, 22], vx: [-6, 10] },
  steam: { n: 18, col: ['rgba(255,255,255,.25)'], size: 10, vy: [-14, -6], vx: [-4, 4], fade: true },
  dust: { n: 40, col: ['#e8c890', '#d0a870'], size: 2, vy: [-2, 4], vx: [40, 70] },
  spores: { n: 45, col: ['#9affe0', '#ff9ae0', '#e0ff9a'], size: 2.6, glow: true, vy: [-12, -4], vx: [-6, 6], wob: 2 },
  embers: { n: 50, col: ['#ffb040', '#ff6a20', '#ffe070'], size: 2.4, glow: true, vy: [-40, -20], vx: [-10, 10], wob: 1 },
  hive: { n: 40, col: ['#c05aff', '#b0ff60'], size: 2.4, glow: true, vy: [-10, -2], vx: [-6, 6], wob: 2 },
  motes: { n: 25, col: ['#fff4dc', '#ffe9a0'], size: 1.8, glow: true, vy: [-6, 0], vx: [-4, 4], wob: 1 },
  stars: { n: 30, col: ['#cfe0ff', '#ffffff'], size: 1.6, glow: true, vy: [-2, 2], vx: [-2, 2], wob: .5 },
};
function ambUpdate(dt, scene) {
  const kind = scene.region?.ambient; if (!kind || !AMB[kind]) return; const A = AMB[kind];
  const v = scene.view(); const list = scene._amb || (scene._amb = []);
  while (list.length < A.n) list.push(newMote(A, v, list.length < A.n * .9 && list.length === 0 ? false : true));
  for (const m of list) {
    m.x += (m.vx + Math.sin(scene.time * (A.wob || 0) + m.ph) * 10 * (A.wob ? 1 : 0)) * dt; m.y += m.vy * dt; m.a += m.va * dt; m.life += dt;
    if (m.x < v.x0 - 60 || m.x > v.x1 + 60 || m.y < v.y0 - 60 || m.y > v.y1 + 60) Object.assign(m, newMote(A, v, true));
  }
}
function newMote(A, v, edge) {
  const r = Math.random; let x = v.x0 + r() * (v.x1 - v.x0), y = v.y0 + r() * (v.y1 - v.y0);
  if (edge) { const vx = A.vx[0] + (A.vx[1] - A.vx[0]) * .5, vy = A.vy[0] + (A.vy[1] - A.vy[0]) * .5; if (Math.abs(vx) > Math.abs(vy)) x = vx > 0 ? v.x0 - 40 : v.x1 + 40; else if (Math.abs(vy) > 2) y = vy > 0 ? v.y0 - 40 : v.y1 + 40; }
  return { x, y, vx: A.vx[0] + r() * (A.vx[1] - A.vx[0]), vy: A.vy[0] + r() * (A.vy[1] - A.vy[0]), col: A.col[(r() * A.col.length) | 0], ph: r() * 6.28, a: r() * 6, va: (r() - .5) * 6, life: 0, s: A.size * (.7 + r() * .6) };
}
function ambDraw(ctx, scene) {
  const kind = scene.region?.ambient; const A = AMB[kind]; const list = scene._amb; if (!A || !list) return;
  for (const m of list) {
    const tw = A.glow ? .55 + Math.sin(scene.time * 3 + m.ph) * .45 : 1;
    ctx.globalAlpha = Math.min(1, m.life) * tw;
    if (A.glow) { ctx.fillStyle = rgba(m.col.startsWith('#') ? m.col : '#ffffff', .25); ctx.beginPath(); ctx.arc(m.x, m.y, m.s * 3, 0, 7); ctx.fill(); }
    ctx.fillStyle = m.col;
    if (A.spin) { ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); ctx.beginPath(); ctx.ellipse(0, 0, m.s, m.s * .5, 0, 0, 7); ctx.fill(); ctx.restore(); }
    else { ctx.beginPath(); ctx.arc(m.x, m.y, m.s, 0, 7); ctx.fill(); }
  }
  ctx.globalAlpha = 1;
}

// ---------------- water / lava shimmer (drawn over cached chunks) ----------------
function shimmer(ctx, scene) {
  const map = scene.map, ts = R.tiles[map.biome]; if (!ts?.P) return; const style = ts.P.water.style, t = scene.time;
  const v = scene.view(); const x0 = Math.max(0, Math.floor(v.x0 / TILE)), x1 = Math.min(map.w - 1, Math.floor(v.x1 / TILE)), y0 = Math.max(0, Math.floor(v.y0 / TILE)), y1 = Math.min(map.h - 1, Math.floor(v.y1 / TILE));
  const lava = style === 'lava', goo = style === 'goo';
  ctx.lineWidth = 2;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (map.tiles[ty * map.w + tx] !== T.WATER) continue;
    const h = hash01(tx, ty, 3), ph = t * (lava ? .8 : 1.6) + h * 12;
    const px = tx * TILE, py = ty * TILE;
    if (lava) { const a = .12 + Math.sin(ph) * .1; ctx.fillStyle = `rgba(255,220,90,${Math.max(0, a)})`; ctx.fillRect(px, py, TILE, TILE); if (h < .2) { const k = (t * .7 + h * 5) % 1; ctx.fillStyle = `rgba(255,240,150,${(1 - k) * .8})`; ctx.beginPath(); ctx.arc(px + 10 + h * 100 % 20, py + 20, 2 + k * 6, 0, 7); ctx.fill(); } continue; }
    if (h < .35) { const k = (Math.sin(ph) + 1) / 2; ctx.strokeStyle = goo ? `rgba(230,255,170,${k * .5})` : `rgba(255,255,255,${k * .45})`; const ox = px + 6 + h * 70 % 24, oy = py + 10 + (h * 130) % 22; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.quadraticCurveTo(ox + 4, oy - 2 - k * 2, ox + 9, oy); ctx.stroke(); }
    if (goo && h > .9) { const k = (t * .5 + h * 7) % 1; ctx.strokeStyle = `rgba(240,255,190,${(1 - k) * .8})`; ctx.beginPath(); ctx.arc(px + 20, py + 20, 2 + k * 6, 0, 7); ctx.stroke(); }
  }
}
// ---------------- chunk eviction (core caches every chunk forever) ----------------
let evictT = 0;
function evict(dt, scene) {
  if ((evictT -= dt) > 0) return; evictT = 2; const m = scene.map; if (!m || m.chunks.size < 36) return;
  const cs = 16 * TILE, c = scene.cam, ccx = c.x / cs, ccy = c.y / cs;
  for (const k of m.chunks.keys()) { const [x, y] = k.split(',').map(Number); if (Math.abs(x + .5 - ccx) > 3.2 || Math.abs(y + .5 - ccy) > 2.8) m.chunks.delete(k); }
}
R.systems.push({
  id: 'world',
  update(dt, scene) { if (scene.kind !== 'world') return; ambUpdate(dt, scene); evict(dt, scene); },
  drawGround(ctx, scene) { shimmer(ctx, scene); },
  drawWorld(ctx, scene) { ambDraw(ctx, scene); },
  drawScreen(ctx, scene) { drawCard(ctx, scene); },
});
export { outletKey };
