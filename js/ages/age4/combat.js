// Age 4 gunfight model: PRESSURE (suppression) on enemies, COMPOSURE on Hugh, CROSSFIRE -> EXPOSED,
// MUZZLE CHECK (this age's parry: slap the barrel aside, disarm, riposte; HIJACK drones), COURTEOUS TAKEDOWNS
// (gun executions), Close Shaves, bullets vs cover, tracer colours, ammo drops, and the reticle HUD.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Projectile } from '../../core/projectile.js';
import { clamp, dist, dist2, angleTo, angleDiff, rand, TAU } from '../../core/math.js';
import { Player } from '../../combat/player.js';
import { Enemy, Lob } from '../../enemies/ai.js';
import { A4, S4, INK, PAPER, GOLD, RED, TEAL, wrap, deg, pick, segDist, hughBark, text } from './util.js';
import { coversOf, firstCoverOnSeg, snugProtects } from './cover.js';

export const CFG = {
  nearEnemy: 56, nearHugh: 48, pDecay: 18, pDelay: 1.2, pinned: 50, broken: 100, rattled: 4,
  compLossNear: 6, compLossHit: 12, compLossBoom: 25, compRecOpen: 30, compRecSnug: 55, compDelay: 1,
  xfAngle: deg(70), xfWindow: 1.5, xfSolo: 1.0, exposedT: 3,
  checkRange: 110, checkWin: .22, checkStam: 12, whiffStam: 20,
};
const QUIP = {
  check: ['Ah-ah. Not indoors.', 'Let me just move that for you.', 'Safety first! Yours, mostly.', 'I\'ll hold onto this pointing direction.', 'Muzzle discipline! Yours was lacking.'],
  hijack: ['Hello! You work for me now.', 'New hire! The benefits are excellent and entirely imaginary.', 'Drone, you\'re on my team now. Welcome aboard!'],
  exposed: ['Two perspectives! Very healthy.', 'Flanking! Like a hug, but worse.', 'Exposed! I apologize for the angle.'],
  exec: ['So sorry. You dropped this. It was you.', 'Thank you for your patience.', 'Complaint resolved.', 'Filed in triplicate.', 'Firm handshake administered.'],
  buffering: ['My visor is receiving a lot of feedback right now.', 'So many opinions, so many bullets.'],
  pinned: ['Ethics Subroutine suggests leaving. Snoozing for nine minutes.', 'Ethics Subroutine: have you considered not being shot?'],
  streak: ['Productivity is UP.', 'Three tickets closed in four seconds!', 'Synergy!'],
  broken: ['I didn\'t sign up for robots!', 'My mom said this job was safe!', 'NOPE. Nope nope.', 'Tell the sarge I quit!', 'Fall back! Fall all the way back!'],
  shave: ['Pardon me!', 'Excuse me, coming through!', 'So sorry, wrong lane!'],
};

// ================================================================ pressure (enemies)
export function nerveOf(e) { return e.def?.a4nerve ?? (e.flying ? 0 : 1); }
export function addPressure(e, amt, scene) {
  if (!e || e.dead || !e.isEnemyAI || e.team !== 'enemy' || amt <= 0) return;
  let m = nerveOf(e); if (m <= 0) return;
  if (e.a4rattledT > 0) m *= .5;
  if (e.a4exposedT > 0) m *= 1.5;
  if (e.a4aura > 0) m *= .5;
  e.a4p = Math.min(100, (e.a4p || 0) + amt * m); e.a4pT = CFG.pDelay;
  if (e.a4p >= CFG.broken && e.a4state !== 'broken') breakEnemy(e, scene);
  else if (e.a4p >= CFG.pinned && e.a4state !== 'pinned' && e.a4state !== 'broken') { e.a4state = 'pinned'; e.cancelAttack?.(); if (rand() < .4) e.bark?.('pinned', 1, true); }
}
function breakEnemy(e, scene) {
  e.a4state = 'broken'; e.cancelAttack?.(); e.a4brokenT = 1.2 + rand() * .4;
  e.ai.fleeT = e.a4brokenT; e.setState('flee'); e.a4wantCover = null;
  if (e.barkText !== undefined) { e.barkText = pick(QUIP.broken); e.barkT = 1.6; }
  scene?.floatText(e.x, e.y - (e.headH || 50) - 18, 'BROKEN!', '#ffc53d', 15, .9);
}
function tickPressure(e, dt) {
  if (e.a4rattledT > 0) e.a4rattledT -= dt;
  if (e.a4exposedT > 0) e.a4exposedT -= dt;
  if (e.a4disarmT > 0) e.a4disarmT -= dt;
  if (e.a4aura > 0) e.a4aura -= dt;
  if (e.a4state === 'broken') { e.a4brokenT -= dt; if (e.a4brokenT <= 0) { e.a4state = 'steady'; e.a4p = 40; e.a4rattledT = CFG.rattled; } return; }
  if (e.a4pT > 0) e.a4pT -= dt; else if (e.a4p > 0) e.a4p = Math.max(0, e.a4p - CFG.pDecay * dt);
  if (e.a4state === 'pinned' && e.a4p < CFG.pinned) e.a4state = 'steady';
}

// ================================================================ composure (Hugh)
const C = { lost: 0, quietT: 0, st: 0, warnT: 0 };
export const composure = C;
export function loseComposure(amt, p) {
  if (!A4() || amt <= 0) return;
  C.lost = Math.min(100, C.lost + amt * (G.state.settings?.easy ? .5 : 1) * (G.state.tech?.t4_composure ? .7 : 1)); C.quietT = CFG.compDelay;
  const st = C.lost >= 80 ? 2 : C.lost >= 40 ? 1 : 0;
  if (st > C.st) { G.sfx('ui_click'); if (st === 2) hughBark(pick(QUIP.pinned), 6); else if (st === 1 && rand() < .5) hughBark(pick(QUIP.buffering), 8); }
  C.st = st;
}
export function regainComposure(amt) { C.lost = Math.max(0, C.lost - amt); C.st = C.lost >= 80 ? 2 : C.lost >= 40 ? 1 : 0; }

// ================================================================ crossfire / exposed
function srcPos(spec, target) {
  if (spec.projectile) { const a = spec.projectile._a4; if (a) return { x: a.ox, y: a.oy }; return { x: spec.projectile.x - Math.cos(spec.projectile.angle) * 60, y: spec.projectile.y - Math.sin(spec.projectile.angle) * 60 }; }
  if (spec.kind === 'explosion' && spec.x != null) return { x: spec.x, y: spec.y };
  const o = spec.owner; if (o && o.x != null) return { x: o.x, y: o.y };
  return { x: spec.x ?? target.x, y: spec.y ?? target.y };
}
function srcKey(spec) {
  if (spec.a4src) return spec.a4src;
  if (spec.kind === 'explosion') return spec; // every blast is its own angle
  return spec.owner || spec;
}
function crossfire(target, spec, scene) {
  const now = G.time, sp = srcPos(spec, target), a = angleTo(target.x, target.y, sp.x, sp.y), key = srcKey(spec);
  const L = target.a4xf || (target.a4xf = []);
  for (let i = L.length - 1; i >= 0; i--) if (now - L[i].t > CFG.xfWindow) L.splice(i, 1);
  let trig = false;
  for (const h of L) { const far = Math.abs(angleDiff(h.a, a)) >= CFG.xfAngle; if (!far) continue; if (h.key !== key || now - h.t <= CFG.xfSolo) { trig = true; break; } }
  L.push({ key, a, t: now }); if (L.length > 8) L.shift();
  if (trig) {
    const was = target.a4exposedT > 0; target.a4exposedT = CFG.exposedT;
    if (!was) {
      G.sfx('ui_open', { pitch: 1.6 }); scene.floatText(target.x, target.y - (target.headH || 50) - 22, 'EXPOSED!', '#ffffff', 17, 1);
      if (target.team === 'enemy') { S4().exposed = (S4().exposed || 0) + 1; if (rand() < .35) hughBark(pick(QUIP.exposed), 6); }
      else if (target === scene.player) scene.floatText(target.x, target.y - 70, 'FLANKED!', RED, 18, 1);
    }
  }
}

// ================================================================ projectiles: init, near misses, cover
function initShot(p, scene) {
  const o = p.owner, a = p._a4 = { ox: p.x, oy: p.y, nm: new Set(), skip: new Set(), comp: false, shaved: false };
  if (o && o.snugCover) a.skip.add(o.snugCover);
  if (o && scene.a4covers) for (const c of scene.a4covers) if (!c.dead && !c.K?.tall && c.edgeDist(o.x, o.y) < (o.r || 14) + 34) a.skip.add(c); // shooting over what you're leaning on
  if (p.team === 'player' && o === scene.player) {
    const w = o.weapon || {};
    a.pressure = (w.a4pressure ?? 8) / (w.pellets || 1) * (w.pellets ? 1.6 : 1);
    if (w.a4pellet) p.a4pellet = true;
    p.color = w.a4color || '#7ff6ff';
    if (w.a4explode) { p.explode = { r: w.a4explode.r, dmg: p.dmg, poise: w.a4explode.poise ?? 200, knock: 520 }; p.a4rocket = true; }
    if (w.a4coverPierce) a.coverPierce = w.a4coverPierce;
    if (o.snugCover && !o.aiming) { // blind fire: wilder and weaker, but full pressure
      const da = (rand() - .5) * .22; p.angle += da; p.vx = Math.cos(p.angle) * p.speed; p.vy = Math.sin(p.angle) * p.speed; p.dmg *= .6; a.blind = true;
    }
    if (C.st >= 1 && !p.a4rocket) { const da = (rand() - .5) * (C.st === 2 ? .12 : .06); p.angle += da; p.vx = Math.cos(p.angle) * p.speed; p.vy = Math.sin(p.angle) * p.speed; }
  } else if (p.team === 'player' && o && o.a4source) { // drones, Nana, hijacked help
    a.pressure = o.a4pressure ?? 5; p.color = o.a4tracer || '#ffc53d';
  } else if (p.team === 'enemy' && o) {
    if (o.a4state === 'pinned' || o.a4state === 'broken') { const da = (rand() - .5) * .9; p.angle += da; p.vx = Math.cos(p.angle) * p.speed; p.vy = Math.sin(p.angle) * p.speed; a.wild = true; }
    if (!o.isBoss && p.look === 'bullet') p.glow = '#ff7a4a';
    if ((p.z || 0) > 30 || o.flying) a.high = true;
  }
}
function nearMisses(p, scene, x0, y0, x1, y1) {
  const a = p._a4;
  if (p.team === 'player') {
    if (!a.pressure) return;
    for (const e of scene.entities) {
      if (!e.isEnemyAI || e.dead || e.team !== 'enemy' || a.nm.has(e)) continue;
      if (Math.abs(e.x - x0) > 400 && Math.abs(e.x - x1) > 400) continue;
      const s = segDist(e.x, e.y, x0, y0, x1, y1); if (s.d > CFG.nearEnemy) continue;
      a.nm.add(e); addPressure(e, a.pressure, scene);
    }
    // shoot lobbed grenades out of the air ("Return to sender!")
    for (const l of scene.entities) {
      if (!l.isLob || l.dead || l.team !== 'enemy' || l.a4shot) continue;
      if (l.t > l.T * .55) continue;
      const s = segDist(l.x, l.y, x0, y0, x1, y1); if (s.d > 16) continue;
      l.a4shot = true; l.team = 'player'; l.owner = scene.player; l.tx = l.x; l.ty = l.y; l.land(scene); scene.floatText(l.x, l.y - 40, 'RETURN TO SENDER!', GOLD, 15, 1); p.expire(scene, true); return;
    }
  } else if (p.team === 'enemy') {
    const pl = scene.player; if (!pl || pl.dead || a.comp) return;
    const s = segDist(pl.x, pl.y, x0, y0, x1, y1); if (s.d > CFG.nearHugh) return;
    // close shave: rolling through a round early in the i-frames
    if (pl.state === 'roll' && pl.stateT < .18 && s.d < 30 && !a.shaved && pl._a4shaveRoll !== pl.roll) {
      a.shaved = true; pl._a4shaveRoll = pl.roll; pl.stamina = Math.min(pl.maxStamina, pl.stamina + 10); regainComposure(15);
      scene.floatText(pl.x, pl.y - 60, pick(QUIP.shave), '#7ff6ff', 14, .8); G.sfx('dodge', { pitch: 1.4 });
    }
    if (s.d > pl.r + p.r + 2) { a.comp = true; const prot = pl.snugCover && !pl.aiming && snugProtects(pl, a.ox, a.oy); loseComposure(CFG.compLossNear * (prot ? .4 : 1) * (o_isMob(p) ? 1.3 : 1), pl); }
  }
}
const o_isMob = p => p.owner?.kind === 'mobster';
function hitCover(p, c, scene) {
  const a = p._a4;
  if (a.high && !a.highRolled?.has(c)) { (a.highRolled ||= new Set()).add(c); if (rand() < .5) { a.skip.add(c); return false; } } // drones shoot over half the time
  const mult = p.team === 'enemy' && p.owner?.isBoss ? 1.4 : 1;
  c.damage(p.dmg * mult, p.a4pellet ? 'pellet' : p.kind, scene, { x: p.x, y: p.y, angle: p.angle });
  if (p.team === 'player' && a.pressure) for (const e of scene.entities) if (e.isEnemyAI && e.snugCover === c && !a.nm.has(e)) { a.nm.add(e); addPressure(e, a.pressure, scene); }
  if (c.mat === 'paper' && !p.a4rocket) { a.skip.add(c); p.dmg *= .5; return false; } // concealment, not cover
  if (a.coverPierce > 0 && (c.mat === 'glass' || c.mat === 'paper' || c.mat === 'wood')) { a.coverPierce--; a.skip.add(c); return false; }
  G.fx('impact', scene, p.x, p.y, { kind: p.kind, angle: p.angle + Math.PI, color: p.color });
  if (p.a4rocket) p.a4coverHit = c;
  p.expire(scene, true); return true;
}
wrap(Projectile.prototype, 'update', 'gunfight', orig => function (dt, scene) {
  if (!A4() || this.dead || !scene?.entities) return orig.call(this, dt, scene);
  if (!this._a4) initShot(this, scene);
  const x0 = this.x, y0 = this.y, x1 = x0 + this.vx * dt, y1 = y0 + this.vy * dt;
  nearMisses(this, scene, x0, y0, x1, y1); if (this.dead) return;
  if (scene.a4covers?.length) {
    const h = firstCoverOnSeg(scene, x0, y0, x1, y1, this._a4.skip, Math.min(4, this.r * .5));
    if (h) {
      if (h.t > .001) { orig.call(this, dt * h.t, scene); if (this.dead) return; }
      if (hitCover(this, h.c, scene)) return;
      return orig.call(this, dt * (1 - h.t), scene);
    }
  }
  return orig.call(this, dt, scene);
});

// ================================================================ hits on enemies / Hugh
function coverSave(target, info, scene) {
  const pr = info.projectile; if (!pr || !pr._a4) return null;
  const c = snugProtects(target, pr._a4.ox, pr._a4.oy); if (!c) return null;
  if (c.mat === 'paper') return null;
  c.damage(info.dmg || 0, pr.a4pellet ? 'pellet' : info.kind, scene, { x: pr.x, y: pr.y, angle: pr.angle });
  if (pr.team === 'player' && pr._a4.pressure) addPressure(target, pr._a4.pressure, scene);
  G.fx('impact', scene, pr.x, pr.y, { kind: info.kind, angle: pr.angle + Math.PI });
  pr.expire(scene, true);
  return { hit: false, blocked: true, cover: true };
}
const SHIELDS = new Set(['riot_shield']);
wrap(Enemy.prototype, 'onBeforeHit', 'gunfight', orig => function (info, scene) {
  if (!A4() || this.team !== 'enemy') return orig.call(this, info, scene);
  if (this.a4exposedT > 0) {
    info.poise = (info.poise ?? info.dmg ?? 0) * 2;
    const ar = this.armor || 0; if (ar > 0) info.dmg = (info.dmg || 0) * (1 - ar / 2) / (1 - ar);
    if (SHIELDS.has(this.kind) || this.def?.a4shield) return null; // the flanking angle ignores the shield
  }
  if (info.projectile && !this.atk) { const r = coverSave(this, info, scene); if (r) return r; }
  return orig.call(this, info, scene);
});
wrap(Player.prototype, 'onBeforeHit', 'gunfight', orig => function (info, scene) {
  if (!A4() || this.dying) return orig.call(this, info, scene);
  if (info.projectile && !this.aiming && this.snugCover && !(this.a4exposedT > 0)) { const r = coverSave(this, info, scene); if (r) { loseComposure(CFG.compLossNear * .4, this); return r; } }
  if (this.a4exposedT > 0) info.poise = (info.poise ?? info.dmg ?? 0) * 2;
  return orig.call(this, info, scene);
});
bus.on('hit', ({ scene, target, spec, res }) => {
  if (!A4() || !res?.hit || !target || !scene?.entities) return;
  if (target.team === 'enemy' && target.isEnemyAI && spec.owner && spec.owner.team === 'player') {
    const pr = spec.projectile; if (pr?._a4?.pressure) addPressure(target, pr._a4.pressure * 1.5, scene); else if (!pr) addPressure(target, spec.kind === 'explosion' ? 50 : 10, scene);
    crossfire(target, spec, scene);
    if (target.isBoss && spec.owner?.a4hijacked) target.a4temper?.(10, 'drone');
  } else if (target.isBoss && spec.owner?.team === 'player') crossfire(target, spec, scene);
  else if (target === scene.player && spec.owner && spec.owner.team === 'enemy') {
    loseComposure(spec.kind === 'explosion' ? CFG.compLossBoom : CFG.compLossHit, target); crossfire(target, spec, scene);
  }
});
// explosions near Hugh rattle him even when they miss
wrap(Projectile.prototype, 'expire', 'gunfight', orig => function (scene, impact) {
  const was = this.dead; const r = orig.call(this, scene, impact);
  if (!was && A4() && this.explode && scene?.player && this.team === 'enemy' && dist(this.x, this.y, scene.player.x, scene.player.y) < 160) loseComposure(CFG.compLossBoom * .6, scene.player);
  return r;
});

// ================================================================ enemy behaviour hooks (pinned, broken, disarmed)
wrap(Enemy.prototype, 'update', 'gunfight', orig => function (dt, scene) {
  if (!A4()) return orig.call(this, dt, scene);
  tickPressure(this, dt);
  if (this.a4hijackT != null) return hijackUpdate(this, dt, scene, orig);
  if (this.a4state === 'pinned' && !this.atk && this.state === 'chase') {
    // cower: hold position behind cover, face the threat, maybe blind-fire
    this.tickActor(dt); if (this.barkT > 0) this.barkT -= dt; if (this.barkCd > 0) this.barkCd -= dt;
    for (const k in this.ai.cd) if (this.ai.cd[k] > 0) this.ai.cd[k] -= dt; if (this.ai.gcd > 0) this.ai.gcd -= dt; this.shotAgo += dt;
    this.drive(0, 0, 0, dt, 12); const t = this.ai.target; if (t) this.faceToward(t.x, t.y, 4, dt);
    this.a4blindT = (this.a4blindT ?? 1.5) - dt;
    if (this.a4blindT <= 0 && t && !t.dead && !(this.a4disarmT > 0)) { this.a4blindT = 1.6 + rand() * 1.4; const a = this.def.attacks.find(x => x.type === 'shoot'); if (a && (!this.def.mag || this.mag > 0)) this.startAttack(a, scene); }
    return;
  }
  return orig.call(this, dt, scene);
});
wrap(Enemy.prototype, 'chooseAttack', 'gunfight', orig => function (d, scene, t) {
  if (!A4()) return orig.call(this, d, scene, t);
  if (this.a4disarmT > 0) { const list = this.def.attacks.filter(a => a.type !== 'shoot' && a.type !== 'beam' && a.type !== 'lob' && !(this.ai.cd[a.id] > 0) && d >= a.range[0] && d <= a.range[1] + 70); return list.length ? list[Math.floor(rand() * list.length)] : null; }
  return orig.call(this, d, scene, t);
});

// ================================================================ hijacked drones
function hijack(e, scene) {
  e.cancelAttack?.(); e.team = 'player'; e.a4hijackT = 10; e.a4hijacked = true; e.tags.add('ally'); e.a4source = true; e.a4pressure = 5; e.a4tracer = '#ffc53d';
  e.ai.target = null; e.setState('idle'); e.loot = null; e.hp = e.maxHp; e.a4p = 0;
  G.fx('sparks', scene, e.x, e.y - 40, { n: 18, color: '#ffc53d' }); scene.floatText(e.x, e.y - 70, 'HIJACKED!', GOLD, 18, 1.2);
  hughBark(pick(QUIP.hijack), 2);
}
function hijackUpdate(e, dt, scene, orig) {
  e.a4hijackT -= dt;
  if (e.a4hijackT > 0) { const r = orig.call(e, dt, scene); if (rand() < dt * 4) G.fx('sparks', scene, e.x, e.y - (e.z || 40), { n: 1, color: '#ffc53d' }); return r; }
  // time's up: kamikaze into the nearest enemy
  e.tickActor(dt);
  if (!e.a4dive) { e.a4dive = scene.nearest(e.x, e.y, x => x.team === 'enemy' && !x.dead && x.hp != null, 700) || { x: e.x + Math.cos(e.face) * 120, y: e.y + Math.sin(e.face) * 120 }; e.a4diveT = 1.4; e.bark?.('dive', 1, true); }
  e.a4diveT -= dt; const t = e.a4dive; e.moveToward(t.x, t.y, 420, dt, 10); e.face = angleTo(e.x, e.y, t.x, t.y);
  if (dist(e.x, e.y, t.x, t.y) < 30 || e.a4diveT <= 0) {
    G.fx('explosion', scene, e.x, e.y, { r: 60 }); G.sfx('explosion'); scene.shake(6, .25);
    scene.hit({ owner: e, team: 'player', shape: 'circle', x: e.x, y: e.y, r: 60, dmg: 40, poise: 80, knock: 380, kind: 'explosion', hitSet: new Set() });
    e.loot = null; e.dead = true;
  }
}

// ================================================================ Hugh: muzzle check, executions, composure effects
const EXEC = {
  pistol: { id: 'exec', name: 'Pistol-whip', dmg: 40, kind: 'blunt', riposteMult: 3 },
  rifle: { id: 'exec', name: 'Rifle butt', dmg: 46, kind: 'blunt', riposteMult: 3 },
  shotgun: { id: 'exec', name: 'Complaint resolved', dmg: 50, kind: 'blunt', riposteMult: 3 },
  smg: { id: 'exec', name: 'Filed in triplicate', dmg: 42, kind: 'blunt', riposteMult: 3 },
};
const HATCH = { id: 'exec', name: 'Hatch Knock', dmg: 110, kind: 'blunt', riposteMult: 3 };
const famOf = w => w.a4family || (w.id === 'shotgun' ? 'shotgun' : w.id === 'smg' || w.id === 'lmg' ? 'smg' : w.id === 'rifle' || w.id === 'marksman' || w.id === 'launcher' ? 'rifle' : 'pistol');
function threatsNear(p, scene) {
  const out = [];
  for (const e of scene.entities) {
    if (e.dead || e.team !== 'enemy' || e === p) continue;
    if (e.a4tell && e.a4tell.live) { const T = e.a4tell; if (dist(p.x, p.y, T.x, T.y) <= T.range) out.push({ e, rem: T.at - scene.time, custom: T }); continue; }
    if (!e.atk || !e.isEnemyAI || e.atk.phase !== 'windup' || e.atk.a.a4noCheck) continue;
    if (dist(p.x, p.y, e.x, e.y) > CFG.checkRange + (e.flying ? 70 : 0) + e.r + p.r) continue;
    out.push({ e, rem: e.atk.dur - e.atk.t });
  }
  return out;
}
function muzzleCheck(p, scene) {
  const th = threatsNear(p, scene); if (!th.length) return false;
  const win = CFG.checkWin * (G.state.settings?.easy ? 1.35 : 1);
  const ok = th.filter(h => h.rem <= win + (h.custom?.lenient || 0) && h.rem >= -.04).sort((a, b) => a.rem - b.rem)[0];
  if (!ok && !th.some(h => h.rem < .6 && h.rem > 0)) return false; // just aiming, nobody close to firing
  if (!ok) { // whiff
    p.spend(CFG.whiffStam); p.fireCD = Math.max(p.fireCD || 0, .4); p.a4whiffT = .4; scene.floatText(p.x, p.y - 56, 'too early!', '#c8c0d8', 13, .6); G.sfx('swing'); return true;
  }
  const e = ok.e, mx = (p.x + e.x) / 2, my = (p.y + e.y) / 2;
  p.spend(CFG.checkStam); G.hitstop(.08); scene.shake(6, .2); G.sfx('parry'); G.fx('parry', scene, mx, my - 18, { angle: angleTo(p.x, p.y, e.x, e.y) });
  p.parryFlash = .3; regainComposure(20); S4().checks = (S4().checks || 0) + 1;
  if (ok.custom) { ok.custom.onCheck?.(p, scene); return true; }
  if (e.kind === 'drone' && !e.isBoss) { hijack(e, scene); return true; }
  e.cancelAttack?.(); e.a4disarmT = 2; e.stagger(1.0); e.riposteT = 1.3; e.a4p = Math.min(100, (e.a4p || 0) + 25);
  scene.floatText(p.x, p.y - 60, 'MUZZLE CHECK!', GOLD, 19, 1); hughBark(pick(QUIP.check), 3);
  bus.emit('a4:muzzlecheck', { e, scene });
  return true;
}
function tryExecution(p, scene) {
  let best = null, bd = 1e9;
  for (const e of scene.entities) {
    if (e.dead || !(e.riposteT > 0) || !(e.staggerT > 0) || !scene.hostile(p, e) || e.hp == null || e.isCover) continue;
    const d = dist(p.x, p.y, e.x, e.y) - e.r; if (d > 70 || d > bd) continue; bd = d; best = e;
  }
  if (!best) return false;
  input.consume('light'); p.cancelReloadA4?.();
  p.startRiposte(scene, best); if (p.atk) p.atk.def = best.isBoss ? HATCH : EXEC[famOf(p.weapon)] || EXEC.pistol;
  if (best.isBoss) { setTimeout(() => hughBark('Knock knock!', 1), 50); best.say?.('WHAT?!', 1); }
  S4().execs = (S4().execs || 0) + 1; C.lost = 0; C.st = 0;
  if (!best.isBoss) setTimeout(() => hughBark(pick(QUIP.exec), 1), 350);
  return true;
}
wrap(Player.prototype, 'update', 'gunfight', orig => function (dt, scene) {
  if (!A4() || this.dying) return orig.call(this, dt, scene);
  const ctl = !this.frozen && input.enabled && !G.paused, gun = this.weapon && this.weapon.type !== 'melee';
  if (this.a4exposedT > 0) this.a4exposedT -= dt;
  if (this.a4whiffT > 0) this.a4whiffT -= dt;
  if (ctl && gun && this.state === 'free') {
    if (input.pressed('block')) muzzleCheck(this, scene);
    if (input.pressed('light') && tryExecution(this, scene)) { }
  }
  const st0 = this.stamina;
  const r = orig.call(this, dt, scene);
  // composure recovery & effects
  if (C.quietT > 0) C.quietT -= dt; else if (C.lost > 0) regainComposure((this.snugCover ? CFG.compRecSnug : CFG.compRecOpen) * dt);
  if (C.st >= 1) { if (this.stamina > st0) this.stamina -= (this.stamina - st0) * .25; if (gun) this.bloom = Math.max(this.bloom || 0, C.st === 2 ? .07 : .04); }
  // snug reload is a little faster
  if (this.reloading && this.snugCover) this.reloadT += dt * .15;
  return r;
});
wrap(Player.prototype, 'updateAim', 'gunfight', orig => function (scene, mv, moving) {
  const r = orig.call(this, scene, mv, moving);
  if (A4() && C.st === 2 && !this.lockTarget) this.aim += Math.sin(G.time * TAU * 1.4) * deg(3);
  return r;
});
// heal faster while snug
wrap(Player.prototype, 'updateHeal', 'gunfight', orig => function (dt, scene, mv) { if (A4() && this.snugCover) this.stateT += dt * .5; return orig.call(this, dt, scene, mv); });

// kills: composure, streaks, last-kill slow-mo, ammo drops
let streak = [];
bus.on('enemy:killed', ({ scene, e, spec }) => {
  if (!A4() || !scene?.player) return; const p = scene.player;
  regainComposure(30); S4().kills = (S4().kills || 0) + 1;
  const now = G.time; streak = streak.filter(t => now - t < 4); streak.push(now);
  if (streak.length === 3) hughBark(pick(QUIP.streak), 2);
  // leadership vacuum etc. handled by enemy defs; ammo drops for gun-toting enemies
  if (e?.def?.attacks?.some(a => a.type === 'shoot') && rand() < .6 && R.weaponsApi?.giveAmmo) {
    const fam = e.def.a4ammo || 'rounds', n = fam === 'shot' ? 3 + (rand() * 3 | 0) : 8 + (rand() * 10 | 0);
    const got = R.weaponsApi.giveAmmo(fam, n); if (got > 0) scene.floatText(e.x, e.y - 20, `+${got} ${fam === 'shot' ? 'shells' : 'rounds'}`, '#ffc53d', 12, 1);
  }
  const left = scene.entities.some(o => o !== e && !o.dead && o.team === 'enemy' && o.isEnemyAI && o.engaged && dist2(o.x, o.y, p.x, p.y) < 700 * 700);
  if (!left && e?.engaged !== false && (spec?.owner === p || spec?.projectile?.owner === p)) G.slowmo(.4, .5);
});

// ================================================================ HUD: reticle, composure ring, pressure marks, exposed outlines
R.systems.push({
  id: 'a4_gunfight',
  update(dt, scene) { if (!A4()) return; if (!scene.player) return; },
  drawWorld(ctx, scene) {
    if (!A4()) return; const v = scene.view(), t = scene.time;
    for (const e of scene.entities) {
      if (e.dead || e.x < v.x0 || e.x > v.x1 || e.y < v.y0 || e.y > v.y1) continue;
      if (e.a4exposedT > 0 && e.team === 'enemy') {
        const pulse = .5 + .5 * Math.sin(t * 18); ctx.save(); ctx.globalAlpha = .55 + .45 * pulse; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 + pulse * 2;
        ctx.beginPath(); ctx.ellipse(e.x, e.y - (e.z || 0) - (e.headH || 46) * .45, e.r * 1.5, (e.headH || 46) * .62, 0, 0, TAU); ctx.stroke(); ctx.restore();
        text(ctx, '!?', e.x, e.y - (e.z || 0) - (e.headH || 46) - 30, 18, '#ffffff', 'display');
      }
      if (!e.isEnemyAI || e.team !== 'enemy' || !(e.a4p > 2)) continue;
      const top = e.y - (e.z || 0) - (e.headH || 46) - 12, w = 30;
      ctx.fillStyle = INK; ctx.fillRect(e.x - w / 2 - 1, top - 1, w + 2, 5); ctx.fillStyle = e.a4state === 'broken' ? GOLD : e.a4state === 'pinned' ? '#c8c0d8' : '#8a8098'; ctx.fillRect(e.x - w / 2, top, w * e.a4p / 100, 3);
      if (e.a4state === 'pinned') { ctx.strokeStyle = '#c8c0d8'; ctx.lineWidth = 2; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * .7, k = (t * 3 + i * .33) % 1; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.moveTo(e.x + Math.cos(a) * (10 + k * 8), top - 6 + Math.sin(a) * (6 + k * 8)); ctx.lineTo(e.x + Math.cos(a) * (16 + k * 8), top - 6 + Math.sin(a) * (10 + k * 8)); ctx.stroke(); } ctx.globalAlpha = 1; ctx.fillStyle = '#8ad8ff'; ctx.beginPath(); ctx.ellipse(e.x + 12, top + 12 + (t * 30 % 10), 2, 3, 0, 0, TAU); ctx.fill(); }
      if (e.a4disarmT > 0) text(ctx, 'disarmed', e.x, top - 10, 10, '#c8c0d8');
    }
    // hijacked drone halo
    for (const e of scene.entities) if (e.a4hijacked && !e.dead) { ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.globalAlpha = .7; ctx.beginPath(); ctx.ellipse(e.x, e.y - (e.z || 0) - 8, 20, 8, 0, 0, TAU); ctx.stroke(); ctx.restore(); if (e.a4hijackT > 0) text(ctx, Math.ceil(e.a4hijackT) + 's', e.x, e.y - (e.z || 0) - 34, 11, GOLD); }
  },
  drawScreen(ctx, scene) {
    if (!A4()) return; const p = scene.player; if (!p || p.dying || !p.weapon || p.weapon.type === 'melee' || input.usingPad || input.usingTouch) return;
    if (G.paused) return;
    const d = p.weapon, mx = input.mouse.sx, my = input.mouse.sy; if (!mx && !my) return;
    const zoom = scene.cam.zoom || 1, spread = d.type === 'ranged' ? (p.aiming ? d.aimSpread || 0 : d.spread || 0) + (p.bloom || 0) : 0;
    const R0 = clamp(Math.tan(spread / 2) * (p.aimDist || 200) * zoom, 4, 90) + 9;
    ctx.save(); ctx.translate(mx, my);
    // composure ring
    if (C.lost > 1) { ctx.strokeStyle = C.st === 2 ? RED : C.st === 1 ? GOLD : 'rgba(255,255,255,.5)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R0 + 9, -Math.PI / 2, -Math.PI / 2 + TAU * C.lost / 100); ctx.stroke(); }
    // spread circle + ticks
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = p.snugCover && !p.aiming ? '#c8c0d8' : '#7ff6ff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, R0, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R0 - 4), Math.sin(a) * (R0 - 4)); ctx.lineTo(Math.cos(a) * (R0 + 4), Math.sin(a) * (R0 + 4)); ctx.stroke(); }
    ctx.fillStyle = '#fff'; ctx.fillRect(-1.5, -1.5, 3, 3);
    // reload arc
    if (p.reloading && p.reloadDur) { ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, R0 + 16, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p.reloadT / p.reloadDur, 0, 1)); ctx.stroke(); }
    // ammo + status
    if (d.type === 'ranged' && d.mag) { ctx.font = '900 12px Nunito'; ctx.textAlign = 'left'; ctx.lineWidth = 3; ctx.strokeStyle = INK; const s = `${p.mag ?? 0}/${p.reserve ?? 0}`; ctx.strokeText(s, R0 + 8, R0 + 6); ctx.fillStyle = (p.mag || 0) <= Math.ceil(d.mag / 4) ? RED : PAPER; ctx.fillText(s, R0 + 8, R0 + 6); }
    const tag = C.st === 2 ? 'PINNED: BUFFERING...' : C.st === 1 ? 'BUFFERING...' : p.snugCover ? (p.aiming ? 'PEEKING' : 'SNUG (blind fire)') : '';
    if (tag) text(ctx, tag, 0, -R0 - 16, 11, C.st ? (C.st === 2 ? '#ff9aa8' : GOLD) : '#c8f6ff');
    if (p.a4exposedT > 0) text(ctx, 'FLANKED!', 0, R0 + 24, 12, '#ff9aa8');
    const lt = p.lockTarget; if (lt && lt.a4exposedT > 0) text(ctx, 'TARGET EXPOSED', 0, R0 + 38, 11, '#fff');
    ctx.restore();
  },
});
export { hijack, muzzleCheck, crossfire };
