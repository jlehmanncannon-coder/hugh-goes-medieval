// THE IRON MATRON, Terror of the 4:15. Age 3.
// Phase 1: a runaway armoured locomotive on a looping track; the conductor matriarch fires a gatling from the roof.
// Phase 2: the boiler overheats, she uncouples the cars (they vent steam) and charges directly.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, RED, ORANGE, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const C = { iron: '#4a5262', ironL: '#6a7488', ironD: '#2e3440', brass: '#e0a838', red: '#c8304a', redD: '#8a1a30', coal: '#2a2630', skirt: '#8a94a8', dress: '#3a2a5a', skin: '#f0c0a0', hair: '#c8c8d8', rail: '#8a8a9a', sleeper: '#6a4a30' };

const DEF = {
  id: 'iron_matron', name: 'The Iron Matron', title: 'Terror of the 4:15, Never Once Late', age: 3,
  hp: 760, poise: 160, r: 46, mass: 400, speed: 80, armor: .2, height: 120, shadowW: 1.4,
  resist: { bullet: .8, pierce: .7, fire: .5 }, phases: [.5], gap: [.7, .5], trophy: "The Matron's Pocket Watch (exactly on time)",
  defeatLine: 'The Iron Matron has reached her final stop.', bleed: 'sparks',
  moves: [
    { id: 'loop_run', w: 4, maxPh: 1 },
    { id: 'station_stop', w: b => b.loops >= 2 ? 30 : .3, maxPh: 1 },
    { id: 'shortcut', w: 2, maxPh: 1, cd: 6 },
    { id: 'gatling_sweep', w: 2, cd: 4 },
    { id: 'coal_lob', w: 2, cd: 5 },
    { id: 'bull_charge', w: 4, ph: 2, cd: 1.5 },
    { id: 'boiler_burst', w: b => b.heat > .6 ? 8 : 1, ph: 2, cd: 8 },
    { id: 'steam_vents', w: 2, ph: 2, cd: 6 },
    { id: 'donut', w: 1.5, ph: 2, cd: 8 },
  ],
  lines: {
    intro: ['TICKETS, PLEASE. ...No ticket? Then you are TRESPASSING ON MY RAILWAY.'],
    hurt: ['You scratched the livery!', 'That is MAHOGANY trim!', 'Do not apologise to my locomotive. She does not accept it.', 'A robot? On MY line? Unionised, are we?'],
    hitPlayer: ['Mind the gap, dear.', 'The 4:15 waits for NO ONE.', 'Delays are for the WEAK.'],
    stagger: ['Points failure! POINTS FAILURE!', 'Leaves on the line! LEAVES!'],
    parried: ['Insolent ironmongery!'],
    blocked: ['Stand behind the yellow line, dear.'],
    phase2: ['That is IT. We are running EXPRESS.', 'Uncouple the carriages! Nobody is getting off but YOU!'],
    death: ['This train... is terminating...', 'Tell the passengers... we were... on time...'],
  },
};

class IronMatron extends Boss {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts, DEF);
    this.vis = {}; this.loops = 0; this.trackV = 0; this.dir = 1; this.onTrack = true; this.trail = []; this.gunA = 0; this.heat = 0; this.bubbleY = 160; this.minionCap = 0;
    this.solid = false; this.contactSet = new Set(); this.contactT = 0;
  }
  onAdd(scene) {
    super.onAdd(scene);
    this.rx = clamp(this.arenaRX - 80, 160, 380); this.ry = clamp(this.arenaRY - 80, 130, 320);
    this.th = Math.PI / 2; this.placeOnTrack();
    this.trackEnt = scene.add(new Track(this)); this.cars = [];
    for (let i = 1; i <= 2; i++) this.cars.push(scene.add(new Car(this, i)));
    for (let i = 0; i < 260; i++) { const th = this.th - i * 3 / ((this.rx + this.ry) / 2) * this.dir; this.trail.push({ x: this.home.x + Math.cos(th) * this.rx, y: this.home.y + Math.sin(th) * this.ry }); }
  }
  trackPos(th) { return { x: this.home.x + Math.cos(th) * this.rx, y: this.home.y + Math.sin(th) * this.ry }; }
  placeOnTrack() { const p = this.trackPos(this.th); this.x = p.x; this.y = p.y; const tx = -Math.sin(this.th) * this.rx * this.dir, ty = Math.cos(this.th) * this.ry * this.dir; this.face = Math.atan2(ty, tx); this.vx = this.vy = 0; }
  advance(dt) { const ds = Math.hypot(this.rx * Math.sin(this.th), this.ry * Math.cos(this.th)) || 1; this.th += this.dir * this.trackV * dt / ds; this.placeOnTrack(); }
  moveEnded() { super.moveEnded(); this.vis = {}; this.vuln = false; this.onWall = null; }
  onAbort() { this.vis = {}; this.vuln = false; this.onWall = null; this.aiming = 0; }
  onBeforeHit(info) { if (this.vuln && info.dmg) info.dmg *= 1.3; return null; }
  passive(dt, sc) {
    // trail for the carriages
    const last = this.trail[0]; if (!last || dist(last.x, last.y, this.x, this.y) > 3) { this.trail.unshift({ x: this.x, y: this.y }); if (this.trail.length > 400) this.trail.pop(); }
    if (this.onTrack && !this.co && this.phase === 1 && !this.dying) { this.trackV = lerp(this.trackV, 110, 1 - Math.exp(-dt * 2)); this.advance(dt); }
    if (this.onTrack && this.co && this.phase === 1 && this.ride) this.advance(dt);
    // gun turret tracks the player
    const p = this.target; if (p && !this.lockGun) { const a = angleTo(this.x, this.y - 60, p.x, p.y); this.gunA += clamp(angleDiff(this.gunA, a), -3 * dt, 3 * dt); }
    // contact damage when moving
    const spd = this.onTrack ? this.trackV : Math.hypot(this.vx, this.vy);
    this.contactT -= dt; if (this.contactT <= 0) { this.contactT = .7; this.contactSet = new Set(); }
    if (spd > 70 && !this.dying) { const f = this.face; this.hitCircle(this.x + Math.cos(f) * 30, this.y + Math.sin(f) * 30, 40, spd > 250 ? 24 : 12, { knock: 520 + spd, unblockable: true, set: this.contactSet, kind: 'blunt', poise: 50 }); }
    // smoke stack
    if (!this.dying && rand() < dt * (8 + spd / 30)) { const f = this.face; sc.particles.push({ draw: puffDraw, x: this.x + Math.cos(f) * 34, y: this.y + Math.sin(f) * 34, z: 70, vx: -Math.cos(f) * spd * .3, vy: -Math.sin(f) * spd * .3 - 20, vz: 40, gz: 1, life: 1.3, max: 1.3, size: 14 + rand() * 10, color: this.phase > 1 ? 'rgba(240,240,250,.6)' : 'rgba(50,46,56,.55)', grow: 1, drag: 1, top: true }); }
    if (this.phase > 1 && !this.dying) { this.heat = Math.min(1, this.heat + dt * .06); if (rand() < dt * 6 * this.heat) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y, z: 30, vx: (rand() - .5) * 80, vy: -20, vz: 80, gz: 1, life: .8, max: .8, size: 12, color: 'rgba(250,250,255,.6)', grow: 1, top: true }); }
    this.damageSmoke(dt, 0, -40, 'rgba(40,36,44,.6)');
  }
  idle(dt) {
    if (this.phase === 1) return; // passive keeps her rolling
    const p = this.target; if (!p) return;
    const a = angleTo(this.x, this.y, p.x, p.y); this.face += clamp(angleDiff(this.face, a), -1.6 * dt, 1.6 * dt);
    if (this.distP() > 160) this.drive(Math.cos(this.face), Math.sin(this.face), 70, dt, 3);
    this.setPose('idle');
  }
  *approach() { yield .3; this.recoverT = 0; }
  // gatling burst (aimed, with a sight line telegraph)
  *burst(n = 6, wind = .5) {
    this.aiming = wind; this.tele(wind, null, ORANGE); yield { t: wind, each: dt => { this.aiming -= dt; } };
    G.sfx('gunshot');
    for (let i = 0; i < n; i++) {
      const a = this.gunA + (rand() - .5) * .12, gx = this.x + Math.cos(a) * 20, gy = this.y - 4 + Math.sin(a) * 20;
      this.shoot({ x: gx, y: gy, angle: a, speed: 540, dmg: 7, kind: 'bullet', r: 4, color: '#ffe066', width: 4, life: 1.6 }); G.sfx('gunshot', { vol: .3 }); this.vis.recoil = 1;
      yield .08;
    }
    this.vis.recoil = 0;
  }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.ride = true; this.trackV = 0;
    this.say(this.lines.intro[0], 3.6); G.sfx('whistle'); this.vis = { whistle: 1 };
    yield { t: 2.6, each: (dt, k) => { this.trackV = 60 + k * 120; } };
    this.vis = {}; this.ride = false; this.invuln = 0; this.noStagger = false;
  }
  // ---------------- PHASE 1 ----------------
  *m_loop_run() {
    this.loops++; this.ride = true; this.setPose('run'); G.sfx('whistle', { vol: .5 });
    const T = 3.5 + rand() * 2, top = 300 + rand() * 50; let shoot = 1.0, rev = rand() < .4 ? 1.2 + rand() * 1.5 : 99, glowT = 0;
    let el = 0;
    while (el < T) {
      const dt = 1 / 60; el += dt;
      this.trackV = lerp(this.trackV, top, 1 - Math.exp(-dt * 1.5));
      if (el > rev) { // reverse! telegraph then flip
        rev = 99; this.say(rand() < .5 ? 'REVERSE!' : 'Wrong way! I meant to do that!', 1.2); G.sfx('whistle');
        this.vis.reverse = 1; this.trackEnt.warnBack = .9;
        yield { t: .9, each: (d) => { this.trackV = lerp(this.trackV, 0, 1 - Math.exp(-d * 4)); } };
        this.dir *= -1; this.trackV = 60; this.vis.reverse = 0; continue;
      }
      shoot -= dt; if (shoot <= 0) { shoot = 1.4; yield* this.burst(5, .45); el += .85; continue; }
      yield dt;
    }
    this.ride = false;
  }
  *m_station_stop() {
    this.loops = 0; this.ride = true; this.setPose('brake'); G.sfx('block');
    yield { t: 1.0, each: (dt, k) => { this.trackV = lerp(this.trackV, 0, 1 - Math.exp(-dt * 4)); if (rand() < .6) G.fx('sparks', this.scene, this.x, this.y, { n: 2 }); } };
    this.trackV = 0; this.ride = false; this.vuln = true; this.setPose('station');
    this.say(rand() < .5 ? 'STATION STOP. Ten seconds. Do NOT dawdle.' : 'This is Smogport Central. Change here for VIOLENCE.', 2.4);
    yield { t: 2.4, each: () => { this.vis = { fan: 1 }; } };
    // whistle blast pushes clingers off
    this.tele(.6, 'whistle'); this.vis = { whistle: 1 }; this.warnCircle(this.x, this.y, 170, .6); yield .6;
    G.sfx('whistle'); this.pushWave(170, 560, 8); this.vuln = false;
    yield .3;
  }
  *m_shortcut() {
    const sx = this.x, sy = this.y, ex = this.home.x * 2 - sx, ey = this.home.y * 2 - sy;
    this.ride = true; this.trackEnt.cross = { x: sx, y: sy, x2: ex, y2: ey, t: 1.2 };
    this.warnLine(sx, sy, ex, ey, 50, 1.1, { red: true }); this.teleRed(1.1, 'brake');
    this.say(rand() < .5 ? 'Taking the SHORTCUT!' : 'Express service! No stops!', 1.2);
    yield { t: 1.1, each: (dt) => { this.trackV = lerp(this.trackV, 0, 1 - Math.exp(-dt * 6)); } };
    this.ride = false; this.onTrack = false; this.face = angleTo(sx, sy, ex, ey); G.sfx('whistle');
    const L = dist(sx, sy, ex, ey);
    yield { t: L / 540, each: (dt, k) => { this.x = lerp(sx, ex, k); this.y = lerp(sy, ey, k); this.vx = Math.cos(this.face) * 540; this.vy = Math.sin(this.face) * 540; } };
    this.x = ex; this.y = ey; this.vx = this.vy = 0;
    this.th = Math.atan2((ey - this.home.y) / this.ry, (ex - this.home.x) / this.rx); this.onTrack = true; this.trackV = 120; this.placeOnTrack();
    this.trackEnt.cross = null; G.fx('sparks', this.scene, this.x, this.y, { n: 16 });
    this.exhaust(1.0, null);
  }
  *m_gatling_sweep() {
    const p = this.target; if (!p) return;
    const base = angleTo(this.x, this.y, p.x, p.y), dirS = rand() < .5 ? 1 : -1, arc = 1.6;
    this.lockGun = true; this.gunA = base - arc / 2 * dirS;
    this.ride = this.phase === 1; if (this.ride) this.trackV = 70;
    this.warnCone(this.x, this.y, base, arc, 460, .8); this.tele(.8, 'sweep', ORANGE); this.vis = { crank: 1 };
    if (rand() < .4) this.say('Brrrrrrrrrrt. As the young people say.', 1.6);
    yield .8;
    let f = 0; G.sfx('gunshot');
    yield { t: 1.5, each: (dt, k) => { this.gunA = base + (k - .5) * arc * dirS; f -= dt; if (f <= 0) { f = .06; this.shoot({ x: this.x + Math.cos(this.gunA) * 24, y: this.y - 4 + Math.sin(this.gunA) * 24, angle: this.gunA + (rand() - .5) * .05, speed: 560, dmg: 6, kind: 'bullet', r: 4, color: '#ffe066', width: 4, life: 1.6 }); G.sfx('gunshot', { vol: .25 }); } this.vis = { crank: 1, recoil: Math.sin(this.t * 60) }; } };
    this.lockGun = false; this.ride = false; yield .3;
  }
  *m_coal_lob() {
    this.ride = this.phase === 1; this.tele(.5, 'shovel'); this.vis = { shovel: -1 }; yield .5;
    const p = this.target; if (!p) return;
    for (let i = 0; i < 4; i++) {
      this.vis = { shovel: 1 }; G.sfx('swing');
      const q = this.inArena(p.x + (rand() - .5) * 200, p.y + (rand() - .5) * 200, 40); if (i === 0) { q.x = p.x; q.y = p.y; }
      this.lob(q.x, q.y, 1.1, { sy: this.y - 50, h: 200, r: 50, draw: drawCoal, spin: 6, onLand: (sc, x, y) => { this.blast(x, y, 50, 12, { kind: 'fire' }); this.hazard(x, y, 38, 5, { dps: 9 }); } });
      yield .22; this.vis = { shovel: -1 }; yield .12;
    }
    this.ride = false; yield .3;
  }
  // ---------------- PHASE CHANGE ----------------
  *onPhase() {
    this.ride = true; this.setPose('brake');
    yield { t: .8, each: (dt) => { this.trackV = lerp(this.trackV, 0, 1 - Math.exp(-dt * 5)); } };
    this.ride = false; this.trackV = 0;
    this.say('Uncouple the carriages! Nobody gets off but YOU!', 2.4); G.sfx('whistle');
    yield .6;
    for (const c of this.cars) c.uncouple();
    this.scene.shake(10, .5); G.fx('sparks', this.scene, this.x, this.y, { n: 20 });
    this.onTrack = false; this.solid = true; this.trackEnt.fade = true; this.heat = .2;
    this.pushWave(200, 520);
    for (let i = 0; i < 4; i++) { yield .25; this.boom(this.x + (rand() - .5) * 80, this.y - 30, 25, '#f0f0ff'); }
    this.vis = { whistle: 1 }; yield .8; this.vis = {};
  }
  // ---------------- PHASE 2 ----------------
  *m_bull_charge() {
    const p = this.target; if (!p) return;
    this.teleRed(.85, 'charge_wind');
    yield { t: .55, each: dt => { const a = this.angP(); this.face += clamp(angleDiff(this.face, a), -4 * dt, 4 * dt); } };
    const a = this.face, L = 700; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 52, .3, { red: true });
    yield .3;
    this.setPose('run'); this.hitWall = false; this.onWall = () => { this.hitWall = true; }; G.sfx('whistle');
    yield { t: 1.5, until: () => this.hitWall, each: dt => { this.vx = Math.cos(a) * 470; this.vy = Math.sin(a) * 470; } };
    this.onWall = null; this.vx *= .1; this.vy *= .1;
    if (this.hitWall) { this.scene.shake(18, .6); G.sfx('explosion'); G.fx('sparks', this.scene, this.x + Math.cos(a) * 50, this.y + Math.sin(a) * 50, { n: 30 }); this.exhaust(1.6, rand() < .5 ? 'BRAKES! Who removed the BRAKES?!' : 'Signal failure. Signal... failure...'); }
    else yield .5;
  }
  *m_boiler_burst() {
    this.teleRed(1.3, 'burst'); this.vis = { glow: 1 }; this.warnCircle(this.x, this.y, 200, 1.3, { red: true });
    this.say(rand() < .5 ? 'PRESSURE... RISING...' : 'Stand BACK, I am about to VENT!', 1.4);
    yield 1.3;
    this.heat = 0; G.sfx('explosion'); this.scene.shake(16, .5);
    this.hitCircle(this.x, this.y, 200, 24, { kind: 'fire', unblockable: true, knock: 600, poise: 60 });
    for (let i = 0; i < 30; i++) { const a = rand() * TAU, s = 200 + rand() * 260; this.scene.particles.push({ draw: puffDraw, x: this.x, y: this.y, z: 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .8, max: .8, size: 22, color: 'rgba(250,250,255,.7)', grow: 1, drag: 3, top: true }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.hazard(this.x + Math.cos(a) * 130, this.y + Math.sin(a) * 100, 40, 3, { dps: 12, style: 'steam' }); }
    this.vis = {}; this.exhaust(1.2, '...ahh. Much better.');
  }
  *m_steam_vents() {
    this.tele(.5, 'whistle'); this.vis = { whistle: 1 }; G.sfx('whistle'); yield .5;
    const p = this.target; const pts = []; if (p) pts.push({ x: p.x, y: p.y });
    for (let i = 0; i < 6; i++) pts.push(this.randomArenaPoint(60));
    for (const q of pts) this.warnCircle(q.x, q.y, 60, 1.1);
    yield 1.1;
    for (const q of pts) { this.hazard(q.x, q.y, 60, 1.6, { dps: 16, style: 'steam' }); this.hitCircle(q.x, q.y, 60, 12, { kind: 'fire', knock: 200 }); }
    G.sfx('fire'); this.vis = {}; yield .5;
  }
  *m_donut() {
    const p = this.target; if (!p) return; const cx = p.x, cy = p.y; let ang = angleTo(cx, cy, this.x, this.y); const R0 = 190, sp = 2.4 * (rand() < .5 ? 1 : -1);
    this.tele(.6, 'charge_wind'); this.warn('ring', .6, { x: cx, y: cy, r: R0 + 50, r0: R0 - 50, red: true }); yield .6;
    this.say('Round and round we GO!', 1.2); this.setPose('run');
    yield { t: 2.2, each: dt => { ang += sp * dt; const tx = cx + Math.cos(ang) * R0, ty = cy + Math.sin(ang) * R0, q = this.inArena(tx, ty, 50); this.face = angleTo(this.x, this.y, q.x, q.y); this.vx = (q.x - this.x) * 8; this.vy = (q.y - this.y) * 8; if (rand() < .5) this.hazard(this.x, this.y, 26, 1.5, { dps: 10, style: 'steam' }); } };
    this.vx = this.vy = 0; this.exhaust(.9, 'Dizzy... dear me...');
  }
  *deathSeq() {
    this.setPose('dying'); this.onTrack = false;
    for (let i = 0; i < 6; i++) { this.boom(this.x + (rand() - .5) * 120, this.y - rand() * 60, 40); yield .35; }
    G.sfx('whistle'); this.say('*sad toot*', 2); this.setPose('dead'); yield 1;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) {
    const v = this.vis, P = this.pose, dead = P === 'dead';
    const spd = this.onTrack ? this.trackV : Math.hypot(this.vx, this.vy);
    const jig = spd > 40 ? Math.sin(t * 40) * 1.2 : 0;
    // locomotive body: rotated top-down-ish with some height
    ctx.save(); ctx.translate(0, -14 + jig); ctx.rotate(this.face); if (dead) ctx.rotate(.3);
    // wheels/chassis
    rect(ctx, -60, -30, 120, 60, C.ironD, 3, 8);
    for (let i = -1; i <= 1; i++) for (const sy of [-1, 1]) { ctx.save(); ctx.translate(i * 34, sy * 30); ctx.rotate(t * spd / 20); ellipse(ctx, 0, 0, 13, 6, C.red); line(ctx, [-10, 0, 10, 0], C.redD, 2); ctx.restore(); }
    // cow-catcher
    poly(ctx, [60, -28, 84, 0, 60, 28], C.redD); for (let i = -2; i <= 2; i++) line(ctx, [62, i * 10, 80, i * 3], C.ironD, 2);
    // boiler (cylinder)
    rect(ctx, -10, -22, 70, 44, this.phase > 1 && v.glow ? (Math.sin(t * 30) > 0 ? '#ff6a3a' : C.iron) : C.iron, 3, 18);
    for (const x of [6, 26, 46]) rect(ctx, x, -23, 5, 46, C.brass, 2, 2);
    if (this.phase > 1) { ctx.globalAlpha = .25 + this.heat * .5; rect(ctx, -10, -22, 70, 44, '#ff5a2a', 0, 18); ctx.globalAlpha = 1; }
    cracks(ctx, this.hpFrac, 5, -6, -18, 60, 36, this.phase > 1 ? '#ff8a2a' : INK);
    // smokestack (top view) + dome
    circle(ctx, 40, 0, 12, C.ironD); circle(ctx, 40, 0, 8, '#151018', 0); circle(ctx, 16, 0, 9, C.brass);
    // face on the front of the boiler (stern grandma locomotive)
    ctx.save(); ctx.translate(60, 0); circle(ctx, 0, 0, 20, C.ironL);
    const angry = this.phase > 1 ? 1 : .5;
    ellipse(ctx, 4, -8, 5, 6, '#fff8e8', 2); ellipse(ctx, 4, 8, 5, 6, '#fff8e8', 2);
    circle(ctx, 6, -8, 2.5, INK, 0); circle(ctx, 6, 8, 2.5, INK, 0);
    line(ctx, [-4, -14 - angry * 3, 0, -2], INK, 3); line(ctx, [-4, 14 + angry * 3, 0, 2], INK, 3);
    line(ctx, [12, -6, 12, 6], INK, 3); // pursed lips
    // pince-nez
    ctx.strokeStyle = A.out; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(4, -8, 7, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(4, 8, 7, 0, TAU); ctx.stroke();
    ctx.restore();
    // cab
    rect(ctx, -58, -28, 46, 56, C.red, 3, 6); rect(ctx, -54, -24, 38, 48, C.redD, 2, 4);
    rect(ctx, -50, -10, 8, 20, C.brass, 2, 2);
    ctx.restore();
    // the Matron on the cab roof with her gatling (upright, not rotated)
    const cab = { x: Math.cos(this.face) * -34, y: Math.sin(this.face) * -34 - 30 + jig };
    ctx.save(); ctx.translate(cab.x, cab.y); if (dead) ctx.rotate(1.2);
    this.drawMatron(ctx, t, v);
    ctx.restore();
    // aiming sight line
    if (this.aiming > 0) { ctx.save(); ctx.globalAlpha = .5 + .5 * Math.sin(t * 40); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.moveTo(cab.x, cab.y - 20); ctx.lineTo(cab.x + Math.cos(this.gunA) * 500, cab.y - 20 + Math.sin(this.gunA) * 500); ctx.stroke(); ctx.restore(); }
  }
  drawMatron(ctx, t, v) {
    const s = Math.cos(this.gunA) < 0 ? -1 : 1;
    ctx.save(); ctx.scale(s * 1.1, 1.1);
    // steel hoop skirt (bell)
    shape(ctx, C.skirt, c => { c.moveTo(-8, -24); c.quadraticCurveTo(-26, -8, -24, 4); c.lineTo(24, 4); c.quadraticCurveTo(26, -8, 8, -24); c.closePath(); });
    for (const y of [-14, -4]) line(ctx, [-20 + (y + 14) * -.3, y, 20 - (y + 14) * -.3, y], C.ironD, 2);
    for (let i = -2; i <= 2; i++) circle(ctx, i * 9, 0, 1.8, C.brass, 0);
    // bodice + pearls
    ellipse(ctx, 0, -32, 11, 12, C.dress); for (let i = -2; i <= 2; i++) circle(ctx, i * 4, -40 + Math.abs(i) * -1, 2, '#fff', 1);
    // head with tall grey bun and tiny conductor's cap
    ctx.translate(0, -54);
    circle(ctx, 0, 0, 12, C.skin);
    ellipse(ctx, -2, -16, 11, 10, C.hair); ellipse(ctx, -2, -26, 7, 6, C.hair);
    rect(ctx, -9, -14, 16, 6, '#2a3a6a', 2, 2); rect(ctx, -2, -12, 12, 3, '#2a3a6a', 1.5, 1);
    // stern face
    line(ctx, [2, -3, 7, -5], INK, 2.5); line(ctx, [9, -5, 12, -3], INK, 2.5);
    circle(ctx, 5, -1, 1.8, INK, 0); circle(ctx, 10, -1, 1.8, INK, 0);
    ctx.strokeStyle = A.out; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(10, -1, 4, 0, TAU); ctx.stroke(); line(ctx, [14, 0, 14, 8], '#e0a838', 1);
    line(ctx, [4, 6, 10, 6], INK, 2.5);
    if (v.whistle) { rect(ctx, 10, 2, 10, 5, C.brass, 2, 2); for (let i = 0; i < 3; i++) curve(ctx, 24, 2 - i * 6, 30, -2 - i * 6, 36, 2 - i * 6, '#fff4dc', 2); }
    if (v.fan) { ctx.save(); ctx.translate(-14, 6); ctx.rotate(Math.sin(t * 12) * .3); shape(ctx, '#e8b8d8', c => { c.moveTo(0, 0); c.arc(0, 0, 14, -2.4, -.8); c.closePath(); }, 2); ctx.restore(); }
    ctx.restore();
    // gatling gun on a post (rotates to aim, world angle)
    ctx.save(); ctx.translate(0, -26); ctx.rotate(this.gunA);
    const rc = (v.recoil || 0) * 3;
    rect(ctx, -6 - rc, -7, 30, 14, C.ironD, 2.5, 3);
    ctx.save(); ctx.translate(24 - rc, 0); for (let i = -1; i <= 1; i++) rect(ctx, 0, i * 4 - 1.5, 26, 3, C.ironL, 1.5); rect(ctx, 22, -7, 4, 14, C.brass, 2); ctx.restore();
    if (v.crank) { ctx.save(); ctx.translate(4, 8); ctx.rotate(t * 20); line(ctx, [0, 0, 8, 0], C.brass, 3); ctx.restore(); }
    ctx.restore();
  }
}

// The track (drawn on the ground) — rails ahead of the train glow so you know where she'll pass.
class Track extends Entity {
  constructor(b) { super({ x: b.home.x, y: b.home.y, r: 10, body: false, solid: false, autoMove: false, layer: 0, shadow: false }); this.b = b; this.alpha = 1; this.warnBack = 0; }
  update(dt) { if (this.fade) { this.alpha -= dt * .4; if (this.alpha <= .25) this.alpha = .25; } if (this.warnBack > 0) this.warnBack -= dt; if (this.b.dead && this.b.dying === false) this.dead = true; }
  draw(ctx, sc) {
    const b = this.b, rx = b.rx, ry = b.ry, t = sc.time; ctx.globalAlpha = this.alpha;
    // sleepers
    const N = 90;
    for (let i = 0; i < N; i++) { const th = i / N * TAU, x = Math.cos(th) * rx, y = Math.sin(th) * ry, nx = Math.cos(th) / rx, ny = Math.sin(th) / ry, nl = Math.hypot(nx, ny);
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(ny / nl, nx / nl)); ctx.fillStyle = C.sleeper; ctx.fillRect(-22, -5, 44, 10); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(-22, -5, 44, 10); ctx.restore(); }
    for (const d of [-13, 13]) { ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(0, 0, rx + d, ry + d, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = C.rail; ctx.lineWidth = 3.5; ctx.stroke(); }
    // glowing warning segment ahead of (or behind, when reversing) the train
    if (b.onTrack && b.phase === 1 && !b.dying) {
      const spd = Math.max(b.trackV, 120), ahead = this.warnBack > 0 ? -b.dir : b.dir, len = (spd * 1.2) / ((rx + ry) / 2);
      ctx.globalAlpha = (.45 + .35 * Math.sin(t * 16)) * this.alpha; ctx.strokeStyle = this.warnBack > 0 ? RED : ORANGE; ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath(); const a0 = b.th + ahead * .25, a1 = b.th + ahead * (len + .25); ctx.ellipse(0, 0, rx, ry, 0, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke();
      ctx.lineCap = 'butt';
    }
    if (this.cross) { ctx.globalAlpha = .6 + .3 * Math.sin(t * 20); ctx.strokeStyle = C.rail; ctx.lineWidth = 4; for (const d of [-13, 13]) { ctx.beginPath(); ctx.moveTo(this.cross.x - this.x, this.cross.y - this.y + d); ctx.lineTo(this.cross.x2 - this.x, this.cross.y2 - this.y + d); ctx.stroke(); } }
    ctx.globalAlpha = 1;
  }
}
// Carriages follow the engine's trail; uncoupled in phase 2 they sit and vent steam.
class Car extends Entity {
  constructor(b, i) { super({ r: 30, body: false, solid: false, autoMove: false, layer: 1 }); this.b = b; this.i = i; this.free = false; this.ventT = 2 + i; this.set = new Set(); this.setT = 0; this.face = 0; }
  uncouple() { this.free = true; }
  update(dt, sc) {
    const b = this.b;
    if (b.dead && !b.dying) { this.free = true; }
    if (!this.free) {
      const gap = 86 * this.i; let acc = 0, prev = { x: b.x, y: b.y };
      for (const pt of b.trail) { const d = dist(prev.x, prev.y, pt.x, pt.y); if (acc + d >= gap) { const k = (gap - acc) / (d || 1); const nx = lerp(prev.x, pt.x, k), ny = lerp(prev.y, pt.y, k); this.face = angleTo(nx, ny, this.x || nx, this.y || ny) + Math.PI; this.face = Math.atan2(prev.y - pt.y, prev.x - pt.x); this.x = nx; this.y = ny; break; } acc += d; prev = pt; }
      const spd = b.onTrack ? b.trackV : Math.hypot(b.vx, b.vy);
      this.setT -= dt; if (this.setT <= 0) { this.setT = .7; this.set = new Set(); }
      if (spd > 70 && !b.dying) b.hitCircle(this.x, this.y, 30, 14, { knock: 450, unblockable: true, set: this.set, kind: 'blunt' });
    } else if (!b.dead && !b.dying) {
      this.ventT -= dt;
      if (this.ventT <= 0) { this.ventT = 4 + rand() * 2; b.warnCircle(this.x, this.y, 80, .9); b.later(.9, () => { b.hazard(this.x, this.y, 80, 1.4, { dps: 14, style: 'steam' }); }); }
    }
  }
  draw(ctx, sc) {
    A.flash = false; A.out = INK; const t = sc.time;
    ctx.save(); ctx.translate(0, -12); ctx.rotate(this.face);
    rect(ctx, -38, -28, 76, 56, C.ironD, 3, 6);
    for (const x of [-22, 22]) for (const sy of [-1, 1]) ellipse(ctx, x, sy * 28, 11, 5, C.red);
    if (this.i === 1) { rect(ctx, -34, -24, 68, 48, C.red, 3, 4); ellipse(ctx, 0, 0, 26, 16, C.coal); for (let k = 0; k < 6; k++) circle(ctx, -14 + k * 6, (k % 2) * 6 - 3, 5, '#3a3440', 1.5); }
    else { rect(ctx, -36, -26, 72, 52, '#5a3a6a', 3, 6); for (let k = -1; k <= 1; k++) rect(ctx, k * 20 - 6, -26, 12, 8, '#ffe8a0', 2, 2); line(ctx, [-36, 0, 36, 0], '#3a2a4a', 2); }
    if (this.free) { ctx.globalAlpha = .7; ctx.fillStyle = '#e8e8f0'; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc((k - 1) * 18, Math.sin(t * 3 + k) * 4, 7 + (t * 2 + k) % 1 * 6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }
    if (this.i === 1 && !this.free) { line(ctx, [38, 0, 46, 0], INK, 4); }
    ctx.restore();
  }
}
function drawCoal(ctx, e, t) { blob(ctx, [-8, 0, -4, -8, 6, -7, 9, 2, 3, 8, -6, 6], '#2a2630'); circle(ctx, 1, 0, 4 + Math.sin(t * 30), '#ff7a2a', 0); }

R.bosses.iron_matron = (scene, x, y, opts = {}) => new IronMatron(scene, x, y, opts);
