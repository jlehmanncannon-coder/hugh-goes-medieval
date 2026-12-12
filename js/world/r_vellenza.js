// Age 2: Vellenza — canals, piazzas, inventors' workshops, vineyards, a lagoon.
import { R } from '../core/registry.js';
import { T, wc } from './util.js';
import { Builder } from './builder.js';
import { decorTown, nodesIn, standardNPCs } from './common.js';

R.regions.vellenza = {
  id: 'vellenza', name: 'Vellenza', age: 2, biome: 'vellenza', ambient: 'petals',
  tagline: 'Where every genius has a patron and a fire extinguisher.',
  desc: 'Canal city of inventors and duellists. Piazzas, workshops full of almost-working machines, and vineyards that produce wine and saltpeter in equal measure.',
  outlets: { outlet: 'Piazza Outlet', outlet_2: 'Testing Grounds Outlet' },
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 112, h: 112, biome: 'vellenza', ground: T.GRASS, age: 2, path: T.FLOOR });
    B.noisePaint(T.DIRT, .07, .62, 1, { seed: 1 });
    B.noisePaint(T.FLOOR, .08, .66, 1, { seed: 2 });
    B.border(4, T.WALL, 3);
    // limestone cliffs in the north with saltpeter caves
    B.altStroke([[8, 10], [30, 14], [52, 8]], 6, 2); B.altWalls(20, 30, 5, .3, 2);
    // lagoon & beach to the south
    B.rect(4, 100, 104, 8, T.WATER); B.noisePaint(T.WATER, .1, .55, 1, { seed: 5, only: [T.GRASS, T.FLOOR, T.DIRT] });
    for (let y = 0; y < 112; y++) for (let x = 0; x < 112; x++) if (y > 92 && B.get(x, y) !== T.WATER && B.get(x, y) !== T.WALL) B.set(x, y, T.FLOOR);
    for (let y = 0; y < 92; y++) for (let x = 0; x < 112; x++) if (B.get(x, y) === T.WATER) B.set(x, y, T.GRASS);
    // the canal grid
    B.river([[4, 40], [108, 40]], 3, T.WATER, 0); B.river([[4, 72], [108, 72]], 3, T.WATER, 0);
    B.river([[40, 18], [40, 104]], 3, T.WATER, 0); B.river([[78, 30], [78, 104]], 3, T.WATER, 0);
    // streets (they bridge the canals)
    B.road([[58, 108], [58, 92], [58, 60]], 3, { jit: 0 });
    B.road([[16, 56], [100, 56]], 2, { jit: 0 });
    B.road([[58, 60], [58, 28], [84, 24]], 2, { jit: .05 });
    B.road([[16, 86], [100, 86]], 2, { jit: 0 });
    B.road([[24, 56], [22, 34]], 2); B.road([[92, 56], [96, 86]], 2);
    // piazza + city blocks
    B.rect(48, 46, 21, 13, T.FLOOR2);
    B.town(58, 52, { streets: 2, span: 16, spacing: 9, types: ['villa', 'villa', 'palazzo', 'workshop'], road: T.ROAD, skip: .1 });
    B.town(90, 64, { streets: 2, span: 9, spacing: 8, types: ['workshop', 'workshop', 'villa'], road: T.ROAD, skip: .1 });
    B.town(22, 64, { streets: 2, span: 9, spacing: 8, types: ['villa', 'palazzo'], road: T.ROAD, skip: .15 });
    // vineyards
    for (const [x, y, w, h] of [[8, 76, 26, 8], [44, 76, 30, 7], [84, 90, 18, 6]]) B.rect(x, y, w, h, T.FLOOR3, [T.GRASS, T.FLOOR, T.DIRT]);
    // boss: the Grand Testing Piazza
    B.arena(88, 14, 8, 's', { bossId: 'maestro_volo', floor: T.FLOOR2, shape: 'square' });
    B.camp(1, 20, 46, { diff: 1 }); B.camp(2, 62, 94, { diff: 1 }); B.camp(3, 96, 80, { diff: 2 }); B.camp(4, 66, 30, { diff: 3 });
    B.anchor('default', 58, 98, { r: 2 }); B.anchor('exit', 63, 99); B.anchor('outlet', 53, 88);
    B.anchor('town', 58, 53, { r: 2 }); B.anchor('shop', 52, 50);
    standardNPCs(B, 58, 52, [[-8, 1], [8, 1], [-5, -4], [6, -4], [-12, 6], [12, 6]]);
    B.anchor('crime_1', 64, 50); B.anchor('crime_2', 30, 84); B.anchor('crime_3', 90, 60); B.anchor('crime_4', 18, 80); B.anchor('crime_5', 44, 36); B.anchor('crime_6', 80, 28);
    B.anchor('outlet_2', 82, 32);
    B.secretNear(30, 18, 8); B.secretNear(20, 34, 6); B.secretNear(104, 50, 10);
    B.reachFix();
    B.building('campanile', 58, 46, { force: false }) || B.building('campanile', 66, 46);
    decorTown(B, 58, 52, { fountain: true, statue: { color: '#e8dcc4' }, stalls: 5, lamp: true, ys: [48, 57], span: 15, banners: ['#a03a6a'] });
    for (let k = 0; k < 6; k++) B.place('lamp', 30 + k * 10, 41, {}, false);
    B.scatter('boat', 7, { on: [T.WATER], solid: false, opts: { kind: 'gondola' }, density: (x, y) => y < 92 ? 1 : .2 });
    B.forest(['cypress', 'cypress', 'olive'], 150, { density: (x, y) => (y < 36 || y > 80) ? .5 : .15 });
    B.scatter('bush', 70, { solid: false }); B.scatter('flowers', 70, { solid: false, on: [T.GRASS], opts: (r) => ({ color: ['#ff7aa0', '#ffe070', '#c080ff'][(r() * 3) | 0] }) });
    B.scatter('rock', 25, { opts: (r) => ({ big: r() < .3 }) });
    B.scatter('crate', 12, { solid: false, area: { x: 90, y: 64, r: 12 } });
    nodesIn(B, 'saltpeter', 12, { density: (x, y) => y < 36 ? 1 : .1 }); nodesIn(B, 'iron', 4); nodesIn(B, 'timber', 3);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 8, critters: [['pigeon', 10, scene.anchors.town], ['goose', 4, { x: wc(30), y: wc(95) }], ['crow', 4, { x: wc(20), y: wc(80) }], ['chicken', 4, { x: wc(90), y: wc(64) }]], camp: { banner: '#2a6a8a' } });
  },
};
