// Shop / fence: R.screens.shop + shop props (region `shop` anchor, lair `stash`).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { Entity } from '../core/entity.js';
import { modal, h } from '../core/ui.js';
import { INK, GOLD, RED, TEAL, PAPER, person, box, circ, poly, ell, label, ageMult, resOf, resName, fmt, RES_IDS, costHTML } from './util.js';
import { bonuses } from './stats.js';
import { addHeat, stars } from './systems.js';
import { giveAmmo, ammoTypes } from './buildings.js';
import { iconURL } from './icons.js';
import { walletHTML } from './techscreen.js';

const resValue = id => 8 * ageMult(RES_IDS.indexOf(id));
const disc = () => 1 - bonuses().shop;
export const prices = () => {
  const m = ageMult(G.age) * disc(), r = n => Math.max(1, Math.round(n * m));
  return {
    ammo: r(20), flask: r(18), bribe1: r(35), bribe2: r(80), bribe3: r(150),
    buy: id => Math.max(1, Math.round(resValue(id) * 1.7 * disc())), sell: id => Math.max(1, Math.round(resValue(id) * .55)),
  };
};
const FENCES = ['Shady Wendel', 'Madame Ledger', 'Quiet Pietro', 'Old Sootfinger', 'Vinnie "Receipts"', 'Unit F-3NC3', 'Grlx the Trader'];
const PITCH = ['No questions asked. Some questions answered. For a fee.', 'Everything here fell off a cart. The cart is also for sale.', 'Ah, my favorite customer. My only customer. Please do not tell the guards.', 'Coin for goods, goods for coin, and a discount for not mentioning my name.'];

let cur = null;
R.screens.shop = {
  open({ fence } = {}) {
    if (cur) return; const sc = G.scene; if (sc?.player) sc.player.busy = true;
    let tab = 'buy';
    cur = modal((el, close) => {
      const render = () => {
        const P = prices(), s = G.state, a = G.age;
        el.innerHTML = '';
        const head = h('div', { class: 'ec-head', style: 'margin:-20px -20px 10px;border-radius:14px 14px 0 0' }, h('h2', {}, fence || FENCES[a]), h('div', { class: 'ec-wallet' }), h('button', { class: 'btn ec-x', onclick: close }, 'Close'));
        head.querySelector('.ec-wallet').innerHTML = walletHTML(); el.append(head);
        el.append(h('p', { class: 'ec-quote' }, `"${PITCH[(a + s.stats.crimes) % PITCH.length]}"`));
        const tabs = h('div', { class: 'ec-tabs', style: 'padding:0 0 8px' });
        for (const [k, n] of [['buy', 'Supplies'], ['bribe', `Bribes (${'★'.repeat(stars()) || 'clean'})`], ['sell', 'Fence loot'], ['res', 'Buy materials']]) { const b = h('button', { class: 'ec-tab' + (tab === k ? ' on' : ''), style: '--c:#ffc53d;border-bottom:3px solid #1b1426;border-radius:12px' }, n); b.onclick = () => { tab = k; G.sfx('ui_click'); render(); }; tabs.append(b); }
        el.append(tabs);
        const list = h('div', { class: 'ec-list' });
        const row = (icon, name, desc, price, btn, fn, ok = true) => {
          const r = h('div', { class: 'ec-row' }, h('img', { src: iconURL(icon, 44), alt: '' }), h('div', { class: 't' }, h('b', {}, name), h('div', {}, desc)));
          const b = h('button', { class: 'btn', disabled: !ok || (price != null && G.state.gold < price) }, price != null ? `${btn} ${fmt(price)}g` : btn);
          b.onclick = () => { if (price != null && !G.spend({ gold: price }, 'shop')) { G.sfx('empty'); return; } fn(); G.sfx('coin'); render(); }; r.append(b); return r;
        };
        if (tab === 'buy') {
          const pl = s.player, ent = sc?.player, curFl = ent?.flasks ?? pl.flasks;
          const at = ammoTypes();
          list.append(row('ammo', 'Ammo bundle', at.length ? `Restocks every ammo type you use (${at.join(', ')}). Mostly the right size.` : 'You have nothing that shoots. Hugh could sell you a pebble. One pebble.', P.ammo, 'Buy', () => giveAmmo(20), at.length > 0));
          list.append(row('flask', 'Flask refill', `Top up your flasks (${curFl}/${pl.maxFlasks}). Contains medicine and a faint aftertaste of swamp.`, P.flask * Math.max(1, pl.maxFlasks - curFl), 'Refill', () => { pl.flasks = pl.maxFlasks; if (ent && ent.flasks != null) ent.flasks = pl.maxFlasks; G.fx('heal', sc, ent?.x, ent?.y); }, curFl < pl.maxFlasks));
        } else if (tab === 'bribe') {
          list.append(h('p', { class: 'ec-sub' }, `Heat: ${Math.round(s.heat)}/100. Bribes are "voluntary donations to the Guard Retirement Fund".`));
          list.append(row('coin', 'A Small Gratuity', 'Heat -25. "For your trouble, officer. And your silence. Mostly your silence."', P.bribe1, 'Bribe', () => addHeat(-25, 'bribe'), s.heat > 0));
          list.append(row('scroll2', 'Paperwork Loss', 'Heat -60. Your file is now in the "misplaced" drawer. The drawer is a lake.', P.bribe2, 'Bribe', () => addHeat(-60, 'bribe'), s.heat > 0));
          list.append(row('mask', 'Clean Slate', 'Heat -100. A new face, a new name, the same robot. Nobody checks.', P.bribe3, 'Bribe', () => addHeat(-100, 'bribe'), s.heat > 0));
        } else if (tab === 'sell') {
          for (const id of RES_IDS.slice(0, a + 1)) {
            const have = G.has(id), pr = P.sell(id);
            const r = h('div', { class: 'ec-row' }, h('div', { style: `width:44px;height:44px;border-radius:50%;background:${R.resources[id].color};border:3px solid #000;flex:none` }), h('div', { class: 't' }, h('b', {}, `${resName(id)} ×${fmt(have)}`), h('div', {}, `${pr}g each. ${id === resOf(a) ? 'Current-age material: you probably need this for research.' : 'Older material.'}`)));
            for (const n of [1, 10, 'all']) { const q = n === 'all' ? have : Math.min(n, have); const b = h('button', { class: 'btn', disabled: q <= 0, style: 'font-size:14px;padding:5px 9px' }, n === 'all' ? 'All' : `×${n}`); b.onclick = () => { G.give({ [id]: -q, gold: q * pr }, 'fence'); G.sfx('coin'); render(); }; r.append(b); }
            list.append(r);
          }
        } else {
          for (const id of RES_IDS.slice(0, a + 1)) {
            const pr = P.buy(id);
            const r = h('div', { class: 'ec-row' }, h('div', { style: `width:44px;height:44px;border-radius:50%;background:${R.resources[id].color};border:3px solid #000;flex:none` }), h('div', { class: 't' }, h('b', {}, `${resName(id)} (have ${fmt(G.has(id))})`), h('div', {}, `${pr}g each. Overpriced, but it never says no.`)));
            for (const n of [1, 5]) { const b = h('button', { class: 'btn', disabled: G.state.gold < pr * n, style: 'font-size:14px;padding:5px 9px' }, `×${n} ${fmt(pr * n)}g`); b.onclick = () => { if (G.spend({ gold: pr * n }, 'shop')) { G.give({ [id]: n }, 'shop'); G.sfx('coin'); } render(); }; r.append(b); }
            list.append(r);
          }
        }
        el.append(list);
      };
      render();
    }, { cls: 'panel ec-pnl', onClose: () => { cur = null; if (sc?.player) sc.player.busy = false; } });
    G.sfx('ui_open');
  },
  close() { cur?.close(); },
};

// ------------------------------------------------------------------ prop: fence's stall
class Stall extends Entity {
  constructor(x, y, o) { super({ x, y, r: 30, mass: Infinity, team: 'neutral', sortY: 0 }); this.lair = !!o.lair; this.interact = { label: this.lair ? 'Open the stash (shop)' : 'Visit the fence', range: 26, fn: () => R.screens.shop.open({ fence: this.lair ? 'The Stash' : undefined }) }; }
  draw(ctx, scene) {
    const t = scene.time, a = G.age;
    if (this.lair) { // crates & chest
      box(ctx, -38, -26, 30, 26, '#b9844a', 3); box(ctx, -32, -48, 24, 22, '#a0703a', 3); box(ctx, 0, -24, 36, 24, '#8a5a2a', 5); ctx.beginPath(); ctx.ellipse(18, -24, 18, 8, 0, Math.PI, 0); ctx.fillStyle = '#9a6a3a'; ctx.fill(); ctx.stroke();
      circ(ctx, 18, -14, 4, GOLD, 2); for (let i = 0; i < 4; i++) circ(ctx, 8 + i * 7, -30 - (i % 2) * 3, 4, GOLD, 1.5);
      label(ctx, 'STASH', 0, 14, 11, GOLD); return;
    }
    // counter + awning + fence
    const awn = ['#c84a3a', '#3a7ac8', '#b8577a', '#6a6a7a', '#3a7ab8', '#3ab8b0', '#9a3ab8'][a];
    box(ctx, -4, -74, 5, 74, '#7a5028', 1, 2.5); box(ctx, -46, -74, 5, 74, '#7a5028', 1, 2.5); box(ctx, 41, -74, 5, 74, '#7a5028', 1, 2.5);
    ctx.save(); ctx.translate(0, -6); person(ctx, t, { body: '#4a3a5a', skin: a >= 6 ? '#9a5ac0' : '#e9b98f', hat: a >= 5 ? (a >= 6 ? 'bug' : 'robot') : 'tall', hatColor: '#2a2a3a', face: 1, look: Math.sin(t * .7) > 0 ? 1 : -1 }); ctx.restore();
    box(ctx, -50, -24, 100, 26, '#a0703a', 4); for (let i = 0; i < 5; i++) circ(ctx, -36 + i * 18, -28, 6, [GOLD, '#7ad0e0', RED, '#5bc06a', '#c05aff'][i], 2);
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(-54 + i * 21.6, -88); ctx.lineTo(-54 + (i + 1) * 21.6, -88); ctx.lineTo(-54 + (i + 1) * 21.6, -74); ctx.quadraticCurveTo(-54 + (i + .5) * 21.6, -66, -54 + i * 21.6, -74); ctx.closePath(); ctx.fillStyle = i % 2 ? PAPER : awn; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); }
    label(ctx, '$', 34, -38 + Math.sin(t * 3) * 2, 16, GOLD);
  }
}
R.props.econ_shop = (scene, x, y, o = {}) => new Stall(x, y, o);
