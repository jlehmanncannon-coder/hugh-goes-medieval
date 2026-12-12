// TEST ONLY — not imported by the game. Headless tests load it with dynamic import().
// Registers region `test_arena_bosses`: an open walled room with a ~20-tile wide arena.
import { R } from '../../core/registry.js';
import { TileMap, T, TILE } from '../../core/map.js';
R.regions.test_arena_bosses = { id: 'test_arena_bosses', name: 'Boss Test Arena (test only)', age: 0, biome: 'default', test: true, build(scene) {
  const m = scene.map = new TileMap(34, 30, 'default', T.WALL);
  m.fillCircle(17, 15, 11, T.FLOOR); m.fillCircle(17, 15, 4, T.FLOOR2);
  scene.anchors.boss_arena = { x: 17 * TILE, y: 15 * TILE };
  scene.spawns.default = scene.anchors.default = { x: 17 * TILE, y: 22 * TILE };
} };
