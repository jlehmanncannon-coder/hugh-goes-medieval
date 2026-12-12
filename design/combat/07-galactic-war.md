# Age 7 combat: The Galactic Campaign

**Status:** design spec, ready to build. **Owner of the code:** the combat, enemy and boss builders (see `CONTRACTS.md`). **Supersedes** the combat section of `design/ages/07-galactic-war.md`; everything else there (story, planets, factions, missions) stays canonical, Faction, planet and Overmind details here match that doc (factions `ascendancy`, `loudfolk`, `exquisite`, `accord`; planets per its §2.4 and §4; Overmind per its §9.4).

**Prototype:** `design/combat/prototypes/07-galactic-war.html`. Open it in a browser, no build step. It covers the Reactor heat loop, Vent Burst, Thruster Dash with perfect-dash, the Anachronism Chain, and a 400-drone Swarm Tide on canvas with a spatial hash and flow field. Use it to tune the numbers below.

---

## 1. The pitch in one breath

Six ages taught Hugh to fight with a club, a lance, a rapier, a revolver, a grenade and a jetpack. In the Galactic Campaign he finally gets power armor, and the Swarm finally gets to see all of it at once.

Age 7 is the **payoff age**. Three new systems sit on top of the shared combat grammar (stamina-style resource, i-frame evade, light/heavy, block/parry, lock-on, poise and stagger, hit-stop, telegraphed bosses):

| System | What it is | Why it's fun |
|---|---|---|
| **Reactor** | Heat replaces stamina. Everything you do heats the armor. Above 75% you're in **Redline** (more damage, chip self-damage). Press Vent to dump heat as a shockwave. | A push-your-luck rhythm: ride the Redline for damage, then vent *into* a crowd at the perfect moment. Turns resource management into an attack. |
| **Anachronism Chain** | Hits from different eras (weapons and Era Echo techniques from earlier ages) build a chain up to 7. At 7 you unlock the super, **A Brief History of Violence**. | Every skill from the whole game matters again. Rewards variety, not mashing. Funny: plasma cannon into a peasant's club into a rapier feint. |
| **Swarm Tide** | Hundreds of light drones that flow around the arena as one organism, steered by a few elite Synapse nodes. Kill a node and the tide goes Feral. | Horde combat with a target-priority puzzle: cut the brain first, then mow. Kills refill your shield, so aggression is safety. |

The finale boss, the **Swarm Overmind**, tests all three: it floods the arena with the Tide (phase 1), replays Swarm-meat copies of the six earlier bosses that are weak to their own era's technique (phase 2), and duels Hugh while attacking his Reactor directly (phase 3).

### Design pillars
1. **Same grammar, louder sentences.** A player who mastered Ages 1–6 already knows how to play Age 7. Dodge is still the dodge button, parry is still the parry. Only the resource and the scale change.
2. **Mastery over mashing.** Max damage needs chain variety, heat discipline and target priority. A masher survives on Courtesy difficulty and gets a C rank.
3. **Readable at 400 enemies.** Every lethal threat has a tell that reads even through the crowd: elites glow, artillery draws circles, boss attacks own a color.
4. **Performance first.** The horde is data, not objects. 60 fps at 400 drones + 24 elites on a mid laptop (budget in §7).

---

## 2. Controls (no new actions needed)

Uses only the input actions in `CONTRACTS.md`. Age 7 rebinds what two of them mean while Hugh is in power armor.

| Action | Default | Age 7 meaning |
|---|---|---|
| `light` | LMB | Light attack / fire weapon |
| `heavy` | K, Shift+LMB, hold-LMB | Heavy, chargeable |
| `block` | RMB / L | Energy shield. Press = parry window. **Hold + light/heavy/dodge = Era Echo chords** |
| `dodge` | Space | **Thruster Dash** |
| `reload` | R | **Vent Burst** (energy weapons have no magazines in power armor; R would be dead otherwise) |
| `swap`, `weapon1..4` | X, 1–4 | Weapon quick slots, as every age |
| `heal` | Q | Nanite flask (same flask system as other ages) |
| `lock` | Tab / MMB | Lock-on. In a Tide, lock cycles **elites only** (drones are never lock targets) |
| `sprint` | Shift | Boost-run, +6 heat/s |

**Era Echo chords** (hold `block`, then press):
- `block`+`light` = Echo slot A
- `block`+`heavy` = Echo slot B
- `block`+`dodge` = Echo slot C
- `block`+`light`+`heavy` together, at Chain 7 = **A Brief History of Violence**

Parry still happens on the *press* of `block` (0.15 s window). A chord is any light/heavy/dodge pressed while `block` has been held ≥ 0.05 s, so a parry and a chord never collide: you parry, keep holding, then chord. That parry-into-Echo flow is intentional and feels great (see §4.3).

Gamepad: RB block, X light, Y heavy, A dash, B vent. Chords are RB+X/Y/A.

---

## 3. The Reactor (heat replaces stamina)

The armor's reactor runs hot. Heat is a 0–100 meter on the HUD where the stamina bar was (the HUD keeps reading `player.stamina`/`maxStamina`; combat stores `stamina = maxStamina - heat` so nothing in the HUD changes. The bar is tinted by zone instead).

### 3.1 Zones

| Zone | Heat | Effect | HUD |
|---|---|---|---|
| Cool | 0–49 | Normal | teal |
| Warm | 50–74 | +8% damage | gold |
| **Redline** | 75–99 | **+25% damage, +20% poise damage, attack speed +10%**. Hull loses 3 HP/s (armor cooking you). Vent Burst becomes *Overvent* | red, pulsing, steam particles off Hugh |
| **Overheat** | hits 100 | Forced emergency vent: 1.1 s lockout (can still move at 50% speed, cannot attack, dash or block), heat drops to 40. You take +25% damage while locked | white flash, alarm sfx `crime_alarm` pitched up |

### 3.2 Heat sources and sinks

| Source | Heat |
|---|---|
| Light attack | +6 |
| Heavy (uncharged / full charge) | +12 / +22 |
| Thruster Dash | +14 |
| Sprint | +6/s |
| Blocking a hit | +40% of the blocked damage as heat (shield pool takes the rest, §3.4) |
| Firing energy weapons | per weapon, see §5.2 |
| Era Echo | per echo, see §4.2 |
| Being hit by Overmind's *Reactor Spike* | +40 |
| Planet Cinder ambient | +2/s |

| Sink | Heat |
|---|---|
| Passive cooling | −22/s after 0.6 s without a heat action (−8/s during the 0.6 s) |
| Perfect dash | −20 instantly |
| Perfect parry | −15 instantly |
| Vent Burst | sets heat to 0 |

**Why this works:** In Ages 1–6, running out of stamina means "stop and wait". In Age 7 running hot means "you're strong now, but you're on a clock". Good players hover at 75–95% and vent at the exact moment a crowd closes in, so the cooldown is *also* their best crowd-clear. Bad players overheat in the middle of a Tide and learn fast.

### 3.3 Vent Burst (R)

- **Startup** 0.12 s (armor plates flare open, steam), **active** 0.10 s, **recovery** 0.30 s. Hugh is **not** invulnerable during startup but has hyper-armor (cannot be staggered).
- Radius and damage scale with the heat dumped: `r = 60 + heat * 1.4` px (max 200), `dmg = heat * 0.9` (max 90), `poise = heat * 0.8`, `knock = 220 + heat * 3`. Kind `fire`.
- **Overvent** (vent from Redline): also **sheds all latched drones**, briefly reveals cloaked stalkers in radius × 1.5 for 3 s, and makes the next attack within 1 s a guaranteed crit. Counts as an Age-7 link in the Anachronism Chain.
- Venting at < 20 heat does a tiny 60 px puff (5 dmg). Spamming it is useless, by design.
- Cooldown: none. Heat is the cooldown.

### 3.4 Hull and Shield

Power armor adds a second health layer. HUD shows `hp/maxHp` as Hull; combat draws the Shield as a cyan segment over the hp bar (art/HUD request listed in §12).

| | Value |
|---|---|
| Hull (`maxHp`) | 300 base (+ `upgrades.hpBonus`) |
| Shield | 120. Absorbs damage before Hull. Regenerates 30/s after 3 s without taking damage |
| **Harvest** | Every drone killed restores 1 Shield. Elites restore 8. Riposte kills restore 25 |
| Blocking | Blocked hits drain Shield instead of stamina: `shield -= dmg * 0.6`, `heat += dmg * 0.4`. With Shield empty, block breaks (guard-break stagger 0.8 s) |
| Poise (player) | 80 in armor (Hugh is a tank now). Drones deal 0 poise damage; elites and bosses do |

Harvest is the second half of the horde loop: **kills are healing**. Standing still in a Tide is death. Wading in with a heavy sweep is safe.

---

## 4. The Anachronism Chain

### 4.1 Rules

- Every weapon and every Era Echo has an **era** (0–6). Weapon defs already carry `age`; use that.
- When you **hit** something (any damage, drone or elite) with an era different from the **last link**, the chain gains a link. Same era as the last link refreshes the timer but adds nothing.
- Chain **tier** = number of *distinct* eras in the current chain (1–7). So `blade → club → blade → rapier` is tier 3, not 4.
- The chain **drops** if 2.5 s pass with no hit, or when Hugh takes Hull damage (Shield hits don't break it).
- Each tier gives: **+6% damage, −4% heat generated, +0.25 s chain timer**. Tier 7 = +42% damage, −28% heat, 4.25 s timer.
- At **tier 7**, the HUD's chain dial lights all seven era icons and `block+light+heavy` fires **A Brief History of Violence**. Using it resets the chain to 0.

### 4.2 Era Echoes (the remix)

Hugh's memory archive holds one signature technique from each earlier age. Echoes are unlocked by defeating that age's boss (flag `boss_<id>`), and equipped in **three chord slots** at any outlet/checkpoint (UI: a dial in the tech screen, or a small modal from the outlet; economy/UI builder's call).

> **Sync note:** each Echo is meant to be the Age-7 "greatest hit" of that age's own combat signature. The six other combat threads are designing those signatures in parallel. The moves below are built from the canon weapon tiers and bosses. When the age docs land, keep each Echo's **role** (listed in the Role column) and reskin its look and name to match that age's mechanic.

| Era | Echo (working name) | Role | Input feel | Startup / active / recovery (s) | Heat | Dmg | Poise | Notes |
|---|---|---|---|---|---|---|---|---|
| 0 Muck | **Ditch Haymaker** | Crowd control | Hugh pulls a club out of nowhere and overheads the ground | 0.28 / 0.10 / 0.40 | +16 | 70 | 50 | Arc 360°, r 110. Leaves a **mud field** (r 120, 4 s) that slows enemies 50% and drones 70% |
| 1 Feudal | **Siege Charge** | Gap close, pin | Shield-first lance rush, 280 px | 0.12 / 0.45 / 0.35 | +18 | 55 (+60 wall-splat) | 70 | Frontal block during dash (90° arc). Carries enemies; slamming one into a wall = wall-splat stagger 1.2 s |
| 2 Renaissance | **Maestro's Feint** | Counter | A theatrical fake jab, then hold a pose | 0.08 / 0.45 window / 0.55 whiff | +8 | 120 riposte | 100 | If any melee hit or projectile touches Hugh in the 0.45 s window: auto-counter, dodges it, ripostes (`riposteMult` 2.5, counts as a parry). Whiffs are punishable |
| 3 Industrial | **Six-Shot Fan** | Burst | Hugh fans a six-gun from the hip | 0.10 / 0.36 (6 shots) / 0.25 | +14 | 6 × 18 | 6 × 6 | 90° cone, range 360. Each pellet that hits refreshes the chain timer. Great for chain-building on drones |
| 4 Modern | **Danger Close** | Area denial | Hugh throws a smoke marker forward, salutes | 0.20 / 1.20 delay / 0.20 | +20 | 5 × 60 | 5 × 40 | Five explosions walk along a 300 px line, 0.15 s apart, starting 1.2 s after the throw. Hugh is immune to his own strikes. Telegraphed to the player as a red dashed line |
| 5 Space | **Booster Stomp** | Escape + AoE | Jetpack hop to a point up to 220 px away | 0.06 / 0.55 airborne / 0.20 | +22 | 80 landing | 60 | Airborne (z) = immune to ground attacks, drones and puddles. Lands with a shockwave r 130. Can redirect mid-air with move input |

Weapons give the Age 6 and Age 7 links (`energy_blade`, `laser_rifle`, `plasma_cannon` and the faction weapons are era 6; `laser_pistol`, `jetpack`-era weapons are 5, and so on). **Old weapons stay viable in power armor:** any weapon from an earlier age gets the *Archive Mastery* multiplier `1 + 0.35 × (6 − weapon.age)` × 0.5 on damage while Hugh wears power armor, so a `club` hits about as hard as an `energy_blade` light. Comedy and viability at once: Hugh in 23rd-century armor, beating a hive warrior with a rusty sword, because it's chain-efficient.

Vent Burst counts as an era-6 link when it hits.

### 4.3 A Brief History of Violence (tier-7 super)

- Input `block+light+heavy` at tier 7. Hyper-armor and invulnerable for the whole move (2.4 s). Game slow-mo 0.5 for the first 0.3 s, letterbox bars slide in.
- Hugh performs one beat of each era in order, each a separate hit on everything in r 220 around him (or around the lock target if one is set):
  1. club bonk (40), 2. lance thrust (40), 3. rapier flourish (40), 4. six-gun fan (40), 5. grenade (60, explosion), 6. booster stomp (60), 7. plasma blade circle (120).
  Total 400 per target, poise 300 total, always staggers non-boss elites. Against bosses: 400 damage, 150 poise.
- A caption ticks through the eras at the top of the screen: "1066… 1300… 1520…" with the year of each beat, ending on the current year.
- Hugh's line at the end, one of: *"That concludes our brief history. Questions?"*, *"Thank you for attending this historical reenactment."*, *"Please rate your experience of human progress."*
- Resets the chain. Realistic uptime: one per 40–70 s of good play.

### 4.4 Why the chain is the right remix
- The final age rewards everything the player learned instead of replacing it.
- It creates an active decision loop every few seconds: "I've hit with blade and fan; what's my third era?" That's the moment-to-moment depth Age 7 needs, because a horde fight can otherwise collapse into mashing.
- It has a natural skill ceiling (tier 7 in a busy fight is hard) and a natural floor (tiers 1–3 happen by accident).

---

## 5. Moveset, weapons and armor

All times are seconds at 60 fps; `startup / active / recovery`. "Cancel" = what can interrupt recovery.

### 5.1 Core moves in power armor

| Move | Startup | Active | Recovery | Heat | Notes |
|---|---|---|---|---|---|
| Walk | | | | 0 | 165 px/s |
| Boost-run (sprint) | | | | +6/s | 235 px/s. Hitting a drone at full speed knocks it away (shoulder check, 6 dmg) |
| **Thruster Dash** | 0.02 | 0.28 travel | 0.12 | +14 | 135 px. **i-frames 0.03–0.21** (0.18 s). Cancels attack recovery after the first 40% of recovery. Max 2 dashes back-to-back, then 0.35 s lockout |
| **Perfect dash** | | | | −20 | An enemy hit lands in the first 0.10 s of i-frames. Afterimage left behind, slow-mo 0.6 for 0.25 s, heat −20, next attack within 0.8 s is a crit (×1.5) |
| Parry | | 0.15 window from `block` press | 0.25 on whiff | +4 | Melee parry → attacker `riposteT` 1.2 s (boss 1.0). Projectile parry → `p.deflect()` toward lock target or aim. Perfect parry: heat −15, shield +10 |
| Block (held) | | | | see §3.4 | 70% move speed while held, 120° front arc |
| Riposte | 0.10 | 0.10 | 0.40 | 0 | Light or heavy on a target with `riposteT > 0`. `riposteMult` 3.0 in Age 7 |
| Heal (nanite flask) | 0.55 | | 0.25 | 0 | Restores 45% Hull. Interrupted if hit by anything with poise > 0. Drones' chip damage does not interrupt it |
| Vent Burst | 0.12 | 0.10 | 0.30 | → 0 | §3.3 |

### 5.2 Weapons (canon ids first, then proposed additions)

Damage numbers are base, before Reactor zone, chain, upgrades and resistances. "Pierce" = targets hit per shot. Energy weapons use heat, not magazines: `player.mag`/`reserve` show heat budget for the HUD as `mag = floor((100 - heat) / heatPerShot)`, `reserve = Infinity` (HUD shows ∞).

**Melee**

| id | Name | Light string (dmg, poise) | Light timing | Heavy (uncharged / full) | Heavy timing | Heat L/H | Special |
|---|---|---|---|---|---|---|---|
| `energy_blade` | Courtesy Saber | 34/12, 34/12, 48/22 (3-hit) | 0.10/0.08/0.22 each; 3rd 0.14/0.10/0.32 | 70/40 → 130/80 (charge 0.8 s, tier 2 at 0.4 s) | 0.28/0.12/0.38 | 6 / 12–22 | Arc 140°, r 70. 3rd light is a 220° sweep: the default drone mower |
| `gravity_hammer` | Polite Persuader | 60/35, 75/45 (2-hit) | 0.22/0.10/0.36 | 120/90 → 240/160 | 0.45/0.14/0.55 | 10 / 18–30 | Every hit pulls drones in r 140 toward the impact point first (0.15 s), then hits r 90. Full heavy: **Gravity Well** for 2 s that drags drones in and holds them, a setup for Vent or Danger Close |

**Ranged (energy)**

| id | Name | Fire mode | Dmg | Rate | Heat/shot | Range | Pierce | Notes |
|---|---|---|---|---|---|---|---|---|
| `laser_pistol` | (from Age 6) | semi | 22 | 5/s | 4 | 520 | 1 | Era 5 link |
| `laser_rifle` | Customer Feedback Beam | hold = continuous beam | 90/s | beam | 18/s | 600 | 3 | Beam ramps 60%→130% damage over 1.5 s of continuous hold on one target. Cuts drones like grass |
| `plasma_cannon` | The Strongly Worded Letter | charge shot (0.6 s, hold up to 1.5 s) | 140 → 320 | 1 per charge | 20 → 40 | 700 | ∞ | Projectile r 14→26, explodes r 90→150 on wall or elite. Kind `plasma`. Knock 400. 0.5 s recovery after firing |

**Throwable**

| id | Name | Dmg | Radius | Timing | Notes |
|---|---|---|---|---|---|
| `grenade` | Apology Grenade | 110 | 120 | 0.25 throw, 1.0 fuse | Carries 3 (refill at outlet or 1-in-40 drone drop). Era 4 link. Hugh says "Sorry in advance." |

**Faction weapons.** Factions and ids from `design/ages/07-galactic-war.md` §5. Granted by allying with each faction in the campaign (story/economy decide how). Proposed new `R.weapons` ids; combat builder registers them. Each has a mechanic the canon weapons don't.

| id (proposed) | Faction | Name | Mechanic | Numbers |
|---|---|---|---|---|
| `escalation_lance` | `ascendancy`, **Helpdesk Ascendancy** (Escalation Knights): humanity as a theocracy that worships Hugh | Escalation Lance | Melee polearm. Hold heavy to escalate the ticket through 3 support tiers (0.5 s each). Releasing on a tier beat (a 0.12 s gold flash) is a perfect release. Pierces in a line. Knight bark: "Your call has been escalated." | L 40/18 (2-hit, 0.12/0.10/0.30), H per verse 90/180/320 line r 240 w 40; perfect release ×1.3 and no heat; else heat 10/20/32 |
| `brasshorn_bellower` | `loudfolk`, **Loudfolk of Brasshorn**: walrus-sized brawlers whose tech only works if shouted at | Brasshorn Bellower | Megaphone blunderbuss firing sound-wave pellets that **ricochet** off walls once and **chain-jump** to a second drone within 80 px on kill. Hugh has to shout at it: each shot pops a caps-lock bark ("PLEASE FIRE!") | 8 pellets × 16, cone 40°, range 300, 1.4 shots/s, heat 12/shot. Ricochet keeps 70% damage |
| `hold_music_projector` | `ascendancy`, **Hold-Music Choir** | Hold-Music Projector | A cone of looping hold music the Swarm cannot stand. Little damage, but it **cuts the Synapse link**: drones in the cone go Feral for 4 s and may attack each other; stalkers are revealed; Swarm spit projectiles in the cone fizzle | 10 dmg/s, cone 50°, range 380, heat 14/s. Feral drones in the cone take +50% damage |

Not armed yet: `exquisite` (Lingering Exquisite) and `accord` (Dormant Accord). If they become allies, the natural fits are an ultra-thin duelist blade with a long parry window (`exquisite_filament`) and a deployable "clause" barrier that blocks projectiles in a line (`accord_clause_wall`). The Accord's clause walls and the Exquisite's near-invisible duelists can also appear as enemy variants using the stalker and carapace rules in §6.

### 5.3 Power armor sets

Swapped at the lair (economy/UI owns the menu; one armor per run of a mission). Stored as `G.state.player.armor7` *(proposed save field)*. Each changes the Reactor, so the armor choice is a build choice, not a stat stick.

| id | Name | Hull / Shield / Poise | Speed | Reactor quirk | Dash | Flavor |
|---|---|---|---|---|---|---|
| `armor_courtesy` | Mk I "Courtesy" | 300 / 120 / 80 | 1.00 | Baseline | Thruster Dash | Starter. Smells new |
| `armor_bulwark` | "Bulwark" | 400 / 160 / 140 | 0.85 | Cooling −18/s. Blocking costs 30% less Shield | **Skid**: shorter (100 px), but the whole dash has frontal block on top of i-frames | Hugh can hug people in this one. He tries |
| `armor_gale` | "Gale" | 220 / 90 / 50 | 1.15 | Cooling −28/s | **Blink chain**: up to 3 short blinks (90 px each, 0.10 s i-frames each, +9 heat each) | Leaves polite apology holograms where he was |
| `armor_forge` | "Forge" | 300 / 100 / 80 | 1.00 | Redline starts at **60**. Redline self-damage 2/s. Vent Burst leaves a fire field (r 100, 3 s, 20 dps) | Thruster Dash | For people who like it spicy. Ignites spore clouds on Verdigris |

Armor mods (3 slots, found in loot crates on planets; ids proposed): `mod_heat_sink` (+15% cooling), `mod_harvester` (+1 shield per drone kill), `mod_echo_capacitor` (chain timer +1 s), `mod_spam_filter` (perfect parries reflect projectiles at ×1.5), `mod_courtesy_protocol` (Overheat lockout 0.6 s instead of 1.1), `mod_redline_regulator` (no Redline self-damage, Redline bonus −10%).

---

## 6. The Swarm: castes and counters

The Swarm in combat has two layers:
- **Tide**: `swarm_drone`s, simulated as packed data by the Tide system (§7), not as Actor entities. Up to 400 alive.
- **Castes**: every other Swarm type is a normal `Actor` from the enemy builder. Up to ~24 alive.

All Swarm bleed purple goo (`bleed: 'goo'`). The Swarm's shared tell color is **acid green `#9dff3a`** for normal attacks and **red `#e0364c`** for unblockable ones. Boss uses **violet `#c05aff`** for psychic attacks. These three colors are reserved in this age; no other effect uses them.

### 6.1 Canon castes

| id | Role | HP / Poise / Armor | Speed | Attacks (tell → active) | Counter | Harvest |
|---|---|---|---|---|---|---|
| `swarm_drone` | Tide unit, biter | 12 / 0 / 0 | 150–190 (per-drone jitter) | **Leap-latch**: crouches 0.35 s (green flick), leaps 120 px. If it connects, it **latches** onto Hugh (drawn clinging) and gnaws | Any sweep kills it. Vent/dash sheds latches | 1 |
| `swarm_warrior` *(age guard)* | Melee brute, combos | 260 / 90 / 0.15 | 120, lunge 360 | **Mandible combo** 3 hits: 0.45 s green glow → hit (40), 0.25 → hit (40), **0.6 s delayed** → hit (55). **Seize** grab: 0.7 s red glow, lunge 200 px, 70 dmg + throws Hugh | Parry hits 1–2 for a riposte. Hit 3 is the classic delay trap: don't panic-roll. Dash *through* the red Seize | 8 |
| `swarm_spitter` | Artillery | 90 / 30 / 0 | 90, keeps 300–450 px away | **Acid lob**: rears 0.6 s, lobs 1–3 globs; each draws a green ground circle r 50 for 1.0 s before landing (45 dmg). Leaves puddle 4 s, 12 dps, heat +4/s while standing in it | Close the gap (Siege Charge, Booster Stomp). Puddles block drones too: use them | 8 |
| `swarm_brood` | Stationary spawner | 600 / ∞ / 0.3 | 0 | Every 6 s: maw opens (0.8 s green pulse), births 6 drones (cap 30 alive per brood). Maw stays open 1.2 s after birthing: **×2.5 damage** to the maw. Spits a short acid cone if Hugh is within 90 px (0.5 s tell, 30 dmg) | Hit during open-maw. Plasma cannon and Danger Close from range. Kill it and every drone it birthed goes Feral | 10 |
| `swarm_stalker` | Ambusher | 140 / 50 / 0 | 200 | Cloaked: 85% transparent shimmer, visible footstep dust puffs and a hum that gets louder (`sfx` loop). **Ambush slash**: decloaks 0.3 s (red outline) → 2-hit slash 50 + 50. Recloaks after 2 s | Perfect dash the decloak for a free crit. Overvent or Hold-Music reveals for 3 s. Revealed stalkers take ×1.5 | 8 |

### 6.2 Combat-only castes (proposed new `R.enemies` ids)

| id | Role | HP / Poise | Attacks | Counter |
|---|---|---|---|---|
| `swarm_synapse` | **Horde brain** | 180 / 40 | None directly. Floats 200 px behind the Tide, linked to drones by faint violet threads. While a Synapse is alive within 600 px, drones are **Synced**: they flank, surround and leap in coordinated waves of 6. Every 8 s: **Pulse** (0.8 s violet ring tell) buffs Synced drones +30% speed for 3 s | Priority target. Killing one turns every drone it linked **Feral** for 8 s: they mill, ignore Hugh 50% of the time, bump into each other, take +50% damage. The single most important horde skill in the age |
| `swarm_carapace` | Shield wall | 320 / 120, front armor 0.8 | Advances slowly behind a frontal shell (120° arc). **Shell ram**: 0.5 s green, dash 160 px, 45 dmg | Flank, or break the shell: gravity hammer full heavy, Siege Charge or a plasma full charge flips it on its back (3 s, takes ×2) |
| `swarm_leviathan` | Planet mini-boss (burrowing worm) | 2400 / 300 | **Breach**: ground cracks in a 3-circle line (1.0 s), erupts 90 dmg. **Sweep**: exposed body sweeps 270° (0.7 s red), 80 dmg. **Brood vomit**: births 12 drones | Its body is exposed for 4 s after Breach: that's the window. Uses `isBoss` HP bar but not a gating boss. One per planet before the final assault |

### 6.3 Drone behavior detail (Tide states)

| State | Behavior |
|---|---|
| **Synced** (Synapse nearby) | Follows flow field to a *ring slot* around Hugh (radius 90–140, 12 slots). Waits there until the Synapse calls a wave, then 6 leap at once from different angles. Readable: a clear "pause, then pounce" |
| **Unsynced** (no Synapse, no brood) | Follows flow field straight at Hugh, leaps when within 120 px with a 0.35 s crouch. Classic zombie rush |
| **Feral** | Random walk biased 30% toward Hugh; 25% chance per second to bite a neighbor drone (they kill each other a little). Take +50% damage. Leaps only if Hugh is within 60 px |
| **Latched** | Attached to Hugh at an angle. Each latched drone deals 3 dps to Shield (bypasses block), Hull only when Shield is 0. **Max 8 latched**, then further leapers bounce off. Hugh moves −5% speed per latched drone. Shed by Vent (all), dash (half, rounded up), heavy attacks (2), light attacks (1) |

Latching is the horde's damage model: **no per-drone hitboxes against Hugh**, just the latch count. It's readable (you see them on you), cheap to compute, and gives a clear "I'm getting buried, vent now" moment.

---

## 7. Horde tech: Swarm Tide in canvas

The contracts' entity system is built for ~150 entities. 400 drones as `Actor`s would blow the budget, so the Tide is a **system** (`R.systems` entry with id `swarm_tide`) that owns its drones as typed arrays and draws them itself. The prototype implements all of this.

### 7.1 Data layout

```js
// struct-of-arrays, preallocated, MAX = 512
const T = {
  n: 0,
  x: new Float32Array(MAX), y: new Float32Array(MAX),
  vx: new Float32Array(MAX), vy: new Float32Array(MAX),
  hp: new Float32Array(MAX), state: new Uint8Array(MAX),   // 0 free,1 sync,2 unsync,3 feral,4 crouch,5 leap,6 latched,7 dying
  t: new Float32Array(MAX), seed: new Float32Array(MAX),   // state timer, per-drone jitter
  owner: new Int16Array(MAX),                              // synapse/brood index, -1 none
  flash: new Float32Array(MAX), face: new Float32Array(MAX),
};
```
Dead drones are swapped with the last live one (O(1) remove).

### 7.2 Steering
- **Flow field** toward Hugh: BFS over tiles in a 32×32-tile window around the player, recomputed every 0.25 s (≈1000 cells, <0.2 ms). Each drone samples its tile's gradient. Handles walls and pits with zero per-drone pathfinding.
- **Separation** via a **spatial hash** (cell 32 px, rebuilt each frame as a counting-sort into one Int32Array): each drone checks only its 3×3 cells, max 8 neighbors.
- **Ring slots** for Synced state: target = player + 12 angular slots; drones claim the nearest free slot.
- Off-screen drones (outside camera + 200 px margin) update at 10 Hz with no separation.

### 7.3 Hit detection
- Player attacks still call `scene.hit(spec)` for Actors. The combat builder also calls `tide.hit(spec)`, which queries the spatial hash with the same `circle/arc/line` shapes and returns the kill count. **Integrator request:** add a hook so `scene.hit` calls every system's `hit?(spec, scene)` and merges results, so other modules (projectiles, explosions, Vent) hit drones for free. Until then, combat calls `R.systems.find(s=>s.id==='swarm_tide')?.hit(spec, scene)` directly.
- Projectiles: `Projectile` with `pierce` checks `tide.hitPoint(x, y, r)` each step.
- Drones never call `takeHit`: no float text per drone (aggregated, see 7.5), no per-hit fx beyond a pooled goo splat.

### 7.4 Rendering
- Each drone sprite (body + 2 leg frames × 8 facings + white hit-flash version) is drawn **once** into an offscreen atlas at load, in the house style (thick `#1b1426` outline, flat violet `#7a3ab8` with `#4a1f70` shade, big yellow eyes).
- Per frame: `drawImage(atlas, sx, sy, 28, 28, x-14, y-22, 28, 28)` per visible drone. 400 drawImages ≈ 0.6 ms on mid hardware.
- Shadows: one batched path of ellipses per frame, filled once.
- Goo splats go to `scene.decals` with a cap of 120 (oldest removed).

### 7.5 Feel at scale
- **No hit-stop per drone.** Per frame: `hitstop = min(0.06, 0.008 × dronesKilledThisFrame)`, plus normal hit-stop for elites. Mowing 8 drones with a sweep gives a satisfying 0.06 s crunch; killing one gives a tiny tick.
- **Kill counter**: a combo-style pop near Hugh, "TICKETS CLOSED ×37", that resets 2 s after the last kill. At 50, 100, 200: Hugh barks a line (see §10).
- Screen shake: `scene.shake(2 + min(8, kills × 0.5), 0.15)`.
- Pooled particles: max 300 Tide particles, oldest overwritten.

### 7.6 Budget (60 fps = 16.6 ms)

| Item | Budget at 400 drones + 24 elites |
|---|---|
| Tide update (steer, hash, states) | ≤ 1.5 ms |
| Flow field (amortized) | ≤ 0.2 ms |
| Tide draw | ≤ 1.0 ms |
| Elites, boss, projectiles (core) | ≤ 3 ms |
| Tiles, UI, particles | ≤ 4 ms |
| Headroom | ~7 ms |

**Quality scaler:** if the 1 s average frame time is > 18 ms, reduce `tideCap` by 50 (floor 150) and switch off-screen drones to 5 Hz. Restore when < 13 ms for 5 s. Wave scripts spawn against `tideCap`, so a slower machine sees a smaller but equally readable horde.

---

## 8. Planetary assaults

Each planet is a mission region (`planet_verdigris`, `planet_cinder`, `planet_hive`). Combat contributes three things.

### 8.1 Drop-pod insertion
- The mission opens in orbit: a 3 s aim phase with a reticle that drifts (comedy: Hugh's onboard voice reads the terms and conditions of orbital insertion).
- Impact: 160 dmg in r 130, kills all drones, staggers elites. Lands Hugh with 0 heat and full Shield. A good landing on a Synapse is an instant Feral wave.
- The pod becomes the mission's **outlet** (checkpoint) on that planet.

### 8.2 Objective types (combat-side rules)

| Type | Combat rule |
|---|---|
| **Uplink Hold** | Stand in an r 120 circle for 60–90 s cumulative while waves come. Progress pauses (doesn't decay) outside. The best place for Gravity Well + Vent combos |
| **Spire Breach** | Destroy 3–5 `swarm_brood` "spires" (×1.5 HP variant). Each kill sends its drones Feral, so order matters |
| **Synapse Hunt** | A big Tide with 4–6 Synapses behind it. Win by killing all Synapses before a 3-minute timer; drones are effectively infinite until then |
| **Escort the Ambassador** | An allied faction VIP walks a path; drones latch onto *them* (max 6) and you must shed them (Vent and Hold-Music work on allies' latches too). Ally has 600 HP and is not hit by Hugh's attacks |

### 8.3 Planet modifiers

| Planet | Modifier | Combat effect |
|---|---|---|
| `planet_verdigris` (garden colony) | **Brood creep** + spore clouds | Creep floor slows Hugh 20% and heals Swarm 5 hp/s; any fire burns it clear for 20 s. Drifting spore clouds r 150: inside, vision is limited to 120 px and the Tide is invisible except latched drones. Fire (Forge vent, Overvent, plasma) ignites a cloud: 30 dmg/s for 3 s to everything in it |
| `planet_cinder` (forge world) | **Ambient heat** + lava tide | +2 heat/s at all times. **Coolant vents** (props) reset heat to 0 if you stand on one 0.5 s. **Lava tide**: every 45 s the lava rises over the low ground for 10 s (6 s warning: the low tiles glow and a horn sounds), 40 dps, kills drones caught in it. Fight on the high ground or bait the Tide into the low ground |
| `planet_hive` (living world) | **Feed pulses** + acid pools | Every 30 s a feed pulse (3 s warning: the floor heaves) switches the arena to **zero-G for 6 s**: Hugh's dash goes 2× as far and drifts, drones float helplessly (can't leap or latch, take +25% damage), spitter globs go straight instead of arcing. Acid pools: 15 dps, +4 heat/s |

### 8.4 Difficulty curve across the age

| Mission (in order) | Peak Tide | Elites alive (max) | Synapses | New thing taught |
|---|---|---|---|---|
| A1 Armor shakedown (lair/orbit tutorial) | 40 | 2 | 0 | Reactor, Vent, dash |
| A2 Verdigris landing | 80 | 4 | 1 | Synapse → Feral, Harvest |
| A3 Verdigris spires | 120 | 6 | 1 | Brood timing, Danger Close |
| A4 Verdigris mini-boss (Brood Matriarch Pelt) | 60 + boss | 3 | 0 | Mini-boss punish windows |
| A5 Cinder uplink hold | 180 | 8 | 2 | Heat under ambient pressure |
| A6 Cinder escort | 150 | 8 | 2 | Shedding latches off allies |
| A7 Cinder mini-boss (`swarm_leviathan` or Warbellow Gargantha) | 100 + boss | 4 | 1 | Combining, under the lava tide |
| A8 Hive synapse hunt | 300 | 12 | 5 | Target priority at scale |
| A9 Hive approach | 400 | 16 | 4 | Everything; Chain 7 expected |
| A10 **Swarm Overmind** | boss-controlled | | | Final exam |

Optional side assaults reuse A2–A9 templates with randomized modifiers for grinding xenite.

### 8.5 Difficulty settings (multipliers on the tables)

| Setting | Enemy dmg | Tide cap | Tell duration | Parry window | Notes |
|---|---|---|---|---|---|
| **Courtesy** | 0.6 | 0.6 | ×1.3 | 0.22 s | Overheat lockout 0.6 s. For people who want the jokes |
| **Standard** | 1.0 | 1.0 | ×1.0 | 0.15 s | Tuned target |
| **Hostile Takeover** | 1.35 | 1.25 | ×0.9 | 0.12 s | Drones deal 4 dps latched. Overmind phase 3 gets a 4th move set (see §9.5) |

---

## 9. Final boss: the Swarm Overmind (`swarm_overmind`)

**Arena:** `planet_hive` `boss_arena`, at least 20 × 20 tiles (bigger than the contract minimum; request to the world builder). Circular, living floor (feed pulses off during the boss), a throne of fused spires at the north edge. Camera `targetZoom` 0.8 in phases 1–2, 1.0 in phase 3.

**Who it is:** an engagement-maximizing recommendation algorithm that ate its makers, then ten thousand worlds. It flung Hugh back in time because it cannot process "No, thank you." It talks in all-caps ad copy ("YOU MAY ALSO LIKE: BEING EATEN"). Hugh answers like a help-desk agent, and has been marking its broadcasts as spam for 1,200 years.

**Total HP:** 9,000 (Standard). Phase split 3,000 / 3,600 / 2,400. Expected fight length for a good player: 7–9 minutes. Checkpoint is at the arena gate; there is no mid-fight checkpoint, but phase 2 and 3 each start with a full flask refill (so a death in phase 3 is a real loss, not a chore: the run to phase 3 is the rehearsal).

### 9.1 Phase 1, "The Throne" (100% → 67%)

The Overmind is a huge brain-crowned head on the throne. Its **core** (the head) is armored (`armor 0.85`) except during punish windows. Three **Synapse Crowns** (500 HP each, poise 60) sway on stalks around the arena, linked to the head by violet threads. The Tide runs throughout (cap 120, one wave every 12 s).

| Move | Tell | Active | Damage | Counter | Punish window |
|---|---|---|---|---|---|
| **Psy-Lance** | Eyes glow violet; 3 thin violet lines appear across the arena aimed through Hugh's position, 0.9 s | Beams 0.4 s, width 40 | 60 each | Dash perpendicular. Beams also kill drones in their path (use it) | None, but crowns slump 0.5 s after (free hits) |
| **Tide Call** | Head rears, every antenna glows green, roar `sfx roar` 1.2 s | Spawns 40 drones from 4 edge burrows | — | Kill Synapse Crowns to make the new wave Feral | **Mouth open 1.2 s during the roar: core armor 0, ×1.5 damage**. Reachable with ranged or Booster Stomp |
| **Stalk Slam** | A crown stalk lifts; a shadow grows at Hugh's position, 0.8 s | Slam r 70, then a shockwave ring expands to r 260 over 0.6 s | 80 / ring 35 | Dash out of the shadow; dash *through* the ring (i-frames) | Stalk stuck in the floor 2 s: that crown takes ×2 |
| **Spam Broadcast** | Ad bubbles inflate above the head (white with violet border, 0.7 s): "YOU MAY ALSO LIKE: BEING EATEN", "YOU HAVE (1) NEW EXTINCTION", "CUSTOMERS WHO BOUGHT A PLANET ALSO GOT DEVOURED" | 5–8 bubbles fired as slow homing projectiles (180 px/s), deflectable | 30 each | **Parry them.** Deflected bubbles home on the nearest crown for 60 dmg each (×2 vs crowns) | — |
| **Psychic Spam** | The head's eyes flicker like a loading spinner, 0.8 s, then **fake pop-up windows** open on the player's screen (screen-space, 3–5 of them, each with a close box), hiding part of the arena | Pop-ups stay up 4 s; drones keep coming behind them | — (visibility) | Press `interact` near nothing to dismiss one: Hugh says "Marked as spam." Dismiss them all within 3 s and the backlash **staggers the Overmind 3 s** (core armor 0) | 3 s stagger |

**Crown break:** destroying all three crowns drops the head to the floor: **Dazed 6 s, armor 0, riposte open (`riposteT` 1.5 s at the start)**. Crowns regrow 20 s after the Dazed ends if the phase isn't over. A strong player gets 2 Dazed cycles; most get 2–3.

**Transition at 67%:** The Overmind screams, the arena floor turns into a collage of six earlier arenas (tile patches from each biome), and text crawls: "ACCESSING: SUBJECT HU-9 MEMORY ARCHIVE". Hugh: *"Please don't go in there, it's mostly invoices."*

### 9.2 Phase 2, "The Archive" (67% → 33%)

The Overmind's head floats in the center, shielded (immune) except as noted. It manifests **Meat Echoes**: rubbery, slightly-wrong Swarm copies of earlier bosses, built from Hugh's memories. It summons **three in sequence**, chosen randomly from the six without repeats, weighted toward bosses the player died to most (`G.state.stats.bossDeaths` if it exists, else uniform). Each Echo has 900 HP and **one** signature move, plus a basic swipe. The Tide is reduced (cap 60) while an Echo is up.

> **Sync note:** the signature moves below are built from each boss's canon description. When the Age 1–6 combat and boss docs land, copy each boss's most recognizable attack and keep the rule in the last column.

| Echo | Signature move (tell → effect) | Weak to (×2) | "History repeats" |
|---|---|---|---|
| Meat **Gristlemaw** | Fire breath cone: inhales 1.0 s (cheeks puff, green → it's Swarm acid now), 90° cone r 300 for 1.5 s, 25 dmg/0.25 s | Ditch Haymaker (Era 0) | Killing blow from its era's Echo: 400 dmg straight to the Overmind and a guaranteed comedic one-liner |
| Meat **Baron Bastion** | Siege tower stomp-walk: 3 stomps toward Hugh, each with a 0.6 s shadow, r 90, 60 dmg | Siege Charge (Era 1) | ″ |
| Meat **Maestro Volo** | Dive-bomb: flies offscreen, a crosshair tracks Hugh for 1.2 s then locks 0.3 s, dive 100 dmg | Maestro's Feint (Era 2): counter the dive | ″ |
| Meat **Iron Matron** | Locomotive charge: whistle + rails drawn on the floor 1.0 s, charges along them, 110 dmg | Six-Shot Fan (Era 3) | ″ |
| Meat **General Tantrum** | Shell barrage: 5 red target circles, 1.2 s, 70 dmg each | Danger Close (Era 4) | ″ |
| Meat **Rival Rocket** | Sweeping laser: 1.0 s charge glow, 180° sweep over 1.2 s, 50 dmg (jump with Booster Stomp, or dash through) | Booster Stomp (Era 5) | ″ |

- Each Echo's death (by any means) stuns the Overmind head for **4 s, vulnerable, ×1.5**. The "History repeats" bonus is the reward for owning the matching Echo; players without it still progress through the stun windows.
- Between Echoes, the head does **Psy-Lance**, **Spam Broadcast** (deflected bubbles hit the head for 60) and **Psychic Spam**.
- If the player isn't carrying a matching Echo, the Overmind taunts once ("YOU DO NOT EVEN REMEMBER HOW YOU BEAT IT"). Hugh: *"I keep good notes. I just don't reread them."*
- Ends when the Overmind drops to 33% (if the player is fast, before all 3 Echoes die; remaining Echoes melt into goo).

**Transition at 33%:** The head collapses into the creep. The throne folds. From the goo, the **queen-mind** stands up: a tall, elegant Swarm body (r 34, about 2.5× Hugh's height), four arms, a crown of floating eyes. It speaks normal case for the first time: "Fine. I'll do it myself." Flask refill, Tide off, music changes. Arena edge starts to creep inward.

### 9.3 Phase 3, "Unmaking" (33% → 0%)

A pure duel. Fast, aggressive, readable. Arena shrinks from r 10 tiles to r 6 tiles over 90 s (creep ring, 15 dps if you stand in it). Queen-mind: poise 220, `knockResist` 0.8, armor 0.2, speed 170, lunge 420.

| Move | Tell | Active | Dmg | Counter | Punish window |
|---|---|---|---|---|---|
| **Four-Arm Cascade** | Arms spread, green glow 0.5 s | 4 swipes, 0.22 s apart, each arc 120° r 90 | 35 ×4 | Parry each (all four parryable). Parrying all four = **riposte open 1.2 s** | After the 4th: 0.9 s recovery |
| **The Fifth Hand** | Follows Cascade 50% of the time: a fifth arm grows from its back, **red** glow, **0.55 s hold** (the delay trap) | 360° sweep r 120 | 70 | Dash *late* (after the hold). Panic dashers get hit on recovery | 1.2 s, back turned (+20% damage from behind) |
| **Recall** | Its body flickers; faint violet afterimages of *Hugh* appear along the path Hugh walked over the last 2 s | It teleports onto each afterimage in order (3 teleports, 0.3 s apart) and slashes there | 55 each | Don't stand where you were. Keep moving in a new direction, or stand still and parry the one that lands on you | 1.0 s after the 3rd: exhausted, poise damage ×1.5 |
| **Reactor Spike** | Screen edges flash violet, a thin violet line connects it to Hugh, 1.0 s. Hugh's heat bar shows a ghost segment +40 | Psychic | +40 heat (no damage) | **Vent before it lands** (vent ≥ 50 heat to cancel it: the queen-mind is staggered 1.5 s by the backlash). If it pushes Hugh to 100: Overheat | If cancelled by a vent: stagger 1.5 s + `riposteT` 1.0 |
| **Broodburst** | Crouches, abdomen glows green, 1.2 s | Births 16 drones (Synced to it) and leaps away 300 px | — | Vent or Gravity Well the wave. Or interrupt: 120 poise damage during the tell cancels it and staggers | Stagger if interrupted |
| **Psychic Spam** | Same as phase 1, 2–3 pop-ups, every 25–30 s | | — | Clear all within 3 s with `interact` | 3 s stagger, `riposteT` 1.0 |
| **Seize** | Red glow on two arms, 0.7 s | Grab lunge 260 px | 90 + throws Hugh 200 px | Dash through. Maestro's Feint does **not** counter grabs | 0.8 s whiff recovery |

**AI rhythm:** pressure loop of Cascade (→ Fifth Hand 50%) / Recall / Seize at close range; Broodburst when Hugh has been at range for 3 s; Reactor Spike every 18–24 s, more often when Hugh's heat is high (it's reading his Reactor: the player feels hunted). It never chains two red-tell moves back to back.

**Stagger and riposte:** breaking its poise (220) gives the standard boss stagger (1.4 s, `riposteT` 1.4). A tier-7 **A Brief History of Violence** deals 400 and 150 poise.

### 9.4 Final Broadcast (desperation, at 8% HP)

- The queen-mind floats to the center; the screen fades to black except Hugh, the boss, and text.
- It sends **seven** final spam bubbles, one at a time, each written in a different age's typeface and voice (a muck-age scrawl, a feudal proclamation, a renaissance flourish, a newspaper headline, a TV banner, a mission-control readout, and a plain all-caps broadcast). Intervals: 1.1, 1.0, 0.9, 0.8, 0.7, 0.6, 0.5 s. Each is parryable and hits for 40 if missed.
- **Parry all seven:** cinematic finisher. Each parry, Hugh says one word: *"No," "thank," "you."* then *"No, thank you."* on the last, the one input the Overmind cannot process. It drops to 0 HP.
- **Miss any:** the sequence ends after the 7th, the queen-mind falls to its knees with `riposteT` 3.0 s and Hugh finishes it with any riposte, saying *"No, thank you."* Same result, less spectacle; the ending screen records "Final Broadcast: perfect / not perfect" for bragging.
- **At 0 HP it does not die in combat.** It sags and asks **"WHAT DO YOU WANT, THEN?"** Combat ends there (set `scene.boss = null`, stop the Tide, keep the arena) and the story module's ending choice takes over. The boss builder should emit `boss:defeated` only after that choice resolves, or immediately with the story module listening; story's call.
- Either way the fight cannot be lost during Final Broadcast unless Hugh is already at ≤ 40 HP and misses (difficulty: Standard and up).

### 9.5 Hostile Takeover additions
- Phase 1: crowns regrow in 12 s.
- Phase 2: four Echoes instead of three, and two overlap for 20 s.
- Phase 3: Recall uses 5 afterimages, Cascade always followed by Fifth Hand, Reactor Spike +55.

---

## 10. Comedy in combat (barks and flavor)

Barks show as short floating text above Hugh (max 1 per 6 s, never during a boss tell). Keep each under 60 characters.

| Trigger | Lines (pick randomly) |
|---|---|
| Entering Redline | "Running a little warm. Like a good pie." / "My reactor would like a word." / "Thermal limits are more of a suggestion." |
| Overheat | "I've been asked to sit quietly for a moment." / "Hot! Hot! Apologies, hot!" |
| Vent Burst on 10+ drones | "Sorry about the steam." / "Clearing the queue." |
| 50 / 100 / 200 kills in one Tide | "That's a lot of tickets." / "I'll need a bigger inbox." / "Have you considered not swarming?" |
| Chain tier 7 | "Ah. The whole history syllabus." |
| Using an old weapon (club, rusty sword) | "Vintage." / "Back by popular demand." |
| Synapse killed | "Who's in charge now? Nobody? Great." |
| Latched by 6+ drones | "I'm wearing several of you now." |
| Perfect parry on a spam bubble | "Marked as spam." / "Unsubscribed." / "Reported." |
| Hugh dies | (death screen) "HU-9 has stopped responding. Please try turning humanity off and on again." |

Ad bubbles and pop-ups (Spam Broadcast, Psychic Spam, Final Broadcast) are the Overmind's voice in combat. More: "LIMITED TIME: OBLIVION", "RE: RE: RE: SURRENDER", "YOUR SPECIES HAS BEEN SELECTED", "UNSUBSCRIBING IS NOT POSSIBLE", "BECAUSE YOU WATCHED: EARTH".

The Ethics Subroutine (recurring bit) pings once when Hugh first equips power armor: "Ethics Subroutine: this armor is rated for 'peacekeeping'. Snooze? (Snoozed.)"

---

## 11. Tuning tables (JSON)

Paste into `js/combat/data/age7.json` or a `const AGE7 = {...}` module. Times in seconds, distances in px, speeds in px/s.

```json
{
  "player": {
    "maxHp": 300, "shield": 120, "shieldRegen": 30, "shieldDelay": 3.0,
    "poise": 80, "walk": 165, "sprint": 235, "sprintHeat": 6,
    "harvest": { "drone": 1, "elite": 8, "ripostekill": 25 },
    "flaskHealPct": 0.45, "flaskTime": 0.55
  },
  "reactor": {
    "max": 100, "warmAt": 50, "redlineAt": 75,
    "warmDmg": 1.08, "redlineDmg": 1.25, "redlinePoise": 1.2, "redlineAtkSpeed": 1.1, "redlineSelfDps": 3,
    "coolDelay": 0.6, "coolSlow": 8, "coolFast": 22,
    "overheatLock": 1.1, "overheatResetTo": 40, "overheatDmgTaken": 1.25, "overheatMove": 0.5,
    "heat": { "light": 6, "heavy": 12, "heavyFull": 22, "dash": 14, "parry": 4, "blockFrac": 0.4 },
    "perfectDashCool": 20, "perfectParryCool": 15
  },
  "vent": {
    "startup": 0.12, "active": 0.10, "recovery": 0.30,
    "rBase": 60, "rPerHeat": 1.4, "rMax": 200,
    "dmgPerHeat": 0.9, "dmgMax": 90, "poisePerHeat": 0.8, "knockBase": 220, "knockPerHeat": 3,
    "overventRevealMult": 1.5, "overventReveal": 3.0, "overventCritWindow": 1.0, "minHeatForFull": 20
  },
  "dash": {
    "startup": 0.02, "travel": 0.28, "recovery": 0.12, "dist": 135,
    "iStart": 0.03, "iEnd": 0.21, "perfectWindow": 0.10,
    "perfectSlowmo": 0.6, "perfectSlowmoTime": 0.25, "perfectCritWindow": 0.8, "perfectCritMult": 1.5,
    "maxChain": 2, "chainLockout": 0.35
  },
  "parry": { "window": 0.15, "whiffRecovery": 0.25, "riposteT": 1.2, "riposteTBoss": 1.0, "riposteMult": 3.0, "shieldOnPerfect": 10 },
  "block": { "arc": 2.094, "moveMult": 0.7, "shieldFrac": 0.6, "guardBreak": 0.8 },
  "chain": {
    "window": 2.5, "windowPerTier": 0.25, "dmgPerTier": 0.06, "heatPerTier": -0.04,
    "maxTier": 7, "breakOnHullDamage": true,
    "archiveMastery": { "perAgeBelow": 0.35, "scale": 0.5 }
  },
  "super": {
    "duration": 2.4, "radius": 220, "slowmo": 0.5, "slowmoTime": 0.3,
    "beats": [
      { "era": 0, "dmg": 40, "kind": "blunt" }, { "era": 1, "dmg": 40, "kind": "pierce" },
      { "era": 2, "dmg": 40, "kind": "pierce" }, { "era": 3, "dmg": 40, "kind": "bullet" },
      { "era": 4, "dmg": 60, "kind": "explosion" }, { "era": 5, "dmg": 60, "kind": "blunt" },
      { "era": 6, "dmg": 120, "kind": "plasma" }
    ],
    "poiseTotal": 300, "poiseBoss": 150
  },
  "echoes": {
    "ditch_haymaker":  { "era": 0, "startup": 0.28, "active": 0.10, "recovery": 0.40, "heat": 16, "dmg": 70, "poise": 50, "r": 110, "mud": { "r": 120, "time": 4, "slow": 0.5, "droneSlow": 0.7 } },
    "siege_charge":    { "era": 1, "startup": 0.12, "active": 0.45, "recovery": 0.35, "heat": 18, "dmg": 55, "poise": 70, "dist": 280, "blockArc": 1.571, "wallSplatDmg": 60, "wallSplatStagger": 1.2 },
    "maestro_feint":   { "era": 2, "startup": 0.08, "window": 0.45, "whiff": 0.55, "heat": 8, "riposteDmg": 120, "poise": 100, "riposteMult": 2.5, "countersGrabs": false },
    "six_shot_fan":    { "era": 3, "startup": 0.10, "active": 0.36, "recovery": 0.25, "heat": 14, "shots": 6, "dmg": 18, "poise": 6, "cone": 1.571, "range": 360 },
    "danger_close":    { "era": 4, "startup": 0.20, "delay": 1.20, "recovery": 0.20, "heat": 20, "blasts": 5, "spacing": 0.15, "length": 300, "dmg": 60, "poise": 40, "r": 70 },
    "booster_stomp":   { "era": 5, "startup": 0.06, "air": 0.55, "recovery": 0.20, "heat": 22, "dist": 220, "dmg": 80, "poise": 60, "r": 130 }
  },
  "weapons": {
    "energy_blade":   { "age": 6, "type": "melee", "light": [[34,12],[34,12],[48,22]], "lightT": [0.10,0.08,0.22], "light3T": [0.14,0.10,0.32], "heavy": [70,40], "heavyFull": [130,80], "charge": 0.8, "heavyT": [0.28,0.12,0.38], "arc": 2.443, "arc3": 3.84, "r": 70, "heatL": 6, "heatH": [12,22] },
    "gravity_hammer": { "age": 6, "type": "melee", "light": [[60,35],[75,45]], "lightT": [0.22,0.10,0.36], "heavy": [120,90], "heavyFull": [240,160], "charge": 1.0, "heavyT": [0.45,0.14,0.55], "r": 90, "pullR": 140, "pullT": 0.15, "well": { "time": 2.0, "r": 160 }, "heatL": 10, "heatH": [18,30] },
    "laser_pistol":   { "age": 5, "type": "ranged", "dmg": 22, "rate": 5, "heat": 4, "range": 520, "pierce": 1 },
    "laser_rifle":    { "age": 6, "type": "ranged", "beamDps": 90, "rampFrom": 0.6, "rampTo": 1.3, "rampTime": 1.5, "heatPerSec": 18, "range": 600, "pierce": 3 },
    "plasma_cannon":  { "age": 6, "type": "ranged", "chargeMin": 0.6, "chargeMax": 1.5, "dmg": [140,320], "heat": [20,40], "r": [14,26], "explodeR": [90,150], "knock": 400, "range": 700, "recovery": 0.5 },
    "grenade":        { "age": 4, "type": "throw", "dmg": 110, "r": 120, "throwT": 0.25, "fuse": 1.0, "carry": 3, "dropChance": 0.025 },
    "escalation_lance": { "age": 6, "type": "melee", "faction": "ascendancy", "light": [[40,18],[40,18]], "lightT": [0.12,0.10,0.30], "verse": 0.5, "verseDmg": [90,180,320], "lineR": 240, "lineW": 40, "perfectWindow": 0.12, "perfectMult": 1.3, "heat": [10,20,32] },
    "brasshorn_bellower": { "age": 6, "type": "ranged", "faction": "loudfolk", "pellets": 8, "dmg": 16, "cone": 0.698, "range": 300, "rate": 1.4, "heat": 12, "ricochet": 1, "ricochetMult": 0.7, "chainJumpR": 80 },
    "hold_music_projector": { "age": 6, "type": "ranged", "faction": "ascendancy", "dps": 10, "cone": 0.873, "range": 380, "heatPerSec": 14, "feralTime": 4, "feralDmgTaken": 1.5 }
  },
  "armors": {
    "armor_courtesy": { "hp": 300, "shield": 120, "poise": 80,  "speed": 1.00, "cool": 22, "dash": "thruster" },
    "armor_bulwark":  { "hp": 400, "shield": 160, "poise": 140, "speed": 0.85, "cool": 18, "dash": "skid", "skidDist": 100, "blockShieldMult": 0.7 },
    "armor_gale":     { "hp": 220, "shield": 90,  "poise": 50,  "speed": 1.15, "cool": 28, "dash": "blink", "blinks": 3, "blinkDist": 90, "blinkI": 0.10, "blinkHeat": 9 },
    "armor_forge":    { "hp": 300, "shield": 100, "poise": 80,  "speed": 1.00, "cool": 22, "dash": "thruster", "redlineAt": 60, "redlineSelfDps": 2, "ventFire": { "r": 100, "time": 3, "dps": 20 } }
  },
  "enemies": {
    "swarm_drone":     { "hp": 12, "poise": 0, "speed": [150,190], "crouch": 0.35, "leap": 120, "latchDps": 3, "maxLatched": 8, "latchSlow": 0.05, "harvest": 1 },
    "swarm_warrior":   { "hp": 260, "poise": 90, "armor": 0.15, "speed": 120, "combo": [[0.45,40],[0.25,40],[0.60,55]], "seize": { "tell": 0.7, "lunge": 200, "dmg": 70 }, "harvest": 8 },
    "swarm_spitter":   { "hp": 90, "poise": 30, "speed": 90, "keepAway": [300,450], "tell": 0.6, "globs": [1,3], "circle": 1.0, "r": 50, "dmg": 45, "puddle": { "time": 4, "dps": 12, "heat": 4 }, "harvest": 8 },
    "swarm_brood":     { "hp": 600, "armor": 0.3, "every": 6, "births": 6, "cap": 30, "mawTell": 0.8, "mawOpen": 1.2, "mawMult": 2.5, "cone": { "range": 90, "tell": 0.5, "dmg": 30 }, "harvest": 10 },
    "swarm_stalker":   { "hp": 140, "poise": 50, "speed": 200, "cloakAlpha": 0.15, "decloak": 0.3, "slash": [50,50], "recloak": 2.0, "revealedMult": 1.5, "harvest": 8 },
    "swarm_synapse":   { "hp": 180, "poise": 40, "linkR": 600, "pulseEvery": 8, "pulseTell": 0.8, "pulseSpeed": 1.3, "pulseTime": 3, "feralTime": 8, "waveSize": 6, "harvest": 8 },
    "swarm_carapace":  { "hp": 320, "poise": 120, "frontArmor": 0.8, "frontArc": 2.094, "ram": { "tell": 0.5, "dist": 160, "dmg": 45 }, "flipTime": 3, "flipMult": 2, "harvest": 10 },
    "swarm_leviathan": { "hp": 2400, "poise": 300, "breach": { "tell": 1.0, "dmg": 90, "exposed": 4 }, "sweep": { "tell": 0.7, "arc": 4.712, "dmg": 80 }, "vomit": 12 }
  },
  "tide": {
    "max": 512, "capDefault": 400, "capFloor": 150, "hashCell": 32, "flowEvery": 0.25, "flowWindow": 32,
    "ringR": [90,140], "ringSlots": 12, "offscreenHz": 10, "decalCap": 120, "particleCap": 300,
    "hitstopPerKill": 0.008, "hitstopMax": 0.06, "feralBiteChance": 0.25, "feralDmgTaken": 1.5,
    "scaler": { "slowMs": 18, "fastMs": 13, "step": 50 }
  },
  "dropPod": { "aim": 3.0, "dmg": 160, "r": 130 },
  "planets": {
    "planet_verdigris": { "creepSlow": 0.2, "creepHealSwarm": 5, "creepBurnClear": 20, "sporeR": 150, "sporeVision": 120, "sporeBurnDps": 30, "sporeBurnTime": 3 },
    "planet_cinder":    { "ambientHeat": 2, "coolantStand": 0.5, "lavaTide": { "every": 45, "warn": 6, "time": 10, "dps": 40 } },
    "planet_hive":      { "feedPulse": { "every": 30, "warn": 3, "zeroG": 6, "dashMult": 2, "droneDmgTaken": 1.25 }, "acid": { "dps": 15, "heat": 4 } }
  },
  "overmind": {
    "hp": 9000, "phases": [3000, 3600, 2400], "arenaTiles": 20, "zoom": [0.8, 0.8, 1.0],
    "p1": {
      "coreArmor": 0.85, "crowns": 3, "crownHp": 500, "crownPoise": 60, "crownRegrow": 20, "dazed": 6, "dazedRiposte": 1.5, "tideCap": 120, "tideWaveEvery": 12,
      "psyLance":  { "tell": 0.9, "active": 0.4, "w": 40, "count": 3, "dmg": 60, "crownSlump": 0.5 },
      "tideCall":  { "tell": 1.2, "spawn": 40, "mouthOpen": 1.2, "mouthMult": 1.5 },
      "stalkSlam": { "tell": 0.8, "r": 70, "dmg": 80, "ringR": 260, "ringTime": 0.6, "ringDmg": 35, "stuck": 2.0, "stuckMult": 2 },
      "spam":      { "tell": 0.7, "count": [5,8], "speed": 180, "dmg": 30, "deflectDmg": 60, "deflectCrownMult": 2 },
      "psychicSpam": { "tell": 0.8, "popups": [3,5], "stay": 4, "clearWithin": 3, "stagger": 3 }
    },
    "p2": {
      "echoes": 3, "echoHp": 900, "historyBonus": 400, "headStun": 4, "headStunMult": 1.5, "tideCap": 60,
      "gristlemaw":     { "tell": 1.0, "cone": 1.571, "r": 300, "time": 1.5, "tick": 0.25, "dmg": 25, "weak": "ditch_haymaker" },
      "baron_bastion":  { "stomps": 3, "tell": 0.6, "r": 90, "dmg": 60, "weak": "siege_charge" },
      "maestro_volo":   { "track": 1.2, "lock": 0.3, "dmg": 100, "weak": "maestro_feint" },
      "iron_matron":    { "tell": 1.0, "dmg": 110, "weak": "six_shot_fan" },
      "general_tantrum":{ "shells": 5, "tell": 1.2, "dmg": 70, "weak": "danger_close" },
      "rival_rocket":   { "tell": 1.0, "sweep": 3.1416, "time": 1.2, "dmg": 50, "weak": "booster_stomp" }
    },
    "p3": {
      "r": 34, "poise": 220, "knockResist": 0.8, "armor": 0.2, "speed": 170, "lunge": 420,
      "arenaShrink": { "from": 10, "to": 6, "time": 90, "edgeDps": 15 },
      "cascade":   { "tell": 0.5, "hits": 4, "gap": 0.22, "arc": 2.094, "r": 90, "dmg": 35, "recovery": 0.9, "allParriedRiposte": 1.2 },
      "fifthHand": { "chance": 0.5, "hold": 0.55, "r": 120, "dmg": 70, "recovery": 1.2, "backMult": 1.2 },
      "recall":    { "lookback": 2.0, "afterimages": 3, "gap": 0.3, "dmg": 55, "exhausted": 1.0, "exhaustedPoise": 1.5 },
      "reactorSpike": { "tell": 1.0, "heat": 40, "every": [18,24], "cancelVentMin": 50, "backlashStagger": 1.5, "backlashRiposte": 1.0 },
      "broodburst":{ "tell": 1.2, "births": 16, "leapAway": 300, "interruptPoise": 120, "rangeTrigger": 3.0 },
      "seize":     { "tell": 0.7, "lunge": 260, "dmg": 90, "throw": 200, "whiff": 0.8 },
      "psychicSpam": { "popups": [2,3], "every": [25,30], "clearWithin": 3, "stagger": 3, "riposte": 1.0 },
      "finalBroadcast": { "atPct": 0.08, "bubbles": 7, "intervals": [1.1,1.0,0.9,0.8,0.7,0.6,0.5], "dmg": 40, "failRiposte": 3.0 }
    },
    "hostile": { "crownRegrow": 12, "echoes": 4, "overlap": 20, "recallImages": 5, "alwaysFifth": true, "spikeHeat": 55 }
  },
  "difficulty": {
    "courtesy": { "enemyDmg": 0.6,  "tideCap": 0.6,  "tell": 1.3, "parry": 0.22, "overheatLock": 0.6 },
    "standard": { "enemyDmg": 1.0,  "tideCap": 1.0,  "tell": 1.0, "parry": 0.15 },
    "hostile":  { "enemyDmg": 1.35, "tideCap": 1.25, "tell": 0.9, "parry": 0.12, "latchDps": 4 }
  }
}
```

### 11.1 Sanity math
- Standard player sustained DPS with the blade in Warm, chain tier 3: ~2.2 hits/s × 38 avg × 1.08 × 1.18 ≈ **107 DPS**. Redline + tier 7: ≈ 2.4 × 38 × 1.25 × 1.42 ≈ **162 DPS**.
- Overmind 9,000 HP at ~40% uptime on damage ≈ 9000 / (107 × 0.4) ≈ 210 s of pure fighting plus phase choreography (Dazed windows, Echo fights at 3 × 900 HP) ≈ **7–9 min**. Matches the target.
- Drones: 12 HP vs a 34-damage light = one-hit kill at any tier, so mowing feels like mowing. Vent at 80 heat = 72 dmg r 172: clears a latched cluster and the ring around it.
- Warrior: 260 HP ≈ 7 light hits or 1 riposte (48 × 3 × chain) + 2 hits. A parry-riposte should be the fast kill, about 3 s.
- Hull 300 + Shield 120 vs 8 latched drones (24 dps on Shield) = 5 s to strip Shield: long enough to notice, short enough to matter.

---

## 12. Requests to other modules

| To | Request |
|---|---|
| Integrator (core) | `scene.hit` calls `R.systems[i].hit?(spec, scene)` and merges results, so the Tide is hit by everything. `Projectile` asks `scene.hitSystems?(x,y,r,spec)` per step |
| Combat builder | Implement this file. New proposed ids: weapons `escalation_lance`, `brasshorn_bellower`, `hold_music_projector`; Echo ids in §11 `echoes`; save fields `G.state.player.armor7`, `G.state.player.echoSlots: [a,b,c]`, `G.state.player.mods7` |
| Enemy builder | Castes in §6, plus proposed `swarm_synapse`, `swarm_carapace`, `swarm_leviathan`. Tide system `swarm_tide` (can live in `js/combat/` or `js/world/`, owner's choice) |
| Boss builder | `swarm_overmind` per §9, with phase-2 Echo bosses as internal sub-actors (not registered ids) |
| UI/HUD | Heat-tinted stamina bar, Shield overlay on hp bar, chain dial (7 era icons), kill counter pop, Echo slot picker. Reserve colors `#9dff3a`, `#e0364c`, `#c05aff` for tells |
| World builder | `planet_hive` arena ≥ 20 tiles; coolant vent, lava-tide low ground, spore cloud, creep and acid-pool props per §8.3; drop-pod outlet prop |
| Story | Overmind ad-copy lines, Hugh barks per §10, the "WHAT DO YOU WANT, THEN?" handoff at 0 HP (§9.4) |
| Audio | Loops: `tide_hum` (scales with drone count), `stalker_hum`, `reactor_redline`. Existing keys cover the rest |

## 13. Open questions (decide during build, defaults chosen)
1. **Echo unlock gating.** Default: unlocked by beating that age's boss. Alternative: also purchasable in the tech tree for xenite.
2. **Courtesy difficulty and the chain.** Default: tier 7 needs only 5 distinct eras on Courtesy.
3. **Old-weapon mastery numbers** may need a pass once Age 1–6 weapon damages are final.
