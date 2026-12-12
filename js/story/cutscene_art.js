// Big illustrated pieces for cutscene panels (all code-drawn, chunky sticker style).
import { INK, TEAL, GOLD, RED, shade, circ, ell, rrect, poly, line, stick, fs, ink, drawHughHead, drawPerson, drawVisorFace, HUGH_OUTFIT } from './draw.js';
import { makeRng } from '../core/math.js';

export function sky(ctx, w, h, top, bottom) { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); }
export function stars(ctx, w, h, t, seed = 1, n = 160) {
  const r = makeRng(seed);
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = r() * 2 + .5, tw = .5 + .5 * Math.sin(t * 2 + i); ctx.globalAlpha = .35 + tw * .65; ctx.fillStyle = r() < .1 ? '#ffd0a0' : '#fff'; ctx.fillRect(x, y, s, s); }
  ctx.globalAlpha = 1;
}
export function planet(ctx, x, y, r, col, { rings, lights, bite, t = 0, glow } = {}) {
  if (glow) { const g = ctx.createRadialGradient(x, y, r * .8, x, y, r * 1.5); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 1.5, 0, 7); ctx.fill(); }
  if (rings) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * .38, -.25, Math.PI, Math.PI * 2); ink(ctx, 6); ctx.stroke(); ctx.strokeStyle = rings; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  if (bite) for (const [bx, by, br] of bite) { ctx.moveTo(x + bx * r + br * r, y + by * r); ctx.arc(x + bx * r, y + by * r, br * r, 0, 7, true); }
  ctx.fillStyle = col; ctx.fill('evenodd'); ctx.clip('evenodd');
  ell(ctx, x + r * .35, y + r * .35, r * .95, r * .95, shade(col, .7), 0);
  const rr = makeRng(Math.round(r * 7)); for (let i = 0; i < 5; i++) ell(ctx, x + (rr() - .5) * r * 1.4, y + (rr() - .5) * r * 1.4, r * (.15 + rr() * .2), r * (.08 + rr() * .1), shade(col, 1.25), 0, rr());
  if (lights) for (let i = 0; i < 30; i++) { const a = rr() * 7, d = rr() * r * .9; if (Math.cos(a) * d > 0) { ctx.fillStyle = (Math.sin(t * 3 + i) > -.5) ? '#ffe9a0' : '#a08040'; ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.5, 2.5); } }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); if (bite) for (const [bx, by, br] of bite) { ctx.moveTo(x + bx * r + br * r, y + by * r); ctx.arc(x + bx * r, y + by * r, br * r, 0, 7, true); } ink(ctx, 4); ctx.stroke();
  if (rings) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * .38, -.25, 0, Math.PI); ink(ctx, 6); ctx.stroke(); ctx.strokeStyle = rings; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
}
export function swarmBug(ctx, x, y, s, t, seed = 0, col = '#8a3ab8') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.rotate(Math.sin(t * 3 + seed) * .2);
  const f = Math.sin(t * 40 + seed) * .5;
  ell(ctx, -6, -9, 9, 4 + f * 3, 'rgba(220,200,255,.6)', 1.5, -.5); ell(ctx, 6, -9, 9, 4 - f * 3, 'rgba(220,200,255,.6)', 1.5, .5);
  ell(ctx, 0, 0, 8, 11, col, 2.5); circ(ctx, 0, -11, 6, shade(col, .8), 2.5);
  circ(ctx, -2.5, -12, 1.8, '#7aff9a', 0); circ(ctx, 2.5, -12, 1.8, '#7aff9a', 0);
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) line(ctx, sx * 6, -2 + i * 5, sx * 12, 2 + i * 5 + Math.sin(t * 20 + i + seed) * 2, 2);
  ctx.restore();
}
export function overmind(ctx, x, y, s, t, { eye = 1, mood } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + Math.sin(t * .7) * .2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 70, Math.sin(a) * 60); ctx.bezierCurveTo(Math.cos(a + .5) * 150, Math.sin(a + .5) * 140, Math.cos(a - .3) * 190, Math.sin(a - .3) * 180, Math.cos(a + .2) * (230 + Math.sin(t * 2 + i) * 15), Math.sin(a + .2) * (220 + Math.cos(t * 2 + i) * 15)); ink(ctx, 22); ctx.stroke(); ctx.strokeStyle = i % 2 ? '#6a2a9a' : '#7a3aa8'; ctx.lineWidth = 15; ctx.stroke(); }
  ell(ctx, 0, 0, 120, 100, '#9a3ab8', 6);
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-70 + i * 23, -45 + Math.abs(i - 3) * 8, 22, Math.PI * 1.1, Math.PI * 1.9); ctx.strokeStyle = '#c070e0'; ctx.lineWidth = 5; ctx.stroke(); }
  const open = eye; ell(ctx, 0, 15, 70, 46 * open, '#ffe46a', 6);
  if (open > .1) { const lx = Math.sin(t * .8) * 18; circ(ctx, lx, 15, 28 * Math.min(1, open * 1.2), '#e0364c', 0); ell(ctx, lx, 15, 8, 24 * open, INK, 0); circ(ctx, lx - 10, 5, 6, '#fff', 0); }
  if (mood === 'angry') { line(ctx, -80, -30, -10, -5, 10); line(ctx, 80, -30, 10, -5, 10); }
  ctx.restore();
}
export function hughFull(ctx, x, y, s, { mood = 'happy', t = 0, outfit = 0, pose = 'stand', talking = false, prop } = {}) {
  const o = HUGH_OUTFIT[outfit] || {};
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (pose === 'flung') ctx.rotate(t * 2.5);
  if (pose === 'facedown') { ctx.rotate(Math.PI * .96); }
  const bob = pose === 'stand' || pose === 'wave' || pose === 'point' ? Math.sin(t * 3) * 1.5 : 0;
  const limb = (x0, y0, x1, y1, w = 9, c = '#e8eef2') => { stick(ctx, x0, y0, x1, y1, w, c); circ(ctx, x1, y1, w * .62, TEAL, 2.5); };
  // legs
  const spread = pose === 'flung' ? 16 : 0;
  limb(-9, -40, -13 - spread, -4 + (pose === 'flung' ? -6 : 0), 10); limb(9, -40, 13 + spread, -4, 10);
  ell(ctx, -14 - spread, -2, 9, 5, '#cfd8de', 2.5); ell(ctx, 14 + spread, -2, 9, 5, '#cfd8de', 2.5);
  // torso
  rrect(ctx, -22, -82 + bob, 44, 46, 14, o.body === '#e8eef2' ? '#e8eef2' : '#f4f8fa', 3);
  if (outfit === 0) { poly(ctx, [[-26, -80 + bob], [26, -80 + bob], [30, -34], [-30, -34]], o.body, 3); line(ctx, -24, -58 + bob, 24, -58 + bob, 3, '#6a4a2a'); }
  else if (outfit === 1) { poly(ctx, [[-16, -80 + bob], [16, -80 + bob], [18, -30], [-18, -30]], o.body, 3); rrect(ctx, -7, -68 + bob, 14, 16, 3, GOLD, 2.5); }
  else if (outfit === 2) { rrect(ctx, -23, -80 + bob, 46, 42, 12, o.body, 3); for (let i = -3; i <= 3; i++) ell(ctx, i * 6, -82 + bob, 5, 4, '#fff', 2); }
  else if (outfit === 3) { rrect(ctx, -23, -80 + bob, 46, 44, 12, o.body, 3); poly(ctx, [[-10, -80 + bob], [0, -50 + bob], [10, -80 + bob], [13, -38], [-13, -38]], o.vest, 2.5); }
  else if (outfit === 4) { rrect(ctx, -23, -80 + bob, 46, 44, 12, o.body, 3); poly(ctx, [[-9, -80 + bob], [0, -66 + bob], [9, -80 + bob]], '#fff', 2); poly(ctx, [[-3, -70 + bob], [3, -70 + bob], [4, -50 + bob], [0, -46 + bob], [-4, -50 + bob]], o.tie, 2); }
  else if (outfit === 5) { rrect(ctx, -25, -82 + bob, 50, 48, 16, '#e8eef2', 3); rrect(ctx, -10, -70 + bob, 20, 14, 3, '#9ab0c0', 2.5); circ(ctx, -4, -63 + bob, 2.5, RED, 0); circ(ctx, 4, -63 + bob, 2.5, '#5ae05a', 0); }
  else if (outfit === 6) { rrect(ctx, -26, -84 + bob, 52, 50, 10, o.body, 3); ell(ctx, -28, -78 + bob, 14, 10, o.pauldron, 3); ell(ctx, 28, -78 + bob, 14, 10, o.pauldron, 3); circ(ctx, 0, -62 + bob, 7, o.glowC, 3); }
  else { circ(ctx, 0, -60 + bob, 7, TEAL, 2.5); }
  // arms
  if (pose === 'wave') { limb(-20, -74 + bob, -32, -50 + bob); limb(20, -74 + bob, 40, -100 + bob + Math.sin(t * 9) * 5); }
  else if (pose === 'point') { limb(-20, -74 + bob, -32, -50 + bob); limb(20, -74 + bob, 52, -76 + bob); }
  else if (pose === 'flung') { limb(-20, -74, -46, -96); limb(20, -74, 46, -100); }
  else if (pose === 'shrug') { limb(-20, -74 + bob, -40, -82 + bob); limb(20, -74 + bob, 40, -82 + bob); }
  else { limb(-20, -74 + bob, -30, -46 + bob); limb(20, -74 + bob, 30, -46 + bob); }
  if (prop === 'stick') stick(ctx, 30, -46 + bob, 48, -110 + bob, 6, '#8a5a2a');
  if (prop === 'banner') { stick(ctx, 30, -46 + bob, 30, -150 + bob, 5, '#8a8a9a'); poly(ctx, [[30, -150 + bob], [80, -140 + bob + Math.sin(t * 4) * 4], [30, -120 + bob]], TEAL, 3); }
  drawHughHead(ctx, 0, -108 + bob, 30, { mood, t, talking, outfit });
  ctx.restore();
}
export function reeds(ctx, x, y, n, h, t, seed = 3) {
  const r = makeRng(seed); for (let i = 0; i < n; i++) { const xx = x + i * 9 + r() * 6, hh = h * (.6 + r() * .5), sw = Math.sin(t * 1.5 + i) * 4; ctx.beginPath(); ctx.moveTo(xx, y); ctx.quadraticCurveTo(xx + sw * .5, y - hh * .5, xx + sw, y - hh); ink(ctx, 5); ctx.stroke(); ctx.strokeStyle = '#6a8a3a'; ctx.lineWidth = 3; ctx.stroke(); if (r() < .4) ell(ctx, xx + sw, y - hh, 3.5, 9, '#7a4a2a', 2); }
}
export function bog(ctx, w, h, t) {
  sky(ctx, w, h * .6, '#9ab0a0', '#d8d8b8');
  // distant trees
  ctx.fillStyle = '#5a6a5a'; for (let i = 0; i < 12; i++) { const x = i * w / 11; ctx.beginPath(); ctx.arc(x, h * .52, w * .06, Math.PI, 0); ctx.fill(); }
  ctx.fillStyle = '#4a6a3a'; ctx.fillRect(0, h * .5, w, h * .5);
  ell(ctx, w * .5, h * .78, w * .45, h * .2, '#4a5a3a', 4); ell(ctx, w * .5, h * .78, w * .4, h * .15, '#5a6a3a', 0);
  for (let i = 0; i < 6; i++) { const bx = w * (.25 + i * .1), by = h * (.75 + Math.sin(i) * .05); circ(ctx, bx, by - ((t * 20 + i * 13) % 20) * .3, 3 + (i % 3), 'rgba(180,200,140,.6)', 1.5); }
  reeds(ctx, 0, h, 12, h * .35, t, 2); reeds(ctx, w * .82, h, 12, h * .4, t, 5);
  ctx.globalAlpha = .25; ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse((i * w * .35 + t * 12) % (w * 1.3) - w * .15, h * (.45 + i * .07), w * .25, h * .04, 0, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
}
export function serverRoom(ctx, w, h, t) {
  sky(ctx, w, h, '#1a1828', '#2a2034');
  const alarm = (Math.sin(t * 5) + 1) / 2;
  ctx.fillStyle = `rgba(224,54,76,${.12 + alarm * .18})`; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#2a2a3a'; ctx.fillRect(0, h * .78, w, h * .22); line(ctx, 0, h * .78, w, h * .78, 4);
  const racks = [[.08, 0], [.2, -.25], [.72, .3], [.86, 0]];
  for (const [rx, tilt] of racks) {
    ctx.save(); ctx.translate(w * rx, h * .78); ctx.rotate(tilt); rrect(ctx, -w * .05, -h * .5, w * .1, h * .5, 6, '#3a3a4e', 4);
    for (let i = 0; i < 8; i++) { rrect(ctx, -w * .04, -h * .48 + i * h * .058, w * .08, h * .04, 2, '#24243a', 2); circ(ctx, w * .028, -h * .46 + i * h * .058, 2.5, (i + (t * 4 | 0)) % 3 ? '#3a5a4a' : '#5aff8a', 0); }
    ctx.restore();
  }
  // smoke & sparks
  for (let i = 0; i < 5; i++) { ctx.globalAlpha = .18; circ(ctx, w * (.2 + i * .15) + Math.sin(t + i) * 20, h * .3 - ((t * 15 + i * 40) % 120), 30 + i * 6, '#8a8a9a', 0); }
  ctx.globalAlpha = 1;
  const lamp = alarm; circ(ctx, w * .5, h * .06, 16, `rgb(${200 + lamp * 55},${40},${60})`, 3);
}
export function vortex(ctx, w, h, t) {
  ctx.fillStyle = '#0e0818'; ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2;
  for (let i = 0; i < 26; i++) { const r = (i * 34 + t * 120) % (w * .9); ctx.beginPath(); ctx.ellipse(cx, cy, r, r * .62, t * .6 + i * .3, 0, Math.PI * 1.4); ctx.strokeStyle = i % 3 === 0 ? '#c05aff' : i % 3 === 1 ? '#2ec4b6' : '#ffc53d'; ctx.globalAlpha = .55; ctx.lineWidth = 5 + (i % 4) * 2; ctx.stroke(); }
  ctx.globalAlpha = 1;
  // flying clocks & calendar pages
  for (let i = 0; i < 8; i++) { const a = t * (1 + i * .1) + i, d = w * .15 + i * w * .04; const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * .6; if (i % 2) { circ(ctx, x, y, 16, PAPER(), 3); line(ctx, x, y, x + Math.cos(t * 9 + i) * 11, y + Math.sin(t * 9 + i) * 11, 2.5); line(ctx, x, y, x, y - 8, 2.5); } else { ctx.save(); ctx.translate(x, y); ctx.rotate(a); rrect(ctx, -14, -18, 28, 34, 3, '#fff', 3); ctx.fillStyle = RED; ctx.fillRect(-12, -16, 24, 8); ctx.fillStyle = INK; ctx.font = '900 12px Nunito'; ctx.textAlign = 'center'; ctx.fillText(String(2387 - i * 160), 0, 10); ctx.restore(); } }
}
const PAPER = () => '#fff4dc';
export function hudPanel(ctx, w, h, t, lines, reveal = 1.1) {
  ctx.fillStyle = '#071216'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(127,245,232,.05)'; for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1);
  ctx.strokeStyle = 'rgba(127,245,232,.3)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.min(w, h) * .55, 0, 7); ctx.stroke();
  ctx.font = `900 ${Math.max(14, w * .028)}px ui-monospace, Consolas, monospace`; ctx.textBaseline = 'top';
  lines.forEach((l, i) => {
    const show = t - i * reveal; if (show < 0) return; const s = typeof l === 'string' ? { text: l } : l;
    const n = Math.floor(show * 45); ctx.fillStyle = s.color || '#7ff5e8'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
    ctx.fillText(s.text.slice(0, n) + ((n < s.text.length && (t * 6 | 0) % 2) ? '█' : ''), w * .08, h * .2 + i * h * .1);
  });
  ctx.shadowBlur = 0;
}
export function warningWindow(ctx, x, y, w, h, title, body, buttons, sel, t) {
  rrect(ctx, x + 6, y + 8, w, h, 10, INK, 0);
  rrect(ctx, x, y, w, h, 10, '#fff4dc', 4); rrect(ctx, x, y, w, h * .22, 10, '#ffd23d', 4);
  ctx.fillStyle = INK; ctx.font = `${h * .12}px 'Luckiest Guy', system-ui`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText('⚠ ' + title, x + 16, y + h * .12);
  ctx.font = `800 ${h * .09}px Nunito, system-ui`; body.forEach((b, i) => ctx.fillText(b, x + 18, y + h * (.36 + i * .12)));
  const bw = (w - 24 * (buttons.length + 1)) / buttons.length;
  buttons.forEach((b, i) => { const bx = x + 24 + i * (bw + 24), by = y + h * .7; rrect(ctx, bx, by, bw, h * .2, 8, i === sel ? GOLD : '#e8dcc0', 3); ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.font = `900 ${h * .08}px Nunito`; ctx.fillText(b, bx + bw / 2, by + h * .1); });
  if (sel != null) { const bx = x + 24 + sel * (bw + 24) + bw * .7, by = y + h * .82 + Math.sin(t * 5) * 3; poly(ctx, [[bx, by], [bx, by + 22], [bx + 6, by + 17], [bx + 11, by + 26], [bx + 15, by + 24], [bx + 10, by + 15], [bx + 17, by + 15]], '#fff', 2.5); }
  ctx.textAlign = 'left';
}
export function titleText(ctx, text, x, y, size, color = GOLD, rot = -.03) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.font = `${size}px 'Luckiest Guy', system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .22; ctx.strokeStyle = INK; ctx.strokeText(text, 4, size * .08); ctx.strokeText(text, 0, 0); ctx.fillStyle = color; ctx.fillText(text, 0, 0);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.save(); ctx.beginPath(); ctx.rect(-2000, -size, 4000, size * .42); ctx.clip(); ctx.fillText(text, 0, 0); ctx.restore();
  ctx.restore();
}
export function sunburst(ctx, w, h, t, c1, c2) {
  ctx.fillStyle = c1; ctx.fillRect(0, 0, w, h); ctx.save(); ctx.translate(w / 2, h * .55); ctx.rotate(t * .08); ctx.fillStyle = c2;
  for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, w, i / 16 * Math.PI * 2, (i + .5) / 16 * Math.PI * 2); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}
// ---------- landmarks per age (silhouettes for title cards) ----------
export function landmark(ctx, age, w, h, t) {
  const base = h * .82; const c = '#1b1426';
  ctx.fillStyle = c;
  const box = (x, y, ww, hh) => ctx.fillRect(x, y, ww, hh);
  if (age === 0) { // bog + hovel + dragon in sky
    for (let i = 0; i < 3; i++) { const x = w * (.12 + i * .1); poly(ctx, [[x - 30, base], [x - 30, base - 30], [x, base - 60], [x + 30, base - 30], [x + 30, base]], c, 0); }
    dragonSil(ctx, w * .72 + Math.sin(t * .5) * 20, h * .3, 1.1, t);
  } else if (age === 1) { // castle
    box(w * .55, base - h * .35, w * .3, h * .35); for (let i = 0; i < 7; i++) box(w * .55 + i * w * .045, base - h * .39, w * .025, h * .05);
    box(w * .5, base - h * .5, w * .07, h * .5); box(w * .83, base - h * .5, w * .07, h * .5);
    poly(ctx, [[w * .495, base - h * .5], [w * .535, base - h * .62], [w * .575, base - h * .5]], c, 0); poly(ctx, [[w * .825, base - h * .5], [w * .865, base - h * .62], [w * .905, base - h * .5]], c, 0);
    line(ctx, w * .535, base - h * .62, w * .535, base - h * .7, 2, c); poly(ctx, [[w * .535, base - h * .7], [w * .57 + Math.sin(t * 4) * 4, base - h * .68], [w * .535, base - h * .66]], RED, 0);
  } else if (age === 2) { // dome + tower + flying machine
    ctx.beginPath(); ctx.arc(w * .65, base - h * .25, w * .12, Math.PI, 0); ctx.fill(); box(w * .53, base - h * .25, w * .24, h * .25); box(w * .64, base - h * .45, w * .02, h * .1);
    box(w * .84, base - h * .5, w * .05, h * .5); poly(ctx, [[w * .835, base - h * .5], [w * .865, base - h * .58], [w * .895, base - h * .5]], c, 0);
    flyingMachine(ctx, w * .3 + Math.sin(t) * 20, h * .25, .9, t);
  } else if (age === 3) { // factory + smokestacks + train
    for (let i = 0; i < 4; i++) { box(w * (.5 + i * .1), base - h * (.45 + (i % 2) * .1), w * .035, h * .5); for (let k = 0; k < 4; k++) { ctx.globalAlpha = .5; circ(ctx, w * (.517 + i * .1) + k * 14 + Math.sin(t + k) * 5, base - h * (.5 + (i % 2) * .1) - k * 22 - (t * 20 % 22), 12 + k * 4, '#5a5a6a', 0); ctx.globalAlpha = 1; } ctx.fillStyle = c; }
    box(w * .45, base - h * .2, w * .45, h * .2); poly(ctx, [[w * .45, base - h * .2], [w * .55, base - h * .3], [w * .65, base - h * .2], [w * .75, base - h * .3], [w * .85, base - h * .2]], c, 0);
  } else if (age === 4) { // skyline
    const r = makeRng(9); for (let i = 0; i < 14; i++) { const bw = w * (.04 + r() * .03), bh = h * (.2 + r() * .45), x = w * .3 + i * w * .05; ctx.fillStyle = c; box(x, base - bh, bw, bh); ctx.fillStyle = '#ffd860'; for (let k = 0; k < 10; k++) if (r() < .45) ctx.fillRect(x + 4 + (k % 2) * bw * .45, base - bh + 8 + (k >> 1) * 16, 5, 7); }
    ctx.fillStyle = c; box(w * .62, base - h * .78, w * .01, h * .1);
  } else if (age === 5) { // launch gantry + rocket
    box(w * .6, base - h * .65, w * .03, h * .65); for (let i = 0; i < 8; i++) line(ctx, w * .6, base - i * h * .08, w * .63, base - (i + 1) * h * .08, 3, c);
    rocket(ctx, w * .7, base, 1.3, t, false);
  } else { // planets
    planet(ctx, w * .72, h * .45, h * .25, '#6a3ab8', { rings: '#c05aff', t }); planet(ctx, w * .45, h * .25, h * .07, '#3ab8a0', { t });
  }
}
export function dragonSil(ctx, x, y, s, t, col = INK) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  const f = Math.sin(t * 4) * 20;
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-60, -50 - f, -110, -20 - f); ctx.quadraticCurveTo(-70, -10, -40, 10); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.quadraticCurveTo(60, -50 - f, 110, -20 - f); ctx.quadraticCurveTo(70, -10, 40, 10); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 5, 40, 16, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(35, 0); ctx.quadraticCurveTo(60, -15, 72, -8); ctx.lineTo(80, 0); ctx.lineTo(60, 6); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-35, 5); ctx.quadraticCurveTo(-80, 20, -100, 5); ctx.lineTo(-92, 14); ctx.fill();
  ctx.restore();
}
export function dragonBig(ctx, x, y, s, t, { mood = 'grumpy', fire = false } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const c = '#c0502a', c2 = '#8a3a1a';
  ell(ctx, 0, 40, 120, 60, c, 5); // body
  poly(ctx, [[-60, 0], [-160, -90 + Math.sin(t * 3) * 10], [-120, 10]], c2, 5); poly(ctx, [[60, 0], [160, -90 + Math.sin(t * 3) * 10], [120, 10]], c2, 5);
  ctx.beginPath(); ctx.moveTo(40, 0); ctx.quadraticCurveTo(80, -60, 60, -100); ink(ctx, 34); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 28; ctx.stroke();
  ell(ctx, 70, -120, 52, 38, c, 5); ell(ctx, 112, -108, 30, 20, c, 5);
  for (const hx of [45, 75]) poly(ctx, [[hx, -150], [hx - 20, -190], [hx + 8, -152]], '#e8d8b0', 4);
  circ(ctx, 72, -128, 12, '#ffe46a', 4); circ(ctx, 74, -127, 5, INK, 0); line(ctx, 56, -146, 88, -138, 6);
  circ(ctx, 122, -112, 3, INK, 0);
  if (fire) { for (let i = 0; i < 12; i++) { const d = 30 + i * 18 + (t * 300 % 18); circ(ctx, 140 + d, -100 + Math.sin(t * 20 + i) * 8 + i * 4, 10 + i * 2, i % 2 ? '#ffc53d' : '#ff7a2a', 0); } }
  // monocle-ish spectacles for the grumpy tax collector
  circ(ctx, 72, -128, 17, null, 3);
  ctx.restore();
}
export function flyingMachine(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const f = Math.sin(t * 10) * 25;
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sx * 60, -40 - f, sx * 130, -10 - f); ctx.lineTo(sx * 20, 12); ctx.closePath(); fs(ctx, '#e8d8b0', 4); for (let i = 1; i < 4; i++) line(ctx, 0, 4, sx * 35 * i, -12 - f * i / 4, 2); }
  rrect(ctx, -22, -8, 44, 28, 8, '#8a5a2a', 4); circ(ctx, 0, -14, 12, '#f0c08a', 3); ell(ctx, 4, -24, 14, 5, '#5a2a4a', 3);
  ctx.restore();
}
export function rocket(ctx, x, y, s, t, firing = true) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (firing) for (let i = 0; i < 10; i++) circ(ctx, (Math.random() - .5) * 20, 10 + i * 12, 18 - i, i % 2 ? '#ffc53d' : '#ff7a2a', 0);
  poly(ctx, [[-22, 0], [-40, 14], [-22, -40]], RED, 4); poly(ctx, [[22, 0], [40, 14], [22, -40]], RED, 4);
  ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-22, -130); ctx.quadraticCurveTo(0, -190, 22, -130); ctx.lineTo(22, 0); ctx.closePath(); fs(ctx, '#f4f8fa', 4);
  circ(ctx, 0, -100, 10, '#5ac8f0', 3); line(ctx, -22, -60, 22, -60, 3);
  ctx.restore();
}
export function ship(ctx, x, y, s, col = '#cfd8e0') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [[40, 0], [-20, -14], [-30, -6], [-30, 6], [-20, 14]], col, 3); poly(ctx, [[-10, -12], [-26, -28], [-22, -10]], shade(col, .7), 2.5); poly(ctx, [[-10, 12], [-26, 28], [-22, 10]], shade(col, .7), 2.5);
  circ(ctx, 14, 0, 5, '#5ac8f0', 2); for (let i = 0; i < 3; i++) circ(ctx, -34 - i * 6, 0, 5 - i, i ? '#ffc53d' : '#fff', 0);
  ctx.restore();
}
export function person(ctx, look, x, y, s, t, o = {}) { ctx.save(); ctx.translate(x, y); drawPerson(ctx, look, t, { ...o, scale: s }); ctx.restore(); }
export function bossIcon(ctx, id, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  switch (id) {
    case 'gristlemaw': dragonBig(ctx, -60, 60, .45, t); break;
    case 'baron_bastion': rrect(ctx, -40, -60, 80, 120, 4, '#8a6a4a', 4); for (let i = 0; i < 4; i++) rrect(ctx, -40 + i * 22, -72, 14, 14, 2, '#8a6a4a', 3); circ(ctx, -30, 66, 14, '#5a3a1a', 4); circ(ctx, 30, 66, 14, '#5a3a1a', 4); rrect(ctx, -14, -40, 28, 20, 3, INK, 0); circ(ctx, 0, -30, 8, '#f0c08a', 2); break;
    case 'maestro_volo': flyingMachine(ctx, 0, 0, .8, t); break;
    case 'iron_matron': rrect(ctx, -60, -30, 120, 60, 10, '#3a3a4a', 4); rrect(ctx, 20, -60, 26, 32, 3, '#3a3a4a', 4); circ(ctx, -60, 0, 18, '#9aa4b0', 4); for (const wx of [-40, 0, 40]) circ(ctx, wx, 34, 16, RED, 4); break;
    case 'general_tantrum': rrect(ctx, -60, -10, 120, 40, 10, '#5a6a3a', 4); rrect(ctx, -30, -40, 60, 32, 10, '#5a6a3a', 4); stick(ctx, 20, -26, 80, -36, 10, '#4a5a2a'); circ(ctx, -5, -48, 12, '#f0a080', 3); line(ctx, -14, -54, -2, -50, 3); line(ctx, 4, -50, 14, -54, 3); for (let i = -2; i <= 2; i++) circ(ctx, i * 22, 32, 10, INK, 0); break;
    case 'rival_rocket': rocket(ctx, 0, 70, .7, t, false); rrect(ctx, -34, -10, 68, 50, 8, GOLD, 4); circ(ctx, 0, 14, 12, '#f0c08a', 3); break;
    default: overmind(ctx, 0, 0, .35, t);
  }
  ctx.restore();
}
export { drawVisorFace, drawHughHead, INK, TEAL, GOLD, RED, circ, ell, rrect, poly, line, shade };
