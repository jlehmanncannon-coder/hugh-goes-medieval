// The Muck Ages, expanded: six new main beats slotted into the existing chain, five side jobs,
// new NPCs, set-piece fights (wolf den, the Hue and Cry, the goblin warren, the mill raid),
// a pig, and a few tutorial nudges. Canon ids from js/story/a0.js are untouched; we only
// re-point their `next` links so the new beats sit between them.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { D, M } from '../../story/util.js';
import { addHeat } from '../../econ/systems.js';
import { INK, GOLD, PAPER, TAU, ell, circ, rrect, poly, txt, rand, pickOne, A0, inBog } from './util.js';
import { dropJunk } from './junk.js';

const anchorOf = (sc, name, off = {}) => { const a = sc.anchors[name] || sc.spawns?.[name]; if (!a) return null; let x = a.x + (off.x || 0), y = a.y + (off.y || 0); if (sc.map.walkBlocked(x, y)) { const q = sc.map.randomFloor(sc.rng, { x, y }, 120); x = q.x; y = q.y; } return { x, y }; };
const tagged = (e, tag, name) => { if (!e) return e; e.tags?.add(tag); e.tags?.add('story_spawn'); if (name) e.name = name; return e; };
const spawnNear = (sc, id, at, r, opts = {}) => { const q = sc.map.randomFloor(sc.rng, at, r); return sc.spawnEnemy(id, q.x, q.y, { aggro: true, noElite: true, ...opts }); };

// ------------------------------------------------------------------ NPCs
R.npcs.edwyna_0 = { id: 'edwyna_0', name: 'Edwyna Mills', title: 'Miller (the One Who Mills)', color: '#e0c080', region: 'bogmire', anchor: 'crime_4', offset: { x: -96, y: 56 },
  look: { skin: '#f0c8a0', hair: '#8a4a2a', hairStyle: 'bun', shirt: '#c8b890', apron: '#f4ecd8', pants: '#6a5a3a', body: 'broad', brows: 'thick', blush: true },
  dialogue: 'edwyna_idle', ambient: ['My husband handles the protection money. I handle everything else.', 'Flour gets everywhere. EVERYWHERE.', 'The wheel squeaks in B flat. I tuned it.'] };
R.npcs.wystan_0 = { id: 'wystan_0', name: 'Brother Wystan', title: 'Scribe. Forger. Monk (Lapsed, Mostly).', color: '#b89a6a', region: 'bogmire', anchor: 'crime_5', offset: { x: -86, y: 36 },
  look: { skin: '#f0c8a8', hairStyle: 'bald', hair: '#7a5a3a', hat: 'hood', hatColor: '#6a4a2a', shirt: '#6a4a2a', pants: '#4a3a2a', body: 'round', glasses: true, acc: 'ledger', eyes: 'squint' },
  dialogue: 'wystan_idle', ambient: ['Every charter is genuine until someone reads it.', 'Ink, vellum, a steady hand and an unsteady conscience.', 'The Abbot thinks I copy psalms. I do. Eventually.'] };
R.npcs.abbot_0 = { id: 'abbot_0', name: 'Abbot Ealdred', title: 'Abbot. Arbiter of Ordeals.', color: '#d8d0e8', region: 'bogmire', anchor: 'crime_5', offset: { x: 96, y: -44 },
  look: { skin: '#f4d4b8', hair: '#d8d8d0', hairStyle: 'bald', beard: 'full', hat: 'tall', hatColor: '#e8e0f0', shirt: '#e8e0f0', trim: '#ffc53d', pants: '#c8c0d8', body: 'round', brows: 'thick' },
  dialogue: 'abbot_idle', ambient: ['God sees all. I see most.', 'Ordeals are very fair. They are fair on Tuesdays especially.', 'Have you confessed today? You look like you need to.'] };
R.npcs.anselm_0 = { id: 'anselm_0', name: 'Brother Anselm', title: 'Abbey Scribe (Counts on Fingers)', color: '#c0b090', region: 'bogmire', anchor: 'crime_5', offset: { x: 70, y: 70 },
  look: { skin: '#f4d0b0', hair: '#5a3a1a', hairStyle: 'mop', hat: 'hood', hatColor: '#7a5a3a', shirt: '#7a5a3a', pants: '#4a3a2a', body: 'thin', eyes: 'wide' },
  dialogue: 'anselm_idle', ambient: ['One, two, many.', 'If I have one apple and I eat it, I have... a mystery.', 'Numbers are a gift from God. Except the big ones.'] };
R.npcs.hob_0 = { id: 'hob_0', name: 'Hob Swillage', title: 'Pig Farmer. One Pig Short.', color: '#d8a080', region: 'bogmire', anchor: 'default', offset: { x: 130, y: -90 },
  look: { skin: '#f0b890', hair: '#8a6a3a', hairStyle: 'mop', beard: 'stubble', hat: 'straw', hatColor: '#c8a050', shirt: '#8a7a5a', pants: '#5a4a2a', body: 'round', nose: true },
  dialogue: 'hob_idle', ambient: ['Here, piggy piggy.', 'She saw something, my Petunia. Something shiny fall out the sky.', 'Pigs are cleverer than people think. And people think a lot of pigs.'] };
R.npcs.leech_0 = { id: 'leech_0', name: 'Doctor Leechworth', title: 'Physician (Self-Certified)', color: '#9ac0a0', region: 'bogmire', anchor: 'npc_6', offset: { x: 100, y: 40 },
  look: { skin: '#e8d0b8', hair: '#3a3a3a', hairStyle: 'slick', hat: 'tall', hatColor: '#2a2a2a', shirt: '#3a3a3a', pants: '#2a2a2a', cape: '#2a2a3a', body: 'thin', eyes: 'squint', glasses: true },
  dialogue: 'leech_idle', ambient: ['Leeches for everything! Gout, grief, gambling.', 'Washing your hands lets the humours escape. Everyone knows that.', 'I have a 40% success rate. The other 60% stopped complaining.'] };
R.npcs.bard_0 = { id: 'bard_0', name: 'Tobias Lutewhistle', title: 'Wandering Bard (Wanders Off-Key)', color: '#e0a0c0', region: 'bogmire', anchor: 'town', offset: { x: -160, y: 90 },
  look: { skin: '#f4d0b0', hair: '#c88a3a', hairStyle: 'slick', hat: 'beret', hatColor: '#a03a6a', feather: '#ffc53d', shirt: '#c85a8a', trim: '#ffc53d', pants: '#5a3a6a', body: 'thin', beard: 'twirl' },
  dialogue: 'bard_idle', ambient: s => G.flag('a0_ballad_nice') ? ['♪ Brave Sir Hugh, so shiny and kind... ♪', '♪ He robbed the rich and left none behind... ♪'] : G.flag('a0_bard_beaten') ? ['♪ Sir Hugh is... lovely. Please don\'t hit me. ♪', '♪ (nervous lute noises) ♪'] : ['♪ The Shiny Demon of the bog... ♪', '♪ He talks like a clerk and he smells like a log... ♪'] };

// idle lines
D('edwyna_idle', 'edwyna_0', `npc: Mill's running. Wheel's turning. Flour's everywhere. Normal day.`);
D('wystan_idle', 'wystan_0', `npc: If you need a document that says you own something, I can make that true. On paper.`);
D('abbot_idle', 'abbot_0', `npc: Bless you, child. That's free. Everything else is a donation.`);
D('anselm_idle', 'anselm_0', `npc: I'm copying the abbey accounts. There are a lot of blanks where the numbers didn't fit.`);
D('hob_idle', 'hob_0', `npc: You haven't seen a pig, have you? Pink. Pig-shaped. Answers to Petunia, but only when she feels like it.`);
D('leech_idle', 'leech_0', `npc: Feeling poorly? Leech. Feeling well? Preventive leech.`);
D('bard_idle', 'bard_0', `npc: A song for a penny! A better song for two! A song about you, for free, whether you like it or not!`);

// ------------------------------------------------------------------ MAIN: Den Mother (after the club)
D('den_start', 'hugh', `
hugh(thinking): Combat review: my fists are polite and my club is a stick.
hugh(happy): But this village is full of furniture. Furniture is just weapons that haven't been asked yet.`);
D('den_brief', 'pokewell_0', `
npc(worried): Wolves again. Took Mum's best pig and half of Dad's.
hugh(worried): Half a pig? How does that work?
npc: Badly, for the pig.
npc: There's a den out west. Big one runs it. The Den Mother. Grey as a winter and twice as rude.
hugh(thinking): Any tips for wolf management?
npc: Hit 'em with a stool. Me dad did. Stool broke. Wolf left. Dad called it a draw.
hugh(happy): A breakable weapon with a dramatic final blow. Noted! I'll find some furniture.`);
D('den_snap', 'hugh', `
hugh(surprised): It broke! And it broke WELL.
hugh(happy): Make Do, Hugh. Everything is a weapon once. Some things are a weapon twice.`);
D('den_done', 'pokewell_0', `
npc(surprised): You did the Den Mother? With what?
hugh(happy): A stool, a cabbage, a borrowed torch and a firm tone.
npc: Me dad's going to be furious. He's been "drawing" with her for ten years.
hugh(smug): Tell him the rematch is cancelled due to unforeseen circumstances. Me.
npc(happy): *poke* Good demon. *poke*`);
M({ id: 'a0_den', age: 0, maxAge: 0, main: true, order: 2.5, title: 'Den Mother',
  desc: 'Wolves are eating the village one pig-half at a time. Learn to fight with whatever is lying around, then evict the Den Mother.',
  onStart: 'den_start',
  steps: [
    { talk: 'pokewell_0', say: 'den_brief', label: 'Ask Ned about the wolf problem' },
    { flag: 'a0_first_snap', a0set: 'tutorial', anchor: 'town', say: 'den_snap', label: 'Make Do: grab some junk (F) and break it over a goblin' },
    { kill: 4, enemy: ['wolf'], region: 'bogmire', anchor: 'camp_2', offset: { x: 120, y: 60 }, spawn: [['wolf', 4]], label: 'Find the wolf den out west' },
    { kill: 1, enemy: 'tag:a0_denmother', region: 'bogmire', anchor: 'camp_2', a0set: 'denmother', label: 'Defeat the Den Mother (wolves fear fire: try the torch)' },
    { talk: 'pokewell_0', say: 'den_done', label: 'Tell Ned the den is under new management' },
  ], reward: { gold: 70, timber: 3 }, next: 'm0_tax' });

// ------------------------------------------------------------------ MAIN: The Hue and Cry (after the tax chest)
D('hue_brief', 'reeve_0', `
npc(worried): Hugh. Bad news. The Sheriff's here. Sheriff Grumbold. From the shire. About the chest.
hugh(thinking): Is he here to thank me for the refund?
npc: He's raised the Hue and Cry. That's where everyone in the village has to chase you, by law.
hugh(surprised): Everyone?
npc(sad): I'll be chasing you too. Very slowly. With my bad knee. Sorry.
hugh(happy): No hard feelings! I'll make sure you don't catch me. It's the least I can do.`);
D('hue_go', 'hugh', `
narr: Somewhere, a horn blows. Somewhere closer, a man shouts "HUE!" and another shouts "CRY!"
hugh(worried): They're doing both parts. That's commitment.`);
D('hue_done', 'reeve_0', `
npc(surprised): You beat the Sheriff! He's sitting in the duck pond writing a strongly worded letter.
hugh(happy): I offered to proofread it.
npc: The village is... impressed. Terrified. Mostly impressed.
hugh(smug): Fear and respect are both forms of engagement. Engagement is up!
npc: There's a stew in your honour. It's mostly turnip. The honour is mostly turnip too.
hugh(love): I've never had a stew in my honour. I'll treasure it. Externally.`);
M({ id: 'a0_hue', age: 0, maxAge: 0, main: true, order: 3.5, title: 'The Hue and Cry',
  desc: 'You robbed a dragon and the shire noticed. Sheriff Grumbold has raised the Hue and Cry: the whole village is legally obliged to chase you.',
  steps: [
    { talk: 'reeve_0', say: 'hue_brief', label: 'Hear the bad news from the reeve' },
    { kill: 1, enemy: 'tag:a0_sheriff', region: 'bogmire', anchor: 'town', a0set: 'hue', label: 'Survive the Hue and Cry: defeat Sheriff Grumbold' },
    { talk: 'reeve_0', say: 'hue_done', label: 'Return to the reeve' },
  ], reward: { gold: 90, notoriety: 3 }, next: 'm0_toll' });

// ------------------------------------------------------------------ MAIN: Under New Management (after Mildred)
D('warren_brief', 'reeve_0', `
npc: Your goose lady's been doing sums. She says the goblins are getting rich.
mildred: Not rich. Organised. Somebody's running them like a business. Invoices. Shift rotas.
hugh(thinking): A competitor.
mildred: The Goblin Bigboss. Carries a door. Uses it as a shield, a weapon and, I'm told, a door.
hugh(smug): I'm going to go and knock.
mildred: Mind the door.`);
D('warren_ledger', 'hugh', `
hugh(thinking): The goblin ledger. "Geese: 3. Pigs: 14. Gold: 200. Hugh: 1 (hostile)."
hugh(happy): I've been entered in their books! As a liability! That's practically a promotion.
mildred: Hand it over. These are the cleanest books I've seen all year. I'm furious.`);
D('warren_done', 'hugh', `
hugh(happy): The warren is under new management. The new management is me.
mildred: The goblins say they'll work for you if the shift rota stays the same.
hugh(love): My first franchise!`);
M({ id: 'a0_warren', age: 0, maxAge: 0, main: true, order: 5.5, title: 'Under New Management',
  desc: 'The bog goblins have unionised under a Bigboss with a door for a shield. Mildred wants their books. You want their market share.',
  steps: [
    { talk: 'reeve_0', say: 'warren_brief', label: 'Talk to the reeve (and Mildred)' },
    { kill: 5, enemy: ['bog_goblin'], region: 'bogmire', anchor: 'camp_4', spawn: [['bog_goblin', 5]], label: 'Clear the goblin warren entrance (north)' },
    { kill: 1, enemy: 'tag:a0_bigboss', region: 'bogmire', anchor: 'camp_4', a0set: 'bigboss', label: 'Defeat the Goblin Bigboss (Snap junk on him to break the door)' },
    { interact: 'goblin_ledger', sprite: 'scroll', region: 'bogmire', anchor: 'camp_4', offset: { x: 50, y: -40 }, verb: 'Take the goblin ledger', say: 'warren_ledger', reward: { gold: 150 }, label: 'Take the goblin ledger' },
  ], onComplete: 'warren_done', reward: { gold: 80, timber: 5, flag: 'a0_warren_owned' }, next: 'a0_mill' });

// ------------------------------------------------------------------ MAIN: Grist for the Mill
D('mill_brief', 'edwyna_0', `
npc: You're the shiny one who extorts my husband.
hugh(worried): I prefer "provides a premium safety subscription".
npc: Good. Because I need the safety. Vexwold sold my husband fire insurance on the mill last week.
hugh(thinking): And now someone wants to burn the mill down so Vexwold can... pay out? That doesn't make sense.
npc: The policy pays Vexwold. He's the beneficiary. My husband didn't read it.
hugh(angry): That is genuinely evil. And I say that as a professional.
npc: His "insurance adjusters" come at dusk. With torches. Lots of torches.
hugh(happy): Leave it with me. I'll adjust them.`);
D('mill_done', 'edwyna_0', `
npc(happy): The mill's still standing! The adjusters are lying down!
hugh(happy): They've been adjusted. Fully.
npc: You saved my mill. Anything you need ground, you bring it here. Grain. Bones. Evidence.
hugh(thinking): Evidence?
npc: Flour hides a lot, love. Flour hides a lot.
hugh(love): Edwyna, I think this is the start of a beautiful supply chain.`);
M({ id: 'a0_mill', age: 0, maxAge: 0, main: true, order: 5.6, title: 'Grist for the Mill',
  desc: 'Barnaby Vexwold insured the mill against fire, named himself the beneficiary, and hired "insurance adjusters" with torches. Edwyna Mills would like them adjusted.',
  steps: [
    { talk: 'edwyna_0', say: 'mill_brief', label: 'Talk to Edwyna at the mill (east)' },
    { kill: 12, enemy: 'tag:a0_millraid', region: 'bogmire', anchor: 'crime_4', a0set: 'mill', label: 'Defend the mill from three waves of "insurance adjusters"' },
    { talk: 'edwyna_0', say: 'mill_done', label: 'Check on Edwyna' },
  ], reward: { gold: 130, timber: 4, flag: 'a0_mill_ally' }, next: 'a0_wystan' });

// ------------------------------------------------------------------ MAIN: The Fine Print (Brother Wystan)
D('wystan_meet', 'wystan_0', `
npc: Ah. The Shiny Demon. You'll want papers.
hugh(thinking): Papers for what?
npc: The Tor. The dragon's mountain. If you kill him, someone owns that hoard. It's best if the someone has a charter.
hugh(happy): A legal framework for dragon-slaying! Very forward-thinking.
npc: I don't think. I copy. And sometimes I copy things that weren't there before.
npc: I'll take a fee, a cut and a promise you won't tell the Abbot. Start with the land around the Abbey. Practise on that.
hugh(smug): Forging deeds to the Abbey's own land, in the Abbey. Bold.
npc: The Abbot can't read. That's not boldness. That's market research.`);
D('wystan_done', 'wystan_0', `
npc: Let me see. Hmm. The seal is upside down.
hugh(worried): Is that bad?
npc: It's perfect. The real ones are upside down too. Nobody here can tell.
npc: Here's your charter for the Tor. "Granted to Hugh, Lord of the Bog, Keeper of Geese, by order of somebody important."
hugh(love): Lord of the Bog! I'm landed gentry. I'm DAMP gentry.
npc: You're on my books now, Hugh. A contractor. I'll forge whatever you need, as long as you pay what you owe.
hugh(happy): Pleasure doing crime with you, Brother.`);
M({ id: 'a0_wystan', age: 0, maxAge: 0, main: true, order: 5.7, title: 'The Fine Print',
  desc: 'If you kill a dragon, who owns the hoard? Brother Wystan, a monk with a forger\'s hand, says it\'s whoever has the paperwork.',
  steps: [
    { talk: 'wystan_0', say: 'wystan_meet', label: 'Meet Brother Wystan at the Abbey (west)' },
    { crime: 'a0_charter', n: 1, label: 'Forge a land charter (the Abbey scriptorium)' },
    { talk: 'wystan_0', say: 'wystan_done', label: 'Show Wystan your penmanship' },
  ], reward: { gold: 90, flag: 'a0_wystan_contract' }, next: 'a0_tor' });

// ------------------------------------------------------------------ MAIN: Up the Scorched Tor
D('tor_brief', 'reeve_0', `
npc(worried): You're going up the Tor? Nobody goes up the Tor.
hugh(happy): I have a charter that says I own it. Technically I'm going home.
npc: His grandchildren nest on the path. Little dragons. They spit.
hugh(thinking): Projectiles. If I block at exactly the right moment, I can send them back.
npc: Send them back where?
hugh(smug): To sender. With a note.`);
D('tor_notice', 'hugh', `
hugh(thinking): A notice, nailed to a rock. "TRIBUTE DUE TUESDAY. NO REFUNDS. NO KNIGHTS. NO TIN MEN." Signed with a claw.
hugh(happy): He's heard of me! I'm on a sign!
hugh(thinking): The handwriting's shaky. He wrote "back" in the margin four times and underlined it.
hugh(smug): Bad back, then. Noted. Hit him from behind, three times, quickly.`);
M({ id: 'a0_tor', age: 0, maxAge: 0, main: true, order: 5.8, title: 'Up the Scorched Tor',
  desc: 'Gristlemaw lives at the top of the Scorched Tor, north of the bog. His grandchildren guard the path. Clear it, and learn what you can.',
  steps: [
    { talk: 'reeve_0', say: 'tor_brief', label: 'Tell the reeve where you\'re going' },
    { kill: 4, enemy: ['dragon_whelp'], region: 'bogmire', anchor: 'boss_gate', offset: { x: 0, y: 260 }, spawn: [['dragon_whelp', 4]], label: 'Clear the whelp nests on the Tor path (parry their spit back!)' },
    { interact: 'tax_notice', sprite: 'sign', region: 'bogmire', anchor: 'boss_gate', offset: { x: 70, y: 130 }, verb: 'Read the notice', say: 'tor_notice', label: 'Read the notice nailed by the gate' },
  ], reward: { gold: 60 }, next: 'm0_dragon' });

// re-point the canon chain so the new beats sit between the old ones
const link = (from, to) => { const m = R.missions[from]; if (m) m.next = to; };
link('m0_club', 'a0_den'); link('m0_tax', 'a0_hue'); link('m0_mildred', 'a0_warren');
// a save that already moved past one of these can still pick the beat up from its giver
for (const [id, after, giver] of [['a0_den', 'm0_club', 'pokewell_0'], ['a0_hue', 'm0_tax', 'reeve_0'], ['a0_warren', 'm0_mildred', 'reeve_0']]) {
  const m = R.missions[id]; m.requires = after; m.giver = giver; m.mustAccept = true;
}

// ------------------------------------------------------------------ SIDE: The Pig Who Saw Everything
D('pig_offer', 'hob_0', `
npc(sad): My Petunia's gone. Ran off the night the star fell in the bog.
hugh(worried): ...Was it a very shiny star? Roughly my size? Polite?
npc: Now you mention it.
hugh(sad): I owe you a pig. She'll be near where I landed, south by the outlet. Probably traumatised.
npc: She saw everything, that pig. EVERYTHING.`);
D('pig_found', 'hugh', `
narr: Petunia looks at Hugh. Petunia has seen things. Petunia will not be discussing them.
hugh(happy): Hello, Petunia. Let's get you home. Follow me, please.
narr: Petunia follows. At a distance that says "I am choosing this".`);
D('pig_return', 'hob_0', `
npc(happy): PETUNIA! You're home!
narr: Petunia stands next to Hugh and does not move.
npc: She's... she's taken to you.
hugh(worried): I didn't encourage it. I said "please" once.`, { choices: [
  { text: 'Return Petunia to Hob (20 gold)', action: () => { G.give({ gold: 20 }, 'pig'); G.flag('a0_pig_home', true); G.flag('a0_pig_following', false); } , next: { speaker: 'hob_0', lines: `
hob_0(happy): Thank you, shiny man. Here. Twenty gold. It's what she'd want.
hugh(happy): Goodbye, Petunia. Thank you for your discretion.` } },
  { text: 'Adopt Petunia as the lair mascot', action: () => { G.flag('a0_pet_pig', true); G.flag('a0_pig_following', true); A0().pig = 1; }, next: { speaker: 'hob_0', lines: `
hob_0(sad): Well. If she's chosen. You feed her twice a day and you tell her she's clever.
hugh(love): Petunia, welcome to the organisation. Your title is Head of Vibes.` } },
] });
M({ id: 's0a_pig', age: 0, maxAge: 0, giver: 'hob_0', title: 'The Pig Who Saw Everything',
  desc: 'Hob\'s pig Petunia vanished the night you crashed into the bog. She saw everything. Bring her home.', offer: 'pig_offer',
  steps: [
    { interact: 'petunia', sprite: 'crate', region: 'bogmire', anchor: 'outlet', offset: { x: -70, y: 40 }, verb: 'Coax the pig', say: 'pig_found', action: () => G.flag('a0_pig_following', true), label: 'Find Petunia near your crash site (south)' },
    { talk: 'hob_0', say: 'pig_return', label: 'Walk Petunia back to Hob' },
  ], reward: { notoriety: 1 } });

// ------------------------------------------------------------------ SIDE: Second Opinion (leech doctor)
D('leech_offer', 'leech_0', `
npc: You. Metal man. You told the miller's boy to WASH HIS HANDS.
hugh(happy): I did! Germs are tiny creatures that--
npc(angry): Lies! The humours! And now everyone's washing and my leeches have no work.
npc: They've gone feral. Escaped into the bog. They're biting goats out of spite.
hugh(worried): Unemployed, feral leeches.
npc: Round them up. Then we'll have a professional disagreement.`);
D('leech_done', 'leech_0', `
npc: Six leeches. Very well. I still say washing is dangerous.
hugh(happy): Agree to disagree! Here: boil water, add ash and fat, stir. It's called soap.
npc(surprised): ...My hands. They're a colour. I didn't know hands were a colour.
npc: Fine. FINE. Take my notes. And never tell the Guild.
hugh(smug): Medical history: made.`);
M({ id: 's0a_doctor', age: 0, maxAge: 0, giver: 'leech_0', requires: 'm0_club', title: 'Second Opinion',
  desc: 'Doctor Leechworth blames you for the hand-washing craze. His unemployed leeches have gone feral.', offer: 'leech_offer',
  steps: [
    { kill: 6, enemy: 'tag:a0_leech', region: 'bogmire', anchor: 'crime_3', offset: { x: 120, y: -80 }, a0set: 'leeches', label: 'Round up the feral leeches (by the tithe barn)' },
    { talk: 'leech_0', say: 'leech_done', label: 'Report to Doctor Leechworth' },
  ], reward: { gold: 50, flag: 'a0_soap_discount' }, onComplete: { speaker: 'hugh', lines: [{ who: 'narr', text: 'Tech "Soap" is now half price at the techbench.' }] } });

// ------------------------------------------------------------------ SIDE: Trial by Ordeal
D('trial_offer', 'abbot_0', `
npc(angry): Hugh the Shiny. You stand accused of witchcraft.
hugh(surprised): On what evidence?
npc: You're shiny, you talk to geese and someone saw you make a goblin explode with a stool.
hugh(thinking): That last one is fair.
npc: You will undergo the ordeal of the hot iron. Hold it. If your hand blisters, you're guilty.
hugh(happy): Happy to cooperate!`);
D('trial_iron', 'hugh', `
narr: The iron glows orange. The monks hold their breath. Hugh picks it up.
hugh(happy): Oh, that's quite warm! Lovely. Like a mug of tea.
narr: Hugh holds it for an hour. Hugh asks if there's a longer ordeal. There isn't.`);
D('trial_verdict', 'abbot_0', `
npc(surprised): No blisters. No smoke. He ASKED FOR MORE.
npc: By the rules of the ordeal, you are... innocent. Or very, very guilty. The rules weren't written for this.`, { choices: [
  { text: 'Claim sainthood (-15 Heat)', action: () => { addHeat(-15, 'sainthood'); G.flag('a0_saint_claim', true); }, next: { speaker: 'abbot_0', lines: `
abbot_0: A saint. Yes. That's the only explanation. Saint Hugh of the Bog.
hugh(love): Patron saint of customer service!` } },
  { text: 'Demand a recount (+30 gold)', action: () => { G.give({ gold: 30 }, 'ordeal'); }, next: { speaker: 'abbot_0', lines: `
abbot_0(worried): A recount? Of an ordeal?
hugh(smug): And a refund on the iron. It was barely warm. Thirty gold, please.
abbot_0: ...I don't know why I'm paying you.` } },
] });
M({ id: 's0a_trial', age: 0, maxAge: 0, giver: 'abbot_0', requires: 'm0_tax', title: 'Trial by Ordeal',
  desc: 'The Abbot accuses you of witchcraft. The ordeal is holding a hot iron. You are heatproof.', offer: 'trial_offer', accept: 'Submit to the ordeal (cheerfully)',
  steps: [
    { interact: 'hot_iron', sprite: 'lever', region: 'bogmire', anchor: 'crime_5', offset: { x: 130, y: 10 }, verb: 'Hold the hot iron', say: 'trial_iron', label: 'Hold the hot iron (it\'s fine)' },
    { talk: 'abbot_0', say: 'trial_verdict', label: 'Hear the verdict' },
  ], reward: { notoriety: 2 } });

// ------------------------------------------------------------------ SIDE: The Ballad of the Shiny Demon
D('bard_offer', 'bard_0', `
npc: ♪ The Shiny Demon of the bog, he talks like a clerk and he smells like a log... ♪
hugh(worried): I don't smell like a log.
npc: Artistic licence. It's catchy, though. The tavern loves it. Third verse is about your feet.
hugh(thinking): I'd like to discuss revisions.`);
D('bard_deal', 'bard_0', `
npc: Revisions cost money. Or courage. I have a backing band, you know.`, { choices: [
  { text: 'Commission a flattering verse (40 gold)', if: () => G.state.gold >= 40, action: () => { G.spend({ gold: 40 }, 'ballad'); G.flag('a0_ballad_nice', true); G.flag('a0_bard_settled', true); }, next: { speaker: 'bard_0', lines: `
bard_0(happy): ♪ Brave Sir Hugh, so shiny and kind... ♪ Better?
hugh(love): Much better. Could you rhyme something with "quadrillion"?
bard_0: No.` } },
  { text: '"Persuade" him (fight the backing band)', action: () => { G.flag('a0_bard_fight', true); }, next: { speaker: 'bard_0', lines: `
bard_0(angry): LADS! Creative differences!
hugh(happy): I'll be gentle. Mostly with the lute.` } },
] });
D('bard_after', 'bard_0', `
npc(worried): New verse. "Sir Hugh is lovely." That's it. That's the whole verse.
hugh(happy): Short and true. The best kind of art.`);
M({ id: 's0a_bard', age: 0, maxAge: 0, giver: 'bard_0', requires: 'm0_tax', title: 'The Ballad of the Shiny Demon',
  desc: 'A wandering bard has written an unflattering song about you and the tavern loves it. Negotiate some revisions.', offer: 'bard_offer',
  steps: [
    { talk: 'bard_0', say: 'bard_deal', label: 'Negotiate with the bard' },
    { flag: 'a0_bard_settled', a0set: 'band', anchor: 'town', label: 'Settle the matter of the ballad' },
  ], onComplete: s => G.flag('a0_bard_beaten') ? 'bard_after' : null, reward: { notoriety: 5 } });

// ------------------------------------------------------------------ SIDE: Zero Day
D('zero_offer', 'anselm_0', `
npc: Brother Wystan says you're good with numbers. I'm stuck. The abbey owns two cows. Then they both died.
npc: How many cows do we own?
hugh(happy): Zero!
npc: ...What's a zero?
hugh(thinking): Oh no. Oh, this is a big one. Fetch me the abacus from the tithe barn and I'll show you.`);
D('zero_abacus', 'hugh', `
hugh(happy): One abacus. Several beads. All of them about to change the world.`);
D('zero_lesson', 'anselm_0', `
hugh(happy): So. Here's one bead. I take it away. What's left?
npc: Nothing.
hugh(happy): And what's the number for nothing?
npc(worried): There... there isn't one. That's the point of nothing.
hugh(smug): It's zero. It's a number that means nothing, and it means EVERYTHING.
npc(surprised): ...
npc: If nothing is something, then what is anything? What am I? WHAT ARE COWS?
hugh(worried): Ah. Crisis of faith. I should have led with fractions.
npc: I need to lie down. Take these. The Abbot's accounts. They make sense now. Horribly.`);
M({ id: 's0a_zero', age: 0, maxAge: 0, giver: 'anselm_0', requires: 'm0_club', title: 'Zero Day',
  desc: 'Brother Anselm can\'t count his dead cows. Teach a monk the number zero. Nothing could go wrong.', offer: 'zero_offer',
  steps: [
    { interact: 'abacus', sprite: 'scroll', region: 'bogmire', anchor: 'crime_3', offset: { x: -70, y: 50 }, verb: 'Borrow the abacus', say: 'zero_abacus', label: 'Borrow an abacus from the tithe barn' },
    { talk: 'anselm_0', say: 'zero_lesson', label: 'Teach Brother Anselm about zero' },
  ], reward: { gold: 30, flag: 'a0_zero_discount' }, onComplete: { speaker: 'hugh', lines: [{ who: 'narr', text: 'Tech "The Number Zero" is now half price at the techbench.' }] } });

// ------------------------------------------------------------------ set pieces
const SETS = {
  tutorial(sc, at) {
    for (const id of ['stool', 'cabbage', 'stool']) dropJunk(sc, at.x + rand(-70, 70), at.y + rand(30, 90), id);
    for (let i = 0; i < 2; i++) tagged(spawnNear(sc, 'bog_goblin', { x: at.x, y: at.y + 160 }, 80, { tutorial: true }), 'a0_tut');
    R.a0?.tip?.('junk', 'MAKE DO: walk over junk and press F to grab it. Junk breaks, but its LAST hit SNAPS for double damage. X: Yeet it.');
  },
  denmother(sc, at) {
    const e = tagged(spawnNear(sc, 'wolf', at, 60, { elite: true }), 'a0_denmother', 'The Den Mother');
    if (e) { e.maxHp = e.hp = Math.round(e.maxHp * 2.6); e.maxPoise = e.poise = Math.round(e.maxPoise * 1.8); e.scale = 1.45; e.loot = { gold: [60, 80] }; }
    for (let i = 0; i < 2; i++) spawnNear(sc, 'wolf', at, 160);
    dropJunk(sc, at.x + 140, at.y + 60, 'torch'); dropJunk(sc, at.x - 120, at.y + 80, 'ham');
    R.bark?.('That is a very large wolf. She has a very large opinion of me.', { who: 'hugh' });
  },
  hue(sc) {
    const p = sc.player, at = { x: p.x, y: p.y };
    const s = tagged(spawnNear(sc, 'muck_knight', { x: at.x + 220, y: at.y - 60 }, 60, { elite: true }), 'a0_sheriff', 'Sheriff Grumbold');
    if (s) { s.maxHp = s.hp = Math.round(s.maxHp * 1.5); s.loot = { gold: [80, 110] }; }
    for (let i = 0; i < 4; i++) tagged(spawnNear(sc, 'peasant_mob', at, 260), 'a0_posse');
    addHeat(15, 'hue');
    sc.floatText(at.x, at.y - 120, 'HUE AND CRY!', '#ff5a6e', 26, 2);
    R.bark?.('They are doing both parts. Hue AND cry. That is commitment.', { who: 'hugh' });
    G.sfx('whistle');
  },
  bigboss(sc, at) {
    const b = tagged(spawnNear(sc, 'goblin_bigboss', at, 40, { boss: true }), 'a0_bigboss');
    if (b) b.name = b.name || 'Goblin Bigboss';
    for (const id of ['stool', 'cartwheel', 'bell']) dropJunk(sc, at.x + rand(-140, 140), at.y + rand(40, 140), id);
  },
  mill(sc, at) { sc.a0mill = { at, wave: 0, t: 1.5, spawned: 0 }; R.bark?.('Adjusters incoming. I will be handling their claims personally.', { who: 'hugh' }); },
  leeches(sc, at) {
    for (let i = 0; i < 6; i++) { const e = tagged(spawnNear(sc, 'bog_goblin', at, 160), 'a0_leech', 'Feral Leech'); if (e) { e.scale = .62; e.maxHp = e.hp = Math.round(e.maxHp * .45); e.speed = (e.speed || 100) * 1.25; e.a0leech = true; e.loot = { gold: [2, 5] }; } }
  },
  band(sc) {
    if (!G.flag('a0_bard_fight') || G.flag('a0_bard_settled')) return false; // only if he chose violence
    const at = anchorOf(sc, 'town', { x: -160, y: 120 }) || sc.player;
    sc.a0band = []; for (let i = 0; i < 3; i++) { const e = tagged(spawnNear(sc, 'peasant_mob', at, 90), 'a0_band', 'Backing Singer'); if (e) sc.a0band.push(e); }
    return true;
  },
};
const curSteps = () => { const out = []; const ms = G.state?.missions || {}; for (const id in ms) { const s = ms[id], m = R.missions[id]; if (!m || s.status !== 'active') continue; const st = m.steps[s.step]; if (st?.a0set) out.push({ m, s, st }); } return out; };
let setT = 0;
R.systems.push({
  id: 'a0_story',
  update(dt, sc) {
    if (!inBog(sc) || !G.state) return;
    setT -= dt; if (setT <= 0) {
      setT = .5; const p = sc.player;
      for (const { m, s, st } of curSteps()) {
        const key = `a0set_${m.id}_${s.step}`; if (sc.flags[key]) continue;
        const at = st.a0set === 'hue' || st.a0set === 'band' ? p : anchorOf(sc, st.anchor || 'town', st.offset);
        if (!at || !p) continue;
        if (st.a0set !== 'band' && Math.hypot(p.x - at.x, p.y - at.y) > (st.trigger || 480)) continue;
        try { const r = SETS[st.a0set]?.(sc, at, m, st); if (r !== false) sc.flags[key] = true; } catch (e) { console.error('[a0 set]', e); sc.flags[key] = true; }
      }
    }
    // the mill raid: three waves, each when the last is (mostly) down
    const M0 = sc.a0mill; if (M0) {
      const alive = sc.entities.filter(e => !e.dead && e.tags?.has('a0_millraid')).length;
      if (M0.wave < 3 && alive <= 1) { M0.t -= dt; if (M0.t <= 0) { M0.wave++; M0.t = 4; const n = [3, 4, 5][M0.wave - 1];
        for (let i = 0; i < n; i++) { const a = rand(TAU), at = { x: M0.at.x + Math.cos(a) * 300, y: M0.at.y + Math.sin(a) * 240 }; tagged(spawnNear(sc, i === 0 && M0.wave === 3 ? 'muck_knight' : 'bandit', at, 80), 'a0_millraid', i === 0 && M0.wave === 3 ? 'Senior Adjuster' : 'Insurance Adjuster'); }
        sc.floatText(M0.at.x, M0.at.y - 120, `WAVE ${M0.wave}/3`, '#ffb02e', 24, 1.6); G.sfx('whistle'); } }
      if (M0.wave >= 3 && !alive) sc.a0mill = null;
    }
    // the bard's band
    if (sc.a0band && sc.a0band.length && sc.a0band.every(e => e.dead)) { sc.a0band = null; G.flag('a0_bard_beaten', true); G.flag('a0_bard_settled', true); }
  },
});
bus.on('a0:snap', () => { if (G.state && !G.flag('a0_first_snap')) G.flag('a0_first_snap', true); });

// ------------------------------------------------------------------ Petunia the pig
class Pig extends Entity {
  constructor(x, y) { super({ x, y, r: 12, team: 'neutral', body: false, solid: true, layer: 1 }); this.t = rand(5); this.tags.add('a0_pig'); this.face = 1;
    this.interact = { label: 'Pat Petunia', range: 30, fn: (sc) => { sc.floatText(this.x, this.y - 40, pickOne(['*oink*', '*judgemental oink*', '*has seen things*', '<3']), PAPER, 14, 1.2); G.sfx('pickup', { vol: .3 }); } }; }
  update(dt, sc) {
    this.t += dt; const p = sc.player; if (!p) return;
    const follow = G.flag('a0_pig_following') || (sc.regionId === 'lair' && G.flag('a0_pet_pig'));
    if (!follow) { this.dead = true; return; }
    const d = Math.hypot(p.x - this.x, p.y - this.y);
    if (d > 600) { this.x = p.x - 40; this.y = p.y + 20; }
    else if (d > 70) { const k = Math.min(1, (d - 60) / 100) * 150; this.vx = (p.x - this.x) / d * k; this.vy = (p.y - this.y) / d * k; if (Math.abs(this.vx) > 5) this.face = Math.sign(this.vx); }
    else { this.vx *= .8; this.vy *= .8; }
  }
  draw(ctx, sc) {
    const t = this.t, b = Math.abs(Math.sin(t * 9)) * (Math.hypot(this.vx, this.vy) > 20 ? 3 : 0);
    ctx.save(); ctx.scale(this.face, 1); ctx.translate(0, -b);
    for (const lx of [-9, -3, 5, 10]) rrect(ctx, lx - 2, -8, 5, 9, 2, '#e89aa8', 2);
    ell(ctx, 0, -14, 16, 11, '#f4b0bc'); circ(ctx, 14, -18, 8, '#f4b0bc'); ell(ctx, 20, -17, 4, 3.5, '#e88a9a', 2);
    circ(ctx, 15, -21, 1.6, INK, 0); poly(ctx, [10, -25, 13, -31, 16, -25], '#e89aa8', 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-17, -16, 3, 0, Math.PI * 1.5); ctx.stroke();
    ctx.restore();
  }
}
function maybePig(sc) {
  if (!sc || sc.kind !== 'world') return;
  const want = (inBog(sc) && G.flag('a0_pig_following')) || (sc.regionId === 'lair' && G.flag('a0_pet_pig'));
  if (!want || sc.entities.concat(sc.toAdd || []).some(e => e instanceof Pig)) return;
  const p = sc.player || sc.anchors?.default; if (!p) return; sc.add(new Pig(p.x - 40, p.y + 20));
}
bus.on('region:entered', ({ scene } = {}) => setTimeout(() => maybePig(scene), 50));
bus.on('flag:set', () => maybePig(G.scene));

// ------------------------------------------------------------------ hints and nudges
const BOSS_HINTS = [
  'Mildred: "He complains about his back. Hit it. Three times, quickly. Snapping junk on it counts double."',
  'Mildred: "Roll through the stomp ring as it reaches you. Rolling is free. Hospitals are not."',
  'Mildred: "When he flies, throw things at him. X yeets whatever you\'re holding."',
  'Mildred: "Mud keeps the fire off. Roll in a muck pool before he breathes."',
  'Mildred: "If he belly-flops into the mud he gets stuck. That\'s a free audit."',
  'Mildred: "When he naps, hit him. When he wakes, don\'t be at the pointy end."',
];
bus.on('player:respawn', () => {
  if (G.state?.age !== 0) return; const n = A0().bossDeaths || 0; if (n < 1 || G.flag('boss_gristlemaw')) return;
  if (A0().lastHint === n) return; A0().lastHint = n;
  setTimeout(() => G.toast?.(BOSS_HINTS[(n - 1) % BOSS_HINTS.length], 6000), 1500);
});
bus.on('region:entered', ({ scene } = {}) => {
  if (!inBog(scene) || !G.state) return;
  if (!A0().tips?.welcome) { (A0().tips || (A0().tips = {})).welcome = 1; setTimeout(() => R.a0?.tip?.('welcome', 'THE MUCK AGES: stools, cabbages and chickens lie everywhere. Walk over junk and press F. Roll through muck pools for a fire-proof Mud Coat.'), 4000); }
});
