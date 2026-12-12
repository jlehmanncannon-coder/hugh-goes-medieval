// Shared UI helpers: settings persistence, in-page confirm dialog, slot list, formatting.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { h, modal } from '../core/ui.js';
import { slotInfo, storageAvailable } from '../core/save.js';

// ---------- settings (persisted to localStorage 'hugh.settings') ----------
const SKEY = 'hugh.settings';
export const SETTINGS_DEFAULTS = { volume: .7, music: .5, shake: 1, showDamage: true, touch: 'auto', hints: true };
export function loadSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch { }
  for (const k in SETTINGS_DEFAULTS) if (G.settings[k] === undefined) G.settings[k] = SETTINGS_DEFAULTS[k];
  Object.assign(G.settings, saved);
}
export function saveSettings() {
  try { localStorage.setItem(SKEY, JSON.stringify(G.settings)); } catch { }
  R.audio?.applyVolume?.();
}
loadSettings();

export const canStore = storageAvailable();
/** replaceChildren that skips null/false entries */
export function fill(el, ...kids) { el.replaceChildren(...kids.flat().filter(k => k != null && k !== false)); return el; }

export function fmtTime(sec = 0) {
  sec = Math.floor(sec); const hh = Math.floor(sec / 3600), mm = Math.floor(sec / 60) % 60, ss = sec % 60;
  return hh ? `${hh}h ${String(mm).padStart(2, '0')}m` : `${mm}m ${String(ss).padStart(2, '0')}s`;
}
export function fmtDate(ms) { if (!ms) return ''; try { return new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } }
export const ageName = i => R.ages[i]?.name || `Age ${i + 1}`;

// Track our open panels so "load game" can close the whole stack.
const stack = []; // { close, esc }
export function panel(build, opts = {}) {
  const entry = { close: null, esc: opts.escCloses !== false };
  const m = modal((el, close) => { entry.close = close; build(el, close); }, { ...opts, escCloses: false, onClose: () => { const i = stack.indexOf(entry); if (i >= 0) stack.splice(i, 1); opts.onClose?.(); } });
  stack.push(entry); return m;
}
// Esc closes only the top-most of our panels.
addEventListener('keydown', e => { if (e.code !== 'Escape' || !stack.length) return; e.stopPropagation(); const top = stack[stack.length - 1]; if (top.esc) top.close(); }, true);
export function closeAll() { while (stack.length) stack[stack.length - 1].close(); }

/** In-page confirm dialog (no window.confirm). Resolves true/false. */
export function confirmDialog(title, text, { yes = 'Yes', no = 'Cancel', danger = false } = {}) {
  return new Promise(res => {
    let answered = false;
    panel((el, close) => {
      el.append(
        h('h2', { text: title }),
        h('p', { class: 'muted', text }),
        h('div', { class: 'row end' },
          h('button', { class: 'btn ghost', onclick: () => { answered = true; close(); res(false); } }, no),
          h('button', { class: 'btn' + (danger ? ' danger' : ''), onclick: () => { answered = true; close(); res(true); } }, yes)),
      );
    }, { cls: 'panel dialog-panel narrow', onClose: () => { if (!answered) res(false); } });
  });
}

/** A sticker card for a save slot. onPick(slot, info). */
export function slotCard(slot, onPick, { emptyLabel = 'Empty slot', disabledEmpty = false } = {}) {
  const info = slotInfo(slot);
  const btn = h('button', { class: 'slot' + (info ? '' : ' empty'), onclick: () => onPick(slot, info) },
    h('div', { class: 'slot-num', text: String(slot + 1) }),
    info
      ? h('div', { class: 'slot-body' },
        h('div', { class: 'slot-title', text: ageName(info.age) }),
        h('div', { class: 'slot-meta' }, `Year ${info.year} · ${fmtTime(info.playTime)} played · ${info.gold ?? 0}g`),
        h('div', { class: 'slot-date', text: fmtDate(info.savedAt) }))
      : h('div', { class: 'slot-body' }, h('div', { class: 'slot-title dim', text: emptyLabel })));
  if (!info && disabledEmpty) btn.disabled = true;
  return btn;
}
export function latestSlot() {
  let best = -1, bt = -1;
  for (let i = 0; i < 3; i++) { const s = slotInfo(i); if (s && (s.savedAt || 0) > bt) { bt = s.savedAt || 0; best = i; } }
  return best;
}
export function noStorageNote() { return canStore ? null : h('div', { class: 'note warn', text: 'Saving is off in this browser; use save codes.' }); }
