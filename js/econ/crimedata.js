// Crime data (pure; also imported by the headless balance sim). Rewards are in age-0 gold units, scaled by AGE_MULT.
// type -> base reward (age-0 gold units, current-age resource count, older resource count), heat, cooldown seconds
export const TYPE = {
  pickpocket: { gold: 45, res: 1, old: 0, heat: 8, cd: 120, icon: 'hand', how: 'Follow the mark from BEHIND. Press F to start a lift, then F again when the needle is in the green. Three lifts. If they turn around, look innocent (stand further away).' },
  burglary: { gold: 80, res: 5, old: 2, heat: 10, cd: 180, icon: 'pick', how: 'Sneak in, rummage the loot spots (F), stay out of the watchmen\'s vision cones, then walk out. Being seen fills their "?" meter. Full meter = alarm and a fight.' },
  highway: { gold: 110, res: 7, old: 3, heat: 16, cd: 210, icon: 'crate', how: 'A shipment is rolling through with an escort. Ambush it: defeat every escort, then crack the strongbox (F).' },
  racket: { gold: 60, res: 3, old: 1, heat: 8, cd: 200, icon: 'mask', how: "Offer 'protection' with a menacing-but-polite line. Bolder lines pay more but may be refused, in which case the owner's cousins get involved. Success adds steady protection income." },
  smuggle: { gold: 95, res: 6, old: 2, heat: 10, cd: 180, icon: 'crate', how: 'Pick up the contraband and reach the buyer before the timer runs out. Patrols with lanterns are watching the roads: avoid their cones or fight through.' },
  salvage: { gold: 110, res: 8, old: 3, heat: 6, cd: 200, icon: 'chip', how: 'Grab the glowing Swarm-tech nodes before the timer runs out, then return to the beacon. The Swarm will notice. The Swarm always notices.' },
  heist: { gold: 200, res: 9, old: 4, heat: 24, cd: 300, icon: 'vault', how: 'Crack the vault (dial minigame), then survive the alarm: waves of guards. Clear them all and grab the loot.' },
  forgery: { gold: 100, res: 3, old: 2, heat: 6, cd: 160, icon: 'quill', how: 'Memorize the original for a few seconds, then rebuild a perfect copy. Accuracy = payout.' },
  hack: { gold: 140, res: 4, old: 2, heat: 10, cd: 200, icon: 'chip', how: 'Repeat the port-knock sequences on the terminal. Three rounds. Mistakes get you traced.' },
  insurance: { gold: 170, res: 6, old: 3, heat: 4, cd: 240, icon: 'dish', how: 'Your satellite is insured for a fortune. Nudge it into space junk with thrusters. Hit the rival company\'s satellite for a double claim.' },
};
export const CRIME_DEFS = [
  // age 0 — bogmire
  { id: 'pick_reeve', age: 0, region: 'bogmire', anchor: 'crime_1', type: 'pickpocket', name: "The Reeve's Purse", mark: 'Reeve Oswin', look: { body: '#8a3a3a', hat: 'feather', hatColor: '#3a2a2a' }, desc: 'Reeve Oswin collects taxes in a purse the size of a goose. I would simply like to hold it. Briefly. Forever.' },
  { id: 'rob_taxcart', age: 0, region: 'bogmire', anchor: 'crime_2', type: 'highway', name: 'The Tithe Cart', cart: 'cart', desc: "A cart full of the village's taxes, escorted by knights. I'm just redirecting public funds to a public good: me." },
  { id: 'burgle_tithe', age: 0, region: 'bogmire', anchor: 'crime_3', type: 'burglary', tech: 't0_hairpin', name: 'The Tithe Barn', house: 'barn', desc: 'The tithe barn holds a tenth of everything. I only want a tenth of that. Or all of it. Rounding is hard.' },
  { id: 'racket_miller', age: 0, region: 'bogmire', anchor: 'crime_4', type: 'racket', name: 'The Mill of Miller Mills', client: 'Miller Mills', desc: "Miller Mills' mill has a lot of flammable flour. It would be a shame if he didn't have a premium safety subscription." },
  // age 1 — castlereach
  { id: 'pick_bishop', age: 1, region: 'castlereach', anchor: 'crime_1', type: 'pickpocket', name: "The Bishop's Indulgences", mark: 'Bishop Pomfrey', look: { body: '#e8e0f0', hat: 'tall', hatColor: '#c83a5a' }, desc: 'Bishop Pomfrey sells forgiveness by the pound. I am going to need a lot of it, so I will be helping myself.' },
  { id: 'rob_caravan', age: 1, region: 'castlereach', anchor: 'crime_2', type: 'highway', name: 'The Baron\'s Tax Caravan', cart: 'cart', desc: "The Baron's taxes roll by every day. They roll right past my lair. It's practically a delivery." },
  { id: 'burgle_manor', age: 1, region: 'castlereach', anchor: 'crime_3', type: 'burglary', tech: 't1_grapple', name: 'Lord Fennick\'s Manor', house: 'manor', desc: 'Lord Fennick owns eleven gold goblets and drinks from one. I will be fixing that inefficiency.' },
  { id: 'racket_smith', age: 1, region: 'castlereach', anchor: 'crime_4', type: 'racket', name: 'The Blacksmith Guild', client: 'Guildmaster Brann', desc: 'The Blacksmith Guild makes swords for everyone. Everyone includes people who might hurt the Guild. Food for thought.' },
  { id: 'smuggle_wine', age: 1, region: 'castlereach', anchor: 'crime_5', type: 'smuggle', tech: 't1_barrels', name: 'Wine Past the Toll', cargo: 'barrel', desc: 'The toll gate charges a "wine tax". I charge a "no tax" tax. My tax is better.' },
  // age 2 — vellenza
  { id: 'pick_patron', age: 2, region: 'vellenza', anchor: 'crime_1', type: 'pickpocket', name: "The Patron's Purse", mark: 'Signor Ducato', look: { body: '#3a8a6a', hat: 'feather', hatColor: '#2a2a3a' }, desc: 'Signor Ducato funds the arts. He is about to fund an emerging artist: a robot with sticky fingers.' },
  { id: 'forge_master', age: 2, region: 'vellenza', anchor: 'crime_2', type: 'forgery', tech: 't2_quill', doc: 'painting', name: 'The Masterpiece Swap', desc: 'The Duke paid a fortune for a painting of a goose. I can paint a goose. I can paint a better goose.' },
  { id: 'burgle_gallery', age: 2, region: 'vellenza', anchor: 'crime_3', type: 'burglary', house: 'gallery', name: 'The Galleria After Hours', desc: 'The Galleria closes at sundown. I open at sundown. We have complementary schedules.' },
  { id: 'smuggle_salt', age: 2, region: 'vellenza', anchor: 'crime_4', type: 'smuggle', cargo: 'crate', name: 'Saltpeter Run', desc: 'Saltpeter is very regulated, because it explodes. I am very careful, because I also explode, slightly.' },
  { id: 'heist_banco', age: 2, region: 'vellenza', anchor: 'crime_5', type: 'heist', tech: 't2_banking', name: 'Banco Bellavista', desc: 'The first bank in town. Obviously someone needs to be the first to rob it. Historically important work.' },
  // age 3 — smogport
  { id: 'pick_tophat', age: 3, region: 'smogport', anchor: 'crime_1', type: 'pickpocket', name: 'The Industrialist\'s Watch', mark: 'Mr. Cogsworth-Penn', look: { body: '#2a2a3a', hat: 'tall', hatColor: '#1a1a22' }, desc: 'Mr. Cogsworth-Penn owns six factories and a pocket watch worth a seventh. Time is money. I would like his time.' },
  { id: 'smuggle_coal', age: 3, region: 'smogport', anchor: 'crime_2', type: 'smuggle', cargo: 'crate', name: 'Black Market Coal', desc: 'Coal, but sold without the 200% "civic improvement" markup. I am improving civics directly.' },
  { id: 'forge_notes', age: 3, region: 'smogport', anchor: 'crime_3', type: 'forgery', tech: 't3_plates', doc: 'banknote', name: 'Counterfeit Banknotes', desc: 'The Royal Mint prints money. I also print money. The difference is a crown and some paperwork.' },
  { id: 'heist_grims', age: 3, region: 'smogport', anchor: 'crime_4', type: 'heist', tech: 't3_stetho', name: 'Grimsworth & Sons Vault', desc: 'Grimsworth & Sons have never been robbed. That is a lot of pressure on them. I will relieve it.' },
  { id: 'racket_factory', age: 3, region: 'smogport', anchor: 'crime_5', type: 'racket', name: 'The Match Factory', client: 'Foreman Gritt', desc: 'Foreman Gritt runs a match factory. Matches are a fire hazard. I am a fire-hazard consultant. With a club.' },
  // age 4 — metroburg
  { id: 'hack_bank', age: 4, region: 'metroburg', anchor: 'crime_1', type: 'hack', tech: 't4_modem', name: 'The Mainframe', desc: 'First National Moneybank keeps its money on a computer. I am a computer. This is a family matter.' },
  { id: 'heist_vault', age: 4, region: 'metroburg', anchor: 'crime_2', type: 'heist', name: 'The Metroburg Reserve', desc: 'The vault door weighs 40 tons. I weigh considerably less, but I have a positive attitude.' },
  { id: 'racket_laundro', age: 4, region: 'metroburg', anchor: 'crime_3', type: 'racket', name: 'Suds & Sons Laundromat', client: 'Mr. Suds', desc: 'A laundromat that launders money for the mob. I would like to launder it once more. Into my pocket.' },
  { id: 'rob_armored', age: 4, region: 'metroburg', anchor: 'crime_4', type: 'highway', tech: 't4_getaway', cart: 'truck', name: 'The Armored Truck', desc: 'An armored truck full of cash, a schedule, and a route. The schedule is public. That is basically an invitation.' },
  { id: 'forge_bills', age: 4, region: 'metroburg', anchor: 'crime_5', type: 'forgery', tech: 't4_copier', doc: 'bills', name: 'Photocopied Cash', desc: 'The photocopier jams on every page except money. I respect its priorities.' },
  { id: 'smuggle_oil', age: 4, region: 'metroburg', anchor: 'crime_6', type: 'smuggle', cargo: 'barrel', name: 'Midnight Oil', desc: 'Off-the-books oil, on-the-books robot. Burning the midnight oil, but transporting it instead.' },
  // age 5 — launchpad
  { id: 'hack_control', age: 5, region: 'launchpad', anchor: 'crime_1', type: 'hack', name: 'Mission Control', desc: "Rival Rocket Corp's mission control has a password. It is 'password'. I still have to type it, rapidly." },
  { id: 'fraud_sat', age: 5, region: 'launchpad', anchor: 'crime_2', type: 'insurance', tech: 't5_actuary', name: 'Satellite Insurance Fraud', desc: 'My satellite is insured against "unforeseeable accidents". I am going to foresee one very precisely.' },
  { id: 'pirate_orbit', age: 5, region: 'launchpad', anchor: 'crime_3', type: 'highway', tech: 't5_tractor', cart: 'hauler', name: 'Orbital Piracy', desc: 'A cargo hauler full of moon rocks and tax refunds. Yo ho, yo ho, a polite pirate\'s life for me.' },
  { id: 'burgle_lab', age: 5, region: 'launchpad', anchor: 'crime_4', type: 'burglary', house: 'lab', name: 'The R&D Lab', desc: "Rival Rocket Corp's R&D lab. I'm doing industrial espionage, but nicely: I'll leave a thank-you note." },
  { id: 'smuggle_chips', age: 5, region: 'launchpad', anchor: 'crime_5', type: 'smuggle', cargo: 'crate', name: 'Silicon Smuggling', desc: 'Microchips, undeclared. Like regular chips, but each one can run a toaster or a missile.' },
  // age 6 — galactic planets
  { id: 'shake_asteroid', age: 6, region: 'planet_verdigris', anchor: 'crime_1', type: 'racket', client: 'Foreman Krrb', miner: true, name: 'Asteroid Shakedown', desc: 'Krrb\'s mining outfit is exposed out here. Meteors, pirates, a polite robot with a hammer. So many hazards.' },
  { id: 'pirate_convoy', age: 6, region: 'planet_verdigris', anchor: 'crime_2', type: 'highway', cart: 'hauler', name: 'Xenite Convoy', desc: 'A Xenite convoy and its escort. The escort is very large. I am very sorry, in advance.' },
  { id: 'salvage_cinder', age: 6, region: 'planet_cinder', anchor: 'crime_1', type: 'salvage', name: 'Swarm-Tech Salvage', desc: 'The Swarm left tech lying around. Finders keepers. Losers weepers. Overminds, mad.' },
  { id: 'heist_exchange', age: 6, region: 'planet_cinder', anchor: 'crime_2', type: 'heist', name: 'The Xenite Exchange', desc: 'The richest vault in nine systems. My plan has 40 steps. Steps 2 through 39 are "be polite".' },
  { id: 'hack_hive', age: 6, region: 'planet_hive', anchor: 'crime_1', type: 'hack', tech: 't6_decoder', name: 'Hive Mind Intrusion', desc: 'I will join the hive group chat and change the topic. It has been "CONSUME" for nine million years.' },
  { id: 'salvage_hive', age: 6, region: 'planet_hive', anchor: 'crime_2', type: 'salvage', name: 'Brood-Node Harvest', desc: 'The brood nodes are worth a fortune. They are also screaming. I will wear ear protection.' },
];

