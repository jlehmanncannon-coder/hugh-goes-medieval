// Era props: fences, stalls, lamps, banners, wells, windmills, carts, cars, rockets, gantries,
// train cars, boats, cranes, smokestacks, breakable crates/barrels, tents, campfires.
import { G } from '../core/game.js';
import { INK, shade, mix, rgba, ol, blob, ell, poly, line, shadowEll, sprite } from './util.js';
import { Prop, Breakable, blockTiles, reg, eraOf, tileOf, puff, onScreen } from './propbase.js';

const glow = (ctx, x, y, r, col, a) => { ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; };
export { glow };
function flame(ctx, x, y, s, t) { const f = Math.sin(t * 17) * .15 + Math.sin(t * 7.3) * .1; ctx.beginPath(); ctx.moveTo(x - 5 * s, y); ctx.quadraticCurveTo(x - 6 * s, y - 8 * s, x + f * 8, y - (15 + f * 6) * s); ctx.quadraticCurveTo(x + 6 * s, y - 8 * s, x + 5 * s, y); ctx.closePath(); ctx.fillStyle = '#ff8a2a'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 2.5 * s, y); ctx.quadraticCurveTo(x, y - 9 * s, x + f * 4, y - 9 * s); ctx.quadraticCurveTo(x + 3 * s, y - 4 * s, x + 2.5 * s, y); ctx.fillStyle = '#ffe070'; ctx.fill(); }
export { flame };

// ---------- fences (per tile, auto-connecting) ----------
const FENCE = ['wattle', 'rail', 'iron', 'iron', 'chain', 'barrier', 'energy'];
function fenceSprite(style, mask) {
  return sprite(`fence:${style}:${mask}`, 60, 70, 30, 54, (g) => {
    const L = mask & 1, Rt = mask & 2, U = mask & 4, D = mask & 8;
    const post = { wattle: '#7a5a34', rail: '#8a5a34', iron: '#3a3440', chain: '#9aa0a8', barrier: '#d0ccc4', energy: '#5a6070' }[style];
    const h = style === 'barrier' ? 22 : 30;
    const seg = (x0, x1) => {
      if (style === 'wattle') { g.beginPath(); g.rect(x0, -h + 4, x1 - x0, h - 6); ol(g, '#9a7a4a', 2.5); g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; for (let y = -h + 8; y < 0; y += 5) { g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 3, x1, y); g.stroke(); } }
      else if (style === 'rail') { for (const y of [-h + 6, -h / 2]) { g.beginPath(); g.rect(x0, y, x1 - x0, 5); ol(g, '#a0703e', 2); } }
      else if (style === 'iron') { g.beginPath(); g.rect(x0, -h + 4, x1 - x0, 3); ol(g, post, 1.5); for (let x = x0 + 4; x < x1; x += 6) { line(g, x, -h + 2, x, -2, post, 2); g.fillStyle = post; poly(g, [[x - 2, -h + 2], [x + 2, -h + 2], [x, -h - 3]]); g.fill(); } }
      else if (style === 'chain') { g.beginPath(); g.rect(x0, -h + 2, x1 - x0, h - 4); g.fillStyle = 'rgba(180,190,200,.25)'; g.fill(); g.strokeStyle = 'rgba(160,170,180,.8)'; g.lineWidth = 1; for (let x = x0 - 30; x < x1; x += 5) { g.beginPath(); g.moveTo(x, -2); g.lineTo(x + h, -h + 2); g.moveTo(x + h, -2); g.lineTo(x, -h + 2); g.stroke(); } line(g, x0, -h + 2, x1, -h + 2, '#9aa0a8', 2.5); }
      else if (style === 'barrier') { g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0, -h); g.lineTo(x1, -h); g.lineTo(x1, 0); g.closePath(); ol(g, post, 2.5); g.fillStyle = '#e0364c'; g.fillRect(x0, -h + 4, x1 - x0, 4); }
      else if (style === 'energy') { g.fillStyle = 'rgba(80,240,255,.35)'; g.fillRect(x0, -h + 2, x1 - x0, h - 4); for (const y of [-h + 4, -h / 2, -4]) line(g, x0, y, x1, y, '#6af0ff', 1.5); }
    };
    if (L) seg(-20, 0); if (Rt) seg(0, 20);
    // vertical runs: draw a short stub going up/down
    if (U) { g.save(); g.globalAlpha = 1; g.beginPath(); g.rect(-2, -h - 20, 4, 20); ol(g, post, 1.5); g.restore(); }
    g.beginPath(); g.rect(-4, -h - 4, 8, h + 4); ol(g, post, 2.5);
    if (style === 'energy') { g.fillStyle = '#6af0ff'; g.beginPath(); g.arc(0, -h - 6, 3, 0, 7); g.fill(); }
    void D;
  });
}
reg('fence', (scene, x, y, o = {}) => {
  const tx = tileOf(x), ty = tileOf(y), style = o.style || FENCE[eraOf(scene)] || 'rail';
  blockTiles(scene.map, tx, ty);
  const e = new Prop({ x: tx * 40 + 20, y: ty * 40 + 32, r: 10, kind: 'fence', style, mask: o.mask ?? 3 });
  e.tags.add('fence'); e.spr = fenceSprite(style, e.mask); return e;
});
// place a run of fence tiles with auto masks; returns entities
export function fenceRun(scene, tiles, style) {
  const set = new Set(tiles.map(([x, y]) => x + ',' + y));
  for (const [x, y] of tiles) { const m = (set.has(x - 1 + ',' + y) ? 1 : 0) | (set.has(x + 1 + ',' + y) ? 2 : 0) | (set.has(x + ',' + (y - 1)) ? 4 : 0) | (set.has(x + ',' + (y + 1)) ? 8 : 0); scene.spawnProp('fence', x * 40 + 20, y * 40 + 20, { style, mask: m }); }
}

// ---------- market stall ----------
const GOODS = [['#e0364c', '#ffc53d', '#8ac040'], ['#c06a3a', '#e8d8b0', '#a03a6a'], ['#3a6ac0', '#ffe070', '#f0f0f0'], ['#f0eadc', '#3a3440', '#c0a060'], ['#e05a3a', '#f0d040', '#3ab0e0'], ['#e0e0f0', '#3ab0e0', '#ff7a20'], ['#c05aff', '#7affd0', '#ff5ab0']];
reg('stall', (scene, x, y, o = {}) => {
  const era = eraOf(scene), col = o.color || ['#e0364c', '#3a7ac0', '#2a9a6a', '#e0a020', '#a03ab0'][Math.abs((x / 40 | 0) * 7 + (y / 40 | 0)) % 5];
  blockTiles(scene.map, tileOf(x) - 1, tileOf(y), 2, 1);
  return new Prop({ x, y, r: 26, spr: sprite(`stall:${era}:${col}`, 120, 110, 60, 92, (g, rng) => {
    shadowEll(g, 0, 2, 44, 9);
    for (const px of [-36, 36]) { g.beginPath(); g.rect(px - 3, -62, 6, 62); ol(g, era >= 4 ? '#9aa0a8' : '#7a5a34', 2.5); }
    g.beginPath(); g.rect(-42, -28, 84, 26); ol(g, era >= 4 ? '#d0d0d8' : '#9a6a3e', 3);
    g.strokeStyle = shade(era >= 4 ? '#d0d0d8' : '#9a6a3e', -.25); g.lineWidth = 1.5; for (let x0 = -32; x0 < 42; x0 += 12) { g.beginPath(); g.moveTo(x0, -26); g.lineTo(x0, -4); g.stroke(); }
    const gc = GOODS[era] || GOODS[0]; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-32 + i * 8, -32 + (i % 2) * 2, 4.5, 0, 7); ol(g, gc[i % 3], 1.8); }
    for (let i = 0; i < 6; i++) { const x0 = -46 + i * 92 / 6; poly(g, [[x0, -76], [x0 + 92 / 6, -76], [x0 + 92 / 6 + 2, -58], [x0 - 2, -58]]); ol(g, i % 2 ? col : '#fff4dc', 2.5); g.beginPath(); g.arc(x0 + 92 / 12, -58, 92 / 12, 0, Math.PI); ol(g, i % 2 ? col : '#fff4dc', 2); }
  }) });
});

// ---------- lights ----------
reg('lamp', (scene, x, y, o = {}) => {
  const era = o.era ?? eraOf(scene);
  const kind = o.kind || ['torch', 'torch', 'lantern', 'gaslamp', 'streetlamp', 'flood', 'pylon'][era];
  const e = new Prop({ x, y, r: 6, kind: 'lamp', lampKind: kind, layer: 1 });
  const H = { torch: 44, brazier: 26, lantern: 56, gaslamp: 74, streetlamp: 96, flood: 80, pylon: 70, candle: 14 }[kind] || 50;
  const col = { torch: '#ff9a3a', brazier: '#ff8a2a', lantern: '#ffc860', gaslamp: '#ffe0a0', streetlamp: '#fff0c0', flood: '#e8f4ff', pylon: '#6af0ff', candle: '#ffd070' }[kind];
  e.spr = sprite('lamp:' + kind, 70, H + 40, 35, H + 26, (g) => {
    shadowEll(g, 0, 2, 9, 3);
    if (kind === 'torch') { g.beginPath(); g.moveTo(-3, 0); g.lineTo(-4, -H + 8); g.lineTo(4, -H + 8); g.lineTo(3, 0); g.closePath(); ol(g, '#7a5a34', 2.5); g.beginPath(); g.rect(-6, -H + 4, 12, 8); ol(g, '#5a5a62', 2.5); }
    else if (kind === 'brazier') { poly(g, [[-14, -H + 4], [14, -H + 4], [8, -8], [-8, -8]]); ol(g, '#4a4450', 3); line(g, -8, -8, -12, 0, INK, 3); line(g, 8, -8, 12, 0, INK, 3); g.fillStyle = '#ff7a2a'; ell(g, 0, -H + 4, 12, 3); g.fill(); }
    else if (kind === 'candle') { g.beginPath(); g.rect(-3, -H + 2, 6, H - 2); ol(g, '#f0e8d0', 2); }
    else if (kind === 'lantern' || kind === 'gaslamp') { const pc = kind === 'gaslamp' ? '#2a3a3a' : '#5a3a22'; g.beginPath(); g.rect(-3, -H + 12, 6, H - 12); ol(g, pc, 2.5); g.beginPath(); g.rect(-8, 0 - 4, 16, 4); ol(g, pc, 2); g.beginPath(); g.rect(-8, -H - 6, 16, 18); ol(g, rgba(col, .9), 2.5); poly(g, [[-10, -H - 6], [10, -H - 6], [0, -H - 16]]); ol(g, pc, 2.5); }
    else if (kind === 'streetlamp') { g.beginPath(); g.rect(-3, -H, 6, H); ol(g, '#4a4e58', 2.5); g.beginPath(); g.moveTo(0, -H); g.quadraticCurveTo(0, -H - 10, 16, -H - 8); g.lineWidth = 6; g.strokeStyle = INK; g.stroke(); g.lineWidth = 3; g.strokeStyle = '#4a4e58'; g.stroke(); g.beginPath(); g.ellipse(18, -H - 6, 10, 4, 0, 0, 7); ol(g, '#fff4c0', 2); }
    else if (kind === 'flood') { for (const s of [-1, 1]) line(g, s * 8, 0, s * 2, -H + 10, INK, 3); g.beginPath(); g.rect(-14, -H - 6, 28, 16); ol(g, '#8a8e98', 2.5); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 6, -H + 2, 5, 0, 7); ol(g, '#e8f4ff', 1.5); } }
    else if (kind === 'pylon') { poly(g, [[-8, 0], [8, 0], [3, -H], [-3, -H]]); ol(g, '#3a3e50', 2.5); g.beginPath(); g.arc(0, -H - 6, 7, 0, 7); ol(g, '#6af0ff', 2.5); }
  });
  e.glowY = kind === 'streetlamp' ? -H - 4 : kind === 'flood' ? -H : -H - 4; e.glowX = kind === 'streetlamp' ? 18 : 0; e.col = col;
  e.drawLive = function (ctx, sc) {
    const t = sc.time + x * .01, fl = kind === 'torch' || kind === 'brazier' || kind === 'candle';
    if (fl) flame(ctx, 0, kind === 'brazier' ? -H + 4 : kind === 'candle' ? -H + 2 : -H + 6, kind === 'candle' ? .5 : kind === 'brazier' ? 1.3 : 1, t);
    glow(ctx, this.glowX, this.glowY, kind === 'candle' ? 40 : 90, this.col, (fl ? .28 + Math.sin(t * 13) * .05 : .25) * (.6 + sc.darkness));
  };
  if (kind === 'brazier' || kind === 'flood' || kind === 'streetlamp' || kind === 'pylon') blockTiles(scene.map, tileOf(x), tileOf(y));
  e.tags.add('light'); return e;
});
reg('banner', (scene, x, y, o = {}) => {
  const col = o.color || '#e0364c', era = eraOf(scene);
  const e = new Prop({ x, y, r: 6, kind: 'banner' });
  e.draw = function (ctx, sc) {
    const t = sc.time * 3 + x * .05; shadowEll(ctx, 0, 2, 8, 3);
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -86); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = era >= 3 ? '#8a8e98' : '#7a5a34'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -84); for (let i = 0; i <= 6; i++) ctx.lineTo(i * 6, -84 + Math.sin(t + i * .7) * 3); for (let i = 6; i >= 0; i--) ctx.lineTo(i * 6, -54 + Math.sin(t + i * .7) * 3 + (i === 6 ? -6 : 0)); ctx.closePath(); ol(ctx, col, 2.5);
    ctx.fillStyle = o.emblem || '#ffc53d'; ctx.beginPath(); ctx.arc(18, -70 + Math.sin(t + 2) * 3, 5, 0, 7); ctx.fill();
  };
  return e;
});

// ---------- town furniture ----------
reg('well', (scene, x, y) => { blockTiles(scene.map, tileOf(x), tileOf(y)); return new Prop({ x, y, r: 20, spr: sprite('well', 90, 120, 45, 100, (g) => { shadowEll(g, 0, 4, 30, 8); g.beginPath(); g.ellipse(0, -14, 26, 12, 0, 0, Math.PI); g.lineTo(26, -30); g.ellipse(0, -30, 26, 12, 0, 0, Math.PI, true); g.closePath(); ol(g, '#9a948a', 3); g.strokeStyle = '#6a6660'; g.lineWidth = 1.5; for (let i = -20; i < 24; i += 10) { g.beginPath(); g.moveTo(i, -26); g.lineTo(i, -8); g.stroke(); } g.beginPath(); g.ellipse(0, -30, 26, 12, 0, 0, 7); ol(g, '#a8a296', 3); g.fillStyle = '#1a2a3a'; ell(g, 0, -30, 18, 7); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.rect(s * 22 - 3, -76, 6, 46); ol(g, '#7a5a34', 2.5); } poly(g, [[-32, -70], [32, -70], [0, -92]]); ol(g, '#8a4a3a', 3); line(g, -22, -62, 22, -62, INK, 4); line(g, 0, -62, 0, -44, '#6a5a4a', 1.5); g.beginPath(); g.rect(-5, -46, 10, 9); ol(g, '#8a6a3a', 2); }) }); });
reg('fountain', (scene, x, y, o = {}) => {
  const tx = tileOf(x), ty = tileOf(y); blockTiles(scene.map, tx - 1, ty - 1, 3, 2);
  const era = eraOf(scene), stone = era >= 4 ? '#c8c4bc' : '#e8dcc4';
  const e = new Prop({ x, y: y + 20, r: 50, spr: sprite('fountain:' + stone, 170, 170, 85, 130, (g) => { shadowEll(g, 0, 2, 70, 16); g.beginPath(); g.ellipse(0, -16, 66, 26, 0, 0, Math.PI); g.lineTo(66, -30); g.ellipse(0, -30, 66, 26, 0, 0, Math.PI, true); g.closePath(); ol(g, stone, 3); g.beginPath(); g.ellipse(0, -30, 66, 26, 0, 0, 7); ol(g, shade(stone, .1), 3); g.fillStyle = '#3aa0c8'; ell(g, 0, -30, 56, 19); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; ell(g, 0, -30, 40, 12); g.stroke(); g.beginPath(); g.rect(-8, -84, 16, 54); ol(g, stone, 3); g.beginPath(); g.ellipse(0, -84, 22, 8, 0, 0, 7); ol(g, shade(stone, .1), 3); g.fillStyle = '#3aa0c8'; ell(g, 0, -84, 16, 5); g.fill(); g.beginPath(); g.arc(0, -98, 8, 0, 7); ol(g, '#d0a040', 2.5); }) });
  e.drawLive = function (ctx, sc) { const t = sc.time; ctx.strokeStyle = 'rgba(200,240,255,.85)'; ctx.lineWidth = 2.5; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + t * .5, dx = Math.cos(a) * 30, dy = Math.sin(a) * 10; ctx.beginPath(); ctx.moveTo(0, -104); ctx.quadraticCurveTo(dx * .8, -124 + dy * .3, dx * 1.3, -32 + dy); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 5; i++) { const a = t * 3 + i * 1.3; ctx.beginPath(); ctx.arc(Math.cos(a) * 36, -30 + Math.sin(a * 1.7) * 12, 1.8, 0, 7); ctx.fill(); } };
  return e;
});
reg('windmill', (scene, x, y) => {
  blockTiles(scene.map, tileOf(x) - 1, tileOf(y) - 1, 3, 2);
  const e = new Prop({ x, y: y + 20, r: 40, fadeBox: { w: 150, h: 220, y0: 30 }, spr: sprite('windmill', 160, 230, 80, 210, (g) => { shadowEll(g, 0, 2, 56, 12); poly(g, [[-44, 0], [44, 0], [28, -130], [-28, -130]]); ol(g, '#efe4c8', 3); g.strokeStyle = '#c8b898'; g.lineWidth = 1.5; for (let y0 = -20; y0 > -130; y0 -= 18) { g.beginPath(); g.moveTo(-40 - y0 * .12, y0); g.lineTo(40 + y0 * .12, y0); g.stroke(); } g.beginPath(); g.moveTo(-12, 0); g.lineTo(-12, -24); g.arc(0, -24, 12, Math.PI, 0); g.lineTo(12, 0); g.closePath(); ol(g, '#6a3e22', 3); g.beginPath(); g.arc(0, -80, 7, 0, 7); ol(g, '#3a4a6a', 2.5); poly(g, [[-36, -126], [36, -126], [0, -168]]); ol(g, '#8a4a3a', 3); }) });
  e.drawLive = function (ctx, sc) { const a = sc.time * .9; ctx.save(); ctx.translate(0, -140); ctx.rotate(a); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.rect(-4, 0, 8, 74); ol(ctx, '#7a5a34', 2.5); ctx.beginPath(); ctx.rect(4, 14, 20, 58); ol(ctx, 'rgba(255,244,220,.9)', 2); ctx.strokeStyle = '#b8a890'; ctx.lineWidth = 1; for (let k = 24; k < 70; k += 10) { ctx.beginPath(); ctx.moveTo(4, k); ctx.lineTo(24, k); ctx.stroke(); } } ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ol(ctx, '#5a3a22', 2.5); ctx.restore(); };
  return e;
});
reg('haystack', (scene, x, y) => { blockTiles(scene.map, tileOf(x), tileOf(y)); return new Prop({ x, y, r: 18, spr: sprite('hay', 80, 70, 40, 56, (g, rng) => { shadowEll(g, 0, 2, 28, 7); g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(-30, -40, 0, -46); g.quadraticCurveTo(30, -40, 28, 0); g.closePath(); ol(g, '#e0b850', 3); g.strokeStyle = '#b8902a'; g.lineWidth = 1.5; for (let i = 0; i < 18; i++) { const px = -22 + rng() * 44, py = -38 + rng() * 34; g.beginPath(); g.moveTo(px, py); g.lineTo(px + (rng() - .5) * 6, py + 7); g.stroke(); } }) }); });
reg('scarecrow', (scene, x, y) => new Prop({ x, y, r: 8, spr: sprite('scarecrow', 70, 90, 35, 80, (g) => { shadowEll(g, 0, 2, 10, 3); line(g, 0, 0, 0, -60, '#7a5a34', 4); line(g, -24, -44, 24, -44, '#7a5a34', 4); g.beginPath(); g.rect(-14, -50, 28, 26); ol(g, '#4a6aa0', 2.5); g.beginPath(); g.arc(0, -62, 10, 0, 7); ol(g, '#e0c890', 2.5); g.fillStyle = INK; g.fillRect(-5, -65, 3, 3); g.fillRect(3, -65, 3, 3); line(g, -4, -57, 4, -58, INK, 1.5); poly(g, [[-16, -68], [16, -68], [0, -84]]); ol(g, '#8a6a3a', 2.5); }) }));
reg('signpost', (scene, x, y, o = {}) => new Prop({ x, y, r: 6, spr: sprite('signpost:' + (o.text || ''), 120, 90, 60, 80, (g) => { shadowEll(g, 0, 2, 8, 3); g.beginPath(); g.rect(-3, -60, 6, 60); ol(g, '#7a5a34', 2.5); poly(g, [[-30, -58], [26, -58], [34, -50], [26, -42], [-30, -42]]); ol(g, '#a0703e', 2.5); g.fillStyle = INK; g.font = '900 9px Nunito, sans-serif'; g.textAlign = 'center'; g.fillText(o.text || '→', 0, -47); }) }));
reg('tent', (scene, x, y, o = {}) => {
  const era = eraOf(scene), col = o.color || ['#a08a60', '#c03a3a', '#e0d0a0', '#6a6a50', '#5a6a3a', '#5a6a3a', '#8a909a'][era];
  blockTiles(scene.map, tileOf(x) - 1, tileOf(y) - 1, 2, 1);
  return new Prop({ x, y, r: 26, spr: sprite('tent:' + col, 120, 100, 60, 82, (g) => { shadowEll(g, 0, 2, 44, 9); poly(g, [[-44, 0], [0, -62], [44, 0]]); ol(g, col, 3); poly(g, [[0, -62], [44, 0], [54, -6], [14, -64]]); ol(g, shade(col, -.2), 3); poly(g, [[-12, 0], [0, -30], [12, 0]]); ol(g, '#2a1a20', 2.5); line(g, 0, -62, 0, -74, INK, 3); poly(g, [[0, -74], [14, -70], [0, -66]]); ol(g, '#e0364c', 2); }) });
});
reg('campfire', (scene, x, y) => {
  const e = new Prop({ x, y, r: 12, kind: 'campfire', spr: sprite('campfire', 60, 40, 30, 26, (g) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; g.beginPath(); g.ellipse(Math.cos(a) * 14, Math.sin(a) * 6, 5, 4, 0, 0, 7); ol(g, '#8a8a8a', 2); } line(g, -10, -2, 10, -6, '#6a4224', 5); line(g, -10, -6, 10, -2, '#7a4e2c', 5); }) });
  e.drawLive = function (ctx, sc) { flame(ctx, -3, -2, 1.3, sc.time + x); flame(ctx, 4, -2, 1, sc.time * 1.2 + 3); glow(ctx, 0, -10, 110, '#ff8a3a', .26 + Math.sin(sc.time * 11) * .04); };
  e.update = function (dt, sc) { if (Math.random() < dt * 4 && onScreen(sc, this.x, this.y)) sc.particles.push({ x: this.x + (Math.random() - .5) * 10, y: this.y - 14, vx: (Math.random() - .5) * 20, vy: -50 - Math.random() * 30, life: 1.2, max: 1.2, size: 3, color: '#ffb040', drag: .5 }); };
  e.tags.add('light'); return e;
});
reg('statue', (scene, x, y, o = {}) => { blockTiles(scene.map, tileOf(x), tileOf(y)); const col = o.color || '#c8c4bc'; return new Prop({ x, y, r: 20, spr: sprite('statue:' + col + (o.hugh ? 'h' : ''), 80, 150, 40, 130, (g) => { shadowEll(g, 0, 2, 26, 7); g.beginPath(); g.rect(-22, -36, 44, 36); ol(g, shade(col, -.1), 3); g.beginPath(); g.rect(-26, -40, 52, 8); ol(g, col, 2.5); if (o.hugh) { g.beginPath(); g.roundRect(-12, -84, 24, 44, 8); ol(g, col, 3); g.beginPath(); g.arc(0, -96, 14, 0, 7); ol(g, col, 3); g.beginPath(); g.ellipse(0, -96, 10, 7, 0, 0, 7); ol(g, shade(col, -.3), 2); line(g, 0, -110, 0, -120, INK, 2); g.beginPath(); g.arc(0, -121, 3, 0, 7); ol(g, col, 2); line(g, 12, -76, 24, -94, INK, 6); line(g, 12, -76, 24, -94, col, 3); } else { g.beginPath(); g.moveTo(-14, -40); g.lineTo(-10, -86); g.lineTo(10, -86); g.lineTo(14, -40); g.closePath(); ol(g, col, 3); g.beginPath(); g.arc(0, -96, 11, 0, 7); ol(g, col, 3); line(g, 10, -80, 22, -110, INK, 6); line(g, 10, -80, 22, -110, col, 3); } }) }); });
reg('bench', (scene, x, y) => new Prop({ x, y, r: 12, spr: sprite('bench', 80, 50, 40, 38, (g) => { shadowEll(g, 0, 2, 24, 5); g.beginPath(); g.rect(-24, -16, 48, 6); ol(g, '#8a5a34', 2); g.beginPath(); g.rect(-24, -28, 48, 8); ol(g, '#9a6a3e', 2); for (const s of [-1, 1]) line(g, s * 20, -10, s * 20, 0, INK, 3); }) }));
reg('hydrant', (scene, x, y) => new Prop({ x, y, r: 8, spr: sprite('hydrant', 40, 50, 20, 40, (g) => { shadowEll(g, 0, 2, 8, 3); g.beginPath(); g.roundRect(-7, -26, 14, 26, [7, 7, 2, 2]); ol(g, '#e0364c', 2.5); g.beginPath(); g.rect(-11, -18, 22, 6); ol(g, '#c02a3a', 2); g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(0, -27, 3, 0, 7); g.fill(); }) }));
reg('billboard', (scene, x, y, o = {}) => { blockTiles(scene.map, tileOf(x) - 1, tileOf(y), 3, 1); const txt = o.text || 'BUY THINGS'; return new Prop({ x, y, r: 20, spr: sprite('bb:' + txt, 180, 170, 90, 150, (g) => { shadowEll(g, 0, 2, 50, 7); for (const s of [-1, 1]) { g.beginPath(); g.rect(s * 40 - 4, -70, 8, 70); ol(g, '#5a5e68', 2.5); } g.beginPath(); g.rect(-80, -140, 160, 74); ol(g, o.bg || '#fff4dc', 3.5); g.fillStyle = o.fg || '#e0364c'; g.font = "900 20px 'Luckiest Guy', Nunito, sans-serif"; g.textAlign = 'center'; g.fillText(txt, 0, -98); g.font = '700 10px Nunito, sans-serif'; g.fillStyle = INK; g.fillText(o.sub || '', 0, -80); }) }); });
reg('phonebooth', (scene, x, y) => { blockTiles(scene.map, tileOf(x), tileOf(y)); return new Prop({ x, y, r: 14, spr: sprite('phone', 60, 110, 30, 96, (g) => { shadowEll(g, 0, 2, 16, 4); g.beginPath(); g.rect(-15, -78, 30, 78); ol(g, '#3a6ac0', 3); g.beginPath(); g.rect(-10, -64, 20, 50); ol(g, '#a8d0f0', 2); g.beginPath(); g.rect(-15, -84, 30, 8); ol(g, '#2a4a90', 2.5); g.fillStyle = '#fff'; g.font = '900 6px Nunito'; g.textAlign = 'center'; g.fillText('PHONE', 0, -78); }) }); });
reg('gatehouse', (scene, x, y, o = {}) => {
  // purely visual arch over a gap (gap tiles must stay walkable); x,y = bottom center of the wall row
  const w = (o.w || 3) * 40, col = o.color || '#9a948a';
  const e = new Prop({ x, y, r: 10, sortY: 2, spr: sprite(`gatehouse:${w}:${col}`, w + 120, 200, w / 2 + 60, 170, (g) => {
    for (const s of [-1, 1]) { const tx0 = s * (w / 2 + 22); g.beginPath(); g.rect(tx0 - 22, -150, 44, 150); ol(g, col, 3); g.strokeStyle = shade(col, -.3); g.lineWidth = 1.5; for (let yy = -140; yy < 0; yy += 10) { g.beginPath(); g.moveTo(tx0 - 22, yy); g.lineTo(tx0 + 22, yy); g.stroke(); } for (let k = -22; k < 22; k += 11) { g.beginPath(); g.rect(tx0 + k, -160, 8, 10); ol(g, col, 2); } g.fillStyle = INK; g.beginPath(); g.roundRect(tx0 - 3, -120, 6, 18, 3); g.fill(); }
    g.beginPath(); g.moveTo(-w / 2, -70); g.arc(0, -70, w / 2, Math.PI, 0); g.lineTo(w / 2, -120); g.lineTo(-w / 2, -120); g.closePath(); ol(g, col, 3);
    g.fillStyle = '#4a4450'; for (let k = -w / 2 + 8; k < w / 2; k += 10) g.fillRect(k, -88 + Math.abs(k) * .3, 3, 14);
    poly(g, [[-16, -120], [16, -120], [16, -96], [0, -90], [-16, -96]]); ol(g, o.banner || '#3a5ac0', 2.5);
  }) });
  return e;
});
reg('dummy_fallback', (scene, x, y) => {
  const e = new Breakable({ x, y, r: 14, hp: 9999, maxHp: 9999, bleed: 'dust', kind: 'training_dummy', name: 'Training Dummy' });
  e.spr = sprite('dummy', 60, 90, 30, 80, (g) => { shadowEll(g, 0, 2, 14, 4); line(g, 0, 0, 0, -30, '#7a5a34', 5); g.beginPath(); g.roundRect(-14, -58, 28, 34, 10); ol(g, '#d8b860', 3); line(g, -22, -48, 22, -48, '#7a5a34', 4); g.beginPath(); g.arc(0, -66, 10, 0, 7); ol(g, '#e0c880', 3); g.strokeStyle = '#e0364c'; g.lineWidth = 2; g.beginPath(); g.arc(0, -42, 6, 0, 7); g.stroke(); g.beginPath(); g.arc(0, -42, 2, 0, 7); g.stroke(); });
  e.onHurt = function () { this.wob = .4; this.hp = this.maxHp; };
  e.die = function () { this.hp = this.maxHp; };
  return e;
});

// ---------- breakables ----------
const CRATE_LOOK = [['crate', '#9a6a3a'], ['crate', '#8a5a30'], ['pot', '#c07a4a'], ['barrel', '#7a5a34'], ['trash', '#6a7a6a'], ['supply', '#d0d4dc'], ['egg', '#8a3a8a']];
function crateArt(kind, col) {
  return sprite(`brk:${kind}:${col}`, 60, 70, 30, 56, (g) => {
    shadowEll(g, 0, 2, 16, 5);
    if (kind === 'crate' || kind === 'supply') { g.beginPath(); g.rect(-15, -30, 30, 30); ol(g, col, 3); poly(g, [[-15, -30], [-9, -38], [21, -38], [15, -30]]); ol(g, shade(col, .15), 2.5); poly(g, [[15, -30], [21, -38], [21, -8], [15, 0]]); ol(g, shade(col, -.2), 2.5); if (kind === 'crate') { line(g, -15, -30, 15, 0, shade(col, -.35), 2.5); line(g, -13, -15, 13, -15, shade(col, -.35), 2); } else { g.fillStyle = '#e0364c'; g.fillRect(-4, -26, 8, 22); g.fillRect(-11, -19, 22, 8); } }
    else if (kind === 'barrel') { g.beginPath(); g.moveTo(-13, -2); g.quadraticCurveTo(-17, -18, -13, -34); g.lineTo(13, -34); g.quadraticCurveTo(17, -18, 13, -2); g.closePath(); ol(g, col, 3); for (const y of [-9, -27]) line(g, -15, y, 15, y, '#4a4450', 3); g.beginPath(); g.ellipse(0, -34, 13, 4.5, 0, 0, 7); ol(g, shade(col, .2), 2.5); }
    else if (kind === 'pot') { g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-18, -16, -8, -30); g.lineTo(-6, -36); g.lineTo(6, -36); g.lineTo(8, -30); g.quadraticCurveTo(18, -16, 6, 0); g.closePath(); ol(g, col, 3); g.strokeStyle = '#2a1a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, -18); g.lineTo(12, -18); g.stroke(); }
    else if (kind === 'trash') { g.beginPath(); g.moveTo(-12, 0); g.lineTo(-14, -30); g.lineTo(14, -30); g.lineTo(12, 0); g.closePath(); ol(g, col, 3); g.beginPath(); g.ellipse(0, -31, 15, 5, 0, 0, 7); ol(g, shade(col, .2), 2.5); for (const x of [-6, 0, 6]) line(g, x, -26, x, -4, shade(col, -.3), 1.5); }
    else if (kind === 'egg') { blob(g, 0, -18, 13, 18, makeRngLike(), .06, 10); ol(g, col, 3); g.strokeStyle = '#c05aff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-6, -30); g.quadraticCurveTo(0, -20, -4, -6); g.stroke(); g.fillStyle = 'rgba(176,255,96,.6)'; ell(g, 3, -22, 4, 6); g.fill(); }
  });
}
function makeRngLike() { let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; return r; }
function makeBreakable(kindIdx) {
  return (scene, x, y, o = {}) => {
    const era = o.era ?? eraOf(scene); const [kind, col] = o.look || (kindIdx != null ? CRATE_LOOK[kindIdx] : CRATE_LOOK[era]);
    const e = new Breakable({ x, y, r: 14, hp: 10 + era * 4, maxHp: 10 + era * 4, loot: { gold: [2 + era * 2, 6 + era * 5] }, kind: 'crate', name: kind, chipColor: col });
    if (kind === 'egg') { e.bleed = 'goo'; e.deathFx = 'goo'; e.chipColor = '#b0ff60'; }
    if (kind === 'supply' || kind === 'trash') { e.bleed = 'sparks'; }
    e.spr = crateArt(kind, col); return e;
  };
}
reg('crate', makeBreakable(null));
reg('barrel', (scene, x, y, o) => makeBreakable(3)(scene, x, y, o));

// ---------- vehicles & machines ----------
const CARCOL = ['#e0364c', '#3a7ac0', '#ffc53d', '#2ec4b6', '#f0f0f0', '#4a4a5a', '#8ac040', '#ff8a3a'];
export function carSprite(col, kind = 'car') {
  return sprite(`car:${kind}:${col}`, 150, 100, 75, 70, (g) => {
    const L = kind === 'van' ? 64 : kind === 'taxi' ? 52 : 50, H = kind === 'van' ? 44 : 30;
    shadowEll(g, 2, 6, L + 6, 12);
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * (L - 18) - 8, -6, 16, 12, 4); ol(g, '#2a2430', 2.5); }
    g.beginPath(); g.roundRect(-L, -H - 4, L * 2, H, 10); ol(g, col, 3);
    g.fillStyle = shade(col, -.2); g.fillRect(-L + 4, -10, L * 2 - 8, 4);
    g.beginPath(); g.roundRect(-L * .55, -H - 22, L * 1.05, 22, [10, 10, 2, 2]); ol(g, col, 3);
    g.beginPath(); g.roundRect(-L * .5, -H - 19, L * .45, 15, 4); ol(g, '#a8d0f0', 2); g.beginPath(); g.roundRect(L * .0, -H - 19, L * .45, 15, 4); ol(g, '#a8d0f0', 2);
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(-L * .45, -H - 17, 4, 11);
    g.fillStyle = '#fff4a0'; g.beginPath(); g.arc(L - 5, -H + 6, 4, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke();
    g.fillStyle = '#ff4a4a'; g.fillRect(-L + 1, -H + 2, 4, 8);
    if (kind === 'taxi') { g.beginPath(); g.rect(-10, -H - 30, 20, 8); ol(g, '#ffc53d', 2); g.fillStyle = INK; g.font = '900 6px Nunito'; g.textAlign = 'center'; g.fillText('TAXI', 0, -H - 24); }
    if (kind === 'police') { g.beginPath(); g.rect(-12, -H - 28, 10, 6); ol(g, '#ff3a3a', 2); g.beginPath(); g.rect(2, -H - 28, 10, 6); ol(g, '#3a7aff', 2); }
  });
}
reg('car', (scene, x, y, o = {}) => {
  const col = o.color || CARCOL[Math.abs((x * 3 + y * 7) / 40 | 0) % CARCOL.length], kind = o.kind || 'car';
  blockTiles(scene.map, tileOf(x) - 1, tileOf(y), 3, 1);
  const e = new Prop({ x, y, r: 30, spr: carSprite(col, kind) }); if (o.flip) { const s = e.spr; e.draw = ctx => { ctx.scale(-1, 1); ctx.drawImage(s.c, -s.ax, -s.ay, s.w, s.h); }; }
  return e;
});
reg('rocket', (scene, x, y, o = {}) => {
  const h = o.h || 200, col = o.color || '#f0f0f0', acc = o.accent || '#e0364c';
  blockTiles(scene.map, tileOf(x) - 1, tileOf(y) - 1, 3, 2);
  const e = new Prop({ x, y: y + 20, r: 40, fadeBox: { w: 90, h: 260, y0: 10 }, spr: sprite(`rocket:${h}:${col}:${acc}`, 180, h + 80, 90, h + 40, (g) => {
    shadowEll(g, 0, 2, 64, 14);
    g.beginPath(); g.rect(-60, -14, 120, 14); ol(g, '#8a8e98', 3); for (let x0 = -50; x0 < 60; x0 += 20) { g.fillStyle = '#f0c020'; g.fillRect(x0, -12, 10, 10); }
    for (const s of [-1, 1]) { poly(g, [[s * 18, -50], [s * 44, -14], [s * 18, -20]]); ol(g, acc, 3); }
    g.beginPath(); g.moveTo(-22, -14); g.lineTo(-22, -h * .7); g.quadraticCurveTo(-20, -h + 10, 0, -h); g.quadraticCurveTo(20, -h + 10, 22, -h * .7); g.lineTo(22, -14); g.closePath(); ol(g, col, 3.5);
    g.fillStyle = shade(col, -.15); g.fillRect(8, -h * .7, 12, h * .7 - 16);
    g.beginPath(); g.moveTo(-21, -h * .72); g.quadraticCurveTo(-19, -h + 10, 0, -h); g.quadraticCurveTo(19, -h + 10, 21, -h * .72); g.closePath(); ol(g, acc, 3);
    g.beginPath(); g.arc(0, -h * .55, 9, 0, 7); ol(g, '#6ad0ff', 3); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(-3, -h * .55 - 3, 3, 0, 7); g.fill();
    for (const yy of [-h * .35, -h * .25]) { g.fillStyle = acc; g.fillRect(-21, yy, 42, 5); }
    g.fillStyle = INK; g.font = "900 12px 'Luckiest Guy', Nunito"; g.textAlign = 'center'; g.save(); g.translate(-2, -h * .4); g.rotate(-Math.PI / 2); g.fillText(o.label || 'HU-9', 0, 4); g.restore();
  }) });
  return e;
});
reg('gantry', (scene, x, y, o = {}) => {
  const h = o.h || 260; blockTiles(scene.map, tileOf(x), tileOf(y) - 1, 1, 2);
  return new Prop({ x, y: y + 20, r: 22, fadeBox: { w: 90, h: 260, y0: 10 }, spr: sprite('gantry:' + h, 120, h + 40, 40, h + 20, (g) => {
    shadowEll(g, 10, 2, 30, 8); const c = '#e0503a';
    for (const s of [-16, 16]) line(g, s, 0, s, -h, INK, 7); for (const s of [-16, 16]) line(g, s, 0, s, -h, c, 4);
    for (let yy = 0; yy > -h; yy -= 24) { line(g, -16, yy, 16, yy - 24, INK, 4); line(g, -16, yy, 16, yy - 24, c, 2); line(g, -16, yy, 16, yy, INK, 4); line(g, -16, yy, 16, yy, c, 2); }
    for (const yy of [-h * .4, -h * .7]) { g.beginPath(); g.rect(16, yy - 4, 46, 8); ol(g, '#8a8e98', 2.5); }
    g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(0, -h - 6, 5, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
  }) });
});
reg('radar', (scene, x, y) => {
  blockTiles(scene.map, tileOf(x), tileOf(y));
  const e = new Prop({ x, y, r: 18, spr: sprite('radarbase', 80, 60, 40, 48, (g) => { shadowEll(g, 0, 2, 22, 6); poly(g, [[-16, 0], [16, 0], [6, -40], [-6, -40]]); ol(g, '#9a9ea8', 3); }) });
  e.drawLive = function (ctx, sc) { const a = sc.time * .8; ctx.save(); ctx.translate(0, -44); const sx = Math.cos(a); ctx.scale(Math.abs(sx) * .9 + .1, 1); ctx.beginPath(); ctx.ellipse(0, -14, 30, 22, 0, 0, 7); ol(ctx, sx > 0 ? '#e8e8f0' : '#b8bcc8', 3); ctx.beginPath(); ctx.ellipse(0, -14, 18, 12, 0, 0, 7); ctx.lineWidth = 1.5; ctx.strokeStyle = '#8a8e98'; ctx.stroke(); line(ctx, 0, -14, 0, -38, INK, 2.5); ctx.restore(); };
  return e;
});
reg('traincar', (scene, x, y, o = {}) => {
  const kind = o.kind || 'box', col = o.color || ({ box: '#8a3a2a', coal: '#3a3440', tank: '#2a2a30', loco: '#2a2a30' })[kind];
  blockTiles(scene.map, tileOf(x) - 1, tileOf(y), 3, 1);
  const e = new Prop({ x, y: y + 12, r: 30, spr: sprite(`train:${kind}:${col}`, 160, 120, 80, 96, (g) => {
    shadowEll(g, 0, 2, 64, 10);
    for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 36, -6, 9, 0, 7); ol(g, '#3a3440', 2.5); g.beginPath(); g.arc(s * 36, -6, 3, 0, 7); ol(g, '#8a8e98', 1.5); }
    if (kind === 'loco') { g.beginPath(); g.roundRect(-56, -50, 80, 40, 14); ol(g, col, 3); g.beginPath(); g.rect(20, -70, 38, 60); ol(g, '#4a3a3a', 3); g.beginPath(); g.rect(26, -62, 26, 18); ol(g, '#ffd870', 2); g.beginPath(); g.rect(-46, -76, 14, 28); ol(g, col, 3); g.beginPath(); g.rect(-50, -82, 22, 8); ol(g, col, 2.5); g.fillStyle = '#e0364c'; g.fillRect(-56, -14, 116, 5); poly(g, [[-56, -12], [-70, 0], [-56, 0]]); ol(g, '#8a8e98', 2); for (let k = -40; k < 20; k += 14) line(g, k, -48, k, -12, shade(col, .2), 2); }
    else if (kind === 'tank') { g.beginPath(); g.roundRect(-56, -48, 112, 38, 18); ol(g, col, 3); g.fillStyle = '#e0e0e0'; g.font = '900 10px Nunito'; g.textAlign = 'center'; g.fillText('OIL', 0, -25); }
    else { g.beginPath(); g.rect(-56, -60, 112, 50); ol(g, col, 3); g.strokeStyle = shade(col, -.3); g.lineWidth = 2; for (let k = -46; k < 56; k += 10) { g.beginPath(); g.moveTo(k, -58); g.lineTo(k, -12); g.stroke(); } if (kind === 'coal') { g.fillStyle = '#1a1820'; blob(g, 0, -62, 54, 10, makeRngLike(), .3, 12); g.fill(); } else { g.beginPath(); g.rect(-14, -52, 28, 36); ol(g, shade(col, -.15), 2.5); } }
    g.beginPath(); g.rect(-58, -12, 116, 6); ol(g, '#3a3440', 2);
  }) });
  if (kind === 'loco') { e.update = function (dt, sc) { if (Math.random() < dt * 3 && onScreen(sc, this.x, this.y)) puff(sc, this.x - 39, this.y - 96, 'rgba(60,56,64,.55)', 14); }; }
  return e;
});
reg('boat', (scene, x, y, o = {}) => {
  const kind = o.kind || ['raft', 'rowboat', 'gondola', 'tug', 'speedboat', 'speedboat', 'hover'][eraOf(scene)];
  const e = new Prop({ x, y, r: 26, kind: 'boat', spr: sprite('boat:' + kind, 170, 110, 85, 70, (g) => {
    const L = kind === 'gondola' ? 70 : kind === 'tug' ? 60 : 46;
    g.fillStyle = 'rgba(255,255,255,.3)'; ell(g, 0, 6, L + 10, 12); g.fill();
    const col = { raft: '#8a6034', rowboat: '#9a6a3a', gondola: '#1e1a24', tug: '#a03a2a', speedboat: '#f0f0f0', hover: '#8a909a' }[kind];
    g.beginPath(); g.moveTo(-L, -14); g.quadraticCurveTo(-L * .7, 6, 0, 6); g.quadraticCurveTo(L * .7, 6, L, -14 - (kind === 'gondola' ? 16 : 0)); g.lineTo(L - 6, -18); g.lineTo(-L + 6, -18); g.closePath(); ol(g, col, 3);
    if (kind === 'gondola') { poly(g, [[L - 4, -28], [L + 8, -44], [L + 2, -26]]); ol(g, '#ffc53d', 2); poly(g, [[-L + 2, -18], [-L - 8, -30], [-L + 8, -20]]); ol(g, col, 2); }
    if (kind === 'tug') { g.beginPath(); g.rect(-14, -48, 32, 30); ol(g, '#f0ece0', 3); g.beginPath(); g.rect(-6, -40, 16, 10); ol(g, '#a8d0f0', 2); g.beginPath(); g.rect(-10, -70, 12, 22); ol(g, '#2a2a30', 2.5); g.fillStyle = '#e0364c'; g.fillRect(-10, -64, 12, 4); }
    if (kind === 'speedboat') { g.beginPath(); g.moveTo(-10, -18); g.lineTo(4, -32); g.lineTo(14, -18); g.closePath(); ol(g, '#a8d0f0', 2.5); g.fillStyle = '#e0364c'; g.fillRect(-L + 6, -14, L * 2 - 14, 4); }
    if (kind === 'raft' || kind === 'rowboat') { for (let k = -L + 10; k < L - 6; k += 10) line(g, k, -16, k, 0, shade(col, -.3), 2); }
    if (kind === 'hover') { g.beginPath(); g.roundRect(-20, -34, 40, 18, 8); ol(g, '#6af0ff', 2.5); }
  }) });
  e.draw = function (ctx, sc) { ctx.translate(0, Math.sin(sc.time * 2 + x) * 2); ctx.rotate(Math.sin(sc.time * 1.3 + y) * .03); ctx.drawImage(this.spr.c, -this.spr.ax, -this.spr.ay, this.spr.w, this.spr.h); };
  return e;
});
reg('crane', (scene, x, y) => {
  blockTiles(scene.map, tileOf(x), tileOf(y));
  return new Prop({ x, y, r: 20, fadeBox: { w: 90, h: 260, y0: 10 }, spr: sprite('crane', 200, 280, 50, 260, (g) => {
    shadowEll(g, 0, 2, 26, 8); const c = '#e0a020';
    for (const s of [-12, 12]) { line(g, s, 0, s, -200, INK, 7); line(g, s, 0, s, -200, c, 4); }
    for (let yy = 0; yy > -200; yy -= 20) { line(g, -12, yy, 12, yy - 20, INK, 4); line(g, -12, yy, 12, yy - 20, c, 2); }
    g.beginPath(); g.rect(-20, -214, 160, 14); ol(g, c, 3); g.beginPath(); g.rect(-30, -230, 24, 18); ol(g, '#4a4a52', 2.5);
    line(g, 120, -200, 120, -110, INK, 2); g.beginPath(); g.rect(106, -110, 28, 22); ol(g, '#3a6ac0', 2.5);
  }) });
});
reg('smokestack', (scene, x, y, o = {}) => {
  const h = o.h || 200; blockTiles(scene.map, tileOf(x), tileOf(y));
  const e = new Prop({ x, y, r: 20, fadeBox: { w: 90, h: 260, y0: 10 }, spr: sprite('stack:' + h, 80, h + 40, 40, h + 20, (g) => { shadowEll(g, 0, 2, 24, 7); g.beginPath(); g.moveTo(-18, 0); g.lineTo(-11, -h); g.lineTo(11, -h); g.lineTo(18, 0); g.closePath(); ol(g, '#8a4232', 3); g.fillStyle = '#c0a090'; for (let yy = -12; yy > -h; yy -= 8) g.fillRect(-16 + (-yy / h) * 6, yy, 32 - (-yy / h) * 12, 1.2); g.fillStyle = '#e0d0c0'; g.fillRect(-14, -h + 20, 28, 5); g.beginPath(); g.rect(-14, -h - 8, 28, 10); ol(g, '#3a3036', 2.5); }) });
  e.update = function (dt, sc) { this.t = (this.t || 0) - dt; if (this.t <= 0) { this.t = .3; if (onScreen(sc, this.x, this.y - h)) puff(sc, this.x, this.y - h - 12, 'rgba(46,40,48,.6)', 20, -60); } };
  return e;
});
reg('derrick', (scene, x, y) => {
  blockTiles(scene.map, tileOf(x), tileOf(y));
  const e = new Prop({ x, y, r: 20, spr: sprite('derrickbase', 90, 60, 45, 50, (g) => { shadowEll(g, 0, 2, 30, 8); g.beginPath(); g.rect(-30, -10, 60, 10); ol(g, '#4a4a52', 2.5); poly(g, [[-6, -10], [0, -46], [6, -10]]); ol(g, '#5a5e68', 2.5); }) });
  e.drawLive = function (ctx, sc) { const a = Math.sin(sc.time * 2 + x) * .3; ctx.save(); ctx.translate(0, -46); ctx.rotate(a); ctx.beginPath(); ctx.rect(-34, -5, 58, 10); ol(ctx, '#e0a020', 2.5); ctx.beginPath(); ctx.moveTo(-34, -10); ctx.quadraticCurveTo(-44, 0, -34, 10); ctx.lineTo(-30, 10); ctx.lineTo(-30, -10); ctx.closePath(); ol(ctx, '#3a3440', 2.5); ctx.restore(); line(ctx, -30 + 0, -46 + Math.sin(sc.time * 2 + x) * -10, -30, -10, INK, 2); };
  return e;
});
reg('container', (scene, x, y, o = {}) => { const col = o.color || ['#c03a2a', '#2a6ab0', '#2a8a4a', '#e0a020'][Math.abs(x / 40 + y / 40 | 0) % 4]; blockTiles(scene.map, tileOf(x) - 1, tileOf(y), 3, 1); return new Prop({ x, y, r: 28, spr: sprite('cont:' + col, 150, 90, 75, 70, (g) => { shadowEll(g, 0, 2, 60, 8); g.beginPath(); g.rect(-58, -46, 116, 46); ol(g, col, 3); poly(g, [[-58, -46], [-50, -58], [66, -58], [58, -46]]); ol(g, shade(col, .2), 2.5); g.strokeStyle = shade(col, -.3); g.lineWidth = 2; for (let k = -50; k < 58; k += 8) { g.beginPath(); g.moveTo(k, -44); g.lineTo(k, -2); g.stroke(); } }) }); });

reg('roofunit', (scene, x, y, o = {}) => {
  const kind = o.kind || ['ac', 'tank', 'vent', 'antenna'][Math.abs((x / 40 | 0) * 3 + (y / 40 | 0)) % 4];
  blockTiles(scene.map, tileOf(x), tileOf(y));
  const e = new Prop({ x, y, r: 16, spr: sprite('roof:' + kind, 80, 110, 40, 92, (g) => {
    shadowEll(g, 0, 2, 24, 6);
    if (kind === 'ac') { g.beginPath(); g.rect(-22, -30, 44, 30); ol(g, '#b0b4bc', 3); poly(g, [[-22, -30], [-16, -38], [28, -38], [22, -30]]); ol(g, '#c8ccd4', 2.5); g.beginPath(); g.arc(0, -15, 10, 0, 7); ol(g, '#6a6e78', 2); line(g, -8, -15, 8, -15, INK, 2); line(g, 0, -23, 0, -7, INK, 2); }
    else if (kind === 'tank') { for (const s of [-1, 1]) line(g, s * 14, 0, s * 12, -24, INK, 4); g.beginPath(); g.rect(-20, -70, 40, 46); ol(g, '#8a5a3a', 3); g.strokeStyle = '#5a3a24'; g.lineWidth = 2; for (const yy of [-58, -42]) { g.beginPath(); g.moveTo(-20, yy); g.lineTo(20, yy); g.stroke(); } poly(g, [[-22, -70], [22, -70], [0, -86]]); ol(g, '#6a4a2e', 2.5); }
    else if (kind === 'vent') { g.beginPath(); g.rect(-8, -34, 16, 34); ol(g, '#8a8e98', 2.5); g.beginPath(); g.moveTo(-8, -34); g.quadraticCurveTo(-8, -46, 8, -46); g.lineTo(8, -40); g.quadraticCurveTo(-2, -40, -2, -34); g.closePath(); ol(g, '#8a8e98', 2.5); }
    else { line(g, 0, 0, 0, -80, INK, 4); line(g, 0, 0, 0, -80, '#8a8e98', 2); for (const yy of [-70, -56, -42]) line(g, -12, yy, 12, yy, INK, 2.5); g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(0, -82, 3, 0, 7); g.fill(); }
  }) });
  return e;
});
