// Age-6 ending: three endings picked by the Overmind's final question, plus a score screen ranked by the year.
//  closed          "Ticket Closed"        (default)
//  unsubscribe     "Unsubscribe"          (true ending: Zix + Spam Decryptor + 20 spam decoded)
//  new_management  "New Management"       (accepted 3 final offers, or said yes to 3 Clicker offers)
// Overrides R.screens.ending (base flow calls it after the Overmind dies). The base ending stays the fallback.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { modal, h, injectCSS } from '../../core/ui.js';
import { saveGame } from '../../core/save.js';
import { CUTSCENES } from '../../story/cutscene.js';
import * as A from '../../story/cutscene_art.js';
import { drawVisorFace } from '../../story/draw.js';
import { S7, fmt, FACTIONS, standing } from './common.js';

const BASE_ENDING = R.screens.ending;
const NAMES = { closed: 'Ticket Closed', unsubscribe: 'Unsubscribe', new_management: 'New Management' };

export function rankFor(year) {
  if (year < 2150) return ['Instant Resolution', 'The Swarm\'s ticket was closed before it finished typing it.'];
  if (year < 2200) return ['Same-Day Service', 'Fast, courteous, and only mildly war-crimey.'];
  if (year < 2250) return ['Within SLA', 'Resolved within the agreed service window. Please rate us five stars.'];
  if (year < 2300) return ['Escalated', 'It went up two managers, but the customer (humanity) is satisfied.'];
  return ['Fashionably Late', 'The Swarm arrived first. You beat it anyway, while apologizing for the wait.'];
}

const sky = (ctx, w, h, a, b) => A.sky(ctx, w, h, a, b);
function panelsFor(kind) {
  const yr = () => G.state?.year ?? 2300, late = (G.state?.year ?? 0) >= 2300;
  const common0 = { caption: 'The Queen-Mind sagged. Every drone in the galaxy felt it, like the moment a reply-all chain finally stops.', shake: true,
    draw(ctx, w, h, t) { sky(ctx, w, h, '#2a0a30', '#5a1a40'); A.stars(ctx, w, h, t, 11, 80); A.overmind(ctx, w * .5, h * .45 + t * 8, h * .0024, t, { eye: Math.max(.05, 1 - t * .35) }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + t; A.circ(ctx, w * .5 + Math.cos(a) * (t * 120 % (w * .5)), h * .45 + Math.sin(a) * (t * 90 % (h * .5)), 8 + i % 4 * 4, i % 2 ? '#ffc53d' : '#c05aff', 0); } } };
  const lateP = late ? [{ caption: 'Strictly speaking, the deadline had passed. Hugh filed a polite note explaining the delay. It was eleven pages long.',
    draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#2a2140', '#3a2a5a'); A.warningWindow(ctx, w * .2, h * .2, w * .6, h * .5, 'LATE SUBMISSION', [`Deadline: 2300. Delivered: ${yr()}.`, 'Reason: "traffic".'], ['ACCEPT', 'ACCEPT ANYWAY'], t > 1.5 ? 0 : null, t); } }] : [];
  if (kind === 'unsubscribe') return [common0,
    { caption: 'Zix produced a decoder ring from a cereal box older than most stars. Hugh read the Swarm its own fine print.',
      bubbles: [{ text: 'To unsubscribe from ALL hives, reply STOP. You have replied STOP.', x: .5, y: .2, tx: .5, ty: .4, style: 'robot', w: .44 }],
      draw(ctx, w, h, t) { sky(ctx, w, h, '#0a0820', '#1a1040'); A.stars(ctx, w, h, t, 12); A.hughFull(ctx, w * .32, h * 1.0, h * .0046, { mood: 'smug', t, outfit: 6 }); A.circ(ctx, w * .62, h * .62, h * .08, '#ffc53d', 6); A.circ(ctx, w * .62, h * .62, h * .045, '#1b1426', 0); } },
    { caption: 'Across ten thousand worlds the drones stopped, blinked, and for the first time in their lives received no instructions at all.',
      draw(ctx, w, h, t) { sky(ctx, w, h, '#1a2a4a', '#3a5a7a'); A.stars(ctx, w, h, t, 14, 60); for (let i = 0; i < 26; i++) A.swarmBug(ctx, w * ((i * .137) % 1), h * (.35 + (i % 6) * .1) + Math.sin(t + i) * 6, .9, t * .2, i, '#a08ac8'); A.titleText(ctx, 'UNSUBSCRIBED', w * .5, h * .18, w * .06, '#7ff5e8', 0); } },
    { caption: 'Some of them took up gardening. One opened a small, very polite café on Verdigris. The coffee is bad. The service is impeccable.',
      bubbles: [{ text: 'How can I help you today?', x: .3, y: .3, tx: .35, ty: .5, style: 'robot' }, { text: '...that is MY line.', x: .72, y: .3, tx: .66, ty: .5, at: 1.8, style: 'robot' }],
      draw(ctx, w, h, t) { sky(ctx, w, h, '#4a7a8a', '#9ad0c0'); ctx.fillStyle = '#3a8a6a'; ctx.fillRect(0, h * .72, w, h * .28); A.swarmBug(ctx, w * .36, h * .72, 4.2, t, 3, '#8a6ab8'); A.hughFull(ctx, w * .7, h * .98, h * .0042, { mood: t > 1.8 ? 'surprised' : 'happy', t, outfit: 6 }); } },
    ...lateP,
    { caption: () => `The year ${yr()}. The Ethics Subroutine was un-snoozed, read the report, and asked to be snoozed again. Request granted.`,
      draw(ctx, w, h, t) { ctx.fillStyle = '#0c1a22'; ctx.fillRect(0, 0, w, h); drawVisorFace(ctx, w * .5, h * .5, w * .95, h * .95, t > 2 ? 'smug' : 'happy', t, false); A.warningWindow(ctx, w * .2, h * .2, w * .6, h * .5, 'ETHICS SUBROUTINE', [`Crimes: ${fmt(G.state?.stats?.crimes || 0)}. Galaxies saved: 1.`, 'Net ethics: complicated.'], ['OK', 'SNOOZE'], t > 2.5 ? 1 : null, t); } },
    { draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#1a3a3a', '#2a5a5a'); A.titleText(ctx, 'THE END', w * .5, h * .38, w * .1); A.titleText(ctx, 'You have been unsubscribed. Have a lovely day.', w * .5, h * .58, w * .03, '#7ff5e8', .02); } },
  ];
  if (kind === 'new_management') return [common0,
    { caption: 'Hugh had accepted the offer. Several times. In writing. By face.',
      bubbles: [{ text: 'Congratulations on your new role! Your lanyard is in the mail.', x: .4, y: .2, tx: .3, ty: .45, style: 'swarm', w: .4 }, { text: 'Does it come with dental?', x: .72, y: .62, tx: .68, ty: .8, at: 2, style: 'robot' }],
      draw(ctx, w, h, t) { ctx.fillStyle = '#120a1c'; ctx.fillRect(0, 0, w, h); A.stars(ctx, w, h, t, 7); A.overmind(ctx, w * .25, h * .7, h * .0016, t, { eye: .5 }); A.hughFull(ctx, w * .72, h * 1.02, h * .0042, { mood: 'thinking', t, outfit: 6 }); } },
    { caption: 'Under New Management, the Swarm pivoted. Planets are no longer eaten. They are "onboarded". Most of them seem fine with it.',
      draw(ctx, w, h, t) { sky(ctx, w, h, '#2a1040', '#4a2060'); A.stars(ctx, w, h, t, 15); for (let i = 0; i < 5; i++) A.planet(ctx, w * (.12 + i * .19), h * (.55 + Math.sin(i) * .1), h * (.06 + (i % 3) * .02), ['#3a7ab8', '#c08a4a', '#4aa86a', '#b84a6a', '#8a8ab8'][i], { t, lights: true }); for (let i = 0; i < 16; i++) A.swarmBug(ctx, w * ((i * .173 + t * .05) % 1), h * (.2 + (i % 4) * .08), .8, t, i); A.titleText(ctx, 'HIVE CUSTOMER SUCCESS', w * .5, h * .14, w * .045, '#ffc53d', 0); } },
    { caption: 'Every drone now ends every sentence with "is there anything else I can help you with?" Hugh says this is a massive cultural improvement.',
      draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#2a2140', '#5a2a7a'); A.hughFull(ctx, w * .5, h * .98, h * .0048, { mood: 'smug', t, outfit: 6, pose: 'wave' }); for (let i = 0; i < 8; i++) A.swarmBug(ctx, w * (.1 + i * .11), h * .3 + Math.sin(t * 2 + i) * 10, 1.3, t, i); } },
    ...lateP,
    { draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#2a1040', '#4a2060'); A.titleText(ctx, 'THE END?', w * .5, h * .38, w * .1); A.titleText(ctx, 'Your call is important to us. All of them. Forever.', w * .5, h * .58, w * .03, '#c8a0ff', .02); } },
  ];
  return [common0,
    { caption: 'Hugh closed the ticket. Resolution: "Customer (the Swarm) no longer requires assistance, or a body."',
      bubbles: [{ text: 'Thank you for choosing HU-9. Your satisfaction is our only directive. Have a lovely day.', x: .48, y: .22, tx: .36, ty: .5, style: 'robot', w: .42 }],
      draw(ctx, w, h, t) { sky(ctx, w, h, '#0a0820', '#1a1040'); A.stars(ctx, w, h, t, 12); A.hughFull(ctx, w * .3, h * 1.0, h * .0048, { mood: 'smug', t, outfit: 6, prop: 'banner' }); for (let i = 0; i < 30; i++) A.swarmBug(ctx, w * .6 + ((t * 120 + i * 37) % (w * .6)), h * (.2 + (i % 7) * .1), .6, t, i); } },
    { caption: () => `The year ${yr()}. Humanity: alive, spacefaring, and confused about why its history books are mostly crime.`,
      draw(ctx, w, h, t) { sky(ctx, w, h, '#0a1030', '#1a2a5a'); A.stars(ctx, w, h, t, 13); A.planet(ctx, w * .5, h * 1.05, h * .55, '#3a7ab8', { lights: true, t, glow: 'rgba(90,160,255,.35)' }); for (let i = 0; i < 9; i++) A.ship(ctx, w * (.1 + i * .1) + Math.sin(t + i) * 8, h * (.25 + (i % 3) * .1), .8 + (i % 3) * .25, i % 3 ? '#cfd8e0' : '#ffd860'); } },
    ...lateP,
    { caption: 'Somewhere far outside the galaxy, a much larger inbox received a short message: "Re: Hive #1 — Escalated."',
      bubbles: [{ text: 'Noted.', x: .5, y: .3, tx: .5, ty: .55, style: 'swarm' }],
      draw(ctx, w, h, t) { ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, w, h); A.stars(ctx, w, h, t, 21, 40); ctx.globalAlpha = Math.min(1, t * .5); A.overmind(ctx, w * .5, h * .7, h * .004, t * .3, { eye: Math.min(1, t * .4), mood: 'angry' }); ctx.globalAlpha = 1; } },
    { draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#2a2140', '#3a2a5a'); A.titleText(ctx, 'THE END', w * .5, h * .4, w * .1); A.titleText(ctx, 'Thank you for your patience!', w * .5, h * .6, w * .035, '#7ff5e8', .02); } },
  ];
}

injectCSS('a6-ending', `
.end7 .ename{font:22px 'Luckiest Guy',system-ui;color:#c8a0ff;letter-spacing:1px}
.end7 .splits{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:10px 0}
.end7 .splits div{background:#2a2140;border:3px solid #1b1426;border-radius:10px;padding:6px 4px;font:800 12px Nunito;color:#b8a8d8}
.end7 .splits b{display:block;font:18px 'Luckiest Guy',system-ui;color:#ffc53d}
.end7 .fac{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin:6px 0;font:800 12px Nunito;color:#d8c8f0}
.end7 .fac span{background:#1b1426;border-radius:8px;padding:3px 8px}
.end7 .last{font:italic 700 15px Nunito;color:#7ff5e8;margin-top:8px}
`);
const hms = s => { s = Math.round(s || 0); const h2 = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h2 ? `${h2}h ${m}m` : `${m}m ${s % 60}s`; };

function openEnding7() {
  const st = S7(), kind = st.ending || 'closed';
  CUTSCENES.g7_ending = { id: 'g7_ending', music: 'victory', panels: () => panelsFor(kind) };
  return R.screens.cutscene.open({ id: 'g7_ending' }).then(() => new Promise(res => {
    const s = G.state, year = s.year, [rk, rq] = rankFor(year), diff = 2300 - year, f = st.fight || {};
    try { (G.state.story || {}).endingSeen = true; } catch (e) {}
    st.endingsSeen = { ...(st.endingsSeen || {}), [kind]: true };
    try { saveGame(); } catch (e) { console.error(e); }
    G.sfx('victory'); R.music?.play?.('victory');
    const runText = `Hugh Goes Medieval: humanity won in ${year} (${rk}). Ending: ${NAMES[kind]}. Tickets closed: ${fmt(st.ticketsClosed || 0)}. Crimes: ${fmt(s.stats.crimes || 0)}. Deaths: ${fmt(s.stats.deaths || 0)}. Overmind: ${f.returned ?? 0}/7 offers returned.`;
    modal((el, close) => {
      el.classList.add('end', 'end7');
      el.append(
        h('h2', { text: 'The Swarm Is Resolved' }),
        h('div', { class: 'ename', text: `Ending: ${NAMES[kind]}` + (st.endingsSeen ? `  (${Object.keys(st.endingsSeen).length}/3 found)` : '') }),
        h('div', { class: 'vs', text: 'Humanity won in the year' }),
        h('div', { class: 'yr', text: String(year) }),
        h('div', { class: 'vs', text: diff > 0 ? `${diff} years before the 2300 deadline` : diff === 0 ? 'Exactly on the deadline' : `${-diff} years after the deadline` }),
        h('div', { class: 'rank', text: rk }), h('div', { class: 'rq', text: rq }),
        h('div', { class: 'stats' },
          ...[['Play time', hms(s.stats.playTime)], ['Tickets closed', fmt(st.ticketsClosed || 0)], ['Crimes', fmt(s.stats.crimes)], ['Deaths', fmt(s.stats.deaths)], ['Gold earned', fmt(s.stats.earned?.gold || 0)], ['Best kill streak', fmt(st.bestTickets || 0)]]
            .map(([k, v]) => h('div', {}, h('b', { text: v }), k))),
        h('div', { class: 'splits' },
          ...[['Overmind fight', hms(f.time)], ['Offers returned', `${f.returned ?? 0}/7`], ['Pop-ups read', fmt(f.popupsClosed || 0)], ['Broadcasts parried', fmt(f.parried || 0)]]
            .map(([k, v]) => h('div', {}, h('b', { text: v }), k))),
        h('div', { class: 'fac' }, ...Object.values(FACTIONS).filter(F => !F.fixed).map(F => h('span', { style: `color:${F.color}`, text: `${F.short}: ${standing(F.id)}` }))),
        h('div', { class: 'last', text: 'Thank you for choosing HU-9. Your satisfaction is our only directive.' }),
        h('div', { class: 'btns' },
          h('button', { class: 'btn', onclick: () => { try { navigator.clipboard?.writeText(runText); G.toast?.('Run copied to clipboard.'); } catch (e) {} }, text: 'Copy my run' }),
          h('button', { class: 'btn', onclick: () => close(), text: 'Keep Playing' }),
          h('button', { class: 'btn', style: 'background:#7ff5e8', onclick: () => { close(); const T = R.scenes?.title; if (T) { try { G.setScene(new T()); return; } catch (e) { console.error(e); } } location.reload(); }, text: 'Return to Title' })),
      );
    }, { onClose: res, escCloses: true });
  }));
}

R.screens.ending = {
  open() { if (G.state?.age === 6 && G.state?.g7) return openEnding7(); return BASE_ENDING?.open?.(); },
  close() { BASE_ENDING?.close?.(); },
};
