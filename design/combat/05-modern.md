# Age 5 Combat: The Modern Era (Beta)

**Pin. Flank. Punish.**

> "Good news! Everyone here has a gun now. Bad news! Everyone here has a gun now."
> HU-9, Metroburg, 1947 (approximately)

Status: design spec, ready for the combat, enemy and boss builders.
Owner of this doc: Modern combat design thread. This doc **supersedes the combat section of `design/ages/05-modern.md`** (the Modern chapter doc). Story, missions, region layout and tone in that doc stay authoritative. Where the two disagree on combat, this one wins. Section 15 lists every place this doc deliberately departs from the chapter doc's combat section, and what it adopted from it.

Canon it implements (from `CONTRACTS.md` / `core/canon.js`): age index `4`, id `modern`, region `metroburg`, resource `oil`, boss `general_tantrum`, guard `cop`, enemies `cop mobster riot_shield drone`, weapons `rifle smg shotgun revolver grenade` (plus carried-over melee). Anything marked **(proposed id)** is new; the age is fully playable without it, and the integrator decides whether to register it.

---

## 1. The one-paragraph pitch

Every age before this one was a duel: you, a stamina bar, and the thing in front of you. The Modern age is the first age where **the fight is a place**. Bullets are fast, everyone has one, and standing in the open is a mistake you make exactly once. So combat stops being about *who swings first* and becomes about *where you stand, what you hide behind, and who is pinning whom*. You hold enemies down with fire, move while they can't look, hit them from two directions at once to crack them open, and then finish them up close with the same parry-and-punish grammar you've used since the Muck Ages. The cover you hide behind gets chewed apart while you hide behind it. So does theirs.

## 2. What this age owns (and no other age should reuse)

| System | Short version | Why it's only here |
|---|---|---|
| **Destructible cover** | Cover blocks a frontal arc that shrinks as it gets shot apart. | Earlier ages have walls, not *cover*; later ages have energy shields and zero-G, where cover means something else. |
| **Pressure (suppression)** | Near-misses build Pressure. Pinned enemies stop aiming; Broken enemies bolt into the open. Hugh has the mirrored meter, **Composure**. | It's the first age with sustained automatic fire, and suppression is what automatic fire is *for*. |
| **Crossfire** | Damage from two angles at least 70° apart within 1.5 s makes a target **Exposed**: double poise damage, half armor, cover ignored. | Turns "flank" from advice into a number. |
| **Crew commands** | One button pings a target, a spot or a regroup. Your hired crew do it; Nana Throttle's Drive-By rides the same button. | First age with squads. Space Race and Galactic can build on it, but the command grammar debuts here. |
| **Muzzle Check** | Parry a close-range gunshot by slapping the barrel aside: disarm + riposte. On drones it's a **Hijack**. | Earlier ages parry blades; Space Race deflects lasers. Modern parries *the gun*. |

Shared core grammar that stays identical across ages: stamina, i-frame dodge, light/heavy, block/parry timing, lock-on, poise and stagger, riposte crits, hit-stop and screen shake, telegraph glow, flasks, corpse-run gold.

**How it should feel different from the neighbours (assumptions to check against the other age docs):** the Smoggening is about revolvers, steam and one-on-one dueling rhythm; the Space Race is about lasers you can deflect, jetpacks and verticality. Modern is the *ground war in between*: horizontal, positional, loud, team-based.

## 3. The core loop, in one fight

1. **Contact.** A fireteam of three cops opens up. Hugh's Composure ring flickers. He slides into a parked car (cover).
2. **Pin.** Hugh peeks and holds the SMG on the cop behind the mailbox. Near-misses fill her Pressure bar; she ducks and starts blind-firing at nothing.
3. **Flank.** Hugh pings the pinned cop. His Intern, Doris, moves to the bus stop on the right and opens up. Cop is now hit from two angles: **EXPOSED** (a white ring and a little "!?" pops over her).
4. **Punish.** Exposed takes double poise damage. Two rifle rounds stagger her; Hugh closes and executes (riposte ×3.0) with a pistol-whip. "So sorry. You dropped this. It was you."
5. **Adapt.** The car Hugh was hiding behind is at 30% and on fire. He has 2 seconds. He vaults it (i-frames), slides to the next cover, reloading during the slide. Repeat.

Every system below exists to make one of those five beats crunchier.

---

## 4. Signature systems in detail

### 4.1 Destructible cover

Cover props are neutral Actors (`team:'neutral'`, `tags:['cover']`). Bullets that cross them hit them. Hugh and enemies **Snug** against them.

**Snug.** Move into cover and stop (or keep pushing into it) for 0.12 s and you Snug: Hugh flattens against it with a tiny "boop" and a visor `^_^`. While Snug:
- Shots arriving inside the cover's **protected arc** (centred on the direction away from the cover) strike the cover instead of you.
- Walk speed is 80 px/s along the cover edge ("Scoot").
- Composure recovers faster (see 4.2).
- Flask drinking is 0.6 s instead of 0.9 s.

**The arc shrinks.** Every cover piece has HP and three damage stages. The protected arc narrows as it is destroyed, so cover that's being chewed up still *works*, just less, and you can see it happening:

| Stage | HP left | Protected arc (half-angle) | Look |
|---|---|---|---|
| Intact | 100–67% | ±75° | clean |
| Chewed | 66–34% | ±55° | chunks missing, dust puffs |
| Scraps | 33–1% | ±35° | mostly holes, Hugh's legs visible |
| Gone | 0 | none | rubble decal, slows movement 15% |

**Materials** (multipliers on incoming damage to the cover itself):

| Material | Example props | HP | bullet | pellet | explosion | fire | Special |
|---|---|---|---|---|---|---|---|
| `paper` | café table, newspaper stand, hedge | 80 | 1.5 | 1.5 | 3 | 3 | **Concealment, not cover**: bullets pass through at 50% damage. Enemies lose track of you. |
| `glass` | bus stop, phone booth | 40 | 2 | 2 | 4 | 1 | Shatters with a lovely tinkle. Glass shards decal. |
| `sandbag` | sandbag wall | 420 | 0.5 | 0.4 | 1.2 | 0.2 | Doesn't shrink past Chewed until hit by explosives. |
| `sheetmetal` | sedan, delivery van, dumpster | 340 | 1.0 | 1.3 | 1.5 | 1 | **Fuel tank**: at 0 HP catches fire, 2.0 s fuse, then explodes (r 120, 90 dmg, 160 poise). Hugh's bark plays at the fuse. |
| `concrete` | jersey barrier, planter, pillar | 650 | 0.25 | 0.2 | 2.0 | 0 | Crumbles into a smaller `concrete` piece (r ×0.6, 200 HP) once, instead of vanishing. |
| `steel` | armored car, boss tank hull bits | ∞ | 0 | 0 | 0 | 0 | Permanent. Rare, used to give arenas a spine. |

**Vault.** Press Dodge *toward* cover you're Snug to and you vault over it (0.32 s, i-frames 0.06–0.28 s, 10 stamina). Cover you vault over can't be vaulted again for 0.4 s, which stops "vault-spam" pinballing.

**Cover hop.** Press Dodge *along* the cover edge toward another cover piece within 160 px and Hugh does a quick crouched scoot that ends Snug (0.35 s, i-frames 0.05–0.2 s, 12 stamina).

**Why it's fun:** cover is a resource with a visible timer. Players are never safe for long, so they keep moving, and the level visibly scars as fights happen. The enemy's cover rots too, which turns "I can't reach him" into "I'll make him come to me."

### 4.2 Pressure and Composure

**Pressure (on enemies).** Every player round that passes within **56 px** of an enemy, or strikes the cover that enemy is Snug behind, adds that weapon's `pressure` to the enemy. A direct hit adds ×1.5. Pressure decays at 18/s after 1.2 s of quiet.

| Enemy Pressure | State | Behaviour |
|---|---|---|
| 0–49 | **Steady** | Normal: aims, peeks, advances, flanks. |
| 50–99 | **Pinned** | Stays Snug. Only blind-fires (accuracy ×0.35, cadence ×0.6). Will not advance or flank. Visual: hands over head, sweat drops, little grey "zzzt" lines. |
| 100 | **Broken** | Bolts for the next cover piece (or away from Hugh if none) and is **in the open for ~1.2–1.6 s**. Drops one "Hail Mary" wild shot. After reaching cover, gains **Rattled** for 4 s: Pressure gain ×0.5, so you can't lock a target down forever. |

Each enemy has a `nerve` multiplier on Pressure gain: cops 1.0, mobsters 0.55 ("Bravado"), riot shields 0.3, drones 0 (they're drones), bouncers 0.2.

**Composure (on Hugh).** The mirror image, shown as a ring around the reticle that fills and starts a little "BUFFERING…" spinner.

| Source | Composure loss |
|---|---|
| Enemy round passing within 48 px | 6 (×0.4 if Snug and inside the protected arc) |
| Taking a bullet hit | 12 |
| Explosion within 160 px | 25 |

| Composure lost | State | Effect |
|---|---|---|
| 0–39 | **Online** | Normal. |
| 40–79 | **Buffering** | Spread ×1.6, aim settle time ×1.5, stamina regen ×0.75. Visor `o_o`. |
| 80–100 | **Pinned** | As above plus aim sway (±3° at 1.4 Hz). Hugh's Ethics Subroutine pops a tooltip: *"Have you considered not being shot?"* Still full control of movement, rolling and shooting. We never take control away from the player. |

Recovery: 30/s after 1.0 s quiet in the open, 55/s while Snug. A kill restores 30 ("Positive Feedback!"). An execution resets it to zero.

**Why it's fun:** it makes the *volume* of fire matter, not just accuracy. Spraying an SMG at a wall that hides a cop is now a real play. And the player feels pinned without being punished by a stun: the game just tells them, through the reticle, that peeking right now is a bad idea, and lets them choose to smoke out, reposition, or tough it out.

### 4.3 Crossfire and Exposed

The game remembers, per target, the angle and time of the last damaging hit from each **source** (Hugh, each Intern, Hugh's drone, hijacked drones, explosions, a burning car). When a target takes damage from a second source whose angle differs from a hit in the last **1.5 s** by at least **70°**, it becomes **Exposed** for **3.0 s**:

- Poise damage taken ×2.0.
- Armor halved (riot shield's shield arc is ignored by the second source).
- The cover it's Snug behind no longer protects it from *either* source.
- Pressure gain ×1.5.
- Visual: bright white outline pulse and a "!?" above the head. Sound: a rising two-note sting.

Hugh alone can cause Crossfire by **ricochet** (shotgun slug and rifle bash knockback into another enemy counts as a source), by **explosives** (a grenade is its own source), and by **moving fast**: if Hugh himself hits a target from two angles ≥ 70° apart within 1.0 s (a slide around a corner, a vault), it counts. Solo players get there with movement; crew players get there with commands.

**Why it's fun:** "flank him" is the oldest advice in shooters, and here it has a crunchy, visible payoff that plugs straight into the soulslike poise grammar. Exposed → stagger → execution is the age's signature combo.

### 4.4 Crew commands: the Interns

Hugh brings up to **2 crew members** from the economy's crew roster into a mission (the economy owns recruitment and levels; this doc owns how they fight). In-fiction they are the Interns: earnest, under-trained, wildly loyal, deeply unpaid.

**One button, context-sensitive.** `command` (proposed input action, default **C** / pad D-pad up). Hugh points where the reticle is:

| Ping on… | Order | What the Interns do |
|---|---|---|
| An enemy | **Suppress that** | Both fire at it continuously for 4 s from their cover. Their rounds add Pressure and count as a separate Crossfire source. |
| A cover piece | **Move there** | The nearest Intern sprints to it and Snugs. Use it to set up a flank. |
| Ground near Hugh (≤ 120 px) | **Regroup** | Both come to cover near Hugh. |
| Double-tap anywhere | **Go loud** | One Intern throws a grenade at the ping. 25 s cooldown shared. |

With no orders, Interns follow at 80–140 px, Snug to the nearest cover, and shoot whatever Hugh last damaged (accuracy 45%, ×0.6 damage of Hugh's version of their gun).

**Downs.** Interns at 0 HP are **Downed** for 20 s (crawling, saying things like "Tell my manager I was on time"). Hugh revives with `interact` for 1.4 s (interruptible): *"Have you tried turning it off and on again? Oh good, you're back."* If the timer runs out they're out for the rest of the encounter (not dead: they go home and file a complaint; the crew system decides any lasting cost).

**Named crew.** The chapter doc's crew recruit for this age, **Nana Throttle**, doesn't fight on foot: her **Drive-By** (once per checkpoint rest) uses the same `command` button. Hold `command` for 0.4 s and a headlight line previews along Hugh's facing; release to call it. Anything it hits counts as its own Crossfire source, so a Drive-By across a fireteam Exposes everyone Hugh has hit in the last 1.5 s. Generic hired crew use the Intern rules above.

**Solo fallback.** Without crew, the Helpdesk Drone (5.4) and hijacked enemy drones fill the second-angle role. The age is fully beatable solo; crew make it easier and more tactical, not mandatory.

### 4.5 Muzzle Check (this age's parry)

In every age `block` timed right is a parry. In the Modern age, with a gun out, the parry is the **Muzzle Check**: Hugh steps in and politely pushes the barrel aside.

- **Trigger:** an enemy within **110 px** is in the last part of a shot wind-up. Every enemy gun shot at that range has a **red glint** tell (0.35 s for pistols, 0.45 s for SMG bursts and shotguns).
- **Window:** tap `block` in the **0.18 s** before the shot releases (0.24 s on the Polite difficulty).
- **Success:** the shot goes wide; the enemy is **Disarmed** for 2.0 s (can't shoot, will try to melee or flee) and **riposte-open** for 1.2 s. Hit-stop 0.08 s, `parry` fx, `sfx('parry')`, Hugh line from the Muzzle Check pool. Costs 12 stamina.
- **Whiff:** 20 stamina and 0.4 s recovery, during which you're open.
- **Late Check (graze):** pressing within 0.06 s *after* release halves the damage and gives no disarm. Hugh: *"Ow. You're welcome."*
- **Melee:** against batons, fists and bayonets, `block` works as a normal block/parry, same as earlier ages.
- **Sniper shots cannot be checked.** They come from 500+ px away; you can only dodge them.

**Hijack (drones).** A Muzzle Check against a `drone` within 110 px doesn't disarm it: Hugh's antenna touches it and it switches teams for **10 s**. It fights for you, counts as a Crossfire source, and when the time runs out it flies at the nearest enemy and crashes (40 dmg, r 60, 80 poise). *"Hello! You work for me now. The benefits are excellent and entirely imaginary."*

**Executions ("Courteous Takedowns").** Light or heavy on a riposte-open or staggered target within 60 px plays a short sync animation: 0.7 s, Hugh invulnerable, riposteMult **3.0** (2.5 is the core default; this age needs a bigger payoff because enemies hit harder). A different execution per weapon family: pistol-whip, rifle butt, shotgun "complaint resolved", SMG "filed in triplicate" (three stock smacks), fists "firm handshake".

### 4.6 Reload as positioning

Reload is the age's breathing rhythm. Enemies punish it, the player can punish theirs.

- Reload is **interruptible** (rolling, swapping or getting staggered cancels it; rounds already loaded stay loaded for shell-fed guns).
- **Tactical reload** (mag not empty): base time. **Empty reload**: +35% (racking the action).
- **Slide reload:** reloading while sliding or rolling is 25% faster. It's the flashy, correct thing to do.
- **Snug reload:** 15% faster while Snug.
- **Hot swap:** swapping weapons takes 0.25 s. Swapping is faster than reloading; carrying two guns is a real choice.
- Enemies telegraph reloads too (see each archetype). Punishing an enemy reload is the safest way to close distance.

---

## 5. Player moveset (Modern age)

Stamina: max 100 (+ upgrades), regen 40/s after 0.6 s without spending. **Firing guns costs no stamina.** Stamina is for the body; guns cost ammo, attention and Composure.

| Move | Input | Stamina | Timing | Notes |
|---|---|---|---|---|
| Walk | WASD | – | 170 px/s | 110 px/s while aiming, 80 px/s Snug scoot |
| Sprint | Shift | 10/s | 260 px/s | Can't fire while sprinting. Releasing into aim: 0.12 s "settle". |
| Aim | hold RMB | – | settle 0.15 s | Tightens spread to the weapon's aimed value. While Snug, aiming = **Peek** (you lean out and are exposed). |
| Fire | LMB | – | per weapon | Hip-fire uses hip spread. While Snug and not aiming = **Blind-fire**: spread ×2, damage ×0.6, but full Pressure. |
| Bash / weapon heavy | K or Shift+LMB | 14–20 | per weapon | Each gun's heavy is its own thing (table 6). |
| Roll | Space | 24 | 0.40 s, i-frames 0.04–0.26 s | 140 px. Reload continues at ×1.25 speed during it. |
| Slide | Space while sprinting | 18 | 0.45 s, i-frames 0.02–0.24 s | 190 px. Ends Snug if it ends touching cover. Cheaper than a roll to reward momentum. Can fire pistol/SMG during the last 0.2 s. |
| Close Shave | Roll or slide through an enemy round in the first 0.1 s of i-frames | refund 10 | – | Recovers 15 Composure and pops "Pardon me!". No slow-mo: there are too many bullets in this age for it to stay special. Adopted from the chapter doc's bullet dodge, downsized. |
| Vault | Space toward Snug cover | 10 | 0.32 s, i-frames 0.06–0.28 s | Over any cover except `steel` and tall pillars. |
| Cover hop | Space along cover | 12 | 0.35 s, i-frames 0.05–0.2 s | To cover within 160 px. |
| Muzzle Check | tap RMB/L (block) with a gun out, threat in range | 12 (whiff 20) | window 0.18 s | See 4.5. Otherwise RMB is aim. |
| Block / parry | RMB with melee weapon | per melee weapon | standard | Same as earlier ages. |
| Execution | light/heavy on riposte-open target ≤ 60 px | – | 0.7 s, invuln | riposteMult 3.0 |
| Lock-on | Tab / MMB | – | – | With guns: **soft lock**. Aim magnetism 6° toward the locked target, the reticle snaps to it on target switch, and Hugh keeps facing it while rolling. Flick right stick / mouse wheel to cycle. |
| Reload | R | – | per weapon | See 4.6 |
| Swap | X / 1–4 | – | 0.25 s | |
| Throw | G (proposed `throw` action) | 10 | hold to cook | Grenade arc preview with landing ring. Fallback: throwables sit in a quick slot and fire with LMB. |
| Command | C (proposed `command` action) | – | – | See 4.4 |
| Gadget: Helpdesk Drone | V (proposed `gadget` action) | – | 30 s cooldown | See 5.4. Fallback: occupies a quick slot and deploys with LMB. |
| Heal (Coffee flask) | Q | – | 0.9 s (0.6 s Snug) | Heals 45% max HP. "Refreshing! Like a factory reset for the soul." |

Hugh's Modern-age baseline for tuning: **200 max HP** (100 base + expected hp upgrades by this point), dmgMult 1.0. If the economy's upgrade curve lands elsewhere, scale enemy damage, not player HP.

### 5.1 Soft-lock and aim assist

- Mouse: no assist by default; optional 3° magnetism in settings.
- Gamepad: 6° magnetism, 0.7 s "sticky" slowdown when the reticle crosses an enemy, auto-target the nearest enemy inside a 25° cone if the right stick is idle.
- Lock-on with guns never auto-fires and never guarantees hits. Spread still applies.

### 5.2 Recoil in top-down

Top-down has no vertical kick, so recoil is two things you can feel:
1. **Bloom:** each shot adds `bloom` degrees to the current spread, up to `bloomCap`; spread recovers at `recover` °/s.
2. **Drift:** each shot nudges the aim angle by `kick` degrees in a seeded random direction biased one way per weapon (rifle drifts clockwise, SMG wanders). The player pulls against it with the mouse; on pad, half of drift is auto-compensated.
3. **Camera kick:** `scene.shake(amp, .06)` per shot plus a 3–6 px camera push opposite the shot.

### 5.3 Ammo economy

- Each gun has a reserve. Enemies drop ammo for their gun family (`pistol`, `smg`, `rifle`, `shell`, `heavy`), 60% chance, half a mag.
- The `shop` fence sells ammo for gold; `heavy` ammo (rockets) costs **oil**, which ties the age's new resource into combat.
- Checkpoint rest refills reserves to a floor of 3 mags (not full: scavenging matters).
- The fists are always there. Hugh is never truly out of options, just out of good ones.

### 5.4 Helpdesk Drone (Hugh's gadget)

A little quadcopter with a headset. Deploy at the reticle (range 360 px). Lasts **14 s**, 60 HP, flies at z 30 (ignores cover for its own shots, can be shot by enemies).
- **Marks** every enemy within 220 px of it (outlined through walls for 6 s).
- Fires a peashooter: 6 dmg, 0 poise, 5 rounds/s, **Pressure 5 per round**. Weak, but it's a second angle: anything it hits that Hugh hits within 1.5 s from 70°+ off is Exposed.
- 30 s cooldown. Tech-tree upgrades (economy may own these): longer life, a taser burst (40 poise), a second drone.

---

## 6. Weapon list

All damage is per round (shotgun per pellet). `rpm` = rounds per minute. Spread is the half-angle cone in degrees. `pressure` is per round. Bullet speeds are fast but drawn with tracers so the player can read them.

| id | Name | Type | Dmg | Poise | RPM | Mag | Reload tac/empty (s) | Spread hip/aim | Range | Pressure | Heavy (alt) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `revolver` | **Heirloom Six** (carried over) | semi | 34 | 22 | 140 | 6 | 1.9 / 1.9 (per-cylinder) | 3 / 0.8 | 520 | 12 | **Fan the hammer:** dump the rest of the cylinder in 0.6 s, spread 9°. 16 stamina. |
| `service_pistol` (proposed id) | **Complimentary Sidearm** | semi | 22 | 10 | 300 | 12 | 1.1 / 1.5 | 3 / 1 | 520 | 8 | **Pistol-whip:** 28 dmg, 30 poise, 14 stamina, 0.35 s. |
| `smg` | **The Paperwork** | auto | 11 | 4 | 900 | 32 | 1.6 / 2.1 | 5 / 2.5 | 420 | 6 | **Stock smack:** 18 dmg, 26 poise, 14 stamina. |
| `rifle` | **The Persuader** | auto | 30 | 14 | 600 | 30 | 1.8 / 2.4 | 5 / 1.2 | 760 | 9 | **Bayonet lunge:** 44 dmg, 55 poise, 20 stamina, 0.5 s, 80 px lunge. Knockback counts as ricochet Crossfire into another enemy. |
| `shotgun` | **The Customer Service** | pump | 12 ×8 | 6 ×8 | 70 | 6 | 0.45 per shell | 16 / 11 | 260 | 20 | **Doorbreaker slug:** uses 1 shell, 75 dmg, 90 poise, pierces `paper`/`glass` and 1 enemy, ×3 vs shields. |
| `marksman` (proposed id) | **Long-Distance Relationship** | bolt | 95 | 60 | 66 | 5 | 2.6 / 3.2 | 8 / 0.3 | 1100 | 35 (in a 90 px radius) | **Steady:** hold to zero the sway, 25 stamina/s. Pierces 1. |
| `lmg` (proposed id) | **Monday** | auto | 26 | 10 | 750 | 100 | 4.5 / 5.0 | 9 / 4 | 700 | 12 | **Brace:** while Snug + aiming, spread 1° and bloom ×0.3. **Spool:** spread *shrinks* the longer you hold the trigger (−0.25°/shot to 2°). Move ×0.7 while firing. |
| `launcher` (proposed id) | **Strongly Worded Rocket** | single | 140 (r 90) | 200 | 25 | 1 | 3.0 | 2 / 0.5 | 900 | 60 (r 140) | – . Destroys any non-`steel` cover in one hit. Ammo costs oil. |
| `grenade` | **The Sincere Apology** | throw | 110 (r 100) | 160 | – | carry 3 | – | – | 420 throw | 50 (r 160) | Hold to cook, 3.0 s fuse. Bounces off walls (0.5 restitution). It is its own Crossfire source. |
| `smoke` (proposed id) | **Courtesy Fog** | throw | 0 | 0 | – | carry 2 | – | – | 380 | – | 6 s cloud, r 130. Blocks line of sight both ways. Enemies inside lose their target and drop to Pressure 50 (Pinned, confused). |
| `fists` | **Firm Handshake** (always owned) | melee | 14 | 16 | – | – | – | – | 34 | – | Standard light/heavy combo from earlier ages. |
| `saber` | **Swordcane** (re-skin, same id) | melee | – | – | – | – | – | – | – | – | Works as in its age. Melee weapons do not block bullets; only Muzzle Check stops a shot. |

Weapon recoil and handling (JSON in section 11): bloom per shot, bloom cap, recovery, drift kick, move speed while firing, swap time.

**Weapon descriptions (for `desc`):**
- Complimentary Sidearm: "Came free with a parking ticket. Hugh is still contesting the ticket."
- The Paperwork: "Fires fast enough to file a complaint in triplicate."
- The Persuader: "Fires strongly held opinions at 600 per minute. Very persuasive. Mostly the noise."
- The Customer Service: "Resolves all complaints at close range."
- Long-Distance Relationship: "Very committed. Rarely visits. Hits hard when it does."
- Monday: "Long, loud, and nobody gets anything done near it."
- Strongly Worded Rocket: "A complaint letter with a warhead. Please allow 0.3 seconds for delivery."
- The Sincere Apology: "Pull pin. Say sorry. Count to three. Mean it."
- Courtesy Fog: "Gives everyone a moment to reflect. And to be unable to see."
- Firm Handshake: "Establishes trust. Also teeth."

### 6.1 Loadout pacing through the age

Mission ids are from the chapter doc (`design/ages/05-modern.md`).

| Point in the age | Unlocks | What it teaches |
|---|---|---|
| Arrival / M1 ribbon-cutting raid | The Persuader (display case), The Sincere Apology ×3, carried-over revolver and Swordcane | Cover, Snug, peeking, Muzzle Check vs cops, throwing |
| First fence contact | Complimentary Sidearm (proposed) | A sidearm worth hot-swapping to |
| M3 Nana Needs a Ride | Crew in missions, `command`, Nana's Drive-By | Crossfire via crew |
| M4 The Velvet Ultimatum (Mr. Ledger drops it) | The Paperwork | Pressure (the SMG is the suppression gun) |
| Act 2, Duchess's shop | The Customer Service | Close quarters, shield breaking, Hijack range |
| Act 2, oil fields (tech: "Precision Optics") | Long-Distance Relationship (proposed) | Counter-sniping Derrick Snipers |
| Act 3 (tech: "Sustained Fire Doctrine") | Monday (proposed) | Holding lanes in the capture-and-hold fights |
| Boss prep (costs oil) | Strongly Worded Rocket, Courtesy Fog (proposed) | Answers to armor |

---

## 7. Enemy archetypes

All enemies fight in **fireteams** run by a small director. The director hands out **attack tokens**: only N enemies may be in "aimed fire at Hugh" state at once (N = 2 early, 3 mid-age, 4 late). Everyone else peeks, repositions, suppresses Hugh's cover, or flanks. One **flank token** per fireteam: the holder tries to reach a cover piece ≥ 70° off the fireteam's main angle on Hugh (enemies use Crossfire on Hugh too: Hugh can become Exposed, with the same effects).

Every enemy shot obeys the **fairness rules**:
1. Every shot has a tell (glint, sound, or both). No silent shots on-screen.
2. Enemy rounds travel at 520–750 px/s (tracers), slow enough to roll through at mid range.
3. Off-screen enemies may not fire aimed shots. They can suppress cover.
4. At most one unparryable/high-damage tell (sniper glint, grenade, charge) may be "live" against Hugh at a time on Normal.

Damage numbers assume Hugh at 200 HP.

### 7.1 `cop` — the guard (canon)

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 90 | 30 | 0 | 1.0 | 150 |

- **Weapon:** pistol, 3-round bursts (0.18 s apart), 16 dmg, 650 px/s, 22 poise vs Hugh per round. 2.4 s between bursts. Mag 12, reload 1.6 s.
- **Behaviour:** the textbook cover user. Moves cover to cover, peeks for 1.2 s, fires, ducks. Holds the flank token often.
- **Tells:** red glint 0.35 s before each burst; barks "Freeze!" on first sight. **Reload tell:** ducks and pats belt, says "Reloading!" (they're very by-the-book).
- **Radio:** when a cop is the last of its fireteam or at Pressure ≥ 50, it may radio for backup: 4.0 s channel, walkie-talkie glow. Finishing it raises Heat by one step and spawns 2 cops at the nearest road edge. **Interrupt** by staggering or Breaking it.
- **Counters:** suppress (they Break easily), Muzzle Check at close range, interrupt radio.
- **Lines:** "Hands where I can see 'em!" / Hugh: "Both of them? Certainly." · "You have the right to remain silent!" / Hugh: "I'll pass, but thank you for offering."

### 7.2 `mobster` (canon)

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 110 | 25 | 0.1 | 0.55 | 140 |

- **Weapon:** SMG spray, 10-round bursts at 800 rpm, 9 dmg, 14° spread, 600 px/s. Pressure-heavy: 8 Composure per near-miss.
- **Behaviour:** "Stands in the open like he owns the place." Walks forward spraying *at your cover*: mobsters are cover-eaters. Will crouch behind cover only below 40% HP.
- **Tells:** cocks his hat and grins (0.45 s) before a burst. **Reload tell:** 2.2 s, pats every pocket, finds a sandwich first, then the mag. That's the punish window.
- **Counters:** let him empty into your sandbag, then punish the reload. Muzzle Check at close range. His low nerve means suppression is a poor tool; burst damage is the answer.
- **Lines:** "Nobody shoots like me!" (reloading) "…gimme a sec." / Hugh: "Take all the time you need!"

### 7.3 `riot_shield` (canon)

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 160 | 70 | 0.2 | 0.3 | 110 |

- **Shield:** blocks every bullet in a ±75° front arc. The shield has 300 HP (shotgun slug ×3, explosions ×2). Broken shield → he's a slow, angry cop with a baton.
- **Moves:**
  - **Baton combo:** 2–3 swings, 24 dmg each, tell: raises baton 0.4 s. Parryable with melee block or Muzzle Check (counts as melee parry).
  - **Shield charge:** crouch-and-stomp tell 0.6 s, charges 240 px, 34 dmg, knockdown. Dodge sideways. If he hits cover, the cover takes 120 damage and **he's staggered 1.2 s** (punish).
- **Formation:** allies within 60 px behind him use him as moving cover. Fireteams with a shield advance as a phalanx.
- **Counters:** Crossfire (Exposed ignores the shield arc for the second source), grenades over the top, shotgun slug, baiting the charge into cover. Flanking with crew is the intended answer.
- **Lines:** "Move along!" / Hugh: "I would love to. You are in the way."

### 7.4 `drone` (canon)

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 40 | 20 | 0 | 0 | 200, flying, z 40 |

- **Weapon:** 4-round burst, 8 dmg, 700 px/s. Because it fires from above, **cover only protects Hugh at 50%** against drones (half its shots clip the cover's top and still hit).
- **Behaviour:** orbits at 180–260 px, strafes, repositions over cover to deny it.
- **Tells:** rotor pitch rises and a red dot sweeps across the ground toward Hugh (0.5 s).
- **Counters:** shotgun (pellets ×1.5 vs drones), Hijack (Muzzle Check in range), any hit while it's staggered drops it, crashing into whatever it's facing (40 dmg, r 60).
- **Lines:** (beep) / Hugh: "Hi! Big fan of your work. Small fan of your aim."

### 7.5 `sniper` (chapter doc's new id) — Derrick Sniper

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 70 | 20 | 0 | 1.2 | 120 |

- **Weapon:** a visible laser line traces to Hugh for 1.6 s, brightening; the final 0.25 s it **flashes white** and the round fires at 1800 px/s, 85 dmg, 120 poise. **Cannot be Muzzle Checked.** Roll on the flash.
- **Behaviour:** sits on derricks, flare stacks and rooftops (elevated anchor, out of melee reach). The chapter doc's 1.2 s tell is lengthened to 1.6 s here because this sniper hits harder (85 vs 55). Relocates after each shot (exposed for 1.5 s).
- **Counters:** break line of sight (the laser drops if LOS breaks), smoke, suppression (a Pinned sniper restarts its 1.6 s aim), counter-sniping with the marksman rifle, crew "Suppress that".
- **Lines:** "Got a clear shot." / Hugh: "Lovely view up there, I bet!"

### 7.5b `rifleman` (chapter doc's new id) — Grand Army Private

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 100 | 40 | 0.1 | 0.8 | 140 |

- **Weapon:** single rifle shot, 26 dmg, 40 poise, 750 px/s. **1.0 s** red aim line that tightens on Hugh and locks 0.2 s before the shot. Muzzle Checkable at close range like any gun.
- **Behaviour:** a cop who went to boot camp. Uses cover like a cop, but works in fireteams of 3 with a `heckler` as the grenade thrower, and *always* takes the flank token when the fireteam has one free. In Act 3 the rifleman replaces the cop as the citywide responder at top Heat.
- **Counters:** Pressure works (nerve 0.8), but less than on cops. Punish the long aim line by rolling into the next cover; kill the heckler first.
- **Lines:** "Target acquired!" / Hugh: "Lovely to be acquired!"

### 7.6 `bouncer` (proposed id) — melee brute

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 220 | 110 | 0.2 | 0.2 | 130, charge 300 |

- **Purpose:** the cover-breaker. Walks straight at Hugh's cover so the player has to leave it.
- **Moves:**
  - **Haymaker combo:** 2 punches (26 dmg, tell 0.45 s each, parryable).
  - **Lift-and-toss grab:** arms wide, grunts, 0.7 s tell, **unblockable**. If it lands, Hugh is ripped out of cover and thrown 160 px (60 dmg). Dodge it.
  - **Table flip:** picks up a `paper`/`sheetmetal` cover piece and hurls it (40 dmg, r 40). The cover is gone.
- **Counters:** parry the haymakers (he's riposte-open after the second), shotgun stagger, Crossfire. Never stay Snug when he's close.
- **Lines:** "You're not on the list." / Hugh: "I'm on many lists! Mostly wanted ones."

### 7.7 `heckler` (proposed id) — grenadier

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 80 | 25 | 0 | 0.9 | 130 |

- **Weapon:** lobs grenades at Hugh's cover. A landing ring appears on the ground at the target for 1.1 s; 70 dmg center, r 90. Two grenades then a 4 s gap.
- **Purpose:** flushing. A heckler + two cops is the "leave your cover now" encounter. Grand Army fireteams (the chapter doc's riflemen) field one heckler as their grenade thrower.
- **Counters:** priority target. **Shooting a grenade in flight** during its first 0.4 s detonates it in the air at that spot (usually near the heckler). "Return to sender!"
- **Lines:** "Catch!" / Hugh: "I'd rather not, but thank you!"

### 7.8 `middle_manager` (proposed id) — fireteam leader (elite)

| HP | Poise | Armor | Nerve | Speed |
|---|---|---|---|---|
| 140 | 45 | 0.15 | 0 (immune while alive) | 140 |

- Pistol like a cop. Wears a hat with a feather; carries a clipboard.
- **Aura:** fireteam members within 220 px get Pressure gain ×0.5 and +1 attack token.
- **Coordinates:** every 8 s calls a play ("Circle back!" = everyone relocates; "Let's take this offline!" = the flanker moves).
- **Leadership vacuum:** killing him adds **+50 Pressure** instantly to every member of his fireteam. Many of them Break.
- **Counters:** find him (he hangs back), Crossfire him, then watch the team fall apart.
- **Lines:** "Let's circle back on the robot!" / Hugh: "Let's not!"

### 7.9 Emplacements and vehicles

- **MG nest** (proposed prop `mg_nest`): a sandbag ring with a mounted gun and one gunner. 180° front arc, 14 dmg rounds at 900 rpm, overheats after 4 s of fire (3 s cooldown, steam tell). Flank it. Kill the gunner and Hugh can man it with `interact`: infinite ammo, overheat rules apply, Hugh can't move, and enemies will flank *him*.
- **Squad car / sedan** (cover prop, `sheetmetal`): fuel-tank rule from 4.1. Cops arrive in them at Heat ≥ 2.
- **Armored car** (Heat 4, proposed `armored_car`): `steel` hull, roof turret (MG, 180° arc), 600 HP rear hatch. Drives to a spot, deploys 4 cops, then acts as a moving turret. Counters: launcher, grenades through the hatch when it opens to deploy, getting behind it.
- **Getaway chase** (set-piece, owned by missions): Hugh drives, Interns shoot from the windows, Hugh steers to ram (ram = 60 dmg + 100 poise to cars, knocks cops aside). Combat rules (Pressure, Crossfire) still apply to the Interns' fire.

### 7.10 Heat response in Metroburg

The heat tiers and who spawns at each are in the chapter doc (section 7.3) and belong to the economy's heat system. Combat only adds two rules:
- Responders arrive by car at "Breaking News" and above, and the car stays behind as `sheetmetal` cover with a fuel tank.
- At "Martial Law", a responding wave is a fireteam led by a `middle_manager` when that id is registered (otherwise the chapter doc's list stands as is).

### 7.11 The chapter doc's other enemies, under these rules

The chapter doc adds enemies and mini-bosses with their own stats. Their stats stand; here is how this age's systems treat them.

| id | Nerve | Cover use | How the Modern systems apply |
|---|---|---|---|
| `cultist` (Welcome Committee) | 1.5 | none | Fodder swarm. Pressure Breaks them almost instantly (they scatter screaming "WELCOME!"), which makes the SMG a crowd tool. Their "welcome basket" bombs are shootable in flight like heckler grenades. |
| `paparazzi` | – | none | Neutral team. Never hold attack tokens. A camera flash costs 30 Composure (it's very bright). Muzzle Checking a camera confiscates it: no Heat, and he leaves sulking. |
| `getaway_car` | – | is cover | Chase only. The driver window counts as a weak point (×2) and as its own Crossfire angle; tires take 3 hits. |
| `dragon_whelp` | 0 | none | Fire breath ignites `paper` cover and starts `sheetmetal` fuses. Attracted to burning cars. |
| `ledger` (Mr. Ledger, M4 mini-boss) | 0 | kicks a desk over as cover | Keep his moves. Add: his desk is `paper` (concealment only), and his *Compound Interest* buff resets when he's Exposed. |
| `dragon_elder_modern` (Old Smokestack) | 0 | none | Flame and lit oil slicks start every `sheetmetal` fuse in range. Cover matters less here: it's a mobility fight. |

### 7.12 Threat budgets

The director assembles encounters from a budget. Costs: cop 2, mobster 2, drone 1, riot_shield 4, rifleman 2, sniper 3, heckler 3, bouncer 4, middle_manager 3, MG nest 4.

---

## 8. Boss: General Tantrum

**General Augustus Tantrum, in "The Temper", a heavy tank with a temper of its own.** Cast, intro, story stakes and the ending come from the chapter doc (section 8 there); this section owns the fight. He's not a villain so much as a man who peaked at a parade and has been angry ever since. His aide, Staff Sergeant Hatpicker, picks up the hat he keeps throwing.

**Arena:** `boss_arena` at Fort Grumble's parade ground, **18 × 18 tiles** (720 × 720 px), one gate. Layout: bleachers along one side (`steel`, the soldiers in them cheer for whoever is winning), a podium (`concrete`), 6 sandbag clusters (`sandbag`), 4 flagpoles (thin `steel`, good for dodging rams into), 2 parked army jeeps (`sheetmetal`, fuel tanks!). Camera zoom 0.8.

### 8.1 Anatomy (hitboxes)

| Part | HP | Notes |
|---|---|---|
| **Hull (main HP bar)** | 3600 | Armor 0.5 from front (±60°), 0.2 sides, 0 rear. `explosion` ×1.3. The hull can't be staggered. |
| **Turret** | – | Rotates independently, max **1.1 rad/s** (P1), 1.5 (P2), wild (P3). Circling the tank is a real tactic; he has answers. |
| **Left / right treads** | 400 HP, 300 poise each | Destroying one: turn rate halved, ram curves toward the broken side. Stays broken for the rest of the fight. |
| **Rear engine grille** | – | Hits here deal ×2.0 to the hull and count as their own Crossfire angle. Glows when he revs (before rams). |
| **The hatch** | – | When the General is out of the hatch (yelling, Exhausted), his head is a target: ×3 damage to the hull bar, 60 poise to stagger *him* (which cancels his current move). |
| **Megaphone** | 1 hit | A small target on the turret during Megaphone Reinforcements. Hitting it cancels the call: +20 Temper. |

**Temper** (the boss's version of Pressure): a red meter under his HP bar, 0–100.

| Event | Temper |
|---|---|
| Hugh dodges or Muzzle Checks one of his attacks | +6 |
| Weak-point hit (grille, tread) | +8 |
| Tread destroyed | +15 |
| Hit on his head while he's out of the hatch | +40 |
| A Hijacked drone hits him | +10 |
| A jeep explodes within 150 px of him | +30 |
| He lands a hit on Hugh | −8 |

At 100 he throws **THE TANTRUM** (8.4), then he's Exhausted and Temper resets. Temper is how the player *steers* the fight: provoking him on purpose buys the big punish windows, and it's also when he's most dangerous. Temper gain ×1.5 in phase 3.

### 8.2 Moves

Each move: tell → active → recovery. Punish windows in **bold**.

| Move | Phase | Tell | Active | Recovery / punish | Damage | Counter |
|---|---|---|---|---|---|---|
| **Main cannon** | all | Turret locks, barrel glows orange, a dashed aim line, he shouts "FIRE!" (0.9 s; 0.7 s in P2) | Shell 900 px/s, explodes r 80 | 1.2 s reload, **turret can't turn for 0.6 s** | 70 + 140 poise; destroys any non-`steel` cover | Roll sideways on the glow. Never hide behind sandbags in the aim line: he *wants* you to. |
| **Coax MG sweep** | all | Small barrel spins up with a whine and a red sweep line, 0.6 s | 3.0 s sweep across a 90° arc, 12 dmg/round at 600 rpm, 650 px/s | 1.0 s cool-down, **vents steam from the rear (grille open)** | Chews cover: ~250 cover dmg per sweep | Stay Snug behind `concrete`/`steel`; after the sweep, flank to the grille. |
| **Parade March (ram)** | all | Horn honk, treads spin in place 0.8 s, dust, grille glows | Drives straight 600 px at 420 px/s | Hits a wall, bleacher or flagpole: **stunned 2.0 s, hatch pops, riposte-open**. Misses: overshoots, turned away for 1.5 s: free grille hits | 55 + knockdown; flattens cover in the path | Dodge late so he hits something behind you. The main punish setup. |
| **Parade turn** | all | Turret and hull rotate opposite ways with a bugle sting, 0.5 s | 360° hull spin, 1.2 s, pushes everything within 90 px | 0.8 s dizzy | 30 + knockback | His anti-circle-strafe answer. Back off when you hear the bugle. |
| **Hat Toss** | all | He winds up, the hat glows 0.6 s | Hat boomerangs out and back along the same line | – | 15 + 0.5 s stun, twice | Dodge twice. **Skipped if side mission `mod_side_hatpicker` is done**: he reaches for his hat, finds nothing, and cries a little (a free 1.5 s yell window). |
| **Yell** | all | Hatch bangs open, he stands up | 2.5 s of shouting (3.5 s in P3: he's crying now) | **Head exposed the whole time** | – | Shoot the head. Every hit +40 Temper. |
| **Megaphone Reinforcements** | P1+ | He raises the megaphone: "MEN! ASSIST ME!" 1.2 s | 2 `cop`/`rifleman` jog in from the gate (P2+: or 2 `drone`s). Max 4 adds alive. | – | – | Shoot the megaphone to cancel (+20 Temper). Otherwise: Hijack the drones; adds are Crossfire fodder and drop ammo. |
| **Mortar grid** | P2+ | He points at the sky: "ARTILLERY!" 1.0 s; a 3×3 grid of landing rings appears | Rows strike in sequence, 0.4 s apart, r 70 | 1.5 s while he reloads it | 50 each | A safe lane opens in each row. |
| **Landmine pucks** | P2+ | Clunk-clunk as he reverses 0.4 s | Drops 3 mines behind him (blinking, 1.0 s arm time) | – | 60, r 50 | Shoot them: they explode, and hurt *him* if he's within 50 px (+30 Temper). |
| **Barrel stuff** (his weakness) | all | Main-cannon tell with Hugh ≤ 140 px from the barrel | – | Muzzle Check in the window: Hugh stuffs a traffic cone in the barrel. The shell backfires: **stagger 4.0 s, riposte-open**, 300 hull damage | – | The age's parry pays off on the boss. Execution: **"Hatch Knock"**: Hugh climbs on, knocks on the hatch, the General opens it ("WHAT?!"), Hugh bonks him. Base 250 × riposteMult 3.0. |

### 8.3 Phases

**Phase 1, "Parade Rest" (100–65% HP).** Cannon, coax sweep, ram, parade turn, hat toss, megaphone, yells every ~12 s. He's predictable and loud. Teaches: hide from the sweep, dodge the ram into flagpoles, shoot the hatch. Cover gets destroyed fast; by the end of the phase half the sandbags are gone.
- Transition: the tank backs over the podium. *"THAT'S IT! NO MORE PARADE!"* Two sandbag clusters are destroyed. Any jeep that was hit is now on a fire timer.

**Phase 2, "Throwing a Fit" (65–30%).** Adds mortar grid, landmines and drone reinforcements. Turret faster (1.5 rad/s), cannon tell 0.7 s. He tries to keep his front to Hugh and lets the adds flank. Hijacked drones and crew Crossfire are the key tools; the adds are there to *give* the player Crossfire angles on the tank too (an add knocked into the tank by a bayonet lunge counts as a ricochet source).
- Transition at 30% (3 s): a tread breaks for good (if neither was broken yet), the tank catches fire. *"I AM NOT CRYING. THE TANK IS CRYING."* Music switches to a frantic march.

**Phase 3, "Meltdown" (30–0%).** The targeting breaks: the cannon fires at Hugh's *last seen* position, not his current one (so breaking line of sight matters). The hull can only pivot in place (**Pivot Spin**, 1.2 rad/s, 0.6 s grinding tell), so the grille is reachable, but rams chain: if the first misses he immediately revs a second at 520 px/s. Temper fills ×1.5 faster, so Tantrums come more often.
- **The Big Red Button** (once, at 15%): he smashes a glass case and slams a big red button. Everything freezes for 2 s and the arena flashes red. Nothing happens. It was a novelty button. *"...It was a gift."* He's then Exhausted for 6 s: a pure comedy beat that also rewards the player for getting there.

### 8.4 THE TANTRUM (Temper at 100)

- **Tell (2.0 s, unmissable):** music cuts out, he turns red, steam whistles from the exhausts, the bleacher soldiers duck, `G.slowmo(0.7, 0.4)` on start. Hugh's Ethics Subroutine: *"Warning: a man is about to have feelings."*
- **Active (3.0 s):** the turret spins 720° firing the coax in a spiral with two readable 0.4 s gaps per turn, while three mortar shells land on Hugh's last three positions (1.0 s rings).
- **Exhausted (5.0 s):** the hatch pops open and he flops out, panting. Head exposed (×3). Staggering him (60 poise) gives one **Hatch Knock** execution per Exhausted. Then Temper resets, and the next move is always a ram (he's furious).

Tantrums are the player's reward for aggression on weak points. A careful player sees few of them and has a long fight; a bold one sees many and has a short, frantic one.

### 8.5 Fight length and pacing targets

- Target: 5–7 minutes on first clear, 2–3 minutes for an expert. (The chapter doc's 6–9 minutes assumed no Barrel Stuff; this design has more punish tools, so it's a bit shorter.)
- A first-timer should see the first Tantrum within ~70 s of phase 1, and see at least one Barrel Stuff.
- Expected damage split on a first clear: ~40% fire on sides and rear, ~30% head shots while he's out of the hatch, ~20% executions, ~10% explosions (jeeps, mines, grenades).
- A player who never uses the grille, the hatch or Exhausted windows takes ~12 minutes and probably runs out of coffee. That's the lesson.

### 8.6 Defeat

At 0 HP The Temper grinds to a halt and smokes. No death: the boss's `die()` runs as usual (flag `boss_general_tantrum`), then the chapter doc's scene plays: he sits on the turret sulking, Hugh sits beside him and offers him a handkerchief and a job as Head of Planetary Defense.

### 8.7 Boss lines (≤ 140 chars each)

The intro exchange is in the chapter doc. In-fight lines:
- Yelling (random): "I have MEDALS! For things!" · "Do you know how hard it is to parallel park THIS?" · "STOP BEING POLITE AT ME!"
- Hugh during yells: "You seem stressed. Have you tried a deep breath?" · "I hear you. I validate you. I am going to shoot your hatch."
- On Barrel Stuff: Hugh: "Pardon me, there's something in your cannon. It's a cone. I put it there."
- Tantrum tell: "THAT'S IT! I'M GOING TO COUNT TO THREE! ONE!" (he never gets to three)
- Exhausted: "I'm not tired. The TANK is tired." / Hugh: "You're both doing great."
- Hat-less (side mission done): "Where's my... Hatpicker? HATPICKER?" / Hugh: "He's on a well-deserved break!"

---

## 9. Difficulty curve inside the age

One new idea per encounter, then combine. Each row is a tuning target for the mission/world builders placing camps and missions.

Locations and mission ids are from the chapter doc.

| Beat | Where | Budget | Tokens | New idea | Encounter |
|---|---|---|---|---|---|
| 1 | M1, Helpful Industries lobby | 4 | 2 | Cover, Snug, peeking | 2 cops behind desks. A tooltip only appears if the player takes 3 hits in the open. |
| 2 | First bank job | 6 | 2 | Muzzle Check | Cops rush a corridor of teller desks and potted plants (`paper`: concealment is not cover). |
| 3 | M3, the bingo hall | 6 | 2 | Crossfire via crew, Nana's Drive-By | Riot shield + 2 cops. Hard solo, easy with a flank ping or a Drive-By. |
| 4 | M4, the Velvet Club, floor 1–2 | 8 | 2 | Reload punishment | Mobster pairs in a bar; the bar counter is `concrete`. |
| 5 | M4, floor 3: Mr. Ledger | – | – | Pressure (SMG drops here) | Mini-boss from the chapter doc. |
| 6 | Act 2, the studio floor | 10 | 3 | Drones, Hijack, Helpdesk Drone | 3 drones + 2 cops among sets. |
| 7 | Act 2, Gusher Flats (oil fields) | 12 | 3 | Sniper, rifleman | Sniper on a derrick, rifleman fireteam at the pumps. Smoke pickup. |
| 8 | Docks crime | 14 | 3 | Bouncer | Bouncer + mobsters in a crate maze. Paper cover everywhere; he flips it. |
| 9 | Act 3, Pleasantview | 16 | 3 | Middle manager, heckler | Two rifleman fireteams, one manager. Hedges are `paper`. |
| 10 | Act 3, capture-and-hold fights | 18 | 4 | MG nest, armored car | Combined arms; Hugh gets to man an MG nest on defense. |
| 11 | M11, Fort Grumble gate | 22 | 4 | Everything | The General's honor guard. A jeep near the gate teaches the fuel rule before the boss. |
| Boss | Parade ground | – | – | – | General Tantrum |

### 9.1 Difficulty modes (global settings multipliers for this age)

| Setting | Polite | Normal | Unreasonable |
|---|---|---|---|
| Enemy damage | ×0.7 | ×1.0 | ×1.25 |
| Enemy round speed | ×0.85 | ×1.0 | ×1.1 |
| Composure loss | ×0.5 | ×1.0 | ×1.25 |
| Muzzle Check window | 0.24 s | 0.18 s | 0.14 s |
| Attack tokens | −1 | ±0 | +1 |
| Aim assist (pad) | 9° | 6° | 4° |
| Boss Temper gain | ×1.3 | ×1.0 | ×0.85 |

---

## 10. Comedy and feel

### 10.1 Feel checklist (what makes it "top tier")

- **Hit-stop:** 0.03 s on rifle hits, 0.05 s on shotgun hits, 0.08 s on Muzzle Check, 0.12 s on execution, 0.18 s on Barrel Stuff.
- **Screen shake:** per shot 1–3 px; explosions `min(18, r/6)`; cannon 14.
- **Tracers:** every round draws a 2-frame streak; enemy tracers are red-orange, Hugh's teal, Interns' gold. The player can read the whole gunfight from tracer colours.
- **Brass:** spent casings bounce as particles and stay as decals for 6 s. Cover chunks fly off in the material's colour.
- **Audio:** every gun has a distinct pitch; the Pressure states have stingers; Exposed has its two-note rise; Hugh's visor beeps when Composure crosses 40 and 80.
- **The Reticle** is the HUD: spread circle, Composure ring, reload arc, ammo count, Exposed indicator on the target. The player should never need to look at a corner of the screen in a fight.
- **Slow-mo:** `G.slowmo(0.4, 0.5)` on the last kill of an encounter, and on Barrel Stuff.

### 10.2 Hugh's combat barks (pick randomly, max one every 4 s)

- Snug: "Taking a quick break behind this sandbag!" · "This car is now my office."
- Composure Buffering: "My visor is receiving a lot of feedback right now." · "So many opinions, so many bullets."
- Composure Pinned: "Ethics Subroutine suggests leaving. Snoozing for nine minutes."
- Reload: "Restocking! Back in 1.8 seconds." · "One moment, please. Your gunfight is important to me."
- Muzzle Check: "Ah-ah. Not indoors." · "Let me just move that for you." · "Safety first! Yours, mostly."
- Hijack: "Hello! You work for me now."
- Crossfire / Exposed: "Two perspectives! Very healthy." · "Flanking! Like a hug, but worse."
- Execution: "So sorry. You dropped this. It was you." · "Thank you for your patience."
- Car on fire nearby: "That car's warranty is about to expire."
- Intern downed: "Intern down! Nobody tell HR."
- Kill streak (3 in 4 s): "Productivity is UP."

### 10.3 Enemy reactions to Hugh

Enemies reacting to an android in a gunfight is a free joke source. Cops yell "It's the shiny one!", mobsters argue about whether he's "a cop robot or a robot cop", drones occasionally pause to *scan Hugh and say nothing* (0.4 s, a free shot). When Broken, enemies drop lines like "I didn't sign up for robots!" and "My mom said this job was safe!"

---

## 11. Tuning tables (JSON-ready)

These are the numbers above in one place. Units: px, seconds, degrees (convert to radians at load), damage in HP, speeds in px/s.

### 11.1 Systems

```json
{
  "modernSystems": {
    "hughBaseline": { "maxHp": 200, "maxStamina": 100, "staminaRegen": 40, "staminaDelay": 0.6 },
    "movement": { "walk": 170, "aimWalk": 110, "snugScoot": 80, "sprint": 260, "sprintStaminaPerSec": 10, "sprintToAimSettle": 0.12 },
    "roll":   { "stamina": 24, "duration": 0.40, "iframes": [0.04, 0.26], "distance": 140, "reloadSpeedMult": 1.25 },
    "slide":  { "stamina": 18, "duration": 0.45, "iframes": [0.02, 0.24], "distance": 190, "fireAllowedLast": 0.2, "reloadSpeedMult": 1.25, "endsSnug": true },
    "vault":  { "stamina": 10, "duration": 0.32, "iframes": [0.06, 0.28], "revaultLockout": 0.4 },
    "coverHop": { "stamina": 12, "duration": 0.35, "iframes": [0.05, 0.20], "maxGap": 160 },
    "snug": { "enterDelay": 0.12, "contactDist": 14, "flaskTime": 0.6, "reloadSpeedMult": 1.15 },
    "cover": {
      "stages": [
        { "minFrac": 0.67, "halfArcDeg": 75 },
        { "minFrac": 0.34, "halfArcDeg": 55 },
        { "minFrac": 0.01, "halfArcDeg": 35 }
      ],
      "rubbleSlow": 0.15,
      "materials": {
        "paper":      { "hp": 80,  "mult": { "bullet": 1.5,  "pellet": 1.5, "explosion": 3.0, "fire": 3.0 }, "passThrough": 0.5 },
        "glass":      { "hp": 40,  "mult": { "bullet": 2.0,  "pellet": 2.0, "explosion": 4.0, "fire": 1.0 } },
        "sandbag":    { "hp": 420, "mult": { "bullet": 0.5,  "pellet": 0.4, "explosion": 1.2, "fire": 0.2 }, "floorStageWithoutExplosion": 1 },
        "sheetmetal": { "hp": 340, "mult": { "bullet": 1.0,  "pellet": 1.3, "explosion": 1.5, "fire": 1.0 }, "fuel": { "fuse": 2.0, "r": 120, "dmg": 90, "poise": 160 } },
        "concrete":   { "hp": 650, "mult": { "bullet": 0.25, "pellet": 0.2, "explosion": 2.0, "fire": 0.0 }, "crumbleTo": { "rScale": 0.6, "hp": 200 } },
        "steel":      { "hp": null, "mult": { "bullet": 0, "pellet": 0, "explosion": 0, "fire": 0 } }
      }
    },
    "pressure": {
      "nearMissRadius": 56, "directHitMult": 1.5, "decayPerSec": 18, "decayDelay": 1.2,
      "pinnedAt": 50, "brokenAt": 100, "pinnedAccuracy": 0.35, "pinnedCadence": 0.6,
      "brokenExposedTime": [1.2, 1.6], "rattledTime": 4.0, "rattledGainMult": 0.5
    },
    "composure": {
      "nearMissRadius": 48, "nearMissLoss": 6, "snugInArcMult": 0.4, "hitLoss": 12, "explosionLoss": 25, "explosionRadius": 160,
      "bufferingAt": 40, "pinnedAt": 80,
      "buffering": { "spreadMult": 1.6, "settleMult": 1.5, "staminaRegenMult": 0.75 },
      "pinned": { "swayDeg": 3, "swayHz": 1.4 },
      "recoverOpen": 30, "recoverSnug": 55, "recoverDelay": 1.0, "killRestore": 30, "executionReset": true
    },
    "crossfire": { "minAngleDeg": 70, "window": 1.5, "soloWindow": 1.0, "exposedTime": 3.0, "poiseMult": 2.0, "armorMult": 0.5, "pressureMult": 1.5, "ignoresCover": true },
    "muzzleCheck": {
      "range": 110, "window": 0.18, "lateWindow": 0.06, "lateDamageMult": 0.5,
      "stamina": 12, "whiffStamina": 20, "whiffRecovery": 0.4,
      "disarmTime": 2.0, "riposteTime": 1.2, "hitstop": 0.08,
      "hijackTime": 10, "hijackCrash": { "dmg": 40, "r": 60, "poise": 80 }
    },
    "execution": { "range": 60, "duration": 0.7, "riposteMult": 3.0, "invulnerable": true },
    "reload": { "emptyMult": 1.35, "swapTime": 0.25 },
    "flask": { "healFrac": 0.45, "time": 0.9 },
    "helpdeskDrone": { "deployRange": 360, "life": 14, "hp": 60, "z": 30, "markRadius": 220, "markTime": 6, "dmg": 6, "poise": 0, "rps": 5, "pressure": 5, "cooldown": 30 },
    "crew": { "maxInMission": 2, "followDist": [80, 140], "accuracy": 0.45, "dmgMult": 0.6, "suppressTime": 4, "goLoudCooldown": 25, "downedTime": 20, "reviveTime": 1.4, "hp": 120 },
    "aimAssist": { "mouseDeg": 0, "mouseOptionalDeg": 3, "padDeg": 6, "padStickyTime": 0.7, "padAutoConeDeg": 25 },
    "director": { "tokensByBeat": { "early": 2, "mid": 3, "late": 4 }, "flankTokens": 1, "maxLiveBigTells": 1, "offscreenAimedFire": false }
  }
}
```

### 11.2 Weapons

```json
{
  "modernWeapons": {
    "revolver":       { "name": "Heirloom Six", "type": "ranged", "fire": "semi", "dmg": 34, "poise": 22, "rpm": 140, "mag": 6,  "reloadTac": 1.9, "reloadEmpty": 1.9, "spreadHip": 3,  "spreadAim": 0.8, "bloom": 1.5, "bloomCap": 6,  "recover": 10, "kick": 1.2, "speed": 1300, "range": 520,  "pressure": 12, "ammo": "pistol",
                        "heavy": { "kind": "fan", "time": 0.6, "spread": 9, "stamina": 16 } },
    "service_pistol": { "name": "Complimentary Sidearm", "type": "ranged", "fire": "semi", "dmg": 22, "poise": 10, "rpm": 300, "mag": 12, "reloadTac": 1.1, "reloadEmpty": 1.5, "spreadHip": 3,  "spreadAim": 1.0, "bloom": 0.8, "bloomCap": 5,  "recover": 12, "kick": 0.6, "speed": 1200, "range": 520,  "pressure": 8,  "ammo": "pistol",
                        "heavy": { "kind": "bash", "dmg": 28, "poise": 30, "stamina": 14, "time": 0.35, "reach": 34 } },
    "smg":            { "name": "The Paperwork", "type": "ranged", "fire": "auto", "dmg": 11, "poise": 4,  "rpm": 900, "mag": 32, "reloadTac": 1.6, "reloadEmpty": 2.1, "spreadHip": 5,  "spreadAim": 2.5, "bloom": 0.5, "bloomCap": 10, "recover": 14, "kick": 0.5, "speed": 1100, "range": 420,  "pressure": 6,  "ammo": "smg",
                        "heavy": { "kind": "bash", "dmg": 18, "poise": 26, "stamina": 14, "time": 0.35, "reach": 34 } },
    "rifle":          { "name": "The Persuader", "type": "ranged", "fire": "auto", "dmg": 30, "poise": 14, "rpm": 600, "mag": 30, "reloadTac": 1.8, "reloadEmpty": 2.4, "spreadHip": 5,  "spreadAim": 1.2, "bloom": 0.6, "bloomCap": 7,  "recover": 11, "kick": 0.9, "kickBias": "cw", "speed": 1500, "range": 760, "pressure": 9, "ammo": "rifle",
                        "heavy": { "kind": "lunge", "dmg": 44, "poise": 55, "stamina": 20, "time": 0.5, "lunge": 80, "ricochetSource": true } },
    "shotgun":        { "name": "The Customer Service", "type": "ranged", "fire": "pump", "pellets": 8, "dmg": 12, "poise": 6, "rpm": 70, "mag": 6, "reloadPerShell": 0.45, "spreadHip": 16, "spreadAim": 11, "falloffStart": 140, "falloffMin": 0.3, "kick": 2.5, "speed": 1000, "range": 260, "pressure": 20, "ammo": "shell", "vsDroneMult": 1.5,
                        "heavy": { "kind": "slug", "dmg": 75, "poise": 90, "shells": 1, "pierce": 1, "piercesMaterials": ["paper", "glass"], "vsShieldMult": 3 } },
    "marksman":       { "name": "Long-Distance Relationship", "type": "ranged", "fire": "bolt", "dmg": 95, "poise": 60, "rpm": 66, "mag": 5, "reloadTac": 2.6, "reloadEmpty": 3.2, "spreadHip": 8, "spreadAim": 0.3, "swayDeg": 1.5, "speed": 2200, "range": 1100, "pressure": 35, "pressureRadius": 90, "pierce": 1, "ammo": "rifle",
                        "heavy": { "kind": "steady", "staminaPerSec": 25 } },
    "lmg":            { "name": "Monday", "type": "ranged", "fire": "auto", "dmg": 26, "poise": 10, "rpm": 750, "mag": 100, "reloadTac": 4.5, "reloadEmpty": 5.0, "spreadHip": 9, "spreadAim": 4, "spoolPerShot": -0.25, "spoolMin": 2, "braceSpread": 1, "braceBloomMult": 0.3, "moveMultFiring": 0.7, "kick": 0.7, "speed": 1400, "range": 700, "pressure": 12, "ammo": "rifle" },
    "launcher":       { "name": "Strongly Worded Rocket", "type": "ranged", "fire": "single", "dmg": 140, "poise": 200, "explodeR": 90, "rpm": 25, "mag": 1, "reloadTac": 3.0, "reloadEmpty": 3.0, "spreadHip": 2, "spreadAim": 0.5, "speed": 650, "range": 900, "pressure": 60, "pressureRadius": 140, "destroysCover": true, "ammo": "heavy", "ammoCost": { "oil": 2 } },
    "grenade":        { "name": "The Sincere Apology", "type": "throw", "dmg": 110, "poise": 160, "explodeR": 100, "fuse": 3.0, "throwRange": 420, "bounce": 0.5, "carry": 3, "stamina": 10, "pressure": 50, "pressureRadius": 160, "crossfireSource": true },
    "smoke":          { "name": "Courtesy Fog", "type": "throw", "cloudR": 130, "cloudTime": 6, "throwRange": 380, "carry": 2, "stamina": 10, "setsPressureTo": 50 },
    "fists":          { "name": "Firm Handshake", "type": "melee", "dmg": 14, "poise": 16, "reach": 34 }
  }
}
```

### 11.3 Enemies

```json
{
  "modernEnemies": {
    "cop":            { "hp": 90,  "poise": 30,  "armor": 0,    "nerve": 1.0,  "speed": 150, "cost": 2, "guard": true,
                        "gun": { "burst": 3, "burstGap": 0.18, "dmg": 16, "poise": 22, "speed": 650, "spread": 4, "cycle": 2.4, "mag": 12, "reload": 1.6, "tell": 0.35 },
                        "peekTime": 1.2, "radio": { "channel": 4.0, "spawns": 2, "heat": 1 } },
    "mobster":        { "hp": 110, "poise": 25,  "armor": 0.1,  "nerve": 0.55, "speed": 140, "cost": 2,
                        "gun": { "burst": 10, "rpm": 800, "dmg": 9, "poise": 8, "speed": 600, "spread": 14, "tell": 0.45, "mag": 30, "reload": 2.2 },
                        "coverBelowHpFrac": 0.4 },
    "riot_shield":    { "hp": 160, "poise": 70,  "armor": 0.2,  "nerve": 0.3,  "speed": 110, "cost": 4,
                        "shield": { "halfArcDeg": 75, "hp": 300, "mult": { "slug": 3, "explosion": 2 } },
                        "baton": { "hits": [2, 3], "dmg": 24, "poise": 30, "tell": 0.4 },
                        "charge": { "tell": 0.6, "dist": 240, "dmg": 34, "knockdown": true, "coverDmg": 120, "selfStaggerOnCover": 1.2 },
                        "formationRadius": 60 },
    "drone":          { "hp": 40,  "poise": 20,  "armor": 0,    "nerve": 0,    "speed": 200, "flying": true, "z": 40, "cost": 1,
                        "gun": { "burst": 4, "dmg": 8, "poise": 6, "speed": 700, "tell": 0.5 },
                        "orbit": [180, 260], "coverEffectiveness": 0.5, "crash": { "dmg": 40, "r": 60, "poise": 80 } },
    "sniper":         { "hp": 70,  "poise": 20,  "armor": 0,    "nerve": 1.2,  "speed": 120, "cost": 3,
                        "gun": { "aimTime": 1.6, "flash": 0.25, "dmg": 85, "poise": 120, "speed": 1800, "checkable": false },
                        "relocateExposed": 1.5 },
    "rifleman":       { "hp": 100, "poise": 40,  "armor": 0.1,  "nerve": 0.8,  "speed": 140, "cost": 2,
                        "gun": { "burst": 1, "dmg": 26, "poise": 40, "speed": 750, "aimLine": 1.0, "lock": 0.2, "mag": 5, "reload": 1.8 },
                        "fireteam": { "size": 3, "withHeckler": true, "prefersFlankToken": true } },
    "bouncer":        { "hp": 220, "poise": 110, "armor": 0.2,  "nerve": 0.2,  "speed": 130, "chargeSpeed": 300, "cost": 4,
                        "haymaker": { "hits": 2, "dmg": 26, "poise": 35, "tell": 0.45, "riposteAfterParry": true },
                        "grab": { "tell": 0.7, "dmg": 60, "throw": 160, "unblockable": true },
                        "tableFlip": { "dmg": 40, "r": 40, "materials": ["paper", "sheetmetal"] } },
    "heckler":        { "hp": 80,  "poise": 25,  "armor": 0,    "nerve": 0.9,  "speed": 130, "cost": 3,
                        "grenade": { "ring": 1.1, "dmg": 70, "r": 90, "volley": 2, "gap": 4.0, "shootableFor": 0.4 } },
    "middle_manager": { "hp": 140, "poise": 45,  "armor": 0.15, "nerve": 0,    "speed": 140, "cost": 3,
                        "gun": { "burst": 3, "burstGap": 0.18, "dmg": 16, "poise": 22, "speed": 650, "tell": 0.35 },
                        "aura": { "r": 220, "pressureGainMult": 0.5, "bonusTokens": 1 }, "playEvery": 8, "onDeathTeamPressure": 50 },
    "mg_nest":        { "gunnerHp": 90, "halfArcDeg": 90, "dmg": 14, "rpm": 900, "speed": 650, "overheatAfter": 4, "cooldown": 3, "cost": 4, "playerUsable": true },
    "armored_car":    { "hull": "steel", "rearHatchHp": 600, "turretHalfArcDeg": 90, "deploys": 4, "heat": 4 }
  }
}
```

### 11.4 Boss

```json
{
  "general_tantrum": {
    "tank": "The Temper",
    "arena": {"tiles": [18, 18], "camZoom": 0.8, "props": {"bleachers_steel": 1, "podium_concrete": 1, "sandbag": 6, "flagpole_steel": 4, "jeep_sheetmetal": 2}},
    "hull": {"hp": 3600, "armorFront": 0.5, "frontHalfArcDeg": 60, "armorSide": 0.2, "armorRear": 0, "explosionMult": 1.3, "staggerable": false},
    "treads": {"hp": 400, "poise": 300, "brokenTurnMult": 0.5, "brokenRamCurve": true},
    "grille": {"dmgMult": 2.0, "ownCrossfireAngle": true},
    "head": {"dmgMult": 3.0, "poise": 60, "staggerCancelsMove": true},
    "megaphone": {"hits": 1, "temper": 20},
    "turretTurnRate": {"p1": 1.1, "p2": 1.5, "p3": "wild"},
    "temper": {"max": 100, "dodgedAttack": 6, "weakPointHit": 8, "treadBroken": 15, "headHit": 40, "hijackedDroneHit": 10, "nearbyJeepExplosion": 30, "mineSelfHit": 30, "landedHitOnHugh": -8, "p3GainMult": 1.5},
    "tantrum": {"tell": 2.0, "slowmo": [0.7, 0.4], "spinDeg": 720, "time": 3.0, "gapsPerTurn": 2, "gapTime": 0.4, "mortarsOnLastPositions": 3, "mortarRing": 1.0, "exhausted": 5.0, "executionsPerExhausted": 1, "nextMove": "ram"},
    "phases": [
      {"id": "parade_rest", "hpFrac": [1.0, 0.65], "moves": ["cannon", "coax_sweep", "ram", "parade_turn", "hat_toss", "yell", "megaphone"], "yellEvery": 12},
      {"id": "throwing_a_fit", "hpFrac": [0.65, 0.3], "moves": ["cannon", "coax_sweep", "ram", "parade_turn", "hat_toss", "yell", "megaphone", "mortar_grid", "mines"], "cannonTell": 0.7, "maxAdds": 4},
      {"id": "meltdown", "hpFrac": [0.3, 0.0], "moves": ["cannon_lastseen", "coax_sweep", "ram_chain", "pivot_spin", "hat_toss", "yell", "big_red_button"], "yellTime": 3.5}
    ],
    "moves": {
      "cannon": {"tell": 0.9, "shellSpeed": 900, "r": 80, "dmg": 70, "poise": 140, "reload": 1.2, "turretLock": 0.6, "destroysCover": true},
      "coax_sweep": {"tell": 0.6, "time": 3.0, "arcDeg": 90, "dmg": 12, "rpm": 600, "speed": 650, "recovery": 1.0, "opensGrille": true},
      "ram": {"tell": 0.8, "dist": 600, "speed": 420, "dmg": 55, "knockdown": true, "wallStun": 2.0, "opensHatch": true, "riposteOnStun": true, "missTurnedAway": 1.5},
      "ram_chain": {"count": 2, "speed": 520},
      "parade_turn": {"tell": 0.5, "time": 1.2, "r": 90, "dmg": 30, "knock": 500, "recovery": 0.8},
      "pivot_spin": {"tell": 0.6, "turnRate": 1.2},
      "hat_toss": {"tell": 0.6, "dmg": 15, "stun": 0.5, "returns": true, "skipFlag": "mod_side_hatpicker", "hatlessYell": 1.5},
      "yell": {"time": 2.5},
      "megaphone": {"tell": 1.2, "spawn": ["cop", "rifleman"], "altSpawnP2": ["drone", "drone"]},
      "mortar_grid": {"tell": 1.0, "grid": [3, 3], "rowGap": 0.4, "r": 70, "dmg": 50, "recovery": 1.5},
      "mines": {"tell": 0.4, "count": 3, "arm": 1.0, "r": 50, "dmg": 60},
      "big_red_button": {"atHpFrac": 0.15, "freeze": 2.0, "exhausted": 6.0, "once": true},
      "barrel_stuff": {"maxRange": 140, "window": 0.18, "stagger": 4.0, "dmg": 300, "execution": {"base": 250, "riposteMult": 3.0}}
    },
    "defeat": {"flag": "boss_general_tantrum", "death": false, "scene": "chapter doc M12"},
    "targets": {"firstClearMinutes": [5, 7], "expertMinutes": [2, 3], "firstTantrumBySec": 70}
  }
}
```

### 11.5 Difficulty

```json
{
  "modernDifficulty": {
    "polite":       { "enemyDmg": 0.7,  "enemyRoundSpeed": 0.85, "composureLoss": 0.5,  "muzzleWindow": 0.24, "tokenDelta": -1, "padAssistDeg": 9, "temperGain": 1.3 },
    "normal":       { "enemyDmg": 1.0,  "enemyRoundSpeed": 1.0,  "composureLoss": 1.0,  "muzzleWindow": 0.18, "tokenDelta": 0,  "padAssistDeg": 6, "temperGain": 1.0 },
    "unreasonable": { "enemyDmg": 1.25, "enemyRoundSpeed": 1.1,  "composureLoss": 1.25, "muzzleWindow": 0.14, "tokenDelta": 1,  "padAssistDeg": 4, "temperGain": 0.85 },
    "threatCost": { "cop": 2, "mobster": 2, "drone": 1, "riot_shield": 4, "rifleman": 2, "sniper": 3, "heckler": 3, "bouncer": 4, "middle_manager": 3, "mg_nest": 4 },
    "beats": [4, 6, 6, 8, 8, 10, 12, 14, 16, 18, 22]
  }
}
```

---

## 12. How this plugs into the core (notes for the builders)

Nothing here needs a core rewrite. Suggested approach, all inside `js/combat/`, `js/enemies/` (or wherever enemies live) and `js/world/` for props:

- **Cover** = an `Actor` subclass, `team:'neutral'`, `tags:['cover']`, `solid:true`, with `material`, stage-based `halfArc()` and an `onBeforeHit` that applies material multipliers. To make bullets stop at cover, the combat builder's bullet (a `Projectile` subclass, e.g. `ModernRound`) checks `scene.query` along its segment for `cover` entities and resolves the nearest one first. A Snug target behind that cover, inside its arc, is skipped.
- **Near-miss Pressure/Composure:** in the same `ModernRound.update`, query actors within 56 px of the segment and add Pressure once per round per actor (a `Set` on the round).
- **Crossfire:** listen to `bus.on('hit', …)`, keep `target._xf = [{src, angle, t}]`, and set `target.exposedT` when the rule fires. `onBeforeHit` reads `exposedT` to halve armor and double `info.poise`.
- **Muzzle Check:** enemies set `e.shotTell = { t, releaseAt, range }` during wind-ups. The player's block handler looks for any hostile with an active tell within range and a release inside the window.
- **Executions:** reuse `riposteT` and pass `riposteMult: 3.0` in the hit spec.
- **Requested core input actions** (for the integrator): `throw` (G, pad LB), `command` (C, pad D-pad up) and `gadget` (V, pad RB). Fallbacks are listed in section 5 if these don't land.
- **Requested damage kind:** `pellet` for shotgun pellets (or treat as `bullet` with a `pellet:true` flag on the spec; material tables key off it).
- `G.hitstop`, `G.slowmo`, `scene.shake`, `G.fx('muzzle'|'impact'|'explosion'|'parry'|'smoke'|'sparks')` and `G.sfx('gunshot'|'gunshot_heavy'|'reload'|'empty'|'explosion'|'parry'|'riposte')` cover all the feedback.

## 13. Prototype

`design/combat/prototypes/05-modern-gunfight.html` is a single standalone file (no dependencies, open it in a browser) that proves the feel of the core loop: destructible cover with shrinking arcs, Snug/peek/blind-fire, Pressure on enemies and Composure on Hugh, Crossfire with one Intern you can ping, Muzzle Check, roll/slide/vault, reload rules and three enemy types (cop, mobster, riot shield). It's a feel test, not game code, and it is deliberately not wired to the game's modules.

## 14. Open questions for other threads

1. **Input:** can the integrator add `throw`, `command` and `gadget` actions? (Fallbacks exist.)
2. **Economy:** confirm Hugh's expected max HP entering the Modern age (this doc assumes 200) and whether crew levels change Intern stats.
3. **Chapter doc:** its combat section (6), enemy stats (7.1) and boss fight (8.2–8.5) should point here, or be trimmed to story beats. Its car numbers in 3.4 (150 HP, 3 s burn, r 80, 40 dmg) are superseded by `sheetmetal` in 4.1.
4. **Space Race combat:** if it builds on cover and crew commands, it should change them (energy shields that regenerate, zero-G cover), not reuse them as-is. Pressure and Muzzle Check stay Modern-only.

## 15. Reconciliation with the chapter doc

Checked against `design/ages/05-modern.md` (the Modern chapter doc, on its own branch at the time of writing).

**Adopted from the chapter doc:** the tank's name (*The Temper*), the 18 × 18 parade-ground arena with bleachers, podium and flagpoles, the Temper meter that also drops when he lands hits, THE TANTRUM super-attack followed by an Exhausted window, the Hat Toss and its side-mission skip, the Big Red Button gag, the job-offer ending (no death, no on-foot coda), weapon names (The Persuader, The Paperwork, The Customer Service, The Sincere Apology, the Swordcane re-skin), the new enemy ids `rifleman` and `sniper`, crew recruit Nana Throttle and her Drive-By, mission-based unlock points, "Hot Coffee" flasks, cops radioing for backup, mobsters reloading in the open, every enemy shot telegraphed, no sticky cover button.

**Deliberate departures (this doc wins on combat):**

| Chapter doc | This doc | Why |
|---|---|---|
| Bullet Dodge with slow-mo is "the modern parry" | **Muzzle Check** is the parry; the bullet dodge survives as **Close Shave** (stamina refund, Composure back, no slow-mo) | With hundreds of rounds per fight, a slow-mo on every perfect dodge would fire constantly and stop feeling special. Muzzle Check also gives the age a distinct verb (parrying the gun, not the bullet) that the Space Race's laser deflection can't overlap. |
| Active Reload (sweet-spot timing) | Reload is about **positioning**: slide reload, Snug reload, hot swap, interruptible | Keeps the player's eyes on the fight instead of a bar under Hugh, and leaves timing-based reloads free for the Smoggening's revolver if that age wants them. |
| Headshots on all enemies (head circle, ×1.8) | No general headshots; the **hatch** on the boss is the one head target. Skill crits come from Exposed and executions | A 6 px head circle in a top-down view overlaps the body and favors mouse over gamepad. Exposed rewards *positioning*, which is this age's whole idea. |
| Cover: flat −75% damage when within 18 px | Cover blocks a **frontal arc that shrinks** as the cover is destroyed, with materials | Readable at a glance and gives cover a visible timer. |
| Suppression = enemy pop-out delay ×1.5 | Full **Pressure** system (Pinned, Broken, Rattled) plus Hugh's **Composure** | Makes volume of fire a real tactic and lets suppression flush enemies into the open. |
| Rifle is a bolt-action, 5-round precision gun | `rifle` is the automatic generalist; precision lives in the proposed `marksman` | The age's core loop needs a sustained-fire main gun. If `marksman` isn't registered, give `rifle` a semi-auto mode toggle instead. |
| Enemy stats (cop 70 HP, mobster 85, riot 120, sniper 55 dmg/1.2 s) | Section 7 numbers (cop 90, mobster 110, riot 160, sniper 85 dmg/1.6 s) | Tuned together with Pressure, Crossfire and Hugh at 200 HP. |
| Boss: 3,200 HP, 6–9 min | 3,600 HP, 5–7 min | More punish tools (Barrel Stuff, Hijacked drones, crew) shorten fights, so the bar is a little longer. |
| Parked cars: 150 HP, 3 s burn, r 80, 40 dmg | `sheetmetal`: 340 HP, 2 s fuse, r 120, 90 dmg | Cars are a big, scary set piece in a cover shooter; a 2 s fuse with a loud bark is still fair. |
