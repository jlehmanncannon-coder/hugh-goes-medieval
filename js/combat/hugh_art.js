// HU-9 "Hugh": sleek white/teal android with a round visor of emoticon eyes, an antenna,
// and an age-appropriate disguise (sack cloak → tabard → doublet → waistcoat+top hat → suit → spacesuit → power armor).
// Sprite key 'hugh'. Drawn around the feet (0,0); flips to face left; weapon rotates to the aim/swing angle.
import { R } from '../core/registry.js';
import { clamp, lerp, TAU } from '../core/math.js';
import { drawWeapon, OFFHAND, TIP } from './weapon_art.js';

const INK = '#1b1426', TEAL = '#2ec4b6', GLOW = '#7ff6ff', WHITE = '#f4f8fc', SHADE = '#c6d2e0';
let WF = false; // white flash
const c = col => WF ? '#ffffff' : col;
function fs(ctx, fill, lw = 2.6) { ctx.fillStyle = c(fill); ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function circ(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); }
function shadeClip(ctx, pathFn, fill, shade, sx = 4, sy = 5) { // filled shape with a darker lower-right crescent, then outline
  if (WF) { pathFn(); ctx.fillStyle = '#fff'; ctx.fill(); }
  else { ctx.save(); pathFn(); ctx.clip(); ctx.fillStyle = shade; ctx.fillRect(-60, -110, 120, 150); ctx.translate(-sx, -sy); pathFn(); ctx.fillStyle = fill; ctx.fill(); ctx.restore(); }
  pathFn(); ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke();
}

// ---------- outfits ----------
const OUTFIT = [
  { arm: '#9a7a4a', armS: '#7a5a32' },  // 0 sack cloak
  { arm: '#9aa4b0', armS: '#7a8490' },  // 1 tabard + chainmail
  { arm: '#b8364c', armS: '#8a2438' },  // 2 doublet
  { arm: '#fff4dc', armS: '#d8ccb0' },  // 3 shirt sleeves + waistcoat
  { arm: '#33364a', armS: '#22243a' },  // 4 suit
  { arm: '#f0f0f0', armS: '#c8ccd4' },  // 5 spacesuit
  { arm: '#2a3a4a', armS: '#1a2a38' },  // 6 power armor
];

function drawTorso(ctx, o, t, e) {
  const tor = () => rr(ctx, -10, -28, 20, 19, 7);
  if (o === 5) { // bulky spacesuit
    shadeClip(ctx, () => rr(ctx, -12, -29, 24, 21, 8), '#f0f0f0', '#c8ccd4');
    ctx.fillStyle = c('#ff8a2e'); ctx.fillRect(-11, -16, 22, 3);
    rr(ctx, 1, -25, 8, 7, 2); fs(ctx, '#4a5262', 2); if (!WF) { ctx.fillStyle = Math.sin(t * 5) > 0 ? '#ffec5c' : '#e0364c'; circ(ctx, 3.5, -21.5, 1.2); ctx.fill(); ctx.fillStyle = '#7ff6ff'; circ(ctx, 6.5, -21.5, 1.2); ctx.fill(); }
    return;
  }
  if (o === 6) { // power armor
    shadeClip(ctx, () => rr(ctx, -12, -30, 24, 22, 6), '#2a3a4a', '#1a2a38');
    ctx.strokeStyle = c(TEAL); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.moveTo(0, -29); ctx.lineTo(0, -24); ctx.stroke();
    const p = .6 + Math.sin(t * 4) * .4; if (!WF) { ctx.fillStyle = `rgba(127,246,255,${.35 * p})`; circ(ctx, 2, -20, 8); ctx.fill(); }
    circ(ctx, 2, -20, 4.5); fs(ctx, GLOW, 2); if (!WF) { ctx.fillStyle = '#fff'; circ(ctx, 1, -21, 1.6); ctx.fill(); }
    rr(ctx, -10, -11, 20, 4, 2); fs(ctx, '#ffc53d', 2);
    return;
  }
  // base robot torso
  shadeClip(ctx, tor, WHITE, SHADE);
  if (o === 0) { // sack cloak with an opening at the front
    ctx.beginPath(); ctx.moveTo(-12, -27); ctx.quadraticCurveTo(-15, -14, -14, -6);
    for (let x = -14; x < 2; x += 4) ctx.lineTo(x + 2, -4 - ((x / 4) & 1) * 2.5);
    ctx.lineTo(3, -6); ctx.quadraticCurveTo(2, -18, 4, -28); ctx.quadraticCurveTo(-4, -31, -12, -27); ctx.closePath(); fs(ctx, '#9a7a4a');
    ctx.beginPath(); ctx.moveTo(9, -27); ctx.quadraticCurveTo(13, -16, 12, -6); ctx.lineTo(9, -5); ctx.quadraticCurveTo(10, -16, 7, -27); ctx.closePath(); fs(ctx, '#8a6a3c', 2);
    ctx.fillStyle = c(TEAL); circ(ctx, 5.5, -20, 2); ctx.fill();
    rr(ctx, -9, -20, 6, 6, 1); fs(ctx, '#b89a62', 1.6); if (!WF) { ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); for (const y of [-19, -17, -15]) { ctx.moveTo(-10, y); ctx.lineTo(-8, y); } ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-13, -14); ctx.quadraticCurveTo(0, -11, 12, -14); ctx.stroke(); ctx.strokeStyle = c('#d8c088'); ctx.lineWidth = 2; ctx.stroke();
    return;
  }
  if (o === 1) { // chainmail + tabard with Hugh's smiley crest
    shadeClip(ctx, tor, '#9aa4b0', '#7a8490');
    if (!WF) { ctx.fillStyle = 'rgba(27,20,38,.35)'; for (let y = -26; y < -10; y += 3) for (let x = -8 + (y & 1) * 1.5; x < 9; x += 3) ctx.fillRect(x, y, 1.2, 1.2); }
    ctx.beginPath(); ctx.moveTo(-6, -27); ctx.lineTo(8, -27); ctx.lineTo(9, -5); ctx.lineTo(1, -2); ctx.lineTo(-7, -5); ctx.closePath(); fs(ctx, '#3a5ab8');
    ctx.strokeStyle = c('#ffc53d'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-5, -25); ctx.lineTo(7, -25); ctx.lineTo(8, -6.5); ctx.lineTo(1, -3.8); ctx.lineTo(-6, -6.5); ctx.closePath(); ctx.stroke();
    circ(ctx, 1.5, -17, 4.2); fs(ctx, '#ffc53d', 1.8); if (!WF) { ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-.6, -17.5); ctx.lineTo(.2, -18.6); ctx.lineTo(1, -17.5); ctx.moveTo(2.2, -17.5); ctx.lineTo(3, -18.6); ctx.lineTo(3.8, -17.5); ctx.moveTo(-.4, -15.6); ctx.quadraticCurveTo(1.5, -13.8, 3.6, -15.6); ctx.stroke(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-10, -11); ctx.lineTo(10, -11); ctx.stroke(); ctx.strokeStyle = c('#6b4a2b'); ctx.lineWidth = 2; ctx.stroke();
    return;
  }
  if (o === 2) { // doublet
    shadeClip(ctx, tor, '#b8364c', '#8a2438');
    if (!WF) { ctx.strokeStyle = 'rgba(255,197,61,.8)'; ctx.lineWidth = 1.2; for (const x of [-6, -2]) { ctx.beginPath(); ctx.moveTo(x, -26); ctx.lineTo(x, -11); ctx.stroke(); } }
    ctx.fillStyle = c('#ffc53d'); for (let y = -24; y <= -12; y += 4) { circ(ctx, 5, y, 1.4); ctx.fill(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-10, -11); ctx.lineTo(10, -11); ctx.stroke(); ctx.strokeStyle = c('#2a2140'); ctx.lineWidth = 2; ctx.stroke();
    return;
  }
  if (o === 3) { // shirt + green waistcoat + bowtie
    shadeClip(ctx, tor, '#fff4dc', '#d8ccb0');
    ctx.beginPath(); ctx.moveTo(-10, -26); ctx.lineTo(-1, -26); ctx.lineTo(4, -16); ctx.lineTo(8, -26); ctx.lineTo(10, -24); ctx.lineTo(10, -10); ctx.quadraticCurveTo(0, -7, -10, -10); ctx.closePath(); fs(ctx, '#2f7a4a', 2.2);
    ctx.fillStyle = c('#ffc53d'); for (const y of [-14, -11]) { circ(ctx, 4, y, 1.2); ctx.fill(); }
    ctx.strokeStyle = c('#ffc53d'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(4, -13); ctx.quadraticCurveTo(7, -10, 9, -13); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(4, -27); ctx.lineTo(0, -29.5); ctx.lineTo(0, -24.5); ctx.closePath(); ctx.moveTo(4, -27); ctx.lineTo(8, -29.5); ctx.lineTo(8, -24.5); ctx.closePath(); fs(ctx, '#e0364c', 1.6);
    return;
  }
  if (o === 4) { // suit
    shadeClip(ctx, tor, '#33364a', '#22243a');
    ctx.beginPath(); ctx.moveTo(-1, -28); ctx.lineTo(9, -28); ctx.lineTo(4, -15); ctx.closePath(); fs(ctx, '#fff4dc', 1.8);
    ctx.beginPath(); ctx.moveTo(4, -26); ctx.lineTo(2.5, -23); ctx.lineTo(4, -15); ctx.lineTo(5.5, -23); ctx.closePath(); fs(ctx, '#e0364c', 1.5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-1, -28); ctx.lineTo(3, -18); ctx.moveTo(9, -28); ctx.lineTo(5, -18); ctx.stroke();
    ctx.fillStyle = c(TEAL); ctx.fillRect(-7, -22, 4, 2);
    return;
  }
}
function drawHeadwear(ctx, o, t, e, back) {
  if (o === 1) { // kettle helmet with the antenna poking through
    ctx.beginPath(); ctx.ellipse(0, -44, 17, 5, 0, 0, TAU); fs(ctx, '#8a94a0', 2.2);
    ctx.beginPath(); ctx.ellipse(0, -46, 11, 7.5, 0, Math.PI, TAU); ctx.closePath(); fs(ctx, '#9aa4b0', 2.2);
  } else if (o === 2) { // beret + feather
    ctx.beginPath(); ctx.moveTo(-6, -47); ctx.quadraticCurveTo(-18, -50, -10, -54); ctx.quadraticCurveTo(-14, -60, -4, -60); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-2, -48, 13, 5.5, -.15, 0, TAU); fs(ctx, '#4a2a6a', 2.2);
    ctx.beginPath(); ctx.moveTo(-8, -50); ctx.quadraticCurveTo(-20, -56, -16, -66); ctx.quadraticCurveTo(-10, -58, -6, -51); ctx.closePath(); fs(ctx, '#fff4dc', 1.8);
    if (!WF) { ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-7, -51); ctx.quadraticCurveTo(-15, -57, -15.5, -64); ctx.stroke(); }
  } else if (o === 3) { // top hat
    ctx.beginPath(); ctx.ellipse(-1, -47, 15, 4.5, -.08, 0, TAU); fs(ctx, '#2a2140', 2.2);
    rr(ctx, -9, -66, 16, 20, 3); fs(ctx, '#2a2140', 2.2); ctx.fillStyle = c('#e0364c'); ctx.fillRect(-8.5, -52, 15, 3.5);
    if (!WF) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(-7, -64, 3, 11); }
  } else if (o === 6) { // armor crest
    ctx.beginPath(); ctx.moveTo(-3, -48); ctx.quadraticCurveTo(0, -60, 8, -58); ctx.quadraticCurveTo(4, -52, 4, -47); ctx.closePath(); fs(ctx, TEAL, 2);
  }
}

// ---------- eyes ----------
function eyes(ctx, kind, x, y, t, sep = 7) {
  if (WF) return;
  const L = x - sep / 2, Rr = x + sep / 2;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const glowPass = draw => { ctx.strokeStyle = 'rgba(127,246,255,.35)'; ctx.fillStyle = 'rgba(127,246,255,.35)'; ctx.lineWidth = 4; draw(true); ctx.strokeStyle = GLOW; ctx.fillStyle = GLOW; ctx.lineWidth = 1.9; draw(false); };
  const red = kind === 'hurt' || kind === 'dead';
  const P = {
    happy: () => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.moveTo(ex - 2.2, y + 1); ctx.lineTo(ex, y - 1.6); ctx.lineTo(ex + 2.2, y + 1); ctx.stroke(); } },
    blink: () => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.moveTo(ex - 2, y); ctx.lineTo(ex + 2, y); ctx.stroke(); } },
    hurt: () => { ctx.beginPath(); ctx.moveTo(L - 2, y - 2); ctx.lineTo(L + 1.6, y); ctx.lineTo(L - 2, y + 2); ctx.moveTo(Rr + 2, y - 2); ctx.lineTo(Rr - 1.6, y); ctx.lineTo(Rr + 2, y + 2); ctx.stroke(); },
    oo: (g) => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.arc(ex, y, 1.9, 0, TAU); ctx.stroke(); } },
    wide: (g) => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.arc(ex, y, 2.4, 0, TAU); g ? ctx.stroke() : ctx.fill(); } },
    smug: () => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.moveTo(ex - 2.2, y - .8); ctx.lineTo(ex + 2.2, y - .8); ctx.lineTo(ex + 2.2, y + .9); ctx.stroke(); ctx.beginPath(); ctx.arc(ex - .2, y + 1.2, .9, 0, TAU); ctx.fill(); } },
    dead: () => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.moveTo(ex - 1.8, y - 1.8); ctx.lineTo(ex + 1.8, y + 1.8); ctx.moveTo(ex + 1.8, y - 1.8); ctx.lineTo(ex - 1.8, y + 1.8); ctx.stroke(); } },
    tired: () => { for (const ex of [L, Rr]) { ctx.beginPath(); ctx.moveTo(ex - 2, y + .6); ctx.lineTo(ex + 2, y + .6); ctx.stroke(); } },
    focus: () => { ctx.beginPath(); ctx.moveTo(L - 2, y); ctx.lineTo(L + 2, y); ctx.stroke(); ctx.beginPath(); ctx.arc(Rr, y, 2, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(Rr, y, .7, 0, TAU); ctx.fill(); },
    angry: () => { for (const [ex, s] of [[L, 1], [Rr, -1]]) { ctx.beginPath(); ctx.arc(ex, y + .6, 1.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(ex - 2.2 * s, y - 2.6); ctx.lineTo(ex + 1.8 * s, y - 1.2); ctx.stroke(); } },
    worried: () => { for (const [ex, s] of [[L, 1], [Rr, -1]]) { ctx.beginPath(); ctx.arc(ex, y + .6, 1.3, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(ex - 2 * s, y - 1.4); ctx.lineTo(ex + 1.8 * s, y - 2.8); ctx.stroke(); } },
  };
  const f = P[kind] || P.happy;
  if (red) { ctx.strokeStyle = 'rgba(255,90,110,.4)'; ctx.fillStyle = ctx.strokeStyle; ctx.lineWidth = 4; f(true); ctx.strokeStyle = '#ff6b7d'; ctx.fillStyle = '#ff6b7d'; ctx.lineWidth = 1.9; f(false); }
  else glowPass(f);
}
function mouth(ctx, kind, x, y) {
  if (WF || !kind) return;
  ctx.strokeStyle = GLOW; ctx.fillStyle = GLOW; ctx.lineWidth = 1.5; ctx.lineCap = 'round';
  if (kind === 'o') { ctx.beginPath(); ctx.arc(x, y, 1.4, 0, TAU); ctx.stroke(); }
  else if (kind === 'smile') { ctx.beginPath(); ctx.arc(x, y - 1.5, 2.4, .3, Math.PI - .3); ctx.stroke(); }
  else if (kind === 'flat') { ctx.beginPath(); ctx.moveTo(x - 1.8, y); ctx.lineTo(x + 1.8, y); ctx.stroke(); }
  else if (kind === 'wavy') { ctx.strokeStyle = '#ff6b7d'; ctx.beginPath(); ctx.moveTo(x - 2.5, y); ctx.lineTo(x - 1.2, y - 1); ctx.lineTo(x, y); ctx.lineTo(x + 1.2, y - 1); ctx.lineTo(x + 2.5, y); ctx.stroke(); }
}

function emote(e, t) {
  const s = e.state;
  if (e.dying) return ['dead', 'wavy'];
  if (s === 'hurt' || s === 'stagger' || e.hurtFlash > .3) return ['hurt', 'wavy'];
  if (e.parryFlash > 0) return ['wide', 'o'];
  if (s === 'roll') return ['oo', 'o'];
  if (s === 'charge' || e.charging) return ['smug', 'flat'];
  if (s === 'heal') return e.stateT > .3 ? ['happy', 'o'] : ['oo', null];
  if (s === 'healEmpty') return ['worried', 'flat'];
  if (s === 'riposte') return ['angry', 'smile'];
  if (s === 'attack' || s === 'fan') return ['angry', null];
  if (e.blocking) return ['angry', 'flat'];
  if (e.aiming || e.throwAim) return ['focus', null];
  if (e.exhausted) return ['tired', 'o'];
  if (e.hp < e.maxHp * .3) return ['worried', 'flat'];
  // idle blink every ~3.5s
  if ((t + (e.id || 0)) % 3.6 < .12) return ['blink', 'smile'];
  return ['happy', 'smile'];
}

// ---------- weapon pose ----------
const REST = { club: -2.2, warhammer: -2.3, gravity_hammer: -2.3, fists: .6, firepot: -.4, dynamite: -.4, grenade: -.4 };
function weaponPose(e, t, sx) {
  const d = e.weapon || { id: 'fists', type: 'melee' }; const s = e.state;
  const loc = a => sx > 0 ? a : Math.PI - a; // local (facing-right) angle → world
  let wa, ext = 0, trail = null, hidden = false;
  if (s === 'roll' || e.dying) hidden = true;
  if (s === 'attack' && e.atk) {
    const A = e.atk, sw = A.sw, a0 = sw.wind, a1 = sw.wind + sw.act, sg = A.sgn || 1;
    if (sw.shape === 'thrust') {
      const k = A.t < a0 ? -(A.t / a0) * .5 : A.t < a1 ? (A.t - a0) / sw.act : 1 - clamp((A.t - a1) / sw.rec, 0, 1);
      wa = A.dir + (A.t < a0 ? -.25 * sg : 0); ext = A.t < a0 ? -4 * (A.t / a0) : 16 * Math.max(0, k);
      if (A.t >= a0 && A.t < a1 + .08) trail = { type: 'thrust', dir: A.dir, a: A.t < a1 ? 1 : 1 - (A.t - a1) / .08, len: (e.weapon.reach || 40) * sw.reach };
    } else if (sw.shape === 'spin') {
      const p = A.t < a0 ? 0 : clamp((A.t - a0) / sw.act, 0, 1);
      wa = A.dir + sw.from * sg - (A.t < a0 ? .4 * sg * (A.t / a0) : 0) + p * TAU * sg;
      if (A.t >= a0 && A.t < a1 + .1) trail = { type: 'arc', from: A.dir + sw.from * sg, to: wa, a: A.t < a1 ? 1 : 1 - (A.t - a1) / .1 };
    } else {
      const from = sw.from * sg, to = sw.to * sg;
      if (A.t < a0) wa = A.dir + from - .35 * Math.sign(to - from || 1) * (A.t / a0);
      else if (A.t < a1) { const p = (A.t - a0) / sw.act; wa = A.dir + lerp(from, to, 1 - (1 - p) ** 2); }
      else wa = A.dir + to;
      if (A.t >= a0 && A.t < a1 + .12 && sw.shape === 'arc') trail = { type: 'arc', from: A.dir + from, to: wa, a: A.t < a1 ? 1 : 1 - (A.t - a1) / .12 };
      if (sw.shape === 'slam' && A.t >= a0) ext = 6;
    }
  } else if (s === 'riposte') {
    const k = clamp((e.stateT - .1) / .12, 0, 1); wa = e.face; ext = 18 * k * (e.stateT > .45 ? 1 - (e.stateT - .45) / .17 : 1);
    if (e.stateT > .18 && e.stateT < .35) trail = { type: 'thrust', dir: e.face, a: 1, len: 70, gold: true };
  } else if (s === 'charge') {
    wa = loc(-2.4) + Math.sin(t * 60) * .05 * Math.min(1, e.stateT * 2);
  } else if (s === 'heal' || s === 'healEmpty') {
    wa = loc(1.2); hidden = d.type !== 'melee' ? false : false;
  } else if (s === 'throw') {
    const p = clamp(e.stateT / .2, 0, 1); wa = loc(-2.4 + p * 2.6); ext = 4 * p;
  } else if (e.blocking) {
    wa = loc(-1.35); ext = 2;
  } else if (d.type === 'ranged') {
    wa = e.aim; if (e.reloading) wa = loc(.9);
    if (d.id === 'sling' && e.charging) wa = t * (14 + e.chargeT * 12) * sx;
    ext = -(e.recoilT > 0 ? e.recoilT / .14 * 5 : 0);
  } else if (d.type === 'throw') {
    wa = e.throwAim ? loc(-2.3) : loc(REST[d.id] ?? -.4);
  } else {
    wa = loc(REST[d.id] ?? -1.0);
    const sp = Math.hypot(e.vx, e.vy); wa += Math.sin(e.walkPhase || 0) * .06 * Math.min(1, sp / 100);
  }
  return { wa, ext, trail, hidden, d };
}

function drawArm(ctx, sx0, sy0, hx, hy, col, colS, glove) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(hx, hy); ctx.stroke();
  ctx.strokeStyle = c(col); ctx.lineWidth = 4.6; ctx.stroke();
  circ(ctx, hx, hy, 4.6); fs(ctx, glove || WHITE, 2.4);
  if (!WF) { ctx.fillStyle = 'rgba(27,20,38,.18)'; circ(ctx, hx + 1.2, hy + 1.4, 2.6); ctx.fill(); }
}

function drawTrail(ctx, tr, e) {
  if (!tr || tr.a <= 0) return;
  const d = e.weapon || {}; const col = tr.gold ? '#ffc53d' : (d.color || '#fff4dc');
  ctx.save(); ctx.translate(0, -12); ctx.globalAlpha = .8 * tr.a;
  if (tr.type === 'arc') {
    const R1 = (TIP[d.id] || 40) + 12, R0 = R1 * .4; let a0 = tr.from, a1 = tr.to; const ccw = a1 < a0;
    // smear: wide translucent band, brighter toward the leading edge
    const span = a1 - a0, n = 5;
    for (let i = 0; i < n; i++) { const s0 = a0 + span * i / n, s1 = a0 + span * (i + 1) / n; ctx.globalAlpha = tr.a * (.12 + .5 * (i + 1) / n);
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, R1, s0, s1, ccw); ctx.arc(0, 0, R0 + (R1 - R0) * (.5 - .4 * i / n), s1, s0, !ccw); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = .95 * tr.a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, R1 - 1, a0 + span * .35, a1, ccw); ctx.stroke();
    ctx.globalAlpha = .6 * tr.a; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, R1 + 1.5, a0 + span * .6, a1, ccw); ctx.stroke();
    if (d.glow) { ctx.globalAlpha = .3 * tr.a; ctx.strokeStyle = col; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(0, 0, R1 - 8, a0, a1, ccw); ctx.stroke(); }
  } else {
    const L = tr.len + 10, cs = Math.cos(tr.dir), sn = Math.sin(tr.dir);
    ctx.fillStyle = col; ctx.globalAlpha = .55 * tr.a; ctx.beginPath(); ctx.moveTo(cs * 12 - sn * 6, sn * 12 + cs * 6); ctx.lineTo(cs * L, sn * L); ctx.lineTo(cs * 12 + sn * 6, sn * 12 - cs * 6); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = .9 * tr.a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cs * 18, sn * 18); ctx.lineTo(cs * L, sn * L); ctx.stroke();
  }
  ctx.restore();
}

function drawOilCan(ctx, x, y, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  rr(ctx, -5, -6, 10, 12, 2.5); fs(ctx, '#6a8a3a', 2.2); ctx.fillStyle = c('#ffc53d'); ctx.fillRect(-5, -1.5, 10, 3);
  ctx.beginPath(); ctx.moveTo(3, -5); ctx.lineTo(12, -11); ctx.lineTo(13, -9.5); ctx.lineTo(5, -3); ctx.closePath(); fs(ctx, '#9aa4b0', 1.8);
  ctx.restore();
}

R.art.hugh = (ctx, e, t, scene) => {
  WF = e.flash > 0 && !e.dying;
  const sx = Math.cos(e.face) < -0.05 ? -1 : 1;
  const back = Math.sin(e.face) < -0.6 && !e.dying;
  const o = clamp(e.outfit ?? 0, 0, 6) | 0, OF = OUTFIT[o];
  const sp = Math.hypot(e.vx || 0, e.vy || 0), walking = sp > 25 && e.state !== 'roll';
  const ph = e.walkPhase || 0;
  const bob = walking ? -Math.abs(Math.sin(ph)) * 2.2 : Math.sin(t * 4) * 1.2;
  const sc = (e.scale || 1) * (o === 6 ? 1.06 : 1);
  ctx.save(); ctx.scale(sc, sc);
  if (e.invuln > 0 && e.invuln < 1.5 && e.state !== 'roll' && !e.dying && e.state !== 'riposte' && Math.sin(t * 50) > .3) ctx.globalAlpha = .55;
  // dying: tip over
  if (e.dying) { const k = clamp(e.dieT * 2.2, 0, 1); ctx.rotate(k * k * 1.45 * sx); }
  // roll: tumble around body center with squash
  if (e.state === 'roll' && e.roll) {
    const p = clamp(e.stateT / e.roll.dur, 0, 1), dirX = Math.cos(e.roll.dir) >= 0 ? 1 : -1;
    ctx.translate(0, -14); ctx.rotate((e.roll.back ? -.6 * Math.sin(p * Math.PI) : p * TAU) * dirX * (e.roll.back ? 1 : 1)); ctx.scale(1 + .12 * Math.sin(p * Math.PI), 1 - .18 * Math.sin(p * Math.PI)); ctx.translate(0, 14);
  }
  // attack lean / squash
  let lean = 0;
  if (e.state === 'attack' && e.atk) { const A = e.atk; lean = A.t < A.sw.wind ? -1.5 : A.t < A.sw.wind + A.sw.act ? 3 : 1; }
  if (e.state === 'charge') { const k = Math.min(1, e.stateT / .8); ctx.scale(1 + k * .06, 1 - k * .06); }
  if (e.state === 'hurt') ctx.translate(Math.sin(t * 90) * 1.5, 0);

  const pose = weaponPose(e, t, sx);
  const wa = pose.wa, d = pose.d;
  // shoulder + hand positions (world-facing coords, unflipped)
  const shX = 5 * sx + lean * sx * .6, shY = -21 + bob;
  const armLen = d.type === 'ranged' ? 12 : 11;
  const hx = shX + Math.cos(wa) * (armLen + pose.ext), hy = shY + 3 + Math.sin(wa) * (armLen + pose.ext) * .8;
  const behind = back || Math.sin(wa) < -0.45;
  const healing = e.state === 'heal' || e.state === 'healEmpty';

  const drawWeaponNow = () => {
    if (pose.hidden || healing) return;
    if (d.id === 'fists') return;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(wa); if (Math.cos(wa) < 0) ctx.scale(1, -1);
    if (WF) ctx.globalAlpha *= .9;
    drawWeapon(ctx, d.id, { t, muzzleT: e.muzzleT, pump: e.pumpT > 0 ? Math.sin((1 - e.pumpT / .32) * Math.PI) : 0, loaded: !(d.mag && (e.mag || 0) === 0 && d.mag === 1), charge: e.charging ? clamp(e.chargeT / (d.charge?.max || 1), 0, 1) : 0, pan: e.panT, lit: true, cell: d.mag ? (e.mag || 0) / d.mag : 1 });
    ctx.restore();
  };
  const offhand = () => { // back arm: grips two-handers, else swings at the side
    const bsx = -5 * sx + lean * sx * .4, bsy = -21 + bob;
    let bx, by;
    if (!pose.hidden && !healing && OFFHAND[d.id] != null && e.state !== 'throw') { const k = OFFHAND[d.id] + pose.ext * .3; bx = hx + Math.cos(wa) * k; by = hy + Math.sin(wa) * k; }
    else if (d.id === 'fists' && (e.state === 'attack' || e.blocking)) { const A = e.atk; const alt = A && A.sw.side === -1; bx = shX + Math.cos(e.face) * (alt ? 22 : 7) - 4 * sx; by = shY + 4 + Math.sin(e.face) * (alt ? 14 : 4); }
    else if (e.reloading && !pose.hidden) { const k = 6 + Math.sin(t * 16) * 4; bx = hx + Math.cos(wa) * k; by = hy + Math.sin(wa) * k + 3; }
    else { const sw = walking ? Math.sin(ph) * 4 : 0; bx = bsx - 3 * sx + sw * sx; by = bsy + 11; }
    drawArm(ctx, bsx, bsy, bx, by, OF.armS, OF.armS, o === 6 ? '#3a4a5a' : null);
  };
  const frontArm = () => {
    if (healing) {
      const glug = e.state === 'heal' && e.stateT > .2 && e.stateT < .85; const tilt = glug ? -1.9 + Math.sin(t * 18) * .15 : -.2;
      const hx2 = 7 * sx, hy2 = (glug ? -34 : -18) + bob;
      drawArm(ctx, shX, shY, hx2, hy2, OF.arm, OF.armS, o === 6 ? '#3a4a5a' : null);
      ctx.save(); if (sx < 0) ctx.scale(-1, 1); drawOilCan(ctx, 7, hy2 - 2, glug ? tilt + 2.6 : 0); ctx.restore();
      if (e.state === 'healEmpty' && !WF) { ctx.fillStyle = '#c8c0d8'; ctx.font = '900 10px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('?', 12 * sx, -48 + Math.sin(t * 8) * 2); }
      return;
    }
    let fx = hx, fy = hy;
    if (pose.hidden) { fx = shX + 3 * sx; fy = shY + 8; }
    drawArm(ctx, shX, shY, fx, fy, OF.arm, OF.armS, o === 6 ? '#3a4a5a' : null);
  };

  // ---- draw order ----
  drawTrail(ctx, pose.trail, e);
  if (o === 5) { rr(ctx, -12 * sx - (sx > 0 ? 6 : -6) - 4, -31 + bob, 12, 20, 4); fs(ctx, '#9aa4b0', 2.4); } // life-support pack
  if (behind) { drawWeaponNow(); frontArm(); }
  if (!back) offhand();
  // legs
  ctx.save(); if (sx < 0) ctx.scale(-1, 1);
  const fwdX = Math.abs(Math.cos(e.face)), fwdY = Math.sin(e.face);
  for (let i = 0; i < 2; i++) {
    const p2 = ph + i * Math.PI, lift = walking ? Math.max(0, Math.sin(p2)) * 3 : 0, off = walking ? Math.cos(p2) * 3.5 : 0;
    const lx = (i ? 4.5 : -4.5) + off * fwdX, ly = -lift + off * fwdY * .6;
    ctx.strokeStyle = INK; ctx.lineWidth = 7.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx * .8, -11 + bob * .5); ctx.lineTo(lx, ly - 2); ctx.stroke();
    ctx.strokeStyle = c(o === 6 ? '#2a3a4a' : o === 4 ? '#33364a' : o === 5 ? '#f0f0f0' : '#d8e2ec'); ctx.lineWidth = 4; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(lx + 1.5, ly - 1.5, 4.6, 3.2, 0, 0, TAU); fs(ctx, o === 6 ? '#3a4a5a' : o === 0 ? '#6b4a2b' : o === 4 ? '#1b1426' : TEAL, 2.2);
  }
  // torso
  ctx.translate(lean, bob);
  drawTorso(ctx, o, t, e);
  // shoulder pads for armor / doublet puffs
  if (o === 6) { for (const x of [-10, 10]) { circ(ctx, x, -26, 6.5); fs(ctx, '#ffc53d', 2.4); } }
  if (o === 2) { for (const x of [-10, 10]) { circ(ctx, x, -25, 5); fs(ctx, '#b8364c', 2.2); if (!WF) { ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 2, -29); ctx.lineTo(x - 2, -21); ctx.moveTo(x + 2, -29); ctx.lineTo(x + 2, -21); ctx.stroke(); } } }
  if (o === 2) { ctx.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = 10 + (i & 1) * 2; ctx.lineTo(Math.cos(a) * r, -28.5 + Math.sin(a) * r * .32); } ctx.closePath(); fs(ctx, '#fff4dc', 1.8); }
  // head
  const hy0 = -38 - (o === 5 ? 1 : 0);
  if (o === 0) { ctx.beginPath(); ctx.ellipse(-4, hy0 + 1, 14.5, 13.5, -.2, 0, TAU); fs(ctx, '#8a6a3c'); } // hood behind head
  // antenna
  const sway = -(e.vx || 0) * .012 * sx + Math.sin(t * 5) * .8;
  const droop = e.dying ? 6 : 0;
  const ax = -2, ay = hy0 - 12, tipX = -6 + sway + droop, tipY = hy0 - 21 + droop * 1.2 + (o === 5 ? 6 : 0);
  if (o !== 1 && o !== 3) {
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.quadraticCurveTo(ax - 1, ay - 5, tipX, tipY); ctx.stroke(); ctx.strokeStyle = c('#c6d2e0'); ctx.lineWidth = 1.8; ctx.stroke();
    const low = e.hp < e.maxHp * .3, bulb = e.dying ? '#6a6a7a' : low ? (Math.sin(t * 12) > 0 ? '#e0364c' : '#ff9aa8') : e.exhausted ? '#ffec5c' : TEAL;
    if (!WF && !e.dying) { ctx.fillStyle = low ? 'rgba(224,54,76,.35)' : 'rgba(127,246,255,.3)'; circ(ctx, tipX, tipY, 5.5); ctx.fill(); }
    circ(ctx, tipX, tipY, 3); fs(ctx, bulb, 2);
  }
  // helmet shell
  shadeClip(ctx, () => { ctx.beginPath(); ctx.arc(0, hy0, 12.5, 0, TAU); }, WHITE, SHADE, 3, 4);
  if (!WF) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.ellipse(-4, hy0 - 7, 3.5, 2, -.5, 0, TAU); ctx.fill(); }
  if (back) {
    ctx.strokeStyle = c(TEAL); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(0, hy0 - 12); ctx.lineTo(0, hy0 + 11); ctx.stroke();
    for (const x of [-11.5, 11.5]) { circ(ctx, x, hy0, 3.5); fs(ctx, TEAL, 2); }
  } else {
    circ(ctx, -10, hy0 + .5, 4); fs(ctx, TEAL, 2.2); // ear disc
    if (!WF) { ctx.fillStyle = '#fff'; circ(ctx, -10.5, hy0 - .5, 1.2); ctx.fill(); }
    const vx = 3.2 * Math.max(.25, fwdX), vy = hy0 + 1 + Math.max(0, fwdY) * 1.5;
    rr(ctx, vx - 9, vy - 6.5, 18, 13, 6.5); fs(ctx, '#16222e', 2.4);
    if (!WF) { ctx.strokeStyle = 'rgba(127,246,255,.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(vx - 6, vy - 4.5); ctx.lineTo(vx + 1, vy - 4.5); ctx.stroke(); }
    const [ek, mk] = emote(e, t);
    eyes(ctx, ek, vx + .5, vy - .8, t);
    mouth(ctx, mk, vx + .5, vy + 3.6);
    if (o === 3 && !WF) { ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(vx + 4.5, vy - .8, 3.6, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(vx + 4.5, vy + 2.8); ctx.quadraticCurveTo(vx + 7, vy + 10, vx + 3, vy + 14); ctx.stroke(); }
    if (e.hp < e.maxHp * .3 && !WF) { ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-6, hy0 - 11); ctx.lineTo(-4, hy0 - 7); ctx.lineTo(-7, hy0 - 5); ctx.lineTo(-5, hy0 - 2); ctx.stroke(); }
  }
  drawHeadwear(ctx, o, t, e, back);
  if (o === 5) { // bubble helmet
    ctx.beginPath(); ctx.arc(0, hy0 - 1, 16, 0, TAU); if (!WF) { ctx.fillStyle = 'rgba(160,220,255,.18)'; ctx.fill(); }
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
    if (!WF) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, hy0 - 1, 12.5, -2.6, -1.7); ctx.stroke(); }
    rr(ctx, -9, hy0 + 12, 18, 4, 2); fs(ctx, '#9aa4b0', 2);
  }
  ctx.restore();
  // front arm + weapon in front
  if (!behind) { drawWeaponNow(); frontArm(); }
  if (back) offhand();
  // parry flash
  if (e.parryFlash > 0) {
    const k = e.parryFlash / .3; ctx.save(); ctx.translate(hx + Math.cos(e.face) * 10, hy - 4); ctx.rotate(t * 8); ctx.globalAlpha = k; ctx.fillStyle = '#fff';
    ctx.beginPath(); for (let i = 0; i < 16; i++) { const r = i & 1 ? 5 : 18 + (1 - k) * 10; ctx.lineTo(Math.cos(i / 16 * TAU) * r, Math.sin(i / 16 * TAU) * r); } ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffec5c'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  }
  // block glow
  if (e.blocking && !WF) {
    const k = e.parryT > 0 ? 1 : .45 + (e.blockFlash > 0 ? .5 : 0); ctx.save(); ctx.translate(0, -16); ctx.globalAlpha = .55 * k;
    ctx.strokeStyle = e.parryT > 0 ? '#ffec5c' : '#7ff6ff'; ctx.lineWidth = e.parryT > 0 ? 4 : 2.5; ctx.beginPath(); ctx.arc(0, 0, 24, e.face - 1, e.face + 1); ctx.stroke(); ctx.restore();
  }
  // heavy charge glow
  if (e.state === 'charge' && !WF) { const k = Math.min(1, e.stateT / .8); ctx.save(); ctx.globalAlpha = .25 + .35 * k; ctx.strokeStyle = k >= 1 ? '#ffc53d' : '#fff4dc'; ctx.lineWidth = 2 + 3 * k; ctx.beginPath(); ctx.ellipse(0, 0, 18 + 6 * k + Math.sin(t * 30) * k, 9 + 3 * k, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  WF = false;
};
