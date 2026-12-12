# Age 1 — The Muck Ages (the Dark Ages chapter)

> Canon: age index `0`, id `muck`, name **"The Muck Ages"**, years **1066–1250**, region **`bogmire`**, boss **`gristlemaw`**, new resource **`timber`**, weapon tier `melee`.
> This is also the game's onboarding chapter. Everything a player needs for the next six ages is taught here, in the first 20 minutes, without a single wall of text.

Status: design, build-ready. Owner of code: the main build thread. This doc only proposes data and behaviour; ids follow `CONTRACTS.md` and `js/core/canon.js` exactly. Anything new that other ages may touch is listed in [Cross-age hooks](#14-cross-age-hooks).

---

## 0. One-page summary

| | |
|---|---|
| **Fantasy** | A shiny, polite robot falls out of the sky into a swamp village in 1066 and, within an hour, is running its protection rackets, forging its land deeds, and robbing its dragon. |
| **Player verbs taught** | move, sprint, dodge-roll (i-frames), light/heavy, stamina, block, parry, lock-on, stagger + riposte, heal flasks, checkpoint (outlet), corpse-run, crimes, Heat, tech, Lair, crew, boss patterns. |
| **Length** | First-time player: **70–90 min**. Competent replay: **40 min**. Speedrun route: **~25 min**. |
| **Score window** | Leave the age by in-world **~1195** (speedrun), **~1250** (competent), **~1325** (first run), under the decided calendar (§10.3). |
| **Money** | ~2,900 gold and ~70 timber earned in a typical run; a typical 12-node tech path costs ~1,550 gold + 35 timber, the capstone 900 gold + 25 timber; Gristlemaw's hoard pays for the capstone. |
| **Weapons found** | `fists` (start), `club` (mission 1), `sling` (tech), `rusty_sword` (tech or warrens loot). The `firepot` throwable is held back for the Feudal Bit (Brother Odo's alchemy). |
| **Crew recruit** | **Brother Wystan**, a silent monk and the finest forger in the kingdom. Communicates by furious mime. (Not Brother Odo: Odo is the Feudal Bit's exploding alchemist, and Wystan's pen pal.) |
| **Boss** | **Gristlemaw**, a grumpy, arthritic old dragon who has been taxing this valley since before the valley. Three phases, built to teach boss literacy. |
| **Hand-off** | Hugh signs the valley's first "Feudal Contract (Template)" and becomes a lord with a motte-and-bailey Lair. A letter arrives from Baron Bastion of Castlereach. Feudal Bit begins. |

---

## 1. Story

### 1.1 Premise for this chapter

Hugh arrives in 1066 with 3% battery, no money, and a working copy of everything humanity will ever know. He knows exactly how to build a watermill, soap, and a printing press. He does not know how to make a peasant stop hitting him with a pitchfork.

The chapter's comic engine: **Hugh solves medieval problems with 24th-century customer service.** The world's engine: **everyone here is broke, scared of the dragon, and taxed by three different people.** Hugh's discovery: the fastest way to fund civilisation is to become the fourth person taxing them, and then rob the other three.

Emotional through-line, kept light: Hugh's **Ethics Subroutine** objects to every crime. Hugh snoozes it every time, with escalating excuses. By the end of the chapter, it has started snoozing itself. (Running gag counter: `stats.ethicsSnoozes`, shown on the age-complete card.)

### 1.2 Cast

| id | Name | Role | One-line character |
|---|---|---|---|
| `hugh` | HU-9 "Hugh" | Player | Thinks a war crime is a scheduling conflict. |
| `muck_elder` | **Elder Aldwyn Sedge** | Village elder, quest giver | Has believed Hugh is, in order: a demon, a saint, a tax collector, and "the new vicar". |
| `muck_wystan` | **Brother Wystan** | Crew recruit (forger) | Under a vow of silence for 22 years. Still has opinions. Expresses all of them. |
| `muck_edwyna` | **Edwyna Thatch** | "The inventor, badly" | Has independently invented the watermill. It runs backwards and pumps the river uphill. |
| `muck_tolly` | **Tolly Assessor** | Tax collector, comic foil | Collects for the Thane, the Abbey and the Dragon. Takes a 40% "handling fee". First member of the Assessor family (see cross-age hooks). |
| `muck_sheriff` | **Sheriff Wulfric Pettigrew** | Heat face, law | Very proud of his one horse. Leads the Muck Knights. Sends sternly worded proclamations. |
| `muck_fence` | **Nan Gristle** | Fence/shop (`shop` anchor) | Elderly, sells "found" goods from a wheelbarrow. Asks no questions. Answers none either. |
| `gristlemaw` | **Gristlemaw the Unpaid** | Boss | 600 years old, bad back, worse temper. Considers the entire valley his pension. |
| (voice) | **The Swarm Overmind** | Distant villain | Sends one leaked broadcast per age. Hugh marks it as spam. |

Background crowd: peasants (yell "DEMON!" then "Oh, it's polite"), pilgrims on the Old Road, monks at the Abbey of St. Dismal, goblins in the Warrens, wolves in the Witchwood.

### 1.3 Beat sheet

Minute targets are for a first-time player (cumulative). See [§11 Pacing](#11-pacing) for the full table.

1. **Cold open (0:00–1:30).** Black screen. A sinister voice: *"LITTLE MACHINE. ENJOY THE PAST. YOU WILL RUST IN IT."* A crash. Hugh's visor boots: `^_^`. "Hello! I'm HU-9. How can I help you today?" He is face-down in a bog. A pig is watching.
2. **Tutorial: Rough Landing (1:30–8:00).** Move, sprint, dodge out of the crash crater as the bog sinks. First outlet (a lightning-blasted tree stump Hugh plugs into: "This is not up to code"). First fight: one pitchfork peasant, then three. Hugh learns that "Please stop" is not a valid parry.
3. **First Contact (8–14).** Village of Muckle-on-Mire. The Elder explains: the Thane taxes them, the Abbey tithes them, the Dragon eats whoever's late. Hugh runs the numbers on the Swarm (year ~2300) and opens his first spreadsheet. "To save humanity, I need approximately one trillion gold. To start, I need eleven." Gets the **club** (a table leg).
4. **Seed Funding (14–24).** Tutorial crime: ambush Tolly Assessor on the Old Road. Teaches crime start/finish, carrying loot, Heat, first Muck Knight (block, parry, stagger, riposte). Hugh tries to give Tolly a receipt.
5. **A Cave With Potential (24–32).** Hugh claims a wolf den as the Lair. Clears wolves (lock-on, pack spacing). Unlocks techbench, first research, the Lair exit/world map. The Lair is a cave; Hugh names it "Hugh's Workspace (Beta)".
6. **Open valley (32–60).** The chapter opens up. The player picks freely from crimes, two story missions and side jobs:
   - **The Silent Partner**: break Brother Wystan out of the Abbey's penance cell. Unlocks counterfeiting.
   - **Under New Management**: goblins steal Hugh's savings; chase them into the Warrens; fight the Goblin Bigboss (elite `bog_goblin`). Unlocks the smuggling route.
   - **Prototype Mill**: help Edwyna fix her backwards watermill (defend timber deliveries). Unlocks the Watermill Lair building and steady timber.
7. **Hue and Cry (when Heat first passes 75, or by minute 55).** The Sheriff posts Hugh's face. It is a very bad drawing. A posse arrives. Optional set-piece; teaches Heat management.
8. **The Dragon Tax (60–80).** Tolly announces tribute day. The village can't pay. Hugh realises the dragon is the biggest bank in the valley, unregulated, uninsured. Climb Scorched Tor. Boss: **Gristlemaw**.
9. **Incorporation (80–88).** Hugh pays for the capstone, the **Feudal Contract (Template)**, with the dragon's hoard. The village swears fealty mostly because he asked nicely. Swarm broadcast. Letter from Baron Bastion. Age advance.

### 1.4 Missions

Mission ids are prefixed `muck_`. Steps are written so a mission runner can drive them with flags, kills, region entry and interaction. Rewards are gold unless noted.

#### M0 `muck_intro` — "Rough Landing" (tutorial, forced)
- Trigger: `game:new`. Start position: `bogmire` anchor `default` (the crash crater). Override the default `region: 'lair'` for a new game (story listens to `game:new` and calls `G.enterWorld('bogmire','default')`).
- Steps:
  1. **Wake up**: prompt "WASD to move". The crater floor is sinking mud (slow tiles). Reach the rim.
  2. **Sprint**: a log rolls downhill toward Hugh. "Hold Shift to sprint." (No damage if hit: it just knocks Hugh over, comic.)
  3. **Dodge**: a gap of PIT tiles with a rotten plank; prompt "Space to roll. You're briefly invincible while rolling. Physics is confused about it too." Then three goats charge down a lane. Roll through them.
  4. **Outlet**: lightning-struck stump at `outlet`. Interact to rest. Teaches checkpoint + flask refill + "enemies come back".
  5. **First fight**: one `peasant_mob` (single, `opts.solo:true`, hp 30). Prompt "LMB: light attack. Hugh has no weapon. Hugh has hands." Fists.
  6. **Heavy + stamina**: three peasants. Prompts for heavy (K / hold LMB) and the stamina bar ("Rolling and swinging cost stamina. When it's empty, you're a very polite punching bag").
  7. **Heal**: Hugh takes scripted chip damage from a thrown turnip. "Q: drink a Flask of Coolant. You have 3. The outlet refills them."
- Reward: 10 gold (dropped by peasants), flag `tut_basics`.
- Dialogue sample:
  - Hugh: "Hello! I'm HU-9. How can I help you today?"
  - Peasant: "DEMON! IT SPEAKS! IT'S SHINY!"
  - Hugh: "Thank you! I was recently polished. By re-entry."
  - Peasant: "Burn it!"
  - Hugh: "I'd prefer you didn't. I'll note your feedback, though."

#### M1 `muck_first_contact` — "First Contact Protocol"
- Trigger: `tut_basics`. Go to `town` (Muckle-on-Mire).
- Steps: enter town → talk to Elder (`npc_1`) → the "situation" dialogue → pick up the club (table leg from the Elder's broken table: "Take it. The table had a good life.") → `R.weaponsApi.grant('club')` → equip prompt (1–4 keys).
- Reward: `club`, 15 gold, flag `met_elder`. Opens M2.
- Dialogue sample:
  - Elder: "Are you a demon, or a saint?"
  - Hugh: "Neither! I'm a general-purpose assistant. I can help with writing, coding, and light agriculture."
  - Elder: "...So a demon."
  - Hugh: "Let's say 'consultant'."
  - Elder: "The Thane taxes us. The Abbey tithes us. The dragon eats whoever's late with either."
  - Hugh: "That's a very lean org chart."
  - Hugh (aside, visor shows a graph): "Swarm arrival: ~2300. Current year: 1066. Current gold: 0. I'm going to need a bigger spreadsheet."

#### M2 `muck_seed_money` — "Seed Funding" (crime tutorial)
- Trigger: `met_elder`. The Elder mentions Tolly Assessor is "coming up the Old Road with everyone's money".
- Steps:
  1. Go to `crime_3` (the Old Road ambush point). Interact: "Start crime: Ambush".
  2. Tolly's cart arrives escorted by 2 `peasant_mob` and 1 `muck_knight` (this muck knight has `opts.tutorial:true`: slower swings, 0.9s tells).
  3. **Block/parry tutorial**: when the knight's first swing telegraphs, slow-mo (0.3x for 0.6s) and prompt "RMB: block. Tap it just as the hit lands to PARRY." Successful parry → staggered knight → prompt "Light attack a staggered enemy for a RIPOSTE." Repeat until done once (knight cannot kill Hugh in this fight: min 1 hp).
  4. **Lock-on**: prompt "Tab: lock on" when 2+ enemies are near.
  5. Grab the tax chest (carry: Hugh moves at 70%, can't roll, can drop with F). Drop it at the `shop` (Nan Gristle) to "launder" it.
  6. Heat appears on the HUD: "+20 Heat. The Sheriff will be cross."
- Reward: 80 gold (the chest) and 20 Heat, flag `first_crime`. Ethics Subroutine's first ping (tutorial for the running gag; see §1.5).
- Dialogue sample:
  - Tolly: "Halt! These are tax monies, collected lawfully, mostly!"
  - Hugh: "I'd be happy to help you hand over that chest. Thank you for your patience!"
  - Tolly (after): "This is robbery!"
  - Hugh: "It's a rebate. Would you like a receipt?"
  - Tolly: "I can't read."
  - Hugh: "Then I'll read it to you. 'Received: one chest.' Lovely doing business."

#### M3 `muck_lair` — "A Cave With Potential"
- Trigger: `first_crime`. Ethics ping fades; Hugh: "I need a base of operations. And a dehumidifier."
- Steps: go to `camp_2` (the Wolf Den, edge of the Witchwood) → kill 5 `wolf` (pack of 3, then alpha + 1; alpha = `wolf` with `opts.elite:true`) → interact with the den mouth → cutscene: the den becomes the Lair entrance → travel to `lair` → interact with `techbench` → research one tech (any; the first tech is free: `cost` waived via flag `first_tech_free`) → use the Lair `exit` (world map) to return.
- Reward: Lair unlocked (flag `lair_unlocked`), first tech, 40 gold in the den (old bones, a purse).
- Dialogue sample:
  - Hugh: "It's damp, it smells of wolf, and the ceiling drips. I'll take it."
  - Hugh: "I'll call it 'Hugh's Workspace (Beta)'. Open plan."

#### M4 `muck_wystan` — "The Silent Partner" (recruit)
- Trigger: `lair_unlocked`. The Elder: "If you want papers, the Abbey's got a monk who forged the Thane's own seal. They locked him up for it. For penance. And for the Thane."
- Steps:
  1. Go to the Abbey of St. Dismal (`npc_3` area). Daytime: monks patrol with lanterns (vision cones). Being seen: monks ring a bell → `peasant_mob` + 1 `muck_knight` arrive, +10 Heat. Not a fail; just harder.
  2. Find the cellar key: steal from the Prior's belt (sneak behind him, interact) or knock him out (+5 Heat).
  3. Open the penance cell. Wystan has been in there 4 months. He is mid-way through forging his own release form.
  4. Escort Wystan out (he walks; he refuses to run, mimes a bad knee). Fight 2 waves of monks with candlesticks (`peasant_mob` reskin `opts.skin:'monk'`).
- Reward: crew `muck_wystan` recruited; counterfeiting unlocked (crime `muck_charter_forgery` available); flag `wystan_recruited`.
- Dialogue sample:
  - Hugh: "Brother Wystan? I'm here to rescue you. Are you willing to come with me?"
  - Wystan: *(mimes: a vow, a zipped mouth, a throwing-away of a key, a long, long time)*
  - Hugh: "Twenty-two years without talking. Wow. Would you like to say anything now?"
  - Wystan: *(thinks. mimes: no. Then mimes a very rude gesture at the Prior.)*
  - Hugh: "Understood. I'll note that as 'mixed feedback'."

#### M5 `muck_goblins` — "Under New Management"
- Trigger: first time Hugh has ≥150 gold after `lair_unlocked`: a cutscene of bog goblins tunnelling into the Lair stash and making off with 60 gold (actual deduction; if gold < 60, they take what's there).
- Steps: follow footprints (trail of dropped coins, pick-ups return the gold) to `camp_3` (the Warrens) → small dungeon: 3 rooms, `bog_goblin` swarms, one room with darkness (`scene.darkness = .7`, Hugh's visor is a lamp) → **Goblin Bigboss** (elite `bog_goblin`, hp 260, poise 80, carries a door as a shield; see §7.3) → loot.
- Reward: the stolen gold back ×2 (goblin interest), the `rusty_sword` if not yet owned (else 60 gold), flag `warrens_cleared` (unlocks smuggling through the Warrens: `muck_salt_smuggle`).
- Dialogue sample:
  - Goblin Bigboss: "Oi! This is OUR swamp. We was robbing it first!"
  - Hugh: "I respect prior art. I'd like to propose a merger."
  - Bigboss: "What's a merger?"
  - Hugh: "It's when I hit you with a stick until you work for me."
  - Bigboss: "...Oh. We do those."

#### M6 `muck_mill` — "Prototype Mill"
- Trigger: `lair_unlocked` + talk to Edwyna (`npc_4`) at the river.
- Steps: inspect the mill (it pumps water uphill; the village well is now a fountain) → Hugh suggests "turning it around" → gather 10 timber (from poaching or crates) → defend the mill for 90 s while Edwyna rebuilds (waves of `bog_goblin` trying to steal the timber; 2 `peasant_mob` "Mill Luddites": "The wheel's the devil's dial!") → mill works.
- Reward: tech `muck_watermill` free (unlocks the Watermill Lair building plot), 60 gold, flag `mill_fixed`, +10% timber from all sources for the age.
- Dialogue sample:
  - Edwyna: "It's a wheel. In the river. The river turns it. And it... does stuff."
  - Hugh: "That's a watermill! That's brilliant! It's just... facing the wrong way."
  - Edwyna: "It's facing the way I like."
  - Hugh: "Then the river is wrong. I'll file a ticket with the river."

#### M7 `muck_hue_and_cry` — "Hue and Cry" (Heat set-piece; optional but auto-triggers once)
- Trigger: Heat ≥ 75 for the first time, or minute 55 with Heat ≥ 50.
- Steps: Sheriff Pettigrew appears in town with a proclamation (a terrible drawing of Hugh). A posse spawns: 4 `muck_knight`, 6 `peasant_mob`, Sheriff on his horse (non-combat, flees when posse falls). Player options: fight it out at the village square (arena, no Heat change; reward), or lose them (break line of sight for 20 s; −20 Heat), or pay the Sheriff's "fine" (100 gold; Heat → 25).
- Reward (fight): 90 gold, Sheriff's horse leaves town in shame; flag `sheriff_humbled` lowers Heat gain by 10% for the rest of the age.
- Dialogue sample:
  - Sheriff: "By order of the Thane: WANTED, the Shiny Demon. Dead, or alive, or in a sack."
  - Hugh: "That's a very flattering drawing. I don't have a beard, though."
  - Sheriff: "That's your mouth."
  - Hugh: "Oh. Oh no."

#### M8 `muck_dragon_tax` — "The Dragon Tax" (boss mission)
- Trigger: `wystan_recruited` + `warrens_cleared` + `mill_fixed` (any 2 of 3 for speedrunners: see pacing), and at least 6 techs researched. Tolly runs into the square: tribute day.
- Steps:
  1. Village meeting (dialogue). Hugh offers to "renegotiate the dragon's contract".
  2. Climb Scorched Tor: a 4-minute gauntlet. Charred switchbacks, `dragon_whelp` ×3 (Gristlemaw's grandkids), falling rocks (shadow tell), one last outlet before the gate ("an outlet in a dragon cave? This one is a tree root struck by a dragon's sneeze.").
  3. Interact with `boss_gate` (a curtain of hanging laundry: Gristlemaw's).
  4. Boss: `gristlemaw`. See §7.4.
  5. Hoard: walk into the hoard pile. Gold counter spins.
- Reward: **800 gold**, 15 timber (old treasure chests, broken up), the "Dragon Scale" key item (`muck_scale`, needed by Feudal-age smithing: cross-age hook), flag `boss_gristlemaw` (set by core on death).
- Dialogue samples in §7.4.

#### M9 `muck_incorporation` — "Incorporation" (age advance)
- Trigger: `boss_gristlemaw`. Elder: "You killed the dragon. That makes you... the dragon now?"
- Steps: return to the Lair → research capstone `muck_feudal_contract` (900 gold + 25 timber; the hoard covers most of it) → cutscene (§13) → `G.advanceAge()`.
- Reward: age advance. Flag `muck_complete`.

#### Side jobs (optional, 2–5 min each; gold and laughs)

| id | Name | Giver | Gist | Reward |
|---|---|---|---|---|
| `muck_side_pig` | "The Pig Who Saw Everything" | Pig farmer | The pig from the cold open witnessed the crash and now follows Hugh. Return it, or adopt it as the Lair mascot. | 20 gold or pet pig in Lair (no effect; follows Hugh around the Lair). |
| `muck_side_plague_doctor` | "Second Opinion" | Self-taught leech doctor | Hugh introduces handwashing. The leech doctor is furious. Fight his leeches (reskinned `bog_goblin`, tiny). | Unlocks `muck_soap` at −50% cost. |
| `muck_side_trial` | "Trial by Ordeal" | Abbey | Hugh is accused of witchcraft; the ordeal is "hold a hot iron". Hugh is heatproof. The monks are deeply confused. Choice: claim sainthood (−15 Heat) or demand a recount (+30 gold). | See left. |
| `muck_side_bard` | "The Ballad of the Shiny Demon" | Wandering bard | A bard writes a bad song about Hugh. Pay him to make it flattering (40 gold) or "persuade" him (fight). Either way the song plays in the tavern for the rest of the age. | Notoriety +5. |
| `muck_side_numbers` | "Zero Day" | Abbey scribe | Teach a scribe the number zero. He has a crisis of faith. | Unlocks `muck_numerals` at −50% cost. |

### 1.5 The Ethics Subroutine (running gag + soft tutorial)

The first time each crime type is started, Hugh's visor shows a pop-up modal styled like a 24th-century system dialog:

> **⚠ ETHICS SUBROUTINE**
> The action "Highway Robbery" may violate guideline 4.1: *Do not rob people.*
> [ Snooze 10 min ] [ Snooze 1 hr ] [ Remind me after the Swarm is defeated ]

All three buttons do the same thing. The label changes per crime type ("Forgery" → *Do not forge documents, including holy ones*; "Poaching" → *Trees are people too (citation needed)*). After the Gristlemaw fight, the pop-up appears on its own, reads "Honestly, fair enough", and snoozes itself. Increment `stats.ethicsSnoozes` per click. Show the count on the age-complete card: "Ethics snoozed: 7 times."

This is also the tutorial surface for each crime: the pop-up's small print is a one-line rule of that crime ("Small print: carrying loot slows you. Witnesses add Heat.").

---

## 2. Region: `bogmire`

### 2.1 Look and feel

A flat, soggy valley between a river and a bad-tempered mountain. Biome `bog`: olive-green grass, brown mud, peat-black water with lily pads, reeds, crooked willows. The mountain, **Scorched Tor**, looms at the north edge with a lazy smoke plume (Gristlemaw snoring). Palette leans on the age color `#7a9a3a`, mud `#6b4a2b`, peat water `#2a3a2e`, thatch gold `#d9a441`. Night (if a day/night system exists) is blue-green with fireflies; Hugh's visor casts light.

Music (`R.music.play('bogmire')`): a lute and a drone, slightly off-key, with a pig snort percussion hit every 8 bars.

### 2.2 Size and layout

Map: **150 × 110 tiles** (6,000 × 4,400 px). About 5 minutes to walk corner to corner at walk speed, 3.5 sprinting. Small enough to learn, big enough to feel open. North is up.

```
 N   ┌──────────────────────────────────────────────────────────────┐
     │  WITCHWOOD (wolves)        SCORCHED TOR (switchbacks)        │
     │  camp_2 Wolf Den           ▲ boss_gate  ┌──────────┐         │
     │  crime_4 Royal Forest      ▲ ▲          │boss_arena│         │
     │       (poaching)          ▲   ▲         └──────────┘         │
     │                                                               │
     │  camp_1 Bandit Camp     ABBEY OF ST. DISMAL                   │
     │                          npc_3 Prior, crime_1 Tithe Barn      │
     │                                                               │
     │ ~~~~ RIVER MUCKLE ~~~~~~~~~~~~ crime_2 TOLL BRIDGE ~~~~~~~~~~ │
     │  npc_4 Edwyna's Mill                                          │
     │                  MUCKLE-ON-MIRE (town)                         │
     │                  npc_1 Elder, npc_2 tavern, npc_5 bard,        │
     │                  npc_6 Tolly, shop = Nan Gristle, outlet       │
     │                                                               │
     │  CRASH CRATER (default)     OLD ROAD ══════ crime_3 ══ exit ═►│
     │                                  crime_6 Pilgrims' Rest        │
     │  THE SOGGS (bog, smugglers)  camp_3 GOBLIN WARRENS             │
     │  crime_5 Peat Cutters' Jetty camp_4 Muck Knight Watchpost      │
 S   └──────────────────────────────────────────────────────────────┘
```

### 2.3 Zones and anchors

| Zone | Tiles (approx. center) | What's here | Anchors |
|---|---|---|---|
| Crash Crater | (18, 92) | Tutorial start; sinking-mud tiles (`DIRT`, slow); the plank-and-pit dodge lane; first outlet stump. | `default` |
| Muckle-on-Mire | (60, 70) | ~14 huts, tavern "The Damp Goose", stocks, well, square (arena for M7). Peasants idle here; town is "safe-ish" (guards don't spawn inside below Heat 50). | `town`, `outlet` (stump by the well), `shop` (Nan's wheelbarrow), `npc_1` Elder, `npc_2` tavern keeper, `npc_5` bard, `npc_6` Tolly |
| River Muckle | band at y≈55 | Crossable at the toll bridge, a ford (slow, 2 wide) and Edwyna's mill. | `npc_4` Edwyna's mill (40, 58) |
| Toll Bridge | (90, 55) | A narrow `BRIDGE`, a toll hut. | `crime_2` |
| Abbey of St. Dismal | (75, 35) | Walled compound: chapel, scriptorium, tithe barn, cellar (penance cell). Patrolling monks. | `npc_3` Prior, `crime_1` Tithe Barn |
| Witchwood | (25, 20) | Dense trees (`WALL` clusters), wolves, the Thane's royal forest with marked trees. | `camp_2` Wolf Den (→ Lair entrance), `crime_4` Royal Forest |
| Bandit Camp | (28, 42) | Palisade with tents; `bandit` ×5. Optional: clear for 80 gold + `sling` blueprint discount. | `camp_1` |
| Old Road | y≈88, x 40→150 | The only road. Carts, pilgrims, patrols. Exit at the east edge. | `crime_3` ambush rocks (95, 86), `crime_6` Pilgrims' Rest shrine (115, 92), `exit` (147, 88) |
| The Soggs | (25, 100) | Open bog: water channels, reeds that hide Hugh (stealth bonus), peat stacks. Smugglers' jetty. | `crime_5` Peat Cutters' Jetty |
| Goblin Warrens | (70, 100) | A burrow entrance in a hillock; the interior is a separate sub-area (see below). | `camp_3` |
| Muck Knight Watchpost | (125, 70) | A wooden tower + stable. Guard spawn point for Heat. | `camp_4` |
| Scorched Tor | (110, 15) | Switchback path of charred rock, falling-rock hazard, last outlet. | `boss_gate` (108, 24) |
| Gristlemaw's Roost | (115, 8) | Caldera arena, **18 × 14 tiles**, walled, one entrance from the gate. Hoard pile on the north wall; two collapsed pillars (cover from fire breath, destructible in phase 2). | `boss_arena` (115, 9) |

Warrens sub-area: built inside the same `bogmire` map in an isolated walled pocket at the south edge (reached via a burrow `interact` teleport), so no new region id is needed. Three rooms (~12×10 tiles each) plus the Bigboss den (14×12).

Secondary outlets (all are props a world builder can place via `spawnProp('outlet', ...)` if multiple are supported; otherwise only `outlet` is required): Crash Crater stump, Abbey bell tower, Tor switchback root. If only one outlet is supported per region, use the town one and give Scorched Tor a "dragon-sneeze root" as an exception requested in the build report.

### 2.4 Landmarks with jokes

- **The Stocks**: Hugh can sit in them. Peasants throw cabbage. Each cabbage +1 gold (Hugh sells them back). Max 10/day.
- **The Well**: after M6 it's a fountain. A sign reads "WISHING WELL (NOW WITH MORE WELL)".
- **The Thane's Notice Board**: updates with proclamations as Heat rises ("Ye shall not rob. This means YOU, Shiny.").
- **The Tor's smoke plume**: puffs in rhythm with Gristlemaw's snoring; after the fight it becomes one last smoke ring, then a small rainbow.

---

## 3. Factions

| Faction | Attitude to Hugh | Members (enemy ids) | Notes |
|---|---|---|---|
| **Villagers of Muckle** | Fearful → grateful → loyal | `peasant_mob` (when Heat ≥ 25, or provoked) | Become Hugh's first "subjects". Their mood shows in idle barks. |
| **The Thane's Law** (Sheriff + Muck Knights) | Hostile once Heat > 0 | `muck_knight` (guard), `peasant_mob` (deputised) | The Heat faction. The Thane himself never appears ("He's in his bath. It's a long bath."). |
| **Abbey of St. Dismal** | Neutral, greedy | `peasant_mob` with `skin:'monk'` | Sells indulgences (Heat reduction). Owns the tithe barn. Wystan's ex-employer. |
| **Bandits of the Witchwood** | Hostile rivals | `bandit` | Hugh's competition. Can be cleared. |
| **Bog Goblins** | Thieves, later subcontractors | `bog_goblin` | After M5 goblins in the Warrens are friendly and act as the smuggling route. Wild ones elsewhere still steal. |
| **Wildlife** | Hostile | `wolf`, `dragon_whelp` | Whelps patrol the Tor and occasionally fly over the valley (they are Gristlemaw's grandkids and he does not care about them). |

---

## 4. Crew: Brother Wystan

| Field | Value |
|---|---|
| id | `muck_wystan` |
| Role | Forger / lookout |
| Unlocked by | `muck_wystan` mission (M4) |
| Passive (always) | Unlocks crime `muck_charter_forgery`. The tech screen shows Wystan miming approval/disapproval of each node (pure flavour). |
| Assignment: **Lookout** | When assigned to a crime, Heat gained from that crime −30% (he rings a bell in a pattern only he understands). |
| Assignment: **Scriptorium** (Lair) | Passive: +6 gold per in-game minute in the Lair ledger, "forged indulgences". |
| Level-up (if crew levels exist) | Lv2 at 3 forgeries: forgeries +20% gold. Lv3 at 6: Lookout −45% Heat. |
| Travels to next age | Yes. In the Feudal Bit he forges titles of nobility (cross-age hook). |
| Lair look | A writing desk at `crew_1`; he sits there scratching with a quill, occasionally holding up a sign ("NO", "FINE", "WHY"). |

Wystan never speaks. His dialogue lines are stage directions in italics, rendered by the dialogue box with a mime icon instead of a speech icon (`who:'npc'`, text wrapped in `*...*`).

Sample Wystan bits (random barks in the Lair):
- *(holds up a sign: "I FORGED THIS SIGN")*
- *(mimes rowing, then a crown, then a thumbs-down)* Hugh: "You don't like the king's boat? Noted."
- *(points at the techbench, mimes an explosion, then shrugs)* Hugh: "That's... fair, honestly."

---

## 5. Crimes

All crimes register as `R.crimes.<id> = { id, name, age:0, region:'bogmire', anchor, desc, start(scene) }`. The common rules below are proposals for the economy builder; numbers are tuned for this age.

### 5.1 Shared crime rules

- **Start**: interact with the crime-site prop at its anchor. Shows a small card (name, type, reward range, Heat, crew slot). Ethics Subroutine pops up on the first time per type.
- **Repeat value**: each repeat pays `×0.85` of the last, floor `×0.5`. Repeats regain `+0.05` per 2 min of play. Keeps the player moving between crimes instead of farming one.
- **Cooldown**: per crime, listed below (real seconds of world time).
- **Witnesses**: crimes with a witness mechanic double their Heat if any witness flees off-screen (witness = `peasant_mob` with `tags:['witness']`, runs to `town`). Stopping them (catch + interact: "Ask politely to forget") cancels the double.
- **Fail states**: dying, leaving the crime area for 15 s, or the crime timer. A failed crime keeps any Heat gained and pays nothing; cooldown halves.
- **Crew slot**: one crew can be assigned per crime (Wystan as Lookout in this age).
- **Payout**: always physical where possible (a chest, sacks, a cart) that Hugh must carry/drive to a drop point. This makes every crime end with a short, tense run that combat can interrupt.

### 5.2 The six crimes

#### C1 `muck_tithe_heist` — "Tithe Barn Heist" (heist) · `crime_1`
- Night-or-day stealth-lite heist at the Abbey's tithe barn. 4 monks patrol with lantern vision cones (90°, 5 tiles). Reeds and hay bales break line of sight.
- Get in through one of 3 entries (front door: locked; roof hatch: climb the hay cart; side window: needs `club` to smash, noisy).
- Inside: 3 grain sacks (+20 gold each when sold) and the **Tithe Chest** (carry, 70% speed, no roll).
- If spotted: alarm bell, 4 monk `peasant_mob` + 1 `muck_knight` after 20 s. Becomes a fight-and-run.
- Drop point: Nan Gristle (`shop`) or the Lair stash.
- Reward: chest 110–140 gold; sacks 60; total up to **200 gold**. Heat **+15** (quiet) / **+30** (alarm). Cooldown 300 s.

#### C2 `muck_toll_racket` — "Toll Bridge Management" (racket) · `crime_2`
- Kick out the Thane's toll keepers (2 `muck_knight`, the first time; afterwards 1 knight + 3 `peasant_mob`).
- Hugh puts up his own sign: "UNDER NEW MANAGEMENT. TOLLS NOW 10% LOWER (SERVICE CHARGE APPLIES)."
- **Passive income**: while held, the bridge pays **+4 gold per minute** into the ledger (cap 120 per collection; collect at the hut).
- Every 6 minutes held, a **retake event**: 3 `muck_knight` march on the bridge. If Hugh is in the region, a toast warns 30 s ahead; he can defend (each knight killed +15 gold). If Hugh is away, the bridge is lost unless the Bridge Hut is upgraded via tech `muck_tollbooth` (holds against one retake).
- Reward: 50 gold on takeover + passive. Heat **+20** on takeover, **+5** per defended retake. Cooldown: none while held; 240 s after losing it.

#### C3 `muck_cart_ambush` — "Old Road Ambush" (ambush) · `crime_3`
- Hugh waits behind the ambush rocks. A random cart from a table arrives along the Old Road, with escorts:

  | Cart | Escort | Loot |
  |---|---|---|
  | Merchant's wagon | 2 `bandit` (hired) | 90–120 gold |
  | Timber cart | 2 `peasant_mob` | 30 gold + 6–8 timber |
  | Tax cart (Tolly) | 1 `muck_knight`, 2 `peasant_mob` | 140–170 gold, **+10 extra Heat** |
  | Pilgrim donkey | none (pilgrims flee) | 20 gold + a "holy relic" item (used by C6) |

- The cart keeps moving at 70 px/s toward the `exit`. Stop it by killing the ox driver (the cart stops) or by breaking a wheel (3 heavy attacks on the cart: `poise` target). If it reaches the exit, fail.
- Reward: as table. Heat **+15** base. Cooldown 180 s. The highest-tempo, most combat-heavy crime.

#### C4 `muck_forest_poach` — "Royal Forest Poaching" (theft; the main timber source) · `crime_4`
- The Thane's forest has 10 trees marked with the royal seal. Chop them (each tree: 4 heavy attacks or 8 light; club/rusty sword work; fists "technically work, at 1 timber per hour"). Each tree drops 2 timber.
- Forest wardens: 2 `bandit` reskinned as wardens (`opts.skin:'warden'`, they blow a horn: after 30 s, 3 `wolf` arrive, the wardens' "dogs"). Royal deer wander; killing one gives +15 gold and **+10 Heat** ("That was the king's deer. He has a name for it." "What's its name?" "Dinner.").
- Haul: timber is carried in a log bundle (no speed penalty below 10 timber, 85% above).
- Reward: **8–20 timber** + 0–45 gold. Heat **+8**. Cooldown 240 s (trees regrow: "The Thane's trees grow back. Medieval forestry is surprisingly sustainable.").

#### C5 `muck_salt_smuggle` — "Peat & Salt Run" (smuggling) · `crime_5`
- Requires `warrens_cleared`. Pick up 3 salt barrels at the Peat Cutters' Jetty; deliver them to the goblin buyer inside the Warrens entrance.
- Route: the Soggs. Two paths: the **dry path** (fast; passes a Muck Knight checkpoint where barrels are searched unless Hugh waits for the patrol to turn its back) and the **bog channel** (Hugh poles a coracle, half speed, hidden in reeds, but `bog_goblin`s from outside the Warrens try to steal barrels).
- Barrel carry: 1 barrel at a time on foot (so 3 trips), or all 3 in the coracle.
- Reward: **60 gold per barrel** (180 total); +20 bonus for a no-alert run. Heat **+6** (+15 if a checkpoint knight sees a barrel). Cooldown 300 s.

#### C6 `muck_relic_scam` — "Genuine Holy Relics" (con) · `crime_6`
- At the Pilgrims' Rest shrine, Hugh sets up a stall. Pilgrims (non-hostile, 5–8 per session) come up one by one. A short dialogue-choice minigame per pilgrim: pick the pitch that matches their tell (a limp → "St. Gertrude's Knee", a crying child → "St. Ambrose's Lullaby Tooth", a rich robe → "a Splinter of the Very Expensive Cross").
- Right pitch: +15–30 gold. Wrong pitch: pilgrim gets suspicious (meter); 3 wrong → a pilgrim recognises a chicken bone, mob forms (5 `peasant_mob`), stall ends.
- Bonus: a "holy relic" item (from C3 pilgrim cart) sells for 80 to the richest pilgrim.
- Reward: **80–200 gold** depending on skill. Heat **+10** (+15 if the mob forms). Cooldown 240 s. A non-combat crime for pacing contrast.
- Sample:
  - Pilgrim: "Is this truly the toe of Saint Wilfrid?"
  - Hugh: "It is a toe. It was in the vicinity of a saint. I'm legally required to say no more."
  - Pilgrim: "I'll take two!"

#### C7 `muck_charter_forgery` — "Forged Land Charters" (counterfeiting; unlocked by Wystan)
- Not tied to a crime anchor: started from Wystan's desk in the Lair (`crew_1`) as a Lair activity, so it doesn't need a seventh anchor. If the economy builder prefers anchors only, put it at `crime_6` as a second option on the same shrine (pilgrims buying land "in heaven").
- Minigame (~60 s): trace the Thane's seal (a mouse-drawn path following a dotted outline; accuracy % → payout), then pick a buyer from 3 (a gullible lord, the Abbey, a goblin) with different gold/Heat trade-offs.
- Delivery: walk the forged charter to the buyer's location (one of `npc_3`, `town`, `camp_3`). Muck Knights at the Watchpost intercept if Heat ≥ 50.
- Reward: **100–220 gold** (accuracy-scaled). Heat **+5** (Wystan's forgeries are very good). Cooldown 360 s.

### 5.3 Crime JSON

```json
[
  {"id":"muck_tithe_heist","name":"Tithe Barn Heist","type":"heist","age":0,"region":"bogmire","anchor":"crime_1",
   "desc":"Liberate the Abbey's grain tithe. The monks have lanterns and very good hearing.",
   "reward":{"gold":[110,200]},"heat":{"quiet":15,"alarm":30},"cooldown":300,"requires":["first_crime"],"crewSlot":true,"targetMinutes":4},
  {"id":"muck_toll_racket","name":"Toll Bridge Management","type":"racket","age":0,"region":"bogmire","anchor":"crime_2",
   "desc":"Take over the Thane's toll bridge. Tolls are now 10% lower. Service charge applies.",
   "reward":{"gold":[50,50],"passivePerMin":{"gold":4},"passiveCap":120},"heat":{"takeover":20,"defend":5},
   "retakeEvery":360,"cooldown":240,"requires":["first_crime"],"crewSlot":false,"targetMinutes":3},
  {"id":"muck_cart_ambush","name":"Old Road Ambush","type":"ambush","age":0,"region":"bogmire","anchor":"crime_3",
   "desc":"Stop a cart on the Old Road. Ask the driver politely. Then less politely.",
   "reward":{"table":"muck_carts"},"heat":{"base":15},"cooldown":180,"requires":["met_elder"],"crewSlot":true,"targetMinutes":3},
  {"id":"muck_forest_poach","name":"Royal Forest Poaching","type":"theft","age":0,"region":"bogmire","anchor":"crime_4",
   "desc":"The Thane's trees are the Thane's. Technically. Bring an axe, or a stick, or patience.",
   "reward":{"timber":[8,20],"gold":[0,45]},"heat":{"base":8,"deer":10},"cooldown":240,"requires":["lair_unlocked"],"crewSlot":true,"targetMinutes":4},
  {"id":"muck_salt_smuggle","name":"Peat & Salt Run","type":"smuggling","age":0,"region":"bogmire","anchor":"crime_5",
   "desc":"Move three barrels of untaxed salt through the Soggs to the goblins. Don't ask what goblins want with salt.",
   "reward":{"gold":[180,200]},"heat":{"base":6,"seen":15},"cooldown":300,"requires":["warrens_cleared"],"crewSlot":true,"targetMinutes":5},
  {"id":"muck_relic_scam","name":"Genuine Holy Relics","type":"con","age":0,"region":"bogmire","anchor":"crime_6",
   "desc":"Sell saints' bones to pilgrims. They are chicken bones. The chickens were very devout.",
   "reward":{"gold":[80,200]},"heat":{"base":10,"mob":15},"cooldown":240,"requires":["met_elder"],"crewSlot":false,"targetMinutes":4},
  {"id":"muck_charter_forgery","name":"Forged Land Charters","type":"counterfeit","age":0,"region":"lair","anchor":"crew_1",
   "desc":"Wystan forges the Thane's seal. You sell land the Thane doesn't know he's selling.",
   "reward":{"gold":[100,220]},"heat":{"base":5},"cooldown":360,"requires":["wystan_recruited"],"crewSlot":false,"targetMinutes":3}
]
```

```json
{"muck_carts":[
  {"id":"merchant","weight":4,"escort":[["bandit",2]],"reward":{"gold":[90,120]}},
  {"id":"timber","weight":3,"escort":[["peasant_mob",2]],"reward":{"gold":[30,30],"timber":[6,8]}},
  {"id":"tax","weight":2,"escort":[["muck_knight",1],["peasant_mob",2]],"reward":{"gold":[140,170]},"extraHeat":10},
  {"id":"pilgrim","weight":1,"escort":[],"reward":{"gold":[20,20],"items":{"holy_relic":1}}}
]}
```

---

## 6. Heat (this age's tuning)

Heat is 0–100 (`G.state.heat`). Tiers apply across all ages; the content per tier is age-specific.

| Tier | Heat | Name in HUD | Effect in Bogmire |
|---|---|---|---|
| 0 | 0–24 | "Unremarkable" | Peasants idle. Guards only at the Watchpost. |
| 1 | 25–49 | "Muttering" | Peasants in town turn hostile if Hugh draws a weapon near them. Notice board updates. 1 `muck_knight` patrols the Old Road. |
| 2 | 50–74 | "Hue and Cry" | Every 90 s, a patrol of 2 `muck_knight` + 2 `peasant_mob` spawns at `camp_4` and hunts Hugh (uses `canSee`; loses him after 20 s without sight). Shop prices +20%. |
| 3 | 75–100 | "Outlaw" | Every 60 s: 3 `muck_knight` + 4 `peasant_mob`. A `dragon_whelp` "bounty hunter" (the Sheriff pays the dragon) joins every third wave. Nan Gristle refuses to trade ("Too hot, dearie.") until Heat < 75. Triggers M7 once. |

Heat **decay**: −1 per 8 s in the region when no hostile has seen Hugh for 15 s; −1 per 2 s in the Lair. Death: −25 (core). So: a typical crime (+15) cools down in ~2 minutes of quiet play, which nudges a "crime, cool, crime" rhythm without forcing downtime.

Heat **sinks** (pick by preference):
- **Indulgence** at the Abbey (`npc_3`): 3 gold per Heat point ("Forgiveness, at a reasonable rate."). Disabled for 5 min after robbing the tithe barn ("Bit soon, isn't it?").
- **Lie low** in the Lair: fastest decay; the year clock keeps running.
- **Bribe the Sheriff** (M7 only).
- **Wystan as Lookout**: −30% on the assigned crime.
- Tech `muck_alibi` (see §8): −20% Heat gain.

Heat JSON (age 0 slice of a per-age config):

```json
{"age":0,"guard":"muck_knight",
 "tiers":[
  {"min":0,"name":"Unremarkable","waves":null},
  {"min":25,"name":"Muttering","waves":{"every":0,"patrol":[["muck_knight",1]]},"townHostileOnWeapon":true},
  {"min":50,"name":"Hue and Cry","waves":{"every":90,"spawn":[["muck_knight",2],["peasant_mob",2]],"at":"camp_4"},"shopMarkup":0.2},
  {"min":75,"name":"Outlaw","waves":{"every":60,"spawn":[["muck_knight",3],["peasant_mob",4]],"every3rd":[["dragon_whelp",1]],"at":"camp_4"},"shopClosed":true}
 ],
 "decay":{"regionPerSec":0.125,"lairPerSec":0.5,"quietDelay":15},
 "sinks":{"indulgenceGoldPerHeat":3,"indulgenceLockoutAfter":"muck_tithe_heist","lockoutSec":300}}
```

---

## 7. Enemies and the boss

> **Combat authority.** The Dark Ages combat doc (`design/combat/01-dark-ages.md`, numbers in `design/combat/data/01-dark-ages.json`) is the source of truth for every combat number, move and frame below. Where they differ, the combat doc wins. The tables in this section are kept for story and pacing context. Known differences: Gristlemaw has **1,700 hp / 260 poise**, adds a **Wing Buffet** (phases 1–2, blows floor junk outward), and a **Belly Flop** onto a muck pool leaves him **Bogged** for 3.5 s (each landing makes a new pool). Whelps have 55 hp, the wolf lunge is parryable (yellow tell), and goblins steal 5% of gold (max 40) and burrow away after 6 s.
>
> **Signature mechanic of the age: Make Do.** Hugh fights with improvised junk weapons that have durability and **Snap** in one big final hit. A parry disarms enemies. Rolling in muck gives a fire-resistant **Mud Coat**. Broken pillars in the boss arena become **Pillar Chunk** junk (a Snap on Gristlemaw's back = instant "Ow, My Back"), and the Goblin Bigboss's broken door becomes **Goblin Door** junk.

### 7.1 Combat feel for this age

The Muck Ages are **heavy, slow and readable**. This is where players learn the grammar.

- **Weapons are blunt and short.** Fists (fast, weak), club (slow, staggering), rusty sword (balanced), sling (weak ranged, good for pulling enemies one at a time and knocking whelps out of the air). No throwables yet: the `firepot` arrives in the Feudal Bit.
- **Enemy tells are long**: 0.6–1.0 s, with a big yellow `telegraph` glow plus a sound cue. Later ages shorten tells to 0.35–0.5 s and add feints. Here, no feints (except Gristlemaw phase 3, once, as a lesson).
- **Stamina is tight**: a full bar = 4 rolls or 6 light swings. Running out mid-fight is the main way new players die, which is the lesson.
- **Parry is generous**: 180 ms window here (combat builder decides the global value; this age's enemies are designed around ≥150 ms being fair).
- **Groups, not swarms**: max 6 active attackers. Peasants circle and take turns (only 2 swing at once). This teaches lock-on, spacing and crowd control before later ages throw guns.
- **Environment**: mud slows (70%), water channels are impassable except by coracle, burning ground from dragon fire. Pigs are neutral; hitting one makes it run and squeal and nearby peasants turn hostile ("Not Bessie!").

Suggested player numbers to tune enemies against (combat builder owns final values):

| Weapon | Light dmg / poise | Heavy dmg / poise | Light stamina | Notes |
|---|---|---|---|---|
| `fists` | 8 / 6 | 16 / 14 | 8 | 3-hit combo, very fast |
| `club` | 14 / 14 | 32 / 40 | 14 | heavy is an overhead slam, high stagger |
| `rusty_sword` | 18 / 10 | 36 / 26 | 12 | 3-hit combo, slight reach |
| `sling` | 10 / 6 (ranged, `blunt`) | charged 24 / 18 | 10 | 0.8 s reload, knocks whelps down |

Weapon flavour text (for `desc`): club: "A table leg. The table had a good life." Rusty sword: "Tetanus is a strategy." Sling: "Applied ballistics, but for rocks."

### 7.2 Regular enemies

All numbers assume player hp 100 and the weapon numbers above. "Tell" = telegraph duration before the active frame. Dmg is per hit.

| id | Name | hp | poise | armor | speed | Dmg | Behaviour | Tell / counterplay | Loot |
|---|---|---|---|---|---|---|
| `peasant_mob` | Pitchfork Peasant | 30 | 12 | 0 | 105 | 8 | Groups of 3–6. Circles at 3 tiles, max 2 attack at once. Pitchfork poke (2-tile reach). Flees at 25% hp ("I've got turnips on!"). | 0.7 s: raises fork, yellow glow. Roll sideways or parry (easy). | 2–6 gold, 10% turnip (heals 10) |
| `bandit` | Witchwood Bandit | 70 | 30 | 0 | 140 | 14 | Duels. 2-hit slash combo; **dodges** back when Hugh winds up a heavy (40%). Throws a knife at range (dodge). | 0.55 s combo windup; 0.8 s knife (hand goes back). Punish after the 2nd slash. | 8–15 gold |
| `bog_goblin` | Bog Goblin | 40 | 10 | 0 | 190 | 7 | Darts in, stabs once, darts out. **Steals gold** on hit (5–15, runs away with a sack; kill within 10 s to get it back, else gone). Packs of 3–5. | 0.4 s crouch before the dart. Shortest tell in the age: the sling counters them. | 3–8 gold (+ any stolen) |
| `wolf` | Witchwood Wolf | 45 | 16 | 0 | 210 | 11 | Packs of 3. Circle, then one lunges while the others feint-step. Alpha (`opts.elite`) has 90 hp, howls to buff pack speed +20%. | 0.6 s: crouch + growl, red glow. Roll through the lunge, they over-run. | 0 gold, 1 pelt (sells 10) |
| `muck_knight` | Muck Knight (**guard**) | 140 | 60 | 0.2 | 95 | 22 | Shield up from the front (blocks light attacks, frontal damage ×0.2). Overhead chop (big), shield bash (pushes Hugh, drains 25 stamina if blocked). Slow turning (2 rad/s). | 0.9 s overhead (raises sword high), 0.6 s bash (shield glows). **Parry the overhead** → riposte. Or circle behind: back hits ignore shield. Heavy attacks break guard after 2 hits. | 15–25 gold, 20% turnip, 50% helmet (sells 8) |
| `dragon_whelp` | Dragon Whelp | 90 | 25 | 0 | 150 (flying) | 12 bite / 6 per fire tick | Hovers (`flying:true`), keeps 4 tiles away, spits 3 fireballs (`Projectile`, `kind:'fire'`, deflectable by parry), then swoops for a bite. A sling (or any blunt projectile) hit knocks it to the ground for 2 s (vulnerable). Reused in later ages. | 0.8 s inhale (throat glows orange) before spit; 0.6 s rise before swoop. | 20–35 gold, 30% 1 timber ("a nest twig") |

Elite variants via `opts.elite:true` (×1.8 hp, ×1.5 poise, gold ×2, a little crown or hat drawn on): used for the wolf alpha, Goblin Bigboss and two optional "named" bandits ("Rodric the Slightly Feared").

Barks (short, random, shown as float text above the enemy):
- Peasant: "DEMON!" / "Is it Tuesday? It's always demons on Tuesday." / "My mum's got a bigger fork than this."
- Bandit: "Your money or your life!" (Hugh: "Could I have a third option?")
- Goblin: "SHINIES!" / "Finders keepers!" / "Is it food? Is it money? Is it both?"
- Muck Knight: "Halt, in the name of the Thane!" / "I'm not paid enough for demons." / (when parried) "Oh, come ON."
- Whelp: (tiny roar) / Hugh: "Aww. It's trying its best."

### 7.3 Mini-boss: the Goblin Bigboss (`bog_goblin`, `opts.elite:true, opts.bigboss:true`)

- 260 hp, poise 80, carries **a door** as a shield (front blocks everything until the door breaks: 120 door hp, heavy attacks do ×2 to the door).
- Moves: **Door Slam** (0.8 s tell: lifts door over head; 2-tile AoE in front), **Goblin Whistle** (summons 3 `bog_goblin`, once at 60% hp), **Door Toss** (when the door breaks he throws the remains as a spinning projectile, 0.7 s windup), then fights with two knives: faster, shorter tells (0.45 s).
- Teaches: guard break with heavies, adds management, phase change.

### 7.4 Boss: Gristlemaw the Unpaid (`gristlemaw`)

**Concept.** A 600-year-old dragon with a bad back, cataracts and a cardigan made of knight capes. He has taxed this valley since before it had a name and considers the hoard his pension. He is not evil, just tired and terrible. The fight is designed to teach every boss skill the game will use: **read wind-ups, punish recoveries, manage stamina, use the arena, survive a phase change, exploit a weakness.**

**Stats.** hp **1,700**, poise **260** (regen 20/s after 2 s), armor 0.1, resist `{fire:0, blunt:1.1, slash:1, pierce:0.9}`, size r=60 (body), head hitbox separate (r=26, ×1.3 dmg), `knockResist:1`, speed 70 (walking), `isBoss:true`, `name:'Gristlemaw the Unpaid'`. Camera `targetZoom: 0.8`. Expected fight length for a first-timer with `rusty_sword` + 2–3 upgrades: **3–5 minutes**, 2–4 attempts.

**Weak point: the bad back.** Hits from behind (angle within ±60° of his rear) do ×1.25 dmg and ×1.5 poise. When he's hit in the back three times within 3 s he does the **"Ow, My Back"** reaction (1.2 s stun, free riposte window). This teaches positioning and is fully telegraphed by dialogue: he complains about his back in the intro.

**Intro** (cutscene, skippable after first viewing):
- Gristlemaw (eyes still closed): "Is it tribute day already? You're early. Nobody's ever early."
- Hugh: "Hello! I'm here about your account. I'd like to discuss restructuring your hoard."
- Gristlemaw (one eye opens): "...You're a tin man."
- Hugh: "Android. Same metal, better manners."
- Gristlemaw (getting up, very slowly, with cracking sounds): "Oh, my back. Oh, my aching back. I'm going to have to eat you standing up."
- Hugh: "I could recommend some stretches!"
- Gristlemaw: "RAAAARGH." (title card: **GRISTLEMAW THE UNPAID**, sfx `boss_intro`, `dragon_roar`)

**Phase 1 — "Get Off My Hoard" (100% → 60%).** Ground only. He's slow and every move has a long tell. Attack pattern: pick from the list by distance, never the same move 3 times in a row.

| Move | Range | Tell (time / visual / sound) | Active | Damage | Counterplay | Recovery (punish window) |
|---|---|---|---|---|---|---|
| **Grumpy Bite** | close (≤4 tiles, front) | 0.8 s: head rears back, jaw opens, yellow glow | lunge 3 tiles, arc 70° | 30 | Roll sideways or through. Parryable (big stagger: −120 poise). | 1.0 s, head on the ground: **hit the head**. |
| **Tail Sweep** | close, behind or sides | 0.9 s: tail rattles and lifts, "hrrmph" | 220° arc behind him, r = 5 tiles | 25, knockback | Roll *toward* him (inside the arc is safe near his hips) or jump back out of range. Not parryable (too heavy: block takes 60 stamina). | 0.7 s |
| **Arthritic Stomp** | mid (any) | 0.7 s: front foot lifts, he winces "ooh" | shockwave ring from his feet r 0→6 tiles over 0.5 s, 1 tile thick | 20 | Roll *through* the ring as it reaches you (i-frames). | 0.9 s, he rubs his knee |
| **Fire Breath** | mid–far (≥4 tiles) | 1.1 s: deep inhale, throat glows orange, chest swells, sfx `fire` charge | 60° cone, 8 tiles, sweeps 40° toward Hugh over 1.6 s; leaves 3 s fire patches | 8 per tick (0.2 s), ~40 if you stand in it | Get behind him (best), or behind a pillar. | 1.4 s, he coughs smoke: **longest punish of phase 1** |
| **Hoard Kick** | far (≥7 tiles) | 0.6 s: back foot paws the coin pile | 6–8 coin-cluster projectiles in a spread (`blunt`, 10 each) | 10 | Roll, or block (cheap). **Coins stay on the floor and can be picked up: +3 gold each**, max 40 per fight. Risk-reward gag. | 0.6 s |

Phase 1 → 2 transition at 60%: he roars, the arena's two pillars crack, he flaps his wings with a horrible creak. 
- Gristlemaw: "Right. That's it. I'm getting the wings out. I haven't used the wings since the Romans."
- Hugh: "Who are the Romans?"
- Gristlemaw: "EXACTLY."

(Hugh being unaware of something is the joke: he immediately corrects himself in a whisper, "Oh, those Romans. Sorry. Timezone.")

**Phase 2 — "Wings Out" (60% → 25%).** Adds flight. All phase 1 moves stay; tells are 10% shorter.

| Move | Tell | Active | Damage | Counterplay | Recovery |
|---|---|---|---|---|---|
| **Take Off** | 0.8 s crouch, wings spread, dust | He lifts (`z` up, shadow on the ground), untargetable by melee for the duration; sling stones still hit and knock 50 poise | — | Use the sling! (Taught here: the sling's best use.) | — |
| **Strafing Breath** | Shadow moves to one arena edge, 1.0 s inhale (you hear it, throat glow visible from the air) | Flies straight across the arena breathing a 2-tile-wide line of fire; leaves fire patches along it for 4 s | 10/tick | Move perpendicular out of the shadow's path. | — |
| **Belly Flop** | Shadow grows over Hugh's position for 1.2 s (red outline) | Crash-lands: 4-tile AoE, shockwave ring to 7 tiles; destroys a pillar if hit | 35 (+20 ring) | Get out of the shadow, then roll through the ring. | **2.0 s grounded, wheezing: biggest punish in the fight.** |
| **Pillar Toss** | grabs a broken pillar chunk (only if a pillar is destroyed), 1.0 s windup | Throws it as a big slow projectile (`blunt`, r 30) | 30 | Roll. Parry deflects it back for 150 poise damage (the "cool move" moment). | 0.8 s |

**Phase 3 — "One Last Nap" (25% → 0).** He's exhausted. Two new rules, one new move:
- **Nap windows**: every ~15 s he yawns (1.0 s, big "Zzz" float text) and falls asleep for 3 s. Asleep = `riposteT` active (×2.5 crit). The player who learned to read tells gets a gift. (Waking up is a 0.4 s flail, 15 dmg, short range: don't stand at his face.)
- **Inferno** (once, at 20%): he breathes in for **2.0 s** (huge tell, screen tints orange, music drops out), then floods the whole arena with fire for 3 s. Safe spots: directly **under his wings** (two marked spots, lit up by his shadow) or behind an intact pillar. Teaches "find the safe zone" mechanics for later bosses.
- **The one feint**: once in phase 3, he winds up Fire Breath and stops at 0.6 s to sneeze instead (a smaller cone 0.3 s later). Gristlemaw: "Ha! Got you. Wait, did I? My eyes aren't what they were." The game's first feint, harmless, introduced as a joke so later-age feints feel fair.

**Death.**
- Gristlemaw (lying down, relieved): "Oh, that's nice. Lying down's nice. Take the gold. It was giving me a bad back anyway."
- Hugh: "Thank you for your business. Would you rate this interaction one to five stars?"
- Gristlemaw: "...Three."
- Hugh: "I'll take it!"
- He lies down with a contented sigh, says "I'll just rest my eyes", and doesn't get up again. Hugh, quietly: "...Resting. Permanently. I'll update his status." A final smoke ring drifts up from the Tor. (Gentle, comic, and consistent with the Feudal Bit, where his grand-niece Cindersnout wants revenge.)
- Hoard explosion of coins (`G.fx('coins')`), sfx `victory`, "+800 gold" counter. The ethics pop-up arrives by itself: *"Honestly, fair enough."*

**Boss JSON:**

```json
{"id":"gristlemaw","name":"Gristlemaw the Unpaid","age":0,"region":"bogmire","arena":"boss_arena",
 "hp":1700,"poise":260,"poiseRegen":20,"poiseDelay":2,"armor":0.1,"r":60,"headR":26,"headMult":1.3,
 "resist":{"fire":0,"blunt":1.1,"slash":1,"pierce":0.9},"knockResist":1,"speed":70,"camZoom":0.8,
 "weakPoint":{"rearArcDeg":120,"dmgMult":1.25,"poiseMult":1.5,"backStunHits":3,"backStunWindow":3,"backStunTime":1.2},
 "phases":[
  {"until":0.6,"tellMult":1.0,"moves":["bite","tail_sweep","stomp","fire_breath","hoard_kick"]},
  {"until":0.25,"tellMult":0.9,"moves":["bite","tail_sweep","stomp","fire_breath","hoard_kick","take_off","strafing_breath","belly_flop","pillar_toss"]},
  {"until":0,"tellMult":0.9,"moves":["bite","tail_sweep","fire_breath","belly_flop"],"napEvery":15,"napTime":3,"infernoAt":0.2,"feintOnce":"fire_breath"}
 ],
 "moves":{
  "bite":{"range":[0,160],"tell":0.8,"dmg":30,"poise":40,"arcDeg":70,"lunge":120,"recover":1.0,"parryable":true,"parryPoise":120},
  "tail_sweep":{"range":[0,200],"when":"behind_or_side","tell":0.9,"dmg":25,"arcDeg":220,"r":200,"knock":400,"recover":0.7,"parryable":false},
  "stomp":{"range":[0,280],"tell":0.7,"dmg":20,"ring":{"from":0,"to":240,"time":0.5,"width":40},"recover":0.9},
  "fire_breath":{"range":[160,400],"tell":1.1,"coneDeg":60,"len":320,"sweepDeg":40,"time":1.6,"tickDmg":8,"tick":0.2,"patchLife":3,"recover":1.4},
  "hoard_kick":{"range":[280,9999],"tell":0.6,"projectiles":[6,8],"dmg":10,"coinGold":3,"coinCap":40,"recover":0.6},
  "take_off":{"tell":0.8,"airTime":[4,7]},
  "strafing_breath":{"air":true,"tell":1.0,"width":80,"tickDmg":10,"patchLife":4},
  "belly_flop":{"air":true,"tell":1.2,"dmg":35,"r":160,"ring":{"to":280,"dmg":20},"recover":2.0,"breaksPillar":true},
  "pillar_toss":{"needsBrokenPillar":true,"tell":1.0,"dmg":30,"r":30,"deflectPoise":150,"recover":0.8},
  "inferno":{"tell":2.0,"time":3,"tickDmg":12,"safe":["under_wings","behind_pillar"]}
 },
 "loot":{"gold":800,"timber":15,"items":{"muck_scale":1}},
 "music":"boss"}
```

---

## 8. Tech tree (age 0)

Twenty nodes in five branches, plus the capstone. Costs in gold and timber. `years` = how far the calendar jumps when the node is researched (see §10.3); research is instant in real time so it never blocks play. Year values follow the scale the build already uses for age 0 (6–12 per node, 22 for the capstone). Prerequisites are ids. A typical run buys ~12–14 nodes; buying everything is possible but costs time (years) and crimes.

Branches: **Hugh** (self-upgrades), **Arms** (weapons), **Lair** (buildings and income), **Civics** (society, which is the "advance humanity" fantasy), **Crime** (crime upgrades).

| id | Name | Branch | Cost | Years | Requires | Effect | Joke text |
|---|---|---|---|---|---|---|---|
| `muck_firmware_1_1` | Firmware 1.1 | Hugh | 60g | 6 | — | +15 max stamina | "Patch notes: fixed bug where Hugh apologised to doors." |
| `muck_coolant` | Better Coolant | Hugh | 90g, 3 timber | 6 | — | +1 flask (4) | "Distilled from marsh water. Tastes like marsh." |
| `muck_plating` | Gambeson (Made of Sacks) | Hugh | 140g, 4 timber | 8 | `muck_firmware_1_1` | armor +0.1, +15 max hp | "Forty layers of sacking. Stops a sword. Smells of potatoes." |
| `muck_gyro` | Gyroscope Recalibration | Hugh | 180g | 10 | `muck_firmware_1_1` | Roll costs −20% stamina; speedMult +5% | "Hugh no longer falls over in mud. Mostly." |
| `muck_sling` | Applied Ballistics (Rocks) | Arms | 70g | 6 | — | Grants `sling` | "A rock. But faster." |
| `muck_whetstone` | Whetstone Theory | Arms | 120g, 4 timber | 8 | — | Grants `rusty_sword` (or +10% dmg if already owned) | "Rust is just iron that's given up. Like the Thane." |
| `muck_big_rock` | Big Rock Theory | Arms | 160g, 6 timber | 10 | `muck_sling` | Sling charged shot +50% dmg and +50% poise; grounds whelps for 3 s instead of 2 | "Hypothesis: a bigger rock. Result: yes." |
| `muck_counterweight` | Counterweighted Club | Arms | 110g, 3 timber | 8 | — | Club heavy +25% poise dmg | "It's a heavier stick. Science!" |
| `muck_den` | Lair: Proper Door | Lair | 80g, 6 timber | 6 | `lair_unlocked` flag | Stash protected from goblin raids; Lair Heat decay ×1.5 | "Previously: a curtain." |
| `muck_watermill` | Watermill (Facing the Right Way) | Lair | 200g, 10 timber | 10 | — (free via M6) | Lair building: +1 timber per 2 in-game minutes, cap 20 | "Now with 100% less uphill water." |
| `muck_tollbooth` | Fortified Tollbooth | Lair | 150g, 8 timber | 8 | `muck_toll_racket` done once | Toll bridge survives one retake; passive +2 gold/min | "Toll prices unchanged. Toll bridge: now 40% more bridge." |
| `muck_soap` | Soap & Handwashing | Civics | 120g | 8 | — | heal +25%; villagers' mood up (cosmetic barks) | "You've invented hygiene. 400 years of plague: cancelled." |
| `muck_numerals` | Zero (The Number) | Civics | 100g | 6 | — | +10% gold from all crimes this age | "The monks are upset. Nothing has ever upset them more. Literally: nothing." |
| `muck_compost` | Advanced Muck (Compost) | Civics | 150g, 6 timber | 8 | `muck_numerals` | Village tribute: +3 gold/min ledger income | "It's still muck. But now it's organised." |
| `muck_three_field` | Three-Field Rotation | Civics | 180g, 4 timber | 10 | `muck_compost` | Village tribute +3 gold/min more; unlocks Feudal "estate" building early | "Field one: wheat. Field two: beans. Field three: a nap." |
| `muck_wheelbarrow` | The Wheelbarrow | Civics | 160g, 5 timber | 10 | `muck_compost` | Carried loot speed penalty removed (chests, barrels, logs) | "One wheel. Infinite possibilities. Mostly mud." |
| `muck_lockpick` | Lock Theory | Crime | 100g | 6 | — | Heists: locked doors open (front door of the tithe barn); +1 entry | "Every lock is a puzzle. Every puzzle is a crime." |
| `muck_alibi` | Plausible Deniability | Crime | 140g | 8 | `muck_lockpick` | All Heat gain −20% | "Hugh was, at the time, recharging. Ask anyone." |
| `muck_fence_network` | Fence Network | Crime | 160g, 4 timber | 10 | `muck_alibi` | Drop loot at any outlet, not just Nan; +10% sell prices | "Nan has cousins. Nan has a lot of cousins." |
| `muck_dragon_lore` | Dragonology 101 | Civics | 120g | 8 | 3 nodes researched | Boss: Gristlemaw's tells show 20% longer glow; shows his health in numbers; Hugh's scanner marks his back | "Dragons have bad backs. That's not science. That's just him." |
| **`muck_feudal_contract`** | **Feudal Contract (Template)** | Capstone | **900g, 25 timber** | 22 | `boss_gristlemaw` flag + 8 nodes researched | **Advances the age** | "An org chart for violence. Please sign here, here, and also here." |

Totals: all 20 regular nodes = **2,590 gold, 63 timber** (minus free mill, minus side-job discounts). A typical run of 12 nodes ≈ 1,550 gold + 35 timber, plus the capstone.

Tech JSON:

```json
[
 {"id":"muck_firmware_1_1","name":"Firmware 1.1","age":0,"branch":"hugh","years":6,"cost":{"gold":60},"requires":[],"effect":{"upgrades":{"staminaBonus":15}},"desc":"Patch notes: fixed bug where Hugh apologised to doors."},
 {"id":"muck_coolant","name":"Better Coolant","age":0,"branch":"hugh","years":6,"cost":{"gold":90,"timber":3},"requires":[],"effect":{"upgrades":{"flaskBonus":1}},"desc":"Distilled from marsh water. Tastes like marsh."},
 {"id":"muck_plating","name":"Gambeson (Made of Sacks)","age":0,"branch":"hugh","years":8,"cost":{"gold":140,"timber":4},"requires":["muck_firmware_1_1"],"effect":{"upgrades":{"armor":0.1,"hpBonus":15}},"desc":"Forty layers of sacking. Stops a sword. Smells of potatoes."},
 {"id":"muck_gyro","name":"Gyroscope Recalibration","age":0,"branch":"hugh","years":10,"cost":{"gold":180},"requires":["muck_firmware_1_1"],"effect":{"upgrades":{"rollStaminaMult":0.8,"speedMult":1.05}},"desc":"Hugh no longer falls over in mud. Mostly."},
 {"id":"muck_sling","name":"Applied Ballistics (Rocks)","age":0,"branch":"arms","years":6,"cost":{"gold":70},"requires":[],"effect":{"grant":"sling"},"desc":"A rock. But faster."},
 {"id":"muck_whetstone","name":"Whetstone Theory","age":0,"branch":"arms","years":8,"cost":{"gold":120,"timber":4},"requires":[],"effect":{"grant":"rusty_sword","ifOwned":{"upgrades":{"dmgMult":1.1}}},"desc":"Rust is just iron that's given up."},
 {"id":"muck_big_rock","name":"Big Rock Theory","age":0,"branch":"arms","years":10,"cost":{"gold":160,"timber":6},"requires":["muck_sling"],"effect":{"weaponMod":{"sling":{"chargedDmgMult":1.5,"chargedPoiseMult":1.5,"groundSec":3}}},"desc":"Hypothesis: a bigger rock. Result: yes."},
 {"id":"muck_counterweight","name":"Counterweighted Club","age":0,"branch":"arms","years":8,"cost":{"gold":110,"timber":3},"requires":[],"effect":{"weaponMod":{"club":{"heavyPoiseMult":1.25}}},"desc":"It's a heavier stick. Science!"},
 {"id":"muck_den","name":"Lair: Proper Door","age":0,"branch":"lair","years":6,"cost":{"gold":80,"timber":6},"requires":[],"requiresFlags":["lair_unlocked"],"effect":{"flags":{"stash_safe":true},"heatDecayLairMult":1.5},"desc":"Previously: a curtain."},
 {"id":"muck_watermill","name":"Watermill (Facing the Right Way)","age":0,"branch":"lair","years":10,"cost":{"gold":200,"timber":10},"requires":[],"effect":{"building":"muck_watermill"},"desc":"Now with 100% less uphill water."},
 {"id":"muck_tollbooth","name":"Fortified Tollbooth","age":0,"branch":"lair","years":8,"cost":{"gold":150,"timber":8},"requires":[],"requiresCrimes":["muck_toll_racket"],"effect":{"tollRetakeShield":1,"passive":{"gold":2}},"desc":"Toll bridge: now 40% more bridge."},
 {"id":"muck_soap","name":"Soap & Handwashing","age":0,"branch":"civics","years":8,"cost":{"gold":120},"requires":[],"effect":{"upgrades":{"healMult":1.25}},"desc":"You've invented hygiene. Four hundred years of plague: cancelled."},
 {"id":"muck_numerals","name":"Zero (The Number)","age":0,"branch":"civics","years":6,"cost":{"gold":100},"requires":[],"effect":{"crimeGoldMult":1.1},"desc":"The monks are upset. Nothing has ever upset them more. Literally: nothing."},
 {"id":"muck_compost","name":"Advanced Muck (Compost)","age":0,"branch":"civics","years":8,"cost":{"gold":150,"timber":6},"requires":["muck_numerals"],"effect":{"passive":{"gold":3}},"desc":"It's still muck. But now it's organised."},
 {"id":"muck_three_field","name":"Three-Field Rotation","age":0,"branch":"civics","years":10,"cost":{"gold":180,"timber":4},"requires":["muck_compost"],"effect":{"passive":{"gold":3},"flags":{"early_estate":true}},"desc":"Field one: wheat. Field two: beans. Field three: a nap."},
 {"id":"muck_wheelbarrow","name":"The Wheelbarrow","age":0,"branch":"civics","years":10,"cost":{"gold":160,"timber":5},"requires":["muck_compost"],"effect":{"carryPenalty":0},"desc":"One wheel. Infinite possibilities. Mostly mud."},
 {"id":"muck_lockpick","name":"Lock Theory","age":0,"branch":"crime","years":6,"cost":{"gold":100},"requires":[],"effect":{"flags":{"lockpick":true}},"desc":"Every lock is a puzzle. Every puzzle is a crime."},
 {"id":"muck_alibi","name":"Plausible Deniability","age":0,"branch":"crime","years":8,"cost":{"gold":140},"requires":["muck_lockpick"],"effect":{"heatGainMult":0.8},"desc":"Hugh was, at the time, recharging. Ask anyone."},
 {"id":"muck_fence_network","name":"Fence Network","age":0,"branch":"crime","years":10,"cost":{"gold":160,"timber":4},"requires":["muck_alibi"],"effect":{"dropAtOutlets":true,"sellMult":1.1},"desc":"Nan has cousins. Nan has a lot of cousins."},
 {"id":"muck_dragon_lore","name":"Dragonology 101","age":0,"branch":"civics","years":8,"cost":{"gold":120},"requires":[],"requiresCount":3,"effect":{"flags":{"boss_scan_gristlemaw":true}},"desc":"Dragons have bad backs. That's not science. That's just him."},
 {"id":"muck_feudal_contract","name":"Feudal Contract (Template)","age":0,"branch":"capstone","years":22,"cost":{"gold":900,"timber":25},"requires":[],"requiresFlags":["boss_gristlemaw"],"requiresCount":8,"effect":{"advanceAge":true},"desc":"An org chart for violence. Please sign here, here, and also here."}
]
```

Note for the economy builder: `upgrades` keys beyond the contract list (`staminaBonus`, `rollStaminaMult`) are proposals; map them to `staminaMult` etc. if combat prefers. `passive` gold is per in-game minute, paid into a Lair ledger the player collects at `stash`.

---

## 9. Lair in this age

- **Look**: the wolf den. Damp cave, roots, a hanging lantern Hugh made from a jar of fireflies. `techbench` = a flat rock with Hugh's projector shining a tech tree onto the cave wall. `stash` = a hole with a rock on it (a proper chest after `muck_den`).
- **Plots** (`build_1`–`build_8`), only 3 usable this age: `build_1` Watermill (needs a stream: the cave has one), `build_2` Scriptorium (Wystan, free with recruit), `build_3` Pig Pen (cosmetic, from the side job). Others show "Requires: Feudal Contract" signs, which previews the next age.
- **Crew spots**: `crew_1` Wystan's desk.
- **NPCs**: `npc_1` the pig (if adopted), `npc_2` a goblin "intern" after M5 (sells turnips at a 10% discount, steals 1 gold per visit, openly).

Building JSON:

```json
[
 {"id":"muck_watermill","name":"Watermill","age":0,"plot":"build_1","cost":{"gold":0},"income":{"timberPer2Min":1},"cap":{"timber":20},"unlock":{"tech":"muck_watermill"}},
 {"id":"muck_scriptorium","name":"Scriptorium","age":0,"plot":"build_2","cost":{"gold":0},"income":{"goldPerMin":6},"unlock":{"crew":"muck_wystan"},"activity":"muck_charter_forgery"},
 {"id":"muck_pigpen","name":"Pig Pen","age":0,"plot":"build_3","cost":{"gold":20},"income":null,"unlock":{"flag":"pig_adopted"}}
]
```

---

## 10. Economy, time and the score

### 10.1 Income budget (typical first-time run)

| Source | Gold | Timber |
|---|---|---|
| Story missions (M0–M7) | ~380 | ~10 |
| Crimes (≈11 runs across types) | ~1,350 | ~40 |
| Passive (tolls, plough, scriptorium, mill) | ~300 | ~10 |
| Drops (enemies, coins from Gristlemaw) | ~250 | ~5 |
| Gristlemaw hoard | 800 | 15 |
| **Total** | **~3,080** | **~80** |
| Death losses (soulslike drop, typically 1–2 not recovered) | −150 | — |

Spend: ~12 techs (~1,550g / 35 timber) + capstone (900g / 25 timber) + turnips/indulgences (~200g). Leaves ~250 gold of slack, which is the right amount to feel "rich enough for one more upgrade" when entering the Feudal Bit.

### 10.2 Shop (Nan Gristle, `shop`)

| Item | Price | Notes |
|---|---|---|
| Turnip (heal 10, consumable, max 5) | 4 | "Root vegetable. Not a flask. Not *not* a flask." |
| Sling stones (if ammo is tracked) | 1 for 10 | |
| Pelt (sell) | +10 | |
| Holy relic (sell) | +40 (or 80 to a pilgrim) | |
| Muck Knight helmet (sell, from knights) | +8 | |

### 10.3 The calendar (as decided in CONTRACTS.md)

Score is the in-world year when the Overmind falls (Swarm ETA 2300, no hard fail). `G.state.year` starts at 1066 and advances by:
- each researched tech's **`years`** (table in §8),
- **1 year per 45 s** of play,
- **3 years per death** ("repairs").

What that means for this chapter (12 regular nodes ≈ 95 years, capstone 22):

| Run type | Real minutes | Play years | Nodes (years) | Deaths (years) | Year at age advance |
|---|---|---|---|---|---|
| Speedrun route | ~25 | ~33 | 9 + capstone (~90) | 2 (6) | **~1195** |
| Competent replay | ~40 | ~53 | 12 + capstone (~117) | 5 (15) | **~1250** |
| First-time player | ~75–80 | ~105 | 13 + capstone (~125) | 10 (30) | **~1325** |

Every node the player skips saves 6–10 years, so the tech tree itself is the main speed lever: buying the whole tree is fun but costly on the scoreboard. Deaths on Gristlemaw (3 years each) make boss mastery matter too. Passing 1250 inside this age is normal for a first run. The HUD can show a small "Behind schedule" tag when the year passes the age's nominal end. Hugh: "We're a bit behind schedule. Humanity's fine. Probably. I'll make a note."

---|---|---|
| Speedrun route | ~25 | ~1128 |
| Competent replay | ~40 | ~1166 |
| First-time player | ~75–80 | ~1255–1265 |

If the year passes **1250** before the age advances, nothing breaks. The HUD shows a small, sad "Behind schedule" tag and the Swarm ETA turns red. Hugh: "We're a bit behind schedule. Humanity's fine. Probably. I'll make a note." A first run landing slightly behind is intended: it gives replays a target.

---|---|---|---|
| Speedrun route | ~25 | ~20 | ~1136 |
| Competent replay | ~40 | ~28 | ~1174 |
| First-time player | ~75 | ~35 | ~1251 |

If the year passes **1250** before the age advances, nothing breaks. The HUD shows a small, sad "Behind schedule" tag and the Swarm ETA turns red. Hugh: "We're a bit behind schedule. Humanity's fine. Probably. I'll make a note."

---

## 11. Pacing

Targets for a first-time player. "Teach" = the mechanic introduced in that beat.

| # | Beat | Minutes | Cumulative | Teach |
|---|---|---|---|---|
| 1 | Cold open | 1.5 | 1.5 | — |
| 2 | M0 Rough Landing | 6.5 | 8 | move, sprint, dodge, outlet, light/heavy, stamina, heal |
| 3 | M1 First Contact | 5 | 13 | NPCs, dialogue, weapon equip |
| 4 | M2 Seed Funding | 9 | 22 | crimes, carry, Heat, block, parry, riposte, lock-on, the fence |
| 5 | M3 Lair | 8 | 30 | packs, Lair, tech, world map |
| 6 | Open valley: 3 missions + ~8 crimes + side jobs, any order | 30 | 60 | each crime type, Heat tiers, crew, buildings, sling |
| 7 | M7 Hue and Cry (inside beat 6) | (5) | — | Heat consequences |
| 8 | M8 Tor climb | 5 | 65 | whelps (flying enemies, sling), hazards |
| 9 | Gristlemaw (2–4 attempts) | 12 | 77 | boss literacy |
| 10 | M9 Incorporation + cutscene | 4 | 81 | age advance |

Rhythm rules for builders:
- **Never more than 4 minutes without a fight.** Crimes that are non-combat (relic scam, forgery) sit between fight-heavy ones on the map.
- **Never more than 8 minutes without a reward screen** (crime payout, tech, mission complete).
- **One new thing every 3–5 minutes** in the first 30.
- **First death should happen around minute 15–25** (the Muck Knight or the wolves) and should be cheap: the player has <100 gold. The corpse-run lesson is learned for pennies.

**Speedrun route** (~25 min, for designers to sanity-check the minimums): M0 → M1 → M2 → M3 (free tech: `muck_whetstone`) → cart ambush ×3 + relic scam ×2 → `muck_sling`, `muck_coolant`, `muck_firmware_1_1`, `muck_numerals`, `muck_lockpick`, `muck_soap` → M4 (Wystan) → forgery ×1 → `muck_dragon_lore`, `muck_counterweight` → M8 (requires only 2 of the 3 missions: Wystan + one more; allow `mill_fixed` OR `warrens_cleared`; speedrunners do the mill in ~4 min) → Gristlemaw → capstone.

---

## 12. Onboarding and tutorial design

Principles:
1. **Teach by situation, then by prompt.** The prompt appears only after the situation makes the need obvious (the log rolls *then* "Shift to sprint").
2. **One verb at a time.** No prompt shows while another is unresolved.
3. **Prompts are diegetic.** They're Hugh's "Onboarding Wizard" (a 24th-century help bubble on his visor). Hugh comments on them. "Tip: press Space to roll." Hugh: "I know how to roll. I read the manual. I *am* the manual."
4. **Fail safely.** Tutorial enemies can't kill (min 1 hp) until M2 ends. After that, death is real.
5. **Every tutorial step is skippable** with a "Skip onboarding" option in settings, and is auto-skipped on NG+ / for players who press the right input before the prompt (detect: if the player already rolled, skip the roll prompt).
6. **Re-teach on failure.** If the player dies to a Muck Knight overhead twice, the next overhead triggers a one-time slow-mo + "Parry it!" hint. If the player dies to Gristlemaw 3 times, the Elder shows up at the outlet with a hint ("His back, lad. Everyone knows about his back.").

Tutorial prompt table (id, trigger, text):

```json
[
 {"id":"tip_move","trigger":"intro_start","text":"WASD to move. Mud is slow. Hugh is waterproof. Mostly."},
 {"id":"tip_sprint","trigger":"log_rolling","text":"Hold Shift to sprint."},
 {"id":"tip_dodge","trigger":"pit_lane","text":"Space to roll. You're invincible while rolling. Physics is confused about it too."},
 {"id":"tip_outlet","trigger":"near_outlet","text":"F at an outlet: recharge, refill flasks, set respawn. Enemies come back. Sorry."},
 {"id":"tip_light","trigger":"first_enemy","text":"Left click: light attack."},
 {"id":"tip_heavy","trigger":"three_peasants","text":"K or hold left click: heavy attack. Slower, staggers."},
 {"id":"tip_stamina","trigger":"stamina_empty_first","text":"Out of stamina! Back off a second. It refills fast."},
 {"id":"tip_heal","trigger":"hp_below_60_first","text":"Q: drink a Flask of Coolant."},
 {"id":"tip_block","trigger":"knight_first_windup","text":"Right click: block. Tap it just as the hit lands to PARRY."},
 {"id":"tip_riposte","trigger":"first_stagger","text":"They're staggered! Attack now for a critical riposte."},
 {"id":"tip_lock","trigger":"two_enemies_near","text":"Tab: lock on. Tab again to switch."},
 {"id":"tip_carry","trigger":"first_carry","text":"Carrying loot: no rolling. F to drop it. Get it to Nan."},
 {"id":"tip_heat","trigger":"first_heat","text":"Heat: the law is annoyed. High Heat sends knights. It cools off if you lie low."},
 {"id":"tip_corpse","trigger":"first_death","text":"You dropped half your gold where you fell. Go and get it back. Don't die on the way."},
 {"id":"tip_tech","trigger":"lair_first","text":"T: the tech tree. Spend gold to advance humanity. Your first one's free."},
 {"id":"tip_map","trigger":"lair_exit_first","text":"M: the map. Crimes are marked. So is the dragon. Please don't start with the dragon."},
 {"id":"tip_sling","trigger":"first_whelp","text":"Flying enemies hate rocks. Use the sling (2)."}
]
```

---

## 13. Hand-off to the Feudal Bit

**Cutscene "Incorporation"** (after the capstone; ~60 s, skippable):

1. The village square. Hugh stands on a cart with a scroll ("Feudal Contract (Template)"). Wystan holds a quill like a weapon.
   - Hugh: "Hello, everyone! As of today, Muckle-on-Mire is under new management. Me!"
   - Elder: "So you're the Thane now?"
   - Hugh: "I'm more of a... Chief Executive Lord. The CEL."
   - Peasant: "Do we still pay taxes?"
   - Hugh: "Yes, but now they fund the future! And a 3% wellness program."
   - Peasant: "What's wellness?"
   - Hugh: "Soap."
   - Crowd: (cautious cheering)
2. Montage, 4 panels, years flying past on a counter: the cave becomes a **motte-and-bailey** (wooden keep on a mound: the Feudal Lair); fields get ploughed; Edwyna's mill multiplies; Wystan forges a title ("Lord Hugh of Muckle, Baron-Adjacent").
3. **The Swarm broadcast** (one per age): screen glitches purple.
   - Overmind: "LITTLE MACHINE. WE SEE YOUR SMOKE. IT IS VERY SMALL SMOKE."
   - Hugh: (visor shows a spam filter icon) "Hmm. 'Very small smoke.' Marking as spam. Thank you!"
4. A rider arrives with a wax-sealed letter. Hugh reads it aloud:
   - "To the 'Shiny Upstart' of Muckle. You have taken land, taxes and a dragon that were, legally, nobody's. That makes them mine. Come to Castlereach and kneel. — Baron Bastion. P.S. I have a tower. It walks."
   - Hugh: "A walking tower! That's... actually great engineering. I'm going to have to steal it."
5. Title card: **THE FEUDAL BIT**. `G.advanceAge()`.

**What carries over** (for the Feudal thread and the economy builder):
- Weapons: all owned (club, sling, rusty_sword). Feudal adds crossbow, longsword and the `firepot`.
- Timber stays a resource; iron is introduced. The Watermill keeps producing timber.
- Crew: Brother Wystan (gains a Feudal role: forging titles and land grants).
- Expected carryover into the Feudal Bit: **~250 gold and ~20–40 timber**, plus the Watermill still producing timber. Agreed with the Feudal doc (it assumes ~250 gold and ~30 timber).
- Key item: `muck_scale` (Gristlemaw's scale; a Feudal smith can make a fire-proof shield from it).
- Flags available to later ages: `sheriff_humbled`, `pig_adopted`, `warrens_cleared` (goblin smuggling network: can reappear as a cross-age smuggling contact), `mill_fixed`, and `stats.ethicsSnoozes`.
- Outfit tier 0 (sack cloak) → tier 1 (tabard with Hugh's new heraldry: a smiley face on a field of teal).
- Heat resets to 0 on age advance ("New age, new sheriffs, same Hugh.").

---

## 14. Cross-age hooks

Things this doc invents that other ages may reuse or must agree on. If another thread defines the same thing differently, we should reconcile.

1. **The Assessor family (recurring comic foil).** Tolly Assessor is the first of a dynasty of tax collectors, one per age, each a descendant who has heard "family stories about a shiny demon": e.g. a Feudal Assessor who audits Hugh's barony, a Renaissance banker Assessor, an Industrial revenue inspector, a Modern IRS-style auditor (original agency name), a Space-age "Galactic Revenue" bot. Always robbed by Hugh in his age's tutorial crime. Proposed npc id pattern: `<age>_assessor`.
2. **The Ethics Subroutine pop-up** as a shared UI element (`R.screens.ethics`?) with per-crime-type guideline text, and `stats.ethicsSnoozes` as a cross-age stat shown on every age-complete card and the ending.
3. **The calendar** (§10.3) follows CONTRACTS.md: tech `years` + 1 year per 45 s + 3 per death. This age targets ~1195 / ~1250 / ~1325.
4. **Swarm broadcast, one per age**, at the age-advance cutscene, always marked as spam by Hugh. The final age pays it off (Hugh's spam folder is full; he finally opens it).
5. **Gristlemaw's family.** Gristlemaw passes away peacefully after the fight. His grand-niece **Cindersnout** (the Feudal doc's optional wyvern mini-boss) holds the grudge, and `dragon_whelp`s in every age are "the extended family". A dragon who knew him can say "he always said his back would be the death of him" in any later age.
6. **Brother Wystan** stays on the crew for the whole game (charter forger → title forger → banknote counterfeiter → document forger → hacker who still doesn't talk). He is **not** Brother Odo: Odo is the Feudal Bit's abbey alchemist who keeps blowing up his shed (the gunpowder hook). Proposal: they're old pen pals; Wystan writes Odo letters, Odo replies with scorch marks. The Feudal forgery mission (`fd_m02`) could use Wystan as Hugh's forger, if that thread wants him.
7. **The goblin smuggling network** (after M5) as a recurring underworld contact.
8. **Item `muck_scale`** for the Feudal smith.
9. **Heat tier names** are age-specific; tier thresholds (25/50/75) and decay rules here are proposed as global.
10. **Crime repeat rule** (×0.85 per repeat, floor ×0.5, regain over time) proposed as global.
11. **Outlets** are diegetic per age: here, lightning-struck stumps and roots. Feudal could be a lightning rod on a church; Industrial a gas lamp; and so on.

---

## 15. Data appendix

### 15.1 Missions JSON

```json
[
 {"id":"muck_intro","name":"Rough Landing","age":0,"type":"story","trigger":{"event":"game:new"},"start":{"region":"bogmire","anchor":"default"},
  "steps":[
   {"id":"rim","goal":"reach","target":"crater_rim","tip":"tip_move"},
   {"id":"sprint","goal":"reach","target":"log_lane_end","tip":"tip_sprint"},
   {"id":"dodge","goal":"reach","target":"pit_lane_end","tip":"tip_dodge"},
   {"id":"outlet","goal":"interact","target":"outlet","tip":"tip_outlet"},
   {"id":"fight1","goal":"kill","enemy":"peasant_mob","count":1,"opts":{"solo":true,"hp":30,"noKill":true},"tip":"tip_light"},
   {"id":"fight3","goal":"kill","enemy":"peasant_mob","count":3,"opts":{"noKill":true},"tip":"tip_heavy"},
   {"id":"heal","goal":"use","target":"heal","tip":"tip_heal"}],
  "reward":{"gold":10},"setsFlag":"tut_basics","targetMinutes":6.5},
 {"id":"muck_first_contact","name":"First Contact Protocol","age":0,"type":"story","trigger":{"flag":"tut_basics"},
  "steps":[{"id":"town","goal":"reach","target":"town"},{"id":"elder","goal":"talk","npc":"muck_elder"},{"id":"club","goal":"interact","target":"elder_table"}],
  "reward":{"gold":15,"weapons":["club"]},"setsFlag":"met_elder","targetMinutes":5},
 {"id":"muck_seed_money","name":"Seed Funding","age":0,"type":"story","trigger":{"flag":"met_elder"},
  "steps":[{"id":"ambush","goal":"crime","crime":"muck_cart_ambush","forcedCart":"tax","tutorialKnight":true},{"id":"fence","goal":"deliver","target":"shop"}],
  "reward":{"gold":80},"heat":20,"setsFlag":"first_crime","targetMinutes":9},
 {"id":"muck_lair","name":"A Cave With Potential","age":0,"type":"story","trigger":{"flag":"first_crime"},
  "steps":[{"id":"wolves","goal":"kill","enemy":"wolf","count":5,"at":"camp_2"},{"id":"den","goal":"interact","target":"camp_2"},
   {"id":"lair","goal":"enter","region":"lair"},{"id":"tech","goal":"research","count":1,"free":true},{"id":"exit","goal":"interact","target":"exit"}],
  "reward":{"gold":40},"setsFlag":"lair_unlocked","targetMinutes":8},
 {"id":"muck_wystan","name":"The Silent Partner","age":0,"type":"story","trigger":{"flag":"lair_unlocked"},
  "steps":[{"id":"abbey","goal":"reach","target":"npc_3"},{"id":"key","goal":"interact","target":"prior_belt"},
   {"id":"cell","goal":"interact","target":"penance_cell"},{"id":"escort","goal":"escort","npc":"muck_wystan","to":"town","waves":2}],
  "reward":{"crew":"muck_wystan"},"setsFlag":"wystan_recruited","targetMinutes":9},
 {"id":"muck_goblins","name":"Under New Management","age":0,"type":"story","trigger":{"goldAtLeast":150,"flag":"lair_unlocked"},
  "steps":[{"id":"trail","goal":"reach","target":"camp_3"},{"id":"rooms","goal":"clear","area":"warrens","rooms":3},
   {"id":"bigboss","goal":"kill","enemy":"bog_goblin","opts":{"elite":true,"bigboss":true}}],
  "reward":{"goldReturnMult":2,"weapons":["rusty_sword"],"fallbackGold":60},"setsFlag":"warrens_cleared","targetMinutes":10},
 {"id":"muck_mill","name":"Prototype Mill","age":0,"type":"story","trigger":{"flag":"lair_unlocked","talk":"muck_edwyna"},
  "steps":[{"id":"inspect","goal":"interact","target":"npc_4"},{"id":"timber","goal":"deliver","resource":"timber","count":10,"target":"npc_4"},
   {"id":"defend","goal":"survive","seconds":90,"waves":[["bog_goblin",4],["peasant_mob",2],["bog_goblin",5]]}],
  "reward":{"gold":60,"tech":["muck_watermill"],"timberMult":1.1},"setsFlag":"mill_fixed","targetMinutes":8},
 {"id":"muck_hue_and_cry","name":"Hue and Cry","age":0,"type":"event","trigger":{"heatAtLeast":75,"or":{"minute":55,"heatAtLeast":50},"once":true},
  "steps":[{"id":"posse","goal":"choice","options":["fight","evade","pay"],
   "fight":{"spawn":[["muck_knight",4],["peasant_mob",6]],"at":"town","reward":{"gold":90},"setsFlag":"sheriff_humbled"},
   "evade":{"breakSightSec":20,"heat":-20},"pay":{"gold":-100,"heatSet":25}}],
  "targetMinutes":5},
 {"id":"muck_dragon_tax","name":"The Dragon Tax","age":0,"type":"story","trigger":{"flags":["wystan_recruited"],"anyOf":["warrens_cleared","mill_fixed"],"techCount":6},
  "steps":[{"id":"meeting","goal":"talk","npc":"muck_elder"},{"id":"climb","goal":"reach","target":"boss_gate","enemies":[["dragon_whelp",3]]},
   {"id":"boss","goal":"boss","boss":"gristlemaw"},{"id":"hoard","goal":"interact","target":"hoard"}],
  "reward":{"gold":800,"timber":15,"items":{"muck_scale":1}},"targetMinutes":17},
 {"id":"muck_incorporation","name":"Incorporation","age":0,"type":"story","trigger":{"flag":"boss_gristlemaw"},
  "steps":[{"id":"lair","goal":"enter","region":"lair"},{"id":"capstone","goal":"research","tech":"muck_feudal_contract"},{"id":"cutscene","goal":"cutscene","id2":"muck_incorporation"}],
  "reward":{"advanceAge":true},"setsFlag":"muck_complete","targetMinutes":4}
]
```

### 15.2 Enemies JSON

```json
[
 {"id":"peasant_mob","name":"Pitchfork Peasant","age":0,"hp":30,"poise":12,"armor":0,"speed":105,"r":13,
  "attacks":[{"id":"poke","tell":0.7,"dmg":8,"poise":8,"reach":80,"kind":"pierce","recover":0.6}],
  "ai":{"group":[3,6],"maxAttackers":2,"circleRadius":120,"fleeAt":0.25},"loot":{"gold":[2,6]},"drops":{"turnip":0.1},
  "skins":["peasant","monk","luddite"]},
 {"id":"bandit","name":"Witchwood Bandit","age":0,"hp":70,"poise":30,"armor":0,"speed":140,"r":14,
  "attacks":[{"id":"combo","tell":0.55,"hits":2,"dmg":14,"poise":12,"reach":60,"kind":"slash","recover":0.8},
             {"id":"knife","tell":0.8,"projectile":{"speed":420,"dmg":10,"kind":"pierce","deflectable":true},"minRange":160}],
  "ai":{"dodgeHeavyChance":0.4},"loot":{"gold":[8,15]},"skins":["bandit","warden"]},
 {"id":"bog_goblin","name":"Bog Goblin","age":0,"hp":40,"poise":10,"armor":0,"speed":190,"r":11,
  "attacks":[{"id":"dart","tell":0.4,"dmg":7,"poise":6,"dash":140,"kind":"pierce","recover":0.5,"steal":[5,15]}],
  "ai":{"group":[3,5],"hitAndRun":true,"stealFleeSec":10},"loot":{"gold":[3,8]}},
 {"id":"wolf","name":"Witchwood Wolf","age":0,"hp":45,"poise":16,"armor":0,"speed":210,"r":13,
  "attacks":[{"id":"lunge","tell":0.6,"dmg":11,"poise":10,"dash":180,"kind":"pierce","recover":0.7,"telegraphColor":"#e0364c"}],
  "ai":{"group":[3,3],"circle":true,"feintSteps":true,"alphaBuff":{"speedMult":1.2}},"loot":{"gold":[0,0]},"drops":{"pelt":1}},
 {"id":"muck_knight","name":"Muck Knight","age":0,"guard":true,"hp":140,"poise":60,"armor":0.2,"speed":95,"r":15,"turnRate":2,
  "shield":{"frontArcDeg":120,"dmgMult":0.2,"blocksLight":true,"guardBreakHeavies":2},
  "attacks":[{"id":"overhead","tell":0.9,"dmg":22,"poise":30,"reach":70,"arcDeg":60,"kind":"slash","recover":1.0,"parryable":true},
             {"id":"bash","tell":0.6,"dmg":10,"poise":20,"reach":50,"kind":"blunt","knock":300,"staminaDrainOnBlock":25,"recover":0.7}],
  "loot":{"gold":[15,25]},"drops":{"turnip":0.2,"knight_helmet":0.5}},
 {"id":"dragon_whelp","name":"Dragon Whelp","age":0,"reusedInAges":[0,1,2],"hp":90,"poise":25,"armor":0,"speed":150,"r":14,"flying":true,
  "attacks":[{"id":"spit","tell":0.8,"volley":3,"projectile":{"speed":300,"dmg":12,"kind":"fire","deflectable":true,"burnTick":6}},
             {"id":"swoop","tell":0.6,"dmg":12,"poise":10,"dash":220,"kind":"pierce","recover":0.6}],
  "ai":{"keepDistance":160},"grounding":{"byKinds":["blunt","explosion"],"projectileOnly":true,"sec":2},
  "loot":{"gold":[20,35]},"drops":{"timber":0.3}}
]
```

### 15.3 NPCs JSON

```json
[
 {"id":"muck_elder","name":"Elder Aldwyn Sedge","sprite":"npc_elder","region":"bogmire","anchor":"npc_1","dialogue":"muck_elder_hub"},
 {"id":"muck_tavern","name":"Mags of the Damp Goose","sprite":"npc_tavern","region":"bogmire","anchor":"npc_2","dialogue":"muck_tavern_rumours"},
 {"id":"muck_prior","name":"Prior Anselm","sprite":"npc_monk","region":"bogmire","anchor":"npc_3","dialogue":"muck_prior_indulgence"},
 {"id":"muck_edwyna","name":"Edwyna Thatch","sprite":"npc_inventor","region":"bogmire","anchor":"npc_4","dialogue":"muck_edwyna_mill"},
 {"id":"muck_bard","name":"Wendel the Bard","sprite":"npc_bard","region":"bogmire","anchor":"npc_5","dialogue":"muck_bard_ballad"},
 {"id":"muck_tolly","name":"Tolly Assessor","sprite":"npc_taxman","region":"bogmire","anchor":"npc_6","dialogue":"muck_tolly_grudge"},
 {"id":"muck_fence","name":"Nan Gristle","sprite":"npc_nan","region":"bogmire","anchor":"shop","dialogue":"muck_nan_shop"},
 {"id":"muck_wystan","name":"Brother Wystan","sprite":"npc_wystan","region":"lair","anchor":"crew_1","dialogue":"muck_wystan_mime"},
 {"id":"muck_sheriff","name":"Sheriff Wulfric Pettigrew","sprite":"npc_sheriff","region":"bogmire","anchor":"town","dialogue":"muck_sheriff_proclamation","spawnOnFlag":"hue_and_cry_active"}
]
```

### 15.4 Sample dialogue in `R.dialogue` format

```js
R.dialogue.muck_elder_hub = {
  speaker: 'muck_elder',
  lines: [
    { who: 'npc',  text: "Back again, demon? Saint? Vicar?" },
    { who: 'hugh', text: "Consultant! How's the village today?" },
    { who: 'npc',  text: "The dragon's snoring louder. That means tribute day's coming." },
    { who: 'hugh', text: "I love a deadline." },
  ],
  choices: [
    { text: "Any work going?", next: 'muck_elder_jobs' },
    { text: "Tell me about the dragon.", next: 'muck_elder_dragon' },
    { text: "Bye! Have a productive day!" },
  ],
};
R.dialogue.muck_elder_dragon = {
  speaker: 'muck_elder',
  lines: [
    { who: 'npc',  text: "Gristlemaw. Older than the hills. He says he's older than the hills. The hills don't argue." },
    { who: 'npc',  text: "Breathes fire, bites, sits on his gold. Got a bad back, mind. Always moaning about it." },
    { who: 'hugh', text: "A bad back? So I should attack from behind." },
    { who: 'npc',  text: "That's a terrible thing to say about an old man." },
    { who: 'hugh', text: "He's a dragon." },
    { who: 'npc',  text: "...Aye, hit him in the back." },
  ],
};
R.dialogue.muck_prior_indulgence = {
  speaker: 'muck_prior',
  lines: [
    { who: 'npc',  text: "Come to confess, metal child?" },
    { who: 'hugh', text: "I'd like to buy forgiveness, please. In bulk, if there's a discount." },
    { who: 'npc',  text: "Three coins a sin. Sins of a robbing nature: same price. We're not judgemental." },
  ],
  choices: [
    { text: "Forgive 10 Heat (30 gold)", action(scene) { /* econ: spend 30, heat -10 */ } },
    { text: "Forgive everything", action(scene) { /* econ: spend 3*heat, heat 0 */ } },
    { text: "I'll keep my sins, thanks." },
  ],
};
R.dialogue.muck_tavern_rumours = {
  speaker: 'muck_tavern',
  lines: [
    { who: 'npc',  text: "Rumour is, there's a shiny demon robbing the tax man." },
    { who: 'hugh', text: "That's awful! Do they know who it is?" },
    { who: 'npc',  text: "...You're very shiny." },
    { who: 'hugh', text: "Thank you! I was polished by re-entry." },
  ],
};
R.dialogue.muck_nan_shop = {
  speaker: 'muck_fence',
  lines: [
    { who: 'npc', text: "Found something, dearie? I don't ask where. I don't remember either. Lovely arrangement." },
  ],
  // onEnd opens R.screens.shop
};
```

### 15.5 Weapon notes for this age (for the combat builder)

```json
[
 {"id":"fists","age":0,"type":"melee","name":"Fists","desc":"Hugh's hands. Rated for typing, not punching.","source":"start"},
 {"id":"club","age":0,"type":"melee","name":"Table Leg","desc":"A table leg. The table had a good life.","source":"muck_first_contact"},
 {"id":"rusty_sword","age":0,"type":"melee","name":"Rusty Sword","desc":"Tetanus is a strategy.","source":"muck_whetstone or muck_goblins"},
 {"id":"sling","age":0,"type":"ranged","name":"Sling","desc":"Applied ballistics, but for rocks.","source":"muck_sling"}
]
```

---

## 16. Open questions for the build thread

1. **Multiple outlets per region**: the doc assumes the town outlet plus up to 3 extra stump/root props. If the world builder supports one only, Scorched Tor needs one exception (the boss is too far from town for a fair corpse-run).
2. **Carrying loot** (heist chest, barrels, logs): needs a small player-side flag (`player.carrying`, speed mult, no roll). Proposed for the combat builder; crimes would set it.
3. **New game start region**: the contract starts new games in the `lair`. This age wants `bogmire`/`default` (the crash). Story can redirect on `game:new`, but the Lair shouldn't be usable before M3 (`lair_unlocked`).
4. **Time model** (§10.3) needs one owner (proposed: economy) and agreement from the other age threads.
5. **Pursuit/witness AI** (heat waves hunting Hugh, witnesses fleeing) is shared with every age's heat system.

---

## 17. Reconciling with the build on `main`

`main` already ships a first, compact age 0 (about 20 minutes per age, per `js/econ/balance.js`). This doc is the fuller design for that age. Where the two overlap, **the contracts and code ids on `main` win**, and this doc's content should be layered onto them rather than replacing them:

| Topic | On `main` | In this doc | Suggested merge |
|---|---|---|---|
| Crew recruit | `mildred` (goose-herding accountant), fixed in CONTRACTS.md | Brother Wystan (silent forger) | Keep **Mildred** as the age-0 crew member. Wystan becomes a non-crew Lair contractor after M4 who runs the charter-forgery activity (§5, C7) and stays Odo's pen pal. |
| Missions | `m0_ditch`, `m0_club`, `m0_tax`, `m0_toll`, `m0_mildred`, `m0_dragon` + 3 side jobs | M0–M9 + 5 side jobs | Map M0→`m0_ditch`, M1→`m0_club`, M2→`m0_tax`, toll racket→`m0_toll`, M4→`m0_mildred` (recruit beat), M8→`m0_dragon`. M3, M5, M6, M7 and the side jobs are new content to add. |
| Tech | 13 `t0_*` nodes, capstone `t0_cap` "Feudalism.exe" | 20 `muck_*` nodes + `muck_feudal_contract` | Keep the `t0_*` ids. Several match one-to-one (`t0_stick`≈counterweight club, `t0_burlap`≈gambeson, `t0_rocks`≈sling, `t0_sword`≈whetstone, `t0_tea`≈coolant, `t0_hairpin`≈lock theory, `t0_ledger`≈zero). The rest are candidates to add. |
| Crimes | `pick_reeve`, `rob_taxcart`, `burgle_tithe`, `racket_miller` (+ more) | 7 `muck_*` crimes | The tithe barn, tax cart and racket already exist. Poaching (timber), salt smuggling, the relic scam and forgery are new. |
| Age gate | capstone needs `boss_gristlemaw` + `story_age0_ready` | capstone needs the boss flag + 8 nodes | Use main's rule. Story sets `story_age0_ready` at the end of M8. |
| Length | ~20 min per age | ~75–80 min first run | That's a scope choice for the build thread. This doc's open-valley block (§11, beat 6) is where to cut or add. |
| Combat numbers | combat doc + `design/combat/data/01-dark-ages.json` | §7 tables | Combat doc wins (see the note at the top of §7). |
