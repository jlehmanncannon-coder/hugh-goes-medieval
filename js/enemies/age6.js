// Age 6 — The Galactic Campaign: the Swarm. swarm_drone, swarm_warrior (guard), swarm_spitter, swarm_brood, swarm_stalker.
// The Swarm looks like furious office-supply insects and speaks fluent corporate.
import { defineEnemy, RED, PURPLE } from './ai.js';
import * as D from './draw.js';
import { G } from '../core/game.js';
import { dist2, rand } from '../core/math.js';

const GOO = '#9b4dff';
const SW = { shell: '#5a2a8a', shell2: '#3a1a5a', glow: '#c05aff', belly: '#b08ad8', metal: '#c8d0dc' };
const swarm = { bleed: 'goo', bleedColor: GOO };
const legs6 = (ctx, P, y, span = 12, len = 9) => { for (let i = 0; i < 3; i++) { const sw = Math.sin(P.t * 20 + i * 2) * 3 * (P.mv + .2); for (const s of [-1, 1]) D.thin(ctx, -6 + i * 6, y, -6 + i * 6 + sw * s + s * 2, y + len, '#1b1426', 2.4); } };

// ---------------- swarm_drone: the stapler-bug ----------------
defineEnemy({
  id: 'swarm_drone', name: 'Swarm Drone', age: 6, style: 'melee', sight: 460, fov: 3.2, engage: 38, ring: 110, flank: true, hitAndRun: true, flying: true, hover: 14, scale: .85, sprint: 1.3, ...swarm,
  stats: { hp: 18, speed: 190, poise: 6, r: 11, mass: .6 }, headH: 34, height: 30, lootMult: .35, resChance: .12,
  attacks: [
    { id: 'staple', pose: 'bite', reach: 34, arc: 1.4, range: [30, 120], windup: [.4, .7], active: .24, recover: .5, dmg: 7, lunge: 560, cd: 1.8, kind: 'pierce', creep: -25 },
    { id: 'nip', pose: 'bite', reach: 30, arc: 1.5, range: [0, 34], windup: [.3, .5], active: .1, recover: .4, dmg: 5, lunge: 120, cd: 1, kind: 'pierce' },
  ],
  barks: { alert: ['Assimilation is a team effort.', 'Per my last screech...', 'Let us circle back. To your flesh.', 'Quick sync?'], death: ['*unsubscribes*'], hurt: ['*out of office*'], kill: ['Synergy achieved.'], idle: ['*bzzzz-kachunk*'] },
  draw(ctx, e, t, P) {
    const bite = P.pose === 'strike' || P.tele, open = bite ? .45 + Math.sin(t * 30) * .1 : .1;
    const y = -8 + P.bob;
    for (const s of [-1, 1]) { ctx.save(); ctx.translate(-4, y - 8); ctx.rotate(s * .2 - .4 + Math.sin(t * 50) * .5); ctx.globalAlpha *= .6; D.ell(ctx, -6, -4, 9, 4, '#e8d8ff'); ctx.restore(); }
    legs6(ctx, P, y + 2, 10, 7);
    D.ell(ctx, -6, y, 10, 7, SW.shell2);
    ctx.save(); ctx.translate(2, y - 2); ctx.rotate(-open); D.rrect(ctx, -6, -6, 20, 6, 3, SW.shell); ctx.restore();
    ctx.save(); ctx.translate(2, y); ctx.rotate(open * .5); D.rrect(ctx, -6, 0, 18, 5, 2.5, SW.metal); if (bite) for (let i = 0; i < 3; i++) D.thin(ctx, 4 + i * 4, 5, 4 + i * 4, 8, '#1b1426', 1.5); ctx.restore();
    D.eyes(ctx, 6, y - 7, { r: 3.2, gap: 6, mood: D.moodOf(P), pupil: GOO });
  },
});

// ---------------- swarm_warrior (guard): the binder-clip mantis middle manager ----------------
defineEnemy({
  id: 'swarm_warrior', name: 'Swarm Warrior', age: 6, style: 'melee', sight: 460, engage: 70, ring: 150, scale: 1.3, tags: ['guard', 'lawful'], ...swarm, lootMult: 1.6,
  stats: { hp: 175, speed: 112, poise: 90, poiseRegen: 22, r: 17, armor: .15, knockResist: .6, mass: 4, resist: { plasma: 1.2, goo: .2 } }, headH: 64,
  attacks: [
    { id: 'clip1', pose: 'swing', reach: 66, arc: 2, range: [0, 70], windup: [.45, .7], active: .14, recover: .4, dmg: 16, lunge: 200, cd: 2.2, kind: 'slash', chain: 'clip2', chainP: .8 },
    { id: 'clip2', pose: 'overhead', reach: 66, arc: 1.6, range: [0, 0], windup: [.18, .55], active: .14, recover: .45, dmg: 16, lunge: 220, cd: 1, kind: 'slash', weight: 0, chain: 'clip3', chainP: .6 },
    { id: 'clip3', type: 'slam', pose: 'slam', reach: 68, off: 40, range: [0, 0], windup: [.75, 1.05], active: .1, recover: 1.2, dmg: 26, poise: 70, cd: 1, unblockable: true, weight: 0, kind: 'slash', bark: 'slam' },
    { id: 'pounce', type: 'charge', pose: 'thrust', range: [120, 300], windup: [.7, .9], active: .45, recover: .9, dmg: 18, speed: 600, cd: 5, stopOnHit: true, wallStun: 1.4, preview: 260, bark: 'pounce' },
    { id: 'onboard', pose: 'thrust', reach: 52, arc: 1.2, range: [0, 56], windup: [.85, 1], active: .2, recover: 1.1, cd: 8, dmg: 5, grab: true, grabDmg: 8, grabDur: 1.3, throwDmg: 16, bark: 'grabcall', lunge: 200 },
  ],
  barks: { alert: ['Your synergy is irrelevant.', 'Please hold for mandatory integration.', 'This could have been an email.', 'Let us take this offline. Permanently.'], slam: ['ACTION ITEM!', 'DELIVERABLE!'], pounce: ['Fast-tracking you!'],
    grabcall: ['Welcome to onboarding.'], grab: ['Mandatory team-building!'], hurt: ['Noted.', 'I will escalate this.'], death: ['Tell the Overmind... I was a culture fit...'], idle: ['*clicks mandibles in Comic Sans*', 'Hive-wide memo: more biting.'], parried: ['Unacceptable KPI!'], kill: ['Headcount reduced.'] },
  draw(ctx, e, t, P) {
    const ap = D.armPose(P, -1.2), y = -10 + P.bob * .5;
    const lean = P.pose === 'windup' ? -.12 : P.pose === 'strike' ? .15 : P.pose === 'stagger' ? Math.sin(t * 11) * .2 : 0;
    // legs
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, w = P.walk * s * 4; D.bar(ctx, s * 5, y, s * 8 + w, -1, SW.shell2, 4); D.thin(ctx, s * 8 + w - 3, 0, s * 8 + w + 3, 0, '#1b1426', 3); }
    ctx.save(); ctx.translate(0, y); ctx.rotate(lean);
    // back clip-arm
    ctx.save(); ctx.translate(-6, -22); ctx.rotate(ap.a * .4 - .4); bladeClip(ctx, P, .8); ctx.restore();
    D.ell(ctx, -6, -8, 12, 9, SW.shell2); // abdomen
    D.ell(ctx, 2, -18, 10, 13, SW.shell); // thorax
    D.poly(ctx, [-2, -28, 4, -28, 6, -10, 1, -6, -3, -10], '#e8e8f0'); D.poly(ctx, [0, -26, 3, -26, 3, -14, 1.5, -11, 0, -14], '#3a6ab8'); // shirt + tie
    D.thin(ctx, -3, -28, 4, -8, '#ffc53d', 1.5); D.rrect(ctx, 1, -12, 7, 9, 2, '#fff4dc'); if (!D.S.flash) { ctx.fillStyle = GOO; ctx.fillRect(2.5, -10, 4, 3); }
    // head: wedge with big eyes and antennae
    ctx.save(); ctx.translate(6, -34);
    for (const s of [0, 1]) D.thin(ctx, -2 + s * 4, -8, -8 + s * 6 + Math.sin(t * 4 + s) * 2, -20, '#1b1426', 2);
    D.poly(ctx, [-9, -9, 9, -8, 14, 2, 4, 9, -7, 6], SW.shell); D.eyes(ctx, 3, -2, { r: 4.5, gap: 9, mood: D.moodOf(P), pupil: GOO });
    D.poly(ctx, [8, 5, 15, 9, 10, 3], SW.metal); D.poly(ctx, [6, 7, 12, 12, 8, 5], SW.metal);
    ctx.restore();
    // front clip-arm
    const sx = 6, sy = -22; if (ap.sw) D.swoosh(ctx, sx, sy, 42, ap.sw[0], ap.sw[1], '#e0c0ff');
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ap.a); bladeClip(ctx, P, 1); ctx.restore();
    ctx.restore();
  },
});
function bladeClip(ctx, P, s) { D.bar(ctx, 0, 0, 14 * s, 0, SW.shell, 5); D.poly(ctx, [12 * s, -5, 40 * s, -2, 46 * s, 2, 12 * s, 5], SW.metal); D.thin(ctx, 16 * s, 0, 40 * s, 0, '#8a94a0', 1.5); D.arcLine(ctx, 10 * s, 0, 5, -2.5, 2.5, '#1b1426', 2.5); }

// ---------------- swarm_spitter: tape-dispenser tick artillery ----------------
defineEnemy({
  id: 'swarm_spitter', name: 'Swarm Spitter', age: 6, style: 'ranged', keep: [250, 460], sight: 600, fov: 2, strafe: .25, strafeSpeed: .5, ...swarm,
  stats: { hp: 62, speed: 82, poise: 14, r: 15, mass: 2 }, headH: 44, lootMult: 1.1,
  attacks: [
    { id: 'glob', type: 'lob', pose: 'spit', range: [120, 560], windup: [.75, 1], active: .1, recover: .7, cd: 2.2, dmg: 16, blast: 52, look: 'acid', kind: 'goo', flight: null, apex: 140, sfx: 'swing' },
    { id: 'barrage', type: 'lob', pose: 'spit', range: [160, 560], windup: [1.1, 1.3], active: .1, recover: 1.2, cd: 6.5, dmg: 13, blast: 48, count: 4, scatter: 70, look: 'acid', kind: 'goo', apex: 160, bark: 'barrage' },
    { id: 'spray', type: 'cone', pose: 'spit', reach: 110, arc: 1.1, range: [0, 110], windup: [.6, .8], active: .6, recover: .8, dmg: 6, cd: 4, kind: 'goo', c1: '#b06aff', c2: '#e0b0ff', zoneLook: 'acid', zoneLife: 3, zoneDmg: 4, mouthZ: 18 },
  ],
  barks: { alert: ['Circling back with acid.', 'Sending you a calendar invite: DOOM.', 'Let us touch base. With acid.'], barrage: ['Reply-all!', 'CC: EVERYONE.'], death: ['*leaks quarterly results*'], hurt: ['*gurgle*'], idle: ['*sloshes*'] },
  draw(ctx, e, t, P) {
    const pulse = P.tele ? 1 + Math.sin(t * 25) * .12 : 1 + Math.sin(t * 3) * .04, y = P.bob * .5;
    legs6(ctx, P, -6 + y, 14, 7);
    D.ell(ctx, -6, -18 + y, 15 * pulse, 13 * pulse, SW.shell2);
    ctx.save(); ctx.globalAlpha *= .9; D.ell(ctx, -8, -20 + y, 9 * pulse, 8 * pulse, P.tele ? '#e0a0ff' : SW.glow, 0, true); ctx.restore();
    for (let i = 0; i < 3; i++) D.circ(ctx, -12 + i * 5, -26 + y + Math.sin(t * 4 + i) * 1.5, 1.6, '#fff', true);
    D.rrect(ctx, 0, -20 + y, 16, 12, 5, SW.shell);
    const open = P.tele || P.pose === 'strike';
    D.poly(ctx, [14, -17 + y, 24, -14 + y - (open ? 4 : 0), 23, -11 + y, 14, -11 + y], SW.metal);
    if (open) for (let i = 0; i < 3; i++) D.thin(ctx, 16 + i * 2.5, -16 + y - (open ? 2 : 0), 17 + i * 2.5, -13 + y, '#1b1426', 1.2);
    D.eyes(ctx, 8, -18 + y, { r: 3.6, gap: 6, mood: D.moodOf(P), pupil: GOO });
  },
});

// ---------------- swarm_brood: stationary filing-cabinet hive that onboards new drones ----------------
defineEnemy({
  id: 'swarm_brood', name: 'Brood Cabinet', age: 6, style: 'ranged', static: true, sight: 520, fov: 3.2, noLeash: true, ...swarm, lootMult: 3, resChance: .8,
  stats: { hp: 280, speed: 0, poise: 999, r: 26, armor: .15, mass: Infinity, knockResist: 1, resist: { explosion: 1.5, plasma: 1.3 } }, headH: 70, height: 70,
  init(e) { e.kids = []; e.spawnT = 1.5; e.drawer = 0; },
  tick(e, s, dt) {
    e.kids = e.kids.filter(k => !k.dead); if (e.drawer > 0) e.drawer -= dt;
    if (!e.engaged || e.staggerT > 0) return;
    e.spawnT -= dt;
    if (e.spawnT <= 0 && e.kids.length < 5) {
      e.spawnT = 4.2 + rand() * 1.5; e.drawer = .6;
      const a = rand() * Math.PI * 2, k = s.spawnEnemy('swarm_drone', e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 30 + 10, { alert: true, target: e.ai.target, group: e.group, age: e.level });
      if (k) { k.loot = { gold: [1, 3] }; e.kids.push(k); G.fx('goo', s, k.x, k.y - 20, { n: 10, color: GOO }); e.bark('spawn', .5); }
    }
  },
  attacks: [
    { id: 'burst', type: 'slam', pose: 'slam', reach: 95, off: 0, range: [0, 100], windup: [.9, 1.1], active: .1, recover: 1, dmg: 14, poise: 40, knock: 520, cd: 4, kind: 'goo', unblockable: true, bark: 'burst', begin: (e, s) => G.fx('goo', s, e.x, e.y - 20, { n: 24, color: GOO }) },
    { id: 'memo', type: 'lob', pose: 'spit', range: [100, 480], windup: [.8, 1], active: .1, recover: .8, cd: 3, dmg: 12, blast: 50, look: 'acid', kind: 'goo', apex: 150 },
  ],
  onDeath(e, s) { for (const k of e.kids) if (!k.dead) { k.stagger(1.2); } s.shake(10, .4); },
  barks: { alert: ['NEW HIRES INCOMING.', 'Onboarding commenced.', 'Expanding the team.'], spawn: ['Welcome aboard!', 'Fresh from orientation.'], burst: ['RESTRUCTURING!'], death: ['...department... dissolved...'], hurt: ['*paper rustles angrily*'] },
  draw(ctx, e, t, P) {
    const pulse = 1 + Math.sin(t * (e.engaged ? 6 : 2)) * .03, dr = e.drawer > 0 ? Math.sin(e.drawer / .6 * Math.PI) * 8 : 0;
    ctx.save(); ctx.scale(pulse, 1 / pulse);
    for (const s of [-1, 1]) { D.bar(ctx, s * 18, -6, s * 30, 0, SW.shell2, 6); }
    D.rrect(ctx, -22, -66, 44, 64, 8, SW.shell);
    for (let i = 0; i < 3; i++) { const ox = i === 1 ? dr : 0; D.rrect(ctx, -18 + ox, -60 + i * 19, 36, 16, 4, SW.shell2); D.rrect(ctx, -5 + ox, -54 + i * 19, 10, 4, 2, SW.metal); }
    if (dr > 1) for (let i = 0; i < 3; i++) D.circ(ctx, 18 + dr - 2, -40 + i * 4, 3, '#e0c8ff');
    ctx.strokeStyle = D.col(SW.glow); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-22, -20); ctx.quadraticCurveTo(-12, -30, -16, -50); ctx.moveTo(22, -12); ctx.quadraticCurveTo(10, -40, 20, -62); ctx.stroke();
    D.ell(ctx, 0, -72, 18, 9, SW.belly);
    for (let i = 0; i < 4; i++) D.ell(ctx, -10 + i * 7, -76 + Math.sin(t * 3 + i) * 1.5, 4, 5, '#e8d8ff');
    D.eyes(ctx, 0, -40, { r: 5, gap: 14, mood: D.moodOf(P), pupil: GOO });
    ctx.restore();
  },
});

// ---------------- swarm_stalker: letter-opener mantis, nearly invisible until it strikes ----------------
defineEnemy({
  id: 'swarm_stalker', name: 'Swarm Stalker', age: 6, style: 'melee', sight: 480, fov: 2.4, engage: 50, ring: 170, flank: true, hitAndRun: true, sprint: 1.4, ...swarm, lootMult: 1.4,
  stats: { hp: 78, speed: 165, poise: 26, r: 14 }, headH: 54,
  init(e) { e.alpha = .1; e.reveal = 0; },
  tick(e, s, dt) {
    if (e.reveal > 0) e.reveal -= dt;
    const showing = e.atk || e.staggerT > 0 || e.reveal > 0 || e.grabbing;
    e.alpha += ((showing ? 1 : .07) - e.alpha) * Math.min(1, dt * (showing ? 14 : 2.5));
    e.hidden = e.alpha < .3 && !e.engaged; // can't be spotted by other AIs either
  },
  onHurt(e) { e.reveal = 1.5; },
  attacks: [
    { id: 'pounce', pose: 'thrust', reach: 52, arc: 1.2, range: [60, 180], windup: [.45, .6], active: .26, recover: .7, dmg: 22, poise: 40, lunge: 640, cd: 3, kind: 'slash', bark: 'strike' },
    { id: 'slice', pose: 'swing', reach: 54, arc: 2, range: [0, 56], windup: [.35, .55], active: .12, recover: .4, dmg: 14, lunge: 180, cd: 1.6, kind: 'slash', chain: 'slice2', chainP: .6 },
    { id: 'slice2', pose: 'overhead', reach: 54, arc: 1.6, range: [0, 0], windup: [.2, .5], active: .12, recover: .8, dmg: 16, lunge: 200, cd: 1, kind: 'slash', weight: 0 },
  ],
  barks: { strike: ['...you are on mute...', '...surprise review...'], alert: ['...synergy...', '...quiet quitting... you...'], death: ['...seen... at last...'], hurt: ['...exposed...'] },
  draw(ctx, e, t, P) {
    const ap = D.armPose(P, -.9), y = -8 + P.bob * .5, cloak = e.alpha < .5;
    if (cloak && !D.S.flash) { // heat-shimmer outline when cloaked
      ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(t * 9); ctx.strokeStyle = '#e0d0ff'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 5]); ctx.lineDashOffset = t * 30;
      ctx.beginPath(); ctx.ellipse(0, -24, 14, 24, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, w = P.walk * s * 5; D.bar(ctx, s * 4, y, s * 9 + w, -1, '#2a1a3a', 3); }
    ctx.save(); ctx.translate(0, y);
    ctx.save(); ctx.translate(-4, -26); ctx.rotate(ap.a * .5 - .6); D.bar(ctx, 0, 0, 10, 0, '#2a1a3a', 4); D.poly(ctx, [8, -3, 36, 0, 8, 3], '#e8eef8'); ctx.restore();
    D.ell(ctx, -8, -12, 10, 6, '#2a1a3a', -.3); D.ell(ctx, 1, -22, 7, 13, '#3a1a5a');
    ctx.save(); ctx.translate(5, -38); D.poly(ctx, [-8, -6, 8, -8, 16, 0, 6, 6, -6, 4], '#3a1a5a'); D.eyes(ctx, 4, -1, { r: 3.6, gap: 8, mood: D.moodOf(P), pupil: '#ff4a8a', white: '#ffe0f0' }); ctx.restore();
    const sx = 4, sy = -26; if (ap.sw) D.swoosh(ctx, sx, sy, 40, ap.sw[0], ap.sw[1], '#ffd0e8');
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(ap.a); D.bar(ctx, 0, 0, 10, 0, '#2a1a3a', 4); D.poly(ctx, [8, -3.5, 40, -1, 44, 1, 8, 3.5], '#e8eef8'); ctx.restore();
    ctx.restore();
  },
});
