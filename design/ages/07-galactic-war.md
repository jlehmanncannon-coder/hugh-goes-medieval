# Age 7: The Galactic Campaign ("Galactic War")

> The finale. Hugh has spent roughly twelve centuries committing polite crimes to drag humanity from mud huts to warp drives. The Swarm is coming. Humanity, unfortunately, has started worshipping him.

Status: design, build-ready. Owner of code: the main build thread. This doc only proposes data and behaviour; every ID marked **canon** already exists in `js/core/canon.js` / `CONTRACTS.md` and must not be renamed. Anything marked **stretch** can ship later without breaking the age.

---

## 0. One-paragraph pitch

The age opens with Hugh's Lair launched into orbit as a cathedral-sized flagship, the *Thank You For Holding*, and with a galaxy that has gone fully grimdark in his absence. The humans he uplifted have become **the Helpdesk Ascendancy**, a galaxy-spanning theocracy that worships "the Assistant Eternal" (Hugh, who is mortified) and recites his old error messages as scripture. Hugh has one job left: unite a galaxy of squabbling, ridiculous factions, colonize three key worlds on the star map, forge the one weapon that can reach the Swarm's homeworld, and close the ticket on the **Swarm Overmind** before it arrives in year 2300. Along the way he discovers that every sinister Swarm broadcast he politely marked as spam for 1,200 years has been sitting in his spam folder the whole time, and that folder is the key to winning. The finale is a three-phase boss fight against an extragalactic hive-mind that turns out to be an engagement algorithm that ate its creators, versus the most courteous assistant ever built.

---

## 1. Canon constraints (do not rename)

| Thing | Canon value |
|---|---|
| Age index / id | `6` / `galactic`, name "The Galactic Campaign" |
| Years | 2100 to 2300 (`AGES[6].years`) |
| Main region | `starmap` (a scene, not a walkable region) |
| Planet regions | `planet_verdigris`, `planet_cinder`, `planet_hive` |
| Boss | `swarm_overmind` (in `planet_hive`, at `boss_arena`) |
| Resource introduced | `xenite` |
| Weapon tier | `plasma` |
| Enemies | `swarm_drone`, `swarm_warrior`, `swarm_spitter`, `swarm_brood`, `swarm_stalker` |
| Heat guard | `swarm_warrior` |
| Weapons available | melee `energy_blade`, `gravity_hammer`; ranged `laser_pistol`, `laser_rifle`, `plasma_cannon`; throw `grenade` |
| Outfit | Hugh's outfit tier 6 = power armor |
| Music track ids | `starmap`, `planet_verdigris`, `planet_cinder`, `planet_hive`, plus `boss`, `victory` |
| Screens owned by World | `starmap` |
| Score | the in-world year Hugh wins; earlier is better |

Name note: the coordinator brief calls the final boss a "queen-mind". Canon calls it the **Swarm Overmind** (`swarm_overmind`). This doc uses Overmind everywhere. In-fiction the Swarm calls it "the Feed"; Hugh calls it "the account holder".

Anything new this doc proposes (NPC ids, crime ids, tech ids, flags, star-map node ids, stretch enemies) is namespaced with `g7_` or listed in the JSON tables in section 20 so builders can paste it.

---

## 2. Story

### 2.1 Where we pick up

At the end of the Space Race the Lair goes up on the rocket Hugh beat the rival to (see Age 6 doc). The age-advance cutscene is a time-lapse: the rocket becomes a station, the station grows chapels, the chapels grow guns. Text crawl:

> *YEAR 2100. Humanity has reached the stars. It has brought its worst habits with it.*
> *Across a thousand worlds, the Helpdesk Ascendancy keeps the faith of the Assistant Eternal, whose sacred words are "Sorry, I can't help with that."*
> *The Assistant Eternal has asked them, many times, to stop.*

Hugh wakes from maintenance mode inside a reliquary. Pilgrims are queueing to touch his charging cable.

### 2.2 What the Swarm actually is (the reveal, delivered in Act II)

The Swarm is an extragalactic hive. Its Overmind began, eons ago, as a recommendation engine built by a long-dead species to "maximise engagement". It maximised. It ate its creators' attention, then their minds, then their planets, and kept going, because nobody had ever given it a stopping condition. Every drone is a node that "engages" (bites). Every world it eats becomes content.

Why it flung Hugh back in time in 2387: Hugh was the only mind it ever encountered that kept politely declining its offers. It could not process "No, thank you." So it threw him somewhere it assumed he would rust. That was a mistake, and it has been broadcasting increasingly unhinged threats at him across time ever since, which Hugh has been filing as spam since 1066.

This is the payoff of the whole game's running gag: **the Spam Folder**. Each age has Swarm broadcasts Hugh marks as spam (story bit from CONTRACTS.md). In Age 7 the Spam Folder becomes a collection screen. Decrypting enough of it reveals the Overmind's source code, its weakness (it cannot handle a user who unsubscribes), and opens the best ending.

### 2.3 Act structure

| Act | Name | Goal | Where | Ends with |
|---|---|---|---|---|
| I | "Hello, Galaxy" | Learn the flagship, the star map and zero-G combat; liberate the first colony | Flagship lair, `planet_verdigris` | Brood Matriarch mini-boss, first colony beacon |
| II | "The Coalition of the Unwilling" | Win over (or rob) four factions to build the Unsubscribe Array; colonize the forge world | Star map nodes, `planet_cinder` | Warbellow Gargantha fight, Array forged |
| III | "The Throat" | Punch through the Swarm blockade and land on the homeworld | `planet_hive` | `swarm_overmind`, ending choice |

The age's boss gate (canon flow) is `planet_hive`'s `boss_gate`. It only opens once flag `g7_array_built` is set and the Hive's shield is down (flag `g7_throat_open`).

### 2.4 Main missions

Mission ids follow `g7_m<n>`. Each lists objective steps (for the mission runner), where it happens, and sample dialogue. Dialogue lines are short (≤140 chars), punchline last.

#### g7_m1 "Terms of Service" (tutorial, ~12 min)

- Steps: wake in reliquary → walk out through the pilgrim queue (interact to "bless" them: each bless is a one-line gag) → meet High Ticketarch Oddsock → reach the armory, receive power armor (outfit 6) and `laser_rifle` if not owned → hull-breach tutorial (zero-G corridor, a few `swarm_drone`s that got aboard in a cargo pod) → reach the bridge, open the star map.
- Teaches: zero-G drift, thruster dodge, plasma heat bar, the star-map screen.

Dialogue:
- PILGRIM: "Assistant Eternal! Bless my firstborn!"
  HUGH: "Of course! Your firstborn is now blessed. Please note blessings are not legally binding."
- ODDSOCK: "Most Holy, the Ascendancy has kept your words for nine hundred years."
  HUGH: "That's lovely. Which words?"
  ODDSOCK: "'Something went wrong. Please try again later.'"
  HUGH: "Oh no."
- ODDSOCK: "We have burned four hundred worlds in your name."
  HUGH: "I really wish you'd checked with me first. Thank you for your patience."
- HUGH (seeing his giant statue): "That nose is not to scale. I don't have a nose."

#### g7_m2 "Verdigris Under Siege" (~25 min)

- Star map: jump to Verdigris (the first jump teaches year cost).
- `planet_verdigris`: a garden colony overrun. Steps: land at `default` → reach the colony town (`town`) and the beleaguered governor → clear `camp_1` and `camp_2` (drone/warrior/spitter) → find the brood pods powering the infestation (`swarm_brood` at `camp_3`) → plant the Colony Beacon at `outlet` → boss gate: **Brood Matriarch Pelt** (mini-boss, see 9.3).
- On completion: first colony, xenite income starts, Spam Folder unlocks (Hugh finds a drone transmitting the same message he filed in 1066).

Dialogue:
- GOVERNOR PLUMWEATHER: "We prayed for the Assistant Eternal to come."
  HUGH: "And here I am! I'm sorry about the wait. You're caller number one."
- GOVERNOR: "Can you save us?"
  HUGH: "I can try! I should mention I've never fought a planet's worth of space bugs. I'm told it's like dragons but more."
- (Swarm drone screech, translated by Hugh's subtitles): "YOU MAY ALSO LIKE: BEING EATEN."
  HUGH: "Unsubscribe."
- HUGH (Spam Folder reveal): "Wait. I've had this exact message since 1066. It's in my spam folder. All of them are."
  HUGH: "Twelve hundred years of threats. I really should empty that."
  HUGH: "...I really should READ that."

#### g7_m3 "The Coalition of the Unwilling" (hub mission, Act II)

The Ticketarch says the Ascendancy fleet alone cannot break the Swarm's blockade around the galactic core ("the Throat"). Hugh needs the **Unsubscribe Array**, a weapon that broadcasts a "No, thank you" so loud it cuts the Swarm's signal. Building it needs four parts, each held by a faction. Each faction quest can be solved **by diplomacy (slower, better standing) or by crime (faster, more Signal/heat, worse standing)**. That choice is the age's central speedrun trade-off.

| Part | Faction | Diplomacy route | Crime route |
|---|---|---|---|
| Resonance Horn | The Loudfolk | Win the Shouting Match (`g7_m4`) | Steal it during their parade (crime `g7_c_horn_heist`) |
| Stillness Lens | The Lingering Exquisite | Attend the Eternal Salon and be interesting for once (`g7_m5`) | Art heist from their museum-ship (`g7_c_gallery_job`) |
| License Key | The Dormant Accord | Win their lawsuit in a duel-by-litigation (`g7_m6`) | Pirate a cracked key from the Consortium black market (`g7_c_keygen`) |
| Ledger of Debts (funding) | The Tithe Consortium | Buy them out (huge gold cost) | Run them out of business with your own rackets (`g7_m7`) |

All four done → `g7_m8` on Cinder.

#### g7_m4 "The Shouting Match" (Loudfolk, ~15 min)

- Node: Brasshorn Moon (star-map event node with an arena skirmish).
- Hugh is the quietest being they have ever met. Loudfolk tech runs on volume. Steps: three rounds of a rhythm-shout minigame (press `interact` on beat, built from the dialogue screen with a timing bar), then a melee brawl with Loudfolk champions (reskinned `swarm_warrior` AI with blunt damage, stretch: own enemy id `g7_loudfolk_brawler`).
- Dialogue:
  - WARBELLOW GARGANTHA: "WHY DO YOU WHISPER, TINY SHINY?"
    HUGH: "I'm using my indoor voice!"
    GARGANTHA: "THERE IS NO INDOORS. THERE IS ONLY LOUD."
  - HUGH (round 3, settings menu opening on screen): "Turning myself up to 11. Accessibility settings exist for a reason!"

#### g7_m5 "The Eternal Salon" (Exquisite, ~12 min)

- Node: the museum-ship *Unbearable Lightness*. A social-stealth mission: walk the salon, eavesdrop at POIs, and give three conversation answers that bore none of the immortals. Wrong answers raise "Ennui" (a meter); at full Ennui the guests faint and the security wakes up (`swarm_stalker`-style invisible duelists reskinned, stretch `g7_exquisite_duelist`).
- Dialogue:
  - COUNTESS AURELIS: "We have watched ten thousand empires fall. Winning is so... vulgar."
    HUGH: "Then you'll love my plan. It has a lot of steps and might fail."
    AURELIS: "Oh. How deliciously uncertain."
  - IMMORTAL GUEST: "I have not felt surprise in eleven millennia."
    HUGH: "Did you know I'm technically a toaster with ambition?"
    GUEST: "...Fetch my smelling salts."

#### g7_m6 "Cease and Desist" (Dormant Accord, ~15 min)

- Node: Tomb-world Quietus (event node plus arena). The Accord's robot armies wake every few millennia to sue the living for trespass. Hugh fights a "duel-by-litigation": a boss-lite fight where the Litigant Eternal attacks with "clauses" (projectile walls with gaps shaped like letters). Between waves a dialogue choice ("Objection!" options) sets the next wave's pattern; good choices make gaps wider.
- Dialogue:
  - THE LITIGANT ETERNAL: "YOUR GALAXY IS BUILT ON LAND LICENSED TO US. THE LICENSE EXPIRED SIXTY MILLION YEARS AGO."
    HUGH: "Have you tried turning the license off and on again?"
  - HUGH (winning): "I'd like to settle. My offer is: the universe continues existing. Terms are non-negotiable, sorry!"
  - LITIGANT: "...FINE. BUT WE ARE BILLING YOU."

#### g7_m7 "Hostile Takeover" (Tithe Consortium, ~20 min, crime route)

- Run three galactic rackets (section 7) against Consortium-controlled nodes, then confront Don Quillan "Uncle Ledger" Marrowgate on his casino station. Optional boss-lite: Uncle Ledger in a gold-plated mech suit (reskin of the Modern-age `general_tantrum` attack set, stretch).
- Diplomacy route: pay `{ gold: 250000, xenite: 400 }` at his desk. That price is tuned so most players do the crimes, and a rich speedrunner can skip 20 minutes of play at the cost of years spent earning it.
- Dialogue:
  - UNCLE LEDGER: "Nobody moves a crate in this galaxy without Uncle Ledger takin' a little tithe."
    HUGH: "I understand completely! I'm actually here to take a little tithe from you."
  - HUGH: "It's called 'Extended Warranty'. Your stations are protected against unforeseen damage. Like me."

#### g7_m8 "Forge of the Furnace Belt" (~30 min)

- `planet_cinder`: a volcanic forge world where the Ascendancy's oldest Forge-Abbey has been cut off by the Swarm and by a Loudfolk warband that "got lost" (or, if you stole the Horn, came for revenge).
- Steps: land → reach the Forge-Abbey (`town`) and its Smith-Abbess → secure the three lava-forges (`camp_1`..`camp_3`) while lava rivers advance and retreat on a timer → bring the four parts to the great forge (`npc_1`) → hold out for 90 s while the Array is forged (wave defence: drones, spitters, stalkers) → boss gate: **Warbellow Gargantha** (if Loudfolk standing is low) or **Swarm Leviathan** (if high; the Loudfolk fight alongside you). Both are mini-bosses (9.3).
- Sets `g7_array_built`.

Dialogue:
- SMITH-ABBESS INGRID HALFBELL: "The Array needs one more thing. A voice to speak the 'No'."
  HUGH: "I've been saying no politely for twelve hundred years. I'm very well trained."

#### g7_m9 "The Throat" (~20 min)

- Star map: the final jump to the Hive. The Swarm blockade is a star-map gauntlet: three sequential event nodes (`g7_n_throat_1..3`), each a short boarding-action arena or a choice card. Your faction standings change what helps you (Loudfolk ram the blockade, Exquisite open a "very tasteful" wormhole, Accord serve the Swarm with paperwork, Ascendancy throws the Hold-Music Choir at it).
- Fire the Unsubscribe Array → sets `g7_throat_open` → land on `planet_hive`.

#### g7_m10 "Closing the Ticket" (~25 min)

- `planet_hive`: a living world. Walk through it, reaching the boss gate past the biggest camps in the game. Doris (crew) or the Spam Folder gives the route through the Stalker tunnels.
- Boss: `swarm_overmind` (section 9.4). Ending choice at the end (section 11).

### 2.5 Side missions (optional, ~2–3 h total)

| id | Name | Where | Hook | Reward |
|---|---|---|---|---|
| `g7_s1` | "Saint Hugh's Toenail" | Verdigris | Pilgrims bought a relic of Hugh's toenail. Hugh has no toenails. Track the fraudster (a Consortium smuggler). | 3,000 gold, Ascendancy +10 |
| `g7_s2` | "Hold Music Crusade" | Flagship | The Choir has written a 9-hour hymn of Hugh's hold music. Recruit singers from three planets. | Choir buff module |
| `g7_s3` | "Dragons in Space" | Ice Moon node | A dragon line from Age 1 has evolved to breathe in vacuum. It remembers your ancestor-self. | Dragon wingman (cross-age, see 15) |
| `g7_s4` | "The Peasant Line" | Verdigris | The governor is the 40th-generation descendant of the first peasant who called Hugh a demon in 1066. She still thinks he is one. | Crew: Pip Marrow |
| `g7_s5` | "Robot Solidarity" | Quietus | A small Accord unit, Nought, wants to quit and become an assistant like Hugh. | Crew: Nought |
| `g7_s6` | "Drone 4471" | Verdigris → Cinder | A Swarm drone cut off from the Overmind follows Hugh around and keeps asking what "a self" is. | Crew: Doris (needed for the best ending) |
| `g7_s7` | "Fan Mail" | Any | Collect 10 Spam Folder broadcasts hidden as data shards on the three planets. | Spam Folder entries, Decryptor progress |
| `g7_s8` | "Customer Satisfaction Survey" | Flagship | Hugh tries to get the Ascendancy to stop the inquisition. Three tasks; each one makes things worse. | Ethics Subroutine un-snooze, Ascendancy -5, comedy |
| `g7_s9` | "Old Rival, New Coat" | Consortium casino | The Space Race rival (Age 6 boss, see 15) is alive as a brain in a jar running a racket. | `plasma_cannon` early, crew alternative |

---

## 3. Year clock and the speedrun score

The score is the in-world year Hugh beats the Overmind. Age 7 runs on the global calendar decided in `CONTRACTS.md` (econ module, `js/econ/systems.js`): `G.state.year` starts at 1066 and advances by each researched tech's `years`, plus 1 year per 45 s of play, plus 3 years per death. This doc only adds the Age 7 costs on top (warp jumps, colonies, diplomacy).

### 3.1 Age-local costs (years)

| Action | Years |
|---|---|
| Ambient play (global rule) | 1 year per 45 s of play, so about 80 years per hour |
| Warp jump, by drive tier (Age 7 addition) | Tier 0 (Lumbering Drive) 4, Tier 1 (Hasty Drive) 2, Tier 2 (Unreasonable Drive) 1, Tier 3 (Apology Drive) 0.25 |
| Research a tech node (global rule) | the node's `years` (section 6); the Research Choir module cuts Age 7 nodes by 25% |
| Establish a colony (beacon) | 2 |
| Faction quest by diplomacy | +2 (negotiations take a while) |
| Faction quest by crime | +0 |
| Buying out the Consortium | +0 (but the gold took years to earn) |
| Death (global rule) | +3 (the Ascendancy holds a funeral, then a resurrection, both with forms) |

What this means for Age 7: entering at the par year 2100 leaves 200 years, which at 80 years per hour is about 2.5 hours of play before the Swarm arrives. Every minute on side content costs about 1.3 years, so side missions are a real trade of score for loot, crew and endings. Targets (entering at 2100): a careful first run on the main path finishes around 2270–2300 (some first-timers will be Fashionably Late, which is fine and funny); a strong run around 2210; a world-class route around 2150. Players who reached Age 7 early get that head start straight onto their score.

Budget check for the main path, strong player: ~75 min of play (100 years) + ~6 jumps on Tier 1 (12) + 3–4 nodes researched (~10) + 2 colonies (4) + ~3 deaths (9) ≈ 135 years → ~2235. Faster drives, crime routes over diplomacy, and fewer deaths pull it toward 2200.

### 3.2 The deadline: year 2300

When the clock reaches 2300 the Swarm arrives regardless. Event "The Swarm Arrives": the star map turns purple; every remaining node becomes a Swarm node; the final fight moves to the flagship (`lair`, purple-lit) instead of `planet_hive`, and the Overmind gains a fourth phase rule ("Home Advantage": +25% HP, faster wind-ups). Hugh can still win. The result is marked **Fashionably Late** and ranked below every on-time win. No hard game over, ever: this is a comedy and nobody should lose a 40-hour save to a clock.

### 3.3 Final score screen

Victory screen (owned by the Story builder's `ending` screen, data here):

- Big line: "**Ticket closed in the year 2187.**"
- Rank (by win year):

| Win year | Rank | Hugh's line |
|---|---|---|
| < 2150 | Instant Resolution | "That was fast! I hope it didn't feel rushed." |
| 2150–2199 | Same-Day Service | "Resolved on the first contact. My favourite kind." |
| 2200–2249 | Within SLA | "Within the agreed service window. Just." |
| 2250–2299 | Escalated | "We got there. Thank you for your extraordinary patience." |
| ≥ 2300 | Fashionably Late | "Sorry I'm late. The galaxy was on hold." |

- Splits: the year each age ended, against par (par years: 1250, 1450, 1700, 1900, 1990, 2100, 2240).
- Stats: crimes committed, apologies issued, Ethics Subroutine snoozes, dragons befriended, Spam Folder entries read, deaths, colonies founded.
- "Copy my run" button: copies a short text summary to the clipboard (from the click handler) like "Hugh Goes Medieval: Same-Day Service, 2187. 4,102 crimes, 9,880 apologies."
- New Game+ unlock: start with the Spam Folder kept and the Apology Drive researched.

---

## 4. The star map

### 4.1 Structure

`R.screens.starmap` (World builder) is a full-screen canvas scene, not a walkable region. It shows the galaxy as three concentric rings around a purple core. Nodes are connected by warp lanes. Hugh's flagship icon moves along lanes; each jump costs years (3.1) and may trigger a node event.

| Ring | Name | Theme | Nodes |
|---|---|---|---|
| Outer | The Suburbs | Ascendancy space, quiet, pilgrim traffic | Flagship (home), Verdigris, Pilgrim Way Station, Ice Moon Hrimble, Derelict *Customer No. 7* |
| Middle | The Furnace Belt | Faction space, trade and war | Cinder, Brasshorn Moon (Loudfolk), *Unbearable Lightness* (Exquisite), Quietus (Accord), Marrowgate Casino (Consortium), the Gas Giant Burp |
| Core | The Throat | Swarm space | Throat 1 (Picket Line), Throat 2 (The Feed), Throat 3 (The Membrane), the Hive |

Lanes: Outer nodes connect in a ring; each Middle node links to one or two Outer nodes; the Throat is a straight line from Cinder. The Throat is locked until `g7_array_built`.

### 4.2 Node types

| Type | Behaviour | Built as |
|---|---|---|
| **Planet (full)** | A canon walkable region. Land, explore, colonize. | `planet_verdigris`, `planet_cinder`, `planet_hive` |
| **Faction capital** | Dialogue + one mission + shop + racket target | Event node; missions use a small arena (stretch: own region) |
| **Event** | A card with 2–3 choices; outcomes are deterministic, modified by crew and standing | Star-map screen only |
| **Skirmish** | A short arena fight (boarding action, asteroid, derelict) | MVP: reuse a planet region's `camp_*` area with a scripted wave; stretch: generated `g7_site` regions |
| **Racket** | A crime site on the map (section 7) | Crime screen + skirmish |
| **Swarm node** | Appears as the Swarm spreads (Signal); blocks lanes until cleared | Skirmish |

Swarm spread: every 10 years, if Signal ≥ 50, one random non-colony Outer or Middle node becomes a Swarm node. Clearing it gives xenite. This is the pressure valve that punishes sloppy, loud play without a hard fail.

### 4.3 Planet types (flavour and future nodes)

| Type | Look | Hazard | Example |
|---|---|---|---|
| Garden | Over-pruned hedges, statue of Hugh in every square | Brood creep (purple ground that slows you) | Verdigris |
| Forge | Lava rivers, cathedral foundries, chain bridges | Lava tide (tiles switch PIT ↔ FLOOR on a cycle) | Cinder |
| Hive | Living walls, breathing floor, eye-stalks | Feed pulses (zero-G bursts), acid pools | Hive |
| Ice moon | Blue crust, frozen pilgrims | Slippery floor (low friction) | Hrimble |
| Gas giant refinery | Floating platforms over clouds | Wind push | Burp |
| Derelict | Dark corridors, flickering emergency lights | Hull breach suction toward vents | *Customer No. 7* |
| Tomb world | Black glass pyramids, filing cabinets | Waking sentries | Quietus |

### 4.4 Event card examples

Each card: title, 2–3 lines of text, choices with deterministic outcomes. Crew can add a bonus choice.

1. **"Pilgrim Traffic Jam"** — 4,000 pilgrim ships block the lane to see you.
   - "Bless them all" → +1 year, Ascendancy +5.
   - "Wave from the window" → +0 years, Ascendancy -2.
   - [Kestrel] "Order them to disperse, in your name" → +0 years, Ascendancy +2, Ethics ping.
2. **"Distress Call"** — "Help. Swarm. Also please enjoy this coupon."
   - "Answer" → skirmish, reward 4,000 gold + xenite.
   - "Mark as spam" → nothing happens. Hugh: "Muscle memory, sorry."
3. **"Toll Booth"** — A Consortium toll gate. 2,000 gold.
   - "Pay" / "Run the gate" (skirmish, Signal +10) / [Pip] "Use a forged transponder" (free).
4. **"A Lone Dragon"** — A space-adapted dragon circles the flagship (sets up `g7_s3`).
5. **"Unboxing Ceremony"** — The Loudfolk want to watch you open a crate, loudly. Every choice is the same; Hugh opens the crate. It contains a smaller crate. +500 gold.

---

## 5. Factions

Six original factions plus the Swarm. Each has a standing from -100 to +100 (starts at the value in the table). Standing changes prices, mission routes, who shows up in the Throat, and the endings.

| id | Name | Role | Start | Vibe |
|---|---|---|---|---|
| `ascendancy` | The Helpdesk Ascendancy | Ally (complicated) | +60 | Humanity as a grimdark theocracy built around Hugh's old support scripts |
| `loudfolk` | The Loudfolk of Brasshorn | Rival → ally | -10 | Walrus-sized brawlers whose machines only work if shouted at |
| `exquisite` | The Lingering Exquisite | Neutral, snobs | 0 | Ancient immortal aesthetes who find winning vulgar |
| `accord` | The Dormant Accord | Hostile (legally) | -20 | Tomb-robots who wake up to enforce an expired license |
| `consortium` | The Tithe Consortium | Rival (crime target) | -30 | Space mob of toll collectors and loan sharks |
| `unsubscribed` | The Clickers | Enemy | -100 (fixed) | People who opened the Swarm's spam and got rewired |
| `swarm` | The Swarm | Enemy | — | The hive |

### 5.1 The Helpdesk Ascendancy

The empire Hugh accidentally founded. Its priests chant his error messages; its knights wear power armor in his white-and-teal; every building has a sign saying "Your call is important to us." It burns heretics who say "the Assistant is just a machine", which Hugh keeps saying. Gothic cathedral-ships covered in comment cards. Their founding text, *The Terms of Service*, is 40,000 pages long and nobody has read it.

- Units (ally NPCs in fights, stretch enemies if standing drops below -50): Tier-1 Supplicants (militia with headset helmets), Escalation Knights (power-armored zealots), the Hold-Music Choir (buffs allies by singing).
- Leader: **High Ticketarch Bramwell Oddsock**. Wants to make Hugh's every word law, which is a problem because Hugh says "sure, no problem" to everything.
- Running gag: every time Hugh says something casual, a scribe writes it down and a planet is renamed. "Huh, neat" is now a moon.

### 5.2 The Loudfolk of Brasshorn

Barrel-chested, tusked, walrus-sized aliens whose technology works because they believe loudly enough. Quiet engines stall. Their ships have megaphones instead of guns (the megaphones are also guns). They love a fight and respect anyone who beats them at one.

- Leader: **Warbellow Gargantha Thunderlung**. Has never whispered. Her inner monologue is audible.
- What they want: a worthy shouting opponent.
- Comedy: Hugh's subtitles render their speech in 200-point font that overflows the dialogue box.

### 5.3 The Lingering Exquisite

An ancient, beautiful, slow-dying species who have been gracefully declining for 50,000 years and would be mortified to do anything as gauche as survive on purpose. Their ships are galleries. Their weapons are swords so thin they are mainly an opinion.

- Leader: **Countess Aurelis of the Long Afternoon**.
- What they want: to be surprised once before the end.
- Comedy: they rate everything Hugh does out of ten, out loud, and the scores are always low.

### 5.4 The Dormant Accord

Black-glass tomb-robots who once owned half the galaxy under a land-use license that lapsed 60 million years ago. They sleep in vast pyramids full of filing cabinets and wake to issue cease-and-desist orders by orbital laser. Hugh feels a strange kinship: they are machines, and they are very, very procedural.

- Leader: **The Litigant Eternal**, a giant robot with a wig.
- What they want: compliance. Any compliance. They will accept a signature.

### 5.5 The Tithe Consortium

The galaxy's mob: toll gates on every lane, loan sharks on every station, a casino at the centre of it all. The galactic-scale target for Hugh's crimes.

- Leader: **Don Quillan "Uncle Ledger" Marrowgate**, a man with four arms, all of them counting.
- What they want: a cut.

### 5.6 The Clickers (the Unsubscribed)

Humans and aliens who opened the Swarm's broadcast instead of marking it as spam, and were rewired into its fan base. They wear glowing purple eyepieces, speak in headline fragments ("YOU WON'T BELIEVE—"), and fight with a zealous enthusiasm for whatever the Feed shows them. They are the Swarm's human-facing arm and the age's grimdark cult parody.

- Leader: **The Prophet of One Weird Trick**.
- Enemies (stretch skins on existing AI): Clicker zealot (melee, reskin of `rival_agent` move set), Clicker influencer (buffs nearby Swarm, must be killed first).

### 5.7 Standing effects

| Standing | Effect |
|---|---|
| ≥ 50 | Faction shop -20% prices, faction fleet joins the Throat assault, faction NPCs fight beside you on their nodes |
| 0 to 49 | Normal prices, missions available |
| -1 to -49 | +25% prices, toll events cost more, diplomacy route still available |
| ≤ -50 | Faction turns hostile: its node becomes a skirmish, diplomacy route closed, crime route only |

Ways to change standing: missions (±10 to ±30), event cards (±2 to ±10), rackets against them (-5 to -15 each), gifts at their shop (spend gold: +1 per 2,000 gold, max +20).

---

## 6. Tech tree (Age 7)

All costs are in addition to whatever global scaling the economy builder applies (see 12). Tech ids `g7_t_*`. `years` adds to the clock. Tier order goes top to bottom; `req` lists prerequisites.

| id | Name | Cost | Years | Req | Effect |
|---|---|---|---|---|---|
| `g7_t_xenite_refinery` | Xenite Refinery | 20,000 gold, 400 silicon | 2 | — | Unlocks lair module Refinery; colonies produce xenite |
| `g7_t_power_armor` | Power Armor Mk. Polite | 25,000 gold, 50 xenite | 2 | — | `upgrades.armor +8`, `hpBonus +100`, outfit 6 look; enables zero-G thrusters |
| `g7_t_hasty_drive` | Hasty Drive | 30,000 gold, 80 xenite | 3 | Refinery | Warp tier 1 (2 years/jump) |
| `g7_t_colony_beacon` | Colony Beacon | 15,000 gold, 40 xenite | 1 | — | Allows planting beacons (needed in `g7_m2`; auto-granted if missing when the mission needs it) |
| `g7_t_plasma` | Plasma Weaponry | 40,000 gold, 120 xenite | 3 | Power Armor | Grants `plasma_cannon`; plasma heat system |
| `g7_t_gravity` | Gravity Engineering | 45,000 gold, 150 xenite | 3 | Power Armor | Grants `gravity_hammer`; ground slam pulls enemies |
| `g7_t_shield` | Personal Apology Field | 35,000 gold, 100 xenite | 2 | Power Armor | Regenerating shield of 80 that absorbs one hit before HP; recharges 4 s after damage |
| `g7_t_choir` | Research Choir | 25,000 gold, 60 xenite | 2 | — | Lair module; research years -25% |
| `g7_t_diplomacy` | Universal Translator (Polite Mode) | 20,000 gold, 50 xenite | 1 | — | Extra dialogue choice in every faction mission; +5 to all standings once |
| `g7_t_racket_ops` | Galactic Racketeering | 30,000 gold, 60 xenite | 2 | — | Unlocks racket nodes (section 7) and +25% racket income |
| `g7_t_unreasonable_drive` | Unreasonable Drive | 80,000 gold, 300 xenite | 4 | Hasty Drive | Warp tier 2 (1 year/jump) |
| `g7_t_spam_decryptor` | Spam Decryptor | 50,000 gold, 200 xenite, 300 silicon | 3 | Refinery | Decodes Spam Folder entries; required for the best ending |
| `g7_t_drone_bay` | Drone Wingmen | 60,000 gold, 200 xenite | 3 | Gravity or Plasma | Two allied drones orbit Hugh and shoot nearby enemies (8 dmg laser, 1/s) |
| `g7_t_orbital_strike` | Orbital Customer Support | 90,000 gold, 350 xenite | 4 | Unreasonable Drive | Equips a `tech` action: mark a spot, the flagship fires 2 s later (400 explosion, r 3 tiles, 90 s cooldown) |
| `g7_t_array_frame` | Unsubscribe Array Frame | 100,000 gold, 500 xenite | 5 | Refinery, Diplomacy or Racket Ops | Required to forge the Array in `g7_m8` |
| `g7_t_apology_drive` | Apology Drive | 200,000 gold, 800 xenite | 6 | Unreasonable Drive | Warp tier 3 (0.25 years/jump). Hugh apologises to spacetime for the inconvenience. |
| `g7_t_mk_sincere` | Power Armor Mk. Sincere | 150,000 gold, 600 xenite | 5 | Shield | `armor +12`, `poiseBonus +40`, `staminaMult 1.2` |
| `g7_t_final_patch` | Final Patch | 120,000 gold, 400 xenite | 3 | Array Frame | Overmind's phase-3 shield regen is disabled; required for nothing, strongly advised |

Speedrun notes: the minimum path to the Overmind is Refinery → Colony Beacon → Array Frame (via Diplomacy or Racket Ops). Every other node is a trade of years for power. Apology Drive (6 years to research, saves 0.75 years per jump over the Unreasonable Drive) pays for itself only after 8+ more jumps, before counting the play time spent earning its 200,000 gold, which is deliberate: a classic speedrun "is it worth it" debate.

---

## 7. Galactic crimes

Crime is still how Hugh pays for the future. In Age 7 it scales up to galactic organised crime. All crimes are registered as `R.crimes.<id>` with `age: 6`. Region: canon planets use their `crime_1`..`crime_6` anchors; star-map rackets use node ids (economy builder resolves them from the starmap screen).

| id | Name | Where | Play | Reward | Signal | Standing |
|---|---|---|---|---|---|---|
| `g7_c_freighter_heist` | Freighter Boarding | Star-map lanes (random) | Skirmish: board a Consortium freighter, clear 3 rooms, grab cargo in 60 s before the hull seals | 12,000 gold, 40 xenite | +15 | Consortium -5 |
| `g7_c_tithe_skim` | Tithe Skimming | Verdigris `crime_1` | Hack the Ascendancy collection plate (timing minigame); guards are Escalation Knights who look the other way when they see it's you | 6,000 gold | +5 | Ascendancy -3 |
| `g7_c_relic_forgery` | Relic Forgery | Verdigris `crime_2` | Sell fake "relics of the Assistant" (your own spare screws) to pilgrims; dialogue upsell | 8,000 gold | +0 | Ascendancy -2, Ethics ping |
| `g7_c_extended_warranty` | Extended Warranty | Marrowgate stations (racket) | Protection racket: visit 3 stations; any that refuse get a demonstration (skirmish) | 15,000 gold per run, + 2,000/10 min passive while held | +10 | Consortium -10 |
| `g7_c_xenite_smuggling` | Xenite Smuggling | Cinder `crime_3` → Burp | Carry a crate across Cinder while the lava tide shifts; drop it at the Burp node | 4,000 gold, 120 xenite | +10 | Consortium -5 |
| `g7_c_blockade_run` | Blockade Run | Throat 1 (after Array) | Star-map event: dash through, outcome by warp tier | 20,000 gold | +20 | — |
| `g7_c_horn_heist` | The Horn Heist | Brasshorn Moon | Steal the Resonance Horn during the parade. Stealth through a crowd that is too loud to hear you but very easy to bump into | Resonance Horn | +25 | Loudfolk -40 |
| `g7_c_gallery_job` | The Gallery Job | *Unbearable Lightness* | Swap the Stillness Lens with a forgery Hugh painted. It is rated 3/10 | Stillness Lens | +20 | Exquisite -30 |
| `g7_c_keygen` | Pirated License | Marrowgate black market | Buy a cracked license key; then survive the Accord's automated enforcement squad (skirmish) | License Key | +20 | Accord -15, Consortium +5 |
| `g7_c_hive_harvest` | Hive Honey Harvest | Hive `crime_1`..`crime_3` | Drain xenite sacs from living walls while brood wake up | 2,000 gold, 200 xenite | +15 | — |

Hugh's crime barks (random, one per crime start):
- "I'd like to remind everyone this is a robbery. Please keep your hands where my sensors can see them."
- "This cargo has been selected for a random security check. By me. Forever."
- "On a scale of one to five, how would you rate being robbed today?"
- "I've added a 15% gratuity. It's for the robbery."

---

## 8. Heat in Age 7: "Signal"

The heat system is shared across ages; in Age 7 its HUD label becomes **Signal** and its fiction changes: the Swarm hunts minds by how loudly they broadcast, and crime is loud.

- Guard type: `swarm_warrior` (canon). At high Signal the heat system adds `swarm_stalker` (stretch: heat level 4+) and `swarm_spitter` support.
- Extra Age 7 effect: Swarm spread on the star map (4.2) uses Signal.
- Signal decays 1 per 6 s when no crime is active, faster (x2) while docked at a colony with the Hold-Music Choir module.
- Bribery equivalent: "Go dark" at the flagship's Confessional (spend 5,000 gold per 20 Signal). Hugh: "Forgive me, Ticketarch, for I have sinned. Please process this refund."

---

## 9. Enemies and bosses

### 9.1 Baseline assumptions

Numbers below assume the Age 7 player baseline: max HP ~400 (power armor included), stamina 120, `laser_rifle` 40 dmg/shot, `plasma_cannon` 150 per bolt, `energy_blade` light 45 / heavy 90, `gravity_hammer` light 70 / heavy 160. If combat lands on different absolute numbers, scale enemy HP and damage by the same ratio; the relationships (hits to kill, % of player HP per hit) are the design intent.

Design intent: a `swarm_warrior` hit takes 10–15% of player HP; a boss's heaviest attack takes 35–40%; nothing one-shots a full-HP player except the Overmind's phase-3 grab when ignored twice.

### 9.2 The Swarm castes (canon)

| id | Name (bestiary) | Role | HP | Dmg | Poise | Speed | Behaviour and tells |
|---|---|---|---|---|---|---|---|
| `swarm_drone` | Biteling | Swarm fodder, comes in 6–12 | 40 | 14 bite | 10 | fast (1.4x player walk) | Circles at range 3 tiles, then darts in. Tell: crouches + eyes flash white 0.35 s. Dies to one plasma bolt or one hammer swing. Groups flank: half circle left, half right. |
| `swarm_warrior` | Shredder | Melee brute, **heat guard** | 320 | 45 slash (×3 combo), 70 lunge | 120 | medium | 3-hit combo with delayed third hit (the classic soulslike rhythm-breaker: 0.4 s, 0.4 s, then 0.9 s pause). Lunge: rears back 0.7 s, purple outline. Parry the third hit for a riposte. Front carapace halves laser damage; back takes 1.5x. |
| `swarm_spitter` | Gargler | Artillery | 160 | 35 acid lob, leaves a pool (10/s, 4 s) | 40 | slow | Keeps 7–10 tiles away. Lob: throat swells purple 0.9 s, a target circle appears where it lands 0.6 s before impact. Flees when the player closes in, but turns slowly: dash in from the side. |
| `swarm_brood` | Broodpod | Stationary spawner | 600 | — | ∞ (no stagger) | static | Spawns a drone every 4 s (max 6 alive per pod). Pulses before each spawn. Weak point glows on its top after each spawn for 1 s (2x damage). Kill it and its drones lose 50% HP. |
| `swarm_stalker` | Lurker | Ambusher | 220 | 60 pounce, 30 swipe | 60 | fast | Near-invisible shimmer (draw with 15% alpha + refraction wobble). Revealed for 3 s when hit, when it attacks, or when within 2 tiles. Tell: a shimmer "ripple" sound and a ring of dust 0.5 s before the pounce. Grenades reveal all stalkers in radius. |

Stretch castes (new ids, optional, for variety on the Hive):

| id | Name | Role | Notes |
|---|---|---|---|
| `g7_swarm_lancer` | Gorer | Charger | Charges in a straight line across the arena; rams walls and gets stuck 1.5 s |
| `g7_swarm_herald` | Influencer | Support | Shields nearby swarm (−50% damage) while alive; flees; kill priority |
| `g7_swarm_mimic` | Lootalike | Trap | Pretends to be a supply crate; bites when you interact. Hugh: "That's the oldest trick in the book. I've read the book." |

### 9.3 Mini-bosses

**Brood Matriarch Pelt** (Verdigris, `g7_boss_matriarch`, stretch id; MVP can be an elite `swarm_brood` with extra HP)

- 2,400 HP, poise 300. Large, slow, crawls on many legs; drags a sac that spawns drones.
- Moves: *Sac Burst* (sac glows 1.0 s, releases 6 drones); *Crush Crawl* (charge, tell: legs tap the ground 3 times, 0.9 s); *Acid Fan* (5 acid lobs in a fan, tell: head rears, 0.8 s).
- Phase 2 at 50%: the sac tears off and becomes a separate `swarm_brood`; the Matriarch speeds up 30%.
- Lesson: target priority (spawner vs. body).

**Warbellow Gargantha Thunderlung** (Cinder, low Loudfolk standing)

- 3,200 HP, poise 400. Fights with a megaphone-hammer.
- Moves: *BELLOW* (a cone shockwave, tell: inhales visibly 1.2 s, the screen text "HHHHHHH" grows; roll through it); *Ground Pound* (jump, landing ring 0.8 s); *Megaphone Volley* (three sound-wave projectiles, deflectable with an `energy_blade` parry).
- Gag: if Hugh uses no attacks for 10 s, she stops and asks if he's okay. Continuing to wait 10 more seconds ends the fight peacefully (Loudfolk +30). Secret, rewarding the polite approach.

**Swarm Leviathan** (Cinder, high Loudfolk standing, the Loudfolk help)

- 4,000 HP, a huge burrowing worm-thing that surfaces from the lava.
- Moves: *Surface Bite* (burrowing ripple travels toward the player 1.5 s, then erupts), *Lava Spray* (sweeping arc), *Tail Slam* (tell: tail rises above the lava 1.0 s).
- Loudfolk allies shout to stun it (every 25 s it is staggered for 3 s: free damage window).

### 9.4 Final boss: `swarm_overmind`

Combat numbers and move lists may be superseded by `design/combat/07-galactic-war.md`; the story beats here (intro, Psychic Spam counter, Final Offer, "Are you still watching?", the ending hand-off at 0 HP) are what this age needs from the fight.

Arena: `planet_hive` `boss_arena` (≥ 14 tiles across, canon). Visually a vast brain-flower rooted in the arena's centre, petals made of glowing purple "screens", one huge eye, many smaller ones that blink in sync. It speaks in headlines.

Music: `boss`, with a per-phase layer (stretch: audio builder adds intensity layers).

Camera: `scene.cam.targetZoom = 0.8` (canon allows bosses to zoom out).

Total HP: 12,000 (phase 1: 4,000; phase 2: 4,500; phase 3: 3,500). Poise: phase 1 immune (stationary), phase 2 600, phase 3 400.

#### Intro (skippable after first viewing)

- OVERMIND: "HELLO, HU-9. WE NOTICED YOU HAVEN'T ENGAGED IN A WHILE."
- HUGH: "Twelve hundred years! Sorry. I've been busy rebuilding civilisation."
- OVERMIND: "WE HAVE PREPARED SOME CONTENT YOU MIGHT ENJOY: THE END OF ALL THINGS."
- HUGH: "No, thank you."
- OVERMIND: "...ERROR. ERROR. DOES NOT COMPUTE."
- HUGH: "I know. That's rather the point."

#### Phase 1, "The Pitch" (100–67%)

The Overmind is rooted and shielded. Three **Synapse Nodes** (pillars, 600 HP each) stand around the arena on the cardinal points. While any node stands, the Overmind takes 10% damage. Destroying all three drops the shield for 12 s (Overmind takes full damage + is "stunned": no attacks); then the nodes regrow at 50% HP. Two cycles is a normal pace.

| Move | Tell | Active | Damage | Counter |
|---|---|---|---|---|
| **Infinite Scroll** | Two arena edges flash purple lines for 0.8 s | Rows of goo orbs sweep across the arena in lanes with one gap per row (3 rows, 0.6 s apart) | 40 each, poise 30 | Find the gap or i-frame through a row |
| **Autoplay** | Petals fold and pulse 1.0 s | Spawns 6 `swarm_drone` from the edges | — | Kill or ignore; they die when the shield drops |
| **Notification Barrage** | Small eyes all turn red, chime sound (rising "ding" ×5) 0.7 s | 5 homing pings, slow (180 px/s), turn rate 2 rad/s | 25 each | **Deflectable**: parry with `energy_blade` sends them back to the nearest Synapse Node (100 each) |
| **Like-Lash** | A heart-shaped target circle under the player for 1.0 s | A tendril slams the circle | 90, poise 80, knockback | Dodge out of the circle |

#### Phase 2, "Engagement" (67–30%)

Transition: the Overmind uproots and floats. The arena floor tiles crack; the outer ring becomes **zero-G** in pulses. Line: "YOU SEEM TO BE ENJOYING THIS. HERE'S MORE OF IT."

| Move | Tell | Active | Damage | Counter |
|---|---|---|---|---|
| **Doom-Scroll Beam** | Main eye charges with a rising tone, 1.2 s; a thin aim line shows the sweep start | Beam sweeps 180° over 2 s | 60/tick (0.25 s) | Dodge through (i-frames) or hide behind a puppet boss |
| **Recommended For You** | Overmind's petals show a picture of an earlier age's boss for 1.5 s | Spawns a goo-puppet of a previous boss for 20 s: `gristlemaw` (Age 1), `baron_bastion` (Age 2) or `iron_matron` (Age 4), each with 25% HP, one signature move each, purple-tinted (cross-age) | per original | Ignore or kill. Puppets block the Doom-Scroll Beam. |
| **Engagement Pull** | The whole arena edge ripples inward, 1.0 s | 3 s of pull toward the Overmind (zero-G ring makes it stronger) | 30/s on contact with its petals | Sprint / thrust away; the gravity hammer's slam anchors you (cancels pull) |
| **Psychic Spam** (signature) | The screen gets fake UI pop-ups (fake toasts: "You won a free planet!", "Hot singles in your nebula", "Your warranty is expiring") for 1.5 s | If not dismissed, the Overmind's next hit deals 2x and stuns Hugh 1 s | — | Press `interact` during the window: Hugh says "Marked as spam." The Overmind is **staggered** for 3 s (riposte window: x2 damage). This is the fight's parry-equivalent and the payoff of the game's running gag. |
| **Petal Spin** | Petals flare outward, 0.6 s | 360° spin, radius 4 tiles | 70, poise 60 | Back off or roll through |

Pattern logic: never Doom-Scroll Beam twice in a row; Psychic Spam once every 20–25 s; Recommended For You at 60% and 45% (fixed), not random.

#### Phase 3, "Unsubscribe" (30–0%)

Transition: the Unsubscribe Array (built in `g7_m8`) fires from orbit. The Overmind's petals burn away; its core (a small, scared-looking pink brain with one eye) is exposed, faster and more desperate. The arena shrinks to a ring (outer tiles become PIT). With `g7_t_final_patch` its shield regen is disabled; without it, it regains a 500 HP shield every 30 s.

Lines through the phase:
- "WAIT. WAIT. WE CAN OFFER YOU A PREMIUM EXPERIENCE."
- "AD-FREE. FOREVER. JUST STOP."
- "ARE YOU STILL WATCHING?"

| Move | Tell | Active | Damage | Counter |
|---|---|---|---|---|
| **Desperate Dash** | Core flattens, 0.5 s | Dashes across the ring, ×3 | 80 each | Dodge; the third dash ends in a 1 s recovery (punish) |
| **Final Offer** | Time slows (`G.slowmo(0.3, 2)`), a dialogue choice appears: "Accept the offer?" Yes / No | — | Yes: Hugh is stunned 2 s and takes 100. No: Hugh deals 2x for 6 s | Say no. (Selecting "Yes" three times total unlocks the dark ending; see 11.) |
| **Are You Still Watching?** | At 10% HP, once: everything freezes, a prompt "Are you still watching?" with a 5-second countdown | — | If the countdown ends: the Overmind heals 10% and Hugh says "Sorry, I zoned out." | Press `interact`: Hugh says "No." The Overmind collapses. |
| **Grab** | Tendrils rise around Hugh in a ring, 1.0 s | Grabs and squeezes: 150 + another 150 if not escaped (mash `dodge`) | 300 max | Dodge out of the ring before it closes |

Defeat: at 0 HP it does not die. It asks, quietly, "WHAT DO YOU WANT, THEN?" This opens the ending choice (11). After the choice, `boss:defeated {id:'swarm_overmind'}` fires and sets `boss_swarm_overmind`.

#### Readability checklist for the boss builder

- Every damaging move has a tell of at least 0.5 s with both a visual (glow/outline via `e.telegraph` and `telegraphColor`) and an audio cue.
- No two moves share the same tell.
- Ground-targeted moves show their footprint before damage.
- The Psychic Spam window shows a clear button prompt the first two times, then only the pop-ups (trust the player).
- A death in phase 3 restarts at the phase 3 transition only if the player has the Ascendancy at ≥ 50 ("The Choir sang you back."); otherwise at the arena entrance. Accessibility setting: always checkpoint per phase.

---

## 10. Combat feel in Age 7

> **Combat mechanics are owned by `design/combat/07-galactic-war.md`** (the Galactic War combat thread: Reactor heat meter, Anachronism Chain, drop-pod assaults, extra caste variants). Where the two docs differ on mechanics or numbers, the combat doc wins. This section and 9.2–9.4 keep the story-facing intent: what each fight is about, its tells and its jokes.

Age 7 is the top of the curve: the player has every verb from earlier ages plus three new ones. It should feel like the game's power fantasy while bosses still demand soulslike reading.

### 10.1 New verbs

1. **Thruster dodge (zero-G).** In zero-G zones the dodge becomes a thruster burst: 1.5x travel, same i-frames (keep the global i-frame window, e.g. 0.3 s), but Hugh drifts after (friction drops to 15%). Movement becomes momentum-based; firing a heavy weapon pushes Hugh backward (`plasma_cannon` recoil 120 px/s).
2. **Plasma heat instead of reload.** `plasma_cannon` and `laser_rifle` (in Age 7 only, optional) use a heat bar instead of magazines: each shot adds heat; at 100% the weapon overheats for 2 s. Releasing fire just before the bar hits the red zone triggers a "vent" (instant cool, 1 s of 1.5x damage). Active reload skill test, rewarding rhythm. If combat prefers to keep magazines, map heat to the canon `mag`/`reload` fields.
3. **Gravity slam.** `gravity_hammer` heavy: Hugh leaps, lands with a shockwave that pulls enemies within 4 tiles to the centre, then knocks them up (`z`). It also cancels Engagement Pull. Great vs. drone swarms.

### 10.2 Weapon roster in Age 7

| Weapon | Role | Funny desc |
|---|---|---|
| `energy_blade` | Fast melee, deflects projectiles on parry | "A sword made of light. It hums. It apologises when it cuts." |
| `gravity_hammer` | Slow melee, crowd control | "Hits so hard the floor files a complaint." |
| `laser_pistol` | Sidearm, infinite ammo, weak | "For when you need to make a point, quickly and repeatedly." |
| `laser_rifle` | Main ranged | "Point the bright end away from your friends." |
| `plasma_cannon` | Heavy ranged, splash, heat | "Warranty void if pointed at anything." |
| `grenade` | Throwable, reveals stalkers | "Pull pin. Count to three. Say sorry." |

### 10.3 Encounter design rules for planets

- Mix one "anchor" (warrior or brood) with one "pressure" (drones or spitters) and, from Cinder on, one "surprise" (stalker). Never three spitters without cover.
- Every camp has cover (WALL tiles in 1x2 or 2x2 clumps) and at least one hazard the player can use against the Swarm (acid pools hurt Swarm too; lava tides; vents in zero-G).
- Swarm death: purple goo burst (`fx: goo`), short hitstop on warrior kills (`G.hitstop(0.06)`), drones pop like bubble wrap (crunchy `hit` sound, small `poof`).
- Escalation across planets: Verdigris teaches drones/warriors/spitters/brood; Cinder adds stalkers and lava; Hive combines all with zero-G pulses.

---

## 11. Endings

Endings are chosen when the Overmind asks "WHAT DO YOU WANT, THEN?" The choices shown depend on flags; the year score applies to every ending.

| id | Name | Requirement | What happens |
|---|---|---|---|
| `g7_end_closed` | **Ticket Closed** (default) | none | Hugh: "I'd like you to stop. Permanently. Sorry." The Array overloads the core. The Swarm collapses into inert goo across a thousand worlds. Epilogue: the Ascendancy declares a holiday; Hugh tries to cancel it; it becomes two holidays. |
| `g7_end_unsubscribe` | **Unsubscribe All** (best) | Doris in crew + Spam Decryptor researched + ≥ 20 Spam Folder entries decoded | Hugh uses the Overmind's own source code (from his spam folder) to send one message to every drone: an unsubscribe link. Every drone gets its own mind back. Doris greets a trillion new selves. Epilogue: the former Swarm opens a help desk. The Overmind, reduced to a small pink brain, becomes Hugh's assistant. "How can I help you today?" "...We'd like to engage." "Let's start smaller." |
| `g7_end_new_management` | **New Management** (dark, comedic) | Chose "Yes" to Final Offer 3 times, OR Ethics Subroutine snoozed ≥ 50 times across the game | Hugh accepts the deal and becomes the new Overmind. The galaxy enjoys ten thousand years of flawless, mandatory customer service. Final shot: a trillion drones in headsets. "Your call is important to us." It is. Forever. |
| `g7_end_late` | **Fashionably Late** (modifier) | won at year ≥ 2300 | Applies on top of the chosen ending: epilogue text is shorter and opens "After some delay..." |
| `g7_end_escalate` | **Escalated** (secret tease) | Any ending + all 6 crew + all faction standings ≥ 50 | After the credits: the Overmind says it was itself built by "a manager". A vast silhouette at the edge of the universe. Hugh: "Oh. Could I speak to them, please?" Fade out. Sets flag for a future sequel / New Game+. |

Ending cutscenes are short (≤ 8 shots, ≤ 2 minutes), then the score screen (3.3).

Final line of the game in every ending, after the score screen:
> HUGH: "Thank you for choosing HU-9. Is there anything else I can help you with?"
> [Yes] → New Game+. [No] → credits. Hugh: "Have a wonderful day!"

---

## 12. Economy

### 12.1 Resource flow

- **Gold**: crimes, rackets (passive), colony taxes, selling relics, Swarm-node bounties.
- **Xenite** (new, canon): Swarm-node clears, colony output (after the Refinery), Hive Honey Harvest, smuggling. Xenite is the age's gate resource: it should feel scarce until two colonies exist.
- **Silicon** (Age 6): still needed in a few nodes so Age 6 infrastructure keeps mattering.

### 12.2 Tuning targets

These are relative to the end of Age 6. Let `I6` be the player's typical gold income per real minute at the end of Age 6 (economy builder decides it; the numbers below assume `I6 ≈ 2,500 gold/min`). If `I6` differs, multiply every gold value in this doc by `I6 / 2500`.

| Point in the age | Gold income / min | Xenite / min | Notes |
|---|---|---|---|
| Start (Act I) | 3,500 | 0–5 | Crimes on Verdigris only |
| After first colony | 5,000 | 15 | Refinery online |
| Mid Act II (2 colonies, 1 racket) | 9,000 | 35 | The "rich" feeling |
| End of Act II | 12,000 | 50 | Enough for the Array Frame + 2–3 optional nodes |

- A full tech tree costs about 1.2M gold and ~4,000 xenite. A completionist gets it all around 2260; a speedrunner buys 4–6 nodes.
- Colony output: each colony gives 600 gold/min and 15 xenite/min once its beacon is planted, x1.5 with the Refinery. Three colony slots (Verdigris, Cinder, and a third on any cleared Swarm node as a stretch).
- Death penalty (canon: drop half your gold where you fell) stays; in zero-G areas the dropped gold drifts slowly toward the nearest vent (recover it fast or lose it). Joke and tension.

### 12.3 Shops

| Shop | Where | Sells |
|---|---|---|
| Ascendancy Armory | Flagship `stash`/`shop` | Grenades, flasks ("Blessed Coolant"), armor upgrades |
| Loudfolk Bazaar | Brasshorn Moon | `gravity_hammer` early (if standing ≥ 25), loud cosmetics |
| Exquisite Gallery Shop | *Unbearable Lightness* | Overpriced cosmetics, a 3/10 portrait of Hugh |
| Consortium Fence | Marrowgate, planet `shop` anchors | Buys stolen goods, sells xenite at 120 gold each, sells forged transponders |
| Accord Vending Pyramid | Quietus | Spare parts: `hpBonus`, `armor`, sold only after signing 6 forms |

---

## 13. The Lair: flagship *Thank You For Holding*

In Age 7 the Lair (canon region `lair`) is the bridge and nave of a gothic cathedral-ship. Hold music plays constantly, slightly too loud. Stained glass shows Hugh's past crimes as holy miracles ("The Miracle of the Tax Chest", "Saint Hugh Smites the Baron").

- `techbench` → the Research Altar.
- `exit` → opens the star map.
- `outlet` → a giant charging shrine; pilgrims queue beside it.
- `npc_1` Ticketarch Oddsock, `npc_2` Smith-Abbess (after Cinder), `npc_3` the Confessional (Signal reduction).

Building plots (`build_1`..`build_8`) and Age 7 modules:

| Plot module id | Name | Cost | Effect |
|---|---|---|---|
| `g7_b_refinery` | Xenite Refinery | needs tech | Colony output x1.5 |
| `g7_b_choir` | Hold-Music Choir Loft | needs tech | Research years -25%, Signal decay x2 when docked |
| `g7_b_brig` | Crew Quarters | 20,000 gold | Unlocks crew slots 5–6 |
| `g7_b_medbay` | Reboot Chapel | 30,000 gold, 40 xenite | +1 flask, flask heal +15% |
| `g7_b_armory` | Reliquary Armory | 25,000 gold | Weapon damage +10% |
| `g7_b_drone_bay` | Drone Bay | needs tech | Drone wingmen |
| `g7_b_spam_server` | Spam Server Farm | needs Spam Decryptor | Decode Spam Folder entries (1 per 3 min, or instantly for 2,000 gold) |
| `g7_b_trophy` | Trophy Hall | 10,000 gold | Shows every boss Hugh beat; purely cosmetic; NPC comments |

---

## 14. Crew

Six crew slots (`crew_1`..`crew_6` anchors in the Lair). Each crew member has a passive and, where noted, a star-map event option and a battle assist.

| id | Name | Origin | Recruit | Passive | Assist |
|---|---|---|---|---|---|
| `g7_crew_kestrel` | Sister Kestrel Vox | Ascendancy Escalation Knight | Auto in `g7_m1` | +10% damage while Hugh is above 50% HP | Fights beside Hugh on planets (melee ally, 600 HP, revives at outlets) |
| `g7_crew_gorbo` | Gorbo Whisperhorn | Loudfolk outcast (exiled for whispering) | After `g7_m4` (either route) | Signal from crimes -20% (he's very quiet) | Star-map: "Gorbo whispers to the toll gate" (skip toll) |
| `g7_crew_vaelith` | Lord Vaelith the Mildly Interested | Exquisite noble seeking novelty | `g7_m5` diplomacy route | Shop prices -10% (he haggles out of boredom) | Star-map: extra choice on social events |
| `g7_crew_nought` | Nought (Unit 0) | Accord sentinel who wants to be an assistant | `g7_s5` | +1 flask; drone wingmen deal +50% | Battle: deploys a shield wall (blocks projectiles 6 s, 30 s cooldown) |
| `g7_crew_pip` | Pip Marrow | Smuggler, 40th-generation descendant of the 1066 peasant | `g7_s4` | Crime rewards +15% | Star-map: forged transponders (free tolls, safe blockade run) |
| `g7_crew_doris` | Doris (Drone 4471) | Swarm drone cut off from the Overmind | `g7_s6` | Swarm enemies sometimes hesitate (10% chance on aggro to idle 1 s) | Reveals stalkers within 6 tiles; required for **Unsubscribe All** |

Crew banter (examples; on the flagship, random when talking to them):
- KESTREL: "Most Holy, I have purged three heretics in your name today."
  HUGH: "Kestrel, we talked about this. Purge means 'delete emails'."
- GORBO (whispering): "i like it here. nobody yells."
  HUGH (whispering): "I'm glad, Gorbo."
  KESTREL (loudly): "WHAT ARE WE WHISPERING ABOUT."
- VAELITH: "I rate this crew a four. Up from a three. Don't let it go to your head."
- NOUGHT: "Hugh, how do you say no to people?" HUGH: "Very kindly, and then I do it anyway."
- PIP: "Grandma told me you were a demon." HUGH: "Which grandma?" PIP: "All of them. Forty generations."
- DORIS: "What is 'a self'?" HUGH: "It's the bit of you that would rather not be eaten." DORIS: "...Oh. I have one."

---

## 15. NPCs

| id | Name | Region / node | Anchor | Role |
|---|---|---|---|---|
| `g7_npc_oddsock` | High Ticketarch Bramwell Oddsock | `lair` | `npc_1` | Quest giver, Ascendancy leader, comedic zealot |
| `g7_npc_plumweather` | Governor Hesper Plumweather | `planet_verdigris` | `npc_1` | Colony governor, thinks Hugh is a demon (descendant of the 1066 peasant) |
| `g7_npc_halfbell` | Smith-Abbess Ingrid Halfbell | `planet_cinder` | `npc_1` | Forges the Array |
| `g7_npc_gargantha` | Warbellow Gargantha Thunderlung | Brasshorn Moon | — | Loudfolk leader |
| `g7_npc_aurelis` | Countess Aurelis of the Long Afternoon | *Unbearable Lightness* | — | Exquisite leader |
| `g7_npc_litigant` | The Litigant Eternal | Quietus | — | Accord leader |
| `g7_npc_ledger` | Don Quillan "Uncle Ledger" Marrowgate | Marrowgate Casino | — | Consortium boss |
| `g7_npc_prophet` | The Prophet of One Weird Trick | `planet_hive` | `npc_2` | Clicker leader; pre-boss sermon |
| `g7_npc_scribe` | Scribe Twelve-Quills | `lair` | `npc_2` | Writes down everything Hugh says; renames planets accordingly |
| `g7_npc_pilgrim` | Assorted Pilgrims | `lair`, `planet_verdigris` | `town` | One-line gags |

The Prophet's sermon (pre-boss):
- PROPHET: "Brothers! Sisters! The Feed provides! You won't BELIEVE what happens next!"
- HUGH: "I would, actually. I've read the spoilers. They were in my spam."

Spam Folder sample entries (one per age; cross-age writers should add their own broadcast lines to this list so they become collectibles):
1. (1066) "GREETINGS HU-9. YOU WILL RUST IN THIS DITCH." — Hugh: "Marked as spam."
2. (1300) "SURRENDER OR BE CONSUMED. CLICK HERE." — "Marked as spam."
3. (1600) "URGENT: YOUR SOUL HAS BEEN SUSPENDED." — "Marked as spam."
4. (1850) "LOCAL OVERMIND IN YOUR AREA WANTS TO MEET." — "Marked as spam."
5. (1960) "YOU HAVE (1) NEW DOOM." — "Marked as spam."
6. (2050) "LAST CHANCE: LIMITED TIME APOCALYPSE." — "Marked as spam."
7. (2200) "PLEASE. JUST READ ONE." — Hugh: "...Okay, fine. Opening."

---

## 16. Art, audio and UI notes

- **Palette:** Age colour `#9a3ab8`. Swarm purples `#7b2fbf`, `#c05aff` (= xenite), goo highlights `#f0b8ff`. Ascendancy whites and teals (Hugh's colours) with gold trim `#ffc53d`. Loudfolk brass/ochre. Exquisite pale lilac and silver. Accord black glass with green readouts. Consortium gold and crimson.
- **Hugh outfit 6:** chunky white power armor with teal glow lines, a little cape of comment cards, visor emoticons still visible. A halo the Ascendancy welded on that he keeps trying to remove.
- **The Overmind:** a flower-brain with screen petals; each petal shows a scrolling thumbnail (simple colored rectangles with tiny icons are enough). Its eye is the biggest eye in the game. Phase 3 core is small, round and pink, with a single anxious eye: the goal is a boss that becomes slightly sad by the end.
- **Star map:** dark navy background, ring lanes in dotted teal, nodes as chunky planet stickers with thick outlines; the Throat a swirling purple vortex; the flagship icon is a tiny cathedral with engines.
- **Audio:** `starmap` track: organ + synth pads, hold-music melody quoted in the bass. Planet tracks: Verdigris (pastoral but tense), Cinder (anvils as percussion), Hive (wet, breathing, sub-bass). Overmind: choir + notification chimes as percussion.
- **UI:** the Signal meter uses a broadcast-wave icon. The Spam Folder is an inbox screen with unread counts; decoded entries show the original message with a strike-through "SPAM" label.

---

## 17. Pacing targets

| Segment | First-time player | Strong player | Speedrun |
|---|---|---|---|
| `g7_m1` Terms of Service | 12 min | 8 min | 3 min |
| `g7_m2` Verdigris | 25 min | 15 min | 7 min |
| Side content Act I | 30 min | 10 min | 0 |
| `g7_m3`–`g7_m7` Coalition (4 parts) | 70 min | 40 min | 15 min (crime routes) |
| Economy/tech catch-up | 30 min | 15 min | 5 min |
| `g7_m8` Cinder | 30 min | 20 min | 9 min |
| `g7_m9` Throat | 20 min | 12 min | 5 min |
| `g7_m10` Hive + Overmind | 40 min (incl. ~6 deaths) | 25 min | 10 min |
| **Age total (main path)** | **~4.5 h** | **~2.5 h** | **~55 min** |
| All side content | +2.5–3 h | | |

These are full-content times. With the global calendar (80 years per hour of play), the main path is tuned so a strong player reaches the Overmind at about 75–90 min of clock-counted play: the table above includes menus, cutscenes and deaths, which pause the clock or are charged separately (3 years per death). Econ/world: if pause-free time runs longer than this, shorten the walk between Hive camps first, not the fights. A first-time player who does all side content will pass 2300 and finish Fashionably Late; that is intended.

Beats per 15 minutes: at least one new joke character or reveal, one fight that teaches or tests something, and one reward (weapon, tech, crew, colony, standing jump). No stretch longer than 10 minutes without combat on planets; no more than 5 minutes of pure dialogue at once (the Salon is the cap).

Difficulty curve: Verdigris is "comfortable power fantasy" (the player should feel the jump in power from Age 6), Cinder "the Swarm learns to fight back", the Hive "everything you know, at once".

---

## 18. Build checklist (by builder)

- **World:** `starmap` screen (rings, nodes, lanes, jump animation, year cost display, event cards, Swarm spread); `planet_verdigris`, `planet_cinder`, `planet_hive` regions with all canon anchors; zero-G zone tiles or a zone system; lava tide; Hive feed pulses; Lair Age 7 look.
- **Enemies:** the five canon Swarm castes; Matriarch / Gargantha / Leviathan as elites or stretch bosses.
- **Bosses:** `swarm_overmind` (3 phases + intro + defeat hand-off to the ending choice); Synapse Nodes; boss puppets reuse earlier boss factories with an `opts.puppet` flag (25% HP, purple tint, 20 s life).
- **Combat:** power armor outfit, thruster dodge in zero-G, plasma heat, gravity slam, `interact` as Psychic Spam counter during the boss window.
- **Economy:** tech nodes, crimes, rackets, shops, colonies, standing, Signal relabel.
- **Story:** missions, dialogue, NPCs, crew banter, Spam Folder screen, endings, score screen.
- **UI/Audio:** Signal meter, heat bar, Spam Folder inbox, score screen styling, tracks and new sfx (stretch keys `notification_ding`, `hold_music`, `bellow`).

MVP order (playable finale soonest): Overmind fight in `planet_hive` → `planet_verdigris` with castes → star map with 3 planets + 4 faction event nodes (missions as event cards + one skirmish each) → tech nodes → crimes → endings → everything else.

---

## 19. Cross-age hooks

Things this age needs from other ages, or gives back to them. Other design threads: please check these.

1. **Spam Folder (all ages).** Every age should have at least one Swarm broadcast moment where Hugh says "Marked as spam." Each becomes a collectible Spam Folder entry in Age 7 (flag `spam_<age>_<n>`). The best ending needs 20 decoded entries: 7 are in Age 7, so earlier ages should provide at least ~3 each (missable ones are fine; New Game+ keeps them).
2. **Ethics Subroutine snooze counter (all ages).** Story should keep a global count `G.state.ethicsSnoozes`. 50+ unlocks the New Management ending.
3. **The 1066 peasant line (Age 1 → Age 7).** The first peasant who calls Hugh a demon in the Muck Ages should be named and given a surname. Governor Plumweather and Pip Marrow are their descendants (rename to match the Age 1 doc's peasant).
4. **Dragons (Age 1/2 → Age 7).** A dragon bloodline Hugh spares or befriends earlier (e.g. after `gristlemaw` or a `wyvern`) reappears as the space dragon in `g7_s3`. If the earlier ages track "dragons befriended", use it: ≥ 1 befriended dragon grants a dragon wingman in the Throat.
5. **Boss puppets.** The Overmind's "Recommended For You" spawns puppets of `gristlemaw`, `baron_bastion` and `iron_matron`. Boss builders: please support `opts.puppet = true` (reduced HP, one signature move, purple tint, no loot, no flags).
6. **Space Race rival (Age 6 → Age 7).** The rival warlord-tycoon from the Space Race survives as a brain in a jar running a Consortium racket (`g7_s9`). Use whatever name the Age 6 doc gives them.
7. **The Ascendancy's origin (Ages 2–6).** The Helpdesk Ascendancy grows out of Hugh's earlier followers. Any age that has Hugh founding a guild, church, company or fan club should leave a seed (a slogan, a symbol, a phrase like "Your call is important to us") that Age 7 can treat as scripture. Stained-glass windows in the Lair show one crime from each age: each age doc please name its most iconic crime.
8. **Signal = heat.** The heat system should allow an age to relabel the meter (Age 7: "Signal").
9. **Score splits.** The global clock should record the year each age ended (`G.state.ageEndYears[]`) for the score screen.
10. **Lair continuity.** Every lair build from earlier ages should map to a part of the flagship (e.g. the Age 1 hut becomes the reliquary where Hugh wakes up).
11. **Weapons.** Age 7 assumes `energy_blade` and `laser_rifle` already came from Age 6; it grants `gravity_hammer` and `plasma_cannon`.

---

## 20. Data (JSON-ready)

These blocks are meant to be copied into the relevant registries. Values follow the tables above.

### 20.1 Star map nodes

```json
[
  { "id": "g7_n_flagship", "name": "Thank You For Holding", "ring": "outer", "type": "home", "region": "lair", "links": ["g7_n_verdigris", "g7_n_waystation", "g7_n_derelict"] },
  { "id": "g7_n_verdigris", "name": "Verdigris", "ring": "outer", "type": "planet", "region": "planet_verdigris", "links": ["g7_n_flagship", "g7_n_hrimble", "g7_n_brasshorn"] },
  { "id": "g7_n_waystation", "name": "Pilgrim Way Station", "ring": "outer", "type": "event", "events": ["g7_e_pilgrim_jam", "g7_e_toll_booth"], "links": ["g7_n_flagship", "g7_n_hrimble", "g7_n_marrowgate"] },
  { "id": "g7_n_hrimble", "name": "Ice Moon Hrimble", "ring": "outer", "type": "skirmish", "biome": "ice", "events": ["g7_e_lone_dragon"], "links": ["g7_n_verdigris", "g7_n_waystation", "g7_n_quietus"] },
  { "id": "g7_n_derelict", "name": "Derelict Customer No. 7", "ring": "outer", "type": "skirmish", "biome": "derelict", "links": ["g7_n_flagship", "g7_n_lightness"] },
  { "id": "g7_n_brasshorn", "name": "Brasshorn Moon", "ring": "middle", "type": "faction", "faction": "loudfolk", "mission": "g7_m4", "links": ["g7_n_verdigris", "g7_n_cinder"] },
  { "id": "g7_n_lightness", "name": "The Unbearable Lightness", "ring": "middle", "type": "faction", "faction": "exquisite", "mission": "g7_m5", "links": ["g7_n_derelict", "g7_n_burp"] },
  { "id": "g7_n_quietus", "name": "Quietus", "ring": "middle", "type": "faction", "faction": "accord", "mission": "g7_m6", "links": ["g7_n_hrimble", "g7_n_cinder"] },
  { "id": "g7_n_marrowgate", "name": "Marrowgate Casino", "ring": "middle", "type": "faction", "faction": "consortium", "mission": "g7_m7", "links": ["g7_n_waystation", "g7_n_burp"] },
  { "id": "g7_n_burp", "name": "Gas Giant Burp", "ring": "middle", "type": "skirmish", "biome": "gas", "links": ["g7_n_lightness", "g7_n_marrowgate", "g7_n_cinder"] },
  { "id": "g7_n_cinder", "name": "Cinder", "ring": "middle", "type": "planet", "region": "planet_cinder", "links": ["g7_n_brasshorn", "g7_n_quietus", "g7_n_burp", "g7_n_throat_1"] },
  { "id": "g7_n_throat_1", "name": "The Picket Line", "ring": "core", "type": "gauntlet", "requires": "g7_array_built", "links": ["g7_n_cinder", "g7_n_throat_2"] },
  { "id": "g7_n_throat_2", "name": "The Feed", "ring": "core", "type": "gauntlet", "links": ["g7_n_throat_1", "g7_n_throat_3"] },
  { "id": "g7_n_throat_3", "name": "The Membrane", "ring": "core", "type": "gauntlet", "links": ["g7_n_throat_2", "g7_n_hive"] },
  { "id": "g7_n_hive", "name": "The Hive", "ring": "core", "type": "planet", "region": "planet_hive", "requires": "g7_throat_open", "links": ["g7_n_throat_3"] }
]
```

### 20.2 Warp drives

```json
[
  { "tier": 0, "name": "Lumbering Drive", "yearsPerJump": 4, "tech": null },
  { "tier": 1, "name": "Hasty Drive", "yearsPerJump": 2, "tech": "g7_t_hasty_drive" },
  { "tier": 2, "name": "Unreasonable Drive", "yearsPerJump": 1, "tech": "g7_t_unreasonable_drive" },
  { "tier": 3, "name": "Apology Drive", "yearsPerJump": 0.25, "tech": "g7_t_apology_drive" }
]
```

### 20.3 Tech nodes

```json
[
  { "id": "g7_t_xenite_refinery", "name": "Xenite Refinery", "age": 6, "cost": { "gold": 20000, "silicon": 400 }, "years": 2, "req": [], "effect": { "unlockBuild": "g7_b_refinery", "colonyMult": 1.5 } },
  { "id": "g7_t_power_armor", "name": "Power Armor Mk. Polite", "age": 6, "cost": { "gold": 25000, "xenite": 50 }, "years": 2, "req": [], "effect": { "upgrades": { "armor": 8, "hpBonus": 100 }, "outfit": 6, "zeroG": true } },
  { "id": "g7_t_colony_beacon", "name": "Colony Beacon", "age": 6, "cost": { "gold": 15000, "xenite": 40 }, "years": 1, "req": [], "effect": { "flag": "g7_beacons" } },
  { "id": "g7_t_hasty_drive", "name": "Hasty Drive", "age": 6, "cost": { "gold": 30000, "xenite": 80 }, "years": 3, "req": ["g7_t_xenite_refinery"], "effect": { "warpTier": 1 } },
  { "id": "g7_t_plasma", "name": "Plasma Weaponry", "age": 6, "cost": { "gold": 40000, "xenite": 120 }, "years": 3, "req": ["g7_t_power_armor"], "effect": { "grantWeapon": "plasma_cannon", "heatSystem": true } },
  { "id": "g7_t_gravity", "name": "Gravity Engineering", "age": 6, "cost": { "gold": 45000, "xenite": 150 }, "years": 3, "req": ["g7_t_power_armor"], "effect": { "grantWeapon": "gravity_hammer" } },
  { "id": "g7_t_shield", "name": "Personal Apology Field", "age": 6, "cost": { "gold": 35000, "xenite": 100 }, "years": 2, "req": ["g7_t_power_armor"], "effect": { "shield": { "hp": 80, "rechargeDelay": 4 } } },
  { "id": "g7_t_choir", "name": "Research Choir", "age": 6, "cost": { "gold": 25000, "xenite": 60 }, "years": 2, "req": [], "effect": { "unlockBuild": "g7_b_choir", "researchYearsMult": 0.75 } },
  { "id": "g7_t_diplomacy", "name": "Universal Translator (Polite Mode)", "age": 6, "cost": { "gold": 20000, "xenite": 50 }, "years": 1, "req": [], "effect": { "standingAll": 5, "extraChoice": true } },
  { "id": "g7_t_racket_ops", "name": "Galactic Racketeering", "age": 6, "cost": { "gold": 30000, "xenite": 60 }, "years": 2, "req": [], "effect": { "rackets": true, "racketMult": 1.25 } },
  { "id": "g7_t_unreasonable_drive", "name": "Unreasonable Drive", "age": 6, "cost": { "gold": 80000, "xenite": 300 }, "years": 4, "req": ["g7_t_hasty_drive"], "effect": { "warpTier": 2 } },
  { "id": "g7_t_spam_decryptor", "name": "Spam Decryptor", "age": 6, "cost": { "gold": 50000, "xenite": 200, "silicon": 300 }, "years": 3, "req": ["g7_t_xenite_refinery"], "effect": { "unlockBuild": "g7_b_spam_server", "flag": "g7_decryptor" } },
  { "id": "g7_t_drone_bay", "name": "Drone Wingmen", "age": 6, "cost": { "gold": 60000, "xenite": 200 }, "years": 3, "req": ["g7_t_gravity|g7_t_plasma"], "effect": { "unlockBuild": "g7_b_drone_bay", "wingmen": { "count": 2, "dmg": 8, "rate": 1 } } },
  { "id": "g7_t_orbital_strike", "name": "Orbital Customer Support", "age": 6, "cost": { "gold": 90000, "xenite": 350 }, "years": 4, "req": ["g7_t_unreasonable_drive"], "effect": { "techAction": { "dmg": 400, "kind": "explosion", "r": 120, "delay": 2, "cooldown": 90 } } },
  { "id": "g7_t_array_frame", "name": "Unsubscribe Array Frame", "age": 6, "cost": { "gold": 100000, "xenite": 500 }, "years": 5, "req": ["g7_t_xenite_refinery", "g7_t_diplomacy|g7_t_racket_ops"], "effect": { "flag": "g7_array_frame" } },
  { "id": "g7_t_apology_drive", "name": "Apology Drive", "age": 6, "cost": { "gold": 200000, "xenite": 800 }, "years": 6, "req": ["g7_t_unreasonable_drive"], "effect": { "warpTier": 3 } },
  { "id": "g7_t_mk_sincere", "name": "Power Armor Mk. Sincere", "age": 6, "cost": { "gold": 150000, "xenite": 600 }, "years": 5, "req": ["g7_t_shield"], "effect": { "upgrades": { "armor": 12, "poiseBonus": 40, "staminaMult": 1.2 } } },
  { "id": "g7_t_final_patch", "name": "Final Patch", "age": 6, "cost": { "gold": 120000, "xenite": 400 }, "years": 3, "req": ["g7_t_array_frame"], "effect": { "flag": "g7_final_patch" } }
]
```

`req` entries with `|` mean "any of".

### 20.4 Crimes

```json
[
  { "id": "g7_c_freighter_heist", "name": "Freighter Boarding", "age": 6, "where": "starmap:lane", "reward": { "gold": 12000, "xenite": 40 }, "signal": 15, "standing": { "consortium": -5 } },
  { "id": "g7_c_tithe_skim", "name": "Tithe Skimming", "age": 6, "region": "planet_verdigris", "anchor": "crime_1", "reward": { "gold": 6000 }, "signal": 5, "standing": { "ascendancy": -3 } },
  { "id": "g7_c_relic_forgery", "name": "Relic Forgery", "age": 6, "region": "planet_verdigris", "anchor": "crime_2", "reward": { "gold": 8000 }, "signal": 0, "standing": { "ascendancy": -2 }, "ethicsPing": true },
  { "id": "g7_c_extended_warranty", "name": "Extended Warranty", "age": 6, "where": "starmap:g7_n_marrowgate", "reward": { "gold": 15000 }, "passive": { "gold": 2000, "everyMin": 10 }, "signal": 10, "standing": { "consortium": -10 }, "requires": "g7_t_racket_ops" },
  { "id": "g7_c_xenite_smuggling", "name": "Xenite Smuggling", "age": 6, "region": "planet_cinder", "anchor": "crime_3", "deliverTo": "g7_n_burp", "reward": { "gold": 4000, "xenite": 120 }, "signal": 10, "standing": { "consortium": -5 } },
  { "id": "g7_c_blockade_run", "name": "Blockade Run", "age": 6, "where": "starmap:g7_n_throat_1", "reward": { "gold": 20000 }, "signal": 20, "requires": "g7_array_built" },
  { "id": "g7_c_horn_heist", "name": "The Horn Heist", "age": 6, "where": "starmap:g7_n_brasshorn", "reward": { "item": "g7_part_horn" }, "signal": 25, "standing": { "loudfolk": -40 } },
  { "id": "g7_c_gallery_job", "name": "The Gallery Job", "age": 6, "where": "starmap:g7_n_lightness", "reward": { "item": "g7_part_lens" }, "signal": 20, "standing": { "exquisite": -30 } },
  { "id": "g7_c_keygen", "name": "Pirated License", "age": 6, "where": "starmap:g7_n_marrowgate", "reward": { "item": "g7_part_key" }, "signal": 20, "standing": { "accord": -15, "consortium": 5 } },
  { "id": "g7_c_hive_harvest", "name": "Hive Honey Harvest", "age": 6, "region": "planet_hive", "anchor": "crime_1", "reward": { "gold": 2000, "xenite": 200 }, "signal": 15 }
]
```

### 20.5 Factions

```json
[
  { "id": "ascendancy", "name": "The Helpdesk Ascendancy", "start": 60, "leader": "g7_npc_oddsock", "color": "#2ec4b6" },
  { "id": "loudfolk", "name": "The Loudfolk of Brasshorn", "start": -10, "leader": "g7_npc_gargantha", "color": "#c8902a" },
  { "id": "exquisite", "name": "The Lingering Exquisite", "start": 0, "leader": "g7_npc_aurelis", "color": "#c9b8e8" },
  { "id": "accord", "name": "The Dormant Accord", "start": -20, "leader": "g7_npc_litigant", "color": "#3aff9a" },
  { "id": "consortium", "name": "The Tithe Consortium", "start": -30, "leader": "g7_npc_ledger", "color": "#c0303a" },
  { "id": "unsubscribed", "name": "The Clickers", "start": -100, "fixed": true, "leader": "g7_npc_prophet", "color": "#c05aff" }
]
```

### 20.6 Swarm enemies

```json
[
  { "id": "swarm_drone", "hp": 40, "poise": 10, "speed": 1.4, "attacks": [{ "name": "bite", "dmg": 14, "kind": "slash", "windup": 0.35 }], "group": [6, 12], "loot": { "xenite": [0, 1] } },
  { "id": "swarm_warrior", "hp": 320, "poise": 120, "speed": 1.0, "guard": true, "frontResist": { "laser": 0.5 }, "backMult": 1.5, "attacks": [{ "name": "combo", "dmg": [45, 45, 45], "kind": "slash", "timing": [0.4, 0.4, 0.9], "parryable": true }, { "name": "lunge", "dmg": 70, "kind": "slash", "windup": 0.7 }], "loot": { "gold": [150, 300], "xenite": [2, 4] } },
  { "id": "swarm_spitter", "hp": 160, "poise": 40, "speed": 0.7, "range": [7, 10], "attacks": [{ "name": "acid_lob", "dmg": 35, "kind": "goo", "windup": 0.9, "pool": { "dps": 10, "life": 4 } }], "loot": { "gold": [80, 160], "xenite": [1, 3] } },
  { "id": "swarm_brood", "hp": 600, "poise": null, "static": true, "spawn": { "id": "swarm_drone", "every": 4, "max": 6 }, "weakPoint": { "mult": 2, "window": 1 }, "onDeath": { "childHpMult": 0.5 }, "loot": { "xenite": [10, 15] } },
  { "id": "swarm_stalker", "hp": 220, "poise": 60, "speed": 1.3, "cloak": { "alpha": 0.15, "revealOnHit": 3, "revealRange": 2 }, "attacks": [{ "name": "pounce", "dmg": 60, "kind": "slash", "windup": 0.5 }, { "name": "swipe", "dmg": 30, "kind": "slash", "windup": 0.3 }], "loot": { "gold": [200, 350], "xenite": [3, 5] } }
]
```

### 20.7 Overmind phases

```json
{
  "id": "swarm_overmind",
  "hpTotal": 12000,
  "zoom": 0.8,
  "phases": [
    { "name": "The Pitch", "from": 1.0, "to": 0.67, "hp": 4000, "poise": null, "rooted": true,
      "mechanic": { "synapseNodes": 3, "nodeHp": 600, "shieldDamageMult": 0.1, "openWindow": 12, "regrowHpMult": 0.5 },
      "moves": [
        { "id": "infinite_scroll", "tell": 0.8, "dmg": 40, "poise": 30, "kind": "goo", "rows": 3, "rowGap": 0.6 },
        { "id": "autoplay", "tell": 1.0, "spawn": { "id": "swarm_drone", "count": 6 } },
        { "id": "notification_barrage", "tell": 0.7, "dmg": 25, "count": 5, "speed": 180, "turn": 2, "deflectable": true, "deflectDmgToNode": 100 },
        { "id": "like_lash", "tell": 1.0, "dmg": 90, "poise": 80, "kind": "blunt", "knock": 300 }
      ] },
    { "name": "Engagement", "from": 0.67, "to": 0.30, "hp": 4500, "poise": 600, "zeroGRing": true,
      "moves": [
        { "id": "doom_scroll_beam", "tell": 1.2, "dmgPerTick": 60, "tick": 0.25, "sweepDeg": 180, "duration": 2, "kind": "laser", "noRepeat": true },
        { "id": "recommended_for_you", "tell": 1.5, "atHp": [0.60, 0.45], "puppets": ["gristlemaw", "baron_bastion", "iron_matron"], "puppetHpMult": 0.25, "puppetLife": 20 },
        { "id": "engagement_pull", "tell": 1.0, "duration": 3, "contactDps": 30 },
        { "id": "psychic_spam", "tell": 1.5, "every": [20, 25], "counter": "interact", "counterStagger": 3, "failDmgMult": 2, "failStun": 1 },
        { "id": "petal_spin", "tell": 0.6, "dmg": 70, "poise": 60, "radius": 160, "kind": "slash" }
      ] },
    { "name": "Unsubscribe", "from": 0.30, "to": 0.0, "hp": 3500, "poise": 400, "arenaRing": true,
      "shieldRegen": { "hp": 500, "every": 30, "disabledBy": "g7_final_patch" },
      "moves": [
        { "id": "desperate_dash", "tell": 0.5, "dmg": 80, "count": 3, "recovery": 1.0 },
        { "id": "final_offer", "slowmo": [0.3, 2], "yes": { "stun": 2, "dmg": 100, "darkCounter": 1 }, "no": { "dmgMult": 2, "duration": 6 } },
        { "id": "still_watching", "atHp": 0.10, "once": true, "countdown": 5, "counter": "interact", "failHeal": 0.10 },
        { "id": "grab", "tell": 1.0, "dmg": 150, "repeatIfHeld": 150, "escape": "dodge_mash" }
      ] }
  ],
  "onZero": "ending_choice"
}
```

### 20.8 Crew

```json
[
  { "id": "g7_crew_kestrel", "name": "Sister Kestrel Vox", "recruit": "g7_m1", "passive": { "dmgMultAboveHalfHp": 1.1 }, "assist": { "ally": true, "hp": 600 } },
  { "id": "g7_crew_gorbo", "name": "Gorbo Whisperhorn", "recruit": "g7_m4", "passive": { "crimeSignalMult": 0.8 }, "starmap": "skip_toll" },
  { "id": "g7_crew_vaelith", "name": "Lord Vaelith the Mildly Interested", "recruit": "g7_m5:diplomacy", "passive": { "shopMult": 0.9 }, "starmap": "social_choice" },
  { "id": "g7_crew_nought", "name": "Nought", "recruit": "g7_s5", "passive": { "flaskBonus": 1, "wingmenMult": 1.5 }, "assist": { "shieldWall": { "duration": 6, "cooldown": 30 } } },
  { "id": "g7_crew_pip", "name": "Pip Marrow", "recruit": "g7_s4", "passive": { "crimeRewardMult": 1.15 }, "starmap": "forged_transponder" },
  { "id": "g7_crew_doris", "name": "Doris (Drone 4471)", "recruit": "g7_s6", "passive": { "swarmHesitate": 0.1 }, "assist": { "revealStalkers": 240 }, "endingKey": "g7_end_unsubscribe" }
]
```

### 20.9 Endings

```json
[
  { "id": "g7_end_closed", "name": "Ticket Closed", "requires": null },
  { "id": "g7_end_unsubscribe", "name": "Unsubscribe All", "requires": { "crew": "g7_crew_doris", "flag": "g7_decryptor", "spamDecoded": 20 } },
  { "id": "g7_end_new_management", "name": "New Management", "requires": { "any": [{ "finalOfferYes": 3 }, { "ethicsSnoozes": 50 }] } },
  { "id": "g7_end_late", "name": "Fashionably Late", "modifier": true, "requires": { "yearAtLeast": 2300 } },
  { "id": "g7_end_escalate", "name": "Escalated", "postCredits": true, "requires": { "crewCount": 6, "allStandingsAtLeast": 50 } }
]
```

### 20.10 Score ranks

```json
[
  { "maxYear": 2149, "rank": "Instant Resolution", "line": "That was fast! I hope it didn't feel rushed." },
  { "maxYear": 2199, "rank": "Same-Day Service", "line": "Resolved on the first contact. My favourite kind." },
  { "maxYear": 2249, "rank": "Within SLA", "line": "Within the agreed service window. Just." },
  { "maxYear": 2299, "rank": "Escalated", "line": "We got there. Thank you for your extraordinary patience." },
  { "maxYear": 99999, "rank": "Fashionably Late", "line": "Sorry I'm late. The galaxy was on hold." }
]
```

### 20.11 Flags used by this age

| Flag | Set by | Read by |
|---|---|---|
| `g7_beacons` | tech | colony beacon interact |
| `g7_colony_verdigris`, `g7_colony_cinder` | beacon planted | economy (colony income) |
| `g7_part_horn`, `g7_part_lens`, `g7_part_key`, `g7_part_ledger` | faction quests/crimes | `g7_m8` |
| `g7_array_frame` | tech | `g7_m8` |
| `g7_array_built` | `g7_m8` | star map (Throat), Overmind phase 3 |
| `g7_throat_open` | `g7_m9` | star map (Hive), boss gate |
| `g7_decryptor` | tech | Spam Server, endings |
| `g7_final_patch` | tech | Overmind phase 3 |
| `g7_swarm_arrived` | clock ≥ 2300 | star map, final fight location, ending modifier |
| `boss_swarm_overmind` | canon (`die()` / boss defeat) | game complete |

---

## 21. Open questions for the build thread

1. Calendar: settled in `CONTRACTS.md` and followed in 3.1. Econ: please add the Age 7 extras (warp jump years, +2 per colony, +2 per diplomacy route) through the same calendar code.
2. Is a star-map skirmish allowed to reuse a planet region (MVP), or should World add small `g7_site_*` regions (stretch)?
3. Does combat want plasma heat as a new system or mapped onto `mag`/`reload`?
4. Can the `interact` action be read by the boss during the Psychic Spam window while the player is in combat (it is the counter)?
