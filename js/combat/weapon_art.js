// Weapon drawings. Each weapon is drawn with its grip (hand) at (0,0), pointing along +x.
// drawWeapon(ctx, id, o) ; o: { t, charge(0..1), muzzleT, pump(0..1), loaded(bool), lit(bool) }
import { R } from '../core/registry.js';
const INK = '#1b1426';
const TAU = Math.PI * 2;

// where bullets come out (px along +x from the grip), and where the off-hand grips (null = one-handed)
export const MUZZLE = { sling: 22, crossbow: 36, flintlock: 31, blunderbuss: 38, revolver: 27, shotgun: 46, rifle: 52, smg: 32, laser_pistol: 25, laser_rifle: 48, plasma_cannon: 46 };
export const OFFHAND = { warhammer: 16, gravity_hammer: 16, longsword: 3, crossbow: 20, blunderbuss: 16, shotgun: 25, rifle: 24, smg: 12, laser_rifle: 24, plasma_cannon: 22 };
// melee tip distance (for trails)
export const TIP = { fists: 8, club: 40, rusty_sword: 46, longsword: 64, warhammer: 58, rapier: 72, saber: 58, energy_blade: 66, gravity_hammer: 60 };

function fs(ctx, fill, lw = 2.5) { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function glow(ctx, color, w, path, a = .35) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); path(); ctx.stroke(); ctx.restore(); }
function blade(ctx, x0, x1, w, fill, tipLen = 8) {
  ctx.beginPath(); ctx.moveTo(x0, -w / 2); ctx.lineTo(x1 - tipLen, -w / 2); ctx.lineTo(x1, 0); ctx.lineTo(x1 - tipLen, w / 2); ctx.lineTo(x0, w / 2); ctx.closePath(); fs(ctx, fill);
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x0 + 2, -w / 2 + 1.6); ctx.lineTo(x1 - tipLen, -w / 2 + 1.6); ctx.stroke();
}
function grip(ctx, x0, x1, w = 5, col = '#6b4a2b') { rr(ctx, x0, -w / 2, x1 - x0, w, 2); fs(ctx, col, 2); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let x = x0 + 2; x < x1; x += 3) { ctx.beginPath(); ctx.moveTo(x, -w / 2); ctx.lineTo(x + 1.5, w / 2); ctx.stroke(); } }
function flash(ctx, x, t, color = '#fff6b0', size = 1) {
  if (!(t > 0)) return; const s = (10 + t * 60) * size;
  ctx.save(); ctx.translate(x, 0); ctx.fillStyle = color; ctx.globalAlpha = Math.min(1, t * 12);
  ctx.beginPath(); ctx.moveTo(0, -s * .35); ctx.lineTo(s * 1.4, 0); ctx.lineTo(0, s * .35); ctx.lineTo(s * .4, 0); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(s * .2, 0); ctx.lineTo(s * .5, -s * .8); ctx.lineTo(s * .6, 0); ctx.lineTo(s * .5, s * .8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; circ(ctx, s * .2, 0, s * .28); ctx.fill(); ctx.restore();
}

const D = {
  fists() {},
  club(ctx) {
    grip(ctx, -4, 10, 6, '#7a4f24');
    ctx.beginPath(); ctx.moveTo(8, -3.5); ctx.quadraticCurveTo(22, -6, 30, -8); ctx.quadraticCurveTo(43, -9, 43, 0); ctx.quadraticCurveTo(43, 9, 30, 8); ctx.quadraticCurveTo(22, 6, 8, 3.5); ctx.closePath(); fs(ctx, '#a0703a');
    ctx.fillStyle = '#7a4f24'; circ(ctx, 24, -2, 2.2); ctx.fill(); circ(ctx, 35, 3, 2.6); ctx.fill(); circ(ctx, 31, -4.5, 1.6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,.45)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(14, -3.5); ctx.quadraticCurveTo(28, -6.5, 38, -6); ctx.stroke();
  },
  rusty_sword(ctx) {
    grip(ctx, -5, 5, 5, '#5a3a22'); circ(ctx, -6, 0, 3); fs(ctx, '#8a6a4a', 2);
    rr(ctx, 4, -8, 4, 16, 2); fs(ctx, '#8a6a4a', 2);
    blade(ctx, 8, 47, 7, '#c9a58a', 7);
    ctx.fillStyle = '#9a5a2a'; [[16, 1], [24, -1.5], [31, 1.4], [39, -.5], [20, -2]].forEach(([x, y], i) => { circ(ctx, x, y, 1.2 + (i % 2) * .6); ctx.fill(); });
    ctx.fillStyle = '#c9a58a'; ctx.beginPath(); ctx.moveTo(28, 3.6); ctx.lineTo(30, 2); ctx.lineTo(32, 3.6); ctx.fill(); // a chip
  },
  longsword(ctx) {
    circ(ctx, -9, 0, 3.6); fs(ctx, '#ffc53d', 2); grip(ctx, -7, 7, 5, '#3a2a4a');
    rr(ctx, 6, -10, 5, 20, 2.5); fs(ctx, '#ffc53d', 2);
    blade(ctx, 11, 66, 8, '#dfe8f2', 9);
    ctx.strokeStyle = '#9aa8ba'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(13, 0); ctx.lineTo(52, 0); ctx.stroke();
  },
  warhammer(ctx) {
    rr(ctx, -8, -3, 58, 6, 3); fs(ctx, '#7a4f24'); ctx.fillStyle = '#5a3a22'; for (const x of [-2, 8, 18]) { ctx.fillRect(x, -3, 3, 6); }
    ctx.beginPath(); ctx.moveTo(44, -9); ctx.lineTo(36, -13); ctx.lineTo(44, -14); ctx.closePath(); fs(ctx, '#6a7480', 2); // back spike
    rr(ctx, 42, -15, 17, 30, 4); fs(ctx, '#8a94a0');
    ctx.fillStyle = '#b8c2cc'; ctx.fillRect(44, -13, 4, 26); ctx.fillStyle = '#5a6470'; ctx.fillRect(55, -13, 2.5, 26);
    rr(ctx, 46, -18, 9, 4, 2); fs(ctx, '#ffc53d', 2);
  },
  rapier(ctx) {
    circ(ctx, -6, 0, 3); fs(ctx, '#ffc53d', 2); grip(ctx, -4, 6, 4, '#2a2140');
    ctx.strokeStyle = INK; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(5, 0, 8, -1.9, 1.9); ctx.stroke(); ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(1, 0, 6, -1.2, 1.2); ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.stroke(); ctx.strokeStyle = '#ffd96b'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -1.8); ctx.lineTo(74, 0); ctx.lineTo(8, 1.8); ctx.closePath(); fs(ctx, '#eef4ff', 2);
  },
  saber(ctx) {
    grip(ctx, -5, 6, 5, '#3a2a22');
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6, -5); ctx.quadraticCurveTo(0, 9, -6, 5); ctx.stroke(); ctx.strokeStyle = '#d4a03a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -4); ctx.quadraticCurveTo(36, -6, 60, 4); ctx.quadraticCurveTo(38, 4, 6, 3.5); ctx.closePath(); fs(ctx, '#dfe8f2');
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(9, -2.5); ctx.quadraticCurveTo(36, -4.5, 54, 2); ctx.stroke();
  },
  energy_blade(ctx, o) {
    const pulse = 1 + Math.sin((o.t || 0) * 30) * .08;
    glow(ctx, '#7ff6ff', 13 * pulse, () => { ctx.moveTo(10, 0); ctx.lineTo(66, 0); }, .3);
    glow(ctx, '#7ff6ff', 7, () => { ctx.moveTo(10, 0); ctx.lineTo(66, 0); }, .7);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(65, 0); ctx.stroke();
    rr(ctx, -7, -3.5, 17, 7, 3); fs(ctx, '#4a5262'); ctx.fillStyle = '#2ec4b6'; ctx.fillRect(-1, -3.5, 3, 7); circ(ctx, 7, 0, 1.6); ctx.fillStyle = '#ffec5c'; ctx.fill();
  },
  gravity_hammer(ctx, o) {
    rr(ctx, -8, -3, 56, 6, 3); fs(ctx, '#3a3450'); ctx.fillStyle = '#d27bff'; ctx.fillRect(6, -3, 2, 6); ctx.fillRect(20, -3, 2, 6);
    rr(ctx, 40, -17, 22, 34, 6); fs(ctx, '#4a4266');
    rr(ctx, 43, -14, 16, 28, 4); fs(ctx, '#2a2140', 2);
    const p = .7 + Math.sin((o.t || 0) * 6) * .3;
    ctx.save(); ctx.globalAlpha = .5 * p; ctx.fillStyle = '#d27bff'; circ(ctx, 51, 0, 11); ctx.fill(); ctx.restore();
    circ(ctx, 51, 0, 6); fs(ctx, '#f0c8ff', 2);
    ctx.strokeStyle = 'rgba(210,123,255,.8)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(51, 0, 9, 3.5, (o.t || 0) * 3, 0, TAU); ctx.stroke();
  },
  sling(ctx, o) {
    ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(0, -1); ctx.quadraticCurveTo(10, -4, 18, -2); ctx.moveTo(0, 1); ctx.quadraticCurveTo(10, 4, 18, 2); ctx.stroke();
    ctx.strokeStyle = '#c8a070'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(20, 0, 5, 4, 0, 0, TAU); fs(ctx, '#8a6040', 2);
    if (o.loaded !== false) { circ(ctx, 20, 0, 2.6); fs(ctx, '#b8b0b0', 1.5); }
  },
  crossbow(ctx, o) {
    rr(ctx, -6, -3.5, 36, 7, 3); fs(ctx, '#8a5a2a'); ctx.fillStyle = '#6a4020'; ctx.fillRect(-6, -3.5, 8, 7);
    const drawn = o.loaded !== false; const sx = drawn ? 12 : 24;
    ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(25, -16); ctx.lineTo(sx, 0); ctx.lineTo(25, 16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(27, -17); ctx.quadraticCurveTo(34, 0, 27, 17); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#9aa4b0'; ctx.lineWidth = 2.6; ctx.stroke();
    if (drawn) { ctx.strokeStyle = INK; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(36, 0); ctx.stroke(); ctx.strokeStyle = '#d0a070'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(36, -2.5); ctx.lineTo(40, 0); ctx.lineTo(36, 2.5); ctx.closePath(); fs(ctx, '#c8d0dc', 1.5); }
    flash(ctx, 36, o.muzzleT, '#fff', .4);
  },
  flintlock(ctx, o) {
    ctx.beginPath(); ctx.moveTo(8, -3); ctx.lineTo(-2, -2); ctx.quadraticCurveTo(-8, 4, -5, 10); ctx.lineTo(1, 10); ctx.quadraticCurveTo(1, 4, 8, 3); ctx.closePath(); fs(ctx, '#8a5a2a');
    rr(ctx, 5, -3, 26, 6, 2); fs(ctx, '#4a4a58'); ctx.fillStyle = '#d4a03a'; ctx.fillRect(14, -3, 2.5, 6); ctx.fillRect(25, -3, 2.5, 6);
    ctx.beginPath(); ctx.moveTo(6, -3); ctx.lineTo(4, -8); ctx.lineTo(8, -7); ctx.closePath(); fs(ctx, '#9aa4b0', 1.5);
    if (o.pan > 0) { ctx.fillStyle = '#ffec5c'; circ(ctx, 7, -6, 3 + o.pan * 10); ctx.globalAlpha = .7; ctx.fill(); ctx.globalAlpha = 1; }
    flash(ctx, 31, o.muzzleT);
  },
  blunderbuss(ctx, o) {
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(10, -3); ctx.lineTo(10, 3); ctx.lineTo(-6, 7); ctx.closePath(); fs(ctx, '#8a5a2a');
    ctx.beginPath(); ctx.moveTo(8, -3.5); ctx.lineTo(30, -4); ctx.lineTo(38, -8); ctx.lineTo(38, 8); ctx.lineTo(30, 4); ctx.lineTo(8, 3.5); ctx.closePath(); fs(ctx, '#d4a03a');
    ctx.fillStyle = '#a07020'; ctx.fillRect(18, -3.8, 2.5, 7.6); ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(38, 0, 1.8, 6.5, 0, 0, TAU); ctx.fill();
    flash(ctx, 38, o.muzzleT, '#fff6b0', 1.5);
  },
  revolver(ctx, o) {
    ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(-1, -1); ctx.quadraticCurveTo(-7, 6, -3, 10); ctx.lineTo(2, 10); ctx.quadraticCurveTo(2, 5, 7, 3); ctx.closePath(); fs(ctx, '#6b3a22');
    rr(ctx, 3, -4, 9, 8, 2); fs(ctx, '#5a5a6a'); ctx.fillStyle = '#3a3a48'; ctx.fillRect(6, -4, 1.5, 8);
    rr(ctx, 11, -2.5, 16, 5, 1.5); fs(ctx, '#3a3a48'); ctx.fillStyle = '#9aa4b0'; ctx.fillRect(12, -2.5, 14, 1.4);
    ctx.beginPath(); ctx.moveTo(4, -4); ctx.lineTo(1, -7); ctx.lineTo(4, -6); ctx.fill();
    flash(ctx, 27, o.muzzleT);
  },
  shotgun(ctx, o) {
    ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(6, -3); ctx.lineTo(6, 3); ctx.lineTo(-10, 7); ctx.closePath(); fs(ctx, '#8a5a2a');
    rr(ctx, 4, -4, 12, 8, 2); fs(ctx, '#3a3a48');
    rr(ctx, 14, -3.5, 32, 3.6, 1.5); fs(ctx, '#4a4a58', 2); rr(ctx, 14, .2, 28, 3, 1.5); fs(ctx, '#3a3a48', 2);
    const pp = (o.pump || 0) * -7; rr(ctx, 22 + pp, -1, 11, 6, 2); fs(ctx, '#a0703a', 2);
    ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let x = 24; x < 32; x += 2.5) ctx.fillRect(x + pp, -1, 1, 6);
    flash(ctx, 46, o.muzzleT, '#fff6b0', 1.3);
  },
  rifle(ctx, o) {
    ctx.beginPath(); ctx.moveTo(-14, -3); ctx.lineTo(8, -3); ctx.lineTo(8, 3); ctx.lineTo(-12, 7); ctx.closePath(); fs(ctx, '#7a4f24');
    rr(ctx, 6, -3.5, 30, 7, 2); fs(ctx, '#8a5a2a'); rr(ctx, 30, -2, 22, 4, 1.5); fs(ctx, '#3a3a48', 2);
    rr(ctx, 10, -10, 18, 5, 2); fs(ctx, '#2a2a36', 2); ctx.fillStyle = '#7ff6ff'; ctx.fillRect(26, -9.5, 1.5, 4);
    const b = (o.pump || 0) * -5; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(10 + b, 3); ctx.lineTo(8 + b, 8); ctx.stroke(); circ(ctx, 8 + b, 8, 2); fs(ctx, '#9aa4b0', 1.5);
    flash(ctx, 52, o.muzzleT);
  },
  smg(ctx, o) {
    rr(ctx, -2, -4, 24, 8, 2); fs(ctx, '#3a3a48'); rr(ctx, 20, -2, 12, 4, 1.5); fs(ctx, '#2a2a36', 2);
    rr(ctx, 8, 3, 5, 11, 1.5); fs(ctx, '#2a2a36', 2); ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-3, 11); ctx.lineTo(2, 11); ctx.lineTo(4, 4); ctx.closePath(); fs(ctx, '#2a2a36', 2);
    ctx.fillStyle = '#9aa4b0'; ctx.fillRect(0, -3, 18, 1.4);
    flash(ctx, 32, o.muzzleT, '#fff6b0', .8);
  },
  laser_pistol(ctx, o) {
    ctx.beginPath(); ctx.moveTo(2, 3); ctx.lineTo(-3, 10); ctx.lineTo(2, 11); ctx.lineTo(7, 4); ctx.closePath(); fs(ctx, '#e8eef4', 2);
    ctx.beginPath(); ctx.ellipse(8, 0, 9, 5.5, 0, 0, TAU); fs(ctx, '#f4f8fc');
    for (const x of [13, 17, 21]) { ctx.beginPath(); ctx.ellipse(x, 0, 1.8, 4.5 - (x - 13) * .25, 0, 0, TAU); fs(ctx, '#2ec4b6', 1.5); }
    rr(ctx, 21, -1.5, 4, 3, 1); fs(ctx, '#3a3a48', 1.5);
    ctx.fillStyle = '#7ff6ff'; circ(ctx, 5, -1.5, 1.6); ctx.fill();
    flash(ctx, 25, o.muzzleT, '#7ff6ff', .8);
  },
  laser_rifle(ctx, o) {
    ctx.beginPath(); ctx.moveTo(-12, -3); ctx.lineTo(4, -5); ctx.lineTo(4, 5); ctx.lineTo(-10, 7); ctx.closePath(); fs(ctx, '#e8eef4');
    rr(ctx, 2, -6, 34, 11, 4); fs(ctx, '#f4f8fc'); rr(ctx, 34, -2.5, 14, 5, 2); fs(ctx, '#4a4a58', 2);
    ctx.fillStyle = '#ff5af0'; ctx.fillRect(8, -2, 22, 2.5); rr(ctx, 14, 4, 8, 8, 2); fs(ctx, '#3a3a48', 2);
    ctx.fillStyle = '#ff9af5'; ctx.fillRect(15.5, 6, 5, 2 + (o.cell ?? 1) * 3);
    flash(ctx, 48, o.muzzleT, '#ff9af5', .8);
  },
  plasma_cannon(ctx, o) {
    rr(ctx, -10, -7, 20, 14, 4); fs(ctx, '#3a3450');
    rr(ctx, 8, -9, 36, 18, 6); fs(ctx, '#5a5078'); ctx.fillStyle = '#ffc53d'; ctx.fillRect(12, -9, 3, 18); ctx.fillRect(38, -9, 3, 18);
    const c = o.charge || 0, p = .6 + Math.sin((o.t || 0) * (8 + c * 30)) * .2 + c * .4;
    ctx.save(); ctx.globalAlpha = Math.min(1, p); ctx.fillStyle = '#d27bff'; circ(ctx, 26, 0, 6 + c * 5); ctx.fill(); ctx.fillStyle = '#fff'; circ(ctx, 26, 0, 2.5 + c * 3); ctx.fill(); ctx.restore();
    ctx.beginPath(); ctx.ellipse(46, 0, 3, 8, 0, 0, TAU); fs(ctx, '#2a2140', 2);
    if (c > 0) { ctx.save(); ctx.globalAlpha = .4 + c * .5; ctx.fillStyle = '#e8b0ff'; circ(ctx, 48, 0, 3 + c * 8 + Math.sin((o.t || 0) * 50) * 1.5); ctx.fill(); ctx.restore(); }
    flash(ctx, 46, o.muzzleT, '#e8b0ff', 1.4);
  },
  firepot(ctx, o) {
    circ(ctx, 6, 0, 7); fs(ctx, '#c8703a'); ctx.fillStyle = '#a0502a'; ctx.fillRect(1, -2, 10, 2.5);
    rr(ctx, 3, -10, 6, 4, 1.5); fs(ctx, '#e8d8b0', 2);
    const f = Math.sin((o.t || 0) * 30) * 1.5; ctx.fillStyle = '#ff9a2e'; ctx.beginPath(); ctx.ellipse(6, -14 + f * .3, 3, 5 + f, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffec5c'; circ(ctx, 6, -12, 1.8); ctx.fill();
  },
  dynamite(ctx, o) {
    rr(ctx, -2, -4, 18, 8, 2.5); fs(ctx, '#e0364c'); ctx.fillStyle = '#fff4dc'; ctx.fillRect(4, -4, 4, 8);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(16, 0); ctx.quadraticCurveTo(21, -3, 22, -7); ctx.stroke();
    if (o.lit !== false) { ctx.fillStyle = Math.sin((o.t || 0) * 50) > 0 ? '#ffec5c' : '#fff'; circ(ctx, 22, -7, 2.4); ctx.fill(); }
  },
  grenade(ctx, o) {
    ctx.beginPath(); ctx.ellipse(6, 0, 7.5, 6.5, 0, 0, TAU); fs(ctx, '#6a8a3a');
    ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(6, 6); ctx.moveTo(-1, 0); ctx.lineTo(13, 0); ctx.stroke();
    rr(ctx, 3, -10, 6, 4, 1); fs(ctx, '#9aa4b0', 1.5); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(12, -9, 2.5, 0, TAU); ctx.stroke();
  },
};

export function drawWeapon(ctx, id, o = {}) { const f = D[id]; if (f) f(ctx, o); }

// Icon for HUD/menus: centered at (x,y), fits `size` px.
const LEN = { fists: 20, club: 48, rusty_sword: 54, longsword: 76, warhammer: 68, rapier: 80, saber: 66, energy_blade: 74, gravity_hammer: 70, sling: 28, crossbow: 46, flintlock: 40, blunderbuss: 46, revolver: 34, shotgun: 58, rifle: 66, smg: 40, laser_pistol: 30, laser_rifle: 60, plasma_cannon: 56, firepot: 18, dynamite: 26, grenade: 18 };
export function drawWeaponIcon(ctx, id, x, y, size = 40) {
  const d = R.weapons[id]; const L = LEN[id] || 40;
  ctx.save(); ctx.translate(x, y);
  if (id === 'fists') { // a friendly robot fist
    const s = size / 26; ctx.scale(s, s);
    rr(ctx, -9, -8, 18, 16, 6); fs(ctx, '#f4f8fc'); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; for (const yy of [-3, 2]) { ctx.beginPath(); ctx.moveTo(-6, yy); ctx.lineTo(6, yy); ctx.stroke(); }
    rr(ctx, -12, -2, 6, 9, 3); fs(ctx, '#2ec4b6', 2); ctx.restore(); return;
  }
  const melee = d?.type === 'melee', thr = d?.type === 'throw';
  const ang = melee ? -Math.PI / 4 : 0; const s = Math.min(1.6, size / (L * (melee ? .78 : 1)) * (thr ? .8 : 1));
  ctx.rotate(ang); ctx.scale(s, s); ctx.translate(-L / 2 + (thr ? -2 : 0), 0);
  drawWeapon(ctx, id, { t: performance.now() / 1000, loaded: true, lit: true });
  ctx.restore();
}
