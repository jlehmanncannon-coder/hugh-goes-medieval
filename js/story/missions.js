// Mission engine: data-driven missions (R.missions), progress in G.state.missions, objective tracking
// (R.objective), quest-giver markers, story objects for `interact` steps, and age progression hooks.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { Entity } from '../core/entity.js';
import { dist, hashStr, makeRng } from '../core/math.js';
import { S, say, parseScript, grantWeapon, recruit, hasCrew, fmt, enqueue } from './util.js';
import { INK, GOLD, TEAL, RED, circ, ell, rrect, poly, line, stick, shade } from './draw.js';

const MS = () => G.state.missions;
export const mstate = id => G.state?.missions?.[id];
export const isDone = id => mstate(id)?.status === 'done';
export const isActive = id => mstate(id)?.status === 'active';
const ageRegion = (age = G.age) => R.ages[age]?.region;

export function sayAny(x, speaker) {
  if (!x) return Promise.resolve();
  if (typeof x === 'function') return sayAny(x(G.state), speaker);
  if (typeof x === 'string') { if (R.dialogue[x]) return say(x); return say({ speaker, lines: parseScript(x, speaker) }); }
  return say(x);
}
export function available(m) {
  if (!G.state || mstate(m.id)) return false;
  if (m.age != null && G.age < m.age) return false;
  if (m.maxAge != null && G.age > m.maxAge) return false;
  if (m.requires) for (const r of [].concat(m.requires)) { if (R.missions[r] ? !isDone(r) : !G.flag(r)) return false; }
  if (m.when && !m.when(G.state)) return false;
  return true;
}
export function activeList() { if (!G.state) return []; return Object.keys(MS()).filter(id => MS()[id].status === 'active' && R.missions[id]).map(id => R.missions[id]); }
export function curStep(m) { const s = mstate(m.id); return s && s.status === 'active' ? m.steps[s.step] : null; }

export function startMission(id, { silent = false } = {}) {
  const m = R.missions[id]; if (!m || !G.state) return false;
  if (mstate(id)) return false;
  MS()[id] = { status: 'active', step: 0, n: 0, t: G.state.stats.playTime };
  if (m.main || !S().tracked || !isActive(S().tracked)) S().tracked = id;
  bus.emit('mission:started', { id });
  if (!silent) { G.toast(`${m.main ? '★ Main mission' : '◆ Side mission'}: ${m.title}`); G.sfx('ui_open'); }
  sayAny(m.onStart, m.giver);
  enterStep(m, 0);
  return true;
}
function enterStep(m, i) {
  const s = mstate(m.id); s.step = i; s.n = 0; s.t = G.state.stats.playTime;
  const st = m.steps[i]; if (!st) return completeMission(m.id);
  if (st.start) sayAny(st.start, m.giver);
  try { st.onStart?.(G.scene); } catch (e) { console.error(e); }
  if (G.scene?.kind === 'world') prepareStep(G.scene, m, st, true);
  setTimeout(() => { pollStep(m); updateObjective(); }, 0);
}
export function advance(m, { skipSay = false } = {}) {
  const s = mstate(m.id); if (!s || s.status !== 'active') return;
  const st = m.steps[s.step]; s.advancing = true;
  if (!skipSay && st.say && st.type !== 'talk') sayAny(st.say, st.type === 'talk' ? st.target : m.giver);
  try { st.action?.(G.scene); } catch (e) { console.error(e); }
  if (st.reward) giveReward(st.reward);
  s.advancing = false;
  bus.emit('mission:step', { id: m.id, step: s.step });
  if (s.step + 1 < m.steps.length) { G.sfx('pickup'); enterStep(m, s.step + 1); }
  else completeMission(m.id);
  updateObjective();
  if (G.scene?.kind === 'world') R.storyApi.refreshNPCs?.(G.scene);
}
export function completeMission(id) {
  const m = R.missions[id], s = mstate(id); if (!m || !s || s.status === 'done') return;
  s.status = 'done'; s.doneAt = G.state.stats.playTime;
  if (S().tracked === id) S().tracked = null;
  if (m.reward) giveReward(m.reward, true);
  G.toast(`✔ Mission complete: ${m.title}`); G.sfx('levelup');
  sayAny(m.onComplete, m.giver);
  try { m.onDone?.(G.scene); } catch (e) { console.error(e); }
  bus.emit('mission:completed', { id });
  for (const n of [].concat(m.next || [])) if (R.missions[n] && available(R.missions[n]) && R.missions[n].auto !== false) startMission(n);
  if (G.scene?.kind === 'world') R.storyApi.refreshNPCs?.(G.scene);
  updateObjective();
}
export function giveReward(r, announce = false) {
  const bundle = {}; let parts = [];
  for (const k in r) {
    const v = r[k];
    if (k === 'weapon' || k === 'weapons') for (const w of [].concat(v)) { grantWeapon(w); parts.push(R.weapons[w]?.name || w); }
    else if (k === 'crew') for (const c of [].concat(v)) recruit(c);
    else if (k === 'flag' || k === 'flags') for (const f of [].concat(v)) G.flag(f, true);
    else if (k === 'notoriety') G.state.notoriety = (G.state.notoriety || 0) + v;
    else if (typeof v === 'number') { bundle[k] = v; parts.push(k === 'gold' ? `${fmt(v)} gold` : `${v} ${R.resources[k]?.name || k}`); }
  }
  if (Object.keys(bundle).length) G.give(bundle, 'mission');
  if (announce && parts.length) G.toast('Reward: ' + parts.join(', '));
}

// ---------- step matching ----------
function matchEnemy(target, e) {
  if (typeof target === 'number' || target === '*' || target == null) return true;
  const kind = e.kind || e.type || '';
  for (const t of [].concat(target)) {
    if (t.startsWith('tag:')) { if (e.tags?.has(t.slice(4))) return true; }
    else if (t.endsWith('*')) { if (kind.startsWith(t.slice(0, -1))) return true; }
    else if (t === kind) return true;
  }
  return false;
}
function crimeMatches(st, id) {
  const t = st.target; if (t === '*' || t == null) return true;
  if (id === t) return true;
  if (R.crimes[t]) return false;
  const keys = String(t).split('|');
  const ageCrimes = Object.values(R.crimes).filter(c => c.age === (st.age ?? G.age));
  const anyMatch = ageCrimes.some(c => keys.some(k => c.id.includes(k)));
  if (!anyMatch) return true; // no such crime registered: any crime of the age counts
  return keys.some(k => String(id).includes(k));
}
function onCount(m, st, n = 1) {
  const s = mstate(m.id); s.n = (s.n || 0) + n;
  const need = st.n || st.count || (typeof st.target === 'number' ? st.target : 1);
  if (s.n >= need) advance(m); else { G.toast(`${m.title}: ${stepLabel(st, m)}`); updateObjective(); }
}
function forEachStep(type, fn) { for (const m of activeList()) { const st = curStep(m); if (st && st.type === type && !mstate(m.id).advancing) fn(m, st); } }
function inRegion(st, scene) { return !st.region || scene?.regionId === st.region; }

bus.on('enemy:killed', ({ e, scene }) => forEachStep('kill', (m, st) => { if (inRegion(st, scene) && matchEnemy(st.enemy ?? st.target, e)) onCount(m, st); }));
bus.on('crime:completed', d => forEachStep('crime', (m, st) => { if (crimeMatches(st, d?.id)) onCount(m, st); }));
bus.on('boss:defeated', d => forEachStep('boss', (m, st) => { if (st.target === d?.id) advance(m); }));
bus.on('tech:researched', d => forEachStep('research', (m, st) => { const t = R.tech[d?.id]; if (st.target === '*' || st.target === d?.id || (st.target === 'capstone' && t?.capstone)) onCount(m, st); }));
bus.on('flag:set', () => forEachStep('flag', (m, st) => pollStep(m)));
for (const evt of ['heat:changed', 'mission:completed', 'checkpoint:rest', 'weapon:gained', 'crew:recruited', 'poi:discovered', 'player:died', 'item:used', 'wallet:changed', 'region:entered', 'age:advanced', 'crime:started', 'year:changed'])
  bus.on(evt, d => forEachStep('event', (m, st) => { if (st.target === evt && (!st.test || st.test(d, G.state))) onCount(m, st); }));

export function pollStep(m) {
  const s = mstate(m.id), st = curStep(m); if (!st || s.advancing) return;
  const sc = G.scene;
  switch (st.type) {
    case 'collect': if (G.has(st.target) >= (st.n || 1)) { if (st.take) G.spend({ [st.target]: st.n || 1 }, 'mission'); advance(m); } break;
    case 'gold': if (G.state.gold >= st.target) { if (st.take) G.spend({ gold: st.target }, 'mission'); advance(m); } break;
    case 'flag': if (G.flag(st.target)) advance(m); break;
    case 'boss': if (G.flag('boss_' + st.target)) advance(m); break;
    case 'research': if (st.target === 'capstone' ? Object.values(R.tech).some(t => t.capstone && t.age === G.age && G.state.tech[t.id]) : (st.target !== '*' && G.state.tech[st.target])) advance(m); break;
    case 'recruit': if (hasCrew(st.target)) advance(m); break;
    case 'wait': if (G.state.stats.playTime - s.t >= (st.target || 1)) advance(m); break;
    case 'goto': {
      if (!sc || sc.kind !== 'world' || sc.regionId !== st.target) break;
      if (!st.anchor) { advance(m); break; }
      const a = sc.anchors[st.anchor] || sc.spawns[st.anchor]; const p = sc.player;
      if (!a) { advance(m); break; }
      if (p && dist(p.x, p.y, a.x, a.y) < (st.radius || 120)) advance(m);
      break;
    }
  }
}

// ---------- talk / offers ----------
async function missionTalk(npcId, scene, npc) {
  // 1) active talk steps targeting this npc (main first)
  const act = activeList().sort((a, b) => (b.main ? 1 : 0) - (a.main ? 1 : 0));
  for (const m of act) {
    const st = curStep(m); if (!st || st.type !== 'talk' || st.target !== npcId) continue;
    const res = await sayAny(st.say || `${npcId}: ...`, npcId);
    if (isActive(m.id) && curStep(m) === st && (!st.require || st.require(G.state, res))) advance(m, { skipSay: true });
    return true;
  }
  // 2) offers
  for (const id in R.missions) {
    const m = R.missions[id]; if (m.giver !== npcId || !available(m)) continue;
    const offer = typeof m.offer === 'function' ? m.offer(G.state) : m.offer;
    const lines = offer ? (typeof offer === 'string' ? (R.dialogue[offer]?.lines || parseScript(offer, npcId)) : offer) : [{ who: npcId, text: m.desc }];
    let accepted = false;
    await say({ speaker: npcId, lines, choices: m.mustAccept ? null : [
      { text: m.accept || 'Happy to help! (Accept)', tag: m.main ? '★' : '◆', action: () => { accepted = true; } },
      { text: m.decline || 'Not right now, sorry!', action: () => {} },
    ] });
    if (accepted || m.mustAccept) startMission(id);
    return true;
  }
  return false;
}
export function markerFor(npcId) {
  if (!G.state) return null;
  for (const m of activeList()) { const st = curStep(m); if (st?.type === 'talk' && st.target === npcId) return '?'; }
  for (const id in R.missions) { const m = R.missions[id]; if (m.giver === npcId && available(m)) return '!'; }
  return null;
}

// ---------- story objects (interact steps) ----------
const OBJ_ART = {
  chest: (ctx, t) => { rrect(ctx, -16, -22, 32, 22, 4, '#8a5a2a', 3); ctx.beginPath(); ctx.moveTo(-16, -22); ctx.quadraticCurveTo(0, -36, 16, -22); ctx.closePath(); ctx.fillStyle = '#a06a32'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); rrect(ctx, -4, -24, 8, 9, 2, GOLD, 2); line(ctx, -16, -12, 16, -12, 2.5, '#5a3a1a'); },
  sign: (ctx, t) => { stick(ctx, 0, 0, 0, -30, 4, '#8a5a2a'); rrect(ctx, -20, -44, 40, 20, 3, '#c89a5a', 3); line(ctx, -12, -36, 12, -36, 2); line(ctx, -12, -30, 6, -30, 2); },
  beacon: (ctx, t) => { poly(ctx, [[-12, 0], [12, 0], [5, -36], [-5, -36]], '#9aa4b0', 3); circ(ctx, 0, -42, 8 + Math.sin(t * 6) * 1.5, '#7ff5e8', 3); },
  painting: (ctx, t) => { stick(ctx, -10, 0, 0, -40, 3, '#8a5a2a'); stick(ctx, 10, 0, 0, -40, 3, '#8a5a2a'); rrect(ctx, -18, -48, 36, 28, 2, GOLD, 3); rrect(ctx, -13, -43, 26, 18, 1, '#5a8ac0', 2); circ(ctx, 0, -35, 4, '#f0c08a', 1.5); },
  lever: (ctx, t) => { rrect(ctx, -14, -12, 28, 12, 3, '#5a5a6a', 3); stick(ctx, 0, -10, 10, -32, 4, '#9aa4b0'); circ(ctx, 10, -32, 5, RED, 2.5); },
  safe: (ctx, t) => { rrect(ctx, -17, -36, 34, 36, 4, '#5a6a7a', 3); circ(ctx, 0, -18, 8, '#9aa4b0', 3); line(ctx, 0, -18, 5 * Math.cos(t), -18 + 5 * Math.sin(t), 2); },
  crate: (ctx, t) => { rrect(ctx, -16, -28, 32, 28, 2, '#b08040', 3); line(ctx, -16, -28, 16, 0, 2.5); line(ctx, 16, -28, -16, 0, 2.5); },
  terminal: (ctx, t) => { rrect(ctx, -14, -40, 28, 40, 3, '#3a4a5a', 3); rrect(ctx, -10, -36, 20, 14, 2, (t * 2 | 0) % 2 ? '#5ae0d0' : '#3ab0a0', 2); for (let i = 0; i < 3; i++) circ(ctx, -6 + i * 6, -14, 2, [RED, GOLD, TEAL][i], 0); },
  rocketpart: (ctx, t) => { poly(ctx, [[-10, 0], [10, 0], [10, -30], [0, -44], [-10, -30]], '#e8eef2', 3); poly(ctx, [[-10, 0], [-18, 4], [-10, -14]], RED, 2.5); poly(ctx, [[10, 0], [18, 4], [10, -14]], RED, 2.5); },
  flag: (ctx, t) => { stick(ctx, 0, 0, 0, -50, 3, '#9aa4b0'); poly(ctx, [[0, -50], [28, -44 + Math.sin(t * 5) * 3], [0, -36]], TEAL, 2.5); },
  cart: (ctx, t) => { rrect(ctx, -22, -26, 44, 18, 3, '#9a6a3a', 3); circ(ctx, -12, -6, 7, '#5a3a1a', 3); circ(ctx, 12, -6, 7, '#5a3a1a', 3); for (let i = 0; i < 3; i++) circ(ctx, -10 + i * 10, -30, 6, GOLD, 2); },
  idol: (ctx, t) => { rrect(ctx, -12, -10, 24, 10, 2, '#7a7a8a', 3); ell(ctx, 0, -24, 10, 14, GOLD, 3); circ(ctx, -3, -27, 2, INK, 0); circ(ctx, 3, -27, 2, INK, 0); },
  pod: (ctx, t) => { ell(ctx, 0, -18, 16, 20, '#6a2a8a', 3); ell(ctx, 0, -22, 8, 10, '#c05aff', 0); ell(ctx, 0, -22, 4 + Math.sin(t * 4) * 2, 5, '#7aff9a', 0); },
  barrel: (ctx, t) => { rrect(ctx, -13, -32, 26, 32, 8, '#8a5a2a', 3); line(ctx, -13, -24, 13, -24, 2.5); line(ctx, -13, -8, 13, -8, 2.5); },
  scroll: (ctx, t) => { rrect(ctx, -12, -20, 24, 16, 3, '#f0e0b0', 3); circ(ctx, -12, -12, 5, '#c8a870', 2.5); circ(ctx, 12, -12, 5, '#c8a870', 2.5); },
  machine: (ctx, t) => { rrect(ctx, -22, -36, 44, 36, 4, '#6a6a7a', 3); circ(ctx, -8, -22, 8, '#9aa4b0', 3); line(ctx, -8, -22, -8 + 6 * Math.cos(t * 3), -22 + 6 * Math.sin(t * 3), 2.5); stick(ctx, 12, -36, 12, -50, 5, '#5a5a6a'); },
};
class StoryObject extends Entity {
  constructor(m, st, x, y) {
    super({ x, y, r: 16, mass: Infinity, team: 'neutral', layer: 1 }); this.m = m; this.st = st; this.tags.add('story_obj');
    this.interact = { label: st.verb || 'Use', range: 30, fn: (scene) => useObject(scene, this) };
  }
  update(dt, scene) { if (!isActive(this.m.id) || curStep(this.m) !== this.st) this.dead = true; }
  draw(ctx, scene) {
    const t = scene.time; const pulse = (Math.sin(t * 4) + 1) / 2;
    ctx.save(); ctx.globalAlpha = .35 + pulse * .3; ctx.beginPath(); ctx.ellipse(0, 0, 26 + pulse * 6, 11 + pulse * 2, 0, 0, 7); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    (OBJ_ART[this.st.sprite] || OBJ_ART.chest)(ctx, t);
    for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; ctx.fillStyle = '#fff6c0'; ctx.globalAlpha = .5 + .5 * Math.sin(t * 5 + i); ctx.fillRect(Math.cos(a) * 20 - 1.5, -30 + Math.sin(a * 1.3) * 12, 3, 3); } ctx.globalAlpha = 1;
  }
}
async function useObject(scene, obj) {
  const { m, st } = obj; if (!isActive(m.id) || curStep(m) !== st) return;
  if (st.cost && !G.spend(st.cost, 'mission')) { G.toast(`Need ${Object.entries(st.cost).map(([k, v]) => `${v} ${k}`).join(', ')}`); return; }
  obj.dead = true;
  if (st.fx) G.fx(st.fx, scene, obj.x, obj.y);
  if (st.crime) { G.state.stats.crimes = (G.state.stats.crimes || 0); bus.emit('crime:started', { id: st.crime, story: true }); }
  if (st.spawn) spawnGroup(scene, st.spawn, obj);
  await sayAny(st.say, m.giver);
  if (st.crime) { bus.emit('crime:completed', { id: st.crime, reward: st.reward || null, story: true }); }
  if (isActive(m.id) && curStep(m) === st) advance(m, { skipSay: true });
}
function spawnGroup(scene, spec, near) {
  const rng = makeRng(hashStr(String(G.time)));
  for (const [id, n] of spec) {
    const ids = [].concat(id).filter(i => R.enemies[i] || R.bosses[i]); if (!ids.length) continue;
    for (let i = 0; i < n; i++) { const p = scene.map.randomFloor(rng, near, 160); try { const e = scene.spawnEnemy(ids[i % ids.length], p.x, p.y, { aggro: true }); if (e) { e.tags?.add('story_spawn'); } } catch (e) { console.error(e); } }
  }
}
function anchorPos(scene, st) {
  const a = st.anchor && (scene.anchors[st.anchor] || scene.spawns[st.anchor]);
  let base = a || scene.anchors.town || scene.anchors.default || { x: scene.map.pw / 2, y: scene.map.ph / 2 };
  let x = base.x + (st.offset?.x ?? (a ? 0 : 90)), y = base.y + (st.offset?.y ?? (a ? 0 : 40));
  if (scene.map.walkBlocked(x, y)) { const p = scene.map.randomFloor(makeRng(7), { x, y }, 100); x = p.x; y = p.y; }
  return { x, y };
}
function prepareStep(scene, m, st, fresh) {
  if (st.type === 'interact' && (st.region || ageRegion(m.age)) === scene.regionId) {
    if (!scene.entities.concat(scene.toAdd).some(e => e instanceof StoryObject && e.st === st)) { const p = anchorPos(scene, st); scene.add(new StoryObject(m, st, p.x, p.y)); }
  }
  if (st.spawn && st.type === 'kill' && (st.region || ageRegion(m.age)) === scene.regionId) {
    const key = `spawned_${m.id}_${mstate(m.id).step}`; if (scene.flags[key]) return; scene.flags[key] = true;
    spawnGroup(scene, st.spawn, anchorPos(scene, st));
  }
}

// ---------- objective ----------
export function stepRegion(st, m) {
  if (st.region) return st.region;
  switch (st.type) {
    case 'talk': { const n = R.npcs[st.target]; const r = n && (typeof n.region === 'function' ? n.region(G.state) : n.region); return r || null; }
    case 'goto': return st.target;
    case 'research': return 'lair';
    case 'crime': return R.crimes[st.target]?.region || ageRegion(m.age);
    case 'boss': case 'kill': case 'interact': return ageRegion(m.age);
    default: return null;
  }
}
export function stepLabel(st, m) {
  const s = mstate(m.id); const need = st.n || st.count || (typeof st.target === 'number' ? st.target : 1);
  let base = st.label;
  if (!base) switch (st.type) {
    case 'talk': base = `Talk to ${R.npcs[st.target]?.name || st.target}`; break;
    case 'goto': base = `Go to ${R.regions[st.target]?.name || st.target}`; break;
    case 'kill': base = `Defeat enemies`; break;
    case 'collect': base = `Gather ${R.resources[st.target]?.name || st.target}`; break;
    case 'crime': base = `Commit crimes`; break;
    case 'boss': base = `Defeat ${st.target.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}`; break;
    case 'research': base = st.target === '*' ? 'Research any technology at the techbench' : `Research ${R.tech[st.target]?.name || st.target}`; break;
    case 'gold': base = `Have ${fmt(st.target)} gold`; break;
    default: base = 'Continue';
  }
  if (st.type === 'collect') return `${base} (${Math.min(G.has(st.target), st.n || 1)}/${st.n || 1})`;
  if (st.type === 'gold') return `${base} (${fmt(Math.min(G.state.gold, st.target))}/${fmt(st.target)})`;
  if (need > 1 && ['kill', 'crime', 'research', 'event'].includes(st.type)) return `${base} (${Math.min(s?.n || 0, need)}/${need})`;
  return base;
}
export function trackedMission() {
  const act = activeList(); if (!act.length) return null;
  const t = S().tracked; if (t && isActive(t)) return R.missions[t];
  return act.find(m => m.main) || act[0];
}
export function updateObjective() {
  if (!G.state) { R.objective = null; return; }
  const m = trackedMission(); const sc = G.scene;
  if (!m) {
    const ready = G.flag(`story_age${G.age}_ready`);
    R.objective = ready && G.age < 6 ? { region: 'lair', label: 'Research the age capstone at the techbench', ...(sc?.regionId === 'lair' && sc.anchors.techbench ? { x: sc.anchors.techbench.x, y: sc.anchors.techbench.y } : {}) } : null;
    return;
  }
  const st = curStep(m); if (!st) { R.objective = null; return; }
  const region = stepRegion(st, m); const label = stepLabel(st, m);
  const o = { region, label, mission: m.title, main: !!m.main, id: m.id };
  if (sc?.kind === 'world' && (!region || sc.regionId === region)) {
    let pt = null;
    if (st.type === 'talk') { const e = sc.entities.find(e => e.npcId === st.target && !e.dead); pt = e || null; }
    else if (st.type === 'interact') pt = sc.entities.find(e => e instanceof StoryObject && e.st === st) || null;
    else if (st.type === 'boss') pt = sc.anchors.boss_gate || sc.anchors.boss_arena;
    else if (st.type === 'goto') pt = st.anchor ? (sc.anchors[st.anchor] || sc.spawns[st.anchor]) : null;
    else if (st.type === 'research') pt = sc.anchors.techbench;
    else if (st.type === 'crime') { const c = R.crimes[st.target]; pt = (c && sc.anchors[c.anchor]) || nearestAnchor(sc, 'crime_'); }
    else if (st.type === 'kill') pt = st.anchor ? sc.anchors[st.anchor] : nearestAnchor(sc, 'camp_');
    else if (st.anchor) pt = sc.anchors[st.anchor];
    if (pt) { o.x = pt.x; o.y = pt.y; }
  } else if (region && sc?.kind === 'world') { o.label = `Travel to ${R.regions[region]?.name || region}: ${label}`; const ex = sc.anchors.exit; if (ex) o.via = { x: ex.x, y: ex.y }; }
  R.objective = o;
}
function nearestAnchor(sc, prefix) {
  const p = sc.player; let best = null, bd = Infinity;
  for (const k in sc.anchors) if (k.startsWith(prefix)) { const a = sc.anchors[k]; const d = p ? dist(p.x, p.y, a.x, a.y) : 0; if (d < bd) { bd = d; best = a; } }
  return best;
}

// ---------- system: poll steps, keep objective fresh, spawn story objects ----------
let pollT = 0;
R.systems.push({
  id: 'story_missions',
  update(dt, scene) {
    if (!G.state) return;
    pollT -= dt; if (pollT > 0) return; pollT = .25;
    for (const m of activeList()) { pollStep(m); const st = curStep(m); if (st) prepareStep(scene, m, st, false); }
    updateObjective();
  },
});
bus.on('region:entered', () => { pollT = 0; setTimeout(updateObjective, 0); });

// ---------- age flow ----------
export function firstMainOfAge(age) { return Object.values(R.missions).find(m => m.main && m.age === age && m.first); }
export function ensureMainQuest() {
  if (!G.state) return;
  const age = G.age; if (G.flag(`story_age${age}_ready`)) return;
  if (activeList().some(m => m.main)) return;
  const f = firstMainOfAge(age); if (f && !mstate(f.id)) { startMission(f.id, { silent: true }); return; }
  // resume: find any main mission of this age that is available (chain broken by a reload)
  const next = Object.values(R.missions).filter(m => m.main && m.age === age && available(m)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0))[0];
  if (next) startMission(next.id, { silent: true });
}

R.storyApi = Object.assign(R.storyApi || {}, { missionTalk, markerFor, startMission, completeMission, advance: id => R.missions[id] && advance(R.missions[id]), isDone, isActive, activeList, updateObjective, available, trackedMission, curStep, stepLabel, stepRegion, ensureMainQuest });
