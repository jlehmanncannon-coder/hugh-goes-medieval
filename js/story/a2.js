// AGE 2: The Renaissance-ish (vellenza). Patronage, forged art, black powder, Lucia, Maestro Volo.
import { R } from '../core/registry.js';
import { D, M, hasCrew } from './util.js';
import { fenceDialogue } from './a0.js';

R.npcs.pokewell_2 = { id: 'pokewell_2', name: 'Lorenzo Pokewelli', title: 'Fencing Master (Pointy)', color: '#c8a070', region: 'vellenza', anchor: 'npc_1',
  look: { skin: '#e8b890', hair: '#2a1a1a', hairStyle: 'slick', beard: 'goatee', hat: 'beret', hatColor: '#3a2a5a', feather: '#fff4dc', shirt: '#c8a050', ruff: true, pants: '#3a2a4a', acc: 'foil', body: 'thin', eyes: 'squint' },
  dialogue: 'lorenzo_idle', ambient: ['En garde! Not you. Generally.', 'The family stick? We\'ve refined it. It\'s called a foil now.', 'Poke with elegance, my grandmother said. Then poke again.'] };
R.npcs.lucia = { id: 'lucia', name: 'Lucia Ferretti', title: 'Apprentice (Uncredited)', color: '#f0a070', region: 'vellenza', anchor: 'npc_2', when: s => !hasCrew('lucia') || s.age === 2,
  look: { skin: '#f0c8a0', hair: '#8a3a1a', hairStyle: 'pigtails', goggles: true, shirt: '#5a7ab8', apron: '#c8a070', pants: '#4a3a2a', acc: 'wrench', body: 'short', blush: true, brows: 'thick' },
  dialogue: 'lucia_idle', ambient: ['I invented that. And that. And probably that.', 'The Maestro takes credit for everything. Even the weather.', 'If it explodes, it\'s mine. If it works, it\'s "his".'] };
R.npcs.contessa = { id: 'contessa', name: 'Contessa Benedetta Ricci', title: 'Patron of the Arts (and Grudges)', color: '#e080b0', region: 'vellenza', anchor: 'npc_3',
  look: { skin: '#f8d8c0', hair: '#c8a040', hairStyle: 'beehive', hat: 'beehive', shirt: '#b8577a', ruff: true, trim: '#ffc53d', pants: '#7a2a4a', body: 'normal', eyes: 'sleepy', blush: true },
  dialogue: 'contessa_idle', ambient: ['Darling, I only fund art that offends my cousin.', 'Another portrait of me? How tasteful. Hang it in the stairwell.', 'Money is vulgar. That\'s why I have so much of it.'] };
R.npcs.vexwold_2 = { id: 'vexwold_2', name: 'Barnaby Vexwold VI', title: 'Art Dealer (Dubious)', color: '#b87ad8', region: 'vellenza', anchor: 'npc_4',
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', beard: 'twirl', hat: 'beret', hatColor: '#5a2a6a', feather: '#ffc53d', shirt: '#6a3a8a', ruff: true, pants: '#3a2a4a', cape: '#3a1a4a', body: 'thin', eyes: 'squint', monocle: true },
  dialogue: 'vex2_idle', ambient: ['Genuine masterpieces! Certificates of authenticity sold separately.', 'A Vexwold never forgets. We have a tapestry for that.', 'Fine art for fine fools.'] };
R.npcs.gennaro = { id: 'gennaro', name: 'Fra Gennaro', title: 'Alchemist (Optimistic)', color: '#a0d870', region: 'vellenza', anchor: 'npc_5',
  look: { skin: '#e8c0a0', hair: '#c8c8c0', hairStyle: 'curly', beard: 'full', beardColor: '#d8d8d0', shirt: '#5a4a7a', pants: '#3a2a4a', acc: 'lantern', body: 'round', eyes: 'wide', goggles: true },
  dialogue: 'gennaro_idle', ambient: ['Lead into gold! Any day now. Any day.', 'Today\'s experiment: eyebrows. Tomorrow: gold.', 'Have you seen my eyebrows? They were here this morning.'] };
R.npcs.fence_2 = { id: 'fence_2', name: 'Quiet Pietro', title: 'Fence (Whispers Only)', color: '#c0a060', region: 'vellenza', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { skin: '#e0b088', hair: '#1a1a1a', hairStyle: 'slick', hat: 'fedora', hatColor: '#2a2a3a', shirt: '#2a2a3a', pants: '#1a1a2a', cape: '#1a1a2a', body: 'thin', eyes: 'squint', beard: 'mustache' },
  dialogue: 'fence_2', ambient: ['...psst...', '...wares... good wares...', '...don\'t make it weird...'] };
fenceDialogue('fence_2', 'fence_2', 'Quiet Pietro', `
npc: ...signore... you want to buy... or sell...
hugh(thinking): Why are you whispering?
npc: ...the walls have ears... and I sold most of them...`);

D('lorenzo_idle', 'pokewell_2', `
npc: The metal man of the family legend! En garde!
npc: *poke*
hugh(happy): Hello, Lorenzo! That was a lovely form.
npc: Grazie. The Pokewellis have studied the poke for four centuries. We are its masters.`);
D('lucia_idle', 'lucia', `
npc: You again. If you're here for the Maestro, he's busy taking credit for my lunch.
hugh(happy): I'm here for you, actually! I hear you're the real inventor around here.
npc(surprised): ...Nobody's ever said that out loud before.`);
D('contessa_idle', 'contessa', `
npc: Sir Hugh. Darling. You're so shiny. Have you considered being a statue?
hugh(worried): I'd prefer to keep moving, if that's alright.
npc: Pity. You'd look divine in a fountain.`);
D('vex2_idle', 'vexwold_2', `
npc(angry): The lamp. The LAMP. From the tapestry. Which I have had restored, at great expense.
hugh(love): You restored the tapestry? That's so thoughtful.
npc(angry): It's a forty-foot record of my family's HUMILIATION.
hugh(happy): Every family needs a hobby!`);
D('gennaro_idle', 'gennaro', `
npc: Signore Hugh! You are metal! Tell me, what's your secret? Are you lead that became gold?
hugh(thinking): I'm mostly aluminum, polymer and an optimistic attitude.
npc(surprised): Polymer! I don't know that one. I'll try boiling it.`);

// ---------- MAIN 2.1 patronage
D('m2_arrive', 'hugh', `
hugh(happy): Vellenza! Art, science and stabbing, the three pillars of civilization.
hugh(thinking): Projection: we need black powder and the people who invent things. Badly. Here.
hugh: The city runs on patronage. If I want access, I need a patron. Or to *become* one.`);
D('m2_contessa', 'contessa', `
npc: You want to be a patron? Darling, patrons don't make art. Patrons *own* art.
npc: Show up to my salon with a masterpiece and the whole city will open its doors.
hugh(thinking): Where would I get a masterpiece?
npc(smug): The Gallery Ducale has dozens. Guarded, of course. Not my business how you "acquire" one.
hugh(happy): Understood! I'll borrow it. Permanently. With love.`);
D('m2_painting', 'hugh', `
hugh(thinking): "Lady With a Slightly Smug Weasel". Oil on canvas. Priceless.
hugh(smug): I'll leave a perfect copy in its place. I printed it on my chest panel. It's better than the original.
hugh(happy): That's how you can tell it's a fake. It's too good.`);
D('m2_salon', 'contessa', `
npc(surprised): "Lady With a Slightly Smug Weasel"! Stolen... darling, you're a natural patron.
hugh(happy): Thank you! Also I made forty copies. I'm selling them to everyone who hates you.
npc(smug): Delicious. They'll fight over fakes and I keep the real one. Welcome to Vellenza.`);
M({ id: 'm2_patron', age: 2, main: true, first: true, order: 1, title: 'Patronage, Technically',
  desc: 'Vellenza runs on art and the people who pay for it. Steal a masterpiece, impress the Contessa, become a patron.',
  onStart: 'm2_arrive',
  steps: [
    { goto: 'vellenza', label: 'Travel to Vellenza' },
    { talk: 'contessa', say: 'm2_contessa', label: 'Meet the Contessa' },
    { interact: 'masterpiece', sprite: 'painting', region: 'vellenza', anchor: 'crime_1', verb: 'Borrow the masterpiece', crime: 'story_painting', spawn: [['musketeer', 2], ['fencer', 1]], say: 'm2_painting', label: 'Steal a masterpiece from the gallery' },
    { talk: 'contessa', say: 'm2_salon', label: 'Present your "acquisition" to the Contessa' },
  ], reward: { gold: 400, saltpeter: 3 }, next: 'm2_lucia' });

// ---------- MAIN 2.2 Lucia
D('m2_lucia_meet', 'lucia', `
npc: You want black powder? The Maestro's formula? It's MY formula. He stole my notebook.
npc(angry): Everything in his workshop is mine. The flying machine. The clockwork guards. The cookie press.
hugh(happy): Then let's get your notebook back! I love a good return policy.
npc: His workshop's guarded by clockwork sentries. My clockwork sentries. I built them too well.
hugh(smug): Don't worry. I'm very good at being punched by things.`);
D('m2_notebook', 'hugh', `
hugh(surprised): Lucia's notebook. Every page is brilliant. Every cover says "Property of Maestro Volo".
hugh(thinking): He's scratched out her name forty times. On one page he's just written "MINE" and drawn a duck.`);
D('m2_lucia_join', 'lucia', `
npc(happy): My notebook! My beautiful, scratched-out notebook!
hugh(happy): Come work for me. Full credit for everything. Your name on every invention.
npc(surprised): Even the ones that explode?
hugh(love): *Especially* the ones that explode.
npc(smug): Then you're going to need a lot of signs.`);
M({ id: 'm2_lucia', age: 2, main: true, order: 2, title: 'Credit Where It\'s Due',
  desc: 'Lucia Ferretti is the real inventor behind Maestro Volo. Recover her stolen notebook from his workshop.',
  steps: [
    { talk: 'lucia', say: 'm2_lucia_meet', label: 'Talk to the overlooked apprentice' },
    { interact: 'notebook', sprite: 'scroll', region: 'vellenza', anchor: 'crime_2', verb: 'Take the notebook back', spawn: [['clockwork_sentry', 2], ['musketeer', 1]], say: 'm2_notebook', label: 'Steal Lucia\'s notebook from the workshop' },
    { kill: 3, enemy: ['clockwork_sentry', 'musketeer', 'fencer', 'alchemist_bomber'], region: 'vellenza', label: 'Escape the workshop guards' },
    { talk: 'lucia', say: 'm2_lucia_join', label: 'Return the notebook to Lucia' },
  ], reward: { crew: 'lucia', weapon: 'flintlock', gold: 150 }, next: 'm2_powder' });

// ---------- MAIN 2.3 powder
D('m2_powder_brief', 'lucia', `
npc: The formula needs saltpeter. Lots. The alchemists hoard it in their workshops.
hugh(thinking): And with black powder we can fund research, arm the crew, and loosen some very tight safes.
npc: Also fireworks. I want fireworks. That's non-negotiable.`);
D('m2_powder_done', 'lucia', `
npc(happy): First batch! Smell that. That's the smell of the future. And of my eyebrows.
hugh(happy): The Contessa wants to buy all of it for her "fireworks display".
npc: She's going to blow up her cousin's villa, isn't she.
hugh(smug): I've asked her to sign a waiver. She signed it with a dagger.`);
M({ id: 'm2_powder', age: 2, main: true, order: 3, title: 'Black Powder, Black Market',
  desc: 'Gather saltpeter so Lucia can brew black powder. Then sell it to anyone with grudges and money (everyone).',
  steps: [
    { talk: 'lucia', say: 'm2_powder_brief', label: 'Ask Lucia about the formula' },
    { collect: 'saltpeter', n: 6, take: true, label: 'Gather saltpeter for the powder' },
    { talk: 'lucia', say: 'm2_powder_done', label: 'Bring the saltpeter to Lucia' },
  ], reward: { gold: 600, weapon: 'firepot', notoriety: 6 }, next: 'm2_volo' });

// ---------- MAIN 2.4 Maestro Volo
D('m2_volo_brief', 'contessa', `
npc: Darling, terrible news. Maestro Volo is furious. He's taken to the sky in his flying machine.
npc: He's threatening to drop "artistic statements" on the city. They're bombs.
hugh(thinking): Lucia built that machine. She'll know its weak point.
lucia: Left wing strut. I told him it was loose. He said "Genius doesn't need maintenance."
hugh(smug): Then let's do some maintenance.`);
D('m2_volo_done', 'contessa', `
npc(happy): Darling! He fell into my cousin's fountain. Wearing a wing. I've never been so happy.
lucia(happy): He's down! Grounded! And that's MY wing he's wearing!
hugh(happy): I've told the city who really built it. Your name is on the fountain now.
lucia(surprised): ...Thank you. Nobody has ever... thank you.
hugh(love): Credit where it's due. Always.
hugh(thinking): Next, we need steam, factories and coal. Lots of loud, dirty progress.
hugh: Research *Steam, Probably* at the techbench to advance the age!`);
M({ id: 'm2_volo', age: 2, main: true, order: 4, title: 'Grounded',
  desc: 'Maestro Volo has taken to the skies in Lucia\'s flying machine. Bring him down to earth.',
  steps: [
    { talk: 'contessa', say: 'm2_volo_brief', label: 'Hear the bad news from the Contessa' },
    { boss: 'maestro_volo', label: 'Defeat Maestro Volo and his flying machine' },
    { talk: 'contessa', say: 'm2_volo_done', label: 'Celebrate at the Contessa\'s salon' },
  ], reward: { gold: 800, saltpeter: 8, flag: 'story_age2_ready' } });

// ---------- SIDES
D('s2_poke_offer', 'pokewell_2', `
npc: Signore, I have a problem. Rival fencing schools mock the Pokewelli style. They call it "jabby".
npc(angry): It is NOT jabby. It is *refined jabbing*. Defeat their champions and restore our honor!
hugh(happy): Happy to help! I've always admired refined jabbing.`);
D('s2_poke_done', 'pokewell_2', `
npc(happy): The rival schools are humbled! The Pokewelli style reigns!
npc: *poke*
hugh(happy): Was that one celebratory?
npc: All pokes are celebratory, my friend. Some are also threatening. That one was both.`);
M({ id: 's2_poke', age: 2, giver: 'pokewell_2', title: 'Refined Jabbing', desc: 'Lorenzo Pokewelli wants the rival fencing schools humbled.', offer: 's2_poke_offer',
  steps: [{ kill: 3, enemy: ['fencer', 'musketeer'], region: 'vellenza', anchor: 'camp_2', spawn: [['fencer', 3]], label: 'Defeat the rival fencing champions' }, { talk: 'pokewell_2', say: 's2_poke_done', label: 'Return to Lorenzo' }],
  reward: { gold: 300, weapon: 'rapier' } });
D('s2_dealer_offer', 'vexwold_2', `
npc(smug): Have you seen my new collection? Forgeries. Of YOUR forgeries. I sell them for double.
hugh(surprised): You're forging my forgeries?
npc: And I'm telling everyone that yours are the fakes. Which they are. But mine are FAKER.
hugh(thinking): I respect the hustle. I'm also going to burn down your stall. Politely.`);
D('s2_dealer_burn', 'hugh', `
hugh(smug): One "Lady With a Slightly Smug Weasel" (fake of a fake). Into the canal.
hugh(happy): Forty more to go. I'll make it quick.`);
D('s2_dealer_done', 'vexwold_2', `
npc(angry): My stall! My fakes! Do you know how long it takes to forge a forgery?!
hugh(happy): About four minutes, if you have a chest printer. I can show you!
npc(angry): The Vexwolds will have their revenge. My heir will build... a railway! And run you OVER!
hugh(love): Can't wait!`);
M({ id: 's2_dealer', age: 2, giver: 'vexwold_2', requires: 'm2_patron', title: 'Fake News (Art Edition)', desc: 'Barnaby Vexwold VI is forging your forgeries. Shut down his stall.', offer: 's2_dealer_offer', accept: 'I\'ll take a look at your stall. Closely.',
  steps: [{ interact: 'vex_stall', sprite: 'painting', region: 'vellenza', anchor: 'crime_4', verb: 'Dispose of the fakes', crime: 'story_forgery', spawn: [['fencer', 2], ['musketeer', 1]], say: 's2_dealer_burn', label: 'Destroy Vexwold\'s fake-fake stall' }, { talk: 'vexwold_2', say: 's2_dealer_done', label: 'Give Vexwold your regards' }],
  reward: { gold: 450, flag: 'vexwold_grudge' } });
D('s2_alch_offer', 'gennaro', `
npc: Signore! I am THIS close to turning lead into gold. I just need more saltpeter. For... the gold.
hugh(thinking): Saltpeter doesn't turn into gold. Nothing really does, at this tech level.
npc(sad): ...
hugh(happy): But it does turn into black powder, which turns into money! Same result, more explosions.`);
D('s2_alch_done', 'gennaro', `
npc(surprised): It EXPLODED! And the explosion knocked over my neighbor's strongbox! Which had GOLD in it!
hugh(smug): Alchemy!
npc(happy): Lead into gold! I'm a genius! I'm going to do it again!
hugh(worried): Please don't do it again.`);
M({ id: 's2_alch', age: 2, giver: 'gennaro', title: 'The Great Work (Explodes)', desc: 'Fra Gennaro wants saltpeter for his lead-to-gold experiment. Science, sort of.', offer: 's2_alch_offer',
  steps: [{ collect: 'saltpeter', n: 4, take: true, label: 'Bring Fra Gennaro 4 saltpeter' }, { talk: 'gennaro', say: 's2_alch_done', label: 'Watch the experiment' }],
  reward: { gold: 520 } });
