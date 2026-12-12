// Story utilities: state helpers, authoring DSL for dialogue (D) and missions (M), and a
// serial queue so dialogues/cutscenes never overlap.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';

// ---- persistent story state ----
R.stateInit.push(s => {
  s.story = { codex: {}, seen: {}, tracked: null, barkSeen: {}, rich: 0, snoozes: 0, talked: {}, started: false };
});
R.migrations.push(s => { if (!s.story) s.story = { codex: {}, seen: {}, tracked: null, barkSeen: {}, rich: 0, snoozes: 0, talked: {}, started: true }; });
export const S = () => G.state?.story || (G.state ? (G.state.story = { codex: {}, seen: {}, tracked: null, barkSeen: {}, rich: 0, snoozes: 0, talked: {}, started: true }) : {});
export const flag = (n, v) => G.state ? G.flag(n, v) : undefined;

// ---- serial queue for modal story presentation ----
let chain = Promise.resolve(); let depth = 0;
export function enqueue(fn) {
  depth++;
  const p = chain.then(() => fn()).catch(e => console.error('[story]', e)).finally(() => depth--);
  chain = p; return p;
}
export const storyBusy = () => depth > 0;

// ---- text helpers ----
export const fmt = n => Math.round(n).toLocaleString('en-US');
export function vars(text) {
  if (!G.state || text == null) return text;
  return String(text).replace(/\{(\w+)\}/g, (m, k) => {
    const s = G.state;
    switch (k) {
      case 'gold': return fmt(s.gold);
      case 'year': return s.year;
      case 'left': return Math.max(0, 2300 - s.year);
      case 'age': return R.ages[s.age]?.name || '';
      case 'snooze': return snoozeText();
      case 'crimes': return fmt(s.stats.crimes);
      case 'deaths': return fmt(s.stats.deaths);
      case 'kills': return fmt(s.stats.kills);
      case 'snoozes': return fmt((s.story?.snoozes || 0) + (s.stats.crimes || 0) + 3);
      default: return m;
    }
  });
}
// the Ethics Subroutine snooze length grows every age
const SNOOZES = ['5 minutes', '1 hour', '1 week', '1 fiscal year', '1 decade', '1 century', 'until the heat death of the universe'];
export function snoozeText(age = G.age) { return SNOOZES[Math.min(age, SNOOZES.length - 1)]; }

// ---- dialogue DSL ----
// D(id, speaker, script, extra). Script: one line per row: `who(mood): text`. `who` may be
// hugh, npc (= speaker), narr, ethics, swarm, or any npc id. Rows starting with `>` continue the previous line.
const LINE = /^([a-z0-9_]+)(?:\(([a-z]+)\))?:\s*(.*)$/i;
export function parseScript(script, speaker) {
  const out = [];
  for (let raw of String(script).split('\n')) {
    raw = raw.trim(); if (!raw) continue;
    if (raw.startsWith('>') && out.length) { out[out.length - 1].text += ' ' + raw.slice(1).trim(); continue; }
    const m = LINE.exec(raw);
    if (!m) { out.push({ who: 'narr', text: raw }); continue; }
    let who = m[1]; if (who === 'npc') who = speaker || 'narr';
    out.push({ who, mood: m[2], text: m[3] });
  }
  return out;
}
export function D(id, speaker, script, extra = {}) {
  const def = { id, speaker, lines: typeof script === 'string' ? parseScript(script, speaker) : script, ...extra };
  R.dialogue[id] = def; return def;
}
// open a dialogue (returns promise when closed)
export function say(idOrDef, opts) {
  const d = R.screens.dialogue; if (!d) return Promise.resolve();
  if (!idOrDef) return Promise.resolve();
  if (typeof idOrDef === 'string') return d.open({ id: idOrDef, ...opts });
  return d.open({ ...idOrDef, ...opts });
}
// quick inline: line('hugh','smug','text')
export const line = (who, mood, text) => ({ who, mood, text });

// ---- mission DSL ----
export function M(def) {
  def.steps = (def.steps || []).map(normStep);
  R.missions[def.id] = def; return def;
}
const STEP_TYPES = ['interact', 'talk', 'goto', 'kill', 'collect', 'crime', 'boss', 'research', 'flag', 'event', 'gold', 'recruit', 'wait'];
function normStep(s) {
  if (s.type) return s;
  for (const t of STEP_TYPES) if (s[t] !== undefined) { s.type = t; s.target = s[t]; return s; }
  console.warn('[story] step without type', s); s.type = 'wait'; return s;
}

// ---- misc ----
export function grantWeapon(id) {
  if (!G.state) return;
  if (R.weaponsApi?.grant) { try { R.weaponsApi.grant(id); return; } catch (e) { console.error(e); } }
  const p = G.state.player; if (!p.weapons.includes(id)) p.weapons.push(id); if (p.equipped.length < 4 && !p.equipped.includes(id)) p.equipped.push(id);
  bus.emit('weapon:gained', { id });
}
export function recruit(id) {
  if (!G.state) return;
  if (R.crewApi?.recruit) { try { R.crewApi.recruit(id); } catch (e) { console.error(e); } }
  else { G.state.crew[id] = G.state.crew[id] || { recruited: true, level: 1 }; }
  G.state.crew[id] = G.state.crew[id] || { recruited: true, level: 1 };
  bus.emit('crew:recruited', { id });
}
export const hasCrew = id => !!(R.crewApi?.has ? R.crewApi.has(id) : G.state?.crew?.[id]);
export function pick(arr, rng = Math.random) { return arr[Math.floor(rng() * arr.length)]; }
export function wait(ms) { return new Promise(r => setTimeout(r, ms)); }
