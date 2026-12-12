// Enemy drawing kit: chunky sticker-style primitives + reusable rigs (humanoid, quadruped, dragon).
// Every primitive fills with a flat colour and strokes with the current outline (ink, or the telegraph colour).
// Coordinates are local to the entity's feet, facing RIGHT (the caller flips for left-facing).
export const INK = '#1b1426';
const TAU = Math.PI * 2;
let FL = false, OUT = INK, OW = 3, SIL = null;
export const S = { get flash() { return FL; } };
export const col = c => SIL || (FL ? '#ffffff' : c);
export function setLook(flash, outline = INK, w = 3, sil = null) { FL = flash; OUT = outline; OW = w; SIL = sil; }
export const ease = k => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3;
export const lerp = (a, b, t) => a + (b - a) * t;
const stroke = ctx => { ctx.strokeStyle = OUT; ctx.lineWidth = OW; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); };

export function ell(ctx, x, y, rx, ry, fill, rot = 0, noStroke) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU);
  if (fill) { ctx.fillStyle = col(fill); ctx.fill(); } if (!noStroke) stroke(ctx);
}
export const circ = (ctx, x, y, r, fill, noStroke) => ell(ctx, x, y, r, r, fill, 0, noStroke);
export function rrect(ctx, x, y, w, h, r, fill, noStroke) {
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
  if (fill) { ctx.fillStyle = col(fill); ctx.fill(); } if (!noStroke) stroke(ctx);
}
export function poly(ctx, pts, fill, close = true, noStroke) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  if (close) ctx.closePath(); if (fill) { ctx.fillStyle = col(fill); ctx.fill(); } if (!noStroke) stroke(ctx);
}
// thick outlined line (stick, spear shaft, gun barrel)
export function bar(ctx, x1, y1, x2, y2, color, w = 4) {
  ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.strokeStyle = OUT; ctx.lineWidth = w + OW * 1.4; ctx.stroke();
  ctx.strokeStyle = col(color); ctx.lineWidth = w; ctx.stroke();
}
export function thin(ctx, x1, y1, x2, y2, color = INK, w = 2) { ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
export function arcLine(ctx, x, y, r, a0, a1, color = INK, w = 2) { ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }

// Big expressive eyes. mood: normal | mad | scared | hurt | dizzy | dead | sleepy | happy
export function eyes(ctx, x, y, o = {}) {
  const r = o.r || 4, gap = o.gap ?? 7, mood = o.mood || 'normal', lx = o.look ?? 1.2, ly = o.lookY ?? 0;
  for (let i = 0; i < 2; i++) {
    const ex = x + (i ? gap / 2 : -gap / 2), er = i ? r : r * .9; // far eye slightly smaller (3/4 view)
    if (mood === 'dead') { thin(ctx, ex - er * .7, y - er * .7, ex + er * .7, y + er * .7, INK, 2.4); thin(ctx, ex + er * .7, y - er * .7, ex - er * .7, y + er * .7, INK, 2.4); continue; }
    if (mood === 'hurt') { thin(ctx, ex - er * .8, y - er * .6, ex + er * .5, y, INK, 2.4); thin(ctx, ex + er * .5, y, ex - er * .8, y + er * .6, INK, 2.4); continue; }
    if (mood === 'sleepy') { thin(ctx, ex - er * .8, y + 1, ex + er * .8, y + 1, INK, 2.2); continue; }
    if (mood === 'happy') { arcLine(ctx, ex, y + 2, er * .8, Math.PI * 1.1, Math.PI * 1.9, INK, 2.4); continue; }
    ell(ctx, ex, y, er, er * 1.15, o.white || '#fff', 0);
    if (mood === 'dizzy') { ctx.save(); ctx.translate(ex, y); ctx.rotate(performance.now() / 120); arcLine(ctx, 0, 0, er * .55, 0, 4.5, INK, 1.6); ctx.restore(); continue; }
    const pr = er * (mood === 'scared' ? .35 : .55);
    ctx.beginPath(); ctx.arc(ex + lx * er * .35, y + ly * er * .3, pr, 0, TAU); ctx.fillStyle = o.pupil || INK; ctx.fill();
    if (!FL) { ctx.beginPath(); ctx.arc(ex + lx * er * .35 - pr * .35, y - pr * .4, pr * .35, 0, TAU); ctx.fillStyle = '#fff'; ctx.fill(); }
  }
  if (mood === 'mad' || o.brows) { // angry brows slant down toward the nose
    thin(ctx, x - gap / 2 - r, y - r * 1.5, x - gap / 2 + r * .9, y - r * .8, INK, 2.6);
    thin(ctx, x + gap / 2 + r * 1.1, y - r * 1.5, x + gap / 2 - r * .7, y - r * .8, INK, 2.6);
  } else if (mood === 'scared') {
    thin(ctx, x - gap / 2 - r, y - r * 1.3, x - gap / 2 + r * .8, y - r * 1.9, INK, 2.2);
    thin(ctx, x + gap / 2 + r, y - r * 1.3, x + gap / 2 - r * .8, y - r * 1.9, INK, 2.2);
  }
}
export function moodOf(P) { return P.dead ? 'dead' : P.stag ? 'dizzy' : P.hurt ? 'hurt' : P.fleeing ? 'scared' : P.tele || P.pose === 'strike' || P.alert ? 'mad' : P.sleep ? 'sleepy' : 'normal'; }
export function mouth(ctx, x, y, P, w = 5) {
  if (P.dead) { thin(ctx, x - w / 2, y, x + w / 2, y + 1, INK, 2); return; }
  if (P.tele || P.pose === 'strike' || P.fleeing || P.stag) { ell(ctx, x, y + 1, w * .45, w * .5, '#5a1a2a'); return; }
  arcLine(ctx, x, y - 2, w * .5, .3, Math.PI - .3, INK, 2);
}
export function mustache(ctx, x, y, color = '#3a2418', s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  poly(ctx, [0, 0, -4, -2, -9, 1, -11, -2, -8, 4, -3, 3, 0, 2, 3, 3, 8, 4, 11, -2, 9, 1, 4, -2], color); ctx.restore();
}
export function stars(ctx, x, y, t, n = 3, r = 12) {
  for (let i = 0; i < n; i++) {
    const a = t * 5 + i * TAU / n, sx = x + Math.cos(a) * r, sy = y + Math.sin(a) * r * .35;
    star(ctx, sx, sy, 4.5, '#ffe14d');
  }
}
export function star(ctx, x, y, r, fill, pts = 5) {
  ctx.beginPath(); for (let i = 0; i < pts * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pts, rr = i % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.stroke();
}
export function glint(ctx, x, y, r, color = '#fff') {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r); ctx.fill(); ctx.restore();
}

// ---------- weapon angle schedule shared by rigs ----------
// returns { a (radians, local), ext (px forward extension of the hand), swoosh:[a0,a1]|null }
export function armPose(P, rest = -.7) {
  const k = P.k, ap = P.atkPose || 'swing', aim = P.aim;
  let a = rest + Math.sin(P.t * 3) * .05, ext = 0, sw = null;
  if (P.pose === 'windup') {
    const e = ease(k);
    if (ap === 'swing') a = lerp(rest, -2.5, e);
    else if (ap === 'overhead' || ap === 'slam') a = lerp(rest, -2.95, e);
    else if (ap === 'thrust') { a = lerp(rest, aim, e); ext = -9 * e; }
    else if (ap === 'throw') a = lerp(rest, -2.7, e);
    else if (ap === 'aim' || ap === 'shoot') a = aim;
    else if (ap === 'spin') a = rest + k * 8;
    else a = lerp(rest, -1.5, e);
  } else if (P.pose === 'strike') {
    const e = ease(Math.min(1, k * 2.2));
    if (ap === 'swing') { a = lerp(-2.5, 1.1, e); sw = [-2.5, a]; }
    else if (ap === 'overhead' || ap === 'slam') { a = lerp(-2.95, 1.35, e); sw = [-2.95, a]; }
    else if (ap === 'thrust') { a = aim; ext = lerp(-9, 15, e); }
    else if (ap === 'throw') a = lerp(-2.7, .6, e);
    else if (ap === 'aim' || ap === 'shoot') { a = aim - Math.max(0, .25 - P.k2 * 2.5) ; ext = -Math.max(0, 3 - P.k2 * 30); }
    else if (ap === 'spin') { a = P.t * 22; sw = [a - 2.5, a]; }
    else a = lerp(-1.5, .8, e);
  } else if (P.pose === 'recover') {
    const end = ap === 'swing' ? 1.1 : ap === 'overhead' || ap === 'slam' ? 1.35 : ap === 'throw' ? .6 : ap === 'thrust' ? aim : ap === 'aim' || ap === 'shoot' ? aim : .8;
    a = lerp(end, rest, ease(k)); if (ap === 'thrust') ext = lerp(15, 0, ease(k));
  } else if (P.pose === 'aim') a = aim;
  else if (P.pose === 'reload') a = 1.0 + Math.sin(P.t * 18) * .15;
  else if (P.pose === 'stagger') a = rest + Math.sin(P.t * 14) * .9;
  else if (P.pose === 'dead') a = 1.4;
  return { a, ext, sw };
}
export function swoosh(ctx, x, y, r, a0, a1, color = '#fff') {
  if (FL) return; if (Math.abs(a1 - a0) < .2) return;
  ctx.save(); ctx.globalAlpha *= .3; ctx.beginPath(); const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  ctx.arc(x, y, r, lo, hi); ctx.arc(x, y, r * .62, hi, lo, true); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}

// ---------- HUMANOID RIG ----------
// L: { skin, body, body2, legs, boots, headR, torsoW, torsoH, rest, weapon(ctx,P), offhand(ctx,P), hat(ctx,P,hx,hy), face(ctx,P,hx,hy),
//      noEyes, eyeR, back(ctx,P) (drawn behind torso: capes, packs), swoosh colour, belly, handColor }
export function human(ctx, P, L) {
  const tw = L.torsoW || 22, th = L.torsoH || 20, hr = L.headR || 11;
  const walk = P.walk, bob = P.bob;
  // body lean per pose
  let lean = 0, dx = 0, squash = 1;
  if (P.pose === 'windup') { lean = -.13 * ease(P.k); dx = -2 * ease(P.k); squash = 1 - .06 * ease(P.k); }
  else if (P.pose === 'strike') { lean = .16; dx = 3; }
  else if (P.pose === 'recover') { lean = .1 * (1 - P.k); dx = 2 * (1 - P.k); }
  else if (P.pose === 'stagger') { lean = Math.sin(P.t * 11) * .2; }
  else if (P.pose === 'reload') { lean = .05; }
  if (P.fleeing) lean = -.15;
  // legs
  const legY = -2, lift = Math.abs(walk) * 3;
  const legC = L.legs || '#5a4a6a', bootC = L.boots || '#3a2a30';
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, lx = s * 5 + walk * s * 4;
    rrect(ctx, lx - 4, -13 - (s === Math.sign(walk) ? lift : 0), 8, 12, 3, legC);
    ell(ctx, lx + 2, legY - (s === Math.sign(walk) ? lift : 0), 5.5, 3.5, bootC);
  }
  ctx.save(); ctx.translate(dx, -11 + bob * .5); ctx.rotate(lean); ctx.scale(1, squash);
  const ap = armPose(P, L.rest);
  // back hand
  const bhx = -tw / 2 + 1 - walk * 3, bhy = -th / 2 - 1 + (P.pose === 'stagger' ? Math.sin(P.t * 13) * 5 : 0);
  if (!L.noBackHand) circ(ctx, bhx, bhy, 4.2, L.handColor || L.skin);
  L.back?.(ctx, P, tw, th);
  // torso
  rrect(ctx, -tw / 2, -th, tw, th, Math.min(8, tw / 3), L.body || '#8a6a4a');
  if (L.body2) { ctx.save(); ctx.beginPath(); ctx.roundRect(-tw / 2, -th, tw, th, Math.min(8, tw / 3)); ctx.clip(); ctx.fillStyle = col(L.body2); ctx.fillRect(-tw / 2, -th * .32, tw, th * .32); ctx.restore(); rrect(ctx, -tw / 2, -th, tw, th, Math.min(8, tw / 3), null); }
  L.torso?.(ctx, P, tw, th);
  // head
  const hx = 2, hy = -th - hr + 3 + bob * .5;
  L.behindHead?.(ctx, P, hx, hy);
  if (!L.noHead) circ(ctx, hx, hy, hr, L.skin || '#f0c8a0');
  if (!L.noEyes) eyes(ctx, hx + hr * .35, hy - 1, { r: L.eyeR || 3.8, gap: hr * .72, mood: moodOf(P), look: 1 });
  L.face?.(ctx, P, hx, hy, hr);
  L.hat?.(ctx, P, hx, hy, hr);
  // offhand (shield etc.) sits in front of torso
  L.offhand?.(ctx, P, tw, th);
  // weapon hand
  const shx = 3, shy = -th + 7;
  const hx2 = shx + Math.cos(ap.a) * (8 + ap.ext) * (L.reach || 1), hy2 = shy + Math.sin(ap.a) * 8 + (ap.ext > 0 ? 0 : 0);
  if (ap.sw && L.weapon && P.k < .6) swoosh(ctx, shx, shy, L.swooshR || 34, ap.sw[0], ap.sw[1], L.swooshColor || '#fff');
  ctx.save(); ctx.translate(hx2, hy2); ctx.rotate(ap.a); L.weapon?.(ctx, P); ctx.restore();
  circ(ctx, hx2, hy2, 4.4, L.handColor || L.skin || '#f0c8a0');
  L.front?.(ctx, P, tw, th);
  ctx.restore();
  return { headX: hx + dx, headY: hy - 11 };
}

// ---------- QUADRUPED RIG (wolves, dogs) ----------
// L: { fur, fur2, belly, size, ear, snout, collar, tail }
export function beast(ctx, P, L) {
  const s = L.size || 1, run = P.walk, bob = P.bob * .6;
  let stretch = 1, crouch = 0, up = 0;
  if (P.pose === 'windup') { crouch = 4 * ease(P.k); stretch = .9; }
  else if (P.pose === 'strike') { stretch = 1.25; up = 3; }
  else if (P.pose === 'stagger') crouch = Math.sin(P.t * 12) * 2;
  ctx.save(); ctx.scale(s, s);
  // legs
  const legs = [[-11, 1], [-6, -1], [7, 1], [12, -1]];
  legs.forEach(([lx, ph], i) => { const sw = Math.sin(P.t * 16 + i * 1.7) * 4 * Math.min(1, Math.abs(run) * 3 + (P.pose === 'strike' ? 1 : 0)); rrect(ctx, lx * stretch + sw - 2.5, -10 + crouch * .5, 5.5, 10 - crouch * .5, 2.5, i % 2 ? L.fur2 || L.fur : L.fur); });
  // tail
  const tw = Math.sin(P.t * (P.tele ? 20 : 6)) * .4;
  ctx.save(); ctx.translate(-15 * stretch, -16 + crouch); ctx.rotate(-.9 + tw + (P.fleeing ? 1.2 : 0)); ell(ctx, -6, 0, 9, 4, L.fur2 || L.fur); ctx.restore();
  // body
  ell(ctx, 0, -15 + crouch - up + bob, 17 * stretch, 9.5, L.fur);
  if (L.belly) ell(ctx, 2, -11 + crouch - up + bob, 10 * stretch, 4, L.belly, 0, true);
  if (P.tele && !FL) { // raised hackles
    ctx.fillStyle = col(L.fur2 || L.fur); for (let i = 0; i < 4; i++) poly(ctx, [-8 + i * 5, -23 + crouch, -6 + i * 5, -29 + crouch - (i % 2) * 2, -4 + i * 5, -23 + crouch], L.fur2 || L.fur);
  }
  L.collar?.(ctx, P, crouch);
  // head
  const hx = 16 * stretch, hy = -22 + crouch * 1.2 - up + bob;
  ctx.save(); ctx.translate(hx, hy); if (P.pose === 'strike') ctx.rotate(.15);
  poly(ctx, [-3, -6, -1, -16, 5, -8], L.fur2 || L.fur); // ear
  circ(ctx, 0, 0, 9, L.fur);
  const open = P.pose === 'strike' || P.tele ? 4 : 0;
  ell(ctx, 9, 3 + open * .3, 8, 4.5, L.snout || L.fur);
  if (open) { ell(ctx, 9, 7, 6, open * .7, '#5a1a2a'); poly(ctx, [6, 4, 7, 7, 8, 4], '#fff'); poly(ctx, [10, 4, 11, 7, 12, 4], '#fff'); }
  circ(ctx, 16, 1.5, 2.3, INK, true);
  eyes(ctx, 3, -3, { r: 3.4, gap: 6, mood: moodOf(P) });
  ctx.restore();
  ctx.restore();
  return { headX: hx * s, headY: (hy - 14) * s };
}

// ---------- DRAGON RIG (whelp, wyvern) ----------
// L: { skin, skin2, belly, wing, horn, size }
export function dragon(ctx, P, L) {
  const s = L.size || 1, flap = Math.sin(P.t * (L.flapRate || 9));
  ctx.save(); ctx.scale(s, s);
  let rear = 0, neck = 0;
  if (P.pose === 'windup') { rear = 4 * ease(P.k); neck = -.35 * ease(P.k); }
  else if (P.pose === 'strike') { neck = .25; }
  else if (P.pose === 'stagger') neck = Math.sin(P.t * 10) * .3;
  // back wing
  ctx.save(); ctx.translate(-3, -26 - rear); ctx.rotate(-.5 - flap * .5); poly(ctx, [0, 0, -10, -22, -24, -18, -30, -4, -18, 0], L.wing2 || L.wing); ctx.restore();
  // tail
  ctx.beginPath(); ctx.moveTo(-10, -12); ctx.quadraticCurveTo(-28, -8 + Math.sin(P.t * 3) * 4, -34, -18 + Math.sin(P.t * 3 + 1) * 5);
  ctx.lineWidth = 9 + OW * 1.4; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 9; ctx.strokeStyle = col(L.skin); ctx.stroke();
  poly(ctx, [-34, -18 + Math.sin(P.t * 3 + 1) * 5 - 6, -42, -20 + Math.sin(P.t * 3 + 1) * 5, -34, -18 + Math.sin(P.t * 3 + 1) * 5 + 5], L.skin2);
  // legs
  for (let i = 0; i < 2; i++) rrect(ctx, -6 + i * 10 + P.walk * (i ? 3 : -3), -11, 7, 11, 3, i ? L.skin : L.skin2);
  // body
  ell(ctx, 0, -18 - rear, 15, 12, L.skin);
  ell(ctx, 4, -14 - rear, 9, 7, L.belly, 0, true);
  // spines
  for (let i = 0; i < 3; i++) poly(ctx, [-9 + i * 6, -28 - rear, -6 + i * 6, -35 - rear, -3 + i * 6, -28 - rear], L.skin2);
  // neck + head
  ctx.save(); ctx.translate(9, -24 - rear); ctx.rotate(neck);
  rrect(ctx, -2, -14, 9, 16, 4, L.skin);
  const hx = 8, hy = -16, open = P.pose === 'strike' || P.breath ? 6 : P.tele ? 3 : 0;
  poly(ctx, [hx - 6, hy - 8, hx - 11, hy - 17, hx - 3, hy - 10], L.horn || '#fff4dc');
  ell(ctx, hx, hy, 11, 9, L.skin);
  // jaw
  ctx.save(); ctx.translate(hx + 4, hy + 3); ctx.rotate(open * .06); rrect(ctx, 0, -1, 13, 5, 2.5, L.skin2); ctx.restore();
  rrect(ctx, hx + 3, hy - 4 - open * .3, 14, 7, 3.5, L.skin);
  if (open) { ell(ctx, hx + 12, hy + 3, 5, open * .5, '#ff8a2a', 0, true); }
  circ(ctx, hx + 14, hy - 2 - open * .3, 1.4, INK, true);
  eyes(ctx, hx + 1, hy - 3, { r: 3.6, gap: 6, mood: moodOf(P) });
  ctx.restore();
  // front wing
  ctx.save(); ctx.translate(-1, -24 - rear); ctx.rotate(-.2 - flap * .6); poly(ctx, [0, 0, -6, -24, -20, -26, -32, -12, -22, -4, -10, 2], L.wing);
  thin(ctx, -6, -24, -10, 1, INK, 1.6); thin(ctx, -20, -26, -16, 0, INK, 1.6); ctx.restore();
  ctx.restore();
  return { headX: (17) * s, headY: (-58) * s };
}
