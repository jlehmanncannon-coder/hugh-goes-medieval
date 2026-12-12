// Calendar (year & Swarm ETA), heat (wanted level + guard squads), passive income (incl. offline earnings).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { dist, rand } from '../core/math.js';
import { bonuses } from './stats.js';
import { guardFor, spawnSquad, bundleText, bark, E, fmt } from './util.js';

// ------------------------------------------------------------------ calendar
export const SWARM_ETA = 2300;
import { PASSIVE_SECONDS_PER_YEAR as SECONDS_PER_YEAR, DEATH_YEARS } from './balance.js';
export { SECONDS_PER_YEAR };
export function addYears(n, reason) {
  const s = G.state; if (!s || !n) return 0;
  const k = n > 0 ? n * (1 - bonuses().yearRate) : n;
  s.econ.yearFrac += k; const whole = Math.floor(s.econ.yearFrac);
  if (whole) { s.econ.yearFrac -= whole; s.year += whole; bus.emit('year:changed', { year: s.year, reason }); }
  return k;
}
export const yearsLeft = () => SWARM_ETA - (G.state?.year || 1066);
export function score() { return G.state?.year || 1066; }

// ------------------------------------------------------------------ heat
export const stars = (h = G.state?.heat || 0) => h <= 0 ? 0 : Math.min(5, Math.ceil(h / 20));
export function addHeat(n, reason = '') {
  const s = G.state; if (!s) return;
  if (n > 0) { n *= 1 - bonuses().heatGain; heat.lastGain = G.time; }
  const before = stars(s.heat);
  s.heat = Math.max(0, Math.min(100, s.heat + n));
  const after = stars(s.heat);
  bus.emit('heat:changed', { heat: s.heat, reason, stars: after });
  if (after > before && after >= 2) { heat.spawnT = Math.min(heat.spawnT, 4); if (after >= 3) G.sfx('whistle'); }
  if (after > before && after === 4) bark('Four stars. I would like to speak to the manager of this manhunt.');
}
export function seen(scene, strength = 1) { heat.seenT = G.time; }
const heat = {
  id: 'econ_heat', lastGain: -99, seenT: -99, spawnT: 30, checkT: 0, flash: 0, warnT: 0,
  update(dt, scene) {
    const s = G.state; if (!s || !scene.player) return;
    const p = scene.player, inLair = scene.regionId === 'lair';
    // guards notice you when you're wanted
    if ((this.checkT -= dt) <= 0) {
      this.checkT = .5;
      if (s.heat > 0 && !inLair) for (const e of scene.entities) if (!e.dead && e.tags.has('guard') && dist(e.x, e.y, p.x, p.y) < 420 && scene.map.los(e.x, e.y, p.x, p.y)) { this.seenT = G.time; break; }
    }
    if (s.heat > 0) {
      const b = bonuses(); let rate = 0;
      if (inLair) rate = 5;
      else if (G.time - this.lastGain > 6 && G.time - this.seenT > 4) rate = .9 * (1 + b.heatDecay);
      else if (G.time - this.seenT < 1 && stars() > 0) { s.heat = Math.min(stars() * 20, s.heat + .35 * dt); } // being watched keeps you hot
      if (rate) { const before = stars(); s.heat = Math.max(0, s.heat - rate * dt); if (stars() !== before) bus.emit('heat:changed', { heat: s.heat, stars: stars() }); }
    }
    // dispatch squads
    const st = stars();
    if (!inLair && st >= 2 && !scene.boss) {
      this.spawnT -= dt;
      const alive = scene.entities.filter(e => !e.dead && e.tags.has('heatsquad')).length;
      if (this.spawnT <= 0) {
        this.spawnT = Math.max(14, 46 - st * 6);
        const cap = st * 2;
        let n = Math.max(1, st - 1 + (st >= 5 ? 1 : 0) - Math.floor(bonuses().squadLess));
        n = Math.min(n, cap - alive);
        if (n > 0) this.dispatch(scene, n);
      }
    } else this.spawnT = Math.max(this.spawnT, 6);
    if (this.flash > 0) this.flash -= dt;
  },
  dispatch(scene, n) {
    const p = scene.player; let pt = null;
    for (let i = 0; i < 30 && !pt; i++) {
      const a = rand() * Math.PI * 2, r = 380 + rand() * 160;
      const c = { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r };
      if (c.x < 40 || c.y < 40 || c.x > scene.map.pw - 40 || c.y > scene.map.ph - 40) continue;
      const q = scene.map.randomFloor(scene.rng, c, 60, 20); if (!scene.map.walkBlocked(q.x, q.y)) pt = q;
    }
    if (!pt) return;
    const id = guardFor(G.age);
    const squad = spawnSquad(scene, pt.x, pt.y, Array(n).fill(id), { alert: true, aggro: true, target: p });
    for (const e of squad) { if (!e) continue; e.tags.add('heatsquad'); e.tags.add('guard'); e.alerted = true; e.aggro = true; e.target = p; }
    G.sfx('whistle'); this.flash = 1.2;
    G.toast(['The guards would like a word. Several words. With swords.', 'Squad dispatched. They seem upset about the paperwork.', 'Law enforcement inbound. Remember to tip.'][Math.floor(rand() * 3)], 2200);
  },
  drawScreen(ctx, scene) {
    if (this.flash <= 0) return;
    const a = Math.min(1, this.flash) * .35, w = G.w, h = G.h, blue = Math.floor(G.time * 6) % 2;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = blue ? '#3a6aff' : '#ff3a4a';
    ctx.fillRect(0, 0, 18, h); ctx.fillStyle = blue ? '#ff3a4a' : '#3a6aff'; ctx.fillRect(w - 18, 0, 18, h); ctx.restore();
  },
};
R.systems.push(heat);
bus.on('enemy:killed', ({ e }) => { if (e?.tags?.has('guard')) addHeat(6, 'guard'); });
bus.on('region:entered', () => { heat.spawnT = 25; heat.lastGain = G.time; });

// ------------------------------------------------------------------ calendar + income ticking
const tick = {
  id: 'econ_clock',
  update(dt, scene) {
    const s = G.state; if (!s) return;
    addYears(dt / SECONDS_PER_YEAR, 'time');
    s.econ.incomeT += dt;
    if (s.econ.incomeT >= 60) { s.econ.incomeT -= 60; payIncome(1, false); }
  },
};
R.systems.push(tick);
export function payIncome(minutes, offline) {
  const per = R.econ?.incomePerMin?.() || {}; const b = {};
  for (const k in per) { const v = Math.floor(per[k] * minutes + (offline ? 0 : (E().incomeCarry[k] || 0))); if (!offline) E().incomeCarry[k] = (E().incomeCarry[k] || 0) + per[k] * minutes - v; if (v > 0) b[k] = v; }
  if (!Object.keys(b).length) return null;
  G.give(b, offline ? 'offline' : 'income');
  if (!offline) { G.sfx('coin'); G.toast(`Empire dividends: ${bundleText(b)}`, 2000); }
  return b;
}
bus.on('game:loaded', st => {
  const away = st.savedAt ? Math.min(2 * 3600e3, Date.now() - st.savedAt) : 0;
  const mins = Math.floor(away / 60000);
  if (mins >= 1) setTimeout(() => {
    const b = payIncome(mins, true);
    if (b) G.toast(`While you were away (${mins >= 120 ? '2h, capped' : mins + ' min'}), your empire earned ${bundleText(b)}. The geese kept the books.`, 5200);
  }, 900);
});
bus.on('player:died', () => { if (G.state) { G.state.econ.yearFrac += DEATH_YEARS; addYears(0.0001, 'death'); } }); // repairs take a while (not discounted)
R.econ = Object.assign(R.econ || {}, { addHeat, addYears, yearsLeft, score, stars, SWARM_ETA });
