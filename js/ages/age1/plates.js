// PLATE & GRIP, part 1: the armor model (design/combat/02-feudal.md §3.1).
// Plated actors carry e.plates = { helm, front, back } (Plate Integrity) and e.plateMax. Hits are resolved by zone:
// overhead attacks go to the helm, otherwise front (±75° of facing) / back (>125°) / side gap. Damage kinds trade
// differently against intact plate; pierce into an open gap is the payoff. Popped plates fly off and drop 1 iron.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { angleDiff, angleTo, dist, rand, clamp, TAU } from '../../core/math.js';
import { A1, TEAL, RED, YELLOW, GOLD, INK, WHITE, F, pick, scanMsg, hughBark, burst, label } from './common.js';

const D2R = Math.PI / 180;
export const FRONT_HALF = 75 * D2R, BACK_FROM = 125 * D2R;
// kind -> [hp mult, plate mult, poise mult] vs intact plate
const VS = { slash: [.25, .3, .6], blunt: [.6, 1.5, 1.4], pierce: [.4, .5, 1], fire: [.5, 0, .5], bullet: [.8, 1, 1], explosion: [.8, 1.2, 1.2], laser: [.8, 1, 1], plasma: [.8, 1, 1], goo: [.5, 0, .5] };
const ZNAME = { helm: 'HELM', front: 'BREASTPLATE', back: 'BACKPLATE' };

export function addPlates(e, cfg) {
  e.plates = { helm: cfg.helm || 0, front: cfg.front || 0, back: cfg.back || 0 };
  e.plateMax = { ...e.plates };
  e.platePoise0 = e.maxPoise;
  e.plateHits = 0;
  e.tags?.add('plated');
}
export const hasPlates = e => !!e?.plates && (e.plates.helm > 0 || e.plates.front > 0 || e.plates.back > 0);
export function inRecovery(e) {
  if (!e) return false;
  if (e.staggerT > 0 || e.riposteT > 0) return true;
  if (e.atk && e.atk.phase === 'recover') return true;
  if (e.a1?.recovering) return true;
  return false;
}
// Which zone does a hit from direction `ang` (travel angle of the attack) land in?
export function zoneOf(e, ang, overhead) {
  if (overhead && e.plates.helm > 0) return 'helm';
  const rel = Math.abs(angleDiff(ang + Math.PI, e.face));
  if (rel < FRONT_HALF) return 'front';
  if (rel > BACK_FROM) return 'back';
  return 'side';
}
// The attack description, read from the player's current swing or from a projectile.
function attackInfo(info) {
  const o = info.owner, pr = info.projectile;
  const out = { player: o?.team === 'player', overhead: !!info.overhead, gapMult: info.gapMult || 0, plateMult: info.plateMult || 1, armorPierce: !!info.armorPierce, daze: false, pry: false, riposte: !!info.riposte };
  if (pr) {
    if (pr.overhead) out.overhead = true;
    if (pr.armorPierce || (out.player && (info.kind === 'pierce'))) out.armorPierce = true;
    if (pr.plateMult) out.plateMult = pr.plateMult;
  } else if (o && o.team === 'player' && o.atk && o.state === 'attack') {
    const A = o.atk, sw = A.sw || {}, def = A.def || {};
    if (A.kind === 'heavy' || sw.overhead) out.overhead = true;
    out.gapMult = sw.gapMult || def.gapMult || out.gapMult;
    out.plateMult *= (sw.plateMult || def.plateMult || 1);
    if (A.kind === 'heavy' && def.helmDaze) out.daze = true;
    if (sw.pry || (A.kind === 'heavy' && def.heavyPry)) out.pry = true;
  } else if (o && o.state === 'riposte') out.riposte = true;
  return out;
}

const cd = new WeakMap();
const throttle = (e, key, t = .6) => { const m = cd.get(e) || {}; if ((m[key] || 0) > G.time) return false; m[key] = G.time + t; cd.set(e, m); return true; };

// Core plate resolution. Mutates info (dmg/poise). Returns null (normal damage continues).
export function plateHit(e, info, scene) {
  if (!hasPlates(e) && !e.ovenT) return null;
  const ai = attackInfo(info);
  if (ai.riposte || (e.riposteT > 0 && ai.player)) { if (ai.player && throttle(e, 'visor', 2)) scanMsg('RIPOSTE THROUGH THE VISOR. SORRY.'); return null; }
  if (!hasPlates(e)) return null;
  const kind = info.kind || 'blunt';
  const zone = zoneOf(e, info.angle ?? angleTo(info.owner?.x ?? e.x, info.owner?.y ?? e.y, e.x, e.y), ai.overhead);
  const recov = inRecovery(e);
  const plateLeft = zone === 'side' ? 0 : e.plates[zone];
  const gap = zone === 'side' || plateLeft <= 0 || (recov && zone !== 'helm');
  const hx = e.x, hy = e.y - (e.headH || 46) * .6 - (e.z || 0);
  if (gap) {
    if (kind === 'pierce') {
      const gm = ai.gapMult || 1.6; info.dmg = (info.dmg || 0) * gm;
      if (ai.player && throttle(e, 'gap', .5)) {
        scene.floatText(hx, hy - 16, 'GAP!', TEAL, 18, .8); burst(scene, hx, hy, 8, [TEAL, '#9ffff0', WHITE], 200, 4, .35);
        G.sfx('hit_heavy', { pitch: 1.4 });
        if (rand() < .4) scanMsg(zone === 'side' ? `GAP DETECTED (${rand() < .5 ? 'LEFT' : 'RIGHT'} ARMPIT). SORRY.` : 'GAP DETECTED. VERY PRECISE OF ME. SORRY.');
      }
    }
    return null;
  }
  // intact plate: trade
  const [hm, pm, sm] = ai.armorPierce ? [.9, 1, 1] : (VS[kind] || [.7, 1, 1]);
  const raw = info.dmg || 0;
  info.dmg = raw * hm; info.poise = (info.poise ?? raw) * sm;
  const pdmg = raw * pm * ai.plateMult;
  if (kind === 'fire') oven(e, 3);
  if (pdmg > 0) {
    e.plates[zone] = Math.max(0, e.plates[zone] - pdmg);
    e.plateHitT = .25; e.plateHitZone = zone;
  }
  if (ai.player && throttle(e, 'clank', .25)) {
    if (kind === 'slash' && !ai.armorPierce) { scene.floatText(hx + (rand() - .5) * 12, hy - 8, 'TINK', '#c8ccd8', 14, .7); G.sfx('block', { pitch: 1.5 }); burst(scene, hx, hy, 6, [YELLOW, WHITE], 180, 3, .25, 300); if (throttle(e, 'tinkbark', 9) && rand() < .5) hughBark(pick(['Ah. Armor.', "That one's on me.", 'Tink. Noted.']), { cd: 8 }); }
    else if (kind === 'blunt' || ai.armorPierce) { scene.floatText(hx + (rand() - .5) * 12, hy - 8, 'DENT', '#ff8a5a', 17, .8); G.sfx('hit_heavy'); burst(scene, hx, hy, 8, ['#ffb02e', WHITE, '#c8ccd8'], 200, 4, .3, 300); scene.shake(3, .1); }
  }
  if (zone === 'helm' && ai.daze && e.plates.helm >= 0) {
    e.stagger?.(1.2); e.a1dazeT = 1.2; scene.floatText(hx, hy - 30, 'DONG!', GOLD, 22, 1); G.sfx('parry', { pitch: .6 });
    if (throttle(e, 'ring', 6)) hughBark('Did that ring?', { force: true });
  }
  if (e.plates[zone] <= 0 && pdmg > 0) popPlate(e, zone, scene, info);
  return null;
}

export function popPlate(e, zone, scene, info) {
  e.plates[zone] = 0;
  e.maxPoise = Math.max(8, e.maxPoise - (e.platePoise0 || e.maxPoise) * .25); e.poise = Math.min(e.poise, e.maxPoise);
  G.hitstop(.09); scene.shake(8, .25); G.sfx('hit_heavy'); G.sfx('parry', { pitch: .5 });
  const a = (info?.angle ?? 0) + (rand() - .5) * 1.2;
  const P = new FlyingPlate(e.x, e.y - (e.headH || 46) * (zone === 'helm' ? .85 : .5), a, zone, e);
  scene.add(P);
  burst(scene, e.x, e.y - 30, 18, [YELLOW, WHITE, '#c8ccd8', '#ffb02e'], 300, 4, .45, 400);
  scene.floatText(e.x, e.y - (e.headH || 46) - 30, `${ZNAME[zone]} OFF!`, GOLD, 20, 1.2);
  F().platesPopped++;
  scanMsg(pick(['PLATE INTEGRITY: 0%. THANK YOU FOR YOUR PATIENCE.', `${ZNAME[zone]} REMOVED. RECYCLING SCHEDULED.`, 'ARMOR UNINSTALLED SUCCESSFULLY.']), GOLD);
  if (rand() < .5) hughBark(pick(['Recycling!', "I'll just pop that off for you.", 'Thank you for your patience, and your breastplate.']), { cd: 5 });
  if (e.barkText !== undefined || e.isEnemyAI) { e.barkText = pick(['That was ANCESTRAL!', 'My good plate!', 'That was a family heirloom!', 'I had that polished!']); e.barkT = 2.2; }
  e.onPlatePop?.(zone, scene);
  bus.emit('plate:popped', { e, plate: zone, scene });
}

// "Oven Mode": a plated target hit by fire cooks inside its tin for a few seconds.
export function oven(e, sec) {
  if (!hasPlates(e)) return;
  e.ovenT = Math.max(e.ovenT || 0, sec); e.ovenTick = e.ovenTick || .5;
}
export function tickOven(e, dt, scene) {
  if (!(e.ovenT > 0) || e.dead) return;
  e.ovenT -= dt; e.ovenTick -= dt;
  if (rand() < dt * 14) scene.particles.push({ x: e.x + (rand() - .5) * 20, y: e.y - 20 - rand() * 30, vx: (rand() - .5) * 20, vy: -60, life: .6, max: .6, size: 6, color: rand() < .5 ? 'rgba(255,170,60,.8)' : 'rgba(240,240,240,.6)', grav: -40, top: true });
  if (e.ovenTick <= 0) {
    e.ovenTick = .5;
    if (e.hp > 3) { e.hp -= 2; e.flash = .06; scene.floatText(e.x + (rand() - .5) * 14, e.y - (e.headH || 46) - 4, '2', '#ffb02e', 12, .6); }
    if (rand() < .08 && e.isEnemyAI) { e.barkText = pick(['I am being slow-roasted!', 'Hot! HOT! Tin is a conductor!', "It's like an oven in here!"]); e.barkT = 2; }
  }
}

// A plate flying off with a physics arc, then lying on the ground as a 1-iron pickup.
class FlyingPlate extends Entity {
  constructor(x, y, a, zone, owner) {
    super({ x, y: y + (owner.headH || 46) * .5, r: 10, body: false, solid: false, autoMove: false, layer: 1, team: 'neutral' });
    this.zone = zone; this.vx = Math.cos(a) * (160 + rand() * 80); this.vy = Math.sin(a) * (90 + rand() * 60); this.z = (owner.headH || 46) * .6; this.vz = 260 + rand() * 120; this.spin = (rand() - .5) * 18; this.rot = 0; this.landed = false; this.t = 0; this.life = 40;
    this.color = owner.plateColor || '#c8d0dc';
  }
  update(dt, scene) {
    this.t += dt;
    if (!this.landed) {
      this.x += this.vx * dt; this.y += this.vy * dt; this.vz -= 900 * dt; this.z += this.vz * dt; this.rot += this.spin * dt;
      if (scene.map.walkBlocked(this.x, this.y)) { this.vx *= -.4; this.vy *= -.4; this.x += this.vx * dt * 2; this.y += this.vy * dt * 2; }
      if (this.z <= 0) { this.z = 0; if (Math.abs(this.vz) > 120) { this.vz *= -.35; this.vx *= .5; this.vy *= .5; G.sfx('block', { pitch: .7, vol: .4 }); } else { this.landed = true; this.rot = Math.round(this.rot / Math.PI) * Math.PI * .1; } }
      return;
    }
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    const p = scene.player;
    if (p && !p.dead && this.t > .5 && dist(p.x, p.y, this.x, this.y) < 34) {
      this.dead = true; G.give({ iron: 1 }, 'plate'); G.sfx('pickup'); scene.floatText(this.x, this.y - 30, '+1 iron', '#c8d0dc', 15, 1);
      if (F().platesPopped <= 2) hughBark('Recycling is a moral good.', { force: true });
    }
  }
  draw(ctx, scene) {
    const t = scene.time;
    ctx.save(); ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 4, 0, 0, TAU); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(0, -this.z - 4); ctx.rotate(this.rot);
    if (this.landed) { ctx.globalAlpha = .55 + .45 * Math.abs(Math.sin(t * 3)); }
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.fillStyle = this.color;
    if (this.zone === 'helm') { ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.lineTo(9, 5); ctx.lineTo(-9, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.fillRect(-5, -2, 10, 2.5); }
    else { ctx.beginPath(); ctx.moveTo(-11, -8); ctx.quadraticCurveTo(0, -12, 11, -8); ctx.lineTo(9, 8); ctx.quadraticCurveTo(0, 12, -9, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(27,20,38,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 9); ctx.stroke(); }
    ctx.restore();
    if (this.landed && scene.player && dist(scene.player.x, scene.player.y, this.x, this.y) < 120) label(ctx, '+1 iron', 0, -26, 10, '#c8d0dc');
  }
}

// ---- Hugh's Diagnostic Scan overlay: plate tints by integrity + teal gap outline on the locked target ----
const tint = f => f > .66 ? '#5ad07a' : f > .33 ? '#ffb02e' : f > 0 ? '#ff5a4a' : null;
function drawPlates(ctx, e, t, full) {
  const pm = e.plateMax || {}; const R0 = (e.r || 14) + 12;
  ctx.save(); ctx.translate(e.x, e.y);
  const recov = inRecovery(e);
  const seg = (a0, a1, col, w) => { ctx.beginPath(); ctx.ellipse(0, 0, R0, R0 * .62, 0, a0, a1); ctx.strokeStyle = INK; ctx.lineWidth = w + 3; ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); };
  ctx.globalAlpha = full ? .95 : .5;
  const f = e.face;
  const fr = pm.front ? e.plates.front / pm.front : 0, bk = pm.back ? e.plates.back / pm.back : 0;
  if (tint(fr)) seg(f - FRONT_HALF, f + FRONT_HALF, recov ? TEAL : tint(fr), full ? 5 : 3); else if (full && pm.front) seg(f - FRONT_HALF, f + FRONT_HALF, TEAL, 3);
  if (tint(bk)) seg(f + BACK_FROM, f + TAU - BACK_FROM, recov ? TEAL : tint(bk), full ? 5 : 3); else if (full && pm.back) seg(f + BACK_FROM, f + TAU - BACK_FROM, TEAL, 3);
  if (full) { // side gaps pulse teal
    const p = .5 + .5 * Math.sin(t * 8); ctx.globalAlpha = .45 + p * .5;
    seg(f + FRONT_HALF + .06, f + BACK_FROM - .06, TEAL, 3); seg(f - BACK_FROM + .06, f - FRONT_HALF - .06, TEAL, 3);
  }
  if (pm.helm) { // helm pip above the head
    ctx.globalAlpha = full ? 1 : .55; const hf = e.plates.helm / pm.helm; const y = -(e.headH || 46) - 26 - (e.z || 0);
    ctx.beginPath(); ctx.arc(0, y, 6, Math.PI, 0); ctx.lineTo(6, y + 4); ctx.lineTo(-6, y + 4); ctx.closePath();
    ctx.fillStyle = tint(hf) || 'rgba(46,196,182,.4)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  }
  if (full && recov) { ctx.globalAlpha = .5 + .5 * Math.sin(t * 14); label(ctx, 'GAP', 0, -(e.headH || 46) - 44 - (e.z || 0), 12, TEAL); }
  if (e.plateHitT > 0) { e.plateHitT -= 1 / 60; }
  ctx.restore();
}
R.systems.push({
  id: 'a1_plate_scan',
  update(dt, scene) {
    if (!A1()) return;
    for (const e of scene.entities) if (e.ovenT > 0) tickOven(e, dt, scene);
  },
  drawGround(ctx, scene) {
    if (!A1()) return;
    const p = scene.player; if (!p) return; const L = p.lockTarget;
    for (const e of scene.entities) {
      if (e.dead || !e.plates || !e.plateMax || e.hp <= 0) continue;
      if (e === L) drawPlates(ctx, e, scene.time, true);
      else if (dist(e.x, e.y, p.x, p.y) < 320) drawPlates(ctx, e, scene.time, false);
    }
  },
});
