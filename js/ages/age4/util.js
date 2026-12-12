// Age 4 (The Modern Era, Beta) shared helpers: gating, save fields, tiny draw helpers, barks.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { rand } from '../../core/math.js';

export const AGE = 4, REGION = 'metroburg';
export const INK = '#1b1426', PAPER = '#fff4dc', GOLD = '#ffc53d', RED = '#e0364c', TEAL = '#2ec4b6', PURPLE = '#2a2140';
// true while the Modern age is running (every age-4 system checks this first)
export const A4 = () => G.state?.age === AGE;
export const inCity = scene => A4() && scene?.regionId === REGION;
export const pick = a => a[Math.floor(rand() * a.length)];
export const deg = d => d * Math.PI / 180;

// ---- save fields ----
const init = s => {
  s.a4 = Object.assign({ ratings: 0, adT: 0, tapes: {}, ads: {}, nanaUsed: false, droneCd: 0, act: 1, kills: 0, checks: 0, execs: 0, exposed: 0 }, s.a4 || {});
};
R.stateInit.push(init); R.migrations.push(init);
export const S4 = () => { const s = G.state; if (!s) return {}; if (!s.a4) init(s); return s.a4; };

// Hugh says something (subtitle), throttled
let barkT = 0;
export function hughBark(text, cd = 4, who = 'hugh') {
  if (G.time - barkT < cd) return; barkT = G.time;
  const m = /^([A-Z][a-zA-Z]+): "(.*)"$/.exec(text); if (m && R.npcs[m[1].toLowerCase()]) { who = m[1].toLowerCase(); text = m[2]; }
  try { if (R.bark) R.bark(text, { who }); else G.toast(text); } catch (e) { }
}
export function toast(t, ms) { try { G.toast(t, ms); } catch (e) { } }

// ---- drawing helpers (ink outline, flat fill) ----
export function ol(ctx, w = 3) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
export function fs(ctx, fill, w = 3) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (w) { ol(ctx, w); ctx.stroke(); } }
export function rrect(ctx, x, y, w, h, r, fill, lw = 3) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); fs(ctx, fill, lw); }
export function circ(ctx, x, y, r, fill, lw = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fs(ctx, fill, lw); }
export function ell(ctx, x, y, rx, ry, fill, lw = 3) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); fs(ctx, fill, lw); }
export function poly(ctx, pts, fill, lw = 3) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); fs(ctx, fill, lw); }
export function line(ctx, x0, y0, x1, y1, w = 3, col = INK) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }
export function text(ctx, s, x, y, size = 14, col = PAPER, font = 'Nunito', weight = 900) {
  ctx.font = `${weight} ${size}px ${font === 'display' ? "'Luckiest Guy', Nunito" : 'Nunito'}, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
}
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.min(255, Math.round(r * f)); g = Math.min(255, Math.round(g * f)); b = Math.min(255, Math.round(b * f));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
// distance from point to segment, and the param t along it
export function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / L));
  const qx = x0 + dx * t, qy = y0 + dy * t; return { d: Math.hypot(px - qx, py - qy), t };
}
// Wrap a prototype method once (id-keyed), calling through to the original.
export function wrap(proto, name, key, make) {
  const tag = '__a4_' + key; if (Object.prototype.hasOwnProperty.call(proto, tag)) return; const orig = proto[name]; if (typeof orig !== 'function') return;
  proto[name] = make(orig); proto[tag] = true;
}
