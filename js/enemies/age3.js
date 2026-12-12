// Age 3 — The Smoggening: constable (guard), gunslinger, steam_brute, urchin_gang.
import { defineEnemy, RED, goldFor } from './ai.js';
import { W, steal, thiefEscape } from './common.js';
import * as D from './draw.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { dist2, rand } from '../core/math.js';

// ---------------- constable (guard) ----------------
function blowWhistle(e, s) {
  e.whistled = true; G.sfx('whistle'); s.floatText(e.x, e.y - e.headH - 10, 'FWEEEEET!', '#9ad8ff', 20, 1.2);
  s.shake(3, .2); const t = e.ai.target || s.player;
  let cops = 0;
  for (const o of s.entities) if (o.isEnemyAI && !o.dead && o !== e && dist2(o.x, o.y, e.x, e.y) < 820 * 820) { if (t) o.alertTo(t, s, .2 + rand() * .4, false); if (o.tags.has('lawful')) cops++; }
  // reinforcements jog in from just off-screen
  if (cops < 4 && t) {
    const n = 1 + (rand() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 10; k++) {
        const a = rand() * Math.PI * 2, d = 560 + rand() * 120, x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d;
        if (x < 40 || y < 40 || x > s.map.pw - 40 || y > s.map.ph - 40 || s.map.walkBlocked(x, y)) continue;
        const c = s.spawnEnemy('constable', x, y, { alert: true, target: t, group: e.group, age: e.level }); if (c) { c.whistled = true; c.loot = { gold: [2, 6] }; c.home = { x: e.x, y: e.y }; }
        break;
      }
    }
  }
  bus.emit('enemy:whistle', { scene: s, e, x: e.x, y: e.y });
}
const tallHat = (c, P, x, y, r) => { D.rrect(c, x - r * .85, y - r * 2.3, r * 1.7, r * 1.9, [r * .8, r * .8, 2, 2], '#1a2a5a'); D.bar(c, x - r * 1.05, y - r * .45, x + r * 1.05, y - r * .45, '#1a2a5a', 3); D.star(c, x + r * .1, y - r * 1.3, 4, '#c8d0d8', 6); };
defineEnemy({
  id: 'constable', name: 'Constable', age: 3, style: 'melee', sight: 420, engage: 56, ring: 130, tags: ['guard', 'lawful'],
  stats: { hp: 78, speed: 118, poise: 30, r: 14 }, headH: 64,
  attacks: [
    { id: 'whistle', type: 'custom', pose: 'throw', range: [0, 900], windup: [.6, .7], active: .5, recover: .3, cd: 99, token: false, cond: e => !e.whistled, weight: 50, color: '#9ad8ff', begin: blowWhistle, ground: false },
    { id: 'bonk', pose: 'swing', reach: 50, arc: 1.8, range: [0, 54], windup: [.4, .7], active: .12, recover: .45, dmg: 12, lunge: 160, cd: 1.6, kind: 'blunt', chain: 'bonk2', chainP: .55 },
    { id: 'bonk2', pose: 'overhead', reach: 50, arc: 1.3, range: [0, 0], windup: [.2, .65], active: .12, recover: .8, dmg: 15, poise: 30, lunge: 190, cd: 1, kind: 'blunt', weight: 0 },
    { id: 'collar', pose: 'thrust', reach: 46, arc: 1, range: [0, 50], windup: [.75, .9], active: .16, recover: .9, cd: 7, dmg: 4, kind: 'blunt', grab: true, grabDmg: 5, grabDur: 1.1, throwDmg: 10, bark: 'collar' },
  ],
  barks: { alert: ['Halt, shiny criminal!', 'Evening. You are under arrest.', 'Is that a robot? Is that legal?'], collar: ["You're coming with me!", 'Gotcha by the... collar? Neck bolt?'], grab: ['Gotcha!'],
    hurt: ['Assaulting an officer!', 'My helmet!'], death: ['Tell the sergeant... I did the paperwork...'], idle: ['Lovely smog today.', 'Move along. Nothing to see. Too much smog.'], kill: ['Case closed!'], search: ['Funny. It was shinier a minute ago.'] },
  draw(ctx, e, t, P) {
    const puff = e.atk?.a.id === 'whistle';
    D.human(ctx, P, { skin: '#f0c8a0', body: '#1a2a5a', body2: '#101a3a', legs: '#1a2a5a', boots: '#101018', rest: -.8, weapon: W.truncheon,
      torso: (c, P, w, h) => { for (let i = 0; i < 3; i++) D.circ(c, 3, -h + 5 + i * 5, 1.8, '#ffc53d'); D.bar(c, -w / 2 + 1, -4, w / 2 - 1, -4, '#2a1a10', 3); },
      face: (c, P, x, y, r) => { D.mustache(c, x + r * .45, y + r * .4, '#6a3a20', .9); if (puff) { D.ell(c, x + r * .7, y + r * .55, r * .55, r * .45, '#f4b8a0'); D.bar(c, x + r * 1.1, y + r * .5, x + r * 1.7, y + r * .5, '#c8d0d8', 3); } }, hat: tallHat });
  },
});

// ---------------- gunslinger ----------------
defineEnemy({
  id: 'gunslinger', name: 'Gunslinger', age: 3, style: 'ranged', keep: [170, 330], sight: 520, mag: 6, reload: 1.9, strafe: .7, strafeSpeed: .95, cover: false,
  dodge: { chance: .35, cd: 3, speed: 400, afterHit: .3 },
  stats: { hp: 60, speed: 128, poise: 18, r: 14 }, headH: 54,
  attacks: [
    { id: 'shot', type: 'shoot', pose: 'aim', range: [60, 480], windup: [.5, .75], active: .1, recover: .3, cd: .8, shots: 1, aimTrack: 5, proj: { speed: 520, dmg: 12, sfx: 'gunshot' } },
    { id: 'fan', type: 'shoot', pose: 'aim', range: [60, 340], windup: [.9, 1.1], active: .4, recover: .7, cd: 4, shots: 3, interval: .13, spread: .3, aimTrack: 3, color: '#ff9a3a', bark: 'fan', proj: { speed: 500, dmg: 10 } },
    { id: 'pistolwhip', pose: 'swing', reach: 42, arc: 1.6, range: [0, 46], windup: [.4, .6], active: .12, recover: .5, dmg: 10, kind: 'blunt', cd: 2, ammo: false },
  ],
  barks: { alert: ["This town ain't big enough for the both of us. It's a city, actually.", 'Reach for the sky, tin man!', 'Fastest gun in the smog!'], fan: ['Dance, kettle!', 'Yee-haw!'], reload: ['Six shots, zero hits. Classic.', 'Hold on, reloadin\'.'],
    hurt: ['Ow! My spurs!'], death: ['Bury me... somewhere less smoggy...'], idle: ['*spits*', 'Missin\' the frontier. Never been.'], dodge: ['Too slow, partner!'], kill: ['Another notch.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e0a878', body: '#a06a3a', body2: '#7a4a24', legs: '#4a4a5a', boots: '#5a3a24', rest: .7, weapon: (c, P) => { if (P.pose === 'reload') { c.rotate(t * 12); } W.revolver(c, P); },
      back: (c, P, w, h) => D.poly(c, [-w / 2 - 1, -h + 3, -w / 2 - 6 - P.walk * 2, 0, w / 2 - 2, 0], '#8a5a30'),
      torso: (c, P, w, h) => { D.poly(c, [-w / 2 + 2, -h + 2, w / 2 - 2, -h + 2, 0, -h + 9], '#c03030'); D.bar(c, -w / 2, -5, w / 2, -5, '#3a2a1a', 3); D.circ(c, 0, -5, 2.5, '#ffc53d'); },
      face: (c, P, x, y, r) => { D.mustache(c, x + r * .45, y + r * .4, '#3a2418', .8); D.thin(c, x + r * .6, y + r * .7, x + r * 1.3, y + r * .6, '#e8d8a0', 1.6); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .55, r * 1.9, r * .42, '#6a4a2a'); D.rrect(c, x - r * .75, y - r * 1.45, r * 1.5, r * 1, [r * .5, r * .5, 2, 2], '#6a4a2a'); D.bar(c, x - r * .75, y - r * .65, x + r * .75, y - r * .65, '#3a2a1a', 2.5); } });
  },
});

// ---------------- steam_brute ----------------
defineEnemy({
  id: 'steam_brute', name: 'Steam Brute', age: 3, style: 'melee', sight: 380, engage: 74, ring: 160, scale: 1.45, turn: 2.6, lootMult: 2.4, resChance: .6,
  stats: { hp: 270, speed: 72, poise: 150, poiseRegen: 25, r: 19, armor: .2, knockResist: .85, mass: 7, resist: { blunt: .8 } }, headH: 66,
  tick(e, s, dt) { if (rand() < dt * (e.atk?.a.type === 'charge' ? 18 : 2)) s.particles.push({ x: e.x - Math.cos(e.face) * 14, y: e.y, z: 80, vx: (rand() - .5) * 20, vy: -10, vz: 40, gz: -20, life: 1, max: 1, size: 10, color: 'rgba(230,230,240,.7)', top: true }); },
  attacks: [
    { id: 'charge', type: 'charge', pose: 'thrust', range: [130, 360], windup: [1, 1.2], active: .9, recover: 1.2, dmg: 24, poise: 80, speed: 560, cd: 5, wallStun: 2.4, preview: 340, bark: 'charge', track: 4 },
    { id: 'pound', type: 'slam', pose: 'slam', reach: 92, off: 30, range: [0, 100], windup: [1.15, 1.35], active: .1, recover: 1.3, dmg: 30, poise: 80, cd: 5, unblockable: true, shake: 14, bark: 'pound' },
    { id: 'hug', pose: 'thrust', reach: 56, arc: 1.2, range: [0, 60], windup: [.85, 1], active: .2, recover: 1.1, cd: 7, dmg: 4, grab: true, grabDmg: 8, grabDur: 1.4, throwDmg: 16, kind: 'blunt', bark: 'hug', lunge: 160 },
    { id: 'piston', pose: 'thrust', reach: 64, arc: .9, range: [0, 66], windup: [.65, .9], active: .14, recover: .8, dmg: 20, poise: 45, knock: 420, lunge: 200, cd: 2, kind: 'blunt', heavy: true, chain: 'piston2', chainP: .4 },
    { id: 'piston2', pose: 'thrust', reach: 64, arc: .9, range: [0, 0], windup: [.25, .7], active: .14, recover: 1, dmg: 20, poise: 45, knock: 420, lunge: 220, cd: 1, kind: 'blunt', heavy: true, weight: 0 },
  ],
  barks: { alert: ['BRUTE SEE SHINY.', 'Steam! Pressure! Feelings!'], charge: ['FULL STEAM!', 'CHOO CHOOOO!'], pound: ['BRUTE SMASH... POLITELY!'], hug: ['BRUTE WANT HUG.'], grab: ['HUG TIME.'],
    bonk: ['...Wall won.'], hurt: ['Hiss!'], death: ['Pressure... dropping...'], idle: ['*hisses contentedly*', 'BRUTE ON BREAK.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e0a080', body: '#7a5a4a', body2: '#5a3a2a', legs: '#4a4a58', boots: '#2a2a30', torsoW: 34, torsoH: 26, headR: 9, rest: .3, noBackHand: false, handColor: '#8a8a96',
      weapon: (c, P) => { D.rrect(c, -2, -6, 18, 12, 3, '#8a8a96'); D.bar(c, 14, -4, 14, 4, '#5a5a66', 4); },
      back: (c, P, w, h) => { D.rrect(c, -w / 2 - 12, -h - 6, 16, h + 2, 5, '#a04a2a'); D.rrect(c, -w / 2 - 9, -h - 16, 7, 12, 2, '#3a3a44'); D.ell(c, -w / 2 - 4, -h * .45, 4, 4, '#ffc53d'); },
      torso: (c, P, w, h) => { D.thin(c, -w / 2 + 3, -h + 3, w / 2 - 3, -2, '#3a2a1a', 4); D.thin(c, w / 2 - 3, -h + 3, -w / 2 + 3, -2, '#3a2a1a', 4); },
      face: (c, P, x, y, r) => { D.bar(c, x - r, y - r * .25, x + r, y - r * .25, '#3a3440', 3); D.circ(c, x + r * .2, y - r * .25, 3.5, P.tele ? '#ff5a4a' : '#ffc53d'); D.circ(c, x + r * .85, y - r * .25, 3, P.tele ? '#ff5a4a' : '#ffc53d'); D.mouth(c, x + r * .5, y + r * .55, P, 5); } });
  },
});

// ---------------- urchin_gang ----------------
defineEnemy({
  id: 'urchin_gang', name: 'Street Urchin', age: 3, style: 'melee', sight: 420, engage: 40, ring: 110, flank: true, hitAndRun: true, scale: .72, fleeSpeed: 1.2,
  stats: { hp: 22, speed: 175, poise: 5, r: 11 }, headH: 50, lootMult: .4,
  attacks: [
    { id: 'pick', pose: 'thrust', reach: 36, arc: 1, range: [0, 40], windup: [.3, .5], active: .14, recover: .3, dmg: 3, poise: 4, lunge: 320, cd: 1.2, kind: 'blunt', bark: 'pick' },
    { id: 'pebble', type: 'shoot', pose: 'throw', range: [100, 300], windup: [.5, .7], active: .1, recover: .5, cd: 2.5, shots: 1, aimLine: false, token: false, proj: { speed: 300, dmg: 4, kind: 'blunt', look: 'pebble', deflectable: true, sfx: 'swing', muzzleFx: false } },
  ],
  onHitTarget(e, s, target) { if (!e.stolen) { const g = goldFor(e.level, .9); steal(e, s, target, g); } },
  whileFleeing: (e, s) => thiefEscape(e, s),
  tick(e) { if (e.stolen && e.state === 'flee') e.ai.fleeT = 99; },
  init(e) { e.cap = ['#5a4a3a', '#4a5a6a', '#6a3a3a'][Math.floor(rand() * 3)]; },
  barks: { alert: ['Oi! Nice pockets!', 'Spare a coin, guv? No? Taking it anyway!', 'Shiny gent! Get \'im!'], steal: ['Ta very much!', 'Pocket tax!', 'Cheers, guv!'], pick: ['Hup!'], flee: ['Scatter!', 'Leg it!'],
    broke: ['Skint?! Fancy outfit and skint?!'], death: ['Tell me mum...'], hurt: ['Ow, me ribs!'], idle: ['*whistles innocently*', 'Haven\'t pinched nuffin\'.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8b890', body: '#6a6a5a', body2: '#4a4a3a', legs: '#5a4a3a', boots: '#3a2a20', headR: 13, torsoW: 22, torsoH: 18, eyeR: 4.3, rest: .4, weapon: null,
      back: e.stolen ? (c, P, w, h) => { D.ell(c, -w / 2 - 3, -h * .5, 8, 9, '#c8a060'); c.fillStyle = '#ffc53d'; c.font = '900 10px Nunito'; c.fillText('g', -w / 2 - 6, -h * .45); } : null,
      torso: (c, P, w, h) => { D.circ(c, -3, -h * .4, 3, '#8a7a5a'); D.thin(c, -w / 2 + 2, -h + 2, -w / 2 + 6, -3, '#3a3a2a', 2); },
      face: (c, P, x, y, r) => { c.fillStyle = 'rgba(60,40,30,.3)'; c.beginPath(); c.arc(x + r * .1, y + r * .4, 3, 0, 6.3); c.fill(); D.arcLine(c, x + r * .45, y + r * .35, r * .35, .2, 2.6, '#1b1426', 2); },
      hat: (c, P, x, y, r) => { D.ell(c, x - r * .05, y - r * .75, r * 1.05, r * .55, e.cap); D.ell(c, x + r * .9, y - r * .55, r * .55, r * .2, e.cap); } });
  },
});
