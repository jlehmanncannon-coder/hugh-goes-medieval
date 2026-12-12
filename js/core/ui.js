// DOM overlay helpers. Screens register into R.screens with { open(arg), close() }.
import { G } from './game.js';
import { R } from './registry.js';
export const uiRoot = () => document.getElementById('ui');
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const k in attrs) {
    const v = attrs[k];
    if (k === 'class') el.className = v; else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v; else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Modal: pauses the game while open. Returns { el, close }.
export function modal(build, { pause = true, onClose, cls = 'panel', escCloses = true } = {}) {
  const el = h('div', { class: cls, role: 'dialog' });
  uiRoot().append(el);
  if (pause) G.pushModal();
  let closed = false;
  const keyH = e => { if (escCloses && e.code === 'Escape') { e.stopPropagation(); close(); } };
  const close = () => { if (closed) return; closed = true; el.remove(); removeEventListener('keydown', keyH, true); if (pause) G.popModal(); onClose?.(); };
  addEventListener('keydown', keyH, true);
  build(el, close);
  setTimeout(() => el.querySelector('button,[tabindex]')?.focus(), 0);
  return { el, close };
}
// Toast (default implementation; UI agent may override R.screens.toast)
R.screens.toast = {
  open({ msg, ms = 2600 }) {
    let box = uiRoot().querySelector('.toasts'); if (!box) { box = h('div', { class: 'toasts' }); uiRoot().append(box); }
    const t = h('div', { class: 'toast', text: msg }); box.append(t); setTimeout(() => t.remove(), ms);
    while (box.children.length > 4) box.firstChild.remove();
  }, close() {},
};
// Modules inject their own CSS with this (one <style> per id).
export function injectCSS(id, css) { let s = document.getElementById('css-' + id); if (!s) { s = document.createElement('style'); s.id = 'css-' + id; document.head.append(s); } s.textContent = css; }
