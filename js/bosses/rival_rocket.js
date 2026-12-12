// STERLING MOONBUCK, Self-Made Visionary (Inherited). Age 5.
// Phase 1: a rival tycoon-warlord's mech beside a launch gantry. Phase 2: the rocket launches, taking the
// launch platform to orbit: zero-G drift, an oxygen timer, space junk.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, Minion, RED, ORANGE, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const C = { white: '#e8eef4', whiteS: '#b8c4d0', gold: '#ffc53d', goldS: '#c8962a', teal: '#3ab8b0', dark: '#2a3040', skin: '#f2c8a8', hair: '#e8c060', laser: '#ff3a6a', glass: 'rgba(160,230,255,.5)' };

const DEF = {
  id: 'rival_rocket', name: 'Sterling Moonbuck', title: 'Self-Made Visionary (Inherited)', age: 5,
  hp: 800, poise: 120, r: 36, mass: 60, speed: 120, armor: .15, height: 150, shadowW: 1.3,
  resist: { laser: .8, bullet: .85 }, phases: [.5], gap: [.85, .6], idleDist: 230, backOff: true, trophy: "Moonbuck's Commemorative NFT-Free Mug",
  defeatLine: 'Sterling Moonbuck has been acquired. By gravity.', bleed: 'sparks',
  moves: [
    { id: 'laser_sweep', w: 3, cd: 3 },
    { id: 'laser_burst', w: 2.5, min: 120 },
    { id: 'missile_barrage', w: 2.5, cd: 6 },
    { id: 'exhaust_zones', w: 1.5, cd: 11, maxPh: 1 },
    { id: 'drones', w: 2, cd: 18, maxPh: 1, can: b => b.minions().length < 2 },
    { id: 'jet_dash', w: 2, min: 150, cd: 4 },
    { id: 'stomp', w: 3, max: 100, maxPh: 1 },
    { id: 'space_junk', w: 2.5, ph: 2, cd: 5 },
    { id: 'solar_spin', w: 2, max: 170, ph: 2, cd: 6 },
  ],
  lines: {
    intro: ["Oh, you're the OTHER visionary. Cute. I have a ROCKET. Do you have a rocket? Didn't think so."],
    hurt: ['My shareholders felt that!', "That's coming out of YOUR valuation!", 'Stop being so POLITE about it!', 'Are you... an assistant? I have NINE of you. They are all worse.'],
    hitPlayer: ['Disrupted!', 'Synergy!', "That's called a pivot, sweetie."],
    stagger: ['Market correction! MARKET CORRECTION!', 'Somebody short my KNEES!'],
    parried: ['You parried a LASER? Who funds you?!'],
    blocked: ['Shields are so last quarter.'],
    phase2: ["Fine. If I can't beat you, I'll leave the PLANET. And take the floor with me.", 'T-minus NOW!'],
    death: ['This is... a strategic... exit...', 'Tell the board... I was... a genius...'],
  },
};

class RivalRocket extends Boss {
  constructor(scene, x, y, opts) { super(scene, x, y, opts, DEF); this.vis = {}; this.bubbleY = 190; this.minionCap = 2; this.zeroG = false; this.dv = { x: 0, y: 0 }; this.zp = null; this.o2 = null; }
  onAdd(scene) {
    super.onAdd(scene);
    this.gantry = scene.add(new Gantry(this, this.home.x, this.home.y - this.arenaRY + 70));
  }
  moveEnded() { super.moveEnded(); this.vis = {}; this.onWall = null; this.beams = null; }
  onAbort() { this.vis = {}; this.onWall = null; this.beams = null; }
  passive(dt, sc) {
    this.damageSmoke(dt, 0, -80, 'rgba(40,40,50,.6)');
    if (this.orbit && !sc.decals.includes(this.orbit)) sc.decals.unshift(this.orbit);
    if (this.zeroG && !this.dying) {
      this.z = 20 + Math.sin(this.t * 1.5) * 10;
      // oxygen timer: when it runs out the player starts suffocating (well, overheating — Hugh doesn't breathe; the CPU does)
      this.o2 -= dt;
      const p = this.target;
      if (p) {
        if (this.zp) { const ox = p.x - this.zp.x, oy = p.y - this.zp.y;
          if (Math.abs(ox) < 60 && Math.abs(oy) < 60) { const k = 1 - Math.exp(-dt * 1.6); this.dv.x = lerp(this.dv.x, ox / dt, k); this.dv.y = lerp(this.dv.y, oy / dt, k); p.x = this.zp.x + lerp(ox, this.dv.x * dt, .65); p.y = this.zp.y + lerp(oy, this.dv.y * dt, .65); } }
        this.zp = { x: p.x, y: p.y };
        if (this.o2 <= 0) { this.o2T = (this.o2T || 0) - dt; if (this.o2T <= 0) { this.o2T = .5; sc.hit({ owner: this, team: 'enemy', shape: 'circle', x: p.x, y: p.y, r: 4, dmg: Math.max(1, Math.round((p.maxHp || 100) * .025)), poise: 0, knock: 0, kind: 'laser', hitSet: new Set(), unblockable: true, hazard: true }); } }
      }
    }
  }
  idle(dt) { super.idle(dt); if (this.zeroG) { this.vx *= .98; this.vy *= .98; } }
  drawHud(ctx) {
    if (this.o2 == null || this.dying) return;
    const W = G.w, t = Math.max(0, this.o2), m = Math.floor(t / 60), s = Math.floor(t % 60), low = t < 15;
    ctx.save(); ctx.textAlign = 'center'; ctx.font = "30px 'Luckiest Guy', Nunito, sans-serif";
    const txt = t > 0 ? `COOLANT ${m}:${String(s).padStart(2, '0')}` : 'COOLANT DEPLETED — OVERHEATING';
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(txt, W / 2, 96); ctx.fillStyle = low && Math.sin(G.time * 10) > 0 ? '#ff3a4a' : '#8af0ff'; ctx.fillText(txt, W / 2, 96);
    ctx.font = 'italic 800 14px Nunito, sans-serif'; ctx.fillStyle = '#fff4dc'; ctx.strokeText('LOW ORBIT. Zero gravity. Mind your momentum.', W / 2, 118); ctx.fillText('LOW ORBIT. Zero gravity. Mind your momentum.', W / 2, 118);
    ctx.restore();
  }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { wave: 1 };
    this.say(this.lines.intro[0], 4); yield 2.6;
    this.vis = { thumbs: 1 }; G.sfx('laser'); yield .8; this.vis = {}; yield .3;
    this.invuln = 0; this.noStagger = false;
  }
  eyePos() { const s = Math.cos(this.face) < 0 ? -1 : 1; return { x: this.x + s * 22, y: this.y - 4 }; }
  // ---------------- moves ----------------
  *m_laser_sweep() {
    const p = this.target; if (!p) return; const base = this.angP(), dirS = rand() < .5 ? 1 : -1, arc = 1.8;
    const two = this.phase > 1;
    this.teleRed(.9, 'beam_wind'); this.vis = { charge: 1 };
    this.warnCone(this.x, this.y, base, arc, 620, .9, { red: true }); if (two) this.warnCone(this.x, this.y, base + Math.PI, arc, 620, .9, { red: true });
    if (rand() < .4) this.say('Behold: the Moonbeam™! Trademark pending!', 1.6);
    yield .9;
    let tick = 0, set = new Set(), reset = 0; G.sfx('laser');
    yield { t: 1.5, each: (dt, k) => {
      const a = base + (k - .5) * arc * dirS; this.face = a; this.beams = two ? [a, a + Math.PI] : [a];
      reset -= dt; if (reset <= 0) { reset = .3; set = new Set(); }
      tick -= dt; if (tick <= 0) { tick = .05; for (const b of this.beams) { const L = this.beamLen(b); this.hitLine(this.x, this.y, this.x + Math.cos(b) * L, this.y + Math.sin(b) * L, 14, 8, { kind: 'laser', unblockable: true, knock: 80, set, poise: 10 }); } }
    } };
    this.beams = null; this.exhaust(.6, null);
  }
  beamLen(a) { let d = 0; const m = this.scene.map; while (d < 700 && !m.shotBlocked(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d)) d += 12; return d; }
  *m_laser_burst() {
    for (let i = 0; i < 3; i++) {
      this.tele(.38, 'aim', '#ff9ad0'); this.vis = { charge: 1 };
      yield { t: .38, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 8, dt); } };
      G.sfx('laser'); this.shoot({ angle: this.angP(), speed: 820, dmg: 13, kind: 'laser', r: 5, color: C.laser, width: 6, life: 1.2, deflectable: true, y: this.y - 8 });
      yield .15;
    }
    this.vis = {}; yield .3;
  }
  *m_missile_barrage() {
    this.tele(.7, 'pods'); this.vis = { pods: 1 };
    this.say(rand() < .5 ? 'Missiles! Each one personally named after me!' : 'Incoming! That one\'s a Moonbuck VII.', 1.8);
    yield .7; const p = this.target; if (!p) return;
    const n = this.phase > 1 ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * .35 + (rand() - .5) * .1;
      this.shoot({ x: this.x + (i % 2 ? 18 : -18), y: this.y - 100, angle: a, speed: this.zeroG ? 190 : 240, dmg: 0, kind: 'explosion', r: 8, color: '#ff8a3a', life: 4.2, homing: { target: p, turn: this.zeroG ? 1.3 : 1.7 }, explode: { r: 52, dmg: 14 },
        draw: function (ctx) { ctx.rotate(this.angle); rect(ctx, -10, -4, 20, 8, C.white, 2, 3); poly(ctx, [10, -4, 16, 0, 10, 4], C.laser, 2); poly(ctx, [-10, -4, -14, -8, -14, 8, -10, 4], C.goldS, 1.5); circle(ctx, -15, 0, 3 + Math.random() * 2, '#ffb02e', 0); } });
      G.sfx('explosion', { vol: .15 }); yield .12;
    }
    this.vis = {}; yield .6;
  }
  *m_exhaust_zones() {
    const g = this.gantry; if (!g) return;
    this.tele(.5, 'remote'); this.vis = { remote: 1 }; this.say('ENGINE TEST in 3... 2... I never wait for 1.', 2);
    yield .5;
    const xs = [-1, 0, 1].map(i => g.x + i * 150 + (rand() - .5) * 40);
    for (const x of xs) this.warnLine(x, g.y, x, g.y + this.arenaRY * 2 - 80, 46, 1.6, { red: true });
    g.firing = 1.6 + 2.6;
    yield 1.6;
    for (const x of xs) for (let y = g.y + 30; y < g.y + this.arenaRY * 2 - 60; y += 60) this.hazard(x, y, 48, 2.6, { dps: 30, style: 'exhaust', kind: 'fire', extra: { tick: .25 } });
    this.scene.shake(10, 2.4); G.sfx('explosion');
    this.vis = {}; yield 1.0;
  }
  *m_drones() {
    this.tele(.5, 'pods'); this.vis = { pods: 1 }; yield .5;
    this.say(rand() < .5 ? 'Meet my interns. Unpaid. Armed.' : 'Drones! Deploy synergy!', 1.6);
    for (let i = 0; i < 2; i++) { const a = this.face + (i ? 1 : -1); this.summon('drone', this.x + Math.cos(a) * 80, this.y + Math.sin(a) * 80, makeDrone); }
    this.vis = {}; yield .8;
  }
  *m_jet_dash() {
    const a = this.angP(); this.face = a; const L = 420;
    this.tele(.55, 'dash_wind'); this.vis = { jets: 1 }; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 40, .55);
    yield .55;
    const set = new Set(); this.hitWall = false; this.onWall = () => { this.hitWall = true; }; G.sfx('dodge');
    yield { t: L / 620, until: () => this.hitWall, each: () => { this.vx = Math.cos(a) * 620; this.vy = Math.sin(a) * 620; this.vis = { jets: 2 }; this.hitCircle(this.x, this.y, 44, 18, { knock: 420, set }); this.scene.particles.push({ draw: puffDraw, x: this.x - Math.cos(a) * 30, y: this.y, z: 40, vx: -Math.cos(a) * 100, vy: -Math.sin(a) * 100, life: .4, max: .4, size: 14, color: '#ffb02e', grow: 1 }); } };
    this.onWall = null; if (this.zeroG) { this.vx *= .7; this.vy *= .7; } else { this.vx *= .1; this.vy *= .1; }
    this.vis = { stomp: 1 }; this.hitCircle(this.x, this.y, 95, 14, { knock: 400 }); this.ring(this.x, this.y, 95); this.scene.shake(8, .3); G.sfx('hit_heavy');
    yield .6;
  }
  *m_stomp() {
    this.tele(.5, 'stomp_wind'); this.vis = { lift: 1 }; this.warnCircle(this.x, this.y, 110, .5); yield .5;
    this.vis = {}; this.hitCircle(this.x, this.y, 110, 16, { knock: 460 }); this.ring(this.x, this.y, 110); this.scene.shake(10, .3); G.sfx('hit_heavy'); G.fx('dust', this.scene, this.x, this.y, { n: 16 });
    yield .5;
  }
  *m_space_junk() {
    this.tele(.6, 'remote'); this.vis = { remote: 1 }; this.say(rand() < .5 ? 'Satellites! I own most of the sky. Legally!' : 'Space junk! All mine! Recyclable? NO.', 1.8);
    yield .6;
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = rand() * TAU, R0 = this.arenaR - 30, sx = this.home.x + Math.cos(a) * R0, sy = this.home.y + Math.sin(a) * R0;
      const p = this.target, tx = p ? p.x + (rand() - .5) * 200 : this.home.x, ty = p ? p.y + (rand() - .5) * 200 : this.home.y, ang = angleTo(sx, sy, tx, ty);
      this.warnLine(sx, sy, sx + Math.cos(ang) * R0 * 2, sy + Math.sin(ang) * R0 * 2, 26, 1.0);
      this.later(1.0, () => this.shoot({ x: sx, y: sy, angle: ang, speed: 230, dmg: 16, kind: 'blunt', r: 22, color: '#aaa', life: 5, pierce: 99, knock: 380, draw: function (ctx, sc) { ctx.rotate(sc.time * 2); rect(ctx, -10, -10, 20, 20, '#9aa4b0', 2.5, 3); rect(ctx, -30, -6, 18, 12, '#3a7ab8', 2); rect(ctx, 12, -6, 18, 12, '#3a7ab8', 2); line(ctx, [0, -10, 0, -20], INK, 2); circle(ctx, 0, -22, 3, C.laser, 1.5); } }));
      yield .25;
    }
    this.vis = {}; yield .8;
  }
  *m_solar_spin() {
    this.teleRed(.8, 'spin_wind'); this.vis = { panels: 1 }; this.warnCircle(this.x, this.y, 135, .8, { red: true }); yield .8;
    let tick = 0; this.say('SOLAR SPIN! Renewable violence!', 1.4);
    yield { t: 1.4, each: (dt, k) => { this.vis = { panels: 1, spin: k * 18 }; const q = this.target; if (q) this.moveToward(q.x, q.y, 80, dt, 2); tick -= dt; if (tick <= 0) { tick = .25; this.hitCircle(this.x, this.y, 135, 10, { kind: 'laser', unblockable: true, knock: 300, poise: 15 }); G.sfx('swing'); } } };
    this.vis = {}; this.exhaust(1.0, 'Nauseous... in SPACE... worst investment...');
  }
  // ---------------- PHASE CHANGE: LIFT-OFF ----------------
  *onPhase() {
    this.say(this.lines.phase2[0], 3); this.vis = { remote: 1 };
    yield 1.0; this.say('T-minus NOW!', 1.4);
    this.gantry.launch(); G.sfx('explosion'); this.scene.shake(22, 3);
    for (const m of this.minions()) { m.loot = null; m.dead = true; G.fx('poof', this.scene, m.x, m.y, {}); }
    yield 1.6;
    this.orbit = new Orbit(this); this.scene.decals.unshift(this.orbit); this.zeroG = true; this.o2 = 95; this.flying = true;
    this.speed = 90; this.friction = 1.2;
    this.scene.cam.targetZoom = .75;
    this.pushWave(220, 380);
    yield 1.2; this.vis = {};
  }
  *deathSeq() {
    this.setPose('dying'); this.zeroG = false;
    for (let i = 0; i < 7; i++) { this.boom(this.x + (rand() - .5) * 70, this.y - rand() * 120, 30); yield .3; }
    this.setPose('dead'); this.o2 = null; yield 1;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) {
    const v = this.vis, P = this.pose, s = Math.cos(this.face) < 0 ? -1 : 1;
    // laser beams (world angle)
    if (this.beams) for (const b of this.beams) { const L = this.beamLen(b); ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.beginPath(); ctx.moveTo(s * 40, -100 - this.z); ctx.lineTo(Math.cos(b) * L, Math.sin(b) * L); ctx.stroke();
      ctx.strokeStyle = C.laser; ctx.lineWidth = 16 + Math.sin(t * 50) * 3; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
    if (P === 'dead') { ctx.scale(s, 1); ctx.rotate(-1.4); ctx.translate(-60, 0); }
    ctx.translate(0, -this.z);
    ctx.save(); ctx.scale(s * 1.2, 1.2);
    if (v.spin) ctx.scale(Math.cos(v.spin), 1);
    const walk = P === 'walk' ? Math.sin(t * 9) : 0, lift = v.lift ? 1 : 0;
    // solar panel wings
    if (v.panels) for (const k of [-1, 1]) { rect(ctx, k > 0 ? 24 : -84, -112, 60, 30, '#2a4a8a', 2.5, 2); for (let i = 1; i < 4; i++) line(ctx, [(k > 0 ? 24 : -84) + i * 15, -112, (k > 0 ? 24 : -84) + i * 15, -82], '#6a9ad8', 1.5); }
    // reverse-knee legs
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 14, -50); const sw = walk * k * 8 - (k > 0 ? lift * 14 : 0);
      tube(ctx, [0, 0, -12, 22 + sw * .3, 4, 46 + sw * .2], C.whiteS, 10); rect(ctx, -6, 42 + sw * .2, 20, 8, C.dark, 2.5, 3); ctx.restore(); }
    if (v.jets) { for (const k of [-1, 1]) { const L = v.jets > 1 ? 40 : 18; shape(ctx, '#ffb02e', c => { c.moveTo(k * 18 - 6, -60); c.lineTo(k * 18, -60 + L + Math.sin(t * 60) * 5); c.lineTo(k * 18 + 6, -60); c.closePath(); }, 2); } }
    // torso pod
    shape(ctx, C.white, c => { c.moveTo(-34, -60); c.quadraticCurveTo(-38, -120, 0, -124); c.quadraticCurveTo(38, -120, 34, -60); c.quadraticCurveTo(0, -48, -34, -60); });
    line(ctx, [-30, -70, 30, -70], C.gold, 4);
    // logo
    ctx.save(); ctx.translate(-14, -82); shape(ctx, C.gold, c => { c.moveTo(-6, 6); c.lineTo(-6, -6); c.lineTo(0, 0); c.lineTo(6, -6); c.lineTo(6, 6); }, 2.5); ctx.restore();
    cracks(ctx, this.hpFrac, 17, -28, -118, 56, 50);
    // missile pods on shoulders
    for (const k of [-1, 1]) { rect(ctx, k * 30 - 12, -132, 24, 26, C.whiteS, 2.5, 4); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) circle(ctx, k * 30 - 5 + i * 10, -125 + j * 11, 3.5, v.pods && Math.sin(t * 30 + i + j) > 0 ? '#ffb02e' : C.dark, 1.5); }
    // cockpit canopy with Sterling
    ctx.save(); ctx.translate(8, -104);
    circle(ctx, 0, 0, 20, C.dark);
    // Sterling: smug grin, swoopy blond hair, headset
    circle(ctx, 0, 4, 12, C.skin, 2.5);
    shape(ctx, C.hair, c => { c.moveTo(-13, 2); c.quadraticCurveTo(-10, -14, 6, -12); c.quadraticCurveTo(18, -10, 16, -2); c.quadraticCurveTo(8, -8, -13, 2); }, 2);
    line(ctx, [2, 2, 6, 1], INK, 2.5); line(ctx, [9, 1, 12, 2], INK, 2.5);
    shape(ctx, '#fff', c => { c.moveTo(1, 8); c.quadraticCurveTo(7, 14, 13, 8); c.closePath(); }, 2);
    line(ctx, [-11, 2, -6, 12, 4, 12], INK, 1.5); circle(ctx, 5, 12, 1.8, INK, 0);
    ctx.fillStyle = C.glass; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.fill(); ctx.strokeStyle = A.out; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(-8, -9, 6, 3, -.6, 0, TAU); ctx.fill();
    ctx.restore();
    // laser arm
    ctx.save(); ctx.translate(30, -84); ctx.rotate(v.charge ? -.1 : .3 + walk * .1);
    rect(ctx, -4, -8, 34, 16, C.whiteS, 2.5, 6); rect(ctx, 28, -6, 12, 12, C.dark, 2.5, 3);
    if (v.charge || this.telegraph > 0) circle(ctx, 42, 0, 5 + Math.sin(t * 40) * 2, C.laser, 2);
    ctx.restore();
    // other arm: remote / thumbs up
    ctx.save(); ctx.translate(-32, -84); ctx.rotate(v.remote || v.thumbs || v.wave ? -1.6 + (v.wave ? Math.sin(t * 10) * .4 : 0) : .4);
    rect(ctx, -6, -6, 12, 30, C.whiteS, 2.5, 5); circle(ctx, 0, 28, 8, C.white);
    if (v.remote) { rect(ctx, -4, 30, 8, 14, C.dark, 2, 2); circle(ctx, 0, 34, 2, '#ff3a3a', 0); }
    ctx.restore();
    ctx.restore();
  }
}

// Launch gantry + rocket at the top edge of the arena. Blocks movement; in phase 2 the rocket lifts off.
class Gantry extends Entity {
  constructor(b, x, y) { super({ x, y, r: 46, body: true, mass: Infinity, solid: false, autoMove: false, layer: 1 }); this.b = b; this.launchT = -1; this.firing = 0; this.rz = 0; }
  launch() { this.launchT = 0; }
  update(dt, sc) {
    if (this.firing > 0) { this.firing -= dt; for (let i = 0; i < 3; i++) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 50, y: this.y + 10, vx: (rand() - .5) * 120, vy: 200 + rand() * 200, life: .7, max: .7, size: 22, color: rand() < .5 ? '#ffb02e' : 'rgba(240,240,240,.7)', grow: 1, drag: 1 }); }
    if (this.launchT >= 0) {
      this.launchT += dt; this.rz = Math.max(0, this.launchT - .6) ** 2 * 260;
      if (this.launchT < 4) for (let i = 0; i < 4; i++) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y + 10, vx: (rand() - .5) * 400, vy: (rand() - .2) * 200, life: 1.2, max: 1.2, size: 26, color: rand() < .4 ? '#ffb02e' : 'rgba(240,240,240,.75)', grow: 1, drag: 1.5, top: true });
    }
  }
  draw(ctx, sc) {
    A.flash = false; A.out = INK; const t = sc.time;
    // tower lattice
    rect(ctx, 36, -320, 26, 330, null, 3); for (let y = -310; y < 0; y += 26) { line(ctx, [36, y, 62, y + 26], '#c8302a', 3); line(ctx, [62, y, 36, y + 26], '#c8302a', 3); }
    line(ctx, [36, -320, 36, 10], '#c8302a', 5); line(ctx, [62, -320, 62, 10], '#c8302a', 5);
    if (this.launchT < 0) { line(ctx, [36, -220, 20, -220], '#c8302a', 4); line(ctx, [36, -120, 20, -120], '#c8302a', 4); }
    // pad
    rect(ctx, -60, -10, 130, 20, '#6a6a7a', 3, 4);
    if (this.rz > 2000) return;
    // the rocket (with his face painted on it)
    ctx.save(); ctx.translate(0, -this.rz);
    if (this.launchT >= 0 || this.firing > 0) { shape(ctx, '#ffb02e', c => { c.moveTo(-14, -6); c.quadraticCurveTo(0, 80 + Math.sin(t * 40) * 10, 14, -6); c.closePath(); }); shape(ctx, '#fff2a0', c => { c.moveTo(-7, -6); c.quadraticCurveTo(0, 40, 7, -6); c.closePath(); }, 0); }
    poly(ctx, [-20, -20, -34, 0, -20, -6], '#c8302a'); poly(ctx, [20, -20, 34, 0, 20, -6], '#c8302a');
    shape(ctx, C.white, c => { c.moveTo(-20, -6); c.lineTo(-20, -220); c.quadraticCurveTo(0, -290, 20, -220); c.lineTo(20, -6); c.closePath(); });
    line(ctx, [-20, -60, 20, -60], C.gold, 4); line(ctx, [-20, -200, 20, -200], '#c8302a', 4);
    circle(ctx, 0, -150, 11, C.skin, 2.5); shape(ctx, C.hair, c => { c.moveTo(-11, -152); c.quadraticCurveTo(-6, -166, 8, -162); c.quadraticCurveTo(12, -156, 11, -150); c.quadraticCurveTo(0, -158, -11, -152); }, 2); line(ctx, [-4, -144, 4, -144], INK, 2);
    ctx.font = "900 12px Nunito"; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.save(); ctx.translate(0, -100); ctx.rotate(-Math.PI / 2); ctx.fillText('MOONBUCK', 0, 4); ctx.restore();
    ctx.restore();
  }
}
// The "low orbit" backdrop: darkens the arena, scrolls stars and shows Earth curving below.
class Orbit {
  constructor(b) { this.b = b; this.x = b.home.x; this.y = b.home.y; this.life = 1e9; this.fade = 1; this.k = 0; this.t = 0; this.stars = []; for (let i = 0; i < 140; i++) this.stars.push({ x: (rand() - .5) * 2400, y: (rand() - .5) * 2000, s: 1 + rand() * 2.5 }); }
  draw(ctx) {
    const o = this, b = o.b; o.t += 1 / 60; o.k = b.dead ? Math.max(0, o.k - .02) : Math.min(1, o.k + .01); if (b.dead && o.k <= 0) o.life = 0;
    const t = o.t; ctx.globalAlpha = o.k * .55; ctx.fillStyle = '#0a0818'; ctx.fillRect(-1400, -1200, 2800, 2400);
    ctx.globalAlpha = o.k * .9; ctx.fillStyle = '#fff';
    for (const s of o.stars) { const x = ((s.x + t * 30 * s.s) % 2400 + 2400) % 2400 - 1200; ctx.fillRect(x, s.y, s.s, s.s); }
    ctx.globalAlpha = o.k * .35; ctx.fillStyle = '#3a8ad8'; ctx.beginPath(); ctx.arc(0, 2600, 2000, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
  }
}
function makeDrone(scene, x, y) {
  const m = new Minion({ x, y, r: 12, maxHp: 60, speed: 170, ranged: true, dmg: 9, kind: 'drone', name: 'Drone', shotKind: 'laser', shotColor: '#ff3a6a', flying: true });
  m.draw = function (ctx, sc) {
    const t = sc.time; A.flash = this.flash > 0; A.out = this.telegraph > 0 ? '#ffec5c' : INK;
    ctx.translate(0, -30 + Math.sin(t * 6) * 4);
    ellipse(ctx, 0, 0, 16, 7, C.white); ellipse(ctx, 0, -4, 8, 6, '#3a4050');
    circle(ctx, 0, -4, 3, this.telegraph > 0 ? '#ff3a6a' : '#3ab8b0', 0);
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 16, -4); ctx.scale(Math.sin(t * 50), 1); line(ctx, [-8, 0, 8, 0], INK, 2); ctx.restore(); }
    A.flash = false; A.out = INK;
  };
  return m;
}

R.bosses.rival_rocket = (scene, x, y, opts = {}) => new RivalRocket(scene, x, y, opts);
