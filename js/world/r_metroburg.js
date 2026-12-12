// Age 4: Metroburg — a street grid, a bank district, a park, alleys, rooftops over the alley drops.
import { R } from '../core/registry.js';
import { T, wc } from './util.js';
import { Builder } from './builder.js';
import { nodesIn } from './common.js';

const STREETS = [12, 32, 52, 72, 92], AVES = [12, 32, 52, 72, 92];
R.regions.metroburg = {
  id: 'metroburg', name: 'Metroburg', age: 4, biome: 'metro', ambient: 'steam',
  tagline: 'Built on rock and roll. Mostly the rock part.',
  desc: 'A city that never sleeps because of the traffic. Mob alleys, a marble bank district, a park with suspicious pigeons, rooftops linked by planks, and an army depot run by a general with a temper.',
  outlets: { outlet: 'Central Station Outlet', outlet_2: 'Depot Gate Outlet' },
  build(scene, rng) {
    const W = 116, H = 116;
    const B = new Builder(scene, rng, { w: W, h: H, biome: 'metro', ground: T.FLOOR, age: 4, path: T.FLOOR });
    B.border(3, T.WALL, 2);
    // river on the east edge
    B.river([[106, 0], [104, 60], [108, 116]], 5, T.WATER, .05);
    // the grid
    for (const y of STREETS) B.road([[3, y + 1], [W - 3, y + 1]], 3, { jit: 0 });
    for (const x of AVES) B.road([[x + 1, 3], [x + 1, H - 3]], 3, { jit: 0 });
    const block = (bx, by) => ({ x0: AVES[bx] + 3, x1: (AVES[bx + 1] ?? 104) - 1, y0: STREETS[by] + 3, y1: (STREETS[by + 1] ?? (H - 4)) - 1 });
    // central park (block 2,2)
    { const b = block(2, 2); B.rect(b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, T.GRASS); B.blob((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2 + 1, 3.5, T.WATER, .2); B.rect(b.x0, (b.y0 + b.y1) >> 1, b.x1 - b.x0 + 1, 1, T.FLOOR2); B.rect((b.x0 + b.x1) >> 1, b.y0, 1, b.y1 - b.y0 + 1, T.FLOOR2); }
    // bank district (block 3,1): marble plaza
    { const b = block(3, 1); B.rect(b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, T.FLOOR3); }
    // rooftops (blocks 0..1, 0..1): gravel roofs, streets become alley drops bridged by planks
    for (let y = 3; y < STREETS[2]; y++) for (let x = 3; x < AVES[2]; x++) { const t = B.get(x, y); B.set(x, y, t === T.ROAD ? T.PIT : T.DIRT); }
    for (const [x, y, dir] of [[22, 12, 'v'], [22, 32, 'v'], [42, 12, 'v'], [42, 32, 'v'], [12, 22, 'h'], [32, 22, 'h'], [12, 42, 'h'], [32, 42, 'h'], [52, 22, 'h'], [52, 42, 'h'], [22, 52, 'v'], [42, 52, 'v']]) {
      if (dir === 'v') B.rect(x, y, 2, 3, T.BRIDGE); else B.rect(x, y, 3, 2, T.BRIDGE);
    }
    // the army depot (boss) in the south-east block
    B.arena(86, 104, 7, 'n', { bossId: 'general_tantrum', floor: T.FLOOR, shape: 'square' });
    // buildings line the south side of every normal block (facing the street)
    const types = (bx, by) => bx === 3 && by === 1 ? ['bank'] : by === 0 ? ['apartment', 'office'] : bx === 0 ? ['shop', 'diner', 'apartment'] : ['shop', 'apartment', 'office', 'diner', 'shop'];
    for (let by = 0; by < 5; by++) for (let bx = 0; bx < 5; bx++) {
      if (bx < 2 && by < 2) continue; if (bx === 2 && by === 2) continue; if (bx === 3 && by === 4) continue; if (bx === 1 && by === 4) continue;
      const b = block(bx, by); const T_ = types(bx, by);
      let x = b.x0, row = b.y1 + 1; while (B.get(b.x0 + 2, row - 1) === T.ROAD) row--;
      while (x < b.x1 - 2) { const tp = T_[(rng() * T_.length) | 0]; const bb = B.building(tp, x + 2.5, row, {}); if (!bb) x += 1; else x += bb.tw + 1; if (tp === 'bank') break; }
      // back alleys
      B.rect(b.x0, b.y0, b.x1 - b.x0 + 1, 2, T.FLOOR2, [T.FLOOR]);
    }
    B.building('police', 64, 72) || B.building('police', 62, 92);
    { const b = block(1, 4); B.rect(b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, T.FLOOR2); }  // Central Station plaza
    B.camp(1, 20, 62, { diff: 1, ground: T.FLOOR2 }); B.camp(2, 42, 84, { diff: 2, ground: T.FLOOR2 }); B.camp(3, 26, 24, { diff: 2, ground: T.DIRT }); B.camp(4, 98, 26, { diff: 3, ground: T.FLOOR2 });
    B.anchor('default', 43, 104, { r: 2 }); B.anchor('exit', 39, 103); B.anchor('outlet', 47, 101);
    B.anchor('town', 62, 64, { r: 2 }); B.anchor('shop', 57, 63);
    [[56, 58], [66, 58], [58, 70], [68, 68], [48, 66], [76, 64]].forEach(([x, y], i) => B.anchor('npc_' + (i + 1), x, y));
    B.anchor('crime_1', 82, 46); B.anchor('crime_2', 22, 74); B.anchor('crime_3', 64, 94); B.anchor('crime_4', 38, 44); B.anchor('crime_5', 100, 74); B.anchor('crime_6', 24, 92);
    B.anchor('outlet_2', 84, 90);
    B.reachFix();
    B.secretNear(5, 60, 6); B.secretNear(110, 40, 6); B.secretNear(60, 5, 6);
    // street furniture
    for (const y of STREETS) for (let x = 6; x < 104; x += 7) { if (B.get(x, y - 1) === T.FLOOR || B.get(x, y - 1) === T.FLOOR2) B.place('lamp', x, y - 1, { kind: 'streetlamp' }, false); }
    for (let k = 0; k < 14; k++) { const y = STREETS[(rng() * 5) | 0] + 1, x = 6 + ((rng() * 96) | 0); if (B.get(x, y) === T.ROAD && B.get(x - 1, y) === T.ROAD && B.get(x + 1, y) === T.ROAD && !AVES.some(a => Math.abs(x - a - 1) < 4)) B.place('car', x, y, { kind: rng() < .2 ? 'taxi' : 'car', flip: rng() < .5 }, false); }
    B.scatter('hydrant', 14, { solid: false, on: [T.FLOOR] }); B.scatter('phonebooth', 4, { on: [T.FLOOR] });
    B.place('billboard', 60, 30, { text: 'VOTE FOR NOBODY', sub: 'He promises nothing!' }); B.place('billboard', 88, 70, { text: 'COLA-ISH', sub: 'Tastes like a beverage.', bg: '#e0364c', fg: '#fff4dc' });
    B.place('statue', 80, 38, { color: '#c8c4bc' }); B.place('fountain', 84, 42); B.place('statue', 43, 97, { color: '#c8c4bc', hugh: true });
    for (const [x, y] of [[37, 99], [49, 99], [37, 108], [49, 108]]) B.place('lamp', x, y, { kind: 'streetlamp' }, false); B.place('bench', 40, 108, {}, false); B.place('bench', 46, 108, {}, false);
    B.scatter('roofunit', 30, { on: [T.DIRT] }); B.scatter('billboard', 2, { on: [T.DIRT], opts: { text: 'EAT AT JOE-ISH', sub: 'Since last Tuesday' } });
    B.forest(['park'], 24, { on: [T.GRASS] }); B.scatter('bench', 6, { solid: false, on: [T.FLOOR2, T.GRASS], area: { x: 62, y: 62, r: 9 } });
    B.scatter('crate', 10, { solid: false, on: [T.FLOOR2] }); B.scatter('crate', 10, { solid: false, on: [T.DIRT] });
    B.scatter('container', 4, { solid: false, area: { x: 98, y: 96, r: 10 } });
    nodesIn(B, 'oil', 12, { density: (x, y) => x > 92 || y > 96 ? 1 : .2 }); nodesIn(B, 'coal', 3); nodesIn(B, 'iron', 3);
    B.place('derrick', 98, 82); B.place('derrick', 96, 64);
    B.scatter('boat', 3, { on: [T.WATER], solid: false, opts: { kind: 'speedboat' } });
    B.scatter('chest', 2, { on: [T.DIRT], opts: (r, x, y) => ({ id: `c${x}_${y}` }) }); B.scatter('chest', 2, { on: [T.FLOOR2], opts: (r, x, y) => ({ id: `c${x}_${y}` }) });
    B.finish({ roamers: 9, critters: [['robopigeon', 8, scene.anchors.town], ['pigeon', 10, { x: wc(60), y: wc(40) }], ['rat', 10, { x: wc(30), y: wc(80) }], ['robopigeon', 6, { x: wc(30), y: wc(24) }]], camp: { banner: '#2a2a40' } });
  },
};
