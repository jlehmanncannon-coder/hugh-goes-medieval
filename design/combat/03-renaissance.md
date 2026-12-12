# Age 3 Combat: The Renaissance-ish

**Region:** `vellenza` · **Boss:** `maestro_volo` · **Years:** 1450–1700 · **Age index in code:** `2`
**Status:** design, ready for the combat, enemy and boss builders.
**Supersedes:** the combat section of `design/ages/03-renaissance.md` (the chapter doc owns story, places and missions; this doc owns how fighting works).

All times are in milliseconds (ms), distances in pixels (one tile = 40 px), damage and poise in the units of `core/actor.js` (a muck-age peasant has 30 hp; Hugh has 100 hp at the start of the game). Every number here is a starting point for tuning, collected as JSON at the end of the doc.

---

## 1. The pitch in one breath

The Dark Ages hit things with lumps. The Feudal age hid behind shields. In the Renaissance, **every hit is a decision about distance, timing and one precious shot.**

Hugh walks into Vellenza, a city of painters, poisoners and very tight trousers, and discovers that here violence is an *art form with rules*. Fights are about **Measure** (standing exactly one blade-length away), **the Bind** (catching the enemy's blade on yours and answering), and **the One Good Shot** (a flintlock that hits like a cart but takes four careful steps to reload, and fills the room with smoke when it fires). Wind-up **clockwork gadgets** bend fights in your favour, and formal **Duels** turn combat into a paying spectator sport.

Hugh's take: *"Fencing is just a conversation where both parties are trying to win the argument with a pointy stick. I am excellent at conversations."*

### The four pillars of this age

| Pillar | What the player does | Why it is fun |
|---|---|---|
| **Measure** | Hits with the very tip of the rapier deal 1.5x damage and 2x poise. Too close and you are *jammed* (0.6x). | Turns spacing into the core skill. Every step forward or back matters. Rewards reading the enemy's reach, not mashing. |
| **The Bind** | A tight parry that catches the blade, freezes both fighters for a beat, then lets you riposte, shove, or fire your pistol point-blank. | Parry becomes a *conversation* with three answers instead of one, and each answer suits a different enemy. |
| **The One Good Shot** | One loaded shot. Huge damage and poise. Reloading is a four-step rhythm minigame you can do while walking. Every shot leaves a smoke cloud that blocks sight lines. | Every shot is an event. The reload window creates a tense push-pull: you punish enemy reloads, they punish yours. Smoke turns gunfire into terrain. |
| **Panache** | A style meter filled by tip hits, binds, perfect dodges and feints. Spend it on Flourishes. Crowds throw coins at a stylish fighter. | Ties combat directly into the crime-money loop: fighting *well* literally pays. |

Wind-up **clockwork gadgets** and **Duels** sit on top of the pillars (sections 5 and 6).

### How this age differs from its neighbours

| | Feudal (age 2) | **Renaissance (age 3)** | Industrial (age 4) |
|---|---|---|---|
| Core verb | Block and bash through shields | **Space, bind, answer** | Shoot, take cover, reload fast |
| Dodge | Roll | **Volte: a short sidestep with a counter window** | Slide |
| Defence | Big shield, absorbs | **Thin blade, must be precise** | Cover |
| Ranged | Crossbow, slow but repeatable | **One shot, then a four-step reload; smoke** | Six-shot revolver |
| Enemy problem | Armour, poise walls | **Enemies that read and parry you; volleys** | Numbers, flanking |
| Unique resource | None | **Panache** | (their doc) |

Shared grammar kept from every age: stamina, light/heavy, block/parry, i-frame dodge, lock-on, poise and stagger, riposte crits (`riposteT`), hit-stop and screen shake, readable telegraphs.

---

## 2. Measure: the distance game

Every rapier attack has a **reach** and a **tip zone**: the outer 22% of its reach.

- **Tip hit ("Punta")**: target's edge is inside the tip zone. 1.5x damage, 2x poise damage, a bright *ting* sound (`parry` sfx pitched up), a small gold star, +8 Panache.
- **Body hit**: normal damage.
- **Jammed**: target's centre is closer than 30% of the reach. 0.6x damage, no poise damage, Hugh's attack visibly bends ("Sorry, too close, this is awkward").

**Readability.** When locked on with a rapier, a faint gold arc on the ground in front of Hugh shows the tip zone. It brightens when the locked target's edge is inside it. The arc can be turned off in settings ("Measure guide: on / subtle / off").

**Why it works.** Soulslike fighting is mostly about *when*. Measure adds *where*, and the Renaissance enemies are built to test both: fencers step in and out of your measure, musketeers want you far, sentries punish you up close. A player who learns Measure feels like a real fencer without needing a single new button.

**Enemy measure.** Enemies obey the same rule, which the player can exploit: stepping *into* a fencer's thrust (jamming it) halves its damage. This is taught by the Fencing Academy master in the first fight (see section 8).

---

## 3. Player moveset

Default bindings follow `core/input.js`. Frame data is **startup / active / recovery** in ms. "Cancel" lists what can interrupt recovery early.

### 3.1 Rapier (the age's signature weapon, id `rapier`)

Reach 72 px, tip zone 56–72 px. Fast, precise, low base damage, pierce.

| Move | Input | Startup | Active | Recovery | Stamina | Damage | Poise | Notes |
|---|---|---|---|---|---|---|---|---|
| Thrust (light 1) | LMB | 130 | 60 | 190 | 10 | 14 | 6 | Line hitbox, width 10. Tip-zone bonus applies. |
| Cut (light 2) | LMB in chain | 120 | 90 | 210 | 10 | 12 | 5 | 100° arc, r 64. Hits multiple. No tip bonus (it is a cut). |
| Double thrust (light 3) | LMB in chain | 150 | 60 + 60 | 330 | 14 | 10 + 14 | 6 + 8 | Two thrusts, 120 ms apart. Ends the chain. |
| Lunge (heavy) | K or hold LMB | 260 (hold to 700) | 100 | 480 | 24 | 30 | 25 | Slides 90 px forward (up to 150 px fully held). Always counts as a tip hit if it connects at full extension. Hyper-armour during active frames vs. light enemy attacks (poise threshold 15). |
| Feint | Block during heavy startup | n/a | n/a | 180 | 8 | 0 | 0 | Cancels the lunge. Enemies with a parry or counter (fencer, duelists, Volo phase 2) commit to it and are **Wrong-footed** for 450 ms (riposteT 0.45). +12 Panache when it wrong-foots. |
| Running thrust | LMB while sprinting | 110 | 80 | 340 | 14 | 20 | 14 | Covers 60 px. Good gap-closer. |
| Volte counter | LMB within 500 ms of a perfect volte | 80 | 60 | 220 | 6 | 14 | 12 | Always a tip hit (crit gold star). |
| Riposte | LMB on a target with riposteT > 0 | 90 | 60 | 300 | 0 | 14 x 2.5 | 30 | Uses engine `riposteMult` 2.5; tip bonus stacks for 2.5 x 1.5. |

Chain timing: the next light is accepted from 60% of the current recovery; buffered presses use `input.buffered('light', 180)`.

**Block (hold RMB).** The rapier is a poor shield: 55% damage reduction, stamina drain 1.2 per point of damage blocked, no poise protection beyond 20. Blocking exists so a panicked player survives; parrying is how you win.

**The Bind (tap RMB).** The age's parry.

| Window | Time from press | Result vs. melee | Result vs. projectile |
|---|---|---|---|
| Perfect Bind | 0–150 | No damage. Attacker is **bound**: both freeze 250 ms (hit-stop 0.08 s plus slow-mo 0.5x for 0.17 s), then attacker gets riposteT 0.9 s. +15 Panache. | Deflectable projectiles (darts, gears, bombs) are batted back at the shooter for 1.5x their damage. +10 Panache. |
| Deflect | 150–280 | No damage, 8 stamina chip. Attacker pushed back 30 px. No riposte. | Projectile is knocked aside (harmless). |
| Whiff | none | 250 ms recovery, cannot block. | n/a |

Musket and pistol balls cannot be bound except with the **Ball Cutter** technique (section 3.5). The Bind cannot catch enemy attacks marked **unbindable** (red-orange telegraph, see 7.0): those must be dodged.

**From a Bind, Hugh has three answers** (any of these within the 0.9 s riposteT):

1. **Riposte** (LMB): the high-damage crit above. The default answer.
2. **Shove** (K / heavy): 60 ms startup, 0 damage, 40 poise, knock 320. Pushes the target out to exactly tip range and stamina-breaks shields. Best against groups: buys space, and the shoved enemy can be tip-lunged as it recovers.
3. **Point-Blank Courtesy** (off-hand fire, see 3.3, needs a loaded pistol): 70 ms startup, pistol shot at x1.5 damage (120) and 100 poise, guaranteed stagger on any non-boss, big knockback. Spends the shot, so you will need to reload. Hugh says "Pardon me." just before it goes off.

**Volte (Space).** The Renaissance dodge is a quick sidestep, not a roll.

| Property | Value |
|---|---|
| Duration | 220 |
| I-frames | 30–190 (160 ms) |
| Distance | 64 px, sideways relative to lock-on target if locked, else in move direction |
| Stamina | 13 |
| Recovery | 120 (cancel into any light from 60) |
| Perfect Volte | an enemy hit lands during the first 100 ms of i-frames: 60 ms slow-mo at 0.4x, +10 Panache, next light within 500 ms becomes a Volte counter |
| Backstep | Space with no direction: 180 ms, i-frames 20–120, 48 px back. Moves you *out* of jam range into tip range. |

A short sidestep instead of a long roll keeps Hugh *inside* the fight, close enough to counter, which is what fencing feels like.

**Stamina.** Max 100. Regen 38/s after 450 ms without spending; 15/s while blocking. Out of stamina: cannot volte or lunge, lights cost health-free but are 30% slower.

### 3.2 Saber (id `saber`, unlocked mid-chapter)

The heavier, cutting option for players who miss their old swords. Reach 64 px, no tip zone, wide arcs, better block (70% reduction, poise protection 35).

| Move | Startup | Active | Recovery | Stamina | Damage | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Light 1 (cut) | 160 | 100 | 240 | 13 | 18 | 10 | 120° arc |
| Light 2 (back cut) | 150 | 100 | 250 | 13 | 18 | 10 | 120° arc |
| Light 3 (rising cut) | 190 | 110 | 380 | 16 | 24 | 18 | Launches small enemies (knock 200) |
| Heavy (moulinet) | 380 | 220 | 520 | 26 | 36 | 32 | 360° spin, r 70. Crowd control. |
| Bind / Volte | same as rapier | | | | | | |

The saber deals with crowds (urchins, sentries' blunt weakness doesn't apply) at the cost of Measure bonuses and Panache income (no tip hits). The rapier remains the high-skill, high-reward choice.

### 3.3 The One Good Shot: flintlock pistol (id `flintlock`)

The pistol lives in Hugh's **off-hand**: he fences and shoots without swapping.

**Inputs.** Two ways to fire, so the design works whatever the input contract settles on:
- **Off-hand quick shot**: a new input action `offhand` (proposed default: **C**, mouse button 4, gamepad **R2**). Fires toward the aim (mouse or lock-on target). Usable during rapier recovery from 50% onward.
- **Pistol in hand**: equip the flintlock as the main weapon (1–4 or X). RMB aims (as the contract already says), LMB fires. Hugh stops fencing but aims steadier.

| Property | Value | Notes |
|---|---|---|
| Draw (off-hand) | 120 | From pressing `offhand` to the hammer falling. |
| **Lock time** | 110 | The flint sparks, *then* the ball leaves. A visible puff in the pan at press. Players learn to lead targets slightly. This tiny delay is the age's gun feel. |
| Damage | 80 (bullet) | Well-Seated shot: 96 |
| Poise | 60 | Staggers every humanoid enemy of this age from full poise. |
| Knock | 260 | |
| Range | 420 | Damage falls to 60% between 300 and 420. |
| Spread | 9° hip-fire, tightens to 1.5° after aiming 600 ms ("Steady", a tiny tick sound) | |
| Recoil | Hugh slides back 14 px | |
| Smoke | Cloud r 56 at the muzzle, drifts 10 px/s with wind, lasts 4000 ms, **blocks line of sight** (`map.los` treats it as a wall for AI targeting and for aim-assist) | |
| Rounds | 1 | `mag` = 0 or 1; `reserve` = cartridges carried (start 12, max 24, upgrades raise it) |

**Reload: Powder, Ball, Ram, Prime.** Pressing R starts a four-step reload. Each step shows a small pointer sweeping across a bar beside Hugh; tap R when it crosses the bright notch.

| Step | Base time | Perfect tap | Sloppy tap / no tap |
|---|---|---|---|
| Powder | 450 | completes at 300 | completes at 650 |
| Ball | 450 | completes at 300 | completes at 650 |
| Ram | 500 | completes at 350, and the shot is **Well-Seated** (+20% damage, +10 Panache when it hits) | completes at 750 |
| Prime | 400 | completes at 250 | completes at 600 |
| **Total** | 1800 | **1200** | 2650 |

- Hugh moves at 55% speed while reloading. He can block but not bind.
- **Volte, being hit or attacking pauses the reload; progress is kept by step.** Coming back to it resumes at the next step. This makes "reload in the gaps" a real skill instead of a death sentence.
- Option "Auto-reload" (accessibility): steps complete at the base times without taps; no Well-Seated.
- `upgrades.reloadMult` scales all step times.

**Misfire.** In rain or after wading through water, each shot has a 15% chance to *flash in the pan*: a puff, no ball, the shot is lost. Enemies who see it **laugh** (a 700 ms taunt, a free punish window). The tech upgrade *Waxed Cartridges* removes it. Hugh: "That was a demonstration shot."

**Why one shot is fun.** A six-shooter is a stream of small decisions. One shot is a single big one. It makes the pistol a *threat* the enemy AI respects: when Hugh's loaded pistol is raised, fencers back off and musketeers seek smoke. Unloaded, Hugh is a fencer. The rhythm of a fight becomes: fence, find the opening, fire, reload in the gap you've earned.

### 3.4 Blunderbuss (id `blunderbuss`)

A two-handed main weapon, late chapter. Crowd breaker.

| Property | Value |
|---|---|
| Fire | Startup 180 (lock time), 8 pellets, 12 dmg each (bullet), poise 8 each, 50° cone, range 170 |
| Self-recoil | Hugh slides back 46 px, 300 ms recovery |
| Smoke | r 90, 5000 ms |
| Reload | 5 steps (Powder, Shot, Wad, Ram, Prime), total 2200 base, 1500 perfect |
| Special | Point blank (< 60 px) all 8 pellets hit: 96 dmg, poise 64, knock 520 |
| Hugh | "Technically it is a musical instrument. It only plays one note." |

### 3.5 Advanced techniques (unlocked by Academy lessons or tech)

| Technique | How | Effect | Cost |
|---|---|---|---|
| **Ball Cutter** | Bind exactly 0–70 ms before a musket ball or pistol ball reaches Hugh | The ball splits in two around him. No damage. +25 Panache and a crowd gasp. | Needs 30 Panache to attempt (spent on success). Lesson: "Physics Is a Suggestion". |
| **Tempo Steal** | Lunge timed to hit during an enemy's attack startup | Interrupts any non-hyperarmour attack, +poise 20 | none; learned naturally, taught by the master |
| **Measure Break** | Backstep then immediately lunge | Lunge startup drops to 180 | none |
| **Off-hand Reload** | Equip the `clockwork_second` gadget | A little automaton on Hugh's shoulder performs reload steps while you fence (section 5) | Wind |

### 3.6 Carried-over weapons

Old weapons still work, but the age tests them. Fencers and Volo **auto-parry any melee move with startup over 300 ms** if they are facing Hugh (they telegraph the parry with a smug blade twirl). So the longsword and warhammer become "open the back, then smash" tools rather than default buttons. Crossbows reload in 1.6 s with no smoke and no Well-Seated bonus: reliable but plain. This nudges players to the new kit without forbidding the old.

---

## 4. Panache

A gold meter under Hugh's stamina bar, 0–100.

| Source | Gain |
|---|---|
| Tip hit | +8 |
| Perfect Bind | +15 |
| Projectile bound back | +10 |
| Perfect Volte | +10 |
| Feint that wrong-foots | +12 |
| Riposte kill | +10 |
| Well-Seated shot hits | +10 |
| Ball Cutter | +25 |
| Getting hit | −15 |
| Idle (no gain for 5000 ms) | −6 per second |

**Passive at 50+ ("Showing Off").** +10% damage, and Hugh's visor shows ^‿^.

**Crowd tips.** In town zones (`scene.anchors.town` radius 600) and in Duels, every Panache gain also drops gold coins from onlookers: `gold = round(gain * 0.4 * ageGoldMult)`. Stylish play literally funds the crime empire. Clumsy play draws boos (pure flavour).

**Spend at 100: Flourish, "The Customer Satisfaction Sequence".** Press light + heavy together. Hugh locks to the nearest enemy and performs seven tip-thrusts in 900 ms under 0.5x slow-mo (world, not Hugh), 22 damage each, each a guaranteed tip hit (33 effective), ending with a bow. Invulnerable throughout. Against bosses it does 60% and cannot be used while the boss is airborne. Panache resets to 0.
Hugh, mid-flourish: "Is there anything else I can help you with? Anything? Anything else?"

**Spend at 30+: Ball Cutter** (see 3.5).

---

## 5. Clockwork gadgets

Gadgets are `type: 'throw'` weapons placed on quick slots 3–4. **Hold the slot key to wind; release to deploy.** Winding takes 400 ms per turn, up to 3 turns; Hugh can walk (60% speed) while winding, which shows a key turning on his back and a satisfying ratchet sound. More turns = stronger effect. Each gadget has charges restored at checkpoints and can be rebuilt with saltpeter and iron at the tech bench.

| Gadget (proposed id) | 1 turn | 2 turns | 3 turns | Charges | Best against |
|---|---|---|---|---|---|
| **Sir Tick-Tock** (`clockwork_decoy`), a wind-up toy knight who marches and insults enemies | Taunts for 2000 ms | 4000 ms | 6000 ms, and explodes into springs at the end (30 dmg, r 60) | 3 | Musketeer volleys (they waste shots on him), crowds |
| **Snapjaw** (`spring_snare`), a clockwork beetle trap | Roots a target 1000 ms | 2000 ms | 3000 ms, and the beetle scuttles to the nearest enemy | 4 | Fencers who keep leaving your measure, charging brutes |
| **Grapnel Lark** (`grapnel_lark`), a mechanical bird with a hook | Pulls a small enemy to exactly tip range | Pulls Hugh to a large enemy or a ledge | Pulls and stuns 600 ms | 5 | Alchemist bombers hiding at the back, Volo in the air |
| **The Clockwork Second** (`clockwork_second`), a shoulder-mounted reloading automaton | Performs 1 reload step | 2 steps | 3 steps; perfect timing on all (Well-Seated) | 2 | Keeping the pistol ready during long duels and the boss |

Gadgets give the age its tinkering identity and give lower-skill players real tools: a decoy and a snare make a hard fencer fight fair. They are deliberately **banned in formal duels**, see below.

Hugh, winding: "One moment, please. Your fight is important to us."

---

## 6. Duels: "Affairs of Honour"

Vellenza's citizens challenge Hugh constantly (he keeps correcting people's grammar). Declining is rude, so Hugh never declines. Duels are a repeatable money activity and the age's combat showcase. The chapter doc places the duelists; this section defines how duels play.

**Setup.** A chalk ring (r 8 tiles) appears; a crowd fills the edge (spectator NPCs, purely visual). Wager screen: stake 25–500 gold (capped by wallet); win pays 2x. Stepping out of the ring = yield (lose wager, no death penalty). Hugh never dies in a duel: dropping to 0 hp is a loss at 1 hp.

| Terms | Rules | What it tests |
|---|---|---|
| **First Touch** | First clean hit wins. A tip hit or riposte counts; a jammed hit doesn't. | Pure Measure and timing. 10–25 seconds. |
| **To the Yield** | Reduce the opponent to 25% hp. | Full fencing. |
| **Pistols at Ten Paces** | Back to back, both walk. A count shows 1…10. On TEN, press `offhand` to turn and fire. Turning on exactly TEN (within 120 ms) gives a Steady shot. Turning early is **dishonourable**: the crowd boos, the opponent gets a free Steady shot at you, you get Infamy. Both shots miss? Swords. | Nerve and rhythm. Hugh counts in binary: "One. Ten. Eleven. One hundred…" (the visible count is the real one). |
| **The Gentleman's Agreement** | Two-on-two with a hired crew member as your second. | Late chapter; teaches fighting with an ally. |

**Rules and Infamy.** Using gadgets, the blunderbuss, or hitting a yielded opponent wins the duel but grants **Infamy**: +1 heat (`heat:changed`), the crowd pelts Hugh with vegetables (cosmetic decals), and duelists' later wagers are 50% lower. It is allowed, because Hugh is a warlord, and it costs you, because Hugh is also polite.

**Where duels live.** The chapter doc runs duels through its crime `duel_for_hire` at `crime_5` (the Piazza dei Duelli): it owns the anchor, cooldown, Heat and payouts. The rules in this section run each bout.

**Named duelists.** Eight named duelists form a ladder, each a fencer variant with one signature quirk. Their names and quirks are in section 9.

---

## 7. Enemies

### 7.0 Telegraph language (shared with all ages)

| Colour of `telegraphColor` | Meaning |
|---|---|
| Gold `#ffc53d` blade glint | Bindable melee attack |
| Pale blue `#9fd8ff` short glint | A **feint** (fencers only). It never connects. |
| Red-orange `#ff6a3d` | Unbindable: dodge it |
| Red line on the ground | Gun aim. It tracks, then **freezes 250 ms before the shot**: the freeze is the volte cue. |
| Ground shadow circle | Something is landing here |

### 7.1 Musketeer (`musketeer`, the guard type)

The age's lesson: **punish the reload, respect the volley.**

| Stat | Value |
|---|---|
| hp / poise / armor | 70 / 40 / 0.1 |
| speed | 95 |
| resist | fire 1.2 |
| preferred range | 260–380 px |
| loot | gold 14–24, saltpeter 0–2 |

| Move | Tell | Startup | Active | Recovery | Damage | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Aimed shot | Kneels, red aim line tracks Hugh at 2.2 rad/s, freezes 250 ms before firing | 1100 | instant | n/a | 45 (bullet) | 40 | Leaves a smoke cloud like Hugh's. Projectile speed 900 px/s (too fast to react to after the shot; react to the freeze). |
| Reload | Rammer bobs, 4 visible steps | 3500 | | | | | **The punish window.** If hit for 20+ poise during reload, he drops the rammer and restarts. |
| Butt-stroke | Shoulders the musket, gold glint | 320 | 80 | 520 | 14 (blunt) | 20 | Used when Hugh is within 70 px. Bindable. |
| Bayonet lunge | (Captain only) red-orange glint | 450 | 120 | 600 | 26 (pierce) | 30 | Unbindable. |

**Squad behaviour.** Musketeers come in lines of 2–4 with a **Volley Captain** (hp 110, red sash). The captain shouts "Present!" (aim lines appear on all) and "Fire!" (all fire together). Unled squads fire staggered, 400 ms apart. Volleys always leave a smoke wall; musketeers *cannot see through their own smoke*, so a player who survives a volley gets a 4-second window to close in. The captain calls the next volley only once all are reloaded, so killing the captain makes the squad fire one by one. As guards (heat system), they arrive in pairs, and from Heat 75 a captain joins them (the chapter doc's `musketeer {sergeant:true}` is this same unit).

**Counters.** Close in during the reload; use smoke to approach; decoy (they shoot Sir Tick-Tock); Ball Cutter for show-offs; shoot the captain first.

Barks: "Halt in the name of the Doge!" "Is that… a very shiny monk?" Reloading: "Powder… ball… where's my ball… Gianni, have you got my ball?"

### 7.2 Fencer (`fencer`)

The age's lesson: **don't mash; vary your rhythm; feint.**

| Stat | Value |
|---|---|
| hp / poise / armor | 90 / 35 / 0 |
| speed | 150, strafes in an arc at the edge of his measure (78 px) |
| loot | gold 20–35 |

| Move | Tell | Startup | Active | Recovery | Damage | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Thrust | Gold glint | 260 | 60 | 340 | 18 | 14 | Reach 78. Bindable. Jam it by stepping in: 9 dmg. |
| Feint thrust | Blue glint, 150 ms | 150 | none | 120 | 0 | 0 | Then a real thrust 200 ms later. Binding the feint = Whiff. |
| Advance-lunge | Steps back, gold glint, stamps | 420 | 120 | 600 | 26 | 24 | Covers 140 px. Volte through it for a perfect volte. |
| Flèche-run | Red-orange glint, leans | 500 | 300 | 800 | 30 | 30 | Unbindable charge. Overshoots if dodged: back exposed 800 ms. |
| **Read & Parry** | Smug twirl after reading you | instant | 400 | n/a | | | If Hugh uses the same attack in the same rhythm 3 times in a row (two lights within ±80 ms of the previous gap), the fencer shows a "!" and parries the next one: Hugh is bound and eats a riposte (36 dmg). Also parries any carried-over melee with startup > 300 ms. |
| Retreat step | none | 0 | | 300 | | | When Hugh's pistol is loaded and raised, 50% chance to back off out of range. |

**Counters.** Vary rhythm (chain into a backstep, then lunge); feint the lunge to bait his parry (**Wrong-footed**); bind his real thrust; volte his advance-lunge; shoot him when he commits to a flèche; snare to pin him inside your measure.

Bark on being feinted: "Oh, you *cad*." Hugh: "I've been called worse by a toaster."

### 7.3 Alchemist Bomber (`alchemist_bomber`)

The age's lesson: **watch the ground, hit the bombs back, aim for the bandolier.**

| Stat | Value |
|---|---|
| hp / poise / armor | 50 / 15 / 0 |
| speed | 110, stays 200–320 px away, behind allies |
| resist | fire 0.5, explosion 0.5 |
| loot | gold 12–20, saltpeter 1–3 |

| Move | Tell | Startup | Flight | Effect |
|---|---|---|---|---|
| Fire flask | Uncorks with a pop, flask glows orange; landing shadow | 600 | 900 ms arc | 28 dmg (explosion) r 60, then a fire pool r 50 for 4000 ms (8 dmg / 500 ms) |
| Glue flask | Green-brown glow | 600 | 900 | Pool r 70 for 5000 ms: 50% slow, volte distance halved |
| Giggle gas | Pink glow | 700 | 900 | Cloud r 80 for 4000 ms: stamina regen halved, Hugh's voice lines are replaced by suppressed giggles ("This is not funny. Hee. This is a stress test.") |
| Triple toss | Three pops in a row | 900 | 900 | Three fire flasks in a line. Used when allies are down. |
| Panic stab | Gold glint | 240 | 60 | 10 dmg if Hugh gets within 50 px; then flees |

**Counters.** Every flask is **deflectable**: bind it in flight (or hit it with any light attack in the last 250 ms before landing) to send it back. A pistol shot to the bomber has a 100% chance to hit the **bandolier** if fired from behind or from the side (> 60° off his facing): it explodes for 60 dmg r 90, which hurts *his* allies. The Grapnel Lark yanks him to the front line.

### 7.4 Clockwork Sentry (`clockwork_sentry`)

The age's lesson: **the rapier isn't always right; get behind it; turn it off and on again.**

| Stat | Value |
|---|---|
| hp / poise / armor | 220 / 120 / 0.4 |
| speed | 60 |
| resist | pierce 0.5, bullet 0.7, blunt 1.5, explosion 1.3 |
| bleeds | sparks and oil |
| loot | gold 30–50, iron 2–4 |

| Move | Tell | Startup | Active | Recovery | Damage | Poise | Notes |
|---|---|---|---|---|---|---|---|
| Hammer arm | Raises arm, gold glint, slow tick | 700 | 120 | 700 | 34 (blunt) | 40 | Bindable but the bind only Deflects (no riposte: it's a machine). |
| Double hammer | Raises both arms | 900 | 120 + 120 | 900 | 34 x 2 | 40 | |
| Spin sweep | Ticking speeds up, red-orange | 1100 | 900 (r 90) | 1200 | 28/hit, every 300 ms | 30 | Unbindable. Dizzy afterwards: 1200 ms of riposteT. |
| Steam vent | Hisses from the back | 500 | 600 (r 70, behind it only) | 400 | 12 (fire) | 10 | Punishes players who camp behind it. Only when wound > 50%. |

**The key.** A brass winding key turns on the sentry's back. Its spring runs down over 9000 ms; at empty it stops for 2200 ms to rewind itself (motionless, riposteT 2.2: a free riposte). Interacting from behind ("F: Unwind") takes 600 ms and stalls it for 5000 ms with riposteT 5.0. A pistol shot to the key (from behind, within 45° of its back) stalls it 3000 ms. Hugh: "I've taken the liberty of turning you off and on again."

**Counters.** Get behind it (it turns at only 1.6 rad/s); unwind or shoot the key; use carried-over blunt weapons (club, warhammer) or the saber; the rapier still works but tip hits are needed to make a dent.

### 7.5 Recurring threats this age

| Enemy | Renaissance twist |
|---|---|
| `dragon_whelp` | **Gilded Whelp**: wears a tiny ruff. Its fire breath now has a 700 ms "inhale" tell and lights fire pools that **detonate black-powder smoke clouds** (any smoke cloud it breathes into explodes for 30 dmg r 56). Players learn to fire *away* from whelps. |
| Bandits / peasants from earlier ages | Appear only as low-level filler outside town; they now carry pikes and are easily tip-hit. |

### 7.6 Elites and mini-boss

| Elite | Based on | Changes |
|---|---|---|
| Volley Captain | musketeer | hp 110, poise 55, commands volleys, bayonet lunge |
| Duelist (named) | fencer | hp 130–220, poise 45, one signature quirk (section 9), drops a duel trophy |
| Grand Sentry | clockwork_sentry | hp 420, two keys (both must be unwound), guards the causeway gauntlet before the boss gate (chapter mission r_m8) |
| **Mini-boss: Signora Tessera Lamafina, Headmistress of the Fencing Academy** (chapter NPC id `tessera`; enemy id `academy_headmistress`) | fencer | hp 600, two phases. Phase 2 (below 50%) she draws a second rapier and her thrusts come in pairs that must be bound twice. Fought as a duel ("To the Yield"), so gadgets cost Infamy. Graduation exam for the Bind and Feint. Drops `saber`. Fought at the end of side mission r_s9 "Lessons in Pointiness". |

---

## 8. The boss: Maestro Volo (`maestro_volo`)

**Who.** Vellenza's greatest inventor, which is to say its most enthusiastic one. He has designed a flying machine, a self-pouring wine jug, a portable cathedral and a cannon that fires smaller cannons. Volo is this age's "someone inventing the thing Hugh needs, badly", and he regards Hugh, a *thinking machine*, as either his greatest rival or his greatest stolen idea. He fights in **the Ornitottero**, a flapping wooden flying machine powered by a mainspring the size of a cartwheel.

**Arena.** The rooftop workshop of his tower (`boss_arena`, at least 14 tiles across): a round terrace with four chimneys (cover against darts), a scaffold rim, scattered blueprints and half-built gadgets. Open sky above. `scene.cam.targetZoom = 0.8`.

**Stats.**

| | Value |
|---|---|
| hp | 1800 (Phase 1: 1800→1080, Phase 2: 1080→450, Phase 3: 450→0) |
| poise | 160 (boss stagger: 1.4 s and riposteT 1.4 per engine) |
| armor | 0.2 in the machine, 0 on foot |
| resist | pierce 0.8 in the air, bullet 1.0, fire 1.3 (wooden machine) |
| Target length | 3–5 minutes for a first clear at the expected upgrade level |

### Phase 1: "The Ornitottero" (100% → 60%)

Volo is airborne (`flying: true`, `z` 60–110). **Melee can't reach him while he's airborne**, except when he's low after a swoop. The phase teaches the age's core: *one good shot, at the right moment*.

| Move | Tell | Startup | Active | Recovery / punish | Damage | Notes |
|---|---|---|---|---|---|---|
| **Quill Volley** | Wings flare wide and the mainspring **glows gold** | 750 | 5 darts in a 40° fan, 500 px/s | 600 | 14 each (pierce) | Darts are **deflectable**: Perfect Bind sends one back (21 dmg). Chimneys block them. **A pistol hit on the glowing mainspring during the 750 ms flare causes Wing Jam** (see below). |
| **Ink Pot Drop** | Climbs high, ground shadows appear under a path | 1000 (shadows) | 6 pots along a line | 800 | 16 (blunt) | Ink pools r 60 for 6000 ms: 30% slow, Hugh's visor face smears (cosmetic). |
| **Dive Swoop** | Shadow shrinks to a dot, a rising screech | 1100 | Dives along a straight line; red-orange | **1600 skid**: grounded, tangled in his own wings | 40 (blunt), knock 400 | Unbindable. The skid is the melee window: z drops to 0, melee hits land, riposteT 0 (it isn't a stagger, just an opening). |
| **Gear Spit** | Machine coughs, a gear rolls out of its belly | 500 | One spinning gear rolls along the ground and bounces off walls twice | 400 | 18 (slash) | Deflectable. |

**Wing Jam.** A pistol hit on the mainspring during a Quill Volley flare (or any Well-Seated shot hitting it while within 220 px) jams the wings: the machine spirals down (1000 ms, harmless), lands, and is grounded for **3500 ms with riposteT 1.4**. This is the main damage window of the phase. Expected loop: dodge darts, keep the pistol loaded, shoot the flare, punish, reload during his recovery climb.

Volo, phase 1: "Behold! Man was born to fly!" Hugh: "Technically I was assembled to fly, but I appreciate the inclusive phrasing."

Pacing: phase 1 alternates Quill Volley (every other attack, so the player gets ~one Wing Jam opportunity every 8–10 s), with Ink Pot or Dive between.

### Transition 1 (at 60%)

The Ornitottero loses a wing and crashes into the scaffold. Volo tumbles out, unhurt and furious, and draws **the Polimachina**: an umbrella that is also a rapier that is also a single-shot pistol that is also, he insists, a teapot. 2500 ms cutscene-in-engine, Hugh invulnerable. The crashed machine becomes a permanent obstacle and cover in the arena.

### Phase 2: "Grounded Genius" (60% → 25%)

Volo fences. This is the exam for everything the age taught: Measure, Bind, Feint, reload windows.

| Move | Tell | Startup | Active | Recovery | Damage | Poise | Notes |
|---|---|---|---|---|---|---|---|
| **Drafted Thrust** | Three ghostly blueprint lines appear: three possible thrust paths. 300 ms before the hit, the real one fills in solid gold | 700 | 60 | 400 | 30 | 25 | Bindable. Binding the real one: riposteT 0.9. The ghost lines teach "wait for the commit". |
| **Revision** | Like Drafted Thrust, but the solid line *switches* once (pale blue → gold) | 900 | 60 | 400 | 30 | 25 | Second-phase-only after 45%. |
| **Umbrella Parry** | Opens umbrella with a *fwump* | instant | 500 | | | | Volo reads rhythm like a fencer (3 same-rhythm lights) and parries any carried-over heavy weapon. Feint the lunge to Wrong-foot him: riposteT 0.45 plus "My umbrella! It's inside out!" |
| **Polimachina Shot** | Umbrella closes, red aim line tracks, freezes 250 ms | 900 | instant | then reloads for **2800 ms** (sits on a crate, muttering) | 50 (bullet) | 40 | Ball Cutter works. The reload is the big punish window of phase 2. |
| **Boomerang Gear** | Pulls a gear from his coat, tosses it overhead | 500 | Out 360 px and back, 1800 ms total | 300 | 22 | | Hits twice if you stay in its path. Deflectable on the return trip only (it's spinning toward you). |
| **Rewind** (from 40% hp) | Winds a pocket orrery: gold rings orbit him, 1200 ms, a purple ghost trail shows where he was 3 s ago | 1200 | instant | | | | If uninterrupted: Volo snaps back to his position **and hp** from 3 s ago (heals up to 90 hp). **Interrupt by hitting the orrery** (any hit of 20+ poise, or any pistol hit, during the wind-up): it backfires, Volo rewinds into an embarrassing pose (stuck mid-sneeze), **stagger 2000 ms, riposteT 2.0**. Used at most once every 20 s. |

Volo, rewinding: "Mistakes are merely drafts!" When it backfires: "That was a draft! That was clearly a draft!"

### Transition 2 (at 25%)

Volo straps his remaining wing and the mainspring to his back: **the Masterpiece**, a personal flapping rig. The music shifts up a key. **Patent Pending** (the chapter doc's gag): failed prototypes rain from the scaffold for the rest of the fight: parachuting wine jugs (harmless, comic), and every 15 s a **wind-up toy soldier** (hp 20, walks at Hugh, explodes for 15 dmg r 40; one tip-hit kills it).

### Phase 3: "The Masterpiece" (25% → 0%)

Volo alternates between short hops into the air and fencing on landing. Moves from phase 2 return with 20% shorter startups (minimum 450 ms), plus:

| Move | Tell | Startup | Active | Recovery | Damage | Notes |
|---|---|---|---|---|---|---|
| **Hop Strike** | Wings flap twice, he rises 40 px, gold glint on the descent | 600 | 100 (r 70 on landing) | 700 | 28 | Bindable on landing: a Perfect Bind knocks him out of the sky (riposteT 1.4). |
| **The Grand Flight** | At 15% hp, once. Volo climbs off-screen for 3000 ms. The music drops out. Three shadows race across the arena one after another | 3000 | Three swoops, 900 ms apart; the first two are red-orange (dodge), **the third is gold** | | 45 each | **Bind the third swoop** to "riposte the aircraft": slow-mo, Hugh parries an entire flying machine; Volo crashes, stagger 3000 ms, riposteT 3.0, and the Flourish becomes usable even below 100 Panache for this one punish. Missing the bind: just 45 damage, and the fight goes on. |

**Defeat.** Volo's machine and pride collapse together. He yields rather than dies ("I yield! I YIELD! May I have your schematics?"). The chapter doc then offers Hire him (lair R&D) or Let him fly (he returns as the Space Race rival's engineer). The combat contract is only that `die()` runs and `boss:defeated` fires; Volo must not play a death animation.

### Punish map (for tuning)

| Window | Phase | Length | Expected damage (rapier, no upgrades) |
|---|---|---|---|
| Wing Jam | 1 | 3500 ms | Riposte (35–52) + 4–5 lights ≈ 110 |
| Swoop skid | 1 | 1600 ms | 3 lights ≈ 45, or a full lunge ≈ 45 |
| Drafted Thrust bind | 2 | 900 ms | Riposte ≈ 52 or Point-Blank 120 |
| Polimachina reload | 2 | 2800 ms | ≈ 90 |
| Rewind backfire | 2 | 2000 ms | ≈ 100 |
| Grand Flight bind | 3 | 3000 ms | ≈ 160 + Flourish |

At those rates a clean run takes about 3.5 minutes; an average first run (several deaths) takes 4–5 minutes per attempt.

### Difficulty tuning knobs for the boss

`startupMult` (1.0 normal, 1.2 "Story", 0.9 "Maestro" New Game+), `windowMult` for punish windows, `wingJamRequiresSteady` (false normally; true on hard), `rewindHeal` (90).

---

## 9. The duelist ladder

Eight named duelists, fought in this order through `duel_for_hire`. Each is a `fencer` variant with one quirk. Two names come from the chapter doc; the other six are set here.

| Rung | Duelist | Quirk | Effect on play |
|---|---|---|---|
| 1 | **Lorenzo Mancino** | Southpaw | Mirrored stance: steps and lunges go the other way; tells unchanged. |
| 2 | **Ser Ottaviano Rimabella** | The Poet | Speaks rhyming couplets and always attacks on the last syllable. Listening is the tell. |
| 3 | **The Gemelli Brothers** | The Twins | Two fencers; when a smoke cloud covers them, they may swap places. |
| 4 | **Count Pipino del Tremolo** | The Nervous Nobleman | His second fights for him; hitting the count himself ends the duel instantly, but costs Infamy. |
| 5 | **Captain Brisa Pennacchio** | The Plumed Guard (chapter doc) | First fought at the masquerade. Perfectionist: parries after only 2 same-rhythm attacks, but if wrong-footed she staggers twice as long. **Yields at 10% hp.** |
| 6 | **Dottore Ambrogio Sillogismo** | The Philosopher | Stops to argue mid-fight (an 1800 ms riposte window), but each argument restores 10% of his hp. |
| 7 | **Nella "Due Pistole" Fumagalli** | The Pistoleer | Fights "Pistols at Ten Paces" and turns at NINE. Turn on NINE yourself and it isn't dishonourable ("she started it"). Also The Collector: a perfect bind of her lunge disarms her; if she binds Hugh, he drops his rapier and must volte to pick it up. |
| 8 | **Il Ventaglio** | The Fan (chapter doc, final rung) | Fights with a steel fan in the off hand. **The fan blocks bullets from the front** (and Ball Cutter attempts look silly next to it). Open the fan with a feint (wrong-footed for 450 ms, fan closed) or volte behind him, then shoot. Fans his own smoke away, so smoke cover lasts half as long near him. |

## 10. Difficulty curve for the chapter

The chapter doc owns where things happen; this is the order in which combat ideas should be introduced, so each fight teaches one thing.

| Beat | Fight | Teaches | Target time-to-kill / risk |
|---|---|---|---|
| 1 | Arrival: two lone fencers at the city gate, fought with old weapons. They parry Hugh's slow swings. | "Your old habits won't work here." | Hard on purpose, but fencers have low hp (90) so mashing still eventually wins |
| 2 | Fencing Academy lesson 1 (the rapier is given) | Measure: tip hits on training dummies, then one fencer | Safe space; dummies show the tip arc |
| 3 | Academy lesson 2 | The Bind and its three answers | Instructor only uses gold-glint thrusts |
| 4 | Market brawl: one musketeer, two fencers | Reload windows, smoke | First time the pistol matters; reserve topped up |
| 5 | Academy lesson 3 | Feint and the Read & Parry | A fencer that parries after 3 same-rhythm hits |
| 6 | Alchemist workshop heist (crime) | Bombs back to sender, bandolier shots | First mixed squad |
| 7 | First duels unlock | First Touch and To the Yield | Low stakes |
| 8 | Clockwork Sentry at a bank vault (crime) | Get behind, unwind, blunt damage | |
| 9 | Volley Captain squad | Decoys, smoke approach | Gadgets fully online |
| 10 | Mini-boss: Signora Tessera Lamafina | Exam on Bind and Feint | Drops the saber |
| 11 | Camps 1–4 escalate (see table below) | Mixing everything | |
| 12 | Grand Sentry on the causeway gauntlet (r_m8) | Two keys, positioning | |
| 13 | Maestro Volo | All of it | 3–5 min |

**Camp scaling** (world builder spawns at `camp_1`…`camp_4`):

| Camp | Enemies | Stat multiplier |
|---|---|---|
| camp_1 | 2 fencers, 1 musketeer | 1.0 |
| camp_2 | 2 musketeers + captain, 1 alchemist | 1.1 |
| camp_3 | 1 sentry, 2 fencers, 1 alchemist | 1.2 |
| camp_4 | Volley line of 4 with captain, 2 fencers, 1 sentry, 1 gilded whelp | 1.3 |

Stat multipliers scale hp and damage, not startup times: harder fights should be *busier*, not less readable.

**Expected player power on entering the age.** 140–170 max hp, 3–4 flasks, stamina 100–115. Enemy damage here assumes ~150 hp: a musketeer shot is ~30% of your health, a fencer thrust ~12%, Volo's swoop ~27%.

---

## 11. Comedy and flavour

**Weapon descriptions** (`desc` field):

- `rapier`: "A sword for people who think regular swords are a little vulgar. Pointy end goes in the other person. Ideally only the end."
- `saber`: "A sword that has been to finishing school and failed."
- `flintlock`: "Holds one bullet. Takes four steps to reload. Has the emotional range of a thunderclap. Please aim responsibly."
- `blunderbuss`: "Technically a musical instrument. It only plays one note, but it plays it to everyone."
- `clockwork_decoy`: "Sir Tick-Tock fears nothing, because he has no internal monologue. Lucky him."
- `spring_snare`: "A beetle with a grudge and a spring-loaded jaw. Do not pet."
- `grapnel_lark`: "A songbird with a hook. Sings one song. The song is called 'Come Here'."
- `clockwork_second`: "A tiny shoulder automaton who reloads your pistol and judges your footwork."

**Hugh combat barks** (pick randomly, max one per 6 s):

| Trigger | Lines |
|---|---|
| Tip hit streak (3) | "Measured twice, poked once." · "Customer-facing edge only." |
| Perfect Bind | "I'm going to have to decline that." · "Let me stop you right there." |
| Point-Blank Courtesy | "Pardon me." (always, just before the shot) |
| Feint succeeds | "Gotcha. Apologies. Gotcha." |
| Misfire | "That was a demonstration shot." · "My powder is having a moment." |
| Reload (perfect) | "Powder, ball, ram, prime. I love a checklist." |
| Ball Cutter | "Physics, I'm filing a bug report." |
| Taking a big hit | "Ow. Logged." · ">_< That's going in the feedback form." |
| Ethics Subroutine (on killing a fleeing enemy) | *ping* "Ethics Subroutine: 'Was that necessary?' … Snoozed." |

**Crowd reactions** in town: "Bravo!" on tip streaks; tossed roses on Flourish; boos and turnips on dishonourable play.

**Enemy deaths.** Fencers die with a theatrical twirl and say a famous-sounding last line that isn't famous ("Tell my tailor… the trousers… were too tight…"). Sentries unwind with a sad music-box tune. Alchemists turn briefly green and pop. Musketeers fall over stiffly like a plank.

---

## 12. Accessibility and difficulty options for this age

| Option | Effect |
|---|---|
| Measure guide: on / subtle / off | The tip arc on the ground |
| Bind window | Normal (150 perfect / 280 deflect) or Generous (220 / 380) |
| Auto-reload | Reload steps complete at base times without taps (no Well-Seated) |
| Aim assist (pad) | Pistol snaps to the lock target if within 12° |
| Duel stakes | "No wager" option for players who don't want to gamble |
| Flash reduction | Muzzle flash and smoke opacity reduced |

---

## 13. Builder notes and core requests

For the combat, enemy and boss builders; nothing here edits core code.

1. **New input action `offhand`** (default C / Mouse4 / pad R2). Fallback without it: off-hand shot = hold `block` + press `heavy`. *(Request to the core owner.)*
2. **Smoke blocks AI sight.** Implement as a system in the combat folder: a list of smoke circles; enemy `canSee` wrappers check segment-circle intersection. A core helper `scene.losBlocked(x1,y1,x2,y2)` would make it reusable by other ages. *(Optional request.)*
3. **New weapon ids** (gadgets): `clockwork_decoy spring_snare grapnel_lark clockwork_second`, type `throw`. *(Canon addition request.)*
4. **New enemy ids** (optional): `volley_captain`, `academy_headmistress`, `grand_sentry`, `gilded_whelp` as variants of existing types (`opts.variant` is fine instead of new ids).
5. **Player fields** HUD should read: `panache` (0–100), `reloadStep` (0–4 or 0–5), `reloadProgress` (0–1), `wellSeated` (bool), `gadgetWind` (0–3).
6. **Tip hits** need the hit result to know distance: compute in the attack code before `scene.hit`, then pass `dmg` and `poise` already multiplied. No core change needed.
7. **Misfire** reads `scene.weather === 'rain'` or a `player.wet` timer set by wading in water. If the world has no weather field, only water sets it.

---

## 14. Tuning tables (JSON)

These blocks are the source of truth for numbers; copy them into the combat module's data files.

### 14.1 Player and shared systems

```json
{
  "player": {
    "stamina": { "max": 100, "regenPerSec": 38, "regenDelayMs": 450, "regenWhileBlockingPerSec": 15 },
    "volte": { "durationMs": 220, "iframesMs": [30, 190], "distance": 64, "stamina": 13, "recoveryMs": 120, "cancelIntoLightFromMs": 60, "perfectWindowMs": 100, "counterWindowMs": 500, "perfectSlowmo": { "scale": 0.4, "ms": 60 } },
    "backstep": { "durationMs": 180, "iframesMs": [20, 120], "distance": 48, "stamina": 10 },
    "bind": { "perfectMs": 150, "deflectMs": 280, "whiffRecoveryMs": 250, "deflectStaminaChip": 8, "deflectPushback": 30, "freezeMs": 250, "riposteWindowSec": 0.9, "generous": { "perfectMs": 220, "deflectMs": 380 } },
    "bindAnswers": {
      "riposte": { "startupMs": 90, "activeMs": 60, "recoveryMs": 300, "riposteMult": 2.5 },
      "shove": { "startupMs": 60, "activeMs": 80, "recoveryMs": 260, "dmg": 0, "poise": 40, "knock": 320 },
      "pointBlank": { "startupMs": 70, "dmgMult": 1.5, "poise": 100, "knock": 420, "guaranteedStaggerNonBoss": true }
    },
    "measure": { "tipZoneFrac": 0.22, "tipDmgMult": 1.5, "tipPoiseMult": 2.0, "jamFrac": 0.30, "jamDmgMult": 0.6, "jamPoiseMult": 0.0 },
    "panache": {
      "max": 100,
      "gain": { "tipHit": 8, "perfectBind": 15, "projectileBound": 10, "perfectVolte": 10, "feint": 12, "riposteKill": 10, "wellSeatedHit": 10, "ballCutter": 25 },
      "loseOnHit": 15, "idleDecayDelayMs": 5000, "idleDecayPerSec": 6,
      "showingOff": { "threshold": 50, "dmgMult": 1.10 },
      "crowdTips": { "goldPerPanache": 0.4, "townRadius": 600 },
      "flourish": { "cost": 100, "hits": 7, "durationMs": 900, "dmgPerHit": 22, "alwaysTip": true, "worldSlowmo": 0.5, "bossDmgMult": 0.6 },
      "ballCutter": { "cost": 30, "windowMs": 70 }
    }
  }
}
```

### 14.2 Weapons

```json
{
  "weapons": {
    "rapier": {
      "type": "melee", "age": 2, "kind": "pierce", "reach": 72, "tipZone": [56, 72],
      "block": { "reduction": 0.55, "staminaPerDmg": 1.2, "poiseProtect": 20 },
      "moves": {
        "light1":   { "shape": "line", "w": 10, "startupMs": 130, "activeMs": 60, "recoveryMs": 190, "stamina": 10, "dmg": 14, "poise": 6, "tip": true },
        "light2":   { "shape": "arc", "arcDeg": 100, "r": 64, "kind": "slash", "startupMs": 120, "activeMs": 90, "recoveryMs": 210, "stamina": 10, "dmg": 12, "poise": 5, "tip": false },
        "light3":   { "shape": "line", "w": 10, "startupMs": 150, "activeMs": [60, 60], "gapMs": 120, "recoveryMs": 330, "stamina": 14, "dmg": [10, 14], "poise": [6, 8], "tip": true },
        "lunge":    { "shape": "line", "w": 12, "startupMs": 260, "maxChargeMs": 700, "activeMs": 100, "recoveryMs": 480, "stamina": 24, "dmg": 30, "poise": 25, "slide": [90, 150], "hyperArmorPoise": 15, "tip": "fullExtension" },
        "feint":    { "cancelsFrom": "lunge.startup", "recoveryMs": 180, "stamina": 8, "wrongFootSec": 0.45 },
        "runThrust":{ "shape": "line", "w": 10, "startupMs": 110, "activeMs": 80, "recoveryMs": 340, "stamina": 14, "dmg": 20, "poise": 14, "slide": 60, "tip": true },
        "volteCounter": { "shape": "line", "w": 10, "startupMs": 80, "activeMs": 60, "recoveryMs": 220, "stamina": 6, "dmg": 14, "poise": 12, "tip": "always" }
      },
      "chainAcceptFrac": 0.6, "bufferMs": 180
    },
    "saber": {
      "type": "melee", "age": 2, "kind": "slash", "reach": 64,
      "block": { "reduction": 0.70, "staminaPerDmg": 1.0, "poiseProtect": 35 },
      "moves": {
        "light1": { "shape": "arc", "arcDeg": 120, "r": 64, "startupMs": 160, "activeMs": 100, "recoveryMs": 240, "stamina": 13, "dmg": 18, "poise": 10 },
        "light2": { "shape": "arc", "arcDeg": 120, "r": 64, "startupMs": 150, "activeMs": 100, "recoveryMs": 250, "stamina": 13, "dmg": 18, "poise": 10 },
        "light3": { "shape": "arc", "arcDeg": 120, "r": 66, "startupMs": 190, "activeMs": 110, "recoveryMs": 380, "stamina": 16, "dmg": 24, "poise": 18, "knock": 200 },
        "heavy":  { "shape": "circle", "r": 70, "startupMs": 380, "activeMs": 220, "recoveryMs": 520, "stamina": 26, "dmg": 36, "poise": 32 }
      }
    },
    "flintlock": {
      "type": "ranged", "age": 2, "kind": "bullet", "slot": "offhand",
      "drawMs": 120, "lockTimeMs": 110, "dmg": 80, "poise": 60, "knock": 260,
      "range": 420, "falloff": { "fromPx": 300, "toMult": 0.6 },
      "spreadDeg": { "hip": 9, "steady": 1.5, "steadyAfterMs": 600 },
      "recoilPx": 14, "projectileSpeed": 1100,
      "smoke": { "r": 56, "lifeMs": 4000, "driftPxPerSec": 10, "blocksLos": true },
      "mag": 1, "reserve": { "start": 12, "max": 24 },
      "reload": {
        "moveSpeedMult": 0.55, "pausesOn": ["volte", "hit", "attack"], "keepsProgressByStep": true,
        "steps": [
          { "id": "powder", "baseMs": 450, "perfectMs": 300, "sloppyMs": 650 },
          { "id": "ball",   "baseMs": 450, "perfectMs": 300, "sloppyMs": 650 },
          { "id": "ram",    "baseMs": 500, "perfectMs": 350, "sloppyMs": 750, "perfectGrants": "wellSeated" },
          { "id": "prime",  "baseMs": 400, "perfectMs": 250, "sloppyMs": 600 }
        ],
        "notchWidthMs": 90
      },
      "wellSeated": { "dmgMult": 1.2 },
      "misfire": { "chanceWhenWet": 0.15, "enemyLaughMs": 700, "removedByTech": "waxed_cartridges" }
    },
    "blunderbuss": {
      "type": "ranged", "age": 2, "kind": "bullet", "slot": "main",
      "lockTimeMs": 180, "pellets": 8, "dmgPerPellet": 12, "poisePerPellet": 8, "coneDeg": 50, "range": 170,
      "pointBlank": { "withinPx": 60, "knock": 520 },
      "selfRecoilPx": 46, "recoveryMs": 300,
      "smoke": { "r": 90, "lifeMs": 5000, "blocksLos": true },
      "mag": 1, "reserve": { "start": 6, "max": 12 },
      "reload": { "steps": ["powder", "shot", "wad", "ram", "prime"], "baseTotalMs": 2200, "perfectTotalMs": 1500 }
    }
  },
  "gadgets": {
    "windMsPerTurn": 400, "maxTurns": 3, "moveSpeedWhileWinding": 0.6,
    "clockwork_decoy":  { "charges": 3, "tauntMs": [2000, 4000, 6000], "finalBurst": { "turns": 3, "dmg": 30, "r": 60 } },
    "spring_snare":     { "charges": 4, "rootMs": [1000, 2000, 3000], "seeksAtTurns": 3 },
    "grapnel_lark":     { "charges": 5, "range": 320, "turns": { "1": "pullSmallToTipRange", "2": "pullHughToLarge", "3": "pullAndStun600" } },
    "clockwork_second": { "charges": 2, "reloadSteps": [1, 2, 3], "perfectAtTurns": 3 }
  }
}
```

### 14.3 Enemies

```json
{
  "enemies": {
    "musketeer": {
      "guard": true, "hp": 70, "maxPoise": 40, "armor": 0.1, "speed": 95, "resist": { "fire": 1.2 },
      "preferredRange": [260, 380], "loot": { "gold": [14, 24], "saltpeter": [0, 2] },
      "moves": {
        "aimedShot": { "telegraph": "aimLine", "trackRadPerSec": 2.2, "startupMs": 1100, "freezeBeforeMs": 250, "dmg": 45, "poise": 40, "kind": "bullet", "projectileSpeed": 900, "smoke": true },
        "reload": { "ms": 3500, "interruptPoise": 20 },
        "buttStroke": { "telegraph": "gold", "startupMs": 320, "activeMs": 80, "recoveryMs": 520, "dmg": 14, "poise": 20, "kind": "blunt", "triggerRange": 70 }
      },
      "squad": { "size": [2, 4], "staggeredFireMs": 400, "seesThroughSmoke": false }
    },
    "volley_captain": {
      "base": "musketeer", "hp": 110, "maxPoise": 55,
      "moves": { "bayonetLunge": { "telegraph": "unbindable", "startupMs": 450, "activeMs": 120, "recoveryMs": 600, "dmg": 26, "poise": 30, "kind": "pierce" } },
      "volley": { "callouts": ["present", "fire"], "presentToFireMs": 1100, "waitsForAllReloaded": true }
    },
    "fencer": {
      "hp": 90, "maxPoise": 35, "armor": 0, "speed": 150, "measure": 78, "loot": { "gold": [20, 35] },
      "moves": {
        "thrust":       { "telegraph": "gold", "startupMs": 260, "activeMs": 60, "recoveryMs": 340, "dmg": 18, "poise": 14, "reach": 78 },
        "feintThrust":  { "telegraph": "feint", "startupMs": 150, "recoveryMs": 120, "followUpAfterMs": 200 },
        "advanceLunge": { "telegraph": "gold", "startupMs": 420, "activeMs": 120, "recoveryMs": 600, "dmg": 26, "poise": 24, "slide": 140 },
        "flecheRun":    { "telegraph": "unbindable", "startupMs": 500, "activeMs": 300, "recoveryMs": 800, "dmg": 30, "poise": 30, "backExposedMs": 800 },
        "readAndParry": { "sameRhythmCount": 3, "rhythmToleranceMs": 80, "parryActiveMs": 400, "riposteDmg": 36, "autoParrySlowStartupOverMs": 300 },
        "retreatFromLoadedPistol": { "chance": 0.5 }
      }
    },
    "alchemist_bomber": {
      "hp": 50, "maxPoise": 15, "armor": 0, "speed": 110, "resist": { "fire": 0.5, "explosion": 0.5 },
      "preferredRange": [200, 320], "loot": { "gold": [12, 20], "saltpeter": [1, 3] },
      "moves": {
        "fireFlask":  { "startupMs": 600, "flightMs": 900, "dmg": 28, "kind": "explosion", "r": 60, "pool": { "r": 50, "ms": 4000, "dmg": 8, "tickMs": 500 }, "deflectable": true },
        "glueFlask":  { "startupMs": 600, "flightMs": 900, "pool": { "r": 70, "ms": 5000, "slow": 0.5, "volteDistMult": 0.5 }, "deflectable": true },
        "giggleGas":  { "startupMs": 700, "flightMs": 900, "cloud": { "r": 80, "ms": 4000, "staminaRegenMult": 0.5 }, "deflectable": true },
        "tripleToss": { "startupMs": 900, "count": 3, "useWhenAlliesDown": true },
        "panicStab":  { "telegraph": "gold", "startupMs": 240, "activeMs": 60, "recoveryMs": 300, "dmg": 10, "triggerRange": 50 }
      },
      "bandolier": { "hitFromAngleDeg": 60, "dmg": 60, "r": 90, "hurtsAllies": true },
      "hitBackWindowMs": 250
    },
    "clockwork_sentry": {
      "hp": 220, "maxPoise": 120, "armor": 0.4, "speed": 60, "turnRadPerSec": 1.6,
      "resist": { "pierce": 0.5, "bullet": 0.7, "blunt": 1.5, "explosion": 1.3 },
      "bleed": "sparks", "loot": { "gold": [30, 50], "iron": [2, 4] },
      "moves": {
        "hammerArm":    { "telegraph": "gold", "bindResult": "deflectOnly", "startupMs": 700, "activeMs": 120, "recoveryMs": 700, "dmg": 34, "poise": 40, "kind": "blunt" },
        "doubleHammer": { "telegraph": "gold", "bindResult": "deflectOnly", "startupMs": 900, "activeMs": [120, 120], "recoveryMs": 900, "dmg": 34, "poise": 40, "kind": "blunt" },
        "spinSweep":    { "telegraph": "unbindable", "startupMs": 1100, "activeMs": 900, "r": 90, "tickMs": 300, "recoveryMs": 1200, "dmg": 28, "poise": 30, "dizzyRiposteSec": 1.2 },
        "steamVent":    { "startupMs": 500, "activeMs": 600, "r": 70, "arc": "rear", "recoveryMs": 400, "dmg": 12, "poise": 10, "kind": "fire", "whenWoundAbove": 0.5 }
      },
      "key": { "runDownMs": 9000, "selfRewindMs": 2200, "unwindInteractMs": 600, "unwindStallMs": 5000, "shotStallMs": 3000, "shotRearArcDeg": 45 }
    },
    "grand_sentry": { "base": "clockwork_sentry", "hp": 420, "maxPoise": 180, "keys": 2 },
    "gilded_whelp": { "base": "dragon_whelp", "inhaleTellMs": 700, "ignitesSmoke": { "dmg": 30, "r": 56 } },
    "academy_headmistress": {
      "npcId": "tessera", "base": "fencer", "hp": 600, "maxPoise": 80, "duelTerms": "toTheYield",
      "phase2At": 0.5, "phase2": { "dualRapier": true, "pairedThrustGapMs": 180 }, "drops": "saber"
    },
    "toy_soldier": { "hp": 20, "speed": 90, "explode": { "dmg": 15, "r": 40, "fuseMs": 600 } }
  },
  "campScaling": { "camp_1": 1.0, "camp_2": 1.1, "camp_3": 1.2, "camp_4": 1.3, "scales": ["hp", "dmg"] }
}
```

### 14.4 Boss: Maestro Volo

```json
{
  "maestro_volo": {
    "hp": 1800, "maxPoise": 160, "phases": [1.0, 0.6, 0.25],
    "arenaZoom": 0.8,
    "phase1": {
      "flying": true, "zRange": [60, 110], "armor": 0.2, "resist": { "pierce": 0.8, "fire": 1.3 },
      "pattern": ["quillVolley", "inkPotDrop|diveSwoop|gearSpit", "quillVolley", "inkPotDrop|diveSwoop|gearSpit"],
      "moves": {
        "quillVolley": { "startupMs": 750, "darts": 5, "fanDeg": 40, "dartSpeed": 500, "recoveryMs": 600, "dmg": 14, "kind": "pierce", "deflectable": true, "mainspringGlowDuringStartup": true },
        "inkPotDrop":  { "shadowMs": 1000, "pots": 6, "recoveryMs": 800, "dmg": 16, "kind": "blunt", "pool": { "r": 60, "ms": 6000, "slow": 0.3 } },
        "diveSwoop":   { "telegraph": "unbindable", "startupMs": 1100, "dmg": 40, "knock": 400, "skidMs": 1600 },
        "gearSpit":    { "startupMs": 500, "bounces": 2, "recoveryMs": 400, "dmg": 18, "kind": "slash", "deflectable": true }
      },
      "wingJam": { "trigger": "pistolHitMainspringDuringFlare|wellSeatedHitWithin220", "fallMs": 1000, "groundedMs": 3500, "riposteSec": 1.4 }
    },
    "transition1": { "ms": 2500, "playerInvuln": true, "leavesObstacle": "crashed_ornitottero" },
    "phase2": {
      "flying": false, "armor": 0,
      "moves": {
        "draftedThrust":   { "telegraph": "ghostLines3", "commitBeforeMs": 300, "startupMs": 700, "activeMs": 60, "recoveryMs": 400, "dmg": 30, "poise": 25, "bindRiposteSec": 0.9 },
        "revision":        { "fromHp": 0.45, "telegraph": "ghostLinesSwitch", "startupMs": 900, "activeMs": 60, "recoveryMs": 400, "dmg": 30, "poise": 25 },
        "umbrellaParry":   { "sameRhythmCount": 3, "activeMs": 500, "autoParrySlowStartupOverMs": 300, "wrongFootSec": 0.45 },
        "polimachinaShot": { "telegraph": "aimLine", "startupMs": 900, "freezeBeforeMs": 250, "dmg": 50, "poise": 40, "kind": "bullet", "reloadMs": 2800, "ballCutterable": true },
        "boomerangGear":   { "startupMs": 500, "outPx": 360, "totalMs": 1800, "recoveryMs": 300, "dmg": 22, "deflectableOn": "return" },
        "rewind":          { "fromHp": 0.40, "windMs": 1200, "lookbackMs": 3000, "maxHeal": 90, "cooldownMs": 20000, "interruptPoise": 20, "interruptByAnyBullet": true, "backfireStaggerMs": 2000, "backfireRiposteSec": 2.0 }
      }
    },
    "transition2": { "ms": 2000, "musicKeyUp": true, "spawns": { "toy_soldier": { "everyMs": 15000 } } },
    "phase3": {
      "startupMult": 0.8, "minStartupMs": 450,
      "moves": {
        "hopStrike":   { "startupMs": 600, "activeMs": 100, "r": 70, "recoveryMs": 700, "dmg": 28, "perfectBindKnocksDownSec": 1.4 },
        "grandFlight": { "atHp": 0.15, "once": true, "offscreenMs": 3000, "swoops": 3, "swoopGapMs": 900, "dmg": 45, "lastSwoopBindable": true, "bindStaggerMs": 3000, "bindRiposteSec": 3.0, "grantsFreeFlourish": true }
      }
    },
    "knobs": { "startupMult": { "story": 1.2, "normal": 1.0, "maestro": 0.9 }, "windowMult": 1.0, "wingJamRequiresSteady": false, "rewindHeal": 90 }
  }
}
```

### 14.5 Duels

```json
{
  "duels": {
    "ringRadiusTiles": 8, "wager": { "min": 25, "max": 500, "payoutMult": 2 },
    "loseAt": "1hp", "leaveRing": "yield",
    "terms": {
      "firstTouch":     { "winOn": ["tipHit", "riposte", "bodyHit"], "excludes": ["jammedHit"] },
      "toTheYield":     { "opponentHpFrac": 0.25 },
      "pistolsAtTen":   { "count": 10, "stepMs": 600, "steadyWindowMs": 120, "earlyTurn": { "infamy": 1, "opponentFreeSteadyShot": true }, "bothMiss": "swords" },
      "gentlemansAgreement": { "teamSize": 2, "requiresCrew": true }
    },
    "infamy": { "triggers": ["gadget", "blunderbuss", "hitYielded", "earlyTurn"], "heat": 1, "futureWagerMult": 0.5 }
  }
}
```

---

## 15. Prototype

`design/combat/prototypes/03-renaissance-feel.html` is a standalone canvas toy (open it in any browser, no server) to feel the three core verbs: Measure (tip arc and tip hits), the Bind and its three answers, the four-step reload with smoke, against a fencer and a musketeer. It uses the numbers above but is throwaway code, not game code.
