# Age 1 combat: the Dark Ages ("The Muck Ages")

> Canon age index `0`, id `muck`, region `bogmire`, boss `gristlemaw`. Years 1066 to 1250.
> This doc owns Dark Ages combat. The combat section of `design/ages/01-dark-ages.md` (story, crimes, tech) is superseded by this one; everything else in that doc wins over this one where they touch.
> Every tuning number lives in [`data/01-dark-ages.json`](data/01-dark-ages.json). The tables below are readable copies; if they ever disagree, the JSON wins.
> Feel prototype: [`prototypes/01-dark-ages.html`](prototypes/01-dark-ages.html) (open it in a browser, no build step).

---

## 1. The pitch in one breath

Hugh wakes in a ditch with two hands, no weapons and a bog full of people who think he's a demon. Nothing in the Muck Ages is made to be a weapon, so **everything is a weapon**. The signature mechanic of this age is **Make Do**: grab junk off the ground (stools, cabbages, an indignant chicken, a church bell), beat people with it until it **Snaps** in a huge finishing blow, then grab the next thing. Parry an armed enemy and you **disarm** them; their sword is now your junk. The bog itself is a combat tool: rolling in muck gives Hugh a **Mud Coat** that shrugs off fire, which is exactly what you need when the age ends with a grumpy, fire-breathing dragon with a bad back.

The age has a second job: it teaches the **core grammar** (light, heavy, roll, block, parry, riposte, lock-on, stamina, poise) that every later age keeps. Make Do is built to teach that grammar by accident: you learn spacing because the stool is slow, you learn parry because it's how you steal a sword, you learn to read wind-ups because a Snap that lands during one interrupts it.

### Why it's fun (design pillars)

1. **Constant small decisions.** Every few seconds you choose: keep swinging, spend the Snap now, or yeet this thing and grab that one. No other age asks "what am I holding?" this often.
2. **The big hit is earned and timed.** A Snap is a 2x damage, 3x poise, guaranteed guard break. Durability is visible and the last point glows gold, so the Snap is a resource you *aim*, not an accident. Landing it during a wind-up is the age's signature "hell yes" moment.
3. **Parry has a prize you can hold.** Polite Decline (parry) doesn't just open a riposte; on armed humanoids it pops their weapon onto the floor. Defense becomes offense you can see in your hand.
4. **Movement is pickup.** Roll-Grab means rolling through junk picks it up for free, so the dodge button is also the re-arm button. Aggressive, flowing play is rewarded, not slowed by menus.
5. **The terrain fights back and fights for you.** Muck slows you and your rolls, but it's also fire armor and a trap for the boss.
6. **It's funny in your hands.** The jokes are in the verbs: bonking a knight with a bell, distracting wolves with a ham, a chicken that leaves "deeply offended".

### How it differs from every later age

| Age | Its signature (expected) | What Dark Ages has that it won't |
|---|---|---|
| 1 Dark Ages | Make Do: junk, durability, Snap, disarm, muck | Weapons that break by design; terrain as armor |
| 2 Feudal onward | Better, durable weapons, ranged threats, guns later | Durability goes away as the main loop; Dark Ages junk becomes a light side-option at most |

Later ages should *not* reuse the Snap/durability loop as their core, so this one stays special. Junk can still appear later as a joke (a Space Race office chair), but as a side option.

---

## 2. Core grammar (shared by all ages, taught here)

These are the controls and rules every age inherits. Later-age docs may retune numbers (parry window, roll distance) but should keep the inputs and the meaning of each colour.

| Action | Default input | Rule |
|---|---|---|
| Light attack | LMB | Chains per weapon. Next input buffered 250 ms. |
| Heavy attack | K, or hold LMB 250 ms | Tap = heavy. Hold = charge up to 900 ms (x1.6 dmg, x1.8 poise). Hyper armor from 200 ms of charge. |
| Dodge roll | Space + direction | 40 ms startup, i-frames 40 to 320 ms, 150 px, 18 stamina. Can attack-cancel from 220 ms (roll attack). |
| Backstep | Space, no direction | i-frames 0 to 180 ms, 70 px, 10 stamina. |
| Block | Hold RMB / L | 150 degree front arc. Each blocked hit costs `0.9 x hit poise` stamina. 0 stamina = guard break (1100 ms stagger). |
| Parry: "Polite Decline" | Tap RMB / L | 30 ms startup, 160 ms window, 380 ms whiff recovery. Success: 90 ms hit-stop + 160 ms slow-mo, attacker riposte-open 1300 ms, armed humanoids disarmed. Deflects projectiles back at 1.5x damage. |
| Riposte: "Customer Service Escalation" | Light on a riposte-open enemy within 60 px | Fully invulnerable animation, x2.5 damage (bosses x2.0). |
| Backstab | Light behind an unaware or staggered enemy | x2.0 damage. |
| Sprint | Hold Shift | 255 px/s, 14 stamina/s. Sprint attack: lunge 70 px, x1.25 dmg, x1.3 poise. |
| Lock-on | Tab / MMB | 420 px acquire, breaks at 560 px. Flick right stick or mouse wheel to switch. |
| Heal: "Oil Can" | Q | 650 ms startup (interruptible; Hugh moves at 40% speed), +45 hp over 400 ms. 3 cans, refilled at outlets. |
| Yeet (throw junk) | X (swap) while holding junk | Throws it. Hold X 400 ms to drop politely. |

**Stamina ("Battery").** 100 max. Regen 52/s after 450 ms; 18/s while blocking. Hitting 0 = "Low Battery": regen waits 900 ms. Attacks still come out at 0 stamina only if they started before you hit 0, so you can't spam into empty.

**Poise and stagger.** Every hit deals poise. Enemy poise at 0 = stagger (700 ms, bosses 1400 ms + riposte open). Hugh has 25 poise: light hits from small enemies don't flinch him; heavies and big swings do (280 ms hitstun). Heavy attacks get hyper armor during the last part of their startup, so trading with a heavy is a real choice.

**Telegraph colours** (the visual language every age uses):

| Glow | Means | Do |
|---|---|---|
| Yellow glint `#ffec5c` | Parryable | Parry it, block it or roll it |
| Red pulse `#e0364c` | Unparryable or grab | Roll or get out |
| Orange belly/mouth `#ff8a1f` | Fire incoming | Get out of the cone, or wear mud |

Every tell also has a distinct sound and a body shape change, so colour is never the only signal (colourblind players lose nothing).

**Feel numbers** (hit-stop in ms; shake as amplitude px / duration ms):

| Event | Hit-stop | Shake |
|---|---|---|
| Light hit | 45 | 2 / 80 |
| Heavy hit | 75 | 5 / 150 |
| Snap | 120 | 9 / 220 |
| Riposte | 120 | 10 / 300 |
| Parry | 90 (+160 ms at 0.35 speed) | none |
| Hugh hurt | 60 | 6 / 180 |
| Boss stomp | none | 12 / 350 |
| Boss phase change | 300 | per move |

Hit-stop freezes both attacker and target; particles keep moving so it feels like impact, not lag.

---

## 3. The signature mechanic: Make Do

### 3.1 Junk

The bogmire is littered with junk: things that are not weapons. Arenas keep 4 to 8 items around, and every designed encounter guarantees at least 2 within 6 tiles.

- **Pick up** by walking over it and pressing F, or by **Roll-Grab**: any roll whose path crosses a junk item grabs it at the end of the roll, for free. This is the move good players live on.
- **Holding junk** replaces your weapon until it snaps, is thrown or is dropped. Your real weapon comes back instantly.
- **Durability**: each connecting light costs 1, each connecting heavy costs 2, each block with it costs 1. Whiffs cost nothing. Durability shows as cracks on the item; at 1 left, it glows gold and hums.
- **Yeet** (X): throw it. Thrown junk hits for the item's throw damage and lands on the floor with 1 less durability, ready to grab again. Yeeting a stool at a fleeing goblin and rolling to pick it back up is the intended rhythm.

### 3.2 The Snap

The hit that takes durability to 0 **Snaps** the item:

- x2.0 damage, x3.0 poise
- always breaks guards (shields, blocking)
- always interrupts a non-boss wind-up (the enemy staggers out of it)
- 120 ms hit-stop, big shake, a splintering sound and a short Hugh bark
- plus the item's own Snap effect (table below)

The gold glow at 1 durability turns the Snap into a planned move: "I'll save this bell for the knight's overhead."

### 3.3 The junk list

Frame data is for the light attack. Full heavy data is in the JSON. Speed classes: fast (about 120 to 160 ms startup), medium (200 to 260), heavy (380 to 420).

| Junk | Where | Dur | Light: startup / active / recovery, dmg, poise, stamina | Snap effect | Description |
|---|---|---|---|---|---|
| Three-Legged Stool | Taverns, huts | 6 | 230 / 90 / 310, 13, 14, 12 | Legs fly off: 3 splinters in a 60 degree fan, 6 dmg each | Seats one. Defeats several. |
| Cabbage | Carts, fields | 1 | 120 / 60 / 180, 4, 4, 6 | Slaw Burst: enemies in 60 px lose track of Hugh for 1.5 s | Leafy. Round. Tactically underrated. |
| Live Chicken | Farms | 4 | 140 / 70 / 200, 6 (+3 peck), 5, 7 | Chicken leaves, deeply offended; enemies in 200 px chase it for 2 s. On-screen text confirms no chickens were harmed. | Not a weapon. Is a weapon. |
| Pitchfork | Dropped by peasants | 8 | 200 / 90 / 280, 11, 9, 11 (78 px reach thrust) | Tines stay in: 4 dmg/s bleed for 4 s, poise regen stops | They have more. They always have more. |
| Cartwheel | Wrecked carts | 10 | 380 / 140 / 520, 22, 30, 20 (160 degree arc) | Wheel rolls on 300 px, piercing, 20 dmg | Reinventing it would be a waste. Repurposing it is not. |
| Bog Eel | Muck pools | 5 | 190 / 110 / 260, 9, 7, 10 (90 px whip) | Discharge: 1.2 s stun on the target and anyone within 40 px. Hugh takes 3 (he's conductive). | Mildly electric. Hugh considers it a distant cousin. |
| Small Church Bell | Chapel ruins | 6 | 420 / 120 / 560, 20, 34, 22 | BONG: 110 px ring, 1.4 s stagger on every non-boss, 30 poise on bosses | Ask not for whom it bonks. |
| Confiscated Lute | Bards (crime: "Noise Complaint") | 3 | 220 / 90 / 300, 10, 12, 11 | Final Chord: 90 degree sonic cone, 140 px, 40 poise, big knockback | The ballad was about you. It was not flattering. |
| Entire Ham | Larders, feasts | 7 | 240 / 90 / 320, 12, 13, 12 | Hamlets everywhere; wolves in 220 px eat for 3 s. Thrown ham: wolves and whelps eat it for 4 s. | Hugh cannot eat. Hugh can still appreciate a good ham. |
| Torch | Torch-bearing peasants, sconces | 8 | 160 / 80 / 230, 8 fire, 6, 9 (burns 3/s 2 s) | Fire swirl r 70, 18 fire dmg, wolves flee 5 s | Fire: humanity's first app. Still in beta. |
| Bandit's Sword (Borrowed) | Disarmed bandits | 10 | 160 / 80 / 210, 14, 9, 11 | Blade snaps and the hilt hits too, 50% more | He said you could borrow it. He said it by dropping it. |
| Muck Knight's Shield | 50% on knight guard break | 8 blocks | Shield Shove 200 / 90 / 300, 10, 22, 12 | Shield splits; its old owner is Flustered 3 s if he sees it | Heraldry: a brown blob on a brown field. |
| Pillar Chunk | Boss arena, after Belly Flop breaks a pillar | 3 | 450 / 130 / 600, 24, 40, 24 | On Gristlemaw's back: all 3 "Ow, My Back" hits at once. Elsewhere: rubble burst r 60 | Load-bearing. Formerly. |
| Goblin Door | Goblin Bigboss, once his door breaks | 4 blocks | Door Shove 260 / 100 / 360, 14, 26, 14 | Hinges fly off, door slams flat: r 70, 22 dmg, knockdown | Knock knock. Who's there? Consequences. |

Shields (the knight's shield and the goblin door) are the junk that wears per block instead of per hit; while held, blocking costs half stamina, the block arc widens to 170 degrees and the parry window gains 40 ms.

### 3.4 Disarm and Flustered

Parrying an **armed humanoid** (bandit, man-at-arms in Feudal if that doc wants it, muck_knight's shield on guard break) knocks their weapon 40 px away as junk. The enemy is **Flustered** for 4 s: slow unarmed punches (5 dmg, 500 ms tell) while it shuffles toward its weapon. If Hugh is holding it, it tries a red-glow "apologetic grab" (700 ms tell) to snatch it back. So after a parry you choose: riposte now (damage), or grab the sword (tempo, and the bandit stays useless).

### 3.5 Muck, Mud Coat and Glazed

The bogmire biome uses `FLOOR2` tiles as **shallow muck** and `WATER` as **deep bog**.

| Terrain / state | Effect |
|---|---|
| Shallow muck | Move x0.8, roll distance x0.75 (i-frames unchanged). Goblins burrow in it. |
| Deep bog | Blocks walking (not flyers). Gristlemaw wades in it. |
| Dry reeds | Flammable (6 s burn, 7 dps), block line of sight, regrow after 60 s |
| **Mud Coat** | Any roll that starts or ends in shallow muck. 12 s or 3 hits. Fire damage x0.35, immune to burning. Hugh turns brown; visor shows `-_-`. |
| **Glazed** | Take a fire hit while coated: the mud bakes. 8 s of +15% armor, x0.9 speed, fire x0.6. Cracks off as pottery shards. Bark: "I have been fired. Professionally, this is new." |
| Burning | 5 dps for 3 s. Two rolls or any muck puts it out. |

Mud is the age's answer to fire. The whelps teach it, the boss tests it.

---

## 4. Hugh's Dark Ages arsenal (real weapons)

These use canon weapon ids. They never break. Each one is the *baseline* you fall back on between pieces of junk.

| Weapon | Chain (light) startup / active / recovery ms | Dmg | Poise | Stamina | Heavy | Special |
|---|---|---|---|---|---|---|
| `fists` "Factory Standard" | 110/60/170, 110/60/170, 170/80/320 | 7, 7, 13 | 6, 6, 14 | 7, 7, 11 | Uppercut of Concern: 360/80/420, 20 dmg, 30 poise, 22 st | Fastest recovery of anything; dodge-cancel from 60 ms |
| `club` | 240/90/300, 260/100/380 | 15, 19 | 14, 20 | 13, 15 | Bonk Prime: 500/100/580, 34 dmg, 48 poise, 30 st | Blunt: heavy costs a shield 2 guard points instead of 1 |
| `rusty_sword` | 170/80/220, 160/80/220, 230/100/380 (thrust, 45 px lunge) | 12, 12, 18 | 8, 8, 16 | 11, 11, 15 | Disclaimer Slash: 440/120/520, 200 degree arc, 30 dmg, 32 poise | 20% Tetanus: enemy wind-ups play 15% slower for 4 s |
| `sling` | Hold to spin, 330 ms per rev, up to 3 | 9 / 16 / 26 | 6 / 12 / 22 | 9 | none | Pebbles (30 max, piles of 5 on the ground). x1.5 on flyers, and any hit knocks a flyer to the ground for 2 s: the whelp answer. |

Progression: fists (start) → club (first crime, about minute 5) → sling (bandit camp, about minute 20) → rusty_sword (bought or stolen from the fence, mid-age). No throwables of its own in this age (the `firepot` arrives in the Feudal Bit); junk you yeet is the Dark Ages' thrown weapon. Each new tool arrives just before the enemy it's best against.

---

## 5. Enemy archetypes

Full numbers in the JSON. All humanoids respect **attack tokens**: at most 2 enemies may be winding up at once (1 for ranged); the rest circle 120 to 180 px away and feint. This is what makes crowds fair and readable, and it's the most important rule in this section.

### `peasant_mob`: the pitchfork rabble
- 28 hp, 10 poise, 95 px/s. Groups of 3 to 7. One in four carries a torch.
- **Poke**: 620 ms tell (fork rises, yellow glint), 120 active, 700 recovery. 9 dmg.
- **Torch wave** (torch variant): 800 ms tell (orange), 120 degree arc of fire.
- **Morale**: when an ally dies, 25% chance each other peasant flees yelling. A Snap nearby: 40%.
- **Counter**: wide swings, Snaps, Roll-Grab the pitchforks they drop. **Teaches** light chains, crowd spacing, junk pickup.
- Barks (peasants): "Demon!" "Saint!" "Very shiny knight!" "I've changed my mind about the demon thing!"

### `bandit`: the duelist
- 72 hp, 32 poise, 130 px/s.
- **Two-cut**: 420 ms tell, cut, 180 ms gap, cut, 520 recovery. The second cut's glint is brighter: that's the parry to take.
- **Lunge**: 560 ms tell (crouch), travels 150 px, 680 recovery.
- **Dirt kick**: 320 ms red tell, unparryable, 1 s screen-edge blind. Roll it.
- **Sidestep**: 35% chance to hop away from Hugh's heavy startup (3 s cooldown). Lights catch him; heavies don't.
- On parry: disarmed, Flustered 4 s, riposte open. **Teaches** parry, and that parry pays.

### `bog_goblin`: the thief
- 34 hp, 12 poise, 175 px/s, small.
- **Flurry**: 340 ms tell, 3 stabs 110 ms apart, 5 dmg each. Parry the first, the rest whiff.
- **Pickpocket dash**: 260 ms red tell (giggle), dashes through Hugh stealing 5% of gold (max 40), then runs and burrows into muck after 6 s. Kill it first to get the gold back at 1.5x.
- **Ambush** (muck spawn): bubbles for 800 ms, then pops up stabbing.
- **Counter**: Yeet junk at runners, sling them, roll through the dash. **Teaches** target priority and reading muck.

### `wolf`: the pack
- 40 hp, 16 poise, 205 px/s, packs of 3 to 5. Alpha has a scar and +50% hp.
- **Lunge**: 460 ms tell (crouch, ears flat), travels 240 px, 620 recovery (skids on landing).
- **Nip**: 260 ms tell, short.
- **Howl** (alpha): 900 ms, pack x1.15 speed and faster tells for 6 s. Any hit interrupts it.
- Circle at 150 px; flankers take tokens from behind Hugh first.
- Fear fire (torches, burning reeds), distracted by ham. **Teaches** rolling *into* lunges (i-frames through them), lock-on switching.

### `muck_knight`: the guard (heat response)
- 165 hp, 70 poise, 30% armor, 88 px/s. Blunt x0.8, slash x1.15.
- **Shield**: blocks everything in his front 120 degrees. Guard meter of 3: each heavy costs 1 (club heavy costs 2), a Snap costs all 3. Blocked lights recoil Hugh 260 ms. Guard regenerates after 2.5 s.
- **Bash**: 500 ms yellow, 13 dmg, 28 poise (it will flinch Hugh).
- **Overhead**: 820 ms red, unparryable, 30 dmg, 900 ms recovery. The punish window of the age.
- **Mud stomp**: 720 ms red, r 72, creates muck for 15 s (yes, you can coat yourself in his mud).
- **Whistle** at heat 2+: 600 ms, summons 2 peasants. Hit him to cancel.
- Guard break: 1400 ms stagger, riposte open, 50% drops his shield as junk.
- **Teaches** red means roll, flanking, guard break.

### `dragon_whelp`: the preview
- 55 hp, 20 poise, flies (hover 26 px), immune to fire, blunt x1.2.
- **Spit**: 520 ms (cheeks puff, orange), 3 fireballs at 260 px/s, 12 fire each. **Deflectable**: parry sends it back at 1.5x.
- **Dive**: 620 ms (rises, shadow shrinks), dives 200 px, lands for 700 ms (punish).
- **Sling or yeeted junk** knocks it out of the air for 2 s.
- **Tantrum** below 30%: rolls on the ground kicking (red). Then it's grounded and open.
- **Teaches** projectile parry and Mud Coat. A whelp nest is the dress rehearsal for Gristlemaw.

### Mini-boss: the Goblin Bigboss (`bog_goblin` with `opts.elite, opts.bigboss`)
The chapter doc's warren boss, given combat numbers here.
- 260 hp, 80 poise, carries a **door** as a shield (120 door hp, blocks everything in front 140 degrees). Heavies do x2 to the door, Snaps x4.
- **Door Slam**: 800 ms red (door over his head), 90 degree arc 80 px, 24 dmg, 900 recovery.
- **Goblin Whistle** (once, below 60%): 700 ms, summons 3 bog goblins.
- **Door Toss** (when the door breaks): 700 ms yellow, spinning projectile, 20 dmg. **Parry it back** for 60 poise. Wherever it stops, the door lies as **Goblin Door** junk: steal the boss's shield.
- **Twin Knives** (after the door): 450 ms yellow, 2 stabs 140 ms apart, 9 each, 500 recovery.
- **Teaches** guard break, adds, a phase change, and that a boss's gear can become yours.

### Elites
Any enemy can spawn as an **elite** (they wear a slightly better hat): +60% hp, +40% poise, one extra move (bandit elites chain a third cut; knight elites throw the shield). Elites always drop a junk item and double gold.

---

## 6. Boss: Gristlemaw the Unpaid

Character, intro, transition lines and death scene come from the chapter doc (`design/ages/01-dark-ages.md` section 7.4): a 600-year-old dragon with a bad back, cataracts and a cardigan made of knight capes, who considers the hoard his pension. This section keeps that fight's shape and owns the numbers, then wires it into Make Do and the muck. Where the two docs differ on numbers, this one wins.

**Stats**: 1700 hp (down from the chapter's 2000, because this age's weapons hit lighter and Snaps/ripostes carry the burst), 260 poise (regen 20/s after 2 s), 10% armor, immune to fire, blunt x1.1, pierce x0.9, body r 60, head r 26 (x1.3), camera zoom 0.8.

**Arena** (at least 16 tiles across): 2 pillars, 3 shallow muck pools, 4 dry reed clumps, junk on the floor (cartwheel, church bell, 2 stools), junk respawns every 25 s. The muck pools are Hugh's fire armor and the boss's trap; the pillars are cover and, once broken, ammunition for both sides.

**The weak point: his bad back.** Hits within his rear 120 degrees do x1.25 damage and x1.5 poise. Three back hits within 3 s trigger **"Ow, My Back"**: 1.2 s stun with riposte open. Make Do hooks: a **Snap** on his back counts as 2 of the 3 hits, and a **Pillar Chunk** Snap counts as all 3. The Tail Sweep exists to stop players camping his rear: get in, land the hits, get out.

### Phase 1: "Get Off My Hoard" (100% to 60%)
Ground only, slow, every move has a long tell.

| Move | Tell (what you see) | Timing ms | Damage | Counter and punish |
|---|---|---|---|---|
| **Grumpy Bite** | Head rears back, jaw opens, yellow glint | 800 tell, 150 active, 120 px lunge, 1000 recovery | 30 | Roll sideways or **parry** (120 poise to him). Head rests on the ground 1000 ms: head hits x1.3. |
| **Tail Sweep** | Tail rattles and lifts, "hrrmph" (red) | 900 tell, 220 active, 220 degree arc behind, r 200 | 25, knockback | Roll toward his hips (inside the arc is safe) or out of range. Blocking costs 60 stamina. 700 recovery. |
| **Arthritic Stomp** | Front foot lifts, he winces "ooh" (red) | 700 tell, ring grows 0 to 240 px over 500 | 20 | Roll through the ring as it reaches you. He rubs his knee 900 ms. |
| **Wing Buffet** | Wings spread with a creak (red) | 600 tell, 300 active, r 220 | 0, knock 380 | Junk near him flies outward as projectiles (8 dmg, hits both sides). 50% chains into Fire Breath: when blown back, roll sideways at once. |
| **Fire Breath** | Deep inhale, throat glows orange, chest swells | 1100 tell, 1600 of fire, 60 degree cone, 320 px, sweeps 40 degrees | 8 per 200 ms tick | Get behind him (back hits!), behind a pillar, or wear a Mud Coat (x0.35). He coughs smoke 1400 ms: the longest punish of the phase. |
| **Hoard Kick** | Back foot paws the coin pile (yellow) | 600 tell, 6 to 8 coin clusters | 10 each | Roll or block. Coins stay on the floor: +3 gold each, 40 max per fight. |

### Phase 2: "Wings Out" (60% to 25%)
Transition: 2 s roar, the pillars crack (invulnerable; chapter doc has the "Romans" exchange). All phase 1 moves stay, tells 10% shorter. He alternates one ground cycle (3 moves) with one air cycle (Take Off, 2 Strafing Breaths, Belly Flop).

| Move | Tell | Timing ms | Damage | Counter and punish |
|---|---|---|---|---|
| **Take Off** | Crouch, wings spread, dust | 800 tell, airborne 4 to 7 s | none | Melee can't reach him. Sling hits deal 50 poise; **yeeted junk also hits him**, which is the melee player's answer. |
| **Strafing Breath** | Shadow moves to an arena edge, inhale | 1000 tell, 80 px wide line of fire, patches 4 s, ignites reeds | 10 per tick | Move perpendicular to the shadow's path. Burning reeds shrink the safe space across the phase. |
| **Belly Flop** | Shadow grows over Hugh, red outline, tracks until 400 ms before impact | 1200 tell, r 160 slam, ring to 280 | 35 (+20 ring) | Leave the shadow, roll through the ring. 2000 ms grounded and wheezing. **If he lands on shallow muck he's Bogged: 3500 ms, head down, riposte open.** Baiting him onto a muck pool and rolling out at the last moment is the phase's skill play. Every landing leaves a new muck pool (r 70) and can break a pillar. |
| **Pillar Toss** | Grabs a broken pillar chunk (yellow) | 1000 tell, slow projectile r 30 | 30 | Roll, or **parry it back** for 150 poise. Rubble he doesn't throw lies around as **Pillar Chunk** junk (dur 3, 24 dmg light, the back-breaker). |

### Phase 3: "One Last Nap" (25% to 0%)
He's exhausted. No more flying; Belly Flop stays as a short hop (same numbers, no air time).

- **Nap windows**: every 15 s he yawns (1000 ms, big "Zzz") and sleeps 3 s with riposte open (x2.0 on the boss). Waking is a 400 ms flail, 15 dmg, r 90: don't stand at his face. Line up a Snap-ready junk item for the nap.
- **Inferno** (once, below 20%): 2000 ms inhale (screen tints orange, music drops), then 3 s of fire over the whole arena, 12 per tick. Safe: under his wings (two marked spots), behind an intact pillar, or tank it with a Mud Coat (x0.35; Glazed x0.6). The muck pools are the real hint: the arena has been teaching you this all fight.
- **The one feint**: once, he winds up Fire Breath, stops at 600 ms and sneezes instead (small cone 300 ms later, 8 dmg). The game's first feint, introduced as a joke so later feints feel fair.
- Grumpy Bite, Tail Sweep and Fire Breath continue between naps.

**AI rules**: chooses by distance (see `range` in the JSON), never the same move more than twice in a row, at least 500 ms between moves.

**Target fight length**: 3 to 5 minutes on a first win, 2 to 3 on a practised run. Expected 2 to 5 deaths for a new player on Standard.

---

## 7. Comedy: Hugh's combat barks

One bark at most every 6 seconds, never during boss tells (they'd hide the audio cue). Each list is a random pool; no repeats until the pool empties.

**Parry (Polite Decline)**: "No, thank you!" / "I'm going to have to decline." / "That request has been denied." / "Not today, but thank you for asking."
**Disarm**: "I'll just hold onto this for you." / "Borrowing! Not stealing. Borrowing." / "You dropped this. It's mine now. Sorry."
**Riposte**: "Escalating to a supervisor." / "Let me transfer you." / "Your call is important to me."
**Snap**: "It was a good stool." / "That's showbiz." / "Warranty void." / "Recycling!"
**Picks up junk**: stool "This will do." / cabbage "A tactical vegetable." / chicken "Please hold still, ma'am." / bell "I'll ring you later." / ham "Respect." / eel "Hello, cousin." / lute "I'll take requests." / pillar "Structural integrity: mine now." / door "I'll see myself in."
**Yeet**: "Catch!" / "Incoming!" / "Return to sender!"
**Low stamina**: "Battery at 4%." / "Please plug me into... a tree? Is that how this works?"
**Heal (oil can)**: "Mm. Viscous." / "Ahh, that's the good stuff." / "Ten weight. Lovely."
**Takes a big hit**: "Ow. Noted." / "I'll be filing feedback." / "That was not in the brochure."
**Rolls in muck**: "This is fine. This is a spa." / "Exfoliating."
**Kills (Ethics Subroutine)**: the ping chimes, a tiny dialog says "Are you sure?" and auto-snoozes. Hugh: "Snoozed." / "Reminder set for 2300." / "Ethics later, empire now."
**Dies**: "Have you tried turning me off and on again? Doing that now." (Respawn.)

**Gristlemaw combat lines** (subtitles; intro, transitions and death are in the chapter doc): bite "Hold STILL." / back stun "Ow, my BACK!" / bogged "Not the mud. Not at my age." / coins picked up "That's my PENSION." / Snap on his back "Who throws FURNITURE at a pensioner?" / nap "Just... resting... my eyes..." / feint "Ha! Got you. Wait, did I?"
**Hugh to Gristlemaw**: "Have you tried lifting with your legs?" / "I can recommend a barber-surgeon. Actually I can't, they're all terrible." / "On a scale of one to ten, how would you rate your back pain?" / (during a nap) "I'll keep it down."

---

## 8. Difficulty curve (the age as a combat course)

The age is a sequence of encounters, each adding one idea. Times are for a typical first playthrough (rough guide for the chapter doc's mission pacing).

| # | When | Encounter | New idea | Pass condition it teaches |
|---|---|---|---|---|
| 1 | 0 to 3 min | Wake in the ditch. 1 then 2 peasants. Fists only. | Light chain, roll, stamina | Roll through a poke |
| 2 | 3 to 8 min | Village: mob of 4 by a cart of junk | Junk, Roll-Grab, Snap, attack tokens | Snap a stool into a crowd |
| 3 | 8 to 15 min | First crime gives the club; a bandit duel on a bridge | Parry, disarm, riposte | Parry the second cut |
| 4 | 15 to 25 min | Night road: wolves (alpha + 3), hams on a cart | Dodge into lunges, lock-on switching, distraction | Kill the alpha before the howl |
| 5 | 25 to 40 min | Bandit camp: sling, mixed bandits and goblins in muck | Ranged junk, target priority, shallow muck | Get pickpocketed gold back |
| 5b | 40 to 50 min | Goblin warren: **Goblin Bigboss** | First mini-boss, phase change, stealing a shield | Break the door, take it |
| 6 | 50 to 65 min | Heat rises: first muck_knight | Red tells, guard break, flanking, his mud | Guard break with a heavy or Snap |
| 7 | 60 to 90 min | Whelp nest in burning reeds | Projectile parry, Mud Coat, fire | Deflect a fireball into a whelp |
| 8 | 90 min + | Mixed open-world camps, elites, crimes | Everything together | |
| 9 | Age end | **Gristlemaw** | Combining it all; reading a boss | Win |

Rule: never two new ideas in one encounter, and every encounter after #2 has junk on the floor.

### Difficulty settings

| | Polite (story) | Standard | Unhinged |
|---|---|---|---|
| Enemy damage | x0.6 | x1.0 | x1.35 |
| Enemy hp | x0.8 | x1.0 | x1.15 |
| Tell length | x1.2 | x1.0 | x0.85 |
| Parry window | +60 ms | 160 ms | -30 ms |
| Max attackers at once | 1 | 2 | 3 |
| Oil cans | 5 | 3 | 2 |

Accessibility toggles (all difficulties): longer hit-stop off, screen shake slider, "hold to block instead of tap to parry" (parry assist: block within 100 ms of a hit counts as a parry), colourblind telegraph shapes (yellow = circle ring, red = spiky ring, orange = flame ring).

---

## 9. Notes for the build thread

- **Where things go**: junk as entries in `R.weapons` with `type: 'melee'` plus `junk: true, dur`; ground junk as props via `scene.spawnProp('junk', x, y, { id })`. Disarm drops use the same prop.
- **Roll-Grab**: on roll end, query `scene.query(x, y, 24, e => e.tags?.includes('junk'))` along the roll's path (sample 3 points).
- **Snap** is just a hit with modified `dmg`/`poise` plus a `snap: true` flag on the hit spec so other systems (barks, fx) can react; guard-break and interrupt read that flag in the enemy's `onBeforeHit`.
- **Attack tokens**: a tiny per-scene system (`R.systems`) handing out up to N tokens; enemies request one before entering their wind-up state.
- **Muck**: biome `bogmire` treats `FLOOR2` as shallow muck. The player reads the tile under its feet each frame.
- **Mud Coat / Glazed / burning**: timers on the player; fire resistance via the player's `resist.fire`.
- **Gristlemaw**: head hitbox is a second circle (r 26) ahead along `face`; the bad back is an angle check (attacker within 60 degrees of his rear) in `onBeforeHit`, with a rolling 3 s counter for the stun. Junk Snaps pass `snap: true` and `junkId` on the hit spec so he can count them.
- Projectile parry uses `p.deflect(player, angle)` from the core API; set `deflectable: true` on whelp spit.
- All numbers: `design/combat/data/01-dark-ages.json`.
