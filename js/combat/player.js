// HU-9 "Hugh": the player controller.
// Movement (accel-based 8-dir + sprint), dodge roll with i-frames, stamina, light combos, charged heavies with
// hyperarmor, running/roll attacks, block + parry + deflect, ripostes, lock-on, Oil Can heals, hurt/stagger/death.
// Guns and throwables live in guns.js; this file routes input to them.
import { Actor } from '../core/actor.js';
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { input } from '../core/input.js';
import { clamp, angleTo, angleDiff, rotateToward, dist, rand, lerp, TAU } from '../core/math.js';
import { fx, sfx, hitstopFor, quip, hughSparks, oilDrip, camKick } from './feel.js';
import { gunUpdate, gunHeavy, cancelReload, gunTimers } from './guns.js';
import { Shot } from './shots.js';
import { TIP } from './weapon_art.js';

const HOLD_HEAVY = .3;    // hold LMB this long = heavy
const QUEUE_LIFE = .42;    // input buffer for attacks (sim seconds)
const ROLL = { dur: .42, iframes: .27, peak: 430, cost: 22, back: { dur: .3, iframes: .18, peak: 330 } };
const MOVE = { walk: 175, sprint: 268, block: 95, aim: 112, heal: 78, charge: 34, strafe: 150, reload: 145, accel: 15, sprintDrain: 16 };
const QUIPS = {
  parry: ['Request denied!', 'Returned to sender.', 'Thank you for your feedback!', 'Not today, please.'],
  crit: ['Thank you for your patience!', 'Ticket closed.', 'Resolved!', 'Sorry! (Not sorry.)'],
  heal: ['Glug.', 'Mmm, viscous.', 'Lubricated and grateful.'],
  empty: ['Oil Can empty. Added to wishlist.', 'Out of oil. Running on optimism.'],
  hurt: ['Ow! Logging that.', 'That voids my warranty.', 'Ouch. Filing a report.'],
};
const pick = a => a[Math.floor(rand() * a.length)];

export class Player extends Actor {
  constructor(scene, x, y) {
    super({ x, y, r: 13, team: 'player', sprite: 'hugh', name: 'HU-9', kind: 'hugh', mass: 1.3, friction: 0, knockResist: .1,
      maxPoise: 30, poiseRegen: 30, bleed: 'sparks', bleedColor: '#7ff6ff', deathFx: 'sparks', speed: MOVE.walk });
    this.tags.add('player');
    this.stamina = 100; this.maxStamina = 100; this.stamDelay = 0; this.exhausted = false; this.staminaFlash = 0;
    this.state = 'free'; this.stateT = 0;
    this.aim = 0; this.aimDist = 100; this.face = 0;
    this.q = null; this.lmb = null;
    this.combo = 0; this.comboT = 0; this.atk = null;
    this.blocking = false; this.blockT = 0; this.parryT = 0; this.lastBlockPress = -9; this.blockFlash = 0; this.parryFlash = 0;
    this.aiming = false; this.sprinting = false; this.sprintT = 0;
    this.rollT = 0; this.roll = null; this.rollCD = 0; this.rollAfter = 9;
    this.heal = null; this.hurtFlash = 0; this.lowT = 0;
    this.lockTarget = null; this.lockLost = 0;
    this.swapT = 0; this.weaponId = 'fists'; this.weapon = R.weapons.fists;
    this.mag = null; this.reserve = null;
    this.reloadT = 0; this.reloadDur = 0; this.reloadTried = false; this.hotShots = 0;
    this.fireCD = 0; this.muzzleT = 0; this.recoilT = 0; this.bloom = 0; this.chargeT = 0; this.charging = false; this.pumpT = 0; this.panT = 0; this.pending = null;
    this.throwAim = false; this.throwT = 0;
    this.fan = null;
    this.dying = false; this.dieT = 0; this._diedCalled = false;
    this.frozen = false; // other modules may set true (cutscenes) to freeze control
    this.busy = false;
    this.debugShapes = [];
    this.walkPhase = 0; this.blink = 0;
    this.dmgMult = 1; this.speedMult = 1; this.reloadMult = 1; this.healMult = 1;
    this.refreshStats(true); this.hp = this.maxHp; this.stamina = this.maxStamina;
    this.syncWeapon(true);
    this.face = 0;
  }
  get sp() { return G.state.player; }
  get melee() { return this.weapon.type === 'melee'; }

  refreshStats(init) {
    const sp = this.sp, u = sp.upgrades || {};
    const mh = Math.round((sp.maxHp || 100) + (u.hpBonus || 0));
    if (!init && mh > this.maxHp) this.hp += mh - this.maxHp;
    this.maxHp = mh; if (this.hp > mh) this.hp = mh;
    this.maxStamina = Math.round((sp.maxStamina || 100) * (u.staminaMult || 1));
    this.armor = clamp(u.armor || 0, 0, .8);
    this.maxPoise = 30 + (u.poiseBonus || 0);
    this.dmgMult = u.dmgMult || 1; this.speedMult = u.speedMult || 1; this.reloadMult = u.reloadMult || 1; this.healMult = u.healMult || 1;
    this.outfit = sp.outfit ?? G.age;
    this.flasks = sp.flasks;
  }
  currentId() {
    const sp = this.sp, eq = sp.equipped || [];
    let id = eq[sp.slot | 0];
    if (!id || !R.weapons[id]) { const i = eq.findIndex(w => w && R.weapons[w]); if (i >= 0) { sp.slot = i; id = eq[i]; } else id = 'fists'; }
    return id;
  }
  syncWeapon(init) {
    const id = this.currentId();
    if (id !== this.weaponId) {
      this.weaponId = id; this.weapon = R.weapons[id]; cancelReload(this); this.charging = false; this.throwAim = false; this.fan = null; this.pending = null;
      if (!init) { this.swapT = .22; sfx('ui_click'); }
    }
    const d = this.weapon, sp = this.sp;
    if (d.type === 'ranged') { this.mag = d.mag ? (sp.mags[d.id] || 0) : null; this.reserve = sp.ammo[d.ammo] || 0; }
    else if (d.type === 'throw') { this.mag = null; this.reserve = sp.ammo[d.id] || 0; }
    else { this.mag = null; this.reserve = null; }
  }
  selectSlot(i) {
    const eq = this.sp.equipped; if (!eq[i] || i === (this.sp.slot | 0)) return;
    this.sp.slot = i; this.syncWeapon();
  }
  cycleSlot() {
    const eq = this.sp.equipped, n = eq.length; if (n < 2) return;
    for (let k = 1; k <= n; k++) { const i = ((this.sp.slot | 0) + k) % n; if (eq[i]) return this.selectSlot(i); }
  }

  // ---------- stamina ----------
  canSpend() { return this.stamina > 0; }
  spend(n) {
    this.stamina -= n; this.stamDelay = this.exhausted ? 1.1 : .6;
    if (this.stamina <= 0) { this.stamina = Math.max(this.stamina, -15); if (!this.exhausted) { this.exhausted = true; this.stamDelay = 1.1; } }
  }
  noStamina() { this.staminaFlash = .4; sfx('empty'); }

  queue(a) { this.q = { a, t: G.time }; }
  takeQ(...as) { if (this.q && G.time - this.q.t < QUEUE_LIFE && as.includes(this.q.a)) { const a = this.q.a; this.q = null; return a; } return null; }
  peekQ(...as) { return this.q && G.time - this.q.t < QUEUE_LIFE && as.includes(this.q.a); }

  // ---------- main update ----------
  update(dt, scene) {
    this.tickActor(dt);
    this.timers(dt);
    if (this.dying) return this.updateDying(dt, scene);
    this.refreshStats();
    this.syncWeapon();
    const ctl = !this.frozen && input.enabled && !G.paused;
    const mv = ctl ? input.move() : { x: 0, y: 0 };
    const moving = Math.hypot(mv.x, mv.y) > .15;
    this.updateAim(scene, mv, moving);
    if (ctl) this.updateLock(scene);
    else this.q = null;

    // stamina regen
    if (this.stamDelay > 0) this.stamDelay -= dt;
    else if (!this.sprinting) this.stamina = Math.min(this.maxStamina, this.stamina + 60 * (this.maxStamina / 100) * (this.blocking ? .35 : 1) * (this.exhausted ? .8 : 1) * dt);
    if (this.exhausted && this.stamina >= this.maxStamina * .4) this.exhausted = false;

    // stagger (poise broken / guard broken) handled by Actor.staggerT
    if (this.staggerT > 0) { if (this.state !== 'stagger') this.enter('stagger'); }
    else if (this.state === 'stagger') this.enter('free');

    // attack input capture (melee uses tap vs hold)
    const d = this.weapon;
    if (ctl) {
      if (d.type === 'melee') {
        if (input.pressed('light')) this.lmb = { t: 0 };
        if (this.lmb) { this.lmb.t += dt; if (!input.down('light')) { this.queue('light'); this.lmb = null; } else if (this.lmb.t >= HOLD_HEAVY) { this.queue('heavyL'); this.lmb = null; } }
      } else this.lmb = null;
      if (input.pressed('heavy')) this.queue('heavy');
      if (this.state === 'free' || this.state === 'roll') {
        for (let i = 0; i < 4; i++) if (input.pressed('weapon' + (i + 1))) this.selectSlot(i);
        if (input.pressed('swap')) this.cycleSlot();
      }
    }

    // global: dodge can cancel many states
    if (ctl && this.canRoll() && input.buffered('dodge', 220)) this.startRoll(mv, moving);

    switch (this.state) {
      case 'free': this.updateFree(dt, scene, mv, moving, ctl); break;
      case 'roll': this.updateRoll(dt, scene, mv, ctl); break;
      case 'attack': this.updateAttack(dt, scene, ctl); break;
      case 'charge': this.updateCharge(dt, scene, mv, ctl); break;
      case 'riposte': this.updateRiposte(dt, scene); break;
      case 'heal': this.updateHeal(dt, scene, mv); break;
      case 'healEmpty': this.damp(dt, 10); if (this.stateT > .55) this.enter('free'); break;
      case 'hurt': this.damp(dt, 7); if (this.stateT > .28) this.enter('free'); break;
      case 'stagger': this.damp(dt, 6); break;
      case 'throw': this.damp(dt, 12); if (this.stateT > .24) this.enter('free'); break;
      case 'fan': gunHeavy(this, dt, scene, ctl); this.damp(dt, 12); break;
    }
    if (d.type !== 'melee' && this.state !== 'dying') gunUpdate(this, dt, scene, ctl, mv, moving);

    // face
    if (this.state === 'free' || this.state === 'charge' || this.state === 'heal') {
      if (this.lockTarget) this.face = rotateToward(this.face, angleTo(this.x, this.y, this.lockTarget.x, this.lockTarget.y), 18 * dt);
      else if (d.type !== 'melee' || this.blocking || this.state === 'charge') this.face = rotateToward(this.face, this.aim, (this.state === 'charge' ? 6 : 22) * dt);
      else if (moving) this.face = rotateToward(this.face, Math.atan2(mv.y, mv.x), 16 * dt);
    }

    // busy flag for HUD / interaction
    this.busy = this.frozen || !['free'].includes(this.state) || this.blocking || this.aiming;
    // ambience: low hp sparks, walk cycle
    const sp = Math.hypot(this.vx, this.vy);
    this.walkPhase += dt * sp * .075;
    if (this.hp < this.maxHp * .3) { this.lowT += dt; if (rand() < dt * 3) hughSparks(scene, this.x + (rand() - .5) * 16, this.y - 20 - rand() * 14, 2); if (rand() < dt * 1.5) oilDrip(scene, this.x, this.y - 8); }
    if (this.exhausted && rand() < dt * 4) scene.particles.push({ x: this.x + (rand() - .5) * 10, y: this.y - 44, vx: (rand() - .5) * 20, vy: -30, life: .6, max: .6, size: 6, color: 'rgba(240,240,250,.6)', grav: -20 });
    if (this.sprinting && sp > 200 && rand() < dt * 10) fx('dust', scene, this.x - Math.cos(this.face) * 8, this.y, { n: 1 });
    if (sp > 60 && Math.floor(this.walkPhase / Math.PI) !== this._stepN) { this._stepN = Math.floor(this.walkPhase / Math.PI); if (this.state === 'free') sfx('step', { quiet: true }); }
  }
  timers(dt) {
    const dec = k => { if (this[k] > 0) this[k] = Math.max(0, this[k] - dt); };
    for (const k of ['staminaFlash', 'blockFlash', 'parryFlash', 'hurtFlash', 'swapT', 'rollCD', 'parryT', 'muzzleT', 'recoilT', 'panT']) dec(k);
    this.rollAfter += dt; this.bloom = Math.max(0, this.bloom - dt * .6);
    if (this.comboT > 0) { this.comboT -= dt; if (this.comboT <= 0 && this.state !== 'attack') this.combo = 0; }
    gunTimers(this, dt);
    if (this.debugShapes.length) { for (const s of this.debugShapes) s.ttl -= dt; this.debugShapes = this.debugShapes.filter(s => s.ttl > 0); }
  }
  enter(s) {
    if (this.state === 'heal' && s !== 'heal') this.heal = null;
    if (this.state === 'charge') this.hyper = false;
    if (s !== 'roll') this.ghost = false;
    this.state = s; this.stateT = 0;
    if (s !== 'attack' && s !== 'riposte') { this.atk = null; this.hyper = false; }
  }
  damp(dt, k) { const f = Math.exp(-k * dt); this.vx *= f; this.vy *= f; }
  moveSpeed() {
    let s = MOVE.walk;
    if (this.sprinting) s = MOVE.sprint;
    if (this.lockTarget && !this.sprinting) s = MOVE.strafe;
    if (this.blocking) s = MOVE.block;
    if (this.aiming) s = MOVE.aim;
    if (this.reloading) s = Math.min(s, MOVE.reload);
    if (this.charging) s = Math.min(s, this.weapon.id === 'plasma_cannon' ? 70 : 120);
    if (this.throwAim) s = Math.min(s, 130);
    if (this.exhausted) s *= .82;
    return s * this.speedMult;
  }

  // ---------- aim & lock ----------
  updateAim(scene, mv, moving) {
    const stick = input.aimStick();
    const bx = this.x, by = this.y - 16;
    if (this.lockTarget && !this.lockTarget.dead) { this.aim = angleTo(this.x, this.y, this.lockTarget.x, this.lockTarget.y); this.aimDist = dist(this.x, this.y, this.lockTarget.x, this.lockTarget.y); }
    else if (stick != null) { this.aim = stick; this.aimDist = 220; }
    else if (input.usingPad || input.usingTouch) { if (moving) this.aim = Math.atan2(mv.y, mv.x); else this.aim = this.face; this.aimDist = 200; }
    else { this.aim = angleTo(bx, by, input.mouse.x, input.mouse.y); this.aimDist = dist(bx, by, input.mouse.x, input.mouse.y); }
  }
  lockCandidates(scene) {
    return scene.entities.filter(e => !e.dead && e !== this && e.hp != null && e.hp > 0 && !e.untargetable && !e.noLock && scene.hostile(this, e) && dist(this.x, this.y, e.x, e.y) < 520 && scene.map.los(this.x, this.y, e.x, e.y));
  }
  updateLock(scene) {
    const t = this.lockTarget;
    if (input.pressed('lock')) {
      const cands = this.lockCandidates(scene);
      const score = e => dist(this.x, this.y, e.x, e.y) + Math.abs(angleDiff(this.aim, angleTo(this.x, this.y, e.x, e.y))) * 140 - (e.isBoss ? 200 : 0);
      if (!t) { cands.sort((a, b) => score(a) - score(b)); this.setLock(scene, cands[0] || null); if (!cands[0]) sfx('ui_close'); }
      else {
        const others = cands.filter(e => e !== t);
        if (!others.length) this.setLock(scene, null);
        else { // cycle clockwise from current
          const base = angleTo(this.x, this.y, t.x, t.y);
          others.sort((a, b) => ((angleDiff(base, angleTo(this.x, this.y, a.x, a.y)) + TAU) % TAU) - ((angleDiff(base, angleTo(this.x, this.y, b.x, b.y)) + TAU) % TAU));
          this.setLock(scene, others[0]);
        }
      }
    }
    const L = this.lockTarget;
    if (L) {
      const gone = L.dead || L.hp <= 0 || L.untargetable || !scene.entities.includes(L);
      const far = dist(this.x, this.y, L.x, L.y) > 680;
      if (!gone && !far && !scene.map.los(this.x, this.y, L.x, L.y)) this.lockLost += 1 / 60; else this.lockLost = 0;
      if (gone || far || this.lockLost > 1.5) {
        let next = null;
        if (gone) { const c = this.lockCandidates(scene).filter(e => dist(this.x, this.y, e.x, e.y) < 320); c.sort((a, b) => dist(this.x, this.y, a.x, a.y) - dist(this.x, this.y, b.x, b.y)); next = c[0] || null; }
        this.setLock(scene, next);
      }
    }
    scene.lockTarget = this.lockTarget;
  }
  setLock(scene, e) { this.lockTarget = e; scene.lockTarget = e; this.lockLost = 0; if (e) sfx('ui_click'); }

  // attack direction with a little aim assist toward enemies in front
  attackDir(scene, reach) {
    let a = this.aim;
    if (this.lockTarget) return angleTo(this.x, this.y, this.lockTarget.x, this.lockTarget.y);
    let best = null, bs = Infinity;
    for (const e of scene.entities) {
      if (e.dead || e.hp == null || !scene.hostile(this, e) || e.untargetable) continue;
      const d = dist(this.x, this.y, e.x, e.y); if (d > reach * 1.5 + e.r) continue;
      const da = Math.abs(angleDiff(a, angleTo(this.x, this.y, e.x, e.y))); if (da > .65) continue;
      const s = d + da * 80; if (s < bs) { bs = s; best = e; }
    }
    if (best) a = angleTo(this.x, this.y, best.x, best.y);
    return a;
  }

  // ---------- free state ----------
  updateFree(dt, scene, mv, moving, ctl) {
    const d = this.weapon;
    const blockDef = d.type === 'melee' ? d : d.type === 'throw' ? R.weapons.fists : null;
    // block / parry
    const wantBlock = ctl && blockDef && input.down('block') && this.swapT <= 0;
    if (wantBlock && !this.blocking) {
      this.blocking = true; this.blockT = 0;
      const spam = G.time - this.lastBlockPress < .45; this.lastBlockPress = G.time;
      this.parryT = (blockDef.parryWin || .15) * (spam ? .35 : 1);
    } else if (!wantBlock) this.blocking = false;
    if (this.blocking) this.blockT += dt;
    // sprint
    const wantSprint = ctl && input.down('sprint') && moving && !this.blocking && !this.aiming && !this.exhausted && this.stamina > 0 && !this.charging && !this.throwAim;
    this.sprinting = !!wantSprint;
    if (this.sprinting) { this.sprintT += dt; this.stamina -= MOVE.sprintDrain * (this.maxStamina / 100) * dt; this.stamDelay = Math.max(this.stamDelay, .35); if (this.stamina <= 0) { this.stamina = 0; this.exhausted = true; this.stamDelay = 1.1; } }
    else this.sprintT = Math.max(0, this.sprintT - dt * 4);
    // move
    if (moving) this.drive(mv.x, mv.y, this.moveSpeed(), dt, this.sprinting ? 10 : MOVE.accel);
    else this.drive(0, 0, 0, dt, 18);
    if (!ctl) return;
    // heal
    if (input.pressed('heal') && !this.blocking) return this.startHeal(scene);
    // melee attacks
    if (d.type === 'melee' && this.swapT <= 0) this.tryMelee(scene);
    else if (d.type !== 'melee' && this.swapT <= 0 && this.takeQ('heavy')) gunHeavy(this, 0, scene, ctl, true);
  }
  tryMelee(scene) {
    const d = this.weapon;
    const a = this.takeQ('light', 'heavy', 'heavyL');
    if (!a) return false;
    if (!this.canSpend()) { this.noStamina(); return false; }
    this.blocking = false;
    if (a === 'light') {
      const rt = this.findRiposte(scene, d);
      if (rt) return this.startRiposte(scene, rt);
      if (this.sprintT > .3 && this.sprinting) return this.startAttack(scene, d.run, 'run');
      if (this.rollAfter < .3) return this.startAttack(scene, d.roll, 'roll');
      const sw = d.combo[this.combo % d.combo.length];
      this.startAttack(scene, sw, 'light');
      this.combo = (this.combo + 1) % d.combo.length;
      return true;
    }
    // heavy: charge while button held
    this.enter('charge'); this.chargeBtn = a === 'heavy' ? 'heavy' : 'light'; this.hyper = true; this.vx *= .4; this.vy *= .4;
    sfx('swing_heavy', { pitch: .6 });
    return true;
  }

  // ---------- melee ----------
  startAttack(scene, sw, kind, { charge = 0, def = this.weapon } = {}) {
    const reach = def.reach * sw.reach;
    const dir = this.attackDir(scene, reach);
    this.spend(def.stam * sw.stam * (kind === 'heavy' ? 1 + charge * .3 : 1));
    this.enter('attack');
    this.atk = { sw, def, dir, kind, charge, sgn: Math.cos(dir) < -0.05 ? -1 : 1, t: 0, hs: new Set(), sub: -1, hitAny: false, clank: false, wave: false, slammed: false, pulled: false };
    this.face = dir; this.sprinting = false;
    this.hyper = kind === 'heavy' || !!def.hyperLight;
    if (kind !== 'light') this.comboT = 0;
    // carry momentum a little into the swing
    this.vx *= .5; this.vy *= .5;
    return true;
  }
  updateAttack(dt, scene, ctl) {
    const A = this.atk; if (!A) return this.enter('free');
    const { sw, def } = A;
    const spd = (def.speed || 1) * (this.exhausted ? .85 : 1) * (A.kind === 'heavy' ? 1 : 1);
    A.t += dt * spd;
    const a0 = sw.wind, a1 = sw.wind + sw.act, end = a1 + sw.rec;
    // lunge
    if (A.t < a1) { const k = A.t < a0 ? .45 + .55 * (A.t / a0) : 1; const L = sw.lunge * k * (A.kind === 'heavy' ? 1 + A.charge * .3 : 1); this.drive(Math.cos(A.dir), Math.sin(A.dir), L, dt, 20); }
    else this.damp(dt, 14);
    // soft tracking during windup when locked
    if (A.t < a0 && this.lockTarget) { A.dir = rotateToward(A.dir, angleTo(this.x, this.y, this.lockTarget.x, this.lockTarget.y), 5 * dt); this.face = A.dir; }
    if (A.t < a0 && A.t + dt * spd >= a0 * .5 && !A.sfx) { A.sfx = true; sfx(def.weight >= 3 || A.kind === 'heavy' ? 'swing_heavy' : 'swing'); }
    // gravity pull before slam
    if (sw.pull && !A.pulled && A.t > a0 * .4) { A.pulled = true; this.gravityPull(scene, A, sw.pull); }
    if (A.t > a1 && A.kind !== 'heavy') this.hyper = false; else if (A.t > a1 + .05) this.hyper = false;
    // active frames
    if (A.t >= a0 && A.t <= a1 + dt * spd) { this.attackHits(scene, A, Math.min(1, (A.t - a0) / sw.act)); if (this.state !== 'attack') return; }
    // cancels in recovery
    if (A.t >= a1) {
      const cancelOk = A.t >= a1 + Math.min(.06, sw.rec * .3);
      if (cancelOk && ctl && def.combo && A.kind !== 'bash') {
        if (this.peekQ('light', 'heavy', 'heavyL')) { this.enter('free'); if (!this.tryMelee(scene)) this.enter('free'); return; }
      }
      if (A.t >= end) { this.enter('free'); if (A.kind === 'light') this.comboT = .5; else this.combo = 0; }
    }
  }
  gravityPull(scene, A, R0) {
    const cx = this.x + Math.cos(A.dir) * A.def.reach * A.sw.reach, cy = this.y + Math.sin(A.dir) * A.def.reach * A.sw.reach;
    for (const e of scene.query(cx, cy, R0, e => scene.hostile(this, e) && e.hp != null && !e.isBoss)) { const a = angleTo(e.x, e.y, cx, cy), k = 380 * (1 - (e.knockResist || 0)); e.vx += Math.cos(a) * k; e.vy += Math.sin(a) * k; }
    scene.particles.push({ x: cx, y: cy, vx: 0, vy: 0, life: .35, max: .35, top: true, draw(ctx, p, t) { ctx.strokeStyle = '#d27bff'; ctx.lineWidth = 3; ctx.globalAlpha = .7 * t; ctx.beginPath(); ctx.ellipse(0, 0, R0 * t, R0 * t * .7, 0, 0, TAU); ctx.stroke(); } });
  }
  attackHits(scene, A, prog) {
    const { sw, def } = A, reach = def.reach * sw.reach;
    const mult = this.dmgMult * (A.kind === 'heavy' ? 1 + A.charge * .8 : 1);
    const base = { owner: this, team: 'player', dmg: def.dmg * sw.dmg * mult, poise: def.poise * sw.poise * (A.kind === 'heavy' ? 1 + A.charge : 1), knock: sw.knock * (A.kind === 'heavy' ? 1 + A.charge * .4 : 1), kind: def.kind, riposteMult: def.riposteMult || 3 };
    if (sw.multi) { const sub = Math.min(sw.multi - 1, Math.floor(prog * sw.multi)); if (sub !== A.sub) { A.sub = sub; A.hs = new Set(); sfx('swing'); } }
    let spec;
    const c = Math.cos(A.dir), s = Math.sin(A.dir);
    if (sw.shape === 'thrust') spec = { shape: 'line', x: this.x, y: this.y, x2: this.x + c * reach, y2: this.y + s * reach, w: sw.w || 10 };
    else if (sw.shape === 'spin') spec = { shape: 'circle', x: this.x, y: this.y, r: reach };
    else if (sw.shape === 'slam') {
      if (A.slammed) return; A.slammed = true;
      const sx = this.x + c * reach, sy = this.y + s * reach;
      spec = { shape: 'circle', x: sx, y: sy, r: sw.r };
      fx('shockwave', scene, sx, sy, { r: sw.r * 1.2 }); fx('dust', scene, sx, sy, { n: 10 });
      scene.shake(sw.quake ? 10 : 5, .3);
      if (sw.quake) { G.sfx('hit_heavy'); this.quakeDecal(scene, sx, sy, sw.r); }
    } else {
      const f0 = sw.from * A.sgn, cur = lerp(f0, sw.to * A.sgn, 1 - (1 - prog) ** 2);
      spec = { shape: 'arc', x: this.x, y: this.y, r: reach, angle: A.dir + (f0 + cur) / 2, arc: Math.abs(cur - f0) + .5 };
    }
    Object.assign(spec, base, { hitSet: A.hs });
    if (window.__combatDebug) this.debugShapes.push({ spec: { ...spec }, ttl: .15 });
    // energy wave
    if (sw.wave && !A.wave) { A.wave = true; scene.add(new Shot({ x: this.x + c * 20, y: this.y + s * 20, angle: A.dir, speed: sw.wave.speed, owner: this, team: 'player', dmg: def.dmg * sw.wave.dmg * mult, poise: 20, knock: 200, kind: 'laser', r: 18, range: sw.wave.range, pierce: 4, sprite: 'cb_wave', color: def.color, life: 1 })); sfx('laser'); }
    // wall clank: swinging into a wall bounces you
    if (!A.clank && sw.shape !== 'spin') {
      A.clank = true; const tx = this.x + c * reach * .7, ty = this.y + s * reach * .7;
      if (scene.map.shotBlocked(tx, ty) && def.id !== 'fists') { fx('sparks', scene, tx, ty - 10, { angle: A.dir + Math.PI }); sfx('block'); scene.shake(3, .12); }
    }
    const all = scene.hit(spec);
    // enemies may parry (res.parried) or block (res.blocked) Hugh's swings
    const parried = all.find(h => h.res?.parried), blocked = all.filter(h => h.res?.blocked && !h.res?.parried);
    if (parried) { fx('parry', scene, (this.x + parried.target.x) / 2, (this.y + parried.target.y) / 2 - 16, {}); sfx('parry'); G.hitstop(.09); scene.shake(6, .2); this.vx -= c * 200; this.vy -= s * 200; this.stagger(.75); this.riposteT = 1; return; }
    if (blocked.length && !A.bounced) { A.bounced = true; const b = blocked[0].target; fx('sparks', scene, (this.x + b.x) / 2, (this.y + b.y) / 2 - 16, { angle: A.dir + Math.PI }); sfx('block'); scene.shake(3, .12); hitstopFor(1); this.vx -= c * 160; this.vy -= s * 160; }
    const hits = all.filter(h => h.res?.hit !== false);
    if (hits.length) {
      const heavy = A.kind === 'heavy' || A.kind === 'riposte';
      const w = (def.weight || 1) + (heavy ? 1 : 0);
      if (!A.hitAny) { hitstopFor(Math.min(3, w), heavy ? A.charge * .02 : 0); scene.shake(2 + w * 2, .18); sfx(w >= 3 ? 'hit_heavy' : 'hit'); }
      A.hitAny = true;
      for (const h of hits) {
        const tg = h.target;
        fx('slash', scene, tg.x, tg.y - 14, { angle: A.dir + (sw.shape === 'arc' ? Math.sign(sw.to - sw.from) * 1.2 : 0), r: 26, color: def.color });
        if (h.res?.killed && (tg.maxHp || 0) >= 60) G.slowmo(.35, .22);
        if (h.res?.staggered) sfx('stagger');
      }
      if (sw.shape !== 'slam') camKick(scene, A.dir + Math.PI, 3);
    }
  }
  quakeDecal(scene, x, y, r) { scene.decals.push({ x, y, life: 6, fade: 2, draw(ctx) { ctx.strokeStyle = 'rgba(27,20,38,.45)'; ctx.lineWidth = 2.5; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 4); ctx.lineTo(Math.cos(a + .2) * r * .4, Math.sin(a + .2) * r * .3); ctx.lineTo(Math.cos(a - .1) * r * .7, Math.sin(a - .1) * r * .5); ctx.stroke(); } } }); }

  updateCharge(dt, scene, mv, ctl) {
    const d = this.weapon; if (d.type !== 'melee') return this.enter('free');
    this.chargeT = this.stateT; this.hyper = true;
    this.drive(mv.x, mv.y, MOVE.charge, dt, 8);
    if (rand() < dt * 20 * Math.min(1, this.stateT)) scene.particles.push({ x: this.x + (rand() - .5) * 30, y: this.y - rand() * 40, vx: 0, vy: -40, life: .3, max: .3, size: 3, color: this.stateT > .8 ? '#ffc53d' : '#fff4dc', top: true });
    if (this.stateT > .8 && !this._chargeDing) { this._chargeDing = true; sfx('ui_click'); fx('sparks', scene, this.x, this.y - 30, { n: 6 }); }
    const held = ctl && input.down(this.chargeBtn);
    if (!held || this.stateT > 1.25) {
      this._chargeDing = false;
      const c = clamp(this.stateT / .8, 0, 1);
      this.startAttack(scene, d.heavy, 'heavy', { charge: c });
    }
  }

  // ---------- riposte ----------
  findRiposte(scene, d) {
    let best = null, bd = Infinity;
    for (const e of scene.entities) {
      if (e.dead || !(e.riposteT > 0) || !scene.hostile(this, e) || e.hp == null) continue;
      const dd = dist(this.x, this.y, e.x, e.y); if (dd > d.reach + e.r + 34) continue;
      const da = Math.abs(angleDiff(this.aim, angleTo(this.x, this.y, e.x, e.y)));
      if (da > 1.3 && dd > 46 && e !== this.lockTarget) continue;
      if (dd < bd) { bd = dd; best = e; }
    }
    return best;
  }
  startRiposte(scene, tg) {
    this.enter('riposte'); this.atk = { target: tg, def: this.weapon, hit: false, sx: this.x, sy: this.y };
    this.invuln = Math.max(this.invuln, .9); this.face = angleTo(this.x, this.y, tg.x, tg.y);
    tg.staggerT = Math.max(tg.staggerT || 0, .9); tg.riposteT = Math.max(tg.riposteT, .9);
    sfx('swing_heavy'); G.slowmo(.5, .25);
    return true;
  }
  updateRiposte(dt, scene) {
    const A = this.atk, tg = A.target, t = this.stateT;
    if (t < .16) { // dash in
      const a = angleTo(this.x, this.y, tg.x, tg.y), want = tg.r + this.r + 4, dd = dist(this.x, this.y, tg.x, tg.y);
      if (dd > want) { this.vx = Math.cos(a) * Math.min(900, (dd - want) / dt * .35); this.vy = Math.sin(a) * Math.min(900, (dd - want) / dt * .35); } else { this.vx *= .5; this.vy *= .5; }
      this.face = a; tg.vx *= .5; tg.vy *= .5;
    } else this.damp(dt, 20);
    if (t >= .2 && !A.hit) {
      A.hit = true; const d = A.def;
      const res = tg.takeHit({ owner: this, team: 'player', dmg: d.dmg * 2.2 * this.dmgMult, poise: 999, knock: 420, kind: d.kind, angle: this.face, riposteMult: d.riposteMult || 3.5 }, scene);
      bus.emit('hit', { scene, target: tg, spec: { owner: this, kind: d.kind, riposte: true }, res });
      if (res?.killed && tg.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e: tg, spec: { owner: this, riposte: true } }); }
      G.hitstop(.16); G.slowmo(.3, .4); scene.shake(13, .4); sfx('riposte'); sfx('hit_heavy');
      fx('hit', scene, tg.x, tg.y - 16, { kind: d.kind, n: 24, angle: this.face }); fx('slash', scene, tg.x, tg.y - 16, { angle: this.face + .8, r: 40, color: '#ffc53d' }); fx('shockwave', scene, tg.x, tg.y, { r: 50, color: '#ffc53d' });
      scene.floatText(tg.x, tg.y - 58, 'CRITICAL!', '#ffc53d', 22, 1.2);
      camKick(scene, this.face + Math.PI, 8);
      quip(scene, this, pick(QUIPS.crit), { chance: .5, cd: 10 });
    }
    if (t > .62) this.enter('free');
  }

  // ---------- roll ----------
  canRoll() {
    if (this.rollCD > 0 || this.stamina <= 0 || this.frozen) return false;
    const s = this.state;
    if (s === 'free' || s === 'charge') return true;
    if (s === 'attack' && this.atk) { const A = this.atk; return A.t >= A.sw.wind + A.sw.act; }
    if (s === 'throw') return this.stateT > .1;
    return false;
  }
  startRoll(mv, moving) {
    const back = !moving;
    const R0 = back ? ROLL.back : ROLL;
    const dir = back ? this.face + Math.PI : Math.atan2(mv.y, mv.x);
    this.enter('roll'); this.blocking = false; this.sprinting = false; this.charging = false; this.throwAim = false; this.lmb = null;
    this.roll = { dir, back, dur: R0.dur, peak: R0.peak };
    this.invuln = Math.max(this.invuln, R0.iframes);
    this.ghost = true;
    this.spend(ROLL.cost * (back ? .7 : 1));
    if (!back) this.face = dir;
    sfx('dodge'); fx('dust', this.scene, this.x, this.y, { n: 5 });
    if (this.scene) fx('dodge', this.scene, this.x, this.y - 14, { angle: dir });
  }
  updateRoll(dt, scene, mv, ctl) {
    const R0 = this.roll, t = this.stateT / R0.dur;
    // slight steering during first half
    if (!R0.back && t < .5 && Math.hypot(mv.x, mv.y) > .2) R0.dir = rotateToward(R0.dir, Math.atan2(mv.y, mv.x), 3 * dt);
    const v = R0.peak * (t < .7 ? 1 - t * .5 : Math.max(0, (1 - t) / .3) * .65) * this.speedMult;
    this.vx = Math.cos(R0.dir) * v; this.vy = Math.sin(R0.dir) * v;
    if (t >= 1) { this.enter('free'); this.rollAfter = 0; this.rollCD = .1; this.ghost = false; fx('dust', scene, this.x, this.y, { n: 3 }); }
  }

  // ---------- heal ----------
  startHeal(scene) {
    const sp = this.sp;
    if ((sp.flasks || 0) <= 0) { this.enter('healEmpty'); sfx('empty'); quip(scene, this, pick(QUIPS.empty), { cd: 3 }); return; }
    this.enter('heal'); this.heal = { used: false, pool: 0, rate: 0 }; this.sprinting = false; this.blocking = false;
  }
  updateHeal(dt, scene, mv) {
    const H = this.heal; if (!H) return this.enter('free');
    this.drive(mv.x, mv.y, MOVE.heal * this.speedMult, dt, 10);
    if (!H.used && this.stateT >= .3) {
      H.used = true; const sp = this.sp; sp.flasks = Math.max(0, (sp.flasks || 0) - 1); this.flasks = sp.flasks;
      H.pool = this.maxHp * .45 * this.healMult; H.rate = H.pool / .6;
      sfx('heal'); fx('heal', scene, this.x, this.y - 20); bus.emit('item:used', { id: 'oil_can' });
      quip(scene, this, pick(QUIPS.heal), { chance: .3, cd: 15 });
    }
    if (H.used && H.pool > 0) { const a = Math.min(H.pool, H.rate * dt); H.pool -= a; this.hp = Math.min(this.maxHp, this.hp + a); if (rand() < .4) fx('heal', scene, this.x + (rand() - .5) * 20, this.y - 10 - rand() * 30, { n: 1 }); }
    if (this.stateT >= .95) { if (H.pool > 0) this.hp = Math.min(this.maxHp, this.hp + H.pool); this.enter('free'); }
  }

  // ---------- getting hit ----------
  onBeforeHit(info, scene) {
    if (this.dying) return { hit: false };
    this._soft = false;
    // where it came from
    const pr = info.projectile;
    const sx = pr ? pr.x - Math.cos(pr.angle) * 20 : info.srcX ?? info.owner?.x ?? info.x ?? this.x + Math.cos(this.face);
    const sy = pr ? pr.y - Math.sin(pr.angle) * 20 : info.srcY ?? info.owner?.y ?? info.y ?? this.y + Math.sin(this.face);
    const inc = angleTo(this.x, this.y, sx, sy);
    const front = Math.abs(angleDiff(this.face, inc)) < 1.75;
    const blockDef = this.weapon.type === 'melee' ? this.weapon : this.weapon.type === 'throw' ? R.weapons.fists : null;
    const guardable = info.kind !== 'explosion' && info.kind !== 'fire' && info.kind !== 'goo' && !info.unblockable;
    // PARRY
    if (this.state === 'free' && this.blocking && this.parryT > 0 && front && blockDef && !info.unparryable && info.kind !== 'explosion') {
      this.parryT = 0; this.parryFlash = .3; this.stamina = Math.min(this.maxStamina, this.stamina + 12);
      G.hitstop(.11); G.slowmo(.4, .3); scene.shake(6, .2); sfx('parry');
      const mx = (this.x + sx) / 2, my = (this.y + sy) / 2;
      fx('parry', scene, mx, my - 16, { angle: inc });
      if (pr) {
        if (pr.deflectable) {
          const o = pr.owner, back = o && !o.dead ? angleTo(pr.x, pr.y, o.x, o.y) : pr.angle + Math.PI;
          pr.deflect(this, back); pr.pierce = Math.max(pr.pierce || 0, 1);
          scene.floatText(this.x, this.y - 52, 'DEFLECT!', '#7ff6ff', 18, .9);
        } else scene.floatText(this.x, this.y - 52, 'PARRY', '#7ff6ff', 16, .8);
        return { hit: false, parried: true, deflected: !!pr.deflectable };
      }
      const o = info.owner;
      if (o && o !== this && !o.dead) {
        if (o.stagger) o.stagger(o.isBoss ? .8 : 1.2);
        o.riposteT = Math.max(o.riposteT || 0, o.isBoss ? 1.1 : 1.6);
        o.onParried?.(this, scene);
        const ka = angleTo(this.x, this.y, o.x, o.y); o.vx = (o.vx || 0) + Math.cos(ka) * 160 * (1 - (o.knockResist || 0)); o.vy = (o.vy || 0) + Math.sin(ka) * 160 * (1 - (o.knockResist || 0));
      }
      scene.floatText(this.x, this.y - 52, 'PARRY!', '#ffc53d', 20, 1);
      quip(scene, this, pick(QUIPS.parry), { chance: .35, cd: 12 });
      return { hit: false, parried: true };
    }
    // BLOCK
    if (this.state === 'free' && this.blocking && front && blockDef && guardable) {
      const guard = blockDef.guard ?? .5;
      const cost = (info.dmg || 0) * (blockDef.guardCost ?? 1) + 6;
      this.spend(cost); this.blockFlash = .18; sfx('block'); fx('sparks', scene, (this.x + sx) / 2, (this.y + sy) / 2 - 18, { angle: inc, n: 6 });
      scene.shake(3, .12); this.vx -= Math.cos(inc) * 140; this.vy -= Math.sin(inc) * 140;
      if (pr) pr.pierce = 0;
      this._soft = true;
      if (this.stamina <= 0) { // guard break
        this.blocking = false; this.stagger(.95); sfx('stagger'); scene.floatText(this.x, this.y - 52, 'GUARD BREAK', '#e0364c', 18, 1);
        info.dmg = (info.dmg || 0) * (1 - guard * .5); info.poise = 0; info.knock = (info.knock || 0) * .6;
        return null;
      }
      info.dmg = (info.dmg || 0) * (1 - guard); info.poise = 0; info.knock = 0;
      if (info.dmg < .5) return { hit: false, blocked: true };
      return null;
    }
    // HYPERARMOR (heavy attacks): take damage, don't flinch
    if (this.hyper) { info.knock = (info.knock || 0) * .25; info.poise = (info.poise ?? info.dmg ?? 0) * .3; this._soft = true; }
    return null;
  }
  onHurt(info, scene, dmg, staggered) {
    if (this.hp <= 0) return;
    this.hurtFlash = Math.min(.6, .25 + dmg / this.maxHp * 2);
    sfx('hurt'); hughSparks(scene, this.x, this.y - 22, 6); scene.shake(this._soft ? 3 : 7, .22);
    if (this._soft) { this.invuln = Math.max(this.invuln, .12); return; }
    G.hitstop(.07);
    this.invuln = Math.max(this.invuln, .5);
    this.charging = false; this.throwAim = false; this.lmb = null; this.blocking = false; this.sprinting = false;
    cancelReload(this, true);
    if (!staggered && this.state !== 'stagger') this.enter('hurt');
    if (dmg > this.maxHp * .2) quip(scene, this, pick(QUIPS.hurt), { chance: .4, cd: 12, color: '#ff9aa8' });
  }
  onStagger() { this.enter('stagger'); this.blocking = false; this.charging = false; }

  // ---------- death ----------
  die(scene, info) {
    if (this.dying) return;
    this.dying = true; this.hp = 0; this.enter('dying'); this.untargetable = true; this.invuln = 999;
    this.blocking = false; this.aiming = false; this.charging = false; this.throwAim = false; this.busy = true;
    if (scene) { this.setLock(scene, null); scene.shake(14, .6); hughSparks(scene, this.x, this.y - 22, 24); fx('sparks', scene, this.x, this.y - 20, { n: 24 }); }
    G.hitstop(.18); G.slowmo(.25, 1.1); sfx('death');
    const a = info?.angle ?? this.face + Math.PI; this.vx = Math.cos(a) * 260; this.vy = Math.sin(a) * 260;
    if (!this._diedCalled) { this._diedCalled = true; try { G.playerDied(scene, info); } catch (e) { console.error(e); } }
  }
  updateDying(dt, scene) {
    this.dieT += dt; this.damp(dt, 5); this.busy = true;
    if (rand() < dt * 10 && this.dieT < 2.5) { hughSparks(scene, this.x + (rand() - .5) * 20, this.y - 10 - rand() * 20, 2); if (rand() < .3) fx('smoke', scene, this.x, this.y - 14, { n: 1 }); }
  }
}

R.player = { create(scene, x, y) { return new Player(scene, x, y); } };
