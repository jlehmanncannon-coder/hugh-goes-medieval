// Age 4 economy additions: four Metroburg crimes unlocked by the story (Bootleg Run, Oil Siphon, Pirate Broadcast,
// Parking Racket), four tech nodes (The Persuader, The Sincere Apology, Customer Service Training, Helpdesk Drone),
// the post-Hearts-and-Minds crime bonus, Paperwork's bribe favour and Dr. Wrench's capstone discount.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { TYPE } from '../../econ/crimedata.js';
import { rewardFor } from '../../econ/crimes.js';
import { ageMult } from '../../econ/util.js';
import { TECH_SCALE } from '../../econ/balance.js';
import { A4, toast } from './util.js';

// ------------------------------------------------------------------ crimes
const CR = [
  { id: 'mod_bootleg_run', age: 4, region: 'metroburg', anchor: 'crime_10', type: 'smuggle', cargo: 'crate', name: 'The Bootleg Run', flag: 'a4_bootleg',
    desc: 'Ginger fizz, illegal in all forty districts. The Syndicate charges a fortune. I charge a slightly smaller fortune. Competition!' },
  { id: 'mod_oil_siphon', age: 4, region: 'metroburg', anchor: 'crime_8', type: 'smuggle', cargo: 'barrel', name: 'Oil Siphon', flag: 'a4_oil',
    desc: 'The General\'s pipeline has a leak. The leak is me. Fill a barrel, get it to Dr. Wrench before the patrol notices.' },
  { id: 'mod_pirate_broadcast', age: 4, region: 'metroburg', anchor: 'crime_9', type: 'hack', name: 'Pirate Broadcast', flag: 'a4_pirate',
    desc: 'The cult\'s antenna, my programming. Tonight: twelve minutes of commercials for Helpful Industries. Sponsors pay by the scream.' },
  { id: 'mod_parking_racket', age: 4, region: 'metroburg', anchor: 'crime_7', type: 'racket', client: 'The Parking Authority', name: 'The Parking Racket',
    desc: 'The Parking Authority would hate for something to happen to its meters. I would also hate that. For a fee.' },
];
const rest = R.crimes.hack_bank || Object.values(R.crimes)[0];
for (const c of CR) {
  const T = TYPE[c.type]; if (!T || R.crimes[c.id]) continue;
  R.crimes[c.id] = { ...c, how: T.how, icon: T.icon, heat: T.heat, cooldown: T.cd, estimate() { return rewardFor(this, 1); },
    start(scene) { if (this.flag && !G.flag(this.flag)) { toast('Not yet. The story has to introduce this crime first. Very bureaucratic.'); return false; } return rest.start.call(this, scene); } };
}
// After Hearts and Minds the city WANTS Hugh to win: crimes pay +25%. Paperwork's favour knocks a little heat off each job.
bus.on('crime:completed', ({ id, reward, story }) => {
  if (!A4() || story || !reward) return; const c = R.crimes[id]; if (c?.age !== 4) return;
  if (G.flag('modern_swarm_public') && reward.gold) { const b = Math.round(reward.gold * .25); G.give({ gold: b }, 'a4_fans'); toast(`Fan bonus: +${b} gold ("Go get 'em, robot!")`); }
  if (G.flag('a4_paperwork_favor') && G.state.heat > 0) G.state.heat = Math.max(0, G.state.heat - 6);
});

// ------------------------------------------------------------------ tech
const gold = g => Math.round(g * ageMult(4) * TECH_SCALE[4] / 5) * 5;
const TN = [
  { id: 't4_marksman', name: 'The Persuader', icon: 'rifle', cat: 'weapon', col: 3, row: 0, req: ['t4_grenade'], g: 190, r: 8, o: 4, years: 1, eff: { weapon: 'marksman' },
    desc: 'A marksman rifle that pierces paper cover and builds Pressure fast. Very persuasive. Mostly through walls.' },
  { id: 't4_launcher', name: 'The Sincere Apology', icon: 'bomb', cat: 'weapon', col: 4, row: 0, req: ['t4_marksman'], g: 230, r: 10, o: 4, years: 1, eff: { weapon: 'launcher' },
    desc: 'A rocket launcher. Destroys cover, Breaks squads, apologises to the paperwork. Ammo: rockets (rest stops print two).' },
  { id: 't4_composure', name: 'Customer Service Training', icon: 'heart', cat: 'body', col: 2, row: 1, req: ['t4_firstaid'], g: 160, r: 6, years: 1, eff: { maxHp: 20 },
    desc: '+20 HP, and incoming fire rattles me 30% less. "Your bullet is important to us. Please hold."' },
  { id: 't4_helpdesk', name: 'Helpdesk Drone', icon: 'chip', cat: 'crime', col: 3, row: 3, req: ['t4_sheets'], g: 180, r: 7, o: 3, years: 1,
    desc: 'Press V: a friendly drone joins the fight for 18 seconds, then kamikazes into the nearest problem. Ticket closed.' },
];
for (const t of TN) if (!R.tech[t.id]) R.tech[t.id] = { id: t.id, age: 4, name: t.name, icon: t.icon, cat: t.cat, col: t.col, row: t.row, req: t.req, cost: { gold: gold(t.g), oil: t.r, ...(t.o ? { coal: t.o } : {}) }, years: t.years, desc: t.desc, eff: t.eff || null, bonus: null, capstone: false };

// Dr. Wrench's discount on the capstone (side mission "Horizontal Thinking")
function wrenchDiscount() {
  const t = R.tech.t4_cap; if (!t || t.__a4disc || !G.flag('a4_wrench_discount')) return;
  t.__a4disc = true; for (const k in t.cost) t.cost[k] = Math.round(t.cost[k] * .8);
}
bus.on('flag:set', ({ name }) => { if (name === 'a4_wrench_discount') wrenchDiscount(); });
bus.on('game:loaded', wrenchDiscount); bus.on('region:entered', wrenchDiscount);
export { CR };
