// GENERAL TANTRUM, Supreme Commander of Feelings. Age 4.
// Phase 1: a tank with a short-tempered general in the hatch. Phase 2: hops out in a mech-suit and throws a tantrum.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, RED, ORANGE, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const C = { olive: '#6a7a3a', oliveS: '#4a5a28', oliveD: '#34401c', tread: '#2e2a30', treadL: '#4a464e', skin: '#f2b090', red: '#e0364c', gold: '#ffc53d', cap: '#4a5a28', glass: 'rgba(190,230,255,.45)' };

const DEF = {
  id: 'general_tantrum', name: 'General Tantrum', title: 'Supreme Commander of Feelings', age: 4,
  hp: 800, poise: 140, r: 50, mass: 300, speed: 95, armor: .2, height: 110, shadowW: 1.5,
  resist: { bullet: .7, pierce: .7, explosion: 1.3 }, phases: [.45], gap: [.85, .55], idleDist: 230, backOff: true, trophy: "General Tantrum's Participation Medal",
  defeatLine: 'General Tantrum has been honourably discharged. Into a nap.', bleed: 'sparks',
  moves: [
    { id: 'cannon_shell', w: 3, min: 80, maxPh: 1 },
    { id: 'mg_sweep', w: 2, maxPh: 1, cd: 4 },
    { id: 'mines', w: 1.6, maxPh: 1, cd: 9 },
    { id: 'airstrike', w: 1.8, cd: 9 },
    { id: 'ram', w: 2, min: 140, maxPh: 1, cd: 5 },
    { id: 'pivot', w: 4, max: 110, maxPh: 1, cd: 3 },
    { id: 'ground_pound', w: 3, max: 220, ph: 2, cd: 2 },
    { id: 'rocket_fist', w: 3, min: 110, ph: 2, cd: 2.5 },
    { id: 'flail', w: 3, max: 130, ph: 2 },
    { id: 'jump_slam', w: 2, min: 160, ph: 2, cd: 4 },
    { id: 'sulk', w: b => b.moodMoves >= 5 ? 40 : 0, ph: 2 },
  ],
  lines: {
    intro: ['YOU! Robot! Drop and give me TWENTY! ...Twenty WHAT? I DON\'T KNOW! I\'M ANGRY!'],
    hurt: ['That is INSUBORDINATION!', 'I will have you COURT-MARTIALED!', 'Stop saying "per my last message"!', 'Do NOT apologise! It makes it WORSE!'],
    hitPlayer: ['HA! Tactics!', 'That is what I call STRATEGY!', 'Somebody give me a MEDAL!'],
    stagger: ['I am... regrouping!', 'Strategic... wobble...'],
    parried: ['That is NOT in the rules of engagement!'],
    blocked: ['Blocking is for COWARDS and SENSIBLE PEOPLE!'],
    phase2: ['My TANK! That was a GIFT from my MOTHER!', 'Right. RIGHT. Suit up. Suit UP!'],
    death: ['I demand... a recount...', 'Tell my mother... I was... a good boy...'],
  },
};

class GeneralTantrum extends Boss {
  constructor(scene, x, y, opts) { super(scene, x, y, opts, DEF); this.vis = {}; this.turA = 0; this.mech = false; this.moodMoves = 0; this.bubbleY = 150; this.minionCap = 0; }
  moveEnded() { super.moveEnded(); this.vis = {}; this.z = 0; this.airborne = false; this.untargetable = false; this.onWall = null; this.aiming = 0; if (this.mech && this.lastMove !== 'sulk') this.moodMoves++; }
  onAbort() { this.vis = {}; this.z = 0; this.airborne = false; this.untargetable = false; this.onWall = null; this.aiming = 0; }
  passive(dt, sc) {
    const p = this.target;
    if (p && !this.lockTur) { const a = angleTo(this.x, this.y, p.x, p.y); this.turA += clamp(angleDiff(this.turA, a), -2.2 * dt, 2.2 * dt); }
    this.damageSmoke(dt, 0, -50, 'rgba(40,36,40,.6)');
    // tread marks
    if (!this.mech && Math.hypot(this.vx, this.vy) > 30 && rand() < dt * 10) { const f = this.face; for (const s of [-1, 1]) sc.decals.push({ x: this.x - Math.sin(f) * 30 * s, y: this.y + Math.cos(f) * 30 * s, life: 6, fade: 2, draw: (ctx) => { ctx.rotate(f); ctx.fillStyle = 'rgba(30,25,30,.25)'; ctx.fillRect(-6, -5, 12, 10); } }); }
    if (this.phase > 1 && rand() < dt * 3) { const s = Math.cos(this.face) < 0 ? -1 : 1; sc.particles.push({ draw: puffDraw, x: this.x + s * 14, y: this.y, z: 120, vx: s * 30, vy: 0, vz: 40, gz: 1, life: .7, max: .7, size: 8, color: 'rgba(255,255,255,.7)', grow: 1, top: true }); }
  }
  idle(dt) {
    if (this.mech) return super.idle(dt);
    const p = this.target; if (!p) return;
    // tank: turn hull toward a mid-range orbit point, then drive
    const d = this.distP(), a0 = angleTo(p.x, p.y, this.x, this.y) + .6, w = this.inArena(p.x + Math.cos(a0) * 240, p.y + Math.sin(a0) * 240, 70);
    const want = angleTo(this.x, this.y, w.x, w.y); this.face += clamp(angleDiff(this.face, want), -2 * dt, 2 * dt);
    if (dist(this.x, this.y, w.x, w.y) > 40) this.drive(Math.cos(this.face), Math.sin(this.face), 90, dt, 3);
    this.setPose(d > 0 ? 'drive' : 'idle');
  }
  *approach() { yield { t: .6, each: dt => this.idle(dt) }; this.recoverT = 0; }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { pop: 0 };
    yield { t: .8, each: (dt, k) => { this.vis = { pop: k }; } };
    this.say(this.lines.intro[0], 3.6); this.vis = { pop: 1, megaphone: 1 };
    yield 2.4; G.sfx('roar'); this.scene.shake(6, .4); this.vis = {}; yield .4;
    this.invuln = 0; this.noStagger = false;
  }
  // ---------------- PHASE 1: TANK ----------------
  *m_cannon_shell() {
    const n = rand() < .4 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      this.aiming = .9; this.tele(.9, 'aim', ORANGE);
      yield { t: .9, each: dt => { this.aiming -= dt; } };
      const p = this.target; if (!p) break;
      const len = Math.min(dist(this.x, this.y, p.x, p.y), 600), tx = this.x + Math.cos(this.turA) * len, ty = this.y + Math.sin(this.turA) * len;
      G.sfx('gunshot_heavy'); this.scene.shake(8, .25); G.fx('muzzle', this.scene, this.x + Math.cos(this.turA) * 80, this.y - 30 + Math.sin(this.turA) * 80, { angle: this.turA });
      this.vx -= Math.cos(this.turA) * 120; this.vy -= Math.sin(this.turA) * 120; this.vis = { recoil: 1 };
      this.lob(tx, ty, .75, { sx: this.x + Math.cos(this.turA) * 80, sy: this.y + Math.sin(this.turA) * 80, sz: 30, h: 50, r: 90, draw: drawShell, onLand: (sc, x, y) => { this.blast(x, y, 90, 22); for (let k = 0; k < 6; k++) sc.decals.push({ x: x + (rand() - .5) * 40, y: y + (rand() - .5) * 30, life: 8, fade: 3, draw: drawScorch }); } });
      yield .4;
    }
  }
  *m_mg_sweep() {
    const p = this.target; if (!p) return; const base = this.angP(), arc = 1.5, dirS = rand() < .5 ? 1 : -1;
    this.lockTur = true; this.turA = base - arc / 2 * dirS; this.warnCone(this.x, this.y, base, arc, 480, .75); this.tele(.75, 'mg', ORANGE);
    this.say(rand() < .5 ? 'SUPPRESSING FIRE! I am VERY suppressed!' : 'Rat-a-tat! RAT-A-TAT!', 1.4);
    yield .75; let f = 0;
    yield { t: 1.4, each: (dt, k) => { this.turA = base + (k - .5) * arc * dirS; f -= dt; if (f <= 0) { f = .065; this.shoot({ x: this.x + Math.cos(this.turA) * 40, y: this.y - 6 + Math.sin(this.turA) * 40, angle: this.turA + (rand() - .5) * .06, speed: 600, dmg: 6, kind: 'bullet', r: 4, color: '#ffe066', width: 4, life: 1.4 }); G.sfx('gunshot', { vol: .25 }); } } };
    this.lockTur = false; yield .3;
  }
  *m_mines() {
    this.tele(.4, 'drive'); this.say(rand() < .5 ? 'MINES! Mine mine mine! All MINE!' : 'Deploying explosive opinions!', 1.6);
    let drop = 0, ang = this.face; const turn = (rand() < .5 ? 1 : -1) * 1.6;
    yield { t: 2.0, each: (dt) => { ang += turn * dt; this.face = ang; this.drive(Math.cos(ang), Math.sin(ang), 170, dt, 5); drop -= dt;
      if (drop <= 0) { drop = .38; if (this.scene.entities.filter(e => e instanceof Mine && !e.dead).length < 10) this.scene.add(new Mine(this.x - Math.cos(ang) * 60, this.y - Math.sin(ang) * 60, this)); } } };
    yield .3;
  }
  *m_airstrike() {
    this.tele(1.0, 'radio'); this.vis = { radio: 1 }; this.say(rand() < .5 ? 'AIR SUPPORT! Now! ...Please! NOW!' : 'Mother? Send the planes. Yes, ALL of them.', 1.8);
    yield 1.0; const p = this.target; if (!p) return;
    const lines = this.phase > 1 ? 2 : (rand() < .5 ? 2 : 1);
    for (let L = 0; L < lines; L++) {
      const a = rand() * Math.PI + L * Math.PI / 2, R0 = this.arenaR, cx = L === 0 ? p.x : this.home.x, cy = L === 0 ? p.y : this.home.y;
      const sx = cx - Math.cos(a) * R0, sy = cy - Math.sin(a) * R0, n = Math.floor(R0 * 2 / 70);
      for (let i = 0; i <= n; i++) {
        const x = sx + Math.cos(a) * i * 70, y = sy + Math.sin(a) * i * 70; if (dist(x, y, this.home.x, this.home.y) > this.arenaR - 30) continue;
        const delay = 1.1 + i * .09 + L * .4; this.warnCircle(x, y, 58, delay, { red: false });
        this.later(delay, () => { this.blast(x, y, 58, 16, { sfx: 'explosion' }); this.scene.decals.push({ x, y, life: 8, fade: 3, draw: drawScorch }); });
      }
    }
    this.vis = {}; yield .6;
  }
  *m_ram() {
    const p = this.target; if (!p) return;
    this.tele(.7, 'rev'); this.say('FULL SPEED AHEAD! And left a bit!', 1.2);
    yield { t: .7, each: dt => { const a = this.angP(); this.face += clamp(angleDiff(this.face, a), -3 * dt, 3 * dt); this.vx = (rand() - .5) * 40; } };
    const a = this.face, L = 560; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 56, .35); yield .35;
    const set = new Set(); this.hitWall = false; this.onWall = () => { this.hitWall = true; };
    yield { t: L / 420, until: () => this.hitWall, each: () => { this.vx = Math.cos(a) * 420; this.vy = Math.sin(a) * 420; this.hitCircle(this.x + Math.cos(a) * 40, this.y + Math.sin(a) * 40, 50, 24, { knock: 600, set, unblockable: true, poise: 60 }); } };
    this.onWall = null; this.vx *= .1; this.vy *= .1;
    if (this.hitWall) { this.scene.shake(14, .4); G.sfx('hit_heavy'); this.exhaust(1.6, 'WHO PUT THAT THERE?! I want its NAME!'); } else yield .5;
  }
  *m_pivot() {
    this.tele(.5, 'rev'); this.warnCircle(this.x, this.y, 125, .5); yield .5;
    const set = new Set(), f0 = this.face; G.sfx('swing_heavy');
    yield { t: .5, each: (dt, k) => { this.face = f0 + k * TAU; this.hitCircle(this.x, this.y, 125, 16, { knock: 520, set }); } };
    G.fx('dust', this.scene, this.x, this.y, { n: 20 }); yield .5;
  }
  // ---------------- PHASE CHANGE ----------------
  *onPhase() {
    this.say(this.lines.phase2[0], 2.4); this.vis = { pop: 1 };
    yield { t: 1.4, each: () => { if (rand() < .25) this.boom(this.x + (rand() - .5) * 90, this.y - rand() * 40, 26); } };
    this.boom(this.x, this.y - 20, 100); this.scene.shake(20, .7);
    this.scene.add(new TankWreck(this.x, this.y, this.face, this.turA));
    this.mech = true; this.r = 26; this.mass = 20; this.height = 120; this.speed = 140; this.knockResist = .8; this.shadowW = 1.2; this.bubbleY = 170;
    this.maxPoise = this.poise = 90; this.resist = { explosion: 1.2 }; this.armor = .15;
    this.y += 90; this.z = 0; this.setPose('roar'); this.vis = { stomp: 1 };
    yield .6; G.sfx('roar'); this.say(this.lines.phase2[1], 2.2); this.pushWave(220, 520);
    yield 1.4; this.vis = {};
  }
  // ---------------- PHASE 2: MECH TANTRUM ----------------
  *m_ground_pound() {
    this.tele(.6, 'pound_wind'); this.vis = { arms: 1 };
    yield { t: .6, each: (dt, k) => { this.z = Math.sin(k * Math.PI / 2) * 40; } };
    this.z = 0; this.vis = { arms: -1 }; G.sfx('explosion'); this.scene.shake(14, .4); G.fx('dust', this.scene, this.x, this.y, { n: 24 });
    // three expanding shockwave rings: roll through them
    for (let i = 0; i < 3; i++) this.scene.add(new Shockring(this, this.x, this.y, i * .3, 340, 13));
    this.hitCircle(this.x, this.y, 70, 20, { knock: 500 });
    yield .9;
  }
  *m_rocket_fist() {
    const n = rand() < .5 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const a = this.angP(); this.face = a; this.tele(.6, 'fist_wind'); this.vis = { fist: -1 };
      this.warnLine(this.x, this.y, this.x + Math.cos(a) * 480, this.y + Math.sin(a) * 480, 26, .6);
      yield .6;
      this.vis = { fist: 1, noFist: i % 2 ? 'L' : 'R' }; G.sfx('explosion', { vol: .3 });
      this.scene.add(new Fist(this, a, i % 2));
      yield .5;
    }
    yield .6;
  }
  *m_flail() {
    this.say(rand() < .5 ? 'NOT! FAIR! NOT! FAIR!' : 'I! AM! VERY! CALM!', 1.6);
    for (let i = 0; i < 4; i++) {
      const wt = i ? .22 : .45; this.tele(wt, 'flail_wind'); this.vis = { arms: i % 2 ? 1 : -1 };
      yield { t: wt, each: dt => { const p = this.target; if (p) this.faceToward(p.x, p.y, 4, dt); } };
      this.vx += Math.cos(this.face) * 260; this.vy += Math.sin(this.face) * 260; G.sfx('swing_heavy');
      this.hitArc(105, 2.0, 14, { knock: 340 }); this.vis = { arms: i % 2 ? -1 : 1 };
      yield .14;
    }
    this.exhaust(.7, null);
  }
  *m_jump_slam() {
    const p = this.target; if (!p) return; this.noStagger = true;
    this.tele(.4, 'pound_wind'); yield .4;
    const tx = p.x, ty = p.y, sx = this.x, sy = this.y; this.airborne = true; this.untargetable = true;
    this.warnCircle(tx, ty, 110, 1.0, { red: true }); this.teleRed(1.0, 'jump'); G.sfx('explosion', { vol: .3 });
    yield { t: 1.0, each: (dt, k) => { this.x = lerp(sx, tx, k); this.y = lerp(sy, ty, k); this.z = Math.sin(k * Math.PI) * 260; this.vx = this.vy = 0; } };
    this.z = 0; this.airborne = false; this.untargetable = false; this.noStagger = false;
    this.hitCircle(tx, ty, 110, 26, { knock: 600, unblockable: true, poise: 60 }); this.scene.shake(16, .5); G.sfx('explosion'); this.ring(tx, ty, 110); G.fx('dust', this.scene, tx, ty, { n: 24 });
    this.scene.add(new Shockring(this, tx, ty, 0, 240, 10));
    this.exhaust(.8, null);
  }
  *m_sulk() {
    this.moodMoves = 0; this.setPose('sulk'); this.vis = { sulk: 1 }; this.vuln = true;
    this.say(rand() < .5 ? 'I WANT MY TANK BACK.' : "*sniff* ...nobody EVER lets me win...", 2.2);
    yield 2.0; this.vuln = false; this.vis = {}; G.sfx('roar'); this.say('...RIGHT. Where were we.', 1.2); yield .3;
  }
  onBeforeHit(info) { if (this.vuln && info.dmg) info.dmg *= 1.3; return null; }
  *deathSeq() {
    this.setPose('dying'); this.vis = { sulk: 1 };
    for (let i = 0; i < 6; i++) { this.boom(this.x + (rand() - .5) * 60, this.y - rand() * 100, 30); yield .3; }
    this.setPose('dead'); yield 1;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) { if (this.mech) return this.drawMech(ctx, t); this.drawTank(ctx, t, this.vis); }
  drawTank(ctx, t, v, wreck) {
    const spd = Math.hypot(this.vx, this.vy);
    ctx.scale(1.25, 1.25);
    ctx.save(); ctx.translate(0, -16); ctx.rotate(this.face);
    // treads
    for (const sy of [-1, 1]) { rect(ctx, -66, sy * 38 - 13, 132, 26, C.tread, 3, 10); const off = (t * spd * .3) % 14; ctx.save(); ctx.beginPath(); ctx.rect(-64, sy * 38 - 11, 128, 22); ctx.clip(); for (let x = -70 + off; x < 70; x += 14) line(ctx, [x, sy * 38 - 11, x, sy * 38 + 11], C.treadL, 3); ctx.restore(); }
    // hull
    poly(ctx, [-60, -30, 56, -30, 70, -18, 70, 18, 56, 30, -60, 30], C.olive);
    rect(ctx, -54, -24, 40, 48, C.oliveS, 2, 4); for (let i = 0; i < 3; i++) circle(ctx, -46 + i * 12, -18, 2.5, C.oliveD, 0);
    // star emblem
    ctx.save(); ctx.translate(40, 0); ctx.rotate(-this.face); poly(ctx, starPts(10, 4.5), C.gold, 2); ctx.restore();
    cracks(ctx, wreck ? .1 : this.hpFrac, 9, -50, -24, 100, 48);
    ctx.restore();
    // turret (rotates to aim)
    ctx.save(); ctx.translate(0, -30); ctx.rotate(this.turA);
    const rc = (v.recoil || 0) * 8;
    rect(ctx, 20 - rc, -7, 76, 14, C.oliveS, 3, 4); rect(ctx, 86 - rc, -9, 14, 18, C.oliveD, 2.5, 3);
    if (!wreck) { rect(ctx, 14, 16, 30, 6, C.oliveD, 2); } // coax MG
    ellipse(ctx, 0, 0, 38, 30, C.olive); ellipse(ctx, -6, 0, 22, 18, C.oliveS, 2);
    ctx.restore();
    if (wreck) return;
    // the general in the hatch (upright)
    const pop = v.pop ?? 1;
    ctx.save(); ctx.translate(-4, -40 - pop * 14);
    ctx.save(); ctx.beginPath(); ctx.rect(-40, -80, 80, 80); ctx.clip();
    this.drawGeneral(ctx, t, v, Math.cos(this.turA) < 0 ? -1 : 1, true);
    ctx.restore(); ctx.restore();
    ellipse(ctx, -4, -38, 20, 8, C.oliveD); // hatch rim
    if (this.aiming > 0) { ctx.save(); ctx.globalAlpha = .5 + .5 * Math.sin(t * 40); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.moveTo(Math.cos(this.turA) * 100, -30 + Math.sin(this.turA) * 100); ctx.lineTo(Math.cos(this.turA) * 600, -30 + Math.sin(this.turA) * 600); ctx.stroke(); ctx.restore(); }
  }
  drawGeneral(ctx, t, v, s, inHatch) {
    ctx.save(); ctx.scale(s, 1);
    const angry = this.phase > 1 ? 1 : .6, puff = Math.sin(t * 9) * 1.5;
    // torso with medals
    ellipse(ctx, 0, -6, 16, 14, C.cap); line(ctx, [-6, -18, -6, 6], C.gold, 2);
    for (let i = 0; i < 4; i++) { rect(ctx, 2 + (i % 2) * 6, -14 + (i >> 1) * 7, 5, 4, ['#e0364c', '#3a7ab8', '#ffc53d', '#8aff5a'][i], 1.5); }
    // head: round, red with rage
    ctx.translate(0, -28);
    const face = `rgb(${242},${Math.round(176 - 110 * angry + puff * 6)},${Math.round(144 - 100 * angry)})`;
    circle(ctx, 0, 0, 15, face);
    // cap with braid
    shape(ctx, C.cap, c => { c.moveTo(-16, -5); c.quadraticCurveTo(-14, -22, 2, -22); c.quadraticCurveTo(18, -22, 17, -6); c.closePath(); });
    rect(ctx, -2, -10, 22, 5, C.oliveD, 2, 2); line(ctx, [-14, -7, 16, -7], C.gold, 2.5); poly(ctx, starPts(4, 2).map((q, i) => q + (i % 2 ? -15 : 2)), C.gold, 1);
    // furious eyes and moustache
    eye(ctx, 3, 0, 4.5, { lx: .5, angry: 1, browW: 4, brow: true });
    eye(ctx, 11, 0, 4, { lx: .5, angry: 1, browW: 4, brow: true });
    shape(ctx, '#6a4a3a', c => { c.moveTo(2, 7); c.quadraticCurveTo(10, 3, 18, 8); c.quadraticCurveTo(10, 11, 2, 7); }, 2);
    // shouting mouth
    ellipse(ctx, 10, 11, 4, 2.5 + Math.abs(Math.sin(t * 10)) * 2, '#6a1a2a', 2);
    // steam from ears
    if (angry > .7) for (let i = 0; i < 2; i++) { const k = (t * 2 + i * .5) % 1; ctx.globalAlpha = 1 - k; circle(ctx, -16 - k * 10, -4 - k * 16, 3 + k * 5, '#fff', 0); ctx.globalAlpha = 1; }
    if (v.megaphone) { ctx.save(); ctx.translate(18, 8); poly(ctx, [0, -3, 18, -9, 18, 9, 0, 3], '#e0e0e8'); ctx.restore(); }
    if (v.radio) { rect(ctx, 14, -2, 7, 14, '#3a3a3a', 2, 2); line(ctx, [20, -2, 24, -12], INK, 2); }
    ctx.restore();
  }
  drawMech(ctx, t) {
    const v = this.vis, P = this.pose, s = Math.cos(this.face) < 0 ? -1 : 1;
    if (P === 'dead') { ctx.scale(s, 1); ctx.rotate(-1.4); ctx.translate(-50, 10); }
    ctx.translate(0, -this.z);
    ctx.save(); ctx.scale(s * 1.2, 1.2);
    const walk = P === 'walk' ? Math.sin(t * 10) : 0, sulk = v.sulk;
    if (sulk) ctx.translate(0, 14);
    // legs (stubby hydraulic)
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 12, -20); ctx.rotate(walk * k * .3); rect(ctx, -7, 0, 14, 18, C.oliveS, 2.5, 3); rect(ctx, -10, 16, 22, 8, C.oliveD, 2.5, 3); ctx.restore(); }
    // chassis
    rect(ctx, -26, -64, 52, 46, C.olive, 3, 10); rect(ctx, -18, -56, 36, 18, C.oliveS, 2, 4);
    cracks(ctx, this.hpFrac, 13, -22, -60, 44, 36);
    ctx.save(); ctx.translate(14, -32); poly(ctx, starPts(7, 3), C.gold, 2); ctx.restore();
    // exhaust pipes
    rect(ctx, -30, -76, 8, 18, C.oliveD, 2.5, 2);
    // glass bubble cockpit with the General
    ctx.save(); ctx.translate(0, -62); ctx.scale(.85, .85); this.drawGeneral(ctx, t, v, 1, false); ctx.restore();
    ellipse(ctx, 0, -86, 24, 24, null, 3); ctx.fillStyle = C.glass; ctx.beginPath(); ctx.arc(0, -86, 24, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(-10, -96, 6, 3, -.6, 0, TAU); ctx.fill();
    // huge fists
    const arms = v.arms || 0;
    const fist = (side) => {
      const gone = v.noFist === (side > 0 ? 'R' : 'L');
      ctx.save(); ctx.translate(side * 30, -48);
      ctx.rotate(side > 0 ? (v.fist === -1 ? -.8 : v.fist === 1 ? 0 : arms * -.9 * side) : arms * .9);
      if (sulk) ctx.rotate(side * .6);
      rect(ctx, -6, -4, 12, 26, C.oliveS, 2.5, 4);
      if (!gone) { rect(ctx, -14, 18, 28, 24, C.olive, 3, 8); line(ctx, [-8, 24, -8, 36], C.oliveD, 2); line(ctx, [0, 24, 0, 36], C.oliveD, 2); line(ctx, [8, 24, 8, 36], C.oliveD, 2); }
      else { circle(ctx, 0, 24, 6, '#ff8a2a', 2); }
      ctx.restore();
    };
    fist(-1); fist(1);
    if (sulk) { for (let i = 0; i < 2; i++) { const k = (t * 1.5 + i * .5) % 1; circle(ctx, 8 + i * 8, -84 + k * 20, 2.5, '#8ad8ff', 1.5); } }
    ctx.restore();
  }
}
const starPts = (R0, r0) => { const o = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU - Math.PI / 2, rr = i % 2 ? r0 : R0; o.push(Math.cos(a) * rr, Math.sin(a) * rr); } return o; };

class Mine extends Entity {
  constructor(x, y, b) { super({ x, y, r: 12, body: false, solid: false, autoMove: false, layer: 0, shadow: false }); this.b = b; this.arm = 1.0; this.fuse = -1; this.life = 16; }
  update(dt, sc) {
    if (this.b.dying) { this.dead = true; return; }
    this.life -= dt; if (this.arm > 0) { this.arm -= dt; return; }
    const p = sc.player;
    if (this.fuse < 0 && (this.life <= 0 || (p && !p.dead && dist(p.x, p.y, this.x, this.y) < 46 + p.r))) { this.fuse = .45; G.sfx('ui_click'); }
    if (this.fuse > 0) { this.fuse -= dt; if (this.fuse <= 0) { this.dead = true; this.b.blast(this.x, this.y, 72, 18); } }
  }
  draw(ctx, sc) {
    A.flash = false; A.out = INK; const t = sc.time;
    ctx.fillStyle = 'rgba(255,80,60,.12)'; ctx.beginPath(); ctx.ellipse(0, 0, 46, 38, 0, 0, TAU); ctx.fill();
    ellipse(ctx, 0, 0, 12, 8, C.oliveD); ellipse(ctx, 0, -3, 8, 5, C.oliveS, 2);
    const blink = this.fuse > 0 ? Math.sin(t * 50) > 0 : this.arm <= 0 && Math.sin(t * 6) > .3;
    circle(ctx, 0, -5, 3, blink ? '#ff3a3a' : '#5a1a1a', 1.5);
  }
}
class Shockring extends Entity {
  constructor(b, x, y, delay, maxR, dmg) { super({ x, y, r: 10, body: false, solid: false, autoMove: false, layer: 0, shadow: false }); this.b = b; this.delay = delay; this.R = 30; this.maxR = maxR; this.dmg = dmg; this.set = new Set(); }
  update(dt, sc) {
    if (this.delay > 0) { this.delay -= dt; return; }
    this.R += 300 * dt; if (this.R > this.maxR) { this.dead = true; return; }
    const p = sc.player; if (p && !p.dead && !this.set.has(p)) { const d = dist(p.x, p.y, this.x, this.y); if (Math.abs(d - this.R) < 16 + p.r * .5) this.b.hitCircle(p.x, p.y, 2, this.dmg, { knock: 380, set: this.set, kind: 'blunt', unparryable: true }); }
  }
  draw(ctx) {
    if (this.delay > 0) return; const k = this.R / this.maxR;
    ctx.globalAlpha = 1 - k * .7; ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.ellipse(0, 0, this.R, this.R * .8, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 6; ctx.stroke(); ctx.globalAlpha = 1;
  }
}
class Fist extends Entity {
  constructor(b, a, side) { super({ x: b.x + Math.cos(a) * 30, y: b.y + Math.sin(a) * 30, r: 16, body: false, solid: false, autoMove: false, layer: 2, shadow: false }); this.b = b; this.a = a; this.d = 0; this.back = false; this.set = new Set(); this.ox = b.x; this.oy = b.y; this.z = 50; }
  update(dt, sc) {
    const b = this.b; if (b.dying) { this.dead = true; return; }
    if (!this.back) { this.d += 620 * dt; if (this.d > 480 || sc.map.shotBlocked(this.x, this.y)) { this.back = true; this.set = new Set(); G.fx('impact', sc, this.x, this.y, {}); } this.x = this.ox + Math.cos(this.a) * this.d; this.y = this.oy + Math.sin(this.a) * this.d; }
    else { const a = angleTo(this.x, this.y, b.x, b.y); this.x += Math.cos(a) * 560 * dt; this.y += Math.sin(a) * 560 * dt; this.a = a + Math.PI; if (dist(this.x, this.y, b.x, b.y) < 30) { this.dead = true; b.vis.noFist = null; } }
    b.hitCircle(this.x, this.y, 20, 16, { knock: 420, set: this.set, kind: 'blunt' });
    if (rand() < .8) sc.particles.push({ draw: puffDraw, x: this.x, y: this.y, z: 50, vx: 0, vy: 0, life: .4, max: .4, size: 10, color: rand() < .5 ? '#ffb02e' : 'rgba(80,80,80,.5)', grow: 1 });
  }
  draw(ctx, sc) { A.flash = false; A.out = INK; ctx.translate(0, -50); ctx.rotate(this.a); rect(ctx, -14, -12, 28, 24, C.olive, 3, 8); for (let i = -1; i <= 1; i++) line(ctx, [8, i * 7, 14, i * 7], C.oliveD, 2); circle(ctx, -18, 0, 6, '#ff8a2a', 2); }
}
class TankWreck extends Entity {
  constructor(x, y, face, tur) { super({ x, y, r: 50, body: false, solid: false, autoMove: false, layer: 1 }); this.face = face; this.turA = tur + .8; this.vis = {}; this.hpFrac = .1; this.vx = this.vy = 0; }
  update(dt, sc) { if (rand() < dt * 3) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y - 30, vx: 0, vy: -40, life: 1.4, max: 1.4, size: 16, color: 'rgba(40,36,40,.55)', grow: 1, top: true }); }
  draw(ctx, sc) { A.flash = false; A.out = INK; GeneralTantrum.prototype.drawTank.call(this, ctx, sc.time, {}, true); }
}
function drawShell(ctx, e, t) { ellipse(ctx, 0, 0, 9, 6, '#3a3a3a'); circle(ctx, -6, 0, 4, '#ffb02e', 0); }
function drawScorch(ctx) { ctx.fillStyle = 'rgba(30,20,20,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 12, 0, 0, TAU); ctx.fill(); }

R.bosses.general_tantrum = (scene, x, y, opts = {}) => new GeneralTantrum(scene, x, y, opts);
