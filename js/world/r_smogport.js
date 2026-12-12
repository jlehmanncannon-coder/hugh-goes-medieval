// Age 3: Smogport — factories, docks, a rail yard, slums and a great deal of soot.
import { R } from '../core/registry.js';
import { T, wc } from './util.js';
import { Builder } from './builder.js';
import { decorTown, nodesIn, standardNPCs } from './common.js';

R.regions.smogport = {
  id: 'smogport', name: 'Smogport', age: 3, biome: 'smog', ambient: 'soot',
  tagline: 'The air is 40% air. The rest is opportunity.',
  desc: 'A harbour city that runs on coal and complaints. Factories, rail yards, docks, and a runaway locomotive that answers only to its matron.',
  outlets: { outlet: 'Commons Outlet', outlet_2: 'Roundhouse Outlet' },
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 120, h: 112, biome: 'smog', ground: T.FLOOR, age: 3, path: T.FLOOR });
    B.noisePaint(T.DIRT, .08, .6, 1, { seed: 1 }); B.noisePaint(T.GRASS, .07, .68, 1, { seed: 2 });
    B.border(4, T.WALL, 3);
    B.altWalls(14, 14, 8, .3, 2); B.altWalls(110, 70, 6, .3, 2);
    // harbour
    B.rect(4, 94, 112, 14, T.WATER); B.noisePaint(T.WATER, .08, .7, 1, { seed: 4, only: [T.FLOOR, T.DIRT] });
    for (let y = 0; y < 90; y++) for (let x = 0; x < 120; x++) if (B.get(x, y) === T.WATER) B.set(x, y, T.DIRT);
    B.river([[58, 0], [56, 40], [62, 70], [60, 96]], 4);
    // piers
    for (const x of [20, 36, 84, 100]) B.rect(x, 90, 4, 12, T.FLOOR2);
    B.rect(10, 88, 100, 3, T.FLOOR2, [T.FLOOR, T.DIRT, T.GRASS, T.WATER]);
    // rail yard
    for (const y of [40, 46, 52, 58]) B.rect(72, y, 44, 2, T.FLOOR3, [T.FLOOR, T.DIRT, T.GRASS]);
    // roads
    B.road([[50, 88], [50, 62], [60, 60]], 3); B.road([[60, 60], [94, 60], [96, 30]], 3);
    B.road([[50, 62], [24, 62], [20, 80]], 2); B.road([[56, 40], [36, 30], [30, 30]], 2);
    B.road([[60, 60], [64, 24], [74, 20]], 2); B.road([[94, 60], [96, 80], [80, 82]], 2);
    // districts
    B.town(30, 58, { streets: 3, span: 12, spacing: 7, types: ['rowhouse', 'rowhouse', 'pub'], road: T.ROAD, skip: .1 });
    B.town(48, 74, { streets: 2, span: 8, spacing: 7, types: ['rowhouse', 'pub', 'warehouse'], road: T.ROAD, plaza: 3, plazaTile: T.FLOOR2, skip: .1 });
    for (const [x, y] of [[36, 28], [76, 32], [44, 20]]) B.building('factory', x, y);
    for (const [x, y] of [[84, 82], [100, 84], [70, 84]]) B.building('warehouse', x, y);
    B.arena(98, 18, 9, 'w', { bossId: 'iron_matron', floor: T.FLOOR3 });
    B.camp(1, 26, 36, { diff: 1 }); B.camp(2, 84, 72, { diff: 1 }); B.camp(3, 64, 32, { diff: 2 }); B.camp(4, 14, 80, { diff: 2 });
    B.anchor('default', 50, 84, { r: 2 }); B.anchor('exit', 45, 86); B.anchor('outlet', 56, 82);
    B.anchor('town', 50, 74, { r: 2 }); B.anchor('shop', 46, 73);
    standardNPCs(B, 48, 74, [[-6, 2], [6, 2], [-8, -5], [8, -5], [-3, 8], [4, 8]]);
    B.anchor('crime_1', 54, 72); B.anchor('crime_2', 88, 49); B.anchor('crime_3', 30, 68); B.anchor('crime_4', 36, 92); B.anchor('crime_5', 76, 26); B.anchor('crime_6', 92, 88);
    B.anchor('outlet_2', 80, 22);
    B.secretNear(14, 22, 8); B.secretNear(110, 64, 8); B.secretNear(6, 50, 10);
    B.reachFix();
    decorTown(B, 48, 74, { lamp: true, stalls: 2, ys: [70, 77], span: 8, statue: { color: '#8a8478' } });
    decorTown(B, 30, 58, { lamp: true, ys: [51, 58, 65], span: 12 });
    for (const [x, y, k] of [[82, 41, 'loco'], [92, 41, 'box'], [100, 41, 'coal'], [86, 53, 'tank'], [96, 53, 'box'], [78, 59, 'coal'], [104, 47, 'box']]) B.place('traincar', x, y, { kind: k }, false);
    for (const [x, y] of [[22, 92], [86, 92], [38, 92]]) B.place('crane', x, y);
    B.scatter('container', 5, { solid: false, area: { x: 80, y: 86, r: 14 } });
    for (const [x, y] of [[14, 40], [66, 44], [26, 22]]) B.place('smokestack', x, y, { h: 180 + ((rng() * 80) | 0) });
    B.scatter('boat', 6, { on: [T.WATER], solid: false, opts: { kind: 'tug' }, density: (x, y) => y > 94 ? 1 : 0 });
    B.forest(['sooty', 'dead'], 90, { density: () => .35 });
    B.scatter('rock', 25, {}); B.scatter('bush', 30, { solid: false });
    B.scatter('crate', 14, { solid: false, area: { x: 70, y: 84, r: 24 } }); B.scatter('barrel', 10, { solid: false });
    nodesIn(B, 'coal', 13, { density: (x, y) => (x > 66 && y < 66) || y < 34 ? 1 : .15 }); nodesIn(B, 'iron', 4); nodesIn(B, 'saltpeter', 3);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 9, critters: [['pigeon', 12, scene.anchors.town], ['rat', 12, { x: wc(30), y: wc(60) }], ['crow', 5, { x: wc(80), y: wc(50) }], ['rat', 6, { x: wc(80), y: wc(86) }]], camp: { banner: '#3a3440' } });
  },
};
