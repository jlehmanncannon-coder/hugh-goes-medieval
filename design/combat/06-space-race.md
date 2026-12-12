# Combat design — Age 6: The Space Race

> Canon age index **5** (`space`), years 1990–2100, region `launchpad`, boss `rival_rocket`, resource `silicon`, weapon tier `laser`.
> This document is the source of truth for Space Race combat. It supersedes the combat section of `design/ages/06-space-race.md`.
> Playable feel prototype: [`prototypes/06-space-race-zero-g.html`](prototypes/06-space-race-zero-g.html) (open it in a browser, no build step).

---

## 0. The pitch in one paragraph

Every earlier age is about **where you stand**. The Space Race is about **where you're going, and whether you can stop**. Hugh finally gets a spacesuit, a laser and a thruster pack, and discovers the First Law of Motion is extremely rude: nothing stops unless something stops it. Fights move between three gravity states (the launch pad at 1G, stations and a training aircraft where gravity switches off mid-fight, and open orbit at zero-G). In zero-G every hit is a shove, every shot is a push, every wall is a weapon, and your gun's waste heat is also your fuel. The fun is the **billiards brain**: line up a tether yank so a trooper tumbles into a turret's sweep, vent your overheated laser to dash out of a ram, slingshot around an antenna and arrive blade-first at 400 px/s. Hugh files all of this under his new favorite rule, **the Third Law of Politeness: for every action there is an equal and opposite apology.** (No real scientists are named in game text; Hugh just calls them "the Laws".)

---

## 1. What stays the same (shared grammar)

The Space Race keeps the core grammar every age shares, so players never relearn the basics:

| Shared verb | Kept as | Space Race twist |
|---|---|---|
| Light / heavy attack | Yes | Heavy in zero-G is a momentum lunge that spends fuel (§4.1). |
| Stamina | Yes, same pool | Zero-G movement spends **fuel**, not stamina, so stamina is reserved for fighting. |
| Dodge with i-frames | Yes | 1G: jet-hop (z-lift). 0G: **Burst** (impulse that keeps drifting) and **Retro** (full stop). |
| Block / parry | Yes | Unbraced blocks shove you back. Parry in 0G **redirects** the attacker's momentum (§3.5). |
| Lock-on | Yes | Lock also shows a predicted intercept line in 0G (§3.8). |
| Poise / stagger / riposte | Yes | Unbraced fighters have reduced poise. Wall **splats** deal poise damage (§3.3). |
| Healing flasks | Yes | Reskinned "Coolant Packs" (same `flasks`, same Q key). |
| Ammo | **Replaced** | Lasers use **heat**, not magazines. `mag`/`reserve` are reinterpreted (§5.1). |

Baseline numbers assumed from the shared player (combat builder may override globally; Space Race values below are deltas on top of these):
`maxStamina 100, stamina regen 45/s after 0.5 s, light attack 12 stamina, dodge 20 stamina, dodge i-frames 0.25 s, parry window 0.15 s, hit-stop 0.05 s light / 0.09 s heavy`.

---

## 2. Signature mechanics at a glance

1. **Three gravity states** — Pad (1G), Station (switchable), Orbit (0G). The same enemy is a different fight in each.
2. **Momentum is damage** — closing speed multiplies melee damage and poise damage; knockback never fades in 0G.
3. **Splats** — anything shoved into a wall, hull, debris or another body above a speed threshold takes impact damage and poise loss. Walls are your best weapon.
4. **Heat, not ammo** — lasers build heat. In atmosphere heat bleeds away fast. **In vacuum it barely bleeds at all**, so you must **vent**, and venting is a thrust.
5. **Courtesy Cable** (the tether) — anchor, swing, slingshot, yank light enemies, get pulled to heavy ones, spin-throw anything you've caught.
6. **Bracing** — mag-boots clamp you to a hull: full poise, perfect parries, instant refuel. Drifting is free movement but makes you fragile. Every fight is a rhythm of **brace → launch → strike → re-brace**.
7. **Recoil** — in 0G every shot pushes you backwards. Big guns are also engines.

Why it's fun: these seven rules multiply into each other. Each one is simple; together they let players invent their own combos, which is the single biggest driver of "top tier" combat feel after responsiveness.

---

## 3. Physics rules (the heart of the age)

### 3.1 Gravity states

| State | Where | `friction` (Actor damping /s) | Movement | Dodge | Notes |
|---|---|---|---|---|---|
| **Pad (1G)** | Launch pad, gantries, hangars, the Thrust Dynamics campus | 10 (default) | Walk/sprint as usual | **Jet-hop**: z-lift 26 px, 0.32 s i-frames, clears ground hazards (exhaust jets, coolant puddles, sparking cables) | Lasers and heat rules apply; heat bleeds fast. |
| **Station** | Orbital Annex modules (the Bureau of Upward Affairs' station), the rocket interior | 10 in 1G, 0.15 in 0G | Toggles live | Matches current gravity | A **Gravity Breaker** prop flips the module between 1G and 0G (§3.6). Airlocks can be blown (§3.7). |
| **Parabola (cycling)** | The **Nausea Arc**, the Bureau of Upward Affairs' zero-G training aircraft (chapter mission 5) | Cycles automatically | Cycles automatically: **8 s at 1.8G** (heavy: walk ×0.8, jet-hop costs double fuel) → chime + "Weightlessness in 3, 2, 1" → **6 s at 0G** → "Brace for gravity" → repeat | Matches current gravity | The first zero-G fights. A predictable, rhythmic version of the Gravity Breaker. Airlocks in the cargo bay. Players learn to save big moves for the float window, and to be braced or low when gravity returns (anything above z 20 lands for 8 dmg and a 0.5 s stagger). |
| **Orbit (0G)** | EVA zones around the station, debris fields, boss phase 3 | 0.15 (nearly frictionless) | Thrust with fuel | **Burst / Retro** | `PIT` tiles are open space: you float over them. Leaving the map edge triggers **Lost in Space** (§3.9). |

Implementation: each region exposes `scene.gravity` (0..1) plus optional `scene.gravityZones = [{x,y,w,h,g}]`. An actor's local `g` is the zone it stands in (default `scene.gravity`). Every Space Race actor reads `g` each frame and blends its physics: `friction = lerp(0.15, 10, g)`, `poiseMult = lerp(0.6, 1, max(g, braced?1:0))`. Partial gravity (the liftoff phase of the boss) is just `g` between 0 and 1.

### 3.2 Momentum damage

For any melee hit, `closing = max(0, dot(attackerVel - targetVel, dirAttackerToTarget))` (px/s).

- `dmgMult = 1 + clamp(closing / 400, 0, 0.75)` → up to **+75%** damage.
- `poiseMult = 1 + clamp(closing / 250, 0, 1.2)` → up to **+120%** poise damage.
- At `closing ≥ 300` the hit is a **Comet Hit**: extra hit-stop 0.06 s, shake 6, a little "boing" sfx, gold damage number.

This applies to enemies too. A `jetpack_trooper` strafing at you at full speed hits hard; meeting it head-on hurts both of you more. Players learn to **attack while moving toward** a target and to **retreat while it's charging**.

### 3.3 Splats

When an actor's speed at the moment of collision with a wall/hull/debris/another actor exceeds `splatMin` (default **220 px/s**, in any gravity, though only 0G realistically gets you there):

- Damage `= (speed - 220) × 0.12` (kind `blunt`), poise `= 30 + (speed - 220) × 0.15`.
- At speed ≥ 380: guaranteed stagger 0.7 s and a **riposte window** (`riposteT = 0.8`), exactly like a parry.
- Actor-into-actor: both take 60% of the damage. A thrown enemy is a bowling ball.
- The actor bounces with restitution 0.35 (walls) or transfers 70% of its momentum (actors).
- Cartoon payoff: the victim flattens against the wall for 0.25 s (squash 1.6×0.5), stars, and the wall gets a dent decal shaped like them.

Hugh splats too. If Hugh hits a wall above 300 px/s while **not** braced he takes the same formula ×0.5. If he presses **Block within 0.15 s before impact** he performs a **Perfect Dock**: no damage, instant brace, refund 25 stamina, a chime, and the line "Docking successful. Please mind the gap." This is the skill test that makes high-speed play viable.

### 3.4 Fuel (Delta-V)

A new resource shown as a thin ring around Hugh's feet (teal, empties counterclockwise).

| Value | Number |
|---|---|
| `maxFuel` | 100 |
| Thrust (holding a move direction in 0G) | accel **300 px/s²**, drains **16 fuel/s** |
| Soft speed cap | 420 px/s (above it, thrust can only slow you down; outside forces can push you faster, up to 900) |
| Burst (dodge in 0G with direction) | +**320 px/s** impulse, 20 fuel + 15 stamina, i-frames 0.22 s |
| Retro (dodge in 0G with no direction) | velocity × 0.1 over 0.12 s, 15 fuel + 10 stamina, i-frames 0.12 s |
| Jet-hop (dodge in 1G) | 15 fuel + 20 stamina |
| Regen | 22 fuel/s after 0.6 s without spending; **70 fuel/s while braced** |
| Empty | Thrust and Burst stop working; Retro still works at double stamina cost. Hugh's visor shows `( ._.)` and he says "Fuel at zero percent. I'm now a very expensive rock." |

### 3.5 Bracing (mag-boots)

- **How**: hold **Block** while touching a hull surface (within 6 px of a `WALL` tile edge, a `FLOOR3` hull-plate tile, a large debris prop tagged `hull`, or a foam blob, §5.4). Hugh's velocity goes to 0 over 0.08 s and he clamps on, feet toward the surface.
- **While braced**: full poise (×1.0, unbraced in 0G is ×0.6), **parry** works at full strength, fuel regen 70/s, block chip damage −50%. You can still aim and shoot; you cannot walk (release Block to drift, or Burst to launch).
- **Unbraced blocks in 0G** still stop damage but convert the hit's `knock` into your velocity at 100% (you get shoved). This is sometimes what you want: block a big hit to get launched across the room.
- **Parry in 0G** (parry timing on a melee attack): **Redirect**. The attacker's velocity is reversed and multiplied by 1.2, they get `riposteT = 1.0`, and if that sends them into a wall, the splat stacks. Parrying a laser bolt with the energy blade deflects it (core `Projectile.deflect`). Parrying while braced adds +40% to all of that.
- Enemies follow the same rules. `security_bot` and `mag_marine` start braced; knock them loose (gravity flip, tether yank during a step, foam under their feet) and they lose 40% of their effective poise.

### 3.6 Gravity Breaker (station interiors)

A wall-mounted prop (`gravity_breaker`) in most station modules. Interact (F) to flip the module's `g` between 1 and 0, 4 s cooldown. Enemies can reach it too (only `rival_agent`, who is smart).

On a **1G → 0G** flip: every unbraced actor in the module gets a gentle upward-ish random drift (40–80 px/s), **non-mag enemies are staggered 1.2 s** ("flailing"), loose props float up and become throwable debris, and dropped heat sinks start drifting. Hugh says: "I have turned off gravity. You're welcome, physics."
On a **0G → 1G** flip: everything falls (z drops to 0), anything with z > 20 lands with a small blunt hit (8 dmg) and 0.5 s stagger. Jetpack troopers are immune both ways.

Design intent: a big, dramatic, player-triggered state change once or twice per fight, readable from across the room (lights go from white to purple, a klaxon, a big lever animation).

### 3.7 Airlocks and decompression

Airlock doors (`airlock` prop, 2 tiles wide) on the edge of station modules. Shoot the control panel (20 HP, glows red when targeted) or interact with it to blow the door:

- For **3.0 s**, every actor in the module is pulled toward the airlock with force falling off over distance: `accel = 900 × (1 − d/480)` px/s² (0 beyond 480 px).
- Actors that cross the door are **Spaced**: non-boss enemies die instantly with a comedic tumble into the starfield (counts as a kill, no loot drop unless the "Fetch Drone" upgrade is owned). Hugh is never spaced: his tether auto-fires at the nearest anchor and he takes 15% max HP ("Lost in Space", §3.9).
- Bracing makes an actor immune to the pull. Hugh should brace; mag-booted enemies always do.
- After the vent the door reseals and the module is **0G vacuum** for the rest of the fight (heat bleeds slowly now; dragons can't breathe fire, §7.6).

### 3.8 Readability in zero-G (non-negotiable)

Momentum combat lives or dies on readability. Required HUD and art cues:

- **Velocity arrow** under Hugh: a chevron pointing where he's drifting; length ∝ speed; turns gold above 300 px/s (Comet Hit speed) and red above the splat threshold toward a wall that's < 0.6 s away.
- **Enemy drift ghosts**: when an enemy moves faster than 220 px/s, draw 3 fading afterimages, so players can see a splat coming and enjoy it.
- **Intercept line** on the lock-on target in 0G: a dotted line from Hugh to where he'd meet the target if he Bursts now.
- **Splat preview**: when a tether yank or spin-throw is lined up so the victim would hit a wall at splat speed, the wall section flashes white for 0.2 s on release.
- Fuel ring, heat bar on the weapon, brace icon (a little magnet) when available.
- Camera: no rotation ever. Lead the camera 18% toward Hugh's velocity in 0G so he can see where he's going.

### 3.9 Lost in Space

If Hugh drifts past the map edge (EVA zones are islands of hull in a field of `PIT`), the Courtesy Cable auto-fires to the nearest anchor and reels him back over 1.2 s: −15% max HP, 0 fuel, and a random line ("I've been informed that space is big."). It's a punishment, not a death, because falling-off-the-map deaths feel cheap. Enemies who drift off the edge are lost for good (treated like Spaced).

### 3.10 Assisted Inertia (accessibility)

Settings toggle `G.settings.assistInertia` (default **off**, prompted on by the game if the player Lost-in-Spaces 3 times in 5 minutes):
0G friction 0.15 → 1.4, auto-Retro when no input for 0.8 s, splat threshold for Hugh 300 → 400, Perfect Dock window 0.15 → 0.3 s. Enemies are unaffected, so it doesn't change the challenge of fights much, only the controls.

---

## 4. Player moveset

Inputs refer to core actions. Where 0G changes what a button does, it's noted.

| Action | 1G (Pad / station 1G) | 0G (orbit / station 0G) |
|---|---|---|
| Move | Walk 150, sprint 230 | Thrust (fuel) |
| `sprint` (Shift) | Sprint | **Courtesy Cable** (hold to fire tether, release to detach). Sprint is meaningless in 0G, so the button is reused. |
| `dodge` (Space) | Jet-hop | Burst (with direction) / Retro (no direction) |
| `block` (RMB) | Block / parry | Block / parry; **hold on a hull to Brace** |
| `light` (LMB) | Weapon light | Weapon light (+ momentum) |
| `heavy` (K / hold LMB) | Weapon heavy | Weapon heavy (lunge), or **Spin-Throw** while tethered to an enemy |
| `reload` (R) | **Vent** heat | **Vent** heat = vent dash |
| `heal` (Q) | Coolant Pack | Coolant Pack (takes 0.9 s; drifting while healing is allowed, which is the 0G upside) |
| `lock` (Tab) | Lock-on | Lock-on + intercept line |
| `interact` (F) | Props, Gravity Breaker, airlock panels | Same |

In 1G the cable is fired with **`sprint` + `block` together** (Shift+RMB), a deliberate two-button input, since sprint is needed on the pad. The prototype uses this mapping.

### 4.1 Melee: `energy_blade` ("The Etiquette Edge")

> *desc: "A sword made of light and good intentions. Cauterizes as it cuts, which saves on bandages."*

A cool cyan blade. Fast, parries lasers, and is the best momentum weapon. It runs on **heat** like the guns (shared heat pool per weapon; the blade has its own bar).

| Move | Startup | Active | Recovery | Dmg | Poise | Stamina | Heat | Notes |
|---|---|---|---|---|---|---|---|---|
| Light 1 | 0.10 | 0.08 | 0.22 | 14 | 10 | 10 | +4 | 110° arc, r 46 |
| Light 2 | 0.09 | 0.08 | 0.22 | 14 | 10 | 10 | +4 | mirror arc |
| Light 3 (finisher) | 0.14 | 0.10 | 0.38 | 22 | 22 | 14 | +8 | 360° spin, r 52; in 0G it also gives +120 px/s in facing direction |
| Heavy: **Comet Lunge** | 0.28 hold (0.6 max charge) | 0.18 | 0.45 | 30 → 48 charged | 35 → 60 | 25 | +12 | 1G: dash 140 px. 0G: impulse 260–460 px/s (spends 20 fuel) and the blade leads. Momentum mult applies, so a full charge at speed is a ~84 dmg Comet Hit. |
| Lunge **pass-through** | — | — | — | — | — | — | — | If the Lunge kills or staggers, Hugh keeps drifting through and gets a 0.25 s window for a free Light 3. |
| Parry / Deflect | — | 0.15 window | 0.25 | — | — | 8 | +6 | Deflects bolts back at 1.5× dmg (core). Melee parry: Redirect in 0G. |
| Riposte | 0.06 | 0.10 | 0.40 | 14 × 2.5 | — | 0 | 0 | "Polite Puncture": Hugh bows, then stabs. |
| **Overclock** (heat > 70) | — | — | — | +30% dmg | +30% | — | — | Blade turns white-hot. Lights +6 heat each instead of +4. A dare: hit harder, risk the overheat spin. |

### 4.2 Courtesy Cable (tether tool, always equipped in this age)

A magnetic grapple on Hugh's left wrist. Range **280 px**, travels at 1400 px/s, 0.4 s cooldown, 10 stamina. It aims at the lock-on target if any, otherwise the mouse/aim stick. It sticks to **anchors** (walls, hull plates, antennae, debris, props tagged `anchor`) and **actors**.

| Attached to | Effect | Release / follow-up |
|---|---|---|
| Static anchor (0G) | Rope constraint: Hugh orbits the anchor at current radius. Holding move toward/away **reels** (±180 px/s). Tangential speed is preserved, so drifting past an antenna and grabbing it makes a tight, fast swing. | Release at the right moment to **Slingshot**: keeps full tangential speed, +15% bonus. The swing is the 0G way to change direction without fuel. |
| Static anchor (1G) | Pulls Hugh to the anchor at 520 px/s (a zip-line). Lets him cross exhaust trenches and reach gantry platforms. | Arrives with momentum, so a Light right on arrival counts as a Comet Hit at ≥300. |
| Light enemy (mass < Hugh's 1.0) | **Yank**: enemy is pulled to Hugh at 600 px/s (0G) / 380 (1G). If braced, the yank is instant-strength. | Follow with Light for a Comet Hit, or **Spin-Throw** (heavy): Hugh swings the enemy one full circle (0.5 s, enemy hits anything in the circle for 12 dmg) and flings it at **520 px/s** toward aim. Almost always a splat. |
| Heavy enemy (mass ≥ 1.0) | **Reverse yank**: Hugh is pulled to the enemy at 500 px/s. A Light on arrival is a Comet Hit. | Spin-Throw is not possible. Instead, **Heavy** while attached = **Hitch**: you clip on and ride the enemy for up to 3 s (free hits from behind, enemy tries to shake you off with a telegraphed spin). |
| Enemy projectile with `deflectable` | Catches it ("I'll take that, thank you"). Next Light throws it back. Grenades only. | — |
| Mag-braced enemy | **Pry**: fails to move them but if timed while they lift a foot (the `mag_marine` step tell) they come loose: unbraced, stagger 0.6 s. | — |

The cable is the age's skill ceiling. Players start with yank-and-slash and graduate to slingshot → lunge → splat → riposte chains.

### 4.3 Recoil

In 0G every ranged shot pushes Hugh opposite his aim: `vel -= aimDir × recoil`. Pistol 14, rifle beam 50/s while firing, vac 6/s while sucking and 140 per blast. This is small on the pistol (a nice tactile wobble), substantial on the rifle (firing a long beam moves you backward, so beam from a brace if you want to stay put), and a movement tool on the vac blast.

### 4.4 Vent (the reload button)

Vent dumps **all** heat from the current weapon over 0.3 s. The vented heat comes out of Hugh's backpack radiators as a jet:

- **Vent Dash**: impulse in the move-input direction (or facing if none) of `heat × 2.4` px/s, max 240. In 1G it's a short skid (`heat × 1.2`).
- **Plume**: a cone behind Hugh (60°, length 30 + heat × 1.2 px) deals `heat × 0.35` fire damage and `heat × 0.5` poise.
- **Perfect Vent**: venting while heat is in the **sweet band 55–75** (bar segment glows) gives **Cool Head** for 4 s: +20% fire rate and −25% heat generation. Venting under 20 heat does nothing but a sad hiss.
- Vent costs 0 stamina. It has a 0.8 s cooldown.

So the heat bar is a third resource that converts into movement and area damage, and good players ride the 55–75 band.

### 4.5 Overheat (the pinwheel)

At heat 100 the weapon locks for 1.6 s and auto-vents **uncontrolled**: in 0G Hugh spins like a pinwheel for 0.8 s (random 150 px/s drift, cannot act, plume damages everything around him in a ring), in 1G he hops around patting himself (0.8 s, can't act). Comedy line pool: "I'm experiencing unexpected thermal enthusiasm." It's bad, but a comic bad, and occasionally useful if you're surrounded.

---

## 5. Weapons

Canon weapon ids for this age are `energy_blade`, `laser_pistol`, `laser_rifle`. This doc proposes two age tools as **new ids** (`vac_cannon`, `sealant_foam`) for the build thread to add to canon. `grenade` (Modern) remains available.

### 5.1 Heat replaces ammo

Every laser has `heat 0..100`. HUD mapping for the existing contract: `player.mag = round(100 − heat)`, `player.reserve = '∞'` (or `null`), and `reload` vents. Heat dissipation per second after a 0.5 s pause in firing:

| Environment | Bleed /s | Why |
|---|---|---|
| Atmosphere (pad, pressurized station) | 45 | Air carries the heat away. |
| Vacuum (orbit, spaced module) | 8 | "Space is cold, but it's a terrible conductor. I've been lied to by every movie." |
| Braced on a hull | +20 | The hull is a heat sink. Another reason to brace. |

### 5.2 Weapon table

```json
{
  "energy_blade": {
    "id": "energy_blade", "name": "The Etiquette Edge", "age": 5, "type": "melee", "kind": "laser",
    "desc": "A sword made of light and good intentions. Cauterizes as it cuts, which saves on bandages.",
    "dmg": 14, "heat": { "perLight": 4, "perFinisher": 8, "perHeavy": 12, "perParry": 6, "overclockAt": 70, "overclockMult": 1.3 },
    "light": [
      { "startup": 0.10, "active": 0.08, "recovery": 0.22, "dmg": 14, "poise": 10, "stamina": 10, "arc": 1.92, "r": 46 },
      { "startup": 0.09, "active": 0.08, "recovery": 0.22, "dmg": 14, "poise": 10, "stamina": 10, "arc": 1.92, "r": 46 },
      { "startup": 0.14, "active": 0.10, "recovery": 0.38, "dmg": 22, "poise": 22, "stamina": 14, "arc": 6.28, "r": 52, "zeroGImpulse": 120 }
    ],
    "heavy": { "minCharge": 0.28, "maxCharge": 0.6, "active": 0.18, "recovery": 0.45, "dmg": [30, 48], "poise": [35, 60], "stamina": 25, "dash1G": 140, "impulse0G": [260, 460], "fuel": 20 },
    "parry": { "window": 0.15, "recovery": 0.25, "stamina": 8, "deflectMult": 1.5, "redirectMult": 1.2, "bracedBonus": 1.4 },
    "riposteMult": 2.5, "comboBufferMs": 180
  },
  "laser_pistol": {
    "id": "laser_pistol", "name": "Pew-Pew Model Polite", "age": 5, "type": "ranged", "kind": "laser",
    "desc": "Fires concentrated light. Comes with a safety, a strap, and a 900-page terms of service.",
    "dmg": 11, "poise": 6, "fireInterval": 0.15, "projSpeed": 1100, "range": 700, "spread": 0.03,
    "heatPerShot": 6, "recoil0G": 14, "deflectable": true,
    "alt": { "name": "Charged Courtesy", "hold": 0.5, "dmg": 34, "poise": 28, "heat": 24, "pierce": 1 }
  },
  "laser_rifle": {
    "id": "laser_rifle", "name": "The Long Explanation", "age": 5, "type": "ranged", "kind": "laser",
    "desc": "A continuous beam. Like a lecture, it gets more painful the longer it stays on you.",
    "beam": true, "range": 640, "width": 6,
    "dpsStart": 30, "dpsMax": 95, "rampTime": 1.2, "rampResetOnRetarget": true,
    "poisePerSec": 26, "heatPerSec": 32, "recoil0GPerSec": 50,
    "bounces": 1, "bounceSurfaces": ["mirror", "solar_panel"], "turnRate": 5.5,
    "moveSpeedMult1G": 0.6
  },
  "vac_cannon": {
    "id": "vac_cannon", "name": "The Tidy-Up Vac", "age": 5, "type": "ranged", "kind": "blunt", "proposedId": true,
    "desc": "A household appliance, aggressively repurposed. Hugh insists it is still 'for cleaning'.",
    "suck": { "cone": 0.9, "range": 300, "pullAccel0G": 700, "pullAccel1G": 220, "heatPerSec": 18, "maxMass": 1.0, "recoil0GPerSec": 6 },
    "hopper": { "capacity": 3, "accepts": ["debris", "drone", "grenade", "swarm_drone", "small_actor"] },
    "blast": { "speed": 640, "dmgPerItem": 20, "poisePerItem": 25, "heat": 20, "recoil0G": 140, "emptyBlast": { "cone": 0.7, "range": 140, "knock": 420, "dmg": 4 } }
  },
  "sealant_foam": {
    "id": "sealant_foam", "name": "Stick-Around Sealant", "age": 5, "type": "throw", "kind": "goo", "proposedId": true,
    "desc": "For emergency hull breaches and, apparently, people.",
    "charges": 3, "rechargeSec": 9, "throwSpeed": 520, "blobRadius": 44, "blobLife": 12,
    "onActor": { "glueSec": 2.5, "glueToWallIfWithinPx": 80, "slow": 0.4 },
    "blobIsBraceSurface": true, "blobBlocksLasers": true, "blobPlugsAirlock": true
  }
}
```

### 5.3 Weapon identities (why each exists)

- **Etiquette Edge** is the "commit" weapon: best with momentum, deflects lasers, parries. Rewards the brace → launch → strike rhythm.
- **Pew-Pew Model Polite** is the reliable sidearm; its charged shot is a poise breaker that pierces one target. Light recoil makes it the comfortable 0G gun.
- **The Long Explanation** is a beam that ramps up on a single target and bounces once off mirror surfaces (solar panels, polished hull marked `mirror`). Bank shots around cover are a Space Race signature. Its recoil means you should beam from a brace.
- **Tidy-Up Vac** is the zero-G toy: suck debris, drones, grenades and small enemies into the hopper, blast them back out as projectiles. An empty blast is a knockback cone that doubles as a 140 px/s recoil jump. It turns any messy debris field into ammo.
- **Stick-Around Sealant** is a utility throwable: glue an enemy to a wall (they can't move or dodge, and they count as **unbraced** for poise, so they're free hits), make a brace point in empty space, block a laser lane, plug an airlock that an enemy is about to blow.

### 5.4 Foam blobs as terrain

A foam blob is a 44 px sticky disc that lasts 12 s. It's a brace surface anywhere, which matters in open orbit where there's nothing to brace on. It blocks laser shots (absorbs 60 dmg, then pops). Enemies flying through it are glued for 2.5 s. Good players lay a "foam stepping stone" mid-field, burst onto it, Perfect Dock, and refuel.

---

## 6. Damage, stamina, poise and heat summary

| Resource | Max | Regen | Spent by |
|---|---|---|---|
| HP | 100 + upgrades (suit tier 5: +40) | Coolant Packs (heal 45%) | — |
| Stamina | 100 | 45/s after 0.5 s | Melee, blocks, cable, Burst, Retro |
| Fuel | 100 | 22/s (70 braced) | 0G thrust, Burst, Retro, jet-hop, Comet Lunge |
| Heat (per weapon) | 100 | 45/s air, 8/s vacuum, +20 braced | Firing, blade swings; dumped by Vent |
| Poise (Hugh) | 40 | core default | ×0.6 effective in 0G unbraced |

Damage kinds used this age: `laser` (most), `blunt` (splats, vac), `fire` (vent plume, exhaust), `explosion` (boss, grenades), `goo` (foam, no damage). Resist profiles in §7.

---

## 7. Enemy archetypes

Each enemy is listed with how it behaves in **1G** and **0G**, its tells, and its counters. Mass (Hugh = 1.0) decides whether the cable yanks it or pulls Hugh.

### 7.1 `security_bot` — the guard (heat system sends these)

> A Bureau of Upward Affairs enforcement unit: a boxy white bot on mag-treads with a lanyard and a rubber stamp. Speaks in passive-aggressive notices: "Your visit is important to us. Please stop resisting."

- **Stats**: HP 70, poise 40, armor 0.15, mass 1.6 (heavy), **always braced** (mag-treads), speed 90. `resist: { laser: 0.8, blunt: 1.2 }`.
- **Moves**
  - *Notice of Violation*: 3-shot laser burst. Tell: chest light flips yellow, chime "ding-dong" 0.55 s. Bolts 9 dmg, 850 px/s, deflectable.
  - *Escort Grab*: short lunge to grab (0.7 s tell: arms open, "Please come with me"). If it connects: 1.2 s hold, Hugh takes 18 dmg and is thrown 260 px. Parry to Redirect.
  - *Calls Backup* at 30% HP (once): beeps for 1.5 s; interrupt by staggering it or another bot arrives in 6 s.
- **Counters**: it's braced, so it's hard to splat. **Pry it loose** with a cable timed to its tread-lift (a visible clunk every 1.6 s while walking), flip gravity, or foam the floor under it. Once unbraced it's a 1.6-mass bowling ball: spin-throw is impossible, but a Comet Lunge sends it flying into its friends. Deflecting its bolts back is the clean answer.

### 7.2 `rival_agent` — the smart one

> A sharp-suited Thrust Dynamics retainer: half corporate operative, half household knight, with a jetpack, sunglasses in space and a family crest on the tie.

- **Stats**: HP 85, poise 35, armor 0, mass 0.9 (light), speed 170 / 0G thrust 320, `resist: { laser: 1, blunt: 1 }`.
- **AI**: uses all the same rules as Hugh: bursts, retros, braces on walls before trading shots, **flips the Gravity Breaker** if Hugh is braced and the agent isn't, tethers Hugh to yank him (Hugh mass 1.0 vs agent 0.9, so the agent is pulled to Hugh... which the agent uses for a flying kick).
- **Moves**
  - *Dodge-roll* (1G) / *Burst* (0G) in response to Hugh's charged shots and lunges (reaction 0.25 s, 50% chance, 2 s cooldown).
  - *Double Tap*: 2 pistol bolts, tell 0.35 s (hand raise + glint).
  - *Grapple Kick*: fires its own cable at Hugh (tell: wrist spool whine 0.6 s, a dotted red line appears), then flies in with a kick: 20 dmg, big knock. **Counter**: parry the arrival (Redirect sends the agent into the wall behind you), or cut the cable with a blade swing during the 0.6 s tell.
  - *Leveraged Position*: retreats to a brace point and beams. 
- **Counters**: bait the dodge with a charged pistol shot, then Lunge where it lands. Its weakness is overconfidence: if Hugh Perfect Docks, the agent says "Impressive" and pauses 0.8 s to adjust its sunglasses.

### 7.3 `jetpack_trooper` — flying strafer

> A conscripted engineer with a jetpack and a clipboard. Flies in loud figure-eights.

- **Stats**: HP 45, poise 20, mass 0.8, flying (z 20–40), strafe speed 280, immune to Gravity Breaker effects.
- **Moves**
  - *Strafing Run*: flies a straight line past Hugh firing 6 bolts (7 dmg). Tell: rises to z 40 and revs (0.6 s, exhaust goes blue).
  - *Ram* (0G only): accelerates straight at Hugh at 380 px/s. Tell: helmet visor flashes, 0.8 s. Momentum rules make it hurt (≈20 dmg) **and** make it splat-prone.
- **Counters**: Yank it out of the air (light, so the cable brings it to you), then Spin-Throw it into a wall. Or **parry its Ram** for a Redirect that splats it on whatever is behind it. The jetpack has a fuel tank: a charged pistol shot to its back (when it's strafing away) explodes it (24 dmg in 60 px, trooper is grounded).

### 7.4 `sentry_turret` — static sweeper

> A ceiling- or hull-mounted turret with a smiley face sticker someone put on to make it "approachable".

- **Stats**: HP 90, poise ∞ (doesn't stagger), armor 0.3, static.
- **Moves**
  - *Sweep*: a continuous laser beam sweeping a 120° arc over 2.2 s, 40 dps, 380 px. Tell: a thin red sight-line draws the full arc path 0.8 s before.
  - *Lock*: if Hugh stands still in the arc > 1 s, it switches to a focused beam that ramps.
- **Counters**: it's a hazard as much as an enemy. Its beam **hurts other enemies** (it targets Hugh but beams aren't selective). Yank troopers into its sweep. Its beam bounces off mirror panels, so **you can redirect it**: a foam blob or mirror prop placed in its arc reflects/blocks it. Approach from its blind rear 240°. Vac can suck the sticker off ("its morale plummets": −30% fire rate). It can be disabled from a nearby breaker box (interact 1.5 s).

### 7.5 `mag_marine` — the anchor (proposed new id)

> A heavily armored station marine in enormous magnetic boots, who has never once floated and is smug about it.

- **Stats**: HP 140, poise 70, armor 0.35, mass 2.0, always braced, slow (70), riot shield front 120°.
- **Moves**
  - *Shield Bash*: 0.5 s tell (shield pulls back), 20 dmg, knock 380. In 0G, an unbraced Hugh blocking this gets launched (which can be used deliberately).
  - *Magnet Pulse*: slams boots, 1.0 s tell (boots glow orange, hum rising). Ring radius 200: **pulls** all metal (Hugh included, everything not braced) toward it at 500 px/s for 0.4 s, then he swings. Counter: brace (immune) or Burst outward during the pull.
- **Counters**: in 1G it's a classic flank-the-shield fight. In 0G it's the "unstoppable object" puzzle: pry its boots during the step tell (boot lifts with a visible clunk every 1.8 s), flip gravity (it stays braced, damn, but the *floor* panels come loose in a flipped module and it drifts), or foam its shield to glue it shut. Once unbraced and floating, it flails comically ("I've never been off the ground!") and takes ×1.6 poise.

### 7.6 `dragon_whelp` (space variant)

> The age-spanning dragon pest, now in a tiny helmet someone welded on.

- In **atmosphere** (pad, pressurized station): fire spit as in other ages, but **each fire breath drains the module's oxygen**: after 4 breaths the module's lights flicker and fire attacks deal −50%. Funny, and a reason to kill whelps first indoors.
- In **vacuum**: it inhales, tries to breathe fire, nothing comes out. It looks embarrassed (0.8 s stun, free hit), then switches to biting. Hugh: "Oh no. Would you like to talk about it?"
- 0G: swims with tail strokes (very good at turning, bad at stopping), mass 0.7.
- Counter: blow an airlock with a whelp in the room. Or vac it.

### 7.7 Debris and environment (not enemies, but combatants)

| Prop | Mass | Notes |
|---|---|---|
| `debris_small` (bolts, lunchboxes) | 0.2 | Vac ammo. Thrown via cable. |
| `debris_panel` (solar panel) | 1.2 | **Mirror**: reflects beams. Brace-able. Can be pushed. |
| `fuel_canister` | 0.5 | Explodes when hit hard (splat or laser > 20): 36 dmg, r 90. Great tether-throw payload. |
| `antenna` | static | Best slingshot anchor. |
| `gravity_breaker`, `airlock` | static | §3.6, §3.7 |

### 7.8 Resist and stat table

```json
{
  "security_bot":   { "hp": 70,  "poise": 40, "armor": 0.15, "mass": 1.6, "braced": true,  "speed": 90,  "flying": false, "resist": { "laser": 0.8, "blunt": 1.2 }, "loot": { "gold": [18, 30], "silicon": [1, 2] }, "guard": true },
  "rival_agent":    { "hp": 85,  "poise": 35, "armor": 0.0,  "mass": 0.9, "braced": false, "speed": 170, "thrust0G": 320, "flying": false, "resist": {}, "loot": { "gold": [30, 55] } },
  "jetpack_trooper":{ "hp": 45,  "poise": 20, "armor": 0.0,  "mass": 0.8, "braced": false, "speed": 280, "flying": true, "gravityImmune": true, "resist": { "blunt": 1.2 }, "loot": { "gold": [12, 22], "silicon": [0, 1] } },
  "sentry_turret":  { "hp": 90,  "poise": null, "armor": 0.3, "mass": null, "static": true, "resist": { "laser": 0.5, "blunt": 1.5, "explosion": 1.5 }, "loot": { "silicon": [2, 3] } },
  "mag_marine":     { "hp": 140, "poise": 70, "armor": 0.35, "mass": 2.0, "braced": true,  "speed": 70,  "shieldArc": 2.1, "resist": { "laser": 0.7, "blunt": 0.8 }, "loot": { "gold": [40, 60], "silicon": [1, 3] }, "proposedId": true },
  "dragon_whelp_space": { "variantOf": "dragon_whelp", "hp": 55, "poise": 25, "mass": 0.7, "swim0G": { "accel": 420, "turn": 7, "friction": 0.4 }, "oxygenPerBreath": 0.25, "vacuumFizzleStun": 0.8 }
}
```

AI timing table (tells are always ≥ 0.35 s; anything ≥ 0.8 s gets an audio cue as well as a visual):

```json
{
  "security_bot":    { "notice":   { "tell": 0.55, "shots": 3, "interval": 0.12, "dmg": 9, "speed": 850, "cooldown": 2.4 },
                       "grab":     { "tell": 0.7, "range": 70, "dmg": 18, "hold": 1.2, "throw": 260, "cooldown": 4 },
                       "backup":   { "atHpPct": 0.3, "channel": 1.5, "arrive": 6 },
                       "treadLiftEvery": 1.6, "treadLiftWindow": 0.25 },
  "rival_agent":     { "doubleTap": { "tell": 0.35, "dmg": 10, "cooldown": 1.6 },
                       "grappleKick": { "tell": 0.6, "cableSpeed": 900, "kickDmg": 20, "knock": 420, "cooldown": 6 },
                       "evade": { "reaction": 0.25, "chance": 0.5, "cooldown": 2.0 },
                       "flipsBreakerIf": "hughBraced && !selfBraced", "dockAwePause": 0.8 },
  "jetpack_trooper": { "strafe": { "tell": 0.6, "shots": 6, "dmg": 7, "speed": 280, "cooldown": 3 },
                       "ram0G": { "tell": 0.8, "speed": 380, "dmg": 12, "cooldown": 5 },
                       "tankShot": { "explodeDmg": 24, "r": 60, "needsBackHit": true } },
  "sentry_turret":   { "sweep": { "preview": 0.8, "arc": 2.09, "duration": 2.2, "dps": 40, "range": 380, "rest": 1.2 },
                       "lock": { "afterStill": 1.0, "dpsStart": 30, "dpsMax": 70, "ramp": 1.0 }, "blindRear": 4.19 },
  "mag_marine":      { "bash": { "tell": 0.5, "dmg": 20, "knock": 380, "cooldown": 1.8 },
                       "pulse": { "tell": 1.0, "r": 200, "pull": 500, "pullDur": 0.4, "followupSwingDmg": 26, "cooldown": 7 },
                       "bootLiftEvery": 1.8, "bootLiftWindow": 0.3 }
}
```

### 7.9 Encounter recipes (for the world builder's camps)

Fights should always offer **one environmental lever** (breaker, airlock, turret, mirror, fuel canister). Recipes:

| Recipe | Gravity | Contents | The lesson |
|---|---|---|---|
| **Pad Patrol** | 1G | 2 `security_bot` + 1 `sentry_turret` | Deflect bolts; use the turret's sweep on the bots. |
| **Hangar Brawl** | Station, breaker | 3 `jetpack_trooper` + 1 `rival_agent` + fuel canisters | The agent will flip gravity; you should first. |
| **Spacewalk Ambush** | 0G | 4 `jetpack_trooper`, antenna field, debris | Slingshot and spin-throw. |
| **Airlock Party** | Station 1G→vac | 2 `mag_marine` + 3 `security_bot` + 1 airlock | Brace, blow the door, the bots go, the marines stay. |
| **Mirror Maze** | 0G | 2 `sentry_turret`, 6 solar panels, 1 `rival_agent` | Bank shots, push panels to redirect turret beams. |
| **Parabola Panic** | Nausea Arc (cycling) | 3 `jetpack_trooper` + 2 `security_bot` + cargo airlock | Save the Spin-Throw for the float window; brace before gravity returns. |
| **Dragon in the Galley** | Station 1G | 3 `dragon_whelp` + oxygen meter | Kill whelps before the air goes; or vent the room. |
| **Heat Check** (crime-site defense) | mixed | waves of 6/8/10, ends with `mag_marine` | Heat economy under pressure. |

---

## 8. Boss: `rival_rocket` — the Heirloom, piloted by Percival Bastion-Thrust IV

> Names follow the chapter doc (`design/ages/06-space-race.md`): **Percival Bastion-Thrust IV**, heir of the Feudal boss Baron Bastion, runs **Thrust Dynamics** as a feudal house (motto: "We Remember"). His mech, **the Heirloom**, is the ancestral siege tower rebuilt as a mech and clamped to his launch gantry. That doc owns story, names and map; this one owns the fight.

**Concept**: Hugh's dark mirror. Percival is rushing to space too, but for the family name and the quarterly numbers. He fights in a gold-plated, heraldry-covered mech bolted to the top stage of his own rocket. The fight literally **launches**: it starts clamped to the gantry in 1G, continues on the rocket hull through a looping ignition countdown as gravity fades, and ends in orbit in full 0G after the mech's legs fall off. One fight, three gravity states, every Space Race mechanic tested in the order the age taught them.

**Stats**: HP 2400, poise 220, armor 0.25, mass 6 (cable always pulls Hugh to it), `resist: { laser: 0.9, blunt: 1.2, explosion: 0.8 }`. Weak points (§8.5) take ×1.6.

**Arena**: `boss_arena` anchor on the launch pad, 16×16 tiles, the gantry with the clamped Heirloom on the north edge, flame trench across the south. Phases 2 and 3 move to scripted sub-arenas (the same scene with a tile swap + camera move, or two linked mini-regions; the boss builder's choice).

**Intro**: the gantry clamps hiss, a herald-bot blows a fanfare, the cockpit opens. Percival: "HU-9. You humiliated my great-great-great-great-grandfather. **We Remember.**" Hugh: "So do I! I keep excellent logs." Music: `boss`. Camera `targetZoom 0.8`.

### 8.1 Phase 1 — "Clamped" (1G pad, 100% → 65%)

The Heirloom is bolted to the gantry and cannot walk. It controls space with reach, hazards and its gold bolts, and the main way to really hurt it is to **send its own Portcullis Bolts back into the cockpit**.

| Move | Tell (visual + audio) | Tell time | Active | Recovery (punish window) | Dmg | Counter |
|---|---|---|---|---|---|---|
| **Heirloom Halberd** | Arm-halberd rises, family banner unfurls along the blade, trumpet note | 0.80 s | 0.20 s, 150° frontal arc, r 160 | **0.9 s**, arm rests on the pad (arm is a weak point) | 32 | Jet-hop through the sweep (i-frames) and hit the resting arm; or parry (it's huge: no Redirect, but a 0.6 s stagger). |
| **Portcullis Bolt** | Gold glow builds in the chest crossbow-launcher, a portcullis-shaped reticle locks on Hugh, a gate-rattling sound | 0.90 s | One huge gold bolt, 620 px/s | 0.7 s | 30 | **Deflect it with the blade** (parry window) and it flies back into the cockpit: 110 dmg, 120 poise (stagger + riposte on the 2nd in a row). The phase's signature skill check. A dodged bolt sticks in the pad as a temporary anchor for the cable. |
| **Boiling Oil** | Gantry vats tip, steam hisses, orange drips form where it will land | 1.10 s | 3 burning puddles r 70, last 6 s | 1.2 s | 28 + 12/s | Jet-hop over the splash (it's a ground wave). Vent plume over a puddle extinguishes it ("I've put the oil out. You're welcome, insurance."). |
| **Heraldic Volley** | Herald-drones raise little trumpets at Hugh | 0.60 s | 7 laser bolts in a 70° fan | 0.5 s | 10 each | Every bolt is deflectable; deflecting 3+ back staggers the mech (stacks poise). |
| **"Kneel"** (grab) | Gantry claw opens, a scroll unrolls: "Please kneel here" | 0.75 s | Claw lunge 200 px | 0.8 s | 40 total (hold) | Dodge sideways. If caught, mash light to "read the fine print": each press is 5% faster escape. |
| **Exhaust Wash** (≤ 75%) | Rocket nozzles below the gantry glow | 1.00 s | Flames across the south half for 1.5 s | 1.0 s | 22/s | Cable zip-line up to the gantry, then Lunge down onto the cockpit. |

Pattern: 2–3 melee/hazard moves, then a Portcullis Bolt; Heraldic Volley when Hugh is > 260 px away for 2 s.

**Transition at 65%**: Percival hits a big red button labelled "WE REMEMBER". The gantry clamps blow, the countdown starts, and Hugh must **cable onto the rocket** within 10 s (an obvious glowing anchor on the rocket's flank; prompt "Shift+RMB: Hitch a ride"). Failing isn't failure: the cable auto-fires at T-0 with a line ("I'm coming along. I've already purchased the in-flight snack.").

### 8.2 Phase 2 — "Ignition" (rocket hull, gravity 1.0 → 0.0 in steps, 65% → 35%)

The arena becomes the rocket's hull: a long rectangle of hull-plate tiles (8 wide × 22 long) seen from above, nose at the top, nozzles at the bottom. Thrust Dynamics' launch keeps half-aborting, so the phase runs on a **looping 10-count** shown huge on screen (the Countdown Faithful chant it over the radio). **At every zero, a fire burst** blasts up the bottom rows of the hull and the rocket climbs one notch: gravity steps **1.0 → 0.66 → 0.33 → 0** over three loops (about 12 s per loop, 36 s total plus the transition).

**Gravity here is directional**: "down" is toward the nozzles (bottom of the screen) at `g × 600 px/s²`. At high g, Hugh slides toward the exhaust if he doesn't move or brace; as g falls, controls blend from walking into thrusting. This is the only top-down directional gravity in the game, and it teaches 0G gradually, under pressure, in three readable steps.

**Zero burst**: at each "0", the bottom 5 rows flash for the last 1.0 s of the count ("3… 2… 1…" turn red), then fire for 0.8 s (45 dmg, big knock up-screen). Hugh survives by being above the line or braced in a nozzle-shielded **blast trench** (two marked hull plates on each side). After the burst, the boss is briefly blinded by its own smoke (1.0 s punish window every loop: guaranteed rhythm).

Bottom 2 rows: **exhaust plume** (fire, 30/s). Hull plates are always brace-able.

| Move | Tell | Tell time | Active | Recovery | Dmg | Counter |
|---|---|---|---|---|---|---|
| **Stage Separation** | After loops 1 and 2: a 3×8 band at the bottom flashes hazard stripes, klaxon "Staging!" | 1.50 s | That band detaches and falls away | — | Anything on it: Lost in Space penalty | Get off the band, or cable to the boss or the nose. The arena gets shorter twice (22 → 16 → 10 rows). |
| **Thrust Vector Charge** | Mech's back nozzles glow, it lines up on Hugh, a red lane appears | 0.90 s | Charges down the lane at 520 px/s | **1.1 s** if it misses (it overshoots and has to brake: back valves exposed) | 36 | Dodge out of the lane. Braced parry = Redirect it into the exhaust: 120 dmg and a stagger. |
| **Fairing Frisbee** | Grabs a nose-cone fairing, winds up a big discus throw | 0.70 s | Boomerang arc out and back (hits twice) | 0.6 s | 20 | Dodge the first pass, then **cable the fairing** on its return: it becomes a thrown object (spin-throw it back at the mech: 60 dmg, 80 poise). |
| **Max-Q Shudder** | Screen shakes, rivets pop | 0.50 s | 1.5 s: all actors' velocity jitters ±60 px/s, unbraced Hugh slides 120 px toward the exhaust | — | — | Brace. This is the "learn to brace" check. |
| **Golden Handshake** | Arm extends on a telescoping boom, palm open | 0.60 s | Long poke, 280 px | 0.7 s | 24 | Parry it: Hugh grabs the hand and is yanked onto the mech's back (free 2 s Hitch, back valves in reach). |

**Weak points**: two **fuel valves** on the mech's back glow when exposed (after Thrust Vector Charge misses, during a Hitch). Cable-yank a valve (Shift on it) to rip it open: the mech vents its own fuel, staggers 2.0 s (riposte available) and loses 8% HP. Both valves ripped = phase 2 ends early.

**Transition at 35% (or after the third loop)**: gravity reaches 0. "Main engine cutoff. Welcome to orbit, HU-9. The view is an heirloom too." The hull drifts apart, and **the Heirloom's legs fall off** (they were the siege tower's original wheels-and-ram assembly and were never rated for vacuum): both become large floating debris in the orbit arena, brace-able and splat-able. Music swells into a quieter, airy layer.

### 8.3 Phase 3 — "Market Correction" (orbit 0G, 35% → 0%)

Open 0G arena of floating debris deck platforms, 18×18 tiles of `PIT` (space) between them: the Heirloom's 2 detached legs and 1 discarded booster stage (large, brace-able, splat surfaces), 4 antennas (slingshot anchors), 2 solar panels (mirrors), a satellite (Thrust Dynamics' heraldic broadcast satellite, it beams the family crest at the planet; splatting the mech into it does ×1.5 splat damage). The arena edge is a soft boundary (Lost in Space for Hugh; the boss is clamped).

Legless, the mech now plays by Hugh's rules: thrusts, drifts, brakes, and uses momentum. Its telegraphs are its thrusters, which is very readable: **where its nozzles point is the opposite of where it's going**.

| Move | Tell | Tell time | Active | Recovery | Dmg | Counter |
|---|---|---|---|---|---|---|
| **Orbital Rendezvous** | Docking beep-beep-beep, nozzles flare, approach lights point at Hugh | 1.00 s | Ram at 600 px/s in a straight line | **1.3 s** drifting past, braking | 40 (+momentum) | Dodge, or the big one: **braced parry on debris = Redirect** at 720 px/s; if it hits a booster/satellite: splat ~100 dmg + 1.4 s stagger + riposte. This is the signature moment of the fight. |
| **Banner Sail Slash** | Mirror-foil family banners unfurl as sails with a shimmer and a fanfare | 0.70 s | Two sweeping blade sails 200° for 0.4 s; **sails stay out 4 s afterwards and reflect lasers back at Hugh** | 0.8 s | 30 | Don't shoot while sails are out (reflected bolts hit you). Melee or cable-rip a sail (each sail: 1 yank, it tears, 3 s stagger on the second). |
| **Grappling Hook (Ancestral)** | Siege-tower grappling hook wind-up, a cable-spool whine, a red dotted line to Hugh | 0.70 s | Harpoon 700 px/s; on hit reels Hugh into a drill (3 hits of 14) | 0.9 s | 42 | Dodge sideways, or **cut the cable** with a blade swing while it's in flight (refunds 30 stamina, "I'm afraid I'll have to decline"). |
| **Shareholder Barrage** | Shoulder pods open, crest-shaped targeting reticles on Hugh's position + lead | 0.80 s | 8 slow homing mini-missiles (speed 260, turn 2.2), deflectable by blade, catchable by vac | 1.0 s | 12 each | Vac them up and blast all 3 back (60 dmg). Or burst laterally: they turn badly. Missiles that miss drift as debris and explode on contact later. |
| **Liquidity Event** (≤ 20%) | Whole mech glows red, reactor whine, "Sell! SELL!" | 1.20 s | Shockwave ring r 300 that **pushes** everything outward at 500 px/s | 2.0 s (vents) | 18 + splat | Brace on a booster (immune) or ride the push to a slingshot antenna and come back in with a Lunge during the 2 s vent. |

**Desperation (≤ 10%)**: "**Golden Parachute**." Percival ejects in a gold, crest-emblazoned escape pod and flees toward the arena edge at 220 px/s; the empty mech keeps fighting on autopilot at 50% speed. If the pod escapes (12 s), the mech self-destructs (the fight still ends in victory, but the bonus line and a cosmetic drop are lost). The ideal finish: **cable the pod**, Spin-Throw it into the mech's open reactor. Final cinematic: the pod bounces off the reactor, the mech crumples, Percival drifts away in the pod, unharmed, shouting "WE REMEMBER!", and Hugh waves: "And I'll remember you! Fondly!"

Hugh's victory line: "Thank you for choosing HU-9. Your feedback has been noted, and ignored."

### 8.4 Boss pacing and punish windows

| Phase | Avg. punish window | Safest punish | Optimal punish (~DPS) |
|---|---|---|---|
| 1 | 0.9–1.2 s | Light ×2 on the resting halberd arm | Deflect two Portcullis Bolts into the cockpit → stagger → riposte (≈ 250) |
| 2 | 1.0 s smoke window every loop + valve stagger 2.0 s | Pistol charged shot on exposed valve | Braced parry of Thrust Vector into exhaust (≈ 120) → valve rip → riposte |
| 3 | 1.3 s + splat stagger 1.4 s | Charged pistol on braking mech | Braced Redirect into satellite (≈ 150 splat) → riposte (≈ 120) → Lunge |

Target fight length for a first clear: 6–9 minutes. Expected deaths for an average player before clearing: 4–8 (soulslike in spirit; the checkpoint outlet sits right outside the arena gate, and **dying in phase 2 or 3 does not restart phase 1** if the player opts into the "Mission Control" checkpoint, unlocked after the first phase-2 death: Hugh restarts at T-minus 10 with the boss at 65%; the Countdown Faithful are delighted to count again).

### 8.5 Boss tuning JSON

```json
{
  "rival_rocket": {
    "name": "The Heirloom (Percival Bastion-Thrust IV)", "faction": "Thrust Dynamics",
    "hp": 2400, "poise": 220, "armor": 0.25, "mass": 6,
    "resist": { "laser": 0.9, "blunt": 1.2, "explosion": 0.8 },
    "weakPointMult": 1.6, "staggerSec": 1.4, "riposteSec": 1.4,
    "phases": [
      { "id": "clamped", "untilHpPct": 0.65, "gravity": 1.0, "stationary": true,
        "moves": {
          "heirloomHalberd": { "tell": 0.8, "active": 0.2, "recovery": 0.9, "arc": 2.62, "r": 160, "dmg": 32, "poise": 40 },
          "portcullisBolt":  { "tell": 0.9, "speed": 620, "dmg": 30, "recovery": 0.7, "deflectable": true, "reflectToCockpitDmg": 110, "reflectPoise": 120, "missStaysAsAnchorSec": 8 },
          "boilingOil":      { "tell": 1.1, "puddles": 3, "r": 70, "splashDmg": 28, "dps": 12, "life": 6, "recovery": 1.2, "jumpClears": true, "ventExtinguishes": true },
          "heraldicVolley":  { "tell": 0.6, "bolts": 7, "fan": 1.22, "dmg": 10, "speed": 760, "deflectStaggerAt": 3, "recovery": 0.5, "trigger": "hughFarFor2s", "farPx": 260 },
          "kneel":           { "tell": 0.75, "lunge": 200, "dmg": 40, "holdSec": 2.0, "mashSpeedup": 0.05, "recovery": 0.8 },
          "exhaustWash":     { "fromHpPct": 0.75, "tell": 1.0, "duration": 1.5, "dps": 22, "recovery": 1.0 }
        },
        "transition": { "countdown": 10, "autoHitch": true } },
      { "id": "ignition", "untilHpPct": 0.35, "gravitySteps": [1.0, 0.66, 0.33, 0.0], "gravityDir": "down", "gravityAccel": 600,
        "countdown": { "loopSec": 12, "loops": 3, "warnSec": 1.0, "burstSec": 0.8, "burstRows": 5, "burstDmg": 45, "burstKnock": 500, "smokeBlindSec": 1.0, "safeTrenches": 4 },
        "arena": { "w": 8, "h": [22, 16, 10] }, "exhaustRows": 2, "exhaustDps": 30,
        "moves": {
          "stageSeparation": { "tell": 1.5, "bandRows": 3, "afterLoops": [1, 2] },
          "thrustVector":    { "tell": 0.9, "speed": 520, "dmg": 36, "missRecovery": 1.1, "redirectIntoExhaustDmg": 120 },
          "fairingFrisbee":  { "tell": 0.7, "passes": 2, "dmg": 20, "recovery": 0.6, "catchThrowDmg": 60, "catchThrowPoise": 80 },
          "maxQShudder":     { "tell": 0.5, "duration": 1.5, "jitter": 60, "slideUnbraced": 120 },
          "goldenHandshake": { "tell": 0.6, "reach": 280, "dmg": 24, "recovery": 0.7, "parryHitchSec": 2.0 }
        },
        "valves": { "count": 2, "hp": null, "yankToRip": true, "ripStagger": 2.0, "ripHpPct": 0.08, "bothRippedEndsPhase": true },
        "transition": { "legsDetachAsDebris": 2 } },
      { "id": "marketCorrection", "untilHpPct": 0.0, "gravity": 0.0,
        "arena": { "w": 18, "h": 18, "legs": 2, "boosters": 1, "antennas": 4, "mirrors": 2, "satellite": { "splatMult": 1.5 } },
        "thrust": 360, "friction": 0.3,
        "moves": {
          "rendezvous":     { "tell": 1.0, "speed": 600, "dmg": 40, "recovery": 1.3, "redirectSpeed": 720, "splatStagger": 1.4 },
          "bannerSail":      { "tell": 0.7, "active": 0.4, "arc": 3.49, "dmg": 30, "reflectSec": 4.0, "recovery": 0.8, "yanksToTear": 1, "tearBothStagger": 3.0 },
          "grapplingHook":        { "tell": 0.7, "speed": 700, "drillHits": 3, "drillDmg": 14, "recovery": 0.9, "cutRefundStamina": 30 },
          "shareholderBarrage":{ "tell": 0.8, "missiles": 8, "speed": 260, "turn": 2.2, "dmg": 12, "recovery": 1.0, "deflectable": true, "vacuumable": true },
          "liquidityEvent": { "fromHpPct": 0.2, "tell": 1.2, "r": 300, "push": 500, "dmg": 18, "recovery": 2.0 }
        },
        "desperation": { "atHpPct": 0.1, "name": "goldenParachute", "pod": { "speed": 220, "escapeSec": 12, "throwIntoReactorKills": true }, "mechAutopilotSpeedMult": 0.5 } }
    ],
    "checkpoint": { "missionControlUnlockAfterPhase2Death": true, "restartAtHpPct": 0.65 }
  }
}
```

---

## 9. Difficulty curve inside the age

The age teaches its rules **one at a time** and then combines them. Each step is gated by a mission or region area so the world builder and story thread can hang content on it.

| Step | Where | New rule taught | Enemies | Check |
|---|---|---|---|---|
| 1. **Pad Day** | Launch pad (1G) | Heat & vent, laser deflect, jet-hop | `security_bot`, `sentry_turret` | Deflect 3 bolts back; Perfect Vent once. |
| 2. **Zip-Line Commute** | Gantries (1G) | Courtesy Cable as zip-line and yank | `jetpack_trooper` | Yank a trooper out of the air. |
| 3. **Vomit Comet Rodeo** | The Nausea Arc (chapter mission 5) | 0G thrust, Burst/Retro, cycling gravity, first airlock | troopers + a bot | Survive 4 parabolas; space one enemy through the cargo airlock. |
| 3b. **The Switch** | Upward Affairs Orbital Annex, first module | The player-controlled Gravity Breaker | bots + an agent | Flip gravity, see the bot flail, Lunge it. |
| 4. **First Spacewalk** | EVA ring | Bracing, refuel, Perfect Dock, slingshot, Lost in Space | troopers, debris | Slingshot around 3 antennas (ring-race side activity). |
| 5. **Splat School** | Orbital Annex rec deck; the lair's Zero-G Gym (chapter doc) offers the same drills as a replayable practice room | Splats, Spin-Throw, momentum damage | `rival_agent` | Splat 5 enemies. |
| 6. **Airlock Etiquette** | Station rim | Airlocks, vac, foam | `mag_marine`, bots | Space 3 enemies in one vent. |
| 7. **Mirror Maze** | Solar farm (0G) | Bank shots, turret redirection | turrets, agent | Kill a turret with its own beam. |
| 8. **Boss** | Launch pad → hull → orbit | Everything, in order | `rival_rocket` | — |

Scaling: enemy HP/dmg multiplier by area tier `[1.0, 1.0, 1.1, 1.2, 1.3, 1.4, 1.5]` for steps 1–7. Camp density 3–4 early, 5–7 late. Heat-system guards (`security_bot`) arrive in pairs at heat 2, trios with a `rival_agent` at heat 4.

Player power curve (tech-tree hooks for the economy builder, all optional):

| Tech node (proposed) | Effect |
|---|---|
| Mag-Boots Mk II | Brace from 12 px away; Perfect Dock window 0.15 → 0.22 s |
| Liquid-Cooled Everything | Vacuum heat bleed 8 → 14/s; sweet band widens to 50–80 |
| Courtesy Cable Pro | Range 280 → 360; second cable charge |
| Retro-Rockets | Retro costs no stamina |
| Reflective Coating | Laser rifle bounces 1 → 2 |
| Bigger Hopper | Vac capacity 3 → 5 |
| Fetch Drone | Spaced enemies drop their loot |
| Inertial Dampeners (suit) | +40 HP, splat damage to Hugh −50% |

---

## 10. How this age feels different from every other

| Age | Signature (from sibling docs, roughly) | Space Race contrast |
|---|---|---|
| Muck / Feudal | Grounded melee, shields, spacing | Here the ground is optional and spacing is a velocity, not a distance. |
| Renaissance / Industrial | Reload windows, one big shot | Heat replaces reloads; the "reload" is a dash. |
| Modern | Cover, recoil control, automatic fire | Recoil is a movement verb; cover is something you can push. |
| **Space Race** | **Momentum, gravity states, tether, splats** | — |
| Galactic | Plasma, Swarm hordes | The Space Race's physics carry forward as fundamentals; the Galactic age adds horde-scale and plasma. Hand-off: keep the Cable and Brace as player verbs in the Galactic age if that thread wants them. |

---

## 11. Comedy and flavor

The physics are the joke delivery system. Every mechanic has a Hugh line and a visual gag.

**Hugh barks** (≤ 140 chars, pick randomly, 8 s cooldown per category):

- *Splat*: "That wall was load-bearing. Now it's you-bearing." / "Sorry! Inertia is not a choice." / "I'd like to apologize on behalf of momentum."
- *Spin-Throw*: "Whee! (Sorry.)" / "Returning you to sender." / "You're my favorite projectile."
- *Perfect Dock*: "Docking successful. Please mind the gap." / "Stuck the landing. Magnetically."
- *Lost in Space*: "I've been informed that space is big." / "Recalculating. Recalculating. Recalc—oh good, a wall."
- *Overheat pinwheel*: "I'm experiencing unexpected thermal enthusiasm." / "Is it hot in here or is it just my entire chassis?"
- *Vent*: "Excuse me." / "Pardon my exhaust."
- *Gravity flip*: "I have turned off gravity. You're welcome, physics." / "Down is now a matter of opinion."
- *Airlock*: "Please exit through the gift shop. It's also the vacuum of space." / "Mind the door, it's very open."
- *Vac*: "Just tidying up." / "You'll be recycled. Responsibly."
- *Ethics Subroutine ping*, the first time Hugh spaces someone: "ETHICS SUBROUTINE: are you sure?" → "Snoozed for 10 minutes."

**Enemy barks**:
- `security_bot`: "Your call is important to us." / "Please remain calm while I zap you."
- `rival_agent`: "Nothing personal, it's equity." / "I took a seminar on you."
- `jetpack_trooper` (being yanked): "This is above my pay grade! LITERALLY!"
- `mag_marine` (floating): "I've never been off the ground! Is this what birds feel?!"
- Percival: "We Remember!" / "Do you know what this suit costs?" / "I'm not losing, I'm *pivoting*." / "Put it on my tab!" (when ramming)

**Visual gags**: wall dents shaped like the splatted enemy (cartoon outline), a floating enemy's loose items (a sandwich, a clipboard, a tiny rubber duck) drifting off on gravity flip, Hugh's visor face going `(@_@)` while pinwheeling, foam-glued enemies wiggling with only their arms free, the sentry turret's smiley sticker frowning when its HP is low.

---

## 12. Implementation notes for the build thread

Nothing here edits game code; these are suggestions for the combat, enemy and boss builders.

1. **Gravity field**: add `scene.gravity` (number, default 1) and `scene.gravityZones` (array). A small helper `gAt(scene, x, y)` in the combat folder. Each Space Race actor sets `friction = lerp(0.15, 10, g)` every frame **after** `tickActor` (or before, in `tickActor`'s place: `tickActor` already applies friction, so set `this.friction` before calling it).
2. **Momentum on hits**: wrap `scene.hit` in the player's attack code to compute `closing` and scale `dmg`/`poise`. For enemies hitting Hugh, do it in the enemy attack code. No core change needed.
3. **Splats**: needs wall-collision speed. `Entity` movement resolves against `TileMap`; easiest path is a per-actor check in `update`: remember `vx,vy` before the core moves the entity and, if the post-move velocity is much smaller or a wall is within `r+2` in the travel direction, call `onSplat(speedBefore)`. A tiny core hook (`onWallHit(e, speed, nx, ny)` from the map collision) would be cleaner: **core request**.
4. **Knockback in 0G**: core `takeHit` adds knock to velocity, so with friction 0.15 it already persists. 
5. **Bracing**: player state `braced` plus `brace = {nx, ny}` (surface normal). `onBeforeHit` reduces poise damage when braced and handles Redirect on parry.
6. **Cable**: a rope constraint is ~20 lines: if distance > ropeLen, project velocity onto the tangent and snap position to the circle. The prototype has a reference implementation (`updateCable`).
7. **Heat HUD**: reuse `mag`/`reserve` as described (§5.1), or add `player.heat` and let the HUD prefer it when present.
8. **Recoil**: one line per shot in 0G.
9. **Directional gravity (boss phase 2)**: `scene.gravityDir = {x:0, y:1}` and add `g × 600 px/s²` along it to every non-braced actor.
10. **Proposed new canon ids**: weapons `vac_cannon`, `sealant_foam`; enemy `mag_marine`; props `gravity_breaker`, `airlock`, `debris_small`, `debris_panel`, `fuel_canister`, `antenna`, `foam_blob`. Settings `assistInertia`.
11. **Input**: 0G remaps `sprint` → cable. 1G cable is `sprint+block`. No new actions needed.

---

## 13. Open questions (for John or the chapter thread)

- Names now follow the chapter doc. The station name "Upward Affairs Orbital Annex" is this doc's proposal (the chapter doc has no station yet); the chapter thread suggested it.
- Should the Courtesy Cable and Brace carry into the Galactic age as permanent verbs? This doc recommends yes; the Galactic combat thread decides.
