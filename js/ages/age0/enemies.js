// Age 0 enemy upgrades (gated to the Muck Ages / bogmire): disarm + Flustered, junk drops, elites,
// goblin pickpocketing at 5%, muck knight shields + mud stomps, whelp grounding, peasant morale,
// status effects from Snaps (bleed, slaw-blind, distraction), and the Goblin Bigboss mini-boss.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Projectile } from '../../core/projectile.js';
import { angleTo, angleDiff, dist, clamp } from '../../core/math.js';
import { Enemy, DEFS, defineEnemy, RED, YELLOW } from '../../enemies/ai.js';
import { W, steal, frontalBlock, tickGuard } from '../../enemies/common.js';
import * as DR from '../../enemies/draw.js';
import { GOLD, PAPER, TAU, rand, pickOne, isMuck, A0, hughBark } from './util.js';
import { dropJunk, junkPick, JunkProp, drawJunk } from './junk.js';
import { spawnMuck } from './muck.js';
import { BARK } from './makedo.js';

R.a0 = R.a0 || {};
const AGE0 = ['peasant_mob', 'bandit', 'bog_goblin', 'wolf', 'muck_knight', 'dragon_whelp'];

// ------------------------------------------------------------------ spawn wrapper: tag, elites
for (const id of AGE0) {
  const base = R.enemies[id]; if (!base) continue;
  R.enemies[id] = (scene, x, y, opts = {}) => {
    if (id === 'bog_goblin' && opts.bigboss && R.enemies.goblin_bigboss) return R.enemies.goblin_bigboss(scene, x, y, opts);
    const e = base(scene, x, y, opts);
    if (e && isMuck(scene)) {
      e.a0 = true;
      const elite = opts.elite || (!opts.boss && !opts.noElite && Math.random() < .07);
      if (elite) makeElite(e);
      if (opts.tutorial) { e.a0tut = true; e.dmgMult *= .7; }
    }
    return e;
  };
}
function makeElite(e) {
  e.a0elite = true; e.maxHp = e.hp = Math.round(e.maxHp * 1.6); e.maxPoise = e.poise = Math.round(e.maxPoise * 1.4);
  if (e.loot?.gold) e.loot.gold = e.loot.gold.map(g => g * 2);
  e.scale = (e.scale || 1) * 1.1; e.name = 'Elite ' + e.name;
}

// ------------------------------------------------------------------ draw wrappers: elite hat, disarmed hands
function wrapDraw(id, hide) {
  const d = DEFS[id]; if (!d?.draw) return; const base = d.draw;
  d.draw = (ctx, e, t, P) => {
    if (e.a0disarmed && hide) { const keep = hide.map(k => W[k]); hide.forEach(k => { W[k] = () => {}; }); try { base(ctx, e, t, P); } finally { hide.forEach((k, i) => { W[k] = keep[i]; }); } }
    else base(ctx, e, t, P);
    if (e.a0elite && !e.dead) { const y = -(d.headH || 50) - 4; ctx.save(); ctx.translate(2, y); DR.poly(ctx, [-11, 2, -7, -9, 0, -4, 7, -11, 11, 2], GOLD); DR.ell(ctx, 0, 3, 13, 3.5, '#c8962a'); ctx.restore(); }
    if (e.a0distract?.target?.tags?.has('hamlet') && !e.dead) DR.thin(ctx, 8, -18, 12, -14, PAPER, 2);
  };
}
wrapDraw('bandit', ['sword']); wrapDraw('peasant_mob', ['pitchfork', 'torch', 'pan']); wrapDraw('bog_goblin', ['dagger']); wrapDraw('wolf'); wrapDraw('muck_knight', ['sword']); wrapDraw('dragon_whelp');

// ------------------------------------------------------------------ disarm (Polite Decline on armed humanoids)
const ARMS = { bandit: 'bandit_sword', peasant_mob: e => e.variant === 'fork' ? 'pitchfork' : e.variant === 'torch' ? 'torch' : null };
R.a0.tryDisarm = (o, p, scene) => {
  if (!o?.isEnemyAI || !o.a0 || o.a0disarmed || o.dead) return;
  const f = ARMS[o.kind]; const id = typeof f === 'function' ? f(o) : f; if (!id) return;
  const away = angleTo(p.x, p.y, o.x, o.y) + rand(-.6, .6);
  const prop = dropJunk(scene, o.x + Math.cos(away) * 40, o.y + Math.sin(away) * 40, id, undefined, { x: Math.cos(away) * 120, y: Math.sin(away) * 120 });
  o.a0disarmed = id; o.a0swordProp = prop; o.a0fluster = 4; o.cancelAttack?.(); o.riposteT = Math.max(o.riposteT, 1.3);
  A0().disarms++;
  scene.floatText(o.x, o.y - 70, 'DISARMED!', GOLD, 18, 1.1); G.sfx('parry', { pitch: 1.3 });
  hughBark('disarm', BARK.disarm, { cd: 6 });
  if (o.kind === 'peasant_mob') { o.ai.fleeT = 4; o.setState('flee'); o.barkText = "I've changed my mind about the demon thing!"; o.barkT = 2.4; }
  else { o.barkText = pickOne(['My sword!', 'Oi! That\'s mine!', 'Give it BACK!', 'Rude!']); o.barkT = 1.8; }
  R.a0.tip?.('disarm', 'POLITE DECLINE: parrying an armed enemy knocks their weapon away. Riposte now, or grab it and use it.');
};

// ------------------------------------------------------------------ the Enemy update wrapper (statuses + Flustered)
const E = Enemy.prototype;
const oUpd = E.update;
E.update = function (dt, scene) {
  if (!this.a0) return oUpd.call(this, dt, scene);
  // bleed (pitchfork snap)
  const b = this.a0bleed;
  if (b) { b.t -= dt; b.acc += b.dps * dt; if (b.acc >= 2) { const n = b.acc; b.acc = 0; dot(this, scene, n); } if (b.t <= 0 || this.dead) { this.a0bleed = null; if (this.poiseRegen0 != null) { this.poiseRegen = this.poiseRegen0; this.poiseRegen0 = null; } } if (this.dead) return; }
  if (this.a0ground > 0) { this.a0ground -= dt; this.targetZ = 0; if (this.a0ground <= 0) delete this.targetZ; }
  if (this.a0blind > 0) { this.a0blind -= dt; if (this.ai.target) { this.ai.seen = false; if (this.atk && this.atk.phase === 'windup') { /* swings at where he was */ } } }
  const ds = this.a0distract;
  if (ds) {
    ds.t -= dt; const tg = ds.target;
    if (ds.t <= 0 || !tg || tg.dead) this.a0distract = null;
    else {
      this.tickActor(dt); if (this.staggerT > 0) return;
      const d = dist(this.x, this.y, tg.x, tg.y);
      if (d > 18) { this.steer(scene, tg.x, tg.y, this.speed * 1.1, dt); this.faceToward(tg.x, tg.y, 8, dt); }
      else { this.vx *= .5; this.vy *= .5; if (Math.random() < dt * 2) scene.floatText(this.x, this.y - 40, pickOne(['*munch*', '*nom*', '*chomp*']), PAPER, 11, .8); }
      if (this.flying) this.z += ((this.targetZ ?? this.baseZ) - this.z) * Math.min(1, dt * 5);
      return;
    }
  }
  if (this.a0disarmed && !this.dead) return flustered(this, dt, scene);
  return oUpd.call(this, dt, scene);
};
const oFind = E.findTarget;
E.findTarget = function (scene) { if (this.a0 && this.a0blind > 0) return null; return oFind.call(this, scene); };

function dot(e, scene, n) {
  const p = scene.player; if (e.dead) return;
  const res = e.takeHit({ dmg: n, poise: 0, knock: 0, kind: 'pierce', owner: p, team: 'player', angle: 0, riposteMult: 1, dot: true }, scene);
  if (res?.killed && e.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e, spec: { owner: p, dot: true } }); }
}

function flustered(e, dt, scene) {
  e.tickActor(dt);
  if (e.a0fluster > 0) e.a0fluster -= dt;
  if (e.barkT > 0) e.barkT -= dt;
  if (e.staggerT > 0) { e.a0punch = null; return; }
  const p = scene.player, prop = e.a0swordProp;
  // fleeing peasants stay scared
  if (e.state === 'flee' && e.kind === 'peasant_mob') { if (p) { const a = angleTo(p.x, p.y, e.x, e.y); e.steer(scene, e.x + Math.cos(a) * 100, e.y + Math.sin(a) * 100, e.speed * 1.2, dt); e.face = a; } e.ai.fleeT -= dt; if (e.ai.fleeT <= 0) e.setState('chase'); return; }
  // a pending punch / grab
  const P = e.a0punch;
  if (P) {
    P.t -= dt; e.telegraph = Math.max(0, P.t); e.telegraphColor = P.grab ? RED : YELLOW;
    if (P.t <= 0) {
      e.a0punch = null;
      if (p && dist(e.x, e.y, p.x, p.y) < e.r + p.r + 26) {
        if (P.grab && p.a0junk?.id === e.a0disarmed) { p.a0junk = null; p.syncWeapon(); e.a0disarmed = null; e.a0swordProp = null; scene.floatText(e.x, e.y - 70, 'Sorry! Mine!', PAPER, 15); G.sfx('pickup'); return; }
        scene.hit({ owner: e, team: 'enemy', shape: 'circle', x: e.x + Math.cos(e.face) * 18, y: e.y + Math.sin(e.face) * 18, r: 16, dmg: 5 * e.dmgMult, poise: 6, knock: 120, kind: 'blunt', hitSet: new Set(), unparryable: !!P.grab });
        G.sfx('swing');
      }
    }
    return;
  }
  // go and get the weapon back
  if (prop && !prop.dead) {
    e.steer(scene, prop.x, prop.y, e.speed * .8, dt); e.faceToward(prop.x, prop.y, 6, dt);
    if (dist(e.x, e.y, prop.x, prop.y) < e.r + 12) { prop.dead = true; e.a0disarmed = null; e.a0swordProp = null; e.barkText = 'Got it! Right. Where were we.'; e.barkT = 1.6; G.sfx('pickup'); }
    return;
  }
  if (!p) return;
  const d = dist(e.x, e.y, p.x, p.y); e.faceToward(p.x, p.y, 6, dt);
  if (d > e.r + p.r + 14) e.steer(scene, p.x, p.y, e.speed * .7, dt);
  else { e.vx *= .8; e.vy *= .8; e.a0pcd = (e.a0pcd || 0) - dt; if (e.a0pcd <= 0) { const grab = p.a0junk?.id === e.a0disarmed; e.a0punch = { t: grab ? .7 : .5, grab }; e.a0pcd = 1.2; if (grab) { e.barkText = 'Excuse me, that\'s MINE.'; e.barkT = 1.4; } } }
  if (prop?.dead && !p.a0junk) { e.a0swordProp = null; }
}

// ------------------------------------------------------------------ deaths: junk drops, morale
bus.on('enemy:killed', ({ scene, e }) => {
  if (!e?.a0 || !isMuck(scene)) return;
  let id = null;
  if (e.a0elite) id = junkPick('wild');
  else if (e.kind === 'peasant_mob' && !e.a0disarmed) id = e.variant === 'fork' && Math.random() < .4 ? 'pitchfork' : e.variant === 'torch' && Math.random() < .5 ? 'torch' : Math.random() < .12 ? 'cabbage' : null;
  else if (e.kind === 'bandit' && !e.a0disarmed && Math.random() < .25) id = 'bandit_sword';
  else if (e.kind === 'muck_knight' && !e.a0shieldDropped && Math.random() < .3) id = 'knight_shield';
  if (id) dropJunk(scene, e.x, e.y, id);
  // morale: when an ally dies, 25% of nearby peasants run
  for (const o of scene.entities) if (o.kind === 'peasant_mob' && o.a0 && !o.dead && o !== e && o.state !== 'flee' && dist(o.x, o.y, e.x, e.y) < 300 && Math.random() < .25) panic(o);
});
bus.on('a0:snap', ({ scene, x, y }) => { for (const o of scene.entities) if (o.kind === 'peasant_mob' && o.a0 && !o.dead && o.state !== 'flee' && dist(o.x, o.y, x, y) < 220 && Math.random() < .4) panic(o); });
function panic(o) { o.cancelAttack?.(); o.ai.fleeT = 3 + rand(2); o.ai.fled = true; o.setState('flee'); o.bark('flee', 1, true); }

// ------------------------------------------------------------------ per-type tweaks
// bog goblins steal 5% of gold (3..40); killing a thief returns it at 1.5x
if (DEFS.bog_goblin) {
  const base = DEFS.bog_goblin.onHitTarget;
  DEFS.bog_goblin.onHitTarget = (e, s, target, r, A) => {
    if (!e.a0 || !isMuck(s)) return base?.(e, s, target, r, A);
    if (e.stolen) return; const n = clamp(Math.round((G.state.gold || 0) * .05), 3, 40);
    const got = steal(e, s, target, [n, n]); if (got && e.loot?.gold) e.loot.gold = e.loot.gold.map(g => g + Math.round(got * .5));
    if (got) R.a0.tip?.('goblin', 'A goblin stole your gold! Catch it before it burrows into the mud: you get it back with interest.');
  };
}
// muck knights: mud stomp leaves muck; guard breaks can knock the shield loose (it becomes junk)
if (DEFS.muck_knight) {
  const st = DEFS.muck_knight.attacks.find(a => a.id === 'stomp');
  if (st) { const b0 = st.begin; st.begin = (e, s, A) => { b0?.(e, s, A); if (e.a0 && isMuck(s)) spawnMuck(s, e.x + Math.cos(e.face) * 30, e.y + Math.sin(e.face) * 30, 64, 15); }; }
  const bh = DEFS.muck_knight.beforeHit;
  DEFS.muck_knight.beforeHit = (e, info, s) => {
    if (e.a0shieldLost) return null;
    const was = e.shieldDown > 0, r = bh(e, info, s);
    if (e.a0 && !was && e.shieldDown > 0) R.a0.onGuardBreak(e, s);
    return r;
  };
  const tk = DEFS.muck_knight.tick;
  DEFS.muck_knight.tick = (e, s, dt) => { tk?.(e, s, dt); if (e.a0shieldLost) e.shieldDown = 99; };
}
R.a0.onGuardBreak = (e, s) => {
  if (e.kind !== 'muck_knight' || !e.a0 || e.a0shieldLost) return;
  if (Math.random() < .5) { e.a0shieldLost = true; e.a0shieldDropped = true; e.shieldDown = 99; const a = rand(TAU); dropJunk(s, e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, 'knight_shield', undefined, { x: Math.cos(a) * 100, y: Math.sin(a) * 100 }); s.floatText(e.x, e.y - 74, 'Shield lost!', PAPER, 14); }
};
// whelps: x1.5 from sling stones; stones and thrown junk ground them for 2 s (3 with Big Rock Theory)
if (DEFS.dragon_whelp) {
  const bh = DEFS.dragon_whelp.beforeHit;
  DEFS.dragon_whelp.beforeHit = (e, info, s) => { if (e.a0 && info.projectile && info.owner?.team === 'player' && (info.kind === 'blunt' || info.projectile.junkThrow)) info.dmg = (info.dmg || 0) * 1.5; return bh ? bh(e, info, s) : null; };
  const oh = DEFS.dragon_whelp.onHurt;
  DEFS.dragon_whelp.onHurt = (e, s, info, dmg, st) => {
    oh?.(e, s, info, dmg, st);
    if (e.a0 && info.projectile && info.owner?.team === 'player' && (info.kind === 'blunt' || info.projectile.junkThrow) && !e.dead) {
      const t = G.state.tech?.muck_dragon_lore ? 3 : 2; e.a0ground = t; e.stagger(t); s.floatText(e.x, e.y - 60, 'GROUNDED!', GOLD, 16);
      R.a0.tip?.('whelp', 'Flying things hate rocks. Sling stones and thrown junk knock whelps out of the sky.');
    }
  };
}
// peasants with torches light the reeds; wolves fear fire (handled by torch snap)

// ------------------------------------------------------------------ GOBLIN BIGBOSS (mini-boss, warrens)
const DOOR = 120;
defineEnemy({
  id: 'goblin_bigboss', name: 'Goblin Bigboss', age: 0, style: 'melee', sight: 520, engage: 70, ring: 110, scale: 1.55, noLeash: true, persist: 99,
  stats: { hp: 260, speed: 120, poise: 80, poiseRegen: 14, r: 17, knockResist: .6, mass: 4 }, headH: 46, lootMult: 6, loot: undefined,
  init(e) { e.door = DOOR; e.a0 = true; e.a0big = true; e.tags.add('miniboss'); e.whistled = false; },
  beforeHit(e, info, s) {
    if (e.door <= 0 || e.staggerT > 0 || info.dot) return null;
    const src = info.projectile || info.owner; const from = src ? angleTo(e.x, e.y, src.x, src.y) : info.angle + Math.PI;
    if (Math.abs(angleDiff(e.face, from)) > 1.22) return null;
    let d = (info.dmg || 0) * ((info.poise || 0) >= 24 ? 2 : 1) * (info.snap ? 4 : 1);
    e.door -= d; G.fx('sparks', s, e.x + Math.cos(from) * 20, e.y + Math.sin(from) * 20 - 20, { n: 6, angle: from, color: '#c89a5a' }); G.sfx('block', { pitch: .7 });
    s.floatText(e.x, e.y - 80, e.door > 0 ? `Door: ${Math.ceil(e.door)}` : 'DOOR BROKEN!', e.door > 0 ? '#c89a5a' : GOLD, 14, .8);
    if (e.door <= 0) { e.door = 0; e.stagger(1.4); e.riposteT = 1.4; e.a0toss = true; e.bark('door', 1, true); }
    if (info.owner?.vx != null && !info.projectile) { info.owner.vx += Math.cos(from) * 140; info.owner.vy += Math.sin(from) * 140; }
    return { hit: false, blocked: true };
  },
  attacks: [
    { id: 'slam', pose: 'overhead', reach: 84, arc: 1.6, range: [0, 86], windup: .8, active: .16, recover: .9, dmg: 24, poise: 40, knock: 380, unblockable: true, cd: 2.6, kind: 'blunt', cond: e => e.door > 0, bark: 'slam', barkChance: .7 },
    { id: 'shove', pose: 'thrust', reach: 50, arc: 1.4, range: [0, 54], windup: .5, active: .12, recover: .6, dmg: 10, poise: 30, knock: 420, cd: 2.2, kind: 'blunt', cond: e => e.door > 0 },
    { id: 'toss', type: 'custom', pose: 'throw', range: [0, 900], windup: .7, active: .1, recover: .7, cd: 99, weight: 50, cond: e => e.a0toss, color: YELLOW,
      begin(e, s) { e.a0toss = false; tossDoor(e, s); } },
    { id: 'whistle', type: 'custom', pose: 'aim', range: [0, 900], windup: .7, active: .1, recover: .6, cd: 99, weight: 20, cond: e => !e.whistled && e.hp < e.maxHp * .6, color: RED,
      begin(e, s) { e.whistled = true; G.sfx('whistle'); e.bark('whistle', 1, true); for (let i = 0; i < 3; i++) { const p = s.map.randomFloor(s.rng, e, 160); const g = s.spawnEnemy('bog_goblin', p.x, p.y, { aggro: true, noElite: true }); if (g) G.fx('poof', s, p.x, p.y, { size: 14 }); } } },
    { id: 'knives', pose: 'thrust', reach: 46, arc: 1, range: [0, 50], windup: .45, active: .12, recover: .2, dmg: 9, lunge: 240, cd: 1.6, kind: 'pierce', cond: e => e.door <= 0, chain: 'knives2', chainP: 1 },
    { id: 'knives2', pose: 'thrust', reach: 46, arc: 1, range: [0, 0], windup: .14, active: .12, recover: .5, dmg: 9, lunge: 200, cd: 1, kind: 'pierce', weight: 0 },
    { id: 'pounce', pose: 'thrust', reach: 46, arc: 1, range: [90, 220], windup: .55, active: .3, recover: .7, dmg: 12, lunge: 600, cd: 4, kind: 'pierce', cond: e => e.door <= 0 },
  ],
  barks: {
    alert: ['Oi! This is OUR swamp. We was robbing it first!', 'Shiny! Get the SHINY!'], slam: ['DOOR!', 'Knock knock!'], door: ['Me DOOR! That was a GOOD door!'],
    whistle: ['LADS! Help yer boss!'], hurt: ['Oof!', 'Me pride!'], death: ['Fine! FINE! Merger accepted!'], parried: ['Wha-'], idle: ['Count the shinies again.'],
  },
  draw(ctx, e, t, P) {
    DR.human(ctx, P, { skin: '#7ab84a', body: '#8a3a3a', body2: '#5a2828', legs: '#5a4a30', boots: '#3a3020', headR: 14, torsoW: 24, torsoH: 18, eyeR: 5, rest: -.2, weapon: W.dagger,
      behindHead: (c, P2, x, y, r) => { DR.poly(c, [x - r * .6, y - r * .2, x - r * 2.1, y - r * .9 + Math.sin(P2.t * 6), x - r * .5, y + r * .4], '#6aa83a'); },
      face: (c, P2, x, y, r) => { DR.poly(c, [x + r * .6, y, x + r * 1.7, y + r * .35, x + r * .65, y + r * .55], '#6aa83a'); DR.thin(c, x + r * .1, y + r * .7, x + r * .8, y + r * .75, '#1b1426', 2); },
      hat: (c, P2, x, y, r) => { DR.poly(c, [x - r, y - r * .5, x - r * .6, y - r * 1.5, x, y - r * .9, x + r * .5, y - r * 1.6, x + r, y - r * .5], '#d8a840'); },
      offhand: e.door > 0 ? (c, P2, w, h) => { c.save(); c.translate(w / 2 - 4, -h * .9); c.scale(.9, .9); drawJunk(c, 'goblin_door', t); c.restore(); } : null });
  },
});
function tossDoor(e, s) {
  const t = s.player; const a = t ? angleTo(e.x, e.y, t.x, t.y) : e.face;
  const p = new Projectile({ x: e.x + Math.cos(a) * 24, y: e.y + Math.sin(a) * 24, angle: a, speed: 330, owner: e, team: 'enemy', dmg: 20 * e.dmgMult, poise: 30, knock: 300, kind: 'blunt', r: 18, range: 520, life: 3, deflectable: true });
  p.draw = function (ctx, sc) { ctx.save(); ctx.translate(0, -20); ctx.rotate(sc.time * 14); ctx.translate(-14, 0); drawJunk(ctx, 'goblin_door', sc.time); ctx.restore(); };
  p.onHit = (sc, tg) => { if (p.team === 'player' && tg === e) { tg.poise -= 60; if (tg.poise <= 0) { tg.poise = tg.maxPoise; tg.stagger(1.6); tg.riposteT = 1.6; } sc.floatText(tg.x, tg.y - 80, 'Return to sender!', GOLD, 15); } };
  p.onExpire = (sc) => { dropJunk(sc, p.x - Math.cos(p.angle) * 20, p.y - Math.sin(p.angle) * 20, 'goblin_door'); };
  s.add(p); G.sfx('swing_heavy');
}
// the bigboss's door-guard ticks like a shield bar in the HP overlay (reuse tickGuard for regen = 0)
void tickGuard; void frontalBlock; void JunkProp;
