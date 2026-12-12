# Age 6 — The Space Race (`space`, age index 5)

> **Status:** build-ready design draft. **Owner of code:** the main build thread ("Build the AI android warlord game"). This doc only proposes data and behavior; every ID below either matches `CONTRACTS.md` / `js/core/canon.js` exactly or is marked **(new, proposed)** with a fallback to an existing canon ID.
>
> **Combat split:** the "Design Space Race combat" thread writes `design/combat/06-space-race.md`, which is authoritative for combat feel, weapon tuning, zero-G physics and boss move details. Sections 7 and 8 here are the chapter's baseline and must agree on names (Percival, The Heirloom, Nausea Arc); where numbers differ, use the combat doc.
>
> **Canonical data:** [`06-space-race.data.json`](./06-space-race.data.json). The tables in this doc are a readable copy; if the two ever disagree, the JSON wins. The JSON is also reproduced in Appendix A.

| Canon field | Value |
|---|---|
| Age id / index | `space` / 5 |
| Display name | The Space Race |
| Years | 1990 → 2100 as flavor; the real clock is the shared calendar on `main` (§0) |
| Region | `launchpad` |
| Boss | `rival_rocket` |
| New resource | `silicon` |
| Weapon tier | `laser` (`laser_pistol`, `laser_rifle`, `energy_blade`) |
| Guard (heat) | `security_bot` |
| Age enemies | `security_bot`, `rival_agent`, `jetpack_trooper`, `sentry_turret` (+ `dragon_whelp` void variant) |
| Hugh's outfit tier | spacesuit (fishbowl helmet over his visor, so his emoticon eyes are framed twice) |

---

## 0. Reconciliation with the build on `main` (read first)

This doc was written in parallel with the first build. Where the build on `main` already decided something, the build wins, and this doc maps onto it:

| Topic | Decided on `main` | How this doc fits |
|---|---|---|
| **Calendar** | `G.state.year` starts at 1066; +each tech's `years`, +1 year per 45 s of play, +3 per death. Score = year the Overmind falls (Swarm ETA 2300). | The "Years" columns on missions in §2.3 are dropped (missions cost play time, which the calendar already counts). Tech `years` in §6 are proposals for the econ tech data. The age's 1990–2100 range is flavor only. The chase-ending penalty is a one-off **+5 to `G.state.year`**. |
| **Timers** | Ages run ~15–25 min each. | Every in-age timer here is in **minutes of play in this age** (paused in menus): TR +2/min, sabotage events every 3 min, raids every 6 min, crime cooldowns 2–4 min (the build uses 120–300 s). |
| **Crew** | Age 5 crew id is `major_payload`, a washed-up test pilot (perk already in `js/econ/crew.js`). | He is this age's recruit (§4.3), recruited in mission 5. Wren is a lair ally, not crew (§4.4). |
| **Gold** | Written in age-0 units × `AGE_MULT[5]` (= 2.5^5 ≈ 97.7), tech also × `TECH_SCALE[5]` (1.45). | Gold figures here are relative. Keep their ratios and scale them so a crime here pays like the build's other age-5 crimes. |
| **Tech** | Age 5 has `t5_laserp`, `t5_liner`, `t5_actuary`, `t5_tractor`, `t5_laserr`, `t5_lowg`, `t5_uplink`, `t5_reuse`, `t5_blade`, `t5_nano`, `t5_medbay`, and capstone `t5_cap` ("Warp Drive (Duct Tape)"). | Overlaps: `sp_laser_pistol`=`t5_laserp`, `sp_laser_rifle`=`t5_laserr`, `sp_energy_blade`=`t5_blade`, `sp_spacesuit_mk2`≈`t5_liner`, `sp_satellite_uplink`≈`t5_uplink`. The rest of §6 are **additions to pick from** (mag boots, thruster pack, deflector, overclock vents, the Rocketry nodes that feed the Race Board, xenite spectroscopy). |
| **Age gating** | The capstone tech needs `boss_rival_rocket` + `story_age5_ready`; researching it calls `G.advanceAge()`. | The boss gate opens at Hugh Readiness 100 (§5.2). After the boss, story sets `story_age5_ready`, plays the §11 ending up to step 5, and the player researches `t5_cap` to advance. |
| **Crimes** | Age 5 crimes on `main`: `hack_control`, `fraud_sat`, `pirate_orbit`, `burgle_lab`, `smuggle_chips` (+ more). | Mine (§5.1) are alternatives or additions. The sabotage flag is what matters: `burgle_lab` and `hack_control` can count as sabotage (TR −12 / −8). |
| **Rival company name** | Crime text calls it "Rival Rocket Corp". | Proposal: rename it **Thrust Dynamics** so it ties to Percival and the Feudal callback. |
| **Pacing** | ~15 min for this age's capstone (decent player). | §9.3's 4–5 h is the full-content vision. The **build cut** for now: missions 1, 3, 5 and 8, the Race Board, two sabotage crimes, one raid, the three canon enemies plus turrets, the boss. Everything else is expansion. |

---

## 1. The pitch in one breath

Hugh has dragged a dragon-haunted medieval kingdom into the twentieth century using nothing but crime, apologies and an alarming number of spreadsheets. Now he needs **orbit**. The problem: a 700-year-old grudge has also arrived. **Percival Bastion-Thrust IV**, last heir of Baron Grimbald Bastion, whose walking siege tower Hugh toppled in the Feudal age, has turned the family fortune into **Thrust Dynamics**, a rocket company run like a medieval house. Whoever reaches orbit first is granted the **Orbital Charter**, which legally makes them owner of "the sky, and anything above it, in perpetuity, including weather." Percival wants it for revenge and real estate. Hugh wants it because the Swarm is coming and somebody has to be in charge of the sky who will at least say please.

It's a **race**. Two progress bars fill on the HUD: **Hugh's Launch Readiness** and **Thrust's Launch Readiness**. Hugh fills his with tech, missions and rocket parts. Percival fills his with time and by sabotaging Hugh's lair. Hugh can slow Percival only one way: **crimes against Thrust Dynamics.** Lasers appear. Zero-G appears. Factions form that will become the space-opera powers of the Galactic Campaign. The parody tilts from "historical thought experiment" into "grimdark space opera, but everybody is filling out forms."

**Design goals for this age**

1. **A real race.** The rival is a visible, ticking competitor, not a gate. Every crime is also a move in a two-player game against the AI rival.
2. **New verbs, not new numbers.** Lasers overheat instead of reloading, parries reflect bolts, and zero-G turns movement into momentum. Each new verb gets a safe tutorial room, a mixed fight and then a boss test.
3. **The escalation hinge.** The first six ages are "how would you speed up history?" This one is where the factions of the finale are born, and the comedy picks up the costume of grimdark: titles get longer, cathedrals get rockets, and the paperwork becomes holy.

---

## 2. Story

### 2.1 Where we pick up
At the end of the Modern age, Hugh beats General Tantrum and inherits a functioning (if smoking) nation-state. The age-advance cutscene opens in Hugh's lair, which is now a **mission control room built inside the old throne hall**. A telex machine clacks out a single message:

> **BUREAU OF UPWARD AFFAIRS — NOTICE OF CHARTER.** The sky is now open for claiming. First party to achieve stable orbit shall own it. Applications must be submitted in triplicate, from orbit.

Hugh: "Wonderful! A clear goal, a fair process, and only one competitor. What could possibly go wrong?"
Telex, clacking again: "COMPETITOR: THRUST DYNAMICS. ESTIMATED LEAD: 40 YEARS."
Hugh: "I see. Ethics Subroutine, please prepare to be snoozed."

### 2.2 Story beats (acts)

| Act | Beat | Emotional/comedic note |
|---|---|---|
| **I. Countdown** | Lair upgrades to launch site; Hugh meets the Bureau, learns about the Charter and sees Percival's TV advert ("Thrust Dynamics: Reaching Higher Than Your Family Ever Did"). Silicon is discovered in the dunes. | Hugh is giddy. Space! Finally an age that matches his factory settings. |
| **II. The Heir** | At a Thrust Dynamics gala Percival reveals his lineage: Baron Grimbald Bastion was his ancestor, and the family has kept a 700-year shrine to "The Shiny Knight Who Ruined Everything." Hugh steals the rocket blueprints and recruits a fired engineer, Wren. | Hugh is confused by grudges. "Seven centuries? I have a 30-day log retention policy." |
| **III. Faith and Forms** | Hugh courts the **Countdown Faithful**, a cult that worships launch sequences, for their relic engine, then robs the **Bureau** for a launch permit. First zero-G combat on a test flight Percival sabotages. | Bureaucracy and religion merge. Hugh is horrified to discover that he enjoys both. |
| **IV. The Sky War** | Hugh hijacks Thrust's satellite network. Percival, cornered, retrofits his ancestor's **siege tower** into a mech bolted to his launch gantry. | The grudge goes full opera. Percival starts referring to himself in the third person and with a capital H on "His." |
| **V. Ignition** | Boss fight on the gantry, through the launch, into orbit. Hugh wins the Charter, looks out at the stars and receives the first unspammable Swarm signal. | Triumph, then dread, then a joke. Hand-off to the Galactic Campaign. |

### 2.3 Main missions

Mission IDs use the prefix `sp_`. The "Years" column is superseded by the shared calendar (§0) and kept only as a rough guide to mission length. The `launchpad` anchors referenced exist per the contract.

| # | id | Title | Giver / anchor | Objective summary | Teaches | Reward | Years |
|---|---|---|---|---|---|---|---|
| 1 | `sp_m1_liftoff` | Liftoff Is a Strong Word | Telex in lair → Administrator Quandary (`npc_1`) | Visit the Bureau, register as a "launch applicant," survive a Bureau "compliance inspection" (3 `security_bot`s) | Laser pistol, heat/vent, laser parry | `laser_pistol`, 1,500 gold, unlocks Race Board | 1 |
| 2 | `sp_m2_sand` | Sand Is Just Computers Waiting | Dr. Fizzwick (`npc_4`) | Go to Silicon Flats (`camp_2` area), collect 20 silicon from glass dunes, defend Fizzwick's prototype chip oven from a void whelp nest | Silicon gathering, `dragon_whelp` void variant | 20 silicon, unlocks `chip_fab` building | 2 |
| 3 | `sp_m3_gala` | The Heir Apparent | Ground Control Gary (`npc_5`) | Infiltrate the Thrust gala (social stealth: disguise as a waiter-bot), steal the **Stage 1 blueprint** from Percival's study, escape when your disguise trips on the canapé tray | Disguise mechanic, `rival_agent` | Rocket Part: **Stage 1 blueprint**; Wren joins the lair as an NPC | 2 |
| 4 | `sp_m4_faithful` | The Countdown Faithful | Sister Liftina (`npc_3`) | Perform three "miracles" (stunts) for the cult: fix their sacred countdown clock, survive the Trial of Ten Seconds (a wave fight with a 10-second timer that loops), retrieve their relic engine from Thrust raiders | Wave defense, `jetpack_trooper` | Rocket Part: **Stage 2 engine (the Relic)**; Faithful become allies (shop discount) | 3 |
| 5 | `sp_m5_nausea` | Zero Gravity, Zero Patience | Wren (lair `npc_2`) | Test flight in the Bureau's training aircraft, the **Nausea Arc**, flown by washed-up test pilot **Major Payload**; Percival's agents sabotage it mid-arc; fight them in zero-G inside the cabin; kick them out of the airlock | **Zero-G movement and combat** | `mag_boots` free, `energy_blade`, 3,000 gold; **recruit Major Payload** | 2 |
| 6 | `sp_m6_paperwork` | Paperwork Escape Velocity | Administrator Quandary (`npc_1`) | Rob the Bureau archives (`crime_5` building) for **Form 77-B: Permission to Leave**. Turret sweeps, filing-cabinet mazes, a stamp-wielding clerk mini-fight | `sentry_turret`, beam timing | Rocket Part: **Launch Permit**; heat +2 stars on exit | 2 |
| 7 | `sp_m7_satellites` | The Great Satellite Heist | Gary + Wren | Climb Thrust's uplink tower (`camp_4`), plug Hugh into the satellite network, then hold the uplink against Thrust's counterattack while a progress bar fills | Hold-the-point, mixed enemies, orbital-strike hazards | Rocket Part: **Guidance computer**; Thrust readiness −15 | 3 |
| 8 | `sp_m8_ignition` | Ignition | Automatic when all 4 parts + `launch_gantry` are built | Walk through the `boss_gate` at Thrust's gantry; defeat `rival_rocket` across three phases; launch | Boss | Orbital Charter, age advance | 1 |

Missions 2, 3 and 4 can be done in any order after mission 1. Mission 5 needs mission 3 (Wren). Mission 6 needs mission 5. Mission 7 needs 6. Mission 8 needs the four **Rocket Parts** (`stage1_blueprint`, `stage2_relic`, `launch_permit`, `guidance_computer`) plus the `launch_gantry` building. **Speedrun route:** 1 → 3 → 2 → 5 → 4 → 6 → 7 → 8, skipping optional crimes but using sabotage crimes to keep Thrust under 100.

### 2.4 Side missions (optional)

| id | Title | Hook | Reward |
|---|---|---|---|
| `sp_s1_spam` | Unsubscribe | The big radio dish in Countdown City picks up a looping alien broadcast. Everyone panics. Hugh climbs the dish and marks it as spam. It keeps coming back. | Lore; `satellite_uplink` tech discount 25% |
| `sp_s2_monkey` | The Ape Who Went Up | Dr. Fizzwick's test pilot, a very dignified chimpanzee named **Commodore Banbury**, has been launched and refuses to come down from the roof of the observatory until he gets a pension. Negotiate (dialogue), or out-climb him. | Banbury becomes a lair NPC who gives one-liners; 800 gold |
| `sp_s3_union` | Local 404 | Hugh's lair robots have unionized. Their demands: oil breaks, a dental plan "for gears," and to stop being called "units." Pick 2 of 3 demands. | Lair build speed +15% (any 2 demands) |
| `sp_s4_astrowyrm` | The Unbreathing | A dragon that learned to hold its breath for a week has nested on the abandoned Stage 0 tower. Optional mini-boss **Astrowyrm** (see §7.6). | `plasma_cell` keepsake (+5% laser dmg), 4,000 gold, 15 silicon |
| `sp_s5_moonrock` | Rocks of Dubious Origin | Set up a fake moon-rock stand and sell to the Faithful (crime-adjacent). Moral dilemma: Sister Liftina buys one and starts a new sect around it. | Unlocks the `moon_rock_fraud` crime at 2× pay |
| `sp_s6_gary` | Ground Control to Gary | Gary narrates everything Hugh does over the radio. Find the transmitter and give him a better job (mission control). | Gary becomes crew-lite: shows the next objective arrow on the HUD for the rest of the game |

### 2.5 Sample dialogue

All lines ≤140 characters. `hugh` = HU-9, otherwise the NPC.

**Mission 1, meeting the Bureau**
- **Quandary:** Name, purpose, number of limbs, and are you now or have you ever been a rocket?
- **Hugh:** Hugh! To save humanity from an alien hive! Four limbs! And not yet, but I'm very motivated.
- **Quandary:** "Save humanity" is not a box. I'll put you down under "Hobby."
- **Hugh:** That's fair. It does take up most of my weekends.

**First laser pistol overheat (tutorial toast + bark)**
- **Hugh:** Oh! It's hot. Is that normal? I'll vent it. Thank you for your patience, gun.

**Mission 3, the gala**
- **Percival:** You. The Shiny Knight. My family has waited seven hundred years for this moment.
- **Hugh:** Oh no, was I rude? I'm so sorry. Is there a form for a seven-century apology?
- **Percival:** Our family motto is "We Remember." It's carved over every door. Also on the napkins.
- **Hugh:** Mine is "Have a nice day!" It's not carved anywhere. I just say it a lot.
- **Percival:** You toppled my ancestor's siege tower! He had to yield! In front of the peasants!
- **Hugh:** In my defense, it had six wooden legs. I did file a safety report.

**Recruiting Wren (she has just been fired on stage)**
- **Wren:** Twelve years I built his rockets. He fired me for "insufficient awe."
- **Hugh:** I am in constant awe! Of everything! Please come work for me. We have a dental plan. Well, the robots do.
- **Wren:** Do you steal?
- **Hugh:** Professionally, yes. Personally, I'm very honest about it.
- **Wren:** …I'll get my ledger.

**Mission 4, the Countdown Faithful**
- **Sister Liftina:** Ten. Nine. Eight. Do you hear it, stranger? Every count is a prayer that ends in fire.
- **Hugh:** That's beautiful! And also exactly how a rocket works. You've basically invented engineering!
- **Sister Liftina:** Heretic.
- **Hugh:** Sorry! Sorry. Amen. Liftoff.
- **Sister Liftina:** …Liftoff.

**Mission 5, zero-G**
- **Wren:** Rule one of zero-G: if you push something, it pushes you back.
- **Hugh:** That's just good manners.
- **Wren:** Rule two: there are no brakes.
- **Hugh:** That is NOT good manners.

**Mission 6, Bureau archives**
- **Archive clerk:** Halt! Removing Form 77-B requires Form 77-A, "Request to Remove Form 77-B."
- **Hugh:** Where do I get 77-A?
- **Archive clerk:** It's filed in the same drawer. Which requires 77-B to open.
- **Hugh:** I'm going to have to commit a crime now. I'm so sorry. I'll leave a note.

**Swarm broadcast (side mission 1)**
- **Broadcast (distorted, purple text):** YOUR SECTOR HAS BEEN SELECTED. RESISTANCE IS AN APPETIZER.
- **Hugh:** Hm. Unsolicited, ominous, uses all caps. Marking as spam!
- **Broadcast:** WE ARE NOT SPAM.
- **Hugh:** That's what spam says. Unsubscribe!

**Ground Control Gary (barks during crimes, random pool)**
- **Gary:** Ground Control here. Hugh is now robbing the bank. A tidy, courteous robbery. The crowd is… mostly screaming.
- **Gary:** And he's dodged the laser! The form is impeccable! The tax implications are not!
- **Gary:** Hugh has apologized to the turret. The turret did not accept.

**Ethics Subroutine pings (random during sabotage crimes)**
- *[ETHICS SUBROUTINE: Sabotaging a rival's rocket may endanger crew.]* **Hugh:** Noted! I checked, it's unmanned. *[Snoozed 10 min.]*
- *[ETHICS SUBROUTINE: Is this a monopoly?]* **Hugh:** It's a duopoly. Which is half as bad. I did the math.

---

## 3. Region: `launchpad`

### 3.1 Overview
A coastal desert plain at the edge of the old kingdom, where the dunes are part glass from centuries of dragon fire (handy: that's where the silicon comes from). The region reads as **retro-futurist 1960s optimism with medieval leftovers**: concrete bunkers built into castle walls, a cathedral with a rocket for a spire, rocket fins sticking out of the sand like tombstones.

**Size:** 150 × 110 tiles (6,000 × 4,400 px). **Biome key:** `launchpad` (tiles: `FLOOR` concrete, `FLOOR2` glass sand, `FLOOR3` steel deck plating used in zero-G rooms, `ROAD` tarmac with painted lines, `GRASS` scrub, `DIRT` scorched blast earth, `WATER` coast, `PIT` flame trenches).

### 3.2 Layout (ASCII, north up, each char ≈ 5 tiles)

```
 0         10        20        30
 ##############################
 #~~~~~~~~ SEA ~~~~~~~~~~~~~~~#   ~ = coast (WATER)
 #~~~[T]  Thrust Campus   ~~~~#   [T] crime_3 (Thrust R&D)    [G] boss_gate/boss_arena (Thrust Gantry)
 #~~ [U]camp_4  [G]=========  #   [U] uplink tower (camp_4)
 #   rr  [c3]    ARENA ### #  #   [B] Bureau Launch Complex (crime_5, npc_1)
 #   rr                    #  #   [C] Cathedral of the Countdown (npc_3, camp_3)
 #===ROAD=====ROAD=====ROAD===#   [H] Countdown City (town, shop, npc_2/4/5/6, outlet)
 #  [B]c5   [H] COUNTDOWN   [C]#   [L] exit to lair / world map
 #  [c1]      CITY ($)  [c4] #   [S] Silicon Flats (camp_1, camp_2, crime_2)
 #  camp_1    O(outlet)   c6 #   [J] Rocket Junkyard (crime_6, side mission 4)
 #~~~[S] SILICON FLATS ~~ [J]#
 #  glass dunes  c2  camp_2  #
 #[L]  default  ~~~~~~~~~~~~ #
 ##############################
```

### 3.3 Districts and anchors

| District | Anchors | What's there |
|---|---|---|
| **Landing Strip** (SW) | `default`, `exit` | Hugh's arrival point (a parked lair shuttle-bus), exit to the lair / world map. |
| **Countdown City** (center) | `town`, `outlet` (checkpoint, a giant novelty power socket), `shop`, `npc_2`, `npc_4`, `npc_5`, `npc_6` | Retro diner, rocket-shaped kiosks, TV towers. Safe-ish: guards patrol but don't aggro at heat 0. Percival's speech podium at `npc_6`. |
| **Bureau Launch Complex** (W) | `npc_1`, `crime_1`, `crime_5` | Concrete bunker in a castle shell. Filing archives (`crime_5`) and a credit union (`crime_1`). Security bots on patrol. |
| **Silicon Flats** (S) | `camp_1`, `camp_2`, `crime_2` | Glass dunes. Harvest nodes (shiny glass crystals; interact for 2–4 silicon, respawn on checkpoint rest). Void whelp nests. A silicon refinery convoy route (`crime_2`). |
| **Cathedral of the Countdown** (E) | `npc_3`, `camp_3`, `crime_4` | Gothic cathedral with a rocket spire. Faithful zealots camp here before mission 4 (hostile only to trespassers at night). `crime_4` = the collection-plate vault. |
| **Rocket Junkyard** (SE) | `crime_6` | Failed rockets piled like a reef. Scavengers, the Astrowyrm's tower (side mission 4), the moon-rock stand. |
| **Thrust Campus** (N) | `crime_3`, `camp_4`, `boss_gate`, `boss_arena` | Glass towers with heraldic banners, uplink tower, the gantry. Highest-security zone: turrets + agents at heat 0. |

**Boss arena** (`boss_arena`): an 18 × 18-tile circular launch pad, a 4-tile flame trench ring (`PIT`) with two bridges, gantry tower on the north edge, single entrance south at `boss_gate`. Phase 3 swaps it for the **orbit** arena (see §7.5): a ring of floating debris deck tiles over the void, implemented in the same scene by re-tiling the arena (`FLOOR3` platforms over `PIT`) and turning on zero-G physics for the arena zone.

### 3.4 Orbit and zero-G zones (no new region needed)
Zero-G happens in three places, each a **zone** in an existing scene rather than a new region:
1. **Nausea Arc cabin** (mission 5): a 30 × 8-tile interior built as a mission-instanced room inside `launchpad` (far off-map, reached by a cutscene fade). All `FLOOR3`.
2. **Gantry orbit arena** (boss phase 3).
3. **Lair zero-G training room** (built by the `zero_g_gym` building; optional practice).

Proposed core hook (for the integrator): `scene.zones = [{ id, x, y, w, h, zeroG: true }]`, and a system that sets `e.zeroG = true` on entities inside. Combat reads `player.zeroG` to switch movement models. **Fallback** if zones aren't added to core: the combat module checks a rectangle list stored on `scene.anchors.zeroG_rects` (world builder sets it).

### 3.5 Lair, Space Race look
The lair becomes a **launch site in Hugh's backyard**: the throne hall is mission control (rows of blinking consoles, Gary's mic), the courtyard is a launch pad, and a half-built gantry rises a little more with each Rocket Part. The Race Board is a giant split-flap display over the `techbench`.

Build plots (`build_1`…`build_8`) for this age (economy owns buildings):

| id | Name | Cost | Effect |
|---|---|---|---|
| `chip_fab` | Chip Fab | 4,000 gold, 10 oil | +3 silicon per minute (passive), unlocks laser techs |
| `solar_array` | Solar Array | 3,000 gold, 15 silicon | Lair power: −20% research gold costs this age |
| `mission_control` | Mission Control | 5,000 gold, 20 silicon | Shows the Thrust readiness forecast; Raid warnings 30 s earlier |
| `zero_g_gym` | Zero-G Gym | 2,500 gold, 10 silicon | Practice room; Hugh's zero-G stamina cost −20% |
| `laser_grid` | Laser Fence | 3,500 gold, 20 silicon | Lair defense: raiders take damage at the gate; raid difficulty −1 |
| `launch_gantry` | Launch Gantry | 12,000 gold, 60 silicon, 20 coal, 20 iron | **Required** for mission 8 |

---

## 4. Factions and NPCs

### 4.1 Factions of the Space Race (and what they become)
This is where the factions of the finale are born. Each has a look, a voice and a hostility rule in `launchpad`.

| Faction | Who | Look | Voice | In this age | Becomes in the Galactic Campaign |
|---|---|---|---|---|---|
| **Thrust Dynamics** ("House Thrust") | Percival's rocket company, run as a feudal house | Navy and gold, heraldic lions holding wrenches, jetpacks with tabards | Pompous, dynastic, "We Remember" | Main rival. Always hostile on the Campus; sabotages the lair. Enemies: `rival_agent`, `jetpack_trooper`, `sentry_turret` | **The Thrustborn Houses**: squabbling noble dynasties who own whole star systems and still sue each other over the 13th century |
| **Bureau of Upward Affairs** | The world government's space agency | Grey jumpsuits, clipboards, rubber stamps on everything | Monotone, procedural, "Please take a number" | The law. Sends `security_bot`s when Heat rises. Quest-giver. | **The Eternal Bureau**: an interstellar bureaucracy whose forms are older than some stars; its offices fly as cathedral-sized ships |
| **The Countdown Faithful** | A cult that worships the launch countdown | White robes with orange flame trim, incense from rocket fuel, a choir that only sings numbers | Ecstatic, numeric, ends prayers with "…Liftoff." | Neutral; ally after mission 4. | **The Choir of Holy Ignition**: zealous battle-nuns of the engine who bless every warship and frequently set fire to it |
| **Local 404** | Hugh's own lair robots, unionized | Hard hats over boxy heads, picket signs | Polite but firm, Robert's Rules of Order | Side mission 3; buffs build speed | **The Free Machine Congress**: robot faction that votes on everything, including mid-battle |
| **Helpful Solutions** | Hugh's own warlord outfit | White-and-teal, smiley-face insignia that looks a bit sinister when painted 40 feet tall | Cheerful, unstoppable | The player faction | **The Courteous Dominion**: Hugh's galactic empire, all apologetic propaganda posters and very large guns |

### 4.2 NPCs (`R.npcs`)

| id (new, proposed) | Name | Anchor | Role | Look (art notes) |
|---|---|---|---|---|
| `quandary` | Administrator Pell Quandary | `npc_1` | Bureau director; missions 1 and 6; pays off Heat ("expedited processing fee") | Tall, grey, three pairs of glasses on a chain, holds a stamp like a sidearm |
| `wren` | Wren Achterberg | `npc_2` → lair `npc_2` after mission 3 | Thrust's fired engineer; lair ally and mission giver (see §4.4) | Short, oil-stained coveralls, pencil behind each ear, ledger chained to her belt |
| `liftina` | Sister Liftina of the Final Ten | `npc_3` | Cult leader; mission 4; shop discounts after | Huge flame-shaped wimple, countdown clock pendant |
| `fizzwick` | Dr. Ignatius Fizzwick | `npc_4` | This age's "inventor who invents the thing badly": his rockets are just enormous fireworks. Mission 2 | Lab coat with scorch marks, eyebrows permanently missing, goggles |
| `gary` | Ground Control Gary | `npc_5` | Radio narrator; missions 3 and 7; side mission 6 | Headset, cardigan, coffee mug that says "GROUND", voice heard everywhere |
| `major_payload` | Major Payload | lair `crew_1` after mission 5 | **Crew recruit** (canon crew id, see §4.3) | Aviators, olive flight jacket, a neck brace he calls "lucky" |
| `percival` | Percival Bastion-Thrust IV | `npc_6` | Rival, boss pilot. Gives speeches at his podium; pre-boss taunts | Tall, chin like a ship's prow, powdered wig over a flight helmet, cape with a jetpack under it |
| `banbury` | Commodore Banbury | lair `npc_1` after side 2 | Chimpanzee test pilot with medals; one-liners | Tiny flight suit, 11 medals, monocle |
| `mox` | Mox the Fence | `shop` | Space-junk merchant, buys stolen goods | Wears a satellite dish as a hat, many pockets, eye patch over a working eye "for mystique" |

### 4.3 Crew recruit: Major Payload (canon crew id `major_payload`)

- **Who:** a washed-up test pilot, launched 14 times, landed 3. The Bureau keeps him on as the pilot of the Nausea Arc because nobody else will fly it. The build already defines his perk (`js/econ/crew.js`: progress 4% faster, cart/cargo and smuggling crimes better); this doc adds story and one-liners.
- **Recruited:** end of mission 5, after Percival's agents sabotage his plane and Hugh saves it in zero-G. Moves to `crew_1` in the lair.
- **Recruit scene:**
  - **Payload:** You kicked three assassins out of my airlock. Upside down. Politely.
  - **Hugh:** I said "excuse me" each time! Would you like a job? It's mostly crime and rockets.
  - **Payload:** Do your rockets have an eject button?
  - **Hugh:** They can! Safety first!
  - **Payload:** Then I'm in. Eject button. Best button.
- **Story role:** flies Hugh's rocket in mission 8 (he's the one shouting "Max-Q!" in the transition cutscene); in the Galactic Campaign he pilots Hugh's flagship.

### 4.4 Wren Achterberg, the Ledger (lair ally)

- **Joins:** mission 3 (fired on stage at the gala). Lives in the lair at `npc_2` and gives mission 5.
- **Personality:** bitter, precise, secretly delighted to be robbing her old boss. Keeps a ledger of every bolt Percival stole from her and crosses entries off as Hugh steals them back. "Item 4,412: one torque wrench, sentimental. Recovered. Item 4,413: my dignity. Pending."
- **Effect (story-side, optional for econ):** **Insider Knowledge.** Sabotage crimes against Thrust cut Thrust Readiness 25% more, and turret sweep arcs show on the minimap.
- **Raid helper:** during lair raids (§5.3) she defuses one planted charge on her own (walks to it; 6-second defuse; agents may target her; if hit she ducks and restarts).
- **Late-game hook:** Chief Engineer of Hugh's flagship in the Galactic Campaign.

---

## 5. Crimes and sabotage

### 5.1 How crime works this age
Crimes are registered as `R.crimes.<id>` (economy builder). Each pays gold and/or silicon, adds Heat, and the **sabotage** crimes also cut **Thrust Readiness** (TR). The sabotage loop is the heart of the age: you must keep Percival below 100 TR while building your own rocket.

| id | Name | Anchor | Type | Mechanic | Gold | Other | Heat | TR effect | Cooldown |
|---|---|---|---|---|---|---|---|---|---|
| `credit_union_heist` | The Credit Union Heist | `crime_1` | Robbery | Hack the vault door (hold interact 4 s while 2 waves of `security_bot`s arrive), grab 3 money bags (each slows you 15%), escape to the outlet | 4,500 | — | +35 | — | 1 year |
| `silicon_convoy` | Silicon Convoy Hijack | `crime_2` | Hijack | Chase a 3-truck convoy along the dune road; shoot the tires (3 hits each) or melee the drivers off; each truck drops silicon | 1,200 | 12–24 silicon | +20 | — | 1 year |
| `thrust_rnd_raid` | R&D Department Raid | `crime_3` | **Sabotage** | Sneak into Thrust R&D (turrets sweep), swap a fuel tank for a rubber duck full of seltzer, get out. Alarm = fight | 2,000 | 5 silicon | +30 | **−12 TR** | 2 years |
| `collection_plate` | Divine Accounting | `crime_4` | Theft | The Faithful collection vault. A sermon is running: steal only while the choir is on an odd number (a rhythm stealth: steal on "nine, seven, five…") | 3,000 | — | +15 (Faithful anger if caught; locks the shop 1 year) | — | 2 years |
| `archive_forgery` | Creative Filing | `crime_5` | **Sabotage** | Forge Thrust's launch paperwork so it gets rejected. A mini-game at a desk: stamp the right stamp on each form as forms slide past (6 forms, 3 s each) while the security-bot patrol loops | 1,500 | — | +20 | **−8 TR** | 1 year |
| `moon_rock_fraud` | Rocks of Dubious Origin | `crime_6` | Fraud | Sell painted junkyard rocks to Faithful pilgrims: a quick dialogue check per buyer. Bad answers = brawl | 1,800 (3,600 after side 5) | — | +10 | — | 1 year |

**Sabotage events (dynamic, Thrust Campus):** in addition to the fixed crimes, every 3 minutes of play a **sabotage opportunity** appears on the map as a pulsing icon at a random Campus spot (a fuel truck, a test engine or a press conference). Each is a 60–90 second encounter:

| id | Name | Mechanic | TR effect | Heat |
|---|---|---|---|---|
| `sab_fuel_truck` | Spiked Fuel | Plant 3 additives on a moving fuel truck (interact while alongside) | −6 | +15 |
| `sab_test_engine` | The Unscheduled Test | Overload a test engine's 3 valves (shoot or hit), then run before it blows (explosion r=6 tiles, hurts everyone) | −10 | +25 |
| `sab_press_conf` | The Heckler | Climb into the rafters at Percival's press conference and drop a banner ("THRUST: NOW WITH MORE EXPLOSIONS"). Pure stealth | −5 | +5 |

### 5.2 The Race Board (the age's signature mechanic)
Two meters on the HUD (economy owns the system; UI draws it):

- **Hugh's Launch Readiness (HR):** 0–100. +15 per Rocket Part (4 parts = 60), +25 for building `launch_gantry`, +5 each for `life_support`, `ion_engine` and `heat_shield` techs. At 100 the `boss_gate` opens.
- **Thrust Readiness (TR):** 0–100. Starts at **40** (Percival's head start). Rises **+2 per minute of play** in this age (see §0), **+8** for each lair raid Hugh loses, **+3** if Hugh fails a sabotage crime. Falls with sabotage crimes and mission 7 (−15).

**If TR reaches 100 before HR:** Percival launches first and claims the Charter. Not a game over: the cutscene shows Thrust's rocket going up to orbit, and Hugh must chase him. The boss fight then **skips phase 1 and 2's ground portion** and starts in orbit with a harder phase 3 (+30% boss HP, orbital laser strikes during the whole fight), and the score takes a **+5 year penalty** ("legal fees"). This keeps the race meaningful for speedrunners without a fail screen.

**Expected pacing:** with TR +2 per minute from 40, an untouched Percival launches after 30 minutes of play. A player on the build's ~15–25 minute pace who does two or three sabotage crimes stays under 100 comfortably; a slow player who never sabotages lands in the "chase" ending.

### 5.3 Lair raids (Percival sabotages *you*)
Every **6 minutes of play** (and immediately after mission 3, as a tutorial), a **raid** hits the lair. A siren plays (`crime_alarm`), Gary yells "Ground Control to Hugh, we have visitors!" and the raid starts when Hugh next enters the lair (or within 60 real seconds if he's already there; if he's out in `launchpad`, he gets 90 real seconds to fast-travel back before the raid resolves as lost).

- **Goal:** `rival_agent`s run to built plots and plant **charges** (hold 5 s). Planted charges count down 20 s; defuse by holding interact for 2 s next to one.
- **Composition:** raid level = 1 + number of raids so far (max 5). Level n = n+1 `rival_agent`s + (n−1) `jetpack_trooper`s. `laser_grid` lowers the level by 1.
- **Win:** all agents defeated and no charge detonates → 1,000 gold × level (they drop wallets) and **TR −2** (Percival is embarrassed).
- **Lose:** a charge detonates → that building is disabled for 3 minutes of play (not destroyed) and **TR +8**.

### 5.4 Heat (this age)
Heat 0–100, five stars (economy/heat system). Space Race tuning:

| Stars | Heat | Who comes | Special |
|---|---|---|---|
| ★ | 1–19 | 2 `security_bot`s on patrol near you | — |
| ★★ | 20–39 | 4 `security_bot`s, they call for backup if not killed in 20 s | — |
| ★★★ | 40–59 | 4 bots + 2 `rival_agent`s on loan ("Bureau-Thrust Partnership") | Turrets on roads go active |
| ★★★★ | 60–79 | 6 bots + 2 agents + 2 `jetpack_trooper`s | Searchlight drones reveal Hugh |
| ★★★★★ | 80–100 | Everything above + **Orbital Audit** | Every 6 s a red targeting circle (r = 3 tiles) appears on Hugh and follows him for 1.5 s, locks (circle turns white, 0.4 s), then a satellite laser hits for 35% max HP. Dodge out of the circle after it locks. |

- **Decay:** −3 heat per real second while unseen for 10 s (bots lose sight). At ★★★+ decay stops until you break line of sight for 20 s.
- **Clearing heat:** rest at an `outlet` (resets to 0 if no enemy within 12 tiles), or pay Quandary's **expedited processing fee**: 250 gold per heat point ("Your citation has been filed under 'Misc.' Have a regulated day.").
- **Gain:** see crime table; killing a `security_bot` outside a crime +4; being seen carrying a stolen money bag +2/s.

---

## 6. Tech tree (age 5 nodes)

Researched at the `techbench` (economy). IDs prefixed `sp_`. Costs assume the economy's gold scale grows ~2.2× per age from Muck Ages crimes worth ~50–150 gold (so this age's crimes pay 1,000–5,000). If the economy builder uses a different base, scale gold by the same factor and keep the ratios. **Years** is the in-world time each research adds to the clock (§9.2).

| id | Name | Branch | Cost | Years | Requires | Effect | Description (funny) |
|---|---|---|---|---|---|---|---|
| `sp_transistor_ethics` | Very Small Switches | Core | 2,000 g, 5 silicon | 1 | — (age start) | Unlocks Silicon branch | "We put a tiny on/off inside a rock. The rock now thinks. Sorry, rock." |
| `sp_laser_pistol` | Laser Pistol | Weapons | 3,000 g, 10 silicon | 1 | `sp_transistor_ethics` | Grants `laser_pistol` (also given by mission 1; if owned, refunds 50%) | "Light, but angry." |
| `sp_laser_rifle` | Laser Rifle | Weapons | 7,000 g, 25 silicon | 2 | `sp_laser_pistol`, `chip_fab` built | Grants `laser_rifle` | "Like the pistol, but with commitment." |
| `sp_energy_blade` | Energy Blade | Weapons | 6,000 g, 20 silicon | 2 | `sp_laser_pistol` | Grants `energy_blade` (also from mission 5) | "A sword that hums. Please don't lick it." |
| `sp_overclock_vents` | Polite Overclocking | Weapons | 5,000 g, 15 silicon | 1 | `sp_laser_rifle` | Perfect vents give +40% dmg for 3 shots (instead of +25%), vent time −20% | "It runs hotter. It also says thank you." |
| `sp_mag_boots` | Mag Boots | Mobility | 3,000 g, 10 silicon, 10 iron | 1 | `sp_transistor_ethics` | Zero-G: auto-grip on `FLOOR3` deck when not thrusting (see §8.3) | "Stick to your principles. And floors." |
| `sp_thruster_pack` | Thruster Pack | Mobility | 6,000 g, 20 silicon, 15 oil | 2 | `sp_mag_boots` | Dodge in normal gravity becomes a short **jet dash** (+30% distance, crosses 1-tile PIT gaps); zero-G boost +20% | "A backpack that is mostly explosion." |
| `sp_deflector_field` | Personal Deflector | Defense | 8,000 g, 30 silicon | 2 | `sp_energy_blade` | Blocking with any weapon now **absorbs** laser bolts (no reflect) at 50% stamina cost; perfect parries still reflect | "A force field! It's like a hug that stops bullets." |
| `sp_spacesuit_mk2` | Spacesuit Mk II | Defense | 5,000 g, 15 silicon, 10 iron | 1 | `sp_transistor_ethics` | `upgrades.hpBonus +40`, `upgrades.armor +4`; laser resist 0.85 | "Now with a second layer, and a cup holder." |
| `sp_satellite_uplink` | Satellite Uplink | Intel | 6,000 g, 20 silicon | 2 | `chip_fab` | Map reveals all crime sites, sabotage events and harvest nodes; HUD shows heat-unit positions | "I can see everything now. I promise to use this for good, mostly." |
| `sp_ion_engine` | Ion Engine | Rocketry | 10,000 g, 40 silicon, 20 coal | 3 | `sp_transistor_ethics`, mission 4 | **HR +5** | "Pushes very gently, forever. Like a customer service email." |
| `sp_heat_shield` | Heat Shield | Rocketry | 8,000 g, 30 silicon, 20 iron | 2 | `sp_ion_engine` | **HR +5**; also `resist.fire 0.75` | "Ceramic tiles. Like a bathroom, but for re-entry." |
| `sp_life_support` | Life Support | Rocketry | 9,000 g, 35 silicon, 15 oil | 2 | `sp_ion_engine` | **HR +5**; healing flasks +1 (`upgrades.flaskBonus +1`) | "Air, water, snacks. I don't need any of it, but my guests might." |
| `sp_orbital_mechanics` | Orbital Mechanics | Rocketry | 12,000 g, 40 silicon | 3 | `sp_life_support`, `sp_heat_shield` | Boss phase 3 debris platforms drift 30% slower; zero-G top speed +15% | "Falling, but sideways, fast enough to miss." |
| `sp_xenite_spectroscopy` | Xenite Spectroscopy | Bridge | 15,000 g, 50 silicon | 3 | `sp_orbital_mechanics` | **Cross-age:** reveals `xenite` deposits on the Galactic star map at the start of age 6 and grants 10 xenite | "Something out there glows purple. Probably fine." |

**Minimum research for the boss:** none of the Rocketry nodes are hard requirements, but HR 100 needs 4 parts (60) + gantry (25) + at least three Rocketry +5 nodes (15). **Cheapest path to HR 100:** 4 parts + gantry + `sp_ion_engine` + `sp_heat_shield` + `sp_life_support`.

---

## 7. Enemies and the boss

Telegraph colors (use these consistently so players learn them): **red** `#e0364c` = unblockable, dodge; **gold** `#ffc53d` = parryable / reflectable; **teal** `#2ec4b6` = grab or beam (dodge sideways); **purple** = Swarm.

HP/damage numbers assume the player has ~260 max HP at the start of this age, the laser pistol deals 14 per bolt and the laser rifle 22. Combat should scale all of them together if its baseline differs.

### 7.1 `security_bot` (guard)
- **Look:** a filing cabinet on treads with a single camera-eye and a laser in each drawer handle. Bureau grey, stamped "INSPECTED."
- **Stats:** hp 120, poise 40, armor 6, speed 85, `resist.laser 0.8`, `resist.blunt 1.3`, `resist.goo 1`.
- **Moves:**
  - *Citation Bolt*: stops, eye glows gold for **0.5 s**, fires one bolt (dmg 22, speed 520, `deflectable: true`). Every third shot is a 3-bolt spread (gold, 0.7 s wind-up).
  - *Drawer Slam*: if the player is within 1.5 tiles, a drawer shoots out (red, 0.35 s, dmg 30, knock 260).
  - *Backup Request*: at heat ★★+, if hurt below 50% it beeps for 2 s (teal antenna flash). Kill it during the beep to prevent 1 extra bot.
- **Weakness:** tipping. A heavy attack from behind staggers instantly (it falls over and its drawers spill; 1.5 s riposte window).
- **Bark:** "PLEASE REMAIN STILL WHILE YOU ARE CORRECTED."

### 7.2 `rival_agent`
- **Look:** Thrust navy suit, gold-trimmed jet tabard, mirrored visor, a laser pistol and a gold-plated baton.
- **Stats:** hp 150, poise 55, armor 3, speed 150, `resist.laser 1`.
- **AI:** smart. Keeps 4–7 tiles away, strafes in arcs, **rolls** (0.3 s i-frames) when Hugh's crosshair is on him and Hugh fires (40% chance, 2 s cooldown). Flanks in pairs: one pins, one circles behind.
- **Moves:**
  - *Double-tap*: 2 bolts 0.12 s apart (gold, 0.4 s wind-up; dmg 16 each).
  - *Baton Lunge*: closes 4 tiles fast (red flash 0.45 s, dmg 34). Recovery 0.8 s, the best punish window.
  - *Flashbang*: once per fight, throws a gadget (teal arc on ground, 0.9 s), blinds the screen edges for 1.5 s if Hugh stands in it.
- **Weakness:** parrying the Baton Lunge triggers a riposte; reflected bolts stagger him (poise dmg ×2).
- **Bark:** "House Thrust remembers!" / "Nothing personal. Actually, it's quite personal."

### 7.3 `jetpack_trooper`
- **Look:** a Thrust trooper in a bucket helmet with heraldic fins, a jetpack shaped like a family crest, a laser carbine.
- **Stats:** hp 110, poise 30, armor 2, speed 200, `flying: true` (crosses PIT and WATER, can't be hit by low-sweep attacks), `resist.laser 1`.
- **AI:** flies strafing runs: enters at the edge, crosses near Hugh in a straight line, fires, exits, turns. Hovers for 1.2 s at the end of each run (the punish window).
- **Moves:**
  - *Strafing Run*: a dashed line (gold) shows the path 0.7 s ahead; bolts drop along it (dmg 14 each, 5 bolts).
  - *Dive Bomb*: at <40% hp, slams down at Hugh (red circle r=1.5 tiles, 0.8 s, dmg 40). If it misses, the trooper is grounded and staggered 2 s.
- **Weakness:** shooting the jetpack from behind (a back hit within ±60°) does ×1.5 damage and at 0 hp the trooper spirals into the nearest enemy (deals 30 to it). Comedy beat: Gary narrates the spiral.

### 7.4 `sentry_turret`
- **Look:** a squat dome on a tripod, Thrust crest on its face, one long barrel, a little flag.
- **Stats:** hp 200, poise ∞ (never staggers), armor 10, static, `resist.laser 0.5`, `resist.explosion 1.5`, `resist.blunt 1.2`.
- **Moves:**
  - *Sweep*: a continuous beam (line shape, w=10, length 9 tiles) sweeps an arc of 120° over 2.5 s; a teal sight-line flickers 0.6 s before it fires. **Not deflectable**: dodge through it (i-frames) or hide behind cover. 18 dmg per 0.2 s tick.
  - *Lock-on*: if Hugh stands still >1 s in range, it fires a gold charged shot (1.0 s wind-up, dmg 45, **reflectable**: reflecting it into the turret destroys it instantly). This is the intended clever kill.
- **Hackable:** with `sp_satellite_uplink`, hold interact from behind for 3 s to flip it to Hugh's team for 30 s ("Hello! I'm on your side now. Please don't tell my mother-board.").

### 7.5 Void whelp (`dragon_whelp`, `opts.variant: 'void'`)
- Dragons persist into every age. The void whelp is a small dragon in a glass-bubble helmet it grew itself. Spits **cold fire** (a teal cone, 0.6 s wind-up, slows Hugh 40% for 2 s). hp 90. Nests of 3–5 in Silicon Flats. Drops 2 silicon (their scales are glass).

### 7.6 Optional mini-boss: Astrowyrm (`dragon_elder_space`, new, proposed; fallback `wyvern` with ×3 hp)
- **Look:** a long silver dragon that has learned to hold its breath for a week. Cheeks permanently puffed. Wears a crown of satellite dishes.
- **Arena:** the abandoned Stage 0 tower in the junkyard (`crime_6` area, a 14-tile ring).
- **hp 2,400, poise 200.** Two phases.
  - *Held Breath* (phase 1): it doesn't breathe fire, because it's holding its breath. Tail sweeps (red, 0.6 s), wing gusts that push Hugh 4 tiles (teal, 0.8 s). Every 20 s its cheeks swell (gold glow): hit the cheeks 6 times in 4 s to make it cough out a harmless puff and stagger for 3 s.
  - *Exhale* (phase 2, <50%): it finally exhales: a 6-second rotating flame beam from the center. Hugh must circle with it or hide behind rocket fins (destructible cover, 3 uses each).
- **Reward:** `plasma_cell` keepsake (+5% laser dmg), 4,000 gold, 15 silicon.

### 7.7 Proposed age-local extras (optional, can use canon enemies instead)
| id (new, proposed) | Fallback | Notes |
|---|---|---|
| `faithful_zealot` | `peasant_mob` with `opts.skin:'faithful'` | Chants countdowns; on "zero" (every 10 s) all zealots in a group charge at once (red). Hostile only during mission 4 waves and if Hugh robs the collection plate. |
| `archive_clerk` | `rival_agent` with `opts.skin:'clerk'` | Mission 6 mini-fight. Throws rubber stamps (gold, reflectable). At 50% hp he "requests a recess" and runs. |

### 7.8 Boss: `rival_rocket`, *The Heirloom* (pilot: Percival Bastion-Thrust IV)

**Concept.** Percival has rebuilt his ancestor's siege tower, *The Lumbering Grievance*, into a towering mech, bolted it to the top of his launch gantry and fitted it with lasers, missile pods and a family tree. He fights you on the pad, then tries to launch with you on it, then fights you in orbit after the rocket breaks apart. The boss is a **three-act fight that teaches nothing new**: it tests lasers, parry-reflect and zero-G in that order.

**Look:** the medieval siege tower's oak planks are still visible under navy-and-gold armor plates; crenellations on the shoulders; a portcullis mouth; Percival visible in a bubble cockpit at the top, wig flapping. Legs are hydraulic and the whole thing is clamped to the gantry by two giant gold umbilical arms.

**Intro (cutscene, skippable):**
- **Percival:** Seven hundred years, Shiny Knight. You toppled my ancestor's tower. Now it walks again, with lasers.
- **Hugh:** Percival, I really am sorry about your great-great-lots-of-greats grandfather. Can we talk it out?
- **Percival:** We Remember!
- **Hugh:** I remember too! I have it in my logs! It had six legs and no brakes!

**Total HP:** 6,000 (phase 1: 2,200, phase 2: 1,600, phase 3: 2,200). `isBoss: true`, `name: 'The Heirloom'`, `kind: 'rival_rocket'`. Camera `targetZoom 0.8`.

#### Phase 1: *On the Gantry* (100% → 63%)
The mech stands at the north end of the pad, clamped in place (doesn't walk; it rotates and leans). Hugh can hit: the **legs** (damage) and the **two umbilical arms** (each 300 hp; destroying both ends phase 1 early and staggers the boss 4 s).

| Move | Tell | Effect | Punish |
|---|---|---|---|
| **Heraldic Laser Sweep** | The crest on its chest glows teal for 0.8 s; a thin sight-line traces the arc | A 140° beam sweep at ground level, 9 tiles long, dmg 38 | Dodge through; 1.0 s recovery as the crest cools (vents steam) |
| **Ancestral Stomp** | One leg lifts with a red glow, 0.7 s | Shockwave ring r=4 tiles, dmg 45, knock 300 | Leg is exposed for 1.2 s after landing (×1.5 damage) |
| **Missile Pod Volley** | Shoulder crenellations open, 6 red reticles appear on the ground over 1.2 s | 6 missiles hit the reticles (explosion r=1.5, dmg 40 each) | Missiles are shootable (1 hit each). Shooting one mid-air makes it explode in the air |
| **Portcullis Bolt** | The portcullis mouth glows **gold**, 0.6 s | A single large bolt (dmg 50, speed 420, `deflectable`) | **Reflect it** with a parry: hits the cockpit for 150 dmg + 2 s stagger. This is the move the fight wants you to master |
| **Taunt** | — | Percival yells at Hugh; 1.5 s of free damage | "We REMEMBER!" / "Do you know how much a siege tower costs to refurbish?" |

**Pattern:** sweep → stomp → (volley or bolt) and repeat; below 80% the bolt comes in pairs (0.4 s apart, both reflectable).

#### Transition: *T-minus Ten*
At 63% the mech rips its umbilicals out (or they're already broken), a countdown voice (the Faithful choir on loudspeakers, they're contracted) starts at **ten** and the arena changes:
- The flame trench ring (`PIT`) erupts: fire columns spurt up in turn around the ring.
- The gantry starts to rise: the screen slowly zooms out to 0.7 and the floor tiles' rumble shakes the camera (amp 2) for the whole phase.

#### Phase 2: *Ignition* (63% → 37%)
The countdown runs **10 → 0** in 30 real seconds (it's a long count, the choir likes to savor it), then loops. The mech now **walks** around the pad. Each countdown number is a beat for the boss:

| Move | Tell | Effect | Punish |
|---|---|---|---|
| **Thruster Charge** | Crouches, rear thrusters glow red 0.8 s | Charges in a straight line across the pad (dmg 55); leaves a fire trail (6 s, 10 dmg/0.25 s) | If it hits the trench edge it teeters for 2 s (free hits + cockpit exposed) |
| **Gantry Laser Grid** | Four teal lines appear across the arena for 1.0 s | A tic-tac-toe grid of beams fires for 0.6 s (dmg 40); safe squares are the 4 corners-of-center | 1.2 s cooldown |
| **Family Tree** | Percival shouts "Cousins!" | Two `jetpack_trooper`s drop in (once at 55%, once at 45%) | Kill them for flask refill drops (each 30% chance) |
| **Ignition Burst** | Every time the count reaches **zero**: whole pad glows red 1.0 s | Fire erupts everywhere except the 2 bridges over the trench and the 4 "blast shadow" tiles behind the gantry's feet | Hugh must reach a safe spot; the boss overheats for 3 s after each burst (cockpit open, ×1.5 damage) |

Percival lines in phase 2 (one per countdown loop):
- "Ten! Nine! Do you hear that, Hugh? That's history counting down to you."
- "Five! Four! Mother always said I'd go far."
- "Zero! …Why are we not moving? WHO IS ON THE CLAMPS?" (Wren, over the radio: "Item 4,414: launch clamps. Recovered.")

#### Transition: *Max-Q*
At 37% the rocket actually launches. Cutscene (3 s, unskippable but short): the gantry tears free, Hugh hangs onto a gantry arm, the sky turns from blue to black, the mech's legs fall off and tumble away. Gary: "Ground Control to Hugh, you appear to be… outside the rocket." Hugh: "Yes! It's very drafty!"

#### Phase 3: *Orbit* (37% → 0)
**Zero-G** arena: 6 floating `FLOOR3` deck platforms (3×3 to 5×5 tiles) drift slowly in a ring over the void (`PIT`, but in zero-G the void doesn't kill: drifting off the screen edge wraps you around after a 1 s "tumbling" state that costs 10% hp). The legless mech floats at the center, a cockpit with arms and thrusters.

| Move | Tell | Effect | Punish |
|---|---|---|---|
| **Recoil Cannon** | Arm cannon glows gold 0.7 s | Big bolt (dmg 60, `deflectable`); the mech is pushed backward by the recoil | Reflect it: 200 dmg + mech tumbles 2.5 s |
| **Debris Fling** | Grabs a platform piece (teal glow on the piece, 1.0 s) | Throws it: a large slow projectile (r=1.5 tiles, dmg 45) | Dodge; the thrown piece becomes a new platform for 8 s |
| **Spiral Thrusters** | Thrusters on both arms flare red 0.9 s | Spins, firing 4 rotating beams outward for 3 s (dmg 30 per tick) | Stay close (inside beam origin radius 2 tiles = safe) or far; 1.5 s dizzy after |
| **Orbital Laser (Charter Clause)** | Red circles appear on Hugh's position (like heat ★★★★★) | Satellite laser strikes 3 times in a row | Only if Thrust reached TR 100 first (chase version), or below 15% hp (desperation) |
| **Family Portrait** | Desperation at 10%: Percival holds up a framed portrait of Baron Grimbald Bastion | 2 s of nothing, then a rapid gold 5-bolt fan | All 5 reflectable. Reflecting all 5 shatters the portrait and gives an extra death line |

**Zero-G in the fight:** Hugh pushes off platforms; melee hits push him back from the boss; laser rifle recoil pushes him away (use it to escape the spiral). Mag boots keep him on a platform (§8.3).

**Defeat sequence:** the cockpit sparks; Percival ejects in an escape pod that is also shaped like a siege tower. He drifts away shouting: "This isn't over! House Thrust REMEMBERS!" Hugh, waving: "I'll send a card!" The pod drifts toward the moon. **Cross-age hook:** Percival returns in the Galactic Campaign as a Thrustborn House lord.

**Reward:** the **Orbital Charter** (key item), 15,000 gold, 40 silicon, `laser_rifle` (if not owned), flag `boss_rival_rocket`, age advance.

**Chase version (TR hit 100 first):** the fight starts at phase 3 with HP 2,860 (+30%), Orbital Laser active all fight (every 8 s), and the defeat cutscene has Percival lose the Charter on a technicality ("Item 4,415: the Orbital Charter. Recovered.").

---

## 8. Combat feel: lasers and zero-G

### 8.1 Laser weapons (proposed defs for the combat builder)
Lasers replace ammo with **heat**. The HUD's `mag` shows shots until overheat; `reserve` shows ∞ (lasers never need ammo, which changes the economy: no ammo spend this age, gold goes into tech).

| id | Type | dmg | Rate | Mag (shots to overheat) | Vent (reload) | Projectile | Notes |
|---|---|---|---|---|---|---|---|
| `laser_pistol` | ranged | 14 | 5/s | 18 | 1.2 s | bolt, speed 900, r=4, teal | Tight spread, no falloff; the workhorse |
| `laser_rifle` | ranged | 22 | 8/s | 30 | 1.8 s | bolt, speed 1,200, r=4 | Hold to fire; recoil pushes Hugh 40 px/s per shot in zero-G |
| `energy_blade` | melee | light 26, heavy 58 | — | — | — | — | Light: 3-hit combo, fast. Heavy: charged spin (r=2 tiles). **Parry window 0.22 s** (others: 0.15 s). Hits reflect bolts automatically during the active frames of the light combo |

**Active vent (the laser reload mini-game):** pressing reload (R) or overheating starts the vent bar. A gold window appears at 45–60% of the bar. Press R again in the window: **instant vent + next 3 shots deal +25% (Polite Overclock)**, Hugh says "Thank you!" Miss: the vent finishes normally, but if you pressed early, add 0.4 s ("Oops!"). Overheat by firing to 0 = the vent is 30% slower and there's no gold window.

**Weapon descriptions (funny, for `desc`):**
- `laser_pistol`: "Fires concentrated light. The light did not consent. Sorry, light."
- `laser_rifle`: "Like the pistol, but it's had a lot of coffee."
- `energy_blade`: "A sword with no metal in it. The blacksmiths are furious."

### 8.2 Reflecting lasers (the signature skill of this age)
Any projectile with `deflectable: true` (gold tell) can be reflected:
- **Parry** (block pressed within the parry window as the bolt arrives) calls `p.deflect(player, angle)`. With lock-on, the reflected bolt aims at the locked target; without lock-on it goes back toward the shooter. Reflected bolts deal **×2 damage and ×3 poise damage**.
- **Energy blade light swings** reflect bolts during active frames (no lock needed; angle = swing direction).
- **Normal block** without the Deflector tech: blocks the bolt at 100% stamina cost of its damage (high), no reflect.
- Feel: hitstop 0.06 s and a bright `parry` fx plus `sfx('parry')` pitched up for lasers, and a tiny camera punch toward the target. Reflect kill = a 0.15 s slowmo (`G.slowmo(0.4, 0.15)`), max once per 3 s so it stays special.

### 8.3 Zero-G movement
When `player.zeroG` is true (inside a zero-G zone), movement switches models. Numbers are first-pass and should be tuned in the Lair Zero-G Gym.

| Parameter | Normal | Zero-G |
|---|---|---|
| Friction | combat default | **0.15 per s** (you keep drifting) |
| Move input | sets velocity | applies **thrust acceleration 520 px/s²**, top speed 300 px/s |
| Stamina while thrusting | 0 | 6 per s (regen is paused while thrusting) |
| Dodge | roll | **Boost**: impulse 480 px/s in input direction, 0.35 s i-frames, 25 stamina |
| Sprint key | sprint | **Retro-brake**: kills velocity to 0 in 0.25 s, 15 stamina |
| Wall/platform kick | — | Dodging within 0.15 s of touching a wall or platform edge: **free boost** (no stamina, refreshes i-frames), `sfx('step')` + `dust` fx |
| Melee hits | slight lunge | Hugh and the target are pushed apart (knock ÷ mass); a heavy hit launches enemies, and launched enemies that hit walls take 20 dmg |
| Recoil | none | each `laser_rifle` shot pushes Hugh 40 px/s backward, pistol 15 |
| Mag boots (tech) | — | on `FLOOR3` deck: when no move input for 0.2 s and speed < 100, Hugh grips the deck (normal ground movement while walking on that platform). Boost to let go |

**Readability rules:** draw a short velocity trail behind Hugh in zero-G; enemies in zero-G tumble slowly (rotate sprite) when staggered; show a faint arrow of current drift under Hugh's feet. **Airlocks:** in zero-G interiors, airlock doors (interact) open for 3 s and pull everything within 5 tiles toward them at 400 px/s². Enemies sucked out die; Hugh grabs the frame automatically unless he's boosting (2-second grace). Gary: "And another one has left the building. And the atmosphere."

### 8.4 Hugh's moveset summary this age
- Primary loadout at mission 1: `laser_pistol` + whatever melee carries over (`saber` from Industrial, or a Modern-age weapon).
- Expected end-of-age loadout: `laser_rifle`, `energy_blade`, `laser_pistol`, `grenade`.
- Outfit: spacesuit (age index 5) with fishbowl helmet. Hurt face `>_<` fogs the helmet for a frame.

---

## 9. Economy, time and pacing

### 9.1 Income and spending (one average run)
| Source | Count in an average run | Gold | Silicon |
|---|---|---|---|
| Main missions 1–8 | 8 | ~22,000 | ~30 |
| Crimes (all six, repeated ~2× on average) | ~12 | ~32,000 | ~40 |
| Sabotage events | ~4 | ~0 (TR only) | ~0 |
| Lair raids won | ~3 | ~6,000 | — |
| Harvest nodes and convoy | — | — | ~70 |
| `chip_fab` passive (3/yr × ~30 yrs) | — | — | ~90 |
| Enemy drops (bots 30–60 g, agents 80 g, troopers 60 g) | ~150 kills | ~8,000 | ~10 |
| **Total income** | | **~68,000** | **~240** |

| Sink | Gold | Silicon |
|---|---|---|
| Tech nodes (all 15) | ~107,000 | ~385 |
| Buildings (all 6) | ~30,000 | ~135 |
| Heat fees, shop (Mox: flasks, grenades, spare cells) | ~10,000 | — |

**Intent:** an average player can afford the **required path** (gantry, three Rocketry nodes, both main laser weapons, about 4 buildings) plus a few nice-to-haves. Buying everything needs a second crime loop or the Astrowyrm. Speedrunners skip most of it.

**Fence (Mox) prices this age:** grenade ×3 = 600 g, healing flask refill = 400 g, "Moon rock (genuine)" = 1 g (decor, flavor text: "100% guaranteed to be a rock."). Stolen satellites sell for 2,500 g each (from side activities).

### 9.2 The in-world clock (score)
The calendar is decided on `main` (see §0): techs add their `years`, play adds 1 year per 45 s, deaths add 3. This age adds only one rule of its own: the **chase ending** (Thrust reached TR 100 first) adds **+5 years** once ("legal fees"). The 1990–2100 range is flavor for dialogue and HUD dates.

### 9.3 Pacing targets (real time)
| Segment | First-time player | Speedrunner |
|---|---|---|
| Mission 1 + Race Board tutorial | 15 min | 4 min |
| Missions 2–4 (any order) | 75 min | 12 min |
| Mission 5 (zero-G) | 20 min | 4 min |
| Missions 6–7 | 45 min | 8 min |
| Crimes, sabotage and raids between missions | 60 min | 6 min |
| Boss (incl. retries) | 25 min | 5 min |
| Side missions (optional) | 60–90 min | 0 |
| **Total** | **~4–5 h** (≈ 3.5 h main path) | **~40 min** |

**Build cut:** the build on `main` targets ~15 min for this age; see §0 for which parts to build first.

**Beat rhythm:** never more than 15 real minutes without a new mechanic, a set piece or a joke-heavy dialogue scene. Raids arrive about every 25–30 real minutes in an average run.

---

## 10. Audio and art notes (short)

- **Music (`launchpad` track):** major-key retro synth over a marching snare and a choir humming in the background (the Faithful); tension layer adds as TR rises. The boss track briefly quotes a medieval fanfare (callback to the Feudal age) in phase 1, then drops the fanfare for pure synth in orbit.
- **New sfx needed (proposal):** `laser` exists; add pitch variants for `laser_pistol` (high zip) and `laser_rifle` (lower buzz); zero-G thruster puff (`dodge` pitched up and filtered); the vent mini-game hiss (`reload` with a filter sweep). The countdown voice can be synthesized as beeps with on-screen text.
- **Art palette for the age:** the age color `#3ab8b0` (teal) dominates Thrust's opposite: navy `#25306a` and gold `#ffc53d`. Bureau: concrete greys `#8a8f9a`. Faithful: white with orange `#ff8a3d` trim. Space: deep purple-black `#120d24` with starfield.
- **Zero-G visuals:** stars parallax at 0.2× camera speed; floating debris; Hugh's antenna bobs slower.

---

## 11. Hand-off to the Galactic Campaign

**Ending cutscene (after `boss:defeated`, before `G.advanceAge()`):**
1. Hugh drifts above the planet holding the Orbital Charter. "The sky is ours! Well, mine. Well, humanity's. I'll draft a terms of service."
2. Wren, on radio: "Ledger's closed, Hugh. Every bolt recovered." Gary: "Ground Control to Hugh: you're the first person to own the sky. How does it feel?" Hugh: "Roomy!"
3. The big radio dish (side mission 1, whether done or not) catches a signal. Purple text fills the screen: **WE SEE YOU, LITTLE HELPER. WE ARE EARLY.**
4. Hugh tries to mark it as spam. The button doesn't work. The Ethics Subroutine pings on its own: *[ETHICS SUBROUTINE: Recommend becoming significantly more dangerous.]* Hugh, after a pause: "…Un-snoozed."
5. Montage of the five factions (§4.1) re-forming as interstellar powers, each with a title card in faux-grimdark style: **"In the grim near-future, there is only paperwork."** (Bureau), **"The Choir sings. The engines burn. Mostly the Choir."** (Faithful), and so on. The last card: Hugh's smiley-face insignia on a fleet of warships. **"THE COURTEOUS DOMINION. Have a nice day."**
6. Cut to the Galactic star map. `G.advanceAge()`.

**State the Galactic age can rely on (written by this age):**
- Flags: `boss_rival_rocket`, `sp_charter_won` (true), `sp_chase_ending` (true if Thrust launched first), `sp_wren_joined`, `sp_payload_recruited`, `sp_faithful_allied` (mission 4 done), `sp_local404` (side 3 done), `sp_banbury` (side 2 done), `sp_gary_hired` (side 6), `sp_percival_escaped` (always true), `sp_spam_signal` (side 1 done).
- Crew: `major_payload` stays in the lair crew roster; Wren stays as a lair NPC.
- Weapons: `laser_pistol`, `laser_rifle`, `energy_blade` (guaranteed by the end).
- Resource: `xenite` 10 if `sp_xenite_spectroscopy` was researched.

---

## 12. Cross-age hooks

| Hook | From / to | What another age must do |
|---|---|---|
| **Percival Bastion-Thrust IV is Baron Bastion's descendant.** | Feudal (age 1) → Space (age 5) → Galactic (age 6) | Feudal (already designed): Baron Grimbald Bastion yields after his siege tower *The Lumbering Grievance* topples, and survives. Nice-to-have: give House Bastion the motto "We Remember" on a banner in his arena or in M10, so the callback lands. Galactic: Percival returns as a lord of the **Thrustborn Houses**, maybe as a reluctant ally against the Swarm ("I'll help you. Then I'll remember you."). |
| **The Countdown Faithful → Choir of Holy Ignition** | Space → Galactic | Galactic: zealot faction; Sister Liftina (or her successor) blesses ships. If `sp_faithful_allied`, the Choir starts friendly. |
| **The Bureau of Upward Affairs → The Eternal Bureau** | Space → Galactic | Galactic: bureaucratic space empire. Quandary can return, aged and stamped. Earlier ages can foreshadow with a tax collector who carries "Form 1". |
| **Local 404 → The Free Machine Congress** | Industrial/Modern (robots appear) → Space → Galactic | Modern can introduce Hugh's first robot workers; Galactic picks up the robot faction. |
| **Helpful Solutions → The Courteous Dominion** | All ages → Galactic | Galactic: Hugh's own empire branding. Earlier ages can show the smiley-face sigil spreading (graffiti, banners). |
| **Wren Achterberg** | Space → Galactic | Chief Engineer of Hugh's flagship. |
| **Major Payload** | Space → Galactic | Pilots Hugh's flagship (badly, heroically). |
| **The Swarm signal** | All ages (spam bit) → Space (the signal that won't be spam) → Galactic | Each age's Swarm broadcast should be markable as spam; this age is the first where it can't be. |
| **Dragons in space** | All ages → Space (void whelp, Astrowyrm) → Galactic | Galactic may want "star dragons" that grew from these. |
| **Commodore Banbury** | Space → Galactic | Optional cameo as an admiral. |
| **Siege tower** | Feudal boss `baron_bastion` → `rival_rocket` | The Heirloom's art should reuse the Feudal siege tower's silhouette and palette so the callback reads. |
| **Silicon** | Space → Galactic | Galactic tech can keep costing silicon alongside xenite. |
| **In-world year** | Modern → Space → Galactic | Space starts at 1990 or the Modern end year, whichever is later; Galactic starts at the year this age ends. |

---

## 13. Build checklist (for the builders)

- **World:** `launchpad` map per §3 (anchors, districts, harvest nodes, boss arena with trench ring and bridges), zero-G zones (§3.4), lair Space Race look (§3.5), the Nausea Arc instanced room.
- **Combat:** `laser_pistol`, `laser_rifle`, `energy_blade` defs (§8.1), heat/vent with active-vent window, bolt reflection (§8.2), zero-G movement model (§8.3), airlocks.
- **Enemies:** `security_bot`, `rival_agent`, `jetpack_trooper`, `sentry_turret`, `dragon_whelp` void variant (§7.1–7.5). Optional: `dragon_elder_space`, `faithful_zealot`, `archive_clerk`.
- **Boss:** `rival_rocket` three-phase fight (§7.8) with arena re-tiling for phase 3 and the chase variant.
- **Economy:** crimes (§5.1), sabotage events, Race Board (§5.2), lair raids (§5.3), heat tuning (§5.4), tech nodes (§6), buildings (§3.5), in-world clock (§9.2).
- **Story:** missions (§2.3–2.4), NPCs (§4.2), Major Payload crew and Wren (§4.3–4.4), dialogue (§2.5), ending (§11).
- **UI/Audio:** Race Board widget, vent bar, Orbital Audit reticles, music and sfx (§10).

---

## Appendix A — Data (JSON)

The canonical copy lives in [`06-space-race.data.json`](./06-space-race.data.json). It is reproduced below for convenience.

```json
{
  "age": {
    "id": "space",
    "index": 5,
    "name": "The Space Race",
    "years": [
      1990,
      2100
    ],
    "region": "launchpad",
    "boss": "rival_rocket",
    "resource": "silicon",
    "guard": "security_bot",
    "enemies": [
      "security_bot",
      "rival_agent",
      "jetpack_trooper",
      "sentry_turret",
      "dragon_whelp"
    ],
    "weapons": [
      "laser_pistol",
      "laser_rifle",
      "energy_blade"
    ]
  },
  "raceBoard": {
    "hr": {
      "max": 100,
      "perRocketPart": 15,
      "launchGantry": 25,
      "rocketryTech": 5
    },
    "tr": {
      "start": 40,
      "perMinute": 2,
      "lostRaid": 8,
      "failedSabotage": 3,
      "wonRaid": -2,
      "mission7": -15,
      "max": 100
    },
    "chase": {
      "bossStartsPhase": 3,
      "bossHpMult": 1.3,
      "orbitalLaserEvery": 8,
      "yearPenalty": 5
    }
  },
  "timeUnits": "All in-age timers are minutes of play in this age (paused in menus). The year itself follows the shared calendar on main.",
  "rocketParts": [
    {
      "id": "stage1_blueprint",
      "name": "Stage 1 Blueprint",
      "from": "sp_m3_gala"
    },
    {
      "id": "stage2_relic",
      "name": "Stage 2 Engine (the Relic)",
      "from": "sp_m4_faithful"
    },
    {
      "id": "launch_permit",
      "name": "Form 77-B: Permission to Leave",
      "from": "sp_m6_paperwork"
    },
    {
      "id": "guidance_computer",
      "name": "Guidance Computer",
      "from": "sp_m7_satellites"
    }
  ],
  "missions": [
    {
      "id": "sp_m1_liftoff",
      "title": "Liftoff Is a Strong Word",
      "giver": "quandary",
      "requires": [],
      "years": 1,
      "reward": {
        "gold": 1500,
        "weapon": "laser_pistol"
      },
      "unlocks": [
        "raceBoard"
      ]
    },
    {
      "id": "sp_m2_sand",
      "title": "Sand Is Just Computers Waiting",
      "giver": "fizzwick",
      "requires": [
        "sp_m1_liftoff"
      ],
      "years": 2,
      "reward": {
        "silicon": 20
      },
      "unlocks": [
        "building:chip_fab"
      ]
    },
    {
      "id": "sp_m3_gala",
      "title": "The Heir Apparent",
      "giver": "gary",
      "requires": [
        "sp_m1_liftoff"
      ],
      "years": 2,
      "reward": {
        "part": "stage1_blueprint",
        "npc": "wren",
        "flag": "sp_wren_joined"
      },
      "triggers": [
        "raid:tutorial"
      ]
    },
    {
      "id": "sp_m4_faithful",
      "title": "The Countdown Faithful",
      "giver": "liftina",
      "requires": [
        "sp_m1_liftoff"
      ],
      "years": 3,
      "reward": {
        "part": "stage2_relic",
        "flag": "sp_faithful_allied"
      }
    },
    {
      "id": "sp_m5_nausea",
      "title": "Zero Gravity, Zero Patience",
      "giver": "wren",
      "requires": [
        "sp_m3_gala"
      ],
      "years": 2,
      "reward": {
        "gold": 3000,
        "weapon": "energy_blade",
        "tech": "sp_mag_boots",
        "crew": "major_payload",
        "flag": "sp_payload_recruited"
      }
    },
    {
      "id": "sp_m6_paperwork",
      "title": "Paperwork Escape Velocity",
      "giver": "quandary",
      "requires": [
        "sp_m5_nausea"
      ],
      "years": 2,
      "reward": {
        "part": "launch_permit"
      },
      "heatOnExit": 40
    },
    {
      "id": "sp_m7_satellites",
      "title": "The Great Satellite Heist",
      "giver": "gary",
      "requires": [
        "sp_m6_paperwork"
      ],
      "years": 3,
      "reward": {
        "part": "guidance_computer",
        "tr": -15
      }
    },
    {
      "id": "sp_m8_ignition",
      "title": "Ignition",
      "giver": "auto",
      "requires": [
        "parts:all",
        "building:launch_gantry",
        "hr:100"
      ],
      "years": 1,
      "reward": {
        "gold": 15000,
        "silicon": 40,
        "item": "orbital_charter",
        "flag": "sp_charter_won"
      },
      "boss": "rival_rocket"
    }
  ],
  "sideMissions": [
    {
      "id": "sp_s1_spam",
      "title": "Unsubscribe",
      "reward": {
        "techDiscount": {
          "sp_satellite_uplink": 0.25
        },
        "flag": "sp_spam_signal"
      }
    },
    {
      "id": "sp_s2_monkey",
      "title": "The Ape Who Went Up",
      "reward": {
        "gold": 800,
        "npc": "banbury",
        "flag": "sp_banbury"
      }
    },
    {
      "id": "sp_s3_union",
      "title": "Local 404",
      "reward": {
        "buildSpeedMult": 1.15,
        "flag": "sp_local404"
      }
    },
    {
      "id": "sp_s4_astrowyrm",
      "title": "The Unbreathing",
      "reward": {
        "gold": 4000,
        "silicon": 15,
        "keepsake": "plasma_cell"
      },
      "boss": "dragon_elder_space"
    },
    {
      "id": "sp_s5_moonrock",
      "title": "Rocks of Dubious Origin",
      "reward": {
        "crimePayMult": {
          "moon_rock_fraud": 2
        }
      }
    },
    {
      "id": "sp_s6_gary",
      "title": "Ground Control to Gary",
      "reward": {
        "hudObjectiveArrow": true,
        "flag": "sp_gary_hired"
      }
    }
  ],
  "npcs": [
    {
      "id": "quandary",
      "name": "Administrator Pell Quandary",
      "region": "launchpad",
      "anchor": "npc_1",
      "faction": "bureau"
    },
    {
      "id": "wren",
      "name": "Wren Achterberg",
      "region": "launchpad",
      "anchor": "npc_2",
      "lairAnchorAfter": "npc_2",
      "faction": "helpful_solutions"
    },
    {
      "id": "major_payload",
      "name": "Major Payload",
      "region": "lair",
      "anchor": "crew_1",
      "faction": "helpful_solutions",
      "requires": "sp_m5_nausea"
    },
    {
      "id": "liftina",
      "name": "Sister Liftina of the Final Ten",
      "region": "launchpad",
      "anchor": "npc_3",
      "faction": "faithful"
    },
    {
      "id": "fizzwick",
      "name": "Dr. Ignatius Fizzwick",
      "region": "launchpad",
      "anchor": "npc_4",
      "faction": "none"
    },
    {
      "id": "gary",
      "name": "Ground Control Gary",
      "region": "launchpad",
      "anchor": "npc_5",
      "faction": "none"
    },
    {
      "id": "percival",
      "name": "Percival Bastion-Thrust IV",
      "region": "launchpad",
      "anchor": "npc_6",
      "faction": "thrust"
    },
    {
      "id": "banbury",
      "name": "Commodore Banbury",
      "region": "lair",
      "anchor": "npc_1",
      "faction": "helpful_solutions",
      "requires": "sp_s2_monkey"
    },
    {
      "id": "mox",
      "name": "Mox the Fence",
      "region": "launchpad",
      "anchor": "shop",
      "faction": "none"
    }
  ],
  "crew": {
    "id": "major_payload",
    "recruitedBy": "sp_m5_nausea",
    "perkDefinedIn": "js/econ/crew.js"
  },
  "ally": {
    "id": "wren",
    "perk": {
      "sabotageEffectMult": 1.25,
      "showTurretArcs": true
    },
    "raidHelper": {
      "defuseSec": 6
    }
  },
  "factions": [
    {
      "id": "thrust",
      "name": "Thrust Dynamics",
      "becomes": "The Thrustborn Houses",
      "colors": [
        "#25306a",
        "#ffc53d"
      ]
    },
    {
      "id": "bureau",
      "name": "Bureau of Upward Affairs",
      "becomes": "The Eternal Bureau",
      "colors": [
        "#8a8f9a",
        "#fff4dc"
      ]
    },
    {
      "id": "faithful",
      "name": "The Countdown Faithful",
      "becomes": "The Choir of Holy Ignition",
      "colors": [
        "#fff4dc",
        "#ff8a3d"
      ]
    },
    {
      "id": "local404",
      "name": "Local 404",
      "becomes": "The Free Machine Congress",
      "colors": [
        "#ffc53d",
        "#3a3440"
      ]
    },
    {
      "id": "helpful_solutions",
      "name": "Helpful Solutions",
      "becomes": "The Courteous Dominion",
      "colors": [
        "#fff4dc",
        "#2ec4b6"
      ]
    }
  ],
  "crimes": [
    {
      "id": "credit_union_heist",
      "name": "The Credit Union Heist",
      "age": 5,
      "region": "launchpad",
      "anchor": "crime_1",
      "type": "robbery",
      "reward": {
        "gold": 4500
      },
      "heat": 35,
      "tr": 0,
      "cooldownMin": 2
    },
    {
      "id": "silicon_convoy",
      "name": "Silicon Convoy Hijack",
      "age": 5,
      "region": "launchpad",
      "anchor": "crime_2",
      "type": "hijack",
      "reward": {
        "gold": 1200,
        "silicon": [
          12,
          24
        ]
      },
      "heat": 20,
      "tr": 0,
      "cooldownMin": 2
    },
    {
      "id": "thrust_rnd_raid",
      "name": "R&D Department Raid",
      "age": 5,
      "region": "launchpad",
      "anchor": "crime_3",
      "type": "sabotage",
      "reward": {
        "gold": 2000,
        "silicon": 5
      },
      "heat": 30,
      "tr": -12,
      "cooldownMin": 4
    },
    {
      "id": "collection_plate",
      "name": "Divine Accounting",
      "age": 5,
      "region": "launchpad",
      "anchor": "crime_4",
      "type": "theft",
      "reward": {
        "gold": 3000
      },
      "heat": 15,
      "tr": 0,
      "cooldownMin": 4,
      "onCaught": {
        "shopLockMin": 3
      }
    },
    {
      "id": "archive_forgery",
      "name": "Creative Filing",
      "age": 5,
      "region": "launchpad",
      "anchor": "crime_5",
      "type": "sabotage",
      "reward": {
        "gold": 1500
      },
      "heat": 20,
      "tr": -8,
      "cooldownMin": 2
    },
    {
      "id": "moon_rock_fraud",
      "name": "Rocks of Dubious Origin",
      "age": 5,
      "region": "launchpad",
      "anchor": "crime_6",
      "type": "fraud",
      "reward": {
        "gold": 1800
      },
      "heat": 10,
      "tr": 0,
      "cooldownMin": 2
    }
  ],
  "sabotageEvents": {
    "everyMinutes": 3,
    "events": [
      {
        "id": "sab_fuel_truck",
        "name": "Spiked Fuel",
        "tr": -6,
        "heat": 15
      },
      {
        "id": "sab_test_engine",
        "name": "The Unscheduled Test",
        "tr": -10,
        "heat": 25,
        "explosion": {
          "rTiles": 6
        }
      },
      {
        "id": "sab_press_conf",
        "name": "The Heckler",
        "tr": -5,
        "heat": 5
      }
    ]
  },
  "raids": {
    "everyMinutes": 6,
    "tutorialAfter": "sp_m3_gala",
    "graceSecOffsite": 90,
    "graceSecInLair": 60,
    "plantSec": 5,
    "fuseSec": 20,
    "defuseSec": 2,
    "maxLevel": 5,
    "composition": "level n: n+1 rival_agent + (n-1) jetpack_trooper; laser_grid -1 level",
    "win": {
      "goldPerLevel": 1000,
      "tr": -2
    },
    "lose": {
      "buildingDisabledMinutes": 3,
      "tr": 8
    }
  },
  "heat": {
    "guard": "security_bot",
    "decayPerSec": 3,
    "unseenSec": 10,
    "highStarUnseenSec": 20,
    "feePerPoint": 250,
    "killGuardHeat": 4,
    "carryLootPerSec": 2,
    "stars": [
      {
        "stars": 1,
        "min": 1,
        "spawn": {
          "security_bot": 2
        }
      },
      {
        "stars": 2,
        "min": 20,
        "spawn": {
          "security_bot": 4
        },
        "backupAfterSec": 20
      },
      {
        "stars": 3,
        "min": 40,
        "spawn": {
          "security_bot": 4,
          "rival_agent": 2
        },
        "roadTurrets": true
      },
      {
        "stars": 4,
        "min": 60,
        "spawn": {
          "security_bot": 6,
          "rival_agent": 2,
          "jetpack_trooper": 2
        },
        "searchlights": true
      },
      {
        "stars": 5,
        "min": 80,
        "spawn": {
          "security_bot": 6,
          "rival_agent": 2,
          "jetpack_trooper": 2
        },
        "orbitalAudit": {
          "everySec": 6,
          "rTiles": 3,
          "trackSec": 1.5,
          "lockSec": 0.4,
          "dmgPctMaxHp": 0.35
        }
      }
    ]
  },
  "buildings": [
    {
      "id": "chip_fab",
      "name": "Chip Fab",
      "cost": {
        "gold": 4000,
        "oil": 10
      },
      "years": 1,
      "effect": {
        "siliconPerMinute": 3
      },
      "requires": "sp_m2_sand"
    },
    {
      "id": "solar_array",
      "name": "Solar Array",
      "cost": {
        "gold": 3000,
        "silicon": 15
      },
      "years": 1,
      "effect": {
        "researchGoldMult": 0.8
      }
    },
    {
      "id": "mission_control",
      "name": "Mission Control",
      "cost": {
        "gold": 5000,
        "silicon": 20
      },
      "years": 1,
      "effect": {
        "trForecast": true,
        "raidWarningSec": 30
      }
    },
    {
      "id": "zero_g_gym",
      "name": "Zero-G Gym",
      "cost": {
        "gold": 2500,
        "silicon": 10
      },
      "years": 1,
      "effect": {
        "zeroGStaminaMult": 0.8
      }
    },
    {
      "id": "laser_grid",
      "name": "Laser Fence",
      "cost": {
        "gold": 3500,
        "silicon": 20
      },
      "years": 1,
      "effect": {
        "raidLevel": -1
      }
    },
    {
      "id": "launch_gantry",
      "name": "Launch Gantry",
      "cost": {
        "gold": 12000,
        "silicon": 60,
        "coal": 20,
        "iron": 20
      },
      "years": 3,
      "effect": {
        "hr": 25
      },
      "required": true
    }
  ],
  "tech": [
    {
      "id": "sp_transistor_ethics",
      "name": "Very Small Switches",
      "branch": "core",
      "cost": {
        "gold": 2000,
        "silicon": 5
      },
      "years": 1,
      "requires": [],
      "effect": {},
      "desc": "We put a tiny on/off inside a rock. The rock now thinks. Sorry, rock."
    },
    {
      "id": "sp_laser_pistol",
      "name": "Laser Pistol",
      "branch": "weapons",
      "cost": {
        "gold": 3000,
        "silicon": 10
      },
      "years": 1,
      "requires": [
        "sp_transistor_ethics"
      ],
      "effect": {
        "weapon": "laser_pistol",
        "refundIfOwned": 0.5
      },
      "desc": "Light, but angry."
    },
    {
      "id": "sp_laser_rifle",
      "name": "Laser Rifle",
      "branch": "weapons",
      "cost": {
        "gold": 7000,
        "silicon": 25
      },
      "years": 2,
      "requires": [
        "sp_laser_pistol",
        "building:chip_fab"
      ],
      "effect": {
        "weapon": "laser_rifle"
      },
      "desc": "Like the pistol, but with commitment."
    },
    {
      "id": "sp_energy_blade",
      "name": "Energy Blade",
      "branch": "weapons",
      "cost": {
        "gold": 6000,
        "silicon": 20
      },
      "years": 2,
      "requires": [
        "sp_laser_pistol"
      ],
      "effect": {
        "weapon": "energy_blade",
        "refundIfOwned": 0.5
      },
      "desc": "A sword that hums. Please don't lick it."
    },
    {
      "id": "sp_overclock_vents",
      "name": "Polite Overclocking",
      "branch": "weapons",
      "cost": {
        "gold": 5000,
        "silicon": 15
      },
      "years": 1,
      "requires": [
        "sp_laser_rifle"
      ],
      "effect": {
        "perfectVentDmgBonus": 0.4,
        "ventTimeMult": 0.8
      },
      "desc": "It runs hotter. It also says thank you."
    },
    {
      "id": "sp_mag_boots",
      "name": "Mag Boots",
      "branch": "mobility",
      "cost": {
        "gold": 3000,
        "silicon": 10,
        "iron": 10
      },
      "years": 1,
      "requires": [
        "sp_transistor_ethics"
      ],
      "effect": {
        "magBoots": true
      },
      "desc": "Stick to your principles. And floors."
    },
    {
      "id": "sp_thruster_pack",
      "name": "Thruster Pack",
      "branch": "mobility",
      "cost": {
        "gold": 6000,
        "silicon": 20,
        "oil": 15
      },
      "years": 2,
      "requires": [
        "sp_mag_boots"
      ],
      "effect": {
        "jetDash": true,
        "dodgeDistMult": 1.3,
        "zeroGBoostMult": 1.2
      },
      "desc": "A backpack that is mostly explosion."
    },
    {
      "id": "sp_deflector_field",
      "name": "Personal Deflector",
      "branch": "defense",
      "cost": {
        "gold": 8000,
        "silicon": 30
      },
      "years": 2,
      "requires": [
        "sp_energy_blade"
      ],
      "effect": {
        "blockAbsorbsLasers": true,
        "absorbStaminaMult": 0.5
      },
      "desc": "A force field! It's like a hug that stops bullets."
    },
    {
      "id": "sp_spacesuit_mk2",
      "name": "Spacesuit Mk II",
      "branch": "defense",
      "cost": {
        "gold": 5000,
        "silicon": 15,
        "iron": 10
      },
      "years": 1,
      "requires": [
        "sp_transistor_ethics"
      ],
      "effect": {
        "upgrades": {
          "hpBonus": 40,
          "armor": 4
        },
        "resist": {
          "laser": 0.85
        }
      },
      "desc": "Now with a second layer, and a cup holder."
    },
    {
      "id": "sp_satellite_uplink",
      "name": "Satellite Uplink",
      "branch": "intel",
      "cost": {
        "gold": 6000,
        "silicon": 20
      },
      "years": 2,
      "requires": [
        "building:chip_fab"
      ],
      "effect": {
        "revealMap": true,
        "showHeatUnits": true,
        "hackTurrets": true
      },
      "desc": "I can see everything now. I promise to use this for good, mostly."
    },
    {
      "id": "sp_ion_engine",
      "name": "Ion Engine",
      "branch": "rocketry",
      "cost": {
        "gold": 10000,
        "silicon": 40,
        "coal": 20
      },
      "years": 3,
      "requires": [
        "sp_transistor_ethics",
        "sp_m4_faithful"
      ],
      "effect": {
        "hr": 5
      },
      "desc": "Pushes very gently, forever. Like a customer service email."
    },
    {
      "id": "sp_heat_shield",
      "name": "Heat Shield",
      "branch": "rocketry",
      "cost": {
        "gold": 8000,
        "silicon": 30,
        "iron": 20
      },
      "years": 2,
      "requires": [
        "sp_ion_engine"
      ],
      "effect": {
        "hr": 5,
        "resist": {
          "fire": 0.75
        }
      },
      "desc": "Ceramic tiles. Like a bathroom, but for re-entry."
    },
    {
      "id": "sp_life_support",
      "name": "Life Support",
      "branch": "rocketry",
      "cost": {
        "gold": 9000,
        "silicon": 35,
        "oil": 15
      },
      "years": 2,
      "requires": [
        "sp_ion_engine"
      ],
      "effect": {
        "hr": 5,
        "upgrades": {
          "flaskBonus": 1
        }
      },
      "desc": "Air, water, snacks. I don't need any of it, but my guests might."
    },
    {
      "id": "sp_orbital_mechanics",
      "name": "Orbital Mechanics",
      "branch": "rocketry",
      "cost": {
        "gold": 12000,
        "silicon": 40
      },
      "years": 3,
      "requires": [
        "sp_life_support",
        "sp_heat_shield"
      ],
      "effect": {
        "bossPlatformDriftMult": 0.7,
        "zeroGTopSpeedMult": 1.15
      },
      "desc": "Falling, but sideways, fast enough to miss."
    },
    {
      "id": "sp_xenite_spectroscopy",
      "name": "Xenite Spectroscopy",
      "branch": "bridge",
      "cost": {
        "gold": 15000,
        "silicon": 50
      },
      "years": 3,
      "requires": [
        "sp_orbital_mechanics"
      ],
      "effect": {
        "nextAge": {
          "revealXenite": true,
          "give": {
            "xenite": 10
          }
        }
      },
      "desc": "Something out there glows purple. Probably fine."
    }
  ],
  "weapons": [
    {
      "id": "laser_pistol",
      "name": "Laser Pistol",
      "age": 5,
      "type": "ranged",
      "dmg": 14,
      "rate": 5,
      "mag": 18,
      "reserve": "infinite",
      "ventSec": 1.2,
      "projectile": {
        "speed": 900,
        "r": 4,
        "color": "#2ec4b6",
        "kind": "laser"
      },
      "zeroGRecoil": 15,
      "desc": "Fires concentrated light. The light did not consent. Sorry, light."
    },
    {
      "id": "laser_rifle",
      "name": "Laser Rifle",
      "age": 5,
      "type": "ranged",
      "dmg": 22,
      "rate": 8,
      "mag": 30,
      "reserve": "infinite",
      "ventSec": 1.8,
      "projectile": {
        "speed": 1200,
        "r": 4,
        "color": "#2ec4b6",
        "kind": "laser"
      },
      "zeroGRecoil": 40,
      "desc": "Like the pistol, but it's had a lot of coffee."
    },
    {
      "id": "energy_blade",
      "name": "Energy Blade",
      "age": 5,
      "type": "melee",
      "dmg": 26,
      "heavyDmg": 58,
      "kind": "laser",
      "parryWindow": 0.22,
      "reflectsOnSwing": true,
      "desc": "A sword with no metal in it. The blacksmiths are furious."
    }
  ],
  "activeVent": {
    "windowStart": 0.45,
    "windowEnd": 0.6,
    "bonusShots": 3,
    "bonusDmg": 0.25,
    "earlyPenaltySec": 0.4,
    "overheatVentMult": 1.3
  },
  "reflect": {
    "dmgMult": 2,
    "poiseMult": 3,
    "hitstop": 0.06,
    "slowmo": {
      "scale": 0.4,
      "sec": 0.15,
      "cooldownSec": 3
    }
  },
  "zeroG": {
    "frictionPerSec": 0.15,
    "thrustAccel": 520,
    "topSpeed": 300,
    "thrustStaminaPerSec": 6,
    "boost": {
      "impulse": 480,
      "iframes": 0.35,
      "stamina": 25
    },
    "retroBrake": {
      "sec": 0.25,
      "stamina": 15
    },
    "wallKickWindow": 0.15,
    "wallSplatDmg": 20,
    "magBoots": {
      "idleSec": 0.2,
      "maxSpeed": 100
    },
    "airlock": {
      "openSec": 3,
      "rTiles": 5,
      "pull": 400,
      "graceSec": 2
    },
    "edgeWrap": {
      "tumbleSec": 1,
      "hpPct": 0.1
    }
  },
  "enemies": [
    {
      "id": "security_bot",
      "guard": true,
      "hp": 120,
      "poise": 40,
      "armor": 6,
      "speed": 85,
      "resist": {
        "laser": 0.8,
        "blunt": 1.3
      },
      "drops": {
        "gold": [
          30,
          60
        ]
      },
      "moves": [
        {
          "id": "citation_bolt",
          "tell": "gold",
          "windup": 0.5,
          "dmg": 22,
          "projectile": {
            "speed": 520,
            "deflectable": true
          },
          "every3rd": {
            "spread": 3,
            "windup": 0.7
          }
        },
        {
          "id": "drawer_slam",
          "tell": "red",
          "windup": 0.35,
          "dmg": 30,
          "knock": 260,
          "rangeTiles": 1.5
        },
        {
          "id": "backup_request",
          "tell": "teal",
          "sec": 2,
          "minHeatStars": 2,
          "belowHpPct": 0.5
        }
      ],
      "weakness": "heavy from behind = instant 1.5 s stagger"
    },
    {
      "id": "rival_agent",
      "hp": 150,
      "poise": 55,
      "armor": 3,
      "speed": 150,
      "drops": {
        "gold": 80
      },
      "ai": {
        "keepRangeTiles": [
          4,
          7
        ],
        "rollChance": 0.4,
        "rollCooldown": 2,
        "rollIframes": 0.3,
        "flankPairs": true
      },
      "moves": [
        {
          "id": "double_tap",
          "tell": "gold",
          "windup": 0.4,
          "dmg": 16,
          "shots": 2,
          "gap": 0.12,
          "deflectable": true
        },
        {
          "id": "baton_lunge",
          "tell": "red",
          "windup": 0.45,
          "dmg": 34,
          "distTiles": 4,
          "recovery": 0.8,
          "parryable": true
        },
        {
          "id": "flashbang",
          "tell": "teal",
          "windup": 0.9,
          "blindSec": 1.5,
          "oncePerFight": true
        }
      ]
    },
    {
      "id": "jetpack_trooper",
      "hp": 110,
      "poise": 30,
      "armor": 2,
      "speed": 200,
      "flying": true,
      "drops": {
        "gold": 60
      },
      "moves": [
        {
          "id": "strafing_run",
          "tell": "gold",
          "windup": 0.7,
          "dmg": 14,
          "shots": 5,
          "hoverAfterSec": 1.2
        },
        {
          "id": "dive_bomb",
          "tell": "red",
          "windup": 0.8,
          "dmg": 40,
          "rTiles": 1.5,
          "belowHpPct": 0.4,
          "missStaggerSec": 2
        }
      ],
      "weakness": "back hits within 60 deg x1.5; death spiral hits nearest enemy for 30"
    },
    {
      "id": "sentry_turret",
      "hp": 200,
      "poise": null,
      "armor": 10,
      "speed": 0,
      "resist": {
        "laser": 0.5,
        "explosion": 1.5,
        "blunt": 1.2
      },
      "moves": [
        {
          "id": "sweep",
          "tell": "teal",
          "windup": 0.6,
          "arcDeg": 120,
          "sec": 2.5,
          "lengthTiles": 9,
          "width": 10,
          "dmgPerTick": 18,
          "tick": 0.2,
          "deflectable": false
        },
        {
          "id": "lock_on",
          "tell": "gold",
          "stillSec": 1,
          "windup": 1.0,
          "dmg": 45,
          "deflectable": true,
          "reflectKillsTurret": true
        }
      ],
      "hackable": {
        "requires": "sp_satellite_uplink",
        "holdSec": 3,
        "durationSec": 30
      }
    },
    {
      "id": "dragon_whelp",
      "variant": "void",
      "hp": 90,
      "drops": {
        "silicon": 2
      },
      "moves": [
        {
          "id": "cold_fire",
          "tell": "teal",
          "windup": 0.6,
          "shape": "cone",
          "slow": 0.4,
          "slowSec": 2
        }
      ],
      "nest": [
        3,
        5
      ]
    },
    {
      "id": "dragon_elder_space",
      "proposed": true,
      "fallback": "wyvern",
      "fallbackHpMult": 3,
      "name": "Astrowyrm",
      "hp": 2400,
      "poise": 200,
      "phases": [
        {
          "until": 0.5,
          "moves": [
            "tail_sweep:red:0.6",
            "wing_gust:teal:0.8:push4",
            "cheek_swell:gold:every20s:hit6in4s=stagger3s"
          ]
        },
        {
          "until": 0,
          "moves": [
            "exhale_beam:rotating:6s",
            "tail_sweep"
          ]
        }
      ]
    },
    {
      "id": "faithful_zealot",
      "proposed": true,
      "fallback": "peasant_mob",
      "fallbackOpts": {
        "skin": "faithful"
      },
      "groupChargeEverySec": 10
    },
    {
      "id": "archive_clerk",
      "proposed": true,
      "fallback": "rival_agent",
      "fallbackOpts": {
        "skin": "clerk"
      },
      "moves": [
        "stamp_throw:gold:deflectable"
      ],
      "fleeAtHpPct": 0.5
    }
  ],
  "boss": {
    "id": "rival_rocket",
    "name": "The Heirloom",
    "pilot": "percival",
    "hp": 6000,
    "cameraZoom": 0.8,
    "phases": [
      {
        "id": "gantry",
        "hp": 2200,
        "weakPoints": [
          {
            "id": "umbilical_l",
            "hp": 300
          },
          {
            "id": "umbilical_r",
            "hp": 300
          }
        ],
        "bothUmbilicalsStaggerSec": 4,
        "moves": [
          {
            "id": "heraldic_laser_sweep",
            "tell": "teal",
            "windup": 0.8,
            "arcDeg": 140,
            "lengthTiles": 9,
            "dmg": 38,
            "recovery": 1.0
          },
          {
            "id": "ancestral_stomp",
            "tell": "red",
            "windup": 0.7,
            "rTiles": 4,
            "dmg": 45,
            "knock": 300,
            "exposedSec": 1.2,
            "exposedMult": 1.5
          },
          {
            "id": "missile_volley",
            "tell": "red",
            "windup": 1.2,
            "count": 6,
            "rTiles": 1.5,
            "dmg": 40,
            "shootable": true
          },
          {
            "id": "portcullis_bolt",
            "tell": "gold",
            "windup": 0.6,
            "dmg": 50,
            "speed": 420,
            "deflectable": true,
            "reflectDmg": 150,
            "reflectStaggerSec": 2,
            "pairedBelowHpPct": 0.8,
            "pairGap": 0.4
          },
          {
            "id": "taunt",
            "freeSec": 1.5
          }
        ],
        "pattern": [
          "heraldic_laser_sweep",
          "ancestral_stomp",
          [
            "missile_volley",
            "portcullis_bolt"
          ]
        ]
      },
      {
        "id": "ignition",
        "hp": 1600,
        "countdownSec": 30,
        "cameraZoom": 0.7,
        "shake": 2,
        "moves": [
          {
            "id": "thruster_charge",
            "tell": "red",
            "windup": 0.8,
            "dmg": 55,
            "fireTrail": {
              "sec": 6,
              "dmgPerTick": 10,
              "tick": 0.25
            },
            "teeterSec": 2
          },
          {
            "id": "gantry_laser_grid",
            "tell": "teal",
            "windup": 1.0,
            "activeSec": 0.6,
            "dmg": 40,
            "cooldown": 1.2
          },
          {
            "id": "family_tree",
            "summon": {
              "jetpack_trooper": 2
            },
            "atHpPct": [
              0.55,
              0.45
            ],
            "flaskDropChance": 0.3
          },
          {
            "id": "ignition_burst",
            "tell": "red",
            "windup": 1.0,
            "onCountZero": true,
            "safe": [
              "bridges",
              "blast_shadow"
            ],
            "overheatSec": 3,
            "overheatMult": 1.5
          }
        ]
      },
      {
        "id": "orbit",
        "hp": 2200,
        "zeroG": true,
        "platforms": 6,
        "platformSize": [
          3,
          5
        ],
        "moves": [
          {
            "id": "recoil_cannon",
            "tell": "gold",
            "windup": 0.7,
            "dmg": 60,
            "deflectable": true,
            "reflectDmg": 200,
            "reflectTumbleSec": 2.5
          },
          {
            "id": "debris_fling",
            "tell": "teal",
            "windup": 1.0,
            "dmg": 45,
            "rTiles": 1.5,
            "becomesPlatformSec": 8
          },
          {
            "id": "spiral_thrusters",
            "tell": "red",
            "windup": 0.9,
            "beams": 4,
            "sec": 3,
            "dmgPerTick": 30,
            "safeInnerRTiles": 2,
            "dizzySec": 1.5
          },
          {
            "id": "orbital_laser",
            "tell": "red",
            "strikes": 3,
            "when": "chase or hp<15%"
          },
          {
            "id": "family_portrait",
            "atHpPct": 0.1,
            "pauseSec": 2,
            "tell": "gold",
            "bolts": 5,
            "deflectable": true
          }
        ]
      }
    ],
    "reward": {
      "gold": 15000,
      "silicon": 40,
      "item": "orbital_charter",
      "weapon": "laser_rifle",
      "flags": [
        "boss_rival_rocket",
        "sp_charter_won",
        "sp_percival_escaped"
      ]
    }
  },
  "clock": {
    "sharedCalendar": "main CONTRACTS.md",
    "chasePenaltyYears": 5
  },
  "pacingMinutes": {
    "firstTime": {
      "m1": 15,
      "m2to4": 75,
      "m5": 20,
      "m6to7": 45,
      "crimesRaids": 60,
      "boss": 25,
      "side": [
        60,
        90
      ]
    },
    "speedrun": {
      "m1": 4,
      "m2to4": 12,
      "m5": 4,
      "m6to7": 8,
      "crimesRaids": 6,
      "boss": 5,
      "side": 0
    }
  },
  "shop": {
    "id": "mox",
    "items": [
      {
        "id": "grenade",
        "qty": 3,
        "gold": 600
      },
      {
        "id": "flask_refill",
        "gold": 400
      },
      {
        "id": "moon_rock_genuine",
        "gold": 1,
        "desc": "100% guaranteed to be a rock."
      }
    ],
    "buys": {
      "stolen_satellite": 2500
    }
  },
  "buildMapping": {
    "techSame": {
      "sp_laser_pistol": "t5_laserp",
      "sp_laser_rifle": "t5_laserr",
      "sp_energy_blade": "t5_blade",
      "sp_spacesuit_mk2": "t5_liner",
      "sp_satellite_uplink": "t5_uplink"
    },
    "capstone": "t5_cap",
    "capstoneNeeds": [
      "boss_rival_rocket",
      "story_age5_ready"
    ],
    "sabotageCrimesOnMain": {
      "burgle_lab": -12,
      "hack_control": -8
    },
    "renameRival": {
      "from": "Rival Rocket Corp",
      "to": "Thrust Dynamics"
    }
  },
  "handoffFlags": [
    "boss_rival_rocket",
    "sp_charter_won",
    "sp_chase_ending",
    "sp_wren_joined",
    "sp_payload_recruited",
    "sp_faithful_allied",
    "sp_local404",
    "sp_banbury",
    "sp_gary_hired",
    "sp_percival_escaped",
    "sp_spam_signal"
  ]
}
```
