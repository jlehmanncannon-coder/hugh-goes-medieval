// ============================================================================================================
// ECONOMY PACING MODEL (pure data; imported by util.js and by the headless sim js/econ/sim.mjs)
// ------------------------------------------------------------------------------------------------------------
// Target: each age takes ~15–25 min for a first-time player (story missions + boss + crimes + exploring).
//
// Gold scale: everything gold-denominated is written in "age-0 units" and multiplied by AGE_MULT[age] = 2.5^age.
//   This matches the enemies module (goldFor(age) = [2,8] * 2.5^age), so kill loot, crime takes, building income,
//   shop prices and tech costs stay proportional in every age. Late-game numbers get big on purpose (it's funny).
//
// Income sources per age (age-0 units, decent player, ~20 min):
//   kills      ~2.5 kills/min * ~6g (guards/mini-bosses pay more)            ≈ 300g   + ~0.3 resource/kill
//   crimes     4–6 crime sites, 120–300 s cooldowns; ~1 attempt / 2 min,       ≈ 900g   + 40–70 resources
//              ~85% success, first completion pays x1.25, repeats x0.8
//   lair       1–2 income buildings (9–80g/min each, before upgrades)         ≈ 200–300g
//   racket     protection income 1.5g/min per shaken-down shop                 ≈ 30–60g
//   TOTAL                                                                       ≈ 1400–1600g
// Spending per age (age-0 units, before research discounts):
//   tech tree  12–13 nodes ≈ 1650–2300g x TECH_SCALE[age] + 75–100 of the age resource (+ older resource)
//   capstone path (capstone + its prerequisites) ≈ 1150–1500g, capstone alone 420–600g + 22–30 resource
//   buildings  70–280g each, upgrades x2.2 / x4
// => A decent player affords the capstone path plus ~half to three quarters of the rest each age; a thorough
//    player who does every crime twice and builds income buildings can clear the whole tree.
//    Research discounts (techs/crew/buildings, capped at 45%) offset rising costs later.
//
// Calendar: tech nodes advance the year (sum ≈ 870 years over 89 nodes, discounted up to 40% by "progress" perks),
//   plus 1 year per 45 s of play, plus 3 years per death ("repairs"). Swarm ETA = 2300. Sim results (sim.mjs, 20 runs):
//     speedy (capstone path only, ~125 min total)      → wins ≈ 1930
//     decent (buys most of the tree, ~150 min, ~20 deaths) → wins ≈ 2090
//     sloppy (slow, 60% crime success, ~55 deaths)       → wins ≈ 2270, cutting it close
//   Minutes per age to afford the capstone (decent): ~20 / 25 / 24 / 20 / 20 / 15 / 15. Past 2300 the game continues
//   (no hard fail); story reads G.state.year as the score.
// Run `node js/econ/sim.mjs` for the numbers.
// ============================================================================================================
export const AGE_MULT = [0, 1, 2, 3, 4, 5, 6].map(a => Math.round(Math.pow(2.5, a) * 100) / 100);
export const PASSIVE_SECONDS_PER_YEAR = 300; // retuned for long full-content runs (~25h fits before 2300)
export const DEATH_YEARS = 3;
// Per-age multiplier on tech gold costs (on top of AGE_MULT): early ages are cheaper so the first hour flows,
// later ages lean on bigger incomes (lair buildings, protection, research discounts).
export const TECH_SCALE = [.7, .65, .9, 1, 1.25, 1.45, 1.6];
// Income-building gold per minute per level (age-0 units) used by the sim; keep in sync with buildings.js.
export const SIM_INCOME_BUILDINGS = [9, 14, 22, 36, 62, 80, 120];
export const SIM_KILL_GOLD = 6;
