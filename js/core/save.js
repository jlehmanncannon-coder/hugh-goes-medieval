// Save system: 3 localStorage slots + portable save codes (copy/paste).
import { R } from './registry.js';
import { G } from './game.js';
import { bus } from './bus.js';

export const SAVE_VERSION = 1;
const KEY = slot => `hugh.save.v1.slot${slot}`;

export function newState() {
  const s = {
    version: SAVE_VERSION, created: Date.now(), savedAt: 0, slot: 0,
    age: 0,              // index into R.ages
    year: 1066,          // in-world calendar; econ/story advance it
    gold: 0, res: {},    // resources by id
    heat: 0,             // 0..100 wanted level (econ)
    notoriety: 0,        // lifetime warlord reputation (econ/story)
    tech: {},            // techId -> true
    flags: {},           // story flags
    missions: {},        // missionId -> { status:'active'|'done'|'failed', step, data }
    crimes: {},          // crimeId -> { done: n, cooldownUntil }
    crew: {},            // crewId -> { recruited:true, level, assigned }
    lair: { buildings: {} },
    player: {
      maxHp: 100, maxStamina: 100, flasks: 3, maxFlasks: 3,
      weapons: ['fists'], equipped: ['fists'], ammo: {}, upgrades: {}, items: {},
    },
    region: 'lair', spawn: 'default',   // where to load in
    checkpoint: null,                     // { region, x, y }
    droppedLoot: null,                    // { region, x, y, gold } soulslike corpse-run
    stats: { playTime: 0, kills: 0, deaths: 0, crimes: 0, earned: {}, ageTimes: [] },
  };
  for (const fn of R.stateInit) { try { fn(s); } catch (e) { console.error(e); } }
  return s;
}

function migrate(s) {
  const base = newState();
  // fill any missing fields from defaults (shallow + one level)
  for (const k in base) {
    if (s[k] === undefined) s[k] = base[k];
    else if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) for (const k2 in base[k]) if (s[k][k2] === undefined) s[k][k2] = base[k][k2];
  }
  for (const fn of R.migrations) { try { fn(s); } catch (e) { console.error(e); } }
  s.version = SAVE_VERSION;
  return s;
}

export function saveGame(slot = G.state?.slot ?? 0) {
  if (!G.state) return false;
  G.state.slot = slot; G.state.savedAt = Date.now();
  bus.emit('save:before', G.state);
  try { localStorage.setItem(KEY(slot), JSON.stringify(G.state)); bus.emit('save:done', slot); return true; }
  catch (e) { console.warn('save failed', e); return false; }
}
export function loadSlot(slot) {
  try { const raw = localStorage.getItem(KEY(slot)); if (!raw) return null; return migrate(JSON.parse(raw)); } catch (e) { console.warn(e); return null; }
}
export function slotInfo(slot) {
  try { const raw = localStorage.getItem(KEY(slot)); if (!raw) return null; const s = JSON.parse(raw); return { age: s.age, year: s.year, gold: s.gold, playTime: s.stats?.playTime || 0, savedAt: s.savedAt }; } catch { return null; }
}
export function deleteSlot(slot) { try { localStorage.removeItem(KEY(slot)); } catch {} }
export function storageAvailable() { try { localStorage.setItem('hugh.t', '1'); localStorage.removeItem('hugh.t'); return true; } catch { return false; } }

// Save codes: "HUGH1:" + base64(utf8 json) + "." + checksum
function sum(str) { let h = 7; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h.toString(36); }
export function exportCode(state = G.state) {
  const json = JSON.stringify(state);
  const u = new TextEncoder().encode(json); let bin = '';
  for (let i = 0; i < u.length; i += 8192) bin += String.fromCharCode(...u.subarray(i, i + 8192));
  const b64 = btoa(bin);
  return `HUGH1:${b64}.${sum(b64)}`;
}
export function importCode(code) {
  const m = /^HUGH1:([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(code.trim().replace(/\s+/g, ''));
  if (!m) throw new Error("That doesn't look like a Hugh save code.");
  if (sum(m[1]) !== m[2]) throw new Error('Save code is damaged (checksum mismatch). Copy the whole thing.');
  const bytes = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0));
  return migrate(JSON.parse(new TextDecoder().decode(bytes)));
}
// Autosave every 45s of play and on checkpoint/major events.
let lastAuto = 0;
export function autosaveTick() { if (G.state && G.time - lastAuto > 45) { lastAuto = G.time; saveGame(); } }
for (const evt of ['checkpoint:rest', 'tech:researched', 'mission:completed', 'age:advanced', 'boss:defeated', 'region:entered']) bus.on(evt, () => { lastAuto = G.time; saveGame(); });
