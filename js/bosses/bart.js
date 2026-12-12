// Boss art helpers: chunky sticker style (thick ink outlines, flat fills, one shade).
// A.flash -> every fill turns white (hit flash). A.out -> outline colour (pulses telegraph colour).
import { TAU } from '../core/math.js';
export const INK = '#1b1426';
export const A = { flash: false, out: INK, lw: 3 };
export const F = c => A.flash ? '#ffffff' : c;

export function beginBoss(ctx, e, t) {
  A.flash = e.flash > 0;
  A.out = e.telegraph > 0 && Math.sin(t * 28) > -.2 ? e.telegraphColor : INK;
  A.lw = 3;
}
export function endBoss() { A.flash = false; A.out = INK; }

export function shape(ctx, fill, build, lw = A.lw) {
  ctx.beginPath(); build(ctx);
  if (fill) { ctx.fillStyle = F(fill); ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = A.out; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
export const ellipse = (ctx, x, y, rx, ry, fill, lw, rot = 0) => shape(ctx, fill, c => c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU), lw);
export const circle = (ctx, x, y, r, fill, lw) => shape(ctx, fill, c => c.arc(x, y, Math.max(.1, r), 0, TAU), lw);
export const rect = (ctx, x, y, w, h, fill, lw, rad = 0) => shape(ctx, fill, c => { if (rad && c.roundRect) c.roundRect(x, y, w, h, rad); else c.rect(x, y, w, h); }, lw);
export function poly(ctx, pts, fill, lw, close = true) {
  shape(ctx, fill, c => { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); if (close) c.closePath(); }, lw);
}
// smooth closed blob through points
export function blob(ctx, pts, fill, lw) {
  shape(ctx, fill, c => {
    const n = pts.length / 2; const P = i => [pts[(i % n) * 2], pts[(i % n) * 2 + 1]];
    let [x0, y0] = P(0), [x1, y1] = P(1); c.moveTo((x0 + x1) / 2, (y0 + y1) / 2);
    for (let i = 1; i <= n; i++) { const [ax, ay] = P(i), [bx, by] = P(i + 1); c.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }
    c.closePath();
  }, lw);
}
export function line(ctx, pts, color = A.out, lw = 3) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.strokeStyle = color === INK ? A.out : F(color); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
}
export function curve(ctx, x0, y0, cx, cy, x1, y1, color = INK, lw = 3) {
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.strokeStyle = color === INK ? A.out : F(color); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
}
// a thick limb/tube: stroked ink then fill colour
export function tube(ctx, pts, fill, w) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [c, lw] of [[A.out, w + A.lw * 2], [F(fill), w]]) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); }
}
// Big expressive eye. look: [-1..1, -1..1]. lid 0..1 (sleepy). angry tilts the brow. mood 'x' for dazed.
export function eye(ctx, x, y, r, o = {}) {
  const { lx = 0, ly = 0, lid = 0, angry = 0, white = '#fff8e8', iris = null, pupil = INK, mood, side = 1 } = o;
  ellipse(ctx, x, y, r, r * 1.1, white);
  if (mood === 'x') { line(ctx, [x - r * .5, y - r * .5, x + r * .5, y + r * .5], INK, 3); line(ctx, [x + r * .5, y - r * .5, x - r * .5, y + r * .5], INK, 3); }
  else if (mood === 'spiral') { ctx.beginPath(); for (let i = 0; i < 20; i++) { const a = i * .7, rr = i / 20 * r * .8; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.strokeStyle = A.out; ctx.lineWidth = 2; ctx.stroke(); }
  else {
    const px = x + lx * r * .4, py = y + ly * r * .4;
    if (iris) circle(ctx, px, py, r * .62, iris, 0);
    circle(ctx, px, py, r * (iris ? .34 : .5), pupil, 0);
    circle(ctx, px - r * .18, py - r * .2, r * .16, '#fff', 0);
  }
  if (lid > 0) { // eyelid from top
    ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r + 1, r * 1.1 + 1, 0, 0, TAU); ctx.clip();
    rect(ctx, x - r - 2, y - r * 1.2 - 2, r * 2 + 4, r * 2.3 * lid + 2, o.lidColor || '#7a8a5a', 0); ctx.restore();
    line(ctx, [x - r, y - r * 1.1 + r * 2.2 * lid, x + r, y - r * 1.1 + r * 2.2 * lid], INK, 2.5);
  }
  ctx.lineWidth = A.lw; ctx.strokeStyle = A.out; ctx.beginPath(); ctx.ellipse(x, y, r, r * 1.1, 0, 0, TAU); ctx.stroke();
  if (o.brow !== false) { const by = y - r * 1.25, t = angry * r * .5 * side; line(ctx, [x - r * 1.05, by - t, x + r * 1.05, by + t], o.browColor || INK, o.browW || 5); }
}
export function stars(ctx, x, y, t, rad = 20) {
  for (let i = 0; i < 3; i++) {
    const a = t * 4 + i * TAU / 3, sx = x + Math.cos(a) * rad, sy = y + Math.sin(a) * rad * .35;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * 3); ctx.fillStyle = '#ffc53d'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    ctx.beginPath(); for (let j = 0; j < 10; j++) { const b = j / 10 * TAU - Math.PI / 2, r = j % 2 ? 3 : 8; ctx.lineTo(Math.cos(b) * r, Math.sin(b) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}
// zig-zag cracks inside a box, more as damage rises (frac = hp fraction)
export function cracks(ctx, frac, seed, x, y, w, h, color = INK) {
  const n = frac < .33 ? 5 : frac < .66 ? 3 : 0; if (!n) return;
  let s = seed; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  ctx.strokeStyle = A.flash ? '#fff' : color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let cx = x + rnd() * w, cy = y + rnd() * h; ctx.beginPath(); ctx.moveTo(cx, cy);
    for (let j = 0; j < 4; j++) { cx += (rnd() - .5) * 18; cy += (rnd() - .2) * 14; ctx.lineTo(cx, cy); } ctx.stroke();
  }
}
export function flame(ctx, x, y, h, w, t, k = 0) {
  const f = 1 + .15 * Math.sin(t * 20 + k);
  shape(ctx, '#ff6a2a', c => { c.moveTo(x - w, y); c.quadraticCurveTo(x - w, y - h * .6 * f, x, y - h * f); c.quadraticCurveTo(x + w, y - h * .6 * f, x + w, y); c.closePath(); }, 2);
  shape(ctx, '#ffd23a', c => { c.moveTo(x - w * .5, y); c.quadraticCurveTo(x - w * .5, y - h * .35 * f, x, y - h * .6 * f); c.quadraticCurveTo(x + w * .5, y - h * .35 * f, x + w * .5, y); c.closePath(); }, 0);
}
export function wrapText(ctx, text, maxW) {
  const words = String(text).split(' '), out = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
// speech bubble (world space), tail points down to (x,y)
export function bubble(ctx, x, y, text, alpha = 1, style = 'speech') {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = '800 15px Nunito, sans-serif'; const lines = wrapText(ctx, text, 230);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 24, h = lines.length * 18 + 14;
  const bx = x - w / 2, by = y - h - 16;
  const memo = style === 'memo';
  ctx.fillStyle = memo ? '#e8f4ff' : '#fff4dc'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(bx, by, w, h, memo ? 3 : 12); else ctx.rect(bx, by, w, h);
  ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 9, by + h - 1.5); ctx.lineTo(x, y - 2); ctx.lineTo(x + 9, by + h - 1.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = memo ? '#e8f4ff' : '#fff4dc'; ctx.fillRect(x - 7.5, by + h - 3, 15, 4);
  if (memo) { ctx.fillStyle = '#9a3ab8'; ctx.fillRect(bx + 2, by + 2, w - 4, 5); }
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, x, by + 9 + i * 18 + (memo ? 2 : 0)));
  ctx.restore();
}
