// Art kit: reusable chunky-sticker drawing helpers. Any builder may import these.
//   import { INK, shade, blob, body, eyes, limb, star, roundRect, stickerText, outlined } from '../art/kit.js';
// All helpers draw around the current origin and use the house style: flat fill + thick ink outline.
import { R } from '../core/registry.js';

export const INK = '#1b1426';
export const PAPER = '#fff4dc';
export const GOLD = '#ffc53d';
export const RED = '#e0364c';
export const TEAL = '#2ec4b6';
export const UIPURPLE = '#2a2140';
export const TAU = Math.PI * 2;

// ---------- color ----------
const _hexCache = new Map();
export function hexToRgb(hex) {
  let c = _hexCache.get(hex); if (c) return c;
  let h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join('');
  const n = parseInt(h.slice(0, 6), 16); c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  _hexCache.set(hex, c); return c;
}
const toHex = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
export const rgbToHex = (r, g, b) => '#' + toHex(r) + toHex(g) + toHex(b);
/** shade('#ff0000', -.3) darkens 30%, shade(c, .3) lightens 30% toward white. */
const _shadeCache = new Map();
export function shade(hex, amt) {
  const k = hex + amt; let v = _shadeCache.get(k); if (v) return v;
  if (!hex || hex[0] !== '#') return hex;
  const [r, g, b] = hexToRgb(hex);
  v = amt < 0 ? rgbToHex(r * (1 + amt), g * (1 + amt), b * (1 + amt)) : rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  _shadeCache.set(k, v); return v;
}
export function mix(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
export function rgba(hex, a) { const [r, g, b] = hexToRgb(hex); return `rgba(${r},${g},${b},${a})`; }

// ---------- primitive shapes ----------
/** Fill + ink outline the current path. */
export function outlined(ctx, fill, lw = 3, stroke = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
}
export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
/** Wobbly blob: a circle-ish shape with seeded bumps. wobble 0..0.3 */
export function blobPath(ctx, x, y, rx, ry = rx, wobble = .08, seed = 1, n = 9, t = 0) {
  ctx.beginPath();
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const k = 1 + Math.sin(seed * 12.9898 + i * 78.233 + t) * wobble;
    pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
  }
  // smooth closed curve through midpoints
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n], q = pts[(i + 1) % n]; const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    if (i === 0) ctx.moveTo(mx, my); else ctx.quadraticCurveTo(p[0], p[1], mx, my);
  }
  ctx.closePath();
}
export function blob(ctx, x, y, rx, ry, fill, { wobble = .08, seed = 1, lw = 3, n = 9, t = 0 } = {}) {
  blobPath(ctx, x, y, rx, ry, wobble, seed, n, t); outlined(ctx, fill, lw);
}
export function ellipse(ctx, x, y, rx, ry, fill, lw = 3, rot = 0) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); outlined(ctx, fill, lw);
}
export function circle(ctx, x, y, r, fill, lw = 3) { ellipse(ctx, x, y, r, r, fill, lw); }
/** Body with a darker lower half for depth (flat two-tone). */
export function body(ctx, x, y, rx, ry, color, lw = 3) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = color; ctx.fill();
  ctx.clip();
  ctx.fillStyle = shade(color, -.22); ctx.beginPath(); ctx.ellipse(x + rx * .25, y + ry * .55, rx * 1.1, ry * .75, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = shade(color, .25); ctx.beginPath(); ctx.ellipse(x - rx * .35, y - ry * .45, rx * .3, ry * .2, -.5, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); outlined(ctx, null, lw);
}
/** Thick rounded limb from (x1,y1) to (x2,y2): outline pass then fill pass. */
export function limb(ctx, x1, y1, x2, y2, w, color, lw = 3) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = w + lw * 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
/** Two-segment limb with a bend (elbow/knee). bend > 0 bends to the left of travel. */
export function limb2(ctx, x1, y1, x2, y2, w, color, bend = 6, lw = 3) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
  const cx = mx - dy / l * bend, cy = my + dx / l * bend;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [c, ww] of [[INK, w + lw * 2], [color, w]]) { ctx.strokeStyle = c; ctx.lineWidth = ww; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke(); }
}
export function starPath(ctx, x, y, r, points = 5, inner = .45, rot = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = rot + i * Math.PI / points; const rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
export function star(ctx, x, y, r, fill = GOLD, lw = 2, points = 5, inner = .45, rot) { starPath(ctx, x, y, r, points, inner, rot); outlined(ctx, fill, lw); }

/** Big expressive eyes. mood: 'normal'|'angry'|'sad'|'shock'|'closed'|'dead'. look = {x,y} -1..1 */
export function eyes(ctx, x, y, size = 5, { gap = size * 2.1, look = { x: 0, y: 0 }, mood = 'normal', blink = false, color = '#fff', pupil = INK } = {}) {
  for (const s of [-1, 1]) {
    const ex = x + s * gap / 2;
    if (mood === 'dead') { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - size * .7, y - size * .7); ctx.lineTo(ex + size * .7, y + size * .7); ctx.moveTo(ex + size * .7, y - size * .7); ctx.lineTo(ex - size * .7, y + size * .7); ctx.stroke(); continue; }
    if (blink || mood === 'closed') { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ex, y, size * .8, .2, Math.PI - .2); ctx.stroke(); continue; }
    ctx.beginPath(); ctx.ellipse(ex, y, size * .85, size * (mood === 'shock' ? 1.25 : 1.1), 0, 0, TAU); outlined(ctx, color, 2);
    const pr = mood === 'shock' ? size * .3 : size * .48;
    ctx.fillStyle = pupil; ctx.beginPath(); ctx.arc(ex + look.x * size * .35, y + look.y * size * .4 + size * .1, pr, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + look.x * size * .35 - pr * .35, y + look.y * size * .4 - pr * .25, pr * .35, 0, TAU); ctx.fill();
    if (mood === 'angry' || mood === 'sad') {
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath();
      const tilt = (mood === 'angry' ? 1 : -1) * s;
      ctx.moveTo(ex - size, y - size * 1.3 - tilt * size * .4); ctx.lineTo(ex + size, y - size * 1.3 + tilt * size * .4); ctx.stroke();
    }
  }
}
/** Dizzy stars orbiting above a head (use when e.staggerT > 0). */
export function dizzy(ctx, x, y, t, r = 12, n = 3) {
  for (let i = 0; i < n; i++) { const a = t * 5 + i * TAU / n; star(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * .35, 4.5, GOLD, 1.5); }
}
/** Drop shadow ellipse on the ground. */
export function groundShadow(ctx, x, y, rx, ry, a = .28) { ctx.fillStyle = `rgba(10,5,20,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); }

/** Canvas text with a thick ink outline and optional drop shadow (sticker style). */
export function stickerText(ctx, text, x, y, size = 24, fill = PAPER, { font = "'Luckiest Guy', Nunito, sans-serif", align = 'center', baseline = 'middle', stroke = INK, lw, shadow = true, weight = '' } = {}) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = baseline; ctx.lineJoin = 'round';
  lw = lw ?? Math.max(3, size * .16);
  if (shadow) { ctx.fillStyle = stroke; ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(text, x, y + size * .09); ctx.fillText(text, x, y + size * .09); }
  ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

/** Cache an expensive drawing into an offscreen canvas. key must uniquely identify the look. */
const _cache = new Map();
export function cached(key, w, h, drawFn, ox = w / 2, oy = h / 2) {
  let c = _cache.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); const g = c.getContext('2d'); g.translate(ox, oy); drawFn(g); c.ox = ox; c.oy = oy; _cache.set(key, c); if (_cache.size > 600) _cache.delete(_cache.keys().next().value); }
  return c;
}
export function drawCached(ctx, key, w, h, drawFn, x = 0, y = 0, ox, oy) { const c = cached(key, w, h, drawFn, ox, oy); ctx.drawImage(c, x - c.ox, y - c.oy); }

// ---------- Hugh (the house mascot drawing; title screen, portraits, fallback sprite) ----------
const OUTFITS = [
  { cloak: '#8a6a4a', trim: '#5e4630' },   // 0 sack cloak
  { cloak: '#3a6ab8', trim: GOLD },        // 1 tabard
  { cloak: '#b8577a', trim: '#ffd27a' },   // 2 doublet
  { cloak: '#4a4458', trim: '#c9a25a', hat: 'top' }, // 3 waistcoat + top hat
  { cloak: '#2c3450', trim: '#e0e4f0', tie: true },  // 4 suit
  { cloak: '#e8eef4', trim: '#e07a2a', helmet: true }, // 5 spacesuit
  { cloak: '#5a3a8a', trim: '#2ec4b6', armor: true },  // 6 power armor
];
/**
 * Draw Hugh at the origin (feet). opts: { t, outfit, face: 'happy'|'hurt'|'shock', wave (0..1 arm raise), flip, scale, flash, walk }
 */
export function drawHugh(ctx, { t = 0, outfit = 0, face = 'happy', wave = 0, flip = false, walk = 0, flash = 0, look = 0 } = {}) {
  const o = OUTFITS[Math.max(0, Math.min(6, outfit | 0))];
  const bob = Math.sin(t * 4) * 1.5, step = Math.sin(t * 12) * walk;
  ctx.save(); if (flip) ctx.scale(-1, 1);
  // legs
  limb(ctx, -5, -12, -6 - step * 3, 0, 6, '#dfe8ee'); limb(ctx, 5, -12, 6 + step * 3, 0, 6, '#dfe8ee');
  ellipse(ctx, -7 - step * 3, 0, 5, 3, '#9aa8b4', 2); ellipse(ctx, 7 + step * 3, 0, 5, 3, '#9aa8b4', 2);
  ctx.translate(0, bob);
  // back arm
  limb2(ctx, 10, -26, 15, -12, 5, '#dfe8ee', -3);
  // torso + outfit
  body(ctx, 0, -22, 12, 12, '#f4f8fb');
  if (outfit >= 0) {
    ctx.save(); ctx.beginPath(); ctx.ellipse(0, -22, 12, 12, 0, 0, TAU); ctx.clip();
    ctx.fillStyle = o.cloak; ctx.fillRect(-14, -26, 28, 20);
    ctx.fillStyle = o.trim; ctx.fillRect(-14, -27, 28, 3);
    if (o.tie) { ctx.fillStyle = RED; ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(3, -16); ctx.lineTo(0, -12); ctx.lineTo(-3, -16); ctx.fill(); }
    if (o.armor) { ctx.fillStyle = shade(o.cloak, .3); ctx.fillRect(-10, -22, 20, 4); ctx.fillStyle = TEAL; ctx.beginPath(); ctx.arc(0, -17, 3, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, -22, 12, 12, 0, 0, TAU); outlined(ctx, null, 3);
  }
  ctx.fillStyle = TEAL; ctx.beginPath(); ctx.arc(-6, -24, 2, 0, TAU); ctx.fill();
  // front arm (waving)
  const wa = wave ? -2.2 + Math.sin(t * 10) * .45 * wave : 0;
  if (wave) { const hx = -11 + Math.cos(wa) * 13, hy = -26 + Math.sin(wa) * 13; limb2(ctx, -10, -26, hx, hy, 5, '#dfe8ee', 4); circle(ctx, hx, hy, 4.5, '#f4f8fb', 2.5); }
  else { limb2(ctx, -10, -26, -15, -12, 5, '#dfe8ee', 3); circle(ctx, -15, -11, 4, '#f4f8fb', 2.5); }
  // head
  const hy = -46;
  // antenna
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(3, hy - 13); ctx.quadraticCurveTo(6, hy - 22 + Math.sin(t * 6) * 1.5, 9, hy - 24); ctx.stroke();
  circle(ctx, 9, hy - 25, 3.2, Math.sin(t * 5) > 0 ? '#7dffef' : TEAL, 2);
  body(ctx, 0, hy, 15, 14, '#f4f8fb');
  // visor
  roundRect(ctx, -11, hy - 7, 22, 15, 7); outlined(ctx, '#173a44', 2.5);
  ctx.save(); ctx.translate(look * 2, 0);
  ctx.strokeStyle = '#7dffef'; ctx.fillStyle = '#7dffef'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  if (face === 'hurt') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5 - 2.5 * s, hy - 3); ctx.lineTo(s * 5 + 2.5 * s, hy); ctx.lineTo(s * 5 - 2.5 * s, hy + 3); ctx.stroke(); } }
  else if (face === 'shock') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 5, hy, 2.6, 0, TAU); ctx.stroke(); } }
  else { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5 - 3, hy + 1.5); ctx.lineTo(s * 5, hy - 2); ctx.lineTo(s * 5 + 3, hy + 1.5); ctx.stroke(); } }
  ctx.restore();
  // hat / helmet
  if (o.hat === 'top') { roundRect(ctx, -9, hy - 32, 18, 18, 2); outlined(ctx, '#2a2433', 2.5); ctx.fillStyle = RED; ctx.fillRect(-9, hy - 18, 18, 3); ellipse(ctx, 0, hy - 13, 15, 3.5, '#2a2433', 2.5); }
  if (o.helmet) { ctx.beginPath(); ctx.arc(0, hy, 19, 0, TAU); ctx.fillStyle = 'rgba(160,230,255,.18)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(0, hy, 15, -2.4, -1.6); ctx.stroke(); }
  if (outfit === 0) { // hood of the sack cloak
    ctx.beginPath(); ctx.moveTo(-16, hy + 2); ctx.quadraticCurveTo(-18, hy - 18, 0, hy - 17); ctx.quadraticCurveTo(18, hy - 18, 16, hy + 2); ctx.quadraticCurveTo(13, hy - 10, 0, hy - 11); ctx.quadraticCurveTo(-13, hy - 10, -16, hy + 2); outlined(ctx, o.cloak, 2.5);
  }
  ctx.restore();
}

// Fallback sprite for the player until the combat module registers its own.
if (!R.art.hugh) R.art.hugh = (ctx, e, t) => {
  const moving = Math.hypot(e.vx || 0, e.vy || 0) > 20;
  const flip = Math.cos(e.face || 0) < 0;
  ctx.save(); ctx.translate(0, -(e.z || 0));
  drawHugh(ctx, { t, outfit: e.outfit ?? (globalThis.G?.state?.age || 0), face: e.flash > 0 ? 'hurt' : 'happy', flip, walk: moving ? 1 : 0 });
  if (e.flash > 0) { ctx.globalAlpha = .6; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, -30, 18, 30, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
};

// ---------- small icons (HUD, menus) ----------
/** Generic weapon icon by id (fits ~size px, centered). */
export function weaponIcon(ctx, id = 'fists', size = 32, def) {
  const s = size / 32; ctx.save(); ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const type = def?.type;
  const steel = '#d6dde6', wood = '#9a6a3a';
  const blade = (len, w, col = steel, hilt = GOLD) => { ctx.save(); ctx.rotate(-Math.PI / 4); roundRect(ctx, -2.5, -4, 5, 14, 2); outlined(ctx, wood, 2); roundRect(ctx, -8, -6, 16, 4, 2); outlined(ctx, hilt, 2); ctx.beginPath(); ctx.moveTo(-w / 2, -6); ctx.lineTo(-w / 2, -6 - len); ctx.lineTo(0, -10 - len); ctx.lineTo(w / 2, -6 - len); ctx.lineTo(w / 2, -6); outlined(ctx, col, 2); ctx.restore(); };
  const gun = (len, h, col = '#5a5a6a', stock = wood, glow) => { ctx.save(); ctx.translate(-4, 2); roundRect(ctx, -10, -h / 2, len, h, 2); outlined(ctx, col, 2); ctx.beginPath(); ctx.moveTo(-6, h / 2); ctx.lineTo(-10, h / 2 + 9); ctx.lineTo(-4, h / 2 + 9); ctx.lineTo(0, h / 2); outlined(ctx, stock, 2); if (glow) { ctx.fillStyle = glow; ctx.fillRect(-6, -h / 2 + 2, len - 10, 2); } ctx.restore(); };
  switch (id) {
    case 'fists': default:
      if (type === 'ranged') { gun(24, 7); break; } if (type === 'throw') { circle(ctx, 0, 2, 9, '#6a6a6a', 2.5); break; }
      if (id !== 'fists' && type === 'melee') { blade(16, 6); break; }
      roundRect(ctx, -10, -8, 20, 16, 6); outlined(ctx, '#f4f8fb', 2.5); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-5 + i * 5, -8); ctx.lineTo(-5 + i * 5, -2); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke(); } break;
    case 'club': ctx.save(); ctx.rotate(-Math.PI / 4); ctx.beginPath(); ctx.moveTo(-3, 12); ctx.lineTo(-6, -10); ctx.quadraticCurveTo(0, -16, 6, -10); ctx.lineTo(3, 12); outlined(ctx, wood, 2.5); ctx.restore(); break;
    case 'rusty_sword': blade(18, 6, '#b88a5a'); break;
    case 'longsword': blade(22, 6); break;
    case 'rapier': blade(22, 3, steel, '#ffd27a'); break;
    case 'saber': blade(20, 6, '#e8eef4', '#c9a25a'); break;
    case 'energy_blade': blade(22, 6, '#7dffef', '#5a5a6a'); break;
    case 'warhammer': case 'gravity_hammer': ctx.save(); ctx.rotate(-Math.PI / 4); roundRect(ctx, -2, -8, 4, 22, 2); outlined(ctx, wood, 2); roundRect(ctx, -10, -15, 20, 10, 3); outlined(ctx, id === 'gravity_hammer' ? '#9a3ab8' : '#8a929c', 2.5); ctx.restore(); break;
    case 'sling': ctx.strokeStyle = '#8a6a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(0, 14, 12, -8); ctx.stroke(); circle(ctx, 0, 5, 4, '#9a9a9a', 2); break;
    case 'crossbow': ctx.beginPath(); ctx.moveTo(-12, -4); ctx.quadraticCurveTo(0, -14, 12, -4); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = wood; ctx.lineWidth = 3; ctx.stroke(); roundRect(ctx, -2, -8, 4, 20, 2); outlined(ctx, wood, 2); break;
    case 'flintlock': gun(22, 6, '#6a5a4a'); break;
    case 'blunderbuss': gun(24, 7, '#b08a4a'); ellipse(ctx, 13, 2, 3, 6, '#b08a4a', 2); break;
    case 'revolver': gun(20, 7, '#8a8a9a'); circle(ctx, -2, 2, 4, '#6a6a7a', 2); break;
    case 'shotgun': gun(28, 6, '#4a4a5a'); break;
    case 'rifle': gun(30, 5, '#3a4a3a'); break;
    case 'smg': gun(22, 8, '#3a3a4a', '#3a3a4a'); roundRect(ctx, -2, 6, 5, 9, 1); outlined(ctx, '#2a2a3a', 2); break;
    case 'laser_pistol': gun(20, 7, '#e8eef4', '#9aa8b4', '#ff5a6e'); break;
    case 'laser_rifle': gun(28, 7, '#e8eef4', '#9aa8b4', '#ff5a6e'); break;
    case 'plasma_cannon': gun(28, 10, '#5a3a8a', '#3a2a5a', '#c05aff'); break;
    case 'firepot': ellipse(ctx, 0, 3, 9, 9, '#b0603a', 2.5); ctx.fillStyle = '#ffb03a'; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.quadraticCurveTo(0, -18, 4, -6); ctx.fill(); break;
    case 'dynamite': for (const dx of [-5, 0, 5]) { roundRect(ctx, dx - 3, -8, 6, 18, 2); outlined(ctx, RED, 2); } ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(4, -14, 8, -12); ctx.stroke(); break;
    case 'grenade': ellipse(ctx, 0, 3, 8, 10, '#4a6a3a', 2.5); roundRect(ctx, -4, -10, 8, 5, 1); outlined(ctx, '#8a929c', 2); break;
  }
  ctx.restore();
}
/** Resource icon (gold coin, timber log, iron ingot, ...). */
export function resourceIcon(ctx, id, size = 18) {
  const s = size / 18; ctx.save(); ctx.scale(s, s);
  const col = R.resources[id]?.color || GOLD;
  switch (id) {
    case 'gold': ellipse(ctx, 0, 0, 8, 8, GOLD, 2); ctx.fillStyle = shade(GOLD, -.25); ctx.font = '900 10px Nunito'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('G', 0, .5); break;
    case 'timber': ctx.save(); ctx.rotate(-.3); roundRect(ctx, -9, -4, 18, 8, 4); outlined(ctx, '#a0703a', 2); ellipse(ctx, 8, 0, 3, 4, '#e0b070', 1.5); ctx.restore(); break;
    case 'iron': ctx.beginPath(); ctx.moveTo(-9, 5); ctx.lineTo(-6, -4); ctx.lineTo(6, -4); ctx.lineTo(9, 5); ctx.closePath(); outlined(ctx, '#9aa4b0', 2); break;
    case 'saltpeter': for (const [x, y] of [[-4, 2], [4, 2], [0, -4]]) { ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 4, y); ctx.closePath(); outlined(ctx, '#f0eadc', 1.5); } break;
    case 'coal': blob(ctx, 0, 0, 8, 7, '#3a3440', { lw: 2, seed: 3, wobble: .18 }); break;
    case 'oil': ctx.beginPath(); ctx.moveTo(0, -9); ctx.quadraticCurveTo(8, 1, 6, 4); ctx.arc(0, 3, 6, 0, Math.PI); ctx.quadraticCurveTo(-8, 1, 0, -9); outlined(ctx, '#2a2a3a', 2); ctx.fillStyle = '#6a6a8a'; ctx.beginPath(); ctx.arc(-2, 2, 1.6, 0, TAU); ctx.fill(); break;
    case 'silicon': roundRect(ctx, -7, -7, 14, 14, 2); outlined(ctx, '#7ad0e0', 2); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-10, i * 4); ctx.lineTo(-7, i * 4); ctx.moveTo(7, i * 4); ctx.lineTo(10, i * 4); ctx.stroke(); } break;
    case 'xenite': ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(6, -2); ctx.lineTo(3, 9); ctx.lineTo(-3, 9); ctx.lineTo(-6, -2); ctx.closePath(); outlined(ctx, '#c05aff', 2); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-1, -5, 2, 8); break;
    default: ellipse(ctx, 0, 0, 7, 7, col, 2);
  }
  ctx.restore();
}
export const kit = { INK, PAPER, GOLD, RED, TEAL, UIPURPLE, shade, mix, rgba, hexToRgb, outlined, roundRect, blobPath, blob, ellipse, circle, body, limb, limb2, starPath, star, eyes, dizzy, groundShadow, stickerText, cached, drawCached, drawHugh, weaponIcon, resourceIcon };
R.kit = kit; // also reachable without importing
