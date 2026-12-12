// Age 4 — The Modern Era (Beta): cop (guard), mobster, riot_shield, drone.
import { defineEnemy, RED } from './ai.js';
import { W, frontalBlock, tickGuard } from './common.js';
import * as D from './draw.js';
import { G } from '../core/game.js';

const aviators = (c, P, x, y, r) => { if (P.dead || P.stag) return; D.rrect(c, x - r * .25, y - r * .45, r * .6, r * .45, 3, '#2a2a3a'); D.rrect(c, x + r * .45, y - r * .45, r * .55, r * .45, 3, '#2a2a3a'); D.thin(c, x + r * .35, y - r * .3, x + r * .45, y - r * .3, '#c8d0d8', 1.5); if (!D.S.flash) { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - r * .15, y - r * .38, 2, 2); } };

// ---------------- cop (guard) ----------------
defineEnemy({
  id: 'cop', name: 'Beat Cop', age: 4, style: 'ranged', keep: [180, 360], sight: 520, mag: 8, reload: 1.8, cover: true, strafe: .35, tags: ['guard', 'lawful'],
  stats: { hp: 85, speed: 118, poise: 26, r: 14, armor: .05 }, headH: 54,
  attacks: [
    { id: 'double', type: 'shoot', pose: 'aim', range: [60, 480], windup: [.55, .8], active: .2, recover: .45, cd: 1.1, shots: 2, interval: .18, spread: .06, proj: { speed: 520, dmg: 11 } },
    { id: 'aimed', type: 'shoot', pose: 'aim', range: [180, 520], windup: [.95, 1.15], aimTrack: 3, active: .1, recover: .5, cd: 3, shots: 1, proj: { speed: 620, dmg: 18, poise: 30, size: 1.2 }, bark: 'aimed' },
    { id: 'baton', pose: 'swing', reach: 48, arc: 1.7, range: [0, 52], windup: [.4, .65], active: .12, recover: .55, dmg: 12, kind: 'blunt', cd: 2, ammo: false, lunge: 160 },
  ],
  barks: { alert: ['Halt, shiny criminal!', 'Freeze! ...Do robots freeze?', 'We got a code chrome!', 'Hands where I can see em! All of em!'], aimed: ['Steady...', 'Got you in my sights, toaster.'],
    reload: ['Reloading! Cover me!', 'Shots fired! Mostly by me!', 'Requesting backup and a donut.'], hurt: ['Officer down-ish!', 'Ow! My pension!'], death: ['Two days... from retirement...'],
    idle: ['Quiet night. Too quiet. Normal amount of quiet.', 'This coffee is evidence now.'], kill: ['Suspect apprehended. Thoroughly.'], search: ['Suspect last seen... being shiny.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8b890', body: '#2a3a6a', body2: '#1a2448', legs: '#1a2448', boots: '#101018', rest: .6, weapon: W.cop_pistol,
      torso: (c, P, w, h) => { D.star(c, -4, -h * .7, 4, '#ffc53d', 6); D.bar(c, -w / 2 + 1, -4, w / 2 - 1, -4, '#101018', 3); D.thin(c, 3, -h + 3, 3, -5, '#101830', 1.5); },
      face: (c, P, x, y, r) => { aviators(c, P, x, y, r); D.mustache(c, x + r * .45, y + r * .45, '#4a2a18', .7); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .75, r * 1.05, r * .55, '#2a3a6a'); D.ell(c, x + r * .6, y - r * .5, r * .65, r * .18, '#101018'); D.star(c, x + r * .1, y - r * .95, 3.2, '#ffc53d', 6); } });
  },
});

// ---------------- mobster ----------------
defineEnemy({
  id: 'mobster', name: 'Mobster', age: 4, style: 'ranged', keep: [150, 300], sight: 480, mag: 24, reload: 2.3, strafe: .3, strafeSpeed: .55,
  stats: { hp: 80, speed: 100, poise: 30, r: 15 }, headH: 54, lootMult: 1.4,
  attacks: [
    { id: 'spray', type: 'shoot', pose: 'aim', range: [60, 420], windup: [.75, .95], active: 1, recover: .8, cd: 3.2, shots: 10, interval: .085, spread: .1, sweep: .9, aimTrack: 3, color: '#ff9a3a', bark: 'spray', recoil: 20, proj: { speed: 470, dmg: 6, poise: 6, knock: 40 } },
    { id: 'burst', type: 'shoot', pose: 'aim', range: [60, 420], windup: [.5, .7], active: .3, recover: .5, cd: 1.6, shots: 4, interval: .08, spread: .14, proj: { speed: 480, dmg: 7, poise: 7 } },
    { id: 'shove', pose: 'thrust', reach: 44, arc: 1.3, range: [0, 46], windup: [.45, .6], active: .12, recover: .5, dmg: 9, poise: 30, knock: 420, kind: 'blunt', cd: 2.5, ammo: false },
  ],
  barks: { alert: ['The boss sends his regards. And bullets.', 'Nice robot. Shame if somethin\' happened to it.', 'Hey! Tin man! You owe us protection money!'], spray: ['Rat-a-tat, pal!', 'Say goodnight!'],
    reload: ['Drum\'s empty! Gimme a sec!', 'Who loaded this thing, my nephew?'], hurt: ['My good suit!', 'Ey! Watch the pinstripes!'], death: ['Tell Ma... I was a florist...'], idle: ['Business is business.', 'Ya gonna eat that cannoli?'], kill: ['Fuggedaboutit.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8b890', body: '#3a3a44', body2: '#2a2a34', legs: '#3a3a44', boots: '#1a1a20', torsoW: 26, rest: .4, weapon: W.smg,
      torso: (c, P, w, h) => { c.save(); c.beginPath(); c.rect(-w / 2, -h, w, h); c.clip(); for (let i = -2; i < 4; i++) D.thin(c, -w / 2 + 3 + i * 6, -h, -w / 2 + 3 + i * 6, 0, '#5a5a66', 1); c.restore(); D.poly(c, [-3, -h + 1, 3, -h + 1, 2, -h * .3, 0, -h * .2, -2, -h * .3], '#c03030'); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .55, P, 5); if (!P.dead) { D.bar(c, x + r * .7, y + r * .55, x + r * 1.5, y + r * .45, '#8a5a3a', 3); if (!D.S.flash) { c.fillStyle = '#ff7a2a'; c.fillRect(x + r * 1.45, y + r * .35, 3, 3); } } },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .55, r * 1.45, r * .35, '#2a2a30'); D.rrect(c, x - r * .8, y - r * 1.35, r * 1.6, r * .85, [r * .5, r * .5, 2, 2], '#2a2a30'); D.bar(c, x - r * .8, y - r * .65, x + r * .8, y - r * .65, '#8a2a2a', 2.5); } });
  },
});

// ---------------- riot_shield ----------------
defineEnemy({
  id: 'riot_shield', name: 'Riot Officer', age: 4, style: 'melee', sight: 420, engage: 54, ring: 120, turn: 1.7, tags: ['lawful'], scale: 1.1, lootMult: 1.3,
  stats: { hp: 115, speed: 86, poise: 60, r: 16, armor: .1, knockResist: .7, mass: 4 }, headH: 56,
  beforeHit: (e, info, s) => frontalBlock(e, info, s, { arc: 1.35, guardMax: 110, breakStun: 2, downTime: 4.5 }),
  tick: (e, s, dt) => tickGuard(e, dt, { guardMax: 110, regen: 14 }),
  attacks: [
    { id: 'bash', pose: 'thrust', reach: 48, arc: 1.5, range: [0, 52], windup: [.45, .65], active: .14, recover: .6, dmg: 9, poise: 40, knock: 480, kind: 'blunt', lunge: 240, cd: 2, bark: 'bash' },
    { id: 'baton', pose: 'overhead', reach: 52, arc: 1.3, range: [0, 56], windup: [.6, 1], active: .14, recover: .8, dmg: 14, kind: 'blunt', lunge: 140, cd: 2.4 },
    { id: 'push', type: 'charge', pose: 'thrust', range: [110, 260], windup: [.8, 1], active: .6, recover: .9, dmg: 12, poise: 50, speed: 380, cd: 5, wallStun: 1.6, stopOnHit: true, preview: 230, bark: 'push' },
  ],
  barks: { alert: ['Shield wall! Of one!', 'Move along, citizen-thing!', 'Disperse! ...Just you. Disperse.'], block: ['Nope.', 'Shield says no.', 'Go around? That is cheating!'], guardbreak: ['My shield! It was rented!'],
    bash: ['BACK!'], push: ['PUSHING!'], hurt: ['Hey! From BEHIND?!'], death: ['Should have... turned around...'], idle: ['*taps shield*'], bonk: ['Wall. Also a shield. Respect.'] },
  draw(ctx, e, t, P) {
    const down = e.shieldDown > 0, bf = e.blockFlash > 0;
    D.human(ctx, P, { skin: '#e8b890', body: '#2a2a34', body2: '#1a1a22', legs: '#2a2a34', boots: '#101014', torsoW: 26, headR: 12, rest: -.9, weapon: W.baton,
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 3, -h + 3, w - 6, h * .55, 3, '#3a3a48'); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .6, P, 5); },
      hat: (c, P, x, y, r) => { D.ell(c, x - r * .05, y - r * .35, r * 1.15, r * 1.05, '#2a2a34'); c.save(); c.globalAlpha *= .55; D.rrect(c, x - r * .1, y - r * .6, r * 1.3, r * 1.15, 4, '#8ab0d0'); c.restore(); } ,
      offhand: down ? null : (c, P, w, h) => { const ox = w / 2 + 2; c.save(); c.globalAlpha *= .85; D.rrect(c, ox - 6, -h - 22, 12, h + 30, 4, bf ? '#ffffff' : '#a8c8e8'); c.restore(); D.rrect(c, ox - 5, -h * .5 - 4, 10, 7, 2, '#1b1426'); if (!D.S.flash) { c.fillStyle = '#fff'; c.font = '900 6px Nunito'; c.fillText('RIOT', ox - 6, -h * .5 + 1); } } });
  },
});

// ---------------- drone ----------------
defineEnemy({
  id: 'drone', name: 'Patrol Drone', age: 4, style: 'flyer', keep: [140, 300], sight: 500, fov: 3.2, flying: true, hover: 46, strafe: .8, strafeSpeed: .9, bleed: 'sparks', deathFx: 'explosion', tags: ['lawful'],
  stats: { hp: 42, speed: 150, poise: 12, r: 13, resist: { laser: 1.3 }, mass: .8 }, headH: 26, height: 30, lootMult: .9, resChance: .3,
  attacks: [
    { id: 'pew', type: 'shoot', pose: 'aim', range: [60, 420], windup: [.6, .8], active: .3, recover: .6, cd: 2.3, shots: 3, interval: .13, spread: .08, proj: { speed: 440, dmg: 5, color: '#7ad0ff', sfx: 'laser', look: 'laser', kind: 'laser', glow: '#5ab0ff' } },
    { id: 'zap', type: 'slam', pose: 'slam', reach: 56, off: 0, range: [0, 60], windup: [.7, .9], active: .1, recover: .7, dmg: 10, poise: 20, knock: 320, kind: 'laser', cd: 4, begin: (e, s) => G.fx('sparks', s, e.x, e.y - 40, { n: 14, color: '#7ad0ff' }) },
  ],
  barks: { alert: ['PLEASE REMAIN STILL FOR YOUR CITATION.', 'SUSPECT IS... SPARKLY.', 'WEE-OOO.'], hurt: ['BZZT.', 'RUDE.'], death: ['*sad propeller noises*'], idle: ['*hums*', 'PATROLLING. PATROLLING.'], kill: ['CITATION ISSUED.'] },
  draw(ctx, e, t, P) {
    const y = -2 + P.bob, tilt = P.mv * .2 * (P.walk > 0 ? 1 : .8);
    ctx.save(); ctx.rotate(tilt);
    for (const sx of [-15, 15]) { D.bar(ctx, 0, y, sx, y - 6, '#4a4a58', 3); const sp = Math.sin(t * 60 + sx) * 9; D.ell(ctx, sx, y - 9, Math.abs(sp) + 2, 2.5, '#c8d0dc'); }
    D.rrect(ctx, -12, y - 8, 24, 15, 7, '#e8eef4'); D.rrect(ctx, -12, y + 1, 24, 6, 3, '#2a3a6a');
    D.circ(ctx, 6, y - 1, 5.5, '#1b1426'); D.circ(ctx, 7, y - 1, 3, P.tele ? '#ff3a5a' : '#7ad0ff', true);
    const blink = Math.sin(t * 12) > 0; D.circ(ctx, -4, y - 11, 3, blink ? '#e0364c' : '#5a1a2a'); D.circ(ctx, 2, y - 11, 3, blink ? '#2a3a8a' : '#5ab0ff');
    if (P.stag) D.stars(ctx, 0, y - 22, t, 2, 10);
    ctx.restore();
  },
});
