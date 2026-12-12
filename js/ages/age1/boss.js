// BOSS: Baron Grimbald Bastion & The Lumbering Grievance (design/combat/02-feudal.md §8). Replaces R.bosses.baron_bastion
// (same id). P1: break any 3 of the tower's 6 timber legs (the tower itself can't be hurt); it topples toward the side with
// the most broken legs. P2: the Baron in gothic plate with his halberd Due Process (Haft Guard, Objection!, Gavel Drop,
// Filibuster, Toll Rush, Toll Collection, Rally Horn). P3 (50%): he flings himself from a trebuchet; cut the rope, bribe the
// crew, or roast him in his own oil. At 0 HP he always yields (ransom) and survives for the epilogue.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Projectile } from '../../core/projectile.js';
import { FirePool } from '../../combat/throwables.js';
import { Boss, puffDraw, RED as BRED, YELLOW as BYEL } from '../../bosses/boss.js';
import { INK, A, F as FL, ellipse, circle, rect, poly, line, tube, shape, stars } from '../../bosses/bart.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { F, TEAL, GOLD, WHITE, RED, YELLOW, pick, hughBark, scanMsg, label, burst } from './common.js';
import { addPlates, plateHit, hasPlates } from './plates.js';
import { yieldEnemy } from './morale.js';
import { makeSergeant } from './enemies.js';

const baseFactory = R.bosses.baron_bastion;
const BaseBaron = baseFactory ? baseFactory(null, 0, 0, {}).constructor : Boss;
const C = { wood: '#b07a42', woodS: '#83552c', woodD: '#5e3b1e', iron: '#7c8494', ironS: '#525a68', plate: '#aab4c4', plateS: '#7c8494', red: '#d8344a', cloth: '#3a6ad0', gold: '#ffc53d', skin: '#f4c09a', plume: '#e0364c' };
const LEG_HP = 150, BARON_HP = 1100;

const DEF = {
  id: 'baron_bastion', name: 'The Lumbering Grievance', title: 'Mobile Defence (Est. Last Tuesday)', age: 1,
  hp: 900, poise: 200, r: 52, mass: 400, speed: 40, armor: 0, height: 250, shadowW: 1.4, resist: {}, phases: [], gap: [1.0, 1.1, .9], idleDist: 120, zoom: .78,
  trophy: "The Baron's Embroidered White Flag", defeatLine: 'Baron Bastion has yielded. Ransom negotiations may begin.',
  moves: [
    // P1 (tower)
    { id: 'oil', w: 3, maxPh: 1, cd: 6, can: b => b.sideOfP() === 'side' && b.distP() < 150 },
    { id: 'drawbridge', w: 3, maxPh: 1, cd: 5, can: b => b.sideOfP() === 'front' && b.distP() > 120 && b.distP() < 320 },
    { id: 'ram', w: 4, maxPh: 1, cd: 3.5, can: b => b.sideOfP() === 'front' && b.distP() <= 150 },
    { id: 'stomp', w: 3, maxPh: 1, cd: 2.5, can: b => b.legNearP() },
    // P2/P3 (the Baron personally)
    { id: 'objection', w: 4, ph: 2, cd: 1.2, max: 130 },
    { id: 'toll_rush', w: 2, ph: 2, cd: 5, min: 120, max: 420 },
    { id: 'gavel', w: 2.5, ph: 2, cd: 5, max: 260 },
    { id: 'filibuster', w: 1.6, ph: 2, cd: 8, max: 300 },
    { id: 'toll_collection', w: 3, ph: 2, cd: 6, max: 85, can: b => b.lingerT > 1.5 },
  ],
  lines: {
    intro: ['You wanted a siege? I AM the siege!', 'Behold! The Lumbering Grievance!'],
    hurt: ['My load-bearing planks!', 'That was a listed building!', "Stop saying 'per my records'!", 'Quill! Write that down as vandalism!'],
    hitPlayer: ['Ha! Medieval engineering!', 'Feel the weight of nobility!', 'Fined! FINED!'],
    stagger: ['Gerald, you are on the wrong pedal!', 'The LEGS! Mind the legs!'],
    parried: ['How dare you parry a baron!', 'That is NOT in the code of chivalry!', 'Objection overruled?!'],
    blocked: ['Coward! Block like a gentleman! ...wait.'],
    phase2: ['Fine! FINE! I shall do it MYSELF!'],
    death: ['I YIELD! I yield!'],
  },
};
const P2LINES = { hurt: ['My ancestral plate!', 'Quill! Is this legal?!', 'I shall sue! I am also the judge!', 'That dent is coming out of your ransom!'], hitPlayer: ['Due Process!', 'Order! ORDER!', 'Sustained!'] };

class Grievance extends BaseBaron {
  constructor(scene, x, y, opts = {}) {
    super(scene, x, y, opts);
    this.def = DEF; this.lines = DEF.lines; this.name = DEF.name; this.title = DEF.title;
    this.r = DEF.r; this.mass = DEF.mass; this.speed = DEF.speed; this.resist = {}; this.armor = 0; this.phases = [];
    this.dmgMult = .85; this.knockResist = 1; this.noStagger = true; this.maxPoise = this.poise = 9999;
    this.legs = []; this.deck = 3; this.legsBroken = 0; this.lingerT = 0; this.a1 = { recovering: false, boss: true };
    this.small = false; this.p = 1; this.bubbleY = 280; this.noLock = true;
    this.loot = { gold: [500, 600], iron: [10, 12] };
  }
  onAdd(scene) {
    super.onAdd(scene);
    for (let i = 0; i < 6; i++) { const L = new Leg(this, i); L.place(); this.legs.push(scene.add(L)); }
    this.syncHp(); this.rainT = 3; this.ballT = 6; this.unionSaid = 0;
    F().bossTries = (F().bossTries || 0) + 1;
  }
  syncHp() { if (this.p !== 1) return; this.maxHp = LEG_HP * 6; this.hp = Math.max(1, this.legs.reduce((s, l) => s + (l.broken ? 0 : l.hp), 0)); }
  sideOfP() { const p = this.target; if (!p) return 'none'; const rel = Math.abs(angleDiff(this.face, angleTo(this.x, this.y, p.x, p.y))); return rel < .7 ? 'front' : rel > 2.5 ? 'back' : 'side'; }
  legNearP() { const p = this.target; return !!p && this.legs.some(l => !l.broken && dist(l.x, l.y, p.x, p.y) < 70); }
  moveEnded() { super.moveEnded(); if (this.p === 1) this.noStagger = true; this.a1.recovering = false; this.guard = this.p >= 2; this.ramp = 0; this.ramExpose = 0; }
  onAbort() { super.onAbort?.(); this.a1.recovering = false; }
  canPhaseNow() { return false; }

  // ---------------------------------------------------------------- per-frame
  passive(dt, scene) {
    super.passive?.(dt, scene);
    const p = this.target;
    if (this.ramp > 0) this.ramp -= dt; if (this.ramExpose > 0) this.ramExpose -= dt;
    if (this.p === 1) {
      this.syncHp();
      if (!this.dying && !this.toppling) {
        // bolt rain from the top deck
        if (this.deck > 0 && (this.rainT -= dt) <= 0) { this.rainT = 2.6; this.boltRain(); }
        // the ballista: 7 s timer
        if ((this.ballT -= dt) <= 0 && p) { this.ballT = 7; this.ballista(); }
      }
    } else if (p) {
      // Toll Collection trigger: lingering close
      this.lingerT = this.distP() < 85 ? this.lingerT + dt : Math.max(0, this.lingerT - dt * 2);
      if (this.p === 2 && !this.horned && this.hp < BARON_HP * .75 && !this.co) { this.horned = true; this.abort(); this.run(this.rallyHorn()); }
      if (!this.spam && this.p === 2 && this.hp < BARON_HP * .62) { this.spam = true; G.toast('📡 …ORGANIC… YOUR… CASTLE… IS… ADORABLE…', 2600); setTimeout(() => hughBark("Sorry, Baron, I'm getting spam. Please continue.", { force: true }), 1500); }
      if (this.p === 2 && this.hp <= BARON_HP * .5 && !this.dying && !this.yielded) { this.hp = Math.max(this.hp, BARON_HP * .45); this.p = 3; this.phase = 3; this.abort(); this.run(this.p3Intro()); }
      if (this.p === 3 && !this.co && !this.dying && this.t > (this.nextLaunch || 0) && this.recoverT <= 0) { this.run(this.launchCycle()); }
    }
    if (this.p >= 2 && this.hp <= 1 && !this.dying) { this.hp = 1; this.yieldNow(); }
  }
  idle(dt) {
    const p = this.target; if (!p) return;
    if (this.p === 1) { // slow walk, slow turn: flank it
      this.faceToward(p.x, p.y, .6, dt);
      if (this.distP() > 110) { this.drive(Math.cos(this.face), Math.sin(this.face), this.speed, dt, 3); this.setPose('walk'); } else this.setPose('idle');
      return;
    }
    this.faceToward(p.x, p.y, 2.6, dt); this.guard = true;
    const d = this.distP();
    if (d > 140) { this.moveToward(p.x, p.y, 95 * (this.horned && this.minions().length ? .7 : 1), dt, 5); this.setPose('walk'); }
    else { const a = angleTo(p.x, p.y, this.x, this.y) + .8 * (this.strafe || 1); if (rand() < dt * .5) this.strafe = -(this.strafe || 1); this.moveToward(p.x + Math.cos(a) * 110, p.y + Math.sin(a) * 110, 60, dt, 4); this.setPose('walk'); }
  }
  *approach() { yield .3; }

  // ---------------------------------------------------------------- damage
  onBeforeHit(info, scene) {
    if (this.p === 1) {
      const pr = info.projectile;
      if (pr?.legBreaker) { this.ballistaToLeg(pr, scene); return { hit: true, killed: false, dmg: 0 }; }
      if (pr && (info.team === 'player' || pr.owner?.team === 'player') && this.deck > 0) {
        this.deck--; pr.pierce = 0; scene.floatText(this.x, this.y - 240, this.deck ? `DECK CROSSBOWMAN DOWN (${this.deck} left)` : 'TOP DECK CLEARED: NO MORE BOLT RAIN', GOLD, 15, 1.4);
        burst(scene, this.x, this.y - 220, 10, ['#8a6a4a', WHITE], 160, 4, .5, 300); G.sfx('hit');
        return { hit: false, blocked: true };
      }
      if ((info.owner?.team === 'player' || info.team === 'player') && G.time - (this._hintT || -99) > 6) { this._hintT = G.time; scene.floatText(this.x, this.y - 120, 'IMMUNE. BREAK THE LEGS!', '#c8ccd8', 15, 1); G.sfx('block'); }
      return { hit: false, blocked: true };
    }
    if (this.launching || this.untargetable) return { hit: false };
    // Haft Guard: Due Process held crosswise blocks the front unless pried
    const fromP = info.owner?.team === 'player' || info.team === 'player';
    if (fromP && this.guard && !this.co && this.staggerT <= 0 && !info.projectile?.overhead) {
      const src = info.projectile ? info.angle + Math.PI : angleTo(this.x, this.y, info.owner.x, info.owner.y);
      if (Math.abs(angleDiff(this.face, src)) < 1.05) {
        const o = info.owner, Aa = o?.atk, sw = Aa?.sw || {}, def = Aa?.def || {};
        const pry = sw.pry || (Aa?.kind === 'heavy' && (def.kind === 'blunt' || def.heavyPry)) || (def.kite && Aa?.kind === 'light' && sw === def.combo?.[def.combo.length - 1]);
        if (pry) { this.guard = false; this.abort(); this.staggerT = .9; this.setPose('stagger'); this.say('My guard! Pried! Unseemly!', 1.4); scene.floatText(this.x, this.y - 150, 'HAFT GUARD PRIED', TEAL, 16, 1); G.sfx('stagger'); return null; }
        this.guardHits = (this.guardHits || 0) + 1; G.sfx('block'); burst(scene, this.x, this.y - 70, 6, [YELLOW, WHITE], 160, 3, .25, 300);
        scene.floatText(this.x, this.y - 140, 'HAFT GUARD', '#c8ccd8', 14, .6);
        if (this.guardHits >= 2) { this.guardHits = 0; this.run(this.haftRebuke()); }
        if (!F().seen.haftHint) { F().seen.haftHint = true; scanMsg('HAFT GUARD: GO AROUND IT, OR PRY IT (HALF-SWORD 3RD HIT / HAMMER HEAVY).', TEAL); }
        return { hit: false, blocked: true };
      }
    }
    plateHit(this, info, scene);
    return null;
  }
  onHurt2(info, scene, dmg) { if (this.p >= 2 && dmg > 0 && rand() < .1) this.say(pick(P2LINES.hurt), 1.8); }
  onPlatePop(zone) { this.say(pick(['That was ANCESTRAL!', 'My great-grandfather wore that!', 'QUILL! Bill him for that!']), 2); }

  // ---------------------------------------------------------------- P1 attacks
  boltRain() {
    const p = this.target; if (!p) return;
    const n = 3 + Math.floor(rand() * 3);
    for (let i = 0; i < n; i++) {
      const q = i === 0 ? { x: p.x, y: p.y } : this.inArena(p.x + (rand() - .5) * 320, p.y + (rand() - .5) * 260, 40);
      this.whiteCircle(q.x, q.y, 50, 1.0);
      this.later(1.0, () => { this.hitCircle(q.x, q.y, 50, 14, { kind: 'pierce', knock: 60, poise: 14, extra: { fromAbove: true } }); for (let k = 0; k < 4; k++) this.scene.particles.push({ x: q.x + (rand() - .5) * 60, y: q.y + (rand() - .5) * 40, vx: 0, vy: 0, life: .5, max: .5, size: 3, color: '#c8a878', draw: boltStuck }); G.sfx('bow', { vol: .4 }); });
    }
    if (!F().seen.rainHint) { F().seen.rainHint = true; scanMsg('BOLT RAIN (WHITE RINGS): STEP OUT, OR RAISE THE SHIELD. IT COVERS YOU FROM ABOVE.', WHITE); }
  }
  whiteCircle(x, y, r, t) { this.scene.decals.push({ x, y, life: t, max: t, fade: .05, draw: (ctx, d) => { const k = 1 - d.life / d.max; ctx.strokeStyle = 'rgba(255,244,220,.9)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = 'rgba(255,244,220,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, r * k, r * k * .8, 0, 0, TAU); ctx.fill(); } }); }
  ballista() {
    const sc = this.scene; let a = this.angP(); const self = this;
    const sx = () => this.x + Math.cos(this.face) * 20, sy = () => this.y - 30;
    const d = { x: 0, y: 0, life: 1.4, max: 1.4, fade: .05, draw(ctx, dd) { const k = 1 - dd.life / dd.max; const lock = dd.life < .3; ctx.strokeStyle = lock ? YELLOW : `rgba(224,54,76,${.4 + k * .5})`; ctx.lineWidth = lock ? 6 : 3 + k * 4; ctx.beginPath(); ctx.moveTo(sx(), sy()); ctx.lineTo(sx() + Math.cos(a) * 900, sy() + Math.sin(a) * 900); ctx.stroke(); } };
    sc.decals.push(d); this.vis = { ...this.vis, ball: 1 };
    let t = 0; const track = () => { t += 1 / 60; const p = this.target; if (p && t < 1.1) a = angleTo(sx(), sy(), p.x, p.y); if (t < 1.4) this.later(1 / 60, track); };
    track(); G.sfx('reload');
    this.later(1.4, () => {
      if (this.p !== 1 || this.dying) return;
      const pr = this.shoot({ x: sx(), y: sy(), angle: a, speed: 1100, dmg: 50, kind: 'pierce', r: 7, color: '#e8d8a8', width: 6, deflectable: true, life: 1.4, poise: 80, knock: 300, draw: drawBallistaBolt });
      pr.ballista = true; const od = pr.deflect.bind(pr);
      pr.deflect = (owner, ang) => { od(owner, ang); const leg = self.nearestLeg(pr.x, pr.y); if (leg) { const aa = angleTo(pr.x, pr.y, leg.x, leg.y); pr.angle = aa; pr.vx = Math.cos(aa) * 1300; pr.vy = Math.sin(aa) * 1300; pr.legBreaker = true; pr.dmg = 100; pr.pierce = 0; sc.floatText(owner.x, owner.y - 70, 'BALLISTA RETURNED!', TEAL, 18, 1.2); hughBark('Returning this to sender. Into your leg.', { force: true }); } };
      G.sfx('bow'); sc.shake(5, .2); this.vis = { ...this.vis, ball: 0 };
    });
    if (!F().seen.ballHint) { F().seen.ballHint = true; scanMsg('BALLISTA: DODGE ON THE LOCK, OR PARRY IT. IT WILL DEFLECT INTO A LEG.', RED); }
  }
  nearestLeg(x, y) { let b = null, bd = 1e9; for (const l of this.legs) if (!l.broken) { const d = dist(x, y, l.x, l.y); if (d < bd) { bd = d; b = l; } } return b; }
  ballistaToLeg(pr, scene) { const leg = this.nearestLeg(pr.x, pr.y); pr.pierce = 0; pr.dead = true; if (leg) leg.takeHit({ dmg: 100, kind: 'pierce', owner: scene.player, team: 'player', raw: true, angle: pr.angle }, scene); }
  *m_oil() {
    const p = this.target; if (!p) return;
    const side = angleDiff(this.face, angleTo(this.x, this.y, p.x, p.y)) > 0 ? 1 : -1, a = this.face + side * Math.PI / 2;
    const x = this.x + Math.cos(a) * 110, y = this.y + Math.sin(a) * 90;
    this.teleRed(.8, 'oil_wind'); this.vis = { pour: .4 }; this.warnCircle(x, y, 80, .8, { red: true });
    if (rand() < .5) this.say('Mind the soup!', 1.2);
    yield .8;
    this.vis = { pour: 1 }; G.sfx('fire');
    this.hitCircle(x, y, 80, 20, { kind: 'fire', knock: 160 });
    this.scene.add(new OilPuddle(x, y, 78, 12, this));
    yield .8;
  }
  *m_drawbridge() {
    this.teleRed(.9, 'door'); this.vis = { door: .5 }; const a = this.face;
    const x0 = this.x + Math.cos(a) * 40, y0 = this.y + Math.sin(a) * 30;
    this.warnLine(x0, y0, x0 + Math.cos(a) * 200, y0 + Math.sin(a) * 200, 80, .9, { red: true });
    this.say(rand() < .5 ? 'DRAWBRIDGE!' : 'Lower the... the door thing!', 1.2);
    yield .9;
    this.vis = { door: 1 }; G.sfx('hit_heavy'); this.scene.shake(12, .35);
    this.hitLine(x0, y0, x0 + Math.cos(a) * 200, y0 + Math.sin(a) * 200, 80, 45, { knock: 520, poise: 99 });
    G.fx('dust', this.scene, x0 + Math.cos(a) * 120, y0 + Math.sin(a) * 100, { n: 20 });
    this.ramp = 2.5; this.a1.recovering = true;
    if (!F().seen.rampHint) { F().seen.rampHint = true; scanMsg('DRAWBRIDGE DOWN: FRONT LEGS EXPOSED (x1.5). GO!', TEAL); }
    yield 2.5; this.vis = {}; this.ramp = 0;
  }
  *m_ram() {
    this.teleRed(.7, 'ram_wind'); this.vis = { ram: -1 }; const a = this.face;
    this.warnLine(this.x, this.y, this.x + Math.cos(a) * 180, this.y + Math.sin(a) * 180, 40, .7, { red: true });
    this.ramExpose = .9; yield .7;
    this.vis = { ram: 1 }; G.sfx('swing_heavy');
    this.hitLine(this.x, this.y, this.x + Math.cos(a) * 180, this.y + Math.sin(a) * 180, 40, 35, { knock: 520, poise: 70 });
    this.scene.shake(8, .25); this.ramExpose = .6; yield .6; this.vis = {};
  }
  *m_stomp() {
    const p = this.target; if (!p) return; let leg = null, bd = 1e9;
    for (const l of this.legs) if (!l.broken) { const d = dist(l.x, l.y, p.x, p.y); if (d < bd) { bd = d; leg = l; } }
    if (!leg) return;
    this.tele(.7, 'stomp_wind', BYEL); leg.lift = 1; this.warnCircle(leg.x, leg.y, 70, .7);
    yield .7;
    leg.lift = 0; this.hitCircle(leg.x, leg.y, 70, 30, { knock: 380 }); this.scene.shake(10, .3); G.sfx('hit_heavy'); this.ring(leg.x, leg.y, 70); G.fx('dust', this.scene, leg.x, leg.y, { n: 14 });
    leg.punish = .6; yield .5;
  }
  onLegBreak(leg) {
    const sc = this.scene; this.legsBroken++;
    sc.shake(14, .5); G.sfx('hit_heavy'); G.hitstop(.1); burst(sc, leg.x, leg.y - 40, 24, [C.wood, C.woodS, '#e8d0a0'], 300, 6, .7, 500);
    sc.floatText(leg.x, leg.y - 90, `LEG ${this.legsBroken}/3 BROKEN`, GOLD, 20, 1.4);
    this.abort(); this.vis = {};
    if (this.legsBroken === 1) this.union('Oi! We were not told about the legs being hit. That is a separate rate.', 'I fully support your right to organise.');
    if (this.legsBroken === 2) this.union('Lads, show of hands: who is still pedalling?', null);
    if (this.legsBroken >= 3) { this.union("Right, that's it, we're walking out.", 'I fully support your right to organise. And to leave.'); this.run(this.topple()); return; }
    this.run(this.lurch());
  }
  union(text, reply) {
    const sc = this.scene; const pe = sc.add(new Peasant(this.x + (rand() - .5) * 40, this.y + 10, text));
    if (this.legsBroken >= 3) { for (let i = 0; i < 3; i++) sc.add(new Peasant(this.x + (i - 1) * 30, this.y + 20, i === 1 ? 'Solidarity!' : null, true)); pe.leave = true; }
    if (reply) setTimeout(() => hughBark(reply, { force: true }), 1400);
  }
  *lurch() { this.setPose('stagger'); this.vis = { shake: 1 }; this.say(pick(['The legs! Mind the LEGS!', 'Gerald! Re-peg it!']), 1.6); yield 1.2; this.vis = {}; }
  *topple() {
    this.toppling = true; this.invuln = 99;
    const left = this.legs.filter(l => l.broken && l.side < 0).length, right = this.legs.filter(l => l.broken && l.side > 0).length;
    const side = right >= left ? 1 : -1, a = this.face + side * Math.PI / 2;
    const fx = this.x + Math.cos(a) * 150, fy = this.y + Math.sin(a) * 120;
    this.say('TIMBERRRR— I mean, ORDER!', 2); this.vis = { shake: 1 };
    this.warnLine(this.x, this.y, fx + Math.cos(a) * 90, fy + Math.sin(a) * 70, 90, 1.5, { red: true }); G.sfx('whistle', { vol: .4 });
    yield 1.5;
    this.fallA = a; this.fallK = 0;
    yield { t: .45, each: (dt, k) => { this.fallK = k; } };
    this.hitLine(this.x, this.y, fx + Math.cos(a) * 90, fy + Math.sin(a) * 70, 90, 80, { knock: 600, poise: 99, unblockable: true });
    this.scene.shake(22, .9); G.sfx('explosion'); G.hitstop(.12);
    for (let i = 0; i < 5; i++) this.boom(this.x + Math.cos(a) * i * 40 + (rand() - .5) * 40, this.y + Math.sin(a) * i * 30, 40, '#b07a42');
    // trebuchet lane: dropping it there wrecks the cover (Structural Feedback)
    const tb = this.trebPos(); if (dist(fx, fy, tb.x, tb.y) < 220 && !G.flag('a1_ach_structural')) { G.flag('a1_ach_structural', true); G.toast('🏆 Structural Feedback: you dropped the tower on the trebuchet lane.'); }
    // wreck + the cauldron spill (a long-lived oil slick)
    this.scene.add(new Wreck(this.x + Math.cos(a) * 60, this.y + Math.sin(a) * 50, a));
    this.scene.add(new OilPuddle(fx, fy, 95, 90, this));
    for (const l of this.legs) l.dead = true; this.legs = [];
    // the Baron, personally
    this.p = 2; this.phase = 2; this.small = true; this.toppling = false; this.fallA = null;
    this.name = 'Baron Grimbald Bastion'; this.title = 'Defender of the Realm, Collector of Tolls';
    this.maxHp = this.hp = BARON_HP; this.r = 22; this.mass = 8; this.height = 110; this.shadowW = 1; this.bubbleY = 150; this.speed = 95;
    this.maxPoise = this.poise = 200; this.poiseRegen = 14; this.knockResist = .7; this.noStagger = false;
    addPlates(this, { helm: 120, front: 260, back: 160 }); this.plateColor = C.plate;
    this.lines = { ...DEF.lines, ...P2LINES };
    this.x -= Math.cos(a) * 40; this.y -= Math.sin(a) * 30;
    this.invuln = 0; this.guard = true; this.noLock = false;
    yield .5;
    this.say('I shall do it MYSELF! Quill! My halberd!', 2.4); G.sfx('roar');
    this.later(1.4, () => this.quillSay('Due Process, my lord. Freshly sharpened. Invoiced.'));
    yield 1.6; this.recoverT = .6;
    bus.emit('a1:baron:phase', { phase: 2 });
  }
  trebPos() { return { x: this.home.x, y: this.home.y - (this.arenaRY || 260) + 70 }; }
  quillSay(text) { const q = this.quill; if (q && !q.dead) q.say(text); else { const sc = this.scene; this.quill = sc.add(new Clerk(this)); this.quill.say(text); } }

  // ---------------------------------------------------------------- P2 attacks (the Baron, personally)
  *m_objection() {
    this.guard = false; this.tele(.4, 'thrust_wind', BYEL); this.vis = { jab: -1 }; this.say(pick(['Objection!', 'OBJECTION!', 'Point of order!']), .9);
    yield { t: .4, each: dt => { const p = this.target; if (p) this.faceToward(p.x, p.y, 6, dt); } };
    this.vis = { jab: 1 }; G.sfx('swing'); const a = this.face; this.vx += Math.cos(a) * 200; this.vy += Math.sin(a) * 200;
    this.hitLine(this.x, this.y, this.x + Math.cos(a) * 100, this.y + Math.sin(a) * 100, 18, 22, { kind: 'blunt', knock: 220, poise: 40 });
    yield .1; this.a1.recovering = true; yield .45;
    if (rand() < .4 && this.distP() < 140) { yield* this.m_objection(); }
  }
  *m_toll_rush() {
    this.guard = false; const a = this.angP(); this.face = a; this.teleRed(.6, 'couch'); this.say('TOLL!', 1); this.vis = { rush: 1 };
    this.warnLine(this.x, this.y, this.x + Math.cos(a) * 320, this.y + Math.sin(a) * 320, 30, .6, { red: true });
    yield .6;
    const set = new Set(); this.hitWall = false; this.onWall = () => { this.hitWall = true; }; G.sfx('swing_heavy');
    yield { t: 320 / 560, until: () => this.hitWall, each: () => { this.vx = Math.cos(a) * 560; this.vy = Math.sin(a) * 560; this.hitCircle(this.x + Math.cos(a) * 20, this.y + Math.sin(a) * 20, 30, 40, { knock: 460, set, poise: 60 }); } };
    this.onWall = null; this.vx *= .2; this.vy *= .2;
    if (this.hitWall || this.wallNear(a)) { this.scene.shake(12, .4); G.sfx('hit_heavy'); this.exhaust(1.4, 'Who put a WALL in my bailey?!'); }
    else { this.a1.recovering = true; yield .7; }
  }
  wallNear(a) { return this.scene.map.walkBlocked(this.x + Math.cos(a) * 40, this.y + Math.sin(a) * 40); }
  *m_gavel() {
    this.guard = false; this.teleRed(1.0, 'slam'); this.vis = { raise: 1 }; this.say(pick(['GAVEL DROP!', 'Court is in SESSION!']), 1.2);
    const p = this.target; let tx = p.x, ty = p.y; const w = this.warnCircle(tx, ty, 90, 1.0, { red: true });
    yield { t: .7, each: () => { const q = this.target; if (q) { tx = q.x; ty = q.y; w.x = tx; w.y = ty; } this.faceToward(tx, ty, 8, 1 / 60); } };
    yield .3;
    this.vis = { slam: 1 }; this.x = lerp(this.x, tx, .5); this.y = lerp(this.y, ty, .5);
    this.hitCircle(tx, ty, 90, 70, { knock: 480, poise: 99 }); this.scene.shake(14, .4); G.sfx('hit_heavy'); this.ring(tx, ty, 90); G.fx('dust', this.scene, tx, ty, { n: 18 });
    this.a1.recovering = true; this.say('...It is stuck. Nobody look.', 1.4);
    yield 1.2; this.vis = {};
  }
  *m_filibuster() {
    this.guard = false; this.teleRed(.8, 'spin_wind'); this.say('I have a FEW remarks...', 1.6); yield .8;
    let tick = 0; G.sfx('swing_heavy');
    yield { t: 2.4, each: (dt, k) => { this.vis = { spinA: k * TAU * 5 }; const p = this.target; if (p) this.moveToward(p.x, p.y, 70, dt, 4); tick -= dt; if (tick <= 0) { tick = .4; this.hitCircle(this.x, this.y, 110, 30, { knock: 260, unblockable: true, poise: 30 }); G.sfx('swing'); } } };
    this.vis = { dizzy: 1 }; this.exhaust(1.0, '...and in conclusion, urp.');
  }
  *m_toll_collection() {
    this.guard = false; this.teleRed(.5, 'grab'); this.say('PAY THE TOLL!', 1); yield .5;
    const p = this.target; if (!p) return; const a = this.angP();
    if (this.distP() < 70 && !p.invuln && !p.dying) {
      const res = this.hitCircle(p.x, p.y, 8, 25, { knock: 300, unblockable: true, poise: 99 });
      if (res.some(h => h.res?.hit)) {
        const take = Math.floor(G.state.gold * .1);
        if (take > 0) { G.state.gold -= take; G.toast(`The Baron collected a ${take}g toll. It's on the floor somewhere.`); this.scene.add(new GoldPile(p.x + Math.cos(a) * 60, p.y + Math.sin(a) * 50, take)); }
        this.quillSay('Entered as "voluntary contribution".');
      }
    } else this.say('Missed! The toll stands!', 1);
    this.a1.recovering = true; yield .6;
  }
  *haftRebuke() { this.guard = false; this.say('Do NOT hit the haft!', 1); this.vis = { jab: 1 }; G.sfx('swing'); this.hitArc(70, 1.6, 15, { kind: 'blunt', knock: 300, poise: 50 }); yield .4; }
  *rallyHorn() {
    this.guard = false; this.tele(1.2, 'roar', BRED); this.say('MEN! TO YOUR BARON! Bring shields!', 2.2); G.sfx('boss_intro', { vol: .5 }); yield 1.2;
    const gate = { x: this.home.x, y: this.home.y + (this.arenaRY || 260) - 60 };
    for (let i = 0; i < 4; i++) { const e = this.summon('man_at_arms', gate.x + (i - 1.5) * 34, gate.y, null); if (e && i === 0 && e.a1) makeSergeant(e); }
    hughBark('Shieldwall incoming. Pry it, hammer it, or ransom the sergeant.', { force: true });
    this.minionCap = 6; yield .4;
  }
  // ---------------------------------------------------------------- P3: the trebuchet gambit
  *p3Intro() {
    this.invuln = 99; this.say('MEN! THE ENGINE!', 2); G.sfx('roar');
    if (!this.treb) { const t = this.trebPos(); this.treb = this.scene.add(new Trebuchet(t.x, t.y, this)); }
    this.invuln = 0; this.nextLaunch = 0;
    scanMsg('TREBUCHET: CUT THE ROPE (HIT IT), BRIBE THE CREW (F, 50g), OR ROAST HIM IN THE OIL.', GOLD);
    yield .3;
  }
  *launchCycle() {
    const tb = this.treb; if (!tb) return;
    this.guard = false; this.a1.recovering = true; this.say(pick(['To the engine!', 'Stand aside, I am ammunition!', 'Fire ME!']), 1.4);
    // run back: back plate exposed, no attacks
    yield { t: 3, until: () => dist(this.x, this.y, tb.x, tb.y + 40) < 30, each: dt => { this.moveToward(tb.x, tb.y + 40, 170, dt, 8); this.face = angleTo(this.x, this.y, tb.x, tb.y); this.setPose('walk'); } };
    this.a1.recovering = false;
    // climb into the sling (rope can be cut now)
    this.climbing = true; this.vis = { climb: 1 }; this.say('Up we go... careful... my good knees...', 1.2);
    yield { t: 1.0, each: (dt, k) => { this.z = k * 40; } };
    this.climbing = false;
    const misfire = tb.ropeCut || tb.bribed;
    const dbl = this.hp < BARON_HP * .25;
    this.launching = true; this.untargetable = true; this.invuln = 99; tb.fire();
    const p = this.target; let tx = p?.x ?? this.home.x, ty = p?.y ?? this.home.y;
    if (misfire) { const a = rand() * TAU; tx = tb.x + Math.cos(a) * 160; ty = tb.y + 120 + Math.abs(Math.sin(a)) * 80; this.say('Wait, the rope is— AAAAA', 1.4); }
    else this.say(pick(['WHEEEEE— I mean, CHAAARGE!', 'BEHOLD! Ballistic nobility!']), 1.6);
    const sx = this.x, sy = this.y; const shadows = [];
    const mk = (x, y, fuzzy) => { const d = { x, y, life: 1.4, max: 1.4, fade: .05, fuzzy, draw: drawLandShadow }; this.scene.decals.push(d); shadows.push(d); return d; };
    const real = mk(tx, ty, false); let decoy = null;
    if (dbl && !misfire) { const q = this.inArena(tx + (rand() - .5) * 300, ty + (rand() - .5) * 240, 60); decoy = mk(q.x, q.y, true); }
    let el = 0;
    yield { t: 1.4, each: (dt) => { el += dt; const k = el / 1.4; if (!misfire && el < .9) { const q = this.target; if (q) { tx = q.x; ty = q.y; real.x = tx; real.y = ty; } } this.x = lerp(sx, tx, k); this.y = lerp(sy, ty, k); this.z = Math.sin(k * Math.PI) * 320 + (1 - k) * 40; this.vx = this.vy = 0; } };
    this.z = 0; this.launching = false; this.untargetable = false; this.invuln = 0; this.vis = {};
    tb.reset();
    if (decoy) { this.blastAt(decoy.x, decoy.y, 70, 20, 'hay'); }
    if (misfire) {
      this.scene.shake(14, .5); G.sfx('hit_heavy'); burst(this.scene, this.x, this.y, 20, [C.wood, '#e8d0a0'], 240, 6, .6, 300);
      this.exhaust(3, 'MISFIRE! Who maintains this thing?!'); this.nextLaunch = this.t + 8;
    } else {
      this.hitCircle(tx, ty, 120, 60, { knock: 520, poise: 99, unblockable: true });
      this.shockRing(tx, ty);
      this.scene.shake(18, .6); G.sfx('explosion'); G.fx('dust', this.scene, tx, ty, { n: 26 });
      if (this.plates) { this.plates.helm = Math.max(0, this.plates.helm - 40); }
      this.exhaust(1.6, pick(['Stuck the landing. Mostly.', 'My HELM! I landed on my HELM!']));
      this.nextLaunch = this.t + 6 + rand() * 2 + 1.6;
    }
    // landed in his own oil? Oven Mode.
    for (const o of this.scene.entities) if (o instanceof OilPuddle && !o.dead && dist(o.x, o.y, this.x, this.y) < o.r) { this.ovenT = Math.max(this.ovenT || 0, o.lit ? 6 : 3); this.ovenTick = .5; this.say('I am being slow-roasted in my own heritage!', 2.4); if (o.lit) this.exhaust(2, null); }
  }
  shockRing(x, y) {
    const sc = this.scene, self = this; let r = 120; const set = new Set();
    const step = () => { r += 14; self.ring(x, y, r, '#fff4dc', .12); const p = self.target; if (p && !set.has(p)) { const d = dist(p.x, p.y, x, y); if (Math.abs(d - r) < 14) { set.add(p); self.hitCircle(p.x, p.y, 4, 20, { knock: 300, poise: 40, unblockable: true }); } } if (r < 220) self.later(1 / 60, step); };
    step();
  }
  blastAt(x, y, r, dmg) { this.hitCircle(x, y, r, dmg, { knock: 300 }); burst(this.scene, x, y, 24, ['#e8d070', '#c8a040'], 260, 6, .7, 300); this.scene.floatText(x, y - 40, 'A HAY BALE?!', GOLD, 14, 1); G.sfx('hit_heavy'); }

  // ---------------------------------------------------------------- defeat: he yields
  die(scene, info) { if (this.p === 2 && !this.yielded) { this.hp = BARON_HP * .5; return; } if (this.p >= 2 && !this.yielded) { this.hp = 1; this.yieldNow(); return; } if (this.p === 1 && !this.dying) { this.hp = Math.max(1, this.hp); return; } return super.die(scene, info); }
  yieldNow() {
    if (this.dying || this.yielded) return; this.yielded = true; this.abort();
    this.invuln = 999; this.noStagger = true; this.guard = false; this.launching = false; this.untargetable = false; this.z = 0;
    this.say("I YIELD! I yield. Is this how ransoms work? I've only ever been on the receiving end.", 4);
    G.slowmo(.35, 1.2); G.hitstop(.15); this.scene.shake(10, .6);
    for (const m of this.minions()) if (m.a1) yieldEnemy(m, this.scene);
    this.interact = { label: 'Accept the Baron\'s surrender', range: 50, fn: () => this.acceptYield() };
    this.yieldPose = true; this.setPose('yield');
  }
  acceptYield() {
    if (this.dying) return; this.interact = null;
    hughBark('Thank you for choosing to yield! Ransom terms to follow. So many terms.', { force: true });
    this.quillSay('The ransom is... everything. I will draft it. In triplicate.');
    F().baronYielded = true;
    this.invuln = 0; this.die(this.scene, {});
  }
  *deathSeq() { this.setPose('yield'); this.vis = { flag: 1 }; yield 1.6; G.fx('coins', this.scene, this.x, this.y, { n: 30 }); yield .8; }
  update(dt, scene) {
    if (this.yieldPose && !this.dying) { this.scene = scene; this.tickActor(dt); this.t += dt; if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; } this.vx *= .8; this.vy *= .8; return; }
    super.update(dt, scene);
    if (this.home && !this.launching) { const rx = (this.arenaRX || 380) - 30, ry = (this.arenaRY || 380) - 30; this.x = clamp(this.x, this.home.x - rx, this.home.x + rx); this.y = clamp(this.y, this.home.y - ry, this.home.y + ry); }
    if (this.p === 1) for (const l of this.legs) l.place();
    if (this.ovenT > 0) { this.ovenT -= dt; this.ovenTick -= dt; if (this.ovenTick <= 0) { this.ovenTick = .5; if (this.hp > 8 && this.p >= 2) { this.hp -= 6; this.flash = .06; scene.floatText(this.x, this.y - 120, '6', '#ffb02e', 13, .6); } } if (rand() < dt * 14) scene.particles.push({ x: this.x + (rand() - .5) * 26, y: this.y - 40 - rand() * 50, vx: 0, vy: -60, life: .6, max: .6, size: 7, color: 'rgba(255,170,60,.8)', grav: -40, top: true }); }
  }

  // ---------------------------------------------------------------- art
  drawLeg() { } // the tower's legs are separate entities in this version
  drawBoss(ctx, t, scene) {
    if (this.p === 1 || this.toppling) {
      if (this.fallA != null) { const s = Math.cos(this.fallA) >= 0 ? 1 : -1; ctx.rotate(s * this.fallK * 1.35); }
      ctx.translate(0, -36);
      super.drawBoss(ctx, t, scene);
      // deck crossbowmen + ballista on top
      ctx.save(); ctx.scale(Math.cos(this.face) < 0 ? -1.15 : 1.15, 1.15);
      for (let i = 0; i < this.deck; i++) { const x = -30 + i * 22; circle(ctx, x, -230, 6, C.skin); shape(ctx, C.iron, c => c.arc(x, -232, 7, Math.PI, 0)); line(ctx, [x + 4, -228, x + 14, -232], C.woodD, 3); }
      rect(ctx, 30, -246, 26, 8, C.woodD, 2); line(ctx, [32, -250, 58, -258 - (this.vis?.ball ? 4 : 0)], C.woodS, 4);
      ctx.restore();
      if (this.ramp > 0) { ctx.save(); ctx.scale(Math.cos(this.face) < 0 ? -1 : 1, 1); poly(ctx, [-20, 0, 20, 0, 40, 46, -40, 46], C.woodS); ctx.restore(); }
      return;
    }
    this.drawBaron2(ctx, t);
  }
  drawBaron2(ctx, t) {
    const v = this.vis || {}, P = this.pose, s = Math.cos(this.face) < 0 ? -1 : 1;
    ctx.translate(0, -(this.z || 0)); ctx.scale(1.55, 1.55);
    const walk = P === 'walk' ? Math.sin(t * 14) : 0;
    const kneel = this.yieldPose || P === 'yield';
    // halberd "Due Process": crosswise guard, raised for the gavel, spinning for the filibuster
    let ha = this.face; if (this.guard && !kneel) ha = this.face + Math.PI / 2 * s; if (v.raise) ha = -Math.PI / 2 + s * .3; if (v.slam) ha = this.face + .2 * s; if (v.spinA != null) ha = this.face + v.spinA; if (v.jab) ha = this.face;
    const drawHalberd = () => {
      ctx.save(); ctx.translate(0, -26); ctx.rotate(ha); ctx.translate(v.jab > 0 ? 14 : 0, 0);
      line(ctx, [-36, 0, 58, 0], INK, 7); line(ctx, [-36, 0, 58, 0], '#8a5a2a', 4);
      shape(ctx, '#d8dce4', c => { c.moveTo(48, -2); c.quadraticCurveTo(52, -20, 62, -22); c.lineTo(60, -2); c.closePath(); });
      shape(ctx, '#d8dce4', c => { c.moveTo(58, -2); c.lineTo(76, 0); c.lineTo(58, 3); c.closePath(); });
      if (this.telegraph > 0 && this.telegraphColor !== BRED) circle(ctx, 76, 0, 3 + Math.sin(t * 30) * 1.5, '#fff8b0', 0);
      ctx.restore();
    };
    const behind = Math.sin(ha) < -.3;
    if (behind) drawHalberd();
    ctx.save(); ctx.scale(s, 1); if (kneel) ctx.translate(0, 8);
    const pl = this.plates || {}, pm = this.plateMax || {};
    shape(ctx, C.cloth, c => { c.moveTo(-6, -40); c.quadraticCurveTo(-24 - walk * 4, -16, -20, -2); c.lineTo(2, -6); c.closePath(); });
    if (!kneel) { line(ctx, [-5, -14, -7 - walk * 5, -1], INK, 7); line(ctx, [5, -14, 7 + walk * 5, -1], INK, 7); line(ctx, [-5, -14, -7 - walk * 5, -1], C.plate, 4); line(ctx, [5, -14, 7 + walk * 5, -1], C.plate, 4); }
    else { ellipse(ctx, -6, -6, 8, 5, C.plate); ellipse(ctx, 8, -4, 8, 5, C.plate); }
    // breastplate (red tunic once popped)
    const front = pm.front ? pl.front / pm.front : 0;
    ellipse(ctx, 0, -25, 15, 16, front > 0 ? C.plate : C.red);
    if (front > 0) { line(ctx, [-10, -26, 10, -26], C.plateS, 2); line(ctx, [0, -38, 0, -14], C.plateS, 2); if (front < .5) line(ctx, [-6, -32, 2, -22], INK, 2); }
    rect(ctx, -4, -36, 8, 8, C.gold, 2, 2);
    // head: helm (or bare, red-faced) + magnificent moustache
    ctx.translate(0, -46 + Math.sin(t * 5)); const helm = pm.helm ? pl.helm / pm.helm : 0;
    shape(ctx, C.plume, c => { c.moveTo(-2, -22); c.quadraticCurveTo(-30, -60 + Math.sin(t * 6) * 4, -10, -64); c.quadraticCurveTo(10, -50, 4, -22); c.closePath(); });
    if (helm > 0) { shape(ctx, C.plate, c => { c.moveTo(-15, 2); c.quadraticCurveTo(-17, -30, 0, -30); c.quadraticCurveTo(17, -30, 15, 2); c.closePath(); }); rect(ctx, -9, -14, 18, 5, INK, 0); }
    else { circle(ctx, 0, -12, 14, '#f0a080'); circle(ctx, -4, -14, 2.5, INK, 0); circle(ctx, 5, -14, 2.5, INK, 0); }
    shape(ctx, '#5a3a20', c => { c.moveTo(0, -4); c.quadraticCurveTo(-11, -2, -18, -9); c.quadraticCurveTo(-13, 3, 0, 0); c.quadraticCurveTo(13, 3, 18, -9); c.quadraticCurveTo(11, -2, 0, -4); }, 2);
    ctx.restore();
    if (!behind && !kneel) drawHalberd();
    if (kneel) { // tiny embroidered white flag
      ctx.save(); line(ctx, [12, -30, 18, -74], '#8a5a2a', 3); shape(ctx, '#fff', c => { c.moveTo(18, -74); c.quadraticCurveTo(30, -78 + Math.sin(t * 6) * 3, 40, -72); c.lineTo(38, -60); c.quadraticCurveTo(28, -62, 18, -62); c.closePath(); }, 2); circle(ctx, 29, -67, 2, C.red, 0); ctx.restore();
    }
    if (this.ovenT > 0) { ctx.globalAlpha = .3 + .2 * Math.sin(t * 10); ellipse(ctx, 0, -30, 20, 26, '#ff8a3a', 0); ctx.globalAlpha = 1; }
  }
}

// ---------------------------------------------------------------- tower legs (the P1 targets)
class Leg extends Entity {
  constructor(boss, i) {
    super({ r: 20, team: 'enemy', body: false, solid: false, autoMove: false, mass: Infinity, layer: 1 });
    this.boss = boss; this.i = i; this.side = i < 3 ? -1 : 1; this.fw = [-1, 0, 1][i % 3] * 56; this.maxHp = this.hp = LEG_HP; this.kind = 'grievance_leg'; this.name = 'Timber Leg';
    this.lift = 0; this.broken = false; this.punish = 0; this.tags.add('boss_part'); this.headH = 60; this.height = 80;
  }
  place() { const b = this.boss, c = Math.cos(b.face), s = Math.sin(b.face), lat = this.side * 74; this.x = b.x + c * this.fw - s * lat; this.y = b.y + (s * this.fw + c * lat) * .72 + 4; }
  get front() { return this.fw > 0; }
  update(dt) { this.place(); if (this.flash > 0) this.flash -= dt; if (this.punish > 0) this.punish -= dt; }
  takeHit(info, scene) {
    if (this.broken || this.boss.dying || this.boss.toppling) return null;
    if (info.team !== 'player' && info.owner?.team !== 'player') return null;
    if (info.projectile?.legBreaker) { info = { ...info, raw: true, dmg: 100 }; info.projectile.dead = true; }
    const k = { slash: 1, blunt: 1.3, fire: 2, pierce: .8, explosion: 1.3 }[info.kind] ?? 1;
    let m = k; const b = this.boss;
    if (this.front && (b.ramp > 0 || b.ramExpose > 0)) m *= 1.5;
    if (this.punish > 0) m *= 1.5;
    if (info.riposte || info.owner?.state === 'riposte') m *= 1.5;
    const d = Math.max(1, Math.round((info.raw ? info.dmg : (info.dmg || 0)) * (info.raw ? 1 : m)));
    this.hp -= d; this.flash = .1;
    scene.floatText(this.x + (rand() - .5) * 14, this.y - 80, d, m > 1.2 ? GOLD : WHITE, m > 1.2 ? 20 : 16, .8);
    burst(scene, this.x, this.y - 40, 5, [C.wood, '#e8d0a0'], 160, 4, .35, 300);
    if (m > 1.4 && rand() < .3) scene.floatText(this.x, this.y - 104, 'EXPOSED!', TEAL, 13, .6);
    if (this.hp <= 0) { this.hp = null; this.broken = true; this.boss.onLegBreak(this); return { hit: true, killed: false, dmg: d }; }
    b.syncHp();
    return { hit: true, killed: false, dmg: d };
  }
  draw(ctx, scene) {
    const t = scene.time, b = this.boss; A.flash = this.flash > 0; A.out = INK;
    const lift = this.lift ? 16 + Math.sin(t * 20) * 2 : 0;
    ctx.save();
    if (this.broken) { poly(ctx, [-12, 0, 12, 0, 8, -26, 2, -18, -4, -30, -10, -20], C.woodS); A.flash = false; ctx.restore(); return; }
    const walk = b.pose === 'walk' ? Math.sin(t * 6 + this.i * 2.1) * 6 : 0;
    tube(ctx, [0, -104, -10 + walk * .3, -58 - lift * .6, 2, -4 - lift], C.leg || '#c9a06a', 15);
    ellipse(ctx, -8 + walk * .3, -58 - lift * .6, 9, 7, C.woodD);
    rect(ctx, -12, -8 - lift, 24, 10, C.iron, 2.5, 3);
    if (this.punish > 0 || (this.front && (b.ramp > 0 || b.ramExpose > 0))) { ctx.globalAlpha = .55 + .45 * Math.sin(t * 14); ctx.strokeStyle = TEAL; ctx.lineWidth = 3; ctx.strokeRect(-16, -110, 32, 112); ctx.globalAlpha = 1; }
    const f = this.hp / this.maxHp; if (f < .66) line(ctx, [-6, -80, 4, -70, -2, -60], INK, 2); if (f < .33) line(ctx, [4, -44, -6, -34, 2, -26], INK, 2);
    ctx.restore(); A.flash = false;
    if (scene.player && dist(scene.player.x, scene.player.y, this.x, this.y) < 260) { ctx.fillStyle = INK; ctx.fillRect(-16, -122, 32, 6); ctx.fillStyle = f > .5 ? '#ffc53d' : '#ff6a4a'; ctx.fillRect(-15, -121, 30 * f, 4); }
  }
}
C.leg = '#c9a06a';

// ---------------------------------------------------------------- props: oil puddles, wreck, trebuchet, peasants, clerk, gold
class OilPuddle extends Entity {
  constructor(x, y, r, life, boss) { super({ x, y, r, body: false, solid: false, autoMove: false, layer: 0, team: 'neutral' }); this.life = life; this.max = life; this.boss = boss; this.lit = 0; this.tick = .5; this.seed = rand() * 9; }
  update(dt, scene) {
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    this.tick -= dt;
    // ignition: a player firepot pool or fire bolt nearby lights it
    if (!this.lit) for (const e of scene.entities) if (e instanceof FirePool && !e.dead && e.team === 'player' && dist(e.x, e.y, this.x, this.y) < this.r + 30) { this.ignite(scene); break; }
    if (this.lit > 0) { this.lit -= dt; if (rand() < dt * 18) scene.particles.push({ x: this.x + (rand() - .5) * this.r * 1.6, y: this.y + (rand() - .5) * this.r, vx: 0, vy: -70, life: .5, max: .5, size: 7, color: rand() < .5 ? '#ffb02e' : '#ff5a2a', grav: -60, top: true }); if (this.lit <= 0) this.lit = -1; }
    if (this.tick <= 0) {
      this.tick = .5; const p = scene.player;
      if (p && dist(p.x, p.y, this.x, this.y) < this.r * .85) scene.hit({ owner: this.boss, team: 'enemy', shape: 'circle', x: p.x, y: p.y, r: 4, dmg: this.lit > 0 ? 12 : 3, poise: 2, knock: 0, kind: 'fire', hitSet: new Set(), unblockable: true, unparryable: true, hazard: true });
      if (this.lit > 0 && this.boss) { for (const l of this.boss.legs || []) if (!l.broken && dist(l.x, l.y, this.x, this.y) < this.r + 10) l.takeHit({ dmg: 15, kind: 'fire', team: 'player', owner: scene.player }, scene); if (this.boss.p >= 2 && dist(this.boss.x, this.boss.y, this.x, this.y) < this.r) { this.boss.ovenT = Math.max(this.boss.ovenT || 0, 6); this.boss.ovenTick = this.boss.ovenTick || .5; } }
    }
  }
  ignite(scene) { this.lit = 6; G.sfx('fire'); G.sfx('explosion', { vol: .4 }); scene.floatText(this.x, this.y - 30, 'OIL IGNITED!', '#ffb02e', 18, 1.2); scene.hit({ owner: scene.player, team: 'player', shape: 'circle', x: this.x, y: this.y, r: this.r, dmg: 30, poise: 20, knock: 100, kind: 'fire', hitSet: new Set() }); if (this.boss?.p === 1) for (const l of this.boss.legs) if (!l.broken && dist(l.x, l.y, this.x, this.y) < this.r + 10) l.takeHit({ dmg: 30, kind: 'fire', team: 'player', owner: scene.player }, scene); }
  draw(ctx, scene) {
    const t = scene.time, a = Math.min(1, this.life / 1, (this.max - this.life + .01) / .3); ctx.globalAlpha = a;
    ctx.fillStyle = this.lit > 0 ? 'rgba(120,40,10,.75)' : 'rgba(40,30,20,.72)'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); for (let i = 0; i <= 14; i++) { const an = i / 14 * TAU, rr = this.r * (.86 + .1 * Math.sin(an * 3 + this.seed)); ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr * .78); } ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,200,100,.3)'; ctx.beginPath(); ctx.ellipse(-this.r * .3, -this.r * .2, this.r * .28, this.r * .1, -.3, 0, TAU); ctx.fill();
    if (this.lit > 0) for (let i = 0; i < 6; i++) { const an = this.seed + i * 1.1, x = Math.cos(an) * this.r * .55, y = Math.sin(an) * this.r * .4, h = 14 + 7 * Math.sin(t * 9 + i * 2); ctx.fillStyle = i % 2 ? '#ff6a2a' : '#ffb02e'; ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x - 7, y - h * .6, x, y - h); ctx.quadraticCurveTo(x + 7, y - h * .6, x + 8, y); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
}
class Wreck extends Entity {
  constructor(x, y, a) { super({ x, y, r: 60, body: false, solid: false, autoMove: false, layer: 1 }); this.a = a; }
  update(dt, sc) { if (rand() < dt * 2) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 90, y: this.y - 30, vx: 0, vy: -30, life: 1.4, max: 1.4, size: 16, color: 'rgba(60,50,60,.45)', grow: 1, drag: 1, top: true }); }
  draw(ctx) { A.flash = false; A.out = INK; poly(ctx, [-80, 0, -60, -36, -14, -52, 34, -44, 80, -8, 66, 8, -70, 8], C.woodD); for (let i = 0; i < 6; i++) { ctx.save(); ctx.translate(-56 + i * 22, -18 - (i % 3) * 10); ctx.rotate(-.6 + i * .3); rect(ctx, -26, -5, 52, 10, i % 2 ? C.wood : C.woodS, 2.5); ctx.restore(); } rect(ctx, 10, -36, 40, 12, C.iron, 2.5); }
}
class Trebuchet extends Entity {
  constructor(x, y, boss) {
    super({ x, y, r: 40, body: true, solid: false, mass: Infinity, layer: 1, team: 'neutral' }); this.boss = boss; this.arm = 0; this.ropeCut = false; this.bribed = false;
    this.rope = null; this.crew = [];
  }
  onAdd(scene) {
    this.scene = scene; this.rope = scene.add(new Rope(this)); this.rope.place();
    for (let i = 0; i < 2; i++) { const c = scene.add(new Crew(this, i)); this.crew.push(c); }
  }
  fire() { this.arm = 1; G.sfx('swing_heavy'); this.scene?.shake(8, .3); }
  reset() { this.arm = 0; if (this.ropeCut) { this.ropeCut = false; this.rope = this.scene.add(new Rope(this)); this.rope.place(); this.scene.floatText(this.x, this.y - 90, 'Rope re-tied (badly)', '#e8d0a0', 12, 1); } this.bribed = false; for (const c of this.crew) c.refresh(); }
  update(dt) { if (this.arm > 0 && this.arm < 2) this.arm = Math.min(2, this.arm + dt * 3); else if (this.arm >= 2) this.arm = 0; }
  draw(ctx, scene) {
    A.flash = false; A.out = INK;
    poly(ctx, [-46, 0, -12, -110, 12, -110, 46, 0, 34, 0, 0, -94, -34, 0], C.woodS);
    rect(ctx, -54, -8, 108, 12, C.woodD, 2.5, 3);
    const ang = this.arm > 0 ? lerp(-.9, 1.4, Math.min(1, this.arm)) : -.9;
    ctx.save(); ctx.translate(0, -104); ctx.rotate(ang); line(ctx, [-40, 0, 90, 0], INK, 9); line(ctx, [-40, 0, 90, 0], C.wood, 5); rect(ctx, -58, -12, 26, 26, '#6a6a7a', 2.5, 3); line(ctx, [90, 0, 96, 30], '#8a6a4a', 2); ellipse(ctx, 96, 34, 10, 6, '#8a6a4a', 2); ctx.restore();
    if (this.bribed) label(ctx, 'BRIBED', 0, -128, 12, GOLD);
  }
}
class Rope extends Entity {
  constructor(tb) { super({ r: 10, team: 'enemy', body: false, solid: false, autoMove: false, layer: 1, hp: 60, maxHp: 60, noLock: false }); this.tb = tb; this.kind = 'trebuchet_rope'; this.name = 'Trigger Rope'; this.headH = 20; }
  place() { this.x = this.tb.x + 52; this.y = this.tb.y + 6; }
  update() { this.place(); if (this.flash > 0) this.flash -= 1 / 60; }
  takeHit(info, scene) {
    if (this.dead || (info.team !== 'player' && info.owner?.team !== 'player')) return null;
    const d = Math.round(info.dmg || 0); this.hp -= d; this.flash = .1; scene.floatText(this.x, this.y - 30, d, WHITE, 13, .6);
    if (this.hp <= 0) { this.dead = true; this.tb.ropeCut = true; scene.floatText(this.x, this.y - 50, 'ROPE CUT! NEXT LAUNCH MISFIRES', TEAL, 15, 1.4); G.sfx('parry', { pitch: 1.3 }); if (this.tb.boss.climbing) hughBark('Snip. Sorry about the landing.', { force: true }); }
    return { hit: true, killed: false, dmg: d };
  }
  draw(ctx, scene) { A.flash = this.flash > 0; line(ctx, [0, -96, 0, 0], '#c8a060', 4); circle(ctx, 0, 0, 5, '#8a6a4a', 2); A.flash = false; if (scene.player && dist(scene.player.x, scene.player.y, this.x, this.y) < 300) { label(ctx, 'ROPE', 0, -106, 10, '#e8d0a0'); ctx.fillStyle = INK; ctx.fillRect(-12, -116, 24, 4); ctx.fillStyle = '#e8d0a0'; ctx.fillRect(-12, -116, 24 * this.hp / this.maxHp, 4); } }
}
class Crew extends Entity {
  constructor(tb, i) { super({ x: tb.x + (i ? 70 : -70), y: tb.y + 30, r: 12, team: 'neutral', mass: 6, layer: 1 }); this.tb = tb; this.i = i; this.refresh(); }
  refresh() { this.interact = this.tb.bribed ? null : { label: 'Bribe the engine crew (50g)', range: 40, fn: () => this.bribe() }; }
  bribe() {
    if (!G.spend({ gold: 50 }, 'bribe')) { G.toast('Need 50 gold. Fair labour practices are not free.'); return; }
    this.tb.bribed = true; for (const c of this.tb.crew) c.interact = null; G.sfx('coin');
    this.scene?.floatText(this.x, this.y - 60, 'BRIBED: next launch misfires', GOLD, 14, 1.4);
    hughBark('I believe in fair labour practices.', { force: true }); this.line = 'Pleasure, guv. The rope might slip.'; this.lineT = 2.5;
  }
  update(dt) { if (this.lineT > 0) this.lineT -= dt; }
  draw(ctx, scene) {
    const t = scene.time; A.flash = false; A.out = INK; const b = Math.sin(t * 6 + this.i) * 1.5;
    line(ctx, [-4, -12, -5, 0], INK, 4); line(ctx, [4, -12, 5, 0], INK, 4); rect(ctx, -9, -28 + b, 18, 17, '#8a7a5a', 2.5, 4); circle(ctx, 0, -35 + b, 9, '#f0c098'); circle(ctx, 3, -36 + b, 1.8, INK, 0); circle(ctx, -2, -36 + b, 1.8, INK, 0);
    if (this.lineT > 0) label(ctx, this.line, 0, -58, 11, WHITE);
  }
}
class Peasant extends Entity {
  constructor(x, y, text, quiet) { super({ x, y, r: 10, team: 'neutral', body: false, solid: false, layer: 2 }); this.text = text; this.t = 0; this.leave = !!quiet; this.dir = rand() < .5 ? -1 : 1; }
  update(dt) { this.t += dt; if (this.t > (this.leave ? 1.2 : 3.2)) { this.x += this.dir * 90 * dt; this.y += 60 * dt; } if (this.t > 7) this.dead = true; }
  draw(ctx, scene) { const t = scene.time; A.flash = false; A.out = INK; const b = Math.abs(Math.sin(t * 10)) * 2; rect(ctx, -8, -24 - b, 16, 14, '#9a8a6a', 2.5, 4); circle(ctx, 0, -32 - b, 8, '#f0c098'); line(ctx, [-3, -10, -4, 0], INK, 4); line(ctx, [3, -10, 4, 0], INK, 4); if (this.text && this.t < 3.4) label(ctx, this.text, 0, -56, 12, WHITE); }
}
class Clerk extends Entity {
  constructor(b) { super({ x: b.x - 60, y: b.y + 40, r: 10, team: 'neutral', body: false, solid: false, layer: 1 }); this.b = b; this.lineT = 0; this.line = ''; this.name = 'Clerk Fennick Quill'; }
  say(text) { this.line = text; this.lineT = 3.2; }
  update(dt, scene) { this.lineT -= dt; const b = this.b; if (!b || b.dead) { this.y += 80 * dt; if (this.lineT < -2) this.dead = true; return; } const tx = b.x - Math.cos(b.face) * 70, ty = b.y - Math.sin(b.face) * 50 + 20; this.x += (tx - this.x) * Math.min(1, dt * 2); this.y += (ty - this.y) * Math.min(1, dt * 2); }
  draw(ctx, scene) { const t = scene.time; A.flash = false; A.out = INK; const b = Math.abs(Math.sin(t * 8)) * 1.5; rect(ctx, -7, -26 - b, 14, 16, '#4a3a6a', 2.5, 4); circle(ctx, 0, -33 - b, 8, '#f0c8b0'); rect(ctx, 4, -24 - b, 10, 12, '#f0e0b0', 2, 1); line(ctx, [-3, -10, -3, 0], INK, 3); line(ctx, [3, -10, 3, 0], INK, 3); if (this.lineT > 0) label(ctx, 'QUILL: ' + this.line, 0, -54, 11, '#e8d8ff'); }
}
class GoldPile extends Entity {
  constructor(x, y, n) { super({ x, y, r: 12, team: 'neutral', body: false, solid: false, layer: 0 }); this.n = n; }
  update(dt, scene) { const p = scene.player; if (p && !p.dying && dist(p.x, p.y, this.x, this.y) < 30 && !scene.boss) { this.dead = true; G.give({ gold: this.n }, 'toll_refund'); G.sfx('coin'); scene.floatText(this.x, this.y - 30, `+${this.n}g (refund)`, GOLD, 15, 1); } }
  draw(ctx) { for (let i = 0; i < 5; i++) { ctx.fillStyle = GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(-8 + i * 4, -3 - (i % 2) * 3, 5, 3, 0, 0, TAU); ctx.fill(); ctx.stroke(); } }
}
function drawBallistaBolt(ctx) { ctx.rotate(this.angle); line(ctx, [-26, 0, 12, 0], INK, 8); line(ctx, [-26, 0, 12, 0], '#c8a878', 4); poly(ctx, [12, -6, 24, 0, 12, 6], '#c8ccd8', 2); }
function boltStuck(ctx, p, t) { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-3, -12); ctx.stroke(); ctx.strokeStyle = '#c8a878'; ctx.lineWidth = 1.5; ctx.stroke(); }
function drawLandShadow(ctx, d) { const k = 1 - d.life / d.max; const r = 30 + 90 * k; ctx.fillStyle = `rgba(255,244,220,${d.fuzzy ? .12 : .22})`; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = d.fuzzy ? 'rgba(255,244,220,.4)' : 'rgba(255,244,220,.95)'; ctx.lineWidth = d.fuzzy ? 2 : 4; if (d.fuzzy) ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.ellipse(0, 0, 120, 96, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }

R.bosses.baron_bastion = (scene, x, y, opts = {}) => (G.state?.age === 1 || scene?.regionId === 'castlereach' || !baseFactory) ? new Grievance(scene, x, y, opts) : baseFactory(scene, x, y, opts);
export { Grievance };
