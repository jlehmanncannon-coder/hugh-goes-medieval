// Age 5 regions: the expanded Launchpad Flats (Bureau compound, Cathedral of the Countdown, glass dunes, rocket
// junkyard, Vexwold campus doors) plus three instanced interiors reached through doors:
//   a5_arc    the Nausea Arc: the Bureau's zero-G training aircraft. Gravity cycles 1G (8 s) / 0G (6 s).
//   a5_annex  the Upward Affairs Orbital Annex: archives (1G + Gravity Breaker), rec deck (0G), cargo bay
//             (airlock), and the EVA ring (vacuum, antennas, debris) with the satellite uplink core.
//   a5_gala   House Vexwold's gala hall (social stealth: you are a waiter-bot now).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { T, TILE } from '../../core/map.js';
import { rand, TAU, dist } from '../../core/math.js';
import { Builder } from '../../world/builder.js';
import { INK, GOLD, RED, TEAL, CYAN, PAPER, NAVY, circ, ell, rect, poly, line, text, ensureGrav, isA5, A5, hughBark, pick } from './util.js';
import { setZoneG } from './props.js';

const wc = t => t * TILE + TILE / 2;
const W = (scene, name) => scene.anchors[name];

// ---------------------------------------------------------------- helpers to stamp structures after a base build
function clearRect(scene, x0, y0, w, h, keep = () => false) {
  const X0 = x0 * TILE, Y0 = y0 * TILE, X1 = (x0 + w) * TILE, Y1 = (y0 + h) * TILE;
  for (const e of scene.entities.concat(scene.toAdd)) { if (e === scene.player || keep(e)) continue; if (e.x >= X0 - 10 && e.x <= X1 + 10 && e.y >= Y0 - 10 && e.y <= Y1 + 30) e.dead = true; }
  scene.toAdd = scene.toAdd.filter(e => !e.dead); scene.entities = scene.entities.filter(e => !e.dead);
}
function fill(scene, x0, y0, w, h, t) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) scene.map.set(x, y, t); }
function box(scene, x0, y0, w, h, floor, wall = T.WALL, alt = 2) {
  const m = scene.map;
  if (alt && !m.wallAlt) m.wallAlt = new Uint8Array(m.w * m.h);
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const edge = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + h - 1;
    m.set(x, y, edge ? wall : floor); if (alt && m.wallAlt && m.inb(x, y)) m.wallAlt[y * m.w + x] = edge ? alt : 0;
  }
}
const anchor = (scene, name, tx, ty) => (scene.anchors[name] = { x: wc(tx), y: wc(ty) });

// ---------------------------------------------------------------- the Launchpad, expanded
const base = R.regions.launchpad;
if (base) {
  const baseBuild = base.build;
  base.name = 'Launchpad Flats';
  base.build = function (scene, rng) {
    baseBuild.call(this, scene, rng);
    try { expandLaunchpad(scene, rng); } catch (e) { console.error('[age5] launchpad expansion', e); }
  };
}
function expandLaunchpad(scene, rng) {
  const sp = (id, tx, ty, o) => scene.spawnProp(id, wc(tx), wc(ty), o);
  // --- Bureau of Upward Affairs compound (west) ---
  clearRect(scene, 5, 33, 21, 15);
  box(scene, 6, 34, 19, 12, T.ROAD);
  fill(scene, 14, 45, 3, 1, T.ROAD); fill(scene, 14, 46, 3, 3, T.FLOOR);
  for (const [x, y] of [[9, 37], [9, 41], [21, 41]]) scene.map.set(x, y, T.WALL);
  anchor(scene, 'a5_bureau', 12, 39); anchor(scene, 'a5_bureau2', 18, 42);
  sp('a5_door', 21, 37, { to: 'a5_annex', spawn: 'default', label: 'Ride the Bureau Space Elevator (Orbital Annex)', style: 'hatch', check: () => { if (!A5().flags.annexOpen) { G.toast('ELEVATOR: Authorized applicants only. Please take a number. (Progress the main story.)', 3000); return false; } return true; }, when: () => !!A5().flags.annexOpen });
  sp('a5_deco', 15, 35, { r: 10, body: false, draw: (ctx, t) => { rect(ctx, -60, -64, 120, 30, '#8a8f9a', 3, 4); text(ctx, 'BUREAU OF UPWARD AFFAIRS', 0, -43, 11, PAPER, 'center', 'nunito'); text(ctx, 'Please take a number', 0, -26, 9, GOLD, 'center', 'nunito'); } });
  sp('a5_deco', 8, 44, { r: 12, draw: (ctx, t) => drawCabinet(ctx) });
  sp('a5_deco', 22, 44, { r: 12, draw: (ctx, t) => drawCabinet(ctx) });
  // --- Cathedral of the Countdown (east) ---
  clearRect(scene, 100, 66, 16, 17);
  box(scene, 101, 67, 14, 15, T.FLOOR2 === undefined ? T.FLOOR : T.ROAD, T.WALL, 2);
  fill(scene, 101, 73, 1, 3, T.ROAD); fill(scene, 97, 73, 4, 3, T.ROAD);
  for (let y = 69; y <= 80; y += 3) { scene.map.set(104, y, T.WALL); scene.map.set(111, y, T.WALL); }
  anchor(scene, 'a5_cathedral', 108, 70); anchor(scene, 'a5_nave', 108, 76); anchor(scene, 'a5_cathedral_door', 98, 74);
  sp('a5_deco', 108, 68, { r: 18, draw: (ctx, t) => drawAltar(ctx, t) , label: null });
  sp('a5_deco', 108, 66, { r: 4, body: false, sortY: -200, draw: (ctx, t) => drawSpire(ctx, t) });
  // --- Silicon Flats: glass dunes (south-west) ---
  const dunes = [[12, 86], [16, 98], [24, 102], [28, 90], [10, 104], [20, 84], [26, 96], [14, 92], [22, 106], [8, 96], [30, 100], [18, 88]];
  for (const [x, y] of dunes) { if (!scene.map.walkBlocked(wc(x), wc(y))) sp('a5_glass', x, y); }
  anchor(scene, 'a5_oven', 27, 86); anchor(scene, 'a5_flats', 18, 96);
  for (let i = 0; i < 4; i++) { const q = scene.map.randomFloor(rng, { x: wc(18), y: wc(96) }, 200); try { scene.spawnEnemy('a5_void_whelp', q.x, q.y, {}); } catch (e) {} }
  sp('a5_deco', 27, 84, { r: 16, draw: (ctx, t) => { rect(ctx, -26, -40, 52, 40, '#8a6a5a', 3, 6); rect(ctx, -16, -30, 32, 18, '#2a1a1a', 3, 4); ctx.globalAlpha = .6 + .3 * Math.sin(t * 3); rect(ctx, -14, -28, 28, 14, '#ff8a3d', 0, 3); ctx.globalAlpha = 1; line(ctx, 14, -40, 14, -58, INK, 6); text(ctx, 'CHIPS', 0, 10, 10, GOLD, 'center', 'nunito'); } });
  // --- Rocket Junkyard + Stage 0 tower ring (north-west) ---
  clearRect(scene, 13, 11, 24, 23);
  for (let y = 11; y < 34; y++) for (let x = 13; x < 37; x++) { const d = Math.hypot(x - 24, y - 22); if (d <= 8) scene.map.set(x, y, T.DIRT); else if (d <= 10.2) scene.map.set(x, y, T.WALL); }
  fill(scene, 31, 21, 8, 3, T.DIRT);
  anchor(scene, 'a5_tower', 24, 21); anchor(scene, 'a5_tower_gate', 38, 23);
  for (const [x, y, r] of [[19, 17, .6], [29, 18, -.4], [20, 26, .2], [29, 26, -.9]]) sp('a5_deco', x, y, { r: 14, draw: (ctx, t) => drawFin(ctx, r) });
  for (const [x, y] of [[34, 40], [10, 50], [38, 12], [8, 30]]) sp('rocket', x, y, { color: '#c8c4bc', accent: '#7a6a5a', h: 120, label: 'STAGE 0' });
  // --- Vexwold campus: gala hall door and the Nausea Arc hangar ---
  clearRect(scene, 44, 31, 6, 5);
  sp('a5_door', 47, 34, { to: 'a5_gala', spawn: 'default', label: 'Enter the Vexwold Gala (in disguise)', style: 'gala', when: () => !!A5().flags.galaOpen });
  anchor(scene, 'a5_gala_door', 47, 36);
  clearRect(scene, 66, 37, 8, 5);
  sp('a5_door', 70, 39, { to: 'a5_arc', spawn: 'default', label: 'Board the Nausea Arc', style: 'plane', when: () => !!A5().flags.arcOpen });
  anchor(scene, 'a5_arc_door', 70, 42);
  // --- Countdown City extras: Mox's stall, the big radio dish, Gary's broadcast booth ---
  anchor(scene, 'a5_dish', 70, 62); anchor(scene, 'a5_booth', 52, 84); anchor(scene, 'a5_podium', 66, 88);
  anchor(scene, 'a5_shuttle', 60, 104);
  anchor(scene, 'a5_campus', 60, 32); anchor(scene, 'a5_rnd', 84, 30);
  // the Race Board billboard in town
  sp('a5_deco', 63, 75, { r: 8, body: false, sortY: -10, draw: (ctx, t) => R.a5?.drawBillboard?.(ctx, t) });
}
function drawCabinet(ctx) { rect(ctx, -14, -40, 28, 40, '#8a8f9a', 3, 2); for (let i = 0; i < 3; i++) { rect(ctx, -11, -36 + i * 12, 22, 10, '#a8adb8', 2, 1); line(ctx, -4, -31 + i * 12, 4, -31 + i * 12, INK, 2); } }
function drawAltar(ctx, t) {
  rect(ctx, -44, -18, 88, 18, '#f4f0e8', 3, 3); ctx.fillStyle = '#ff8a3d'; ctx.fillRect(-42, -6, 84, 4);
  // the sacred countdown clock
  rect(ctx, -26, -64, 52, 40, '#2a2140', 3, 6); const n = 10 - (Math.floor(t) % 11);
  text(ctx, String(n), 0, -34, 26, n === 0 ? RED : '#ff8a3d');
  for (let i = 0; i < 4; i++) { const x = -36 + i * 24, h = 8 + Math.sin(t * 3 + i) * 2; line(ctx, x, -18, x, -26, INK, 3); poly(ctx, [x - 3, -26, x, -26 - h, x + 3, -26], '#ffb02e', 1.5); }
}
function drawSpire(ctx, t) {
  ctx.save(); ctx.translate(0, -40);
  poly(ctx, [-30, 0, -30, -120, 0, -170, 30, -120, 30, 0], '#f4f0e8', 3);
  poly(ctx, [-30, -20, -48, 10, -30, 0], '#ff8a3d', 3); poly(ctx, [30, -20, 48, 10, 30, 0], '#ff8a3d', 3);
  circ(ctx, 0, -100, 10, '#7ad8f0', 3); line(ctx, -30, -60, 30, -60, '#ff8a3d', 4);
  for (let i = 0; i < 3; i++) { ctx.globalAlpha = .5 + .3 * Math.sin(t * 5 + i); ell(ctx, (i - 1) * 12, 8 + i * 3, 9, 6, '#ffb02e', 0); }
  ctx.globalAlpha = 1; ctx.restore();
}
function drawFin(ctx, r) { ctx.save(); ctx.rotate(r); poly(ctx, [-8, 0, -14, -50, 0, -64, 14, -50, 8, 0], '#c8c4bc', 3); line(ctx, -10, -30, 10, -30, '#c8302a', 3); ctx.restore(); }

// ---------------------------------------------------------------- the Nausea Arc (instanced)
R.regions.a5_arc = {
  id: 'a5_arc', name: 'The Nausea Arc', age: 5, biome: 'orbit', ambient: 'stars', tagline: 'The Bureau\'s zero-G training aircraft. Snacks not recommended.',
  desc: 'A converted cargo plane flying parabolas. Eight seconds of heavy, six seconds of floating, forever.',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 44, h: 18, biome: 'orbit', ground: T.WALL, age: 5, path: T.FLOOR });
    B.rect(3, 4, 36, 10, T.FLOOR); B.rect(3, 4, 5, 10, T.ROAD); B.rect(34, 4, 5, 10, T.DIRT); // cockpit, cargo bay
    for (const x of [14, 22, 30]) { B.rect(x, 4, 1, 2, T.WALL); B.rect(x, 12, 1, 2, T.WALL); } // ribs (brace points)
    B.anchor('default', 9, 9, { find: false }); B.anchor('cockpit', 5, 9, { find: false }); B.anchor('cargo', 35, 9, { find: false });
    B.anchor('a5_back', 25, 9, { find: false });
    B.finish({ roamers: 0 });
    const g = ensureGrav(scene); g.base = 1;
    g.zones.push({ id: 'cabin', x: 2 * TILE, y: 3 * TILE, w: 38 * TILE, h: 12 * TILE, g: 1 });
    scene.a5arc = { phase: 'heavy', t: 0, cycles: 0, on: true };
    scene.spawnProp('a5_airlock', wc(39) - 6, wc(8) + 20, { zone: 'cabin', dir: { x: 1, y: 0 }, uses: 1 });
    scene.spawnProp('a5_door', wc(5), wc(12), { to: 'launchpad', spawn: 'a5_arc_door', label: 'Disembark (back to the Launchpad)', style: 'hatch' });
    for (const [x, y] of [[12, 6], [28, 12], [19, 11]]) scene.spawnProp('a5_canister', wc(x), wc(y));
    scene.cam.targetZoom = 1.05;
  },
};
// cycle the parabola gravity in the Nausea Arc
R.systems.push({
  id: 'a5_arc_cycle',
  update(dt, scene) {
    const S = scene.a5arc; if (!S || !S.on) return;
    const z = scene.a5g?.zones.find(q => q.id === 'cabin'); if (!z || z.vacuum) return;
    S.t += dt;
    const HEAVY = 8, FLOAT = 6;
    if (S.phase === 'heavy') {
      const left = HEAVY - S.t; S.label = left <= 3 ? `WEIGHTLESSNESS IN ${Math.ceil(left)}` : 'PULL-UP: 1.8 G';
      if (left <= 3 && Math.ceil(left) !== S.beep) { S.beep = Math.ceil(left); G.sfx('ui_click'); }
      if (S.t >= HEAVY) { S.phase = 'float'; S.t = 0; setZoneG(scene, z, 0); scene.floatText(scene.player.x, scene.player.y - 80, 'ZERO-G!', CYAN, 22, 1.2); }
    } else {
      const left = FLOAT - S.t; S.label = left <= 2 ? 'BRACE FOR GRAVITY!' : `FLOAT: ${Math.ceil(left)}s`;
      if (left <= 2 && !S.warned) { S.warned = true; G.sfx('whistle', { vol: .4 }); }
      if (S.t >= FLOAT) { S.phase = 'heavy'; S.t = 0; S.warned = false; S.cycles++; setZoneG(scene, z, 1); bus.emit('a5:parabola', { n: S.cycles }); }
    }
  },
  drawScreen(ctx, scene) {
    const S = scene.a5arc; if (!S || !S.on) return;
    const w = G.w, y = 116, f = S.phase === 'heavy' ? S.t / 8 : S.t / 6;
    ctx.save(); rect(ctx, w / 2 - 150, y - 22, 300, 44, 'rgba(42,33,64,.9)', 3, 12);
    text(ctx, S.label || '', w / 2, y + 2, 20, S.phase === 'heavy' ? (S.t > 5 ? GOLD : PAPER) : CYAN);
    rect(ctx, w / 2 - 130, y + 8, 260 * Math.min(1, f), 6, S.phase === 'heavy' ? GOLD : CYAN, 0, 3);
    text(ctx, `Parabola ${S.cycles + 1}`, w / 2, y - 26, 12, '#cbbfe0', 'center', 'nunito');
    ctx.restore();
  },
});

// ---------------------------------------------------------------- the Orbital Annex (instanced)
R.regions.a5_annex = {
  id: 'a5_annex', name: 'Upward Affairs Orbital Annex', age: 5, biome: 'orbit', ambient: 'stars', tagline: 'Where forms go to orbit.',
  desc: 'The Bureau\'s orbital archive and training station. Modules, gravity breakers, airlocks, and an EVA ring full of very good antennas.',
  outlets: { outlet: 'Annex Dock Outlet' },
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 72, h: 52, biome: 'orbit', ground: T.WALL, age: 5, path: T.FLOOR });
    // dock (bottom)
    B.rect(28, 43, 16, 6, T.ROAD);
    B.rect(34, 39, 4, 4, T.FLOOR);
    // archives (center, 1G, gravity breaker)
    B.rect(21, 27, 30, 12, T.FLOOR);
    for (const [x, y] of [[25, 29], [25, 33], [29, 31], [33, 29], [33, 35], [41, 29], [41, 35], [45, 31], [37, 33]]) B.rect(x, y, 1, 2, T.WALL); // filing cabinets
    // rec deck (west, 0G)
    B.rect(4, 25, 13, 15, T.GRASS); B.rect(17, 31, 4, 3, T.FLOOR);
    // cargo bay (east, airlock)
    B.rect(55, 25, 13, 15, T.DIRT); B.rect(51, 31, 4, 3, T.FLOOR);
    // EVA ring (top): void with hull islands
    B.rect(3, 2, 66, 21, T.PIT);
    for (const [x, y, w, h] of [[32, 6, 8, 6], [8, 6, 5, 4], [56, 6, 6, 4], [18, 14, 4, 3], [48, 15, 5, 3], [24, 3, 3, 3], [44, 3, 3, 3]]) B.rect(x, y, w, h, T.FLOOR);
    B.rect(34, 22, 4, 5, T.FLOOR); // EVA hatch corridor
    B.anchor('default', 36, 46, { find: false }); B.anchor('outlet', 31, 45, { find: false });
    B.anchor('a5_archive', 36, 33, { find: false }); B.anchor('a5_rec', 10, 32, { find: false }); B.anchor('a5_cargo', 61, 32, { find: false });
    B.anchor('a5_eva', 36, 20, { find: false }); B.anchor('a5_uplink', 36, 8, { find: false }); B.anchor('a5_clerk', 36, 29, { find: false });
    B.finish({ roamers: 0 });
    const g = ensureGrav(scene); g.base = 1; g.hullTile = T.FLOOR;
    g.zones.push({ id: 'archives', x: 21 * TILE, y: 27 * TILE, w: 30 * TILE, h: 12 * TILE, g: 1 });
    g.zones.push({ id: 'rec', x: 3 * TILE, y: 24 * TILE, w: 18 * TILE, h: 17 * TILE, g: 0 });
    g.zones.push({ id: 'cargo', x: 51 * TILE, y: 24 * TILE, w: 18 * TILE, h: 17 * TILE, g: 1 });
    g.zones.push({ id: 'eva', x: 2 * TILE, y: 1 * TILE, w: 68 * TILE, h: 23 * TILE, g: 0, vacuum: true });
    g.zones.push({ id: 'hatch', x: 33 * TILE, y: 23 * TILE, w: 6 * TILE, h: 4 * TILE, g: .5 });
    const sp = (id, tx, ty, o) => scene.spawnProp(id, wc(tx), wc(ty), o);
    sp('a5_breaker', 22, 28, { zone: 'archives' }); sp('a5_breaker', 50, 28, { zone: 'archives' });
    sp('a5_breaker', 56, 26, { zone: 'cargo' });
    sp('a5_airlock', 68, 32, { zone: 'cargo', dir: { x: 1, y: 0 }, uses: 1 });
    for (const [x, y] of [[14, 27], [6, 36], [12, 38]]) sp('a5_canister', x, y);
    for (const [x, y] of [[8, 29], [13, 34]]) sp('a5_debris', x, y, { kind: 'panel', drift: 10 });
    // EVA furniture
    for (const [x, y] of [[16, 9], [26, 12], [46, 11], [54, 13], [12, 18], [60, 18], [28, 19], [44, 19]]) sp('a5_antenna', x, y);
    for (const [x, y, k] of [[20, 6, 'girder'], [50, 5, 'tank'], [6, 14, 'lunchbox'], [64, 10, 'panel'], [40, 17, 'tank'], [30, 15, 'girder']]) sp('a5_debris', x, y, { kind: k, drift: 18 });
    sp('a5_satellite', 58, 3);
    sp('a5_door', 36, 48, { to: 'launchpad', spawn: 'a5_bureau2', label: 'Ride the elevator down (Launchpad)', style: 'shuttle' });
    sp('a5_deco', 36, 8, { r: 22, draw: (ctx, t) => drawUplink(ctx, t) });
    sp('a5_deco', 36, 42, { r: 6, body: false, draw: (ctx) => { rect(ctx, -70, -54, 140, 26, '#2a2140', 3, 6); text(ctx, 'ORBITAL ANNEX: ARCHIVES ▲  REC ◀  CARGO ▶', 0, -36, 9, GOLD, 'center', 'nunito'); } });
    scene.cam.targetZoom = .9;
  },
};
function drawUplink(ctx, t) {
  rect(ctx, -30, -20, 60, 20, '#3a3e4a', 3, 4);
  line(ctx, 0, -20, 0, -70, INK, 7); line(ctx, 0, -20, 0, -70, '#9aa4b0', 4);
  ctx.save(); ctx.translate(0, -76); ctx.rotate(Math.sin(t * .5) * .3); ell(ctx, 0, 0, 30, 12, '#e8eef4', 3); circ(ctx, 0, -4, 5, GOLD, 2); ctx.restore();
  const u = R.a5?.uplinkProgress?.(); if (u != null) { rect(ctx, -40, 8, 80, 10, 'rgba(27,20,38,.8)', 2, 4); rect(ctx, -38, 10, 76 * u, 6, TEAL, 0, 3); }
}

// ---------------------------------------------------------------- the Vexwold Gala (instanced)
R.regions.a5_gala = {
  id: 'a5_gala', name: 'The Vexwold Gala', age: 5, biome: 'orbit', ambient: 'stars', tagline: 'Black tie. Gold everything. Grudges catered.',
  desc: 'House Vexwold\'s annual gala: canapés, string quartet, a 13-generation family tapestry, and a study full of rocket blueprints.',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 46, h: 34, biome: 'orbit', ground: T.WALL, age: 5, path: T.FLOOR2 });
    B.rect(4, 8, 38, 20, T.FLOOR2); // ballroom (carpet)
    B.rect(18, 28, 10, 4, T.ROAD); // entry
    B.rect(16, 2, 14, 6, T.FLOOR); B.rect(21, 7, 4, 2, T.FLOOR); // the study (north)
    B.rect(4, 8, 6, 6, T.FLOOR3); // kitchen (canapé trays)
    B.anchor('default', 23, 30, { find: false }); B.anchor('stage', 23, 11, { find: false }); B.anchor('study', 23, 4, { find: false }); B.anchor('kitchen', 7, 10, { find: false });
    B.anchor('a5_tapestry', 36, 10, { find: false });
    B.finish({ roamers: 0 });
    ensureGrav(scene).base = 1;
    const sp = (id, tx, ty, o) => scene.spawnProp(id, wc(tx), wc(ty), o);
    sp('a5_deco', 36, 9, { r: 20, draw: (ctx, t) => drawTapestry(ctx, t) });
    for (const [x, y] of [[14, 14], [30, 14], [14, 22], [30, 22], [22, 18]]) sp('a5_deco', x, y, { r: 16, draw: (ctx, t) => { ell(ctx, 0, -6, 26, 12, '#f4f0e8', 3); ell(ctx, 0, -10, 6, 4, GOLD, 2); circ(ctx, -12, -12, 3, '#e0364c', 1.5); circ(ctx, 12, -11, 3, '#7ad8f0', 1.5); } });
    sp('a5_deco', 23, 9, { r: 14, draw: (ctx, t) => { rect(ctx, -40, -14, 80, 14, '#5a2a6a', 3, 2); for (let i = 0; i < 4; i++) { const x = -30 + i * 20; ell(ctx, x, -24 + Math.sin(t * 6 + i) * 2, 6, 9, '#2a1a10', 2); } } });
    sp('a5_door', 23, 32, { to: 'launchpad', spawn: 'a5_gala_door', label: 'Leave the gala', style: 'hatch' });
    scene.cam.targetZoom = 1;
  },
};
function drawTapestry(ctx, t) {
  rect(ctx, -46, -96, 92, 80, '#5a2a6a', 3, 2);
  for (let i = 0; i < 5; i++) { circ(ctx, -32 + i * 16, -74, 5, '#f2c8a8', 1.5); }
  text(ctx, 'WE REMEMBER', 0, -46, 12, GOLD, 'center', 'nunito');
  // the Shiny Knight, embroidered, being glared at
  ell(ctx, 0, -28, 7, 9, '#e8eef4', 2); circ(ctx, 0, -38, 5, '#e8eef4', 2); text(ctx, '^_^', 0, -35, 6, TEAL, 'center', 'nunito');
  line(ctx, -46, -16, 46, -16, GOLD, 3);
}

export { clearRect, fill, box };
