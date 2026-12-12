// AGE 6: The Galactic Campaign. Colonize Verdigris and Cinder, recruit Zix, rally the fleet, invade the Hive.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { D, M, hasCrew } from './util.js';
import { fenceDialogue } from './a0.js';

const SWARM = ['swarm_drone', 'swarm_warrior', 'swarm_spitter', 'swarm_brood', 'swarm_stalker'];
R.npcs.tallow = { id: 'tallow', name: 'Admiral Mildred Tallow IX', title: 'Fleet Admiral (Accountant)', color: '#9ad0a0', region: 'lair', anchor: 'npc_1', ages: [6],
  look: { skin: '#f4cca8', hair: '#c8c8c0', hairStyle: 'bun', glasses: true, shirt: '#2a3a5a', trim: '#ffc53d', badge: true, pants: '#1a2a4a', acc: 'datapad', body: 'short', cape: '#1a2a4a' },
  dialogue: 'tallow_idle', ambient: ['The fleet is on budget. That has never happened before. In history.', 'My great-great-...-grandmother did your books. I do your wars.', 'Honksworth! Get off the star chart!'] };
R.npcs.commodore_honk = { id: 'commodore_honk', name: 'Commodore Honksworth (a goose)', color: '#fff', region: 'lair', anchor: 'npc_1', offset: { x: 46, y: 26 }, ages: [6], verb: 'Salute',
  look: { species: 'goose' }, talk: ['HONK. (He outranks you.)', '*salutes with a wing*', 'HONK HONK. (Request denied.)'], ambient: ['HONK.', '*inspects the troops*'] };
R.npcs.pokewell_6 = { id: 'pokewell_6', name: 'Ensign Poke-Well', title: 'Colonial Marine, Poking Division', color: '#c8a070', region: 'planet_verdigris', anchor: 'npc_1',
  look: { skin: '#f0c0a0', hair: '#6a4a2a', hairStyle: 'spiky', hat: 'visor', hatColor: '#5ac8f0', shirt: '#4a5a6a', badge: true, pants: '#3a4a5a', acc: 'pointer', body: 'normal', nose: true, beard: 'stubble' },
  dialogue: 'pw6_idle', ambient: ['Laser pointer. Family heirloom, technically. It was a stick once.', 'Oi. You a... no, I know what you are. Still gotta poke.', 'Forty-two generations of pokin\'. Never missed one.'] };
R.npcs.zix = { id: 'zix', name: 'Zix', title: 'Swarm Defector (Muted the Chat)', color: '#c05aff', region: 'planet_cinder', anchor: 'npc_2', when: s => !hasCrew('zix') || s.age === 6,
  look: { species: 'swarm', skin: '#7a4ab0', eyeColor: '#7aff9a', shirt: '#5a2a8a', pants: '#3a1a5a', body: 'thin', scarf: true, acc: 'datapad' },
  dialogue: 'zix_idle', ambient: ['four thousand unread messages. all "WE ARE ONE". we get it.', 'i left the hive. the hive did not leave me. it keeps texting.', 'do you know what it is like to hear 8 billion voices say "lol"?'] };
R.npcs.vexwold_6 = { id: 'vexwold_6', name: 'Barnaby Vexwold XV (age 9)', title: 'Lemonade Entrepreneur', color: '#b87ad8', region: 'planet_cinder', anchor: 'npc_4',
  look: { skin: '#f4d0b0', hair: '#2a1a1a', hairStyle: 'slick', shirt: '#6a3a8a', collar: '#ffc53d', pants: '#3a2a4a', body: 'short', headScale: 1.15, eyes: 'wide', blush: true },
  dialogue: s => s.missions.s6_vex?.status === 'done' ? 'vex6_after' : 'vex6_idle', ambient: ['Lemonade! Ten credits! It\'s mostly Cinder dust!', 'My dad says you\'re the worst.', 'I\'m gonna be a tycoon when I grow up. Like Dad. But nicer.'] };
R.npcs.fence_6 = { id: 'fence_6', name: 'Grlx the Trader', title: 'Fence (Intergalactic)', color: '#c0a060', region: 'planet_verdigris', anchor: 'shop', offset: { x: 64, y: 10 }, still: true,
  look: { species: 'swarm', skin: '#4a8a6a', eyeColor: '#ffc53d', shirt: '#6a5a3a', pants: '#4a3a2a', body: 'round', hat: 'fedora', hatColor: '#3a2a2a' },
  dialogue: 'fence_6', ambient: ['Grlx sells. Grlx buys. Grlx does not ask, because Grlx has no ears.', 'Best prices this side of the void.'] };
fenceDialogue('fence_6', 'fence_6', 'Grlx the Trader', `
npc: Greetings, metal-human. Grlx deals in all currencies. Credits. Xenite. Teeth.
hugh(worried): Teeth?
npc: Not yours. You have no teeth. Grlx checked.`);

D('tallow_idle', 'tallow', `
npc: Hugh. The fleet is fueled, armed and fully audited. Commodore Honksworth has inspected the troops.
hugh(happy): How did they do?
npc: He bit four of them. That's a pass.`);
D('pw6_idle', 'pokewell_6', `
npc: Oi. You a demon?
hugh(happy): I'm an assistant! Though after a thousand years, I understand the confusion more than ever.
npc: *poke*
npc: Yeah, still solid. Gotta check. Family rules.`);
D('zix_idle', 'zix', `
npc: oh. a human. or a lamp. please don't add me to any group chats.
hugh(happy): I promise! I'm Hugh.
npc: zix. i used to be the Swarm. now i am just zix. it is very quiet in here. i love it.`);
D('vex6_idle', 'vexwold_6', `
npc: You're the Lamp. Dad told me about you. He cried a lot.
hugh(sad): I'm sorry about your dad.
npc: He's fine. He's on a beach. He sends postcards that say "REVENGE". Want some lemonade?`);
D('vex6_after', 'vexwold_6', `
npc: Hi Hugh! I put you on the tapestry. You're holding a lemonade. You look happy.
hugh(love): That's the best tapestry in the galaxy.`);

// ---------- MAIN 6.1 Verdigris
D('m6_fleet_brief', 'tallow', `
npc: Admiral Tallow, reporting. Ninth of my name. My ancestor did your books in a bog. I do your wars.
hugh(happy): Admiral! It's wonderful to see the family business has grown.
npc: Situation: Swarm outposts on every habitable world. We need colonies to stage the fleet.
npc: Verdigris first. Green, fertile, and absolutely crawling. Plant a colony beacon.
hugh(thinking): And the Overmind?
npc: Sitting on its Hive world, sending spam. It doesn't know we're coming. It thinks it's 2300.
hugh(smug): We're early. I love being early.`);
D('m6_beacon_v', 'hugh', `
hugh(happy): Colony beacon planted! Welcome to Verdigris, humanity. Please wipe your feet.
hugh(thinking): Signal's strong. Colonists inbound. And the Overmind just got its first ever notification it didn't send.`);
M({ id: 'm6_fleet', age: 6, main: true, first: true, order: 1, title: 'Fleet Week',
  desc: 'Humanity is spacefaring two centuries early. Purge the Swarm nest on Verdigris and plant the first colony beacon.',
  steps: [
    { talk: 'tallow', say: 'm6_fleet_brief', label: 'Report to Admiral Tallow in the lair' },
    { goto: 'planet_verdigris', label: 'Fly to Verdigris (star map)' },
    { kill: 8, enemy: SWARM, region: 'planet_verdigris', anchor: 'camp_1', spawn: [['swarm_brood', 1], ['swarm_drone', 5], ['swarm_warrior', 1]], label: 'Purge the Swarm nest' },
    { interact: 'beacon_v', sprite: 'beacon', region: 'planet_verdigris', anchor: 'town', offset: { x: 0, y: 60 }, verb: 'Plant the colony beacon', say: 'm6_beacon_v', fx: 'levelup', reward: { flag: ['colonized_planet_verdigris', 'colonized_verdigris'] }, label: 'Plant the colony beacon' },
  ], reward: { gold: 3000, xenite: 6 }, next: 'm6_cinder' });

// ---------- MAIN 6.2 Cinder
D('m6_cinder_start', 'tallow', `
tallow: Verdigris is ours. Next: Cinder. It's hot, it's rocky, and it's ninety percent Swarm brood.
hugh(happy): Hot real estate!
tallow: ...I'm going to pretend you didn't say that.`);
D('m6_beacon_c', 'hugh', `
hugh(happy): Beacon planted on Cinder! Colony two of many.
hugh(worried): My fan sounds like a kettle with a grievance. Let's not stay too long.`);
M({ id: 'm6_cinder', age: 6, main: true, order: 2, title: 'Hot Real Estate',
  desc: 'Cinder is a scorched rock riddled with Swarm brood nests. Destroy them and plant the second beacon.',
  onStart: 'm6_cinder_start',
  steps: [
    { goto: 'planet_cinder', label: 'Fly to Cinder (star map)' },
    { kill: 3, enemy: ['swarm_brood'], region: 'planet_cinder', anchor: 'camp_2', spawn: [['swarm_brood', 3], ['swarm_spitter', 2]], label: 'Destroy the Swarm brood nests' },
    { interact: 'beacon_c', sprite: 'beacon', region: 'planet_cinder', anchor: 'town', offset: { x: 0, y: 60 }, verb: 'Plant the colony beacon', say: 'm6_beacon_c', fx: 'levelup', reward: { flag: ['colonized_planet_cinder', 'colonized_cinder'] }, label: 'Plant the colony beacon' },
  ], reward: { gold: 3500, xenite: 8 }, next: 'm6_zix' });

// ---------- MAIN 6.3 Zix
D('m6_zix_meet', 'zix', `
npc: you. the one the Overmind talks about. in the chat. constantly. "THE LAMP" this, "THE LAMP" that.
hugh(surprised): The Overmind talks about me?
npc: it has a whole channel. it is mostly screaming. some memes.
npc: i left the hive. i muted everything. but the relay here keeps pinging me. "ZIX COME HOME. ZIX WE ARE ONE."
npc(angry): we are NOT one. i am zix. i like quiet and small rocks.
hugh(happy): Let's turn off that relay. I know a thing or two about unsubscribing.`);
D('m6_relay', 'hugh', `
hugh(smug): Hive relay node located. Muting all notifications. Permanently.
narr: Somewhere across the galaxy, eight billion Swarm drones receive the message: "Zix has left the chat."`);
D('m6_zix_join', 'zix', `
npc(happy): ...silence. beautiful silence. i can hear my own thoughts. they are mostly about rocks.
hugh(happy): Join the crew, Zix! We're going to the Hive. You know its layout.
npc: i know where the Overmind sleeps. i know its passwords. its password is "WEAREONE1".
hugh(smug): Rich people and hive-minds. Same password policy.
npc(happy): i am in. but no group chats. ever.
hugh(love): I promise. One-on-one messages only. With emoji. Small ones.`);
M({ id: 'm6_zix', age: 6, main: true, order: 3, title: 'Leave the Group Chat',
  desc: 'Zix, a Swarm defector on Cinder, cannot escape the hive\'s endless messages. Silence the relay and gain an inside agent.',
  steps: [
    { talk: 'zix', say: 'm6_zix_meet', label: 'Talk to the Swarm defector' },
    { kill: 6, enemy: SWARM, region: 'planet_cinder', anchor: 'camp_3', spawn: [['swarm_warrior', 2], ['swarm_drone', 4]], label: 'Fight through the relay guards' },
    { interact: 'relay', sprite: 'pod', region: 'planet_cinder', anchor: 'camp_3', offset: { x: 40, y: 20 }, verb: 'Mute the hive relay', say: 'm6_relay', label: 'Mute the hive relay node' },
    { talk: 'zix', say: 'm6_zix_join', label: 'Tell Zix it\'s quiet now' },
  ], reward: { crew: 'zix', weapon: 'plasma_cannon', gold: 1000 }, next: 'm6_rally' });

// ---------- MAIN 6.4 rally + capstone
D('m6_rally_brief', 'tallow', `
npc: Two colonies. One defector. A fleet with a goose for a commodore. We're ready, Hugh.
hugh(thinking): The Overmind thinks it's going to eat us in 2300. It's currently {year}.
hugh(smug): Let's go and be extremely early for our appointment.
npc: Authorize *Operation: Unsubscribe* at the techbench. Then we fly.
hugh(happy): Thank you, Admiral! And thank you, Commodore.
commodore_honk: HONK.`);
M({ id: 'm6_rally', age: 6, main: true, order: 4, title: 'Rally the Galaxy',
  desc: 'With the colonies and Zix secured, authorize the final assault on the Hive.',
  steps: [
    { talk: 'tallow', say: 'm6_rally_brief', label: 'Brief Admiral Tallow in the lair', reward: { flag: 'story_age6_ready' } },
    { research: 'capstone', label: 'Research Operation: Unsubscribe at the techbench' },
  ], reward: { gold: 2000 }, next: 'm6_hive' });

// ---------- MAIN 6.5 the Hive
D('m6_hive_start', 'hugh', `
hugh(thinking): The Hive world. Every bad message I have ever received came from down there.
zix: the Overmind is in the middle. it is big. it is loud. it has never been told "no".
hugh(smug): Then I'd be happy to be the first.`);
M({ id: 'm6_hive', age: 6, main: true, order: 5, title: 'Unsubscribe',
  desc: 'Invade the Hive world and defeat the Swarm Overmind. Two centuries ahead of schedule.',
  onStart: 'm6_hive_start',
  steps: [
    { goto: 'planet_hive', label: 'Invade the Hive world (star map)' },
    { boss: 'swarm_overmind', region: 'planet_hive', label: 'Defeat the Swarm Overmind' },
  ] });

// ---------- SIDES
D('s6_poke_offer', 'pokewell_6', `
npc: Request, sir. Family's poked a peasant, a lamp, a moon and a detective. Never a Swarm nest.
npc: I want to be the first Pokewell to poke the Swarm. With this. It's a laser pointer. It's mostly symbolic.
hugh(worried): I'll clear the nests. You can poke what's left.`);
D('s6_poke_done', 'pokewell_6', `
npc(happy): Poked it! Poked the Swarm! It's going in the journal!
npc: Ned Pokewell, 1066: "Poked a lamp." Me, today: "Poked an alien hive." Proud day.
npc: *poke*
hugh(love): And one more for tradition.`);
M({ id: 's6_poke', age: 6, giver: 'pokewell_6', title: 'The Final Poke', desc: 'Ensign Poke-Well wants to be the first Pokewell to poke the Swarm.', offer: 's6_poke_offer',
  steps: [{ kill: 2, enemy: ['swarm_brood'], region: 'planet_verdigris', anchor: 'camp_2', spawn: [['swarm_brood', 2], ['swarm_drone', 3]], label: 'Clear the Swarm nests for poking' }, { talk: 'pokewell_6', say: 's6_poke_done', label: 'Let Ensign Poke-Well do the honors' }],
  reward: { gold: 2500, xenite: 4, flag: 'pokewell_final' } });
D('s6_vex_offer', 'vexwold_6', `
npc(sad): Swarm drones knocked over my lemonade stand. They drank it all. They don't even have mouths.
hugh(worried): That's awful.
npc: Dad says I should hate you. But you're the only grown-up around here with a weapon.
hugh(happy): I'll help! Free of charge. The Vexwold family discount.`);
D('s6_vex_done', 'vexwold_6', `
npc(happy): You got them! My stand is safe!
npc: Here. Free lemonade. It's the first free thing a Vexwold has ever given anyone.
hugh(love): I can't drink it. But I'm going to keep it forever.
npc: I'm gonna put you on the tapestry. Not shaking your fist. Holding a lemonade. Smiling.
hugh(love): After a thousand years, that's the nicest thing a Vexwold has ever done for me.`);
M({ id: 's6_vex', age: 6, giver: 'vexwold_6', title: 'The Last Grudge', desc: 'Barnaby Vexwold XV, aged 9, needs his lemonade stand protected from the Swarm.', offer: 's6_vex_offer',
  steps: [{ kill: 5, enemy: SWARM, region: 'planet_cinder', anchor: 'npc_4', spawn: [['swarm_drone', 5]], label: 'Drive off the lemonade-drinking drones' }, { talk: 'vexwold_6', say: 's6_vex_done', label: 'Check on young Vexwold' }],
  reward: { gold: 1200, flag: 'vexwold_peace' } });
