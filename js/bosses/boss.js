// Boss framework: every boss extends Boss.
// - coroutine move scripts (generators): `yield 0.5` waits, `yield {t, each(dt,k), until()}` waits while ticking
// - weighted move scheduler (distance / phase / cooldown / no immediate repeats)
// - HP-threshold phases with an invulnerable roar, stagger windows + riposte, intro and death sequence
// - helpers for telegraphs, ground warnings, lobbed shells, hazards, projectiles, summons and speech bubbles
import { Actor } from '../core/actor.js';
import { Entity } from '../core/entity.js';
import { Projectile } from '../core/projectile.js';
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { INK, A, beginBoss, endBoss, stars, ellipse, circle } from './bart.js';

// Per-age scaling (index = age). Bosses are tuned at age 0 numbers and multiplied.
export const AGE_HP = [1, 1.6, 2.4, 3.6, 4.8, 6.2, 8];
export const AGE_DMG = [1, 1.2, 1.4, 1.6, 1.8, 2.0, 2.25];
export const AGE_GOLD = [300, 650, 1300, 2600, 5000, 9000, 16000];
export const RED = '#ff2a3a', ORANGE = '#ffb02e', YELLOW = '#ffec5c';

export class Boss extends Actor {
  constructor(scene, x, y, opts = {}, def) {
    super({ x, y, team: 'enemy', isBoss: true });
    this.def = def;
    this.kind = def.id; this.name = def.name; this.title = def.title || '';
    const age = clamp(opts.age ?? def.age ?? 0, 0, 6);
    this.age = age;
    this.dmgMult = AGE_DMG[age] * (opts.dmgMult || 1);
    this.maxHp = this.hp = Math.round(def.hp * AGE_HP[age] * (opts.hpMult || 1));
    this.maxPoise = this.poise = def.poise ?? 120; this.poiseRegen = def.poiseRegen ?? 10;
    this.r = def.r ?? 40; this.mass = def.mass ?? 40; this.knockResist = def.knockResist ?? .92;
    this.armor = def.armor ?? 0; this.resist = { ...(def.resist || {}) };
    this.speed = def.speed ?? 80; this.friction = 8;
    this.bleed = def.bleed || 'hit'; this.bleedColor = def.bleedColor;
    this.height = def.height ?? 120;
    this.shadowW = def.shadowW ?? 1.1;
    this.phase = 1; this.phases = def.phases || [.5]; this.pendingPhase = false;
    this.home = { x, y }; this.t = 0;
    this.pose = 'idle'; this.poseT = 0;
    this.co = null; this.wait = 0; this.waitTot = 0; this.waitEl = 0; this.waitEach = null; this.waitUntil = null;
    this.timers = []; this.cds = {}; this.lastMove = null; this.recoverT = 1.2; this.moveName = null;
    this.noStagger = true; this.dying = false; this.bubble = null; this.quipCd = 0;
    this.lines = def.lines || {};
    const res = R.ages[age]?.resource || 'timber';
    const g = AGE_GOLD[age];
    this.loot = { gold: [g, Math.round(g * 1.25)], [res]: [8 + age * 2, 12 + age * 3] };
    this.minionCap = 4;
    this.tags.add('boss');
  }
  get target() { const p = this.scene?.player; return p && !p.dead ? p : null; }
  D(n) { return Math.round(n * this.dmgMult); }
  distP() { const p = this.target; return p ? dist(this.x, this.y, p.x, p.y) - p.r : 9999; }
  angP() { const p = this.target; return p ? angleTo(this.x, this.y, p.x, p.y) : this.face; }
  get hpFrac() { return this.hp / this.maxHp; }
  setPose(p) { if (this.pose !== p) { this.pose = p; this.poseT = 0; } }

  // ---------- lifecycle ----------
  onAdd(scene) {
    this.scene = scene;
    this.measureArena(scene);
    scene.boss = this;
    bus.emit('boss:spawned', { id: this.kind, scene, e: this });
    try { R.music.play('boss'); } catch (e) {}
    G.sfx('boss_intro');
    scene.cam.targetZoom = this.def.zoom ?? .8;
    this.introT = 3.4; // name card timer (system draws it)
    this.run(this.intro());
  }
  measureArena(scene) {
    const m = scene.map, ds = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU; let d = 0;
      while (d < 900 && !m.walkBlocked(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d)) d += 16;
      ds.push(d);
    }
    this.rays = ds;
    const sorted = [...ds].sort((a, b) => a - b);
    this.arenaR = clamp(sorted[3], 180, 560);
    this.arenaRX = clamp(Math.min(ds[0], ds[8]), 180, 600);
    this.arenaRY = clamp(Math.min(ds[4], ds[12]), 160, 600);
  }
  // keep a point inside the arena
  inArena(x, y, pad = 40) {
    const dx = x - this.home.x, dy = y - this.home.y, d = Math.hypot(dx, dy), R0 = this.arenaR - pad;
    if (d > R0) { x = this.home.x + dx / d * R0; y = this.home.y + dy / d * R0; }
    return { x, y };
  }
  randomArenaPoint(minR = 0, maxR) {
    maxR = maxR ?? this.arenaR - 60; const a = rand() * TAU, r = lerp(minR, maxR, Math.sqrt(rand()));
    return { x: this.home.x + Math.cos(a) * r, y: this.home.y + Math.sin(a) * r };
  }

  update(dt, scene) {
    this.scene = scene;
    this.tickActor(dt);
    this.t += dt; this.poseT += dt;
    if (this.quipCd > 0) this.quipCd -= dt;
    if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
    if (this.introT > 0) this.introT -= dt;
    if (this.redT > 0) this.redT -= dt;
    // scheduled actions keep running (shells landing etc.) even while staggered
    for (let i = this.timers.length - 1; i >= 0; i--) { const tm = this.timers[i]; tm.t -= dt; if (tm.t <= 0) { this.timers.splice(i, 1); try { tm.fn(); } catch (e) { console.error(e); } } }
    for (const k in this.cds) if (this.cds[k] > 0) this.cds[k] -= dt;
    this.passive?.(dt, scene);
    if (this.dying) { this.stepCo(dt); if (!this.co) this.finishDeath(scene); return; }
    if (this.noStagger && this.staggerT > 0) { this.staggerT = 0; this.riposteT = 0; }
    if (this.pendingPhase && this.canPhaseNow()) { this.pendingPhase = false; this.staggerT = 0; this.riposteT = 0; this.abort(); this.run(this.phaseTransition()); }
    if (this.staggerT > 0) { this.setPose('stagger'); this.whileStaggered?.(dt); return; }
    if (this.co) { this.stepCo(dt); return; }
    // between moves: recover (punish window), then pick
    if (this.recoverT > 0) { this.recoverT -= dt; this.idle(dt, scene); return; }
    const m = this.pickMove();
    if (m) {
      this.lastMove = m.id; this.moveName = m.id; this.cds[m.id] = m.cd || 0;
      this.run(this[`m_${m.id}`]());
    } else this.run(this.approach());
  }
  canPhaseNow() { return !this.airborne; }
  run(gen) { this.co = gen; this.wait = 0; this.waitEach = null; this.waitUntil = null; this.stepCo(0); }
  abort() {
    try { this.co?.return?.(); } catch (e) {}
    this.co = null; this.wait = 0; this.waitEach = null; this.waitUntil = null; this.telegraph = 0;
    this.onAbort?.(); this.setPose('idle');
  }
  stepCo(dt) {
    if (!this.co) return;
    if (this.wait > 0) {
      this.wait -= dt; this.waitEl += dt;
      if (this.waitEach) this.waitEach(dt, clamp(this.waitEl / this.waitTot, 0, 1));
      if (this.waitUntil && this.waitUntil()) this.wait = 0;
      if (this.wait > 0 || !this.co) return;
    }
    for (let i = 0; i < 40 && this.co; i++) {
      let r;
      try { r = this.co.next(); } catch (e) { console.error(`[boss ${this.kind}]`, e); r = { done: true }; }
      if (r.done) { this.co = null; this.moveEnded(); return; }
      const v = r.value;
      if (typeof v === 'number') { if (v > 0) { this.setWait(v); return; } }
      else if (v && typeof v === 'object') { this.setWait(v.t ?? 1, v.each, v.until); if (this.wait > 0) return; }
    }
  }
  setWait(t, each, until) { this.wait = this.waitTot = t; this.waitEl = 0; this.waitEach = each || null; this.waitUntil = until || null; }
  moveEnded() {
    if (this.dying) return;
    this.setPose('idle'); this.telegraph = 0;
    const gaps = this.def.gap || [1.0, .7, .5];
    this.recoverT = (gaps[this.phase - 1] ?? gaps[gaps.length - 1]) * (.75 + rand() * .5) + (this.extraRecover || 0);
    this.extraRecover = 0; this.noStagger = false;
  }
  pickMove() {
    const d = this.distP(); const list = this.def.moves || [];
    let c = list.filter(m => this.phase >= (m.ph || 1) && this.phase <= (m.maxPh || 9) && d >= (m.min ?? 0) && d <= (m.max ?? 99999) && !((this.cds[m.id] || 0) > 0) && (!m.can || m.can(this)));
    if (c.length > 1) c = c.filter(m => m.id !== this.lastMove);
    if (!c.length) return null;
    const ws = c.map(m => typeof m.w === 'function' ? m.w(this, d) : (m.w ?? 1));
    let tot = ws.reduce((a, b) => a + b, 0), r = rand() * tot;
    if (tot <= 0) return null;
    for (let i = 0; i < c.length; i++) { r -= ws[i]; if (r <= 0) return c[i]; }
    return c[c.length - 1];
  }
  // default idle: face the player and drift toward a comfortable distance
  idle(dt) {
    const p = this.target; if (!p) return;
    this.faceToward(p.x, p.y, 3, dt);
    const d = this.distP(), want = this.def.idleDist ?? 120;
    if (d > want + 40) { this.moveToward(p.x, p.y, this.speed * .6, dt, 4); this.setPose('walk'); }
    else if (d < want - 60 && this.def.backOff) { this.drive(this.x - p.x, this.y - p.y, this.speed * .4, dt, 4); this.setPose('walk'); }
    else this.setPose('idle');
  }
  *approach() {
    const p = this.target; if (!p) { yield .5; return; }
    this.setPose('walk');
    yield { t: .7, each: dt => { const q = this.target; if (!q) return; this.faceToward(q.x, q.y, 4, dt); this.moveToward(q.x, q.y, this.speed, dt, 6); } };
    this.recoverT = 0;
  }

  // ---------- damage, phases, stagger ----------
  onHurt(info, scene, dmg, staggered) {
    const th = this.phases[this.phase - 1];
    if (typeof th === 'number' && this.hp / this.maxHp <= th && !this.pendingPhase) {
      this.hp = Math.max(this.hp, 1); this.pendingPhase = true;
    }
    if (this.pendingPhase) this.hp = Math.max(this.hp, 1);
    if (dmg > 0 && rand() < .12) this.quip('hurt');
    this.onHurt2?.(info, scene, dmg, staggered);
  }
  onStagger() {
    if (this.noStagger) return;
    this.abort(); this.setPose('stagger'); G.sfx('stagger');
    if (rand() < .6) this.quip('stagger', true);
    this.onStaggered?.();
  }
  // Manual punish window (after a whiffed charge etc.): opens a riposte crit too.
  exhaust(t, line) {
    this.staggerT = Math.max(this.staggerT, t); this.riposteT = Math.max(this.riposteT, t); this.telegraph = 0;
    this.setPose('stagger'); if (line) this.say(line, Math.min(2.5, t + .6));
  }
  *phaseTransition() {
    this.noStagger = true; this.invuln = 99; this.telegraph = 0;
    this.phase++;
    G.sfx(this.def.roar || 'roar'); this.scene.shake(12, 1); G.hitstop(.08);
    const lines = this.lines['phase' + this.phase] || this.lines.phase || ['...!'];
    this.say(lines[Math.floor(rand() * lines.length)], 3.2);
    this.setPose('roar');
    yield* this.onPhase(this.phase);
    this.invuln = 0; this.noStagger = false; this.recoverT = .4;
  }
  *onPhase(n) { // override for arena changes; default: roar shockwave
    yield .5; this.pushWave(220, 500); yield 1.4;
  }
  pushWave(r, knock = 520, dmg = 0) {
    const sc = this.scene; G.fx('shockwave', sc, this.x, this.y, { r }); sc.shake(10, .4);
    this.ring(this.x, this.y, r, '#fff4dc', .45);
    const p = this.target; if (p && dist(p.x, p.y, this.x, this.y) < r + p.r) {
      if (dmg) this.hitCircle(this.x, this.y, r, dmg, { knock, poise: 30, kind: 'blunt' });
      else { const a = angleTo(this.x, this.y, p.x, p.y); p.vx += Math.cos(a) * knock; p.vy += Math.sin(a) * knock; }
    }
  }
  die(scene, info) {
    if (this.dead) return;
    if (!this.dying) {
      this.dying = true; this.hp = 0; this.invuln = 9999; this.noStagger = true; this.untargetable = true;
      this.timers.length = 0; this.abort(); this.pendingPhase = false;
      for (const e of scene.entities) if ((e instanceof Hazard || e instanceof Lob) && e.owner === this) { if (e instanceof Hazard) e.life = Math.min(e.life, .6); else e.dead = true; }
      G.slowmo(.3, 1.6); G.hitstop(.15); scene.shake(16, 1.2);
      G.sfx(this.def.roar || 'roar');
      const l = this.lines.death || ['Urgh.']; this.say(l[Math.floor(rand() * l.length)], 4);
      for (const m of scene.byTag('boss_minion')) if (m.bossOwner === this) { m.loot = null; m.takeHit?.({ dmg: 9999, kind: 'explosion', owner: this }, scene) || (m.dead = true); }
      this.run(this.deathSeq());
      return;
    }
    super.die(scene, info);
  }
  *deathSeq() { // override for flavour; default: sputtering explosions then collapse
    this.setPose('dying');
    for (let i = 0; i < 8; i++) { this.boom(this.x + (rand() - .5) * this.r * 2, this.y - rand() * this.height * .7, 30 + rand() * 30); yield .28; }
    this.setPose('dead'); yield .6;
  }
  boom(x, y, r = 40, color) {
    const sc = this.scene; G.fx('explosion', sc, x, y, { r }); G.sfx('explosion', { vol: .5 }); sc.shake(6, .2);
    for (let i = 0; i < 10; i++) { const a = rand() * TAU, s = 60 + rand() * 160; sc.particles.push({ draw: puffDraw, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5 + rand() * .4, max: .9, size: 6 + rand() * 8, color: color || (rand() < .5 ? '#ffb02e' : '#ff5a2a'), drag: 3, top: true }); }
  }
  finishDeath(scene) {
    if (this.dead) return;
    this.invuln = 0;
    const loot = this.loot; // Actor.die gives it + sets flag boss_<kind> + emits boss:defeated
    Actor.prototype.die.call(this, scene, {});
    scene.add(new BossCorpse(this));
    scene.cam.targetZoom = 1;
    scene._bossBanner = { t: 5, name: this.name, line: this.def.defeatLine || `${this.name} has been politely retired.` };
    scene._bossMusicT = 7;
    try { R.music.play('victory'); } catch (e) {}
    G.sfx('victory');
    if (this.def.trophy) { G.flag('trophy_' + this.kind, true); setTimeout(() => G.toast?.(`Acquired: ${this.def.trophy}`), 1800); }
    if (scene.boss === this) scene.boss = null;
  }

  // ---------- speech ----------
  say(text, t = 2.6) { this.bubble = { text, t, max: t }; }
  quip(cat, force) {
    if (!force && this.quipCd > 0) return; const l = this.lines[cat]; if (!l || !l.length) return;
    if (this.bubble && !force) return;
    this.say(l[Math.floor(rand() * l.length)], 2.4); this.quipCd = 7;
  }

  // ---------- telegraphs ----------
  tele(t, pose, color = YELLOW) { this.telegraph = t; this.telegraphColor = color; if (pose) this.setPose(pose); return t; }
  teleRed(t, pose) { this.redT = .6; G.sfx('whistle', { vol: .3 }); return this.tele(t, pose, RED); }
  later(t, fn) { this.timers.push({ t, fn }); }
  // ground warning decals. kinds: circle, line, cone, ring. progress fills over `t`.
  warn(shape, t, o = {}) {
    const d = { x: o.x ?? this.x, y: o.y ?? this.y, life: t, max: t, fade: .04, shape, ...o, color: o.color || (o.red ? RED : ORANGE), draw: drawWarn };
    this.scene.decals.push(d); return d;
  }
  warnCircle(x, y, r, t, o = {}) { return this.warn('circle', t, { x, y, r, ...o }); }
  warnLine(x, y, x2, y2, w, t, o = {}) { return this.warn('line', t, { x, y, dx: x2 - x, dy: y2 - y, w, ...o }); }
  warnCone(x, y, ang, arc, r, t, o = {}) { return this.warn('cone', t, { x, y, ang, arc, r, ...o }); }
  ring(x, y, r, color = '#fff4dc', t = .4) { this.scene.decals.push({ x, y, life: t, max: t, fade: t, draw: (ctx, d) => { const k = 1 - d.life / d.max; ctx.strokeStyle = color; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.ellipse(0, 0, r * (.4 + .6 * k), r * (.4 + .6 * k) * .8, 0, 0, TAU); ctx.stroke(); } }); }

  // ---------- hits ----------
  hitSpec(o) { return { owner: this, team: 'enemy', dmg: this.D(o.dmg ?? 10), poise: o.poise ?? (o.dmg ?? 10) * 1.6, knock: o.knock ?? 260, kind: o.kind || 'blunt', hitSet: o.set || new Set(), unblockable: !!o.unblockable, unparryable: o.unparryable ?? !!o.unblockable, boss: true, ...o.extra }; }
  afterHit(res) { for (const h of res) if (h.target.team === 'player') { if (h.res?.parried) this.quip('parried'); else if (h.res?.blocked) this.quip('blocked'); else this.quip('hitPlayer'); } return res; }
  hitArc(r, arc, dmg, o = {}) { const a = o.angle ?? this.face, off = o.off ?? 0; return this.afterHit(this.scene.hit({ ...this.hitSpec({ dmg, ...o }), shape: 'arc', x: this.x + Math.cos(a) * off, y: this.y + Math.sin(a) * off, r, angle: a, arc })); }
  hitCircle(x, y, r, dmg, o = {}) { return this.afterHit(this.scene.hit({ ...this.hitSpec({ dmg, ...o }), shape: 'circle', x, y, r, srcX: x, srcY: y })); }
  hitLine(x, y, x2, y2, w, dmg, o = {}) { return this.afterHit(this.scene.hit({ ...this.hitSpec({ dmg, ...o }), shape: 'line', x, y, x2, y2, w })); }
  // projectile helper. o: angle, speed, dmg, kind, r, color, width, life, deflectable, homing, explode, draw
  shoot(o) {
    const p = new Projectile({ x: o.x ?? this.x, y: o.y ?? this.y - 10, angle: o.angle ?? this.angP(), speed: o.speed ?? 300, owner: o.owner ?? this, team: 'enemy', dmg: this.D(o.dmg ?? 10), poise: o.poise ?? 12, knock: o.knock ?? 120, kind: o.kind || 'bullet', r: o.r ?? 6, life: o.life ?? 3, color: o.color || '#ffe066', width: o.width ?? 4, deflectable: o.deflectable ?? false, homing: o.homing, explode: o.explode ? { ...o.explode, dmg: this.D(o.explode.dmg) } : undefined, onExpire: o.onExpire, onHit: o.onHit, unblockable: o.unblockable });
    p.boss = true; if (o.draw) p.draw = o.draw; if (o.update) { const base = p.update.bind(p); p.update = (dt, sc) => { o.update(p, dt, sc); base(dt, sc); }; }
    this.scene.add(p); return p;
  }
  // lobbed object that lands on (tx,ty) after t seconds with a ground marker
  lob(tx, ty, t, o = {}) {
    const L = new Lob({ owner: this, sx: o.sx ?? this.x, sy: o.sy ?? this.y - (o.sz || 60), tx, ty, t, h: o.h ?? 160, drawFn: o.draw, onLand: o.onLand, spin: o.spin });
    if (o.r) this.warnCircle(tx, ty, o.r, t, { red: o.red, color: o.color });
    this.scene.add(L); return L;
  }
  // standard explosive impact
  blast(x, y, r, dmg, o = {}) {
    G.fx('explosion', this.scene, x, y, { r }); G.sfx(o.sfx || 'explosion', { vol: .6 }); this.scene.shake(Math.min(14, r / 7), .3);
    this.ring(x, y, r, o.ringColor || '#ffd27a', .35);
    for (let i = 0; i < 8; i++) { const a = rand() * TAU, s = 40 + rand() * 140; this.scene.particles.push({ draw: puffDraw, x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .4 + rand() * .3, max: .7, size: 5 + rand() * 7, color: o.color || (rand() < .5 ? '#ffb02e' : '#ff6a3a'), drag: 4, top: true }); }
    return this.hitCircle(x, y, r, dmg, { kind: o.kind || 'explosion', knock: o.knock ?? 380, poise: o.poise ?? 40, unblockable: o.unblockable });
  }
  hazard(x, y, r, life, o = {}) { const h = new Hazard({ x, y, r, life, owner: this, dps: this.D(o.dps ?? 8), style: o.style || 'fire', kind: o.kind || 'fire', delay: o.delay || 0, ...o.extra }); this.scene.add(h); return h; }
  minions() { return this.scene.entities.filter(e => !e.dead && e.bossOwner === this); }
  summon(id, x, y, fallback) {
    if (this.minions().length >= this.minionCap) return null;
    const p = this.inArena(x, y, 50); let e = null;
    if (R.enemies[id]) { try { e = this.scene.spawnEnemy(id, p.x, p.y, { boss: this, alert: true, target: this.target, age: this.age }); } catch (err) { console.error(err); e = null; } }
    if (!e && fallback) e = this.scene.add(fallback(this.scene, p.x, p.y));
    if (e) { e.bossOwner = this; e.tags?.add('boss_minion'); e.loot = e.loot ? { gold: [1, 4] } : null; G.fx('poof', this.scene, p.x, p.y, { size: 20 }); }
    return e;
  }

  // ---------- drawing ----------
  draw(ctx, scene) {
    const t = this.t;
    beginBoss(ctx, this, t);
    // telegraph halo
    if (this.telegraph > 0 && !this.dying) {
      const k = .45 + .35 * Math.sin(t * 22);
      ctx.save(); ctx.globalAlpha = k * .55; const g = ctx.createRadialGradient(0, -this.height * .45, 4, 0, -this.height * .45, this.r * 2.2);
      g.addColorStop(0, this.telegraphColor); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, -this.height * .45, this.r * 2.2, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.save();
    try { this.drawBoss(ctx, t, scene); } finally { ctx.restore(); }
    if (this.redT > 0) { // unblockable glint
      ctx.save(); const s = 1 + (1 - this.redT / .6) * .8; ctx.translate(0, -this.height - 24 - (this.z || 0)); ctx.scale(s, s); ctx.globalAlpha = Math.min(1, this.redT * 3);
      ctx.fillStyle = RED; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? 7 : 20; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (this.staggerT > 0 && !this.dying) stars(ctx, 0, -this.height - 10 - (this.z || 0), t, this.r * .5);
    endBoss();
  }
  drawBoss(ctx, t) { circle(ctx, 0, -this.r, this.r, '#e0364c'); }
  // smoke & sparks as hp drops (call from passive)
  damageSmoke(dt, x = 0, y = -this.height * .6, color = 'rgba(60,50,60,.6)') {
    const f = this.hpFrac; if (f > .66 || this.dying) return;
    if (rand() < dt * (f < .33 ? 14 : 6)) this.scene.particles.push({ draw: puffDraw, x: this.x + x + (rand() - .5) * this.r, y: this.y + y, vx: (rand() - .5) * 20, vy: -40 - rand() * 30, life: 1.2, max: 1.2, size: 10 + rand() * 10, color, drag: 1, shrink: false, top: true });
  }
}

// round particle (smoke/fire puffs). p.grow -> expands as it fades
export function puffDraw(ctx, p, t) { const s = (p.size || 6) * (p.grow ? 1.6 - t * .6 : .4 + .6 * t); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(0, 0, s / 2, 0, TAU); ctx.fill(); }

// ---------- ground warning decal drawing ----------
function drawWarn(ctx, d) {
  const k = clamp(1 - d.life / d.max, 0, 1), pulse = .6 + .4 * Math.sin(d.life * 30);
  ctx.save();
  ctx.strokeStyle = d.color; ctx.fillStyle = d.color; ctx.lineWidth = 3;
  if (d.shape === 'circle') {
    ctx.globalAlpha *= .18; ctx.beginPath(); ctx.ellipse(0, 0, d.r, d.r * .85, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * .45; ctx.beginPath(); ctx.ellipse(0, 0, d.r * k, d.r * k * .85, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * pulse; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -d.life * 40; ctx.beginPath(); ctx.ellipse(0, 0, d.r, d.r * .85, 0, 0, TAU); ctx.stroke();
    if (d.red) { ctx.setLineDash([]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke(); }
  } else if (d.shape === 'line') {
    const L = Math.hypot(d.dx, d.dy) || 1; ctx.rotate(Math.atan2(d.dy, d.dx));
    ctx.globalAlpha *= .18; ctx.fillRect(0, -d.w, L, d.w * 2);
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * .45; ctx.fillRect(0, -d.w, L * k, d.w * 2);
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * pulse; ctx.setLineDash([12, 8]); ctx.lineDashOffset = -d.life * 50; ctx.strokeRect(0, -d.w, L, d.w * 2);
    ctx.setLineDash([]); ctx.lineWidth = 4; for (let x = 30; x < L; x += 60) { ctx.beginPath(); ctx.moveTo(x - 8, -8); ctx.lineTo(x + 4, 0); ctx.lineTo(x - 8, 8); ctx.stroke(); }
  } else if (d.shape === 'cone') {
    ctx.globalAlpha *= .18; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, d.r, d.ang - d.arc / 2, d.ang + d.arc / 2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * .4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, d.r * k, d.ang - d.arc / 2, d.ang + d.arc / 2); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * pulse; ctx.setLineDash([10, 7]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, d.r, d.ang - d.arc / 2, d.ang + d.arc / 2); ctx.closePath(); ctx.stroke();
  } else if (d.shape === 'ring') { // donut: safe inside r0
    ctx.globalAlpha *= .2; ctx.beginPath(); ctx.arc(0, 0, d.r, 0, TAU); ctx.arc(0, 0, d.r0, 0, TAU, true); ctx.fill('evenodd');
    ctx.globalAlpha = Math.min(1, d.life / d.fade) * pulse; ctx.setLineDash([10, 7]); ctx.beginPath(); ctx.arc(0, 0, d.r, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, d.r0, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

// ---------- lobbed shell ----------
export class Lob extends Entity {
  constructor(o) { super({ body: false, solid: false, autoMove: false, layer: 2, shadow: false, ...o }); this.k = 0; this.x = o.sx; this.y = o.sy; }
  update(dt, scene) {
    this.k += dt / this.t; const k = Math.min(1, this.k);
    this.x = lerp(this.sx, this.tx, k); this.y = lerp(this.sy, this.ty, k); this.z = this.h * 4 * k * (1 - k) + (1 - k) * 20;
    if (this.k >= 1) { this.dead = true; try { this.onLand?.(scene, this.tx, this.ty); } catch (e) { console.error(e); } }
  }
  draw(ctx, scene) {
    // shadow at the landing point, grows as it falls
    const k = Math.min(1, this.k);
    ctx.save(); ctx.translate(this.tx - this.x, this.ty - this.y); ctx.fillStyle = 'rgba(10,5,20,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 6 + 14 * k, (6 + 14 * k) * .5, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.translate(0, -this.z); if (this.spin) ctx.rotate(scene.time * this.spin);
    A.flash = false; A.out = INK;
    if (this.drawFn) this.drawFn(ctx, this, scene.time); else circle(ctx, 0, 0, 9, '#6a5a4a');
  }
}

// ---------- persistent ground hazard ----------
export class Hazard extends Entity {
  constructor(o) { super({ body: false, solid: false, autoMove: false, layer: 0, shadow: false, tick: .4, ...o }); this.max = this.life; this.tickT = this.delay || .15; this.seed = rand() * 100; }
  update(dt, scene) {
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    if (this.delay > 0) { this.delay -= dt; return; }
    this.tickT -= dt;
    if (this.tickT <= 0) {
      this.tickT = this.tick;
      if (this.dps > 0) scene.hit({ owner: this.owner, team: 'enemy', shape: 'circle', x: this.x, y: this.y, r: this.r * .8, dmg: Math.max(1, Math.round(this.dps * this.tick)), poise: 3, knock: this.push || 0, kind: this.kind, hitSet: new Set(), hazard: true, boss: true, unparryable: true, srcX: this.x, srcY: this.y });
    }
    if (this.style === 'fire' && rand() < dt * 10) scene.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * this.r * 1.4, y: this.y + (rand() - .5) * this.r, vx: 0, vy: -50 - rand() * 40, life: .5, max: .5, size: 5 + rand() * 6, color: rand() < .5 ? '#ffb02e' : '#ff5a2a', drag: 1 });
    if (this.style === 'steam' && rand() < dt * 12) scene.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * this.r, y: this.y, vx: (rand() - .5) * 30, vy: -80 - rand() * 60, life: .9, max: .9, size: 12 + rand() * 12, color: 'rgba(240,240,250,.55)', drag: 1, shrink: false, top: true });
    this.onTick?.(dt, scene);
  }
  draw(ctx, scene) {
    const t = scene.time, a = Math.min(1, this.life / .5, (this.max - this.life + .01) / .2);
    ctx.globalAlpha = a; const r = this.r;
    if (this.delay > 0) { ctx.globalAlpha = .5; ctx.strokeStyle = ORANGE; ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; return; }
    if (this.style === 'fire') {
      ctx.fillStyle = 'rgba(60,20,10,.5)'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.fill();
      for (let i = 0; i < 5; i++) { const a2 = this.seed + i * 1.3, x = Math.cos(a2) * r * .5, y = Math.sin(a2) * r * .35, h = 10 + 6 * Math.sin(t * 9 + i * 2);
        ctx.fillStyle = i % 2 ? '#ff6a2a' : '#ffb02e'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 7, y); ctx.quadraticCurveTo(x - 6, y - h * .6, x, y - h); ctx.quadraticCurveTo(x + 6, y - h * .6, x + 7, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    } else if (this.style === 'acid' || this.style === 'goo') {
      ctx.fillStyle = this.style === 'acid' ? 'rgba(150,230,60,.55)' : 'rgba(150,60,200,.55)'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); for (let i = 0; i <= 12; i++) { const a2 = i / 12 * TAU, rr = r * (.85 + .12 * Math.sin(a2 * 3 + this.seed + t * 2)); ctx.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr * .8); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 3; i++) { const b = (t * 1.5 + i * .33 + this.seed) % 1; ctx.beginPath(); ctx.arc(Math.cos(i * 2 + this.seed) * r * .4, Math.sin(i * 2) * r * .3, 2 + b * 4, 0, TAU); ctx.fill(); }
    } else if (this.style === 'oil') {
      ctx.fillStyle = 'rgba(40,30,20,.75)'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,200,100,.35)'; ctx.beginPath(); ctx.ellipse(-r * .3, -r * .2, r * .3, r * .12, -.3, 0, TAU); ctx.fill();
      for (let i = 0; i < 3; i++) { const b = (t * 2 + i * .4 + this.seed) % 1; ctx.strokeStyle = `rgba(255,220,150,${.6 - b * .6})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Math.cos(i * 2.1 + this.seed) * r * .5, Math.sin(i * 1.7) * r * .3, 3 + b * 10, 0, TAU); ctx.stroke(); }
    } else if (this.style === 'steam') {
      ctx.fillStyle = 'rgba(230,230,240,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a3440'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (this.style === 'exhaust') {
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r); g.addColorStop(0, 'rgba(255,255,220,.9)'); g.addColorStop(.4, 'rgba(255,170,60,.7)'); g.addColorStop(1, 'rgba(255,80,40,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, r * (1 + .05 * Math.sin(t * 30)), r * .85, 0, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- corpse left after the death sequence ----------
export class BossCorpse extends Entity {
  constructor(b) { super({ x: b.x, y: b.y, r: b.r, body: false, solid: false, autoMove: false, layer: 1, hp: null }); this.b = b; this.shadowW = b.shadowW; }
  update(dt) { this.b.t += dt * .3; }
  draw(ctx, scene) { const b = this.b; b.flash = 0; b.telegraph = 0; b.staggerT = 0; b.pose = 'dead'; b.poseT = 99; beginBoss(ctx, b, b.t); ctx.save(); try { b.drawBoss(ctx, b.t, scene); } catch (e) {} ctx.restore(); endBoss(); }
}

// ---------- simple fallback minion (used only when the enemies module lacks the requested id) ----------
export class Minion extends Actor {
  constructor(o) {
    super({ team: 'enemy', r: 12, maxHp: 40, speed: 150, maxPoise: 10, friction: 8, ...o });
    this.hp = this.maxHp; this.atkT = 1 + rand(); this.kind = o.kind || 'boss_minion';
  }
  update(dt, scene) {
    this.tickActor(dt); const p = scene.player; if (!p || p.dead || this.staggerT > 0) return;
    const d = dist(this.x, this.y, p.x, p.y); this.faceToward(p.x, p.y, 8, dt);
    if (this.ranged) {
      if (d > 220) this.moveToward(p.x, p.y, this.speed, dt); else if (d < 140) this.drive(this.x - p.x, this.y - p.y, this.speed * .7, dt);
      else { const a = angleTo(p.x, p.y, this.x, this.y) + 1.2; this.moveToward(p.x + Math.cos(a) * 180, p.y + Math.sin(a) * 180, this.speed * .6, dt); }
      this.atkT -= dt; if (this.atkT <= 0) { this.atkT = 1.6 + rand(); this.telegraph = .4; this.later = .4; }
      if (this.later > 0) { this.later -= dt; if (this.later <= 0) { const pr = new Projectile({ x: this.x, y: this.y - 10, angle: angleTo(this.x, this.y, p.x, p.y), speed: 280, owner: this, dmg: this.dmg || 8, kind: this.shotKind || 'fire', color: this.shotColor || '#ff8a2a', r: 5, width: 6, life: 2.5 }); scene.add(pr); } }
    } else {
      this.atkT -= dt;
      if (this.lunge > 0) { this.lunge -= dt; if (this.lunge <= 0) { const a = angleTo(this.x, this.y, p.x, p.y); this.vx = Math.cos(a) * 420; this.vy = Math.sin(a) * 420; scene.hit({ owner: this, team: 'enemy', shape: 'arc', x: this.x, y: this.y, r: 42, angle: a, arc: 1.6, dmg: this.dmg || 8, poise: 10, knock: 160, kind: 'pierce', hitSet: new Set() }); } }
      else if (d < 60 && this.atkT <= 0) { this.atkT = 1.2 + rand() * .6; this.telegraph = .35; this.lunge = .35; }
      else this.moveToward(p.x, p.y, this.speed, dt);
    }
  }
}
