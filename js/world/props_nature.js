// Nature props: trees, rocks, bushes, reeds, cacti, alien flora, crystals, bones.
import { G } from '../core/game.js';
import { INK, shade, mix, rgba, ol, blob, ell, poly, line, shadowEll, sprite } from './util.js';
import { Prop, blockTiles, reg, tileOf, fadeAlpha } from './propbase.js';

// ---------- trees ----------
function trunk(g, w, h, col = '#7a4e2c', lean = 0) {
  g.beginPath(); g.moveTo(-w / 2 - 3, 0); g.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + lean, -h); g.lineTo(w / 2 + lean, -h); g.quadraticCurveTo(w / 2, -h / 2, w / 2 + 4, 0); g.closePath(); ol(g, col, 3);
  g.strokeStyle = shade(col, -.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, -4); g.lineTo(-1 + lean / 2, -h + 6); g.stroke();
}
function canopy(g, rng, cx, cy, r, col, n = 4) {
  const parts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rng(); parts.push([cx + Math.cos(a) * r * .45, cy + Math.sin(a) * r * .32, r * (.55 + rng() * .2)]); }
  parts.push([cx, cy - r * .2, r * .62]);
  // outline pass then fill pass gives a single merged sticker outline
  g.fillStyle = INK; for (const [x, y, rr] of parts) { blob(g, x, y, rr + 3, rr * .9 + 3, rng, .08, 9); g.fill(); }
  g.fillStyle = col; for (const [x, y, rr] of parts) { blob(g, x, y, rr, rr * .9, rng, .08, 9); g.fill(); }
  g.fillStyle = shade(col, -.18); for (const [x, y, rr] of parts) { if (y > cy) { ell(g, x, y + rr * .35, rr * .7, rr * .4); g.fill(); } }
  g.fillStyle = shade(col, .18); for (const [x, y, rr] of parts.slice(-3)) { ell(g, x - rr * .25, y - rr * .35, rr * .4, rr * .25); g.fill(); }
}
const TREES = {
  oak(g, rng, v) { shadowEll(g, 0, 2, 34, 11); trunk(g, 14, 40); canopy(g, rng, 0, -62, 40, ['#4a9a3a', '#3e8a34', '#5aa840'][v % 3]); },
  pine(g, rng, v) { shadowEll(g, 0, 2, 26, 9); trunk(g, 10, 22, '#6a4226'); const col = ['#2e7a4a', '#2a6e44', '#357e50'][v % 3]; for (let i = 0; i < 4; i++) { const y = -22 - i * 22, w = 34 - i * 6; poly(g, [[-w, y], [w, y], [w * .2, y - 34], [0, y - 38], [-w * .2, y - 34]]); ol(g, i % 2 ? col : shade(col, .06), 3); g.fillStyle = shade(col, -.2); poly(g, [[-w + 4, y - 2], [w - 4, y - 2], [w * .5, y - 8], [-w * .5, y - 8]]); g.fill(); } },
  willow(g, rng, v) { shadowEll(g, 0, 2, 34, 11); trunk(g, 16, 40, '#5e4a34', 4); const col = ['#7a9a3a', '#6a8a34'][v % 2]; canopy(g, rng, 2, -64, 36, col, 3); g.strokeStyle = shade(col, -.15); g.lineWidth = 4; for (let i = 0; i < 9; i++) { const x = -36 + i * 9; g.beginPath(); g.moveTo(x, -66); g.quadraticCurveTo(x + 4, -40, x - 2, -20 - rng() * 10); g.stroke(); } g.strokeStyle = INK; g.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const x = -36 + i * 9; g.beginPath(); g.moveTo(x + 2, -50); g.lineTo(x, -22 - rng() * 8); g.stroke(); } },
  dead(g, rng, v, col = '#6a5a4a') { shadowEll(g, 0, 2, 22, 8); trunk(g, 12, 58, col); g.strokeStyle = INK; g.lineCap = 'round'; const br = (x, y, a, l, w) => { if (l < 8) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w + 3; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.lineWidth = w; g.strokeStyle = col; g.stroke(); br(x2, y2, a - .5 - rng() * .3, l * .65, Math.max(2, w * .65)); br(x2, y2, a + .5 + rng() * .3, l * .6, Math.max(2, w * .65)); }; br(0, -56, -Math.PI / 2 - .3, 24, 6); br(0, -46, -Math.PI / 2 + .6, 20, 5); },
  burnt(g, rng, v) { TREES.dead(g, rng, v, '#2a2226'); g.fillStyle = '#ff7a2a'; for (let i = 0; i < 5; i++) g.fillRect(-5 + rng() * 10, -50 + rng() * 45, 2.5, 2.5); },
  cypress(g, rng, v) { shadowEll(g, 0, 2, 16, 6); trunk(g, 8, 14, '#6a4a2a'); const col = ['#2e6a3a', '#33703e'][v % 2]; blob(g, 0, -62, 17, 52, rng, .07, 12); ol(g, col, 3); g.fillStyle = shade(col, -.2); blob(g, 5, -50, 9, 38, rng, .1, 8); g.fill(); g.fillStyle = shade(col, .15); ell(g, -6, -88, 5, 14); g.fill(); },
  olive(g, rng, v) { shadowEll(g, 0, 2, 26, 9); trunk(g, 12, 30, '#8a7a5a', -3); g.strokeStyle = INK; canopy(g, rng, 0, -50, 30, ['#8aa070', '#7a9468'][v % 2], 5); g.fillStyle = '#3a4a2a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-18 + rng() * 36, -60 + rng() * 26, 1.8, 0, 7); g.fill(); } },
  sooty(g, rng, v) { shadowEll(g, 0, 2, 22, 8); trunk(g, 11, 34, '#3e3430'); canopy(g, rng, 0, -52, 26, ['#58604a', '#4e5644'][v % 2], 3); g.fillStyle = 'rgba(30,26,30,.35)'; ell(g, 6, -44, 18, 10); g.fill(); },
  park(g, rng, v) { shadowEll(g, 0, 4, 28, 9); g.fillStyle = '#7a7a80'; poly(g, [[-18, 6], [18, 6], [16, -6], [-16, -6]]); ol(g, '#8a8a90', 3); g.fillStyle = '#4a3a2a'; ell(g, 0, -4, 13, 3); g.fill(); trunk(g, 9, 34, '#6a4a2e'); canopy(g, rng, 0, -56, 30, ['#4aa040', '#58aa48'][v % 2], 4); },
  palm(g, rng, v) { shadowEll(g, 0, 2, 22, 8); g.lineWidth = 10; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-8, -40, 6, -80); g.stroke(); g.lineWidth = 6; g.strokeStyle = '#9a7040'; g.stroke(); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .55; g.save(); g.translate(6, -80); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(22, -10, 44, 6); g.quadraticCurveTo(22, 2, 0, 0); ol(g, '#4a9a40', 2.5); g.restore(); } },
  cactus(g, rng, v) { shadowEll(g, 0, 2, 16, 6); const col = '#5a9a4a'; const arm = (x, y, h, d) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + d * 12, y); g.lineTo(x + d * 12, y - h); g.arc(x + d * 12 - d * 4.5, y - h, 4.5, 0, Math.PI, true); g.lineTo(x + d * 3, y - h); g.lineTo(x + d * 3, y - 6); g.closePath(); }; g.beginPath(); g.roundRect(-8, -64, 16, 64, [8, 8, 0, 0]); ol(g, col, 3); arm(6, -28, 22, 1); ol(g, col, 3); if (v % 2) { arm(-6, -38, 16, -1); ol(g, col, 3); } g.strokeStyle = shade(col, -.25); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, -58); g.lineTo(-2, -4); g.moveTo(3, -58); g.lineTo(3, -4); g.stroke(); if (v % 3 === 0) { g.fillStyle = '#ff6aa0'; ell(g, 0, -66, 5, 3); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); } },
  joshua(g, rng, v) { shadowEll(g, 0, 2, 20, 7); g.strokeStyle = INK; const col = '#7a6a4a'; const br = (x, y, a, l, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = 10; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); g.lineWidth = 6; g.strokeStyle = col; g.stroke(); if (d > 0) { br(x2, y2, a - .6, l * .8, d - 1); br(x2, y2, a + .5, l * .7, d - 1); } else { g.fillStyle = '#6a8a3a'; blob(g, x2, y2 - 4, 9, 9, rng, .2, 8); ol(g, '#6a8a3a', 2.5); } }; br(0, 0, -Math.PI / 2, 30, 2); },
  fungus(g, rng, v) { shadowEll(g, 0, 2, 30, 10); const st = '#d8e8d0'; g.beginPath(); g.moveTo(-8, 0); g.quadraticCurveTo(-4, -30, -6, -56); g.lineTo(6, -56); g.quadraticCurveTo(4, -30, 9, 0); g.closePath(); ol(g, st, 3); const cap = ['#ff5ab0', '#5ad0ff', '#c070ff'][v % 3]; g.beginPath(); g.ellipse(0, -58, 40, 24, 0, Math.PI, 0); g.quadraticCurveTo(20, -50, 0, -52); g.quadraticCurveTo(-20, -50, -40, -58); g.closePath(); ol(g, cap, 3); g.fillStyle = shade(cap, -.25); g.beginPath(); g.ellipse(0, -55, 34, 5, 0, 0, Math.PI); g.fill(); for (let i = 0; i < 6; i++) { g.fillStyle = '#fffbe0'; ell(g, -26 + rng() * 52, -64 - rng() * 14, 3 + rng() * 3, 2 + rng() * 2); g.fill(); } g.strokeStyle = rgba('#ffffff', .6); g.lineWidth = 2; g.beginPath(); g.arc(-10, -66, 16, 3.6, 4.4); g.stroke(); },
  frond(g, rng, v) { shadowEll(g, 0, 2, 28, 9); const col = ['#2ab07a', '#1e9a8a'][v % 2]; for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .38; g.save(); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(12, -40, 0, -70 - rng() * 14); g.quadraticCurveTo(-12, -40, 0, 0); ol(g, i % 2 ? col : shade(col, .1), 2.5); g.strokeStyle = shade(col, -.3); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -62); g.stroke(); g.restore(); } g.fillStyle = '#ffe070'; g.beginPath(); g.arc(0, -8, 5, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); },
  spire(g, rng, v) { shadowEll(g, 0, 2, 22, 8); const col = '#2a2230'; poly(g, [[-18, 0], [-10, -50], [-4, -84], [4, -78], [10, -44], [18, 0]]); ol(g, col, 3); g.fillStyle = shade(col, .15); poly(g, [[-14, -4], [-8, -48], [-4, -78], [-2, -50], [-4, -4]]); g.fill(); g.strokeStyle = '#ff7a20'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(4, -6); g.lineTo(8, -30); g.lineTo(2, -52); g.stroke(); g.strokeStyle = '#ffd040'; g.lineWidth = 1; g.stroke(); },
  crystal(g, rng, v) { shadowEll(g, 0, 2, 22, 8); const col = ['#c05aff', '#5ad0ff', '#ff6a5a'][v % 3]; const shard = (x, h, a) => { g.save(); g.translate(x, 0); g.rotate(a); poly(g, [[-7, 0], [-6, -h * .8], [0, -h], [6, -h * .8], [7, 0]]); ol(g, col, 2.5); g.fillStyle = shade(col, .35); poly(g, [[-4, -2], [-3, -h * .78], [0, -h * .95], [0, -2]]); g.fill(); g.restore(); }; shard(-12, 34, -.35); shard(12, 30, .35); shard(0, 56, 0); },
  stalk(g, rng, v) { shadowEll(g, 0, 2, 20, 7); const col = '#6a2a6a'; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-14, -40, -4, -70); g.lineTo(4, -70); g.quadraticCurveTo(14, -40, 10, 0); g.closePath(); ol(g, col, 3); g.strokeStyle = shade(col, -.3); g.lineWidth = 2; for (let y = -10; y > -64; y -= 10) { g.beginPath(); g.moveTo(-8, y); g.quadraticCurveTo(0, y + 4, 8, y); g.stroke(); } g.fillStyle = '#b0ff60'; blob(g, 0, -80, 14, 16, rng, .1, 9); ol(g, '#b0ff60', 3); g.fillStyle = '#e8ffc0'; ell(g, -4, -86, 4, 5); g.fill(); },
};
const TREE_BOX = { w: 130, h: 175, ax: 65, ay: 160 };
export function treeSprite(kind, v = 0) { return sprite(`tree:${kind}:${v}`, TREE_BOX.w, TREE_BOX.h, TREE_BOX.ax, TREE_BOX.ay, (g, rng) => TREES[kind](g, rng, v)); }
export const TREE_KINDS = Object.keys(TREES);
reg('tree', (scene, x, y, o = {}) => {
  const kind = o.kind || 'oak', v = o.v ?? (Math.abs((x * 7 + y * 13) | 0) % 3);
  const e = new Prop({ x, y, r: 14, spr: treeSprite(kind, v), kind: 'tree', fadeBox: { w: 80, h: 130, y0: 14 } }); e.tags.add('tree');
  if (o.solid !== false) blockTiles(scene.map, tileOf(x), tileOf(y));
  // gentle sway for live trees: draw with tiny skew
  e.sway = (x * .013 + y * .007) % 6.28;
  e.draw = function (ctx, sc) { const a = fadeAlpha(this, sc); if (a < .99) ctx.globalAlpha = a; const s = Math.sin(sc.time * 1.3 + this.sway) * .012; ctx.transform(1, 0, s, 1, 0, 0); blit2(ctx, this.spr); ctx.globalAlpha = 1; };
  return e;
});
function blit2(ctx, s) { ctx.drawImage(s.c, -s.ax, -s.ay, s.w, s.h); }

// ---------- rocks, bushes, small flora ----------
const ROCKCOL = { bog: '#7a7a6a', castle: '#9a9690', vellenza: '#c8b498', smog: '#6a6670', metro: '#8a8a90', launch: '#b06a40', verdigris: '#6a5a8a', cinder: '#3a3040', hive: '#6a3a6a', orbit: '#6a6e80' };
export function rockSprite(col, big, v) {
  return sprite(`rock:${col}:${big}:${v}`, 110, 80, 55, 62, (g, rng) => {
    const s = big ? 1.5 : 1; shadowEll(g, 0, 2, 24 * s, 8 * s);
    blob(g, 0, -12 * s, 24 * s, 16 * s, rng, .16, 8); ol(g, col, 3);
    g.fillStyle = shade(col, .22); blob(g, -6 * s, -20 * s, 12 * s, 6 * s, rng, .2, 7); g.fill();
    g.fillStyle = shade(col, -.22); blob(g, 6 * s, -4 * s, 16 * s, 5 * s, rng, .2, 7); g.fill();
    g.strokeStyle = shade(col, -.4); g.lineWidth = 1.5; g.beginPath(); g.moveTo(4 * s, -24 * s); g.lineTo(8 * s, -14 * s); g.lineTo(5 * s, -8 * s); g.stroke();
    if (v % 3 === 0) { g.fillStyle = '#5a8a3a'; blob(g, -8 * s, -24 * s, 8 * s, 3.5 * s, rng, .2, 6); g.fill(); }
  });
}
reg('rock', (scene, x, y, o = {}) => {
  const col = o.color || ROCKCOL[scene.map.biome] || '#8a8a8a', big = !!o.big, v = Math.abs((x + y) | 0) % 5;
  const e = new Prop({ x, y, r: big ? 22 : 15, spr: rockSprite(col, big, v) });
  if (o.solid !== false) blockTiles(scene.map, tileOf(x), tileOf(y));
  return e;
});
export function bushSprite(col, berry, v) {
  return sprite(`bush:${col}:${berry}:${v}`, 80, 60, 40, 46, (g, rng) => {
    shadowEll(g, 0, 2, 20, 6); g.fillStyle = INK;
    const parts = [[-10, -10, 13], [10, -10, 13], [0, -18, 14]];
    for (const [x, y, r] of parts) { blob(g, x, y, r + 3, r * .85 + 3, rng, .1, 8); g.fill(); }
    g.fillStyle = col; for (const [x, y, r] of parts) { blob(g, x, y, r, r * .85, rng, .1, 8); g.fill(); }
    g.fillStyle = shade(col, .2); ell(g, -4, -24, 6, 3.5); g.fill();
    if (berry) { g.fillStyle = berry; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(-14 + rng() * 28, -22 + rng() * 16, 2.3, 0, 7); g.fill(); } }
  });
}
const BUSHCOL = { bog: ['#5a7a30', null], castle: ['#4a8a34', '#e0364c'], vellenza: ['#6a8a3a', '#ffe070'], smog: ['#4e5a40', null], metro: ['#4a9a40', null], launch: ['#8a9a50', null], verdigris: ['#1e9a7a', '#ff6ad0'], cinder: ['#4a3a3a', '#ff7a20'], hive: ['#7a2a6a', '#b0ff60'], orbit: ['#3a8a5a', null] };
reg('bush', (scene, x, y, o = {}) => { const [c, b] = BUSHCOL[scene.map.biome] || BUSHCOL.castle; return new Prop({ x, y, r: 14, spr: bushSprite(o.color || c, o.berry ?? b, Math.abs((x * 3 + y) | 0) % 4) }); });
reg('reeds', (scene, x, y) => new Prop({ x, y, r: 8, spr: sprite('reeds', 50, 60, 25, 52, (g, rng) => { for (let i = 0; i < 7; i++) { const x0 = -14 + i * 4.5, h = 26 + rng() * 18; g.lineWidth = 4.5; g.strokeStyle = INK; g.beginPath(); g.moveTo(x0, 0); g.quadraticCurveTo(x0 + 3, -h / 2, x0 + (rng() - .5) * 8, -h); g.stroke(); g.lineWidth = 2.2; g.strokeStyle = '#7a9a3a'; g.stroke(); if (i % 2) { g.fillStyle = '#6a4a2a'; ell(g, x0 + 1, -h + 4, 2.5, 6); g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke(); } } }) }));
reg('flowers', (scene, x, y, o = {}) => new Prop({ x, y, r: 6, layer: 0, spr: sprite('flowers:' + (o.color || '#ff7aa0'), 40, 30, 20, 20, (g, rng) => { for (let i = 0; i < 5; i++) { const fx = -12 + rng() * 24, fy = -6 + rng() * 10; line(g, fx, fy, fx, fy + 6, '#3a7a2a', 1.5); g.fillStyle = o.color || '#ff7aa0'; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; g.beginPath(); g.arc(fx + Math.cos(a) * 2.6, fy + Math.sin(a) * 2.6, 2, 0, 7); g.fill(); } g.fillStyle = '#ffe060'; g.beginPath(); g.arc(fx, fy, 1.6, 0, 7); g.fill(); } }) }));
reg('mushroom', (scene, x, y, o = {}) => new Prop({ x, y, r: 6, spr: sprite('mush:' + (o.color || '#e0364c'), 30, 30, 15, 24, (g) => { g.beginPath(); g.roundRect(-3, -10, 6, 10, 2); ol(g, '#f0e8d0', 2); g.beginPath(); g.ellipse(0, -10, 9, 7, 0, Math.PI, 0); g.closePath(); ol(g, o.color || '#e0364c', 2.5); g.fillStyle = '#fff'; g.beginPath(); g.arc(-3, -13, 1.6, 0, 7); g.arc(3, -14, 1.4, 0, 7); g.fill(); }) }));
reg('stump', (scene, x, y) => { blockTiles(scene.map, tileOf(x), tileOf(y)); return new Prop({ x, y, r: 12, spr: sprite('stump', 50, 44, 25, 34, (g) => { shadowEll(g, 0, 2, 16, 5); g.beginPath(); g.moveTo(-14, 0); g.lineTo(-12, -14); g.lineTo(12, -14); g.lineTo(15, 0); g.closePath(); ol(g, '#7a4e2c', 3); ell(g, 0, -14, 12, 5); ol(g, '#d8b080', 2.5); g.strokeStyle = '#a07a4a'; g.lineWidth = 1.2; ell(g, 0, -14, 6, 2.4); g.stroke(); }) }); });
reg('bones', (scene, x, y, o = {}) => new Prop({ x, y, r: 10, layer: 0, spr: sprite('bones:' + !!o.big, 90, 60, 45, 36, (g, rng) => { const b = (x0, y0, a, l) => { g.save(); g.translate(x0, y0); g.rotate(a); g.beginPath(); g.roundRect(-l / 2, -2.5, l, 5, 2.5); ol(g, '#efe6d0', 2); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * l / 2, -2.5, 3.2, 0, 7); g.arc(s * l / 2, 2.5, 3.2, 0, 7); ol(g, '#efe6d0', 2); } g.restore(); }; b(-10, 0, .3, 22); b(8, 6, -.6, 18); if (o.big) { g.beginPath(); g.ellipse(14, -10, 16, 11, 0, 0, 7); ol(g, '#efe6d0', 3); g.fillStyle = INK; ell(g, 8, -12, 4, 4); g.fill(); ell(g, 20, -12, 4, 4); g.fill(); for (let i = 0; i < 4; i++) { g.fillStyle = '#efe6d0'; poly(g, [[4 + i * 6, -2], [8 + i * 6, -2], [6 + i * 6, 6]]); ol(g, '#efe6d0', 1.5); } } }) }));
reg('alien_flora', (scene, x, y, o = {}) => {
  const v = Math.abs((x * 5 + y) | 0) % 3, col = o.color || ['#ff5ab0', '#5ad0ff', '#b0ff60'][v];
  const e = new Prop({ x, y, r: 10, spr: sprite('aflora:' + col + v, 60, 70, 30, 60, (g, rng) => { shadowEll(g, 0, 2, 14, 4); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .5, l = 30 + rng() * 16; const x2 = Math.cos(a) * l, y2 = Math.sin(a) * l; g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(x2 * .2, y2 * .6, x2, y2); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#2a8a6a'; g.stroke(); g.beginPath(); g.arc(x2, y2, 6, 0, 7); ol(g, col, 2.5); g.fillStyle = '#fff'; g.beginPath(); g.arc(x2 - 2, y2 - 2, 1.8, 0, 7); g.fill(); } }) });
  e.glow = col; e.drawLive = function (ctx, sc) { const a = .25 + Math.sin(sc.time * 2 + x) * .12; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(this.glow, a); ctx.beginPath(); ctx.arc(0, -40, 26, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; };
  return e;
});
reg('lilypad', (scene, x, y) => new Prop({ x, y, r: 8, layer: 0, spr: sprite('lily', 30, 20, 15, 10, (g) => { g.beginPath(); g.moveTo(0, 0); g.ellipse(0, 0, 10, 6, 0, .5, Math.PI * 2 - .2); g.closePath(); ol(g, '#5a9a3a', 2); }) }));
reg('crater', (scene, x, y, o = {}) => new Prop({ x, y, r: 30, layer: 0, spr: sprite('crater:' + (o.color || '#8a5a3a'), 120, 80, 60, 40, (g, rng) => { const c = o.color || '#8a5a3a'; blob(g, 0, 0, 44, 26, rng, .1, 12); ol(g, shade(c, .1), 3); blob(g, 0, 3, 32, 17, rng, .12, 10); ol(g, shade(c, -.25), 2); g.fillStyle = shade(c, -.4); ell(g, 2, 6, 22, 10); g.fill(); }) }));
export { TREES };
