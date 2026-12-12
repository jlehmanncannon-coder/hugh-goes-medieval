// Code-drawn icons for tech nodes, buildings, shop rows. drawIcon(ctx, key, x, y, size) — icon spans ~size px.
import { INK, GOLD, RED, TEAL, PAPER, circ, box, poly, ell, ol, fillStroke, rr } from './util.js';

const STEEL = '#c9d3dc', WOOD = '#a0703a', DARK = '#5a4a6a', GREEN = '#5bc06a', PURP = '#b05aff';
const line = (ctx, pts, w = 3, c = INK) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); };
const blade = (ctx, len, w, col) => { poly(ctx, [-2, 0, -w, -4, -w, -len, 0, -len - 6, w, -len, w, -4], col, 2.5); };
const I = {
  club(c) { c.rotate(.6); box(c, -3, -2, 6, 16, WOOD, 3, 2.5); ell(c, 0, -8, 7, 11, '#b9844a', 2.5); circ(c, -3, -11, 1.6, '#7a5028', 0); },
  sword(c) { c.rotate(.75); blade(c, 18, 3.5, STEEL); box(c, -9, -2, 18, 4, GOLD, 2, 2.5); box(c, -2.5, 2, 5, 9, WOOD, 2, 2.5); circ(c, 0, 13, 3, GOLD, 2); },
  rapier(c) { c.rotate(.75); poly(c, [-1.2, -2, 0, -24, 1.2, -2], STEEL, 2); c.beginPath(); c.arc(0, 0, 7, Math.PI * .1, Math.PI * .9, true); fillStroke(c, GOLD, 2.5); box(c, -2, 1, 4, 9, DARK, 2, 2); },
  eblade(c) { c.rotate(.75); c.shadowColor = TEAL; c.shadowBlur = 10; rr(c, -3.5, -24, 7, 22, 4); fillStroke(c, '#9ff', 2); c.shadowBlur = 0; box(c, -4, -2, 8, 12, '#556', 2, 2.5); },
  hammer(c) { c.rotate(.6); box(c, -2.5, -6, 5, 22, WOOD, 2, 2.5); box(c, -11, -16, 22, 11, STEEL, 3, 2.5); },
  sling(c) { c.beginPath(); c.moveTo(-12, 12); c.quadraticCurveTo(-14, -6, 0, -8); c.quadraticCurveTo(14, -6, 12, 12); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = '#b9844a'; c.stroke(); ell(c, 0, -8, 8, 5, '#8a5a3a', 2.5); circ(c, 0, -11, 5, '#9a9aa4', 2.5); circ(c, -12, 12, 3, '#7a5028', 2); circ(c, 12, 12, 3, '#7a5028', 2); },
  crossbow(c) { c.beginPath(); c.arc(0, 4, 14, Math.PI * 1.15, Math.PI * 1.85); c.lineWidth = 5; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = WOOD; c.stroke(); box(c, -2.5, -14, 5, 26, WOOD, 2, 2.5); line(c, [-12, -3, 0, 2, 12, -3], 1.5); poly(c, [0, -20, -3, -14, 3, -14], STEEL, 2); },
  gun(c) { box(c, -12, -6, 22, 7, STEEL, 2, 2.5); box(c, -6, 0, 7, 12, WOOD, 3, 2.5); circ(c, -3, -2, 4, '#888', 2); },
  blunder(c) { c.rotate(-.3); poly(c, [-12, -3, 6, -4, 14, -9, 14, 5, 6, 2, -12, 3], '#c89a3a', 2.5); box(c, -14, 0, 8, 10, WOOD, 3, 2.5); },
  rifle(c) { c.rotate(-.35); box(c, -16, -3, 32, 5, '#556', 2, 2.5); box(c, -16, 0, 12, 7, WOOD, 2, 2.5); box(c, -2, -8, 9, 4, '#223', 2, 2); },
  smg(c) { box(c, -12, -7, 22, 9, '#445', 3, 2.5); box(c, -3, 2, 6, 12, '#334', 2, 2.5); box(c, 8, -4, 8, 3, '#445', 1, 2); },
  laser(c) { box(c, -10, -6, 18, 9, '#e8eef4', 4, 2.5); box(c, -6, 2, 6, 10, '#9ab', 2, 2.5); c.shadowColor = RED; c.shadowBlur = 8; line(c, [9, -2, 18, -2], 3, RED); c.shadowBlur = 0; },
  plasma(c) { box(c, -14, -8, 24, 13, '#6a5a8a', 6, 2.5); c.shadowColor = PURP; c.shadowBlur = 12; circ(c, 12, -2, 6, '#e0b0ff', 2.5); c.shadowBlur = 0; box(c, -6, 4, 6, 9, '#4a3a6a', 2, 2.5); },
  bomb(c) { circ(c, 0, 3, 11, '#3a3448'); box(c, -4, -11, 8, 5, '#666', 1, 2); line(c, [0, -11, 4, -16, 8, -14], 2.5, '#a77'); c.fillStyle = GOLD; c.beginPath(); c.arc(9, -15, 3, 0, 7); c.fill(); circ(c, -4, -1, 2.5, 'rgba(255,255,255,.5)', 0); },
  heart(c) { c.beginPath(); c.moveTo(0, 12); c.bezierCurveTo(-18, 0, -12, -16, 0, -6); c.bezierCurveTo(12, -16, 18, 0, 0, 12); fillStroke(c, RED); circ(c, -6, -5, 2.5, 'rgba(255,255,255,.6)', 0); },
  flask(c) { poly(c, [-4, -14, 4, -14, 4, -5, 11, 9, 8, 13, -8, 13, -11, 9, -4, -5], '#e8f4f8', 2.5); poly(c, [-7.5, 3, 7.5, 3, 10, 9, 8, 11, -8, 11, -10, 9], GREEN, 0); box(c, -5, -17, 10, 4, WOOD, 1, 2); },
  boot(c) { poly(c, [-6, -14, 4, -14, 4, 4, 14, 6, 14, 12, -6, 12], '#8a5a3a', 2.5); line(c, [-6, 6, 14, 8], 2); },
  hand(c) { rr(c, -9, -6, 18, 18, 7); fillStroke(c, '#f2c59a'); for (let i = 0; i < 3; i++) box(c, -8 + i * 5.5, -16, 5, 12, '#f2c59a', 2.5, 2); circ(c, 8, 4, 5, GOLD, 2); },
  pick(c) { c.rotate(.7); line(c, [0, 14, 0, -10, 5, -14], 3.5, STEEL); circ(c, 0, 13, 4, GOLD, 2); },
  coin(c) { circ(c, 3, 4, 10, '#e6a92a'); circ(c, -3, -2, 10, GOLD); c.fillStyle = '#b07a10'; c.font = '900 13px Nunito'; c.textAlign = 'center'; c.fillText('g', -3, 2.5); },
  house(c) { box(c, -11, -4, 22, 16, '#c98a5a', 2, 2.5); poly(c, [-14, -3, 0, -15, 14, -3], RED, 2.5); box(c, -3, 4, 6, 8, '#6a4028', 1, 2); },
  scroll(c) { box(c, -10, -12, 20, 24, PAPER, 2, 2.5); for (let i = 0; i < 4; i++) line(c, [-6, -6 + i * 5, 6, -6 + i * 5], 1.5, '#9a8a7a'); ell(c, 0, -12, 12, 3, '#e8d8b8', 2); ell(c, 0, 12, 12, 3, '#e8d8b8', 2); },
  scroll2(c) { box(c, -10, -13, 20, 24, PAPER, 2, 2.5); for (let i = 0; i < 3; i++) line(c, [-6, -7 + i * 5, 6, -7 + i * 5], 1.5, '#9a8a7a'); circ(c, 5, 8, 5, RED, 2); },
  gear(c) { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 9 : 13; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fillStroke(c, '#9aa4b0'); circ(c, 0, 0, 4, DARK, 2); },
  castle(c) { box(c, -13, -6, 26, 18, '#9a9aa8', 1, 2.5); for (const x of [-13, -4, 5]) box(c, x, -12, 8, 7, '#9a9aa8', 1, 2.5); c.beginPath(); c.arc(0, 12, 5, Math.PI, 0); fillStroke(c, '#4a3a2a', 2); line(c, [0, -12, 0, -20], 2); poly(c, [0, -20, 8, -17, 0, -14], RED, 1.5); },
  crate(c) { box(c, -12, -10, 24, 22, '#b9844a', 2, 2.5); line(c, [-12, -10, 12, 12], 2); line(c, [12, -10, -12, 12], 2); },
  anvil(c) { poly(c, [-14, -8, 12, -8, 8, -2, 4, -2, 4, 6, 10, 12, -10, 12, -4, 6, -4, -2, -10, -2], '#6a6a78', 2.5); c.fillStyle = '#ff9a3a'; c.beginPath(); c.arc(10, -12, 2, 0, 7); c.arc(5, -14, 1.5, 0, 7); c.fill(); },
  quill(c) { c.rotate(.6); c.beginPath(); c.moveTo(0, 14); c.quadraticCurveTo(-11, -4, 0, -18); c.quadraticCurveTo(10, -4, 0, 14); fillStroke(c, '#f4f0ff'); line(c, [0, 14, 0, -14], 1.5); },
  vault(c) { box(c, -13, -13, 26, 26, '#7a7a8a', 4); circ(c, 0, 0, 8, '#a4a4b4'); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; line(c, [0, 0, Math.cos(a) * 7, Math.sin(a) * 7], 2); } },
  steam(c) { box(c, -8, -2, 16, 14, '#8a6a4a', 2, 2.5); box(c, -3, -10, 6, 9, '#6a5a4a', 1, 2); circ(c, -2, -14, 4, '#eee', 2); circ(c, 4, -17, 5, '#eee', 2); },
  factory(c) { poly(c, [-14, 12, -14, -2, -6, -8, -6, -2, 2, -8, 2, -2, 14, -2, 14, 12], '#8a6a5a', 2.5); box(c, 7, -16, 5, 14, '#6a5a5a', 1, 2); circ(c, 11, -19, 3.5, '#bbb', 1.5); },
  bolt(c) { poly(c, [3, -16, -9, 2, -1, 2, -4, 16, 9, -3, 1, -3], GOLD); },
  chip(c) { box(c, -10, -10, 20, 20, '#3a8a5a', 3); box(c, -5, -5, 10, 10, '#222', 1, 2); for (let i = -1; i <= 1; i++) { line(c, [i * 5, -10, i * 5, -15], 2); line(c, [i * 5, 10, i * 5, 15], 2); line(c, [-10, i * 5, -15, i * 5], 2); line(c, [10, i * 5, 15, i * 5], 2); } },
  car(c) { box(c, -15, -3, 30, 11, RED, 4); poly(c, [-8, -3, -4, -11, 6, -11, 10, -3], '#9ad0f0', 2.5); circ(c, -8, 9, 4.5, '#333', 2); circ(c, 8, 9, 4.5, '#333', 2); },
  mask(c) { c.beginPath(); c.moveTo(-14, -6); c.quadraticCurveTo(0, -12, 14, -6); c.quadraticCurveTo(12, 8, 4, 6); c.quadraticCurveTo(0, 2, -4, 6); c.quadraticCurveTo(-12, 8, -14, -6); fillStroke(c, '#2a2a3a'); c.fillStyle = PAPER; c.beginPath(); c.ellipse(-6, -2, 3.5, 2.5, 0, 0, 7); c.ellipse(6, -2, 3.5, 2.5, 0, 0, 7); c.fill(); },
  rocket(c) { c.rotate(.6); c.beginPath(); c.moveTo(0, -18); c.quadraticCurveTo(9, -6, 6, 10); c.lineTo(-6, 10); c.quadraticCurveTo(-9, -6, 0, -18); fillStroke(c, '#eef'); circ(c, 0, -4, 3.5, TEAL, 2); poly(c, [-6, 4, -12, 14, -5, 10], RED, 2); poly(c, [6, 4, 12, 14, 5, 10], RED, 2); poly(c, [-3, 11, 0, 19, 3, 11], '#ffa03a', 1.5); },
  magnet(c) { c.beginPath(); c.arc(0, 0, 11, Math.PI, 0); c.lineWidth = 11; c.strokeStyle = INK; c.stroke(); c.lineWidth = 6; c.strokeStyle = RED; c.stroke(); box(c, -14, -1, 7, 8, STEEL, 1, 2); box(c, 7, -1, 7, 8, STEEL, 1, 2); },
  dish(c) { c.beginPath(); c.ellipse(0, -3, 13, 8, -.5, 0, Math.PI); fillStroke(c, '#e8eef4'); line(c, [0, 2, 0, 14], 3); line(c, [-6, 14, 6, 14], 3); line(c, [0, -3, 6, -12], 2); circ(c, 6, -12, 2.5, RED, 1.5); },
  cross(c) { box(c, -12, -12, 24, 24, '#fff', 5); c.fillStyle = RED; c.fillRect(-3.5, -8, 7, 16); c.fillRect(-8, -3.5, 16, 7); },
  planet(c) { circ(c, 0, 0, 10, '#6a7aff'); c.beginPath(); c.ellipse(0, 0, 17, 5, -.4, 0, Math.PI * 2); c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke(); circ(c, -3, -3, 3, 'rgba(255,255,255,.5)', 0); },
  shield(c) { c.beginPath(); c.moveTo(0, -14); c.lineTo(12, -9); c.quadraticCurveTo(12, 8, 0, 15); c.quadraticCurveTo(-12, 8, -12, -9); c.closePath(); fillStroke(c, TEAL); line(c, [0, -10, 0, 10], 2, 'rgba(255,255,255,.6)'); },
  star(c) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6.5 : 15; p.push(Math.cos(a) * r, Math.sin(a) * r); } poly(c, p, GOLD); },
  goose(c) { ell(c, 2, 4, 11, 8, '#fff'); c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-10, -14, -4, -16); fillStroke(c, null, 6); c.lineWidth = 3; c.strokeStyle = '#fff'; c.stroke(); circ(c, -4, -15, 4, '#fff', 2); poly(c, [-8, -15, -14, -13, -8, -12], '#ff9a3a', 1.5); },
  eye(c) { c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(0, -12, 14, 0); c.quadraticCurveTo(0, 12, -14, 0); fillStroke(c, '#fff'); circ(c, 0, 0, 5, '#3a6aff', 2); },
  ammo(c) { for (let i = -1; i <= 1; i++) { box(c, i * 7 - 3, -8, 6, 18, '#c89a3a', 3, 2); poly(c, [i * 7 - 3, -8, i * 7, -14, i * 7 + 3, -8], '#b07a40', 2); } },
};
export const ICON_KEYS = Object.keys(I);
export function drawIcon(ctx, key, x, y, size = 32) {
  const f = I[key] || I.star; ctx.save(); ctx.translate(x, y); const s = size / 36; ctx.scale(s, s); ol(ctx, 2.5); try { f(ctx); } catch (e) {} ctx.restore();
}
// Icon as a data-URL'd canvas for DOM lists
const urlCache = new Map();
export function iconURL(key, size = 40) {
  const k = key + size; if (urlCache.has(k)) return urlCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = size * 2; const g = c.getContext('2d'); g.scale(2, 2); drawIcon(g, key, size / 2, size / 2, size * .9);
  const u = c.toDataURL(); urlCache.set(k, u); return u;
}
