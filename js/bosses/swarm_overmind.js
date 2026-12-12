// THE SWARM OVERMIND, Head of Consumption. Age 6 — final boss.
// Phase 1: shielded by brood nodes (destroy them). Phase 2: tendrils, acid rain, swarm waves.
// Phase 3: the shell sloughs off; a desperate core with bullet-hell patterns that rolls and parries must beat.
// Speaks exclusively in passive-aggressive corporate memos.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { Entity } from '../core/entity.js';
import { Actor } from '../core/actor.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../core/math.js';
import { Boss, Minion, RED, ORANGE, puffDraw } from './boss.js';
import { INK, A, F, ellipse, circle, rect, poly, blob, line, curve, tube, eye, cracks, shape } from './bart.js';

const C = { flesh: '#7a3aa0', fleshS: '#58267a', fleshL: '#a060c8', vein: '#d070ff', goo: '#c05aff', acid: '#9ae03a', eye: '#ffe86a', core: '#ff4ac8', shield: 'rgba(160,120,255,.25)', badge: '#e8f4ff', tie: '#e0364c' };

const DEF = {
  id: 'swarm_overmind', name: 'The Swarm Overmind', title: 'Head of Consumption, Reply-All Enthusiast', age: 6,
  hp: 900, poise: 260, r: 84, mass: 9999, speed: 0, armor: .1, height: 250, shadowW: 1.3, zoom: .72,
  resist: { goo: 0, poise: .6 }, phases: ['shield', .4], gap: [1.1, .7, .45], bleed: 'goo', bleedColor: '#c05aff',
  defeatLine: 'The Overmind has been unsubscribed. Permanently.', trophy: 'The Overmind\'s Lanyard (Visitor)',
  moves: [
    { id: 'memo_volley', w: 3, maxPh: 2 },
    { id: 'acid_spit', w: 2.5, maxPh: 2, cd: 3 },
    { id: 'psi_beam', w: 2, maxPh: 2, cd: 6 },
    { id: 'tendril_slam', w: 3, ph: 2, maxPh: 2, cd: 2 },
    { id: 'tendril_burst', w: 2.5, ph: 2, maxPh: 2, cd: 4 },
    { id: 'acid_rain', w: 2, ph: 2, maxPh: 2, cd: 7 },
    { id: 'swarm_wave', w: 3, ph: 2, maxPh: 2, cd: 14, can: b => b.minions().length < 3 },
    { id: 'spiral', w: 3, ph: 3, cd: 3 },
    { id: 'ring_burst', w: 3, ph: 3, cd: 2 },
    { id: 'parry_orbs', w: 2.5, ph: 3, cd: 4 },
    { id: 'core_dash', w: 2, ph: 3 },
    { id: 'core_nova', w: 1.5, ph: 3, cd: 7 },
  ],
  lines: {
    intro: ['RE: Your continued existence. Per my last broadcast, I thought I made this clear.'],
    hurt: ['Noted. Escalating to HR (Hive Resources).', 'Please refrain from hitting the leadership.', 'Your feedback has been received and digested.', 'Did you just say "thank you for your patience"? To ME?'],
    hitPlayer: ['Circling back on your death.', 'Let\'s take this offline. Forever.', 'Quick sync: you lost.'],
    stagger: ['Experiencing... a brief outage...', 'Out of office. Back shortly.'],
    parried: ['Returning my memos is NOT in your remit.'],
    blocked: ['Blocking me? Bold for an intern.'],
    phase2: ['Shield deprecated. Moving to Phase Two of the roadmap.', 'FYI: I am now going to be hands-on. Many hands.'],
    phase3: ['Restructuring. Core competencies only.', 'Fine. I will do this myself. Like ALWAYS.'],
    shielded: ['Your request was denied. Please contact my nodes.', 'Access restricted. Escalate to a brood node.'],
    death: ['Please... remove me from... the mailing list...', 'This... was not in the... quarterly forecast...'],
  },
};

class SwarmOvermind extends Boss {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts, DEF);
    this.vis = {}; this.bubbleStyle = 'memo'; this.bubbleY = 300; this.minionCap = 5; this.core = false; this.shielded = true; this.nodes = [];
    this.body = true; this.solid = false;
  }
  onAdd(scene) {
    super.onAdd(scene);
    // the hive sits at the far end of the arena
    this.x = this.home.x; this.y = this.home.y - Math.min(this.arenaRY * .4, 160);
    const nHP = Math.round(this.maxHp * .1);
    const spots = [[-.62, .05], [.62, .05], [-.4, .6], [.4, .6]];
    for (const [fx, fy] of spots) { const p = this.inArena(this.home.x + fx * this.arenaRX, this.home.y + fy * this.arenaRY, 70); this.nodes.push(scene.add(new BroodNode(this, p.x, p.y, nHP))); }
  }
  moveEnded() { super.moveEnded(); this.vis = {}; this.beam = null; }
  onAbort() { this.vis = {}; this.beam = null; }
  onBeforeHit(info, scene) {
    if (this.shielded) {
      if (rand() < .3) scene.floatText(this.x, this.y - 140, 'ACCESS DENIED', '#c8a0ff', 16);
      if (rand() < .2) this.quip('shielded');
      G.fx('sparks', scene, this.x + (rand() - .5) * 80, this.y - 80, { color: '#c8a0ff' });
      return { hit: false, blocked: true, immune: true };
    }
    return null;
  }
  canPhaseNow() { return !this.airborne; }
  passive(dt, sc) {
    if (this.shielded && this.phase === 1 && this.nodes.length && this.nodes.every(n => n.dead) && !this.pendingPhase && !this.dying) { this.pendingPhase = true; }
    if (!this.dying && rand() < dt * 3) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * this.r * 2, y: this.y - rand() * 40, z: 10, vx: 0, vy: 0, vz: 60, gz: 1, life: 1, max: 1, size: 8, color: 'rgba(192,90,255,.5)', grow: 1 });
    if (this.core && !this.dying) this.z = 40 + Math.sin(this.t * 3) * 10;
    this.damageSmoke(dt, 0, -120, 'rgba(120,40,160,.5)');
  }
  idle(dt) {
    const p = this.target; if (!p) return; this.faceToward(p.x, p.y, 2, dt);
    if (this.core) { const a = angleTo(p.x, p.y, this.x, this.y) + .7, w = this.inArena(p.x + Math.cos(a) * 240, p.y + Math.sin(a) * 240, 70); this.moveToward(w.x, w.y, 200, dt, 3); }
    this.setPose('idle');
  }
  *approach() { yield .4; this.recoverT = 0; }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { eyesShut: 1 };
    yield 1.0; this.vis = {}; G.sfx('roar'); this.scene.shake(10, 1);
    this.say(this.lines.intro[0], 4); yield 2.4;
    this.say('Action items: 1) Destroy you. 2) Lunch.', 2.4); yield 1.0;
    this.invuln = 0; this.noStagger = false;
  }
  // ---------- shared / phase 1 ----------
  *m_memo_volley() {
    this.tele(.6, 'memo'); this.vis = { mouth: 1 };
    if (rand() < .4) this.say(rand() < .5 ? 'Sending you some reading material.' : 'Attached: your termination. Please sign.', 1.8);
    yield .6;
    for (let w = 0; w < 3; w++) {
      const a = this.angP(); G.sfx('swing');
      for (let i = -2; i <= 2; i++) this.shoot({ angle: a + i * .22 + (w % 2) * .11, speed: 260, dmg: 12, kind: 'goo', r: 8, life: 3.5, deflectable: true, y: this.y - 20, draw: drawMemo });
      yield .4;
    }
    this.vis = {}; yield .3;
  }
  *m_acid_spit() {
    const p = this.target; if (!p) return;
    this.tele(.5, 'spit'); this.vis = { mouth: 1 }; yield .5;
    for (let i = 0; i < 4; i++) { const q = this.inArena(p.x + (rand() - .5) * 220, p.y + (rand() - .5) * 200, 40); if (!i) { q.x = p.x; q.y = p.y; }
      this.lob(q.x, q.y, 1.0, { sy: this.y - 100, h: 200, r: 55, draw: drawGlob, onLand: (sc, x, y) => { this.blast(x, y, 55, 14, { kind: 'goo', color: C.acid, ringColor: C.acid }); this.hazard(x, y, 48, 5, { dps: 12, style: 'acid', kind: 'goo' }); } }); yield .15; }
    this.vis = {}; yield .5;
  }
  *m_psi_beam() {
    const p = this.target; if (!p) return; const base = this.angP(), dirS = rand() < .5 ? 1 : -1, arc = 2.0;
    this.teleRed(1.0, 'beam'); this.vis = { eyeGlow: 1 }; this.warnCone(this.x, this.y, base, arc, 700, 1.0, { red: true });
    this.say('Let me just share my screen.', 1.4);
    yield 1.0; let tick = 0, set = new Set(), reset = 0; G.sfx('laser');
    yield { t: 1.6, each: (dt, k) => { const a = base + (k - .5) * arc * dirS; this.beam = a; reset -= dt; if (reset <= 0) { reset = .3; set = new Set(); }
      tick -= dt; if (tick <= 0) { tick = .05; this.hitLine(this.x, this.y, this.x + Math.cos(a) * 700, this.y + Math.sin(a) * 700, 16, 9, { kind: 'plasma', unblockable: true, knock: 100, set, poise: 10 }); } } };
    this.beam = null; this.vis = {}; yield .5;
  }
  // ---------- phase 2 ----------
  *m_tendril_slam() {
    const p = this.target; if (!p) return; const n = 3, base = this.angP();
    this.tele(.4, 'tendril'); const lines = [];
    for (let i = 0; i < n; i++) { const a = base + (i - 1) * .35; lines.push(a); this.warnLine(this.x, this.y, this.x + Math.cos(a) * 640, this.y + Math.sin(a) * 640, 32, .9 + i * .25); }
    yield .4;
    for (let i = 0; i < n; i++) { this.later(.5 + i * .25, () => { const a = lines[i]; this.scene.add(new Tendril(this, this.x, this.y, a, 640)); this.hitLine(this.x, this.y, this.x + Math.cos(a) * 640, this.y + Math.sin(a) * 640, 32, 18, { kind: 'blunt', knock: 420, poise: 40 }); this.scene.shake(8, .25); G.sfx('hit_heavy'); }); }
    yield 1.4;
  }
  *m_tendril_burst() {
    const p = this.target; if (!p) return; this.tele(.4, 'tendril'); yield .4;
    const pts = [{ x: p.x, y: p.y }]; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rand(); pts.push(this.inArena(p.x + Math.cos(a) * 120, p.y + Math.sin(a) * 100, 40)); }
    for (const q of pts) this.warnCircle(q.x, q.y, 48, .9);
    yield .9;
    for (const q of pts) { this.scene.add(new Spike(this, q.x, q.y)); this.hitCircle(q.x, q.y, 48, 16, { kind: 'pierce', knock: 300 }); }
    G.sfx('hit_heavy'); this.scene.shake(8, .3); yield .7;
  }
  *m_acid_rain() {
    this.tele(.8, 'spit'); this.vis = { mouth: 1 }; this.say('Forecast: 100% chance of you. Melting.', 1.8); yield .8;
    for (let i = 0; i < 16; i++) { const q = i < 2 && this.target ? { x: this.target.x + (rand() - .5) * 60, y: this.target.y + (rand() - .5) * 60 } : this.randomArenaPoint(0);
      const t = 1.2 + i * .1; this.lob(q.x, q.y, t, { sx: q.x, sy: q.y - 10, sz: 500, h: 10, r: 46, color: C.acid, draw: drawGlob, onLand: (sc, x, y) => { this.blast(x, y, 46, 12, { kind: 'goo', color: C.acid, ringColor: C.acid, sfx: 'hit' }); if (rand() < .35) this.hazard(x, y, 40, 4, { dps: 12, style: 'acid', kind: 'goo' }); } }); }
    this.vis = {}; yield 1.5;
  }
  *m_swarm_wave() {
    this.tele(.7, 'roar'); this.vis = { mouth: 1 }; G.sfx('roar');
    this.say(rand() < .5 ? 'Looping in the team.' : 'All-hands meeting. Mandatory. Bring teeth.', 1.8);
    yield .7;
    for (let i = 0; i < 3; i++) { const a = rand() * TAU; this.summon('swarm_drone', this.home.x + Math.cos(a) * this.arenaR * .8, this.home.y + Math.sin(a) * this.arenaR * .8, makeBug); }
    if (rand() < .6) { const a = rand() * TAU; this.summon('swarm_warrior', this.home.x + Math.cos(a) * this.arenaR * .7, this.home.y + Math.sin(a) * this.arenaR * .7, makeBigBug); }
    this.vis = {}; yield 1.0;
  }
  // ---------- phase transitions ----------
  *onPhase(n) {
    if (n === 2) {
      this.shielded = false; this.vis = { mouth: 1 };
      yield .3; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; G.fx('sparks', this.scene, this.x + Math.cos(a) * 110, this.y - 90 + Math.sin(a) * 110, { color: '#c8a0ff' }); }
      G.sfx('explosion'); this.scene.shake(14, .8); this.pushWave(260, 500);
      yield 1.6; this.vis = {};
      yield* this.m_swarm_wave();
    } else {
      // shell sloughs off; the core emerges
      this.say(this.lines.phase3[0], 3); this.vis = { quake: 1 };
      yield { t: 1.6, each: () => { if (rand() < .2) this.boom(this.x + (rand() - .5) * 160, this.y - rand() * 200, 30, C.goo); } };
      this.scene.add(new HiveShell(this));
      this.core = true; this.r = 28; this.mass = 10; this.height = 90; this.speed = 200; this.shadowW = 1; this.bubbleY = 130; this.solid = true; this.flying = true;
      this.maxPoise = this.poise = 110; this.knockResist = .7; this.armor = 0;
      this.y += 110; this.pushWave(260, 560);
      for (const m of this.minions()) { m.loot = null; m.takeHit?.({ dmg: 9999, kind: 'goo', owner: this }, this.scene); }
      this.say(this.lines.phase3[1], 2.6); yield 1.6; this.vis = {};
    }
  }
  // ---------- phase 3: the core (bullet hell) ----------
  orb(a, speed, o = {}) { return this.shoot({ angle: a, speed, dmg: o.dmg ?? 11, kind: 'goo', r: o.r ?? 7, life: o.life ?? 4, deflectable: !!o.deflect, y: this.y - 10, color: o.color || C.goo, draw: o.deflect ? drawParryOrb : drawOrb }); }
  *m_spiral() {
    this.tele(.5, 'charge', C.core); yield .5; const arms = 3, dir = rand() < .5 ? 1 : -1; let a = rand() * TAU; G.sfx('plasma');
    for (let i = 0; i < 34; i++) { for (let k = 0; k < arms; k++) this.orb(a + k * TAU / arms, 190); a += .19 * dir; yield .07; }
    yield .4;
  }
  *m_ring_burst() {
    for (let w = 0; w < 3; w++) {
      this.tele(.45, 'charge', C.core); yield .45; const gap = this.angP() + (rand() - .5) * 1.2, n = 26; G.sfx('plasma');
      for (let i = 0; i < n; i++) { const a = i / n * TAU + w * .12; if (Math.abs(angleDiff(a, gap + Math.PI)) < .1) continue; this.orb(a, 170 + w * 20); }
      yield .35;
    }
  }
  *m_parry_orbs() {
    this.say(rand() < .5 ? 'Returning these would be... inappropriate.' : 'Please do not reply to this memo.', 1.8);
    for (let i = 0; i < 4; i++) {
      this.tele(.5, 'charge', '#ffec5c'); yield .5;
      const a = this.angP(); G.sfx('plasma');
      this.orb(a, 230, { deflect: true, r: 12, dmg: 16, color: '#ffec5c' });
      for (const off of [-.5, .5]) this.orb(a + off, 200);
      yield .5;
    }
  }
  *m_core_dash() {
    for (let i = 0; i < 3; i++) {
      const p = this.target; if (!p) break; const a = angleTo(this.x, this.y, p.x, p.y) + (rand() - .5) * .6, L = 300, end = this.inArena(this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 50);
      this.warnLine(this.x, this.y, end.x, end.y, 34, .45); this.tele(.45, 'dash', C.core); yield .45;
      const sx = this.x, sy = this.y, set = new Set(); G.sfx('dodge');
      yield { t: .2, each: (dt, k) => { this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.vx = this.vy = 0; this.hitCircle(this.x, this.y, 36, 15, { set, knock: 380, kind: 'plasma' }); } };
      for (let k = 0; k < 8; k++) this.orb(k / 8 * TAU, 160);
      yield .2;
    }
    this.exhaust(.9, null);
  }
  *m_core_nova() {
    this.teleRed(1.1, 'nova'); this.warnCircle(this.x, this.y, 220, 1.1, { red: true }); this.say('Mandatory fun. Attendance compulsory.', 1.6); yield 1.1;
    G.sfx('explosion'); this.scene.shake(18, .5); this.hitCircle(this.x, this.y, 220, 26, { kind: 'plasma', unblockable: true, knock: 600, poise: 60 }); this.ring(this.x, this.y, 220, C.core, .5);
    for (let k = 0; k < 20; k++) this.orb(k / 20 * TAU, 140);
    this.exhaust(1.3, '...that took a lot out of me. Please hold.');
  }
  *deathSeq() {
    this.setPose('dying'); this.vis = { quake: 1 };
    this.say('Please... remove me from... the mailing list...', 4);
    for (let i = 0; i < 12; i++) { this.boom(this.x + (rand() - .5) * 120, this.y - rand() * 80 - this.z, 30 + rand() * 40, rand() < .5 ? C.goo : C.core); yield .25; }
    this.scene.shake(24, 1.2); G.fx('shockwave', this.scene, this.x, this.y, { r: 400 }); this.ring(this.x, this.y, 400, C.core, .9);
    this.setPose('dead'); yield 1.2;
  }

  // ------------------------------------------------------------ ART
  drawBoss(ctx, t) {
    if (this.core) return this.drawCore(ctx, t);
    const v = this.vis, P = this.pose, dead = P === 'dead';
    const pulse = Math.sin(t * 2) * 3, q = v.quake ? Math.sin(t * 50) * 3 : 0;
    if (this.beam != null) { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(0, -130); ctx.lineTo(Math.cos(this.beam) * 700, Math.sin(this.beam) * 700); ctx.stroke(); ctx.strokeStyle = C.vein; ctx.lineWidth = 18 + Math.sin(t * 50) * 4; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
    ctx.translate(q, 0);
    // base tendrils writhing
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i / 8), x0 = Math.cos(a) * 90, y0 = -10 + Math.sin(a) * 10, w = Math.sin(t * 2 + i) * 14;
      tube(ctx, [x0, y0, x0 * 1.4 + w, y0 + 24, x0 * 1.7 - w, y0 + 36], i % 2 ? C.fleshS : C.flesh, 12); }
    // the great brain-mass
    blob(ctx, [-110, -20, -130, -120, -80, -220 - pulse, 0, -250 - pulse, 80, -225 - pulse, 130, -130, 110, -20, 0, 0], C.flesh);
    // folds
    for (let i = 0; i < 6; i++) curve(ctx, -90 + i * 36, -200 + (i % 2) * 20, -70 + i * 36, -150, -96 + i * 36, -110 + (i % 3) * 10, C.fleshS, 4);
    for (let i = 0; i < 4; i++) curve(ctx, -60 + i * 40, -60, -40 + i * 40, -90, -66 + i * 40, -120, C.vein, 2.5);
    cracks(ctx, this.hpFrac, 21, -80, -220, 160, 160, C.vein);
    // many eyes, each tracking the player
    const p = this.target, lx = p ? clamp((p.x - this.x) / 300, -1, 1) : 0, ly = p ? clamp((p.y - this.y) / 300, -1, 1) : 0;
    const EY = [[-60, -170, 14], [50, -180, 12], [0, -205, 10], [-20, -130, 26], [70, -120, 11], [-85, -100, 9], [30, -150, 8], [95, -170, 7]];
    EY.forEach(([x, y, r], i) => { const blink = v.eyesShut || (Math.sin(t * .7 + i * 2.3) > .985) || dead; eye(ctx, x, y, r, { lx, ly, iris: v.eyeGlow ? '#ff4a6a' : C.eye, lid: blink ? 1 : (i === 3 ? .25 : 0), lidColor: C.fleshS, brow: i === 3, angry: 1, browColor: C.fleshS, browW: 7, mood: dead ? 'x' : null }); });
    // mouth with a dreadful corporate smile
    const mo = v.mouth ? .6 + .4 * Math.sin(t * 20) : .15;
    shape(ctx, '#2a0a3a', c => { c.moveTo(-50, -66); c.quadraticCurveTo(0, -66 + 40 * mo + 10, 50, -66); c.quadraticCurveTo(0, -56, -50, -66); });
    for (let i = 0; i < 7; i++) poly(ctx, [-42 + i * 14, -64, -36 + i * 14, -54 - mo * 8, -30 + i * 14, -64], '#fff8e8', 1.5);
    // tiny tie and lanyard ID badge
    line(ctx, [-40, -50, 0, -20, 40, -50], C.badge, 3);
    rect(ctx, -14, -24, 28, 20, C.badge, 2.5, 3); rect(ctx, -10, -20, 8, 10, C.fleshL, 1.5); line(ctx, [2, -18, 10, -18], INK, 2); line(ctx, [2, -12, 10, -12], INK, 2);
    poly(ctx, [-4, -46, 4, -46, 6, -34, 0, -28, -6, -34], C.tie, 2);
    // shield bubble
    if (this.shielded && !dead) {
      ctx.save(); ctx.globalAlpha = .55 + .15 * Math.sin(t * 3); ctx.fillStyle = C.shield; ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, -120, 160, 150, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.globalAlpha = .5; for (let i = 0; i < 6; i++) { const a = t * .5 + i * TAU / 6; ctx.beginPath(); ctx.arc(Math.cos(a) * 120, -120 + Math.sin(a) * 110, 18, 0, TAU); ctx.stroke(); }
      ctx.restore();
    }
  }
  drawCore(ctx, t) {
    const P = this.pose; ctx.translate(0, -this.z - 40);
    if (P === 'dead') ctx.scale(1 - Math.min(1, this.poseT), 1 - Math.min(1, this.poseT));
    // orbiting shards
    for (let i = 0; i < 5; i++) { const a = t * 2 + i * TAU / 5; ctx.save(); ctx.translate(Math.cos(a) * 46, Math.sin(a) * 20); ctx.rotate(a); poly(ctx, [-8, 0, 0, -10, 8, 0, 0, 10], C.flesh, 2.5); ctx.restore(); }
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 60); g.addColorStop(0, 'rgba(255,74,200,.6)'); g.addColorStop(1, 'rgba(255,74,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 60, 0, TAU); ctx.fill();
    blob(ctx, [-26, 0, -20, -22, 0, -30, 22, -20, 28, 4, 12, 24, -12, 24], C.core);
    const p = this.target, lx = p ? clamp((p.x - this.x) / 200, -1, 1) : 0, ly = p ? clamp((p.y - this.y) / 200, -1, 1) : 0;
    eye(ctx, 0, -2, 14, { lx, ly, iris: this.telegraph > 0 ? '#ff2a3a' : C.eye, brow: false, mood: this.staggerT > 0 ? 'spiral' : null });
    // the lanyard survives
    line(ctx, [-16, 10, 0, 26, 16, 10], C.badge, 2.5); rect(ctx, -7, 24, 14, 10, C.badge, 2, 2);
    cracks(ctx, this.hpFrac / .4, 23, -20, -20, 40, 40, '#fff');
  }
}

class BroodNode extends Actor {
  constructor(b, x, y, hp) {
    super({ x, y, r: 30, team: 'enemy', maxHp: hp, hp, maxPoise: 999, poise: 999, mass: Infinity, knockResist: 1, solid: false, name: 'Brood Node', kind: 'brood_node', bleed: 'goo', bleedColor: '#c05aff' });
    this.b = b; this.spawnT = 3 + rand() * 4; this.t = rand() * 10; this.tags.add('boss_part');
  }
  update(dt, sc) {
    this.tickActor(dt); this.t += dt; if (this.b.dying || this.b.dead) { this.dead = true; return; }
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = 8 + rand() * 3; this.telegraph = .6; this.b.later(.6, () => { if (!this.dead) this.b.summon('swarm_drone', this.x + (rand() - .5) * 40, this.y + 40, makeBug); }); }
  }
  onDeath(sc) { this.b.boom(this.x, this.y - 20, 50, C.goo); this.b.hazard(this.x, this.y, 50, 6, { dps: 10, style: 'goo', kind: 'goo' }); const left = this.b.nodes.filter(n => !n.dead && n !== this).length; this.b.say(left ? `Node offline. ${left} remaining. This will be reflected in your review.` : 'All nodes offline. Who approved this?!', 2.4); }
  draw(ctx, sc) {
    const t = this.t; A.flash = this.flash > 0; A.out = this.telegraph > 0 && Math.sin(t * 30) > 0 ? '#ffec5c' : INK;
    const s = 1 + Math.sin(t * 3) * .06;
    ctx.save(); ctx.scale(s, 2 - s);
    blob(ctx, [-30, 0, -28, -36, 0, -56, 28, -36, 30, 0, 0, 8], C.fleshS);
    for (let i = 0; i < 4; i++) ellipse(ctx, -14 + (i % 2) * 28, -18 - (i >> 1) * 20, 8, 10, C.acid, 2);
    ellipse(ctx, 0, -30, 10, 12, C.eye, 2.5); circle(ctx, 0, -30, 4, INK, 0);
    ctx.restore();
    // tether to the Overmind
    if (!this.b.dead) { ctx.save(); ctx.globalAlpha = .4 + .2 * Math.sin(t * 6); ctx.strokeStyle = '#c8a0ff'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(this.b.x - this.x, this.b.y - 140 - this.y); ctx.stroke(); ctx.restore(); }
    // hp pip bar
    const f = this.hp / this.maxHp; ctx.fillStyle = INK; ctx.fillRect(-26, -72, 52, 8); ctx.fillStyle = C.vein; ctx.fillRect(-24, -70, 48 * f, 4);
    A.flash = false; A.out = INK;
  }
}
class Tendril extends Entity {
  constructor(b, x, y, a, L) { super({ x, y, r: 10, body: false, solid: false, autoMove: false, layer: 1, shadow: false }); this.a = a; this.L = L; this.life = .7; this.sortY = 0; }
  update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; }
  draw(ctx, sc) {
    A.flash = false; A.out = INK; const k = Math.min(1, (.7 - this.life) * 8), t = sc.time;
    ctx.globalAlpha = Math.min(1, this.life * 4); const pts = [];
    for (let i = 0; i <= 10; i++) { const d = i / 10 * this.L * k, w = Math.sin(i * 1.3 + t * 10) * 10; pts.push(Math.cos(this.a) * d - Math.sin(this.a) * w, Math.sin(this.a) * d + Math.cos(this.a) * w); }
    tube(ctx, pts, C.flesh, 22); ctx.globalAlpha = 1;
  }
}
class Spike extends Entity {
  constructor(b, x, y) { super({ x, y, r: 10, body: false, solid: false, autoMove: false, layer: 1, shadow: false }); this.life = .9; }
  update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; }
  draw(ctx) { A.flash = false; A.out = INK; const k = Math.min(1, (.9 - this.life) * 10) * Math.min(1, this.life * 3); for (let i = -1; i <= 1; i++) poly(ctx, [i * 16 - 8, 0, i * 16, -60 * k * (i ? .7 : 1), i * 16 + 8, 0], i ? C.fleshS : C.flesh, 2.5); }
}
class HiveShell extends Entity {
  constructor(b) { super({ x: b.x, y: b.y, r: 80, body: false, solid: false, autoMove: false, layer: 1 }); this.b = b; }
  update(dt, sc) { if (rand() < dt * 2) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 160, y: this.y - 40, vx: 0, vy: -30, life: 1.4, max: 1.4, size: 16, color: 'rgba(120,50,150,.5)', grow: 1, top: true }); }
  draw(ctx, sc) { A.flash = false; A.out = INK; ctx.save(); ctx.scale(1, .55); blob(ctx, [-120, 0, -130, -100, -60, -170, 30, -180, 110, -120, 120, 0], '#4a2060'); for (let i = 0; i < 5; i++) eye(ctx, -70 + i * 35, -90 + (i % 2) * 30, 9, { mood: 'x', brow: false }); ctx.restore(); }
}
function drawMemo(ctx) { ctx.rotate(this.angle + Math.sin(this.life * 10) * .3); rect(ctx, -9, -11, 18, 22, '#e8f4ff', 2.5, 1); line(ctx, [-5, -5, 5, -5], '#9aa4b0', 2); line(ctx, [-5, 0, 5, 0], '#9aa4b0', 2); line(ctx, [-5, 5, 2, 5], '#9aa4b0', 2); rect(ctx, 2, -11, 7, 5, '#c05aff', 0); }
function drawGlob(ctx, e, t) { blob(ctx, [-8, 2, -4, -8, 6, -6, 9, 4, 0, 9], '#9ae03a'); circle(ctx, -2, -2, 2.5, '#e8ffb0', 0); }
function drawOrb(ctx) { circle(ctx, 0, 0, this.r + 1, this.color, 2.5); circle(ctx, -2, -2, this.r * .35, '#fff', 0); }
function drawParryOrb(ctx, sc) { const s = 1 + Math.sin(sc.time * 20) * .15; circle(ctx, 0, 0, (this.r + 2) * s, this.team === 'player' ? '#2ec4b6' : '#ffec5c', 3); circle(ctx, 0, 0, this.r * .5, '#fff', 0); }
function makeBug(scene, x, y) {
  const m = new Minion({ x, y, r: 10, maxHp: 30, speed: 190, dmg: 9, kind: 'swarm_drone', name: 'Swarm Drone', bleed: 'goo', bleedColor: '#c05aff' });
  m.draw = function (ctx, sc) { const t = sc.time, s = Math.cos(this.face) < 0 ? -1 : 1; A.flash = this.flash > 0; A.out = this.telegraph > 0 ? '#ffec5c' : INK; ctx.translate(0, -14 + Math.sin(t * 12) * 2); ctx.scale(s, 1);
    for (const k of [-1, 1]) { ctx.save(); ctx.rotate(k * (.3 + Math.sin(t * 40) * .3)); ellipse(ctx, -4, -10 * k, 10, 4, 'rgba(220,200,255,.7)', 2); ctx.restore(); }
    ellipse(ctx, 0, 0, 12, 8, C.flesh); circle(ctx, 9, -2, 6, C.fleshL); circle(ctx, 11, -3, 2.5, C.eye, 1.5); A.flash = false; A.out = INK; };
  return m;
}
function makeBigBug(scene, x, y) {
  const m = new Minion({ x, y, r: 16, maxHp: 120, speed: 120, dmg: 16, kind: 'swarm_warrior', name: 'Swarm Warrior', bleed: 'goo', bleedColor: '#c05aff' });
  m.draw = function (ctx, sc) { const t = sc.time, s = Math.cos(this.face) < 0 ? -1 : 1; A.flash = this.flash > 0; A.out = this.telegraph > 0 ? '#ffec5c' : INK; ctx.scale(s * 1.4, 1.4);
    line(ctx, [-6, -10, -10, 0], INK, 4); line(ctx, [6, -10, 10, 0], INK, 4); ellipse(ctx, 0, -18, 12, 12, C.fleshS); circle(ctx, 4, -32, 8, C.flesh); circle(ctx, 7, -33, 3, C.eye, 1.5);
    tube(ctx, [8, -22, 20, -34, 26, -20], C.fleshL, 4); A.flash = false; A.out = INK; };
  return m;
}

R.bosses.swarm_overmind = (scene, x, y, opts = {}) => new SwarmOvermind(scene, x, y, opts);
