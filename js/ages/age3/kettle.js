// THE KETTLE: Hugh's back-mounted pocket boiler (age 3 signature mechanic #1).
// Landing hits builds Pressure (0-100 PSI). 80+ = the Redline: +25% damage, +20% poise damage, faster reloads,
// greedier stamina, and the needle creeps up on its own. Dodging at 80+ = a Vent Dash (scalding cloud).
// Reaching 100 = Blowing a Gasket (forced vent, stunned, hat flies off).
// Steam clouds block enemy line of sight. Enemies (and the boss) use the same cloud.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Player } from '../../combat/player.js';
import { Enemy } from '../../enemies/ai.js';
import { clamp, dist, dist2, rand, TAU } from '../../core/math.js';
import { isA3, kettleOn, tech, hughSay, tutorial, INK, GOLD, RED, TEAL, PAPER, BRASS, text, rrect, ellipse, topHat, steamPuff, onA3, pick } from './util3.js';

export const K = { max: 100, red: 80, creep: 4, leak: 3, leakDelay: 2 };
const GAIN = { revolver: 3, shotgun: 1.2, saberL: 6, saberH: 12, melee: 5, meleeH: 10, trick: 8, hat: 10, parry: 20, catch: 15, fire: 6 };

export function psi(p) { return p?.a3psi || 0; }
export function redline(p) { return kettleOn() && psi(p) >= K.red; }
export function addPressure(p, n, why) {
  if (!p || !kettleOn() || p.dying || n === 0) return;
  const before = p.a3psi || 0;
  p.a3psi = clamp(before + n, 0, K.max);
  if (n > 0) { p.a3gainT = G.time; p.a3rise = .35; }
  if (before < K.red && p.a3psi >= K.red) { G.sfx('whistle', { vol: .35, pitch: 1.6 }); hughSay(pick(['Pressure is elevated. So is my mood.', 'Redline! Everything is going to plan, loudly.', 'Needle in the red. This is fine. This is efficient.']), 9, 'redline'); tutorial('redline', 'REDLINE! +25% damage and faster reloads, but the needle creeps up. Dodge to VENT DASH before you blow a gasket!', 5200); }
  if (p.a3psi >= K.max && !p.a3gasketCd) blowGasket(p, G.scene);
}
export function spendPressure(p, n) { if (!p) return false; if ((p.a3psi || 0) < n) return false; p.a3psi -= n; return true; }

// ---------------------------------------------------------------- steam cloud
export class SteamCloud extends Entity {
  constructor(o) { super({ r: 70, body: false, solid: false, autoMove: false, layer: 2, shadow: false, life: 1.2, dmg: 18, poise: 30, team: 'player', ...o }); this.max = this.life; this.hp = null; this.hs = new Set(); this.ticks = 0; this.seed = rand() * 10; this.tags.add('a3_cloud'); }
  onAdd(scene) {
    if (this.dmg > 0) {
      const res = scene.hit({ owner: this.owner || this, team: this.team, shape: 'circle', x: this.x, y: this.y, r: this.r, dmg: this.dmg, poise: this.poise, knock: 160, kind: 'fire', hitSet: this.hs, a3src: 'cloud' });
      if (res.length) G.hitstop(.04);
    }
    steamPuff(scene, this.x, this.y, 18, this.r * 1.4, 6, 'rgba(245,245,255,.8)', 18);
    G.sfx('fire', { vol: .5, pitch: 1.6 });
  }
  update(dt, scene) {
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    if (this.dps && (this.ticks -= dt) <= 0) { this.ticks = .25; scene.hit({ owner: this.owner || this, team: this.team, shape: 'circle', x: this.x, y: this.y, r: this.r * .9, dmg: this.dps, poise: 4, knock: 30, kind: 'fire', hitSet: new Set(), a3src: 'cloud' }); }
  }
  draw(ctx, scene) {
    const t = scene.time + this.seed, f = Math.min(1, this.life / .4, (this.max - this.life) / .12 + .3);
    ctx.save(); ctx.globalAlpha = .55 * f;
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * .4, rr = this.r * (.35 + .35 * ((i * 7) % 3) / 2); ctx.fillStyle = i % 2 ? '#f4f4fa' : '#dadae6'; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * .55 - 22 - Math.sin(t * 2 + i) * 4, this.r * .45, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
}
export function cloudBlocks(scene, x0, y0, x1, y1) {
  for (const c of scene.entities) {
    if (c.dead || !c.tags.has('a3_cloud') || c.life < .15) continue;
    const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1, t = clamp(((c.x - x0) * dx + (c.y - y0) * dy) / L, 0, 1);
    if (dist2(c.x, c.y, x0 + dx * t, y0 + dy * t) < (c.r * .85) ** 2) return true;
  }
  return false;
}

// ---------------------------------------------------------------- gasket
export function blowGasket(p, scene) {
  if (!scene || p.a3gasketCd > 0) return;
  p.a3gasketCd = 1.5; p.a3psi = 0;
  scene.add(new SteamCloud({ x: p.x, y: p.y, r: 80, dmg: 9, poise: 15, owner: p, life: 1.5 }));
  p.stagger(tech('t3_regulator') ? .6 : 1.0); p.a3gasketT = 1.2;
  scene.shake(8, .4); G.sfx('explosion', { vol: .4, pitch: 1.8 }); G.sfx('whistle', { pitch: .6 });
  // the hat goes for a little holiday
  const a = rand() * TAU;
  scene.particles.push({ x: p.x, y: p.y, z: 50, vx: Math.cos(a) * 140, vy: Math.sin(a) * 90, vz: 420, gz: 900, life: 1.6, max: 1.6, fade: false, top: true, spin: (rand() - .5) * 30, draw(ctx, q, k) { ctx.rotate((1 - k) * q.spin); topHat(ctx, .9); } });
  scene.floatText(p.x, p.y - 66, 'GASKET!', '#ffffff', 22, 1.3);
  hughSay(pick(['Pardon me. That was my gasket. Please continue.', 'Excuse me. Venting. Unscheduled.', 'My gasket has resigned. I accept its resignation.']), 4, 'gasket');
  tutorial('gasket', 'You blew a gasket! Keep the needle out of the top: spend Pressure with a dodge (Vent Dash) or a pressurized heavy.', 5200);
  bus.emit('a3:gasket', { scene, who: p });
}

// ---------------------------------------------------------------- player hooks
const origRefresh = Player.prototype.refreshStats;
Player.prototype.refreshStats = function (init) {
  origRefresh.call(this, init);
  if (!isA3()) return;
  if (redline(this)) { this.dmgMult *= 1.25; this.reloadMult = (this.reloadMult || 1) * 1.3; }
  if (this.a3lunge > 0) this.dmgMult *= 1.6;
  if (G.state?.a3?.emote && this.a3hatTipT > 0) { /* cosmetic */ }
};
const origRoll = Player.prototype.startRoll;
Player.prototype.startRoll = function (mv, moving) {
  const vent = kettleOn() && psi(this) >= K.red && this.scene;
  const x = this.x, y = this.y;
  origRoll.call(this, mv, moving);
  if (vent && this.state === 'roll') {
    this.a3psi = 20;
    this.scene.add(new SteamCloud({ x, y, owner: this, r: 70 * (tech('t3_fingers_demo') ? 1.2 : 1) }));
    this.scene.floatText(x, y - 60, 'VENT DASH!', '#ffffff', 18, .9);
    hughSay(pick(['Venting! Mind the steam, it is very hot and very sincere.', 'Pressure released. Feelings released. Mostly steam.', 'Excuse the steam.']), 10, 'vent');
  }
};

// gains from hits
onA3('hit', ({ scene, target, spec, res }) => {
  if (!isA3() || !res?.hit || !spec) return;
  const p = scene?.player; if (!p || target === p || target?.team === 'player' || target?.isProp) return;
  const owner = spec.owner; if (owner !== p || spec.a3src) return;
  if (!kettleOn()) return;
  const pr = spec.projectile;
  if (pr) {
    const w = pr.a3w || p.weaponId;
    addPressure(p, w === 'shotgun' ? GAIN.shotgun : w === 'revolver' ? GAIN.revolver : 2, 'shot');
  } else {
    const heavy = p.atk && (p.atk.kind === 'heavy' || p.atk.kind === 'riposte') || spec.riposte;
    const saber = p.weaponId === 'saber';
    addPressure(p, saber ? (heavy ? GAIN.saberH : GAIN.saberL) : (heavy ? GAIN.meleeH : GAIN.melee), 'melee');
  }
});
// parries (base melee parry) also build pressure
const origBefore = Player.prototype.onBeforeHit;
Player.prototype.onBeforeHit = function (info, scene) {
  const r = origBefore.call(this, info, scene);
  if (r?.parried && isA3()) addPressure(this, GAIN.parry, 'parry');
  return r;
};

// ---------------------------------------------------------------- system: leak, creep, heat sources, HUD
const FIRE_KINDS = new Set(['fire']);
R.systems.push({
  id: 'a3_kettle',
  update(dt, scene) {
    const p = scene.player; if (!p || !isA3()) return;
    if (p.a3gasketCd > 0) p.a3gasketCd -= dt;
    if (p.a3gasketT > 0) p.a3gasketT -= dt;
    if (p.a3rise > 0) p.a3rise -= dt;
    if (p.a3lunge > 0) p.a3lunge -= dt;
    if (!kettleOn()) { p.a3psi = 0; return; }
    let v = p.a3psi || 0;
    // furnaces, fireboxes, coal fires and burning patches warm the kettle
    let warm = false;
    for (const e of scene.entities) {
      if (e.dead) continue;
      if ((e.tags.has('a3_furnace') || (e.kind && FIRE_KINDS.has(e.kind) && e.dps !== undefined) || e.look === 'fire') && dist2(e.x, e.y, p.x, p.y) < (60 + (e.r || 20)) ** 2) { warm = true; break; }
    }
    if (warm) { v += GAIN.fire * dt; p.a3gainT = G.time; }
    if (v >= K.red) v += (tech('t3_regulator') ? 2.5 : K.creep) * dt;
    else if (G.time - (p.a3gainT || 0) > K.leakDelay) v -= K.leak * dt;
    p.a3psi = clamp(v, 0, K.max);
    if (p.a3psi >= K.max && !(p.a3gasketCd > 0)) blowGasket(p, scene);
    // redline: greedy boiler eats some stamina regen
    if (p.a3psi >= K.red) { if (p._a3st != null && p.stamina > p._a3st) p.stamina -= (p.stamina - p._a3st) * .25; if (Math.random() < dt * 14) scene.particles.push({ x: p.x - Math.cos(p.face) * 8, y: p.y, z: 40, vx: (rand() - .5) * 30, vy: -10, vz: 60, gz: -10, life: .6, max: .6, size: 8, color: 'rgba(240,240,255,.6)', top: true }); }
    p._a3st = p.stamina;
  },
  drawWorld(ctx, scene) {
    const p = scene.player; if (!p || !kettleOn() || p.dying) return;
    // tiny boiler on Hugh's back: glows in the redline
    const v = psi(p), red = v >= K.red, back = Math.cos(p.face) >= 0 ? -1 : 1;
    ctx.save(); ctx.translate(p.x + back * 11, p.y - 30);
    rrect(ctx, -5, -9, 10, 16, 4, red ? (Math.sin(scene.time * 30) > 0 ? '#ff7a3a' : BRASS) : BRASS, 2);
    ellipse(ctx, 0, -11, 3, 2, '#8a6a2a', 1.5);
    ctx.restore();
  },
  drawScreen(ctx, scene) {
    const p = scene.player; if (!p || !kettleOn() || scene.kind !== 'world') return;
    const v = psi(p), red = v >= K.red, t = scene.time;
    const x = 18, y = 150, w = 190, h = 16;
    ctx.save();
    // dial
    const cx = x + 22, cy = y + 8, r = 22;
    ellipse(ctx, cx, cy + 2, r, r, INK, 0);
    ellipse(ctx, cx, cy, r, r, '#f6ecd0', 3);
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r - 3, Math.PI * .75 + Math.PI * 1.5 * .8, Math.PI * .75 + Math.PI * 1.5); ctx.closePath(); ctx.fillStyle = 'rgba(224,54,76,.55)'; ctx.fill();
    for (let i = 0; i <= 10; i++) { const a = Math.PI * .75 + Math.PI * 1.5 * i / 10; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); ctx.lineTo(cx + Math.cos(a) * (r - 7), cy + Math.sin(a) * (r - 7)); ctx.lineWidth = 1.5; ctx.strokeStyle = INK; ctx.stroke(); }
    const jit = red ? Math.sin(t * 50) * .04 : 0, na = Math.PI * .75 + Math.PI * 1.5 * v / 100 + jit;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(na) * (r - 5), cy + Math.sin(na) * (r - 5)); ctx.lineWidth = 3; ctx.strokeStyle = RED; ctx.stroke();
    ellipse(ctx, cx, cy, 3.5, 3.5, BRASS, 1.5);
    // bar
    const bx = x + 50, by = y + 1;
    rrect(ctx, bx, by, w, h, 7, '#2a2140', 3);
    const f = v / 100;
    ctx.save(); ctx.beginPath(); ctx.roundRect(bx + 2, by + 2, w - 4, h - 4, 5); ctx.clip();
    const g = ctx.createLinearGradient(bx, 0, bx + w, 0); g.addColorStop(0, '#c89040'); g.addColorStop(.78, '#ffb040'); g.addColorStop(.8, '#ff5a3a'); g.addColorStop(1, '#ff2a3a');
    ctx.fillStyle = g; ctx.fillRect(bx + 2, by + 2, (w - 4) * f, h - 4);
    ctx.fillStyle = 'rgba(224,54,76,.25)'; ctx.fillRect(bx + 2 + (w - 4) * .8, by + 2, (w - 4) * .2, h - 4);
    ctx.restore();
    ctx.fillStyle = INK; ctx.fillRect(bx + 2 + (w - 4) * .8 - 1, by + 2, 2, h - 4); ctx.fillRect(bx + 2 + (w - 4) * .4 - 1, by + 2, 2, h - 4);
    text(ctx, red ? (v > 93 ? 'VENT NOW!' : 'REDLINE') : 'KETTLE', bx + 8, by + h / 2 + 1, 11, red ? (Math.sin(t * 16) > 0 ? '#ffffff' : '#ffd0c0') : PAPER, 'left');
    text(ctx, `${Math.round(v)} PSI`, bx + w - 8, by + h / 2 + 1, 11, red ? '#ffd0c0' : PAPER, 'right');
    if (v >= 40) text(ctx, 'heavy: pressurized', bx + 6, by + h + 9, 10, '#bfe8ff', 'left');
    ctx.restore();
  },
});

// enemies can't see through steam clouds (vent dash, gaskets, the Matron's whistle)
const origFind = Enemy.prototype.findTarget;
Enemy.prototype.findTarget = function (scene) {
  const t = origFind.call(this, scene);
  if (t && isA3() && cloudBlocks(scene, this.x, this.y, t.x, t.y)) return null;
  return t;
};
bus.on('a3:hatOff', d => { const p = G.scene?.player; if (p) addPressure(p, GAIN.hat, 'hat'); });
bus.on('a3:trick', d => { const p = G.scene?.player; if (p) addPressure(p, GAIN.trick, 'trick'); });
bus.on('a3:catch', d => { const p = G.scene?.player; if (p) addPressure(p, GAIN.catch, 'catch'); });
bus.on('player:respawn', () => { const p = G.scene?.player; if (p) p.a3psi = 0; });
