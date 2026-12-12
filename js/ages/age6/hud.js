// Age 6 HUD layer (drawn on top of the base HUD by wrapping R.hud.draw): Reactor heat bar, Shield strip,
// Anachronism Chain dial, Era Echo chords, "TICKETS CLOSED" counter, super letterbox + era captions,
// and any extra screen layers other age-6 modules register (HUB.screenLayers).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { clamp, TAU } from '../../core/math.js';
import { isA6, HUB, S7, INK, GOLD, PAPER } from './common.js';
import { RX, ERA_COLORS, ERA_YEARS, ECHOES, echoUnlocked } from './reactor.js';

HUB.screenLayers = HUB.screenLayers || [];
const ERA_GLYPH = ['club', 'lance', 'rapier', 'revolver', 'grenade', 'rocket', 'plasma'];
function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
function txt(ctx, s, x, y, size, color, align = 'left', font = 'nunito') {
  ctx.font = font === 'lucky' ? `${size}px 'Luckiest Guy', Nunito, sans-serif` : `900 ${size}px Nunito, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function glyph(ctx, k, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = col; ctx.lineWidth = 2;
  const L = (x0, y0, x1, y1, w = 3) => { ctx.lineWidth = w + 2; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(x0 * s, y0 * s); ctx.lineTo(x1 * s, y1 * s); ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke(); };
  if (k === 'club') { L(-5, 6, 4, -5, 3); ctx.beginPath(); ctx.arc(4 * s, -5 * s, 3.5 * s, 0, TAU); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
  else if (k === 'lance') { L(-6, 6, 6, -6, 2.5); ctx.beginPath(); ctx.moveTo(6 * s, -6 * s); ctx.lineTo(2 * s, -6 * s); ctx.lineTo(6 * s, -2 * s); ctx.closePath(); ctx.fill(); }
  else if (k === 'rapier') { L(-6, 6, 7, -7, 1.6); ctx.beginPath(); ctx.arc(-3 * s, 3 * s, 3 * s, 0, TAU); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.stroke(); }
  else if (k === 'revolver') { L(-5, 0, 6, 0, 3.5); L(-5, 0, -6, 5, 3); }
  else if (k === 'grenade') { ctx.beginPath(); ctx.arc(0, 1 * s, 5 * s, 0, TAU); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); L(0, -4, 3, -7, 2); }
  else if (k === 'rocket') { ctx.beginPath(); ctx.moveTo(0, -7 * s); ctx.quadraticCurveTo(4 * s, -2 * s, 3 * s, 5 * s); ctx.lineTo(-3 * s, 5 * s); ctx.quadraticCurveTo(-4 * s, -2 * s, 0, -7 * s); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
  else { ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = (i % 2 ? 3 : 7) * s; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.restore();
}

function reactorPanel(ctx, scene, p) {
  const S = p.r6; if (!S) return;
  const maxHp = p.maxHp || 100, bw = clamp(170 + maxHp * .6, 200, 360), bx = 90;
  const sw = bw * clamp((p.maxStamina || 100) / 100, .6, 1.6) * .82, sy = 46, sh = 13;
  const t = G.realTime;
  // heat bar (replaces the stamina bar visually)
  const heat = S.heat / 100, z = S.zone;
  rrect(ctx, bx - 2, sy - 2, sw + 4, sh + 4, 6); ctx.fillStyle = INK; ctx.fill();
  rrect(ctx, bx, sy, sw, sh, 4); ctx.fillStyle = '#2a2140'; ctx.fill();
  // zone ticks
  ctx.fillStyle = 'rgba(255,197,61,.18)'; ctx.fillRect(bx + sw * .5, sy, sw * .25, sh); ctx.fillStyle = 'rgba(224,54,76,.22)'; ctx.fillRect(bx + sw * .75, sy, sw * .25, sh);
  const col = z === 'over' ? (Math.sin(t * 30) > 0 ? '#ffffff' : '#ff3a4a') : z === 'red' ? (Math.sin(t * 12) > 0 ? '#ff3a4a' : '#ff7a5a') : z === 'warm' ? GOLD : '#2ec4b6';
  if (heat > 0) { rrect(ctx, bx, sy, Math.max(4, sw * heat), sh, 4); ctx.fillStyle = col; ctx.fill(); }
  for (const f of [.5, .75]) { ctx.fillStyle = INK; ctx.fillRect(bx + sw * f - 1, sy, 2, sh); }
  const lab = z === 'over' ? 'OVERHEAT — LOCKED' : z === 'red' ? 'REDLINE +25%' : z === 'warm' ? 'WARM +8%' : 'REACTOR';
  txt(ctx, lab, bx + 6, sy + sh / 2 + 1, 10, '#fff', 'left');
  txt(ctx, 'R: VENT', bx + sw + 8, sy + sh / 2 + 1, 10, heat >= .75 ? '#ffb0a0' : '#b8a8d8', 'left');
  // shield strip above the hull bar
  const shf = S.shield / (S.shieldMax || 1);
  rrect(ctx, bx, 38, bw, 6, 3); ctx.fillStyle = INK; ctx.fill();
  if (shf > 0) { rrect(ctx, bx + 1, 39, (bw - 2) * shf, 4, 2); ctx.fillStyle = S.shieldHit > 0 ? '#ffffff' : '#7ff6ff'; ctx.fill(); }
  if (S.shieldHit > 0) S.shieldHit -= G._a6dt || .016;
  txt(ctx, `SHIELD ${Math.ceil(S.shield)}`, bx + bw + 8, 41, 9, '#7ff6ff', 'left');
  if (S.critT > 0) txt(ctx, 'CRIT PRIMED', bx + sw + 64, sy + sh / 2 + 1, 10, GOLD, 'left');
}

function chainDial(ctx, scene, p) {
  const S = p.r6; if (!S) return;
  const x0 = 20, y0 = 112, r = 13, t = G.realTime;
  rrect(ctx, x0 - 8, y0 - 22, 7 * 30 + 92, 46, 12); ctx.fillStyle = 'rgba(27,20,38,.72)'; ctx.fill();
  const win = RX.chainWin + RX.chainPerTier * S.chainSet.size, k = S.chainT > 0 ? S.chainT / win : 0;
  for (let i = 0; i < 7; i++) {
    const x = x0 + 8 + i * 30, y = y0, lit = S.chainSet.has(i), last = S.last === i;
    ctx.beginPath(); ctx.arc(x, y, r + (last ? 2 : 0), 0, TAU); ctx.fillStyle = lit ? ERA_COLORS[i] : '#3a3050'; ctx.fill(); ctx.lineWidth = last ? 3.5 : 2.5; ctx.strokeStyle = last ? '#fff' : INK; ctx.stroke();
    glyph(ctx, ERA_GLYPH[i], x, y, 1.15, lit ? '#fff4dc' : '#6a5a8a');
  }
  const tier = S.tier, tx = x0 + 8 + 7 * 30 + 6;
  const pop = S.tierPop > 0 ? 1 + S.tierPop : 1;
  ctx.save(); ctx.translate(tx + 22, y0 - 2); ctx.scale(pop, pop); txt(ctx, `x${tier}`, 0, 0, 20, tier >= 7 ? (Math.sin(t * 10) > 0 ? GOLD : '#fff') : tier >= 4 ? GOLD : PAPER, 'center', 'lucky'); ctx.restore();
  txt(ctx, 'CHAIN', tx + 22, y0 + 15, 9, '#b8a8d8', 'center');
  if (k > 0) { ctx.fillStyle = INK; ctx.fillRect(x0 - 2, y0 + 17, 7 * 30, 4); ctx.fillStyle = tier >= 7 ? GOLD : '#c9b8ff'; ctx.fillRect(x0 - 2, y0 + 17, 7 * 30 * k, 4); }
  if (tier >= 7) txt(ctx, 'BLOCK + R: A BRIEF HISTORY OF VIOLENCE', x0, y0 + 34, 12, Math.sin(t * 8) > 0 ? GOLD : '#fff', 'left');
  // echo chords
  const sl = S7().echoSlots || [];
  const keys = ['RMB+LMB', 'RMB+K', 'RMB+SPACE'];
  let ey = y0 + (tier >= 7 ? 52 : 36);
  for (let i = 0; i < 3; i++) {
    const E = ECHOES[sl[i]]; if (!E) continue; const ok = echoUnlocked(sl[i]);
    rrect(ctx, x0 - 8, ey - 9, 210, 18, 8); ctx.fillStyle = 'rgba(27,20,38,.6)'; ctx.fill();
    ctx.beginPath(); ctx.arc(x0 + 2, ey, 7, 0, TAU); ctx.fillStyle = ok ? ERA_COLORS[E.era] : '#3a3050'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke();
    txt(ctx, `${keys[i]}  ${E.name}`, x0 + 14, ey + 1, 10, ok ? PAPER : '#7a6a9a', 'left');
    ey += 20;
  }
}

function killCounter(ctx, scene, p, W, H) {
  const S = p.r6; if (!S || S.kills < 3) return;
  const pop = S.killPop > 0 ? 1 + S.killPop : 1, a = Math.min(1, S.killsT * 2);
  ctx.save(); ctx.globalAlpha = a; ctx.translate(W - 150, 300); ctx.rotate(-.04); ctx.scale(pop, pop);
  txt(ctx, `TICKETS CLOSED ×${S.kills}`, 0, 0, 24, S.kills >= 100 ? '#ff7a8a' : S.kills >= 50 ? GOLD : PAPER, 'center', 'lucky');
  ctx.restore();
}

function superLayer(ctx, scene, p, W, H) {
  const S = p.r6, F = S?.superFx; if (!F) return;
  const k = Math.min(1, F.t * 4), bar = H * .11 * k;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  const yrs = [...ERA_YEARS, G.state.year];
  const b = F.beat;
  const line = yrs.slice(0, Math.max(0, b + 1)).join('… ') + (b >= 0 && b < 6 ? '…' : '');
  txt(ctx, 'A BRIEF HISTORY OF VIOLENCE', W / 2, bar * .45 + 4, 24, GOLD, 'center', 'lucky');
  txt(ctx, line, W / 2, H - bar * .5, 20, ERA_COLORS[Math.max(0, b)] || PAPER, 'center', 'lucky');
}

function zoneVignette(ctx, scene, p, W, H) {
  const S = p.r6; if (!S) return;
  if (S.zone === 'red' || S.zone === 'over') {
    const a = S.zone === 'over' ? .35 : .12 + .06 * Math.sin(G.realTime * 8);
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .7);
    g.addColorStop(0, 'rgba(255,60,60,0)'); g.addColorStop(1, `rgba(255,${S.zone === 'over' ? 240 : 60},${S.zone === 'over' ? 240 : 60},${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (S.latched >= 6) txt(ctx, `${S.latched} DRONES LATCHED — VENT (R) OR DASH!`, W / 2, H * .66, 16, '#ff9ab0', 'center');
}

let lastT = 0;
function install() {
  const hud = R.hud; if (!hud || hud._a6) return !!hud;
  const orig = hud.draw.bind(hud);
  hud.draw = function (ctx, scene, W, H) {
    if (isA6()) { const p = scene?.player; if (p?.r6) zoneVignette(ctx, scene, p, W, H); }
    orig(ctx, scene, W, H);
    if (!isA6() || !scene?.player || scene.kind !== 'world') return;
    const p = scene.player; G._a6dt = Math.min(.1, G.realTime - lastT); lastT = G.realTime;
    try {
      if (p.r6 && !p.dying) { reactorPanel(ctx, scene, p); chainDial(ctx, scene, p); killCounter(ctx, scene, p, W, H); superLayer(ctx, scene, p, W, H); }
      for (const L of HUB.screenLayers) L(ctx, scene, W, H);
    } catch (e) { if (!hud._a6err) { hud._a6err = 1; console.error('[age6 hud]', e); } }
  };
  hud._a6 = true; return true;
}
if (!install()) { const iv = setInterval(() => { if (install()) clearInterval(iv); }, 200); }
