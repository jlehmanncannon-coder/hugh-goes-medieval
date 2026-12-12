// GRISTLEMAW, Who Has Seen Too Many Knights. Age 0. A cranky, ancient, arthritic dragon.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, Minion, RED, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const SC = 1.3; // drawing scale
const C = { body: '#6f8f5a', shade: '#4f6b40', belly: '#e0cc8e', bellyS: '#c2a868', wing: '#9a5a6a', wingS: '#71404f', horn: '#efe3c4', brow: '#f6f1e4', bottle: '#e0364c', cane: '#9a6a3a' };

const DEF = {
  id: 'gristlemaw', name: 'Gristlemaw', title: 'Who Has Seen Too Many Knights', age: 0,
  hp: 820, poise: 140, r: 50, mass: 60, speed: 62, armor: .05, resist: { fire: 0, poise: .9 }, height: 165, shadowW: 1.6,
  phases: [.5], gap: [1.05, .7], idleDist: 90, roar: 'dragon_roar', trophy: "Gristlemaw's Hot-Water Bottle (still warm)",
  defeatLine: 'Gristlemaw has finally gotten his nap.',
  moves: [
    { id: 'bite', w: 3, max: 120 },
    { id: 'stomp', w: 2, max: 80 },
    { id: 'tail_sweep', w: (b, d) => b.playerBehind() ? 6 : 1.5, max: 175, cd: 2.5 },
    { id: 'fire_breath', w: 2, min: 40, max: 330, cd: 6 },
    { id: 'wing_gust', w: 1.3, max: 330, cd: 7 },
    { id: 'dive_bomb', w: (b, d) => d > 220 ? 3 : 1, min: 120, cd: 10 },
    { id: 'fireball_spit', w: 2, min: 140, ph: 2, cd: 4 },
    { id: 'trail_charge', w: 2, min: 110, ph: 2, cd: 6 },
    { id: 'call_whelps', w: 4, ph: 2, cd: 24, can: b => b.minions().length < 2 },
  ],
  lines: {
    intro: ["Another knight? I've seen four hundred knights. You're the shiniest. Doesn't help."],
    hurt: ['Ow! My good scale!', 'Mind the hip!', "That's assault! On a pensioner!", 'Why are you APOLOGISING while you hit me?!'],
    hitPlayer: ['Back in my day, knights STAYED down.', 'Hah! Still got it.', 'Sorry, was that your face?', "Stop saying 'thank you for your patience'!"],
    stagger: ['Oh, my back... my BACK...', 'Give me a moment. Give me a moment.', 'Where are my spectacles...'],
    parried: ['Polite AND pointy. Rude.', 'Did you just... file that under "handled"?'],
    blocked: ["Lovely shield. I'll melt it later.", 'Is that a tin tray? Are you a tea trolley?'],
    phase2: ["That's it. I'm skipping my nap.", 'Right! The spectacles are coming OFF.'],
    whelps: ['GRANDCHILDREN! Come bite the shiny man!', 'Kids! Grandad needs a hand!'],
    death: ['Tell my hoard... I loved it... more than people...', 'Finally. A sit-down.'],
  },
};

export class Gristlemaw extends Boss {
  constructor(scene, x, y, opts) { super(scene, x, y, opts, DEF); this.vis = {}; this.minionCap = 3; this.bubbleY = 200; }
  playerBehind() { const p = this.target; if (!p) return false; return Math.abs(angleDiff(this.face, this.angP())) > 1.9; }
  moveEnded() { super.moveEnded(); this.vis = {}; this.z = 0; this.airborne = false; this.untargetable = false; }
  onAbort() { this.vis = {}; this.z = 0; this.airborne = false; this.untargetable = false; }
  passive(dt, sc) {
    this.damageSmoke(dt, 0, -60);
    // nostril smoke, more when angry
    if (!this.dying && rand() < dt * (this.phase > 1 ? 8 : 2.5)) {
      const s = Math.cos(this.face) < 0 ? -1 : 1, h = this.headPos();
      sc.particles.push({ draw: puffDraw, x: this.x + (h.x + 30) * s, y: this.y + h.y - this.z, vx: s * 20 + (rand() - .5) * 10, vy: -30, life: 1, max: 1, size: 6 + rand() * 6, color: this.phase > 1 ? 'rgba(80,60,60,.6)' : 'rgba(200,200,200,.5)', drag: 1, shrink: false, top: true });
    }
    // phase 2: fire trail footsteps
    if (this.phase > 1 && !this.dying && !this.airborne && Math.hypot(this.vx, this.vy) > 40) {
      this.stepT = (this.stepT || 0) - dt;
      if (this.stepT <= 0) { this.stepT = .45; this.hazard(this.x - Math.cos(this.face) * 40, this.y + 6, 26, 3.5, { dps: 8 }); }
    }
  }
  headPos() { const v = this.vis; return { x: 74 + (v.hx || 0), y: -96 + (v.hy || 0) }; }
  mouthWorld() { const s = Math.cos(this.face) < 0 ? -1 : 1, h = this.headPos(); return { x: this.x + (h.x + 34) * s * SC, y: this.y + (h.y + 10) * SC - this.z }; }

  *intro() {
    this.noStagger = true; this.invuln = 99; this.setPose('intro');
    this.vis = { lid: .9 };
    yield .8;
    this.vis = { lid: .3, hy: -10 }; this.say(this.lines.intro[0], 3.4); G.sfx('dragon_roar');
    yield 1.2;
    this.vis = { hy: -16, jaw: 1 }; this.scene.shake(8, .6); this.ring(this.x, this.y, 200, '#fff4dc', .6);
    yield 1.0;
    this.vis = {}; this.invuln = 0; this.noStagger = false;
  }
  // --- moves ---
  *m_bite() {
    const n = this.phase > 1 ? 2 + (rand() < .5 ? 1 : 0) : (rand() < .35 ? 2 : 1);
    for (let i = 0; i < n; i++) {
      const wt = i === 0 ? (this.phase > 1 ? .5 : .65) : .38;
      this.tele(wt, 'bite_wind'); this.vis = { hx: -26, hy: -14, jaw: .3 };
      yield { t: wt, each: dt => { const p = this.target; if (p) this.faceToward(p.x, p.y, 2.5, dt); } };
      this.setPose('bite'); this.vis = { hx: 30, hy: 34, jaw: 1 }; G.sfx('swing_heavy');
      this.vx += Math.cos(this.face) * 260; this.vy += Math.sin(this.face) * 260;
      this.hitArc(118, 1.3, 20, { off: 15, kind: 'pierce', knock: 320 });
      yield .12; this.vis = { hx: 26, hy: 30, jaw: 0 }; G.sfx('hit_heavy', { vol: .4 });
      yield .3;
    }
    this.vis = { hx: 10, hy: 20, jaw: .2 }; yield .35;
  }
  *m_stomp() {
    this.tele(.5, 'stomp_wind'); this.vis = { lift: 1 };
    yield .5;
    this.vis = { lift: -.2 }; const fx = this.x + Math.cos(this.face) * 40, fy = this.y + Math.sin(this.face) * 25;
    this.hitCircle(fx, fy, 88, 14, { knock: 360, kind: 'blunt' }); this.scene.shake(7, .25); G.sfx('hit_heavy'); G.fx('dust', this.scene, fx, fy, { n: 14 }); this.ring(fx, fy, 88);
    yield .55;
  }
  *m_tail_sweep() {
    this.tele(.8, 'tail_wind'); this.vis = { tailA: Math.PI * .7, crouch: 1 };
    this.warnCircle(this.x, this.y, 175, .8);
    yield .8;
    this.setPose('tail'); G.sfx('swing_heavy'); const set = new Set(); let a0 = Math.PI * .7;
    yield { t: .42, each: (dt, k) => { this.vis = { tailA: a0 + k * TAU, crouch: 1 }; if (k > .15) this.hitCircle(this.x, this.y, 172, 18, { knock: 540, set, kind: 'blunt', poise: 35 }); } };
    G.fx('dust', this.scene, this.x, this.y, { n: 20 }); this.ring(this.x, this.y, 172);
    this.vis = { dizzy: 1 }; if (rand() < .35) this.say('Whoa. Room is spinning. Room is spinning.', 1.6);
    yield .6;
  }
  *m_fire_breath() {
    const p = this.target; if (!p) return;
    let aim = this.angP(); this.face = aim;
    this.tele(.95, 'inhale'); this.vis = { hy: -18, hx: -10, chest: 1, cheeks: 1 };
    this.warnCone(this.x, this.y, aim, .95, 330, .95);
    G.sfx('fire', { vol: .3 });
    yield .95;
    this.setPose('breath'); this.vis = { hy: 18, hx: 16, jaw: 1, chest: .6 };
    let tick = 0, patch = 0; const turn = this.phase > 1 ? .75 : .55;
    G.sfx('fire');
    yield { t: 1.8, each: (dt) => {
      const q = this.target; if (q) { const want = angleTo(this.x, this.y, q.x, q.y); aim += clamp(angleDiff(aim, want), -turn * dt, turn * dt); }
      this.face = aim;
      const m = this.mouthWorld();
      for (let i = 0; i < 4; i++) { const a = aim + (rand() - .5) * .6, s = 420 + rand() * 200; this.scene.particles.push({ draw: puffDraw, x: this.x + Math.cos(aim) * 60, y: this.y + Math.sin(aim) * 40, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .6 + rand() * .2, max: .8, size: 12 + rand() * 14, grow: 1, color: rand() < .3 ? '#fff2a0' : rand() < .6 ? '#ffb02e' : '#ff5a2a', drag: 1.5, z: this.y - m.y, vz: -(this.y - m.y) * 1.6, gz: 1, top: true }); }
      tick -= dt; if (tick <= 0) { tick = .2; this.scene.hit({ ...this.hitSpec({ dmg: 6, kind: 'fire', knock: 60, poise: 8 }), shape: 'arc', x: this.x, y: this.y, r: 320, angle: aim, arc: .75 }); }
      patch -= dt; if (patch <= 0) { patch = .3; const d = 90 + rand() * 220, a = aim + (rand() - .5) * .5; this.hazard(this.x + Math.cos(a) * d, this.y + Math.sin(a) * d, 34 + rand() * 12, this.phase > 1 ? 8 : 5, { dps: 9 }); }
    } };
    // punish window: smoker's cough
    this.setPose('cough'); this.vis = { hy: 20, hx: 6, jaw: .5, cough: 1 };
    this.say(rand() < .5 ? '*HACK* ...smoke inhalation...' : '*wheeze* ...I used to do that for an hour...', 1.6);
    yield 1.15;
  }
  *m_wing_gust() {
    const aim = this.angP(); this.face = aim;
    this.tele(.6, 'gust_wind'); this.vis = { spread: 1, flap: -.6 };
    this.warnCone(this.x, this.y, aim, 1.4, 380, .6, { color: '#a8e0ff' });
    yield .6;
    this.setPose('gust'); G.sfx('swing_heavy'); const set = new Set();
    yield { t: 1.0, each: (dt, k) => {
      this.vis = { spread: 1, flap: Math.sin(k * 18) };
      const p = this.target; if (!p) return;
      const d = dist(this.x, this.y, p.x, p.y), a = angleTo(this.x, this.y, p.x, p.y);
      if (d < 390 && Math.abs(angleDiff(aim, a)) < .8) { p.vx += Math.cos(a) * 1400 * dt; p.vy += Math.sin(a) * 1400 * dt; if (!set.size) this.hitCircle(p.x, p.y, 4, 3, { set, knock: 200, kind: 'blunt', poise: 20 }); }
      if (rand() < .7) { const a2 = aim + (rand() - .5) * 1.3, s = 400 + rand() * 200; this.scene.particles.push({ draw: puffDraw, x: this.x + Math.cos(a2) * 50, y: this.y - 30 + Math.sin(a2) * 30, vx: Math.cos(a2) * s, vy: Math.sin(a2) * s, life: .5, max: .5, size: 3 + rand() * 4, color: rand() < .5 ? '#c8b89a' : '#e8f4ff', drag: 1 }); }
    } };
    yield .3;
  }
  *m_dive_bomb() {
    this.noStagger = true; this.tele(.6, 'takeoff'); this.vis = { spread: 1, flap: 0, crouch: 1 };
    yield .6;
    this.airborne = true; this.untargetable = true; this.setPose('fly'); G.sfx('swing_heavy'); G.fx('dust', this.scene, this.x, this.y, { n: 24 });
    this.say(rand() < .5 ? 'Up we go... oof... UP we go...' : 'Wheee... ow. Wheee.', 1.6);
    yield { t: .8, each: (dt, k) => { this.z = 900 * k * k; this.vis = { spread: 1, flap: Math.sin(this.t * 14) }; } };
    // shadow hunts the player
    const tr = this.phase > 1 ? 1.4 : 1.8;
    yield { t: tr, each: dt => { const p = this.target; if (p) this.moveToward(p.x, p.y, 280, dt, 5); this.vis = { spread: 1, flap: Math.sin(this.t * 14) }; } };
    this.vx = this.vy = 0;
    this.warnCircle(this.x, this.y, 125, .7, { red: true }); this.teleRed(.7, 'fly');
    yield { t: .7, each: () => { this.vx = this.vy = 0; } };
    yield { t: .16, each: (dt, k) => { this.z = 900 * (1 - k); this.vis = { spread: .6, flap: -1 }; } };
    this.z = 0; this.airborne = false; this.untargetable = false;
    this.hitCircle(this.x, this.y, 125, 30, { knock: 640, kind: 'blunt', unblockable: true, poise: 60 });
    this.scene.shake(18, .6); G.sfx('explosion'); G.fx('shockwave', this.scene, this.x, this.y, { r: 160 }); G.fx('dust', this.scene, this.x, this.y, { n: 30 }); this.ring(this.x, this.y, 160);
    if (this.phase > 1) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.hazard(this.x + Math.cos(a) * 110, this.y + Math.sin(a) * 90, 30, 4, { dps: 9 }); }
    this.noStagger = false;
    this.exhaust(this.phase > 1 ? 1.5 : 2.0, rand() < .5 ? 'OW. My lumbar. My LUMBAR.' : 'I felt that in my grandfather.');
  }
  *m_fireball_spit() {
    const n = 3;
    for (let i = 0; i < n; i++) {
      this.tele(.35, 'inhale'); this.vis = { hy: -14, cheeks: 1, chest: 1 };
      yield .35;
      const p = this.target; if (!p) break;
      const tx = p.x + p.vx * .5 + (rand() - .5) * 60, ty = p.y + p.vy * .5 + (rand() - .5) * 60, m = this.mouthWorld();
      this.vis = { hy: 10, jaw: 1 }; G.sfx('fire');
      this.lob(tx, ty, .9, { sx: m.x, sy: m.y + 60, sz: 60, h: 140, r: 58, draw: drawFireball, onLand: (sc, x, y) => { this.blast(x, y, 58, 14, { kind: 'fire' }); this.hazard(x, y, 40, 5, { dps: 9 }); } });
      yield .25;
    }
    yield .4;
  }
  *m_trail_charge() {
    const p = this.target; if (!p) return;
    const a = this.angP(); this.face = a; const L = 460;
    this.tele(.75, 'charge_wind'); this.vis = { crouch: 1, hy: 10 };
    this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 50, .75);
    yield .75;
    this.setPose('charge'); this.hitWall = false; const set = new Set(); let drop = 0; G.sfx('dragon_roar', { vol: .5 });
    this.onWall = () => { this.hitWall = true; };
    yield { t: L / 380, until: () => this.hitWall, each: dt => {
      this.vx = Math.cos(a) * 380; this.vy = Math.sin(a) * 380; this.vis = { hy: 14, hx: 8, jaw: .7, run: 1 };
      this.hitCircle(this.x + Math.cos(a) * 30, this.y + Math.sin(a) * 20, 52, 22, { knock: 520, set, kind: 'blunt' });
      drop -= dt; if (drop <= 0) { drop = .1; this.hazard(this.x, this.y, 32, 5, { dps: 9 }); }
    } };
    this.onWall = null; this.vx *= .2; this.vy *= .2;
    if (this.hitWall) { this.scene.shake(14, .4); G.sfx('hit_heavy'); this.exhaust(1.4, 'My HIP! Who put a wall there?!'); }
    else yield .5;
  }
  *m_call_whelps() {
    this.tele(.5, 'roar'); this.vis = { hy: -24, jaw: 1 }; yield .5;
    G.sfx('dragon_roar'); this.quip('whelps', true); this.scene.shake(8, .5);
    for (let i = 0; i < 2; i++) { const a = rand() * TAU; this.summon('dragon_whelp', this.home.x + Math.cos(a) * this.arenaR * .7, this.home.y + Math.sin(a) * this.arenaR * .7, makeWhelp); }
    yield 1.2;
  }
  *onPhase(n) {
    this.vis = { hy: -28, jaw: 1, spread: 1, flap: 0 };
    yield .4; G.sfx('dragon_roar'); this.pushWave(240, 560);
    // spectacles off, embers everywhere
    for (let i = 0; i < 5; i++) { const p = this.randomArenaPoint(120); this.hazard(p.x, p.y, 40, 10, { dps: 9, delay: .6 + i * .15 }); }
    yield { t: 1.4, each: () => { this.vis = { hy: -28, jaw: 1, spread: 1, flap: Math.sin(this.t * 20) * .4 }; } };
    this.summon('dragon_whelp', this.home.x - this.arenaR * .6, this.home.y, makeWhelp);
    this.vis = {};
  }
  *deathSeq() {
    this.setPose('dying'); this.vis = { hy: -20, jaw: 1 };
    yield .9;
    for (let i = 0; i < 4; i++) { this.vis = { hy: 10 + i * 8, jaw: .6, sway: i }; G.fx('smoke', this.scene, this.x, this.y - 60, {}); yield .35; }
    this.setPose('dead'); this.scene.shake(14, .5); G.sfx('hit_heavy'); G.fx('dust', this.scene, this.x, this.y, { n: 40 });
    yield .8;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) {
    const v = this.vis, P = this.pose, ph2 = this.phase > 1;
    const s = Math.cos(this.face) < 0 ? -1 : 1;
    if (P === 'dead' || P === 'dying' && this.poseT > 2) return this.drawDead(ctx, t, s);
    const fly = this.z > 1;
    if (fly) { // looming shadow so the dive is readable
      const k = 1 - Math.min(1, this.z / 900);
      ctx.fillStyle = 'rgba(10,5,20,' + (.25 + .3 * k) + ')'; ctx.beginPath(); ctx.ellipse(0, 0, 60 + 60 * k, (60 + 60 * k) * .5, 0, 0, TAU); ctx.fill();
      ctx.save(); ctx.globalAlpha = .4 + .2 * k; ctx.translate(0, -8); ctx.scale(.9 + .4 * k, .4 + .2 * k); ctx.fillStyle = 'rgba(10,5,20,.5)';
      ctx.beginPath(); ctx.moveTo(-130, -20); ctx.quadraticCurveTo(-40, -10, 0, -60); ctx.quadraticCurveTo(40, -10, 130, -20); ctx.quadraticCurveTo(40, 30, 0, 50); ctx.quadraticCurveTo(-40, 30, -130, -20); ctx.fill(); ctx.restore();
    }
    ctx.translate(0, -this.z);
    ctx.scale(s * SC, SC);
    const breath = Math.sin(t * 2.2) * 2, crouch = (v.crouch || 0) * 8;
    const walk = P === 'walk' || v.run ? Math.sin(t * (v.run ? 18 : 7)) : 0;
    const spread = v.spread || 0, flap = v.flap || 0;
    const tailA = v.tailA ?? (Math.PI + Math.sin(t * 1.4) * .18);
    const tailFront = Math.sin(tailA) > .25;
    ctx.translate(0, crouch);
    // far wing
    if (spread > 0) this.drawWing(ctx, -1, spread, flap, t);
    // tail (behind)
    if (!tailFront) this.drawTail(ctx, tailA, t);
    // far legs
    const lift = v.lift || 0;
    this.drawLeg(ctx, -22, -20, C.shade, walk * 4, fly);
    this.drawLeg(ctx, 46, -18, C.shade, -walk * 4, fly);
    // body
    blob(ctx, [-66, -50, -40, -90 - breath, 20, -94 - breath, 60, -70, 64, -34, 30, -10, -30, -8, -64, -24], C.body);
    // belly plates
    shape(ctx, C.belly, c => { c.moveTo(-40, -16); c.quadraticCurveTo(10, -2, 54, -30); c.quadraticCurveTo(30, -46, -38, -34); c.closePath(); });
    for (let i = 0; i < 5; i++) line(ctx, [-30 + i * 17, -32 + i * -1.5, -26 + i * 17, -14 - i * 2], C.bellyS, 2);
    // back spikes (some missing — he's old)
    for (let i = 0; i < 6; i++) { if (i === 2) continue; const x = -50 + i * 18, y = -86 - Math.sin(i / 5 * Math.PI) * 10 - breath; poly(ctx, [x - 7, y + 6, x, y - 12 + (i === 4 ? 6 : 0), x + 7, y + 6], C.horn, 2.5); }
    // scale dots + damage cracks
    for (let i = 0; i < 7; i++) { const x = -46 + i * 14 + (i % 2) * 5, y = -62 + (i % 3) * 8; poly(ctx, [x - 4, y, x, y - 4, x + 4, y, x, y + 4], C.shade, 0); }
    cracks(ctx, this.hpFrac, 7, -50, -85, 100, 60, ph2 ? '#ff8a2a' : INK);
    if (ph2) { ctx.globalAlpha = .25 + .15 * Math.sin(t * 6); ellipse(ctx, 0, -50, 50, 26, '#ff6a2a', 0); ctx.globalAlpha = 1; }
    // hot-water bottle on the lumbar (+ strap)
    // folded wing lies along the back
    if (spread <= 0) {
      shape(ctx, C.wing, c => { c.moveTo(18, -84); c.quadraticCurveTo(0, -124, -30, -122); c.quadraticCurveTo(-58, -120, -78, -98); c.quadraticCurveTo(-66, -92, -62, -82); c.quadraticCurveTo(-50, -86, -42, -76); c.quadraticCurveTo(-30, -82, -20, -72); c.quadraticCurveTo(0, -80, 18, -84); });
      line(ctx, [18, -84, -30, -120, -78, -98], C.wingS, 3); line(ctx, [-30, -120, -62, -84], C.wingS, 2); line(ctx, [-30, -120, -40, -78], C.wingS, 2);
      rect(ctx, -56, -110, 13, 11, '#c8b070', 2, 2); line(ctx, [-54, -108, -45, -101], '#8a6a3a', 1.5);
    }
    if (!ph2) {
      line(ctx, [-60, -60, 40, -64], '#7a4a2a', 5);
      rect(ctx, -10, -120, 30, 24, C.bottle, 3, 8); rect(ctx, 0, -126, 10, 7, '#b02a3a', 2.5, 2);
      line(ctx, [-5, -112, 14, -112], '#ff8a9a', 2); line(ctx, [-5, -105, 14, -105], '#ff8a9a', 2);
    } else { // burst bottle patch
      rect(ctx, -38, -100, 24, 10, '#b02a3a', 2.5, 3);
    }
    // near legs
    this.drawLeg(ctx, -38, -8, C.body, -walk * 5, fly);
    this.drawLeg(ctx, 32, -6, C.body, walk * 5 - lift * 18, fly);
    // tail in front
    if (tailFront) this.drawTail(ctx, tailA, t);
    // near wing
    if (spread > 0) this.drawWing(ctx, 1, spread, flap, t);
    // neck + head
    const h = this.headPos();
    const hx = h.x + Math.sin(t * 2.2) * 1.5, hy = h.y + breath + (v.sway ? Math.sin(t * 6) * 6 : 0);
    tube(ctx, [44, -62, (44 + hx) / 2 + 4, (hy - 70) / 2 - 6, hx - 14, hy + 6], C.body, 28);
    for (let i = 0; i < 3; i++) { const k = (i + 1) / 4; line(ctx, [lerp(44, hx - 14, k) - 6, lerp(-62, hy + 6, k) + 8, lerp(44, hx - 14, k) + 6, lerp(-62, hy + 6, k) + 12], C.belly, 4); }
    this.drawHead(ctx, hx, hy, t, v, ph2);
    // chest glow when inhaling
    if (v.chest) { ctx.save(); ctx.globalAlpha = .5 + .3 * Math.sin(t * 25); const g = ctx.createRadialGradient(40, -50, 2, 40, -50, 40); g.addColorStop(0, '#fff2a0'); g.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(40, -50, 40, 0, TAU); ctx.fill(); ctx.restore(); }
    if (v.dizzy) { ctx.save(); ctx.translate(hx, hy - 40); ctx.rotate(t * 6); line(ctx, [-12, 0, 12, 0], '#fff4dc', 3); ctx.restore(); }
  }
  drawHead(ctx, hx, hy, t, v, ph2) {
    ctx.save(); ctx.translate(hx, hy);
    const jaw = v.jaw ?? (.08 + Math.max(0, Math.sin(t * .7)) * .05);
    const P = this.pose, stag = P === 'stagger';
    // horns (curl back)
    shape(ctx, C.horn, c => { c.moveTo(-14, -14); c.bezierCurveTo(-40, -40, -56, -10, -40, -4); c.quadraticCurveTo(-46, -20, -24, -6); c.closePath(); });
    shape(ctx, C.horn, c => { c.moveTo(-4, -18); c.bezierCurveTo(-24, -52, -46, -30, -34, -20); c.quadraticCurveTo(-30, -32, -14, -12); c.closePath(); });
    // lower jaw
    ctx.save(); ctx.translate(-4, 6); ctx.rotate(jaw * .55);
    shape(ctx, C.belly, c => { c.moveTo(-6, -2); c.lineTo(46, 2); c.quadraticCurveTo(48, 12, 38, 14); c.lineTo(0, 14); c.closePath(); });
    // whisker beard
    shape(ctx, C.brow, c => { c.moveTo(4, 12); c.quadraticCurveTo(0, 34 + Math.sin(t * 3) * 3, -8, 40); c.quadraticCurveTo(10, 32, 16, 12); c.closePath(); }, 2.5);
    if (jaw > .3) { poly(ctx, [30, 2, 34, -6, 38, 2], '#fff8e8', 2); } // one lonely bottom tooth
    ctx.restore();
    if (jaw > .3) { ctx.fillStyle = F('#6a1a2a'); ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(44, 4); ctx.lineTo(40, 4 + jaw * 22); ctx.lineTo(0, 8 + jaw * 8); ctx.fill(); }
    // skull + snout
    blob(ctx, [-26, -4, -18, -24, 8, -26, 30, -18, 50, -12, 54, 2, 44, 8, 10, 10, -18, 12], C.body);
    // teeth (two crooked ones)
    poly(ctx, [26, 8, 29, 17, 33, 8], '#fff8e8', 2); poly(ctx, [40, 7, 42, 13, 45, 6], '#f0e4b0', 2);
    // nostrils
    ellipse(ctx, 46, -8, 3.5, 2.2, INK, 0); ellipse(ctx, 38, -10, 3, 2, INK, 0);
    // cheeks puffed
    if (v.cheeks) ellipse(ctx, 14, 0, 14, 11, '#ff8a6a', 2.5);
    // eye + spectacles + brow
    const p = this.target, look = p ? clamp((p.y - this.y) / 200, -1, 1) : 0;
    const lid = v.lid ?? (ph2 ? 0 : stag ? .55 : .35);
    eye(ctx, 6, -10, 11, { lx: .5, ly: look, lid, angry: ph2 ? 1 : .2, iris: ph2 ? '#ff4a2a' : '#e8b030', lidColor: C.shade, mood: stag ? 'spiral' : null, brow: false });
    if (!ph2) { // half-moon spectacles
      ctx.strokeStyle = A.out; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(7, -6, 13, Math.PI * .05, Math.PI * .95); ctx.stroke();
      ctx.fillStyle = 'rgba(200,230,255,.35)'; ctx.fill(); line(ctx, [-6, -8, -22, -12], '#c8b070', 2);
    }
    // bushy brow tufts
    const ang = ph2 ? .5 : -.1;
    shape(ctx, C.brow, c => { c.moveTo(-8, -20); c.quadraticCurveTo(4, -30 - ang * 6, 22, -22 + ang * 10); c.quadraticCurveTo(30, -30, 28, -16 + ang * 8); c.quadraticCurveTo(10, -18, -8, -14); c.closePath(); }, 2.5);
    // ear frill
    poly(ctx, [-20, -6, -36, 4, -22, 8], C.wing, 2.5);
    if (v.cough) { ctx.fillStyle = 'rgba(120,110,110,.6)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(56 + i * 10, 6 - i * 6 + Math.sin(t * 9 + i) * 3, 6 + i * 3, 0, TAU); ctx.fill(); } }
    ctx.restore();
  }
  drawLeg(ctx, x, y, col, swing, fly) {
    const dy = fly ? 10 : 0;
    ctx.save(); ctx.translate(x + swing, y + dy);
    ellipse(ctx, 0, -10, 13, 16, col);
    ellipse(ctx, 2, 2, 15, 8, col);
    for (let i = -1; i <= 1; i++) poly(ctx, [6 + i * 7, 4, 9 + i * 7, 11, 12 + i * 7, 4], C.horn, 2);
    ctx.restore();
  }
  drawTail(ctx, a, t) {
    const bx = -52, by = -36, L = 120;
    const ex = bx + Math.cos(a) * L, ey = by + Math.sin(a) * L * .55;
    const cx = bx + Math.cos(a - .5) * L * .55, cy = by + Math.sin(a - .5) * L * .3 - 18;
    const pts = []; for (let i = 0; i <= 12; i++) { const k = i / 12; pts.push([(1 - k) ** 2 * bx + 2 * (1 - k) * k * cx + k * k * ex, (1 - k) ** 2 * by + 2 * (1 - k) * k * cy + k * k * ey, 18 - k * 12]); }
    for (const pass of [0, 1]) for (const [x, y, r] of pts) { ctx.beginPath(); ctx.arc(x, y, r + (pass ? 0 : A.lw), 0, TAU); ctx.fillStyle = pass ? F(C.body) : A.out; ctx.fill(); }
    for (let i = 2; i < 11; i += 3) { const [x, y, r] = pts[i]; poly(ctx, [x - 5, y - r + 2, x, y - r - 9, x + 5, y - r + 2], C.horn, 2); }
    // bandage
    const [qx, qy] = pts[6]; rect(ctx, qx - 7, qy - 9, 14, 18, '#fff4dc', 2, 2); line(ctx, [qx - 5, qy - 3, qx + 5, qy + 3], '#e0364c', 2);
    // walking cane held by the tail tip
    ctx.save(); ctx.translate(ex, ey); line(ctx, [0, 0, 0, 30], INK, 8); line(ctx, [0, 0, 0, 30], C.cane, 4);
    ctx.beginPath(); ctx.arc(-6, 0, 6, 0, Math.PI, true); ctx.strokeStyle = A.out; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = F(C.cane); ctx.lineWidth = 4; ctx.stroke(); ctx.restore();
  }
  drawWing(ctx, side, spread, flap, t) {
    // side -1 far (behind, darker), +1 near
    const col = side < 0 ? C.wingS : C.wing, ox = side < 0 ? 10 : -10, up = -150 - flap * 40;
    const tipX = ox + side * 6 + (side < 0 ? 100 : -110) * spread, tipY = -80 + (up + 80) * spread;
    ctx.save();
    const bx = 0, by = -84;
    shape(ctx, col, c => {
      c.moveTo(bx, by); c.lineTo(tipX, tipY);
      const n = 3; for (let i = 1; i <= n; i++) { const k = i / n; const fx = lerp(tipX, bx + (side < 0 ? 40 : -50), k), fy = lerp(tipY, by + 30, k) + 10; c.quadraticCurveTo(lerp(tipX, fx, .5) + side * 6, lerp(tipY, fy, .5) + 22, fx, fy); }
      c.closePath();
    });
    line(ctx, [bx, by, tipX, tipY], INK, 4);
    for (let i = 1; i <= 3; i++) { const k = i / 3; line(ctx, [lerp(bx, tipX, .55), lerp(by, tipY, .55), lerp(tipX, bx + (side < 0 ? 40 : -50), k), lerp(tipY, by + 30, k) + 10], INK, 2); }
    if (side > 0) { rect(ctx, lerp(bx, tipX, .4) - 8, lerp(by, tipY, .4) + 10, 16, 12, '#c8b070', 2, 2); } // patched hole
    poly(ctx, [tipX, tipY, tipX + side * -4, tipY - 12, tipX + 6, tipY - 2], C.horn, 2);
    ctx.restore();
  }
  drawDead(ctx, t, s) {
    ctx.scale(s * SC, SC);
    // flopped on his back, legs in the air, tongue out
    this.drawTail(ctx, Math.PI * .95, 0);
    blob(ctx, [-70, -20, -50, -60, 20, -64, 66, -40, 60, -6, -60, -4], C.belly);
    for (const [x, y] of [[-40, -58], [-10, -64], [20, -62], [44, -52]]) { ctx.save(); ctx.translate(x, y); ellipse(ctx, 0, -10, 9, 14, C.body); for (let i = -1; i <= 1; i++) poly(ctx, [-5 + i * 5, -22, i * 5, -30, 5 + i * 5, -22], C.horn, 2); ctx.restore(); }
    tube(ctx, [56, -24, 86, -16, 100, -8], C.body, 26);
    ctx.save(); ctx.translate(110, -12); ctx.rotate(.4);
    blob(ctx, [-24, -4, -14, -20, 20, -20, 44, -8, 40, 8, -10, 10], C.body);
    eye(ctx, 6, -6, 9, { mood: 'x', brow: false }); tube(ctx, [30, 6, 40, 22, 34, 30], '#e0607a', 7);
    ctx.restore();
    // the hot water bottle, sadly deflating
    rect(ctx, -84, -18, 26, 16, C.bottle, 3, 6);
    if (this.pose === 'dead' && this.poseT > 2 && Math.sin(t * 1.5) > .7) { ctx.font = '900 16px Nunito'; ctx.fillStyle = '#fff4dc'; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeText('z', 70, -80); ctx.fillText('z', 70, -80); }
  }
}

function drawFireball(ctx, e, t) {
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 16); g.addColorStop(0, '#fff6b0'); g.addColorStop(.5, '#ffb02e'); g.addColorStop(1, 'rgba(255,80,30,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 16 + Math.sin(t * 30) * 2, 0, TAU); ctx.fill();
  circle(ctx, 0, 0, 8, '#ff7a2a', 2.5);
}

// Fallback whelp (only if the enemies module has no dragon_whelp)
function makeWhelp(scene, x, y) {
  const m = new Minion({ x, y, r: 13, maxHp: 45, speed: 140, ranged: true, dmg: 8, kind: 'dragon_whelp', name: 'Whelp' });
  m.draw = function (ctx, sc) {
    const t = sc.time, s = Math.cos(this.face) < 0 ? -1 : 1; A.flash = this.flash > 0; A.out = this.telegraph > 0 ? '#ffec5c' : INK;
    ctx.translate(0, -16 + Math.sin(t * 8) * 3); ctx.scale(s, 1);
    const fl = Math.sin(t * 22) * 8;
    poly(ctx, [-2, -8, -22, -22 - fl, -16, -2], C.wingS, 2.5);
    ellipse(ctx, 0, 0, 13, 10, C.body); ellipse(ctx, 2, 4, 8, 5, C.belly, 0);
    tube(ctx, [-10, 2, -20, 8, -26, 4], C.body, 6);
    circle(ctx, 12, -8, 9, C.body); eye(ctx, 14, -10, 4.5, { lx: .5, brow: false });
    poly(ctx, [-2, -8, 14, -26 + fl, 10, -2], C.wing, 2.5);
    A.flash = false; A.out = INK;
  };
  return m;
}

R.bosses.gristlemaw = (scene, x, y, opts = {}) => new Gristlemaw(scene, x, y, opts);
