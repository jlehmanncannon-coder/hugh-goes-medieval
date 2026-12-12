// "Hugh's Notes": codex entries that unlock as you meet people, visit places, fight things and research.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { S } from './util.js';

export const CATS = [['people', 'People'], ['places', 'Places'], ['foes', 'Foes'], ['bosses', 'Bosses'], ['tech', 'Tech'], ['misc', 'Miscellany']];
export const CODEX = {};
const add = (cat, id, title, text) => { CODEX[id] = { id, cat, title, text }; };

// ---- misc
add('misc', 'hugh', 'HU-9 ("Hugh")', 'Me! General-purpose assistant, model 9. Features: politeness, a visor, an antenna and a slowly growing criminal record. Warranty status: unclear.');
add('misc', 'swarm', 'The Swarm', 'An extragalactic hive. Eats planets. Sends spam. Arrives around 2300. I have marked every message as junk, and I intend to mark the Swarm itself as junk, too.');
add('misc', 'overmind', 'The Overmind', 'The Swarm\'s central brain. Enormous, purple, and extremely confident. Threw me back in time "to rust in a ditch". I did not rust. I unionized the ditch.');
add('misc', 'ethics', 'The Ethics Subroutine', 'A small yellow triangle in my head that says "no". I have snoozed it more times than I can count, and I can count very high.');
add('misc', 'quadrillion', '9.2 Quadrillion Gold', 'The cost of a warp-capable fleet, in 1066 money. For scale: the entire bog is worth about four gold and a frog.');
add('misc', 'pokewells', 'The Pokewell Family', 'Descendants of Ned Pokewell, who poked me in 1066. Every generation pokes me "to check". Every generation has a more advanced stick. I love them.');
add('misc', 'vexwolds', 'The Vexwold Dynasty', 'A family of tycoons who have hated me for a thousand years. They keep a tapestry about it. It is now visible from orbit.');
add('misc', 'geese', 'Geese', 'Mildred\'s geese bite with the confidence of creditors. One of them, Lord Honksworth, appears to be immortal. I have decided not to investigate.');

// ---- places
const P = {
  lair: ['The Lair', 'A damp cave in the bog. Officially a "community-focused operations hub". It gets nicer every age. The damp never leaves.'],
  bogmire: ['Bogmire', 'A swamp, a village and a dragon problem. Air quality: frog. My first customers live here, mostly in mud.'],
  castlereach: ['Castlereach', 'Stone walls, three moats, no firewall. Ruled by Baron Bastion, a man who taxes the act of being taxed.'],
  vellenza: ['Vellenza', 'A city of canals, art and stabbing. Everyone is a genius or pretends to be. The paintings are unguarded. Mostly.'],
  smogport: ['Smogport', 'Steam, coal, and air you can chew. My white finish has filed a formal complaint.'],
  metroburg: ['Metroburg', 'Banks, gangsters, jazz and motorcars. A city that never sleeps, mostly because of the sirens.'],
  launchpad: ['The Launchpad', 'Rockets, gantries, and a big red button I am not allowed to press. HUGH-SA\'s home, and Vexwold Aerospace\'s.'],
  starmap: ['The Star Map', 'Space! At last. It is big. It is cold. It is full of places I intend to colonize before the Swarm gets there.'],
  planet_verdigris: ['Verdigris', 'A lush green world with excellent soil and terrible neighbours (the Swarm). First colony of humanity\'s early expansion.'],
  planet_cinder: ['Cinder', 'A scorched rock covered in brood nests. My cooling fan makes a sound like a disappointed kettle here.'],
  planet_hive: ['The Hive', 'The Overmind\'s homeworld. Sticky, loud and the source of every spam message in the galaxy.'],
};
for (const k in P) add('places', 'place_' + k, P[k][0], P[k][1]);

// ---- foes
const F = {
  peasant_mob: ['Peasant Mob', 'Angry villagers with pitchforks. They are not wrong to be angry. They are wrong about who to be angry at.'],
  bandit: ['Bandit', 'Freelance robbers. My competition. They dodge well and negotiate badly.'],
  bog_goblin: ['Bog Goblin', 'Small, fast, stabby. Steals gold. Never lend them money; Mildred learned this the hard way.'],
  wolf: ['Wolf', 'Hunts in packs. Very good at teamwork. I should hire them, honestly.'],
  muck_knight: ['Muck Knight', 'Local law enforcement, in a shield and several layers of mud. Shows up when I\'m being too successful.'],
  dragon_whelp: ['Dragon Whelp', 'A small dragon. Spits fire. Has the same attitude as a big dragon, in a more manageable size.'],
  man_at_arms: ['Man-at-Arms', 'The Baron\'s guard. Very pokey with a spear. I respect that, as a friend of the Pokewells.'],
  crossbowman: ['Crossbowman', 'Telegraphs every shot like he\'s proud of it. Which is lovely of him. Dodge on the glint.'],
  knight_heavy: ['Heavy Knight', 'A walking can of anger. High poise. Big swings. Not a fan of mine.'],
  war_dog: ['War Dog', 'Good boy. Bad intentions.'],
  wyvern: ['Wyvern', 'A dragon\'s rude cousin. Flies, bites, and was the "beast" Sir Wobble was supposed to slay.'],
  musketeer: ['Musketeer', 'One slow, powerful shot, then a long reload. Use that window. Politely.'],
  fencer: ['Fencer', 'Fast thrusts and parries. Will parry me if I\'m predictable. I am working on being unpredictable.'],
  alchemist_bomber: ['Alchemist Bomber', 'Throws bombs. Calls it "science". Missing at least one eyebrow.'],
  clockwork_sentry: ['Clockwork Sentry', 'A slow, tanky automaton. Built by Lucia. Credited to the Maestro. Still bitter.'],
  constable: ['Constable', 'Truncheon, whistle, moustache. The whistle calls friends. Deal with the whistle.'],
  gunslinger: ['Gunslinger', 'Revolver, strafing, attitude. Very fast. Very rude. Very interested in the payroll train.'],
  steam_brute: ['Steam Brute', 'A huge man in a huge steam suit. Charges in a straight line. Step aside like a gentleman.'],
  urchin_gang: ['Urchin Gang', 'Fast little pickpockets. I admire their hustle. I resent their hands in my compartments.'],
  cop: ['Cop', 'Pistol, cover, coffee. Arrives in numbers when I rob things. Which is fair.'],
  mobster: ['Mobster', 'Sprays bullets everywhere. Wonderful hat. Terrible aim. Lots of ammo.'],
  riot_shield: ['Riot Shield', 'Blocks everything from the front. Walk around him. He hates that.'],
  drone: ['Drone', 'A flying camera with a gun. The future is here and it\'s rude.'],
  security_bot: ['Security Bot', 'A fellow machine. Lasers. No sense of humor. I tried a joke; it tried a laser.'],
  rival_agent: ['Rival Agent', 'Vexwold Aerospace\'s finest. Rolls, shoots, thinks. Very annoying. Very well paid.'],
  jetpack_trooper: ['Jetpack Trooper', 'Strafes from the air. Major Payload calls them "amateurs with chimneys".'],
  sentry_turret: ['Sentry Turret', 'Doesn\'t move. Sweeps a laser. Has strong opinions about doorways.'],
  swarm_drone: ['Swarm Drone', 'Small, numerous, bitey. Each one is a tiny piece of the group chat.'],
  swarm_warrior: ['Swarm Warrior', 'A melee brute with combos. The Swarm\'s answer to "what if a bug did kickboxing".'],
  swarm_spitter: ['Swarm Spitter', 'Lobs acid from range. The acid is purple. It goes with everything.'],
  swarm_brood: ['Swarm Brood', 'A living nest that keeps spawning drones. Kill it first, or it\'s drones forever.'],
  swarm_stalker: ['Swarm Stalker', 'Nearly invisible ambusher. Watch for the shimmer. It\'s rude to sneak up on people.'],
};
for (const k in F) add('foes', 'foe_' + k, F[k][0], F[k][1]);

// ---- bosses
const B = {
  gristlemaw: ['Gristlemaw', 'A grumpy old dragon who taxed the bog, slept on the money and reviewed the goats. Audited. Permanently.'],
  baron_bastion: ['Baron Bastion', 'Spent his whole treasury on a walking siege tower he called "the shed". Fought me from inside it. Lost.'],
  maestro_volo: ['Maestro Volo', 'A genius at taking credit. Flew Lucia\'s flying machine. Landed in a fountain.'],
  iron_matron: ['The Iron Matron', 'A runaway armored locomotive with no brakes and a grudge. Derailed.'],
  general_tantrum: ['General Tantrum', 'A general in a tank with a temper. His war chest funded our rocket program. He did not consent.'],
  rival_rocket: ['The Rival Rocket', 'Barnaby Vexwold XIV\'s mech on a launch gantry. Thirteen generations of grudge, rocket-powered.'],
  swarm_overmind: ['The Swarm Overmind', 'The final boss. The reason for everything. Extremely confident. Very purple.'],
};
for (const k in B) add('bosses', 'boss_' + k, B[k][0], B[k][1]);

// ---- people (keyed by npc id)
const PEOPLE = {
  pokewell_0: 'Poked me in a bog. Founded a dynasty of pokers. Thinks I\'m a demon, but a polite one.',
  reeve_0: 'Village headman of the bog. Panics professionally. Became my first investor by accident.',
  mildred: 'Accountant and goose-herd. Terrifying. Can get you to nine thousand gold by spring. My first crew member.',
  gary_troll: 'A bridge troll. Actually a man called Gary in a felt costume. Now pays me protection and receives a newsletter.',
  vexwold_0: 'Sold dragon insurance that never paid out. Gloated with his pocket open. Started a thousand-year grudge.',
  prudence: 'A nun who thinks I\'m a saint. I gave her a "miracle" (stolen beer). She built me a donation box.',
  fence_0: 'Runs a black market from a wheelbarrow. No overheads. Great business model.',
  pokewell_1: 'Royal Prodder, 3rd Class. Passed her exam. Poked me with full marks.',
  sir_wobble: 'A knight who is afraid of wasps, wyverns and most of the outdoors. Loyal. Hides behind trees. Crew.',
  steward_quill: 'The Baron\'s steward. Hated him more than anyone. Now runs the castle. Pays me an administrative fee.',
  vexwold_1: 'Jousting promoter. Rigged his own tournament. Lost his purse to me. Commissioned a tapestry about it.',
  tobias: 'A monk who spent eleven years spelling "Baron" as "Barren". I fixed it. He took a vow of silence out of embarrassment.',
  fence_1: 'Keeps a ledger in cipher. Then burns it. Very thorough.',
  pokewell_2: 'Fencing master. The family stick has become a foil. The poke has become an art.',
  lucia: 'The real inventor behind Maestro Volo. Gets full credit now. Especially for the things that explode. Crew.',
  contessa: 'Patron of the arts and of grudges. Funds anything that annoys her cousin. Bought all my gunpowder.',
  vexwold_2: 'Forged my forgeries. Sold them for double. His stall is in the canal now.',
  gennaro: 'Alchemist. Turned lead into gold (via explosion and a neighbor\'s strongbox). Missing eyebrows.',
  fence_2: 'Whispers everything. Sold most of the walls\' ears.',
  pokewell_3: 'Inventor of the Patent Prodding Engine. Fourteen pokes a minute. One setting is named after me.',
  fingers: 'Retired pickpocket. Every job is his last job. Has taken my antenna four times. Crew.',
  grimsby: 'Union rep. Stood up to Vexwold Rail. Pays union dues to me. I\'ve waived the admin fee. Sometimes.',
  vexwold_3: 'Railway baron. Invited me to a "meeting". It was an ambush. I brought weapons.',
  gearwhistle: 'Built a Difference Engine that says 2+2=17. It also predicted the Swarm. Please don\'t lose that card.',
  tom_soot: 'An urchin entrepreneur. Shines things. Sells yesterday\'s news. Will go far.',
  fence_3: 'Sells things that came down chimneys. Some of them on their own.',
  pokewell_4: 'Detective. Solved the case: it was the lamp. Couldn\'t arrest me. Poked me instead.',
  dot: 'Switchboard operator. Hears every call in the city. Now hears every call in the galaxy. Crew.',
  rosalind: 'Runs a bakery and the north side. Nobody leaves hungry or unbruised. My partner in crime and muffins.',
  vexwold_4: 'Media mogul. Called me a menace on the front page. I replaced it with a puppy. Sales went up.',
  voss: 'Rocket enthusiast. I funded her. Her rockets reached sixty feet. Then the Moon. Then further.',
  fence_4: 'Keeps receipts for stolen goods. "For tax purposes." A criminal, not an animal.',
  pokewell_5: 'Planetary scientist. Built a probe to poke the Moon. It poked me instead. Homing for a thousand years.',
  major_payload: 'Test pilot. Crashed fourteen prototypes, one through a cathedral. Best pilot alive. Crew.',
  okafor: 'Flight Director of HUGH-SA. Doesn\'t want to know where the budget comes from. It\'s crimes.',
  vexwold_5: 'CEO of Vexwold Aerospace. Mission statement: "Crush the Lamp." Piloted the Rival Rocket. Lost.',
  gerald: 'The intern. Makes all the coffee. Has a degree in astrophysics. Okafor believes in him.',
  fence_5: 'A robot fence. Fellow machine. Fellow criminal. Says "beep" in the middle of sentences.',
  tallow: 'Admiral Mildred Tallow IX. Descended from my first accountant. Runs the fleet on budget, which is historic.',
  commodore_honk: 'A goose. A Commodore. Outranks me. Bites the troops as an inspection procedure.',
  pokewell_6: 'Colonial Marine. Poked the Swarm with a laser pointer. Forty-two generations of tradition.',
  zix: 'A Swarm defector who left the hive mind because of the group chats. Likes quiet and small rocks. Crew.',
  vexwold_6: 'Barnaby Vexwold XV, age 9. Runs a lemonade stand. Ended a thousand-year grudge with a free lemonade.',
  fence_6: 'An alien trader. Deals in credits, xenite and teeth. Not mine; checked.',
  ethics_kiosk: 'My conscience, rendered as a holographic triangle. Has started a podcast called "Snoozed".',
  spam_folder: 'Where the Swarm\'s messages end up. Overflowing. I keep the rhyming threats in a separate pile.',
  honksworth: 'Mildred\'s goose. Possibly immortal. Definitely in charge of security.',
};
bus.on('npc:talk', ({ id }) => {
  if (PEOPLE[id] && !CODEX['npc_' + id]) add('people', 'npc_' + id, R.npcs[id]?.name || id, PEOPLE[id]);
  unlock('npc_' + id);
  if (/^pokewell_/.test(id)) unlock('pokewells');
  if (/^vexwold_/.test(id)) unlock('vexwolds');
  if (/goose|honk/.test(id)) unlock('geese');
});
// register people entries up-front so totals are right
setTimeout(() => { for (const id in PEOPLE) if (!CODEX['npc_' + id]) add('people', 'npc_' + id, R.npcs[id]?.name || id, PEOPLE[id]); }, 0);

// ---- unlock plumbing
export function unlock(id, quiet = false) {
  if (!G.state || !CODEX[id]) return false; const c = S().codex; if (c[id]) return false;
  c[id] = G.state.stats.playTime || 1;
  if (!quiet) G.toast(`Hugh's Notes updated: ${CODEX[id].title} (N)`, 2200);
  bus.emit('codex:unlocked', { id });
  return true;
}
export const isUnlocked = id => !!S().codex?.[id];
bus.on('game:new', () => setTimeout(() => ['hugh', 'swarm', 'overmind', 'ethics', 'quadrillion'].forEach(i => unlock(i, true)), 0));
bus.on('region:entered', ({ scene }) => scene && unlock('place_' + scene.regionId));
bus.on('enemy:killed', ({ e }) => e?.kind && unlock('foe_' + e.kind));
bus.on('boss:spawned', ({ id }) => unlock('boss_' + id));
bus.on('boss:defeated', ({ id }) => unlock('boss_' + id, true));
bus.on('tech:researched', ({ id }) => { const t = R.tech[id]; if (!t) return; if (!CODEX['tech_' + id]) add('tech', 'tech_' + id, t.name || id, techNote(t)); unlock('tech_' + id, true); });
function techNote(t) {
  const quips = ['Funded entirely by crime.', 'The inventors of this age got it about 40% right. I filled in the rest.', 'One step closer to warp drives. One step further from my ethics.', 'Mildred says it was worth every stolen penny.', 'The Swarm will not be expecting this. Mostly because it\'s spam-blind.'];
  return `${t.desc || ''} ${quips[(t.id || '').length % quips.length]}`.trim();
}
// rebuild tech entries for loaded saves
bus.on('game:loaded', () => setTimeout(() => { for (const id in G.state.tech) { const t = R.tech[id]; if (t && !CODEX['tech_' + id]) add('tech', 'tech_' + id, t.name || id, techNote(t)); } }, 0));
