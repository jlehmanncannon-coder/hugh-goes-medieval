// Age 5 (The Space Race) shared helpers: gating, gravity lookup, tiny drawing kit, barks.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { TAU, rand } from '../../core/math.js';

export const AGE = 5;
export const INK = '#1b1426', PAPER = '#fff4dc', GOLD = '#ffc53d', RED = '#e0364c', TEAL = '#2ec4b6', CYAN = '#7ff6ff', NAVY = '#25306a', PURPLE = '#2a2140';
// regions owned by this age (the canon region plus instanced interiors)
export const A5_REGIONS = new Set(['launchpad', 'a5_arc', 'a5_annex', 'a5_gala']);
export const isA5 = () => G.state?.age === AGE;
export const inA5 = scene => !!scene && scene.kind === 'world' && (A5_REGIONS.has(scene.regionId) || (isA5() && scene.regionId === 'lair'));
// physics only runs in this age's own regions (never in other ages' regions)
export const physOn = scene => !!scene && scene.kind === 'world' && A5_REGIONS.has(scene.regionId) && isA5();

// ---- persistent age-5 state ----
export function A5() {
  const s = G.state; if (!s) return {};
  if (!s.a5) s.a5 = { tr: 40, parts: {}, trLog: [], raids: 0, raidT: 0, sabT: 0, lastPlay: 0, chase: false, launched: false, stats: { splats: 0, deflects: 0, spaced: 0, docks: 0, slings: 0 }, flags: {}, cd: {} };
  return s.a5;
}
R.stateInit.push(s => { s.a5 = null; });
R.migrations.push(s => { if (s.a5 === undefined) s.a5 = null; });

// ---- gravity ----
// scene.a5g = { base: 1, zones: [{x,y,w,h,g,id}], dir: null|{x,y,acc} }
export function gAt(scene, x, y) {
  const g = scene?.a5g; if (!g) return 1;
  for (let i = g.zones.length - 1; i >= 0; i--) { const z = g.zones[i]; if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) return z.g; }
  return g.base;
}
export function ensureGrav(scene) { if (!scene.a5g) scene.a5g = { base: 1, zones: [], dir: null, vacuum: false }; return scene.a5g; }
export function vacuumAt(scene, x, y) {
  const g = scene?.a5g; if (!g) return false;
  for (let i = g.zones.length - 1; i >= 0; i--) { const z = g.zones[i]; if (x >= z.x && y >= z.y && x < z.x + z.w && y < z.y + z.h) return !!z.vacuum; }
  return !!g.vacuum;
}

// ---- misc ----
export const RNG = (() => { const r = () => Math.random(); r.range = (lo, hi) => lo + Math.random() * (hi - lo); r.int = (lo, hi) => Math.floor(lo + Math.random() * (hi - lo + 1)); r.pick = a => a[Math.floor(Math.random() * a.length)]; r.chance = q => Math.random() < q; return r; })();
export const pick = a => a[Math.floor(rand() * a.length)];
const barkT = {};
export function hughBark(text, cat = 'misc', cd = 8) {
  if (!text) return;
  const now = G.time; if (barkT[cat] && now - barkT[cat] < cd) return; barkT[cat] = now;
  if (R.bark) { try { R.bark(text, { who: 'hugh' }); return; } catch (e) {} }
  const sc = G.scene, p = sc?.player; if (p) sc.floatText(p.x, p.y - 70, text, '#9fffe8', 14, 2);
}
export function garyBark(text, cd = 10) {
  const now = G.time; if (barkT.gary && now - barkT.gary < cd) return; barkT.gary = now;
  if (R.bark) { try { R.bark(text, { who: 'gary' }); return; } catch (e) {} }
  G.toast('GROUND CONTROL: ' + text, 2600);
}
export function float(scene, x, y, text, color = GOLD, size = 16, life = 1) { scene?.floatText(x, y, text, color, size, life); }

// drawing kit (thick ink outlines, flat fills)
export function circ(ctx, x, y, r, fill, lw = 3) { ctx.beginPath(); ctx.arc(x, y, Math.max(.1, r), 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } }
export function ell(ctx, x, y, rx, ry, fill, lw = 3) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } }
export function rect(ctx, x, y, w, h, fill, lw = 3, r = 3) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } }
export function poly(ctx, pts, fill, lw = 3) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? ctx.lineTo(pts[i], pts[i + 1]) : ctx.moveTo(pts[i], pts[i + 1]); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } }
export function line(ctx, x0, y0, x1, y1, color = INK, w = 3) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke(); }
export function text(ctx, s, x, y, size = 16, color = PAPER, align = 'center', font = 'lucky') {
  ctx.font = font === 'lucky' ? `${size}px 'Luckiest Guy', Nunito, sans-serif` : `900 ${size}px Nunito, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
export function bar(ctx, x, y, w, h, f, fill, back = 'rgba(27,20,38,.75)') {
  rect(ctx, x, y, w, h, back, 2.5, h / 2); if (f > 0) { rect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, f)), h - 4, fill, 0, (h - 4) / 2); }
}
export const fmt = n => Math.round(n).toLocaleString('en-US');
