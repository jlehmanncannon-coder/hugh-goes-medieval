// Cutscene player: comic-book panels drawn in code, captions with typewriter, speech bubbles.
// R.screens.cutscene.open({ id }) or ({ panels }) -> Promise. Space/Enter/Click advances, Esc skips.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { h, uiRoot, injectCSS } from '../core/ui.js';
import { enqueue, vars } from './util.js';
import { INK } from './draw.js';

export const CUTSCENES = {};
injectCSS('story-cutscene', `
.cut-layer{position:absolute;inset:0;z-index:60;background:#120d1c;cursor:pointer;pointer-events:auto;animation:cutIn .4s ease-out}
@keyframes cutIn{from{opacity:0}}
.cut-layer canvas{position:absolute;inset:0;width:100%;height:100%}
.cut-hint{position:absolute;right:18px;bottom:12px;font:800 13px Nunito;color:#fff4dc;opacity:.65}
.cut-skip{position:absolute;right:18px;top:12px;font:800 13px Nunito;color:#fff4dc;opacity:.55}
`);

function wrapText(ctx, text, maxW) {
  const out = []; for (const para of String(text).split('\n')) { let cur = ''; for (const w of para.split(' ')) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t; } out.push(cur); } return out;
}
export function drawCaption(ctx, x, y, maxW, text, n, size = 20) {
  ctx.font = `${size}px 'Luckiest Guy', system-ui`; const lines = wrapText(ctx, text, maxW - 24);
  const lh = size * 1.18, w = Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width)) + 26), hh = lines.length * lh + 18;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.012);
  ctx.fillStyle = INK; ctx.fillRect(4, 5, w, hh); ctx.fillStyle = '#ffd860'; ctx.fillRect(0, 0, w, hh); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.strokeRect(0, 0, w, hh);
  ctx.fillStyle = INK; ctx.textBaseline = 'top'; let k = n;
  lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, k)); k -= l.length + 1; ctx.fillText(s, 13, 11 + i * lh); });
  ctx.restore();
}
// speech bubble: (x,y) = bubble center, (tx,ty) = tail tip; style 'say'|'shout'|'think'|'robot'|'swarm'
export function drawBubble(ctx, x, y, tx, ty, text, { size = 18, maxW = 260, style = 'say', n = 9999 } = {}) {
  ctx.save(); ctx.font = `800 ${size}px Nunito, system-ui`;
  const lines = wrapText(ctx, text, maxW); const lh = size * 1.2;
  const w = Math.max(60, Math.max(...lines.map(l => ctx.measureText(l).width)) + 30), hh = lines.length * lh + 20;
  const fill = style === 'robot' ? '#d8fff8' : style === 'swarm' ? '#2a1038' : '#fff';
  const col = style === 'swarm' ? '#e0a0ff' : INK;
  // tail
  ctx.beginPath(); const bx = x, by = y + hh / 2 - 6; ctx.moveTo(bx - 12, by); ctx.lineTo(tx, ty); ctx.lineTo(bx + 12, by); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  if (style === 'shout') { ctx.beginPath(); const N = 18; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2, r = i % 2 ? 1 : 1.13; const px = x + Math.cos(a) * w / 2 * r * 1.05, py = y + Math.sin(a) * hh / 2 * r * 1.15; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); }
  else if (style === 'robot' || style === 'swarm') { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - hh / 2, w, hh, 6) : ctx.rect(x - w / 2, y - hh / 2, w, hh); }
  else { ctx.beginPath(); ctx.ellipse(x, y, w / 2 + 10, hh / 2 + 6, 0, 0, Math.PI * 2); }
  ctx.fillStyle = fill; ctx.fill(); ctx.stroke();
  if (style === 'think') { for (const [k, r] of [[.35, 7], [.65, 4.5]]) { ctx.beginPath(); ctx.arc(x + (tx - x) * k, y + hh / 2 + (ty - y - hh / 2) * k, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
  ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (style === 'swarm') { ctx.shadowColor = '#c05aff'; ctx.shadowBlur = 8; }
  let k = n; lines.forEach((l, i) => { const s = l.slice(0, Math.max(0, k)); k -= l.length + 1; ctx.fillText(s, x, y - (lines.length - 1) * lh / 2 + i * lh); });
  ctx.restore();
}
function halftone(ctx, w, h, t) {
  ctx.fillStyle = '#1e1430'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,.035)';
  for (let y = 0; y < h; y += 14) for (let x = (y / 14 % 2) * 7; x < w; x += 14) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill(); }
}

function play(arg) {
  return new Promise(resolve => {
    const def = arg.id ? CUTSCENES[arg.id] : arg;
    const panels = (typeof def?.panels === 'function' ? def.panels(G.state) : def?.panels) || [];
    if (!panels.length) { resolve(); return; }
    const layer = h('div', { class: 'cut-layer' }); const cv = h('canvas'); const hint = h('div', { class: 'cut-hint', text: 'Space / Click: next' }), skip = h('div', { class: 'cut-skip', text: 'Esc: skip' });
    layer.append(cv, hint, skip); uiRoot().append(layer); G.pushModal();
    if (def.music) R.music.play?.(def.music);
    bus.emit('cutscene:start', { id: def.id });
    let idx = 0, t = 0, prevT = 0, closed = false, prev = null, transT = 1;
    const st = { cap: 0, bub: 0 };
    const cur = () => panels[idx];
    const capOf = p => vars((typeof p.caption === 'function' ? p.caption() : p.caption) || '');
    const textLen = p => capOf(p).length;
    const enterPanel = () => { t = 0; st.cap = 0; transT = 0; const p = cur(); if (p.sfx) G.sfx(p.sfx); if (p.shake) shakeT = .5; };
    let shakeT = 0;
    const done = p => {
      const cl = textLen(p); const bubs = (p.bubbles || []); const lastB = bubs.length ? Math.max(...bubs.map(b => (b.at || 0) + vars(b.text).length / 40)) : 0;
      return st.cap >= cl && t >= lastB;
    };
    function advance() {
      if (closed) return;
      const p = cur();
      if (!done(p)) { st.cap = 9999; t = Math.max(t, 60); return; }
      prev = { p, t }; idx++;
      if (idx >= panels.length) return finish();
      enterPanel(); G.sfx('ui_click');
    }
    function finish() {
      if (closed) return; closed = true; layer.remove(); removeEventListener('keydown', onKey, true); G.popModal();
      bus.emit('cutscene:end', { id: def.id }); try { def.onEnd?.(); } catch (e) { console.error(e); } resolve();
    }
    function onKey(e) { e.stopPropagation(); if (['Space', 'Enter', 'KeyF', 'KeyE', 'NumpadEnter'].includes(e.code)) { e.preventDefault(); if (!e.repeat) advance(); } else if (e.code === 'Escape') { e.preventDefault(); finish(); } }
    addEventListener('keydown', onKey, true); layer.addEventListener('click', advance);
    let padPrev = false;
    enterPanel();
    let last = performance.now();
    const loop = now => {
      if (closed) return; requestAnimationFrame(loop);
      const dt = Math.min(.1, (now - last) / 1000); last = now; t += dt; transT = Math.min(1, transT + dt * 3); if (shakeT > 0) shakeT -= dt;
      const gp = navigator.getGamepads?.() ? [...navigator.getGamepads()].find(p => p) : null; if (gp) { const a = gp.buttons[0]?.pressed; if (a && !padPrev) advance(); padPrev = a; }
      const p = cur(); st.cap = Math.min(9999, st.cap + dt * 48);
      const dpr = Math.min(2, devicePixelRatio || 1), W = layer.clientWidth || G.w, H = layer.clientHeight || G.h;
      if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      halftone(ctx, W, H, t);
      // panel frame (16:9, as big as fits)
      let pw = Math.min(W * .94, (H * .9) * 16 / 9), ph = pw * 9 / 16; if (ph > H * .9) { ph = H * .9; pw = ph * 16 / 9; }
      const ease = 1 - Math.pow(1 - transT, 3);
      const px = (W - pw) / 2 + (1 - ease) * W * .25, py = (H - ph) / 2;
      const rot = ((idx * 37) % 5 - 2) * .004;
      // previous panel sliding out
      if (prev && transT < 1) drawPanel(ctx, prev.p, prev.t + t, (W - pw) / 2 - ease * W * 1.05, py, pw, ph, rot, 9999, st, 1);
      const sx = shakeT > 0 ? (Math.random() - .5) * 14 * shakeT : 0, sy = shakeT > 0 ? (Math.random() - .5) * 14 * shakeT : 0;
      drawPanel(ctx, p, t, px + sx, py + sy, pw, ph, rot, st.cap, st, ease);
      // page dots
      for (let i = 0; i < panels.length; i++) { ctx.beginPath(); ctx.arc(W / 2 + (i - (panels.length - 1) / 2) * 16, H - 14, i === idx ? 5 : 3.5, 0, 7); ctx.fillStyle = i === idx ? '#ffc53d' : 'rgba(255,244,220,.35)'; ctx.fill(); }
      hint.style.opacity = done(p) ? .85 : .25;
    };
    requestAnimationFrame(loop);
  });
}
function drawPanel(ctx, p, t, x, y, w, h, rot, capN, st, alpha) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(rot); ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = INK; ctx.fillRect(7, 9, w, h);
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, h); ctx.clip();
  const zoom = 1 + Math.min(t, 12) * (p.zoom ?? .006);
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(zoom, zoom); ctx.translate(-w / 2, -h / 2);
  try { p.draw?.(ctx, w, h, t); } catch (e) { if (!p._err) { p._err = 1; console.error(e); } }
  ctx.restore();
  // bubbles (fractions of panel size)
  for (const b of p.bubbles || []) {
    const at = b.at || 0; if (t < at) continue; const n = (t - at) * 40;
    const sc = Math.min(1, (t - at) * 7); ctx.save(); ctx.translate(b.x * w, b.y * h); ctx.scale(.6 + sc * .4, .6 + sc * .4); ctx.translate(-b.x * w, -b.y * h);
    drawBubble(ctx, b.x * w, b.y * h, b.tx * w, b.ty * h, vars(b.text), { size: Math.max(13, w * (b.size || .019)), maxW: w * (b.w || .3), style: b.style || 'say', n });
    ctx.restore();
  }
  ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeRect(0, 0, w, h);
  ctx.lineWidth = 2; ctx.strokeStyle = '#fff4dc'; ctx.strokeRect(5, 5, w - 10, h - 10);
  const cap = vars((typeof p.caption === 'function' ? p.caption() : p.caption) || ''); if (cap) drawCaption(ctx, w * (p.capX ?? .03), h * (p.capY ?? .04), w * (p.capW ?? .55), cap, capN, Math.max(15, w * .021));
  ctx.restore();
}

R.screens.cutscene = {
  open(arg = {}) { return enqueue(() => play(arg)); },
  close() {},
};
