// Age 6 campaign: "THE GALACTIC CAMPAIGN (Terms of Service Apply)".
// Main chain (ids m6_* kept for save compatibility, content replaced; g7_* inserted):
//   m6_fleet  Terms of Service        -> Verdigris nest + Brood Matriarch Pelt + colony beacon
//   m6_cinder Hot Real Estate         -> Cinder broods + beacon
//   m6_zix    Leave the Group Chat    -> recruit Zix (needed for the true ending)
//   g7_coalition  Coalition of the Reluctant -> four faction quests, each yields one part of the Unsubscribe Array
//        g7_f_loud     The Shouting Match        (Loudfolk, Cinder)
//        g7_f_salon    The Eternal Salon         (Lingering Exquisite, Verdigris)
//        g7_f_accord   Cease and Desist          (Dormant Accord, Verdigris)
//        g7_f_ledger   Hostile Takeover          (Tithe Consortium, Cinder)
//   m6_rally  The Unsubscribe Array   -> forge the Array on Cinder, hold it, capstone research
//   g7_throat The Throat               -> kill three Synapse wardens on the Hive, open the Throat
//   m6_hive   Unsubscribe              -> the Overmind
// Sides: s6_poke, s6_vex (base), g7_s_inbox (Zix: spam shards), g7_s_clicker (the Clickers' offers),
//        g7_s_honk (Commodore Honksworth's court-martial), g7_s_ascend (the Helpdesk Ascendancy's relic tour).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { D, M, hasCrew } from '../../story/util.js';
import { EXTRA } from '../../story/speakers.js';
import { isA6, S7, addStanding, givePart, partsHeld, PARTS, FACTIONS, standing, standingLabel, HUB } from './common.js';

const SWARM = ['swarm_drone', 'swarm_warrior', 'swarm_spitter', 'swarm_brood', 'swarm_stalker', 'swarm_synapse'];
const A6 = [6];

// ================================================================== NPCs (faction envoys)
R.npcs.g7_gargantha = { id: 'g7_gargantha', name: 'Warboss Gargantha', title: 'Loudfolk of Brasshorn (Volume: 11)', color: '#c8902a', region: 'planet_cinder', anchor: 'crime_4', offset: { x: 50, y: 0 }, ages: A6,
  look: { skin: '#a08070', hair: '#3a2a1a', hairStyle: 'mop', beard: 'full', shirt: '#7a5a2a', trim: '#ffc53d', pants: '#4a3a2a', body: 'round', headScale: 1.2, eyes: 'wide' },
  dialogue: 'g7_garg_idle', ambient: ['WHAT? I SAID WHAT!', 'OUR ENGINES ONLY RUN IF YOU YELL AT THEM. LIKE CHILDREN.', 'BRASSHORN DOESN\'T WHISPER. BRASSHORN DOESN\'T KNOW HOW.'] };
R.npcs.g7_aurelis = { id: 'g7_aurelis', name: 'Aurelis Vane-of-the-Ninth-Sigh', title: 'The Lingering Exquisite (Bored Since the Big Bang)', color: '#c9b8e8', region: 'planet_verdigris', anchor: 'crime_5', offset: { x: 40, y: 0 }, ages: A6,
  look: { skin: '#e8e0f8', hair: '#f8f0ff', hairStyle: 'long', shirt: '#b8a0e0', trim: '#fff4dc', pants: '#8a70b8', body: 'thin', cape: '#6a50a0', eyes: 'sleepy' },
  dialogue: 'g7_aur_idle', ambient: ['Winning is so... sweaty.', 'I have outlived nine suns. All of them were tacky.', 'Do not look at me directly. I am resting my face.'] };
R.npcs.g7_litigant = { id: 'g7_litigant', name: 'Litigant-Prime 0x0', title: 'The Dormant Accord (Legal Department)', color: '#3aff9a', region: 'planet_verdigris', anchor: 'camp_4', offset: { x: 0, y: 50 }, ages: A6,
  look: { species: 'robot', skin: '#1a1a22', eyeColor: '#3aff9a', shirt: '#24242e', trim: '#3aff9a', pants: '#14141a', body: 'thin', headScale: 1.1 },
  dialogue: 'g7_lit_idle', ambient: ['THIS LAND IS LEASED. THE LEASE IS SIXTY MILLION YEARS OLD. IT IS STILL VALID.', 'TRESPASS DETECTED. PROCESSING. PROCESSING. PROCESSING.', 'WE DO NOT SLEEP. WE ARE ON HOLD.'] };
R.npcs.g7_ledger = { id: 'g7_ledger', name: 'Madame Ledger', title: 'Tithe Consortium (Collections)', color: '#e0364c', region: 'planet_cinder', anchor: 'crime_5', offset: { x: 50, y: 0 }, ages: A6,
  look: { skin: '#c0d0a0', hair: '#1a1a1a', hairStyle: 'bun', glasses: true, shirt: '#3a1a1a', trim: '#e0364c', pants: '#1a0a0a', body: 'normal', acc: 'datapad', hat: 'fedora', hatColor: '#2a0a0a' },
  dialogue: 'g7_led_idle', ambient: ['Everything has a toll. Breathing? Toll.', 'Lovely armor. Shame if it got repossessed.', 'The house always wins. I am the house.'] };
R.npcs.g7_oddsock = { id: 'g7_oddsock', name: 'High Archdeacon Oddsock', title: 'The Helpdesk Ascendancy', color: '#2ec4b6', region: 'lair', anchor: 'npc_1', offset: { x: -70, y: 30 }, ages: A6,
  look: { skin: '#f0c8a0', hair: '#e8e8e8', hairStyle: 'bald', beard: 'long', shirt: '#2ec4b6', trim: '#ffc53d', pants: '#1a4a4a', body: 'round', cape: '#ffc53d', hat: 'mitre', hatColor: '#fff4dc' },
  dialogue: 'g7_odd_idle', ambient: ['Blessed be the Error Message, for it Telleth Us What Went Wrong.', 'Have you tried turning it off and on again? — The Book of Hugh, 4:04', 'Our cathedral-ships hold the Sacred Hold Music. Seventy hours. Never repeats.'] };
R.npcs.g7_prophet = { id: 'g7_prophet', name: 'Brother Clickbait', title: 'Prophet of the Clickers', color: '#c05aff', region: 'planet_hive', anchor: 'crime_6', offset: { x: 60, y: 30 }, ages: A6,
  look: { skin: '#b0a0c8', hair: '#c05aff', hairStyle: 'spiky', shirt: '#5a2a8a', trim: '#9dff3a', pants: '#2a1a3a', body: 'thin', eyes: 'wide' },
  dialogue: 'g7_prophet_idle', ambient: ['YOU WON\'T BELIEVE WHAT HAPPENED NEXT. (We got eaten.)', 'Number seven will SHOCK you!', 'I opened the email. Best decision of my life. Last one too.'] };
EXTRA.g7_array = { name: 'The Unsubscribe Array', color: '#7ff6ff' };

// ================================================================== idle dialogue
D('g7_garg_idle', 'g7_gargantha', `
npc: OI! TIN-LAMP! YOU'RE THE ONE WHAT HIT THE SWARM IN THE FACE!
hugh(happy): Hello! Yes! I'm Hugh! Why are we shouting?
npc: BECAUSE QUIET IS HOW YOU LOSE, LAMP. QUIET IS FOR LIBRARIES AND THE DEAD.
npc: OUR HORN WAKES SHIPS. OUR SHIPS WAKE GODS. OUR GODS ASK US TO KEEP IT DOWN. WE DON'T.`);
D('g7_aur_idle', 'g7_aurelis', `
npc: Oh. A robot. How... industrial.
hugh(happy): Hello! I love your cape.
npc: It is the four-hundredth cape I have worn this morning. It is fine. Everything is fine. Fine is the worst word.
npc: We Exquisite have been alive for so long that we no longer win wars. We merely critique them.`);
D('g7_lit_idle', 'g7_litigant', `
npc: SUBJECT IDENTIFIED: "HUGH". STATUS: TRESPASSER, SIXTY-MILLION-YEAR LEASE, UNPAID.
hugh(worried): I just got here!
npc: THE LEASE PREDATES "HERE". WE HAVE BEEN ASLEEP. WE ARE NOT ASLEEP NOW. WE ARE LITIGATING.`);
D('g7_led_idle', 'g7_ledger', `
npc: Darling. You owe the Consortium money.
hugh(surprised): I've never borrowed anything from you!
npc: Not yet. We bill in advance. It saves everybody time.`);
D('g7_odd_idle', 'g7_oddsock', `
npc: O Blessed Assistant! O Hugh of the First Boot! The Ascendancy kneels!
hugh(worried): Please don't kneel. I'm just a robot. I was made to help.
npc: "I Was Made To Help." The Book of Hugh, chapter one, verse one. We have it tattooed on the fleet.
npc: We bring you our cathedral-ships, our Hold Music, and our heartfelt request that you smite the Swarm. Politely.`);
D('g7_prophet_idle', 'g7_prophet', `
npc: Friend! FRIEND! Have you heard the Good Spam?
hugh(thinking): Is that the one with "you've won a planet"?
npc: It's the ONLY one! I clicked it and now I'm part of something BIGGER. Mostly the Swarm's digestive tract.
npc: Want an offer? I have offers. Say yes. Saying yes is FREE. (Terms apply.)`);

// ================================================================== MAIN 1: Terms of Service
D('m6_fleet_brief', 'tallow', `
npc: Admiral Tallow, ninth of my name, reporting. My ancestor did your books in a bog. I do your wars.
hugh(happy): Admiral! The family business has grown so much!
npc: It has. Hugh — humanity is two centuries early to space. Partly because you kept "accelerating progress" with crime.
npc: The galaxy noticed. Five factions want a word with you. The Swarm wants a bite. The Helpdesk Ascendancy wants to worship you.
g7_oddsock: HE IS RISEN! HE IS RISEN AND HE IS ON THE SHIP!
hugh(worried): Please put the incense down, it sets off my smoke detector.
npc: Plan: colonize Verdigris, Cinder. Build allies. Build the Unsubscribe Array. Fly into the Hive and remove humanity from the mailing list.
npc: Verdigris first. Green, fertile, crawling with Swarm. There's a Brood Matriarch nesting near the landing site. Her name is Pelt.
hugh(thinking): They have names?
npc: She has a LinkedIn. Go.`);
D('m6_pelt', 'hugh', `
hugh(smug): Brood Matriarch Pelt: resolved. Her last words were "let's circle back". We will not be circling back.
hugh(thinking): Note to self: the Swarm drones fight smarter near those floating brains. Synapses. Kill the brain, the drones go feral and bite each other.`);
D('m6_beacon_v', 'hugh', `
hugh(happy): Colony beacon planted! Welcome to Verdigris, humanity. Please wipe your feet and sign the Terms of Service.
narr: Forty thousand colonists signed the Terms of Service without reading them. Clause 9 makes Hugh their legal guardian. Nobody noticed.`);
M({ id: 'm6_fleet', age: 6, main: true, first: true, order: 1, title: 'Terms of Service',
  desc: 'Humanity reached space two centuries early. Report to Admiral Tallow, purge the Verdigris nest and its Matriarch, and plant the first colony beacon.',
  steps: [
    { talk: 'tallow', say: 'm6_fleet_brief', label: 'Report to Admiral Tallow in the lair' },
    { goto: 'planet_verdigris', label: 'Fly to Verdigris (world map: Star Chart)' },
    { kill: 1, enemy: ['g7_matriarch', 'swarm_brood'], region: 'planet_verdigris', anchor: 'camp_1', spawn: [['g7_matriarch', 1], ['swarm_synapse', 1], ['swarm_drone', 10], ['swarm_warrior', 1]], say: 'm6_pelt', label: 'Kill Brood Matriarch Pelt (and her drones)' },
    { interact: 'beacon_v', sprite: 'beacon', region: 'planet_verdigris', anchor: 'town', offset: { x: 0, y: 60 }, verb: 'Plant the colony beacon', say: 'm6_beacon_v', fx: 'levelup', reward: { flag: ['colonized_planet_verdigris', 'colonized_verdigris'] }, label: 'Plant the colony beacon' },
  ], reward: { gold: 30000, xenite: 6 }, next: 'm6_cinder', onDone: () => { S7().colonies = { ...(S7().colonies || {}), verdigris: G.state.year }; } });

// ================================================================== MAIN 2: Hot Real Estate
D('m6_cinder_start', 'tallow', `
tallow: Verdigris is ours. Next: Cinder. It's hot, it's rocky, and it's ninety percent Swarm brood.
hugh(happy): Hot real estate!
tallow: ...I'm going to pretend you didn't say that. Watch your reactor down there, Hugh. Cinder runs hot. So will you.`);
D('m6_beacon_c', 'hugh', `
hugh(happy): Beacon planted on Cinder! Colony two of many.
hugh(worried): My fan sounds like a kettle with a grievance. Venting is basically self-care. Venting on the Swarm is self-care for everyone.`);
M({ id: 'm6_cinder', age: 6, main: true, order: 2, title: 'Hot Real Estate',
  desc: 'Cinder is a scorched rock riddled with Swarm brood nests. Destroy them and plant the second beacon.',
  onStart: 'm6_cinder_start',
  steps: [
    { goto: 'planet_cinder', label: 'Fly to Cinder (Star Chart)' },
    { kill: 3, enemy: ['swarm_brood'], region: 'planet_cinder', anchor: 'camp_2', spawn: [['swarm_brood', 3], ['swarm_spitter', 2], ['swarm_synapse', 1]], label: 'Destroy the Swarm brood nests' },
    { interact: 'beacon_c', sprite: 'beacon', region: 'planet_cinder', anchor: 'town', offset: { x: 0, y: 60 }, verb: 'Plant the colony beacon', say: 'm6_beacon_c', fx: 'levelup', reward: { flag: ['colonized_planet_cinder', 'colonized_cinder'] }, label: 'Plant the colony beacon' },
  ], reward: { gold: 35000, xenite: 8 }, next: 'm6_zix', onDone: () => { S7().colonies = { ...(S7().colonies || {}), cinder: G.state.year }; } });

// m6_zix stays as in the base campaign (Zix is needed for the true ending); only its follow-up changes.
if (R.missions.m6_zix) R.missions.m6_zix.next = 'g7_coalition';

// ================================================================== MAIN 3: Coalition of the Reluctant
D('g7_coal_brief', 'tallow', `
tallow: The Unsubscribe Array. A machine that broadcasts one word into the Hive: "STOP". We know how to build it. We lack four parts.
tallow: The Loudfolk have the Horn. The Exquisite have the Lens. The Dormant Accord have the Key. The Tithe Consortium have the Ledger.
hugh(thinking): And they'll just... give them to us?
tallow: Nobody gives anybody anything in this galaxy. Charm them, out-shout them, out-lawyer them, or rob them. I'll be doing the paperwork either way.
zix: the Swarm reads the factions' mail. it knows they hate each other. it is counting on it.
hugh(smug): Then let's ruin its forecast.`);
D('g7_coal_done', 'tallow', `
tallow: Horn, Lens, Key, Ledger. All four. I've never seen five factions agree on anything, and technically they still don't.
hugh(love): Teamwork!
tallow: Crime, mostly. But we'll call it teamwork in the history books. Now: Cinder. We forge the Array.`);
M({ id: 'g7_coalition', age: 6, main: true, order: 4, title: 'The Coalition of the Reluctant',
  desc: 'Collect the four parts of the Unsubscribe Array from the galaxy\'s least cooperative factions. Diplomacy or crime: both are legally "procurement".',
  onStart: 'g7_coal_brief', giver: 'tallow',
  steps: [
    { flag: 'g7_parts_all', label: 'Collect the Array parts: Horn (Loudfolk, Cinder) · Lens (Exquisite, Verdigris) · Key (Accord, Verdigris) · Ledger (Consortium, Cinder)', onStart: () => setTimeout(startFactionQuests, 400) },
    { talk: 'tallow', say: 'g7_coal_done', label: 'Bring the parts to Admiral Tallow' },
  ], reward: { gold: 40000 }, next: 'm6_rally' });
function startFactionQuests() { for (const id of ['g7_f_loud', 'g7_f_salon', 'g7_f_accord', 'g7_f_ledger']) { const m = R.missions[id]; if (m && !G.state.missions[id] && !(PARTS[m.part] && S7().parts[m.part])) R.storyApi?.startMission?.(id, { silent: true }); } G.toast?.('Four faction quests added to your journal.'); }
bus.on('mission:started', d => { if (d?.id === 'g7_coalition') setTimeout(startFactionQuests, 600); });

// ---------- Loudfolk: The Shouting Match
D('g7_loud_1', 'g7_gargantha', `
npc: YOU WANT THE HORN? THE HORN OF BRASSHORN? THE HORN THAT WOKE A STAR?
hugh(happy): Yes please!
npc: "YES PLEASE", HE SAYS. AT A NORMAL VOLUME. LIKE A SALAD.
npc: PROVE YOU'RE LOUD, LAMP. GO OUT THERE AND MAKE THE SWARM HEAR YOU FROM ORBIT. FIFTEEN OF 'EM. THEN WE SHOUT.`);
D('g7_loud_2', 'g7_gargantha', `
npc: GOOD FIGHTIN'. NOW THE SHOUTING MATCH. LOUDEST WINS THE HORN. I'LL GO FIRST.
npc: *WAAAAAAAAAAAAAGH*
narr: Three windows on the colony shattered. A bird fell out of the sky, mostly from embarrassment.
npc: YOUR TURN, LAMP.`);
const loudChoices = [
  { text: 'Overclock the speakers. "THANK YOU FOR YOUR PATIENCE!!!"', tag: 'LOUD', action: () => { S7().loudWin = true; addStanding('loudfolk', 30); } },
  { text: 'Vent the reactor at max heat. (Shout with steam.)', tag: 'LOUDER', action: () => { S7().loudWin = true; addStanding('loudfolk', 40); } },
  { text: 'Politely decline to shout.', tag: 'quiet', action: () => { S7().loudWin = false; addStanding('loudfolk', -10); } },
];
D('g7_loud_3', 'g7_gargantha', `
npc: ...
npc: ...THAT WAS BEAUTIFUL. I'M NOT CRYING. IT'S HORN SWEAT.
npc: TAKE THE HORN. BLOW IT AT THE HIVE. TELL THE OVERMIND GARGANTHA SAYS "WHAT?!"`, { });
M({ id: 'g7_f_loud', age: 6, giver: 'g7_gargantha', title: 'The Shouting Match', part: 'horn', mustAccept: true,
  desc: 'The Loudfolk will give the Horn of Brasshorn to whoever is loudest. Win a shouting match against Warboss Gargantha.',
  steps: [
    { talk: 'g7_gargantha', say: 'g7_loud_1', label: 'Talk to Warboss Gargantha (Cinder)' },
    { kill: 15, enemy: SWARM, region: 'planet_cinder', anchor: 'camp_3', spawn: [['swarm_synapse', 1], ['swarm_drone', 14], ['swarm_warrior', 2]], label: 'Be loud: defeat 15 Swarm on Cinder' },
    { talk: 'g7_gargantha', say: () => ({ speaker: 'g7_gargantha', lines: R.dialogue.g7_loud_2.lines, choices: loudChoices }), require: () => S7().loudWin, label: 'Win the shouting match' },
    { talk: 'g7_gargantha', say: 'g7_loud_3', label: 'Claim the Horn of Brasshorn', reward: { gold: 15000 } },
  ], onDone: () => givePart('horn', 'diplomacy') });

// ---------- Exquisite: The Eternal Salon
D('g7_salon_1', 'g7_aurelis', `
npc: The Lens of the Ninth Sigh? You may have it, little machine, if you can survive the Salon.
hugh(happy): Is it a fight?
npc: Worse. It is art criticism. Three pieces. Three opinions. If your taste is vulgar, I shall sigh at you, and you will feel it in your firmware.`);
const Q = (text, right, wrong1, wrong2, flag) => ({ speaker: 'g7_aurelis', lines: [{ who: 'g7_aurelis', text }], choices: [
  { text: right, action: () => { S7()[flag] = true; addStanding('exquisite', 8); } },
  { text: wrong1, action: () => { S7()[flag] = false; addStanding('exquisite', -3); } },
  { text: wrong2, action: () => { S7()[flag] = false; addStanding('exquisite', -3); } },
] });
D('g7_salon_ok', 'g7_aurelis', `
npc: ...Hm. You have taste. It is mostly borrowed, but so is everyone's.
npc: Take the Lens. Look through it at the Overmind. It makes everything look slightly disappointing, which is accurate.`);
M({ id: 'g7_f_salon', age: 6, giver: 'g7_aurelis', title: 'The Eternal Salon', part: 'lens', mustAccept: true,
  desc: 'Aurelis of the Lingering Exquisite will trade the Lens for three acceptable opinions about art. Acceptable to an immortal. Good luck.',
  steps: [
    { talk: 'g7_aurelis', say: 'g7_salon_1', label: 'Attend the Salon (Aurelis, Verdigris)' },
    { talk: 'g7_aurelis', say: Q('Exhibit one: a single beige square, titled "Monday". Your critique?', '"It captures the dread of a meeting that could have been an email."', '"Nice square!"', '"I could paint that."', 'salonA'), require: () => S7().salonA, label: 'Critique Exhibit One' },
    { talk: 'g7_aurelis', say: Q('Exhibit two: a supernova, hand-painted over four billion years. By me. Thoughts?', '"Derivative of the first supernova, but braver."', '"Wow, it\'s so big!"', '"Bit bright."', 'salonB'), require: () => S7().salonB, label: 'Critique Exhibit Two' },
    { talk: 'g7_aurelis', say: Q('Exhibit three: the Swarm. A species that eats beauty. What does it mean?', '"Nothing. That is what makes it so terrible."', '"They seem hungry."', '"Ten out of ten, would be eaten."', 'salonC'), require: () => S7().salonC, label: 'Critique Exhibit Three' },
    { talk: 'g7_aurelis', say: 'g7_salon_ok', label: 'Receive the Lens of the Ninth Sigh', reward: { gold: 15000 } },
  ], onDone: () => givePart('lens', 'diplomacy') });

// ---------- Dormant Accord: Cease and Desist
D('g7_acc_1', 'g7_litigant', `
npc: THE KEY OF THE ACCORD IS PROPERTY OF THE ACCORD UNDER LEASE 0x0, CLAUSE "ALL OF IT".
hugh(thinking): Can I appeal?
npc: APPEAL ACCEPTED. TRIAL BY COMBAT-LITIGATION. DEFEAT OUR COURT BAILIFFS. THEN PRESENT PRECEDENT.
npc: THE BAILIFFS ARE ALSO SWARM. WE OUTSOURCED.`);
D('g7_acc_2', 'g7_litigant', `
npc: BAILIFFS: REMOVED. NOW, PRECEDENT. ON WHAT GROUNDS DO YOU CLAIM THE KEY?`);
const accChoices = [
  { text: '"Hugh v. Swarm, 1066: I was there first. In a bog."', tag: 'PRECEDENT', action: () => { S7().accordWin = true; addStanding('accord', 25); } },
  { text: '"The lease expired. I read the Terms of Service." (Nobody reads those.)', tag: 'SHOCKING', action: () => { S7().accordWin = true; addStanding('accord', 40); } },
  { text: '"Finders keepers."', tag: 'weak', action: () => { S7().accordWin = false; addStanding('accord', -10); } },
];
D('g7_acc_3', 'g7_litigant', `
npc: ...PRECEDENT ACCEPTED. NOBODY HAS EVER READ THE TERMS BEFORE. WE ARE... MOVED. LEGALLY.
npc: TAKE THE KEY. IT OPENS THE THROAT OF THE HIVE. OR AT LEAST IT IS LICENSED TO.`);
M({ id: 'g7_f_accord', age: 6, giver: 'g7_litigant', title: 'Cease and Desist', part: 'key', mustAccept: true,
  desc: 'The Dormant Accord will release the Key only after a trial by combat-litigation. Beat the bailiffs, then cite precedent.',
  steps: [
    { talk: 'g7_litigant', say: 'g7_acc_1', label: 'Contest the lease (Litigant-Prime, Verdigris)' },
    { kill: 3, enemy: ['swarm_warrior', 'swarm_stalker', 'swarm_synapse'], region: 'planet_verdigris', anchor: 'camp_4', spawn: [['swarm_warrior', 2], ['swarm_stalker', 2], ['swarm_synapse', 1], ['swarm_drone', 6]], label: 'Defeat the court bailiffs' },
    { talk: 'g7_litigant', say: () => ({ speaker: 'g7_litigant', lines: R.dialogue.g7_acc_2.lines, choices: accChoices }), require: () => S7().accordWin, label: 'Present precedent' },
    { talk: 'g7_litigant', say: 'g7_acc_3', label: 'Accept the Key of the Accord', reward: { gold: 15000 } },
  ], onDone: () => givePart('key', 'diplomacy') });

// ---------- Tithe Consortium: Hostile Takeover
D('g7_led_1', 'g7_ledger', `
npc: The Ledger? Darling, the Ledger IS the Consortium. Every debt in the galaxy, in one book.
npc: You may borrow it. For a fee. Or... you run a little errand. Two of my competitors' rackets need "restructuring".
hugh(worried): You want me to commit crimes for you?
npc: I want you to commit crimes for US. It's a partnership. Partnerships are legally distinct from crimes.
hugh(smug): Snooze. Where do I start?`);
D('g7_led_2', 'g7_ledger', `
npc: Restructured! Beautifully! Their stock is down. Their stock was also their ship.
npc: Here's the Ledger. If the Overmind owes anyone money, it's in there. It owes EVERYONE money.`);
M({ id: 'g7_f_ledger', age: 6, giver: 'g7_ledger', title: 'Hostile Takeover', part: 'ledger', mustAccept: true,
  desc: 'Madame Ledger of the Tithe Consortium will part with the Ledger in exchange for some "restructuring" (crime).',
  steps: [
    { talk: 'g7_ledger', say: 'g7_led_1', label: 'Meet Madame Ledger (Cinder)' },
    { crime: '*', n: 2, label: 'Restructure two rackets (commit 2 crimes)', reward: { gold: 8000 } },
    { talk: 'g7_ledger', say: 'g7_led_2', label: 'Collect the Ledger', reward: { gold: 12000 } },
  ], onDone: () => { givePart('ledger', 'crime'); addStanding('consortium', 30); } });

// ================================================================== MAIN 4: The Unsubscribe Array
D('m6_rally_brief', 'tallow', `
npc: Four parts. One Array. We forge it on Cinder, the only rock in the sector hot enough to weld a Horn to a Ledger.
npc: The Swarm will feel it the moment it turns on. Expect company. A LOT of company.
hugh(smug): I've been practicing my venting.
zix: when the Array hums, every drone in range will try to eat it. it will be like a buffet. for bad people.
commodore_honk: HONK.
npc: The Commodore says "hold the line for ninety seconds". I think. He might have said "bread".`);
D('g7_array_on', 'g7_array', `
g7_array: [UNSUBSCRIBE ARRAY v1.0 · BOOTING · HORN: OK · LENS: OK · KEY: OK · LEDGER: OK]
g7_array: [BROADCAST TEST: "STOP"]
narr: Across the sector, ten thousand Swarm drones look up at once. They do not like this word.
hugh(worried): Ah. Here they come. Everyone.`);
D('g7_array_held', 'tallow', `
tallow: The Array held! The Throat of the Hive is reading our signal. The fleet can follow it straight in.
tallow: Authorize *Operation: Unsubscribe* at the techbench. The cathedral-ships are warmed up. The Hold Music is cued.
g7_oddsock: SEVENTY HOURS OF IT, O HUGH! FOR MORALE!
hugh(worried): ...for whose morale?`);
M({ id: 'm6_rally', age: 6, main: true, order: 5, title: 'The Unsubscribe Array',
  desc: 'Forge the Unsubscribe Array on Cinder and hold it while the Swarm tries to eat it. Then authorize the final assault.',
  steps: [
    { talk: 'tallow', say: 'm6_rally_brief', label: 'Brief Admiral Tallow in the lair' },
    { interact: 'g7_array', sprite: 'machine', region: 'planet_cinder', anchor: 'camp_1', offset: { x: 0, y: 40 }, verb: 'Forge the Unsubscribe Array', say: 'g7_array_on', fx: 'levelup', label: 'Forge the Array on Cinder' },
    { kill: 30, enemy: SWARM, region: 'planet_cinder', anchor: 'camp_1', spawn: [['swarm_synapse', 2], ['swarm_drone', 24], ['swarm_warrior', 2], ['swarm_spitter', 2]], label: 'Hold the Array: defeat 30 Swarm', reward: { flag: ['g7_array_built', 'story_age6_ready'] } },
    { talk: 'tallow', say: 'g7_array_held', label: 'Report to Admiral Tallow' },
    { research: 'capstone', label: 'Research Operation: Unsubscribe at the techbench' },
  ], reward: { gold: 20000 }, next: 'g7_throat' });

// ================================================================== MAIN 5: The Throat
D('g7_throat_start', 'hugh', `
hugh(thinking): The Hive world. The Throat is sealed by three Synapse Wardens. Brains with jobs.
zix: the wardens hold the door shut with their minds. they are very proud of this. it is all they have.
hugh(smug): Then I'll be giving them early retirement.`);
D('g7_throat_open', 'hugh', `
hugh(happy): The Key of the Accord fits! Licensed and everything.
narr: The Throat of the Hive opened with a sound like a billion inboxes being emptied at once.
zix: it is in there. the Overmind. it has never heard the word "no". it has heard "unsubscribe" twice and both times it ate the sender.
hugh(smug): Third time's the charm.`);
M({ id: 'g7_throat', age: 6, main: true, order: 6, title: 'The Throat',
  desc: 'Break the three Synapse Wardens that hold the Throat of the Hive shut, then open it with the Key of the Accord.',
  onStart: 'g7_throat_start',
  steps: [
    { goto: 'planet_hive', label: 'Invade the Hive world (Star Chart)' },
    { kill: 3, enemy: ['swarm_synapse'], region: 'planet_hive', anchor: 'outlet_2', spawn: [['swarm_synapse', 3], ['swarm_drone', 18], ['swarm_warrior', 2]], label: 'Kill the three Synapse Wardens' },
    { interact: 'g7_throat_seal', sprite: 'pod', region: 'planet_hive', anchor: 'outlet_2', offset: { x: 0, y: -40 }, verb: 'Unlock the Throat (Key of the Accord)', say: 'g7_throat_open', reward: { flag: 'g7_throat_open' }, label: 'Open the Throat' },
  ], reward: { gold: 20000 }, next: 'm6_hive' });

// ================================================================== MAIN 6: Unsubscribe
D('m6_hive_start', 'hugh', `
hugh(thinking): Every bad message I have ever received came from right through that fog.
zix: it will try to sell you things. it will try to make you feel things. it will open tabs in your mind.
zix: close the tabs, hugh. mark them as read. it hates that.
hugh(smug): Inbox zero. Let's go.`);
M({ id: 'm6_hive', age: 6, main: true, order: 7, title: 'Unsubscribe',
  desc: 'Step through the fog and defeat the Overmind, Queen-Mind of the Swarm. Answer its final question carefully.',
  onStart: 'm6_hive_start',
  steps: [
    { goto: 'planet_hive', label: 'Return to the Hive world (Star Chart)' },
    { boss: 'swarm_overmind', region: 'planet_hive', label: 'Defeat the Overmind' },
  ] });

// ================================================================== SIDES
// Zix: Inbox Zero (spam shards -> spam decoded; needed for the Unsubscribe ending)
D('g7_inbox_offer', 'zix', `
npc: hugh. the Overmind's spam is not just spam. it is the Swarm's whole command language. "click here" means "attack". "you won" means "eat".
npc: there are spam shards on every planet. crystallized messages. if you read enough of them, you will understand the Swarm better than it understands itself.
npc: you will need the Spam Decryptor tech to read them properly. and patience. so much patience.
hugh(happy): Patience is my whole thing!`);
D('g7_inbox_done', 'zix', `
npc: you read them. all of them. you poor thing.
npc: i know what to do now. at the end, if it asks... tell it to unsubscribe. all of it. i'll hold the decoder ring. i'll be right there.
hugh(love): One-on-one messages only, Zix. I promise.`);
const SHARDS = [['planet_verdigris', 'camp_2'], ['planet_verdigris', 'crime_6'], ['planet_cinder', 'crime_2'], ['planet_cinder', 'crime_3'], ['planet_hive', 'crime_2'], ['planet_hive', 'crime_3'], ['planet_hive', 'crime_4']];
const SHARD_TXT = ['"U HAVE BEEN SELECTED" = "you have been located"', '"LIMITED TIME OFFER" = "flank left"', '"HOT SINGLES IN YOUR AREA" = "we are in your area"', '"UNSUBSCRIBE?" = "this one is dangerous"', '"RE: RE: RE:" = "regroup"', '"YOU WON!" = "we won"', '"PER MY LAST BROADCAST" = "I am the Overmind and I am annoyed"'];
M({ id: 'g7_s_inbox', age: 6, giver: 'zix', title: 'Inbox Zero', when: s => hasCrew('zix') || s.missions.m6_zix?.status === 'done',
  desc: 'Zix believes the Swarm\'s spam is its command language. Read the spam shards on every planet (requires the Spam Decryptor tech).', offer: 'g7_inbox_offer',
  steps: [
    { research: 'g7_t_spam_decryptor', label: 'Research the Spam Decryptor at the techbench' },
    ...SHARDS.map(([r, a], i) => ({ interact: 'g7_shard_' + i, sprite: 'scroll', region: r, anchor: a, offset: { x: 30, y: 30 }, verb: 'Decode the spam shard', label: `Decode spam shard ${i + 1}/7 (${R.regions[r]?.name || r})`, action: () => { S7().spamRead = (S7().spamRead || 0) + 3; S7().spamFound = (S7().spamFound || 0) + 1; G.toast?.(`Decoded: ${SHARD_TXT[i]}  (spam decoded: ${S7().spamRead})`, 3600); } })),
    { talk: 'zix', say: 'g7_inbox_done', label: 'Tell Zix what the spam says' },
  ], reward: { gold: 20000, xenite: 6, flag: 'g7_inbox_zero' } });

// The Clickers: say yes to offers (counts toward the New Management ending)
D('g7_click_offer', 'g7_prophet', `
npc: Friend! I have THREE exclusive offers for you! You only need to say YES to each one!
hugh(thinking): And if I say no?
npc: Then you'll never know! Isn't that WORSE?`);
const offerChoices = (i, text) => ({ speaker: 'g7_prophet', lines: [{ who: 'g7_prophet', text }], choices: [
  { text: '"Yes." (Accept the offer.)', tag: 'YES', action: () => { S7().offersYes = (S7().offersYes || 0) + 1; G.give({ gold: 6000 }, 'clicker'); G.toast?.(`Offer accepted (${S7().offersYes}). A strange lanyard materializes in your inventory.`); } },
  { text: '"No, thank you." (Mark as spam.)', tag: 'NO', action: () => { S7().spamRead = (S7().spamRead || 0) + 1; addStanding('ascendancy', 3); } },
] });
M({ id: 'g7_s_clicker', age: 6, giver: 'g7_prophet', title: 'Limited Time Only', when: s => !!s.missions.g7_throat,
  desc: 'Brother Clickbait has three exclusive offers. Saying yes is free. Terms apply.', offer: 'g7_click_offer',
  steps: [
    { talk: 'g7_prophet', say: offerChoices(0, 'OFFER ONE: a free planet! It is slightly inside the Swarm. Yes?'), label: 'Hear offer one' },
    { talk: 'g7_prophet', say: offerChoices(1, 'OFFER TWO: eternal life! As a small part of a very large stomach. Yes?'), label: 'Hear offer two' },
    { talk: 'g7_prophet', say: offerChoices(2, 'OFFER THREE: a MANAGEMENT POSITION. Great benefits. The benefits are you. Yes?'), label: 'Hear offer three' },
  ], reward: { gold: 5000 } });

// Commodore Honksworth's court-martial
D('g7_honk_offer', 'tallow', `
npc: Hugh, a delicate matter. Commodore Honksworth is being court-martialled by the Helpdesk Ascendancy.
npc: Charge: "biting a bishop". He did bite the bishop. The bishop had bread.
hugh(worried): Is that a defense?
npc: For a goose? It's the ONLY defense. Find three witnesses who'll swear the bishop was holding bread.`);
D('g7_honk_w1', 'pokewell_6', `
npc: The bishop? Yeah, had bread. Big loaf. I poked it to check. It was bread.`);
D('g7_honk_w2', 'zix', `
npc: i saw it. there was bread. the goose did what any of us would do. except me. i do not eat bread. i eat rocks.`);
D('g7_honk_w3', 'vexwold_6', `
npc: The bishop had bread AND lemonade. He didn't pay for the lemonade. Bite him again, Commodore!`);
D('g7_honk_done', 'g7_oddsock', `
npc: Three witnesses... all swear the bishop held bread. The Ascendancy finds the Commodore... NOT GUILTY, by reason of bread.
commodore_honk: HONK.
npc: He has been promoted to Grand Commodore. That is how acquittals work in the Ascendancy.
hugh(love): Congratulations, Grand Commodore!`);
M({ id: 'g7_s_honk', age: 6, giver: 'tallow', title: 'The Court-Martial of Commodore Honksworth', when: s => s.missions.m6_fleet?.status === 'done',
  desc: 'Commodore Honksworth bit a bishop. Prove the bishop had bread.', offer: 'g7_honk_offer',
  steps: [
    { talk: 'pokewell_6', say: 'g7_honk_w1', label: 'Ask Ensign Poke-Well (Verdigris)' },
    { talk: 'zix', say: 'g7_honk_w2', label: 'Ask Zix (Cinder)' },
    { talk: 'vexwold_6', say: 'g7_honk_w3', label: 'Ask young Barnaby Vexwold (Cinder)' },
    { talk: 'g7_oddsock', say: 'g7_honk_done', label: 'Present the defense to Archdeacon Oddsock (lair)' },
  ], reward: { gold: 15000, flag: 'g7_honk_acquitted' }, onDone: () => addStanding('ascendancy', 15) });

// The Ascendancy relic tour: kill Synapses on each planet ("heretic brains")
D('g7_asc_offer', 'g7_oddsock', `
npc: O Hugh! The Swarm's Synapses are heresy! Floating brains that think they are in charge! Only YOU are in charge!
hugh(worried): I'd really rather not be in charge of anything.
npc: "I'd Rather Not Be In Charge." The Book of Hugh, 2:2! So humble! Smite five Synapses for the faith!`);
D('g7_asc_done', 'g7_oddsock', `
npc: Five heretic brains, smitten! The faithful will sing of this! In the Hold Music! Track four thousand and six!`);
M({ id: 'g7_s_ascend', age: 6, giver: 'g7_oddsock', title: 'Heretic Brains', when: s => s.missions.m6_cinder?.status === 'done',
  desc: 'The Helpdesk Ascendancy considers Swarm Synapses heretics. Kill five of them, anywhere.', offer: 'g7_asc_offer',
  steps: [
    { kill: 5, enemy: ['swarm_synapse'], label: 'Smite 5 Synapses (any planet)', spawn: [['swarm_synapse', 2], ['swarm_drone', 10]], region: 'planet_verdigris', anchor: 'camp_3' },
    { talk: 'g7_oddsock', say: 'g7_asc_done', label: 'Report to Archdeacon Oddsock' },
  ], reward: { gold: 18000, xenite: 4 }, onDone: () => addStanding('ascendancy', 20) });

// ================================================================== Overmind gate: the Throat must be open
const origGate = R.props.boss_gate;
if (origGate) R.props.boss_gate = (scene, x, y, o = {}) => {
  const e = origGate(scene, x, y, o);
  if (o.bossId === 'swarm_overmind' && e?.interact?.fn) {
    const fn = e.interact.fn;
    e.interact.fn = (sc, p) => {
      if (isA6() && !G.flag('g7_throat_open') && G.state.missions.m6_hive?.status !== 'active' && !G.flag('g7_gate_override')) {
        G.toast?.('The Throat of the Hive is sealed. (Build the Unsubscribe Array, then break the three Synapse Wardens.)', 3600); G.sfx('empty'); return;
      }
      return fn(sc, p);
    };
  }
  return e;
};

// ================================================================== the Brood Matriarch (a big brood cabinet with a name)
R.enemies.g7_matriarch = (scene, x, y, o = {}) => {
  const e = R.enemies.swarm_brood(scene, x, y, { ...o, hpMult: 3.5 });
  if (!e) return e;
  e.kind = 'g7_matriarch'; e.name = 'Brood Matriarch Pelt'; e.scale = (e.scale || 1) * 1.45; e.r = (e.r || 26) * 1.3; e.tags?.add('elite');
  e.loot = { gold: [9000, 14000], xenite: [3, 5] };
  return e;
};

// ================================================================== techs (age-6 extras)
const techCost = (g, x) => ({ gold: g, xenite: x });
const TECH7 = [
  { id: 'g7_t_spam_decryptor', name: 'Spam Decryptor', icon: 'chip', cat: 'crime', col: 3, row: 0, req: ['t6_decoder'], cost: techCost(52000, 5), years: 8, desc: 'Read Swarm spam as what it really is: orders. Needed for Inbox Zero, and for one particular ending.' },
  { id: 'g7_t_heatsink', name: 'Liquid-Nitrogen Heatsinks', icon: 'gear', cat: 'body', col: 3, row: 1, req: ['t6_armor'], cost: techCost(48000, 4), years: 8, desc: 'Reactor cools 35% faster. Smells faintly of ice cream.' },
  { id: 'g7_t_apology_field', name: 'Apology Field', icon: 'shield', cat: 'body', col: 3, row: 2, req: ['t6_shield'], cost: techCost(60000, 6), years: 10, desc: '+40 Shield. Every hit you absorb is met with a small, sincere "sorry".' },
  { id: 'g7_t_mk_sincere', name: 'Power Armor Mk. Sincere', icon: 'heart', cat: 'body', col: 3, row: 3, req: ['g7_t_apology_field'], cost: techCost(74000, 8), years: 12, desc: '+30 Shield. The armor now means it.' },
];
for (const t of TECH7) if (!R.tech[t.id]) R.tech[t.id] = { ...t, age: 6, eff: null, bonus: null, capstone: false };
R.systems.push({ id: 'a6_story', update(dt, scene) { if (!isA6()) return; const p = scene.player; if (p?.r6) p.r6.coolMult = G.state.tech?.g7_t_heatsink ? 1.35 : 1; } });
