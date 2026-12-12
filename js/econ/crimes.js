// Crimes: R.crimes defs, crime-site props, and in-world crime runners (pickpocket, burglary, highway robbery,
// racket, smuggling, salvage, heist, forgery, hacking, insurance fraud). One active crime at a time.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { input } from '../core/input.js';
import { Entity } from '../core/entity.js';
import { dist, angleTo, angleDiff, clamp, rand } from '../core/math.js';
import { INK, GOLD, RED, TEAL, PAPER, box, circ, ell, poly, rr, ol, fillStroke, label, person, GUARD_LOOK, shade, ageMult, resOf, spawnSquad, guardFor, muscleFor, bark, rewardFx, bundleText, fmt } from './util.js';
import { bonuses, crimeMult } from './stats.js';
import { addHeat, seen } from './systems.js';
import { drawIcon } from './icons.js';
import { forgery, safecrack, hack, insurance, racketChoice } from './minigames.js';

// ------------------------------------------------------------------ crime definitions
import { TYPE, CRIME_DEFS as C } from './crimedata.js';

export function rewardFor(crime, quality = 1) {
  const T = TYPE[crime.type], st = G.state.crimes[crime.id], first = !st?.done;
  const k = quality * (first ? 1.25 : .8) * (crimeMult(crime.type) + bonuses().crimeGold);
  const b = { gold: Math.max(1, Math.round(T.gold * ageMult(crime.age) * k)) };
  const rr = Math.round(T.res * Math.min(1.3, k)); if (rr > 0) b[resOf(crime.age)] = rr;
  if (T.old && crime.age > 0) { const o = Math.round(T.old * Math.min(1.3, k)); if (o > 0) b[resOf(crime.age - 1)] = o; }
  return b;
}
for (const c of C) {
  const T = TYPE[c.type];
  R.crimes[c.id] = { ...c, how: T.how, icon: T.icon, heat: T.heat, cooldown: T.cd, estimate() { return rewardFor(this, 1); }, start(scene) { startCrime(scene, this); } };
}

// ------------------------------------------------------------------ active crime + system
let run = null;
export const activeCrime = () => run;
function startCrime(scene, crime, site) {
  if (run) { G.toast('One crime at a time. I am a professional.'); return false; }
  site = site || scene.entities.find(e => e.crimeId === crime.id) || { x: scene.player.x + 60, y: scene.player.y, crimeId: crime.id };
  const mk = RUNNERS[crime.type]; if (!mk) { G.toast('That crime is not available yet.'); return false; }
  run = mk(scene, crime, site); run.crime = crime; run.site = site; run.scene = scene; run.t = 0;
  bus.emit('crime:started', { id: crime.id });
  G.sfx('ui_open');
  return true;
}
function cleanup() { if (!run) return; for (const e of run.owned || []) e.dead = true; run = null; }
export function completeCrime(quality = 1, text = '') {
  if (!run) return; const crime = run.crime, scene = run.scene, s = G.state;
  const reward = rewardFor(crime, quality);
  G.give(reward, 'crime:' + crime.id);
  const st = s.crimes[crime.id] || (s.crimes[crime.id] = { done: 0, cooldownUntil: 0 });
  st.done++; st.cooldownUntil = s.stats.playTime + crime.cooldown; s.stats.crimes++; s.notoriety++;
  s.econ.crimeLog.push({ id: crime.id, t: Math.round(s.stats.playTime), g: reward.gold }); if (s.econ.crimeLog.length > 40) s.econ.crimeLog.shift();
  addHeat(crime.heat * (run.noisy ? 1.5 : 1), 'crime');
  rewardFx(scene, reward); G.sfx('victory');
  bus.emit('crime:completed', { id: crime.id, reward });
  const c = crime; cleanup();
  setTimeout(() => R.screens.crime.open({ mode: 'result', crime: c, reward, success: true, text }), 500);
}
export function failCrime(text = '', partial = 0) {
  if (!run) return; const crime = run.crime, scene = run.scene, s = G.state;
  let reward = null;
  if (partial > 0) { reward = rewardFor(crime, partial); G.give(reward, 'crime:' + crime.id); rewardFx(scene, reward); }
  const st = s.crimes[crime.id] || (s.crimes[crime.id] = { done: 0, cooldownUntil: 0 });
  st.cooldownUntil = s.stats.playTime + 45;
  bus.emit('crime:failed', { id: crime.id, reward });
  const c = crime; cleanup(); G.sfx('crime_alarm');
  setTimeout(() => R.screens.crime.open({ mode: 'result', crime: c, reward, success: false, text }), 400);
}
function abortCrime() { if (!run) return; bus.emit('crime:failed', { id: run.crime.id, reward: null }); run = null; }
R.systems.push({
  id: 'econ_crime',
  update(dt, scene) { if (!run) return; if (run.scene !== scene) { abortCrime(); return; } run.t += dt; try { run.update?.(dt, scene); } catch (e) { console.error(e); failCrime('Something went wrong. Even crime has bugs.'); } },
  drawGround(ctx, scene) { if (run?.scene === scene) run.drawGround?.(ctx, scene); },
  drawWorld(ctx, scene) { if (run?.scene === scene) run.drawWorld?.(ctx, scene); },
  drawScreen(ctx, scene) { if (run?.scene === scene) { run.drawScreen?.(ctx, scene); drawObjective(ctx, scene); } },
});
bus.on('region:exited', () => { if (run) abortCrime(); });
bus.on('player:died', () => { if (run) { const c = run.crime; bus.emit('crime:failed', { id: c.id }); cleanup(); } });

function drawObjective(ctx, scene) {
  if (!run.objective) return;
  const txt = typeof run.objective === 'function' ? run.objective() : run.objective;
  ctx.save(); ctx.font = '900 15px Nunito, sans-serif'; const w = ctx.measureText(txt).width + 50;
  const x = G.w / 2 - w / 2, y = 64;
  ctx.globalAlpha = .92; box(ctx, x, y, w, 30, '#2a2140', 14, 3); ctx.globalAlpha = 1; drawIcon(ctx, run.crime.icon, x + 18, y + 15, 20);
  ctx.textAlign = 'left'; ctx.fillStyle = PAPER; ctx.fillText(txt, x + 34, y + 20); ctx.restore();
  if (run.timer != null) { const sec = Math.max(0, Math.ceil(run.timer)); label(ctx, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, G.w / 2, y + 58, 26, run.timer < 10 ? RED : GOLD); }
  if (run.target) { // off-screen arrow
    const p = scene.worldToScreen(run.target.x, run.target.y), cx = G.w / 2, cy = G.h / 2;
    if (p.x < 30 || p.y < 30 || p.x > G.w - 30 || p.y > G.h - 30) {
      const a = Math.atan2(p.y - cy, p.x - cx), r = Math.min(G.w, G.h) / 2 - 50;
      ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a); poly(ctx, [16, 0, -8, -11, -3, 0, -8, 11], GOLD, 3); ctx.restore();
    }
  }
}
// helper: walkable waypoints near a point, all with line of sight to the previous one
function route(scene, from, n, minD, maxD, radius = 420) {
  const pts = [{ x: from.x, y: from.y }];
  for (let i = 0; i < n; i++) {
    let best = null;
    for (let k = 0; k < 40; k++) {
      const q = scene.map.randomFloor(scene.rng, from, radius, 30), prev = pts[pts.length - 1], d = dist(prev.x, prev.y, q.x, q.y);
      if (d > minD && d < maxD && scene.map.los(prev.x, prev.y, q.x, q.y) && !pathBlocked(scene, prev, q)) { best = q; break; }
    }
    pts.push(best || { x: from.x + (rand() - .5) * 60, y: from.y + (rand() - .5) * 60 });
  }
  return pts;
}
function pathBlocked(scene, a, b) { const n = Math.ceil(dist(a.x, a.y, b.x, b.y) / 16); for (let i = 1; i < n; i++) { const t = i / n; if (scene.map.walkBlocked(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t)) return true; } return false; }
function stepToward(e, tx, ty, speed, dt) { const d = dist(e.x, e.y, tx, ty); if (d < 2) return true; const k = Math.min(1, speed * dt / d); e.x += (tx - e.x) * k; e.y += (ty - e.y) * k; return d < 6; }
const own = (r, e) => { (r.owned || (r.owned = [])).push(e); return e; };
const alive = list => list.filter(e => e && !e.dead);
const stars = () => Math.ceil((G.state.heat || 0) / 20);

// ------------------------------------------------------------------ shared entities
// Watchman: patrols, vision cone, "?" meter. alarm() turns him into a real guard.
class Watchman extends Entity {
  constructor(x, y, pts, o = {}) { super({ x, y, r: 13, team: 'neutral', body: false, solid: true, mass: 5, layer: 1 }); this.pts = pts; this.i = 1; this.meter = 0; this.range = o.range || 170; this.half = o.half || .55; this.wait = 0; this.face = 0; this.look = GUARD_LOOK[G.age]; this.alarmed = false; this.lantern = o.lantern !== false; this.onAlarm = o.onAlarm; this.speed = o.speed || 52; this.scanT = 0; }
  update(dt, scene) {
    const p = scene.player; if (!p) return;
    if (this.wait > 0) { this.wait -= dt; this.scanT += dt; this.face += Math.sin(this.scanT * 2.4) * dt * 1.6; }
    else { const tg = this.pts[this.i]; const want = angleTo(this.x, this.y, tg.x, tg.y); this.face += clamp(angleDiff(this.face, want), -4 * dt, 4 * dt); if (stepToward(this, tg.x, tg.y, this.speed, dt)) { this.i = (this.i + 1) % this.pts.length; this.wait = 1 + rand() * 1.4; this.scanT = 0; } }
    // vision
    const d = dist(this.x, this.y, p.x, p.y), a = angleTo(this.x, this.y, p.x, p.y);
    const inCone = d < this.range && Math.abs(angleDiff(this.face, a)) < this.half && scene.map.los(this.x, this.y, p.x, p.y);
    const close = d < 34;
    if (inCone || close) { this.meter += dt * (close ? 3 : 1.1 + 1.8 * (1 - d / this.range)); seen(scene); if (this.meter > .15 && !this.spotted) { this.spotted = true; G.sfx('ui_click'); } }
    else { this.meter = Math.max(0, this.meter - dt * .45); if (this.meter <= 0) this.spotted = false; }
    if (this.meter >= 1) this.alarm(scene);
  }
  alarm(scene) {
    if (this.alarmed) return; this.alarmed = true; this.dead = true;
    G.sfx('whistle'); scene.floatText(this.x, this.y - 70, '!!', RED, 30, 1.2);
    const [g] = spawnSquad(scene, this.x, this.y, [guardFor(G.age)], { alert: true, aggro: true, target: scene.player });
    if (g) { g.alerted = g.aggro = true; g.target = scene.player; }
    this.onAlarm?.(scene, this, g);
  }
  drawCone(ctx) {
    ctx.save(); ctx.translate(this.x, this.y);
    const col = this.meter > .5 ? '255,70,80' : this.meter > 0 ? '255,197,61' : '255,240,180';
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, this.range); g.addColorStop(0, `rgba(${col},.6)`); g.addColorStop(1, `rgba(${col},.18)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, this.range, this.face - this.half, this.face + this.half); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(27,20,38,.55)'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = `rgba(${col},.95)`; ctx.lineWidth = 1.5; ctx.stroke(); ctx.restore();
  }
  draw(ctx, scene) {
    person(ctx, scene.time, { ...this.look, face: Math.cos(this.face) < 0 ? -1 : 1, look: 1, extra: this.lantern ? c => { c.beginPath(); c.moveTo(14, -24); c.lineTo(18, -16); ol(c, 2); c.stroke(); circ(c, 18, -12, 5, G.age >= 4 ? '#e8f4ff' : '#ffd060', 2); } : null });
    if (this.meter > 0) { const m = Math.min(1, this.meter); box(ctx, -14, -84, 28, 8, INK, 4, 0); ctx.fillStyle = m > .6 ? RED : GOLD; ctx.fillRect(-12, -82, 24 * m, 4); label(ctx, m > .6 ? '!' : '?', 0, -90, 18, m > .6 ? RED : GOLD); }
  }
}
// Static interactable used for loot spots, crates, strongboxes, terminals...
class Thing extends Entity {
  constructor(x, y, o) { super({ x, y, r: 16, team: 'neutral', mass: Infinity, body: false, solid: false, ...o }); }
  draw(ctx, scene) { this.art?.(ctx, scene.time, this); }
}

// ------------------------------------------------------------------ PICKPOCKET
class Mark extends Entity {
  constructor(x, y, crime, pts) { super({ x, y, r: 13, team: 'neutral', body: true, mass: 4 }); this.crime = crime; this.pts = pts; this.i = 1; this.face = 0; this.turnT = 5 + rand() * 3; this.looking = 0; this.warn = 0; this.speed = 50; this.flee = false; }
  update(dt, scene) {
    if (this.flee) { const p = scene.player; const a = angleTo(p.x, p.y, this.x, this.y); this.vx = Math.cos(a) * 130; this.vy = Math.sin(a) * 130; this.face = a; this.fleeT = (this.fleeT || 0) + dt; if (this.fleeT > 4) this.dead = true; return; }
    this.vx = this.vy = 0;
    if (this.warn > 0) { this.warn -= dt; if (this.warn <= 0) { this.looking = 1.4; this.face += Math.PI; } return; }
    if (this.looking > 0) { this.looking -= dt; if (this.looking <= 0) { this.face -= Math.PI; this.turnT = 4 + rand() * 4; } return; }
    this.turnT -= dt; if (this.turnT <= 0) { this.warn = .7; return; }
    const tg = this.pts[this.i]; const want = angleTo(this.x, this.y, tg.x, tg.y); this.face += clamp(angleDiff(this.face, want), -5 * dt, 5 * dt);
    if (stepToward(this, tg.x, tg.y, this.speed, dt)) this.i = (this.i + 1) % this.pts.length;
  }
  draw(ctx, scene) {
    const lk = this.crime.look || {}; person(ctx, scene.time, { skin: '#f2c59a', ...lk, face: Math.cos(this.face) < 0 ? -1 : 1, look: 1, extra: c => { ell(c, -12, -16, 7, 8, GOLD, 2.5); label(c, '$', -12, -12, 9, INK); } });
    if (this.warn > 0) label(ctx, '?', 0, -78, 22 + Math.sin(scene.time * 30) * 2, GOLD);
    if (this.looking > 0) label(ctx, 'o_o', 0, -76, 14, PAPER);
    label(ctx, this.crime.mark, 0, 16, 10, GOLD);
  }
}
const RUNNERS = {};
RUNNERS.pickpocket = (scene, crime, site) => {
  const pts = route(scene, site, 4, 90, 260, 260); const m = new Mark(pts[0].x, pts[0].y, crime, pts); scene.add(m);
  const fingers = G.state.crew.fingers?.recruited ? .04 : 0, pockets = G.state.tech.t0_pockets ? .02 : 0;
  const r = { owned: [m], mark: m, lifts: 0, need: 3, sus: 0, bar: null, behindT: 0, timer: 100 * (1 + bonuses().crimeTime) };
  own(r, m);
  r.objective = () => r.bar ? `Lift ${r.lifts + 1}/${r.need}: press F in the green!` : `Sneak behind ${crime.mark} and press F (${r.lifts}/${r.need})`;
  r.target = m;
  r.update = (dt, sc) => {
    const p = sc.player; r.timer -= dt;
    if (m.flee) return;
    const d = dist(m.x, m.y, p.x, p.y), a = angleTo(m.x, m.y, p.x, p.y), behind = d < 75 && Math.abs(angleDiff(m.face, a)) > 1.9;
    const facing = m.looking > 0 && d < 170 && Math.abs(angleDiff(m.face, a)) < 1.1;
    if (facing) { r.sus += dt * (d < 80 ? 90 : 45); seen(sc); }
    else r.sus = Math.max(0, r.sus - dt * 10);
    if (d < 26 && !behind) r.sus += dt * 40;
    if (r.bar) {
      r.bar.t += dt; r.bar.pos = (Math.sin(r.bar.t * r.bar.speed) + 1) / 2;
      if (!behind) { r.bar.lost = (r.bar.lost || 0) + dt; if (r.bar.lost > .6) { r.bar = null; sc.floatText(p.x, p.y - 50, 'Lost the angle', PAPER, 14); } }
      else r.bar.lost = 0;
      if (r.bar && input.pressed('interact')) {
        input.consume('interact');
        if (Math.abs(r.bar.pos - r.bar.zone) < r.bar.w / 2) { r.lifts++; G.sfx('coin'); G.fx('coins', sc, m.x, m.y - 20, { n: 6 }); sc.floatText(m.x, m.y - 70, ['*yoink*', '*snip*', '*fwip*'][r.lifts % 3], GOLD, 16);
          if (r.lifts >= r.need) { m.flee = false; return completeCrime(1 + Math.max(0, r.timer) / 300, `${crime.mark} keeps walking, lighter and none the wiser. Hugh's Ethics Subroutine reports a 0% guilt level, which is concerning.`); }
          r.bar = newBar(r.lifts); }
        else { r.sus += 45; G.sfx('empty'); sc.floatText(m.x, m.y - 70, 'Hm?!', RED, 20); m.warn = .25; r.bar = null; }
      }
    } else if (behind && input.pressed('interact')) { input.consume('interact'); r.bar = newBar(r.lifts); G.sfx('ui_click'); }
    if (r.sus >= 100) { // busted
      m.flee = true; G.sfx('crime_alarm'); sc.floatText(m.x, m.y - 80, 'THIEF! GUARDS!', RED, 22, 1.6); addHeat(15, 'busted'); r.noisy = true;
      spawnSquad(sc, m.x + 60, m.y, Array(1 + Math.floor(G.age / 3)).fill(guardFor(G.age)), { alert: true, target: p });
      return failCrime(`${crime.mark} turned around at exactly the wrong moment. Hugh waved. It did not help.`, r.lifts / r.need * .6);
    }
    if (r.timer <= 0) return r.lifts ? completeCrime(r.lifts / r.need * .8, `Time's up, but Hugh got ${r.lifts} of ${r.need} lifts. Partial credit is still credit.`) : failCrime(`${crime.mark} went home. Hugh followed politely, then decided that was weird.`);
  };
  function newBar(n) { return { t: rand() * 6, pos: 0, zone: .2 + rand() * .6, w: .2 + fingers + pockets - n * .03, speed: 3.2 + n * .9 + G.age * .15 }; }
  r.drawGround = (ctx) => { if (m.flee) return; ctx.save(); ctx.translate(m.x, m.y); ctx.globalAlpha = .35 + Math.sin(G.time * 5) * .1; ctx.fillStyle = '#5bff8a'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 75, m.face + Math.PI - 1.2, m.face + Math.PI + 1.2); ctx.closePath(); ctx.fill(); if (m.looking > 0 || m.warn > 0) { ctx.fillStyle = '#ff3a4a'; ctx.globalAlpha = .3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 170, m.face - 1.1, m.face + 1.1); ctx.closePath(); ctx.fill(); } ctx.restore(); };
  r.drawScreen = (ctx, sc) => {
    const p = sc.worldToScreen(sc.player.x, sc.player.y);
    // suspicion meter top-center
    const w = 200, x = G.w / 2 - w / 2, y = 132; box(ctx, x, y, w, 16, INK, 8, 2); ctx.fillStyle = r.sus > 60 ? RED : GOLD; rr(ctx, x + 3, y + 3, (w - 6) * Math.min(1, r.sus / 100), 10, 5); ctx.fill(); label(ctx, 'SUSPICION', G.w / 2, y + 30, 12, PAPER);
    if (!r.bar) return;
    const bw = 220, bx = p.x - bw / 2, by = p.y - 120;
    box(ctx, bx - 6, by - 6, bw + 12, 36, '#2a2140', 12, 3);
    ctx.fillStyle = '#3e2f5c'; ctx.fillRect(bx, by, bw, 24);
    ctx.fillStyle = '#5bff8a'; ctx.fillRect(bx + bw * (r.bar.zone - r.bar.w / 2), by, bw * r.bar.w, 24);
    const nx = bx + bw * r.bar.pos; poly(ctx, [nx, by - 4, nx - 7, by - 14, nx + 7, by - 14], GOLD, 2.5); ctx.fillStyle = PAPER; ctx.fillRect(nx - 2, by, 4, 24);
    label(ctx, 'F!', bx + bw + 24, by + 18, 18, GOLD);
  };
  return r;
};

// ------------------------------------------------------------------ BURGLARY
const HOUSE = {
  barn: { floor: '#9a7a4a', wall: '#7a5028', rug: '#c8a85a', loot: ['sack', 'sack', 'chest'] },
  manor: { floor: '#b89a7a', wall: '#8a8a9a', rug: '#a83a4a', loot: ['goblet', 'chest', 'goblet'] },
  gallery: { floor: '#e8d8c8', wall: '#b8577a', rug: '#3a8a6a', loot: ['painting', 'painting', 'chest'] },
  lab: { floor: '#c8d8e0', wall: '#6a8a9a', rug: '#3ab8b0', loot: ['chip', 'chip', 'chest'] },
};
const LOOT_ART = {
  sack: (c, t) => { ell(c, 0, -10, 12, 13, '#c8a870'); box(c, -4, -26, 8, 6, '#a08850', 2, 2); label(c, '$', 0, -6, 11, INK); },
  chest: (c, t) => { box(c, -15, -20, 30, 20, '#8a5a2a', 4); box(c, -15, -24, 30, 8, '#a0703a', 4); circ(c, 0, -14, 3.5, GOLD, 2); },
  goblet: (c, t) => { poly(c, [-8, -26, 8, -26, 4, -14, -4, -14], GOLD, 2.5); box(c, -1.5, -14, 3, 9, GOLD, 1, 2); box(c, -6, -6, 12, 4, GOLD, 2, 2); },
  painting: (c, t) => { box(c, -14, -34, 28, 22, GOLD, 2); box(c, -10, -30, 20, 14, '#3a7ac8', 1, 2); circ(c, 0, -24, 4, '#fff', 1.5); box(c, -2, -12, 4, 12, '#7a5028', 1, 2); },
  chip: (c, t) => { box(c, -12, -22, 24, 20, '#3a8a5a', 3); box(c, -5, -16, 10, 8, '#222', 1, 2); c.globalAlpha = .5 + Math.sin(t * 6) * .4; circ(c, 8, -18, 2, '#5bff8a', 0); c.globalAlpha = 1; },
};
RUNNERS.burglary = (scene, crime, site) => {
  const H = HOUSE[crime.house] || HOUSE.barn, cx = site.x, cy = site.y - 40, W = 360, Hh = 250;
  const r = { loot: 0, total: 3, rummage: null, noisy: false, watch: [], owned: [], house: { cx, cy, W, Hh }, ghost: true };
  r.objective = () => r.loot < r.total ? `Rummage the loot (${r.loot}/${r.total}). Stay out of the light.` : 'Got it all. Now leave quietly.';
  const spots = [];
  for (let i = 0; i < 3; i++) {
    const base = { x: cx + (i - 1) * 110, y: cy + (i === 1 ? -70 : 20) };
    const q = scene.map.walkBlocked(base.x, base.y) ? scene.map.randomFloor(scene.rng, base, 60) : base;
    const kind = H.loot[i];
    const s = own(r, scene.add(new Thing(q.x, q.y, { art: (c, t, e) => { if (!e.taken) { LOOT_ART[kind](c, t); c.globalAlpha = .4 + Math.sin(t * 4) * .3; circ(c, 0, -40, 4, GOLD, 0); c.globalAlpha = 1; } }, sortY: -5 })));
    s.interact = { label: 'Rummage', range: 22, fn: () => { if (!s.taken && !r.rummage) { r.rummage = { s, t: 0 }; G.sfx('step'); } } };
    spots.push(s);
  }
  const nW = 2 + (crime.age >= 2 ? 1 : 0);
  for (let i = 0; i < nW; i++) {
    const loop = [{ x: cx - 140 + i * 60, y: cy - 90 + (i % 2) * 150 }, { x: cx + 140 - i * 50, y: cy - 90 + (i % 2) * 150 }, { x: cx + 120 - i * 40, y: cy + 80 - (i % 2) * 150 }];
    const pts = loop.map(p => scene.map.walkBlocked(p.x, p.y) ? scene.map.randomFloor(scene.rng, p, 60) : p);
    const w = own(r, scene.add(new Watchman(pts[0].x, pts[0].y, pts, { range: 150 + crime.age * 6, half: .5, onAlarm: () => alarm() })));
    r.watch.push(w);
  }
  function alarm() { if (r.noisy) return; r.noisy = true; r.ghost = false; addHeat(18, 'alarm'); G.sfx('crime_alarm'); bark("I've been spotted. Initiating plan B: apologize at high velocity."); for (const w of r.watch) if (!w.dead) w.alarm(scene); }
  r.update = (dt, sc) => {
    const p = sc.player;
    for (const w of r.watch) if (w.spotted) r.ghost = false;
    if (r.rummage) {
      const s = r.rummage.s; if (dist(p.x, p.y, s.x, s.y) > 60) { r.rummage = null; sc.floatText(p.x, p.y - 50, 'Interrupted', PAPER, 14); }
      else { r.rummage.t += dt; if (r.rummage.t >= 1.1) { s.taken = true; s.interact = null; r.loot++; r.rummage = null; G.sfx('pickup'); G.fx('coins', sc, s.x, s.y, { n: 8 }); sc.floatText(s.x, s.y - 40, 'Pocketed!', GOLD, 16); } }
    }
    const out = Math.abs(p.x - cx) > W / 2 + 60 || Math.abs(p.y - cy) > Hh / 2 + 60;
    if (out && r.loot > 0 && !r.rummage) { const q = r.loot / r.total * (r.noisy ? .65 : 1) * (r.ghost && r.loot === r.total ? 1.25 : 1); return completeCrime(q, r.ghost && r.loot === r.total ? 'GHOST BONUS! Nobody saw a thing. Hugh left a thank-you note anyway, which is the only evidence.' : r.noisy ? 'Loud, messy, profitable. Hugh has filed an apology with the household. Unsigned.' : 'In and out. The watchmen will be telling stories about a "shiny draft" for years.'); }
    if (r.t > 240) return failCrime('Hugh spent so long inside that he was nearly adopted by the household.', r.loot / r.total * .5);
  };
  r.drawGround = (ctx) => {
    ctx.save(); ctx.translate(cx, cy);
    box(ctx, -W / 2, -Hh / 2, W, Hh, H.floor, 10, 4);
    ctx.strokeStyle = shade(H.floor, .85); ctx.lineWidth = 2; for (let y = -Hh / 2 + 22; y < Hh / 2; y += 22) { ctx.beginPath(); ctx.moveTo(-W / 2 + 4, y); ctx.lineTo(W / 2 - 4, y); ctx.stroke(); }
    ell(ctx, 0, 10, 80, 40, H.rug, 3); ell(ctx, 0, 10, 60, 28, shade(H.rug, 1.25), 2);
    ctx.lineWidth = 12; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-40, Hh / 2); ctx.lineTo(-W / 2, Hh / 2); ctx.lineTo(-W / 2, -Hh / 2); ctx.lineTo(W / 2, -Hh / 2); ctx.lineTo(W / 2, Hh / 2); ctx.lineTo(40, Hh / 2); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = H.wall; ctx.stroke();
    label(ctx, crime.name.toUpperCase(), 0, -Hh / 2 - 12, 13, GOLD);
    ctx.restore();
    for (const w of r.watch) if (!w.dead) w.drawCone(ctx);
  };
  r.drawWorld = (ctx, sc) => { if (r.rummage) { const s = r.rummage.s; box(ctx, s.x - 24, s.y - 62, 48, 10, INK, 5, 0); ctx.fillStyle = GOLD; ctx.fillRect(s.x - 21, s.y - 59, 42 * Math.min(1, r.rummage.t / 1.1), 4); } };
  return r;
};

// ------------------------------------------------------------------ HIGHWAY ROBBERY / ORBITAL PIRACY
const CART_ART = {
  cart: (c, t, e) => { const b = Math.sin(t * 8) * (e.moving ? 1 : 0); ell(c, -50, -14 + b, 14, 10, '#8a6a4a', 2.5); circ(c, -60, -20 + b, 6, '#7a5a3a', 2); box(c, -30, -36 + b, 60, 26, '#a0703a', 4); box(c, -8, -48 + b, 22, 16, '#8a5a2a', 3); circ(c, 3, -40 + b, 3, GOLD, 1.5); circ(c, -18, -6, 10, '#6a4a2a'); circ(c, 18, -6, 10, '#6a4a2a'); },
  truck: (c, t, e) => { box(c, -50, -48, 70, 44, '#6a7a6a', 6); box(c, 20, -40, 30, 36, '#5a6a5a', 6); box(c, 28, -34, 16, 12, '#9ad0e0', 3, 2.5); label(c, 'BANK', -15, -22, 13, GOLD); circ(c, -34, -4, 9, '#222'); circ(c, 30, -4, 9, '#222'); },
  hauler: (c, t, e) => { const b = Math.sin(t * 3) * 3; ell(c, 0, 0, 40, 10, 'rgba(46,196,182,.35)', 0); box(c, -48, -50 + b, 96, 34, '#9aa4b0', 10); box(c, -30, -44 + b, 40, 22, '#c05aff', 6, 2.5); box(c, 20, -46 + b, 22, 14, '#9ad0e0', 4, 2.5); c.globalAlpha = .6 + Math.sin(t * 20) * .3; poly(c, [-48, -38 + b, -66, -33 + b, -48, -28 + b], '#ffa03a', 2); c.globalAlpha = 1; },
};
RUNNERS.highway = (scene, crime, site) => {
  const pts = route(scene, site, 5, 140, 320, 520); const r = { owned: [], timer: 180 };
  const cart = own(r, scene.add(new Thing(pts[0].x, pts[0].y, { r: 30, body: true, solid: true, mass: 30, art: (c, t, e) => { c.save(); if (Math.cos(e.face) < 0) c.scale(-1, 1); CART_ART[crime.cart || 'cart'](c, t, e); c.restore(); if (e.stopped && !e.open) label(c, ['"Ambush!"', '"Not again!"', '"Hold the horses!"'][(e.id) % 3], 0, -70, 12, PAPER); }, sortY: 0 })));
  cart.i = 1; cart.dir = 1; cart.face = 0;
  const nEsc = Math.min(5, 2 + Math.floor(crime.age / 2));
  const ids = [guardFor(crime.age), ...muscleFor(crime.age, nEsc - 1)];
  r.escorts = spawnSquad(scene, cart.x, cart.y + 50, ids, {});
  r.objective = () => alive(r.escorts).length ? `Defeat the escort (${alive(r.escorts).length} left)` : 'Crack the strongbox (F)';
  r.target = cart;
  r.update = (dt, sc) => {
    const p = sc.player, d = dist(p.x, p.y, cart.x, cart.y); r.timer -= dt;
    cart.stopped = d < 300 || cart.open;
    if (!cart.stopped) { const tg = pts[cart.i]; cart.face = angleTo(cart.x, cart.y, tg.x, tg.y); cart.moving = true; if (stepToward(cart, tg.x, tg.y, 38, dt)) { cart.i += cart.dir; if (cart.i >= pts.length || cart.i < 0) { cart.dir *= -1; cart.i += cart.dir * 2; } } for (const e of alive(r.escorts)) if (dist(e.x, e.y, p.x, p.y) > 360 && dist(e.x, e.y, cart.x, cart.y) > 70) { e.x += (cart.x - e.x) * Math.min(1, dt * 1.2); e.y += (cart.y + 40 - e.y) * Math.min(1, dt * 1.2); } }
    else cart.moving = false;
    if (!alive(r.escorts).length && !cart.interact && !cart.open) { cart.interact = { label: 'Crack the strongbox', range: 30, fn: () => { cart.open = true; cart.interact = null; G.sfx('pickup'); completeCrime(1 + Math.max(0, r.timer) / 600, crime.cart === 'hauler' ? 'Cargo transferred. Hugh left a sticky note: "Sorry! Insured, probably."' : 'The strongbox opens with a satisfying clunk. Hugh tips the horse.'); } }; G.toast('Escort down. The strongbox is all yours.'); }
    if (r.timer <= 0 || d > 1500) return failCrime('The shipment got away. Hugh will be leaving a one-star review of the road.');
  };
  return r;
};

// ------------------------------------------------------------------ RACKET / ASTEROID SHAKEDOWN
const RACKET_LINES = {
  racket_miller: [{ t: "Lovely mill. Very flammable. I'd hate for my clumsy friend to trip with a torch. He is me.", odds: .6, mult: 1 }, { t: 'Would you like to subscribe to Premium Not-Getting-Robbed? First month free!', odds: .85, mult: .7 }, { t: 'Pay me, or I will read you the full terms and conditions. Out loud. All of them.', odds: .4, mult: 1.6 }],
  racket_smith: [{ t: 'Those swords are so shiny. It would be a shame if they were all suddenly... mine.', odds: .6, mult: 1 }, { t: 'My protection plan includes a free sharpening. Of my sword. Near you.', odds: .85, mult: .7 }, { t: 'I can hit an anvil 400 times a second. Shall I demonstrate on something softer?', odds: .4, mult: 1.6 }],
  racket_factory: [{ t: 'Matches. Wood. Me. Three things that can start a fire. Two of them are polite.', odds: .6, mult: 1 }, { t: 'Our Workplace Safety Partnership guarantees zero accidents. Mostly by being the accidents.', odds: .85, mult: .7 }, { t: "Pay up, or I'll unionize your workers. Ethically. With pamphlets. Thousands of pamphlets.", odds: .4, mult: 1.6 }],
  racket_laundro: [{ t: 'Nice machines. Spin cycles are so dangerous. Especially with a robot inside one.', odds: .6, mult: 1 }, { t: 'Protection includes free folding. I fold very menacingly.', odds: .85, mult: .7 }, { t: "I've cc'd the tax office on a very detailed email. It's in my drafts. For now.", odds: .4, mult: 1.6 }],
  shake_asteroid: [{ t: 'Space is so big and empty. Your rock could just drift off. With me pushing it.', odds: .6, mult: 1 }, { t: 'Join the Galactic Rock Safety Club! Dues are due. Due to me.', odds: .85, mult: .7 }, { t: 'I have a gravity hammer and a lot of free time. Your asteroid has a lot of fault lines.', odds: .4, mult: 1.6 }],
};
RUNNERS.racket = (scene, crime, site) => {
  const r = { owned: [], cousins: [], phase: 'talk' };
  const q = scene.map.randomFloor(scene.rng, { x: site.x + 50, y: site.y }, 30);
  const client = own(r, scene.add(new Thing(q.x, q.y, { r: 14, body: true, mass: Infinity, art: (c, t, e) => { person(c, t, { body: crime.miner ? '#c87a3a' : '#5a7a9a', skin: crime.miner ? '#9ac05a' : '#f2c59a', hat: crime.miner ? 'helm' : 'cap', hatColor: crime.miner ? GOLD : '#3a3a4a', face: -1, extra: crime.miner ? null : c2 => box(c2, -10, -26, 20, 14, PAPER, 3, 2) }); if (e.cower) label(c, ['Okay! Okay!', 'Mercy!', 'Take it!'][Math.floor(t) % 3], 0, -72, 12, PAPER); label(c, crime.client, 0, 16, 10, GOLD); } })));
  r.objective = 'Talk to ' + crime.client + ' (F)';
  r.target = client;
  const talk = async () => {
    client.interact = null;
    const res = await racketChoice({ who: crime.client, intro: crime.desc, lines: RACKET_LINES[crime.id] || RACKET_LINES.racket_miller, bonusOdds: stars() * .05 + Math.min(.15, G.state.notoriety * .005) + (G.state.crew.mildred?.assigned === 'crimes' ? .05 : 0) });
    if (!run || run !== r) return;
    if (res.aborted) { client.interact = { label: 'Make an offer', range: 30, fn: talk }; return; }
    if (res.success) { protect(); return completeCrime(res.mult, `${crime.client} signs up for Premium Protection. Hugh adds them to the newsletter. +${protectionFor()}g/min protection income.`); }
    G.sfx('crime_alarm'); scene.floatText(client.x, client.y - 70, crime.miner ? '"Boys! Get the drills!"' : '"COUSINS!"', RED, 20, 1.6); bark("They declined. I'll take that as a request for a live demo.");
    r.cousins = spawnSquad(scene, client.x + 80, client.y, muscleFor(crime.age, 2 + Math.floor(crime.age / 3)), { alert: true, target: scene.player });
    r.phase = 'fight'; r.mult = res.mult;
    r.objective = () => `Persuade the cousins (${alive(r.cousins).length} left)`;
  };
  client.interact = { label: 'Make an offer', range: 30, fn: talk };
  const protectionFor = () => Math.round(1.5 * ageMult(crime.age));
  const protect = () => { G.state.econ.protection[crime.id] = protectionFor(); };
  r.update = (dt, sc) => {
    if (r.phase === 'fight' && !alive(r.cousins).length) { r.phase = 'collect'; client.cower = true; r.objective = 'Collect your "fee" (F)'; client.interact = { label: 'Collect the fee', range: 30, fn: () => { protect(); completeCrime(Math.max(1.1, (r.mult || 1) * 1.15), `After the demonstration, ${crime.client} is extremely interested in protection. +${protectionFor()}g/min protection income.`); } }; }
    if (dist(sc.player.x, sc.player.y, client.x, client.y) > 1400) failCrime(`Hugh wandered off mid-negotiation. ${crime.client} has blocked his number.`);
  };
  return r;
};

// ------------------------------------------------------------------ SMUGGLING
const CARGO_ART = {
  crate: c => { box(c, -13, -24, 26, 24, '#b9844a', 3); c.beginPath(); c.moveTo(-13, -24); c.lineTo(13, 0); c.moveTo(13, -24); c.lineTo(-13, 0); ol(c, 2); c.stroke(); },
  barrel: c => { ell(c, 0, -13, 12, 15, '#8a5a2a'); c.strokeStyle = INK; c.lineWidth = 2; for (const y of [-21, -6]) { c.beginPath(); c.moveTo(-12, y); c.lineTo(12, y); c.stroke(); } },
};
function pickDrop(scene, from, minD = 650, maxD = 1500) {
  const cands = Object.entries(scene.anchors || {}).filter(([k, v]) => v && /^(town|crime_|npc_|camp_|shop)/.test(k)).map(([, v]) => v).filter(v => { const d = dist(from.x, from.y, v.x, v.y); return d > minD && d < maxD; });
  if (cands.length) { const c = cands[Math.floor(rand() * cands.length)]; return scene.map.randomFloor(scene.rng, c, 60); }
  let best = null, bd = 0; for (let i = 0; i < 40; i++) { const q = scene.map.randomFloor(scene.rng, from, 900, 10); const d = dist(from.x, from.y, q.x, q.y); if (d > bd && d < maxD) { bd = d; best = q; } } return best || { x: from.x + 400, y: from.y };
}
RUNNERS.smuggle = (scene, crime, site) => {
  const r = { owned: [], carrying: false, noisy: false, watch: [] };
  const crate = own(r, scene.add(new Thing(site.x + 40, site.y, { art: c => CARGO_ART[crime.cargo || 'crate'](c) })));
  const drop = pickDrop(scene, site);
  const buyer = own(r, scene.add(new Thing(drop.x, drop.y, { r: 14, art: (c, t) => { c.globalAlpha = .5 + Math.sin(t * 4) * .2; ell(c, 0, 0, 46, 18, null, 0); c.strokeStyle = GOLD; c.lineWidth = 4; c.setLineDash([10, 8]); c.lineDashOffset = -t * 30; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; person(c, t, { body: '#3a3a3a', hat: 'hood', hatColor: '#2a2a2a', face: -1 }); label(c, 'BUYER', 0, 16, 10, GOLD); } })));
  const D = dist(site.x, site.y, drop.x, drop.y);
  r.objective = () => r.carrying ? 'Deliver the contraband to the buyer' : 'Pick up the contraband (F)';
  r.target = crate;
  crate.interact = { label: 'Pick up contraband', range: 24, fn: () => {
    r.carrying = true; crate.dead = true; r.target = buyer; r.timer = (D / 110 + 18) * (1 + bonuses().crimeTime); G.sfx('pickup');
    // patrols along the route
    for (let i = 0; i < 3; i++) { const t = (i + 1) / 4, c = { x: site.x + (drop.x - site.x) * t, y: site.y + (drop.y - site.y) * t }; const pts = route(scene, c, 3, 60, 220, 200); const w = own(r, scene.add(new Watchman(pts[0].x, pts[0].y, pts, { range: 170 + crime.age * 6, half: .6, speed: 60, onAlarm: () => { r.noisy = true; addHeat(12, 'smuggle'); r.timer += 6; } }))); r.watch.push(w); }
  } };
  r.update = (dt, sc) => {
    if (!r.carrying) return;
    r.timer -= dt;
    if (dist(sc.player.x, sc.player.y, drop.x, drop.y) < 60) return completeCrime((1 + Math.max(0, r.timer) / 120) * (r.noisy ? .75 : 1), r.noisy ? 'Delivered, with a modest parade of guards behind. The buyer asks Hugh to use the back door next time.' : 'Delivered without a whisper. The buyer tips Hugh. Hugh tips the buyer. Infinite tipping loop detected, aborted.');
    if (r.timer <= 0) return failCrime('The buyer left. The contraband was confiscated by a passing goat, who is now very wealthy.');
  };
  r.drawGround = ctx => { for (const w of r.watch) if (!w.dead) w.drawCone(ctx); };
  r.drawWorld = (ctx, sc) => { if (r.carrying) { const p = sc.player; ctx.save(); ctx.translate(p.x, p.y - 58 + Math.sin(G.time * 8) * 2); CARGO_ART[crime.cargo || 'crate'](ctx); ctx.restore(); } };
  return r;
};

// ------------------------------------------------------------------ SALVAGE (galactic)
RUNNERS.salvage = (scene, crime, site) => {
  const r = { owned: [], got: 0, need: 4, timer: 80 * (1 + bonuses().crimeTime), spawnT: 6, nodes: [] };
  for (let i = 0; i < r.need; i++) {
    let q = null; for (let k = 0; k < 30; k++) { const c = scene.map.randomFloor(scene.rng, site, 480, 10); if (dist(c.x, c.y, site.x, site.y) > 180 && r.nodes.every(n => dist(n.x, n.y, c.x, c.y) > 150)) { q = c; break; } }
    q = q || scene.map.randomFloor(scene.rng, site, 300);
    r.nodes.push(own(r, scene.add(new Thing(q.x, q.y, { art: (c, t, e) => { c.save(); c.translate(0, -16 + Math.sin(t * 3 + e.id) * 4); c.shadowColor = '#c05aff'; c.shadowBlur = 16; poly(c, [0, -14, 11, 0, 0, 14, -11, 0], '#c05aff'); c.shadowBlur = 0; circ(c, 0, 0, 4, '#fff', 0); c.restore(); } }))));
  }
  r.objective = () => r.got < r.need ? `Grab the Swarm-tech nodes (${r.got}/${r.need})` : 'Return to the beacon!';
  r.update = (dt, sc) => {
    const p = sc.player; r.timer -= dt;
    for (const n of r.nodes) if (!n.dead && dist(p.x, p.y, n.x, n.y) < 34) { n.dead = true; r.got++; G.sfx('pickup'); G.fx('goo', sc, n.x, n.y, { n: 10 }); sc.floatText(n.x, n.y - 30, `${r.got}/${r.need}`, '#e0b0ff', 18); }
    const left = alive(r.nodes); r.target = left.length ? left.reduce((a, b) => dist(p.x, p.y, a.x, a.y) < dist(p.x, p.y, b.x, b.y) ? a : b) : site;
    if ((r.spawnT -= dt) <= 0) { r.spawnT = 13; const a = rand() * 6.28; spawnSquad(sc, p.x + Math.cos(a) * 380, p.y + Math.sin(a) * 380, muscleFor(6, 2), { alert: true, target: p }); }
    if (r.got >= r.need && dist(p.x, p.y, site.x, site.y) < 70) return completeCrime(1 + Math.max(0, r.timer) / 150, 'Salvage secured. Zix identifies one of the nodes as "the Overmind\'s spare toothbrush". Priceless.');
    if (r.timer <= 0) return failCrime('The Swarm reclaimed its junk. Hugh kept one bolt as a souvenir.', r.got / r.need * .5);
  };
  return r;
};

// ------------------------------------------------------------------ HEIST
RUNNERS.heist = (scene, crime, site) => {
  const r = { owned: [], wave: 0, waves: 3, foes: [], phase: 'crack', score: 1 };
  r.objective = () => r.phase === 'crack' ? 'Crack the vault (F)' : r.phase === 'waves' ? `Survive the alarm: wave ${r.wave}/${r.waves}` : 'Grab the loot (F)';
  const vault = site;
  const crack = async () => {
    const tol = (G.state.tech.t3_stetho ? 1.5 : 1) + (G.state.crew.lucia?.assigned === 'crimes' ? .5 : 0);
    if (r.cracking) return; r.cracking = true;
    const res = await safecrack({ numbers: Math.min(4, 2 + Math.ceil(crime.age / 3)), tolerance: tol, time: 40, theme: crime.age });
    r.cracking = false;
    if (!run || run !== r) return;
    if (res.aborted) return;
    if (!res.success) { addHeat(20, 'alarm'); spawnWave(); return failCrime('The safe won. The alarm is very loud and very rude about it.'); }
    r.score = res.score; r.phase = 'waves'; G.sfx('crime_alarm'); addHeat(10, 'alarm'); bark('The vault is open! Also, per tradition, the alarm. I will now be hosting guests.'); spawnWave();
  };
  r.crackFn = crack;
  function spawnWave() { r.wave++; const n = 2 + r.wave + Math.floor(crime.age / 3); const ids = [guardFor(crime.age), guardFor(crime.age), ...muscleFor(crime.age, n - 2)]; const a = rand() * 6.28; r.foes = spawnSquad(scene, vault.x + Math.cos(a) * 280, vault.y + Math.sin(a) * 280, ids, { alert: true, target: scene.player }); r.waveT = 0; }
  r.update = (dt, sc) => {
    if (r.phase !== 'waves') return;
    r.waveT += dt;
    if (!alive(r.foes).length || r.waveT > 35) {
      if (r.wave < r.waves) spawnWave();
      else if (!alive(r.foes).length) { r.phase = 'loot'; const bag = own(r, sc.add(new Thing(vault.x, vault.y + 46, { art: (c, t) => { ell(c, 0, -14, 16, 16, '#c8a870'); box(c, -5, -34, 10, 6, '#a08850', 2, 2); label(c, '$$$', 0, -8, 12, INK); c.globalAlpha = .5 + Math.sin(t * 5) * .4; circ(c, 0, -46, 5, GOLD, 0); c.globalAlpha = 1; } }))); bag.interact = { label: 'Grab the loot', range: 26, fn: () => completeCrime(r.score, 'The vault is empty, the guards are napping (involuntarily), and Hugh has signed the guestbook.') }; }
    }
  };
  setTimeout(() => { if (run === r && r.phase === 'crack' && !r.cracking) crack(); }, 50);
  return r;
};

// ------------------------------------------------------------------ MINIGAME-ONLY CRIMES
RUNNERS.forgery = (scene, crime, site) => {
  const r = { owned: [] }; r.objective = 'Forge it!';
  setTimeout(async () => {
    const res = await forgery({ doc: crime.doc || 'will', time: 16 * (1 + bonuses().crimeTime), memo: 3.2 });
    if (run !== r) return;
    if (res.aborted) return failCrime('Hugh put the quill down. Art cannot be rushed. Or, apparently, done.');
    if (!res.success) { addHeat(8, 'forgery'); return failCrime('The buyer squints at the forgery. "Is that goose... winking?" Hugh leaves briskly.', .2); }
    completeCrime(res.score, res.score >= 1 ? 'A flawless fake. Hugh feels a pang of artistic pride, then a pang of legal concern.' : 'Close enough. The buyer is nearsighted and in a hurry.');
  }, 30);
  return r;
};
RUNNERS.hack = (scene, crime, site) => {
  const r = { owned: [] }; r.objective = 'Hack the terminal!';
  setTimeout(async () => {
    const dot = G.state.crew.dot?.assigned === 'crimes' ? 1.3 : G.state.crew.dot?.recruited ? 1.1 : 1;
    const res = await hack({ rounds: 3, start: 3 + Math.floor((crime.age - 4) / 1), time: 40 * dot, ports: crime.age >= 6 ? 5 : 4, theme: crime.age });
    if (run !== r) return;
    if (res.aborted) return failCrime('Hugh logged off. Remember to always log off. Security first.');
    if (!res.success) { addHeat(15, 'trace'); spawnSquad(scene, site.x + 90, site.y, Array(2).fill(guardFor(crime.age)), { alert: true, target: scene.player }); return failCrime('Traced! Security is on the way. Hugh politely closes all 37 tabs.'); }
    completeCrime(res.score, 'Funds transferred to account "DEFINITELY_NOT_HUGH". The memo line says "thank you!!".');
  }, 30);
  return r;
};
RUNNERS.insurance = (scene, crime, site) => {
  const r = { owned: [] }; r.objective = 'Arrange the accident!';
  setTimeout(async () => {
    const res = await insurance({ time: 22 * (1 + bonuses().crimeTime) });
    if (run !== r) return;
    if (res.aborted || !res.success) return failCrime('The satellite remains tragically intact. Hugh files a complaint about its durability.');
    completeCrime(res.score, res.score > 1.3 ? 'Double claim approved! The rival satellite was "also an accident". The adjuster weeps.' : 'Claim approved. The adjuster calls it "the most accidental accident" he has ever seen.');
  }, 30);
  return r;
};

// ------------------------------------------------------------------ crime-site props
const SITE_ART = {
  heist: (c, t, a) => { box(c, -40, -80, 80, 80, a >= 4 ? '#7a8a9a' : '#6a6a7a', 8, 4); circ(c, 0, -40, 26, '#a4a4b4', 3.5); for (let i = 0; i < 6; i++) { const ang = i * Math.PI / 3 + t * .2; c.beginPath(); c.moveTo(0, -40); c.lineTo(Math.cos(ang) * 22, -40 + Math.sin(ang) * 22); ol(c, 3); c.stroke(); } circ(c, 0, -40, 7, GOLD, 2.5); },
  hack: (c, t, a) => { box(c, -24, -54, 48, 40, '#2a2a3a', 5); box(c, -18, -48, 36, 28, a >= 6 ? '#2a0a3a' : '#0a2a1a', 3, 2); c.fillStyle = a >= 6 ? '#d08aff' : '#5bff8a'; for (let i = 0; i < 3; i++) c.fillRect(-14, -44 + i * 8, 10 + ((t * 20 + i * 7) % 18), 3); box(c, -28, -14, 56, 14, '#4a4a5a', 3); },
  forgery: (c, t) => { box(c, -3, -60, 6, 60, '#7a5028', 1, 2.5); poly(c, [-24, -2, 0, -64, 24, -2], null, 3); box(c, -22, -66, 44, 34, PAPER, 3); circ(c, -6, -52, 5, GOLD, 1.5); c.beginPath(); c.moveTo(-14, -40); c.quadraticCurveTo(0, -48, 14, -40); ol(c, 2); c.stroke(); },
  insurance: (c, t) => { box(c, -34, -30, 68, 30, '#c8d0d8', 6); box(c, -26, -62, 52, 32, '#2a3a5a', 5); c.strokeStyle = TEAL; c.lineWidth = 2; c.beginPath(); c.arc(0, -46, 10, 0, 7); c.stroke(); circ(c, Math.cos(t * 2) * 10, -46 + Math.sin(t * 2) * 10, 3, GOLD, 1.5); },
  smuggle: (c, t) => { box(c, -30, -26, 28, 26, '#b9844a', 3); box(c, 2, -22, 26, 22, '#a0703a', 3); box(c, -16, -46, 24, 20, '#c8945a', 3); },
  salvage: (c, t) => { box(c, -4, -70, 8, 70, '#6a5a7a', 1, 2.5); c.shadowColor = '#c05aff'; c.shadowBlur = 14; circ(c, 0, -76, 8 + Math.sin(t * 5) * 2, '#e0b0ff', 2.5); c.shadowBlur = 0; },
};
const sign = (c, t, crime) => { box(c, -3, -56, 6, 56, '#7a5028', 1, 2.5); box(c, -26, -76, 52, 28, PAPER, 6, 3); drawIcon(c, crime.icon, 0, -62, 22); };
class CrimeSite extends Entity {
  constructor(x, y, crime) {
    super({ x, y, r: crime.type === 'heist' ? 36 : 18, team: 'neutral', mass: Infinity, body: crime.type === 'heist', solid: false, crimeId: crime.id });
    this.crime = crime;
    this.interact = { label: crime.name, range: 32, fn: () => this.use() };
  }
  use() {
    const c = this.crime, s = G.state;
    if (run) { if (run.crime === c && c.type === 'heist' && run.phase === 'crack' && !run.cracking) run.crackFn?.(); return; }
    if (c.tech && !s.tech[c.tech]) { G.toast(`Locked. Requires tech: ${R.tech[c.tech]?.name}. Hugh lacks the proper tools for this particular crime.`, 3200); G.sfx('empty'); return; }
    R.screens.crime.open({ mode: 'brief', crime: c, onStart: () => startCrime(G.scene, c, this) });
  }
  update() { const st = G.state.crimes[this.crime.id]; const cd = st?.cooldownUntil > G.state.stats.playTime, active = run?.crime === this.crime, crack = active && run.phase === 'crack' && !run.cracking;
    this.interact.hidden = (active && !crack) || (!!run && !active);
    this.interact.label = crack ? 'Crack the vault' : cd ? `${this.crime.name} (cooling down)` : this.crime.tech && !G.state.tech[this.crime.tech] ? `${this.crime.name} (locked)` : `Crime: ${this.crime.name}`; }
  draw(ctx, scene) {
    const t = scene.time, c = this.crime, s = G.state, st = s.crimes[c.id];
    (SITE_ART[c.type] || ((cx) => sign(cx, t, c)))(ctx, t, c.age);
    const locked = c.tech && !s.tech[c.tech], cd = st?.cooldownUntil > s.stats.playTime, active = run?.crime === c;
    if (active) return;
    const y = -100 + Math.sin(t * 3) * 3;
    if (locked) { box(ctx, -10, y - 6, 20, 16, '#8a7aa8', 3, 2.5); ctx.beginPath(); ctx.arc(0, y - 6, 6, Math.PI, 0); ol(ctx, 3); ctx.stroke(); }
    else if (cd) { circ(ctx, 0, y, 11, '#3e2f5c', 2.5); const f = (st.cooldownUntil - s.stats.playTime) / c.cooldown; ctx.beginPath(); ctx.moveTo(0, y); ctx.arc(0, y, 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * f); ctx.closePath(); ctx.fillStyle = '#8a7aa8'; ctx.fill(); }
    else { ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 12 + Math.sin(t * 5) * 6; drawIcon(ctx, 'mask', 0, y, 30); ctx.restore(); label(ctx, '!', 16, y - 6, 18, GOLD); }
  }
}
R.props.econ_crime = (scene, x, y, o = {}) => new CrimeSite(x, y, R.crimes[o.id]);
export { startCrime };
R.econ = Object.assign(R.econ || {}, { startCrime, completeCrime, failCrime, activeCrime, rewardFor });
