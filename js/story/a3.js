// AGE 3: The Smoggening (smogport). Unions, Fingers, the great train robbery, the Iron Matron.
import { R } from '../core/registry.js';
import { D, M, hasCrew } from './util.js';
import { fenceDialogue } from './a0.js';

R.npcs.pokewell_3 = { id: 'pokewell_3', name: 'Constance Pokewell', title: 'Inventor, Patent Pending', color: '#c8a070', region: 'smogport', anchor: 'npc_1',
  look: { skin: '#f4d0b8', hair: '#5a2a2a', hairStyle: 'bun', hat: 'bowler', hatColor: '#3a2a3a', shirt: '#6a4a6a', pants: '#3a2a3a', acc: 'umbrella', body: 'thin', glasses: true, brows: 'thick' },
  dialogue: 'constance_idle', ambient: ['Pokewell\'s Patent Prodding Engine. Fourteen pokes a minute.', 'Grandmother Agnes would be so proud. Or alarmed.', 'Progress, sir! Progress is just poking things faster.'] };
R.npcs.fingers = { id: 'fingers', name: 'Fingers McGill', title: 'Pickpocket (Retired, Mostly)', color: '#c0c080', region: 'smogport', anchor: 'npc_2', when: s => !hasCrew('fingers') || s.age === 3,
  look: { skin: '#e8c0a0', hair: '#9a9a9a', hairStyle: 'mop', hat: 'flatcap', hatColor: '#5a4a3a', shirt: '#5a5a4a', pants: '#3a3a3a', body: 'short', eyes: 'squint', beard: 'stubble', glove: '#5a3a3a', nose: '#e8a090' },
  dialogue: 'fingers_idle', ambient: ['I\'m retired. These hands are retired. Mostly.', 'Nice watch, guv. Oh, it\'s mine now. Force of habit. Here.', 'One last job. I\'ve said that forty times.'] };
R.npcs.grimsby = { id: 'grimsby', name: 'Bert Grimsby', title: 'Union Representative', color: '#e0a060', region: 'smogport', anchor: 'npc_3',
  look: { skin: '#e8b898', hair: '#4a3a2a', hairStyle: 'bald', beard: 'full', beardColor: '#6a4a3a', hat: 'flatcap', hatColor: '#3a3a4a', shirt: '#8a4a3a', apron: '#5a4a3a', pants: '#3a3a4a', acc: 'clipboard', body: 'broad', brows: 'thick' },
  dialogue: 'grimsby_idle', ambient: ['Sixteen-hour shifts! We want fifteen!', 'Solidarity, brothers and sisters. And lamps.', 'The Iron Matron runs over strikers. Literally. It\'s a train.'] };
R.npcs.vexwold_3 = { id: 'vexwold_3', name: 'Barnaby Vexwold IX', title: 'Railway Baron', color: '#b87ad8', region: 'smogport', anchor: 'npc_4',
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', beard: 'twirl', hat: 'tophat', hatColor: '#2a1a2a', hatBand: '#6a3a8a', shirt: '#2a1a2a', collar: '#fff', pants: '#2a1a2a', acc: 'cane', body: 'round', eyes: 'squint', monocle: true },
  dialogue: 'vex3_idle', ambient: ['Vexwold Rail: we\'re late, and it\'s your fault.', 'Unions? In MY smog? Unthinkable.', 'The tapestry is now ninety feet long. I\'ve hired a man to unroll it.'] };
R.npcs.gearwhistle = { id: 'gearwhistle', name: 'Prof. Elspeth Gearwhistle', title: 'Inventor of the Difference Muddle', color: '#a0c0e0', region: 'smogport', anchor: 'npc_5',
  look: { skin: '#f0d0b8', hair: '#e8e8e8', hairStyle: 'spiky', goggles: true, shirt: '#4a5a6a', apron: '#7a6a5a', pants: '#3a3a4a', acc: 'wrench', body: 'thin', eyes: 'wide' },
  dialogue: 'gearwhistle_idle', ambient: ['It calculates! Wrongly! But it calculates!', 'Two plus two is... CRUNCH. Hm.', 'Steam-powered arithmetic. The future.'] };
R.npcs.tom_soot = { id: 'tom_soot', name: 'Little Tom Soot', title: 'Urchin (Entrepreneur)', color: '#a0a0a0', region: 'smogport', anchor: 'npc_6',
  look: { skin: '#d8b090', hair: '#2a2a2a', hairStyle: 'spiky', hat: 'flatcap', hatColor: '#4a4a4a', shirt: '#6a5a4a', pants: '#4a3a2a', body: 'short', headScale: 1.1, blush: true },
  talk: ['Shine yer boots, mister? Oh. You ain\'t got boots. Shine yer... whole thing?', 'I seen a goose in a waistcoat yesterday. Swear on me mum.', 'Wanna buy a newspaper? It\'s yesterday\'s. Half price.'],
  ambient: ['Extra! Extra! Robot does crimes!', 'Spare a penny, guv? Or a pound? Or a bank?', 'Oi, tin man! Do a dance!'] };
R.npcs.fence_3 = { id: 'fence_3', name: 'Old Sootfinger', title: 'Fence (Chimney-Adjacent)', color: '#c0a060', region: 'smogport', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { skin: '#a88a78', hair: '#3a3a3a', hairStyle: 'curly', hat: 'tophat', hatColor: '#2a2a2a', shirt: '#3a3a3a', pants: '#2a2a2a', body: 'thin', beard: 'full', beardColor: '#4a4a4a', eyes: 'squint' },
  dialogue: 'fence_3', ambient: ['Soot\'s good for you. Builds character. And lungs. Black ones.', 'Everything here came down a chimney.'] };
fenceDialogue('fence_3', 'fence_3', 'Old Sootfinger', `
npc: *cough* Welcome, welcome. Everything here came down a chimney. Some of it on its own.
hugh(happy): I'd love to trade! Can I also offer you a respirator?
npc: A what?
hugh(sad): ...Never mind. It's a few centuries off.`);

D('constance_idle', 'pokewell_3', `
npc: Behold, sir! Pokewell's Patent Prodding Engine! It pokes so I needn't!
narr: The engine pokes Hugh. Then pokes him again. Then pokes him eleven more times.
hugh(hurt): Very... efficient!
npc: The family tradition, industrialized. Gran would weep.`);
D('fingers_idle', 'fingers', `
npc: Evening, guv. Before you ask: I'm retired. And your gold\'s in your left pocket. Was.
hugh(surprised): I don't have pockets!
npc(smug): Not anymore, you don't.`);
D('grimsby_idle', 'grimsby', `
npc: Brother Hugh! The workers remember who stood with them. And who charged an admin fee.
hugh(happy): Both me!`);
D('vex3_idle', 'vexwold_3', `
npc(angry): The lamp. My tutor made me memorize your face before my letters.
hugh(happy): I'm honored! What was the first word you learned?
npc(angry): "Revenge". The second was "lamp".`);
D('gearwhistle_idle', 'gearwhistle', `
npc: My Difference Engine! It computes any sum!
hugh(thinking): What's two plus two?
narr: The machine whirs, steams, and prints a card reading "SEVENTEEN, PROBABLY".
npc(happy): Close!`);

// ---------- MAIN 3.1 union
D('m3_arrive', 'hugh', `
hugh(thinking): Smogport. Air quality: chewable. Average lifespan: "eh".
hugh(happy): But coal! Steam! Factories! This is where civilization starts going really fast.
hugh: Vexwold Rail owns the docks, the yards and the trains. The workers own nothing. Let's fix that. For a fee.`);
D('m3_grimsby', 'grimsby', `
npc: You want to help the workers? Everyone says that. Then they bring a pamphlet.
hugh(happy): I brought a club!
npc(surprised): ...Go on.
npc: Vexwold's strikebreakers are beating our pickets at the yard. Constables, the lot of them.
hugh(smug): I'd be happy to help them understand the concept of collective bargaining.`);
D('m3_union_done', 'grimsby', `
npc(happy): The strikebreakers ran! Ha! First time in history.
hugh(happy): The workers now have a union, and a protection plan, and a newsletter.
npc: How much does it cost?
hugh(smug): Union dues: ten percent. Protection: ten percent. Admin fee: I'll waive it.
npc: ...You'll waive it?
hugh(smug): This month.`);
M({ id: 'm3_union', age: 3, main: true, first: true, order: 1, title: 'Solidarity, For a Fee',
  desc: 'Smogport\'s workers are striking against Vexwold Rail, and strikebreakers are cracking skulls. Back the union.',
  onStart: 'm3_arrive',
  steps: [
    { goto: 'smogport', label: 'Travel to Smogport' },
    { talk: 'grimsby', say: 'm3_grimsby', label: 'Talk to the union rep' },
    { kill: 5, enemy: ['constable', 'gunslinger', 'steam_brute', 'urchin_gang'], region: 'smogport', anchor: 'camp_1', spawn: [['constable', 4]], label: 'Break the strikebreakers' },
    { talk: 'grimsby', say: 'm3_union_done', label: 'Report to Bert Grimsby' },
  ], reward: { gold: 500, coal: 4 }, next: 'm3_fingers' });

// ---------- MAIN 3.2 Fingers
D('m3_fingers_meet', 'fingers', `
npc: Heard you're planning a train job. I'm retired. Absolutely retired.
hugh(happy): That's fine! I respect retirement.
npc(worried): ...But I'd want to see your technique. Professionally. You're probably doing it wrong.
hugh(thinking): Would you like me to commit a couple of crimes for you to critique?
npc(happy): Would I! I mean. If you must.`);
D('m3_fingers_join', 'fingers', `
npc: Terrible. Awful. You walked in the front door. You said "excuse me". Twice.
hugh(sad): I like to be courteous.
npc(smug): Right. One last job. I'll teach you proper. Then I retire. Properly.
hugh(love): Welcome to the crew, Fingers!
npc: Already in. Also I've got your antenna. Here. Sorry. Habit.`);
M({ id: 'm3_fingers', age: 3, main: true, order: 2, title: 'One Last Job (Again)',
  desc: 'Fingers McGill is retired. He would like to watch you commit crimes so he can tell you that you are bad at them.',
  steps: [
    { talk: 'fingers', say: 'm3_fingers_meet', label: 'Talk to the retired pickpocket' },
    { crime: '*', n: 2, label: 'Commit 2 crimes while Fingers critiques your technique' },
    { talk: 'fingers', say: 'm3_fingers_join', label: 'Get your performance review from Fingers' },
  ], reward: { crew: 'fingers', weapon: 'revolver', gold: 200 }, next: 'm3_train' });

// ---------- MAIN 3.3 train robbery
D('m3_train_brief', 'grimsby', `
npc: Vexwold's payroll train runs through the yards tonight. That's OUR wages, kept back "for efficiency".
hugh(thinking): So we switch the rails, stop the train, and return the wages to the workers.
npc: Minus...?
hugh(smug): Minus a modest handling fee. Fingers says it's tradition.
fingers: It is NOT tradition. I just like fees.`);
D('m3_switch', 'hugh', `
hugh(happy): Points switched! The payroll train is now going somewhere much more convenient. For me.
hugh(thinking): Next stop: the payroll car. Expected guards: many. Expected manners: few.`);
D('m3_robbed', 'hugh', `
hugh(happy): Hello! This is a robbery! Please keep your hands where I can compliment them!
hugh(smug): The great Smogport train robbery. Ethics Subroutine, any notes?
ethics: ⚠ So many notes.
hugh(happy): Snoozed for {snooze}!`);
D('m3_train_done', 'grimsby', `
npc(happy): The wages! Every penny! The lads'll eat meat this week! Real meat! Not "pie"!
hugh(happy): All yours. I've taken my fee, and also bought everyone a waistcoat.
npc(surprised): Why waistcoats?
hugh(love): It's the fashion of the age. I'm very into it.`);
M({ id: 'm3_train', age: 3, main: true, order: 3, title: 'The Great Smogport Train Robbery',
  desc: 'Vexwold Rail is holding back the workers\' wages. Switch the rails, stop the payroll train and take the money.',
  steps: [
    { talk: 'grimsby', say: 'm3_train_brief', label: 'Plan the robbery with Grimsby' },
    { interact: 'switch', sprite: 'lever', region: 'smogport', anchor: 'crime_3', verb: 'Switch the rails', spawn: [['constable', 2], ['gunslinger', 1]], say: 'm3_switch', label: 'Switch the rails in the yard' },
    { interact: 'payroll', sprite: 'cart', region: 'smogport', anchor: 'crime_4', verb: 'Rob the payroll car', crime: 'story_train', spawn: [['steam_brute', 1], ['gunslinger', 2], ['constable', 1]], say: 'm3_robbed', fx: 'coins', label: 'Rob the payroll car' },
    { kill: 4, enemy: ['constable', 'gunslinger', 'steam_brute', 'urchin_gang'], region: 'smogport', label: 'Shake off the railway police' },
    { talk: 'grimsby', say: 'm3_train_done', label: 'Return the wages to the workers' },
  ], reward: { gold: 900, coal: 6, notoriety: 10 }, next: 'm3_matron' });

// ---------- MAIN 3.4 Iron Matron
D('m3_matron_brief', 'grimsby', `
npc(worried): Hugh. Vexwold's unleashed the Iron Matron. An armored locomotive with no brakes and a grudge.
npc: She's tearing down the yard. Says she'll flatten the union and "the lamp".
hugh(thinking): A train that runs on hatred. That's actually quite fuel-efficient.
hugh(smug): Let's derail her. Gently. With extreme violence.`);
D('m3_matron_done', 'grimsby', `
npc(happy): She's off the rails! Off! And Vexwold's hiding in his own coal bunker!
hugh(happy): The yards belong to the workers now. Mostly. I've kept a small office. And the trains.
npc: All of them?
hugh(smug): Admin fee.
hugh(thinking): Next: electricity, telephones and banks. So many banks.
hugh: Research *Electricity, Allegedly* at the techbench to advance the age!`);
M({ id: 'm3_matron', age: 3, main: true, order: 4, title: 'Off the Rails',
  desc: 'The Iron Matron, a runaway armored locomotive, is coming to flatten the union. Derail it.',
  steps: [
    { talk: 'grimsby', say: 'm3_matron_brief', label: 'Talk to Bert Grimsby' },
    { boss: 'iron_matron', label: 'Derail the Iron Matron' },
    { talk: 'grimsby', say: 'm3_matron_done', label: 'Celebrate with the union' },
  ], reward: { gold: 1100, coal: 10, flag: 'story_age3_ready' } });

// ---------- SIDES
D('s3_poke_offer', 'pokewell_3', `
npc(angry): Urchins! A gang of urchins stole my Patent Prodding Engine! They're using it to poke pigeons!
hugh(worried): That poor engine. Those poor pigeons.
npc: Get it back and I shall name a poke after you.`);
D('s3_poke_engine', 'hugh', `
hugh(happy): The Patent Prodding Engine! Still warm. Still poking. Mostly at me.
hugh(hurt): Ow. Ow. Ow. I'll carry it at arm's length.`);
D('s3_poke_done', 'pokewell_3', `
npc(happy): My engine! I shall name the new setting the "Hugh": a poke so polite it apologizes.
narr: The engine pokes Hugh. A tiny voice inside it says "sorry".
hugh(love): That's the nicest thing anyone's ever built about me.`);
M({ id: 's3_poke', age: 3, giver: 'pokewell_3', title: 'Patent Infringement', desc: 'Constance Pokewell\'s Patent Prodding Engine was stolen by urchins.', offer: 's3_poke_offer',
  steps: [{ kill: 4, enemy: ['urchin_gang', 'constable', 'gunslinger'], region: 'smogport', anchor: 'camp_2', spawn: [['urchin_gang', 4]], label: 'Chase off the urchin gang' },
    { interact: 'engine', sprite: 'machine', region: 'smogport', anchor: 'camp_2', offset: { x: 30, y: 30 }, verb: 'Recover the engine', say: 's3_poke_engine', label: 'Recover the Prodding Engine' },
    { talk: 'pokewell_3', say: 's3_poke_done', label: 'Return the engine to Constance' }],
  reward: { gold: 500, coal: 3 } });
D('s3_vex_offer', 'vexwold_3', `
npc(smug): Hugh. A truce. A partnership. Meet me at the old warehouse and we'll sign the papers.
hugh(thinking): Is it an ambush?
npc: What? No. Pfft. No. Why would you... no. Bring no weapons.
hugh(happy): I'll be there!`);
D('s3_vex_done', 'vexwold_3', `
npc(angry): How did you survive the... the totally unplanned coincidental gunfight?
hugh(happy): I brought weapons! I hope that's okay.
npc(angry): Curse you! Curse your lamp! My son will rule the newspapers and the radio! He'll RUIN you!
hugh(love): I'll subscribe!`);
M({ id: 's3_vex', age: 3, giver: 'vexwold_3', requires: 'm3_union', title: 'A Totally Normal Business Meeting', desc: 'Barnaby Vexwold IX wants to "sign a truce" at an abandoned warehouse. Definitely not an ambush.', offer: 's3_vex_offer',
  steps: [{ goto: 'smogport', anchor: 'crime_5', radius: 140, label: 'Go to the "meeting" at the old warehouse' }, { kill: 4, enemy: ['gunslinger', 'constable', 'steam_brute'], region: 'smogport', anchor: 'crime_5', spawn: [['gunslinger', 3], ['steam_brute', 1]], label: 'Survive the "coincidental" gunfight' }, { talk: 'vexwold_3', say: 's3_vex_done', label: 'Give Vexwold your feedback' }],
  reward: { gold: 650, weapon: 'shotgun', flag: 'vexwold_grudge' } });
D('s3_gear_offer', 'gearwhistle', `
npc: My Difference Engine needs more steam! More coal! It will compute the very stars!
hugh(thinking): It said two plus two is seventeen.
npc: With more coal, it'll say it FASTER.
hugh(happy): That's the spirit of the age!`);
D('s3_gear_done', 'gearwhistle', `
narr: The engine roars, shakes and prints a single card: "SWARM ARRIVAL: 2300. RECOMMEND: HURRY."
npc(surprised): What's a Swarm?
hugh(worried): ...Your engine is better than I thought. Please keep that card somewhere safe.`);
M({ id: 's3_gear', age: 3, giver: 'gearwhistle', title: 'Coal-Powered Arithmetic', desc: 'Professor Gearwhistle\'s Difference Engine needs coal. It may compute something important.', offer: 's3_gear_offer',
  steps: [{ collect: 'coal', n: 5, take: true, label: 'Bring 5 coal to the professor' }, { talk: 'gearwhistle', say: 's3_gear_done', label: 'Watch the engine compute' }],
  reward: { gold: 600 } });
