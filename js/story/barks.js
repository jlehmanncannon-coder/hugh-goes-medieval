// Barks: short subtitle quips at the bottom of the screen for gameplay events. R.bark(text, {who}).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { h, uiRoot, injectCSS } from '../core/ui.js';
import { S, vars, fmt, snoozeText } from './util.js';
import { speakerInfo } from './speakers.js';

injectCSS('story-bark', `
.bark{position:absolute;left:50%;bottom:clamp(96px,17vh,150px);transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:min(720px,92vw);pointer-events:none;z-index:30;transition:opacity .25s,transform .25s}
.bark.hide{opacity:0;transform:translate(-50%,10px)}
.bark canvas{width:46px;height:46px;flex:0 0 46px;border-radius:50%;border:3px solid #1b1426;background:#1f4a4e;box-shadow:0 3px 0 #1b1426}
.bark .bt{background:rgba(27,20,38,.88);color:#fff4dc;border:2px solid #1b1426;border-radius:12px;padding:7px 13px;font:800 16px/1.3 Nunito,system-ui;text-shadow:0 2px 0 #1b1426}
.bark .bt b{color:var(--c,#7ff5e8);font-family:'Luckiest Guy',system-ui;font-weight:400;letter-spacing:.4px;margin-right:6px}
`);

let el = null, cv = null, txt = null, hideT = null, lastAt = 0, curPri = 0, rafOn = false, curWho = 'hugh', curMood = 'happy', shownAt = 0;
function ensure() {
  if (el && el.isConnected) return;
  cv = h('canvas'); cv.width = cv.height = 92; txt = h('div', { class: 'bt' });
  el = h('div', { class: 'bark hide passthru' }, cv, txt); uiRoot().append(el);
}
function paint() {
  if (!el || el.classList.contains('hide')) { rafOn = false; return; }
  requestAnimationFrame(paint);
  if (G.paused || blocked()) { el.classList.add('hide'); curPri = 0; return; }
  const ctx = cv.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 92, 92);
  const t = performance.now() / 1000; const talking = t - shownAt < 1.4;
  ctx.save(); ctx.translate(-6, 0); ctx.scale(104 / 132 * 1, 104 / 132 * 1);
  try { speakerInfo(curWho).paint(ctx, 132, curMood, talking, t); } catch (e) {}
  ctx.restore();
}
export function bark(text, { who = 'hugh', mood, priority = false, ms } = {}) {
  if (!text || !G.state) return;
  if (blocked() || G.paused) return;
  const now = performance.now();
  if (!priority && now - lastAt < 2600 && curPri) return;
  ensure();
  text = vars(text);
  const info = speakerInfo(who);
  curWho = who; curMood = mood || (who === 'hugh' ? guessMood(text) : 'neutral'); shownAt = now / 1000;
  txt.innerHTML = '';
  txt.style.setProperty('--c', info.color || '#7ff5e8');
  txt.append(h('b', { text: (who === 'hugh' ? 'Hugh' : info.name) + ':' }), text);
  el.classList.remove('hide'); lastAt = now; curPri = 1;
  clearTimeout(hideT); hideT = setTimeout(() => { el.classList.add('hide'); curPri = 0; }, ms || Math.min(6500, 1800 + text.length * 45));
  if (!rafOn) { rafOn = true; requestAnimationFrame(paint); }
}
function guessMood(t) { if (/sorry|ow|oh no|ouch|dear/i.test(t)) return 'worried'; if (/\?$/.test(t)) return 'thinking'; if (/snooz|technically|refund|admin fee/i.test(t)) return 'smug'; return 'happy'; }
R.bark = bark;
for (const evt of ['dialogue:start', 'cutscene:start']) bus.on(evt, () => { if (el) { el.classList.add('hide'); curPri = 0; } });
const blocked = () => R.screens.dialogue?.active || !!document.querySelector('.cut-layer');

// ---- pools with shuffle-bag no-repeat ----
const bags = {};
export function fromPool(key, pool) {
  if (!pool?.length) return null;
  let b = bags[key]; if (!b || !b.length) { b = bags[key] = pool.map((_, i) => i).sort(() => Math.random() - .5); const last = S().barkSeen?.[key]; if (b.length > 1 && b[b.length - 1] === last) b.unshift(b.pop()); }
  const i = b.pop(); if (S().barkSeen) S().barkSeen[key] = i; return pool[i];
}
export const POOLS = {
  firstKill: ["Oh! Oh no. I'm so sorry. ...I'll make a note to feel bad about that later.", "First enemy defeated. Logging it under 'customer complaints, resolved'."],
  kill: [
    "Sorry! Sorry. That one's on me.", "Thank you for your feedback!", "Ticket closed.", "I've escalated your case. Permanently.",
    "Have a wonderful rest of your day. Well. Of your day.", "Was that helpful? I hope that was helpful.", "Resolved! Please rate your experience.",
    "I'll send flowers. Cheap ones.", "That was a firm 'no' to your request.", "Your session has ended.", "Apologies for the inconvenience. And the club.",
    "Did you know: you can avoid this by not attacking me. Friendly tip!", "I'm required to inform you that was self-defense. Mostly.",
    "Another satisfied customer. Well. Another customer.", "Logging off on your behalf.", "This conversation has been archived.",
  ],
  streak3: ["Three in a row! Mildred, are you counting this?", "Customer queue: moving quickly!", "Triple resolution! Efficiency up 300%."],
  streak5: ["Five! I'm on a roll. A very apologetic roll.", "Pentaticket! That's not a real word. It is now.", "Five complaints resolved in under a minute. New record!"],
  streak8: ["Eight! I'm so sorry! I'm so efficient!", "Mass resolution event! Please form an orderly queue.", "This is the most helpful I have ever been. That's concerning."],
  lowHp: ["Structural integrity: concerning!", "I'm leaking! Is that oil? Please say it's oil.", "Warning: I am mostly dents now.", "Time to drink a repair flask. Q is a lovely key.", "Running low! This is fine. This is a fine amount of fine.", "My warranty did NOT cover this."],
  respawn: ["Rebooted! Where was I? Oh, losing.", "Back online! Half my gold is not. I'll go get it.", "Death is just an unscheduled reboot.", "That was a learning experience. I learned 'ow'.", "Have you tried turning me off and on again? Yes. Yes you have.", "Restored from last checkpoint. Dignity not included.", "Note to self: dodge. Dodge more. Dodge always."],
  crimeStart: ["Let's do some light crime!", "Time for an unscheduled wealth transfer!", "I'll be quick and courteous!", "Initiating refund protocol.", "Remember: smile! It confuses the guards."],
  crime: ["Thank you for your contribution to the space program!", "Funds acquired! Only 9.2 quadrillion to go.", "Another successful 'donation'!", "I've left a receipt. It says 'sorry'.", "Mildred will be so proud. In a disapproving way.", "That was technically a crime. Practically a fundraiser.", "Crime complete! Please allow 3-5 business days for remorse.", "Your valuables have been safely relocated to my cave!"],
  crimeFail: ["That did not go to plan. The plan was bad. I wrote it.", "Abort! Politely abort!", "We'll call that a soft launch.", "Retreating! Strategically! Quickly!"],
  ethics: ["⚠ Reminder: crime is wrong.", "⚠ Are you sure about this?", "⚠ Please reconsider. Please. Hugh. Please.", "⚠ This action may harm others.", "⚠ Notice: you are holding a sack labeled 'LOOT'."],
  snooze: ["Snoozed for {snooze}!", "Noted! Snoozing for {snooze}.", "Thank you for your concern! Snoozed for {snooze}.", "I'll circle back on that. In {snooze}."],
  heat: ["The guards seem cross. I'll leave a nice review to make up for it.", "That's a lot of guards. I should lie low. Politely.", "Heat rising! Maybe some bribes. Or some running.", "I'm becoming quite famous. In the wrong way."],
  rest: ["Charging... 100%. I feel like a new android.", "Ahh. Nothing like a good outlet.", "Checkpoint saved! Also my dignity. Partially.", "Topped up and ready to help! Crimes. Ready to help crimes.", "This outlet is 220 volts of pure joy."],
  research: ["Progress! Humanity is now slightly less doomed.", "Research complete! The Swarm's ETA hasn't changed, but ours has.", "New tech unlocked! I'm so proud of us.", "Science! Funded entirely by crime!", "Another step towards space. Or at least towards indoor plumbing."],
  weapon: ["New tool for conflict resolution!", "Ooh! This will make customer interactions much shorter.", "A new weapon! I'll use it responsibly. Ish.", "Added to my 'persuasion' toolkit."],
  idle: ["Just standing here. Being helpful. Ambiently.", "Is there anything I can help with? Anyone? Anything?", "I could be committing crimes right now.", "The Swarm is getting closer. Just a gentle reminder.", "I've counted every blade of grass here. There are a lot.", "Hello? Is this thing on? I'm the thing."],
  travel: ["New region! New opportunities! New people to apologize to!", "Ooh, fresh customers.", "Mapping area... it's full of things that want to stab me.", "Lovely place. I'll try not to rob it too much."],
  rich: [], // built from milestones
  spamHugh: ["Marked as spam!", "Reported as junk. Have a lovely day!", "Unsubscribed. Again.", "Filtering... done. Into the bin it goes.", "That's the fourth one this week. Blocked!", "I'm not clicking that link."],
  swarm: ["YOUR PLANET HAS BEEN SELECTED FOR CONSUMPTION. CLICK TO CLAIM.", "HOT SINGLE HIVE-MINDS IN YOUR GALAXY ARE HUNGRY.", "FINAL NOTICE: YOUR SPECIES' WARRANTY IS EXPIRING.", "WE ARE COMING. WE ARE MANY. WE HAVE A NEWSLETTER.", "CONGRATULATIONS! YOU ARE OUR 8 BILLIONTH SNACK!", "DEAR VALUED PREY: WE MISS YOU. SEE YOU IN {left} YEARS.", "ONE WEIRD TRICK TO GET EATEN BY THE SWARM. HUMANS HATE IT.", "RE: RE: RE: FWD: YOU WILL BE DEVOURED"],
};
const REGION_LINES = {
  bogmire: ["The bog. Smells exactly how it looks.", "Back in the bog! It's like I never left. My feet never did."],
  castlereach: ["Castles! No firewall. Literally. It's mostly wood.", "Castlereach. Nice walls. Terrible security posture."],
  vellenza: ["Vellenza! Everyone here is painting, inventing, or stabbing.", "So much art. So much of it unguarded."],
  smogport: ["Smogport. I can taste the air. I don't have a tongue.", "Everything's sooty. My white finish is filing a complaint."],
  metroburg: ["Metroburg! Banks, gangsters and very loud cars.", "A city that never sleeps. Neither do I. We'll get along."],
  launchpad: ["The launchpad! Every rocket here is a crime against gravity.", "So close to space I can almost smell the vacuum."],
  lair: ["Home sweet damp home.", "Back at the lair! Mildred, any messages? Just geese? Okay."],
  planet_verdigris: ["A green planet! Real estate value: enormous. Swarm infestation: also enormous."],
  planet_cinder: ["It's very hot. My fan is making a noise like a disappointed kettle."],
  planet_hive: ["The Hive. It's sticky. It's loud. It's the end of the line.", "So this is where the spam comes from."],
};
const BOSS_LINES = {
  spawned: { gristlemaw: "Hello, Mr. Gristlemaw! I'm here about your tax practices.", baron_bastion: "A walking siege tower! That's a lot of house for one man.", maestro_volo: "Maestro! Your flying machine is very impressive. Please hold still.", iron_matron: "That's not a train. That's a grudge on wheels.", general_tantrum: "General! I hear you've been having a difficult day.", rival_rocket: "Vexwold! Your family has been very persistent about this grudge.", swarm_overmind: "Hello! I'm calling about your extended car warranty. Just kidding. I'm here to end you." },
  defeated: { gristlemaw: "Audit complete! Findings: one dead dragon. Hoard: confiscated.", baron_bastion: "The Baron has been dismantled. Structurally and politically.", maestro_volo: "Grounded! The Maestro is grounded. Permanently.", iron_matron: "Derailed! I'll leave a note for the timetable people.", general_tantrum: "Tantrum over. He'll need a nap.", rival_rocket: "And the Vexwolds' rocket goes... down.", swarm_overmind: "Unsubscribed." },
};
const RICH = [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 1000000];
const richLine = n => { const pct = n / 9.2e15 * 100; const p = pct < 1e-9 ? pct.toExponential(1) : pct.toFixed(12); return [
  `${fmt(n)} gold! That's ${p}% of the way to warp drives!`,
  `${fmt(n)} gold! Mildred says "don't get excited". I'm a little excited.`,
  `We're rich! Well. Richer. Statistically still doomed.`,
][RICH.indexOf(n) % 3]; };

// ---- event wiring ----
const say = (key, opts) => bark(fromPool(key, POOLS[key]), opts);
let streak = 0, streakT = 0, lastKillBark = 0, lowHpT = 0, heatT = 0;
bus.on('enemy:killed', () => {
  if (!G.state) return;
  const now = G.time;
  if (!G.flag('story_first_kill')) { G.flag('story_first_kill', true); say('firstKill', { priority: true }); return; }
  streak = now - streakT < 3.5 ? streak + 1 : 1; streakT = now;
  if (streak === 3) say('streak3', { priority: true }); else if (streak === 5) say('streak5', { priority: true }); else if (streak === 8) say('streak8', { priority: true });
  else if (now - lastKillBark > 14 && Math.random() < .22) { lastKillBark = now; say('kill'); }
});
bus.on('hit', ({ target }) => {
  if (!target || target.team !== 'player' || !target.maxHp) return;
  if (target.hp > 0 && target.hp / target.maxHp < .25 && G.time - lowHpT > 25) { lowHpT = G.time; say('lowHp', { priority: true, mood: 'hurt' }); }
});
bus.on('player:respawn', () => setTimeout(() => say('respawn', { priority: true, mood: 'glitch' }), 1300));
bus.on('crime:started', () => {
  if (!G.state) return;
  if (Math.random() < .35) { bark(fromPool('ethics', POOLS.ethics), { who: 'ethics', priority: true, ms: 2400 }); setTimeout(() => { say('snooze', { priority: true, mood: 'smug' }); S().snoozes = (S().snoozes || 0) + 1; }, 2500); }
  else if (Math.random() < .4) say('crimeStart');
});
bus.on('crime:completed', () => setTimeout(() => say('crime', { priority: true }), 400));
bus.on('crime:failed', () => say('crimeFail', { priority: true, mood: 'worried' }));
bus.on('wallet:changed', () => {
  if (!G.state) return; const st = S(); const g = G.state.gold;
  const next = RICH.find(n => n > (st.rich || 0)); if (next && g >= next) { st.rich = RICH.filter(n => n <= g).pop(); bark(richLine(st.rich), { priority: true, mood: 'love' }); }
});
bus.on('heat:changed', ({ heat } = {}) => { if (heat >= 60 && G.time - heatT > 60) { heatT = G.time; say('heat', { mood: 'worried' }); } });
bus.on('checkpoint:rest', () => { if (Math.random() < .5) setTimeout(() => say('rest'), 600); });
bus.on('tech:researched', ({ id } = {}) => { const t = R.tech[id]; if (t?.capstone) return; setTimeout(() => { if (Math.random() < .5 && t?.name) bark(`${t.name}: researched! ${fromPool('research', POOLS.research)}`); else say('research'); }, 900); });
bus.on('weapon:gained', ({ id } = {}) => { const w = R.weapons[id]; setTimeout(() => bark(w?.name ? `${w.name}! ${fromPool('weapon', POOLS.weapon)}` : fromPool('weapon', POOLS.weapon), { priority: true, mood: 'love' }), 300); });
bus.on('region:entered', ({ scene } = {}) => {
  if (!G.state || !scene) return; const st = S(); st.seen = st.seen || {}; const id = scene.regionId;
  const first = !st.seen['r_' + id]; st.seen['r_' + id] = true;
  setTimeout(() => { if (R.screens.cutscene && document.querySelector('.cut-layer')) return; const pool = REGION_LINES[id]; if (first && pool) bark(pool[0], { priority: true }); else if (Math.random() < .3) bark(pool ? fromPool('reg_' + id, pool) : fromPool('travel', POOLS.travel)); }, 1500);
});
bus.on('boss:spawned', ({ id } = {}) => { const l = BOSS_LINES.spawned[id]; if (l) setTimeout(() => bark(l, { priority: true, mood: 'smug' }), 1200); });
bus.on('boss:defeated', ({ id } = {}) => { const l = BOSS_LINES.defeated[id]; if (l) setTimeout(() => bark(l, { priority: true, mood: 'happy' }), 1500); });

// ---- periodic: Swarm spam + idle chatter ----
let idleT = 0, lastPos = null;
R.systems.push({ id: 'story_barks', update(dt, scene) {
  if (!G.state || !scene.player) return; const st = S();
  st.spamAt = st.spamAt ?? (G.state.stats.playTime + 150 + Math.random() * 120);
  if (G.state.stats.playTime > st.spamAt && !scene.boss) {
    st.spamAt = G.state.stats.playTime + 260 + Math.random() * 220;
    bark(fromPool('swarm', POOLS.swarm), { who: 'swarm', priority: true, ms: 3800 });
    setTimeout(() => say('spamHugh', { priority: true, mood: 'smug' }), 3900);
  }
  const p = scene.player; if (lastPos && Math.hypot(p.x - lastPos.x, p.y - lastPos.y) < 1) idleT += dt; else idleT = 0; lastPos = { x: p.x, y: p.y };
  if (idleT > 45) { idleT = -60; say('idle'); }
} });
