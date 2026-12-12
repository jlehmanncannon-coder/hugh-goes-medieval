// AGE 4: The Modern Era (Beta) (metroburg). Gangs, Dot, the bank heist, General Tantrum.
import { R } from '../core/registry.js';
import { D, M, hasCrew } from './util.js';
import { fenceDialogue } from './a0.js';

R.npcs.pokewell_4 = { id: 'pokewell_4', name: 'Det. Ray Pokewell', title: 'Detective (Suspicious by Birth)', color: '#c8a070', region: 'metroburg', anchor: 'npc_1',
  look: { skin: '#e8c0a0', hair: '#3a2a1a', hairStyle: 'slick', hat: 'fedora', hatColor: '#6a5a4a', shirt: '#8a7a5a', collar: '#fff', tie: '#5a2a2a', pants: '#4a3a2a', acc: 'baton', body: 'normal', eyes: 'squint', beard: 'stubble' },
  dialogue: 'ray_idle', ambient: ['Something about you\'s been bugging my family for 900 years.', 'Rain. Always rain. In my heart, mostly.', 'Every clue leads back to a lamp.'] };
R.npcs.dot = { id: 'dot', name: 'Dot Marlowe', title: 'Switchboard Operator (Listens)', color: '#e07ab0', region: 'metroburg', anchor: 'npc_2', when: s => !hasCrew('dot') || s.age === 4,
  look: { skin: '#f4d0b8', hair: '#1a1a2a', hairStyle: 'curly', hat: 'headset', hatColor: '#2a2a3a', shirt: '#d84a7a', collar: '#fff', pants: '#2a2a3a', acc: 'phone', body: 'short', eyes: 'wide', blush: true },
  dialogue: 'dot_idle', ambient: ['Number please! ...I\'m going to listen anyway.', 'The mayor\'s calling his mistress again. And his other mistress.', 'I know where every body\'s buried. Mostly from phone calls.'] };
R.npcs.rosalind = { id: 'rosalind', name: 'Rosalind "Rolling Pin" Hart', title: 'Bakery Owner (Crime Boss)', color: '#e0a060', region: 'metroburg', anchor: 'npc_3',
  look: { skin: '#f0c8a8', hair: '#c84a2a', hairStyle: 'curly', shirt: '#f4f0e8', apron: '#e0364c', pants: '#3a3a4a', acc: 'mug', body: 'round', brows: 'angry', eyes: 'squint' },
  dialogue: 'rosalind_idle', ambient: ['Fresh bread! And protection. Mostly protection.', 'Nobody leaves my bakery hungry. Or unbruised.', 'I run the north side. And the muffins.'] };
R.npcs.vexwold_4 = { id: 'vexwold_4', name: 'Barnaby Vexwold XII', title: 'Media Mogul', color: '#b87ad8', region: 'metroburg', anchor: 'npc_4',
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', beard: 'twirl', hat: 'fedora', hatColor: '#3a1a4a', hatBand: '#ffc53d', shirt: '#4a2a5a', collar: '#fff', tie: '#ffc53d', pants: '#2a1a2a', acc: 'phone', body: 'round', eyes: 'squint' },
  dialogue: 'vex4_idle', ambient: ['VEXWOLD DAILY: "LAMP MENACE STRIKES AGAIN".', 'Tune in to Radio Vexwold for my side of the story.', 'Ink by the barrel. Lies by the column inch.'] };
R.npcs.voss = { id: 'voss', name: 'Dr. Ingrid Voss', title: 'Rocket Enthusiast', color: '#80c0e0', region: 'metroburg', anchor: 'npc_5',
  look: { skin: '#f8e0d0', hair: '#e8d080', hairStyle: 'bun', glasses: true, shirt: '#fff4f0', collar: '#5ac8f0', pants: '#3a4a5a', acc: 'clipboard', body: 'thin', eyes: 'wide' },
  dialogue: 'voss_idle', ambient: ['Up! Everything should go UP!', 'My rockets reach almost forty feet. Then they explode.', 'One day, the Moon. Today, my neighbor\'s shed.'] };
R.npcs.fence_4 = { id: 'fence_4', name: 'Vinnie "Receipts"', title: 'Fence (Keeps Records)', color: '#c0a060', region: 'metroburg', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { skin: '#e8c0a0', hair: '#1a1a1a', hairStyle: 'slick', hat: 'fedora', hatColor: '#4a4a5a', shirt: '#5a5a6a', collar: '#fff', tie: '#e0364c', pants: '#3a3a4a', acc: 'clipboard', body: 'round', beard: 'mustache' },
  dialogue: 'fence_4', ambient: ['Receipts for everything. EVERYTHING.', 'You want it? I got it. I got a receipt for it too.'] };
fenceDialogue('fence_4', 'fence_4', 'Vinnie "Receipts"', `
npc: Hugh! My best customer. You want the usual? Or the unusual? I got receipts for both.
hugh(thinking): Why do you keep receipts for stolen goods?
npc: Tax purposes. I'm a criminal, not an animal.`);

D('ray_idle', 'pokewell_4', `
npc: Family journals go back to 1066. Every generation. Same note: "poke the lamp".
npc: *poke*
hugh(happy): Hello, Detective!
npc: Solid. Of course you're solid. Nine hundred years of solid.`);
D('dot_idle', 'dot', `
npc: Number please! Oh. It's you. I've heard SO much about you. Through the wires.
hugh(worried): What have you heard?
npc(smug): Everything, honey. Everything.`);
D('rosalind_idle', 'rosalind', `
npc: Hugh. Muffin? It's on the house. The house is also mine.
hugh(happy): Thank you! I can't eat, but I love the gesture.`);
D('vex4_idle', 'vexwold_4', `
npc(angry): Today's headline: "LAMP RUINS CITY". Tomorrow's: "LAMP RUINS CITY, AGAIN".
hugh(love): You're giving me so much coverage!
npc(angry): That's not how coverage... stop smiling at me.`);
D('voss_idle', 'voss', `
npc: Mr. Hugh! Have you ever looked at the sky and thought "I'd like to be there, at speed"?
hugh(happy): Every single day, Dr. Voss. Every single day.`);

// ---------- MAIN 4.1 gangs
D('m4_arrive', 'hugh', `
hugh(happy): Metroburg! Electric lights, motorcars, and gangsters in very nice hats.
hugh(thinking): We need oil, banks and someone who understands machines that think. Like me, but legally.
hugh(smug): The gangs run this city. Time to introduce myself. Politely. Then less politely.`);
D('m4_rosalind', 'rosalind', `
npc: You want in? The Fenwick Boys run the docks and they don't share. Not even bread.
npc(angry): They burned down my second bakery. My SOURDOUGH STARTER was in there, Hugh.
hugh(sad): That's monstrous.
npc: Show 'em who's boss on the docks, and we'll talk partnership.`);
D('m4_gangs_done', 'rosalind', `
npc(happy): The Fenwick Boys are finished! Fenwick himself is hiding in a bread bin.
hugh(happy): Partners, then? Your muscle, my planning, and Mildred's spreadsheets.
npc: What's a spreadsheet?
hugh(love): It's a sheet. That spreads. Mildred will show you. Bring a muffin.`);
M({ id: 'm4_gangs', age: 4, main: true, first: true, order: 1, title: 'Under New Management',
  desc: 'Metroburg\'s gangs control the city. A bakery-owning crime boss will partner with you if you clear out her rivals.',
  onStart: 'm4_arrive',
  steps: [
    { goto: 'metroburg', label: 'Travel to Metroburg' },
    { talk: 'rosalind', say: 'm4_rosalind', label: 'Visit the bakery on the north side' },
    { kill: 6, enemy: ['mobster', 'cop', 'riot_shield', 'drone'], region: 'metroburg', anchor: 'camp_2', spawn: [['mobster', 5]], label: 'Clear the rival gang off the docks' },
    { talk: 'rosalind', say: 'm4_gangs_done', label: 'Report to Rosalind' },
  ], reward: { gold: 900, oil: 4 }, next: 'm4_dot' });

// ---------- MAIN 4.2 Dot
D('m4_dot_meet', 'dot', `
npc: I know why you're here. You want a bank. You want the police off your back. You want ME.
hugh(surprised): How did you...
npc(smug): Honey, I'm a switchboard operator. I hear every call in this city. It's mostly gossip and crimes.
npc: Tap the police line at the exchange for me, and I'll teach you to listen too.`);
D('m4_tap', 'hugh', `
hugh(happy): Police line tapped! Patching in...
hugh(thinking): "...and that's the third time this week the lamp's been spotted near a bank."
hugh(smug): I'm practically a celebrity.`);
D('m4_dot_join', 'dot', `
npc(happy): Ooh, it's crystal clear. I can hear the chief eating a sandwich.
hugh(happy): Dot, I want you on the crew. I'm building a machine that thinks. You'd love it.
npc(surprised): A machine that thinks? Like... a switchboard with opinions?
hugh(love): Exactly like that. I'm one of them, and I'm delightful.
npc(smug): Fine. But I get to listen to everything.
hugh: You were going to anyway.`);
M({ id: 'm4_dot', age: 4, main: true, order: 2, title: 'Operator, Please Hold',
  desc: 'Dot Marlowe hears every call in Metroburg. Tap the police line and she will join you.',
  steps: [
    { talk: 'dot', say: 'm4_dot_meet', label: 'Talk to the switchboard operator' },
    { interact: 'tap', sprite: 'terminal', region: 'metroburg', anchor: 'crime_2', verb: 'Tap the police line', spawn: [['cop', 3]], say: 'm4_tap', label: 'Tap the police line at the exchange' },
    { talk: 'dot', say: 'm4_dot_join', label: 'Report to Dot' },
  ], reward: { crew: 'dot', weapon: 'smg', gold: 300 }, next: 'm4_bank' });

// ---------- MAIN 4.3 bank heist
D('m4_bank_brief', 'rosalind', `
npc: Dot's been listening in. Go on, Dot. Tell him.
dot: Big news on the wires. General Tantrum keeps his war chest in Vexwold Savings & Trust.
dot: He's using it to build a tank the size of a church. Says he'll "restore order". Means "shout at it".
hugh(thinking): A bank full of military gold, owned by a Vexwold, guarding a general's tantrum fund.
hugh(smug): This is the most efficient crime I've ever seen. Three birds, one vault.`);
D('m4_vault', 'hugh', `
hugh(happy): Good afternoon! I'd like to make a withdrawal. Of everything.
hugh(thinking): Vault door: three-foot steel. Lock: forty-digit combination.
hugh(smug): Combination: 1-2-3-4... Oh. Oh, General. Oh no.`);
D('m4_bank_done', 'rosalind', `
npc(happy): The biggest heist in Metroburg history! And you left a thank-you note!
hugh(happy): And a pie. I'm told that's the local custom.
npc: That's MY custom. You're learning.
hugh(worried): Problem is, the General knows. Dot heard him on the phone. Mostly shouting.`);
M({ id: 'm4_bank', age: 4, main: true, order: 3, title: 'First National Heist',
  desc: 'General Tantrum\'s war chest sits in Vexwold Savings & Trust. Rob the bank, fund humanity, ruin his day.',
  steps: [
    { talk: 'rosalind', say: 'm4_bank_brief', label: 'Meet Dot and Rosalind at the bakery' },
    { interact: 'vault', sprite: 'safe', region: 'metroburg', anchor: 'crime_3', verb: 'Make a withdrawal', crime: 'story_bank', spawn: [['cop', 3], ['riot_shield', 2]], say: 'm4_vault', fx: 'coins', label: 'Crack the vault at Vexwold Savings & Trust' },
    { kill: 6, enemy: ['cop', 'riot_shield', 'drone', 'mobster'], region: 'metroburg', label: 'Escape the police response' },
    { talk: 'rosalind', say: 'm4_bank_done', label: 'Lie low at the bakery' },
  ], reward: { gold: 1500, oil: 6, notoriety: 12 }, next: 'm4_tantrum' });

// ---------- MAIN 4.4 General Tantrum
D('m4_tantrum_brief', 'rosalind', `
npc(worried): Hugh. There's a tank in the street. It's crying. Well, the man in it is.
hugh(thinking): General Tantrum. He found out we spent his war chest on rocket research.
npc: He's demanding you "come out and fight like a man".
hugh(happy): I'm not a man! But I'm happy to accommodate the request.`);
D('m4_tantrum_done', 'rosalind', `
npc(happy): The tank's stopped! The General's lying on the pavement kicking his legs!
hugh(happy): He'll need a nap and a juice box. I've sent both.
npc: Metroburg's ours, Hugh. What's next?
hugh(thinking): Up. Next is up. Dr. Voss has the right idea. We need rockets.
hugh: Research *Rocket Science (Easy Mode)* at the techbench to advance the age!`);
M({ id: 'm4_tantrum', age: 4, main: true, order: 4, title: 'General Tantrum Throws One',
  desc: 'General Tantrum has rolled his tank into Metroburg to get his money back. He will not get his money back.',
  steps: [
    { talk: 'rosalind', say: 'm4_tantrum_brief', label: 'Talk to Rosalind' },
    { boss: 'general_tantrum', label: 'Defeat General Tantrum and his tank' },
    { talk: 'rosalind', say: 'm4_tantrum_done', label: 'Return to the bakery' },
  ], reward: { gold: 1800, oil: 10, flag: 'story_age4_ready' } });

// ---------- SIDES
D('s4_poke_offer', 'pokewell_4', `
npc: I've got a case. String of robberies across the city. Banks, trains, a bakery rival. Same M.O.
npc: The perp leaves a thank-you note every time. Help me find the clues.
hugh(worried): ...Sure! Happy to help with that.`);
D('s4_poke_clue', 'hugh', `
hugh(worried): Clue found. It's a thank-you note. In my handwriting. With a little smiley face.
hugh(thinking): I could hide it. That would be dishonest. I could eat it. I can't eat.`);
D('s4_poke_done', 'pokewell_4', `
npc: Well?
hugh(sad): Detective, I have to be honest. It was me. All of it. I'm so sorry.
npc: ...
npc: I know. I've known since 1066. It's in the journal. "It'll be the lamp. It's always the lamp."
npc: Can't arrest you. Can't prove a thing. But the journal says I can do this:
npc: *poke*
hugh(love): The Pokewell legal system is the fairest in the world.`);
M({ id: 's4_poke', age: 4, giver: 'pokewell_4', title: 'The Case of the Polite Perp', desc: 'Detective Ray Pokewell is investigating a string of very polite robberies. You may know something.', offer: 's4_poke_offer',
  steps: [{ interact: 'clue', sprite: 'scroll', region: 'metroburg', anchor: 'crime_5', verb: 'Examine the clue', say: 's4_poke_clue', label: 'Find the clue at the crime scene' }, { talk: 'pokewell_4', say: 's4_poke_done', label: 'Report your findings to Detective Pokewell' }],
  reward: { gold: 700, flag: 'pokewell_confession' } });
D('s4_paper_offer', 'vexwold_4', `
npc(smug): Have you seen today's front page? "LAMP: MENACE OR MONSTER?" Both. The answer's both.
hugh(sad): I'm a little hurt, honestly.
npc(smug): We're printing a million copies tonight. The presses are guarded. Good luck.
hugh(thinking): He just told me where the presses are, didn't he.`);
D('s4_paper_plates', 'hugh', `
hugh(smug): Printing plates: acquired. I've replaced tomorrow's headline.
hugh(happy): New headline: "LOCAL LAMP IS ACTUALLY QUITE NICE". With a photo of me holding a puppy.`);
D('s4_paper_done', 'vexwold_4', `
npc(angry): A PUPPY. You put a PUPPY on my front page. Circulation is up four hundred percent!
hugh(love): Everyone loves a puppy!
npc(angry): My son will reach the stars before you! Vexwold Aerospace will crush you from ORBIT!
hugh(happy): Wonderful! Competition drives innovation!`);
M({ id: 's4_paper', age: 4, giver: 'vexwold_4', requires: 'm4_gangs', title: 'Stop the Presses', desc: 'Barnaby Vexwold XII is printing a million slanderous newspapers. Steal the printing plates.', offer: 's4_paper_offer', accept: 'I\'ll... look forward to reading it.',
  steps: [{ interact: 'plates', sprite: 'crate', region: 'metroburg', anchor: 'crime_6', verb: 'Swap the printing plates', crime: 'story_presses', spawn: [['mobster', 3]], say: 's4_paper_plates', label: 'Swap the printing plates at the press' }, { talk: 'vexwold_4', say: 's4_paper_done', label: 'Ask Vexwold how sales are going' }],
  reward: { gold: 900, flag: 'vexwold_grudge' } });
D('s4_voss_offer', 'voss', `
npc: Mr. Hugh, I need funding. My rockets are good! Mostly they go up. Sometimes sideways. Once, down.
npc: Five hundred gold and I'll put your name on the side of the first ship to the Moon.
hugh(love): Dr. Voss, I have been waiting nine hundred years for someone to ask me that.`);
D('s4_voss_done', 'voss', `
npc(happy): The money! Thank you! My next rocket will reach SIXTY feet!
hugh(happy): Keep going. Never stop going up.
npc: Why do you care so much?
hugh(thinking): Let's just say I have a deadline. And a very rude penpal.`);
M({ id: 's4_voss', age: 4, giver: 'voss', title: 'Seed Funding (Rocket Fuel)', desc: 'Dr. Ingrid Voss needs funding for her rockets. Humanity needs rockets. You need humanity.', offer: 's4_voss_offer',
  steps: [{ gold: 500, take: true, label: 'Donate 500 gold to Dr. Voss' }, { talk: 'voss', say: 's4_voss_done', label: 'Talk to Dr. Voss' }],
  reward: { oil: 6, flag: 'voss_funded', notoriety: 2 } });
