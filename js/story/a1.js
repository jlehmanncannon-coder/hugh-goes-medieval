// AGE 1: The Feudal Bit (castlereach). Buy a knighthood, recruit Sir Wobble, rob the treasury,
// dismantle Baron Bastion and his walking siege tower.
import { R } from '../core/registry.js';
import { D, M, hasCrew } from './util.js';
import { fenceDialogue } from './a0.js';

R.npcs.pokewell_1 = { id: 'pokewell_1', name: 'Agnes Pokewell', title: 'Royal Prodder, 3rd Class', color: '#c8a070', region: 'castlereach', anchor: 'npc_1',
  look: { skin: '#f0c0a0', hair: '#8a4a2a', hairStyle: 'braid', hat: 'helmet', hatColor: '#9aa4b0', shirt: '#7a3a3a', trim: '#ffc53d', pants: '#4a3a2a', acc: 'spear', body: 'broad', brows: 'thick', nose: true },
  dialogue: 'agnes_idle', ambient: ['The family journal says: "poke the shiny one".', 'Halt! Er. Carry on. But slower.', 'Prodding is an art. And a science. Mostly an art.', 'I\'ve got me eye on you, Sir Lamp.'] };
R.npcs.sir_wobble = { id: 'sir_wobble', name: 'Sir Wobble', title: 'Knight (Technically)', color: '#9ab0d8', region: 'castlereach', anchor: 'npc_2', when: s => !hasCrew('sir_wobble') || s.age === 1,
  look: { skin: '#f8d0b0', hair: '#e8c860', hairStyle: 'mop', hat: 'helmet', hatColor: '#c8d0d8', plume: '#e0364c', shirt: '#b8c0c8', trim: '#3a5ab8', pants: '#8a909a', acc: 'sword', body: 'tall', eyes: 'wide', brows: 'normal', blush: true },
  mood: 'worried', dialogue: 'wobble_idle', ambient: ['I am VERY brave. From here.', 'Is that a wasp? Is that a WASP?', 'My armor is for show. And for hiding in.', 'Ha! Fear not! Unless it\'s scary. Then fear a bit.'] };
R.npcs.steward_quill = { id: 'steward_quill', name: 'Steward Marjory Quill', title: 'Castle Steward (Fed Up)', color: '#d8a0c0', region: 'castlereach', anchor: 'npc_3',
  look: { skin: '#f0c8b0', hair: '#4a2a2a', hairStyle: 'bun', shirt: '#4a3a6a', trim: '#ffc53d', pants: '#3a2a4a', acc: 'quill', body: 'thin', eyes: 'sleepy', glasses: true },
  dialogue: 'quill_idle', ambient: ['Forty years I\'ve kept these books. Forty.', 'The Baron wants a tax on taxes. Again.', 'If anyone needs me, I\'ll be quietly seething.', 'Another moat? We have three moats.'] };
R.npcs.vexwold_1 = { id: 'vexwold_1', name: 'Barnaby Vexwold III', title: 'Jousting Promoter', color: '#b87ad8', region: 'castlereach', anchor: 'npc_4',
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', beard: 'twirl', hat: 'crown', shirt: '#6a3a8a', trim: '#ffc53d', pants: '#3a2a4a', cape: '#3a1a4a', body: 'thin', eyes: 'squint' },
  dialogue: 'vex1_idle', ambient: ['Jousting! Twice daily! Splinters guaranteed!', 'My grandfather\'s grandfather warned me about you.', 'Vexwold Tournaments: where the lance goes in and the money comes out.'] };
R.npcs.tobias = { id: 'tobias', name: 'Brother Tobias', title: 'Monk, Copyist, Perfectionist', color: '#c8b080', region: 'castlereach', anchor: 'npc_5',
  look: { skin: '#f0c8a0', hair: '#8a6a4a', hairStyle: 'bald', beard: 'none', shirt: '#7a5a3a', pants: '#6a4a2a', belt: '#e8dcc0', acc: 'quill', body: 'round', eyes: 'sleepy' },
  dialogue: 'tobias_idle', ambient: ['Shh. I am illuminating.', 'Eleven years on one letter "Q". It is a very good Q.', 'Vow of silence starts tomorrow. Today I chat.'] };
R.npcs.fence_1 = { id: 'fence_1', name: 'Madame Ledger', title: 'Fence (Discreet)', color: '#c0a060', region: 'castlereach', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { skin: '#f0c8a8', hair: '#3a1a2a', hairStyle: 'long', hat: 'wimple', hatColor: '#5a3a5a', shirt: '#5a3a5a', pants: '#3a2a3a', acc: 'ledger', body: 'normal', eyes: 'squint' },
  dialogue: 'fence_1', ambient: ['Everything is accounted for. Just not legally.', 'I have a ledger. You don\'t want to be in it.'] };
fenceDialogue('fence_1', 'fence_1', 'Madame Ledger', `
npc: Sir Hugh. Your reputation precedes you. Mostly as screaming.
hugh(happy): Thank you! I'd like to buy things and sell other things that are definitely mine.
npc: Of course. I record every sale in my ledger. In a cipher. That I then burn.`);

D('agnes_idle', 'pokewell_1', `
npc: The family journal's very clear. Ned Pokewell's rule: "Every Pokewell pokes the shiny one."
hugh(happy): Agnes! Lovely to meet you. Go ahead.
npc: *poke*
npc(surprised): Solid. Huh. Gran said you'd be solid.
hugh(love): Two hundred years and your family still remembers me. That's customer loyalty.`);
D('wobble_idle', 'sir_wobble', `
npc(worried): Who goes there! Friend or foe? Please say friend. Please.
hugh(happy): Friend!
npc(happy): Oh thank goodness. I mean: HA! A wise choice, for I am terrifying.`);
D('quill_idle', 'steward_quill', `
npc: Sir Hugh. If you're here to rob the Baron, please do it quietly. I'm doing his accounts.
hugh(smug): I'll keep the noise to a professional minimum.`);
D('vex1_idle', 'vexwold_1', `
npc(angry): YOU. The tin demon from the family tapestry!
hugh(surprised): There's a tapestry?
npc: Forty feet long. It's mostly my ancestor shaking his fist at a lamp.
hugh(love): I'd love to see it! Is the lamp me? I bet the lamp is me.`);
D('tobias_idle', 'tobias', `
npc: Hush, Sir Hugh. Every word I copy must be perfect.
hugh(thinking): You've spelled "Baron" as "Barren" on every page.
npc(surprised): ...
npc(sad): Eleven years.`);

// ---------- MAIN 1.1: knighthood
D('m1_arrive', 'hugh', `
hugh(happy): Castlereach! Stone walls, iron gates and a baron who taxes everything that moves.
hugh(thinking): My Swarm projection says we need iron, organized labor and fewer people dying of "bad air".
hugh(smug): First, let's go make friends with someone who hates the Baron. That's everyone. Pick one.`);
D('m1_quill', 'steward_quill', `
npc: You want into the castle treasury? Ha. Three doors, two moats and one very bored guard.
npc: And only knights may enter the inner keep. You're a... lamp in a cloak.
hugh(thinking): How does one become a knight?
npc: Valor, honor, years of service, or three hundred gold to the Heraldry Office.
hugh(happy): I'll take the last one! I'm very busy.
npc(smug): You'll fit right in.`);
D('m1_knighted', 'steward_quill', `
npc: Kneel. Right. By the authority of a receipt, I dub thee "Sir Hugh of the Bog".
hugh(love): Sir Hugh! I'll put it on everything. Mugs. The cave. My forehead.
ethics: ⚠ Notice: You have purchased a noble title with stolen money.
hugh(smug): Technically I purchased it with *refunded* money. Snoozed for {snooze}.
npc: Now. About that treasury. I hate the Baron more than you could possibly imagine.
hugh(happy): Oh, I can imagine a lot. Let's be colleagues!`);
M({ id: 'm1_court', age: 1, main: true, first: true, order: 1, title: 'An Audience With Nobody',
  desc: 'Castlereach is ruled by Baron Bastion, who taxes everything including taxes. Get inside his circle by buying the cheapest available nobility.',
  onStart: 'm1_arrive',
  steps: [
    { goto: 'castlereach', label: 'Travel to Castlereach' },
    { talk: 'steward_quill', say: 'm1_quill', label: 'Find the disgruntled castle steward' },
    { gold: 300, take: true, label: 'Pay the Heraldry Office for a knighthood' },
    { talk: 'steward_quill', say: 'm1_knighted', label: 'Get dubbed by Steward Quill' },
  ], reward: { iron: 3, flag: 'sir_hugh' }, next: 'm1_wobble' });

// ---------- MAIN 1.2: Sir Wobble
D('m1_wobble_meet', 'sir_wobble', `
npc(worried): Sir Hugh! Fellow knight! Please help. I'm about to lose my knighthood.
hugh(thinking): Did you also buy it?
npc(sad): Inherited it. But the Code says I must slay a beast within a year, or I'm demoted to "Mister".
npc(worried): There's a wyvern. It's huge. And bitey. And I've been "preparing" for eleven months.
hugh(happy): I'll help! You can watch from somewhere safe.
npc(happy): Behind that tree? That tree has been very good to me.`);
D('m1_wobble_join', 'sir_wobble', `
npc(happy): You slew it! I mean... WE slew it. I mean, I was there. Spiritually.
hugh(smug): I'll put "Sir Wobble assisted" in the report.
npc: The Code says I now owe you a life debt. That means I follow you everywhere.
hugh(worried): Into danger?
npc(worried): Near danger. Adjacent to danger. I'll guard the snacks.
hugh(love): Welcome to the crew! The cave is damp but the geese are friendly. That's a lie.`);
M({ id: 'm1_wobble', age: 1, main: true, order: 2, title: 'A Knight to Remember',
  desc: 'Sir Wobble must slay a beast or lose his knighthood. He would like you to do it. He will watch. From behind a tree.',
  steps: [
    { talk: 'sir_wobble', say: 'm1_wobble_meet', label: 'Talk to the trembling knight' },
    { kill: 1, enemy: ['wyvern'], region: 'castlereach', anchor: 'camp_3', spawn: [['wyvern', 1]], label: 'Slay the wyvern (Sir Wobble supervises)' },
    { talk: 'sir_wobble', say: 'm1_wobble_join', label: 'Tell Sir Wobble the good news' },
  ], reward: { crew: 'sir_wobble', gold: 120 }, next: 'm1_heist' });

// ---------- MAIN 1.3: treasury heist
D('m1_heist_brief', 'steward_quill', `
npc: The treasury plans are kept in the guardhouse. I'd fetch them, but I'd be stabbed.
hugh(happy): I get stabbed all the time! It's fine. I have flasks.
npc: Get the plans, crack the treasury, and get out before the Baron's guard sees you.
hugh(thinking): And you get?
npc(smug): The satisfaction. And thirty percent.
hugh(smug): Twenty-five, and I'll throw in a newsletter.
npc: ...What's a newsletter?`);
D('m1_plans', 'hugh', `
hugh(thinking): Treasury blueprints. Three doors, two moats, one guard...
hugh(surprised): And a note in the margin: "Gerald the guard is asleep after lunch."
hugh(happy): Security through Gerald. Classic.`);
D('m1_vault', 'hugh', `
hugh(happy): Hello, treasury! I'm here to perform a routine audit. Of your contents. Into my sack.
hugh(surprised): Wait. It's... nearly empty? Just IOUs. "IOU 4,000 gold. Love, the Baron."
hugh(thinking): He's been borrowing from himself to fund... a siege tower. That walks.`);
D('m1_heist_done', 'steward_quill', `
npc: Well? How much?
hugh(sad): Not much. He spent it all on a giant walking siege tower.
npc(angry): THE TOWER. I KNEW it. He said it was a "garden shed".
hugh(thinking): A man who put his entire fortune into a building that walks.
hugh(smug): That's either genius or a cry for help. Either way, it's a target.`);
M({ id: 'm1_heist', age: 1, main: true, order: 3, title: 'The Treasury Job',
  desc: 'Steal the treasury plans, crack Baron Bastion\'s treasury and escape his guard.',
  steps: [
    { talk: 'steward_quill', say: 'm1_heist_brief', label: 'Plan the heist with Steward Quill' },
    { interact: 'plans', sprite: 'scroll', region: 'castlereach', anchor: 'crime_2', verb: 'Steal the plans', spawn: [['man_at_arms', 2]], say: 'm1_plans', label: 'Steal the treasury plans from the guardhouse' },
    { interact: 'treasury', sprite: 'safe', region: 'castlereach', anchor: 'crime_3', verb: 'Crack the treasury', crime: 'story_treasury', spawn: [['man_at_arms', 2], ['crossbowman', 2], ['knight_heavy', 1]], say: 'm1_vault', fx: 'coins', label: 'Crack the Baron\'s treasury' },
    { kill: 5, enemy: ['man_at_arms', 'crossbowman', 'knight_heavy', 'war_dog'], region: 'castlereach', label: 'Escape the castle guard' },
    { talk: 'steward_quill', say: 'm1_heist_done', label: 'Report to Steward Quill' },
  ], reward: { gold: 400, iron: 6, notoriety: 8 }, next: 'm1_baron' });

// ---------- MAIN 1.4: Baron Bastion
M({ id: 'm1_baron', age: 1, main: true, order: 4, title: 'Siege the Day',
  desc: 'Baron Bastion is coming for you in his walking siege tower. Bring it down.',
  steps: [
    { talk: 'steward_quill', say: { speaker: 'steward_quill', lines: `
sir_wobble(worried): Hugh! The Baron's challenged you! He says you're "a lamp with ideas above its station".
hugh(happy): That's fair, actually.
sir_wobble(worried): He's coming in the TOWER. It has legs, Hugh. LEGS. I'll be behind my tree.
npc: The Baron's waiting beyond the gate. In his tower. Which he insists on calling "the shed".
hugh(happy): Thank you, Marjory. If I don't come back, sell my cave to Mildred.
npc: Mildred already owns your cave. She showed me the paperwork.` }, label: 'Talk to Steward Quill' },
    { boss: 'baron_bastion', label: 'Defeat Baron Bastion and his walking tower' },
    { talk: 'steward_quill', say: { speaker: 'steward_quill', lines: `
npc(happy): The tower's down! The Baron's in the moat! I've never been happier in my life!
hugh(happy): The castle needs new management. Someone organized, fair and very tired.
npc(surprised): Me?
hugh(smug): You. I'll just take a small administrative fee. Forever.
npc: ...Fine. Better than him.
hugh(thinking): Next we need art, banking and gunpowder. Let's skip ahead a couple of centuries.
hugh: Research *Renaissance Patch Notes* at the techbench to advance the age!` }, label: 'Celebrate with the new management' },
  ], reward: { gold: 500, iron: 8, flag: 'story_age1_ready' } });

// ---------- SIDE: Agnes
D('s1_poke_offer', 'pokewell_1', `
npc: I've me Royal Prodder exam tomorrow. Practical part: clear the war dogs from the kennels.
npc(worried): Problem is, the dogs don't respect the prod.
hugh(happy): I'll help you study! Hands-on learning is the best learning.`);
D('s1_poke_done', 'pokewell_1', `
npc(happy): Kennels clear! I'll pass for sure!
hugh(happy): Congratulations, Agnes!
npc: Final question on the exam's "prod a suspicious person". Stand still.
npc: *poke*
hugh(love): Full marks.`);
M({ id: 's1_poke', age: 1, giver: 'pokewell_1', title: 'Prodding Credentials', desc: 'Agnes Pokewell needs the castle kennels cleared for her Royal Prodder exam.', offer: 's1_poke_offer',
  steps: [{ kill: 4, enemy: ['war_dog', 'man_at_arms', 'crossbowman'], region: 'castlereach', anchor: 'camp_2', spawn: [['war_dog', 4]], label: 'Clear the war dogs from the kennels' }, { talk: 'pokewell_1', say: 's1_poke_done', label: 'Tell Agnes she can study now' }],
  reward: { gold: 150, iron: 3 } });
// ---------- SIDE: rigged joust
D('s1_joust_offer', 'vexwold_1', `
npc: Let us put the family feud aside. For profit. My two champions are fixing tomorrow's joust.
npc: They want a bigger cut. I want them... gently removed. You're good at "gently".
hugh(thinking): Is this a trap?
npc(smug): Everything is a trap if you're cynical. Be optimistic!`);
D('s1_joust_done', 'vexwold_1', `
npc: Well done. Your fee is... the honour of working for a Vexwold.
hugh(happy): I accept honour as payment! Alongside this coin purse I just took off your belt.
npc(angry): Not AGAIN. How do you keep DOING that.
hugh(smug): Your family keeps gloating with its pockets open. It's genetic.
npc(angry): My grandson will avenge this! He'll be terrible! I'll make sure of it!`);
M({ id: 's1_joust', age: 1, giver: 'vexwold_1', requires: 'm1_court', title: 'Rigged Joust', desc: 'Barnaby Vexwold III wants his greedy jousting champions removed. Get paid. Somehow.', offer: 's1_joust_offer',
  steps: [{ kill: 2, enemy: ['knight_heavy'], region: 'castlereach', anchor: 'camp_4', spawn: [['knight_heavy', 2]], label: 'Unhorse the crooked champions' }, { talk: 'vexwold_1', say: 's1_joust_done', label: 'Collect from Vexwold III' }],
  reward: { gold: 260, flag: 'vexwold_grudge' } });
// ---------- SIDE: Brother Tobias
D('s1_typo_offer', 'tobias', `
npc(sad): Crossbowmen stole three pages of my manuscript. For kindling!
npc: It's the Abbey's history of Castlereach. All eleven years of it. Please, Sir Hugh.
hugh(happy): I'll get them back! And I won't mention the "Barren" thing again.
npc: You just did.`);
D('s1_typo_pages', 'hugh', `
hugh(thinking): Three pages. Lovely lettering. Margins full of tiny drawings of snails fighting knights.
hugh(smug): I've corrected "Barren" to "Baron". I've left the snails. The snails are perfect.`);
D('s1_typo_done', 'tobias', `
npc(happy): My pages! And... you fixed the spelling?
hugh(happy): Free of charge! Also I added a footnote: "Written with help from Sir Hugh".
npc: I'm going to take a vow of silence now, because I don't know what to say.`);
M({ id: 's1_typo', age: 1, giver: 'tobias', title: 'Illuminated Theft', desc: 'Brother Tobias\'s manuscript pages were stolen by crossbowmen. For kindling.', offer: 's1_typo_offer',
  steps: [
    { kill: 3, enemy: ['crossbowman', 'man_at_arms', 'war_dog'], region: 'castlereach', anchor: 'camp_1', spawn: [['crossbowman', 3]], label: 'Defeat the kindling thieves' },
    { interact: 'pages', sprite: 'scroll', region: 'castlereach', anchor: 'camp_1', offset: { x: 36, y: 28 }, verb: 'Recover the pages', say: 's1_typo_pages', label: 'Recover the manuscript pages' },
    { talk: 'tobias', say: 's1_typo_done', label: 'Return the pages to Brother Tobias' },
  ], reward: { gold: 180, iron: 2 } });
