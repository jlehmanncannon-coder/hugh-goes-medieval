// Age 3 enemies, upgraded to the combat spec:
// - constable: blue (interruptible) whistle: any hit during the puff chokes it ("PHWEEE-urk"); arrest grab confiscates rounds.
// - gunslinger: HAT ETIQUETTE (hat rises before every shot; shoot it off and he must go fetch it, Indecent x1.3 dmg),
//   counted six-shot cylinder with a dry "ting" and a long showy reload.
// - steam_brute: back boiler takes x2, Brute Pressure meter -> overload stagger; explodes on death if pressurised;
//   charges into iron add pressure; Back Vent if you loiter behind him.
// - urchin_gang: pickpockets steal AMMO; "Offer a Shilling" makes the whole gang scramble.
// New variants: sergeant, twin_iron, bank_guard, brass_hat, hammer_zealot, pit_bruiser, smelter, wire_touched, Brother Mallet (mini-boss).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Projectile } from '../../core/projectile.js';
import { DEFS, defineEnemy, goldFor, fireProj, Hazard, Enemy } from '../../enemies/ai.js';
import { W } from '../../enemies/common.js';
import * as D from '../../enemies/draw.js';
import { addHeat } from '../../econ/systems.js';
import { clamp, dist, dist2, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { isA3, hughSay, tutorial, INK, GOLD, RED, PAPER, BRASS, text, topHat, ellipse, rrect, steamPuff, onA3, pick } from './util3.js';
import { SteamCloud } from './kettle.js';
import { ironAt } from './ricochet.js';

const BLUE = '#4aa8ff', WHITE = '#f4f4ff';
const chainFn = (obj, key, fn) => { const prev = obj[key]; obj[key] = function (...a) { const r = prev?.apply(this, a); const r2 = fn.apply(this, a); return r2 ?? r; }; };

// ================================================================ CONSTABLE
const con = DEFS.constable;
if (con) {
  con.stats.hp = 70; con.stats.poise = 35; con.stats.speed = 120;
  const wh = con.attacks.find(a => a.id === 'whistle');
  if (wh) {
    wh.windup = [.8, .8]; wh.color = BLUE; wh.weight = 40; wh.cd = 6;
    wh.cond = (e, s) => (e.a3wh || 0) < 2 && !e.a3choked && !s.entities.some(o => o !== e && o.kind === 'constable' && o.atk?.a.id === 'whistle');
    const beginOrig = wh.begin; wh.begin = (e, s, A) => { e.a3wh = (e.a3wh || 0) + 1; beginOrig(e, s, A); e.whistled = false; if (isA3()) addHeat(3, 'whistle'); };
    wh.wind = (e, s) => { e.bark('whistlewind', 1, true); };
  }
  const col = con.attacks.find(a => a.id === 'collar');
  if (col) col.onHit = (e, s, t) => {
    if (t !== s.player || !isA3()) return; const sp = G.state.player; const n = Math.min(5, sp.ammo.rounds || 0);
    if (n > 0) { sp.ammo.rounds -= n; s.floatText(t.x, t.y - 60, `-${n} rounds ("evidence")`, '#9ad8ff', 15, 1.4); e.bark('evidence', 1, true); }
  };
  con.barks.whistlewind = ['*inhales*', 'Phwee-', '*puffs cheeks*'];
  con.barks.evidence = ['These are evidence now.', 'Confiscated! For the evidence locker!'];
  con.barks.alert.push("Oi! You can't park that android there!", "'Ello 'ello 'ello!");
  chainFn(con, 'onHurt', function (e, s, info, dmg) {
    if (e.atk?.a.id === 'whistle' && e.atk.phase === 'windup') {
      e.cancelAttack(); e.stagger(1.0); e.riposteT = 1; e.a3choked = true; G.sfx('whistle', { pitch: .4, vol: .5 });
      s.floatText(e.x, e.y - e.headH - 12, 'PHWEEE-urk!', '#9ad8ff', 18, 1.3);
      if (info.owner?.team === 'player') hughSay(pick(['Whistle interrupted. Please hold.', 'Sorry, the line is busy.', 'Let\'s keep this between us.']), 10, 'choke');
      tutorial('whistle', 'BLUE glow = interruptible. Hit a constable while he puffs up to choke his whistle (no backup, no heat).', 5200);
    }
  });
}
// Sergeant: tougher constable with a bullseye lantern
defineEnemy({ ...con, id: 'a3_sergeant', name: 'Sergeant', stats: { ...con.stats, hp: 110, poise: 45 }, tags: ['guard', 'lawful'],
  attacks: con.attacks.map(a => ({ ...a })), barks: { ...con.barks, alert: ['By the book, lads! Page one: GET HIM.', 'Sergeant on scene. Everyone behave. Especially the robot.'] },
  draw(ctx, e, t, P) { con.draw(ctx, e, t, P); if (!e.a3lampBroken) { const s = P.flip ? -1 : 1; D.rrect(ctx, -14, -38, 10, 12, 3, '#ffd27a'); } } });

// ================================================================ GUNSLINGER (+ hat etiquette)
const gs = DEFS.gunslinger;
const HATS = { gunslinger: '#6a4a2a', a3_twin_iron: '#2a2230', a3_bank_guard: '#2a3a6a', a3_brass_hat: '#5a4a3a' };
function hatPoint(e) { const lift = e.a3hatUp ? 8 : 0; return { x: e.x, y: e.y - e.headH * .92 - lift }; }
function gunDraw(base) {
  return function (ctx, e, t, P) {
    const color = HATS[e.kind] || '#6a4a2a', glint = e.a3hatUp && Math.sin(t * 30) > 0;
    const L = {
      skin: '#e0a878', body: base.body || '#a06a3a', body2: base.body2 || '#7a4a24', legs: '#4a4a5a', boots: '#5a3a24', rest: .7,
      weapon: (c, P) => { if (P.pose === 'reload') c.rotate(t * 14); (base.weapon || W.revolver)(c, P); },
      back: (c, P, w, h) => D.poly(c, [-w / 2 - 1, -h + 3, -w / 2 - 6 - P.walk * 2, 0, w / 2 - 2, 0], base.coat || '#8a5a30'),
      torso: (c, P, w, h) => { D.poly(c, [-w / 2 + 2, -h + 2, w / 2 - 2, -h + 2, 0, -h + 9], base.scarf || '#c03030'); D.bar(c, -w / 2, -5, w / 2, -5, '#3a2a1a', 3); D.circ(c, 0, -5, 2.5, '#ffc53d'); },
      face: (c, P, x, y, r) => { D.mustache(c, x + r * .45, y + r * .4, '#3a2418', .8); if (e.a3hatOff) { D.thin(c, x - r * .2, y - r * .2, x + r * .9, y + r * .3, '#e05a6a', 2); } },
      hat: e.a3hatOff ? (c, P, x, y, r) => { D.ell(c, x, y - r * .7, r * .9, r * .4, '#c8a070'); } : (c, P, x, y, r) => {
        const ly = e.a3hatUp ? -8 : 0;
        D.ell(c, x, y - r * .55 + ly, r * 1.9, r * .42, color); D.rrect(c, x - r * .75, y - r * 1.45 + ly, r * 1.5, r * 1, [r * .5, r * .5, 2, 2], color); D.bar(c, x - r * .75, y - r * .65 + ly, x + r * .75, y - r * .65 + ly, '#3a2a1a', 2.5);
        if (glint) D.glint(c, x + r * .6, y - r * .8 + ly, 7, '#fff');
      },
    };
    D.human(ctx, P, L);
    if (base.twin && !e.dead) { ctx.save(); ctx.translate(-8, -24); W.revolver(ctx, P); ctx.restore(); }
  };
}
function gunslingerAttacks(o = {}) {
  const dmg = o.dmg ?? 14, spd = o.speed ?? 820;
  const shotWind = (e) => { e.a3hatUp = true; };
  const shotEnd = (e) => { e.a3hatUp = false; };
  const ting = (e, s, A) => { if (e.mag === 0 && !A.data.ting) { A.data.ting = true; s.floatText(e.x, e.y - e.headH - 4, '*ting*', '#e0e0f0', 13, .9); G.sfx('empty', { pitch: 1.6 }); } };
  const list = [
    { id: 'shot', type: 'shoot', pose: 'aim', range: [60, 480], windup: [.55, .7], active: .1, recover: .35, cd: .9, shots: o.burst || 2, interval: .3, aimTrack: 5, glint: true,
      proj: { speed: spd, dmg, sfx: 'gunshot', poise: 10 }, wind: shotWind, after: shotEnd, end: shotEnd, cancel: shotEnd, tick: ting },
    { id: 'pistolwhip', pose: 'swing', reach: 42, arc: 1.6, range: [0, 46], windup: [.4, .6], active: .12, recover: .5, dmg: 10, kind: 'blunt', cd: 2, ammo: false },
  ];
  if (o.fan) list.push({ id: 'fan', type: 'shoot', pose: 'aim', range: [60, 360], windup: [.6, .6], active: .5, recover: .8, cd: 6, shots: 6, interval: .08, spread: .5, aimTrack: 2, color: '#ff9a3a', bark: 'fan', cond: e => e.hp < e.maxHp * .5, proj: { speed: spd * .9, dmg: dmg * .8 }, wind: shotWind, after: shotEnd, end: shotEnd, cancel: shotEnd, tick: ting });
  if (o.shotgun) list[0] = { id: 'shot', type: 'shoot', pose: 'aim', range: [40, 260], windup: [.8, .8], active: .1, recover: .6, cd: 1.6, shots: 1, pellets: 6, fan: .5, aimTrack: 4, proj: { speed: 700, dmg: dmg * .55, range: 300, sfx: 'gunshot_heavy', a3noBounce: true }, wind: shotWind, after: shotEnd, end: shotEnd, cancel: shotEnd, tick: ting };
  return list;
}
const gunBarks = { ...(gs?.barks || {}), alert: ['Draw, tin man!', 'Reach for the sky!', 'Fastest gun in the smog!', "This town ain't big enough. It's a city, actually."], reload: ['Hold that thought.', 'One moment. Six moments.', '*spins cylinder theatrically*'], hatoff: ["DON'T LOOK AT ME!", 'My HAT! Avert your eyes!', 'I am INDECENT!', 'Nobody saw that. NOBODY.'], hatback: ['...Where were we.', 'Decency restored.', 'Right. Now I\'m cross.'] };
if (gs) {
  gs.stats = { hp: 60, speed: 150, poise: 28, r: 14 }; gs.reload = 1.6; gs.mag = 6; gs.keep = [200, 340];
  gs.attacks = gunslingerAttacks().map((a, i) => ({ id: a.id || `gunslinger_${i}`, type: 'melee', range: [0, (a.reach || 50) + 10], ...a }));
  gs.barks = gunBarks; gs.draw = gunDraw({});
}
const variant = (id, name, o) => defineEnemy({ ...gs, id, name, age: 3, stats: { ...gs.stats, ...(o.stats || {}) }, mag: o.mag ?? 6, reload: o.reload ?? 1.6, attacks: gunslingerAttacks(o), barks: { ...gunBarks, ...(o.barks || {}) }, draw: gunDraw(o.look || {}), tags: o.tags || [], lootMult: o.lootMult || 1.2 });
variant('a3_twin_iron', 'Twin-Iron', { mag: 12, fan: true, stats: { hp: 85 }, look: { twin: true, body: '#3a3a4a', body2: '#2a2a3a', coat: '#2a2a34', scarf: '#d8d8e8' }, barks: { fan: ['Ah-ha.', 'Twelve reasons, tin man.'] } });
variant('a3_bank_guard', 'Bank Guard', { shotgun: true, dmg: 16, stats: { hp: 75, speed: 120 }, look: { body: '#2a3a6a', body2: '#1a2a4a', coat: '#2a3a6a', scarf: '#ffc53d', weapon: (c) => { D.bar(c, -6, 1, 4, 1, '#6a3a2a', 6); D.bar(c, 2, 0, 30, 0, '#3a3a48', 4); } }, tags: ['lawful'], barks: { alert: ['You need an account!', 'Halt! Bank hours are over!', 'Withdrawals at the counter ONLY!'] } });
variant('a3_brass_hat', 'Brass-Hat Detective', { dmg: 22, speed: 900, stats: { hp: 110, poise: 40 }, look: { body: '#6a5a4a', body2: '#4a3a2a', coat: '#7a6a5a', scarf: '#3a3a3a' }, tags: ['lawful'], barks: { alert: ['Elementary. You are under arrest.', 'The clues point to... you. Also the footprints.'] } });

// ---- the hat itself
class Hat extends Entity {
  constructor(owner, x, y, ang, color) { super({ x, y, r: 8, body: false, solid: false, autoMove: false, layer: 1, shadow: true }); this.owner = owner; this.color = color; this.z = owner.headH; this.vz = 260; this.vx = Math.cos(ang) * 150; this.vy = Math.sin(ang) * 110; this.spin = (rand() - .5) * 20; this.rot = 0; this.skits = 0; this.tags.add('a3_hat'); this.landed = false; }
  update(dt, scene) {
    if (this.z > 0 || this.vz > 0) { this.z += this.vz * dt; this.vz -= 900 * dt; this.x += this.vx * dt; this.y += this.vy * dt; this.rot += this.spin * dt; if (this.z <= 0) { this.z = 0; this.vz = 0; this.landed = true; this.rot = 0; G.fx('dust', scene, this.x, this.y, { n: 3 }); } }
    if (scene.map.walkBlocked(this.x, this.y)) { this.vx = -this.vx * .5; this.vy = -this.vy * .5; }
    const o = this.owner; if (!o || o.dead) { this.life = (this.life ?? 6) - dt; if (this.life <= 0) this.dead = true; }
  }
  skitter(ang) { if (this.skits >= 1) return false; this.skits++; this.vx = Math.cos(ang) * 220; this.vy = Math.sin(ang) * 160; this.vz = 160; this.z = 1; this.landed = false; return true; }
  draw(ctx) { ctx.save(); ctx.translate(0, -this.z); ctx.rotate(this.rot); topHat(ctx, .8, this.color, '#3a2a1a'); ctx.restore(); }
}
function knockHat(e, s, ang) {
  e.cancelAttack(); e.a3hatUp = false;
  const hp = hatPoint(e); const hat = new Hat(e, hp.x, e.y, ang, HATS[e.kind] || '#6a4a2a'); s.add(hat);
  e.a3hatOff = hat; e.ai.indecentT = 1.4; e.ai.indecentMax = 4; e.setState('special'); e.bark('hatoff', 1, true);
  G.sfx('hit', { pitch: 1.8 }); s.floatText(hp.x, hp.y - 10, 'HAT!', GOLD, 20, 1);
  bus.emit('a3:hatOff', { e });
  hughSay(pick(['Terribly sorry, your hat appears to be elsewhere.', 'Hat removed. As is customary indoors.', 'Please, take your time. Decency first.']), 8, 'hatoff');
  tutorial('hats', 'HAT ETIQUETTE: a gunslinger\'s hat rises (with a glint) before he shoots. Shoot the HAT off: he must fetch it, unarmed and taking extra damage.', 6400);
  const st = G.state.a3; st.hats = (st.hats || 0) + 1;
}
function indecentState(e, s, dt) {
  const ai = e.ai, hat = e.a3hatOff; ai.indecentT -= dt; ai.indecentMax -= dt; e.aiming = false;
  if (!hat || hat.dead) { e.a3hatOff = null; e.setState('chase'); return; }
  if (hat.landed) { e.steer(s, hat.x, hat.y, e.speed * 1.25, dt); e.face = e.moveA ?? e.face; }
  else { e.vx *= .9; e.vy *= .9; }
  if ((hat.landed && dist2(e.x, e.y, hat.x, hat.y) < 22 * 22 && ai.indecentT <= 0) || ai.indecentMax <= 0) { hat.dead = true; e.a3hatOff = null; e.bark('hatback', 1, true); e.setState('chase'); e.ai.gcd = .6; }
}
for (const id of ['gunslinger', 'a3_twin_iron', 'a3_bank_guard', 'a3_brass_hat']) {
  const d = DEFS[id]; if (!d) continue;
  d.states = { ...(d.states || {}), special: indecentState };
  d.beforeHit = (e, info) => { if (e.a3hatOff && info.dmg) info.dmg *= 1.3; return null; };
}
// system: player bullets vs hats (raised or lying on the ground)
R.systems.push({
  id: 'a3_hats',
  update(dt, scene) {
    if (!isA3() && scene.regionId !== 'smogport') return;
    let shots = null;
    for (const e of scene.entities) {
      if (e.dead) continue;
      const raised = e.isEnemyAI && e.a3hatUp && !e.a3hatOff && e.atk?.phase === 'windup';
      const ground = e.tags.has('a3_hat') && e.landed && e.skits < 1 && e.owner && !e.owner.dead;
      if (!raised && !ground) continue;
      shots ||= scene.entities.filter(p => p instanceof Projectile && !p.dead && p.team === 'player' && p.kind === 'bullet');
      const hp = raised ? hatPoint(e) : { x: e.x, y: e.y };
      for (const p of shots) {
        if (p.dead) continue;
        const x0 = p.px ?? p.x, y0 = p.py ?? p.y, x1 = p.x + p.vx * dt, y1 = p.y + p.vy * dt;
        const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, k = clamp(((hp.x - x0) * dx + (hp.y - y0) * dy) / L, 0, 1);
        if (dist2(hp.x, hp.y, x0 + dx * k, y0 + dy * k) > 12 * 12) continue;
        p.dead = true;
        if (raised) knockHat(e, scene, p.angle);
        else if (e.skitter(p.angle)) { e.owner.ai.indecentT += .8; e.owner.ai.indecentMax += .8; scene.floatText(e.x, e.y - 20, 'AGAIN?!', GOLD, 16, .8); e.owner.bark('hatoff', 1, true); }
        break;
      }
    }
  },
  drawWorld(ctx, scene) {
    for (const e of scene.entities) if (e.isEnemyAI && !e.dead && e.a3hatUp && !e.a3hatOff && e.atk?.phase === 'windup') {
      const hp = hatPoint(e), k = e.atk.t / e.atk.dur;
      ctx.save(); ctx.globalAlpha = .5 + .4 * Math.sin(scene.time * 20); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hp.x, hp.y, 12 + (1 - k) * 8, 0, TAU); ctx.stroke(); ctx.restore();
    }
  },
});

// ================================================================ STEAM BRUTE (+ zealots, bruisers, the Smelter, Brother Mallet)
const sb = DEFS.steam_brute;
function brutePressure(e, s, n, why) {
  if (e.def.noBoiler) return;
  e.a3bp = clamp((e.a3bp || 0) + n, 0, 100);
  if (e.a3bp >= 100) { e.a3bp = 0; e.cancelAttack?.(); e.stagger(3); e.riposteT = 3; steamPuff(s, e.x, e.y, 16, 50, 40); G.sfx('whistle', { pitch: .5 }); s.floatText(e.x, e.y - e.headH - 10, 'OVERLOAD!', '#ffffff', 22, 1.3); e.bark('overload', 1, true); }
}
function bruteBefore(e, info, s) {
  if (e.def.noBoiler) return null;
  const src = info.projectile || info.owner; if (!src) return null;
  const from = angleTo(e.x, e.y, src.x, src.y);
  if (info.kind === 'explosion') brutePressure(e, s, 40, 'boom');
  if (Math.abs(angleDiff(e.face, from)) > 2.0) { if (info.dmg) info.dmg *= 2; info.poise = (info.poise ?? info.dmg) * 1.5; brutePressure(e, s, 20, 'back'); s.floatText(e.x - Math.cos(e.face) * 14, e.y - e.headH * .6, 'BOILER!', '#ffb040', 15, .7); }
  else if (info.kind === 'bullet' && info.dmg) info.dmg *= .8;
  return null;
}
function bruteTick(e, s, dt) {
  // charge into iron: extra pressure
  if (e.a3wasCharging && !e.chargeOn && e.staggerT > 1.5 && !e.def.noBoiler) { const fx = e.x + Math.cos(e.face) * (e.r + 14), fy = e.y + Math.sin(e.face) * (e.r + 14); if (ironAt(s, fx, fy)) { brutePressure(e, s, 25, 'iron'); s.floatText(e.x, e.y - e.headH, 'CLANG!', '#c8d0dc', 18, 1); } e.bark('stuck', 1, true); }
  e.a3wasCharging = !!e.chargeOn;
  // back vent: loiter behind him and he vents
  const p = s.player;
  if (p && !e.def.noBoiler && e.engaged && !e.atk && e.staggerT <= 0) {
    const behind = dist2(e.x, e.y, p.x, p.y) < 120 * 120 && Math.abs(angleDiff(e.face, angleTo(e.x, e.y, p.x, p.y))) > 2.2;
    e.a3behind = behind ? (e.a3behind || 0) + dt : 0; e.a3ventCd = (e.a3ventCd || 0) - dt;
    if (e.a3behind > 1.5 && e.a3ventCd <= 0) { e.a3ventCd = 5; e.a3behind = 0; e.telegraph = .5; e.telegraphColor = WHITE; G.sfx('whistle', { pitch: 1.4, vol: .4 }); const bx = e.x - Math.cos(e.face) * 50, by = e.y - Math.sin(e.face) * 50; setTimeout(() => { if (!e.dead && e.scene === s) s.add(new SteamCloud({ x: bx, y: by, r: 80, dmg: 0, dps: 8 * e.dmgMult, life: 2, team: 'enemy', owner: e })); }, 500); }
  }
  if ((e.a3bp || 0) > 0 && !e.atk) e.a3bp = Math.max(0, e.a3bp - dt * 2);
  if (!e.def.noBoiler && rand() < dt * (e.chargeOn ? 18 : 2 + (e.a3bp || 0) / 20)) s.particles.push({ x: e.x - Math.cos(e.face) * 14, y: e.y, z: 80, vx: (rand() - .5) * 20, vy: -10, vz: 40, gz: -20, life: 1, max: 1, size: 10, color: (e.a3bp || 0) > 60 ? 'rgba(255,200,180,.75)' : 'rgba(230,230,240,.7)', top: true });
}
function bruteDeath(e, s) {
  if ((e.a3bp || 0) > 60 && !e.def.noBoiler) {
    G.fx('explosion', s, e.x, e.y, { r: 110 }); G.sfx('explosion'); s.shake(12, .4); e.bark('boom', 1, true);
    s.hit({ owner: e, team: 'wild', shape: 'circle', x: e.x, y: e.y, r: 110, dmg: 60, poise: 80, knock: 500, kind: 'explosion', hitSet: new Set([e]) });
    s.floatText(e.x, e.y - 60, 'BOILER BLOWN!', '#ffb040', 20, 1.2);
  }
}
if (sb) {
  sb.stats.hp = 220; sb.stats.poise = 120; sb.stats.speed = 90;
  const ch = sb.attacks.find(a => a.id === 'charge'); if (ch) { ch.wallStun = 2.5; ch.color = WHITE; ch.speed = 420 * 1.2; }
  const pd = sb.attacks.find(a => a.id === 'pound'); if (pd) { pd.windup = [.6, .7]; pd.reach = 90; }
  sb.tick = bruteTick; sb.beforeHit = bruteBefore; sb.onDeath = bruteDeath; sb.loot = undefined;
  Object.assign(sb.barks, { overload: ['PRESSURE... TOO... HIGH...', 'I need a LIE DOWN.'], stuck: ["...I'm fine. I'm part of the wall now.", 'Wall: 1. Brute: 0.'], boom: ['WHEEEEE—'], alert: ['I am HOT and BOTHERED.', 'BRUTE SEE SHINY.', 'Steam! Pressure! Feelings!'] });
  const origDraw = sb.draw;
  sb.draw = function (ctx, e, t, P) { origDraw(ctx, e, t, P); };
}
// brute pressure gauge over the head
R.systems.push({ id: 'a3_brute_gauge', drawWorld(ctx, scene) {
  for (const e of scene.entities) if (e.isEnemyAI && !e.dead && (e.a3bp || 0) > 1) {
    const w = 36, x = e.x - w / 2, y = e.y - e.headH - 22;
    ctx.save(); ctx.fillStyle = INK; ctx.fillRect(x - 2, y - 2, w + 4, 8); ctx.fillStyle = e.a3bp > 60 ? (Math.sin(scene.time * 20) > 0 ? '#ff5a3a' : '#ffb040') : '#d8d8e8'; ctx.fillRect(x, y, w * e.a3bp / 100, 4); ctx.restore();
  }
} });

const hammer = (c) => { D.bar(c, -4, 0, 26, 0, '#7a5030', 4.5); D.rrect(c, 22, -9, 12, 18, 2, '#8a8a96'); };
const robe = (col, trim) => ({ skin: '#e8c0a0', body: col, body2: trim, legs: col, boots: '#2a2020', rest: .3, weapon: hammer,
  torso: (c, P, w, h) => { D.bar(c, 0, -h + 2, 0, -2, trim, 3); },
  hat: (c, P, x, y, r) => { D.ell(c, x, y - r * .4, r * 1.1, r * .9, col); D.ell(c, x + r * .5, y + r * .1, r * .55, r * .6, '#1b1426', 0, true); } });
defineEnemy({
  id: 'a3_hammer_zealot', name: 'Hammer Zealot', age: 3, style: 'melee', sight: 400, engage: 58, ring: 130, noBoiler: true, lootMult: 1.4,
  stats: { hp: 120, speed: 110, poise: 55, r: 15 }, headH: 56,
  attacks: [
    { id: 'smash', pose: 'overhead', reach: 58, arc: 1.4, range: [0, 60], windup: [.55, .75], active: .12, recover: .7, dmg: 18, poise: 40, kind: 'blunt', cd: 1.6, chain: 'smash2', chainP: .4 },
    { id: 'smash2', pose: 'swing', reach: 58, arc: 1.8, range: [0, 0], windup: [.35, .5], active: .12, recover: .8, dmg: 14, kind: 'blunt', weight: 0, cd: 1 },
    { id: 'spanner', type: 'shoot', pose: 'throw', range: [120, 320], windup: [.5, .5], active: .1, recover: .6, cd: 3.5, shots: 1, aimLine: false, token: false, proj: { speed: 380, dmg: 12, kind: 'blunt', look: 'pebble', size: 1.6, deflectable: true, sfx: 'swing', muzzleFx: false } },
  ],
  barks: { alert: ['DEATH TO THE MACHINE!', 'The Final Machine walks among us!', 'Repent, kettle!'], hurt: ['Every gear is a lie!'], death: ['I smash... no more...'], idle: ['*hums a smashing hymn*', 'Looms are a sin. Also spinning jennies.'] },
  draw(ctx, e, t, P) { D.human(ctx, P, robe('#5a3a3a', '#c8a060')); },
});
defineEnemy({
  ...sb, id: 'a3_pit_bruiser', name: 'Pit Bruiser', noBoiler: true, scale: 1.25, lootMult: 1.5,
  stats: { hp: 200, speed: 95, poise: 90, r: 17, armor: .1, knockResist: .7, mass: 5 },
  attacks: sb.attacks.filter(a => a.id !== 'charge' && a.id !== 'hug').map(a => ({ ...a, dmg: Math.round((a.dmg || 10) * .8) })),
  barks: { alert: ['Fists up, tin can!', 'No guns in the Ring. Just honesty.'], hurt: ['Good one!'], death: ['...I\'ll fight you next week.'] },
  tick: null, beforeHit: null, onDeath: null,
});
defineEnemy({
  ...sb, id: 'a3_smelter', name: 'The Smelter', scale: 1.6, lootMult: 4, miniBoss: true,
  stats: { hp: 380, speed: 100, poise: 160, r: 20, armor: .15, knockResist: .9, mass: 8 },
  attacks: [...sb.attacks.map(a => ({ ...a })), { id: 'combo3', pose: 'thrust', reach: 64, arc: 1.2, range: [0, 66], windup: [.5, .6], active: .14, recover: .6, dmg: 18, poise: 40, knock: 300, lunge: 220, cd: 4, kind: 'blunt', chain: 'piston', chainP: 1 }],
  barks: { ...sb.barks, alert: ['THE SMELTER IS IN THE RING.', 'I melt champions. And iron. Mostly champions.'] },
});
// Brother Mallet: Grand Smasher of the Order of the Honest Hammer (mini-boss)
defineEnemy({
  id: 'a3_mallet', name: 'Brother Mallet', age: 3, style: 'melee', sight: 600, engage: 70, ring: 150, scale: 1.4, noBoiler: true, miniBoss: true, noLeash: true, lootMult: 6, persist: 99,
  stats: { hp: 900, speed: 105, poise: 220, poiseRegen: 30, r: 19, armor: .1, knockResist: .9, mass: 8 }, headH: 64,
  attacks: [
    { id: 'sermon1', pose: 'swing', reach: 72, arc: 1.8, range: [0, 76], windup: [.6, .7], active: .14, recover: .3, dmg: 20, poise: 40, kind: 'blunt', cd: 2.4, chain: 'sermon2', chainP: 1, bark: 'sermon' },
    { id: 'sermon2', pose: 'swing', reach: 72, arc: 1.8, range: [0, 0], windup: [.45, .5], active: .14, recover: .3, dmg: 20, poise: 40, kind: 'blunt', weight: 0, cd: 1, chain: 'sermon3', chainP: 1 },
    { id: 'sermon3', type: 'slam', pose: 'slam', reach: 100, off: 40, range: [0, 0], windup: [.95, 1.05], active: .1, recover: 1.1, dmg: 30, poise: 70, weight: 0, cd: 1, shake: 12, chain: 'sermon4', chainP: 0 },
    { id: 'sermon4', type: 'slam', pose: 'slam', reach: 110, off: 40, range: [0, 0], windup: [.6, .6], active: .1, recover: 1.2, dmg: 26, poise: 70, weight: 0, cd: 1, shake: 12 },
    { id: 'leap', type: 'custom', pose: 'slam', range: [120, 420], windup: [1.0, 1.0], active: .5, recover: 1.5, cd: 6, color: RED, unblockable: true, bark: 'leap',
      wind: (e, s, A) => { const t = e.ai.target; A.data.tx = t?.x ?? e.x; A.data.ty = t?.y ?? e.y; e.a3leap = { x: A.data.tx, y: A.data.ty }; },
      windTick: (e, s, A) => { const t = e.ai.target; if (t && A.t < A.dur * .7) { A.data.tx = t.x; A.data.ty = t.y; e.a3leap = { x: t.x, y: t.y }; } },
      begin: (e, s, A) => { A.data.sx = e.x; A.data.sy = e.y; },
      tick: (e, s, A) => { const k = Math.min(1, A.t / A.dur); e.x = A.data.sx + (A.data.tx - A.data.sx) * k; e.y = A.data.sy + (A.data.ty - A.data.sy) * k; e.z = Math.sin(k * Math.PI) * 120; },
      end: (e, s, A) => { e.z = 0; e.a3leap = null; G.fx('shockwave', s, e.x, e.y, { r: 110 }); s.shake(14, .4); G.sfx('hit_heavy'); s.hit({ owner: e, team: 'enemy', shape: 'circle', x: e.x, y: e.y, r: 100, dmg: 34 * e.dmgMult, poise: 80, knock: 460, kind: 'blunt', hitSet: new Set(), unblockable: true }); e.stagger(1.5); e.riposteT = 1.5; e.bark('stuck', 1, true); s.floatText(e.x, e.y - 80, 'HAMMER STUCK!', GOLD, 16, 1.2); } },
    { id: 'preach', type: 'custom', pose: 'throw', range: [0, 600], windup: [.4, .4], active: 4, recover: .5, cd: 14, color: BLUE, weight: .6, bark: 'preach', token: false,
      tick: (e, s, A, dt) => { e.vx *= .8; e.vy *= .8; A.data.sp = (A.data.sp ?? .3) - dt; if (A.data.sp <= 0) { A.data.sp = .45; const t = e.ai.target; if (t) { const a = rand() * TAU, d = 260; const x = t.x + Math.cos(a) * d, y = t.y + Math.sin(a) * d; fireProj({ ...e, x, y, r: 0, dmgMult: e.dmgMult, team: 'enemy', ai: e.ai, scale: 1 }, s, angleTo(x, y, t.x, t.y), { speed: 300, dmg: 10, kind: 'blunt', look: 'pebble', size: 1.6, deflectable: true, sfx: 'swing', muzzleFx: false }); } } } },
  ],
  tick(e, s, dt) {
    if (e.hp < e.maxHp * .4 && !e.a3fury) { e.a3fury = true; e.bark('fury', 1, true); for (const a of e.def.attacks) if (a.id === 'sermon3') a.chainP = 1; }
    if (e.a3fury && rand() < dt * .35 && !e.atk) s.add(new Hazard({ x: e.x + (rand() - .5) * 120, y: e.y + (rand() - .5) * 120, r: 30, life: 4, dmg: 6, kind: 'fire', team: 'enemy', look: 'fire' }));
  },
  barks: { alert: ['THE FINAL MACHINE! At last!', 'Every gear is a lie! Every piston is a sin!'], sermon: ['Hear the WORD!', 'SMASH!'], leap: ['UPON THEE!', 'SMASH THE MACHINE!'], stuck: ['...Hammer\'s stuck. Give us a moment.'], preach: ['Brothers! The spanners of truth!', 'LET US PRAY. With spanners.'], fury: ['RIGHTEOUS. FURY.', 'I\'m kicking over the candles now!'], hurt: ['Heretic!'], death: ['A man can smash looms... or stop them by sitting down...'] },
  draw(ctx, e, t, P) { D.human(ctx, P, { ...robe('#3a2a4a', '#ffc53d'), torsoW: 32, torsoH: 26, weapon: (c) => { D.bar(c, -6, 0, 34, 0, '#7a5030', 6); D.rrect(c, 28, -14, 18, 28, 3, '#9a9aa8'); } }); },
});
R.systems.push({ id: 'a3_mallet_shadow', drawGround(ctx, scene) { for (const e of scene.entities) if (e.a3leap && !e.dead) { ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(scene.time * 20); ctx.fillStyle = RED; ctx.beginPath(); ctx.ellipse(e.a3leap.x, e.a3leap.y, 100, 60, 0, 0, TAU); ctx.fill(); ctx.restore(); } } });

// ================================================================ URCHINS (+ Offer a Shilling, wire-touched)
const ur = DEFS.urchin_gang;
function stealAmmo(e, s, t) {
  if (t !== s.player || e.stolen) return;
  const sp = G.state.player; let what = null;
  if ((sp.ammo.rounds || 0) >= 3) { sp.ammo.rounds -= 3; what = { rounds: 3 }; s.floatText(t.x, t.y - 44, '-3 rounds!', GOLD, 18, 1.2); }
  else if ((sp.ammo.dynamite || 0) > 0) { sp.ammo.dynamite--; what = { dynamite: 1 }; s.floatText(t.x, t.y - 44, '-1 dynamite!', RED, 18, 1.2); }
  else { const g = Math.min(G.state.gold, 8 + Math.round(rand() * 12)); if (g <= 0) { e.bark('broke', 1, true); return; } G.give({ gold: -g }, 'stolen'); what = { gold: g }; s.floatText(t.x, t.y - 44, `-${g}g`, GOLD, 18, 1.2); }
  e.a3loot = what; e.stolen = what.gold || 1; G.sfx('coin'); e.bark('steal', 1, true); e.tags.add('thief'); e.ai.fleeT = 99; e.setState('flee'); e.cancelAttack();
  tutorial('urchins', 'Urchins pinch your AMMO. Catch the thief before he escapes to get it back (with interest). Press F next to one to Offer a Shilling.', 6000);
}
function urchinDeath(e, s) {
  const w = e.a3loot; if (!w) return;
  const sp = G.state.player;
  if (w.rounds) { sp.ammo.rounds = (sp.ammo.rounds || 0) + w.rounds + 3; s.floatText(e.x, e.y - 30, `+${w.rounds + 3} rounds`, GOLD, 16, 1.2); }
  if (w.dynamite) { sp.ammo.dynamite = (sp.ammo.dynamite || 0) + 2; s.floatText(e.x, e.y - 30, '+2 dynamite', GOLD, 16, 1.2); }
  if (w.gold) G.give({ gold: w.gold }, 'recovered');
}
function shilling(scene, player, e) {
  if (G.state.gold < 5) { G.toast('You need 5 gold to offer a shilling.'); return; }
  G.give({ gold: -5 }, 'shilling'); G.sfx('coin');
  const gang = scene.entities.filter(o => !o.dead && o.kind === e.kind && dist2(o.x, o.y, e.x, e.y) < 260 * 260);
  scene.add(new Coin(e.x + (rand() - .5) * 30, e.y + 20));
  for (const u of gang) { u.cancelAttack(); u.stagger(2.5); u.a3scramble = 2.5; u.bark('mine', 1, true); }
  hughSay(pick(['Please spend it on something educational.', 'A shilling for your thoughts. And your silence.', 'Ethics Subroutine pinged. Snoozed. It was a bribe, wasn\'t it.']), 6, 'shilling');
}
class Coin extends Entity { constructor(x, y) { super({ x, y, r: 6, body: false, solid: false, autoMove: false, layer: 0, shadow: false }); this.life = 2.5; } update(dt) { this.life -= dt; if (this.life <= 0) this.dead = true; } draw(ctx, sc) { ellipse(ctx, 0, -2 - Math.abs(Math.sin(sc.time * 8)) * 4, 5, 5, GOLD, 2); } }
if (ur) {
  ur.stats.hp = 18; ur.stats.poise = 8; ur.stats.speed = 230 * .85;
  ur.onHitTarget = (e, s, t) => { if (isA3() && !(G.flag('a3_thimble_friends') && e.kind === 'urchin_gang')) stealAmmo(e, s, t); };
  ur.onDeath = urchinDeath;
  const origInit = ur.init; ur.init = (e, s, o) => { origInit?.(e, s, o); e.interact = { label: 'Offer a Shilling (5g)', range: 40, fn: (sc, p) => shilling(sc, p, e) }; };
  ur.beforeHit = (e, info) => { if (e.a3scramble > 0 && info.dmg) info.dmg *= 1.5; return null; };
  const origTick = ur.tick; ur.tick = (e, s, dt) => { origTick?.(e, s, dt); if (e.a3scramble > 0) e.a3scramble -= dt; if (e.interact) e.interact.hidden = e.state === 'flee' || e.staggerT > 0 || !isA3(); };
  Object.assign(ur.barks, { mine: ['MINE! MINE! MINE!', 'SHILLING!', 'It\'s MY shilling!'], steal: ['Ta very much!', 'Bullets! Lovely!', 'Cheers, guv!'] });
  const pb = ur.attacks.find(a => a.id === 'pebble'); if (pb) { pb.proj = { ...pb.proj, a3noBounce: true }; }
}
defineEnemy({ ...ur, id: 'a3_wire_touched', name: 'Wire-Touched Urchin', fleeSpeed: 1, stats: { ...ur.stats, hp: 30 }, bleed: 'goo', bleedColor: '#b06aff',
  onHitTarget: null, onDeath: null, init: null, whileFleeing: null, tick: null,
  barks: { alert: ['HELLO HU-9.', 'WE SEE YOUR SMOKE.', 'STOP. STOP. STOP.'], death: ['...signal... lost...'], idle: ['*clicks like a telegraph*'] },
  draw(ctx, e, t, P) { ur.draw(ctx, e, t, P); ctx.save(); ctx.globalAlpha = .7 + .3 * Math.sin(t * 9); ctx.fillStyle = '#c05aff'; ctx.beginPath(); ctx.arc(4, -36, 3, 0, TAU); ctx.arc(-2, -36, 3, 0, TAU); ctx.fill(); ctx.restore(); } });

// ================================================================ spawn tables: zealots at night, sergeants under heat
if (R.spawnTables[3]) R.spawnTables[3].push({ id: 'a3_hammer_zealot', weight: 1, group: [1, 2] }, { id: 'a3_twin_iron', weight: .6, group: [1, 1] });

// 'a3:alerted' when an enemy first engages (used by the Hat Tipper side reward)
const origAlert = Enemy.prototype.alertTo;
Enemy.prototype.alertTo = function (t, scene, ...rest) {
  const was = this.engaged;
  const r = origAlert.call(this, t, scene, ...rest);
  if (!was && isA3() && t && t === (scene || G.scene)?.player) bus.emit('a3:alerted', { e: this, scene: scene || G.scene });
  return r;
};
