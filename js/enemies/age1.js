// Age 1 — The Feudal Bit: man_at_arms (guard), crossbowman, knight_heavy, war_dog, wyvern (mini-boss tier).
import { defineEnemy, RED } from './ai.js';
import { W } from './common.js';
import * as D from './draw.js';
import { G } from '../core/game.js';

const BARON = ['#3a5ab8', '#ffc53d'];
const kettle = (c, P, x, y, r) => { D.ell(c, x, y - r * .45, r * 1.65, r * .42, '#9aa4b0'); D.ell(c, x, y - r * .85, r * .95, r * .7, '#aab4c0'); D.thin(c, x - r * .9, y - r * .5, x + r * .9, y - r * .5, '#6a7480', 2); };

// ---------------- man_at_arms (guard) ----------------
defineEnemy({
  id: 'man_at_arms', name: 'Man-at-Arms', age: 1, style: 'melee', sight: 400, engage: 78, ring: 150, tags: ['guard', 'lawful'],
  stats: { hp: 75, speed: 100, poise: 30, r: 14, armor: .1 }, headH: 52,
  attacks: [
    { id: 'poke', pose: 'thrust', reach: 74, arc: .5, range: [0, 78], windup: [.35, .6], active: .12, recover: .4, dmg: 10, lunge: 120, cd: 1.6, kind: 'pierce', chain: 'poke2', chainP: .7 },
    { id: 'poke2', pose: 'thrust', reach: 74, arc: .5, range: [0, 0], windup: [.15, .55], active: .12, recover: .7, dmg: 10, lunge: 160, cd: 1, kind: 'pierce', weight: 0 },
    { id: 'lunge', pose: 'thrust', reach: 82, arc: .5, range: [70, 140], windup: [.75, 1], active: .22, recover: .8, dmg: 16, lunge: 420, cd: 3.5, kind: 'pierce', creep: -25, bark: 'lunge' },
    { id: 'sweep', pose: 'swing', reach: 72, arc: 2.5, range: [0, 72], windup: [.65, .9], active: .18, recover: .8, dmg: 12, lunge: 60, cd: 3.2, kind: 'blunt', knock: 300 },
  ],
  barks: {
    alert: ['Halt, shiny criminal!', 'Oi! Tin-face!', "You're nicked! ...Is that the word?", 'Spears up, lads!'],
    idle: ['Pointy end goes toward the bad man.', "Baron says no lollygagging.", 'My spear has a name. It is Dave.'],
    lunge: ['Have at thee!', 'POINTY!'], hurt: ['Ow, my tabard!'], death: ['Tell Dave... I loved him.', 'Unpaid overtime...'], kill: ['Justice!'],
    search: ['Must have gone home. Criminals do that.'], parried: ['Bloody hell!'],
  },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c098', body: BARON[0], body2: '#2a3a78', legs: '#5a4a3a', boots: '#3a2a20', rest: -1.0, weapon: W.spear,
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 5, -h + 3, w - 10, h - 6, 3, BARON[1]); D.thin(c, 0, -h + 5, 0, -5, BARON[0], 3); },
      face: (c, P, x, y, r) => { D.mustache(c, x + r * .45, y + r * .35, '#5a3020', .75); }, hat: kettle });
  },
});

// ---------------- crossbowman ----------------
defineEnemy({
  id: 'crossbowman', name: 'Crossbowman', age: 1, style: 'ranged', keep: [190, 380], sight: 480, cover: true, mag: 1, reload: 1.9, strafe: .3,
  stats: { hp: 42, speed: 95, poise: 14, r: 13 }, headH: 50,
  attacks: [
    { id: 'bolt', type: 'shoot', pose: 'aim', range: [100, 480], windup: [.85, 1.25], active: .1, recover: .35, cd: .5, shots: 1, aimTrack: 4, proj: { speed: 520, dmg: 15, kind: 'pierce', r: 5, look: 'bolt', deflectable: true, sfx: 'bow', muzzleFx: false } },
    { id: 'kick', pose: 'thrust', reach: 40, arc: 1.2, range: [0, 44], windup: [.35, .5], active: .12, recover: .5, dmg: 5, poise: 30, knock: 420, kind: 'blunt', cd: 3, ammo: false, bark: 'kick' },
  ],
  barks: { alert: ['Target sighted! It is... gleaming?', 'Loose on my mark!', 'Crossbows! Point the end with the pointy bit!'], reload: ['Reloading! Nobody move!', 'Crank, crank, crank...', 'Give us a minute!'],
    kick: ['Back off!'], hurt: ['Not the crank arm!'], death: ['Should have been an archer...'], idle: ['Who cranks the cranker?'], search: ['I swear it was right there.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8b890', body: '#8a6a4a', body2: '#6a4a30', legs: '#5a5a4a', boots: '#3a2a20', rest: .5, weapon: W.crossbow,
      torso: (c, P, w, h) => { for (let i = 0; i < 3; i++) D.thin(c, -w / 2 + 2, -h + 5 + i * 5, w / 2 - 2, -h + 5 + i * 5, '#5a4028', 1.5); },
      face: (c, P, x, y, r) => D.mouth(c, x + r * .45, y + r * .5, P, 5),
      hat: (c, P, x, y, r) => { D.poly(c, [x - r * 1.2, y - r * .1, x - r * 1, y - r * .9, x - r * .1, y - r * 1.25, x + r * .9, y - r * .9, x + r * 1.05, y - r * .35, x + r * .2, y - r * .45, x - r * .5, y + r * .2], '#9aa4b0'); } });
  },
});

// ---------------- knight_heavy ----------------
defineEnemy({
  id: 'knight_heavy', name: 'Heavy Knight', age: 1, style: 'melee', sight: 380, engage: 70, ring: 150, scale: 1.25, lootMult: 2.2, resChance: .5,
  stats: { hp: 210, speed: 72, poise: 120, poiseRegen: 25, r: 18, armor: .35, knockResist: .8, mass: 5, resist: { pierce: .7, slash: .85, blunt: 1.15, bullet: .8 } }, headH: 56,
  attacks: [
    { id: 'cleave', pose: 'swing', reach: 78, arc: 2.4, range: [0, 80], windup: [.8, 1.25], active: .2, recover: .9, dmg: 24, poise: 45, lunge: 140, cd: 2.4, heavy: true, track: 2.5, chain: 'cleave2', chainP: .45 },
    { id: 'cleave2', pose: 'overhead', reach: 78, arc: 1.6, range: [0, 0], windup: [.35, .95], active: .2, recover: 1.1, dmg: 26, poise: 50, lunge: 180, cd: 2, heavy: true, weight: 0 },
    { id: 'judgement', type: 'slam', pose: 'slam', reach: 72, off: 34, range: [0, 90], windup: [1.25, 1.45], active: .1, recover: 1.4, dmg: 34, poise: 80, cd: 6, unblockable: true, shake: 12, bark: 'slam', track: 2 },
    { id: 'shoulder', type: 'charge', pose: 'thrust', range: [130, 300], windup: [.85, 1.05], active: .7, recover: 1.1, dmg: 18, speed: 430, cd: 6, wallStun: 2, preview: 280, bark: 'charge' },
  ],
  barks: { alert: ['For honour! And dental!', 'A challenger! Finally!', 'I cannot see a thing in this helmet. CHARGE!'], slam: ['JUDGEMENT!', 'HNNNG-GAH!'], charge: ['Make way!'],
    hurt: ['Merely a dent!', 'I have more armor than sense!'], death: ['My squire... will hear of this...'], bonk: ['Ow. The wall started it.'], idle: ['Clank.', 'I polished this for nothing.'], parried: ['Impossible!'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#b8c0cc', handColor: '#a8b0bc', body: '#c8d0dc', body2: '#9aa4b0', legs: '#a8b0bc', boots: '#6a7480', torsoW: 28, torsoH: 23, headR: 13, noEyes: true, rest: -1.1, weapon: W.greatsword, swooshR: 44,
      torso: (c, P, w, h) => { D.poly(c, [-w / 2 + 4, -h + 2, w / 2 - 4, -h + 2, w / 2 - 6, -2, -w / 2 + 6, -2], '#b03040'); D.poly(c, [-3, -h * .75, 3, -h * .75, 4, -h * .4, 0, -h * .3, -4, -h * .4], '#ffc53d'); },
      face: (c, P, x, y, r) => { D.rrect(c, x - r * 1.05, y - r * 1.2, r * 2.15, r * 2.3, r * .35, '#c8d0dc'); D.rrect(c, x - r * .3, y - r * .45, r * 1.35, r * .3, 1.5, '#1b1426'); for (let i = 0; i < 4; i++) D.circ(c, x + r * .2 + i * 3.5, y + r * .35, 1, '#1b1426', true); const g = P.tele ? '#ff5a4a' : '#9ad8ff'; c.fillStyle = g; c.fillRect(x + r * .2, y - r * .4, 3, 2.5); c.fillRect(x + r * .7, y - r * .4, 3, 2.5); },
      hat: (c, P, x, y, r) => { for (let i = 0; i < 3; i++) { c.save(); c.translate(x - r * .1, y - r * 1.15); c.rotate(-1.9 + i * .35 + Math.sin(P.t * 4 + i) * .08); D.ell(c, 0, -10, 4.5, 11, ['#e0364c', '#ffc53d', '#3a5ab8'][i]); c.restore(); } } });
  },
});

// ---------------- war_dog ----------------
defineEnemy({
  id: 'war_dog', name: 'War Dog', age: 1, style: 'melee', sight: 440, fov: 1.9, engage: 48, ring: 130, flank: true, hitAndRun: true, sprint: 1.35, scale: 1.05,
  stats: { hp: 44, speed: 185, poise: 14, r: 14 }, headH: 38, lootMult: .5, resChance: .1,
  attacks: [
    { id: 'lunge', pose: 'bite', reach: 40, arc: 1.2, range: [40, 140], windup: [.45, .8], active: .28, recover: .6, dmg: 12, lunge: 640, cd: 2, kind: 'pierce', creep: -20 },
    { id: 'snap', pose: 'bite', reach: 36, arc: 1.4, range: [0, 42], windup: [.3, .55], active: .12, recover: .45, dmg: 9, lunge: 140, cd: 1.1, kind: 'pierce', chain: 'snap2', chainP: .4 },
    { id: 'snap2', pose: 'bite', reach: 36, arc: 1.4, range: [0, 0], windup: [.15, .35], active: .12, recover: .6, dmg: 9, lunge: 160, cd: 1, kind: 'pierce', weight: 0 },
  ],
  barks: { alert: ['*WOOF*', '*barks in feudal*'], hurt: ['*yelp*'], death: ['*sad bork*'], idle: ['*chews armor*'], kill: ['*victory zoomies*'] },
  draw(ctx, e, t, P) { D.beast(ctx, P, { fur: '#9a6a3a', fur2: '#7a4a2a', belly: '#e0c090', snout: '#c89a6a', collar: (c, P, cr) => { D.ell(c, 13, -19 + cr, 4, 8, '#3a3440'); for (let i = 0; i < 3; i++) D.poly(c, [15, -25 + cr + i * 5, 20, -23 + cr + i * 5, 15, -21 + cr + i * 5], '#c8d0d8'); } }); },
});

// ---------------- wyvern (mini-boss tier) ----------------
defineEnemy({
  id: 'wyvern', name: 'Wyvern (Probably Endangered)', age: 1, style: 'flyer', keep: [120, 260], sight: 560, flying: true, hover: 38, miniBoss: true, leash: 1300, persist: 8, scalesWithAge: true, strafe: .6,
  stats: { hp: 440, speed: 150, poise: 160, poiseRegen: 30, r: 26, armor: .1, knockResist: .9, mass: 8, resist: { fire: .1 } }, headH: 90, height: 80, lootMult: 7, resChance: 1,
  init(e) { e.loot.timber = [2, 4]; e.loot.iron = [3, 6]; e.shadowW = 1.6; },
  attacks: [
    { id: 'swoop', type: 'charge', pose: 'bite', range: [140, 420], windup: [1, 1.2], active: .75, recover: 1, dmg: 22, speed: 620, cd: 5, wallStun: 1.5, preview: 420, track: 3, bark: 'swoop',
      wind: e => { e.targetZ = 95; }, begin: e => { e.targetZ = 12; }, end: e => { e.targetZ = null; }, cancel: e => { e.targetZ = null; } },
    { id: 'breath', type: 'cone', pose: 'breath', reach: 210, arc: .95, range: [0, 200], windup: [1, 1.2], active: 1.5, recover: 1, dmg: 8, cd: 5.5, track: 3, track2: .9, zoneLife: 5, zoneDmg: 6, zoneR: 30, mouthZ: 64, bark: 'breath' },
    { id: 'volley', type: 'shoot', pose: 'breath', range: [120, 520], windup: [.7, .9], active: .5, recover: .8, cd: 3.5, shots: 3, interval: .22, spread: .35, aimLine: false, proj: { speed: 270, dmg: 13, kind: 'fire', r: 9, look: 'fireball', size: 1.3, deflectable: true, sfx: 'fire', muzzleFx: false } },
    { id: 'gust', type: 'slam', pose: 'slam', reach: 120, off: 0, range: [0, 110], windup: [.9, 1.1], active: .1, recover: .9, dmg: 10, poise: 70, knock: 620, cd: 4, unblockable: true, bark: 'gust', ground: true },
  ],
  barks: { alert: ['SKREEEEEE!'], swoop: ['*dives with intent*'], breath: ['*inhales menacingly*'], gust: ['*FLAP FLAP*'], death: ['*majestic thud*'], hurt: ['*offended screech*'] },
  onDeath(e, s) { G.sfx('dragon_roar'); s.shake(14, .5); },
  onAlert(e, s) { G.sfx('dragon_roar'); s.shake(6, .4); },
  deathSfx: 'dragon_roar', deathFx: 'explosion',
  draw(ctx, e, t, P) { D.dragon(ctx, P, { skin: '#4a8a6a', skin2: '#2a6a4a', belly: '#d8e8a0', wing: '#8ac0a0', wing2: '#3a7a5a', horn: '#fff4dc', size: 1.75, flapRate: 7 }); },
});
