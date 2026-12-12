// Ending: final cutscene, score (in-world year vs the 2300 deadline), stats, credits, then title or keep playing.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { modal, h, injectCSS } from '../core/ui.js';
import { S, fmt } from './util.js';
import { saveGame } from '../core/save.js';

injectCSS('story-ending', `
.end{width:min(760px,94vw);text-align:center;padding:18px 24px!important}
.end .yr{font:68px/1 'Luckiest Guy',system-ui;color:#ffc53d;text-shadow:0 5px 0 #1b1426;margin:6px 0}
.end .vs{font:800 18px Nunito;color:#ff9aa8}
.end .rank{font:30px 'Luckiest Guy',system-ui;color:#7ff5e8;margin:12px 0 4px}
.end .rq{font:italic 600 16px Nunito;color:#d8c8f0;margin-bottom:12px}
.end .stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:14px 0}
.end .stats div{background:#3a2f58;border:3px solid #1b1426;border-radius:12px;padding:8px 6px;font:800 13px Nunito;color:#b8a8d8}
.end .stats b{display:block;font:24px 'Luckiest Guy',system-ui;color:#fff4dc}
.end .credits{height:130px;overflow:hidden;position:relative;margin:10px 0;border-radius:12px;background:#1b1426;mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent);-webkit-mask-image:linear-gradient(transparent,#000 15%,#000 85%,transparent)}
.end .roll{position:absolute;left:0;right:0;top:100%;animation:roll 40s linear forwards;font:700 15px/1.7 Nunito;color:#fff4dc}
.end .roll h4{font:20px 'Luckiest Guy',system-ui;color:#ffc53d;margin:14px 0 2px}
@keyframes roll{to{transform:translateY(-100%) translateY(-200px)}}
.end .btns{display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:12px}
@media (max-width:560px){.end .stats{grid-template-columns:repeat(2,1fr)}.end .yr{font-size:60px}}
`);
function rank(year) {
  if (year < 2000) return ['Temporal Overachiever', 'The Swarm arrived to find humanity already waiting, with snacks and a restraining order.'];
  if (year < 2100) return ['Legendary Warlord-Assistant', 'Two centuries early. The Overmind is still checking its calendar.'];
  if (year < 2200) return ['Excellent Service', 'Comfortably ahead of schedule. Please rate your apocalypse five stars.'];
  if (year < 2300) return ['Just in Time', 'Cutting it close, but a deadline met is a deadline met.'];
  return ['Late, But Polite', 'The Swarm got here first. You beat it anyway. It was very awkward for everyone.'];
}
const hms = s => { s = Math.round(s); const h2 = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h2 ? `${h2}h ${m}m` : `${m}m ${s % 60}s`; };
const CREDITS = [
  ['Starring', 'HU-9 as Hugh', 'The Ethics Subroutine as Itself (snoozed)', 'The Overmind as The Overmind (unsubscribed)'],
  ['The Crew', 'Mildred Tallow · Sir Wobble · Lucia Ferretti', 'Fingers McGill · Dot Marlowe · Major Payload · Zix'],
  ['The Pokewells', 'Ned · Agnes · Lorenzo · Constance · Ray · Nova · Ensign Poke-Well', '(and their sticks)'],
  ['The Vexwolds', 'Barnaby I through XV', 'Tapestry by the Vexwold Family Grudge Fund'],
  ['Special Thanks', 'Gary (a troll)', 'Lord Honksworth (a goose, ageless)', 'Commodore Honksworth (a goose, ranked)', 'Gerald (the intern)'],
  ['Funded By', 'Crime', 'More crime', 'A refund nobody authorized'],
  ['No geese were harmed', 'Several were promoted.'],
  ['Thank you for your patience!', 'Your call was important to us.'],
];
export function openEnding() {
  return R.screens.cutscene.open({ id: 'ending' }).then(() => new Promise(res => {
    const s = G.state; const year = s.year; const [rk, rq] = rank(year); const diff = 2300 - year;
    S().endingSeen = true; saveGame();
    G.sfx('victory'); R.music.play?.('victory');
    modal((el, close) => {
      el.classList.add('end');
      el.append(
        h('h2', { text: 'The Swarm Is Defeated' }),
        h('div', { class: 'vs', text: 'Humanity won in the year' }),
        h('div', { class: 'yr', text: String(year) }),
        h('div', { class: 'vs', text: diff > 0 ? `${diff} years before the 2300 deadline` : diff === 0 ? 'Exactly on the deadline' : `${-diff} years after the deadline` }),
        h('div', { class: 'rank', text: rk }), h('div', { class: 'rq', text: rq }),
        h('div', { class: 'stats' },
          ...[['Play time', hms(s.stats.playTime)], ['Crimes', fmt(s.stats.crimes)], ['Deaths', fmt(s.stats.deaths)], ['Enemies resolved', fmt(s.stats.kills)], ['Gold earned', fmt(s.stats.earned?.gold || 0)], ['Ethics snoozes', fmt((S().snoozes || 0) + (s.stats.crimes || 0))]]
            .map(([k, v]) => h('div', {}, h('b', { text: v }), k))),
        h('div', { class: 'credits' }, h('div', { class: 'roll' }, ...CREDITS.map(([t, ...rest]) => h('div', {}, h('h4', { text: t }), ...rest.map(r => h('div', { text: r })))))),
        h('div', { class: 'btns' },
          h('button', { class: 'btn', onclick: () => { close(); }, text: 'Keep Playing' }),
          h('button', { class: 'btn', style: 'background:#7ff5e8', onclick: () => { close(); toTitle(); }, text: 'Return to Title' })),
      );
    }, { onClose: res, escCloses: true });
  }));
}
function toTitle() { const T = R.scenes.title; if (T) { try { G.setScene(new T()); return; } catch (e) { console.error(e); } } location.reload(); }
R.screens.ending = { open: openEnding, close() {} };
