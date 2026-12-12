// Combat overlays drawn as a system: lock-on reticle, riposte prompts, aim laser & crosshair, throw arc,
// reload bar with active-reload sweet spot, charge meter, hurt/low-HP vignette, and debug hitboxes
// (set window.__combatDebug = true).
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { input } from '../core/input.js';
import { dist, TAU, clamp, angleTo, angleDiff } from '../core/math.js';
import { MUZZLE } from './weapon_art.js';
import { throwPlan } from './throwables.js';

const INK = '#1b1426';
const ACTIVE_WIN = [.48, .66];

function reticle(ctx, e, t) {
  const h = (e.height || e.r * 2.4) * .55, r = e.r + 9 + Math.sin(t * 6) * 1.5;
  ctx.save(); ctx.translate(e.x, e.y - h - (e.z || 0)); ctx.rotate(t * 1.4);
  for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.moveTo(r, -5); ctx.lineTo(r + 5, 0); ctx.lineTo(r, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 2.5; ctx.stroke(); }
  ctx.restore();
  ctx.save(); ctx.translate(e.x, e.y - h * 2 - 22 - (e.z || 0) + Math.sin(t * 5) * 2);
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-5, -1); ctx.lineTo(5, -1); ctx.closePath(); ctx.fillStyle = '#ffc53d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
}
function ripostePrompt(ctx, e, t) {
  const y = e.y - (e.height || e.r * 2.4) - 26 - (e.z || 0);
  const s = 1 + Math.sin(t * 14) * .12;
  ctx.save(); ctx.translate(e.x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(9, 0); ctx.lineTo(0, 11); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fillStyle = '#ffc53d'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = INK; ctx.font = '900 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 1);
  ctx.restore();
}

function aimLaser(ctx, scene, p) {
  const d = p.weapon, a = p.aim, m = 10 + (MUZZLE[d.id] || 20);
  let x = p.x + Math.cos(a) * m, y = p.y + Math.sin(a) * m; const sx = x, sy = y;
  const range = d.range || 500; let L = 0;
  const foes = scene.entities.filter(e => !e.dead && e.hp != null && scene.hostile(p, e) && Math.abs(angleDiff(a, angleTo(sx, sy, e.x, e.y))) < 1.6 && (e.x - sx) ** 2 + (e.y - sy) ** 2 < (range + 40) ** 2);
  for (; L < range; L += 10) { const nx = sx + Math.cos(a) * L, ny = sy + Math.sin(a) * L; if (scene.map.shotBlocked(nx, ny)) break; x = nx; y = ny;
    if (L > 20 && foes.some(e => (e.x - nx) ** 2 + (e.y - ny) ** 2 < e.r * e.r)) break; }
  const col = d.kind === 'laser' ? '#ff5af0' : d.kind === 'plasma' ? '#d27bff' : '#ff4a5e';
  ctx.save(); ctx.translate(0, -16);
  ctx.globalAlpha = .55; ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -scene.time * 40;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(x, y); ctx.stroke(); ctx.setLineDash([]);
  const spr = (d.aimSpread || 0) + p.bloom;
  if (spr > .01) { ctx.globalAlpha = .18; ctx.lineWidth = 1; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a + s * spr / 2) * L, sy + Math.sin(a + s * spr / 2) * L); ctx.stroke(); } }
  ctx.globalAlpha = .9; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
  ctx.restore();
}
function crosshair(ctx, scene, p) {
  const d = p.weapon; const mx = input.mouse.x, my = input.mouse.y;
  const moving = Math.hypot(p.vx, p.vy) > 60;
  const spread = (p.aiming ? d.aimSpread : d.spread + (moving ? .035 : 0)) + p.bloom;
  const dd = Math.max(30, dist(p.x, p.y - 16, mx, my));
  const r = clamp(Math.tan(spread / 2) * dd, 5, 60);
  ctx.save(); ctx.translate(mx, my); ctx.globalAlpha = .85;
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 6), Math.sin(a) * (r + 6)); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.stroke(); ctx.strokeStyle = p.hotShots > 0 ? '#7ff6ff' : '#fff4dc'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.fillStyle = '#fff4dc'; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
  ctx.restore();
}
function throwArc(ctx, scene, p) {
  const d = p.weapon, tt = p.throwTarget; if (!tt) return;
  const pl = throwPlan(d, p.x, p.y, tt.x, tt.y);
  ctx.save(); ctx.fillStyle = '#fff4dc';
  for (let i = 1; i <= 14; i++) { const s = i / 14 * pl.T, x = p.x + pl.vx * s, y = p.y + pl.vy * s, z = pl.z0 + pl.vz * s - 1100 * s * s / 2;
    ctx.globalAlpha = .35 + .5 * (i / 14); ctx.beginPath(); ctx.arc(x, y - Math.max(0, z), 2.4, 0, TAU); ctx.fill(); }
  const r = d.explode?.r || d.fire?.r || 30;
  ctx.globalAlpha = .55 + Math.sin(scene.time * 10) * .15; ctx.strokeStyle = d.id === 'firepot' ? '#ff9a2e' : '#e0364c'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.ellipse(pl.x, pl.y, r, r * .7, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
}
function headBar(ctx, p, y, frac, opts = {}) {
  const w = 46, h = 7, x = p.x - w / 2;
  ctx.save(); ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(x - 2, y - 2, w + 4, h + 4, 4); ctx.fill();
  ctx.fillStyle = '#3a3150'; ctx.fillRect(x, y, w, h);
  if (opts.win) { ctx.fillStyle = '#2ec4b6'; ctx.fillRect(x + w * opts.win[0], y, w * (opts.win[1] - opts.win[0]), h); }
  ctx.fillStyle = opts.color || '#fff4dc'; if (opts.marker) ctx.fillRect(x + w * frac - 1.5, y - 2, 3, h + 4); else ctx.fillRect(x, y, w * frac, h);
  if (opts.label) { ctx.font = '900 9px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(opts.label, p.x, y - 4); ctx.fillStyle = '#fff4dc'; ctx.fillText(opts.label, p.x, y - 4); }
  ctx.restore();
}
function drawSpec(ctx, s, col) {
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath();
  if (s.shape === 'circle') ctx.arc(s.x, s.y, s.r, 0, TAU);
  else if (s.shape === 'arc') { ctx.moveTo(s.x, s.y); ctx.arc(s.x, s.y, s.r, s.angle - s.arc / 2, s.angle + s.arc / 2); ctx.closePath(); }
  else if (s.shape === 'line') { ctx.lineWidth = Math.max(2, (s.w || 1) * 2); ctx.globalAlpha = .4; ctx.moveTo(s.x, s.y); ctx.lineTo(s.x2, s.y2); }
  ctx.stroke(); ctx.globalAlpha = 1;
}
const dbg = [];
function wrapHit(scene) {
  if (scene._cbDbg) return; scene._cbDbg = true; const orig = scene.hit.bind(scene);
  scene.hit = spec => { if (window.__combatDebug && spec.shape) dbg.push({ s: { ...spec }, ttl: .2, col: spec.team === 'player' ? '#2ec4b6' : '#e0364c' }); return orig(spec); };
}

R.systems.push({
  id: 'combat',
  update(dt, scene) { if (window.__combatDebug) wrapHit(scene); for (const d of dbg) d.ttl -= dt; while (dbg.length && dbg[0].ttl <= 0) dbg.shift(); if (dbg.length > 300) dbg.splice(0, dbg.length - 300); },
  drawWorld(ctx, scene) {
    const p = scene.player; if (!p || !p.weapon) return; const t = scene.time;
    if (p.lockTarget && !p.lockTarget.dead) reticle(ctx, p.lockTarget, t);
    if (!p.dying) for (const e of scene.entities) if (e.riposteT > 0 && !e.dead && e.hp > 0 && scene.hostile(p, e) && dist(p.x, p.y, e.x, e.y) < 260) ripostePrompt(ctx, e, t);
    const d = p.weapon;
    if (!p.dying && d.type === 'ranged') { if (p.aiming) aimLaser(ctx, scene, p); if (!input.usingPad && !input.usingTouch && !p.lockTarget) crosshair(ctx, scene, p); }
    if (p.throwAim) throwArc(ctx, scene, p);
    const top = p.y - 72 - (p.outfit === 3 ? 12 : 0);
    if (p.reloading && p.reloadDur) headBar(ctx, p, top, clamp(p.reloadT / p.reloadDur, 0, 1), { marker: true, win: d.reloadStyle !== 'shell' && !p.reloadTried ? ACTIVE_WIN : null, label: d.reloadStyle === 'shell' ? 'loading' : 'R: active reload' });
    else if (p.charging && d.charge) { const f = clamp(p.chargeT / d.charge.max, 0, 1); headBar(ctx, p, top, f, { color: f >= 1 ? '#ffc53d' : '#d27bff' }); }
    if (window.__combatDebug) {
      for (const e of scene.entities) if (!e.dead && (e.hp != null || e.r)) { ctx.globalAlpha = .5; ctx.strokeStyle = e === p ? (p.invuln > 0 ? '#ffec5c' : '#2ec4b6') : e.team === 'enemy' ? '#e0364c' : '#9aa4b0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
      for (const s of dbg) drawSpec(ctx, s.s, s.col);
      ctx.font = '700 10px monospace'; ctx.fillStyle = '#fff'; ctx.textAlign = 'left';
      ctx.fillText(`${p.state} t=${p.stateT.toFixed(2)} inv=${p.invuln.toFixed(2)} stam=${p.stamina | 0} hyper=${!!p.hyper} parry=${p.parryT.toFixed(2)}`, p.x - 60, p.y + 28);
    }
  },
  drawScreen(ctx, scene) {
    const p = scene.player; if (!p) return;
    const low = p.hp < p.maxHp * .3 && !p.dying ? .18 + Math.sin(scene.time * 5) * .08 : 0;
    const a = Math.max(p.hurtFlash || 0, low, p.dying ? .45 : 0); if (a <= .01) return;
    const g = ctx.createRadialGradient(G.w / 2, G.h / 2, Math.min(G.w, G.h) * .35, G.w / 2, G.h / 2, Math.max(G.w, G.h) * .7);
    g.addColorStop(0, 'rgba(224,54,76,0)'); g.addColorStop(1, `rgba(224,54,76,${clamp(a, 0, .6)})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, G.w, G.h);
  },
});
