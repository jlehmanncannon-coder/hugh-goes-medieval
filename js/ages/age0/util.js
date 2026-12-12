// Age 0 (The Muck Ages) shared helpers: gating, tiny drawing kit, barks with no-repeat pools.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';

export const INK = '#1b1426', GOLD = '#ffc53d', PAPER = '#fff4dc', RED = '#e0364c', TEAL = '#2ec4b6', MUD = '#6b4a2b', MUD2 = '#4e341c';
export const TAU = Math.PI * 2;

// Everything in this folder only acts in age 0 or in the bogmire region.
export const isMuck = (scene = G.scene) => !!G.state && (scene?.regionId === 'bogmire' || (G.state.age === 0 && scene?.kind === 'world'));
export const inBog = (scene = G.scene) => !!G.state && scene?.regionId === 'bogmire';
export const ageIs0 = () => G.state?.age === 0;

// ---- drawing kit (sticker style: thick ink outline, flat fill) ----
export function fs(ctx, fill, lw = 3) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } }
export function ell(ctx, x, y, rx, ry, fill, lw = 3, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); fs(ctx, fill, lw); }
export function circ(ctx, x, y, r, fill, lw = 3) { ell(ctx, x, y, r, r, fill, lw); }
export function rrect(ctx, x, y, w, h, r, fill, lw = 3) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); fs(ctx, fill, lw); }
export function poly(ctx, pts, fill, lw = 3) { ctx.beginPath(); for (let i = 0; i < pts.length; i += 2) i ? ctx.lineTo(pts[i], pts[i + 1]) : ctx.moveTo(pts[i], pts[i + 1]); ctx.closePath(); fs(ctx, fill, lw); }
export function bar(ctx, x0, y0, x1, y1, col, w = 4) { ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
export function thin(ctx, x0, y0, x1, y1, col = INK, w = 2) { ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
export function txt(ctx, s, x, y, size = 16, fill = PAPER, align = 'center', font = "'Luckiest Guy', Nunito, sans-serif") {
  ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y);
}
export function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }

// ---- barks: per-pool shuffle, global 6 s cooldown ----
const pools = {}; let lastBark = -99;
export function pickNR(key, list) {
  let p = pools[key]; if (!p || !p.length) { p = pools[key] = [...list].sort(() => Math.random() - .5); }
  return p.pop();
}
export function hughBark(key, list, { force = false, cd = 6 } = {}) {
  const now = G.time || 0; if (!force && now - lastBark < cd) return;
  const sc = G.scene, p = sc?.player; if (!p || p.dying) return;
  const line = pickNR(key, list); lastBark = now;
  if (R.bark) { try { R.bark(line, { who: 'hugh' }); return; } catch (e) { /* fall through */ } }
  sc.floatText?.(p.x, p.y - 64, line, '#7ff6ff', 14, 1.6);
}
// a one-shot speech line above any entity (floating text)
export function sayAt(scene, e, text, color = PAPER, size = 14, life = 1.8) { scene?.floatText?.(e.x, e.y - (e.headH || 50) - 18, text, color, size, life); }

// ---- small math ----
export const rand = (a = 1, b) => b == null ? Math.random() * a : a + Math.random() * (b - a);
export const pickOne = a => a[Math.floor(Math.random() * a.length)];
export const d2 = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

// state helper: our persistent fields live under G.state.a0
export const A0 = () => { const s = G.state; if (!s) return {}; return s.a0 || (s.a0 = blankA0()); };
export function blankA0() { return { tips: {}, ethics: {}, snoozes: 0, junkSnaps: 0, disarms: 0, toll: null, bridge: null, mill: 0, relics: 0, nap: 0, bossDeaths: 0, pig: 0, scale: 0, ledger: 0, ledgerT: 0 }; }
R.stateInit.push(s => { s.a0 = blankA0(); });
R.migrations.push(s => { if (!s.a0) s.a0 = blankA0(); else { const b = blankA0(); for (const k in b) if (s.a0[k] === undefined) s.a0[k] = b[k]; } });
