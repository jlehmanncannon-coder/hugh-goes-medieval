// Age 5: Launchpad — desert test range, mesas, hangars, gantries, Mission Town.
import { R } from '../core/registry.js';
import { T, wc } from './util.js';
import { Builder } from './builder.js';
import { decorTown, nodesIn, standardNPCs } from './common.js';

R.regions.launchpad = {
  id: 'launchpad', name: 'Launchpad Flats', age: 5, biome: 'launch', ambient: 'dust',
  tagline: 'Rockets go up. Budgets go up faster.',
  desc: 'A desert test range of hangars, gantries and craters, run from a motel-and-bunker town. Your rival tycoon has parked his mech on Pad One.',
  outlets: { outlet: 'Mission Town Outlet', outlet_2: 'Pad One Outlet' },
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 120, h: 120, biome: 'launch', ground: T.GRASS, age: 5, path: T.FLOOR });
    B.noisePaint(T.FLOOR, .07, .58, 1, { seed: 1 }); B.noisePaint(T.DIRT, .06, .66, 1, { seed: 2 });
    B.border(4, T.WALL, 5, false);
    for (const [x, y, r] of [[24, 24, 8], [100, 22, 7], [16, 64, 6], [104, 98, 8], [86, 64, 5], [40, 104, 5]]) B.blob(x, y, r, T.WALL, .35);
    B.blob(70, 98, 4, T.WATER, .3); // oasis
    // concrete roads
    B.road([[60, 116], [60, 84]], 3, { jit: 0 }); B.road([[60, 84], [60, 36]], 3, { jit: 0 });
    B.road([[24, 72], [96, 72]], 3, { jit: 0 }); B.road([[34, 48], [96, 48]], 3, { jit: 0 }); B.road([[34, 48], [34, 88], [20, 92]], 2, { jit: 0 });
    B.road([[96, 48], [96, 84]], 2, { jit: 0 });
    // Mission Town
    B.town(60, 80, { streets: 2, span: 14, spacing: 8, types: ['motel', 'bunker', 'control', 'bunker'], road: T.ROAD, plaza: 3, plazaTile: T.FLOOR2, skip: .1 });
    // hangars & pads
    for (const [x, y] of [[44, 46], [76, 46]]) B.building('hangar', x, y);
    for (const [x, y] of [[86, 34], [96, 34], [86, 62], [100, 60]]) B.rect(x - 3, y - 3, 7, 7, T.FLOOR3);
    // test range craters
    B.rect(8, 82, 22, 24, T.DIRT, [T.GRASS, T.FLOOR]);
    // Pad One (boss)
    B.arena(60, 18, 9, 's', { bossId: 'rival_rocket', floor: T.FLOOR3 });
    B.camp(1, 26, 50, { diff: 1, ground: T.FLOOR }); B.camp(2, 96, 92, { diff: 2, ground: T.FLOOR }); B.camp(3, 18, 94, { diff: 2, ground: T.DIRT }); B.camp(4, 82, 26, { diff: 3, ground: T.FLOOR2 });
    B.anchor('default', 60, 110, { r: 2 }); B.anchor('exit', 65, 112); B.anchor('outlet', 55, 96);
    B.anchor('town', 60, 81, { r: 2 }); B.anchor('shop', 56, 79);
    standardNPCs(B, 60, 80, [[-7, 2], [7, 2], [-10, -5], [10, -5], [-4, 7], [5, 7]]);
    B.anchor('crime_1', 66, 82); B.anchor('crime_2', 44, 52); B.anchor('crime_3', 86, 62); B.anchor('crime_4', 20, 72); B.anchor('crime_5', 100, 48); B.anchor('crime_6', 76, 52);
    B.anchor('outlet_2', 66, 36);
    B.secretNear(24, 32, 6); B.secretNear(104, 92, 8); B.secretNear(16, 58, 6);
    B.reachFix();
    decorTown(B, 60, 80, { lamp: true, lampOpts: { kind: 'flood' }, ys: [76, 84], span: 13, stalls: 2, statue: { color: '#c8c4bc', hugh: true } });
    for (const [x, y, c] of [[86, 34, '#f0f0f0'], [96, 34, '#e8e0d0'], [100, 60, '#f0f0f0']]) { B.place('rocket', x, y, { color: c, accent: rng() < .5 ? '#e0364c' : '#3a6ac0', h: 170 + ((rng() * 60) | 0), label: rng() < .5 ? 'HU-9' : 'POLITE-1' }); B.place('gantry', x + 3, y - 1, { h: 220 }); }
    for (const [x, y] of [[50, 30], [70, 30], [48, 10], [72, 10]]) B.place('gantry', x, y, { h: 240 });
    for (const [x, y] of [[104, 76], [16, 40], [70, 60]]) B.place('radar', x, y);
    B.scatter('crater', 9, { solid: false, area: { x: 19, y: 94, r: 11 }, opts: { color: '#a06a40' } });
    B.scatter('crater', 5, { solid: false });
    B.forest(['cactus', 'cactus', 'joshua'], 110, { density: (x, y) => .4 });
    B.forest(['palm'], 6, { area: { x: 70, y: 98, r: 7 } });
    B.scatter('rock', 40, { opts: (r) => ({ big: r() < .4 }) }); B.scatter('bones', 8, { solid: false });
    B.scatter('crate', 14, { solid: false, area: { x: 60, y: 50, r: 22 } }); B.scatter('container', 4, { solid: false, area: { x: 60, y: 60, r: 20 } });
    for (let k = 0; k < 4; k++) B.place('car', 52 + k * 5, 87, { kind: rng() < .3 ? 'van' : 'car', color: ['#f0f0f0', '#e0a020', '#3a7ac0', '#8a8e98'][k] }, false);
    nodesIn(B, 'silicon', 13, { density: (x, y) => B.get(x, y) === T.GRASS ? 1 : .2 }); nodesIn(B, 'oil', 4); nodesIn(B, 'iron', 3);
    B.scatter('chest', 3, { opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 9, critters: [['lizard', 14], ['robopigeon', 8, scene.anchors.town], ['crow', 6, { x: wc(20), y: wc(94) }]], camp: { banner: '#e0a020' } });
  },
};
