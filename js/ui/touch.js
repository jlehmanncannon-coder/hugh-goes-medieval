// Touch controls: virtual joystick (left), aim/attack area (right: tap = light attack, drag = aim, release = attack),
// and action buttons. Wired through input.setVirtual / input.virtualStick / input.virtualAim.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { input } from '../core/input.js';
import { h, uiRoot } from '../core/ui.js';

const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
if (coarse) input.usingTouch = true;
addEventListener('touchstart', () => { input.usingTouch = true; }, { capture: true, passive: true });
addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && G.settings.touch !== 'on') input.usingTouch = false; }, { capture: true, passive: true });
addEventListener('keydown', () => { if (G.settings.touch !== 'on') input.usingTouch = false; }, { capture: true, passive: true });

const BTNS = [
  // id, action, label, class (position)
  ['dodge', 'dodge', 'ROLL', 'b-dodge big'],
  ['heavy', 'heavy', 'HEAVY', 'b-heavy'],
  ['block', 'block', 'BLOCK', 'b-block'],
  ['heal', 'heal', 'OIL', 'b-heal'],
  ['interact', 'interact', 'USE', 'b-interact'],
  ['lock', 'lock', 'LOCK', 'b-lock small'],
  ['reload', 'reload', 'RLD', 'b-reload small'],
  ['swap', 'swap', 'SWAP', 'b-swap small'],
];
let root, stickBase, stickKnob, btnEls = {};
function build() {
  root = h('div', { class: 'touch-ui passthru', 'aria-hidden': 'true' });
  const left = h('div', { class: 'tz tz-left' }), right = h('div', { class: 'tz tz-right' });
  stickBase = h('div', { class: 'stick-base' }); stickKnob = h('div', { class: 'stick-knob' }); stickBase.append(stickKnob); left.append(stickBase);
  const cluster = h('div', { class: 'tbtns' });
  for (const [id, action, label, cls] of BTNS) {
    const b = h('div', { class: 'tbtn ' + cls, 'data-a': action }, h('span', { text: label }));
    holdable(b, action); cluster.append(b); btnEls[id] = b;
  }
  const pause = h('div', { class: 'tbtn b-pause small' }, h('span', { text: '❚❚' }));
  pause.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); R.screens.pause?.open(); });
  const map = h('div', { class: 'tbtn b-map small' }, h('span', { text: 'MAP' }));
  map.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); const s = R.screens[(G.state?.age ?? 0) >= 6 && R.screens.starmap ? 'starmap' : 'worldmap']; s?.open({ scene: G.scene }); });
  const tech = h('div', { class: 'tbtn b-tech small' }, h('span', { text: 'TECH' }));
  tech.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); R.screens.tech?.open({ scene: G.scene }); });
  root.append(left, right, cluster, pause, map, tech);
  stickZone(left); aimZone(right);
  uiRoot().append(root);
}
function holdable(el, action) {
  const ids = new Set();
  const up = e => { if (!ids.has(e.pointerId)) return; ids.delete(e.pointerId); if (!ids.size) { input.setVirtual(action, false); el.classList.remove('on'); } };
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture?.(e.pointerId); ids.add(e.pointerId); input.setVirtual(action, true); el.classList.add('on'); navigator.vibrate?.(8); });
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
function stickZone(zone) {
  let id = null, ox = 0, oy = 0; const R0 = 56;
  const set = (x, y) => { let dx = x - ox, dy = y - oy; const l = Math.hypot(dx, dy); if (l > R0) { dx = dx / l * R0; dy = dy / l * R0; } stickKnob.style.transform = `translate(${dx}px,${dy}px)`; input.virtualStick = { x: dx / R0, y: dy / R0 }; };
  zone.addEventListener('pointerdown', e => { if (id != null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture?.(id); const r = zone.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; stickBase.style.left = (ox - r.left) + 'px'; stickBase.style.top = (oy - r.top) + 'px'; stickBase.classList.add('on'); set(e.clientX, e.clientY); });
  zone.addEventListener('pointermove', e => { if (e.pointerId === id) set(e.clientX, e.clientY); });
  const end = e => { if (e.pointerId !== id) return; id = null; input.virtualStick = null; stickKnob.style.transform = ''; stickBase.classList.remove('on'); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
}
let aimClear = null;
function aimZone(zone) {
  let id = null, sx = 0, sy = 0, t0 = 0, dragged = false;
  zone.addEventListener('pointerdown', e => { if (id != null) return; e.preventDefault(); id = e.pointerId; zone.setPointerCapture?.(id); sx = e.clientX; sy = e.clientY; t0 = performance.now(); dragged = false; clearTimeout(aimClear); });
  zone.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return; const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.hypot(dx, dy) > 14) { dragged = true; input.virtualAim = Math.atan2(dy, dx); }
  });
  const end = e => {
    if (e.pointerId !== id) return; id = null;
    const quick = performance.now() - t0 < 350;
    if (dragged || quick) { input.setVirtual('light', true); setTimeout(() => input.setVirtual('light', false), 90); }
    if (dragged) aimClear = setTimeout(() => { input.virtualAim = null; }, 350); else input.virtualAim = null;
  };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', e => { if (e.pointerId === id) { id = null; input.virtualAim = null; } });
}

let shown = false;
function wantShown() {
  const mode = G.settings.touch || 'auto';
  const on = mode === 'on' || (mode === 'auto' && input.usingTouch);
  return on && G.scene?.kind === 'world' && !G.paused && !G.scene?.hideHud;
}
function release() { input.virtualStick = null; input.virtualAim = null; for (const [, a] of BTNS) input.setVirtual(a, false); input.setVirtual('light', false); }
function tick() {
  requestAnimationFrame(tick);
  if (!uiRoot()) return;
  const want = wantShown();
  if (want && !root) build();
  if (root && want !== shown) { shown = want; root.classList.toggle('show', want); if (!want) release(); }
  if (shown) { if (G.settings.touch === 'on') input.usingTouch = true; const it = G.scene?.interactTarget; btnEls.interact?.classList.toggle('hot', !!it); }
}
requestAnimationFrame(tick);
R.touch = { get shown() { return shown; }, rebuild() { root?.remove(); root = null; shown = false; } };
