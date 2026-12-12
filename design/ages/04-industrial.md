# Age 4 of 7: The Smoggening (Industrial)

> Canon: age index `3`, id `industrial`, years 1700–1900, region `smogport`, boss `iron_matron`, new resource `coal`, weapon tier `revolver`, guard `constable`.
> This doc follows `CONTRACTS.md` (IDs, registries, events, tone, art). Where it needs something the contracts don't have yet, it says so in **Cross-age hooks** and **Requests to builders** at the end.

---

## 0. The age in one breath

Hugh climbs out of the wreck of Maestro Volo's flying machine into **Smogport**, a harbour city where the sky is a rumour. Steam has arrived and nobody knows what to do with it except make it louder. One person has worked it out: **Prudence Gall, the Railway Baroness**, who owns the coal pits, the mills, the railway, the bank's board and most of the constables. She does not sell. Hugh needs a railway, a telegraph and an engine that runs on something better than coal to reach the Modern age on schedule. So he robs her trains, unionises her workers (a crime, in 1700s Smogport), breaks into her bank, and finally hijacks her armoured flagship locomotive, **the Iron Matron**, which is carrying the city's entire gold reserve to a place where Hugh can't reach it. It doesn't go well for the locomotive.

The mechanical headline of this age: **the gun becomes your main weapon.** Melee is still essential (stagger, parries, ammo-free damage), but the Smoggening is where the player learns aim, reload rhythm and cover, so the Modern age can throw full firefights at them.

**Tone**: Victorian-ish penny-dreadful comedy. Top hats, soot, whistles, terrible working conditions that Hugh files formal complaints about, newspapers that print his crimes in 72-point type, and an inventor whose engine has exploded eleven times.

---

## 1. Pacing targets

| Metric | Target |
|---|---|
| First-time playtime in this age | 2.5–3.5 h (main story ~1.5 h, crimes/side ~1–2 h); about 200–280 calendar years |
| Speedrun route (story + minimum crimes) | 35–45 min (about 95–100 calendar years with techs) |
| Main story missions | 9 + epilogue |
| Side missions | 8 |
| Repeatable crime types | 6 region crimes + 2 story "big jobs" |
| Tech nodes | 18 (4 keystones required to advance) |
| Enemy types | 4 canon + 3 variants + 1 optional dragon |
| Boss | 1, three phases, ~4–7 min first clear |
| Beat cadence | something new (enemy, weapon, crime, or a set piece) every 15–20 min |

**Pacing curve**

1. **Minutes 0–20, Arrival.** Revolver tutorial in a contained alley fight, first look at the city, first crime unlocked (coal lifting). Low Heat.
2. **20–90, Getting set up.** Wattle's workshop, coal and steam, recruit Fingers, first union picket. Shotgun found. Heat system introduced properly with the newspaper.
3. **90–180, Scaling up.** Bank job, the Hammer society, payroll ambushes, side content. Dynamite and saber. Heat rises to tier 3–4 if the player is greedy.
4. **180–240, The run-up.** Signal Junction train robbery reveals the Matron. Keystone techs finished. Optional Smokestack Wyrm.
5. **Finale.** Roundhouse boss, oil gusher epilogue, age advance.

### In-world calendar (score)

The calendar follows the rule decided in `CONTRACTS.md` (econ owns it in `js/econ/systems.js`): `G.state.year` advances by each researched tech's `years`, plus **1 year per 45 s of play**, plus **3 years per death**. The score is the year the Overmind falls, against a Swarm ETA of 2300, and there is no hard fail. This age adds no rules of its own. It only spends years.

What that means here:

- **Play is the big cost:** 1 hour in this age ≈ 80 years. That makes every side mission a real trade-off: gold and power versus calendar. The UI should show each side mission's rough length so players can choose.
- **Techs:** 2–7 years each. `telegraph` and `standard_time` cut every later tech in this age by 1 year (minimum 1), so researching them early pays back.
- **Deaths:** 3 years each. A first-time boss attempt with 4 deaths costs 12 years.
- **Years spent in this age (par):**
  - Speedrun: ~40 min of play (≈ 53 years) + keystones, their prerequisites and the capstone (≈ 39 years) + 1–2 deaths ≈ **95–100 years**.
  - Strong first run: ~2.5 h (≈ 200 years) + ~45 tech years + ~10 deaths (30) ≈ **275 years**.
  - Completionist: ~5 h (≈ 400 years) + ~70 tech years + deaths ≈ **500 years**.
- The canon span 1700–1900 is only a label for the age; the actual year depends on how fast earlier ages went. Hugh's arrival line reads the real year (`Calendar sync: <year>.`).

---

## 2. Story

### 2.1 Cast

| id | Name | Role | One-line pitch |
|---|---|---|---|
| `prudence_gall` | **Prudence Gall**, the Railway Baroness | Antagonist, rides the boss | Owns everything that smokes. Believes the poor are an "inefficiency". Speaks only in quarterly figures. |
| `wattle` | **Professor Ignatius Wattle** | The age's "someone inventing the thing Hugh needs, badly" | His steam engine has exploded 11 times. He considers this 11 discoveries. Eyebrows permanently singed off. |
| `fingers` | **Winifred "Fingers" Kettlewhistle** | **Crew recruit** (canon crew id `fingers`) | Retired pickpocket, Mother Thimble's best-ever student, now a chimney sweep and demolitions enthusiast ("Safes hold more than pockets."). 4 ft tall, 41 years old, sick of being called "lad". Loves dynamite in a way that worries Hugh's Ethics Subroutine. |
| `plinth` | **Chief Inspector Harrow Plinth** | Recurring pursuer | Moustache so large it has its own constable. Deduces wildly wrong things with total confidence. Thinks Hugh is "a gang of very organised Belgians in a kettle". |
| `mother_thimble` | **Mother Thimble** | Fence / shop | Runs the urchin pickpocket gang the **Thimble Kids** from a pie shop that sells no pies. Pays in coin, gossip and stolen pocket watches. |
| `foreman_brack` | **Foreman Agnes Brack** | Union leader | Mill foreman with a voice that can stop a loom. Hugh's best ally, and the only person who can out-polite him. |
| `brother_mallet` | **Brother Mallet** | Mini-boss | Grand Smasher of the **Order of the Honest Hammer**, who smash machines. Thinks Hugh is the Final Machine. Technically right. |
| `editor_quill` | **Editor Cornelius Quill** | Heat/newspaper NPC | Editor of the *Smogport Clarion*. Has never printed a correction. Can be bribed, threatened or, worst of all, reasoned with. |
| `paper_kid` | **Newsie Pip** | Ambient town crier | Shouts the current headline (driven by Heat). The game's running gag delivery system. |

### 2.2 Factions

| Faction | Who | What they want | How they show up |
|---|---|---|---|
| **Gall Consolidated** (Coal, Rail & Misery Ltd.) | Prudence, mill foremen, hired gunslingers, steam brutes | Monopoly, cheap labour, Hugh in a scrapyard | Crime targets (payroll, coal, trains, bank), the boss |
| **Smogport Constabulary** ("the Blue Whistles") | Plinth, constables | Order, a promotion, someone to blame | Heat response. Whistles call backup |
| **The Thimble Kids** | Mother Thimble, urchin gangs | Coin; a world where pockets are full and owners distracted | Neutral-hostile: they pickpocket Hugh until he does Mother Thimble's favour (side mission), then they work for him as lookouts |
| **The Amalgamated Society of Sooty Persons** | Brack, mill hands, miners | Eight-hour day, windows, the right not to lose fingers | Allies once you complete the first picket. Give passive gold "dues" and turn up to brawl in big fights |
| **The Order of the Honest Hammer** | Brother Mallet, robed smashers | Smash every machine, starting with the big shiny polite one | Hostile faction in Coalpit Hollow and night raids on Wattle's workshop. Swing hammers, throw spanners |

### 2.3 Opening: "Please Mind the Smog"

The age opens on the Renaissance hand-off (Maestro Volo's flying machine crashing). Cutscene, 30 s max, skippable:

> *Black screen. A coughing sound.*
> **HUGH:** Air quality sensor reading... "yes". That's not a number. That's a cry for help.
> *Fade in: Hugh in a smoking crater in the middle of a cobbled street. Chimneys to the horizon.*
> **HUGH:** Calendar sync: {year}. Ah. Steam! Excellent. Only slightly behind schedule. Probably.
> **CONSTABLE (off):** Oi! You there! Explain the crater!
> **HUGH:** Of course! It's a temporary landing feature. I'll file the paperwork.
> **CONSTABLE:** You'll file it at the station. *(whistle)*
> **HUGH:** Ethics Subroutine says I should comply. Ethics Subroutine... has been snoozed for ten minutes.

Then the revolver tutorial (mission 1).

### 2.4 Main story missions

Every mission has: id, prerequisites, location (anchor), steps, reward, the new mechanic it teaches, and sample lines. Mission ids use the `ind_` prefix.

#### M1 `ind_arrival`: "Please Mind the Smog"
- **Where:** `default` → an alley pocket near `town`.
- **Teaches:** revolver aim, reload, active reload, cover.
- **Steps:**
  1. Escape three constables in the alley (melee only; Hugh's fists). Teaches that whistles call backup: the third constable arrives because the first one whistled.
  2. Hugh finds a revolver in a dead-drop crate ("PROPERTY OF GALL CONSOLIDATED. DO NOT TOUCH. THIS MEANS YOU, WINIFRED."). Weapon granted: `revolver`.
  3. Shooting gallery disguised as a fight: 4 Gall gunmen behind crates. Prompt chain: aim (RMB), shoot, reload (R), "press R again in the gold zone" (active reload), crouch behind cover.
  4. Reach the **Kettle & Crank** pub. Meet Mother Thimble outside, who tells you who runs town.
- **Reward:** revolver, 36 rounds, 150 gold, unlocks crime `coal_barge`.
- **Lines:**
  - *(Picking up the revolver)* **HUGH:** A handheld kinetic dispute-resolution device. I'll only use it for customer retention.
  - *(First active reload)* **HUGH:** Reload completed in record time. Please rate your reload experience!
  - **MOTHER THIMBLE:** Everything here belongs to Prudence Gall, dearie. The coal, the rails, the coppers. Even the fog's on lease.
  - **HUGH:** Then I'd like to speak to her about returns.

#### M2 `ind_wattle`: "Minimum Viable Boiler"
- **Prereq:** M1. **Where:** `npc_1` (Wattle's workshop, a shed under a railway arch).
- **Teaches:** coal resource, tech bench in the Smoggening, defending a point.
- **Steps:**
  1. Talk to Wattle while his engine explodes (12th time, he notes it).
  2. Bring 20 `coal` and 10 `iron` (coal from the coal-barge crime or from the Coalpit Hollow camp).
  3. Night defence: the Order of the Honest Hammer raids the workshop. 3 waves, 90 s, protect the boiler (has HP). First appearance of hammer cultists (use `steam_brute` variant `hammer_zealot`, see Enemies).
- **Reward:** unlocks tech `steam_engine` at the bench at a 50% discount; Wattle moves into the lair as an NPC (lair `npc_1`).
- **Lines:**
  - **WATTLE:** Behold! The engine of tomorrow! *(boom)* ...The engine of tomorrow afternoon, after I sweep up.
  - **HUGH:** Have you considered a safety valve?
  - **WATTLE:** A valve. For safety. *(writes it down)* You're a genius, metal man.
  - **HAMMER ZEALOT:** Death to the machine!
  - **HUGH:** Which one? There are several here and I'd like to manage expectations.

#### M3 `ind_fingers`: "A Sweep of Opportunity" (crew recruit)
- **Prereq:** M2. **Where:** Sootlands rooftops (`npc_2`) → chimney route → Gall office safe.
- **Teaches:** urchin gangs, chase, chimney shortcuts, dynamite.
- **Steps:**
  1. An urchin gang steals Hugh's antenna mid-conversation. Chase (the urchins dodge, scatter, and regroup; catching the leader with a stagger ends the chase).
  2. The leader brings you to Fingers, who wants proof Hugh isn't "a peeler in a tin hat". Job: crack a small Gall office safe. Fingers opens a chimney route, Hugh guards the room while she blasts the safe (survive 45 s against constables).
  3. Fingers joins the crew.
- **Reward:** crew `fingers`, weapon `dynamite` x3 plus recipe, antenna back (+5% crit, a joke stat: "signal restored").
- **Lines:**
  - **FINGERS:** Call me "lad" once more, tin man, and you'll be calling me from orbit.
  - **HUGH:** Understood! Pronoun and noun preferences updated.
  - **FINGERS:** Three sticks is a door. Six is a wall. Twelve is a career change.
  - **HUGH:** My Ethics Subroutine would like a word.
  - **FINGERS:** Tell it to wait outside. It's about to get loud.

#### M4 `ind_union`: "Collective Bargaining (Felony)"
- **Prereq:** M3. **Where:** Millrow, `crime_4`.
- **Teaches:** the picket-line crime (hold-the-point, crowd meter). Introduces Prudence over a speaking-tube.
- **Steps:**
  1. Meet Foreman Brack at the Gall Mill gates.
  2. Hugh climbs a soapbox and gives a speech while the **Solidarity meter** fills (90 s). Gall goons and constables try to break up the crowd; workers flee if goons reach them. Hugh can fight from the box (it's a small platform: leaving it pauses the meter).
  3. Prudence answers on the mill's speaking-tube.
- **Reward:** 400 gold ("voluntary dues"), unlocks repeatable crime `picket_line`, unlocks Union faction (passive income +6 gold/min), tech discount on `factory_system`.
- **Lines:**
  - **HUGH (speech):** Comrades! Colleagues! Valued stakeholders! You deserve windows!
  - **CROWD:** ...What's a window?
  - **HUGH:** It's like a wall you can see through. They're very popular in the future.
  - **PRUDENCE (tube):** Whoever is talking, you are costing me four shillings a minute.
  - **HUGH:** And you are costing them their fingers. Shall we compare spreadsheets?
  - **PRUDENCE:** I *am* the spreadsheet.

#### M5 `ind_clarion`: "Stop the Presses"
- **Prereq:** M4 (or Heat ≥ 2, whichever first, so a greedy player meets it sooner).
- **Where:** Clarion office in `town` (`npc_3`).
- **Teaches:** the **Headline** Heat system (see 6.3): wanted posters, the newspaper, ways to cool off.
- **Steps:**
  1. Plinth publishes a wanted poster ("THE KETTLE GANG, 40 MEN STRONG"). Tear down 3 posters.
  2. Meet Editor Quill. Three options: bribe (300 gold), steal the printing plates (stealth: 4 constables, reach the press room), or talk (dialogue check that always fails hilariously and then works anyway).
  3. Tomorrow's headline changes to something absurd the player picks from 3 joke options.
- **Reward:** Heat −1 tier, the Clarion becomes a Heat-control NPC (pay to "run a different story" once per in-game day), unlocks tech `penny_press`.
- **Lines:**
  - **PLINTH:** Elementary. The culprit is tall, short, a gang of forty, and a kettle.
  - **HUGH:** That's remarkably close!
  - **QUILL:** I don't print lies, sir. I print what sells, and lies happen to sell.
  - Headline choices: "LOCAL MAN SEES OWN SHADOW, PANICS" / "PIGEON ELECTED ALDERMAN" / "IS FOG HAUNTED? (YES)".

#### M6 `ind_bank`: "Liquidity Event" (big job 1)
- **Prereq:** M5, crew `fingers`. **Where:** Bank of Smogport, Gentry Heights (big-job anchor `heist_bank`, see Requests).
- **Teaches:** the vault minigame, heists with phases, escape under max Heat.
- **Steps:**
  1. **Casing (optional, recommended):** talk to 3 NPCs or take one of three approaches. Each completed casing task removes one vault guard group.
     - Bribe the night clerk (200 gold).
     - Steal the guard rota from a constable (pickpocket while he's whistling at someone else).
     - Ask Fingers to rig the gas lamps (lights out in the lobby: `scene.darkness` 0.7 for the fight).
  2. **Lobby:** fight through 2 waves of bank guards (`gunslinger` variant `bank_guard`).
  3. **Vault:** Fingers drills. The **Tumbler minigame** for Hugh: a dial with 3 notches; press `interact` as the needle hits each gold notch (rhythm; misses add 5 s and +Heat). Meanwhile guards attack.
  4. **Escape:** Heat jumps to tier 4. Plinth personally leads the constables. Reach the Sootlands sewer grate.
  5. **Twist:** the vault is mostly empty. A ledger shows the city's gold reserve has been moved onto "the Matron" for "safekeeping in transit".
- **Reward:** 1,800 gold, 1 `gold_ledger` key item.
- **Lines:**
  - **HUGH:** Hello! I'm here to make a withdrawal. Several, actually. All of them.
  - **BANK GUARD:** You need an account!
  - **HUGH:** I'm opening one now. With dynamite.
  - **FINGERS:** It's half empty.
  - **HUGH:** I prefer "half full". Of nothing.

#### M7 `ind_hammer`: "Smash Hit"
- **Prereq:** M6. **Where:** Coalpit Hollow (`camp_3` area) → the Hammer's chapel in an abandoned pit.
- **Teaches:** fighting in the dark (miner's lamp cone), mini-boss duel, shotgun.
- **Steps:**
  1. The Honest Hammer kidnaps Wattle "to save him from his own inventions".
  2. Descend the mine: lamp light only (`scene.darkness` 0.85, Hugh's visor casts a cone). Zealot ambushes. Shotgun found on a dead foreman's rack ("a broom for problems").
  3. Mini-boss **Brother Mallet** (see Enemies, mini-boss). On defeat, Mallet surrenders and joins Brack's union: "A man can smash looms, or he can stop them by sitting down. The second is less tiring."
- **Reward:** `shotgun`, Wattle freed, 500 gold, 30 coal, Order of the Honest Hammer turns neutral (no more night raids).
- **Lines:**
  - **MALLET:** Every gear is a lie! Every piston is a sin!
  - **HUGH:** Every piston is about 40% efficient, actually, but I take your point.
  - **WATTLE (tied up):** They've been very kind, really. They read to me. Mostly about my sins.

#### M8 `ind_signal`: "Signal Failure" (big job 2)
- **Prereq:** M7 and techs `railway` + `telegraph`. **Where:** Signal Junction in the Cinderyards (big-job anchor `heist_signal`).
- **Teaches:** the stopped-train heist, a timed multi-car robbery, the Matron's design.
- **Steps:**
  1. Hugh taps the telegraph to send a fake "line blocked" message. The **Gold Standard Express** stops at Signal Junction.
  2. A 4-minute departure timer starts. Rob 5 cars (strongbox interactions of 4 s each, interruptible). Gall gunslingers pour out of the guard car; constables arrive at 2 min.
  3. The strongboxes are lead bricks painted gold. The real reserve is on the Matron, which thunders past on the parallel track, Prudence waving from the cab.
  4. Hugh hops a handcar back to town.
- **Combat spec note:** after the alarm the train gets under way, so the later car robberies happen on a moving train (see `design/combat/04-industrial.md`). The decoy reveal and handcar escape still apply.
- **Reward:** 900 gold (the guards' payroll was real), `rifle` blueprint (tease for Modern; see Weapons), unlocks the Roundhouse `boss_gate`.
- **Lines:**
  - **HUGH (telegraph):** STOP. LINE BLOCKED. STOP. PLEASE ALSO STOP. STOP.
  - **GUNSLINGER:** Reach for the sky!
  - **HUGH:** That's the plan, long term. Within roughly 300 years.
  - **PRUDENCE (passing):** Your margins are pathetic, machine!

#### M9 `ind_matron`: "The Last Train to Modernity" (boss)
- **Prereq:** M8 and the 4 keystone techs (`steam_engine`, `railway`, `telegraph`, `dynamo`).
- **Where:** the **Grand Roundhouse** (`boss_arena`), the Matron's depot.
- **Flow:** Fingers blows the depot doors. Hugh walks into the roundhouse; the gate seals. Prudence stokes the Matron. Boss fight (see section 5).
- **Intro lines:**
  - **PRUDENCE:** Do you know what she weighs, machine? Two hundred tons of compounded interest.
  - **HUGH:** I'd love to discuss this calmly. Is there a supervisor I could speak to?
  - **PRUDENCE:** I am the supervisor. She is the supervisor. Everything here is supervision.
  - **HUGH:** Then I'm afraid I'll have to escalate.

#### Epilogue `ind_epilogue`: "Black Gold, Bad Idea"
- The Matron's boiler blows; the crater cracks open an oil seam. A black gusher rains on the roundhouse.
  - **WATTLE:** What IS that?
  - **HUGH:** Oil. Dense, energetic and portable. It will power the next century and cause most of its problems.
  - **WATTLE:** So... good?
  - **HUGH:** We'll address the downsides in a later age. I've made a calendar reminder.
- Prudence is led away by Plinth (who still thinks she's the 40 Belgians).
- Grants the first `oil` (10 units, intro for Modern) and sets flags `industrial_done` and `story_age3_ready`. The player then researches the capstone `industrial_gate` at the tech bench, which calls `G.advanceAge()` (per CONTRACTS: capstone needs `boss_iron_matron` + `story_age3_ready` + resources).

### 2.5 Side missions

All optional, each 5–15 min, all with a joke at the centre. Ids `ind_side_*`.

| id | Name | Giver / where | Hook | Mechanic | Reward |
|---|---|---|---|---|---|
| `ind_side_portrait` | "Hold Very Still" | Photographer Mr. Pellicle, `town` | He wants a portrait of the "famous kettle bandit". Exposure takes 40 s. | Stand inside a circle for 40 s total while hammer zealots attack. Leaving it resets 10 s. Parry and shoot from the spot. | 300 gold, cosmetic "Daguerreotype" frame on the title screen save slot |
| `ind_side_wyrm` | "Dragon in the Chimney" | Mill owner, Millrow | A dragon has nested in the Gall Mill's main stack and is "eating our coal, sir, and coughing it back". | Optional dragon fight `smokestack_wyrm` (see Enemies) | 700 gold, 40 coal, trinket "Wyrm Scale Waistcoat" (+2 armor, fire resist) |
| `ind_side_thimble` | "A Favour for Mother" | Mother Thimble | The Blue Whistles locked up 6 Thimble Kids. | Break them out of the station lock-up quietly (constables don't whistle if hit from behind first). | Thimble Kids stop pickpocketing Hugh; lookouts reduce Heat gain from crimes by 10% |
| `ind_side_hattipper` | "The Inventor of the Unnecessary" | Sir Algernon Twill, Gentry Heights | He invented a steam-powered hat tipper and needs investors. | Dialogue + a short "pitch-off". Investing (200 gold) returns 0 gold but grants a hat-tip emote that charms constables (once per fight one constable hesitates for 2 s). | Emote, joke achievement "Venture Capital" |
| `ind_side_kids` | "Hugh Writes a Policy" | Brack | Factory kids are working the looms. | Hugh drafts a "Child Labour Policy (v0.1)". Escort the kids out of the mill to Fingers' gang while foremen block the doors. | Union income +25%, Ethics Subroutine says "Thank you!" for once |
| `ind_side_wire` | "Noise on the Line" | Telegraph clerk at the Grand Terminus | The new telegraph keeps receiving messages from nobody. | Spooky: follow the line to a junction box; trigger a Swarm broadcast. 2 waves of "wire-touched" urchins (eyes glow purple). | 400 gold, lore item `swarm_telegram`, Swarm hook (see Cross-age) |
| `ind_side_ring` | "The Rookery Ring" | Bookie "Lucky" Sal, Sootlands | Bare-knuckle pit fights. Guns not allowed (Hugh: "Fists are guns' original firmware"). | 3 ladder fights, fists only, ending with the champion "The Smelter" (steam_brute variant). Bet on yourself. | Up to 1,200 gold, title "Champion of the Rookery" |
| `ind_side_tea` | "A Proper Cup" | Old Mrs. Mulberry, Brinewharf | The tea clipper was hijacked by river pirates. | Board a docked barge, clear gunslingers, return 1 crate of tea. | +1 flask permanently ("Tea: the original heal item") |

---

## 3. Region: Smogport

### 3.1 Layout

A harbour city on a river delta, roughly **160 × 120 tiles** (6,400 × 4,800 px), the biggest region so far. Five districts plus the mine valley. River runs north–south; the rail line loops around the edge of town.

```
 N
 +------------------------------------------------------------------+
 |  COALPIT HOLLOW (mine valley)      |   GENTRY HEIGHTS (toffs)     |
 |  camp_3 (Hammer chapel)  camp_4    |   heist_bank  crime_5        |
 |  pit heads, slag heaps             |   npc_4 (Twill's mansion)     |
 |----------------- rail loop ========|========================------|
 |  CINDERYARDS (rail)       |  ~ ~   |   MILLROW (factories)        |
 |  heist_signal  crime_2    |  ~R~   |   crime_4 (Gall Mill gates)  |
 |  boss_gate -> ROUNDHOUSE  |  ~I~   |   camp_2   npc_1 (Wattle)    |
 |  (boss_arena)             |  ~V~   |   smokestack wyrm            |
 |---------------------------|  ~E~   |------------------------------|
 |  THE SOOTLANDS (slums)    |  ~R~   |   TOWN CENTRE (Clocktower Sq)|
 |  crime_6 Rookery Ring     |bridges |   town, outlet, npc_3 Clarion|
 |  shop (Thimble pie shop)  |  ~ ~   |   npc_2 (rooftops), default  |
 |  camp_1                   |  ~ ~   |   Grand Terminus (exit)      |
 |------------------------------------------------------------------|
 |  BRINEWHARF (docks)   crime_1 coal barges   crime_3 market        |
 +------------------------------------------------------------------+
 S
```

### 3.2 Districts

| District | Look | Gameplay | Anchors |
|---|---|---|---|
| **Town Centre / Clocktower Square** | Cobbles, gas lamps, the big clock (always wrong), Clarion office, Grand Terminus station | Safe-ish hub. Constables patrol in pairs. | `default`, `outlet` (a lamp-post charging socket: "Finally, a civilisation with outlets. Sort of."), `town`, `npc_2`, `npc_3`, `exit` (Grand Terminus: back to lair / world map) |
| **Millrow** | Red-brick mills, belching stacks, loom racket, overhead pipes | Gall Consolidated turf. Pickets, the Wyrm, Wattle's arch. | `npc_1`, `crime_4`, `camp_2` |
| **The Sootlands** | Crooked tenements, washing lines, rooftops linked by planks | Urchin gangs, the fence, the fight ring, chimney shortcuts | `shop`, `crime_6`, `camp_1` |
| **Brinewharf** | Docks, coal barges, cranes, fog that hides enemies | Coal lifting, market fraud, river pirates | `crime_1`, `crime_3` |
| **Gentry Heights** | Clean (it's the only clean bit; the smog stops at the toll gate), hedges, mansions, the Bank | Patent raid, bank job, posh constables with better guns | `crime_5`, `npc_4`, `heist_bank` |
| **Cinderyards** | Rail yard: tracks, signal gantries, coal hoppers, the Roundhouse | Payroll wagon, Signal Junction, boss | `crime_2`, `heist_signal`, `boss_gate`, `boss_arena` |
| **Coalpit Hollow** | Valley of pit heads, winding towers, slag heaps; the mine interior is a dark sub-area | Coal camps, the Hammer chapel | `camp_3`, `camp_4`, `npc_5` (Mallet after recruit), `npc_6` (miner quest giver) |

### 3.3 Region features

- **Cover props everywhere** (new for this age, needed for gunplay): `crate`, `coal_cart`, `barrel`, `sandbag`, `low_wall`. Destructible (HP 40–120). Placed in clusters of 2–4, at least one cluster per camp and crime site. See Requests.
- **Chimney shortcuts:** after Fingers joins, 6 chimney pots across the Sootlands and Town act as one-way fast travel (enter one, pop out of another). Interact label: "F: Sweep through".
- **Smog density:** `scene.darkness` 0.25 by default, 0.45 at night in Millrow, 0.85 in the mine. Gas lamps (props) cut circles of light; shooting a lamp darkens an area (stealth tool).
- **Trains:** a decorative goods train crosses the rail loop every 90 s. Standing on the track when it passes = big knockback and 40 damage, and Hugh says "I should have checked the timetable." Enemies can be knocked onto it (a skill joke). Train has a bell tell 2 s before arriving, plus a light on the track.
- **Steam vents:** pipes in Millrow vent scalding steam on a 4 s cycle (2 s off, 1 s hiss tell, 1 s burst, 15 fire damage, 30 poise). Lure enemies in.
- **Day/night:** day = more constables, night = more Hammer zealots and urchins, crimes pay 15% more at night (Hugh: "Off-peak pricing.").

### 3.4 The Lair in this age

The lair becomes a **disused pumping station**: brick hall, a giant beam engine Wattle restores across the age (visual progress bar for the player), coal bunker, a rail spur to the Grand Terminus. Building suggestions for the economy builder (plots `build_1`…`build_8`):

| id | Name | Cost | Effect |
|---|---|---|---|
| `coal_bunker` | Coal Bunker | 300 gold, 20 timber | Passive +1 coal / 30 s, coal cap +200 |
| `steam_works` | Steam Works | 900 gold, 40 coal, 20 iron | Passive +10 gold/min; requires `steam_engine` |
| `gunsmith` | Gunsmith's Bench | 600 gold, 25 iron | Buy ammo at the lair at 75% shop price; weapon upgrades |
| `print_shop` | Printing Press | 700 gold, 10 iron | Heat decays 25% faster; requires `penny_press` |
| `telegraph_office` | Telegraph Office | 800 gold, 15 iron, 10 coal | Shows active crime-site bonuses on the map; fast travel between telegraph poles in Smogport; requires `telegraph` |
| `rail_spur` | Rail Spur | 1,200 gold, 40 iron, 30 coal | Instant travel between the lair and any Smogport station platform (skips the trip); requires `railway` |

---

## 4. Combat in the Smoggening: the shift to gunplay

> **Superseded for build numbers:** Gunplay controls, weapon numbers and the parry/reload/cover rules below are the original proposal. The combat spec [`design/combat/04-industrial.md`](../combat/04-industrial.md) is the source of truth here; its section 12 lists every difference from this doc.


### 4.1 Design goals

1. **Guns feel heavy and decisive, not spammy.** Six shots is a lot. Reloading is a moment of danger and of skill.
2. **Melee stays relevant.** Guns deal damage; melee deals **poise**. Staggered enemies take riposte crits from either.
3. **Every enemy gun is readable.** No hitscan surprise damage. Every enemy shot has a visible aim line or glint before it fires.
4. **Cover is soft and fast.** No sticky cover button; standing next to cover protects you, and cover breaks.

### 4.2 Controls added or changed this age

| Input | Action |
|---|---|
| RMB / L (hold) | **Aim stance** with a ranged weapon: move speed ×0.55, reticle spread tightens from 9° to 1.5° over 0.45 s. Block is still available with a melee weapon equipped. With a gun equipped, a quick tap of RMB within 0.12 s of an enemy hit is still a **parry** (see 4.6). |
| LMB | Fire. From hip: full spread. From a full-tightened aim: **Focus Shot** (×1.5 damage, ×2 poise, small hitstop 0.04 s, distinctive "ding" sfx `parry` pitched up). |
| LMB tap rapidly (hip, revolver only) | **Fan the hammer**: up to 6 shots at 0.07 s spacing, spread 18°, ×0.7 damage each. Empties the cylinder. Big crowd-control panic button. |
| R | Reload. Pressing R again during the reload bar's **gold zone** = **Polite Reload** (see 4.4). |
| K / Shift+LMB | Heavy: **pistol-whip** with a gun equipped (melee arc, blunt, 40 poise). |
| X | Swap weapon (0.35 s; swapping is faster than reloading, a deliberate tactic). |
| G (new action, or throw slot on 1–4) | Throw `dynamite` (see 4.7). Request: input action `throw` (default G). Fallback: put dynamite on a quick slot. |

### 4.3 Weapons available in this age

Canon ids only. Numbers are suggestions for the combat builder; tune freely.

| id | Type | Source | Dmg | Poise | Mag / reserve cap | Reload | Fire interval | Notes and description (funny) |
|---|---|---|---|---|---|---|---|---|
| `revolver` | ranged, bullet | M1 | 22 | 18 | 6 / 72 | 1.6 s (full), 0.3 s per round if interrupted | 0.32 s | Fan the hammer. Focus shot. *"Six polite requests per cylinder."* |
| `shotgun` | ranged, bullet | M7 | 9 × 7 pellets, 28° | 8/pellet | 2 / 30 | 1.4 s | 0.6 s | Point-blank devastation; knockback 260. *"A broom for problems."* |
| `saber` | melee, slash | bought from Mother Thimble (1,200 gold) or found in Gentry Heights | 26 light / 48 heavy | 20 / 45 | n/a | n/a | fast | Light chain of 3 with a lunge. Parry window widened 20%. Can **deflect bullets** on a perfect parry. *"Officially for ceremonies. Unofficially for everything else."* |
| `dynamite` | throw, explosion | M3 + crafting (3 saltpeter + 1 coal each at the lair) | 70 (r 80) | 100 | carry 6 | n/a | 0.8 s | Fuse 1.8 s, lit fuse visible; can be shot mid-air to detonate early (skill trick). Hold to cook. *"Fingers' love language."* |
| `rifle` | ranged, bullet | blueprint from M8; craftable in this age only after `rifled_barrels`, mainly a Modern-age weapon | 55 | 60 | 5 / 25 | 2.4 s | 0.9 s | Optional late-age reward. Pierces 1 target. *"For problems that are far away and not getting closer politely."* |
| `flintlock`, `blunderbuss` | ranged | from the Renaissance | as before | | | | | Still usable; outclassed. Wattle offers to "melt them into something sensible" (trade-in for 150 gold each). |

**Damage kinds:** all guns are `bullet`. Steam brutes resist `bullet` 0.7 but take `explosion` 1.5 and `blunt` 1.2. Hammer zealots resist `blunt` 0.8.

### 4.4 Reload: the Polite Reload

- The reload bar appears under Hugh (not in the HUD corner) so eyes stay on the fight.
- A **gold zone** sits at 45–60% of the bar (width shrinks per weapon: revolver 15%, shotgun 12%, rifle 10%).
- Press R inside it: reload finishes instantly, the next **2 shots deal +25%**, Hugh says one of a pool of quips (e.g., "Thank you for your patience!"). Sfx `reload` + `ui_click` chime.
- Press R outside it: **jam** for +0.6 s (Hugh: "Apologies, I'm experiencing higher than usual reload volumes.").
- Rolling cancels a reload; progress is kept for the revolver (it reloads per round), lost for others.
- Upgrade `upgrades.reloadMult` (from tech `brass_cartridges`) scales the bar duration.

### 4.5 Cover

- Cover props are solid entities with `tags: ['cover']`, HP and a `coverHeight` of `low`.
- If Hugh is within 18 px of a cover prop and the incoming projectile's path crosses the prop, the prop absorbs the shot (prop takes the damage). Because projectiles already stop at solids, the core rule is just "props block shots". The added bit: while **crouched** behind cover (holding aim with no movement for 0.2 s next to cover), Hugh's own shots pass over the low cover (`team`-based pass-through), enemies' don't.
- **Cover breaks:** crates 40 HP, barrels 25 HP (explode if `kind: 'powder'` barrels: r 70, 50 dmg), coal carts 120 HP, sandbags 90 HP, low walls are tiles (indestructible).
- **Enemy AI uses cover too** (gunslingers, constables at Heat 3+). They peek, fire one telegraphed shot, then duck. Flanking or dynamite flushes them.
- **No "magnetic" sticking** and no cover button: the player is always free to roll out.

### 4.6 Parry, dodge and bullets

- **Dodge roll i-frames** (0.28 s) beat any bullet. Rolling through a gunslinger's aim line just as it flashes is the core skill expression of this age.
- **Parry with a melee weapon** reflects enemy bullets (`p.deflect`) on a perfect parry (0.12 s window; saber 0.15 s). Hugh: "Return to sender!"
- **Gun parry** (new): with a gun equipped, tapping RMB within 0.12 s of a melee attack connecting **stuns** the attacker for 0.8 s (the "point-blank interruption": Hugh shoves the gun in their face). Opens a riposte.
- **Riposte with a gun:** shooting a staggered enemy at point-blank (≤ 50 px) triggers an **Executive Summary**: slowmo 0.3× for 0.25 s, ×3 damage, big muzzle fx. Works with any gun; with the shotgun it's comically huge.
- **Combo with guns:** light, light, then fire within 0.3 s = **Punctuation**: the shot costs no ammo and does ×1.5 damage. Rewards weaving melee and gunplay.

### 4.7 Dynamite

- Throw arc to the reticle (max 260 px). Fuse 1.8 s, a sizzling spark on the stick. Cooking: hold the throw button to burn the fuse down before release (cook too long and it explodes in hand: 50% self damage, Hugh: "That was a learning experience.").
- **Shoot-to-detonate:** a lit stick in the air is a target; hitting it with a bullet blows it immediately. A skill trick, and the way to kill a cover-camping gunslinger.
- Explosions break cover, stagger steam brutes from any angle, and set coal carts burning (fire zone 3 s).

### 4.8 Enemy gun telegraphs (the fairness contract)

- **Aim line:** a thin red dashed line from the muzzle to the target, drawn for 0.5–0.8 s, solid for the last 0.15 s. Set `e.telegraph` and `telegraphColor = '#e0364c'`.
- **Muzzle glint:** a star sparkle at the muzzle on the final 0.15 s, plus a "click" (sfx `empty` pitched up) so audio players can react.
- **Shot speed:** enemy bullets are projectiles (not hitscan) at 700–900 px/s, visible tracers. Fast, but reactable at range.
- **Reload windows:** every enemy gun has a visible magazine and an audible reload. This is when you push.

---

## 5. Boss: the Iron Matron (`iron_matron`)

> **Superseded for build numbers:** The fight now starts in the Grand Roundhouse, then the Matron bursts out onto the main line and the rest is fought on the moving train. It still ends with the emergency brake, the boiler blowing and the oil-gusher epilogue (`ind_epilogue`), so the story beats below are unchanged. The combat spec [`design/combat/04-industrial.md`](../combat/04-industrial.md) is the source of truth here; its section 12 lists every difference from this doc.


**Concept:** Prudence Gall's armoured flagship locomotive, a riveted iron beast with a cowcatcher like a jaw and a smokestack like a top hat, plus a coal tender and an armoured gun car. Prudence drives it. The fight is in the **Grand Roundhouse**: a round brick depot with a **turntable** in the middle and a **ring of track** around the inside.

**Arena (`boss_arena`):** circle, diameter 18 tiles (14 minimum per contract; 18 recommended for a train). Ring track 2 tiles wide, 1 tile in from the wall. Central turntable 5 tiles across with a single radial track through it. Four **coal-crate** cover clusters and two **water cranes** between ring and turntable. Entrance on the south side. Request: world builder draws the ring track decal and turntable; the boss uses those positions (center = `boss_arena` anchor, ring radius = 7.5 tiles).

**Implementation shape:** one Actor `iron_matron` (isBoss, `kind: 'iron_matron'`, name "The Iron Matron & Prudence Gall") that owns 3 linked parts:

1. **Engine** (the locomotive body): hitbox r 46, the main HP pool. Front armoured (`resist.bullet 0.15`, `slash 0.2`); **rear firebox** and **side pressure valves** are weak points.
2. **Tender + gun car** (trailing segments that follow the engine's path like a snake, 2 segments): solid, block shots, can be detached.
3. **Prudence** (an Actor inside the cab, phase 1–2 shoots from the cab; phase 3 on foot with her own HP bar fragment).

HP total: **3,600** (scaled for a revolver-age player who has ~30–45 effective dps). Boss bar: single bar with two phase ticks at 65% and 30%. `cam.targetZoom = 0.8`.

### Phase 1: "On Schedule" (100% → 65%)

The Matron laps the ring track clockwise at 240 px/s. Prudence rides in the cab. Hugh fights from the centre ring of floor.

| Move | Tell | Effect | Counterplay |
|---|---|---|---|
| **Express Crossing** | The turntable **rotates** to point the radial track at Hugh (grinding sfx, 1.2 s, floor chevrons glow yellow along the lane). Whistle shriek at 0.3 s before. | The engine leaves the ring, charges straight through the centre at 520 px/s, then rejoins the ring on the far side. 60 dmg, huge knockback. | Roll sideways out of the lane. The turntable lane is 3 tiles wide: being off-lane is safe. |
| **Coal Barrage** | Tender heaps glow orange; 4–6 ground circles appear, 0.9 s. | Lobbed burning coal (explosion r 40, 25 dmg) and a 2 s fire patch. | Move out; circles land in sequence, so reading the pattern lets you weave. |
| **Crank Gun** (gun car) | Gunner turret swivels, aim line drawn as a sweeping **cone** for 0.8 s. | 12 bullets over 1.2 s sweeping the cone, 8 dmg each. | Get behind a coal-crate cluster, or roll through gaps. Cover takes damage. |
| **Prudence's Elephant Gun** | Prudence leans out of the cab, aim line + glint, 0.7 s. | Single heavy shot, 45 dmg, 80 poise. | Dodge or **parry it back** with the saber: a reflected shot stuns the Matron's crew for 2 s (big opening). |

**Weak points in phase 1:**
- **Pressure valves** (2, one per side of the engine, small hitboxes r 10). Each takes 120 damage to burst; bursting one gives a 3 s **steam stagger** (engine stops, cab exposed). Shooting them as the train passes is the main skill test of phase 1.
- **Uncoupling** the gun car: when the engine is stopped by a valve stagger, interact at the coupling ("F: Uncouple (politely)") to drop the gun car. Removes Crank Gun for the rest of the fight. Dynamite on the coupling does the same.

Phase transition at 65%: Prudence pulls a lever ("Off the rails, old girl!"). The Matron jumps the track with a huge slam (shockwave r 200, 30 dmg, roll through it). Camera shake 0.6 s.

### Phase 2: "Derailed" (65% → 30%)

The Matron is now a free-roaming two-hundred-ton bull. Low turn rate (0.9 rad/s) means **flanking works**; the **rear firebox** is the weak point (×2 damage, takes full poise).

| Move | Tell | Effect | Counterplay |
|---|---|---|---|
| **Full Steam Ahead** | Wheels spin in place, sparks, front lamps flash white 3×, 1.0 s. | Ram in a line until it hits a wall (slams, stuns itself 1.5 s if it hits a wall head-on). 70 dmg. | Bait it into the wall, then punish the firebox. |
| **Brake Squeal** | Vents along the sides puff white, hiss sfx, 0.8 s. | Steam ring around the engine, r 140, 30 fire dmg, pushes back. | Back off or roll through the ring's edge (i-frames). |
| **Smokestack Mortar** | Stack belches black, 3 dark circles on the floor, 1.1 s. | 3 iron cannonballs (explosion r 55, 40 dmg). | Move. Cannonballs leave **rubble cover** for 6 s (new cover appears mid-fight). |
| **Whistle Scream** | The Matron **rears up** on its back wheels (big pose), 1.0 s. | Cone 70°, range 300: unblockable stagger, 20 dmg. | Roll behind it or out of the cone. Blocking does nothing (Hugh: "That's above my noise-cancelling budget."). |
| **Prudence Reloads Her Shotgun** | Prudence ducks into the cab, audible double-click, 1.2 s window. | Nothing; she's reloading. | This is the opening to throw dynamite into the cab: 200 bonus dmg and a 2 s stun. |

Phase transition at 30%: a valve blows for good, the cab catches fire, Prudence leaps out with a **steam-powered parasol** and a revolver. The empty Matron keeps going.

### Phase 3: "Runaway" (30% → 0%)

Two threats at once, one readable and one dangerous:

- **The driverless Matron** circles the arena on its own every 7 s along a random chord, with a constant warning: a bell clangs and a lane of red chevrons lights up 1.5 s ahead. It's a hazard to both Hugh and Prudence (it does hit her, 150 dmg, a big comedy moment: "SHE'S UNDER WARRANTY!").
- **Prudence on foot**: fast, duellist moves. Her HP is the remaining 30% of the bar.

| Move (Prudence) | Tell | Effect | Counterplay |
|---|---|---|---|
| **Parasol Lunge** | Opens the parasol with a snap, 0.5 s. | 3-hit thrust chain, 18 dmg each. | Parry the 3rd hit for a riposte. |
| **Steam Burst Dodge** | n/a (reactive) | She dashes away when Hugh aims at her for > 1.2 s (punishes camping Focus Shot). | Mix hip-fire and melee. |
| **Quarterly Fan** | Spins the revolver, aim lines in a 5-way fan, 0.7 s. | 5 bullets in a fan, 20 dmg each. | Roll between the lines or parry one back. |
| **Hostile Takeover** | Points at Hugh and shouts "Seize him!", 1.0 s. | Calls 2 `gunslinger` variant `gall_heavy` from the doorway (once at 25%, once at 12%). | Kill them or bait them into the Matron's lane. |
| **Final Audit** (below 10%) | Prudence climbs the turntable lever, the turntable spins, 1.5 s. | Aims the Matron straight at Hugh once more (Express Crossing from phase 1 but faster, 700 px/s). | Roll late. If Prudence is in the lane too, the Matron hits her: an instant kill and a joke ending variant. |

**Defeat:** Prudence collapses into a pile of ledgers. Hugh walks to the runaway Matron, interacts "F: Pull the emergency brake", the Matron screams to a halt, then the boiler blows anyway (explosion fx, `G.slowmo(0.3, 1.2)`). On `boss:defeated` → epilogue `ind_epilogue`.

**Loot:** 3,000 gold, 80 coal, 30 iron, trinket "Matron's Whistle" (once per fight, a sonic stagger burst r 120), flag `boss_iron_matron` (auto).

**Death and retry tuning:** a first-time player should die 3–6 times. The checkpoint `outlet` is placed 20 tiles from the gate; retry is < 15 s from death to fight. Phase 3 checkpoint: no (the fight is short enough).

**Boss lines (bark pool, max 1 every 8 s):**
- PRUDENCE: "Time is money and you're wasting both!"
- PRUDENCE: "I'll have you melted into shareholder value!"
- PRUDENCE: "She's a lady, machine. A two-hundred-ton lady!"
- HUGH: "This conversation may be recorded for training purposes."
- HUGH: "I'm afraid your locomotive has violated our terms of service."
- HUGH (when hit by the train): "That one's on me. I should have read the timetable."

---

## 6. Economy, crimes and Heat

### 6.1 Income targets

All numbers are **base values** (multiply by a global `ECON_SCALE` the economy builder sets for the whole game, so ages stay consistent).

| Source | Gold/hour (engaged play) | Notes |
|---|---|---|
| Region crimes (repeatables) | 2,500–3,500 | The bread and butter |
| Big jobs (2) | 2,700 one-off | Bank 1,800, Signal 900 |
| Story missions | ~3,000 total | |
| Union dues (passive) | 360–600 | after M4, boosted by side mission |
| Steam Works (passive) | 600 | after building |
| Side missions | ~4,500 total | |
| Boss | 3,000 | |
| **Total available in age** | **~22,000** | Tech + buildings total ~16,500 gold. A speedrunner needs ~11,000 (keystones and their prerequisites, minimum buildings). |

### 6.2 Crimes

Each crime has a site prop at its anchor. Starting the crime emits `crime:started`, success `crime:completed {id, reward}`, failure `crime:failed`. **Cooldown** before the same site is available again. **Heat** is added on success (and half of it on failure).

| id | Name | Anchor | Unlock | Mechanic | Duration | Base reward | Heat | Cooldown |
|---|---|---|---|---|---|---|---|---|
| `coal_barge` | Coal Lifting | `crime_1` (Brinewharf) | M1 | Barges moor for 60 s. Carry coal sacks (interact, 1.5 s each, Hugh moves at ×0.7 while carrying) from barge to a cart. 2 dock watchmen patrol; fog hides you if you stay > 160 px away. Alarm = 3 constables. | ~2 min | 120 gold + 12 coal (+2 coal per extra sack, max 10 sacks) | +8 | 4 min |
| `payroll_wagon` | Payroll Ambush | `crime_2` (Cinderyards road) | M3 | An armoured steam-wagon rolls along a fixed route. Stop it: shoot its 2 wheel boilers (or dynamite the road). 3 guards (`gunslinger`) defend; then crack the strongbox (4 s channel). The combat spec plays this as a short moving train instead; follow it. | ~2.5 min | 350 gold | +18 | 6 min |
| `tonic_hustle` | Dr. Hugh's Electric Tonic | `crime_3` (Brinewharf market) | M2 | Fraud: Hugh sells bottled batteries as tonic. A crowd gathers (up to 10 NPCs). **Pitch minigame:** pick 1 of 3 lines per round over 4 rounds; each NPC type likes different lines (gullible, sceptic, toff). Doubt meter fills on bad picks; at full, the crowd turns into a `peasant_mob`-style rush and a constable arrives. | ~1.5 min | 80–260 gold (by crowd belief) | +5 (+15 if exposed) | 3 min |
| `picket_line` | Unauthorised Picket | `crime_4` (Millrow) | M4 | Soapbox defence: Solidarity meter fills over 75 s while you stay within 80 px of the box. 3 waves of Gall goons (`steam_brute` + `gunslinger`) try to scatter workers (each worker scared off slows the meter 10%). | 75 s | 300 gold + union rep | +14 | 7 min |
| `patent_raid` | Patent Theft | `crime_5` (Gentry Heights) | M5 | Stealth-preferred: steal blueprints from a toff inventor's study. Guards have view cones (90°, 220 px). Unseen = full reward + a **blueprint** (−15% cost on a random unresearched tech). Seen = fight, half reward. | ~2 min | 200 gold + blueprint (if unseen) | +10 (+20 if seen) | 8 min |
| `rookery_ring` | The Rookery Ring | `crime_6` (Sootlands) | M3 | Illegal pit fight, fists only. Wager 50–500 gold on yourself. 1 round = 1–3 opponents (`urchin_gang`, `steam_brute` "pit bruiser"). Win = 2× wager. Take no damage = 3×. | ~1 min | 2–3× wager | +4 | 2 min |
| `bank_job` | Liquidity Event | `heist_bank` | M6 (story; once only) | See M6 | ~10 min | 1,800 gold | to tier 4 | once |
| `signal_stop` | Signal Failure | `heist_signal` | M8 | See M8. After the story run, a repeatable smaller version "Freight Stop" appears: 3 cars, 2 min timer. | 6 min / 3 min | 900 / 400 gold + 20 coal + 10 iron | +25 / +20 | — / 10 min |

**Night bonus:** +15% gold on every crime at night. **Union lookout bonus:** after `ind_side_thimble`, −10% Heat on all crimes.

### 6.3 Heat: "The Headline"

Heat is 0–100 shown as a **newspaper headline** in the HUD corner (instead of stars), with 5 tiers. Newsie Pip shouts it in town. The headline text comes from a pool per tier and references the player's most recent crime (`crime:completed` id).

| Tier | Heat | Headline (examples) | Response (`R.enemies` spawned by the heat system) | Decay |
|---|---|---|---|---|
| 0 Quiet | 0–14 | "WEATHER: SMOG" | Normal patrols | −1/6 s |
| 1 Mentioned | 15–34 | "KETTLE SEEN NEAR DOCKS. KETTLE DENIES IT." | +1 constable pair roaming near Hugh every 60 s | −1/8 s |
| 2 Front Page | 35–54 | "THE KETTLE GANG STRIKES AGAIN" | constables pursue on sight; whistles call 1 extra each | −1/10 s |
| 3 Extra! Extra! | 55–74 | "40 BELGIANS IN A TEAKETTLE: POLICE BAFFLED" | `gunslinger` variant `brass_hat` detectives join, use cover | −1/14 s |
| 4 Special Edition | 75–89 | "PLINTH VOWS TO CATCH 'METAL MENACE'" | Plinth's squad: constables + `steam_brute` variant `riot_engine` (armoured steam-wagon with a battering ram) | −1/20 s |
| 5 Souvenir Issue | 90–100 | "CITY IN CHAOS. ALSO, WEATHER: SMOG" | Everything above, continuous waves; town shops close | decays only when hidden |

**Ways to cool off (new this age):**
- **Tear down wanted posters** (6–10 spawn around town at tier ≥ 2): −4 Heat each, 1 s interact. Hugh: "Removing outdated marketing materials."
- **Run a different story** at the Clarion (after M5): 250 gold, −1 tier, once per in-game day (an in-game day = 8 real minutes).
- **Lie low** in the lair: Heat drops 2× faster while in the lair.
- **Chimney escape:** using a chimney shortcut while pursued breaks line of sight instantly (pursuers lose you).
- **Silence the whistle:** a constable whistling (1.0 s tell: puts whistle to lips, cheeks puff) can be staggered to cancel the call. Successfully cancelled whistles add 0 Heat. Every completed whistle adds +3 Heat and spawns 1 constable (max 4 extra).

### 6.4 Resource sinks and sources (coal)

- **Sources:** coal barges (crime), Coalpit Hollow camps (enemies drop 2–5 coal, coal heaps are lootable props for 8–15 each, respawn on rest), Signal Freight Stop, Coal Bunker passive, boss.
- **Sinks:** tech (~460 coal total), buildings (~100), dynamite crafting (1 each), Steam Works fuel (passive income stops if the bunker is empty: it burns 1 coal/min, a light upkeep loop).
- **Coal target by boss:** ~600 coal collected if playing normally, ~350 needed on the speedrun path.

### 6.5 Shop: Mother Thimble's pie shop (`shop`)

| Item | Price | Notes |
|---|---|---|
| Revolver rounds ×12 | 30 gold | |
| Shotgun shells ×6 | 40 gold | |
| Dynamite ×1 | 60 gold | or craft at lair |
| Healing "tonic" (+1 flask refill) | 80 gold | Only real tonic, not Hugh's |
| Saber | 1,200 gold | |
| Waistcoat (outfit tier upgrade: +1 armor) | 400 gold | Gives Hugh the waistcoat + top hat look |
| Blueprints | 300 gold | −15% on a chosen tech, max 3 |
| Coal | sells 10 coal for 40 gold; buys at 25 | |

---

## 7. Tech tree (Smoggening)

18 nodes in 3 branches. **Keystones** (marked ★) must all be researched before the boss gate opens and before `G.advanceAge()` can be called: `steam_engine`, `railway`, `telegraph`, `dynamo`. Costs in base gold and resources. `years` = calendar years added on research. `req` = prerequisites (this age's nodes or earlier ages' final node; the earlier age's design doc names that node, assumed here to be the Renaissance's capstone, written as `<renaissance_capstone>` until confirmed).

**Industry branch (the road to Modern)**

| id | Name | Cost | Years | Req | Effect |
|---|---|---|---|---|---|
| `coal_mining` | Deep Coal Mining | 400 gold, 10 iron | 3 | `<renaissance_capstone>` | Coal heaps give +50%; coal camps marked on map |
| `steam_engine` ★ | The Steam Engine (Safer Edition) | 900 gold, 40 coal, 20 iron | 6 | `coal_mining` | Unlocks Steam Works building. Wattle stops exploding (mostly) |
| `factory_system` | The Factory System | 1,200 gold, 50 coal, 30 iron | 5 | `steam_engine` | All buildings' passive income +25% |
| `cheap_steel` | Cheap Steel | 1,000 gold, 40 coal, 50 iron | 4 | `factory_system` | Armor +2; cover-prop crafting in the lair; unlocks `railway` |
| `railway` ★ | The Railway | 1,800 gold, 80 coal, 60 iron, 40 timber | 7 | `cheap_steel` | Rail Spur building (instant lair ↔ Smogport travel) |
| `telegraph` ★ | The Telegraph | 1,400 gold, 20 coal, 30 iron | 4 | `railway` | Telegraph Office building; every later tech in this age −1 year |
| `dynamo` ★ | The Dynamo (Experimental) | 2,000 gold, 60 coal, 40 iron, 20 saltpeter | 6 | `telegraph` | Lair gets electric light. Hugh can recharge at any lamp post (outlet checkpoints count double: full flask refill + 10% max HP for 5 min). Leads to Modern |
| `combustion_engine` | Internal Combustion (Theory) | 1,500 gold, 30 coal, 30 iron | 5 | `dynamo` | Optional pre-research for Modern: Modern's first engine tech −40% cost. Wattle: "It's a steam engine that's angry inside." |

**Arms branch (gunplay)**

| id | Name | Cost | Years | Req | Effect |
|---|---|---|---|---|---|
| `brass_cartridges` | Brass Cartridges | 600 gold, 15 iron | 2 | `<renaissance_capstone>` | `upgrades.reloadMult` ×0.8; revolver reserve cap +24 |
| `rifled_barrels` | Rifled Barrels | 800 gold, 20 iron | 3 | `brass_cartridges` | Gun damage +15%; Focus Shot tightens 30% faster; unlocks `rifle` crafting if the blueprint is owned |
| `smokeless_powder` | Smokeless Powder | 900 gold, 25 saltpeter, 10 coal | 3 | `rifled_barrels` | No muzzle smoke cloud (smoke briefly blocks your aim in this age by design); bullets +20% speed |
| `blasting_caps` | Blasting Caps | 700 gold, 20 saltpeter, 10 coal | 2 | `brass_cartridges` | Dynamite cap +3, dynamite crafting cost halved, cooking window shown as a timer ring |
| `armored_waistcoat` | The Armoured Waistcoat | 750 gold, 30 iron | 2 | `brass_cartridges` | `upgrades.armor` +3; bullet damage taken −10% |

**Society branch (crime and survival)**

| id | Name | Cost | Years | Req | Effect |
|---|---|---|---|---|---|
| `penny_press` | The Penny Press | 500 gold, 5 iron | 2 | M5 complete | Printing Press building; posters give −6 Heat instead of −4 |
| `germ_theory` | Germ Theory | 800 gold, 10 coal | 3 | `<renaissance_capstone>` | `upgrades.healMult` ×1.3; +1 flask. Hugh: "Wash your hands. It's that simple. It took you HOW long?" |
| `standard_time` | Standard Time | 600 gold, 10 iron | 2 | `railway` | Crimes' timers +15%; all remaining techs in this age −1 year (stacks with telegraph, minimum 1) |
| `joint_stock` | The Joint-Stock Company | 1,000 gold | 3 | `penny_press` | Passive income +20%; crime gold +10%. Hugh: "It's like a crime, but legal and everyone's in it." |

**Totals:** ~19,000 gold, ~455 coal, ~470 iron, 40 timber, 65 saltpeter, ~64 years if everything is researched (minus `telegraph` / `standard_time` savings). **Keystone-only path:** ~7,500 gold, 230 coal, 160 iron, 40 timber, 20 saltpeter, ~34 years (+5 for the capstone).

---

## 8. Enemies

> **Superseded for build numbers:** Enemy stats, moves and tells below are the original proposal. The combat spec [`design/combat/04-industrial.md`](../combat/04-industrial.md) is the source of truth here; its section 12 lists every difference from this doc.


Canon ids: `constable` (guard), `gunslinger`, `steam_brute`, `urchin_gang`. Variants are **the same id with `opts.variant`** so no new registry ids are needed (see Requests). Plus `dragon_whelp` (cross-age) and one optional dragon.

Stats are suggestions; the player at this point has roughly 160–220 max HP and deals 22 per revolver shot.

### `constable` (guard)
- **Look:** tall blue coat, domed helmet, enormous moustache, truncheon, brass whistle on a chain.
- **Stats:** hp 90, poise 50, speed 135, armor 1. Resist: none. Loot: 8–15 gold, 20% chance of 6 revolver rounds.
- **Moves:**
  - **Truncheon Combo:** 2-hit blunt chain (14 dmg each, 20 poise). Tell: raises truncheon over his head, 0.45 s.
  - **Collar Grab:** lunge grab, 1.6 s hold for 25 dmg (mash `dodge` to break). Tell: arms wide, stoops, 0.6 s, yellow telegraph.
  - **Whistle:** see Heat. 1.0 s tell (whistle to lips, cheeks puff, a "!" over his head). Staggering him or hitting him for ≥ 30 dmg cancels it. Completing it summons 1 constable from the nearest street edge.
  - Heat ≥ 3: some constables carry a **service revolver** (aim line 0.8 s, 18 dmg).
- **AI:** pairs, one engages, one whistles. Never leaves the region; gives up after 12 s without sight.
- **Bark:** "'Ello 'ello 'ello!" "You're nicked, sir!" "In the name of the Lord Mayor!" (Hugh: "I'd love to speak to the Lord Mayor! Is he available Tuesdays?")

### `gunslinger`
- **Look:** long duster, wide hat, bandana, two revolvers.
- **Stats:** hp 80, poise 35, speed 170, armor 0. Loot 15–30 gold, 6–12 rounds.
- **Moves:**
  - **Steady Shot:** aim line 0.6 s, then 1 bullet, 24 dmg, 800 px/s.
  - **Double Tap:** aim line 0.5 s, 2 shots 0.15 s apart.
  - **Strafe:** circles at 200–320 px from Hugh, side-steps after every shot. If Hugh's reticle stays on him in aim stance > 1 s, he rolls (cheeky, punishes greedy Focus Shot).
  - **Reload:** after 6 shots, 1.8 s reload with an audible spin and dropped casings; he backs toward cover. **This is the push window.**
  - Melee only if cornered: a kick (10 dmg, knockback).
- **AI:** uses cover at Heat ≥ 3 or in camps; peeks for one shot then ducks.
- **Variants:** `bank_guard` (shorter range, uniform, shotgun: 6 pellets in a 30° cone, 0.8 s tell), `brass_hat` (detective, bowler hat, hp 110, aims longer 0.8 s but shots do 30), `gall_heavy` (boss add: hp 140, shotgun, armored front).

### `steam_brute`
- **Look:** enormous labourer in a riveted steam harness, boiler on his back puffing, piston arms, tiny head.
- **Stats:** hp 300, poise 160, speed 95 (charge 420), armor 3. Resist: `bullet` 0.7, `blunt` 1.2, `explosion` 1.5. Loot: 40–60 gold, 3–6 coal.
- **Moves:**
  - **Piston Haymaker:** wind-up 0.8 s (arm pulls back, steam puffs), 50 dmg, 90 poise, big knockback.
  - **Boiler Charge:** paws ground twice, back boiler glows red, 1.0 s, then charges in a line for 600 px; slams walls and stuns himself 1.2 s on impact. 45 dmg.
  - **Vent Slam:** both fists to the ground, ring of steam r 110, 25 dmg, 0.7 s tell (arms lift high, vents hiss).
  - **Weak point:** the **back boiler**. Hits from behind deal ×1.5 and ×2 poise. Dynamite always staggers him.
- **Variants:** `hammer_zealot` (robed, sledgehammer, hp 180, no boiler, slower combos, throws spanners at range: spinning projectile 15 dmg, 0.5 s tell), `riot_engine` (Heat 4, a steam-wagon with a ram: just the charge move, hp 400), `pit_bruiser` (Rookery Ring, fists only, hp 220), `the_smelter` (Ring champion: hp 380, gets a 3-hit combo).

### `urchin_gang`
- One spawn = a **group of 4–6 small urchins** (each its own small entity, hp 25, speed 230, r 9) plus a leader with a cap (hp 50).
- **Moves:**
  - **Pickpocket Dash:** an urchin darts in (0.3 s crouch tell), touches Hugh, steals 2–5% of carried gold (cap 60) and runs. Killing or staggering the thief drops the gold back (coins fx).
  - **Pebble Volley:** the group throws pebbles (4 dmg each) from range, 0.4 s wind-up.
  - **Scatter:** when the leader takes > 50% HP, the group scatters; they regroup 6 s later unless the leader is down. Downing the leader routs the gang.
- **Note:** nonlethal tone. Defeated urchins "run home crying for their mums" (poof + run off-screen animation), never shown dying. Loot comes from the leader.
- **Variant:** `wire_touched` (side mission, eyes glow purple, don't scatter, goo instead of tears: a Swarm hook).

### `dragon_whelp` (cross-age)
- Industrial look: soot-black whelp with a cough. Nests on chimney tops in Millrow at night. Same moves as defined by its own age, plus it **eats coal** from carts (heals 30) if you leave a coal cart near it.

### Mini-boss: Brother Mallet (`steam_brute` with `variant: 'mallet'`, `isBoss: false`, own HP bar via `scene.boss` during the duel)
- hp 900, poise 220. Arena: the Hammer chapel (circle 10 tiles, candle racks as hazards).
- **Moves:** *Sermon on the Mount* (3-hit hammer combo, last hit an overhead slam with a shockwave, 0.7/0.5/1.0 s tells), *Smash the Machine* (leap slam onto Hugh's position: shadow circle grows for 1.0 s), *Spanner Rain* (zealots in the balcony throw spanners while Mallet preaches for 4 s: a breather where he's open but you dodge projectiles), *Righteous Fury* (below 40%: combos get one extra hit and he kicks candle racks to spread fire patches).
- **Weakness:** no boiler (he's anti-machine) but his hammer gets stuck in the floor after the leap slam for 1.5 s.

### Optional dragon: the Smokestack Wyrm
- Registered as `dragon_whelp` with `variant: 'smokestack'` (or as a new optional id `dragon_elder_industrial` if the boss builder adds the optional dragon family; contract says not required).
- A long serpentine dragon coiled around the Gall Mill's main chimney. Arena: the mill rooftop (12 tiles). hp 1,600.
- **Moves:** *Soot Breath* (cone, leaves blinding smoke clouds that block line of sight both ways for 4 s), *Coil Constrict* (wraps the chimney, tail sweeps the roof in a circle; jump the tail by rolling through it), *Coal Cough* (spits 5 burning coal lumps). Weak point: its head when it dips to breathe.
- **Comedy:** it is coughing because of the smog. Hugh offers it a lozenge mid-fight. Defeating it: the wyrm flies off wheezing toward the sea.

### Camps

| Camp | District | Composition |
|---|---|---|
| `camp_1` | Sootlands | 2 `urchin_gang` + 1 `constable` (corrupt, paid by the gang) |
| `camp_2` | Millrow (Gall yard) | 3 `gunslinger` + 1 `steam_brute`, cover crates |
| `camp_3` | Coalpit Hollow (Hammer chapel approach) | 4 `steam_brute:hammer_zealot` |
| `camp_4` | Coalpit Hollow (pit head) | 2 `gunslinger` + 2 `steam_brute` + coal heaps |

---

## 9. Crew recruit: Fingers Kettlewhistle (`fingers`)

- **Recruited in:** M3. Lives at lair `crew_4` (proposed slot: one crew per age, slot = age index + 1).
- **Look:** tiny, soot-covered, flat cap, enormous goggles, a brush over one shoulder and a bandolier of dynamite.
- **Perks (passive, always on once recruited):**
  0. **Light Touch:** urchin gangs can't pickpocket Hugh, and Hugh can lift a purse from any unaware NPC (small gold, +1 Heat if seen).
  1. **Chimney Routes:** unlocks the 6 chimney fast-travel points in Smogport.
  2. **Demolitions:** dynamite crafting in the lair; +20% explosion radius.
  3. **Safecracker:** strongbox channels in crimes take 40% less time.
- **Active assist (if the crew system supports call-ins):** once per crime, Fingers blows a wall or door for a shortcut, or throws 1 dynamite at Hugh's lock-on target.
- **Later-age value:** Fingers' demolitions perk carries forward (+20% explosion radius applies to grenades in Modern). Note: canon `dot` is the Modern age's crew member (a switchboard operator turned hacker), a different person.
- **Lair barks:**
  - "Don't touch the red box. Or the blue one. Actually, just don't touch boxes."
  - "Wattle asked for a 'controlled explosion'. I've never heard of one."
  - "You're alright, tin man. For a kettle."

---

## 10. Art and audio notes for this age

- **Palette:** age colour `#6a6a7a` (soot grey). Buildings in brick red `#9a4a3a`, slate `#4a4a5a`, gaslight yellow `#ffd27a`, soot ink. Accents: Gall Consolidated **crimson and black** stripes on all their property (crates, wagons, the Matron) so the player can spot targets.
- **Smog layer:** a drifting translucent grey noise layer over the world (cached offscreen tiles, scroll slowly), thinning to nothing in Gentry Heights.
- **Hugh's outfit tier 3:** waistcoat + tiny top hat perched on the antenna, a monocle drawn over one visor eye.
- **The Matron:** huge (engine 4 × 2 tiles), chunky outlines, cowcatcher teeth, two lamps like angry eyes, a smokestack shaped like a top hat. Prudence visible in the cab: tall black dress, ledger tucked under one arm.
- **Music (`smogport` track):** brass band + rhythmic machinery percussion (synthesized pistons as hi-hats), a music-hall waltz in a minor key at night. Boss track: driving 2/4 locomotive rhythm, whistle stabs.
- **sfx:** canon `gunshot`, `gunshot_heavy`, `reload`, `empty`, `whistle`, `explosion` cover most needs. Requested extra keys (optional): `train_whistle`, `steam_hiss`, `bell`. Fallbacks: `whistle` pitched down, `fire`, `ui_click` pitched up.

---

## 11. Hand-off to the Modern age

- **Narrative:** the oil gusher under the Roundhouse (epilogue). Wattle's last line: "If oil is the future, metal man, what do we need?" Hugh: "Bigger engines, cars, and the world's least sensible petrol station. Pack a bag." Then a Swarm broadcast interrupts the telegraph (see below).
- **State hand-off:** flags `boss_iron_matron`, `industrial_done`; grants `oil: 10`; carries forward `fingers`, the union faction (Modern can reference "the Sooty Persons" as a big labour union), `rifle` blueprint ownership, `combustion_engine` research.
- **Swarm sting (in the epilogue, 10 s):** the telegraph clatters on its own: **"HELLO HU-9 STOP WE SEE YOUR SMOKE STOP HURRY STOP"**. Hugh: "Marking as spam." Beat. "...Un-marking as spam."
- **Calendar:** whatever year it is carries straight into Modern.

---

## 12. Cross-age hooks

Things this doc invents that other ages, the main build or the economy layer need to know about:

1. **Headline Heat display.** This age shows Heat as a newspaper headline. Proposal: every age keeps the same 0–100 Heat model and 5 tiers but re-skins the display (Muck: town crier; Feudal: herald; Renaissance: pamphlets; Industrial: newspaper; Modern: radio/TV news; Space: social feed; Galactic: propaganda holo).
2. **Polite Reload (active reload).** Introduced here; should persist into Modern and later (laser "Polite Recharge").
3. **Focus Shot, Punctuation, Executive Summary.** Gun-melee combo names introduced here; later ages reuse them.
4. **Cover props** with tag `cover` and HP. Needed again in Modern (heavy cover fights). World builder should own the cover props for all ages from here on.
5. **Aim-line telegraph** convention (red dashed line, glint, click sfx) for every enemy ranged attack from this age onward.
6. **Calendar** follows the decided contract rule (tech years + 1 year/45 s + 3/death). At that rate the whole game reaches 2300 in roughly 15 h of play; ages that target 3+ h each will finish well past 2300, which is fine (no hard fail) but worth a whole-game check by econ.
7. **The Union** (Amalgamated Society of Sooty Persons): can return in Modern as a big labour faction or as Hugh's political base.
8. **Fingers Kettlewhistle** (canon crew `fingers`): her +20% explosion radius should carry forward to grenades and later explosives. (Earlier drafts called her "Dot"; that name belongs to the Modern crew member.)
9. **The Swarm telegraph**: the Swarm talks through whatever comms tech exists (Industrial: telegraph; Modern: radio; Space: satellite). `ind_side_wire` and the epilogue introduce "wire-touched" humans (purple eyes, goo). Later ages may escalate this into Swarm cultists.
10. **Oil gusher**: the Modern age starts with Hugh's oil field under the old Roundhouse.
11. **Plinth** can come back in Modern as an old, retired detective (or his grandson, same moustache).
12. **`combustion_engine`** pre-research gives a Modern discount; Modern's design should name its first engine tech so the discount can point at it.
13. **`<renaissance_capstone>`** placeholder: the Renaissance doc's final tech id should replace it.

## 13. Requests to builders (non-canon additions this doc needs)

- **World:** two extra anchors in `smogport`: `heist_bank` (Gentry Heights) and `heist_signal` (Cinderyards). Cover props (`crate`, `coal_cart`, `barrel`, `powder_barrel`, `sandbag`) as `R.props`. Ring track + turntable decals in the boss arena. Chimney-pot props (6). Steam vents, gas lamps, wanted posters as props.
- **Enemies:** support `opts.variant` on `gunslinger` (`bank_guard`, `brass_hat`, `gall_heavy`), `steam_brute` (`hammer_zealot`, `riot_engine`, `pit_bruiser`, `the_smelter`, `mallet`), `urchin_gang` (`wire_touched`), `dragon_whelp` (`smokestack`).
- **Input:** a `throw` action (default G) for dynamite and later grenades. Fallback: dynamite on a quick slot.
- **Combat:** active reload, Focus Shot, fan the hammer, gun parry, point-blank riposte, bullet deflection on perfect parry.
- **Heat system:** variants per tier listed in 6.3; poster props; Clarion option.
- **Audio:** optional extra sfx `train_whistle`, `steam_hiss`, `bell`.

---

## 14. Data tables (JSON-ready)

Numbers are base values. Strings follow the tone guide (≤ 140 chars).

### 14.1 Tech nodes

```json
[
  { "id": "coal_mining", "age": 3, "branch": "industry", "name": "Deep Coal Mining", "cost": { "gold": 400, "iron": 10 }, "years": 3, "req": ["<renaissance_capstone>"], "keystone": false, "effect": { "coalYieldMult": 1.5 }, "desc": "Dig deeper. Find more darkness. Burn it." },
  { "id": "steam_engine", "age": 3, "branch": "industry", "name": "The Steam Engine (Safer Edition)", "cost": { "gold": 900, "coal": 40, "iron": 20 }, "years": 6, "req": ["coal_mining"], "keystone": true, "effect": { "unlockBuilding": "steam_works" }, "desc": "Now with a safety valve. Wattle calls it 'the coward's whistle'." },
  { "id": "factory_system", "age": 3, "branch": "industry", "name": "The Factory System", "cost": { "gold": 1200, "coal": 50, "iron": 30 }, "years": 5, "req": ["steam_engine"], "keystone": false, "effect": { "passiveIncomeMult": 1.25 }, "desc": "Everyone does one thing, forever. Productivity soars. So does sadness." },
  { "id": "cheap_steel", "age": 3, "branch": "industry", "name": "Cheap Steel", "cost": { "gold": 1000, "coal": 40, "iron": 50 }, "years": 4, "req": ["factory_system"], "keystone": false, "effect": { "armor": 2 }, "desc": "Iron, but with ambition." },
  { "id": "railway", "age": 3, "branch": "industry", "name": "The Railway", "cost": { "gold": 1800, "coal": 80, "iron": 60, "timber": 40 }, "years": 7, "req": ["cheap_steel"], "keystone": true, "effect": { "unlockBuilding": "rail_spur", "instantTravel": true }, "desc": "A road that only goes where it's told. Hugh relates." },
  { "id": "telegraph", "age": 3, "branch": "industry", "name": "The Telegraph", "cost": { "gold": 1400, "coal": 20, "iron": 30 }, "years": 4, "req": ["railway"], "keystone": true, "effect": { "unlockBuilding": "telegraph_office", "researchYearsDelta": -1 }, "desc": "Instant messaging, one beep at a time. STOP." },
  { "id": "dynamo", "age": 3, "branch": "industry", "name": "The Dynamo (Experimental)", "cost": { "gold": 2000, "coal": 60, "iron": 40, "saltpeter": 20 }, "years": 6, "req": ["telegraph"], "keystone": true, "effect": { "outletBonus": true }, "desc": "Electricity! Hugh can finally charge without licking a lightning rod." },
  { "id": "combustion_engine", "age": 3, "branch": "industry", "name": "Internal Combustion (Theory)", "cost": { "gold": 1500, "coal": 30, "iron": 30 }, "years": 5, "req": ["dynamo"], "keystone": false, "effect": { "nextAgeDiscount": { "tech": "<modern_first_engine>", "mult": 0.6 } }, "desc": "A steam engine that's angry inside." },
  { "id": "brass_cartridges", "age": 3, "branch": "arms", "name": "Brass Cartridges", "cost": { "gold": 600, "iron": 15 }, "years": 2, "req": ["<renaissance_capstone>"], "keystone": false, "effect": { "reloadMult": 0.8, "reserveBonus": { "revolver": 24 } }, "desc": "Bullet, powder and spark in one tidy package. Like a lunchbox of violence." },
  { "id": "rifled_barrels", "age": 3, "branch": "arms", "name": "Rifled Barrels", "cost": { "gold": 800, "iron": 20 }, "years": 3, "req": ["brass_cartridges"], "keystone": false, "effect": { "gunDmgMult": 1.15, "focusSpeedMult": 1.3, "unlockCraft": "rifle" }, "desc": "Spin the bullet. It goes where you mean. Mostly." },
  { "id": "smokeless_powder", "age": 3, "branch": "arms", "name": "Smokeless Powder", "cost": { "gold": 900, "saltpeter": 25, "coal": 10 }, "years": 3, "req": ["rifled_barrels"], "keystone": false, "effect": { "noMuzzleSmoke": true, "bulletSpeedMult": 1.2 }, "desc": "Finally you can see who you're apologising to." },
  { "id": "blasting_caps", "age": 3, "branch": "arms", "name": "Blasting Caps", "cost": { "gold": 700, "saltpeter": 20, "coal": 10 }, "years": 2, "req": ["brass_cartridges"], "keystone": false, "effect": { "dynamiteCap": 3, "dynamiteCraftMult": 0.5, "cookTimer": true }, "desc": "Explosions on a schedule. Fingers cried a little." },
  { "id": "armored_waistcoat", "age": 3, "branch": "arms", "name": "The Armoured Waistcoat", "cost": { "gold": 750, "iron": 30 }, "years": 2, "req": ["brass_cartridges"], "keystone": false, "effect": { "armor": 3, "bulletTakenMult": 0.9 }, "desc": "Fashionable. Bulletproof-ish. Pick one, the tailor said. Hugh picked both." },
  { "id": "penny_press", "age": 3, "branch": "society", "name": "The Penny Press", "cost": { "gold": 500, "iron": 5 }, "years": 2, "req": ["flag:mission_ind_clarion"], "keystone": false, "effect": { "unlockBuilding": "print_shop", "posterHeat": -6 }, "desc": "News for a penny. Truth sold separately." },
  { "id": "germ_theory", "age": 3, "branch": "society", "name": "Germ Theory", "cost": { "gold": 800, "coal": 10 }, "years": 3, "req": ["<renaissance_capstone>"], "keystone": false, "effect": { "healMult": 1.3, "flaskBonus": 1 }, "desc": "Wash your hands. That's it. That's the whole breakthrough." },
  { "id": "standard_time", "age": 3, "branch": "society", "name": "Standard Time", "cost": { "gold": 600, "iron": 10 }, "years": 2, "req": ["railway"], "keystone": false, "effect": { "crimeTimerMult": 1.15, "researchYearsDelta": -1 }, "desc": "Every clock agrees. Except the one in the square. It never will." },
  { "id": "joint_stock", "age": 3, "branch": "society", "name": "The Joint-Stock Company", "cost": { "gold": 1000 }, "years": 3, "req": ["penny_press"], "keystone": false, "effect": { "passiveIncomeMult": 1.2, "crimeGoldMult": 1.1 }, "desc": "Like a crime, but legal and everyone's in on it." }
]
```

> Note: `req` entries starting with `flag:` mean "this save flag must be set". `<...>` entries are placeholders for ids owned by other age docs. The tree lists 17 entries: `brass_cartridges`, `blasting_caps` etc. The 18th node is the age gate check itself (`industrial_gate`, below), which the tech screen can show as the final "Advance to the Modern Era" card.

```json
{ "id": "industrial_gate", "age": 3, "branch": "gate", "name": "Advance: The Modern Era (Beta)", "cost": { "gold": 1000, "coal": 50 }, "years": 5, "req": ["steam_engine", "railway", "telegraph", "dynamo", "flag:boss_iron_matron", "flag:story_age3_ready"], "capstone": true, "keystone": true, "effect": { "advanceAge": true }, "desc": "Patch notes: cars, radio, and far too many forms." }
```

### 14.2 Enemies

> **Superseded for build numbers:** The enemy table below is the original proposal. The combat spec [`design/combat/04-industrial.md`](../combat/04-industrial.md) is the source of truth here; its section 12 lists every difference from this doc.


```json
[
  { "id": "constable", "age": 3, "guard": true, "name": "Constable", "hp": 90, "poise": 50, "speed": 135, "armor": 1, "resist": {}, "loot": { "gold": [8, 15], "ammo": { "revolver": 6, "chance": 0.2 } },
    "moves": [
      { "id": "truncheon_combo", "kind": "blunt", "dmg": [14, 14], "poise": 20, "tell": 0.45, "telegraphColor": "#ffc53d" },
      { "id": "collar_grab", "kind": "blunt", "dmg": 25, "tell": 0.6, "grab": { "hold": 1.6, "breakWith": "dodge" } },
      { "id": "whistle", "tell": 1.0, "cancelOn": ["stagger", "dmg>=30"], "summon": "constable", "heat": 3, "maxExtra": 4 },
      { "id": "service_revolver", "minHeatTier": 3, "kind": "bullet", "dmg": 18, "tell": 0.8, "projSpeed": 750 }
    ] },
  { "id": "gunslinger", "age": 3, "name": "Gunslinger", "hp": 80, "poise": 35, "speed": 170, "armor": 0, "resist": {}, "loot": { "gold": [15, 30], "ammo": { "revolver": [6, 12] } }, "mag": 6, "reload": 1.8, "usesCover": true,
    "moves": [
      { "id": "steady_shot", "kind": "bullet", "dmg": 24, "tell": 0.6, "projSpeed": 800 },
      { "id": "double_tap", "kind": "bullet", "dmg": [24, 24], "gap": 0.15, "tell": 0.5, "projSpeed": 800 },
      { "id": "strafe", "range": [200, 320], "rollIfAimedAt": 1.0 },
      { "id": "kick", "kind": "blunt", "dmg": 10, "knock": 220, "tell": 0.35 }
    ],
    "variants": {
      "bank_guard": { "name": "Bank Guard", "hp": 90, "weapon": "shotgun", "moves": [ { "id": "buckshot", "kind": "bullet", "pellets": 6, "spread": 30, "dmg": 8, "tell": 0.8 } ] },
      "brass_hat": { "name": "Brass Hat Detective", "hp": 110, "tellMult": 1.33, "dmgMult": 1.25, "minHeatTier": 3 },
      "gall_heavy": { "name": "Gall Heavy", "hp": 140, "armor": 2, "frontResist": { "bullet": 0.5 }, "weapon": "shotgun" }
    } },
  { "id": "steam_brute", "age": 3, "name": "Steam Brute", "hp": 300, "poise": 160, "speed": 95, "armor": 3, "resist": { "bullet": 0.7, "blunt": 1.2, "explosion": 1.5 }, "loot": { "gold": [40, 60], "coal": [3, 6] }, "weakPoint": { "arc": "rear", "dmgMult": 1.5, "poiseMult": 2 }, "alwaysStaggerBy": ["explosion"],
    "moves": [
      { "id": "piston_haymaker", "kind": "blunt", "dmg": 50, "poise": 90, "knock": 320, "tell": 0.8 },
      { "id": "boiler_charge", "kind": "blunt", "dmg": 45, "tell": 1.0, "speed": 420, "range": 600, "wallStun": 1.2 },
      { "id": "vent_slam", "kind": "fire", "dmg": 25, "r": 110, "tell": 0.7 }
    ],
    "variants": {
      "hammer_zealot": { "name": "Hammer Zealot", "hp": 180, "armor": 1, "resist": { "blunt": 0.8 }, "noWeakPoint": true, "extraMoves": [ { "id": "spanner_throw", "kind": "blunt", "dmg": 15, "tell": 0.5, "projSpeed": 450 } ] },
      "riot_engine": { "name": "Riot Engine", "hp": 400, "minHeatTier": 4, "moves": ["boiler_charge"] },
      "pit_bruiser": { "name": "Pit Bruiser", "hp": 220, "loot": {} },
      "the_smelter": { "name": "The Smelter", "hp": 380, "comboHits": 3, "loot": {} },
      "mallet": { "name": "Brother Mallet", "hp": 900, "poise": 220, "miniBoss": true }
    } },
  { "id": "urchin_gang", "age": 3, "name": "Urchin Gang", "group": { "size": [4, 6], "member": { "hp": 25, "speed": 230, "r": 9 }, "leader": { "hp": 50 } }, "nonlethal": true, "loot": { "gold": [10, 25], "from": "leader" },
    "moves": [
      { "id": "pickpocket_dash", "tell": 0.3, "steal": { "pct": [0.02, 0.05], "cap": 60 } },
      { "id": "pebble_volley", "kind": "blunt", "dmg": 4, "tell": 0.4 },
      { "id": "scatter", "trigger": "leaderHp<0.5", "regroup": 6 }
    ],
    "variants": { "wire_touched": { "name": "Wire-Touched Urchins", "noScatter": true, "bleed": "goo", "eyeColor": "#c05aff" } } },
  { "id": "dragon_whelp", "age": 3, "crossAge": true, "variants": { "smokestack": { "name": "The Smokestack Wyrm", "hp": 1600, "optionalBoss": true, "moves": ["soot_breath", "coil_constrict", "coal_cough"] } }, "ageQuirk": { "eatsCoal": { "heal": 30 } } }
]
```

### 14.3 Boss

> **Superseded for build numbers:** The boss table below describes the original roundhouse-only version. The combat spec [`design/combat/04-industrial.md`](../combat/04-industrial.md) is the source of truth here; its section 12 lists every difference from this doc.


```json
{ "id": "iron_matron", "age": 3, "name": "The Iron Matron & Prudence Gall", "hp": 3600, "phases": [1.0, 0.65, 0.30], "camZoom": 0.8,
  "arena": { "shape": "circle", "diameterTiles": 18, "ringTrackRadiusTiles": 7.5, "turntableDiameterTiles": 5, "cover": 4 },
  "parts": {
    "engine": { "r": 46, "resist": { "bullet": 0.15, "slash": 0.2 }, "weakPoints": { "valves": { "count": 2, "hp": 120, "onBreak": { "stagger": 3 } }, "firebox": { "arc": "rear", "dmgMult": 2 } } },
    "train": { "segments": ["tender", "gun_car"], "uncouple": { "requires": "engineStaggered", "or": "explosion" } },
    "prudence": { "phase3Hp": 1080 }
  },
  "moves": [
    { "phase": 1, "id": "express_crossing", "tell": 1.2, "dmg": 60, "speed": 520, "laneTiles": 3 },
    { "phase": 1, "id": "coal_barrage", "tell": 0.9, "count": [4, 6], "kind": "explosion", "r": 40, "dmg": 25, "firePatch": 2 },
    { "phase": 1, "id": "crank_gun", "tell": 0.8, "bullets": 12, "over": 1.2, "dmg": 8, "requires": "gun_car" },
    { "phase": 1, "id": "elephant_gun", "tell": 0.7, "dmg": 45, "poise": 80, "deflectable": true, "onDeflect": { "crewStun": 2 } },
    { "phase": 2, "id": "derail_slam", "transition": true, "r": 200, "dmg": 30 },
    { "phase": 2, "id": "full_steam", "tell": 1.0, "dmg": 70, "wallStun": 1.5 },
    { "phase": 2, "id": "brake_squeal", "tell": 0.8, "kind": "fire", "r": 140, "dmg": 30 },
    { "phase": 2, "id": "smokestack_mortar", "tell": 1.1, "count": 3, "kind": "explosion", "r": 55, "dmg": 40, "leavesCover": 6 },
    { "phase": 2, "id": "whistle_scream", "tell": 1.0, "cone": 70, "range": 300, "dmg": 20, "unblockable": true, "stagger": true },
    { "phase": 2, "id": "prudence_reload", "window": 1.2, "onDynamiteInCab": { "dmg": 200, "stun": 2 } },
    { "phase": 3, "id": "runaway_hazard", "every": 7, "tell": 1.5, "dmg": 60, "hitsPrudence": 150 },
    { "phase": 3, "id": "parasol_lunge", "tell": 0.5, "hits": 3, "dmg": 18, "parryOn": 3 },
    { "phase": 3, "id": "steam_dodge", "trigger": "aimedAtFor>1.2" },
    { "phase": 3, "id": "quarterly_fan", "tell": 0.7, "bullets": 5, "dmg": 20 },
    { "phase": 3, "id": "hostile_takeover", "tell": 1.0, "summon": { "id": "gunslinger", "variant": "gall_heavy", "count": 2 }, "atHp": [0.25, 0.12] },
    { "phase": 3, "id": "final_audit", "atHp": 0.10, "tell": 1.5, "speed": 700, "dmg": 80 }
  ],
  "loot": { "gold": 3000, "coal": 80, "iron": 30, "item": "matrons_whistle" },
  "onDefeat": { "mission": "ind_epilogue" } }
```

### 14.4 Crimes

```json
[
  { "id": "coal_barge", "age": 3, "region": "smogport", "anchor": "crime_1", "name": "Coal Lifting", "unlock": "mission:ind_arrival", "durationS": 120, "reward": { "gold": 120, "coal": 12, "perExtraSack": { "coal": 2 }, "maxSacks": 10 }, "heat": 8, "cooldownS": 240, "desc": "The barges are full of coal. Hugh is full of good intentions. Only one of those is heavy." },
  { "id": "payroll_wagon", "age": 3, "region": "smogport", "anchor": "crime_2", "name": "Payroll Ambush", "unlock": "mission:ind_fingers", "durationS": 150, "reward": { "gold": 350 }, "heat": 18, "cooldownS": 360, "desc": "Gall's wages, rolling past in an armoured wagon. Redistribute them. Loudly." },
  { "id": "tonic_hustle", "age": 3, "region": "smogport", "anchor": "crime_3", "name": "Dr. Hugh's Electric Tonic", "unlock": "mission:ind_wattle", "durationS": 90, "reward": { "gold": [80, 260] }, "heat": 5, "heatIfExposed": 15, "cooldownS": 180, "desc": "It's a battery in a bottle. It cures nothing. It does tingle." },
  { "id": "picket_line", "age": 3, "region": "smogport", "anchor": "crime_4", "name": "Unauthorised Picket", "unlock": "mission:ind_union", "durationS": 75, "reward": { "gold": 300, "rep": { "union": 1 } }, "heat": 14, "cooldownS": 420, "desc": "Stand on a box. Say the word 'windows'. Hold the line." },
  { "id": "patent_raid", "age": 3, "region": "smogport", "anchor": "crime_5", "name": "Patent Theft", "unlock": "mission:ind_clarion", "durationS": 120, "reward": { "gold": 200, "blueprintIfUnseen": 1 }, "heat": 10, "heatIfSeen": 20, "cooldownS": 480, "desc": "Somebody invented something. Hugh would like to borrow it forever." },
  { "id": "rookery_ring", "age": 3, "region": "smogport", "anchor": "crime_6", "name": "The Rookery Ring", "unlock": "mission:ind_fingers", "durationS": 60, "wager": [50, 500], "reward": { "wagerMult": 2, "noDamageMult": 3 }, "heat": 4, "cooldownS": 120, "fistsOnly": true, "desc": "Fists only. Hugh's fists are mostly titanium, but nobody asked." },
  { "id": "bank_job", "age": 3, "region": "smogport", "anchor": "heist_bank", "name": "Liquidity Event", "bigJob": true, "mission": "ind_bank", "once": true, "reward": { "gold": 1800 }, "heatToTier": 4, "desc": "Open an account. Close the bank." },
  { "id": "signal_stop", "age": 3, "region": "smogport", "anchor": "heist_signal", "name": "Signal Failure", "bigJob": true, "mission": "ind_signal", "reward": { "gold": 900 }, "heat": 25,
    "repeatable": { "name": "Freight Stop", "durationS": 180, "reward": { "gold": 400, "coal": 20, "iron": 10 }, "heat": 20, "cooldownS": 600 }, "desc": "Send a fake telegram. Stop a train. Apologise to the train." }
]
```

### 14.5 Missions

```json
[
  { "id": "ind_arrival", "age": 3, "type": "main", "name": "Please Mind the Smog", "req": [], "anchor": "default", "steps": ["escape_constables", "take_revolver", "gun_tutorial_fight", "reach_pub"], "reward": { "gold": 150, "weapon": "revolver", "ammo": { "revolver": 36 } }, "unlocks": ["crime:coal_barge"] },
  { "id": "ind_wattle", "age": 3, "type": "main", "name": "Minimum Viable Boiler", "req": ["ind_arrival"], "anchor": "npc_1", "steps": ["meet_wattle", "deliver:coal:20,iron:10", "defend_workshop:3waves:90s"], "reward": { "techDiscount": { "steam_engine": 0.5 } }, "unlocks": ["crime:tonic_hustle", "lairNpc:wattle"] },
  { "id": "ind_fingers", "age": 3, "type": "main", "name": "A Sweep of Opportunity", "req": ["ind_wattle"], "anchor": "npc_2", "steps": ["chase_urchins", "meet_fingers", "chimney_safe_job:45s"], "reward": { "crew": "dot", "weapon": "dynamite", "items": { "dynamite": 3 }, "upgrades": { "critBonus": 0.05 } }, "unlocks": ["crime:payroll_wagon", "crime:rookery_ring", "chimneys"] },
  { "id": "ind_union", "age": 3, "type": "main", "name": "Collective Bargaining (Felony)", "req": ["ind_fingers"], "anchor": "crime_4", "steps": ["meet_brack", "soapbox_speech:90s", "prudence_tube"], "reward": { "gold": 400, "techDiscount": { "factory_system": 0.25 }, "faction": "union" }, "unlocks": ["crime:picket_line"] },
  { "id": "ind_clarion", "age": 3, "type": "main", "name": "Stop the Presses", "req": ["ind_union|heatTier>=2"], "anchor": "npc_3", "steps": ["tear_posters:3", "meet_quill", "choose:bribe|steal_plates|talk", "pick_headline"], "reward": { "heatTierDelta": -1 }, "unlocks": ["crime:patent_raid", "tech:penny_press", "clarion_service"] },
  { "id": "ind_bank", "age": 3, "type": "main", "name": "Liquidity Event", "req": ["ind_clarion", "crew:fingers"], "anchor": "heist_bank", "steps": ["casing_optional:3", "lobby_fight:2waves", "vault_tumbler", "escape_to_sewer"], "reward": { "gold": 1800, "item": "gold_ledger" } },
  { "id": "ind_hammer", "age": 3, "type": "main", "name": "Smash Hit", "req": ["ind_bank"], "anchor": "camp_3", "steps": ["enter_mine_dark", "find_shotgun", "miniboss:mallet", "free_wattle"], "reward": { "gold": 500, "coal": 30, "weapon": "shotgun" }, "unlocks": ["faction:hammer_neutral"] },
  { "id": "ind_signal", "age": 3, "type": "main", "name": "Signal Failure", "req": ["ind_hammer", "tech:railway", "tech:telegraph"], "anchor": "heist_signal", "steps": ["fake_telegram", "rob_cars:5:240s", "decoy_reveal", "handcar_escape"], "reward": { "gold": 900, "blueprint": "rifle" }, "unlocks": ["boss_gate:iron_matron", "crime:freight_stop"] },
  { "id": "ind_matron", "age": 3, "type": "main", "name": "The Last Train to Modernity", "req": ["ind_signal", "tech:steam_engine", "tech:railway", "tech:telegraph", "tech:dynamo"], "anchor": "boss_gate", "steps": ["enter_roundhouse", "boss:iron_matron"], "reward": {} },
  { "id": "ind_epilogue", "age": 3, "type": "main", "name": "Black Gold, Bad Idea", "req": ["flag:boss_iron_matron"], "anchor": "boss_arena", "steps": ["cutscene:oil_gusher", "swarm_telegram"], "reward": { "oil": 10 }, "setsFlags": ["industrial_done", "story_age3_ready"] },

  { "id": "ind_side_portrait", "age": 3, "type": "side", "name": "Hold Very Still", "req": ["ind_wattle"], "anchor": "town", "reward": { "gold": 300, "cosmetic": "daguerreotype_frame" } },
  { "id": "ind_side_wyrm", "age": 3, "type": "side", "name": "Dragon in the Chimney", "req": ["ind_union"], "anchor": "camp_2", "reward": { "gold": 700, "coal": 40, "item": "wyrm_scale_waistcoat" } },
  { "id": "ind_side_thimble", "age": 3, "type": "side", "name": "A Favour for Mother", "req": ["ind_fingers"], "anchor": "shop", "reward": { "heatGainMult": 0.9, "pickpocketImmune": true } },
  { "id": "ind_side_hattipper", "age": 3, "type": "side", "name": "The Inventor of the Unnecessary", "req": ["ind_clarion"], "anchor": "npc_4", "cost": { "gold": 200 }, "reward": { "emote": "hat_tip" } },
  { "id": "ind_side_kids", "age": 3, "type": "side", "name": "Hugh Writes a Policy", "req": ["ind_union"], "anchor": "crime_4", "reward": { "unionIncomeMult": 1.25 } },
  { "id": "ind_side_wire", "age": 3, "type": "side", "name": "Noise on the Line", "req": ["tech:telegraph"], "anchor": "exit", "reward": { "gold": 400, "item": "swarm_telegram" } },
  { "id": "ind_side_ring", "age": 3, "type": "side", "name": "The Rookery Ring", "req": ["ind_fingers"], "anchor": "crime_6", "reward": { "goldMax": 1200, "title": "Champion of the Rookery" } },
  { "id": "ind_side_tea", "age": 3, "type": "side", "name": "A Proper Cup", "req": ["ind_arrival"], "anchor": "crime_1", "reward": { "upgrades": { "flaskBonus": 1 } } }
]
```

### 14.6 Buildings, crew, NPCs, items

```json
{
  "buildings": [
    { "id": "coal_bunker", "age": 3, "name": "Coal Bunker", "cost": { "gold": 300, "timber": 20 }, "effect": { "passive": { "coal": 1, "everyS": 30 }, "coalCap": 200 } },
    { "id": "steam_works", "age": 3, "name": "Steam Works", "cost": { "gold": 900, "coal": 40, "iron": 20 }, "req": ["tech:steam_engine"], "effect": { "passive": { "gold": 10, "everyS": 60 }, "upkeep": { "coal": 1, "everyS": 60 } } },
    { "id": "gunsmith", "age": 3, "name": "Gunsmith's Bench", "cost": { "gold": 600, "iron": 25 }, "effect": { "ammoPriceMult": 0.75, "weaponUpgrades": true } },
    { "id": "print_shop", "age": 3, "name": "Printing Press", "cost": { "gold": 700, "iron": 10 }, "req": ["tech:penny_press"], "effect": { "heatDecayMult": 1.25 } },
    { "id": "telegraph_office", "age": 3, "name": "Telegraph Office", "cost": { "gold": 800, "iron": 15, "coal": 10 }, "req": ["tech:telegraph"], "effect": { "crimeIntel": true, "fastTravel": "telegraph_poles" } },
    { "id": "rail_spur", "age": 3, "name": "Rail Spur", "cost": { "gold": 1200, "iron": 40, "coal": 30 }, "req": ["tech:railway"], "effect": { "instantTravel": true } }
  ],
  "crew": [
    { "id": "fingers", "age": 3, "name": "Winifred 'Fingers' Kettlewhistle", "sprite": "crew_fingers", "slot": "crew_4", "perks": [ { "id": "chimney_routes" }, { "id": "demolitions", "explosionRadiusMult": 1.2, "craft": "dynamite" }, { "id": "safecracker", "channelMult": 0.6 } ], "assist": { "oncePer": "crime", "actions": ["blast_door", "throw_dynamite_at_lock"] } }
  ],
  "npcs": [
    { "id": "wattle", "name": "Professor Ignatius Wattle", "region": "smogport", "anchor": "npc_1", "lairAnchorAfter": "npc_1" },
    { "id": "fingers", "name": "Fingers Kettlewhistle", "region": "smogport", "anchor": "npc_2" },
    { "id": "editor_quill", "name": "Editor Cornelius Quill", "region": "smogport", "anchor": "npc_3" },
    { "id": "twill", "name": "Sir Algernon Twill", "region": "smogport", "anchor": "npc_4" },
    { "id": "brother_mallet", "name": "Brother Mallet", "region": "smogport", "anchor": "npc_5", "after": "ind_hammer" },
    { "id": "foreman_brack", "name": "Foreman Agnes Brack", "region": "smogport", "anchor": "npc_6" },
    { "id": "mother_thimble", "name": "Mother Thimble", "region": "smogport", "anchor": "shop" },
    { "id": "plinth", "name": "Chief Inspector Harrow Plinth", "region": "smogport", "anchor": "town", "spawn": "missions_and_heat4" },
    { "id": "paper_kid", "name": "Newsie Pip", "region": "smogport", "anchor": "town", "barksFrom": "heat_headlines" }
  ],
  "items": [
    { "id": "gold_ledger", "type": "key", "name": "Gall's Ledger", "desc": "Every page says 'MINE'. Some pages say it twice." },
    { "id": "swarm_telegram", "type": "lore", "name": "A Telegram From Nobody", "desc": "WE ARE COMING STOP PLEASE HOLD STOP YOUR CALL IS IMPORTANT TO US STOP" },
    { "id": "matrons_whistle", "type": "trinket", "name": "The Matron's Whistle", "desc": "Once per fight: a shriek that staggers everything nearby. Including your ears.", "effect": { "sonicStagger": { "r": 120, "oncePerFight": true } } },
    { "id": "wyrm_scale_waistcoat", "type": "trinket", "name": "Wyrm Scale Waistcoat", "desc": "Smells of chimney. Fireproof. Very fashionable among dragons.", "effect": { "armor": 2, "resist": { "fire": 0.7 } } },
    { "id": "daguerreotype_frame", "type": "cosmetic", "name": "Daguerreotype Frame", "desc": "Hugh, standing very still, looking very proud." }
  ]
}
```

### 14.7 Heat tiers

```json
[
  { "tier": 0, "min": 0,  "decayPerS": 0.167, "spawns": [], "headlines": ["WEATHER: SMOG", "PIGEON ELECTED ALDERMAN, CITY SHRUGS"] },
  { "tier": 1, "min": 15, "decayPerS": 0.125, "spawns": [{ "id": "constable", "count": 2, "everyS": 60 }], "headlines": ["KETTLE SEEN NEAR DOCKS. KETTLE DENIES IT.", "MYSTERY TINKER SELLS 'ELECTRIC TONIC'; TOWN TINGLES"] },
  { "tier": 2, "min": 35, "decayPerS": 0.1, "spawns": [{ "id": "constable", "count": 3, "pursue": true }], "headlines": ["THE KETTLE GANG STRIKES AGAIN", "WHO IS THE POLITE BANDIT?"] },
  { "tier": 3, "min": 55, "decayPerS": 0.071, "spawns": [{ "id": "constable", "count": 3 }, { "id": "gunslinger", "variant": "brass_hat", "count": 2 }], "headlines": ["40 BELGIANS IN A TEAKETTLE: POLICE BAFFLED", "BANDIT APOLOGISES TO VICTIMS, VICTIMS CONFUSED"] },
  { "tier": 4, "min": 75, "decayPerS": 0.05, "spawns": [{ "id": "constable", "count": 4 }, { "id": "steam_brute", "variant": "riot_engine", "count": 1 }, { "npc": "plinth" }], "headlines": ["PLINTH VOWS TO CATCH 'METAL MENACE'", "RAILWAY BARONESS OFFERS REWARD, ALSO SHARES"] },
  { "tier": 5, "min": 90, "decayPerS": 0, "decayWhenHidden": 0.05, "spawns": [{ "wave": true, "everyS": 20 }], "shopsClose": true, "headlines": ["CITY IN CHAOS. ALSO, WEATHER: SMOG", "SOUVENIR ISSUE: THE KETTLE THAT ATE SMOGPORT"] }
]
```

---

## 15. Build checklist (for the main build thread)

1. Region `smogport` with districts, anchors (+ `heist_bank`, `heist_signal`), cover props, chimneys, trains, steam vents, smog layer.
2. Enemies `constable`, `gunslinger`, `steam_brute`, `urchin_gang` with variants.
3. Combat additions: aim stance, Focus Shot, fan the hammer, Polite Reload, gun parry, Executive Summary, Punctuation, dynamite with cook and shoot-to-detonate.
4. Heat headline display, posters, whistle cancel, Clarion service.
5. Crimes (8), tech (17 + gate), buildings (6), crew `fingers`.
6. Missions M1–M9 + epilogue; side missions as time allows (priority: `ind_side_wyrm`, `ind_side_ring`, `ind_side_wire`).
7. Boss `iron_matron` (three phases) and mini-boss Mallet.
8. Art: Smogport tiles, the Matron, Prudence, Hugh outfit tier 3. Audio: `smogport` track.
