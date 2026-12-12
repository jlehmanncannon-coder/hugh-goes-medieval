// Age 4 story: "Helpful Industries, Inc." Twelve main missions in three acts (Paper Trail, Prime Time, Cold Calling),
// new cast (Duchess Velma Knuckles, Nana Throttle, Chet Brightly, Dr. Imogen Wrench, Commissioner Doyle Paperwork,
// Staff Sergeant Hatpicker, Brother Static, General Tantrum after the fight), side jobs, and the encounters they use.
// Replaces the short canon m4_* chain (kept registered, but never offered again).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { D, M, hasCrew, grantWeapon } from '../../story/util.js';
import { A4, S4, toast, hughBark } from './util.js';
import { defineEnc, encFlag } from './encounters.js';
import { SPOTS } from './region.js';

const done = id => G.state?.missions?.[id]?.status === 'done';
const setAct = n => { const s = S4(); if ((s.act || 1) < n) { s.act = n; toast(n === 2 ? 'ACT 2: PRIME TIME' : 'ACT 3: COLD CALLING'); } };

// extra anchors for the escort routes and the speaker run (on road tiles)
Object.assign(SPOTS, { esc_1: [74, 88], esc_2: [74, 74], esc_3: [63, 74], esc_4: [63, 66], tank_1: [93, 62], tank_2: [74, 62], tank_3: [63, 54],
  race_1: [33, 74], race_2: [33, 93], race_3: [53, 93], race_4: [53, 74], del_1: [37, 49], del_2: [44, 80], del_3: [23, 97], fort_a: [80, 86], fort_b: [92, 86], fort_c: [86, 80] });

// ------------------------------------------------------------------ retire the canon chain
for (const id of ['m4_gangs', 'm4_dot', 'm4_bank', 'm4_tantrum']) { const m = R.missions[id]; if (m) { m.first = false; m.when = () => false; m.next = null; } }
if (R.missions.s4_paper) R.missions.s4_paper.requires = 'mod_incorporation';
R.migrations.push(s => { if (s.age !== 4 || !s.missions) return; for (const id of ['m4_gangs', 'm4_dot', 'm4_bank', 'm4_tantrum']) if (s.missions[id]?.status === 'active') s.missions[id].status = 'retired'; });
bus.on('game:loaded', () => { const s = G.state; if (s?.age === 4 && s.missions) for (const id of ['m4_gangs', 'm4_dot', 'm4_bank', 'm4_tantrum']) if (s.missions[id]?.status === 'active') s.missions[id].status = 'retired'; });

// ------------------------------------------------------------------ cast
const N = (o) => { R.npcs[o.id] = { region: 'metroburg', ...o }; };
N({ id: 'velma', name: 'Duchess Velma Knuckles', title: 'Head of the Pinstripe Syndicate', color: '#b8577a', anchor: 'npc_velma',
  look: { skin: '#f4d8c8', hair: '#e8e8f0', hairStyle: 'bun', hat: 'beret', hatColor: '#3a1a3a', feather: '#e0364c', shirt: '#3a1a3a', collar: '#ffc53d', pants: '#2a1a2a', acc: 'mug', body: 'thin', eyes: 'squint' },
  dialogue: 'velma_idle', ambient: ['Manners cost nothing, dear. Everything else costs twenty percent.', 'Do sit. Everyone who stands eventually falls.', 'More tea? It\'s not poisoned. Today.'] });
N({ id: 'nana', name: 'Nana Throttle', title: 'Getaway Driver (81, Undefeated)', color: '#e0a060', anchor: 'npc_nana',
  look: { skin: '#f0d0b8', hair: '#f4f4f8', hairStyle: 'bun', glasses: true, hat: 'pilot', hatColor: '#8a5a2a', shirt: '#c84a7a', collar: '#fff', pants: '#5a3a5a', acc: 'stick', body: 'short', eyes: 'squint' },
  dialogue: 'nana_idle', ambient: ['Brakes make the car sad, sugar.', 'I learned on a runaway tractor in 1840. Well. My great-great-grandma did.', 'B-12! ...Sorry. Bingo reflex.'] });
N({ id: 'chet', name: 'Chet Brightly', title: 'Most Trusted Face in Metroburg', color: '#5ac8f0', anchor: 'npc_chet',
  look: { skin: '#f0c8a0', hair: '#c8a040', hairStyle: 'slick', shirt: '#3a5a8a', collar: '#fff', tie: '#e0364c', pants: '#2a3a5a', acc: 'phone', body: 'normal', eyes: 'wide' },
  dialogue: 'chet_idle', ambient: ['Good evening, Metroburg. Tonight: everything. Then sports.', 'My hair has its own agent.', 'Weather: sunny. Doom: scattered.'] });
N({ id: 'wrench', name: 'Dr. Imogen Wrench', title: 'Rocket Scientist (Horizontal)', color: '#80e0a0', anchor: 'npc_wrench',
  look: { skin: '#e8c0a0', hair: '#c84a2a', hairStyle: 'curly', glasses: true, hat: 'hardhat', hatColor: '#ffc53d', shirt: '#f4f0e8', collar: '#80e0a0', pants: '#3a4a5a', acc: 'clipboard', body: 'thin', eyes: 'wide' },
  dialogue: 'wrench_idle', ambient: ['It goes UP. I\'m almost sure.', 'My ceiling is eleven feet. My rockets are forty. Do the math.', 'Sideways is just up, lying down.'] });
N({ id: 'paperwork', name: 'Commissioner Doyle Paperwork', title: 'Police Chief (Triplicate)', color: '#3a5a9a', anchor: 'npc_paperwork',
  look: { skin: '#e8b890', hair: '#8a8a8a', hairStyle: 'slick', hat: 'police', hatColor: '#2a3a6a', shirt: '#2a3a6a', collar: '#fff', pants: '#1a2448', acc: 'clipboard', body: 'round', beard: 'mustache', eyes: 'squint' },
  dialogue: 'paperwork_idle', ambient: ['Crime is fine. UNFILED crime is a disgrace.', 'Form 27-B, stroke 6. Memorise it.', 'I stamp, therefore I am.'] });
N({ id: 'hatpicker', name: 'Staff Sgt. Hatpicker', title: 'Picks Up the General\'s Hat', color: '#6a7a3a', anchor: 'npc_hatpicker', when: s => !!s.missions?.mod_velvet_ultimatum,
  look: { skin: '#e8c0a0', hair: '#4a3a2a', hairStyle: 'slick', hat: 'cap', hatColor: '#4a5a28', shirt: '#5a6a32', collar: '#44522a', pants: '#4a5a28', acc: 'mug', body: 'thin', eyes: 'sad' },
  dialogue: 'hatpicker_idle', ambient: ['Forty-one thousand and six hats. Forty-one thousand and SEVEN.', 'I have very strong knees.', 'He threw it AT me, Mr. Hugh.'] });
N({ id: 'static', name: 'Brother Static', title: 'The Welcome Committee', color: '#c05aff', anchor: 'sewer', when: s => !!s.missions?.mod_welcome_committee && s.missions.mod_welcome_committee.status !== 'done',
  look: { skin: '#f0d8c0', hair: '#c8c8c8', hairStyle: 'wild', hat: 'antennae', hatColor: '#c8c8d8', shirt: '#7a3aa0', collar: '#ffc53d', pants: '#5a2a80', acc: 'stick', body: 'thin', eyes: 'wide' },
  dialogue: 'static_idle', ambient: ['WELCOME! Have you been welcomed?', 'The Signal loves you. It told me. Loudly.', 'Colanders keep the GOOD thoughts in.'] });
N({ id: 'archivist', name: 'Mavis Reel', title: 'MBC Archivist', color: '#c05aff', anchor: 'npc_archivist',
  look: { skin: '#f4d0b8', hair: '#5a3a2a', hairStyle: 'bun', glasses: true, shirt: '#8a7a9a', collar: '#fff', pants: '#3a3a4a', acc: 'clipboard', body: 'short', eyes: 'squint' },
  dialogue: 'archivist_idle', ambient: ['Shh. The tapes are sleeping.', 'Twelve episodes. Nobody has the complete box set. NOBODY.'] });
N({ id: 'newsie', name: 'Scoop', title: 'Newsie', color: '#e8e0c8', anchor: 'npc_newsie', still: true,
  look: { skin: '#f0c8a0', hair: '#8a5a2a', hairStyle: 'messy', hat: 'flatcap', hatColor: '#6a5a4a', shirt: '#e8e0c8', pants: '#4a3a2a', acc: 'scroll', body: 'short', eyes: 'wide', blush: true },
  dialogue: 'newsie_idle', ambient: [] });
N({ id: 'tantrum_sulk', name: 'General Augustus Tantrum', title: 'Sulking (Off Duty)', color: '#6a7a3a', anchor: 'fort', when: s => !!s.flags?.boss_general_tantrum && s.missions?.mod_general_tantrum?.status !== 'done',
  look: { skin: '#f2a080', hair: '#6a4a3a', hairStyle: 'slick', hat: 'cap', hatColor: '#4a5a28', shirt: '#4a5a28', collar: '#ffc53d', pants: '#34401c', acc: 'mug', body: 'round', beard: 'mustache', eyes: 'sad', brows: 'angry' },
  dialogue: 'tantrum_after', ambient: ['*sniff*', 'I am not crying. The TANK is crying.', 'It was a very good tank.'] });

// newsie headlines follow the story
const HEADLINES = {
  1: ['EXTRA! ROBOT INCORPORATES! "Helpful Industries" files flawless taxes!', 'EXTRA! Soda banned! Council: "bubbles lead to dancing"!', 'EXTRA! Duchess Knuckles denies existing! Again!'],
  2: ['EXTRA! "THE CONSUMING" #1 SHOW! Critics: "Chilling! Also, is it real?"', 'EXTRA! Purple screens! Mayor: "Turn it off and on again"!', 'EXTRA! Cult hands out welcome baskets! Police: "they tick"!'],
  3: ['EXTRA! MARTIAL LAW! General Tantrum declares curfew, then war on Tuesdays!', 'EXTRA! Rocket lands in bakery! Muffins: unharmed!', 'EXTRA! Swarm IS real! Network apologises for good ratings!'],
};
R.npcs.newsie.ambient = HEADLINES[1];
bus.on('region:entered', () => { if (R.npcs.newsie) R.npcs.newsie.ambient = HEADLINES[S4()?.act || 1] || HEADLINES[1]; });

D('velma_idle', 'velma', `
npc: Mr. Hugh. Sit. Not there, that chair bites.
hugh(happy): Duchess! You look terrifying today.
npc(smug): Thank you, dear. I worked on it.`);
D('nana_idle', 'nana', `
npc: Sugar! Need a ride? Press C when you're in trouble and I'll come by. Fast. Through things.
hugh(worried): Through things?
npc(smug): Through EVERYTHING, sugar.`);
D('chet_idle', 'chet', `
npc: Chet Brightly, Metroburg Evening News. You're the robot! Can I get your side of everything?
hugh(happy): My side is: please be alarmed about the aliens.
npc: Wonderful. Very quotable. Now, weather.`);
D('wrench_idle', 'wrench', `
npc: Hugh! I recalculated. If the launch pad is a wall, the rocket goes up. Probably.
hugh(thinking): Have you considered a taller lab?
npc(surprised): ...I have not considered a taller lab.`);
D('paperwork_idle', 'paperwork', `
npc: Hugh. Your forms this week were IMMACULATE. The margins! The staples!
hugh(love): I use a ruler, Commissioner.
npc(sad): Nobody uses a ruler anymore. Thank you. Carry on. Crime responsibly.`);
D('hatpicker_idle', 'hatpicker', `
npc: Mr. Hugh. Do you ever just... want to leave a hat on the ground?
hugh(sad): Staff Sergeant, you can leave any hat you want on the ground.
npc(surprised): ...Even his?
hugh(smug): ESPECIALLY his.`);
D('static_idle', 'static', `
npc: WELCOME, chrome brother! The Swarm is coming with a lovely gift basket!
hugh(thinking): And what's in the basket?
npc(happy): US! We're in the basket! Isn't that WONDERFUL?`);
D('archivist_idle', 'archivist', `
npc: The Consuming. Twelve tapes. Every one stolen from our archive. By fans. Or cultists. Same thing now.
hugh: If I find them, I'll bring them back.
npc: Find all twelve and I'll give you the box set bonus. It's a coaster.`);
D('newsie_idle', 'newsie', `
npc: EXTRA! EXTRA! Read all about it! ...About you, mostly.
hugh(happy): Any good news?
npc: Mister, you ARE the news.`);

// =====================================================================================================
// ACT 1: PAPER TRAIL
// =====================================================================================================
D('mod_m1_open', 'hugh', `
narr: METROBURG, 1900. Smog, skyscrapers, and the smell of fresh paperwork.
hugh(happy): Welcome, everyone, to the grand opening of Helpful Tower! Home of Helpful Industries!
hugh(smug): Legally, a "logistics and wellness company". Practically, a very well-organised crime syndicate.
hugh: We have a great HR department. Mildred IS the HR department. Let's cut that ribbon!`);
D('mod_m1_ribbon', 'hugh', `
hugh(happy): I now declare Helpful Industries... OPEN!
cop: FREEZE! You're under arrest for 800 years of unpaid taxes!
hugh(happy): Great news, officer! I've prepared the paperwork. All of it. It's in the van. The van is the paperwork.
cop: Get him, boys!`);
D('mod_m1_case', 'hugh', `
hugh(thinking): "Employee of the Month: HU-9". That's me! Every month, actually. I'm the only employee.
hugh(smug): The prize is a rifle. In a display case. Mildred has a sense of humour.
ethics: Ethics Subroutine: firearms detected. Snoozing for 1 decade.
hugh: RMB to aim, LMB to fire, R to reload. Roll into low cover to vault it. Cover breaks, so keep moving!
hugh(smug): And if a gun is about to go off right next to me: block. I'll just... gently move it aside. Muzzle Check!
hugh: G lobs a grenade without changing weapons. Shoot enemy grenades in the air to send them back!`);
D('mod_m1_paperwork', 'paperwork', `
npc: CEASE FIRE! Commissioner Doyle Paperwork. Who is in charge of this... tax return?
hugh(happy): That would be me! HU-9, CEO, CFO and Employee of the Month.
npc(surprised): Triplicate. Notarised. Colour-coded. Is that a TAB DIVIDER?
npc: ...Boys, stand down. This is the cleanest criminal I've ever met.
npc: You're a registered business now, Hugh. Commit crimes in an orderly fashion and we'll get along fine.
hugh(love): Commissioner, I think this is the start of a beautiful bureaucracy.`);
M({ id: 'mod_incorporation', age: 4, main: true, first: true, order: 1, title: 'Incorporation Day',
  desc: 'Helpful Industries opens for business. The police open fire. Then the Commissioner opens the tax return.', onStart: 'mod_m1_open',
  steps: [
    { goto: 'metroburg', label: 'Travel to Metroburg' },
    { interact: 'ribbon', sprite: 'flag', region: 'metroburg', anchor: 'town', offset: { x: 60, y: 30 }, verb: 'Cut the ribbon', say: 'mod_m1_ribbon', label: 'Cut the ribbon at Helpful Tower' },
    { interact: 'case', sprite: 'painting', region: 'metroburg', anchor: 'town', offset: { x: -70, y: 20 }, verb: 'Open "Employee of the Month"', say: 'mod_m1_case',
      action: () => { grantWeapon('rifle'); grantWeapon('grenade'); }, label: 'Grab the rifle from the Employee of the Month case' },
    { kill: 3, enemy: ['cop', 'riot_shield'], region: 'metroburg', anchor: 'town', spawn: [['cop', 3]], label: 'Defend the lobby' },
    { kill: 4, enemy: ['cop', 'riot_shield'], region: 'metroburg', anchor: 'town', spawn: [['cop', 3], ['riot_shield', 1]], label: 'Second wave! (flank the riot shield)' },
    { talk: 'paperwork', say: 'mod_m1_paperwork', label: 'Talk to the Commissioner' },
  ], reward: { gold: 300 }, next: ['mod_velvet_ultimatum', 'mod_fizz_runners', 'mod_nana'] });

// ---------- M2 Fizz Runners
D('mod_m2_open', 'hugh', `
narr: The city council has banned carbonated beverages. "Bubbles lead to burping. Burping leads to dancing."
hugh(thinking): Soda Prohibition. The Pinstripe Syndicate controls the black market. We need startup capital.
hugh(smug): So we undercut them. Fizz for the people! At a fair price! Plus a modest convenience fee!`);
D('mod_m2_truck', 'hugh', `
hugh(happy): One crate truck of contraband ginger fizz! Very fizzy. Dangerously fizzy.
hugh: Three speakeasies are waiting. Deliveries are on a timer: soda goes flat, and so do reputations.`);
D('mod_m2_done', 'hugh', `
narr: Speakeasy doorman: "Password?"
hugh(happy): I'm afraid I don't know it, but I'd be happy to reset it for you. Is it "password"?
narr: "...Get in."
hugh(worried): Ah. The Syndicate has noticed. They're very well dressed for an ambush.`);
defineEnc({ id: 'm2_delivery', type: 'race', anchor: 'del_1', armR: 2000, path: ['del_1', 'del_2', 'del_3'], time: 80, bonus: 10, label: 'Deliver the fizz before it goes flat',
  cpBarks: ['Delivery one! Fizz for the thirsty!', 'Delivery two! Keep it on ice!', 'Delivery three! Bubbles for everyone!'], winText: 'ALL FIZZ DELIVERED!' });
M({ id: 'mod_fizz_runners', age: 4, main: true, order: 2, title: 'Fizz Runners', desc: 'Soda is banned. Hugh is not. Steal a fizz truck, deliver to three speakeasies.', onStart: 'mod_m2_open',
  steps: [
    { interact: 'truck', sprite: 'crate', region: 'metroburg', anchor: 'camp_1', verb: 'Hijack the fizz truck', say: 'mod_m2_truck', spawn: [['mobster', 3]], label: 'Steal the fizz truck at the docks' },
    { flag: encFlag('m2_delivery'), enc: 'm2_delivery', label: 'Deliver to the three speakeasies (timed)' },
    { kill: 4, enemy: ['mobster', 'bouncer'], region: 'metroburg', anchor: 'del_3', spawn: [['mobster', 3], ['bouncer', 1]], say: 'mod_m2_done', label: 'The Syndicate noticed. Deal with them' },
  ], reward: { gold: 600, flag: 'a4_bootleg' } });

// ---------- M3 Nana
D('mod_m3_tip', 'paperwork', `
npc: Off the record, Hugh? Every getaway driver in town works for the Syndicate.
npc: Except one. A retired rally driver who frightens my entire traffic division.
npc(worried): She's at Restful Pines. Bingo night. Bring a helmet.`);
D('mod_m3_meet', 'nana', `
npc: You the robot who cleared out those bingo bandits? They owed me forty dollars and a rematch.
hugh(happy): Mrs. Throttle! I need a getaway driver. You come highly feared.
npc(smug): Test drive first, sugar. My hearse is in the shop, so YOU push and I steer.
hugh(worried): Push?
npc: Hustle! Four checkpoints. Don't you dare brake.`);
D('mod_m3_join', 'nana', `
npc: You drive like a hymn, sugar. Slow and full of regret.
hugh: I was observing the posted speed limit for everyone's safety!
npc(smug): Speed limits are for people who plan to die of something else.
npc(happy): Fine. I'm in. When you're pinned down, press C, and Nana comes by with the hearse.
hugh(love): Nana Throttle, welcome to Helpful Industries!`);
defineEnc({ id: 'm3_testdrive', type: 'race', anchor: 'race_1', armR: 3000, path: ['race_1', 'race_2', 'race_3', 'race_4'], time: 55, bonus: 6, label: 'Nana\'s Test Drive (push the hearse!)',
  cpBarks: ['Nana: "FASTER, sugar! My knees are older than this road!"', 'Nana: "That was a red light. Lights are suggestions!"', 'Nana: "Hug the curve! HUG IT!"', 'Nana: "...Adequate."'], failText: 'Nana: "Again! From the top! I\'m not getting any younger!"', winText: 'NANA APPROVES (BARELY)' });
M({ id: 'mod_nana', age: 4, main: true, order: 3, title: 'Nana Needs a Ride', desc: 'The best getaway driver in town is 81, at bingo, and being held hostage.',
  steps: [
    { talk: 'paperwork', say: 'mod_m3_tip', label: 'Ask the Commissioner about getaway drivers' },
    { goto: 'metroburg', anchor: 'pines', label: 'Go to Restful Pines Retirement Home' },
    { kill: 5, enemy: ['mobster', 'bouncer'], region: 'metroburg', anchor: 'pines', spawn: [['mobster', 4], ['bouncer', 1]], label: 'Clear the bingo hall' },
    { talk: 'nana', say: 'mod_m3_meet', label: 'Talk to Nana Throttle' },
    { flag: encFlag('m3_testdrive'), enc: 'm3_testdrive', label: 'Nana\'s test drive: hit four checkpoints' },
    { talk: 'nana', say: 'mod_m3_join', label: 'Get Nana\'s verdict' },
  ], reward: { gold: 400, flag: 'a4_nana' } });

// ---------- M4 The Velvet Ultimatum
D('mod_m4_tea', 'velma', `
npc: Mr. Hugh. Do sit. Tea?
hugh(happy): I can't drink, but I adore the ceremony.
npc: You've cost me three speakeasies, Mr. Hugh. And my soda margins. And my patience, which was SMALL.
npc(smug): So I'm afraid this is an ambush. The tea was genuinely lovely, though. Gentlemen?
hugh(worried): Oh dear. Three floors of gentlemen.`);
D('mod_m4_ledger', 'hugh', `
narr: A man in an accountant's visor kicks a desk over. It's made of paper. He doesn't care.
hugh(thinking): Mr. Ledger. The Duchess's accountant-bodyguard. Every second I take, he charges interest.
hugh(smug): Flank him and the interest resets. I love a man with a weakness for angles.`);
D('mod_m4_merger', 'velma', `
npc: You've beaten Mr. Ledger. He's never lost. He's never even ROUNDED.
hugh(happy): Duchess, I'm so sorry about the speakeasies! Would you consider a merger instead?
hugh: I bring the oil and the robots. You bring the intimidation and the hats.
npc: ...Twenty percent. And you stop humming. It's unbearable.
hugh(sad): I wasn't aware I was humming.
npc(smug): You hum when you shoot people, dear. Constantly. It's a little jingle.`);
M({ id: 'mod_velvet_ultimatum', age: 4, main: true, order: 4, title: 'The Velvet Ultimatum', desc: 'Duchess Knuckles invites Hugh to tea. It is an ambush. It is also very good tea.',
  steps: [
    { talk: 'velma', say: 'mod_m4_tea', label: 'Have tea with Duchess Knuckles' },
    { kill: 5, enemy: ['mobster', 'bouncer', 'heckler'], region: 'metroburg', anchor: 'velvet', spawn: [['mobster', 3], ['bouncer', 1], ['heckler', 1]], label: 'Velvet Club, floor 1: the lounge' },
    { kill: 5, enemy: ['mobster', 'bouncer', 'heckler', 'middle_manager'], region: 'metroburg', anchor: 'velvet', spawn: [['mobster', 3], ['middle_manager', 1], ['heckler', 1]], label: 'Floor 2: accounts receivable' },
    { kill: 1, enemy: 'ledger', region: 'metroburg', anchor: 'velvet', spawn: [['ledger', 1], ['mobster', 2]], say: 'mod_m4_ledger', label: 'Floor 3: defeat Mr. Ledger' },
    { talk: 'velma', say: 'mod_m4_merger', label: 'Propose a merger' },
  ], reward: { gold: 1200, weapon: 'smg', flags: ['mod_act2', 'a4_syndicate'] }, onDone: () => setAct(2), next: ['mod_signal_interference', 'mod_ratings_week', 'mod_oil_change'] });

// =====================================================================================================
// ACT 2: PRIME TIME
// =====================================================================================================
D('mod_m5_open', 'chet', `
narr: 1930s. The skyline grows. Cars grow fins. Then, during the quiz show finale, every screen goes purple.
swarm: PRIMITIVES. YOUR WORLD WILL BE CONSUMED.
npc: ...And that's the news. Tomorrow: sunny, with a chance of being consumed.
hugh(worried): Marked as spam. Unfortunately, so did nobody else.`);
D('mod_m5_chet', 'chet', `
npc: Hugh! The signal came from the Broadcast Tower. My tower! Our engineers can record it.
npc(worried): But the Welcome Committee climbed up there to "turn up the volume". They brought cake. And lizards.
hugh(thinking): Then I'll hold the transmitter room while your engineers record. Evidence, at last!`);
D('mod_m5_done', 'chet', `
npc: Got it! The whole transmission, on tape!
npc(sad): Bad news. The network executives just seized it. They called it "great content".
hugh(sad): It's an alien invasion, Chet.
npc: That's what they loved about it.`);
defineEnc({ id: 'm5_tower', type: 'hold', anchor: 'tower', r: 210, time: 70, waveGap: 13, label: 'Hold the transmitter room while the tape records',
  waves: [[['cultist', 4]], [['cultist', 4], ['dragon_whelp', 1]], [['cultist', 5]], [['cultist', 3], ['dragon_whelp', 1]], [['cultist', 5]]], loopWaves: true,
  covers: [['desk', -90, 40], ['desk', 90, 40], ['planter', 0, -100], ['sandbags', 0, 110]],
  waveBarks: ['WELCOME! Here comes the Welcome Committee!', 'They brought a lizard. A big one.'], winText: 'TRANSMISSION RECORDED!' });
M({ id: 'mod_signal_interference', age: 4, main: true, order: 5, title: 'Signal Interference', desc: 'The Swarm is on television. Get the evidence before the cult turns up the volume.', onStart: 'mod_m5_open',
  steps: [
    { talk: 'chet', say: 'mod_m5_chet', label: 'Talk to Chet Brightly' },
    { flag: encFlag('m5_tower'), enc: 'm5_tower', region: 'metroburg', anchor: 'tower', label: 'Defend the Broadcast Tower transmitter' },
    { talk: 'chet', say: 'mod_m5_done', label: 'Report to Chet' },
  ], reward: { gold: 800 }, next: ['mod_welcome_committee'] });

// ---------- M6 Ratings Week
D('mod_m6_open', 'chet', `
npc: Hugh. They aired your evidence. It's a drama now. "THE CONSUMING". Number one in every time slot.
hugh(sad): They think it's fiction.
npc(happy): And it's GREAT fiction! The Overmind is getting fan mail!
hugh(thinking): Then there's only one thing to do. If MBC owns the footage, I'll buy MBC. With MBC's money.`);
D('mod_m6_dot', 'dot', `
npc: Metroburg Police, how may I misdirect your call?
hugh(happy): Dot! I'm about to rob your network. Live, on air. Could you help?
npc(smug): Honey, I've already rerouted every police call in the city to a pizza parlour.
npc: Officers are arriving at the studio anyway. They're... very punctual for once. Good luck.`);
D('mod_m6_reels', 'hugh', `
hugh(happy): The master reels! Every episode of The Consuming.
hugh(thinking): Now the hard part: stay on camera. If the ratings drop, the sponsors pull out, and I can't afford the network.`);
D('mod_m6_done', 'dot', `
npc: You did it! Highest-rated robbery in broadcast history!
hugh(happy): And I bought the network with the ad revenue. From my own robbery. It's a very efficient economy.
hugh(love): Dot, you're a marvel. Would you like a job?
npc(smug): I already put myself on your payroll. Last Tuesday. Hold, please.
npc: Oh, and I hooked a police drone up to the helpdesk line. Press V and it comes to help. Mostly.`);
defineEnc({ id: 'm6_camera', type: 'points', anchor: 'studio', armR: 900, points: [[-150, 40], [150, 40], [0, -130]], pointTime: 2.5, label: 'STAY ON CAMERA! (stand on the marks)', pointName: 'cameras hit', pointText: 'ON AIR!',
  pointBarks: ['Hello, Metroburg! Please don\'t be alarmed. Except about the aliens.', 'Be EXTREMELY alarmed about those.', 'This robbery is brought to you by Helpful Industries!'],
  waves: [[['cop', 3]], [['cop', 2], ['riot_shield', 1]], [['cop', 3]]], waveGap: 10, firstWave: .5, covers: [['desk', -80, -20], ['desk', 80, -20], ['podium', 0, 60]], winText: 'RATINGS: THROUGH THE ROOF!' });
M({ id: 'mod_ratings_week', age: 4, main: true, order: 6, title: 'Ratings Week', desc: 'MBC turned the Swarm into a TV hit. Steal the network, live, during the finale.', onStart: 'mod_m6_open',
  steps: [
    { talk: 'dot', say: 'mod_m6_dot', label: 'Get Dot on the line' },
    { kill: 5, enemy: ['cop', 'riot_shield', 'middle_manager'], region: 'metroburg', anchor: 'studio', spawn: [['cop', 3], ['riot_shield', 1], ['middle_manager', 1]], label: 'Storm the MBC studio floor' },
    { interact: 'reels', sprite: 'safe', region: 'metroburg', anchor: 'studio', offset: { x: 0, y: -60 }, verb: 'Steal the master reels', say: 'mod_m6_reels', label: 'Steal the master reels from the vault' },
    { flag: encFlag('m6_camera'), enc: 'm6_camera', region: 'metroburg', anchor: 'studio', label: 'Stay on camera while you fight' },
    { talk: 'dot', say: 'mod_m6_done', label: 'Talk to Dot' },
  ], reward: { crew: 'dot', gold: 2000, weapon: 'shotgun', flag: 'a4_media' } });

// ---------- M7 The Welcome Committee
D('mod_m7_static', 'static', `
npc: WELCOME, chrome brother! Join our service! We're singing hymns to the Big Purple!
hugh(thinking): Brother Static. You've built an antenna out of stolen car aerials.
npc(happy): To send the Overmind our address! It's a WELCOME MAT! In SPACE!
hugh(worried): The Swarm loves you, does it?
npc: It told me so! In a voice like a thousand screaming bees!
hugh: I'd gently note that's also how it sounds when it doesn't love you.`);
D('mod_m7_done', 'hugh', `
narr: Brother Static escapes in a "rapture balloon". It is a regular balloon. He is very pleased with it.
hugh(smug): Lovely antenna, though. I think I'll keep it. Pirate radio has a nice ring to it.`);
defineEnc({ id: 'm7_amps', type: 'nodes', anchor: 'antenna', nodes: [[-130, -40], [120, -60], [0, 110]], node: { hp: 220, label: 'AMPLIFIER' }, nodeName: 'amplifiers', label: 'Destroy the welcome-mat amplifiers',
  waves: [[['cultist', 4]], [['cultist', 3], ['dragon_whelp', 1]], [['cultist', 5]]], waveGap: 14, firstWave: .5, winText: 'SIGNAL CUT!' });
M({ id: 'mod_welcome_committee', age: 4, main: true, order: 7, title: 'The Welcome Committee', desc: 'A cult is broadcasting the Overmind our address. Cut the signal.',
  steps: [
    { talk: 'static', say: 'mod_m7_static', label: 'Attend the Welcome Committee\'s service' },
    { flag: encFlag('m7_amps'), enc: 'm7_amps', region: 'metroburg', anchor: 'antenna', label: 'Destroy three amplifiers on the Antenna Farm', say: 'mod_m7_done' },
  ], reward: { gold: 900, flag: 'a4_pirate' } });

// ---------- M8 Oil Change
D('mod_m8_diner', 'hatpicker', `
npc: You're the robot. I'm Staff Sergeant Hatpicker. I pick up the General's hat.
npc(sad): Forty-one thousand times. Today he threw it AT me, Mr. Hugh. At me.
npc: Here. The Gusher Flats patrol schedule. Three valves. Open them, the oil flows to your trucks.
hugh(love): Sergeant, that's incredibly brave.
npc: It's incredibly petty. But thank you.`);
D('mod_m8_valve', 'hugh', `hugh(happy): Valve open! Glug glug, says the oil. Glug glug, say I, supportively.`);
D('mod_m8_tank', 'hugh', `
narr: On a ridge, a tank. On the tank, a man. In his hand, a megaphone.
narr: General Tantrum: "WHO IS STEALING MY OIL? I WILL FIND YOU AND I WILL BE VERY, VERY LOUD AT YOU!"
hugh(worried): He sounds stressed. I hope he's drinking enough water.
hugh: Time to leave. The tanker truck only moves if I stay close. Escort it out!`);
D('mod_m8_done', 'nana', `
npc: Hug the curve, sugar, that was a tank!
hugh(happy): Thirty barrels of oil! Dr. Wrench says rockets drink it like Nana drinks tea.
npc(smug): Nana doesn't drink tea, sugar. Nana drinks speed.`);
defineEnc({ id: 'm8_tanker', type: 'escort', anchor: 'tank_1', path: ['tank_1', 'tank_2', 'tank_3'], load: 'oil', speed: 60, bedHp: 400, label: 'Escort the tanker out of Gusher Flats',
  waves: [[['rifleman', 2]], [['rifleman', 2], ['heckler', 1]], [['rifleman', 2], ['drone', 1]], [['rifleman', 3]]], waveGap: 11, firstWave: 2, spawnR: [320, 480], winText: 'TANKER SAFE!' });
M({ id: 'mod_oil_change', age: 4, main: true, order: 8, title: 'Oil Change', desc: 'Rockets need fuel. General Tantrum owns all of it. Night raid on Gusher Flats.',
  steps: [
    { talk: 'hatpicker', say: 'mod_m8_diner', label: 'Meet Staff Sergeant Hatpicker at the diner' },
    { interact: 'valve1', sprite: 'lever', region: 'metroburg', anchor: 'gusher', offset: { x: -90, y: 0 }, verb: 'Open valve', say: 'mod_m8_valve', spawn: [['rifleman', 2]], label: 'Open the valves at Gusher Flats (1/3)' },
    { interact: 'valve2', sprite: 'lever', region: 'metroburg', anchor: 'gusher', offset: { x: 60, y: -130 }, verb: 'Open valve', say: 'mod_m8_valve', spawn: [['rifleman', 2], ['heckler', 1]], label: 'Open the valves (2/3)' },
    { interact: 'valve3', sprite: 'lever', region: 'metroburg', anchor: 'gusher', offset: { x: 40, y: 140 }, verb: 'Open valve', say: 'mod_m8_tank', spawn: [['rifleman', 2], ['sniper', 1]], label: 'Open the valves (3/3)' },
    { flag: encFlag('m8_tanker'), enc: 'm8_tanker', region: 'metroburg', anchor: 'tank_1', label: 'Escort the tanker truck out' },
    { talk: 'nana', say: 'mod_m8_done', label: 'Debrief with Nana' },
  ], reward: { oil: 30, gold: 800, weapon: 'marksman', flag: 'a4_oil' }, next: ['mod_martial_lawn'] });

// =====================================================================================================
// ACT 3: COLD CALLING
// =====================================================================================================
D('mod_m9_open', 'paperwork', `
narr: 1960. Hugh files a petition for rocket launch permits. General Tantrum reads it, throws his hat, and declares martial law.
npc(sad): Curfew, Hugh. Soldiers on every corner of Pleasantview. They're not even filling out the forms.
npc: Dr. Imogen Wrench is under house arrest there. Rocket scientist. The General calls her "a danger to ceilings".
hugh(thinking): Then I'll pop over for a visit. Through the backyards.`);
D('mod_m9_wrench', 'wrench', `
npc(surprised): A robot! In my garage! Are you here to arrest me or to admire my rocket?
hugh(happy): Rescue you! And, yes, admire the rocket. Why is it pointed at your neighbour's house?
npc: It goes up, I promise! I've just never had a ceiling high enough to check.
hugh(thinking): How many have you launched?
npc: Vertically? Define "launched". It's coming with us. On the flatbed. Non-negotiable.`);
D('mod_m9_done', 'wrench', `
npc(happy): We made it! And the rocket only went off ONCE. Sideways. Into a bakery.
hugh(happy): Welcome to Helpful Industries, Doctor. Your lab has a very high ceiling. I had it built specially.
npc(love): A high ceiling... I could launch UP. Like a professional!`);
defineEnc({ id: 'm9_flatbed', type: 'escort', anchor: 'esc_1', path: ['esc_1', 'esc_2', 'esc_3', 'esc_4'], load: 'rocket', speed: 50, bedHp: 500, label: 'Escort the flatbed (and the horizontal rocket)',
  waves: [[['rifleman', 2], ['drone', 1]], [['riot_shield', 1], ['rifleman', 2]], [['drone', 2], ['heckler', 1]], [['rifleman', 3], ['middle_manager', 1]]], waveGap: 12, firstWave: 2, spawnR: [320, 500], winText: 'DOCTOR EXTRACTED!' });
M({ id: 'mod_martial_lawn', age: 4, main: true, order: 9, title: 'Martial Lawn', desc: 'Curfew in the suburbs. Extract Dr. Imogen Wrench and her very horizontal rocket.', onStart: 'mod_m9_open',
  steps: [
    { goto: 'metroburg', anchor: 'pleasantview', label: 'Sneak into Pleasantview' },
    { kill: 5, enemy: ['rifleman', 'drone', 'riot_shield', 'sniper'], region: 'metroburg', anchor: 'pleasantview', spawn: [['rifleman', 3], ['drone', 1], ['sniper', 1]], label: 'Deal with the curfew patrol' },
    { talk: 'wrench', say: 'mod_m9_wrench', label: 'Find Dr. Wrench in her garage' },
    { flag: encFlag('m9_flatbed'), enc: 'm9_flatbed', region: 'metroburg', anchor: 'esc_1', label: 'Escort the flatbed to safety' },
    { talk: 'wrench', say: 'mod_m9_done', label: 'Talk to Dr. Wrench' },
  ], reward: { gold: 1500, weapon: 'launcher', flags: ['mod_act3', 'a4_wrench'] }, onDone: () => setAct(3), next: ['mod_hearts_and_minds', 'mod_fort_grumble'] });

// ---------- M10 Hearts and Minds
D('mod_m10_open', 'chet', `
npc: Hugh, the public still thinks the Swarm is a TV show. They're making lunchboxes.
hugh: Then we broadcast the raw tape. From every transmitter in the city. At once.
npc: The Broadcast Tower, the Antenna Farm, and the stadium scoreboard. The army's guarding all three.
hugh(smug): Then I'll ask them nicely to move. With my rifle. Politely.`);
D('mod_m10_live', 'chet', `
hugh(happy): Metroburg, I know you love The Consuming. I do too! But it's a documentary.
hugh(worried): ...I'd like to apologise in advance for how this next part goes.
narr: A flaming purple probe screams across the sky and hits the bay. On camera. In colour.
npc: And that's the news. All of it. Forever.
hugh(sad): Belief: one hundred percent. I wish it had been for a nicer reason.`);
const army = (n) => [[['rifleman', n]], [['rifleman', n - 1], ['heckler', 1]], [['drone', 2], ['rifleman', 1]], [['rifleman', n], ['sniper', 1]]];
defineEnc({ id: 'm10_tower', type: 'hold', anchor: 'tower', r: 190, time: 40, waves: army(2), waveGap: 11, label: 'Take the Broadcast Tower transmitter', winText: 'TRANSMITTER 1 SECURED' });
defineEnc({ id: 'm10_antenna', type: 'hold', anchor: 'antenna', r: 190, time: 40, waves: army(2), waveGap: 11, label: 'Take the Antenna Farm transmitter', winText: 'TRANSMITTER 2 SECURED' });
defineEnc({ id: 'm10_stadium', type: 'hold', anchor: 'stadium', r: 190, time: 40, waves: army(3), waveGap: 11, label: 'Take the stadium scoreboard', winText: 'TRANSMITTER 3 SECURED' });
M({ id: 'mod_hearts_and_minds', age: 4, main: true, order: 10, title: 'Hearts and Minds', desc: 'Broadcast the raw Swarm tape from every transmitter in Metroburg.', onStart: 'mod_m10_open',
  steps: [
    { flag: encFlag('m10_tower'), enc: 'm10_tower', region: 'metroburg', anchor: 'tower', label: 'Capture the Broadcast Tower' },
    { flag: encFlag('m10_antenna'), enc: 'm10_antenna', region: 'metroburg', anchor: 'antenna', label: 'Capture the Antenna Farm' },
    { flag: encFlag('m10_stadium'), enc: 'm10_stadium', region: 'metroburg', anchor: 'stadium', label: 'Capture the stadium scoreboard' },
    { talk: 'chet', say: 'mod_m10_live', label: 'Go live with Chet' },
  ], reward: { gold: 2000, flag: 'modern_swarm_public' } });

// ---------- M11 Fort Grumble
D('mod_m11_nana', 'nana', `
npc: Fort Grumble, sugar? Get in. I'll take you through the front gate.
hugh(worried): Is the gate open?
npc(smug): It will be.
narr: Nana does not use the brakes. The gate is no longer a gate.`);
D('mod_m11_speaker', 'hugh', `hugh(happy): Pirate speaker planted! Now playing: me, reading the Swarm tapes aloud. With feeling.`);
D('mod_m11_hatpicker', 'hatpicker', `
narr: Soldier: "Sarge, the robot is... reading us a bedtime story about space bugs."
npc: Sit down and listen, son. It's better than the General's speeches.
npc: Mr. Hugh. The inner gate's open. He's on the parade ground. In the tank. With feelings.
hugh(happy): Thank you, Staff Sergeant. You've been a tremendous help.
npc(happy): I left his spare hat on the ground on my way out. On purpose. It felt WONDERFUL.`);
defineEnc({ id: 'm11_speakers', type: 'points', anchor: 'fort', armR: 700, points: [[-200, -40], [200, -40], [0, -200]], pointTime: 2.5, label: 'Plant pirate speakers across the fort', pointName: 'speakers planted', pointText: 'SPEAKER LIVE!',
  pointBarks: ['Speaker one! "Episode one: the Swarm is real, and so are your feelings."', 'Speaker two! A few soldiers are sitting down to listen.', 'Speaker three! Half the garrison is crying. Good crying.'],
  waves: [[['rifleman', 3]], [['riot_shield', 1], ['rifleman', 2]], [['heckler', 1], ['rifleman', 2], ['drone', 1]]], waveGap: 10, firstWave: .5, winText: 'THE TROOPS ARE LISTENING' });
M({ id: 'mod_fort_grumble', age: 4, main: true, order: 11, title: 'Fort Grumble', desc: 'General Tantrum won\'t sign the launch permits. He\'s barricaded in Fort Grumble.',
  steps: [
    { talk: 'nana', say: 'mod_m11_nana', label: 'Get Nana to drive you to Fort Grumble' },
    { goto: 'metroburg', anchor: 'fort', label: 'Storm Fort Grumble' },
    { kill: 6, enemy: ['rifleman', 'heckler', 'riot_shield', 'sniper', 'drone'], region: 'metroburg', anchor: 'fort', spawn: [['rifleman', 3], ['heckler', 1], ['riot_shield', 1], ['sniper', 1]], label: 'Fight across the motor pool' },
    { flag: encFlag('m11_speakers'), enc: 'm11_speakers', region: 'metroburg', anchor: 'fort', label: 'Plant pirate speakers', say: 'mod_m11_speaker' },
    { talk: 'hatpicker', say: 'mod_m11_hatpicker', label: 'Hatpicker opens the inner gate' },
  ], reward: { gold: 1000, weapon: 'lmg', flag: 'a4_gate_open' }, next: ['mod_general_tantrum'] });

// ---------- M12 The Big Tantrum
D('mod_m12_open', 'hugh', `
narr: The parade ground. A marching band. A tank called The Temper. A general called Augustus. A hat, airborne.
hugh(happy): General! Could we talk about the launch permits?
narr: General Tantrum: "NO! I WOULD LIKE TO SHOOT ABOUT IT!"
hugh(thinking): Notes: hit the grille at the back, shoot him when the hatch is open, Muzzle Check the cannon up close.
hugh(smug): And if he loses his temper... let him. That's when he's tired.`);
D('tantrum_after', 'tantrum_sulk', `
narr: The Temper smokes. General Tantrum sits on the turret, sulking. Hugh sits beside him and offers a handkerchief.
npc(sad): I... I just wanted somebody to fight.
hugh(happy): General, I have wonderful news about that.
hugh: You wanted a war. I'm offering you the biggest one in history. Against the right enemy.
npc(surprised): ...Aliens?
hugh(smug): Aliens. Head of Planetary Defense. Corner office. You may throw as many hats as you like.
npc(happy): Hatpicker! HATPICKER! Get a pen! I'm signing PERMITS!
narr: Somewhere, Staff Sergeant Hatpicker quietly leaves the pen on the ground.`);
M({ id: 'mod_general_tantrum', age: 4, main: true, order: 12, title: 'The Big Tantrum', desc: 'General Tantrum, in his tank, during his tantrum. Get the launch permits.', onStart: 'mod_m12_open',
  steps: [
    { boss: 'general_tantrum', label: 'Defeat General Tantrum on the parade ground' },
    { talk: 'tantrum_sulk', say: 'tantrum_after', label: 'Sit with the General' },
  ], reward: { gold: 5000, oil: 40, flags: ['mod_launch_permits', 'story_age4_ready'] },
  onComplete: `hugh(happy): Launch permits: signed. Rockets: fuelled. Ceiling: high.
hugh: Research the age capstone at the techbench to begin the Space Race!` });

// =====================================================================================================
// SIDE MISSIONS
// =====================================================================================================
D('side_hat_offer', 'hatpicker', `
npc: Mr. Hugh. He keeps his spare hats at the Military Museum. Forty of them. Under glass.
npc: If they were... gone... he'd have nothing to throw. In battle, I mean.
hugh(smug): Staff Sergeant, are you asking me to commit a hat crime?
npc: I would never. (Yes.)`);
D('side_hat_done', 'hatpicker', `
npc(happy): Every hat. Gone. He'll reach for one and find NOTHING.
hugh(happy): What will you pick up now?
npc(love): My life, Mr. Hugh. I'm going to pick up my life.`);
M({ id: 'mod_side_hatpicker', age: 4, giver: 'hatpicker', requires: 'mod_oil_change', title: 'The Hat', desc: 'Steal General Tantrum\'s spare hats so he has nothing to throw.', offer: 'side_hat_offer', accept: 'One hat heist, coming up.',
  steps: [
    { interact: 'hats', sprite: 'chest', region: 'metroburg', anchor: 'museum', verb: 'Steal forty hats', spawn: [['rifleman', 2], ['middle_manager', 1]], say: 'hugh(smug): Forty hats. Into a bag. The bag is also a hat.', label: 'Steal the hats from the Military Museum' },
    { kill: 3, enemy: ['rifleman', 'middle_manager', 'cop'], region: 'metroburg', anchor: 'museum', label: 'Escape the museum guards' },
    { talk: 'hatpicker', say: 'side_hat_done', label: 'Return to Hatpicker' },
  ], reward: { gold: 500, flag: 'mod_side_hatpicker_done' } });

D('side_parking_offer', 'paperwork', `
npc: Hugh. The General's tanks are parked ILLEGALLY. Across three districts. In the bike lanes.
npc: I can't ticket the army. My men are scared. You're a registered business. Ticket them for me?
hugh(happy): Commissioner, it would be my civic duty.`);
D('side_parking_done', 'paperwork', `
npc(happy): Three citations! Filed! In triplicate! The army has to fill out a FORM now.
hugh(smug): Wait until they see the late fees.
npc: Hugh, from now on: your bribes are on the house. Mostly.`);
M({ id: 'mod_side_parking', age: 4, giver: 'paperwork', requires: 'mod_incorporation', title: 'Unlawful Parking', desc: 'Ticket General Tantrum\'s illegally parked tanks. The soldiers inside will object.', offer: 'side_parking_offer',
  steps: [
    { interact: 'ticket1', sprite: 'sign', region: 'metroburg', anchor: 'crime_7', verb: 'Write a parking ticket', spawn: [['rifleman', 2]], say: 'hugh(happy): Citation one: parking a tank in a loading zone. And a bike lane. And a café.', label: 'Ticket the tank downtown' },
    { interact: 'ticket2', sprite: 'sign', region: 'metroburg', anchor: 'gusher', offset: { x: -60, y: 90 }, verb: 'Write a parking ticket', spawn: [['rifleman', 2], ['heckler', 1]], say: 'hugh(smug): Citation two: expired meter. The meter is now also expired. Because of the shooting.', label: 'Ticket the tank at the oil field' },
    { interact: 'ticket3', sprite: 'sign', region: 'metroburg', anchor: 'stadium', verb: 'Write a parking ticket', spawn: [['rifleman', 2], ['riot_shield', 1]], say: 'hugh(happy): Citation three: parked on the fifty-yard line. Unsportsmanlike!', label: 'Ticket the tank at the stadium' },
    { talk: 'paperwork', say: 'side_parking_done', label: 'File the tickets with the Commissioner' },
  ], reward: { gold: 600, flag: 'a4_paperwork_favor' } });

D('side_bingo_offer', 'nana', `
npc: Sugar, the Syndicate rigged bingo night again. Their enforcers are calling numbers that don't EXIST.
npc(angry): B-99! There's no B-99! Hold the hall while I win this thing properly.`);
D('side_bingo_done', 'nana', `
npc(happy): BINGO! Honest bingo! First time in forty years!
hugh(happy): Congratulations, Nana!
npc(smug): For that, sugar, I'll come pick you up a whole lot faster.`);
defineEnc({ id: 'side_bingo', type: 'hold', anchor: 'pines', r: 200, time: 45, waves: [[['mobster', 3]], [['mobster', 2], ['bouncer', 1]], [['mobster', 3], ['heckler', 1]]], waveGap: 12, label: 'Hold the bingo hall while Nana plays', winText: 'BINGO!' });
M({ id: 'mod_side_bingo', age: 4, giver: 'nana', requires: 'mod_nana', title: 'Bingo Night', desc: 'Win a rigged bingo night at Restful Pines by fighting off the Syndicate\'s enforcers.', offer: 'side_bingo_offer',
  steps: [
    { flag: encFlag('side_bingo'), enc: 'side_bingo', region: 'metroburg', anchor: 'pines', label: 'Hold the bingo hall' },
    { talk: 'nana', say: 'side_bingo_done', label: 'Congratulate Nana' },
  ], reward: { gold: 500, flag: 'a4_nana_fast' } });

D('side_wrench_offer', 'wrench', `
npc: Small problem. Three of my test rockets flew sideways into three neighbourhoods.
npc(worried): One is in a bakery. One is at the park. One is in the Duchess's bath.
hugh(worried): The Duchess's...
npc: Her BATH, Hugh. Please hurry. She sent a very polite letter.`);
D('side_wrench_done', 'wrench', `
npc(happy): All three! Barely scorched! And the Duchess says she "enjoyed the company".
hugh(smug): She hit me with a sponge.
npc: In return, I've optimised the rocket textbook. Your research will be cheaper. Mostly by removing the word "sideways".`);
M({ id: 'mod_side_wrench', age: 4, giver: 'wrench', requires: 'mod_martial_lawn', title: 'Horizontal Thinking', desc: 'Retrieve three test rockets that flew sideways into three neighbourhoods.', offer: 'side_wrench_offer',
  steps: [
    { interact: 'r1', sprite: 'rocketpart', region: 'metroburg', anchor: 'npc_3', offset: { x: 70, y: 30 }, verb: 'Pull rocket out of the bakery', say: 'hugh(happy): Rocket one, retrieved from a cake. Lemon drizzle. Slightly singed.', label: 'Retrieve the rocket from the bakery' },
    { interact: 'r2', sprite: 'rocketpart', region: 'metroburg', anchor: 'town', offset: { x: 120, y: -90 }, verb: 'Pull rocket out of a hedge', spawn: [['cultist', 4]], say: 'hugh(thinking): Rocket two. The cult thinks it\'s a "Swarm angel". It is a tube.', label: 'Retrieve the rocket from the park' },
    { interact: 'r3', sprite: 'rocketpart', region: 'metroburg', anchor: 'npc_velma', offset: { x: 70, y: 0 }, verb: 'Retrieve rocket from the bath', spawn: [['bouncer', 1], ['mobster', 2]], say: 'velma: Mr. Hugh. You may take the rocket. The bubbles stay.', label: 'Retrieve the rocket from the Duchess\'s bath' },
    { talk: 'wrench', say: 'side_wrench_done', label: 'Return the rockets to Dr. Wrench' },
  ], reward: { gold: 1000, flag: 'a4_wrench_discount' } });

D('side_tapes_offer', 'archivist', `
npc: Twelve Swarm Tapes are loose in this city. The original broadcasts. Fans stole them, cults worship them.
npc: Bring them all back and I'll... well. I'll have the only complete box set. You'll have my gratitude.`);
D('side_tapes_done', 'archivist', `
npc(happy): All twelve! The Consuming: The Complete Box Set!
npc(worried): Hugh. Episode twelve. It mentions you. By name. Was that in the original broadcast?
hugh(worried): ...I'd rather not talk about episode twelve.`);
M({ id: 'mod_side_tapes', age: 4, giver: 'archivist', title: 'The Consuming: Complete Box Set', desc: 'Find all twelve Swarm Tapes hidden around Metroburg.', offer: 'side_tapes_offer',
  steps: [
    { flag: 'a4_tapes_all', label: 'Find the twelve Swarm Tapes around Metroburg' },
    { talk: 'archivist', say: 'side_tapes_done', label: 'Return the box set to the archivist' },
  ], reward: { gold: 1500, oil: 10, flag: 'a4_boxset' } });
bus.on('a4:tape', ({ n }) => { if (n >= 12) G.flag('a4_tapes_all', true); });

D('side_jingle_offer', 'chet', `
npc: Hugh, Helpful Industries needs a jingle! Every company has one! "Helpful! It's in the NAME!"
npc: Three street musicians. One plays the tuba, one plays the spoons, one plays... I think it's a cat.
hugh(happy): I'll round them up!`);
D('side_jingle_done', 'chet', `
npc: Ready? And... one, two...
narr: Tuba. Spoons. Cat. "♪ Hel-pful In-dus-tries! We're help-ful! Please do not be a-larmed! ♪"
hugh(love): It's perfect.
npc(worried): The cat's agent wants royalties.`);
M({ id: 'mod_side_jingle', age: 4, giver: 'chet', requires: 'mod_ratings_week', title: 'The Jingle', desc: 'Round up three street musicians to record Helpful Industries\' jingle.', offer: 'side_jingle_offer',
  steps: [
    { interact: 'tuba', sprite: 'scroll', region: 'metroburg', anchor: 'velvet', offset: { x: 90, y: 40 }, verb: 'Hire the tuba player', spawn: [['mobster', 3]], say: 'hugh(happy): The tuba player! He was playing a mob bar. The mob objects to losing him.', label: 'Find the tuba player (mob bar)' },
    { interact: 'spoons', sprite: 'scroll', region: 'metroburg', anchor: 'del_2', verb: 'Hire the spoons player', say: 'hugh(happy): Spoons! He\'s very good. He\'s also very loud.', label: 'Find the spoons player' },
    { interact: 'cat', sprite: 'scroll', region: 'metroburg', anchor: 'town', offset: { x: -110, y: 80 }, verb: 'Hire... the cat', say: 'hugh(thinking): The cat plays one note. It is the correct note.', label: 'Find the third musician (a cat)' },
    { talk: 'chet', say: 'side_jingle_done', label: 'Record the jingle at the studio' },
  ], reward: { gold: 700, flag: 'a4_jingle' } });

// ------------------------------------------------------------------ act tracking for loaded saves
bus.on('region:entered', () => { const s = G.state; if (!s || s.age !== 4) return; const a = S4(); if (s.flags.mod_act3) a.act = Math.max(a.act || 1, 3); else if (s.flags.mod_act2) a.act = Math.max(a.act || 1, 2); });
bus.on('boss:defeated', ({ id }) => { if (id === 'general_tantrum') setTimeout(() => { try { R.storyApi?.refreshNPCs?.(G.scene); } catch (e) {} }, 1500); });
export { setAct };
