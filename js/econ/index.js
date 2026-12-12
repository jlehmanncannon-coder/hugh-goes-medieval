// econ module: tech tree, calendar/score, heat, crimes, lair buildings, crew, shop/fence.
import { R } from '../core/registry.js';
R.stateInit.push(s => {
  s.econ = { yearFrac: 0, incomeT: 0, incomeCarry: {}, protection: {}, crimeLog: [], plots: {}, seenTips: {} };
});
R.migrations.push(s => {
  if (!s.econ) s.econ = {};
  const d = { yearFrac: 0, incomeT: 0, incomeCarry: {}, protection: {}, crimeLog: [], plots: {}, seenTips: {} };
  for (const k in d) if (s.econ[k] === undefined) s.econ[k] = d[k];
});
import './util.js';
import './stats.js';
import './systems.js';
import './tech.js';
import './icons.js';
import './techscreen.js';
import './buildings.js';
import './crew.js';
import './shop.js';
import './minigames.js';
import './crimes.js';
import './lair.js';
