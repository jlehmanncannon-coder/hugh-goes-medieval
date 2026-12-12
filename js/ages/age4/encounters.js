// Age 4 encounter engine for set-piece missions: HOLD (king of the hill / defend), NODES (shoot the amplifiers),
// ESCORT (a flatbed that only moves while Hugh is near), RACE (checkpoints against the clock) and POINTS (stand on
// marks: "stay on camera"). An encounter arms lazily when Hugh gets near its anchor, spawns its own waves, resets
// if Hugh dies or leaves, and sets the flag `a4e_<id>` when won, which mission `flag` steps wait for.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Actor } from '../../core/actor.js';
import { makeRng, dist, angleTo, rand, TAU, clamp } from '../../core/math.js';
import { REGION, A4, S4, toast, hughBark, INK, GOLD, RED, TEAL, PAPER, PURPLE, rrect, circ, text, pick } from './util.js';
import { spawnCover } from './cover.js';

export const ENC = {}; // id -> def
export function defineEnc(def) { ENC[def.id] = def; return def; }
export const encFlag = id => 'a4e_' + id;
let cur = null; // live encounter instance

function anchorOf(scene, a) { return typeof a === 'string' ? (scene.anchors[a] || scene.spawns?.[a]) : a; }
function ringPoint(scene, c, r0, r1) {
  for (let i = 0; i < 40; i++) { const a = rand() * TAU, r = r0 + rand() * (r1 - r0), x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (!scene.map.walkBlocked(x, y) && scene.map.los?.(c.x, c.y, x, y) !== false) return { x, y }; }
  return scene.map.randomFloor(makeRng(Math.floor(rand() * 1e6)), c, r1);
}
function spawnWave(scene, list, c, r0 = 380, r1 = 560) {
  const p = scene.player, out = [];
  for (const [ids, n] of list) for (let i = 0; i < n; i++) {
    const id = [].concat(ids).filter(x => R.enemies[x])[i % [].concat(ids).length] || 'cop'; const q = ringPoint(scene, c, r0, r1);
    try { const e = scene.spawnEnemy(id, q.x, q.y, { alert: true, aggro: true, target: p }); if (e) { e.tags.add('a4enc'); e.loot = e.loot ? { gold: [2, 6] } : null; out.push(e); } } catch (err) { console.error(err); }
  }
  return out;
}

// ------------------------------------------------------------------ props used by encounters
class Node extends Actor { // shootable amplifier / speaker / valve
  constructor(x, y, o) { super({ x, y, r: 18, team: 'enemy', mass: Infinity, body: true, layer: 1 }); this.maxHp = this.hp = o.hp || 160; this.label = o.label || 'AMPLIFIER'; this.look = o.look || 'amp'; this.isA4Node = true; this.tags.add('a4node'); this.knockResist = 1; }
  update(dt, scene) { this.tickActor?.(dt); this.vx = this.vy = 0; }
  takeHit(info, scene) { if (info.owner?.team !== 'player' && info.team !== 'player') return null; return super.takeHit(info, scene); }
  die(scene, info) { if (this.dead) return; G.fx('explosion', scene, this.x, this.y - 20, { r: 50 }); G.sfx('explosion', { vol: .6 }); scene.floatText(this.x, this.y - 70, this.look === 'speaker' ? 'NOW PLAYING: HUGH' : 'DISCONNECTED!', GOLD, 16, 1.1); this.dead = true; }
  draw(ctx, scene) {
    const t = scene.time, f = this.flash > 0;
    if (this.look === 'speaker') { rrect(ctx, -16, -44, 32, 44, 4, f ? '#fff' : '#3a3a48'); circ(ctx, 0, -30, 9, '#1b1426'); circ(ctx, 0, -12, 6, '#1b1426'); }
    else { rrect(ctx, -14, -26, 28, 26, 4, f ? '#fff' : '#5a4a6a'); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -70); ctx.stroke(); for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-14 + i * 2, -40 - i * 10); ctx.lineTo(14 - i * 2, -40 - i * 10); ctx.stroke(); } circ(ctx, 0, -72, 5 + Math.sin(t * 8) * 1.5, '#c05aff', 2); }
    const w = 40; ctx.fillStyle = INK; ctx.fillRect(-w / 2 - 1, -88, w + 2, 6); ctx.fillStyle = '#c05aff'; ctx.fillRect(-w / 2, -87, w * this.hp / this.maxHp, 4);
  }
}
class Flatbed extends Entity {
  constructor(x, y, o) { super({ x, y, r: 30, mass: Infinity, body: true, solid: false, autoMove: false, layer: 1, team: 'neutral' }); this.o = o; this.hp = null; this.load = o.load || 'rocket'; this.face = 0; this.stallT = 0; this.dmg = 0; }
  draw(ctx, scene) {
    const t = scene.time; ctx.save(); ctx.scale(Math.cos(this.face) < 0 ? -1 : 1, 1);
    rrect(ctx, -54, -30, 108, 22, 4, '#6a6a7a'); rrect(ctx, 30, -52, 26, 30, 5, '#c84a3a'); rrect(ctx, 36, -48, 14, 12, 3, '#9ae0f0', 2);
    for (const x of [-38, -10, 40]) circ(ctx, x, -6, 9, '#2a2a30');
    if (this.load === 'rocket') { rrect(ctx, -52, -50, 76, 18, 9, '#e8eef2'); ctx.fillStyle = '#e0364c'; ctx.beginPath(); ctx.moveTo(24, -50); ctx.lineTo(40, -41); ctx.lineTo(24, -32); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); text(ctx, 'THIS WAY UP', -14, -41, 8, '#e0364c'); }
    else { rrect(ctx, -52, -58, 80, 28, 6, '#3a3a40'); text(ctx, 'OIL', -12, -44, 12, GOLD, 'display'); }
    ctx.restore();
    if (this.stallT > 0) text(ctx, 'STALLED!', 0, -80, 13, RED, 'display');
  }
}

// ------------------------------------------------------------------ instance
function begin(scene, def) {
  const c = anchorOf(scene, def.anchor); if (!c) return null;
  const inst = { def, scene, c: { x: c.x, y: c.y }, t: 0, prog: 0, waveT: def.firstWave ?? 1.5, wave: 0, owned: [], done: false, label: def.label, phase: 0 };
  hughBark(def.startBark || pick(['Right then. Let\'s be efficient about this.', 'Positions, everyone! By which I mean me.']), 1);
  if (def.covers) for (const [k, dx, dy] of def.covers) inst.owned.push(spawnCover(scene, k, c.x + dx, c.y + dy));
  if (def.type === 'nodes') { inst.nodes = def.nodes.map(([dx, dy]) => scene.add(new Node(c.x + dx, c.y + dy, def.node || {}))); }
  if (def.type === 'escort') { const p0 = anchorOf(scene, def.path[0]); inst.bed = scene.add(new Flatbed(p0.x, p0.y, def)); inst.leg = 1; inst.bedHp = def.bedHp || 500; }
  if (def.type === 'race') { inst.cp = 0; inst.timer = def.time; }
  if (def.type === 'points') { inst.pts = def.points.map(([dx, dy]) => ({ x: c.x + dx, y: c.y + dy, t: 0, done: false })); }
  if (def.onBegin) try { def.onBegin(scene, inst); } catch (e) { console.error(e); }
  return inst;
}
function finish(inst, won) {
  const { scene, def } = inst;
  if (won) {
    G.flag(encFlag(def.id), true); G.sfx('levelup'); scene.floatText(scene.player.x, scene.player.y - 80, def.winText || 'DONE!', GOLD, 22, 1.6);
    if (def.winBark) hughBark(def.winBark, 1);
    for (const e of scene.entities) if (e.tags?.has('a4enc') && !e.dead && def.clearOnWin !== false) { e.a4state = 'broken'; e.ai && (e.ai.fleeT = 3); e.setState?.('flee'); e.loot = null; e.leash = 0; }
  }
  if (inst.bed) inst.bed.dead = true; for (const n of inst.nodes || []) n.dead = true;
  for (const o of inst.owned) if (o && !won) o.dead = true;
  cur = null;
}
function wantedEncounter() { // the encounter of the current mission step, if any
  const api = R.storyApi; if (!api?.activeList) return null;
  for (const m of api.activeList()) { const st = api.curStep(m); if (st?.enc && ENC[st.enc] && !G.flag(encFlag(st.enc))) return ENC[st.enc]; }
  return null;
}
function tick(dt, scene) {
  const p = scene.player; if (!p || p.dead) return;
  if (!cur) {
    const d = wantedEncounter(); if (!d || scene.regionId !== (d.region || REGION)) return;
    const c = anchorOf(scene, d.anchor); if (!c) return;
    if (dist(p.x, p.y, c.x, c.y) < (d.armR || 520)) cur = begin(scene, d);
    return;
  }
  const I = cur, d = I.def; if (I.scene !== scene) { cur = null; return; }
  if (!wantedEncounter() || wantedEncounter() !== d) { finish(I, false); return; }
  I.t += dt;
  // waves
  if (d.waves && I.wave < d.waves.length) { I.waveT -= dt; if (I.waveT <= 0) { const w = d.waves[I.wave++]; I.waveT = d.waveGap || 14; spawnWave(scene, w, d.type === 'escort' ? I.bed : I.c, d.spawnR?.[0] ?? 380, d.spawnR?.[1] ?? 560); if (d.waveBarks?.[I.wave - 1]) hughBark(d.waveBarks[I.wave - 1], 1); } }
  else if (d.waves && d.loopWaves) { I.waveT -= dt; if (I.waveT <= 0) { I.waveT = d.waveGap || 14; spawnWave(scene, d.waves[d.waves.length - 1], d.type === 'escort' ? I.bed : I.c); } }
  const alive = scene.entities.filter(e => e.tags?.has('a4enc') && !e.dead && e.team === 'enemy').length;
  switch (d.type) {
    case 'hold': {
      const inside = dist(p.x, p.y, I.c.x, I.c.y) < (d.r || 200);
      const contested = scene.entities.some(e => e.isEnemyAI && !e.dead && e.team === 'enemy' && dist(e.x, e.y, I.c.x, I.c.y) < (d.r || 200));
      if (inside && !contested) I.prog += dt / d.time; else if (inside) I.prog += dt / d.time * .35;
      I.status = !inside ? 'Get back to the point!' : contested ? 'Contested! Clear the point!' : 'Holding...';
      if (I.prog >= 1) finish(I, true);
      break;
    }
    case 'nodes': { const left = I.nodes.filter(n => !n.dead).length; I.prog = 1 - left / I.nodes.length; I.status = `${I.nodes.length - left}/${I.nodes.length} ${d.nodeName || 'nodes'} destroyed`; if (!left) finish(I, true); break; }
    case 'points': {
      let done = 0; for (const q of I.pts) { if (q.done) { done++; continue; } if (dist(p.x, p.y, q.x, q.y) < 60) { q.t += dt; if (q.t >= (d.pointTime || 2.5)) { q.done = true; G.sfx('pickup'); scene.floatText(q.x, q.y - 60, d.pointText || 'ON AIR!', GOLD, 18, 1); if (d.pointBarks) hughBark(d.pointBarks[done % d.pointBarks.length], 1); } } }
      I.prog = done / I.pts.length; I.status = `${done}/${I.pts.length} ${d.pointName || 'marks'}`; if (done >= I.pts.length && (!d.clearFirst || alive === 0)) finish(I, true); break;
    }
    case 'escort': {
      const b = I.bed, tgt = anchorOf(scene, d.path[I.leg]); if (!tgt) { finish(I, true); break; }
      const near = dist(p.x, p.y, b.x, b.y) < (d.nearR || 170);
      const hits = scene.entities.filter(e => e.isEnemyAI && !e.dead && e.team === 'enemy' && dist(e.x, e.y, b.x, b.y) < 70).length;
      if (hits) { I.bedHp -= hits * 14 * dt; if (I.bedHp <= 0) { b.stallT = 5; I.bedHp = (d.bedHp || 500) * .6; scene.floatText(b.x, b.y - 90, 'ENGINE TROUBLE!', RED, 16, 1.2); } }
      if (b.stallT > 0) b.stallT -= dt;
      else if (near) { const a = angleTo(b.x, b.y, tgt.x, tgt.y); b.face = a; const sp = (d.speed || 55) * dt; const dd = dist(b.x, b.y, tgt.x, tgt.y); if (dd <= sp) { b.x = tgt.x; b.y = tgt.y; I.leg++; if (I.leg >= d.path.length) { finish(I, true); break; } } else { b.x += Math.cos(a) * sp; b.y += Math.sin(a) * sp; } }
      let total = 0, doneLen = 0; for (let i = 1; i < d.path.length; i++) { const a0 = anchorOf(scene, d.path[i - 1]), a1 = anchorOf(scene, d.path[i]); const L = dist(a0.x, a0.y, a1.x, a1.y); total += L; if (i < I.leg) doneLen += L; else if (i === I.leg) doneLen += L - dist(b.x, b.y, a1.x, a1.y); }
      I.prog = clamp(doneLen / Math.max(1, total), 0, 1); I.status = b.stallT > 0 ? 'Stalled! Protect it!' : near ? 'Moving. Stay close!' : 'Stay near the flatbed to move it'; I.c = { x: b.x, y: b.y };
      break;
    }
    case 'race': {
      I.timer -= dt; const tgt = anchorOf(scene, d.path[I.cp]);
      if (tgt && dist(p.x, p.y, tgt.x, tgt.y) < 90) { I.cp++; G.sfx('pickup'); I.timer += d.bonus || 0; if (d.cpBarks?.[I.cp - 1]) hughBark(d.cpBarks[I.cp - 1], .5); }
      I.prog = I.cp / d.path.length; I.status = `Checkpoint ${Math.min(I.cp + 1, d.path.length)}/${d.path.length}: ${Math.max(0, I.timer).toFixed(1)}s`; I.c = tgt || I.c;
      if (I.cp >= d.path.length) finish(I, true);
      else if (I.timer <= 0) { toast(d.failText || 'Too slow! Back to the start.'); I.cp = 0; I.timer = d.time; }
      break;
    }
  }
}
bus.on('player:died', () => { if (cur) finish(cur, false); });
bus.on('region:entered', () => { cur = null; });
R.systems.push({
  id: 'a4_encounters',
  update(dt, scene) { if (scene.kind !== 'world') return; try { tick(dt, scene); } catch (e) { console.error('[a4 enc]', e); cur = null; } },
  drawGround(ctx, scene) {
    const I = cur; if (!I || I.scene !== scene) return; const d = I.def, t = scene.time;
    if (d.type === 'hold') { ctx.save(); ctx.strokeStyle = I.status?.startsWith('Holding') ? TEAL : GOLD; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.ellipse(I.c.x, I.c.y, d.r || 200, (d.r || 200) * .8, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
    if (d.type === 'points') for (const q of I.pts) { ctx.save(); ctx.globalAlpha = q.done ? .3 : .8; ctx.strokeStyle = q.done ? TEAL : '#ff5a7a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(q.x, q.y, 48, 30, 0, 0, TAU); ctx.stroke(); if (!q.done && q.t > 0) { ctx.fillStyle = 'rgba(255,90,122,.35)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 48 * q.t / (d.pointTime || 2.5), 30 * q.t / (d.pointTime || 2.5), 0, 0, TAU); ctx.fill(); } ctx.restore(); }
    if (d.type === 'race') { const g = anchorOf(scene, d.path[I.cp]); if (g) { ctx.save(); ctx.strokeStyle = GOLD; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(g.x, g.y, 70 + Math.sin(t * 6) * 6, 46, 0, 0, TAU); ctx.stroke(); ctx.restore(); } }
  },
  drawScreen(ctx, scene) {
    const I = cur; if (!I || I.scene !== scene) return; const W = G.w, w = Math.min(380, W * .5), x = (W - w) / 2, y = 102;
    ctx.save(); ctx.globalAlpha = .92; rrect(ctx, x - 10, y - 26, w + 20, 52, 12, '#2a2140'); ctx.globalAlpha = 1;
    text(ctx, I.label || I.def.label || 'Objective', W / 2, y - 12, 14, GOLD);
    ctx.fillStyle = INK; ctx.fillRect(x, y + 2, w, 10); ctx.fillStyle = TEAL; ctx.fillRect(x + 1, y + 3, (w - 2) * clamp(I.prog, 0, 1), 8);
    if (I.status) text(ctx, I.status, W / 2, y + 22, 11, PAPER);
    ctx.restore();
  },
});
export { Node, Flatbed };
export const encApi = { active: () => cur, cancel: () => cur && finish(cur, false) };
R.a4enc = encApi;
