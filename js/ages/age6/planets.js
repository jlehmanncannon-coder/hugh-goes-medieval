// Planet modifiers (age 6 only):
//  VERDIGRIS  Spore creep: spore pods burst into sticky clouds that slow drones (and give Hugh a free crit when he
//             dashes through one). Ditch Haymaker mud fields slow the Tide too.
//  CINDER     It's hot: the reactor never cools below 35 heat (22 with heatsinks). Coolant geysers (blue rings) cool you fast.
//  HIVE       Feed Pulses: every ~40s the Hive inhales. 2s warning, then 5s of zero-G: drones float helplessly
//             (+25% damage taken), Hugh's dash goes much further.
// Also: colonies pay a tithe every in-game year.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { dist, rand, TAU } from '../../core/math.js';
import { isA6, HUB, S7, fmt } from './common.js';

const P = HUB.planets = {
  mudField(sc, x, y, r, t) { HUB.tide?.slowZones?.push({ x, y, r, t }); },
  droneHazard: null,
  forcePulse() { st.pulseT = .05; },
};
let st = { region: null, pulseT: 40, warnT: 0, gT: 0, geysers: [], sporeT: 6 };

function reset(scene) {
  st = { region: scene.regionId, pulseT: 30 + rand() * 15, warnT: 0, gT: 0, geysers: [], sporeT: 5 };
  if (scene.regionId === 'planet_cinder') {
    const pts = ['crime_2', 'crime_3', 'camp_1', 'camp_2', 'camp_3', 'town'].map(a => scene.anchors?.[a]).filter(Boolean);
    st.geysers = pts.map((a, i) => ({ x: a.x + 90 * (i % 2 ? 1 : -1), y: a.y + 70, r: 70, phase: rand() * 6 }));
  }
}
bus.on('region:entered', ({ scene }) => { if (scene) reset(scene); });

R.systems.push({
  id: 'a6_planets',
  update(dt, scene) {
    if (!isA6() || scene.kind !== 'world') return;
    if (st.region !== scene.regionId) reset(scene);
    const p = scene.player; if (!p) return; const S = p.r6; if (!S) return;
    const reg = scene.regionId;
    // ---- Cinder: ambient heat + geysers
    S.ambientHeat = 0;
    if (reg === 'planet_cinder') {
      let cool = false;
      for (const g of st.geysers) {
        const on = Math.sin(scene.time * .8 + g.phase) > -.2;
        if (on && dist(p.x, p.y, g.x, g.y) < g.r) { cool = true; S.ambientHeat = -18; if (rand() < dt * 8) scene.particles.push({ x: g.x + (rand() - .5) * g.r, y: g.y, vx: 0, vy: -90, life: .8, max: .8, size: 8 + rand() * 8, color: 'rgba(160,230,255,.6)', drag: 1, top: true }); }
      }
      const floor = G.state.tech?.g7_t_heatsink ? 22 : 35; // Cinder never lets the reactor cool below this
      if (!cool && S.heat < floor && S.overT <= 0) S.heat = Math.min(floor, S.heat + 9 * dt);
      if (!S7().cinderTip && G.time > 3) { S7().cinderTip = true; R.bark?.('It\'s hot. My reactor agrees. Blue geysers cool me down. Venting cools me down. Complaining does not.', { who: 'hugh' }); }
    }
    // ---- Verdigris: spore pods
    if (reg === 'planet_verdigris') {
      st.sporeT -= dt;
      if (st.sporeT <= 0) { st.sporeT = 7 + rand() * 5; const a = rand() * TAU, d = 160 + rand() * 200, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
        if (!scene.map.walkBlocked(x, y)) { P.mudField(scene, x, y, 110, 6); scene.decals.push({ x, y, life: 6, max: 6, fade: 1, draw: drawSpore }); } }
    }
    // ---- Hive: feed pulses (zero-G)
    if (reg === 'planet_hive') {
      if (st.gT > 0) { st.gT -= dt; S.zeroG = st.gT > 0; if (HUB.tide) HUB.tide.zeroG = Math.max(HUB.tide.zeroG || 0, st.gT); }
      else if (st.warnT > 0) { st.warnT -= dt; if (st.warnT <= 0) { st.gT = 5; scene.shake(6, .6); G.sfx('ui_open', { pitch: .4 }); scene.floatText(p.x, p.y - 90, 'ZERO-G! DRONES ARE HELPLESS', '#7ff6ff', 20, 1.6); } }
      else { S.zeroG = false; st.pulseT -= dt; if (st.pulseT <= 0) { st.pulseT = 38 + rand() * 14; st.warnT = 2; G.sfx('roar', { pitch: 1.6, vol: .4 }); scene.floatText(p.x, p.y - 90, 'THE HIVE INHALES...', '#c8a0ff', 18, 1.6); } }
    } else S.zeroG = false;
  },
  drawGround(ctx, scene) {
    if (!isA6() || scene.regionId !== 'planet_cinder') return;
    for (const g of st.geysers) {
      const on = Math.sin(scene.time * .8 + g.phase) > -.2;
      ctx.save(); ctx.globalAlpha = on ? .55 : .2; ctx.fillStyle = '#7ad8ff'; ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * .7, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1; ctx.strokeStyle = on ? '#e8f8ff' : '#4a7a9a'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -scene.time * 20; ctx.stroke(); ctx.restore();
    }
  },
  drawScreen(ctx, scene) {
    if (!isA6() || scene.regionId !== 'planet_hive') return;
    if (st.warnT > 0 || st.gT > 0) { const W = G.w, H = G.h; ctx.save(); ctx.globalAlpha = st.gT > 0 ? .12 : .08 + .08 * Math.sin(G.time * 20); ctx.fillStyle = st.gT > 0 ? '#7ff6ff' : '#c05aff'; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  },
});
function drawSpore(ctx, d) { const k = Math.min(1, d.life / d.fade), r = 110 * (1.1 - d.life / d.max * .1); ctx.globalAlpha = .28 * k; ctx.fillStyle = '#b8e86a'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .75, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = .5 * k; ctx.fillStyle = '#e8ffb0'; for (let i = 0; i < 9; i++) { const a = i * 2.4 + d.life, rr = (i * 13) % r; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * .7, 4, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; }

// colonies tithe every in-game year
bus.on('year:changed', ({ year }) => {
  if (!isA6() || !G.state?.g7) return; const c = Object.keys(S7().colonies || {}).length; if (!c) return;
  const g = 1500 * c; G.give({ gold: g }, 'colony'); S7().colonyIncome = (S7().colonyIncome || 0) + g;
});
