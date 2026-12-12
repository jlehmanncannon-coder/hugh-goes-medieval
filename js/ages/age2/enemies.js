// Age 2 enemies, rebuilt to the Renaissance combat doc: musketeers that punish rhythm-less players and
// get punished during their reload, the Volley Captain, fencers that READ your rhythm and parry it, feint,
// and fleche; alchemists with fire/glue/giggle flasks and an explosive bandolier; clockwork sentries with a
// winding key you can unwind; toy soldiers, the Grand Sentry, the Academy Headmistress and named duelists.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { dist, angleTo, angleDiff, rand, clamp, TAU } from '../../core/math.js';
import { DEFS, defineEnemy, Enemy, Lob, Hazard, fireProj, RED } from '../../enemies/ai.js';
import { W } from '../../enemies/common.js';
import * as D from '../../enemies/draw.js';
import { isA2, a2on, addSmoke, smokeBlocks, BIND_GOLD, FEINT_BLUE, UNBIND, GOLD, INK, pick, A2 } from './core.js';
import { preHitHooks } from './combat.js';
import { Player } from '../../combat/player.js';

// ================================================================== smoke blinds enemies (age 2 / Vellenza)
const origFind = Enemy.prototype.findTarget;
Enemy.prototype.findTarget = function (scene) {
  const t = origFind.call(this, scene);
  if (t && a2on(scene) && !this.def?.seesThroughSmoke && smokeBlocks(scene, this.x, this.y, t.x, t.y, 90)) return null;
  return t;
};

// ================================================================== MUSKETEER (guard)
const M0 = DEFS.musketeer;
const musketShot = (dmg = 34) => ({
  id: 'aimed', type: 'shoot', pose: 'aim', range: [90, 560], windup: [1.1, 1.15], lock: .25, aimTrack: 2.2, active: .1, recover: .55, cd: .4, shots: 1, recoil: 160, color: '#ff9a3d',
  proj: { speed: 900, dmg, poise: 40, knock: 260, kind: 'bullet', r: 6, size: 1.35, sfx: 'gunshot_heavy' },
  wind: (e) => { if (e.volleyCall) e.atk.dur = e.volleyCall; e.volleyCall = 0; },
  begin: (e, s) => {
    s.shake(4, .15); const mx = e.x + Math.cos(e.aimA) * 40, my = e.y + Math.sin(e.aimA) * 40;
    if (a2on(s)) addSmoke(s, mx, my, 56, 4); else G.fx('smoke', s, mx, my - 18, {});
    // firing blind into smoke: wild aim
    const t = e.ai.target; if (t && smokeBlocks(s, e.x, e.y, t.x, t.y, 90)) e.aimA += (rand() - .5) * .7;
  },
});
defineEnemy({
  ...M0, reload: 3.5, keep: [240, 400], seesThroughSmoke: false,
  stats: { hp: 70, speed: 95, poise: 40, r: 14, armor: .1, resist: { fire: 1.2 } },
  attacks: [
    musketShot(),
    { id: 'butt', pose: 'thrust', reach: 58, arc: .9, range: [0, 70], windup: [.32, .36], active: .08, recover: .52, dmg: 14, poise: 20, lunge: 160, cd: 1.6, kind: 'blunt', ammo: false, color: BIND_GOLD },
  ],
  barks: { ...M0.barks, alert: ['Halt in the name of the Duchess!', 'Halt in the name of the paperwork!', 'Is that a demon or a very polite chandelier?', 'Is that... a very shiny monk?'],
    reload: ['Powder... ball... where\'s my ball... Gianni, have you got my ball?', 'Reloading! Nobody move for three and a half seconds!', 'Ram... ram... why is it always ram?'], laugh: ['Ha! A flash in the pan!'] },
});
// the Volley Captain: red sash, calls PRESENT!/FIRE! so the whole line fires together; bayonet lunge (unbindable)
defineEnemy({
  ...DEFS.musketeer, id: 'volley_captain', name: 'Volley Captain', tags: ['guard', 'lawful', 'captain'], lootMult: 2.2,
  stats: { hp: 110, speed: 95, poise: 55, r: 15, armor: .1 },
  attacks: [
    { ...musketShot(36), id: 'aimed_c', weight: .6 },
    { id: 'present', type: 'custom', pose: 'aim', range: [120, 600], windup: [.3, .3], active: .1, recover: 1.2, cd: 7, weight: 3, ammo: false, color: '#ff9a3d', ground: false, aimLine: false,
      cond: (e, s) => squad(e, s).filter(m => m.mag > 0 && !m.atk && m.state === 'chase').length >= 1,
      begin: (e, s) => {
        e.barkText = 'PRESENT!'; e.barkT = 1.4; G.sfx('whistle', { vol: .6 }); s.floatText(e.x, e.y - 80, 'PRESENT!', '#ff9a3d', 22, 1.1);
        const line = squad(e, s).filter(m => m.mag > 0 && !m.atk);
        for (const m of line) { const a = m.def.attacks.find(x => x.type === 'shoot'); if (a) { m.volleyCall = 1.1; m.ai.target = e.ai.target; m.startAttack(a, s); } }
        e.later = 1.1; e.volleyLine = line.length;
        if (s.player) s.player.a2volleyWarn = 1.1;
      } },
    { id: 'bayonet', pose: 'thrust', reach: 70, arc: .5, range: [0, 80], windup: [.45, .45], active: .12, recover: .6, dmg: 22, poise: 30, lunge: 420, cd: 2.5, kind: 'pierce', unblockable: true, ammo: false, color: UNBIND, bark: 'bayonet' },
  ],
  barks: { ...DEFS.musketeer.barks, alert: ['Line! Form a line!', 'Squad! A shiny one!', 'By the numbers, gentlemen!'], bayonet: ['Cold steel!'], death: ['Tell the line... to stay in line...'] },
  draw(ctx, e, t, P) { M0.draw(ctx, e, t, P); D.bar(ctx, -9, -34, 9, -22, '#e0364c', 4); D.ell(ctx, 6, -66, 4, 12, '#fff', -.3); },
});
function squad(e, s) { return s.entities.filter(m => m !== e && !m.dead && m.isEnemyAI && (m.kind === 'musketeer') && dist(m.x, m.y, e.x, e.y) < 600); }
// musketeers are vulnerable while reloading: x1.3 damage, and a solid hit makes them drop the rammer
preHitHooks.push((t, info, s) => {
  if (!t.isEnemyAI || !(t.kind === 'musketeer' || t.kind === 'volley_captain') || t.state !== 'reload' || info.owner?.team !== 'player') return;
  info.dmg *= 1.3;
  if ((info.poise ?? info.dmg) >= 20 && t.ai.reloadStarted) { t.ai.reloadT = (t.def.reload || 3.5); s?.floatText(t.x, t.y - 70, 'dropped the rammer!', '#ffc53d', 13, .8); }
});

// ================================================================== FENCER (reads your rhythm)
const F0 = DEFS.fencer;
function readAndParry(e, info, s) {
  if (info.projectile || info.hazard || info.unblockable || info.crit || info.a2flourish) return null;
  const src = info.owner; if (!(src instanceof Player)) return null;
  if (e.staggerT > 0 || e.riposteT > 0 || (e.atk && e.atk.phase !== 'windup')) return null;
  if (Math.abs(angleDiff(e.face, angleTo(e.x, e.y, src.x, src.y))) > 1.1) return null;
  // rhythm memory: three hits with the same gap (+-80 ms) = "I've read you"
  const now = G.time, gap = now - (e.a2lastHitT ?? -9);
  if (gap > .08) { if (e.a2lastGap != null && Math.abs(gap - e.a2lastGap) < .08 && gap < 1.2) e.a2readCount = (e.a2readCount || 0) + 1; else e.a2readCount = 0; e.a2lastGap = gap; e.a2lastHitT = now; }
  const need = e.a2readNeed ?? 2;
  const slowOld = src.atk && !src.weapon?.a2 && src.weapon?.id !== 'saber' && src.weapon?.id !== 'fists' && (src.atk.sw?.wind >= .2 || src.atk.kind === 'heavy');
  if ((e.a2readCount || 0) < need && !slowOld) return null;
  if (e.parryCd > 0) return null;
  e.parryCd = 2; e.a2readCount = 0; e.cancelAttack();
  G.sfx('parry'); G.fx('parry', s, (e.x + src.x) / 2, (e.y + src.y) / 2 - 20, {}); s.floatText(e.x, e.y - e.headH - 4, slowOld ? 'TOO SLOW, DARLING' : 'READ YOU!', '#9ad8ff', 17, 1);
  e.mark('!', .6); e.bark('touche', 1, true);
  src.stagger?.(.55); src.riposteT = .5;
  const rip = e.def.attacks.find(a => a.id === 'riposte'); e.ai.target = src; if (rip) e.startAttack(rip, s);
  return { hit: false, blocked: true, parried: true, parriedBy: e };
}
const fencerAttacks = (m = 1) => [
  { id: 'thrust', pose: 'thrust', reach: 78, arc: .45, range: [0, 84], windup: [.26 * m, .3 * m], active: .06, recover: .34, dmg: 14, poise: 14, lunge: 260, cd: 1.1, kind: 'pierce', color: BIND_GOLD, chain: 'thrust_b', chainP: .4 },
  { id: 'thrust_b', pose: 'thrust', reach: 78, arc: .45, range: [0, 0], windup: [.22 * m, .26 * m], active: .06, recover: .4, dmg: 14, poise: 14, lunge: 260, cd: 1, kind: 'pierce', weight: 0, color: BIND_GOLD },
  { id: 'feint', pose: 'thrust', reach: 10, arc: .1, range: [0, 90], windup: [.15, .15], active: .02, recover: .2, dmg: 0, poise: 0, lunge: 40, cd: 3.5, kind: 'pierce', color: FEINT_BLUE, weight: .7, fx: false, chain: 'thrust', chainP: 1,
    begin: (e, s) => { e.atk.hitSet = new Set([s.player]); s.floatText(e.x, e.y - e.headH - 2, 'feint!', FEINT_BLUE, 12, .5); } },
  { id: 'advance', pose: 'thrust', reach: 78, arc: .5, range: [90, 170], windup: [.42 * m, .45 * m], active: .12, recover: .6, dmg: 20, poise: 24, lunge: 640, cd: 3, kind: 'pierce', color: BIND_GOLD, creep: -40, bark: 'fleche' },
  { id: 'fleche', pose: 'thrust', reach: 80, arc: .5, range: [110, 230], windup: [.5, .5], active: .3, recover: .8, dmg: 24, poise: 30, lunge: 820, cd: 6, kind: 'pierce', unblockable: true, color: UNBIND, weight: .8, bark: 'fleche',
    end: (e, s, A) => { if (!A.hitSet.has(s.player)) { e.riposteT = .8; s.floatText(e.x, e.y - e.headH, 'overshot!', '#ffc53d', 13, .6); } } },
  { id: 'riposte', pose: 'thrust', reach: 74, arc: .7, range: [0, 0], windup: .32, active: .1, recover: .6, dmg: 26, poise: 30, lunge: 300, cd: 0, kind: 'pierce', weight: 0, track: 8, color: BIND_GOLD },
];
defineEnemy({
  ...F0, a2reads: true, engage: 78, ring: 110,
  stats: { hp: 90, speed: 150, poise: 35, r: 13 },
  dodge: { chance: .35, cd: 2.6, speed: 430, afterHit: .2 },
  beforeHit: (e, info, s) => isA2() || s?.regionId === 'vellenza' ? readAndParry(e, info, s) : F0.beforeHit?.(e, info, s),
  attacks: fencerAttacks(),
  tick(e, s, dt) {
    F0.tick?.(e, s, dt);
    // a loaded, raised pistol makes them nervous: 50% chance to back off out of range
    const p = s.player; if (p && !e.atk && e.state === 'chase' && (e.a2nervousCd = (e.a2nervousCd || 0) - dt) <= 0) { e.a2nervousCd = 1.5; if (G.state.player.mags?.flintlock > 0 && p.lockTarget === e && rand() < .5) e.ai.retreatT = .8; }
  },
  barks: { ...F0.barks, alert: ['En garde! Which means "please hold".', 'My blade is faster than your apology!', 'A duel! How delightful!'], feinted: ['Oh, you *cad*.', 'A feint! How vulgar. How effective.'], death: ['Tell my tailor... the trousers... were too tight...', 'Beaten... by a kettle...'] },
});

// duelists & named fencers: a fencer with stats, colors and one quirk (opts.duelist)
function fencerLook(c) {
  return (ctx, e, t, P) => {
    const ready = e.parryCd <= 0 && !P.A;
    D.human(ctx, P, { skin: c.skin || '#f4d0a8', body: c.body, body2: c.body2, legs: c.legs || '#2a2a3a', boots: '#1a1a22', torsoW: 20, rest: ready ? -.15 : -.6,
      weapon: (cx, P) => { W.rapier(cx, P); if (ready && !D.S.flash && Math.sin(P.t * 5) > .7) D.glint(cx, 38, 0, 6, '#fff'); if (c.fan && !e.fanOpen) D.poly(cx, [-6, 6, 8, 16, -10, 18], '#c8ccd8'); },
      back: (cx, P, w, h) => D.poly(cx, [-w / 2, -h + 2, -w / 2 - 10 - P.walk * 4, -2, -w / 2 + 2, -4], c.cape || c.body2),
      torso: (cx, P, w, h) => { if (c.sash) D.bar(cx, -w / 2, -h + 2, w / 2, -4, c.sash, 4); },
      face: (cx, P, x, y, r) => { if (c.mask) D.bar(cx, x - r * .2, y - r * .1, x + r, y - r * .1, '#1b1426', 5); D.mouth(cx, x + r * .45, y + r * .55, P, 4); },
      hat: (cx, P, x, y, r) => { D.ell(cx, x - r * .1, y - r * .75, r * 1.1, r * .45, c.hat || c.body2, -.25); cx.save(); cx.translate(x - r * .7, y - r * .9); cx.rotate(-2.6); D.ell(cx, 0, -8 - (c.plume || 0), 3, 9 + (c.plume || 0), c.feather || '#ffc53d'); cx.restore(); } });
    if (c.fan && e.fanOpen) { ctx.save(); ctx.translate(10, -30); for (let i = -3; i <= 3; i++) { ctx.save(); ctx.rotate(i * .22); D.poly(ctx, [0, 0, 18, -4, 18, 4], '#d8dce8'); ctx.restore(); } ctx.restore(); }
    if (c.dual && e.phase2) { ctx.save(); ctx.translate(-8, -24); ctx.rotate(.4); W.rapier(ctx, P); ctx.restore(); }
  };
}
const DUELIST_DEFAULT = { body: '#f4ecdc', body2: '#3a6a9a' };
defineEnemy({
  ...DEFS.fencer, id: 'duelist', name: 'Duelist', a2reads: true, loot: false, noLeash: true,
  init(e, s, o) {
    const d = o.duelist || {}; e.parryCd = 0; e.duel = d; e.name = d.name || 'Duelist'; e.kind = o.kindAs || 'duelist';
    const hp = d.hp || 130; e.maxHp = e.hp = hp; e.maxPoise = e.poise = d.poise || 45; e.speed = d.speed || 150;
    e.a2readNeed = d.readNeed ?? 2; e.a2wrongFootMult = d.wrongFoot || 1; e.look = { ...DUELIST_DEFAULT, ...(d.look || {}) }; e.drawFn = fencerLook(e.look);
    e.yieldAt = d.yieldAt ?? 0; e.lines = d.lines || null; e.fanOpen = !!d.fan; e.mirror = !!d.mirror;
    if (d.windMult) { e.atkMult = d.windMult; }
  },
  tick(e, s, dt) {
    if (e.parryCd > 0) e.parryCd -= dt;
    const d = e.duel || {};
    if (d.philosopher && !e.atk && e.state === 'chase' && (e.argueCd = (e.argueCd ?? 6) - dt) <= 0) { e.argueCd = 7 + rand() * 3; e.stagger(1.8); e.riposteT = 1.8; e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .1); e.barkText = pick(['But what IS a sword, really?', 'Define "stab".', 'If I parry and no one sees...', 'Consider: am I losing, or are you winning?']); e.barkT = 2; }
    if (d.poet && e.atk && e.atk.phase === 'windup' && e.atk.t < .02) { e.barkText = pick(['Thy end draws near, I swear by my... DEAR!', 'Roses are red, and so is your... HEAD!', 'A sword, a rhyme, and now it\'s... TIME!']); e.barkT = 1.2; }
    if (d.fan) { e.fanOpen = e.staggerT <= 0 && e.riposteT <= 0; for (const sm of s.entities) if (sm.tags?.has('a2_smoke') && dist(sm.x, sm.y, e.x, e.y) < 160) sm.life -= dt; }
    if (e.yieldAt && e.hp <= e.maxHp * e.yieldAt && !e.yielded) { e.yielded = true; bus.emit('a2:duelist_yield', { e, scene: s }); }
  },
  beforeHit(e, info, s) {
    const d = e.duel || {};
    if (d.fan && e.fanOpen && info.projectile && Math.abs(angleDiff(e.face, angleTo(e.x, e.y, info.projectile.x, info.projectile.y))) < 1.2) { G.sfx('block'); s.floatText(e.x, e.y - 70, 'FAN BLOCK', '#d8dce8', 15, .7); G.fx('sparks', s, e.x, e.y - 30, { n: 8 }); return { hit: false, blocked: true }; }
    if (e.yielded && info.owner instanceof Player) { bus.emit('a2:hit_yielded', { e, scene: s }); }
    return readAndParry(e, info, s);
  },
  attacks: fencerAttacks(.92).concat([
    { id: 'fan_throw', type: 'custom', pose: 'throw', range: [120, 360], windup: [.9, .9], active: .1, recover: .6, cd: 6, color: UNBIND, cond: (e) => !!e.duel?.fan,
      begin: (e, s) => { const a = angleTo(e.x, e.y, s.player.x, s.player.y); fireProj(e, s, a, { speed: 380, dmg: 16, kind: 'slash', r: 9, life: 1.8, color: '#d8dce8', deflectable: true, onExpire: null }); e.fanOpen = false; } },
  ]),
  draw(ctx, e, t, P) { (e.drawFn || fencerLook(DUELIST_DEFAULT))(ctx, e, t, P); },
  barks: { ...DEFS.fencer.barks, feinted: ['Oh, you *cad*.', 'Wrong-footed! In front of everyone!'] },
});

// ================================================================== ACADEMY HEADMISTRESS (mini-boss, r_s9)
defineEnemy({
  ...DEFS.duelist, id: 'academy_headmistress', name: 'Signora Tessera Lamafina', loot: false,
  init(e, s, o) { DEFS.duelist.init(e, s, { duelist: { name: 'Signora Tessera Lamafina', hp: 600, poise: 80, readNeed: 2, look: { body: '#2a2a3a', body2: '#b8577a', hat: '#2a2a3a', feather: '#fff4dc', sash: '#ffc53d', plume: 6, dual: true }, yieldAt: .05 } }); e.kind = 'academy_headmistress'; e.knockResist = .5; e.scale = 1.12; },
  tick(e, s, dt) {
    DEFS.duelist.tick(e, s, dt);
    if (!e.phase2 && e.hp < e.maxHp * .5) { e.phase2 = true; e.barkText = 'Lesson two: there are TWO of these.'; e.barkT = 2.4; G.sfx('parry'); s.floatText(e.x, e.y - 90, 'SECOND RAPIER!', GOLD, 20, 1.2); e.stagger(.6); }
  },
  attacks: fencerAttacks(.85).concat([
    { id: 'paired', pose: 'thrust', reach: 80, arc: .5, range: [0, 90], windup: [.3, .32], active: .06, recover: .18, dmg: 15, poise: 16, lunge: 240, cd: 2.2, kind: 'pierce', color: BIND_GOLD, weight: 2.5, chain: 'paired2', chainP: 1, cond: e => e.phase2 },
    { id: 'paired2', pose: 'thrust', reach: 80, arc: .5, range: [0, 0], windup: [.18, .18], active: .06, recover: .5, dmg: 15, poise: 16, lunge: 240, cd: 0, kind: 'pierce', color: BIND_GOLD, weight: 0 },
  ]),
  barks: { alert: ['Posture! Measure! Begin!'], touche: ['Predictable. Again.', 'You telegraph like a church bell.'], feinted: ['Good. GOOD. Again.'], hurt: ['Acceptable.', 'Better.'], death: ['You may... graduate...'] },
});

// ================================================================== ALCHEMIST BOMBER
const A0 = DEFS.alchemist_bomber;
const FLASK = {
  fire: { col: '#ff8a2a', glow: '#ffd23a', dmg: 22, blast: 60, land(s, f) { s.add(new Hazard({ x: f.x, y: f.y, r: 46, life: 4, dmg: 6, kind: 'fire', team: f.team })); } },
  glue: { col: '#7ad04a', glow: '#c8ff8a', dmg: 0, blast: 70, land(s, f) { s.add(new Glue(f.x, f.y, 70, 5, f.team)); } },
  giggle: { col: '#ff7ad8', glow: '#ffd0f0', dmg: 0, blast: 80, land(s, f) { s.add(new Giggle(f.x, f.y, 80, 4)); } },
};
class Flask extends Lob {
  constructor(o) { super({ ...o, look: 'flask' }); this.ft = o.ft; }
  land(scene) {
    const F = FLASK[this.ft] || FLASK.fire; this.dead = true;
    if (F.dmg) scene.hit({ owner: this.owner?.dead ? this : this.owner, team: this.team, shape: 'circle', x: this.x, y: this.y, r: F.blast, dmg: this.dmg, poise: this.dmg * 1.4, knock: 300, kind: 'explosion', hitSet: new Set() });
    G.fx(F.dmg ? 'explosion' : 'goo', scene, this.x, this.y, { r: F.blast * .7, n: 14, color: F.col }); G.sfx(F.dmg ? 'explosion' : 'hit');
    F.land(scene, this);
  }
  draw(ctx, scene) {
    const t = scene.time, F = FLASK[this.ft] || FLASK.fire; ctx.save(); ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, TAU); ctx.fill();
    ctx.translate(0, -this.z); ctx.rotate(t * 8); D.setLook(false);
    D.ell(ctx, 0, 2, 7, 7, F.col); D.rrect(ctx, -2.5, -9, 5, 6, 1.5, '#c8a878'); if (t * 14 % 2 < 1) D.glint(ctx, 0, -11, 5, F.glow);
    ctx.restore();
  }
}
class Glue extends Entity {
  constructor(x, y, r, life, team) { super({ x, y, r, body: false, solid: false, autoMove: false, layer: 0, hp: null }); this.life = this.max = life; }
  update(dt, s) { this.life -= dt; if (this.life <= 0) this.dead = true; const p = s.player; if (p && dist(p.x, p.y, this.x, this.y) < this.r) { p._glueT = .25; } }
  draw(ctx) { ctx.save(); ctx.globalAlpha = Math.min(1, this.life / .6) * .75; ctx.fillStyle = '#6aa83a'; ctx.beginPath(); ctx.ellipse(0, 0, this.r, this.r * .55, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke(); ctx.fillStyle = '#c8ff8a'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(Math.cos(i * 1.7) * this.r * .5, Math.sin(i * 1.7) * this.r * .25, 3, 0, TAU); ctx.fill(); } ctx.restore(); }
}
class Giggle extends Entity {
  constructor(x, y, r, life) { super({ x, y, r, body: false, solid: false, autoMove: false, layer: 2, hp: null }); this.life = this.max = life; }
  update(dt, s) { this.life -= dt; if (this.life <= 0) this.dead = true; const p = s.player; if (p && dist(p.x, p.y, this.x, this.y) < this.r) { if (!(p._giggleT > 0)) s.floatText(p.x, p.y - 60, pick(['This is not funny. Hee.', 'This is a stress test. Hee hee.', 'Hee. Logging this. Hee.']), '#ff9ae0', 13, 1.4); p._giggleT = .3; } }
  draw(ctx, s) { ctx.save(); ctx.globalAlpha = Math.min(1, this.life / .6) * .45; for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#ffb0e8' : '#ff8ad8'; ctx.beginPath(); ctx.arc(Math.cos(i + s.time * .5) * this.r * .5, -14 + Math.sin(i * 1.3) * this.r * .3, this.r * .4, 0, TAU); ctx.fill(); } ctx.restore(); }
}
function throwFlask(e, s, ft, n = 1) {
  const t = e.ai.target || s.player; if (!t) return;
  for (let i = 0; i < n; i++) {
    const sp = 40, tx = t.x + (t.vx || 0) * .25 + (rand() - .5) * sp * (i ? 3 : 1), ty = t.y + (t.vy || 0) * .25 + (rand() - .5) * sp * (i ? 3 : 1);
    const F = FLASK[ft]; s.add(new Flask({ x: e.x + Math.cos(e.face) * 10, y: e.y, tx, ty, T: .9 + i * .12, H: 90, owner: e, team: e.team, blast: F.blast, dmg: F.dmg * (e.dmgMult || 1), kind: 'explosion', ft, deflectable: true }));
  }
  G.sfx('swing');
}
defineEnemy({
  ...A0, keep: [200, 320],
  stats: { hp: 50, speed: 110, poise: 15, r: 13, resist: { fire: .5, explosion: .5 } },
  attacks: [
    { id: 'fire', type: 'custom', pose: 'throw', range: [80, 400], windup: [.6, .6], active: .1, recover: .55, cd: 2.2, color: '#ff8a2a', begin: (e, s) => throwFlask(e, s, 'fire'), bark: 'throw' },
    { id: 'glue', type: 'custom', pose: 'throw', range: [80, 380], windup: [.6, .6], active: .1, recover: .6, cd: 5, color: '#7ad04a', begin: (e, s) => throwFlask(e, s, 'glue') },
    { id: 'giggle', type: 'custom', pose: 'throw', range: [80, 380], windup: [.7, .7], active: .1, recover: .6, cd: 8, color: '#ff7ad8', weight: .7, begin: (e, s) => throwFlask(e, s, 'giggle') },
    { id: 'triple', type: 'custom', pose: 'throw', range: [100, 400], windup: [.9, .9], active: .1, recover: .9, cd: 6, color: '#ff8a2a', weight: .8, begin: (e, s) => throwFlask(e, s, 'fire', 3), bark: 'triple', cond: (e, s) => s.entities.filter(o => o.isEnemyAI && !o.dead && o !== e && dist(o.x, o.y, e.x, e.y) < 500).length < 2 },
    { id: 'stab', pose: 'thrust', reach: 46, arc: .7, range: [0, 50], windup: [.24, .24], active: .06, recover: .3, dmg: 10, lunge: 120, cd: 2, kind: 'pierce', color: BIND_GOLD,
      after: (e, s) => { e.ai.fleeT = 1.5; e.setState('flee'); addSmoke(s, e.x, e.y, 60, 3); } },
  ],
  barks: { ...A0.barks, alert: ['For science!', 'Stand still, I\'m testing something!', 'A test subject!'], throw: ['For science!', 'That one was supposed to do that!', 'Catch!'] },
});
// the bandolier: a pistol ball from the side or behind detonates it (hurts his friends too)
preHitHooks.push((t, info, s) => {
  if (t.kind !== 'alchemist_bomber' || t.dead || info.kind !== 'bullet' || !(info.owner instanceof Player) || !s) return;
  const src = info.projectile || info.owner; const off = Math.abs(angleDiff(t.face, angleTo(t.x, t.y, src.x, src.y)));
  if (off < 1.05) return;
  s.floatText(t.x, t.y - 70, 'BANDOLIER!', '#ff8a2a', 18, 1);
  setTimeout(() => { if (!s) return; s.hit({ owner: info.owner, team: 'player', shape: 'circle', x: t.x, y: t.y, r: 90, dmg: 60, poise: 60, knock: 420, kind: 'explosion', hitSet: new Set() }); G.fx('explosion', s, t.x, t.y, { r: 90 }); G.sfx('explosion'); s.shake(10, .3); }, 0);
  info.dmg = Math.max(info.dmg, 999);
});

// ================================================================== CLOCKWORK SENTRY (the key)
const C0 = DEFS.clockwork_sentry;
function sentryKey(e, s, dt, o = {}) {
  e.wind = e.wind ?? (o.runDown || 9);
  if (e.unwindT > 0) { e.unwindT -= dt; if (s.player) { s.player.vx = s.player.vy = 0; } if (e.unwindT <= 0) finishUnwind(e, s); return; }
  if (e.staggerT <= 0 && !e.unwound) e.wind -= dt;
  if (e.wind <= 0 && !e.unwound) { e.wind = 0; e.unwound = true; e.cancelAttack(); e.stagger(2.2); e.riposteT = 2.2; e.barkText = '*tick... tick... ...rewinding*'; e.barkT = 2; e.selfRewind = 2.2; }
  if (e.unwound) { e.selfRewind -= dt; if (e.selfRewind <= 0) { e.unwound = false; e.wind = o.runDown || 9; G.sfx('reload', { pitch: .6 }); } }
  // F: Unwind from behind
  const p = s.player; e.interact = null;
  if (p && !e.dead && !p.dying) {
    const behind = Math.abs(angleDiff(e.face, angleTo(e.x, e.y, p.x, p.y))) > 2.0, d = dist(p.x, p.y, e.x, e.y);
    if (behind && d < e.r * e.scale + 44) e.interact = { label: R.crewApi?.has?.('lucia') && e.staggerT > 0 ? 'Press the "OFF" key (Lucia\'s label)' : 'Unwind the key', range: 70, fn: () => unwind(e, s, o) };
  }
}
function unwind(e, s, o) {
  const p = s.player; if (!p || e.dead || e.unwindT > 0) return;
  if (R.crewApi?.has?.('lucia') && e.staggerT > 0 && !o.keys) { s.floatText(e.x, e.y - 80, 'OFF.', GOLD, 22, 1.2); G.sfx('ui_close'); if (e.loot) e.loot.iron = [2, 4]; e.takeHit({ dmg: 9999, kind: 'blunt', owner: p, angle: 0 }, s); return; }
  p.frozen = true; p.vx = p.vy = 0; G.sfx('reload', { pitch: .5 }); e.unwindT = G.state?.tech?.t2_escapement ? .3 : .6; e.unwindO = o;
}
function finishUnwind(e, s) {
  const p = s.player, o = e.unwindO || {}; if (p) p.frozen = false; if (e.dead) return;
  if (o.keys) { e.keysLeft = (e.keysLeft ?? o.keys) - 1; s.floatText(e.x, e.y - 90, e.keysLeft > 0 ? `KEY ${o.keys - e.keysLeft}/${o.keys} UNWOUND` : 'BOTH KEYS!', GOLD, 16, 1); if (e.keysLeft > 0) { e.stagger(1.5); e.riposteT = 1.5; return; } e.keysLeft = o.keys; }
  e.cancelAttack(); e.stagger(5); e.riposteT = 5; e.unwound = false; e.wind = (o.runDown || 9);
  s.floatText(e.x, e.y - 80, "I've taken the liberty of turning you off and on again.", '#9fffe8', 13, 2);
  bus.emit('a2:unwound', { e, scene: s });
}
const sentryAttacks = [
  { id: 'hammer', pose: 'overhead', reach: 74, arc: 1.4, range: [0, 78], windup: [.7, .72], active: .12, recover: .7, dmg: 30, poise: 40, lunge: 100, cd: 2.2, kind: 'blunt', heavy: true, track: 1.6, color: BIND_GOLD },
  { id: 'double', pose: 'overhead', reach: 74, arc: 1.4, range: [0, 78], windup: [.9, .9], active: .12, recover: .3, dmg: 30, poise: 40, lunge: 100, cd: 4, kind: 'blunt', heavy: true, color: BIND_GOLD, chain: 'hammer2', chainP: 1 },
  { id: 'hammer2', pose: 'overhead', reach: 74, arc: 1.4, range: [0, 0], windup: [.25, .25], active: .12, recover: .9, dmg: 30, poise: 40, lunge: 100, cd: 0, kind: 'blunt', heavy: true, color: BIND_GOLD, weight: 0 },
  { id: 'spin', pose: 'spin', reach: 90, arc: 6.3, range: [0, 90], windup: [1.1, 1.1], active: .9, recover: 1.2, dmg: 22, poise: 30, lunge: 0, lungeHold: 40, rehit: .3, cd: 7, kind: 'blunt', bark: 'spin', showCircle: true, off: 0, unblockable: true, color: UNBIND,
    end: (e, s) => { G.fx('smoke', s, e.x, e.y - 40, {}); e.riposteT = 1.2; e.bark('overheat', 1, true); } },
  { id: 'vent', type: 'slam', pose: 'idle', reach: 70, range: [0, 120], windup: [.5, .5], active: .6, recover: .4, dmg: 12, poise: 10, knock: 260, cd: 3, kind: 'fire', color: UNBIND, ground: false,
    cond: (e, s, t) => (e.wind ?? 9) > 4.5 && Math.abs(angleDiff(e.face, angleTo(e.x, e.y, t.x, t.y))) > 2.2, off: -40,
    begin: (e, s) => { const x = e.x - Math.cos(e.face) * 40, y = e.y - Math.sin(e.face) * 40; for (let i = 0; i < 10; i++) s.particles.push({ x, y, vx: -Math.cos(e.face) * 120 + (rand() - .5) * 80, vy: -Math.sin(e.face) * 120 + (rand() - .5) * 80, life: .7, max: .7, size: 12, color: 'rgba(240,240,250,.6)', grav: -40, top: true }); s.floatText(e.x, e.y - 80, 'HISSS', '#fff', 13, .5); } },
];
defineEnemy({
  ...C0, turn: 1.6,
  stats: { hp: 220, speed: 60, poise: 120, poiseRegen: 30, r: 18, armor: .4, knockResist: .9, mass: 6, resist: { pierce: .5, bullet: .7, blunt: 1.5, explosion: 1.3 } },
  tick(e, s, dt) { sentryKey(e, s, dt); },
  beforeHit(e, info, s) {
    const src = info.projectile || info.owner; if (!src) return null;
    const off = Math.abs(angleDiff(e.face, angleTo(e.x, e.y, src.x, src.y)));
    if (off > 2.1) {
      info.dmg = (info.dmg || 0) * 2; info.poise = (info.poise ?? info.dmg) * 2;
      s.floatText(e.x, e.y - e.headH - 6, 'KEY HIT!', GOLD, 16, .9); G.fx('sparks', s, e.x - Math.cos(e.face) * e.r, e.y - Math.sin(e.face) * e.r - 26, { n: 10 });
      if (info.kind === 'bullet' && off > 2.35) { e.cancelAttack(); e.stagger(3); e.riposteT = 3; s.floatText(e.x, e.y - e.headH - 26, 'STALLED', '#9fffe8', 15, 1); }
    }
    return null;
  },
  attacks: sentryAttacks,
  barks: { ...C0.barks, alert: ['INTRUDER. INTRUDER. NICE HAT. INTRUDER.', 'TICK. TOCK. HALT.', 'YOUR BEATING IS IMPORTANT TO US.'] },
});
defineEnemy({
  ...DEFS.clockwork_sentry, id: 'grand_sentry', name: 'Grand Sentry', scale: 1.7, lootMult: 4,
  stats: { hp: 420, speed: 55, poise: 180, poiseRegen: 30, r: 24, armor: .4, knockResist: .95, mass: 12, resist: { pierce: .5, bullet: .7, blunt: 1.5, explosion: 1.3 } },
  tick(e, s, dt) { sentryKey(e, s, dt, { keys: 2, runDown: 11 }); },
  barks: { alert: ['GRAND. SENTRY. ACTIVE.', 'THE CAUSEWAY IS CLOSED. FOREVER. OR UNTIL TUESDAY.'], spin: ['WHIRRRRRRRR!'], overheat: ['*DING*'], hurt: ['CLONK.'], death: ['*a very long, very sad sproing*'] },
});

// ================================================================== TOY SOLDIER ("Patent Pending")
defineEnemy({
  id: 'toy_soldier', name: 'Wind-up Toy Soldier', age: 2, style: 'melee', sight: 600, engage: 30, ring: 40, noLeash: true, loot: false, scale: .62, bleed: 'sparks', deathFx: 'sparks',
  stats: { hp: 20, speed: 90, poise: 5, r: 10 }, headH: 34,
  attacks: [{ id: 'boom', type: 'custom', pose: 'windup', range: [0, 46], windup: [.6, .6], active: .05, recover: .1, cd: 9, color: UNBIND,
    begin: (e, s) => { s.hit({ owner: e, team: 'enemy', shape: 'circle', x: e.x, y: e.y, r: 40, dmg: 15, poise: 20, knock: 300, kind: 'explosion', hitSet: new Set() }); G.fx('explosion', s, e.x, e.y, { r: 40 }); G.sfx('explosion', { vol: .5 }); e.loot = null; e.takeHit({ dmg: 999, kind: 'explosion', owner: null, angle: 0 }, s); } }],
  barks: { alert: ['HUP. HUP.', 'FOR THE MAESTRO!'], death: ['*boing*'] },
  draw(ctx, e, t, P) {
    D.human(ctx, P, { skin: '#f0c8a0', body: '#c03040', body2: '#2a3a8a', legs: '#2a3a8a', boots: '#1a1a22', rest: -.4, weapon: W.musket,
      back: (c, P, w, h) => { c.save(); c.translate(-w / 2 - 3, -h * .55); c.rotate(t * 6); D.bar(c, -7, 0, 7, 0, '#c8a040', 3); c.restore(); },
      hat: (c, P, x, y, r) => D.rrect(c, x - r * .6, y - r * 1.9, r * 1.2, r * 1.2, 2, '#1b1426') });
  },
});

// ================================================================== gilded whelp (wears a tiny ruff; its fire ignites smoke)
R.enemies.gilded_whelp = (scene, x, y, opts = {}) => {
  const e = R.enemies.dragon_whelp(scene, x, y, { ...opts, age: 2 }); e.name = 'Gilded Whelp'; e.gilded = true; if (e.loot) e.loot.gold = [e.loot.gold[0] + 20, e.loot.gold[1] + 20];
  const draw = e.draw.bind(e); e.draw = (ctx, sc) => { draw(ctx, sc); ctx.save(); ctx.translate(0, -(e.z || 0) - 26); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; D.setLook(false); D.ell(ctx, Math.cos(a) * 8, Math.sin(a) * 3, 4, 3, '#fff4dc'); } ctx.restore(); };
  return e;
};
// whelp fire detonates black-powder smoke
R.systems.push({
  id: 'a2_enemies',
  update(dt, s) {
    if (!a2on(s)) return;
    const p = s.player; if (p) { if (p._glueT > 0) p._glueT -= dt; if (p._giggleT > 0) { p._giggleT -= dt; p.stamina = Math.max(0, p.stamina - 22 * dt); } if (p.a2volleyWarn > 0) p.a2volleyWarn -= dt; }
    // bat flasks & bombs back: a melee swing near a falling flask sends it home
    if (p && p.state === 'attack' && p.atk && p.weapon?.type === 'melee') {
      const A = p.atk, act = A.t >= A.sw.wind - .02 && A.t <= A.sw.wind + A.sw.act + .04;
      if (act) for (const l of s.entities) {
        if (!l.isLob || l.dead || l.team === 'player' || l.batted) continue; const k = l.t / l.T;
        if (k > .45 && dist(p.x, p.y, l.x, l.y) < (p.weapon.reach || 50) + 26) { l.batted = true; l.deflect(p, angleTo(p.x, p.y, l.x, l.y)); s.floatText(p.x, p.y - 70, 'RETURN TO SENDER!', GOLD, 15, 1); G.sfx('parry', { pitch: 1.3 }); R.a2?.gainPanache?.(p, 10, s, 'bat'); }
      }
    }
    for (const e of s.entities) {
      if (e.dead || !e.gilded || !e.breath) continue;
      for (const sm of s.entities) if (!sm.dead && sm.tags?.has('a2_smoke') && dist(sm.x, sm.y, e.x + Math.cos(e.face) * 80, e.y + Math.sin(e.face) * 80) < sm.cr + 40) {
        sm.dead = true; s.hit({ owner: e, team: 'wild', shape: 'circle', x: sm.x, y: sm.y, r: 56, dmg: 30, poise: 30, knock: 300, kind: 'explosion', hitSet: new Set([e]) }); G.fx('explosion', s, sm.x, sm.y, { r: 56 }); G.sfx('explosion');
      }
    }
  },
  drawScreen(ctx, s) {
    const p = s.player; if (!p || !(p.a2volleyWarn > 0)) return;
    const a = .4 + .4 * Math.sin(s.time * 30); ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#ff6a3d';
    for (const [x, y, r] of [[20, G.h / 2, 0], [G.w - 20, G.h / 2, Math.PI], [G.w / 2, 20, Math.PI / 2], [G.w / 2, G.h - 20, -Math.PI / 2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); ctx.moveTo(-12, -18); ctx.lineTo(10, 0); ctx.lineTo(-12, 18); ctx.closePath(); ctx.fill(); ctx.restore(); }
    ctx.restore();
  },
});
// glue slows Hugh, giggle gas drains stamina (player wrappers live in combat.js; this adds the slow)
const origMS = Player.prototype.moveSpeed;
Player.prototype.moveSpeed = function () { let s = origMS.call(this); if (this._glueT > 0 && a2on()) s *= .5; return s; };

// ================================================================== spawn tables & camps for this age (doc §10)
R.spawnTables[2] = [{ id: 'musketeer', weight: 4, group: [2, 3] }, { id: 'fencer', weight: 4, group: [1, 2] }, { id: 'alchemist_bomber', weight: 3, group: [1, 2] }, { id: 'clockwork_sentry', weight: 1.5, group: [1, 1] }, { id: 'gilded_whelp', weight: .7, group: [1, 2] }];
import { CAMPS } from '../../enemies/spawn.js';
CAMPS[2] = [
  { name: 'Guard post', w: 4, m: [['musketeer', 2, 3], ['fencer', 1, 1]] },
  { name: 'Volley line', w: 2, m: [['volley_captain', 1, 1], ['musketeer', 2, 3]] },
  { name: 'Duelling club', w: 3, m: [['fencer', 2, 3]] },
  { name: 'Laboratory (unlicensed)', w: 3, m: [['alchemist_bomber', 2, 2], ['clockwork_sentry', 0, 1], ['fencer', 0, 1]] },
  { name: 'Clockwork patrol', w: 2, m: [['clockwork_sentry', 1, 1], ['musketeer', 1, 2]] },
  { name: 'Escaped experiment', w: 1, m: [['gilded_whelp', 1, 2], ['alchemist_bomber', 1, 1]] },
];
R.a2 = Object.assign(R.a2 || {}, { Flask, throwFlask });
