# Age 4 · The Smoggening — Combat Design

> **Status:** design spec, ready for the combat, enemy and boss builders.
> **Canon:** age index `3` (`industrial`), region `smogport`, boss `iron_matron`, resource `coal`, guard `constable`.
> **Supersedes:** §4 (combat), §5 (boss) and the combat numbers in §8 and §14.2–14.3 of the chapter doc `design/ages/04-industrial.md`. Story, cast, places, missions, economy and tech costs in that doc win over this one; mechanics and numbers here win over that one. §12 lists every point where the two docs differ and how to reconcile them.
> **Prototype:** `design/combat/prototypes/04-industrial.html` (open it in a browser, no build step).

---

## 0. The pitch in one breath

The Smoggening is the age where Hugh gets **his first real gun**, and the whole age is built around one feeling: **six shots, counted out loud, in a room full of iron.**

Earlier ages are about *commitment*: a sword swing you can't take back, a flintlock you get to fire once per argument. The Modern age after this one is about *volume*: automatic fire, suppression, spray. The Smoggening sits between them, and its combat is about **rhythm and angles**:

- **The Six-Count.** Revolvers load one round at a time, any round you load is ready immediately, and every enemy gunman also has exactly six. Fights become a call-and-response of counted shots and reload windows.
- **Iron is impartial.** Iron surfaces ricochet bullets, yours and theirs. Aiming shows Hugh's **Courtesy Line**, a dotted bounce preview, so trick shots around cover are a learnable skill and not luck.
- **The Kettle.** Hugh bolts a pocket boiler to his back. Landing hits builds **Pressure**. Keep it in the **Redline** for a damage buff, vent it as a scalding dodge, or overdo it and **blow a gasket**. It's a push-your-luck meter that rewards staying aggressive.
- **Hat Etiquette.** Every respectable gunman's hat rises over cover a moment before he does. Shoot the hat off and decorum requires him to go and fetch it, in the open. It's the age's readable tell and its best joke at the same time.
- **The floor moves.** Conveyor belts, paddle-steamer decks, and above all **trains**. Fights here happen on ground that is itself going somewhere, with low bridges, tunnels and cars that come unhooked.

Hugh's summary of the age, from his own log: *"I have been issued a firearm. I have read the manual twice. I would like to apologise in advance to everyone in this building."*

---

## 1. Shared grammar (what stays the same)

Everything in the base combat grammar still works in this age, so a player coming from the Renaissance age is never lost:

| System | Rule in every age | What the Smoggening changes |
|---|---|---|
| Stamina | Dodge, sprint, melee and blocks cost stamina | **Guns cost ammo, not stamina.** Stamina is for Hugh's body; the cylinder is for the gun. Fanning the hammer is the one gun move that costs stamina. |
| Dodge roll | i-frame roll, 22 stamina | Unchanged. At Redline it becomes a **Vent Dash** (see §3). |
| Light / heavy | Tap / hold attacks | With a gun, light = fire, heavy = the gun's special. |
| Block / parry | Hold RMB to block, tap to parry | With a gun, **hold RMB = aim**, and the first 6 frames of every press are a parry, the **Hat Tip**, which can **catch bullets** (§2.5). |
| Lock-on | Tab / MMB | Lock-on with a gun gives soft aim assist (±4° magnetism), never a full snap. |
| Poise & stagger | Break poise → stagger → riposte | Ricochet hits deal double poise. Bosses have a second meter, **Pressure** (§6). |
| Hit-stop / shake | On heavy hits | Gunshots get 2 frames of hit-stop on a hit, 0 on a miss; trick shots get 5 frames plus a short slow-mo. |
| Telegraph colours | Yellow = parryable, red = unparryable | Adds **blue = interruptible** (whistles, summons) and **white steam = pressure move**. |

All frame data below is at **60 fps** (1 f = 16.7 ms). The JSON in §9 gives the same values in **seconds and pixels**, which is what the engine (`dt` in seconds, 40 px tiles) actually uses.

---

## 2. Signature mechanics

### 2.1 The Six-Count (per-round reloading)

**What it is.** Hugh's revolver holds six rounds. Reloading is done **one round at a time**: tap `reload` to open the gate and start feeding rounds; each round lands with a click and is **live immediately**. Pressing fire at any point closes the gate (6 f) and shoots with whatever is loaded. Dodging also interrupts the reload and keeps every round that already went in.

**Why it's fun.** A full reload takes almost two seconds, which is far too long to stand still in a gunfight. So players learn to **reload in slices**: two rounds behind a crate, dodge, one more round, fire, two more. The reload stops being a dead pause and becomes something you weave into the fight. It also makes the enemy's reloads readable, because they follow the same rules.

**The enemy side.** Every Smogport gunman also carries six. When one empties his gun he does a showy one-handed spin reload that takes 1.6 s, and that is the biggest punish window in normal gunfights. There's no HUD counter for enemy ammo: you count the bangs, and each gunman's sixth shot makes a distinct dry *ting*. Players who count get rewarded; players who don't still hear the cue.

**Piston Reload.** Holding `reload` for 20 f with at least 30 Pressure fires a piston that rams all six rounds home in 14 f, with a burst of steam that shoves adjacent enemies away. It's the panic button, and it costs Pressure you'd rather keep (§2.3).

### 2.2 Ricochet and the Courtesy Line

**What it is.** Surfaces tagged **iron** (rail cars, boilers, girders, lamp posts, factory machinery, the riveted parts of the Iron Matron) bounce revolver bullets **once**. Brick, wood, stone and people don't. While Hugh aims (holding RMB for 8 f or more), a dotted teal **Courtesy Line** shows his shot's path through **one** bounce, so trick shots are planned rather than lucky.

**Rewards.** A bullet that hits an enemy *after* a bounce is a **Trick Shot**: ×1.5 damage, ×2 poise damage, +8 Pressure, 5 f of hit-stop and a 0.25 s 60% slow-mo with a little *ping*. Trick shots also ignore cover, because they come from an angle the cover doesn't face.

**Iron is impartial.** Enemy bullets ricochet off iron too, once. A gunslinger who misses Hugh in a boiler room can still hit him on the way back. Iron rooms are **dangerous and rewarding for both sides**, which gives level designers a dial: brick alleys are safe and slow, iron foundries are fast and chaotic.

**Limits.** Shotgun pellets never ricochet: they splatter, and the spread would make bounce previews unreadable. The pressurized **Fan the Hammer** (§2.4) gives every fanned round up to two bounces. The tech **Applied Geometry** extends the Courtesy Line to two bounces.

*Hugh, on his first trick shot: "Technically I didn't shoot you. The wall did. I'll be speaking to the wall."*

### 2.3 The Kettle (Pressure)

**What it is.** A pocket boiler on Hugh's back, built for him by Professor Wattle in mission M2 "Minimum Viable Boiler" (it has exploded eleven times; Hugh wears it anyway). It unlocks with the keystone tech `steam_engine` (see §3.3). It shows a brass gauge from **0 to 100 PSI** under the stamina bar.

**Gaining Pressure.**

| Source | Pressure |
|---|---|
| Revolver hit | +3 |
| Shotgun hit (per shot, not per pellet) | +5 |
| Saber light hit | +6 |
| Saber heavy hit | +12 |
| Trick Shot | +8 (on top of the hit) |
| Hat shot off | +10 |
| Perfect parry (melee) | +20 |
| Bullet catch (Hat Tip) | +15 |
| Standing within 60 px of a furnace, firebox or coal fire | +6/s |

**Losing Pressure.** Below 80, Pressure leaks at 3/s after 2 s with no gain. It doesn't leak at all while the gauge is still rising.

**The Redline (80 to 99).** While the needle is in the red:
- All damage ×1.25, poise damage ×1.2.
- Reloads (per round) 30% faster.
- Stamina regen ×0.75 (the boiler is greedy).
- The needle **creeps up by 4/s on its own**. You can't park in the Redline. You have to spend it or blow up.

**Spending Pressure.**
- **Vent Dash:** any dodge started at 80+ becomes a Vent Dash: same roll and i-frames, plus a scalding cloud (r 70) at the start point that deals 18 fire damage, 30 poise, and hangs for 1.2 s blocking line of sight. Pressure drops to 20.
- **Pressurized heavies:** charge any heavy fully while holding 40+ Pressure and the release is the pressurized version (Steam Fan, Steam Slug, Kettle Lunge in §3). It costs 40.
- **Piston Reload:** 30 Pressure (§2.1).

**Blowing a Gasket (100).** If the needle reaches 100, Hugh's gasket goes. That's a forced vent: the same cloud as a Vent Dash, but at half damage, and Hugh is **stunned for 60 f** while his hat spins off and lands somewhere nearby. Pressure resets to 0. *"Pardon me. That was my gasket. Please continue."*

**Why it's fun.** The Kettle turns aggression into a resource with a fuse on it. Players keep the needle in the red by chaining hits, then have to decide: keep fighting for the damage buff, or spend the Pressure on a Vent Dash before it spends itself. It tilts every fight toward going in instead of hiding behind cover all day, which is the classic failure state of cover shooters.

### 2.4 Hat Etiquette

**What it is.** Gunmen who use cover (gunslingers, constables with pistols, the Iron Matron herself) **show their hat first**. When a gunman in cover decides to fire, his hat rises over the cover **27 f before he shoots**, with a glint on the band. The hat is a precision target (radius 7 px).

**Shoot the hat** during that window and it flies off. Decorum requires the gunman to retrieve it: he gives a strangled cry of social horror and leaves cover to fetch it, a 1.4 s **Indecent** state during which he can't attack and takes **×1.3 damage**. If Hugh shoots the hat again while it's on the ground, it skitters another 80 px away and the state extends by 0.8 s (once per hat).

**Why it's fun.** Cover shooters live or die on telling the player *when* to shoot. The hat is a tell that's also a target and also a joke. It teaches players to watch the top of cover, rewards precision, and gives a clean way to flush someone out without explosives. Urchins and steam brutes don't care about hats, which is part of their characterisation (§5).

*Gunslinger, retrieving his hat: "Don't look at me! DON'T LOOK AT ME!"*

### 2.5 The Hat Tip (gun-hand parry) and bullet catching

With a ranged weapon equipped, RMB is aim, so the gun hand needs its own parry. Hugh's top hat is iron-lined.

- **Every press of RMB** starts with a 6 f parry window, the **Hat Tip**, where Hugh sweeps his hat across his front (120° arc).
- If RMB is released before frame 8, it was a tap: the parry plays out with 16 f of recovery.
- If RMB is held, the parry flows straight into aiming with no extra delay. **Every aim starts with a polite tip of the hat**, and that costs nothing.
- **Parrying a melee hit:** the standard parry. The attacker staggers for 0.6 s and is open to a riposte. +20 Pressure.
- **Parrying a bullet:** Hugh **catches it** in the hat. The bullet is destroyed, one round goes into the current gun's cylinder (or the reserve if it's full), +15 Pressure. *"I believe you dropped this."*
- **Missed parry:** you take the hit normally. There's no extra penalty beyond the 16 f whiff on a pure tap.

Enemy bullets in this age all have a **muzzle glint 21 to 27 f before they fire**, so catching bullets is hard but always fair.

The **saber** parries differently: its parry window is 8 f against melee and 6 f against bullets, and a parried bullet is **returned** (fired back at the shooter at double damage) instead of caught. Saber players trade ammo income for damage.

### 2.6 Rolling ground

Some floors move. Anything standing on them gets their velocity added every frame, enemies and props included.

- **Conveyor belts** (factories): 60 to 140 px/s. They carry crates (moving cover) and sometimes into presses (hazard, 40 dmg, telegraphed by a 1 s hiss).
- **Paddle-steamer decks** (docks): the deck sways ±25 px/s on a 3 s sine. Small, but it makes long shots wobble.
- **Trains:** the main event. See §4.

---

## 3. Hugh's moveset and arsenal

### 3.1 Body

| Move | Input | Frames (startup / active / recovery) | Stamina | Notes |
|---|---|---|---|---|
| Walk | move | — | 0 | 150 px/s. 95 px/s while aiming. |
| Sprint | hold Shift | — | 14/s | 215 px/s. You can't fire while sprinting; aiming ends it. |
| Dodge roll | Space + dir | 0 / i-frames f3–f14 / ends f20 | 22 | 115 px. Fire or reload input cancels from f16. |
| Backstep | Space, no dir | 0 / i-frames f2–f8 / ends f14 | 14 | 60 px backward. |
| Vent Dash | dodge at ≥80 PSI | as roll | 22 | Leaves a cloud: 18 fire, 30 poise, r 70, lasts 1.2 s. Sets Pressure to 20. |
| Hat Tip (parry) | press RMB (gun) | parry f1–f6 / whiff rec 16 f | 0 | Catches bullets, parries melee. Flows into aim if held. |
| Aim | hold RMB (gun) | settles at f8 | 0 | Tight spread, Courtesy Line, slower walk. |
| Weapon swap | 1–4 / X | 18 f | 0 | Can cancel melee recovery after its f8. |
| Quickdraw | fire within 12 f of a swap to a gun | — | 0 | That first shot deals ×1.5 damage and shows a little star. |
| Pistol whip | light with an enemy within 40 px and not aiming (revolver) | 10 / 4 / 14 | 12 | 10 dmg, 25 poise, 140 knockback. Makes space without wasting a round. |
| Heal (oil tea) | Q | 30 f sip, can't be cancelled after f10 | 0 | Shared flask system, 40% max HP. *"Earl Grey, 10W-40."* |

The **base stats for the age** are HP 100 (plus upgrades), stamina 100 with regen 50/s after a 0.45 s delay, and poise 40.

### 3.2 Weapons

Smoggening weapons in canon: `revolver`, `shotgun`, `saber`, `dynamite`. Older weapons (flintlock, blunderbuss, rapier) still work but fall behind. `rifle` belongs to the Modern age and isn't used here.

#### Revolver — "The Courtesy Six" (`revolver`)
> *desc:* "Six rounds. Each one comes with a sincere apology, delivered at roughly the same speed."

| Stat | Value |
|---|---|
| Cylinder / reserve | 6 / 36 (upgrade 60) |
| Damage / poise / knock | 16 / 9 / 60, bullet |
| Fire cooldown | 13 f (≈4.6 shots/s), 2 f startup |
| Spread | ±5° hip, ±1.2° aimed |
| Bullet speed / range | 1400 px/s / 560 px (60% damage past 380 px) |
| Reload | open 10 f, then 16 f per round, close 6 f. Full 0→6 = 112 f (1.87 s). Redline: 11 f per round. |
| Ricochet | 1 bounce off iron (2 with Applied Geometry) |

- **Heavy (tap K): Fan the Hammer.** Fires every remaining round at 5 f intervals, ±10° spread, 13 dmg and 8 poise each. 15 stamina, 40% walk speed while fanning, 12 f recovery after the last shot. It's the "everyone in this doorway, please" button.
- **Pressurized heavy (hold K 30 f, 40 PSI): Steam Fan.** Same timing, spread tightened to ±4°, and every fanned round gets **up to 2 ricochets**. That's 6 rounds bouncing around a boiler room, so stand back.
- **Point-blank light: Pistol Whip** (see §3.1).

#### Shotgun — "The Persuader" (`shotgun`)
> *desc:* "A double-barrelled argument. Wins most debates at a range of 'quite close'."

| Stat | Value |
|---|---|
| Shells / reserve | 2 / 16 (upgrade 24) |
| Per barrel | 8 pellets × 7 dmg (56 max), 5 poise and 30 knock per pellet |
| Spread | ±11° (aiming tightens it to ±8°) |
| Falloff | full damage to 120 px, linear down to 30% at 260 px, pellets stop at 260 px |
| Fire cooldown | 16 f |
| Reload | break 12 f, 22 f per shell, close 8 f (2 shells = 64 f) |
| Special | Pellets chew wooden cover (12 cover damage each). No ricochet. |

- **Heavy (tap K): Both Barrels.** 16 pellets at ±14° with 24 f recovery. The recoil throws Hugh **back 90 px over 8 f**: no i-frames, no stamina cost, and it can be aimed as an emergency retreat or a gap-crosser on trains. *"Recoil Hop."*
- **Pressurized heavy (hold K 30 f, 40 PSI): Steam Slug.** One slug: 60 dmg, 70 poise, 420 knock, pierces 2 enemies, 500 px range, uses 1 shell. It's the stagger tool for steam brutes.

#### Saber — "The Brigadier's Regret" (`saber`)
> *desc:* "Belonged to a brigadier. He regrets lending it to Hugh. Hugh regrets nothing; he has a form for that."

| Move | Startup | Active | Recovery | Dmg | Poise | Stamina | Notes |
|---|---|---|---|---|---|---|---|
| Light 1 (cut) | 7 | 4 | 12 | 14 | 12 | 14 | 70 px arc, 110° |
| Light 2 (back-cut) | 6 | 4 | 12 | 14 | 12 | 14 | Chains from L1 recovery f4–f12 |
| Light 3 (thrust) | 10 | 5 | 20 | 22 | 22 | 16 | 40 px lunge, line hitbox 90 px |
| Heavy (Cavalry Cut) | 20 (+0–40 charge) | 6 | 26 | 34 → 50 | 40 → 60 | 30 | Damage scales with charge |
| Kettle Lunge (pressurized heavy) | 20 + full charge | 14 travel | 24 | 55 | 80 | 30 + 40 PSI | 200 px steam dash, i-frames on the first 10 f of travel |
| Block | hold RMB | — | — | — | — | 12 per hit | Melee 100% blocked, bullets 50% chip |
| Parry | tap RMB | 8 f vs melee, 6 f vs bullets | 18 whiff | — | — | 0 | Returns bullets at ×2 damage |

The saber is the **anti-gunman melee option**: it returns bullets instead of catching them, it's the best weapon against constables (who are melee), and it pairs with a revolver in the other slot for **Quickdraw** combos: a three-hit chain, swap, and a ×1.5 shot into the staggered target.

#### Dynamite (`dynamite`, throwable)
> *desc:* "Mining explosive. Smogport's mining industry is mostly a front for Smogport's other mining industry."

| Stat | Value |
|---|---|
| Carry | 4 (upgrade 6) |
| Fuse | 2.4 s, starts when you start holding light. Hold to cook; the fuse sparkles faster in the last 0.6 s. |
| Throw | aimed at the cursor, 80 to 360 px, arcs over 0.6 s, rolls 30 px after landing |
| Explosion | r 95, 75 dmg (35 at the edge), 90 poise, 380 knock, explosion damage, breaks wood cover, launches boilers |
| Self-damage | 50% |
| Skeet | Shoot lit dynamite in flight or on the ground and it goes off immediately with +25% radius. +8 Pressure if it hits anyone. |
| Kick-back | Urchins kick back any dynamite that still has more than 1.0 s of fuse (§5.4). Cook it. |

### 3.3 Tech upgrades that touch combat

Nodes marked *(chapter doc)* already exist in the chapter doc's tech tree; this table only adds or adjusts their combat effect. The three new ids are proposed additions to its **Arms branch** (suggested prereq `rifled_barrels`; costs belong to the chapter/economy doc).

| Tech id (proposed) | Effect |
|---|---|
| `steam_engine` ★ (chapter doc keystone) | **Also unlocks the Kettle** (Pressure, Redline, Vent Dash, Gasket). Wattle fits it to Hugh at the end of M2. |
| `brass_cartridges` (chapter doc) | Per-round reload 16 f → 12 f (this replaces its `reloadMult ×0.8`, which was written for a different reload system); revolver reserve +24. |
| `applied_geometry` | Courtesy Line shows 2 bounces; revolver bullets bounce twice. |
| `reinforced_hat` | Hat Tip window 6 f → 8 f; a caught bullet adds 2 rounds. |
| `pressure_regulator` | Redline creep 4/s → 2.5/s; Gasket stun 60 f → 36 f. |
| `blasting_caps` (chapter doc) | As written there (+3 dynamite, cook ring), plus shotgun reserve +8. |

---

## 4. Train combat (the age's arena)

### 4.1 How a train works in a top-down game

A train is laid out **left to right** as a row of cars, each 10 to 14 tiles long and 5 to 6 tiles tall, with the locomotive on the right. The train is **stationary in world coordinates**. The scenery outside it (ground, telegraph poles, smoke, bridges) **scrolls left** at the train's speed, so the camera and the physics never have to deal with a moving map.

- **Couplings:** between cars there's a 1-tile gap. Its middle tile is a walkable coupling plate (`BRIDGE`). The rest is `PIT` (track blur). Falling in is **Thrown Clear**: 20% of max HP, 1.5 s off-screen, and Hugh reappears on the last car he stood on (he runs back alongside and climbs on, very sorry). It's never instant death.
- **Car types:** **flatbed** (open, wooden crates = breakable cover), **boxcar** (interior is a separate low zone with iron walls = ricochet room; the roof is exposed), **coal car** (loose coal: 70% walk speed, +6 Pressure/s nearby because it's hot), **payroll car** (iron vault, the heist target), **tender**, **engine**.
- **Wind:** on open cars, a constant 30 px/s push toward the rear. Bullets are too fast to care, but **dynamite drifts** 60 px/s rearward in flight. Throwing it forward means leading the throw.

### 4.2 Train hazards (also used in the boss fight)

| Hazard | Tell | Effect | Counter |
|---|---|---|---|
| **Low Bridge** | A warning sign scrolls past and the whistle sounds **1.5 s** before, then a dark band sweeps from the front of the train to the back at 900 px/s | 30 dmg and a knockdown to anyone standing on an open car when the band passes | Dodge through it (12 i-frames covers it), stand inside a boxcar, or lure enemies into it. It hits enemies too. |
| **Tunnel** | The horn sounds, and the screen edge darkens over 1 s | 4 s of darkness at 0.85; only muzzle flashes, fires and the Courtesy Line are lit | Gunfights by muzzle flash. Enemies fire blind at your last flash. |
| **Uncoupling** | A clank, the coupling flashes red, and a chain icon shows for **3 s** | The rearmost car detaches and falls behind. Anyone still on it is Thrown Clear (and lands on the new rearmost car). | Get off the flashing car. |
| **Brake Slam** | Sparks under the wheels and a screech for **1.0 s** | Everything unanchored slides **120 px toward the front** over 0.4 s | Hold block/aim to brace (Hugh grabs a handrail), or dodge during the slide. Lure enemies toward fire. |
| **Water Tower** | A tower appears on the horizon 2 s before | A spout drenches one car: Pressure −30 for anyone in it, fires go out | Use it to reset your own Pressure before a Gasket, or to put out the boss's firebox. |

### 4.3 Train skirmish crimes (before the boss)

Two train crimes come earlier in the age so the boss isn't the first time the floor moves:
1. **The Payroll Wagon** (the chapter doc's `crime_2` in the Cinderyards), played as a short moving train: 3 cars, constables only, one Low Bridge. It teaches couplings, wind and Thrown Clear.
2. **Signal Failure** (mission M8, Signal Junction): the stopped-train heist from the chapter doc. When the alarm goes, the train **gets under way** for the second half: 5 cars, gunslingers in cover on flatbeds, urchins in the coal car, two tunnels, one uncoupling. It ends with the Matron thundering past on the parallel track, as the chapter doc has it.

---

## 5. Enemy archetypes

All four canon Smoggening enemies, plus how each one counters a lazy player and how the player counters it. Numbers are for Normal difficulty.

### 5.1 Constable (`constable`, the **guard**)
> Bobbing helmet, truncheon, whistle, magnificent moustache. Doesn't wear a hat (it's a helmet, and he will tell you so).

| Stat | Value |
|---|---|
| HP / poise / armor | 70 / 35 / 0.1 |
| Speed | 120 px/s, 170 px/s chasing |
| Loot | gold 8 to 14 |

| Move | Tell | Startup | Active | Recovery | Dmg / poise | Colour | Counter |
|---|---|---|---|---|---|---|---|
| Truncheon jab ×2 | arm cocks back | 16, then 12 | 4 | 18 | 12 / 15 each | yellow | Parry the first jab, riposte |
| "Order!" overhead | truncheon raised high, he shouts | 26 | 5 | 30 | 22 / 40 | yellow | Parry or dodge sideways, 30 f punish |
| **Whistle** | cheeks puff up, blue glow | 48 | — | — | summons 1 constable from the nearest edge 4 s later | **blue** | **Any hit during the puff** chokes it: *"PHWEEE-urk"*, 1.0 s stagger, and he can't whistle again |
| Arrest grab | lunges with open cuffs | 30 | 6 (lunge 60 px) | 40 | cuffed for 2 s (mash dodge to escape in 1 s); he confiscates 5 rounds of reserve "as evidence" | **red** | Dodge. It can't be parried. 40 f punish if he whiffs. |

**Rules:** a constable can whistle at most twice, and only one constable in a fight can be whistling at any moment. Each summon raises heat by 1. **What he teaches:** interrupt windows (blue), and that melee hasn't gone away.
**Late variant: Sergeant.** 110 HP, carries a bullseye lantern that lights tunnels and dark alleys (shoot the lantern: it breaks, and he's blinded for 1 s). Shows up from Rail Yards onward (§7).

### 5.2 Gunslinger (`gunslinger`)
> Long coat, bad posture, very good hat.

| Stat | Value |
|---|---|
| HP / poise / armor | 60 / 28 / 0 |
| Speed | 150 px/s strafing |
| Revolver | 6 rounds; 14 dmg, 10 poise; bullet speed 900 px/s (slower than Hugh's, so dodgeable); muzzle glint 24 f before each shot |
| Reload | spins the cylinder theatrically: **96 f punish window**, *"Hold that thought."* |
| Loot | gold 12 to 20, revolver ammo 3 to 6 |

**Behaviour loop.**
1. **Find cover** within 200 px that blocks the line to Hugh. If there isn't any, strafe perpendicular to Hugh at 6 to 9 tiles.
2. **Duck** 1.2 to 2.0 s (randomised): fully protected from straight shots.
3. **Hat tell**, 27 f: the hat rises with a glint. *Shoot the hat now* (§2.4).
4. **Peek and fire** 2 to 3 shots at 18 f intervals (each with its own 24 f glint after the first; the first shot's glint is covered by the hat tell). He's hittable the whole time.
5. Back to 2, or to 1 if Hugh has flanked past his cover.
6. After the 6th shot, reload in the open: the 96 f window.

**What he punishes:** standing still in his line of fire; reloading in the open on his beat.
**How to beat him:** shoot the hat; ricochet off iron behind his cover; count to six and rush the reload; dynamite skeet over his cover; Vent Dash cloud to break his line of sight.
**Late variant: Twin-Iron.** Two revolvers (12 rounds), fans the hammer at 50% HP: a 6-shot burst at ±14°, with a 36 f tell where he crosses his arms and says *"Ah-ha."*

### 5.3 Steam Brute (`steam_brute`)
> A man who signed up to be a stoker and got the boiler fitted directly to his back.

| Stat | Value |
|---|---|
| HP / poise / armor | 220 / 120 / 0.2 |
| Resist | bullets from the front ×0.8; **back boiler hits ×2 damage** |
| Speed | 90 px/s walk, 420 px/s charge |
| Brute Pressure | 0 to 100, separate from poise. Each boiler hit adds +20, any explosion +40. At 100 he **overloads**: 3 s stagger and riposte open, then resets. |
| Loot | gold 30 to 45, coal 2 to 4 |

| Move | Tell | Startup | Active | Recovery | Dmg / poise | Colour | Counter |
|---|---|---|---|---|---|---|---|
| Piston Haymaker | elbow pistons hiss | 22 | 6 | 28 | 30 / 60 | yellow | Parry, then riposte the boiler |
| Double Hammer Slam | both fists raised, a 0.3 s hold | 36 | shockwave r 90 for 8 f | 40 | 26 / 50 | red | Dodge out of the ring or through it. 40 f punish. |
| **Boiler Charge** | steam blasts out of his back, two stomps, a white steam telegraph | 45 | up to 400 px straight | if he hits a wall: **stuck for 150 f**, steaming | 34 / 80 | white | Dodge sideways so he hits a wall. If he hits **iron**, he's stuck **and** his Brute Pressure +25. On a train, he can charge off the side: instant kill. |
| Back Vent | a kettle-whistle noise, 30 f | 30 | cloud r 80 behind him, 2 s | — | 8 per 0.25 s, fire | white | Triggers when Hugh has been behind him for 1.5 s. Step out of the cloud. |

**Explosive death:** if he dies with Brute Pressure above 60, he explodes (r 110, 60 dmg) to everyone, his friends included. The game nudges players to save him for last, or to kill him in the middle of a crowd.
**What he teaches:** weak points, baiting charges, and the Steam Slug.

### 5.4 Urchin Gang (`urchin_gang`)
> Three to five small, fast, extremely rude children in enormous flat caps. The caps are **not hats**, for the purposes of etiquette. They've checked.

The gang spawns as a group of 3 to 5 linked urchins that share a morale value.

| Stat (each) | Value |
|---|---|
| HP / poise | 18 / 8 |
| Speed | 230 px/s darting |
| Loot | each one drops whatever it stole, plus gold 2 to 5 |

| Move | Tell | Startup | Dmg / effect | Counter |
|---|---|---|---|---|
| **Pickpocket** | dashes in on a curve, hand out | 12 f on contact | Steals **3 rounds of reserve** (or 1 dynamite if he's out of rounds), then runs for the nearest edge at 260 px/s | Kill him before he leaves the screen to get it back plus extra |
| Cobble throw | arm wind-up, 20 f | — | 5 dmg; **cancels a reload in progress** if it hits | Hat Tip catches cobbles too (no ammo, +5 Pressure) |
| Dynamite kick | — | instant | Kicks lit dynamite back toward Hugh if it has more than 1.0 s of fuse | Cook it |
| Scatter | a gang member dies | — | The rest scatter for 1 s, then regroup | Shotgun the regroup point |

**"Offer a Shilling":** when an urchin is within 60 px, the interact prompt reads **F: Offer a Shilling**. It costs 5 gold, and the whole gang scrambles for the coin for 2.5 s (they're stunned, and take ×1.5 damage if Hugh is that sort of android). The Ethics Subroutine pings when he does it, and he snoozes it.
**What they teach:** ammo management (they steal your bullets, not your money), quick target switching, and the shotgun.

### 5.5 Optional extra: the Soot Whelp (variant of `dragon_whelp`)
Dragons persist across ages. The Smoggening version has been eating coal. Same moveset as the base whelp, but its breath is a **smoke cone** that lingers 3 s and blocks line of sight, so gunfights get murky. It's weak to the water tower and to Steam Slug. Use it sparingly, in the factory district and on one train car.

### 5.6 Encounter recipes

| Recipe | Mix | Lesson |
|---|---|---|
| Beat Patrol | 2 constables | Whistle interrupts |
| Saloon Standoff | 3 gunslingers in wood cover | Hat Etiquette; shotgun shreds the cover |
| Iron Foundry | 2 gunslingers behind iron + 1 steam brute | Ricochets go both ways; bait the charge into iron |
| Alley Ambush | 1 urchin gang (4) + 1 constable | Reload discipline, Offer a Shilling |
| The Works | 1 brute + 2 gunslingers + 2 constables on a conveyor | Everything at once, with moving cover |

---

## 6. Boss: The Iron Matron (`iron_matron`)

> **The fight:** mission M9 "The Last Train to Modernity". **The boss:** **Prudence Gall, the Railway Baroness** (head of Gall Consolidated), and her armoured flagship locomotive, the *Iron Matron*, which is carrying the city's gold reserve. She insists the engine was named after her. The engine crew insists it's the other way round.
>
> **Where:** it starts where the chapter doc puts it, in the **Grand Roundhouse** in the Cinderyards: Dot blows the depot doors, Hugh walks in, the gate seals, Prudence stokes the Matron. Then the Matron **bursts out of the roundhouse onto the main line** with Hugh clinging to the caboose, and the fight happens on the moving train. That keeps the chapter doc's story beats while giving the age its train fight. The chapter doc's roundhouse turntable arena (its §5) is replaced by this.

### 6.1 Structure

| Segment | HP | Arena | New ideas |
|---|---|---|---|
| **Boarding Run** | no boss bar | 3 cars: caboose → flatbed → bullion boxcar | Crew gauntlet, Tender Mortar, first Low Bridge |
| **Phase I: Board Meeting** | 100% → 60% | passenger car + tender (24 tiles) | Prudence's core moveset, the **Pressure mirror** |
| **Phase II: Runaway Clause** | 60% → 25% | shrinks from 4 cars to 2 over time | Uncoupling, Brake Slams, a grab, double charges |
| **Phase III: Mother Knows Best** | 25% → 0% | tender + engine | She fights from the cab; the engine fights too |
| **Finale: End of the Line** | — | the whole train | Reach the brake. Can't be failed. |

**Boss stats (Normal):** HP 1500, poise 160 (a poise break gives the standard 1.4 s boss stagger and riposte), armor 0.1, resist bullets ×0.9, explosions ×1.2, walk 140 px/s, Bustle Charge 520 px/s.

### 6.2 The Pressure mirror

Prudence has a **Pressure gauge** too, shown under her HP bar. She's the age's mechanic turned around on the player: every big steam move she makes raises her gauge, and the player can **feed it** to make her blow a gasket.

| Source | Her Pressure |
|---|---|
| Each of her steam moves (Bustle Charge, Steam Volley, etc.) | +8 to +15 (listed per move) |
| Hugh shoots her **safety valve** (brass, on the back of her bustle; Phase III: on the engine's dome) | +18 |
| Perfect parry of a melee attack, or a bullet catch from her | +20 |
| She hits iron at the end of a Bustle Charge | +25 |
| Water Tower drench | −40 (bad for you) |

At **100 she blows a gasket**: a big white burst, her hat flies off, and she's stunned for **4 s with the riposte open** (×2.5 riposte damage). Then the gauge resets to 0. On Normal that's roughly once per phase if the player is playing to it, and it's the single best damage window of the fight. It turns the "hit the boss" plan into a "pressure the boss" plan, which is the age's whole personality.

### 6.3 Boarding Run (≈90 s)

- **Caboose:** 2 constables, one with a whistle. Cutscene: the Matron smashes out through the roundhouse's far wall and Hugh, who had politely grabbed the caboose rail to ask a question, is dragged along with it.
- **Flatbed:** 3 gunslingers behind wooden crates, wind, and the **first Low Bridge** at about 30 s.
- **Bullion boxcar:** the interior is an iron ricochet room with 2 gunslingers and an urchin gang. It holds the city's gold reserve; the vault opens after the fight (that's the boss payout in the chapter doc).
- **All along:** from the engine roof, Prudence works the **Tender Mortar**: every 6 s she lobs a red-hot coal bomb. Its landing circle shows for 1.2 s, then r 70, 25 fire damage, and it leaves a burning patch for 3 s. Comedic megaphone lines: *"This is a scheduled service! You are not on the schedule!"*

### 6.4 Phase I — Board Meeting (100% → 60%)

Prudence drops down onto the passenger car's roof with a parasol that's actually a shotgun, a riveted ledger the size of a door, and a steam-powered bustle.

| Move | Tell (what you see/hear) | Colour | Startup | Active | Recovery = **punish** | Dmg / poise | Her PSI | Counter |
|---|---|---|---|---|---|---|---|---|
| **Parasol Buckshot** | the parasol snaps open with a *fwump* and the tip glows | yellow | 32 | 1 (9 pellets, ±17°, 300 px) | **40** (she furls it) | 7 per pellet / 5 | +0 | Dodge through it, or stand behind iron. The Hat Tip catches one pellet. Punish while she furls. |
| **Ledger Slam** | ledger raised overhead with both hands, *"Let me check the figures."* | yellow | 28 | 5 (r 60 in front) | **34** (she reads the page she slammed) | 34 / 50 | +0 | Parry → riposte. Or dodge to the side. |
| **Ledger Sweep** (follow-up 50% of the time) | a half-step turn | yellow | 14 | 5 (180° arc, 80 px) | 30 | 22 / 30 | +0 | A delayed second hit that catches panic rollers. Parry again. |
| **Bustle Charge** | the bustle vents white steam, she lowers her head, a 2-beat whistle | white | 40 | dash 360 px at 520 px/s | 20 on stop; **55 if she hits iron** (stuck, hat askew) | 30 / 70 | +10; **+25 more if she hits iron** | Dodge late and to the side. Stand in front of the iron water tank at the end of the car to bait her into it. |
| **Dividends** | she flips open a coin purse, *"Your share."* | yellow | 36 | ring of 12 red-hot coins at 260 px/s; they **ricochet off iron once** | 24 | 8 each / 4 | +8 | Dodge between coins, or catch one with the Hat Tip (+1 round; the coin is a bullet now, don't ask). |
| **Staff Meeting** (once per phase) | she rings a hand-bell, blue glow | blue | 50 | summons 2 constables from the next car | — | — | +0 | **Any hit during the bell** cancels it. *"I'll take that as a no."* |
| **Hat tell / safety valve exposure** | after each Bustle Charge she turns her back to straighten up for 60 f | — | — | — | — | — | — | Shoot the **valve** on her bustle (r 8): +18 to her Pressure. Ricochet works if she's facing you. |

**Behaviour weights (Phase I):** Buckshot 25%, Ledger Slam 25% (with the Sweep 50% of the time), Bustle Charge 25%, Dividends 15%, Staff Meeting 10% (once, below 80% HP). She doesn't use the same move three times in a row. She keeps to 120–260 px from Hugh, and closes in for the Ledger if Hugh camps behind cover for more than 4 s.

### 6.5 Phase II — Runaway Clause (60% → 25%)

**Transition (4 s, invulnerable):** she yanks the regulator and the engine roars. Speed lines appear, the camera zooms out to 0.85, and *"If you won't get off my train, my train will get out from under you."* The wind doubles (60 px/s, dynamite drift 120 px/s).

New rules:
- **Uncoupling:** every **20 s**, the rearmost car flashes and detaches (3 s warning). The arena goes from 4 cars to 2 (passenger + tender). She times Brake Slams so they come after an uncoupling.
- **Brake Slam:** every 15 to 25 s (1.0 s screech tell). It's lethal when combined with the burning patches from the Tender Mortar ahead of you.
- **Low Bridges:** two scheduled ones, at about 10 s and 40 s into the phase.

New and changed moves:

| Move | Tell | Colour | Startup | Active | Punish | Dmg / poise | Her PSI | Counter |
|---|---|---|---|---|---|---|---|---|
| **Bustle Charge ×2** | as before, but a 3-beat whistle | white | 40, then 24 | two dashes; the second one turns up to 60° toward Hugh | 20, or **70 if the second hits iron** | 30 / 70 each | +10 each, +25 on iron | Dodge the first late. The second tracks, so dodge **toward** her as she turns. |
| **Hostile Takeover** (grab) | she drops the ledger and reaches out with both hands, red glow | red | 30 | lunge 90 px | 45 | 20 + she **throws Hugh 160 px toward the nearest gap** | +0 | Dodge. If you're thrown and you land on a coupling plate you're fine; otherwise you're Thrown Clear. |
| **Steam Volley** | she props the parasol on her shoulder like a rifle and the bustle feeds it, hissing | yellow | 24 between shots | 3 slugs, 700 px/s, aimed at Hugh's predicted position | 50 (the parasol has to cool) | 20 / 25 each | +12 | Catch any of them with the Hat Tip (one round each). Strafe against the lead. |
| Parasol Buckshot, Ledger Slam/Sweep, Dividends | as in Phase I, 15% faster startups | — | — | — | punish windows unchanged | — | — | — |

**Weights:** Bustle Charge ×2 25%, Steam Volley 20%, Ledger 20%, Buckshot 15%, Hostile Takeover 10%, Dividends 10%. Staff Meeting once again, below 45%.

### 6.6 Phase III — Mother Knows Best (25% → 0%)

**Transition (4 s, invulnerable):** she backs into the engine cab, slams the iron door, and talks to the engine like a person: *"Mother. The android."* The engine's whistle answers. The arena is now the **tender plus the engine's walkway**.

Prudence now fights from the cab window, and the **engine is the weapon**. Her HP bar stays (she's the target), and the safety valve moves to the **dome on top of the boiler**. It's hard to see head-on, but it ricochets nicely off the cab's iron roof, and the Courtesy Line shows you how.

| Move | Tell | Colour | Startup | Active | Punish | Dmg / poise | Her PSI | Counter |
|---|---|---|---|---|---|---|---|---|
| **Window Shot** | **her hat appears in the cab window first** (27 f, with a feather and a glint) | yellow | 27 + 24 glint | 1 slug, 900 px/s | 40 | 22 / 20 | +0 | **Shoot the hat.** "Indecent!": she leans **out** of the window for 2.5 s to grab it, takes ×1.3 damage, and the riposte is open the first time per phase. This is the age's signature tell paying off at the finish. |
| **Firebox Breath** | the firebox door clangs open, orange glow, a 1.0 s roar | red | 60 | a cone of fire 50° × 220 px, sweeping 90° across the tender over 2 s | 60 (the door is stuck open: shoot the **water tower lever** if one is in view to douse it) | 14 per 0.25 s, fire | +15 | Stay behind the coal pile (high cover) or outside the sweep. A Water Tower event douses it at once and stuns her 2 s. |
| **Piston Rods** | the connecting rods start glowing on the side being targeted | red | 40 | sweeps the outer tile row on one side of the walkway, 3 passes, 20 f apart | — | 26 / 60 per pass | +8 | Move to the middle row. The walkway is 3 tiles wide, so this squeezes you. |
| **Full Whistle** | the whistle cord pulled: a 1.5 s rising shriek, with the screen edges pulsing | white | 90 | an expanding ring from the cab at 300 px/s, 30 px thick, out to 500 px | — | 18 / 40, knockback 300 toward the rear | +12 | Dodge **through** the ring (its 30 px thickness at 300 px/s is ~6 f of contact, inside your 12 i-frames). Or Vent Dash through it, which looks fantastic. |
| **Cinder Rain** | the smokestack belches black smoke, 1.2 s | red | 72 | 8 landing circles over 2 s, each r 45 | — | 16 each, fire | +10 | Read the circles. They never land on the coal pile. |
| **Brake Slam** | as in Phase II | — | — | — | — | — | — | Brace. It now slides Hugh toward the firebox. |

**Weights:** Window Shot 30%, Firebox Breath 20%, Cinder Rain 20%, Piston Rods 15%, Full Whistle 15%. Low Bridges stop (the line is on a viaduct now). Below 10% she chains Firebox Breath straight into Full Whistle: a 0.5 s gap, telegraphed by her hat appearing and saying *"Mother, now."*

### 6.7 Finale — End of the Line

At 0 HP she blows a final gasket and is flung, unhurt and furious, onto the coal pile. But nobody is driving, and the line loops back toward the Cinderyards, where a sign scrolls past: **BUFFER STOP AHEAD (REINFORCEMENT POSTPONED, FUNDS DIVERTED)**. That's Hugh's own robberies from earlier in the age, coming back.

- A 12 s **sprint along the engine walkway** to the brake lever, past cinders and one final Low Bridge (it's an easy one). No enemies, no boss bar.
- **F: Pull the emergency brake** (the chapter doc's interact). The train screeches to a stop one polite inch from the buffer. Prudence: *"...I'll have the paperwork drawn up."* Then the boiler blows anyway, which hands over to the chapter doc's epilogue (`ind_epilogue`: crater, oil seam, gusher).
- **If the timer runs out:** nobody dies. The Matron hits the buffer at speed, everyone is thrown clear into a coal hopper, and the boiler blows the same way. Same reward and epilogue, without the **On Schedule** bonus (+15% gold). The game shouldn't punish a player with a fail state after a hard boss.

Rewards and story beats belong to the chapter doc. Combat asks for one thing: the boss drops **Prudence's parasol** as a cosmetic hat-slot item for Hugh, because it's funny and because the hat is the age's mascot.

### 6.8 Fairness checklist

- Every damaging move has a tell of at least **24 f** on Normal; red moves have at least **30 f**.
- Nothing chains with less than a 20 f gap unless the second hit is a telegraphed follow-up that gets its own tell (the Ledger Sweep's half-step, the second Bustle Charge's 3rd whistle beat).
- No damage comes from off-screen: the camera zooms out (0.85 in Phase II) so the whole arena is visible, and Mortar circles and Cinder circles always show.
- Being Thrown Clear never kills by itself: it can't take Hugh below 1 HP.
- Each phase has at least one "gift" punish: Bustle-into-iron (55 to 70 f), Indecent (2.5 s), Gasket (4 s).

---

## 7. Difficulty curve across the age

The Smoggening introduces **one new idea at a time**, then mixes them. Districts, missions and weapon sources are the chapter doc's (§2.4, §3.2).

| Step | Where (district) | New idea | Enemy mix | Expected player kit |
|---|---|---|---|---|
| 1 | Town Centre, Brinewharf (M1) | **Revolver** (M1 reward), Six-Count, Hat Tip; blue interrupts | constables (1–2 at a time), a few gunslingers in wooden cover | Revolver + the previous age's melee |
| 2 | Millrow (M2) | **Kettle** (Wattle, `steam_engine`), conveyors, **iron and ricochet** | steam brutes, gunslingers behind iron | + Pressure |
| 3 | The Sootlands (M3) | Ammo pressure, urchins; **dynamite** | urchin gangs + constables; Hat Etiquette tested in tenement alleys | + Dynamite, Offer a Shilling |
| 4 | Gentry Heights, Coalpit Hollow (M6–M7) | Mixed recipes; **shotgun** (M7); Brother Mallet (a `steam_brute` variant mini-boss: same moveset, hammer instead of fists, no Back Vent) | Sergeant and Twin-Iron variants appear | + Shotgun, saber (if bought) |
| 5 | Cinderyards (crime_2, M8) | Trains: couplings, wind, Low Bridge, tunnels | everything, on rails | Everything |
| 6 | Cinderyards, Grand Roundhouse (M9) | Boss | — | Everything |

**Tuning targets (Normal):**
- **Time to kill** a gunslinger with the revolver: 4 body shots (64 dmg vs 60 HP), or 3 with a trick shot. A good player kills one per reload.
- **Hugh's time to die** to a lone gunslinger standing still: about 8 hits at 14 = 112 vs 100 HP, roughly 5 s of exposure. Two gunslingers is the first real danger.
- **Pressure:** a player who's hitting things should reach the Redline about once per 30 s of fighting, and blow a gasket by accident about once every two fights until they learn to vent.
- **Boss length:** 5 to 7 minutes on a first win including the Boarding Run (the chapter doc's target is 4 to 7), 3 to 4 minutes with mastery. The first-try success rate we aim for is 10% to 20% (it's the 4th of 7 bosses).

**Difficulty settings** (shared names across ages):

| Setting | Story | Normal | Hard |
|---|---|---|---|
| Enemy damage | ×0.5 | ×1.0 | ×1.35 |
| Enemy HP | ×0.75 | ×1.0 | ×1.2 |
| Parry and catch windows | +4 f | — | −1 f |
| Tells (all) | ×1.3 | ×1.0 | ×0.85 (never below 20 f) |
| Gasket threshold for the boss | 80 | 100 | 100, and she vents at 90 once per phase |
| Aim assist with lock-on | ±8° | ±4° | ±2° |
| Courtesy Line | 2 bounces | 1 bounce | 1 bounce, only shown after 16 f of aiming |

---

## 8. Comedy and flavour in combat

The combat should land jokes **without slowing anything down**. Barks are short and fire at most once every 6 s per speaker.

**Hugh** (randomised, by situation):
- Firing his first shot: *"Discharging firearm. My Ethics Subroutine would like a word. Snoozed."*
- Trick Shot: *"The wall and I are a team now."* / *"Geometry: undefeated."*
- Bullet catch: *"I believe you dropped this."* / *"Returning to sender. No postage required."*
- Hat shot off: *"Terribly sorry, your hat appears to be elsewhere."*
- Reload (empty): *"One moment, I'm restocking my apologies."*
- Redline: *"Pressure is elevated. So is my mood."*
- Gasket: *"Pardon me. That was my gasket."*
- Offer a Shilling: *"Please spend it on something educational."*
- Thrown Clear: *"I'm fine! Keep going! I'll catch up!"* (He does, on foot, alongside the train.)
- Pistol whip: *"Personal space, please."*

**Enemies:**
- Constable: *"Oi! You can't park that android there!"* · whistle choked: *"PHWEEE-urk."*
- Gunslinger: *"Draw, tin man!"* · reloading: *"Hold that thought."* · hatless: *"DON'T LOOK AT ME!"*
- Steam Brute: *"I am HOT and BOTHERED."* · stuck in a wall: *"...I'm fine. I'm part of the wall now."*
- Urchin: *"Ta very much!"* · scrambling for a coin: *"MINE! MINE! MINE!"*
- Prudence: *"This is a scheduled service!"* · *"Let me check the figures."* · *"Your share."* · *"I'll take that as a no."* · hatless: *"Do NOT bill me for this."*

**Visual gags:** hats spin through the air and land on the nearest person or prop (a crate in a top hat, briefly); a gunslinger who loses his hat in a tunnel strikes a match to look for it (and lights himself up as a target); steam brutes stuck in walls keep their legs running; Hugh's visor shows `o_o` during a Gasket and `^_^` on a trick shot.

---

## 9. Tuning tables (JSON-ready)

Units: **seconds** and **pixels** (40 px per tile). Frames above are these values × 60. Damage `kind`s follow the hit spec in `CONTRACTS.md`. Keys line up with core fields where they exist (`hp`, `maxPoise`, `armor`, `resist`, `speed`, `loot`).

```json
{
  "age": 3,
  "player": {
    "maxHp": 100,
    "maxStamina": 100,
    "staminaRegen": 50,
    "staminaDelay": 0.45,
    "maxPoise": 40,
    "walk": 150,
    "aimWalk": 95,
    "sprint": 215,
    "sprintCost": 14,
    "dodge": { "cost": 22, "dist": 115, "dur": 0.333, "iStart": 0.05, "iEnd": 0.233, "cancelFrom": 0.267 },
    "backstep": { "cost": 14, "dist": 60, "dur": 0.233, "iStart": 0.033, "iEnd": 0.133 },
    "hatTip": { "window": 0.1, "tapMax": 0.133, "whiffRecovery": 0.267, "arc": 2.094, "meleeStagger": 0.6, "catchPressure": 15, "parryPressure": 20, "catchAddsRounds": 1 },
    "aimSettle": 0.133,
    "swap": 0.3,
    "quickdraw": { "window": 0.2, "dmgMult": 1.5 },
    "lockAssistDeg": 4,
    "heal": { "dur": 0.5, "commitAfter": 0.167, "pct": 0.4 }
  },
  "kettle": {
    "max": 100,
    "redline": 80,
    "redlineCreep": 4,
    "leak": 3,
    "leakDelay": 2,
    "gain": { "revolverHit": 3, "shotgunHit": 5, "saberLight": 6, "saberHeavy": 12, "trickShot": 8, "hatOff": 10, "parry": 20, "catch": 15, "nearFirePerSec": 6 },
    "redlineBuff": { "dmgMult": 1.25, "poiseMult": 1.2, "reloadMult": 1.3, "staminaRegenMult": 0.75 },
    "ventDash": { "r": 70, "dmg": 18, "poise": 30, "kind": "fire", "cloudLife": 1.2, "blocksLos": true, "pressureAfter": 20 },
    "gasket": { "stun": 1.0, "dmgMult": 0.5, "pressureAfter": 0 },
    "pressurizedHeavyCost": 40,
    "pressurizedHeavyCharge": 0.5,
    "pistonReload": { "cost": 30, "hold": 0.333, "dur": 0.233, "r": 60, "knock": 200, "poise": 15 }
  },
  "ricochet": {
    "surfaces": ["iron"],
    "bounces": 1,
    "trickShot": { "dmgMult": 1.5, "poiseMult": 2, "hitstop": 0.083, "slowmo": { "scale": 0.6, "dur": 0.25 } },
    "enemyBulletsBounce": true,
    "courtesyLine": { "showAfterAim": 0.133, "color": "#2ec4b6", "dash": [6, 6] }
  },
  "hatEtiquette": {
    "tellTime": 0.45,
    "hatRadius": 7,
    "indecentTime": 1.4,
    "indecentDmgMult": 1.3,
    "reshotExtend": 0.8,
    "reshotSkitter": 80,
    "immune": ["urchin_gang", "steam_brute", "constable"]
  },
  "weapons": {
    "revolver": {
      "type": "ranged", "age": 3, "name": "The Courtesy Six",
      "mag": 6, "reserve": 36, "reserveMax": 60,
      "dmg": 16, "poise": 9, "knock": 60, "kind": "bullet",
      "cooldown": 0.217, "startup": 0.033,
      "spreadHip": 5, "spreadAim": 1.2,
      "speed": 1400, "range": 560, "falloffStart": 380, "falloffMin": 0.6,
      "reload": { "open": 0.167, "perRound": 0.267, "close": 0.1, "perRoundSpeedLoader": 0.2 },
      "ricochet": 1,
      "heavy": { "name": "Fan the Hammer", "interval": 0.083, "spread": 10, "dmg": 13, "poise": 8, "stamina": 15, "moveMult": 0.4, "recovery": 0.2 },
      "pressurized": { "name": "Steam Fan", "spread": 4, "ricochet": 2 },
      "pistolWhip": { "range": 40, "startup": 0.167, "active": 0.067, "recovery": 0.233, "dmg": 10, "poise": 25, "knock": 140, "stamina": 12 }
    },
    "shotgun": {
      "type": "ranged", "age": 3, "name": "The Persuader",
      "mag": 2, "reserve": 16, "reserveMax": 24,
      "pellets": 8, "dmg": 7, "poise": 5, "knock": 30, "kind": "bullet",
      "spreadHip": 11, "spreadAim": 8,
      "speed": 1100, "range": 260, "falloffStart": 120, "falloffMin": 0.3,
      "cooldown": 0.267, "coverDmg": 12, "ricochet": 0,
      "reload": { "open": 0.2, "perRound": 0.367, "close": 0.133 },
      "heavy": { "name": "Both Barrels", "pellets": 16, "spread": 14, "recovery": 0.4, "recoilDist": 90, "recoilDur": 0.133 },
      "pressurized": { "name": "Steam Slug", "dmg": 60, "poise": 70, "knock": 420, "pierce": 2, "range": 500, "shells": 1 }
    },
    "saber": {
      "type": "melee", "age": 3, "name": "The Brigadier's Regret",
      "combo": [
        { "startup": 0.117, "active": 0.067, "recovery": 0.2, "dmg": 14, "poise": 12, "stamina": 14, "shape": "arc", "r": 70, "arc": 1.92 },
        { "startup": 0.1, "active": 0.067, "recovery": 0.2, "dmg": 14, "poise": 12, "stamina": 14, "shape": "arc", "r": 70, "arc": 1.92 },
        { "startup": 0.167, "active": 0.083, "recovery": 0.333, "dmg": 22, "poise": 22, "stamina": 16, "shape": "line", "r": 90, "w": 18, "lunge": 40 }
      ],
      "chainWindow": [0.067, 0.2],
      "heavy": { "startup": 0.333, "chargeMax": 0.667, "active": 0.1, "recovery": 0.433, "dmg": [34, 50], "poise": [40, 60], "stamina": 30, "shape": "arc", "r": 80, "arc": 2.4 },
      "pressurized": { "name": "Kettle Lunge", "dist": 200, "travel": 0.233, "iframes": 0.167, "recovery": 0.4, "dmg": 55, "poise": 80 },
      "block": { "staminaPerHit": 12, "bulletChip": 0.5 },
      "parry": { "meleeWindow": 0.133, "bulletWindow": 0.1, "whiff": 0.3, "returnDmgMult": 2 }
    },
    "dynamite": {
      "type": "throw", "age": 3, "name": "Dynamite",
      "carry": 4, "carryMax": 6,
      "fuse": 2.4, "fuseWarn": 0.6,
      "throwMin": 80, "throwMax": 360, "flight": 0.6, "roll": 30,
      "explode": { "r": 95, "dmg": 75, "edgeDmg": 35, "poise": 90, "knock": 380, "kind": "explosion" },
      "selfDmgMult": 0.5, "skeetRadiusMult": 1.25, "skeetPressure": 8,
      "kickBackIfFuseOver": 1.0, "windDrift": 60
    }
  },
  "enemies": {
    "constable": {
      "hp": 70, "maxPoise": 35, "armor": 0.1, "speed": 120, "chaseSpeed": 170, "r": 14,
      "loot": { "gold": [8, 14] }, "guard": true,
      "attacks": {
        "jab": { "startup": [0.267, 0.2], "active": 0.067, "recovery": 0.3, "dmg": 12, "poise": 15, "telegraph": "yellow" },
        "overhead": { "startup": 0.433, "active": 0.083, "recovery": 0.5, "dmg": 22, "poise": 40, "telegraph": "yellow" },
        "whistle": { "startup": 0.8, "summonDelay": 4, "maxPerConstable": 2, "interruptStagger": 1.0, "heat": 1, "telegraph": "blue" },
        "arrest": { "startup": 0.5, "active": 0.1, "lunge": 60, "recovery": 0.667, "cuffTime": 2, "mashEscape": 1, "confiscateRounds": 5, "telegraph": "red" }
      },
      "variants": { "sergeant": { "hp": 110, "lantern": true, "lanternBlind": 1.0 } }
    },
    "gunslinger": {
      "hp": 60, "maxPoise": 28, "armor": 0, "speed": 150, "r": 14,
      "loot": { "gold": [12, 20], "ammo_revolver": [3, 6] },
      "gun": { "mag": 6, "dmg": 14, "poise": 10, "speed": 900, "glint": 0.4, "interval": 0.3, "burst": [2, 3], "reload": 1.6 },
      "cover": { "seekRadius": 200, "duck": [1.2, 2.0], "hatTell": 0.45 },
      "strafeRange": [240, 360],
      "variants": { "twin_iron": { "mag": 12, "fanAtHpPct": 0.5, "fanShots": 6, "fanSpread": 14, "fanTell": 0.6 } }
    },
    "steam_brute": {
      "hp": 220, "maxPoise": 120, "armor": 0.2, "speed": 90, "r": 22,
      "resist": { "bullet": 0.8 }, "backMult": 2,
      "brutePressure": { "max": 100, "perBackHit": 20, "perExplosion": 40, "perIronCharge": 25, "overloadStagger": 3 },
      "deathExplosion": { "ifPressureOver": 60, "r": 110, "dmg": 60, "kind": "explosion" },
      "loot": { "gold": [30, 45], "coal": [2, 4] },
      "attacks": {
        "haymaker": { "startup": 0.367, "active": 0.1, "recovery": 0.467, "dmg": 30, "poise": 60, "telegraph": "yellow" },
        "slam": { "startup": 0.6, "active": 0.133, "r": 90, "recovery": 0.667, "dmg": 26, "poise": 50, "telegraph": "red" },
        "charge": { "startup": 0.75, "speed": 420, "dist": 400, "dmg": 34, "poise": 80, "stuck": 2.5, "telegraph": "white" },
        "backVent": { "trigger": 1.5, "startup": 0.5, "r": 80, "life": 2, "tick": 0.25, "dmg": 8, "kind": "fire", "telegraph": "white" }
      }
    },
    "urchin_gang": {
      "groupSize": [3, 5],
      "each": { "hp": 18, "maxPoise": 8, "speed": 230, "fleeSpeed": 260, "r": 9 },
      "loot": { "gold": [2, 5] },
      "attacks": {
        "pickpocket": { "startup": 0.2, "stealRounds": 3, "stealDynamite": 1 },
        "cobble": { "startup": 0.333, "dmg": 5, "speed": 420, "cancelsReload": true, "catchPressure": 5 },
        "kickBackDynamite": { "minFuse": 1.0 }
      },
      "scatterOnDeath": 1.0,
      "shilling": { "cost": 5, "range": 60, "distract": 2.5, "dmgTakenMult": 1.5 }
    }
  },
  "train": {
    "carLengthTiles": [10, 14], "carHeightTiles": [5, 6],
    "windOpen": 30, "dynamiteDrift": 60,
    "thrownClear": { "hpPct": 0.2, "offscreen": 1.5, "nonLethal": true },
    "lowBridge": { "warn": 1.5, "sweepSpeed": 900, "dmg": 30, "knockdown": 0.8 },
    "tunnel": { "fadeIn": 1.0, "dur": 4, "darkness": 0.85 },
    "uncouple": { "warn": 3 },
    "brakeSlam": { "warn": 1.0, "slide": 120, "slideDur": 0.4 },
    "waterTower": { "warn": 2, "pressure": -30, "bossPressure": -40 }
  },
  "boss": {
    "iron_matron": {
      "hp": 1500, "maxPoise": 160, "armor": 0.1, "resist": { "bullet": 0.9, "explosion": 1.2 },
      "speed": 140, "isBoss": true,
      "pressure": { "max": 100, "valveHit": 18, "parryOrCatch": 20, "ironCharge": 25, "gasketStun": 4, "riposteMult": 2.5 },
      "phases": [
        { "id": "board_meeting", "hpTo": 0.6, "zoom": 1.0,
          "weights": { "buckshot": 25, "ledger": 25, "charge": 25, "dividends": 15, "staff": 10 } },
        { "id": "runaway_clause", "hpTo": 0.25, "zoom": 0.85, "speedUp": 1.15, "uncoupleEvery": 20, "brakeEvery": [15, 25], "wind": 60,
          "weights": { "charge2": 25, "volley": 20, "ledger": 20, "buckshot": 15, "takeover": 10, "dividends": 10 } },
        { "id": "mother_knows_best", "hpTo": 0, "zoom": 0.85,
          "weights": { "window": 30, "firebox": 20, "cinders": 20, "rods": 15, "whistle": 15 }, "desperationAt": 0.1 }
      ],
      "moves": {
        "buckshot": { "startup": 0.533, "pellets": 9, "spread": 17, "range": 300, "dmg": 7, "poise": 5, "recovery": 0.667, "telegraph": "yellow", "pressure": 0 },
        "ledger": { "startup": 0.467, "active": 0.083, "r": 60, "recovery": 0.567, "dmg": 34, "poise": 50, "telegraph": "yellow", "followChance": 0.5 },
        "ledgerSweep": { "startup": 0.233, "active": 0.083, "r": 80, "arc": 3.14, "recovery": 0.5, "dmg": 22, "poise": 30, "telegraph": "yellow" },
        "charge": { "startup": 0.667, "dist": 360, "speed": 520, "recovery": 0.333, "ironRecovery": 0.917, "dmg": 30, "poise": 70, "telegraph": "white", "pressure": 10, "ironPressure": 25, "valveExpose": 1.0 },
        "charge2": { "startup": [0.667, 0.4], "turnDeg": 60, "ironRecovery": 1.167, "pressure": 10 },
        "dividends": { "startup": 0.6, "count": 12, "speed": 260, "ricochet": 1, "dmg": 8, "poise": 4, "recovery": 0.4, "telegraph": "yellow", "pressure": 8 },
        "staff": { "startup": 0.833, "summon": ["constable", "constable"], "telegraph": "blue", "oncePerPhase": true },
        "takeover": { "startup": 0.5, "lunge": 90, "recovery": 0.75, "dmg": 20, "throw": 160, "telegraph": "red" },
        "volley": { "interval": 0.4, "shots": 3, "speed": 700, "lead": true, "dmg": 20, "poise": 25, "recovery": 0.833, "telegraph": "yellow", "pressure": 12 },
        "window": { "hatTell": 0.45, "glint": 0.4, "speed": 900, "dmg": 22, "poise": 20, "recovery": 0.667, "indecent": 2.5, "telegraph": "yellow" },
        "firebox": { "startup": 1.0, "coneDeg": 50, "range": 220, "sweepDeg": 90, "dur": 2, "tick": 0.25, "dmg": 14, "kind": "fire", "recovery": 1.0, "telegraph": "red", "pressure": 15 },
        "rods": { "startup": 0.667, "passes": 3, "gap": 0.333, "dmg": 26, "poise": 60, "telegraph": "red", "pressure": 8 },
        "whistle": { "startup": 1.5, "ringSpeed": 300, "ringWidth": 30, "range": 500, "dmg": 18, "poise": 40, "knock": 300, "telegraph": "white", "pressure": 12 },
        "cinders": { "startup": 1.2, "count": 8, "over": 2, "r": 45, "dmg": 16, "kind": "fire", "telegraph": "red", "pressure": 10 },
        "mortar": { "every": 6, "warn": 1.2, "r": 70, "dmg": 25, "kind": "fire", "burn": 3 }
      },
      "finale": { "sprint": 12, "onScheduleGoldBonus": 0.15 }
    }
  },
  "difficulty": {
    "story":  { "enemyDmg": 0.5,  "enemyHp": 0.75, "windowBonus": 0.067,  "tellMult": 1.3,  "bossGasketAt": 80,  "assistDeg": 8, "courtesyBounces": 2 },
    "normal": { "enemyDmg": 1.0,  "enemyHp": 1.0,  "windowBonus": 0,      "tellMult": 1.0,  "bossGasketAt": 100, "assistDeg": 4, "courtesyBounces": 1 },
    "hard":   { "enemyDmg": 1.35, "enemyHp": 1.2,  "windowBonus": -0.017, "tellMult": 0.85, "bossGasketAt": 100, "assistDeg": 2, "courtesyBounces": 1, "bossVentAt": 90, "minTell": 0.333 }
  }
}
```

---

## 10. Notes for the builders

These are requests, not edits: the game code belongs to the build thread.

**Combat builder (player and weapons)**
- Per-round reload, Hat Tip, Kettle and Quickdraw all fit inside the player entity: the HUD already reads `mag`, `reserve` and `stamina`; it needs one new field, **`pressure`** (0–100), for the Kettle gauge.
- **Ricochet** can be done inside `Projectile.update` by an `onWall` hook: on a shot-blocked tile, if `map.isIron(tx, ty)` and `bounces > 0`, reflect the velocity on the tile face's normal and decrement. That needs either an `iron` layer in `TileMap` or a `scene.ironProps` list. **Core request:** a `TileMap.iron` boolean grid (or a tile type `T.IRON`), plus an `onWall(scene, tx, ty)` hook on `Projectile` that returns true to keep flying.
- **Courtesy Line:** raycast with the same reflection code, drawn in `drawWorld` while aiming.
- **Hat Tip** catches bullets via the player's `onBeforeHit`: if `info.kind === 'bullet'` and the parry window is live and the source is in front, return `{ caught: true }` and refill a round.

**Enemy builder**
- **Hats:** give gunslingers (and Prudence) a `hat = { x, y, r: 7, state: 'on'|'flying'|'ground' }` that's hit-tested on its own **before** the body during the tell, so a bullet can hit the hat without hitting the man. When the hat comes off: set `state = 'indecent'`, path to the hat, and on pickup go back to cover.
- **Cover:** a prop with `tags: ['cover']`, `material: 'wood'|'iron'|'boiler'`, `hp` (wood 60, boiler 40, iron ∞). A ducked enemy is protected because the prop is a shot blocker; peeking moves the enemy 14 px out from behind it. Boilers burst into a 2.5 s steam cloud (blocks sight, 6 fire per 0.25 s).
- The **muzzle glint** is a `telegraph` with `telegraphColor = '#fff'` for 0.4 s before every gunman shot.

**Boss builder**
- The train is its own scene, proposed id `matron_line`, entered from the Grand Roundhouse cutscene after the `boss_gate` seals (the boss factory can call `scene.travel('matron_line')` after its intro). The arena-size rule (14+ tiles across) is met by the cars in a row (24 tiles in Phase I, 14 at the end of Phase II).
- The scrolling scenery, wind, Low Bridges, tunnels, uncoupling, brake slams and water towers can all live in **one system** (`R.systems` entry `train`) that the boss and the train crimes share.
- `scene.boss` gets one extra field for the HUD: `pressure` (0–100). The HUD draws it as a thin brass bar under the HP bar.

**World builder**
- Smogport needs **iron** surfaces in quantity (docks, factory, rail yards), **conveyor** zones in the factory district, and a few water towers and furnaces as Pressure sources and sinks.

---

## 11. Why this age plays differently from its neighbours

| | Renaissance (before) | **Smoggening** | Modern (after) |
|---|---|---|---|
| Core rhythm | One big shot, long reload, commit | **Six counted shots, reload in slices** | Sustained fire, suppression |
| Cover | Rare, mostly melee terrain | **Central**: hats, ricochets, breakable wood | Hard cover, flanking squads |
| Signature meter | (that age's own) | **Pressure**: aggression with a fuse | (that age's own) |
| Parry | Blade parry | **Hat Tip catches bullets** for ammo | Rarely; dodging and cover |
| Arena | Static ground | **Moving ground** (trains, belts, decks) | Vehicles, verticality |
| Boss | Flying machine | **A train you have to stop** | A tank with a temper |

The Smoggening is the hinge of the campaign: the first age where guns are the main tool, and the last age where melee still matters as much as guns. Its job is to teach **aiming, counting and angles** while keeping the timing-based defence from the earlier ages alive in a new form (the Hat Tip).

---

## 12. Reconciliation with the chapter doc

The chapter doc (`design/ages/04-industrial.md`) and this doc were written in parallel. Where they differ, here's the ruling and the reason. Names, story and economy follow the chapter doc; combat follows this one.

| Topic | Chapter doc | This doc (wins for combat) | Why |
|---|---|---|---|
| Boss cast | Prudence Gall, the Railway Baroness; the Iron Matron | **Same** | Story belongs to the chapter doc. |
| Boss arena | Grand Roundhouse with a turntable and ring track | **Starts** in the Roundhouse, then becomes a fight on the moving Matron (§6) | The age's arena idea is moving ground; a train fight on a train is the payoff. The chapter's story beats (doors, seal, emergency brake, boiler blowing, oil gusher) all still happen. |
| Boss HP | 3,600 | **1,500**, plus the Pressure/Gasket windows and a ~90 s Boarding Run | Sustained revolver dps in this doc is ~30 (16 dmg, 6 rounds per 3.2 s cycle); 1,500 gives a 5 to 7 min first win, which matches the chapter's own 4 to 7 min target. |
| Reload | "Polite Reload": one bar with a gold zone, jam on a miss | **Per-round reload + Piston Reload** (§2.1) | Per-round reloading makes enemy reloads readable on the same rules and gives the Kettle a use. A timing-zone reload is a well-known mechanic from elsewhere; the per-round slice is more our own. |
| Aimed shots | "Focus Shot": a full aim gives ×1.5 dmg | **No Focus Shot.** Aiming gives accuracy and the Courtesy Line; the bonus damage comes from **Trick Shots** and **Quickdraw** | Keeps the reward on angles and swaps, not on standing still. |
| Gun parry | Tap RMB to stun a melee attacker | **Hat Tip**: the same tap also **catches bullets** for ammo (§2.5) | Gives the parry a job in gunfights, not just melee. |
| Gun riposte | "Executive Summary": point-blank shot on a staggered enemy, ×3 | **Adopted as-is.** Any gun shot within 50 px of an enemy with `riposteT > 0` uses `riposteMult: 3`. | Compatible and funny. |
| Melee-then-shot combo | "Punctuation": light, light, shot within 0.3 s is free and ×1.5 | **Replaced by Quickdraw** (§3.1) | Two overlapping bonuses would be one too many; Quickdraw also rewards switching to the saber and back. |
| Enemy gun telegraph | Red dashed aim line 0.5–0.8 s, glint in the last 0.15 s | **Both**: the red aim line is drawn during the 0.4 s glint, and cover-users show the hat first (§2.4) | The aim line helps readability; the hat is the age's signature. |
| Weapon numbers | revolver 22 dmg / 0.32 s; shotgun 7 × 9; dynamite fuse 1.8 s, r 80 | §3.2 and §9 | Tuned together with the Kettle, ricochet and enemy HP in this doc. |
| Weapon sources | revolver M1, dynamite M3, shotgun M7, saber bought for 1,200 | **Same** (§7 follows it) | Progression belongs to the chapter doc. |
| `rifle` | Optional late-age blueprint reward | **Same**; not tuned here, it belongs to the Modern combat doc | — |
| Throwing | Requests a new `throw` input (G) | Either works: G if the core adds it, a quick slot otherwise | No mechanic here depends on it. |
| Steam brute resists | bullet ×0.7, explosion ×1.5, blunt ×1.2 | bullet ×0.8 from the front, **back boiler ×2**, Brute Pressure (§5.3) | The weak point is the point of the enemy. Keep the chapter's explosion ×1.5 as well. |
| Brother Mallet | `steam_brute` variant mini-boss | **Same**; moveset per §7 step 4 | — |
| Tech | `brass_cartridges` = reloadMult ×0.8 | Per-round reload 16 f → 12 f instead (§3.3); three new Arms nodes proposed | The reload system changed. |
