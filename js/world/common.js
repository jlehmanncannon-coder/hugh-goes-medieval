// Shared region-dressing helpers.
import { T } from './util.js';

// six NPC anchors spread around a town centre (snapped to free walkable tiles)
export function standardNPCs(B, cx, cy, offs = [[-7, 2], [7, 2], [-10, -6], [10, -6], [-4, 9], [5, 9]]) {
  offs.forEach(([dx, dy], i) => B.anchor('npc_' + (i + 1), cx + dx, cy + dy));
}
// lamps along streets, plaza centrepiece, stalls, benches, barrels
export function decorTown(B, cx, cy, o = {}) {
  const { ys = [cy - 7, cy, cy + 7], span = 13 } = o;
  if (o.well) B.place('well', cx, cy - 2) || B.place('well', cx + 2, cy - 2);
  if (o.fountain) B.place('fountain', cx, cy - 1) || B.place('fountain', cx + 3, cy - 1);
  if (o.statue) B.place('statue', cx + 3, cy - 2, o.statue);
  for (let k = 0; k < (o.stalls || 0); k++) { const x = cx + [-3, 3, -2, 2, 0][k % 5], y = cy + (k < 2 ? 3 : -2) + (k >= 4 ? 4 : 0); B.place('stall', x, y, {}, false); }
  if (o.lamp) for (const y of ys) for (let x = cx - span + 2; x <= cx + span - 2; x += 5) { B.place('lamp', x, y + 2, o.lampOpts || {}, false); }
  for (const col of (o.banners || [])) { B.place('banner', cx - 5, cy - 2, { color: col }, false); B.place('banner', cx + 5, cy - 2, { color: col }, false); }
  for (let k = 0; k < (o.benches || 0); k++) B.place('bench', cx - 4 + k * 4, cy + 3, {}, false);
  for (let k = 0; k < 10; k++) { const y = ys[(B.rng() * ys.length) | 0] + 2, x = cx + Math.round((B.rng() - .5) * span * 2); if (B.get(x, y) !== T.ROAD) B.put(B.rng() < .5 ? 'barrel' : 'crate', x, y, {}, false); }
}
export function nodesIn(B, res, n, o = {}) { return B.scatter('node', n, { ...o, opts: { res } }); }
