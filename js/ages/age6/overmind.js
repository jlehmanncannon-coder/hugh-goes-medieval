// THE OVERMIND, Queen-Mind of the Swarm (age 6 final boss), rebuilt as a three-act fight that tests every
// age-6 mechanic. It subclasses the base Overmind (so its art/core moves are reused) and replaces the def.
//  ACT I  "THE THRONE":  three Synapse Crowns share its mind (it takes 20% damage while any crown lives).
//         The Tide pours in. Psy-Lances, Tide Call (mouth open = weak point), Spam Broadcasts you can parry
//         back, Psychic Spam pop-ups you must close (F) before they finish loading.
//  ACT II "THE ARCHIVE": it pulls your file and grows Meat Echoes of bosses you killed in earlier ages.
//         Each one is weak to the matching Era Echo (or any weapon from its era). Kill all three: migraine.
//  ACT III "THE QUEEN-MIND": the core comes out and duels you. Fifth Hand combos, Recall, Reactor Spike
//         (answer it with a big Vent), Broodburst, Cascade, a shrinking arena.
//  FINAL BROADCAST at 8%: seven offers. Parry them back ("No. Thank. You.") or accept them by face.
//  At 0 HP it asks "WHAT DO YOU WANT, THEN?" and your answer picks the ending.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Actor } from '../../core/actor.js';
import { input } from '../../core/input.js';
import { clamp, lerp, dist, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { Boss, RED, ORANGE, YELLOW, puffDraw } from '../../bosses/boss.js';
import { INK as BINK, A, ellipse, circle, rect, poly, blob, line, tube, eye } from '../../bosses/bart.js';
import { bossIcon } from '../../story/cutscene_art.js';
import { isA6, HUB, S7, pick, VIOLET, ACID, GOLD } from './common.js';
import { Synapse } from './tide.js';

const C = { goo: '#c05aff', core: '#ff4ac8', flesh: '#7a3aa0', fleshS: '#58267a', vein: '#d070ff', acid: '#9ae03a' };

// grab the base Overmind class without touching its module
const BaseOM = (() => { try { return Object.getPrototypeOf(R.bosses.swarm_overmind(null, 0, 0, {})).constructor; } catch (e) { console.error('[a6 overmind] base class unavailable', e); return Boss; } })();
const BASE_FACTORY = R.bosses.swarm_overmind;

const DEF = {
  id: 'swarm_overmind', name: 'The Overmind', title: 'Queen-Mind of the Swarm · Head of Consumption · Reply-All Enthusiast', age: 6,
  hp: 1000, poise: 300, r: 84, mass: 9999, speed: 0, armor: .05, height: 250, shadowW: 1.3, zoom: .7,
  resist: { goo: 0, poise: .6 }, phases: [.62, .3], gap: [1.15, 1.25, .55], bleed: 'goo', bleedColor: '#c05aff',
  defeatLine: 'The Overmind has been resolved. Ticket closed.', trophy: 'The Overmind\'s Lanyard (Visitor Pass, Expired)',
  moves: [
    // ACT I: the throne
    { id: 'psy_lance', w: 3, maxPh: 2, cd: 4 },
    { id: 'tide_call', w: 2.5, maxPh: 1, cd: 9 },
    { id: 'spam_broadcast', w: 2.5, maxPh: 2, cd: 6 },
    { id: 'psychic_spam', w: 2, maxPh: 2, cd: 16, can: b => !b.popups.length && b.t > 22 },
    { id: 'memo_volley', w: 1.5, maxPh: 2 },
    { id: 'tendril_slam', w: 2, maxPh: 2, cd: 3 },
    { id: 'acid_rain', w: 1.5, ph: 1, maxPh: 2, cd: 7 },
    // ACT II extra pressure
    { id: 'tendril_burst', w: 1.5, ph: 2, maxPh: 2, cd: 5 },
    { id: 'psi_beam', w: 1.5, ph: 2, maxPh: 2, cd: 8 },
    // ACT III: the queen-mind duel
    { id: 'fifth_hand', w: 3, ph: 3, cd: 3 },
    { id: 'recall', w: 2, ph: 3, cd: 5 },
    { id: 'reactor_spike', w: 1.6, ph: 3, cd: 14 },
    { id: 'broodburst', w: 1.6, ph: 3, cd: 12 },
    { id: 'cascade', w: 2, ph: 3, cd: 7 },
    { id: 'seize', w: 1.8, ph: 3, cd: 6 },
    { id: 'ring_burst', w: 1.5, ph: 3, cd: 4 },
    { id: 'parry_orbs', w: 1.5, ph: 3, cd: 6 },
    { id: 'core_nova', w: 1, ph: 3, cd: 12 },
  ],
  lines: {
    intro: ['RE: RE: RE: FWD: Your continued existence.'],
    hurt: ['Your feedback has been received and digested.', 'Please refrain from hitting leadership.', 'Noted. Escalating to Hive Resources.', 'I am adding this to your file. The file is also me.'],
    hitPlayer: ['Circling back on your death.', 'Quick sync: you lost.', 'Let\'s take this offline. Forever.', 'Per my last broadcast.'],
    stagger: ['Experiencing... a brief outage...', 'Out of office. Back shortly.'],
    parried: ['Returning my memos is NOT in your remit.', 'Do not reply-all to ME.'],
    blocked: ['Blocking me? Bold for an intern.'],
    phase2: ['Let me pull up your file.'],
    phase3: ['Fine. I will handle this account PERSONALLY.', 'Queen-Mind, live. Hands: five. Patience: zero.'],
    death: ['This... was not... in the forecast...'],
  },
};

const OFFERS = ['YOU WON!', 'CLICK HERE', 'FREE PLANET', 'HOT DRONES NEAR YOU', 'CLAIM ETERNITY', 'ONE WEIRD TRICK', 'UNSUBSCRIBE?', 'RE: RE: RE:', 'ACT NOW', 'YOU\'RE PRE-APPROVED'];
const FINAL = ['ONE LAST OFFER', 'LIMITED TIME', 'YOU DESERVE THIS', 'JOIN US', 'FREE ETERNITY', 'ARE YOU SURE?', 'PLEASE?'];
const REPLY = ['No,', 'thank', 'you.', 'No,', 'thank', 'you.', 'Unsubscribe.'];
const POPUPS = [
  ['CONGRATULATIONS!!!', 'You are the 1,000,000,000th organism to be consumed!'],
  ['HOT SINGLE DRONES', 'in your sector want to MEET (eat) you.'],
  ['SYSTEM ALERT', 'Your planet has 3 viruses. The viruses are us.'],
  ['FREE HIVE UPGRADE', 'Your body has been pre-selected for an upgrade.'],
  ['DOCTORS HATE HIM', 'This robot lost 900 enemies with ONE weird trick.'],
  ['UNREAD: 1', 'Subject: no subject. Body: hunger.'],
  ['ARE YOU STILL THERE?', 'We noticed you have not been consumed in a while.'],
  ['TERMS UPDATED', 'By continuing to exist you agree to be eaten.'],
  ['MEETING INVITE', 'Consumption sync (recurring, forever).'],
];
const ECHO_FOR = { ditch_haymaker: 'gristlemaw', siege_charge: 'baron_bastion', maestro_feint: 'maestro_volo', six_shot_fan: 'iron_matron', danger_close: 'general_tantrum', booster_stomp: 'rival_rocket' };
const ECHO_NAME = { gristlemaw: 'Meat Gristlemaw', baron_bastion: 'Meat Baron', maestro_volo: 'Meat Maestro', iron_matron: 'Meat Matron', general_tantrum: 'Meat General', rival_rocket: 'Meat Rocket' };
const ECHO_ERA = { gristlemaw: 0, baron_bastion: 1, maestro_volo: 2, iron_matron: 3, general_tantrum: 4, rival_rocket: 5 };

function drawSpam(ctx, sc) {
  const t = sc.time, w = 18 + this.label.length * 4.2, k = this.final ? 1.2 : 1, mine = this.team === 'player';
  ctx.save(); ctx.translate(0, -26); ctx.scale(k, k); ctx.rotate(Math.sin(t * 6 + this.id) * .12);
  ctx.fillStyle = mine ? '#7ff6ff' : this.final ? '#ffec5c' : '#fff4dc'; ctx.strokeStyle = BINK; ctx.lineWidth = 3;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-w / 2, -13, w, 26, 9); else ctx.rect(-w / 2, -13, w, 26); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-2, 22); ctx.lineTo(4, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = mine ? '#0a4a5a' : '#9a1ab8'; ctx.font = "900 11px Nunito, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(mine ? 'RETURN TO SENDER' : this.label, 0, 0);
  ctx.restore();
  ctx.globalAlpha = .4; ctx.fillStyle = mine ? '#7ff6ff' : C.goo; ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
}

// ------------------------------------------------------------------------------- Synapse Crowns
class Crown extends Synapse {
  constructor(scene, x, y, boss, i) {
    super(scene, x, y, { hpMult: 4, drones: 8 });
    this.boss = boss; this.slot = i; this.kind = 'synapse_crown'; this.name = 'Synapse Crown'; this.loot = null; this.maxPoise = this.poise = 80;
    this.anchorFn = () => { const b = this.boss, a = -Math.PI / 2 + (i - 1) * 1.05 + Math.sin(this.t * .5 + i) * .25; return { x: b.x + Math.cos(a) * 230, y: b.y + 110 + Math.sin(a) * -120 + 40 }; };
  }
  update(dt, scene) { if (this.boss.dead || this.boss.dying) { this.dead = true; return; } super.update(dt, scene); }
  onDeath(scene) { super.onDeath(scene); this.boss.crownDown?.(this); }
  draw(ctx, scene) {
    super.draw(ctx, scene);
    const z = this.z + Math.sin(this.t * 2) * 6; ctx.save(); ctx.translate(0, -z - 30);
    ctx.fillStyle = GOLD; ctx.strokeStyle = BINK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-14, -10); ctx.lineTo(-7, -4); ctx.lineTo(0, -14); ctx.lineTo(7, -4); ctx.lineTo(14, -10); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // mind-link to the throne
    if (!this.boss.dead) { ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(this.t * 5); ctx.strokeStyle = VIOLET; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.lineDashOffset = -this.t * 50; ctx.beginPath(); ctx.moveTo(0, -z - 10); ctx.lineTo(this.boss.x - this.x, this.boss.y - 160 - this.y); ctx.stroke(); ctx.restore(); }
  }
}

// ------------------------------------------------------------------------------- Meat Echoes
class MeatEcho extends Actor {
  constructor(boss, x, y, who) {
    super({ x, y, team: 'enemy', r: 30, maxHp: Math.round(boss.maxHp * .07), maxPoise: 70, poiseRegen: 18, speed: 115, mass: 6, knockResist: .6, kind: 'meat_echo', name: ECHO_NAME[who] || 'Meat Echo', bleed: 'goo', bleedColor: C.goo });
    this.boss = boss; this.who = who; this.era = ECHO_ERA[who] ?? 0; this.t = rand() * 9; this.cd = 1.5 + rand(); this.sig = 3 + rand() * 2; this.act = null; this.height = 90;
    this.tags.add('boss_minion'); this.bossOwner = boss; this.face = 0;
  }
  get target() { const p = this.scene?.player; return p && !p.dead ? p : null; }
  onBeforeHit(info, scene) {
    const p = scene.player, R6 = p?.r6;
    const era = info.era ?? info.projectile?.era ?? R6?.eraNow ?? HUB.eraOfWeapon?.(p?.weapon);
    if (info.owner === p || info.projectile?.owner === p || info.team === 'player') {
      if (era === this.era) { info.dmg = (info.dmg || 0) * 3; info.crit = true; info.poise = (info.poise || 10) * 2; if ((this.ptxt || 0) < scene.time) { this.ptxt = scene.time + .8; scene.floatText(this.x, this.y - 110, 'PERIOD-ACCURATE!', GOLD, 18, 1); } }
      else { info.dmg = (info.dmg || 0) * .55; if ((this.ptxt || 0) < scene.time) { this.ptxt = scene.time + 2.5; scene.floatText(this.x, this.y - 110, `anachronistic (needs ${['1066', '1300', '1520', '1850', '1960', '2050'][this.era]} violence)`, '#c8a0ff', 13, 1.2); } }
    }
    return null;
  }
  update(dt, scene) {
    this.scene = scene; this.tickActor(dt); this.t += dt;
    if (this.boss.dead || this.boss.dying) { this.die(scene, {}); return; }
    const p = this.target; if (!p || this.staggerT > 0) { this.act = null; return; }
    const d = dist(this.x, this.y, p.x, p.y), a = angleTo(this.x, this.y, p.x, p.y);
    if (this.act) { this.runAct(dt, scene, p); return; }
    this.face = a; this.cd -= dt; this.sig -= dt;
    if (this.sig <= 0) { this.sig = 5 + rand() * 2; this.startSig(scene, p); return; }
    if (d < 85 && this.cd <= 0) { this.act = { k: 'swing', t: 0, a }; this.telegraph = .55; this.telegraphColor = YELLOW; G.sfx('swing', { pitch: .6 }); return; }
    if (d > 70) this.moveToward(p.x, p.y, this.speed, dt, 5);
  }
  startSig(scene, p) {
    const b = this.boss, a = angleTo(this.x, this.y, p.x, p.y);
    if (this.who === 'gristlemaw' || this.who === 'general_tantrum') { this.act = { k: 'breath', t: 0, a }; this.telegraph = .8; this.telegraphColor = ORANGE; b.warnCone(this.x, this.y, a, 1.0, 190, .8); }
    else if (this.who === 'iron_matron' || this.who === 'baron_bastion') { const L = 320, ex = this.x + Math.cos(a) * L, ey = this.y + Math.sin(a) * L, e = b.inArena(ex, ey, 40); this.act = { k: 'charge', t: 0, a, sx: this.x, sy: this.y, ex: e.x, ey: e.y, set: new Set() }; this.telegraph = .7; this.telegraphColor = RED; b.warnLine(this.x, this.y, e.x, e.y, 40, .7, { red: true }); }
    else { const q = b.inArena(p.x, p.y, 40); this.act = { k: 'leap', t: 0, sx: this.x, sy: this.y, ex: q.x, ey: q.y }; this.telegraph = .6; this.telegraphColor = ORANGE; b.warnCircle(q.x, q.y, 90, 1.1); }
  }
  runAct(dt, sc, p) {
    const A = this.act; A.t += dt; const b = this.boss;
    const spec = o => ({ owner: this, team: 'enemy', dmg: b.D(o.dmg), poise: o.poise ?? 30, knock: o.knock ?? 300, kind: o.kind || 'blunt', hitSet: o.set || new Set(), unblockable: !!o.unblockable, unparryable: !!o.unblockable });
    if (A.k === 'swing') {
      if (A.t >= .55 && !A.done) { A.done = true; sc.hit({ ...spec({ dmg: 16 }), shape: 'arc', x: this.x, y: this.y, r: 95, angle: A.a, arc: 1.9 }); G.fx('slash', sc, this.x + Math.cos(A.a) * 40, this.y + Math.sin(A.a) * 40 - 20, { angle: A.a }); }
      if (A.t >= 1.1) { this.act = null; this.cd = 1.4 + rand(); }
    } else if (A.k === 'breath') {
      if (A.t >= .8 && A.t < 1.8) { if (!A.tick || A.t - A.tick > .2) { A.tick = A.t; sc.hit({ ...spec({ dmg: 9, kind: 'fire', poise: 8, knock: 120, unblockable: true }), shape: 'arc', x: this.x, y: this.y, r: 190, angle: A.a, arc: 1.0 }); } for (let i = 0; i < 3; i++) { const aa = A.a + (rand() - .5) * .9, s = 200 + rand() * 200; sc.particles.push({ draw: puffDraw, x: this.x + Math.cos(A.a) * 30, y: this.y - 20 + Math.sin(A.a) * 30, vx: Math.cos(aa) * s, vy: Math.sin(aa) * s, life: .45, max: .45, size: 10 + rand() * 10, color: rand() < .5 ? '#c05aff' : '#ff7ad0', drag: 2, grow: 1 }); } }
      if (A.t >= 2.2) this.act = null;
    } else if (A.k === 'charge') {
      if (A.t >= .7 && A.t < 1.05) { const k = (A.t - .7) / .35; this.x = lerp(A.sx, A.ex, k); this.y = lerp(A.sy, A.ey, k); this.vx = this.vy = 0; sc.hit({ ...spec({ dmg: 22, knock: 520, set: A.set, unblockable: true, poise: 60 }), shape: 'circle', x: this.x, y: this.y, r: 44 }); if (rand() < .5) G.fx('dust', sc, this.x, this.y, {}); }
      if (A.t >= 1.6) { this.act = null; this.staggerT = .6; }
    } else if (A.k === 'leap') {
      const k = clamp((A.t - .3) / .7, 0, 1); this.x = lerp(A.sx, A.ex, k); this.y = lerp(A.sy, A.ey, k); this.z = Math.sin(k * Math.PI) * 160; this.vx = this.vy = 0;
      if (k >= 1 && !A.done) { A.done = true; this.z = 0; sc.hit({ ...spec({ dmg: 20, knock: 480, poise: 50 }), shape: 'circle', x: this.x, y: this.y, r: 90 }); G.fx('shockwave', sc, this.x, this.y, { r: 110 }); sc.shake(8, .3); }
      if (A.t >= 1.5) this.act = null;
    }
  }
  onDeath(sc) {
    sc.floatText(this.x, this.y - 90, 'FILE CORRUPTED', '#ff9aa8', 18, 1.4); this.boss.boom(this.x, this.y - 30, 60, C.goo);
    this.boss.echoDown?.(this);
  }
  draw(ctx, sc) {
    const t = this.t, s = Math.cos(this.face) < 0 ? -1 : 1, bob = Math.sin(t * 4) * 3;
    ctx.save(); ctx.translate(0, -(this.z || 0) + bob);
    if (this.telegraph > 0) { ctx.globalAlpha = .5 + Math.sin(t * 30) * .3; ctx.strokeStyle = this.telegraphColor; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, -40, 60, 60, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
    ctx.save(); ctx.scale(s, 1); try { bossIcon(ctx, this.who, 0, -50, .62, t); } catch (e) {} ctx.restore();
    // meat overlay: purple goo glaze, extra eyes, drips
    ctx.globalAlpha = this.flash > 0 ? .85 : .42; ctx.fillStyle = this.flash > 0 ? '#ffffff' : C.goo; ctx.beginPath(); ctx.ellipse(0, -48, 52, 46, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const x = -30 + i * 20, L = 10 + Math.sin(t * 2 + i) * 6 + 8; ctx.strokeStyle = C.goo; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, -10); ctx.lineTo(x, -10 + L); ctx.stroke(); }
    for (const [ex, ey, er] of [[-18, -80, 7], [16, -86, 5], [28, -60, 4]]) { ctx.fillStyle = '#ffe86a'; ctx.strokeStyle = BINK; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey, er, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = BINK; ctx.beginPath(); ctx.arc(ex + Math.cos(this.face) * er * .4, ey, er * .45, 0, TAU); ctx.fill(); }
    if (this.staggerT > 0) { ctx.fillStyle = GOLD; for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, -110 + Math.sin(a) * 6, 4, 0, TAU); ctx.fill(); } }
    ctx.restore();
    // era tag + hp
    const k = this.hp / this.maxHp; ctx.fillStyle = BINK; ctx.fillRect(-34, -122, 68, 8); ctx.fillStyle = C.vein; ctx.fillRect(-32, -120, 64 * k, 4);
    ctx.font = "900 12px Nunito, sans-serif"; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = BINK; const tag = `WEAK: ${['1066', '1300', '1520', '1850', '1960', '2050'][this.era]}`; ctx.strokeText(tag, 0, -128); ctx.fillStyle = GOLD; ctx.fillText(tag, 0, -128);
  }
}

// ------------------------------------------------------------------------------- the Overmind
class Overmind7 extends BaseOM {
  constructor(scene, x, y, opts = {}) {
    super(scene, x, y, opts);
    const def = DEF; this.def = def; this.kind = def.id; this.name = def.name; this.title = def.title;
    this.maxHp = this.hp = Math.round(def.hp * 8 * (opts.hpMult || 1) * (G.state?.settings7?.courtesy ? .75 : 1));
    this.maxPoise = this.poise = def.poise; this.phases = def.phases; this.lines = def.lines; this.resist = { ...def.resist };
    this.shielded = false; this.nodes = []; this.crowns = []; this.echoes = []; this.popups = []; this.popupT = 0; this.mouthT = 0;
    this.finalStarted = false; this.finalDone = false; this.finalLock = false; this.finalAccepted = 0; this.finalReturned = 0; this.choiceMade = false; this.choosing = false;
    this.spikeT = 0; this.shrinkR = 0; this.migraine = false; this.stats = { parried: 0, popupsClosed: 0, popupsFailed: 0 };
  }
  onAdd(scene) {
    Boss.prototype.onAdd.call(this, scene);
    this.x = this.home.x; this.y = this.home.y - Math.min(this.arenaRY * .4, 160);
    HUB.overmind = { boss: this, threat: (sc, p) => this.threat(sc, p) };
    S7().fightStart = G.state.stats.playTime; S7().omAttempts = (S7().omAttempts || 0) + 1;
  }
  threat(sc, p) {
    if (this.dead || this.scene !== sc) return false;
    for (const d of sc.decals) if (d.shape && d.max && d.life < .3 && d.life > 0) {
      if (d.shape === 'circle' && dist(d.x, d.y, p.x, p.y) < d.r + p.r) return true;
      if (d.shape === 'line') { const L = d.dx * d.dx + d.dy * d.dy || 1, k = clamp(((p.x - d.x) * d.dx + (p.y - d.y) * d.dy) / L, 0, 1); if (dist(p.x, p.y, d.x + d.dx * k, d.y + d.dy * k) < d.w + p.r) return true; }
    }
    return false;
  }
  // --------------------------------------------------------------- damage rules
  onBeforeHit(info, scene) {
    if (this.choosing) return { hit: false, immune: true };
    const pr = info.projectile;
    if (pr?.spamBubble && pr.team === 'player') { // returned to sender
      this.stats.parried++; info.dmg = Math.max(info.dmg || 0, this.maxHp * (pr.final ? .012 : .02)); info.crit = true; info.poise = 80;
      scene.floatText(this.x, this.y - 200, pr.final ? REPLY[Math.min(REPLY.length - 1, this.finalReturned)] : 'RETURN TO SENDER', '#7ff6ff', pr.final ? 30 : 20, 1.2);
      if (pr.final) { this.finalReturned++; HUB.quip?.(scene, scene.player, REPLY[Math.min(REPLY.length - 1, this.finalReturned - 1)], { cd: 0, color: '#7ff6ff' }); }
      G.hitstop(.08); return null;
    }
    if (this.finalLock) { if (rand() < .3) scene.floatText(this.x, this.y - 180, 'BROADCASTING. PLEASE HOLD.', '#c8a0ff', 16); return { hit: false, blocked: true, immune: true }; }
    let k = 1;
    if (this.phase === 1 && this.crowns.some(c => !c.dead)) { k *= .2; if (rand() < .2) scene.floatText(this.x, this.y - 180, 'SHARED MIND: KILL THE CROWNS', '#c8a0ff', 15); }
    if (this.phase === 2 && this.echoes.some(e => !e.dead)) { k *= .15; if (rand() < .2) scene.floatText(this.x, this.y - 180, 'ARCHIVE PROTECTED: DELETE THE ECHOES', '#c8a0ff', 15); }
    if (this.mouthT > 0) { k *= 2.5; info.crit = true; }
    info.dmg = (info.dmg || 0) * k; if (k < 1) info.poise = (info.poise || 0) * k;
    return null;
  }
  onHurt(info, scene, dmg, staggered) {
    super.onHurt(info, scene, dmg, staggered);
    if (this.pendingPhase) { const th = this.phases[this.phase - 1]; if (typeof th === 'number') this.hp = Math.max(this.hp, Math.round(this.maxHp * th) - 1); }
    if (this.phase === 3 && !this.finalDone && (this.finalStarted || this.wantFinal)) this.hp = Math.max(this.hp, Math.round(this.maxHp * (this.finalLock ? .005 : .08)));
    if (this.phase === 3 && !this.finalDone && !this.finalStarted && this.hp / this.maxHp <= .08) { this.hp = Math.max(this.hp, Math.round(this.maxHp * .08)); this.wantFinal = true; }
  }
  die(scene, info) {
    if (this.dying || this.dead || this.choiceMade) return super.die(scene, info);
    this.hp = 1; if (!this.choosing) this.askChoice(scene);
  }
  crownDown() {
    if (this.phase !== 1 || this.dying || this.pendingPhase || this.transit) return;
    const left = this.crowns.filter(c => !c.dead).length;
    if (left) { this.say(`Crown offline. ${left} remaining. This will be reflected in your review.`, 2.4); return; }
    this.say('My... crowns... I have a migraine. A HIVE-WIDE migraine.', 2.6);
    this.abort(); this.exhaust(4.5); this.recrownT = 26;
  }
  echoDown() {
    if (this.phase !== 2 || this.dying || this.pendingPhase || this.transit) { if (this.phase === 2 && !this.echoes.some(e => !e.dead)) this.migraine = true; return; }
    const left = this.echoes.filter(e => !e.dead).length;
    if (left) { this.say(left === 2 ? 'That file was ARCHIVED for a reason.' : 'One left. I will restore from backup. I have no backup.', 2.4); return; }
    this.migraine = true; this.abort(); this.exhaust(4, 'FILE... CORRUPTED... please hold...');
  }
  spawnCrowns() {
    const sc = this.scene; this.crowns = [];
    for (let i = 0; i < 3; i++) { const c = new Crown(sc, this.x + (i - 1) * 200, this.y + 140, this, i); c.bossOwner = this; c.tags.add('boss_minion'); sc.add(c); this.crowns.push(c); G.fx('poof', sc, c.x, c.y, { size: 30, color: VIOLET }); }
  }
  // --------------------------------------------------------------- passive
  passive(dt, sc) {
    BaseOM.prototype.passive?.call(this, dt, sc);
    if (this.dying) { this.popups.length = 0; return; }
    if (this.pendingPhase && this.staggerT > 0) { this.staggerT = 0; this.riposteT = 0; }
    if (this.transit && !this.co) this.transit = false;
    if (this.invuln > 50 && !this.co && !this.choosing && !this.pendingPhase) { this.invuln = 0; this.noStagger = false; }
    if (this.mouthT > 0) this.mouthT -= dt;
    if (this.spikeT > 0) this.spikeT -= dt;
    this.shielded = this.phase === 1 && this.crowns.some(c => !c.dead) && !this.dying;
    // crowns regrow in act I
    if (this.phase === 1 && this.recrownT > 0) { this.recrownT -= dt; if (this.recrownT <= 0 && !this.co) { this.say('Crowns restored from the cloud. The cloud is also me.', 2.4); this.spawnCrowns(); } }
    // psychic spam pop-ups (closed with interact)
    if (this.popups.length) {
      if (input.pressed('interact')) { input.consume('interact'); const pp = this.popups.pop(); this.stats.popupsClosed++; S7().spamRead = (S7().spamRead || 0) + 1; G.sfx('ui_click'); sc.floatText(sc.player.x, sc.player.y - 70, 'MARKED AS READ', '#7ff6ff', 14, .7); if (!this.popups.length) { this.say('You... unsubscribed from ALL of them?', 2.2); this.abort(); this.exhaust(2.6); } }
      else { this.popupT -= dt; if (this.popupT <= 0) { const n = this.popups.length; this.popups.length = 0; this.stats.popupsFailed += n; const p = sc.player; if (p?.r6) { p.r6.shield = 0; HUB.addHeat?.(p, 15 * n); } sc.floatText(p.x, p.y - 80, `${n} POP-UPS LOADED: SHIELD CRASHED`, '#ff9aa8', 18, 1.4); G.sfx('crime_alarm', { pitch: 1.4 }); this.say('Thank you for your engagement!', 2); } }
    }
    // shrinking arena (act III)
    if (this.phase === 3 && this.shrinkR > 0) {
      this.shrinkR = Math.max(this.arenaR * .58, this.shrinkR - dt * 3);
      const p = sc.player; this.acidT = (this.acidT || 0) - dt;
      if (p && dist(p.x, p.y, this.home.x, this.home.y) > this.shrinkR && this.acidT <= 0) { this.acidT = .5; this.hitCircle(p.x, p.y, 6, 7, { unblockable: true, kind: 'goo', knock: 0, poise: 0 }); const a = angleTo(p.x, p.y, this.home.x, this.home.y); p.vx += Math.cos(a) * 200; p.vy += Math.sin(a) * 200; }
    }
    if (this.wantFinal && !this.finalStarted && !this.pendingPhase) { this.wantFinal = false; this.finalStarted = true; this.abort(); this.staggerT = 0; this.riposteT = 0; this.recoverT = 0; this.run(this.finalBroadcast()); }
  }
  idle(dt) { return BaseOM.prototype.idle.call(this, dt); }
  // --------------------------------------------------------------- intro / phases
  *intro() {
    this.noStagger = true; this.invuln = 99; this.vis = { eyesShut: 1 };
    yield 1.0; this.vis = { eyeGlow: 1 }; G.sfx('roar'); this.scene.shake(10, 1);
    this.say(this.lines.intro[0], 3.2); yield 2.6;
    this.say('I have reviewed your history. All of it. 1066 onward. The crimes. The CC\'s.', 3); yield 2.6;
    this.spawnCrowns(); this.vis = {};
    this.say('Agenda: 1) You. 2) Lunch. Same item.', 2.4); yield 1.2;
    this.invuln = 0; this.noStagger = false;
    HUB.tide?.spawn(this.scene, this.x, this.y + 160, 12, { owner: -1, spread: 120 });
  }
  *onPhase(n) {
    this.transit = true;
    try { yield* this.onPhase7(n); } finally { this.transit = false; }
  }
  *onPhase7(n) {
    const sc = this.scene;
    for (const c of this.crowns) if (!c.dead) { c.loot = null; c.die(sc, {}); }
    this.popups.length = 0; this.mouthT = 0;
    if (n === 2) {
      this.vis = { eyeGlow: 1 }; this.say('Let me pull up your file.', 2.6); HUB.tide?.feralAll?.(6);
      yield 1.4;
      const slots = (S7().echoSlots || ['six_shot_fan', 'ditch_haymaker', 'booster_stomp']).slice(0, 3);
      const whos = slots.map(s => ECHO_FOR[s] || 'gristlemaw');
      this.echoes = [];
      whos.forEach((w, i) => { const q = this.inArena(this.home.x + (i - 1) * 220, this.home.y + 80, 70); const e = new MeatEcho(this, q.x, q.y, w); sc.add(e); this.echoes.push(e); this.boom(q.x, q.y - 30, 50, C.goo); });
      this.say(`Exhibit A: ${ECHO_NAME[whos[0]]}. Exhibit B: you, crying. Same file.`, 3);
      G.toast?.('Meat Echoes are weak to violence from their own era. Hold Block + Attack/Heavy/Dodge for Era Echoes.', 4200);
      this.pushWave(240, 500); yield 1.6; this.vis = {};
    } else {
      yield* BaseOM.prototype.onPhase.call(this, 3);
      this.shrinkR = this.arenaR; this.maxPoise = this.poise = 140;
      G.toast?.('ARENA COLLAPSING. Stay in the light. Vent answers a Reactor Spike.', 3600);
    }
  }
  // --------------------------------------------------------------- ACT I moves
  *m_psy_lance() {
    const n = this.phase >= 2 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const p = this.target; if (!p) break;
      const sx = this.x, sy = this.y - 10, a = angleTo(sx, sy, p.x, p.y), L = 900, ex = sx + Math.cos(a) * L, ey = sy + Math.sin(a) * L;
      this.teleRed(.85, 'beam'); this.vis = { eyeGlow: 1 }; this.warnLine(sx, sy, ex, ey, 30, .85, { red: true }); yield .85;
      this.beam = a; G.sfx('laser', { pitch: .5 }); this.scene.shake(8, .3);
      this.hitLine(sx, sy, ex, ey, 30, 26, { kind: 'plasma', unblockable: true, knock: 420, poise: 60 });
      HUB.tide?.hit?.({ shape: 'line', x: sx, y: sy, x2: ex, y2: ey, w: 30, dmg: 999, team: 'enemy' }, this.scene, { anyTeam: true });
      yield .35; this.beam = null; yield .25;
    }
    this.vis = {};
  }
  *m_tide_call() {
    this.tele(.7, 'roar'); this.vis = { mouth: 1 }; this.say(pick(['ALL HANDS. ALL MOUTHS.', 'Reply-all: EAT.', 'Calling an all-hive meeting.']), 2); yield .7;
    G.sfx('roar'); this.mouthT = 3.4; this.scene.floatText(this.x, this.y - 230, 'MOUTH OPEN: HIT IT!', GOLD, 22, 1.6);
    const alive = this.crowns.filter(c => !c.dead);
    yield { t: 3.2, each: (dt) => { if (rand() < dt * 6) { const c = alive.length ? alive[Math.floor(rand() * alive.length)] : null; HUB.tide?.spawn(this.scene, this.x + (rand() - .5) * 60, this.y + 50, 1, { owner: c && !c.dead ? c.idx : -1, spread: 30 }); } } };
    this.vis = {}; this.mouthT = 0; yield .4;
  }
  *m_spam_broadcast() {
    this.tele(.6, 'memo'); this.vis = { mouth: 1 }; this.say(pick(['You have (7) new opportunities!', 'Exclusive offer, just for you!', 'This message is NOT spam.']), 1.8); yield .6;
    const n = this.phase >= 2 ? 7 : 5;
    for (let i = 0; i < n; i++) {
      const a = this.angP() + (i - (n - 1) / 2) * .22;
      const pr = this.shoot({ angle: a, speed: 190, dmg: 12, kind: 'goo', r: 16, life: 5, deflectable: true, y: this.y - 20, color: C.goo, draw: drawSpam });
      pr.spamBubble = true; pr.label = OFFERS[Math.floor(rand() * OFFERS.length)]; pr.era = 6;
      yield .16;
    }
    this.vis = {}; yield .6;
  }
  *m_psychic_spam() {
    this.tele(.8, 'roar', VIOLET); this.vis = { eyeGlow: 1 }; this.say('I have taken the liberty of opening some tabs. In your mind.', 2.4); yield .8;
    const n = this.phase >= 2 ? 5 : 4; this.popups = [];
    for (let i = 0; i < n; i++) { const [t, b] = POPUPS[Math.floor(rand() * POPUPS.length)]; this.popups.push({ title: t, body: b, x: .12 + rand() * .5, y: .14 + rand() * .45, seed: rand(), born: G.time + i * .12 }); }
    this.popupT = 1.1 + n * .7; this.popupMax = this.popupT; G.sfx('ui_open', { pitch: .6 });
    this.vis = {}; yield 1.0;
  }
  // --------------------------------------------------------------- ACT III moves
  *m_fifth_hand() {
    this.say(pick(['Hands one through five: engage.', 'Let me give you a hand. Five, actually.']), 1.6);
    for (let i = 0; i < 3; i++) {
      const p = this.target; if (!p) break; const a = this.angP(), q = this.inArena(p.x - Math.cos(a) * 70, p.y - Math.sin(a) * 70, 40);
      yield { t: .25, each: (dt, k) => { this.x = lerp(this.x, q.x, .25); this.y = lerp(this.y, q.y, .25); this.vx = this.vy = 0; } };
      this.face = this.angP(); this.tele(.42, 'dash', YELLOW); yield .42;
      G.sfx('swing'); G.fx('slash', this.scene, this.x + Math.cos(this.face) * 50, this.y + Math.sin(this.face) * 50 - 30, { angle: this.face });
      this.hitArc(110, 1.8, 17, { kind: 'slash', knock: 260, poise: 30 }); yield .22;
    }
    this.teleRed(.75, 'nova'); this.warnCircle(this.x, this.y, 150, .75, { red: true }); yield .75;
    this.hitCircle(this.x, this.y, 150, 26, { kind: 'slash', unblockable: true, knock: 520, poise: 60 }); this.ring(this.x, this.y, 150, C.core, .4); G.sfx('swing', { pitch: .5 });
    this.exhaust(1.1);
  }
  *m_recall() {
    const p = this.target; if (!p) { yield .3; return; }
    this.tele(.35, 'charge', C.core); yield .35; G.fx('poof', this.scene, this.x, this.y, { size: 40, color: VIOLET });
    const back = (p.face ?? 0) + Math.PI, q = this.inArena(p.x + Math.cos(back) * 90, p.y + Math.sin(back) * 90, 40);
    this.x = q.x; this.y = q.y; this.vx = this.vy = 0; G.fx('poof', this.scene, this.x, this.y, { size: 40, color: VIOLET });
    this.say(pick(['Recalling.', 'Behind you. Per my last broadcast.']), 1.2);
    this.face = this.angP(); this.tele(.45, 'dash', YELLOW); yield .45;
    this.hitArc(120, 2.2, 20, { kind: 'slash', knock: 360, poise: 40 }); G.sfx('swing'); yield .5;
  }
  *m_reactor_spike() {
    const p = this.target; if (!p) return;
    this.teleRed(.9, 'charge'); this.say('Your reactor called. It\'s lonely.', 2); yield .9;
    HUB.addHeat?.(p, 40); this.spikeT = 2.6; G.sfx('crime_alarm', { pitch: 1.8 });
    this.scene.floatText(p.x, p.y - 80, 'REACTOR SPIKE! VENT (R) AT 50+ HEAT TO COUNTER', '#ffb0a0', 16, 2);
    yield { t: 2.6, until: () => this.spikeT <= 0 };
  }
  *m_broodburst() {
    const p = this.target; if (!p) return;
    this.tele(.8, 'roar'); this.vis = { mouth: 1 }; this.say('Mandatory team-building.', 1.6); yield .8;
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = this.inArena(p.x + Math.cos(a) * 250, p.y + Math.sin(a) * 250, 30); HUB.tide?.spawn(this.scene, q.x, q.y, 1, { spread: 4 }); G.fx('goo', this.scene, q.x, q.y - 10, { n: 4, color: C.goo }); }
    this.vis = {}; yield .8;
  }
  *m_cascade() {
    this.tele(.5, 'charge', C.core); this.say('Cascading this to the whole team.', 1.6); yield .5;
    const p = this.target; if (!p) return; const base = this.angP() + Math.PI / 2, nx = Math.cos(base), ny = Math.sin(base), dx = -ny, dy = nx;
    for (let i = -3; i <= 3; i++) {
      const cx = p.x + nx * i * 70, cy = p.y + ny * i * 70, L = 520;
      this.warnLine(cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L, 24, .7, { red: false });
      const set = new Set(); this.later(.7, () => { if (this.dying) return; this.hitLine(cx - dx * L, cy - dy * L, cx + dx * L, cy + dy * L, 24, 15, { kind: 'plasma', set, knock: 200 }); this.ring(cx, cy, 30, C.core, .3); });
      yield .14;
    }
    yield .9;
  }
  *m_seize() {
    const p = this.target; if (!p) return; const a = this.angP(), L = 380, e = this.inArena(this.x + Math.cos(a) * L, this.y + Math.sin(a) * L, 40);
    this.teleRed(.7, 'dash'); this.warnLine(this.x, this.y, e.x, e.y, 50, .7, { red: true }); this.say('SEIZE.', 1); yield .7;
    const sx = this.x, sy = this.y, set = new Set(); let caught = false;
    yield { t: .25, each: (dt, k) => { this.x = lerp(sx, e.x, k); this.y = lerp(sy, e.y, k); this.vx = this.vy = 0; const r = this.hitCircle(this.x, this.y, 50, 28, { set, unblockable: true, kind: 'goo', knock: 100, poise: 80 }); if (r.some(h => h.target === p && h.res?.hit !== false)) caught = true; } };
    if (caught && !p.dead) { this.say('Gotcha. Let\'s sync.', 1.4); HUB.addHeat?.(p, 20); for (let i = 0; i < 4; i++) HUB.tide?.spawn(this.scene, p.x, p.y, 1, { spread: 20 }); }
    this.exhaust(1.2);
  }
  // --------------------------------------------------------------- FINAL BROADCAST
  *finalBroadcast() {
    this.noStagger = true; this.finalLock = true; this.timers.length = 0; this.popups.length = 0;
    for (const d of this.scene.decals) if (d.shape) d.life = Math.min(d.life, .05);
    this.say('FINAL BROADCAST. ONE LAST OFFER. SEVEN, ACTUALLY.', 3); G.sfx('roar'); this.scene.shake(14, .8);
    const h = this.inArena(this.home.x, this.home.y - 60, 60);
    yield { t: 1.2, each: () => { this.x = lerp(this.x, h.x, .06); this.y = lerp(this.y, h.y, .06); this.vx = this.vy = 0; } };
    G.toast?.('Parry (tap Block as it lands) every offer back. Or accept them. Your call.', 3600);
    for (let i = 0; i < FINAL.length; i++) {
      this.tele(.55, 'charge', YELLOW); yield .55;
      const pr = this.shoot({ angle: this.angP(), speed: 230, dmg: 10, kind: 'goo', r: 18, life: 6, deflectable: true, y: this.y - 20, color: '#ffec5c', draw: drawSpam,
        onHit: (sc, tgt, res) => { if (tgt === sc.player && res?.hit !== false && !res?.parried) { this.finalAccepted++; sc.floatText(tgt.x, tgt.y - 80, `OFFER ACCEPTED (${this.finalAccepted})`, '#ff9aa8', 18, 1.3); } } });
      pr.spamBubble = true; pr.final = true; pr.label = FINAL[i]; pr.era = 6;
      yield 1.05;
    }
    yield 1.6;
    this.finalLock = false; this.finalDone = true; this.hp = 1; this.noStagger = false;
    this.say('...fine. Fine! WHAT DO YOU WANT, THEN?', 6); G.sfx('stagger');
    this.exhaust(30);
  }
  askChoice(scene) {
    this.choosing = true; this.abort(); this.invuln = 99; this.timers.length = 0; HUB.tide?.feralAll?.(20);
    const st = S7(), crew = G.state.crew?.zix?.recruited, dec = !!G.state.tech?.g7_t_spam_decryptor, read = st.spamRead || 0;
    const canUnsub = crew && dec && read >= 20, canMgmt = this.finalAccepted >= 3 || (st.offersYes || 0) >= 3;
    const choices = [
      { text: '"Nothing. Ticket closed."', tag: 'END', action: () => this.resolveChoice('closed') },
      canUnsub ? { text: '"Unsubscribe. All of you. Every list. Forever." (Zix holds the decoder ring.)', tag: 'TRUE END', action: () => this.resolveChoice('unsubscribe') }
        : { text: `"Unsubscribe me." [Requires: Zix in crew${crew ? ' ✓' : ''}, Spam Decryptor tech${dec ? ' ✓' : ''}, 20 spam decoded (${Math.min(read, 20)}/20)]`, tag: 'LOCKED', action: () => this.resolveChoice('closed', true) },
    ];
    if (canMgmt) choices.push({ text: '"...What\'s the salary?"', tag: 'NEW MANAGEMENT', action: () => this.resolveChoice('new_management') });
    const lines = [
      { who: 'overmind', text: 'You have deleted my crowns. You corrupted my archive. You returned my broadcasts UNOPENED.' },
      { who: 'overmind', text: 'Every species I ever ate wanted SOMETHING. Planets. Revenge. A refund.' },
      { who: 'overmind', text: 'So. Final question. Survey closes in thirty seconds. WHAT DO YOU WANT, THEN?' },
    ];
    const finish = () => { if (!this.choiceMade) this.resolveChoice('closed'); };
    try { R.screens.dialogue.open({ speaker: 'overmind', lines, choices }).then(finish, finish); } catch (e) { console.error(e); finish(); }
  }
  resolveChoice(kind, locked) {
    if (this.choiceMade) return; this.choiceMade = true; this.choosing = false; this.invuln = 0;
    const st = S7(); st.ending = kind; G.flag('g7_end_' + kind, true);
    st.fight = { ...this.stats, accepted: this.finalAccepted, returned: this.finalReturned, time: Math.round(G.state.stats.playTime - (st.fightStart || G.state.stats.playTime)) };
    const sc = this.scene;
    try { HUB.tide?.shed?.(sc, 99); HUB.tide?.killIn?.(sc, this.x, this.y, 4000); } catch (e) { console.error(e); }
    const say = { closed: locked ? 'Hugh: I don\'t have the paperwork for that. Ticket closed.' : 'Hugh: Nothing. Ticket closed. Have a lovely day.', unsubscribe: 'Hugh: Zix? Decoder ring, please. ...Unsubscribe. ALL.', new_management: 'Hugh: Does it come with dental?' }[kind];
    if (sc?.player) HUB.quip?.(sc, sc.player, say.replace(/^Hugh: /, ''), { cd: 0, color: '#7ff6ff' });
    this.hp = 0; Boss.prototype.die.call(this, sc, {});
  }
  *deathSeq() {
    const k = S7().ending;
    this.lines.death = k === 'unsubscribe' ? ['You have been... unsubscribed... from... everything...'] : k === 'new_management' ? ['Welcome... to the team... your badge is... in the mail...'] : ['This... was not... in the forecast...'];
    yield* BaseOM.prototype.deathSeq.call(this);
  }
  drawBoss(ctx, t, scene) {
    if (this.mouthT > 0) this.vis = { ...(this.vis || {}), mouth: 1 };
    BaseOM.prototype.drawBoss.call(this, ctx, t, scene);
  }
}

R.bosses.swarm_overmind = (scene, x, y, opts = {}) => (isA6() || !BASE_FACTORY) ? new Overmind7(scene, x, y, opts) : BASE_FACTORY(scene, x, y, opts);
HUB.Overmind7 = Overmind7;

// screen layer: psychic spam pop-ups + final broadcast caption
HUB.screenLayers = HUB.screenLayers || [];
HUB.screenLayers.push((ctx, scene, W, H) => {
  const b = scene.boss; if (!(b instanceof Overmind7)) return;
  if (b.popups.length) {
    const k = clamp(b.popupT / (b.popupMax || 1), 0, 1);
    b.popups.forEach((pp, i) => {
      if (G.time < pp.born) return;
      const x = pp.x * W, y = pp.y * H, w = Math.min(360, W * .32), h = 140, top = i === b.popups.length - 1;
      ctx.save(); ctx.translate(x, y); const s = Math.min(1, (G.time - pp.born) * 8); ctx.scale(s, s);
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(6, 6, w, h);
      ctx.fillStyle = '#f4ecff'; ctx.strokeStyle = BINK; ctx.lineWidth = 4; ctx.fillRect(0, 0, w, h); ctx.strokeRect(0, 0, w, h);
      ctx.fillStyle = top ? '#9a1ab8' : '#6a4a8a'; ctx.fillRect(0, 0, w, 30); ctx.strokeRect(0, 0, w, 30);
      ctx.fillStyle = '#fff'; ctx.font = "900 15px Nunito, sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(pp.title, 10, 15);
      ctx.fillStyle = '#e0364c'; ctx.fillRect(w - 28, 5, 22, 20); ctx.fillStyle = '#fff'; ctx.fillText('X', w - 22, 15);
      ctx.fillStyle = BINK; ctx.font = "700 14px Nunito, sans-serif"; const words = pp.body.split(' '); let ln = '', yy = 52; for (const wd of words) { if (ctx.measureText(ln + wd).width > w - 20) { ctx.fillText(ln, 10, yy); ln = ''; yy += 18; } ln += wd + ' '; } ctx.fillText(ln, 10, yy);
      ctx.fillStyle = '#d8c8f0'; ctx.fillRect(10, h - 26, w - 20, 12); ctx.fillStyle = '#c05aff'; ctx.fillRect(10, h - 26, (w - 20) * (1 - k), 12); ctx.strokeStyle = BINK; ctx.lineWidth = 2; ctx.strokeRect(10, h - 26, w - 20, 12);
      if (top) { ctx.fillStyle = '#ffc53d'; ctx.font = "900 13px Nunito, sans-serif"; ctx.textAlign = 'right'; ctx.fillText('[F] MARK AS READ', w - 10, h - 34); }
      ctx.restore();
    });
    ctx.save(); ctx.font = "900 22px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.fillStyle = '#ffc53d'; ctx.strokeStyle = BINK; ctx.lineWidth = 5; const msg = `PSYCHIC SPAM: PRESS F x${b.popups.length} BEFORE IT LOADS`; ctx.strokeText(msg, W / 2, H - 120); ctx.fillText(msg, W / 2, H - 120); ctx.restore();
  }
  if (b.finalLock) {
    ctx.save(); ctx.font = "900 26px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = BINK; ctx.fillStyle = '#ffec5c';
    const msg = `FINAL BROADCAST   returned ${b.finalReturned} · accepted ${b.finalAccepted}`; ctx.strokeText(msg, W / 2, 120); ctx.fillText(msg, W / 2, 120); ctx.restore();
  }
  if (b.spikeT > 0) { ctx.save(); ctx.globalAlpha = .25 + .15 * Math.sin(G.time * 20); ctx.fillStyle = '#ff3a2a'; ctx.fillRect(0, 0, W, 8); ctx.fillRect(0, H - 8, W, 8); ctx.restore(); }
});

// vent answers the Reactor Spike
bus.on('a6:vent', ({ p, heat, scene }) => {
  const b = scene?.boss; if (!(b instanceof Overmind7) || b.spikeT <= 0) return;
  if (heat >= 50) { b.spikeT = 0; b.abort(); b.exhaust(3, 'You vented... ON me? That is a hostile work environment.'); scene.floatText(b.x, b.y - 120, 'SPIKE RETURNED!', '#ffb0a0', 24, 1.4); b.takeHit({ dmg: b.maxHp * .025, kind: 'fire', owner: p, crit: true, poise: 200 }, scene); }
});
// the arena-collapse ring
R.systems.push({
  id: 'a6_overmind_arena',
  drawGround(ctx, scene) {
    const b = scene.boss; if (!(b instanceof Overmind7) || !(b.shrinkR > 0) || b.dead) return;
    ctx.save(); ctx.strokeStyle = 'rgba(157,255,58,.7)'; ctx.lineWidth = 6; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -scene.time * 30;
    ctx.beginPath(); ctx.ellipse(b.home.x, b.home.y, b.shrinkR, b.shrinkR, 0, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,40,.18)'; ctx.beginPath(); ctx.rect(b.home.x - 1200, b.home.y - 1200, 2400, 2400); ctx.ellipse(b.home.x, b.home.y, b.shrinkR, b.shrinkR, 0, 0, TAU, true); ctx.fill('evenodd'); ctx.restore();
  },
});
