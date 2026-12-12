// AGE 6 SIGNATURE COMBAT: Power Armor "Mk. Polite".
//  * REACTOR: heat replaces stamina. Warm (+8% dmg), REDLINE (+25% dmg, +20% poise, chip self-damage), OVERHEAT lockout.
//  * VENT BURST (R): dump all heat as a fire shockwave scaled by heat. Overvent (from Redline) sheds latched drones,
//    reveals cloaked stalkers and makes the next attack a guaranteed crit.
//  * SHIELD + HARVEST: a regenerating shield layer over Hull. Kills refill it (drone 1, elite 8, riposte kill 25).
//  * THRUSTER DASH: perfect dashes (dodging a live threat) cool the reactor, slow time and prime a crit.
//  * ANACHRONISM CHAIN: hits from different eras build a chain (tier = distinct eras, max 7): +6% dmg / -4% heat per tier.
//  * ERA ECHOES: hold Block + Light/Heavy/Dodge for a signature move from every earlier age.
//  * A BRIEF HISTORY OF VIOLENCE: at chain tier 7, Block + R (or Block+Light+Heavy) = the whole history syllabus.
// All of it only runs while G.state.age === 6; every patch calls through to the original.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Projectile } from '../../core/projectile.js';
import { clamp, dist, angleTo, angleDiff, rand, lerp, TAU } from '../../core/math.js';
import { Player } from '../../combat/player.js';
import { quip } from '../../combat/feel.js';
import { isA6, HUB, S7, wrap, pick, VIOLET, RED } from './common.js';

export const RX = {
  warm: 50, red: 75, warmDmg: 1.08, redDmg: 1.25, redPoise: 1.2, redSelf: 3, coolDelay: .6, coolSlow: 8, coolFast: 22,
  overLock: 1.1, overTo: 40, overTaken: 1.25, heatK: .62, shield: 120, shieldRegen: 30, shieldDelay: 3,
  harvest: { drone: 1, elite: 8, riposte: 25 }, chainWin: 2.5, chainPerTier: .25, chainDmg: .06, chainHeat: .04,
};
// eras of weapons (weapon.age, with a few power-armor-era fixes)
const ERA_FIX = { energy_blade: 6, laser_rifle: 6, plasma_cannon: 6, gravity_hammer: 6, escalation_lance: 6, brasshorn_bellower: 6, hold_music_projector: 6 };
export const eraOf = d => d ? (ERA_FIX[d.id] ?? clamp(d.age ?? 0, 0, 6)) : 0;
export const ERA_NAMES = ['Muck', 'Feudal', 'Renaissance', 'Smog', 'Modern', 'Space', 'Galactic'];
export const ERA_YEARS = [1066, 1300, 1520, 1850, 1960, 2050];
export const ERA_COLORS = ['#7a9a3a', '#9a6a3a', '#b8577a', '#8a8a9a', '#3a7ab8', '#3ab8b0', '#c05aff'];
const ENERGY = { laser_pistol: 4, laser_rifle: 0, plasma_cannon: 26, hold_music_projector: 0 };
const QUIPS = {
  red: ['Running a little warm. Like a good pie.', 'My reactor would like a word.', 'Thermal limits are more of a suggestion.'],
  over: ['I\'ve been asked to sit quietly for a moment.', 'Hot! Hot! Apologies, hot!'],
  vent: ['Sorry about the steam.', 'Clearing the queue.', 'Venting. Please stand back. Further. Thank you.'],
  perfect: ['Pardon me.', 'Excuse me, coming through.', 'Missed me! Respectfully.'],
  tier7: ['Ah. The whole history syllabus.', 'Every era, all at once. Very educational.'],
  old: ['Vintage.', 'Back by popular demand.'],
  superEnd: ['That concludes our brief history. Questions?', 'Thank you for attending this historical reenactment.', 'Please rate your experience of human progress.'],
};

// ------------------------------------------------------------------------------------------- state
export function r6(p) {
  if (!p.r6) p.r6 = { heat: 0, coolT: 9, overT: 0, shield: RX.shield, shieldMax: RX.shield, hurtT: 9, zone: 'cool', critT: 0, chain: [], chainSet: new Set(), chainT: 0, last: -1, tier: 0,
    blockHeldT: 0, act: null, killsT: 0, kills: 0, latched: 0, perfectT: 0, superFx: null, feintT: 0, eraNow: null, coreMult: 1, lastMag: null, lastWeapon: null, redSaid: 0 };
  return p.r6;
}
const R6 = p => r6(p);
HUB.r6 = r6;
const zoneOf = h => h >= 100 ? 'over' : h >= RX.red ? 'red' : h >= RX.warm ? 'warm' : 'cool';
export function addHeat(p, n) {
  const S = R6(p); if (n > 0) { n *= 1 - RX.chainHeat * S.tier; S.coolT = 0; }
  S.heat = clamp(S.heat + n, 0, 100);
  if (S.heat >= 100 && S.overT <= 0) overheat(p, p.scene);
}
HUB.addHeat = addHeat;
function overheat(p, scene) {
  const S = R6(p); S.overT = RX.overLock * (G.state?.settings7?.courtesy ? .55 : 1); S.heat = RX.overTo;
  G.sfx('crime_alarm', { pitch: 1.6 }); if (scene) { scene.shake(6, .3); G.fx('smoke', scene, p.x, p.y - 30, { n: 14 }); scene.floatText(p.x, p.y - 64, 'OVERHEAT!', '#ffffff', 22, 1.2); }
  quip(scene, p, pick(QUIPS.over), { cd: 5, color: '#ffd0d0' });
  // emergency vent: a weak puff that still shoves things away
  if (scene) scene.hit({ owner: p, team: 'player', shape: 'circle', x: p.x, y: p.y, r: 80, dmg: 4, poise: 10, knock: 260, kind: 'fire', hitSet: new Set(), era: 6 });
  HUB.tide?.shed?.(scene, 99);
  p.enter('free'); p.blocking = false; p.charging = false;
}

// ------------------------------------------------------------------------------------------- chain
export function chainAdd(p, era) {
  const S = R6(p); if (era == null) return;
  if (S.last !== era) { S.chain.push(era); S.chainSet.add(era); S.last = era; }
  S.chainT = RX.chainWin + RX.chainPerTier * S.chainSet.size;
  const before = S.tier; S.tier = S.chainSet.size;
  if (S.tier > before) { S.tierPop = .5; if (S.tier === 7) { G.sfx('levelup'); quip(p.scene, p, pick(QUIPS.tier7), { cd: 8, color: '#ffc53d' }); p.scene?.floatText(p.x, p.y - 70, 'CHAIN 7: HOLD BLOCK + R', '#ffc53d', 18, 1.6); } }
}
export function chainBreak(p) { const S = R6(p); if (S.tier >= 2) p.scene?.floatText(p.x, p.y - 60, 'chain broken', '#c8a0ff', 13, .8); S.chain.length = 0; S.chainSet.clear(); S.last = -1; S.tier = 0; S.chainT = 0; }
HUB.chainAdd = chainAdd;
export function harvest(p, n) { const S = R6(p); S.shield = Math.min(S.shieldMax, S.shield + n); }
HUB.harvest = harvest;
export function countKills(p, n) {
  const S = R6(p); S.kills += n; S.killsT = 2; S.killPop = .3; const st = S7(); st.ticketsClosed = (st.ticketsClosed || 0) + n; st.bestTickets = Math.max(st.bestTickets || 0, S.kills);
  for (const [k, line] of [[50, 'That\'s a lot of tickets.'], [100, 'I\'ll need a bigger inbox.'], [200, 'Have you considered not swarming?']]) if (S.kills >= k && S.kills - n < k) quip(p.scene, p, line, { cd: 1, color: '#ffc53d' });
}
HUB.countKills = countKills;

// ------------------------------------------------------------------------------------------- dmg mult
wrap(Player.prototype, 'refreshStats', orig => function (init) {
  orig.call(this, init);
  if (!isA6() || !this.r6) return;
  const S = this.r6, zone = S.zone;
  let m = zone === 'red' ? RX.redDmg : zone === 'warm' ? RX.warmDmg : 1;
  m *= 1 + RX.chainDmg * S.tier;
  if (S.critT > 0) m *= 1.5;
  S.coreMult = this.dmgMult * m;
  const era = eraOf(this.weapon); const archive = era < 6 ? 1 + .35 * (6 - era) * .5 : 1;
  this.dmgMult *= m * archive;
  this.maxPoise += 50; // Hugh is a tank in power armor
  if (S.overT > 0) this.speedMult *= .6;
  if (S.latched > 0) this.speedMult *= Math.max(.6, 1 - .05 * S.latched);
  if (S.zeroG) this.speedMult *= 1.08;
});

// ------------------------------------------------------------------------------------------- update
wrap(Player.prototype, 'update', orig => function (dt, scene) {
  if (!isA6() || this.dying) return orig.call(this, dt, scene);
  const S = R6(this), ctl = !this.frozen && input.enabled && !G.paused;
  // timers
  if (S.overT > 0) { S.overT -= dt; if (S.overT <= 0) { S.overT = 0; this.exhausted = false; } }
  if (S.critT > 0) S.critT -= dt; if (S.feintT > 0) S.feintT -= dt; if (S.perfectT > 0) S.perfectT -= dt;
  if (S.tierPop > 0) S.tierPop -= dt; if (S.killPop > 0) S.killPop -= dt;
  if (S.chainT > 0) { S.chainT -= dt; if (S.chainT <= 0) chainBreak(this); }
  if (S.killsT > 0) { S.killsT -= dt; if (S.killsT <= 0) S.kills = 0; }
  S.blockHeldT = ctl && input.down('block') ? S.blockHeldT + dt : 0;
  // inputs: chords, super, vent (only when the base controller would accept an action)
  const canAct = ctl && S.overT <= 0 && !S.act && (this.state === 'free' || (this.state === 'attack' && this.atk && this.atk.t >= this.atk.sw.wind + this.atk.sw.act) || this.state === 'charge');
  if (canAct) {
    const chord = S.blockHeldT >= .05;
    const superIn = chord && S.tier >= 7 && (input.pressed('reload') || (input.pressed('heavy') && input.down('light')) || (input.pressed('light') && input.down('heavy')));
    if (superIn) { for (const a of ['reload', 'light', 'heavy']) input.consume(a); startSuper(this, scene); }
    else if (chord && (input.pressed('light') && (this.weapon.type !== 'ranged'))) { input.consume('light'); startEcho(this, scene, S7().echoSlots[0]); }
    else if (chord && input.pressed('heavy')) { input.consume('heavy'); startEcho(this, scene, S7().echoSlots[1]); }
    else if (chord && input.pressed('dodge')) { input.consume('dodge'); startEcho(this, scene, S7().echoSlots[2]); }
    else if (input.pressed('reload')) { input.consume('reload'); startVent(this, scene); }
  } else if (ctl && input.pressed('reload')) input.consume('reload');
  // stamina is the inverse of heat; freeze base regen so we can measure what the base controller spends
  const cap = this.maxStamina || 100;
  this.stamina = S.overT > 0 ? 0 : Math.max(1, cap * (1 - S.heat / 100));
  this.exhausted = S.overT > 0; this.stamDelay = 1;
  const s0 = this.stamina;
  if (S.overT > 0) { this.fireCD = Math.max(this.fireCD, .1); this.blocking = false; this.parryT = 0; }
  const d = this.weapon, sp = G.state.player;
  const magBefore = d?.type === 'ranged' && d.mag ? (sp.mags[d.id] || 0) : null;
  // custom action states run instead of the base controller
  if (S.act) { this.tickActor(dt); this.timers(dt); runAct(this, scene, dt); this.busy = true; S.lastWeapon = d?.id; }
  else orig.call(this, dt, scene);
  if (this.dying) return;
  // heat from what the base controller spent
  const drained = Math.max(0, s0 - this.stamina);
  if (drained > .01 && S.overT <= 0) addHeat(this, drained * RX.heatK);
  // energy weapons: no magazines in power armor, each shot heats the reactor instead
  if (magBefore != null && d && (d.id in ENERGY || d.kind === 'laser' || d.kind === 'plasma')) {
    const after = sp.mags[d.id] || 0, shots = magBefore - after;
    if (shots > 0) { const per = ENERGY[d.id] || (d.rate ? 18 / d.rate : 6); addHeat(this, per * shots); S.coolT = 0; }
    sp.mags[d.id] = d.mag; if (this.reloading) { this.reloading = false; this.reloadT = 0; }
    this.mag = d.mag; this.reserve = Math.max(this.reserve || 0, 99);
  }
  // cooling
  S.coolT += dt;
  if (S.overT <= 0 && !S.act) S.heat = Math.max(0, S.heat - (S.coolT < RX.coolDelay ? RX.coolSlow : RX.coolFast) * (S.coolMult || 1) * dt);
  if (S.ambientHeat) addHeat(this, S.ambientHeat * dt);
  // zones
  const z = S.overT > 0 ? 'over' : zoneOf(S.heat);
  if (z !== S.zone) { if (z === 'red' && G.time - S.redSaid > 20) { S.redSaid = G.time; quip(scene, this, pick(QUIPS.red), { cd: 10, color: '#ffb0a0' }); G.sfx('ui_click', { pitch: .6 }); } S.zone = z; }
  if (S.zone === 'red') {
    if (this.hp > 1) this.hp = Math.max(1, this.hp - RX.redSelf * dt);
    if (rand() < dt * 14) scene.particles.push({ x: this.x + (rand() - .5) * 20, y: this.y - 20 - rand() * 20, vx: (rand() - .5) * 30, vy: -60, life: .7, max: .7, size: 7, color: 'rgba(255,240,240,.55)', grav: -30, top: true });
  }
  this.stamina = S.overT > 0 ? 0 : Math.max(1, cap * (1 - S.heat / 100));
  // shield regen
  S.hurtT += dt; if (S.hurtT > RX.shieldDelay && S.shield < S.shieldMax) S.shield = Math.min(S.shieldMax, S.shield + RX.shieldRegen * dt);
  S.shieldMax = RX.shield + (G.state.tech?.g7_t_apology_field ? 40 : 0) + (G.state.tech?.g7_t_mk_sincere ? 30 : 0);
  S.lastWeapon = d?.id;
});

// ------------------------------------------------------------------------------------------- hits taken
wrap(Player.prototype, 'onBeforeHit', orig => function (info, scene) {
  if (!isA6()) return orig.call(this, info, scene);
  const S = R6(this);
  // Maestro's Feint: anything that touches Hugh in the window gets countered
  if (S.feintT > 0 && !info.hazard) return feintCounter(this, info, scene);
  if (S.act?.invuln) return { hit: false, immune: true };
  const res = orig.call(this, info, scene);
  if (res) { // parry / deflect: cool down + shield
    if (res.parried) { S.heat = Math.max(0, S.heat - 15); S.shield = Math.min(S.shieldMax, S.shield + 10); if (info.projectile?.spamBubble) quip(scene, this, pick(['Marked as spam.', 'Unsubscribed.', 'Reported.']), { cd: 1, color: '#7ff6ff' }); }
    return res;
  }
  if (S.overT > 0) info.dmg = (info.dmg || 0) * RX.overTaken;
  // shield layer absorbs before hull
  if (S.shield > 0 && info.dmg > 0) {
    const eff = info.dmg * (1 - (this.armor || 0));
    const take = Math.min(S.shield, eff); S.shield -= take; S.hurtT = 0; S.shieldHit = .25;
    if (scene) { scene.floatText(this.x + (rand() - .5) * 14, this.y - 46, Math.round(take), '#7ff6ff', 15, .6); G.fx('sparks', scene, this.x, this.y - 20, { n: 5, color: '#7ff6ff' }); }
    G.sfx('block', { pitch: 1.5, vol: .5 });
    const left = eff - take;
    if (left <= .5) { if (info.knock) { const a = info.angle ?? 0; this.vx += Math.cos(a) * info.knock * .25; this.vy += Math.sin(a) * info.knock * .25; } this.invuln = Math.max(this.invuln, .1); return { hit: false, shielded: true }; }
    info.dmg = left / (1 - (this.armor || 0));
  }
  return null;
});
wrap(Player.prototype, 'onHurt', orig => function (info, scene, dmg, staggered) {
  if (isA6()) { const S = R6(this); S.hurtT = 0; if (dmg > 0) chainBreak(this); }
  return orig.call(this, info, scene, dmg, staggered);
});

// ------------------------------------------------------------------------------------------- thruster dash
wrap(Player.prototype, 'startRoll', orig => function (mv, moving) {
  const r = orig.call(this, mv, moving);
  if (!isA6()) return r;
  const S = R6(this), sc = this.scene; if (!sc) return r;
  if (this.roll) { this.roll.peak *= S.zeroG ? 1.6 : 1.12; }
  for (let i = 0; i < 10; i++) { const a = (this.roll?.dir ?? 0) + Math.PI + (rand() - .5) * .8, s = 120 + rand() * 160; sc.particles.push({ x: this.x, y: this.y - 16, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .35, max: .35, size: 6, color: rand() < .5 ? '#7ff6ff' : '#ffffff', drag: 4 }); }
  // perfect dash: a live threat was about to land on us
  if (S.perfectT <= 0 && threatNear(this, sc)) perfectDash(this, sc);
  HUB.tide?.shed?.(sc, Math.ceil((S.latched || 0) / 2));
  return r;
});
function threatNear(p, sc) {
  for (const e of sc.entities) {
    if (e.dead || e === p) continue;
    if (e instanceof Projectile) { if (e.team !== 'player' && dist(e.x, e.y, p.x, p.y) < 90 + (e.r || 4)) { const a = Math.atan2(e.vy, e.vx), to = angleTo(e.x, e.y, p.x, p.y); if (Math.abs(angleDiff(a, to)) < 1.2) return true; } continue; }
    if (!sc.hostile(p, e) || e.hp == null) continue;
    const d = dist(e.x, e.y, p.x, p.y);
    const A = e.atk; if (A && A.a && (A.phase === 'active' || (A.phase === 'windup' && A.dur - A.t < .3)) && d < (A.a.reach || 60) + (A.a.lunge ? 120 : 40) + e.r) return true;
    if (e.isBoss && e.telegraph > 0 && e.telegraph < .4 && d < 320) return true;
    if (e.perfectable && e.perfectable(p)) return true;
  }
  return !!HUB.tide?.leaping?.(sc, p.x, p.y, 70) || !!HUB.overmind?.threat?.(sc, p);
}
function perfectDash(p, sc) {
  const S = R6(p); S.perfectT = .6; S.heat = Math.max(0, S.heat - 20); S.critT = Math.max(S.critT, .8);
  G.slowmo(.6, .25); G.sfx('parry', { pitch: 1.4 });
  sc.floatText(p.x, p.y - 64, 'PERFECT DASH!', '#7ff6ff', 18, 1);
  const ghost = { x: p.x, y: p.y, f: p.face };
  sc.decals.push({ x: ghost.x, y: ghost.y, life: .5, fade: .5, draw(ctx) { ctx.globalAlpha *= .5; ctx.strokeStyle = '#7ff6ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -22, 14, 24, 0, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -40, 11, 0, TAU); ctx.stroke(); } });
  quip(sc, p, pick(QUIPS.perfect), { chance: .4, cd: 8, color: '#7ff6ff' });
}

// ------------------------------------------------------------------------------------------- vent burst
function startVent(p, sc) {
  const S = R6(p); const heat = S.heat;
  S.act = { kind: 'vent', t: 0, heat, over: heat >= RX.red, done: false, hyper: true };
  p.enter('a6_vent'); p.blocking = false; p.hyper = true; p.vx *= .3; p.vy *= .3;
  G.sfx('fire', { pitch: .7 });
}
function doVent(p, sc, A) {
  const S = R6(p), h = A.heat, small = h < 20;
  const r = small ? 60 : Math.min(200, 60 + h * 1.4), dmg = small ? 5 : Math.min(90, h * .9) * (S.coreMult || 1);
  sc.hit({ owner: p, team: 'player', shape: 'circle', x: p.x, y: p.y, r, dmg, poise: small ? 5 : h * .8, knock: 220 + h * 3, kind: 'fire', hitSet: new Set(), era: 6, vent: true });
  S.heat = 0; S.coolT = 9; S.lastVent = { t: G.time, heat: h };
  try { bus.emit('a6:vent', { p, heat: h, scene: sc, over: A.over }); } catch (e) { console.error(e); }
  G.fx('shockwave', sc, p.x, p.y, { r, color: A.over ? '#ffb0a0' : '#e8f4ff' }); sc.shake(small ? 2 : 4 + h / 14, .3);
  for (let i = 0; i < (small ? 8 : 26); i++) { const a = rand() * TAU, s = 80 + rand() * r * 2; sc.particles.push({ x: p.x, y: p.y - 18, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .7, life: .6 + rand() * .4, max: 1, size: 10 + rand() * 12, color: A.over ? 'rgba(255,200,180,.6)' : 'rgba(240,246,255,.6)', drag: 3, top: true }); }
  G.sfx(small ? 'dodge' : 'explosion', { vol: .5 });
  if (small) { sc.floatText(p.x, p.y - 56, 'pfft', '#c8c0d8', 13, .7); return; }
  // old guns get an instant steam reload
  const d = p.weapon, sp = G.state.player;
  if (d?.type === 'ranged' && d.mag && d.ammo) { const need = d.mag - (sp.mags[d.id] || 0), take = Math.min(need, sp.ammo[d.ammo] || 0); if (take > 0) { sp.mags[d.id] = (sp.mags[d.id] || 0) + take; sp.ammo[d.ammo] -= take; p.reloading = false; } }
  const shed = HUB.tide?.shed?.(sc, A.over ? 99 : 0, true) || 0;
  const n = (HUB.tide?.killedLast || 0) + shed;
  if (A.over) {
    S.critT = Math.max(S.critT, 1); sc.floatText(p.x, p.y - 70, 'OVERVENT!', '#ffb0a0', 20, 1);
    for (const e of sc.entities) if (!e.dead && e.kind === 'swarm_stalker' && dist(e.x, e.y, p.x, p.y) < r * 1.5) { e.reveal = 3; e.revealed7 = 3; }
    HUB.tide?.revealAll?.(3);
  }
  if (n >= 10) quip(sc, p, pick(QUIPS.vent), { cd: 8 });
}

// ------------------------------------------------------------------------------------------- era echoes
export const ECHOES = {
  ditch_haymaker: { era: 0, name: 'Ditch Haymaker', boss: 'gristlemaw', heat: 16, desc: 'A club from nowhere. 360° bonk, leaves a slowing mud field.', dur: .78 },
  siege_charge: { era: 1, name: 'Siege Charge', boss: 'baron_bastion', heat: 18, desc: 'Shield-first lance rush. Carries enemies; walls splat them.', dur: .92 },
  maestro_feint: { era: 2, name: 'Maestro\'s Feint', boss: 'maestro_volo', heat: 8, desc: 'A theatrical fake. Anything that touches you in the window gets countered.', dur: 1.0 },
  six_shot_fan: { era: 3, name: 'Six-Shot Fan', boss: 'iron_matron', heat: 14, desc: 'Fan a six-gun from the hip: six shots in a 90° cone.', dur: .71 },
  danger_close: { era: 4, name: 'Danger Close', boss: 'general_tantrum', heat: 20, desc: 'Throw a smoke marker, salute. Five explosions walk forward.', dur: .5 },
  booster_stomp: { era: 5, name: 'Booster Stomp', boss: 'rival_rocket', heat: 22, desc: 'Jetpack hop (airborne = immune), shockwave landing.', dur: .81 },
};
export const echoUnlocked = id => { const E = ECHOES[id]; return !!E && (G.flag('boss_' + E.boss) || G.flag('g7_all_echoes')); };
HUB.ECHOES = ECHOES; HUB.echoUnlocked = echoUnlocked;
function aimPoint(p) { if (p.lockTarget && !p.lockTarget.dead) return { x: p.lockTarget.x, y: p.lockTarget.y }; if (input.usingPad || input.usingTouch) return { x: p.x + Math.cos(p.aim) * 200, y: p.y + Math.sin(p.aim) * 200 }; return { x: input.mouse.x, y: input.mouse.y }; }
function startEcho(p, sc, id) {
  const E = ECHOES[id]; if (!E) return;
  if (!echoUnlocked(id)) { sc.floatText(p.x, p.y - 60, `${E.name}: memory locked (beat its age's boss)`, '#c8a0ff', 13, 1.2); G.sfx('empty'); return; }
  const S = R6(p);
  addHeat(p, E.heat); if (S.overT > 0) return;
  const dir = p.lockTarget && !p.lockTarget.dead ? angleTo(p.x, p.y, p.lockTarget.x, p.lockTarget.y) : p.aim;
  S.act = { kind: 'echo', id, E, t: 0, dir, hs: new Set(), hyper: true, fired: 0 };
  p.enter('a6_echo'); p.face = dir; p.blocking = false; p.hyper = true; p.vx *= .3; p.vy *= .3;
  S.eraNow = E.era;
  sc.floatText(p.x, p.y - 74, E.name.toUpperCase(), ERA_COLORS[E.era], 16, .9);
  G.sfx('swing_heavy', { pitch: .8 + E.era * .08 });
  if (id === 'maestro_feint') { S.feintT = .45; S.act.invuln = false; }
  if (id === 'booster_stomp') { const t = aimPoint(p), d = Math.min(220, dist(p.x, p.y, t.x, t.y)), a = angleTo(p.x, p.y, t.x, t.y); S.act.from = { x: p.x, y: p.y }; S.act.to = { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d }; }
  if (id === 'danger_close') { const L = 300, c = Math.cos(dir), s = Math.sin(dir); S.act.line = { x: p.x + c * 60, y: p.y + s * 60, x2: p.x + c * (60 + L), y2: p.y + s * (60 + L) };
    const Ln = S.act.line; sc.decals.push({ x: Ln.x, y: Ln.y, life: 2.2, fade: .3, draw(ctx) { ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Ln.x2 - Ln.x, Ln.y2 - Ln.y); ctx.stroke(); ctx.setLineDash([]); } }); }
}
function echoHit(p, sc, A, spec) { const S = R6(p); return sc.hit({ owner: p, team: 'player', hitSet: A.hs, era: A.E.era, echo: A.id, ...spec, dmg: spec.dmg * (S.coreMult || 1) }); }
const ECHO_RUN = {
  ditch_haymaker(p, sc, A, dt) {
    p.vx *= .8; p.vy *= .8;
    if (A.t >= .28 && !A.fired) { A.fired = 1;
      echoHit(p, sc, A, { shape: 'circle', x: p.x, y: p.y, r: 110, dmg: 70, poise: 50, knock: 300, kind: 'blunt' });
      G.fx('shockwave', sc, p.x, p.y, { r: 120, color: '#a08050' }); G.fx('dust', sc, p.x, p.y, { n: 18 }); sc.shake(9, .3); G.sfx('hit_heavy');
      HUB.planets?.mudField?.(sc, p.x, p.y, 120, 4);
    }
  },
  siege_charge(p, sc, A, dt) {
    if (A.t < .12) { p.vx *= .7; p.vy *= .7; return; }
    if (A.t < .57) { A.invuln = true; const v = 280 / .45; p.vx = Math.cos(A.dir) * v; p.vy = Math.sin(A.dir) * v;
      const hits = echoHit(p, sc, A, { shape: 'circle', x: p.x + Math.cos(A.dir) * 22, y: p.y + Math.sin(A.dir) * 22, r: 34, dmg: 55, poise: 70, knock: 520, kind: 'pierce', angle: A.dir });
      for (const h of hits) { const tg = h.target; const wx = tg.x + Math.cos(A.dir) * (tg.r + 30), wy = tg.y + Math.sin(A.dir) * (tg.r + 30);
        if (sc.map.walkBlocked(wx, wy) && !tg.dead) { tg.takeHit?.({ owner: p, team: 'player', dmg: 60 * (R6(p).coreMult || 1), poise: 80, knock: 0, kind: 'blunt', angle: A.dir, era: 1 }, sc); tg.stagger?.(1.2); sc.floatText(tg.x, tg.y - 50, 'WALL SPLAT!', '#ffc53d', 18, 1); sc.shake(10, .3); G.sfx('hit_heavy'); } }
      if (rand() < .6) G.fx('dust', sc, p.x, p.y, { n: 2 });
      if (sc.map.walkBlocked(p.x + Math.cos(A.dir) * 20, p.y + Math.sin(A.dir) * 20)) A.t = .57;
    } else { A.invuln = false; p.vx *= .82; p.vy *= .82; }
  },
  maestro_feint(p, sc, A, dt) { p.vx *= .8; p.vy *= .8; if (A.t > .45 && !A.fired && !A.countered) { A.fired = 1; sc.floatText(p.x, p.y - 56, 'whiff', '#c8c0d8', 12, .6); } },
  six_shot_fan(p, sc, A, dt) {
    p.vx *= .85; p.vy *= .85;
    while (A.fired < 6 && A.t >= .1 + A.fired * .06) {
      const a = A.dir + (A.fired / 5 - .5) * 1.571 + (rand() - .5) * .06; A.fired++;
      const pr = new Projectile({ x: p.x + Math.cos(a) * 18, y: p.y - 14 + Math.sin(a) * 18, angle: a, speed: 900, owner: p, team: 'player', dmg: 18 * (R6(p).coreMult || 1), poise: 6, knock: 80, kind: 'bullet', r: 5, range: 360, color: '#ffe066', width: 3 });
      pr.era = 3; sc.add(pr); G.sfx('gunshot', { vol: .5 }); G.fx('muzzle', sc, p.x + Math.cos(a) * 20, p.y - 14 + Math.sin(a) * 20, { angle: a });
    }
  },
  danger_close(p, sc, A, dt) {
    p.vx *= .8; p.vy *= .8;
    if (A.t >= .2 && !A.thrown) { A.thrown = 1; G.sfx('swing'); quip(sc, p, 'Danger close! Sorry in advance.', { chance: .3, cd: 10 }); const L = A.line;
      for (let i = 0; i < 5; i++) { const k = i / 4, x = lerp(L.x, L.x2, k), y = lerp(L.y, L.y2, k);
        sc.decals.push({ x, y, life: 1.2 + i * .15, fade: .1, draw(ctx, d) { ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 70, 56, 0, 0, TAU); ctx.stroke(); } });
        HUB.later?.(1.2 + i * .15, () => { if (!sc.player) return; sc.hit({ owner: p, team: 'player', shape: 'circle', x, y, r: 70, dmg: 60 * (R6(p).coreMult || 1), poise: 40, knock: 360, kind: 'explosion', hitSet: new Set(), era: 4 }); G.fx('explosion', sc, x, y, { r: 70 }); G.sfx('explosion', { vol: .6 }); sc.shake(6, .2); }, sc); } }
  },
  booster_stomp(p, sc, A, dt) {
    if (A.t < .06) return;
    const k = clamp((A.t - .06) / .55, 0, 1);
    if (k < 1) { A.invuln = true; p.x = lerp(A.from.x, A.to.x, k); p.y = lerp(A.from.y, A.to.y, k); p.vx = p.vy = 0; p.z = Math.sin(k * Math.PI) * 70;
      // steer mid-air
      const mv = input.move(); A.to.x += mv.x * 160 * dt; A.to.y += mv.y * 160 * dt;
      if (rand() < .8) sc.particles.push({ x: p.x, y: p.y - p.z, vx: (rand() - .5) * 40, vy: 120, life: .3, max: .3, size: 7, color: rand() < .5 ? '#ffb02e' : '#ff6a2a' }); }
    else if (!A.fired) { A.fired = 1; A.invuln = false; p.z = 0; if (sc.map.walkBlocked(p.x, p.y)) { p.x = A.from.x; p.y = A.from.y; }
      echoHit(p, sc, A, { shape: 'circle', x: p.x, y: p.y, r: 130, dmg: 80, poise: 60, knock: 420, kind: 'blunt' });
      G.fx('shockwave', sc, p.x, p.y, { r: 130 }); G.fx('dust', sc, p.x, p.y, { n: 16 }); sc.shake(10, .3); G.sfx('explosion', { vol: .5 }); }
  },
};
function feintCounter(p, info, sc) {
  const S = R6(p); S.feintT = 0; if (S.act) S.act.countered = true;
  G.hitstop(.1); G.slowmo(.4, .3); G.sfx('parry'); sc.floatText(p.x, p.y - 64, 'TOUCHÉ!', '#ffc53d', 22, 1.1);
  const pr = info.projectile;
  if (pr) { if (pr.deflectable || pr.spamBubble) { const o = pr.owner; pr.deflect(p, o && !o.dead ? angleTo(pr.x, pr.y, o.x, o.y) : pr.angle + Math.PI); } else pr.dead = true; }
  const o = info.owner;
  if (o && o !== p && !o.dead && o.hp != null) {
    o.stagger?.(o.isBoss ? .8 : 1.2); o.riposteT = Math.max(o.riposteT || 0, 1.2);
    p.x = o.x - Math.cos(angleTo(o.x, o.y, p.x, p.y)) * -(o.r + p.r + 6); p.y = o.y - Math.sin(angleTo(o.x, o.y, p.x, p.y)) * -(o.r + p.r + 6);
    if (sc.map.walkBlocked(p.x, p.y)) { p.x = o.x + (o.r + 20); p.y = o.y; }
    const res = o.takeHit({ owner: p, team: 'player', dmg: 120 * (S.coreMult || 1), poise: 100, knock: 300, kind: 'pierce', angle: angleTo(p.x, p.y, o.x, o.y), riposteMult: 2.5, era: 2 }, sc);
    bus.emit('hit', { scene: sc, target: o, spec: { owner: p, era: 2, kind: 'pierce' }, res });
    if (res?.killed && o.team === 'enemy') { G.state.stats.kills++; bus.emit('enemy:killed', { scene: sc, e: o, spec: { owner: p, riposte: true } }); }
  }
  S.heat = Math.max(0, S.heat - 15);
  return { hit: false, parried: true };
}

// ------------------------------------------------------------------------------------------- super
function startSuper(p, sc) {
  const S = R6(p);
  const c = p.lockTarget && !p.lockTarget.dead ? p.lockTarget : null;
  S.act = { kind: 'super', t: 0, beat: 0, invuln: true, center: c, hs: [] };
  p.enter('a6_super'); p.hyper = true; p.blocking = false; p.vx = p.vy = 0;
  G.slowmo(.5, .3); G.sfx('boss_intro'); sc.shake(8, .4);
  S.superFx = { t: 0, beat: -1 };
  bus.emit('g7:super', {});
}
const BEATS = [
  { era: 0, dmg: 40, kind: 'blunt', fx: 'dust', label: 'BONK' }, { era: 1, dmg: 40, kind: 'pierce', fx: 'sparks', label: 'JOUST' },
  { era: 2, dmg: 40, kind: 'pierce', fx: 'slash', label: 'FLOURISH' }, { era: 3, dmg: 40, kind: 'bullet', fx: 'muzzle', label: 'BANG BANG' },
  { era: 4, dmg: 60, kind: 'explosion', fx: 'explosion', label: 'KABOOM' }, { era: 5, dmg: 60, kind: 'blunt', fx: 'shockwave', label: 'LIFTOFF' },
  { era: 6, dmg: 120, kind: 'plasma', fx: 'shockwave', label: 'PLASMA' },
];
function runSuper(p, sc, A, dt) {
  const S = R6(p); p.vx = p.vy = 0;
  if (S.superFx) S.superFx.t = A.t;
  while (A.beat < 7 && A.t >= .3 + A.beat * .28) {
    const B = BEATS[A.beat]; A.beat++; if (S.superFx) S.superFx.beat = A.beat - 1;
    const c = A.center && !A.center.dead ? A.center : p;
    const res = sc.hit({ owner: p, team: 'player', shape: 'circle', x: c.x, y: c.y, r: 220, dmg: B.dmg * (S.coreMult || 1), poise: 300 / 7, knock: B.era === 6 ? 520 : 140, kind: B.kind, hitSet: new Set(), era: B.era, superBeat: true });
    for (const h of res) if (!h.target.isBoss && A.beat === 7) h.target.stagger?.(1.4);
    G.fx(B.fx === 'muzzle' ? 'sparks' : B.fx, sc, c.x + (rand() - .5) * 120, c.y + (rand() - .5) * 90, { r: 160, n: 16, angle: rand() * TAU });
    G.fx('shockwave', sc, c.x, c.y, { r: 220, color: ERA_COLORS[B.era] });
    G.sfx(['hit_heavy', 'hit', 'swing', 'gunshot', 'explosion', 'explosion', 'plasma'][B.era]); sc.shake(6 + B.era, .25); G.hitstop(.04);
    sc.floatText(c.x, c.y - 80 - A.beat * 6, B.label, ERA_COLORS[B.era], 20 + A.beat * 2, .9);
  }
  if (A.t >= 2.4) {
    S.act = null; chainBreak(p); S.chainT = 0; p.enter('free'); p.hyper = false; S.superFx = null;
    quip(sc, p, pick(QUIPS.superEnd), { cd: 1, color: '#ffc53d' });
  }
}

// ------------------------------------------------------------------------------------------- action runner
function runAct(p, sc, dt) {
  const S = R6(p), A = S.act; A.t += dt;
  p.hyper = true;
  if (A.invuln) p.invuln = Math.max(p.invuln, dt * 2);
  if (A.kind === 'vent') {
    p.vx *= .8; p.vy *= .8;
    if (A.t >= .12 && !A.done) { A.done = true; doVent(p, sc, A); }
    if (A.t >= .52) { S.act = null; p.enter('free'); p.hyper = false; }
    return;
  }
  if (A.kind === 'super') return runSuper(p, sc, A, dt);
  if (A.kind === 'echo') {
    ECHO_RUN[A.id]?.(p, sc, A, dt);
    if (A.t >= A.E.dur) { S.act = null; S.eraNow = null; p.enter('free'); p.hyper = false; p.z = 0; }
  }
}
// echo/vent hits should still count when they came through a projectile
bus.on('hit', ({ scene, target, spec, res }) => {
  if (!isA6() || !res || res.hit === false) return;
  const p = scene?.player; if (!p || p.dying) return;
  const owner = spec.owner, viaProj = spec.projectile;
  if (owner !== p && viaProj?.owner !== p) return;
  const era = spec.era ?? viaProj?.era ?? R6(p).eraNow ?? eraOf(p.weapon);
  chainAdd(p, era);
});
bus.on('enemy:killed', ({ scene, e, spec }) => {
  if (!isA6() || e?.tideDrone) return; const p = scene?.player; if (!p) return;
  if (spec?.owner !== p && spec?.projectile?.owner !== p && spec?.owner?.team !== 'player') return;
  const elite = (e.maxHp || 0) >= 120 || e.isBoss;
  harvest(p, spec?.riposte ? RX.harvest.riposte : elite ? RX.harvest.elite : RX.harvest.drone);
  countKills(p, 1);
});
// Hugh can hop (booster stomp): lift the sprite by z
wrap(Player.prototype, 'draw', orig => function (ctx, scene) { if (this.z > 0) ctx.translate(0, -this.z); return orig.call(this, ctx, scene); });
// a little timer helper for scheduled effects (danger close etc.)
const LATER = [];
HUB.eraOfWeapon = w => eraOf(w); HUB.quip = (sc, p, text, o) => quip(sc, p, text, o || { cd: 4 });
HUB.later = (t, fn, sc) => LATER.push({ t, fn, sc });
R.systems.push({
  id: 'a6_reactor',
  update(dt, scene) {
    for (let i = LATER.length - 1; i >= 0; i--) { const L = LATER[i]; if (L.sc && L.sc !== scene) { LATER.splice(i, 1); continue; } L.t -= dt; if (L.t <= 0) { LATER.splice(i, 1); try { L.fn(); } catch (e) { console.error(e); } } }
    if (!isA6()) return;
    const p = scene.player; if (!p) return;
    const S = R6(p);
    // old-weapon quip once in a while
    if (S.lastWeapon !== p.weapon?.id && eraOf(p.weapon) <= 2 && p.weapon?.id !== 'fists') quip(scene, p, pick(QUIPS.old), { chance: .5, cd: 30 });
    // first time in armor: the Ethics Subroutine pings
    const st = S7(); if (!st.armorTip && G.time > 2) { st.armorTip = true; R.bark?.('Ethics Subroutine: this armor is rated for "peacekeeping". Snooze? (Snoozed.)', { who: 'ethics' }); }
  },
});
