// THE HEIRLOOM: Barnaby Vexwold XIV's ancestral siege-mech, rebuilt around a rocket. Replaces the age-5 boss (id rival_rocket).
// Built from Baron Bastion's salvaged siege tower (age 1). House Vexwold motto: "We Remember."
//  Phase 1 "CLAMPED"          (100-66%) the mech is clamped to the gantry. Halberd, boiling oil, heraldic volleys,
//                                        the PORTCULLIS BOLT (deflect it back into the cockpit for a huge crit).
//  Phase 2 "IGNITION"         (66-33%)  the rocket lights. Gravity in the arena drops 1 -> .66 -> .33 and drags
//                                        everything toward the exhaust (south). Brace on walls. Fuel valves appear:
//                                        cable-yank or smash them to choke the engine (long punish window).
//  Phase 3 "MARKET CORRECTION" (33-0%)  in orbit. Zero-G. Debris and antennas drift in. He rams (splat him into
//                                        debris!), grapples, fires shareholder missiles, sells liquidity rings.
import { R } from '../../core/registry.js';
import { G } from '../../core/game.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { clamp, lerp, dist, angleTo, rand, TAU } from '../../core/math.js';
import { Boss, puffDraw } from '../../bosses/boss.js';
import { INK, GOLD, RED, TEAL, CYAN, PAPER, circ, ell, rect, poly, line, text, ensureGrav, isA5, A5, hughBark, pick } from './util.js';
import { setZoneG } from './props.js';
import { stat } from './physics.js';

const C = { wood: '#8a5a2a', woodD: '#5a3a1a', plate: '#c8c4bc', plateS: '#8a8f9a', purple: '#5a2a6a', purpleL: '#8a4aa0', gold: '#ffc53d', skin: '#f4d0b0', hair: '#2a1a1a', fire: '#ffb02e', glass: 'rgba(160,230,255,.45)' };

const DEF = {
  id: 'rival_rocket', name: 'Barnaby Vexwold XIV', title: 'in THE HEIRLOOM, Siege-Rocket of House Vexwold', age: 5,
  hp: 820, poise: 140, r: 40, mass: 80, speed: 90, armor: .12, height: 170, shadowW: 1.4,
  resist: { laser: .85 }, phases: [.66, .33], gap: [.9, .7, .55], idleDist: 200, backOff: true, zoom: .78,
  trophy: 'The Vexwold Tapestry (Slightly Singed)', defeatLine: 'House Vexwold has been politely deorbited.', bleed: 'sparks',
  moves: [
    { id: 'halberd', w: 3, max: 150, maxPh: 2 },
    { id: 'portcullis', w: 2.4, min: 120, cd: 6, maxPh: 2 },
    { id: 'oil', w: 2, cd: 7, maxPh: 1 },
    { id: 'volley', w: 2.2, cd: 4 },
    { id: 'kneel_grab', w: 1.6, max: 120, cd: 6, maxPh: 1 },
    { id: 'exhaust_wash', w: 1.4, cd: 10, maxPh: 1 },
    { id: 'thrust_charge', w: 2.6, ph: 2, maxPh: 2, cd: 4, min: 100 },
    { id: 'fairing', w: 2, ph: 2, maxPh: 2, cd: 5 },
    { id: 'maxq', w: 2, ph: 2, maxPh: 2, max: 170, cd: 5 },
    { id: 'valves', w: 3, ph: 2, maxPh: 2, cd: 16, can: b => !b.valves.some(v => !v.dead) },
    { id: 'ram', w: 3, ph: 3, cd: 3.5, min: 80 },
    { id: 'grapple', w: 2, ph: 3, cd: 7 },
    { id: 'shareholders', w: 2.2, ph: 3, cd: 6 },
    { id: 'liquidity', w: 2, ph: 3, cd: 5 },
    { id: 'halberd', w: 1.5, ph: 3, max: 140 },
  ],
  lines: {
    intro: ['HUGH. Thirteen generations. Thirteen tapestries. One lamp. WE REMEMBER.', 'Behold THE HEIRLOOM. My ancestor\'s siege tower. Plus a rocket. Mostly the rocket.'],
    hurt: ['That was a load-bearing heirloom!', 'Grandfather built this with his OWN SERFS!', 'You scratched the crest. THE CREST.', 'Put it on the tapestry. Put it ALL on the tapestry.'],
    hitPlayer: ['For the House!', 'Feudalism: still undefeated!', 'That one\'s going in the family newsletter.'],
    stagger: ['The clamps! Who designed these clamps?! Oh. Great-uncle Osric.', 'Insurance will hear about this!'],
    parried: ['You PARRIED an heirloom?!'],
    blocked: ['Blocking is for peasants!'],
    phase2: ['RELEASE THE CLAMPS. IGNITION SEQUENCE: TEN. NINE. I\'LL SKIP AHEAD.'],
    phase3: ['ORBIT. The tapestry will be visible from SPACE. And so will your DEFEAT.'],
    death: ['The tapestry... make sure they... sew me heroically...', 'We... remember... ow.'],
  },
};

const TINTS = { 1: 'CLAMPED', 2: 'IGNITION', 3: 'MARKET CORRECTION' };

class Heirloom extends Boss {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts, DEF);
    this.vis = {}; this.bubbleY = 210; this.minionCap = 3; this.valves = []; this.bolts = []; this.spawned = []; this.count = 10; this.countT = 0; this.zeroG = false; this.chase = !!A5().chase;
    if (this.chase) { this.maxHp = this.hp = Math.round(this.hp * 1.2); }
  }
  onAdd(scene) {
    super.onAdd(scene);
    this.pad = { x: this.home.x, y: this.home.y - this.arenaRY + 60 };
    const g = ensureGrav(scene);
    this.zone = { id: 'heirloom', x: this.home.x - this.arenaR - 80, y: this.home.y - this.arenaRY - 80, w: (this.arenaR + 80) * 2, h: (this.arenaRY + 80) * 2, g: 1 };
    g.zones.push(this.zone);
    scene.a5boss = this;
  }
  cleanup() {
    const sc = this.scene; if (!sc) return;
    const g = sc.a5g; if (g) { g.dir = null; g.zones = g.zones.filter(z => z !== this.zone); }
    for (const e of this.spawned) { e.dead = true; } for (const v of this.valves) v.dead = true;
    if (sc.a5boss === this) sc.a5boss = null;
  }
  moveEnded() { super.moveEnded(); this.vis = {}; this.onWall = null; }
  onAbort() { this.vis = {}; this.onWall = null; }
  canPhaseNow() { return true; }
  passive(dt, sc) {
    this.damageSmoke(dt, 0, -110, 'rgba(40,40,50,.6)');
    if (this.pendingPhase && this.staggerT > 0 && !this.dying) { this.staggerT = 0; this.riposteT = 0; } // phase changes never wait on a stagger
    if (this.orbit && !sc.decals.includes(this.orbit)) sc.decals.unshift(this.orbit);
    // deflected Portcullis Bolts that reach the cockpit: the big crit
    for (const b of this.bolts) {
      if (b.dead || b.team === 'enemy' || b._used) continue;
      if (dist(b.x, b.y, this.x, this.y - 40) < this.r + 34) {
        b._used = true; b.dead = true;
        const p = this.target;
        sc.hit({ owner: p || this, team: 'player', shape: 'circle', x: this.x, y: this.y, r: this.r + 10, dmg: Math.round(110 * (p?.dmgMult || 1)), poise: 200, knock: 0, kind: 'blunt', hitSet: new Set(), crit: true });
        sc.floatText(this.x, this.y - 170, 'RETURN TO SENDER!', GOLD, 24, 1.4); G.hitstop(.12); sc.shake(14, .4); G.sfx('hit_heavy');
        this.abort(); this.exhaust(2.4, 'MY COCKPIT! It\'s a FAMILY cockpit!');
        stat('deflects'); bus.emit('a5:portcullis', {});
      }
    }
    this.bolts = this.bolts.filter(b => !b.dead);
    // ignition: looping ten-count, gravity steps down, everything drifts toward the exhaust
    if (this.phase === 2 && !this.dying) {
      this.countT += dt;
      if (this.countT >= 1) { this.countT = 0; this.count--; if (this.count <= 3 && this.count > 0) G.sfx('ui_click');
        if (this.count <= 0) { this.count = 10; this.burst(); } }
      const hf = this.hpFrac, g = hf > .55 ? .66 : .33;
      if (this.zone.g !== g) { setZoneG(sc, this.zone, g); sc.floatText(this.x, this.y - 200, `GRAVITY ${Math.round(g * 100)}%`, CYAN, 20, 1.2); }
      sc.a5g.dir = { x: 0, y: 1, acc: g > .5 ? 140 : 210 };
      // the exhaust: bottom strip of the arena burns
      this.exT = (this.exT || 0) - dt;
      if (this.exT <= 0) { this.exT = .5; const y = this.home.y + this.arenaRY - 50; for (let x = this.home.x - this.arenaR + 40; x < this.home.x + this.arenaR; x += 90) this.hazard(x, y, 48, .6, { dps: 26, style: 'exhaust', kind: 'fire', extra: { tick: .25 } }); }
    }
    if (this.zeroG && !this.dying) { this.z = 24 + Math.sin(this.t * 1.4) * 10; }
  }
  burst() { // count hits zero: a full-arena engine pulse: brace or get thrown into the exhaust
    const sc = this.scene, p = this.target; G.sfx('explosion'); sc.shake(16, .6);
    sc.floatText(this.x, this.y - 220, 'ZERO! FULL THRUST!', RED, 26, 1.3);
    if (p && !p.a5?.braced) { p.vy += 520; p.vx += (rand() - .5) * 120; sc.floatText(p.x, p.y - 60, 'BRACE!', RED, 18, .8); }
    for (const e of sc.entities) if (e.isEnemyAI && !e.isBoss && !e.dead && !e.a5braced) { e.vy += 400; e._a5knockT = 1; }
  }
  idle(dt) {
    if (this.phase === 1) { // clamped: shuffles near the gantry only
      const p = this.target; if (!p) return; this.faceToward(p.x, p.y, 3, dt);
      const want = { x: clamp(p.x, this.home.x - 160, this.home.x + 160), y: this.pad.y + 120 };
      if (dist(this.x, this.y, want.x, want.y) > 30) { this.moveToward(want.x, want.y, this.speed * .5, dt, 4); this.setPose('walk'); } else this.setPose('idle');
      return;
    }
    super.idle(dt);
    if (this.zeroG) { this.vx *= .985; this.vy *= .985; }
  }
  drawHud(ctx) {
    if (this.dying) return;
    const W = G.w; ctx.save(); ctx.textAlign = 'center';
    ctx.font = "22px 'Luckiest Guy', Nunito, sans-serif"; ctx.lineWidth = 5; ctx.strokeStyle = INK;
    const lab = `PHASE ${this.phase}: ${TINTS[this.phase]}${this.chase ? '  (CHASE: he launched first!)' : ''}`;
    ctx.strokeText(lab, W / 2, 92); ctx.fillStyle = this.phase === 3 ? CYAN : this.phase === 2 ? '#ff8a3d' : PAPER; ctx.fillText(lab, W / 2, 92);
    if (this.phase === 2) { const s = `T-MINUS ${this.count}`; ctx.font = "34px 'Luckiest Guy', Nunito, sans-serif"; ctx.lineWidth = 6; ctx.strokeText(s, W / 2, 130); ctx.fillStyle = this.count <= 3 && Math.sin(G.time * 12) > 0 ? RED : GOLD; ctx.fillText(s, W / 2, 130);
      ctx.font = 'italic 800 13px Nunito, sans-serif'; const h = 'Hold BLOCK next to a wall to brace. Yank or smash the fuel valves!'; ctx.lineWidth = 4; ctx.strokeText(h, W / 2, 150); ctx.fillStyle = PAPER; ctx.fillText(h, W / 2, 150); }
    if (this.phase === 3) { ctx.font = 'italic 800 13px Nunito, sans-serif'; const h = 'ZERO-G: thrust, Shift-cable to antennas, make him splat into debris.'; ctx.lineWidth = 4; ctx.strokeText(h, W / 2, 112); ctx.fillStyle = PAPER; ctx.fillText(h, W / 2, 112); }
    ctx.restore();
  }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { banner: 1 };
    if (this.chase) { this.say('Too late, lamp! We launched FIRST. You\'ll have to catch us. Uphill.', 3.4); yield 3; }
    this.say(this.lines.intro[0], 3.6); yield 3.2;
    this.say(this.lines.intro[1], 3); this.vis = { halberd: 1 }; G.sfx('hit_heavy'); this.scene.shake(8, .4); yield 2.6;
    this.vis = {}; this.invuln = 0; this.noStagger = false;
  }
  // ---------------------------------------------------------------- phase 1
  *m_halberd() {
    const a = this.angP(); this.face = a;
    this.tele(.6, 'wind', '#ffec5c'); this.vis = { halberd: 2 }; this.warnCone(this.x, this.y, a, 2.0, 190, .6); yield .6;
    G.sfx('swing_heavy'); this.vis = { halberd: 3 };
    this.hitArc(190, 2.0, 22, { angle: a, knock: 420, poise: 40, kind: 'slash' }); yield .35;
    if (this.phase > 1 || rand() < .5) { const b = this.angP(); this.tele(.35, 'wind'); this.warnCone(this.x, this.y, b, 1.6, 200, .35); yield .35; G.sfx('swing_heavy'); this.hitArc(200, 1.6, 26, { angle: b, knock: 480, poise: 50, kind: 'slash' }); yield .3; }
    this.vis = {}; yield .4;
  }
  *m_portcullis() {
    this.tele(.9, 'aim', '#ffec5c'); this.vis = { crossbow: 1 };
    this.say(pick(['PORTCULLIS BOLT! A family recipe!', 'Catch, peasant!', 'This bolt took the castle of Lord Fennick. TWICE.']), 1.8);
    yield { t: .9, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 6, dt); } };
    const a = this.angP(); G.sfx('swing_heavy');
    const b = this.shoot({ angle: a, speed: 300, dmg: 30, kind: 'blunt', r: 18, color: '#8a8f9a', life: 4, deflectable: true, knock: 420, poise: 60, y: this.y - 40,
      draw: function (ctx) { ctx.rotate(this.angle); rect(ctx, -26, -16, 52, 32, this.team === 'enemy' ? '#6a6a7a' : '#7ad8f0', 3, 2); for (let i = -18; i <= 18; i += 12) line(ctx, i, -16, i, 16, INK, 3); line(ctx, -26, 0, 26, 0, INK, 3); poly(ctx, [26, -8, 38, 0, 26, 8], GOLD, 2); } });
    this.bolts.push(b);
    if (!A5().flags.portHint) { A5().flags.portHint = true; hughBark('A portcullis! If I deflect it (parry, or swing the blade) it\'ll go right back into his cockpit.', 'port', 99); }
    this.vis = {}; yield 1.0;
  }
  *m_oil() {
    this.tele(.7, 'pour'); this.vis = { cauldron: 1 }; this.say('BOILING OIL! Traditional AND renewable!', 1.8); yield .7;
    const p = this.target; if (!p) return;
    for (let i = 0; i < 4; i++) { const tx = p.x + (rand() - .5) * 220, ty = p.y + (rand() - .5) * 200;
      this.lob(tx, ty, .9, { r: 60, red: true, onLand: (sc, L) => { this.hazard(tx, ty, 60, 5, { dps: 20, style: 'fire', kind: 'fire' }); G.fx('dust', sc, tx, ty, { n: 6 }); }, draw: (ctx) => { circ(ctx, 0, 0, 9, '#3a2a1a', 2); circ(ctx, -2, -3, 3, '#ffb02e', 0); } });
      yield .18; }
    if (!A5().flags.oilHint) { A5().flags.oilHint = true; hughBark('Fire on the ground! A heat VENT (R) should blow it out.', 'oil', 99); }
    this.vis = {}; yield .7;
  }
  *m_volley() {
    this.tele(.6, 'aim'); this.vis = { banner: 1 }; yield .6;
    const n = this.phase === 3 ? 9 : 7, base = this.angP();
    for (let w = 0; w < (this.phase > 1 ? 2 : 1); w++) {
      for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * .16 + w * .08; this.shoot({ angle: a, speed: 380, dmg: 12, kind: 'laser', r: 6, color: '#c05aff', life: 2.2, deflectable: true, y: this.y - 60,
        draw: function (ctx) { ctx.rotate(this.angle); poly(ctx, [-8, -6, 8, 0, -8, 6], this.team === 'enemy' ? '#c05aff' : '#7ad8f0', 2); } }); }
      G.sfx('laser'); yield .35;
    }
    this.vis = {}; yield .5;
  }
  *m_kneel_grab() {
    const p = this.target; if (!p) return;
    this.teleRed(.8, 'kneel'); this.vis = { kneel: 1 }; this.warnCircle(this.x, this.y + 40, 120, .8, { red: true }); this.say('KNEEL. Before your BETTERS.', 1.4); yield .8;
    const r = this.hitCircle(this.x, this.y + 40, 120, 10, { unblockable: true, knock: 0, poise: 20 });
    if (r.some(h => h.target === p && !h.res?.dodged)) {
      this.say('Feudal TOSS!', 1.2); yield .5;
      const a = angleTo(this.x, this.y, p.x, p.y) + (rand() - .5) * .6; p.vx = Math.cos(a) * 700; p.vy = Math.sin(a) * 700; p._a5knockT = 1; G.sfx('swing_heavy');
    } else this.exhaust(1.4, 'Hold still! I\'m being TRADITIONAL!');
    this.vis = {}; yield .4;
  }
  *m_exhaust_wash() {
    this.tele(.5, 'remote'); this.vis = { lever: 1 }; this.say('Engine test! House policy: never wait for "one".', 1.8); yield .5;
    const xs = [-1, 0, 1].map(i => this.home.x + i * 160 + (rand() - .5) * 40), y0 = this.pad.y + 40;
    for (const x of xs) this.warnLine(x, y0, x, y0 + this.arenaRY * 2 - 100, 46, 1.4, { red: true });
    yield 1.4;
    for (const x of xs) for (let y = y0 + 20; y < y0 + this.arenaRY * 2 - 80; y += 60) this.hazard(x, y, 46, 2.2, { dps: 30, style: 'exhaust', kind: 'fire', extra: { tick: .25 } });
    this.scene.shake(10, 2); G.sfx('explosion'); this.vis = {}; yield .9;
  }
  // ---------------------------------------------------------------- phase 2
  *m_thrust_charge() {
    const a = this.angP(); this.face = a; const L = 460;
    this.teleRed(.6, 'dash'); this.vis = { jets: 1 }; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 60, .6, { red: true }); yield .6;
    const set = new Set(); let wall = false; this.onWall = () => { wall = true; }; G.sfx('dodge');
    yield { t: L / 700, until: () => wall, each: () => { this.vx = Math.cos(a) * 700; this.vy = Math.sin(a) * 700; this.vis = { jets: 2 }; this.hitCircle(this.x, this.y, 52, 22, { knock: 480, set }); this.scene.particles.push({ draw: puffDraw, x: this.x - Math.cos(a) * 40, y: this.y, vx: -Math.cos(a) * 100, vy: -Math.sin(a) * 100, life: .45, max: .45, size: 18, color: C.fire, grow: 1 }); } };
    this.onWall = null; this.vx *= .2; this.vy *= .2;
    if (wall) { this.scene.shake(12, .4); G.sfx('hit_heavy'); this.exhaust(1.6, 'Who put a WALL in my LAUNCH CORRIDOR?'); }
    else { this.vis = {}; yield .5; }
  }
  *m_fairing() {
    this.tele(.6, 'aim'); this.vis = { fairing: 1 }; this.say('Fairing separation! Duck, or don\'t, I\'m not your father!', 1.8); yield .6;
    const a = this.angP(), sx = this.x, sy = this.y - 60, self = this;
    this.shoot({ angle: a, speed: 420, dmg: 20, kind: 'blunt', r: 24, life: 3.2, pierce: 99, knock: 360, color: '#ddd', y: sy,
      update: (pr, dt) => { pr.t2 = (pr.t2 || 0) + dt; if (pr.t2 > .9 && !pr.back) { pr.back = true; pr.hitSet.clear(); } if (pr.back) { const b = angleTo(pr.x, pr.y, self.x, self.y - 60); pr.angle = b; pr.vx = Math.cos(b) * 460; pr.vy = Math.sin(b) * 460; if (dist(pr.x, pr.y, self.x, self.y - 60) < 40) pr.dead = true; } },
      draw: function (ctx, sc) { ctx.rotate(sc.time * 14); ell(ctx, 0, 0, 26, 12, PAPER, 3); line(ctx, -20, 0, 20, 0, RED, 3); } });
    this.vis = {}; yield 2.2;
  }
  *m_maxq() {
    this.teleRed(.7, 'shudder'); this.warnCircle(this.x, this.y, 170, .7, { red: true }); this.say('MAX-Q! Maximum... queasiness!', 1.4); yield .7;
    for (let i = 0; i < 3; i++) { this.hitCircle(this.x, this.y, 170, 14, { knock: 420, poise: 30 }); this.ring(this.x, this.y, 170); this.scene.shake(8, .2); G.sfx('hit_heavy'); yield .32; }
    this.vis = {}; yield .5;
  }
  *m_valves() {
    this.tele(.5, 'remote'); this.vis = { lever: 1 }; this.say('Fuel pressure CRITICAL. Valves... deploy! Wait, not those valves!', 2.2); yield .5;
    for (const k of [-1, 1]) { const v = this.scene.add(new Valve(this, this.home.x + k * (this.arenaR * .7), this.home.y + 20)); this.valves.push(v); }
    if (!A5().flags.valveHint) { A5().flags.valveHint = true; hughBark('Fuel valves! If I yank them (Shift-cable) or smash them, his engine chokes.', 'valve', 99); }
    this.vis = {}; yield .6;
  }
  valveBroken(v) {
    const sc = this.scene; sc.floatText(v.x, v.y - 60, 'VALVE YANKED!', GOLD, 20, 1.2); G.sfx('explosion'); sc.shake(10, .3);
    if (this.valves.every(q => q.dead || q === v)) { this.abort(); this.exhaust(4, 'FLAMEOUT! Somebody pour me a DIFFERENT engine!'); this.count = 10; }
    else { this.abort(); this.exhaust(1.6, 'Fuel pressure! FUEL PRESSURE!'); }
  }
  // ---------------------------------------------------------------- phase 3
  *m_ram() {
    const a = this.angP(); this.face = a; const L = 560;
    this.teleRed(.7, 'dash'); this.vis = { jets: 1 }; this.warnLine(this.x, this.y, this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 70, .7, { red: true });
    this.say(pick(['RENDEZVOUS!', 'Hostile docking procedure!', 'Prepare to be ACQUIRED!']), 1.2); yield .7;
    const set = new Set(); let hit = null; this.onWall = () => { hit = 'wall'; }; G.sfx('dodge');
    yield { t: L / 650, until: () => hit, each: () => { this.vx = Math.cos(a) * 650; this.vy = Math.sin(a) * 650; this.vis = { jets: 2 };
      for (const e of this.spawned) if (!e.dead && e.tags.has('a5_hull') && dist(e.x, e.y, this.x, this.y) < this.r + (e.r || 20)) hit = e;
      this.hitCircle(this.x, this.y, 56, 24, { knock: 520, set }); } };
    this.onWall = null;
    if (hit) { // he splatted himself
      this.vx = -Math.cos(a) * 120; this.vy = -Math.sin(a) * 120; this.scene.shake(14, .5); G.sfx('hit_heavy');
      const dmg = Math.round(this.maxHp * .035); this.hp = Math.max(1, this.hp - dmg); this.scene.floatText(this.x, this.y - 120, `SPLAT! ${dmg}`, GOLD, 22, 1.2);
      if (hit !== 'wall') { hit.vx = Math.cos(a) * 160; hit.vy = Math.sin(a) * 160; }
      stat('splats'); this.exhaust(2.4, 'Who parked DEBRIS in my ORBIT?!');
    } else { this.vx *= .5; this.vy *= .5; this.vis = {}; yield .4; }
  }
  *m_grapple() {
    const p = this.target; if (!p) return;
    this.tele(.6, 'aim'); this.vis = { hook: 1 }; this.say('The family grappling hook! It has taken many castles. And one cousin.', 2); yield .6;
    const a = this.angP(); G.sfx('bow');
    this.shoot({ angle: a, speed: 620, dmg: 8, kind: 'blunt', r: 10, life: .9, color: '#9aa4b0', y: this.y - 50, knock: 0,
      onHit: (sc, t) => { if (t === p && !p.a5?.braced) { const b = angleTo(p.x, p.y, this.x, this.y); p.vx = Math.cos(b) * 640; p.vy = Math.sin(b) * 640; this.say('Come HERE! Family meeting!', 1.2); this.later(.4, () => { if (!this.dying) this.hitCircle(this.x, this.y, 90, 18, { knock: 500 }); }); } else if (t === p) sc.floatText(p.x, p.y - 60, 'BRACED! (hook slips)', TEAL, 15, 1); },
      draw: function (ctx) { ctx.rotate(this.angle); line(ctx, -14, 0, 8, 0, INK, 4); poly(ctx, [8, -8, 16, 0, 8, 8], '#9aa4b0', 2); } });
    yield .9; this.vis = {}; yield .3;
  }
  *m_shareholders() {
    this.tele(.7, 'pods'); this.vis = { pods: 1 }; this.say('Shareholder value! DELIVERED! EXPLOSIVELY!', 1.8); yield .7;
    const p = this.target; if (!p) return;
    for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .4;
      this.shoot({ x: this.x + (i % 2 ? 22 : -22), y: this.y - 130, angle: a, speed: 200, dmg: 0, kind: 'explosion', r: 8, color: '#ff8a3a', life: 4.5, deflectable: true, homing: { target: p, turn: 1.4 }, explode: { r: 54, dmg: 15 },
        draw: function (ctx) { ctx.rotate(this.angle); rect(ctx, -10, -4, 20, 8, '#e8eef4', 2, 3); poly(ctx, [10, -4, 16, 0, 10, 4], C.purple, 2); circ(ctx, -14, 0, 3 + Math.random() * 2, C.fire, 0); } });
      G.sfx('explosion', { vol: .12 }); yield .14; }
    this.vis = {}; yield .7;
  }
  *m_liquidity() {
    this.teleRed(.7, 'spin'); this.vis = { spin: 1 }; this.say('LIQUIDITY EVENT! Everybody gets a ring!', 1.6); yield .7;
    for (let w = 0; w < 3; w++) { const n = 14, off = w * .22;
      for (let i = 0; i < n; i++) { const a = off + i / n * TAU; this.shoot({ angle: a, speed: 210, dmg: 12, kind: 'laser', r: 7, life: 3.5, color: GOLD, deflectable: true, y: this.y - 50, draw: function (ctx) { circ(ctx, 0, 0, 7, this.team === 'enemy' ? GOLD : '#7ad8f0', 2); text(ctx, '$', 0, 4, 9, INK, 'center', 'nunito'); } }); }
      G.sfx('laser'); yield .5; }
    this.vis = {}; this.exhaust(1, 'Liquidity... evaporated... like my margins...');
  }
  // ---------------------------------------------------------------- phases
  *onPhase(n) {
    const sc = this.scene;
    if (n === 2) {
      this.vis = { lever: 1 }; yield .8;
      G.sfx('explosion'); sc.shake(20, 2); this.say('CLAMPS RELEASED. WE ARE GO FOR GRUDGE.', 2.4);
      for (let i = 0; i < 20; i++) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 160, y: this.y + 20, vx: (rand() - .5) * 300, vy: rand() * 200, life: 1.2, max: 1.2, size: 26, color: rand() < .5 ? C.fire : 'rgba(240,240,240,.7)', grow: 1, drag: 1.5, top: true });
      this.count = 10; this.countT = 0; this.speed = 120;
      hughBark('Gravity\'s dropping and everything\'s sliding toward his exhaust. Brace on walls (hold Block)!', 'ign', 99);
      yield 1.2; this.pushWave(220, 380); yield .6;
    } else if (n === 3) {
      for (const v of this.valves) v.dead = true; sc.a5g.dir = null;
      this.say('STAGE SEPARATION! Goodbye, lower half! You were a disappointment!', 2.6); G.sfx('explosion'); sc.shake(22, 2.4);
      yield 1.4;
      this.orbit = new Orbit(this); sc.decals.unshift(this.orbit);
      setZoneG(sc, this.zone, 0); this.zone.vacuum = true; this.zeroG = true; this.flying = true; this.speed = 110; this.friction = 1.2;
      sc.cam.targetZoom = .72;
      // debris field: hulls to brace on, antennas to swing from, things to splat him into
      const H = this.home, Rr = this.arenaR - 70;
      const sp = (id, x, y, o) => { const e = sc.spawnProp(id, x, y, o); if (e) this.spawned.push(e); return e; };
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; sp('a5_antenna', H.x + Math.cos(a) * Rr * .75, H.y + Math.sin(a) * Rr * .65); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 1.1; sp('a5_debris', H.x + Math.cos(a) * Rr * .5, H.y + Math.sin(a) * Rr * .45, { kind: pick(['panel', 'tank', 'girder', 'lunchbox']), drift: 14 }); }
      sp('a5_satellite', H.x + Rr * .3, H.y - Rr * .6);
      hughBark('ZERO-G! Thrust with WASD, Shift-cable to the antennas, and make him ram into the debris!', 'orbit', 99);
      yield 1.2; this.pushWave(240, 300); yield .6;
    }
    this.vis = {};
  }
  *deathSeq() {
    this.setPose('dying'); const sc = this.scene;
    for (let i = 0; i < 8; i++) { this.boom(this.x + (rand() - .5) * 90, this.y - rand() * 140, 34); yield .28; }
    this.say('A golden parachute! Always pack a golden... oh, it\'s a tapestry. I packed the tapestry.', 4);
    this.setPose('dead'); yield 1.2;
    this.cleanup();
  }
  die(scene, info) { super.die(scene, info); }
  onRemove() { this.cleanup(); }
  // ---------------------------------------------------------------- art
  drawBoss(ctx, t) {
    const v = this.vis, P = this.pose, s = Math.cos(this.face) < 0 ? -1 : 1;
    if (P === 'dead') { ctx.rotate(-1.3 * s); ctx.translate(-50 * s, 0); }
    ctx.translate(0, -(this.z || 0));
    ctx.save(); ctx.scale(s * 1.15, 1.15);
    const walk = P === 'walk' ? Math.sin(t * 7) : 0, kneel = v.kneel ? 18 : 0;
    // rocket on the back (phase 2+ burning)
    if (this.phase >= 2 && P !== 'dead') {
      const L = 40 + Math.sin(t * 50) * 8 + (v.jets ? 40 : 0);
      poly(ctx, [-44, -60, -30, -60 + L, -16, -60], C.fire, 2); poly(ctx, [-38, -60, -30, -60 + L * .6, -22, -60], '#fff2a0', 0);
    }
    if (this.phase < 3) { rect(ctx, -46, -190, 32, 132, PAPER, 3, 6); poly(ctx, [-46, -190, -30, -230, -14, -190], RED, 3); line(ctx, -46, -130, -14, -130, C.purple, 4); }
    // legs: siege-tower wheels in phase 1, jet legs after
    for (const k of [-1, 1]) { ctx.save(); ctx.translate(k * 20, -40 + kneel * .5); const sw = walk * k * 8;
      rect(ctx, -9, 0 + sw * .2, 18, 34, C.plateS, 3, 4); if (this.phase === 1) { circ(ctx, 0, 40, 12, C.woodD, 3); line(ctx, -8, 40, 8, 40, INK, 2); } else rect(ctx, -12, 32, 24, 10, '#3a3e4a', 3, 3); ctx.restore(); }
    // siege-tower torso: wooden planks, iron bands
    rect(ctx, -40, -150 + kneel, 80, 112, C.wood, 3, 6);
    for (let y = -136 + kneel; y < -40 + kneel; y += 18) line(ctx, -38, y, 38, y, C.woodD, 2);
    line(ctx, -40, -120 + kneel, 40, -120 + kneel, '#5a5a6a', 5); line(ctx, -40, -60 + kneel, 40, -60 + kneel, '#5a5a6a', 5);
    // portcullis chest
    rect(ctx, -22, -110 + kneel, 44, 46, '#3a3040', 3, 3); for (let x = -16; x <= 16; x += 8) line(ctx, x, -110 + kneel, x, -66 + kneel, '#8a8f9a', 3); line(ctx, -22, -92 + kneel, 22, -92 + kneel, '#8a8f9a', 3);
    if (v.crossbow) { circ(ctx, 0, -88 + kneel, 6 + Math.sin(t * 30) * 2, GOLD, 2); }
    // crest
    ctx.save(); ctx.translate(0, -132 + kneel); poly(ctx, [-12, -10, 12, -10, 12, 4, 0, 14, -12, 4], C.purple, 2.5); text(ctx, 'V', 0, 6, 12, GOLD, 'center', 'lucky'); ctx.restore();
    // cockpit (Barnaby, twirled moustache, ruff collar)
    ctx.save(); ctx.translate(6, -172 + kneel);
    rect(ctx, -26, -22, 52, 36, '#2a2a3a', 3, 10);
    circ(ctx, 0, 0, 12, C.skin, 2.5); ell(ctx, 0, 12, 16, 5, PAPER, 2);
    poly(ctx, [-12, -4, -10, -14, 8, -14, 12, -4, 0, -10], C.hair, 2);
    line(ctx, -3, 4, -11, 1, INK, 2.5); line(ctx, 3, 4, 11, 1, INK, 2.5); circ(ctx, -11, 0, 1.6, INK, 0); circ(ctx, 11, 0, 1.6, INK, 0);
    line(ctx, -6, -2, -2, -2, INK, 2); line(ctx, 2, -2, 6, -2, INK, 2);
    if (this.phase === 3) { ctx.fillStyle = C.glass; ctx.beginPath(); ctx.arc(0, -2, 22, 0, TAU); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.restore();
    // banner sails (phase 3) / heraldic banner
    if (v.banner || this.phase === 3) { ctx.save(); ctx.translate(40, -190); line(ctx, 0, 0, 0, 60, INK, 3); poly(ctx, [0, 0, 34 + Math.sin(t * 4) * 4, 8, 30, 36, 0, 30], C.purple, 2.5); text(ctx, '⚜', 16, 24, 14, GOLD, 'center', 'nunito'); ctx.restore(); }
    // halberd arm
    ctx.save(); ctx.translate(40, -110 + kneel); const ha = v.halberd === 2 ? -1.8 : v.halberd === 3 ? .9 : -.4 + walk * .1; ctx.rotate(ha);
    rect(ctx, -6, -6, 30, 12, C.plateS, 2.5, 5); line(ctx, 24, 0, 24, -96, C.woodD, 6); poly(ctx, [24, -96, 46, -84, 46, -66, 24, -74], '#c8ccd4', 2.5); poly(ctx, [24, -96, 20, -116, 28, -116], '#c8ccd4', 2);
    ctx.restore();
    // other arm: cauldron / lever / hook / pods
    ctx.save(); ctx.translate(-40, -110 + kneel); ctx.rotate(v.cauldron ? -1.2 : v.lever ? -1.6 : v.hook ? -.6 : .5);
    rect(ctx, -6, -6, 12, 34, C.plateS, 2.5, 5);
    if (v.cauldron) { ell(ctx, 0, 38, 14, 10, '#3a3a4a', 2.5); ell(ctx, 0, 32, 10, 4, C.fire, 0); }
    if (v.lever) { line(ctx, 0, 30, 0, 48, INK, 4); circ(ctx, 0, 50, 5, RED, 2); }
    if (v.hook) { poly(ctx, [-6, 30, 6, 30, 0, 46], '#9aa4b0', 2); }
    ctx.restore();
    if (v.pods) for (const k of [-1, 1]) { rect(ctx, k * 34 - 12, -168, 24, 22, C.plateS, 2.5, 4); circ(ctx, k * 34, -157, 4, Math.sin(t * 30) > 0 ? C.fire : '#3a3e4a', 1.5); }
    if (v.fairing) { ell(ctx, 0, -210, 30, 10, PAPER, 3); }
    ctx.restore();
  }
}
// valves (phase 2): yank with the cable or smash. Each one breaks the engine rhythm.
class Valve extends Entity {
  constructor(b, x, y) { super({ x, y, r: 18, hp: 70, maxHp: 70, team: 'enemy', mass: Infinity, body: true, autoMove: false, layer: 1 }); this.b = b; this.kind = 'a5_valve'; this.tags.add('a5_catch'); this.name = 'Fuel Valve'; this.noLoot = true; this.loot = null; }
  onCable(p, sc) { this.pop(sc); return 'heavy'; }
  takeHit(info, sc) { if (this.dead) return { hit: false }; this.hp -= info.dmg || 0; this.flash = .1; G.sfx('hit'); if (this.hp <= 0) this.pop(sc); return { hit: true, dmg: info.dmg }; }
  pop(sc) { if (this.dead) return; this.dead = true; G.fx('explosion', sc, this.x, this.y, { r: 50 }); this.b?.valveBroken?.(this); }
  update(dt, sc) { if (this.b?.dead || this.b?.dying) this.dead = true; }
  draw(ctx, sc) { const t = sc.time; rect(ctx, -14, -40, 28, 40, '#8a8f9a', 3, 4); circ(ctx, 0, -46, 14, RED, 3); line(ctx, -10, -46, 10, -46, INK, 3); line(ctx, 0, -56, 0, -36, INK, 3);
    for (let i = 0; i < 2; i++) { ctx.globalAlpha = .5; circ(ctx, (rand() - .5) * 10, -60 - i * 10 - (t * 40 % 20), 6, 'rgba(240,240,240,.7)', 0); } ctx.globalAlpha = 1;
    if (this.flash > 0) this.flash -= 1 / 60; rect(ctx, -20, -76, 40, 6, '#2a2140', 0, 2); rect(ctx, -20, -76, 40 * this.hp / this.maxHp, 6, GOLD, 0, 2); }
}
class Orbit {
  constructor(b) { this.b = b; this.x = b.home.x; this.y = b.home.y; this.life = 1e9; this.k = 0; this.t = 0; this.stars = []; for (let i = 0; i < 140; i++) this.stars.push({ x: (rand() - .5) * 2400, y: (rand() - .5) * 2000, s: 1 + rand() * 2.5 }); }
  draw(ctx) {
    const o = this, b = o.b; o.t += 1 / 60; o.k = (b.dead || b.dying) ? Math.max(0, o.k - .02) : Math.min(1, o.k + .01); if ((b.dead || b.dying) && o.k <= 0) o.life = 0;
    ctx.globalAlpha = o.k * .6; ctx.fillStyle = '#0a0818'; ctx.fillRect(-1400, -1200, 2800, 2400);
    ctx.globalAlpha = o.k * .9; ctx.fillStyle = '#fff'; for (const s of o.stars) { const x = ((s.x + o.t * 30 * s.s) % 2400 + 2400) % 2400 - 1200; ctx.fillRect(x, s.y, s.s, s.s); }
    ctx.globalAlpha = o.k * .35; ctx.fillStyle = '#3a8ad8'; ctx.beginPath(); ctx.arc(0, 2600, 2000, 0, TAU); ctx.fill();
    // the Vexwold tapestry, projected onto the moon
    ctx.globalAlpha = o.k * .5; ctx.fillStyle = '#e8e4d8'; ctx.beginPath(); ctx.arc(520, -520, 90, 0, TAU); ctx.fill(); ctx.fillStyle = C.purple; ctx.fillRect(490, -560, 60, 70);
    ctx.globalAlpha = 1;
  }
}

const baseFactory = R.bosses.rival_rocket;
R.bosses.rival_rocket = (scene, x, y, opts = {}) => (isA5() && scene?.regionId === 'launchpad') ? new Heirloom(scene, x, y, opts) : baseFactory(scene, x, y, opts);
// make sure any leftover boss gravity is cleared if the player leaves or dies mid-fight
bus.on('region:entered', () => { /* new scene, new a5g: nothing to clean */ });
bus.on('player:died', () => { const b = G.scene?.a5boss; if (b) b.cleanup(); });

export { Heirloom };
