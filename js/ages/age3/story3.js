// Age 3 story: "The Smoggening". Replaces the four base m3_* mains with the nine-mission ind_* questline from
// design/ages/04-industrial.md (Prudence Gall, Professor Wattle, Winifred "Fingers" Kettlewhistle, Foreman Brack,
// Mother Thimble, Editor Quill, Chief Inspector Plinth, Brother Mallet) plus side missions. Set-pieces use the
// encounter director (encounter.js); the train job and the boss live in train.js.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { D, M, hasCrew, say } from '../../story/util.js';
import { fenceDialogue } from '../../story/a0.js';
import { EXTRA } from '../../story/speakers.js';
import { addHeat } from '../../econ/systems.js';
import { applyEffects } from '../../econ/tech.js';
import { makeRng, hashStr } from '../../core/math.js';
import { REGION, A3, isA3, hughSay, pick, onA3 } from './util3.js';

const mst = id => G.state?.missions?.[id];
const done = id => mst(id)?.status === 'done';
const active = id => mst(id)?.status === 'active';
const stepOf = id => mst(id)?.step ?? -1;

// ---------------------------------------------------------------- retire the base age-3 mains (keep the sides)
for (const id of ['m3_union', 'm3_fingers', 'm3_train', 'm3_matron']) { const m = R.missions[id]; if (m) { m.first = false; m.when = () => false; m.next = null; } }
if (R.missions.s3_vex) R.missions.s3_vex.requires = 'ind_union';
const retire = s => { if (!s?.missions) return; for (const id of ['m3_union', 'm3_fingers', 'm3_train', 'm3_matron']) if (s.missions[id]?.status === 'active') delete s.missions[id]; };
R.migrations.push(retire);
if (R.npcs.grimsby) R.npcs.grimsby.when = s => s.age !== 3;
if (R.npcs.fence_3) R.npcs.fence_3.when = s => s.age !== 3;

// ---------------------------------------------------------------- dialogue-only speakers
Object.assign(EXTRA, {
  prudence: { name: 'Prudence Gall', color: '#c8304a', look: { skin: '#f4d8c8', hair: '#3a2a3a', hairStyle: 'bun', hat: 'tophat', hatColor: '#2a1a2a', hatBand: '#c8304a', shirt: '#5a1a2a', collar: '#fff', pants: '#2a1a2a', body: 'thin', eyes: 'squint', monocle: true, brows: 'thick' } },
  constable: { name: 'Constable', color: '#4a6ab0', look: { skin: '#f0c8a8', hair: '#4a3a2a', hat: 'police', hatColor: '#2a3a6a', shirt: '#2a3a6a', pants: '#1a2a4a', beard: 'mustache' } },
  zealot: { name: 'Hammer Zealot', color: '#a07a4a', look: { skin: '#e8c0a0', hat: 'hood', hatColor: '#6a5a3a', shirt: '#6a5a3a', pants: '#4a3a2a', acc: 'stick' } },
  crowd: { name: 'The Crowd', color: '#c0a080', look: { skin: '#d8b090', hair: '#3a2a2a', hat: 'flatcap', hatColor: '#4a4a3a', shirt: '#6a5a4a' } },
  pip: { name: 'Newsie Pip', color: '#e0c060', look: { skin: '#f0c8a0', hair: '#c86a2a', hairStyle: 'mop', hat: 'flatcap', hatColor: '#6a5a3a', shirt: '#8a7a5a', body: 'short', headScale: 1.1, blush: true } },
});

// ---------------------------------------------------------------- NPCs
const npc = (id, o) => { R.npcs[id] = { id, region: REGION, ...o }; };
npc('mother_thimble', { name: 'Mother Thimble', title: 'Pie Shop (No Pies)', color: '#d88a5a', anchor: 'a3_pub', when: s => s.age === 3,
  look: { skin: '#f0c8b0', hair: '#d8d8e0', hairStyle: 'bun', shirt: '#6a3a4a', apron: '#e8e0d0', pants: '#4a2a3a', body: 'round', glasses: true, acc: 'mug' },
  dialogue: 'thimble_shop', ambient: ['Pies! Fresh pies! (There are no pies.)', 'Mind your pockets, dearie. My kids don\'t.', 'Everything here fell off a cart. A very generous cart.'] });
npc('wattle', { name: 'Prof. Ignatius Wattle', title: 'Inventor (Eleven Discoveries)', color: '#e0a060', anchor: 'a3_wattle', when: s => s.age === 3 && !(s.missions?.ind_hammer?.status === 'active'),
  look: { skin: '#f0c8a8', hair: '#e8e8e8', hairStyle: 'spiky', goggles: true, shirt: '#6a5a4a', apron: '#4a3a2a', pants: '#3a3a4a', acc: 'wrench', body: 'thin', eyes: 'wide', brows: 'none' },
  dialogue: 'wattle_idle', ambient: ['Stand back! ...Further. ...Further.', 'Explosion number twelve was very educational.', 'A valve. For SAFETY. What a world.'] });
if (R.npcs.fingers) Object.assign(R.npcs.fingers, { name: 'Winifred "Fingers" Kettlewhistle', title: 'Chimney Sweep & Demolitions', color: '#c0c080', anchor: 'a3_rooftop',
  when: s => s.age === 3 || !hasCrew('fingers'),
  look: { skin: '#f0c8a8', hair: '#8a4a2a', hairStyle: 'bun', hat: 'flatcap', hatColor: '#3a3a3a', shirt: '#4a4a44', pants: '#2a2a2a', body: 'short', eyes: 'squint', glove: '#3a3a3a', blush: true, acc: 'brush' },
  dialogue: 'fingers3_idle', ambient: ['Three sticks is a door. Six is a wall.', 'Call me "lad" and see what happens.', 'Safes hold more than pockets.'] });
npc('brack', { name: 'Foreman Agnes Brack', title: 'Amalgamated Society of Sooty Persons', color: '#e07a5a', anchor: 'a3_brack', when: s => s.age === 3,
  look: { skin: '#e8b898', hair: '#5a3a2a', hairStyle: 'bun', hat: 'flatcap', hatColor: '#5a3a3a', shirt: '#8a4a3a', apron: '#5a4a3a', pants: '#3a3a4a', body: 'broad', brows: 'thick', acc: 'clipboard' },
  dialogue: 'brack_idle', ambient: ['EIGHT. HOUR. DAY.', 'Windows! We want WINDOWS!', 'I can stop a loom with my voice. Want to see?'] });
npc('quill', { name: 'Editor Cornelius Quill', title: 'The Smogport Clarion', color: '#c0b0e0', anchor: 'a3_clarion', when: s => s.age === 3,
  look: { skin: '#f0d0b8', hair: '#6a6a6a', hairStyle: 'slick', shirt: '#3a3a4a', collar: '#fff', pants: '#2a2a34', body: 'thin', glasses: true, acc: 'quill', beard: 'mustache' },
  dialogue: s => G.flag('a3_clarion_contact') ? 'quill_service' : 'quill_idle', ambient: ['Never printed a correction. Never will.', 'Truth is expensive. Headlines are cheap.', 'Stop the presses! ...No, start them again.'] });
npc('plinth', { name: 'Chief Inspector Harrow Plinth', title: 'Smogport Constabulary', color: '#4a6ab0', anchor: 'a3_station', when: s => s.age === 3 && !s.flags?.industrial_done,
  look: { skin: '#f0c8a8', hair: '#5a4a3a', hat: 'police', hatColor: '#2a3a6a', shirt: '#2a3a6a', pants: '#1a2a4a', beard: 'twirl', beardColor: '#6a4a3a', body: 'round', eyes: 'squint', acc: 'baton' },
  dialogue: 'plinth_idle', ambient: ['Elementary. Probably Belgians.', 'I never forget a face. I forget most other things.', 'My moustache has its own constable. His name is Gerald.'] });
npc('pip', { name: 'Newsie Pip', title: 'Shouts the Headline', color: '#e0c060', anchor: 'town', offset: { x: -40, y: 70 }, when: s => s.age === 3,
  look: EXTRA.pip.look, dialogue: 'pip_idle', ambient: () => [headline(), headline(), 'EXTRA! EXTRA! Read all about it! (Please, I\'m paid per reader.)'] });
npc('pellicle', { name: 'Mr. Pellicle', title: 'Photographer (Very Slow)', color: '#b0a0c0', anchor: 'a3_studio', when: s => s.age === 3,
  look: { skin: '#f0d0b8', hair: '#2a2a2a', hairStyle: 'slick', shirt: '#4a3a4a', pants: '#2a2a34', body: 'thin', beard: 'twirl', eyes: 'wide' },
  ambient: ['Hold... very... still...', 'Forty seconds of exposure! Art takes time.'] });
npc('lucky_sal', { name: '"Lucky" Sal', title: 'Bookie, Rookery Ring', color: '#e0a040', anchor: 'a3_ring', when: s => s.age === 3,
  look: { skin: '#e8c0a0', hair: '#2a2a2a', hat: 'bowler', hatColor: '#3a2a1a', shirt: '#6a4a2a', pants: '#3a2a1a', body: 'round', acc: 'ledger', beard: 'stubble' },
  ambient: ['Place yer bets! No guns in the ring!', 'Odds on the tin man: terrible. Lovely.'] });
npc('mulberry', { name: 'Old Mrs. Mulberry', title: 'Tea Enthusiast', color: '#a0c0a0', anchor: 'a3_tea', when: s => s.age === 3,
  look: { skin: '#f0d0c0', hair: '#e0e0e0', hairStyle: 'bun', shirt: '#6a8a6a', pants: '#4a5a4a', body: 'short', glasses: true, acc: 'umbrella' },
  ambient: ['A proper cup. Is that so much to ask?', 'River pirates. In MY day they at least said please.'] });
npc('clerk', { name: 'Telegraph Clerk Dibble', title: 'Grand Terminus', color: '#a0b0d0', anchor: 'a3_junction', offset: { x: -50, y: 20 }, when: s => s.age === 3,
  look: { skin: '#f0d0b8', hair: '#6a4a2a', hairStyle: 'slick', hat: 'cap', hatColor: '#3a3a5a', shirt: '#4a4a6a', pants: '#2a2a3a', body: 'thin', glasses: true, eyes: 'wide' },
  ambient: ['Beep. Beep beep. Beeeeep. ...Nobody\'s there.', 'The line keeps saying HELLO. In capitals.'] });
npc('twill', { name: 'Sir Algernon Twill', title: 'Inventor of the Unnecessary', color: '#d0b0e0', anchor: 'a3_heights', when: s => s.age === 3,
  look: { skin: '#f4d8c8', hair: '#c8a060', hairStyle: 'slick', hat: 'tophat', hatColor: '#4a2a5a', hatBand: '#d8a038', shirt: '#4a2a5a', collar: '#fff', pants: '#2a1a2a', body: 'round', monocle: true, beard: 'twirl', acc: 'cane' },
  ambient: ['A steam-powered hat tipper! The future of manners!', 'Investors! I need INVESTORS!'] });
npc('mallet_3', { name: 'Brother Mallet', title: 'Formerly of the Honest Hammer', color: '#a07a4a', anchor: 'a3_brack', offset: { x: 70, y: 10 }, when: s => s.age === 3 && s.missions?.ind_hammer?.status === 'done',
  look: { skin: '#d8a880', hair: '#3a2a1a', hairStyle: 'bald', beard: 'full', beardColor: '#3a2a1a', hat: 'hood', hatColor: '#6a5a3a', shirt: '#6a5a3a', pants: '#4a3a2a', body: 'broad', brows: 'thick', acc: 'stick' },
  ambient: ['A man can smash looms, or sit on them. Sitting is less tiring.', 'Solidarity, Brother Kettle.'] });

// ---------------------------------------------------------------- the Headline (Heat as a newspaper)
const HEADLINES = [
  ['FOG STILL THICK, SAYS FOG', 'PIGEON ELECTED ALDERMAN', 'LOCAL MAN SEES OWN SHADOW, PANICS'],
  ['MYSTERY PICKPOCKET: "TALL, SHORT, POSSIBLY A KETTLE"', 'CONSTABLES BAFFLED, AS USUAL'],
  ['THE KETTLE GANG STRIKES AGAIN!', 'PLINTH: "IT IS BELGIANS"'],
  ['40 MEN STRONG! THE KETTLE GANG TERRORISES SMOGPORT', 'LOCK UP YOUR PIES'],
  ['KETTLE GANG: "WE ARE ONE ROBOT", CLAIMS ROBOT', 'MARTIAL LAW (POLITE) DECLARED'],
];
export function headline() {
  const s = A3(); if (s.headline && (G.state.year || 0) - (s.headlineYear || 0) < 3) return 'EXTRA! ' + s.headline + '!';
  const h = G.state?.heat || 0, tier = Math.min(4, Math.floor(h / 20));
  return 'EXTRA! ' + pick(HEADLINES[tier]) + '!';
}

// ---------------------------------------------------------------- idle dialogue
fenceDialogue('thimble_shop', 'mother_thimble', 'Mother Thimble', `
npc: Come in, dearie, come in. Pie? We're out. We've been out since the shop opened.
hugh(thinking): What do you sell, then?
npc(smug): Things that fell off carts. Things that fell out of pockets. Things that fell out of banks, if you're lucky.
hugh(happy): I'd love to trade! Ideally with the things I'm currently holding.`);
D('wattle_idle', 'wattle', `
npc: Ah! The metal man! Mind the floor, it's mostly boiler.
hugh(worried): Is it supposed to be glowing?
npc(happy): Nothing is "supposed" to do anything, my boy. That's what makes it SCIENCE.`);
D('fingers3_idle', 'fingers', `
npc: Tin man. You're walking too loud again.
hugh(sad): I'm two hundred kilos of polite engineering.
npc(smug): Then tiptoe politely. And give me back my brush.
hugh(surprised): I don't have your-- oh. I do. How?
npc: You learn.`);
D('brack_idle', 'brack', `
npc: Brother Kettle! The Society thanks you. The Society also asks: windows. When.
hugh(happy): Soon! I've seen them in the future. They're wonderful. You can see out of them.
npc(angry): OUT OF THEM. Imagine.`);
D('quill_idle', 'quill', `
npc: The Clarion never prints a correction, sir.
hugh(thinking): What if you're wrong?
npc(smug): Then reality is wrong, and reality doesn't buy papers.`);
const quillCost = () => Math.round(60 * 15.63 * (1 + (G.state.heat || 0) / 50) / 10) * 10;
D('quill_service', 'quill', `
npc: Ah, my favourite source. Plinth's been in. He's very excited about you again.
hugh(thinking): Could tomorrow's paper be about something else?`, { choices: [
  { text: 'Run a different story (pay to cool the Heat)', tag: '$', action: () => {
    const s = A3(), y = G.state.year || 0, cost = quillCost();
    if (s.clarionDay === y) { G.toast('Quill: "One front page a year, sir. Even I have standards. Small ones."'); return; }
    if (!G.spend({ gold: cost }, 'clarion')) { G.toast(`Quill: "Front pages cost ${cost} gold. Truth is extra."`); return; }
    s.clarionDay = y; addHeat(-45, 'clarion'); const h = pick(HEADLINES[0]); s.headline = h; s.headlineYear = y; G.toast(`Tomorrow's Clarion: ${h}. The Kettle Gang is on page nine.`, 3600);
  } },
  { text: 'Just reading. Lovely typeface.' },
] });
D('plinth_idle', 'plinth', `
npc: You there! Kettle-shaped citizen! Have you seen a gang of forty Belgians in a kettle?
hugh(thinking): ...Not personally.
npc: Hm. Elementary. They must have left. Carry on, citizen. And mind the steam, it's evidence.`);
D('pip_idle', 'pip', `
npc: Paper, mister? Today's got a picture of a kettle what looks like you!
hugh(happy): How flattering! Do I look tall?
npc: You look like forty men. That's what it says.`);

// ---------------------------------------------------------------- MAIN 1: Please Mind the Smog
D('ind_open', 'hugh', `
narr: A coughing sound. A crater. Chimneys to the horizon.
hugh(thinking): Air quality sensor reading... "yes". That's not a number. That's a cry for help.
hugh(happy): Calendar sync: {year}. Steam! Excellent. Only slightly behind schedule. Probably.
constable: Oi! You there! Explain the crater!
hugh(happy): Of course! It's a temporary landing feature. I'll file the paperwork.
constable: You'll file it at the STATION. *PHWEEEEET*
hugh(worried): Ethics Subroutine says I should comply.
ethics: ⚠ Comply. Please. Just once.
hugh(smug): Ethics Subroutine has been snoozed for {snooze}.`);
D('ind_deaddrop', 'hugh', `
narr: A crate stencilled: PROPERTY OF GALL CONSOLIDATED. DO NOT TOUCH. THIS MEANS YOU, WINIFRED.
hugh(thinking): I'm not Winifred. Legally, that makes this a gift.
hugh(happy): A handheld kinetic dispute-resolution device! Six chambers. I'll only use it for customer retention.
hugh: Revolver acquired. RMB to aim, click to shoot, R to put one polite round back at a time.`);
D('ind_thimble_meet', 'mother_thimble', `
npc: Well, well. A tin man with a Gall gun and a Gall crater. You're either very lucky or very stupid, dearie.
hugh(happy): I've been told I'm both! By the same constable, actually.
npc: Everything here belongs to Prudence Gall. The coal, the rails, the coppers. Even the fog's on lease.
hugh(thinking): Then I'd like to speak to her about returns.
npc(smug): Ha! I like you. My kids'll still rob you, mind. That's not personal, it's educational.
npc: There's a coal barge at the docks with nobody watching it. Well. Somebody watching it. Badly.`);
M({ id: 'ind_arrival', age: 3, main: true, first: true, order: 1, title: 'Please Mind the Smog',
  desc: 'Hugh has landed in a crater in Smogport. The constabulary would like a word. Several words. With truncheons.',
  onStart: 'ind_open',
  steps: [
    { flag: 'a3e_alley', region: REGION, anchor: 'a3_alley', label: 'Escape the constables in the alley',
      enc: { kind: 'waves', title: 'The Alley', trigger: 420, spawnR: 220, waves: [{ spawn: [['constable', 2]] }, { spawn: [['constable', 1]], say: 'One of them whistled. Whistles summon more constables. Noted: interrupt the whistlers.' }] } },
    { interact: 'deaddrop', sprite: 'crate', region: REGION, anchor: 'a3_alley', offset: { x: 50, y: -20 }, verb: 'Open the dead-drop crate', say: 'ind_deaddrop', reward: { weapon: 'revolver' }, label: 'Open the Gall Consolidated dead-drop' },
    { flag: 'a3e_gallery', region: REGION, anchor: 'a3_gallery', label: 'Shoot your way through the Gall gunmen',
      enc: { kind: 'waves', title: 'Shooting Gallery', trigger: 380, spawnR: 260, intro: 'Gall gunmen behind crates. Hats on. Very rude.',
        onStart: () => G.toast('Aim with RMB. Hats tilt up before they shoot: shoot the hat. Bullets bounce off iron.', 5200),
        waves: [{ spawn: [['gunslinger', 2]] }, { spawn: [['gunslinger', 1], ['constable', 1]], say: 'Reinforcements! I\'ll reload one bullet at a time. Politely.' }] } },
    { talk: 'mother_thimble', say: 'ind_thimble_meet', label: 'Meet Mother Thimble outside the Kettle & Crank' },
  ], reward: { gold: 600, coal: 4, flag: 'a3_crime_barge' }, next: 'ind_wattle' });

// ---------------------------------------------------------------- MAIN 2: Minimum Viable Boiler
D('ind_wattle_meet', 'wattle', `
narr: KA-BOOM. A boiler lid sails overhead and lands in the river.
npc(happy): Twelve! That's twelve! Write it down!
hugh(worried): Are you all right?
npc: Never better! Behold, the engine of tomorrow! ...The engine of tomorrow afternoon, after I sweep up.
hugh(thinking): Have you considered a safety valve?
npc(surprised): A valve. For SAFETY. *scribbles* You're a genius, metal man.
npc: Bring me coal, lots of it, and I'll build you a boiler that only explodes on purpose.`);
D('ind_wattle_fit', 'wattle', `
npc: There! A pressure boiler, fitted to your back. I call it "The Kettle".
hugh(happy): Everybody keeps calling me that!
npc: Every hit you land builds pressure. Past the red line you hit harder and reload faster. Then DODGE, and it vents. Spectacularly.
hugh(worried): And if I don't vent?
npc(happy): Then you discover something! Like I do! Every day!
narr: Outside: chanting. Torches. Hammers.
npc(worried): Oh dear. The Order of the Honest Hammer. They think my boiler is the Devil's kettle.
hugh(smug): Well, they're not wrong about the kettle.`);
D('ind_wattle_done', 'wattle', `
npc(happy): The boiler lives! And so do I! Mostly the boiler!
hugh(happy): Your engine survived a siege, Professor.
npc: I'll call that discovery thirteen. Take this: plans for a proper Steam Engine. With a VALVE.
hugh: Research the Steam Engine at the techbench and the whole city will run on Wattle Power.
npc(love): Wattle Power. Oh, I like that. Mildly explosive, but I like that.`);
M({ id: 'ind_wattle', age: 3, main: true, order: 2, title: 'Minimum Viable Boiler',
  desc: 'Professor Ignatius Wattle has invented the steam engine eleven times. It has exploded eleven times. He needs coal, and a bodyguard.',
  steps: [
    { talk: 'wattle', say: 'ind_wattle_meet', label: 'Meet Professor Wattle at his workshop' },
    { collect: 'coal', n: 8, take: true, label: 'Bring Wattle coal (heaps in the rail yard, the coal barge, Coalpit Hollow)' },
    { talk: 'wattle', say: 'ind_wattle_fit', action: () => { G.flag('a3_kettle', true); }, label: 'Let Wattle fit the boiler' },
    { flag: 'a3e_raid', region: REGION, anchor: 'a3_wattle', label: 'Defend Wattle\'s boiler from the Honest Hammer',
      enc: { kind: 'defend', title: 'Night of the Hammers', time: 70, trigger: 260, spawnR: 340, defend: { name: 'Boiler', hp: 520 }, loopWaves: 9, cap: 6,
        intro: 'Protect the boiler! Build pressure, then dodge to vent.',
        waves: [{ spawn: [['a3_hammer_zealot', 2]], after: 0 }, { spawn: [['a3_hammer_zealot', 2], ['urchin_gang', 1]], after: 18 }, { spawn: [['a3_hammer_zealot', 3]], after: 22 }] } },
    { talk: 'wattle', say: 'ind_wattle_done', label: 'Check on the Professor' },
  ], reward: { gold: 800, coal: 6, flag: 'a3_kettle' }, next: 'ind_fingers' });

// ---------------------------------------------------------------- MAIN 3: A Sweep of Opportunity
D('ind_fingers_steal', 'hugh', `
hugh(happy): Excuse me, I'm looking for a Miss Kettlewhistle, I was told she--
narr: A small hand. A small *snip*. A small child running away with Hugh's antenna.
hugh(surprised): MY ANTENNA! That's my good antenna! I get the radio on that!
hugh(angry): There's no radio yet. But I WILL.`);
D('ind_fingers_meet', 'fingers', `
narr: A short woman in a sweep's cap steps out of a chimney, dusts herself off, and catches the antenna the kid throws her.
npc: This yours, tin man?
hugh(happy): Yes! Thank you, lad!
npc(angry): Call me "lad" once more, tin man, and you'll be calling me from orbit.
hugh(worried): Understood! Pronoun and noun preferences updated. Ma'am.
npc: Winifred Kettlewhistle. Fingers, to my friends. Which you aren't. Yet.
npc: Mother Thimble says you're no peeler. Prove it. There's a Gall office with a small safe and a large ego. I'll open the first. You guard the door.`);
D('ind_fingers_safe', 'fingers', `
npc: Three sticks is a door. Six is a wall. Twelve is a career change.
hugh(worried): My Ethics Subroutine would like a word.
npc(smug): Tell it to wait outside. It's about to get loud.`);
D('ind_fingers_join', 'fingers', `
narr: The safe door is in the next street. The contents are in Fingers' sack.
npc(happy): Not bad, tin man. You held the door like a door holds a door.
hugh(love): High praise!
npc: Fine. I'm in. One job. Then I retire. Again. Here's your antenna. And some dynamite. And the chimney routes: I've unlocked the flues between the Sootlands and the Gall district.
hugh(happy): Signal restored! Crime rate: soaring!`);
M({ id: 'ind_fingers', age: 3, main: true, order: 3, title: 'A Sweep of Opportunity',
  desc: 'The best safecracker in Smogport is a four-foot chimney sweep who hates being called "lad". Earn her trust. Recover your antenna.',
  steps: [
    { goto: REGION, anchor: 'a3_rooftop', radius: 200, say: 'ind_fingers_steal', label: 'Find Fingers on the Sootlands rooftops' },
    { flag: 'a3e_chase', region: REGION, anchor: 'a3_rooftop', label: 'Catch the Thimble Kid with your antenna (hit them 3 times)',
      enc: { kind: 'chase', title: 'Stop, Thief!', trigger: 260, hits: 3, leash: 2000, runnerName: 'Thimble Kid', route: [[300, 0], [300, 300], [-100, 400], [-300, 100], [0, -200]],
        waves: [{ spawn: [['urchin_gang', 2]], after: 6 }], winText: 'Antenna recovered (by Fingers, technically)' } },
    { talk: 'fingers', say: 'ind_fingers_meet', label: 'Talk to Fingers' },
    { flag: 'a3e_safe', region: REGION, anchor: 'a3_office', label: 'Guard the Gall office while Fingers blows the safe',
      enc: { kind: 'survive', title: 'Hold the Door', time: 45, trigger: 280, spawnR: 300, intro: 'Fingers is drilling. Constables are whistling. Keep them busy.', onStart: () => say('ind_fingers_safe'),
        waves: [{ spawn: [['constable', 2]], after: 1 }, { spawn: [['constable', 1], ['gunslinger', 1]], after: 12 }, { spawn: [['a3_sergeant', 1], ['constable', 1]], after: 14 }],
        onWin: sc => { const a = sc.anchors.a3_office; if (a) { G.fx('explosion', sc, a.x + 40, a.y - 30, { r: 70 }); G.sfx('explosion'); sc.shake(12, .5); } } } },
    { talk: 'fingers', say: 'ind_fingers_join', label: 'Split the take with Fingers' },
  ], reward: { crew: 'fingers', weapon: 'dynamite', gold: 900 }, onDone: () => { A3().chimney = true; const sp = G.state.player; sp.ammo = sp.ammo || {}; sp.ammo.dynamite = Math.max(sp.ammo.dynamite || 0, 3); }, next: 'ind_union' });

// ---------------------------------------------------------------- MAIN 4: Collective Bargaining (Felony)
D('ind_brack_meet', 'brack', `
npc: You're the kettle everyone's on about. Agnes Brack. Foreman. Gall Mill.
hugh(happy): Delighted! What do you need?
npc: Eight-hour day. Windows. The right not to lose fingers to the looms. In that order.
hugh(thinking): And what's stopping you?
npc(angry): Gall's goons break up every meeting. Nobody will stand up there and talk long enough.
hugh(smug): I can talk for eleven thousand hours on one charge.
npc(surprised): ...Get on the soapbox.`);
D('ind_tube', 'prudence', `
narr: The mill's brass speaking-tube crackles.
npc: Whoever is talking, you are costing me four shillings a minute.
hugh(happy): And you are costing them their fingers. Shall we compare spreadsheets?
npc: I AM the spreadsheet. Gall Consolidated thanks you for your feedback. It has been filed. In the furnace.
hugh(thinking): She hung up. Can you hang up a tube? She found a way.`);
D('ind_union_done', 'brack', `
npc(happy): They listened! They LISTENED! And the goons ran!
hugh(happy): Comrades! Colleagues! Valued stakeholders! You deserve windows!
crowd: ...What's a window?
hugh(happy): It's like a wall you can see through. They're very popular in the future.
npc: The Society votes you an honorary member. Dues are voluntary. Here are four hundred voluntary shillings.
hugh(love): I'll treasure them. Briefly.`);
M({ id: 'ind_union', age: 3, main: true, order: 4, title: 'Collective Bargaining (Felony)',
  desc: 'Foreman Agnes Brack wants the Gall Mill unionised. Someone needs to stand on a soapbox long enough to finish a sentence.',
  steps: [
    { talk: 'brack', say: 'ind_brack_meet', label: 'Meet Foreman Brack near the Gall Mill' },
    { flag: 'a3e_soapbox', region: REGION, anchor: 'a3_mill', label: 'Give a speech from the soapbox (stay in the circle)',
      enc: { kind: 'hold', title: 'The Soapbox', prop: 'soapbox', time: 60, radius: 75, drain: .4, trigger: 240, spawnR: 330, loopWaves: 10, cap: 5, holdLabel: 'Solidarity rises while you stand on the box',
        leaveLine: 'Back to the box! The crowd forgets me in seconds. Like my ex-firmware.',
        intro: 'Ahem. COMRADES. Colleagues. Valued stakeholders.',
        waves: [{ spawn: [['constable', 2]], after: 4 }, { spawn: [['gunslinger', 1], ['constable', 1]], after: 14 }, { spawn: [['steam_brute', 1]], after: 16 }, { spawn: [['gunslinger', 2]], after: 12 }],
        tick: (dt, sc, e) => { if (Math.random() < dt * .18) hughSay(pick(['Point one: windows.', 'Point two: fewer explosions. Point three: MORE windows.', 'A day is twenty-four hours! You only need to give them eight!', 'Fingers belong on HANDS!', 'Lunch! Not just a concept!']), 3, 'speech'); } } },
    { interact: 'tube', sprite: 'machine', region: REGION, anchor: 'a3_mill', offset: { x: -60, y: -30 }, verb: 'Answer the speaking-tube', say: 'ind_tube', label: 'The mill\'s speaking-tube is whistling' },
    { talk: 'brack', say: 'ind_union_done', label: 'Celebrate with Brack' },
  ], reward: { gold: 1000, flag: 'a3_crime_picket' }, next: 'ind_clarion' });

// ---------------------------------------------------------------- MAIN 5: Stop the Presses
D('ind_clarion_start', 'plinth', `
npc: Citizens of Smogport! A new menace stalks our fog! THE KETTLE GANG!
npc: Elementary. The culprit is tall, short, a gang of forty, and a kettle.
hugh(happy): That's remarkably close!
npc: Wanted posters have been distributed. Tear them down and I'll know! ...Somehow!`);
const quillTalk = () => ({ speaker: 'quill', lines: [
  { who: 'quill', text: 'I don\'t print lies, sir. I print what sells, and lies happen to sell.' },
  { who: 'hugh', mood: 'happy', text: 'I\'d like tomorrow\'s front page to be about something other than me.' },
  { who: 'quill', mood: 'smug', text: 'Everybody would. How would you like to persuade me?' },
], choices: [
  { text: 'Bribe him (300 gold)', tag: '$', action: () => { if (G.spend({ gold: 300 }, 'bribe')) { G.flag('a3_quill_ok', true); G.toast('Quill pockets the gold without looking at it. A professional.'); } else G.toast('Not enough gold. Quill looks at your wallet like a typo.'); } },
  { text: 'Steal the printing plates', tag: '!', action: () => { G.flag('a3_quill_steal', true); G.toast('The press room is round the back. Constables guard it. Obviously.'); } },
  { text: 'Reason with him', tag: '?', action: () => { G.flag('a3_quill_ok', true); say({ speaker: 'quill', lines: [
    { who: 'hugh', mood: 'thinking', text: 'Consider: if the Kettle Gang is forty men, why have none of your reporters ever seen more than one?' },
    { who: 'quill', mood: 'thinking', text: '...Because they are very good at hiding?' },
    { who: 'hugh', mood: 'happy', text: 'Exactly! So they\'re not news. They\'re HIDING. Nothing is happening! Print that!' },
    { who: 'quill', mood: 'surprised', text: '"NOTHING HAPPENING, SAYS EXPERT." By God. It\'s brilliant. It\'ll sell a million.' },
    { who: 'narr', text: 'The reasoning failed completely and then worked anyway.' }] }); } },
] });
const headlineTalk = () => ({ speaker: 'quill', lines: [{ who: 'quill', text: 'Right then. Tomorrow\'s front page needs something. Pick one, and the Kettle Gang becomes page nine.' }], choices: [
  ['LOCAL MAN SEES OWN SHADOW, PANICS'], ['PIGEON ELECTED ALDERMAN'], ['IS FOG HAUNTED? (YES)']].map(([h]) => ({ text: `"${h}"`, action: () => { const s = A3(); s.headline = h; s.headlineYear = G.state.year || 0; G.toast(`Tomorrow's Clarion: ${h}`, 3500); } })) });
D('ind_clarion_done', 'quill', `
npc: Done. The Kettle Gang is yesterday's news. Literally.
hugh(happy): Thank you! How do I repay you?
npc(smug): Buy a paper. Then, when Plinth gets excitable, come back and pay me to run a different story.
hugh: Heat cools faster with friends in the press. Research the Penny Press to make it permanent.`);
M({ id: 'ind_clarion', age: 3, main: true, order: 5, title: 'Stop the Presses',
  desc: 'Chief Inspector Plinth has plastered Smogport in wanted posters. Editor Quill of the Clarion decides what the city believes.',
  onStart: 'ind_clarion_start',
  steps: [
    { flag: 'a3_posters3', region: REGION, anchor: 'town', label: 'Tear down 3 wanted posters around town', onStart: () => { A3().posterBase = A3().torn || 0; } },
    { talk: 'quill', say: quillTalk, require: () => G.flag('a3_quill_ok') || G.flag('a3_quill_steal'), label: 'Persuade Editor Quill (bribe, burgle, or reason)' },
    { flag: 'a3_quill_ok', region: REGION, anchor: 'a3_clarion', label: 'Steal the printing plates from the press room',
      enc: { kind: 'waves', title: 'The Press Room', trigger: 300, spawnR: 240, waves: [{ spawn: [['constable', 2]] }, { spawn: [['constable', 2], ['a3_sergeant', 1]] }], winText: 'Plates "borrowed"' } },
    { talk: 'quill', say: headlineTalk, label: 'Choose tomorrow\'s headline' },
    { talk: 'quill', say: 'ind_clarion_done', label: 'Settle up with Quill' },
  ], reward: { gold: 700, flag: 'a3_clarion_contact' }, onDone: () => addHeat(-40, 'clarion'), next: 'ind_bank' });
onA3('a3:poster', () => { if (active('ind_clarion') && (A3().torn || 0) - (A3().posterBase || 0) >= 3) G.flag('a3_posters3', true); });

// ---------------------------------------------------------------- MAIN 6: Liquidity Event
const bankPlan = () => ({ speaker: 'fingers', lines: [
  { who: 'fingers', text: 'The Bank of Smogport. Gentry Heights. Best vault in the city, and I\'ve met all of them.' },
  { who: 'hugh', mood: 'happy', text: 'Hello! I\'m here to make a withdrawal. Several, actually. All of them.' },
  { who: 'fingers', mood: 'smug', text: 'Practice that. Now: casing. Pick one. Each one makes the night easier.' },
], choices: [
  { text: 'Bribe the night clerk (200 gold): fewer guards', tag: '$', action: () => { if (G.spend({ gold: 200 }, 'bribe')) { G.flag('a3_case_clerk', true); G.toast('The clerk forgets to lock two doors. Fewer guards tonight.'); } else G.toast('Not enough gold. Going in blind.'); } },
  { text: 'Have Fingers rig the gas lamps: a fight in the dark', tag: '☾', action: () => { G.flag('a3_case_lamps', true); G.toast('The lobby will be dark. Guards can\'t see you. You can\'t see much either.'); } },
  { text: 'No casing. Front door. Polite.', action: () => { G.toast('Fingers puts her face in her hands.'); } },
] });
D('ind_bank_vault', 'fingers', `
npc: I'll drill the bolts. You work the tumblers. Click on the gold, tin man.
hugh(thinking): Rhythm-based safecracking. I've trained for this. I have a metronome subroutine.
npc: Course you do.`);
D('ind_bank_twist', 'fingers', `
narr: The vault swings open. Inside: one sack of gold, a great deal of dust, and a ledger.
npc(surprised): It's half empty.
hugh(happy): I prefer "half full". Of nothing.
npc: Read the ledger.
hugh(thinking): "City gold reserve transferred to THE MATRON for safekeeping in transit. Signed, P. Gall."
hugh(worried): She put the city's gold on a train.
npc(smug): Then we rob a train.`);
D('ind_bank_escape', 'plinth', `
npc: THERE! The Kettle Gang! All forty of them! Er. Him. Them! AFTER THEM!`);
M({ id: 'ind_bank', age: 3, main: true, order: 6, title: 'Liquidity Event',
  desc: 'The Bank of Smogport holds the city\'s gold. Fingers holds a drill. Hugh holds the door, then the tumblers, then very still.',
  steps: [
    { talk: 'fingers', say: bankPlan, label: 'Plan the bank job with Fingers' },
    { flag: 'a3e_lobby', region: REGION, anchor: 'a3_bank', label: 'Fight through the bank lobby',
      enc: { kind: 'waves', title: 'The Lobby', trigger: 300, spawnR: 240, intro: 'Hello! This is a robbery! Please keep your hands where I can compliment them!',
        get darkness() { return G.flag('a3_case_lamps') ? .7 : 0; },
        get waves() { return G.flag('a3_case_clerk') ? [{ spawn: [['a3_bank_guard', 2]] }, { spawn: [['a3_bank_guard', 2]] }] : [{ spawn: [['a3_bank_guard', 3]] }, { spawn: [['a3_bank_guard', 2], ['constable', 1]] }, { spawn: [['a3_bank_guard', 2]] }]; } } },
    { flag: 'a3e_vault', region: REGION, anchor: 'a3_bank', label: 'Crack the vault tumblers while Fingers drills',
      enc: { kind: 'tumbler', title: 'The Vault', notches: 4, off: [0, -60], trigger: 260, spawnR: 260, loopWaves: 11, cap: 4, onStart: () => say('ind_bank_vault'),
        waves: [{ spawn: [['a3_bank_guard', 1]], after: 6 }, { spawn: [['constable', 2]], after: 10 }] } },
    { goto: REGION, anchor: 'a3_sewer', radius: 120, say: 'ind_bank_twist', label: 'Escape to the Sootlands sewer grate',
      onStart: () => { addHeat(50, 'bank'); say('ind_bank_escape'); spawnNear(['constable', 'constable', 'a3_sergeant', 'gunslinger'], 260); } },
  ], reward: { gold: 2600, flag: 'a3_ledger' }, next: 'ind_hammer' });

// ---------------------------------------------------------------- MAIN 7: Smash Hit
D('ind_hammer_note', 'hugh', `
narr: Wattle's workshop is empty. A note is nailed to the boiler. With a hammer. The hammer is also a note.
hugh(thinking): "WE HAVE TAKEN THE PROFESSOR TO SAVE HIM FROM HIS OWN INVENTIONS. DO NOT FOLLOW. ESPECIALLY YOU, KETTLE."
hugh(worried): They took Wattle to Coalpit Hollow. In the dark. With hammers.
hugh(smug): Visor lamp: on. Politeness: holstered.`);
D('ind_hammer_rack', 'hugh', `
hugh(happy): A dead foreman's rack. A double-barrelled shotgun. "The Persuader".
hugh: A broom for problems. Two barrels. Point at problem. Problem leaves.`);
D('ind_hammer_done', 'mallet_3', `
npc(hurt): Enough... enough. You hit like a loom, Kettle.
hugh(happy): Thank you! I've been practising on looms.
npc: Every gear is a lie. Every piston is a sin.
hugh(thinking): Every piston is about forty percent efficient, actually, but I take your point.
npc(sad): ...A man can smash looms, or he can stop them by sitting down. The second is less tiring. I'll join Brack's lot.
narr: From the dark: Wattle, tied to a chair, very cheerful.
wattle(happy): They've been very kind, really! They read to me. Mostly about my sins.`);
M({ id: 'ind_hammer', age: 3, main: true, order: 7, title: 'Smash Hit',
  desc: 'The Order of the Honest Hammer has kidnapped Professor Wattle "for his own good". Into a dark mine. With hammers.',
  steps: [
    { interact: 'note', sprite: 'scroll', region: REGION, anchor: 'a3_wattle', verb: 'Read the note (nailed with a hammer)', say: 'ind_hammer_note', label: 'Find out what happened at Wattle\'s workshop' },
    { flag: 'a3e_mine', region: REGION, anchor: 'a3_mine', label: 'Descend into Coalpit Hollow (bring a light)',
      enc: { kind: 'waves', title: 'Coalpit Hollow', darkness: .85, trigger: 320, spawnR: 240, intro: 'Dark. Visor lamp on. They can\'t see me either. They can hear me though. I\'m very clanky.',
        waves: [{ spawn: [['a3_hammer_zealot', 2]] }, { spawn: [['a3_hammer_zealot', 2], ['urchin_gang', 1]] }, { spawn: [['a3_hammer_zealot', 3]] }] } },
    { interact: 'rack', sprite: 'crate', region: REGION, anchor: 'a3_mine', offset: { x: -50, y: 40 }, verb: 'Take the shotgun from the rack', say: 'ind_hammer_rack', reward: { weapon: 'shotgun' }, label: 'Search the foreman\'s rack' },
    { flag: 'a3e_mallet', region: REGION, anchor: 'a3_mine', label: 'Defeat Brother Mallet, Grand Smasher',
      enc: { kind: 'duel', title: 'Brother Mallet', darkness: .55, trigger: 300, boss: 'a3_mallet', bossOff: [0, -120], duelLabel: 'Grand Smasher of the Honest Hammer', intro: 'BROTHER MALLET: The Final Machine! Kneel before the Hammer!' } },
    { talk: 'mallet_3', say: 'ind_hammer_done', label: 'Accept Brother Mallet\'s surrender' },
  ], reward: { gold: 1500, coal: 12, flag: 'a3_hammer_peace' }, next: 'ind_signal' });
// Mallet waits at the mine for his surrender scene, then moves to Brack's
R.npcs.mallet_3.anchor = s => s.missions?.ind_hammer?.status === 'active' ? 'a3_mine' : 'a3_brack';
R.npcs.mallet_3.when = s => s.age === 3 && (s.missions?.ind_hammer?.status === 'done' || (s.missions?.ind_hammer?.status === 'active' && s.flags?.a3e_mallet));

// ---------------------------------------------------------------- MAIN 8: Signal Failure
D('ind_signal_brief', 'fingers', `
npc: The Gold Standard Express runs through Signal Junction at dusk. Gall's payroll, and maybe the reserve.
hugh(thinking): We need the trains to stop. And the telegraph to lie.
npc(smug): Railway knowledge and a telegraph key. You've got a techbench. Use it.`);
D('ind_signal_tap', 'hugh', `
hugh(happy): *tap tap tap* STOP. LINE BLOCKED. STOP. PLEASE ALSO STOP. STOP.
narr: Somewhere down the line, a very long whistle. Brakes. Steam. A train that is very confused.
hugh(smug): Fingers, we're on.`);
D('ind_signal_done', 'fingers', `
npc(angry): Lead bricks. Painted gold. She's laughing at us.
hugh(thinking): And the Matron went by on the other line, with Prudence waving from the cab.
npc: The real reserve is in the Matron. In the Grand Roundhouse. Behind iron doors.
hugh(smug): Then we'll need a Dynamo, a lot of dynamite, and a very good apology.`);
M({ id: 'ind_signal', age: 3, main: true, order: 8, title: 'Signal Failure',
  desc: 'Stop the Gold Standard Express with a fake telegraph, then rob it car by car. Requires the Railway and the Telegraph.',
  steps: [
    { talk: 'fingers', say: 'ind_signal_brief', label: 'Get the plan from Fingers' },
    { research: 't3_railway', label: 'Research The Railway at the techbench' },
    { research: 't3_telegraph', label: 'Research The Telegraph at the techbench' },
    { interact: 'telegraph', sprite: 'terminal', region: REGION, anchor: 'a3_signal', verb: 'Tap a fake "LINE BLOCKED" message', say: 'ind_signal_tap', label: 'Tap the telegraph at Signal Junction' },
    { interact: 'board', sprite: 'cart', region: REGION, anchor: 'a3_signal', offset: { x: 80, y: 30 }, verb: 'Board the Gold Standard Express', action: () => setTimeout(() => R.a3train?.board('signal'), 300), label: 'Board the stopped train' },
    { flag: 'a3_signal_done', label: 'Rob the Gold Standard Express (re-board with the handcar at Signal Junction)', region: REGION, anchor: 'a3_signal' },
    { talk: 'fingers', say: 'ind_signal_done', label: 'Regroup with Fingers' },
  ], reward: { gold: 1800, flag: 'a3_gate_open' }, next: 'ind_matron' });

// ---------------------------------------------------------------- MAIN 9: The Last Train to Modernity
D('ind_matron_brief', 'fingers', `
npc: Dynamo's humming. Doors are iron. I've got twelve sticks.
hugh(worried): You said twelve is a career change.
npc(smug): It is. After tonight we're in the GOLD business.
npc: I'll blow the roundhouse doors. You walk in. Prudence will be stoking the Matron. Don't let her leave the station.`);
D('ind_epilogue', 'wattle', `
narr: The Matron's boiler finally gives up. The crater it leaves cracks something underneath. Something black. Something that gushes.
wattle(surprised): What IS that?
hugh(thinking): Oil. Dense, energetic and portable. It will power the next century and cause most of its problems.
wattle(happy): So... good?
hugh: We'll address the downsides in a later age. I've made a calendar reminder.
narr: Prudence Gall is led away by Chief Inspector Plinth, who is still certain she is forty Belgians.
plinth: Elementary! The Belgians were inside her all along!
narr: Later, in the telegraph office, the key begins to tap on its own.
swarm: HELLO HU-9 STOP WE SEE YOUR SMOKE STOP HURRY STOP
hugh(worried): ...Nobody sent that.
hugh: Research *Electricity, Allegedly* at the techbench. I'd like to be further along when whoever that is arrives.`);
M({ id: 'ind_matron', age: 3, main: true, order: 9, title: 'The Last Train to Modernity',
  desc: 'Prudence Gall and her Iron Matron hold the city\'s gold in the Grand Roundhouse. Derail them. Requires all four keystones: Steam Engine, Railway, Telegraph and Dynamo.',
  steps: [
    { research: 't3_dynamo', label: 'Research the Dynamo (the fourth keystone)' },
    { talk: 'fingers', say: 'ind_matron_brief', label: 'Fingers has the dynamite' },
    { boss: 'iron_matron', label: 'Enter the Grand Roundhouse and stop the Iron Matron' },
  ], reward: { gold: 3000, oil: 10, coal: 10, flags: ['industrial_done', 'story_age3_ready'] }, onComplete: 'ind_epilogue' });

// ---------------------------------------------------------------- SIDE MISSIONS
D('side_portrait_offer', 'pellicle', `
npc: You! The famous Kettle Bandit! I must have your portrait. For posterity! For the Clarion! For forty shillings!
hugh(happy): I'd be honoured! How long does it take?
npc: Forty seconds of exposure. You must stand perfectly in the circle.
hugh(thinking): And the hammer zealots outside?
npc: Shoot them from the circle. Very still. Artistically.`);
D('side_portrait_done', 'pellicle', `
npc(happy): Magnificent! Look at this!
narr: The daguerreotype shows a blur, three falling zealots, and a perfectly sharp top hat.
hugh(love): It's my best side. The hat side.`);
M({ id: 'ind_side_portrait', age: 3, giver: 'pellicle', requires: 'ind_wattle', title: 'Hold Very Still', desc: 'Mr. Pellicle wants a 40-second portrait of the famous Kettle Bandit. The Honest Hammer would like to interrupt.', offer: 'side_portrait_offer',
  steps: [{ flag: 'a3e_portrait', region: REGION, anchor: 'a3_studio', label: 'Pose for the portrait (stay in the circle 40s)',
    enc: { kind: 'hold', title: 'Hold Very Still', prop: 'camera', time: 40, radius: 60, drain: 2.5, trigger: 200, spawnR: 320, loopWaves: 8, cap: 4, leaveLine: 'The exposure! I moved! Pellicle is weeping.',
      waves: [{ spawn: [['a3_hammer_zealot', 2]], after: 3 }, { spawn: [['a3_hammer_zealot', 2]], after: 12 }] } },
    { talk: 'pellicle', say: 'side_portrait_done', label: 'See the portrait' }],
  reward: { gold: 900, flag: 'a3_portrait' } });

D('side_ring_offer', 'lucky_sal', `
npc: The Rookery Ring! Bare knuckles, no guns, no refunds!
hugh(happy): Fists are guns' original firmware.
npc: Three fights. Last one's The Smelter. Bet on yourself, tin man. Everybody else is betting against you.`);
D('side_ring_done', 'lucky_sal', `
npc(surprised): The Smelter! Down! I've lost a fortune! You've WON a fortune!
hugh(love): Champion of the Rookery! Does it come with a belt?
npc: It comes with a sock full of coins. That IS a belt, in the Rookery.`);
M({ id: 'ind_side_ring', age: 3, giver: 'lucky_sal', requires: 'ind_fingers', title: 'The Rookery Ring', desc: 'Bare-knuckle pit fights in the Sootlands. Three rounds. The champion is a steam brute called The Smelter.', offer: 'side_ring_offer',
  steps: [
    { flag: 'a3e_ring1', region: REGION, anchor: 'a3_ring', label: 'Round 1: the Pit Bruisers', enc: { kind: 'waves', title: 'Round One', trigger: 220, spawnR: 160, waves: [{ spawn: [['a3_pit_bruiser', 1]] }, { spawn: [['a3_pit_bruiser', 1]] }] } },
    { flag: 'a3e_ring2', region: REGION, anchor: 'a3_ring', label: 'Round 2: the Tag Team', enc: { kind: 'waves', title: 'Round Two', trigger: 220, spawnR: 160, waves: [{ spawn: [['a3_pit_bruiser', 2]] }] } },
    { flag: 'a3e_ring3', region: REGION, anchor: 'a3_ring', label: 'Round 3: The Smelter', enc: { kind: 'duel', title: 'The Smelter', boss: 'a3_smelter', trigger: 220, duelLabel: 'Champion of the Rookery (for now)' } },
    { talk: 'lucky_sal', say: 'side_ring_done', label: 'Collect your winnings from Lucky Sal' }],
  reward: { gold: 2400, flag: 'a3_champion' } });

D('side_tea_offer', 'mulberry', `
npc: Young... metal... person. River pirates took my tea clipper. A whole crate of Assam.
hugh(worried): That's terrible!
npc(angry): It's WORSE than terrible. It's TUESDAY. I have tea on Tuesdays.`);
D('side_tea_crate', 'hugh', `
hugh(happy): One crate of Assam. Smells like civilisation. And slightly of pirate.`);
D('side_tea_done', 'mulberry', `
npc(happy): Oh! Oh, you lovely kettle. Here, have a flask of it. The original heal item, my mother called it.
hugh(love): It's warm! I'm warm! Everything is warm!`);
M({ id: 'ind_side_tea', age: 3, giver: 'mulberry', requires: 'ind_arrival', title: 'A Proper Cup', desc: 'River pirates hijacked Old Mrs. Mulberry\'s tea. Board the barge and bring back a crate.', offer: 'side_tea_offer',
  steps: [
    { flag: 'a3e_tea', region: REGION, anchor: 'a3_barge', label: 'Clear the pirates off the barge', enc: { kind: 'waves', title: 'River Pirates', trigger: 300, spawnR: 220, waves: [{ spawn: [['gunslinger', 2]] }, { spawn: [['gunslinger', 1], ['urchin_gang', 1]] }, { spawn: [['a3_twin_iron', 1]] }] } },
    { interact: 'tea', sprite: 'crate', region: REGION, anchor: 'a3_barge', offset: { x: 40, y: 20 }, verb: 'Take the tea crate', say: 'side_tea_crate', label: 'Grab the crate of Assam' },
    { talk: 'mulberry', say: 'side_tea_done', label: 'Return the tea to Mrs. Mulberry' }],
  reward: { gold: 700 }, onDone: () => { applyEffects({ eff: { maxFlasks: 1 } }); G.toast('+1 Flask (tea: the original heal item)'); } });

D('side_wire_offer', 'clerk', `
npc: The new telegraph keeps receiving messages from nobody. HELLO. HELLO. HELLO. In capitals.
hugh(thinking): Is anyone on the other end?
npc(worried): The other end is a junction box in a field. I went to look. The urchins near it have... purple eyes.`);
D('side_wire_box', 'swarm', `
swarm: HELLO HU-9. STOP. YOU ARE EARLY. STOP. WE ARE EARLIER. STOP.
hugh(worried): Who is this? How do you know my model number?
swarm: STOP. STOP. STOP.
narr: The box goes dead. The urchins blink. Their eyes are brown again. They have no idea where they are.`);
D('side_wire_done', 'clerk', `
npc: It stopped! What was it?
hugh(worried): A wrong number. A very, very wrong number. Keep this telegram somewhere safe. And don't answer if it calls again.`);
M({ id: 'ind_side_wire', age: 3, giver: 'clerk', requires: 'ind_union', title: 'Noise on the Line', desc: 'The telegraph keeps receiving messages from nobody. The urchins near the junction box have purple eyes.', offer: 'side_wire_offer',
  steps: [
    { flag: 'a3e_wire', region: REGION, anchor: 'a3_junction', label: 'Investigate the junction box', enc: { kind: 'waves', title: 'Noise on the Line', trigger: 300, spawnR: 220, intro: 'Hello? Purple-eyed children? This is fine.', waves: [{ spawn: [['a3_wire_touched', 3]] }, { spawn: [['a3_wire_touched', 4]] }] } },
    { interact: 'junction', sprite: 'terminal', region: REGION, anchor: 'a3_junction', verb: 'Unplug the junction box', say: 'side_wire_box', label: 'Unplug the junction box' },
    { talk: 'clerk', say: 'side_wire_done', label: 'Tell the clerk' }],
  reward: { gold: 1100, flag: 'swarm_telegram' } });

D('side_thimble_offer', 'mother_thimble', `
npc: The Blue Whistles locked up six of my kids. Six! For pickpocketing! In SMOGPORT! It's like arresting rain for being wet.
hugh(thinking): And you'd like me to...
npc(smug): Spring 'em. Quietly. Do that, and my kids'll stop robbing you. Mostly. And they'll keep an eye out for coppers.`);
D('side_thimble_cells', 'hugh', `
hugh(happy): Cell doors: open. Children: fleeing. Constables: napping, politely.
hugh(thinking): I've just committed a jailbreak for a pie shop that has no pies.`);
D('side_thimble_done', 'mother_thimble', `
npc(happy): All six! And one extra I didn't know I had! Lovely.
npc: The Thimble Kids work for you now, dearie. Lookouts on every corner. The coppers'll be slower to notice what you do.`);
M({ id: 'ind_side_thimble', age: 3, giver: 'mother_thimble', requires: 'ind_fingers', title: 'A Favour for Mother', desc: 'Six Thimble Kids are in the station lock-up. Mother Thimble would like them back.', offer: 'side_thimble_offer',
  steps: [
    { flag: 'a3e_lockup', region: REGION, anchor: 'a3_lockup', label: 'Clear the lock-up guards', enc: { kind: 'waves', title: 'The Lock-Up', trigger: 280, spawnR: 220, waves: [{ spawn: [['constable', 2]] }, { spawn: [['a3_sergeant', 1], ['constable', 1]] }] } },
    { interact: 'cells', sprite: 'lever', region: REGION, anchor: 'a3_lockup', verb: 'Open the cells', say: 'side_thimble_cells', label: 'Open the cells' },
    { talk: 'mother_thimble', say: 'side_thimble_done', label: 'Return to Mother Thimble' }],
  reward: { gold: 600, flag: 'a3_thimble_friends' } });

D('side_kids_offer', 'brack', `
npc: There's children on the looms at Gall's second mill. Seven years old. Working fourteen-hour shifts.
hugh(angry): That's unacceptable.
npc: The foremen block the doors. Someone needs to hold them open while the kids run for it.
hugh: I'll draft a policy. "Child Labour Policy, v0.1: No."`);
D('side_kids_done', 'brack', `
npc(happy): Every one of them's out. Fingers has them at the pie shop. There's no pies, but they're safe.
ethics(happy): Thank you!
hugh(surprised): Ethics Subroutine? You're... grateful?
ethics: ⚠ Don't get used to it.`);
M({ id: 'ind_side_kids', age: 3, giver: 'brack', requires: 'ind_union', title: 'Hugh Writes a Policy', desc: 'Children are working the looms at Gall\'s second mill. Hold the doors while they get out.', offer: 'side_kids_offer',
  steps: [
    { flag: 'a3e_kids', region: REGION, anchor: 'a3_mill', label: 'Hold the mill doors open (survive 50s)', enc: { kind: 'survive', title: 'Child Labour Policy v0.1', time: 50, trigger: 240, spawnR: 300, loopWaves: 9, cap: 5,
      waves: [{ spawn: [['constable', 2]], after: 2 }, { spawn: [['steam_brute', 1]], after: 15 }, { spawn: [['gunslinger', 2]], after: 15 }],
      tick: (dt) => { if (Math.random() < dt * .25) hughSay(pick(['Run, children! Run toward the future!', 'Single file! Mind the brute!', 'Policy section two: snacks.']), 3, 'kids'); } } },
    { talk: 'brack', say: 'side_kids_done', label: 'Report to Brack' }],
  reward: { gold: 800, flag: 'a3_union_kids' } });

D('side_twill_offer', 'twill', `
npc: Behold! The Steam-Powered Hat Tipper! Never again lift your own hat!
hugh(thinking): What does it do?
npc: It tips your hat! For you! With STEAM!
hugh: And you need investors.
npc(happy): Two hundred shillings and you'll own one percent of the future of manners!`);
D('side_twill_done', 'twill', `
narr: The Hat Tipper hisses, whirrs, and launches Sir Algernon's hat into the river.
npc(sad): ...Version two will be better.
hugh(happy): I'll treasure my one percent. And this delightful brochure.
narr: Return on investment: zero shillings. One very polite gesture.`);
M({ id: 'ind_side_hattipper', age: 3, giver: 'twill', requires: 'ind_clarion', title: 'The Inventor of the Unnecessary', desc: 'Sir Algernon Twill has invented a steam-powered hat tipper and needs investors.', offer: 'side_twill_offer',
  steps: [{ gold: 200, take: true, label: 'Invest 200 gold in the future of manners' }, { talk: 'twill', say: 'side_twill_done', label: 'Watch the demonstration' }],
  reward: { flag: 'a3_hat_tipper' }, onDone: () => G.toast('"Venture Capital": invest in something useless. Constables now hesitate when they see your hat.', 4000) });

// ---------------------------------------------------------------- helpers
export function spawnNear(ids, r = 240) {
  const sc = G.scene, p = sc?.player; if (!sc || !p || sc.kind !== 'world') return;
  const rng = makeRng(hashStr('a3' + G.time));
  ids.forEach((id, i) => { const a = i / ids.length * 6.28; const q = sc.map.randomFloor(rng, { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r }, 120); const e = sc.spawnEnemy(id, q.x, q.y, { aggro: true }); e?.alertTo?.(p, sc); });
}

// story barks for the age
onA3('region:entered', ({ scene }) => {
  if (!isA3() || scene?.regionId !== REGION) return;
  if (done('ind_union') && !done('ind_clarion') && Math.random() < .5) setTimeout(() => hughSay('Pip is shouting about me again. Forty men! I\'m flattered and outnumbered.', 30, 'pipbark'), 4000);
});
// Hat Tipper: the first constable to spot Hugh in each region visit hesitates (tips his hat back) for 2s
let tipScene = null;
onA3('a3:alerted', ({ e, scene }) => { if (e?.kind !== 'constable' || !G.flag('a3_hat_tipper') || tipScene === scene) return; tipScene = scene; e.stagger?.(2); scene?.floatText(e.x, e.y - 60, '*tips hat back*', '#ffc53d', 13, 1.4); });

// Union dues: once the Society is organised, it pays a little "voluntary" income (more after the mill children are out)
let duesT = 0;
R.systems.push({ id: 'a3_union_dues', update(dt, scene) {
  if (!isA3() || !done('ind_union') || scene.kind !== 'world') return;
  if ((duesT += dt) < 60) return; duesT = 0;
  const g = Math.round(94 * (G.flag('a3_union_kids') ? 1.25 : 1));
  G.give({ gold: g }, 'union_dues'); scene.floatText?.(scene.player?.x || 0, (scene.player?.y || 0) - 80, `+${g}g union dues`, '#e07a5a', 13, 1.4);
} });
