// Hugh's Lair: a cave hideout that visibly upgrades every age.
// straw & candles -> stone & banners -> workshop -> factory brick -> bunker -> mission control -> starship bridge.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { T, TILE, INK, shade, rgba, ol, ell, poly, line, shadowEll, sprite, blob, wc } from './util.js';
import { Builder } from './builder.js';
import { Prop, reg, blockTiles, tileOf } from './propbase.js';
import { glow, flame } from './props_era.js';

const LAIR_NAMES = ["Hugh's Damp Cave", "Hugh's Stone Hideout", "Hugh's Workshop", "Hugh's Factory Basement", "Hugh's Secret Bunker", 'HU-9 Mission Control', 'The Bridge of the HSS Apology'];
R.regions.lair = {
  id: 'lair', get name() { return LAIR_NAMES[Math.min(6, G.age)]; }, age: null, get biome() { return 'lair_' + Math.min(6, G.age); },
  ambient: 'motes', get darkness() { return [.35, .3, .2, .25, .15, .1, .15][Math.min(6, G.age)]; },
  get tagline() { return ['Rent: zero. Ambience: drips.', 'Now with walls that are on purpose.', 'Smells of oil paint and ambition.', 'Steam-powered evil, politely.', 'Classified. Mostly snacks.', 'T-minus whenever.', 'All hands: please be nice.'][Math.min(6, G.age)]; },
  desc: 'Home base. Research, build, recruit, rest.',
  build(scene, rng) {
    const age = Math.min(6, G.age);
    const B = new Builder(scene, rng, { w: 52, h: 38, biome: 'lair_' + age, ground: T.WALL, age, path: T.FLOOR });
    // carve the cave
    B.blob(25, 17, 10, T.FLOOR, .18);
    B.rect(20, 4, 11, 8, T.FLOOR); B.blob(25, 6, 5, T.FLOOR, .2);            // north alcove (R&D)
    B.blob(9, 17, 7, T.FLOOR, .2); B.rect(3, 9, 12, 18, T.FLOOR);             // west lounge (crew)
    B.rect(34, 5, 15, 25, T.FLOOR); B.blob(41, 17, 8, T.FLOOR, .15);          // east yard (building plots)
    B.rect(3, 27, 14, 6, T.FLOOR);                                             // training pit
    B.road([[14, 18], [17, 18]], 3, { type: T.FLOOR, jit: 0 }); B.road([[33, 17], [36, 17]], 4, { type: T.FLOOR, jit: 0 });
    B.road([[9, 25], [9, 28]], 3, { type: T.FLOOR, jit: 0 });
    B.road([[25, 25], [25, 37]], 3, { type: T.FLOOR, jit: 0 });              // tunnel to the mouth
    B.rect(19, 34, 13, 4, T.GRASS);                                            // a glimpse of outside
    if (age >= 1) B.rect(21, 13, 9, 8, T.FLOOR2);                              // rug / carpet
    B.rect(35, 6, 13, 23, T.FLOOR3);                                           // yard floor
    if (age >= 3) B.rect(4, 28, 12, 4, T.FLOOR2);
    // anchors
    B.anchor('default', 25, 24, { find: false }); B.anchor('exit', 25, 33, { find: false }); B.anchor('outlet', 16, 22, { find: false });
    B.anchor('techbench', 25, 8, { find: false }); B.anchor('stash', 30, 23, { find: false });
    [[38, 9], [45, 9], [38, 14], [45, 14], [38, 19], [45, 19], [38, 24], [45, 24]].forEach(([x, y], i) => B.anchor('build_' + (i + 1), x, y, { find: false }));
    [[6, 11], [11, 11], [6, 16], [11, 16], [6, 21], [11, 21]].forEach(([x, y], i) => B.anchor('crew_' + (i + 1), x, y, { find: false }));
    B.anchor('npc_1', 20, 15, { find: false }); B.anchor('npc_2', 30, 15, { find: false }); B.anchor('npc_3', 21, 21, { find: false });
    scene.spawns.default = scene.anchors.default;
    B.reachFix();
    // dummies in the training pit
    const dummy = R.props.training_dummy ? 'training_dummy' : 'dummy_fallback';
    for (const x of [6, 10, 14]) scene.spawnProp(dummy, wc(x), wc(29));
    // decor per age
    decorate(B, age);
    B.finish({ roamers: 0 });
    scene.flags.lairAge = age;
  },
};

// ---------------- lair decor art ----------------
function D(kind, w, h, ax, ay, fn) { return sprite('lair:' + kind, w, h, ax, ay, fn); }
const DECOR = {
  straw: () => D('straw', 90, 50, 45, 30, (g, rng) => { shadowEll(g, 0, 4, 36, 8); blob(g, 0, -6, 34, 14, rng, .15, 12); ol(g, '#d8b450', 3); g.strokeStyle = '#a8842a'; g.lineWidth = 1.5; for (let i = 0; i < 20; i++) { const x = -28 + rng() * 56, y = -14 + rng() * 14; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - .5) * 10, y + 4); g.stroke(); } g.beginPath(); g.ellipse(-18, -10, 10, 6, 0, 0, 7); ol(g, '#e8e0d0', 2); }),
  candles: () => D('candles', 50, 50, 25, 40, (g) => { for (const [x, h] of [[-8, 14], [0, 20], [8, 11]]) { g.beginPath(); g.rect(x - 3, -h, 6, h); ol(g, '#f0e8d0', 2); } g.fillStyle = '#e8e0c8'; ell(g, 0, 0, 14, 4); g.fill(); }),
  table: () => D('table', 110, 70, 55, 50, (g) => { shadowEll(g, 0, 4, 44, 8); g.beginPath(); g.rect(-44, -30, 88, 18); ol(g, '#8a5a30', 3); for (const x of [-38, 34]) { g.beginPath(); g.rect(x, -12, 6, 14); ol(g, '#6a4224', 2); } g.beginPath(); g.ellipse(-18, -30, 9, 4, 0, 0, 7); ol(g, '#c8c0b0', 2); g.beginPath(); g.rect(6, -42, 8, 12); ol(g, '#9aa4b0', 2); g.beginPath(); g.ellipse(26, -32, 8, 4, 0, 0, 7); ol(g, '#e0364c', 2); }),
  sign0: () => D('sign0', 110, 60, 55, 40, (g) => { g.fillStyle = 'rgba(255,240,200,.75)'; g.font = "18px 'Luckiest Guy', Nunito"; g.textAlign = 'center'; g.fillText('HQ', 0, -16); g.font = '900 9px Nunito'; g.fillText('(very temporary)', 0, -4); }),
  weaponrack: () => D('wrack', 90, 90, 45, 70, (g) => { shadowEll(g, 0, 2, 30, 6); g.beginPath(); g.rect(-34, -60, 68, 8); ol(g, '#6a4224', 2.5); g.beginPath(); g.rect(-34, -14, 68, 8); ol(g, '#6a4224', 2.5); for (const s of [-1, 1]) { g.beginPath(); g.rect(s * 32 - 3, -60, 6, 60); ol(g, '#6a4224', 2.5); } for (let i = 0; i < 4; i++) { const x = -22 + i * 15; line(g, x, -66, x, -8, INK, 5); line(g, x, -66, x, -8, '#c8d0d8', 2.5); g.beginPath(); g.rect(x - 5, -26, 10, 4); ol(g, '#8a6a3a', 1.5); } }),
  throne: () => D('throne', 90, 110, 45, 90, (g) => { shadowEll(g, 0, 2, 32, 7); for (let i = 0; i < 3; i++) { g.beginPath(); g.rect(-28, -20 - i * 22, 56, 22); ol(g, i === 2 ? '#a0703e' : '#8a5a30', 2.5); line(g, -28, -20 - i * 22, 28, -i * 22 + 2, shade('#8a5a30', -.3), 2); } g.beginPath(); g.rect(-20, -40, 40, 14); ol(g, '#a03a4a', 2.5); g.fillStyle = '#ffc53d'; poly(g, [[-16, -86], [-10, -96], [-4, -86], [2, -98], [8, -86], [14, -96], [18, -86]]); ol(g, '#ffc53d', 2); g.fillStyle = INK; g.font = '900 7px Nunito'; g.textAlign = 'center'; g.fillText('CRATES (ROYAL)', 0, -70); }),
  drafting: () => D('drafting', 100, 90, 50, 70, (g) => { shadowEll(g, 0, 2, 34, 7); for (const s of [-1, 1]) line(g, s * 26, 0, s * 18, -34, INK, 4); poly(g, [[-40, -30], [40, -30], [34, -62], [-34, -62]]); ol(g, '#8a6034', 3); poly(g, [[-32, -34], [32, -34], [27, -58], [-27, -58]]); ol(g, '#3a6ab0', 2); g.strokeStyle = '#d0e0ff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-20, -40); g.lineTo(0, -52); g.lineTo(18, -44); g.moveTo(-6, -38); g.arc(-6, -46, 8, 0, 3); g.stroke(); }),
  gears: () => D('gears', 90, 90, 45, 70, (g) => { const gear = (x, y, r, n, c) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.28, rr = i % 2 ? r : r * .78; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); ol(g, c, 2.5); g.beginPath(); g.arc(x, y, r * .3, 0, 7); ol(g, '#3a3440', 2); }; gear(-12, -40, 22, 10, '#c9a04a'); gear(20, -20, 14, 8, '#b8903a'); gear(16, -58, 10, 7, '#d8b05a'); }),
  flyer: () => D('flyer', 160, 90, 80, 80, (g) => { g.beginPath(); g.moveTo(-70, -50); g.quadraticCurveTo(-30, -74, 0, -54); g.quadraticCurveTo(30, -74, 70, -50); g.lineTo(0, -44); g.closePath(); ol(g, '#efe4c8', 3); g.strokeStyle = '#8a6034'; g.lineWidth = 2; for (let x = -60; x <= 60; x += 15) { g.beginPath(); g.moveTo(x, -52); g.lineTo(0, -46); g.stroke(); } g.beginPath(); g.rect(-6, -48, 12, 20); ol(g, '#8a6034', 2); line(g, 0, -74, 0, -90, INK, 2); }),
  bookshelf: () => D('books', 90, 110, 45, 96, (g, rng) => { shadowEll(g, 0, 2, 34, 6); g.beginPath(); g.rect(-34, -90, 68, 90); ol(g, '#6a4224', 3); for (let r = 0; r < 4; r++) { line(g, -34, -68 + r * 22, 34, -68 + r * 22, INK, 2.5); let x = -30; while (x < 28) { const w = 4 + rng() * 5, h = 12 + rng() * 6; g.beginPath(); g.rect(x, -68 + r * 22 - h, w, h); ol(g, ['#a03a4a', '#3a6ab0', '#3a8a5a', '#c9a04a', '#7a4ab0'][(rng() * 5) | 0], 1.2); x += w + 1; } } }),
  globe: () => D('globe', 60, 80, 30, 66, (g) => { shadowEll(g, 0, 2, 16, 4); line(g, 0, 0, 0, -20, INK, 4); g.beginPath(); g.ellipse(0, -2, 14, 4, 0, 0, 7); ol(g, '#8a6034', 2); g.beginPath(); g.arc(0, -40, 18, 0, 7); ol(g, '#3a8ac0', 3); g.fillStyle = '#6aaa4a'; blob(g, -5, -44, 8, 6, Math.random, .3, 6); g.fill(); blob(g, 8, -34, 5, 4, Math.random, .3, 6); g.fill(); g.beginPath(); g.arc(0, -40, 22, -2.4, .8); g.lineWidth = 3; g.strokeStyle = '#c9a04a'; g.stroke(); }),
  boiler: () => D('boiler', 110, 130, 55, 110, (g) => { shadowEll(g, 0, 2, 40, 8); g.beginPath(); g.roundRect(-34, -96, 68, 96, 24); ol(g, '#8a4a3a', 3); for (const y of [-80, -48, -16]) { g.fillStyle = '#5a3a2a'; g.fillRect(-34, y, 68, 5); } for (let i = 0; i < 6; i++) { g.fillStyle = '#c9a04a'; g.beginPath(); g.arc(-26 + i * 10, -78, 2, 0, 7); g.fill(); } g.beginPath(); g.arc(0, -40, 13, 0, 7); ol(g, '#fff4dc', 2.5); line(g, 0, -40, 7, -46, '#e0364c', 2); g.beginPath(); g.rect(-8, -14, 16, 12); ol(g, '#2a1a1a', 2); g.fillStyle = '#ff8a2a'; g.fillRect(-6, -10, 12, 6); g.beginPath(); g.rect(20, -118, 10, 26); ol(g, '#6a6a72', 2.5); }),
  pipes: () => D('pipes', 140, 90, 70, 80, (g) => { for (const [y, c] of [[-60, '#8a8e98'], [-44, '#a05a3a']]) { g.beginPath(); g.rect(-66, y, 132, 10); ol(g, c, 2.5); for (let x = -50; x < 66; x += 36) { g.beginPath(); g.rect(x, y - 2, 8, 14); ol(g, shade(c, -.2), 2); } } g.beginPath(); g.rect(40, -60, 10, 60); ol(g, '#8a8e98', 2.5); g.beginPath(); g.arc(-20, -60, 8, 0, 7); ol(g, '#e0364c', 2); }),
  coal: () => D('coalpile', 90, 50, 45, 36, (g, rng) => { shadowEll(g, 0, 2, 36, 7); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#1a1820' : '#2e2a36'; blob(g, -26 + rng() * 52, -4 - rng() * 22 * (1 - Math.abs(i / 16 - .5)), 7, 6, rng, .3, 6); g.fill(); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); } }),
  conveyor: () => D('conveyor', 170, 70, 85, 50, (g) => { shadowEll(g, 0, 2, 76, 8); g.beginPath(); g.roundRect(-76, -30, 152, 16, 8); ol(g, '#3a3440', 3); for (let x = -68; x < 76; x += 14) { g.beginPath(); g.arc(x, -22, 4, 0, 7); ol(g, '#8a8e98', 1.5); } for (const x of [-40, 10, 50]) { g.beginPath(); g.rect(x - 10, -50, 20, 20); ol(g, '#9a6a3a', 2.5); } for (const x of [-66, 66]) line(g, x, -14, x, 0, INK, 4); }),
  cabinet: () => D('cabinet', 60, 100, 30, 86, (g) => { shadowEll(g, 0, 2, 22, 5); g.beginPath(); g.rect(-20, -80, 40, 80); ol(g, '#7a8a7a', 3); for (let i = 0; i < 4; i++) { g.beginPath(); g.rect(-16, -76 + i * 19, 32, 16); ol(g, '#8a9a8a', 2); g.beginPath(); g.rect(-5, -70 + i * 19, 10, 3); ol(g, '#c8c8c0', 1.2); } g.fillStyle = '#fff4dc'; g.fillRect(-14, -84, 12, 6); }),
  desk: () => D('desk', 120, 100, 60, 76, (g) => { shadowEll(g, 0, 2, 46, 8); g.beginPath(); g.rect(-46, -32, 92, 14); ol(g, '#6a5a4a', 3); for (const x of [-42, 34]) { g.beginPath(); g.rect(x, -18, 8, 18); ol(g, '#5a4a3a', 2); } g.beginPath(); g.roundRect(-20, -70, 40, 34, 4); ol(g, '#d8d0c0', 3); g.beginPath(); g.rect(-14, -64, 28, 22); ol(g, '#1a3a2a', 2); g.fillStyle = '#5bff8a'; for (let i = 0; i < 3; i++) g.fillRect(-10, -60 + i * 6, 10 + i * 4, 2); g.beginPath(); g.rect(24, -42, 14, 10); ol(g, '#fff4dc', 2); }),
  corkboard: () => D('cork', 120, 100, 60, 90, (g) => { shadowEll(g, 0, 2, 40, 6); for (const s of [-1, 1]) line(g, s * 40, 0, s * 40, -30, INK, 4); g.beginPath(); g.rect(-50, -86, 100, 60); ol(g, '#c09060', 3); const pts = [[-36, -74], [-6, -62], [26, -76], [32, -42], [-24, -40], [4, -38]]; for (const [x, y] of pts) { g.beginPath(); g.rect(x - 8, y - 6, 16, 12); ol(g, '#fff4dc', 1.5); } g.strokeStyle = '#e0364c'; g.lineWidth = 1.5; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(pts[0][0], pts[0][1]); g.lineTo(pts[3][0], pts[3][1]); g.stroke(); }),
  vending: () => D('vending', 70, 120, 35, 106, (g) => { shadowEll(g, 0, 2, 24, 6); g.beginPath(); g.roundRect(-24, -100, 48, 100, 4); ol(g, '#e0364c', 3); g.beginPath(); g.rect(-18, -92, 26, 60); ol(g, '#a8d0f0', 2); for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { g.fillStyle = ['#ffc53d', '#2ec4b6', '#8ac040'][c]; g.fillRect(-15 + c * 8, -88 + r * 14, 5, 9); } g.beginPath(); g.rect(-18, -24, 26, 10); ol(g, '#2a2430', 2); }),
  plant: () => D('plant', 50, 80, 25, 66, (g) => { shadowEll(g, 0, 2, 14, 4); poly(g, [[-11, -18], [11, -18], [8, 0], [-8, 0]]); ol(g, '#c06a3a', 2.5); for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .45; g.save(); g.translate(0, -18); g.rotate(a + Math.PI / 2); g.beginPath(); g.ellipse(0, -18, 6, 18, 0, 0, 7); ol(g, '#3a9a4a', 2); g.restore(); } }),
  console: () => D('console', 130, 90, 65, 66, (g) => { shadowEll(g, 0, 2, 52, 8); poly(g, [[-54, 0], [54, 0], [50, -26], [-50, -26]]); ol(g, '#c8ccd4', 3); poly(g, [[-50, -26], [50, -26], [44, -44], [-44, -44]]); ol(g, '#3a4050', 2.5); const cols = ['#ff4a4a', '#ffc53d', '#5bff8a', '#4ad0ff']; for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 4]; g.fillRect(-42 + (i % 6) * 14, -40 + Math.floor(i / 6) * 8, 6, 4); } for (const x of [-30, 0, 30]) { g.beginPath(); g.rect(x - 12, -74, 24, 26); ol(g, '#1a2a3a', 2.5); g.fillStyle = '#4ad0ff'; g.fillRect(x - 8, -68, 16, 2); g.fillRect(x - 8, -62, 10, 2); } }),
  bigscreen: () => D('bigscreen', 220, 140, 110, 126, (g) => { for (const s of [-1, 1]) line(g, s * 90, 0, s * 90, -40, INK, 5); g.beginPath(); g.rect(-104, -124, 208, 86); ol(g, '#1a2a3a', 4); g.strokeStyle = 'rgba(74,208,255,.35)'; g.lineWidth = 1; for (let x = -96; x < 100; x += 16) { g.beginPath(); g.moveTo(x, -120); g.lineTo(x, -42); g.stroke(); } g.beginPath(); g.arc(-50, -62, 18, 0, 7); g.fillStyle = '#3a8ac0'; g.fill(); g.strokeStyle = '#ffc53d'; g.lineWidth = 2.5; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(-36, -72); g.quadraticCurveTo(10, -130, 80, -100); g.stroke(); g.setLineDash([]); g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(80, -100, 5, 0, 7); g.fill(); g.fillStyle = '#fff4dc'; g.font = '900 9px Nunito'; g.textAlign = 'left'; g.fillText('TRAJECTORY: OPTIMISTIC', -96, -112); }),
  rocketmodel: () => D('rmodel', 70, 130, 35, 116, (g) => { shadowEll(g, 0, 2, 22, 5); g.beginPath(); g.rect(-18, -20, 36, 20); ol(g, '#8a8e98', 2.5); g.beginPath(); g.moveTo(-8, -20); g.lineTo(-8, -80); g.quadraticCurveTo(0, -104, 8, -80); g.lineTo(8, -20); g.closePath(); ol(g, '#f0f0f0', 2.5); poly(g, [[-8, -36], [-18, -22], [-8, -24]]); ol(g, '#e0364c', 2); poly(g, [[8, -36], [18, -22], [8, -24]]); ol(g, '#e0364c', 2); }),
  spacesuit: () => D('suit', 70, 120, 35, 106, (g) => { shadowEll(g, 0, 2, 20, 5); g.beginPath(); g.rect(-16, -14, 32, 14); ol(g, '#8a8e98', 2.5); g.beginPath(); g.roundRect(-16, -70, 32, 56, 10); ol(g, '#f0f0f0', 3); g.beginPath(); g.arc(0, -82, 15, 0, 7); ol(g, '#f0f0f0', 3); g.beginPath(); g.ellipse(0, -82, 10, 8, 0, 0, 7); ol(g, '#ffc53d', 2); g.fillStyle = '#e0364c'; g.fillRect(-10, -58, 8, 6); }),
  holotable: () => D('holotable', 140, 70, 70, 50, (g) => { shadowEll(g, 0, 4, 56, 10); g.beginPath(); g.ellipse(0, -18, 54, 18, 0, 0, 7); ol(g, '#3a3e50', 3); g.beginPath(); g.ellipse(0, -22, 46, 14, 0, 0, 7); ol(g, '#1a1e2a', 2); g.strokeStyle = '#6af0ff'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, -22, 36, 10, 0, 0, 7); g.stroke(); }),
  chair: () => D('chair', 90, 110, 45, 96, (g) => { shadowEll(g, 0, 2, 26, 6); line(g, 0, 0, 0, -24, INK, 6); g.beginPath(); g.roundRect(-24, -44, 48, 20, 8); ol(g, '#3a3e50', 3); g.beginPath(); g.roundRect(-20, -88, 40, 50, 12); ol(g, '#5a6078', 3); for (const s of [-1, 1]) { g.beginPath(); g.roundRect(s * 26 - 6, -54, 12, 22, 4); ol(g, '#3a3e50', 2.5); g.fillStyle = s < 0 ? '#ff4a4a' : '#5bff8a'; g.fillRect(s * 26 - 3, -52, 6, 4); } g.fillStyle = '#6af0ff'; g.fillRect(-10, -80, 20, 3); }),
  viewscreen: () => D('viewscreen', 260, 120, 130, 110, (g, rng) => { g.beginPath(); g.roundRect(-124, -104, 248, 80, 18); ol(g, '#04030a', 4); for (let i = 0; i < 60; i++) { g.fillStyle = rng() < .2 ? '#ffe9a0' : '#cfe0ff'; g.fillRect(-118 + rng() * 236, -98 + rng() * 68, rng() < .1 ? 2 : 1, rng() < .1 ? 2 : 1); } g.beginPath(); g.arc(70, -66, 20, 0, 7); ol(g, '#9a3ab8', 2.5); g.strokeStyle = 'rgba(192,90,255,.6)'; g.lineWidth = 2; g.beginPath(); g.ellipse(70, -66, 32, 8, -.3, 0, 7); g.stroke(); g.fillStyle = '#6a2a6a'; g.beginPath(); g.arc(-60, -50, 9, 0, 7); g.fill(); }),
  relic: () => D('relic', 60, 90, 30, 76, (g) => { shadowEll(g, 0, 2, 18, 4); g.beginPath(); g.rect(-14, -40, 28, 40); ol(g, '#c8c4bc', 3); g.beginPath(); g.rect(-18, -44, 36, 6); ol(g, '#d8d4cc', 2.5); g.beginPath(); g.rect(-3, -60, 6, 16); ol(g, '#f0e8d0', 2); g.fillStyle = INK; g.font = '900 6px Nunito'; g.textAlign = 'center'; g.fillText('THE FIRST', 0, -24); g.fillText('CANDLE', 0, -16); }),
  sandbags: () => D('sandbags', 120, 60, 60, 44, (g) => { shadowEll(g, 0, 2, 50, 6); for (let r = 0; r < 2; r++) for (let i = 0; i < 4 - r; i++) { g.beginPath(); g.roundRect(-46 + i * 24 + r * 12, -14 - r * 14, 24, 14, 6); ol(g, '#a89a70', 2.5); } }),
  mapTable: () => D('maptable', 130, 80, 65, 60, (g) => { shadowEll(g, 0, 2, 50, 8); g.beginPath(); g.rect(-50, -34, 100, 20); ol(g, '#5a5a4a', 3); poly(g, [[-46, -34], [46, -34], [40, -52], [-40, -52]]); ol(g, '#d8c8a0', 2.5); g.fillStyle = '#8ab06a'; blob(g, -14, -44, 14, 5, Math.random, .3, 7); g.fill(); g.fillStyle = '#e0364c'; for (const [x, y] of [[-20, -44], [6, -40], [22, -46]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); } for (const x of [-44, 38]) { g.beginPath(); g.rect(x, -14, 6, 14); ol(g, '#4a4a3a', 2); } }),
};
reg('lair_decor', (scene, x, y, o = {}) => {
  const f = DECOR[o.kind]; if (!f) return null; const e = new Prop({ x, y, r: o.r || 18, spr: f(), kind: 'lair_decor', decor: o.kind, layer: o.layer ?? 1 });
  if (o.solid) blockTiles(scene.map, tileOf(x) - ((o.solid - 1) >> 1), tileOf(y), o.solid, 1);
  if (o.kind === 'candles' || o.kind === 'relic') e.drawLive = (ctx, sc) => { const pts = o.kind === 'relic' ? [[0, -60]] : [[-8, -14], [0, -20], [8, -11]]; for (const [px, py] of pts) flame(ctx, px, py, .55, sc.time + px); glow(ctx, 0, -18, 60, '#ffb050', .28); };
  if (o.kind === 'holotable') e.drawLive = (ctx, sc) => { const t = sc.time; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(106,240,255,.14)'; ctx.beginPath(); ctx.moveTo(-36, -22); ctx.lineTo(-24, -96); ctx.lineTo(24, -96); ctx.lineTo(36, -22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(160,250,255,.7)'; ctx.lineWidth = 1.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, -62, 22 - i * 5, 6 - i, t * (1 + i * .3), 0, 7); ctx.stroke(); } ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, -62, 4, 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; };
  if (o.kind === 'boiler') e.update = function (dt, sc) { if (Math.random() < dt * 2) sc.particles.push({ x: this.x + 25, y: this.y - 120, vx: (Math.random() - .5) * 10, vy: -30, life: 1.6, max: 1.6, color: 'rgba(240,240,240,.5)', size: 10, drag: .5 }); };
  if (o.kind === 'console' || o.kind === 'desk' || o.kind === 'bigscreen') e.drawLive = (ctx, sc) => { if ((sc.time * 2 + x) % 3 < 1.5) { ctx.fillStyle = '#ff4a4a'; ctx.fillRect(o.kind === 'bigscreen' ? 90 : 30, o.kind === 'bigscreen' ? -116 : -48, 4, 4); } };
  return e;
});
function decorate(B, age) {
  const P = (kind, x, y, o = {}) => B.sc.spawnProp('lair_decor', wc(x) + (o.dx || 0), wc(y) + (o.dy || 0), { kind, ...o });
  const L = (x, y, kind) => B.place('lamp', x, y, { era: age, kind }, false);
  // west lounge: beds for the crew
  if (age === 0) { for (const [x, y] of [[4, 10], [4, 15], [4, 20], [13, 25]]) P('straw', x, y); P('candles', 8, 9); P('candles', 22, 12); P('table', 25, 14, { solid: 3 }); P('sign0', 25, 3, { layer: 0 }); }
  if (age >= 1) P('relic', 13, 9, { solid: 1 });
  if (age === 1) { P('weaponrack', 31, 11, { solid: 2 }); P('throne', 25, 12, { solid: 2 }); P('table', 19, 19, { solid: 3 }); for (const [x, y] of [[4, 10], [4, 15], [4, 20]]) P('straw', x, y); }
  if (age === 2) { P('drafting', 19, 11, { solid: 2 }); P('drafting', 31, 11, { solid: 2 }); P('gears', 13, 24); P('bookshelf', 3, 9, { solid: 2 }); P('globe', 29, 20); P('flyer', 25, 13, { layer: 2 }); }
  if (age === 3) { P('boiler', 18, 11, { solid: 2 }); P('pipes', 25, 4, { layer: 0 }); P('coal', 31, 11, { solid: 2 }); P('conveyor', 41, 29, { solid: 4 }); P('table', 20, 20, { solid: 3 }); }
  if (age === 4) { P('cabinet', 3, 9, { solid: 1 }); P('cabinet', 4, 9, { solid: 1, dx: 8 }); P('desk', 19, 11, { solid: 3 }); P('corkboard', 31, 11, { solid: 3 }); P('vending', 14, 25, { solid: 1 }); P('plant', 20, 21); P('mapTable', 25, 14, { solid: 3 }); P('sandbags', 25, 30, { dx: -60 }); }
  if (age === 5) { P('console', 19, 11, { solid: 3 }); P('console', 31, 11, { solid: 3 }); P('bigscreen', 25, 3, { layer: 0 }); P('rocketmodel', 13, 24, { solid: 1 }); P('spacesuit', 3, 9, { solid: 1 }); P('plant', 20, 21); }
  if (age === 6) { P('viewscreen', 25, 3, { layer: 0 }); P('holotable', 25, 14, { solid: 3 }); P('chair', 25, 19); P('console', 18, 11, { solid: 3 }); P('console', 32, 11, { solid: 3 }); P('spacesuit', 3, 9, { solid: 1 }); }
  if (age >= 2 && age <= 3) for (const [x, y] of [[4, 11], [4, 16], [4, 21]]) P('straw', x, y);
  if (age >= 5) for (const [x, y] of [[4, 13], [4, 19]]) P('plant', x, y);
  // banners for the cause (from age 1)
  if (age >= 1) for (const x of [21, 29]) B.place('banner', x, 21, { color: age >= 5 ? '#2ec4b6' : '#3a8a8a', emblem: '#fff4dc' }, false);
  // lights
  const lk = age <= 1 ? 'torch' : age === 2 ? 'lantern' : age === 3 ? 'gaslamp' : age === 4 ? 'flood' : 'pylon';
  for (const [x, y] of [[18, 9], [32, 9], [8, 13], [36, 7], [47, 27], [20, 26], [30, 26], [3, 27]]) L(x, y, lk === 'flood' && (x < 10 || y > 20) ? 'gaslamp' : lk);
  // clutter
  for (let k = 0; k < 6; k++) B.put(B.rng() < .5 ? 'crate' : 'barrel', 4 + ((B.rng() * 44) | 0), 4 + ((B.rng() * 28) | 0), {}, false);
}
