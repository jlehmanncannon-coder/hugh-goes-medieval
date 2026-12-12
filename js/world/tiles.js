// Tileset factory: turns a biome palette config into R.tiles[biome] = { void, draw(...) }.
// Neighbour-aware: scalloped soft ground edges, curbs on built ground, 3/4 walls with a
// top face + front face, shorelines with banks and foam, bridges, pit faces.
import { R } from '../core/registry.js';
import { T, INK, shade, mix, rgba, ell, poly, line, noise2, fbm, hash01 } from './util.js';

const GROUND = [T.FLOOR, T.GRASS, T.DIRT, T.ROAD, T.FLOOR2, T.FLOOR3];

export function makeTileset(id, P) {
  const isWall = (map, x, y) => { if (!map.inb(x, y)) return true; return map.tiles[y * map.w + x] === T.WALL && !(map.under && map.under[y * map.w + x]); };
  const groundOf = (map, x, y) => { if (!map.inb(x, y)) return -1; const i = y * map.w + x, t = map.tiles[i]; if (t === T.WALL && map.under && map.under[i]) return map.under[i] - 1; return t; };
  const wetOf = t => t === T.WATER || t === T.BRIDGE;
  const gcfg = t => P.g[t] || P.g[T.FLOOR];

  function draw(g, t, tx, ty, S, rng, map) {
    if (t === T.WALL) {
      const u = map.under && map.under[ty * map.w + tx];
      if (u) return drawGround(g, u - 1, tx, ty, S, rng, map);
      return drawWall(g, tx, ty, S, rng, map);
    }
    if (t === T.WATER) return drawWater(g, tx, ty, S, rng, map);
    if (t === T.PIT) return drawPit(g, tx, ty, S, rng, map);
    if (t === T.BRIDGE) { const nearPit = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.get(tx + dx, ty + dy) === T.PIT); if (nearPit || (P.bridge?.over === 'pit' && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => map.get(tx + dx, ty + dy) === T.WATER))) drawPit(g, tx, ty, S, rng, map, true); else drawWater(g, tx, ty, S, rng, map, true); return drawBridge(g, tx, ty, S, rng, map); }
    return drawGround(g, t, tx, ty, S, rng, map);
  }

  // ---------------- ground ----------------
  function drawGround(g, t, tx, ty, S, rng, map) {
    const c = gcfg(t);
    const n = fbm(tx * .09, ty * .09, 7, 2);
    const base = c.alt ? mix(c.base, c.alt, Math.max(0, Math.min(1, (n - .3) * 2.2))) : c.base;
    g.fillStyle = base; g.fillRect(0, 0, S, S);
    // soft large patches break the grid
    if (c.patch !== false && !HARD.has(c.style)) {
      for (let i = 0; i < 2; i++) { if (rng() < .5) { g.fillStyle = rgba(rng() < .5 ? shade(base, -.08) : shade(base, .07), .55); ell(g, rng() * S, rng() * S, 8 + rng() * 12, 5 + rng() * 8); g.fill(); } }
    }
    STYLES[c.style]?.(g, S, rng, c, base, tx, ty, map);
    // edges vs neighbours
    const nb = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    for (let k = 0; k < 4; k++) {
      const [dx, dy] = nb[k]; const nt = groundOf(map, tx + dx, ty + dy);
      if (nt === t || nt < 0 || !GROUND.includes(nt)) continue;
      const nc = gcfg(nt);
      if (c.edge === 'hard') hardEdge(g, S, k, c.curb || shade(base, -.28));
      else if (nc.edge !== 'hard' && (nc.pri || 0) > (c.pri || 0)) scallop(g, S, k, nc, rng);
    }
    // ambient occlusion from walls above / left
    if (isWall(map, tx, ty - 1) && groundOf(map, tx, ty - 1) === T.WALL) { const gr = g.createLinearGradient(0, 0, 0, 14); gr.addColorStop(0, 'rgba(20,10,30,.38)'); gr.addColorStop(1, 'rgba(20,10,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, 14); }
    if (isWall(map, tx - 1, ty) && groundOf(map, tx - 1, ty) === T.WALL) { const gr = g.createLinearGradient(0, 0, 8, 0); gr.addColorStop(0, 'rgba(20,10,30,.22)'); gr.addColorStop(1, 'rgba(20,10,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, S); }
  }
  function hardEdge(g, S, k, col) {
    g.fillStyle = col;
    if (k === 0) g.fillRect(0, 0, S, 3); else if (k === 1) g.fillRect(S - 3, 0, 3, S); else if (k === 2) g.fillRect(0, S - 3, S, 3); else g.fillRect(0, 0, 3, S);
  }
  function scallop(g, S, k, nc, rng) {
    const col = nc.base, dk = shade(nc.base, -.22);
    for (let i = 0; i < 3; i++) {
      const p = (i + .5) / 3 * S + (rng() - .5) * 6, r = 5 + rng() * 4;
      let x, y; if (k === 0) { x = p; y = 0; } else if (k === 1) { x = S; y = p; } else if (k === 2) { x = p; y = S; } else { x = 0; y = p; }
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = col; g.fill();
      g.beginPath(); const a0 = [0, Math.PI / 2, Math.PI, -Math.PI / 2][k]; g.arc(x, y, r, a0, a0 + Math.PI); g.lineWidth = 1.5; g.strokeStyle = dk; g.stroke();
    }
  }

  // ---------------- water ----------------
  function drawWater(g, tx, ty, S, rng, map, under) {
    const w = P.water; const n = noise2(tx * .2, ty * .2, 3);
    g.fillStyle = mix(w.base, w.deep || shade(w.base, -.2), n); g.fillRect(0, 0, S, S);
    WATERSTYLE[w.style || 'water'](g, S, rng, w, tx, ty);
    const land = k => { const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][k]; const nt = map.get(tx + dx, ty + dy); return !wetOf(nt) && map.inb(tx + dx, ty + dy); };
    const foam = w.foam || '#e8f6ff', bank = w.bank || '#6a4a30';
    if (land(0)) { g.fillStyle = bank; g.fillRect(0, 0, S, 10); g.fillStyle = shade(bank, -.3); g.fillRect(0, 7, S, 3); line(g, 0, 10, S, 10, INK, 2); g.fillStyle = rgba(foam, .8); g.fillRect(0, 11, S, 2); }
    if (land(2)) { g.fillStyle = rgba(foam, .7); g.fillRect(0, S - 5, S, 2); line(g, 0, S - 1, S, S - 1, INK, 2); }
    if (land(3)) { g.fillStyle = rgba(foam, .7); g.fillRect(3, 0, 2, S); line(g, 1, 0, 1, S, INK, 2); }
    if (land(1)) { g.fillStyle = rgba(foam, .7); g.fillRect(S - 5, 0, 2, S); line(g, S - 1, 0, S - 1, S, INK, 2); }
  }
  // ---------------- pit / chasm ----------------
  function drawPit(g, tx, ty, S, rng, map) {
    const p = P.pit || { base: '#0c0814', face: '#3a2a3a' };
    g.fillStyle = p.base; g.fillRect(0, 0, S, S);
    if (p.style === 'space') { for (let i = 0; i < 4; i++) { g.fillStyle = rng() < .3 ? '#ffe9a0' : '#cfe0ff'; const s = rng() < .15 ? 2 : 1; g.fillRect(rng() * S, rng() * S, s, s); } }
    const n = map.get(tx, ty - 1); if (n !== T.PIT && n !== T.BRIDGE) {
      g.fillStyle = p.face; g.fillRect(0, 0, S, 16); g.fillStyle = shade(p.face, -.3); g.fillRect(0, 9, S, 3); g.fillRect(0, 14, S, 2);
      line(g, 0, 1, S, 1, INK, 2); line(g, 0, 16, S, 16, INK, 2);
      const gr = g.createLinearGradient(0, 16, 0, 30); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 16, S, 14);
    }
    for (const [dx, dy, x0, y0, x1, y1] of [[-1, 0, 1, 0, 1, S], [1, 0, S - 1, 0, S - 1, S], [0, 1, 0, S - 1, S, S - 1]]) { const nt = map.get(tx + dx, ty + dy); if (nt !== T.PIT && nt !== T.BRIDGE) line(g, x0, y0, x1, y1, INK, 2); }
  }
  // ---------------- bridge ----------------
  function drawBridge(g, tx, ty, S, rng, map) {
    const b = P.bridge || { style: 'wood', color: '#9a6a3a' };
    const gap = (dx, dy) => { const nt = map.get(tx + dx, ty + dy); return nt === T.WATER || nt === T.PIT; };
    const vertical = gap(-1, 0) || gap(1, 0) || (!gap(0, -1) && !gap(0, 1) && (map.get(tx, ty - 1) === T.BRIDGE || map.get(tx, ty + 1) === T.BRIDGE));
    const col = b.color, dk = shade(col, -.3);
    g.save(); if (!vertical) { g.translate(S, 0); g.rotate(Math.PI / 2); }
    // along the run is local y; planks run across local x
    if (b.style === 'stone') {
      g.fillStyle = col; g.fillRect(2, 0, S - 4, S);
      g.strokeStyle = dk; g.lineWidth = 1.5; for (let y = 0; y < S; y += 10) { g.beginPath(); g.moveTo(2, y); g.lineTo(S - 2, y); g.stroke(); const o = (y / 10) % 2 ? 10 : 20; g.beginPath(); g.moveTo(o, y); g.lineTo(o, y + 10); g.moveTo(o + 15, y); g.lineTo(o + 15, y + 10); g.stroke(); }
    } else if (b.style === 'metal') {
      g.fillStyle = col; g.fillRect(2, 0, S - 4, S); g.strokeStyle = dk; g.lineWidth = 1;
      for (let x = 6; x < S - 4; x += 5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke(); }
    } else {
      for (let y = 0; y < S; y += 8) { g.fillStyle = (Math.floor(y / 8) + tx + ty) % 3 ? col : shade(col, .08); g.fillRect(2 + rng() * 2, y, S - 4 - rng() * 2, 7); g.fillStyle = dk; g.fillRect(2, y + 7, S - 4, 1); g.fillStyle = INK; g.fillRect(6, y + 3, 1.5, 1.5); g.fillRect(S - 8, y + 3, 1.5, 1.5); }
    }
    // rails where the side is open (water/pit)
    const lo = vertical ? gap(-1, 0) : gap(0, 1), hi = vertical ? gap(1, 0) : gap(0, -1);
    const railC = b.rail || shade(col, -.15);
    if (lo || true) { g.fillStyle = railC; g.fillRect(0, 0, 4, S); line(g, 0, 0, 0, S, INK, 2); line(g, 4, 0, 4, S, INK, 1.5); }
    if (hi || true) { g.fillStyle = railC; g.fillRect(S - 4, 0, 4, S); line(g, S, 0, S, S, INK, 2); line(g, S - 4, 0, S - 4, S, INK, 1.5); }
    g.restore();
  }

  // ---------------- walls ----------------
  function drawWall(g, tx, ty, S, rng, map) {
    const alt = map.wallAlt && map.wallAlt[ty * map.w + tx];
    const w = (alt === 2 && P.wall3) || (alt && P.wall2) || P.wall; const below = isWall(map, tx, ty + 1);
    const fh = below ? 0 : Math.round(S * (w.frontH || .6));
    const topH = S - fh;
    const openN = !isWall(map, tx, ty - 1), openW = !isWall(map, tx - 1, ty), openE = !isWall(map, tx + 1, ty);
    if (w.style === 'canopy') return drawCanopy(g, tx, ty, S, rng, map, w, fh, topH, openN, openW, openE);
    // top face
    const tn = noise2(tx * .3, ty * .3, 11);
    const top = mix(w.top, shade(w.top, -.12), tn);
    g.fillStyle = top; g.fillRect(0, 0, S, topH);
    WALLTOP[w.style]?.(g, S, topH, rng, w, top, tx, ty);
    // front face
    if (fh) {
      g.save(); g.translate(0, topH);
      g.fillStyle = w.front; g.fillRect(0, 0, S, fh);
      WALLFRONT[w.style]?.(g, S, fh, rng, w, tx, ty);
      const gr = g.createLinearGradient(0, 0, 0, fh); gr.addColorStop(0, 'rgba(255,255,255,.06)'); gr.addColorStop(1, 'rgba(20,10,30,.28)'); g.fillStyle = gr; g.fillRect(0, 0, S, fh);
      line(g, 0, 0, S, 0, INK, 2.5); line(g, 0, fh - 1, S, fh - 1, INK, 3);
      g.restore();
    }
    if (openN) line(g, 0, 1, S, 1, INK, 3);
    if (openW) line(g, 1, 0, 1, S, INK, 3);
    if (openE) line(g, S - 1, 0, S - 1, S, INK, 3);
  }
  function nbGround(map, x, y) { const t = groundOf(map, x, y); const c = P.g[t]; return c ? c.base : (t === T.WATER ? P.water.base : '#3a3a3a'); }
  function drawCanopy(g, tx, ty, S, rng, map, w, fh, topH, openN, openW, openE) {
    const col = w.top, dk = shade(col, -.22), lt = shade(col, .16);
    // notches show the ground next door
    if (openN) { g.fillStyle = nbGround(map, tx, ty - 1); g.fillRect(0, 0, S, 10); }
    if (openW) { g.fillStyle = nbGround(map, tx - 1, ty); g.fillRect(0, 0, 10, S); }
    if (openE) { g.fillStyle = nbGround(map, tx + 1, ty); g.fillRect(S - 10, 0, 10, S); }
    if (fh) { g.fillStyle = w.front; g.fillRect(0, topH - 4, S, fh + 4); for (let k = 0; k < 2; k++) { const x = 8 + k * 18 + rng() * 6; g.fillStyle = w.trunk || '#4a3424'; g.fillRect(x, topH, 6, fh - 3); g.lineWidth = 2; g.strokeStyle = INK; g.strokeRect(x, topH, 6, fh - 3); } g.fillStyle = 'rgba(10,6,16,.35)'; g.fillRect(0, topH, S, 6); line(g, 0, S - 1, S, S - 1, INK, 2); }
    // canopy mass
    const x0 = openW ? 8 : 0, x1 = openE ? S - 8 : S, y0 = openN ? 8 : 0, y1 = fh ? topH : S;
    g.fillStyle = col; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    for (let i = 0; i < 4; i++) { g.fillStyle = rng() < .5 ? dk : shade(col, -.1); ell(g, x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 7 + rng() * 6, 5 + rng() * 4); g.fill(); }
    for (let i = 0; i < 3; i++) { g.fillStyle = lt; ell(g, x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 4 + rng() * 3, 2.5 + rng() * 2); g.fill(); }
    if (w.fruit && rng() < .3) { g.fillStyle = w.fruit; g.beginPath(); g.arc(x0 + rng() * (x1 - x0), y0 + rng() * (y1 - y0), 2.2, 0, 7); g.fill(); }
    // scalloped outer edges
    const bump = (x, y, r, a0, a1) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); g.beginPath(); g.arc(x, y, r, a0, a1); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); };
    if (openN) for (let x = 5; x < S; x += 10) bump(x, 10, 6.5, Math.PI, Math.PI * 2);
    if (openW) for (let y = 5; y < y1; y += 10) bump(10, y, 6.5, Math.PI / 2, Math.PI * 1.5);
    if (openE) for (let y = 5; y < y1; y += 10) bump(S - 10, y, 6.5, -Math.PI / 2, Math.PI / 2);
    if (fh) for (let x = 5; x < S; x += 10) bump(x, topH - 2, 6.5, 0, Math.PI);
  }
  return { id, void: P.void, P, draw, minimap: P.minimap };
}

const HARD = new Set(['planks', 'flagstone', 'checker', 'cobble', 'herring', 'asphalt', 'concrete', 'metal', 'hazard', 'rails', 'carpet', 'grate', 'tiles', 'deck', 'marble']);

// ---------------- ground styles ----------------
function tufts(g, S, rng, col, n) {
  g.strokeStyle = col; g.lineWidth = 1.6;
  for (let i = 0; i < n; i++) { const x = 4 + rng() * (S - 8), y = 6 + rng() * (S - 8), h = 3 + rng() * 4; g.beginPath(); g.moveTo(x - 3, y - h * .7); g.lineTo(x - 1, y); g.lineTo(x, y - h); g.lineTo(x + 1, y); g.lineTo(x + 3, y - h * .7); g.stroke(); }
}
function specks(g, S, rng, col, n, sz = 2) { g.fillStyle = col; for (let i = 0; i < n; i++) g.fillRect(rng() * S, rng() * S, sz * (.5 + rng() * .8), sz * (.5 + rng() * .8)); }
function pebble(g, x, y, r, col) { g.fillStyle = col; ell(g, x, y, r, r * .7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = shade(col, .3); ell(g, x - r * .3, y - r * .3, r * .35, r * .25); g.fill(); }
const STYLES = {
  grass(g, S, rng, c, base) {
    tufts(g, S, rng, shade(base, -.25), 2 + (rng() * 4 | 0));
    if (rng() < .25) tufts(g, S, rng, shade(base, .18), 1);
    if (c.flowers && rng() < (c.flowerP ?? .12)) { const col = c.flowers[(rng() * c.flowers.length) | 0]; for (let i = 0; i < 3; i++) { const x = 6 + rng() * 28, y = 6 + rng() * 28; g.fillStyle = col; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill(); g.fillStyle = '#fff4a0'; g.fillRect(x - .7, y - .7, 1.4, 1.4); } }
    if (rng() < .06) pebble(g, 8 + rng() * 24, 8 + rng() * 24, 3, c.pebble || '#9a9488');
  },
  mud(g, S, rng, c, base) {
    specks(g, S, rng, shade(base, -.2), 6, 3);
    if (rng() < .18) { const x = 10 + rng() * 20, y = 10 + rng() * 20; g.fillStyle = c.puddle || '#5a6a5a'; ell(g, x, y, 7 + rng() * 5, 3 + rng() * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; ell(g, x - 2, y - 1, 3, 1); g.fill(); }
    if (rng() < .15) { g.strokeStyle = shade(base, -.35); g.lineWidth = 2; const x = rng() * 30, y = rng() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 3); g.stroke(); }
  },
  soil(g, S, rng, c, base) { specks(g, S, rng, shade(base, -.18), 7, 2.5); specks(g, S, rng, shade(base, .12), 3, 2); if (rng() < .1) pebble(g, 6 + rng() * 28, 6 + rng() * 28, 2.5, c.pebble || '#a09a90'); },
  sand(g, S, rng, c, base) {
    specks(g, S, rng, shade(base, -.12), 8, 1.5);
    g.strokeStyle = shade(base, -.1); g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const y = 8 + rng() * 26, x = rng() * 16; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 3, x + 18, y); g.stroke(); }
    if (rng() < .04) pebble(g, 8 + rng() * 24, 8 + rng() * 24, 3, '#b08a60');
  },
  gravel(g, S, rng, c, base) { specks(g, S, rng, shade(base, -.25), 14, 2); specks(g, S, rng, shade(base, .2), 8, 2); },
  ash(g, S, rng, c, base) {
    specks(g, S, rng, shade(base, -.25), 8, 2); specks(g, S, rng, shade(base, .15), 4, 1.5);
    if (rng() < .2) { g.strokeStyle = shade(base, -.4); g.lineWidth = 1.5; let x = rng() * S, y = rng() * S; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (rng() - .5) * 16; y += (rng() - .5) * 16; g.lineTo(x, y); } g.stroke(); }
    if (c.embers && rng() < .12) { g.fillStyle = '#ff8a2a'; g.fillRect(rng() * S, rng() * S, 2, 2); }
  },
  scorch(g, S, rng, c, base) {
    specks(g, S, rng, shade(base, -.3), 10, 3);
    g.strokeStyle = shade(base, -.5); g.lineWidth = 1.5; for (let k = 0; k < 2; k++) { let x = rng() * S, y = rng() * S; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (rng() - .5) * 18; y += (rng() - .5) * 18; g.lineTo(x, y); } g.stroke(); }
    if (rng() < .3) { g.fillStyle = rng() < .5 ? '#ff7a2a' : '#ffc53d'; g.fillRect(rng() * S, rng() * S, 2, 2); }
    if (rng() < .05) { g.fillStyle = '#e8e0d0'; g.fillRect(10 + rng() * 20, 10 + rng() * 20, 8, 2.5); }
  },
  flesh(g, S, rng, c, base) {
    g.strokeStyle = c.vein || shade(base, -.25); g.lineWidth = 2;
    for (let k = 0; k < 2; k++) { let x = rng() * S, y = rng() * S; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (rng() - .5) * 22; y += (rng() - .5) * 22; g.quadraticCurveTo(x + 5, y - 5, x, y); } g.stroke(); }
    if (rng() < .15) { const x = 8 + rng() * 24, y = 8 + rng() * 24; g.fillStyle = c.glow || '#c05aff'; ell(g, x, y, 3, 2.5); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 1, y - 1.5, 1.5, 1.5); }
  },
  moss(g, S, rng, c, base) {
    tufts(g, S, rng, shade(base, -.22), 2);
    for (let i = 0; i < 3; i++) { if (rng() < .5) { g.fillStyle = c.glow || '#7affd0'; g.beginPath(); g.arc(rng() * S, rng() * S, 1.5, 0, 7); g.fill(); } }
    if (rng() < .1) { const x = 8 + rng() * 24, y = 8 + rng() * 24; g.fillStyle = c.cap || '#ff6ad0'; ell(g, x, y - 2, 4, 2.5); g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke(); }
  },
  straw(g, S, rng, c, base) { specks(g, S, rng, shade(base, -.15), 5, 3); g.strokeStyle = rgba(c.straw || '#e0c060', .7); g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const x = rng() * S, y = rng() * S, a = rng() * 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke(); } },
  planks(g, S, rng, c, base, tx, ty) {
    const h = 10, dk = shade(base, -.3);
    for (let r = 0; r < 4; r++) { const y = r * h; g.fillStyle = hash01(tx, ty * 4 + r, 5) < .3 ? shade(base, .08) : hash01(tx, ty * 4 + r, 6) < .3 ? shade(base, -.07) : base; g.fillRect(0, y, S, h - 1); g.fillStyle = dk; g.fillRect(0, y + h - 1.5, S, 1.5); const off = ((ty * 4 + r) * 13 + tx * 0) % 40; const sx = (off + (tx % 2) * 20) % 40; g.fillRect(sx, y, 1.5, h); g.fillStyle = INK; g.fillRect(sx + 3, y + 4, 1.4, 1.4); }
    g.strokeStyle = shade(base, -.15); g.lineWidth = 1; for (let i = 0; i < 3; i++) { const y = rng() * S, x = rng() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y); g.stroke(); }
  },
  flagstone(g, S, rng, c, base, tx, ty) {
    const dk = c.grout || shade(base, -.3);
    g.fillStyle = dk; g.fillRect(0, 0, S, S);
    const cells = (tx + ty) % 2 ? [[0, 0, 22, 18], [22, 0, 18, 24], [0, 18, 22, 22], [22, 24, 18, 16]] : [[0, 0, 18, 22], [18, 0, 22, 16], [18, 16, 22, 24], [0, 22, 18, 18]];
    for (const [x, y, w, h] of cells) { g.fillStyle = mix(base, c.alt2 || shade(base, .1), rng()); g.beginPath(); g.roundRect(x + 1.5, y + 1.5, w - 3, h - 3, 3); g.fill(); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 3, y + 3, w - 8, 2); }
    if (rng() < .3) tufts(g, S, rng, c.weed || '#5a8a3a', 1);
  },
  checker(g, S, rng, c, base, tx, ty) {
    const a = base, b = c.alt2 || shade(base, -.2);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j + tx + ty) % 2 ? a : b; g.fillRect(i * 20, j * 20, 20, 20); }
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(3, 3 + rng() * 10); g.lineTo(14, 3 + rng() * 10); g.stroke();
    g.strokeStyle = shade(b, -.3); g.lineWidth = 1; g.strokeRect(.5, .5, S - 1, S - 1);
  },
  marble(g, S, rng, c, base, tx, ty) { STYLES.checker(g, S, rng, c, base, tx, ty); g.strokeStyle = 'rgba(120,110,130,.35)'; g.lineWidth = 1; g.beginPath(); let x = rng() * S, y = 0; g.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (rng() - .5) * 14; y += 10; g.lineTo(x, y); } g.stroke(); },
  cobble(g, S, rng, c, base, tx, ty) {
    g.fillStyle = c.grout || shade(base, -.35); g.fillRect(0, 0, S, S);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const x = k * 10 + (r % 2 ? 5 : 0) + (rng() - .5) * 2, y = r * 10 + 5 + (rng() - .5) * 2;
      g.fillStyle = mix(base, c.alt2 || shade(base, .12), rng()); ell(g, x, y, 4.4, 3.8); g.fill();
      g.fillStyle = 'rgba(255,255,255,.18)'; ell(g, x - 1, y - 1.5, 2.2, 1.2); g.fill();
    }
  },
  herring(g, S, rng, c, base, tx, ty) {
    g.fillStyle = c.grout || shade(base, -.3); g.fillRect(0, 0, S, S);
    for (let y = -10; y < S + 10; y += 10) for (let x = -10; x < S + 10; x += 20) { const o = ((y / 10) % 2) * 10; g.fillStyle = mix(base, shade(base, -.12), rng()); g.fillRect(x + o + 1, y + 1, 18, 8); }
  },
  asphalt(g, S, rng, c, base, tx, ty, map) {
    specks(g, S, rng, shade(base, .12), 10, 1.5); specks(g, S, rng, shade(base, -.2), 6, 2);
    if (rng() < .06) { g.strokeStyle = shade(base, -.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(rng() * S, rng() * S); g.lineTo(rng() * S, rng() * S); g.stroke(); }
    // lane dashes on the middle of wide roads
    if (map) {
      const R_ = T.ROAD, h = map.get(tx - 1, ty) === R_ && map.get(tx + 1, ty) === R_, v = map.get(tx, ty - 1) === R_ && map.get(tx, ty + 1) === R_;
      const hv = map.get(tx, ty - 2) === R_ && map.get(tx, ty + 2) === R_ && map.get(tx, ty - 3) !== R_ && map.get(tx, ty + 3) !== R_ ? 0 : -1;
      if (h && !v && map.get(tx, ty - 1) === R_ && map.get(tx, ty + 1) === R_ && map.get(tx, ty - 2) !== R_) { g.fillStyle = c.lane || '#f0d040'; if (tx % 2) g.fillRect(4, 18, 32, 4); }
      else if (v && !h && map.get(tx - 1, ty) === R_ && map.get(tx + 1, ty) === R_ && map.get(tx - 2, ty) !== R_) { g.fillStyle = c.lane || '#f0d040'; if (ty % 2) g.fillRect(18, 4, 4, 32); }
      void hv;
    }
  },
  concrete(g, S, rng, c, base, tx, ty) {
    specks(g, S, rng, shade(base, -.1), 8, 1.5);
    g.strokeStyle = shade(base, -.22); g.lineWidth = 1.5; if (tx % 2 === 0) { g.beginPath(); g.moveTo(.5, 0); g.lineTo(.5, S); g.stroke(); } if (ty % 2 === 0) { g.beginPath(); g.moveTo(0, .5); g.lineTo(S, .5); g.stroke(); }
    if (rng() < .08) { g.fillStyle = rgba('#3a3020', .25); ell(g, 10 + rng() * 20, 10 + rng() * 20, 7, 4); g.fill(); }
  },
  tiles(g, S, rng, c, base) { g.fillStyle = c.grout || shade(base, -.25); g.fillRect(0, 0, S, S); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = mix(base, shade(base, .1), rng()); g.fillRect(i * 20 + 1, j * 20 + 1, 18, 18); } },
  metal(g, S, rng, c, base, tx, ty) {
    g.fillStyle = shade(base, -.25); g.fillRect(0, 0, S, 1.5); g.fillRect(0, 0, 1.5, S);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(2, 2, S - 4, 2);
    g.fillStyle = shade(base, -.35); for (const [x, y] of [[5, 5], [35, 5], [5, 35], [35, 35]]) { g.beginPath(); g.arc(x, y, 1.6, 0, 7); g.fill(); }
    if ((tx + ty) % 3 === 0) { g.strokeStyle = shade(base, -.15); g.lineWidth = 1; for (let i = 10; i < 32; i += 4) { g.beginPath(); g.moveTo(10, i); g.lineTo(30, i); g.stroke(); } }
  },
  deck(g, S, rng, c, base, tx, ty) { STYLES.metal(g, S, rng, c, base, tx, ty); if (c.glowLine && (tx * 3 + ty * 5) % 7 === 0) { g.fillStyle = rgba(c.glowLine, .7); g.fillRect(14, 18, 12, 3); } },
  grate(g, S, rng, c, base) { g.fillStyle = shade(base, -.5); g.fillRect(0, 0, S, S); g.strokeStyle = base; g.lineWidth = 3; for (let i = 2; i < S; i += 7) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.stroke(); } g.strokeStyle = shade(base, -.2); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 20); g.lineTo(S, 20); g.stroke(); },
  hazard(g, S, rng, c, base, tx, ty) {
    g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip();
    g.fillStyle = '#2a2430'; g.fillRect(0, 0, S, S);
    for (let i = -1; i < 6; i += 2) { g.fillStyle = c.stripe || '#f0c020'; g.beginPath(); g.moveTo(i * 20, 0); g.lineTo(i * 20 + 20, 0); g.lineTo(i * 20 - 20, S); g.lineTo(i * 20 - 40, S); g.closePath(); g.fill(); }
    g.restore(); specks(g, S, rng, 'rgba(0,0,0,.25)', 6, 2);
  },
  crops(g, S, rng, c, base, tx, ty) {
    for (let r = 0; r < 4; r++) { g.fillStyle = shade(base, -.18); g.fillRect(0, r * 10 + 6, S, 3); }
    const crop = c.crop || '#8ac040';
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const x = k * 10 + 5 + (rng() - .5) * 2, y = r * 10 + 6; g.strokeStyle = crop; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 2, y - 5); g.moveTo(x, y); g.lineTo(x + 2.5, y - 5); g.moveTo(x, y); g.lineTo(x, y - 6); g.stroke(); if (c.grain && rng() < .5) { g.fillStyle = c.grain; g.fillRect(x - 1, y - 8, 2, 3); } }
  },
  vines(g, S, rng, c, base, tx, ty) {
    specks(g, S, rng, shade(base, -.15), 5, 2);
    g.fillStyle = '#6a4a2a'; g.fillRect(0, 17, S, 2); g.fillRect(tx % 3 === 0 ? 4 : 30, 6, 3, 14); g.strokeStyle = INK; g.lineWidth = 1;
    for (let k = 0; k < 4; k++) { const x = k * 10 + 5; g.fillStyle = '#4a8a2a'; ell(g, x, 14, 6, 5); g.fill(); g.lineWidth = 1.2; g.stroke(); if (rng() < .7) { g.fillStyle = c.grape || '#6a2a8a'; for (let q = 0; q < 3; q++) { g.beginPath(); g.arc(x - 1 + q % 2 * 2, 19 + q * 2, 1.8, 0, 7); g.fill(); } } }
  },
  rails(g, S, rng, c, base, tx, ty) {
    specks(g, S, rng, shade(base, -.2), 10, 2.5); specks(g, S, rng, shade(base, .15), 6, 2);
    for (let x = 2; x < S; x += 10) { g.fillStyle = '#5a3a24'; g.fillRect(x, 6, 6, 28); g.fillStyle = INK; g.fillRect(x, 33, 6, 1); }
    for (const y of [11, 27]) { g.fillStyle = '#8a8a96'; g.fillRect(0, y, S, 3); g.fillStyle = '#d0d0dc'; g.fillRect(0, y, S, 1); g.fillStyle = INK; g.fillRect(0, y + 3, S, 1); }
  },
  carpet(g, S, rng, c, base, tx, ty, map) {
    const b = c.border || '#e0b040'; specks(g, S, rng, shade(base, -.1), 6, 2);
    const same = (dx, dy) => map && map.get(tx + dx, ty + dy) === map.get(tx, ty);
    g.fillStyle = b; if (!same(0, -1)) g.fillRect(0, 3, S, 3); if (!same(0, 1)) g.fillRect(0, S - 6, S, 3); if (!same(-1, 0)) g.fillRect(3, 0, 3, S); if (!same(1, 0)) g.fillRect(S - 6, 0, 3, S);
    if ((tx + ty) % 2 === 0) { g.fillStyle = shade(base, .15); poly(g, [[20, 12], [28, 20], [20, 28], [12, 20]]); g.fill(); }
  },
  resin(g, S, rng, c, base) { specks(g, S, rng, shade(base, .15), 5, 3); g.strokeStyle = shade(base, -.25); g.lineWidth = 2; g.beginPath(); g.arc(rng() * S, rng() * S, 6 + rng() * 6, 0, 4); g.stroke(); },
  glowmoss(g, S, rng, c, base) { STYLES.moss(g, S, rng, c, base); for (let i = 0; i < 5; i++) { g.fillStyle = rgba(c.glow || '#7affd0', .5 + rng() * .5); g.beginPath(); g.arc(rng() * S, rng() * S, 1 + rng() * 2, 0, 7); g.fill(); } },
  cracklava(g, S, rng, c, base) { STYLES.ash(g, S, rng, c, base); g.strokeStyle = '#ff7a20'; g.lineWidth = 2; let x = rng() * S, y = rng() * S; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 4; i++) { x += (rng() - .5) * 20; y += (rng() - .5) * 20; g.lineTo(x, y); } g.stroke(); g.strokeStyle = '#ffd040'; g.lineWidth = .8; g.stroke(); },
  ruts(g, S, rng, c, base, tx, ty, map) { STYLES.soil(g, S, rng, c, base); const R_ = T.ROAD, h = map && (map.get(tx - 1, ty) === R_ || map.get(tx + 1, ty) === R_), v = map && (map.get(tx, ty - 1) === R_ || map.get(tx, ty + 1) === R_); g.strokeStyle = rgba(shade(base, -.3), .6); g.lineWidth = 2.5; g.beginPath(); if (h && !v) { g.moveTo(0, 13 + (tx % 2)); g.lineTo(S, 13 + ((tx + 1) % 2)); g.moveTo(0, 27); g.lineTo(S, 27 + (tx % 2)); } else if (v && !h) { g.moveTo(13 + (ty % 2), 0); g.lineTo(13 + ((ty + 1) % 2), S); g.moveTo(27, 0); g.lineTo(27 + (ty % 2), S); } g.stroke(); if (rng() < .15) { g.fillStyle = c.puddle || '#5a6a5a'; ell(g, 10 + rng() * 20, 10 + rng() * 20, 6, 3); g.fill(); } },
  roofgravel(g, S, rng, c, base, tx, ty) { STYLES.gravel(g, S, rng, c, base); if (rng() < .04) { g.fillStyle = '#8a8a96'; g.fillRect(10, 10, 14, 10); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(10, 10, 14, 10); } },
};

// ---------------- water styles ----------------
const WATERSTYLE = {
  water(g, S, rng, w, tx, ty) {
    g.strokeStyle = rgba(w.glint || '#bfe6ff', .55); g.lineWidth = 1.6;
    for (let i = 0; i < 2; i++) if (rng() < .6) { const x = rng() * 28, y = 8 + rng() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 3, x + 8, y); g.quadraticCurveTo(x + 12, y + 3, x + 16, y); g.stroke(); }
    if (w.lily && rng() < .12) { const x = 10 + rng() * 20, y = 12 + rng() * 18; g.fillStyle = '#5a9a3a'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 6, .4, Math.PI * 2 - .1); g.closePath(); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); if (rng() < .4) { g.fillStyle = '#ff9ad0'; g.beginPath(); g.arc(x - 1, y - 1, 2, 0, 7); g.fill(); } }
    if (w.scum && rng() < .3) { g.fillStyle = rgba(w.scum, .5); ell(g, rng() * S, rng() * S, 6, 3); g.fill(); }
  },
  lava(g, S, rng, w) {
    for (let i = 0; i < 3; i++) { g.fillStyle = rgba('#3a1a14', .65); const x = rng() * S, y = rng() * S; ell(g, x, y, 5 + rng() * 6, 4 + rng() * 4); g.fill(); g.strokeStyle = '#ffd040'; g.lineWidth = 1; g.stroke(); }
    g.fillStyle = '#ffe070'; for (let i = 0; i < 3; i++) g.fillRect(rng() * S, rng() * S, 2, 2);
  },
  goo(g, S, rng, w) { for (let i = 0; i < 3; i++) { const x = rng() * S, y = rng() * S, r = 1.5 + rng() * 3; g.strokeStyle = rgba(w.glint || '#d0ff80', .7); g.lineWidth = 1.2; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } },
  oil(g, S, rng, w) { WATERSTYLE.water(g, S, rng, w); if (rng() < .3) { const gr = g.createRadialGradient(20, 20, 2, 20, 20, 16); gr.addColorStop(0, 'rgba(200,80,255,.18)'); gr.addColorStop(.5, 'rgba(80,220,200,.14)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); } },
};

// ---------------- wall styles ----------------
const WALLTOP = {
  rock(g, S, h, rng, w, top) {
    for (let i = 0; i < 3; i++) { const x = 6 + rng() * (S - 12), y = 4 + rng() * Math.max(2, h - 8), rx = 7 + rng() * 6, ry = Math.min(h / 2, 5 + rng() * 4); g.fillStyle = shade(top, -.18); ell(g, x + 1, y + 2, rx, ry); g.fill(); g.fillStyle = mix(top, shade(top, .12), rng()); ell(g, x, y, rx, ry); g.fill(); g.lineWidth = 1.5; g.strokeStyle = rgba(INK, .55); g.stroke(); g.fillStyle = shade(top, .25); ell(g, x - rx * .3, y - ry * .35, rx * .35, ry * .3); g.fill(); }
    if (w.moss && rng() < .45) { g.fillStyle = w.moss; ell(g, rng() * S, rng() * h, 7, 3.5); g.fill(); }
  },
  cliff(g, S, h, rng, w, top) { tufts(g, S, rng, shade(top, -.25), 3); if (w.flowers && rng() < .15) { g.fillStyle = w.flowers; g.beginPath(); g.arc(rng() * S, rng() * h, 2, 0, 7); g.fill(); } },
  stone(g, S, h, rng, w, top, tx, ty) { g.strokeStyle = shade(top, -.2); g.lineWidth = 1.5; g.strokeRect(3, 3, S - 6, Math.max(2, h - 6)); if (rng() < .2) { g.fillStyle = '#6a8a4a'; ell(g, rng() * S, rng() * h, 4, 2); g.fill(); } },
  brick(g, S, h, rng, w, top) { g.fillStyle = shade(top, -.1); for (let i = 0; i < 4; i++) if (rng() < .5) g.fillRect(rng() * S, rng() * h, 6, 3); if (rng() < .1) { g.fillStyle = '#2a2428'; ell(g, rng() * S, rng() * h, 5, 3); g.fill(); } },
  stucco(g, S, h, rng, w, top, tx, ty) { // terracotta roof ridges
    g.fillStyle = w.roof || '#c0583a'; g.fillRect(0, 0, S, h);
    g.strokeStyle = shade(w.roof || '#c0583a', -.3); g.lineWidth = 1.5; for (let x = (tx % 2) * 4; x < S; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 6; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
  },
  concrete(g, S, h, rng, w, top, tx, ty) { g.fillStyle = shade(top, -.08); if ((tx * 7 + ty * 3) % 5 === 0) { g.fillRect(8, 6, 14, Math.min(10, h - 6)); g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(8, 6, 14, Math.min(10, h - 6)); } specks(g, S, rng, shade(top, -.15), 5, 2); },
  metal(g, S, h, rng, w, top) { g.fillStyle = shade(top, -.2); g.fillRect(0, h / 2 - 1, S, 2); for (const x of [6, 34]) { g.beginPath(); g.arc(x, 5, 1.5, 0, 7); g.fill(); } if (w.light && rng() < .2) { g.fillStyle = w.light; g.fillRect(14, 4, 12, 3); } },
  organic(g, S, h, rng, w, top) { g.strokeStyle = w.vein || '#8a2a6a'; g.lineWidth = 2; let x = rng() * S, y = 0; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 3; i++) { x += (rng() - .5) * 20; y += h / 3; g.lineTo(x, y); } g.stroke(); if (rng() < .25) { g.fillStyle = w.glow || '#c05aff'; ell(g, rng() * S, rng() * h, 4, 3); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); } },
  cave(g, S, h, rng, w, top) { WALLTOP.rock(g, S, h, rng, w, top); },
  obsidian(g, S, h, rng, w, top) { g.strokeStyle = rgba('#a080ff', .4); g.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const x = rng() * S, y = rng() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 5); g.stroke(); } if (rng() < .15) { g.strokeStyle = '#ff7a20'; g.beginPath(); g.moveTo(rng() * S, rng() * h); g.lineTo(rng() * S, rng() * h); g.stroke(); } },
  jungle(g, S, h, rng, w, top) { for (let i = 0; i < 4; i++) { g.fillStyle = shade(top, (rng() - .5) * .4); ell(g, rng() * S, rng() * h, 7 + rng() * 6, 5 + rng() * 4); g.fill(); } if (rng() < .3) { g.fillStyle = w.glow || '#7affd0'; g.beginPath(); g.arc(rng() * S, rng() * h, 2, 0, 7); g.fill(); } },
  hull(g, S, h, rng, w, top, tx, ty) { g.strokeStyle = shade(top, .18); g.lineWidth = 1.5; g.strokeRect(3, 3, S - 6, Math.max(2, h - 6)); if ((tx + ty) % 4 === 0) { g.fillStyle = rgba(w.light || '#6af0ff', .5); g.fillRect(16, h / 2 - 1.5, 8, 3); } },
};
const WALLFRONT = {
  rock(g, S, h, rng, w) { g.strokeStyle = shade(w.front, -.3); g.lineWidth = 2; for (let y = 6; y < h - 2; y += 7) { g.beginPath(); g.moveTo(0, y + (rng() - .5) * 3); g.quadraticCurveTo(S / 2, y + (rng() - .5) * 5, S, y + (rng() - .5) * 3); g.stroke(); } g.fillStyle = shade(w.front, .15); for (let i = 0; i < 3; i++) g.fillRect(rng() * S, rng() * h, 4, 2); if (w.moss && rng() < .5) { g.fillStyle = w.moss; for (let i = 0; i < 3; i++) { g.fillRect(rng() * S, 2, 3, 4 + rng() * 8); } } },
  cliff(g, S, h, rng, w) { g.fillStyle = w.lip || shade(w.top, -.2); g.fillRect(0, 0, S, 4); for (let i = 0; i < 4; i++) g.fillRect(rng() * S, 2, 3, 3 + rng() * 6); WALLFRONT.rock(g, S, h, rng, { ...w, moss: null }); },
  stone(g, S, h, rng, w, tx) { g.strokeStyle = shade(w.front, -.35); g.lineWidth = 1.5; for (let y = 0, r = 0; y < h; y += 8, r++) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); const o = (r + tx) % 2 ? 0 : 10; for (let x = o; x < S; x += 20) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.stroke(); } } g.fillStyle = 'rgba(255,255,255,.1)'; for (let i = 0; i < 3; i++) g.fillRect(rng() * S, rng() * h, 6, 2); if (w.windows && rng() < .12) { g.fillStyle = INK; g.fillRect(17, 4, 6, 12); } },
  brick(g, S, h, rng, w, tx) { g.fillStyle = w.mortar || shade(w.front, .25); for (let y = 0, r = 0; y < h; y += 6, r++) { g.fillRect(0, y, S, 1.2); const o = (r + tx) % 2 ? 0 : 6; for (let x = o; x < S; x += 12) g.fillRect(x, y, 1.2, 6); } for (let i = 0; i < 3; i++) { g.fillStyle = shade(w.front, rng() < .5 ? -.15 : .1); g.fillRect(((rng() * 3) | 0) * 12 + 1, ((rng() * (h / 6)) | 0) * 6 + 1.2, 10.5, 4.8); } if (w.soot) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(20,16,24,.45)'); gr.addColorStop(1, 'rgba(20,16,24,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, h); } },
  stucco(g, S, h, rng, w, tx) { g.fillStyle = shade(w.front, -.08); for (let i = 0; i < 2; i++) { ell(g, rng() * S, rng() * h, 6, 3); g.fill(); } if (rng() < .3) { g.fillStyle = '#c07a50'; for (let k = 0; k < 3; k++) g.fillRect(8 + k * 7, 8, 6, 3); } if ((tx % 3) === 1) { g.fillStyle = '#4a3a5a'; g.beginPath(); g.roundRect(14, 3, 12, h - 6, [6, 6, 0, 0]); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = w.shutter || '#3a8a6a'; g.fillRect(9, 3, 5, h - 6); g.fillRect(26, 3, 5, h - 6); } },
  concrete(g, S, h, rng, w, tx, ty) { g.strokeStyle = shade(w.front, -.2); g.lineWidth = 1; g.beginPath(); g.moveTo(.5, 0); g.lineTo(.5, h); g.stroke(); const lit = hash01(tx, ty, 9) < .35; g.fillStyle = lit ? (w.lit || '#ffe08a') : (w.glass || '#3a5070'); g.fillRect(8, 4, 24, h - 10); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(8, 4, 24, h - 10); g.beginPath(); g.moveTo(20, 4); g.lineTo(20, h - 6); g.stroke(); if (!lit) { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(10, 6, 4, h - 14); } },
  metal(g, S, h, rng, w, tx) { g.strokeStyle = shade(w.front, -.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(tx % 2 ? 0 : 20, 0); g.lineTo(tx % 2 ? 0 : 20, h); g.stroke(); g.fillStyle = shade(w.front, -.3); for (const x of [4, 16, 24, 36]) { g.beginPath(); g.arc(x, 4, 1.4, 0, 7); g.fill(); } if (w.stripe) { for (let x = -10; x < S; x += 10) { g.fillStyle = (x / 10) % 2 ? w.stripe : '#2a2430'; poly(g, [[x, h - 6], [x + 5, h - 6], [x + 10, h], [x + 5, h]]); g.fill(); } } if (w.light && (tx % 4 === 0)) { g.fillStyle = w.light; g.fillRect(14, 6, 12, 4); } },
  organic(g, S, h, rng, w) { g.strokeStyle = shade(w.front, -.35); g.lineWidth = 2.5; for (let x = 4 + rng() * 6; x < S; x += 12) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 4, h / 2, x - 1, h); g.stroke(); } if (rng() < .4) { g.fillStyle = w.glow || '#c05aff'; ell(g, 10 + rng() * 20, h / 2, 3.5, 4.5); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(9 + rng() * 20, h / 2 - 3, 2, 2); } g.fillStyle = rgba(w.drip || '#b0ff60', .7); if (rng() < .3) g.fillRect(rng() * S, h - 8, 2, 8); },
  cave(g, S, h, rng, w) { WALLFRONT.rock(g, S, h, rng, w); g.fillStyle = shade(w.front, -.25); for (let i = 0; i < 2; i++) { const x = rng() * S; poly(g, [[x - 3, h], [x + 3, h], [x, h - 6 - rng() * 6]]); g.fill(); } },
  obsidian(g, S, h, rng, w) { g.strokeStyle = rgba('#b090ff', .35); g.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const x = rng() * S; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (rng() - .5) * 10, h); g.stroke(); } if (rng() < .3) { g.strokeStyle = '#ff7a20'; g.lineWidth = 2; const x = rng() * S; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 3, h / 2); g.lineTo(x - 2, h - 2); g.stroke(); } },
  jungle(g, S, h, rng, w) { g.strokeStyle = w.vine || '#2a6a4a'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { const x = rng() * S; g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 6, h / 2, x, h - rng() * 6); g.stroke(); } g.fillStyle = w.glow || '#7affd0'; if (rng() < .5) { g.beginPath(); g.arc(rng() * S, rng() * h, 2.2, 0, 7); g.fill(); } },
  hull(g, S, h, rng, w, tx) { WALLFRONT.metal(g, S, h, rng, w, tx); if (w.window && tx % 3 === 1) { g.fillStyle = '#0a0a1a'; g.beginPath(); g.roundRect(8, 4, 24, h - 10, 6); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#cfe0ff'; g.fillRect(12 + rng() * 14, 7 + rng() * 6, 1.5, 1.5); g.fillRect(12 + rng() * 14, 7 + rng() * 6, 1, 1); } },
};
WALLTOP.cliff2 = WALLTOP.cliff;

export function registerTileset(id, P) { R.tiles[id] = makeTileset(id, P); return R.tiles[id]; }
