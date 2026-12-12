// Age 1: Castlereach — a walled market town, farmland, a river with stone bridges, the Baron's castle.
import { R } from '../core/registry.js';
import { T, wc } from './util.js';
import { Builder } from './builder.js';
import { decorTown, nodesIn, standardNPCs } from './common.js';

R.regions.castlereach = {
  id: 'castlereach', name: 'Castlereach', age: 1, biome: 'castle', ambient: 'leaves',
  tagline: 'Feudalism: a pyramid scheme with moats.',
  desc: 'A walled market town, tidy farms, a river with toll bridges, and Baron Bastion\'s castle up the hill. The Baron taxes breathing.',
  outlets: { outlet: 'Market Gate Outlet', outlet_2: 'Castle Road Outlet' },
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 120, h: 120, biome: 'castle', ground: T.GRASS, age: 1, path: T.DIRT });
    B.noisePaint(T.FLOOR, .06, .6, 1, { seed: 1 });
    B.noisePaint(T.DIRT, .09, .7, 1, { seed: 2 });
    B.border(4, T.WALL, 4);
    // eastern rocky hills (iron country)
    for (const [x, y, r] of [[104, 30, 9], [110, 58, 7], [100, 80, 6], [16, 20, 7]]) B.altWalls(x, y, r, .35, 2);
    // river with a lake
    B.river([[38, 0], [40, 30], [46, 54], [44, 80], [52, 120]], 5);
    B.blob(28, 96, 7, T.WATER, .3);
    // roads (bridges appear automatically)
    B.road([[60, 118], [62, 100], [70, 86]], 3);                 // south road to the town's south gate
    B.road([[50, 72], [30, 66], [14, 60]], 2);                    // west gate -> crossbow outpost & chapel
    B.road([[90, 72], [104, 72], [104, 96]], 2);                  // east gate -> kennels
    B.road([[70, 56], [72, 44], [76, 32]], 3);                    // north gate -> castle
    B.road([[72, 44], [92, 40], [100, 42]], 2);                   // knights' camp
    B.road([[62, 100], [36, 104], [22, 84]], 2);                  // farm lane
    // the walled market town
    B.town(70, 72, { streets: 3, span: 15, spacing: 7, types: ['cottage', 'townhouse', 'townhouse', 'smithy', 'cottage', 'inn'], plaza: 5, plazaTile: T.FLOOR2, road: T.ROAD, skip: .08 });
    const gates = B.ring(52, 60, 88, 85);
    // the Baron's castle: courtyard arena with the keep behind it
    B.rect(56, 4, 34, 26, T.FLOOR, [T.GRASS, T.DIRT, T.WALL]);
    B.arena(73, 19, 8, 's', { bossId: 'baron_bastion', floor: T.FLOOR2, shape: 'square' });
    // farmland
    for (const [x, y, w, h] of [[14, 102, 12, 8], [30, 108, 10, 6], [86, 100, 12, 9], [100, 104, 9, 7]]) B.rect(x, y, w, h, T.FLOOR3, [T.GRASS, T.FLOOR, T.DIRT]);
    // camps
    B.camp(1, 22, 42, { diff: 1 }); B.camp(2, 96, 44, { diff: 2 }); B.camp(3, 104, 94, { diff: 2 }); B.camp(4, 100, 18, { diff: 3 });
    // anchors
    B.anchor('default', 60, 112, { r: 2 }); B.anchor('exit', 65, 114); B.anchor('outlet', 66, 92);
    B.anchor('town', 70, 73, { r: 2 }); B.anchor('shop', 65, 71);
    standardNPCs(B, 70, 72);
    B.anchor('crime_1', 75, 75); B.anchor('crime_2', 60, 102); B.anchor('crime_3', 18, 62); B.anchor('crime_4', 34, 100); B.anchor('crime_5', 44, 54); B.anchor('crime_6', 82, 34);
    B.anchor('outlet_2', 70, 38);
    B.secretNear(16, 24, 10); B.secretNear(106, 60, 10); B.secretNear(8, 100, 12);
    B.reachFix();
    // set dressing: buildings outside the walls
    B.building('chapel', 16, 58); B.building('barn', 26, 100); B.building('cottage', 92, 98); B.building('cottage', 40, 100);
    B.building('keep', 73, 8, { force: true });
    B.place('windmill', 22, 110) || B.place('windmill', 34, 112);
    for (const g of gates) { if (g.side === 's' || g.side === 'n') scene.spawnProp('gatehouse', g.x * 40, g.y * 40, { w: g.w }); }
    decorTown(B, 70, 72, { lamp: true, stalls: 4, well: true, banners: ['#3a5ac0', '#e0364c'], benches: 2 });
    for (const [x, y] of [[66, 27], [80, 27], [66, 34], [80, 34]]) B.place('banner', x, y, { color: '#3a5ac0', emblem: '#ffc53d' }, false);
    B.place('lamp', 70, 30, { kind: 'brazier' }); B.place('lamp', 76, 30, { kind: 'brazier' });
    B.fence(Array.from({ length: 14 }, (_, k) => [13 + k, 101]), 'rail'); B.fence(Array.from({ length: 13 }, (_, k) => [85 + k, 99]), 'rail');
    B.put('haystack', 18, 100); B.put('haystack', 90, 110); B.put('scarecrow', 20, 105, {}, false); B.put('scarecrow', 92, 104, {}, false);
    B.scatter('signpost', 3, { solid: false, area: { x: 62, y: 96, r: 10 }, opts: { text: 'MARKET →' } });
    B.forest(['oak', 'oak', 'pine'], 230, { density: (x, y) => (x < 34 && y < 50) || (x > 92) ? .7 : .22 });
    B.scatter('rock', 40, { opts: (r) => ({ big: r() < .3 }) });
    B.scatter('bush', 110, { solid: false });
    B.scatter('flowers', 60, { solid: false, on: [T.GRASS, T.FLOOR], opts: (r) => ({ color: ['#ff7aa0', '#ffe060', '#c080ff', '#ffffff'][(r() * 4) | 0] }) });
    nodesIn(B, 'iron', 12, { density: (x, y) => x > 92 || (x < 26 && y < 32) ? 1 : .05 });
    nodesIn(B, 'timber', 5);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.scatter('boat', 2, { on: [T.WATER], solid: false, area: { x: 44, y: 60, r: 30 } });
    B.finish({ roamers: 8, critters: [['chicken', 6, scene.anchors.town], ['sheep', 10, { x: wc(92), y: wc(104) }], ['sheep', 6, { x: wc(20), y: wc(104) }], ['crow', 6, { x: wc(30), y: wc(106) }], ['goose', 3, { x: wc(30), y: wc(92) }]], camp: { banner: '#a03a3a' } });
  },
};
