// Age 0 — The Muck Ages: peasant_mob, bandit, bog_goblin, wolf, muck_knight (guard), dragon_whelp.
import { defineEnemy, RED, YELLOW, helpers } from './ai.js';
import { frontalBlock, tickGuard, steal, thiefEscape, W } from './common.js';
import * as D from './draw.js';
const { pick } = helpers;

// ---------------- peasant_mob ----------------
const SHIRTS = [['#b0784a', '#8a5a34'], ['#8a9a5a', '#6a7a40'], ['#a0606a', '#7a4450'], ['#7a7aa0', '#5a5a80'], ['#c0a060', '#9a7a40']];
const peasHat = {
  straw: (ctx, P, x, y, r) => { D.ell(ctx, x, y - r * .55, r * 1.6, r * .45, '#e8c860'); D.ell(ctx, x, y - r * .8, r * .8, r * .55, '#d8b850'); D.thin(ctx, x - r * .7, y - r * .6, x + r * .7, y - r * .6, '#a04030', 2); },
  cap: (ctx, P, x, y, r) => { D.poly(ctx, [x - r, y - r * .3, x - r * .8, y - r * 1.1, x + r * .2, y - r * 1.2, x + r * 1.3, y - r * .5, x + r * .9, y - r * .2], '#8a6a5a'); },
  bald: (ctx, P, x, y, r) => { D.ell(ctx, x - r * .2, y - r * .6, r * .35, r * .18, '#fff', 0, true); D.circ(ctx, x - r * .9, y + 1, r * .35, '#6a4a3a'); },
  bonnet: (ctx, P, x, y, r) => { D.poly(ctx, [x - r * 1.1, y + r * .3, x - r * 1.1, y - r * .9, x, y - r * 1.25, x + r * .9, y - r * .9, x + r * .5, y - r * .5, x - r * .5, y - r * .2], '#f4ecdc'); },
};
defineEnemy({
  id: 'peasant_mob', name: 'Angry Peasant', age: 0, style: 'melee', sight: 330, engage: 50, ring: 95, fleeAt: .3, fleeChance: .5,
  stats: { hp: 22, speed: 105, poise: 8, r: 13 }, headH: 50, lootMult: .6,
  init(e) { e.variant = pick(['fork', 'fork', 'fork', 'torch', 'pan']); e.shirt = pick(SHIRTS); e.hat = pick(Object.keys(peasHat)); e.skin = pick(['#f0c090', '#e0a878', '#c08a60', '#f4d0a8']); e.speed *= .9 + Math.random() * .25; },
  attacks: [
    { id: 'jab', pose: 'thrust', reach: 54, arc: .6, range: [0, 58], windup: [.45, .9], active: .14, recover: .65, dmg: 7, lunge: 170, cd: 1.4, kind: 'pierce', cond: e => e.variant === 'fork' },
    { id: 'torch', pose: 'swing', reach: 46, arc: 1.8, range: [0, 50], windup: [.5, .8], active: .16, recover: .6, dmg: 8, kind: 'fire', cd: 1.6, cond: e => e.variant === 'torch' },
    { id: 'bonk', pose: 'overhead', reach: 40, arc: 1.2, range: [0, 44], windup: [.6, 1], active: .14, recover: .7, dmg: 10, kind: 'blunt', cd: 1.8, cond: e => e.variant === 'pan', begin: () => {} },
  ],
  barks: {
    alert: ['DEMON!', 'Is it the tax man?', 'Get the shiny one!', "It's a metal witch!", 'Fetch the good pitchfork!', 'Burn it! Or tax it!', 'A talking pot!'],
    idle: ['Mud again.', 'Lovely weather for plague.', "My turnip's got a face.", 'Anyone seen my goat?', 'I miss the old mud.'],
    hurt: ['Ow! My everything!', 'Not the face!', 'It apologised while hitting me!'],
    flee: ['Nope!', "I've a family! Of turnips!", 'Run! It is POLITE!', 'Mother!'],
    death: ['Tell my goat...', 'Worth it.', 'Ooh, shiny...'], kill: ['We did it! ...Did we?', 'Witch: handled.'],
    search: ["Where'd it go?", 'Probably a witch thing.'], parried: ['My fork!'], attack: ['Hyaa!', 'Take that, demon!'],
  },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: e.skin, body: e.shirt[0], body2: e.shirt[1], legs: '#6a5040', boots: '#4a3020', headR: 11.5,
      rest: e.variant === 'fork' ? -.3 : -.8, weapon: e.variant === 'fork' ? W.pitchfork : e.variant === 'torch' ? W.torch : W.pan,
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .5, P, 6); if (e.hat === 'bald' || e.hat === 'cap') { c.fillStyle = 'rgba(60,40,30,.35)'; c.beginPath(); c.arc(x + r * .3, y + r * .55, r * .45, 0, Math.PI); c.fill(); } },
      hat: peasHat[e.hat], torso: (c, P, w, h) => D.thin(c, -w / 2 + 2, -h * .35, w / 2 - 2, -h * .35, '#4a3020', 2.5) });
  },
});

// ---------------- bandit ----------------
defineEnemy({
  id: 'bandit', name: 'Bog Bandit', age: 0, style: 'melee', sight: 380, engage: 56, ring: 120, hitAndRun: true, flank: true,
  dodge: { chance: .45, cd: 2.4, speed: 400, afterHit: .4 },
  stats: { hp: 46, speed: 125, poise: 18, r: 14 }, headH: 50,
  init(e) { e.cloak = pick(['#7a3a3a', '#4a5a3a', '#5a4a6a']); },
  attacks: [
    { id: 'slash1', pose: 'swing', reach: 52, arc: 1.9, range: [0, 56], windup: [.4, .65], active: .14, recover: .45, dmg: 10, lunge: 180, cd: 1.6, chain: 'slash2', chainP: .65 },
    { id: 'slash2', pose: 'overhead', reach: 52, arc: 1.4, range: [0, 0], windup: [.22, .6], active: .14, recover: .7, dmg: 12, lunge: 200, cd: 2, weight: 0 },
    { id: 'lunge', pose: 'thrust', reach: 58, arc: .6, range: [70, 150], windup: [.6, .95], active: .22, recover: .7, dmg: 13, lunge: 520, cd: 4, kind: 'pierce', creep: -30 },
  ],
  barks: {
    alert: ['Your gold or your... gold!', 'Nice armor. Mine now.', 'Stand and deliver!', 'Ooh, a walking chandelier!'],
    attack: ['Hyah!', 'Take that!'], dodge: ['Too slow!', 'Missed me!', 'Nimble as a bog-ferret!'], hurt: ['Oi!', 'Watch the cloak!'],
    death: ["Should've been a baker..."], idle: ['Rob the rich, keep it. That is the motto.', 'Who keeps eating the stolen cheese?'],
    parried: ['Wha-?'], kill: ['Easy money.'], search: ["Come out, tin can!"],
  },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e0a878', body: '#6a5a4a', body2: '#3a3030', legs: '#4a4048', boots: '#2a2028', rest: -.6, weapon: (c, P) => W.sword(c, P, 26),
      back: (c, P, w, h) => D.poly(c, [-w / 2 - 2, -h + 2, -w / 2 - 8 - P.walk * 3, 2, w / 2 - 6, 2], e.cloak),
      torso: (c, P, w, h) => { D.thin(c, -w / 2 + 1, -h + 3, w / 2 - 1, -h * .4, '#c03030', 4); D.circ(c, w / 2 - 4, -h * .25, 3, '#8a6a3a'); },
      face: (c, P, x, y, r) => { D.poly(c, [x - r * .6, y + r * .1, x + r * 1.05, y + r * .05, x + r * .9, y + r * .8, x + r * .1, y + r * .95], '#8a2a2a'); },
      hat: (c, P, x, y, r) => { D.poly(c, [x - r * 1.15, y + r * .4, x - r * 1.05, y - r * .6, x - r * .3, y - r * 1.3, x + r * .7, y - r * 1.15, x + r * 1.05, y - r * .45, x + r * .5, y - r * .7, x - r * .55, y - r * .3, x - r * .6, y + r * .6], e.cloak); } });
  },
});

// ---------------- bog_goblin ----------------
defineEnemy({
  id: 'bog_goblin', name: 'Bog Goblin', age: 0, style: 'melee', sight: 400, engage: 40, ring: 90, flank: true, hitAndRun: true, scale: .85, fleeSpeed: 1.25,
  stats: { hp: 26, speed: 165, poise: 6, r: 11 }, headH: 44, lootMult: .8,
  attacks: [
    { id: 'stab', pose: 'thrust', reach: 40, arc: .8, range: [0, 44], windup: [.3, .55], active: .12, recover: .4, dmg: 6, lunge: 260, cd: 1.1, kind: 'pierce' },
    { id: 'pounce', pose: 'thrust', reach: 40, arc: .9, range: [80, 160], windup: [.5, .7], active: .3, recover: .6, dmg: 7, lunge: 560, cd: 3.5, kind: 'pierce' },
  ],
  onHitTarget(e, s, target) { if (!e.stolen) steal(e, s, target, [6, 14]); },
  whileFleeing: (e, s) => thiefEscape(e, s), fleeForever: false,
  tick(e) { if (e.stolen && e.state === 'flee') e.ai.fleeT = 99; },
  barks: { alert: ['Shinies!', 'Gimme gimme!', 'Ooh, it jingles!'], steal: ['Mine now! Hee!', 'Finders keepers!', 'Tax collected!', 'Yoink!'], flee: ['Byeee!', 'Catch me, tin man!'],
    broke: ["You're poor?! Ugh."], death: ['My shinies...', 'Not fair!'], idle: ['Shiny shiny shiny...', '*licks a rock*'], hurt: ['Eek!'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#7ab84a', body: '#7a5a3a', body2: '#5a4028', legs: '#5a4a30', boots: '#3a3020', headR: 13, torsoW: 18, torsoH: 15, eyeR: 4.8, rest: -.2, weapon: W.dagger,
      back: e.stolen ? (c, P, w, h) => { D.ell(c, -w / 2 - 4, -h * .6, 9, 10, '#c8a060'); D.thin(c, -w / 2 - 6, -h * .6 - 9, -w / 2 - 1, -h * .6 - 9, '#6a4a2a', 2); c.fillStyle = '#ffc53d'; c.font = '900 10px Nunito'; c.fillText('g', -w / 2 - 7, -h * .55); } : null,
      behindHead: (c, P, x, y, r) => { D.poly(c, [x - r * .6, y - r * .2, x - r * 2.1, y - r * .9 + Math.sin(P.t * 6), x - r * .5, y + r * .4], '#6aa83a'); },
      face: (c, P, x, y, r) => { D.poly(c, [x + r * .6, y, x + r * 1.7, y + r * .35, x + r * .65, y + r * .55], '#6aa83a'); const g = P.tele || P.pose === 'strike'; D.thin(c, x + r * .1, y + r * .7, x + r * .8, y + r * .75, '#1b1426', 2); if (g) D.poly(c, [x + r * .3, y + r * .7, x + r * .4, y + r * .95, x + r * .5, y + r * .72], '#fff'); D.poly(c, [x + r * .2, y - r * .8, x + r * 1.3, y - r * 1.5 + Math.sin(P.t * 6) * 2, x + r * .7, y - r * .3], '#6aa83a'); } });
  },
});

// ---------------- wolf ----------------
defineEnemy({
  id: 'wolf', name: 'Bog Wolf', age: 0, style: 'melee', sight: 420, fov: 1.8, engage: 48, ring: 140, flank: true, hitAndRun: true, sprint: 1.35,
  stats: { hp: 32, speed: 170, poise: 10, r: 14 }, headH: 36, lootMult: .5, resChance: .1,
  attacks: [
    { id: 'lunge', pose: 'bite', reach: 40, arc: 1.2, range: [40, 130], windup: [.5, .85], active: .28, recover: .65, dmg: 9, lunge: 600, cd: 2.2, kind: 'pierce', creep: -20, sfxWind: null },
    { id: 'snap', pose: 'bite', reach: 36, arc: 1.4, range: [0, 42], windup: [.35, .6], active: .12, recover: .5, dmg: 7, lunge: 140, cd: 1.3, kind: 'pierce' },
  ],
  barks: { alert: ['*GRRR*', 'Awoo!', '*hungry stare*'], idle: ['*sniff sniff*', '*scratches ear*'], hurt: ['Yip!'], death: ['*whimper*'], flee: ['*tail tuck*'], kill: ['Awooo!'] },
  fleeAt: .2, fleeChance: .4,
  draw(ctx, e, t, P) { D.beast(ctx, P, { fur: e.fur || '#7a7a8a', fur2: '#5a5a6a', belly: '#c8c8d0', snout: '#9a9aaa' }); },
  init(e) { e.fur = pick(['#7a7a8a', '#8a7a6a', '#6a6a78']); },
});

// ---------------- muck_knight (guard) ----------------
defineEnemy({
  id: 'muck_knight', name: 'Muck Knight', age: 0, style: 'melee', sight: 380, engage: 60, ring: 130, tags: ['guard', 'lawful'], scale: 1.12,
  stats: { hp: 125, speed: 82, poise: 70, poiseRegen: 18, r: 16, armor: .2, knockResist: .6, mass: 3, resist: { pierce: .8, bullet: .9 } }, headH: 54,
  beforeHit: (e, info, s) => frontalBlock(e, info, s, { arc: 1.15, guardMax: 45, breakStun: 1.8 }),
  tick: (e, s, dt) => tickGuard(e, dt, { guardMax: 45, regen: 10 }),
  attacks: [
    { id: 'chop', pose: 'overhead', reach: 60, arc: 1.3, range: [0, 64], windup: [.75, 1.15], active: .16, recover: .95, dmg: 20, poise: 40, lunge: 160, cd: 2.4, heavy: true, track: 3 },
    { id: 'bash', pose: 'thrust', reach: 42, arc: 1.4, range: [0, 46], windup: [.3, .4], active: .12, recover: .55, dmg: 7, poise: 35, knock: 420, kind: 'blunt', cd: 4, lunge: 220, bark: 'bash' },
    { id: 'sweep', pose: 'swing', reach: 64, arc: 2.6, range: [0, 66], windup: [.6, .9], active: .2, recover: .9, dmg: 14, lunge: 80, cd: 3, chain: 'chop', chainP: .35 },
    { id: 'stomp', type: 'slam', pose: 'slam', reach: 64, off: 20, range: [0, 60], windup: 1.05, active: .1, recover: 1.1, dmg: 18, poise: 60, cd: 7, unblockable: true, weight: .6, bark: 'unblock' },
  ],
  barks: {
    alert: ['Halt, shiny criminal!', 'By order of the Baron... some baron!', 'Stop in the name of mud!', 'You there! Shiny!'],
    block: ['Ha! Shield!', 'Tink!', 'Nice try.'], guardbreak: ["My shield's gone soggy!", 'That was my good shield!'],
    idle: ['This armor itches.', 'Twelve years guarding a puddle.', 'Is that... rust? On ME?'], death: ['Avenge me... eventually.', 'Tell the Baron... I tried. A bit.'],
    search: ['Must have been the wind. Shiny wind.'], hurt: ['Dented!', 'That will cost a florin!'], bash: ['SHIELD!'], unblock: ['HRRRNGH!'], kill: ['Justice! Muddy justice!'], parried: ['Oof!'],
  },
  draw(ctx, e, t, P) {
    const down = e.shieldDown > 0, bf = e.blockFlash > 0;
    D.human(ctx, P, { skin: '#9aa0aa', handColor: '#8a909a', body: '#8a8a96', body2: '#6a5a40', legs: '#7a7a86', boots: '#4a3a2a', torsoW: 26, torsoH: 22, headR: 13, noEyes: true, rest: -.9, weapon: (c, P) => W.sword(c, P, 32, '#b8c0cc'),
      torso: (c, P, w, h) => { c.fillStyle = D.col('rgba(90,70,40,.6)'); c.beginPath(); c.arc(-4, -h * .5, 4, 0, 6.3); c.arc(6, -h * .7, 3, 0, 6.3); c.fill(); },
      face: (c, P, x, y, r) => { D.rrect(c, x - r * 1.05, y - r * 1.1, r * 2.1, r * 2.2, r * .5, '#9aa0aa'); D.rrect(c, x - r * .2, y - r * .35, r * 1.25, r * .35, 2, '#1b1426'); const g = P.tele ? '#ff5a4a' : '#ffe066'; c.fillStyle = g; c.fillRect(x + r * .05, y - r * .3, 3, 3); c.fillRect(x + r * .6, y - r * .3, 3, 3); D.thin(c, x + r * .3, y + r * .2, x + r * .3, y + r * .9, '#6a707a', 2); },
      hat: (c, P, x, y, r) => { c.save(); c.translate(x - r * .2, y - r * 1.05); c.rotate(-.6 + Math.sin(P.t * 3) * .15); D.ell(c, -6, -2, 9, 3.5, '#d04a5a', -.3); c.restore(); },
      offhand: down ? null : (c, P, w, h) => { const ox = w / 2 - 1, oy = -h * .45; D.ell(c, ox, oy, 9, 13, bf ? '#fff' : '#7a5a3a'); D.ell(c, ox, oy, 5.5, 8.5, '#6a9a4a'); D.circ(c, ox + 2, oy - 3, 1.5, '#1b1426', true); D.circ(c, ox - 1, oy - 3, 1.5, '#1b1426', true); } });
  },
});

// ---------------- dragon_whelp (appears in several ages, scales with age) ----------------
defineEnemy({
  id: 'dragon_whelp', name: 'Dragon Whelp', age: 0, style: 'ranged', keep: [90, 220], sight: 420, flying: true, hover: 10, scalesWithAge: true, strafe: .5,
  stats: { hp: 70, speed: 120, poise: 25, r: 15, resist: { fire: .2 }, knockResist: .3, mass: 1.5 }, headH: 54, lootMult: 1.6, resChance: .45,
  attacks: [
    { id: 'breath', type: 'cone', pose: 'breath', reach: 150, arc: .8, range: [0, 150], windup: [.8, 1], active: 1, recover: .9, dmg: 6, cd: 4.5, track: 4, track2: .7, zoneLife: 4, zoneDmg: 5, mouthZ: 30, bark: 'attack' },
    { id: 'spit', type: 'shoot', pose: 'breath', range: [90, 400], windup: [.55, .8], active: .1, recover: .5, cd: 2.2, shots: 1, aimLine: false, proj: { speed: 250, dmg: 11, kind: 'fire', r: 8, look: 'fireball', deflectable: true, sfx: 'fire', muzzleFx: false } },
    { id: 'bite', pose: 'bite', reach: 40, arc: 1.4, range: [0, 44], windup: [.4, .6], active: .14, recover: .5, dmg: 10, kind: 'pierce', cd: 1.5, lunge: 200 },
  ],
  barks: { alert: ['*squeak-ROAR!*', '*tiny roar*'], attack: ['Rawr!', '*hiccup*'], death: ['*sad puff of smoke*'], hurt: ['*SQUEAK*'], idle: ['*chews a rock*'] },
  draw(ctx, e, t, P) { D.dragon(ctx, P, { skin: '#e8643a', skin2: '#b84428', belly: '#ffd08a', wing: '#ff9a5a', wing2: '#c85a30', size: .85, flapRate: 14 }); },
});
