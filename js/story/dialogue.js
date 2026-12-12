// Dialogue screen: bottom-of-screen box, two portrait slots (NPC left, Hugh right), typewriter text,
// choices via keyboard/mouse. Pauses the game. R.screens.dialogue.open({id}) or ({lines, speaker, choices}).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { h, uiRoot, injectCSS } from '../core/ui.js';
import { enqueue, vars, parseScript } from './util.js';
import { speakerInfo } from './speakers.js';

injectCSS('story-dialogue', `
.dlg-layer{position:absolute;inset:0;z-index:40;pointer-events:auto;cursor:pointer;background:linear-gradient(to top,rgba(10,6,20,.8),rgba(10,6,20,.35) 30%,rgba(10,6,20,0) 50%)}
.dlg{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);width:min(980px,96vw);display:flex;align-items:flex-end;gap:10px;animation:dlgIn .22s cubic-bezier(.2,1.4,.4,1)}
@keyframes dlgIn{from{transform:translate(-50%,40px);opacity:0}}
.dlg-port{width:132px;height:132px;flex:0 0 132px;border:4px solid #1b1426;border-radius:18px;background:#3a2f58;box-shadow:0 6px 0 #1b1426;transition:filter .2s,transform .2s,opacity .2s;position:relative;overflow:hidden}
.dlg-port.dim{filter:brightness(.62) saturate(.7);transform:scale(.88) translateY(8px)}
.dlg-port.hidden{opacity:0;visibility:hidden}
.dlg-port canvas{width:100%;height:100%;display:block}
.dlg-port.right{background:#1f4a4e}
.dlg-box{flex:1;position:relative;background:#fff4dc;color:#1b1426;border:4px solid #1b1426;border-radius:18px;box-shadow:0 6px 0 #1b1426;padding:20px 22px 14px;min-height:132px;font:600 19px/1.4 Nunito,system-ui,sans-serif}
.dlg-name{position:absolute;top:-19px;left:18px;font:21px/1 'Luckiest Guy',system-ui;letter-spacing:.5px;padding:7px 14px 4px;border:3px solid #1b1426;border-radius:10px;color:#1b1426;box-shadow:0 3px 0 #1b1426;transform:rotate(-1.5deg)}
.dlg-name.right{left:auto;right:18px;transform:rotate(1.5deg)}
.dlg-text{min-height:54px;white-space:pre-wrap}
.dlg-text.narr{font-style:italic;color:#4a3a6a}
.dlg-text b{color:#b8263a}
.dlg-text .sys{font-family:ui-monospace,Consolas,monospace;font-size:.88em;background:#1b1426;color:#7ff5e8;padding:0 5px;border-radius:4px}
.dlg-hint{position:absolute;right:14px;bottom:6px;font:800 12px Nunito;color:#8a7aa8;animation:dlgBob 1s ease-in-out infinite}
@keyframes dlgBob{50%{transform:translateY(-3px)}}
.dlg-choices{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.dlg-choice{all:unset;cursor:pointer;font:800 17px/1.25 Nunito,system-ui;padding:7px 12px 7px 34px;border:3px solid #1b1426;border-radius:10px;background:#efe0bd;position:relative;transition:transform .08s}
.dlg-choice:before{content:attr(data-n);position:absolute;left:8px;top:50%;transform:translateY(-50%);width:18px;height:18px;border-radius:50%;background:#1b1426;color:#fff4dc;font-size:12px;display:grid;place-items:center;line-height:18px;text-align:center}
.dlg-choice.sel,.dlg-choice:hover{background:#ffc53d;transform:translateX(6px)}
.dlg-choice .tag{font-weight:900;color:#8a3a9a;margin-right:4px}
.dlg-skip{position:absolute;top:12px;right:16px;font:800 12px Nunito;color:#fff4dc;opacity:.7;background:#1b1426;border-radius:8px;padding:4px 8px}
@media (max-width:640px){.dlg-port{width:84px;height:84px;flex-basis:84px}.dlg-box{font-size:16px;padding:18px 14px 12px}.dlg-port.dim{display:none}}
`);

const PS = 132; // portrait css px
let current = null;

function resolveLines(def) {
  let lines = typeof def.lines === 'function' ? def.lines(G.state) : def.lines;
  if (typeof lines === 'string') lines = parseScript(lines, def.speaker);
  return (lines || []).filter(l => !l.if || l.if(G.state)).map(l => typeof l === 'string' ? { who: def.speaker || 'narr', text: l } : l);
}
function tokenize(text) { // *bold* and [sys] spans -> [{ch, cls}]
  const out = []; let cls = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '*') { cls = cls === 'b' ? '' : 'b'; continue; }
    if (c === '[' ) { cls = 'sys'; continue; } if (c === ']' && cls === 'sys') { cls = ''; continue; }
    out.push({ ch: c, cls });
  }
  return out;
}
function renderTokens(tokens, n) {
  let html = '', open = '';
  const esc = c => c === '<' ? '&lt;' : c === '>' ? '&gt;' : c === '&' ? '&amp;' : c;
  const close = c => c === 'b' ? '</b>' : c ? '</span>' : '';
  for (let i = 0; i < n && i < tokens.length; i++) {
    const t = tokens[i];
    if (t.cls !== open) { html += close(open); if (t.cls) html += t.cls === 'b' ? '<b>' : '<span class="sys">'; open = t.cls; }
    html += esc(t.ch);
  }
  return html + close(open);
}
function show(arg) {
  return new Promise(resolve => {
    let def = arg.id ? R.dialogue[arg.id] : arg;
    if (!def) { console.warn('[dialogue] missing', arg.id); resolve(); return; }
    const scene = G.scene;
    const layer = h('div', { class: 'dlg-layer' });
    const portL = h('div', { class: 'dlg-port hidden' }), portR = h('div', { class: 'dlg-port right hidden' });
    const cvL = h('canvas'), cvR = h('canvas'); portL.append(cvL); portR.append(cvR);
    const dpr = Math.min(2, devicePixelRatio || 1); for (const c of [cvL, cvR]) { c.width = c.height = PS * dpr; }
    const name = h('div', { class: 'dlg-name' }), text = h('div', { class: 'dlg-text' }), choicesEl = h('div', { class: 'dlg-choices' }), hint = h('div', { class: 'dlg-hint', text: '▶ Space / Click   ·   Esc: skip' });
    const box = h('div', { class: 'dlg-box' }, name, text, choicesEl, hint);
    const wrap = h('div', { class: 'dlg' }, portL, box, portR);
    layer.append(wrap); uiRoot().append(layer);
    G.pushModal();
    const st = { def, lines: [], i: -1, tokens: [], n: 0, typing: false, choices: null, sel: 0, leftWho: null, rightWho: null, cur: null, t: 0, closed: false };
    current = st; st.finish = () => finish();
    bus.emit('dialogue:start', { id: def.id });

    function load(d) {
      st.def = d; st.lines = resolveLines(d).map(l => ({ ...l, text: vars(l.text) })); st.i = -1; st.choices = null;
      // pre-pick the left portrait so it is visible from the first line
      const firstNpc = st.lines.find(l => l.who !== 'hugh' && l.who !== 'narr' && l.who !== 'ethics');
      st.leftWho = firstNpc ? firstNpc.who : (d.speaker && d.speaker !== 'hugh' && d.speaker !== 'narr' ? d.speaker : st.leftWho);
      next();
    }
    function setLine(l) {
      st.cur = l; l.do?.(scene);
      const info = speakerInfo(l.who);
      const side = l.who === 'narr' ? 'none' : info.side;
      if (side === 'left') st.leftWho = l.who; else if (side === 'right') st.rightWho = l.who;
      if (st.rightWho == null && st.lines.some(x => x.who === 'hugh')) st.rightWho = 'hugh';
      portL.classList.toggle('hidden', !st.leftWho); portR.classList.toggle('hidden', !st.rightWho);
      portL.classList.toggle('dim', side !== 'left'); portR.classList.toggle('dim', side !== 'right');
      name.textContent = info.name || ''; name.style.display = info.name ? '' : 'none'; name.style.background = info.color;
      name.classList.toggle('right', side === 'right');
      text.classList.toggle('narr', l.who === 'narr');
      st.tokens = tokenize(l.text || ''); st.n = 0; st.typing = true; st.acc = 0; choicesEl.innerHTML = ''; hint.style.display = 'none';
      if (l.sfx) G.sfx(l.sfx);
      if (l.shake && scene?.shake) scene.shake(l.shake, .3);
    }
    function next() {
      st.i++;
      if (st.i < st.lines.length) { setLine(st.lines[st.i]); return; }
      const ch = (st.def.choices || []).filter(c => !c.if || c.if(G.state));
      if (ch.length && !st.choices) { showChoices(ch); return; }
      finish();
    }
    function showChoices(ch) {
      st.choices = ch; st.sel = 0; hint.style.display = 'none'; choicesEl.innerHTML = '';
      if (!st.cur) { name.style.display = 'none'; }
      ch.forEach((c, i) => {
        const b = h('button', { class: 'dlg-choice', 'data-n': i + 1, onclick: e => { e.stopPropagation(); choose(i); }, onmouseenter: () => { st.sel = i; mark(); } });
        if (c.tag) b.append(h('span', { class: 'tag', text: c.tag }));
        b.append(vars(c.text)); choicesEl.append(b);
      });
      mark();
    }
    function mark() { [...choicesEl.children].forEach((b, i) => b.classList.toggle('sel', i === st.sel)); }
    function choose(i) {
      const c = st.choices?.[i]; if (!c) return; G.sfx('ui_click');
      st.choices = null; choicesEl.innerHTML = '';
      if (c.next) { try { c.action?.(scene); } catch (e) { console.error(e); } const nd = typeof c.next === 'string' ? R.dialogue[c.next] : c.next; if (nd) { load(nd); return; } }
      finish(c);
    }
    function finish(choice) {
      if (st.closed) return; st.closed = true; current = null;
      layer.remove(); removeEventListener('keydown', onKey, true); G.popModal();
      const d = st.def;
      bus.emit('dialogue:end', { id: d.id });
      try { if (choice && !choice.next) choice.action?.(scene); } catch (e) { console.error(e); }
      try { d.onEnd?.(scene); } catch (e) { console.error(e); }
      if (d.then) { const nd = typeof d.then === 'string' ? d.then : d.then(G.state); if (nd) R.screens.dialogue.open({ id: nd }); }
      resolve(choice);
    }
    function advance() {
      if (st.closed) return;
      if (st.choices) { choose(st.sel); return; }
      if (st.typing) { st.n = st.tokens.length; st.typing = false; text.innerHTML = renderTokens(st.tokens, st.n); afterType(); return; }
      next();
    }
    function afterType() {
      const last = st.i >= st.lines.length - 1; const ch = (st.def.choices || []).filter(c => !c.if || c.if(G.state));
      if (last && ch.length) showChoices(ch); else hint.style.display = '';
    }
    function skipAll() {
      if (st.choices) return; // must choose
      const ch = (st.def.choices || []).filter(c => !c.if || c.if(G.state));
      if (ch.length) { st.i = st.lines.length - 1; st.typing = false; st.n = st.tokens.length; if (st.cur) text.innerHTML = renderTokens(st.tokens, st.n); showChoices(ch); }
      else finish();
    }
    function onKey(e) {
      e.stopPropagation();
      const k = e.code;
      if (['Space', 'Enter', 'NumpadEnter', 'KeyF', 'KeyE'].includes(k)) { e.preventDefault(); if (!e.repeat) advance(); }
      else if (k === 'Escape') { e.preventDefault(); skipAll(); }
      else if (st.choices && (k === 'ArrowUp' || k === 'KeyW')) { e.preventDefault(); st.sel = (st.sel + st.choices.length - 1) % st.choices.length; mark(); }
      else if (st.choices && (k === 'ArrowDown' || k === 'KeyS')) { e.preventDefault(); st.sel = (st.sel + 1) % st.choices.length; mark(); }
      else if (st.choices && /^Digit[1-9]$/.test(k)) { const i = +k.slice(5) - 1; if (i < st.choices.length) choose(i); }
    }
    addEventListener('keydown', onKey, true);
    layer.addEventListener('click', () => advance());
    // gamepad: A advances, d-pad selects
    let padPrev = {};
    let last = performance.now();
    const loop = now => {
      if (st.closed) return; requestAnimationFrame(loop);
      const dt = Math.min(.1, (now - last) / 1000); last = now; st.t += dt;
      const gp = navigator.getGamepads?.() ? [...navigator.getGamepads()].find(p => p) : null;
      if (gp) { const b = i => gp.buttons[i]?.pressed; if (b(0) && !padPrev[0]) advance(); if (st.choices && b(12) && !padPrev[12]) { st.sel = (st.sel + st.choices.length - 1) % st.choices.length; mark(); } if (st.choices && b(13) && !padPrev[13]) { st.sel = (st.sel + 1) % st.choices.length; mark(); } [0, 12, 13].forEach(i => padPrev[i] = b(i)); }
      if (st.typing) {
        st.acc += dt * (G.settings.textSpeed || 58);
        while (st.acc >= 1 && st.n < st.tokens.length) {
          const c = st.tokens[st.n].ch; st.n++; st.acc -= 1;
          if (/[.!?…]/.test(c) && st.tokens[st.n]?.ch === ' ') st.acc -= 7; else if (/[,;:—]/.test(c)) st.acc -= 3;
          if (st.n % 3 === 0 && c !== ' ') G.sfx('blip', { who: st.cur?.who });
        }
        text.innerHTML = renderTokens(st.tokens, st.n);
        if (st.n >= st.tokens.length) { st.typing = false; afterType(); }
      }
      const talking = st.typing && st.n % 6 < 4;
      paint(cvL, st.leftWho, st.cur?.who === st.leftWho ? st.cur?.mood : (st.leftMood || null), st.cur?.who === st.leftWho && talking, st.t, dpr);
      paint(cvR, st.rightWho, st.cur?.who === st.rightWho ? st.cur?.mood : null, st.cur?.who === st.rightWho && talking, st.t, dpr);
      if (st.cur?.who === st.leftWho) st.leftMood = st.cur?.mood;
    };
    requestAnimationFrame(loop);
    load(def);
  });
}
function paint(cv, who, mood, talking, t, dpr) {
  const ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, PS, PS);
  if (!who) return;
  // soft radial backdrop
  const g = ctx.createRadialGradient(PS / 2, PS * .45, 10, PS / 2, PS / 2, PS * .7); g.addColorStop(0, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, PS, PS);
  try { speakerInfo(who).paint(ctx, PS, mood, talking, t); } catch (e) { console.error(e); }
}

R.screens.dialogue = {
  open(arg = {}) { return enqueue(() => show(arg)); },
  close() { current?.finish?.(); },
  get active() { return !!current; },
};
