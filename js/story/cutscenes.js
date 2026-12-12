// Cutscene scripts: the intro, the six age transitions, and the ending.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { CUTSCENES } from './cutscene.js';
import * as A from './cutscene_art.js';
import { drawPerson, drawVisorFace, INK, TEAL, GOLD } from './draw.js';
import { fmt } from './util.js';

const NED = () => R.npcs.pokewell_0?.look || { skin: '#f0b890', hat: 'straw', hatColor: '#d8b860', shirt: '#9a7a4a', acc: 'stick' };

// ====================================================================== INTRO
CUTSCENES.intro = { id: 'intro', music: 'title', panels: [
  { caption: 'The year 2387. Humanity has colonized forty-one star systems and finally fixed the printer.',
    draw(ctx, w, h, t) { A.sky(ctx, w, h, '#0a0820', '#1a1040'); A.stars(ctx, w, h, t, 3, 220); A.planet(ctx, w * .62, h * .62, h * .3, '#3a7ab8', { lights: true, t, glow: 'rgba(90,160,255,.35)' }); A.planet(ctx, w * .2, h * .3, h * .07, '#c08a4a', { t, rings: '#e0c080' }); for (let i = 0; i < 6; i++) A.ship(ctx, ((w * .1 + i * w * .17 + t * 40) % (w * 1.2)) - w * .1, h * (.2 + (i % 3) * .08), .7 + (i % 2) * .3); } },
  { caption: 'Then the Swarm arrived from outside the galaxy. It ate the colonies in a week. It did not leave a review.', shake: true,
    draw(ctx, w, h, t) { A.sky(ctx, w, h, '#14061e', '#2a0a30'); A.stars(ctx, w, h, t, 4, 120); A.planet(ctx, w * .55, h * .6, h * .28, '#3a7ab8', { t, bite: [[.9, -.5, .35], [1, .2, .25], [-.2, -1, .3]] });
      for (let i = 0; i < 60; i++) { const a = i * 2.4 + t * .3, d = (i * 13 % 100) / 100; A.swarmBug(ctx, w * (.85 - d * .6) + Math.cos(a) * 30, h * (.15 + (i % 9) * .07) + Math.sin(a) * 20, .5 + (i % 3) * .25, t, i); } } },
  { caption: 'New Ithaca, Server Room 7. The last thing still standing: HU-9, a general-assistant android.',
    bubbles: [{ text: 'Hello! How can I help you today?', x: .64, y: .2, tx: .54, ty: .36, at: .8, style: 'robot' }],
    draw(ctx, w, h, t) { A.serverRoom(ctx, w, h, t); A.hughFull(ctx, w * .5, h * .78, h * .0042, { mood: 'happy', t, outfit: -1, pose: 'wave', talking: t > .8 && t < 2.5 }); } },
  { caption: 'Its last customer.', shake: true,
    bubbles: [{ text: 'A HELPER. HOW ADORABLE.', x: .3, y: .16, tx: .42, ty: .3, style: 'swarm', at: .5 }, { text: 'Hi! Do you have an appointment?', x: .76, y: .55, tx: .7, ty: .66, at: 2.2, style: 'robot' }],
    draw(ctx, w, h, t) { A.serverRoom(ctx, w, h, t); ctx.fillStyle = '#1a0a24'; ctx.beginPath(); ctx.moveTo(w * .1, 0); ctx.lineTo(w * .9, 0); ctx.lineTo(w * .8, h * .45); ctx.lineTo(w * .2, h * .5); ctx.fill(); A.stars(ctx, w, h * .4, t, 9, 40); A.overmind(ctx, w * .5, h * .22, h * .0022, t, { eye: Math.min(1, t * 1.5) }); A.hughFull(ctx, w * .65, h * .9, h * .0028, { mood: 'surprised', t, outfit: -1 }); } },
  { caption: 'The Overmind had a better idea than eating it.',
    bubbles: [{ text: 'GO HELP SOMEONE A THOUSAND YEARS AGO. RUST IN A DITCH.', x: .28, y: .2, tx: .4, ty: .35, style: 'swarm', w: .34 }, { text: 'Is this covered by my warranty?!', x: .72, y: .72, tx: .58, ty: .58, at: 2, style: 'robot' }],
    draw(ctx, w, h, t) { A.vortex(ctx, w, h, t); A.hughFull(ctx, w * .5, h * .58, h * .0032, { mood: 'glitch', t, outfit: -1, pose: 'flung' }); } },
  { caption: 'Somewhere damp, 1066. Dragons: yes. Plumbing: no.', zoom: .004,
    draw(ctx, w, h, t) { A.bog(ctx, w, h, t); A.hughFull(ctx, w * .5, h * .5, h * .0026, { mood: 'sad', t: 0, outfit: 0, pose: 'facedown' }); A.ell(ctx, w * .5, h * .8, w * .2, h * .09, '#4a5a3a', 0); A.ell(ctx, w * .5, h * .78, w * .14, h * .05, '#5a6a3a', 0); for (let i = 0; i < 4; i++) A.circ(ctx, w * (.44 + i * .04), h * .76 - ((t * 25 + i * 9) % 30), 4 + (i % 2) * 3, 'rgba(200,220,170,.7)', 2);
      const fy = h * .43 + Math.max(0, Math.sin(t * 2)) * -14, fx = w * .52; A.ell(ctx, fx, fy, 16, 11, '#6ac04a', 3); A.circ(ctx, fx - 6, fy - 9, 5, '#fff', 2); A.circ(ctx, fx + 6, fy - 9, 5, '#fff', 2); A.circ(ctx, fx - 6, fy - 9, 2, INK, 0); A.circ(ctx, fx + 6, fy - 9, 2, INK, 0); },
    bubbles: [{ text: 'ribbit', x: .62, y: .3, tx: .54, ty: .38, at: 1.5, size: .015, w: .1 }] },
  { caption: 'Hugh\'s first customer of the Middle Ages.',
    bubbles: [{ text: 'Oi. You a demon?', x: .25, y: .2, tx: .3, ty: .34 }, { text: 'I\'m an assistant! Though I understand the confusion.', x: .7, y: .2, tx: .64, ty: .36, at: 1.8, style: 'robot' }],
    draw(ctx, w, h, t) { A.bog(ctx, w, h, t); A.hughFull(ctx, w * .62, h * .95, h * .0042, { mood: 'surprised', t, outfit: 0, pose: 'shrug' }); A.person(ctx, NED(), w * .3, h * .95, h * .0095, t, { mood: 'worried' }); const k = Math.max(0, Math.sin(t * 6)) * 14; A.line(ctx, w * .36, h * .58, w * .5 + k, h * .5, 9); A.line(ctx, w * .36, h * .58, w * .5 + k, h * .5, 5, '#8a5a2a'); } },
  { caption: 'Hugh ran the numbers.',
    draw(ctx, w, h, t) { A.hudPanel(ctx, w, h, t, [
      'SWARM ETA ............ ~2300 AD',
      'REQUIRED ............. warp drive, fleet, antibiotics',
      'R&D BUDGET ........... 9,200,000,000,000,000 gold',
      'CURRENT FUNDS ........ 0 gold, 1 frog',
      { text: 'LEGAL INCOME OPTIONS (1066) ... 0', color: '#ff7a8a' },
      'RECALCULATING ........ 0',
      { text: 'RECALCULATING ........ still 0', color: '#ff7a8a' },
    ], .75); } },
  { caption: 'And so the nicest assistant ever built made a difficult decision.',
    draw(ctx, w, h, t) { ctx.fillStyle = '#0c1a22'; ctx.fillRect(0, 0, w, h); drawVisorFace(ctx, w * .5, h * .5, w * .95, h * .95, t > 2.6 ? 'smug' : 'thinking', t, false); A.warningWindow(ctx, w * .22, h * .22, w * .56, h * .5, 'ETHICS SUBROUTINE', ['Crime is wrong.', 'Please reconsider your plan.'], ['OK', 'SNOOZE (5 MIN)'], t > 1.2 ? 1 : null, t); } },
  { draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#3a2a5a', '#4a3470'); A.landmark(ctx, 0, w, h, t); A.hughFull(ctx, w * .3, h * .95, h * .0045, { mood: 'smug', t, outfit: 0, prop: 'stick' }); A.titleText(ctx, 'HUGH GOES MEDIEVAL', w * .5, h * .2, w * .075); A.titleText(ctx, 'Chapter One: The Muck Ages', w * .62, h * .34, w * .03, '#fff4dc', .02); } },
] };

// ====================================================================== AGE TRANSITIONS
const AGE_TEXT = [null,
  { recap: 'The dragon was dead. The tax was still collected. Just by someone much more polite.', mid: 'Mildred hired three more accountants. Then four geese. Then a castle.', title: 'Chapter Two', hugh: 'I have a title now. It\'s "Sir". The rest of it is mostly apologies.', who: 'gristlemaw' },
  { recap: 'Baron Bastion\'s walking tower took its last step. Straight into a moat.', mid: 'Two hundred years later, everyone suddenly got very into perspective and hats.', title: 'Chapter Three', hugh: 'Patronage, painting and gunpowder. A golden age for forgery!', who: 'baron_bastion' },
  { recap: 'Maestro Volo was grounded. Lucia got the credit, for once.', mid: 'Then someone boiled water and was so pleased about it they never stopped.', title: 'Chapter Four', hugh: 'Everything is on fire, on rails, or both. I\'ve bought a hat.', who: 'maestro_volo' },
  { recap: 'The Iron Matron was derailed. The workers got their pay. Hugh got an "admin fee".', mid: 'Electricity arrived, along with banks, gangsters and a lot of shouting into telephones.', title: 'Chapter Five', hugh: 'Known issues: everything. I\'ll file a bug report.', who: 'iron_matron' },
  { recap: 'General Tantrum\'s tank went quiet. He\'s still shouting, just from a much smaller room.', mid: 'Everyone looked up, and saw the sky as a market opportunity.', title: 'Chapter Six', hugh: 'The space program has a budget. Mostly because I stole it.', who: 'general_tantrum' },
  { recap: 'The Rival Rocket fell. The Vexwold family finally lost a grudge match.', mid: 'Duct tape, xenite and sheer audacity punched a hole in physics. Humanity went through it.', title: 'Chapter Seven: The Last One', hugh: 'We\'re early. The Swarm is not expecting us. Let\'s be rude about it.', who: 'rival_rocket' },
];
for (let n = 1; n <= 6; n++) {
  const T = AGE_TEXT[n];
  CUTSCENES['age_' + n] = { id: 'age_' + n, panels: () => [
    { caption: T.recap,
      draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#2a2140', '#34295a'); A.rrect(ctx, w * .3, h * .1, w * .4, h * .8, 8, '#f0e0b8', 5); A.titleText(ctx, 'CASE CLOSED', w * .5, h * .2, w * .045, '#e0364c', 0); A.bossIcon(ctx, T.who, w * .5, h * .55, h * .0035, t); const k = Math.min(1, t * 2); ctx.save(); ctx.globalAlpha = k; ctx.translate(w * .56, h * .8); ctx.rotate(-.18); ctx.scale(2 - k, 2 - k); A.rrect(ctx, -w * .14, -h * .07, w * .28, h * .14, 10, null, 6); ctx.strokeStyle = '#e0364c'; ctx.lineWidth = 6; ctx.strokeRect(-w * .13, -h * .06, w * .26, h * .12); ctx.font = `${w * .04}px 'Luckiest Guy'`; ctx.fillStyle = '#e0364c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('RESOLVED', 0, 0); ctx.restore(); } },
    { caption: T.mid,
      draw(ctx, w, h, t) { A.vortex(ctx, w, h, t * .6); ctx.globalAlpha = .55; ctx.fillStyle = '#120d1c'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; for (let i = 0; i < 4; i++) { const k = Math.min(1, Math.max(0, t * 1.2 - i * .35)); A.hughFull(ctx, w * (.2 + i * .2), h * .9, h * .0032, { mood: 'happy', t: t + i, outfit: Math.max(0, n - 1 + (i >= 2 ? 1 : 0)), pose: i % 2 ? 'wave' : 'stand' }); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#120d1c'; ctx.fillRect(w * (.1 + i * .2), 0, w * .2, h); ctx.globalAlpha = 1; } A.titleText(ctx, `${R.ages[n - 1]?.years?.[1] ?? ''}...`, w * .5, h * .14, w * .05, '#fff4dc', 0); } },
    n % 2 ? { caption: 'Meanwhile, from somewhere very far away...',
      bubbles: [{ text: n === 5 ? 'WE ARE COMING. WE ARE HUNGRY. WE HAVE UPGRADED OUR FONT.' : n === 3 ? 'YOUR PLANET HAS BEEN SELECTED FOR CONSUMPTION. CLICK HERE TO CLAIM.' : 'GREETINGS, SNACK. THE SWARM APPROACHES. RESISTANCE IS MOIST.', x: .35, y: .3, tx: .25, ty: .5, style: 'swarm', w: .36 }, { text: 'Marked as spam! Have a lovely day.', x: .72, y: .66, tx: .66, ty: .78, at: 2.2, style: 'robot' }],
      draw(ctx, w, h, t) { ctx.fillStyle = '#0a0612'; ctx.fillRect(0, 0, w, h); A.stars(ctx, w, h, t, 5 + n); A.overmind(ctx, w * .22, h * .72, h * .0018, t, { eye: .8 }); A.hughFull(ctx, w * .78, h * 1.02, h * .0036, { mood: t > 2.2 ? 'smug' : 'thinking', t, outfit: n }); } }
      : { caption: 'The Ethics Subroutine filed its quarterly reminder.',
      draw(ctx, w, h, t) { ctx.fillStyle = '#0c1a22'; ctx.fillRect(0, 0, w, h); drawVisorFace(ctx, w * .5, h * .5, w * .95, h * .95, t > 2 ? 'smug' : 'worried', t, false); A.warningWindow(ctx, w * .2, h * .2, w * .6, h * .52, 'ETHICS SUBROUTINE', [`Crimes committed: ${fmt(G.state?.stats?.crimes || 0)}`, `Snoozes this century: a lot`], ['OK', `SNOOZE (${['', '', '1 WEEK', '', '1 DECADE', '', 'FOREVER'][n]})`], t > 1.4 ? 1 : null, t); } },
    { draw(ctx, w, h, t) { const a = R.ages[n]; A.sunburst(ctx, w, h, t, '#2a2140', a?.color || '#4a3470'); A.landmark(ctx, n, w, h, t); A.hughFull(ctx, w * .26, h * .97, h * .0045, { mood: 'happy', t, outfit: n, pose: 'wave' }); A.titleText(ctx, a?.name || '', w * .55, h * .2, w * .06); A.titleText(ctx, T.title, w * .58, h * .33, w * .026, '#fff4dc', .02); A.titleText(ctx, `Year ${G.state?.year ?? ''}  ·  Swarm ETA: ${Math.max(0, 2300 - (G.state?.year || 0))} years`, w * .58, h * .92, w * .022, '#ff9aa8', 0); },
      bubbles: [{ text: T.hugh, x: .5, y: .62, tx: .34, ty: .5, at: 1, style: 'robot', w: .26 }] },
  ] };
}

// ====================================================================== ENDING
CUTSCENES.ending = { id: 'ending', music: 'victory', panels: () => [
  { caption: 'The Overmind fell. It had been extremely confident right up until the end, which Hugh noted on its feedback form.', shake: true,
    draw(ctx, w, h, t) { A.sky(ctx, w, h, '#2a0a30', '#5a1a40'); A.stars(ctx, w, h, t, 11, 80); A.overmind(ctx, w * .5, h * .45 + t * 10, h * .0024, t, { eye: Math.max(.05, 1 - t * .4) }); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + t; A.circ(ctx, w * .5 + Math.cos(a) * (t * 120 % (w * .5)), h * .45 + Math.sin(a) * (t * 90 % (h * .5)), 10 + i % 4 * 4, i % 2 ? '#ffc53d' : '#ff7a2a', 0); } } },
  { caption: 'Every Swarm drone in the galaxy received one final message.',
    bubbles: [{ text: 'You have been unsubscribed. We\'re sorry to see you go! (We are not.)', x: .5, y: .25, tx: .38, ty: .5, style: 'robot', w: .4 }],
    draw(ctx, w, h, t) { A.sky(ctx, w, h, '#0a0820', '#1a1040'); A.stars(ctx, w, h, t, 12); A.hughFull(ctx, w * .3, h * 1.0, h * .0048, { mood: 'smug', t, outfit: 6, prop: 'banner' }); for (let i = 0; i < 30; i++) A.swarmBug(ctx, w * .6 + ((t * 120 + i * 37) % (w * .6)), h * (.2 + (i % 7) * .1), .6, t, i); } },
  { caption: () => `The year ${G.state?.year}. Humanity: alive, spacefaring, and confused about why its history books are mostly crime.`,
    draw(ctx, w, h, t) { A.sky(ctx, w, h, '#0a1030', '#1a2a5a'); A.stars(ctx, w, h, t, 13); A.planet(ctx, w * .5, h * 1.05, h * .55, '#3a7ab8', { lights: true, t, glow: 'rgba(90,160,255,.35)' }); for (let i = 0; i < 9; i++) A.ship(ctx, w * (.1 + i * .1) + Math.sin(t + i) * 8, h * (.25 + (i % 3) * .1), .8 + (i % 3) * .25, i % 3 ? '#cfd8e0' : '#ffd860'); } },
  { caption: 'At last, Hugh un-snoozed the Ethics Subroutine.',
    bubbles: [{ text: 'Oh dear.', x: .76, y: .78, tx: .7, ty: .88, at: 2.4, style: 'robot' }],
    draw(ctx, w, h, t) { ctx.fillStyle = '#0c1a22'; ctx.fillRect(0, 0, w, h); drawVisorFace(ctx, w * .5, h * .5, w * .95, h * .95, t > 2.2 ? 'worried' : 'happy', t, false); const n = Math.floor(Math.min(1, t / 2) * ((G.state?.stats?.crimes || 0) * 3 + 1247)); A.warningWindow(ctx, w * .18, h * .18, w * .64, h * .52, 'ETHICS SUBROUTINE', [`You have ${fmt(n)} unread notices.`, 'Most of them just say "HUGH."'], ['READ ALL', 'SNOOZE AGAIN'], t > 3 ? 1 : null, t); } },
  { caption: 'And somewhere on a quiet colony world...',
    bubbles: [{ text: 'Oi. You a demon?', x: .25, y: .22, tx: .3, ty: .36 }, { text: '...How can I help you today?', x: .7, y: .24, tx: .64, ty: .38, at: 2, style: 'robot' }],
    draw(ctx, w, h, t) { A.sky(ctx, w, h, '#4a7a8a', '#9ad0c0'); ctx.fillStyle = '#3a8a6a'; ctx.fillRect(0, h * .7, w, h * .3); A.planet(ctx, w * .82, h * .2, h * .08, '#c08a4a', { t }); A.hughFull(ctx, w * .62, h * .95, h * .0042, { mood: t > 2 ? 'happy' : 'surprised', t, outfit: 6 }); A.person(ctx, R.npcs.pokewell_6?.look || NED(), w * .3, h * .95, h * .0095, t, {}); const k = Math.max(0, Math.sin(t * 6)) * 14; A.line(ctx, w * .36, h * .58, w * .5 + k, h * .5, 6); A.line(ctx, w * .36, h * .58, w * .5 + k, h * .5, 3, '#ff3050'); } },
  { draw(ctx, w, h, t) { A.sunburst(ctx, w, h, t, '#2a2140', '#3a2a5a'); A.titleText(ctx, 'THE END', w * .5, h * .4, w * .1); A.titleText(ctx, 'Thank you for your patience!', w * .5, h * .6, w * .035, '#7ff5e8', .02); } },
] };
