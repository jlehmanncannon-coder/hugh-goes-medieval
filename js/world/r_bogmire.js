// Age 0: Bogmire — swamp, muddy village, a dragon-scorched hill with Gristlemaw's roost.
import { R } from '../core/registry.js';
import { T } from './util.js';
import { Builder } from './builder.js';
import { decorTown, nodesIn, standardNPCs } from './common.js';

R.regions.bogmire = {
  id: 'bogmire', name: 'Bogmire', age: 0, biome: 'bog', music: 'bogmire', ambient: 'fireflies',
  tagline: 'A swamp with ambitions of being a kingdom.',
  desc: 'Mud, peasants, a village called Muckle Bottom, and a scorched hill where a grumpy old dragon naps on a pile of tax money.',
  build(scene, rng) {
    const B = new Builder(scene, rng, { w: 112, h: 112, biome: 'bog', ground: T.GRASS, age: 0, path: T.DIRT });
    // terrain: mud and moss patches, swamp pools in the west, rock rim
    B.noisePaint(T.DIRT, .07, .58, 1, { seed: 1 });
    B.noisePaint(T.FLOOR, .09, .62, 1, { seed: 2 });
    for (let y = 8; y < 100; y++) for (let x = 6; x < 46; x++) { const v = (Math.sin(x * .21 + y * .13) + Math.cos(y * .17 - x * .07)) * .25 + .5; if (v > .78 && rng() < .97) B.set(x, y, T.WATER); }
    B.noisePaint(T.WATER, .11, .70, 1, { seed: 3, only: [T.GRASS, T.FLOOR, T.DIRT] });
    B.border(3, T.WALL, 4);
    B.river([[64, 0], [56, 30], [44, 52], [30, 74], [22, 112]], 4);
    B.disc(64, 76, 17, T.GRASS, [T.WATER]);
    // dragon hill: scorched earth + rim of rocks
    B.blob(88, 22, 17, T.FLOOR3, .25);
    B.blob(88, 22, 21, T.WALL, .18, [T.GRASS, T.FLOOR, T.DIRT]);
    // a ridge splitting farm country from the hill, with a cracked-wall shortcut
    B.river([[70, 46], [86, 44], [108, 47]], 3, T.WALL, .05);
    // roads
    B.road([[62, 110], [62, 92], [64, 80]], 3);                    // south gate road to the village
    B.road([[64, 72], [62, 56], [70, 44], [84, 38], [88, 32]], 2);  // village -> dragon hill
    B.road([[50, 76], [36, 70], [22, 50]], 2);                      // village -> goblin swamp (bridge)
    B.road([[62, 56], [44, 40], [28, 18]], 2);                      // to wolf den
    B.road([[78, 76], [94, 70], [96, 88]], 2);                      // to bandits & farm
    B.road([[62, 92], [42, 90]], 2);                                // to the chapel
    // town: Muckle Bottom
    B.town(64, 76, { streets: 3, span: 13, spacing: 7, types: ['hut', 'hut', 'stilt_hut', 'hut', 'longhouse'], plaza: 4, plazaTile: T.FLOOR2, road: T.ROAD, skip: .15 });
    B.building('tavern0', 54, 80, { force: false }) || B.building('tavern0', 74, 80);
    B.building('chapel', 40, 88);
    // boss arena on the hilltop
    B.arena(88, 18, 8, 's', { bossId: 'gristlemaw', floor: T.FLOOR3 });
    // camps
    B.camp(1, 96, 64, { diff: 1 }); B.camp(2, 22, 50, { diff: 1 }); B.camp(3, 26, 18, { diff: 2 }); B.camp(4, 66, 36, { diff: 3 });
    // anchors
    B.anchor('default', 62, 104, { r: 2 });
    B.anchor('exit', 67, 106); B.anchor('outlet', 58, 94);
    B.anchor('town', 64, 77, { r: 2 }); B.anchor('shop', 60, 75);
    standardNPCs(B, 64, 76);
    B.anchor('crime_1', 68, 79); B.anchor('crime_2', 60, 98); B.anchor('crime_3', 44, 91); B.anchor('crime_4', 94, 90); B.anchor('crime_5', 46, 56); B.anchor('crime_6', 78, 40);
    B.anchor('outlet_2', 82, 34);
    // farm east of the bandits: fenced paddock
    B.rect(86, 84, 16, 10, T.DIRT, [T.GRASS, T.FLOOR]);
    // secrets
    B.secretNear(30, 14, 8); B.secretNear(100, 98, 10); B.secretNear(10, 60, 12);
    B.reachFix();
    // shortcut through the ridge
    B.shortcut(98, 38, 52);
    // decoration
    decorTown(B, 64, 76, { lamp: true, stalls: 3, well: true, banners: ['#7a9a3a'] });
    B.fence(Array.from({ length: 14 }, (_, k) => [87 + k, 83]).concat(Array.from({ length: 14 }, (_, k) => [87 + k, 94])), 'wattle');
    B.put('haystack', 90, 87); B.put('haystack', 97, 91); B.put('scarecrow', 94, 87, {}, false);
    B.scatter('reeds', 70, { on: [T.GRASS, T.FLOOR, T.DIRT], solid: false, density: (x, y) => nearWater(B, x, y) ? .9 : 0 });
    B.scatter('lilypad', 40, { on: [T.WATER], solid: false });
    B.forest(['willow', 'willow', 'dead', 'oak'], 170, { density: (x, y) => .25 + (x < 50 ? .3 : 0) + (B.get(x, y) === T.FLOOR ? .3 : 0) });
    B.forest(['oak', 'pine', 'oak'], 120, { density: (x, y) => (x > 70 && y > 50 ? .55 : .12) });
    B.forest(['burnt', 'dead'], 26, { area: { x: 88, y: 30, r: 16 }, on: [T.FLOOR3] });
    B.scatter('bones', 10, { area: { x: 88, y: 22, r: 14 }, solid: false, opts: (rng) => ({ big: rng() < .3 }) });
    B.scatter('rock', 60, { opts: (rng) => ({ big: rng() < .25 }) });
    B.scatter('bush', 90, { solid: false });
    B.scatter('mushroom', 30, { solid: false, on: [T.FLOOR, T.GRASS], opts: (rng) => ({ color: rng() < .5 ? '#e0364c' : '#d0a040' }) });
    B.scatter('crate', 8, { area: { x: 64, y: 76, r: 14 }, solid: false });
    nodesIn(B, 'timber', 12);
    B.scatter('chest', 3, { opts: (rng, x, y) => ({ id: `c${x}_${y}` }), area: { x: 56, y: 60, r: 40 } });
    B.finish({ roamers: 8, critters: [['chicken', 7, scene.anchors.town], ['goose', 3, scene.anchors.town], ['sheep', 6, { x: 94 * 40, y: 89 * 40 }], ['crow', 6, scene.anchors.boss_gate], ['frog', 8, { x: 30 * 40, y: 60 * 40 }]], camp: { banner: '#5a3a22' } });
  },
};
function nearWater(B, x, y) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (B.get(x + dx, y + dy) === T.WATER) return true; return false; }
