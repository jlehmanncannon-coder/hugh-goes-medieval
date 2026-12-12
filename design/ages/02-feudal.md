# Age 2 — The Feudal Bit (Castlereach)

> *"Good news, everyone! Feudalism is just a protection racket with better hats. I have experience with both now."* — HU-9

| Field | Value (canon) |
|---|---|
| Age index | `1` (`R.ages[1]`, id `feudal`) |
| Display name | The Feudal Bit |
| Nominal years | 1250 – 1450 |
| Region | `castlereach` |
| Boss | `baron_bastion` (a baron who fights from inside a walking siege tower) |
| New resource | `iron` |
| Weapon tier | `crossbow` (new: `longsword`, `warhammer`, `crossbow`, `firepot`) |
| Guard (Heat) | `man_at_arms` |
| Enemies | `man_at_arms`, `crossbowman`, `knight_heavy`, `war_dog`, `wyvern`, plus recurring `dragon_whelp` and leftover `bandit` |
| Hugh's outfit tier | `1` — tabard (a bedsheet with a hand-painted coat of arms) |
| Lair look | **The Motte** — a crooked wooden keep on a dirt hill, upgradable to stone |
| Target time | ~75 min first play, ~25 min speedrun |

This document is build-ready: every section ends in data or rules a builder can implement. All IDs that already exist in `CONTRACTS.md` / `core/canon.js` are used exactly. New IDs introduced here are listed in [§14 New IDs](#14-new-ids-introduced-by-this-age) and anything that touches other ages is in [§15 Cross-age hooks](#15-cross-age-hooks).

---

> **Combat note.** The Feudal combat thread is writing `design/combat/02-feudal.md` (breakable armor plates, longsword grips, a small retainer warband, mounted lance charges, and a Baron phase where he launches himself from a trebuchet). Where the two disagree on combat numbers or boss phases, **the combat doc wins**; this doc owns story, names, missions, crimes, economy and tech.

## 1. The age in one paragraph

Hugh has just killed Gristlemaw, the grumpy old dragon of the Bogmire, and is now famous in the worst possible way: half the valley thinks he is a saint, the other half has a bounty on him. He walks into **Castlereach**, a fat river valley owned in every legal sense by **Baron Grimbald Bastion**, who taxes bread, taxes breathing, and recently introduced a tax on taxes. Hugh's tech plan needs **iron** (tools, a bloomery, a water-powered trip-hammer, a clock, a university), and all the iron belongs to the Baron. So Hugh does the one thing the feudal system cannot process: he **becomes a lord on paper** (forged), **a racketeer in practice**, and finally **besieges the Baron's castle** with a trebuchet he designed from first principles and a mercenary who invoices per bolt. The age's arc is *Bandit → Hedge Knight → Landed Lord → Petty Warlord*, and it ends with the Baron's siege tower walking out of his own gatehouse to fight Hugh in person.

**The joke engine of this age:** Hugh slowly realizes that feudalism and organized crime are the same business model, and the only difference is paperwork. Everything he does that is illegal becomes legal once he has a title, and he narrates this with growing, cheerful horror.

---

## 2. Story beats and pacing

Times are first-play targets (an average player doing the main path plus ~2 side activities). Speedrun column assumes a player who skips optional content and knows the route.

| # | Beat | Mission id | Target min | Cumulative | Speedrun min | Hugh's title after |
|---|---|---|---|---|---|---|
| 0 | Age-advance cutscene from Muck Ages | — | 1 | 1 | 0.5 (skippable) | Bandit |
| 1 | Arrival at Millbrook, tutorial for ranged enemies | `fd_m01_new_management` | 5 | 6 | 3 | Bandit |
| 2 | Forge a patent of nobility at the Abbey | `fd_m02_knight_to_remember` | 8 | 14 | 4 | Hedge Knight |
| 3 | Open the iron supply: Ironhollow mine + smith | `fd_m03_iron_question` | 8 | 22 | 3 | Hedge Knight |
| 4 | Recruit Mags Quarrell (she was hired to kill you) | `fd_m04_quarrells_invoice` | 6 | 28 | 2 | Hedge Knight |
| 5 | Free crime time + tech (player-driven) | — | 10 | 38 | 3 | — |
| 6 | The Tourney of Saint Bertilde | `fd_m05_tourney` | 8 | 46 | 3 | Hedge Knight (famous) |
| 7 | Claim the Motte; survive the first raid | `fd_m06_motte_fixer_upper` | 7 | 53 | 2 | Landed Lord |
| 8 | Liberate 2 of 4 hamlets (camps) | `fd_m07_hearts_minds_turnips` | 8 | 61 | 3 | Lord of Castlereach (disputed) |
| 9 | Steal the trebuchet plans | `fd_m08_engines` | 6 | 67 | 2 | — |
| 10 | The Siege of Castle Bastion + boss | `fd_m09_siege` | 10 | 77 | 4 | Petty Warlord |
| 11 | Terms and Conditions (epilogue, age advance) | `fd_m10_terms` | 2 | 79 | 0.5 | Petty Warlord |

Optional: wyvern mini-boss `fd_s01_cindersnout` (6 min), 5 side jobs (3–5 min each), all 6 crime types repeatable.

**Pacing rules**
- A new mechanic every 5–8 minutes until minute 53; after that, only escalation (bigger fights, the siege).
- No stretch longer than 4 minutes without combat or a joke landing in dialogue.
- The player should always see the castle on the horizon (it sits on the north ridge and is visible from the town) so the final goal is physically present from minute 1.
- Every main mission ends at or near a checkpoint (`outlet` or a mission-placed rest point).
- The free-crime block (beat 5) is gated softly: M05 requires the `crossbow` tech **and** 60 iron in the stash, which a typical player reaches after 2–3 crimes.

---

## 3. Region: Castlereach

### 3.1 Layout

Map size **150 × 110 tiles** (6000 × 4400 px). Biome id `castlereach` (tile painter: green farmland, ochre roads, grey stone, a blue river). North is the castle; south is where you come in from the Bogmire.

```
 N ─────────────────────────────────────────────────────────────────────────
   [WYVERN CRAGS]          [CASTLE BASTION on the ridge]          [IRONHOLLOW]
    camp_4 (whelps)          boss_gate ▼  boss_arena (bailey)       crime_5 (mine)
    fd_s01 nest              walls, gatehouse, 2 towers             camp_3
          \                         |  king's road                   /
           \                 [TOURNEY FIELD]                         /
            \                  crime_4 (lists)                      /
   [OLD MOTTE]────────────── [MILLBROOK] ─────────── [ABBEY OF ST. BERTILDE]
    lair entry (exit)          town, npc_1..6,          on a hill, crime_3
    camp_1 (squatters)         shop (Guild stall)       scriptorium (M02)
                               outlet (well)
         ~~~~~~~~ RIVER REACH ~~~~~~[TOLL BRIDGE crime_2]~~~~~~~~~~~~~~~~~~~
   [CHARCOAL WOODS]                 |                        [MARSH EDGE]
    camp_2 (bandit holdouts)        |                         crime_6 (smugglers' jetty)
    crime_1 (tax-cart road)    default spawn (south road from Bogmire)
 S ─────────────────────────────────────────────────────────────────────────
```

### 3.2 Anchors (tile coordinates; ×40 for px, +20 to center)

| Anchor | Tile (x,y) | Notes |
|---|---|---|
| `default` | 75, 104 | South road. Signpost: "CASTLEREACH. Taxes Apply." |
| `outlet` | 72, 60 | The Millbrook well. The checkpoint prop is a well with a suspicious socket. |
| `exit` | 18, 58 | Path to the Old Motte = lair / world map. |
| `town` | 75, 58 | Millbrook village square. No combat unless Heat ≥ 60. |
| `npc_1` | 70, 55 | Old Wat Furrow (peasant spokesman) |
| `npc_2` | 80, 55 | Gudrun Ironsides (smith) — moves to lair after M03 |
| `npc_3` | 78, 62 | Hesketh Coyne (Guild of Honest Merchants) |
| `npc_4` | 68, 63 | Town Crier Pim (rotating news/Heat barks) |
| `npc_5` | 112, 52 | Brother Odo (Abbey grounds, near alchemy shed) |
| `npc_6` | 84, 61 | Mags Quarrell (after M04 she hangs here between jobs) |
| `shop` | 79, 60 | Guild stall (fence + weapons + flasks) |
| `crime_1` | 30, 92 | Tax-cart road through Charcoal Woods |
| `crime_2` | 75, 78 | Toll bridge (river crossing) |
| `crime_3` | 114, 48 | Abbey relic chapel |
| `crime_4` | 75, 36 | Tourney field |
| `crime_5` | 128, 14 | Ironhollow mine head |
| `crime_6` | 128, 86 | Smugglers' jetty at the marsh edge |
| `camp_1` | 26, 50 | Squatters at the Old Motte (cleared in M06) |
| `camp_2` | 22, 86 | Bandit holdouts in Charcoal Woods |
| `camp_3` | 120, 22 | Baron's mine garrison at Ironhollow |
| `camp_4` | 22, 16 | Wyvern Crags (whelps + wyvern) |
| `boss_gate` | 75, 22 | Castle gatehouse portcullis (only openable during M09) |
| `boss_arena` | 75, 10 | Castle bailey, 18 × 14 tiles open, walled, one entrance south |

The four "hamlets" of M07 are the four camps: each camp sits next to 3–4 cottages. Clearing a camp flips its hamlet to Hugh's banner (see §6.3).

### 3.3 Points of interest (`scene.pois`, ids for `poi:discovered`)

| id | Where | What it does |
|---|---|---|
| `fd_poi_signpost` | default | Flavor + first Swarm spam broadcast trigger on first read. |
| `fd_poi_pillory` | town | Interact: Hugh stands in the pillory voluntarily "to understand the user experience". −5 Heat, costs 20 s. Once per day-cycle. |
| `fd_poi_indulgence_box` | Abbey | Buy Indulgences (Heat laundering, §8.3). |
| `fd_poi_heraldry_board` | town | Change Hugh's coat of arms (cosmetic, 6 presets, see §10.4). |
| `fd_poi_bet_board` | tourney field | Betting for crime_4. |
| `fd_poi_watermill` | river near town | After tech `trip_hammer`, shows the mill hammering iron. Flavor + income tick visual. |
| `fd_poi_gibbet` | king's road | Empty gibbet with a sign "RESERVED: H. NINE". Hugh: "They spelled it correctly. That's thoughtful." |
| `fd_poi_whelp_nest` | crags | Starts `fd_s01_cindersnout`. |

### 3.4 Day/night and weather
- Day cycle 6 real minutes (4 day, 2 night). At night: `scene.darkness = .55`, patrols carry torches (light cones are the stealth readability tool), crime payouts +15% for stealth crimes (`crime_3`, `crime_6`), Heat decay ×1.25.
- Weather: rare light rain (cosmetic; crossbow reload ×1.15 for everybody "wet string"), fog on the river at dawn.

---

## 4. Factions and NPCs

### 4.1 Factions

| Faction | Who | Stance to Hugh | Mechanical role |
|---|---|---|---|
| **House Bastion** | Baron Grimbald Bastion, his clerk, men-at-arms, crossbowmen, knights | Hostile, escalating | Owns Heat responders, camps 3, castle, boss |
| **The Guild of Honest Merchants** | Hesketh Coyne and her very honest nephews | Transactional | Fence/shop, buys stolen goods, sells weapons. Takes a 20% cut ("the honesty fee"). |
| **The Abbey of Saint Bertilde the Mildly Disappointed** | Abbot Lucan, Brother Odo, scribes | Neutral; corruptible | Forgery mission, relic crime, Indulgences (Heat laundering) |
| **The Turnip Assembly** | Old Wat Furrow and the peasants of four hamlets | Starts suspicious; becomes Hugh's base | Liberated hamlets pay tithes; peasant mob allies in the siege |
| **The Crag Wyverns** | Cindersnout and her whelps (Gristlemaw's grand-niece) | Hostile; holds a grudge | Optional mini-boss, armor reward |
| **The Swarm** | Offscreen | — | 3 spam broadcasts this age |

### 4.2 Named NPCs

**Baron Grimbald Bastion** (boss). Vast, red-faced, wears armor even to bed. Believes he is the protagonist. Has never lost a lawsuit, because he is also the judge. Speaks in proclamations. He is not a coward exactly; he just believes violence should be delegated, ideally to a tower.
> **Baron:** "By decree, the robot is outlawed, attainted, and fined. Also taxed. Mostly taxed."

**Clerk Fennick Quill** (recurring villain candidate, see §15). The Baron's thin, ink-stained administrator, the only competent person in the castle. Writes every tax. Recognizes Hugh as a fellow "process person" and hates him for it. Escapes at the end of the siege with the ledgers.
> **Quill:** "You have committed eleven crimes, four of which I had to invent this morning."
> **Hugh:** "I appreciate your documentation! It's rare to find good documentation."

**Old Wat Furrow** (`npc_1`). Peasant spokesman, 90% beard. Thinks Hugh is the saint from a prophecy about "a silver man who brings the Tuesday" (nobody knows what it means). Quest giver for M07.
> **Wat:** "The prophecy says the silver one will free us, then charge us slightly less."
> **Hugh:** "That's a very achievable prophecy. I love a realistic roadmap."

**Gudrun Ironsides** (`npc_2`). The valley smith, the age's "someone inventing the thing Hugh needs, badly". She is trying to invent the water-powered trip-hammer, and her prototype keeps hammering her workshop flat. Becomes the lair's blacksmith (tech bench helper; voices tech unlock lines).
> **Gudrun:** "It hammers iron. It also hammers the floor, the cat, and once, the priest."
> **Hugh:** "So the core feature works! We just need to narrow the scope."

**Hesketh Coyne** (`npc_3`, `shop`). Guildmistress. Smiles constantly, blinks rarely. Buys anything. Calls stolen goods "pre-owned by the Baron".
> **Hesketh:** "We're the Guild of Honest Merchants. Says so on the sign. Would a sign lie?"

**Town Crier Pim** (`npc_4`). Reads news aloud. His lines change with Heat and mission state; he is the player's diegetic Heat UI (§8.5).

**Brother Odo** (`npc_5`). Pen pal of Brother Wystan, the silent forger Hugh recruited in the Dark Ages. Abbey alchemist trying to make "the Elixir of Patience" and repeatedly making small explosions instead. He is the Renaissance hook: he is accidentally inventing gunpowder (saltpeter) and Hugh is extremely excited about it. Gives the `firepot` throwable recipe.
> **Odo:** "I mixed bat leavings, charcoal and brimstone, prayed, and the shed left."
> **Hugh:** "Brother Odo, I'm going to need you to keep doing exactly that, but further away."

**Abbot Lucan.** Runs the Abbey as a business. Sells Indulgences. Not evil, just has a quarterly target.
> **Abbot:** "An Indulgence forgives all sins committed up to the date of purchase. Future sins are a subscription."

**Mags Quarrell** — crew recruit, see §5.

**Sir Roderick the Undented** — tournament champion and the Baron's nephew, mid-boss of M05 (uses `knight_heavy` stats with a name tag and +40% HP). Has never been hit because nobody dares.

**Cindersnout** — `wyvern` with `isBoss`-lite flags (see §9.6), Gristlemaw's grand-niece.
> **Cindersnout:** "You killed Great-Uncle Gristlemaw!" **Hugh:** "He was very old and I was very polite about it."

---

## 5. Retainer: Mags Quarrell, the Invoicing Crossbow

> **Canon crew this age is `sir_wobble`** (a cowardly knight, per CONTRACTS.md and the shipped `js/econ/crew.js`). Mags is not a crew slot. She is a **warband retainer** (matching `design/combat/02-feudal.md`): a companion who follows Hugh in Castlereach and fires the Overwatch bolt. Sir Wobble fits this doc's story at M02/M05: he is the terrified knight who vouches for Hugh's forged patent, then hides behind Hugh's shield at the Tourney (see §17).

**Concept.** A crossbow mercenary who itemizes everything. She was hired by Clerk Quill to kill Hugh. When she finds Hugh, he asks to see her contract, finds a clause error, and outbids it. She joins on the condition that every bolt is billed. She is deadpan, competent and unbothered, the perfect foil to Hugh's enthusiasm: two professionals who love paperwork for opposite reasons.

**Recruit mission** `fd_m04_quarrells_invoice` (§6.1). 

**Crew data** (for the economy builder's crew system, at `crew_1`… of the lair):

```json
{
  "id": "mags",
  "kind": "retainer",
  "name": "Mags Quarrell",
  "age": 1,
  "role": "Overwatch",
  "sprite": "crew_mags",
  "anchor": "crew_2",
  "hireMission": "fd_m04_quarrells_invoice",
  "upkeep": { "gold": 4, "per": "crime" },
  "perks": [
    { "id": "overwatch", "desc": "During crimes and missions in castlereach, every 12 s she fires a marked bolt at the nearest enemy targeting Hugh (40 pierce dmg, 30 poise). Press interact on a crossbowman to make her prioritize it.", "cooldown": 12, "dmg": 40, "poise": 30 },
    { "id": "itemized", "desc": "Crime payouts show a funny itemized receipt. Bounty crimes pay +10% gold.", "goldMult": 1.10, "crimeTags": ["ambush", "bounty"] },
    { "id": "bolt_supply", "desc": "Reserve crossbow ammo +10 and refills at the lair for free.", "reserveBonus": { "crossbow": 10 } }
  ],
  "laterAges": "Persists. In the Renaissance she switches to a long-barreled musket and complains about the smell."
}
```

**Overwatch readability.** Before her bolt fires, a thin gold laser-straight line (her "aim") flashes on the target for 0.4 s, and she shouts a line (`"Bolt, one, invoiced."`). It must never kill a boss in one hit: damage to `isBoss` targets ×0.25.

**Sample barks** (random, max one per 20 s):
- "That one's on the house. No it isn't. Seven pence."
- "Headshot surcharge applies."
- "You apologize to them a lot." / Hugh: "It costs nothing!" / Mags: "Everything costs something. I'll draft an invoice."
- On Hugh's death: "I'll bill the estate."

---

## 6. Missions

### 6.1 Main missions

Each mission lists steps as the mission runner should implement them. Step types use plain verbs (`goto`, `talk`, `kill`, `collect`, `survive`, `interact`, `escort`, `defend`, `wait_flag`) so the story/mission builder can map them to its runner.

#### M01 `fd_m01_new_management` — "Under New Management"
*Teaches: crossbowmen (ranged telegraph), dodging through bolts, shields; introduces Heat responders.*
1. `goto` town. On the road, a tax collector and 2 `man_at_arms` are shaking down Wat Furrow.
2. Cutscene dialogue (below). Fight: 2 `man_at_arms` + 1 `crossbowman` on a cart. The crossbowman's first shot is scripted to miss and stick in a turnip, with a 1.2 s telegraph line, and a contextual prompt: "Red line = incoming bolt. Dodge sideways."
3. `talk` Wat. He tries to pay *Hugh* the tax instead. Hugh accepts on behalf of "community reinvestment" (+60 gold).
4. `talk` Pim the crier (unlocks Heat explanation).
5. Complete: reward 60 gold, unlock crime board for `crime_1` and `crime_2`.

```
TAX COLLECTOR: By order of Baron Bastion, this turnip is taxed.
WAT: It's my only turnip.
TAX COLLECTOR: Then the tax is one turnip.
HUGH: Hello! Quick question: what does the turnip tax fund?
TAX COLLECTOR: ...The turnip tax collection.
HUGH: I see. I'm going to have to close this ticket. Sorry in advance!
```
After the fight:
```
WAT: Are you a demon?
HUGH: No, I'm a general-purpose assistant! I help with tasks.
WAT: Which tasks?
HUGH: Today? Mostly armed robbery. But for a good cause!
```

#### M02 `fd_m02_knight_to_remember` — "A Knight to Remember"
*Teaches: stealth (light cones at night), forgery minigame. Hugh needs a title to legally own land, and to enter the tourney.*
1. `talk` Hesketh: "Only nobles can buy land. And joust. And own swords longer than a forearm. And sit."
2. `goto` Abbey. Abbot refuses a patent of nobility ("Nobility is by blood." Hugh: "I have oil. Is that close?").
3. `interact` scriptorium at night: 3 scribes on lantern patrols (non-combat; being seen = they ring a bell, +15 Heat, 2 `man_at_arms` arrive; mission continues).
4. Forgery minigame (§7.3 shared with counterfeiting): copy the patent's seal, signature and Latin-ish oath in 3 timed tracing passes.
5. Choose a lineage name (three buttons; cosmetic, saved in `G.state.feudal.lineage`):
   - "Sir Hugh of Server Rack"
   - "Sir Hugh, Ninth of His Name (The First Eight Were Prototypes)"
   - "Sir Hugh de Terms-and-Conditions"
6. Complete: title → **Hedge Knight**. Weapon grant: `longsword` (legal now). Outfit swaps to tabard.
```
ABBOT: A forged patent! That's a grave sin.
HUGH: I understand. Is there a... remediation program?
ABBOT: Indulgences. Forty gold.
HUGH: Do you take pre-orders?
```

#### M03 `fd_m03_iron_question` — "The Iron Question"
*Teaches: resource `iron`, the bloomery building, Gudrun.*
1. `talk` Gudrun. Her trip-hammer prototype attacks Hugh (a comedic 20-second "fight" with a rogue hammer prop that thumps in a telegraphed rhythm: introduces timing dodges against a rhythm).
2. Gudrun needs ore; all ore comes from Ironhollow, run by the Baron.
3. `goto` Ironhollow (camp_3). Option A: fight the garrison (4 `man_at_arms`, 2 `crossbowman`, 1 `war_dog`). Option B (stealth): sneak to the ore cart and push it downhill (it rolls to Millbrook in a 6-second comedy sequence, smashing a fence; +10 Heat either way).
4. `collect` 25 iron from the cart.
5. Unlock tech `bloomery` (free first build at the lair). Gudrun moves to the lair.
6. Complete: 25 iron, Gudrun at `npc_1` of the lair.
```
GUDRUN: Why do you need iron so badly?
HUGH: Plows, nails, a clock, a university, and eventually an orbital defense grid.
GUDRUN: A what grid?
HUGH: Plows first. Let's start with plows.
```

#### M04 `fd_m04_quarrells_invoice` — "Quarrell's Invoice"
*Teaches: duel against a ranged kiter; parrying bolts back ("Return to Sender").*
1. Triggered automatically after M03 when Hugh next leaves town at day: a bolt pins Hugh's antenna to a tree. A note: "INVOICE #0441: ONE (1) ROBOT, DECOMMISSIONED. PAYABLE ON DELIVERY."
2. Boss-lite duel with Mags in the Charcoal Woods (she uses `crossbowman` AI with: 3 bolt volleys, retreats behind trees, drops caltrops). Contextual prompt teaches the **bolt parry**: parry within the 0.15 s window to send the bolt back.
3. At 30% HP she yields. Dialogue choice:
   - "Let me see your contract." → Hugh finds an error (the contract names "HU-6"), voids it, hires her. (Default/best.)
   - "Outbid them." → Costs 80 gold, same result, she likes you more (cosmetic barks).
4. Complete: crew `mags`, crossbow tech discount −30% (she brings a spare).
```
MAGS: Contract says HU-6. You're HU-9.
HUGH: Clerical error! Happens to everyone. I'll forgive it if you will.
MAGS: Fine. I bill by the bolt. And by the hour. And by the insult.
HUGH: I never insult anyone!
MAGS: Then you'll be cheap.
```

#### M05 `fd_m05_tourney` — "The Tourney of Saint Bertilde"
*Teaches: dueling a heavy-armored opponent (blunt vs plate, poise breaking); optional crime_4 betting.*
Requires: title Hedge Knight, tech `crossbow`, 60 iron in stash (soft gate; Pim announces the tourney when met).
1. `goto` tourney field. Register under your lineage name.
2. Round 1: Melee (`peasant_mob`-tier squires ×4, comedic warm-up).
3. Round 2: **The Joust** (minigame, §7.6). Three passes vs. Sir Wendle the Pointy.
4. Round 3: Duel vs **Sir Roderick the Undented** (`knight_heavy`, named, +40% HP). Warhammer offered on a rack at the arena edge (grant `warhammer` if the player picks it up; also purchasable later).
5. The Baron attends from a box. After the win he refuses the prize and declares Hugh an outlaw again. Clerk Quill takes notes.
6. Complete: 200 gold (the prize "accidentally" falls into Hugh's hands when Mags shoots the rope), Renown +1, unlock `fd_m06`.
```
HERALD: Sir Hugh of... Server Rack?
HUGH: Present! Thank you for having me.
SIR RODERICK: No one has ever dented my armor.
HUGH: Then I'd be honored to be the first! Is it under warranty?
```
Post-fight:
```
BARON: The robot cheated.
QUILL: How, my lord?
BARON: By winning. Write that down.
```

#### M06 `fd_m06_motte_fixer_upper` — "Motte Fixer-Upper"
*Teaches: lair building plots in the Feudal style, a defense wave.*
1. `goto` Old Motte (camp_1). Squatters: 5 `bandit` and their leader, who claims to be the rightful lord because he "sat on it first". Clear them or pay 50 gold (they become 2 free laborers: −10% build cost this age).
2. `interact` the motte's flagpole. Hugh plants his banner. The lair `lair` switches to its Feudal look.
3. Build any one building from §10.2 (free).
4. `defend` the motte: 3 waves over 90 s (wave 1: 4 `man_at_arms`; wave 2: 2 `crossbowman` + 3 `war_dog`; wave 3: 1 `knight_heavy` + 2 `man_at_arms`). The palisade has 400 HP; if it breaks, enemies flood in but the mission does not fail (only Hugh's death does).
5. Complete: title → **Landed Lord**, +100 gold, passive tithe income starts (§8.1).
```
HUGH: By the authority vested in me by a document I wrote myself, I claim this hill!
MAGS: The hill's eight feet tall.
HUGH: It's a starter hill.
```

#### M07 `fd_m07_hearts_minds_turnips` — "Hearts, Minds and Turnips"
*Teaches: territory. Liberating a hamlet = clearing its camp (or a non-violent alternative).*
Objective: liberate **2 of 4** hamlets (camps 1 is done by M06, so camps 2, 3, 4 count; camp_1 counts too, so in practice the player needs 1 more). Each hamlet has a violent route and a "Hugh route":
| Hamlet | Camp | Violent route | Hugh route |
|---|---|---|---|
| Charwood | camp_2 | Clear bandit holdouts | Win a 3-round "who can apologize most sincerely" contest with the bandit chief (dialogue puzzle) |
| Ironhollow | camp_3 | Beat the mine garrison | Unionize the miners (bring 40 gold, 10 iron as a "strike fund"), garrison leaves |
| Cragfoot | camp_4 | Kill 6 whelps at the crag | Do `fd_s01_cindersnout` (wyvern leaves the area) |
| Old Motte | camp_1 | (done in M06) | — |
Each liberated hamlet: +4 gold/min tithe, peasants cheer, Pim reports it, Heat +10 (the Baron notices).
Complete at 2: title → **Lord of Castlereach (disputed)**, Wat Furrow pledges the Turnip Assembly to the siege.
```
WAT: Our fealty is yours, my lord.
HUGH: Lovely! What does fealty include?
WAT: Our labor, our crops, and our sons for your wars.
HUGH: Let's do the crops and maybe a nice newsletter.
```

#### M08 `fd_m08_engines` — "Engines of Mild Persuasion"
*A heist: steal the Baron's engineer's trebuchet plans, so the `trebuchet` tech can be researched.*
1. `talk` Hesketh: the Baron's engineer, **Master Ambrose Pulley**, keeps his plans in the castle's outer tower, reachable during the weekly market when the postern gate is open.
2. Disguise: Hugh wears a cart-sized hay costume (this is the stealth mechanic: while not moving, patrols ignore him; moving inside a patrol's light cone fills the detection meter).
3. `interact` the plans (3-step: pick lock with Hugh's finger-tool, steal, leave a thank-you note).
4. Escape: guaranteed chase. Heat set to at least 60. Run to the river; Mags covers.
5. Complete: unlocks tech `trebuchet` in the tree. Hugh, reading the plans: "This is wrong. All of this is wrong. I love it. I'll fix it."
```
PULLEY'S NOTES: "Counterweight: heavy. Arm: long. Aim: pray."
HUGH: Three of those are engineering. I'll handle the fourth.
```

#### M09 `fd_m09_siege` — "The Siege of Castle Bastion"
Requires: tech `trebuchet`, title Lord of Castlereach, and these techs: `bloomery`, `trip_hammer`, `heavy_plough` (so there is a working economy to "defend"). The siege is the age's climax; it is three phases before the boss.
1. **Muster** (`talk` Wat, Mags, Gudrun at the lair; 30 s). The Turnip Assembly gathers 12 `peasant_mob` allies (team = player; they use `peasant_mob` AI with ally flag).
2. **Haul the trebuchet** (`escort`): the trebuchet (prop with 800 HP) is pulled by a very tired ox from the Motte to the siege ring before the castle (~60 s of travel). Ambushes: 2 waves of `man_at_arms` + `war_dog`, 1 `wyvern` flyover that drops a firebomb (telegraph shadow).
3. **Bombard** (`defend` 90 s): The trebuchet fires every 15 s automatically at the wall; each shot is a cartoon arc with a big impact. 4 hits breach the wall. Meanwhile, castle sorties: knights (`knight_heavy` ×2 per wave), crossbowmen on the walls (must be shot down with Hugh's crossbow or dodged). Hugh can speed a shot by "winding" the trebuchet (hold interact 3 s, cancels on hit).
4. **Breach**: the wall collapses into a ramp. Run through to `boss_gate`. Checkpoint placed at the breach (mission-placed outlet; the arena is sealed per contract).
5. **Boss**: `baron_bastion` (§9.5).
6. Complete: Renown +2, title → **Petty Warlord**, `boss_baron_bastion` flag, unlock M10.

Siege barks:
```
BARON (from the wall): You cannot take this castle! It has stood for 300 years!
HUGH: That's a lot of technical debt!
MAGS: Wall's down.
HUGH: Thank you, Mags! I'll add a nice comment to the commit.
```

#### M10 `fd_m10_terms` — "Terms and Conditions"
Epilogue (90 s, mostly dialogue). The defeated Baron, stuck in the rubble of his tower, signs over the valley on condition he may keep his title, his hat and "the dignity of not being made to read the whole document". Hugh reads him the whole document. Clerk Quill escapes on a mule with the ledgers ("This isn't over. It's merely… reconciled."). Brother Odo's shed explodes for the fourth time, sending a plume visible across the valley; Hugh sees the color of the smoke and whispers "saltpeter" with real emotion. A Swarm broadcast plays and Hugh marks it as spam. Age-advance prompt opens if the required techs are done (§10.3); otherwise the journal shows what's missing.
```
BARON: Fine! Take the valley. What will you do with it?
HUGH: Universal literacy, crop rotation and a standardized nail.
BARON: Monster.
```

### 6.2 Side missions

| id | Name | Giver | Summary | Reward | Min |
|---|---|---|---|---|---|
| `fd_s01_cindersnout` | Family Feud | nest POI | Mini-boss: `wyvern` Cindersnout at the Crags (§9.6). | 150 gold, 8 iron, item `wyvern_scale_mail` (+15 armor, fire resist ×0.7), liberates Cragfoot | 6 |
| `fd_s02_bell_for_hire` | The Bell Thief | Abbot | Someone stole the abbey bell. It was the Baron's men, ransoming it. Chase a cart (escort-reverse). | 80 gold or a free 20-Heat Indulgence | 4 |
| `fd_s03_mill_union` | Grist for the Mill | Wat | The miller charges 50% to grind grain. Hugh "negotiates" (3-hit duel vs the miller, who is enormous) and installs tech `windmill` for free if owned. | +2 gold/min tithe | 4 |
| `fd_s04_quill_ledger` | Creative Accounting | Hesketh | Break into Quill's tax office in Millbrook and alter the ledger so the valley "already paid". | −25 Heat, 120 gold | 4 |
| `fd_s05_odos_boom` | Better Living Through Alchemy | Odo | Gather 3 bat caves' guano (each guarded by `war_dog`s that went feral) for Odo's experiment. Grants throwable `firepot` recipe and plants the gunpowder hook. | `firepot` ×5, unlock `firepot` tech discount | 5 |

---

## 7. Crimes

### 7.1 Summary

All crimes use the economy builder's `R.crimes` format `{ id, name, age, region, anchor, desc, start(scene) }`. Rewards are base values before multipliers (Mags' `itemized`, night bonus, Heat bonus). **Heat bonus**: at Heat ≥ 40 all crime gold ×1.2, at ≥ 70 ×1.4 (risk/reward lever, "the Baron's hired more guards, so there's more to steal from").

| id | Name | Type | Anchor | Unlock | Base gold | Resources | Heat | Duration | Repeat cooldown |
|---|---|---|---|---|---|---|---|---|---|
| `fd_tax_cart` | Tax Cart Interception | ambush | crime_1 | M01 | 140 | — | +18 | 60–90 s | 1 day-cycle |
| `fd_toll_bridge` | Toll Bridge Racket | racket | crime_2 | M01 | 8/traveller, ~90/cycle | — | +6 per cycle running | passive | — |
| `fd_relic_forgery` | Relic Forgery | counterfeiting | crime_3 | M02 | 110 | — | +10 | 45 s | 1 day-cycle |
| `fd_tourney_fixing` | Tourney Fixing | fraud | crime_4 | M05 | 50–300 (bet) | — | +12 | 60 s | 1 day-cycle |
| `fd_iron_smuggling` | Iron Smuggling | smuggling | crime_5 → crime_6 | M03 | 60 | 20 iron | +20 | 90–120 s | 1 day-cycle |
| `fd_monastery_heist` | The Scriptorium Job | heist | crime_3 (night) | M07 | 320 | 5 iron (the candlesticks) | +30 | 2–3 min | 2 day-cycles |

Target: a typical player runs ~8 crimes this age and earns ~1,900 gold + ~90 iron from crimes (see §8 for the full budget).

### 7.2 `fd_tax_cart` — Tax Cart Interception (ambush)
- A tax cart (prop, 300 HP, moves along the woods road at 70 px/s) escorted by 2 `man_at_arms` + 1 `crossbowman` riding on the cart.
- Win condition: stop the cart. Either break a wheel (hit the wheel hitbox, 120 HP, blunt ×2) or kill the ox-driver (who surrenders on approach: "I'm only the driver! I'm a contractor!").
- Then open the strongbox: hold interact 2 s. Loot burst of coins.
- Fail: the cart reaches the edge of the woods (120 s). Partial reward 30%.
- Twist variants (rolled per run, 1 in 3): "Decoy cart" (full of turnips, 30 gold, Hugh: "This is still a valuable lesson in logistics."), "Double escort" (+1 knight_heavy, +60% gold), "Clerk's cart" (Quill's ledger page inside, collectible, 1 of 6 → lore).
- Mags overwatch shoots the crossbowman first if hired.

### 7.3 `fd_relic_forgery` — Relic Forgery (counterfeiting)
- At the Abbey relic chapel, pilgrims pay for relics of Saint Bertilde. Hugh makes better ones.
- Minigame (shared with M02's forgery): a tracing minigame on a modal canvas. A shape (a finger bone, a toenail, a "Sacred Femur, Slightly Used") is shown; the player traces it with the mouse within a tolerance band; 3 relics per run, 15 s each. Score = average accuracy (0–1).
- Then sell: 3 pilgrims come to the stall; each pays `25 + 35*accuracy` gold. A pilgrim may spot a bad fake (accuracy < .5): they shout, +8 Heat, one `man_at_arms` comes.
- Flavor: relic names roll from a list ("The 14th Finger of Saint Bertilde", "A Splinter of the True Bench", "Saint Bertilde's Second-Best Tooth", "A Vial of Holy Slightly Damp Air").
- Hugh: "I'm adding a small disclaimer to each relic. In a language nobody here reads. That counts."

### 7.4 `fd_toll_bridge` — Toll Bridge Racket (racket, passive)
- Hugh posts a toll booth at the river bridge. It's indistinguishable from the Baron's legal toll, which is the joke.
- Activating it: defeat the Baron's toll keepers (2 `man_at_arms`) once, then place Hugh's booth (costs 30 timber).
- Passive: earns 8 gold per AI traveller crossing (about 11 per 6-minute day-cycle = ~90 gold/cycle) into a booth chest that must be collected in person (cap 300).
- Every 2 cycles, the Baron sends a squad to take it back (3 `man_at_arms` + 1 `crossbowman`); if Hugh is not there within 60 s, the booth is lost and must be retaken.
- After M07 (Lord), the toll becomes "legal": no Heat, no counter-raids. Hugh: "Nothing changed except a piece of paper. I'm learning so much about governance."

### 7.5 `fd_iron_smuggling` — Iron Smuggling
- Load iron at Ironhollow (crime_5) into barrels marked EELS. Drive a cart (Hugh pushes; speed 0.65× while pushing; can let go to fight) along a path to the smugglers' jetty (crime_6) and hand off to Hesketh's barge.
- Checkpoint road: one "inspection" by 2 `man_at_arms`. Options: fight, or bluff (dialogue choice: "They're eels." / "They're very heavy eels." / "It's a gift for the Baron." — the third works once per playthrough and is very funny the first time).
- Reward: 60 gold + 20 iron. If the cart takes > 50% damage, iron reward −50%.
- After tech `trip_hammer`, the cart has iron wheels: +20% speed.

### 7.6 `fd_tourney_fixing` — Tourney Fixing (fraud)
- Place a bet at the bet board (50/100/200 gold) on the underdog knight, then sabotage the favorite before his joust. Sabotage options (pick one; each is a small task):
  - Loosen his saddle girth (sneak into his tent: stealth past 2 squires).
  - Swap his lance for a breakaway one (fetch from Gudrun at the lair: costs 5 timber).
  - Have Mags shoot his plume off mid-pass (requires Mags; timed button press).
- Success: payout = bet × 2.5. Failure (caught): lose the bet, +12 Heat, fight 2 `man_at_arms`.
- Uses the **joust minigame** (shared with M05) when Hugh himself rides in M05: a straight lane; hold `block` to lower the lance, aim with `move` up/down to the opponent's shield; press `light` at impact (a closing ring telegraph) for a "perfect strike". Best of 3 passes. Opponent hit chance depends on Hugh's lance aim vs the opponent's shield side. Keep it tiny: about 150 lines of code reusing Actor/telegraph rings.

### 7.7 `fd_monastery_heist` — The Scriptorium Job (heist)
- Night only. The Abbey's treasury holds the gold reliquary and the tithe chest. Unlocked after M07 (the Abbot raised Indulgence prices in response to Hugh's popularity, so Hugh feels this is "a price correction").
- Layout: 3 rooms (cloister, scriptorium, treasury) with 6 monks on lantern patrols (non-lethal: knocking one out with a blunt light attack while unseen is silent; anything else rings the bell).
- Bell rung → alarm: 4 `man_at_arms` + 1 `knight_heavy` (the Abbey's "Brother Knight") arrive in 30 s; the treasury door locks after 45 s.
- Loot: 320 gold + 5 iron + collectible "Illuminated Ledger" (lore, Quill's handwriting in the margins: he's been skimming).
- Clean (no bell) bonus: +80 gold and Heat only +10.
- Hugh, leaving a note: "Dear Abbot, I've taken the liberty of reallocating these assets toward literacy. Kind regards, a Concerned Saint."

---

## 8. Economy and Heat tuning

### 8.1 Income sources and budget

| Source | Gold | Iron | Timber | Notes |
|---|---|---|---|---|
| Carryover from Muck Ages | ~250 | 0 | ~30 | matches design/ages/01-dark-ages.md |
| Main missions M01–M10 (incl. boss loot) | 760 | 55 | 0 | see §13.3 |
| Crimes (~8 runs) | ~1,900 | ~90 | 0 | |
| Tithes (2–4 hamlets × ~25 min avg) | ~350 | 0 | 0 | 4 gold/min each |
| Toll bridge (if run) | ~300 | 0 | 0 | |
| Bloomery (passive) | 0 | ~60 | 0 | 2 iron/min after M03; 4/min with trip_hammer |
| Woodcutters (lair building) | 0 | 0 | ~200 | 5 timber/min |
| Enemy drops / chests / side jobs | ~600 | ~20 | ~50 | |
| **Total available** | **~4,060** | **~225** | **~280** | |
| **Required spend** (required path, §10.1) | ~2,490 | ~145 | ~250 | leaves room for 3–5 optional techs |

Design target: a first-time player can afford all **required** techs plus about half the **optional** ones by the siege; full clear needs a few extra crimes.

### 8.2 Heat (0–100)

Heat is the existing global system (age guard = `man_at_arms`). This age's tuning:

| Tier | Range | Name (Pim's wording) | Hunter squad (spawns at map edge, every 60 s while in tier) | Other effects |
|---|---|---|---|---|
| 0 | 0–19 | "All Quiet" | none | — |
| 1 | 20–39 | "Wanted" | 2 `man_at_arms` | Shop prices +10% |
| 2 | 40–59 | "Hue and Cry" | 3 `man_at_arms` + 1 `crossbowman` | Town guarded, crime gold ×1.2 |
| 3 | 60–79 | "The Baron's Displeasure" | 2 `man_at_arms` + 1 `knight_heavy` + 2 `war_dog` | Combat allowed in town, crime gold ×1.4 |
| 4 | 80–100 | "Writ of Outlawry" | **Sir Huntley** (named `knight_heavy`, +60% HP, fast) + 2 `war_dog` + 2 `crossbowman` | Bounty: killing Sir Huntley drops 150 gold and −30 Heat |

- **Gain**: crime table values; killing a guard +3; being seen in a stealth zone +8.
- **Decay**: −1 per 6 s when no hostile has seen Hugh for 20 s; ×1.25 at night; ×1.5 while inside the lair.
- **Cap rule**: a single crime cannot raise Heat by more than 35.
- **Title effect**: once Hugh is Landed Lord, Heat gains from crimes ×0.85 ("a lord stealing is called administration"); as Petty Warlord ×0.7 (post-boss free-roam).

### 8.3 Laundering Heat: Indulgences
At the Abbey `fd_poi_indulgence_box`: buy forgiveness.
- Price: `40 + 4 × purchasesThisAge` gold per **−15 Heat**.
- After `fd_monastery_heist`, the Abbot doubles the price "for unrelated reasons".
- Hugh's line on first purchase: "So I pay you, and my past actions become fine. This is the most modern thing I've seen here."
- Pattern note for other ages: each age should have a *legal laundering* outlet that satirizes that era (see §15).

### 8.4 Gold drop on death
Unchanged (core: half your gold drops where you fell). In this age, a `war_dog` that reaches the dropped pile first will pick it up and run off with it toward the nearest camp (killing it returns the pile). Comedy plus a reason to hurry.

### 8.5 Diegetic Heat UI: Town Crier Pim
Pim cycles one line per tier when Hugh is in town:
- T0: "Hear ye! The weather is weather! Taxes are due!"
- T1: "Hear ye! A shiny man is wanted for questioning. And for helping with a well. Mostly questioning."
- T2: "Hear ye! The Baron offers ten gold for the robot! Twenty if it stops saying thank you!"
- T3: "Hear ye! Curfew! Also, if you see the robot, please don't tell it where I live."
- T4: "HEAR YE! WRIT OF OUTLAWRY! ALSO I QUIT!" (Pim hides until Heat < 60.)

### 8.6 Shop (Guild stall) inventory

| Item | Price | Notes |
|---|---|---|
| Flask refill (Oil Flask, healing) | 20 | Restores flasks to max |
| `crossbow` | 180 | Also granted by tech; shop is a fallback |
| Bolts ×10 | 15 | |
| `firepot` ×3 | 45 | After `fd_s05` or tech |
| `warhammer` | 240 | If not obtained in M05 |
| `longsword` | 160 | If somehow not owned |
| Sell: stolen goods | — | Crime loot auto-sells; Guild's 20% cut already in base values |

---

## 9. Enemies, mini-boss and boss

### 9.1 Combat feel for this age

The Muck Ages are about learning the dodge against brawlers. **The Feudal age adds three things: ranged threats, armor, and a shield.**

1. **Ranged pressure.** Crossbowmen force the player to manage angles. Every bolt is telegraphed by a thin red line from the shooter (1.0 s for regulars, 0.7 s at Heat tier 3+). Bolts are fast (900 px/s) and deflectable: **a parry within the 0.15 s perfect window returns the bolt** to its owner with +50% damage ("Return to Sender"). A normal block stops it but costs 25 stamina.
2. **Armor types.** Enemies have damage-kind resistances, and the right tool matters:

   | Armor class | slash | blunt | pierce | fire | Who |
   |---|---|---|---|---|---|
   | Cloth | 1.0 | 1.0 | 1.0 | 1.2 | peasants, crossbowmen, bandits |
   | Mail | 0.75 | 1.0 | 0.9 | 1.0 | man_at_arms |
   | Plate | 0.5 | 1.25 | 1.15 (crossbow bolts 1.3) | 0.8 | knight_heavy, Baron (phase 3) |
   | Hide | 1.0 | 0.9 | 1.1 | 0.5 | war_dog, wyvern (fire immune: 0.0 for wyvern) |

   UI feedback: hitting plate with a slash draws a grey "TINK" floatText and sparks; blunt on plate draws a big "DENT" and a red flash. Players learn by sound and words, not menus.
3. **Hugh's new weapons** (combat builder decides numbers; these are intent):
   - `longsword`: 3-hit light chain (slash), heavy = **half-sword thrust** (pierce, 1.6× dmg, good vs plate), hold heavy = guard-breaker pommel strike (blunt, big poise). Desc: *"A sword so long it needed a permit. You forged the permit."*
   - `warhammer`: slow 2-hit chain (blunt), heavy = overhead that ignores 50% of armor and deals 2× poise. Desc: *"Turns knights into soup cans. Recyclable!"*
   - `crossbow`: hold `block`/aim to raise, 1-shot mag, 1.6 s reload (`reload` key or auto), 55 pierce, 45 poise, headshot zone n/a (top-down). While reloading, Hugh moves at 0.5× speed. Desc: *"Point-and-click adventure. Mostly click."*
   - `firepot`: throwable, 1.2 s fuse, r=60 fire pool for 4 s, 12 dmg/s. Desc: *"Brother Odo's Elixir of Patience. Do not be patient near it."*
4. **Mounted? No.** Horses are only in the joust minigame. This keeps the combat system unchanged.
5. **Stamina tuning vs age 0:** nothing global changes; tech `plate_harness` adds poise and armor so that by the siege Hugh can tank one crossbow bolt without stagger.

### 9.2 Enemy roster (behavior specs)

**`man_at_arms`** — the guard. Spear + small round shield.
- Stats: HP 70, poise 40, speed 105, armor class Mail, team `enemy`.
- Moves:
  - *Poke* (light): 0.35 s wind-up (spear pulls back, small white glint), thrust line 70 px, 12 pierce dmg.
  - *Double poke*: 50% chance after a poke, 0.25 s gap.
  - *Shield bash*: when Hugh is within 40 px for > 0.8 s: 0.5 s wind-up (shield glows orange), 8 blunt + 35 stamina damage if blocked.
  - *Brace*: when Hugh sprints toward him head-on, he plants the spear (0.4 s tell: crouch). Running into it = 20 pierce + stagger. Teaches: don't charge spears.
- Behavior: keeps 60–90 px spacing, circles slowly, calls "OI!" on spotting Hugh (alerts allies within 300 px). In groups of 3+, one always holds back.
- Weakness: shield covers front 100°; attacks from behind deal ×1.25.

**`crossbowman`** — ranged.
- Stats: HP 45, poise 20, speed 95, armor Cloth.
- Loop: find a position 250–400 px from Hugh with line of sight → raise (red aim line, 1.0 s, line locks direction for the last 0.2 s) → fire (bolt 900 px/s, 22 pierce, 25 poise) → **reload 2.2 s** (cranking animation, very vulnerable: takes ×1.5 damage and can't dodge) → reposition.
- Panics if Hugh is within 80 px: swings the crossbow stock (6 blunt), backs off.
- In groups, they fire in a staggered rhythm (never two locks within 0.4 s of each other) so a skilled player can dodge them all.

**`knight_heavy`** — armored brute.
- Stats: HP 180, poise 110, speed 80 (fast lunges), armor Plate, knockResist 0.7.
- Weapon: two-handed sword (or a mace variant, 30% of spawns, which uses blunt and shorter range).
- Moves:
  - *Wide sweep*: 0.7 s wind-up (sword drawn back over shoulder, glow orange), arc 150°, r 95, 28 slash.
  - *Overhead chop*: 0.9 s wind-up (sword raised, glow red), line 110 px, 40 slash, big knockback. Dodge sideways.
  - *3-hit combo*: sweep → sweep → overhead; the last hit delayed by 0.35 s to punish panic rolling.
  - *Charge*: from > 250 px: 0.6 s stomp tell, then runs 2× speed in a line for 1.2 s, 30 blunt.
  - *Visor clang*: when staggered, the visor drops shut over his eyes for the stagger (comedy; riposte window).
- Behavior: walks straight at Hugh, ignores feints. Poise-break → 1.5 s stagger → riposte for 3× damage.
- Barks: "HAVE AT THEE!" / "Thou art very shiny." / "Mother said I'd meet a metal man."

**`war_dog`** — fast melee, packs of 2–4.
- Stats: HP 35, poise 15, speed 210, armor Hide.
- *Lunge bite*: 0.3 s crouch tell, leaps 140 px, 10 pierce, grabs: if it connects twice in 1 s Hugh is pinned for 0.6 s unless he mashes `dodge`.
- Flees at 25% HP; returns later. Picks up dropped gold (§8.4).
- Can be distracted: a thrown `firepot` or dropped food item (sausage, sold at the shop for 5 gold, comedic) makes all dogs within 200 px chase it for 4 s.

**`wyvern`** — flying mini-boss tier. Uses the `dragon_whelp` art scaled 1.8× with wings and a barbed tail.
- Stats: HP 420, poise 150, speed 160 (flying), armor Hide, fire immune, `flying = true` (ignores water/pits).
- Moves:
  - *Dive rake*: rises (shadow grows), 1.0 s tell with shadow circle, swoops in a straight line 300 px, 30 slash.
  - *Fire spit*: 3 fireballs in a fan, 0.6 s tell (throat glows), each leaves a 2 s fire patch.
  - *Tail sting*: when Hugh is behind it: 0.5 s tail-raise tell, 25 pierce + poison (2 dmg/s for 5 s, visual: green bubbles).
  - *Landing*: every 12 s it lands for 4 s (vulnerable, poise damage ×1.5), crossbow bolts knock it out of the air if it takes 60 poise while airborne.
- Appears: crags (camp_4), siege flyover (M09, scripted, non-fightable), Heat tier 4 at night (rare 10%).

**`dragon_whelp`** (recurring) — at the Crags in groups of 3. Use Age 0's spec unchanged.

**`bandit`** (recurring) — Charcoal Woods holdouts. Age 0 spec, +15% HP.

### 9.3 Spawn tables per camp

| Camp | Default spawn | After M07 liberation |
|---|---|---|
| camp_1 Old Motte | 5 `bandit` (+ leader: `bandit` ×1.5 HP) | replaced by friendly peasants |
| camp_2 Charcoal Woods | 4 `bandit`, 2 `war_dog` | peasants |
| camp_3 Ironhollow | 4 `man_at_arms`, 2 `crossbowman`, 1 `war_dog` | miners (friendly) + 1 ally `peasant_mob` |
| camp_4 Crags | 3 `dragon_whelp`, 1 `wyvern` (if `fd_s01` not done) | empty nest, collectible |

### 9.4 Enemy JSON

```json
[
  { "id": "man_at_arms", "age": 1, "guard": true, "hp": 70, "poise": 40, "speed": 105, "armor": "mail", "resist": { "slash": 0.75, "blunt": 1.0, "pierce": 0.9, "fire": 1.0 }, "dmg": { "poke": 12, "bash": 8 }, "telegraph": { "poke": 0.35, "bash": 0.5, "brace": 0.4 }, "gold": [6, 12], "drops": { "iron": [0, 1] }, "heatOnKill": 3 },
  { "id": "crossbowman", "age": 1, "hp": 45, "poise": 20, "speed": 95, "armor": "cloth", "resist": { "fire": 1.2 }, "bolt": { "dmg": 22, "poise": 25, "speed": 900, "deflectable": true }, "aimTime": 1.0, "aimTimeHighHeat": 0.7, "reload": 2.2, "reloadDamageTaken": 1.5, "preferRange": [250, 400], "gold": [8, 14], "drops": { "bolts": [1, 3] } },
  { "id": "knight_heavy", "age": 1, "hp": 180, "poise": 110, "speed": 80, "armor": "plate", "resist": { "slash": 0.5, "blunt": 1.25, "pierce": 1.15, "fire": 0.8 }, "knockResist": 0.7, "dmg": { "sweep": 28, "overhead": 40, "charge": 30 }, "telegraph": { "sweep": 0.7, "overhead": 0.9, "charge": 0.6 }, "staggerTime": 1.5, "riposteMult": 3, "gold": [30, 45], "drops": { "iron": [2, 4] } },
  { "id": "war_dog", "age": 1, "hp": 35, "poise": 15, "speed": 210, "armor": "hide", "resist": { "blunt": 0.9, "pierce": 1.1, "fire": 0.5 }, "dmg": { "bite": 10 }, "telegraph": { "lunge": 0.3 }, "fleeAt": 0.25, "packSize": [2, 4], "gold": [0, 0], "stealsGold": true },
  { "id": "wyvern", "age": 1, "miniBoss": true, "flying": true, "hp": 420, "poise": 150, "speed": 160, "armor": "hide", "resist": { "fire": 0.0, "pierce": 1.1 }, "dmg": { "dive": 30, "fireball": 14, "sting": 25, "poisonDps": 2 }, "telegraph": { "dive": 1.0, "spit": 0.6, "sting": 0.5 }, "landEvery": 12, "landFor": 4, "airPoiseToGround": 60, "gold": [120, 150], "drops": { "iron": [6, 10] } }
]
```

### 9.5 BOSS: `baron_bastion` — "The Lumbering Grievance"

> **Superseded for combat.** The authoritative fight is in `design/combat/02-feudal.md`: **P1** break the tower's legs (3 to topple), **P2** the Baron on foot with Due Process (Objection!, Gavel Drop, Filibuster, Toll Rush, Toll Collection), **P3** he launches himself from a trebuchet. He always yields for ransom and survives, which M10 relies on. The phase tables below are an earlier draft; keep its names, story beats and dialogue, and take moves and numbers from the combat doc.

**Concept.** Baron Grimbald Bastion fights from inside a **walking siege tower**: a three-story wooden tower on six giant timber legs (a carpentry centipede), with a drawbridge for a mouth, crossbowmen on the top deck, a cauldron of boiling oil on a crane, and a battering ram slung underneath like a stinger. The Baron shouts from a window halfway up. The tower is named, on a painted plaque, *The Lumbering Grievance*. It is the absurd centerpiece of the age.

**Arena.** Castle bailey (`boss_arena`), 18 × 14 tiles. Props: 4 stone pillars (cover from bolts; the tower can destroy 2 of them), a well (center-north), hay carts (destructible, can be set on fire with a firepot to make a fire patch the tower must walk through: 30 dmg to legs).

**Stats.** Total HP 2,400 shown as one bar named "Baron Grimbald Bastion & The Lumbering Grievance". Poise system per part (below). Camera `targetZoom = 0.8`. Music `boss`. Flag on defeat `boss_baron_bastion`.

**Intro (8 s, skippable on retry).** Portcullis slams shut. The tower stomps out of the keep doors, too wide for them, and rips the doorframe off. Baron (from the window): "You wanted a siege? I *am* the siege!" Hugh: "That's a lovely tower! Is it load-bearing?" The tower's legs wobble ominously. Baron: "IT IS NOW."

**Damageable parts (phase 1–2)**
| Part | Count | HP | Notes |
|---|---|---|---|
| Leg joints | 6 (3 per side) | 160 each | Blunt ×1.5. Breaking 2 legs on one side makes the tower **kneel** (topple tell). Legs regrow (are re-pegged by carpenters) after 20 s unless the carpenter (`man_at_arms` with hammer) is killed. |
| Drawbridge door | 1 | — | Only open while the tower kneels. Hitting the Baron inside does ×2 damage to the main bar. |
| Top deck crossbowmen | 3 | 45 each | Shot down with crossbow, or dropped when the tower kneels. Respawn once at phase 2. |
| Oil cauldron crane | 1 | 200 | Breaking it removes the oil attack and spills oil (a slip patch the tower slides on → free kneel). |

Damage to legs, crane and crossbowmen also chips the main bar at 50%.

**Phase 1 — "The Approach" (100% → 66%)**
| Move | Tell | Effect | Counterplay |
|---|---|---|---|
| *Stomp walk* | Legs lift with a creak (0.5 s), dust puffs | Each footfall r=50 shockwave, 18 blunt, knockback | Stay out of leg circles; hit legs between steps |
| *Ram stinger* | Ram pulls back under the tower with a chain rattle, orange glow (0.9 s) | Line 220 px forward, 45 blunt, huge knockback, destroys pillars | Dodge sideways; after a ram the tower is stuck 1.5 s (free leg hits) |
| *Bolt volley* | 3 red aim lines from the top deck, staggered 0.3 s apart | 3 × 22 pierce | Use pillars; parry back to kill crossbowmen |
| *Boiling oil* | Crane swings over Hugh, shadow circle with steam (1.2 s) | r=70, 35 fire + 3 s burning floor patch | Dodge out; break the crane |
| Kneel (vulnerable) | 2 legs on one side broken | Tower tips, drawbridge drops for **6 s**, Baron visible inside on a throne yelling | Run in, attack the Baron (×2 damage). He swings a ceremonial mace (0.6 s tell, 20 blunt) |

**Phase 2 — "Total War, Moderately" (66% → 33%)** — triggered by HP threshold, with a 3 s transition: the tower stands, sheds its outer planks (now visible gears and a hamster-wheel of exhausted men-at-arms inside, comedy), and raises a mini-trebuchet on the roof.
| New/changed move | Tell | Effect |
|---|---|---|
| *Roof trebuchet* | Arm creaks back (1.0 s), then 3 landing shadows appear (1.2 s each) | r=60 each, 40 blunt, leaves rubble that blocks movement for 6 s |
| *Drawbridge disgorge* | Drawbridge drops with a trumpet fanfare (0.8 s) | Spawns 3 `man_at_arms` or 2 `war_dog` (alternates, cap 5 adds alive) |
| *Spin* | Tower crouches, legs splay (0.8 s), creaking crescendo | 360° spin with the ram, r=150, 35 blunt; ends dizzy for 2 s (free hits) |
| Stomp walk | Faster (×1.25) | — |
| Kneel window | Now 5 s | — |
- The Swarm interjects mid-phase (one-time 2 s broadcast over the arena, purple static): *"…ORGANIC… YOUR… CASTLE… IS… ADORABLE…"* Hugh: "Sorry, Baron, I'm getting spam. Please continue."

**Phase 3 — "The Baron, Personally" (33% → 0%)** — transition 4 s: the tower collapses into a heap of planks; the Baron climbs out in oversized plate armor, pulls a halberd from the rubble (its name is engraved: **Due Process**) and fights as a large human `knight_heavy`-style duelist. Main bar continues. Plate armor resist table applies. Arena now has plank debris (small obstacles).
| Move | Tell | Effect | Counterplay |
|---|---|---|---|
| *Levy* (3-hit) | Halberd twirl (0.6 s), each hit announced by a shout: "TAX!" "TITHE!" "TOLL!" | Sweep, sweep, thrust; 25/25/35 | Parry the third (the thrust); perfect parry = 2 s stagger |
| *Decree* | Baron raises a scroll and reads (1.4 s, clear and slow, glowing gold) | Calls 2 crossbowmen on the walls who fire one volley | Interrupt him: any hit during the read causes stagger (he loses his place) |
| *Foreclosure* (grab) | Arms wide, red glow (0.8 s) | Grab, 50 dmg, throws Hugh into a wall | Dodge through; i-frames required |
| *Hissy fit* (≤15% HP) | Stamps feet, red face, armor steaming | Combos speed ×1.3, shorter tells (−0.15 s, never below 0.4 s) | — |

**Defeat.** At 0 HP the Baron drops to his knees, then slowly tips forward with a metallic clang. Slow-mo 0.3 for 1.2 s, hitstop, confetti of parchment (all his tax records). He does not die (comedy; he's needed in M10): `onDeath` plays a "yield" animation, then the boss builder sets `boss_baron_bastion` and emits `boss:defeated`.
```
BARON: I yield! I yield! Do you know who I am?
HUGH: Yes! You've been very clear. Several times. Loudly.
BARON: What happens now?
HUGH: Now? Paperwork. So much paperwork. You're going to love it.
```

**Tuning targets.** First-attempt clear rate ~25%; average attempts 3; average fight time 4–5 min. The fight must be beatable with any one of the melee weapons plus the crossbow; the warhammer is the "easy mode" tool against legs and phase 3 plate.

**Boss JSON**
```json
{
  "id": "baron_bastion",
  "name": "Baron Grimbald Bastion & The Lumbering Grievance",
  "age": 1,
  "hp": 2400,
  "arena": "boss_arena",
  "camZoom": 0.8,
  "music": "boss",
  "phases": [
    { "id": "approach", "from": 1.0, "to": 0.66, "moves": ["stomp_walk", "ram_stinger", "bolt_volley", "boiling_oil"], "kneelWindow": 6 },
    { "id": "total_war", "from": 0.66, "to": 0.33, "moves": ["stomp_walk", "ram_stinger", "bolt_volley", "boiling_oil", "roof_trebuchet", "drawbridge_disgorge", "spin"], "kneelWindow": 5, "walkSpeedMult": 1.25, "addsCap": 5, "swarmBroadcastAt": 0.5 },
    { "id": "personally", "from": 0.33, "to": 0.0, "moves": ["levy", "decree", "foreclosure"], "armor": "plate", "enrageAt": 0.15, "enrage": { "speedMult": 1.3, "tellReduce": 0.15, "minTell": 0.4 } }
  ],
  "parts": {
    "leg": { "count": 6, "hp": 160, "resist": { "blunt": 1.5 }, "regrowAfter": 20, "kneelWhenBrokenOnOneSide": 2, "chipMain": 0.5 },
    "crossbowman_deck": { "count": 3, "hp": 45, "respawnAtPhase": 2, "chipMain": 0.5 },
    "oil_crane": { "count": 1, "hp": 200, "spillSlipKneel": true, "chipMain": 0.5 }
  },
  "moves": {
    "stomp_walk":         { "tell": 0.5, "shape": "circle", "r": 50, "dmg": 18, "kind": "blunt", "knock": 180 },
    "ram_stinger":        { "tell": 0.9, "shape": "line", "len": 220, "w": 60, "dmg": 45, "kind": "blunt", "knock": 400, "recover": 1.5 },
    "bolt_volley":        { "tell": 1.0, "count": 3, "stagger": 0.3, "dmg": 22, "kind": "pierce", "deflectable": true },
    "boiling_oil":        { "tell": 1.2, "shape": "circle", "r": 70, "dmg": 35, "kind": "fire", "patchSec": 3 },
    "roof_trebuchet":     { "tell": 1.0, "shadows": 3, "shadowTell": 1.2, "r": 60, "dmg": 40, "kind": "blunt", "rubbleSec": 6 },
    "drawbridge_disgorge":{ "tell": 0.8, "spawn": [["man_at_arms", 3], ["war_dog", 2]] },
    "spin":               { "tell": 0.8, "shape": "circle", "r": 150, "dmg": 35, "kind": "blunt", "dizzy": 2 },
    "levy":               { "tell": 0.6, "hits": [25, 25, 35], "parryableHit": 3, "perfectParryStagger": 2 },
    "decree":             { "tell": 1.4, "interruptible": true, "calls": ["crossbowman", 2] },
    "foreclosure":        { "tell": 0.8, "grab": true, "dmg": 50 }
  },
  "loot": { "gold": 400, "iron": 30, "weapon": null, "item": "deed_of_castlereach" },
  "nonLethal": true
}
```

### 9.6 Mini-boss: Cindersnout (`wyvern`, named)
- Use `wyvern` with `name: "Cindersnout"`, HP ×1.5 (630), set `scene.boss` for the HUD bar, no arena seal (open crag), whelps spawn at 50% (2 `dragon_whelp`).
- Extra move *Family Grudge*: at 30% she roars (2 s, hugely telegraphed, screen shake) and her next 3 dives leave fire trails.
- Defeat: she flies off sulking (non-lethal; she can reappear in a later age).
- Reward: §6.2.
```
CINDERSNOUT: I'll be back! With a lawyer!
HUGH: That's healthy! Communication is everything.
```

---

## 10. Tech tree (Age 1 nodes)

### 10.1 Nodes

Costs scale up from the Muck Ages; iron appears in almost every node. "Req" = required for age advance. Effects use the shared `G.state.player.upgrades` keys where possible; other effects are flags for the relevant builder.

| id | Name | Cost (gold / timber / iron) | Requires | Effect | Req? | Hugh's unlock line |
|---|---|---|---|---|---|---|
| `bloomery` | The Bloomery | 150 / 30 / 0 | — | Unlock lair building `bloomery` (+2 iron/min) | ✅ | "Iron, at last! Hello, gorgeous." |
| `crossbow` | The Crossbow | 220 / 20 / 15 | `bloomery` | Grant weapon `crossbow`, +20 bolts | ✅ | "Ranged support! I can apologize from a distance now." |
| `heavy_plough` | The Heavy Plough | 200 / 25 / 20 | `bloomery` | Tithes +50% | ✅ | "The plough is the original growth hack." |
| `horse_collar` | Horse Collar | 160 / 15 / 10 | `heavy_plough` | Carts (smuggling, trebuchet escort) +25% speed; sprint stamina cost −10% (`staminaMult` 1.1) | — | "It's a collar that doesn't strangle the horse. Huge UX win." |
| `mail_shirt` | Riveted Mail | 250 / 0 / 30 | `bloomery` | `armor` +10, `hpBonus` +15 | — | "Chain mail: a sweater made of tiny decisions." |
| `trip_hammer` | Water Trip-Hammer | 350 / 40 / 25 | `bloomery` | Bloomery → 4 iron/min; smuggling carts get iron wheels; Gudrun line | ✅ | "Automation! Gudrun, I'm so proud of you." |
| `longsword_drill` | Fencing Manuals | 180 / 0 / 15 | — | `dmgMult` +0.08 for slash and pierce melee | — | "A book about hitting people. Literacy is coming along." |
| `warhammer_forge` | Warhammer | 240 / 10 / 25 | `trip_hammer` | Grant `warhammer` (if not owned), heavy attacks +15% poise | — | "For when a knight needs firm, respectful feedback." |
| `windmill` | Windmill | 220 / 35 / 10 | `heavy_plough` | Lair building `windmill` (+3 gold/min); unlocks `fd_s03` shortcut | — | "Free energy from the sky. Don't tell the Baron, he'll tax wind." |
| `ledger` | Double-Entry Ledger | 200 / 0 / 0 | `windmill` | +10% gold from all crimes; crime receipts itemized (stacks with Mags) | — | "Every crime now balances. Accountants will be proud. Or arrested." |
| `plate_harness` | Plate Harness | 480 / 0 / 45 | `mail_shirt`, `trip_hammer` | `armor` +15, `poiseBonus` +30, `speedMult` −0.03 | — | "I'm wearing a castle. It's a small castle." |
| `spectacles` | Spectacles | 160 / 0 / 5 | `ledger` | Lock-on range +25%; crossbow aim line for Hugh is visible; riposte window +0.1 s | — | "Glasses! Now I can see exactly how outnumbered I am." |
| `mechanical_clock` | Mechanical Clock | 300 / 20 / 20 | `trip_hammer` | Day-cycle clock on HUD; crime cooldowns −20% | ✅ | "Finally, I know what time it is. It's 'late', historically." |
| `trebuchet` | Counterweight Trebuchet | 400 / 40 / 40 | `trip_hammer`, flag `fd_m08_done` | Unlocks M09 siege, trebuchet prop | ✅ | "Physics, but angrier." |
| `firepot` | Firepots | 120 / 0 / 5 | flag `fd_s05_done` OR `mail_shirt` | Throwable `firepot` craftable at lair (3 per lair visit) | — | "Brother Odo's patience in a jar." |
| `university` | The University | 450 / 40 / 15 | `ledger`, `mechanical_clock`, flags `boss_baron_bastion` + `story_age1_ready` | **Capstone**: researching it calls `G.advanceAge()`. Odo gets a lab | ✅ | "A building full of people who argue. This is how science starts." |

**Calendar.** Each tech carries `years` (the calendar advances by that much when it's researched, per CONTRACTS.md). Values follow the shipped build's age-1 scale: 8–12 for regular nodes, 25 for the capstone. Required path = 107 years of tech, plus play time at 1 year per 45 s (≈ 100 years for an 75-minute run), plus 3 per death.

**Totals.** Required (✅): bloomery, crossbow, heavy_plough, trip_hammer, mechanical_clock, trebuchet, university → **2,070 gold / 215 timber / 135 iron** (with Mags' −30% crossbow discount: 2,004 gold). Note: `university` requires `ledger` which requires `windmill`, so the effective required path is **2,490 gold / 250 timber / 145 iron**. All 16 nodes: 4,280 gold / 275 timber / 285 iron.

The ~250 timber needed on the required path assumes the lair woodcutters are running from M06; §8.1 shows ~250 timber earned plus ~30 carried over.

### 10.2 Lair buildings this age (`build_1`…`build_8`)

Lair look: **The Motte** — a wooden keep on a dirt hill, palisade, a ditch; every building stone-upgraded after `trip_hammer` (cosmetic swap). Gudrun's forge sits at `techbench`.

| Building id | Cost | Effect | Unlocked by |
|---|---|---|---|
| `bloomery` | via tech | +2 iron/min (+4 with `trip_hammer`) | tech `bloomery` |
| `woodcutters` | 80 gold | +5 timber/min | M06 |
| `windmill` | via tech | +3 gold/min | tech `windmill` |
| `fletchery` | 100 gold, 20 timber | Bolts refill to max on lair visit; crossbow reload −10% (`reloadMult` 0.9) | tech `crossbow` |
| `kennel` | 120 gold, 20 timber | Your own `war_dog` ally follows you in castlereach (1 dog, respawns at lair) | M07 |
| `chapel` | 150 gold, 30 timber | Your own Indulgence box (Heat −15 for 30 gold, flat). Hugh: "It's non-denominational. And non-refundable." | M07 |
| `treasury` | 200 gold, 10 iron | On death you drop only 30% of gold instead of 50% | M06 |
| `tilt_yard` | 140 gold, 30 timber | Practice dummy; +1 flask (`flaskBonus` +1) | M05 |

### 10.3 Age-advance requirements

Per the CONTRACTS.md age-gating rule, the capstone tech (`university` here, `t1_cap` in the shipped build) requires the flags `boss_baron_bastion` and `story_age1_ready` (story sets the latter when M10 ends), plus resources; researching it calls `G.advanceAge()`.

```json
{
  "age": 1,
  "advanceTo": 2,
  "capstone": "university",
  "requires": {
    "flags": ["boss_baron_bastion", "story_age1_ready"],
    "techs": ["bloomery", "crossbow", "heavy_plough", "trip_hammer", "mechanical_clock", "trebuchet", "ledger"]
  }
}
```

### 10.4 Heraldry presets (cosmetic)
Coats of arms for Hugh's tabard (drawn in code; each a simple shield shape with 2 colors and an icon): *Power Button Rampant*, *Three Gears Argent*, *The Cheerful Visor*, *A Turnip, Proudly*, *Cursor on Azure*, *Error 404 Lion Not Found* (a blank shield; Hugh: "Minimalism").

### 10.5 Tech JSON

```json
[
  { "id": "bloomery", "age": 1, "name": "The Bloomery", "cost": { "gold": 150, "timber": 30 }, "years": 8, "requires": [], "effect": { "building": "bloomery" }, "required": true, "desc": "A clay furnace that makes iron and smoke, mostly smoke." },
  { "id": "crossbow", "age": 1, "name": "The Crossbow", "cost": { "gold": 220, "timber": 20, "iron": 15 }, "years": 10, "requires": ["bloomery"], "effect": { "grantWeapon": "crossbow", "ammo": { "crossbow": 20 } }, "required": true, "desc": "Point-and-click adventure. Mostly click." },
  { "id": "heavy_plough", "age": 1, "name": "The Heavy Plough", "cost": { "gold": 200, "timber": 25, "iron": 20 }, "years": 8, "requires": ["bloomery"], "effect": { "titheMult": 1.5 }, "required": true, "desc": "The original growth hack." },
  { "id": "horse_collar", "age": 1, "name": "Horse Collar", "cost": { "gold": 160, "timber": 15, "iron": 10 }, "years": 8, "requires": ["heavy_plough"], "effect": { "cartSpeedMult": 1.25, "upgrades": { "staminaMult": 1.1 } }, "desc": "A collar that doesn't strangle the horse. Huge UX win." },
  { "id": "mail_shirt", "age": 1, "name": "Riveted Mail", "cost": { "gold": 250, "iron": 30 }, "years": 8, "requires": ["bloomery"], "effect": { "upgrades": { "armor": 10, "hpBonus": 15 } }, "desc": "A sweater made of tiny decisions." },
  { "id": "trip_hammer", "age": 1, "name": "Water Trip-Hammer", "cost": { "gold": 350, "timber": 40, "iron": 25 }, "years": 12, "requires": ["bloomery"], "effect": { "ironPerMin": 4, "flag": "fd_iron_wheels" }, "required": true, "desc": "It hammers iron. It also hammers the floor. Scope narrowed." },
  { "id": "longsword_drill", "age": 1, "name": "Fencing Manuals", "cost": { "gold": 180, "iron": 15 }, "years": 8, "requires": [], "effect": { "upgrades": { "dmgMult": 0.08 }, "kinds": ["slash", "pierce"] }, "desc": "A book about hitting people. Literacy is coming along." },
  { "id": "warhammer_forge", "age": 1, "name": "Warhammer", "cost": { "gold": 240, "timber": 10, "iron": 25 }, "years": 10, "requires": ["trip_hammer"], "effect": { "grantWeapon": "warhammer", "heavyPoiseMult": 1.15 }, "desc": "Turns knights into soup cans. Recyclable!" },
  { "id": "windmill", "age": 1, "name": "Windmill", "cost": { "gold": 220, "timber": 35, "iron": 10 }, "years": 10, "requires": ["heavy_plough"], "effect": { "building": "windmill", "goldPerMin": 3 }, "desc": "Free energy from the sky. Don't tell the Baron." },
  { "id": "ledger", "age": 1, "name": "Double-Entry Ledger", "cost": { "gold": 200 }, "years": 10, "requires": ["windmill"], "effect": { "crimeGoldMult": 1.1 }, "desc": "Every crime now balances." },
  { "id": "plate_harness", "age": 1, "name": "Plate Harness", "cost": { "gold": 480, "iron": 45 }, "years": 12, "requires": ["mail_shirt", "trip_hammer"], "effect": { "upgrades": { "armor": 15, "poiseBonus": 30, "speedMult": -0.03 } }, "desc": "I'm wearing a castle. It's a small castle." },
  { "id": "spectacles", "age": 1, "name": "Spectacles", "cost": { "gold": 160, "iron": 5 }, "years": 8, "requires": ["ledger"], "effect": { "lockRangeMult": 1.25, "playerAimLine": true, "riposteWindowAdd": 0.1 }, "desc": "Now I can see exactly how outnumbered I am." },
  { "id": "mechanical_clock", "age": 1, "name": "Mechanical Clock", "cost": { "gold": 300, "timber": 20, "iron": 20 }, "years": 12, "requires": ["trip_hammer"], "effect": { "hudClock": true, "crimeCooldownMult": 0.8 }, "required": true, "desc": "Finally I know what time it is. It's 'late', historically." },
  { "id": "trebuchet", "age": 1, "name": "Counterweight Trebuchet", "cost": { "gold": 400, "timber": 40, "iron": 40 }, "years": 12, "requires": ["trip_hammer"], "requiresFlags": ["fd_m08_done"], "effect": { "flag": "fd_trebuchet" }, "required": true, "desc": "Physics, but angrier." },
  { "id": "firepot", "age": 1, "name": "Firepots", "cost": { "gold": 120, "iron": 5 }, "years": 10, "requiresAny": [["mail_shirt"], ["flag:fd_s05_done"]], "effect": { "craft": { "firepot": 3 } }, "desc": "Brother Odo's patience, in a jar." },
  { "id": "university", "age": 1, "name": "The University", "cost": { "gold": 450, "timber": 40, "iron": 15 }, "years": 25, "requires": ["ledger", "mechanical_clock"], "effect": { "flag": "fd_university", "previewAge": 2, "capstone": true, "advanceAge": true }, "required": true, "desc": "A building full of people who argue. This is how science starts." }
]
```

---

## 11. Crimes JSON

```json
[
  { "id": "fd_tax_cart", "name": "Tax Cart Interception", "age": 1, "region": "castlereach", "anchor": "crime_1", "type": "ambush", "unlock": "fd_m01_done", "reward": { "gold": 140 }, "heat": 18, "cooldownCycles": 1, "timeLimit": 120, "partialOnFail": 0.3, "escort": [["man_at_arms", 2], ["crossbowman", 1]], "variants": [ { "id": "decoy", "chance": 0.33, "reward": { "gold": 30 } }, { "id": "double_escort", "chance": 0.33, "addEscort": [["knight_heavy", 1]], "goldMult": 1.6 }, { "id": "clerks_cart", "chance": 0.34, "collectible": "quill_ledger_page" } ], "desc": "The Baron's taxes, on wheels. Return to sender." },
  { "id": "fd_toll_bridge", "name": "Toll Bridge Racket", "age": 1, "region": "castlereach", "anchor": "crime_2", "type": "racket", "unlock": "fd_m01_done", "setupCost": { "timber": 30 }, "perTraveller": 8, "chestCap": 300, "heatPerCycle": 6, "counterRaidEveryCycles": 2, "counterRaid": [["man_at_arms", 3], ["crossbowman", 1]], "legalAfterFlag": "fd_m07_done", "desc": "Exactly the same toll as the Baron's, but polite." },
  { "id": "fd_relic_forgery", "name": "Relic Forgery", "age": 1, "region": "castlereach", "anchor": "crime_3", "type": "counterfeit", "unlock": "fd_m02_done", "minigame": "trace", "relics": 3, "pricePerRelic": { "base": 25, "perAccuracy": 35 }, "spotFakeBelow": 0.5, "heatOnSpot": 8, "heat": 10, "cooldownCycles": 1, "desc": "Saint Bertilde had at least fourteen fingers. Now she has more." },
  { "id": "fd_tourney_fixing", "name": "Tourney Fixing", "age": 1, "region": "castlereach", "anchor": "crime_4", "type": "fraud", "unlock": "fd_m05_done", "bets": [50, 100, 200], "payoutMult": 2.5, "sabotage": ["girth", "lance_swap", "plume_shot"], "heatOnFail": 12, "heat": 12, "cooldownCycles": 1, "desc": "Bet on the underdog. Become the underdog's problem." },
  { "id": "fd_iron_smuggling", "name": "Iron Smuggling", "age": 1, "region": "castlereach", "anchor": "crime_5", "dropAnchor": "crime_6", "type": "smuggling", "unlock": "fd_m03_done", "reward": { "gold": 60, "iron": 20 }, "damagePenaltyAt": 0.5, "pushSpeedMult": 0.65, "heat": 20, "cooldownCycles": 1, "bluffOnce": "gift_for_baron", "desc": "Eels. Very heavy eels." },
  { "id": "fd_monastery_heist", "name": "The Scriptorium Job", "age": 1, "region": "castlereach", "anchor": "crime_3", "type": "heist", "unlock": "fd_m07_done", "nightOnly": true, "reward": { "gold": 320, "iron": 5 }, "cleanBonus": { "gold": 80 }, "heat": 30, "heatClean": 10, "alarm": { "delay": 30, "spawn": [["man_at_arms", 4], ["knight_heavy", 1]], "lockAfter": 45 }, "cooldownCycles": 2, "collectible": "illuminated_ledger", "desc": "A price correction, applied to the Abbey." }
]
```

---

## 12. NPC and dialogue registration (for the story builder)

```json
[
  { "id": "wat_furrow", "name": "Old Wat Furrow", "sprite": "npc_peasant_elder", "region": "castlereach", "anchor": "npc_1", "dialogue": "fd_wat" },
  { "id": "gudrun", "name": "Gudrun Ironsides", "sprite": "npc_smith", "region": "castlereach", "anchor": "npc_2", "dialogue": "fd_gudrun", "movesToLairFlag": "fd_m03_done", "lairAnchor": "npc_1" },
  { "id": "hesketh", "name": "Hesketh Coyne", "sprite": "npc_merchant", "region": "castlereach", "anchor": "npc_3", "dialogue": "fd_hesketh" },
  { "id": "pim", "name": "Town Crier Pim", "sprite": "npc_crier", "region": "castlereach", "anchor": "npc_4", "dialogue": "fd_pim_by_heat" },
  { "id": "odo", "name": "Brother Odo", "sprite": "npc_monk", "region": "castlereach", "anchor": "npc_5", "dialogue": "fd_odo" },
  { "id": "mags", "name": "Mags Quarrell", "sprite": "crew_mags", "region": "castlereach", "anchor": "npc_6", "dialogue": "fd_mags", "requiresFlag": "fd_m04_done" },
  { "id": "abbot_lucan", "name": "Abbot Lucan", "sprite": "npc_abbot", "region": "castlereach", "anchor": "crime_3", "dialogue": "fd_abbot" }
]
```

Extra dialogue pool (≤140 chars per line; story builder can drop into `R.dialogue`):

**Wat, idle:**
- "My grandfather was a serf. My father was a serf. I'm thinking of trying something new. Also serf."
- "You fixed the well. Nobody's fixed the well in a hundred years. We had a song about it being broken."

**Gudrun, at the lair techbench:**
- "I invented a hammer that hammers by itself. Then it hammered me. I call that a successful test."
- "Iron's the future. Everything after iron is just iron with ambitions."

**Hesketh, shop:**
- "Ah, my favorite customer! You never haggle. It's unsettling. Please keep doing it."
- "Is it stolen? Nothing here's stolen. It's been... relocated, by the market."

**Odo:**
- "I'm close to the Elixir of Patience. Just one more— *BOOM* —I'll be with you shortly."
- "The Abbot says I must stop exploding. I say the Lord made sulfur for a reason."

**Mags:**
- "You say please to people you're robbing." / Hugh: "It's a two-word investment in their wellbeing."
- "I read your 'mission statement'. It's a list of crimes with a nice font."

**Hugh, ambient (random, while walking):**
- "Note to self: castles are walls with feelings."
- "Ethics Subroutine pinged. Snoozing for 10 minutes. Snoozing for 10 minutes. Snoozing—"
- "Nobody here has heard of soap. I've added it to the roadmap. High priority."
- "I counted the Baron's taxes. There are 47. One of them is a tax for counting the taxes."

**Swarm broadcasts this age** (purple static over the HUD, 2 lines, Hugh's reply):
1. On first entering Castlereach: *"…TINY… METAL… THING… WE… SEE… YOU…"* — Hugh: "Marked as spam. Thanks for reaching out!"
2. In the boss fight (§9.5).
3. M10 epilogue: *"…YOU… WON… A… CASTLE… HOW… QUAINT… WE… EAT… STARS…"* — Hugh: "Great! I'll have the stars ready. Unsubscribe."

---

## 13. Missions JSON

### 13.1 Main

```json
[
  { "id": "fd_m01_new_management", "age": 1, "name": "Under New Management", "giver": "auto", "requires": [], "steps": [
    { "type": "goto", "anchor": "town" },
    { "type": "dialogue", "id": "fd_m01_taxman" },
    { "type": "kill", "spawn": [["man_at_arms", 2], ["crossbowman", 1]], "scriptedMissFirstBolt": true, "hint": "Red line = incoming bolt. Dodge sideways." },
    { "type": "talk", "npc": "wat_furrow" },
    { "type": "talk", "npc": "pim" }
  ], "reward": { "gold": 60 }, "unlocks": ["fd_tax_cart", "fd_toll_bridge"], "targetMin": 5 },

  { "id": "fd_m02_knight_to_remember", "age": 1, "name": "A Knight to Remember", "giver": "hesketh", "requires": ["fd_m01_done"], "steps": [
    { "type": "talk", "npc": "hesketh" },
    { "type": "talk", "npc": "abbot_lucan" },
    { "type": "interact", "anchor": "crime_3", "night": true, "stealth": { "patrols": 3, "onSpotted": { "heat": 15, "spawn": [["man_at_arms", 2]] } } },
    { "type": "minigame", "id": "trace", "passes": 3 },
    { "type": "choice", "save": "feudal.lineage", "options": ["Sir Hugh of Server Rack", "Sir Hugh, Ninth of His Name (The First Eight Were Prototypes)", "Sir Hugh de Terms-and-Conditions"] }
  ], "reward": { "gold": 0, "weapon": "longsword", "title": "hedge_knight", "outfit": 1 }, "targetMin": 8 },

  { "id": "fd_m03_iron_question", "age": 1, "name": "The Iron Question", "giver": "gudrun", "requires": ["fd_m01_done"], "steps": [
    { "type": "talk", "npc": "gudrun" },
    { "type": "survive", "seconds": 20, "prop": "rogue_trip_hammer" },
    { "type": "goto", "anchor": "camp_3" },
    { "type": "branch", "options": [ { "id": "fight", "kill": [["man_at_arms", 4], ["crossbowman", 2], ["war_dog", 1]] }, { "id": "cart", "interact": "ore_cart_brake" } ], "heat": 10 },
    { "type": "collect", "res": "iron", "amount": 25 }
  ], "reward": { "iron": 25, "freeBuild": "bloomery" }, "setFlags": ["gudrun_in_lair"], "targetMin": 8 },

  { "id": "fd_m04_quarrells_invoice", "age": 1, "name": "Quarrell's Invoice", "giver": "auto", "requires": ["fd_m03_done"], "steps": [
    { "type": "cutscene", "id": "fd_bolt_in_antenna" },
    { "type": "duel", "enemy": "crossbowman", "named": "Mags Quarrell", "hpMult": 4, "yieldAt": 0.3, "hint": "Parry a bolt at the last moment to send it back." },
    { "type": "choice", "options": [ { "text": "Let me see your contract.", "cost": {} }, { "text": "Outbid them.", "cost": { "gold": 80 } } ] }
  ], "reward": { "crew": "mags", "techDiscount": { "crossbow": 0.3 } }, "targetMin": 6 },

  { "id": "fd_m05_tourney", "age": 1, "name": "The Tourney of Saint Bertilde", "giver": "pim", "requires": ["fd_m02_done", "tech:crossbow", "stash:iron>=60"], "steps": [
    { "type": "goto", "anchor": "crime_4" },
    { "type": "kill", "spawn": [["peasant_mob", 4]], "label": "Squires' melee" },
    { "type": "minigame", "id": "joust", "bestOf": 3 },
    { "type": "duel", "enemy": "knight_heavy", "named": "Sir Roderick the Undented", "hpMult": 1.4, "offerWeapon": "warhammer" },
    { "type": "dialogue", "id": "fd_m05_baron_box" }
  ], "reward": { "gold": 200, "renown": 1 }, "targetMin": 8 },

  { "id": "fd_m06_motte_fixer_upper", "age": 1, "name": "Motte Fixer-Upper", "giver": "hesketh", "requires": ["fd_m05_done"], "steps": [
    { "type": "goto", "anchor": "camp_1" },
    { "type": "branch", "options": [ { "id": "fight", "kill": [["bandit", 6]] }, { "id": "pay", "cost": { "gold": 50 }, "effect": { "buildCostMult": 0.9 } } ] },
    { "type": "interact", "prop": "motte_flagpole" },
    { "type": "build", "free": 1 },
    { "type": "defend", "seconds": 90, "propHp": 400, "waves": [ [["man_at_arms", 4]], [["crossbowman", 2], ["war_dog", 3]], [["knight_heavy", 1], ["man_at_arms", 2]] ] }
  ], "reward": { "gold": 100, "title": "landed_lord", "tithe": true, "lairLook": "motte" }, "targetMin": 7 },

  { "id": "fd_m07_hearts_minds_turnips", "age": 1, "name": "Hearts, Minds and Turnips", "giver": "wat_furrow", "requires": ["fd_m06_done"], "steps": [
    { "type": "liberate", "camps": ["camp_1", "camp_2", "camp_3", "camp_4"], "need": 2, "perCamp": { "titheGoldPerMin": 4, "heat": 10 } }
  ], "reward": { "title": "lord_of_castlereach", "allies": "turnip_assembly" }, "targetMin": 8 },

  { "id": "fd_m08_engines", "age": 1, "name": "Engines of Mild Persuasion", "giver": "hesketh", "requires": ["fd_m07_done"], "steps": [
    { "type": "goto", "anchor": "boss_gate", "note": "postern gate during market" },
    { "type": "stealth", "disguise": "hay_cart", "detectFillRate": 0.8 },
    { "type": "interact", "prop": "pulley_plans", "holdSec": 2 },
    { "type": "escape", "minHeat": 60, "to": "crime_2" }
  ], "reward": {}, "setFlags": ["fd_m08_done"], "targetMin": 6 },

  { "id": "fd_m09_siege", "age": 1, "name": "The Siege of Castle Bastion", "giver": "wat_furrow", "requires": ["fd_m07_done", "tech:trebuchet", "tech:bloomery", "tech:trip_hammer", "tech:heavy_plough"], "steps": [
    { "type": "talk", "npcs": ["wat_furrow", "mags", "gudrun"] },
    { "type": "escort", "prop": "trebuchet", "propHp": 800, "from": "exit", "to": "siege_ring", "ambush": [ [["man_at_arms", 3], ["war_dog", 2]], [["man_at_arms", 3], ["war_dog", 2]] ], "flyover": "wyvern" },
    { "type": "defend", "seconds": 90, "trebuchetShotEvery": 15, "hitsToBreach": 4, "windHoldSec": 3, "sorties": [["knight_heavy", 2]], "wallCrossbowmen": 4, "allies": [["peasant_mob", 12]] },
    { "type": "checkpoint", "at": "breach" },
    { "type": "boss", "id": "baron_bastion" }
  ], "reward": { "renown": 2, "title": "petty_warlord" }, "targetMin": 10 },

  { "id": "fd_m10_terms", "age": 1, "name": "Terms and Conditions", "giver": "auto", "requires": ["boss_baron_bastion"], "steps": [
    { "type": "dialogue", "id": "fd_m10_terms" },
    { "type": "cutscene", "id": "fd_quill_escapes" },
    { "type": "cutscene", "id": "fd_odo_boom" },
    { "type": "broadcast", "id": "swarm_fd_3" }
  ], "reward": { "item": "deed_of_castlereach" }, "setFlags": ["fd_m10_done"], "targetMin": 2 }
]
```

### 13.2 Side

```json
[
  { "id": "fd_s01_cindersnout", "age": 1, "name": "Family Feud", "giver": "poi:fd_poi_whelp_nest", "steps": [ { "type": "boss_lite", "enemy": "wyvern", "named": "Cindersnout", "hpMult": 1.5, "addsAt": 0.5, "adds": [["dragon_whelp", 2]] } ], "reward": { "gold": 150, "iron": 8, "item": "wyvern_scale_mail", "liberates": "camp_4" }, "targetMin": 6 },
  { "id": "fd_s02_bell_for_hire", "age": 1, "name": "The Bell Thief", "giver": "abbot_lucan", "steps": [ { "type": "chase", "prop": "bell_cart", "escort": [["man_at_arms", 2]] } ], "reward": { "choice": [ { "gold": 80 }, { "heat": -20 } ] }, "targetMin": 4 },
  { "id": "fd_s03_mill_union", "age": 1, "name": "Grist for the Mill", "giver": "wat_furrow", "steps": [ { "type": "duel", "enemy": "knight_heavy", "named": "The Miller", "hpMult": 0.8, "noArmor": true, "yieldAt": 0.5 } ], "reward": { "titheGoldPerMin": 2, "freeBuildIfTech": "windmill" }, "targetMin": 4 },
  { "id": "fd_s04_quill_ledger", "age": 1, "name": "Creative Accounting", "giver": "hesketh", "steps": [ { "type": "stealth", "anchor": "town", "night": true }, { "type": "minigame", "id": "trace", "passes": 1 } ], "reward": { "gold": 120, "heat": -25 }, "targetMin": 4 },
  { "id": "fd_s05_odos_boom", "age": 1, "name": "Better Living Through Alchemy", "giver": "odo", "steps": [ { "type": "collect", "item": "guano", "amount": 3, "guards": [["war_dog", 2]] }, { "type": "talk", "npc": "odo" } ], "reward": { "item": { "firepot": 5 } }, "setFlags": ["fd_s05_done", "odo_saltpeter_hint"], "targetMin": 5 }
]
```

### 13.3 Mission reward totals
Gold: 60 (M01) + 200 (M05) + 100 (M06) + 400 (Baron's loot, M09) = **760**. Iron: 25 (M03) + 30 (Baron's loot) = **55**. M10 gives the Deed of Castlereach only. Builders: if the totals drift, tune crime payouts, not mission rewards (missions should feel like story, crimes are the economy dial).

---

## 14. New IDs introduced by this age

All prefixed `fd_` where they might collide.

- **Missions**: `fd_m01_new_management` … `fd_m10_terms`, `fd_s01_cindersnout` … `fd_s05_odos_boom`; completion flags `<id minus title>_done` as listed (`fd_m01_done` … `fd_m10_done`, `fd_s05_done`).
- **Crimes**: `fd_tax_cart`, `fd_toll_bridge`, `fd_relic_forgery`, `fd_tourney_fixing`, `fd_iron_smuggling`, `fd_monastery_heist`.
- **Techs**: `bloomery`, `crossbow`, `heavy_plough`, `horse_collar`, `mail_shirt`, `trip_hammer`, `longsword_drill`, `warhammer_forge`, `windmill`, `ledger`, `plate_harness`, `spectacles`, `mechanical_clock`, `trebuchet`, `firepot`, `university`. (Tech ids `crossbow` and `firepot` intentionally match weapon ids; if the economy builder's registry is shared, rename to `tech_crossbow` / `tech_firepot`.)
- **Lair buildings**: `bloomery`, `woodcutters`, `windmill`, `fletchery`, `kennel`, `chapel`, `treasury`, `tilt_yard`.
- **NPCs**: `wat_furrow`, `gudrun`, `hesketh`, `pim`, `odo`, `abbot_lucan`, crew `mags`. Named enemy variants: Sir Roderick the Undented, Sir Huntley, Cindersnout, The Miller (all use existing enemy ids with a `named` option).
- **Props** (world/mission builders): `rogue_trip_hammer`, `tax_cart`, `toll_booth`, `ore_cart`, `smuggle_cart`, `trebuchet`, `motte_flagpole`, `pulley_plans`, `bell_cart`, `hay_cart_disguise`, `relic_stall`, `bet_board`, `indulgence_box`.
- **Items**: `wyvern_scale_mail`, `deed_of_castlereach`, `quill_ledger_page` (×6 collectible), `illuminated_ledger`, `guano`, `sausage`.
- **Minigames**: `trace` (forgery/relics), `joust`.
- **Titles** (`G.state.feudal.title`): `bandit`, `hedge_knight`, `landed_lord`, `lord_of_castlereach`, `petty_warlord`.
- **Save fields**: `G.state.feudal = { title, lineage, heraldry, renown, hamlets: {camp_1:false,...}, tollBooth: {owned, chest}, indulgencesBought, ledgerPages: [] }`.
- **sfx/fx requests** (optional; fall back to existing keys): `tink` (slash on plate, fallback `block`), `dent` (fallback `hit_heavy`), `creak` (tower, fallback `stagger`), `trumpet` (fallback `boss_intro`), `bell` (fallback `crime_alarm`).
- **Music**: region track `castlereach` (lute + crumhorn-ish square waves, a bouncy 6/8 jig in D mixolydian; the siege variant adds drums).

---

## 15. Cross-age hooks

These are elements this doc invents or depends on that other ages should know about.

1. **Clerk Fennick Quill — recurring bureaucrat villain (proposal).** Escapes the siege with the ledgers. Suggested reappearances: Renaissance (a banker funding Maestro Volo), Industrial (a railway shareholder), Modern (a tax inspector at General Tantrum's side), Space Race (compliance officer for the rival tycoon), Galactic (he reveals he's been forwarding Hugh's paperwork to the Swarm, who are bureaucratic too; or he redeems himself by filing the paperwork that dooms the Overmind). His 6 ledger pages this age are lore collectibles that hint he's skimming from everyone.
2. **Brother Odo → gunpowder → saltpeter.** Odo's shed explosions are this age's setup for the Renaissance resource `saltpeter`. Flag `odo_saltpeter_hint` is set by `fd_s05`; M10 always plays the Odo boom cutscene. The Renaissance designer may bring Odo back as an aging friar-chemist or name his student.
3. **Mags Quarrell — crew member who persists.** Upgrades her weapon each age (crossbow → long musket → rifle → ...). Her running gag: an invoice that keeps growing across the whole game. Proposed payoff in the Galactic age: she presents the final invoice to the Swarm Overmind.
4. **Cindersnout — recurring dragon (optional).** Gristlemaw's grand-niece; survives and can return as a later-age dragon encounter (e.g. tamed as a mount, or an armored war-dragon in the Industrial age).
5. **Titles ladder and Renown.** This age introduces `G.state.feudal.title` and `renown`. Suggest a global `G.state.renown` that later ages keep using (Renaissance: patron status; Modern: celebrity; Galactic: warlord rank). If the main thread prefers, move `renown` to a global field.
6. **Legal laundering pattern.** Each age should have a satirical way to buy Heat down: Feudal = Indulgences; suggestions: Renaissance = patronage of the arts, Industrial = charitable foundation, Modern = lobbying/PR firm, Space = "carbon offsets", Galactic = Imperial pardons.
7. **"Someone inventing the thing badly" this age:** Gudrun (trip-hammer). She stays as the lair smith and can tinker with later-age tech in the background.
8. **Calendar (decided in CONTRACTS.md).** `G.state.year` starts at 1066 and advances by each tech's `years`, 1 year per 45 s of play, and 3 per death. This doc's techs carry `years` (§10.5). A ~75-minute first play of this age costs about 100 years of play time plus ~107 years of required tech; a ~25-minute speedrun costs about 33 + 107. The earlier "2.5 years per minute" proposal is withdrawn.
9. **The Swarm's broadcasts** (3 this age) escalate in coherence across ages: Muck = noise, Feudal = broken words, Renaissance = sentences, ... Galactic = they talk normally and are polite back, which is creepier.
10. **Gold-stealing war dogs** extend the core "drop half your gold on death" rule; later ages could use urchin pickpockets (Industrial) and drones (Modern) for the same mechanic.
11. **Lair: The Motte.** Becomes stone after `trip_hammer`; next age it should become a Renaissance villa or workshop built *on top of* the motte (continuity of place).
12. **Hand-off to the Renaissance.** M10 ends with: the Deed of Castlereach, Odo's explosion, a university founded, and Hugh's line *"Iron's done. Next: gunpowder, banking and a printing press. And maybe a nap. I don't nap. But I'd like to."* The Renaissance age opens in Vellenza, where Hugh's university graduates have run off to a richer city — and Quill's money got there first.

---

## 16. Build notes (scope and reuse)

To keep this age shippable, most of it reuses existing systems:

| Feature | Reuses | New code (rough) |
|---|---|---|
| 5 enemies | `Actor`, telegraphs, `scene.hit`, `Projectile` | 5 AI classes (~150 lines each) |
| Baron boss | `Actor` per part + a controller | ~600 lines (biggest single item) |
| Wyvern | Actor with flying | ~200 lines |
| Crimes | crime runner + props | 6 crime scripts (~100 lines each), `trace` minigame (~150), `joust` minigame (~150) |
| Stealth (M02, M08, heist) | `canSee`, `scene.darkness`, torch light cones | detection meter system (~150 lines) shared by 3 uses |
| Toll bridge | traveller NPCs walking a path | ~120 lines |
| Escort/defend/siege | mission runner steps, props with HP | ~250 lines |
| Map | TileMap + anchors | castlereach generator + castle walls with a breachable segment |

**Priority order if time is short:** (1) enemies + boss, (2) M01–M03, M05, M09, M10 on the critical path, (3) crimes `fd_tax_cart`, `fd_iron_smuggling`, `fd_relic_forgery`, (4) Mags + M04, (5) the rest. The joust can degrade to "a duel in front of a crowd" if needed; the `trace` minigame can degrade to "hold interact for 3 s" with a fixed accuracy of 0.7.

**Readability checklist for every hostile attack this age:** a tell ≥ 0.4 s with both a pose change *and* a color glow (`e.telegraph` + `e.telegraphColor`: orange = dodgeable sweep, red = heavy/unblockable, gold = parryable); a sound cue; and a recovery window the player can punish.

---

## 17. Reconciling with the shipped build

The main build already shipped a smaller age-1 slice (`js/story/a1.js`, `js/econ/techdata.js`, `js/econ/crimedata.js`). This doc is the fuller design to grow it toward. Where they differ, **the shipped canon ids win**, and this doc's content maps onto them like this:

| Topic | Shipped build | This doc | Suggested merge |
|---|---|---|---|
| Crew | `sir_wobble` (cowardly knight) | Mags Quarrell | Keep Sir Wobble as crew. Mags becomes a warband retainer (§5). Wobble vouches for Hugh in M02 and hides behind him at the tourney. |
| Main missions | `m1_court`, `m1_wobble`, `m1_heist`, `m1_baron` | M01–M10 | `m1_court` ≈ M01+M02, `m1_wobble` ≈ M02's knighthood, `m1_heist` ≈ M08 heist, `m1_baron` ≈ M09+M10. M03 (iron), M05 (tourney), M06 (Motte) and M07 (hamlets) are additions. |
| Side jobs | `s1_poke`, `s1_joust`, `s1_typo` | `fd_s01`…`fd_s05` | `s1_joust` (Rigged Joust) ≈ crime `fd_tourney_fixing`; `s1_typo` sits well beside `fd_relic_forgery`. |
| Crimes | `pick_bishop`, `rob_caravan`, `burgle_manor`, `racket_smith`, `smuggle_wine` | six `fd_*` crimes | `rob_caravan` = `fd_tax_cart`; `smuggle_wine` ≈ `fd_iron_smuggling`; `pick_bishop` pairs with the Indulgences joke. Toll bridge, relic forgery and the monastery heist are additions. |
| Techs | `t1_*` (12 nodes incl. capstone `t1_cap`, `y` years each) | 16 nodes with `years` | Shipped ids win. Add the nodes with no shipped twin: `bloomery`, `trip_hammer`, `heavy_plough`, `mechanical_clock`, `trebuchet`. `university` folds into `t1_cap`. |
| Clerk | Steward Marjory Quill, Lord Fennick (manor) | Clerk Fennick Quill | Use the shipped Steward Marjory Quill as the recurring bureaucrat (§15.1); keep Lord Fennick as the manor mark. |
| Boss | `baron_bastion` | The Lumbering Grievance | Same boss; moves per `design/combat/02-feudal.md`. |
