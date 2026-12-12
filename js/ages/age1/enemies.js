// Feudal enemy upgrades (design/combat/02-feudal.md §4.3, §7). Applied only to enemies spawned while age === 1:
// plates on knights and men-at-arms, sergeant/handler variants, BRACE, shieldwalls, pavises, knight feints & slow
// turning, war-dog latch, wyvern wing damage & grounding, crossbow crank resets. Everything wraps the shared
// Enemy prototype and is gated on e.a1 (set only here), so other ages are untouched.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Entity } from '../../core/entity.js';
import { Enemy } from '../../enemies/ai.js';
import { Player } from '../../combat/player.js';
import { angleDiff, angleTo, dist, dist2, rand, clamp, TAU } from '../../core/math.js';
import { A1, F, TEAL, RED, YELLOW, GOLD, INK, WHITE, pick, hughBark, scanMsg, label, burst } from './common.js';
import { addPlates, plateHit, hasPlates, inRecovery } from './plates.js';
import { ensureGroup, updateYield, drawYield, hitYielder, hitMorale, members } from './morale.js';

// ---------------------------------------------------------------- spawn-time setup
const SETUP = {
  man_at_arms(e, o) {
    addPlates(e, { helm: 40 }); e.armor = .05; e.resist = {}; e.maxHp = e.hp = Math.round(e.maxHp * 1.1);
    if (o.variant === 'sergeant') makeSergeant(e); else if (o.variant === 'handler') makeHandler(e);
  },
  crossbowman(e) { e.a1.pavise = true; },
  knight_heavy(e, o) {
    addPlates(e, { helm: 60, front: 140, back: 90 }); e.armor = .08; e.resist = { fire: 1 };
    e.a1.turn = 2.2; e.a1.feint = !!(G.flag('a1_knight_duel_done') || o.feint);
    e.plateColor = '#c8d0dc';
  },
  war_dog(e) { e.a1.dog = true; },
  wyvern(e) { e.a1.wyvern = { wing: 0, hits: 0, groundT: 0 }; e.a1.noYield = true; },
  bandit(e) { e.maxHp = e.hp = Math.round(e.maxHp * 1.15); },
};
export function makeSergeant(e) { e.a1.sergeant = true; e.name = 'Sergeant'; e.maxHp = e.hp = Math.round(e.maxHp * 1.25); e.maxPoise = e.poise = e.maxPoise * 1.25; e.platePoise0 = e.maxPoise; }
export function makeHandler(e) { e.a1.handler = true; e.name = 'Dog Handler'; }
for (const id of Object.keys(SETUP)) {
  const base = R.enemies[id]; if (!base) continue;
  R.enemies[id] = (scene, x, y, opts = {}) => {
    const e = base(scene, x, y, opts);
    if (e && A1() && !e.a1) { try { e.a1 = { kind: id }; SETUP[id](e, opts || {}, scene); } catch (err) { console.error('[age1 enemy]', id, err); } }
    return e;
  };
}

// ---------------------------------------------------------------- prototype wraps (gated on e.a1)
const oUpdate = Enemy.prototype.update, oBefore = Enemy.prototype.onBeforeHit, oDraw = Enemy.prototype.draw,
  oStart = Enemy.prototype.startAttack, oParried = Enemy.prototype.onParried, oHandle = Enemy.prototype.handleHits, oAlert = Enemy.prototype.alertTo;

Enemy.prototype.update = function (dt, scene) {
  const a = this.a1; if (!a) return oUpdate.call(this, dt, scene);
  if (this.a1y) return updateYield(this, dt, scene);
  if (a.dummy) { this.tickActor(dt); this.vx = this.vy = 0; this.atk = null; if (this.hp < this.maxHp * .3) this.hp = this.maxHp; return; }
  if (a.latched) return updateLatch(this, dt, scene);
  if (this.a1dazeT > 0) this.a1dazeT -= dt;
  if (a.braceT > 0 || a.braceRec > 0) return updateBrace(this, dt, scene);
  if (a.guardT > 0) a.guardT -= dt;
  if (a.wallBreakT > 0) a.wallBreakT -= dt;
  const f0 = this.face;
  oUpdate.call(this, dt, scene);
  // slow-turning knights: flanking is a verb
  if (a.turn && this.staggerT <= 0) { const d = angleDiff(f0, this.face); if (Math.abs(d) > a.turn * dt) this.face = f0 + Math.sign(d) * a.turn * dt; }
  if (this.dead) return;
  feudalTick(this, dt, scene);
  if (a.hook) { try { a.hook(this, dt, scene); } catch (err) { console.error('[age1 hook]', err); a.hook = null; } }
};
Enemy.prototype.onBeforeHit = function (info, scene) {
  const a = this.a1; if (!a) return oBefore.call(this, info, scene);
  if (this.a1y) { hitYielder(this, info, scene); return oBefore.call(this, info, scene); }
  const fromPlayer = info.owner?.team === 'player' || info.team === 'player';
  if (fromPlayer) {
    // crossbowman mid-crank: a sling stone (or any hit) resets the crank
    if (this.kind === 'crossbowman' && this.state === 'reload' && this.ai?.reloadStarted && info.kind === 'blunt') {
      this.ai.reloadT = (this.def.reload || 1.9) + .4; scene.floatText(this.x, this.y - 64, 'CRANK RESET!', TEAL, 14, .9);
      this.barkText = 'Oh, come ON. Back to zero.'; this.barkT = 1.6;
    }
    // shieldwall / shield cover: front blocks unless pried, hammered or flanked
    const r = shieldBlock(this, info, scene); if (r) return r;
    // wyvern wings
    if (a.wyvern && (this.z || 0) > 18 && (info.projectile || info.kind === 'pierce')) wingHit(this, info, scene);
    // knights keep hyper-armor while swinging unless 2+ plates are gone
    if (this.kind === 'knight_heavy' && this.atk && this.atk.phase !== 'recover' && hasPlates(this)) {
      const gone = ['helm', 'front', 'back'].filter(z => this.plates[z] <= 0).length;
      if (gone < 2) info.poise = (info.poise ?? info.dmg ?? 0) * .25;
    }
  }
  plateHit(this, info, scene);
  return oBefore.call(this, info, scene);
};
Enemy.prototype.draw = function (ctx, scene) {
  const a = this.a1; if (!a) return oDraw.call(this, ctx, scene);
  if (this.a1y) return drawYield(ctx, this, scene.time, oDraw, scene);
  if (this.alpha != null && this.alpha < 1) { ctx.save(); ctx.globalAlpha = this.alpha; oDraw.call(this, ctx, scene); ctx.restore(); }
  else oDraw.call(this, ctx, scene);
  drawExtras(ctx, this, scene);
};
Enemy.prototype.startAttack = function (atk, scene) {
  const a = this.a1;
  if (a?.braceT > 0) return;
  oStart.call(this, atk, scene);
  if (!a || !this.atk) return;
  // delayed overhead feint: two glints, holds 0.5 s longer
  if (a.feint && atk.id === 'judgement' && rand() < .5) { this.atk.dur += .5; this.telegraph += .5; a.feintT = this.atk.dur; this.barkText = 'Wait for it...'; this.barkT = 1; }
  if (this.kind === 'man_at_arms' && a.sergeant && rand() < .25) sergeantShout(this, scene);
};
Enemy.prototype.onParried = function (a1, a2) {
  oParried.call(this, a1, a2);
  if (this.a1 && A1()) { const scene = a1?.entities ? a1 : a2; if (scene?.entities) hitMorale(scene, this.group, -5, 'parry'); }
};
Enemy.prototype.handleHits = function (scene, A, res) {
  oHandle.call(this, scene, A, res);
  if (!this.a1?.dog || this.dead || !this.atk && !A) return;
  for (const h of res || []) { const p = h.target; if (p !== scene.player || !h.res?.hit || h.res.blocked || p.a1latch || p.dying) continue;
    const behind = Math.abs(angleDiff(p.face, angleTo(p.x, p.y, this.x, this.y))) > 1.9;
    if (behind || p.stamina < 30) startLatch(this, p, scene); }
};
Enemy.prototype.alertTo = function (t, scene, delay, share) {
  const was = this.engaged;
  oAlert.call(this, t, scene, delay, share);
  if (!this.a1 || was || !this.engaged) return;
  ensureGroup(this, scene);
  if (this.a1.pavise && !this.a1.paviseDone && t) { this.a1.paviseDone = true; placePavise(this, t, scene); }
  promoteGroup(this, scene);
};

// ---------------------------------------------------------------- group roles
function promoteGroup(e, scene) {
  const list = members(scene, e.group); if (list.some(x => x.a1.promoted)) return;
  list.forEach(x => x.a1.promoted = true);
  const maa = list.filter(x => x.kind === 'man_at_arms' && !x.a1.sergeant && !x.a1.handler);
  const dogs = list.filter(x => x.kind === 'war_dog');
  if (dogs.length && maa.length && !list.some(x => x.a1.handler)) makeHandler(maa.shift());
  if (maa.length >= 2 && !list.some(x => x.a1.sergeant)) makeSergeant(maa[0]);
}
function sergeantShout(e, scene) {
  e.barkText = pick(['Shields! Shields! No, the other way!', 'Hold the line, lads!', 'WALL! Make a wall!', 'Steady! Steady-ish!']); e.barkT = 1.8;
  for (const o of members(scene, e.group)) if (o.kind === 'man_at_arms' && o !== e) o.a1.guardT = 1.6;
}

// ---------------------------------------------------------------- shields
function wallFront(e, info) {
  const src = info.projectile ? info.angle + Math.PI : angleTo(e.x, e.y, info.owner?.x ?? e.x, info.owner?.y ?? e.y);
  return Math.abs(angleDiff(e.face, src)) < 1.15;
}
function shieldBlock(e, info, scene) {
  const a = e.a1; if (e.kind !== 'man_at_arms' || a.wallBreakT > 0 || e.staggerT > 0 || e.atk?.phase === 'active') return null;
  const guarding = a.wall || a.guardT > 0; if (!guarding) return null;
  if (info.kind === 'fire' || info.kind === 'explosion' || info.overhead || info.projectile?.overhead) return null;
  if (!wallFront(e, info)) return null;
  const o = info.owner, A = o?.atk, sw = A?.sw || {}, def = A?.def || {};
  const pry = sw.pry || (A?.kind === 'heavy' && (def.kind === 'blunt' || def.heavyPry)) || o?.state === 'riposte' || info.bash || (def.kite && A?.kind === 'light' && sw === def.combo?.[def.combo.length - 1]);
  if (pry) { a.wallBreakT = .9; a.guardT = 0; a.wall = false; e.stagger(.5); scene.floatText(e.x, e.y - 70, 'GUARD BROKEN', TEAL, 16, 1); G.sfx('stagger'); burst(scene, e.x, e.y - 30, 10, ['#c8a060', WHITE], 200, 4, .3, 200); if (rand() < .5) hughBark('Pardon me. Just prying.', { cd: 8 }); return null; }
  G.sfx('block'); burst(scene, (e.x + (o?.x ?? e.x)) / 2, e.y - 26, 6, [YELLOW, WHITE], 160, 3, .25, 300);
  if (info.projectile) info.projectile.pierce = 0;
  scene.floatText(e.x, e.y - 66, a.wall ? 'SHIELDWALL' : 'BLOCK', '#c8ccd8', 13, .6);
  if (!F().seen.wallHint) { F().seen.wallHint = true; scanMsg('SHIELDWALL: PRY IT (HALF-SWORD 3RD HIT), HAMMER IT, OR GO AROUND.', TEAL); }
  return { hit: false, blocked: true };
}
// Pavise: an 80 HP wooden wall a crossbowman plants on first sight. Blocks Hugh's shots; blunt and fire wreck it.
class Pavise extends Entity {
  constructor(x, y, face) { super({ x, y, r: 16, team: 'enemy', mass: Infinity, hp: 80, maxHp: 80, layer: 1, noLock: true, face }); this.tags.add('pavise'); }
  takeHit(info, scene) {
    if (this.dead) return null;
    const k = info.kind === 'blunt' || info.kind === 'fire' || info.kind === 'explosion' ? 2 : info.kind === 'slash' ? .6 : .8;
    const d = Math.max(1, Math.round((info.dmg || 0) * k)); this.hp -= d; this.flash = .1;
    scene.floatText(this.x, this.y - 40, d, '#e8d0a0', 13, .6); burst(scene, this.x, this.y - 20, 5, ['#b08050', '#7a5028'], 140, 4, .35, 300);
    if (this.hp <= 0) { this.dead = true; G.sfx('hit_heavy'); burst(scene, this.x, this.y - 20, 18, ['#b08050', '#7a5028', '#e8d0a0'], 260, 6, .6, 500); scene.floatText(this.x, this.y - 50, 'PAVISE SPLINTERED', GOLD, 14, 1); }
    if (info.projectile) info.projectile.pierce = 0;
    return { hit: true, killed: false, dmg: d };
  }
  draw(ctx, scene) {
    const s = Math.cos(this.face) < 0 ? -1 : 1; ctx.save(); ctx.scale(s, 1);
    if (this.flash > 0) { this.flash -= 1 / 60; }
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.fillStyle = this.flash > 0 ? '#fff' : '#b08050';
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(6, -44); ctx.quadraticCurveTo(10, -50, 14, -44); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a5ab8'; ctx.fillRect(8, -36, 4, 14); ctx.strokeStyle = '#7a5028'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -8); ctx.lineTo(-6, 0); ctx.stroke();
    ctx.restore();
    if (this.hp < this.maxHp) { ctx.fillStyle = INK; ctx.fillRect(-14, -58, 28, 5); ctx.fillStyle = '#e8b060'; ctx.fillRect(-13, -57, 26 * this.hp / this.maxHp, 3); }
  }
}
function placePavise(e, t, scene) {
  const a = angleTo(e.x, e.y, t.x, t.y), x = e.x + Math.cos(a) * 26, y = e.y + Math.sin(a) * 26;
  if (scene.map.walkBlocked(x, y)) return;
  const p = scene.add(new Pavise(x, y, a)); e.a1.paviseE = p;
  e.barkText = 'Pavise up! Hide behind the door!'; e.barkT = 1.6;
}

// ---------------------------------------------------------------- per-frame feudal behaviour
function feudalTick(e, dt, scene) {
  const a = e.a1, p = scene.player; if (!p || p.dying) return;
  // BRACE: men-at-arms plant spears against anything charging them head-on
  if (e.kind === 'man_at_arms' && e.engaged && !e.atk && !(a.braceCd > 0)) {
    const sp = Math.hypot(p.vx, p.vy), d = dist(e.x, e.y, p.x, p.y);
    const toward = Math.abs(angleDiff(Math.atan2(p.vy, p.vx), angleTo(p.x, p.y, e.x, e.y))) < .55;
    const front = Math.abs(angleDiff(e.face, angleTo(e.x, e.y, p.x, p.y))) < .9;
    if ((p.sprinting || p.a1mount) && sp > 200 && toward && front && d < 230 && d > 60) startBrace(e, scene);
  }
  if (a.braceCd > 0) a.braceCd -= dt;
  // shieldwall membership: a sergeant's men standing shoulder to shoulder
  if ((a.wallT = (a.wallT || 0) - dt) <= 0) {
    a.wallT = .3;
    if (e.kind === 'man_at_arms' && e.engaged && !e.a1y) {
      const sgt = members(scene, e.group).some(o => o.a1.sergeant && !o.a1y);
      const mate = sgt && scene.entities.some(o => o !== e && o.a1 && o.kind === 'man_at_arms' && !o.dead && !o.a1y && o.group === e.group && dist2(o.x, o.y, e.x, e.y) < 64 * 64);
      a.wall = !!mate && a.wallBreakT <= 0;
    } else a.wall = false;
  }
  // shield cover: raise the shield when Hugh winds up a heavy in front
  if (e.kind === 'man_at_arms' && !a.sergeant && p.state === 'charge' && !e.atk && dist(e.x, e.y, p.x, p.y) < 150 && !(a.guardT > 0) && rand() < dt * 6) { a.guardT = 1.1; }
  // wyvern grounded
  if (a.wyvern && a.wyvern.groundT > 0) { a.wyvern.groundT -= dt; e.targetZ = 0; if (e.ai) { e.ai.cd.swoop = Math.max(e.ai.cd.swoop || 0, 1); e.ai.cd.volley = Math.max(e.ai.cd.volley || 0, 1); } if (a.wyvern.groundT <= 0) { e.targetZ = null; e.barkText = '*flaps back up, furious*'; e.barkT = 1.5; } }
  if (a.feintT > 0) a.feintT -= dt;
}
function startBrace(e, scene) {
  const a = e.a1; e.cancelAttack?.(); a.braceT = 2.0; a.braceHit = false; e.telegraph = .45; e.telegraphColor = RED;
  e.barkText = 'BRACE!'; e.barkT = 1.2; G.sfx('whistle', { vol: .3 });
  if (!F().seen.braceHint) { F().seen.braceHint = true; scanMsg('SPEAR BRACED (RED). DO NOT RUN INTO THE POINTY STICK. GO AROUND.', RED); }
}
function updateBrace(e, dt, scene) {
  e.tickActor(dt); const a = e.a1; e.vx *= .7; e.vy *= .7;
  if (a.braceT > 0) {
    a.braceT -= dt; const p = scene.player;
    if (p && !p.dying) {
      e.faceToward(p.x, p.y, 1, dt);
      const d = dist(e.x, e.y, p.x, p.y), sp = Math.hypot(p.vx, p.vy);
      const inFront = Math.abs(angleDiff(e.face, angleTo(e.x, e.y, p.x, p.y))) < .6;
      if (!a.braceHit && inFront && d < e.r + p.r + 44 && sp > 140) {
        a.braceHit = true; a.braceT = 0;
        const ang = angleTo(e.x, e.y, p.x, p.y);
        scene.hit({ owner: e, team: 'enemy', shape: 'circle', x: p.x, y: p.y, r: 4, dmg: Math.round(30 + sp * .05), poise: 999, knock: 380, kind: 'pierce', unblockable: true, unparryable: true, hitSet: new Set(), angle: ang });
        scene.floatText(p.x, p.y - 70, 'BRACED!', RED, 20, 1); scene.shake(10, .3); G.sfx('hit_heavy');
        if (p.a1mount) p.a1unhorse?.(scene);
        hughBark(pick(['I ran into a pointy stick. On purpose? No.', 'Lesson learned: spears beat sprinting.']), { cd: 10 });
      }
    }
    if (a.braceT <= 0) { a.braceRec = .4; a.braceCd = 4 + rand() * 2; }
  } else { a.braceRec -= dt; if (a.braceRec <= 0) a.braceRec = 0; }
}

// ---------------------------------------------------------------- war-dog latch
function startLatch(dog, p, scene) {
  p.a1latch = { dog, t: 0, presses: 0, tick: .5 }; dog.a1.latched = true; dog.cancelAttack?.();
  scene.floatText(p.x, p.y - 70, 'LATCHED! Mash attack/dodge', RED, 16, 1.4);
  if (!F().seen.latchHint) { F().seen.latchHint = true; scanMsg('DOG ATTACHED. PRESS ATTACK OR DODGE 3x TO POLITELY DETACH.', RED); }
}
function updateLatch(dog, dt, scene) {
  dog.tickActor(dt); const p = scene.player, L = p?.a1latch;
  if (!p || !L || L.dog !== dog || p.dying || dog.staggerT > 0) { endLatch(dog, p, scene, false); return; }
  const back = p.face + Math.PI; dog.x = p.x + Math.cos(back) * (p.r + dog.r - 4); dog.y = p.y + Math.sin(back) * (p.r + dog.r - 4) + 2; dog.vx = dog.vy = 0; dog.face = p.face;
  L.t += dt; L.tick -= dt;
  if (L.tick <= 0) { L.tick = .5; scene.hit({ owner: dog, team: 'enemy', shape: 'circle', x: p.x, y: p.y, r: 4, dmg: 4, poise: 0, knock: 0, kind: 'pierce', unblockable: true, unparryable: true, hitSet: new Set(), grab: true }); }
  if (L.presses >= 3 || L.t > 4) endLatch(dog, p, scene, true);
}
function endLatch(dog, p, scene, thrown) {
  dog.a1.latched = false; if (p?.a1latch?.dog === dog) p.a1latch = null;
  if (thrown) { const a = p.face + Math.PI; dog.vx = Math.cos(a) * 420; dog.vy = Math.sin(a) * 420; dog.stagger(1); scene?.floatText(dog.x, dog.y - 40, 'DETACHED', TEAL, 14, .8); G.sfx('dodge'); }
}
// player side of the latch: slowed, and attack/dodge presses shake the dog off
const pUpdate = Player.prototype.update, pMove = Player.prototype.moveSpeed;
Player.prototype.update = function (dt, scene) {
  if (this.a1latch) { if (input.pressed('light') || input.pressed('dodge') || input.pressed('heavy')) { this.a1latch.presses++; this.a1latch.dog.flash = .08; } if (this.a1latch.dog?.dead) this.a1latch = null; }
  return pUpdate.call(this, dt, scene);
};
Player.prototype.moveSpeed = function () { const s = pMove.call(this); return this.a1latch ? s * .5 : s; };

// ---------------------------------------------------------------- wyvern wings
function wingHit(e, info, scene) {
  const w = e.a1.wyvern; if (w.groundT > 0) return;
  w.hits++; w.wing += info.dmg || 0;
  scene.floatText(e.x, e.y - (e.z || 0) - 60, `WING ${Math.min(3, w.hits)}/3`, TEAL, 13, .7);
  if (w.hits >= 3 || w.wing >= 120) {
    w.hits = 0; w.wing = 0; w.groundT = 6; e.cancelAttack?.(); e.targetZ = 0; e.stagger(1.6); e.riposteT = Math.max(e.riposteT, 1.6);
    e.hp = Math.max(1, e.hp - 40); scene.shake(12, .4); G.sfx('hit_heavy'); burst(scene, e.x, e.y, 20, ['#c8b090', '#8ac0a0'], 220, 6, .6, 300);
    scene.floatText(e.x, e.y - 90, 'GROUNDED!', GOLD, 22, 1.4);
    hughBark('Dragon-adjacent, now ground-adjacent.', { cd: 6 });
  }
}

// ---------------------------------------------------------------- overlays
function drawExtras(ctx, e, scene) {
  const a = e.a1, t = scene.time, h = (e.headH || 50) * (e.scale || 1);
  if (a.sergeant) { // banner pole
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-12, -6); ctx.lineTo(-14, -h - 26); ctx.stroke(); ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 1.5; ctx.stroke();
    const w = Math.sin(t * 6) * 2; ctx.beginPath(); ctx.moveTo(-14, -h - 26); ctx.lineTo(-30, -h - 22 + w); ctx.lineTo(-28, -h - 10 + w); ctx.lineTo(-14, -h - 13); ctx.closePath(); ctx.fillStyle = '#3a5ab8'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = GOLD; ctx.fillRect(-24, -h - 20 + w, 4, 4); ctx.restore();
  }
  if (a.handler) { ctx.save(); ctx.strokeStyle = '#7a5028'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -20); ctx.quadraticCurveTo(-22, -6 + Math.sin(t * 4) * 3, -30, -12); ctx.stroke(); ctx.restore(); }
  if ((a.wall || a.guardT > 0) && a.wallBreakT <= 0 && e.kind === 'man_at_arms') { // shield up
    const s = Math.cos(e.face) < 0 ? -1 : 1; ctx.save(); ctx.scale(s, 1); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.fillStyle = '#3a5ab8';
    ctx.beginPath(); ctx.moveTo(12, -h * .75); ctx.quadraticCurveTo(24, -h * .7, 24, -h * .45); ctx.quadraticCurveTo(22, -h * .2, 14, -h * .1); ctx.quadraticCurveTo(8, -h * .3, 8, -h * .55); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(16, -h * .45, 3, 0, TAU); ctx.fill(); ctx.restore();
    if (a.wall) label(ctx, '▮▮', 0, -h - 18, 9, '#c8ccd8');
  }
  if (a.braceT > 0) { // braced spear + red glint
    const s = Math.cos(e.face) < 0 ? -1 : 1; ctx.save(); ctx.rotate(0); ctx.lineWidth = 4; ctx.strokeStyle = INK; const fx = Math.cos(e.face), fy = Math.sin(e.face) * .6;
    ctx.beginPath(); ctx.moveTo(-fx * 10, -8); ctx.lineTo(fx * 58, fy * 58 - 24); ctx.stroke(); ctx.strokeStyle = '#a07a4a'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(fx * 60, fy * 60 - 25, 4 + Math.sin(t * 30) * 1.5, 0, TAU); ctx.fill(); ctx.restore();
    label(ctx, 'BRACE!', 0, -h - 30, 13, RED);
  }
  if (a.feintT > 0 && e.atk && e.atk.phase === 'windup') { // double glint on feints
    const k = (t * 3) % 1; if (k < .25 || (k > .5 && k < .75)) { ctx.save(); ctx.fillStyle = YELLOW; ctx.globalAlpha = .9; ctx.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * TAU, rr = i % 2 ? 3 : 9; ctx.lineTo(10 + Math.cos(an) * rr, -h + Math.sin(an) * rr); } ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
  if (a.wyvern?.groundT > 0) label(ctx, 'GROUNDED', 0, -30, 11, GOLD);
  if (a.latched) label(ctx, '!!', 0, -40, 12, RED);
}
