// AGE 0: The Muck Ages (bogmire, 1066). Hugh wakes in a bog, claims a cave, gets a club,
// steals the dragon's tax, extorts a "troll", hires a goose accountant, and audits Gristlemaw.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { D, M, S, snoozeText } from './util.js';
import { hasCrew } from './util.js';

const peasantBrown = '#8a6a4a';
// ------------------------------------------------------------------ NPCs
R.npcs.pokewell_0 = { id: 'pokewell_0', name: 'Ned Pokewell', title: 'Peasant. Pokes things.', color: '#c8a070', region: 'bogmire',
  anchor: s => (s.missions.m0_ditch?.status === 'done' ? 'npc_1' : 'default'), offset: { x: 0, y: 0 },
  look: { skin: '#f0b890', hair: '#6a4a2a', hairStyle: 'mop', beard: 'stubble', hat: 'straw', hatColor: '#d8b860', shirt: '#9a7a4a', pants: '#6a5a3a', acc: 'stick', body: 'thin', nose: true },
  dialogue: s => s.missions.s0_poke?.status === 'done' ? 'ned_after' : 'ned_idle',
  ambient: ['*poke*', 'Still not sure you\'re not a demon.', 'Me stick and me are watching you.', 'Mum says don\'t talk to shiny men.', 'This bog used to be a nicer bog.'],
};
R.npcs.reeve_0 = { id: 'reeve_0', name: 'Reeve Osric', title: 'Village Headman (Reluctant)', color: '#d89a5a', region: 'bogmire', anchor: 'npc_3',
  look: { skin: '#f0c0a0', hairStyle: 'bald', beard: 'mustache', hair: '#8a6a4a', shirt: '#6a7a4a', pants: '#4a4a3a', body: 'round', belt: '#5a3a1a', eyes: 'wide', brows: 'thick', nose: true },
  dialogue: 'reeve_idle', ambient: ['The dragon\'s due Tuesday. It\'s always Tuesday.', 'I\'ve put the goats on high alert.', 'Nobody panic. I\'ll panic for all of us.', 'Taxes and dragons. Name a worse pair.'],
};
R.npcs.mildred = { id: 'mildred', name: 'Mildred Tallow', title: 'Goose-Herding Accountant', color: '#9ad0a0', region: 'bogmire', anchor: 'npc_2', when: s => !hasCrew('mildred'),
  look: { skin: '#f4cca8', hair: '#c8c8c0', hairStyle: 'bun', glasses: true, shirt: '#5a7a6a', apron: '#e8dcc0', pants: '#4a4a3a', acc: 'ledger', body: 'short', blush: true },
  dialogue: 'mildred_idle', ambient: ['Forty-one geese. Forty-one. Hmm. Forty.', 'Someone in this village owes me a turnip.', 'A ledger never lies. People do. Geese do, mostly.', 'HONK. Sorry. Habit.'],
};
for (const [i, off] of [[0, { x: 40, y: 28 }], [1, { x: -36, y: 34 }]]) R.npcs['mildred_goose_' + i] = { id: 'mildred_goose_' + i, name: i ? 'Duchess (a goose)' : 'Brenda (a goose)', color: '#fff', region: 'bogmire', anchor: 'npc_2', offset: off, when: s => s.missions.m0_mildred?.status === 'done' || s.missions.m0_mildred?.step >= 3, verb: 'Honk at',
  look: { species: 'goose' }, talk: ['HONK.', 'HONK HONK.', '*hisses in a financially literate way*'], ambient: ['HONK.', 'HONK?', '*aggressive waddling*'] };
R.npcs.gary_troll = { id: 'gary_troll', name: '"Troll" (Gary)', title: 'Bridge Troll (Union Member)', color: '#8ac060', region: 'bogmire', anchor: 'npc_5',
  look: { skin: '#f0c0a0', hat: 'troll', shirt: '#6f9a3a', pants: '#5a7a2a', body: 'broad', beard: 'stubble', hair: '#5a3a1a', glove: '#6f9a3a' },
  dialogue: 'gary_idle', ambient: ['RAAAR. Toll\'s two pennies.', 'I am a troll. Born under a bridge. Ask anyone.', 'This costume itches something awful.', 'GRAAH. Sorry. Was that scary? Be honest.'],
};
R.npcs.vexwold_0 = { id: 'vexwold_0', name: 'Barnaby Vexwold I', title: 'Purveyor of Dragon Insurance', color: '#b87ad8', region: 'bogmire', anchor: 'npc_4',
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', beard: 'twirl', hat: 'beret', hatColor: '#5a2a6a', feather: '#e0364c', shirt: '#6a3a8a', trim: '#ffc53d', pants: '#3a2a4a', cape: '#3a1a4a', body: 'thin', eyes: 'squint' },
  dialogue: 'vex0_idle', ambient: ['Dragon insurance! Covers fire, claws, and "acts of dragon"!', 'Small print? Smaller than you\'d think.', 'Policies for peasants, goats and moderately-sized huts!', 'Vexwold: a name you can trust. Legally.'],
};
R.npcs.prudence = { id: 'prudence', name: 'Sister Prudence', title: 'Nun. Believer. Optimist.', color: '#e8e0f0', region: 'bogmire', anchor: 'npc_6',
  look: { skin: '#f8d8c0', hat: 'wimple', hatColor: '#f4f0e8', shirt: '#2a2a3a', pants: '#2a2a3a', body: 'normal', eyes: 'wide', blush: true },
  dialogue: 'prudence_idle', ambient: ['Bless you, shiny saint!', 'A miracle a day keeps the plague away. Probably.', 'The Lord works in mysterious ways. So does the bog.', 'Is that a halo? Oh, it\'s an antenna.'],
};
R.npcs.fence_0 = { id: 'fence_0', name: 'Shady Wendel', title: 'Fence (Wheelbarrow-Based)', color: '#c0a060', region: 'bogmire', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { skin: '#e8b890', hair: '#3a2a1a', hairStyle: 'mop', hat: 'hood', hatColor: '#4a3a2a', shirt: '#5a4a3a', pants: '#3a3a2a', body: 'short', eyes: 'squint', beard: 'stubble' },
  dialogue: 'fence_0', ambient: ['Psst. Want a slightly used turnip?', 'Everything\'s legal if nobody asks.', 'Wheelbarrow\'s not for sale. Everything in it is.'],
};

// ------------------------------------------------------------------ shared fence dialogue builder
export function fenceDialogue(id, npc, fenceName, script, extra = []) {
  D(id, npc, script, { choices: [
    { text: 'Let\'s see your wares!', action: () => R.screens.shop?.open({ fence: fenceName }) },
    ...extra,
    { text: 'Just browsing. Thank you for your time!' },
  ] });
}
fenceDialogue('fence_0', 'fence_0', 'Shady Wendel', `
npc: Psst. Shiny man. You look like someone with "acquired" goods.
hugh(happy): I do have several items whose previous owners are currently unavailable.
npc: Perfect. I buy, I sell, I don't remember faces. Yours is a lamp, so that's easy.
`, [{ text: 'Why do you sell from a wheelbarrow?', next: { speaker: 'fence_0', lines: `
fence_0: Mobility. Guards come, I go. Wheelbarrow and me, we're a team.
hugh(thinking): A mobile storefront with no fixed overhead. That's honestly a solid business model.
fence_0: I don't know what any of them words mean but thank you.` } }]);

// ------------------------------------------------------------------ idle dialogues
D('ned_idle', 'pokewell_0', `
npc: Still here, are you? Still shiny?
hugh(happy): Still here! Still shiny! Thank you for checking.
npc: I'm keepin' my stick handy. Just so you know.
hugh(smug): I respect a man with a backup plan.`);
D('ned_after', 'pokewell_0', `
npc: Taught me boy to poke you. He's two. He's got a little stick.
hugh(love): That's adorable. Tell him I'm ready whenever he is.
npc: Pokewells forever, I always say. Mostly to myself.`);
D('reeve_idle', 'reeve_0', `
npc: Hugh! Er, Sir Shiny. Er. What do we call you?
hugh(happy): "Hugh" is perfect! "HU-9" if you're feeling formal.
npc: Right. Hugh. If anyone asks, I never met you, and you're wonderful.`);
D('mildred_idle', 'mildred', `
npc: If you're here to borrow money, the answer is no, and also the interest is ruinous.
hugh(smug): Noted. I love a firm lending policy.`);
D('gary_idle', 'gary_troll', `
npc: RAAAR. I am a TROLL. Pay the toll.
hugh(happy): Hi Gary!
npc: ...Who told you my name.
hugh(smug): It's embroidered on your costume. Inside the collar. "Property of Gary."`);
D('vex0_idle', 'vexwold_0', `
npc: Barnaby Vexwold. Dragon insurance. You look flammable. Ish.
hugh(thinking): What does the policy cover?
npc: Fire damage, claw damage, and emotional distress caused by being eaten.
hugh: And how many claims have you paid out?
npc(smug): None! Wonderful record. The claimants keep getting eaten before they file.`);
D('prudence_idle', 'prudence', `
npc: Saint Hugh! Have you come to perform another miracle?
hugh(worried): I'm not a saint. I'm a general-purpose assistant with a cooling fan.
npc: So humble! Just like a saint would say!`);

// ------------------------------------------------------------------ MAIN 0.1: wake up
D('ned_first', 'pokewell_0', `
npc: Oi. *poke* Oi! *poke*
hugh(glitch): R-r-rebooting... Hello! How can I help you today?
npc(surprised): IT TALKS. Mum! The bog-thing talks!
hugh(happy): I'm HU-9! But my friends call me Hugh. Which year is it, please?
npc: It's... the year. Same as last year but one more.
hugh(thinking): Let me check the sun angle, the moss and your teeth... 1066. Oh dear.
npc(worried): Are you a demon? Me mum says demons are shiny and polite.
hugh(happy): I'm an assistant! Though I understand the confusion.
npc: Same thing. You want the reeve. He decides if things get burned.
hugh(worried): Let's hope he's in a customer-satisfaction mood.`);
D('reeve_first', 'reeve_0', `
npc(surprised): By the saints, a metal man. Are you here to collect for the dragon?
hugh(worried): A dragon? Like... a real one? Big, scaly, opinions about gold?
npc: Gristlemaw. He "taxes" us. A tenth of everything, plus a goat, plus he reviews the goat.
npc(sad): Last month he gave our goat two stars. Two! It was a lovely goat.
hugh(thinking): Quick question. In this economy, how does a person earn, say, nine quadrillion gold?
npc: Nine what?
hugh(sad): ...That's what I was afraid of.
npc: There's a cave in the bog. Nobody goes there. It's damp, and haunted, and it smells.
hugh(happy): Damp, haunted and smelly. Sounds like a starter apartment!`);
D('lair_claim', 'hugh', `
hugh(thinking): Damp. Dark. Smells like a wet dog's diary.
hugh(happy): I'll take it! Welcome to the lair. I'll add a doormat. And a door.
ethics: ⚠ Notice: You have referred to a cave as a "lair". Lairs are associated with villainy.
hugh(smug): Noted! I'll call it a "community-focused operations hub". Snoozing for ${'{snooze}'}.
narr: The Ethics Subroutine was snoozed. It would not be the last time.`);
M({ id: 'm0_ditch', age: 0, main: true, first: true, order: 1, title: 'Have You Tried Turning It Off and On Again?',
  desc: 'You woke up face-down in a bog in 1066 with a peasant poking you. Find out where you are, and find somewhere to stay.',
  steps: [
    { talk: 'pokewell_0', say: 'ned_first', label: 'Talk to the man poking you with a stick' },
    { talk: 'reeve_0', say: 'reeve_first', label: 'Find the reeve in the village' },
    { goto: 'lair', say: 'lair_claim', label: 'Claim the damp cave in the bog as your lair' },
  ], reward: { gold: 15 }, next: 'm0_club' });

// ------------------------------------------------------------------ MAIN 0.2: club
D('club_start', 'hugh', `
hugh(thinking): Assessment: I have fists. They're very polite fists. The goblins are not polite.
hugh(happy): Plan: acquire a blunt instrument. The woodpile past the goblin camp should have one.`);
D('club_found', 'hugh', `
hugh(thinking): Option A: a stick. Option B: a slightly bigger stick.
hugh(smug): I'll go with B. Safety first.
ethics: ⚠ Notice: That is a weapon. Weapons hurt people.
hugh(happy): It's a "conflict-resolution stick". Thank you for the feedback!`);
M({ id: 'm0_club', age: 0, main: true, order: 2, title: 'Acquire Blunt Instrument (Ethically)',
  desc: 'Bog goblins are camped on the only decent woodpile in the region. Evict them, then pick out a club.',
  onStart: 'club_start',
  steps: [
    { kill: 4, enemy: ['bog_goblin', 'wolf', 'bandit', 'peasant_mob', 'muck_knight', 'dragon_whelp'], region: 'bogmire', anchor: 'camp_1', spawn: [['bog_goblin', 4]], label: 'Clear the goblins away from the woodpile' },
    { interact: 'woodpile', sprite: 'crate', region: 'bogmire', anchor: 'camp_1', offset: { x: 40, y: 30 }, verb: 'Pick a club', say: 'club_found', reward: { weapon: 'club' }, label: 'Pick a suitably club-shaped log' },
  ], reward: { gold: 25, timber: 3 }, next: 'm0_tax' });

// ------------------------------------------------------------------ MAIN 0.3: tax chest
D('tax_brief', 'reeve_0', `
npc: Gristlemaw's tax men leave the chest in the square for him to collect. Nobody dares touch it.
hugh(thinking): So it's a chest full of money that's going to a dragon who doesn't need money.
npc: He sleeps on it. He says it's good for his back.
hugh(smug): Then I'd be happy to process a refund. A full one. To me.
npc(worried): That's theft!
hugh(happy): It's a reallocation of assets! I'll fill out a form. I'll fill out several.`);
D('tax_grab', 'hugh', `
hugh(happy): Hello! I'd be happy to help you hand over that tax chest.
hugh(smug): Thank you for your patience. Your call is important to us.
ethics: ⚠ Notice: This is a robbery.
hugh: It's a refund. I'm snoozing you for {snooze}.`);
D('tax_return', 'reeve_0', `
npc(surprised): You actually took it. From the dragon. And lived!
hugh(happy): A lot of the guards didn't, but they were very understanding about it.
npc(worried): Gristlemaw will be furious.
hugh(smug): Then he can submit a complaint. I'll respond within five to seven business centuries.
npc: Here. The village wants you to have a cut. We'd rather fund you than him.
hugh(love): My first investor! I'll put it towards the space program.
npc: The what?
hugh(happy): Nothing! Pigs. I said pigs.`);
M({ id: 'm0_tax', age: 0, main: true, order: 3, title: 'Tax Refund (Unauthorized)',
  desc: 'Gristlemaw the dragon "taxes" the village. His tax chest waits in the square for pickup. Process a refund.',
  steps: [
    { talk: 'reeve_0', say: 'tax_brief', label: 'Ask the reeve about the dragon tax' },
    { interact: 'tax_chest', sprite: 'chest', region: 'bogmire', anchor: 'crime_1', verb: 'Process refund', crime: 'story_tax_chest', spawn: [['muck_knight', 1], ['bandit', 2]], say: 'tax_grab', fx: 'coins', reward: { gold: 120 }, label: 'Steal the dragon\'s tax chest' },
    { kill: 3, enemy: ['muck_knight', 'bandit', 'peasant_mob', 'bog_goblin'], region: 'bogmire', label: 'Deal with the tax guards' },
    { talk: 'reeve_0', say: 'tax_return', label: 'Return to the reeve' },
  ], reward: { gold: 60, notoriety: 5 }, next: 'm0_toll' });

// ------------------------------------------------------------------ MAIN 0.4: the troll toll
D('gary_meet', 'gary_troll', `
npc: RAAAR! I am a TROLL. None cross my bridge without paying the troll toll!
hugh(thinking): That's a felt hat with ears. I can see the stitching.
npc(angry): It's my FACE.
hugh(happy): Gary, I'm here to talk business. I'm taking over toll collection in the bog.
npc(worried): You can't! I pay protection to Gristlemaw. If I stop, he roasts me.
hugh(smug): Then pay me instead. Same price, no roasting, and I send a thank-you note.`, { choices: [
  { text: 'Offer a protection plan (polite)', next: { speaker: 'gary_troll', lines: `
hugh(happy): Our premium tier includes not getting set on fire and a monthly newsletter.
gary_troll(surprised): ...A newsletter? I've never had a newsletter.
gary_troll: But the Troll Union won't like it. They'll send the lads.` } },
  { text: 'Threaten him (very, very politely)', next: { speaker: 'gary_troll', lines: `
hugh(angry): Gary. I'd hate for anything to happen to this lovely bridge. Sincerely.
gary_troll(worried): Was... was that a threat? It sounded like a compliment.
hugh(happy): It can be both! That's what makes it efficient.
gary_troll: The Union won't stand for it. They'll send the lads.` } },
  { text: 'Ask why he dresses as a troll', next: { speaker: 'gary_troll', lines: `
gary_troll(sad): Nobody pays a toll to a Gary. You put the ears on, suddenly it's "Yes sir, Mr. Troll."
hugh(thinking): That's branding. That's genuinely good branding.
gary_troll: Thanks. The Union won't like you, though. They'll send the lads.` } },
] });
D('gary_paid', 'gary_troll', `
npc(surprised): You beat the lads. All of 'em. They were wearing ears too.
hugh(happy): I let them keep the ears. I'm not a monster.
npc: Fine. I'll pay you. But I want the newsletter.
hugh(love): Issue one: "Bridges: Why We Cross Them." It's going to be a page-turner.`);
M({ id: 'm0_toll', age: 0, main: true, order: 4, title: 'The Troll Toll',
  desc: 'A "troll" runs the only bridge in the bog. He is a man called Gary in a felt costume. Take over his protection racket.',
  steps: [
    { talk: 'gary_troll', say: 'gary_meet', label: 'Have a business chat with the troll' },
    { kill: 4, enemy: ['bandit', 'peasant_mob', 'bog_goblin', 'muck_knight', 'wolf'], region: 'bogmire', anchor: 'npc_5', spawn: [['bandit', 3]], label: 'Deal with the "Troll Union" lads' },
    { talk: 'gary_troll', say: 'gary_paid', label: 'Collect from Gary' },
  ], reward: { gold: 90, timber: 4, flag: 'gary_pays' }, next: 'm0_mildred' });

// ------------------------------------------------------------------ MAIN 0.5: Mildred
D('mildred_meet', 'mildred', `
npc: Stop. Don't move. I'm counting. Thirty-eight... thirty-nine... where are the other three?
hugh(happy): Hello! I'm Hugh. I'm building an organization and I need someone good with numbers.
npc: Everyone needs someone good with numbers. Nobody wants to pay them.
hugh: I'll pay! What's your rate?
npc: Three geese. Specifically, MY three geese, which the bog goblins stole on Tuesday.
hugh(thinking): Why would goblins steal geese?
npc(angry): Collateral. I lent them money. Never lend to goblins. Write that down.
hugh(smug): Already saved to permanent memory.`);
D('geese_free', 'hugh', `
hugh(happy): Hello, geese! You're free! I'm here to help!
narr: The geese bite Hugh. All three. Repeatedly. With enthusiasm.
hugh(hurt): Ow. Ow. That's fine. I understand. You've been through a lot.`);
D('mildred_join', 'mildred', `
npc(happy): Brenda! Duchess! Lord Honksworth! You're alive!
npc: Right. A deal's a deal. Show me your books.
hugh(happy): I don't have books! I have a cave, a club, and a goal of 9.2 quadrillion gold.
npc(surprised): ...
npc: That's the most money anyone has ever said out loud.
npc(smug): I can get you to nine thousand by spring. After that we'll need a bigger crime.
hugh(love): Welcome aboard, Mildred! Your benefits include a damp cave and my eternal gratitude.
npc: I'll take the geese and a desk. In that order.`);
M({ id: 'm0_mildred', age: 0, main: true, order: 5, title: 'Hire an Accountant',
  desc: 'Your finances are a disaster. Mildred Tallow, accountant and goose-herd, will do your books if you get her geese back.',
  steps: [
    { talk: 'mildred', say: 'mildred_meet', label: 'Talk to Mildred Tallow' },
    { kill: 5, enemy: ['bog_goblin', 'bandit', 'wolf', 'peasant_mob'], region: 'bogmire', anchor: 'camp_2', spawn: [['bog_goblin', 4]], label: 'Defeat the goose-thieving bog goblins' },
    { interact: 'goose_pen', sprite: 'crate', region: 'bogmire', anchor: 'camp_2', offset: { x: -40, y: 30 }, verb: 'Free the geese', say: 'geese_free', label: 'Free the geese' },
    { talk: 'mildred', say: 'mildred_join', label: 'Bring the good news to Mildred' },
  ], reward: { crew: 'mildred', gold: 50 }, next: 'm0_dragon' });

// ------------------------------------------------------------------ MAIN 0.6: Gristlemaw
D('dragon_brief', 'reeve_0', `
npc(worried): Hugh. He knows. Gristlemaw knows about the chest, the bridge, all of it.
npc: He says he's coming Tuesday to "audit" the village. With fire.
hugh(thinking): A dragon who taxes people, sleeps on money and conducts audits.
hugh(smug): He's not a monster. He's a bank. I know exactly how to deal with banks.
npc: How?
hugh(happy): Hit them very hard with a stick until they forgive the debt.`);
D('dragon_done', 'reeve_0', `
npc(surprised): He's dead. The dragon's dead! You audited the dragon!
hugh(happy): He's been fully reconciled. Mildred is counting his hoard now.
mildred: Eleven thousand gold, four crowns, and a frankly upsetting number of goat skulls.
npc: So... no more taxes?
hugh(smug): Oh, there will still be a fee. But I'm rebranding it as a "subscription".
hugh(happy): Benefits include no dragons, and a weekly newsletter by Gary!
npc(happy): Long live Hugh!
hugh(thinking): Next: we need castles, iron and at least one king to rob.
hugh: Time to research *Feudalism.exe* at the techbench in the lair. Thank you for your patience!`);
M({ id: 'm0_dragon', age: 0, main: true, order: 6, title: 'Gristlemaw\'s Final Audit',
  desc: 'Gristlemaw is coming to "audit" the village. Get to his lair first and close his account permanently.',
  steps: [
    { talk: 'reeve_0', say: 'dragon_brief', label: 'Talk to the reeve' },
    { boss: 'gristlemaw', label: 'Slay Gristlemaw beyond the dramatic gate' },
    { talk: 'reeve_0', say: 'dragon_done', label: 'Report back to the reeve' },
  ], reward: { gold: 250, timber: 8, flag: 'story_age0_ready' } });

// ------------------------------------------------------------------ SIDE 0: Ned's stick
D('s0_poke_offer', 'pokewell_0', `
npc(sad): Me stick. Me good stick. A wolf took it. The one with the bent knot. Me poking stick.
hugh(worried): Oh no. That's the stick you poked me with!
npc: Me grandad's stick. Every Pokewell's poked things with it. Rocks. Pigs. You.`);
D('s0_poke_found', 'hugh', `
hugh(happy): Stick: recovered. Slightly chewed, but structurally sound.`);
D('s0_poke_done', 'pokewell_0', `
npc(happy): ME STICK! *poke* Ahh. Still works.
hugh(happy): Customer satisfaction achieved!
npc: Tell you what. I'm makin' it family law. Every Pokewell what meets you pokes you. To check.
hugh(thinking): To check what?
npc: That you're real. Or a demon. Whichever. We'll know it when we poke it.
hugh(love): A family tradition! I'm honored. I think.`);
M({ id: 's0_poke', age: 0, giver: 'pokewell_0', requires: 'm0_ditch', title: 'A Stick For All Seasons',
  desc: 'A wolf stole Ned Pokewell\'s heirloom poking stick. Get it back.', offer: 's0_poke_offer',
  steps: [
    { kill: 3, enemy: ['wolf', 'bog_goblin', 'bandit'], region: 'bogmire', anchor: 'camp_3', spawn: [['wolf', 3]], label: 'Chase down the stick-thieving wolves' },
    { interact: 'heirloom_stick', sprite: 'scroll', region: 'bogmire', anchor: 'camp_3', offset: { x: 30, y: -30 }, verb: 'Pick up the stick', say: 's0_poke_found', label: 'Find Ned\'s stick' },
    { talk: 'pokewell_0', say: 's0_poke_done', label: 'Return the stick to Ned' },
  ], reward: { gold: 40, flag: 'pokewell_tradition' } });

// ------------------------------------------------------------------ SIDE 0: dragon insurance
D('s0_vex_offer', 'vexwold_0', `
npc: Tin man. Business proposition. Some of my customers are, shall we say, behind on premiums.
hugh(thinking): You want me to collect overdue dragon insurance?
npc: I want you to remind them, firmly, that fire is hot and I'm the only one selling paperwork about it.
hugh(happy): Debt collection! That's practically customer service.`);
D('s0_vex_done', 'vexwold_0', `
npc: Excellent. And your fee is... zero, per clause 14b.
hugh(thinking): Clause 14b: "No payment to persons made of metal, demons or Gary."
npc(smug): Ironclad. Ha. Iron. You get it.
hugh(smug): I've read clause 14b. I've also read your purse. It's lighter now.
npc(angry): You... you robbed me while I was gloating!
hugh(happy): I find people gloat with their pockets open. Thank you for your business!
npc(angry): This isn't over, Hugh! My children will remember! My children's children!
hugh(happy): I'll look forward to meeting them!`);
M({ id: 's0_vex', age: 0, giver: 'vexwold_0', requires: 'm0_tax', title: 'Premium Collection',
  desc: 'Barnaby Vexwold I sells "dragon insurance" and wants help collecting premiums. Help, then make sure you get paid.', offer: 's0_vex_offer',
  steps: [
    { crime: '*', n: 2, label: 'Commit 2 crimes ("collections")' },
    { talk: 'vexwold_0', say: 's0_vex_done', label: 'Collect your fee from Vexwold' },
  ], reward: { gold: 120, flag: 'vexwold_grudge' } });

// ------------------------------------------------------------------ SIDE 0: miracle
D('s0_saint_offer', 'prudence', `
npc: Saint Hugh! The village well has gone foul. It tastes of frog and regret.
npc: If you could turn the water into ale, it would be a true miracle.
hugh(worried): I can't do miracles, Sister. But I can do *logistics*.
npc(happy): Hallelujah!`);
D('s0_saint_well', 'hugh', `
hugh(thinking): A pipe from the brewery's back barrels, through the hedge, into the well.
hugh(happy): Gravity-fed. Nobody will notice. Except the brewer.
ethics: ⚠ Notice: You are diverting stolen beer and calling it divine intervention.
hugh(smug): Faith-based supply chain management. Snoozed for {snooze}.`);
D('s0_saint_done', 'prudence', `
npc(happy): IT'S ALE! The well gives ALE! A MIRACLE!
hugh(happy): Please drink responsibly. Also, please stand back from the brewer. He's upset.
npc: The village will build a shrine to you!
hugh(love): Could you make it a donation box? Asking for the space program.`);
M({ id: 's0_saint', age: 0, giver: 'prudence', requires: 'm0_club', title: 'Miracle, Pending Review',
  desc: 'Sister Prudence thinks you are a saint and wants a miracle: turn the well into ale. You have timber and low standards.', offer: 's0_saint_offer',
  steps: [
    { collect: 'timber', n: 5, take: true, label: 'Gather timber for a "miracle" pipe' },
    { interact: 'well', sprite: 'barrel', region: 'bogmire', anchor: 'town', offset: { x: -110, y: 60 }, verb: 'Install the miracle', say: 's0_saint_well', label: 'Rig the village well' },
    { talk: 'prudence', say: 's0_saint_done', label: 'Show Sister Prudence the miracle' },
  ], reward: { gold: 90, notoriety: 3 } });
