// Default tileset (R.tiles.default) + makeTileset(palette) factory other builders may reuse for their biomes.
//   import { makeTileset } from '../art/tiles.js'; R.tiles.swamp = makeTileset({ grass:'#4f7a3a', ... });
import { R } from '../core/registry.js';
import { T } from '../core/map.js';
import { INK, shade } from './kit.js';

export const DEFAULT_PALETTE = {
  void: '#1d1830',
  floor: '#a89a86', grass: '#6aa84a', dirt: '#9a7a52', road: '#c2a878', water: '#3a8fd0', pit: '#140f1e',
  wall: '#7a6e8a', wallTop: '#9a8eaa', wood: '#a0703a', tile: '#b8b0c4', flowers: ['#ffd24a', '#ff7aa2', '#fff4dc'],
};

export function makeTileset(pal = {}) {
  const P = { ...DEFAULT_PALETTE, ...pal };
  const isWall = (map, x, y) => map && map.get(x, y) === T.WALL;
  const isWater = (map, x, y) => { if (!map) return false; const t = map.get(x, y); return t === T.WATER || t === T.BRIDGE; };
  function speckle(g, s, rng, col, n, sz = 2) { g.fillStyle = col; for (let i = 0; i < n; i++) { const w = rng.range(sz * .6, sz * 1.4); g.fillRect(rng() * s, rng() * s, w, w * .7); } }
  function grassBase(g, s, rng, tx, ty) {
    g.fillStyle = (tx + ty) % 2 ? P.grass : shade(P.grass, -.03); g.fillRect(0, 0, s, s);
    if (rng() < .5) { g.fillStyle = shade(P.grass, .08); g.beginPath(); g.ellipse(rng() * s, rng() * s, rng.range(6, 14), rng.range(3, 7), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 3; i++) { // tufts
      const x = rng() * (s - 8) + 4, y = rng() * (s - 8) + 6; g.strokeStyle = shade(P.grass, -.28); g.lineWidth = 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x - 4, y - 5); g.moveTo(x, y); g.lineTo(x, y - 7); g.moveTo(x + 3, y); g.lineTo(x + 4, y - 5); g.stroke();
    }
    if (rng() < .12) { const x = rng() * (s - 8) + 4, y = rng() * (s - 8) + 4; g.fillStyle = INK; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); g.fillStyle = rng.pick(P.flowers); g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
  }
  return {
    void: P.void, palette: P,
    draw(g, type, tx, ty, s, rng, map) {
      switch (type) {
        case T.GRASS: grassBase(g, s, rng, tx, ty); break;
        case T.DIRT: g.fillStyle = P.dirt; g.fillRect(0, 0, s, s); speckle(g, s, rng, shade(P.dirt, -.18), 6, 3); speckle(g, s, rng, shade(P.dirt, .15), 3, 2); break;
        case T.ROAD: g.fillStyle = P.road; g.fillRect(0, 0, s, s); speckle(g, s, rng, shade(P.road, -.15), 5, 3);
          for (let i = 0; i < 2; i++) { const x = rng() * s, y = rng() * s; g.fillStyle = INK; g.beginPath(); g.ellipse(x, y, 3.4, 2.6, 0, 0, 7); g.fill(); g.fillStyle = shade(P.road, .2); g.beginPath(); g.ellipse(x, y - .5, 2.2, 1.6, 0, 0, 7); g.fill(); } break;
        case T.FLOOR2: case T.BRIDGE: {
          if (type === T.BRIDGE) { g.fillStyle = P.water; g.fillRect(0, 0, s, s); }
          const pw = s / 4; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? P.wood : shade(P.wood, -.08); g.fillRect(0, i * pw, s, pw); g.fillStyle = shade(P.wood, -.35); g.fillRect(0, i * pw + pw - 2, s, 2); const k = ((tx * 7 + i * 3) % 4) * s / 4; g.fillRect(k, i * pw, 2, pw); }
          if (type === T.BRIDGE) { g.fillStyle = INK; g.fillRect(0, 0, s, 3); g.fillRect(0, s - 3, s, 3); }
          break;
        }
        case T.FLOOR3: { const h = s / 2; for (let i = 0; i < 4; i++) { g.fillStyle = (i + tx + ty) % 2 ? P.tile : shade(P.tile, -.12); g.fillRect((i % 2) * h, (i >> 1) * h, h, h); } g.strokeStyle = shade(P.tile, -.35); g.lineWidth = 1.5; g.strokeRect(.75, .75, s - 1.5, s - 1.5); break; }
        case T.WATER: {
          g.fillStyle = P.water; g.fillRect(0, 0, s, s);
          g.strokeStyle = shade(P.water, .25); g.lineWidth = 2; g.lineCap = 'round';
          for (let i = 0; i < 2; i++) { const x = rng() * (s - 14) + 2, y = rng() * (s - 6) + 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 4, y - 3, x + 8, y); g.quadraticCurveTo(x + 11, y + 2, x + 13, y); g.stroke(); }
          // shoreline: foam + ink edge against land
          const edge = (nx, ny, x, y, w, h) => { if (!isWater(map, tx + nx, ty + ny) && !isWall(map, tx + nx, ty + ny)) { g.fillStyle = '#d8f0ff'; g.fillRect(x, y, w, h); g.fillStyle = INK; g.fillRect(nx > 0 ? s - 2 : nx < 0 ? 0 : 0, ny > 0 ? s - 2 : ny < 0 ? 0 : 0, nx ? 2 : s, ny ? 2 : s); } };
          edge(0, -1, 0, 2, s, 4); edge(0, 1, 0, s - 6, s, 4); edge(-1, 0, 2, 0, 4, s); edge(1, 0, s - 6, 0, 4, s);
          if (map && !isWater(map, tx, ty - 1) && !isWall(map, tx, ty - 1)) { g.fillStyle = 'rgba(20,10,40,.25)'; g.fillRect(0, 6, s, 6); }
          break;
        }
        case T.PIT: { g.fillStyle = P.pit; g.fillRect(0, 0, s, s); if (map && map.get(tx, ty - 1) !== T.PIT) { g.fillStyle = shade(P.dirt, -.35); g.fillRect(0, 0, s, 12); g.fillStyle = INK; g.fillRect(0, 12, s, 3); } break; }
        case T.WALL: {
          const below = !isWall(map, tx, ty + 1), above = !isWall(map, tx, ty - 1), left = !isWall(map, tx - 1, ty), right = !isWall(map, tx + 1, ty);
          const face = below ? s * .42 : 0;
          // top
          g.fillStyle = P.wallTop; g.fillRect(0, 0, s, s - face);
          g.fillStyle = shade(P.wallTop, .12); g.fillRect(4, 4, s - 8, 4);
          speckle(g, s - face, rng, shade(P.wallTop, -.1), 3, 4);
          // front face with bricks
          if (face) {
            g.fillStyle = P.wall; g.fillRect(0, s - face, s, face);
            g.fillStyle = shade(P.wall, -.25); const by = s - face; const rowH = face / 2;
            for (let r = 0; r < 2; r++) { g.fillRect(0, by + r * rowH, s, 2); const off = (r + tx) % 2 ? s / 2 : s / 4; for (let x = off; x < s; x += s / 2) g.fillRect(x, by + r * rowH, 2, rowH); }
            g.fillStyle = 'rgba(10,5,20,.25)'; g.fillRect(0, s - 4, s, 4);
            g.fillStyle = INK; g.fillRect(0, s - face - 2, s, 3);
          }
          g.fillStyle = INK;
          if (above) g.fillRect(0, 0, s, 3);
          if (left) g.fillRect(0, 0, 3, s);
          if (right) g.fillRect(s - 3, 0, 3, s);
          if (below) g.fillRect(0, s - 3, s, 3);
          break;
        }
        case T.FLOOR: default: {
          g.fillStyle = P.floor; g.fillRect(0, 0, s, s);
          g.fillStyle = shade(P.floor, -.12); g.fillRect(0, s - 2, s, 2); g.fillRect(s - 2, 0, 2, s);
          if (rng() < .3) { g.strokeStyle = shade(P.floor, -.25); g.lineWidth = 1.5; g.beginPath(); const x = rng() * s, y = rng() * s; g.moveTo(x, y); g.lineTo(x + rng.range(-8, 8), y + rng.range(4, 10)); g.stroke(); }
          speckle(g, s, rng, shade(P.floor, .1), 2, 3);
        }
      }
      // soft shadow cast by a wall onto the tile below it
      if (type !== T.WALL && map && isWall(map, tx, ty - 1)) { g.fillStyle = 'rgba(10,5,20,.22)'; g.fillRect(0, 0, s, 7); }
    },
  };
}
R.tiles.default = makeTileset();
