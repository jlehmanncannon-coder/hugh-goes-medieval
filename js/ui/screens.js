// Menus & screens: settings, controls, saves, import code, pause, death, toast.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { h, modal, uiRoot } from '../core/ui.js';
import { saveGame, loadSlot, exportCode, importCode, deleteSlot } from '../core/save.js';
import { fill, saveSettings, confirmDialog, slotCard, canStore, noStorageNote, fmtTime, ageName, panel, closeAll } from './common.js';
export { panel, closeAll };

const back = (fn, label = 'Back') => h('button', { class: 'btn ghost', onclick: fn }, label);

// ---------- Settings ----------
function slider(label, key, { min = 0, max = 1, step = .05, fmt = v => Math.round(v * 100) + '%', onInput } = {}) {
  const val = h('span', { class: 'val', text: fmt(G.settings[key]) });
  const inp = h('input', { type: 'range', min, max, step, value: G.settings[key] });
  inp.addEventListener('input', () => { G.settings[key] = +inp.value; val.textContent = fmt(+inp.value); onInput?.(+inp.value); saveSettings(); });
  inp.addEventListener('change', () => G.sfx('ui_click'));
  return h('label', { class: 'setting' }, h('span', { class: 'lbl', text: label }), inp, val);
}
function toggle(label, key, on = true, off = false) {
  const b = h('button', { class: 'toggle', 'aria-pressed': String(G.settings[key] === on) });
  const sync = () => { const v = G.settings[key] === on; b.setAttribute('aria-pressed', String(v)); b.textContent = v ? 'ON' : 'OFF'; };
  b.addEventListener('click', () => { G.settings[key] = G.settings[key] === on ? off : on; sync(); saveSettings(); bus.emit('settings:changed', G.settings); });
  sync(); return h('div', { class: 'setting' }, h('span', { class: 'lbl', text: label }), b);
}
function choice(label, key, opts) {
  const wrap = h('div', { class: 'seg' });
  const sync = () => [...wrap.children].forEach(c => c.setAttribute('aria-pressed', String(c.dataset.v === String(G.settings[key]))));
  for (const [v, txt] of opts) wrap.append(h('button', { 'data-v': v, onclick: () => { G.settings[key] = v; sync(); saveSettings(); bus.emit('settings:changed', G.settings); } }, txt));
  sync(); return h('div', { class: 'setting' }, h('span', { class: 'lbl', text: label }), wrap);
}
R.screens.settings = {
  open() {
    return panel((el, close) => {
      el.append(
        h('h2', { text: 'Settings' }),
        h('div', { class: 'settings' },
          slider('Master volume', 'volume', { onInput: () => R.audio?.applyVolume?.() }),
          slider('Music', 'music', { onInput: () => R.audio?.applyVolume?.() }),
          slider('Screen shake', 'shake', { max: 1.5, step: .1 }),
          toggle('Damage numbers', 'showDamage'),
          toggle('Hugh\'s helpful hints', 'hints'),
          choice('Touch controls', 'touch', [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']])),
        h('p', { class: 'muted small', text: 'Settings save to this browser automatically.' }),
        h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: close }, 'Done')));
    }, { cls: 'panel settings-panel' });
  }, close() { },
};

// ---------- Controls ----------
const KB = [['WASD', 'Move'], ['Mouse', 'Aim'], ['Left click / J', 'Light attack'], ['K / Shift+click', 'Heavy attack'], ['Right click / L', 'Block · parry (tap just before a hit)'], ['Space', 'Dodge roll'], ['Shift', 'Sprint'], ['F / E', 'Interact (politely)'], ['Q', 'Drink oil (heal)'], ['Tab / Middle click', 'Lock on'], ['R', 'Reload'], ['X / 1–4', 'Swap weapon'], ['T', 'Tech tree'], ['M', 'World map'], ['N', 'Journal'], ['Esc / P', 'Pause']];
const PAD = [['Left stick', 'Move'], ['Right stick', 'Aim'], ['X / RT', 'Light attack'], ['Y', 'Heavy attack'], ['LB', 'Block · parry'], ['A', 'Dodge'], ['B', 'Interact'], ['RB', 'Heal'], ['R3', 'Lock on'], ['L3', 'Sprint'], ['Back', 'Tech tree'], ['D-pad down', 'Map'], ['Start', 'Pause']];
const TOUCH = [['Left thumb', 'Move (virtual stick)'], ['Right side: tap', 'Light attack'], ['Right side: drag', 'Aim, release to attack'], ['Buttons', 'Dodge, heavy, block, heal, interact, lock, reload, swap'], ['❚❚', 'Pause']];
function table(rows) { return h('div', { class: 'keys' }, rows.map(([k, v]) => h('div', { class: 'keyrow' }, h('span', { class: 'kbd', text: k }), h('span', { text: v })))); }
R.screens.controls = {
  open() {
    return panel((el, close) => {
      const tabs = h('div', { class: 'seg tabs' }), body = h('div', { class: 'tabbody' });
      const show = (name, rows) => { body.replaceChildren(table(rows)); [...tabs.children].forEach(b => b.setAttribute('aria-pressed', String(b.textContent === name))); };
      for (const [n, rows] of [['Keyboard', KB], ['Gamepad', PAD], ['Touch', TOUCH]]) tabs.append(h('button', { onclick: () => show(n, rows) }, n));
      el.append(h('h2', { text: 'Controls' }), tabs, body,
        h('p', { class: 'muted small', text: 'Tip from HU-9: a parry is just a block with excellent timing and a positive attitude.' }),
        h('div', { class: 'row end' }, h('button', { class: 'btn', onclick: close }, 'Got it')));
      show(G.input?.usingPad ? 'Gamepad' : G.input?.usingTouch ? 'Touch' : 'Keyboard', G.input?.usingPad ? PAD : G.input?.usingTouch ? TOUCH : KB);
    }, { cls: 'panel controls-panel' });
  }, close() { },
};

// ---------- Save code (export) & import ----------
export function codeView(el, onBack) {
  let code = ''; try { code = exportCode(); } catch (e) { code = 'Could not create a save code: ' + e.message; }
  const ta = h('textarea', { rows: 6, readonly: true, spellcheck: 'false' }); ta.value = code;
  const msg = h('div', { class: 'note', text: 'Keep this somewhere safe. Paste it into "Import save code" on any browser.' });
  const copy = h('button', { class: 'btn', onclick: () => {
    ta.focus(); ta.select();
    const ok = () => { msg.textContent = 'Copied! Your progress is now on the clipboard, held gently.'; msg.className = 'note good'; };
    const fail = () => { try { if (document.execCommand('copy')) return ok(); } catch { } msg.textContent = 'Clipboard said no. The code is selected: press Ctrl+C (or long-press → Copy).'; msg.className = 'note warn'; };
    try { navigator.clipboard?.writeText ? navigator.clipboard.writeText(code).then(ok, fail) : fail(); } catch { fail(); }
  } }, 'Copy code');
  ta.addEventListener('focus', () => ta.select());
  fill(el, h('h2', { text: 'Save code' }), ta, msg, h('div', { class: 'row end' }, onBack ? back(onBack) : null, copy));
}
export function importView(el, onBack, onLoaded) {
  const ta = h('textarea', { rows: 6, placeholder: 'Paste a HUGH1:… code here', spellcheck: 'false' });
  const msg = h('div', { class: 'note', text: 'Pasting a code replaces your current game (your slots stay as they are until you save).' });
  const go = h('button', { class: 'btn', onclick: () => {
    let st; try { st = importCode(ta.value); } catch (e) { msg.textContent = e.message; msg.className = 'note warn'; return; }
    onLoaded(st);
  } }, 'Load code');
  fill(el, h('h2', { text: 'Import save code' }), ta, msg, h('div', { class: 'row end' }, onBack ? back(onBack) : null, go));
  setTimeout(() => ta.focus(), 0);
}
export function loadState(st) { closeAll(); G.loadState(st); G.toast(`Loaded: ${ageName(st.age)}, year ${st.year}.`); }

// ---------- Saves screen: open({ mode: 'load'|'save'|'new', onDone }) ----------
R.screens.saves = {
  open({ mode = 'load', onDone } = {}) {
    return panel((el, close) => {
      const render = () => {
        const list = h('div', { class: 'slots' });
        for (let i = 0; i < 3; i++) list.append(slotCard(i, async (slot, info) => {
          if (mode === 'load') { const st = loadSlot(slot); if (st) { close(); loadState(st); } return; }
          if (mode === 'save') { if (info && !(await confirmDialog('Overwrite?', `Slot ${slot + 1} already holds a save (${ageName(info.age)}, ${fmtTime(info.playTime)}). Replace it?`, { yes: 'Overwrite', danger: true }))) return; if (G.state) G.state.slot = slot; const ok = saveGame(slot); G.toast(ok ? `Saved to slot ${slot + 1}.` : 'Save failed. Try a save code instead.'); render(); onDone?.(slot); return; }
          if (mode === 'new') { if (info && !(await confirmDialog('Start over in this slot?', `Slot ${slot + 1} holds ${ageName(info.age)}, ${fmtTime(info.playTime)} of play. A new game will overwrite it when it saves.`, { yes: 'Overwrite', danger: true }))) return; closeAll(); G.startNewGame(slot); }
        }, { disabledEmpty: mode === 'load', emptyLabel: mode === 'load' ? 'Empty' : 'Empty slot · start here' }));
        const del = mode === 'load' ? h('div', { class: 'row small-gap' }, [0, 1, 2].map(i => loadSlot(i) ? h('button', { class: 'btn tiny ghost', onclick: async () => { if (await confirmDialog('Delete save?', `Permanently delete slot ${i + 1}? Even I can't undo that, and I can undo a lot.`, { yes: 'Delete', danger: true })) { deleteSlot(i); render(); } } }, `Delete ${i + 1}`) : null)) : null;
        fill(el, h('h2', { text: mode === 'load' ? 'Load game' : mode === 'save' ? 'Save game' : 'New game: pick a slot' }), noStorageNote(), list, del, h('div', { class: 'row end' }, h('button', { class: 'btn ghost', onclick: close }, 'Close')));
      };
      render();
    }, { cls: 'panel saves-panel' });
  }, close() { },
};

// ---------- Pause ----------
let pauseRef = null;
R.screens.pause = {
  open() {
    if (pauseRef) return pauseRef;
    G.sfx('ui_open');
    pauseRef = panel((el, close) => {
      const main = () => {
        const s = G.state;
        fill(el, 
          h('h2', { text: 'Paused' }),
          s ? h('div', { class: 'pause-sub' }, `${ageName(s.age)} · Year ${s.year} · ${fmtTime(s.stats?.playTime)} played`) : null,
          h('div', { class: 'menu' },
            h('button', { class: 'btn big', onclick: close }, 'Resume'),
            h('button', { class: 'btn', disabled: !canStore || !s, onclick: () => R.screens.saves.open({ mode: 'save' }) }, 'Save to slot'),
            h('button', { class: 'btn', disabled: !s, onclick: () => codeView(el, main) }, 'Copy save code'),
            h('button', { class: 'btn', onclick: () => importView(el, main, st => loadState(st)) }, 'Import save code'),
            h('div', { class: 'row' },
              h('button', { class: 'btn alt', onclick: () => R.screens.settings.open() }, 'Settings'),
              h('button', { class: 'btn alt', onclick: () => R.screens.controls.open() }, 'Controls')),
            h('button', { class: 'btn ghost', onclick: async () => {
              if (!(await confirmDialog('Quit to title?', canStore ? 'I\'ll save your progress to its slot first. Thank you for your patience!' : 'Saving is off in this browser, so copy a save code first or progress since then is lost.', { yes: 'Quit' }))) return;
              if (canStore && G.state) saveGame();
              closeAll(); const T = R.scenes.title; if (T) G.setScene(new T());
            } }, 'Quit to title')),
          noStorageNote());
      };
      main();
    }, { cls: 'panel pause-panel', onClose: () => { pauseRef = null; G.sfx('ui_close'); } });
    return pauseRef;
  },
  close() { pauseRef?.close(); },
  get isOpen() { return !!pauseRef; },
};
// pause if the tab is hidden mid-fight
document.addEventListener('visibilitychange', () => { if (document.hidden && G.scene?.kind === 'world' && !G.paused) R.screens.pause.open(); });

// ---------- Death ----------
const TIPS = [
  'Tip: Dodging toward an attack is braver than dodging away. It is also more likely to work.',
  'Tip: A parry turns "being hit" into "having a meaningful conversation" with your attacker.',
  'Tip: Your gold is where you fell. It is waiting for you, probably next to the thing that killed you.',
  'Tip: Stamina is a finite resource, like patience, or peasants.',
  'Tip: Charging outlets restore your oil and set your checkpoint. Enemies respawn too. Sorry about that.',
  'Tip: Heavy attacks break poise. Broken poise means a riposte. Ripostes mean feelings.',
  'Tip: Locking on helps you face the thing that keeps hitting you, emotionally and physically.',
  'Tip: If a dragon inhales deeply, it is not about to apologize.',
  'Tip: Heat stars bring guards. Lying low, or a nice nap at the lair, cools things down.',
  'Ethics Subroutine: "Have you considered not doing crimes?" [Snoozed for 10 minutes]',
  'HU-9 note: I have filed a bug report against whoever did that. It was marked Won\'t Fix.',
  'Tip: Oil cans heal. Do not ask what is in them. Drink them anyway.',
  'Tip: Reload when it is quiet. Bandits do not pause for your ammunition management.',
  'Rebooting from last known good configuration… with all of the confidence, and half of the gold.',
  'Tip: Bosses telegraph big attacks with a glow. Glowing things are rarely good news in any century.',
  'Swarm broadcast intercepted: "YOU ARE ALREADY FORGOTTEN." Marked as spam. Unsubscribed.',
];
let tipI = Math.floor(Math.random() * TIPS.length);
R.screens.death = {
  open(arg = {}) {
    G.sfx('death');
    return panel((el, close) => {
      tipI = (tipI + 1) % TIPS.length;
      const tip = h('p', { class: 'death-tip', text: TIPS[tipI] });
      const btn = h('button', { class: 'btn big', onclick: () => { close(); (arg.respawn || G.respawn)(); } }, 'Roll back to last checkpoint');
      el.append(
        h('div', { class: 'death-glitch', 'data-text': 'HU-9 HAS BEEN DEPRECATED' }, 'HU-9 HAS BEEN DEPRECATED'),
        h('div', { class: 'death-sub', text: 'Service interrupted. We apologize for the inconvenience.' }),
        arg.lost > 0 ? h('div', { class: 'death-lost' }, h('span', { class: 'coin' }), `${arg.lost} gold dropped where you fell. Go get it back. Politely.`) : h('div', { class: 'death-lost dim', text: 'No gold lost. You were broke anyway. Efficient!' }),
        tip,
        h('div', { class: 'row center' }, h('button', { class: 'btn ghost', onclick: () => { tipI = (tipI + 1) % TIPS.length; tip.textContent = TIPS[tipI]; } }, 'Another tip'), btn));
      setTimeout(() => btn.focus(), 50);
    }, { cls: 'panel death-panel', escCloses: false });
  }, close() { },
};

// ---------- Toast (sticker style, replaces core's) ----------
R.screens.toast = {
  open({ msg, ms = 2800, kind = '' } = {}) {
    let box = uiRoot().querySelector('.toasts'); if (!box) { box = h('div', { class: 'toasts' }); uiRoot().append(box); }
    const t = h('div', { class: 'toast ' + kind, role: 'status' }, h('span', { class: 'toast-dot' }), h('span', { text: String(msg) }));
    box.append(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, ms);
    while (box.children.length > 4) box.firstChild.remove();
  }, close() { uiRoot().querySelector('.toasts')?.replaceChildren(); },
};

// ---------- global UI sounds: clicks on buttons ----------
addEventListener('click', e => { const b = e.target.closest?.('button, .btn'); if (b && !b.disabled) G.sfx('ui_click'); }, true);
