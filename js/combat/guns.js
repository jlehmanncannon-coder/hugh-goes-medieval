// Gun + throwable handling for the player: aim mode, firing (semi/auto/charge/delayed), spread & bloom,
// magazines, reloads with an "active reload" sweet spot, alt-fires (fan fire, overcharge, gun bash), throwing.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { input } from '../core/input.js';
import { rand, clamp, lerp, angleTo, TAU } from '../core/math.js';
import { fx, sfx, camKick, quip, hitstopFor } from './feel.js';
import { Shot, boom, plasmaTrail, smokeTrail } from './shots.js';
import { MUZZLE } from './weapon_art.js';
import { throwItem } from './throwables.js';
import { AMMO } from './weapons.js';

export const BASH = { id: '_bash', name: 'Gun Bash', type: 'melee', dmg: 12, kind: 'blunt', weight: 2, reach: 42, stam: 12, poise: 26, speed: 1.1, riposteMult: 3, color: '#fff4dc',
  swing: { shape: 'thrust', from: 0, to: 0, w: 16, wind: .08, act: .08, rec: .24, reach: 1, dmg: 1, poise: 1, knock: 340, lunge: 220, stam: 1 } };
const ACTIVE_WIN = [.48, .66];

export function gunTimers(p, dt) {
  if (p.fireCD > 0) p.fireCD -= dt;
  if (p.pumpT > 0) p.pumpT = Math.max(0, p.pumpT - dt);
}
export function cancelReload(p) { p.reloading = false; p.reloadT = 0; p.pending = null; }

const sp = () => G.state.player;
function hasAmmo(d) { const s = sp(); return d.mag ? (s.mags[d.id] || 0) > 0 : (s.ammo[d.ammo] || 0) > 0; }
function reserveOf(d) { return sp().ammo[d.ammo] || 0; }

function dryFire(p, scene, d) {
  sfx('empty'); p.fireCD = .25;
  scene.floatText(p.x, p.y - 56, 'click', '#c8c0d8', 13, .6);
  if (d.mag && reserveOf(d) > 0) startReload(p, d);
  else quip(scene, p, `Out of ${(AMMO[d.ammo]?.name || 'ammo').toLowerCase()}. Rest at an outlet to print more.`, { cd: 8, color: '#c8c0d8' });
}

export function startReload(p, d) {
  if (!d.mag || p.reloading) return false;
  const s = sp(); const m = s.mags[d.id] || 0;
  if (m >= d.mag) return false;
  if (reserveOf(d) <= 0) { quip(p.scene, p, 'No spare ammo. I could throw harsh words instead?', { cd: 6, color: '#c8c0d8' }); sfx('empty'); return false; }
  p.reloading = true; p.reloadT = 0; p.reloadTried = false; p.charging = false;
  p.reloadDur = d.reload / (p.reloadMult || 1);
  sfx('reload');
  return true;
}
function finishReload(p, d, perfect) {
  const s = sp();
  if (d.reloadStyle === 'shell') {
    if (reserveOf(d) > 0) { s.mags[d.id] = (s.mags[d.id] || 0) + 1; s.ammo[d.ammo]--; sfx('reload', { quiet: true }); }
    if ((s.mags[d.id] || 0) < d.mag && reserveOf(d) > 0) { p.reloadT = 0; return; }
    p.pumpT = .3; sfx('reload');
  } else {
    const need = d.mag - (s.mags[d.id] || 0), take = Math.min(need, reserveOf(d));
    s.mags[d.id] = (s.mags[d.id] || 0) + take; s.ammo[d.ammo] -= take;
    if (perfect) p.hotShots = d.mag;
  }
  p.reloading = false; p.reloadT = 0;
}

function muzzlePoint(p, d, a) { const m = 10 + (MUZZLE[d.id] || 20); return { x: p.x + Math.cos(a) * m, y: p.y + Math.sin(a) * m }; }

export function fireNow(p, scene, d, a, { ratio = 0, fan = false, over = false } = {}) {
  const s = sp();
  if (d.mag) s.mags[d.id] = Math.max(0, (s.mags[d.id] || 0) - (over ? 5 : 1)); else s.ammo[d.ammo] = Math.max(0, (s.ammo[d.ammo] || 0) - 1);
  const hot = p.hotShots > 0 ? 1.25 : 1; if (p.hotShots > 0) p.hotShots--;
  const moving = Math.hypot(p.vx, p.vy) > 60;
  const spread = fan ? .32 : (p.aiming ? d.aimSpread : d.spread + (moving ? .035 : 0)) + p.bloom;
  const mp = muzzlePoint(p, d, a);
  // don't spawn shots inside walls (hugging a wall): spawn from body instead
  const sx = scene.map.shotBlocked(mp.x, mp.y) ? p.x : mp.x, sy = scene.map.shotBlocked(mp.x, mp.y) ? p.y : mp.y;
  const n = d.pellets || 1;
  const chargeMult = d.charge ? lerp(1, d.charge.mult, ratio) : 1;
  for (let i = 0; i < n; i++) {
    const ang = a + (rand() - .5) * spread * (n > 1 ? 1 : 1.2);
    const speed = (d.speedMax ? lerp(d.speed, d.speedMax, ratio) : d.speed) * (n > 1 ? .85 + rand() * .3 : 1);
    const o = {
      x: sx, y: sy, angle: ang, speed, owner: p, team: 'player', dmg: d.dmg * (p.dmgMult || 1) * hot * chargeMult * (over ? 5 : 1), poise: d.poise * chargeMult * (over ? 3 : 1), knock: d.knock * (over ? 2 : 1), kind: d.kind,
      r: d.id === 'plasma_cannon' ? 8 + ratio * 7 : over ? 9 : n > 1 ? 4 : 5, range: d.range * (n > 1 ? .85 + rand() * .3 : 1), life: (d.range / speed) + .2, pierce: over ? 8 : (d.pierce || 0),
      sprite: over ? 'cb_overcharge' : d.sprite, color: hot > 1 ? '#7ff6ff' : d.color,
    };
    if (d.id === 'plasma_cannon') {
      const er = lerp(d.explode.r, d.explode.rMax, ratio), edmg = d.dmg * .8 * (p.dmgMult || 1) * chargeMult;
      o.trailFx = plasmaTrail; o.onExpire = (sc, imp) => { boom(sc, shot.x, shot.y, { r: er, dmg: edmg, owner: p, team: 'player' }); };
    }
    if (d.smoke) o.trailFx = smokeTrail;
    if ((d.weight || 1) >= 2 && n === 1) o.onHit = (sc, tg, res) => { if (res?.hit) { hitstopFor(d.weight >= 3 ? 2 : 1); sc.shake(4, .12); } };
    const shot = new Shot(o); scene.add(shot);
  }
  // feel
  p.muzzleT = .08; p.recoilT = .14; p.fireCD = 1 / d.rate;
  p.bloom = Math.min(.22, p.bloom + d.spread * .35);
  camKick(scene, a, d.recoil * (over ? 2 : 1)); scene.shake(Math.min(10, d.recoil * .45 * (over ? 2 : 1)), .1);
  p.vx -= Math.cos(a) * d.kick * (over ? 1.5 : 1); p.vy -= Math.sin(a) * d.kick * (over ? 1.5 : 1);
  sfx(over ? 'plasma' : d.sfx); fx('muzzle', scene, mp.x, mp.y - 16, { angle: a, kind: d.kind });
  if (d.smoke) fx('smoke', scene, mp.x, mp.y - 16, { n: 6 });
  if (d.ammo === 'rounds' && d.id !== 'rifle') ejectCasing(scene, p, a);
  if (d.pump || d.bolt) p.pumpT = .32;
  if (d.mag === 1 && hasAmmo(d) === false && reserveOf(d) > 0) p._autoReload = .22;
}
function ejectCasing(scene, p, a) {
  const side = a + Math.PI / 2 * (Math.cos(a) >= 0 ? -1 : 1);
  scene.particles.push({ x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, z: 18, vz: 140 + rand() * 60, gz: 700, vx: Math.cos(side) * 90 + (rand() - .5) * 40, vy: Math.sin(side) * 90, life: .9, max: .9, fade: false, draw(ctx) { ctx.fillStyle = '#ffc53d'; ctx.fillRect(-2, -1, 4, 2.2); } });
}

// heavy / alt fire. start=true on button press; otherwise called each frame in 'fan' state.
export function gunHeavy(p, dt, scene, ctl, start) {
  const d = p.weapon;
  if (start) {
    if (d.type === 'throw') return;
    if (p.reloading && !(d.mag && hasAmmo(d))) return;
    if (d.heavy === 'fan') {
      if (!hasAmmo(d)) return dryFire(p, scene, d);
      cancelReload(p); p.enter('fan'); p.fan = { t: 0, n: 0 }; return;
    }
    if (d.heavy === 'overcharge') {
      if ((sp().mags[d.id] || 0) < 5) return dryFire(p, scene, d);
      cancelReload(p); fireNow(p, scene, d, p.aim, { over: true }); p.fireCD = .6; G.hitstop(.04); return;
    }
    // gun bash
    if (!p.canSpend()) return p.noStamina();
    cancelReload(p); p.startAttack(scene, BASH.swing, 'bash', { def: BASH });
    return;
  }
  // fan fire tick
  const F = p.fan; if (!F) return p.enter('free');
  F.t -= dt;
  if (F.t <= 0) {
    if (!hasAmmo(d)) { p.fan = null; p.enter('free'); if (reserveOf(d) > 0) startReload(p, d); return; }
    fireNow(p, scene, d, p.aim + (rand() - .5) * .1, { fan: true }); p.recoilT = .07; F.t = .075; F.n++;
  }
}

export function gunUpdate(p, dt, scene, ctl, mv, moving) {
  const d = p.weapon, s = sp();
  if (d.type === 'throw') return throwUpdate(p, dt, scene, ctl);
  const free = p.state === 'free' && p.swapT <= 0;
  p.aiming = ctl && free && input.down('block');
  if (p.aiming) p.blocking = false;
  // delayed shot (flintlock pan flash)
  if (p.pending) { p.pending.t -= dt; if (p.pending.t <= 0) { const pd = p.pending; p.pending = null; if (p.state === 'free') fireNow(p, scene, d, p.aim, pd.opts); } return; }
  // auto reload after single-shot weapons
  if (p._autoReload > 0) { p._autoReload -= dt; if (p._autoReload <= 0 && !p.reloading) startReload(p, d); }
  // reloading
  if (p.reloading) {
    if (p.state === 'free' || p.state === 'roll') p.reloadT += dt;
    if (ctl && input.pressed('reload') && d.reloadStyle !== 'shell') {
      input.consume('reload');
      const f = p.reloadT / p.reloadDur;
      if (!p.reloadTried && f >= ACTIVE_WIN[0] && f <= ACTIVE_WIN[1]) {
        finishReload(p, d, true); scene.floatText(p.x, p.y - 58, 'PERFECT RELOAD!', '#7ff6ff', 16, 1); sfx('reload'); sfx('ui_click'); fx('sparks', scene, p.x, p.y - 24, { n: 6, color: '#7ff6ff' });
        return;
      } else if (!p.reloadTried) { p.reloadTried = true; p.reloadDur += .4; scene.floatText(p.x, p.y - 58, 'fumbled', '#c8c0d8', 13, .8); sfx('empty'); }
    }
    if (p.reloadT >= p.reloadDur) finishReload(p, d, false);
  } else if (ctl && input.pressed('reload') && free) startReload(p, d);
  if (!free) { if (p.charging && p.state !== 'free') p.charging = false; return; }
  if (!ctl) return;
  // firing
  if (d.charge) {
    if (!p.charging && p.fireCD <= 0 && input.buffered('light', 160)) {
      if (!hasAmmo(d)) return dryFire(p, scene, d);
      if (p.reloading) { if (d.reloadStyle === 'shell') cancelReload(p); else return; }
      p.charging = true; p.chargeT = 0; p.sprinting = false; sfx(d.id === 'sling' ? 'swing' : 'plasma', { pitch: .5 });
    }
    if (p.charging) {
      p.chargeT += dt;
      if (d.id === 'sling' && Math.floor(p.chargeT * 6) !== Math.floor((p.chargeT - dt) * 6)) sfx('swing', { quiet: true });
      if (!input.down('light') || p.chargeT > d.charge.max + 1.5) {
        p.charging = false;
        const ratio = clamp((p.chargeT - d.charge.min) / (d.charge.max - d.charge.min), 0, 1);
        fireNow(p, scene, d, p.aim, { ratio });
      }
    }
    return;
  }
  if (p.fireCD > 0) return;
  const trig = d.auto ? (input.buffered('light', 160) || input.down('light')) : input.buffered('light', 160);
  if (!trig) return;
  if (!hasAmmo(d)) return dryFire(p, scene, d);
  if (p.reloading) cancelReload(p);
  p.sprinting = false;
  if (d.delay) { p.pending = { t: d.delay, opts: {} }; p.panT = d.delay + .05; sfx('fire', { quiet: true }); p.fireCD = 1 / d.rate + d.delay; return; }
  fireNow(p, scene, d, p.aim);
}

function throwUpdate(p, dt, scene, ctl) {
  const d = p.weapon, s = sp(); p.aiming = false;
  const free = p.state === 'free' && p.swapT <= 0;
  if (!free || !ctl) { p.throwAim = false; return; }
  if (!p.throwAim && p.fireCD <= 0 && (input.buffered('light', 160) || input.buffered('heavy', 160))) {
    if ((s.ammo[d.id] || 0) <= 0) { dryFire(p, scene, { ...d, mag: 0, ammo: d.id }); return; }
    p.throwAim = true; p.throwT = 0;
  }
  if (p.throwAim) {
    p.throwT += dt;
    // target point
    let tx, ty;
    if (p.lockTarget) { tx = p.lockTarget.x; ty = p.lockTarget.y; }
    else if (input.usingPad || input.usingTouch || input.aimStick() != null) { tx = p.x + Math.cos(p.aim) * d.range * .7; ty = p.y + Math.sin(p.aim) * d.range * .7; }
    else { tx = input.mouse.x; ty = input.mouse.y + 8; }
    p.throwTarget = { x: tx, y: ty };
    p.face = angleTo(p.x, p.y, tx, ty);
    if (!input.down('light') && !input.down('heavy')) {
      p.throwAim = false; s.ammo[d.id] = Math.max(0, (s.ammo[d.id] || 0) - 1);
      throwItem(p, scene, d, tx, ty); p.enter('throw'); p.fireCD = .45; p.recoilT = .2;
    }
  }
}
