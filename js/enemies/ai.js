// Enemy AI framework: perception, states, attack tokens, telegraphed attacks, barks, loot, corpses, hazards.
// Each enemy type is a data definition passed to defineEnemy(def); see age0.js for examples.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { Actor } from '../core/actor.js';
import { Entity } from '../core/entity.js';
import { Projectile } from '../core/projectile.js';
import { clamp, dist, dist2, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import * as D from './draw.js';

export const DEFS = {};
export const YELLOW = '#ffec5c', RED = '#e0364c', PURPLE = '#c05aff';
const pick = a => a[Math.floor(rand() * a.length)];
const rr = (v) => Array.isArray(v) ? v[0] + rand() * (v[1] - v[0]) : v;
let barkGlobal = 0, idleBarkGlobal = 0, lastBark = '', lastBarkT = 0;
let groupSeq = 1;
export const newGroup = () => 'g' + (groupSeq++);

// Gold per normal enemy, by age: age0 2-8g, x2.5 per age.
export function goldFor(age, mult = 1) { const s = Math.pow(2.5, age) * mult; return [Math.round(2 * s), Math.round(8 * s)]; }

// ---------------- attack tokens (max N simultaneous melee attackers per target) ----------------
const TOK = new WeakMap(), RTOK = new WeakMap();
function tokSet(map, t) { let s = map.get(t); if (!s) { s = new Set(); map.set(t, s); } for (const h of s) if (h.dead || h.ai.target !== t || (map === TOK ? h.holds !== t : h.rholds !== t)) s.delete(h); return s; }
function acquire(e, t) { if (e.holds === t) return true; const s = tokSet(TOK, t); if (s.size < (t.tokenMax ?? 2)) { s.add(e); e.holds = t; return true; } return false; }
function release(e) { if (e.holds) { TOK.get(e.holds)?.delete(e); e.holds = null; } }
function acquireR(e, t) { if (e.rholds === t) return true; const s = tokSet(RTOK, t); if (s.size < (t.rangedTokenMax ?? 2)) { s.add(e); e.rholds = t; return true; } return false; }
function releaseR(e) { if (e.rholds) { RTOK.get(e.rholds)?.delete(e); e.rholds = null; } }

function playerAttacking(p) {
  if (!p) return false;
  if (p.attacking || p.swinging) return true;
  if (p.atk && p.atk.phase && p.atk.phase !== 'recover') return true;
  return typeof p.state === 'string' && /attack|swing|heavy|light|combo|thrust/.test(p.state);
}

// =====================================================================================
export class Enemy extends Actor {
  constructor(def, scene, x, y, opts = {}) {
    const st = def.stats || {};
    super({ x, y, team: 'enemy', r: st.r || 14, speed: st.speed || 110, maxHp: st.hp || 40, maxPoise: st.poise || 20, poiseRegen: st.poiseRegen || 12,
      armor: st.armor || 0, resist: { ...(st.resist || {}) }, knockResist: st.knockResist || 0, mass: st.mass || 1, friction: st.friction || 10, kind: def.id, name: def.name });
    this.def = def; this.isEnemyAI = true; this.scale = def.scale || 1;
    this.level = opts.age ?? def.age ?? 0;
    const diff = opts.difficulty || 1, lv = def.scalesWithAge ? 1 + .7 * Math.max(0, this.level - (def.age || 0)) : 1;
    this.maxHp = this.hp = Math.round((st.hp || 40) * (1 + (diff - 1) * .45) * lv * (opts.hpMult || 1));
    this.dmgMult = (1 + (diff - 1) * .2) * (def.scalesWithAge ? 1 + .45 * Math.max(0, this.level - (def.age || 0)) : 1);
    this.flying = !!def.flying; this.z = def.hover || 0; this.baseZ = this.z;
    if (def.flying) { this.solid = true; }
    if (def.static) { this.mass = Infinity; this.speed = 0; }
    this.height = def.height || 46; this.headH = (def.headH || 50) * this.scale;
    this.bleed = def.bleed; this.bleedColor = def.bleedColor; this.deathFx = def.deathFx;
    this.home = { x, y }; this.group = opts.group || null; this.patrol = opts.patrol || null;
    this.face = opts.face ?? rand() * TAU;
    for (const t of def.tags || []) this.tags.add(t); this.tags.add('enemy');
    this.ai = { target: null, scan: rand() * .3, cd: {}, gcd: .5 + rand(), side: rand() < .5 ? 1 : -1, orbitA: rand() * TAU, lastX: x, lastY: y, lostT: 0, markT: 0, mark: '', wanderT: rand() * 3, idleT: 0, stuckT: 0, px: x, py: y, retreatT: 0, strafeT: 0, spot: null, spotT: 0, dodgeCd: 0, seen: false };
    this.mag = def.mag || 0; this.alpha = 1; this.shotAgo = 9; this.aimA = this.face; this.barkT = 0; this.barkCd = rand() * 4; this.hpShowT = 0;
    // loot
    const gm = (def.lootMult || 1) * (def.tags?.includes('guard') ? 1.8 : 1);
    this.loot = def.loot === false ? null : { gold: goldFor(this.level, gm * (opts.lootMult || 1)) };
    const res = R.ages[this.level]?.resource;
    if (this.loot && res && rand() < (def.resChance ?? (def.tags?.includes('guard') ? .45 : .22))) this.loot[res] = def.tags?.includes('guard') ? [1, 3] : [1, 2];
    this.state = def.startState || opts.state || (this.patrol ? 'patrol' : opts.sleep ? 'sleep' : 'idle');
    def.init?.(this, scene, opts);
    if (opts.alert || opts.aggro) { const t = opts.target || scene.player; if (t) { this.ai.target = t; this.ai.seen = true; this.setState('chase'); this.ai.lastX = t.x; this.ai.lastY = t.y; } }
  }
  onState(s) { if (s !== 'chase') { release(this); releaseR(this); } }
  get engaged() { return this.state === 'chase' || this.state === 'alert' || this.state === 'flee' || this.state === 'reload' || this.state === 'special'; }

  // ---------------- barks ----------------
  bark(key, chance = 1, force = false) {
    const lines = this.def.barks?.[key]; if (!lines || !lines.length) return;
    if (!force && (this.barkCd > 0 || barkGlobal > 0 || rand() > chance)) return;
    const sc = this.scene; if (sc?.player && dist2(this.x, this.y, sc.player.x, sc.player.y) > 900 * 900) return;
    let text = pick(lines); const now = performance.now();
    if (text === lastBark && now - lastBarkT < 5000) { if (lines.length < 2) return; text = pick(lines.filter(l => l !== text)); }
    lastBark = text; lastBarkT = now;
    this.barkText = text; this.barkT = 1.8 + this.barkText.length * .035; this.barkCd = 5 + rand() * 6; barkGlobal = force ? .3 : .9;
  }
  mark(ch, t = .8) { this.ai.mark = ch; this.ai.markT = t; }

  // ---------------- perception ----------------
  findTarget(scene) {
    const p = scene.player; let best = null, bd = Infinity;
    const sight = (this.def.sight || 360) * (this.state === 'sleep' ? .35 : 1) * (this.engaged ? 1.6 : 1);
    const fov = this.def.fov ?? 1.3;
    const consider = (e) => {
      if (!e || e.dead || e.hp == null || e === this || !scene.hostile(this, e) || e.hidden || e.ignoreAI) return;
      const s = sight * (1 - .6 * (e.stealth || 0));
      const d2 = dist2(this.x, this.y, e.x, e.y); if (d2 > s * s || d2 > bd) return;
      const d = Math.sqrt(d2);
      if (!this.engaged && d > 110 && Math.abs(angleDiff(this.face, angleTo(this.x, this.y, e.x, e.y))) > fov) return;
      if (!scene.map.los(this.x, this.y, e.x, e.y)) return;
      best = e; bd = d2 * (e === p ? .6 : 1);
    };
    consider(p);
    for (const e of scene.entities) if (e !== p && (e.team === 'player' || e.team === 'wild' || e.tags.has('ally')) && !(e instanceof Projectile)) consider(e);
    return best;
  }
  alertTo(t, scene, delay = 0, share = true) {
    if (!t || t.dead || this.dead) return;
    this.ai.target = t; this.ai.lastX = t.x; this.ai.lastY = t.y; this.ai.lostT = 0; this.ai.seen = true;
    if (this.state === 'flee' || this.state === 'reload' || this.state === 'special' || this.state === 'chase') return;
    this.setState('alert'); this.ai.alertDur = (this.def.alertTime ?? .55) + delay; this.mark('!', .9 + delay);
    this.bark('alert', .65);
    if (share) this.shareAggro(t, scene);
    this.def.onAlert?.(this, scene, t);
  }
  shareAggro(t, scene) {
    for (const o of scene.entities) {
      if (!o.isEnemyAI || o === this || o.dead || o.engaged || o.state === 'return') continue;
      const d2 = dist2(this.x, this.y, o.x, o.y);
      if ((o.group && o.group === this.group && d2 < 650 * 650) || d2 < 260 * 260) o.alertTo(t, scene, .15 + rand() * .35, false);
    }
  }
  hear(scene, x, y, src) {
    if (this.dead || this.engaged || this.state === 'return') return;
    if (src && scene.hostile(this, src) && !src.dead) this.alertTo(src, scene, .2);
    else { this.ai.lastX = x; this.ai.lastY = y; this.setState('search'); this.mark('?', 1.2); }
  }

  // ---------------- movement helpers ----------------
  steer(scene, tx, ty, speed, dt) {
    const d = dist(this.x, this.y, tx, ty); if (d < 4) return;
    let a = angleTo(this.x, this.y, tx, ty); const m = scene.map, look = this.r + 16;
    const blocked = ang => m.walkBlocked(this.x + Math.cos(ang) * look, this.y + Math.sin(ang) * look, this.flying);
    if (blocked(a)) for (const off of [.6, -.6, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5]) { const b = a + off * this.ai.side; if (!blocked(b)) { a = b; break; } }
    this.drive(Math.cos(a), Math.sin(a), Math.min(speed, d * 6), dt, this.def.accel || 10);
    this.moveA = a;
  }
  walkable(scene, x, y) { const m = scene.map, r = this.r; return !m.walkBlocked(x, y, this.flying) && !m.walkBlocked(x + r, y, this.flying) && !m.walkBlocked(x - r, y, this.flying) && !m.walkBlocked(x, y + r, this.flying) && !m.walkBlocked(x, y - r, this.flying); }
  // pick a nearby spot: want 'shoot' (line of sight, preferred distance) or 'cover' (no line of sight)
  findSpot(scene, t, want, band = [150, 320]) {
    let best = null, bs = -1e9; const mid = (band[0] + band[1]) / 2;
    for (let i = 0; i < 14; i++) {
      const a = rand() * TAU, rad = 50 + rand() * 190, x = this.x + Math.cos(a) * rad, y = this.y + Math.sin(a) * rad;
      if (!this.walkable(scene, x, y)) continue;
      const los = scene.map.los(x, y, t.x, t.y), d = dist(x, y, t.x, t.y);
      const s = want === 'shoot' ? (los ? 100 : 0) - Math.abs(d - mid) * .35 - rad * .08 : (los ? 0 : 100) + (d > band[0] ? 25 : -40) - rad * .15;
      if (s > bs) { bs = s; best = { x, y }; }
    }
    return best;
  }
  faceTarget(dt, rate = 8) { const t = this.ai.target; if (t) this.faceToward(t.x, t.y, rate, dt); }

  // ---------------- main update ----------------
  update(dt, scene) {
    this.tickActor(dt);
    const ai = this.ai, def = this.def;
    if (def.static) { this.vx = this.vy = 0; }
    if (this.barkT > 0) this.barkT -= dt; if (this.barkCd > 0) this.barkCd -= dt; if (ai.markT > 0) ai.markT -= dt; if (this.hpShowT > 0) this.hpShowT -= dt;
    if (ai.gcd > 0) ai.gcd -= dt; if (ai.dodgeCd > 0) ai.dodgeCd -= dt; this.shotAgo += dt; if (this.dodgeT > 0) this.dodgeT -= dt;
    for (const k in ai.cd) if (ai.cd[k] > 0) ai.cd[k] -= dt;
    if (this.flying) this.z += ((this.targetZ ?? this.baseZ) + Math.sin(scene.time * 3 + this.id) * 3 - this.z) * Math.min(1, dt * 5);
    def.tick?.(this, scene, dt);
    if (this.dead) return;
    if (this.grabbing) return this.updateGrab(scene, dt);
    if (this.staggerT > 0) { if (this.atk) this.cancelAttack(); this.aiming = false; return; }
    if (this.dodgeT > 0) { const sp = this.def.dodge?.speed || 420; this.vx = Math.cos(this.dodgeA) * sp; this.vy = Math.sin(this.dodgeA) * sp; return; }
    const p = scene.player;
    // far from the player: sleep cheaply
    if (p && dist2(this.x, this.y, p.x, p.y) > 1700 * 1700 && !this.engaged) return;
    // perception
    ai.scan -= dt;
    if (ai.scan <= 0) {
      ai.scan = .22 + rand() * .08;
      if (this.state !== 'return' && this.state !== 'flee') {
        const t = this.findTarget(scene);
        if (t) {
          if (!this.engaged) this.alertTo(t, scene);
          else if (t !== ai.target && (!ai.target || ai.target.dead || dist2(this.x, this.y, t.x, t.y) < dist2(this.x, this.y, ai.target.x, ai.target.y) * .5)) { release(this); releaseR(this); ai.target = t; }
          if (t === ai.target) { ai.lastX = t.x; ai.lastY = t.y; ai.lostT = 0; ai.seen = true; }
        } else if (this.engaged) { ai.seen = false; }
      }
      if (ai.target && (ai.target.dead || ai.target.hp <= 0) && this.engaged && this.state !== 'flee') { this.bark('kill', 1, true); this.giveUp(); }
    }
    if (this.atk) return this.runAttack(scene, dt);
    if (!ai.seen && this.engaged && this.state === 'chase') { ai.lostT += dt; if (ai.lostT > (def.persist ?? 3.5)) { this.setState('search'); this.mark('?', 1.4); this.bark('search', .6); release(this); } }
    // leash
    if (this.engaged && this.state !== 'flee' && !def.noLeash && dist2(this.x, this.y, this.home.x, this.home.y) > (def.leash || 900) ** 2 && (!ai.seen || dist2(this.x, this.y, ai.target?.x ?? 0, ai.target?.y ?? 0) > 300 * 300)) { this.bark('search', .5); this.giveUp(); }
    const fn = this['st_' + this.state];
    if (def.states?.[this.state]) def.states[this.state](this, scene, dt); else if (fn) fn.call(this, scene, dt); else this.st_idle(scene, dt);
    // stuck detection
    if (Math.hypot(this.vx, this.vy) > 40) { if (dist2(this.x, this.y, ai.px, ai.py) < 4) { ai.stuckT += dt; if (ai.stuckT > .6) { ai.side *= -1; ai.strafe = -(ai.strafe || 1); ai.stuckT = 0; ai.spot = null; } } else ai.stuckT = 0; }
    ai.px = this.x; ai.py = this.y;
    if (this.state === 'idle' && idleBarkGlobal <= 0 && rand() < dt * .15 && p && dist2(this.x, this.y, p.x, p.y) < 520 * 520) { this.bark('idle', 1); if (this.barkT > 0) idleBarkGlobal = 6 + rand() * 4; }
  }
  giveUp() { release(this); releaseR(this); this.ai.target = null; this.aiming = false; this.setState('return'); }

  // ---------------- states ----------------
  st_idle(scene, dt) {
    const ai = this.ai; this.aiming = false;
    if (this.def.static) return;
    ai.wanderT -= dt;
    if (ai.wanderT <= 0) { ai.wanderT = 2.5 + rand() * 4; if (rand() < .55 && !this.def.noWander) { const r = this.def.wander ?? 110, a = rand() * TAU; ai.wx = this.home.x + Math.cos(a) * r * rand(); ai.wy = this.home.y + Math.sin(a) * r * rand(); } else { ai.wx = null; this.face += (rand() - .5) * 2.4; } }
    if (ai.wx != null) { this.steer(scene, ai.wx, ai.wy, this.speed * .35, dt); this.faceToward(ai.wx, ai.wy, 4, dt); if (dist2(this.x, this.y, ai.wx, ai.wy) < 100) ai.wx = null; }
  }
  st_sleep() { }
  st_patrol(scene, dt) {
    const pts = this.patrol; if (!pts?.length) return this.setState('idle');
    const ai = this.ai; ai.pi = ai.pi || 0; const pt = pts[ai.pi % pts.length];
    this.steer(scene, pt.x, pt.y, this.speed * .45, dt); this.faceToward(pt.x, pt.y, 5, dt);
    if (dist2(this.x, this.y, pt.x, pt.y) < 30 * 30) { ai.pi++; ai.pauseT = 1 + rand(); }
  }
  st_alert(scene, dt) {
    this.faceTarget(dt, 10);
    if (this.stateT > (this.ai.alertDur ?? .5)) this.setState('chase');
  }
  st_search(scene, dt) {
    const ai = this.ai;
    if (dist2(this.x, this.y, ai.lastX, ai.lastY) > 30 * 30 && this.stateT < 5) { this.steer(scene, ai.lastX, ai.lastY, this.speed * .6, dt); this.faceToward(ai.lastX, ai.lastY, 6, dt); }
    else { this.face += Math.sin(this.stateT * 2) * dt * 2; if (this.stateT > 7 || (this.stateT > 2.5 && dist2(this.x, this.y, ai.lastX, ai.lastY) <= 30 * 30 && rand() < dt)) this.giveUp(); }
  }
  st_return(scene, dt) {
    const h = this.home; this.aiming = false;
    this.hp = Math.min(this.maxHp, this.hp + this.maxHp * .2 * dt);
    if (dist2(this.x, this.y, h.x, h.y) > 40 * 40 && this.stateT < 12) { this.steer(scene, h.x, h.y, this.speed * .8, dt); this.faceToward(h.x, h.y, 6, dt); }
    else { this.hp = this.maxHp; this.setState(this.patrol ? 'patrol' : 'idle'); }
  }
  st_flee(scene, dt) {
    const t = this.ai.target || scene.player; const ft = this.ai.fleeT ?? 3;
    if (t) {
      let a = angleTo(t.x, t.y, this.x, this.y) + Math.sin(this.stateT * 2) * .5;
      this.steer(scene, this.x + Math.cos(a) * 120, this.y + Math.sin(a) * 120, this.speed * (this.def.fleeSpeed || 1.15), dt);
      this.face = this.moveA ?? a;
    }
    this.def.whileFleeing?.(this, scene, dt);
    if (this.stateT > ft && !this.def.fleeForever) { this.setState('chase'); }
  }
  st_reload(scene, dt) {
    const ai = this.ai, t = ai.target, def = this.def;
    if (!ai.reloadStarted) {
      if (def.cover && t && ai.spot === null && !ai.coverTried) { ai.spot = this.findSpot(scene, t, 'cover', def.keep); ai.coverTried = true; }
      if (ai.spot && this.stateT < 1.4 && dist2(this.x, this.y, ai.spot.x, ai.spot.y) > 20 * 20) { this.steer(scene, ai.spot.x, ai.spot.y, this.speed, dt); this.face = this.moveA ?? this.face; return; }
      ai.reloadStarted = true; ai.reloadT = def.reload || 1.6; this.bark('reload', .8); ai.spot = null;
    }
    this.aiming = false;
    if (t && dist2(this.x, this.y, t.x, t.y) < 90 * 90) this.steer(scene, this.x - (t.x - this.x), this.y - (t.y - this.y), this.speed * .7, dt);
    ai.reloadT -= dt;
    if (ai.reloadT <= 0) { this.mag = def.mag; ai.reloadStarted = false; ai.coverTried = false; G.sfx('reload'); this.setState('chase'); }
  }
  st_special(scene, dt) { this.def.special?.(this, scene, dt); }

  // The combat brain: choose attacks, approach, circle, keep distance.
  st_chase(scene, dt) {
    const ai = this.ai, def = this.def, t = ai.target;
    if (!t || t.dead) return this.giveUp();
    const d = dist(this.x, this.y, t.x, t.y), los = ai.seen;
    // try attacking
    if (ai.gcd <= 0 && (los || def.static)) {
      const a = this.chooseAttack(d, scene, t);
      if (a) {
        const melee = a.token ?? (a.type === 'melee' || a.type === 'charge' || a.type === 'slam' || a.type === 'cone');
        if (melee ? acquire(this, t) : acquireR(this, t)) { if (d <= a.range[1] + (melee ? 0 : 40)) { ai.tokT = 0; return this.startAttack(a, scene); } if (!melee) releaseR(this); }
      }
    }
    // reactive dodge
    if (def.dodge && ai.dodgeCd <= 0 && d < 110 && playerAttacking(t) && rand() < def.dodge.chance * dt * 8) return this.doDodge(scene, t);
    if (def.static) { this.faceTarget(dt, def.turn || 3); return; }
    const style = def.style || 'melee';
    if (style === 'ranged' || style === 'flyer') return this.moveRanged(scene, dt, t, d, los);
    return this.moveMelee(scene, dt, t, d, los);
  }
  moveMelee(scene, dt, t, d, los) {
    const ai = this.ai, def = this.def;
    if (!los) { this.steer(scene, ai.lastX, ai.lastY, this.speed, dt); this.face = this.moveA ?? this.face; return; }
    if (ai.retreatT > 0) { ai.retreatT -= dt; const a = angleTo(t.x, t.y, this.x, this.y); this.steer(scene, this.x + Math.cos(a) * 80, this.y + Math.sin(a) * 80, this.speed * .8, dt); this.faceTarget(dt, 6); return; }
    const reach = def.engage || 60;
    const hasTok = this.holds === t || tokSet(TOK, t).size < (t.tokenMax ?? 2);
    const cur = angleTo(t.x, t.y, this.x, this.y);
    if (hasTok && ai.gcd < .6) {
      // approach, optionally flanking around to the target's back
      let want = cur;
      if (def.flank) { const back = (t.face ?? 0) + Math.PI + ai.side * .5; want = cur + clamp(angleDiff(cur, back), -.6, .6); }
      if (this.holds === t) { ai.tokT = (ai.tokT || 0) + dt; if (ai.tokT > 4) { release(this); ai.tokT = 0; ai.gcd = 1; } }
      const rad = Math.max(reach * .6, Math.min(d - 30, reach * .85));
      this.steer(scene, t.x + Math.cos(want) * rad, t.y + Math.sin(want) * rad, this.speed * (d > 260 ? (def.sprint || 1.25) : 1), dt);
    } else {
      // circle at a respectful distance waiting for a turn
      const ring = (def.ring || 120) + this.r;
      ai.orbitA = cur + ai.side * .38;
      ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = 1.5 + rand() * 2.5; if (rand() < .4) ai.side *= -1; }
      const tx = t.x + Math.cos(ai.orbitA) * ring, ty = t.y + Math.sin(ai.orbitA) * ring;
      this.steer(scene, tx, ty, this.speed * (d > ring + 120 ? 1 : .5), dt);
    }
    this.faceTarget(dt, def.turn || 7);
  }
  moveRanged(scene, dt, t, d, los) {
    const ai = this.ai, def = this.def, band = def.keep || [160, 320];
    this.faceTarget(dt, def.turn || 6);
    ai.spotT -= dt;
    if (!los) {
      if (!ai.spot || ai.spotT <= 0) { ai.spot = this.findSpot(scene, t, 'shoot', band) || { x: ai.lastX, y: ai.lastY }; ai.spotT = 1.5; }
    } else if (d < band[0]) {
      const a = angleTo(t.x, t.y, this.x, this.y) + ai.side * .5; ai.spot = { x: this.x + Math.cos(a) * 90, y: this.y + Math.sin(a) * 90 }; ai.spotT = .4;
    } else if (d > band[1]) { ai.spot = { x: t.x, y: t.y }; ai.spotT = .3; }
    else if (!ai.spot || ai.spotT <= 0) {
      // strafe sideways around the target (gunslingers, drones)
      ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = 1 + rand() * 2; if (rand() < .5) ai.side *= -1; }
      const cur = angleTo(t.x, t.y, this.x, this.y) + ai.side * (def.strafe ?? .35);
      ai.spot = { x: t.x + Math.cos(cur) * d, y: t.y + Math.sin(cur) * d }; ai.spotT = .5;
    }
    if (ai.spot) this.steer(scene, ai.spot.x, ai.spot.y, this.speed * (los ? (def.strafeSpeed || .7) : 1), dt);
    if (ai.spot && dist2(this.x, this.y, ai.spot.x, ai.spot.y) < 15 * 15) ai.spot = null;
  }
  doDodge(scene, t) {
    const ai = this.ai, dg = this.def.dodge; ai.dodgeCd = dg.cd || 2.5;
    const a = angleTo(t.x, t.y, this.x, this.y) + (rand() < .5 ? 1 : -1) * (.6 + rand() * .9);
    this.vx = Math.cos(a) * (dg.speed || 420); this.vy = Math.sin(a) * (dg.speed || 420); this.dodgeT = .32; this.invuln = .3; this.dodgeA = a;
    G.fx('dust', scene, this.x, this.y, {}); G.sfx('dodge'); this.bark('dodge', .5);
    this.def.onDodge?.(this, scene);
  }

  // ---------------- attacks ----------------
  chooseAttack(d, scene, t) {
    const list = this.def.attacks || []; let tot = 0; const ok = [];
    for (const a of list) {
      if ((this.ai.cd[a.id] || 0) > 0) continue;
      if (d < a.range[0] || d > a.range[1] + (a.type === 'melee' ? 70 : 40)) continue;
      if (a.cond && !a.cond(this, scene, t, d)) continue;
      if ((a.ammo || (a.type === 'shoot' && a.ammo !== false)) && this.def.mag && this.mag <= 0) continue;
      ok.push(a); tot += a.weight || 1;
    }
    if (!ok.length) { if (this.def.mag && this.mag <= 0) this.setState('reload'); return null; }
    let r = rand() * tot; for (const a of ok) { r -= a.weight || 1; if (r <= 0) return a; } return ok[0];
  }
  startAttack(a, scene) {
    const wind = rr(a.windup ?? .5);
    this.atk = { a, phase: 'windup', t: 0, dur: wind, hitSet: new Set(), data: {} };
    this.ai.cd[a.id] = rr(a.cd ?? 1.5) * (.85 + rand() * .3); this.ai.gcd = rr(a.gcd ?? .35);
    this.telegraph = wind; this.telegraphColor = a.color || (a.unblockable || a.grab ? RED : YELLOW);
    this.atkPose = a.pose || (a.type === 'shoot' || a.type === 'beam' ? 'aim' : a.type === 'lob' ? 'throw' : 'swing');
    if (a.type === 'shoot' || a.type === 'beam') { this.aiming = true; this.aimA = this.ai.target ? angleTo(this.x, this.y, this.ai.target.x, this.ai.target.y) : this.face; this.aimLocked = false; }
    if (a.bark) this.bark(a.bark, a.barkChance ?? .5);
    else this.bark('attack', .2);
    if (a.sfxWind) G.sfx(a.sfxWind);
    ATK[a.type]?.wind?.(this, scene, this.atk);
    a.wind?.(this, scene, this.atk);
  }
  cancelAttack() {
    const A = this.atk; if (!A) return; this.atk = null; this.telegraph = 0; this.breath = false; this.aiming = false; this.beam = null;
    A.a.cancel?.(this, A); release(this); releaseR(this);
  }
  runAttack(scene, dt) {
    const A = this.atk, a = A.a, t = this.ai.target; A.t += dt;
    if (A.phase === 'windup') {
      const lockAt = A.dur - (a.lock ?? (a.type === 'shoot' || a.type === 'beam' ? .28 : .15));
      if (t && A.t < lockAt) {
        this.faceToward(t.x, t.y, a.track ?? 5, dt);
        if (this.aiming) { const ta = angleTo(this.x, this.y, t.x, t.y); this.aimA += clamp(angleDiff(this.aimA, ta), -(a.aimTrack ?? 5) * dt, (a.aimTrack ?? 5) * dt); }
      } else if (this.aiming && !this.aimLocked) { this.aimLocked = true; A.data.lockedAt = scene.time; if (a.glint !== false) G.sfx(a.lockSfx || 'empty'); }
      if (a.creep) this.drive(Math.cos(this.face), Math.sin(this.face), a.creep, dt);
      ATK[a.type]?.windTick?.(this, scene, A, dt); a.windTick?.(this, scene, A, dt);
      if (A.t >= A.dur) { A.phase = 'active'; A.t = 0; A.dur = rr(a.active ?? .15); this.telegraph = 0; ATK[a.type]?.begin?.(this, scene, A); a.begin?.(this, scene, A); }
    } else if (A.phase === 'active') {
      ATK[a.type]?.tick?.(this, scene, A, dt); a.tick?.(this, scene, A, dt);
      if (!this.atk) return; // cancelled (parried / wall bonk)
      if (A.t >= A.dur) { A.phase = 'recover'; A.t = 0; A.dur = rr(a.recover ?? .5); this.breath = false; this.beam = null; ATK[a.type]?.end?.(this, scene, A); a.end?.(this, scene, A); }
    } else {
      if (a.recoverTick) a.recoverTick(this, scene, A, dt);
      if (A.t >= A.dur) {
        this.atk = null; this.aiming = false; releaseR(this);
        if (a.chain && rand() < (a.chainP ?? .6) && t && !t.dead) { const n = this.def.attacks.find(x => x.id === a.chain); if (n) return this.startAttack(n, scene); }
        release(this);
        if (this.def.hitAndRun) this.ai.retreatT = .5 + rand() * .6;
        if (this.def.mag && this.mag <= 0) this.setState('reload');
        a.after?.(this, scene);
      }
    }
  }
  // Called with the results of scene.hit for any attack.
  handleHits(scene, A, res) {
    for (const h of res) {
      const r = h.res || {};
      if (r.parried || r.parry) { this.onParried(scene, h.target); return; }
      if (r.blocked) { A.blocked = true; this.vx -= Math.cos(this.face) * 120; this.vy -= Math.sin(this.face) * 120; A.a.onBlocked?.(this, scene, h.target); continue; }
      if (r.hit) { A.a.onHit?.(this, scene, h.target, r, A); this.def.onHitTarget?.(this, scene, h.target, r, A); if (A.a.grab && !this.grabbing && !h.target.dead) this.startGrab(scene, h.target, A.a); }
    }
  }
  onParried(a1, a2) { // called by us (scene, by) or by the player's parry (player, scene)
    const scene = a1?.entities ? a1 : a2;
    this.cancelAttack(); if (this.staggerT <= 0) this.stagger(this.def.parryStagger ?? 1.1); this.riposteT = Math.max(this.riposteT, 1.1);
    this.bark('parried', .8, true);
  }
  onStagger(time) { if (this.atk) this.cancelAttack(); if (this.grabbing) this.endGrab(this.scene, false); this.aiming = false; if (time > .5) this.bark('stagger', .4); }

  // ---------------- grabs ----------------
  startGrab(scene, t, a) {
    this.grabbing = { t, a, time: 0, tick: 0 }; t.grabbedBy = this; this.cancelAttack(); this.holds = null;
    this.bark('grab', 1, true); bus.emit('player:grabbed', { by: this, target: t, scene });
  }
  updateGrab(scene, dt) {
    const g = this.grabbing, t = g.t; g.time += dt; g.tick -= dt;
    if (t.dead || this.dead) return this.endGrab(scene, false);
    const hx = this.x + Math.cos(this.face) * (this.r + t.r - 2), hy = this.y + Math.sin(this.face) * (this.r + t.r - 2);
    t.x = hx; t.y = hy; t.vx = t.vy = 0; this.vx = this.vy = 0; this.pose = 'grab';
    if (g.tick <= 0) { g.tick = .4; scene.hit({ owner: this, team: this.team, shape: 'circle', x: t.x, y: t.y, r: 4, dmg: (g.a.grabDmg || 6) * this.dmgMult, poise: 0, knock: 0, kind: g.a.kind || 'blunt', hitSet: new Set(), unblockable: true, grab: true }); scene.shake(4, .1); }
    if (g.time > (g.a.grabDur || 1.3)) this.endGrab(scene, true);
  }
  endGrab(scene, toss) {
    const g = this.grabbing; if (!g) return; this.grabbing = null; g.t.grabbedBy = null;
    if (toss && scene) { scene.hit({ owner: this, team: this.team, shape: 'circle', x: g.t.x, y: g.t.y, r: 6, dmg: (g.a.throwDmg || 10) * this.dmgMult, poise: 60, knock: 520, kind: 'blunt', hitSet: new Set(), unblockable: true, angle: this.face }); G.sfx('hit_heavy'); scene.shake(10, .25); }
    this.ai.gcd = 1;
  }

  // ---------------- damage hooks ----------------
  onBeforeHit(info, scene) { return this.def.beforeHit?.(this, info, scene) || null; }
  onHurt(info, scene, dmg, staggered) {
    this.hpShowT = 4; const src = info.owner;
    if (!this.engaged || this.state === 'return') { if (src && !src.dead && scene.hostile(this, src)) { this.ai.target = src; this.ai.seen = true; this.ai.lastX = src.x; this.ai.lastY = src.y; this.setState('chase'); this.mark('!', .7); this.shareAggro(src, scene); } }
    this.bark('hurt', .25);
    this.def.onHurt?.(this, scene, info, dmg, staggered);
    if (this.dead) return;
    if (this.def.dodge && !staggered && this.ai.dodgeCd <= 0 && !this.atk && rand() < (this.def.dodge.afterHit ?? .35) && src) this.doDodge(scene, src);
    if (this.def.fleeAt && this.hp < this.maxHp * this.def.fleeAt && this.state !== 'flee' && !this.ai.fled && rand() < (this.def.fleeChance ?? .6)) { this.ai.fled = true; this.cancelAttack(); this.ai.fleeT = 3 + rand() * 2; this.setState('flee'); this.bark('flee', 1, true); }
  }
  onDeath(scene, info) {
    release(this); releaseR(this); if (this.grabbing) this.endGrab(scene, false);
    if (scene) {
      this.bark('death', .7, true);
      scene.add(new Corpse(this));
      G.sfx(this.def.deathSfx || 'death');
      this.def.onDeath?.(this, scene, info);
    }
  }
  draw(ctx, scene) { drawEnemy(ctx, this, scene); }
}

// =====================================================================================
// Attack types. An attack def: { id, type, range:[min,max], windup, active, recover, cd, gcd, weight, pose, color, track, lock,
//   dmg, poise, knock, kind, unblockable, grab, chain, chainP, bark, cond(e,s,t,d), wind/windTick/begin/tick/end/after hooks, ... }
export const ATK = {
  melee: {
    begin(e, s, A) {
      const a = A.a; e.vx += Math.cos(e.face) * (a.lunge ?? 120); e.vy += Math.sin(e.face) * (a.lunge ?? 120);
      G.sfx(a.heavy || a.unblockable ? 'swing_heavy' : 'swing');
      if (a.fx !== false) G.fx('slash', s, e.x + Math.cos(e.face) * (a.off ?? e.r * .5), e.y + Math.sin(e.face) * (a.off ?? e.r * .5) - 16, { angle: e.face, r: a.reach, arc: a.arc ?? 1.8, color: a.slashColor || (a.unblockable ? '#ff9a9a' : '#fff') });
    },
    tick(e, s, A, dt) {
      const a = A.a; if (a.lungeHold) e.drive(Math.cos(e.face), Math.sin(e.face), a.lungeHold, dt, 20);
      if (a.rehit) { A.data.rh = (A.data.rh ?? a.rehit) - dt; if (A.data.rh <= 0) { A.data.rh = a.rehit; A.hitSet = new Set(); } }
      const off = a.off ?? e.r * .5, ox = e.x + Math.cos(e.face) * off, oy = e.y + Math.sin(e.face) * off;
      const res = s.hit({ owner: e, team: e.team, shape: a.shape || 'arc', x: ox, y: oy, r: a.reach, angle: e.face, arc: a.arc ?? 1.8, x2: ox + Math.cos(e.face) * a.reach, y2: oy + Math.sin(e.face) * a.reach, w: a.w || 10,
        dmg: a.dmg * e.dmgMult, poise: a.poise ?? a.dmg, knock: a.knock ?? 160, kind: a.kind || 'slash', hitSet: A.hitSet, unblockable: !!a.unblockable, grab: !!a.grab, unparryable: !!a.grab, heavy: !!a.heavy });
      if (res.length) e.handleHits(s, A, res);
    },
  },
  slam: {
    begin(e, s, A) {
      const a = A.a, off = a.off ?? e.r + 10, x = e.x + Math.cos(e.face) * off, y = e.y + Math.sin(e.face) * off;
      const res = s.hit({ owner: e, team: e.team, shape: 'circle', x, y, r: a.reach, dmg: a.dmg * e.dmgMult, poise: a.poise ?? a.dmg * 1.5, knock: a.knock ?? 340, kind: a.kind || 'blunt', hitSet: A.hitSet, unblockable: !!a.unblockable, heavy: true, parryable: !a.unblockable });
      G.fx('shockwave', s, x, y, { r: a.reach }); G.fx('dust', s, x, y, { n: 12 }); G.sfx('hit_heavy'); s.shake(a.shake ?? 8, .25);
      if (res.length) e.handleHits(s, A, res);
    },
  },
  charge: {
    windTick(e, s, A) { A.data.dir = e.face; if (s.time % .2 < .02) G.fx('dust', s, e.x - Math.cos(e.face) * 10, e.y, { n: 3 }); },
    begin(e, s, A) { A.data.dir = e.face; e.ai.bonk = false; G.sfx('roar'); e.chargeOn = true; },
    tick(e, s, A, dt) {
      const a = A.a, dir = A.data.dir; e.drive(Math.cos(dir), Math.sin(dir), a.speed || 520, dt, 25); e.face = dir;
      if (s.time % .08 < .02) G.fx('dust', s, e.x, e.y, { n: 2 });
      const res = s.hit({ owner: e, team: e.team, shape: 'circle', x: e.x + Math.cos(dir) * e.r * .6, y: e.y + Math.sin(dir) * e.r * .6, r: e.r + 8, dmg: a.dmg * e.dmgMult, poise: a.poise ?? 60, knock: a.knock ?? 420, kind: a.kind || 'blunt', hitSet: A.hitSet, unblockable: !!a.unblockable, heavy: true, grab: !!a.grab, unparryable: !!a.grab });
      if (res.length) { e.handleHits(s, A, res); if (a.stopOnHit && e.atk) A.t = A.dur; }
      const look = e.r + 10;
      if (s.map.walkBlocked(e.x + Math.cos(dir) * look, e.y + Math.sin(dir) * look, e.flying) && A.t > .08) {
        e.chargeOn = false; e.cancelAttack(); e.vx = -Math.cos(dir) * 160; e.vy = -Math.sin(dir) * 160;
        e.stagger(a.wallStun ?? 1.6); e.riposteT = a.wallStun ?? 1.6; s.shake(10, .3); G.sfx('hit_heavy'); G.fx('impact', s, e.x + Math.cos(dir) * e.r, e.y + Math.sin(dir) * e.r - 20, {}); e.bark('bonk', 1, true);
      }
    },
    end(e) { e.chargeOn = false; },
  },
  shoot: {
    begin(e, s, A) { const a = A.a; A.data.left = a.shots || 1; A.data.next = 0; A.dur = (a.shots - 1 || 0) * (a.interval || .1) + .06; A.data.sweep = -(a.sweep || 0) / 2; },
    tick(e, s, A, dt) {
      const a = A.a, d = A.data; d.next -= dt;
      if (a.sweep) d.sweep += a.sweep / Math.max(.01, A.dur) * dt;
      while (d.next <= 0 && d.left > 0) {
        if (a.ammo !== false && e.def.mag) { if (e.mag <= 0) { d.left = 0; A.t = A.dur; break; } e.mag--; }
        const n = a.pellets || 1;
        for (let i = 0; i < n; i++) fireProj(e, s, e.aimA + (d.sweep || 0) + (rand() - .5) * (a.spread || 0) + (n > 1 ? (i / (n - 1) - .5) * (a.fan || .4) : 0), a.proj || {}, i > 0);
        d.left--; d.next += a.interval || .1; e.shotAgo = 0;
        if (a.recoil) { e.vx -= Math.cos(e.aimA) * a.recoil; e.vy -= Math.sin(e.aimA) * a.recoil; }
      }
    },
  },
  beam: {
    begin(e, s, A) { e.beam = { a: e.aimA, len: 0, w: A.a.width || 6, color: A.a.beamColor || '#ff3a5a' }; A.data.tickT = 0; G.sfx(A.a.sfx || 'laser'); e.shotAgo = 0; },
    tick(e, s, A, dt) {
      const a = A.a; if (a.sweep) e.aimA += a.sweep * (A.data.dir || 1) * dt;
      A.data.tickT -= dt; if (A.data.tickT <= 0) { A.data.tickT = a.rehit || 99; A.hitSet = new Set(); }
      const len = beamLen(s, e.x, e.y, e.aimA, a.reach || 700); e.beam.a = e.aimA; e.beam.len = len;
      const x2 = e.x + Math.cos(e.aimA) * len, y2 = e.y + Math.sin(e.aimA) * len;
      const res = s.hit({ owner: e, team: e.team, shape: 'line', x: e.x, y: e.y, x2, y2, w: (a.width || 6) / 2, dmg: a.dmg * e.dmgMult, poise: a.poise ?? a.dmg, knock: a.knock ?? 60, kind: a.kind || 'laser', hitSet: A.hitSet });
      if (res.length) e.handleHits(s, A, res);
      if (rand() < .5) G.fx('sparks', s, x2, y2, { n: 2, color: e.beam.color });
    },
  },
  lob: {
    begin(e, s, A) {
      const a = A.a, t = e.ai.target; if (!t) return;
      const n = a.count || 1;
      for (let i = 0; i < n; i++) {
        const sp = a.scatter ?? 30, tx = t.x + (t.vx || 0) * (a.lead ?? .25) + (rand() - .5) * sp * 2 * (i ? 2 : 1), ty = t.y + (t.vy || 0) * (a.lead ?? .25) + (rand() - .5) * sp * 2 * (i ? 2 : 1);
        const d = dist(e.x, e.y, tx, ty);
        s.add(new Lob({ x: e.x + Math.cos(e.face) * 10, y: e.y, tx, ty, T: a.flight ?? clamp(d / 330, .6, 1.25) + i * .12, H: a.apex ?? 90, owner: e, team: e.team, blast: a.blast || 60, dmg: a.dmg * e.dmgMult, kind: a.kind || 'explosion', look: a.look || 'bomb', onLand: a.onLand, deflectable: a.deflectable !== false }));
      }
      G.sfx(a.sfx || 'swing');
    },
  },
  cone: {
    begin(e, s, A) { e.breath = true; A.data.tick = 0; A.data.zone = 0; G.sfx(A.a.sfx || 'fire'); },
    tick(e, s, A, dt) {
      const a = A.a, t = e.ai.target; if (t && a.track2) e.faceToward(t.x, t.y, a.track2, dt);
      e.aimA = e.face;
      const mx = e.x + Math.cos(e.face) * (e.r + 6), my = e.y + Math.sin(e.face) * (e.r + 6);
      for (let i = 0; i < 2; i++) { const ang = e.face + (rand() - .5) * (a.arc || .8), sp = 260 + rand() * 180; s.particles.push({ x: mx, y: my, z: (e.z || 0) + (a.mouthZ ?? 22), vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: (a.reach || 150) / sp, max: (a.reach || 150) / sp, size: 9 + rand() * 8, color: rand() < .5 ? (a.c1 || '#ff8a2a') : (a.c2 || '#ffd23a'), drag: .5, top: true }); }
      A.data.tick -= dt;
      if (A.data.tick <= 0) { A.data.tick = .28; A.hitSet = new Set(); const res = s.hit({ owner: e, team: e.team, shape: 'arc', x: e.x, y: e.y, r: a.reach || 150, angle: e.face, arc: a.arc || .8, dmg: a.dmg * e.dmgMult, poise: a.poise ?? 8, knock: 60, kind: a.kind || 'fire', hitSet: A.hitSet, unblockable: a.unblockable }); if (res.length) e.handleHits(s, A, res); }
      A.data.zone -= dt;
      if (A.data.zone <= 0 && a.zones !== false) { A.data.zone = a.zoneEvery || .3; const rr2 = (a.reach || 150) * (.45 + rand() * .5), ang = e.face + (rand() - .5) * (a.arc || .8) * .8; const zx = e.x + Math.cos(ang) * rr2, zy = e.y + Math.sin(ang) * rr2; if (!s.map.walkBlocked(zx, zy)) s.add(new Hazard({ x: zx, y: zy, r: a.zoneR || 26, life: a.zoneLife || 4, dmg: (a.zoneDmg || 5) * e.dmgMult, kind: a.kind || 'fire', team: e.team, look: a.zoneLook || 'fire' })); }
    },
  },
  custom: {},
};
export function beamLen(s, x, y, a, max) { const c = Math.cos(a), sn = Math.sin(a); for (let d = 10; d < max; d += 10) if (s.map.shotBlocked(x + c * d, y + sn * d)) return d; return max; }
export function fireProj(e, s, ang, o = {}, quiet) {
  const off = e.r + (o.muzzle ?? 10), x = e.x + Math.cos(ang) * off, y = e.y + Math.sin(ang) * off;
  const p = new Projectile({ x, y, angle: ang, speed: o.speed || 480, owner: e, team: e.team, dmg: (o.dmg || 8) * e.dmgMult, poise: o.poise ?? (o.dmg || 8), knock: o.knock ?? 90, kind: o.kind || 'bullet', r: o.r || 5, life: o.life || 2.2, range: o.range || 1000, color: o.color || '#ffe066', width: o.width || 4, deflectable: !!o.deflectable, sprite: o.sprite || 'en_bullet', explode: o.explode, pierce: o.pierce || 0, onHit: o.onHit, onExpire: o.onExpire, homing: o.homing ? { target: e.ai.target, turn: o.homing } : null });
  p.z = o.z ?? ((e.z || 0) + 18 * (e.scale || 1)); p.look = o.look || 'bullet'; p.glow = o.glow || o.color || '#ffe066'; p.size = o.size || 1;
  s.add(p);
  if (!quiet) { if (o.muzzleFx !== false) G.fx('muzzle', s, x, y - p.z, { angle: ang }); G.sfx(o.sfx || 'gunshot'); }
  return p;
}

// =====================================================================================
// Lobbed bomb / acid glob: flies in an arc to a marked spot, then bursts. Can be parried back (deflect()).
export class Lob extends Entity {
  constructor(o) { super({ r: 6, body: false, solid: false, autoMove: false, layer: 2, shadow: false, ...o }); this.sx = o.x; this.sy = o.y; this.t = 0; this.isLob = true; this.hp = null; }
  update(dt, scene) {
    this.t += dt; const k = Math.min(1, this.t / this.T);
    this.x = this.sx + (this.tx - this.sx) * k; this.y = this.sy + (this.ty - this.sy) * k; this.z = 4 * this.H * k * (1 - k) + 10 * (1 - k);
    if (rand() < .4) scene.particles.push({ x: this.x, y: this.y, z: this.z + 6, vx: (rand() - .5) * 20, vy: -10, life: .4, max: .4, size: 4, color: this.look === 'acid' ? '#b06aff' : '#bbb', top: true });
    if (k >= 1) this.land(scene);
  }
  land(scene) {
    this.dead = true; const team = this.team;
    const res = scene.hit({ owner: this.owner?.dead ? this : this.owner, team, shape: 'circle', x: this.x, y: this.y, r: this.blast, dmg: this.dmg, poise: this.dmg * 1.4, knock: 380, kind: this.kind, hitSet: new Set() });
    if (this.look === 'acid') { G.fx('goo', scene, this.x, this.y, { n: 16, color: '#b06aff' }); G.sfx('hit'); scene.add(new Hazard({ x: this.x, y: this.y, r: this.blast * .8, life: 4.5, dmg: this.dmg * .3, kind: 'goo', team, look: 'acid' })); }
    else { G.fx('explosion', scene, this.x, this.y, { r: this.blast }); G.sfx('explosion'); scene.shake(7, .3); if (this.look === 'firebomb') scene.add(new Hazard({ x: this.x, y: this.y, r: this.blast * .7, life: 3.5, dmg: this.dmg * .25, kind: 'fire', team })); }
    this.onLand?.(scene, this, res);
  }
  deflect(newOwner, angle) {
    const o = this.owner; this.team = newOwner.team; this.owner = newOwner; this.sx = this.x; this.sy = this.y; this.t = 0; this.T = .6;
    if (o && !o.dead) { this.tx = o.x; this.ty = o.y; } else { this.tx = this.x + Math.cos(angle) * 220; this.ty = this.y + Math.sin(angle) * 220; }
    this.dmg *= 1.5;
  }
  draw(ctx, scene) {
    const t = scene.time; ctx.save(); ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 7, 3, 0, 0, TAU); ctx.fill();
    ctx.translate(0, -this.z); ctx.rotate(t * 8); D.setLook(false);
    if (this.look === 'acid') { D.ell(ctx, 0, 0, 8, 7, '#b06aff'); D.circ(ctx, -2, -2, 2.4, '#e8c8ff', true); }
    else if (this.look === 'rock') { D.poly(ctx, [-6, -4, 2, -7, 7, -1, 4, 6, -5, 5], '#8a8090'); }
    else { D.circ(ctx, 0, 0, 7.5, this.look === 'firebomb' ? '#c0392b' : '#2a2a38'); D.bar(ctx, 3, -5, 6, -9, '#c8a878', 2); if (t * 20 % 2 < 1) D.glint(ctx, 7, -11, 5, '#ffd23a'); }
    ctx.restore();
  }
}
// Hurting ground patch (burning grass, acid puddle, sparking oil).
export class Hazard extends Entity {
  constructor(o) { super({ body: false, solid: false, autoMove: false, layer: 0, shadow: false, life: 4, r: 24, dmg: 5, kind: 'fire', look: 'fire', ...o }); this.max = this.life; this.tickT = .3; this.hp = null; this.seed = rand() * 10; }
  update(dt, scene) {
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    this.tickT -= dt;
    if (this.tickT <= 0) { this.tickT = .5; scene.hit({ owner: this, team: this.team, shape: 'circle', x: this.x, y: this.y, r: this.r * .8, dmg: this.dmg, poise: 0, knock: 0, kind: this.kind, hitSet: new Set(), hazard: true }); }
    if (this.look === 'fire' && rand() < .25) scene.particles.push({ x: this.x + (rand() - .5) * this.r, y: this.y + (rand() - .5) * this.r * .5, z: 4, vx: 0, vy: -30, life: .5, max: .5, size: 6, color: rand() < .5 ? '#ff8a2a' : '#ffd23a' });
  }
  draw(ctx, scene) {
    const t = scene.time + this.seed, f = Math.min(1, this.life / .6, (this.max - this.life) / .2 + .2), r = this.r;
    ctx.save(); ctx.globalAlpha = f;
    if (this.look === 'acid') {
      ctx.fillStyle = 'rgba(150,70,255,.45)'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .55, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#6a2ab8'; ctx.lineWidth = 2; ctx.stroke();
      for (let i = 0; i < 3; i++) { const bx = Math.cos(i * 2.1 + this.seed) * r * .5, by = Math.sin(i * 2.1) * r * .25, br = 2 + 2 * Math.abs(Math.sin(t * 3 + i)); ctx.fillStyle = '#d8b0ff'; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.fill(); }
    } else {
      ctx.fillStyle = 'rgba(40,20,10,.45)'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .55, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 4; i++) {
        const fx = Math.cos(i * 1.7 + this.seed) * r * .55, fy = Math.sin(i * 1.7 + this.seed) * r * .28, h = 12 + 6 * Math.sin(t * 9 + i * 2);
        ctx.fillStyle = '#ff7a1a'; ctx.beginPath(); ctx.moveTo(fx - 6, fy); ctx.quadraticCurveTo(fx - 5, fy - h * .6, fx + Math.sin(t * 7 + i) * 2, fy - h); ctx.quadraticCurveTo(fx + 5, fy - h * .6, fx + 6, fy); ctx.fill();
        ctx.fillStyle = '#ffd23a'; ctx.beginPath(); ctx.moveTo(fx - 3, fy); ctx.quadraticCurveTo(fx, fy - h * .7, fx + 3, fy); ctx.fill();
      }
    }
    ctx.restore();
  }
}
// Death pose: a short-lived copy of the enemy falling over and fading.
export class Corpse extends Entity {
  constructor(e) { super({ x: e.x, y: e.y, r: e.r, body: false, solid: false, layer: 1, hp: null, shadow: true }); this.e = e; this.t = 0; this.z = 0; this.autoMove = true; this.vx = e.vx * .5; this.vy = e.vy * .5; this.shadowW = 1; }
  update(dt, scene) { this.t += dt; this.vx *= .9; this.vy *= .9; this.e.x = this.x; this.e.y = this.y; this.e.z = Math.max(0, (this.e.z || 0) - dt * 220); if (this.e.barkT > 0) this.e.barkT -= dt; if (this.t > 1.5) this.dead = true; }
  draw(ctx, scene) { const e = this.e; e.deadK = Math.min(1, this.t / .35); ctx.save(); ctx.globalAlpha = this.t > 1 ? Math.max(0, 1 - (this.t - 1) / .5) : 1; drawEnemy(ctx, e, scene); ctx.restore(); }
}

// =====================================================================================
// Shared draw entry: pose data, flip, telegraph glow, flash, stagger stars.
export function poseOf(e, t) {
  const sp = Math.hypot(e.vx, e.vy), A = e.atk;
  let pose = 'idle', k = 0;
  if (e.dead) pose = 'dead';
  else if (e.grabbing) pose = 'grab';
  else if (e.staggerT > 0) pose = 'stagger';
  else if (A) { pose = A.phase === 'windup' ? 'windup' : A.phase === 'active' ? 'strike' : 'recover'; k = Math.min(1, A.t / Math.max(.01, A.dur)); }
  else if (e.state === 'reload' && e.ai.reloadStarted) pose = 'reload';
  else if (e.aiming) pose = 'aim';
  else if (sp > 18) pose = 'walk';
  const flip = Math.cos(e.face) < 0;
  let aimW = e.aiming || A ? e.aimA ?? e.face : e.face;
  if (A && !(A.a.type === 'shoot' || A.a.type === 'beam')) aimW = e.face;
  let aim = flip ? Math.atan2(Math.sin(aimW), -Math.cos(aimW)) : Math.atan2(Math.sin(aimW), Math.cos(aimW));
  aim = clamp(aim, -1.35, 1.35);
  const mv = Math.min(1, sp / Math.max(40, e.speed * .6));
  return { t, pose, k, k2: e.shotAgo ?? 9, atkPose: e.atkPose, aim, walk: Math.sin(t * 13) * mv, mv, bob: Math.sin(t * 4) * 1.5, flip,
    stag: e.staggerT > 0, hurt: e.flash > 0, tele: e.telegraph > 0, dead: e.dead, fleeing: e.state === 'flee', alert: e.engaged, sleep: e.state === 'sleep', breath: e.breath, e, A };
}
export function drawEnemy(ctx, e, scene) {
  const t = scene.time + e.id * .37, P = poseOf(e, t);
  ctx.save(); const ga = ctx.globalAlpha;
  if (e.alpha < 1) ctx.globalAlpha *= e.alpha;
  if (P.tele && !e.dead) { // ground telegraph ring
    const pulse = .5 + .5 * Math.sin(t * 25);
    ctx.strokeStyle = e.telegraphColor; ctx.lineWidth = 3; ctx.globalAlpha *= .5 + .4 * pulse;
    ctx.beginPath(); ctx.ellipse(0, e.r * .4, e.r * (1.5 + .3 * pulse) * e.scale, e.r * .6 * e.scale, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = ga * (e.alpha < 1 ? e.alpha : 1);
  }
  ctx.translate(0, -(e.z || 0));
  if (P.flip) ctx.scale(-1, 1);
  if (e.dead && e.deadK != null) { const k = D.ease(e.deadK); ctx.rotate(-1.3 * k * (e.def.fallDir || 1)); ctx.scale(1, 1 - .15 * k); }
  if (e.dodgeT > 0) { ctx.rotate(.4); ctx.scale(1.15, .8); }
  ctx.scale(e.scale, e.scale);
  if (P.tele) { // telegraph: pulsing coloured halo silhouette behind the sprite
    const pulse = .55 + .45 * Math.sin(t * 28);
    const g = ctx.createRadialGradient(0, -e.height * .5, 2, 0, -e.height * .5, e.height * .8); g.addColorStop(0, e.telegraphColor + '66'); g.addColorStop(1, e.telegraphColor + '00');
    ctx.fillStyle = g; ctx.fillRect(-e.height, -e.height * 1.3, e.height * 2, e.height * 1.6);
    ctx.save(); ctx.globalAlpha *= pulse; D.setLook(false, e.telegraphColor, 9, e.telegraphColor);
    try { e.def.draw(ctx, e, t, P); } finally { D.setLook(false); } ctx.restore();
  }
  D.setLook(e.flash > 0 || (e.dead && e.deadK < .15));
  try { e.def.draw(ctx, e, t, P); } finally { D.setLook(false); }
  ctx.restore();
  if (e.staggerT > 0 && !e.dead) { ctx.save(); D.setLook(false); D.stars(ctx, 0, -e.headH - (e.z || 0) - 4, t, e.riposteT > 0 ? 4 : 3, 11 * e.scale + 4); ctx.restore(); }
}

// =====================================================================================
// Overlay system: aim lines, telegraph ground markers, "!" bubbles, barks, health bars.
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
const overlay = {
  id: 'enemy_overlay',
  update(dt) { if (barkGlobal > 0) barkGlobal -= dt; if (idleBarkGlobal > 0) idleBarkGlobal -= dt; },
  drawGround(ctx, scene) {
    const t = scene.time;
    for (const e of scene.entities) {
      if (e.isLob && !e.dead) {
        const k = Math.min(1, e.t / e.T), pulse = .5 + .5 * Math.sin(t * 20);
        ctx.save(); ctx.translate(e.tx, e.ty); ctx.strokeStyle = e.team === 'enemy' ? '#e0364c' : '#2ec4b6'; ctx.lineWidth = 2.5; ctx.globalAlpha = .5 + .4 * pulse;
        ctx.beginPath(); ctx.ellipse(0, 0, e.blast, e.blast * .55, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = e.team === 'enemy' ? 'rgba(224,54,76,.22)' : 'rgba(46,196,182,.2)'; ctx.beginPath(); ctx.ellipse(0, 0, e.blast * k, e.blast * .55 * k, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      if (!e.isEnemyAI || e.dead || !e.atk) continue;
      const A = e.atk, a = A.a;
      if (A.phase !== 'windup' || a.ground === false) continue;
      const k = Math.min(1, A.t / A.dur);
      ctx.save(); ctx.translate(e.x, e.y); ctx.globalAlpha = .18 + .25 * k; ctx.fillStyle = e.telegraphColor;
      if (a.type === 'cone' || (a.type === 'melee' && a.showArc)) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, a.reach || 150, e.face - (a.arc || .8) / 2, e.face + (a.arc || .8) / 2); ctx.closePath(); ctx.fill(); }
      else if (a.type === 'charge') { ctx.rotate(e.face); ctx.fillRect(0, -e.r, a.preview || 260, e.r * 2); }
      else if (a.type === 'slam' || a.showCircle) { const off = a.off ?? e.r + 10; ctx.beginPath(); ctx.ellipse(Math.cos(e.face) * off, Math.sin(e.face) * off, a.reach, a.reach * .6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = .7; ctx.strokeStyle = e.telegraphColor; ctx.lineWidth = 2; ctx.stroke(); }
      else if (a.type === 'beam' && a.sweep) { ctx.beginPath(); ctx.moveTo(0, 0); const dir = A.data.dir || 1, s0 = e.aimA - (a.sweepOff || 0) * dir, s1 = s0 + a.sweep * (a.active || 1) * dir; ctx.arc(0, 0, 220, Math.min(s0, s1), Math.max(s0, s1)); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
  },
  drawWorld(ctx, scene) {
    const t = scene.time, v = scene.view();
    for (const e of scene.entities) {
      if (!e.isEnemyAI || e.dead) continue;
      if (e.x < v.x0 || e.x > v.x1 || e.y < v.y0 || e.y > v.y1) continue;
      if (e.alpha < .4) continue; // cloaked stalkers give nothing away
      const top = e.y - (e.z || 0) - e.headH - 8;
      // aim line for guns (tracking = faint yellow, locked = bright red)
      if (e.atk && (e.atk.a.type === 'shoot' || e.atk.a.type === 'beam') && e.atk.phase === 'windup' && e.atk.a.aimLine !== false) {
        const A = e.atk, locked = e.aimLocked, mz = 18 * e.scale + (e.z || 0);
        const len = beamLen(scene, e.x, e.y, e.aimA, A.a.aimLen || 900);
        ctx.save(); ctx.globalAlpha = locked ? (.55 + .45 * Math.sin(t * 50)) : .28 + .2 * (A.t / A.dur); ctx.strokeStyle = locked ? '#ff2a4a' : '#ffec5c'; ctx.lineWidth = locked ? 2.5 : 1.5; ctx.setLineDash(locked ? [] : [8, 6]);
        ctx.beginPath(); ctx.moveTo(e.x + Math.cos(e.aimA) * (e.r + 10), e.y + Math.sin(e.aimA) * (e.r + 10) - mz); ctx.lineTo(e.x + Math.cos(e.aimA) * len, e.y + Math.sin(e.aimA) * len - mz * .3); ctx.stroke(); ctx.restore();
        if (locked && A.data.lockedAt != null && t - A.data.lockedAt < .2) { const s = 1 - (t - A.data.lockedAt) / .2; D.glint(ctx, e.x + Math.cos(e.aimA) * (e.r + 12), e.y + Math.sin(e.aimA) * (e.r + 12) - mz, 16 * s + 4, '#fff'); }
      }
      // melee windup glint at the start of each telegraph
      if (e.atk && e.atk.phase === 'windup' && e.atk.t < .2 && e.atk.a.type !== 'shoot' && e.atk.a.type !== 'beam') { const s = 1 - e.atk.t / .2; D.glint(ctx, e.x + Math.cos(e.face) * e.r * .8, top + 10, 14 * s + 3, e.telegraphColor === RED ? '#ffb0b8' : '#fff'); }
      // beams
      if (e.beam) { const b = e.beam, mz = 18 * e.scale + (e.z || 0); ctx.save(); ctx.lineCap = 'round'; const x0 = e.x + Math.cos(b.a) * (e.r + 4), y0 = e.y + Math.sin(b.a) * (e.r + 4) - mz, x1 = e.x + Math.cos(b.a) * b.len, y1 = e.y + Math.sin(b.a) * b.len; ctx.strokeStyle = b.color; ctx.globalAlpha = .45; ctx.lineWidth = b.w * 2.4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = b.w * .6; ctx.stroke(); ctx.restore(); }
      // "!" / "?" marker
      if (e.ai.markT > 0) {
        const s = Math.min(1, (e.ai.markT) * 4), y = top - 14 - (1 - Math.min(1, (1 - e.ai.markT) * 6)) * 6;
        ctx.save(); ctx.translate(e.x, y); ctx.scale(s, s); ctx.font = '28px "Luckiest Guy", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeStyle = D.INK; ctx.strokeText(e.ai.mark, 0, 0); ctx.fillStyle = e.ai.mark === '!' ? '#ffc53d' : '#9ad8ff'; ctx.fillText(e.ai.mark, 0, 0); ctx.restore();
      }
      // riposte opening
      if (e.riposteT > 0 && e.staggerT > 0) { ctx.save(); ctx.globalAlpha = .6 + .4 * Math.sin(t * 20); ctx.strokeStyle = '#ffc53d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * .4, e.r * 1.7, e.r * .7, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
      // health bars
      if (e.def.miniBoss) {
        const w = 90, x = e.x - w / 2, y = top - 22;
        ctx.save(); ctx.fillStyle = D.INK; roundRect(ctx, x - 3, y - 3, w + 6, 12, 5); ctx.fill(); ctx.fillStyle = '#5a2030'; ctx.fillRect(x, y, w, 6); ctx.fillStyle = '#e0364c'; ctx.fillRect(x, y, w * e.hp / e.maxHp, 6);
        ctx.font = '900 12px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = D.INK; ctx.strokeText(e.name, e.x, y - 6); ctx.fillStyle = '#ffc53d'; ctx.fillText(e.name, e.x, y - 6); ctx.restore();
      } else if (e.hpShowT > 0 && e.hp < e.maxHp) {
        const w = 34 * Math.min(1.6, e.scale), x = e.x - w / 2, y = top - 4;
        ctx.save(); ctx.globalAlpha = Math.min(1, e.hpShowT); ctx.fillStyle = D.INK; ctx.fillRect(x - 2, y - 2, w + 4, 7); ctx.fillStyle = '#e0364c'; ctx.fillRect(x, y, w * e.hp / e.maxHp, 3);
        ctx.fillStyle = '#fff4dc'; ctx.fillRect(x, y + 3, w * e.poise / e.maxPoise, 1); ctx.restore();
      }
    }
    // barks (enemies and corpses)
    for (const c of scene.entities) {
      const e = c.isEnemyAI ? c : c instanceof Corpse ? c.e : null; if (!e || !(e.barkT > 0) || !e.barkText) continue; if (c.isEnemyAI && c.dead) continue;
      const x = c.x, y = c.y - (e.z || 0) - e.headH - 30;
      ctx.save(); ctx.font = '900 13px Nunito, sans-serif'; const tw = Math.min(220, ctx.measureText(e.barkText).width); const w = tw + 16, h = 22;
      ctx.globalAlpha = Math.min(1, e.barkT * 3); const pop = Math.min(1, (1.8 + e.barkText.length * .035 - e.barkT) * 8);
      ctx.translate(x, y); ctx.scale(pop, pop);
      ctx.fillStyle = '#fff4dc'; ctx.strokeStyle = D.INK; ctx.lineWidth = 3; roundRect(ctx, -w / 2, -h / 2, w, h, 9); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, h / 2 - 1); ctx.lineTo(0, h / 2 + 8); ctx.lineTo(4, h / 2 - 1); ctx.fill(); ctx.stroke(); ctx.fillRect(-5, h / 2 - 4, 8, 4);
      ctx.fillStyle = D.INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e.barkText, 0, 1, 220); ctx.restore();
    }
  },
};
R.systems.push(overlay);

// Projectile looks: R.art.en_bullet draws by p.look (bullet, bolt, fireball, laser, acid, pebble, needle, musketball)
R.art.en_bullet = (ctx, p, t) => {
  ctx.save(); ctx.translate(0, -(p.z || 0)); ctx.rotate(p.angle); D.setLook(false);
  const s = p.size || 1, look = p.look;
  if (look === 'bolt') { D.bar(ctx, -14, 0, 6, 0, '#8a5a2a', 2.5); D.poly(ctx, [6, -4, 13, 0, 6, 4], '#c8d0d8'); D.poly(ctx, [-14, 0, -18, -4, -12, 0, -18, 4], '#e0364c'); }
  else if (look === 'fireball') { ctx.fillStyle = 'rgba(255,120,30,.45)'; ctx.beginPath(); ctx.ellipse(-8, 0, 16 * s, 8 * s, 0, 0, TAU); ctx.fill(); D.circ(ctx, 0, 0, 7 * s, '#ff8a2a'); D.circ(ctx, 1, -1, 3.5 * s, '#ffe066', true); }
  else if (look === 'acid') { ctx.fillStyle = 'rgba(176,106,255,.4)'; ctx.beginPath(); ctx.ellipse(-7, 0, 13, 6, 0, 0, TAU); ctx.fill(); D.ell(ctx, 0, 0, 7, 5.5, '#b06aff'); }
  else if (look === 'laser' || look === 'plasma') { ctx.lineCap = 'round'; ctx.strokeStyle = p.glow; ctx.globalAlpha = .45; ctx.lineWidth = 9 * s; ctx.beginPath(); ctx.moveTo(-22 * s, 0); ctx.lineTo(4, 0); ctx.stroke(); ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * s; ctx.stroke(); }
  else if (look === 'pebble') { D.circ(ctx, 0, 0, 4, '#9a9090'); }
  else { // bullet: bright slug with dark rim and a short tracer, readable on any ground
    ctx.lineCap = 'round'; ctx.strokeStyle = p.glow; ctx.globalAlpha = .55; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-20 * s, 0); ctx.lineTo(0, 0); ctx.stroke(); ctx.globalAlpha = 1;
    D.ell(ctx, 0, 0, 5.5 * s, 3.6 * s, '#fff2a0');
  }
  ctx.restore();
};
// shadows for elevated bullets
R.systems.push({ id: 'enemy_proj_shadow', drawGround(ctx, scene) { ctx.fillStyle = 'rgba(10,5,20,.22)'; for (const p of scene.entities) if (p.sprite === 'en_bullet' && !p.dead) { ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2, 0, 0, TAU); ctx.fill(); } } });

// Hearing: anything getting hit makes noise.
bus.on('hit', ({ scene, target, spec }) => {
  if (!scene?.entities) return; const src = spec?.owner; const x = target?.x, y = target?.y; if (x == null) return;
  const loud = spec?.kind === 'bullet' || spec?.kind === 'explosion' ? 520 : 340;
  for (const e of scene.entities) if (e.isEnemyAI && !e.dead && !e.engaged && dist2(e.x, e.y, x, y) < (e.def.hear || loud) ** 2) e.hear(scene, x, y, src?.team === 'enemy' ? null : src);
});

// Register a definition. def.id is the R.enemies key.
export function defineEnemy(def) {
  DEFS[def.id] = def;
  def.attacks = (def.attacks || []).map((a, i) => ({ id: a.id || `${def.id}_${i}`, type: 'melee', range: [0, (a.reach || 50) + 10], ...a }));
  R.enemies[def.id] = (scene, x, y, opts = {}) => { const C = def.cls || Enemy; return new C(def, scene, x, y, opts); };
  return def;
}
// helpers for definitions
export const helpers = { pick, rr, acquire, release, playerAttacking };
