// Age 6: the Orbital Dock (region 'starmap', the galactic hub) and three planets.
import { R } from '../core/registry.js';
import { T, wc, fbm } from './util.js';
import { Builder } from './builder.js';
import { decorTown, nodesIn, standardNPCs } from './common.js';

// ---------------- Orbital Dock ----------------
R.regions.starmap = {
  id: 'starmap', name: 'Orbital Dock', age: 6, biome: 'orbit', ambient: 'stars',
  tagline: 'Humanity\'s first space station. Assembled from crime proceeds.',
  desc: 'Fleet staging ground in Earth orbit. Pick a world on the star chart, refuel, and try not to look out of the windows for too long.',
  outlets: { outlet: 'Concourse Outlet', outlet_2: 'Sim Deck Outlet' },
  entryName: 'Docking ring',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 76, h: 56, biome: 'orbit', ground: T.WALL, age: 6, path: T.FLOOR });
    // space outside the windows
    B.rect(2, 46, 72, 8, T.PIT); B.rect(2, 2, 72, 4, T.PIT);
    // rooms
    B.rect(28, 20, 22, 12, T.FLOOR2);          // concourse (town)
    B.rect(4, 14, 18, 26, T.FLOOR3);           // hangar bay
    B.rect(56, 16, 16, 20, T.FLOOR);           // command deck
    B.rect(26, 8, 26, 8, T.FLOOR);             // crew quarters
    B.rect(24, 36, 30, 8, T.GRASS);            // observation deck (glowing deck)
    // corridors
    B.road([[22, 26], [28, 26]], 3, { jit: 0, type: T.FLOOR }); B.road([[50, 26], [56, 26]], 3, { jit: 0, type: T.FLOOR });
    B.road([[39, 16], [39, 20]], 3, { jit: 0, type: T.FLOOR }); B.road([[39, 32], [39, 36]], 3, { jit: 0, type: T.FLOOR });
    B.road([[39, 44], [39, 48]], 3, { jit: 0, type: T.FLOOR });
    B.rect(36, 45, 7, 2, T.BRIDGE);            // gangway over the void
    B.rect(30, 48, 18, 6, T.FLOOR);            // docking ring
    // sim deck (an arena with no boss: the training simulator)
    B.arena(64, 46, 6, 'n', { floor: T.FLOOR3, shape: 'square' });
    B.road([[64, 36], [64, 38]], 3, { jit: 0, type: T.FLOOR });
    // anchors
    B.anchor('default', 39, 51, { find: false }); B.anchor('exit', 35, 50, { find: false }); B.anchor('outlet', 44, 50, { find: false });
    B.anchor('town', 39, 26, { find: false }); B.anchor('shop', 32, 23, { find: false });
    standardNPCs(B, 39, 26, [[-8, -3], [8, -3], [-6, 3], [6, 3], [-12, -14], [14, -14]]);
    B.anchor('crime_1', 46, 23); B.anchor('crime_2', 10, 20); B.anchor('crime_3', 64, 20); B.anchor('crime_4', 30, 40); B.anchor('crime_5', 48, 40); B.anchor('crime_6', 16, 34);
    B.anchor('camp_1', 8, 30); B.anchor('camp_2', 60, 30); B.anchor('camp_3', 30, 10); B.anchor('camp_4', 48, 10);
    B.anchor('outlet_2', 60, 38);
    B.reachFix();
    for (const [x, y] of [[9, 22], [16, 32]]) B.place('rocket', x, y, { h: 150, color: '#e8ecf0', accent: '#2ec4b6', label: 'APOLOGY' });
    for (const [x, y] of [[30, 22], [48, 22], [30, 30], [48, 30], [58, 18], [70, 18], [26, 38], [52, 38]]) B.place('lamp', x, y, { kind: 'pylon' }, false);
    B.place('statue', 39, 22, { color: '#d8dce4', hugh: true });
    for (const [x, y] of [[60, 24], [66, 24], [62, 32]]) scene.spawnProp('lair_decor', wc(x), wc(y), { kind: 'console', solid: 3 });
    scene.spawnProp('lair_decor', wc(66), wc(30), { kind: 'holotable', solid: 3 });
    for (const [x, y] of [[28, 10], [34, 10], [44, 10], [50, 10]]) scene.spawnProp('lair_decor', wc(x), wc(y), { kind: 'plant' });
    B.scatter('crate', 10, { solid: false, on: [T.FLOOR3] }); B.place('stall', 34, 30, {}, false); B.place('stall', 44, 30, {}, false);
    B.finish({ roamers: 0, critters: [['robopigeon', 5, scene.anchors.town]] });
  },
};

// ---------------- Verdigris: jungle world ----------------
R.regions.planet_verdigris = {
  id: 'planet_verdigris', name: 'Verdigris', age: 6, biome: 'verdigris', ambient: 'spores',
  tagline: 'Everything here is either glowing or hungry. Often both.',
  desc: 'An overgrown jungle world. The colony beachhead is holding; a Swarm brood nest pulses in the northern grove.',
  outlets: { outlet: 'Beachhead Outlet', outlet_2: 'Grove Trail Outlet' }, entryName: 'Drop zone',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 104, h: 104, biome: 'verdigris', ground: T.GRASS, age: 6, path: T.FLOOR });
    B.noisePaint(T.FLOOR, .07, .58, 1, { seed: 1 }); B.noisePaint(T.DIRT, .08, .68, 1, { seed: 2 });
    B.border(4, T.WALL, 5);
    // jungle masses and glowing pools
    for (let k = 0; k < 22; k++) { const x = 10 + rng() * 84, y = 10 + rng() * 78; if (Math.hypot(x - 52, y - 84) < 16 || Math.hypot(x - 52, y - 16) < 14) continue; B.altWalls(x, y, 3 + rng() * 4, .4, k % 5 === 0 ? 2 : 1); }
    B.noisePaint(T.WATER, .09, .72, 1, { seed: 6, only: [T.GRASS, T.FLOOR, T.DIRT] });
    B.river([[0, 50], [30, 56], [60, 44], [104, 52]], 3);
    // trails
    B.road([[52, 98], [52, 80]], 3, { jit: 0 }); B.road([[52, 76], [48, 56], [52, 30]], 2); B.road([[52, 76], [24, 66], [16, 40]], 2); B.road([[52, 76], [82, 70], [88, 40]], 2); B.road([[16, 40], [40, 24], [52, 30]], 2); B.road([[88, 40], [66, 26]], 2);
    // colony beachhead
    B.disc(52, 84, 11, T.GRASS, [T.WALL, T.WATER]);
    B.rect(42, 80, 21, 9, T.FLOOR2);
    B.town(52, 84, { streets: 1, span: 10, types: ['dome', 'prefab'], road: T.FLOOR2, skip: 0 });
    B.arena(52, 16, 8, 's', { bossId: 'nest_verdigris', floor: T.FLOOR3 });
    B.camp(1, 20, 64, { diff: 2 }); B.camp(2, 86, 72, { diff: 2 }); B.camp(3, 18, 30, { diff: 3 }); B.camp(4, 86, 36, { diff: 3 });
    B.anchor('default', 52, 96, { r: 2 }); B.anchor('exit', 47, 97); B.anchor('outlet', 58, 94);
    B.anchor('town', 52, 86, { r: 1 }); B.anchor('shop', 46, 86);
    standardNPCs(B, 52, 86, [[-8, 1], [8, 1], [-4, 5], [4, 5], [-10, -4], [10, -4]]);
    B.anchor('crime_1', 58, 82); B.anchor('crime_2', 34, 58); B.anchor('crime_3', 72, 56); B.anchor('crime_4', 30, 40); B.anchor('crime_5', 74, 24); B.anchor('crime_6', 90, 56);
    B.anchor('outlet_2', 46, 32);
    B.secretNear(10, 20, 8); B.secretNear(94, 90, 8); B.secretNear(30, 80, 8);
    B.reachFix();
    for (const [x, y] of [[44, 90], [60, 90], [46, 78], [58, 78]]) B.place('lamp', x, y, { kind: 'flood' }, false);
    B.place('rocket', 64, 92, { h: 150, color: '#e8ecf0', accent: '#2ec4b6', label: 'APOLOGY' });
    B.forest(['fungus', 'frond', 'fungus', 'frond'], 210, { density: () => .55 });
    B.scatter('alien_flora', 90, { solid: false }); B.scatter('bush', 60, { solid: false }); B.scatter('rock', 25, {});
    B.scatter('crate', 8, { solid: false, area: { x: 52, y: 84, r: 10 }, opts: { look: ['supply', '#d0d4dc'] } });
    B.scatter('crate', 10, { solid: false, opts: { look: ['egg', '#8a3a8a'] } });
    nodesIn(B, 'xenite', 14); nodesIn(B, 'timber', 4); nodesIn(B, 'silicon', 3);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 10, critters: [['glorp', 14], ['glorp', 4, scene.anchors.town]] });
  },
};

// ---------------- Cinder: lava world ----------------
R.regions.planet_cinder = {
  id: 'planet_cinder', name: 'Cinder', age: 6, biome: 'cinder', ambient: 'embers', darkness: .15,
  tagline: 'The floor is lava. That is not a game here.',
  desc: 'A volcanic mining world laced with lava rivers. A colony foundry clings to a basalt shelf; the Swarm nests in the caldera.',
  outlets: { outlet: 'Foundry Outlet', outlet_2: 'Caldera Rim Outlet' }, entryName: 'Drop zone',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 104, h: 104, biome: 'cinder', ground: T.GRASS, age: 6, path: T.FLOOR });
    B.noisePaint(T.FLOOR, .07, .55, 1, { seed: 1 }); B.noisePaint(T.DIRT, .08, .64, 1, { seed: 2 });
    B.border(4, T.WALL, 5, false);
    for (let k = 0; k < 14; k++) { const x = 10 + rng() * 84, y = 10 + rng() * 78; if (Math.hypot(x - 52, y - 84) < 16 || Math.hypot(x - 52, y - 16) < 14) continue; B.blob(x, y, 2 + rng() * 4, T.WALL, .4); }
    // lava
    B.river([[0, 30], [36, 40], [62, 34], [104, 44]], 4); B.river([[0, 66], [40, 62], [70, 72], [104, 64]], 3); B.river([[30, 0], [26, 30]], 3);
    B.blob(84, 88, 6, T.WATER, .3); B.blob(16, 86, 5, T.WATER, .3);
    B.road([[52, 98], [52, 76]], 3, { jit: 0 }); B.road([[52, 76], [50, 50], [52, 30]], 2, { bridge: T.BRIDGE }); B.road([[52, 70], [20, 60], [16, 34]], 2); B.road([[52, 70], [86, 58], [88, 24]], 2); B.road([[16, 34], [52, 30]], 2);
    B.disc(52, 84, 11, T.FLOOR, [T.WALL, T.WATER]);
    B.rect(42, 80, 21, 9, T.FLOOR2);
    B.town(52, 84, { streets: 1, span: 10, types: ['prefab', 'dome', 'prefab'], road: T.FLOOR2, skip: 0 });
    B.arena(52, 16, 8, 's', { bossId: 'nest_cinder', floor: T.DIRT });
    B.camp(1, 18, 48, { diff: 2 }); B.camp(2, 84, 50, { diff: 2 }); B.camp(3, 20, 20, { diff: 3 }); B.camp(4, 84, 20, { diff: 3 });
    B.anchor('default', 52, 96, { r: 2 }); B.anchor('exit', 47, 97); B.anchor('outlet', 58, 94);
    B.anchor('town', 52, 86, { r: 1 }); B.anchor('shop', 46, 86);
    standardNPCs(B, 52, 86, [[-8, 1], [8, 1], [-4, 5], [4, 5], [-10, -4], [10, -4]]);
    B.anchor('crime_1', 58, 82); B.anchor('crime_2', 30, 54); B.anchor('crime_3', 74, 52); B.anchor('crime_4', 30, 24); B.anchor('crime_5', 72, 22); B.anchor('crime_6', 90, 76);
    B.anchor('outlet_2', 46, 32);
    B.secretNear(8, 50, 8); B.secretNear(96, 90, 8); B.secretNear(10, 10, 8);
    B.reachFix();
    for (const [x, y] of [[44, 90], [60, 90], [46, 78], [58, 78]]) B.place('lamp', x, y, { kind: 'flood' }, false);
    B.place('derrick', 66, 80); B.place('derrick', 38, 80); B.place('smokestack', 64, 86, { h: 150 });
    B.forest(['spire', 'spire', 'crystal'], 120, { density: () => .5 });
    B.scatter('rock', 50, { opts: (r) => ({ big: r() < .4 }) }); B.scatter('bones', 6, { solid: false, opts: { big: true } });
    B.scatter('crate', 10, { solid: false, opts: { look: ['egg', '#8a3a8a'] } });
    nodesIn(B, 'xenite', 13); nodesIn(B, 'iron', 4); nodesIn(B, 'coal', 4);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 10, critters: [['newt', 16]] });
  },
};

// ---------------- The Hive: Swarm homeworld ----------------
R.regions.planet_hive = {
  id: 'planet_hive', name: 'The Hive', age: 6, biome: 'hive', ambient: 'hive', darkness: .35,
  tagline: 'It is warm, damp, and thinks it is in charge.',
  desc: 'The Swarm homeworld: organic tunnels, acid pools and chasms. Somewhere in the north the Overmind waits, composing threats.',
  outlets: { outlet: 'Forward Base Outlet', outlet_2: 'Throat Tunnel Outlet' }, entryName: 'Forward base',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 100, h: 100, biome: 'hive', ground: T.WALL, age: 6, path: T.GRASS });
    // caverns joined by winding tunnels
    const caves = [[50, 86, 10], [50, 16, 12], [20, 70, 6], [80, 70, 6], [18, 40, 7], [82, 40, 7], [50, 54, 8], [30, 22, 5], [72, 22, 5]];
    for (const [x, y, r] of caves) B.blob(x, y, r, T.GRASS, .3);
    const links = [[0, 6], [6, 1], [0, 2], [0, 3], [2, 4], [3, 5], [4, 7], [5, 8], [7, 1], [8, 1], [6, 4], [6, 5]];
    for (const [a, b] of links) { const [x0, y0] = caves[a], [x1, y1] = caves[b]; B.road([[x0, y0], [(x0 + x1) / 2 + (rng() - .5) * 12, (y0 + y1) / 2 + (rng() - .5) * 12], [x1, y1]], 3 + (rng() < .4 ? 1 : 0), { type: T.ROAD, jit: .2, carve: true }); }
    // variety on the floor; acid pools and chasms inside caverns
    for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) { const t = B.get(x, y); if (t === T.GRASS && fbm(x * .1, y * .1, 9) > .6) B.set(x, y, T.FLOOR); }
    for (const [x, y, r] of [[20, 40, 3], [82, 40, 3], [50, 56, 3]]) B.blob(x + 2, y + 1, r, T.WATER, .3, [T.GRASS, T.FLOOR]);
    for (const [x, y, r] of [[22, 72, 2.5], [80, 72, 2.5]]) B.blob(x, y, r, T.PIT, .3, [T.GRASS, T.FLOOR]);
    // forward base (town)
    B.rect(41, 84, 19, 8, T.FLOOR2);
    B.building('prefab', 46, 84) ; B.building('dome', 56, 84);
    B.arena(50, 16, 10, 's', { bossId: 'swarm_overmind', floor: T.FLOOR3 });
    B.camp(1, 20, 70, { diff: 2, ground: T.GRASS }); B.camp(2, 80, 70, { diff: 2, ground: T.GRASS }); B.camp(3, 18, 40, { diff: 3, ground: T.GRASS }); B.camp(4, 82, 40, { diff: 3, ground: T.GRASS });
    B.anchor('default', 50, 92, { r: 1 }); B.anchor('exit', 45, 91); B.anchor('outlet', 55, 91);
    B.anchor('town', 50, 87, { r: 1 }); B.anchor('shop', 44, 87);
    standardNPCs(B, 50, 87, [[-6, 0], [6, 0], [-3, 4], [3, 4], [-8, -4], [8, -4]]);
    B.anchor('crime_1', 50, 54); B.anchor('crime_2', 30, 22); B.anchor('crime_3', 72, 22); B.anchor('crime_4', 24, 66); B.anchor('crime_5', 76, 66); B.anchor('crime_6', 50, 48);
    B.anchor('outlet_2', 50, 34);
    B.secretNear(60, 54, 6); B.secretNear(14, 40, 6); B.secretNear(86, 40, 6);
    B.reachFix();
    for (const [x, y] of [[42, 90], [58, 90], [42, 85], [58, 85]]) B.place('lamp', x, y, { kind: 'flood' }, false);
    B.place('rocket', 60, 90, { h: 140, color: '#e8ecf0', accent: '#2ec4b6', label: 'APOLOGY' });
    B.forest(['stalk', 'crystal', 'stalk'], 90, { density: () => .5 });
    B.scatter('crate', 30, { solid: false, opts: { look: ['egg', '#8a3a8a'] } });
    B.scatter('bones', 8, { solid: false }); B.scatter('alien_flora', 40, { solid: false, opts: { color: '#b0ff60' } });
    nodesIn(B, 'xenite', 16);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 12, critters: [['mite', 18]] });
  },
};
