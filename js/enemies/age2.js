// Age 2 — The Renaissance-ish: musketeer (guard), fencer, alchemist_bomber, clockwork_sentry.
import { defineEnemy, RED } from './ai.js';
import { W } from './common.js';
import * as D from './draw.js';
import { G } from '../core/game.js';
import { angleTo, angleDiff, rand } from '../core/math.js';

const cavalier = (color, feather) => (c, P, x, y, r) => {
  D.ell(c, x, y - r * .5, r * 1.75, r * .45, color, -.12); D.ell(c, x - r * .1, y - r * .9, r * .9, r * .6, color);
  c.save(); c.translate(x - r * .6, y - r * 1.1); c.rotate(-2.3 + Math.sin(P.t * 3) * .1); D.ell(c, 0, -11, 4.5, 13, feather); D.thin(c, 0, 0, 0, -22, '#1b1426', 1.2); c.restore();
};

// ---------------- musketeer (guard) ----------------
defineEnemy({
  id: 'musketeer', name: 'Musketeer', age: 2, style: 'ranged', keep: [200, 420], sight: 520, mag: 1, reload: 2.7, strafe: .25, tags: ['guard', 'lawful'],
  stats: { hp: 70, speed: 92, poise: 26, r: 14 }, headH: 54,
  attacks: [
    { id: 'volley', type: 'shoot', pose: 'aim', range: [90, 560], windup: [1.1, 1.45], lock: .38, aimTrack: 2.6, active: .1, recover: .6, cd: .5, shots: 1, recoil: 160,
      proj: { speed: 640, dmg: 26, poise: 55, knock: 260, kind: 'bullet', r: 6, size: 1.35, sfx: 'gunshot_heavy' }, begin: (e, s) => { s.shake(4, .15); G.fx('smoke', s, e.x + Math.cos(e.aimA) * 40, e.y + Math.sin(e.aimA) * 40 - 18, {}); } },
    { id: 'bayonet', pose: 'thrust', reach: 64, arc: .6, range: [0, 66], windup: [.5, .75], active: .14, recover: .7, dmg: 13, lunge: 220, cd: 2.2, kind: 'pierce', ammo: false },
  ],
  barks: { alert: ['Halt, shiny criminal!', 'En garde! ...Wait, wrong one. FIRE!', 'In the name of the Doge-ish!'], reload: ['Reloading! This takes a while, sorry!', 'Powder, wad, ball, ram, prime... where was I?', 'Nobody move for twenty seconds!'],
    hurt: ['Mon chapeau!', 'Not the hat!'], death: ['At least... the hat survives...'], idle: ['My hat has more feathers than yours.', 'I fired once. It was glorious.'], kill: ['Magnifique!'], search: ['Hide and seek? How juvenile.'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c8a0', body: '#2a4a9a', body2: '#1a2a6a', legs: '#e8dcc0', boots: '#3a2a20', rest: .55, weapon: W.musket,
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 3, -h + 2, w - 6, h - 4, 3, '#3a5ab8'); D.bar(c, 0, -h + 5, 0, -h * .35, '#f0ecdc', 3); D.bar(c, -5, -h * .7, 5, -h * .7, '#f0ecdc', 3); },
      face: (c, P, x, y, r) => { D.mustache(c, x + r * .45, y + r * .35, '#3a2418', .7); D.poly(c, [x + r * .35, y + r * .7, x + r * .55, y + r * 1.25, x + r * .75, y + r * .7], '#3a2418'); }, hat: cavalier('#2a2a3a', '#f0ecdc') });
  },
});

// ---------------- fencer ----------------
function fencerParry(e, info, s) {
  if (e.parryCd > 0 || e.staggerT > 0 || (e.atk && e.atk.phase !== 'windup') || info.projectile || info.hazard || info.unblockable || info.crit) return null;
  if (!['slash', 'pierce', 'blunt'].includes(info.kind) || (info.poise ?? 0) >= 40 || info.heavy) return null;
  const src = info.owner; if (!src) return null;
  if (Math.abs(angleDiff(e.face, angleTo(e.x, e.y, src.x, src.y))) > 1.1 || rand() > .6) return null;
  e.parryCd = 3.2; e.cancelAttack();
  G.sfx('parry'); G.fx('parry', s, (e.x + src.x) / 2, (e.y + src.y) / 2 - 20, {}); s.floatText(e.x, e.y - e.headH - 4, 'PARRIED!', '#9ad8ff', 18, 1);
  if (src.stagger) src.stagger(.35); else { src.vx = (src.vx || 0) + Math.cos(angleTo(e.x, e.y, src.x, src.y)) * 240; src.vy = (src.vy || 0) + Math.sin(angleTo(e.x, e.y, src.x, src.y)) * 240; }
  e.bark('touche', 1, true);
  const rip = e.def.attacks.find(a => a.id === 'riposte'); e.ai.target = src; e.startAttack(rip, s);
  return { hit: false, blocked: true, parried: true, parriedBy: e };
}
defineEnemy({
  id: 'fencer', name: 'Duelist', age: 2, style: 'melee', sight: 420, engage: 66, ring: 120, hitAndRun: true,
  dodge: { chance: .5, cd: 2.2, speed: 430, afterHit: .3 },
  stats: { hp: 58, speed: 138, poise: 22, r: 13 }, headH: 52,
  init(e) { e.parryCd = 0; },
  tick(e, s, dt) { if (e.parryCd > 0) e.parryCd -= dt; },
  beforeHit: fencerParry,
  attacks: [
    { id: 'thrust', pose: 'thrust', reach: 66, arc: .5, range: [0, 70], windup: [.28, .6], active: .1, recover: .4, dmg: 10, lunge: 260, cd: 1.3, kind: 'pierce', chain: 'thrust2', chainP: .55 },
    { id: 'thrust2', pose: 'thrust', reach: 66, arc: .5, range: [0, 0], windup: [.12, .5], active: .1, recover: .4, dmg: 10, lunge: 260, cd: 1, kind: 'pierce', weight: 0, chain: 'thrust3', chainP: .4 },
    { id: 'thrust3', pose: 'thrust', reach: 70, arc: .5, range: [0, 0], windup: [.45, .75], active: .12, recover: .9, dmg: 14, lunge: 380, cd: 1, kind: 'pierce', weight: 0 },
    { id: 'fleche', pose: 'thrust', reach: 70, arc: .5, range: [90, 190], windup: [.6, .85], active: .26, recover: .9, dmg: 16, lunge: 700, cd: 4, kind: 'pierce', creep: -30, bark: 'fleche' },
    { id: 'riposte', pose: 'thrust', reach: 70, arc: .7, range: [0, 0], windup: .5, active: .12, recover: .6, dmg: 15, lunge: 300, cd: 0, kind: 'pierce', weight: 0, track: 8 },
  ],
  barks: { alert: ['En garde, tin can!', 'A duel! How delightful!', 'Your form is atrocious already.'], touche: ['Touché!', 'Predictable!', 'Parried, darling.'], fleche: ['Flèche!', 'Have at you!'], dodge: ['Too slow!', 'Footwork!'],
    hurt: ['A scratch!', 'First blood... to you. Rude.'], death: ['Beaten... by a kettle...'], idle: ['*practises a flourish*', 'One must always look fabulous.'], parried: ['Impossible!'], kill: ['Victory, with flair.'] },
  draw(ctx, e, t, P) {
    const ready = e.parryCd <= 0 && !P.A;
    D.human(ctx, P, { skin: '#f4d0a8', body: '#f4ecdc', body2: '#c03050', legs: '#2a2a3a', boots: '#1a1a22', torsoW: 20, rest: ready ? -.15 : -.6, weapon: (c, P) => { W.rapier(c, P); if (ready && !D.S.flash && Math.sin(P.t * 5) > .7) D.glint(c, 38, 0, 6, '#fff'); },
      back: (c, P, w, h) => D.poly(c, [-w / 2, -h + 2, -w / 2 - 10 - P.walk * 4, -2, -w / 2 + 2, -4], '#c03050'),
      torso: (c, P, w, h) => { for (let i = 0; i < 3; i++) D.ell(c, w / 2 - 3, -h + 5 + i * 5, 3, 2, '#e0d4c0'); },
      face: (c, P, x, y, r) => { c.save(); c.translate(x + r * .45, y + r * .35); D.thin(c, 0, 0, -6, 1, '#1b1426', 2); D.thin(c, 0, 0, 6, 1, '#1b1426', 2); D.arcLine(c, -7, -1, 2, 0, 3, '#1b1426', 2); D.arcLine(c, 7, -1, 2, 0, 3, '#1b1426', 2); c.restore(); },
      hat: (c, P, x, y, r) => { D.ell(c, x - r * .1, y - r * .75, r * 1.1, r * .45, '#c03050', -.25); c.save(); c.translate(x - r * .7, y - r * .9); c.rotate(-2.6); D.ell(c, 0, -8, 3, 9, '#ffc53d'); c.restore(); } });
  },
});

// ---------------- alchemist_bomber ----------------
defineEnemy({
  id: 'alchemist_bomber', name: 'Alchemist', age: 2, style: 'ranged', keep: [190, 340], sight: 460, strafe: .4,
  dodge: { chance: .7, cd: 3, speed: 380, afterHit: .5 },
  stats: { hp: 40, speed: 100, poise: 10, r: 13 }, headH: 52, lootMult: 1.2, resChance: .5,
  onDodge(e, s) { G.fx('smoke', s, e.x, e.y - 10, {}); },
  attacks: [
    { id: 'bomb', type: 'lob', pose: 'throw', range: [80, 400], windup: [.6, .9], active: .1, recover: .5, cd: 1.8, dmg: 18, blast: 62, bark: 'throw' },
    { id: 'triple', type: 'lob', pose: 'throw', range: [120, 400], windup: [.9, 1.1], active: .1, recover: .9, cd: 5, dmg: 14, blast: 55, count: 3, scatter: 45, bark: 'triple' },
    { id: 'fire', type: 'lob', pose: 'throw', range: [100, 380], windup: [.7, .9], active: .1, recover: .6, cd: 4.5, dmg: 12, blast: 58, look: 'firebomb', kind: 'fire' },
    { id: 'splash', type: 'slam', pose: 'throw', reach: 58, off: 0, range: [0, 60], windup: [.55, .7], active: .1, recover: .8, dmg: 9, poise: 30, knock: 450, cd: 4, kind: 'goo', bark: 'splash', begin: (e, s) => G.fx('goo', s, e.x, e.y, { n: 16, color: '#7ad04a' }) },
  ],
  barks: { alert: ['A test subject!', 'Science requires volunteers!', 'Stand still, I am testing gravity!'], throw: ['Science!', 'Catch!', 'Was that the red one or the blue one?'], triple: ['Peer review!', 'Triplicate!'], splash: ['Back! BACK!'],
    dodge: ['Not the face, I need it for experiments!'], hurt: ['My eyebrows!'], death: ['Write down... my results...', 'Hypothesis... confirmed... ow.'], idle: ['Lead into gold. Gold into lead. Still working on it.', '*bubbling noises*'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c8a0', body: '#6a5a8a', body2: '#4a3a6a', legs: '#4a4048', boots: '#2a2028', rest: -.4, weapon: (c, P) => { if (P.pose !== 'strike' || P.k > .4) { D.circ(c, 8, 0, 7, '#2a2a38'); D.bar(c, 11, -5, 14, -9, '#c8a878', 2); if (P.t * 14 % 2 < 1) D.glint(c, 15, -11, 4, '#ffd23a'); } },
      torso: (c, P, w, h) => { D.rrect(c, -w / 2 + 3, -h + 4, w - 6, h - 4, 3, '#e8dcc0'); c.fillStyle = D.col('#7ad04a'); c.beginPath(); c.arc(-3, -h * .4, 3, 0, 6.3); c.arc(4, -h * .65, 2, 0, 6.3); c.fill(); for (let i = 0; i < 3; i++) D.rrect(c, -w / 2 + 2 + i * 6, -6, 4, 6, 1.5, ['#e0364c', '#2ec4b6', '#ffc53d'][i]); },
      face: (c, P, x, y, r) => D.mouth(c, x + r * .45, y + r * .55, P, 5),
      hat: (c, P, x, y, r) => { for (let i = 0; i < 5; i++) D.ell(c, x - r * .9 + i * r * .45, y - r * .9 - (i % 2) * 3, r * .4, r * .5, '#f4f0f0'); D.bar(c, x - r, y - r * .35, x + r, y - r * .35, '#6a4a2a', 3); D.circ(c, x + r * .2, y - r * .4, 4, '#9ad8ff'); D.circ(c, x + r * .8, y - r * .4, 3.5, '#9ad8ff'); } });
  },
});

// ---------------- clockwork_sentry ----------------
function sentryBack(e, info, s) {
  const src = info.projectile || info.owner; if (!src) return null;
  const from = angleTo(e.x, e.y, src.x, src.y);
  if (Math.abs(angleDiff(e.face, from)) > 2.1) { // hit on the wind-up key: bonus damage, brief sputter
    info.dmg = (info.dmg || 0) * 2; info.poise = (info.poise ?? info.dmg) * 2.5; info.crit = info.crit || false;
    s.floatText(e.x, e.y - e.headH - 6, 'KEY HIT!', '#ffc53d', 16, .9); G.fx('sparks', s, e.x - Math.cos(e.face) * e.r, e.y - Math.sin(e.face) * e.r - 26, { n: 10 });
  }
  return null;
}
defineEnemy({
  id: 'clockwork_sentry', name: 'Clockwork Sentry', age: 2, style: 'melee', sight: 360, engage: 66, ring: 130, scale: 1.3, turn: 2.2, lootMult: 2, resChance: .6, bleed: 'sparks', deathFx: 'explosion',
  stats: { hp: 190, speed: 58, poise: 200, poiseRegen: 40, r: 18, armor: .3, knockResist: .9, mass: 6, resist: { bullet: .6, pierce: .6, blunt: 1.25, laser: 1.2 } }, headH: 58,
  beforeHit: sentryBack,
  attacks: [
    { id: 'hammer', pose: 'overhead', reach: 70, arc: 1.4, range: [0, 74], windup: [1, 1.3], active: .15, recover: 1, dmg: 22, poise: 50, lunge: 100, cd: 2.4, kind: 'blunt', heavy: true, track: 2 },
    { id: 'spin', pose: 'spin', reach: 74, arc: 6.3, range: [0, 80], windup: [1, 1.2], active: 1.5, recover: 2.3, dmg: 10, poise: 25, lunge: 0, lungeHold: 55, rehit: .3, cd: 7, kind: 'blunt', bark: 'spin', showCircle: true, off: 0,
      end: (e, s) => { G.fx('smoke', s, e.x, e.y - 40, {}); e.riposteT = 1.6; e.bark('overheat', 1, true); } },
    { id: 'jab', pose: 'thrust', reach: 58, arc: .8, range: [0, 60], windup: [.55, .75], active: .12, recover: .6, dmg: 14, lunge: 160, cd: 2, kind: 'blunt' },
  ],
  barks: { alert: ['TICK. TOCK. HALT.', 'INTRUDER. PLEASE HOLD.', 'YOUR BEATING IS IMPORTANT TO US.'], spin: ['WHIRR-R-R-R!'], overheat: ['*ding* ...OVERWOUND.', 'TOO. MUCH. SPIN.'],
    hurt: ['CLANK.', 'SPROING.'], death: ['*sad sproing*', 'WINDING... DOWN... ...'], idle: ['tick.', 'tock.', 'Someone wind me, please.'] },
  draw(ctx, e, t, P) {
    const k = P.pose === 'strike' && P.atkPose === 'spin' ? t * 30 : t * 3;
    D.human(ctx, P, { skin: '#d8a840', handColor: '#c89838', body: '#c89838', body2: '#9a7020', legs: '#7a6a5a', boots: '#5a4a3a', torsoW: 30, torsoH: 26, headR: 12, noEyes: true, rest: -.9, weapon: W.mace,
      back: (c, P, w, h) => { c.save(); c.translate(-w / 2 - 3, -h * .55); c.rotate(k); D.bar(c, -9, 0, 9, 0, '#b8c0cc', 4); D.ell(c, -10, 0, 4, 7, '#b8c0cc'); D.ell(c, 10, 0, 4, 7, '#b8c0cc'); c.restore(); },
      torso: (c, P, w, h) => { for (let i = 0; i < 3; i++) D.thin(c, -w / 2 + 2, -h + 6 + i * 7, w / 2 - 2, -h + 6 + i * 7, '#7a5a10', 2); D.circ(c, 4, -h * .55, 5, '#e8dcc0'); D.thin(c, 4, -h * .55, 4 + Math.cos(t) * 4, -h * .55 + Math.sin(t) * 4, '#1b1426', 1.5); },
      face: (c, P, x, y, r) => { D.circ(c, x + r * .3, y, r * .55, '#fff4dc'); D.circ(c, x + r * .45, y, r * .25, P.tele ? '#e0364c' : P.stag ? '#9ad8ff' : '#1b1426'); D.mustache(c, x + r * .3, y + r * .7, '#1b1426', .6); },
      hat: (c, P, x, y, r) => { D.rrect(c, x - r * .7, y - r * 1.55, r * 1.4, r * .6, 3, '#9a7020'); D.circ(c, x, y - r * 1.65, 3, '#e0364c'); } });
    if (P.pose === 'recover' && P.atkPose === 'spin' && !D.S.flash) for (let i = 0; i < 2; i++) D.circ(ctx, -8 + i * 10 + Math.sin(t * 6 + i) * 3, -70 - ((t * 40 + i * 20) % 30), 5 + i, '#e8e8f0', true);
  },
});
