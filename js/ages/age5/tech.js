// Age 5 tech additions: the zero-G kit. Rocketry nodes (marked ROCKETRY) also push the Race Board (+5 Hugh progress).
import { R } from '../../core/registry.js';

const base = R.tech.t5_laserp?.cost?.gold || 12745; // keep prices in this age's economy
const g = k => Math.round(base * k / 5) * 5;
const N = (id, col, row, name, icon, cat, req, k, si, oil, years, desc, eff = null, bonus = null) =>
  (R.tech[id] = { id, age: 5, name, icon, cat, col, row, req, cost: { gold: g(k), silicon: si, ...(oil ? { oil } : {}) }, years, desc, eff, bonus, capstone: false });

N('t5_vents', 2, 2, 'Polite Overclock Vents', 'dish', 'weapon', ['t5_laserp'], 1.5, 5, 3, 5,
  'The perfect-vent band widens to 50-80 heat. My lasers now exhale with the confidence of a man who has finished his taxes.');
N('t5_thruster', 3, 0, 'Thruster Pack Mk II', 'rocket', 'body', ['t5_lowg'], 1.8, 7, 4, 6,
  'ROCKETRY. +20% thrust, burst and jet-hop height. It came with a manual. The manual came with a smaller thruster pack.');
N('t5_magboots2', 3, 1, 'Mag-Boots (Firm Handshake)', 'boot', 'body', ['t5_lowg'], 1.6, 6, 3, 5,
  'Bracing reaches twice as far and Perfect Docks are easier to time. My feet now have opinions about metal.');
N('t5_cablepro', 3, 2, 'Courtesy Cable Pro', 'magnet', 'crime', ['t5_tractor'], 1.7, 6, 3, 5,
  'Cable range 280 -> 360. Now with a little bow on the end, so the people I yank know it is a gift.');
N('t5_retro', 3, 3, 'Retro-Rockets', 'rocket', 'logi', ['t5_reuse'], 1.9, 7, 4, 6,
  'ROCKETRY. Retro-burns (dodge with no direction in zero-G) cost no stamina. Going backwards, but professionally.');
N('t5_cooling', 2, 4, 'Radiator Fins (Decorative, Also Real)', 'flask', 'weapon', ['t5_vents'], 1.6, 6, 3, 5,
  'Weapons shed heat almost twice as fast in vacuum. I look like a very aggressive stegosaurus.');
N('t5_orbital', 3, 4, 'Orbital Mechanics', 'planet', 'logi', ['t5_retro'], 2.0, 8, 4, 6,
  'ROCKETRY. +15% zero-G cruising speed, research 3% cheaper. I did the math. Then I did it in a spiral.', null, { research: .03 });
N('t5_dampers', 4, 4, 'Inertial Dampers', 'heart', 'body', ['t5_magboots2', 't5_orbital'], 2.1, 8, 4, 6,
  'ROCKETRY. Halves the damage I take from splatting into walls myself. The walls are still very upset.', { maxHp: 30 });

export const ROCKETRY = ['t5_reuse', 't5_uplink', 't5_thruster', 't5_retro', 't5_orbital', 't5_dampers'];
