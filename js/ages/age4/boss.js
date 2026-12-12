// GENERAL AUGUSTUS TANTRUM in "The Temper" (design/combat/05-modern.md §8), replacing R.bosses.general_tantrum in age 4.
// One long tank duel on a parade ground full of destructible cover. The real fight is his TEMPER meter:
//  - armour by facing (front x0.5, sides, rear ENGINE GRILLE x2), an open HATCH exposes his head (x2.2, staggers him)
//  - Temper rises when Hugh dodges him, hits weak points, blows up jeeps or sets hijacked drones on him; drops when he lands hits
//  - at 100 he throws THE TANTRUM (count-to-three tell, 720 deg coax spiral + mortars), then flops out EXHAUSTED: Hatch Knock time
//  - BARREL STUFF: Muzzle Check the main cannon up close and a traffic cone backfires the shell into his own turret
//  - Parade March rams flatten cover and stun him on flagpoles/bleachers; Megaphone adds can be cancelled by shooting the megaphone
//  - phase 2 adds mortar grids, mines and drones; phase 3 shoots at where you WERE, chains rams, and has a Big Red Button
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { RED, ORANGE, YELLOW, puffDraw } from '../../bosses/boss.js';
import { A4, S4, pick, hughBark, text, INK, GOLD, deg } from './util.js';
import { spawnCover, coversOf } from './cover.js';

const baseFactory = R.bosses.general_tantrum;
let OldTantrum = null;
try { OldTantrum = baseFactory(null, 0, 0, {}).constructor; } catch (e) { console.error('[age4] cannot read General Tantrum class', e); }

const K = 1 / 1.8; // design numbers are final damage; Boss.D() multiplies by AGE_DMG[4]
const DEF = {
  id: 'general_tantrum', name: 'General Tantrum', title: 'Owner of the Oil, Thrower of Hats', age: 4,
  hp: 750, poise: 9999, r: 50, mass: 300, speed: 95, armor: 0, height: 110, shadowW: 1.5, zoom: .78,
  resist: { explosion: 1.3 }, phases: [.65, .3], gap: [1.0, .8, .6], idleDist: 240, backOff: true,
  trophy: "General Tantrum's Participation Medal", defeatLine: 'General Tantrum has been honourably discharged. Into a nap.', bleed: 'sparks',
  moves: [
    { id: 'big_red_button', w: b => b.phase >= 3 && b.hpFrac <= .15 && !b.buttonDone ? 999 : 0 },
    { id: 'cannon', w: 3, min: 40 },
    { id: 'coax', w: 2.2, cd: 5 },
    { id: 'ram', w: 2.2, min: 110, cd: 5.5 },
    { id: 'parade_turn', w: b => b.phase >= 3 ? 0 : 4, max: 120, cd: 3.5 },
    { id: 'pivot_spin', w: 4, max: 140, ph: 3, cd: 3 },
    { id: 'hat_toss', w: 1.4, min: 80, cd: 9 },
    { id: 'yell', w: b => b.t - (b.lastYell || 0) > 12 ? 5 : .8, cd: 7 },
    { id: 'megaphone', w: 1.6, cd: 16, can: b => b.minions().length < 3 },
    { id: 'mortar_grid', w: 1.8, ph: 2, cd: 8 },
    { id: 'mines', w: 1.3, ph: 2, cd: 10 },
  ],
  lines: {
    intro: ['You stole my oil! You stole my soldiers\' attention! You stole my BEDTIME!'],
    hurt: ['That is INSUBORDINATION!', 'I will have you COURT-MARTIALED!', 'Stop saying "per my last message"!', 'Do NOT apologise! It makes it WORSE!'],
    hitPlayer: ['HA! Tactics!', 'That is what I call STRATEGY!', 'Somebody give me a MEDAL!', 'Mother! Did you SEE that?'],
    stagger: ['I am... regrouping!', 'Strategic... wobble...'],
    parried: ['That is NOT in the rules of engagement!'], blocked: ['Blocking is for COWARDS and SENSIBLE PEOPLE!'],
    phase2: ['THAT\'S IT! NO MORE PARADE!'], phase3: ['I AM NOT CRYING. THE TANK IS CRYING.'],
    death: ['I demand... a recount...', 'The Temper... is... tired...'],
  },
};
const YELLS = ['I have MEDALS! For things!', 'Do you know how hard it is to parallel park THIS?', 'STOP BEING POLITE AT ME!', 'I OUTRANK YOU! I outrank EVERYONE! I outrank my DENTIST!', 'This is MY parade ground! I paraded on it FIRST!'];
const HUGH_YELL = ['You seem stressed. Have you tried a deep breath?', 'I hear you. I validate you. I am going to shoot your hatch.', 'Noted, General. Forwarding your feelings to the hatch.'];

function scorch(scene, x, y, n = 4) { for (let k = 0; k < n; k++) scene.decals.push({ x: x + (rand() - .5) * 50, y: y + (rand() - .5) * 34, life: 10, fade: 3, draw(ctx) { ctx.fillStyle = 'rgba(30,20,20,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, TAU); ctx.fill(); } }); }

// ----------------------------------------------------------------------------- props
class Mine extends Entity { // shootable: popping it next to the tank hurts HIM
  constructor(x, y, b) { super({ x, y, r: 12, body: false, solid: false, autoMove: false, layer: 0, shadow: false, team: 'enemy' }); this.b = b; this.arm = 1.0; this.life = 18; this.hp = 1; this.maxHp = 1; this.isA4Mine = true; }
  update(dt, sc) {
    this.arm -= dt; this.life -= dt; if (this.life <= 0) return this.pop(sc);
    const p = sc.player; if (this.arm <= 0 && p && !p.dead && dist(p.x, p.y, this.x, this.y) < 34) this.pop(sc);
  }
  takeHit(info, sc) { if (this.dead) return null; if (info.owner?.team === 'player' || info.team === 'wild') { this.popBy = info.owner; this.pop(sc); return { hit: true, killed: false, dmg: 0 }; } return null; }
  pop(sc) {
    if (this.dead) return; this.dead = true; const b = this.b;
    G.fx('explosion', sc, this.x, this.y, { r: 50 }); G.sfx('explosion', { vol: .6 }); sc.shake(6, .2); scorch(sc, this.x, this.y, 2);
    sc.hit({ owner: this, team: 'wild', shape: 'circle', x: this.x, y: this.y, r: 50, dmg: Math.round(60 * K * (b?.dmgMult || 1.8)), poise: 80, knock: 420, kind: 'explosion', hitSet: new Set([b].filter(Boolean)), a4src: this });
    if (b && !b.dead && dist(b.x, b.y, this.x, this.y) < 50 + b.r) { b.takeHit({ owner: this, team: 'wild', dmg: 60, kind: 'explosion', poise: 0, a4raw: true, x: this.x, y: this.y }, sc); b.a4temper(30, 'mine'); sc.floatText(b.x, b.y - 140, 'OWN GOAL!', GOLD, 18, 1); }
  }
  draw(ctx, sc) {
    const blink = this.arm <= 0 && Math.sin(sc.time * 14) > 0;
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, 14, 8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#5a6a32'; ctx.beginPath(); ctx.ellipse(0, -2, 11, 6, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = blink ? '#ff2a3a' : '#7a2a2a'; ctx.beginPath(); ctx.arc(0, -4, 3, 0, TAU); ctx.fill();
  }
}
class Hat extends Entity { // boomerang hat: out and back along one line, hits on each leg
  constructor(b, a) { super({ x: b.x, y: b.y, r: 16, body: false, solid: false, autoMove: false, layer: 2, shadow: true }); this.b = b; this.a = a; this.d = 0; this.back = false; this.set = new Set(); this.z = 60; this.spin = 0; }
  update(dt, sc) {
    const b = this.b; this.spin += dt * 18;
    if (!this.back) { this.d += 520 * dt; if (this.d >= 420) { this.back = true; this.set = new Set(); } }
    else { this.d -= 560 * dt; if (this.d <= 30 || b.dead) { this.dead = true; return; } }
    this.x = b.home && this.back ? lerp(b.x, this.x0, this.d / 420) : b.x + Math.cos(this.a) * this.d; this.y = b.home && this.back ? lerp(b.y, this.y0, this.d / 420) : b.y + Math.sin(this.a) * this.d;
    if (!this.back) { this.x0 = this.x; this.y0 = this.y; }
    const res = sc.hit({ owner: b, team: 'enemy', shape: 'circle', x: this.x, y: this.y, r: 22, dmg: b.D(15 * K), poise: 60, knock: 260, kind: 'blunt', hitSet: this.set, boss: true });
    for (const h of res) if (h.target === sc.player && h.res?.hit !== false) { h.target.stagger?.(.5); b.landed(); }
  }
  draw(ctx) {
    ctx.translate(0, -this.z); ctx.rotate(this.spin); ctx.lineWidth = 3; ctx.strokeStyle = INK;
    ctx.fillStyle = '#4a5a28'; ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffc53d'; ctx.fillRect(-12, -2, 24, 4); ctx.beginPath(); ctx.arc(0, -5, 3, 0, TAU); ctx.fill();
  }
}

// ----------------------------------------------------------------------------- the boss
let Tantrum4 = null;
if (OldTantrum) Tantrum4 = class Tantrum4 extends OldTantrum {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts);
    const d = DEF; this.def = d; this.name = d.name; this.title = d.title; this.lines = d.lines;
    this.maxHp = this.hp = Math.round(d.hp * 4.8 * (opts.hpMult || 1));
    this.maxPoise = this.poise = d.poise; this.poiseRegen = 999; this.armor = 0; this.resist = { ...d.resist };
    this.phases = d.phases; this.phaseThresholds = [.65, .3];
    this.temper = 0; this.hatchT = 0; this.headPoise = 0; this.grilleT = 0; this.lastYell = 0; this.buttonDone = false;
    this.seen = { x, y }; this.trail = []; this.trailT = 0; this.nextMove = null; this.minionCap = 4; this.a4 = true;
    this.hatless = !!G.state?.flags?.mod_side_hatpicker_done;
  }
  onAdd(scene) { super.onAdd(scene); this.dressArena(scene); }
  dressArena(scene) {
    if (scene.a4paradeDressed) return; scene.a4paradeDressed = true;
    const h = this.home, R0 = Math.max(200, this.arenaR || 300), put = (k, a, f, o) => { const p = this.inArena(h.x + Math.cos(a) * R0 * f, h.y + Math.sin(a) * R0 * f, 50); if (!scene.map.walkBlocked(p.x, p.y)) spawnCover(scene, k, p.x, p.y, o); };
    put('bleachers', -Math.PI / 2, .82); put('podium', Math.PI / 2, .7);
    for (let i = 0; i < 6; i++) put(i % 2 ? 'sandbags_v' : 'sandbags', i / 6 * TAU + .5, .5 + (i % 2) * .12);
    for (let i = 0; i < 4; i++) put('flagpole', i / 4 * TAU + Math.PI / 4, .72);
    put('jeep', 0, .62); put('jeep', Math.PI, .62);
  }
  // ---- temper ----
  a4temper(n, why) {
    if (this.dying || this.inTantrum) return;
    if (n > 0 && this.phase >= 3) n *= 1.5;
    this.temper = clamp(this.temper + n, 0, 100); this.temperFlash = .3;
    if (this.temper >= 100 && !this.wantTantrum) { this.wantTantrum = true; }
  }
  capTemper(k, n, cd) { const T = this.tcd || (this.tcd = {}); if ((T[k] || 0) > this.t) return; T[k] = this.t + cd; this.a4temper(n, k); }
  landed() { this.hitThisMove = true; this.a4temper(-8); }
  afterHit(res) { for (const h of res) if (h.target === this.scene?.player && h.res?.hit !== false && !h.res?.blocked) this.landed(); return super.afterHit(res); }
  moveEnded() {
    const was = this.lastMove; super.moveEnded();
    const p = this.target;
    if (was && !['yell', 'megaphone', 'big_red_button', 'tantrum'].includes(was) && !this.hitThisMove && p && dist(p.x, p.y, this.x, this.y) < 700) this.a4temper(6, 'dodge');
    this.hitThisMove = false; this.a4crush = false; this.lockTur = false; this.aiming = 0; this.a4tell = null;
  }
  onAbort() { super.onAbort?.(); this.a4crush = false; this.a4tell = null; this.lockTur = false; }
  pickMove() {
    if (this.wantTantrum) { this.wantTantrum = false; return { id: 'tantrum', cd: 0 }; }
    if (this.nextMove) { const id = this.nextMove; this.nextMove = null; return { id, cd: 3 }; }
    return super.pickMove();
  }
  // ---- per-frame ----
  passive(dt, sc) {
    const p = this.target;
    // turret: slow in P1, faster in P2, wild in P3
    const rate = this.phase === 1 ? 1.1 : this.phase === 2 ? 1.5 : 2.4;
    if (p && !this.lockTur) {
      let a = angleTo(this.x, this.y, p.x, p.y); if (this.phase >= 3) a = angleTo(this.x, this.y, this.seen.x, this.seen.y) + Math.sin(this.t * 2.3) * .25;
      this.turA += clamp(angleDiff(this.turA, a), -rate * dt, rate * dt);
    }
    if (p) { // "last seen": Hugh snug behind cover and not aiming is hidden from his targeting
      const hidden = p.snugCover && !p.aiming;
      if (!hidden) { this.seen.x = p.x; this.seen.y = p.y; }
      this.trailT -= dt; if (this.trailT <= 0) { this.trailT = .5; this.trail.push({ x: p.x, y: p.y }); if (this.trail.length > 8) this.trail.shift(); }
    }
    if (this.hatchT > 0) { this.hatchT -= dt; if (this.hatchT <= 0) this.headPoise = 0; }
    if (this.grilleT > 0) this.grilleT -= dt;
    if (this.temperFlash > 0) this.temperFlash -= dt;
    this.damageSmoke(dt, 0, -50, 'rgba(40,36,40,.6)');
    if (Math.hypot(this.vx, this.vy) > 30 && rand() < dt * 10) { const f = this.face; for (const s of [-1, 1]) sc.decals.push({ x: this.x - Math.sin(f) * 30 * s, y: this.y + Math.cos(f) * 30 * s, life: 6, fade: 2, draw: (ctx) => { ctx.rotate(f); ctx.fillStyle = 'rgba(30,25,30,.25)'; ctx.fillRect(-6, -5, 12, 10); } }); }
    if (this.phase >= 3 && rand() < dt * 6) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y - 20, z: 40, vx: 0, vy: -50, life: .6, max: .6, size: 10, color: rand() < .5 ? '#ffb02e' : '#ff5a2a', grow: 1, top: true });
    if (this.hatchT > 0 && rand() < dt * 3) sc.particles.push({ draw: puffDraw, x: this.x - 14, y: this.y, z: 140, vx: -30, vy: 0, vz: 40, gz: 1, life: .7, max: .7, size: 8, color: 'rgba(255,255,255,.7)', grow: 1, top: true });
  }
  idle(dt) {
    const p = this.target; if (!p) return;
    if (this.phase >= 3) { const a = angleTo(this.x, this.y, p.x, p.y); this.face += clamp(angleDiff(this.face, a), -1.2 * dt, 1.2 * dt); this.setPose('idle'); return; }
    // keep the armoured front toward Hugh while orbiting at range
    const a0 = angleTo(p.x, p.y, this.x, this.y) + .5, w = this.inArena(p.x + Math.cos(a0) * 250, p.y + Math.sin(a0) * 250, 80);
    const want = dist(this.x, this.y, w.x, w.y) > 50 ? angleTo(this.x, this.y, w.x, w.y) : angleTo(this.x, this.y, p.x, p.y);
    this.face += clamp(angleDiff(this.face, want), -1.6 * dt, 1.6 * dt);
    if (dist(this.x, this.y, w.x, w.y) > 50) this.drive(Math.cos(this.face), Math.sin(this.face), 80, dt, 3);
    this.setPose('drive');
  }
  // ---- damage model: facing armour, grille, hatch/head ----
  onBeforeHit(info, scene) {
    if (!info || this.dying) return null;
    if (info.a4raw) return null;
    const pl = scene?.player, pr = info.projectile;
    const sx = pr?._a4 ? pr._a4.ox : pr ? pr.x - Math.cos(pr.angle) * 40 : info.owner?.x ?? info.x ?? this.x, sy = pr?._a4 ? pr._a4.oy : pr ? pr.y - Math.sin(pr.angle) * 40 : info.owner?.y ?? info.y ?? this.y;
    const rel = Math.abs(angleDiff(this.face, angleTo(this.x, this.y, sx, sy)));
    const fromPlayer = info.owner?.team === 'player' || info.team === 'player';
    let m = 1, tag = null;
    if (info.a4src?.isCover) { m = 3; this.a4temper(30, 'jeep'); tag = ['JEEP\'D!', GOLD]; }
    else if (this.hatchT > 0 && fromPlayer && info.kind !== 'explosion') { // head shot
      m = 2.2; this.capTemper('head', 8, .5); this.headPoise += info.poise ?? info.dmg ?? 10; tag = ['HEAD!', '#ffffff'];
      if (this.headPoise >= 60 && !this.staggerT && this.co && this.lastMove !== 'tantrum') { this.headPoise = 0; this.abort(); this.exhaust(1.4, pick(['OW! My HEAD!', 'Not the FACE! I have a PORTRAIT next week!'])); this.hatchT = Math.max(this.hatchT, 1.4); }
    } else if (rel < deg(60)) { m = .5; if (fromPlayer && rand() < .25) tag = ['CLANG', '#c8c0d8']; }
    else if (rel > deg(125)) { m = this.grilleT > 0 ? 2.6 : 2; if (fromPlayer) { this.capTemper('grille', 6, 1); tag = ['GRILLE!', ORANGE]; } }
    else m = .85;
    if (this.a4exposedT > 0 && fromPlayer) m *= 1.2;
    info.dmg = (info.dmg || 0) * m; info.poise = 0;
    if (tag && scene && (this.tagCd || 0) < this.t) { this.tagCd = this.t + .35; scene.floatText(this.x + (rand() - .5) * 40, this.y - 120, tag[0], tag[1], 15, .7); }
    // megaphone: hits during the call knock it away
    if (this.megaT > 0 && fromPlayer) { this.megaHits = (this.megaHits || 0) + 1; }
    return null;
  }
  // ---- intro ----
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { pop: 0 };
    yield { t: .8, each: (dt, k) => { this.vis = { pop: k }; } };
    this.say(this.lines.intro[0], 3.2); this.vis = { pop: 1, megaphone: 1 };
    yield 2.6; hughBark('Could we talk about this?', 1); this.say('NO! I WOULD LIKE TO SHOOT ABOUT IT!', 2.2);
    yield 2.0; G.sfx('roar'); this.scene.shake(6, .4); this.vis = {}; yield .3;
    this.invuln = 0; this.noStagger = false;
  }
  // ---- moves ----
  *m_cannon() {
    const n = this.phase >= 2 && rand() < .45 ? 2 : 1, tell = this.phase === 1 ? .9 : .75;
    for (let i = 0; i < n; i++) {
      const p = this.target; if (!p) return;
      this.aiming = tell; this.tele(tell, 'aim', ORANGE); this.say('FIRE!', tell + .2);
      const sc = this.scene;
      this.a4tell = { live: true, range: 140 + this.r + 40, at: sc.time + tell, lenient: .12, x: this.x, y: this.y, onCheck: () => this.barrelStuffed() };
      yield { t: tell, each: dt => { this.aiming -= dt; const T = this.a4tell; if (T) { T.x = this.x + Math.cos(this.turA) * 90; T.y = this.y + Math.sin(this.turA) * 90; } } };
      if (this.a4tell) this.a4tell.live = false; this.a4tell = null;
      this.lockTur = true; const a = this.turA, mx = this.x + Math.cos(a) * 100, my = this.y - 8 + Math.sin(a) * 100;
      G.sfx('gunshot_heavy'); sc.shake(9, .25); G.fx('muzzle', sc, mx, my - 20, { angle: a }); this.vis = { recoil: 1 };
      this.vx -= Math.cos(a) * 120; this.vy -= Math.sin(a) * 120;
      const tx = this.phase >= 3 ? this.seen.x : p.x, ty = this.phase >= 3 ? this.seen.y : p.y, L = clamp(dist(mx, my, tx, ty), 80, 700);
      const self = this;
      this.shoot({ x: mx, y: my, angle: a, speed: 900, dmg: 10 * K, poise: 20, kind: 'explosion', r: 9, life: L / 900, color: '#ffb02e', width: 8,
        onExpire(scene2) { self.shellBoom(this.x, this.y); } });
      yield .6; this.lockTur = false; yield .6;
    }
  }
  shellBoom(x, y) {
    const sc = this.scene; G.fx('explosion', sc, x, y, { r: 80 }); G.sfx('explosion'); sc.shake(10, .3); this.ring(x, y, 80, '#ffd27a', .35); scorch(sc, x, y, 5);
    this.hitCircle(x, y, 80, 70 * K, { kind: 'explosion', knock: 480, poise: 140, extra: { a4destroyCover: true } });
  }
  barrelStuffed() {
    const sc = this.scene; this.abort(); this.a4tell = null;
    hughBark('Pardon me, there\'s something in your cannon. It\'s a cone. I put it there.', 1);
    this.vis = { cone: 1 }; this.coneT = 4;
    this.later(.45, () => {
      this.boom(this.x + Math.cos(this.turA) * 60, this.y - 40 + Math.sin(this.turA) * 60, 70); sc.shake(16, .5); G.hitstop(.1);
      this.riposteT = 0; this.takeHit({ owner: sc.player, team: 'player', dmg: 300, kind: 'blunt', poise: 0, a4raw: true }, sc);
      sc.floatText(this.x, this.y - 150, 'BARREL STUFF!', GOLD, 24, 1.4);
      if (!this.dying) { this.exhaust(4, 'MY CANNON! Who puts a CONE in a CANNON?!'); this.hatchT = 4; }
    });
    this.a4temper(6, 'check');
  }
  *m_coax() {
    const p = this.target; if (!p) return; const base = this.angP(), arc = deg(90), dirS = rand() < .5 ? 1 : -1;
    this.lockTur = true; this.turA = base - arc / 2 * dirS; this.warnCone(this.x, this.y, base, arc, 520, .6); this.tele(.6, 'mg', ORANGE);
    this.say(pick(['SUPPRESSING FIRE! I am VERY suppressed!', 'Rat-a-tat! RAT-A-TAT!', 'EAT LEAD! It is VERY nutritious!']), 1.4);
    yield .6; let f = 0;
    yield { t: 3.0, each: (dt, k) => { this.turA = base + (k - .5) * arc * dirS; f -= dt; if (f <= 0) { f = .1; this.shoot({ x: this.x + Math.cos(this.turA) * 44, y: this.y - 6 + Math.sin(this.turA) * 44, angle: this.turA + (rand() - .5) * .05, speed: 650, dmg: 12 * K, poise: 10, kind: 'bullet', r: 4, color: '#ffe066', width: 4, life: 1.2 }); G.sfx('gunshot', { vol: .22 }); } } };
    this.lockTur = false; this.grilleT = 1.6; this.say('*hissss*', .8);
    yield 1.0;
  }
  *m_ram(speed = 420, chained = false) {
    const p = this.target; if (!p) return;
    this.tele(.8, 'rev'); this.grilleT = 1.6; G.sfx('whistle', { vol: .4, pitch: .6 }); this.say(chained ? 'AGAIN! AGAIN!' : pick(['FULL SPEED AHEAD! And left a bit!', 'PARADE! MARCH!', 'MAKE WAY FOR THE GENERAL!']), 1.2);
    yield { t: .8, each: dt => { const a = this.angP(); this.face += clamp(angleDiff(this.face, a), -3 * dt, 3 * dt); this.vx = (rand() - .5) * 40; if (rand() < dt * 20) G.fx('dust', this.scene, this.x - Math.cos(this.face) * 60, this.y - Math.sin(this.face) * 60, { n: 2 }); } };
    const a = this.face, L = 600; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 56, .3); yield .3;
    const set = new Set(); this.hitWall = null; this.onWall = () => { this.hitWall = 'wall'; }; this.a4crush = true;
    this.a4hitSteel = c => { if (!this.hitWall) { this.hitWall = c.ckind || 'steel'; c.damage?.(40, 'explosion', this.scene, {}); } };
    yield { t: L / speed, until: () => this.hitWall, each: () => { this.vx = Math.cos(a) * speed; this.vy = Math.sin(a) * speed; this.hitCircle(this.x + Math.cos(a) * 40, this.y + Math.sin(a) * 40, 52, 55 * K, { knock: 640, set, unblockable: true, poise: 120 }); } };
    this.onWall = null; this.a4crush = false; this.a4hitSteel = null; this.vx *= .1; this.vy *= .1;
    if (this.hitWall) {
      this.scene.shake(14, .4); G.sfx('hit_heavy');
      const line = this.hitWall === 'flagpole' ? 'WHO PUT A FLAG THERE?! ...I did. I LOVE flags.' : this.hitWall === 'bleachers' ? 'SORRY, MEN! Keep cheering!' : 'WHO PUT THAT THERE?! I want its NAME!';
      this.exhaust(2.0, line); this.hatchT = 2.0; this.a4temper(6);
    } else if (this.phase >= 3 && !chained) { yield .2; yield* this.m_ram(520, true); }
    else { this.say('Where did he GO?', 1.2); yield 1.5; }
  }
  *m_parade_turn() {
    this.tele(.5, 'rev'); this.say('ABOUT... FACE!', .9); G.sfx('whistle', { vol: .3, pitch: 1.4 }); this.warnCircle(this.x, this.y, 130, .5); yield .5;
    const set = new Set(), f0 = this.face, t0 = this.turA; G.sfx('swing_heavy');
    yield { t: 1.2, each: (dt, k) => { this.face = f0 + k * TAU; this.turA = t0 - k * TAU; this.hitCircle(this.x, this.y, 130, 30 * K, { knock: 500, set }); } };
    G.fx('dust', this.scene, this.x, this.y, { n: 20 }); this.say('...dizzy.', .8); yield .8;
  }
  *m_pivot_spin() {
    this.tele(.6, 'rev'); G.sfx('hit_heavy', { vol: .3 }); yield .6; const p = this.target; if (!p) return;
    const want = angleTo(this.x, this.y, p.x, p.y);
    yield { t: 1.4, until: () => Math.abs(angleDiff(this.face, want)) < .1, each: dt => { this.face += clamp(angleDiff(this.face, want), -1.2 * dt, 1.2 * dt); } };
    yield .2;
  }
  *m_hat_toss() {
    if (this.hatless) {
      this.say('Where\'s my... Hatpicker? HATPICKER?', 1.6); this.hatchT = 1.8; yield .6; hughBark('He\'s on a well-deserved break!', 1); yield 1.2; return;
    }
    for (let i = 0; i < 2; i++) {
      this.tele(.6, 'throw', YELLOW); this.vis = { pop: 1.2 }; this.hatchT = Math.max(this.hatchT, .8); this.say(i ? 'AND STAY... thrown!' : 'HAT! ATTACK!', .8);
      yield .6; const a = this.angP(); this.scene.add(new Hat(this, a)); G.sfx('swing'); yield .9;
    }
    this.vis = {}; this.later(1.2, () => this.say('HATPICKER! My HAT!', 1.2));
  }
  *m_yell() {
    this.lastYell = this.t; const T = this.phase >= 3 ? 3.5 : 2.5;
    this.hatchT = T; this.vis = { pop: 1.25, megaphone: this.phase < 3 ? 1 : 0 };
    this.say(this.phase >= 3 ? pick(['*sob* I HAD A PARADE PLANNED!', 'NOBODY EVER LETS ME WIN! *sniff*']) : pick(YELLS), T);
    this.later(.6, () => hughBark(pick(HUGH_YELL), 3));
    yield T; this.vis = {};
  }
  *m_megaphone() {
    this.tele(1.2, 'radio', YELLOW); this.vis = { pop: 1.2, megaphone: 1 }; this.say('MEN! ASSIST ME!', 1.4); this.hatchT = 1.2;
    this.megaT = 1.2; this.megaHits = 0;
    yield { t: 1.2, each: dt => { this.megaT -= dt; } };
    this.megaT = 0; this.vis = {};
    if (this.megaHits >= 2) { this.a4temper(20); this.say('MY MEGAPHONE! I can\'t SHOUT without my MEGAPHONE!', 1.8); this.scene.floatText(this.x, this.y - 150, 'MEGAPHONE DOWN!', GOLD, 18, 1.2); yield .6; return; }
    const ids = this.phase >= 2 && rand() < .5 ? ['drone', 'drone'] : [R.enemies.rifleman ? 'rifleman' : 'cop', 'cop'];
    for (let i = 0; i < 2; i++) { const a = rand() * TAU, p = this.randomArenaPoint(this.arenaR * .7, this.arenaR - 50); this.summon(ids[i], p.x, p.y); }
    yield .5;
  }
  *m_mortar_grid() {
    const p = this.target; if (!p) return; this.tele(1.0, 'radio', RED); this.vis = { pop: 1, radio: 1 }; this.say('ARTILLERY! Mother, send the ARTILLERY!', 1.2);
    yield 1.0; const gap = 130, cx = p.x, cy = p.y;
    for (let r = 0; r < 3; r++) {
      const safe = Math.floor(rand() * 3);
      for (let c = 0; c < 3; c++) {
        if (c === safe) continue;
        const pt = this.inArena(cx + (c - 1) * gap, cy + (r - 1) * gap, 30), delay = 1.0 + r * .4;
        this.warnCircle(pt.x, pt.y, 70, delay, { red: true });
        this.later(delay, () => { this.shellBoom2(pt.x, pt.y, 70, 50); });
      }
    }
    this.vis = {}; yield 1.5;
  }
  shellBoom2(x, y, r, dmg) { const sc = this.scene; G.fx('explosion', sc, x, y, { r }); G.sfx('explosion', { vol: .5 }); sc.shake(6, .2); scorch(sc, x, y, 2); this.hitCircle(x, y, r, dmg * K, { kind: 'explosion', knock: 400, poise: 60 }); }
  *m_mines() {
    this.tele(.4, 'drive'); this.say(pick(['MINES! Mine mine mine! All MINE!', 'Deploying explosive OPINIONS!']), 1.4);
    const a = this.face; let n = 0;
    yield { t: 1.2, each: (dt, k) => { this.drive(-Math.cos(a), -Math.sin(a), 120, dt, 5); if (k > n / 3 && n < 3) { n++; this.scene.add(new Mine(this.x - Math.cos(a) * 70 + (rand() - .5) * 40, this.y - Math.sin(a) * 70 + (rand() - .5) * 40, this)); G.sfx('ui_click'); } } };
    yield .3;
  }
  *m_tantrum() {
    const sc = this.scene; this.inTantrum = true; this.noStagger = true; this.hatchT = 0;
    G.slowmo(.7, .4); this.say('THAT\'S IT! I\'M GOING TO COUNT TO THREE! ONE!', 2.2); this.tele(2.0, 'roar', RED); this.redT = 2;
    hughBark('Warning: a man is about to have feelings.', 1); this.vis = { pop: 1, red: 1 };
    yield { t: 2.0, each: () => { if (rand() < .3) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 80, y: this.y, z: 60, vx: 0, vy: -90, life: .6, max: .6, size: 10, color: 'rgba(255,255,255,.8)', grow: 1, top: true }); } };
    this.vis = { pop: .4, red: 1 }; this.lockTur = true; let f = 0; const t0 = this.turA, dirS = rand() < .5 ? 1 : -1;
    const marks = this.trail.slice(-3);
    marks.forEach((m, i) => { const pt = this.inArena(m.x, m.y, 30); this.warnCircle(pt.x, pt.y, 70, 1.0 + i * .5, { red: true }); this.later(1.0 + i * .5, () => this.shellBoom2(pt.x, pt.y, 70, 50)); });
    yield { t: 3.0, each: (dt, k) => {
      this.turA = t0 + k * TAU * 2 * dirS; f -= dt;
      const ph = (k * 2) % 1, gap = (ph > .2 && ph < .27) || (ph > .7 && ph < .77); // two readable gaps per turn
      if (f <= 0 && !gap) { f = .05; this.shoot({ x: this.x + Math.cos(this.turA) * 44, y: this.y - 6 + Math.sin(this.turA) * 44, angle: this.turA, speed: 520, dmg: 12 * K, poise: 10, kind: 'bullet', r: 4, color: '#ff8a5a', width: 4, life: 1.2 }); if (rand() < .4) G.sfx('gunshot', { vol: .18 }); }
    } };
    this.lockTur = false; this.inTantrum = false; this.temper = 0; this.noStagger = false;
    this.vis = { pop: 1.3, flop: 1 }; this.exhaust(5, 'I\'m not tired. The TANK is tired.'); this.hatchT = 5;
    this.later(1.4, () => hughBark('You\'re both doing great.', 1));
    this.nextMove = 'ram';
  }
  *m_big_red_button() {
    this.buttonDone = true; const sc = this.scene; this.noStagger = true;
    this.say('You leave me NO CHOICE! THE BIG! RED! BUTTON!', 2.0); this.vis = { pop: 1.3, button: 1 }; this.hatchT = 2; this.tele(1.6, 'radio', RED);
    yield 1.6; G.sfx('break'); G.hitstop(.1); this.vis = { pop: 1.3, button: 2 };
    sc.a4redFlash = 2.0; G.slowmo(.2, .6); yield 2.0;
    G.sfx('ui_click'); this.say('...', 1.0); yield 1.0; this.say('...It was a gift.', 2.0); this.noStagger = false;
    this.exhaust(6, null); this.hatchT = 6; this.later(1.5, () => hughBark('It is a very nice button, General.', 1));
  }
  *onPhase(n) {
    const sc = this.scene;
    if (n === 2) {
      yield { t: 1.0, each: dt => this.drive(-Math.cos(this.face), -Math.sin(this.face), 140, dt, 5) };
      const bags = coversOf(sc).filter(c => !c.dead && /sandbags/.test(c.ckind) && dist(c.x, c.y, this.home.x, this.home.y) < this.arenaR + 40).slice(0, 2);
      for (const c of bags) { G.fx('explosion', sc, c.x, c.y, { r: 50 }); c.destroy(sc); }
      for (const c of coversOf(sc)) if (!c.dead && c.K?.fuel && c.hp < c.maxHp) c.burnT = Math.max(c.burnT || 0, 2);
      this.pushWave(220, 520); yield 1.0;
    } else {
      yield { t: 1.6, each: () => { if (rand() < .25) this.boom(this.x + (rand() - .5) * 90, this.y - rand() * 40, 26); } };
      this.say('*sniff* I AM NOT CRYING.', 1.6); this.pushWave(200, 480); yield 1.2;
    }
  }
  *deathSeq() {
    this.setPose('dying'); this.vis = { pop: 1.3, flop: 1 };
    for (let i = 0; i < 6; i++) { this.boom(this.x + (rand() - .5) * 90, this.y - rand() * 60, 34); yield .3; }
    this.say('I... I just wanted somebody to fight.', 3); yield 1.6;
    this.setPose('dead'); yield .8;
  }
  // ---- art: the old tank, plus hatch, grille glow, cone, temper bar ----
  drawBoss(ctx, t) {
    const v = { ...(this.vis || {}) }; if (v.pop == null) v.pop = this.hatchT > 0 ? 1.25 : .5;
    ctx.save(); this.drawTank(ctx, t, v); ctx.restore();
    ctx.save(); ctx.scale(1.25, 1.25);
    // engine grille at the rear
    ctx.save(); ctx.translate(0, -16); ctx.rotate(this.face);
    const glow = this.grilleT > 0 ? .6 + .4 * Math.sin(t * 20) : .15;
    ctx.fillStyle = `rgba(255,140,40,${glow})`; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.roundRect(-66, -18, 10, 36, 3); ctx.fill(); ctx.stroke();
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-66, i * 10); ctx.lineTo(-56, i * 10); ctx.stroke(); }
    ctx.restore();
    // traffic cone in the barrel
    if (this.coneT > 0) { this.coneT -= 1 / 60; ctx.save(); ctx.translate(0, -30); ctx.rotate(this.turA); ctx.translate(100, 0); ctx.fillStyle = '#ff8a2a'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(14, -10); ctx.lineTo(14, 10); ctx.lineTo(-4, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(6, -6, 3, 12); ctx.restore(); }
    if (this.vis?.button) { ctx.fillStyle = '#e0364c'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(26, -64, 9, this.vis.button === 2 ? 3 : 6, 0, 0, TAU); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    // temper meter over the tank
    const w = 120, y = -this.height - 70;
    ctx.fillStyle = INK; ctx.fillRect(-w / 2 - 3, y - 3, w + 6, 12);
    ctx.fillStyle = this.temper >= 100 || this.inTantrum ? (Math.sin(t * 20) > 0 ? '#fff' : RED) : '#e0364c'; ctx.fillRect(-w / 2, y, w * this.temper / 100, 6);
    text(ctx, this.inTantrum ? 'TANTRUM!' : this.hatchT > 0 ? 'HATCH OPEN!' : 'TEMPER', 0, y - 10, this.hatchT > 0 ? 13 : 11, this.hatchT > 0 ? '#fff' : '#ffb0b8', 'display');
  }
};

if (Tantrum4) R.bosses.general_tantrum = (scene, x, y, opts = {}) => (G.state?.age === 4 || scene?.regionId === 'metroburg') && scene ? new Tantrum4(scene, x, y, opts) : baseFactory(scene, x, y, opts);

// a red flash over the whole screen for the Big Red Button
R.systems.push({ id: 'a4_boss', drawScreen(ctx, scene) { if (!scene.a4redFlash || scene.a4redFlash <= 0) return; scene.a4redFlash -= 1 / 60; ctx.save(); ctx.globalAlpha = .25 + .2 * Math.sin(scene.time * 30); ctx.fillStyle = '#ff2a3a'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore(); } });
export { Tantrum4 };
