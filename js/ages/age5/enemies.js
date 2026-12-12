// Age 5 enemies: new factions of the Space Race (all original).
//  mag_marine      Bureau of Upward Affairs orbital enforcer. Magnetic boots: always braced (pry it loose with the cable
//                  while it is lifting a boot to step), riot shield bash, stamp-cannon.
//  a5_clerk        Bureau clerk. Throws stamped forms, slams a DENIED stamp. Weak, but summons paperwork.
//  a5_zealot       Countdown Faithful acolyte. Chants a countdown; at zero it rushes in with a flare.
//  a5_raider       House Vexwold retainer: tabard over a flight suit, jet-lance charge.
//  a5_void_whelp   glass-dune critter of the Silicon Flats: burrows, lunges, shatters into silicon.
//  a5_astrowyrm    the junkyard's resident: a huge glassy sand-worm that nests in Stage 0 tower (side mission).
// Tweaks to base age-5 enemies (only inside age-5 regions): security bots lift a boot before stepping (pry window),
// jetpack troopers ram in zero-G.
import { R } from '../../core/registry.js';
import { G } from '../../core/game.js';
import { bus } from '../../core/bus.js';
import { rand, TAU, dist, angleTo } from '../../core/math.js';
import { defineEnemy } from '../../enemies/ai.js';
import { W } from '../../enemies/common.js';
import * as D from '../../enemies/draw.js';
import { physOn, isA5 } from './util.js';

defineEnemy({
  id: 'mag_marine', name: 'Mag-Marine of Upward Affairs', age: 5, style: 'melee', sight: 520, fov: 1.8, tags: ['guard', 'lawful'], bleed: 'sparks', deathFx: 'explosion', strafe: .2,
  stats: { hp: 190, speed: 80, poise: 90, r: 17, armor: .3, resist: { laser: .7 }, mass: 4 }, headH: 58, lootMult: 1.6,
  tick(e, s, dt) { // magnetic boots: lifts a boot every 1.6 s for 0.35 s (the pry window)
    e.a5step = (e.a5step || 0) + dt; e.a5liftT = (e.a5step % 1.6) > 1.25 ? .35 : 0;
  },
  attacks: [
    { id: 'bash', pose: 'thrust', reach: 52, arc: 1.4, range: [0, 60], windup: [.55, .7], active: .14, recover: .7, dmg: 20, poise: 60, knock: 520, kind: 'blunt', lunge: 160, cd: 2.2, bark: 'bash' },
    { id: 'stampcannon', type: 'shoot', pose: 'aim', range: [90, 460], windup: [.8, 1], active: .3, recover: .6, cd: 3.2, shots: 1, proj: { speed: 420, dmg: 22, look: 'laser', kind: 'blunt', glow: '#c05aff', sfx: 'shoot', r: 10, knock: 420 } },
    { id: 'clamp', type: 'slam', pose: 'slam', reach: 80, off: 20, range: [0, 90], windup: [1.0, 1.2], active: .1, recover: 1.1, dmg: 26, poise: 70, cd: 6, shake: 8, bark: 'slam' },
  ],
  barks: { alert: ['UNAUTHORIZED ASCENT DETECTED.', 'Sir, this is a gravity-controlled area.', 'Form 9-G or the airlock, citizen.'], bash: ['Compliance!', 'Shield of Procedure!'], slam: ['CLAMP DOWN!'],
    hurt: ['My boots are still magnetic! I am fine!'], death: ['File my... remains... in triplicate...'], idle: ['*clank* *clank*', 'Boots holding. Mostly.'], kill: ['Grounded. Permanently.'] },
  draw(ctx, e, t, P) {
    const lift = e.a5liftT > 0;
    D.human(ctx, P, { skin: '#d8b090', body: '#4a4a6a', body2: '#2a2a44', legs: '#3a3a54', boots: lift ? '#ffc53d' : '#7ad8f0', torsoW: 28, headR: 12, rest: .3, weapon: W.baton,
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 3, -h + 4, w - 6, 8, 3, '#c05aff'); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .2, r * 1.15, r * 1.05, '#8a8fa8'); D.rrect(c, x - r * .2, y - r * .5, r * 1.1, r * .55, 3, '#7ad8f0'); } });
    // riot shield
    D.rrect(ctx, 10, -44, 10, 36, 3, '#9aa4c0'); D.thin(ctx, 15, -40, 15, -12, '#c05aff', 2);
    if (lift) { ctx.globalAlpha = .7; D.circ(ctx, 0, -2, 10, '#ffc53d', true); ctx.globalAlpha = 1; }
  },
});

defineEnemy({
  id: 'a5_clerk', name: 'Bureau Clerk', age: 5, style: 'ranged', keep: [160, 320], sight: 500, tags: ['lawful'], strafe: .4,
  stats: { hp: 70, speed: 110, poise: 20, r: 13 }, headH: 50, lootMult: 1.2, resChance: .3,
  attacks: [
    { id: 'forms', type: 'shoot', pose: 'throw', range: [60, 420], windup: [.45, .6], active: .3, recover: .4, cd: 1.4, shots: 3, interval: .12, spread: .22, proj: { speed: 380, dmg: 8, look: 'bullet', kind: 'slash', glow: '#fff4dc', sfx: 'swing' }, bark: 'forms' },
    { id: 'stamp', type: 'slam', pose: 'slam', reach: 56, off: 26, range: [0, 70], windup: [.7, .9], active: .1, recover: .8, dmg: 18, poise: 40, cd: 3, shake: 5, bark: 'stamp' },
  ],
  barks: { alert: ['You\'re not in the system.', 'Do you have an appointment? You do not.'], forms: ['Fill these out!', 'Paper cut incoming!', 'In TRIPLICATE!'], stamp: ['DENIED!', 'REJECTED!', 'RETURN TO SENDER!'],
    hurt: ['I\'m filing a grievance!'], death: ['My... pension...'], idle: ['Next. NEXT.', '*stamps nothing, out of habit*'], kill: ['Case closed.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c8a0', body: '#d8d0c0', body2: '#b8b0a0', legs: '#5a5a6a', boots: '#2a2a34', rest: .6, weapon: (c) => { D.rrect(c, 2, -6, 12, 12, 2, '#c05aff'); D.bar(c, 8, -6, 8, -14, '#5a3a2a', 4); },
      torso: (c, P, w, h) => { D.bar(c, 0, -h + 2, 0, -h * .3, '#c05aff', 3); },
      face: (c, P, x, y, r) => { D.circ(c, x + r * .3, y, r * .35, 'rgba(255,255,255,.4)'); D.circ(c, x - r * .4, y, r * .35, 'rgba(255,255,255,.4)'); } });
  },
});

defineEnemy({
  id: 'a5_zealot', name: 'Acolyte of the Countdown', age: 5, style: 'melee', sight: 520, strafe: .3,
  stats: { hp: 80, speed: 150, poise: 26, r: 13 }, headH: 52, lootMult: 1.1, resChance: .35,
  tick(e, s, dt) {
    if (!e.engaged) { e.a5c = 10; return; }
    e.a5ct = (e.a5ct || 0) + dt; if (e.a5ct >= .8) { e.a5ct = 0; e.a5c = (e.a5c ?? 10) - 1; if (e.a5c > 0) s.floatText(e.x, e.y - 70, String(e.a5c), '#ff8a3d', 14, .6);
      if (e.a5c <= 0) { e.a5c = 10; s.floatText(e.x, e.y - 70, 'LIFTOFF!', '#ffb02e', 16, .9); e._a5sp = e._a5sp || e.speed; e.speed = e._a5sp * 1.9; e.a5fervor = 3; } }
    if (e.a5fervor > 0) { e.a5fervor -= dt; if (e.a5fervor <= 0 && e._a5sp) e.speed = e._a5sp; }
  },
  attacks: [
    { id: 'flare', pose: 'swing', reach: 46, arc: 1.6, range: [0, 50], windup: [.35, .5], active: .12, recover: .5, dmg: 14, kind: 'fire', cd: 1.4, chain: 'flare2', chainP: .5 },
    { id: 'flare2', pose: 'thrust', reach: 50, arc: 1, range: [0, 0], windup: [.25, .4], active: .12, recover: .6, dmg: 14, kind: 'fire', cd: 1, weight: 0 },
    { id: 'ignite', type: 'charge', pose: 'thrust', range: [120, 300], windup: [.7, .9], active: .6, recover: 1, dmg: 18, speed: 480, cd: 5, wallStun: 1.6, preview: 260, bark: 'ignite' },
  ],
  barks: { alert: ['T-MINUS YOU!', 'The Count is coming!', 'Ten! Nine! Eight! (I lose track, it is very exciting)'], ignite: ['IGNITION!', 'WE HAVE LIFTOFF!'],
    hurt: ['A scrub! A SCRUB!'], death: ['I go... to the Great... Orbit...', 'Count me... out...'], idle: ['*whispers numbers*', 'Ten... nine... eight... (deep breath) ten...'], kill: ['Launched.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8b890', body: '#f4f0e8', body2: '#d8d0c0', legs: '#f4f0e8', boots: '#ff8a3d', rest: .4, weapon: W.torch,
      torso: (c, P, w, h) => { D.poly(c, [-6, -h + 2, 6, -h + 2, 0, -h * .4], '#ff8a3d'); },
      hat: (c, P, x, y, r) => { D.poly(c, [x - r * .9, y - r * .3, x, y - r * 2.1, x + r * .9, y - r * .3], '#f4f0e8'); D.circ(c, x, y - r * 1.2, r * .3, '#ff8a3d'); } });
  },
});

defineEnemy({
  id: 'a5_raider', name: 'Vexwold Retainer', age: 5, style: 'melee', sight: 540, strafe: .5, dodge: { chance: .4, cd: 2.4, speed: 420 },
  stats: { hp: 110, speed: 130, poise: 40, r: 14 }, headH: 54, lootMult: 1.4, resChance: .4,
  attacks: [
    { id: 'lance', type: 'charge', pose: 'thrust', range: [130, 360], windup: [.7, .9], active: .65, recover: 1, dmg: 22, speed: 560, cd: 4, wallStun: 2, preview: 340, bark: 'lance' },
    { id: 'pike', pose: 'thrust', reach: 64, arc: .8, range: [0, 70], windup: [.4, .55], active: .14, recover: .6, dmg: 16, kind: 'pierce', cd: 1.6, lunge: 120 },
    { id: 'pistol', type: 'shoot', pose: 'aim', range: [100, 380], windup: [.5, .65], active: .2, recover: .5, cd: 2.4, shots: 2, interval: .15, proj: { speed: 560, dmg: 9, look: 'laser', kind: 'laser', glow: '#c05aff', sfx: 'laser' } },
  ],
  barks: { alert: ['FOR HOUSE VEXWOLD!', 'We Remember! (Specifically, you.)', 'The lamp! Thirteen generations of grudge, lads!'], lance: ['JET-LANCE!', 'Tilting!'],
    hurt: ['My tabard!'], death: ['Sew me... into the tapestry...'], idle: ['*polishes crest*', 'Thirteen generations, and I still don\'t get dental.'], kill: ['Remembered.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c8a0', body: '#5a2a6a', body2: '#3a1a4a', legs: '#2a2a34', boots: '#1a1a20', rest: .3, weapon: W.spear,
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 4, -h + 2, w - 8, h - 4, 3, '#5a2a6a'); D.circ(c, 0, -h * .55, 4, '#ffc53d'); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .2, r * 1.05, r, '#b8c0cc'); D.rrect(c, x, y - r * .3, r * 1.0, r * .35, 2, '#1b1426'); } });
    if (e.atk?.a.id === 'lance' && e.atk.phase === 'active') { D.poly(ctx, [-14, -24, -40 - Math.random() * 10, -20, -14, -16], '#ffb02e'); }
  },
});

defineEnemy({
  id: 'a5_void_whelp', name: 'Glass Whelp', age: 5, style: 'melee', sight: 420, tags: ['beast'], strafe: .6, bleed: 'sparks',
  stats: { hp: 60, speed: 170, poise: 18, r: 12 }, headH: 26, lootMult: .8, resChance: .5,
  tick(e) { if (!e._a5l) { e._a5l = 1; if (e.loot) e.loot.silicon = [1, 2]; } },
  attacks: [
    { id: 'bite', pose: 'bite', reach: 40, arc: 1.4, range: [0, 44], windup: [.3, .45], active: .1, recover: .45, dmg: 12, cd: 1.1 },
    { id: 'burrow', type: 'charge', pose: 'bite', range: [110, 320], windup: [.6, .8], active: .55, recover: .8, dmg: 16, speed: 520, cd: 3.5, wallStun: 1.2, preview: 300, bark: 'burrow' },
  ],
  barks: { alert: ['*crystalline chitter*'], burrow: ['*skrrrsh*'], hurt: ['*tink*'], death: ['*shatters musically*'], idle: ['*hums at 440 Hz*'] },
  draw(ctx, e, t, P) {
    const k = P.pose === 'windup' ? .8 : 1, bob = Math.sin(t * 9) * 1.5;
    D.ell(ctx, 0, -10 + bob, 16 * k, 10, '#a8e8f0');
    for (let i = -1; i <= 1; i++) D.poly(ctx, [i * 7 - 4, -16 + bob, i * 7, -30 + bob - Math.abs(i) * -4, i * 7 + 4, -16 + bob], '#d8f8ff');
    D.circ(ctx, 10, -12 + bob, 3, P.tele ? '#ff3a5a' : '#2a6a8a');
  },
});

defineEnemy({
  id: 'a5_astrowyrm', name: 'The Astrowyrm', age: 5, style: 'melee', sight: 640, tags: ['beast', 'elite'], bleed: 'sparks', deathFx: 'explosion',
  stats: { hp: 1400, speed: 105, poise: 160, r: 30, armor: .2, mass: 12 }, headH: 70, lootMult: 6,
  tick(e) { if (!e._a5l) { e._a5l = 1; if (e.loot) e.loot.silicon = [10, 14]; } },
  attacks: [
    { id: 'chomp', pose: 'bite', reach: 80, arc: 1.4, range: [0, 90], windup: [.6, .8], active: .14, recover: .8, dmg: 30, poise: 70, knock: 480, cd: 1.8 },
    { id: 'dive', type: 'charge', pose: 'bite', range: [160, 500], windup: [1, 1.2], active: .9, recover: 1.4, dmg: 34, speed: 600, cd: 5, wallStun: 2.6, preview: 480, track: 2, bark: 'dive' },
    { id: 'sandblast', type: 'cone', pose: 'breath', reach: 230, arc: 1, range: [0, 220], windup: [1, 1.2], active: 1.2, recover: 1, dmg: 9, cd: 6, track: 2, zoneLife: 3, zoneDmg: 6, zoneR: 28, mouthZ: 40, bark: 'blast' },
    { id: 'quake', type: 'slam', pose: 'slam', reach: 130, off: 0, range: [0, 140], windup: [1.2, 1.4], active: .1, recover: 1.4, dmg: 32, poise: 90, cd: 7, unblockable: true, shake: 14 },
  ],
  barks: { alert: ['*the junkyard shudders*', 'SKRRRAAAAAAANNNG'], dive: ['*dives into the sand*'], blast: ['*exhales molten glass*'], hurt: ['*cracks*'], death: ['*a low, beautiful chord, then silence*'] },
  draw(ctx, e, t, P) {
    for (let i = 5; i >= 0; i--) { const x = -i * 18 * Math.cos(e.face) * 0 - i * 16, y = -18 - Math.sin(t * 3 + i) * 4; D.ell(ctx, x, y, 26 - i * 2.5, 20 - i * 2, i % 2 ? '#7ac8d8' : '#a8e8f0'); }
    D.ell(ctx, 20, -28, 30, 24, '#c8f4ff'); D.poly(ctx, [36, -40, 60, -30, 36, -16], P.pose === 'bite' || P.tele ? '#ff8a3d' : '#5a8a9a');
    for (let i = 0; i < 4; i++) D.poly(ctx, [-60 + i * 22, -36, -54 + i * 22, -62, -48 + i * 22, -36], '#e8fcff');
    D.circ(ctx, 28, -36, 4, P.tele ? '#ff3a5a' : '#1b1426');
  },
});

// ---------------- tweaks to the base age-5 roster, only inside age-5 regions ----------------
bus.on('enemy:spawned', d => { /* not every build emits this; tweaks below are applied lazily in a system */ });
R.systems.push({
  id: 'a5_enemy_tweaks',
  update(dt, scene) {
    if (!physOn(scene)) return;
    for (const e of scene.entities) {
      if (!e.isEnemyAI || e.dead) continue;
      if (e.kind === 'security_bot') { e.a5step = (e.a5step || 0) + dt; e.a5liftT = (e.a5step % 2.2) > 1.85 ? .35 : 0; }
      // jetpack troopers in zero-G: ram (their thrusters actually work up here)
      if (e.kind === 'jetpack_trooper' && (e.a5g ?? 1) < .5 && e.engaged && !e.atk) {
        e.a5ramCd = (e.a5ramCd ?? 3) - dt;
        if (e.a5ramCd <= 0 && scene.player) { e.a5ramCd = 4 + rand() * 2; const a = angleTo(e.x, e.y, scene.player.x, scene.player.y); e.vx = Math.cos(a) * 520; e.vy = Math.sin(a) * 520; e._a5knockT = .8; e.bark?.('alert', 1, true); }
      }
    }
  },
});
