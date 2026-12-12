// Biome palettes -> R.tiles[biome]. Every region (and each lair age) picks one.
import { T } from './util.js';
import { registerTileset } from './tiles.js';

const G_ = (base, alt, style, pri, extra = {}) => ({ base, alt, style, pri, edge: 'soft', ...extra });
const H_ = (base, style, extra = {}) => ({ base, style, pri: 9, edge: 'hard', patch: false, ...extra });

export const BIOMES = {
  bog: {
    void: '#141a10', minimap: { ground: '#6a7a3a' },
    g: {
      [T.GRASS]: G_('#6f8a34', '#7d9438', 'grass', 3, { flowers: ['#e8d860', '#c0a0e0'], flowerP: .06 }),
      [T.DIRT]: G_('#6a5434', '#5e4a2e', 'mud', 1, { puddle: '#4a5a44' }),
      [T.FLOOR]: G_('#5a6a32', '#4e5e2c', 'moss', 2, { glow: '#d8f070', cap: '#d0a040' }),
      [T.ROAD]: G_('#7a6040', '#705838', 'ruts', 2),
      [T.FLOOR2]: H_('#8a6a42', 'planks'),
      [T.FLOOR3]: G_('#3a3030', '#2e2626', 'scorch', 4),
    },
    water: { base: '#3e5a40', deep: '#304a36', style: 'water', lily: true, scum: '#8aa040', bank: '#5a4428', foam: '#b8d0a0', glint: '#a8c8a0' },
    bridge: { style: 'wood', color: '#8a6034' },
    wall: { style: 'rock', top: '#6a6e58', front: '#4a4a40', frontH: .6, moss: '#5a8030' },
    wall2: { style: 'canopy', top: '#3e6a2a', front: '#1e2a18', frontH: .55, trunk: '#4a3a2a' },
  },
  castle: {
    void: '#141c12', minimap: { ground: '#5e9a3e' },
    g: {
      [T.GRASS]: G_('#5c9a3e', '#68a644', 'grass', 3, { flowers: ['#ffe060', '#ff8aa0', '#ffffff'], flowerP: .1 }),
      [T.DIRT]: G_('#8a6a44', '#806040', 'soil', 1),
      [T.FLOOR]: G_('#78a048', '#82a850', 'grass', 2, { flowers: ['#e0d0ff'], flowerP: .05 }),
      [T.ROAD]: H_('#a09a8e', 'cobble', { grout: '#6a645c' }),
      [T.FLOOR2]: H_('#a8a090', 'flagstone', { grout: '#6a645a' }),
      [T.FLOOR3]: G_('#7a5a34', null, 'crops', 2, { crop: '#9acd40', grain: '#e8c050' }),
    },
    water: { base: '#3a86c8', deep: '#2a6aae', style: 'water', bank: '#6a5030', foam: '#e8f6ff' },
    bridge: { style: 'stone', color: '#a8a094' },
    wall: { style: 'stone', top: '#9a948a', front: '#7a7670', frontH: .62, windows: true },
    wall2: { style: 'canopy', top: '#2e7a3a', front: '#16281a', frontH: .55, fruit: '#e0364c' },
    wall3: { style: 'rock', top: '#9a948a', front: '#6a645e', frontH: .62, moss: '#5a8a3a' },
  },
  vellenza: {
    void: '#1c1410', minimap: { ground: '#a8a04a' },
    g: {
      [T.GRASS]: G_('#94a24a', '#a0aa52', 'grass', 3, { flowers: ['#ff7aa0', '#ffe070', '#c080ff'], flowerP: .12 }),
      [T.DIRT]: G_('#b87a4a', '#ae7044', 'soil', 1, { pebble: '#d0a070' }),
      [T.FLOOR]: G_('#c8b07a', '#c0a874', 'sand', 2),
      [T.ROAD]: H_('#b86a48', 'herring', { grout: '#7a4a34' }),
      [T.FLOOR2]: H_('#e8dcc4', 'marble', { alt2: '#b8a890' }),
      [T.FLOOR3]: G_('#9a7a4a', null, 'vines', 2, { grape: '#5a2a7a' }),
    },
    water: { base: '#2a9aa0', deep: '#1e8088', style: 'water', bank: '#b89a70', foam: '#d8fff8', glint: '#c0fff0' },
    bridge: { style: 'stone', color: '#d8c4a0' },
    wall: { style: 'stucco', top: '#c0583a', roof: '#c4603e', front: '#e8c890', frontH: .62, shutter: '#3a8a6a' },
    wall2: { style: 'canopy', top: '#5a7a34', front: '#2a2a18', frontH: .55, fruit: '#6a2a8a' },
    wall3: { style: 'rock', top: '#d8c8a8', front: '#a89070', frontH: .62 },
  },
  smog: {
    void: '#141216', minimap: { ground: '#6a6a5a' },
    g: {
      [T.GRASS]: G_('#6a7450', '#62684e', 'grass', 3, { flowers: ['#b0b0a0'], flowerP: .03 }),
      [T.DIRT]: G_('#4a4444', '#423c3e', 'ash', 1),
      [T.FLOOR]: G_('#5a5658', '#545052', 'gravel', 2),
      [T.ROAD]: H_('#6a6670', 'cobble', { grout: '#3a3640', alt2: '#7a7680' }),
      [T.FLOOR2]: H_('#7a5a3e', 'planks'),
      [T.FLOOR3]: H_('#4a4446', 'rails'),
    },
    water: { base: '#2e3e48', deep: '#24323a', style: 'oil', bank: '#4a4040', foam: '#a0a8a0', glint: '#7a8a90' },
    bridge: { style: 'metal', color: '#6a6470', rail: '#8a4a3a' },
    wall: { style: 'brick', top: '#5a4a48', front: '#9a4a38', mortar: '#c0a090', soot: true, frontH: .62 },
    wall2: { style: 'canopy', top: '#4a5a3e', front: '#1a1e18', frontH: .55 },
    wall3: { style: 'rock', top: '#5a5660', front: '#3e3a44', frontH: .62 },
  },
  metro: {
    void: '#101218', minimap: { ground: '#5a5a66' },
    g: {
      [T.GRASS]: G_('#58a048', '#60a84e', 'grass', 3, { flowers: ['#ffffff', '#ffe060'], flowerP: .06 }),
      [T.DIRT]: H_('#8a8690', 'roofgravel'),
      [T.FLOOR]: H_('#b0aca4', 'concrete'),
      [T.ROAD]: H_('#3e3e48', 'asphalt', { lane: '#f0d040', curb: '#8a8a90' }),
      [T.FLOOR2]: H_('#c8c0b4', 'tiles', { grout: '#9a948a' }),
      [T.FLOOR3]: H_('#d8d4cc', 'marble', { alt2: '#a8a4a0' }),
    },
    water: { base: '#3a6a90', deep: '#2e5a80', style: 'water', bank: '#8a8a90', foam: '#d0e0f0' },
    bridge: { style: 'metal', color: '#7a7a86', rail: '#c04a3a' },
    pit: { base: '#14121a', face: '#8a5a48' },
    wall: { style: 'concrete', top: '#7a7680', front: '#9a96a0', frontH: .7, lit: '#ffe08a', glass: '#3a5070' },
    wall2: { style: 'canopy', top: '#3a8a3a', front: '#16281a', frontH: .55 },
    wall3: { style: 'brick', top: '#6a5a58', front: '#8a5a48', mortar: '#c8b0a0', frontH: .62 },
  },
  launch: {
    void: '#1a120c', minimap: { ground: '#d0a060' },
    g: {
      [T.GRASS]: G_('#d8b070', '#d0a868', 'sand', 3),
      [T.DIRT]: G_('#c07a4a', '#b47044', 'soil', 1, { pebble: '#8a5a3a' }),
      [T.FLOOR]: G_('#c8a060', '#be985a', 'gravel', 2),
      [T.ROAD]: H_('#b8b4ac', 'concrete'),
      [T.FLOOR2]: H_('#8a8e96', 'metal'),
      [T.FLOOR3]: H_('#f0c020', 'hazard', { stripe: '#f0c020' }),
    },
    water: { base: '#3a8ab0', deep: '#2e7aa0', style: 'water', bank: '#a07040', foam: '#e0f0ff' },
    bridge: { style: 'metal', color: '#8a8e96', rail: '#e0a020' },
    wall: { style: 'rock', top: '#c4703e', front: '#9a4e2e', frontH: .62 },
    wall3: { style: 'concrete', top: '#a8a8a0', front: '#c8c8c0', frontH: .62, lit: '#a0e0ff', glass: '#3a4a5a' },
  },
  orbit: {
    void: '#05040c', minimap: { ground: '#5a6070' },
    g: {
      [T.GRASS]: H_('#4a5060', 'deck', { glowLine: '#3ae0ff' }),
      [T.DIRT]: H_('#3a3e4a', 'grate'),
      [T.FLOOR]: H_('#5a6070', 'metal'),
      [T.ROAD]: H_('#6a7080', 'deck', { glowLine: '#ffb040' }),
      [T.FLOOR2]: H_('#7a3a4a', 'carpet', { border: '#e0b040' }),
      [T.FLOOR3]: H_('#f0c020', 'hazard'),
    },
    water: { base: '#0a0a1a', style: 'goo', bank: '#3a3e4a', foam: '#6af0ff', glint: '#6af0ff' },
    pit: { base: '#04030a', face: '#3a3e4a', style: 'space' },
    bridge: { style: 'metal', color: '#6a7080', over: 'pit', rail: '#3ae0ff' },
    wall: { style: 'hull', top: '#1a1c28', front: '#6a6e80', frontH: .7, light: '#6af0ff', window: true },
  },
  verdigris: {
    void: '#06140e', minimap: { ground: '#2a8a6a' },
    g: {
      [T.GRASS]: G_('#2a8a6a', '#24806a', 'moss', 3, { glow: '#9affe0', cap: '#ff6ad0' }),
      [T.DIRT]: G_('#5a3a6a', '#523462', 'soil', 1, { pebble: '#8a6aa0' }),
      [T.FLOOR]: G_('#1e6a5a', '#1a6052', 'glowmoss', 2, { glow: '#b0ffea', cap: '#ffb040' }),
      [T.ROAD]: G_('#6a8a5a', '#608050', 'gravel', 4),
      [T.FLOOR2]: H_('#8a909a', 'metal'),
      [T.FLOOR3]: H_('#f0c020', 'hazard'),
    },
    water: { base: '#2ab890', deep: '#1a9a7a', style: 'goo', bank: '#3a2a4a', foam: '#c0ffe8', glint: '#e0ffa0' },
    bridge: { style: 'metal', color: '#8a909a', rail: '#ff8a20' },
    wall: { style: 'jungle', top: '#1e5a3e', front: '#2a3a2e', frontH: .62, vine: '#3a8a5a', glow: '#9affe0' },
    wall2: { style: 'canopy', top: '#1a7a6a', front: '#0a2a24', frontH: .55, trunk: '#5a3a6a', fruit: '#ff6ad0' },
    wall3: { style: 'rock', top: '#5a4a7a', front: '#3a2e52', frontH: .62 },
  },
  cinder: {
    void: '#140806', minimap: { ground: '#4a3a3a' },
    g: {
      [T.GRASS]: G_('#4a3e3e', '#443838', 'ash', 3, { embers: true }),
      [T.DIRT]: G_('#2e2626', '#282020', 'cracklava', 1),
      [T.FLOOR]: G_('#5a4a44', '#54443e', 'gravel', 2),
      [T.ROAD]: H_('#5a5050', 'flagstone', { grout: '#2a2020', alt2: '#6a5e5a' }),
      [T.FLOOR2]: H_('#8a909a', 'metal'),
      [T.FLOOR3]: H_('#f0c020', 'hazard'),
    },
    water: { base: '#ff6a1a', deep: '#e04a10', style: 'lava', bank: '#2a1a1a', foam: '#ffd040' },
    bridge: { style: 'stone', color: '#4a4040' },
    pit: { base: '#1a0604', face: '#3a2020' },
    wall: { style: 'obsidian', top: '#2a2230', front: '#1e1824', frontH: .62 },
  },
  hive: {
    void: '#0e0612', minimap: { ground: '#5a2a5a' },
    g: {
      [T.GRASS]: G_('#5a2a5e', '#52265a', 'flesh', 3, { vein: '#8a3a7a', glow: '#e070ff' }),
      [T.DIRT]: G_('#3e2040', '#381c3a', 'resin', 1),
      [T.FLOOR]: G_('#6a3466', '#62305e', 'flesh', 2, { vein: '#a04a8a', glow: '#b0ff60' }),
      [T.ROAD]: G_('#7a4a6a', '#704462', 'resin', 4),
      [T.FLOOR2]: H_('#8a909a', 'metal'),
      [T.FLOOR3]: G_('#4a1e4e', '#441a48', 'flesh', 5, { vein: '#c05aff', glow: '#ff5ae0' }),
    },
    water: { base: '#7ac030', deep: '#5aa020', style: 'goo', bank: '#3a1a3a', foam: '#e0ff90', glint: '#f0ffb0' },
    pit: { base: '#08020a', face: '#4a1e4a' },
    bridge: { style: 'wood', color: '#8a5a6a', over: 'pit' },
    wall: { style: 'organic', top: '#4a1a4a', front: '#3a1438', frontH: .64, vein: '#9a3a8a', glow: '#c05aff', drip: '#b0ff60' },
  },
};
// The lair changes every age.
const LAIR = [
  { void: '#0c0a08', floor: ['#6a5638', 'straw', { straw: '#d8b450' }], f2: ['#7a5a3a', 'planks'], f3: ['#5a4a3a', 'soil'], wall: { style: 'cave', top: '#4a4038', front: '#3a3230', frontH: .62 } },
  { void: '#0c0a0a', floor: ['#8a8478', 'flagstone', { grout: '#4a4640' }], f2: ['#8a2a34', 'carpet', { border: '#e0b040' }], f3: ['#7a5a3a', 'planks'], wall: { style: 'stone', top: '#6a645c', front: '#5a5650', frontH: .62 } },
  { void: '#0e0a08', floor: ['#9a7048', 'planks'], f2: ['#2a6a5a', 'carpet', { border: '#e0c070' }], f3: ['#c8b08a', 'checker', { alt2: '#8a7050' }], wall: { style: 'stucco', top: '#7a4a3a', roof: '#6a4a3a', front: '#c8a878', frontH: .62, shutter: '#6a4a2a' } },
  { void: '#0c0a0c', floor: ['#5a5054', 'tiles', { grout: '#3a3236' }], f2: ['#5a5a62', 'grate'], f3: ['#7a5a3e', 'planks'], wall: { style: 'brick', top: '#4a3e3c', front: '#8a4232', mortar: '#b09080', soot: true, frontH: .62 } },
  { void: '#0a0c0e', floor: ['#8a8a88', 'concrete'], f2: ['#4a6a4a', 'carpet', { border: '#c0c0a0' }], f3: ['#f0c020', 'hazard'], wall: { style: 'concrete', top: '#5a5c60', front: '#6a6c70', frontH: .62, lit: '#a0ffa0', glass: '#2a3a3a' } },
  { void: '#080a10', floor: ['#c8ccd4', 'tiles', { grout: '#8a8e98' }], f2: ['#3a4a6a', 'carpet', { border: '#6ad0ff' }], f3: ['#f0c020', 'hazard'], wall: { style: 'metal', top: '#8a90a0', front: '#a0a6b4', frontH: .62, stripe: '#f0c020', light: '#6af0ff' } },
  { void: '#04040c', floor: ['#4a5068', 'deck', { glowLine: '#3ae0ff' }], f2: ['#2a2a4a', 'carpet', { border: '#3ae0ff' }], f3: ['#5a3a8a', 'deck', { glowLine: '#c05aff' }], wall: { style: 'hull', top: '#181a26', front: '#50566e', frontH: .62, light: '#6af0ff', window: true } },
];
LAIR.forEach((L, i) => {
  BIOMES['lair_' + i] = {
    void: L.void, minimap: { ground: L.floor[0] },
    g: {
      [T.FLOOR]: { base: L.floor[0], style: L.floor[1], pri: 2, edge: 'soft', patch: true, ...(L.floor[2] || {}) },
      [T.GRASS]: G_('#4a6a34', '#406030', 'grass', 3),
      [T.DIRT]: G_('#5a4a38', '#504230', 'soil', 1),
      [T.ROAD]: { base: L.f3[0], style: L.f3[1], pri: 9, edge: 'hard', patch: false, ...(L.f3[2] || {}) },
      [T.FLOOR2]: { base: L.f2[0], style: L.f2[1], pri: 9, edge: 'hard', patch: false, ...(L.f2[2] || {}) },
      [T.FLOOR3]: { base: L.f3[0], style: L.f3[1], pri: 9, edge: 'hard', patch: false, ...(L.f3[2] || {}) },
    },
    water: { base: '#2a4a6a', deep: '#203a58', style: 'water', bank: '#3a3230', foam: '#a0c0e0' },
    bridge: { style: i >= 4 ? 'metal' : 'wood', color: i >= 4 ? '#7a7a86' : '#8a6034' },
    wall: L.wall,
  };
});
for (const id in BIOMES) registerTileset(id, BIOMES[id]);
