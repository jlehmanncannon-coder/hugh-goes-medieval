// Crew: R.crew defs, R.crewApi, lair crew props with idle lines, R.screens.crew.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { Entity } from '../core/entity.js';
import { modal, h, esc } from '../core/ui.js';
import { INK, GOLD, RED, TEAL, PAPER, person, circ, ell, box, poly, rr, ol, fillStroke, label, eyes } from './util.js';
import { invalidate } from './stats.js';
import { buildingUnlocked } from './buildings.js';

const CREW = [
  { id: 'mildred', age: 0, name: 'Mildred', title: 'Goose-Herding Accountant', look: { body: '#7a6a9a', skin: '#f2c59a', hat: 'hood', hatColor: '#a89ac8' }, extra: 'goose',
    perk: { income: .1, crimeGold: .05 }, crimePerk: { crimeGold: .15 }, perkText: 'Lair income +10%, crime gold +5%.', crimeText: 'On crimes: crime gold +15% (she negotiates).',
    lines: ['The geese and I have audited you. You owe yourself money.', 'Honk is not a number, Gerald. Sit down.', 'Crime is just accounting with the lights off.', "I've filed your robberies alphabetically."] },
  { id: 'sir_wobble', age: 1, name: 'Sir Wobble', title: 'Cowardly Knight', look: { body: '#b8c0c8', skin: '#f2c59a', hat: 'helm', hatColor: '#d8dce4' }, extra: 'plume',
    perk: { heatGain: .1 }, crimePerk: { crimeTime: .15, squadLess: .5 }, perkText: 'Heat gained -10% (he screams first, guards check on him).', crimeText: 'On crimes: +15% timer, fewer squads.',
    lines: ['I am not hiding. I am guarding this barrel from the inside.', 'My sword has never touched blood. It is very clean. Like me.', 'Is the dragon gone? Asking for a brave friend.', 'Tactical retreat is still a kind of charge.'] },
  { id: 'lucia', age: 2, name: 'Lucia', title: "Inventor's Overlooked Apprentice", look: { body: '#c85a3a', skin: '#e9b98f', hat: 'cap', hatColor: '#6a3a2a' }, extra: 'goggles',
    perk: { research: .08 }, crimePerk: { crimeType: { heist: .2, forgery: .2 } }, perkText: 'Research 8% cheaper.', crimeText: 'On crimes: heists & forgeries +20%.',
    lines: ['The Maestro signed my flying machine. I built it. He signed it.', 'I improved your techbench. It no longer bites.', 'If it explodes, that is a feature called "explosion".', 'Hand me the wrench. No, the other wrench. The angry one.'] },
  { id: 'fingers', age: 3, name: 'Fingers', title: 'Retired Pickpocket', look: { body: '#4a4a3a', skin: '#f2c59a', hat: 'cap', hatColor: '#3a3a2a' }, extra: 'fingers',
    perk: { crimeType: { pickpocket: .3 } }, crimePerk: { crimeType: { burglary: .25, pickpocket: .2 } }, perkText: 'Pickpocketing +30% and a wider timing window.', crimeText: 'On crimes: burglary +25%, pickpocket +20%.',
    lines: ["Retired. Mostly. Is this your watch? It's mine now. Retired.", 'Ten fingers, forty years, zero convictions.', 'Lift from the left, apologize from the right.', "You walk too loud for a thief. It's the metal feet."] },
  { id: 'dot', age: 4, name: 'Dot', title: 'Switchboard Operator Turned Hacker', look: { body: '#3a8a8a', skin: '#c98a5a', hat: null }, extra: 'headset',
    perk: { heatDecay: .3 }, crimePerk: { crimeType: { hack: .3, insurance: .2 } }, perkText: 'Heat fades 30% faster (she reroutes the police calls).', crimeText: 'On crimes: hacking +30%, fraud +20%; hacks get extra time.',
    lines: ["Number please. Just kidding. I already know your number.", 'I connected the bank to the zoo. Nobody noticed for a week.', 'Firewalls are just walls with anxiety.', 'Hold, please. Forever.'] },
  { id: 'major_payload', age: 5, name: 'Major Payload', title: 'Washed-Up Test Pilot', look: { body: '#6a7a3a', skin: '#e9b98f', hat: 'cap', hatColor: '#4a5a2a' }, extra: 'aviators',
    perk: { yearRate: .04 }, crimePerk: { crimeType: { highway: .3, smuggle: .25 } }, perkText: 'Progress 4% faster (he skips the safety checks).', crimeText: 'On crimes: cart & cargo jobs +30%, smuggling +25%.',
    lines: ['I have crashed every vehicle ever invented. Twice.', 'G-force? I call it a hug from physics.', 'The checklist is just a suggestion with numbers.', 'Eject button. Best button. Five stars.'] },
  { id: 'zix', age: 6, name: 'Zix', title: 'Swarm Defector', look: { body: '#6a2a8a', skin: '#9a5ac0', hat: 'bug', hatColor: '#4a1a6a' }, extra: 'tie',
    perk: { crimeType: { salvage: .3 }, heatGain: .1 }, crimePerk: { crimeLoot: .2 }, perkText: 'Swarm salvage +30%, heat -10%.', crimeText: 'On crimes: all crime loot +20%.',
    lines: ['I left the hive. The group chat was 40 trillion members. All "CONSUME".', 'Individuality is amazing. I bought a tie. Just one.', 'The Overmind still sends me reminders. I muted it.', 'I am learning the word "mine". It is a good word.'] },
];
for (const c of CREW) R.crew[c.id] = c;

export const crewApi = {
  recruit(id) {
    const def = R.crew[id]; if (!def || G.state.crew[id]?.recruited) return false;
    G.state.crew[id] = { recruited: true, level: 1, assigned: null }; invalidate();
    G.toast(`${def.name} joined the crew! ${def.perkText}`, 4000); G.sfx('levelup');
    bus.emit('crew:recruited', { id }); return true;
  },
  has(id) { return !!G.state?.crew[id]?.recruited; },
  assign(id, target = null) {
    const c = G.state.crew[id]; if (!c?.recruited) return false;
    if (target && target !== 'crimes') for (const k in G.state.crew) if (G.state.crew[k].assigned === target) G.state.crew[k].assigned = null;
    c.assigned = target; invalidate(); bus.emit('crew:assigned', { id, target }); return true;
  },
  list() { return Object.keys(G.state.crew).filter(k => G.state.crew[k].recruited); },
};
R.crewApi = crewApi;

// ------------------------------------------------------------------ crew art & props
function drawCrew(ctx, def, t, face = 1, talk = 0) {
  const wob = def.id === 'sir_wobble' ? Math.sin(t * 30) * 1.2 : 0;
  ctx.save(); ctx.translate(wob, 0);
  person(ctx, t, { ...def.look, face, seed: def.id.length, extra: c => {
    if (def.extra === 'goose') { ell(c, 16, -18, 9, 6, '#fff', 2.5); c.beginPath(); c.moveTo(20, -20); c.quadraticCurveTo(26, -32, 22, -34); ol(c, 5); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.stroke(); poly(c, [22, -35, 28, -33, 22, -31], '#ff9a3a', 1.2); }
    if (def.extra === 'plume') { c.beginPath(); c.moveTo(0, -55); c.quadraticCurveTo(-14, -72, -4, -78); ol(c, 6); c.stroke(); c.strokeStyle = RED; c.lineWidth = 3; c.stroke(); c.fillStyle = INK; c.fillRect(-10, -43, 20, 3); }
    if (def.extra === 'goggles') { circ(c, -3, -48, 5, '#9ad0e0', 2); circ(c, 8, -48, 5, '#9ad0e0', 2); box(c, 12, -26, 10, 4, '#9aa4b0', 1, 1.5); }
    if (def.extra === 'fingers') { for (let i = 0; i < 4; i++) box(c, 12 + i * 2.5, -22, 2, 12 + i % 2 * 3, '#f2c59a', 1, 1); }
    if (def.extra === 'headset') { c.beginPath(); c.arc(0, -42, 13, Math.PI * 1.1, -.1); ol(c, 3); c.stroke(); circ(c, 12, -40, 4, '#333', 2); c.beginPath(); c.moveTo(12, -38); c.quadraticCurveTo(10, -30, 4, -32); c.stroke(); for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(-3, -54, 6, 0, 7); c.fillStyle = '#1a1a1a'; c.fill(); } }
    if (def.extra === 'aviators') { box(c, -4, -45, 8, 5, '#1b1426', 2, 1.5); box(c, 6, -45, 8, 5, '#1b1426', 2, 1.5); box(c, -12, -28, 24, 6, '#8a5a3a', 2, 2); }
    if (def.extra === 'tie') { poly(c, [0, -28, -3, -22, 0, -12, 3, -22], RED, 1.5); for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 12, -22); c.lineTo(s * 20, -14); ol(c, 3); c.stroke(); } }
  } });
  ctx.restore();
  if (talk > 0) { const a = Math.min(1, talk); ctx.globalAlpha = a; box(ctx, -10, -96, 20, 14, PAPER, 6, 2.5); label(ctx, '...', 0, -86, 12, INK); ctx.globalAlpha = 1; }
}
class CrewMember extends Entity {
  constructor(x, y, id) {
    super({ x, y, r: 13, mass: Infinity, team: 'neutral', crewId: id });
    const def = R.crew[id];
    this.interact = { label: `Talk to ${def.name}`, range: 30, fn: () => { this.say(); R.screens.crew.open({ sel: id }); } };
    this.lineT = 4 + Math.random() * 6; this.talk = 0; this.bubble = null;
  }
  say() { const def = R.crew[this.crewId]; const l = def.lines[Math.floor(Math.random() * def.lines.length)]; this.bubble = { text: l, t: 4 }; }
  update(dt, scene) {
    if (!crewApi.has(this.crewId)) { this.dead = true; return; }
    const p = scene.player; if (p) this.face = p.x < this.x ? -1 : 1;
    if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
    if (p && Math.hypot(p.x - this.x, p.y - this.y) < 220 && (this.lineT -= dt) <= 0) { this.lineT = 12 + Math.random() * 10; this.say(); }
  }
  draw(ctx, scene) {
    drawCrew(ctx, R.crew[this.crewId], scene.time, this.face);
    const asg = G.state.crew[this.crewId]?.assigned; if (asg) { label(ctx, asg === 'crimes' ? 'ON A JOB' : 'AT ' + (R.buildings[asg]?.name || asg).toUpperCase(), 0, 16, 9, GOLD); }
    if (this.bubble) {
      const txt = this.bubble.text; ctx.font = '800 12px Nunito, sans-serif'; const words = txt.split(' '), lines = []; let c = '';
      for (const w of words) { if (ctx.measureText(c + ' ' + w).width > 170 && c) { lines.push(c); c = w; } else c = c ? c + ' ' + w : w; } lines.push(c);
      const bw = Math.max(...lines.map(l => ctx.measureText(l).width)) + 18, bh = lines.length * 15 + 10, by = -70 - bh;
      ctx.globalAlpha = Math.min(1, this.bubble.t * 2);
      box(ctx, -bw / 2, by, bw, bh, PAPER, 10, 2.5); poly(ctx, [-6, by + bh - 1, 6, by + bh - 1, 0, by + bh + 9], PAPER, 0);
      ctx.fillStyle = INK; ctx.textAlign = 'center'; lines.forEach((l, i) => ctx.fillText(l, 0, by + 17 + i * 15)); ctx.globalAlpha = 1;
    }
  }
}
R.props.econ_crew = (scene, x, y, o = {}) => new CrewMember(x, y, o.id);
export { drawCrew };

// ------------------------------------------------------------------ crew screen
let cur = null;
R.screens.crew = {
  open({ sel } = {}) {
    if (cur) return; const sc = G.scene; if (sc?.player) sc.player.busy = true;
    cur = modal((el, close) => {
      const render = () => {
        el.innerHTML = '';
        el.append(h('div', { class: 'ec-head', style: 'margin:-20px -20px 12px;border-radius:14px 14px 0 0' }, h('h2', {}, 'The Crew'), h('button', { class: 'btn ec-x', onclick: close }, 'Close')));
        const ids = crewApi.list();
        if (!ids.length) { el.append(h('p', {}, "No crew yet. Hugh is a team of one. A very polite, very lonely team. Help people around the world and some of them may join you.")); return; }
        el.append(h('p', { class: 'ec-sub' }, 'Every crew member gives a perk. Assign them to a lair building (+50% output) or to "Crimes" for a crime bonus.'));
        const list = h('div', { class: 'ec-list' });
        for (const id of ids) {
          const def = R.crew[id], st = G.state.crew[id];
          const cv = h('canvas', { width: 88, height: 112, style: 'width:44px;height:56px;flex:none;background:#1b1426;border-radius:10px' });
          const g = cv.getContext('2d'); g.scale(2, 2); g.translate(22, 52); drawCrew(g, def, 0, 1);
          const selEl = h('select', { style: 'font:700 14px Nunito;border-radius:8px;padding:4px;max-width:180px' });
          selEl.append(h('option', { value: '' }, 'Lounging'), h('option', { value: 'crimes' }, 'Crimes'));
          for (const bid in G.state.lair.buildings) selEl.append(h('option', { value: bid }, R.buildings[bid]?.name || bid));
          selEl.value = st.assigned || '';
          selEl.onchange = () => { crewApi.assign(id, selEl.value || null); G.sfx('ui_click'); render(); };
          list.append(h('div', { class: 'ec-row', style: id === sel ? 'border-color:#ffc53d' : '' }, cv, h('div', { class: 't' }, h('b', {}, def.name), h('div', {}, h('i', {}, def.title)), h('div', {}, def.perkText), h('div', { style: 'color:#ffc53d' }, def.crimeText)), selEl));
        }
        el.append(list);
      };
      render();
    }, { cls: 'panel ec-pnl', onClose: () => { cur = null; if (sc?.player) sc.player.busy = false; } });
    G.sfx('ui_open');
  },
  close() { cur?.close(); },
};
