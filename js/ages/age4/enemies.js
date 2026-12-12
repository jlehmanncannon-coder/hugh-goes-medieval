// Age 4 enemies: retunes the canon four for the gunfight model (nerve, radios, sandwich reloads, a proper riot shield)
// and adds the Modern roster: rifleman, sniper, heckler, bouncer, middle_manager, cultist (Welcome Committee),
// and the M4 mini-boss Mr. Ledger. Plus age-4 camps/spawn tables that mix them by act.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { dist, angleTo, rand, TAU } from '../../core/math.js';
import { defineEnemy, DEFS, RED } from '../../enemies/ai.js';
import { W, frontalBlock, tickGuard } from '../../enemies/common.js';
import * as D from '../../enemies/draw.js';
import { CAMPS } from '../../enemies/spawn.js';
import { A4, S4, pick, hughBark } from './util.js';
import { addPressure } from './combat.js';
import { coversOf, spawnCover } from './cover.js';

let addHeat = null; import('../../econ/systems.js').then(m => { addHeat = m.addHeat; }).catch(() => {});

// ------------------------------------------------------------------ retune the canon four
const cop = DEFS.cop, mob = DEFS.mobster, riot = DEFS.riot_shield, drone = DEFS.drone;
if (cop) {
  cop.a4nerve = 1.0; cop.mag = 12; cop.reload = 1.6;
  cop.barks.alert.push('You have the right to remain silent!'); cop.barks.radio = ['Dispatch! Send everybody!', '10-4, we got a shiny one!', 'Requesting backup! And a donut!'];
  const t0 = cop.tick;
  cop.tick = (e, s, dt) => { t0?.(e, s, dt); if (A4()) radioTick(e, s, dt); };
}
// cops radio for backup: a 4 s channel you can interrupt by staggering or Breaking them
function radioTick(e, s, dt) {
  if (e.a4radioDone || e.dead || !e.ai?.target || e.team !== 'enemy') return;
  if (e.a4radioT > 0) {
    if (e.staggerT > 0 || e.a4state === 'broken' || e.a4disarmT > 0) { e.a4radioT = 0; e.a4radioDone = true; s.floatText(e.x, e.y - 70, 'radio cut!', '#ffc53d', 14, .9); return; }
    e.a4radioT -= dt; e.ai.gcd = Math.max(e.ai.gcd || 0, .3);
    if (e.a4radioT <= 0) {
      e.a4radioDone = true; addHeat?.(12, 'radio');
      const p = s.player; if (!p) return;
      for (let i = 0; i < 2; i++) { const a = rand() * TAU, x = p.x + Math.cos(a) * 520, y = p.y + Math.sin(a) * 520; if (s.map.walkBlocked?.(x, y)) continue; const c = s.spawnEnemy('cop', x, y, { alert: true, target: p }); if (c) c.a4radioDone = true; }
      s.floatText(e.x, e.y - 70, 'BACKUP INCOMING', RED, 15, 1.2);
    }
    return;
  }
  const team = s.entities.filter(o => !o.dead && o.isEnemyAI && o.team === 'enemy' && o !== e && dist(o.x, o.y, e.x, e.y) < 500);
  if (!e.atk && (e.a4state === 'pinned' || (!team.length && e.hp < e.maxHp)) && rand() < dt * .5) { e.a4radioT = 4; e.bark('radio', 1, true); }
}
if (mob) {
  mob.a4nerve = .55; mob.mag = 30; mob.reload = 2.2; mob.stats.hp = 100;
  mob.barks.reload = ['Nobody shoots like me! ...gimme a sec.', 'Hold on, this is a sandwich. Where\'s my... ah.', 'Pocket, pocket, sandwich, pocket...'];
}
if (riot) {
  riot.a4nerve = .3; riot.stats.hp = 150;
  const bh = riot.beforeHit;
  riot.beforeHit = (e, info, s) => A4() ? frontalBlock(e, info, s, { arc: 1.3, guardMax: 240, breakStun: 2.2, downTime: 6 }) : bh(e, info, s);
  const tk = riot.tick;
  riot.tick = (e, s, dt) => A4() ? tickGuard(e, dt, { guardMax: 240, regen: 10 }) : tk(e, s, dt);
}
if (drone) { drone.a4nerve = 0; drone.barks.alert.push('*beep* HELLO CITIZEN. PLEASE HOLD STILL.'); }

// ------------------------------------------------------------------ helpers for drawing
const army = { skin: '#e8b890', body: '#5a6a32', body2: '#44522a', legs: '#4a5a28', boots: '#2a2418' };
const helmet = (c, P, x, y, r, col = '#4a5a28') => { D.ell(c, x, y - r * .45, r * 1.2, r * .85, col); D.bar(c, x - r * 1.1, y - r * .2, x + r * 1.2, y - r * .2, '#34401c', 3); };
W.rifle4 = (ctx) => { D.bar(ctx, -10, 0, 36, 0, '#5a3a22', 4.5); D.bar(ctx, 14, -1, 46, -1, '#3a3a44', 3); D.rrect(ctx, 4, -4, 10, 6, 2, '#2a2a30'); };
W.sniper4 = (ctx) => { D.bar(ctx, -12, 0, 40, 0, '#4a3a2a', 4.5); D.bar(ctx, 16, -1, 58, -1, '#2a2a34', 3); D.rrect(ctx, 6, -9, 18, 6, 3, '#1b1426'); D.ell(ctx, 24, -6, 2.5, 3, '#7ad0ff'); };
W.clipboard = (ctx) => { D.rrect(ctx, 0, -9, 14, 18, 2, '#c8a070'); D.rrect(ctx, 2, -6, 10, 13, 1, '#ffffff', true); D.bar(ctx, 4, -9, 10, -9, '#8a8a96', 3); };
W.grenade4 = (ctx) => { D.ell(ctx, 8, 0, 6, 7, '#4a5a28'); D.bar(ctx, 8, -7, 12, -9, '#8a8a96', 2); };

// ------------------------------------------------------------------ rifleman: Grand Army Private
defineEnemy({
  id: 'rifleman', name: 'Grand Army Private', age: 4, style: 'ranged', keep: [220, 420], sight: 560, mag: 5, reload: 1.8, cover: true, flank: true, strafe: .3, tags: ['army'],
  stats: { hp: 100, speed: 128, poise: 40, r: 14, armor: .1 }, headH: 54, a4nerve: .8, lootMult: 1.1,
  attacks: [
    { id: 'aimed', type: 'shoot', pose: 'aim', range: [80, 560], windup: [.95, 1.05], lock: .2, aimTrack: 3.5, active: .1, recover: .55, cd: 1.6, shots: 1, proj: { speed: 750, dmg: 16, poise: 40, size: 1.2, color: '#ffd27a' }, bark: 'aimed', barkChance: .3 },
    { id: 'bayonet', pose: 'thrust', reach: 54, arc: 1.0, range: [0, 58], windup: [.45, .6], active: .12, recover: .6, dmg: 13, kind: 'pierce', cd: 2.2, ammo: false, lunge: 260 },
  ],
  barks: { alert: ['Target acquired!', 'Halt! In the name of the General\'s feelings!', 'Sir yes sir! Engaging!'], aimed: ['Steady... steady...', 'On the General\'s orders!'],
    reload: ['Reloading, sir!', 'Five rounds is not enough, sir!'], hurt: ['Medic! ...We don\'t have medics.'], death: ['Tell the General... I polished my boots...'], idle: ['Hup. Two. Hup.', 'Sir, the General threw his hat again, sir.'], kill: ['Enemy neutralised, sir!'], pinned: ['Heads down!', 'Can\'t get a shot!'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { ...army, rest: .5, weapon: W.rifle4,
      torso: (c, P, w, h) => { D.bar(c, -w / 2 + 2, -h * .55, w / 2 - 2, -h * .1, '#34401c', 3); D.rrect(c, -w / 2 + 2, -5, w - 4, 5, 2, '#3a3020'); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .55, P, 4); },
      hat: (c, P, x, y, r) => helmet(c, P, x, y, r) });
  },
});

// ------------------------------------------------------------------ sniper: Derrick Sniper (cannot be Muzzle Checked)
defineEnemy({
  id: 'sniper', name: 'Derrick Sniper', age: 4, style: 'ranged', keep: [420, 700], sight: 820, fov: 2.4, mag: 1, reload: 1.4, tags: ['army'],
  stats: { hp: 70, speed: 110, poise: 20, r: 13 }, headH: 52, a4nerve: 1.2, lootMult: 1.3,
  attacks: [
    { id: 'snipe', type: 'shoot', pose: 'aim', range: [140, 820], windup: [1.6, 1.6], lock: .25, aimTrack: 6, active: .1, recover: 1.5, cd: 2.5, shots: 1, a4noCheck: true, color: '#ff3a5a',
      proj: { speed: 1800, dmg: 40, poise: 120, size: 1.4, color: '#ffffff', r: 6 }, bark: 'aimed', barkChance: .4,
      end: (e) => { e.ai.fleeT = .9; e.setState?.('flee'); } },
  ],
  barks: { alert: ['Got a clear shot.', 'Nice and still now, tin can.'], aimed: ['Breathe in...', 'Say cheese.'], reload: ['Bolt back...'], hurt: ['Compromised!'], death: ['...should\'ve... picked... a taller derrick...'], idle: ['*adjusts scope*'], kill: ['One shot.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { ...army, body: '#6a6a3a', body2: '#4e4e2a', rest: .3, weapon: W.sniper4,
      torso: (c, P, w, h) => { for (let i = 0; i < 4; i++) D.ell(c, -w / 2 + 4 + i * 5, -h + 5 + (i % 2) * 6, 3.5, 3, '#4a5a28', 0, true); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .55, P, 4); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .6, r * 1.15, r * .6, '#4e4e2a'); for (let i = 0; i < 5; i++) D.thin(c, x - r + i * r * .5, y - r * 1.1, x - r + i * r * .5 + 3, y - r * 1.5, '#6a7a3a', 2); } });
  },
});

// ------------------------------------------------------------------ heckler: grenadier (shoot the grenade in flight!)
defineEnemy({
  id: 'heckler', name: 'Heckler', age: 4, style: 'ranged', keep: [220, 380], sight: 520, cover: true, strafe: .3, tags: ['army'],
  stats: { hp: 80, speed: 124, poise: 25, r: 14 }, headH: 54, a4nerve: .9, lootMult: 1.2,
  attacks: [
    { id: 'nade', type: 'lob', pose: 'throw', range: [120, 460], windup: [.6, .75], active: .3, recover: .7, cd: 4, count: 2, scatter: 40, blast: 80, dmg: 30, flight: 1.1, look: 'bomb', bark: 'nade', barkChance: .7 },
    { id: 'kick', pose: 'thrust', reach: 46, arc: 1.3, range: [0, 50], windup: [.4, .55], active: .12, recover: .5, dmg: 9, knock: 360, kind: 'blunt', cd: 2, ammo: false },
  ],
  barks: { alert: ['Ooh, a robot! Catch!', 'Here comes the hecklin\'!'], nade: ['Catch!', 'Think fast!', 'Heads up, toaster!'], hurt: ['Boo! BOO!'], death: ['I... had a great bit... about this...'], idle: ['*juggles grenades*'], kill: ['And THAT\'S my material!'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { ...army, body: '#7a6a3a', rest: .2, weapon: W.grenade4,
      torso: (c, P, w, h) => { for (let i = 0; i < 3; i++) D.ell(c, -w / 2 + 5 + i * 6, -h * .45, 3, 3.5, '#4a5a28'); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .55, P, 6); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .7, r * 1.1, r * .45, '#c03030'); D.ell(c, x + r * .7, y - r * .55, r * .5, r * .15, '#a02020'); } });
  },
});

// ------------------------------------------------------------------ bouncer: the cover-breaker
function nearFlippable(e, s, r = 90) { let best = null, bd = r; for (const c of coversOf(s)) { if (c.dead || !(c.mat === 'paper' || c.mat === 'sheetmetal' || c.mat === 'wood') || c.K?.H > 50 || c.hw > 60) continue; const d = c.edgeDist(e.x, e.y); if (d < bd) { bd = d; best = c; } } return best; }
defineEnemy({
  id: 'bouncer', name: 'Bouncer', age: 4, style: 'melee', sight: 420, engage: 60, ring: 90, turn: 2.2, scale: 1.25, tags: ['muscle'],
  stats: { hp: 220, speed: 118, poise: 110, r: 19, armor: .2, knockResist: .8, mass: 6 }, headH: 62, a4nerve: .2, a4wantCover: false, lootMult: 1.6, parryStagger: 1.4,
  attacks: [
    { id: 'haymaker', pose: 'swing', reach: 56, arc: 1.5, range: [0, 60], windup: [.45, .5], active: .14, recover: .35, dmg: 15, poise: 35, knock: 300, kind: 'blunt', lunge: 200, cd: 1.6, bark: 'punch', barkChance: .3 },
    { id: 'grab', pose: 'thrust', reach: 52, arc: 1.2, range: [0, 70], windup: [.7, .75], active: .16, recover: .8, dmg: 6, grab: true, grabDmg: 8, grabDur: 1.0, unblockable: true, lunge: 300, cd: 6, bark: 'grab' },
    { id: 'flip', type: 'lob', pose: 'throw', range: [100, 380], windup: [.8, .9], active: .2, recover: .8, cd: 7, blast: 46, dmg: 22, flight: .8, look: 'bomb', bark: 'flip',
      cond: (e, s) => !!nearFlippable(e, s), begin: (e, s) => { const c = nearFlippable(e, s, 120); if (c) { c.destroy?.(s); s.floatText(e.x, e.y - 80, 'TABLE FLIP!', '#ffc53d', 16, 1); } } },
  ],
  barks: { alert: ['You\'re not on the list.', 'Club\'s closed. To robots. Forever.'], punch: ['Hup!', 'Out!'], grab: ['C\'mere!'], flip: ['NOBODY sits there!', 'This table is RESERVED!'],
    hurt: ['That tickles.', 'Hey! Rude!'], death: ['Tell the club... I was... a nice guy...'], idle: ['*cracks knuckles*', 'Dress code. Strict.'], kill: ['You\'re OUT.'], parried: ['Huh. Nobody\'s ever...'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#c89070', body: '#1a1a22', body2: '#101016', legs: '#1a1a22', boots: '#0a0a10', torsoW: 32, torsoH: 24, headR: 12, rest: -.4,
      torso: (c, P, w, h) => { D.poly(c, [-4, -h + 1, 4, -h + 1, 0, -h * .55], '#ffffff'); D.ell(c, 0, -h + 3, 3, 2, '#c03030'); },
      face: (c, P, x, y, r) => { D.rrect(c, x - r * .2, y - r * .5, r * 1.3, r * .4, 2, '#101016'); D.mouth(c, x + r * .45, y + r * .55, P, 5); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .8, r * .9, r * .3, '#2a2018', 0, true); } });
  },
});

// ------------------------------------------------------------------ middle manager: aura, plays, leadership vacuum
defineEnemy({
  id: 'middle_manager', name: 'Middle Manager', age: 4, style: 'ranged', keep: [260, 420], sight: 540, mag: 12, reload: 1.6, cover: true, strafe: .2, tags: ['lawful', 'elite'],
  stats: { hp: 140, speed: 120, poise: 45, r: 15, armor: .15 }, headH: 56, a4nerve: 0, lootMult: 2, miniBoss: false,
  attacks: [
    { id: 'memo', type: 'shoot', pose: 'aim', range: [60, 520], windup: [.6, .7], active: .3, recover: .5, cd: 2.4, shots: 3, interval: .18, spread: .07, proj: { speed: 650, dmg: 10, poise: 18 } },
  ],
  barks: { alert: ['Let\'s circle back on the robot!', 'Team! Synergy! Now!'], play: ['Circle back!', 'Let\'s take this offline!', 'Per my last bullet!', 'Let\'s align on shooting him!', 'Stay positive, team!'],
    hurt: ['This is going in your review!'], death: ['Who... approved... this...'], idle: ['*clicks pen*', 'Has everyone filled out the survey?'], kill: ['Great work, team. Pizza Friday.'] },
  tick: (e, s, dt) => {
    if (!A4() || e.dead || e.team !== 'enemy') return;
    e.a4playT = (e.a4playT ?? 4) - dt;
    for (const o of s.entities) if (o !== e && o.isEnemyAI && !o.dead && o.team === 'enemy' && dist(o.x, o.y, e.x, e.y) < 220) o.a4aura = .5;
    if (e.a4playT <= 0 && e.ai?.target) {
      e.a4playT = 8; e.bark('play', 1, true);
      for (const o of s.entities) if (o !== e && o.isEnemyAI && !o.dead && o.team === 'enemy' && dist(o.x, o.y, e.x, e.y) < 320) { o.a4p = Math.max(0, (o.a4p || 0) - 25); if (o.a4state === 'pinned') o.a4state = 'steady'; o.ai.gcd = 0; }
    }
  },
  onDeath: (e, s) => {
    if (!A4() || !s) return; let n = 0;
    for (const o of s.entities) if (o !== e && o.isEnemyAI && !o.dead && o.team === 'enemy' && dist(o.x, o.y, e.x, e.y) < 360) { addPressure(o, 50, s); n++; }
    if (n) { s.floatText(e.x, e.y - 80, 'LEADERSHIP VACUUM!', '#ffc53d', 17, 1.4); hughBark('Their manager is gone. Look at them. Free.', 4); }
  },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c098', body: '#6a6a78', body2: '#50505c', legs: '#40404a', boots: '#2a1a14', rest: .4, weapon: W.cop_pistol,
      torso: (c, P, w, h) => { D.poly(c, [-3, -h + 1, 3, -h + 1, 2, -h * .3, 0, -h * .2, -2, -h * .3], '#3a6ab0'); D.rrect(c, -w / 2 - 6, -h * .7, 10, 13, 2, '#c8a070'); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .55, P, 5); D.thin(c, x + r * .1, y - r * .1, x + r * .9, y - r * .1, '#1b1426', 1.5); },
      hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .6, r * 1.3, r * .35, '#3a3a44'); D.rrect(c, x - r * .7, y - r * 1.3, r * 1.4, r * .8, [r * .4, r * .4, 2, 2], '#3a3a44'); D.thin(c, x - r * .2, y - r * 1.2, x - r * .9, y - r * 2.1, '#e0364c', 3); } });
  },
});

// ------------------------------------------------------------------ cultist: the Welcome Committee (Swarm-adjacent fodder)
defineEnemy({
  id: 'cultist', name: 'Welcome Committee', age: 4, style: 'melee', sight: 460, engage: 44, ring: 70, turn: 3, tags: ['swarm'],
  stats: { hp: 45, speed: 150, poise: 12, r: 13 }, headH: 52, a4nerve: 1.5, lootMult: .6, fleeChance: 0,
  attacks: [
    { id: 'hug', pose: 'thrust', reach: 40, arc: 1.6, range: [0, 46], windup: [.45, .6], active: .12, recover: .5, dmg: 8, kind: 'blunt', lunge: 220, cd: 1.6, bark: 'hug', barkChance: .4 },
    { id: 'basket', type: 'lob', pose: 'throw', range: [120, 360], windup: [.7, .8], active: .2, recover: .7, cd: 5, blast: 60, dmg: 16, look: 'bomb', bark: 'basket' },
  ],
  barks: { alert: ['WELCOME!', 'WELCOME, FRIEND! WELCOME FOREVER!', 'The Signal says HI!'], hug: ['GROUP HUG!', 'Join uuuuus!'], basket: ['Welcome basket!', 'We baked you something! It ticks!'],
    hurt: ['Rude! But WELCOME!'], death: ['I... I never got... my lanyard...'], idle: ['*hums the jingle*', 'Have you heard the Good Static?'], kill: ['WELCOME!'], broken: ['EVERYONE FOR THEMSELVES! ...WELCOME!'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8c0a0', body: '#7a3aa0', body2: '#5a2a80', legs: '#5a2a80', boots: '#2a1a30', rest: -.6,
      torso: (c, P, w, h) => { D.rrect(c, -5, -h + 4, 10, 8, 2, '#ffffff'); D.thin(c, -5, -h + 2, 0, -h - 4, '#ffc53d', 1.5); D.thin(c, 5, -h + 2, 0, -h - 4, '#ffc53d', 1.5); },
      face: (c, P, x, y, r) => { D.mouth(c, x + r * .45, y + r * .55, P, 6); },
      hat: (c, P, x, y, r) => { D.poly(c, [x - r, y - r * .5, x, y - r * 2.2, x + r, y - r * .5], '#9a5ac8'); D.ell(c, x, y - r * 2.2, 3, 3, '#7affea'); } });
  },
});

// ------------------------------------------------------------------ MR. LEDGER: the M4 mini-boss (desk cover, Compound Interest)
defineEnemy({
  id: 'ledger', name: 'Mr. Ledger', age: 4, style: 'ranged', keep: [200, 340], sight: 620, miniBoss: true, cover: true, tags: ['elite'],
  stats: { hp: 620, speed: 110, poise: 90, r: 17, armor: .1, knockResist: .7, mass: 5 }, headH: 60, a4nerve: 0, lootMult: 4, scale: 1.15,
  attacks: [
    { id: 'audit', type: 'shoot', pose: 'aim', range: [60, 520], windup: [.7, .8], active: .2, recover: .6, cd: 2.4, shots: 1, pellets: 5, fan: .7, proj: { speed: 520, dmg: 8, poise: 10, color: '#ffffff' }, bark: 'audit' },
    { id: 'calc', type: 'lob', pose: 'throw', range: [120, 460], windup: [.6, .7], active: .2, recover: .6, cd: 5, count: 3, scatter: 60, blast: 56, dmg: 18, look: 'bomb', bark: 'calc' },
    { id: 'stamp', type: 'slam', pose: 'slam', reach: 74, range: [0, 80], windup: [.7, .8], active: .12, recover: .9, dmg: 22, poise: 60, knock: 460, cd: 3, bark: 'stamp' },
    { id: 'desk', type: 'slam', pose: 'slam', reach: 1, range: [0, 900], windup: [.5, .5], active: .1, recover: .3, dmg: 0, cd: 12, bark: 'desk',
      cond: (e, s) => !coversOf(s).some(c => !c.dead && c.a4ledger && dist(c.x, c.y, e.x, e.y) < 120),
      begin: (e, s) => { const a = e.face; const c = spawnCover(s, 'desk', e.x + Math.cos(a) * 46, e.y + Math.sin(a) * 46, { mat: 'paper' }); if (c) c.a4ledger = true; G.sfx('hit_heavy'); } },
  ],
  barks: { alert: ['Ah. The robot. You\'re overdue.', 'Let\'s go over your account, shall we?'], audit: ['AUDIT!', 'Itemised!', 'Line item: YOU.'], calc: ['Carry the one!', 'Do the math!'], stamp: ['DENIED!', 'REJECTED!'],
    desk: ['*kicks desk over*', 'My office, my rules.'], interest: ['Compound interest!', 'It\'s accruing!', 'Every second you owe me MORE!'], hurt: ['That\'s a deductible!', 'My spreadsheets!'],
    death: ['The books... don\'t... balance...'], idle: ['*click click click*'], kill: ['Account closed.'] },
  tick: (e, s, dt) => {
    if (e.dead) return;
    if (e.a4exposedT > 0 && e.a4interest > 1) { e.a4interest = 1; e.dmgMult = e.a4baseDmg ?? e.dmgMult; s.floatText(e.x, e.y - 90, 'INTEREST RESET', '#7ff6ff', 15, 1); }
    if (!e.ai?.target) return;
    e.a4baseDmg ??= e.dmgMult; e.a4interest ??= 1; e.a4intT = (e.a4intT ?? 6) - dt;
    if (e.a4intT <= 0 && e.a4interest < 1.8) { e.a4intT = 6; e.a4interest += .15; e.dmgMult = e.a4baseDmg * e.a4interest; e.bark('interest', 1, true); s.floatText(e.x, e.y - 90, `x${e.a4interest.toFixed(2)}`, '#ffc53d', 15, 1); }
  },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#e8d0b0', body: '#2a2a3a', body2: '#1a1a2a', legs: '#2a2a3a', boots: '#101018', torsoW: 28, torsoH: 22, rest: .2, weapon: W.clipboard,
      torso: (c, P, w, h) => { D.poly(c, [-3, -h + 1, 3, -h + 1, 2, -h * .3, 0, -h * .2, -2, -h * .3], '#ffc53d'); D.rrect(c, w / 2 - 9, -h * .8, 6, 4, 1, '#ffffff'); },
      face: (c, P, x, y, r) => { D.thin(c, x - r * .2, y - r * .1, x + r * 1.1, y - r * .1, '#1b1426', 2); D.mouth(c, x + r * .45, y + r * .6, P, 5); },
      hat: (c, P, x, y, r) => { D.thin(c, x - r * .9, y - r * .7, x + r * .9, y - r * .9, '#3a2a20', 3); } });
    if (e.a4interest > 1.01) { ctx.font = '900 12px Nunito'; ctx.fillStyle = '#ffc53d'; ctx.textAlign = 'center'; ctx.fillText('%', 18, -76 - Math.sin(t * 4) * 3); }
  },
});

// ------------------------------------------------------------------ camps & spawn tables: the city gets meaner by act
const act = () => S4()?.act || 1;
if (CAMPS && Array.isArray(CAMPS[4])) {
  const extra = [
    { name: 'Grand Army checkpoint', w: 2, m: [['rifleman', 2, 3], ['heckler', 0, 1]] },
    { name: 'Sniper nest', w: 1, m: [['sniper', 1, 1], ['rifleman', 1, 2]] },
    { name: 'Club Velvet door', w: 2, m: [['bouncer', 1, 1], ['mobster', 1, 2]] },
    { name: 'Regional office', w: 1.5, m: [['middle_manager', 1, 1], ['cop', 2, 3]] },
    { name: 'Welcome booth', w: 1.5, m: [['cultist', 3, 5]] },
  ];
  for (const x of extra) if (!CAMPS[4].some(y => y.name === x.name)) CAMPS[4].push(x);
}
const st = R.spawnTables?.[4];
if (Array.isArray(st)) for (const [id, weight, group] of [['rifleman', 3, [2, 3]], ['heckler', 1.5, [1, 1]], ['bouncer', 1, [1, 1]], ['cultist', 1.5, [3, 4]]]) if (!st.some(x => x.id === id)) st.push({ id, weight, group });
export { radioTick };

// ------------------------------------------------------------------ cover-seeking AI (age 4): ranged enemies with def.cover
// pick a cover piece that sits between them and Hugh, tuck in behind it, shoot from there; pinned ones stay put.
import { Enemy } from '../../enemies/ai.js';
import { wrap } from './util.js';
function coverSpot(e, scene, t, band) {
  let best = null, bs = -1e9;
  for (const c of coversOf(scene)) {
    if (c.dead || c.mat === 'paper' && rand() < .5 || c.burnT > 0) continue;
    const dc = dist(e.x, e.y, c.x, c.y); if (dc > 360) continue;
    const a = angleTo(t.x, t.y, c.x, c.y), ca = Math.abs(Math.cos(a)) || 1e-3, sa = Math.abs(Math.sin(a)) || 1e-3, off = Math.min(c.hw / ca, c.hh / sa) + e.r + 6, x = c.x + Math.cos(a) * off, y = c.y + Math.sin(a) * off;
    if (scene.map.walkBlocked(x, y)) continue;
    const dt = dist(x, y, t.x, t.y); if (dt < band[0] * .8 || dt > band[1] + 140) continue;
    if (scene.entities.some(o => o !== e && o.isEnemyAI && !o.dead && o.a4coverSpot && dist(o.a4coverSpot.x, o.a4coverSpot.y, x, y) < 40)) continue;
    const s = -dc * .6 - Math.abs(dt - (band[0] + band[1]) / 2) * .3 + (c.mat === 'concrete' || c.mat === 'steel' ? 40 : c.mat === 'sandbag' ? 30 : 0);
    if (s > bs) { bs = s; best = { x, y, c }; }
  }
  return best;
}
wrap(Enemy.prototype, 'moveRanged', 'cover', orig => function (scene, dt, t, d, los) {
  const def = this.def;
  if (!A4() || this.flying || this.team !== 'enemy' || !(def.cover || (this.kind === 'mobster' && this.hp < this.maxHp * .4)) || !scene.a4covers?.length) return orig.call(this, scene, dt, t, d, los);
  this.a4cvT = (this.a4cvT || 0) - dt;
  if (this.a4cvT <= 0) { this.a4cvT = 1.2 + rand() * .6; const sp = coverSpot(this, scene, t, def.keep || [160, 320]); this.a4coverSpot = sp; }
  const sp = this.a4coverSpot;
  if (!sp || sp.c.dead) { this.a4coverSpot = null; return orig.call(this, scene, dt, t, d, los); }
  this.faceTarget(dt, def.turn || 6);
  const dd = dist(this.x, this.y, sp.x, sp.y);
  if (dd > 14) { this.steer(scene, sp.x, sp.y, this.speed * (dd > 120 ? 1 : .7), dt); this.a4wantCover = null; }
  else { this.drive(0, 0, 0, dt, 12); this.a4wantCover = sp.c; }
});
