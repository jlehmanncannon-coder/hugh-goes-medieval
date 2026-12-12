// AGE 5: The Space Race (launchpad). HUGH-SA, Major Payload, sabotage, the Rival Rocket.
import { R } from '../core/registry.js';
import { D, M, hasCrew } from './util.js';
import { fenceDialogue } from './a0.js';

R.npcs.pokewell_5 = { id: 'pokewell_5', name: 'Dr. Nova Pokewell', title: 'Planetary Scientist (Prober)', color: '#c8a070', region: 'launchpad', anchor: 'npc_1',
  look: { skin: '#d8a888', hair: '#2a1a1a', hairStyle: 'long', glasses: true, shirt: '#f4f8fa', collar: '#5ac8f0', pants: '#3a4a5a', acc: 'probe', body: 'normal', eyes: 'wide' },
  dialogue: 'nova_idle', ambient: ['Science is just poking things very carefully.', 'My probe will poke the Moon. The family journal demands it.', 'Thousand-year tradition. Now with telemetry.'] };
R.npcs.major_payload = { id: 'major_payload', name: 'Major Payload', title: 'Test Pilot (Grounded)', color: '#e0c060', region: 'launchpad', anchor: 'npc_2', when: s => !hasCrew('major_payload') || s.age === 5,
  look: { skin: '#e8b898', hair: '#c8c8c0', hairStyle: 'slick', hat: 'pilot', hatColor: '#7a5a3a', shirt: '#6a7a4a', badge: true, pants: '#5a6a3a', acc: 'helmet_under', body: 'broad', beard: 'mustache', beardColor: '#d8d8d0', scar: true },
  dialogue: 'payload_idle', ambient: ['Fourteen prototypes. Fourteen crashes. Fourteen lessons.', 'I\'m not grounded, I\'m "between sorties".', 'Did I ever tell you about the time I flew into a mountain? Twice?'] };
R.npcs.okafor = { id: 'okafor', name: 'Flight Director Imani Okafor', title: 'Flight Director, HUGH-SA', color: '#60c0d0', region: 'launchpad', anchor: 'npc_3',
  look: { skin: '#7a4a30', hair: '#1a1a1a', hairStyle: 'curly', hat: 'headset', hatColor: '#3a3a4a', shirt: '#f4f8fa', collar: '#2ec4b6', tie: '#2ec4b6', pants: '#2a3a4a', acc: 'clipboard', body: 'tall', brows: 'thick' },
  dialogue: 'okafor_idle', ambient: ['T-minus whenever we can afford it.', 'Go/no-go for launch? It\'s always "no" until it\'s "go".', 'Our budget comes from crime. I don\'t ask. I fly.'] };
R.npcs.vexwold_5 = { id: 'vexwold_5', name: 'Barnaby Vexwold XIV', title: 'CEO, Vexwold Aerospace', color: '#b87ad8', region: 'launchpad', anchor: 'npc_4', when: s => !s.flags.boss_rival_rocket,
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', beard: 'twirl', shirt: '#2a1a3a', collar: '#ffc53d', pants: '#1a1a2a', acc: 'datapad', body: 'normal', eyes: 'squint', cape: '#5a2a6a' },
  dialogue: 'vex5_idle', ambient: ['Vexwold Aerospace: the sky is our property.', 'The tapestry is in orbit now. Projected onto the Moon.', 'Thirteen generations of grudge. Rocket-powered.'] };
R.npcs.gerald = { id: 'gerald', name: 'Gerald', title: 'Intern (Unpaid, Anxious)', color: '#a0d0a0', region: 'launchpad', anchor: 'npc_5',
  look: { skin: '#f8d8c0', hair: '#c88a3a', hairStyle: 'mop', glasses: true, shirt: '#e8eef2', tie: '#5a8a3a', pants: '#4a4a5a', acc: 'mug', body: 'thin', eyes: 'wide', blush: true },
  dialogue: 'gerald_idle', ambient: ['I\'m doing great. Everything\'s great. Is anything on fire?', 'Coffee? I made coffee. I make all the coffee.', 'I have a degree in astrophysics and I make the coffee.'] };
R.npcs.fence_5 = { id: 'fence_5', name: 'Unit F-3NC3', title: 'Fence (Automated)', color: '#c0a060', region: 'launchpad', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { skin: '#9aa4b0', hairStyle: 'bald', hat: 'antennae', hatColor: '#ff5a6e', shirt: '#6a7a8a', pants: '#4a5a6a', body: 'broad', eyes: 'wide', ears: false },
  dialogue: 'fence_5', ambient: ['BEEP. WARES AVAILABLE. NO QUESTIONS. BEEP.', 'HELLO, FELLOW MACHINE. WANT A DEAL?'] };
fenceDialogue('fence_5', 'fence_5', 'Unit F-3NC3', `
npc: GREETINGS, FELLOW MACHINE. I DETECT THAT YOU ARE ALSO A CRIMINAL.
hugh(happy): Hello! I prefer "independent wealth redistributor".
npc: ACKNOWLEDGED. WOULD YOU LIKE TO SEE MY WARES. THEY ARE STOLEN. BEEP.`);

D('nova_idle', 'pokewell_5', `
npc: You must be the lamp. Hold still. For science. And family.
npc: *poke*
npc: Fascinating. Solid, polite, and roughly a thousand years old. Grandad Ray owes me a drink.
hugh(love): Hello, Dr. Pokewell! Your family is my favorite family.`);
D('payload_idle', 'major_payload', `
npc: Major Payload. Test pilot. Fourteen prototypes. Survived 'em all. Which is more than the prototypes can say.
hugh(happy): That's a lot of experience!
npc: That's a lot of crashing, son. But yeah. Experience.`);
D('okafor_idle', 'okafor', `
npc: Hugh. Our rockets go up, our budget goes up, and the Vexwolds keep trying to knock both down.
hugh(happy): Business as usual, then!`);
D('vex5_idle', 'vexwold_5', `
npc(smug): Hugh. Thirteen generations of my family have hated you. I've made it a corporate value.
hugh(love): You have a mission statement about me?
npc(smug): "Crush the Lamp. Reach Orbit. Synergy."
hugh(happy): That's honestly very concise.`);
D('gerald_idle', 'gerald', `
npc(worried): Hi! Hello! Sorry. I'm Gerald. I'm the intern. Do you need coffee? Everyone needs coffee.
hugh(happy): I don't drink coffee, Gerald, but I appreciate you.
npc(surprised): ...Nobody's ever said that to me before. I'm going to go cry in the fuel depot.`);

// ---------- MAIN 5.1 launch
D('m5_arrive', 'hugh', `
hugh(happy): The launchpad! Rockets, gantries, and a big red button I am not allowed to touch.
hugh(thinking): We need computers, silicon and spacecraft. And to beat the Vexwolds to orbit.
hugh: Flight Director Okafor runs our program. "HUGH-SA". I wanted "Hugh's Space Club". I was outvoted.`);
D('m5_okafor', 'okafor', `
npc: Hugh. Bad news. Our guidance computer is built from vacuum tubes and Gerald's spare change.
npc: We need silicon for proper chips. The Vexwolds bought up all the local supply.
hugh(smug): Bought, you say. With money. That can be... reallocated.
npc: I don't want to know where it comes from.
hugh(happy): That's wise! It comes from crimes.
npc: I SAID I don't want to know.`);
D('m5_okafor_done', 'okafor', `
npc(happy): Silicon! Real chips! The guidance computer can count to a million now. Gerald cried.
hugh(happy): Wonderful! Now we just need a pilot. One who isn't scared of exploding.
npc: There's only one man like that. He's sitting in the bar. He's been sitting in the bar for six years.`);
M({ id: 'm5_launch', age: 5, main: true, first: true, order: 1, title: 'Ground Control, We Have a Racket',
  desc: 'HUGH-SA needs silicon for real computers. Vexwold Aerospace bought all of it. Get some anyway.',
  onStart: 'm5_arrive',
  steps: [
    { goto: 'launchpad', label: 'Travel to the Launchpad' },
    { talk: 'okafor', say: 'm5_okafor', label: 'Report to Flight Director Okafor' },
    { collect: 'silicon', n: 6, label: 'Acquire 6 silicon (by any means)' },
    { talk: 'okafor', say: 'm5_okafor_done', label: 'Deliver the silicon to Okafor' },
  ], reward: { gold: 1500, silicon: 2 }, next: 'm5_payload' });

// ---------- MAIN 5.2 Major Payload
D('m5_payload_meet', 'major_payload', `
npc: You want me to fly? Ha. I've been grounded since prototype fourteen. Flew it through a cathedral.
hugh(thinking): Was it a cathedral-shaped accident?
npc: It was a cathedral-shaped success. The cathedral didn't see it that way.
npc: Vexwold's jetpack boys keep buzzin' my bar. Show me you can handle 'em, and I'll show you I can fly.`);
D('m5_payload_join', 'major_payload', `
npc(happy): Ha! You knocked 'em right out of the sky. Kid, I haven't seen flying like that since... ever.
hugh(happy): I wasn't flying. I was mostly jumping and swinging.
npc: Same thing at my level. Alright. Major Payload, reporting for duty. Where's my rocket?
hugh(love): Welcome to the crew, Major! Please don't fly it into a cathedral.
npc(smug): No promises.`);
M({ id: 'm5_payload', age: 5, main: true, order: 2, title: 'The Right Stuff (Used)',
  desc: 'Major Payload is the best and most-crashed pilot alive. Prove yourself against Vexwold\'s jetpack troopers.',
  steps: [
    { talk: 'major_payload', say: 'm5_payload_meet', label: 'Find Major Payload at the bar' },
    { kill: 4, enemy: ['jetpack_trooper', 'rival_agent', 'security_bot', 'sentry_turret'], region: 'launchpad', anchor: 'camp_1', spawn: [['jetpack_trooper', 4]], label: 'Shoot down Vexwold\'s jetpack troopers' },
    { talk: 'major_payload', say: 'm5_payload_join', label: 'Report to Major Payload' },
  ], reward: { crew: 'major_payload', weapon: 'laser_pistol', gold: 600 }, next: 'm5_sabotage' });

// ---------- MAIN 5.3 sabotage
D('m5_sab_brief', 'okafor', `
npc: Vexwold Aerospace launches tomorrow. If they reach orbit first, they own the sky.
npc: Literally. They've filed paperwork. They'll own the sky.
hugh(thinking): Their countdown computer and their fuel. Two points of failure.
major_payload(smug): I know a trick. Swap their rocket fuel for decaf. They'll get up there sluggish and grumpy.
hugh(happy): Sabotage, but polite! My favorite kind.`);
D('m5_hack', 'hugh', `
hugh(happy): Countdown computer, accessed. Password was "password". Rich people, honestly.
hugh(smug): I've set the countdown to count up. They'll be launching in, roughly, never.`);
D('m5_decaf', 'hugh', `
hugh(smug): Fuel swapped with decaf. The rocket's going to be so disappointed.
ethics: ⚠ Sabotage of a crewed spacecraft is a serious crime.
hugh(happy): It's uncrewed! Vexwold was going to ride it himself, so... mostly uncrewed. Snoozed for {snooze}.`);
D('m5_sab_done', 'okafor', `
npc(happy): Their launch scrubbed! The rocket sat there and sighed. On live broadcast!
hugh(happy): Our window is open!
npc(worried): Problem. Vexwold's furious. He's suited up in something he calls the "Rival Rocket".
npc: It's a mech. On a launch gantry. With a rocket on its back. It's pointed at us.`);
M({ id: 'm5_sabotage', age: 5, main: true, order: 3, title: 'Sabotage, Politely',
  desc: 'Vexwold Aerospace launches tomorrow. Hack their countdown, swap their fuel and win the race to orbit.',
  steps: [
    { talk: 'okafor', say: 'm5_sab_brief', label: 'Plan the sabotage with Okafor' },
    { interact: 'countdown', sprite: 'terminal', region: 'launchpad', anchor: 'crime_2', verb: 'Hack the countdown', spawn: [['security_bot', 3]], say: 'm5_hack', label: 'Hack Vexwold\'s countdown computer' },
    { interact: 'fuel', sprite: 'rocketpart', region: 'launchpad', anchor: 'crime_3', verb: 'Swap fuel for decaf', crime: 'story_sabotage', spawn: [['rival_agent', 2], ['sentry_turret', 1]], say: 'm5_decaf', label: 'Swap the rocket fuel for decaf' },
    { kill: 5, enemy: ['security_bot', 'rival_agent', 'jetpack_trooper', 'sentry_turret'], region: 'launchpad', label: 'Escape Vexwold security' },
    { talk: 'okafor', say: 'm5_sab_done', label: 'Report to Okafor' },
  ], reward: { gold: 2200, silicon: 6, notoriety: 14 }, next: 'm5_rival' });

// ---------- MAIN 5.4 Rival Rocket
D('m5_rival_brief', 'okafor', `
npc: Vexwold's on the gantry. He's broadcasting a speech. It's... it's forty minutes long.
narr: "...and my great-great-great-great-great-great-great-great-great-great-great grandfather said..."
hugh(thinking): Thirteen generations of grudge, all for me. I feel genuinely bad.
hugh(smug): I'm still going to win, though.`);
D('m5_rival_done', 'okafor', `
npc(happy): He's down! The Rival Rocket is a very expensive pile of scrap!
hugh(sad): Vexwold's alright. He's sitting on the gantry, crying into his tapestry.
hugh(happy): I've offered him a job. He said no. Rudely. I've left him a muffin.
npc: Hugh. With his rocket parts and our computers... we could go faster than light.
hugh(love): Okafor, that is the most beautiful sentence anyone has ever said to me.
hugh: Research *Warp Drive (Duct Tape)* at the techbench to advance the age!`);
M({ id: 'm5_rival', age: 5, main: true, order: 4, title: 'The Rival Rocket',
  desc: 'Barnaby Vexwold XIV has climbed into a mech on a launch gantry. End thirteen generations of grudge.',
  steps: [
    { talk: 'okafor', say: 'm5_rival_brief', label: 'Talk to Okafor' },
    { boss: 'rival_rocket', label: 'Defeat the Rival Rocket on the launch gantry' },
    { talk: 'okafor', say: 'm5_rival_done', label: 'Debrief with Flight Director Okafor' },
  ], reward: { gold: 2600, silicon: 10, flag: 'story_age5_ready' } });

// ---------- SIDES
D('s5_poke_offer', 'pokewell_5', `
npc: My life's work: a probe to poke the Moon. First Pokewell to poke a celestial body.
npc(sad): I'm short on silicon. The Vexwolds bought it all. Of course they did.
hugh(happy): I'll get you some! The family tradition must go on.`);
D('s5_poke_done', 'pokewell_5', `
npc(happy): LAUNCH!
narr: The probe soars upward, curves gracefully, and pokes Hugh directly in the visor.
npc: ...Guidance error. It's homing on you. It's been homing on you for a thousand years.
hugh(love): Honestly, I'm touched.`);
M({ id: 's5_poke', age: 5, giver: 'pokewell_5', title: 'One Small Poke', desc: 'Dr. Nova Pokewell wants to poke the Moon. She needs silicon.', offer: 's5_poke_offer',
  steps: [{ collect: 'silicon', n: 4, take: true, label: 'Bring Dr. Pokewell 4 silicon' }, { talk: 'pokewell_5', say: 's5_poke_done', label: 'Watch the probe launch' }],
  reward: { gold: 1400, flag: 'pokewell_moon' } });
D('s5_gerald_offer', 'gerald', `
npc(worried): Hugh. I lost the launch codes. Vexwold agents grabbed my folder in the parking lot.
npc(worried): If Okafor finds out I'll be demoted. To what, I don't know. Pre-intern? Fetus?
hugh(happy): Don't worry, Gerald! I'll get your folder back.`);
D('s5_gerald_folder', 'hugh', `
hugh(thinking): Gerald's folder. Contents: one sandwich, a drawing of a rocket, and the word "codes" with a sad face.
hugh(surprised): No codes. Hmm.`);
D('s5_gerald_done', 'gerald', `
npc(worried): Did you find the codes?
hugh(happy): Gerald. They're on a sticky note. On your back. Someone put them there "so you wouldn't lose them".
npc(surprised): ...Okafor did that. Okafor did that last week.
hugh(love): She believes in you, Gerald.`);
M({ id: 's5_gerald', age: 5, giver: 'gerald', title: 'Launch Codes (Misplaced)', desc: 'Gerald the intern lost the launch codes to Vexwold agents. Probably.', offer: 's5_gerald_offer',
  steps: [{ kill: 3, enemy: ['rival_agent', 'security_bot', 'jetpack_trooper'], region: 'launchpad', anchor: 'camp_3', spawn: [['rival_agent', 3]], label: 'Defeat the Vexwold agents' },
    { interact: 'folder', sprite: 'scroll', region: 'launchpad', anchor: 'camp_3', offset: { x: 30, y: 30 }, verb: 'Grab the folder', say: 's5_gerald_folder', label: 'Recover Gerald\'s folder' },
    { talk: 'gerald', say: 's5_gerald_done', label: 'Return the folder to Gerald' }],
  reward: { gold: 1600, silicon: 3 } });
