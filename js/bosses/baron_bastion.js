// BARON BASTION, Lord of the Walking Fortress. Age 1.
// Phase 1: a siege tower on enormous chicken legs. Phase 2: the tower breaks; the tiny baron fights with a huge lance.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, Minion, RED, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const C = { wood: '#b07a42', woodS: '#83552c', woodD: '#5e3b1e', iron: '#7c8494', ironS: '#525a68', leg: '#c9a06a', foot: '#f0a020', red: '#d8344a', cloth: '#3a6ad0', gold: '#ffc53d', skin: '#f4c09a', plume: '#e0364c' };

const DEF = {
  id: 'baron_bastion', name: 'Baron Bastion', title: 'Lord of the Walking Fortress (Est. Last Tuesday)', age: 1,
  hp: 820, poise: 150, r: 62, mass: 200, speed: 55, armor: .1, height: 250, shadowW: 1.3,
  resist: { fire: 1.5, blunt: 1.2, pierce: .7, bullet: .8 },
  phases: [.45], gap: [1.0, .55], idleDist: 110, trophy: "The Baron's Spare Plume",
  defeatLine: 'Baron Bastion has been downsized.',
  moves: [
    { id: 'ram_charge', w: 2.5, min: 90, maxPh: 1, cd: 5 },
    { id: 'crossbow_volley', w: 2.5, min: 110, maxPh: 1, cd: 4 },
    { id: 'boiling_oil', w: 3, max: 170, maxPh: 1, cd: 5 },
    { id: 'catapult', w: 2, maxPh: 1, cd: 7 },
    { id: 'stomp', w: 2.5, max: 120, maxPh: 1 },
    { id: 'pike_wall', w: 2, max: 80, maxPh: 1, cd: 4 },
    { id: 'summon_men', w: 3, maxPh: 1, cd: 26, can: b => b.minions().length < 2 && b.t > 12 },
    { id: 'lance_charge', w: 3, min: 110, ph: 2, cd: 2.5 },
    { id: 'thrust_combo', w: 3, max: 170, ph: 2 },
    { id: 'vault', w: 2, min: 70, ph: 2, cd: 5 },
    { id: 'spin', w: 2, max: 140, ph: 2, cd: 5 },
    { id: 'crossbow_snipe', w: 2, min: 200, ph: 2, cd: 4 },
    { id: 'backstep', w: 2, max: 70, ph: 2, cd: 3 },
  ],
  lines: {
    intro: ['HALT! You stand before Bastion Keep! Mobile edition!', 'A tin knight! Men! ...Man! Whoever is in here!'],
    hurt: ['My load-bearing planks!', 'That was a listed building!', "Stop saying 'per my records'!", "You can't APOLOGISE to masonry!"],
    hitPlayer: ['Ha! Medieval engineering!', 'Feel the weight of nobility!', 'Was that your warranty? Void now!'],
    stagger: ['The legs! The LEGS are buckling!', "Gerald, you're on the wrong pedal!"],
    parried: ['How dare you parry a baron!', 'That is NOT in the code of chivalry!'],
    blocked: ['Coward! Block like a gentleman! ...wait.'],
    phase2: ['Fine! FINE! I shall do it MYSELF!', 'Do not laugh at my height. It is a NOBLE height.'],
    death: ['Tell the peasants... I was six foot tall...', 'Put it on... my tab...'],
  },
};

class BaronBastion extends Boss {
  constructor(scene, x, y, opts) { super(scene, x, y, opts, DEF); this.vis = {}; this.minionCap = 2; this.bubbleY = 270; this.small = false; }
  moveEnded() { super.moveEnded(); this.vis = {}; this.z = 0; this.airborne = false; this.untargetable = false; this.onWall = null; }
  onAbort() { this.vis = {}; this.z = 0; this.airborne = false; this.untargetable = false; this.onWall = null; }
  passive(dt) { this.damageSmoke(dt, 0, this.small ? -30 : -150); }
  idle(dt) {
    if (!this.small) return super.idle(dt);
    // tiny baron: circle-strafe at mid range like a duellist
    const p = this.target; if (!p) return; this.faceToward(p.x, p.y, 6, dt);
    const d = this.distP(), a = angleTo(p.x, p.y, this.x, this.y) + .9 * (this.strafeDir || 1);
    if (rand() < dt * .4) this.strafeDir = -(this.strafeDir || 1);
    this.moveToward(p.x + Math.cos(a) * 150, p.y + Math.sin(a) * 150, d > 260 ? 200 : 120, dt, 5); this.setPose('walk');
  }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { peek: 1 };
    yield .6; this.say(this.lines.intro[0], 3.2); this.vis = { peek: 1, wave: 1 };
    yield 1.6; this.vis = { lift: 1 }; yield .3; this.scene.shake(10, .4); G.sfx('hit_heavy'); this.ring(this.x, this.y, 180); this.vis = {};
    yield 1.0; this.invuln = 0; this.noStagger = false;
  }
  // ---------------- PHASE 1: the tower ----------------
  *m_ram_charge() {
    const a = this.angP(); this.face = a; const L = 540;
    this.tele(.9, 'ram_wind'); this.vis = { ram: -1 };
    this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 62, .9);
    this.say(rand() < .5 ? 'RAMMING SPEED, GERALD!' : 'Battering ram! Ram... battering!', 1.4);
    yield .9;
    this.setPose('charge'); this.vis = { ram: 1, run: 1 }; const set = new Set(); this.hitWall = false; this.onWall = () => { this.hitWall = true; };
    G.sfx('swing_heavy');
    yield { t: L / 360, until: () => this.hitWall, each: () => { this.vx = Math.cos(a) * 360; this.vy = Math.sin(a) * 360; this.hitCircle(this.x + Math.cos(a) * 50, this.y + Math.sin(a) * 30, 62, 26, { knock: 600, set, poise: 60 }); if (rand() < .4) G.fx('dust', this.scene, this.x, this.y, { n: 2 }); } };
    this.onWall = null; this.vx *= .1; this.vy *= .1;
    if (this.hitWall) { this.scene.shake(16, .5); G.sfx('hit_heavy'); G.fx('dust', this.scene, this.x + Math.cos(a) * 60, this.y, { n: 30 }); this.boulderRain(3); this.exhaust(2.2, 'Who built this wall?! ...Oh. Me.'); }
    else { this.vis = { ram: .3 }; yield .7; }
  }
  boulderRain(n) { for (let i = 0; i < n; i++) { const p = this.randomArenaPoint(80); this.lob(p.x, p.y, 1.1 + rand() * .5, { sx: p.x, sy: p.y - 10, sz: 300, h: 40, r: 45, draw: drawBoulderSmall, onLand: (sc, x, y) => this.blast(x, y, 45, 10, { kind: 'blunt', color: '#a08a6a' }) }); } }
  *m_crossbow_volley() {
    for (let w = 0; w < 3; w++) {
      this.tele(.45, 'windows'); this.vis = { win: 1 }; yield .45;
      const p = this.target; if (!p) break; const base = this.angP();
      G.sfx('bow');
      for (let i = -1.5; i <= 1.5; i++) { const sy = this.y - 120 + (i % 2) * 30; this.shoot({ x: this.x + Math.cos(this.face) * 30, y: this.y - 20, angle: base + i * .16 + (w - 1) * .05, speed: 430, dmg: 9, kind: 'pierce', r: 5, color: '#e8d8a8', width: 3, deflectable: true, life: 2.2, draw: drawBolt }); }
      yield .35;
    }
    this.vis = {}; yield .3;
  }
  *m_boiling_oil() {
    const a = this.angP(); this.face = a; const x = this.x + Math.cos(a) * 85, y = this.y + Math.sin(a) * 70;
    this.tele(1.0, 'oil_wind'); this.vis = { pour: .3 }; this.warnCircle(x, y, 120, 1.0);
    if (rand() < .4) this.say('Mind the soup!', 1.2);
    yield 1.0;
    this.setPose('pour'); this.vis = { pour: 1 }; G.sfx('fire');
    this.hitCircle(x, y, 120, 22, { kind: 'fire', knock: 200 });
    for (let i = 0; i < 20; i++) { const a2 = rand() * TAU, r2 = rand() * 100; this.scene.particles.push({ draw: puffDraw, x: x + Math.cos(a2) * r2, y: y + Math.sin(a2) * r2 * .8, vx: 0, vy: -40, life: .8, max: .8, size: 14, color: 'rgba(240,240,240,.6)', grow: 1, drag: 1, top: true }); }
    this.hazard(x, y, 105, 6, { dps: 10, style: 'oil', kind: 'fire' });
    yield .9;
  }
  *m_catapult() {
    this.tele(.7, 'cat_wind'); this.vis = { cat: -1 }; yield .7;
    this.setPose('cat'); const p = this.target; if (!p) return;
    const n = 4;
    for (let i = 0; i < n; i++) {
      const tx = i === 0 ? p.x : p.x + (rand() - .5) * 260, ty = i === 0 ? p.y : p.y + (rand() - .5) * 220;
      const q = this.inArena(tx, ty, 50);
      this.vis = { cat: 1 }; G.sfx('swing_heavy');
      this.lob(q.x, q.y, 1.4, { sy: this.y - 60, sz: 220, h: 260, r: 70, draw: drawBoulder, spin: 4, onLand: (sc, x, y) => { this.blast(x, y, 70, 18, { kind: 'blunt', color: '#a08a6a' }); G.fx('dust', sc, x, y, { n: 16 }); } });
      yield .3; this.vis = { cat: -1 }; yield .15;
    }
    yield .5;
  }
  *m_stomp() {
    this.tele(.65, 'stomp_wind'); this.vis = { lift: 1 }; this.warnCircle(this.x, this.y, 140, .65); yield .65;
    this.vis = { lift: -.3 }; this.hitCircle(this.x, this.y, 140, 16, { knock: 480 }); this.scene.shake(12, .35); G.sfx('hit_heavy'); this.ring(this.x, this.y, 140); G.fx('dust', this.scene, this.x, this.y, { n: 20 });
    yield .6;
  }
  *m_pike_wall() {
    this.tele(.38, 'pike_wind'); this.vis = { pikes: .2 }; yield .38;
    this.vis = { pikes: 1 }; G.sfx('swing'); this.hitCircle(this.x, this.y, 108, 12, { kind: 'pierce', knock: 380 });
    yield .5; this.vis = { pikes: .4 }; yield .3;
  }
  *m_summon_men() {
    this.tele(.5, 'door'); this.vis = { door: 1 }; yield .5;
    this.say(rand() < .5 ? 'MEN-AT-ARMS! Arms! Use your arms!' : 'Reinforcements! On double pay! ...Single pay!', 2);
    for (let i = 0; i < 2; i++) { const a = this.face + (i ? .6 : -.6); this.summon('man_at_arms', this.x + Math.cos(a) * 90, this.y + Math.sin(a) * 90, makeSoldier); }
    yield 1.0;
  }
  // ---------------- PHASE CHANGE ----------------
  *onPhase() {
    this.vis = { shake: 1 }; this.say('Gerald? GERALD! The tower is— oh no.', 2);
    yield { t: 1.3, each: () => { if (rand() < .3) this.boom(this.x + (rand() - .5) * 100, this.y - rand() * 200, 30); } };
    this.boom(this.x, this.y - 100, 90); this.scene.shake(20, .8);
    // planks fly, tower becomes a burning wreck at this spot
    this.scene.add(new TowerWreck(this.x, this.y, this));
    for (let i = 0; i < 4; i++) { const a = rand() * TAU; this.hazard(this.x + Math.cos(a) * 120, this.y + Math.sin(a) * 90, 36, 7, { dps: 9 }); }
    this.small = true; this.r = 16; this.mass = 4; this.height = 64; this.speed = 230; this.shadowW = 1;
    this.maxPoise = this.poise = 60; this.armor = .15; this.resist = { poise: 1 }; this.knockResist = .5; this.bubbleY = 120;
    this.y += 90; this.z = 0;
    this.pushWave(200, 500);
    this.setPose('roar'); this.vis = { brandish: 1 };
    yield .6; this.say(this.lines.phase2[1], 2.6); yield 1.4;
    this.vis = {};
  }
  // ---------------- PHASE 2: the tiny baron ----------------
  *m_lance_charge() {
    const a = this.angP(); this.face = a; const L = 560;
    this.tele(.6, 'couch'); this.vis = { couch: 1 }; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 30, .6);
    yield .6;
    this.setPose('charge'); const set = new Set(); this.hitWall = false; this.onWall = () => { this.hitWall = true; }; G.sfx('swing_heavy');
    yield { t: L / 640, until: () => this.hitWall, each: () => { this.vx = Math.cos(a) * 640; this.vy = Math.sin(a) * 640; this.vis = { couch: 1, run: 1 }; this.hitLine(this.x, this.y, this.x + Math.cos(a) * 170, this.y + Math.sin(a) * 170, 18, 24, { kind: 'pierce', knock: 500, set, poise: 50 }); } };
    this.onWall = null; this.vx *= .2; this.vy *= .2;
    if (this.hitWall) { this.scene.shake(10, .3); G.sfx('hit_heavy'); this.exhaust(1.5, 'Lance... stuck... in... wall.'); }
    else { this.setPose('skid'); yield .55; }
  }
  *m_thrust_combo() {
    const n = 3 + (rand() < .4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const wt = i === 0 ? .45 : .26; this.tele(wt, 'thrust_wind'); this.vis = { thrust: -1 };
      yield { t: wt, each: dt => { const p = this.target; if (p) this.faceToward(p.x, p.y, 5, dt); } };
      const a = this.face; this.vis = { thrust: 1 }; G.sfx('swing');
      this.vx += Math.cos(a) * 240; this.vy += Math.sin(a) * 240;
      this.hitLine(this.x, this.y, this.x + Math.cos(a) * 195, this.y + Math.sin(a) * 195, 16, 13, { kind: 'pierce', knock: 220 });
      yield .16;
    }
    this.vis = {}; yield .4;
  }
  *m_vault() {
    const p = this.target; if (!p) return; this.noStagger = true;
    this.tele(.5, 'vault_wind'); this.vis = { plant: 1 }; yield .5;
    const tx = p.x, ty = p.y, sx = this.x, sy = this.y; this.airborne = true; this.untargetable = true;
    this.warnCircle(tx, ty, 95, 1.0, { red: true }); this.teleRed(1.0, 'vault'); G.sfx('dodge');
    if (rand() < .5) this.say('HUP!', .9);
    yield { t: 1.0, each: (dt, k) => { this.x = lerp(sx, tx, k); this.y = lerp(sy, ty, k); this.z = Math.sin(k * Math.PI) * 220; this.vx = this.vy = 0; this.vis = { vaultK: k }; } };
    this.z = 0; this.airborne = false; this.untargetable = false; this.noStagger = false;
    this.hitCircle(tx, ty, 95, 24, { knock: 520, unblockable: true, poise: 50 }); this.scene.shake(12, .4); G.sfx('hit_heavy'); this.ring(tx, ty, 95); G.fx('dust', this.scene, tx, ty, { n: 18 });
    this.exhaust(1.2, rand() < .5 ? 'Stuck the landing! ...Not the lance.' : 'Nobody saw that wobble.');
  }
  *m_spin() {
    this.teleRed(.75, 'spin_wind'); this.vis = { spinA: 0 }; this.warnCircle(this.x, this.y, 150, .75, { red: true }); yield .75;
    this.setPose('spin'); let tick = 0; G.sfx('swing_heavy');
    yield { t: 1.1, each: (dt, k) => { this.vis = { spinA: k * TAU * 3 }; const p = this.target; if (p) this.moveToward(p.x, p.y, 90, dt); tick -= dt; if (tick <= 0) { tick = .28; this.hitCircle(this.x, this.y, 150, 10, { knock: 300, unblockable: true, poise: 20 }); G.sfx('swing'); } } };
    this.vis = { dizzy: 1 }; this.exhaust(.9, 'Wheeeee— urp.');
  }
  *m_crossbow_snipe() {
    for (let i = 0; i < 2; i++) {
      this.tele(.6, 'aim'); this.vis = { xbow: 1 };
      const p = this.target; if (!p) break; let a = this.angP();
      yield { t: .6, each: dt => { a = this.angP(); this.face = a; } };
      G.sfx('bow'); this.shoot({ angle: a, speed: 720, dmg: 15, kind: 'pierce', r: 5, color: '#e8d8a8', width: 3, deflectable: true, life: 1.6, y: this.y - 20, draw: drawBolt });
      yield .35;
    }
    this.vis = {};
  }
  *m_backstep() {
    const a = this.angP() + Math.PI; G.sfx('dodge'); this.setPose('hop');
    yield { t: .3, each: (dt, k) => { this.vx = Math.cos(a) * 420; this.vy = Math.sin(a) * 420; this.z = Math.sin(k * Math.PI) * 26; } };
    this.z = 0; if (rand() < .5) this.say('Ha! Footwork!', 1); yield .1;
    this.recoverT = 0;
  }
  *deathSeq() {
    this.setPose('dying'); this.vis = {}; this.say(this.lines.death[Math.floor(rand() * 2)], 3.5);
    yield 1.4; this.vis = { fall: 1 }; G.sfx('hit_heavy'); yield 1.2; this.setPose('dead'); yield .6;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) {
    if (this.small) return this.drawBaron(ctx, t);
    const v = this.vis, s = Math.cos(this.face) < 0 ? -1 : 1, P = this.pose;
    ctx.scale(s * 1.15, 1.15);
    if (v.shake) ctx.translate(Math.sin(t * 60) * 3, 0);
    const walk = P === 'walk' || v.run ? Math.sin(t * (v.run ? 16 : 6)) : 0;
    const lift = v.lift || 0, bob = Math.abs(walk) * -6 - lift * 14 + Math.sin(t * 2) * 1.5;
    // chicken legs (far pair darker)
    this.drawLeg(ctx, -32, walk * 10, C.woodD, lift * .5); this.drawLeg(ctx, 28, -walk * 10, C.woodD, lift);
    ctx.translate(0, bob);
    // pike wall spikes behind body
    if (v.pikes) for (let i = 0; i < 7; i++) { const a = Math.PI + i / 6 * Math.PI, L = 30 + 60 * v.pikes; line(ctx, [Math.cos(a) * 40, -80 + Math.sin(a) * 30, Math.cos(a) * (40 + L), -80 + Math.sin(a) * (30 + L * .4)], C.woodD, 5); }
    // side face (depth)
    poly(ctx, [52, -44, 66, -56, 58, -212, 46, -200], C.woodS);
    // front face
    poly(ctx, [-52, -44, 52, -44, 46, -200, -46, -200], C.wood);
    for (let i = -2; i <= 2; i++) line(ctx, [i * 20, -46, i * 18, -198], C.woodS, 2);
    // iron bands with rivets
    for (const y of [-70, -150]) { const w = lerp(52, 46, (-y - 44) / 156); rect(ctx, -w - 2, y - 6, w * 2 + 4, 12, C.iron, 2.5); for (let x = -w + 8; x < w; x += 16) circle(ctx, x, y, 2, C.ironS, 0); }
    // damage: missing planks
    if (this.hpFrac < .8) poly(ctx, [-30, -120, -14, -122, -16, -96, -32, -100], '#2a1a10', 2.5);
    if (this.hpFrac < .6) poly(ctx, [18, -180, 34, -178, 30, -160, 14, -164], '#2a1a10', 2.5);
    cracks(ctx, this.hpFrac, 3, -40, -190, 80, 140);
    // door / drawbridge
    const door = v.door || 0;
    rect(ctx, -18, -96, 36, 50, '#2a1a10', 2.5, 4);
    if (door < 1) rect(ctx, -18, -96, 36, 50 * (1 - door), C.woodS, 2.5, 4);
    if (door >= 1) { line(ctx, [-18, -46, -24, -8], C.iron, 2); line(ctx, [18, -46, 24, -8], C.iron, 2); poly(ctx, [-18, -46, 18, -46, 26, -6, -26, -6], C.woodS); }
    // arrow-slit windows (crossbows pop out)
    for (const [wx, wy] of [[-26, -128], [24, -128], [0, -176]]) {
      rect(ctx, wx - 5, wy - 14, 10, 28, '#1b1426', 2, 4);
      if (v.win) { line(ctx, [wx, wy, wx + 24, wy + 4], C.woodD, 4); line(ctx, [wx + 18, wy - 6, wx + 18, wy + 12], C.woodD, 3); if (this.telegraph > 0) circle(ctx, wx + 25, wy + 4, 3 + Math.sin(t * 30) * 1.5, '#fff8b0', 0); }
    }
    // battlements & top
    poly(ctx, [-46, -200, 46, -200, 58, -212, -34, -212], C.woodS);
    for (let i = 0; i < 5; i++) rect(ctx, -46 + i * 20, -222, 14, 22, C.wood, 2.5);
    // the baron peeking out (comically small, big plume)
    const peek = v.peek || (P === 'idle' ? .6 + .4 * Math.sin(t * 1.3) : 1);
    ctx.save(); ctx.translate(-4, -214 - peek * 12);
    this.drawBaronHead(ctx, t, .8, v.wave);
    ctx.restore();
    for (let i = 0; i < 2; i++) rect(ctx, -26 + i * 40, -222, 14, 22, C.wood, 2.5); // front merlons overlap head
    // banner with his own portrait
    line(ctx, [-40, -222, -40, -270], C.woodD, 3);
    shape(ctx, C.red, c => { c.moveTo(-40, -270); c.quadraticCurveTo(-20, -264 + Math.sin(t * 5) * 3, -2, -268); c.lineTo(-4, -246); c.quadraticCurveTo(-20, -244 + Math.sin(t * 5 + 1) * 3, -40, -248); c.closePath(); }, 2.5);
    circle(ctx, -21, -257, 6, C.skin, 2); line(ctx, [-26, -254, -16, -254], INK, 2);
    // catapult on the roof
    const ca = (v.cat ?? 0) * 1.1 - .3;
    ctx.save(); ctx.translate(26, -214); rect(ctx, -10, -6, 20, 8, C.woodD, 2);
    ctx.rotate(-Math.PI / 2 + ca); line(ctx, [0, 0, 56, 0], C.woodD, 6); ellipse(ctx, 58, 0, 10, 7, C.woodS, 2.5);
    if ((v.cat ?? -1) < 0) circle(ctx, 58, -2, 8, '#8a8070', 2.5);
    ctx.restore();
    // cauldron boom
    const pour = v.pour || 0;
    line(ctx, [40, -186, 78, -192], C.woodD, 5);
    ctx.save(); ctx.translate(80, -178); ctx.rotate(pour * 1.2);
    line(ctx, [0, -14, 0, -4], INK, 2); ellipse(ctx, 0, 4, 16, 12, '#3a3440'); ellipse(ctx, 0, -4, 14, 5, '#7a5a20', 2);
    if (pour > .8) { tube(ctx, [12, 0, 24, 30, 28, 150], '#5a4020', 10); }
    ctx.restore();
    if (rand() < .2) this.scene.particles.push({ draw: puffDraw, x: this.x + 80 * s, y: this.y + bob - 190, vx: 0, vy: -30, life: .8, max: .8, size: 8, color: 'rgba(240,240,240,.5)', grow: 1, drag: 1 });
    // battering ram with a ram's head
    const rx = (v.ram || 0) * 30;
    line(ctx, [20, -96, 30 + rx, -74], INK, 2); line(ctx, [44, -98, 64 + rx, -74], INK, 2);
    tube(ctx, [10 + rx, -72, 96 + rx, -72], C.woodS, 16);
    ctx.save(); ctx.translate(104 + rx, -72);
    ellipse(ctx, 0, 0, 16, 13, C.iron); shape(ctx, C.ironS, c => { c.arc(-2, -8, 10, Math.PI, Math.PI * 2.4); }, 3);
    circle(ctx, 8, -3, 2.5, '#ffec5c', 0); ellipse(ctx, 14, 4, 4, 3, C.ironS, 2);
    ctx.restore();
    // near legs
  }
  drawLeg(ctx, x, swing, col, lift) {
    ctx.save(); ctx.translate(x + swing, 0);
    tube(ctx, [0, -50, -8 + swing * .3, -24 - lift * 10, 2, -4 - lift * 14], C.leg, 13); ellipse(ctx, 0, -48, 12, 8, C.woodD);
    const fy = -2 - lift * 14; for (const a of [-.5, 0, .5]) line(ctx, [2, fy, 2 + Math.cos(a) * 16, fy + 3 + Math.sin(a) * 6], C.foot, 5);
    ctx.restore();
  }
  drawBaronHead(ctx, t, k = 1, wave) {
    ctx.save(); ctx.scale(k, k);
    // plume
    shape(ctx, C.plume, c => { c.moveTo(-2, -22); c.quadraticCurveTo(-30, -60 + Math.sin(t * 6) * 4, -10, -64); c.quadraticCurveTo(10, -50, 4, -22); c.closePath(); });
    // helmet
    shape(ctx, C.iron, c => { c.moveTo(-14, 0); c.quadraticCurveTo(-16, -28, 0, -28); c.quadraticCurveTo(16, -28, 14, 0); c.closePath(); });
    rect(ctx, -10, -14, 20, 10, C.skin, 2, 3);
    circle(ctx, -4, -9, 2.5, INK, 0); circle(ctx, 5, -9, 2.5, INK, 0);
    // magnificent moustache
    shape(ctx, '#5a3a20', c => { c.moveTo(0, -4); c.quadraticCurveTo(-10, -2, -16, -8); c.quadraticCurveTo(-12, 2, 0, 0); c.quadraticCurveTo(12, 2, 16, -8); c.quadraticCurveTo(10, -2, 0, -4); }, 2);
    if (wave) { const a = Math.sin(t * 12) * .4; line(ctx, [12, -4, 22 + Math.cos(a) * 4, -24], C.cloth, 5); circle(ctx, 22, -26, 4, C.skin, 2); }
    ctx.restore();
  }
  drawBaron(ctx, t) {
    const v = this.vis, P = this.pose, s = Math.cos(this.face) < 0 ? -1 : 1;
    if (P === 'dead' || v.fall) return this.drawBaronDead(ctx, t, s);
    ctx.translate(0, -this.z); ctx.scale(1.45, 1.45);
    const walk = P === 'walk' || P === 'charge' ? Math.sin(t * 22) : 0;
    // lance: world-angle (not flipped)
    const la = v.spinA != null ? this.face + v.spinA : v.plant ? this.face + 1.2 * s : this.face;
    const thrust = (v.thrust || 0) * 22 + (v.couch ? 10 : 0);
    const lanceBehind = Math.sin(la) < -.2;
    const drawLance = () => {
      ctx.save(); ctx.translate(0, -26); ctx.rotate(la); ctx.translate(thrust - 20, 0);
      shape(ctx, '#e8e0d0', c => { c.moveTo(20, -6); c.lineTo(112, -2); c.lineTo(130, 0); c.lineTo(112, 2); c.lineTo(20, 6); c.closePath(); });
      ctx.save(); ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(112, -2); ctx.lineTo(112, 2); ctx.lineTo(20, 6); ctx.clip();
      ctx.fillStyle = F(C.red); for (let x = 20; x < 112; x += 22) { ctx.beginPath(); ctx.moveTo(x, -8); ctx.lineTo(x + 12, -8); ctx.lineTo(x + 4, 8); ctx.lineTo(x - 8, 8); ctx.fill(); } ctx.restore();
      ellipse(ctx, 22, 0, 6, 12, C.iron, 2.5);
      if (this.telegraph > 0 && this.telegraphColor !== RED) circle(ctx, 128, 0, 4 + Math.sin(t * 30) * 2, '#fff8b0', 0);
      ctx.restore();
    };
    if (lanceBehind) drawLance();
    ctx.save(); ctx.scale(s, 1);
    // cape
    shape(ctx, C.cloth, c => { c.moveTo(-6, -40); c.quadraticCurveTo(-22 - walk * 4, -18, -18, -4); c.lineTo(2, -6); c.closePath(); });
    // legs
    line(ctx, [-4, -14, -6 - walk * 5, -1], INK, 6); line(ctx, [4, -14, 6 + walk * 5, -1], INK, 6);
    line(ctx, [-4, -14, -6 - walk * 5, -1], C.iron, 3); line(ctx, [4, -14, 6 + walk * 5, -1], C.iron, 3);
    // body: barrel chest armour
    ellipse(ctx, 0, -24, 13, 14, C.iron); line(ctx, [-9, -26, 9, -26], C.ironS, 2); rect(ctx, -4, -34, 8, 8, C.gold, 2, 2);
    // head (oversized helmet)
    ctx.translate(0, -42 + Math.sin(t * 5) * 1); this.drawBaronHead(ctx, t, 1.05);
    if (this.staggerT > 0 || v.dizzy) { ctx.font = '900 14px Nunito'; ctx.fillStyle = '#fff'; }
    ctx.restore();
    if (!lanceBehind) drawLance();
  }
  drawBaronDead(ctx, t, s) {
    ctx.scale(s * 1.45, 1.45);
    line(ctx, [-60, -4, 90, -8], INK, 10); line(ctx, [-60, -4, 90, -8], '#e8e0d0', 5);
    ellipse(ctx, 0, -10, 16, 10, C.iron); ctx.save(); ctx.translate(20, -12); ctx.rotate(1.4); this.drawBaronHead(ctx, t, .9); ctx.restore();
    line(ctx, [-12, -8, -20, -24], C.iron, 5); line(ctx, [-6, -8, -10, -26], C.iron, 5);
  }
}

// static burning wreck left when the tower collapses (decor, not solid)
class TowerWreck extends Entity {
  constructor(x, y, b) { super({ x, y, r: 60, body: false, solid: false, autoMove: false, layer: 1 }); this.t = 0; }
  update(dt, sc) { this.t += dt; if (rand() < dt * 3) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 80, y: this.y - 40, vx: 0, vy: -40, life: 1.4, max: 1.4, size: 16, color: 'rgba(60,50,60,.5)', grow: 1, drag: 1, top: true }); }
  draw(ctx) {
    A.flash = false; A.out = INK;
    poly(ctx, [-70, 0, -50, -40, -10, -60, 30, -50, 70, -10, 60, 6, -60, 8], C.woodD);
    for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(-50 + i * 20, -20 - (i % 3) * 12); ctx.rotate(-.6 + i * .3); rect(ctx, -26, -5, 52, 10, i % 2 ? C.wood : C.woodS, 2.5); ctx.restore(); }
    rect(ctx, 10, -40, 40, 12, C.iron, 2.5); ellipse(ctx, 60, -34, 14, 11, C.iron);
  }
}
function drawBolt(ctx, scene) { ctx.rotate(this.angle); line(ctx, [-14, 0, 8, 0], INK, 5); line(ctx, [-14, 0, 8, 0], '#c8a878', 2.5); poly(ctx, [8, -4, 16, 0, 8, 4], '#c8ccd8', 2); poly(ctx, [-14, 0, -18, -5, -10, 0, -18, 5], '#e0364c', 1.5); }
function drawBoulder(ctx, e, t) { blob(ctx, [-14, 2, -10, -12, 4, -15, 15, -6, 13, 9, -2, 14], '#9a8e7a'); line(ctx, [-4, -6, 4, 0], '#6a6050', 2); }
function drawBoulderSmall(ctx, e, t) { ctx.scale(.6, .6); drawBoulder(ctx, e, t); }
function makeSoldier(scene, x, y) {
  const m = new Minion({ x, y, r: 13, maxHp: 70, speed: 120, dmg: 12, kind: 'man_at_arms', name: 'Man-at-Arms' });
  m.draw = function (ctx, sc) {
    const t = sc.time, s = Math.cos(this.face) < 0 ? -1 : 1; A.flash = this.flash > 0; A.out = this.telegraph > 0 ? '#ffec5c' : INK;
    ctx.scale(s, 1); const w = Math.sin(t * 12) * (Math.hypot(this.vx, this.vy) > 20 ? 4 : 0);
    line(ctx, [-4, -12, -4 - w, 0], INK, 5); line(ctx, [4, -12, 4 + w, 0], INK, 5);
    rect(ctx, -10, -30, 20, 20, C.cloth, 2.5, 4); line(ctx, [0, -30, 0, -10], C.gold, 3);
    circle(ctx, 0, -38, 10, C.skin); shape(ctx, C.iron, c => { c.arc(0, -40, 11, Math.PI, 0); c.closePath(); });
    circle(ctx, 3, -37, 2, INK, 0); circle(ctx, 7, -37, 2, INK, 0);
    line(ctx, [8, -20, 30 + (this.lunge > 0 ? -6 : 10), -36], '#8a6a3a', 3); poly(ctx, [28, -40, 36, -40, 32, -48], C.iron, 2);
    A.flash = false; A.out = INK;
  };
  return m;
}

R.bosses.baron_bastion = (scene, x, y, opts = {}) => new BaronBastion(scene, x, y, opts);
