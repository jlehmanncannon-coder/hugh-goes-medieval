// HUD (R.hud.draw): chunky sticker-style canvas overlay drawn in screen pixels by WorldScene.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { input } from '../core/input.js';
import { INK, PAPER, GOLD, RED, TEAL, roundRect, outlined, star, stickerText, weaponIcon, resourceIcon, drawHugh, shade } from '../art/kit.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const st = { trailHp: null, lastHp: null, hurtT: 0, bossTrail: null, bossRef: null, last: 0, staminaFlash: 0, gold: null, goldPop: 0, heat: 0 };

function bar(ctx, x, y, w, hgt, frac, color, { trail = null, trailColor = '#fff3c8', bg = '#3a2a4a', label, flash = 0 } = {}) {
  frac = clamp(frac, 0, 1);
  roundRect(ctx, x, y, w, hgt, hgt / 2); ctx.fillStyle = bg; ctx.fill();
  ctx.save(); roundRect(ctx, x, y, w, hgt, hgt / 2); ctx.clip();
  if (trail != null && trail > frac) { ctx.fillStyle = trailColor; ctx.fillRect(x, y, w * clamp(trail, 0, 1), hgt); }
  ctx.fillStyle = flash > 0 ? (Math.sin(G.realTime * 30) > 0 ? '#fff' : color) : color; ctx.fillRect(x, y, w * frac, hgt);
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y + 2, w * frac, Math.max(2, hgt * .22));
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x, y + hgt * .7, w * frac, hgt * .3);
  ctx.restore();
  roundRect(ctx, x, y, w, hgt, hgt / 2); outlined(ctx, null, 3);
  if (label) { ctx.font = `900 ${Math.round(hgt * .68)}px Nunito, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeText(label, x + 10, y + hgt / 2 + 1); ctx.fillStyle = PAPER; ctx.fillText(label, x + 10, y + hgt / 2 + 1); }
}
function chip(ctx, x, y, w, hgt, fill = 'rgba(42,33,64,.92)') { roundRect(ctx, x, y + 3, w, hgt, hgt / 2.4); ctx.fillStyle = INK; ctx.fill(); roundRect(ctx, x, y, w, hgt, hgt / 2.4); outlined(ctx, fill, 3); }
function txt(ctx, s, x, y, size = 16, color = PAPER, align = 'left', font = 'Nunito') {
  ctx.font = font === 'Nunito' ? `900 ${size}px Nunito, sans-serif` : `${size}px 'Luckiest Guy', Nunito, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size * .22); ctx.strokeStyle = INK; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
}
function oilCan(ctx, x, y, full) {
  ctx.save(); ctx.translate(x, y);
  roundRect(ctx, -8, -9, 16, 18, 4); outlined(ctx, full ? '#e0a020' : '#4a3f5a', 2.5);
  ctx.beginPath(); ctx.moveTo(4, -9); ctx.lineTo(12, -15); ctx.lineTo(13, -12); ctx.lineTo(7, -6); outlined(ctx, full ? '#c08010' : '#3a3046', 2);
  if (full) { ctx.fillStyle = RED; ctx.fillRect(-6, -2, 12, 5); ctx.fillStyle = '#fff3b0'; ctx.fillRect(-5, -6, 2, 3); }
  ctx.restore();
}
function keycap(ctx, k, x, y, size = 26) {
  ctx.font = `900 ${size * .58}px Nunito, sans-serif`; const w = Math.max(size, ctx.measureText(k).width + 12);
  roundRect(ctx, x - w / 2, y - size / 2 + 3, w, size, 6); ctx.fillStyle = INK; ctx.fill();
  roundRect(ctx, x - w / 2, y - size / 2, w, size, 6); outlined(ctx, PAPER, 2.5);
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k, x, y + 1);
  return w;
}

function portrait(ctx, x, y, r, p, hpFrac) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y + 3, r, 0, TAU); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = hpFrac < .3 ? '#6a2a3a' : '#2a6a74'; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x - r * .3, y - r * .4, r * .7, 0, TAU); ctx.fill();
  ctx.translate(x, y + r * 1.55); ctx.scale(r / 26, r / 26);
  const face = st.hurtT > 0 ? 'hurt' : hpFrac < .3 ? 'shock' : 'happy';
  drawHugh(ctx, { t: G.realTime, outfit: p.outfit ?? G.state?.age ?? 0, face });
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.restore();
}

function playerPanel(ctx, scene, p, W, H) {
  const hp = p.hp ?? 0, maxHp = p.maxHp || 100, hpFrac = hp / maxHp;
  if (st.trailHp == null || st.lastHp == null) { st.trailHp = hpFrac; st.lastHp = hp; }
  if (hp < st.lastHp) st.hurtT = .45;
  st.lastHp = hp;
  const dt = st.dt; st.trailHp = st.trailHp > hpFrac ? Math.max(hpFrac, st.trailHp - dt * .45) : hpFrac;
  st.hurtT -= dt;
  const x0 = 14, y0 = 14, pr = 34;
  portrait(ctx, x0 + pr, y0 + pr, pr, p, hpFrac);
  const bx = x0 + pr * 2 + 8, bw = clamp(170 + maxHp * .6, 200, 360);
  // health
  const shakeX = st.hurtT > 0 ? Math.sin(G.realTime * 80) * 3 * st.hurtT : 0;
  bar(ctx, bx + shakeX, y0 + 4, bw, 22, hpFrac, RED, { trail: st.trailHp, label: `${Math.ceil(hp)} / ${maxHp}` });
  // stamina
  const sMax = p.maxStamina, sv = p.stamina;
  let by = y0 + 32;
  if (sMax) {
    const sf = clamp(sv / sMax, 0, 1); const exhausted = !!p.exhausted || sv <= 1;
    if (exhausted) st.staminaFlash = .6; else st.staminaFlash -= dt;
    bar(ctx, bx, by, bw * clamp(sMax / 100, .6, 1.6) * .82, 13, sf, exhausted ? '#e0a020' : '#a8e04a', { flash: st.staminaFlash > 0 ? 1 : 0, trailColor: '#fff' });
    by += 19;
  }
  // flasks (oil cans)
  const fl = p.flasks ?? G.state?.player?.flasks ?? 0, fm = p.maxFlasks ?? G.state?.player?.maxFlasks ?? fl;
  for (let i = 0; i < Math.min(fm, 10); i++) oilCan(ctx, bx + 10 + i * 22, by + 14, i < fl);
  if (fm > 0) { txt(ctx, 'Q', bx + 10 + Math.min(fm, 10) * 22 + 4, by + 14, 12, '#cbbfe0'); }
  return { bottom: Math.max(y0 + pr * 2 + 6, by + 28) };
}

function wallet(ctx, scene, x, y) {
  const s = G.state; if (!s) return y;
  if (st.gold != null && s.gold > st.gold) st.goldPop = .35; st.gold = s.gold; st.goldPop -= st.dt;
  const items = [['gold', s.gold]];
  for (let a = 0; a <= Math.min(s.age, 6); a++) { const id = R.ages[a]?.resource; if (id && (a === s.age || (s.res[id] || 0) > 0)) items.push([id, s.res[id] || 0]); }
  let cx = x;
  for (const [id, n] of items) {
    const label = n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(n);
    ctx.font = '900 15px Nunito, sans-serif'; const w = 34 + ctx.measureText(label).width + 8;
    const pop = id === 'gold' && st.goldPop > 0 ? 1 + st.goldPop * .5 : 1;
    chip(ctx, cx, y, w, 26);
    ctx.save(); ctx.translate(cx + 15, y + 13); ctx.scale(pop, pop); resourceIcon(ctx, id, 17); ctx.restore();
    txt(ctx, label, cx + 28, y + 14, 15, id === 'gold' ? GOLD : PAPER);
    cx += w + 6;
  }
  return y + 34;
}

function topRight(ctx, scene, W) {
  const s = G.state; if (!s) return;
  const age = R.ages[s.age];
  const label = `${age?.name || 'Age ' + s.age}`, year = `Year ${s.year}`;
  const mm = R.minimap?.draw; const size = W < 700 ? 110 : 150;
  let y = 12;
  // age banner
  ctx.font = "16px 'Luckiest Guy', Nunito"; const w1 = Math.max(ctx.measureText(label).width + 26, size + 8);
  const bx = W - 12 - w1;
  chip(ctx, bx, y, w1, 44, age?.color ? shade(age.color, -.35) : 'rgba(42,33,64,.92)');
  txt(ctx, label, bx + w1 / 2, y + 15, 16, GOLD, 'center', 'lucky');
  txt(ctx, year, bx + w1 / 2, y + 32, 13, PAPER, 'center');
  y += 54;
  // minimap
  if (mm) {
    const mx = W - 12 - size;
    roundRect(ctx, mx - 4, y - 4 + 3, size + 8, size + 8, 12); ctx.fillStyle = INK; ctx.fill();
    roundRect(ctx, mx - 4, y - 4, size + 8, size + 8, 12); outlined(ctx, '#2a2140', 3);
    ctx.save(); roundRect(ctx, mx, y, size, size, 9); ctx.clip();
    try { R.minimap.draw(ctx, scene, mx, y, size, size); } catch (e) { if (!st.mmErr) { st.mmErr = 1; console.error('[hud] minimap', e); } }
    ctx.restore();
    roundRect(ctx, mx, y, size, size, 9); outlined(ctx, null, 2.5);
    y += size + 14;
  }
  // heat stars
  const heat = clamp((s.heat || 0) / 20, 0, 5);
  if (heat > 0 || st.heat > 0) {
    const full = Math.floor(heat), part = heat - full; st.heat = heat;
    const hot = heat >= 1;
    for (let i = 0; i < 5; i++) {
      const sx = W - 24 - (4 - i) * 26, sy = y + 10;
      const pulse = hot && i < full ? 1 + Math.sin(G.realTime * 8 + i) * .08 : 1;
      ctx.save(); ctx.translate(sx, sy); ctx.scale(pulse, pulse);
      star(ctx, 0, 0, 11, i < full ? GOLD : '#3a2f4a', 2.5);
      if (i === full && part > 0) { ctx.save(); ctx.beginPath(); ctx.rect(-12, -12, 24 * part, 24); ctx.clip(); star(ctx, 0, 0, 11, '#e0a020', 2.5); ctx.restore(); }
      ctx.restore();
    }
    if (heat >= 1) txt(ctx, 'WANTED', W - 24 - 4 * 26 - 16, y + 11, 12, RED, 'right');
  }
}

function weaponPanel(ctx, scene, p, x, y) {
  const s = G.state; const eq = s?.player?.equipped || [];
  const wdef = p.weapon || R.weapons[eq[0]] || { id: 'fists', name: 'Fists', type: 'melee' };
  const size = 64;
  // main weapon card
  roundRect(ctx, x, y + 4, size, size, 14); ctx.fillStyle = INK; ctx.fill();
  roundRect(ctx, x, y, size, size, 14); outlined(ctx, '#3a2f55', 3);
  ctx.save(); ctx.translate(x + size / 2, y + size / 2); weaponIcon(ctx, wdef.id, 44, wdef); ctx.restore();
  // reload ring
  const rT = p.reloadT ?? p.reloading, rMax = p.reloadDur ?? p.reloadTime ?? wdef.reload ?? 1;
  if (typeof rT === 'number' && rT > 0) {
    const f = 1 - clamp(rT / (rMax || 1), 0, 1);
    ctx.fillStyle = 'rgba(27,20,38,.55)'; roundRect(ctx, x, y, size, size, 14); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, 22, 0, TAU); ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = GOLD; ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, 22, -Math.PI / 2, -Math.PI / 2 + TAU * f); ctx.stroke();
    txt(ctx, 'RELOADING', x + size / 2, y - 10, 12, GOLD, 'center');
  } else if (p.reloading === true) txt(ctx, 'RELOADING', x + size / 2, y - 10, 12, GOLD, 'center');
  // name + ammo
  txt(ctx, wdef.name || wdef.id, x + size + 10, y + 14, 16, PAPER, 'left', 'lucky');
  if (p.mag != null) {
    const mag = p.mag, res = p.reserve ?? '-';
    const empty = mag === 0;
    txt(ctx, String(mag), x + size + 10, y + 42, 26, empty ? (Math.sin(G.realTime * 12) > 0 ? RED : PAPER) : PAPER, 'left', 'lucky');
    ctx.font = "26px 'Luckiest Guy', Nunito"; const mw = ctx.measureText(String(mag)).width;
    txt(ctx, `/ ${res}`, x + size + 16 + mw, y + 45, 15, '#cbbfe0');
    if (empty && !(rT > 0) && res !== 0) { ctx.font = '900 15px Nunito'; const rw = ctx.measureText(`/ ${res}`).width; keycap(ctx, input.usingPad ? 'X' : 'R', x + size + 34 + mw + rw, y + 44, 20); }
  } else if (p.reserve != null) {
    txt(ctx, `× ${p.reserve}`, x + size + 10, y + 42, 22, p.reserve === 0 ? RED : PAPER, 'left', 'lucky');
  }
  // quick slots 1-4
  const qy = y + size + 12; const cur = wdef.id;
  for (let i = 0; i < 4; i++) {
    const id = eq[i], qx = x + i * 40;
    roundRect(ctx, qx, qy + 3, 34, 34, 9); ctx.fillStyle = INK; ctx.fill();
    roundRect(ctx, qx, qy, 34, 34, 9); outlined(ctx, id === cur ? GOLD : 'rgba(42,33,64,.92)', id === cur ? 3 : 2.5);
    if (id) { ctx.save(); ctx.translate(qx + 17, qy + 17); weaponIcon(ctx, id, 24, R.weapons[id]); ctx.restore(); }
    ctx.font = '900 11px Nunito'; ctx.fillStyle = id === cur ? INK : '#cbbfe0'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(String(i + 1), qx + 4, qy + 2);
  }
}

function bossBar(ctx, scene, W, H, bottomPad, top = false) {
  const b = scene.boss; if (!b || b.dead) { st.bossRef = null; return 0; }
  const maxHp = b.maxHp || 1, f = clamp((b.hp ?? 0) / maxHp, 0, 1);
  if (st.bossRef !== b) { st.bossRef = b; st.bossTrail = f; st.bossIntro = 0; }
  st.bossIntro = Math.min(1, (st.bossIntro || 0) + st.dt * 1.6);
  st.bossTrail = st.bossTrail > f ? Math.max(f, st.bossTrail - st.dt * .25) : f;
  const w = Math.min(W * (top ? .5 : .62), 720), x = (W - w) / 2, y = top ? 112 : H - bottomPad - 34;
  const k = 1 - (1 - st.bossIntro) ** 3;
  ctx.save(); ctx.globalAlpha = k; ctx.translate(0, (1 - k) * 40);
  const name = b.name || b.kind || 'Boss';
  txt(ctx, name.toUpperCase(), x + 4, y - 16, 22, GOLD, 'left', 'lucky');
  if (b.title) { ctx.font = "22px 'Luckiest Guy', Nunito"; const nw = ctx.measureText(name.toUpperCase()).width; txt(ctx, b.title, x + 14 + nw, y - 14, 14, '#e8dcff'); }
  bar(ctx, x, y, w, 20, f, '#c02a6a', { trail: st.bossTrail, trailColor: '#ffd0a0', bg: '#2a1a30' });
  // phase pips/marks
  const th = Array.isArray(b.phaseThresholds) ? b.phaseThresholds : Array.isArray(b.phases) ? b.phases : (b.phases > 1 ? Array.from({ length: b.phases - 1 }, (_, i) => 1 - (i + 1) / b.phases) : []);
  for (const t of th) { const px = x + w * t; ctx.fillStyle = INK; ctx.fillRect(px - 1.5, y + 2, 3, 16); }
  const nPh = typeof b.phases === 'number' ? b.phases : (th.length ? th.length + 1 : 0);
  if (nPh > 1) {
    const cur = b.phase != null ? (Array.isArray(b.phases) ? b.phase - 1 : b.phase) : th.filter(t => f < t).length; // Boss class counts phases from 1
    for (let i = 0; i < nPh; i++) { const px = x + w - (nPh - i) * 18 + 4, py = y - 16; ctx.save(); ctx.translate(px, py); ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.rect(-5, -5, 10, 10); outlined(ctx, i <= cur ? '#ff6aa0' : '#3a2a4a', 2.5); ctx.restore(); }
  }
  if (b.riposteT > 0 || b.staggerT > 0) txt(ctx, b.riposteT > 0 ? 'OPEN FOR A RIPOSTE!' : 'STAGGERED', W / 2, y + 34, 14, '#7dffef', 'center');
  ctx.restore();
  return 70;
}

function interactPrompt(ctx, scene, W, H, y) {
  const t = scene.interactTarget; if (!t) return;
  const label = t.interact?.label || t.label; if (!label) return;
  const key = input.usingPad ? 'B' : input.usingTouch ? '✋' : 'F';
  ctx.font = '900 17px Nunito, sans-serif'; const tw = ctx.measureText(label).width;
  const w = tw + 58, bob = Math.sin(G.realTime * 5) * 2;
  let x = W / 2 - w / 2;
  if (t.x != null && scene.worldToScreen) { // float above the thing itself (keeps the bottom free for subtitles)
    const sp = scene.worldToScreen(t.x, t.y - (t.z || 0) - (t.r || 14) - 46); const k = st.scale || 1;
    x = clamp(sp.x / k - w / 2, 8, W - w - 8); y = clamp(sp.y / k - 36, 120, H - 160);
  }
  chip(ctx, x, y + bob, w, 36, 'rgba(42,33,64,.95)');
  keycap(ctx, key, x + 22, y + 18 + bob, 24);
  txt(ctx, label, x + 42, y + 19 + bob, 17, PAPER);
}

function lockReticle(ctx, scene) {
  const t = scene.lockTarget; if (!t || t.dead) return;
  const p = scene.worldToScreen(t.x, t.y - (t.z || 0) - (t.r || 14)); const r = (t.r || 14) * scene.cam.zoom + 12;
  const a = G.realTime * 2.2;
  ctx.save(); ctx.translate(p.x, p.y);
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(a + i * Math.PI / 2); ctx.translate(r, 0);
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(-8, 0); ctx.lineTo(0, 7);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 3.5; ctx.strokeStyle = t.isBoss ? '#ff6aa0' : GOLD; ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, TAU); outlined(ctx, GOLD, 2);
  ctx.restore();
}

function objectiveArrow(ctx, scene, W, H) {
  const o = R.objective; if (!o || o.x == null) return;
  if (o.region && o.region !== scene.regionId) return;
  const p = scene.worldToScreen(o.x, o.y); const m = 56;
  const on = p.x > m && p.x < W - m && p.y > m + 40 && p.y < H - m - 40;
  const bob = Math.sin(G.realTime * 4) * 4;
  if (on) {
    const dpl = scene.player ? Math.hypot(scene.player.x - o.x, scene.player.y - o.y) : 999; if (dpl < 60) return;
    ctx.save(); ctx.translate(p.x, p.y - 46 + bob);
    ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(-11, -2); ctx.quadraticCurveTo(0, -18, 11, -2); ctx.closePath(); outlined(ctx, GOLD, 3);
    ctx.fillStyle = INK; ctx.font = "16px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, -1);
    ctx.restore();
    if (o.label) txt(ctx, o.label, p.x, p.y - 72 + bob, 13, PAPER, 'center');
    return;
  }
  const cx = W / 2, cy = H / 2, a = Math.atan2(p.y - cy, p.x - cx);
  const ex = clamp(p.x, m, W - m), ey = clamp(p.y, m + 50, H - m - 60);
  // project onto the screen-edge box along the angle
  const kx = (W / 2 - m) / Math.abs(Math.cos(a) || 1e-6), ky = (H / 2 - m - 50) / Math.abs(Math.sin(a) || 1e-6); const k = Math.min(kx, ky);
  const ax = clamp(cx + Math.cos(a) * k, m, W - m), ay = clamp(cy + Math.sin(a) * k, m + 50, H - m - 60);
  ctx.save(); ctx.translate(ax + Math.cos(a) * bob, ay + Math.sin(a) * bob); ctx.rotate(a);
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-8, -14); ctx.lineTo(-3, 0); ctx.lineTo(-8, 14); ctx.closePath(); outlined(ctx, GOLD, 3.5);
  ctx.restore();
  if (o.label) { ctx.font = '900 13px Nunito'; const lw = ctx.measureText(o.label).width / 2 + 8; const lx = clamp(ax - Math.cos(a) * (34 + lw * Math.abs(Math.cos(a))), lw + 6, W - lw - 6), ly = clamp(ay - Math.sin(a) * 34 + (Math.abs(Math.sin(a)) < .5 ? 26 : 0), 70, H - 70); txt(ctx, o.label, lx, ly, 13, PAPER, 'center'); }
  void ex; void ey;
}

function vignette(ctx, p, W, H) {
  const f = (p.hp ?? 1) / (p.maxHp || 1);
  let a = 0;
  if (f < .35 && f > 0) a = .3 + (.35 - f) / .35 * .4 + Math.sin(G.realTime * (f < .15 ? 9 : 5)) * .12;
  if (st.hurtT > 0) a = Math.max(a, st.hurtT * .9);
  if (a <= 0) return;
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72);
  g.addColorStop(0, 'rgba(224,54,76,0)'); g.addColorStop(.6, `rgba(190,30,50,${clamp(a * .35, 0, .4)})`); g.addColorStop(1, `rgba(160,20,40,${clamp(a, 0, .85)})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

R.hud = {
  hidden: false,
  draw(ctx, scene, w, h) {
    if (this.hidden || scene.hideHud) return;
    const now = G.realTime; st.dt = clamp(now - (st.last || now), 0, .1); st.last = now;
    const p = scene.player;
    ctx.save();
    if (p) vignette(ctx, p, w, h);
    lockReticle(ctx, scene);
    objectiveArrow(ctx, scene, w, h);
    const s = clamp(Math.min(w / 1280, h / 760) * 1.05, .62, 1.3); ctx.scale(s, s); st.scale = s;
    const W = w / s, H = h / s;
    const touch = input.usingTouch;
    let y = 14;
    if (p && p.hp != null) y = playerPanel(ctx, scene, p, W, H).bottom;
    y = wallet(ctx, scene, 14, y + 4);
    topRight(ctx, scene, W);
    if (p) { if (touch) weaponPanel(ctx, scene, p, 14, y + 6); else weaponPanel(ctx, scene, p, W - 240, H - 132); }
    const bossH = bossBar(ctx, scene, W, H, 26, touch);
    if (!p?.busy || scene.interactTarget) interactPrompt(ctx, scene, W, H, touch ? H * .62 : H - 70 - bossH);
    ctx.restore();
  },
};
