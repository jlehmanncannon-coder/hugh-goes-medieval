// BOSS: Prudence Gall, the Railway Baroness, and the Iron Matron (age 3). Fought on the moving train (train.js).
// Phase I "Board Meeting" (passenger car + tender), Phase II "Runaway Clause" (uncouplings, brake slams, grabs),
// Phase III "Mother Knows Best" (she fights from the engine cab; the engine is the weapon), Finale "End of the Line"
// (sprint to the brake lever). The Pressure Mirror: her own boiler gauge; feed it (valve shots, parries, bullet
// catches, charges into iron) to make her blow a gasket: 4 s stunned with the riposte open.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { TILE, T } from '../../core/map.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { Boss, RED, ORANGE, YELLOW, puffDraw } from '../../bosses/boss.js';
import { INK, A, ellipse, circle, rect, poly, line } from '../../bosses/bart.js';
import { TRAIN, GOLD, TEAL, PAPER, BRASS, text, hughSay, pick, steamPuff, onA3, A3 } from './util3.js';
import { setPrudence, lowBridge, brakeSlam, uncouple, waterTower, mortar, startFinale, throwClear, leaveTrain } from './train.js';
import { SteamCloud } from './kettle.js';

const WHITE = '#f4f4fa', BLUE = '#4aa8ff';
const Y0 = 8, CH = 6, MIDY = (Y0 + CH / 2) * TILE;
const C = { dress: '#3a1a3a', dressL: '#5a2a4a', bustle: '#6a3a5a', brass: '#d8a038', skin: '#f4d8c8', hat: '#2a1a2a', band: '#c8304a', parasol: '#c8304a', ledger: '#5a3a2a' };

const DEF = {
  id: 'iron_matron', name: 'Prudence Gall', title: 'Railway Baroness · aboard the Iron Matron', age: 3,
  hp: 420, poise: 160, r: 20, mass: 60, speed: 140, armor: .1, height: 74, shadowW: 1.3,
  resist: { bullet: .9, explosion: 1.2 }, phases: [.6, .25], gap: [.9, .7, .6], zoom: .85, idleDist: 190, backOff: true,
  trophy: 'Prudence\'s Parasol (a hat, technically)', defeatLine: 'The Iron Matron has reached her final stop. Gently.', bleed: 'sparks',
  moves: [
    { id: 'buckshot', w: 25, maxPh: 2, max: 320 },
    { id: 'ledger', w: (b, d) => d < 140 ? 40 : 12, maxPh: 2 },
    { id: 'charge', w: 25, maxPh: 2, min: 90, cd: 2 },
    { id: 'dividends', w: 15, maxPh: 2, cd: 5 },
    { id: 'meeting', w: b => b.meetings < b.phase && b.hpFrac < (b.phase === 1 ? .8 : .45) ? 30 : 0, maxPh: 2, cd: 10 },
    { id: 'volley', w: 20, ph: 2, maxPh: 2, cd: 3 },
    { id: 'grab', w: (b, d) => d < 160 ? 14 : 2, ph: 2, maxPh: 2, cd: 6 },
    { id: 'window', w: 30, ph: 3 },
    { id: 'firebox', w: 20, ph: 3, cd: 6 },
    { id: 'rods', w: 15, ph: 3, cd: 5 },
    { id: 'whistle', w: 15, ph: 3, cd: 7 },
    { id: 'cinders', w: 20, ph: 3, cd: 5 },
  ],
  lines: {
    hurt: ['That is a capital expense!', 'You have scuffed the livery!', 'Do you know what this dress cost? Neither do I. I own the mill.', 'Write that down as a loss.'],
    hitPlayer: ['Your share, machine.', 'Consider yourself downsized.', 'Efficiency!', 'Dividends paid.'],
    stagger: ['A temporary dip in the figures!', 'Unscheduled maintenance!'],
    parried: ['How DARE you return my investment!'],
    blocked: ['Stand behind the yellow line.'],
    phase2: ['If you won\'t get off my train, my train will get out from under you.'],
    phase3: ['Mother. The android.'],
    death: ['...I\'ll have the paperwork drawn up.', 'This is... a hostile takeover...'],
  },
};

class Prudence extends Boss {
  constructor(scene, x, y, opts) {
    super(scene, x, y, opts, DEF);
    this.a3psi = 0; this.meetings = 0; this.hatOff = 0; this.lean = 0; this.leanUsed = 0; this.hatUp = 0; this.bellT = 0; this.valveT = 0; this.cab = false; this.firebox = 0; this.minionCap = 4;
    this.bubbleY = 110; this.stuck = 0; this.parasolOpen = 0; this.lastSeen = 0;
  }
  get T_() { return this.scene?.a3t; }
  car(i) { return this.T_.cars[i]; }
  arena() {
    const c = this.T_.cars, live = c.filter(k => !k.gone);
    const a = this.phase >= 3 ? c[c.length - 2] : c[3], b = this.phase >= 3 ? c[c.length - 1] : c[4];
    return { x0: (a.x0 + .8) * TILE, x1: (b.x1 - (this.phase >= 3 ? 3.2 : .8)) * TILE, y0: (Y0 + 1) * TILE, y1: (Y0 + CH - 1) * TILE };
  }
  inArena(x, y, pad = 30) { const r = this.arena(); return { x: clamp(x, r.x0 + pad, r.x1 - pad), y: clamp(y, r.y0 + pad * .3, r.y1 - pad * .3) }; }
  randomArenaPoint() { const r = this.arena(); return { x: lerp(r.x0, r.x1, rand()), y: lerp(r.y0, r.y1, rand()) }; }
  measureArena() { this.arenaR = 400; this.arenaRX = 500; this.arenaRY = 120; this.rays = []; }
  *intro() {
    this.setPose('roar'); this.say('Tickets, please. ...No ticket? Then you are an UNSCHEDULED EXPENSE.', 3); this.invuln = 2.4;
    yield 1.6; this.say('Board meeting is now in session.', 2); yield .8; this.invuln = 0;
  }
  // ---------- pressure mirror
  feed(n, why) {
    if (this.dying || n <= 0) return; this.a3psi = clamp(this.a3psi + n, 0, 100);
    if (why) this.scene.floatText(this.x, this.y - 100, `+${n} ${why}`, WHITE, 13, 1);
    if (this.a3psi >= 100) this.gasket();
  }
  gasket() {
    this.a3psi = 0; this.abort(); this.exhaust(4, pick(['MY GASKET!', 'A... temporary... pressure event!', 'The QUARTERLY FIGURES!']));
    this.riposteT = 4; this.hatOff = 4; G.sfx('explosion', { vol: .6, pitch: 1.4 }); this.scene.shake(12, .6); G.hitstop(.1);
    steamPuff(this.scene, this.x, this.y - 40, 26, 80, 30, 'rgba(250,250,255,.9)', 20);
    this.scene.floatText(this.x, this.y - 120, 'GASKET!', WHITE, 26, 1.6);
    hughSay(pick(['She blew a gasket! Riposte window: OPEN.', 'Pressure released! Now, politely: everything I have.']), 2, 'pgask');
  }
  onDrench() { if (this.firebox > 0) { this.abort(); this.exhaust(2, 'The FIREBOX! Who scheduled a WATER TOWER?'); this.firebox = 0; } }
  onBeforeHit(info) {
    const pl = this.scene?.player; const fromP = info.owner === pl || info.team === 'player';
    if (fromP && this.bellT > 0) { this.bellT = 0; this.abort(); this.say('I\'ll take that as a no.', 2); this.recoverT = .6; }
    if (fromP && info.kind === 'bullet') {
      if (this.hatUp > 0 && !this.dying) { // shot the hat in the cab window: Indecent!
        this.hatUp = 0; this.abort(); this.hatOff = 2.5; this.lean = 2.5; G.sfx('hit', { pitch: 1.6 });
        this.scene.floatText(this.x, this.y - 110, 'INDECENT!', GOLD, 22, 1.4); this.say('My HAT! I am INDECENT!', 2.2);
        if (this.leanUsed < this.phase) { this.leanUsed = this.phase; this.exhaust(2.5); }
        bus.emit('a3:hatOff', {}); this.feed(10);
      } else if (this.phase < 3 && Math.abs(angleDiff(info.angle ?? 0, this.face)) < .95) { this.feed(18, 'VALVE'); G.sfx('hit', { pitch: 1.8 }); }
    }
    if (this.lean > 0 && info.dmg) info.dmg *= 1.3;
    return null;
  }
  onHurt2() { }
  passive(dt) {
    if (this.hatOff > 0) this.hatOff -= dt; if (this.lean > 0) this.lean -= dt; if (this.hatUp > 0) this.hatUp -= dt; if (this.bellT > 0) this.bellT -= dt; if (this.valveT > 0) this.valveT -= dt;
    if (this.parasolOpen > 0) this.parasolOpen -= dt; if (this.firebox > 0) this.firebox -= dt;
    if (this.a3psi > 70 && rand() < dt * 8) steamPuff(this.scene, this.x - Math.cos(this.face) * 18, this.y - 30, 1, 10, 30, 'rgba(250,250,255,.7)', 10);
    if (this.cab) { const c = this.cabPos(); this.x = c.x; this.y = c.y; this.vx = this.vy = 0; this.face = Math.PI; }
    else if (!this.dying) { const r = this.arena(); this.x = clamp(this.x, r.x0, r.x1); this.y = clamp(this.y, r.y0, r.y1); }
  }
  cabPos() { const e = this.car(this.T_.cars.length - 1); return { x: (e.x1 - 1.5) * TILE, y: MIDY }; }
  // ---------- phase 1 / 2 moves
  *m_buckshot() {
    const fast = this.phase >= 2 ? .85 : 1;
    this.tele(.53 * fast, 'parasol'); this.parasolOpen = 1.2; G.sfx('whoosh');
    yield { t: .53 * fast, each: dt => this.faceToward(this.target?.x ?? this.x, this.target?.y ?? this.y, 5, dt) };
    const a0 = this.face; G.sfx('shot', { vol: .7 }); this.scene.shake(5, .2);
    for (let i = 0; i < 9; i++) this.shoot({ angle: a0 + (i / 8 - .5) * .6, speed: 520, dmg: 7, poise: 5, life: .58, kind: 'bullet', r: 4, color: '#ffe066', width: 4, deflectable: true });
    yield .67;
  }
  *m_ledger() {
    const fast = this.phase >= 2 ? .85 : 1;
    this.tele(.47 * fast, 'ledger'); this.say(pick(['Let me check the figures.', 'One moment. Auditing.']), 1.4);
    yield { t: .47 * fast, each: dt => { const p = this.target; if (p) { this.faceToward(p.x, p.y, 4, dt); this.moveToward(p.x, p.y, 120, dt); } } };
    this.vx += Math.cos(this.face) * 260; this.vy += Math.sin(this.face) * 260;
    this.hitArc(62, 1.6, 34, { poise: 50, knock: 300, off: 18, kind: 'blunt' }); G.sfx('hit_heavy'); this.scene.shake(7, .2);
    if (rand() < .5) {
      yield .2; this.tele(.23, 'sweep'); yield .23; this.face += .4;
      this.hitArc(80, Math.PI, 22, { poise: 30, knock: 240, kind: 'blunt' }); G.sfx('whoosh');
      yield .5;
    } else yield .57;
  }
  *m_charge() {
    const times = this.phase >= 2 ? 2 : 1;
    for (let k = 0; k < times; k++) {
      const p = this.target; if (!p) return;
      this.tele(k ? .4 : .67, 'charge', WHITE); G.sfx('whistle', { pitch: 1.2 }); steamPuff(this.scene, this.x, this.y - 20, 6, 20, 20);
      yield { t: k ? .4 : .67, each: dt => this.faceToward(p.x, p.y, k ? 2.5 : 6, dt) };
      this.feed(10); const set = new Set(); let travelled = 0, hitIron = false;
      yield { t: .75, each: dt => {
        const sp = 520, nx = this.x + Math.cos(this.face) * (sp * dt + this.r + 6), ny = this.y + Math.sin(this.face) * (sp * dt + this.r + 6);
        const tile = this.scene.map.at(nx, ny);
        const prop = this.scene.entities.find(e => !e.dead && (e.tags?.has('a3_iron')) && dist(e.x, e.y, nx, ny) < e.r + 6);
        if (tile === T.WALL || prop) { hitIron = true; this._stop = true; return; }
        if (tile === T.PIT || tile === T.BRIDGE) { this._stop = true; return; }
        this.vx = Math.cos(this.face) * sp; this.vy = Math.sin(this.face) * sp; travelled += sp * dt;
        this.hitCircle(this.x, this.y, this.r + 14, 30, { poise: 70, knock: 420, set, kind: 'blunt' });
        if (rand() < .5) steamPuff(this.scene, this.x, this.y, 1, 10, 10);
      }, until: () => { if (this._stop || travelled > 360) { this._stop = false; return true; } return false; } };
      this.vx *= .2; this.vy *= .2;
      if (hitIron) { G.sfx('hit_heavy'); this.scene.shake(12, .4); this.scene.floatText(this.x, this.y - 90, 'CLANG!', GOLD, 20, 1); this.feed(25, 'IRON'); if (!this.dying && this.staggerT <= 0) { this.exhaust(k ? 1.15 : .92, 'Who put IRON there?!'); return; } }
    }
    this.valveT = 1; this.setPose('back'); this.face += Math.PI; yield 1; this.face -= Math.PI; yield .33;
  }
  *m_dividends() {
    this.tele(.6, 'purse'); this.say('Your share.', 1.5); yield .6;
    const n = 12, a0 = rand() * TAU; G.sfx('coin');
    for (let i = 0; i < n; i++) this.shoot({ angle: a0 + i / n * TAU, speed: 260, dmg: 8, poise: 4, life: 2.6, kind: 'bullet', r: 5, color: '#ff8a2a', width: 6, deflectable: true,
      draw: (ctx) => { ctx.fillStyle = '#ffb040'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.stroke(); } });
    this.feed(8); yield .4;
  }
  *m_meeting() {
    this.meetings++; this.tele(.83, 'bell', BLUE); this.bellT = .83; this.say('STAFF MEETING!', 1.6); G.sfx('ui_open', { pitch: 1.6 });
    yield .83;
    const c = this.car(3); this.summon('constable', c.x0 * TILE + 80, MIDY - 60); this.summon('constable', c.x0 * TILE + 80, MIDY + 60);
    yield .5;
  }
  *m_volley() {
    this.tele(.4, 'rifle'); this.say(pick(['Fire at will. Will is fired.', 'Steam-assisted rebuttal!']), 1.6);
    for (let i = 0; i < 3; i++) {
      yield { t: .4, each: dt => this.faceToward(this.target?.x ?? this.x, this.target?.y ?? this.y, 6, dt) };
      const p = this.target; if (!p) break; const tx = p.x + p.vx * .25, ty = p.y + p.vy * .25;
      this.shoot({ angle: angleTo(this.x, this.y - 10, tx, ty), speed: 700, dmg: 20, poise: 25, life: 1.2, kind: 'bullet', r: 5, color: '#fff4dc', width: 6, deflectable: true }); G.sfx('shot');
      this.feed(4); steamPuff(this.scene, this.x, this.y - 30, 2, 10, 30);
    }
    yield .83;
  }
  *m_grab() {
    this.teleRed(.5, 'grab'); this.say('Hostile takeover.', 1.4); yield .5;
    const p = this.target; if (!p) return; const a = angleTo(this.x, this.y, p.x, p.y);
    this.vx = Math.cos(a) * 520; this.vy = Math.sin(a) * 520; yield .17;
    const res = this.hitArc(50, 1.4, 20, { poise: 40, knock: 0, unblockable: true, unparryable: true });
    if (res.some(h => h.target === p)) {
      const up = p.y < MIDY ? -1 : 1, land = p.y + up * 160; G.sfx('whoosh'); this.say('Mind the GAP.', 1.6);
      if (land < (Y0 + .5) * TILE || land > (Y0 + CH - .5) * TILE) this.later(.3, () => { if (!p.dead) throwClear(this.scene, p); });
      else { p.vy += up * 700; p.stagger?.(.5); this.scene.floatText(p.x, p.y - 60, 'THROWN!', RED, 16, 1); }
    }
    yield .75;
  }
  // ---------- phase 3: the engine fights
  *m_window() {
    this.hatUp = .85; this.tele(.85, 'window'); this.say(pick(['Peek-a-boo.', 'Mother, now.']), 1.2); yield .85;
    if (this.lean > 0) return; this.hatUp = 0;
    const p = this.target; if (!p) return; G.sfx('shot');
    this.shoot({ angle: angleTo(this.x, this.y - 30, p.x, p.y), speed: 900, dmg: 22, poise: 20, life: 1.4, kind: 'bullet', r: 5, color: '#fff4dc', width: 6, deflectable: true });
    yield .67;
  }
  *m_firebox() {
    this.teleRed(1, 'firebox'); this.say('Stoke her up!', 1.4); G.sfx('fire', { vol: .7 }); this.firebox = 3.2; yield 1;
    const a0 = Math.PI - .8, sweep = 1.6; let t = 0;
    yield { t: 2, each: (dt, k) => { t += dt; const a = a0 + sweep * k; this.face = a;
      if (rand() < dt * 30) { const d = 40 + rand() * 200; this.scene.particles.push({ draw: puffDraw, x: this.x + Math.cos(a) * d, y: this.y + Math.sin(a) * d, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: .4, max: .4, size: 16, color: rand() < .5 ? '#ff8a2a' : '#ffd040', top: true }); }
      if ((this._fb = (this._fb || 0) - dt) <= 0) { this._fb = .25; this.scene.hit({ ...this.hitSpec({ dmg: 14, poise: 6, knock: 80, kind: 'fire' }), shape: 'arc', x: this.x, y: this.y, r: 230, angle: a, arc: .87 }); } } };
    this.feed(15); yield 1;
  }
  *m_rods() {
    const side = this.target && this.target.y < MIDY ? -1 : 1; const r = this.arena();
    const y = side < 0 ? r.y0 + 20 : r.y1 - 20;
    this.teleRed(.67, 'rods'); for (let i = 0; i < 3; i++) this.warnLine(r.x0, y, r.x1, y, 30, .67 + i * .33, { red: true });
    yield .67;
    for (let i = 0; i < 3; i++) { this.hitLine(r.x0, y, r.x1, y, 30, 26, { poise: 60, knock: 300 }); G.sfx('hit_heavy'); this.scene.shake(6, .2); this.feed(3); yield .33; }
  }
  *m_whistle() {
    this.tele(1.5, 'whistle', WHITE); this.say('MOTHER!', 1.5); G.sfx('whistle', { pitch: .8, vol: 1 }); yield 1.5;
    const set = new Set(); let r = 20; this.feed(12);
    yield { t: 1.65, each: dt => { r += 300 * dt; this.ring(this.x, this.y, r, WHITE, .1);
      const p = this.target; if (p && !set.has(p) && Math.abs(dist(p.x, p.y, this.x, this.y) - r) < 22 && !(p.invuln > 0)) { set.add(p); const res = p.takeHit({ ...this.hitSpec({ dmg: 18, poise: 40, knock: 0 }), angle: Math.PI }, this.scene); if (res) { p.vx -= 300; } } } };
  }
  *m_cinders() {
    this.teleRed(1.2, 'stack'); steamPuff(this.scene, this.x, this.y - 60, 12, 40, 60, 'rgba(30,26,36,.8)', 20); yield 1.2;
    const r = this.arena(); this.feed(10);
    for (let i = 0; i < 8; i++) {
      const p = this.target; const tx = i % 2 && p ? p.x + (rand() - .5) * 80 : lerp(r.x0, r.x1, rand()), ty = i % 2 && p ? p.y + (rand() - .5) * 60 : lerp(r.y0, r.y1, rand());
      this.lob(tx, ty, .9, { r: 45, red: true, h: 200, draw: (ctx) => circle(ctx, 0, 0, 7, '#ff6a2a', 2), onLand: (sc, x, y) => { this.blast(x, y, 45, 16, { kind: 'fire', knock: 120 }); this.hazard(x, y, 30, 2.5, { dps: 8 }); } });
      yield .25;
    }
    yield .6;
  }
  // ---------- phases
  *onPhase(n) {
    const sc = this.scene, T_ = this.T_;
    if (n === 2) {
      this.say('If you won\'t get off my train, my train will get out from under you.', 3.2); sc.shake(10, 1); T_.targetSpeed = 820; sc.cam.targetZoom = .8;
      const t = T_.t;
      T_.events.push({ at: t + 10, fn: s => lowBridge(s) }, { at: t + 40, fn: s => lowBridge(s) });
      for (let k = 1; k <= 3; k++) T_.events.push({ at: t + k * 20, fn: s => { if (this.phase === 2 && s.a3t.cars.filter(c => !c.gone).length > 3) uncouple(s); } });
      for (let k = 0; k < 6; k++) T_.events.push({ at: t + 16 + k * 19, fn: s => { if (this.phase === 2 && !this.dying) brakeSlam(s); } });
      yield 2.4; this.pushWave(160, 420); yield 1.2;
    } else if (n === 3) {
      this.say('Mother. The android.', 3); sc.shake(14, 1.2);
      yield 1;
      steamPuff(sc, this.x, this.y, 20, 60, 20); this.cab = true; const c = this.cabPos(); this.x = c.x; this.y = c.y;
      steamPuff(sc, this.x, this.y, 20, 60, 20);
      hughSay('She\'s in the cab! Get to the tender before the passenger car goes!', 1, 'p3');
      const t = T_.t; const pc = this.car(3);
      if (!pc.gone) T_.events.push({ at: t + 4, fn: s => uncouplePassenger(s, pc) });
      for (let k = 1; k <= 4; k++) T_.events.push({ at: t + 8 + k * 22, fn: s => { if (!this.dying) waterTower(s, s.a3t.cars[s.a3t.cars.length - 2]); } });
      for (let k = 0; k < 4; k++) T_.events.push({ at: t + 14 + k * 24, fn: s => { if (!this.dying) brakeSlam(s); } });
      yield 3;
    }
  }
  idle(dt) { if (this.cab) { this.setPose('idle'); return; } super.idle(dt); }
  // ---------- death and the finale
  *deathSeq() {
    this.setPose('dying'); this.cab = false; this.say('...Nobody is driving.', 3);
    const tender = this.car(this.T_.cars.length - 2); this.x = (tender.x0 + 2) * TILE; this.y = MIDY - 50;
    steamPuff(this.scene, this.x, this.y, 30, 80, 30, 'rgba(250,250,255,.9)', 20); this.hatOff = 99;
    yield 1.2; startFinale(this.scene);
    yield { t: 30, until: () => this.T_.finale?.done };
    yield 1.4; this.setPose('dead');
  }
  // ---------- HUD: the Pressure Mirror under her HP bar
  drawHud(ctx, sc) {
    const W = G.w, H = G.h, w = 200, x = Math.min(W - w - 30, W / 2 + 170), y = H - 84, k = this.a3psi / 100;
    ctx.save(); ctx.fillStyle = 'rgba(27,20,38,.8)'; ctx.beginPath(); ctx.roundRect(x - 6, y - 6, w + 12, 22, 6); ctx.fill();
    ctx.fillStyle = '#3a2a40'; ctx.fillRect(x, y, w, 10); ctx.fillStyle = k > .8 ? (Math.sin(sc.time * 20) > 0 ? WHITE : '#ff8a8a') : '#d8d8e8'; ctx.fillRect(x, y, w * k, 10);
    ctx.restore(); text(ctx, `HER PRESSURE ${Math.round(this.a3psi)}`, x + w / 2, y - 12, 11, k > .8 ? WHITE : '#c8c8d8');
  }
  // ---------- art
  drawBoss(ctx, t) {
    const pose = this.pose, f = Math.cos(this.face) < 0 ? -1 : 1;
    if (this.cab && !this.dying) { // in the cab window
      rect(ctx, -30, -96, 60, 56, '#2a2630', 4, 6); rect(ctx, -24, -90, 48, 40, '#4a3a2a', 3, 4);
      const lean = this.lean > 0 ? 18 : 0; ctx.save(); ctx.translate(-lean, lean * .3);
      ellipse(ctx, 0, -62, 12, 13, C.skin); ellipse(ctx, -4, -64, 2, 2.4, INK, 0); ellipse(ctx, 4, -64, 2, 2.4, INK, 0);
      if (this.hatOff <= 0) { const up = this.hatUp > 0 ? -6 : 0; rect(ctx, -9, -95 + up, 18, 20, C.hat, 3, 3); ellipse(ctx, 0, -76 + up, 15, 4, C.hat); ctx.fillStyle = C.band; ctx.fillRect(-9, -82 + up, 18, 4); if (this.hatUp > 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(7, -90 + up, 3 + Math.sin(t * 30) * 1.5, 0, TAU); ctx.fill(); } }
      ctx.restore(); return;
    }
    ctx.scale(f, 1);
    const bob = pose === 'walk' ? Math.abs(Math.sin(t * 10)) * 2 : 0, sq = pose === 'stagger' ? .92 : 1;
    // bustle (the safety valve is on its back)
    ellipse(ctx, -16, -26 - bob, 20, 18, C.bustle); ellipse(ctx, -24, -30 - bob, 6, 6, C.brass); ellipse(ctx, -24, -30 - bob, 2.5, 2.5, INK, 0);
    if (this.valveT > 0) { ctx.save(); ctx.globalAlpha = .5 + .5 * Math.sin(t * 20); ellipse(ctx, -24, -30 - bob, 10, 10, null, 3); ctx.restore(); }
    // skirt + bodice
    poly(ctx, [-18, -4, 18, -4, 11, -36 * sq - bob, -11, -36 * sq - bob], C.dress); ctx.fillStyle = C.dressL; ctx.fillRect(-12, -16 - bob, 24, 3);
    rect(ctx, -8, -50 * sq - bob, 16, 16, C.dressL, 3, 4);
    // head + hat
    ellipse(ctx, 0, -60 * sq - bob, 10, 11, C.skin); ellipse(ctx, 4, -62 * sq - bob, 1.8, 2.2, INK, 0); circle(ctx, 4, -62 * sq - bob, 3.2, null, 1.5); // monocle
    if (this.hatOff <= 0) { rect(ctx, -8, -90 * sq - bob, 16, 20, C.hat, 3, 3); ellipse(ctx, 0, -71 * sq - bob, 14, 4, C.hat); ctx.fillStyle = C.band; ctx.fillRect(-8, -77 * sq - bob, 16, 4); }
    // parasol (shotgun) and ledger
    if (pose === 'parasol' || this.parasolOpen > 0) { poly(ctx, [10, -44, 46, -66, 46, -22], C.parasol); line(ctx, [10, -44, 52, -44], INK, 3); }
    else line(ctx, [8, -40, 30, -10], INK, 4);
    if (pose === 'ledger' || pose === 'sweep') rect(ctx, -4, -92, 26, 34, C.ledger, 3, 3); else rect(ctx, -18, -46 - bob, 10, 14, C.ledger, 2.5, 2);
    if (pose === 'bell') { ellipse(ctx, 14, -66, 7, 8, GOLD); }
    if (pose === 'grab') { line(ctx, [8, -44, 30, -40], C.skin, 5); line(ctx, [8, -38, 30, -30], C.skin, 5); }
    if (pose === 'rifle') line(ctx, [6, -50, 44, -52], C.parasol, 5);
  }
}
setPrudence(Prudence);

// pressure feeds from the player's side: parries and bullet catches
onA3('hit', ({ target, spec, res }) => { const b = G.scene?.boss; if (!(b instanceof Prudence)) return; if (target === G.scene.player && res?.parried && spec?.owner === b) b.feed(20, 'PARRY'); });
onA3('a3:catch', ({ owner }) => { const b = G.scene?.boss; if (b instanceof Prudence && owner === b) b.feed(20, 'CATCH'); });
// after the epilogue, hand-car home
onA3('boss:defeated', ({ id, scene }) => {
  if (id !== 'iron_matron' || scene?.regionId !== TRAIN) return;
  const wait = () => { if (G.scene !== scene) return; if (R.screens.dialogue?.active) { setTimeout(wait, 500); return; } setTimeout(() => G.scene === scene && leaveTrain(scene, 'boss_gate'), 2500); };
  setTimeout(wait, 3000);
});

function uncouplePassenger(sc, pc) {
  const T_ = sc.a3t; if (pc.gone) return;
  T_.hazards.push({ kind: 'uncouple', t: -4, car: pc }); G.sfx('hit_heavy');
}
