# Age 2: The Feudal Bit — Combat Design

**Region:** `castlereach` · **Years:** 1250–1450 · **Boss:** `baron_bastion` · **New resource:** iron
**Supersedes:** the combat section of `design/ages/02-feudal.md` (that doc owns story, places and missions; this one owns how fighting works).
**Prototype:** `design/combat/prototypes/02-feudal-plate-and-grip.html` (open it in a browser, no build step).

---

## 1. The pitch in one breath

The Muck Ages were a bar fight. The Feudal Bit is a **war**: people wear **metal**, stand in **lines**, fight **for money**, and give up **when it stops being worth it**.

So this age's combat is about three questions the player asks every few seconds:

1. **"Where is the metal?"** Plate armor covers parts of an enemy. You read it, then pick the right grip and the right angle to beat it. (*Plate & Grip*)
2. **"Who is holding the line?"** You lead a tiny warband, and the enemy fights in formations: shieldwalls, pike braces, crossbow volleys from behind wooden walls. (*Warband & Formation*)
3. **"Is this fight still worth it to them?"** Enemy groups have morale. Break it and they kneel and offer **ransom**, which pays far better than looting a corpse. A crime-funded android who'd honestly prefer nobody got hurt has never had a better business model. (*Morale & Ransom*)

Around those three pillars sit the age's signature toys: the **kite shield** (block, parry, deflect bolts), the **crossbow** (a slow crank-spanned reload with a skill sweet spot), and **Gerald**, a mildly disappointed warhorse who powers **lance charges** whose damage scales with speed.

### Why it's fun (the design bets)

| Bet | What the player feels | Why it's different from the other ages |
|---|---|---|
| Armor is a puzzle, not a damage sponge | "I popped his breastplate off and now he's *soft*." Visible, physical progress on a tough enemy, every fight. | Age 1 enemies are cloth and fur; Age 3 guns make plate obsolete (bolts and bullets punch through). Plate is uniquely Feudal. |
| One sword, three grips | Mid-combo grip switches feel like a fighting-game cancel: edge, edge, swap, *CLANG*. Skill expression without a bigger weapon list. | No other age has a stance system; Renaissance fencing is about parry tempo instead. |
| You command a line, and so do they | Shieldwalls and pike braces turn small fights into tiny battles you can read and break. | Age 1 is a lone scrapper; Age 5+ squads are guns and cover. Formation melee only exists here. |
| Winning without killing pays best | Ransom economy makes "beat them until they quit" the optimal play. The comedy writes itself. | The yield/ransom loop is Feudal-only (later ages use arrests, bribes, bounties). |
| Speed is damage | A lance at full gallop deletes a crossbowman and splinters into confetti. Then pikes punish you for being greedy. | The only mounted melee age. Later ages have vehicles with guns. |

### The tell-colour rule (shared language, please reuse in other ages)

| Colour | Meaning | Player answer |
|---|---|---|
| **Yellow glint** `#ffec5c` | Parryable / blockable attack incoming | Block, parry, or dodge |
| **Red glint** `#e0364c` | Unblockable: grab, crush, charge, ballista bolt | Dodge or get out |
| **Teal outline** `#2ec4b6` | Hugh's scan: an **armor gap** is open right now | Thrust it (half-sword grip, crossbow) |
| **White ring on ground** | Area attack landing zone (bolt rain, oil, trebuchet landing) | Leave, or raise shield for bolt rain only |

---

## 2. What carries over and what changes

The shared grammar from the build plan stays: stamina, i-frame dodge roll, light/heavy chains, block and parry, lock-on, poise and stagger, hit-stop and screen shake, ripostes on staggered or parried targets, readable wind-ups.

What Feudal changes in the shared grammar:

- **Damage kinds matter for the first time.** In Age 1 everything is basically flesh. Here `slash`, `blunt` and `pierce` play very differently against plate.
- **Facing matters.** Plated enemies have a front, a back and side gaps. Heavy knights turn slowly. Flanking is a real verb.
- **The parry button gets a real shield.** One-handed weapons get an active kite shield; two-handers wear it slung on the back as a passive rear guard.
- **Fights end early.** Morale can end a group fight before the last enemy dies.

### Player baseline in this age (assumes typical upgrades by the end of Age 1)

| Stat | Value | Notes |
|---|---|---|
| HP | 140 | `upgrades.hpBonus` adds on top |
| Stamina | 110 | regen 50/s after 500 ms without spending; 25/s while blocking |
| Walk / sprint speed | 165 / 245 px/s | sprint drains 12 stamina/s |
| Dodge roll | 18 stamina, 560 ms total, **i-frames 40–360 ms**, travel 115 px | out of stamina = slow "tired roll": 720 ms, i-frames 80–300 ms |
| Backstep (dodge, no direction) | 10 stamina, 320 ms, i-frames 30–200 ms, 55 px | can cancel into light attack from 200 ms |
| Flask (heal) | 900 ms, heals 50% max HP over 400 ms, cancellable before 300 ms (no heal) | count comes from Age 1 progression |
| Input buffer | 160 ms for light, heavy, dodge; 100 ms for block (so parries stay intentional) | |
| Hit-stop | light 40 ms · heavy 70 ms · plate pop 90 ms · riposte 120 ms · lance at gallop 110 ms | |

All frame data below is in **milliseconds** (60 fps → 1 frame ≈ 16.7 ms). `startup / active / recovery` is the standard split. "Cancel" means the move can be interrupted by the listed action from that time.

---

## 3. Pillar A: Plate & Grip

### 3.1 The armor model

An armored enemy has up to three **plates**. Each plate has **Plate Integrity (PI)**.

| Plate | Covers | When it's hit |
|---|---|---|
| **Front** (breastplate) | the front 150° of the target (±75° from its facing) | normal attacks from the front |
| **Back** (backplate) | the rear 110° (more than 125° from facing) | attacks from behind |
| **Helm** | the head | only **overhead** attacks: heavy attacks, ripostes, the lance, plunging/arc projectiles, and the Baron's trebuchet landing (yes, on himself) |
| *(sides)* | the two ~50° wedges between front and back: **armpit gaps** | always "gap": no plate, ever |

Hit zone uses the attack's travel angle vs the target's facing: `rel = |angleDiff(spec.angle + π, target.face)|`. `rel < 75°` → front, `rel > 125°` → back, otherwise side gap. Overhead attacks (`spec.overhead = true`) hit the helm if it still has PI, otherwise they resolve by angle.

**How each damage kind interacts with an intact plate**

| Kind | HP damage | Plate damage | Poise | Feel |
|---|---|---|---|---|
| `slash` | ×0.25 | ×0.3 | ×0.6 | "tink": sparks, tiny number, Hugh: *"Ah. Armor."* |
| `blunt` | ×0.6 | ×1.5 | ×1.4 | big dull CLONK, plate visibly dents |
| `pierce` (normal) | ×0.4 | ×0.5 | ×1.0 | skids off unless a gap is open |
| `pierce` into an **open gap** | ×1.0 × gap multiplier (weapon-specific, 1.6–2.0) | 0 | ×1.0 | teal flash, satisfying *thk* |
| crossbow bolt (`pierce` + `armorPierce`) | ×0.9 | ×1.0 | ×1.0 | why the Church keeps trying to ban crossbows |
| `fire` | ×0.5 | 0 | ×0.5 | **"Oven Mode"**: plated target takes +4 dmg/s for 3 s (cooking inside the tin) |
| riposte (any kind) | ignores plates | 0 | n/a | ripostes go through the visor. Always. |

**Open gap** means any of: the hit lands in a side wedge; the target is in an attack's **recovery** phase; the target is **staggered**; or that plate is already gone. While a gap is open on a locked target, Hugh's scan outlines that spot in teal.

**Plate pop.** When a plate's PI reaches 0 it flies off with a physics arc, a 90 ms hit-stop and a big clang. The target loses 25% of its `maxPoise` per plate lost (so a fully stripped knight is staggerable by normal combos). Popped plates stay on the ground as pickups worth **1 iron** each ("Recycling is a moral good," says Hugh). This is the age's resource hook: fighting knights well literally funds the forges.

**Hugh's Diagnostic Scan** (always on while locked on, no button): plates are tinted by integrity (green → amber → red), and the readout shows one dry line on each pop or gap: `PLATE INTEGRITY: 0%. THANK YOU FOR YOUR PATIENCE.`, `GAP DETECTED (LEFT ARMPIT). SORRY.`

### 3.2 The longsword's three grips

The longsword (the age's headline weapon, granted at the Smithy mission early in Castlereach) has three grips. **Tap Swap (X)** cycles them: **Edge → Half-sword → Hammer → Edge**. The HUD weapon slot shows the current grip as a little icon of how Hugh is holding it.

- **Edge grip** (*slash*, default): fast, wide arcs, best vs cloth, dogs, crowds, and stripped knights.
- **Half-sword grip** (*pierce*): left hand on the blade, short precise thrusts. Hunts gaps. Can pry shields aside.
- **Hammer grip** (*blunt*): Hugh flips the sword and swings it by the blade so the crossguard hits like a pick. Slow, enormous plate and poise damage. Hugh calls it *"holding it wrong, on purpose."*

**Grip swap:** 220 ms from neutral, costs 6 stamina, Hugh stays mobile.

**Switch Strike (the skill tech):** if an attack **connects**, pressing Swap during the first 200 ms of its recovery cancels the rest of that recovery and makes the next attack's startup 60 ms faster. The combo string continues in the new grip (so `Edge L1 → swap → Hammer L2` is a real string). This is the age's signature skill expression: hammer the breastplate off, switch, and finish fast with the edge, without dropping the chain.

### 3.3 Player moveset and weapons

**Longsword, Edge grip** (two-handed; reach 62 px; arc 120°)

| Move | Startup | Active | Recovery | Stamina | Dmg (kind) | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Light 1 | 180 | 90 | 260 | 14 | 24 slash | 14 | cancel into dodge from recovery 120 |
| Light 2 | 160 | 90 | 280 | 14 | 26 slash | 15 | |
| Light 3 (spin cut) | 240 | 120 | 420 | 18 | 34 slash | 24 | 300° arc, hits everything around |
| Heavy (tap) | 520 | 110 | 520 | 30 | 48 slash | 40 | overhead → hits helm |
| Heavy (charged, hold up to +600) | 520+600 | 110 | 560 | 38 | 77 slash | 65 | hyper-armor from 300 ms into the hold |
| Sprint attack (lunge cut) | 220 | 100 | 360 | 18 | 30 slash | 26 | +60 px travel |
| Roll attack | 140 | 80 | 320 | 12 | 20 slash | 12 | |
| Riposte | 600 (invuln) | | | 0 | 24 × 3.0 | — | ignores plates |

**Longsword, Half-sword grip** (reach 50 px; narrow line, width 18 px)

| Move | Startup | Active | Recovery | Stamina | Dmg (kind) | Poise | Gap mult | Notes |
|---|---|---|---|---|---|---|---|---|
| Light 1 (thrust) | 140 | 60 | 240 | 12 | 18 pierce | 10 | ×1.8 | |
| Light 2 (thrust) | 140 | 60 | 260 | 12 | 18 pierce | 10 | ×1.8 | |
| Light 3 (bind and wrench) | 260 | 120 | 380 | 16 | 22 pierce | 35 | ×1.8 | vs a shield: **pries it aside**, guard broken for 900 ms |
| Heavy (Gap Seeker lunge) | 380 | 80 | 480 | 26 | 42 pierce | 30 | ×2.0 | 140 px lunge; auto-aims to the nearest open gap within 20° |
| Sprint attack | 200 | 80 | 340 | 16 | 24 pierce | 18 | ×1.8 | |
| Roll attack | 120 | 60 | 300 | 10 | 16 pierce | 8 | ×1.8 | |

**Longsword, Hammer grip** (reach 58 px; arc 70°)

| Move | Startup | Active | Recovery | Stamina | Dmg (kind) | Poise | Plate mult | Notes |
|---|---|---|---|---|---|---|---|---|
| Light 1 | 300 | 90 | 420 | 20 | 22 blunt | 30 | ×1.5 | |
| Light 2 | 320 | 90 | 460 | 20 | 24 blunt | 32 | ×1.5 | |
| Heavy (the Assertive Stroke) | 620 | 120 | 620 | 36 | 60 blunt | 80 | ×2.0 | overhead; hyper-armor 250–740 ms; helm hit → target **Dazed** 1.2 s (bell sfx, Hugh: *"Did that ring?"*) |
| Sprint attack | 280 | 100 | 460 | 22 | 30 blunt | 45 | ×1.5 | |
| Roll attack | 220 | 80 | 400 | 16 | 18 blunt | 26 | ×1.5 | |

**Warhammer** (two-handed; swap flips the head between **Face** (blunt) and **Beak** (pierce), 300 ms)

| Move | Startup | Active | Recovery | Stamina | Dmg | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Light 1/2 (face) | 340 | 100 | 440 | 22 | 34 blunt | 34 | plate ×1.6 |
| Light 1/2 (beak) | 320 | 90 | 440 | 22 | 30 pierce | 28 | gap ×1.8 |
| Heavy (either side) | 700 | 130 | 640 | 44 | 70 | 95 | overhead; hyper-armor 300–830 |
| Sprint attack | 300 | 110 | 500 | 24 | 40 | 50 | |

The warhammer is the "patient" pick: it doesn't need grip juggling, it just wins every armor trade slowly. Good for players who don't want the swap tech.

**Sword & board** (any one-handed weapon + kite shield; in this age `rusty_sword`, reforged at the smith as the *Slightly Less Rusty Sword*, and `club`)

| Move | Startup | Active | Recovery | Stamina | Dmg | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Light 1/2/3 (sword) | 150 | 80 | 220 | 11 | 18 / 19 / 24 slash | 11 | fastest melee in the age |
| Light (club) | 200 | 90 | 280 | 13 | 20 blunt | 20 | plate ×1.3 |
| Heavy | 420 | 100 | 460 | 24 | 36 | 32 | overhead |
| **Shield bash** (block + light) | 200 | 80 | 340 | 16 | 8 blunt | 35 | knock 220; **breaks a shieldwall link** and enemy block stance |
| Attack from block (block + heavy): **guard thrust** | 180 | 70 | 300 | 14 | 20 pierce | 14 | can be done while shield stays half-raised (50% block on front during startup) |

### 3.4 The kite shield (offhand, always equipped once earned)

The shield is gained in the first Castlereach mission. Where it lives depends on the main weapon:

- **One-handed weapon:** shield on the arm. Full active block, generous parry.
- **Two-handed weapon:** shield **slung on the back**. It passively blocks **projectiles** hitting Hugh's back (rear 120°) for free, and it eats one melee hit from behind per 4 s (70% reduction). Blocking uses the weapon instead.

| Action | Shield (one-hander) | Weapon block (two-hander) |
|---|---|---|
| Raise time | 80 ms | 100 ms |
| Frontal coverage | 120° | 90° |
| Damage blocked | 100% | 70% |
| Stamina per blocked hit | incoming dmg × 0.7 | incoming dmg × 1.0 |
| Move speed while blocking | 55% | 50% |
| **Parry window** (from block press) | **170 ms** | **110 ms** |
| Whiffed-parry lockout | 350 ms (stays in block, can't re-press) | 350 ms |
| Guard break (stamina hits 0 while blocking) | 900 ms stagger, open to riposte | same |

**Parry results**

- vs **melee (yellow tell):** attacker staggers 900 ms and is open to riposte for 1.2 s (`riposteT = 1.2`). Hit-stop 80 ms, golden spark ring.
- vs **crossbow bolt or arrow:** the projectile is **deflected** (`Projectile.deflect`) toward the locked target, or the nearest enemy within 30° of Hugh's aim, or straight back at the shooter. Deflected bolts keep `armorPierce`. Hugh: *"Returning this to sender. No signature required."*
- vs **red tells:** parry fails and you eat the hit. Red means move.

### 3.5 Crossbow (`crossbow`)

The crossbow is slow, brutal and **the best plate-killer in the age** when it lands. Its identity is the **spanning crank**.

| Property | Value |
|---|---|
| Aim | hold Block (RMB) to aim: 45% move speed, accuracy cone shrinks 14° → 2° over 350 ms |
| Fire | Light while aiming: 60 ms release, bolt speed 900 px/s, range 650 px |
| Hip fire | Light without aiming: 14° cone |
| Bolt | 55 pierce, `armorPierce`, poise 45, knock 120; vs **wings** of flyers: counts as wing damage (see wyvern) |
| Magazine | 1 |
| **Spanning (reload)** | hold Reload (R): crank meter fills over 1600 ms, move speed 50%, can't dodge without cancelling |
| **Clean Span** | release R while the meter is between **60% and 75%** → reloads instantly at that point (≈1000–1200 ms) and the next bolt is **Overwound**: +25% damage, +40% poise |
| Early release | below 60%: progress is kept (resume where you stopped), no bonus |
| Overrun | holding to 100% reloads normally, no bonus |
| Interrupted | taking a hit while spanning loses 50% of the meter |

Bolt types (economy/tech gate): **standard**; **bodkin** (plate ×1.6, dmg ×0.9); **fire bolt** (needs firepot tech; ignites oil and triggers Oven Mode). Upgrade *Integrated Windlass* (tech tree) shortens spanning to 1100 ms and moves the sweet spot to 55–72%.

**Carried over from Age 1:** `sling` (cheap stun: a sling stone that hits a crossbowman **mid-span resets their crank**), `firepot` (fire throwable; lights oil, cooks plated knights), `fists`, `club`.

---

## 4. Pillar B: Warband & Formation

### 4.1 Retainers

Hugh can field up to **3 retainers** in combat. Hiring, wages and roster belong to the Economy builder's crew system (`crew`); combat owns how they fight. Feudal retainers:

| Retainer | HP | Role | Behaviour |
|---|---|---|---|
| **Spearman** | 90 | line fighter | pokes at range 80 (14 pierce, 500 ms tell, slower than enemy pokes so the player feels faster); braces against cavalry when ordered to Hold |
| **Crossbower** | 60 | ranged | fires every 2.8 s at the focus target (30 pierce, armorPierce); spans visibly |
| **Mags Quarrell** (named recruit, Story/Economy's crew) | 70 | ranged leader | an invoicing crossbow mercenary. Fights as a Crossbower with her **Overwatch** perk: every 12 s she fires a marked bolt at the focus target that pins it (300 ms flinch) and counts as `overhead`. While she's in the warband, Volley's cooldown drops to 6 s. She bills Hugh for each Volley (2 gold, itemised) |
| **Pavise bearer** | 120 | shield | carries a big wooden pavise; on Hold, plants it: a 60 px wall that **blocks all projectiles** and enemy pokes; also blocks bolt rain for anyone behind it |

Retainers deal modest damage (about 0.6× Hugh's light) but they add **poise pressure** and, more importantly, **take aggro and hold lines**. They are not meant to carry fights. They make the player feel like a commander.

**Downed, not dead.** A retainer at 0 HP is *Downed*: they sit on the ground holding a sign that says "OW". Hugh revives with Interact held 1.5 s (*"Have you tried turning it off and on again?"*). Anyone still downed when the fight ends gets back up at 30% HP, grumbling. A retainer downed three times in one outing goes home on "medical leave" until the next rest, which costs gold to cover (economy hook: `G.spend({gold: 15})`).

### 4.2 Orders (the order wheel)

**Hold Swap (X) for 250 ms** to open the order wheel. Time slows to 30% while it's open (not paused: you're still in danger). Pick with mouse direction or the move stick, release to issue. (Tap Swap still cycles grips; that's why the wheel needs a hold.)

| Order | Effect | Use it for |
|---|---|---|
| **Follow** (default) | retainers trail Hugh in a loose wedge and fight what's near | general play |
| **Hold the Line** | retainers stop where Hugh is pointing and face that way. Pavise bearers plant walls; spearmen brace behind them (charging enemies, cavalry and war dogs that run into a brace take 40 + speed-scaled pierce and are stopped dead) | stopping a dog pack, crossbow fire, a knight's shoulder charge, the Baron's men |
| **Focus** | everyone attacks the current lock-on target | chewing down a sergeant, a knight's back while he's turned toward you |
| **Volley** | all crossbowers (and Hugh's crossbow, if he's aiming) fire together at the lock target or cursor area after a 700 ms "Ready… loose!" tell. Volley shots are `overhead` (they arc), so they hit **helms** and shooters behind walls. 8 s cooldown | clearing the crossbowmen on the siege tower's top deck, finishing a yielding group's last holdout |

**Quick commands** (no wheel): double-tap Lock-on = Focus your lock target. Hold Lock-on 400 ms = Follow (regroup). Those two cover 80% of needs, so casual players never have to open the wheel.

### 4.3 Enemy formations

Enemies use the same ideas against you:

- **Shieldwall:** 2–4 men-at-arms with shields stand shoulder to shoulder (adjacent within 40 px). The wall blocks 100% from the front, and pokes come from between the shields. **Break it** with: shield bash, half-sword Light 3 (pries a shield), hammer heavy (guard break), a sprint over the line's end (flanking), or **killing/yielding the sergeant** (the wall dissolves into individuals).
- **Brace:** men-at-arms plant spears when a mounted Hugh or a sprinting Hugh approaches head-on. Red tell (unblockable, it's a pointy stick you're running into). Counter: approach from the side, stop sprinting, or throw a firepot to scatter them.
- **Covered fire:** crossbowmen plant a **pavise** (80 HP wooden wall) and shoot from behind it. Counter: blunt or fire destroys pavises fast; Volley arcs over them; or walk around.
- **Kennel push:** a handler sends dogs first and hangs back. Counter: kill or ransom the handler and the dogs lose heart.

---

## 5. Pillar C: Morale & Ransom

### 5.1 Group morale

Every enemy group (a camp, patrol or arena wave) shares **morale 0–100**, starting at 100 (110 with a sergeant).

| Event | Morale change |
|---|---|
| an ally dies | −15 |
| the sergeant or handler dies or yields | −35 |
| an ally yields | −10 |
| Hugh parries anyone in the group | −5 |
| a plate pops off anyone in the group | −3 |
| Hugh's warband lands a Volley | −8 |
| a mounted lance hit at gallop | −10 |
| Hugh is hit (they take heart) | +3 |
| no losses for 6 s | +2/s regen |

Thresholds:

- **≤ 50 "Wavering":** enemies hesitate between attacks (+300 ms idle) and shout worried lines.
- **≤ 30 "Breaking":** any non-elite enemy under 40% HP **yields**: kneels, drops weapon, raises a little white rag.
- **≤ 10 "Rout":** everyone non-elite remaining flees toward the region edge and despawns (no loot, no ransom). Knights never rout. A knight under 25% HP **yields** if morale is ≤ 30 (*"A knight's honour permits strategic kneeling."*).

The group's morale shows as a small banner icon over the sergeant (or above the group when locked on) that droops as morale drops. Readable at a glance, no number.

### 5.2 Ransom

A yielding enemy shows `F: Accept surrender`. Accepting (600 ms, Hugh bows) pays **ransom** and they leave the fight. Yielders that are left alone count as out of the fight anyway.

| Enemy | Loot if killed | Ransom if spared |
|---|---|---|
| `man_at_arms` | 6–10 gold | 25 gold |
| `crossbowman` | 5–8 gold | 20 gold + 2 bolts |
| `war_dog` | — | (dogs don't yield; they run home) |
| `knight_heavy` | 20–30 gold + popped plates | **120 gold + 2 iron** + popped plates |
| sergeant variant | 12 gold | 50 gold |

Hitting a yielding enemy is allowed. It triggers an **Ethics Subroutine** ping (a polite pop-up Hugh snoozes: *"Reminder: they said please."*), +10 heat, and they drop only normal loot. The incentive is clear and funny: being merciful pays 2–4× better. Mercy is the most profitable crime.

**Why this is fun:** it gives every group fight a second win condition and a satisfying "they cracked" moment, it rewards aggressive play (parries and plate pops crush morale), and it shortens fights at the point they'd get grindy.

---

## 6. Pillar D: Mounted combat (Gerald)

**Gerald** is a large destrier with the expression of a horse who has seen your browser history. Hugh can call him in open areas of Castlereach (fields, roads, the tournament lists): Interact at a hitching post, or whistle (hold Interact 600 ms when Gerald is owned and the area is open).

| Control | Mounted action |
|---|---|
| Move | steer. Turn rate falls with speed: 4.0 rad/s at a trot, 2.4 at a canter, 1.4 at a gallop |
| Sprint | spur: step up a gait. Costs **Gerald's Patience** (his own 100-point stamina): 15 per spur, regen 10/s when trotting |
| Block | rein in: drop one gait (400 ms) |
| Light (hold) | **couch the lance**: lowers in 300 ms and stays down while held. Lance point 90 px ahead |
| Heavy | side swing with the main weapon, left or right of the horse toward the cursor: 260 / 100 / 380, 30 dmg + speed bonus |
| Dodge | sidestep hop: 60 px sideways, i-frames 50–250 ms, 20 Patience |
| Interact | dismount (500 ms) |

| Gait | Speed | Lance damage (pierce, overhead) | Lance poise | Notes |
|---|---|---|---|---|
| Trot | 160 px/s | 20 + 0.15 × speed = 44 | 32 | |
| Canter | 260 px/s | 59 | 52 | |
| Gallop | 380 px/s | **77** | **76** | 110 ms hit-stop, morale −10, knocks most enemies down |

- **The lance breaks after 3 hits** into a shower of splinters and confetti (*"Single-use lances. Very wasteful. Very fun."*). A new one comes from a lance rack or a retainer squire. Without a lance, the Light button does a weaker sword thrust.
- **Brace beats cavalry:** charging into a braced spear at canter or faster unhorses Hugh: 30 pierce, a 1.2 s knockdown, and Gerald trots off to sulk for 8 s. The rock-paper-scissors of the age: **cavalry beats crossbows and dogs, spears beat cavalry, crossbows and shields beat spears.**
- **Gerald can be hit** (hits on the horse go to his Patience instead of Hugh's HP; at 0 Patience he throws Hugh off and refuses to be ridden for 20 s).

**The joust at the Tourney of Saint Bertilde (optional side event, at the tourney field).** Opponent: **Sir Wendle the Pointy**. Two riders, a fence between, three passes. While approaching, the cursor picks a target zone on the opponent's shield: **left edge, boss, right edge**, and the opponent shows a stance (shield high, low, or square) 1.2 s before contact. Hit the zone the stance leaves open = clean hit (1 point); hit the boss of the shield while they're square = **unhorse** (win). Timing: press Light inside a 180 ms window before contact for +1 point ("couched true"). It's the one place combat becomes a compact rhythm game, and it's skippable. Prizes: gold, a fancier lance (4 hits), and the *Tournament Tabard* outfit.

---

## 7. Enemies

All Feudal enemies follow one rule: **every attack has a readable tell, and every enemy has one clear punish window.** Numbers are for the standard difficulty.

### 7.1 `man_at_arms` (guard) — spear and small shield

| Stat | Value |
|---|---|
| HP / poise | 90 / 40 |
| Plates | helm only, PI 40 |
| Speed | 115 px/s; keeps 70–90 px spacing (his spear's reach) |
| Ransom / loot | 25 g / 6–10 g |

| Move | Tell (colour) | Active | Recovery | Damage | Punish |
|---|---|---|---|---|---|
| Poke | 450 ms, spear draws back (yellow) | 100 ms, reach 80 | 500 | 16 pierce | step in during recovery; parry → riposte |
| Double poke | 350 ms (yellow) | 100, 250 gap, 100 | 650 | 16 + 16 | parry the **second** poke; the first is the bait |
| Shield cover | raises shield when Hugh winds up a heavy | — | — | blocks front 100% | bash, half-sword L3, flank |
| **Brace** | plants spear, shouts "BRACE!" (red) | lasts 2.0 s | 400 | 40 + speed-based pierce to anything charging into it | can only turn 1 rad/s: go around |
| Call for help | shouts "GUARDS!" when heat ≥ 2 | — | — | — | shuts up if staggered |

**Variant: Sergeant** (`opts.variant: 'sergeant'`): carries a banner pole instead of a shield (HP 110, poise 50). Orders Brace and Shieldwall with a visible shout (1 s ahead). Group morale +10 while he lives. **Kill or ransom him first.**

### 7.2 `crossbowman` — the ranged threat

| Stat | Value |
|---|---|
| HP / poise | 55 / 20 |
| Plates | none (padded jack) |
| Behaviour | keeps 260–420 px away; plants a **pavise** (80 HP) on first sight of Hugh |
| Ransom / loot | 20 g + 2 bolts / 5–8 g |

| Move | Tell | Active | Recovery | Damage | Punish |
|---|---|---|---|---|---|
| Aimed bolt | red **aim line** tracks Hugh for 900 ms, then **locks and stops tracking for 250 ms** (line turns solid yellow) | bolt 800 px/s | → spanning | 32 pierce | dodge on the lock, or parry to deflect it |
| **Spanning** | visible crank, "crank-crank-crank" sfx | 2400 ms | — | — | **the window**: close the distance, sling him (resets the crank), or Volley |
| Panic stab | when Hugh is within 60 px: 300 ms (yellow) | 80 | 400 | 10 slash | everything beats it |
| Back-pedal | while spanning, walks backward at 50% speed | | | | |

Comedy: crossbowmen apologise when they miss and complain about union-mandated crank breaks.

### 7.3 `knight_heavy` — the plate puzzle

| Stat | Value |
|---|---|
| HP / poise | 220 / 110 (−25% max poise per plate lost) |
| Plates | helm PI 60 · front PI 140 · back PI 90 |
| Speed / turn | 85 px/s / **2.2 rad/s** (slow to turn: flank him) |
| Hyper-armor | during every swing, unless 2+ plates are gone |
| Ransom / loot | 120 g + 2 iron / 20–30 g (+ plates either way) |

| Move | Tell | Active | Recovery | Damage | Punish |
|---|---|---|---|---|---|
| Sweeping cut | 700 ms, weapon raised to the side, slight wobble (yellow) | 150, 150° arc | 650 | 38 slash | roll **through** it toward him, then hit the side gaps |
| Overhead slam | 900 ms, visor glows (yellow) | 120 | **900** (poleaxe stuck in the ground 600 ms, *"His poleaxe is now load-bearing"*) | 55 blunt + 60 px shockwave | the big window: hammer heavy to the front plate, or Gap Seeker |
| Delayed overhead (feint) | as above, but the visor **glints twice** and he holds 500 ms longer | 120 | 900 | 55 | wait for the second glint; early dodgers get hit. Only from the 2nd knight encounter on |
| Shoulder charge | 500 ms low stance, dust puffs (red) | 280 px dash | 700 | 30 blunt, poise 60 | sidestep; if he hits a wall: **wall-stun 1.5 s, riposte open** |
| Guard stance | raises weapon horizontally | holds up to 2 s | — | blocks front slashes and bashes 100% | half-sword thrusts get through the visor (gap ×1.6) |

**The intended solve** (taught in his first duel): during the overhead's 900 ms recovery, a hammer-grip heavy pops his helm and **dazes** him for 1.2 s (overheads go to the helm first) → two hammer lights crack the breastplate → plate pops → Switch Strike into edge combos. The helm-first order is deliberate: the first big hit is a visible, noisy win (the bell ring), and the daze buys time for the breastplate. Alternative solves: warhammer patience; half-sword gap play on side wedges; crossbow bodkins; a gallop lance to the helm; Hold the Line so he charges into a pavise and you get his back.

### 7.4 `war_dog` — the pack

| Stat | Value |
|---|---|
| HP / poise | 40 / 10 |
| Speed | 260 px/s, packs of 3–4, usually with a handler (`man_at_arms` with `opts.variant: 'handler'`) |

| Move | Tell | Active | Recovery | Damage | Punish |
|---|---|---|---|---|---|
| Lunge bite | 300 ms crouch, ears back (yellow) | 120 ms, 140 px leap | 400 | 12 pierce | step aside, spin cut (Edge L3) hits the whole pack |
| **Latch** | if a bite lands from behind or when Hugh has < 30 stamina | holds on | — | 4 dmg / 0.5 s, Hugh at −50% speed | any attack or dodge input shakes it off (3 presses) |
| Circle and flank | one dog barks and feints in front while another circles behind | — | — | — | backstep, keep walls behind you, Hold the Line |

- Killing or ransoming the **handler** drops pack morale by 60: dogs whimper and run home.
- **Suspicious Sausage** (a crime-loot consumable): thrown, it turns one dog to Hugh's side for the fight. Hugh: *"Who's a good accomplice?"*

### 7.5 `wyvern` — the mini-boss (Wyvern Roost, optional but rewarding)

| Stat | Value |
|---|---|
| HP / poise | 700 / 160 |
| Resist | pierce ×0.8 on the body; fire ×0.5 |
| Flying | ignores walls and water; casts a ground shadow that shows its true position |
| **Wing damage** | 3 bolt hits or 120 crossbow/thrown damage to the wings (hits while it's airborne) → **Grounded**: crashes (40 dmg to itself), staggered 1.6 s, open to riposte, then fights on foot for 6 s |

| Move | Tell | Active | Recovery | Damage | Punish |
|---|---|---|---|---|---|
| Swoop dive | circles 1.2 s, then its shadow turns into a **red line** 500 ms before it dives | dive along the line | lands, 600 | 40 slash + knockdown | dodge sideways; shield **parry** makes it stumble (0.6 s riposte window) |
| Tail sting (grounded) | tail rears 600 ms (yellow) | 100 | 500 | 22 pierce + poison 2/s for 6 s | dodge, then hit the tail side (it's slow to turn) |
| Wing gust | 700 ms, wings spread wide (red) | 3 s cone | 400 | push 200 px, blows projectiles back, puts out fire | stand behind a pavise or a rock |
| Snatch (below 50% HP) | shriek, shadow chases Hugh and shrinks for 1 s (red) | grab | — | lifted and dropped: 35 dmg | dodge as the shadow stops shrinking; if caught, stab 3× (Light) to drop early for 15 dmg |

Phases: above 50% it alternates two swoops with one gust. Below 50% it adds the snatch and swoops twice in a row. A gallop lance on a grounded wyvern does ×1.5 damage (*"Dragon-adjacent jousting. Very niche."*).

---

## 8. The boss: Baron Bastion and the Lumbering Grievance

> **Baron Grimbald Bastion**, Lord of Castlereach, Defender of the Realm, Collector of Tolls. He fights from inside **The Lumbering Grievance**, a six-legged walking siege tower with a drawbridge mouth, a battering ram slung underneath, an oil-cauldron crane and crossbowmen on the top deck. He had it built after hearing the phrase "mobile defence" once at a feast. His clerk, **Fennick Quill**, rides along to keep the books. The legs are driven by peasants on treadwheels inside, who are, by the middle of the fight, considering a union.

Arena: `boss_arena` in Castlereach, the castle's outer bailey (at least 14 × 14 tiles), with the **trebuchet** built into the wall on the far side and a few hay carts for cover. `scene.cam.targetZoom = 0.8` throughout.

Boss bars: Phase 1 shows **"The Lumbering Grievance"** (sum of leg HP). Phases 2–3 show **"Baron Grimbald Bastion"**.

### Phase 1: The Lumbering Grievance

The Grievance is a 160 × 160 px structure walking toward Hugh at 40 px/s, turning at 0.6 rad/s. **Hugh can't hurt the tower directly; he breaks its legs.**

| Part | HP | Takes |
|---|---|---|
| 6 timber legs (three per side) | 140 each | slash ×1.0, blunt ×1.3, **fire ×2.0** (it's wood), crossbow ×0.8 |
| 3 crossbowmen on the top deck | 30 each | only Volley, thrown, or deflected projectiles reach them |
| Ballista on top | — | can't be destroyed; it's a gun |

**Objective:** break **any three legs**. Each break makes the tower kneel and lurch for 1.2 s; after the third it **topples toward the side with the most broken legs**. The fall is an attack: a 1.5 s growing shadow, 80 blunt. So *which* legs you break decides where it lands. Clever players drop it onto the trebuchet's firing lane, which removes the cover there in Phase 3 (and gets an achievement: *Structural Feedback*).

| Move | Tell | Active | Recovery / gap | Damage | Answer |
|---|---|---|---|---|---|
| **Bolt rain** (top-deck crossbowmen) | 3–5 white ground circles (r 50) appear, 1.0 s | bolts fall | 2.5 s between volleys | 14 pierce each | leave the circles, or **raise the shield** (bolt rain is blockable from above with a shield, not a weapon), or stand under a pavise |
| **Boiling oil** | the crane swings the cauldron out over Hugh's side, it bubbles and steams, 800 ms (red) | tips onto 4 tiles beside the tower | 6 s cooldown | 20 fire + 6/s while standing in it; puddle lasts 12 s | don't stand next to the tower's sides when it bubbles. **Puddles ignite** from firepots or fire bolts: 30 fire to anything inside, including the tower's legs (×2) |
| **Drawbridge slam** | tower turns to face Hugh, chains rattle, 900 ms (red) | ramp slams forward: 160 × 200 px | ramp stays down 2.5 s | 45 blunt, knockdown | dodge sideways. While the ramp is down, the two **front legs are exposed and take ×1.5** (the main punish window) |
| **Ballista bolt** | thick red aim line, 1.4 s, locks 300 ms before firing | bolt 1100 px/s, pierces retainers | 7 s cooldown | 50 pierce | dodge on the lock. **Or parry it with the shield: it deflects into the nearest leg for 100 damage.** The big skill payoff of the phase |
| **Battering ram** | ram chains creak and it swings back under the tower, 700 ms (red), when Hugh is within 150 px in front | 120 px forward thrust under the drawbridge | 600 | 35 blunt, knockback 260 | sidestep; the ram swinging back exposes the two front legs for 600 ms |
| **Stomp** | a leg lifts high near Hugh, 700 ms (yellow) | r 70 under that leg | 500 | 30 blunt | step out; the stomping leg is a free punish for 500 ms |

**Pattern:** tower walks; every 2.5 s bolt rain; when Hugh is within 120 px of a side, oil; when Hugh is in front and 150–300 px away, drawbridge slam; closer than 150 px in front, the ram; ballista every 7 s on a timer; stomps when Hugh is under it.

**Warband roles in P1:** Hold the Line with a pavise bearer makes an umbrella against bolt rain and ballista shots (the ballista breaks a pavise in one shot, so it's a one-time save). Volley kills the top-deck crossbowmen (all 3 dead = no more bolt rain). Story's peasant allies, the **Turnip Assembly**, hold the gate in this fight: they tie up the Phase 2 reinforcements, but each one downed costs a little morale for them too, so finishing fast keeps them in it.

**Union beat (mid-phase comedy):** when the first leg breaks, a treadwheel peasant pops out of a hatch: *"Oi! We were not told about the legs being hit. That's a separate rate."* When the third breaks: *"Right, that's it, we're walking out."* (They literally walk out.) Hugh: *"I fully support your right to organise."*

### Phase 2: The Baron, Personally (100% → 50%)

The Baron climbs out of the wreck in full gothic plate with his halberd, **Due Process**, which he holds crosswise as a guard between attacks. Clerk Fennick Quill scurries behind him with a ledger, reading out charges. He uses the full plate system.

| Stat | Value |
|---|---|
| HP (shared P2–P3) | 1100 |
| Poise | 200 (boss stagger: 1.4 s + riposte open) |
| Plates | helm PI 120 · front PI 260 · back PI 160. **Haft Guard**: between strings he holds Due Process crosswise, blocking the front ±60° fully (shield bash or half-sword L3 pries it open for 900 ms) |
| Speed / turn | 95 px/s / 2.6 rad/s |

| Move | Tell | Active | Recovery (punish) | Damage | Notes |
|---|---|---|---|---|---|
| **Filibuster** | spins Due Process overhead with rising whoosh pitch, 800 ms (red) | walks toward Hugh 2.4 s inside a r 110 damage circle, ticks every 400 ms | **dizzy 1.0 s** | 30 blunt per tick | back off or snipe with the crossbow; punish the dizzy |
| **Toll Rush** | plants feet, shouts "TOLL!", 600 ms (red) | haft-first charge 320 px | 700, or **1.4 s wall-stun + riposte** if he hits a wall | 40 blunt | sidestep; bait him into walls or hay carts |
| **Gavel Drop** | halberd raised high, axe blade glows, 1000 ms (red) | slam r 90 at Hugh's position (aimed 300 ms before impact) | 1.2 s (blade embedded in the ground) | 70 blunt, knockdown | the best punish in P2: get behind him for the backplate |
| **Toll Collection** (grab) | open gauntlet, "PAY THE TOLL!", 500 ms (red) | grab, range 70 | 600 | 25 + **Hugh drops 10% of his carried gold** (recoverable from the floor after the fight). Fennick Quill: *"Entered as 'voluntary contribution'."* | short tell on purpose; keep distance when he's close and not mid-combo |
| **Haft Rebuke** | (no wind-up) if Hugh lands 2 lights on the Haft Guard | 200 ms counter-bash | 400 | 15 blunt, poise 50 | teaches: don't hit the guard, go around it |
| **Objection!** (spike jab) | short yellow glint, 400 ms | 100, reach 100 | 450 | 22 blunt | **parryable**: the one quick attack Hugh can parry in this phase. Parry → 1.2 s riposte window |
| **Rally Horn** (once, at 75%) | blows a horn, 1.2 s | — | — | summons 3 men-at-arms + a sergeant through the gate (they form a shieldwall) | Hold the Line, kill or ransom the sergeant; morale rules apply. The Baron keeps fighting meanwhile, at 70% pace |

**Rhythm:** a P2 cycle is roughly *Objection!, Objection! or Toll Rush, then Gavel Drop or Filibuster*, with Toll Collection whenever Hugh lingers within 80 px for over 1.5 s. Aggression scales: at above 75% HP, 1.6 s idle between strings; at 50–75%, 1.1 s.

### Phase 3: The Trebuchet Gambit (50% → 0%)

At 50% the Baron bellows *"MEN! THE ENGINE!"*, runs to the trebuchet (his back plate is exposed on the run, and he doesn't attack), climbs into the sling, and gets **flung across the arena as a living projectile.**

| Move | Tell | Active | Recovery (punish) | Damage |
|---|---|---|---|---|
| **Baron Launch** | a white shadow appears on Hugh's position and grows for 1.4 s (it tracks Hugh for the first 900 ms, then locks) | landing r 120 + a shockwave ring expanding to r 220 (roll through the ring) | **Grounded Baron: 1.6 s stun**, helm hit by his own landing (−40 helm PI) | 60 blunt + knockdown; ring 20 |
| After landing | fights with P2 moves for 6–8 s, then runs back to the trebuchet (back exposed) | | | |
| **Double Launch** (below 25%) | two shadows: one real, one decoy that's a launched hay bale (the decoy shadow is fuzzier) | | | |

**Three ways to beat the trebuchet** (all optional, all big payoffs):

1. **Cut the trigger rope.** The rope (HP 60) is on the trebuchet's frame. Hit it with a crossbow bolt, a deflected arrow, or reach it in melee while the Baron is climbing into the sling → he's launched short and wrong: he lands in the wall or an oil puddle. **Misfire: 3 s stun + riposte open.**
2. **Use the oil.** Phase 1 oil puddles are still around. A firepot or fire bolt on a puddle he lands in → Oven Mode for 6 s (*"I am being slow-roasted in my own heritage!"*).
3. **Bribe the crew.** The two engine crew peasants can be reached between launches: Interact, pay **50 gold** → his next launch misfires automatically. Hugh: *"I believe in fair labour practices."* Crime-funded problem-solving, right in the boss fight.

### Defeat: the Baron yields

At 0 HP the Baron always **yields** rather than dying: he kneels and raises a tiny embroidered white flag. *"I YIELD! I yield. Is this how ransoms work? I've only ever been on the receiving end."* Hugh accepts: the boss ransom (500 gold + 10 iron, tunable by Economy), `boss:defeated`, and the Baron becomes a recurring (deeply indebted) character for Story to use.

### Punish-window summary (for tuning reviews)

| Window | Length | Best punish |
|---|---|---|
| Drawbridge down (P1) | 2.5 s | front legs ×1.5: hammer heavy or firepot |
| Ballista parry (P1) | instant | 100 dmg to a leg |
| Filibuster dizzy | 1.0 s | 2 edge lights or 1 hammer light |
| Toll Rush wall-stun | 1.4 s + riposte | riposte (ignores plates) |
| Gavel Drop embedded | 1.2 s | get behind: back plate, then edge |
| Objection! parry | 1.2 s riposte | riposte |
| Grounded Baron (P3) | 1.6 s | charged heavy to the helm, or Gap Seeker |
| Misfire (P3) | 3.0 s + riposte | full combo + riposte |

---

## 9. Comedic flavour (combat barks)

Keep each line short; barks fire at most once per 8 s per speaker. Story owns the main script; these are combat-only.

**Hugh**
- Slash on plate: *"Ah. Armor."* · *"That one's on me."* · *"Tink. Noted."*
- Plate pop: *"Recycling!"* · *"I'll just pop that off for you."* · *"Thank you for your patience, and your breastplate."*
- Gap hit: *"Sorry, that was very precise of me."*
- Grip swap to hammer: *"Holding it wrong, on purpose."*
- Parry: *"Declined."* · *"Returned to sender."*
- Accept surrender: *"Thank you for choosing to yield!"* · *"Your ransom helps fund the future. Literally."*
- Hitting a yielder (Ethics Subroutine): *"Reminder: they said please."* [Snooze] [Snooze]
- Order: Hold the Line: *"Everyone stand very still and be a wall, please."* · Volley: *"On three. Well, now."*
- Lance breaks: *"Single-use lances. Very wasteful. Very fun."*
- Unhorsed: *"Gerald, we've discussed this."*

**Enemies**
- Man-at-arms wavering: *"Is the pay good enough for this?"* · *"I've got a family. Well, a goat."*
- Yielding: *"I yield! Please don't dent me!"*
- Crossbowman spanning: *"Hang on, hang on, it's a crank."*
- Knight on plate pop: *"That was ANCESTRAL!"*
- Sergeant: *"Shields! Shields! No, the other way!"*
- Dog handler, when the dogs run off: *"Traitors. Every one of you."*

**Gerald** (neighs, subtitled): *"[a sigh, in horse]"*

---

## 10. Difficulty curve and encounter plan

### 10.1 Teaching order through Castlereach

| Step | Area (World/Story may rename) | New thing taught | Encounter |
|---|---|---|---|
| 1 | The Toll Road | spear poke tells, **kite shield parry**, first scripted **yield and ransom** | 1 then 2 men-at-arms; one yields on cue |
| 2 | Kennel farms | dog packs, handler priority, morale crash | 3 dogs + handler |
| 3 | Crossbow ridge | aim lines, **bolt deflection**, spanning punish; Hugh gets the `crossbow` | 2 crossbowmen with pavises + 1 man-at-arms |
| 4 | The Smithy | `longsword` and **grips** (a training dummy in plate) | tutorial dummy, no danger |
| 5 | The bridge duel | first `knight_heavy`, solo, **no feints**. Teaches plate pops and Switch Strike | Sir Reginald Plumme, who insists on formal introductions |
| 6 | Hiring hall + mixed camps | **retainers and orders**, enemy shieldwalls, sergeant priority | camp of 4 men-at-arms (incl. sergeant) + 1 crossbowman |
| 7 | The open fields | **Gerald, lance, brace counters** | patrol of crossbowmen (lance food) guarded by bracing spears |
| 8 | Wyvern Roost (optional) | flying enemy, wing damage, grounding | `wyvern` |
| 9 | Tourney of Saint Bertilde (optional) | the joust, then a duel vs a knight **with feints** | the joust vs Sir Wendle the Pointy, then Sir Roderick the Undented (`knight_heavy`, +40% HP) |
| 10 | The Siege of Castlereach | everything | `baron_bastion` |

### 10.2 Encounter budget

Threat points: `war_dog` 1, `man_at_arms` 2, `crossbowman` 2, sergeant 3, `knight_heavy` 6, `wyvern` 20 (solo).

| Zone tier | Budget per camp | Max knights | Notes |
|---|---|---|---|
| Early (steps 1–3) | 4–6 | 0 | |
| Mid (steps 5–7) | 8–12 | 1 | at most one formation (shieldwall or pavise line) |
| Late (step 9+, heat ≥ 3 guard squads) | 14–18 | 2 | knights gain the feint; sergeants appear in pairs |

### 10.3 Difficulty settings (apply to every age; these are Feudal's values)

| Setting | Tells | Parry window | Enemy damage | Morale | Extras |
|---|---|---|---|---|---|
| **Polite** (easy) | +30% | +60 ms | ×0.7 | yields at ≤ 40 | wheel slow-mo 15% |
| **Standard** | as listed | as listed | ×1.0 | as listed | |
| **Unreasonable** (hard) | −15% | −30 ms | ×1.25 | yields at ≤ 20 | every knight feints; Baron's Toll Collection tell 400 ms |

---

## 11. Tuning tables (JSON-ready)

These are the source of truth for numbers. The combat builder can paste them into `js/combat/feudal.tuning.js` (or similar) as-is.

```json
{
  "player": {
    "hp": 140, "stamina": 110, "staminaRegen": 50, "staminaRegenDelayMs": 500, "staminaRegenBlocking": 25,
    "walkSpeed": 165, "sprintSpeed": 245, "sprintDrain": 12,
    "roll": { "stamina": 18, "totalMs": 560, "iframes": [40, 360], "distance": 115 },
    "tiredRoll": { "totalMs": 720, "iframes": [80, 300] },
    "backstep": { "stamina": 10, "totalMs": 320, "iframes": [30, 200], "distance": 55, "lightCancelMs": 200 },
    "flask": { "useMs": 900, "healPct": 0.5, "healOverMs": 400, "cancelBeforeMs": 300 },
    "bufferMs": { "light": 160, "heavy": 160, "dodge": 160, "block": 100 },
    "hitstopMs": { "light": 40, "heavy": 70, "platePop": 90, "riposte": 120, "lanceGallop": 110 }
  },
  "grips": {
    "swapMs": 220, "swapStamina": 6,
    "switchStrike": { "windowMs": 200, "startupBonusMs": 60, "requiresHit": true }
  },
  "weapons": {
    "longsword": {
      "hands": 2,
      "edge": {
        "kind": "slash", "reach": 62, "arcDeg": 120,
        "light": [
          { "startup": 180, "active": 90, "recovery": 260, "stamina": 14, "dmg": 24, "poise": 14, "dodgeCancelMs": 120 },
          { "startup": 160, "active": 90, "recovery": 280, "stamina": 14, "dmg": 26, "poise": 15 },
          { "startup": 240, "active": 120, "recovery": 420, "stamina": 18, "dmg": 34, "poise": 24, "arcDeg": 300 }
        ],
        "heavy": { "startup": 520, "active": 110, "recovery": 520, "stamina": 30, "dmg": 48, "poise": 40, "overhead": true },
        "heavyCharged": { "maxHoldMs": 600, "active": 110, "recovery": 560, "stamina": 38, "dmg": 77, "poise": 65, "overhead": true, "hyperArmorFromHoldMs": 300 },
        "sprint": { "startup": 220, "active": 100, "recovery": 360, "stamina": 18, "dmg": 30, "poise": 26, "lunge": 60 },
        "roll": { "startup": 140, "active": 80, "recovery": 320, "stamina": 12, "dmg": 20, "poise": 12 }
      },
      "half": {
        "kind": "pierce", "reach": 50, "shape": "line", "width": 18, "gapMult": 1.8,
        "light": [
          { "startup": 140, "active": 60, "recovery": 240, "stamina": 12, "dmg": 18, "poise": 10 },
          { "startup": 140, "active": 60, "recovery": 260, "stamina": 12, "dmg": 18, "poise": 10 },
          { "startup": 260, "active": 120, "recovery": 380, "stamina": 16, "dmg": 22, "poise": 35, "prysShieldMs": 900 }
        ],
        "heavy": { "startup": 380, "active": 80, "recovery": 480, "stamina": 26, "dmg": 42, "poise": 30, "gapMult": 2.0, "lunge": 140, "gapAutoAimDeg": 20 },
        "sprint": { "startup": 200, "active": 80, "recovery": 340, "stamina": 16, "dmg": 24, "poise": 18 },
        "roll": { "startup": 120, "active": 60, "recovery": 300, "stamina": 10, "dmg": 16, "poise": 8 }
      },
      "hammer": {
        "kind": "blunt", "reach": 58, "arcDeg": 70, "plateMult": 1.5,
        "light": [
          { "startup": 300, "active": 90, "recovery": 420, "stamina": 20, "dmg": 22, "poise": 30 },
          { "startup": 320, "active": 90, "recovery": 460, "stamina": 20, "dmg": 24, "poise": 32 }
        ],
        "heavy": { "startup": 620, "active": 120, "recovery": 620, "stamina": 36, "dmg": 60, "poise": 80, "plateMult": 2.0, "overhead": true, "hyperArmor": [250, 740], "helmDazeMs": 1200 },
        "sprint": { "startup": 280, "active": 100, "recovery": 460, "stamina": 22, "dmg": 30, "poise": 45 },
        "roll": { "startup": 220, "active": 80, "recovery": 400, "stamina": 16, "dmg": 18, "poise": 26 }
      },
      "riposteMult": 3.0
    },
    "warhammer": {
      "hands": 2, "flipMs": 300, "reach": 60, "arcDeg": 80,
      "face": { "kind": "blunt", "plateMult": 1.6, "light": { "startup": 340, "active": 100, "recovery": 440, "stamina": 22, "dmg": 34, "poise": 34 } },
      "beak": { "kind": "pierce", "gapMult": 1.8, "light": { "startup": 320, "active": 90, "recovery": 440, "stamina": 22, "dmg": 30, "poise": 28 } },
      "heavy": { "startup": 700, "active": 130, "recovery": 640, "stamina": 44, "dmg": 70, "poise": 95, "overhead": true, "hyperArmor": [300, 830] },
      "sprint": { "startup": 300, "active": 110, "recovery": 500, "stamina": 24, "dmg": 40, "poise": 50 },
      "riposteMult": 2.6
    },
    "rusty_sword": {
      "hands": 1, "kind": "slash", "reach": 52, "arcDeg": 110,
      "light": [
        { "startup": 150, "active": 80, "recovery": 220, "stamina": 11, "dmg": 18, "poise": 11 },
        { "startup": 150, "active": 80, "recovery": 220, "stamina": 11, "dmg": 19, "poise": 11 },
        { "startup": 180, "active": 90, "recovery": 300, "stamina": 13, "dmg": 24, "poise": 16 }
      ],
      "heavy": { "startup": 420, "active": 100, "recovery": 460, "stamina": 24, "dmg": 36, "poise": 32, "overhead": true },
      "riposteMult": 3.2
    },
    "club": {
      "hands": 1, "kind": "blunt", "reach": 50, "arcDeg": 100, "plateMult": 1.3,
      "light": [ { "startup": 200, "active": 90, "recovery": 280, "stamina": 13, "dmg": 20, "poise": 20 } ],
      "heavy": { "startup": 440, "active": 100, "recovery": 480, "stamina": 24, "dmg": 38, "poise": 40, "overhead": true },
      "riposteMult": 2.8
    },
    "crossbow": {
      "type": "ranged", "kind": "pierce", "armorPierce": true,
      "aimMoveMult": 0.45, "coneDeg": [14, 2], "coneShrinkMs": 350, "releaseMs": 60,
      "bolt": { "dmg": 55, "poise": 45, "knock": 120, "speed": 900, "range": 650 },
      "mag": 1,
      "span": { "fullMs": 1600, "moveMult": 0.5, "sweetSpot": [0.60, 0.75], "overwound": { "dmgMult": 1.25, "poiseMult": 1.4 }, "hitLossPct": 0.5 },
      "windlassUpgrade": { "fullMs": 1100, "sweetSpot": [0.55, 0.72] },
      "bolts": {
        "standard": {},
        "bodkin": { "dmgMult": 0.9, "plateMult": 1.6 },
        "fire": { "kind": "fire", "ignites": true, "requiresTech": "firepot" }
      }
    }
  },
  "offhand": {
    "kite_shield": {
      "raiseMs": 80, "coverDeg": 120, "blockPct": 1.0, "staminaPerDmg": 0.7, "moveMult": 0.55,
      "parryMs": 170, "whiffLockMs": 350, "guardBreakMs": 900,
      "bash": { "startup": 200, "active": 80, "recovery": 340, "stamina": 16, "dmg": 8, "kind": "blunt", "poise": 35, "knock": 220, "breaksShieldwall": true },
      "guardThrust": { "startup": 180, "active": 70, "recovery": 300, "stamina": 14, "dmg": 20, "kind": "pierce", "poise": 14 },
      "slung": { "rearCoverDeg": 120, "blocksProjectiles": true, "meleeReduction": 0.7, "meleeCooldownMs": 4000 },
      "boltRainBlock": true
    },
    "weaponBlock": { "raiseMs": 100, "coverDeg": 90, "blockPct": 0.7, "staminaPerDmg": 1.0, "moveMult": 0.5, "parryMs": 110, "whiffLockMs": 350 },
    "parryEffects": { "meleeStaggerMs": 900, "riposteWindowMs": 1200, "hitstopMs": 80, "deflectConeDeg": 30 }
  },
  "plates": {
    "zones": { "frontHalfDeg": 75, "backFromDeg": 125 },
    "vsKind": {
      "slash":  { "hp": 0.25, "plate": 0.3, "poise": 0.6 },
      "blunt":  { "hp": 0.6,  "plate": 1.5, "poise": 1.4 },
      "pierce": { "hp": 0.4,  "plate": 0.5, "poise": 1.0 },
      "pierceArmorPiercing": { "hp": 0.9, "plate": 1.0, "poise": 1.0 },
      "fire":   { "hp": 0.5,  "plate": 0.0, "poise": 0.5, "ovenDps": 4, "ovenMs": 3000 }
    },
    "gapOpenWhen": ["sideZone", "targetRecovery", "targetStaggered", "plateGone"],
    "poiseLossPerPlatePct": 0.25,
    "ironPerPlate": 1,
    "riposteIgnoresPlates": true
  },
  "warband": {
    "maxRetainers": 3,
    "wheel": { "holdMs": 250, "timeScale": 0.3 },
    "quick": { "focusDoubleTapLockMs": 300, "followHoldLockMs": 400 },
    "volley": { "tellMs": 700, "cooldownMs": 8000, "overhead": true },
    "retainers": {
      "spearman":  { "hp": 90,  "speed": 140, "attack": { "tellMs": 500, "reach": 80, "dmg": 14, "kind": "pierce", "recoveryMs": 600 }, "braceDmg": 40 },
      "crossbower": { "hp": 60, "speed": 130, "fireEveryMs": 2800, "bolt": { "dmg": 30, "kind": "pierce", "armorPierce": true, "speed": 800 } },
      "mags_quarrell": { "hp": 70, "speed": 130, "fireEveryMs": 2800, "overwatch": { "everyMs": 12000, "flinchMs": 300, "overhead": true }, "volleyCooldownMs": 6000, "volleyFeeGold": 2 },
      "pavise":    { "hp": 120, "speed": 120, "wallWidth": 60, "wallHp": 150 }
    },
    "downed": { "reviveHoldMs": 1500, "postFightHpPct": 0.3, "medicalLeaveAfterDowns": 3, "medicalLeaveGold": 15 }
  },
  "morale": {
    "start": 100, "sergeantBonus": 10,
    "events": { "allyDied": -15, "leaderLost": -35, "allyYielded": -10, "hughParry": -5, "platePop": -3, "volleyHit": -8, "lanceGallopHit": -10, "hughHit": 3 },
    "regenPerSec": 2, "regenAfterMs": 6000,
    "wavering": 50, "waveringExtraIdleMs": 300,
    "breaking": 30, "yieldBelowHpPct": 0.4,
    "rout": 10,
    "knight": { "neverRouts": true, "yieldBelowHpPct": 0.25, "yieldMoraleMax": 30 },
    "acceptSurrenderMs": 600,
    "hitYielder": { "heat": 10, "ethicsPing": true, "ransomForfeit": true }
  },
  "ransom": {
    "man_at_arms": { "gold": 25 },
    "crossbowman": { "gold": 20, "bolts": 2 },
    "knight_heavy": { "gold": 120, "iron": 2 },
    "sergeant": { "gold": 50 },
    "baron_bastion": { "gold": 500, "iron": 10 }
  },
  "mount": {
    "gerald": {
      "patience": 100, "patienceRegen": 10, "spurCost": 15, "sidestepCost": 20,
      "gaits": [
        { "id": "trot", "speed": 160, "turn": 4.0 },
        { "id": "canter", "speed": 260, "turn": 2.4 },
        { "id": "gallop", "speed": 380, "turn": 1.4 }
      ],
      "reinInMs": 400, "dismountMs": 500, "whistleHoldMs": 600,
      "sidestep": { "distance": 60, "iframes": [50, 250] },
      "sulkMs": 8000, "refuseMs": 20000
    },
    "lance": {
      "couchMs": 300, "reach": 90, "kind": "pierce", "overhead": true,
      "dmgBase": 20, "dmgPerSpeed": 0.15, "poisePerSpeed": 0.2,
      "hitsBeforeBreak": 3, "tournamentLanceHits": 4,
      "unhorsedByBrace": { "minGait": "canter", "dmg": 30, "knockdownMs": 1200 }
    },
    "sideSwing": { "startup": 260, "active": 100, "recovery": 380, "dmg": 30, "speedBonusPer100": 6 }
  },
  "joust": { "passes": 3, "stanceTellMs": 1200, "couchWindowMs": 180, "zones": ["left", "boss", "right"] },
  "enemies": {
    "man_at_arms": {
      "hp": 90, "poise": 40, "speed": 115, "spacing": [70, 90], "plates": { "helm": 40 }, "threat": 2,
      "moves": {
        "poke": { "tell": 450, "tellColor": "yellow", "active": 100, "recovery": 500, "dmg": 16, "kind": "pierce", "reach": 80 },
        "doublePoke": { "tell": 350, "tellColor": "yellow", "active": 100, "gap": 250, "recovery": 650, "dmg": 16, "kind": "pierce", "reach": 80 },
        "brace": { "tellColor": "red", "durationMs": 2000, "recovery": 400, "dmgBase": 40, "turnRate": 1.0 }
      },
      "variants": {
        "sergeant": { "hp": 110, "poise": 50, "threat": 3, "moraleBonus": 10, "ordersLeadMs": 1000 },
        "handler": { "hp": 80, "dogMoraleOnLoss": -60 }
      }
    },
    "crossbowman": {
      "hp": 55, "poise": 20, "keepAway": [260, 420], "threat": 2, "pavise": { "hp": 80 },
      "moves": {
        "aimedBolt": { "trackMs": 900, "lockMs": 250, "tellColor": "red", "boltSpeed": 800, "dmg": 32, "kind": "pierce", "deflectable": true },
        "span": { "durationMs": 2400, "backpedalMult": 0.5, "slingResets": true },
        "panicStab": { "triggerRange": 60, "tell": 300, "tellColor": "yellow", "active": 80, "recovery": 400, "dmg": 10, "kind": "slash" }
      }
    },
    "knight_heavy": {
      "hp": 220, "poise": 110, "speed": 85, "turnRate": 2.2, "threat": 6,
      "plates": { "helm": 60, "front": 140, "back": 90 },
      "hyperArmorUntilPlatesLost": 2,
      "moves": {
        "sweep": { "tell": 700, "tellColor": "yellow", "active": 150, "arcDeg": 150, "recovery": 650, "dmg": 38, "kind": "slash" },
        "overhead": { "tell": 900, "tellColor": "yellow", "active": 120, "recovery": 900, "stuckMs": 600, "dmg": 55, "kind": "blunt", "shockwaveR": 60 },
        "delayedOverhead": { "tell": 1400, "tellColor": "yellow", "glints": 2, "active": 120, "recovery": 900, "dmg": 55, "kind": "blunt", "fromEncounter": 2 },
        "shoulderCharge": { "tell": 500, "tellColor": "red", "dash": 280, "recovery": 700, "dmg": 30, "kind": "blunt", "poise": 60, "wallStunMs": 1500 },
        "guard": { "maxMs": 2000, "blocks": ["slash", "blunt"], "visorGapMult": 1.6 }
      }
    },
    "war_dog": {
      "hp": 40, "poise": 10, "speed": 260, "pack": [3, 4], "threat": 1,
      "moves": {
        "lunge": { "tell": 300, "tellColor": "yellow", "active": 120, "leap": 140, "recovery": 400, "dmg": 12, "kind": "pierce" },
        "latch": { "dps": 8, "slowMult": 0.5, "shakeOffPresses": 3, "lowStaminaTrigger": 30 }
      },
      "sausageTurnsAlly": true
    },
    "wyvern": {
      "hp": 700, "poise": 160, "threat": 20, "resist": { "pierce": 0.8, "fire": 0.5 },
      "wingBreak": { "boltHits": 3, "orDmg": 120, "crashDmg": 40, "staggerMs": 1600, "groundedMs": 6000 },
      "moves": {
        "swoop": { "circleMs": 1200, "lineTellMs": 500, "tellColor": "red", "dmg": 40, "kind": "slash", "recovery": 600, "parryStumbleMs": 600 },
        "tailSting": { "tell": 600, "tellColor": "yellow", "active": 100, "recovery": 500, "dmg": 22, "kind": "pierce", "poisonDps": 2, "poisonMs": 6000 },
        "gust": { "tell": 700, "tellColor": "red", "durationMs": 3000, "push": 200, "recovery": 400 },
        "snatch": { "belowHpPct": 0.5, "tell": 1000, "tellColor": "red", "dmg": 35, "breakFreeStabs": 3, "breakFreeDmg": 15 }
      },
      "lanceGroundedMult": 1.5
    }
  },
  "boss": {
    "baron_bastion": {
      "arena": { "minTiles": 14, "camZoom": 0.8 },
      "phase1": {
        "towerSize": 160, "walkSpeed": 40, "turnRate": 0.6,
        "legs": { "count": 6, "hp": 140, "resist": { "slash": 1.0, "blunt": 1.3, "fire": 2.0, "pierce": 0.8 }, "breakToTopple": 3, "kneelMs": 1200 },
        "ram": { "tellMs": 700, "tellColor": "red", "triggerRange": 150, "reach": 120, "dmg": 35, "kind": "blunt", "knock": 260, "recovery": 600, "exposesFrontLegsMs": 600 },
        "topple": { "tellMs": 1500, "dmg": 80, "kind": "blunt" },
        "deckCrossbowmen": { "count": 3, "hp": 30 },
        "boltRain": { "circles": [3, 5], "r": 50, "tellMs": 1000, "everyMs": 2500, "dmg": 14, "kind": "pierce", "shieldBlockable": true },
        "oil": { "tellMs": 800, "tellColor": "red", "tiles": 4, "cooldownMs": 6000, "dmg": 20, "dps": 6, "puddleMs": 12000, "ignitedDmg": 30, "triggerRange": 120 },
        "drawbridge": { "tellMs": 900, "tellColor": "red", "w": 160, "h": 200, "dmg": 45, "kind": "blunt", "downMs": 2500, "frontLegMult": 1.5, "triggerRange": [150, 300] },
        "ballista": { "trackMs": 1400, "lockMs": 300, "tellColor": "red", "speed": 1100, "dmg": 50, "kind": "pierce", "cooldownMs": 7000, "deflectToLegDmg": 100, "piercesRetainers": true },
        "stomp": { "tellMs": 700, "tellColor": "yellow", "r": 70, "dmg": 30, "kind": "blunt", "recovery": 500 }
      },
      "baron": {
        "hp": 1100, "poise": 200, "speed": 95, "turnRate": 2.6,
        "plates": { "helm": 120, "front": 260, "back": 160 },
        "haftGuard": { "coverHalfDeg": 60, "pryable": true },
        "idleBetweenStringsMs": { "above75": 1600, "above50": 1100, "below50": 900 }
      },
      "phase2": {
        "filibuster": { "tellMs": 800, "tellColor": "red", "durationMs": 2400, "r": 110, "tickMs": 400, "dmg": 30, "kind": "blunt", "dizzyMs": 1000 },
        "tollRush": { "tellMs": 600, "tellColor": "red", "dash": 320, "dmg": 40, "kind": "blunt", "recovery": 700, "wallStunMs": 1400 },
        "gavelDrop": { "tellMs": 1000, "tellColor": "red", "aimLockBeforeMs": 300, "r": 90, "dmg": 70, "kind": "blunt", "embeddedMs": 1200 },
        "tollCollection": { "tellMs": 500, "tellColor": "red", "range": 70, "dmg": 25, "goldDropPct": 0.10, "recovery": 600, "lingerTriggerMs": 1500, "lingerRange": 80 },
        "haftRebuke": { "afterGuardHits": 2, "active": 200, "recovery": 400, "dmg": 15, "kind": "blunt", "poise": 50 },
        "objection": { "tellMs": 400, "tellColor": "yellow", "active": 100, "reach": 100, "recovery": 450, "dmg": 22, "kind": "blunt" },
        "rallyHorn": { "atHpPct": 0.75, "tellMs": 1200, "summons": { "man_at_arms": 3, "sergeant": 1 }, "baronPaceMult": 0.7 }
      },
      "phase3": {
        "atHpPct": 0.5,
        "launch": { "shadowMs": 1400, "trackMs": 900, "r": 120, "ringR": 220, "dmg": 60, "ringDmg": 20, "kind": "blunt", "groundedMs": 1600, "selfHelmPi": 40 },
        "betweenLaunchesMs": [6000, 8000],
        "doubleLaunchBelowPct": 0.25,
        "rope": { "hp": 60, "misfireStunMs": 3000 },
        "bribe": { "gold": 50 },
        "ovenOnLandingMs": 6000
      },
      "defeat": { "yields": true }
    }
  },
  "encounters": {
    "threat": { "war_dog": 1, "man_at_arms": 2, "crossbowman": 2, "sergeant": 3, "knight_heavy": 6, "wyvern": 20 },
    "tiers": {
      "early": { "budget": [4, 6], "maxKnights": 0 },
      "mid": { "budget": [8, 12], "maxKnights": 1, "maxFormations": 1 },
      "late": { "budget": [14, 18], "maxKnights": 2, "knightFeints": true, "sergeantPairs": true }
    }
  },
  "difficulty": {
    "polite": { "tellMult": 1.3, "parryBonusMs": 60, "enemyDmgMult": 0.7, "yieldMorale": 40, "wheelTimeScale": 0.15 },
    "standard": { "tellMult": 1.0, "parryBonusMs": 0, "enemyDmgMult": 1.0, "yieldMorale": 30, "wheelTimeScale": 0.3 },
    "unreasonable": { "tellMult": 0.85, "parryBonusMs": -30, "enemyDmgMult": 1.25, "yieldMorale": 20, "allKnightsFeint": true, "baronGrabTellMs": 400 }
  }
}
```

---

## 12. Integration notes for the builders

These are suggestions for the combat, enemy, boss and economy builders. Nothing here edits game code.

**Plates on top of `Actor`.** Implement plates as a mixin in `js/combat/` that wraps `onBeforeHit(info, scene)`:
1. If `info.riposte` or the target's `riposteT > 0` → return null (normal damage; ripostes ignore plates).
2. Compute the zone: `overhead && plates.helm > 0` → helm; else `rel = Math.abs(angleDiff(info.angle + Math.PI, this.face))` → front / back / side.
3. If the zone is side, or that plate is 0, or the target is staggered or in a recovery state, the gap is open: for `pierce`, multiply `info.dmg` by `info.gapMult || 1.6`; return null to let normal damage run.
4. Otherwise scale `info.dmg` and `info.poise` by `plates.vsKind[kind]`, subtract plate damage (× `info.plateMult || 1`) from that plate, and return null. If the plate hits 0: pop it (fx, 90 ms hit-stop, spawn an iron pickup, `maxPoise *= 0.75`).
`scene.hit()` already passes the whole spec through as `info`, so new fields (`overhead`, `gapMult`, `plateMult`, `armorPierce`) need no core change.

**Recovery flag.** Enemies should set `this.recovering = true` during recovery so the plate mixin and Hugh's scan can show gaps. (Or use `state === 'recover'` as a convention.)

**Input.** Swap tap = grip cycle (warhammer: head flip); Swap hold ≥ 250 ms = order wheel. `input.buffered('swap')` gives the tap; the hold needs `input.down('swap')` plus a timer. Double-tap and hold on Lock for quick orders. No new bindings needed. **Request for the integrator:** gamepad has `swap` on button 12 (d-pad up); that works for both tap and hold.

**New content IDs this doc proposes** (not in the canon manifest yet; needs the integrator's OK):
- `kite_shield` as an offhand item: `G.state.player.offhand = 'kite_shield'`.
- `lance` as a mount-only weapon (`R.weapons.lance` with `mountOnly: true`) and the mount entity `gerald` (`R.mounts.gerald`, a new registry table).
- Enemy variants by opts, not new IDs: `man_at_arms` with `opts.variant` `'sergeant'` or `'handler'`.
- Retainer entities `retainer_spearman`, `retainer_crossbower`, `retainer_pavise` (team `player`), spawned from the Economy builder's crew roster.
- Consumable `suspicious_sausage`; bolt types `bolt_bodkin`, `bolt_fire`.
- Events: `enemy:yielded {e, scene}`, `enemy:ransomed {e, scene, bundle}`, `morale:changed {group, value}`, `plate:popped {e, plate}`. Economy can count ransoms; Story can react to the first one.

**sfx/fx needs** beyond the canon list (the audio/art builder can alias): `clank` (plate on slash, can alias `block`), `plate_pop` (alias `hit_heavy` + `sparks`), `crank` (crossbow span tick, alias `reload`), `horn` (alias `boss_intro`), `gallop` (alias `step`, pitched), `neigh`. fx: `plate` (a plate flying off), `splinters` (lance break, alias `dust` with brown).

**Heat.** `man_at_arms` is the guard type for Feudal (as canon). Squads sent by the heat system at heat ≥ 3 include a sergeant, so heat chases are also formation fights.

---

## 13. How this age differs from its neighbours (checklist for the other combat threads)

- **Age 1 (Muck):** improvised melee, no armor model, no warband, no ransom. Feudal introduces damage-kind vs armor, the shield, formations and morale.
- **Age 3 (Renaissance):** blackpowder and fencing. Plate stops mattering (bullets punch through; Feudal plate rules should not carry forward except on clockwork sentries, if that thread wants them). Feudal's grips don't carry over; Renaissance gets its own tempo-parry identity.
- **Reusable across ages:** the tell-colour rule (yellow / red / teal / white) and the morale/yield idea (later ages can turn it into arrests, bribes or surrenders with their own flavour).

---

## 14. Prototype notes

`prototypes/02-feudal-plate-and-grip.html` is a single-file playable slice: one `knight_heavy`, two `man_at_arms`, one `crossbowman`, the three longsword grips with Switch Strike, sword and kite shield, the crossbow with Clean Span, plates, morale and ransom. Controls are listed on screen (WASD, mouse, Space, X, K, R, F, 1–3, N for the next wave). It uses the numbers in section 11, with these prototype-only shortcuts: popped plates pay their iron instantly, every light can be dodge-cancelled 120 ms into recovery, at most two melee enemies attack at once, and Oven Mode, pavises, Brace, dogs, retainers and the mount are left out. Playtest findings worth carrying into the build: the helm-first rule for overhead attacks reads well (it's why the knight's intended solve starts with the helm), and the riposte needs ~90 px reach with a short slide-in, or parried spearmen end up out of range.
