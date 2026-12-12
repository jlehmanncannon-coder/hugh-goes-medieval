// MAESTRO VOLO, Genius (Self-Certified). Age 2.
// Phase 1: a vain inventor in a flapping flying machine. Phase 2: crashed; clockwork claw-arm and fireworks.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, RED, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const C = { wood: '#b8844a', woodS: '#8a5a2c', canvas: '#f3e6c4', canvasS: '#d8c49a', brass: '#e0a838', brassS: '#a8782a', coat: '#7a2a6a', coatS: '#561a4a', skin: '#f4c09a', hair: '#3a2418', ruff: '#fff8ee', red: '#e0364c' };
const FW = ['#ff4a8a', '#4ad8ff', '#ffd23a', '#8aff5a', '#c87aff'];

const DEF = {
  id: 'maestro_volo', name: 'Maestro Volo', title: 'Genius, Visionary, Wearer of Ruffs', age: 2,
  hp: 760, poise: 90, r: 40, mass: 30, speed: 150, armor: .05, height: 150, shadowW: 1.6,
  resist: { fire: .8 }, phases: [.5], gap: [.9, .55], idleDist: 220, backOff: true, trophy: "Volo's Spare Hand Mirror",
  defeatLine: 'Maestro Volo has been grounded. Permanently.',
  moves: [
    { id: 'strafe_run', w: 3, cd: 3, maxPh: 1 },
    { id: 'bomb_drop', w: 2.5, cd: 4, maxPh: 1 },
    { id: 'glide_swoop', w: 2, min: 120, cd: 4, maxPh: 1 },
    { id: 'smoke_screen', w: 1.5, cd: 14, maxPh: 1 },
    { id: 'musket_fan', w: 2, min: 100, maxPh: 1 },
    { id: 'rewind_land', w: b => b.sinceLand >= 3 ? 40 : 0, maxPh: 1 },
    { id: 'claw_combo', w: 3, max: 110, ph: 2 },
    { id: 'claw_grab', w: 2, min: 60, max: 260, ph: 2, cd: 5 },
    { id: 'firework_barrage', w: 2.5, ph: 2, cd: 5 },
    { id: 'roman_candle', w: 2, ph: 2, cd: 5 },
    { id: 'pinwheel', w: 1.5, max: 220, ph: 2, cd: 7 },
    { id: 'pistol_shot', w: 2, min: 160, ph: 2 },
    { id: 'vanity', w: b => b.sinceLand >= 4 ? 30 : .4, ph: 2, cd: 6 },
  ],
  lines: {
    intro: ['Behold! The Volo-copter! Patent pending! Pending forever, the clerks HATE me!'],
    hurt: ['Not the canvas!', 'Do you know what WINGS cost?!', 'You are dented, I am a GENIUS!', 'Is that... a polite robot? Who designed you? Rival hack!'],
    hitPlayer: ['Ha! Ballistics!', 'Science! Applied violently!', 'Note to self: robots go "bonk".'],
    stagger: ['Mamma mia, the gyroscope!', 'Everything is... rotating...'],
    parried: ['You parried physics! Sit down!'],
    blocked: ['A shield? How derivative.'],
    phase2: ["My beautiful machine! You'll pay... in ADMIRATION!", 'No matter! I have... THE ARM!'],
    death: ['Remember me... as handsome...', 'Write down... it was a design flaw... not ME...'],
  },
};

class MaestroVolo extends Boss {
  constructor(scene, x, y, opts) { super(scene, x, y, opts, DEF); this.vis = {}; this.flying = true; this.hover = 70; this.z = 70; this.sinceLand = 0; this.bubbleY = 230; this.alpha = 1; this.minionCap = 0; }
  get grounded() { return this.phase > 1; }
  moveEnded() { super.moveEnded(); this.vis = {}; this.alpha = 1; this.vuln = false; this.untargetable = false; if (this.phase === 1 && this.lastMove !== 'rewind_land') this.sinceLand++; if (this.phase > 1 && this.lastMove !== 'vanity') this.sinceLand++; }
  onAbort() { this.vis = {}; this.alpha = 1; this.untargetable = false; }
  onBeforeHit(info) { if (this.vuln && info.dmg) info.dmg *= 1.4; return null; }
  passive(dt) {
    this.damageSmoke(dt, 0, this.phase > 1 ? -40 : -110 - this.z);
    if (this.phase === 1 && !this.landed) { this.z = lerp(this.z, this.hover + Math.sin(this.t * 2.4) * 8, 1 - Math.exp(-dt * 4)); }
  }
  idle(dt) {
    const p = this.target; if (!p) return; this.faceToward(p.x, p.y, 4, dt);
    if (this.phase === 1) { // drift in lazy circles around the player
      const a = angleTo(p.x, p.y, this.x, this.y) + .5, want = this.inArena(p.x + Math.cos(a) * 230, p.y + Math.sin(a) * 230, 60);
      this.moveToward(want.x, want.y, 140, dt, 3); this.setPose('fly');
    } else super.idle(dt);
  }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.z = 260; this.hover = 70;
    this.say(this.lines.intro[0], 3.4);
    yield { t: 1.6, each: (dt, k) => { this.z = lerp(260, 70, k); } };
    this.vis = { mirror: 1 }; yield 1.2; this.vis = {}; yield .4;
    this.invuln = 0; this.noStagger = false;
  }
  // ------------- PHASE 1 -------------
  *m_strafe_run() {
    const p = this.target; if (!p) return;
    const a0 = angleTo(this.x, this.y, p.x, p.y) + (rand() - .5) * .4;
    const start = { x: this.x, y: this.y }, L = 620; const end = this.inArena(start.x + Math.cos(a0) * L, start.y + Math.sin(a0) * L, 40);
    const a = angleTo(start.x, start.y, end.x, end.y), len = dist(start.x, start.y, end.x, end.y);
    this.face = a; this.tele(.85, 'dive'); this.hover = 40;
    this.warnLine(start.x, start.y, end.x, end.y, 34, .85);
    if (rand() < .5) this.say('Strafing run! I invented strafing!', 1.4);
    yield .85;
    this.setPose('strafe'); let fire = 0; G.sfx('gunshot');
    yield { t: len / 430, each: (dt, k) => {
      this.x = lerp(start.x, end.x, k); this.y = lerp(start.y, end.y, k); this.vx = this.vy = 0;
      fire -= dt; if (fire <= 0) { fire = .07; const d = 50 + rand() * 20, hx = this.x + Math.cos(a) * d + (rand() - .5) * 20, hy = this.y + Math.sin(a) * d + (rand() - .5) * 20;
        this.hitCircle(hx, hy, 30, 8, { kind: 'bullet', knock: 120, poise: 10 }); G.fx('dust', this.scene, hx, hy, { n: 3 }); G.sfx('gunshot', { vol: .25 });
        this.scene.particles.push({ x: hx, y: hy, vx: 0, vy: 0, life: .12, max: .12, z: 0, draw: (ctx, pp, tt) => { line(ctx, [0, 0, -Math.cos(a) * 40, -70], '#fff2a0', 3); } }); }
    } };
    this.hover = 70; yield .3;
  }
  *m_bomb_drop() {
    const p = this.target; if (!p) return;
    this.tele(.4, 'fly'); this.vis = { hatch: 1 }; yield .4;
    // fly over the player dropping a row of bombs
    const a = angleTo(this.x, this.y, p.x, p.y), sx = this.x, sy = this.y, end = this.inArena(p.x + Math.cos(a) * 200, p.y + Math.sin(a) * 200, 40);
    const n = 6; let dropped = 0; G.sfx('swing');
    yield { t: 1.5, each: (dt, k) => {
      this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.face = a; this.vis = { hatch: 1 };
      if (k > dropped / n && dropped < n) { dropped++; const bx = this.x + (rand() - .5) * 30, by = this.y + (rand() - .5) * 30;
        this.lob(bx, by, .9, { sx: this.x, sy: this.y - 10, sz: this.z, h: 10, r: 62, draw: drawBomb, onLand: (sc, x, y) => this.blast(x, y, 62, 15) }); }
    } };
    yield .3;
  }
  *m_glide_swoop() {
    const p = this.target; if (!p) return;
    this.tele(.75, 'climb'); this.hover = 170;
    yield { t: .75, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 6, dt); } };
    const a = this.angP(), sx = this.x, sy = this.y, L = 520, end = this.inArena(sx + Math.cos(a) * L, sy + Math.sin(a) * L, 40);
    this.warnLine(sx, sy, end.x, end.y, 44, .35); yield .35;
    this.setPose('swoop'); const set = new Set(); G.sfx('swing_heavy'); this.untargetable = false;
    yield { t: .7, each: (dt, k) => { this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.vx = this.vy = 0; this.z = lerp(170, 18, Math.sin(k * Math.PI)); this.hover = this.z;
      if (k > .2 && k < .8) this.hitCircle(this.x, this.y, 46, 20, { knock: 420, set, kind: 'slash' }); } };
    this.hover = 70; yield .4;
  }
  *m_smoke_screen() {
    this.tele(.5, 'fly'); this.vis = { hatch: 1 }; yield .5;
    this.say(rand() < .5 ? 'Behold! Artistic fog!' : 'You cannot hit what you cannot SEE! (Please do not look up.)', 2.2);
    for (let i = 0; i < 7; i++) { const q = this.randomArenaPoint(0); this.scene.add(new SmokeCloud(q.x, q.y, 90 + rand() * 40, 6.5)); }
    this.scene.add(new SmokeCloud(this.x, this.y, 130, 6.5));
    this.untargetable = true;
    yield { t: 2.2, each: (dt, k) => { this.alpha = 1 - k * .85; const q = this.target; if (q) { const a = angleTo(q.x, q.y, this.x, this.y) + 1.2; const w = this.inArena(q.x + Math.cos(a) * 300, q.y + Math.sin(a) * 300, 60); this.moveToward(w.x, w.y, 200, dt, 3); } } };
    // emerges with a whistle into a swoop
    this.untargetable = false; G.sfx('whistle'); this.alpha = 1; this.say('SURPRISE!', 1);
    yield* this.m_glide_swoop();
  }
  *m_musket_fan() {
    for (let w = 0; w < 2; w++) {
      this.tele(.6, 'musket'); this.vis = { musket: 1 }; yield { t: .6, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 6, dt); } };
      const a = this.angP(); G.sfx('gunshot_heavy'); G.fx('muzzle', this.scene, this.x, this.y - this.z, { angle: a });
      for (let i = -2; i <= 2; i++) this.shoot({ angle: a + i * .2, speed: 250, dmg: 10, kind: 'bullet', r: 7, color: '#6a6a7a', width: 6, deflectable: true, life: 3, y: this.y, draw: drawBall });
      this.vis = { musket: 1, kick: 1 }; yield .5;
    }
  }
  *m_rewind_land() {
    this.sinceLand = 0; this.landed = true; this.tele(.3, 'land');
    yield { t: .6, each: (dt, k) => { this.z = lerp(this.z, 0, k); } };
    this.z = 0; G.fx('dust', this.scene, this.x, this.y, { n: 16 }); this.scene.shake(5, .2);
    this.setPose('rewind'); this.vuln = true; this.say(rand() < .5 ? "Hold on, hold on, the spring's unwound!" : 'Intermission! Nobody move! ...I said nobody MOVE!', 2.6);
    yield { t: 2.8, each: () => { this.vis = { key: this.t * 6 }; } };
    this.vuln = false; this.landed = false; this.tele(.2, 'fly'); G.sfx('dodge');
    this.pushWave(130, 380); yield .3;
  }
  // ------------- PHASE CHANGE: crash -------------
  *onPhase() {
    this.flying = true; this.landed = true; this.setPose('crash');
    const sx = this.x, sy = this.y, end = this.inArena(this.home.x + (rand() - .5) * 120, this.home.y + (rand() - .5) * 120, 80);
    this.say('No no no no NO NO NO—', 1.6);
    yield { t: 1.4, each: (dt, k) => { this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.z = Math.max(0, 120 * (1 - k) + Math.sin(k * 20) * 10); this.vis = { spin: k * 9 }; if (rand() < .4) this.scene.particles.push({ draw: puffDraw, x: this.x, y: this.y, z: this.z + 40, vx: 0, vy: -20, life: 1, max: 1, size: 18, color: 'rgba(50,40,50,.6)', grow: 1, top: true }); } };
    this.z = 0; this.boom(this.x, this.y - 30, 90); this.scene.shake(18, .7);
    this.scene.add(new CrashWreck(this.x, this.y));
    for (let i = 0; i < 3; i++) { const a = rand() * TAU; this.hazard(this.x + Math.cos(a) * 80, this.y + Math.sin(a) * 60, 34, 6, { dps: 9 }); }
    this.flying = false; this.r = 22; this.height = 80; this.speed = 150; this.mass = 8; this.knockResist = .7; this.shadowW = 1.1; this.bubbleY = 120;
    this.maxPoise = this.poise = 75; this.y += 70; this.vis = { dazed: 1 }; this.setPose('stagger');
    yield 1.2; this.setPose('roar'); this.vis = { flex: 1 }; G.sfx('reload');
    this.say(this.lines.phase2[1], 2.4); this.pushWave(160, 420);
    yield 1.2; this.vis = {}; this.sinceLand = 0;
  }
  // ------------- PHASE 2 -------------
  *m_claw_combo() {
    const n = 2 + (rand() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const wt = i ? .32 : .5; this.tele(wt, 'claw_wind'); this.vis = { claw: -1 };
      yield { t: wt, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 5, dt); } };
      this.vis = { claw: 1 }; G.sfx('swing_heavy'); this.vx += Math.cos(this.face) * 200; this.vy += Math.sin(this.face) * 200;
      this.hitArc(115, 1.8, 15, { kind: 'slash', knock: 280 }); yield .25;
    }
    yield .35;
  }
  *m_claw_grab() {
    const a0 = this.angP(); this.face = a0;
    this.teleRed(.7, 'grab_wind'); this.vis = { claw: -1 }; this.warnLine(this.x, this.y, this.x + Math.cos(a0) * 280, this.y + Math.sin(a0) * 280, 22, .7, { red: true });
    yield .7;
    let caught = null; const set = new Set(); G.sfx('swing');
    yield { t: .25, each: (dt, k) => { this.vis = { reach: k * 280 }; if (!caught) { const r = this.hitLine(this.x, this.y, this.x + Math.cos(a0) * 280 * k, this.y + Math.sin(a0) * 280 * k, 20, 10, { kind: 'pierce', unblockable: true, knock: 0, set }); if (r.length) caught = r[0].target; } } };
    if (caught && !caught.dead) {
      this.say('Come here, you lovely bucket!', 1.4);
      yield { t: .35, each: (dt, k) => { this.vis = { reach: 280 * (1 - k) }; caught.x = lerp(caught.x, this.x + Math.cos(a0) * 40, .3); caught.y = lerp(caught.y, this.y + Math.sin(a0) * 40, .3); } };
      this.vis = { claw: 1 }; G.sfx('hit_heavy'); this.hitCircle(this.x + Math.cos(a0) * 40, this.y + Math.sin(a0) * 40, 40, 16, { knock: 520, unblockable: true });
      yield .5;
    } else { yield { t: .35, each: (dt, k) => { this.vis = { reach: 280 * (1 - k) }; } }; this.exhaust(.8, 'The arm needs... oiling.'); }
  }
  *m_firework_barrage() {
    this.tele(.6, 'rockets'); this.vis = { pack: 1 }; yield .6;
    const p = this.target; if (!p) return; G.sfx('explosion', { vol: .2 });
    this.say(rand() < .5 ? 'A finale! For an audience of ONE!' : 'Bravo! Bravissimo! Hold still!', 1.8);
    for (let i = 0; i < 8; i++) {
      const q = this.inArena(p.x + (rand() - .5) * 320, p.y + (rand() - .5) * 280, 40), col = FW[i % FW.length];
      if (i === 0) { q.x = p.x; q.y = p.y; }
      this.lob(q.x, q.y, 1.4 + i * .12, { sy: this.y - 50, h: 380, r: 55, color: col, draw: (ctx, e, t) => drawRocket(ctx, col, t, e.k), onLand: (sc, x, y) => { this.blast(x, y, 55, 13, { color: col, ringColor: col }); for (let j = 0; j < 14; j++) { const aa = j / 14 * TAU; sc.particles.push({ draw: puffDraw, x, y, z: 30, vx: Math.cos(aa) * 220, vy: Math.sin(aa) * 220, life: .6, max: .6, size: 7, color: FW[j % 5], drag: 2, top: true }); } } });
      yield .1;
    }
    yield .6;
  }
  *m_roman_candle() {
    this.tele(.5, 'candle'); this.vis = { pack: 1 }; yield .5;
    let a = this.angP(); const dir = rand() < .5 ? 1 : -1; G.sfx('fire');
    for (let i = 0; i < 18; i++) {
      const col = FW[i % FW.length], deflect = i % 3 === 0;
      this.shoot({ angle: a, speed: 200, dmg: 9, kind: 'fire', r: 8, color: col, width: 6, life: 3, deflectable: deflect, y: this.y - 10, draw: function (ctx) { circle(ctx, 0, 0, deflect ? 9 : 7, col, 2.5); if (deflect) circle(ctx, 0, 0, 3, '#fff', 0); } });
      this.shoot({ angle: a + Math.PI, speed: 200, dmg: 9, kind: 'fire', r: 8, color: col, width: 6, life: 3, y: this.y - 10, draw: function (ctx) { circle(ctx, 0, 0, 7, col, 2.5); } });
      a += .35 * dir; yield .09;
    }
    yield .5;
  }
  *m_pinwheel() {
    this.teleRed(.8, 'pin_wind'); this.warnCircle(this.x, this.y, 120, .8, { red: true }); yield .8;
    this.setPose('pinwheel'); let tick = 0; this.say('PINWHEEEEEL!', 1.2);
    yield { t: 1.5, each: (dt, k) => { this.vis = { spin: k * 20 }; const q = this.target; if (q) this.moveToward(q.x, q.y, 120, dt);
      tick -= dt; if (tick <= 0) { tick = .25; this.hitCircle(this.x, this.y, 120, 9, { kind: 'fire', unblockable: true, knock: 240, poise: 15 }); G.sfx('swing'); }
      for (let j = 0; j < 2; j++) { const aa = rand() * TAU; this.scene.particles.push({ draw: puffDraw, x: this.x + Math.cos(aa) * 60, y: this.y + Math.sin(aa) * 40, z: 30, vx: Math.cos(aa) * 200, vy: Math.sin(aa) * 200, life: .4, max: .4, size: 6, color: FW[(Math.random() * 5) | 0], drag: 2, top: true }); } } };
    this.vis = { dazed: 1 }; this.exhaust(1.1, 'I am... a genius... of dizziness...');
  }
  *m_pistol_shot() {
    this.tele(.55, 'pistol'); this.vis = { pistol: 1 }; yield { t: .55, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 8, dt); } };
    G.sfx('gunshot_heavy'); this.shoot({ angle: this.angP(), speed: 650, dmg: 14, kind: 'bullet', r: 5, color: '#ffe066', width: 4, life: 1.5, y: this.y - 10 });
    this.vis = { pistol: 1, kick: 1 }; yield .5;
  }
  *m_vanity() {
    this.sinceLand = 0; this.setPose('mirror'); this.vis = { mirror: 1 }; this.vuln = true;
    this.say(rand() < .5 ? 'One moment. The moustache has slipped.' : 'Ah. Still magnificent. Continue.', 2);
    yield 1.6; this.vuln = false;
  }
  *deathSeq() {
    this.setPose('dying'); this.vis = { dazed: 1 };
    for (let i = 0; i < 6; i++) { const col = FW[i % 5]; this.lob(this.x + (rand() - .5) * 200, this.y + (rand() - .5) * 160, .9, { sy: this.y - 40, h: 300, draw: (ctx, e, t) => drawRocket(ctx, col, t, e.k), onLand: (sc, x, y) => { G.fx('explosion', sc, x, y, { r: 40 }); for (let j = 0; j < 12; j++) { const aa = j / 12 * TAU; sc.particles.push({ draw: puffDraw, x, y, z: 30, vx: Math.cos(aa) * 200, vy: Math.sin(aa) * 200, life: .7, max: .7, size: 7, color: FW[j % 5], drag: 2, top: true }); } } }); yield .3; }
    this.setPose('dead'); yield 1.2;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) {
    if (this.phase > 1 && this.pose !== 'crash') return this.drawOnFoot(ctx, t);
    const v = this.vis, s = Math.cos(this.face) < 0 ? -1 : 1, P = this.pose;
    ctx.globalAlpha = this.alpha;
    ctx.translate(0, -this.z); ctx.scale(s * 1.15, 1.15);
    if (v.spin) ctx.rotate(Math.sin(v.spin) * .5);
    const pitch = P === 'swoop' || P === 'strafe' ? .2 : P === 'climb' ? -.15 : 0; ctx.rotate(pitch);
    const flapSpd = this.landed ? 0 : P === 'strafe' || P === 'swoop' ? 18 : 11, flap = Math.sin(t * flapSpd);
    // far wing
    this.drawWing(ctx, -1, flap, t);
    // tail rudder + propeller
    poly(ctx, [-60, -46, -96, -70, -100, -40, -64, -36], C.canvas); line(ctx, [-60, -42, -98, -56], C.woodS, 2);
    ctx.save(); ctx.translate(-102, -54); ctx.scale(.3 + .7 * Math.abs(Math.sin(t * 30)), 1); ellipse(ctx, 0, 0, 6, 20, C.wood, 2.5); ctx.restore();
    // gondola (boat-like)
    shape(ctx, C.wood, c => { c.moveTo(-64, -50); c.quadraticCurveTo(-60, -16, -20, -14); c.lineTo(40, -14); c.quadraticCurveTo(66, -18, 74, -48); c.closePath(); });
    for (let i = 0; i < 3; i++) line(ctx, [-56 + i * 4, -40 + i * 8, 66 - i * 4, -40 + i * 8], C.woodS, 2);
    cracks(ctx, this.hpFrac, 11, -50, -48, 110, 30);
    // pedals & Volo
    ctx.save(); ctx.translate(4, -50); this.drawVolo(ctx, t, v, true); ctx.restore();
    // front rim of gondola
    shape(ctx, C.woodS, c => { c.moveTo(-64, -50); c.lineTo(74, -48); c.lineTo(72, -42); c.lineTo(-62, -44); c.closePath(); }, 2.5);
    // bomb hatch & rack
    for (let i = 0; i < 3; i++) circle(ctx, -18 + i * 16, -10 + (v.hatch ? 6 : 0), 6, '#2a2a3a', 2.5);
    // brass gears on the side
    ctx.save(); ctx.translate(48, -32); ctx.rotate(t * 4); this.gear(ctx, 11, 8, C.brass); ctx.restore();
    ctx.save(); ctx.translate(30, -24); ctx.rotate(-t * 5.5); this.gear(ctx, 7, 6, C.brassS); ctx.restore();
    // near wing
    this.drawWing(ctx, 1, flap, t);
    // musket barrel
    if (v.musket) { ctx.save(); ctx.translate(60, -56); ctx.rotate(.15 - (v.kick ? .4 : 0)); rect(ctx, 0, -4, 50, 8, '#5a5a6a', 2.5); ctx.restore(); }
    ctx.globalAlpha = 1;
  }
  gear(ctx, r, n, col) { shape(ctx, col, c => { for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? r : r * 1.3; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); }, 2.5); circle(ctx, 0, 0, r * .35, '#3a2a2a', 2); }
  drawWing(ctx, side, flap, t) {
    const lift = flap * 34, col = side < 0 ? C.canvasS : C.canvas;
    const root = { x: side < 0 ? 8 : -6, y: -64 }, tip = { x: (side < 0 ? 60 : -40), y: -150 - lift };
    // canvas membrane stretched over 3 wooden ribs
    shape(ctx, col, c => { c.moveTo(root.x, root.y); c.lineTo(tip.x, tip.y); c.quadraticCurveTo(tip.x + 40 * (side < 0 ? 1 : -1) * .3 - 20, tip.y + 40, tip.x - 70, tip.y + 70 + lift * .3); c.quadraticCurveTo(root.x - 50, root.y - 10, root.x, root.y); c.closePath(); });
    for (let i = 0; i < 3; i++) line(ctx, [root.x, root.y, lerp(tip.x, tip.x - 70, i / 2.5), lerp(tip.y, tip.y + 70 + lift * .3, i / 2.5)], C.woodS, 3);
    if (side > 0) { rect(ctx, tip.x - 40, tip.y + 34, 14, 12, '#e8c8e0', 2, 2); }
  }
  drawVolo(ctx, t, v, seated) {
    // body (coat), ruff, head with goggles and magnificent moustache
    const bob = Math.sin(t * 6) * 1.5;
    if (!seated) { line(ctx, [-6, -18, -8, 0], INK, 6); line(ctx, [6, -18, 8, 0], INK, 6); }
    ellipse(ctx, 0, -18 + bob, 15, 17, C.coat); line(ctx, [0, -32 + bob, 0, -4 + bob], C.coatS, 2);
    for (let i = 0; i < 3; i++) circle(ctx, 4, -26 + i * 7 + bob, 2, C.brass, 1.5);
    // ruff collar
    shape(ctx, C.ruff, c => { for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, r = i % 2 ? 12 : 16; c.lineTo(Math.cos(a) * r, -34 + bob + Math.sin(a) * r * .4); } c.closePath(); }, 2.5);
    ctx.save(); ctx.translate(2, -50 + bob);
    circle(ctx, 0, 0, 15, C.skin);
    // hair swoosh
    shape(ctx, C.hair, c => { c.moveTo(-15, -2); c.quadraticCurveTo(-18, -22, 4, -18); c.quadraticCurveTo(22, -16, 14, -4); c.quadraticCurveTo(4, -14, -15, -2); }, 2.5);
    // goggles pushed up
    circle(ctx, -3, -11, 5, C.brass, 2); circle(ctx, 8, -11, 5, C.brass, 2); circle(ctx, -3, -11, 2.5, '#8ad8ff', 0); circle(ctx, 8, -11, 2.5, '#8ad8ff', 0);
    // eyes (smug)
    const dz = v.dazed || this.staggerT > 0;
    if (dz) { eye(ctx, 2, -1, 4, { mood: 'spiral', brow: false }); eye(ctx, 10, -1, 4, { mood: 'spiral', brow: false }); }
    else { line(ctx, [-1, -2, 5, -1], INK, 2.5); line(ctx, [8, -1, 13, -2], INK, 2.5); }
    // nose & moustache
    ellipse(ctx, 12, 3, 4, 3, '#e8a080', 2);
    shape(ctx, C.hair, c => { c.moveTo(8, 7); c.bezierCurveTo(-2, 14, -14, 4, -10, 0); c.bezierCurveTo(-6, 6, 2, 8, 8, 5); c.bezierCurveTo(14, 8, 26, 6, 26, -2); c.bezierCurveTo(28, 6, 18, 14, 8, 7); }, 2);
    ctx.restore();
    // hand mirror
    if (v.mirror) { ctx.save(); ctx.translate(26, -56 + bob); ctx.rotate(-.3); line(ctx, [0, 0, 0, 16], C.brassS, 4); ellipse(ctx, 0, -8, 8, 10, C.brass); ellipse(ctx, 0, -8, 5, 7, '#c8f0ff', 0); ctx.restore(); }
    if (v.key != null) { ctx.save(); ctx.translate(-18, -26); ctx.rotate(v.key); rect(ctx, -2, -12, 4, 24, C.brass, 2); ellipse(ctx, 0, -14, 7, 5, C.brass, 2); ellipse(ctx, 0, 14, 7, 5, C.brass, 2); ctx.restore(); }
  }
  drawOnFoot(ctx, t) {
    const v = this.vis, s = Math.cos(this.face) < 0 ? -1 : 1, P = this.pose;
    if (P === 'dead') return this.drawDead(ctx, t, s);
    ctx.scale(s * 1.35, 1.35);
    if (v.spin) ctx.rotate(Math.sin(v.spin) * .3);
    // fireworks backpack
    rect(ctx, -24, -60, 18, 34, C.woodS, 2.5, 3);
    for (let i = 0; i < 4; i++) { const col = FW[i], up = v.pack ? Math.sin(t * 20 + i) * 3 : 0; rect(ctx, -26 + i * 5, -84 + up - (i % 2) * 6, 5, 26, col, 2); poly(ctx, [-26 + i * 5, -84 + up - (i % 2) * 6, -23.5 + i * 5, -92 + up - (i % 2) * 6, -21 + i * 5, -84 + up - (i % 2) * 6], '#fff', 1.5); }
    if (v.pack && this.telegraph > 0) for (let i = 0; i < 4; i++) circle(ctx, -24 + i * 5, -96 - (i % 2) * 6 + Math.sin(t * 40 + i) * 3, 2.5, '#ffec5c', 0);
    this.drawVolo(ctx, t, v, false);
    // the clockwork contraption arm (right side, huge)
    const claw = v.claw || 0, reach = v.reach || 0;
    ctx.save(); ctx.translate(12, -28);
    ctx.rotate(claw * -.6 + (v.flex ? -.8 + Math.sin(t * 10) * .2 : 0));
    const L = 34 + reach / 1.35;
    if (reach > 0) for (let x = 20; x < L; x += 12) { line(ctx, [x, -6, x + 12, 6], C.brassS, 3); line(ctx, [x, 6, x + 12, -6], C.brassS, 3); }
    else { tube(ctx, [0, 0, 18, 6, 34, 0], C.brass, 12); ctx.save(); ctx.translate(18, 6); ctx.rotate(t * 3); this.gear(ctx, 6, 6, C.brassS); ctx.restore(); }
    ctx.translate(L, 0);
    const open = this.telegraph > 0 || reach > 0 ? .7 : .25;
    ellipse(ctx, 0, 0, 12, 12, C.brass); circle(ctx, 0, 0, 4, C.brassS, 2);
    for (const sgn of [-1, 1]) { ctx.save(); ctx.rotate(sgn * open); shape(ctx, '#c8ccd8', c => { c.moveTo(6, -4 * sgn); c.quadraticCurveTo(26, -10 * sgn, 30, 4 * sgn); c.lineTo(22, 2 * sgn); c.quadraticCurveTo(18, -2 * sgn, 6, 4 * sgn); c.closePath(); }); ctx.restore(); }
    ctx.restore();
    if (v.pistol) { ctx.save(); ctx.translate(-4, -26); ctx.rotate(v.kick ? -.5 : 0); rect(ctx, 0, -3, 22, 6, '#5a5a6a', 2.5); rect(ctx, -2, -2, 7, 12, C.woodS, 2); ctx.restore(); }
  }
  drawDead(ctx, t, s) {
    ctx.scale(s * 1.35, 1.35); ctx.save(); ctx.rotate(-1.4); this.drawVolo(ctx, t, { dazed: 1 }, false); ctx.restore();
    ctx.save(); ctx.translate(-10, -6); ctx.rotate(.4); for (let i = 0; i < 3; i++) { ctx.save(); ctx.rotate(t * 2 + i * 2); line(ctx, [0, 0, 18, 0], C.brassS, 3); ctx.restore(); } ctx.restore();
  }
}

class SmokeCloud extends Entity {
  constructor(x, y, r, life) { super({ x, y, r, body: false, solid: false, autoMove: false, layer: 2, shadow: false }); this.life = this.max = life; this.seed = rand() * 10; }
  update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; this.x += Math.sin(this.seed + this.life * .5) * 8 * dt; }
  draw(ctx, sc) {
    const a = Math.min(1, this.life / .8, (this.max - this.life) / .4) * .82, t = sc.time;
    ctx.globalAlpha = a;
    for (let i = 0; i < 6; i++) { const aa = this.seed + i * 1.05, rr = this.r * (.45 + .15 * Math.sin(t + i)); ctx.fillStyle = i % 2 ? '#8a8494' : '#a8a2b0'; ctx.beginPath(); ctx.arc(Math.cos(aa) * this.r * .45, -30 + Math.sin(aa) * this.r * .3, rr, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
}
class CrashWreck extends Entity {
  constructor(x, y) { super({ x, y, r: 50, body: false, solid: false, autoMove: false, layer: 1 }); }
  update(dt, sc) { if (rand() < dt * 2) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y - 20, vx: 0, vy: -35, life: 1.4, max: 1.4, size: 16, color: 'rgba(60,50,60,.5)', grow: 1, top: true }); }
  draw(ctx, sc) {
    A.flash = false; A.out = INK;
    shape(ctx, C.wood, c => { c.moveTo(-60, -10); c.quadraticCurveTo(-50, 10, 0, 8); c.quadraticCurveTo(50, 6, 60, -16); c.closePath(); });
    ctx.save(); ctx.rotate(-.5); poly(ctx, [-10, -10, -90, -40, -80, 0], C.canvasS); line(ctx, [-10, -10, -90, -40], C.woodS, 3); ctx.restore();
    ctx.save(); ctx.translate(30, -10); ctx.rotate(.9); poly(ctx, [0, 0, 70, -30, 60, 10], C.canvas); rect(ctx, 30, -14, 12, 10, '#e8c8e0', 2); ctx.restore();
    circle(ctx, 40, -20, 9, C.brass);
  }
}
function drawBomb(ctx, e, t) { circle(ctx, 0, 0, 9, '#2a2a3a'); line(ctx, [4, -7, 8, -13], '#c8a878', 2); circle(ctx, 9, -14, 2.5 + Math.sin(t * 40), '#ffd23a', 0); circle(ctx, -3, -3, 2.5, '#5a5a7a', 0); }
function drawBall(ctx) { circle(ctx, 0, 0, 7, '#5a5a6a', 2.5); circle(ctx, -2, -2, 2, '#9a9aaa', 0); }
function drawRocket(ctx, col, t, k = 0) { if (k > .5) ctx.rotate(Math.PI); rect(ctx, -4, -14, 8, 22, col, 2); poly(ctx, [-4, -14, 0, -22, 4, -14], '#fff', 2); circle(ctx, 0, 12, 4 + Math.sin(t * 50) * 1.5, '#ffd23a', 0); }

R.bosses.maestro_volo = (scene, x, y, opts = {}) => new MaestroVolo(scene, x, y, opts);
