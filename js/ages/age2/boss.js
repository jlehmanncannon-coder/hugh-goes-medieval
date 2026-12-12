// MAESTRO AURELIO VOLO, rebuilt to the Renaissance combat doc (§8). Three phases:
//  1 "The Ornitottero": he flies; only bullets reach him. Shoot the glowing MAINSPRING during a Quill Volley
//    flare (or land a Well-Seated shot up close) to WING-JAM him into a 3.5 s grounded punish window.
//  2 "Grounded Genius": the Polimachina (umbrella + rapier + pistol + "teapot"). Drafted Thrusts with ghost
//    blueprint lines, Revisions, an umbrella that reads your rhythm (feint it!), a pistol with a long reload,
//    a boomerang gear, and the REWIND orrery (interrupt it to make it backfire).
//  3 "The Masterpiece": a personal flapping rig. Hop Strikes you can bind out of the sky, toy soldiers from the
//    scaffold ("Patent Pending") and, once, THE GRAND FLIGHT: bind the third swoop to riposte an aircraft.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { puffDraw } from '../../bosses/boss.js';
import { INK, A, ellipse, circle, rect, poly, line, shape } from '../../bosses/bart.js';
import { Player } from '../../combat/player.js';
import { isA2, a2on, addSmoke, gainPanache, GOLD, pick } from './core.js';

const OldVolo = R.bosses.maestro_volo({}, 0, 0, {}).constructor;
const C = { wood: '#b8844a', woodS: '#8a5a2c', canvas: '#f3e6c4', canvasS: '#d8c49a', brass: '#e0a838', brassS: '#a8782a', coat: '#7a2a6a', coatS: '#561a4a', umb: '#b8577a', umbS: '#8a3a5a' };
const BLUE = '#8fd0ff';

const DEF = {
  id: 'maestro_volo', name: 'Maestro Aurelio Volo', title: 'Unfinished Genius · Page 212, Margin', age: 2,
  hp: 750, poise: 160, r: 40, mass: 30, speed: 150, armor: .2, height: 150, shadowW: 1.6, zoom: .8,
  resist: { pierce: .8, fire: 1.3 }, phases: [.6, .25], gap: [.7, .55, .45], idleDist: 230, backOff: true, trophy: "Volo's Notebook (the steam page)",
  defeatLine: 'Maestro Volo yields. Loudly. Repeatedly.',
  moves: [
    { id: 'quill_volley', w: 4, cd: 1.5, maxPh: 1 },
    { id: 'ink_pots', w: 2, cd: 5, maxPh: 1 },
    { id: 'dive_swoop', w: 2.5, min: 80, cd: 4, maxPh: 1 },
    { id: 'gear_spit', w: 2, cd: 4, maxPh: 1 },
    { id: 'drafted_thrust', w: 4, max: 260, ph: 2 },
    { id: 'revision', w: 3, can: b => b.hpFrac < .45, max: 260, ph: 2, cd: 4 },
    { id: 'poli_shot', w: 2.5, min: 120, ph: 2, cd: 6 },
    { id: 'boomerang', w: 2, min: 90, ph: 2, cd: 5 },
    { id: 'rewind', w: 6, can: b => b.hpFrac < .4 && b.history.length > 20 && b.hpFrac < b.histHp() - .02, ph: 2, cd: 20 },
    { id: 'hop_strike', w: 4, ph: 3, cd: 2.5 },
    { id: 'grand_flight', w: 99, can: b => b.hpFrac <= .15 && !b.grandDone, ph: 3 },
  ],
  lines: {
    intro: ['Page two hundred and twelve! Margin! Nineteen seventy— fourteen seventy-one!'],
    hurt: ['Not the canvas!', 'Do you know what WINGS cost?!', 'You are dented, I am a GENIUS!', 'Hold still, I\'m trying to sketch you while I kill you!'],
    hitPlayer: ['Ha! Ballistics!', 'Science! Applied violently!', 'Note to self: robots go "bonk".'],
    stagger: ['Mamma mia, the gyroscope!', 'Everything is... rotating...'],
    parried: ['You parried physics! Sit down!'],
    phase2: ['Plan B! I always have a plan B! I have a plan B for my plan B\'s!'],
    phase3: ['Behold my MASTERPIECE! It is finished! ...Mostly finished!'],
    death: ['I yield! I YIELD! May I have your schematics?'],
  },
};
const LUCIA = {
  quill_volley: 'LUCIA: Mainspring\'s glowing! Shoot it NOW!', dive_swoop: 'LUCIA: Left wing strut. I told him it was loose. Sidestep!',
  rewind: 'LUCIA: The orrery! Hit it before it winds!', poli_shot: 'LUCIA: Wait for the line to freeze, then dodge.', grand_flight: 'LUCIA: The third one is real! Catch it!',
};

class Volo2 extends OldVolo {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts);
    this.def = DEF; this.lines = DEF.lines; this.name = DEF.name; this.title = DEF.title; this.phases = DEF.phases;
    this.maxHp = this.hp = Math.round(DEF.hp * 2.4 * (opts.hpMult || 1)); this.maxPoise = this.poise = DEF.poise; this.armor = DEF.armor; this.resist = { ...DEF.resist };
    this.hover = 80; this.z = 80; this.history = []; this.histT = 0; this.flare = 0; this.grounded1 = 0; this.read = { last: -9, gap: null, n: 0 }; this.umbCd = 0;
    this.a2feintable = true; this.toyT = 15; this.luciaT = 0; this.cantReachT = 0;
  }
  histHp() { return this.history.length ? this.history[0].hp / this.maxHp : this.hpFrac; }
  get airborne() { return this.phase === 1 && !this.landed && this.z > 40; }
  canPhaseNow() { return !this.dying; }
  lucia(id) { if (!R.crewApi?.has?.('lucia') || this.luciaT > 0) return; const t = LUCIA[id]; if (!t) return; this.luciaT = 5; const p = this.target; if (p) this.scene.floatText(p.x, p.y - 96, t, '#ffb36a', 14, 2.2); }
  passive(dt, scene) {
    if (this.luciaT > 0) this.luciaT -= dt; if (this.cantReachT > 0) this.cantReachT -= dt; if (this.umbCd > 0) this.umbCd -= dt;
    if (this.flare > 0) this.flare -= dt;
    this.damageSmoke(dt, 0, this.phase > 1 ? -40 : -110 - this.z);
    if (this.phase === 1 && !this.landed) this.z = lerp(this.z, this.hover + Math.sin(this.t * 2.4) * 8, 1 - Math.exp(-dt * 4));
    if (this.phase > 1 && !this.hopping) this.z = lerp(this.z, 0, 1 - Math.exp(-dt * 10));
    // rewind history (3 s)
    this.histT -= dt; if (this.histT <= 0) { this.histT = .1; this.history.push({ x: this.x, y: this.y, hp: this.hp }); if (this.history.length > 30) this.history.shift(); }
    // Patent Pending: toy soldiers & parachuting wine jugs in phase 3
    if (this.phase >= 3 && !this.dying) {
      this.toyT -= dt; if (this.toyT <= 0) { this.toyT = 15; const q = this.randomArenaPoint(80); this.summon('toy_soldier', q.x, q.y); this.say(pick(['Patent pending!', 'Prototype forty-one! GO!', 'Fetch, little soldier!']), 1.6); }
    }
  }
  idle(dt) {
    const p = this.target; if (!p) return; this.faceToward(p.x, p.y, 4, dt);
    if (this.phase === 1) { const a = angleTo(p.x, p.y, this.x, this.y) + .5, want = this.inArena(p.x + Math.cos(a) * 240, p.y + Math.sin(a) * 240, 60); this.moveToward(want.x, want.y, 150, dt, 3); this.setPose('fly'); }
    else super.idle(dt);
  }
  // ---------------------------------------------------------------- damage rules
  onBeforeHit(info, scene) {
    if (this.vuln && info.dmg) info.dmg *= 1.4;
    const p = info.owner instanceof Player ? info.owner : null;
    // phase 1: melee cannot reach the machine in the air
    if (this.airborne && !info.projectile && info.kind !== 'explosion' && !info.a2flourish) {
      if (p && this.cantReachT <= 0) { this.cantReachT = 2; scene.floatText(this.x, this.y - this.z - 60, 'Out of reach! (shoot him)', '#cfe8ff', 14, 1); }
      return { hit: false };
    }
    // WING JAM: a pistol ball into the glowing mainspring, or a Well-Seated shot up close
    if (this.phase === 1 && !this.landed && info.projectile && info.kind === 'bullet' && p) {
      const close = dist(p.x, p.y, this.x, this.y) < 240;
      if (this.flare > 0 || (info.projectile.a2wellSeated && close)) { this.later(0, () => this.wingJam()); info.dmg *= 1.5; }
    }
    // rewind interrupt
    if (this.rewinding && p && ((info.poise ?? info.dmg) >= 20 || info.kind === 'bullet')) { this.rewindBroken = true; }
    // the umbrella reads Hugh's rhythm (phase 2+), like a fencer
    if (this.phase >= 2 && p && !info.projectile && !info.crit && !info.a2flourish && this.staggerT <= 0 && this.riposteT <= 0 && !this.co?.noParry) {
      const front = Math.abs(angleDiff(this.face, angleTo(this.x, this.y, p.x, p.y))) < 1.2;
      const now = G.time, gap = now - this.read.last;
      if (gap > .08) { if (this.read.gap != null && Math.abs(gap - this.read.gap) < .08 && gap < 1.2) this.read.n++; else this.read.n = 0; this.read.gap = gap; this.read.last = now; }
      const slowOld = p.atk && !p.weapon?.a2 && (p.atk.sw?.wind >= .2 || p.atk.kind === 'heavy');
      if (front && this.umbCd <= 0 && (this.read.n >= 2 || slowOld) && !this.busyUmb) {
        this.read.n = 0; this.umbCd = 2.2; this.umbOpenT = .5; G.sfx('block'); G.sfx('parry');
        scene.floatText(this.x, this.y - 120, '*FWUMP*', '#fff4dc', 18, .8); this.say(pick(['Predictable!', 'I have read your little rhythm!', 'Umbrella! Also a parry!']), 1.4);
        return { hit: false, blocked: true, parried: true };
      }
    }
    return null;
  }
  onStaggered() { if (this.phase === 1 && !this.landed && !this.jamming && !this.pendingPhase) this.later(0, () => this.wingJam()); }
  a2onFeint(p, scene) {
    if (this.phase < 2 || this.staggerT > 0) return;
    this.abort(); this.exhaust(.45, 'My umbrella! It\'s inside out!'); this.vis = { umbInside: 1 };
  }
  wingJam() {
    if (this.phase !== 1 || this.landed || this.jamming) return;
    this.abort(); this.staggerT = 0; this.riposteT = 0; this.jamming = true; this.flare = 0;
    this.say(pick(['My mainspring! You shot my MAINSPRING!', 'Not the spring! Anything but the spring!']), 2);
    this.scene.floatText(this.x, this.y - this.z - 70, 'WING JAM!', GOLD, 24, 1.2); G.sfx('stagger'); G.hitstop(.08);
    this.run(this.jamSeq());
  }
  *jamSeq() {
    this.landed = true; this.noStagger = true; this.setPose('crash'); const z0 = this.z;
    yield { t: 1, each: (dt, k) => { this.z = lerp(z0, 0, k * k); this.vis = { spin: k * 6 }; } };
    this.z = 0; this.boom(this.x, this.y - 20, 40); this.scene.shake(10, .4); this.vis = { dazed: 1 };
    this.noStagger = false; this.staggerT = 3.5; this.riposteT = 1.4; this.setPose('stagger');
    yield { t: 3.5, until: () => this.staggerT <= 0 };
    this.landed = false; this.jamming = false; this.vis = {}; this.hover = 80;
    yield { t: .6, each: (dt, k) => { this.z = lerp(0, 80, k); } };
  }
  moveEnded() { super.moveEnded(); this.flare = 0; this.rewinding = false; this.hopping = false; this.vis = {}; this.alpha = 1; this.untargetable = false; }
  onAbort() { this.ghost = null; this.aimLine = null; this.draft = null; this.vuln = false; this.jamming = false; this.landed = this.phase > 1; this.vis = {}; this.alpha = 1; this.untargetable = false; this.flare = 0; this.rewinding = false; this.hopping = false; this.invuln = this.dying ? this.invuln : 0; }
  *intro() {
    this.noStagger = true; this.invuln = 99; this.z = 260; this.hover = 80;
    this.say(this.lines.intro[0], 3.4);
    yield { t: 1.6, each: (dt, k) => { this.z = lerp(260, 80, k); } };
    this.say('I\'d love to resolve this through GRAVITY.', 2.4); this.vis = { mirror: 1 }; yield 1.4; this.vis = {}; yield .3;
    this.invuln = 0; this.noStagger = false;
  }
  // ================================================================ PHASE 1
  *m_quill_volley() {
    const p = this.target; if (!p) return;
    this.lucia('quill_volley');
    this.flare = .75; this.tele(.75, 'fly', GOLD); this.vis = { flare: 1 }; G.sfx('reload', { pitch: 1.4 });
    yield { t: .75, each: dt => { const q = this.target; if (q) this.faceToward(q.x, q.y, 6, dt); } };
    this.flare = 0; this.vis = {};
    const a = this.angP(); G.sfx('swing');
    for (let i = 0; i < 5; i++) {
      const ang = a + (i / 4 - .5) * .7;
      const pr = this.shoot({ angle: ang, speed: 500, dmg: 10, kind: 'pierce', r: 5, color: '#f3e6c4', width: 3, deflectable: true, life: 2, y: this.y - 6 });
      pr.draw = function (ctx) { ctx.rotate(this.angle); line(ctx, [-12, 0, 8, 0], '#5a3a2a', 2.5); poly(ctx, [-14, 0, -6, -5, -4, 0, -6, 5], '#f3e6c4', 2); };
    }
    yield .6;
  }
  *m_ink_pots() {
    const p = this.target; if (!p) return;
    this.tele(.5, 'climb'); this.hover = 150; yield .5;
    const a = angleTo(this.x, this.y, p.x, p.y) + (rand() - .5) * .3, sx = p.x - Math.cos(a) * 200, sy = p.y - Math.sin(a) * 200;
    for (let i = 0; i < 6; i++) {
      const q = this.inArena(sx + Math.cos(a) * i * 80, sy + Math.sin(a) * i * 80, 30);
      this.lob(q.x, q.y, 1 + i * .08, { sx: this.x, sy: this.y - 10, sz: this.z, h: 30, r: 46, draw: drawInk, onLand: (sc, x, y) => { this.hitCircle(x, y, 40, 11, { kind: 'blunt', knock: 160 }); sc.add(new InkPool(x, y, 60, 6)); G.sfx('hit', { pitch: .6 }); } });
    }
    this.say(pick(['Ink! The medium of GENIUS!', 'Sign here! And here! And HERE!']), 1.6);
    yield 1.6; this.hover = 80; yield .8;
  }
  *m_dive_swoop() {
    const p = this.target; if (!p) return;
    this.lucia('dive_swoop');
    this.teleRed(1.1, 'climb'); this.hover = 190; G.sfx('whistle');
    let tx = p.x, ty = p.y;
    const sh = { x: tx, y: ty, life: 1.1, max: 1.1, draw: (ctx, d) => { const k = 1 - d.life / d.max; ctx.fillStyle = 'rgba(20,10,30,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 80 * (1 - k) + 12, (80 * (1 - k) + 12) * .5, 0, 0, TAU); ctx.fill(); } };
    this.scene.decals.push(sh);
    yield { t: .8, each: () => { const q = this.target; if (q) { tx = q.x; ty = q.y; sh.x = tx; sh.y = ty; } } };
    yield .3;
    const sx = this.x, sy = this.y, a = angleTo(sx, sy, tx, ty), end = this.inArena(tx + Math.cos(a) * 140, ty + Math.sin(a) * 140, 40), set = new Set();
    this.setPose('swoop'); G.sfx('swing_heavy');
    yield { t: .45, each: (dt, k) => { this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.z = lerp(190, 0, k); this.vx = this.vy = 0; if (k > .4) this.hitCircle(this.x, this.y, 50, 29, { knock: 400, set, unblockable: true }); } };
    this.z = 0; this.landed = true; G.fx('dust', this.scene, this.x, this.y, { n: 16 }); this.scene.shake(8, .3);
    this.setPose('stagger'); this.vis = { dazed: 1 }; this.say(pick(['Tangled! I am tangled in my own genius!', 'Do NOT look at me!']), 1.4);
    yield 1.6;
    this.landed = false; this.vis = {}; this.hover = 80;
    yield { t: .5, each: (dt, k) => { this.z = lerp(0, 80, k); } };
  }
  *m_gear_spit() {
    this.tele(.5, 'fly'); yield .5;
    const a = this.angP(); G.sfx('reload', { pitch: .5 });
    const g = this.shoot({ angle: a, speed: 330, dmg: 13, kind: 'slash', r: 12, color: GOLD, life: 5, deflectable: true, y: this.y });
    g.bounces = 2; g.draw = drawGearProj;
    const up = g.update.bind(g);
    g.update = (dt, sc) => {
      const nx = g.x + g.vx * dt, ny = g.y + g.vy * dt;
      if (g.bounces > 0 && sc.map.shotBlocked(nx, ny)) { g.bounces--; if (sc.map.shotBlocked(nx, g.y)) g.vx *= -1; else g.vy *= -1; g.angle = Math.atan2(g.vy, g.vx); G.sfx('block', { vol: .4 }); return; }
      up(dt, sc);
    };
    yield .4;
  }
  // ================================================================ TRANSITIONS
  *onPhase(n) {
    if (n === 2) {
      this.flying = true; this.landed = true; this.setPose('crash');
      const sx = this.x, sy = this.y, end = this.inArena(this.home.x + (rand() - .5) * 160, this.home.y + (rand() - .5) * 120, 90);
      yield { t: 1.3, each: (dt, k) => { this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.z = Math.max(0, 110 * (1 - k) + Math.sin(k * 20) * 10); this.vis = { spin: k * 9 }; if (rand() < .4) this.scene.particles.push({ draw: puffDraw, x: this.x, y: this.y, z: this.z + 40, vx: 0, vy: -20, life: 1, max: 1, size: 18, color: 'rgba(50,40,50,.6)', grow: 1, top: true }); } };
      this.z = 0; this.boom(this.x, this.y - 30, 90); this.scene.shake(18, .7);
      this.scene.add(new Wreck(this.x, this.y));
      this.flying = false; this.r = 22; this.height = 84; this.speed = 160; this.mass = 8; this.knockResist = .6; this.shadowW = 1.1; this.bubbleY = 130; this.armor = 0; this.resist = { fire: 1.1 };
      this.maxPoise = this.poise = 90; this.y += 80; this.vis = { dazed: 1 }; this.setPose('stagger'); this.scene.cam.targetZoom = .9;
      yield 1; this.vis = { umbOpen: 1 }; this.say('Behold the POLIMACHINA! Umbrella! Rapier! Pistol! TEAPOT!', 2.6); G.sfx('reload');
      const p = this.target; if (p) this.scene.floatText(p.x, p.y - 70, 'Have you considered finishing plan A?', '#9fffe8', 14, 2);
      yield 1.5; this.vis = {};
    } else {
      this.setPose('roar'); this.vis = { rig: 1 }; this.say(this.lines.phase3[0], 2.6); G.sfx('reload');
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.scene.particles.push({ draw: puffDraw, x: this.x, y: this.y, z: 40, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: .6, max: .6, size: 10, color: '#f3e6c4', drag: 2, top: true }); }
      this.pushWave(160, 420); yield 1.4; this.toyT = 3; this.rig = true;
    }
  }
  // ================================================================ PHASE 2
  sm() { return this.phase >= 3 ? .8 : 1; }
  *m_drafted_thrust(revise = false) {
    const p = this.target; if (!p) return;
    const st = Math.max(.45, (revise ? .9 : .7) * this.sm());
    const base = this.angP(), angs = [base - .35, base, base + .35].sort(() => rand() - .5);
    let real = rand() * 3 | 0, L = 210;
    const draft = { lines: angs, real, committed: false, switched: false, revise, x: this.x, y: this.y, L };
    this.draft = draft; this.tele(st, 'claw_wind', GOLD); this.vis = { thrustWind: 1 };
    const dec = { x: this.x, y: this.y, life: st + .1, max: st + .1, draw: (ctx, d) => drawDraft(ctx, draft, d) }; this.scene.decals.push(dec);
    yield { t: st - .3, each: dt => { dec.x = draft.x = this.x; dec.y = draft.y = this.y; } };
    if (revise) { draft.switchFrom = draft.real; draft.real = (draft.real + 1 + (rand() * 2 | 0)) % 3; draft.switched = true; G.sfx('ui_click'); yield .15; }
    draft.committed = true; G.sfx('swing', { pitch: 1.4 });
    yield revise ? .15 : .3;
    const a = draft.lines[draft.real]; this.face = a; this.vis = { thrust: 1 };
    const sx = this.x, sy = this.y, end = this.inArena(sx + Math.cos(a) * 150, sy + Math.sin(a) * 150, 30), set = new Set();
    let parried = false;
    yield { t: .12, each: (dt, k) => { this.x = lerp(sx, end.x, k); this.y = lerp(sy, end.y, k); this.vx = this.vy = 0; if (!parried) { const r = this.hitLine(this.x, this.y, this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 70, 12, 21, { kind: 'pierce', knock: 220, set }); if (r.some(h => h.res?.parried)) parried = true; } } };
    this.draft = null;
    if (parried) { this.say(pick(['My draft! Rejected?!', 'Peer review?!']), 1.2); this.exhaust(.9); return; }
    yield .4;
  }
  *m_revision() { yield* this.m_drafted_thrust(true); }
  *m_poli_shot() {
    const p = this.target; if (!p) return;
    this.lucia('poli_shot');
    const st = Math.max(.6, .9 * this.sm());
    this.tele(st, 'pistol', '#ff6a3d'); this.vis = { pistol: 1 }; this.aimLine = { a: this.angP(), locked: false };
    yield { t: st - .25, each: dt => { const q = this.target; if (q) { const ta = angleTo(this.x, this.y, q.x, q.y); this.aimLine.a += clamp(angleDiff(this.aimLine.a, ta), -2.4 * dt, 2.4 * dt); this.face = this.aimLine.a; } } };
    this.aimLine.locked = true; G.sfx('empty');
    yield .25;
    const a = this.aimLine.a; this.aimLine = null; G.sfx('gunshot_heavy'); G.fx('muzzle', this.scene, this.x + Math.cos(a) * 30, this.y - 40, { angle: a });
    this.shoot({ angle: a, speed: 900, dmg: 36, kind: 'bullet', r: 6, color: '#ffe066', width: 4, life: 1.2, y: this.y - 8, poise: 40 });
    addSmoke(this.scene, this.x + Math.cos(a) * 30, this.y + Math.sin(a) * 30, 56, 4);
    this.vis = { pistol: 1, kick: 1 }; yield .3;
    // the reload: the big punish window of phase 2
    this.vis = { reload: 1 }; this.setPose('reload'); this.vuln = true;
    this.say(pick(['Powder... ball... where is the TEAPOT part?', 'Nobody move! Intermission!', 'Ram, ram, ram... why is it always ram?']), 2.6);
    yield { t: 2.8 * (this.phase >= 3 ? .8 : 1), each: () => { this.vis = { reload: 1, ram: Math.sin(this.t * 12) }; } };
    this.vuln = false;
  }
  *m_boomerang() {
    this.tele(.5, 'throw'); yield .5;
    const a = this.angP(), sx = this.x, sy = this.y, out = 360;
    const g = this.shoot({ angle: a, speed: 1, dmg: 16, kind: 'slash', r: 12, color: GOLD, life: 2.2, deflectable: false, y: this.y });
    g.draw = drawGearProj; g.t0 = 0; g.hitSet2 = new Set();
    g.update = (dt, sc) => {
      g.t0 += dt; const k = g.t0 / 1.8; if (k >= 1) { g.dead = true; return; }
      const r = out * Math.sin(Math.min(1, k) * Math.PI); const ret = k > .5; g.deflectable = ret;
      const nx = sx + Math.cos(a) * r + Math.sin(k * Math.PI * 2) * 40 * Math.cos(a + Math.PI / 2), ny = sy + Math.sin(a) * r + Math.sin(k * Math.PI * 2) * 40 * Math.sin(a + Math.PI / 2);
      g.angle = Math.atan2(ny - g.y, nx - g.x);
      if (k > .48 && k < .52) g.hitSet.clear();
      const hits = sc.hit({ owner: g.owner, team: g.team, shape: 'line', x: g.x, y: g.y, x2: nx, y2: ny, w: 12, dmg: g.dmg, poise: 14, knock: 160, kind: 'slash', hitSet: g.hitSet, projectile: g, angle: g.angle });
      g.x = nx; g.y = ny;
      if (g.team === 'player' && hits.length) g.dead = true;
    };
    yield 1.8;
  }
  *m_rewind() {
    this.lucia('rewind');
    const back = this.history[0]; if (!back) return;
    this.rewinding = true; this.rewindBroken = false; this.tele(1.2, 'rewind', GOLD); this.vis = { orrery: 1 }; this.ghost = { x: back.x, y: back.y };
    this.say('Mistakes are merely DRAFTS!', 1.6); G.sfx('reload', { pitch: .4 });
    yield { t: 1.2, each: () => { this.vis = { orrery: 1 }; }, until: () => this.rewindBroken };
    this.rewinding = false;
    if (this.rewindBroken) {
      this.ghost = null; this.say('That was a draft! That was clearly a DRAFT!', 2); G.sfx('stagger');
      this.scene.floatText(this.x, this.y - 110, 'BACKFIRE!', GOLD, 22, 1.2); this.vis = { sneeze: 1 };
      this.exhaust(2, null); return;
    }
    const heal = Math.min(Math.round(this.maxHp * .05), Math.max(0, back.hp - this.hp));
    G.fx('shockwave', this.scene, this.x, this.y, { r: 60, color: GOLD });
    this.x = back.x; this.y = back.y; this.hp = Math.min(this.maxHp, this.hp + heal); this.ghost = null;
    if (heal > 0) this.scene.floatText(this.x, this.y - 110, `+${heal} (rewound)`, '#9fffe8', 18, 1.2);
    yield .4;
  }
  // ================================================================ PHASE 3
  *m_hop_strike() {
    const p = this.target; if (!p) return;
    this.tele(Math.max(.45, .6 * this.sm()), 'hop', GOLD); this.vis = { rig: 1, flap: 1 }; this.hopping = true;
    let tx = p.x, ty = p.y; const sx = this.x, sy = this.y;
    yield { t: .45, each: (dt, k) => { this.z = 40 * Math.sin(k * Math.PI / 2); const q = this.target; if (q) { tx = q.x; ty = q.y; } } };
    this.warnCircle(tx, ty, 70, .25);
    yield { t: .25, each: (dt, k) => { this.x = lerp(sx, tx, k); this.y = lerp(sy, ty, k); this.z = 40 * (1 - k); this.vx = this.vy = 0; } };
    this.z = 0; this.hopping = false;
    const r = this.hitCircle(this.x, this.y, 70, 20, { kind: 'pierce', knock: 300, poise: 30 });
    G.fx('dust', this.scene, this.x, this.y, { n: 12 }); this.scene.shake(6, .2);
    if (r.some(h => h.res?.parried)) { this.say('Knocked out of the SKY?!', 1.4); this.exhaust(1.4); return; }
    yield .7 * this.sm();
  }
  *m_grand_flight() {
    this.grandDone = true; this.lucia('grand_flight');
    this.say('THE GRAND FLIGHT! Witness it! Write it DOWN!', 2.2); this.noStagger = true;
    try { R.music.stop?.(); } catch (e) {}
    yield { t: .8, each: (dt, k) => { this.z = lerp(0, 400, k); this.alpha = 1 - k; } };
    this.untargetable = true; this.invuln = 99;
    for (let i = 0; i < 3; i++) {
      const p = this.target; if (!p) break;
      const a = rand() * TAU, sx = p.x - Math.cos(a) * 420, sy = p.y - Math.sin(a) * 420, ex = p.x + Math.cos(a) * 420, ey = p.y + Math.sin(a) * 420;
      const last = i === 2;
      if (last) this.warnLine(sx, sy, ex, ey, 36, .9, { color: GOLD }); else this.warnLine(sx, sy, ex, ey, 36, .9, { red: true });
      if (!last) G.sfx('whistle'); else G.sfx('reload', { pitch: 1.6 });
      yield .9;
      this.alpha = 1; this.x = sx; this.y = sy; this.z = 30; this.setPose('swoop'); this.untargetable = true; const set = new Set(); let caught = false;
      yield { t: .4, each: (dt, k) => { this.x = lerp(sx, ex, k); this.y = lerp(sy, ey, k); this.vx = this.vy = 0;
        if (!caught) { const r = this.hitCircle(this.x, this.y, 46, 32, { knock: 420, set, unblockable: !last, unparryable: !last, kind: 'blunt' }); if (last && r.some(h => h.res?.parried)) caught = true; } } };
      this.alpha = 0;
      if (caught) {
        this.alpha = 1; this.untargetable = false; this.invuln = 0; this.z = 0; this.noStagger = false;
        const q = this.target; this.x = q.x + 60; this.y = q.y; G.slowmo(.25, 1); G.hitstop(.2); this.scene.shake(20, 1);
        this.scene.floatText(q.x, q.y - 100, 'YOU PARRIED AN AIRCRAFT', GOLD, 24, 2);
        this.boom(this.x, this.y - 20, 70); this.a2freeFlourish = true; if (q) { q.panache = 100; gainPanache(q, 25, this.scene, 'aircraft'); }
        this.say('That is not... how physics... WORKS!', 2.4);
        try { R.music.play('boss'); } catch (e) {}
        this.staggerT = 3; this.riposteT = 3; this.setPose('stagger'); return;
      }
    }
    this.alpha = 1; this.untargetable = false; this.invuln = 0; this.noStagger = false; this.z = 0;
    const p = this.target; if (p) { const q = this.inArena(p.x + 160, p.y, 60); this.x = q.x; this.y = q.y; }
    try { R.music.play('boss'); } catch (e) {}
    yield .6;
  }
  // ================================================================ DEFEAT (he yields; no death animation)
  *deathSeq() {
    this.setPose('yield'); this.vis = { yield: 1 }; this.z = 0;
    for (let i = 0; i < 4; i++) { this.scene.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y, z: 20, vx: 0, vy: -40, life: 1, max: 1, size: 14, color: 'rgba(240,230,210,.7)', grow: 1, top: true }); yield .4; }
    this.say('Fine! FINE! Take the notebook! Page 340! The steam one!', 3);
    yield 1.6; this.setPose('dead');
  }
  // ================================================================ ART
  drawBoss(ctx, t) {
    if (this.phase === 1 || this.pose === 'crash') {
      if (this.flare > 0 || this.vis?.flare) { ctx.save(); ctx.translate(0, -this.z - 60); ctx.globalAlpha = .55 + .45 * Math.sin(t * 30); const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 46); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, 'rgba(255,197,61,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 46, 0, TAU); ctx.fill(); ctx.restore(); }
      ctx.save(); super.drawBoss(ctx, t); ctx.restore();
      // the mainspring (a big brass spiral on the hull)
      const sgn = Math.cos(this.face) < 0 ? -1 : 1; ctx.save(); ctx.globalAlpha = this.alpha ?? 1; ctx.translate(-14 * sgn * 1.15, -(this.z || 0) - 30); const glow = this.flare > 0;
      ctx.strokeStyle = glow ? '#fff6b0' : C.brassS; ctx.lineWidth = glow ? 5 : 3; ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i * .45 + t * (glow ? 9 : 2), r = 2 + i * .45; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * .8); } ctx.stroke(); ctx.restore();
      return;
    }
    return this.drawOnFoot2(ctx, t);
  }
  drawOnFoot2(ctx, t) {
    const v = this.vis || {}, s = Math.cos(this.face) < 0 ? -1 : 1, P = this.pose;
    ctx.translate(0, -(this.z || 0));
    ctx.scale(s * 1.35, 1.35);
    if (P === 'dead' || P === 'yield' || v.yield) { // sitting on the floor, hands up
      ctx.save(); ctx.translate(0, 8); this.drawVolo(ctx, t, { dazed: 0 }, true); ctx.restore();
      line(ctx, [-8, -40, -18, -64], INK, 5); line(ctx, [8, -40, 18, -64], INK, 5); circle(ctx, -18, -66, 4, '#f4c09a', 2); circle(ctx, 18, -66, 4, '#f4c09a', 2);
      ctx.save(); ctx.translate(20, -2); ctx.rotate(1.2); rect(ctx, -2, -30, 4, 30, C.umbS, 2); ctx.restore();
      return;
    }
    // the Masterpiece wing rig
    if (this.rig || v.rig) { const fl = Math.sin(t * (v.flap ? 26 : 6)) * .4; for (const sd of [-1, 1]) { ctx.save(); ctx.translate(-6, -52); ctx.rotate(sd * (.5 + fl) - .2); shape(ctx, sd < 0 ? C.canvasS : C.canvas, c => { c.moveTo(0, 0); c.lineTo(-58, -30); c.quadraticCurveTo(-40, -6, -50, 8); c.closePath(); }); line(ctx, [0, 0, -58, -30], C.woodS, 2.5); ctx.restore(); } ctx.save(); ctx.translate(-14, -40); ctx.rotate(t * 3); ctx.strokeStyle = C.brass; ctx.lineWidth = 3; ctx.beginPath(); for (let i = 0; i < 24; i++) { const a = i * .5, r = 1 + i * .4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.stroke(); ctx.restore(); }
    this.drawVolo(ctx, t, v, false);
    // orrery rings while rewinding
    if (v.orrery) for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(0, -40); ctx.rotate(t * (2 + i) + i); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 30 + i * 8, 10 + i * 3, 0, 0, TAU); ctx.stroke(); circle(ctx, 30 + i * 8, 0, 3.5, GOLD, 1.5); ctx.restore(); }
    // the Polimachina
    ctx.save(); ctx.translate(14, -30);
    if (v.reload) { ctx.rotate(-1.2); rect(ctx, -2, -30, 5, 34, C.umbS, 2); line(ctx, [0, -30 + (v.ram || 0) * 8, 0, -54], '#c8a878', 3); }
    else if (v.umbOpen || this.umbOpenT > 0 || v.umbInside) {
      ctx.rotate(-.3); const inside = v.umbInside ? -1 : 1;
      shape(ctx, inside > 0 ? C.umb : '#e8a0c0', c => { c.moveTo(0, -46); c.quadraticCurveTo(30 * inside, -40, 34, -6 * inside - 14); c.lineTo(-34, -6 * inside - 14); c.quadraticCurveTo(-30 * inside, -40, 0, -46); c.closePath(); });
      line(ctx, [0, -46, 0, 6], C.woodS, 3);
    } else {
      const ang = v.thrust ? 0 : v.pistol ? (v.kick ? -.5 : -.1) : v.thrustWind ? -.6 : .5;
      ctx.rotate(ang); rect(ctx, 0, -3, 40, 6, C.umb, 2.5, 3); line(ctx, [40, 0, 62, 0], '#e8eef8', 2.5); circle(ctx, 0, 0, 4, C.brass, 2);
      if (v.pistol) { rect(ctx, 8, -9, 14, 6, '#5a5a6a', 2); }
    }
    ctx.restore();
    if (v.sneeze) { ctx.save(); ctx.translate(18, -60); ctx.globalAlpha = .7; circle(ctx, 0, 0, 6, '#fff', 0); circle(ctx, 8, -4, 4, '#fff', 0); ctx.restore(); }
  }
}
// ---------------------------------------------------------------- props & drawings
class InkPool extends Entity {
  constructor(x, y, r, life) { super({ x, y, r, body: false, solid: false, autoMove: false, layer: 0, hp: null }); this.life = this.max = life; }
  update(dt, s) { this.life -= dt; if (this.life <= 0) this.dead = true; const p = s.player; if (p && dist(p.x, p.y, this.x, this.y) < this.r) { p._inkT = .25; if (!p._inkSaid && s) { p._inkSaid = true; s.floatText(p.x, p.y - 60, 'My visor is smeared. Professionally.', '#9fffe8', 13, 1.4); } } }
  draw(ctx) { ctx.save(); ctx.globalAlpha = Math.min(1, this.life / .6) * .85; ctx.fillStyle = '#1e1a3a'; ctx.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * TAU, r = this.r * (.85 + .15 * Math.sin(a * 3 + this.x)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * .55); } ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(140,150,255,.35)'; ctx.beginPath(); ctx.ellipse(-this.r * .3, -this.r * .12, this.r * .3, this.r * .1, 0, 0, TAU); ctx.fill(); ctx.restore(); }
}
class Wreck extends Entity {
  constructor(x, y) { super({ x, y, r: 46, body: true, solid: false, autoMove: false, mass: Infinity, layer: 1, hp: null }); }
  update(dt, sc) { if (rand() < dt * 2) sc.particles.push({ draw: puffDraw, x: this.x + (rand() - .5) * 60, y: this.y - 20, vx: 0, vy: -35, life: 1.4, max: 1.4, size: 16, color: 'rgba(60,50,60,.5)', grow: 1, top: true }); }
  draw(ctx) {
    A.flash = false; A.out = INK;
    shape(ctx, C.wood, c => { c.moveTo(-60, -10); c.quadraticCurveTo(-50, 10, 0, 8); c.quadraticCurveTo(50, 6, 60, -16); c.closePath(); });
    ctx.save(); ctx.rotate(-.5); poly(ctx, [-10, -10, -90, -40, -80, 0], C.canvasS); line(ctx, [-10, -10, -90, -40], C.woodS, 3); ctx.restore();
    circle(ctx, 40, -20, 9, C.brass);
  }
}
function drawInk(ctx) { ellipse(ctx, 0, 0, 8, 9, '#2a2a5a'); rect(ctx, -3, -13, 6, 5, '#c8a878', 2); }
function drawGearProj(ctx, scene) { const t = scene?.time ?? 0; ctx.rotate(t * 14); shape(ctx, GOLD, c => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 12 : 9; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); }, 2.5); circle(ctx, 0, 0, 3.5, '#3a2a2a', 2); }
function drawDraft(ctx, d, dec) {
  ctx.save(); ctx.lineCap = 'round';
  d.lines.forEach((a, i) => {
    const real = i === d.real && d.committed, wasReal = d.switched && i === d.switchFrom && !d.committed;
    ctx.globalAlpha = real ? .95 : wasReal ? .85 : .6; ctx.strokeStyle = real ? GOLD : BLUE; ctx.lineWidth = real ? 7 : 4; ctx.setLineDash(real ? [] : [8, 6]);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); ctx.lineTo(Math.cos(a) * d.L, Math.sin(a) * d.L); ctx.stroke();
    if (!real) { ctx.setLineDash([]); ctx.lineWidth = 1.5; ctx.globalAlpha *= .8; for (let k = 40; k < d.L; k += 34) { const px = Math.cos(a) * k, py = Math.sin(a) * k; ctx.beginPath(); ctx.moveTo(px - Math.sin(a) * 5, py + Math.cos(a) * 5); ctx.lineTo(px + Math.sin(a) * 5, py - Math.cos(a) * 5); ctx.stroke(); } }
  });
  ctx.restore();
}
// aim line + rewind ghost drawn in world space
R.systems.push({
  id: 'a2_volo',
  drawWorld(ctx, scene) {
    const b = scene.boss; if (!(b instanceof Volo2) || b.dead) return;
    if (b.aimLine) { const a = b.aimLine.a, L = 520; ctx.save(); ctx.strokeStyle = b.aimLine.locked ? '#ff2a4a' : '#ffec5c'; ctx.globalAlpha = b.aimLine.locked ? .9 : .5; ctx.lineWidth = b.aimLine.locked ? 3 : 1.5; ctx.setLineDash(b.aimLine.locked ? [] : [8, 6]); ctx.beginPath(); ctx.moveTo(b.x + Math.cos(a) * 30, b.y + Math.sin(a) * 30 - 40); ctx.lineTo(b.x + Math.cos(a) * L, b.y + Math.sin(a) * L - 20); ctx.stroke(); ctx.restore(); }
    if (b.ghost) { ctx.save(); ctx.globalAlpha = .35 + .15 * Math.sin(scene.time * 10); ctx.strokeStyle = '#c05aff'; ctx.lineWidth = 4; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.ghost.x, b.ghost.y); ctx.stroke(); ctx.fillStyle = 'rgba(192,90,255,.35)'; ctx.beginPath(); ctx.ellipse(b.ghost.x, b.ghost.y - 30, 18, 34, 0, 0, TAU); ctx.fill(); ctx.restore(); }
  },
  update(dt, scene) { const p = scene.player; if (p && p._inkT > 0) p._inkT -= dt; },
});
// ink slows Hugh a little
const origMS = Player.prototype.moveSpeed;
Player.prototype.moveSpeed = function () { let s = origMS.call(this); if (this._inkT > 0 && a2on()) s *= .7; return s; };

const oldFactory = R.bosses.maestro_volo;
R.bosses.maestro_volo = (scene, x, y, opts = {}) => (isA2() || scene?.regionId === 'vellenza') ? new Volo2(scene, x, y, opts) : oldFactory(scene, x, y, opts);
export { Volo2 };
