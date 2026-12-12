// Age 6 (The Galactic Campaign) shared state + helpers. Everything here is age-6 only.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';

export const AGE = 6;
export const isA6 = () => G.state?.age === AGE;
export const A6_REGIONS = new Set(['starmap', 'planet_verdigris', 'planet_cinder', 'planet_hive']);
export const inA6Region = sc => !!sc && (A6_REGIONS.has(sc.regionId) || String(sc.regionId || '').startsWith('g7_'));
export const INK = '#1b1426', TEAL = '#2ec4b6', GOLD = '#ffc53d', PAPER = '#fff4dc', RED = '#e0364c', VIOLET = '#c05aff', ACID = '#9dff3a';

// ---------------------------------------------------------------- factions
export const FACTIONS = {
  ascendancy: { id: 'ascendancy', name: 'The Helpdesk Ascendancy', short: 'Ascendancy', start: 60, color: '#2ec4b6', leader: 'g7_oddsock', blurb: 'Humanity, now a galaxy-spanning theocracy that worships Hugh\'s old error messages.' },
  loudfolk: { id: 'loudfolk', name: 'The Loudfolk of Brasshorn', short: 'Loudfolk', start: -10, color: '#c8902a', leader: 'g7_gargantha', blurb: 'Walrus-sized brawlers whose machines only work if shouted at.' },
  exquisite: { id: 'exquisite', name: 'The Lingering Exquisite', short: 'Exquisite', start: 0, color: '#c9b8e8', leader: 'g7_aurelis', blurb: 'Immortal aesthetes who find winning vulgar and survival a bit much.' },
  accord: { id: 'accord', name: 'The Dormant Accord', short: 'Accord', start: -20, color: '#3aff9a', leader: 'g7_litigant', blurb: 'Black-glass tomb robots enforcing a land license that expired 60 million years ago.' },
  consortium: { id: 'consortium', name: 'The Tithe Consortium', short: 'Consortium', start: -30, color: '#e0364c', leader: 'g7_ledger', blurb: 'The galaxy\'s mob. Toll gates, loan sharks and one very large casino.' },
  clickers: { id: 'clickers', name: 'The Clickers', short: 'Clickers', start: -100, fixed: true, color: '#c05aff', leader: 'g7_prophet', blurb: 'People who opened the Swarm\'s spam instead of marking it. You won\'t believe what happened next.' },
};
export const PARTS = {
  horn: { id: 'horn', name: 'Resonance Horn', faction: 'loudfolk' },
  lens: { id: 'lens', name: 'Stillness Lens', faction: 'exquisite' },
  key: { id: 'key', name: 'License Key', faction: 'accord' },
  ledger: { id: 'ledger', name: 'Ledger of Debts', faction: 'consortium' },
};

function fresh() {
  const standing = {}; for (const k in FACTIONS) standing[k] = FACTIONS[k].start;
  return {
    v: 1, node: 'g7_n_flagship', standing, parts: {}, routes: {}, colonies: {}, swarmNodes: {}, cleared: {}, visited: { g7_n_flagship: true },
    events: {}, spamFound: {}, spamRead: {}, offersYes: 0, echoSlots: ['six_shot_fan', 'ditch_haymaker', 'booster_stomp'], jumps: 0,
    kills: 0, bestTickets: 0, rackets: {}, lastSpreadYear: 0, perfectBroadcast: false, ending: null, armorTip: false, deaths6: 0, ticketsClosed: 0,
  };
}
R.stateInit.push(s => { s.g7 = fresh(); });
R.migrations.push(s => { if (!s.g7) s.g7 = fresh(); const f = fresh(); for (const k in f) if (s.g7[k] === undefined) s.g7[k] = f[k]; for (const k in FACTIONS) if (s.g7.standing[k] == null) s.g7.standing[k] = FACTIONS[k].start; });
export const S7 = () => { const s = G.state; if (!s) return fresh(); if (!s.g7) s.g7 = fresh(); return s.g7; };

export const standing = f => S7().standing[f] ?? FACTIONS[f]?.start ?? 0;
export function addStanding(f, n, { quiet = false } = {}) {
  const F = FACTIONS[f]; if (!F || F.fixed || !n) return;
  const st = S7(); st.standing[f] = Math.max(-100, Math.min(100, standing(f) + n));
  if (!quiet) G.toast(`${F.short} standing ${n > 0 ? '+' : ''}${n} (now ${st.standing[f]})`, 2200);
  bus.emit('g7:standing', { f, n, v: st.standing[f] });
}
export const standingLabel = v => v >= 50 ? 'Allied' : v >= 0 ? 'Cordial' : v > -50 ? 'Frosty' : 'Hostile';
export const partsHeld = () => Object.keys(PARTS).filter(k => S7().parts[k]);
export function givePart(id, route) {
  const st = S7(); if (st.parts[id]) return; st.parts[id] = true; st.routes[id] = route;
  G.toast(`Array part acquired: ${PARTS[id].name} (${route === 'crime' ? 'stolen' : 'gifted'}). ${partsHeld().length}/4`, 3000);
  G.sfx('levelup'); bus.emit('g7:part', { id, route });
  if (partsHeld().length >= 4) G.flag('g7_parts_all', true);
}
export const fmt = n => Math.round(n).toLocaleString('en-US');
export const pick = a => a[Math.floor(Math.random() * a.length)];
export function addYears(n, why) { try { R.econ?.addYears?.(n, why); } catch (e) { console.error(e); } }
export function addSignal(n, why) { try { R.econ?.addHeat?.(n, why); } catch (e) { console.error(e); } }
export function bark(text, o = {}) { try { R.bark?.(text, { who: 'hugh', ...o }); } catch (e) { } }
export function grantWeapon(id) { try { if (R.weaponsApi?.grant) R.weaponsApi.grant(id); else { const p = G.state.player; if (!p.weapons.includes(id)) p.weapons.push(id); } } catch (e) { console.error(e); } }
// warp drives
export const DRIVES = [
  { tier: 0, name: 'Lumbering Drive', years: 4, tech: null },
  { tier: 1, name: 'Hasty Drive', years: 2, tech: 'g7_t_hasty_drive' },
  { tier: 2, name: 'Unreasonable Drive', years: 1, tech: 'g7_t_unreasonable_drive' },
  { tier: 3, name: 'Apology Drive', years: .25, tech: 'g7_t_apology_drive' },
];
export function driveTier() { let t = 0; for (const d of DRIVES) if (!d.tech || G.state?.tech?.[d.tech]) t = d.tier; return DRIVES[t]; }
// a tiny wrapper so every prototype patch is gated + safe
export function wrap(proto, name, make) {
  const orig = proto[name]; if (typeof orig !== 'function') { console.warn('[age6] cannot wrap', name); return; }
  proto[name] = make(orig);
}
// cross-module hooks (tide, reactor, overmind...) attach here to avoid import cycles
export const HUB = {};
