// Spawning: techbench, stash, building plots, crew in the lair; shop + crime sites in regions.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { Entity } from '../core/entity.js';
import { INK, GOLD, RED, TEAL, PAPER, box, circ, ell, poly, rr, ol, label, shade } from './util.js';
import { techOfAge, techStatus } from './tech.js';
import { crewApi } from './crew.js';
import { drawIcon } from './icons.js';

// ------------------------------------------------------------------ techbench (evolves per age)
class Techbench extends Entity {
  constructor(x, y) { super({ x, y, r: 30, mass: Infinity, team: 'neutral', sortY: 0 }); this.interact = { label: 'Research (T)', range: 30, fn: () => R.screens.tech.open({}) }; this.checkT = 0; this.ready = false; }
  update(dt) { if ((this.checkT -= dt) <= 0) { this.checkT = 1; this.ready = techOfAge(G.age).some(t => techStatus(t) === 'available'); } }
  draw(ctx, scene) {
    const t = scene.time, a = G.age;
    // desk
    box(ctx, -52, -30, 104, 30, a >= 4 ? '#6a7a8a' : a >= 3 ? '#5a4a3a' : '#8a6a3a', 6, 4);
    box(ctx, -46, -4, 8, 10, INK, 1, 0); box(ctx, 38, -4, 8, 10, INK, 1, 0);
    if (a <= 1) { // parchment + candle + abacus
      box(ctx, -40, -44, 40, 16, PAPER, 3, 2.5); ctx.strokeStyle = '#9a8a7a'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-36, -40 + i * 4); ctx.lineTo(-6, -40 + i * 4); ctx.stroke(); }
      box(ctx, 26, -48, 8, 18, '#f4f0e0', 2, 2.5); ctx.fillStyle = `rgba(255,${180 + Math.sin(t * 12) * 30},60,1)`; ctx.beginPath(); ctx.ellipse(30, -54, 3.5, 6 + Math.sin(t * 9), 0, 0, 7); ctx.fill();
      box(ctx, 2, -52, 20, 22, '#a0703a', 2, 2.5); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) circ(ctx, 6 + j * 6 + (i === 1 ? Math.sin(t) * 2 : 0), -46 + i * 6, 2, RED, 1);
    } else if (a <= 3) { // brass contraption
      box(ctx, -36, -70, 50, 40, '#c9a04a', 8); circ(ctx, -11, -50, 13, '#9ad0e0', 3); ctx.save(); ctx.translate(26, -46); ctx.rotate(t * 2); for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); box(ctx, -2, -14, 4, 6, '#b8903a', 1, 1.5); } circ(ctx, 0, 0, 10, '#d8b05a', 2.5); ctx.restore(); box(ctx, -6, -86, 6, 18, '#8a7a6a', 1, 2); if (a === 3) { for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; ctx.globalAlpha = 1 - k; circ(ctx, -3, -90 - k * 30, 4 + k * 6, '#ddd', 2); } ctx.globalAlpha = 1; }
    } else { // monitors
      const scr = a >= 6 ? '#3a0a5a' : a >= 5 ? '#0a2a3a' : '#0a2a1a', glow = a >= 6 ? '#d08aff' : a >= 5 ? TEAL : '#5bff8a';
      for (const [x, w] of [[-44, 40], [0, 44]]) { box(ctx, x, -76, w, 34, '#2a2a3a', 4); box(ctx, x + 4, -72, w - 8, 26, scr, 2, 2); ctx.fillStyle = glow; for (let i = 0; i < 3; i++) ctx.fillRect(x + 8, -68 + i * 7, 8 + ((t * 25 + i * 11 + x) % (w - 20)), 3); box(ctx, x + w / 2 - 3, -42, 6, 12, '#3a3a4a', 1, 2); }
      if (a >= 5) { ctx.globalAlpha = .35 + Math.sin(t * 3) * .1; ctx.beginPath(); ctx.moveTo(30, -30); ctx.lineTo(10, -110); ctx.lineTo(60, -110); ctx.closePath(); ctx.fillStyle = glow; ctx.fill(); ctx.globalAlpha = 1; ctx.save(); ctx.translate(35, -110); ctx.rotate(t); drawIcon(ctx, a >= 6 ? 'planet' : 'rocket', 0, 0, 30); ctx.restore(); }
    }
    label(ctx, 'R&D', 0, 18, 12, GOLD);
    if (this.ready) { const y = -120 + Math.sin(t * 3) * 4; ctx.save(); ctx.shadowColor = GOLD; ctx.shadowBlur = 16; drawIcon(ctx, 'gear', 0, y, 30); ctx.restore(); label(ctx, '!', 16, y - 8, 20, GOLD); }
  }
}
R.props.econ_techbench = (scene, x, y) => new Techbench(x, y);

// ------------------------------------------------------------------ spawning
function spawnLair(scene) {
  const A = scene.anchors || {};
  const tb = A.techbench || (A.default && { x: A.default.x + 140, y: A.default.y - 120 });
  if (tb) scene.spawnProp('econ_techbench', tb.x, tb.y);
  const st = A.stash || (A.default && { x: A.default.x - 160, y: A.default.y - 100 });
  if (st) scene.spawnProp('econ_shop', st.x, st.y, { lair: true });
  for (let i = 1; i <= 8; i++) {
    let p = A['build_' + i];
    if (!p && A.default) { // fallback grid if the lair map has no plots yet
      const q = { x: A.default.x + ((i - 1) % 4 - 1.5) * 170, y: A.default.y + 190 + Math.floor((i - 1) / 4) * 170 };
      p = scene.map.walkBlocked(q.x, q.y) ? scene.map.randomFloor(scene.rng, q, 80) : q;
    }
    if (p) scene.spawnProp('econ_plot', p.x, p.y, { plot: 'build_' + i });
  }
  spawnCrew(scene);
}
function spawnCrew(scene) {
  const A = scene.anchors || {}, ids = crewApi.list();
  const have = new Set(scene.entities.concat(scene.toAdd).filter(e => e.crewId && !e.dead).map(e => e.crewId));
  ids.forEach((id, i) => { if (have.has(id)) return; const p = A['crew_' + (i % 6 + 1)] || (A.default && { x: A.default.x - 200 + i * 60, y: A.default.y + 120 }); if (p) scene.spawnProp('econ_crew', p.x + (i >= 6 ? 40 : 0), p.y, { id }); });
}
function spawnRegion(scene) {
  const A = scene.anchors || {};
  if (A.shop) scene.spawnProp('econ_shop', A.shop.x, A.shop.y, {});
  for (const c of Object.values(R.crimes)) if (c.region === scene.regionId && A[c.anchor]) scene.spawnProp('econ_crime', A[c.anchor].x, A[c.anchor].y, { id: c.id });
}
bus.on('region:entered', ({ scene }) => {
  if (!scene || scene.kind !== 'world') return;
  try { if (scene.regionId === 'lair') spawnLair(scene); else spawnRegion(scene); } catch (e) { console.error('[econ] spawn', e); }
});
bus.on('crew:recruited', () => { const sc = G.scene; if (sc?.regionId === 'lair' && sc.kind === 'world') spawnCrew(sc); });
