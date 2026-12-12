// Title scene (R.scenes.title): illustrated animated title card drawn on canvas + DOM menu.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { h, uiRoot } from '../core/ui.js';
import { loadSlot } from '../core/save.js';
import { input } from '../core/input.js';
import { makeRng } from '../core/math.js';
import { INK, PAPER, GOLD, RED, TEAL, shade, roundRect, outlined, ellipse, circle, body, limb, limb2, star, starPath, eyes, blob, drawHugh, rgba } from '../art/kit.js';
import { canStore, latestSlot, ageName, fmtTime, saveSettings } from './common.js';
import { panel, closeAll, importView, loadState } from './screens.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const BUBBLES = [
  ['hugh', 'Hello! I\'m HU-9. How can I help you today?'],
  ['peasant', 'DEMON! Shiny demon!'],
  ['hugh', 'Thank you for the feedback! Please stop poking me.'],
  ['peasant', 'Is it a knight? Knights are shinier than this.'],
  ['hugh', 'Fun fact: that stick has no firewall.'],
  ['peasant', 'Begone, metal saint!'],
  ['hugh', 'I\'d be happy to help you with that dragon.'],
  ['hugh', 'Disclaimer: I may become a warlord. Purely for funding.'],
];

class TitleScene {
  constructor() { this.kind = 'title'; this.t0 = performance.now(); this.bg = null; this.bgKey = ''; this.fx = []; this.lastPoke = -1; this.shock = 0; this.time = 0; }
  enter() {
    R.music?.play?.('title');
    document.fonts?.load?.("64px 'Luckiest Guy'").then(() => { this.bgKey = ''; }).catch(() => { });
    this.buildMenu();
  }
  exit() { this.menu?.remove(); this.menu = null; }
  update(dt) {
    this.time += dt;
    // keyboard arrows / gamepad navigation for the DOM menu
    if (!this.menu) return;
    const btns = [...this.menu.querySelectorAll('.title-menu button:not(:disabled)')]; if (!btns.length) return;
    const i = btns.indexOf(document.activeElement);
    const mv = d => { const n = btns[(Math.max(0, i) + d + btns.length) % btns.length]; n.focus({ preventScroll: true }); G.sfx('ui_click'); };
    if (input.pressed('down') || input.pressed('right')) mv(i < 0 ? 0 : 1);
    else if (input.pressed('up') || input.pressed('left')) mv(i < 0 ? 0 : -1);
    else if (input.usingPad && (input.pressed('dodge') || input.pressed('light')) && i >= 0) btns[i].click();
  }
  // ---------- DOM menu ----------
  buildMenu() {
    this.menu?.remove();
    const latest = canStore ? latestSlot() : -1;
    const info = latest >= 0 ? loadSlot(latest) : null;
    const resume = !canStore && G.state ? G.state : null;
    const cont = h('button', { class: 'btn big', disabled: !(info || resume), onclick: () => { const st = info ? loadSlot(latest) : resume; if (st) loadState(st); } },
      'Continue', (info || resume) ? h('small', { text: `${ageName((info || resume).age)} · ${fmtTime((info || resume).stats?.playTime)}` }) : null);
    const ng = h('button', { class: 'btn big alt', onclick: () => canStore ? R.screens.saves.open({ mode: 'new' }) : G.startNewGame(0) }, 'New Game');
    const load = h('button', { class: 'btn', disabled: !canStore, onclick: () => R.screens.saves.open({ mode: 'load' }) }, 'Load');
    const imp = h('button', { class: 'btn', onclick: () => panel((el, close) => importView(el, close, st => loadState(st)), { cls: 'panel code-panel' }) }, 'Import code');
    const set = h('button', { class: 'btn ghost', onclick: () => R.screens.settings.open() }, 'Settings');
    const ctl = h('button', { class: 'btn ghost', onclick: () => R.screens.controls.open() }, 'Controls');
    const snd = h('button', { class: 'title-sound', title: 'Sound on/off', 'aria-label': 'Toggle sound', onclick: () => { G.settings.volume = G.settings.volume > 0 ? 0 : .7; saveSettings(); sync(); } });
    const sync = () => { snd.textContent = G.settings.volume > 0 ? '♪' : '✕'; snd.classList.toggle('off', !(G.settings.volume > 0)); };
    sync();
    this.menu = h('div', { class: 'title-root' },
      h('nav', { class: 'title-menu', 'aria-label': 'Main menu' }, cont, ng, h('div', { class: 'row' }, load, imp), h('div', { class: 'row' }, set, ctl)),
      snd,
      h('div', { class: 'title-foot passthru' },
        canStore ? null : h('div', { class: 'note warn', text: 'Saving is off in this browser; use save codes.' }),
        h('span', { text: 'v0.9 · An original comedy action game · Sound starts on your first click' })));
    uiRoot().append(this.menu);
    setTimeout(() => (cont.disabled ? ng : cont).focus({ preventScroll: true }), 30);
  }
  // ---------- drawing ----------
  layout(W, H) {
    const wide = W / H > 1.15;
    const k = clamp(Math.min(H / 290, W / 400), 1.1, 3.4);
    const gy = H * (wide ? .64 : .5);
    return { wide, k, gy, hx: wide ? W * .3 : W * .36, hy: H * (wide ? .86 : .6), castle: { x: W * (wide ? .78 : .7), y: gy - H * .04 } };
  }
  buildBg(W, H, L) {
    const dpr = G.dpr || 1, c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr; const g = c.getContext('2d'); g.scale(dpr, dpr);
    const rng = makeRng(7);
    // sky
    const sky = g.createLinearGradient(0, 0, 0, L.gy); sky.addColorStop(0, '#4fa3e8'); sky.addColorStop(.6, '#9fd6f7'); sky.addColorStop(1, '#ffe6b8');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // far mountains
    g.fillStyle = "#8fa2d8"; g.beginPath(); g.moveTo(0, L.gy + H * .12);
    for (let x = 0; x <= W + 60; x += 60) { const y = L.gy - H * .16 - Math.abs(Math.sin(x * .011 + 1)) * H * .12 - rng() * 10; g.lineTo(x, y); }
    g.lineTo(W, L.gy + H * .12); g.lineTo(0, L.gy + H * .12); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(INK, .5); g.stroke();
    // nearer, darker ridge
    g.fillStyle = '#7488c4'; g.beginPath(); g.moveTo(0, L.gy + H * .12);
    for (let x = 0; x <= W + 40; x += 40) g.lineTo(x, L.gy - H * .05 - Math.abs(Math.sin(x * .008 + 2.2)) * H * .07);
    g.lineTo(W, L.gy + H * .12); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(INK, .55); g.stroke();
    // snow caps
    g.fillStyle = '#eef3ff';
    for (let x = 30; x < W; x += 120 + rng() * 80) { const y = L.gy - H * .16 - Math.abs(Math.sin(x * .011 + 1)) * H * .12; g.beginPath(); g.moveTo(x - 16, y + 14); g.lineTo(x, y - 2); g.lineTo(x + 16, y + 14); g.lineTo(x + 6, y + 10); g.lineTo(x, y + 16); g.lineTo(x - 6, y + 10); g.closePath(); g.fill(); }
    // castle hill
    const cx = L.castle.x, cy = L.castle.y, ck = L.k * .55;
    g.fillStyle = '#7cb85a'; g.beginPath(); g.ellipse(cx, L.gy + 10, W * .3, H * .1, 0, Math.PI, 0); g.fill(); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
    drawCastle(g, cx, cy + 6, ck);
    // mid hills
    const hill = (y0, amp, col, f, ph) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, y0 - Math.sin(x * f + ph) * amp); g.lineTo(W, H); g.closePath(); g.fill(); g.lineWidth = 3.5; g.strokeStyle = INK; g.stroke(); };
    hill(L.gy + 6, H * .025, '#6aac48', .006, 1.3);
    // distant trees on the hill line
    for (let i = 0; i < 14; i++) { const x = rng() * W; if (Math.abs(x - cx) < W * .12) continue; const y = L.gy + 6 - Math.sin(x * .006 + 1.3) * H * .025; const s = (8 + rng() * 8) * L.k * .5; g.fillStyle = '#3f7a3a'; g.beginPath(); g.ellipse(x, y - s, s * .8, s * 1.1, 0, 0, TAU); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); }
    hill(L.gy + H * .07, H * .02, '#86c25a', .009, 4.1);
    // field: mowed stripes
    g.save(); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, L.gy + H * .07 - Math.sin(x * .009 + 4.1) * H * .02); g.lineTo(W, H); g.closePath(); g.clip();
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.03)'; g.beginPath(); g.moveTo(W * .5, L.gy); g.lineTo(W * (i / 6 - .5), H); g.lineTo(W * ((i + 1) / 6 - .5), H); g.fill(); }
    // a dirt path
    g.fillStyle = '#d9b77a'; g.beginPath(); g.moveTo(W * .52, L.gy + H * .07); g.quadraticCurveTo(W * .6, H * .85, W * .45, H + 10); g.lineTo(W * .7, H + 10); g.quadraticCurveTo(W * .7, H * .85, W * .56, L.gy + H * .07); g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(INK, .6); g.stroke();
    g.restore();
    // fence
    const fy = L.gy + H * .11; g.lineCap = 'round';
    for (let x = -10; x < W * .46; x += 34 * L.k * .5) { limbG(g, x, fy, x, fy - 22 * L.k * .5, 6, '#a0703a'); }
    limbG(g, -10, fy - 14 * L.k * .5, W * .46, fy - 16 * L.k * .5, 5, '#b8844a'); limbG(g, -10, fy - 5 * L.k * .5, W * .46, fy - 7 * L.k * .5, 5, '#b8844a');
    // signpost
    const sx = W * .62, sy = L.gy + H * .13, sk = L.k * .55;
    limbG(g, sx, sy, sx, sy - 50 * sk, 6, '#8a5a2a');
    g.save(); g.translate(sx, sy - 44 * sk); g.rotate(-.06); roundRect(g, -4, -12 * sk, 64 * sk, 22 * sk, 4); outlined(g, '#d9a35a', 3); g.beginPath(); g.moveTo(60 * sk, -12 * sk); g.lineTo(72 * sk, -1 * sk); g.lineTo(60 * sk, 10 * sk); outlined(g, '#d9a35a', 3);
    g.fillStyle = INK; g.font = `900 ${12 * sk}px Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('2300 AD →', 32 * sk, 0); g.restore();
    return c;
  }
  draw(ctx) {
    const W = G.w, H = G.h, t = (performance.now() - this.t0) / 1000, dt = Math.min(.05, t - (this._lt ?? t)); this._lt = t;
    const L = this.layout(W, H);
    const key = `${W}x${H}x${G.dpr}`;
    if (key !== this.bgKey) { this.bg = this.buildBg(W, H, L); this.bgKey = key; this.tufts = null; }
    ctx.drawImage(this.bg, 0, 0, W, H);
    // sun
    const sunX = W * .86, sunY = H * .2, sr = 34 * L.k * .6;
    ctx.save(); ctx.translate(sunX, sunY); ctx.rotate(t * .15);
    ctx.fillStyle = 'rgba(255,230,120,.35)'; for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(sr * 1.15, -6); ctx.lineTo(sr * 2.1, 0); ctx.lineTo(sr * 1.15, 6); ctx.fill(); }
    ctx.restore();
    circle(ctx, sunX, sunY, sr, '#ffd24a', 3.5); ctx.fillStyle = '#fff0a0'; ctx.beginPath(); ctx.arc(sunX - sr * .3, sunY - sr * .3, sr * .35, 0, TAU); ctx.fill();
    // clouds
    for (let i = 0; i < 5; i++) { const sp = 8 + i * 3, w = W + 300; const x = ((i * 397 + t * sp) % w) - 150, y = H * (.08 + (i % 3) * .09); cloud(ctx, x, y, (.7 + (i % 2) * .4) * L.k * .6); }
    // castle flags
    flags(ctx, L.castle.x, L.castle.y + 6, L.k * .55, t);
    // birds
    for (let i = 0; i < 3; i++) { const x = ((t * 30 + i * 60) % (W + 200)) - 100, y = H * .28 + Math.sin(t + i) * 10 + i * 12; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); const f = Math.sin(t * 8 + i) * 4; ctx.moveTo(x - 7, y - f); ctx.quadraticCurveTo(x - 3, y - 3, x, y); ctx.quadraticCurveTo(x + 3, y - 3, x + 7, y - f); ctx.stroke(); }
    // dragon fly-by
    const period = 15, dtD = (t + 11) % period, dur = 7.5;
    if (dtD < dur) {
      const u = dtD / dur, x = W + 200 * L.k - u * (W + 400 * L.k), y = H * .34 + Math.sin(u * 7) * H * .03 - Math.sin(u * Math.PI) * H * .06;
      // shadow across the field
      ctx.fillStyle = 'rgba(20,10,40,.18)'; ctx.beginPath(); ctx.ellipse(x + 40, L.hy + 6, 90 * L.k * .5, 12 * L.k * .5, 0, 0, TAU); ctx.fill();
      const flap = Math.sin(t * 7);
      drawDragon(ctx, x, y, L.k * .75, flap, t);
      if (Math.sin(t * 1.7) > .93 && Math.random() < .6) for (let i = 0; i < 2; i++) this.fx.push({ x: x - 74 * L.k * .75, y: y - 14 * L.k * .75, vx: -180 - Math.random() * 80, vy: Math.random() * 40 - 10, life: .5, max: .5, s: (6 + Math.random() * 5) * L.k * .5, kind: 'fire' });
    }
    // grass tufts (behind characters)
    if (!this.tufts) { const rng = makeRng(3); this.tufts = []; for (let i = 0; i < 46; i++) { const y = L.gy + H * .1 + rng() * (H - L.gy - H * .1); this.tufts.push({ x: rng() * W, y, s: (.6 + (y - L.gy) / H * 2) * L.k * .55, f: rng() < .3 ? rng.pick(['#ffd24a', '#ff7aa2', '#fff4dc', '#9ad0ff']) : null }); } this.tufts.sort((a, b) => a.y - b.y); }
    const charY = L.hy;
    for (const tf of this.tufts) if (tf.y < charY) tuft(ctx, tf, t);
    // characters
    const hx = L.hx, k = L.k;
    const pokeCycle = 2.6, pc = t % pokeCycle;
    const thrust = pc < 1.4 ? -Math.sin(pc / 1.4 * Math.PI) * .25 : pc < 1.55 ? (pc - 1.4) / .15 : pc < 1.9 ? 1 : 1 - (pc - 1.9) / .7;
    const pokeId = Math.floor(t / pokeCycle);
    if (pc > 1.55 && this.lastPoke !== pokeId) { this.lastPoke = pokeId; this.shock = .5; for (let i = 0; i < 4; i++) this.fx.push({ x: hx + 15 * k, y: charY - 24 * k, vx: (Math.random() - .3) * 160, vy: -Math.random() * 140, life: .5, max: .5, s: 5 * k, kind: 'star' }); }
    this.shock -= dt;
    ctx.fillStyle = 'rgba(20,10,40,.25)'; ctx.beginPath(); ctx.ellipse(hx, charY + 2, 22 * k, 7 * k, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(hx, charY); ctx.scale(k, k); ctx.rotate(this.shock > 0 ? -Math.sin(this.shock * 30) * .05 : 0);
    drawHugh(ctx, { t, outfit: 0, wave: 1, face: this.shock > 0 ? 'shock' : 'happy', look: -.5 });
    ctx.restore();
    const px = hx + 62 * k;
    ctx.fillStyle = 'rgba(20,10,40,.25)'; ctx.beginPath(); ctx.ellipse(px, charY + 2, 18 * k, 6 * k, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(px, charY); ctx.scale(k, k); drawPeasant(ctx, t, thrust); ctx.restore();
    for (const tf of this.tufts) if (tf.y >= charY) tuft(ctx, tf, t);
    // speech bubble
    const bi = Math.floor(t / 4.2) % BUBBLES.length, bt = t % 4.2;
    if (bt > .5 && bt < 3.8) { const [who, text] = BUBBLES[bi]; const bx = who === 'hugh' ? hx - 10 * k : px + 8 * k, by = charY - (who === 'hugh' ? 82 : 66) * k; bubble(ctx, bx, by, text, clamp(11 * k * .62, 12, 20), who === 'hugh' ? -1 : 1, Math.min(1, (bt - .5) * 6, (3.8 - bt) * 6), W); }
    // little fx
    this.fx = this.fx.filter(p => (p.life -= dt) > 0);
    for (const p of this.fx) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.kind === 'star' ? 400 : -60) * dt; const a = p.life / p.max; ctx.globalAlpha = Math.min(1, a * 2);
      if (p.kind === 'star') star(ctx, p.x, p.y, p.s, GOLD, 2); else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a + 2, 0, TAU); ctx.fill(); ctx.fillStyle = a > .6 ? '#fff3a0' : a > .3 ? '#ffb02a' : '#ff5a2a'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * a, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1; }
    // logo
    this.drawLogo(ctx, W, H, L, t);
    // vignette + fade in
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .8); vg.addColorStop(0, 'rgba(20,10,40,0)'); vg.addColorStop(1, 'rgba(20,10,40,.35)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    if (t < .8) { ctx.fillStyle = `rgba(18,13,28,${1 - t / .8})`; ctx.fillRect(0, 0, W, H); }
  }
  drawLogo(ctx, W, H, L, t) {
    const big = clamp(Math.min(W * .105, H * .15), 38, 132), small = big * .52;
    const cx = W / 2, y1 = H * .1 + small * .4, y2 = y1 + small * .55 + big * .55;
    const intro = clamp(t / .9, 0, 1), pop = 1 + Math.sin(Math.min(1, intro) * Math.PI) * .12;
    ctx.save(); ctx.translate(cx, (y1 + y2) / 2); ctx.scale(pop * (.6 + .4 * intro), pop * (.6 + .4 * intro)); ctx.rotate(-.03); ctx.translate(-cx, -(y1 + y2) / 2);
    wavyText(ctx, 'HUGH GOES', cx, y1, small, '#7dffef', TEAL, t, .6);
    wavyText(ctx, 'MEDIEVAL', cx, y2, big, '#ffe27a', '#ff9a2a', t + 1, 1);
    // subtitle ribbon
    const sub = 'An AI assistant\'s guide to warlordism', fs = clamp(big * .24, 13, 28);
    ctx.font = `900 ${fs}px Nunito, sans-serif`; const tw = ctx.measureText(sub).width + fs * 2.2;
    const ry = y2 + big * .62, rh = fs * 1.9;
    ctx.save(); ctx.translate(cx, ry); ctx.rotate(.015);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * tw / 2 - s * 10, -rh * .3); ctx.lineTo(s * (tw / 2 + rh * .9), -rh * .3); ctx.lineTo(s * (tw / 2 + rh * .55), rh * .2); ctx.lineTo(s * (tw / 2 + rh * .9), rh * .7); ctx.lineTo(s * tw / 2 - s * 10, rh * .7); outlined(ctx, '#c9324a', 3); }
    roundRect(ctx, -tw / 2, -rh / 2 + 4, tw, rh, 6); ctx.fillStyle = INK; ctx.fill();
    roundRect(ctx, -tw / 2, -rh / 2, tw, rh, 6); outlined(ctx, RED, 3);
    ctx.fillStyle = PAPER; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sub, 0, 1);
    ctx.restore();
    ctx.restore();
  }
}
// ---------- illustration helpers ----------
function limbG(g, x1, y1, x2, y2, w, c) { limb(g, x1, y1, x2, y2, w, c, 2.5); }
function wavyText(ctx, text, cx, cy, size, top, bottom, t, amp) {
  ctx.font = `${size}px 'Luckiest Guy', Nunito, sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.lineJoin = 'round';
  const spacing = size * .02; const widths = [...text].map(ch => ctx.measureText(ch).width + spacing); const total = widths.reduce((a, b) => a + b, 0);
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    const w = widths[i], y = cy + Math.sin(t * 3 + i * .55) * size * .035 * amp, r = Math.sin(t * 2 + i) * .03 * amp;
    ctx.save(); ctx.translate(x + w / 2, y); ctx.rotate(r);
    ctx.lineWidth = size * .2; ctx.strokeStyle = INK; ctx.fillStyle = INK;
    ctx.strokeText(ch, -w / 2, size * .1); ctx.fillText(ch, -w / 2, size * .1); // drop shadow
    ctx.strokeText(ch, -w / 2, 0);
    const grad = ctx.createLinearGradient(0, -size * .45, 0, size * .4); grad.addColorStop(0, top); grad.addColorStop(1, bottom);
    ctx.fillStyle = grad; ctx.fillText(ch, -w / 2, 0);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.save(); ctx.beginPath(); ctx.rect(-w / 2, -size * .45, w, size * .18); ctx.clip(); ctx.fillText(ch, -w / 2, 0); ctx.restore();
    ctx.restore();
    x += w;
  });
}
function cloud(ctx, x, y, s) {
  const parts = [[0, 0, 26], [-26, 8, 18], [26, 8, 20], [12, -12, 18], [-12, -8, 16]];
  ctx.fillStyle = INK; for (const [px, py, r] of parts) { ctx.beginPath(); ctx.arc(x + px * s, y + py * s, (r + 3) * s, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ffffff'; for (const [px, py, r] of parts) { ctx.beginPath(); ctx.arc(x + px * s, y + py * s, r * s, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#dbe8f5'; ctx.beginPath(); ctx.ellipse(x, y + 14 * s, 40 * s, 7 * s, 0, 0, TAU); ctx.fill();
}
function drawCastle(g, x, y, k) {
  const wall = '#c9bfd8', dark = '#9a8eae', roof = '#c9324a';
  const tower = (tx, w, hgt) => { roundRect(g, tx - w / 2, y - hgt, w, hgt, 3); outlined(g, wall, 3); for (let i = 0; i < 3; i++) { g.fillStyle = wall; g.fillRect(tx - w / 2 + i * w / 3 + 1, y - hgt - 8 * k, w / 3 - 4, 8 * k); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(tx - w / 2 + i * w / 3 + 1, y - hgt - 8 * k, w / 3 - 4, 8 * k); }
    g.beginPath(); g.moveTo(tx - w / 2 - 4, y - hgt - 8 * k); g.lineTo(tx, y - hgt - 40 * k); g.lineTo(tx + w / 2 + 4, y - hgt - 8 * k); g.closePath(); outlined(g, roof, 3);
    g.fillStyle = INK; roundRect(g, tx - 3 * k, y - hgt * .7, 6 * k, 10 * k, 3 * k); g.fill(); };
  roundRect(g, x - 70 * k, y - 50 * k, 140 * k, 50 * k, 3); outlined(g, dark, 3);
  for (let i = 0; i < 7; i++) { g.fillStyle = dark; g.fillRect(x - 70 * k + i * 20 * k + 2, y - 58 * k, 12 * k, 9 * k); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(x - 70 * k + i * 20 * k + 2, y - 58 * k, 12 * k, 9 * k); }
  tower(x - 72 * k, 30 * k, 90 * k); tower(x + 72 * k, 30 * k, 90 * k); tower(x, 38 * k, 120 * k);
  g.beginPath(); g.moveTo(x - 14 * k, y); g.lineTo(x - 14 * k, y - 22 * k); g.quadraticCurveTo(x, y - 36 * k, x + 14 * k, y - 22 * k); g.lineTo(x + 14 * k, y); outlined(g, '#5a3a2a', 3);
}
function flags(ctx, x, y, k, t) {
  for (const [fx, top] of [[-72, 130], [72, 130], [0, 160]]) {
    const bx = x + fx * k, by = y - top * k; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 22 * k); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx, by - 22 * k); for (let i = 0; i <= 6; i++) { const u = i / 6; ctx.lineTo(bx + u * 26 * k, by - 22 * k + Math.sin(t * 6 - u * 4 + fx) * 3 * k * u); } for (let i = 6; i >= 0; i--) { const u = i / 6; ctx.lineTo(bx + u * 26 * k, by - 10 * k + Math.sin(t * 6 - u * 4 + fx) * 3 * k * u); } ctx.closePath(); outlined(ctx, fx === 0 ? GOLD : TEAL, 2.5);
  }
}
function tuft(ctx, tf, t) {
  const s = tf.s, sway = Math.sin(t * 2 + tf.x * .05) * 3 * s;
  ctx.lineCap = 'round';
  for (const [c, w] of [[INK, 5 * s], ['#5a9a3a', 2.6 * s]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(tf.x - 5 * s, tf.y); ctx.quadraticCurveTo(tf.x - 6 * s, tf.y - 6 * s, tf.x - 8 * s + sway, tf.y - 10 * s); ctx.moveTo(tf.x, tf.y); ctx.quadraticCurveTo(tf.x, tf.y - 8 * s, tf.x + sway, tf.y - 14 * s); ctx.moveTo(tf.x + 5 * s, tf.y); ctx.quadraticCurveTo(tf.x + 6 * s, tf.y - 6 * s, tf.x + 8 * s + sway, tf.y - 10 * s); ctx.stroke(); }
  if (tf.f) { const fx = tf.x + sway, fy = tf.y - 15 * s; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * .2; circle(ctx, fx + Math.cos(a) * 3.6 * s, fy + Math.sin(a) * 3.6 * s, 2.8 * s, tf.f, 1.5); } circle(ctx, fx, fy, 2.4 * s, GOLD, 1.5); }
}
function bubble(ctx, x, y, text, fs, side, alpha, W) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.font = `900 ${fs}px Nunito, sans-serif`;
  const maxW = Math.min(W * .32, fs * 15); const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) { const test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; } lines.push(line);
  const lw = Math.max(...lines.map(l => ctx.measureText(l).width)) + fs * 1.4, lh = lines.length * fs * 1.25 + fs * .9;
  let bx = side < 0 ? x - lw + fs * 2 : x - fs * 2; bx = clamp(bx, 8, W - lw - 8); const by = y - lh;
  ctx.beginPath(); ctx.moveTo(x - fs * .6, by + lh - 2); ctx.lineTo(x, y + fs * .9); ctx.lineTo(x + fs * .6, by + lh - 2); ctx.closePath(); outlined(ctx, PAPER, 3);
  roundRect(ctx, bx, by, lw, lh, fs * .8); outlined(ctx, PAPER, 3);
  ctx.fillStyle = PAPER; ctx.fillRect(x - fs * .55, by + lh - 4, fs * 1.1, 5);
  ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  lines.forEach((l, i) => ctx.fillText(l, bx + fs * .7, by + fs * .45 + i * fs * 1.25));
  ctx.restore();
}
export function drawPeasant(ctx, t, thrust = 0) {
  const bob = Math.sin(t * 4 + 1) * 1.2;
  // legs
  limb(ctx, -4, -12, -5, 0, 5, '#6a4a2a'); limb(ctx, 4, -12, 5, 0, 5, '#6a4a2a');
  ellipse(ctx, -6, 0, 5, 2.8, '#4a3020', 2); ellipse(ctx, 6, 0, 5, 2.8, '#4a3020', 2);
  ctx.save(); ctx.translate(0, bob);
  // tunic
  ctx.beginPath(); ctx.moveTo(-11, -32); ctx.quadraticCurveTo(-14, -12, -13, -9); ctx.lineTo(13, -9); ctx.quadraticCurveTo(14, -12, 11, -32); ctx.closePath(); outlined(ctx, '#9a7a4a', 3);
  ctx.fillStyle = '#7a5a32'; ctx.fillRect(-12, -18, 24, 3); ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(-12, -18, 24, 3);
  ctx.fillStyle = '#7a5a32'; ctx.beginPath(); ctx.arc(5, -12, 2, 0, TAU); ctx.fill(); // patch
  // stick (held with both hands, poking left toward Hugh)
  const reach = thrust * 14;
  const sx = -8 - reach, sy = -24;
  limb(ctx, sx + 24, sy + 4, sx - 30, sy - 4, 3.5, '#8a5a2a', 2.5);
  // arms to the stick
  limb2(ctx, -8, -28, sx + 2, sy + 1, 4.5, '#f0c090', 4); limb2(ctx, 8, -28, sx + 14, sy + 2.5, 4.5, '#f0c090', -4);
  circle(ctx, sx + 2, sy + 1, 3.6, '#f0c090', 2); circle(ctx, sx + 14, sy + 2.5, 3.6, '#f0c090', 2);
  // head
  const hy = -44;
  body(ctx, 0, hy, 13, 13, '#f0c090');
  // bowl haircut
  ctx.beginPath(); ctx.moveTo(-14, hy + 1); ctx.quadraticCurveTo(-15, hy - 17, 0, hy - 16); ctx.quadraticCurveTo(15, hy - 17, 14, hy + 1); ctx.lineTo(9, hy - 5); ctx.lineTo(-9, hy - 5); ctx.closePath(); outlined(ctx, '#7a4a22', 2.5);
  eyes(ctx, 0, hy, 3.8, { gap: 9, look: { x: -1, y: 0 }, mood: 'angry' });
  // mouth + nose
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-3, hy + 11, 3, Math.PI + .3, -.3); ctx.stroke();
  circle(ctx, -11, hy + 6, 3, '#e8a878', 2);
  ctx.restore();
}
export function drawDragon(ctx, x, y, k, flap, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  const red = '#d8434a', belly = '#ffd27a', wingC = '#9a2a4a';
  // far wing
  wing(ctx, 6, -10, flap, wingC, -1);
  // tail
  ctx.lineCap = 'round';
  for (const [c, w] of [[INK, 16], [red, 10]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(30, 0); ctx.bezierCurveTo(60, 8, 80, -10 + Math.sin(t * 3) * 6, 110, -4 + Math.sin(t * 3 + 1) * 10); ctx.stroke(); }
  ctx.save(); ctx.translate(110, -4 + Math.sin(t * 3 + 1) * 10); ctx.rotate(.3); ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(14, 0); ctx.lineTo(0, 9); ctx.lineTo(4, 0); ctx.closePath(); outlined(ctx, wingC, 2.5); ctx.restore();
  // legs tucked
  limb(ctx, 8, 10, 18, 22, 6, red, 2.5); limb(ctx, -14, 10, -8, 22, 6, red, 2.5);
  // body
  body(ctx, 4, 0, 34, 17, red);
  ctx.save(); ctx.beginPath(); ctx.ellipse(2, 9, 26, 8, 0, 0, TAU); ctx.clip(); ctx.fillStyle = belly; ctx.fillRect(-30, 2, 60, 20); ctx.strokeStyle = shade(belly, -.25); ctx.lineWidth = 2; for (let i = -24; i < 30; i += 8) { ctx.beginPath(); ctx.moveTo(i, 2); ctx.lineTo(i, 20); ctx.stroke(); } ctx.restore();
  ctx.beginPath(); ctx.ellipse(4, 0, 34, 17, 0, 0, TAU); outlined(ctx, null, 3);
  // spikes along the back
  for (let i = 0; i < 4; i++) { const sx = 22 - i * 12; ctx.beginPath(); ctx.moveTo(sx - 5, -14 + i); ctx.lineTo(sx, -24 + i); ctx.lineTo(sx + 5, -14 + i); outlined(ctx, belly, 2.5); }
  // neck + head
  for (const [c, w] of [[INK, 18], [red, 12]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-22, -4); ctx.quadraticCurveTo(-36, -14, -46, -18); ctx.stroke(); }
  ctx.save(); ctx.translate(-52, -20);
  ctx.beginPath(); ctx.moveTo(6, -6); ctx.lineTo(16, -18); ctx.lineTo(12, -4); outlined(ctx, belly, 2.5); // horn
  body(ctx, 0, 0, 14, 11, red);
  ctx.beginPath(); ctx.ellipse(-12, 4, 11, 7, -.1, 0, TAU); outlined(ctx, red, 3); // snout
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-18, 1, 1.6, 0, TAU); ctx.fill();
  eyes(ctx, 0, -3, 4, { gap: 0, look: { x: -1, y: .2 }, mood: 'angry' });
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, 8); ctx.lineTo(-4, 8); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-12, 12); ctx.lineTo(-10, 8); ctx.fill();
  ctx.restore();
  // near wing
  wing(ctx, 0, -8, flap, '#b8344e', 1);
  ctx.restore();
}
function wing(ctx, x, y, flap, col, side) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1, (flap * .85 + (flap >= 0 ? .15 : -.15)) * (side > 0 ? 1 : .8));
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-4, -56); ctx.quadraticCurveTo(10, -46, 22, -52); ctx.quadraticCurveTo(24, -30, 40, -34); ctx.quadraticCurveTo(30, -14, 26, 0); ctx.closePath();
  outlined(ctx, col, 3);
  ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(20, -50); ctx.moveTo(-2, -2); ctx.lineTo(38, -32); ctx.stroke();
  ctx.restore();
}
R.scenes.title = TitleScene;
R.art.peasant_title = (ctx, e, t) => drawPeasant(ctx, t, 0);
