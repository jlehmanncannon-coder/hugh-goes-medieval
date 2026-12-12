// CANON: the shared ID manifest every module agrees on. Change only with care.
import { R } from './registry.js';
// Seven ages. `region` is the main open region of that age; `boss` gates advancement.
export const AGES = [
  { id: 'muck',       name: 'The Muck Ages',        years: [1066, 1250], region: 'bogmire',     boss: 'gristlemaw',    resource: 'timber',    color: '#7a9a3a', weaponTier: 'melee' },
  { id: 'feudal',     name: 'The Feudal Bit',        years: [1250, 1450], region: 'castlereach', boss: 'baron_bastion', resource: 'iron',      color: '#9a6a3a', weaponTier: 'crossbow' },
  { id: 'renaissance',name: 'The Renaissance-ish',   years: [1450, 1700], region: 'vellenza',    boss: 'maestro_volo',  resource: 'saltpeter', color: '#b8577a', weaponTier: 'blackpowder' },
  { id: 'industrial', name: 'The Smoggening',        years: [1700, 1900], region: 'smogport',    boss: 'iron_matron',   resource: 'coal',      color: '#6a6a7a', weaponTier: 'revolver' },
  { id: 'modern',     name: 'The Modern Era (Beta)', years: [1900, 1990], region: 'metroburg',   boss: 'general_tantrum', resource: 'oil',     color: '#3a7ab8', weaponTier: 'rifle' },
  { id: 'space',      name: 'The Space Race',        years: [1990, 2100], region: 'launchpad',   boss: 'rival_rocket',  resource: 'silicon',   color: '#3ab8b0', weaponTier: 'laser' },
  { id: 'galactic',   name: 'The Galactic Campaign', years: [2100, 2300], region: 'starmap',     boss: 'swarm_overmind', resource: 'xenite',   color: '#9a3ab8', weaponTier: 'plasma' },
];
AGES.forEach((a, i) => { a.index = i; R.ages[i] = a; });
export const RESOURCES = [
  { id: 'timber', name: 'Timber', age: 0, color: '#a0703a' },
  { id: 'iron', name: 'Iron', age: 1, color: '#9aa4b0' },
  { id: 'saltpeter', name: 'Saltpeter', age: 2, color: '#f0eadc' },
  { id: 'coal', name: 'Coal', age: 3, color: '#3a3440' },
  { id: 'oil', name: 'Oil', age: 4, color: '#1a1a24' },
  { id: 'silicon', name: 'Silicon', age: 5, color: '#7ad0e0' },
  { id: 'xenite', name: 'Xenite', age: 6, color: '#c05aff' },
];
for (const r of RESOURCES) R.resources[r.id] = r;
// Region ids: 'lair' (hub, evolves each age) + each age's region above + 'starmap' scene with planet regions 'planet_*'.
