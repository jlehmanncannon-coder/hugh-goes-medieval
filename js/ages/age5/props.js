// Age 5 props: zero-G furniture that fights back. Antennas (slingshot anchors), debris & satellites (hulls you can
// splat people into), fuel canisters, the Gravity Breaker, airlocks (decompression!), harvestable glass, doors.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Actor } from '../../core/actor.js';
import { clamp, dist, angleTo, rand, TAU } from '../../core/math.js';
import { INK, GOLD, RED, TEAL, CYAN, PAPER, circ, ell, rect, poly, line, text, hughBark, pick, ensureGrav, physOn } from './util.js';
import { stat } from './physics.js';

class Prop5 extends Entity {
  constructor(o) { super({ team: 'neutral', layer: 1, mass: Infinity, body: true, solid: false, autoMove: false, ...o }); }
}

// ---------------- antenna: the best slingshot anchor ----------------
R.props.a5_antenna = (scene, x, y, o = {}) => {
  const e = new Prop5({ x, y, r: 10, anchorZ: 30 }); e.tags.add('a5_anchor'); e.tags.add('a5_hull');
  e.draw = (ctx, sc) => { const t = sc.time; line(ctx, 0, 0, 0, -44, INK, 6); line(ctx, 0, 0, 0, -44, '#9aa4b0', 3); ell(ctx, 0, 0, 10, 5, '#6a7080', 2.5); circ(ctx, 0, -46, 5, Math.sin(t * 4 + x) > 0 ? RED : '#7a2a3a', 2.5); line(ctx, -10, -30, 10, -30, '#9aa4b0', 3); };
  return e;
};
// ---------------- debris: drifting hull chunks (brace on them, splat people into them) ----------------
R.props.a5_debris = (scene, x, y, o = {}) => {
  const kind = o.kind || pick(['panel', 'tank', 'girder', 'lunchbox']);
  const big = kind === 'panel' || kind === 'tank' || o.big;
  const e = new Prop5({ x, y, r: o.r || (big ? 26 : 16), autoMove: true, mass: Infinity, body: true, flying: true });
  e.tags.add('a5_hull'); e.tags.add('a5_anchor'); e.splatMult = o.splatMult || 1; e.kind = 'a5_debris_' + kind; e.spin = (rand() - .5) * .6; e.rot = rand() * TAU;
  e.home = { x, y }; e.drift = o.drift ?? 14; e.ph = rand() * TAU;
  e.update = function (dt, sc) { this.rot += this.spin * dt; this.ph += dt * .4; this.vx = Math.cos(this.ph) * this.drift * (sc.a5g?.slowDebris ? .7 : 1); this.vy = Math.sin(this.ph * .7) * this.drift * .6; };
  e.draw = function (ctx, sc) {
    ctx.save(); ctx.translate(0, -14); ctx.rotate(this.rot);
    if (kind === 'panel') { rect(ctx, -30, -12, 60, 24, '#2a4a8a', 3, 2); for (let i = 1; i < 4; i++) line(ctx, -30 + i * 15, -12, -30 + i * 15, 12, '#6a9ad8', 1.5); ctx.globalAlpha = .4; rect(ctx, -26, -10, 20, 6, '#fff', 0, 1); ctx.globalAlpha = 1; }
    else if (kind === 'tank') { rect(ctx, -24, -14, 48, 28, '#e8eef4', 3, 12); line(ctx, -8, -14, -8, 14, '#c8302a', 3); text(ctx, 'VX', 8, 5, 10, GOLD); }
    else if (kind === 'girder') { rect(ctx, -26, -6, 52, 12, '#c8302a', 3, 1); for (let i = -20; i < 24; i += 10) line(ctx, i, -6, i + 6, 6, INK, 2); }
    else { rect(ctx, -12, -9, 24, 18, '#e0364c', 3, 3); rect(ctx, -6, -13, 12, 5, '#3a3a44', 2, 2); }
    ctx.restore();
  };
  return e;
};
// ---------------- satellite: a heraldic broadcast satellite. Splats into it hurt x1.5 ----------------
R.props.a5_satellite = (scene, x, y, o = {}) => {
  const e = new Prop5({ x, y, r: 30, flying: true }); e.tags.add('a5_hull'); e.tags.add('a5_anchor'); e.splatMult = 1.5; e.kind = 'a5_satellite'; e.anchorZ = 20;
  e.onSplat = (sc, who) => { if (who.isBoss) sc.floatText(e.x, e.y - 70, 'CREST BROADCAST INTERRUPTED', GOLD, 14, 1.4); };
  e.draw = (ctx, sc) => { const t = sc.time; ctx.save(); ctx.translate(0, -24 + Math.sin(t) * 3); rect(ctx, -60, -8, 36, 16, '#2a4a8a', 2.5, 2); rect(ctx, 24, -8, 36, 16, '#2a4a8a', 2.5, 2); rect(ctx, -16, -16, 32, 32, GOLD, 3, 5); ell(ctx, 0, -24, 14, 6, '#e8eef4', 2.5); text(ctx, 'V', 0, 6, 16, '#25306a'); ctx.restore(); };
  return e;
};
// ---------------- fuel canister: explodes when hit hard ----------------
R.props.a5_canister = (scene, x, y, o = {}) => {
  const e = new Actor({ x, y, r: 12, team: 'neutral', maxHp: 20, hp: 20, mass: .5, friction: 6, kind: 'a5_canister', name: 'Fuel Canister' });
  e.tags.add('a5_catch'); e.bleed = 'sparks';
  e.takeHit = function (info, sc) { if (this.dead) return null; const big = (info.dmg || 0) > 18 || info.a5splat || info.kind === 'explosion' || info.kind === 'fire'; if (!big) { this.vx += Math.cos(info.angle || 0) * 120; this.vy += Math.sin(info.angle || 0) * 120; return { hit: true }; } this.boom(sc); return { hit: true, killed: false }; };
  e.boom = function (sc) { if (this.dead) return; this.dead = true; G.fx('explosion', sc, this.x, this.y, { r: 90 }); G.sfx('explosion'); sc.shake(10, .3); sc.hit({ owner: sc.player, team: 'wild', shape: 'circle', x: this.x, y: this.y, r: 90, dmg: 36 * (G.state.age >= 5 ? 2 : 1), poise: 60, knock: 420, kind: 'explosion', hitSet: new Set([this]) }); };
  e.update = function (dt, sc) { this.tickActor(dt);
    // player shots ignore neutral targets, so check for them passing through the canister
    for (const pr of sc.entities) if (pr.team === 'player' && pr.speed && pr.angle != null && !pr.dead && pr !== sc.player && dist(pr.x, pr.y, this.x, this.y - 12) < this.r + (pr.r || 4) + 6) { pr.dead = true; this.boom(sc); return; }
    if (Math.hypot(this.vx, this.vy) > 260) { for (const o2 of sc.entities) if (o2 !== this && !o2.dead && o2.hp != null && o2.team !== 'neutral' && dist(o2.x, o2.y, this.x, this.y) < o2.r + this.r + 4) { this.boom(sc); break; } if (sc.map.at(this.x + Math.sign(this.vx) * 16, this.y) === 1 || sc.map.at(this.x, this.y + Math.sign(this.vy) * 16) === 1) this.boom(sc); } };
  e.draw = (ctx, sc) => { rect(ctx, -9, -26, 18, 26, '#e0364c', 3, 5); rect(ctx, -5, -31, 10, 6, '#3a3a44', 2, 2); rect(ctx, -9, -18, 18, 5, GOLD, 2, 1); text(ctx, '!', 0, -4, 10, PAPER); };
  return e;
};
// ---------------- foam blob (left by some enemies / future tool) ----------------

// ---------------- Gravity Breaker: flips a module between 1G and 0G ----------------
export function setZoneG(scene, zone, g, { quiet = false } = {}) {
  const old = zone.g; zone.g = g; if (old === g) return;
  const flipOff = old >= .5 && g < .5, flipOn = old < .5 && g >= .5;
  const inZone = e => e.x >= zone.x && e.y >= zone.y && e.x < zone.x + zone.w && e.y < zone.y + zone.h;
  for (const e of scene.entities) {
    if (e.dead || e.hp == null || !(e instanceof Actor) || !inZone(e) || e.mass === Infinity) continue;
    if (e === scene.player) { if (flipOn && !(e.a5?.braced) && (e.z || 0) > 4) { e.takeHit({ dmg: 8, poise: 10, knock: 0, kind: 'blunt', angle: Math.PI / 2, unblockable: true, unparryable: true }, scene); } continue; }
    const braced = e.kind === 'security_bot' || e.kind === 'mag_marine';
    if (flipOff && !braced && !e.def?.flying) { const a = rand() * TAU, s = 40 + rand() * 40; e.vx += Math.cos(a) * s; e.vy += Math.sin(a) * s - 30; e.stagger?.(1.2); e.bark?.('float', 1, true); if (rand() < .4) scene.floatText(e.x, e.y - 60, pick(['flailing!', 'whoa-oa-oa', 'not again!']), PAPER, 13, 1); }
    if (flipOn && !braced && !e.def?.flying) { const res = e.takeHit({ dmg: 8 * (G.state.age >= 5 ? 3 : 1), poise: 30, knock: 0, kind: 'blunt', angle: Math.PI / 2, owner: scene.player, unblockable: true }, scene); e.stagger?.(.5); if (res?.killed && e.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene, e, spec: { owner: scene.player } }); } }
  }
  if (!quiet) { scene.shake(8, .4); G.sfx(flipOff ? 'plasma' : 'hit_heavy'); }
  bus.emit('a5:gravity', { zone: zone.id, g });
}
R.props.a5_breaker = (scene, x, y, o = {}) => {
  const e = new Prop5({ x, y, r: 16 }); e.zoneId = o.zone; e.cd = 0; e.lever = 1;
  const zone = () => ensureGrav(scene).zones.find(z => z.id === e.zoneId);
  e.flip = function (sc, by) {
    const z = zone(); if (!z || this.cd > 0 || z.locked) return false;
    this.cd = 4; setZoneG(sc, z, z.g >= .5 ? 0 : 1);
    if (by === sc.player) { hughBark(z.g < .5 ? pick(['I have turned off gravity. You\'re welcome, physics.', 'Down is now a matter of opinion.']) : 'Gravity restored. Sorry about your knees, everyone.', 'flip', 8); stat('flips'); }
    else sc.floatText(this.x, this.y - 60, 'Someone flipped the breaker!', RED, 14, 1.2);
    return true;
  };
  e.interact = { label: 'Flip the Gravity Breaker', range: 30, fn(sc, p) { if (!e.flip(sc, p)) G.toast(e.cd > 0 ? 'Breaker recharging. Gravity needs a moment.' : 'The breaker is jammed.'); } };
  e.update = function (dt, sc) { if (this.cd > 0) this.cd -= dt; const z = zone(); if (z) this.lever += ((z.g >= .5 ? 1 : -1) - this.lever) * Math.min(1, dt * 8); };
  e.draw = function (ctx, sc) {
    const z = zone(), t = sc.time, off = z && z.g < .5;
    rect(ctx, -16, -52, 32, 46, '#5a6070', 3, 4); rect(ctx, -11, -47, 22, 14, off ? '#3a1a5a' : '#1a3a2a', 2, 2);
    text(ctx, off ? '0 G' : '1 G', 0, -36, 11, off ? '#d08aff' : '#7aff9a', 'center', 'nunito');
    line(ctx, 0, -20, this.lever * 12, -20 - 12, INK, 6); line(ctx, 0, -20, this.lever * 12, -32, '#c8c8d0', 3); circ(ctx, this.lever * 12, -32, 5, RED, 2.5);
    if (this.cd > 0) { ctx.globalAlpha = .6; text(ctx, Math.ceil(this.cd) + '', 0, -58, 12, GOLD); ctx.globalAlpha = 1; }
    if (off && Math.sin(t * 6) > 0) { ctx.globalAlpha = .25; circ(ctx, 0, -30, 26, '#d08aff', 0); ctx.globalAlpha = 1; }
  };
  return e;
};

// ---------------- airlock: blow the door, space everyone who isn't braced ----------------
R.props.a5_airlock = (scene, x, y, o = {}) => {
  const e = new Prop5({ x, y, r: 22, body: false }); e.zoneId = o.zone; e.dir = o.dir || { x: 1, y: 0 }; e.state = 'shut'; e.t = 0; e.uses = o.uses ?? 1;
  const zone = () => ensureGrav(scene).zones.find(z => z.id === e.zoneId);
  e.blow = function (sc) {
    if (this.state !== 'shut' || this.uses <= 0) return; this.uses--; this.state = 'open'; this.t = 0;
    G.sfx('crime_alarm'); G.sfx('explosion'); sc.shake(14, .6); sc.floatText(this.x, this.y - 70, 'DECOMPRESSION!', RED, 22, 1.6);
    hughBark(pick(['Please exit through the gift shop. It\'s also the vacuum of space.', 'Mind the door, it\'s very open.']), 'airlock', 10);
    bus.emit('a5:airlock', { id: this.zoneId });
  };
  e.interact = { label: 'Blow the airlock (brace first!)', range: 34, get hidden() { return e.state !== 'shut' || e.uses <= 0; }, fn(sc) { e.blow(sc); } };
  e.update = function (dt, sc) {
    // shooting the control panel blows it too
    if (this.state === 'shut' && this.uses > 0) for (const p of sc.entities) if (!p.dead && p.speed && p.angle != null && p.team === 'player' && dist(p.x, p.y, this.x - this.dir.x * 26, this.y - this.dir.y * 26) < 18) { p.dead = true; this.blow(sc); break; }
    if (this.state !== 'open') return;
    this.t += dt; const z = zone();
    for (const a of sc.entities) {
      if (a.dead || a.hp == null || a.mass === Infinity || a.isBoss) continue;
      if (z && !(a.x >= z.x - 40 && a.y >= z.y - 40 && a.x < z.x + z.w + 40 && a.y < z.y + z.h + 40)) continue;
      const d = dist(a.x, a.y, this.x, this.y); if (d > 480) continue;
      const braced = a === sc.player ? a.a5?.braced : (a.kind === 'mag_marine' || (a.kind === 'security_bot' && !a.a5unbraced));
      if (braced) continue;
      const acc = 900 * (1 - d / 480), ang = angleTo(a.x, a.y, this.x, this.y);
      a.vx += Math.cos(ang) * acc * dt; a.vy += Math.sin(ang) * acc * dt; a._a5knockT = .3;
      // crossed the threshold
      if (d < 26) {
        if (a === sc.player) { a.takeHit({ dmg: a.maxHp * .15, poise: 0, knock: 0, kind: 'blunt', angle: 0, unblockable: true, unparryable: true }, sc); const back = { x: this.x - this.dir.x * 120, y: this.y - this.dir.y * 120 }; a.x = back.x; a.y = back.y; a.vx = a.vy = 0; hughBark('Cable auto-fired. I\'ve been informed that space is big.', 'lost', 6); }
        else { a.loot = null; const res = a.takeHit({ dmg: 99999, kind: 'blunt', poise: 999, knock: 0, owner: sc.player, angle: 0, unblockable: true, unparryable: true }, sc); if (res?.killed && a.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene: sc, e: a, spec: { owner: sc.player, spaced: true } }); } if (!a.dead) a.dead = true; spaced(sc, a, this); }
      }
    }
    for (let i = 0; i < 3; i++) sc.particles.push({ x: this.x + (rand() - .5) * 200 - this.dir.x * 160, y: this.y + (rand() - .5) * 160 - this.dir.y * 160, vx: this.dir.x * 500, vy: this.dir.y * 500, life: .5, max: .5, size: 3, color: 'rgba(230,240,255,.7)', top: true });
    if (this.t >= 3) { this.state = 'vented'; if (z) { z.g = 0; z.vacuum = true; } G.sfx('block'); sc.floatText(this.x, this.y - 60, 'Door resealed. Module is now vacuum.', CYAN, 14, 1.6); }
  };
  e.draw = function (ctx, sc) {
    const t = sc.time, open = this.state === 'open' ? Math.min(1, this.t * 4) * (this.t < 2.8 ? 1 : Math.max(0, (3 - this.t) * 5)) : 0;
    ctx.save(); ctx.rotate(Math.atan2(this.dir.y, this.dir.x) - Math.PI / 2);
    rect(ctx, -34, -60, 68, 60, '#5a6070', 3, 4);
    rect(ctx, -26, -52, 52 * (1 - open) / 2, 48, '#9aa4b0', 2.5, 2); rect(ctx, 26 - 52 * (1 - open) / 2, -52, 52 * (1 - open) / 2, 48, '#9aa4b0', 2.5, 2);
    if (open > 0) { ctx.fillStyle = '#05040c'; ctx.fillRect(-26 + 26 * (1 - open), -52, 52 * open, 48); }
    for (let i = -24; i < 24; i += 12) { ctx.fillStyle = (i / 12 | 0) % 2 ? GOLD : INK; ctx.fillRect(i, -60, 12, 6); }
    ctx.restore();
    // control panel
    const px = -this.dir.x * 26, py = -this.dir.y * 26;
    rect(ctx, px - 7, py - 40, 14, 14, '#3a3a44', 2, 2); circ(ctx, px, py - 33, 4, this.state === 'shut' ? (Math.sin(t * 5) > 0 ? RED : '#7a2a3a') : '#3a3a44', 1.5);
  };
  return e;
};
function spaced(sc, a, door) {
  stat('spaced');
  const sx = a.x, sy = a.y, dx = door.dir.x, dy = door.dir.y;
  sc.particles.push({ x: sx, y: sy - 20, vx: dx * 420, vy: dy * 420, life: 1.4, max: 1.4, top: true, rot: 0, draw(ctx, p, t) { p.rot = (p.rot || 0) + .25; ctx.rotate(p.rot); ctx.scale(t, t); ell(ctx, 0, 0, 12, 16, '#e8eef4', 2.5); circ(ctx, 0, -8, 6, '#ffd2b0', 2); } });
  sc.floatText(sx, sy - 50, 'SPACED!', CYAN, 18, 1);
  if (G.state.a5?.stats?.spaced === 1) setTimeout(() => R.screens.dialogue?.open({ lines: [{ who: 'ethics', text: '⚠ ETHICS SUBROUTINE: Are you sure?' }, { who: 'hugh', mood: 'thinking', text: 'They had a jetpack. Probably. Snoozed for 10 minutes.' }] }), 300);
}

// ---------------- glass crystal: harvest silicon from dragon-glassed dunes ----------------
R.props.a5_glass = (scene, x, y, o = {}) => {
  const e = new Prop5({ x, y, r: 14, body: false, kind: 'a5_glass' }); e.tags.add('a5_glass'); e.taken = false; e.seed = rand() * 10;
  e.update = function (dt) { if (this.taken) { this.regrow = (this.regrow ?? 150) - dt; if (this.regrow <= 0) { this.taken = false; this.regrow = 150; } } };
  e.interact = { label: 'Harvest glass silicon', range: 26, get hidden() { return e.taken; }, fn(sc, p) {
    if (e.taken) return; e.taken = true; const n = 2 + ((rand() * 3) | 0); G.give({ silicon: n }, 'harvest'); G.sfx('pickup'); G.fx('sparks', sc, e.x, e.y - 14, { n: 10, color: CYAN });
    sc.floatText(e.x, e.y - 40, `+${n} silicon`, CYAN, 16, 1.2); bus.emit('a5:harvest', { n });
  } };
  e.draw = function (ctx, sc) {
    const t = sc.time + this.seed; ctx.globalAlpha = this.taken ? .35 : 1;
    ell(ctx, 0, 0, 14, 6, '#c8a878', 2);
    for (const [a, h, c] of [[-.4, 26, '#9ff0ff'], [.2, 34, '#c8faff'], [.6, 20, '#7ad8f0']]) { ctx.save(); ctx.rotate(a); poly(ctx, [-5, 0, 0, -h, 5, 0], this.taken ? '#8a9aa0' : c, 2.5); ctx.restore(); }
    if (!this.taken && Math.sin(t * 3) > .6) { ctx.fillStyle = '#fff'; ctx.fillRect(2, -30, 3, 3); }
    ctx.globalAlpha = 1;
  };
  return e;
};

// ---------------- door: travel between the launchpad and an instanced interior ----------------
R.props.a5_door = (scene, x, y, o = {}) => {
  const e = new Prop5({ x, y, r: 26 }); e.o = o;
  e.interact = { label: o.label || 'Enter', range: 34, get hidden() { return o.when ? !o.when() : false; }, fn(sc, p) { if (o.check && !o.check()) return; if (o.say) G.toast(o.say, 2400); sc.travel(o.to, o.spawn || 'default'); } };
  e.draw = function (ctx, sc) {
    const t = sc.time, live = !o.when || o.when();
    const st = o.style || 'hatch';
    if (st === 'shuttle') { ell(ctx, 0, -18, 40, 22, '#e8eef4', 3); rect(ctx, -12, -30, 24, 22, '#3a4a5a', 2.5, 6); poly(ctx, [-40, -14, -54, 4, -30, -6], RED, 2.5); poly(ctx, [40, -14, 54, 4, 30, -6], RED, 2.5); }
    else if (st === 'gala') { rect(ctx, -34, -70, 68, 70, '#25306a', 3, 4); rect(ctx, -14, -40, 28, 40, '#1a1430', 2.5, 2); poly(ctx, [-38, -70, 0, -96, 38, -70], GOLD, 3); text(ctx, 'V', 0, -74, 16, '#25306a'); ctx.fillStyle = '#e0364c'; ctx.fillRect(-26, -2, 52, 4); }
    else if (st === 'plane') { ell(ctx, 0, -20, 56, 18, '#e8eef4', 3); poly(ctx, [-10, -24, -40, -50, -26, -24], '#9aa4b0', 2.5); poly(ctx, [-10, -16, -40, 10, -26, -16], '#9aa4b0', 2.5); circ(ctx, 40, -22, 7, '#3a8ab8', 2); text(ctx, 'NAUSEA ARC', 0, -16, 9, '#c8302a', 'center', 'nunito'); }
    else { rect(ctx, -26, -56, 52, 56, '#5a6070', 3, 6); rect(ctx, -18, -48, 36, 44, '#2a3040', 2.5, 4); circ(ctx, 0, -26, 10, '#3a4a5a', 2.5); }
    if (live) { const y = -110 + Math.sin(t * 3) * 3; text(ctx, '▼', 0, y, 18, GOLD); }
  };
  return e;
};

// ---------------- generic decoration with a draw function ----------------
R.props.a5_deco = (scene, x, y, o = {}) => { const e = new Prop5({ x, y, r: o.r ?? 20, body: o.body ?? true, sortY: o.sortY || 0 }); e.draw = (ctx, sc) => o.draw(ctx, sc.time, e, sc); if (o.label) e.interact = { label: o.label, range: o.range || 34, fn: o.fn }; return e; };
