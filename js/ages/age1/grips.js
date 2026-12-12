// PLATE & GRIP, part 2: the longsword's three grips + Switch Strike, the warhammer's face/beak flip, the kite shield
// (bigger parry, bolt deflection aimed at your target, passive back-guard for two-handers, blocks bolt rain from
// above). Tap Swap (X) cycles grips; hold Swap opens the order wheel (warband.js). Age 1 only.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Player } from '../../combat/player.js';
import { angleDiff, angleTo, dist, rand, clamp, TAU } from '../../core/math.js';
import { A1, F, TEAL, RED, YELLOW, GOLD, INK, WHITE, pick, hughBark, scanMsg, label, burst } from './common.js';

const S = o => ({ shape: 'arc', from: -1.1, to: 1.1, wind: .1, act: .1, rec: .22, reach: 1, dmg: 1, poise: 1, knock: 170, lunge: 110, stam: 1, ...o });
const LS = () => R.weapons.longsword, WH = () => R.weapons.warhammer;

// Longsword grips. Frame data condensed from design §3.3 (seconds; the base engine multiplies by def.speed).
export const GRIPS = {
  longsword: [
    { grip: 'edge', label: 'Edge', name: 'Sword: Edge', kind: 'slash', icon: '⟋', make: b => ({ ...b,
      dmg: 24, reach: 64, poise: 14, stam: 14, speed: 1, gapMult: 1.6,
      combo: [S({ from: -1.4, to: 1.3, wind: .17, act: .09, rec: .24 }), S({ from: 1.3, to: -1.4, wind: .15, act: .09, rec: .26, dmg: 1.08 }), S({ shape: 'spin', wind: .22, act: .12, rec: .38, dmg: 1.4, poise: 1.7, knock: 320, lunge: 140, stam: 1.3 })],
      heavy: S({ from: -2.0, to: .6, wind: .3, act: .11, rec: .44, reach: 1.1, dmg: 2.0, poise: 2.8, knock: 380, lunge: 200, stam: 2.1, overhead: true }),
      run: S({ from: -1.6, to: 1.4, wind: .2, act: .1, rec: .32, dmg: 1.25, poise: 1.8, knock: 320, lunge: 420, stam: 1.3 }),
      roll: S({ from: 1.4, to: -1.4, wind: .12, act: .08, rec: .28, dmg: .85, lunge: 200, stam: .9 }) }) },
    { grip: 'half', label: 'Half', name: 'Sword: Half', kind: 'pierce', icon: '↣', make: b => ({ ...b,
      dmg: 18, reach: 54, poise: 10, stam: 12, speed: 1, kind: 'pierce', gapMult: 1.8, parryWin: .15,
      combo: [S({ shape: 'thrust', w: 11, wind: .13, act: .06, rec: .22, lunge: 160 }), S({ shape: 'thrust', w: 11, wind: .13, act: .06, rec: .24, lunge: 170 }), S({ shape: 'thrust', w: 14, wind: .24, act: .12, rec: .34, dmg: 1.2, poise: 3.5, knock: 260, lunge: 120, stam: 1.3, pry: true })],
      heavy: S({ shape: 'thrust', w: 13, wind: .34, act: .08, rec: .44, reach: 1.7, dmg: 2.3, poise: 3, knock: 300, lunge: 560, stam: 2.1, gapMult: 2.0, seeker: true }),
      run: S({ shape: 'thrust', w: 12, wind: .18, act: .08, rec: .3, reach: 1.2, dmg: 1.35, poise: 1.8, lunge: 460, stam: 1.3 }),
      roll: S({ shape: 'thrust', w: 11, wind: .11, act: .06, rec: .27, dmg: .9, poise: .8, lunge: 240, stam: .85 }) }) },
    { grip: 'hammer', label: 'Hammer', name: 'Sword: Hammer', kind: 'blunt', icon: '⚒', make: b => ({ ...b,
      dmg: 22, reach: 58, poise: 30, stam: 20, speed: 1, kind: 'blunt', plateMult: 1.5, helmDaze: true, heavyPry: true, weight: 3,
      combo: [S({ from: -1.2, to: .9, wind: .27, act: .09, rec: .38 }), S({ from: .9, to: -1.2, wind: .29, act: .09, rec: .42, dmg: 1.1, poise: 1.07 })],
      heavy: S({ shape: 'slam', r: 46, reach: .9, wind: .4, act: .12, rec: .56, dmg: 2.7, poise: 2.7, knock: 420, lunge: 160, stam: 1.8, plateMult: 2.0, overhead: true, quake: true }),
      run: S({ from: -1.4, to: 1.0, wind: .25, act: .1, rec: .42, dmg: 1.35, poise: 1.5, knock: 380, lunge: 380, stam: 1.1 }),
      roll: S({ from: 1.2, to: -1.2, wind: .2, act: .08, rec: .36, dmg: .8, poise: .9, lunge: 160, stam: .8 }) }) },
  ],
  warhammer: [
    { grip: 'face', label: 'Face', name: 'Hammer: Face', kind: 'blunt', icon: '⚒', make: b => ({ ...b, plateMult: 1.6, helmDaze: true, heavyPry: true }) },
    { grip: 'beak', label: 'Beak', name: 'Hammer: Beak', kind: 'pierce', icon: '↣', make: b => ({ ...b, kind: 'pierce', dmg: Math.round(b.dmg * .88), gapMult: 1.8, poise: Math.round(b.poise * .8) }) },
  ],
};
const ONE_HANDED = new Set(['rusty_sword', 'club', 'fists']);
const cache = {};
function gripDef(id, idx) {
  const key = id + ':' + idx; if (cache[key]) return cache[key];
  const base = R.weapons[id]; const g = GRIPS[id][idx];
  const d = g.make({ ...base }); d.id = id; d.name = g.name; d.grip = g.grip; d.gripLabel = g.label; d.gripIcon = g.icon; d.twoHanded = true;
  return (cache[key] = d);
}
function shieldDef(id) {
  const key = 'shield:' + id; if (cache[key]) return cache[key];
  const b = R.weapons[id]; const d = { ...b, guard: 1, guardCost: .7, parryWin: Math.max(.17, b.parryWin || .15), name: b.name + ' & Kite Shield', kite: true };
  // shield bash: the third light of a sword-and-board string slams the shield (breaks shieldwalls)
  return (cache[key] = d);
}
export const hasShield = () => A1(); // the kite shield is part of Hugh's Feudal kit (handed over in the first mission)
export const gripIndex = id => (F().grips?.[id] | 0) % (GRIPS[id]?.length || 1);

// ---------------------------------------------------------------- weapon swap: grips instead of slot cycling
const oSync = Player.prototype.syncWeapon, oCycle = Player.prototype.cycleSlot, oStartAtk = Player.prototype.startAttack, oBefore = Player.prototype.onBeforeHit, oUpdate = Player.prototype.update, oAttackHits = Player.prototype.attackHits;
Player.prototype.syncWeapon = function (init) {
  oSync.call(this, init);
  if (!A1()) return;
  const id = this.weaponId;
  if (GRIPS[id]) this.weapon = gripDef(id, gripIndex(id));
  else if (ONE_HANDED.has(id) && hasShield()) this.weapon = shieldDef(id);
};
Player.prototype.cycleSlot = function () {
  if (A1() && (GRIPS[this.weaponId] || hooks.wheelEnabled?.())) return; // handled on release in update
  return oCycle.call(this);
};
export const hooks = { wheelEnabled: null, openWheel: null, wheelOpen: () => false };
Player.prototype.update = function (dt, scene) {
  if (A1() && !this.frozen && !G.paused && !this.dying) swapInput(this, dt, scene);
  return oUpdate.call(this, dt, scene);
};
function swapInput(p, dt, scene) {
  if (input.pressed('swap')) p.a1swap = { t: 0 };
  if (!p.a1swap) return;
  if (input.down('swap')) {
    p.a1swap.t += dt;
    if (p.a1swap.t >= .25 && hooks.wheelEnabled?.() && !p.a1swap.wheel) { p.a1swap.wheel = true; hooks.openWheel?.(p, scene); }
    return;
  }
  const s = p.a1swap; p.a1swap = null;
  if (s.wheel) return;
  if (GRIPS[p.weaponId]) gripSwap(p, scene);
  else if (p.state === 'free' || p.state === 'roll') oCycle.call(p);
}
function gripSwap(p, scene) {
  const id = p.weaponId, n = GRIPS[id].length, f = F();
  const A = p.atk;
  // SWITCH STRIKE: swap within the first ~200 ms of a connected attack's recovery
  if (p.state === 'attack' && A && A.hitAny && A.sw) {
    const a1 = A.sw.wind + A.sw.act;
    if (A.t >= a1 - .02 && A.t <= a1 + .3) {
      f.grips[id] = ((f.grips[id] | 0) + 1) % n;
      p.enter('free'); p.swapT = 0; p.a1ss = G.time; p.syncWeapon();
      p.stamina -= 3; G.sfx('parry', { pitch: 1.6, vol: .5 });
      burst(scene, p.x, p.y - 26, 12, [TEAL, '#9ffff0', WHITE], 220, 4, .3);
      scene.floatText(p.x, p.y - 64, `SWITCH STRIKE → ${GRIPS[id][f.grips[id]].label.toUpperCase()}`, TEAL, 15, .9);
      f.switchStrikes = (f.switchStrikes || 0) + 1;
      if (f.switchStrikes === 1) scanMsg('SWITCH STRIKE: RECOVERY CANCELLED. NEXT SWING IS FASTER. VERY EFFICIENT.', TEAL);
      bus.emit('a1:switchStrike', { grip: GRIPS[id][f.grips[id]].grip });
      return;
    }
    return; // mid-swing: ignore
  }
  if (p.state !== 'free' && p.state !== 'roll') return;
  f.grips[id] = ((f.grips[id] | 0) + 1) % n;
  p.syncWeapon(); p.swapT = .22; p.stamina -= 6; p.stamDelay = Math.max(p.stamDelay, .4);
  const g = GRIPS[id][f.grips[id]];
  G.sfx('ui_click'); scene.floatText(p.x, p.y - 60, `${g.label.toUpperCase()} GRIP`, g.kind === 'blunt' ? '#ffb02e' : g.kind === 'pierce' ? TEAL : WHITE, 14, .7);
  if (g.grip === 'hammer' && rand() < .5) hughBark('Holding it wrong, on purpose.', { cd: 20 });
  if (!f.seen.gripHint) { f.seen.gripHint = true; scanMsg('GRIPS: EDGE vs CLOTH · HALF-SWORD into GAPS · HAMMER vs PLATE. TAP X.', TEAL); }
  bus.emit('a1:grip', { grip: g.grip });
}
// Switch Strike's faster follow-up + Gap Seeker auto-aim
Player.prototype.startAttack = function (scene, sw, kind, o) {
  if (A1() && sw) {
    if (this.a1ss && G.time - this.a1ss < .7) { sw = { ...sw, wind: Math.max(.05, sw.wind - .06) }; this.a1ss = 0; }
    if (sw.seeker) seekGap(this, scene);
  }
  return oStartAtk.call(this, scene, sw, kind, o);
};
function seekGap(p, scene) {
  // Gap Seeker: auto-aim the lunge to the nearest open gap within ~20° (side wedges or a stripped zone)
  let best = null, bd = 1e9;
  for (const e of scene.entities) {
    if (e.dead || !e.plates || !scene.hostile(p, e)) continue;
    const d = dist(p.x, p.y, e.x, e.y); if (d > 220) continue;
    const da = Math.abs(angleDiff(p.aim, angleTo(p.x, p.y, e.x, e.y))); if (da > .5) continue;
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return;
  const side = best.face + Math.PI / 2 * (angleDiff(best.face, angleTo(best.x, best.y, p.x, p.y)) > 0 ? 1 : -1);
  const tx = best.x + Math.cos(side) * best.r, ty = best.y + Math.sin(side) * best.r;
  p.aim = angleTo(p.x, p.y, tx, ty);
}
// one-handed sword & board: the 3rd light in a string becomes a shield bash (breaks shieldwalls, big poise)
Player.prototype.attackHits = function (scene, A, prog) {
  if (A1() && A?.def?.kite && A.kind === 'light' && A.sw === A.def.combo[A.def.combo.length - 1] && !A.bashTold) { A.bashTold = true; scene.floatText(this.x, this.y - 58, 'SHIELD BASH', '#c8ccd8', 12, .5); }
  return oAttackHits.call(this, scene, A, prog);
};

// ---------------------------------------------------------------- kite shield: parry deflection aiming, back-guard, bolt rain
let backGuardT = 0;
Player.prototype.onBeforeHit = function (info, scene) {
  if (!A1() || this.dying) return oBefore.call(this, info, scene);
  const pr = info.projectile;
  // bolt rain / falling things: a raised kite shield covers you from above
  if (info.fromAbove && this.blocking && hasShield() && this.state === 'free') {
    this.blockFlash = .18; G.sfx('block'); burst(scene, this.x, this.y - 44, 6, [YELLOW, WHITE], 160, 3, .25, 300);
    scene.floatText(this.x, this.y - 60, 'UMBRELLA!', '#c8ccd8', 13, .6); this.spend(4);
    return { hit: false, blocked: true };
  }
  // two-handers wear the kite shield on the back: free projectile block from behind, eats one melee hit per 4 s
  if (hasShield() && this.weapon?.twoHanded && !info.unblockable) {
    const sx = pr ? pr.x - Math.cos(pr.angle) * 20 : info.owner?.x ?? this.x, sy = pr ? pr.y - Math.sin(pr.angle) * 20 : info.owner?.y ?? this.y;
    const rear = Math.abs(angleDiff(this.face, angleTo(this.x, this.y, sx, sy))) > 2.1;
    if (rear && pr && info.kind !== 'explosion' && info.kind !== 'fire') { G.sfx('block', { pitch: .8 }); scene.floatText(this.x, this.y - 56, 'THUNK (back shield)', '#c8ccd8', 12, .6); pr.pierce = 0; burst(scene, this.x, this.y - 24, 5, ['#c8a060', WHITE], 120, 3, .25); return { hit: false, blocked: true }; }
    if (rear && !pr && G.time - backGuardT > 4 && info.dmg > 0) { backGuardT = G.time; info.dmg *= .3; info.poise = (info.poise ?? 0) * .3; scene.floatText(this.x, this.y - 56, 'BACK SHIELD', '#c8ccd8', 12, .6); G.sfx('block'); }
  }
  const res = oBefore.call(this, info, scene);
  if (res?.deflected && pr) aimDeflect(this, pr, scene);
  if (res?.parried && !pr && info.owner && rand() < .3) hughBark(pick(['Declined.', 'Returned to sender.']), { cd: 10 });
  return res;
};
function aimDeflect(p, pr, scene) {
  let tg = p.lockTarget && !p.lockTarget.dead ? p.lockTarget : null;
  if (!tg) { let bd = 1e9; for (const e of scene.entities) { if (e.dead || e.hp == null || !scene.hostile(p, e) || e.noLock) continue; const a = angleTo(p.x, p.y, e.x, e.y); if (Math.abs(angleDiff(p.aim, a)) > .52) continue; const d = dist(p.x, p.y, e.x, e.y); if (d < bd && d < 700) { bd = d; tg = e; } } }
  if (tg) { const a = angleTo(pr.x, pr.y, tg.x, tg.y - 10); pr.angle = a; const sp = Math.hypot(pr.vx, pr.vy); pr.vx = Math.cos(a) * sp; pr.vy = Math.sin(a) * sp; }
  pr.armorPierce = true;
  if (rand() < .5) hughBark('Returning this to sender. No signature required.', { cd: 12 });
}

// ---------------------------------------------------------------- HUD: grip badge
R.systems.push({
  id: 'a1_grip_hud',
  drawScreen(ctx, scene) {
    if (!A1()) return; const p = scene.player; if (!p || !GRIPS[p.weaponId]) return;
    const list = GRIPS[p.weaponId], cur = gripIndex(p.weaponId);
    const x = G.w - 252, y = G.h - 196;
    ctx.save(); ctx.font = '900 12px Nunito'; ctx.textBaseline = 'middle';
    list.forEach((g, i) => {
      const bx = x + i * 78, on = i === cur;
      ctx.fillStyle = on ? (g.kind === 'blunt' ? '#ffb02e' : g.kind === 'pierce' ? TEAL : '#e8f4ff') : 'rgba(42,33,64,.8)';
      ctx.beginPath(); ctx.roundRect(bx, y, 72, 22, 8); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = on ? INK : '#cbbfe0'; ctx.textAlign = 'center'; ctx.fillText(`${g.icon} ${g.label}`, bx + 36, y + 11.5);
    });
    ctx.textAlign = 'left'; ctx.fillStyle = '#cbbfe0'; ctx.font = '800 11px Nunito'; ctx.fillText('X: grip · hit+X: Switch Strike', x, y - 10);
    ctx.restore();
  },
});
