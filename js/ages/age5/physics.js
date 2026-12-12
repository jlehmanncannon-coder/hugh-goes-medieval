// AGE 5 SIGNATURE COMBAT: "The Laws" (momentum, gravity states, heat, the Courtesy Cable).
// Everything here only acts in this age's own regions (physOn). Base classes are wrapped, never replaced.
//  - gravity field per scene (scene.a5g: base g, zones, optional directional gravity); g<1 blends toward zero-G
//  - zero-G player: thrust (fuel), Burst / Retro dodges, wall-kicks, bracing on hulls (hold Block), Perfect Dock
//  - splats: anything moving fast into a wall / another body takes impact damage + poise; >=380 px/s opens a riposte
//  - momentum damage: closing speed multiplies melee damage in reduced gravity ("Comet Hits")
//  - lasers run on HEAT instead of ammo; R vents (vent dash + plume, perfect vent band 55-75 = Cool Head); overheat = pinwheel
//  - energy blade swings deflect bolts; blade heat > 70 = Overclock (+30% dmg)
//  - Courtesy Cable (Shift in 0G, Shift+RMB on the ground): zip to anchors, swing + slingshot, yank light enemies,
//    get pulled to heavy ones, spin-throw (K) anything you've caught into walls
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Actor } from '../../core/actor.js';
import { T, TILE } from '../../core/map.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { Player } from '../../combat/player.js';
import { Enemy } from '../../enemies/ai.js';
import { physOn, gAt, vacuumAt, A5, INK, GOLD, RED, TEAL, CYAN, PAPER, circ, ell, line, rect, text, hughBark, pick, isA5 } from './util.js';

// ------------------------------------------------------------------ tuning
export const PH = {
  fuelMax: 100, thrust: 300, thrustDrain: 16, softCap: 420, hardCap: 900,
  burst: 320, burstFuel: 20, burstStam: 15, burstI: .22, retroFuel: 15, retroStam: 10, retroI: .12,
  hopFuel: 15, fuelRegen: 22, fuelRegenBraced: 70, fuelDelay: .6,
  splatMin: 220, splatHugh: 300, cometAt: 300,
  cableRange: 280, cableSpeed: 1400, cableCD: .4, cableStam: 10, zip: 520, yank0: 600, yank1: 380, pull: 500, reel: 180, throwSpeed: 520,
  bleedAir: 45, bleedVac: 8, bleedBrace: 20, ventCD: .8, overLock: 1.6, pinwheel: .8,
};
const HEAT = { laser_pistol: { shot: 6 }, laser_rifle: { shot: 3.4 }, energy_blade: { light: 4, fin: 8, heavy: 12 } };
const MASS = { security_bot: 1.6, rival_agent: .9, jetpack_trooper: .8, sentry_turret: 99, mag_marine: 2, a5_void_whelp: .7, a5_zealot: .9, a5_clerk: .9, a5_raider: .9, dragon_whelp: .7 };
export const massOf = e => e.isBoss ? 9 : (MASS[e.kind] ?? (e.mass === Infinity ? 99 : (e.mass >= 2 ? 1.4 : .9)));
export const isBraced = e => !!(e.a5braced || (e.kind === 'security_bot' || e.kind === 'mag_marine') && !e.a5unbraced);
const tech = id => !!G.state?.tech?.[id];
const BARK = {
  splat: ['That wall was load-bearing. Now it\'s you-bearing.', 'Sorry! Inertia is not a choice.', 'I\'d like to apologize on behalf of momentum.'],
  throw: ['Whee! (Sorry.)', 'Returning you to sender.', 'You\'re my favorite projectile.'],
  dock: ['Docking successful. Please mind the gap.', 'Stuck the landing. Magnetically.'],
  over: ['I\'m experiencing unexpected thermal enthusiasm.', 'Is it hot in here or is it just my entire chassis?'],
  vent: ['Excuse me.', 'Pardon my exhaust.'],
  empty: ['Fuel at zero percent. I\'m now a very expensive rock.', 'Out of fuel. Coasting. With dignity.'],
  sling: ['Slingshot! The Laws are on my side.', 'Wheee- I mean, maneuver complete.'],
};

// ------------------------------------------------------------------ helpers
function wallAt(scene, x, y) { return scene.map.at(x, y) === T.WALL; }
// nearest hull surface (wall tile, hull-plate tile in zero-G, or an entity tagged a5_hull) within reach; returns normal or null
export function hullNear(scene, e, reach = 6) {
  const r = e.r + reach;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; if (wallAt(scene, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r)) return { nx: -Math.cos(a), ny: -Math.sin(a) }; }
  const g = scene.a5g;
  if (g?.hullTile != null && scene.map.at(e.x, e.y) === g.hullTile) return { nx: 0, ny: -1 };
  for (const o of scene.entities) if (!o.dead && o !== e && o.tags?.has('a5_hull') && dist(o.x, o.y, e.x, e.y) < o.r + e.r + reach) return { nx: (e.x - o.x) / (dist(o.x, o.y, e.x, e.y) || 1), ny: (e.y - o.y) / (dist(o.x, o.y, e.x, e.y) || 1), e: o };
  return null;
}
function moveInput(p) { const ctl = !p.frozen && input.enabled && !G.paused; return ctl ? input.move() : { x: 0, y: 0 }; }
function credit(scene, e, res, spec) {
  if (!res) return;
  bus.emit('hit', { scene, target: e, spec, res });
  if (res.killed && e.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e, spec }); }
}
export function stat(k, n = 1) { const s = A5().stats; if (s) s[k] = (s[k] || 0) + n; bus.emit('a5:stat', { k, n }); }

// ------------------------------------------------------------------ player state
function init(p) {
  if (p.a5) return p.a5;
  p.a5 = { fuel: PH.fuelMax, fuelDelay: 0, braced: false, brace: null, heat: {}, shotAgo: 9, overT: 0, pinT: 0, ventCD: 0, coolT: 0, cable: null, cableCD: 0, blockPressT: -9, dockCD: 0, emptyT: 0, arriveT: -9, wasZero: false, trail: [], lastShotT: -9, pinTick: 0 };
  return p.a5;
}
const heatOf = (p, id) => p.a5?.heat[id] || 0;
function addHeat(p, id, n, scene) {
  const A = p.a5; if (!A) return;
  if (A.coolT > 0) n *= .75;
  A.heat[id] = clamp((A.heat[id] || 0) + n, 0, 100); A.shotAgo = 0;
  if (A.heat[id] >= 100 && A.overT <= 0) overheat(p, scene, id);
}
function overheat(p, scene, id) {
  const A = p.a5; A.overT = PH.overLock; A.pinT = PH.pinwheel; A.overId = id; A.pinTick = 0;
  p.stagger(PH.pinwheel); G.sfx('fire'); G.sfx('stagger');
  scene.floatText(p.x, p.y - 64, 'OVERHEAT!', RED, 20, 1.2);
  if (p.a5g < .5) { const a = rand() * TAU; p.vx += Math.cos(a) * 150; p.vy += Math.sin(a) * 150; }
  hughBark(pick(BARK.over), 'over', 6);
}
export function playerHeat(p) { return p?.a5 ? heatOf(p, p.weaponId) : 0; }

// ------------------------------------------------------------------ vent
function vent(p, scene) {
  const A = p.a5, id = p.weaponId, h = heatOf(p, id);
  if (A.ventCD > 0 || A.overT > 0) return;
  if (h < 20) { A.ventCD = .4; scene.floatText(p.x, p.y - 58, 'pfff', '#c8c0d8', 13, .6); G.sfx('empty'); return; }
  const perfect = h <= (tech('t5_vents') ? 80 : 75) && (h >= (tech('t5_vents') ? 50 : 55));
  const mv = moveInput(p), moving = Math.hypot(mv.x, mv.y) > .2;
  const dir = moving ? Math.atan2(mv.y, mv.x) : p.face;
  const zero = p.a5g < .5, imp = Math.min(240, h * (zero ? 2.4 : 1.2)) * (tech('t5_thruster') ? 1.2 : 1);
  p.vx += Math.cos(dir) * imp; p.vy += Math.sin(dir) * imp;
  // plume behind Hugh
  const back = dir + Math.PI, len = 30 + h * 1.2;
  const hits = scene.hit({ owner: p, team: 'player', shape: 'arc', x: p.x, y: p.y, r: len, angle: back, arc: 1.05, dmg: h * .35 * (p.dmgMult || 1), poise: h * .5, knock: 220, kind: 'fire', hitSet: new Set() });
  for (let i = 0; i < 18; i++) { const a = back + (rand() - .5) * 1, s = 120 + rand() * (len * 3); scene.particles.push({ x: p.x, y: p.y - 14, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .45, max: .45, size: 8 + rand() * 10, color: rand() < .5 ? 'rgba(240,250,255,.8)' : (h > 60 ? '#ffb02e' : '#9fffe8'), drag: 3, top: true }); }
  // a vent plume puts out burning oil (the Heirloom's puddles)
  for (const e of scene.entities) if (!e.dead && e.style === 'fire' && e.life != null && dist(e.x, e.y, p.x, p.y) < len + (e.r || 20) && Math.abs(angleDiff(back, angleTo(p.x, p.y, e.x, e.y))) < .8) { e.life = Math.min(e.life, .3); A.extinguished = (A.extinguished || 0) + 1; if (A.extinguished === 1) hughBark('I\'ve put the oil out. You\'re welcome, insurance.', 'oilout', 30); }
  A.heat[id] = 0; A.ventCD = PH.ventCD;
  G.sfx('reload', { pitch: 1.4 }); G.sfx('dodge');
  if (perfect) { A.coolT = 4; scene.floatText(p.x, p.y - 64, 'PERFECT VENT! Cool Head', CYAN, 17, 1.2); G.sfx('ui_click'); G.fx('sparks', scene, p.x, p.y - 24, { n: 8, color: CYAN }); bus.emit('a5:perfectvent', {}); }
  else hughBark(pick(BARK.vent), 'vent', 14);
  if (hits.length) G.hitstop(.04);
  bus.emit('a5:vent', { heat: h, perfect });
}

// ------------------------------------------------------------------ cable
function cableTarget(p, scene) { return p.lockTarget && !p.lockTarget.dead ? angleTo(p.x, p.y, p.lockTarget.x, p.lockTarget.y) : p.aim; }
function fireCable(p, scene) {
  const A = p.a5; if (A.cableCD > 0 || A.cable) return;
  if (p.stamina < 1) { p.noStamina?.(); return; }
  p.spend(PH.cableStam);
  const a = cableTarget(p, scene);
  A.cable = { phase: 'fly', x: p.x, y: p.y - 18, a, d: 0, t: 0, target: null, ax: 0, ay: 0, len: 0, kind: null, spin: null, range: tech('t5_cablepro') ? 360 : PH.cableRange };
  A.cableCD = PH.cableCD; G.sfx('bow', { pitch: 1.6 });
}
export function detachCable(p, scene, sling) {
  const A = p.a5; const C = A?.cable; if (!C) return;
  if (sling && C.kind === 'anchor' && p.a5g < .5 && C.phase === 'attached') {
    const sp = Math.hypot(p.vx, p.vy); if (sp > 160) { p.vx *= 1.15; p.vy *= 1.15; scene.floatText(p.x, p.y - 60, 'SLINGSHOT!', GOLD, 16, .9); stat('slings'); if (sp > 260) hughBark(pick(BARK.sling), 'sling', 12); }
  }
  if (C.target && C.target._a5cabled === p) C.target._a5cabled = null;
  A.cable = null;
}
function attach(p, scene, C, target, x, y) {
  C.phase = 'attached'; C.t = 0;
  if (target) {
    C.target = target; C.x = target.x; C.y = target.y;
    if (target.tags?.has('a5_anchor') || target.hp == null) { C.kind = 'anchor'; C.ax = target.x; C.ay = target.y - (target.anchorZ || 0); }
    else if (target.onCable) { C.kind = target.onCable(p, scene) || 'heavy'; }
    else if (isBraced(target) && target.a5liftT != null && !target.isBoss) { C.kind = 'pry'; }
    else if (massOf(target) < 1 && !isBraced(target)) { C.kind = 'light'; }
    else C.kind = 'heavy';
    if (C.kind === 'light') { target._a5cabled = p; target.stagger?.(.35); if (target.kind === 'jetpack_trooper' && rand() < .6) target.bark?.('yank', 1, true); }
    if (C.kind === 'pry') { // braced enemy: only a timed pry works
      if (target.a5liftT > 0) { target.a5unbraced = 3; target.stagger?.(.6); scene.floatText(target.x, target.y - 60, 'PRIED LOOSE!', GOLD, 16, 1); C.kind = 'light'; target._a5cabled = p; }
      else { scene.floatText(target.x, target.y - 50, 'clank (braced)', '#c8c0d8', 13, .7); detachCable(p, scene); return; }
    }
  } else { C.kind = 'anchor'; C.ax = x; C.ay = y; C.x = x; C.y = y; }
  C.len = Math.max(40, dist(p.x, p.y, C.ax || C.x, C.ay || C.y));
  G.sfx('block', { pitch: 1.5 }); G.fx('sparks', scene, C.x, C.y - 10, { n: 5, color: CYAN });
}
function updateCable(p, scene, dt, zero) {
  const A = p.a5, C = A.cable; if (!C) return;
  C.t += dt;
  const held = input.down('sprint') && !p.frozen;
  if (C.phase === 'fly') {
    const step = PH.cableSpeed * dt, sx = Math.cos(C.a) * step, sy = Math.sin(C.a) * step;
    for (let k = 0; k < 3; k++) {
      C.x += sx / 3; C.y += sy / 3; C.d += step / 3;
      // entities first (enemies, anchors, catchable things)
      for (const e of scene.entities) {
        if (e.dead || e === p || e instanceof Player) continue;
        const ok = e.tags?.has('a5_anchor') || e.tags?.has('a5_catch') || (e.hp != null && e.hp > 0 && scene.hostile(p, e) && !e.untargetable);
        if (!ok) continue;
        if (dist(C.x, C.y, e.x, e.y - (e.anchorZ || 14)) < e.r + 10) { attach(p, scene, C, e); return; }
      }
      if (wallAt(scene, C.x, C.y)) { C.x -= Math.cos(C.a) * 6; C.y -= Math.sin(C.a) * 6; attach(p, scene, C, null, C.x, C.y); return; }
    }
    if (C.d > C.range || !held && C.t > .12) { A.cable = null; }
    return;
  }
  const tg = C.target;
  if (tg && (tg.dead || (tg.hp != null && tg.hp <= 0))) { detachCable(p, scene); return; }
  if (tg && C.kind === 'anchor') { C.ax = tg.x; C.ay = tg.y - (tg.anchorZ || 0); }
  if (tg) { C.x = tg.x; C.y = tg.y; }
  const ax = C.kind === 'anchor' ? C.ax : C.x, ay = C.kind === 'anchor' ? C.ay : C.y;
  const d = dist(p.x, p.y, ax, ay);
  if (d > 640) { detachCable(p, scene); return; }
  // spin-throw in progress
  if (C.spin) {
    const S = C.spin; S.t += dt; S.a += TAU / .5 * dt;
    tg.x = p.x + Math.cos(S.a) * 52; tg.y = p.y + Math.sin(S.a) * 52; tg.vx = tg.vy = 0;
    const res = scene.hit({ owner: p, team: 'player', shape: 'circle', x: tg.x, y: tg.y, r: 14, dmg: 12 * (p.dmgMult || 1), poise: 20, knock: 260, kind: 'blunt', hitSet: S.hs });
    if (res.length) G.sfx('hit');
    if (S.t >= .5) {
      const a = p.lockTarget && p.lockTarget !== tg && !p.lockTarget.dead ? angleTo(p.x, p.y, p.lockTarget.x, p.lockTarget.y) : p.aim;
      tg.vx = Math.cos(a) * PH.throwSpeed; tg.vy = Math.sin(a) * PH.throwSpeed; tg._a5thrown = { t: 1.2, by: p }; tg._a5lowFric = .9; tg._a5knockT = 1.2;
      tg.stagger?.(.9);
      G.sfx('swing_heavy'); scene.shake(5, .15); scene.floatText(p.x, p.y - 64, 'SPIN-THROW!', GOLD, 17, 1);
      hughBark(pick(BARK.throw), 'throw', 10); bus.emit('a5:throw', { e: tg });
      detachCable(p, scene); return;
    }
    p.vx *= .8; p.vy *= .8; return;
  }
  if (!held) { detachCable(p, scene, true); return; }
  const ux = (ax - p.x) / (d || 1), uy = (ay - p.y) / (d || 1);
  if (C.kind === 'anchor') {
    if (zero) {
      const mv = moveInput(p); const radialIn = mv.x * ux + mv.y * uy;
      if (Math.abs(radialIn) > .3) C.len = clamp(C.len - radialIn * PH.reel * dt, 34, C.range + 40);
      if (d > C.len) { // rope constraint: remove outward radial velocity, snap to circle
        const vr = p.vx * ux + p.vy * uy; if (vr < 0) { p.vx -= vr * ux; p.vy -= vr * uy; }
        p.x = ax - ux * C.len; p.y = ay - uy * C.len;
      }
    } else { // ground: zip-line
      if (d < 34) { p.vx = ux * 260; p.vy = uy * 260; A.arriveT = G.time; detachCable(p, scene); return; }
      p.vx = ux * PH.zip; p.vy = uy * PH.zip; p.z = Math.max(p.z || 0, 10);
    }
  } else if (C.kind === 'light') {
    const want = tg.r + p.r + 26;
    if (input.pressed('heavy') && d < 120) { C.spin = { t: 0, a: angleTo(p.x, p.y, tg.x, tg.y), hs: new Set([tg]) }; input.consume('heavy'); G.sfx('swing'); return; }
    if (d > want) { const sp = zero ? PH.yank0 : PH.yank1; tg.vx = -ux * sp; tg.vy = -uy * sp; tg._a5thrown = { t: .4, by: p }; tg._a5knockT = .4; if (tg.staggerT < .15) tg.staggerT = .15; }
    else { tg.vx *= .5; tg.vy *= .5; if (C.t > 1.6) detachCable(p, scene); }
  } else { // heavy: Hugh is pulled to it
    const want = tg.r + p.r + 20;
    if (d > want) { p.vx = ux * PH.pull; p.vy = uy * PH.pull; }
    else { A.arriveT = G.time; detachCable(p, scene); }
  }
}

// ------------------------------------------------------------------ Player wraps
const P = Player.prototype;
const baseUpdate = P.update, baseDrive = P.drive, baseDamp = P.damp, baseStartRoll = P.startRoll, baseUpdateRoll = P.updateRoll,
  baseBeforeHit = P.onBeforeHit, baseAttackHits = P.attackHits, baseStartAttack = P.startAttack, baseCanRoll = P.canRoll;

P.update = function (dt, scene) {
  if (!physOn(scene)) {
    if (this.a5) { if (this.a5.cable) this.a5.cable = null; if (this._a5fly) { this.flying = false; this._a5fly = false; } this.a5g = 1; this.zeroG = false; this.z = 0; }
    return baseUpdate.call(this, dt, scene);
  }
  const A = init(this);
  const g = gAt(scene, this.x, this.y); this.a5g = g; const zero = g < .5; this.zeroG = zero;
  if (zero) { this.flying = true; this._a5fly = true; } else if (this._a5fly) { this.flying = false; this._a5fly = false; }
  // timers
  for (const k of ['ventCD', 'coolT', 'cableCD', 'dockCD', 'emptyT']) if (A[k] > 0) A[k] -= dt;
  if (A.overT > 0) A.overT -= dt;
  A.shotAgo += dt;
  const ctl = !this.frozen && input.enabled && !G.paused && !this.dying;
  const d = this.weapon, sp = G.state.player;
  const heatW = HEAT[d?.id] && isA5();
  // --- heat: lasers never run dry, they get hot ---
  let mag0 = null;
  if (heatW && d.type === 'ranged') {
    mag0 = d.mag; sp.mags[d.id] = d.mag; if ((sp.ammo[d.ammo] || 0) < 20) sp.ammo[d.ammo] = 20;
    if (A.overT > 0) this.fireCD = Math.max(this.fireCD, .05);
  }
  if (ctl && input.pressed('block')) A.blockPressT = G.time;
  if (ctl && heatW && input.pressed('reload')) { input.consume('reload'); vent(this, scene); }
  // --- cable input ---
  if (ctl && isA5()) {
    const fire = zero ? input.pressed('sprint') : ((input.pressed('sprint') && input.down('block')) || (input.pressed('block') && input.down('sprint')));
    if (fire && !A.cable && ['free', 'roll', 'attack'].includes(this.state)) fireCable(this, scene);
  }
  const st0 = this.stamina;
  baseUpdate.call(this, dt, scene);
  if (this.dying) { A.cable = null; return; }
  if (zero && this.sprinting) { this.sprinting = false; this.stamina = Math.max(this.stamina, st0); }
  // --- heat accounting ---
  if (mag0 != null && this.weaponId === d.id) {
    const shots = mag0 - (sp.mags[d.id] ?? mag0);
    if (shots > 0) {
      addHeat(this, d.id, shots * HEAT[d.id].shot, scene); A.lastShotT = G.time;
      if (A.coolT > 0) this.fireCD *= .8;
      if (zero) { const rec = d.id === 'laser_rifle' ? 6 : 14; this.vx -= Math.cos(this.aim) * rec * shots; this.vy -= Math.sin(this.aim) * rec * shots; }
    }
    sp.mags[d.id] = d.mag;
  }
  const vac = vacuumAt(scene, this.x, this.y);
  for (const id in A.heat) if (A.heat[id] > 0 && (A.shotAgo > .5 || id !== this.weaponId)) A.heat[id] = Math.max(0, A.heat[id] - ((vac ? (tech('t5_cooling') ? 14 : PH.bleedVac) : PH.bleedAir) + (A.braced ? PH.bleedBrace : 0)) * dt);
  if (heatW && d.type === 'ranged') { const hs = HEAT[d.id].shot; this.mag = A.overT > 0 ? 0 : Math.max(0, Math.ceil((100 - heatOf(this, d.id)) / hs) - 1); this.reserve = '∞'; }
  // --- overheat pinwheel ---
  if (A.pinT > 0) {
    A.pinT -= dt; A.pinTick -= dt;
    if (A.pinTick <= 0) { A.pinTick = .2; scene.hit({ owner: this, team: 'player', shape: 'circle', x: this.x, y: this.y, r: 70, dmg: 14 * (this.dmgMult || 1), poise: 20, knock: 200, kind: 'fire', hitSet: new Set() }); for (let i = 0; i < 8; i++) { const a = rand() * TAU; scene.particles.push({ x: this.x, y: this.y - 16, vx: Math.cos(a) * 220, vy: Math.sin(a) * 220, life: .35, max: .35, size: 9, color: rand() < .5 ? '#ffb02e' : 'rgba(240,240,250,.8)', drag: 3, top: true }); } }
    if (A.pinT <= 0 && A.overId) { A.heat[A.overId] = 0; }
  }
  // --- directional gravity (boss ignition phase) ---
  const gd = scene.a5g?.dir;
  if (gd && !A.braced && !(A.cable?.phase === 'attached')) { this.vx += gd.x * gd.acc * dt; this.vy += gd.y * gd.acc * dt; }
  // --- brace ---
  const hull = zero || gd ? hullNear(scene, this, tech('t5_magboots2') ? 12 : 6) : null;
  const wantBrace = ctl && (zero || gd) && input.down('block') && hull && !A.cable && this.state !== 'roll';
  if (wantBrace && !A.braced) { A.braced = true; A.brace = hull; G.sfx('block', { pitch: .6 }); scene.floatText(this.x, this.y - 54, 'BRACED', TEAL, 13, .6); }
  else if (!wantBrace && A.braced) { A.braced = false; A.brace = null; }
  if (A.braced) { const k = Math.exp(-60 * dt); this.vx *= k; this.vy *= k; this.poise = Math.max(this.poise, this.maxPoise * .99); }
  // --- fuel regen ---
  if (A.fuelDelay > 0) A.fuelDelay -= dt;
  else A.fuel = Math.min(PH.fuelMax, A.fuel + (A.braced ? PH.fuelRegenBraced : PH.fuelRegen) * dt);
  // --- cable ---
  updateCable(this, scene, dt, zero);
  // --- speed caps & jet-hop height ---
  const s = Math.hypot(this.vx, this.vy); if (s > PH.hardCap) { this.vx *= PH.hardCap / s; this.vy *= PH.hardCap / s; }
  if (this.state === 'roll' && this.roll?.hop) { const k = clamp(this.stateT / this.roll.dur, 0, 1); this.z = Math.sin(k * Math.PI) * 26; }
  else if (zero) this.z = lerp(this.z || 0, 8 + Math.sin(scene.time * 2) * 3, 1 - Math.exp(-dt * 4));
  else if (!(A.cable?.phase === 'attached')) this.z = Math.max(0, (this.z || 0) - dt * 120);
  // --- trail for readability ---
  if (zero && s > 60) { A.trail.push({ x: this.x, y: this.y, t: scene.time }); if (A.trail.length > 10) A.trail.shift(); } else if (A.trail.length) A.trail.shift();
  if (zero && !A.wasZero) { scene.floatText(this.x, this.y - 70, 'ZERO-G', CYAN, 16, 1); bus.emit('a5:zerog', { on: true }); }
  A.wasZero = zero;
};

P.drive = function (dx, dy, speed, dt, accel) {
  const g = this.a5g ?? 1;
  if (!this.a5 || g >= 1 || !physOn(this.scene)) return baseDrive.call(this, dx, dy, speed, dt, accel);
  const k = clamp(1 - g, 0, 1), A = this.a5;
  const vx0 = this.vx, vy0 = this.vy;
  baseDrive.call(this, dx, dy, speed, dt, accel);
  const nvx = this.vx, nvy = this.vy;
  let tvx = vx0, tvy = vy0;
  const l = Math.hypot(dx, dy);
  if (A.braced) { tvx = vx0; tvy = vy0; }
  else if (this.state === 'free' || this.state === 'heal' || this.state === 'charge') {
    if (l > .01 && speed > 0) {
      if (A.fuel > 0) {
        const acc = PH.thrust * (tech('t5_thruster') ? 1.2 : 1) * (this.state === 'free' ? 1 : .5);
        const ax = dx / l * acc * dt, ay = dy / l * acc * dt;
        const s0 = Math.hypot(vx0, vy0); tvx = vx0 + ax; tvy = vy0 + ay; const s1 = Math.hypot(tvx, tvy);
        const cap = PH.softCap * (tech('t5_orbital') ? 1.15 : 1);
        if (s1 > cap && s1 > s0) { const m = Math.max(cap, s0) / s1; tvx *= m; tvy *= m; }
        A.fuel = Math.max(0, A.fuel - PH.thrustDrain * dt * (this.state === 'free' ? 1 : .5)); A.fuelDelay = PH.fuelDelay;
        if (A.fuel <= 0 && A.emptyT <= 0) { A.emptyT = 8; hughBark(pick(BARK.empty), 'fuel', 12); }
        if (rand() < dt * 30) this.scene.particles.push({ x: this.x - dx / l * 12, y: this.y - 14, vx: -dx / l * 160 + (rand() - .5) * 30, vy: -dy / l * 160 + (rand() - .5) * 30, life: .3, max: .3, size: 6, color: 'rgba(200,250,255,.75)', drag: 2, top: true });
      }
    }
  } else { tvx = nvx; tvy = nvy; } // attacks / lunges keep their authored push; momentum then carries
  if (G.settings.assistInertia && l < .01 && this.state === 'free') { tvx *= Math.exp(-1.4 * dt); tvy *= Math.exp(-1.4 * dt); }
  this.vx = lerp(nvx, tvx, k); this.vy = lerp(nvy, tvy, k);
};
P.damp = function (dt, k) {
  const g = this.a5g ?? 1;
  if (this.a5 && g < 1 && physOn(this.scene)) k *= .06 + .94 * g;
  return baseDamp.call(this, dt, k);
};
P.canRoll = function () {
  const ok = baseCanRoll.call(this);
  if (!ok || !this.a5 || !physOn(this.scene)) return ok;
  return this.a5.overT <= PH.overLock - PH.pinwheel; // no dodging out of the pinwheel
};
P.startRoll = function (mv, moving) {
  if (!this.a5 || !physOn(this.scene)) return baseStartRoll.call(this, mv, moving);
  const A = this.a5, scene = this.scene;
  if (A.cable) detachCable(this, scene);
  if ((this.a5g ?? 1) >= .5) { // ground: jet-hop
    baseStartRoll.call(this, mv, moving);
    if (A.fuel >= PH.hopFuel * .5) { this.roll.hop = true; A.fuel = Math.max(0, A.fuel - PH.hopFuel); A.fuelDelay = PH.fuelDelay; this.invuln = Math.max(this.invuln, .32); if (tech('t5_thruster')) this.roll.peak *= 1.3; }
    return;
  }
  // zero-G: Burst (direction held) or Retro (no direction)
  const wall = hullNear(scene, this, 10), kick = !!wall && moving;
  const dir = moving ? Math.atan2(mv.y, mv.x) : this.face + Math.PI;
  this.enter('roll'); this.blocking = false; this.sprinting = false; this.charging = false; this.throwAim = false; this.lmb = null;
  this.roll = { dir, back: !moving, dur: moving ? .26 : .14, peak: 0, burst: true, retro: !moving };
  this.ghost = true;
  if (moving) {
    const fuelOk = A.fuel >= PH.burstFuel || kick;
    const imp = (fuelOk ? PH.burst : PH.burst * .4) * (tech('t5_thruster') ? 1.2 : 1) * (kick ? 1.15 : 1);
    // a burst mostly replaces your drift with the new heading
    const keep = .35; this.vx = this.vx * keep + Math.cos(dir) * imp; this.vy = this.vy * keep + Math.sin(dir) * imp;
    this.invuln = Math.max(this.invuln, PH.burstI + (kick ? .12 : 0));
    if (!kick) { A.fuel = Math.max(0, A.fuel - PH.burstFuel); this.spend(PH.burstStam); A.fuelDelay = PH.fuelDelay; }
    else { scene.floatText(this.x, this.y - 54, 'WALL KICK!', TEAL, 14, .7); G.sfx('step'); G.fx('dust', scene, this.x, this.y, { n: 6 }); }
    this.face = dir;
  } else {
    const cost = tech('t5_retro') ? 0 : (A.fuel >= PH.retroFuel ? PH.retroStam : PH.retroStam * 2);
    A.fuel = Math.max(0, A.fuel - PH.retroFuel); if (cost) this.spend(cost); A.fuelDelay = PH.fuelDelay;
    this.invuln = Math.max(this.invuln, PH.retroI);
  }
  G.sfx('dodge', { pitch: 1.3 });
  for (let i = 0; i < 10; i++) { const a = dir + Math.PI + (rand() - .5) * .9, s2 = 120 + rand() * 200; scene.particles.push({ x: this.x, y: this.y - 14, vx: Math.cos(a) * s2, vy: Math.sin(a) * s2, life: .35, max: .35, size: 7 + rand() * 6, color: rand() < .5 ? 'rgba(200,250,255,.85)' : '#ffb02e', drag: 3, top: true }); }
};
P.updateRoll = function (dt, scene, mv, ctl) {
  const R0 = this.roll;
  if (!R0?.burst) {
    const r = baseUpdateRoll.call(this, dt, scene, mv, ctl);
    if (this.state !== 'roll' && R0?.hop) { this.z = 0; G.fx('dust', scene, this.x, this.y, { n: 4 }); }
    return r;
  }
  if (R0.retro) { const k = Math.exp(-22 * dt); this.vx *= k; this.vy *= k; }
  if (this.stateT >= R0.dur) { this.enter('free'); this.rollAfter = 0; this.rollCD = .08; this.ghost = false; }
};
P.onBeforeHit = function (info, scene) {
  if (!this.a5 || !physOn(scene) || this.dying) return baseBeforeHit.call(this, info, scene);
  const A = this.a5, zero = (this.a5g ?? 1) < .5;
  if (zero && !A.braced && info.poise != null) info.poise = info.poise / .6;
  const k0 = info.knock || 0, wasBlocking = this.blocking;
  const r = baseBeforeHit.call(this, info, scene);
  if (zero && r?.parried && !info.projectile) {
    const o = info.owner;
    if (o && !o.dead && !o.isBoss && o.hp != null) { // Redirect: send the attacker back the way it came, harder
      const sp = Math.max(380, Math.hypot(o.vx || 0, o.vy || 0) * 1.2) * (A.braced ? 1.4 : 1), a = angleTo(this.x, this.y, o.x, o.y);
      o.vx = Math.cos(a) * sp; o.vy = Math.sin(a) * sp; o._a5thrown = { t: 1, by: this }; o._a5knockT = 1; o._a5lowFric = .8; o.riposteT = Math.max(o.riposteT || 0, 1);
      scene.floatText(this.x, this.y - 70, 'REDIRECT!', GOLD, 18, 1);
    }
  }
  if (zero && wasBlocking && !A.braced && !r?.parried && k0 > 0) { const a = info.angle ?? 0; this.vx += Math.cos(a) * k0; this.vy += Math.sin(a) * k0; }
  return r;
};
// momentum: closing speed multiplies melee damage in reduced gravity (or right after a cable arrival)
function closingSpeed(p, scene, dir, reach) {
  let best = null, bd = 1e9;
  const tg = p.lockTarget && !p.lockTarget.dead ? p.lockTarget : null;
  if (tg && dist(p.x, p.y, tg.x, tg.y) < reach + tg.r + 60) best = tg;
  else for (const e of scene.entities) { if (e.dead || e.hp == null || !scene.hostile(p, e)) continue; const d = dist(p.x, p.y, e.x, e.y); if (d < reach + e.r + 40 && d < bd && Math.abs(angleDiff(dir, angleTo(p.x, p.y, e.x, e.y))) < 1.2) { bd = d; best = e; } }
  if (!best) return 0;
  const ux = Math.cos(dir), uy = Math.sin(dir);
  return Math.max(0, (p.vx - (best.vx || 0)) * ux + (p.vy - (best.vy || 0)) * uy);
}
P.attackHits = function (scene, A, prog) {
  if (!this.a5 || !physOn(scene)) return baseAttackHits.call(this, scene, A, prog);
  let mult = 1;
  if (A.def?.id === 'energy_blade' && A.over) mult *= 1.3;
  const reduced = (this.a5g ?? 1) < 1 || G.time - this.a5.arriveT < .45;
  if (reduced && A.kind !== 'riposte') {
    if (A.closing == null) A.closing = closingSpeed(this, scene, A.dir, (A.def?.reach || 50) * (A.sw?.reach || 1));
    mult *= 1 + clamp(A.closing / 400, 0, .75);
  }
  if (mult === 1) return baseAttackHits.call(this, scene, A, prog);
  const old = this.dmgMult; this.dmgMult = old * mult;
  const n0 = scene.texts.length;
  try { baseAttackHits.call(this, scene, A, prog); } finally { this.dmgMult = old; }
  if (A.closing >= PH.cometAt && A.hitAny && !A.comet) { A.comet = true; G.hitstop(.06); scene.shake(6, .2); scene.floatText(this.x, this.y - 72, 'COMET HIT!', GOLD, 20, 1.1); G.sfx('hit_heavy', { pitch: 1.4 }); bus.emit('a5:comet', {}); }
  // melee in zero-G pushes you apart
  if (A.hitAny && !A.pushed && (this.a5g ?? 1) < .5) { A.pushed = true; this.vx -= Math.cos(A.dir) * 90; this.vy -= Math.sin(A.dir) * 90; }
  return n0;
};
P.startAttack = function (scene, sw, kind, o = {}) {
  const r = baseStartAttack.call(this, scene, sw, kind, o);
  if (!this.a5 || !physOn(scene) || !isA5()) return r;
  const def = o.def || this.weapon;
  if (def?.id === 'energy_blade' && this.atk) {
    const h = heatOf(this, 'energy_blade'), over = h > 70;
    this.atk.over = over;
    const add = kind === 'heavy' ? HEAT.energy_blade.heavy : (sw === def.combo?.[2] ? HEAT.energy_blade.fin : HEAT.energy_blade.light) + (over ? 2 : 0);
    addHeat(this, 'energy_blade', add, scene);
    if (sw === def.combo?.[2] && (this.a5g ?? 1) < .5) { this.vx += Math.cos(this.atk.dir) * 120; this.vy += Math.sin(this.atk.dir) * 120; }
    if (kind === 'heavy' && (this.a5g ?? 1) < .5 && this.a5.fuel >= 10) { const imp = 260 + 200 * (o.charge || 0); this.vx += Math.cos(this.atk.dir) * imp; this.vy += Math.sin(this.atk.dir) * imp; this.a5.fuel -= 20; }
  }
  return r;
};

// energy blade light swings deflect bolts during their active frames
function bladeDeflect(p, scene) {
  const A = p.atk; if (p.state !== 'attack' || !A || A.def?.id !== 'energy_blade') return;
  if (A.t < A.sw.wind || A.t > A.sw.wind + A.sw.act + .04) return;
  const reach = (A.def.reach || 60) * (A.sw.reach || 1) + 24;
  for (const e of scene.entities) {
    if (e.dead || !e.deflect || e.team === 'player' || !(e.deflectable) || e.speed == null) continue;
    if (dist(p.x, p.y, e.x, e.y) > reach) continue;
    if (A.sw.shape !== 'spin' && Math.abs(angleDiff(A.dir, angleTo(p.x, p.y, e.x, e.y))) > 1.3) continue;
    const o = e.owner, back = o && !o.dead ? angleTo(e.x, e.y, o.x, o.y) : A.dir;
    const aim = p.lockTarget && !p.lockTarget.dead ? angleTo(e.x, e.y, p.lockTarget.x, p.lockTarget.y) : back;
    e.deflect(p, aim); e.pierce = Math.max(e.pierce || 0, 1); e.poise = (e.poise || 10) * 3;
    G.fx('parry', scene, e.x, e.y - 14, {}); G.sfx('parry', { pitch: 1.4 }); G.hitstop(.04);
    scene.floatText(e.x, e.y - 40, 'DEFLECT!', CYAN, 15, .7); stat('deflects');
    addHeat(p, 'energy_blade', 2, scene);
  }
}
// count every player deflect (parry or blade)
bus.on('hit', ({ target, res }) => { if (res?.deflected && target?.a5) stat('deflects'); });

// ------------------------------------------------------------------ Enemy wraps (zero-G drift)
const E = Enemy.prototype, baseEUpdate = E.update;
E.update = function (dt, scene) {
  if (!physOn(scene)) return baseEUpdate.call(this, dt, scene);
  const g = gAt(scene, this.x, this.y); this.a5g = g;
  if (this._a5f0 == null) this._a5f0 = this.friction;
  if (this._a5lowFric > 0) { this._a5lowFric -= dt; this.friction = .3; }
  else this.friction = g < 1 ? lerp(.15, this._a5f0, g) : this._a5f0;
  if (g < .5 && !this.flying) { this.flying = true; this._a5fly = true; } else if (g >= .5 && this._a5fly) { this.flying = false; this._a5fly = false; }
  if (this.a5unbraced > 0) this.a5unbraced -= dt;
  const gd = scene.a5g?.dir;
  if (gd && !isBraced(this) && !this.def?.flying) { this.vx += gd.x * gd.acc * dt; this.vy += gd.y * gd.acc * dt; }
  return baseEUpdate.call(this, dt, scene);
};
if (!Object.prototype.hasOwnProperty.call(E, 'drive')) {
  E.drive = function (dx, dy, speed, dt, accel = 12) {
    const g = this.a5g ?? 1;
    if (g < 1 && physOn(this.scene)) { if (isBraced(this) && g < .5) { accel *= .5; speed *= .6; } else accel *= .12 + .88 * g; }
    return Actor.prototype.drive.call(this, dx, dy, speed, dt, accel);
  };
}

// ------------------------------------------------------------------ splats (system)
function splat(scene, e, speed, nx, ny, other) {
  const p = scene.player, isP = e === p;
  e._a5splatCD = .35;
  // bounce
  if (nx != null) { const vn = e.vx * nx + e.vy * ny; e.vx -= 1.35 * vn * nx; e.vy -= 1.35 * vn * ny; }
  if (isP) {
    const A = p.a5; if (!A) return;
    const window = G.settings.assistInertia ? .3 : (tech('t5_magboots2') ? .22 : .15);
    if (G.time - A.blockPressT < window || A.braced) {
      if (A.dockCD <= 0) { A.dockCD = 1; p.stamina = Math.min(p.maxStamina, p.stamina + 25); scene.floatText(p.x, p.y - 64, 'PERFECT DOCK', TEAL, 18, 1); G.sfx('parry', { pitch: 2 }); hughBark(pick(BARK.dock), 'dock', 12); stat('docks'); bus.emit('a5:dock', {}); }
      e.vx *= .1; e.vy *= .1; A.braced = true; return;
    }
    const thr = G.settings.assistInertia ? 400 : PH.splatHugh; if (speed < thr) return;
    const res = p.takeHit({ dmg: (speed - thr) * .07 * (tech('t5_dampers') ? .5 : 1) + 4, poise: 25, knock: 0, kind: 'blunt', angle: Math.atan2(ny ?? 0, nx ?? 1), unblockable: true, unparryable: true, srcX: p.x - (nx ?? 0) * 30, srcY: p.y - (ny ?? 0) * 30 }, scene);
    if (res) { scene.shake(6, .2); G.sfx('hit_heavy'); scene.floatText(p.x, p.y - 64, 'OOF', '#ff9aa8', 15, .8); }
    return;
  }
  const by = e._a5thrown?.by || (e._a5knockT > 0 ? p : null);
  const dmg = Math.max(4, (speed - 200) * .16) * (other ? .6 : 1) * (e._a5satMult || 1);
  const poise = 30 + (speed - 200) * .15;
  const spec = { owner: by || null, team: by ? 'player' : 'wild', dmg, poise, knock: 0, kind: 'blunt', angle: Math.atan2(ny ?? 0, nx ?? 1), unblockable: true, unparryable: true, a5splat: true };
  const res = e.takeHit(spec, scene);
  credit(scene, e, res, spec);
  if (speed >= 380 && !e.dead) { e.stagger?.(.7); e.riposteT = Math.max(e.riposteT || 0, .8); }
  e._a5squash = .25;
  G.sfx('hit_heavy'); scene.shake(Math.min(10, speed / 60), .2); G.hitstop(.05);
  scene.floatText(e.x, e.y - 50, speed >= 380 ? 'SPLAT!!' : 'splat!', speed >= 380 ? GOLD : PAPER, speed >= 380 ? 22 : 16, 1);
  if (nx != null) { const dx = e.x - nx * e.r, dy = e.y - ny * e.r, rr2 = e.r; scene.decals.push({ x: dx, y: dy, life: 8, fade: 3, draw(ctx) { ctx.strokeStyle = 'rgba(27,20,38,.55)'; ctx.lineWidth = 3; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.ellipse(0, -rr2, rr2 * .9, rr2 * 1.4, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } }); }
  for (let i = 0; i < 5; i++) { const a = rand() * TAU; scene.particles.push({ x: e.x, y: e.y - 40, vx: Math.cos(a) * 60, vy: Math.sin(a) * 30 - 30, life: .7, max: .7, top: true, draw(ctx) { ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); for (let k = 0; k < 10; k++) { const aa = k / 10 * TAU, rr = k % 2 ? 2 : 5; ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); } }); }
  stat('splats'); bus.emit('a5:splat', { e, speed, by });
  if (by === p && rand() < .5) hughBark(pick(BARK.splat), 'splat', 10);
}
function splatCheck(scene, dt) {
  const p = scene.player;
  for (const e of scene.entities) {
    if (e.dead || e.hp == null || !(e instanceof Actor)) continue;
    if (e._a5splatCD > 0) e._a5splatCD -= dt;
    if (e._a5knockT > 0) e._a5knockT -= dt;
    if (e._a5thrown) { e._a5thrown.t -= dt; if (e._a5thrown.t <= 0) e._a5thrown = null; }
    if (e._a5squash > 0) e._a5squash -= dt;
    if (e.mass === Infinity || (e.isBoss && !e.a5splat)) continue;
    if (e._a5splatCD > 0) continue;
    const sp = Math.hypot(e.vx, e.vy);
    const g = e.a5g ?? 1, isP = e === p;
    const eligible = isP ? g < .5 : (g < .5 || e._a5knockT > 0 || e._a5thrown);
    if (!eligible) continue;
    const th = isP ? Math.min(PH.splatHugh, G.settings.assistInertia ? 400 : PH.splatHugh) - 80 : (e._a5thrown ? 180 : PH.splatMin);
    if (sp < th) continue;
    const nx = e.vx / sp, ny = e.vy / sp, look = e.r + 5;
    if (wallAt(scene, e.x + nx * look, e.y + ny * look)) {
      let bx = wallAt(scene, e.x + nx * look, e.y), by = wallAt(scene, e.x, e.y + ny * look); if (!bx && !by) bx = by = true;
      const n = { x: bx ? -Math.sign(nx) : 0, y: by ? -Math.sign(ny) : 0 }; const l = Math.hypot(n.x, n.y) || 1;
      splat(scene, e, sp, n.x / l, n.y / l); continue;
    }
    // hull entities (debris, satellites) count as walls
    let hullHit = null;
    for (const o of scene.entities) if (!o.dead && o !== e && o.tags?.has('a5_hull') && dist(o.x, o.y, e.x + nx * 6, e.y + ny * 6) < o.r + e.r) { hullHit = o; break; }
    if (hullHit) { const a = angleTo(hullHit.x, hullHit.y, e.x, e.y); e._a5satMult = hullHit.splatMult || 1; splat(scene, e, sp, Math.cos(a), Math.sin(a)); e._a5satMult = 1; hullHit.onSplat?.(scene, e, sp); continue; }
    // bowling: thrown actors hit other bodies
    if (!isP && (e._a5thrown || g < .5)) {
      for (const o of scene.entities) {
        if (o === e || o.dead || o.hp == null || o === p || !(o instanceof Actor) || o._a5splatCD > 0) continue;
        if (dist(o.x, o.y, e.x, e.y) > e.r + o.r + 3) continue;
        const a = angleTo(e.x, e.y, o.x, o.y);
        if (o.mass !== Infinity && !o.isBoss) { o.vx += e.vx * .7; o.vy += e.vy * .7; o._a5knockT = .6; o._a5thrown = { t: .5, by: e._a5thrown?.by || p }; }
        const ovx = e.vx, ovy = e.vy; e.vx *= .3; e.vy *= .3;
        splat(scene, e, sp, -Math.cos(a), -Math.sin(a), true);
        if (!o.isBoss || o.a5splat) { const s2 = o._a5thrown; o._a5thrown = s2 || { t: .3, by: p }; splat(scene, o, sp, null, null, true); }
        else { const res = o.takeHit({ owner: p, team: 'player', dmg: Math.max(6, (sp - 200) * .12), poise: 40, knock: 0, kind: 'blunt', angle: a }, scene); credit(scene, o, res, { owner: p }); }
        break;
      }
    }
  }
}
bus.on('hit', ({ target, spec }) => { if (target && spec && (spec.knock || 0) >= 200 && target.team !== 'player') target._a5knockT = .45; });

// ------------------------------------------------------------------ the system
R.systems.push({
  id: 'a5_physics',
  update(dt, scene) {
    if (!physOn(scene)) return;
    const p = scene.player;
    splatCheck(scene, dt);
    if (p?.a5) bladeDeflect(p, scene);
    // hostile laser bolts and debris drift a little slower in vacuum? no: lasers are light. Keep them honest.
  },
  drawGround(ctx, scene) {
    if (!physOn(scene)) return;
    const p = scene.player; if (!p?.a5 || p.dying) return;
    const A = p.a5, zero = (p.a5g ?? 1) < .5;
    // velocity chevron + fuel ring under Hugh
    if (zero || A.fuel < PH.fuelMax - 1) {
      ctx.save(); ctx.translate(p.x, p.y + 2);
      const f = A.fuel / PH.fuelMax;
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(27,20,38,.55)'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, 0, TAU); ctx.stroke();
      ctx.lineWidth = 3.5; ctx.strokeStyle = f < .2 ? RED : TEAL; ctx.beginPath(); ctx.ellipse(0, 0, 22, 11, 0, -Math.PI / 2, -Math.PI / 2 - TAU * f, true); ctx.stroke();
      ctx.restore();
    }
    if (zero) {
      const s = Math.hypot(p.vx, p.vy);
      if (s > 30) {
        const a = Math.atan2(p.vy, p.vx), L = 18 + Math.min(70, s * .14);
        // danger: heading into a wall fast
        let col = s > PH.cometAt ? GOLD : 'rgba(255,244,220,.8)';
        if (s > PH.splatHugh) { const tt = .6, x2 = p.x + p.vx * tt, y2 = p.y + p.vy * tt; if (!scene.map.los(p.x, p.y, x2, y2)) col = RED; }
        ctx.save(); ctx.translate(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 13); ctx.rotate(a); ctx.scale(1, .55);
        ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(L - 14, -10); ctx.lineTo(L - 9, 0); ctx.lineTo(L - 14, 10); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      for (let i = 0; i < A.trail.length; i++) { const q = A.trail[i]; ctx.globalAlpha = i / A.trail.length * .35; ctx.fillStyle = CYAN; ctx.beginPath(); ctx.ellipse(q.x, q.y - 14, 6, 6, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    // drift ghosts for fast enemies
    for (const e of scene.entities) {
      if (e.dead || e === p || e.hp == null || !(e instanceof Actor)) continue;
      const s = Math.hypot(e.vx, e.vy); if (s < 220) continue;
      for (let k = 1; k <= 3; k++) { ctx.globalAlpha = .18 / k; ctx.fillStyle = e._a5thrown ? GOLD : '#ffffff'; ctx.beginPath(); ctx.ellipse(e.x - e.vx * .03 * k, e.y - e.vy * .03 * k - e.r, e.r * .9, e.r * 1.2, 0, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
  },
  drawWorld(ctx, scene) {
    if (!physOn(scene)) return;
    const p = scene.player; if (!p?.a5 || p.dying) return;
    const A = p.a5, t = scene.time;
    // cable
    const C = A.cable;
    if (C) {
      const hx = p.x + Math.cos(p.face) * 6, hy = p.y - 22 - (p.z || 0);
      const ex = C.phase === 'attached' && C.kind === 'anchor' ? C.ax : C.x, ey = C.phase === 'attached' && C.kind === 'anchor' ? C.ay : C.y - (C.target ? 16 : 0);
      const mx = (hx + ex) / 2, my = (hy + ey) / 2 + (C.phase === 'fly' ? 6 : (C.kind === 'anchor' && (p.a5g ?? 1) >= .5 ? 2 : 8));
      ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
      ctx.strokeStyle = C.spin ? GOLD : CYAN; ctx.lineWidth = 2.5; ctx.stroke();
      circ(ctx, ex, ey, 5, C.phase === 'fly' ? PAPER : GOLD, 2);
      if (C.spin) { ctx.globalAlpha = .4; ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x, p.y, 52, 40, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    }
    // heat bar over Hugh's head when hot
    const h = heatOf(p, p.weaponId);
    if (HEAT[p.weaponId] && (h > 1 || A.overT > 0) && isA5()) {
      const w = 46, x = p.x - w / 2, y = p.y - 78 - (p.z || 0);
      rect(ctx, x, y, w, 8, 'rgba(27,20,38,.8)', 2, 4);
      const band0 = tech('t5_vents') ? 50 : 55, band1 = tech('t5_vents') ? 80 : 75;
      ctx.fillStyle = 'rgba(127,246,255,.35)'; ctx.fillRect(x + 2 + (w - 4) * band0 / 100, y + 1, (w - 4) * (band1 - band0) / 100, 6);
      const col = A.overT > 0 ? (Math.sin(t * 20) > 0 ? RED : '#ffb02e') : h > 75 ? '#ff7a2e' : h >= band0 ? CYAN : '#ffe28a';
      if (h > 0) rect(ctx, x + 2, y + 2, (w - 4) * h / 100, 4, col, 0, 2);
      if (A.coolT > 0) text(ctx, 'COOL', p.x, y - 3, 10, CYAN, 'center', 'nunito');
      else if (h >= band0 && h <= band1) text(ctx, 'VENT (R)', p.x, y - 3, 10, CYAN, 'center', 'nunito');
    }
    // brace / magnet icon
    if (A.braced) { const y = p.y - 92 - (p.z || 0); ctx.save(); ctx.translate(p.x + 22, y + 10); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 7, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 3.5; ctx.stroke(); ctx.fillStyle = PAPER; ctx.fillRect(-9, 0, 4, 4); ctx.fillRect(5, 0, 4, 4); ctx.restore(); }
  },
});

// ------------------------------------------------------------------ Hugh art: lift by z, spin while pinwheeling, wobble when squashed
const baseHughArt = R.art.hugh;
if (baseHughArt) R.art.hugh = (ctx, e, t, scene) => {
  if (!e.a5 || !physOn(scene)) return baseHughArt(ctx, e, t, scene);
  ctx.save();
  if (e.z) ctx.translate(0, -e.z);
  if (e.a5.pinT > 0) { ctx.translate(0, -16); ctx.rotate(t * 18); ctx.translate(0, 16); }
  else if ((e.a5g ?? 1) < .5 && e.state !== 'roll') { ctx.translate(0, -16); ctx.rotate(Math.sin(t * 1.3) * .12 + clamp(e.vx / 900, -.25, .25)); ctx.translate(0, 16); }
  try { baseHughArt(ctx, e, t, scene); } finally { ctx.restore(); }
};

export { heatOf, vent, fireCable };
