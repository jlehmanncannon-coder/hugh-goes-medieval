// Modal crime minigames drawn on canvas: forgery (memory match), safecracking (dial), hacking (port-knock sequence),
// satellite insurance fraud (orbital nudge), plus the racket "pick a line" card and the crime briefing/result card.
// Each returns a Promise resolving to { success, score (0..1), aborted? }.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { modal, h, esc } from '../core/ui.js';
import { INK, GOLD, RED, TEAL, PAPER, box, circ, ell, poly, rr, fillStroke, ol, label, shade, bundleText } from './util.js';
import { makeRng } from '../core/math.js';

export const DISCLAIMERS = [
  'HU-9 does not endorse crime. HU-9 is merely doing crime. Results may vary.',
  'No peasants were harmed in the making of this crime. Some were inconvenienced.',
  'Ethics Subroutine notified. Ethics Subroutine snoozed for 10 minutes.',
  'This crime is carbon-neutral, because carbon has not been discovered yet.',
  'By continuing, the victim agrees to the Terms of Service they did not read.',
  'HU-9 apologizes for the inconvenience. The inconvenience is intentional.',
  'Crime is temporary. Progress is forever. Please rate your robbery.',
];
export const disclaimer = () => DISCLAIMERS[Math.floor(Math.random() * DISCLAIMERS.length)];

// ------------------------------------------------------------------ generic canvas minigame host
export function canvasGame({ title, help, w = 640, h: H = 400, init, update, draw, key, pointer }) {
  return new Promise(resolve => {
    const st = { t: 0, done: null, keys: new Set(), mouse: { x: 0, y: 0, down: false } };
    let raf = 0, last = performance.now(), m;
    const finish = res => { if (st.done) return; st.done = res; setTimeout(() => m.close(), res.delay ?? 700); };
    st.finish = finish;
    m = modal((el, close) => {
      el.innerHTML = `<div class="top"><h2>${esc(title)}</h2><button class="btn" style="font-size:14px;padding:5px 10px;min-height:34px">Abort</button></div><canvas width="${w * 2}" height="${H * 2}" style="width:${w}px;aspect-ratio:${w}/${H}" tabindex="0"></canvas><div class="help">${help}</div>`;
      el.querySelector('.btn').onclick = () => { st.done = { success: false, aborted: true, score: 0 }; close(); };
      const cv = el.querySelector('canvas'), ctx = cv.getContext('2d');
      const kd = e => { if (e.code === 'Escape') return; st.keys.add(e.code); if (!st.done) key?.(st, e.code); if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.code)) e.preventDefault(); };
      const ku = e => st.keys.delete(e.code);
      addEventListener('keydown', kd, true); addEventListener('keyup', ku, true);
      st.cleanup = () => { removeEventListener('keydown', kd, true); removeEventListener('keyup', ku, true); cancelAnimationFrame(raf); };
      const pt = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * w, y: (e.clientY - r.top) / r.height * H }; };
      cv.addEventListener('pointerdown', e => { const p = pt(e); st.mouse = { ...p, down: true }; cv.setPointerCapture(e.pointerId); if (!st.done) pointer?.(st, 'down', p.x, p.y); });
      cv.addEventListener('pointermove', e => { const p = pt(e); st.mouse.x = p.x; st.mouse.y = p.y; if (!st.done) pointer?.(st, 'move', p.x, p.y); });
      cv.addEventListener('pointerup', e => { const p = pt(e); st.mouse.down = false; if (!st.done) pointer?.(st, 'up', p.x, p.y); });
      cv.addEventListener('wheel', e => { e.preventDefault(); if (!st.done) pointer?.(st, 'wheel', e.deltaY, 0); }, { passive: false });
      init?.(st); if (R.econ) R.econ.minigame = st; // exposed for headless tests
      const loop = now => {
        raf = requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000); last = now; st.t += dt;
        if (!st.done) update?.(st, dt);
        ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.clearRect(0, 0, w, H); draw(ctx, st, w, H);
        if (st.done) { ctx.fillStyle = 'rgba(20,12,30,.55)'; ctx.fillRect(0, 0, w, H); label(ctx, st.done.success ? (st.done.msg || 'SUCCESS!') : (st.done.msg || 'BUSTED!'), w / 2, H / 2 + 12, 40, st.done.success ? GOLD : RED); }
      };
      raf = requestAnimationFrame(loop);
      setTimeout(() => cv.focus(), 0);
    }, { cls: 'ec-mg', onClose: () => { st.cleanup?.(); resolve(st.done || { success: false, aborted: true, score: 0 }); } });
    st.modal = m;
  });
}
const timerBar = (ctx, x, y, w, frac, col = TEAL) => { box(ctx, x, y, w, 14, '#1b1426', 7, 2.5); ctx.fillStyle = frac < .25 ? RED : col; rr(ctx, x + 3, y + 3, Math.max(0, (w - 6) * frac), 8, 4); ctx.fill(); };
const bg = (ctx, w, H, c1, c2) => { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, c1); g.addColorStop(1, c2); ctx.fillStyle = g; ctx.fillRect(0, 0, w, H); };

// ------------------------------------------------------------------ FORGERY: memorize the original, rebuild the copy
const PALETTES = ['#e0364c', '#3a7ac8', '#5bc06a', '#ffc53d', '#b05aff'];
function featureDraw(ctx, kind, v, x, y, s = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (kind === 'color') { box(ctx, -22, -16, 44, 32, PALETTES[v], 6); }
  else if (kind === 'symbol') {
    if (v === 0) { circ(ctx, 0, 0, 14, GOLD); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 17, Math.sin(a) * 17); ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23); ol(ctx, 3); ctx.stroke(); } }
    else if (v === 1) { ctx.beginPath(); ctx.arc(0, 0, 15, .6, Math.PI * 2 - .6); ctx.arc(8, 0, 11, Math.PI * 2 - 1, 1, true); ctx.closePath(); fillStroke(ctx, '#e8e8ff'); }
    else if (v === 2) { ell(ctx, 2, 6, 15, 10, '#fff'); ctx.beginPath(); ctx.moveTo(-8, 2); ctx.quadraticCurveTo(-14, -14, -6, -18); ol(ctx, 7); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.stroke(); poly(ctx, [-8, -18, -16, -15, -8, -14], '#ff9a3a', 2); }
    else if (v === 3) { poly(ctx, [-16, 10, -16, -8, -8, 0, 0, -14, 8, 0, 16, -8, 16, 10], GOLD); }
    else { ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-20, 0, -12, -16, 0, -6); ctx.bezierCurveTo(12, -16, 20, 0, 0, 14); fillStroke(ctx, RED); }
  } else if (kind === 'frame') {
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    if (v === 0) { rr(ctx, -22, -16, 44, 32, 2); ctx.stroke(); }
    else if (v === 1) { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; circ(ctx, Math.cos(a) * 20, Math.sin(a) * 14, 3, GOLD, 1.5); } }
    else if (v === 2) { ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(-22 + i * 44 / 12, i % 2 ? -10 : -16); ctx.stroke(); ctx.beginPath(); for (let i = 0; i <= 12; i++) ctx.lineTo(-22 + i * 44 / 12, i % 2 ? 10 : 16); ctx.stroke(); }
    else { rr(ctx, -22, -16, 44, 32, 12); ctx.lineWidth = 6; ctx.stroke(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); }
  } else if (kind === 'sig') {
    const r = makeRng(v * 977 + 3); ctx.beginPath(); ctx.moveTo(-22, 4);
    for (let i = 0; i < 7; i++) ctx.quadraticCurveTo(-22 + i * 7 + 3, r.range(-16, 14), -18 + i * 7, r.range(-6, 8));
    ctx.lineWidth = 2.5; ctx.strokeStyle = '#2a2a6a'; ctx.stroke();
    if (v % 2) { ctx.beginPath(); ctx.moveTo(-20, 12); ctx.lineTo(22, 10); ctx.stroke(); }
  }
  ctx.restore();
}
const FEAT = [['color', 5, 'Ink / paint'], ['symbol', 5, 'Emblem'], ['frame', 4, 'Border'], ['sig', 4, 'Signature']];
export function forgery({ doc = 'will', time = 16, memo = 3.2 } = {}) {
  const docName = { will: 'Last Will & Testament', painting: 'Priceless Masterpiece', banknote: 'Banknote (Totally Real)', bills: 'Currency, Fresh From The Copier' }[doc] || 'Document';
  return canvasGame({
    title: `Forgery: ${docName}`, help: 'Memorize the original, then rebuild it. Click a feature (or press 1–4) to cycle it. Enter / Submit when it matches.', w: 680, h: 400,
    init(st) { st.orig = FEAT.map(f => Math.floor(Math.random() * f[1])); st.copy = FEAT.map((f, i) => (st.orig[i] + 1 + Math.floor(Math.random() * (f[1] - 1))) % f[1]); st.phase = 'memo'; st.pt = memo; st.left = time; },
    update(st, dt) { if (st.phase === 'memo') { st.pt -= dt; if (st.pt <= 0) st.phase = 'copy'; } else { st.left -= dt; if (st.left <= 0) submit(st); } },
    key(st, c) { if (st.phase !== 'copy') { if (c === 'Space' || c === 'Enter') st.phase = 'copy'; return; } const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(c); if (i >= 0) cycle(st, i); if (c === 'Enter') submit(st); },
    pointer(st, type, x, y) {
      if (type !== 'down') return; if (st.phase !== 'copy') { st.phase = 'copy'; return; }
      if (x > 470 && y > 330) return submit(st);
      for (let i = 0; i < 4; i++) { const fx = 365 + (i % 2) * 140, fy = 120 + Math.floor(i / 2) * 110; if (Math.abs(x - fx) < 60 && Math.abs(y - fy) < 48) cycle(st, i); }
    },
    draw(ctx, st, w, H) {
      bg(ctx, w, H, '#4a3a2a', '#2a1e14');
      const showOrig = st.phase === 'memo';
      const docAt = (x, vals, title) => {
        ctx.save(); ctx.translate(x, 0);
        box(ctx, 20, 40, 290, 290, doc === 'banknote' || doc === 'bills' ? '#cfe8c0' : PAPER, 10, 4);
        label(ctx, title, 165, 68, 15, GOLD);
        for (let i = 0; i < 4; i++) { const fx = 95 + (i % 2) * 140, fy = 120 + Math.floor(i / 2) * 110; box(ctx, fx - 60, fy - 46, 120, 92, 'rgba(0,0,0,.06)', 10, 2); if (vals) featureDraw(ctx, FEAT[i][0], vals[i], fx, fy, 1.6); else label(ctx, '?', fx, fy + 10, 34, '#9a8a7a'); }
        ctx.restore();
      };
      if (showOrig) { docAt(0, st.orig, 'ORIGINAL'); docAt(330, null, 'YOUR COPY'); label(ctx, `Memorize! ${Math.ceil(st.pt)}`, w / 2, 26, 22, GOLD); }
      else {
        ctx.save(); ctx.globalAlpha = .5; ctx.translate(20, 60); ctx.scale(.7, .7); docAt(-20, null, 'ORIGINAL'); ctx.restore(); docAt(270, st.copy, 'YOUR COPY');
        for (let i = 0; i < 4; i++) { const fx = 365 + (i % 2) * 140, fy = 120 + Math.floor(i / 2) * 110; label(ctx, `${i + 1}: ${FEAT[i][2]}`, fx, fy + 60, 11, PAPER); }
        timerBar(ctx, 20, 12, 420, st.left / time, GOLD);
        box(ctx, 480, 340, 180, 48, GOLD, 12, 3); label(ctx, 'SUBMIT ⏎', 570, 371, 18, INK);
      }
      if (st.done) { for (let i = 0; i < 4; i++) { const fx = 365 + (i % 2) * 140, fy = 120 + Math.floor(i / 2) * 110; label(ctx, st.copy[i] === st.orig[i] ? '✔' : '✘', fx + 44, fy - 24, 26, st.copy[i] === st.orig[i] ? '#5bff8a' : RED); } }
    },
  });
  function cycle(st, i) { st.copy[i] = (st.copy[i] + 1) % FEAT[i][1]; G.sfx('ui_click'); }
  function submit(st) { const ok = st.copy.filter((v, i) => v === st.orig[i]).length; const score = ok / 4 * (st.left > 0 ? 1 + st.left / time * .25 : 1); st.finish({ success: ok >= 2, score: Math.min(1.25, score), msg: ok === 4 ? 'PERFECT FAKE!' : ok >= 2 ? `${ok}/4: CLOSE ENOUGH` : `${ok}/4: OBVIOUS FAKE`, delay: 1400 }); }
}

// ------------------------------------------------------------------ SAFECRACKING: listen for the click
export function safecrack({ numbers = 3, tolerance = 1, time = 35, theme = 0 } = {}) {
  return canvasGame({
    title: 'Safecracking', help: 'Turn the dial with A/D, arrows, mouse wheel or drag. When the stethoscope lights up and the dial shivers, press Space / F / click LOCK. 3 wrong locks trips the alarm early.', w: 640, h: 400,
    init(st) { st.combo = Array.from({ length: numbers }, () => 4 + Math.floor(Math.random() * 32)); st.i = 0; st.ang = 0; st.v = 0; st.strikes = 0; st.left = time; st.flashOk = 0; st.flashBad = 0; st.lastTick = -1; },
    update(st, dt) {
      const k = st.keys; let dir = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      st.v += dir * 90 * dt; st.v *= Math.exp(-6 * dt); st.ang = (st.ang + st.v * dt * 4 + 40) % 40;
      const n = Math.round(st.ang) % 40; if (n !== st.lastTick) { st.lastTick = n; if (near(st)) G.sfx('ui_click'); }
      st.left -= dt; if (st.left <= 0) st.finish({ success: false, score: 0, msg: 'OUT OF TIME', alarm: true });
      st.flashOk -= dt; st.flashBad -= dt;
    },
    key(st, c) { if (c === 'Space' || c === 'KeyF' || c === 'KeyE' || c === 'Enter') lock(st); if (c === 'KeyD' || c === 'ArrowRight') st.v += 6; if (c === 'KeyA' || c === 'ArrowLeft') st.v -= 6; },
    pointer(st, type, x, y) {
      if (type === 'wheel') { st.ang = (st.ang + Math.sign(x) * .5 + 40) % 40; return; }
      if (type === 'down' && x > 440 && y > 300) return lock(st);
      if (type === 'down') st.drag = Math.atan2(y - 200, x - 220);
      if (type === 'move' && st.mouse.down && st.drag != null) { const a = Math.atan2(y - 200, x - 220); let d = a - st.drag; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; st.ang = (st.ang + d / (Math.PI * 2) * 40 + 40) % 40; st.drag = a; }
      if (type === 'up') st.drag = null;
    },
    draw(ctx, st, w, H) {
      bg(ctx, w, H, theme >= 5 ? '#1a2a3a' : '#3a3440', '#1a1622');
      box(ctx, 60, 40, 320, 320, theme >= 4 ? '#7a8a9a' : '#6a6a7a', 26, 4); box(ctx, 76, 56, 288, 288, shade(theme >= 4 ? '#7a8a9a' : '#6a6a7a', .8), 22, 3);
      const hot = near(st), shiver = hot ? Math.sin(st.t * 80) * 1.5 : 0;
      ctx.save(); ctx.translate(220 + shiver, 200); circ(ctx, 0, 0, 112, '#c9d3dc', 4); circ(ctx, 0, 0, 96, '#e8eef4', 3);
      ctx.rotate(-st.ang / 40 * Math.PI * 2);
      for (let i = 0; i < 40; i++) { ctx.save(); ctx.rotate(i / 40 * Math.PI * 2); ctx.fillStyle = INK; ctx.fillRect(-1, -94, 2, i % 5 ? 8 : 16); if (i % 5 === 0) { ctx.font = '900 13px Nunito'; ctx.textAlign = 'center'; ctx.fillText(i, 0, -66); } ctx.restore(); }
      circ(ctx, 0, 0, 30, '#9aa4b0', 3); box(ctx, -6, -44, 12, 30, '#6a7480', 4, 2.5); ctx.restore();
      poly(ctx, [220, 82, 212, 66, 228, 66], RED, 2.5);
      // stethoscope meter
      const glow = hot ? 1 : Math.max(0, 1 - dist40(st) / 6);
      box(ctx, 420, 60, 190, 90, '#1b1426', 12, 3); label(ctx, 'STETHOSCOPE', 515, 84, 13, PAPER);
      for (let i = 0; i < 10; i++) { ctx.fillStyle = i / 10 < glow ? (hot ? '#5bff8a' : GOLD) : '#3a3050'; rr(ctx, 434 + i * 17, 100, 13, 34, 4); ctx.fill(); }
      label(ctx, 'COMBINATION', 515, 182, 13, PAPER);
      for (let i = 0; i < numbers; i++) { box(ctx, 440 + i * 56, 192, 46, 40, i < st.i ? '#5bc06a' : '#2a2140', 8, 3); label(ctx, i < st.i ? String(st.combo[i]) : '??', 463 + i * 56, 219, 16, PAPER); }
      label(ctx, `Strikes: ${'✘'.repeat(st.strikes)}${'·'.repeat(3 - st.strikes)}`, 515, 262, 15, st.strikes ? RED : PAPER);
      box(ctx, 450, 300, 160, 56, st.flashOk > 0 ? '#5bff8a' : st.flashBad > 0 ? RED : GOLD, 12, 3); label(ctx, 'LOCK', 530, 336, 22, INK);
      timerBar(ctx, 60, 14, 320, st.left / time);
    },
  });
  function dist40(st) { const n = st.combo[st.i] ?? 0; const d = Math.abs(st.ang - n); return Math.min(d, 40 - d); }
  function near(st) { return st.i < numbers && dist40(st) <= tolerance; }
  function lock(st) {
    if (near(st)) { st.i++; st.flashOk = .3; G.sfx('pickup'); if (st.i >= numbers) st.finish({ success: true, score: 1 + st.left / time * .3, msg: 'CLICK. OPEN!' }); }
    else { st.strikes++; st.flashBad = .3; G.sfx('empty'); if (st.strikes >= 3) st.finish({ success: false, score: 0, msg: 'ALARM!', alarm: true }); }
  }
}

// ------------------------------------------------------------------ HACKING: port-knock sequence (watch, then repeat)
const HACK_LINES = [['> ssh guest@castle', '> password: ********', 'ACCESS DENIED (wrong century)'], ['> sudo please', 'HU-9 is not in the sudoers file. This incident will be reported.', '> sudo pretty please'], ['> ping overmind', 'REPLY: CONSUME', '> mark as spam']];
export function hack({ rounds = 3, start = 3, time = 40, ports = 4, theme = 4 } = {}) {
  const cols = ['#5bff8a', '#ffc53d', '#3ab8ff', '#ff5ac8', '#ff8a3a'];
  return canvasGame({
    title: theme >= 6 ? 'Hive Mind Intrusion' : theme >= 5 ? 'Mission Control Intrusion' : 'Mainframe Intrusion', help: `Watch the port sequence, then repeat it: click the ports or press 1–${ports}. ${rounds} rounds. One mistake resets the round; two and security notices.`, w: 640, h: 400,
    init(st) { st.round = 0; st.mistakes = 0; st.left = time; st.log = [...HACK_LINES[Math.min(2, Math.max(0, theme - 4))]]; newRound(st); },
    update(st, dt) {
      st.left -= dt; if (st.left <= 0) return st.finish({ success: false, score: 0, msg: 'TRACE COMPLETE', alarm: true });
      if (st.phase === 'show') { st.pt -= dt; if (st.pt <= 0) { st.si++; st.pt = .55; if (st.si >= st.seq.length) { st.phase = 'input'; st.lit = -1; } else { st.lit = st.seq[st.si]; G.sfx('ui_click'); } } if (st.pt < .18) st.lit = -1; }
      st.press -= dt;
    },
    key(st, c) { const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(c); if (i >= 0 && i < ports) tap(st, i); },
    pointer(st, type, x, y) { if (type !== 'down') return; for (let i = 0; i < ports; i++) { const px = portX(i), py = 300; if (Math.hypot(x - px, y - py) < 40) tap(st, i); } },
    draw(ctx, st, w, H) {
      bg(ctx, w, H, theme >= 6 ? '#1a0a2a' : '#06140c', '#02060a');
      ctx.font = '700 13px monospace'; ctx.textAlign = 'left';
      const lines = st.log.slice(-8); lines.forEach((l, i) => { ctx.fillStyle = theme >= 6 ? '#d08aff' : '#5bff8a'; ctx.fillText(l, 24, 40 + i * 18); });
      if (Math.sin(st.t * 8) > 0) { ctx.fillRect(24 + ctx.measureText(lines[lines.length - 1] || '').width + 4, 30 + (lines.length - 1) * 18, 8, 13); }
      label(ctx, `ROUND ${Math.min(st.round + 1, rounds)}/${rounds}`, 540, 40, 16, GOLD);
      label(ctx, st.phase === 'show' ? 'WATCH...' : 'REPEAT!', 540, 64, 16, st.phase === 'show' ? '#3ab8ff' : '#5bff8a');
      for (let i = 0; i < ports; i++) {
        const px = portX(i), on = st.lit === i || (st.press > 0 && st.pressed === i);
        ctx.save(); if (on) { ctx.shadowColor = cols[i]; ctx.shadowBlur = 24; }
        box(ctx, px - 36, 264, 72, 72, on ? cols[i] : shade(cols[i], .35), 14, 3); ctx.restore();
        label(ctx, String(i + 1), px, 308, 22, on ? INK : PAPER);
      }
      // progress dots
      st.seq.forEach((v, i) => circ(ctx, 320 - st.seq.length * 9 + i * 18, 236, 6, i < st.inp.length ? cols[st.seq[i]] : '#2a3a2a', 2));
      timerBar(ctx, 24, 370, 592, st.left / time, '#5bff8a');
    },
  });
  function portX(i) { return 320 + (i - (ports - 1) / 2) * 96; }
  function newRound(st) { const n = start + st.round; st.seq = Array.from({ length: n }, () => Math.floor(Math.random() * ports)); st.inp = []; st.phase = 'show'; st.si = -1; st.pt = .6; st.lit = -1; st.log.push(`> knock --ports ${n} --politely`); }
  function tap(st, i) {
    if (st.phase !== 'input') return; st.pressed = i; st.press = .2; G.sfx('ui_click');
    if (st.seq[st.inp.length] === i) { st.inp.push(i); if (st.inp.length === st.seq.length) { st.round++; st.log.push(`PORT SEQUENCE ACCEPTED (${st.round}/${rounds})`); if (st.round >= rounds) st.finish({ success: true, score: 1 + st.left / time * .3 - st.mistakes * .1, msg: 'ACCESS GRANTED' }); else newRound(st); } }
    else { st.mistakes++; st.log.push('ERR: unexpected knock. Apologizing to firewall...'); G.sfx('empty'); if (st.mistakes >= 2) st.finish({ success: false, score: 0, msg: 'INTRUSION DETECTED', alarm: true }); else { st.inp = []; st.phase = 'show'; st.si = -1; st.pt = .8; } }
  }
}

// ------------------------------------------------------------------ SATELLITE INSURANCE FRAUD: crash your insured satellite into junk
export function insurance({ time = 22, fuel = 4 } = {}) {
  return canvasGame({
    title: 'Satellite Insurance "Accident"', help: 'Your heavily insured satellite must have a tragic accident. Click (or WASD / arrows) to fire thrusters toward a direction. Hit space junk. Bonus: hit the RIVALSAT.', w: 640, h: 400,
    init(st) {
      st.sat = { x: 120, y: 200, vx: 30, vy: -18 }; st.fuel = fuel; st.left = time; st.junk = []; st.burn = 0;
      for (let i = 0; i < 6; i++) st.junk.push({ x: 300 + Math.random() * 300, y: 40 + Math.random() * 320, vx: -10 - Math.random() * 20, vy: (Math.random() - .5) * 30, r: 10 + Math.random() * 8, rot: Math.random() * 6, rival: false });
      st.junk.push({ x: 560, y: 80 + Math.random() * 240, vx: -14, vy: (Math.random() - .5) * 20, r: 16, rot: 0, rival: true });
    },
    update(st, dt) {
      const s = st.sat; s.x += s.vx * dt; s.y += s.vy * dt; st.burn -= dt;
      if (s.x < 14 || s.x > 626) s.vx *= -1; if (s.y < 14 || s.y > 386) s.vy *= -1;
      for (const j of st.junk) { j.x += j.vx * dt; j.y += j.vy * dt; j.rot += dt; if (j.x < 10) j.x = 630; if (j.y < 10 || j.y > 390) j.vy *= -1; if (Math.hypot(j.x - s.x, j.y - s.y) < j.r + 14) { G.sfx('explosion'); return st.finish({ success: true, score: (j.rival ? 1.6 : 1) * (1 + st.fuel * .05), msg: j.rival ? 'RIVALSAT DOWN! DOUBLE CLAIM!' : 'TRAGIC ACCIDENT!', delay: 1300 }); } }
      st.left -= dt; if (st.left <= 0) st.finish({ success: false, score: 0, msg: 'SATELLITE SURVIVED (UGH)' });
    },
    key(st, c) { const d = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] }[c]; if (d) thrust(st, Math.atan2(d[1], d[0])); },
    pointer(st, type, x, y) { if (type === 'down') thrust(st, Math.atan2(y - st.sat.y, x - st.sat.x)); },
    draw(ctx, st, w, H) {
      bg(ctx, w, H, '#0a0a24', '#14082a'); const r = makeRng(5); ctx.fillStyle = '#fff'; for (let i = 0; i < 80; i++) { ctx.globalAlpha = .3 + r() * .7; ctx.fillRect(r() * w, r() * H, 1.5, 1.5); } ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(-60, 460, 220, 0, 7); ctx.fillStyle = '#2a6aba'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
      for (const j of st.junk) { ctx.save(); ctx.translate(j.x, j.y); ctx.rotate(j.rot);
        if (j.rival) { box(ctx, -8, -8, 16, 16, '#e0364c', 3, 2.5); box(ctx, -30, -5, 20, 10, '#3a5a9a', 2, 2); box(ctx, 10, -5, 20, 10, '#3a5a9a', 2, 2); ctx.rotate(-j.rot); label(ctx, 'RIVALSAT', 0, -18, 10, RED); }
        else { poly(ctx, [-j.r, -j.r * .4, -j.r * .3, -j.r, j.r, -j.r * .5, j.r * .7, j.r * .8, -j.r * .5, j.r], '#8a8a96', 2.5); }
        ctx.restore(); }
      const s = st.sat; ctx.save(); ctx.translate(s.x, s.y);
      if (st.burn > 0) { ctx.save(); ctx.rotate(st.burnA + Math.PI); poly(ctx, [10, -5, 30 + Math.random() * 8, 0, 10, 5], '#ffa03a', 2); ctx.restore(); }
      box(ctx, -9, -9, 18, 18, GOLD, 3, 2.5); box(ctx, -34, -6, 22, 12, '#3a7ac8', 2, 2); box(ctx, 12, -6, 22, 12, '#3a7ac8', 2, 2); label(ctx, '$', 0, 5, 12, INK); ctx.restore();
      label(ctx, 'INSURED FOR: A LOT', s.x, s.y - 20, 10, GOLD);
      timerBar(ctx, 20, 14, 400, st.left / time, TEAL);
      ctx.textAlign = 'left'; label(ctx, `THRUSTER FUEL: ${'■'.repeat(st.fuel)}${'□'.repeat(fuel - st.fuel)}`, 530, 26, 12, PAPER);
    },
  });
  function thrust(st, a) { if (st.fuel <= 0) { G.sfx('empty'); return; } st.fuel--; st.sat.vx += Math.cos(a) * 70; st.sat.vy += Math.sin(a) * 70; st.burn = .35; st.burnA = a; G.sfx('dodge'); }
}

// ------------------------------------------------------------------ racket: pick a menacing-but-polite line
export function racketChoice({ who, intro, lines, bonusOdds = 0 }) {
  return new Promise(resolve => {
    let picked = null;
    modal((el, close) => {
      el.append(h('h2', {}, `Protection Offer: ${who}`), h('p', { class: 'ec-quote' }, intro));
      for (const l of lines) {
        const odds = Math.max(.05, Math.min(.95, l.odds + bonusOdds));
        const b = h('button', { class: 'ec-choice' }, h('small', {}, `${Math.round(odds * 100)}% · ${l.mult >= 1.4 ? '$$$' : l.mult >= 1 ? '$$' : '$'}`), `"${l.t}"`);
        b.onclick = () => { picked = { success: Math.random() < odds, mult: l.mult, line: l.t }; close(); };
        el.append(b);
      }
      el.append(h('p', { class: 'fine' }, 'Odds improve with heat stars (fear) and crew. If they refuse, their "cousins" will want a word.'));
    }, { cls: 'ec-card', onClose: () => resolve(picked || { aborted: true }) });
  });
}

// ------------------------------------------------------------------ R.screens.crime: briefing & result card
let card = null;
R.screens.crime = {
  open({ mode = 'brief', crime, reward, success, text, onStart, onClose } = {}) {
    card?.close();
    const sc = G.scene; if (sc?.player) sc.player.busy = true;
    card = modal((el, close) => {
      if (mode === 'brief') {
        const st = G.state.crimes[crime.id], cd = st?.cooldownUntil > G.state.stats.playTime;
        el.append(h('h2', {}, crime.name), h('p', { class: 'ec-quote' }, crime.desc));
        el.append(h('p', {}, h('b', {}, 'The job: '), crime.how));
        el.append(h('p', {}, h('b', {}, 'Estimated take: '), bundleText(crime.estimate()), st?.done ? ` (done ${st.done}×; repeat jobs pay a bit less)` : ' (first-time bonus!)'));
        const btns = h('div', { class: 'ec-btns' });
        const go = h('button', { class: 'btn', disabled: !!cd }, cd ? `Cooling down (${Math.ceil(st.cooldownUntil - G.state.stats.playTime)}s)` : "Let's do crimes");
        go.onclick = () => { close(); onStart?.(); };
        btns.append(go, h('button', { class: 'btn', style: 'background:#8a7aa8', onclick: close }, 'Not now'));
        el.append(btns, h('p', { class: 'fine' }, disclaimer()));
      } else {
        el.append(h('h2', { style: `color:${success ? GOLD : RED}` }, success ? `${crime.name}: Success!` : `${crime.name}: Botched`), h('p', {}, text || ''));
        if (reward && Object.keys(reward).length) el.append(h('p', { style: 'font-size:20px;font-weight:900;color:#ffc53d' }, bundleText(reward)));
        el.append(h('div', { class: 'ec-btns' }, h('button', { class: 'btn', onclick: close }, success ? 'Very professional' : 'Noted')), h('p', { class: 'fine' }, disclaimer()));
      }
    }, { cls: 'ec-card', onClose: () => { card = null; if (sc?.player) sc.player.busy = false; onClose?.(); } });
    G.sfx('ui_open');
  },
  close() { card?.close(); },
};
