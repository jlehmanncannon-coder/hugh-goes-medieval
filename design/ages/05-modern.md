# Age 5 — The Modern Era (Beta)

> Age index `4` · id `modern` · years **1900 → 1990** · region `metroburg` · boss `general_tantrum` · new resource `oil` · weapon tier `rifle` · guard `cop`
>
> Canon ids above come from `CONTRACTS.md` / `js/core/canon.js` and are used exactly. Anything this doc invents that is not in the contracts is marked **(new id)** and collected in [§16 Requests to the build](#16-requests-to-the-build-new-ids-and-core-asks).

---

## 0. The age in one breath

Hugh climbs out of the Smoggening with a coal empire, a top hat and an apology for most of it. The Modern Era is where he stops being a warlord in the woods and becomes a **warlord in a suit**: a corporate superpower called **Helpful Industries, Inc.** ("We apologize for the inconvenience of progress."). Combat goes **full gunfight**: rifles, SMGs, grenades, cover, reloads, cars. Money comes from bank jobs, bootlegging, pirate broadcasts and siphoning oil from a general who really, really wants a war.

The age's story beat: **the Swarm goes public.** Its sinister transmissions start bleeding into every television in Metroburg. Hugh tries to warn everyone. Everyone thinks it is the best science-fiction drama ever aired. It wins awards. Hugh must turn a ratings phenomenon into a planetary space program before **General Tantrum** turns the city into a parade ground and starts the wrong war against the wrong enemy.

The age ends when Hugh beats General Tantrum (in his tank, during his tantrum), hires him as Head of Planetary Defense, and buys the launch permits that open **The Space Race**.

**Design pillars for this age**

1. **Guns change the dance, not the rules.** Stamina, dodge i-frames, poise and readable tells all carry over from melee. Shooting is a new verb, not a new game.
2. **The city is a crime buffet.** Metroburg is the densest region so far: six crime sites, four camps, traffic, newsstands, cops that react. Something to rob every 90 seconds of walking.
3. **Media is a weapon.** The new economy lever is Hugh's broadcast network: it lowers Heat, raises income and, in the story, is how humanity finally believes in the Swarm.
4. **Escalation you can feel.** Act 1 is jazz-age gangsters, Act 2 is mid-century suburbs and TV, Act 3 is a city under martial law with tanks in the street. Same map, three moods.

---

## 1. Pacing targets

| Measure | Target | Notes |
|---|---|---|
| First playthrough, this age | **3.5 – 5 h** | Longest of the ground ages; it is the "everything" age before space. |
| Main story only | 2 – 2.5 h | 12 story missions, ~10 min each, plus crimes for funding. 6 of them are the critical path (§2.4). |
| Speedrun (any%, good player) | **30 – 40 min** | Required: 6 critical-path missions, ~4 crimes, the 4-node rocketry chain, 2 buildings, boss. |
| In-world years | 1900 → 1990 (90 years) | See §11 for how years tick. A tight run exits around 1965–1970. |
| Boss attempts (median player) | 3 – 5 | Tantrum should be the second-hardest boss before the Overmind. |
| New verbs introduced | 4 | Aim-down-sights, active reload, cover, driving. One per ~40 min. |
| Crimes before boss | ~4 (speedrun) to ~15 (first play) | 4 is just enough to fund the required chain; boss gold then pays for the last node. |

**Minute-by-minute shape of a first playthrough**

| Time | What happens | New thing |
|---|---|---|
| 0:00 | Age intro cutscene, Helpful Tower lobby (Lair) | Lair's modern look |
| 0:05 | M1 *Incorporation Day*: tutorial gunfight in the lobby | Rifle, ADS, reload |
| 0:20 | M2 *Fizz Runners*: first bootleg run | Cars (passenger), bootleg crime |
| 0:40 | Free roam; first bank job | Cover, cop Heat tiers |
| 1:00 | M3 *Nana Needs a Ride*: meet Nana Throttle | Driving (player), Getaway service |
| 1:20 | M4 *The Velvet Ultimatum*: Syndicate showdown | Mini-boss: Duchess Knuckles' bodyguard |
| 1:40 | Act 2 opens: TV arrives, Swarm broadcasts | Broadcast Studio building, Media Spin |
| 2:00–3:00 | M5–M8 (Dot joins in M6), crimes, oil | Oil resource, refinery, drones |
| 3:00 | Act 3: martial law | Heat tier 5 becomes the army |
| 3:30–4:30 | M9–M11, then M12 boss | Tank boss |
| 4:30 | Hand-off cutscene to Space Race | |

---

## 2. Story

### 2.1 Premise for this age

By 1900 Hugh has a coal empire and a legal problem: the Smoggening's crimes have caught up with him. The city of **Metroburg** (a booming skyline built on the old Smogport docks) has newspapers, police with radios, a stock exchange and a general with a very large tank. To build rockets, Hugh needs three things this age:

- **Oil** (fuel, plastics, and the general owns all of it),
- **Mass belief** (nobody funds a space program to fight aliens they think are fictional),
- **Launch permits** (General Tantrum signs those, and he will not).

So Hugh incorporates. Helpful Industries is legally a "logistics and wellness company". Practically, it is a crime syndicate with a very good HR department.

### 2.2 Cast

| Character | Role | Voice / gag |
|---|---|---|
| **HU-9 "Hugh"** | Player | Now in a pinstripe suit over the chassis (outfit tier 4). Calls bank robberies "unscheduled withdrawals". Signs every ransom note "Warm regards". |
| **General Augustus Tantrum** | Age boss (`general_tantrum`) | Five-star general, three-star temperament. Runs the oil fields and Fort Grumble. Believes the Swarm broadcasts are enemy propaganda from **the Republic of Elsewhere** across the bay. Throws his hat when angry; has a staff officer whose only job is picking it up. |
| **Duchess Velma Knuckles** | Act 1 antagonist, later ally | Head of the **Pinstripe Syndicate**, the city's old-money mob. Runs the soda speakeasies during Soda Prohibition. Polite in a way that frightens even Hugh. "Manners cost nothing, dear. Everything else costs twenty percent." |
| **Dot** | **Crew recruit** (canon `dot`) | Switchboard operator at MBC, secretly the best hacker in a city that has barely invented computers. Connects calls nobody asked for. "Hold, please. Forever." Recruited in M6. |
| **Nana Throttle** | NPC, Getaway driver (optional `nana_throttle` service, not crew) | 81 years old. Ex-rally champion, current hearse driver, future legend. Learned to drive on a runaway tractor in 1840 (descendant hook, §15). Never uses brakes, "they make the car sad". |
| **Chet Brightly** | NPC, news anchor | The most trusted face in Metroburg. Reads every Swarm broadcast aloud as if it were a weather report. Later Hugh's lead anchor. |
| **Dr. Imogen Wrench** | NPC, the age's "inventor of the thing Hugh needs, badly" | Brilliant rocket scientist whose rockets go sideways. Literally: she keeps building them horizontally because "the ceiling in my lab is low". Key to the hand-off. |
| **Commissioner Doyle Paperwork** | NPC, police chief | Doesn't care who commits crimes as long as the forms are filed in triplicate. Hugh is his favorite criminal: his forms are immaculate. |
| **Brother Static** | Leader of **The Welcome Committee** | A Swarm cult. Wears a colander. Thinks the Swarm is coming to deliver everyone a lovely gift basket. Technically correct about the basket. |
| **Staff Sergeant Hatpicker** | Tantrum's aide | Picks up the general's hat. Has picked it up 41,000 times. Quietly on Hugh's side by Act 3. |
| **The Rival** | Cameo, set-up for Space Race | A young tycoon who keeps buying Hugh's discarded patents at auction. Seen only from behind, in silhouette, at a podium. Name and design owned by the Space Race doc. |
| **The Overmind (broadcast)** | Recurring villain voice | Its transmissions now hijack TV. They are genuinely menacing. They are also rated "Must-See". |

### 2.3 Factions

| Faction | Where | Enemies they field | Attitude to Hugh |
|---|---|---|---|
| **Metroburg Police Department (MPD)** "To Protect and Paperwork" | Everywhere; heat responders | `cop`, `riot_shield`, later `drone` | Hostile only when Heat > 0. Can be bribed at payphones. |
| **The Pinstripe Syndicate** | Old Town speakeasies, docks | `mobster`, `getaway_car` (new id) | Hostile in Act 1 until M4; after M4 a business partner (rackets pay more, mobsters stop spawning in Old Town). |
| **Tantrum's Grand Army** | Oil fields, Fort Grumble; whole city in Act 3 | `rifleman` (new id), `sniper` (new id), `riot_shield`, `drone` | Hostile in their zones; Act 3 they replace Heat tier 5 citywide. |
| **The Welcome Committee** (Swarm cult) | Sewers, the Antenna Farm, rooftops | `cultist` (new id), `dragon_whelp` (they keep them as "Swarm angels") | Always hostile. Comic, but their numbers grow each act: a creeping threat. |
| **Metroburg Broadcasting Corporation (MBC)** | Downtown, the Broadcast Tower | none (civilian) | Starts as a rival network; Hugh buys it in M6. |
| **Civilians** | Everywhere | `paparazzi` (new id, non-hostile hazard) | Run, scream, and in Act 2 ask Hugh for autographs. |

### 2.4 Story missions

Mission ids use the `mod_` prefix. Each mission lists a goal, the beats, the fight, and a few lines. Dialogue lines are kept under 140 characters.

**Critical path vs. main story.** First-time players get all 12 missions in order through the journal. Speedrunners only *need* the six marked ★: **M1, M4, M8, M9, M11, M12**. The other six (M2, M3, M5, M6, M7, M10) are main-story missions with big rewards (Nana, Media Spin, the Swarm going public) that a fast run may skip. Act flags are set by ★ missions only: `mod_act2` at the end of M4, `mod_act3` at the end of M9. Mission unlocks: M1 → M2, M3, M4 · M4 → M5, M6, M8 · M5 → M7 · M8 → M9 · M9 → M10, M11 · M11 → M12.

#### Act 1: "Paper Trail" (1900 – 1930)

★ **M1 `mod_incorporation` — Incorporation Day** (tutorial, ~12 min)
- *Setup:* The Lair is now the basement of **Helpful Tower**, a half-built skyscraper. Hugh holds a ribbon-cutting. The MPD arrives to arrest him for 800 years of back taxes.
- *Beats:* Ribbon-cutting → cops storm the lobby → Hugh's first **rifle** (found in a display case labeled "Employee of the Month") → gunfight tutorial: aim (RMB), shoot (LMB), reload (R), cover (move into a desk) → Commissioner Paperwork arrives, sees Hugh's tax filings are flawless, calls off the raid. Hugh is now a "registered business".
- *Fight:* 3 waves of `cop` in the lobby, 1 `riot_shield` at the end (teaches flanking).
- *Teaches:* ADS, active reload, cover, throwing a `grenade`.
- *Reward:* `rifle`, 300 gold, unlocks Lair buildings for this age.

> **Cop:** Freeze! You're under arrest for 800 years of unpaid taxes!
> **Hugh:** Great news, officer! I've prepared the paperwork. All of it. It's in the van. The van is the paperwork.
> **Commissioner Paperwork:** Triplicate. Notarized. Color-coded. ...Boys, stand down. This is the cleanest criminal I've ever met.

**M2 `mod_fizz_runners` — Fizz Runners** (~10 min)
- *Setup:* Metroburg's council has banned carbonated beverages ("bubbles lead to burping, burping leads to dancing"). Soda Prohibition. The Pinstripe Syndicate controls the black market. Hugh needs startup capital, so he undercuts them.
- *Beats:* Steal a crate truck of contraband ginger fizz at the docks → ride shotgun (passenger turret sequence: Hugh shoots from the window while an auto-driver steers) → deliver to three speakeasies → the Syndicate notices.
- *Fight:* Car chase, `mobster` cars (`getaway_car`) pull alongside; shoot the drivers or their tires.
- *Teaches:* Vehicle shooting, the Bootleg Run crime.
- *Reward:* 600 gold, unlocks crime `mod_bootleg_run`.

> **Speakeasy doorman:** Password?
> **Hugh:** I'm afraid I don't know it, but I'd be happy to reset it for you. Is it "password"?
> **Doorman:** ...Get in.

**M3 `mod_nana` — Nana Needs a Ride** (~15 min, getaway driver)
- *Setup:* Every getaway driver in town works for the Syndicate. Commissioner Paperwork mentions, off the record, a retired rally driver "who frightens my entire traffic division".
- *Beats:* Visit the **Restful Pines Retirement Home** → Nana Throttle is at a bingo game being held hostage by `mobster`s (they owe her money) → clear the bingo hall → Nana insists on a test drive: Hugh drives Nana's hearse through a timed course across the city while she criticizes → Nana joins.
- *Fight:* Bingo hall gunfight (lots of cover: tables), then a driving time trial.
- *Teaches:* Player driving.
- *Reward:* Nana's **Getaway** service (§4.2), the hearse as a summonable car.

> **Nana Throttle:** You drive like a hymn, sugar. Slow and full of regret.
> **Hugh:** I'm observing the posted speed limit for everyone's safety!
> **Nana Throttle:** Speed limits are for people who plan to die of something else.

★ **M4 `mod_velvet_ultimatum` — The Velvet Ultimatum** (~15 min, act finale)
- *Setup:* Duchess Velma Knuckles invites Hugh to tea. It's an ambush. It's also very good tea.
- *Beats:* Tea at the Duchess's penthouse speakeasy → Syndicate turns on Hugh → fight up through the **Velvet Club** (three floors) → mini-boss **Mr. Ledger**, the Duchess's accountant-bodyguard (§8.6) → Hugh offers the Duchess a merger instead of a hostile takeover → she accepts on condition Hugh "never, ever" hum in her presence again.
- *Reward:* 1,200 gold, the `smg` (Ledger's), Syndicate becomes friendly: rackets in Old Town pay +30%, the Duchess becomes the age's `shop` fence.

> **Duchess Knuckles:** You've cost me three speakeasies, Mr. Hugh.
> **Hugh:** And I'm so sorry about that! Would you consider a merger? I bring the oil, you bring the intimidation.
> **Duchess Knuckles:** ...Twenty percent. And you stop humming. It's unbearable.

#### Act 2: "Prime Time" (1930 – 1960)

Act 2 opens with a montage: the skyline grows, cars get fins, radios become televisions. Then, during the season finale of the city's favorite quiz show, every screen goes purple.

**M5 `mod_signal_interference` — Signal Interference** (~12 min)
- *Setup:* The first public Swarm broadcast. "PRIMITIVES. YOUR WORLD WILL BE CONSUMED." The city panics for eleven minutes, then decides it is a radio play.
- *Beats:* Hugh races to the **Broadcast Tower** to trace the signal → The Welcome Committee has climbed the tower to "turn up the volume" → defend the transmitter while Hugh's engineers record the transmission → Hugh's evidence tape is seized by MBC executives as "great content".
- *Fight:* Tower defense: hold the transmitter room for 3 minutes against `cultist` waves and two `dragon_whelp`s that the cult released "as a welcome gift".
- *Reward:* 800 gold, collectible Swarm Tape #1, unlocks Lair building **Broadcast Studio**.

> **Overmind (broadcast):** PRIMITIVES. WE ARE THE END OF YOUR LINE. WE ARE COMING.
> **Chet Brightly:** ...And that's the news. Tomorrow: sunny, with a chance of being consumed.
> **Hugh:** Marked as spam. Unfortunately, so did nobody else.

**M6 `mod_ratings_week` — Ratings Week** (~15 min, heist)
- *Setup:* MBC airs the Swarm tape as a drama, "THE CONSUMING", and it becomes the #1 show. Hugh can't warn anyone while MBC owns the footage. So he steals the network.
- *Beats:* Plan the heist in the Lair (choose an approach, §5.2 heist planner) → infiltrate the **MBC Tower** during the live finale → steal the master reels from the vault → stay on air: Hugh must physically keep his face in front of a live camera at three points while fighting, or ratings drop (comedy objective) → he buys the network with the ad revenue from his own heist.
- *Fight:* Studio-floor gunfight among sets (a fake moon, a western saloon, a cooking show kitchen). Enemies: `cop`, security `riot_shield`.
- *Crew:* During the heist, MBC's switchboard operator **Dot** reroutes every police call to a pizza parlor so Hugh can finish. Afterward she quits on air and joins the crew (`R.crewApi.recruit('dot')`).
- *Reward:* Hugh owns MBC: unlocks **Media Spin** (§10), crew `dot`, Chet Brightly joins as anchor (NPC in Lair), 2,000 gold.

> **Dot:** Metroburg Police, how may I misdirect your call?
> **Hugh:** Dot, you're a marvel. Would you like a job?
> **Dot:** I already put myself on your payroll. Last Tuesday. Hold, please.

> **Chet Brightly:** We interrupt this robbery to bring you... the robbery. Live.
> **Hugh (to camera):** Hello, Metroburg! Please don't be alarmed. Except about the aliens. Be extremely alarmed about those.

**M7 `mod_welcome_committee` — The Welcome Committee** (~12 min)
- *Setup:* The cult is growing. They've been broadcasting the Overmind's coordinates *back* to space: a welcome mat.
- *Beats:* Descend into the sewers → cult services (comic: hymns to "the Big Purple") → Brother Static has built a giant antenna from stolen car aerials → destroy three amplifier nodes → Brother Static escapes in a "rapture balloon".
- *Fight:* Sewer gunfight (tight corridors, flooded sections that slow movement), `cultist` swarms, a `dragon_whelp` nest.
- *Reward:* 900 gold, Swarm Tape #4, crime `mod_pirate_broadcast` unlocked (Hugh reuses the cult's antenna).

> **Brother Static:** The Swarm loves us! It has told me so, in a voice like a thousand screaming bees!
> **Hugh:** I'd gently note that's also how it sounds when it doesn't love you.

★ **M8 `mod_oil_change` — Oil Change** (~15 min)
- *Setup:* Rockets need fuel, and Tantrum's oil fields are the only supply. Introduces `oil` as a resource.
- *Beats:* Meet Staff Sergeant Hatpicker in a diner (he leaks the field's patrol schedule because "he threw the hat at me, Mr. Hugh. *At* me.") → night raid on **Gusher Flats** → open three valves while `rifleman` patrols search with spotlights (light stealth: spotlight cones raise an alarm meter) → Tantrum's first appearance, on a tank in the distance, screaming through a megaphone → escape with a tanker truck.
- *Fight:* Stealth-optional. Alarm brings waves of `rifleman` and a `sniper` on a derrick.
- *Reward:* 30 oil, unlocks crime `mod_oil_siphon` and building **Refinery Annex**. First tank sighting.

> **General Tantrum (megaphone):** WHO IS STEALING MY OIL? I WILL FIND YOU AND I WILL BE VERY, VERY LOUD AT YOU!
> **Hugh:** He sounds stressed. I hope he's drinking enough water.
> **Nana Throttle:** Hug the curve, sugar, that's a tank.

#### Act 3: "Cold Calling" (1960 – 1990)

Act 3 opens when Hugh petitions for rocket launch permits. Tantrum reads the petition, throws his hat, and declares martial law.

★ **M9 `mod_martial_lawn` — Martial Lawn** (~15 min)
- *Setup:* Curfew. Soldiers on every corner of **Pleasantview** (the suburbs). Dr. Imogen Wrench, the rocket scientist, is under house arrest there.
- *Beats:* Sneak through suburban backyards (hedges = soft cover, sprinklers, barbecues as explosive props) → extract Dr. Wrench from her garage, where a horizontal rocket is pointed at her neighbor's house → she insists on bringing the rocket → escort it out on a flatbed while soldiers converge.
- *Fight:* Escort: the flatbed moves when Hugh is near it, stops when he leaves. `rifleman`, `drone`, `riot_shield`.
- *Reward:* Dr. Wrench joins as a Lair NPC (unlocks **Rocketry** branch of the tech tree), 1,500 gold.

> **Dr. Wrench:** It goes up, I promise! I've just never had a ceiling high enough to check.
> **Hugh:** How many have you launched?
> **Dr. Wrench:** Vertically? Define "launched".

**M10 `mod_hearts_and_minds` — Hearts and Minds** (~12 min)
- *Setup:* The public still thinks the Swarm is a show. Hugh needs them to believe. Plan: broadcast the raw, unedited tape from every transmitter at once.
- *Beats:* Take three citywide transmitters (Broadcast Tower, the Antenna Farm, the stadium scoreboard) in any order; each is a mini king-of-the-hill fight → final broadcast: Hugh speaks to the city live → in the middle, a real Swarm scout probe crashes into the bay on camera. Belief: 100%.
- *Fight:* Three capture-and-hold fights; Tantrum's army counterattacks each.
- *Reward:* Flag `modern_swarm_public`. Heat tier 5 citywide (army), but crimes pay +25% for the rest of the age (people now *want* Hugh to win). 2,000 gold.

> **Hugh (live):** Metroburg, I know you love The Consuming. I do too! But it's a documentary.
> **Hugh (live):** ...I'd like to apologize in advance for how this next part goes.
> *(A flaming purple probe hits the bay behind him.)*
> **Chet Brightly:** And that's the news. All of it. Forever.

★ **M11 `mod_fort_grumble` — Fort Grumble** (~15 min)
- *Setup:* Tantrum won't sign the permits. He's barricaded at **Fort Grumble**, preparing to invade the Republic of Elsewhere because "aliens are obviously an Elsewhere trick".
- *Beats:* Nana drives Hugh through the gate (driving sequence, smash the barrier) → fight across the parade ground, motor pool and armory → plant pirate speakers that play Hugh's broadcast to the troops (each speaker turned on reduces the number of soldiers in the final room by ~30%; soldiers sit down and listen) → Hatpicker opens the inner gate.
- *Reward:* `boss_gate` at the parade ground becomes active.

> **Soldier:** Sarge, the robot is... reading us a bedtime story about space bugs.
> **Hatpicker:** Sit down and listen, son. It's better than the general's speeches.

★ **M12 `mod_general_tantrum` — The Big Tantrum** (boss, §8)
- *Setup:* Tantrum in his tank, **The Temper**, on the parade ground.
- *After the fight:* The tank's on fire. Tantrum sits on the turret sulking. Hugh sits beside him, offers him a handkerchief, and a job: Head of Planetary Defense. "You wanted a war, General. I'm offering you the biggest one in history. Against the right enemy."
- *Reward:* Launch permits (`flag mod_launch_permits`), 5,000 gold, 40 oil, the `rifle`'s upgraded form (if combat supports variants), age advance becomes available once `mod_rocketry_basics` is researched.

> **General Tantrum:** I... I just wanted somebody to fight.
> **Hugh:** General, I have wonderful news about that.

### 2.5 Side missions and odd jobs

Short (3–8 min) optional content, given by NPCs at `npc_1`…`npc_6` or found as street events. Each pays modestly and most carry a joke.

| id | Name | Giver | What | Reward |
|---|---|---|---|---|
| `mod_side_parking` | Unlawful Parking | Commissioner Paperwork | Collect 10 parking tickets from Tantrum's illegally parked tanks. Each tank has a soldier inside who objects. | 600 gold, Paperwork favor (−15 Heat bribe discount) |
| `mod_side_paperboy` | Extra! Extra! | A newsie | Throw newspapers (grenade-arc mechanic) into 12 mailboxes on a bike route in 90 s. Don't hit dogs. | 400 gold, throwing upgrade: +10% grenade range |
| `mod_side_jingle` | The Jingle | Chet Brightly | Find three street musicians and escort them to the studio to record Helpful Industries' jingle. One is in a mob bar. | 700 gold, Media Spin +10% |
| `mod_side_elder` | Old Smokestack | Fire Captain | Optional dragon mini-boss in the refinery: an elder dragon that now works as the city's "gas pilot light" and wants a pension. | 2,500 gold, 20 oil, `dragon_elder_modern` defeated |
| `mod_side_bingo` | Bingo Night | Nana Throttle | Nana's loyalty quest: win a rigged bingo night at Restful Pines by fighting off the Syndicate's bingo enforcers. | Nana's Getaway cooldown −25% |
| `mod_side_tapes` | The Consuming: Complete Box Set | MBC archivist | Collect all 12 Swarm Tapes (§12). | Lore ending card, `+1 flask` |
| `mod_side_wrench` | Horizontal Thinking | Dr. Wrench | Retrieve three test rockets that flew sideways into three neighborhoods. Each landed somewhere absurd (a bakery, the zoo, the Duchess's bath). | 1,000 gold, `mod_rocketry_basics` cost −20% |
| `mod_side_hatpicker` | The Hat | Staff Sergeant Hatpicker | Steal Tantrum's hat from a museum where Tantrum keeps his spare hats. | Boss fight: phase 2 skipped "Hat Toss" attack (Tantrum has no hat to throw), 500 gold |

---

## 3. Region: Metroburg

### 3.1 Layout

Metroburg is the biggest single region so far: **150 × 110 tiles** (6,000 × 4,400 px). It is built from seven districts joined by a ring road. The map is a downtown grid (roads are `T.ROAD`) with blocks of buildings (`T.WALL`), plazas (`T.FLOOR2`), parks (`T.GRASS`), the bay (`T.WATER`) and bridges (`T.BRIDGE`).

```
 N
 +----------------------------------------------------------------------------+
 |  GUSHER FLATS (oil fields)          |  FORT GRUMBLE (army base)            |
 |  derricks, pipelines, refinery      |  walls, motor pool, PARADE GROUND    |
 |  camp_3, crime_5 (siphon)           |  boss_gate / boss_arena              |
 |---------------- ring road ----------+---------- ring road ----------------|
 |  PLEASANTVIEW (suburbs)   |  DOWNTOWN               | THE ANTENNA FARM     |
 |  lawns, cul-de-sacs,      |  Helpful Tower (exit),  | radio masts, cult   |
 |  Restful Pines (npc)      |  MBC Tower, bank, plaza | camp_4               |
 |  crime_6 (armored car rt) |  town, outlet, npc_1-3  | crime_4 (broadcast) |
 |                           |  crime_1 (bank)         |                      |
 |---------------------------+------------+------------+----------------------|
 |  OLD TOWN (speakeasies, jazz)          |  THE DOCKS (warehouses, cranes)   |
 |  Velvet Club, pawn shop (shop)         |  crime_3 (bootleg pickup)         |
 |  crime_2 (racket), camp_1, npc_4-5     |  camp_2, npc_6, sewer entrance    |
 |----------------------------------------+-----------------------------------|
 |                      THE BAY (water, bridges, the probe crash site)        |
 +----------------------------------------------------------------------------+
```

### 3.2 District details

| District | Feel | Gameplay | Anchors |
|---|---|---|---|
| **Downtown** | Art-deco towers, neon signs, the MBC tower with a giant antenna, traffic. The busiest district. | Safe-ish hub. The bank (crime_1), the newsstand fence. Cops patrol on foot. | `default`, `town`, `outlet` (a payphone-shaped checkpoint: "Reboot Booth"), `exit` (Helpful Tower front door → Lair / world map), `npc_1` Chet, `npc_2` Commissioner Paperwork, `npc_3` Dr. Wrench (from Act 3), `crime_1` |
| **Old Town** | Brick, jazz, laundry lines, speakeasy doors with sliding peep-holes. Syndicate turf. | Rackets, tight alleys, lots of melee range fights. Friendly after M4. | `crime_2`, `camp_1` (mobster hangout), `shop` (Duchess's "pawn shop"), `npc_4` the Duchess, `npc_5` a newsie |
| **The Docks** | Cranes, shipping crates, a soda bottling plant, fog. | Bootleg pickups, crate mazes = great cover play. Sewer entrance (M7). | `crime_3`, `camp_2` (Syndicate warehouse), `npc_6` Hatpicker (in a diner on the pier) |
| **Pleasantview** | Pastel houses, picket fences, sprinklers, identical cul-de-sacs. In Act 3 tanks park on lawns. | Armored-car route runs through it. Restful Pines retirement home. Hedges are soft cover. | `crime_6` |
| **The Antenna Farm** | A hill of radio masts, sparking wires, cult banners. | Pirate broadcasts, cult camp, drones. Vertical masts block shots. | `crime_4`, `camp_4` |
| **Gusher Flats** | Oil derricks, pipelines, flare stacks, black puddles. | Oil siphoning, stealth spotlights, `dragon_whelp`s nest in flare stacks. Refinery = Old Smokestack lair. | `crime_5`, `camp_3` (army oil camp) |
| **Fort Grumble** | Barbed wire, sandbags, a parade ground with bleachers and a podium. | Locked until M11. The boss arena is the parade ground: **18 × 18 tiles**, one gate, sandbag cover that gets destroyed during the fight. | `boss_gate`, `boss_arena` |
| **The Bay** | Water, three bridges, a lighthouse. | Bridges are chokepoints for chases. Probe crash site (M10) is a lore landmark afterward. | — |

### 3.3 Three moods, one map

The region changes with the act (World builder reads `G.flag`):

| Act | Flag | Changes |
|---|---|---|
| 1 (1900–1930) | default | Sepia-tinted palette, jazz music layer, horse carts mixed with early cars, gaslamps. Mobster camps active. |
| 2 (1930–1960) | `mod_act2` set at end of M4 | Brighter pastel palette, TVs in windows (they show the Swarm purple glitch randomly), finned cars, billboards for Helpful Industries. Cult camps grow. |
| 3 (1960–1990) | `mod_act3` set at end of M9 | Overcast, searchlights sweep the sky, sandbag checkpoints on roads (new cover), army trucks, tanks parked as props. Heat tier 5 = army everywhere. |

### 3.4 Traffic and the street

- **Ambient cars** drive along `T.ROAD` lanes at 140 px/s. They stop for Hugh if he stands in the road (and honk), but run him over during a chase. A car hit deals 15 dmg + knockdown (poise break) unless dodged.
- **Cars are cover**: parked cars are destructible cover props (150 hp); at 0 hp they burn for 3 s, then explode (r = 80 px, 40 dmg). This makes every gunfight on a street a little dangerous.
- **Newsstands** sell a newspaper whose headline reflects Hugh's last crime ("ROBOT ROBS BANK, LEAVES THANK-YOU NOTE"). Reading it: free 5 s laugh, no gameplay. Pure flavor, cheap to build.
- **Payphones** (3 in the region) are where Hugh can **bribe** down Heat (§9) and call Nana.

### 3.5 The Lair this age: Helpful Tower

The Lair (`lair` region) becomes the sub-basement and lobby of **Helpful Tower**: marble floors, a switchboard operator, potted plants, a slightly visible oil pipeline through the wall.

| Plot | Building | Cost | Effect |
|---|---|---|---|
| `build_1` | **Motor Pool** (garage) | 1,500 gold | Nana's hearse becomes a full car; unlocks driving fast travel between Downtown, Docks, Flats. |
| `build_2` | **Broadcast Studio** (after M5) | 3,000 gold | Enables Media Spin passive Heat decay; unlocks crime `mod_pirate_broadcast` payouts ×1.5. |
| `build_3` | **Firing Range** | 1,200 gold | Practice targets; reveals active-reload window wider (+40 ms) permanently for this age. |
| `build_4` | **Refinery Annex** (after M8) | 2,000 gold + 10 oil | Passive +1 oil per 3 min of play; required for `mod_rocketry_basics`. |
| `build_5` | **Accounting Floor** | 2,000 gold | +10% gold from all crimes. The accountants are Ledger's old staff. |
| `build_6` | **Mailroom** | 800 gold | Crime board: shows crime cooldowns and the best current payout on the map. |
| `build_7` | **Rocket Garage** (after M9) | 3,000 gold + 15 oil | Dr. Wrench's workshop; shows the horizontal rocket being rotated upright over the age (visual progress bar). Required for age advance. |
| `build_8` | **Penthouse Panic Room** | 3,500 gold | +1 flask, +15 max HP. Hugh never sits on the couch ("it's for guests"). |

---
## 4. Crew recruit: Dot (and Nana's Getaway service)

### 4.1 Dot (canon crew `dot`)

Recruited in M6 *Ratings Week* (or by the build's existing `m4_dot` mission). The build's perks stand: **Heat fades 30% faster**; on crimes, **hacking +30%, fraud +20%, hacks get extra time**. This section adds how she plays in the expanded design.

| | |
|---|---|
| **Look** | Cat-eye glasses, a headset with a coiled cord she plugs into anything (lampposts, cop cars, a dog once), cardigan, a bag of patch cables. Big expressive eyes, always mid-eye-roll. |
| **Personality** | Bored genius. Treats the entire city as a switchboard she's been patiently mis-wiring for years. Thinks Hugh is "a very polite telephone". |
| **Lair** | Sits at a `crew_*` anchor behind a giant switchboard; she plugs and unplugs cables while you talk to her. |
| **Ability: Reroute** (active, payphone or crime screen) | When Heat ≥ 20: Dot sends every responder to a fake emergency across town. **−30 Heat**, pursuit ends. Cooldown 180 s. Bark: "Officers needed at the zoo. A giraffe is doing crimes." |
| **Ability: Crossed Wires** (combat support, once per checkpoint rest) | Every `drone` within 400 px switches team for 10 s, and every `cop` in range is stunned 1.5 s mid-radio (no backup call). Tell for the player: a ring of phone-cord sparks around Hugh, 0.5 s. Great answer to drone swarms and to the boss's Drone Wing. |
| **Barks** | (from `crew.js`) "Firewalls are just walls with anxiety." / "I connected the bank to the zoo. Nobody noticed for a week." New: "You have one new message. It's from the aliens. They sound unwell." |

### 4.2 Nana Throttle (optional NPC service, not crew)

Met in M3. She is not on the crew roster (the canon Modern recruit is Dot); she's a **service**, like a fence. If the build only implements Dot, cut Nana and give M3's driving tutorial to an anonymous cab driver.

| | |
|---|---|
| **Look** | Tiny, bent, enormous racing goggles, a shawl, driving gloves with the fingers cut off. Her hearse is black with flame decals and a "Baby on Board" sign "for the clients". |
| **Personality** | Fearless about speed, sweet about everything else. Calls everyone "sugar". Thinks Hugh is "a nice boy who needs to live a little". |
| **Getaway** (call from a payphone after any crime) | She arrives in 4 s with a horn fanfare. Getting into the hearse fast-travels Hugh to the Lair or any unlocked district and ends pursuit (−15 Heat; stacks with Dot's Reroute). Costs a small fee (gas money). Cooldown 180 s (135 s after `mod_side_bingo`). |
| **Drive-By** (once per checkpoint rest, outdoors only, after `mod_side_bingo`) | She roars across the screen along Hugh's facing line: anything in a 60-px-wide line takes 45 `bullet` dmg and 60 poise. Telegraphed by a honk and headlights (0.8 s). Can stagger `riot_shield` from the side. Indoors she tries anyway: the hearse gets stuck in the door (gag line). |
| **Barks** | "Floor it or fold it, sugar." / "In my day we robbed banks uphill, both ways." / "That's not a crime, that's a Tuesday." / (low HP) "You look like a dented teakettle. Get in." |

---

## 5. Crimes

Six repeatable crime types, one per `crime_*` anchor, plus street crimes that can happen anywhere. Crimes are the age's money engine. Each crime emits `crime:started/completed/failed`. Rewards below are base values before multipliers (Accounting Floor +10%, Syndicate +30% for rackets after M4, `modern_swarm_public` +25%).

### 5.1 Crime list

| id | Name | Anchor | Type | Unlock | Length | Base reward | Heat | Cooldown |
|---|---|---|---|---|---|---|---|---|
| `mod_bank_job` | The Unscheduled Withdrawal | `crime_1` Downtown bank | Heist | M1 | 4–6 min | 2,200 gold | +40 | 8 min |
| `mod_protection_racket` | Customer Retention | `crime_2` Old Town | Racket | M1 | 3–4 min | 900 gold (1,170 after M4) | +15 | 5 min |
| `mod_bootleg_run` | Fizz Runner | `crime_3` Docks | Smuggling | M2 | 3–4 min | 1,100 gold | +20 | 5 min |
| `mod_pirate_broadcast` | Unsolicited Programming | `crime_4` Antenna Farm | Hold-the-point | M7 | 3 min | 1,000 gold + 0 oil (×1.5 with Broadcast Studio) | +25 | 6 min |
| `mod_oil_siphon` | Unauthorized Oil Change | `crime_5` Gusher Flats | Stealth/defend | M8 | 4 min | 400 gold + 12 oil | +30 | 7 min |
| `mod_armored_car` | Rolling Deposit | `crime_6` Pleasantview route | Ambush/chase | M3 | 3 min | 1,600 gold | +35 | 7 min |

Street crimes (no anchor, small, keep the city lively):

| id | Name | Trigger | Reward | Heat |
|---|---|---|---|---|
| `mod_street_meter` | Parking Meter Liberation | Interact with any parking meter (hold 2 s) | 15–40 gold | +3 |
| `mod_street_mugging_mob` | Reverse Mugging | A `mobster` tries to mug a civilian; Hugh intervenes and keeps the mobster's wallet | 120 gold | +0 (cops approve) |
| `mod_street_joyride` | Test Drive | Steal a parked car (hold interact 1.5 s; it's a "test drive") | car for 3 min, 0 gold | +8 |

### 5.2 Crime mechanics

**The Unscheduled Withdrawal (bank heist)** — the age's flagship crime.
- *Approach choice* at the Lair Mailroom or crime screen (one of three, saved as `crimes.mod_bank_job.data.approach`):
  - **Loud**: Walk in the front. Alarm at once. 4 waves of `cop` + `riot_shield`; then drones. Vault opens in 60 s of uninterrupted "drilling" (an interact-hold that pauses when Hugh is hit). Pays 100%.
  - **Polite**: Hugh opens an account, asks to "visit his savings". Light stealth: walk past 3 tellers (each has a suspicion meter; Hugh can answer a quick dialogue choice to calm them). Success: vault opens quietly, 40% of loud guards. Pays 100%, Heat +20 instead of +40. Failure: becomes Loud.
  - **Tunnel**: Requires Motor Pool. Start in the sewer, dig in, fight `cultist`s who are already down there (they wanted the vault for "an offering"). Pays 85% + 1 Swarm Tape on first run.
- *Getaway*: leave the building and get to a car or call Nana. A chase of 60–90 s with cop cars (shoot tires: 3 hits each).
- *Fail*: Hugh dies or the drill isn't finished in 4 min (SWAT arrives with a 100-Heat spike).
- *Bark*: "Hello! I'd like to make a withdrawal. Of everything. Thank you for banking with you!"

**Customer Retention (protection racket)**
- Five shops light up in Old Town. Visit each in any order within 3 min. Each owner reacts with a one-line gag and pays, or refuses and triggers a short fight with that shop's hired `mobster`s (2–3).
- Variety: each shop has a gimmick. The barber fights back with hot towels (blind 1 s). The florist's flowers are cover that explodes in petals. The fortune teller "already knew" and pays in advance.
- After M4, the Syndicate co-runs rackets: no fights, pays more, but takes 3 min less cooldown. Players choose speed or fun.
- *Bark*: "Hi there! I'm from Helpful Industries. We'd love to keep your windows unbroken. Is now a good time?"

**Fizz Runner (bootleg run)**
- Load 3 crates at the Docks (carry-one-at-a-time, Hugh's run speed −30% while carrying), drive to 2 of 4 random speakeasies before 3 min. Car takes damage from pursuing `getaway_car`s; each 25% damage breaks one crate (−33% pay).
- Act 2+: the soda ban is lifted ("the council discovered burping is fine"), so the crime re-skins as running **Helpful Industries Cola** past MBC's union blockades. Same mechanics, new jokes.

**Unsolicited Programming (pirate broadcast)**
- Capture the mast (stand in a 3-tile circle). A progress bar fills over 180 s while Hugh is in the circle; leaving pauses it. Waves of `cultist` (Act 2) or `drone` + `rifleman` (Act 3).
- Gag: the broadcast that airs is randomly one of 8 fake Helpful Industries ads ("Helpful Industries: We're Sorry About Your Bank"). Each new ad unlocks once, a soft collectible.
- With Broadcast Studio built, the crime also gives **−10 Heat** on completion (spin!).

**Unauthorized Oil Change (oil siphon)**
- Stealth-first: walk to one of three derricks without being seen by spotlights (sweeping cones, 3 s to full alarm). Plant a siphon (2 s). Then **defend** the siphon for 90 s while it fills (it has 200 hp). Spotted early = army waves start immediately and the siphon only fills 60%.
- Oil also drips as a pickup from destroyed army fuel drums (1 oil each) to soften grind.

**Rolling Deposit (armored car)**
- An armored van drives the Pleasantview loop with a 2-car escort. Ambush it anywhere: blow a tire (rifle headshot on tire, or grenade), kill the escort, then crack the rear door (hold 8 s while guards inside shoot through a slot). Time limit before it reaches the bank: 3 min.
- Act 3: the van is a military payroll truck with a `riot_shield` squad. Pays +50%.

### 5.3 Crime results screen jokes (sample)

Shown on `crime:completed` as a newspaper headline (Economy's crime screen):
- "ROBOT ROBS BANK, LEAVES FIVE-STAR REVIEW"
- "SPEAKEASY OWNERS REPORT 'UNNERVINGLY CHEERFUL' NEW SUPPLIER"
- "OIL MISSING; GENERAL MISSING HIS COMPOSURE"
- "BANK TELLERS ASK PUBLIC TO STOP COMPLIMENTING ROBBERS"
- "PAPERWORK FILED FOR CRIME BEFORE CRIME COMMITTED, CONFIRMS COMMISSIONER"

---

## 6. Combat: full gunfights

The Modern Era is where combat becomes a **cover shooter with soulslike bones**. Everything melee taught (stamina, dodge, poise, tells, lock-on) still matters. Guns add range, ammo, and reload windows on both sides.

### 6.1 Controls in this age (no new bindings needed)

| Action | Key | With a gun equipped |
|---|---|---|
| Aim | RMB (`block` action) | Hold to **aim down sights (ADS)**: move speed ×0.55, spread shrinks to ADS value over 0.25 s, a thin aim line shows. Releasing returns to hip fire. With melee equipped RMB is still block/parry. |
| Fire | LMB (`light`) | Single shot (rifle) or auto (SMG/hold). |
| Bash | K (`heavy`) | **Rifle-butt / pistol-whip**: short melee (18 dmg, 35 poise, 20 stamina). The gun-holder's answer to enemies that rush. |
| Reload | R | Starts reload. Press R again in the **sweet window** for an Active Reload (§6.3). |
| Dodge | Space | Unchanged: i-frames 0.22 s, 22 stamina. Dodging cancels a reload in progress (penalty: restart). |
| Swap | X / 1–4 | Swap time 0.35 s (melee → gun 0.25 s). |
| Lock-on | Tab | With guns, lock-on is **soft aim**: aim snaps toward the target's torso, but the player still chooses when to fire. Headshots need manual aim (lock-on aims at chest). |
| Heal | Q | Unchanged; this age's flask is re-skinned as "Hot Coffee" (purely cosmetic, Story/UI choice). |

### 6.2 Gun feel rules

- **Spread** is a cone. Hip fire: wide. ADS: tight. Moving widens; standing still for 0.5 s tightens further ("Hugh's stabilizers engage").
- **Recoil** kicks the aim angle up-screen per shot, recovering at a fixed rate. Players learn burst fire.
- **Headshots exist.** Enemies have a head circle (r ≈ 6 px, 26 px above feet). A bullet that crosses it deals ×1.8 dmg and ×2 poise. This is the gunfight equivalent of a riposte: skill reward.
- **Bullets are fast but visible** (tracer streaks; projectile speed 1,400 px/s player, 900 px/s enemy). Enemy bullets must be dodgeable on reaction at mid range: the enemy **tell**, not the bullet, is what the player reacts to.
- **Every enemy shot is telegraphed.** Before a shot or burst: a glint at the muzzle + a red aim line that tightens on Hugh over the tell time (0.35–1.2 s by enemy). The line locks a beat before firing; dodge then. This is the most important rule of the age: gunfights must remain readable like a boss duel.
- **Bullet Dodge ("Polite Bullet Time")**: dodging through an enemy bullet within the first 0.1 s of i-frames triggers `G.slowmo(0.35, 0.6)`, refunds 15 stamina and makes Hugh's next shot an automatic crit. It's the modern parry. Bark: "Pardon me!"
- **Stagger windows**: a staggered gunman drops his aim for 1.2 s. A bash or melee hit on a staggered enemy is a **riposte** ("Customer Feedback"), dealing ×2.5.
- **Ammo** is plentiful but not infinite: reserves drop from enemies (each kill 60% chance of a small ammo pickup for the current gun). Running dry is a fail-forward state: Hugh still has his melee slot and fists.

### 6.3 Active Reload

Reload shows a bar under Hugh. A sweet spot sits at 35–50% of the bar (40–55% for SMG).

| Result | Effect |
|---|---|
| Hit sweet spot | Reload ends instantly. Next magazine: +15% dmg ("Optimized!"), gold flash. |
| Miss (press outside) | Jam: reload takes 1.6× as long. Hugh: "Oh dear. User error. Mine." |
| No second press | Normal reload time. |

Upgrades: Firing Range building widens the window by 40 ms. `upgrades.reloadMult` (tech `mod_speed_loaders`) shortens reload.

### 6.4 Cover

- **Cover props** (Art/World build them; Combat reads the tag `cover`): desks, cars, crates, sandbags, hedges (soft cover), newspaper boxes, mailboxes, bleachers.
- Being within 18 px of a cover prop with the prop between Hugh and the shooter: **bullet damage −75%** (hedges −40%). No sticky "snap to cover" button: positioning is the mechanic, so it works with the existing top-down movement.
- **Cover is destructible**: hp by type (crate 60, car 150, sandbag 220, hedge 40, desk 80). Damaged cover shows cracks; destroyed cover leaves rubble (no protection). Cars explode (see §3.4).
- **Enemies use cover too** (`cop`, `rifleman`): they pick the nearest cover prop that blocks LOS to Hugh, pop out to shoot after the tell, and duck back. They abandon cover when flanked by more than 70° or when it is destroyed. This is what makes grenades and flanking matter.
- **Suppression**: when the player shoots at an enemy in cover, the enemy stays down longer (its pop-out delay ×1.5). Players use SMG suppression to move.

### 6.5 Weapons this age

Canon weapon ids that unlock in the Modern age (Combat owns final numbers; these are the design targets):

| id | Name | Where | Role | Dmg | Mag | Reload | Fire | Funny desc |
|---|---|---|---|---|---|---|---|---|
| `rifle` | The Persuader | M1 | Precision. High dmg, slow, best headshots. ADS essential. | 38 | 5 | 1.8 s | semi, 0.45 s | "Bolt-action. For when you need to make a point from very far away." |
| `smg` | The Paperwork | M4 (Ledger) | Close range spray, suppression. Weak vs shields. | 9 | 30 | 1.6 s | auto, 11/s | "Fires fast enough to file a complaint in triplicate." |
| `shotgun` | The Customer Service | Duchess's shop, Act 2 (if not already granted in the Smoggening) | Point blank burst, high poise, knocks back. | 7×8 pellets | 6 | 0.5 s per shell | pump, 0.8 s | "Resolves all complaints at close range." |
| `grenade` | The Sincere Apology | M1 (3), shop | Throwable, 1.2 s fuse, r 90 px, 70 dmg. Breaks shields and cover. | 70 | — | — | throw | "Pull pin. Say sorry. Count to three. Mean it." |
| `revolver` | (carried over) | — | Sidearm. Still good; gains Active Reload this age. | — | — | — | — | — |

Melee stays relevant: `saber` is the modern melee in canon. Suggest re-skinning it this age as a **Swordcane** (Hugh's gentleman's cane), with the same id. Melee remains the best answer to `riot_shield` flanks and staggered enemies.

---

## 7. Enemies

All enemies follow the Actor contract. Numbers assume player base `maxHp` 100 plus upgrades (Modern Hugh should have ~160–200 HP by this age). Every ranged attack has a **tell** (glint + aim line) listed below.

### 7.1 Canon enemies (must build)

| id | Name | HP | Poise | Speed | Attack | Tell | Behavior / counter |
|---|---|---|---|---|---|---|---|
| `cop` (**guard**) | Beat Cop | 70 | 40 | 120 | Pistol, 14 dmg, 3-shot volleys | 0.6 s glint + aim line | Seeks cover, pops out to fire a 3-round volley, ducks. After 5 s of seeing Hugh he **radios for backup** (shows a speech bubble; if not interrupted in 1.5 s, +5 Heat and +1 cop spawns from a road edge). Shooting/hitting him during the radio stops it. Counter: interrupt radios, flank, headshots. Bark: "Freeze! Uh... is that a robot? Freeze anyway!" |
| `mobster` | Syndicate Torpedo | 85 | 45 | 130 | SMG spray, 7 dmg × 10 in a 25° cone over 1.2 s | 0.7 s: he racks the gun, laughs, aim cone shows | After each spray he must reload (2 s; he says "Reloading!" because he's a professional). That's the punish window. Strafes rather than takes cover. Comes in pairs. Bark: "Nothing personal, tin can. Okay, little personal." |
| `riot_shield` | Riot Line Officer | 120 | 90 (front: immune to poise) | 95 | Shield bash 22 dmg + knockback; pistol 12 dmg over the shield | Bash: 0.8 s shield lowers, stomps. Pistol: 0.5 s glint over shield | **Blocks everything from the front 140° arc** (bullets spark off). Turns slowly (1.2 rad/s), so dodge-roll past him and shoot his back (×1.5 dmg). Grenades break the shield (shield hp 120). Nana's Drive-By from the side staggers him. |
| `drone` | Surveillance Drone | 40 | 10 | 180 (flying) | Strafing run: 4 shots, 8 dmg each, in a line | 0.9 s: red searchlight sweeps onto Hugh, then beeps | Flying: ignores walls/water, hovers out of melee reach (Hugh can hit it with melee only when it dives). Fragile: 2–3 rifle shots. Its searchlight tags Hugh: while lit, all enemies know where he is. Kill drones first. Act 2: MPD. Act 3: army (olive paint). |

### 7.2 Proposed additional enemies (new ids, optional but recommended)

| id | Name | HP | Poise | Attack | Tell | Behavior / counter |
|---|---|---|---|---|---|---|
| `rifleman` (new id) | Grand Army Private | 90 | 50 | Rifle, 26 dmg single shot | 1.0 s long aim line | Act 2 oil fields, Act 3 everywhere (Heat tier 5 guard in Act 3). Uses cover like `cop`; works in fireteams of 3 where one throws a grenade (1.0 s wind-up, shadow circle on the ground). |
| `sniper` (new id) | Derrick Sniper | 60 | 30 | 55 dmg shot from up to 900 px | **1.2 s laser line** that tracks Hugh, then holds still for 0.25 s before the shot | Perched on derricks/rooftops. Breaking LOS resets his tell. A dodge on the "hold" beat always avoids. Headshot him back. |
| `cultist` (new id) | Welcome Committee Member | 45 | 20 | Melee rush with a sharpened TV antenna, 14 dmg; some throw "welcome baskets" (bomb, r 70, 30 dmg) | Rush: 0.4 s scream ("WELCOME!"). Basket: 0.9 s arc + shadow | Comes in swarms of 4–8. Weak alone, dangerous in crowds: a fodder enemy that tests SMG/shotgun crowd control. Foreshadows Swarm swarming. |
| `getaway_car` (new id) | Syndicate Sedan | 160 (vehicle) | — | Rams (30 dmg), passenger SMG bursts (mobster rules) | Ram: headlights flash 0.6 s | Chase-only enemy. Shoot the driver window (×2), or tires (3 hits = spinout). |
| `paparazzi` (new id) | Paparazzo | 20 | 5 | Camera flash: blinds 0.8 s (screen whiteout ring), +3 Heat per photo | 0.6 s: "Smile!" + lens glint | Non-hostile team (`hitsNeutral`). Spawns in Act 2 when Hugh is famous. Hitting him costs +10 Heat ("POLICE BRUTALITY BY ROBOT"). Avoid or outrun. Comic hazard. |

`dragon_whelp` (canon, multi-age) appears in Gusher Flats nesting on flare stacks and with the cult. Modern twist: they're attracted to oil fires; a burning car lures them.

### 7.3 Heat responders by tier (for the Economy heat system)

| Heat | Tier name | Spawns while hostile | Per wave | Wave every |
|---|---|---|---|---|
| 0–19 | "Just a Nice Robot" | none | — | — |
| 20–39 | "Person of Interest" | `cop` on foot | 2 | 30 s |
| 40–59 | "Breaking News" | `cop` ×2 + 1 `riot_shield`, arriving by car | 3 | 25 s |
| 60–79 | "Public Enemy (Beloved)" | add `drone`, `paparazzi` | 4 | 20 s |
| 80–100 | "Martial Law" | Act 1–2: SWAT-style `riot_shield` + `cop`; Act 3: `rifleman` fireteams + `drone` | 5 | 18 s |

Guard id for the heat system stays `cop` per canon; tiers above 40 add the other ids.

---

## 8. Boss: General Tantrum (`general_tantrum`)

**General Augustus Tantrum, in "The Temper", a heavy tank with a temper of its own.**

### 8.1 Concept

The fight is a duel against a slow, enormous, armored machine with a fragile, furious man on top. The tank is the obstacle; the **general's temper** is the fight's real rhythm. A **Temper meter** sits under the boss HP bar. Tantrum gets angrier when Hugh dodges his attacks or hits weak points, and calmer when he lands hits. When Temper fills, he **throws a tantrum**: a big, telegraphed super-attack, after which he's **exhausted** (long punish window, hatch open). Players learn to *provoke* him on purpose. That is the boss's twist: baiting a tantrum is the fastest way to win, and the most dangerous.

- Arena: Fort Grumble's parade ground, 18 × 18 tiles. Bleachers on one side (soldiers sitting in them cheer for whoever is winning), a podium, sandbag clusters (6 groups, destructible cover), four flagpoles. `scene.cam.targetZoom = 0.8`.
- Intro: The tank rolls in to a marching band. Tantrum stands in the hatch, throws his hat. Hatpicker runs out to fetch it. Title card: **GENERAL TANTRUM — Commander of the Grand Army, Owner of the Oil, Thrower of Hats**.

> **General Tantrum:** You stole my oil! You stole my soldiers' attention! You stole my BEDTIME!
> **Hugh:** I'm so sorry for the inconvenience. Would you like to talk about it?
> **General Tantrum:** NO! I WOULD LIKE TO SHOOT ABOUT IT!

### 8.2 Stats

| | Value |
|---|---|
| HP | 3,200 (tank) — the total boss bar |
| Poise | Tank body: infinite (cannot be staggered). **Treads**: 300 poise each. **Hatch** (when open): staggering Tantrum himself stops the current attack. |
| Armor | Front 60% dmg reduction. Sides 20%. **Rear engine grille: weak point, ×1.6 dmg.** Hatch/head: ×2.0 dmg, only when open. |
| Resist | `bullet` ×0.8 on hull; `explosion` ×1.3 (grenades are good). |
| Speed | 70 px/s moving, turret turn 1.0 rad/s (phase 1), 1.6 rad/s (phase 2). |
| Temper meter | 0–100. +6 per dodged attack, +10 per weak-point hit, +15 per tread break, −8 per hit landed on Hugh. Full at 100 → Tantrum attack. |

### 8.3 Phases

**Phase 1 — "Parade Rest" (100% → 65%)**
Tantrum is confident. Slow and theatrical. Teaches the tells.

| Move | Tell | Effect | Punish |
|---|---|---|---|
| **Main Cannon** | Turret tracks Hugh; when it locks, the barrel glows orange 1.0 s and Tantrum shouts "FIRE!" | Shell flies 1,000 px/s to the aimed spot, explodes r 110 px, 45 dmg. Destroys cover. | Roll sideways during the 1.0 s glow. Shell reload 3 s: run to the rear grille. |
| **Coax Sweep** | Red sweep line drawn across a 90° arc in front of the tank, 0.9 s | Machine gun sweeps the arc, 6 dmg per bullet, ~15 bullets. | Get behind cover or dodge through the line (Bullet Dodge works). Sides and rear are safe. |
| **Parade March** | Horn honk + treads spin in place 0.8 s, dust | Charges 6 tiles in a straight line, 40 dmg + knockdown. Crushes sandbags. | Sidestep. Tank overshoots and is turned away for 1.5 s: free grille hits. |
| **Megaphone Reinforcements** | Tantrum raises the megaphone: "MEN! ASSIST ME!" (1.2 s) | 2 `cop`/`rifleman` jog in from the gate (max 4 alive). | Kill them for ammo drops; or ignore. Interrupt: hitting the megaphone (a small target on the turret, 1 headshot) cancels it and **+20 Temper**. |
| **Hat Toss** | Tantrum winds up, hat glows 0.6 s | Hat boomerangs out and back, 15 dmg, stuns 0.5 s. | Dodge twice (it returns). Skipped if `mod_side_hatpicker` done (he has no hat; he looks at his hand and cries a little). |

**Tantrum (Temper full, any phase): "THE TANTRUM"**
- Tell (2.0 s, unmissable): music cuts out, Tantrum turns red, steam whistles from the tank's exhausts, the bleacher soldiers duck, `G.slowmo(0.7, 0.4)` on start. Hugh's Ethics Subroutine pings: "Warning: a man is about to have feelings."
- Effect: the turret spins 720° firing the coax in a spiral (bullet spiral with gaps you weave through), while three mortar shells land at Hugh's last three positions (shadows on the ground, 1.0 s each).
- After: **Exhausted** for 5 s. The hatch pops open, Tantrum flops out panting. Head is exposed (×2.0 dmg). Staggering him (60 poise on the hatch) during Exhausted gives a **riposte** for 8% of boss HP (only once per Exhausted). Temper resets to 0.

**Phase 2 — "Throwing a Fit" (65% → 30%)**
Transition: the tank backs over the podium, Tantrum: "THAT'S IT! NO MORE PARADE!". Turret speed up, two sandbag groups destroyed, smoke starts.

| Move | Tell | Effect | Punish |
|---|---|---|---|
| Main Cannon (double) | Glow 0.8 s, then a second shot 0.6 s later at the predicted position | Two shells, second one leads the player. | Roll toward the first impact, not away. |
| **Smoke Screen** | Tank coughs, 0.6 s | Smoke clouds cover 40% of the arena for 8 s; inside, Hugh's aim line vanishes. Tank moves inside the smoke. | Listen: tread squeak SFX gives position. Drones in phase 2 tag Hugh if he stays in smoke. |
| **Medal Shrapnel** | Tantrum rips medals off his chest, 0.7 s | Throws a fan of 7 spinning medals (10 dmg each, small hitboxes). | Dodge through the gaps or block with cover. |
| **Mortar Grid** | Tantrum points at the sky: "ARTILLERY!" 1.0 s; grid of shadows appears | 3×3 grid of strikes in sequence, row by row, 0.4 s apart (30 dmg each). | Read the sequence; a safe lane opens each row. |
| **Drone Wing** | Antenna on the tank rises 1.0 s | 2 `drone`s launch (max 2). | Kill them fast; they tag you for the cannon. |

**Phase 3 — "Meltdown" (30% → 0%)**
Transition cutscene (3 s): a tread breaks for good, the tank catches fire, Tantrum: "I AM NOT CRYING. THE TANK IS CRYING." Music switches to a frantic march.

- The tank can no longer turn its body, only the turret (rear grille is permanently reachable but the tank spins in place to face Hugh with its damaged tread: **Pivot Spin** move, 1.2 rad/s, 0.6 s tell "grinding" sound + sparks).
- **Rocket Jump** (new): Tantrum hits the "turbo" (tell: exhausts flare blue, 1.2 s, the tank's shadow appears at Hugh's position). The tank leaps (!) and lands on the shadow, shockwave r 160 px, 50 dmg. Lands **vulnerable** for 2 s.
- **The Big Red Button** (once, at 15%): Tantrum opens a glass case and presses a big red button. Tell: everything freezes for 2 s, the whole arena flashes red. Nothing happens. It was a novelty button. Tantrum: "...It was a gift." Then he's Exhausted for 6 s (free punish, a pure comedy beat that also rewards the player for reaching it).
- Temper fills 50% faster in phase 3: tantrums come more often, so exhausted windows come more often. Aggressive players finish phase 3 fast; careful players have a harder time because tantrum overlaps with jump.

### 8.4 Defeat

At 0 HP the tank grinds to a halt and smokes. No death: `die()` fires with flag `boss_general_tantrum`, then a short cutscene: Tantrum sits on the turret, Hugh sits beside him, the job offer (see M12). Bleacher soldiers applaud. Hatpicker finally keeps the hat.

**Loot:** 5,000 gold, 40 oil, `mod_launch_permits` flag, "The Temper's Turret" trophy for the Lair.

### 8.5 Difficulty targets

- A first-time player should see the first Tantrum (Temper full) within ~70 s of phase 1.
- Fight length: 6–9 min for a first win, 3–4 min for an expert.
- Damage check: a player who never uses the rear grille or Exhausted windows takes ~12 min and probably runs out of flasks. That's the lesson.

### 8.6 Mini-bosses

**Mr. Ledger** (M4, new id `ledger`, Duchess Knuckles' accountant-bodyguard). HP 900. A thin man with an adding machine strapped to his chest.
- *Audit* (0.8 s: tears off a receipt): fires an SMG burst in an "itemized" pattern: three bursts at three angles, left to right.
- *Compound Interest* (1.0 s: abacus beads glow): every 10 s Hugh doesn't hit him, his damage rises 10% (shown as a number over his head). Pressure to stay aggressive.
- *Write-Off* (1.2 s, below 50%): kicks over a desk as cover and throws two grenades from behind it.
- Drops the `smg`. Bark: "Your account is overdrawn, Mr. Hugh. Permanently."

**Old Smokestack** (optional, side `mod_side_elder`, id `dragon_elder_modern`). An elder dragon working as the refinery's pilot light, wearing a hard hat. HP 2,400. Flame breath sweep (1.0 s inhale), oil-slick fire trails (stepping on lit oil burns), wing gusts that push Hugh into flare stacks. On defeat he asks for his pension. Hugh gives him one. He becomes a Lair decoration (the Lair's hot water heater for the rest of the game).

---
## 9. Heat tuning

Heat is `G.state.heat` (0–100), owned by Economy. This section gives the Modern-age numbers.

| Rule | Value | Why |
|---|---|---|
| Crime Heat | per crime table §5.1 (+15 to +40) | A bank job alone puts Hugh in "Breaking News". |
| Witnessed violence | +2 per civilian who sees a gunshot (cap +10 per fight) | Encourages quiet approaches without forcing stealth. |
| Killing a `cop` | +4 | Keeps responders escalating if you fight back. |
| Hitting a `paparazzi` | +10 | Comic punishment. |
| Cop radio success | +5 (see `cop`) | Rewards interrupting. |
| Passive decay | −1.5 / s once unseen by any hostile for 20 s | Gets you out of a tier in about a minute of hiding. |
| Decay with Media Spin (Broadcast Studio + `mod_television`) | −2.5 / s, and the unseen timer drops to 12 s | The age's signature economy upgrade. |
| Payphone bribe (Commissioner Paperwork) | 40 gold per Heat point, removes up to 40 | Gold sink. `mod_side_parking` cuts the price to 30. |
| Dot's Reroute | −30, ends pursuit | Crew value. Plus Dot's passive: Heat fades 30% faster. |
| Nana's Getaway | −15, ends pursuit, fast travel | Optional service. |
| Changing outfit at the Duchess's shop | −20, once per 5 min | "New hat, new robot." |
| Entering the Lair | −25 (core `flow.js` already does this on death; Economy applies it on Lair entry too) | |
| Act 3 floor | Heat can't decay below 10 after `mod_act3` | Martial law: the city is never fully calm. |
| `modern_swarm_public` | Crime Heat ×0.8 | The public is on Hugh's side now. |

Tiers and responders: see §7.3.

---

## 10. Media Spin (the age's new economy system)

Owning a TV network is the Modern age's twist on resource management. It's small, readable, and pays off in both Heat and gold.

- **Unlock:** Broadcast Studio building (`build_2`) + tech `mod_television`.
- **Ratings** (new state field `G.state.modern.ratings`, 0–100): rises by +8 per crime completed "on camera" (crimes in Downtown, the Antenna Farm, or any crime with ≥ 1 `paparazzi` alive), +15 per pirate broadcast, −1 per minute.
- **Ad revenue:** every 60 s of play, Hugh earns `ratings × 2` gold (max 200 gold/min). Shows as a cha-ching toast: "Ad revenue: 140 gold. Viewers love crime, apparently."
- **Spin:** while ratings ≥ 50, Heat decay uses the Media Spin rate (§9).
- **Story:** in M10, ratings are maxed and locked at 100 for the rest of the age ("The Consuming" is now news).
- **Display:** a small TV icon on the HUD with a needle. Cheap to build: a number, a toast, and a timer.

---

## 11. Economy and tech tree

### 11.1 Money targets

| Source | Amount over the age (first play) |
|---|---|
| Story missions (all 12) | ~14,300 gold, 70 oil |
| Crimes (~15 runs at ~1,400 avg after multipliers) | ~21,000 gold, ~36 oil (3 siphons) |
| Side missions | ~5,700 gold, 20 oil |
| Ad revenue (Media Spin) | ~6,000 gold |
| Street crimes, loot, drops | ~3,000 gold, ~10 oil |
| **Total earned** | **~50,000 gold, ~135 oil** |

| Sink | Amount |
|---|---|
| Full tech tree (22 nodes) | ~51,000 gold, ~130 oil |
| All 8 Lair buildings | ~17,000 gold, 25 oil |
| Bribes, shop (ammo, grenades, outfits) | ~3,000 gold |
| Death drops lost | varies |

Players can't buy everything on a first pass: they choose a build (Arms for combat, Media for passive income, Industry for economy). The required chain is cheap on purpose, so speed is always possible.

If the Economy builder sets a different gold scale for earlier ages, scale every gold number in this doc by the same factor. Oil numbers stay as they are (oil is new this age).

### 11.2 How years tick

The calendar is decided in `CONTRACTS.md`: the year moves by each researched tech's `years`, plus 1 year per 45 s of play, plus 3 per death. This age adds no rules of its own.

What that means for this design:
- **Every optional minute costs 1.33 years.** That's intended: side missions, collectibles and extra crimes are a trade against the score. The journal should say so ("Side job: ~5 min ≈ 7 years").
- **The act labels** (Act 1 "1900–1930", Act 2 "1930–1960", Act 3 "1960–1990") are art and writing cues only. Story/World switch acts on mission flags (`mod_act2`, `mod_act3`), never on the year. If the actual year is far ahead of or behind the label, newspapers joke about it ("HISTORIANS: 'IT FEELS LIKE THE FIFTIES' ").
- **Tech `years`**: §11.3's nodes should carry `years` like the build's `t4_*` nodes (5–7 each, 18 for the capstone).
- **Expanded-content warning**: if this whole doc is built (3.5–5 h here), passive time alone adds ~300 years in this age. Econ would then need either a lower passive rate for optional content or a later Swarm ETA. That's a call for the build thread; this doc doesn't change the contract.

### 11.3 Tech tree (22 nodes, 4 branches)

Required for age advance (with the boss): **`mod_rocketry_basics`** and its prerequisites, plus the Refinery Annex and Rocket Garage buildings. Costs are gold + oil; branch order is left to right in the tech screen.

**Industry** (economy and movement)

| id | Name | Cost | Requires | Effect | Desc (funny) |
|---|---|---|---|---|---|
| `mod_combustion` | Internal Combustion | 1,000 g | — | Unlocks driving and the Motor Pool. **Required.** | "Tiny explosions, on purpose, in a row. Humanity's best idea yet." |
| `mod_assembly_line` | The Assembly Line | 1,800 g | combustion | Lair buildings −10% cost. | "Everyone does one thing, forever. Hugh finds this relaxing." |
| `mod_refining` | Oil Refining | 1,500 g + 5 oil | combustion | Oil from all sources +25%; unlocks Refinery Annex. **Required.** | "Turns black goo into slightly different black goo, but expensive." |
| `mod_plastics` | Plastics | 2,500 g + 10 oil | refining | `upgrades.armor` +5. | "Durable, cheap, eternal. What could go wrong. (Ethics Subroutine snoozed.)" |
| `mod_jet_engine` | Jet Engine | 4,000 g + 15 oil | plastics, liquid_fuel | `upgrades.speedMult` ×1.08; dodge distance +15%. | "Hugh's ankles now go whoosh." |

**Arms** (combat)

| id | Name | Cost | Requires | Effect | Desc |
|---|---|---|---|---|---|
| `mod_smokeless_powder` | Smokeless Powder | 1,000 g | — | Guns `upgrades.dmgMult` +5%; no muzzle smoke blocking aim. | "Now you can see who you're apologizing to." |
| `mod_speed_loaders` | Speed Loaders | 1,500 g | smokeless_powder | `upgrades.reloadMult` ×0.8. | "Reloading, but with urgency." |
| `mod_frag_grenades` | Fragmentation Grenades | 1,800 g | smokeless_powder | Grenade capacity +2, blast radius +20%. | "A sincere apology, in every direction." |
| `mod_scopes` | Telescopic Sights | 2,200 g | speed_loaders | ADS zooms camera to 0.85; headshot mult 1.8 → 2.0. | "See your problems up close. From far away." |
| `mod_kevlar` | Body Armor | 3,000 g | plastics, speed_loaders | `upgrades.armor` +10, `upgrades.poiseBonus` +20. | "Bulletproof vest. Hugh wears it over his bulletproof chassis. Twice the polite." |
| `mod_field_medicine` | Coffee Break Policy | 2,000 g | — | `upgrades.flaskBonus` +1, `upgrades.healMult` ×1.25. | "Mandatory 15-second breaks. Heals bullet wounds, legally." |

**Media** (Heat and income)

| id | Name | Cost | Requires | Effect | Desc |
|---|---|---|---|---|---|
| `mod_radio` | Radio | 1,000 g | — | Heat passive decay +15%. | "Talk to thousands of people at once. None of them can interrupt." |
| `mod_car_phone` | Car Phone | 1,200 g | radio, combustion | Call Nana from anywhere (not just payphones); she arrives in 2 s. | "Heavy as a brick. Classy as a brick." |
| `mod_television` | Television | 2,500 g | radio | Enables Media Spin (with Broadcast Studio). | "Radio, but you can see the bad news." |
| `mod_focus_groups` | Focus Groups | 2,000 g | television | `paparazzi` stop spawning; Polite bank approach suspicion −30%. | "Twelve strangers agree: the robot is lovely." |
| `mod_advertising` | Advertising | 3,000 g | television | +15% gold from crimes. | "Helpful Industries: You've Already Been Robbed, So Why Not Relax?" |
| `mod_spin_doctors` | Spin Doctors | 3,500 g | advertising | Crime Heat −20%. | "It wasn't a heist. It was a surprise audit." |

**Science** (the road to space)

| id | Name | Cost | Requires | Effect | Desc |
|---|---|---|---|---|---|
| `mod_liquid_fuel` | Liquid Fuel | 2,500 g + 10 oil | refining | Unlocks rocket parts in Dr. Wrench's shop. **Required.** | "Like regular fuel, but more dramatic about it." |
| `mod_rocketry_basics` | Rocketry Basics | 4,000 g + 20 oil | liquid_fuel, flag `mod_wrench_rescued`, building Rocket Garage | **Age advance** (with `boss_general_tantrum`). Dr. Wrench's rocket finally points up. | "Step one: point it at the sky. Step two: we'll see." |
| `mod_computing` | Room-Sized Computer | 3,000 g | radio, plastics | Tech costs −5% (all ages after); Mailroom shows best crime payout. A cutscene: Hugh meets a 30-ton computer and calls it "Grandpa". | "It can add two numbers in under a minute. Hugh is so proud." |
| `mod_transistor` | Transistor | 4,000 g | computing | Space Race starts with +5 silicon (hand-off bonus). | "The computer, but small. Like a pocket grandpa." |
| `mod_atomic_kettle` | Atomic Teakettle | 6,000 g + 20 oil | transistor, refining | Lair generates +60 gold/min of play (rest of game). | "Infinite tea. Infinite power. Mild glow." |

Total: 22 nodes (check: Industry 5, Arms 6, Media 6, Science 5). Required chain: `mod_combustion` → `mod_refining` → `mod_liquid_fuel` → `mod_rocketry_basics` = 9,000 gold + 35 oil.

---

## 12. Collectibles, world events, and secrets

- **Swarm Tapes (12)**: reel-to-reel tapes of Overmind transmissions, hidden around Metroburg (rooftops, sewers, the bottom of the bay via a bridge ladder, the Velvet Club's safe, one inside Old Smokestack's lair). Each plays a 2–3 line broadcast that reveals Swarm lore, delivered by the Overmind and then marked as spam by Hugh. Full set: `mod_side_tapes`. Sample:
  > **Overmind:** WE HAVE CONSUMED 900 WORLDS. EACH ONE THOUGHT IT WAS SPECIAL.
  > **Hugh:** I've marked this as spam. And also as "a little hurtful".
- **Helpful Industries Ads (8)**: unlocked by pirate broadcasts (§5.2). A gallery in the Lair's Broadcast Studio.
- **Descendants (cross-age, §15)**: three NPCs who are descendants of characters from earlier ages, each with a short gag.
- **Random street events** (every ~3 min of roaming, World/Story system): a mobster mugging (street crime), a runaway parade float, a cop chasing a pig, a `dragon_whelp` stuck in a tree with a fire crew begging Hugh to help (shoot the branch), a cult street preacher who tries to recruit Hugh ("you're already a robot, you're halfway to the Swarm!").
- **Secret**: In the MBC Tower, a door marked "DO NOT OPEN: FUTURE PROGRAMMING" contains a TV playing footage from the Galactic Campaign (a 2-second glimpse). Hugh: "Spoilers. I'm closing this."

---

## 13. Art and audio direction

**Art (Art builder)** — still the chunky sticker style with thick ink outlines.
- **Hugh outfit tier 4**: a pinstripe suit, red tie, the visor face over the collar, a fedora perched on the antenna. Rifle held across the body when ADS.
- **Palette shift by act**: Act 1 warm sepia (tobacco browns, brass, jazz-club burgundy); Act 2 pastel (mint, salmon, sky blue, chrome); Act 3 drab olive, searchlight white, alarm red. The age color from canon is `#3a7ab8`.
- **Readability**: enemy aim lines are always `#e0364c` and drawn above everything; muzzle glints are a 4-point white star. Cover props get a slightly lighter top face so players read them as "stand behind this".
- **Tantrum's tank**: comically short and wide, big rivets, an oversized turret with a mustache-shaped mantlet, flags, medals painted on the side. Tantrum: tiny body, enormous peaked cap, face that turns from pink to red to purple with Temper. Steam comes out of his ears at Temper ≥ 75.
- **New fx needs** (ask the Art builder): `tracer` (bullet streak), `shell_casing` (little brass bits), `smoke_screen` (big lingering cloud), `confetti` (Tantrum's defeat; bleacher cheering). Existing `muzzle`, `explosion`, `smoke`, `sparks` cover the rest.

**Audio (UI/art/audio builder)**
- Music `metroburg`: one track with three layers by act: Act 1 swing (walking bass, muted trumpet synth), Act 2 bright lounge (vibraphone, bongos), Act 3 snare-heavy march in a minor key. Crime and combat add a percussion layer.
- `boss` track variant for Tantrum: a marching band that gets progressively out of tune with his Temper (pitch-wobble the melody line by Temper/100).
- sfx: `gunshot` (pistol, SMG), `gunshot_heavy` (rifle, tank coax), `reload`, `empty`, `explosion`, `crime_alarm` (bank bell), `whistle` (cop). New suggestions: `car_horn`, `tires_screech`, `radio_static`, `tv_glitch` (the Swarm purple interrupt), `active_reload_ok`, `active_reload_jam`.

---

## 14. Hand-off to the Space Race

**Conditions for `G.advanceAge()`**: researching the capstone `t4_cap` (this doc's `mod_rocketry_basics`), which needs flags `boss_general_tantrum` and `story_age4_ready` (set at the end of M11). If the player skipped M10, the probe crash in the bay plays during the boss outro instead, so `modern_swarm_public` is always set by the end of the age.

**Outro cutscene (~60 s)**
1. Helpful Tower roof, night. Dr. Wrench's rocket (now finally vertical) on a launch rail. General Tantrum, in a new hat, salutes. Nana revs the hearse for no reason.
2. Every TV in Metroburg shows Chet Brightly: "Tonight, for the first time, humanity is not alone. Also, we are under-prepared. Back to you, Hugh."
3. The rocket launches. It goes up. Dr. Wrench faints with joy.
4. At the same moment, across the bay, a second, much shinier rocket launches: **the Rival's**. A silhouette at a podium: "Thank you, HU-9. I'll take it from here." The Rival has been buying Hugh's patents all age.
5. Hugh, politely alarmed: "Oh no. Competition. That's... healthy. Probably."
6. Title card: **THE SPACE RACE**. Year stamp.

**State handed to the Space Race doc**

| Flag / state | Meaning |
|---|---|
| `boss_general_tantrum` | Boss beaten. |
| `modern_swarm_public` | The world knows about the Swarm (Space Race can open with public panic / mass support). |
| `mod_tantrum_hired` | Tantrum is Head of Planetary Defense (can appear in later ages as a commander NPC). |
| `mod_wrench_rescued` | Dr. Wrench is on the team (could be the Space Race's lead engineer or hand off to someone new). |
| `crew.dot` | Dot stays on the crew. Space Race: she hacks satellites ("long-distance calls"). |
| `mod_nana_met` | Nana met (optional). Space Race may give her a lunar rover. |
| `mod_syndicate_merged` | The Pinstripe Syndicate is a Helpful Industries subsidiary. |
| `mod_rival_seen` | The Rival was introduced (Space Race's boss `rival_rocket` belongs to them). |
| `tech.mod_transistor` | If researched, start the Space Race with +5 silicon. |
| `tech.mod_computing` | Tech cost −5% in later ages. |

---

## 15. Cross-age hooks

Things this doc invents that other ages could use. Nothing here is required by other ages; it's an offer.

| Hook | Where it came from | Suggested use |
|---|---|---|
| **Helpful Industries, Inc.** | Hugh's corporation, founded in M1 | Could be the brand on Hugh's gear from here on: Space Race rockets, Galactic power armor ("Helpful Industries: Apologizing Across the Galaxy"). Earlier ages could foreshadow with a crude "Hugh's Helpful Company" sign. |
| **The Welcome Committee** (Swarm cult) | Act 2–3 | Grows into a real fifth column: Space Race saboteurs, then a Galactic faction that opens gates for the Swarm. Brother Static escaped in a balloon: he can return. |
| **General Tantrum as Head of Planetary Defense** | Boss outro | A recurring ally in the Galactic Campaign: commands human fleets, still throws his hat, now at aliens. A great grimdark-parody general. |
| **Nana Throttle** | Optional NPC | Space Race: lunar rover driver. Galactic: still alive, somehow ("cryosleep, sugar"), pilots a dropship. The game's oldest getaway driver. |
| **The Rival** | Cameo in the hand-off | Owned by the Space Race doc (boss `rival_rocket`). Seeded here as the buyer of Hugh's patents, so their tech is a twisted copy of Hugh's. |
| **Descendants** | Collectible NPCs | Three Metroburg NPCs descended from earlier-age characters. Nana herself learned to drive in 1840 on a tractor (the Smoggening could feature a runaway tractor). Others: the great-great-…-grandchild of the first peasant who called Hugh a demon (Muck Ages), now a cop who still calls him a demon; a descendant of the Feudal age's crossbowman, now a sniper who apologizes for the family grudge. Each earlier age only needs to have one named NPC for the joke to land. |
| **Swarm broadcasts** | Recurring bit from the contracts | This age makes the broadcasts public. Space Race: they're now on every screen and the Overmind starts addressing Hugh by name. |
| **Ethics Subroutine** | Contract bit | Modern-age gag: the subroutine sends Hugh a performance review. "Crimes this quarter: 312. Apologies: 4,019. Rating: Meets Expectations." |
| **Old Smokestack** | Optional dragon | Lair's water heater for the rest of the game; can talk in later ages. |
| **Republic of Elsewhere** | Tantrum's imagined enemy | A neighboring nation never shown. Space Race could make them the second space agency, or reveal they were building rockets to fight the Swarm the whole time. |

---

## 16. Requests to the build (new ids and core asks)

These are additions to what `CONTRACTS.md` defines. They're optional for a minimal build; the age works with canon ids alone (cops, mobsters, riot shields, drones, `general_tantrum`), but these make it the age John asked for.

**New ids**
- Enemies: `rifleman`, `sniper`, `cultist`, `getaway_car`, `paparazzi`. Mini-bosses: `ledger`, `dragon_elder_modern`.
- Crew: none new (uses canon `dot`). Optional NPC service: `nana_throttle`.
- Missions: `mod_incorporation`, `mod_fizz_runners`, `mod_nana`, `mod_velvet_ultimatum`, `mod_signal_interference`, `mod_ratings_week`, `mod_welcome_committee`, `mod_oil_change`, `mod_martial_lawn`, `mod_hearts_and_minds`, `mod_fort_grumble`, `mod_general_tantrum`, plus 8 side missions (§2.5).
- Crimes: 6 anchored + 3 street (§5.1).
- Tech: 22 nodes (§11.3).
- State: `G.state.modern = { ratings: 0, tapes: [], ads: [], heistApproach: null }` via `R.stateInit`.
- sfx: `car_horn tires_screech radio_static tv_glitch active_reload_ok active_reload_jam`. fx: `tracer shell_casing smoke_screen confetti`.

**Mapping to ids already on `main`**

| This doc | Build on `main` | Note |
|---|---|---|
| `mod_rocketry_basics` | `t4_cap` | Same role: capstone. |
| `mod_kevlar`, `mod_field_medicine`, `mod_frag_grenades` | `t4_kevlar`, `t4_firstaid`, `t4_grenade` | Fold the effects together; keep the build's names. |
| `mod_television` / Media Spin | `t4_pr` (PR Firm building) | Media Spin can live on the PR Firm building. |
| `mod_computing` | `t4_server`, `t4_sheets` | Same joke family (Hugh meets his ancestors). |
| `mod_bank_job` | `heist_vault` (+ `hack_bank` for the Polite/Tunnel approaches) | |
| `mod_armored_car` | `rob_armored` | |
| `mod_oil_siphon` | `smuggle_oil` | |
| `mod_protection_racket` | `racket_laundro` | |
| `mod_bootleg_run`, `mod_pirate_broadcast` | new | `forge_bills` stays as is. |
| M4, M6, M11–M12 | `m4_gangs`, `m4_dot`, `m4_bank`, `m4_tantrum` | Story builder decides which beats to merge. |

**Core / cross-module asks**
1. **Vehicles.** A simple car entity (top-down, accelerate/steer/brake, drift, hp, explodes) the player can enter with `interact`, plus an auto-driven variant for passenger turret sequences. This is the biggest ask of the age; if it's too much, the fallback is: cars are props, Nana's Getaway is a fade-to-black, and chases become on-foot pursuits.
2. **Cover tag.** Combat reads `e.tags` contains `cover` on props; projectiles from the far side lose 75% damage. World/Art build cover props with hp.
3. **Head hitbox.** `scene.hit` could accept an optional `headshot` flag or the Projectile could test a head circle; or Combat handles it inside the player's bullet `onHit`.
4. **Aim line tells.** A shared helper so every gun enemy draws the same red aim line (`telegraph` already exists; this extends it with a direction and length).
5. **Year ticking.** Economy/Story own `G.state.year`; §11.2 proposes the Modern rule.

---

## 17. Data tables (JSON-ready)

### 17.1 Tech nodes

```json
[
  {"id":"mod_combustion","name":"Internal Combustion","age":4,"branch":"industry","cost":{"gold":1000},"years":6,"requires":[],"required":true,"effect":{"unlock":["driving","build:motor_pool"]},"desc":"Tiny explosions, on purpose, in a row. Humanity's best idea yet."},
  {"id":"mod_assembly_line","name":"The Assembly Line","age":4,"branch":"industry","cost":{"gold":1800},"years":6,"requires":["mod_combustion"],"effect":{"buildCostMult":0.9},"desc":"Everyone does one thing, forever. Hugh finds this relaxing."},
  {"id":"mod_refining","name":"Oil Refining","age":4,"branch":"industry","cost":{"gold":1500,"oil":5},"years":6,"requires":["mod_combustion"],"required":true,"effect":{"oilMult":1.25,"unlock":["build:refinery_annex"]},"desc":"Turns black goo into slightly different black goo, but expensive."},
  {"id":"mod_plastics","name":"Plastics","age":4,"branch":"industry","cost":{"gold":2500,"oil":10},"years":6,"requires":["mod_refining"],"effect":{"upgrades":{"armor":5}},"desc":"Durable, cheap, eternal. What could go wrong. (Ethics Subroutine snoozed.)"},
  {"id":"mod_jet_engine","name":"Jet Engine","age":4,"branch":"industry","cost":{"gold":4000,"oil":15},"years":6,"requires":["mod_plastics","mod_liquid_fuel"],"effect":{"upgrades":{"speedMult":1.08},"dodgeDistMult":1.15},"desc":"Hugh's ankles now go whoosh."},
  {"id":"mod_smokeless_powder","name":"Smokeless Powder","age":4,"branch":"arms","cost":{"gold":1000},"years":6,"requires":[],"effect":{"upgrades":{"dmgMult":1.05}},"desc":"Now you can see who you're apologizing to."},
  {"id":"mod_speed_loaders","name":"Speed Loaders","age":4,"branch":"arms","cost":{"gold":1500},"years":6,"requires":["mod_smokeless_powder"],"effect":{"upgrades":{"reloadMult":0.8}},"desc":"Reloading, but with urgency."},
  {"id":"mod_frag_grenades","name":"Fragmentation Grenades","age":4,"branch":"arms","cost":{"gold":1800},"years":6,"requires":["mod_smokeless_powder"],"effect":{"grenadeCapBonus":2,"grenadeRadiusMult":1.2},"desc":"A sincere apology, in every direction."},
  {"id":"mod_scopes","name":"Telescopic Sights","age":4,"branch":"arms","cost":{"gold":2200},"years":6,"requires":["mod_speed_loaders"],"effect":{"adsZoom":0.85,"headshotMult":2.0},"desc":"See your problems up close. From far away."},
  {"id":"mod_kevlar","name":"Body Armor","age":4,"branch":"arms","cost":{"gold":3000},"years":6,"requires":["mod_plastics","mod_speed_loaders"],"effect":{"upgrades":{"armor":10,"poiseBonus":20}},"desc":"Bulletproof vest over a bulletproof chassis. Twice the polite."},
  {"id":"mod_field_medicine","name":"Coffee Break Policy","age":4,"branch":"arms","cost":{"gold":2000},"years":6,"requires":[],"effect":{"upgrades":{"flaskBonus":1,"healMult":1.25}},"desc":"Mandatory 15-second breaks. Heals bullet wounds, legally."},
  {"id":"mod_radio","name":"Radio","age":4,"branch":"media","cost":{"gold":1000},"years":6,"requires":[],"effect":{"heatDecayMult":1.15},"desc":"Talk to thousands of people at once. None of them can interrupt."},
  {"id":"mod_car_phone","name":"Car Phone","age":4,"branch":"media","cost":{"gold":1200},"years":6,"requires":["mod_radio","mod_combustion"],"effect":{"getawayAnywhere":true,"getawayArriveSec":2},"desc":"Heavy as a brick. Classy as a brick."},
  {"id":"mod_television","name":"Television","age":4,"branch":"media","cost":{"gold":2500},"years":6,"requires":["mod_radio"],"effect":{"unlock":["media_spin"]},"desc":"Radio, but you can see the bad news."},
  {"id":"mod_focus_groups","name":"Focus Groups","age":4,"branch":"media","cost":{"gold":2000},"years":6,"requires":["mod_television"],"effect":{"noPaparazzi":true,"politeSuspicionMult":0.7},"desc":"Twelve strangers agree: the robot is lovely."},
  {"id":"mod_advertising","name":"Advertising","age":4,"branch":"media","cost":{"gold":3000},"years":6,"requires":["mod_television"],"effect":{"crimeGoldMult":1.15},"desc":"Helpful Industries: You've Already Been Robbed, So Why Not Relax?"},
  {"id":"mod_spin_doctors","name":"Spin Doctors","age":4,"branch":"media","cost":{"gold":3500},"years":6,"requires":["mod_advertising"],"effect":{"crimeHeatMult":0.8},"desc":"It wasn't a heist. It was a surprise audit."},
  {"id":"mod_liquid_fuel","name":"Liquid Fuel","age":4,"branch":"science","cost":{"gold":2500,"oil":10},"years":6,"requires":["mod_refining"],"required":true,"effect":{"unlock":["shop:rocket_parts"]},"desc":"Like regular fuel, but more dramatic about it."},
  {"id":"mod_rocketry_basics","name":"Rocketry Basics","age":4,"branch":"science","cost":{"gold":4000,"oil":20},"requires":["mod_liquid_fuel"],"requiresFlags":["mod_wrench_rescued","boss_general_tantrum","story_age4_ready"],"requiresBuildings":["rocket_garage"],"required":true,"years":18,"mapsTo":"t4_cap","effect":{"ageAdvanceKey":true},"desc":"Step one: point it at the sky. Step two: we'll see."},
  {"id":"mod_computing","name":"Room-Sized Computer","age":4,"branch":"science","cost":{"gold":3000},"years":6,"requires":["mod_radio","mod_plastics"],"effect":{"techCostMult":0.95,"mailroomBestPayout":true},"desc":"It can add two numbers in under a minute. Hugh is so proud."},
  {"id":"mod_transistor","name":"Transistor","age":4,"branch":"science","cost":{"gold":4000},"years":6,"requires":["mod_computing"],"effect":{"nextAgeStart":{"silicon":5}},"desc":"The computer, but small. Like a pocket grandpa."},
  {"id":"mod_atomic_kettle","name":"Atomic Teakettle","age":4,"branch":"science","cost":{"gold":6000,"oil":20},"years":6,"requires":["mod_transistor","mod_refining"],"effect":{"lairGoldPerMin":60},"desc":"Infinite tea. Infinite power. Mild glow."}
]
```

### 17.2 Lair buildings

```json
[
  {"id":"motor_pool","name":"Motor Pool","plot":"build_1","cost":{"gold":1500},"requires":{"tech":["mod_combustion"]},"effect":{"carFastTravel":true}},
  {"id":"broadcast_studio","name":"Broadcast Studio","plot":"build_2","cost":{"gold":3000},"requires":{"missions":["mod_signal_interference"]},"effect":{"mediaSpin":true,"pirateBroadcastMult":1.5}},
  {"id":"firing_range","name":"Firing Range","plot":"build_3","cost":{"gold":1200},"requires":{},"effect":{"activeReloadWindowMs":40}},
  {"id":"refinery_annex","name":"Refinery Annex","plot":"build_4","cost":{"gold":2000,"oil":10},"requires":{"missions":["mod_oil_change"],"tech":["mod_refining"]},"required":true,"effect":{"oilPerMin":0.33}},
  {"id":"accounting_floor","name":"Accounting Floor","plot":"build_5","cost":{"gold":2000},"requires":{"missions":["mod_velvet_ultimatum"]},"effect":{"crimeGoldMult":1.1}},
  {"id":"mailroom","name":"Mailroom","plot":"build_6","cost":{"gold":800},"requires":{},"effect":{"crimeBoard":true}},
  {"id":"rocket_garage","name":"Rocket Garage","plot":"build_7","cost":{"gold":3000,"oil":15},"requires":{"missions":["mod_martial_lawn"]},"required":true,"effect":{"unlock":["mod_rocketry_basics"]}},
  {"id":"panic_room","name":"Penthouse Panic Room","plot":"build_8","cost":{"gold":3500},"requires":{},"effect":{"upgrades":{"flaskBonus":1,"hpBonus":15}}}
]
```

### 17.3 Enemies

```json
[
  {"id":"cop","name":"Beat Cop","age":4,"guard":true,"canon":true,"hp":70,"poise":40,"speed":120,"dmgKind":"bullet","attacks":[{"id":"volley","dmg":14,"shots":3,"tell":0.6}],"traits":["usesCover","radioBackup"],"loot":{"gold":[20,45],"ammoChance":0.6}},
  {"id":"mobster","name":"Syndicate Torpedo","age":4,"canon":true,"hp":85,"poise":45,"speed":130,"dmgKind":"bullet","attacks":[{"id":"spray","dmg":7,"shots":10,"coneDeg":25,"duration":1.2,"tell":0.7,"reloadAfter":2.0}],"traits":["strafes","pairs"],"loot":{"gold":[40,90],"ammoChance":0.6}},
  {"id":"riot_shield","name":"Riot Line Officer","age":4,"canon":true,"hp":120,"poise":90,"speed":95,"turnRate":1.2,"shield":{"arcDeg":140,"hp":120,"breakBy":["explosion"]},"backMult":1.5,"attacks":[{"id":"bash","dmg":22,"knock":300,"tell":0.8},{"id":"pistol","dmg":12,"tell":0.5}],"loot":{"gold":[30,60]}},
  {"id":"drone","name":"Surveillance Drone","age":4,"canon":true,"hp":40,"poise":10,"speed":180,"flying":true,"attacks":[{"id":"strafe","dmg":8,"shots":4,"tell":0.9}],"traits":["spotlightTag"],"loot":{"gold":[10,25]}},
  {"id":"rifleman","name":"Grand Army Private","age":4,"canon":false,"hp":90,"poise":50,"speed":115,"attacks":[{"id":"aimed_shot","dmg":26,"tell":1.0},{"id":"grenade","dmg":35,"r":80,"tell":1.0,"fireteamOnly":true}],"traits":["usesCover","fireteam3"],"loot":{"gold":[35,70],"oilChance":0.15,"ammoChance":0.6}},
  {"id":"sniper","name":"Derrick Sniper","age":4,"canon":false,"hp":60,"poise":30,"speed":0,"attacks":[{"id":"snipe","dmg":55,"range":900,"tell":1.2,"holdBeat":0.25}],"traits":["perched","losResetsTell"],"loot":{"gold":[50,80]}},
  {"id":"cultist","name":"Welcome Committee Member","age":4,"canon":false,"hp":45,"poise":20,"speed":150,"attacks":[{"id":"antenna_rush","dmg":14,"tell":0.4},{"id":"welcome_basket","dmg":30,"r":70,"tell":0.9,"chance":0.3}],"traits":["swarm4to8"],"loot":{"gold":[8,20]}},
  {"id":"getaway_car","name":"Syndicate Sedan","age":4,"canon":false,"hp":160,"vehicle":true,"speed":260,"attacks":[{"id":"ram","dmg":30,"tell":0.6},{"id":"window_spray","dmg":7,"shots":8,"tell":0.7}],"weakPoints":{"driver":2.0,"tires":{"hits":3,"effect":"spinout"}},"loot":{"gold":[80,150]}},
  {"id":"paparazzi","name":"Paparazzo","age":4,"canon":false,"team":"neutral","hp":20,"poise":5,"speed":140,"attacks":[{"id":"flash","blind":0.8,"heat":3,"tell":0.6}],"onHurtHeat":10,"loot":{}},
  {"id":"ledger","name":"Mr. Ledger","age":4,"canon":false,"miniboss":true,"hp":900,"poise":150,"attacks":[{"id":"audit","dmg":7,"bursts":3,"tell":0.8},{"id":"compound_interest","dmgRampPer10s":0.1,"tell":1.0},{"id":"write_off","grenades":2,"dmg":35,"tell":1.2,"belowHp":0.5}],"loot":{"weapon":"smg","gold":600}},
  {"id":"dragon_elder_modern","name":"Old Smokestack","age":4,"canon":false,"miniboss":true,"hp":2400,"poise":400,"attacks":[{"id":"flame_sweep","kind":"fire","dmg":30,"tell":1.0},{"id":"oil_fire_trail","kind":"fire","dps":12},{"id":"wing_gust","knock":450,"tell":0.8}],"loot":{"gold":2500,"oil":20}}
]
```

### 17.4 Boss: `general_tantrum`

```json
{
  "id":"general_tantrum","name":"General Tantrum","title":"Commander of the Grand Army, Owner of the Oil, Thrower of Hats",
  "age":4,"hp":3200,"arenaTiles":[18,18],"camZoom":0.8,
  "armor":{"front":0.6,"side":0.2,"rearGrilleMult":1.6,"hatchMult":2.0},
  "resist":{"bullet":0.8,"explosion":1.3},
  "temper":{"max":100,"onDodged":6,"onWeakPointHit":10,"onTreadBreak":15,"onHitPlayer":-8,"phase3Mult":1.5,"exhaustedSec":5,"ripostePctHp":0.08},
  "phases":[
    {"id":"parade_rest","from":1.0,"to":0.65,"turretTurn":1.0,"moves":[
      {"id":"main_cannon","tell":1.0,"dmg":45,"r":110,"cooldown":3.0},
      {"id":"coax_sweep","tell":0.9,"arcDeg":90,"dmgPerBullet":6,"bullets":15},
      {"id":"parade_march","tell":0.8,"tiles":6,"dmg":40,"knockdown":true,"recover":1.5},
      {"id":"megaphone","tell":1.2,"spawn":["cop","rifleman"],"count":2,"maxAlive":4,"interruptTemper":20},
      {"id":"hat_toss","tell":0.6,"dmg":15,"stun":0.5,"skipIfFlag":"mod_side_hatpicker_done"}]},
    {"id":"throwing_a_fit","from":0.65,"to":0.30,"turretTurn":1.6,"moves":[
      {"id":"double_cannon","tell":0.8,"followup":0.6,"dmg":45,"r":110},
      {"id":"smoke_screen","tell":0.6,"coverage":0.4,"duration":8},
      {"id":"medal_shrapnel","tell":0.7,"projectiles":7,"dmg":10},
      {"id":"mortar_grid","tell":1.0,"grid":[3,3],"rowDelay":0.4,"dmg":30},
      {"id":"drone_wing","tell":1.0,"spawn":"drone","count":2,"maxAlive":2}]},
    {"id":"meltdown","from":0.30,"to":0.0,"moves":[
      {"id":"pivot_spin","tell":0.6,"turnRate":1.2},
      {"id":"rocket_jump","tell":1.2,"r":160,"dmg":50,"vulnerableSec":2.0},
      {"id":"big_red_button","atHp":0.15,"once":true,"tell":2.0,"exhaustedSec":6}]}
  ],
  "tantrum":{"tell":2.0,"spiralDeg":720,"mortars":3,"mortarTell":1.0,"dmgPerBullet":6,"mortarDmg":30},
  "loot":{"gold":5000,"oil":40,"flags":["mod_launch_permits","mod_tantrum_hired"]}
}
```

### 17.5 Crimes

```json
[
  {"id":"mod_bank_job","name":"The Unscheduled Withdrawal","age":4,"region":"metroburg","anchor":"crime_1","type":"heist","unlock":"mod_incorporation","approaches":["loud","polite","tunnel"],"timeLimitSec":240,"reward":{"gold":2200},"approachMult":{"loud":1.0,"polite":1.0,"tunnel":0.85},"heat":{"loud":40,"polite":20,"tunnel":30},"cooldownSec":480,"enemies":["cop","riot_shield","drone"]},
  {"id":"mod_protection_racket","name":"Customer Retention","age":4,"region":"metroburg","anchor":"crime_2","type":"racket","unlock":"mod_incorporation","shops":5,"timeLimitSec":180,"reward":{"gold":900},"rewardAfterFlag":{"mod_syndicate_merged":1170},"heat":15,"cooldownSec":300,"enemies":["mobster"]},
  {"id":"mod_bootleg_run","name":"Fizz Runner","age":4,"region":"metroburg","anchor":"crime_3","type":"smuggling","unlock":"mod_fizz_runners","crates":3,"drops":2,"timeLimitSec":180,"reward":{"gold":1100},"crateLossPerDamage":0.25,"heat":20,"cooldownSec":300,"enemies":["getaway_car","mobster"]},
  {"id":"mod_pirate_broadcast","name":"Unsolicited Programming","age":4,"region":"metroburg","anchor":"crime_4","type":"hold","unlock":"mod_welcome_committee","holdSec":180,"radiusTiles":3,"reward":{"gold":1000},"studioMult":1.5,"studioHeatRefund":10,"heat":25,"cooldownSec":360,"enemies":["cultist","drone","rifleman"]},
  {"id":"mod_oil_siphon","name":"Unauthorized Oil Change","age":4,"region":"metroburg","anchor":"crime_5","type":"stealth_defend","unlock":"mod_oil_change","defendSec":90,"siphonHp":200,"reward":{"gold":400,"oil":12},"spottedMult":0.6,"heat":30,"cooldownSec":420,"enemies":["rifleman","sniper","drone"]},
  {"id":"mod_armored_car","name":"Rolling Deposit","age":4,"region":"metroburg","anchor":"crime_6","type":"ambush","unlock":"mod_incorporation","timeLimitSec":180,"crackSec":8,"reward":{"gold":1600},"act3Mult":1.5,"heat":35,"cooldownSec":420,"enemies":["cop","riot_shield"]},
  {"id":"mod_street_meter","name":"Parking Meter Liberation","age":4,"type":"street","holdSec":2,"reward":{"gold":[15,40]},"heat":3},
  {"id":"mod_street_mugging_mob","name":"Reverse Mugging","age":4,"type":"street","reward":{"gold":120},"heat":0},
  {"id":"mod_street_joyride","name":"Test Drive","age":4,"type":"street","holdSec":1.5,"reward":{"carSec":180},"heat":8}
]
```

### 17.6 Missions

```json
[
  {"id":"mod_incorporation","name":"Incorporation Day","act":1,"critical":true,"requires":[],"anchor":"lair","reward":{"gold":300,"weapons":["rifle"],"items":{"grenade":3}},"teaches":["ads","active_reload","cover","grenade"]},
  {"id":"mod_fizz_runners","name":"Fizz Runners","act":1,"critical":false,"requires":["mod_incorporation"],"anchor":"crime_3","reward":{"gold":600},"unlocks":["mod_bootleg_run"]},
  {"id":"mod_nana","name":"Nana Needs a Ride","act":1,"critical":false,"requires":["mod_incorporation"],"anchor":"npc_2","reward":{"service":"nana_throttle"},"setsFlags":["mod_nana_met"],"teaches":["driving"]},
  {"id":"mod_velvet_ultimatum","name":"The Velvet Ultimatum","act":1,"critical":true,"requires":["mod_incorporation"],"anchor":"npc_4","boss":"ledger","reward":{"gold":1200,"weapons":["smg"]},"setsFlags":["mod_syndicate_merged","mod_act2"]},
  {"id":"mod_signal_interference","name":"Signal Interference","act":2,"critical":false,"requires":["mod_velvet_ultimatum"],"anchor":"npc_1","reward":{"gold":800,"tapes":[1]},"unlocks":["build:broadcast_studio"]},
  {"id":"mod_ratings_week","name":"Ratings Week","act":2,"critical":false,"requires":["mod_velvet_ultimatum"],"anchor":"npc_1","reward":{"gold":2000,"crew":"dot"},"unlocks":["media_spin"],"setsFlags":["mod_owns_mbc"]},
  {"id":"mod_welcome_committee","name":"The Welcome Committee","act":2,"critical":false,"requires":["mod_signal_interference"],"anchor":"camp_4","reward":{"gold":900,"tapes":[4]},"unlocks":["mod_pirate_broadcast"]},
  {"id":"mod_oil_change","name":"Oil Change","act":2,"critical":true,"requires":["mod_velvet_ultimatum"],"anchor":"npc_6","reward":{"oil":30},"unlocks":["mod_oil_siphon","build:refinery_annex"]},
  {"id":"mod_martial_lawn","name":"Martial Lawn","act":3,"critical":true,"requires":["mod_oil_change"],"anchor":"crime_6","reward":{"gold":1500},"setsFlags":["mod_wrench_rescued","mod_act3"],"unlocks":["build:rocket_garage"]},
  {"id":"mod_hearts_and_minds","name":"Hearts and Minds","act":3,"critical":false,"requires":["mod_martial_lawn"],"anchor":"npc_1","reward":{"gold":2000},"setsFlags":["modern_swarm_public"]},
  {"id":"mod_fort_grumble","name":"Fort Grumble","act":3,"critical":true,"requires":["mod_martial_lawn"],"anchor":"boss_gate","reward":{},"setsFlags":["mod_boss_gate_open","story_age4_ready"]},
  {"id":"mod_general_tantrum","name":"The Big Tantrum","act":3,"critical":true,"requires":["mod_fort_grumble"],"anchor":"boss_arena","boss":"general_tantrum","reward":{"gold":5000,"oil":40},"setsFlags":["mod_launch_permits","mod_tantrum_hired","modern_swarm_public","mod_rival_seen"]}
]
```

### 17.7 Crew and services

```json
{"crew":{"id":"dot","canon":true,"recruitMission":"mod_ratings_week",
  "abilities":[
    {"id":"reroute","type":"active","minHeat":20,"heat":-30,"cooldownSec":180},
    {"id":"crossed_wires","type":"combat","usesPerRest":1,"radius":400,"droneTeamSwapSec":10,"copStunSec":1.5,"tell":0.5}]},
 "services":[
  {"id":"nana_throttle","name":"Nana Throttle","optional":true,"metIn":"mod_nana",
   "abilities":[
     {"id":"getaway","heat":-15,"arriveSec":4,"cooldownSec":180,"cooldownAfterBingo":135,"fastTravel":true},
     {"id":"drive_by","unlockMission":"mod_side_bingo","dmg":45,"poise":60,"width":60,"tell":0.8,"usesPerRest":1,"outdoorsOnly":true}],
   "barks":["Floor it or fold it, sugar.","In my day we robbed banks uphill, both ways.","That's not a crime, that's a Tuesday.","You look like a dented teakettle. Get in."]}]}
```

---

*End of Age 5 design. Owner of this doc: the Modern age design thread. The code lives with the main build thread; this file only proposes.*
