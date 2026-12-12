// Age 5 — The Space Race: security_bot (guard), rival_agent, jetpack_trooper, sentry_turret.
import { defineEnemy, RED } from './ai.js';
import { W } from './common.js';
import * as D from './draw.js';
import { G } from '../core/game.js';
import { rand } from '../core/math.js';

// ---------------- security_bot (guard) ----------------
defineEnemy({
  id: 'security_bot', name: 'SecuriBot 3000', age: 5, style: 'ranged', keep: [170, 340], sight: 540, fov: 1.6, tags: ['guard', 'lawful'], bleed: 'sparks', deathFx: 'explosion', strafe: .3,
  stats: { hp: 125, speed: 96, poise: 45, r: 15, armor: .2, resist: { laser: .6, bullet: .8, blunt: 1.2 }, mass: 3 }, headH: 54,
  attacks: [
    { id: 'beam', type: 'beam', pose: 'aim', range: [60, 560], windup: [.9, 1.15], lock: .35, aimTrack: 3, active: .35, recover: .7, cd: 3, dmg: 20, poise: 35, width: 7, reach: 640, beamColor: '#ff3a5a', bark: 'beam' },
    { id: 'bolts', type: 'shoot', pose: 'aim', range: [60, 480], windup: [.55, .75], active: .35, recover: .5, cd: 1.8, shots: 3, interval: .15, spread: .08, proj: { speed: 560, dmg: 9, look: 'laser', kind: 'laser', glow: '#ff3a5a', sfx: 'laser' } },
    { id: 'prod', pose: 'thrust', reach: 48, arc: 1, range: [0, 52], windup: [.45, .6], active: .14, recover: .55, dmg: 12, poise: 40, kind: 'laser', lunge: 180, cd: 2.4, begin: (e, s) => G.fx('sparks', s, e.x + Math.cos(e.face) * 40, e.y + Math.sin(e.face) * 40 - 20, { n: 10, color: '#7ad0ff' }) },
  ],
  barks: { alert: ['HALT. SHINY CRIMINAL DETECTED.', 'YOU HAVE BEEN FLAGGED FOR REVIEW.', 'Hey, you are an AI too! ...TARGETING ANYWAY.'], beam: ['CHARGING COMPLIANCE RAY.', 'PLEASE HOLD STILL FOR LASER.'],
    hurt: ['WARRANTY VOIDED.', 'OUCH.EXE'], death: ['TELL MY FIRMWARE... I LOVED IT.', 'SHUTTING DOWN. FINALLY.'], idle: ['BEEP. ALL CLEAR. PROBABLY.', 'DID SOMEONE SAY OVERTIME?'], kill: ['THREAT RESOLVED. HAVE A NICE DAY.'], search: ['SCANNING... SCANNING... BORED.'] },
  draw(ctx, e, t, P) {
    const b = P.bob, hov = Math.sin(t * 5) * 1.5;
    D.ell(ctx, 0, -3, 9, 3, '#7ad0ff', 0, true);
    ctx.save(); ctx.translate(0, -6 + hov);
    const lean = P.pose === 'strike' ? .1 : P.pose === 'stagger' ? Math.sin(t * 12) * .25 : 0; ctx.rotate(lean);
    D.circ(ctx, -11, -24, 4.5, '#c8d0dc');
    D.ell(ctx, 0, -22, 15, 19, '#eef2f6'); D.ell(ctx, 0, -12, 12, 7, '#c8d0dc', 0, true);
    D.rrect(ctx, -2, -38, 17, 10, 5, '#1b1426');
    const eye = P.dead ? '#3a3a44' : P.tele ? '#ff2a4a' : P.stag ? '#ffc53d' : '#ff5a6e'; const ex = 6 + P.aim * 1.5;
    D.rrect(ctx, ex - 4, -35.5, 8, 5, 2, eye, true);
    D.bar(ctx, -3, -44, -3, -50, '#8a94a0', 2); D.circ(ctx, -3, -51, 2.5, Math.sin(t * 6) > 0 ? '#ff3a5a' : '#5a1a2a');
    D.rrect(ctx, -10, -24, 10, 6, 2, '#ffc53d'); if (!D.S.flash) { ctx.fillStyle = '#1b1426'; ctx.font = '900 5px Nunito'; ctx.fillText('SEC', -9, -19.5); }
    const ap = D.armPose(P, .4); const hx = 9 + Math.cos(ap.a) * (8 + ap.ext), hy = -22 + Math.sin(ap.a) * 8;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(ap.a); W.laser_gun(ctx, P); ctx.restore(); D.circ(ctx, hx, hy, 4.5, '#c8d0dc');
    ctx.restore();
  },
});

// ---------------- rival_agent ----------------
defineEnemy({
  id: 'rival_agent', name: 'Rival Corp Agent', age: 5, style: 'ranged', keep: [170, 320], sight: 560, mag: 12, reload: 1.5, cover: true, strafe: .6, strafeSpeed: .9, persist: 6,
  dodge: { chance: .75, cd: 1.8, speed: 460, afterHit: .55 },
  stats: { hp: 85, speed: 135, poise: 24, r: 14 }, headH: 54, lootMult: 1.5, resChance: .45,
  tick(e, s, dt) { // rolls away from incoming player shots
    if (e.ai.dodgeCd > 0 || !e.engaged || e.atk || e.staggerT > 0 || e.dodgeT > 0) return;
    for (const p of s.entities) if (p.team === 'player' && p.speed && p.angle != null && !p.dead && p !== s.player) { const dx = e.x - p.x, dy = e.y - p.y, d2 = dx * dx + dy * dy; if (d2 < 170 * 170 && (dx * Math.cos(p.angle) + dy * Math.sin(p.angle)) > 0 && rand() < .5) { e.doDodge(s, p); return; } }
  },
  attacks: [
    { id: 'burst', type: 'shoot', pose: 'aim', range: [60, 480], windup: [.5, .7], active: .3, recover: .4, cd: 1.3, shots: 3, interval: .1, spread: .07, proj: { speed: 580, dmg: 9, look: 'laser', kind: 'laser', glow: '#ffd23a', sfx: 'laser' } },
    { id: 'grenade', type: 'lob', pose: 'throw', range: [120, 420], windup: [.6, .8], active: .1, recover: .6, cd: 6, dmg: 22, blast: 72, bark: 'grenade' },
    { id: 'chop', pose: 'swing', reach: 44, arc: 1.6, range: [0, 48], windup: [.3, .5], active: .1, recover: .4, dmg: 12, kind: 'blunt', cd: 2, ammo: false, chain: 'chop2', chainP: .6 },
    { id: 'chop2', pose: 'thrust', reach: 46, arc: 1, range: [0, 0], windup: [.2, .45], active: .12, recover: .6, dmg: 12, poise: 35, knock: 380, kind: 'blunt', cd: 1, weight: 0, ammo: false },
  ],
  barks: { alert: ['Our CEO sends his... quarterly regards.', 'Nothing personal. Strictly shareholder value.', 'Target acquired. Synergy pending.'], grenade: ['Disrupting the market!', 'Catch this pivot!'], dodge: ['Agile methodology!', 'Pivoting!'],
    reload: ['Restructuring my ammunition.'], hurt: ['That will be in my performance review!'], death: ['I... was promised... stock options...'], idle: ['*adjusts earpiece*', 'Yes sir. No sir. Synergy, sir.'], kill: ['Acquisition complete.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c8a0', body: '#1a1a24', body2: '#101018', legs: '#1a1a24', boots: '#08080c', rest: .5, weapon: W.blaster,
      torso: (c, P, w, h) => { D.poly(c, [-4, -h + 1, 4, -h + 1, 0, -h * .45], '#f4f4f4'); D.poly(c, [-1.5, -h + 3, 1.5, -h + 3, 1, -h * .5, -1, -h * .5], '#3a8ab8'); D.circ(c, -w / 2 + 5, -h * .7, 2, '#ffc53d'); },
      face: (c, P, x, y, r) => { aviat(c, P, x, y, r); D.thin(c, x + r * .3, y + r * .65, x + r * .8, y + r * .6, '#1b1426', 1.8); D.thin(c, x - r * .95, y, x - r * .95, y + r * .9, '#1b1426', 1.2); },
      hat: (c, P, x, y, r) => { D.poly(c, [x - r * 1.05, y + r * .2, x - r * .95, y - r * .7, x - r * .2, y - r * 1.1, x + r * .9, y - r * .85, x + r * 1.1, y - r * .55, x + r * .2, y - r * .7, x - r * .5, y - r * .35, x - r * .6, y + r * .3], '#2a1a10'); } });
  },
});
function aviat(c, P, x, y, r) { if (P.dead) return; D.rrect(c, x - r * .3, y - r * .45, r * 1.4, r * .42, 2, '#101018'); if (!D.S.flash) { c.fillStyle = 'rgba(120,200,255,.6)'; c.fillRect(x - r * .15, y - r * .38, 4, 1.5); } }

// ---------------- jetpack_trooper ----------------
defineEnemy({
  id: 'jetpack_trooper', name: 'Jetpack Trooper', age: 5, style: 'flyer', keep: [150, 320], sight: 560, fov: 2.4, flying: true, hover: 52, strafe: 1.1, strafeSpeed: 1, mag: 18, reload: 1.6,
  stats: { hp: 72, speed: 170, poise: 18, r: 14 }, headH: 54, lootMult: 1.3,
  tick(e, s, dt) { if (rand() < dt * 30 && !e.dead) s.particles.push({ x: e.x - Math.cos(e.face) * 8, y: e.y, z: e.z + 10, vx: (rand() - .5) * 30, vy: 10, vz: -80, gz: 0, life: .3, max: .3, size: 7, color: rand() < .5 ? '#ff8a2a' : '#ffd23a' }); },
  attacks: [
    { id: 'strafe', type: 'shoot', pose: 'aim', range: [60, 460], windup: [.55, .75], active: .6, recover: .5, cd: 2, shots: 6, interval: .1, spread: .1, sweep: .5, proj: { speed: 500, dmg: 7, look: 'laser', kind: 'laser', glow: '#7af0a0', sfx: 'laser' } },
    { id: 'rocket', type: 'shoot', pose: 'aim', range: [140, 520], windup: [.9, 1.1], active: .1, recover: .8, cd: 5, shots: 1, color: RED, bark: 'rocket', ammo: false, proj: { speed: 300, dmg: 6, r: 7, look: 'fireball', size: 1, deflectable: true, explode: { r: 70, dmg: 22 }, sfx: 'gunshot_heavy' } },
    { id: 'stomp', type: 'slam', pose: 'slam', reach: 70, off: 0, range: [0, 80], windup: [.9, 1.1], active: .1, recover: 1, dmg: 18, poise: 50, knock: 380, cd: 5, unblockable: true, ammo: false, bark: 'stomp',
      wind: e => { e.targetZ = 100; }, begin: e => { e.targetZ = 0; e.z = 4; }, end: e => { e.targetZ = null; }, cancel: e => { e.targetZ = null; } },
  ],
  barks: { alert: ['Tally-ho! I think!', 'Airborne and angry!', 'Look ma, no ground!'], rocket: ['Rocket out!', 'FORE!'], stomp: ['INCOMING BOOTS!'], reload: ['Swapping cells!'],
    hurt: ['My fuel line!'], death: ['Mayday... mayday... may... bah.'], idle: ['*jetpack sputters*'], kill: ['Air superiority!'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8b890', body: '#e8e8f0', body2: '#3a8a5a', legs: '#c8c8d0', boots: '#3a3a44', rest: .5, weapon: W.blaster,
      back: (c, P, w, h) => { D.rrect(c, -w / 2 - 9, -h - 2, 11, h, 4, '#8a94a0'); D.rrect(c, -w / 2 - 8, -4, 9, 5, 2, '#3a3a44'); const f = 6 + Math.sin(t * 40) * 3; D.poly(c, [-w / 2 - 7, 1, -w / 2 - 3.5, 1 + f + 6, -w / 2, 1], '#ff8a2a'); },
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 4, -h + 4, 8, 6, 2, '#3a8a5a'); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .6, P, 5); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .3, r * 1.15, r * 1.05, '#e8e8f0'); c.save(); c.globalAlpha *= .7; D.rrect(c, x - r * .1, y - r * .65, r * 1.3, r * .75, 4, '#5ad0a0'); c.restore(); D.poly(c, [x - r * .6, y - r * 1.2, x - r * 1.4, y - r * 1.9, x - r * .1, y - r * 1.25], '#3a8a5a'); } });
  },
});

// ---------------- sentry_turret ----------------
defineEnemy({
  id: 'sentry_turret', name: 'Sentry Turret', age: 5, style: 'ranged', static: true, sight: 520, fov: 3.2, turn: 1.6, bleed: 'sparks', deathFx: 'explosion', noLeash: true, tags: ['lawful'],
  stats: { hp: 150, speed: 0, poise: 999, r: 17, armor: .3, resist: { bullet: .7, laser: .7, blunt: 1.3, explosion: 1.4 }, mass: Infinity, knockResist: 1 }, headH: 46, lootMult: 1.4, resChance: .5,
  attacks: [
    { id: 'sweep', type: 'beam', pose: 'aim', range: [0, 520], windup: [1, 1.2], lock: .2, aimTrack: 1.6, active: 1.8, recover: 1.2, cd: 3.5, dmg: 10, poise: 10, width: 6, reach: 560, rehit: .45, sweep: 1.1, beamColor: '#ff5a2a', bark: 'sweep',
      sweepOff: .9, wind: (e, s, A) => { A.data.dir = Math.random() < .5 ? 1 : -1; }, begin: (e, s, A) => { e.aimA -= A.data.dir * .9; }, track: 1.6 },
    { id: 'pulse', type: 'shoot', pose: 'aim', range: [0, 500], windup: [.6, .8], active: .4, recover: .6, cd: 2, shots: 3, interval: .14, spread: .05, proj: { speed: 520, dmg: 8, look: 'laser', kind: 'laser', glow: '#ff5a2a', sfx: 'laser' } },
  ],
  barks: { alert: ['TARGET ACQUIRED.', 'HELLO, FRIEND. GOODBYE, FRIEND.', 'SWEEPING MODE: ENGAGED.'], sweep: ['SWEEEEPING.'], hurt: ['CRITICAL. ISH.'], death: ['I DID NOT HATE YOU.'], idle: ['...', 'Is anyone there?'] },
  draw(ctx, e, t, P) {
    for (const lx of [-14, 0, 14]) D.bar(ctx, 0, -12, lx, 0, '#5a5a66', 4);
    D.rrect(ctx, -7, -20, 14, 10, 3, '#3a3a44');
    ctx.save(); ctx.translate(0, -28);
    const a = P.aim; ctx.rotate(P.pose === 'stagger' ? Math.sin(t * 15) * .3 : a * .5);
    D.ell(ctx, 0, 0, 15, 12, '#e8ecf0'); D.rrect(ctx, 4, -4, 18, 8, 3, '#8a94a0');
    D.circ(ctx, 4, -1, 5.5, '#1b1426'); const glow = P.tele || P.pose === 'strike' ? '#ff3a2a' : '#ff9a5a'; D.circ(ctx, 4.5, -1, 3, glow, true);
    D.bar(ctx, -10, -9, 6, -9, '#ffc53d', 2.5);
    ctx.restore();
  },
});
