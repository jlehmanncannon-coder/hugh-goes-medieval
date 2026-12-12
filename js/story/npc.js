// Story NPC entity + spawning on region:entered + quest markers + ambient one-liners.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { Entity } from '../core/entity.js';
import { hashStr, makeRng, dist } from '../core/math.js';
import { drawPerson, INK, GOLD, TEAL } from './draw.js';
import { S, say, vars, pick } from './util.js';

export const TOWNSFOLK = {}; // age -> { looks:[...], lines:[...], talk:[...] }
export const AMBIENT_GENERIC = {}; // age -> lines

export class StoryNPC extends Entity {
  constructor(def, x, y) {
    super({ x, y, r: 13, mass: 8, team: 'neutral', layer: 1 });
    this.def = def; this.npcId = def.id; this.home = { x, y }; this.look = def.look || {};
    this.tags.add('npc'); this.tags.add('story_npc'); this.tags.add('npc_' + def.id);
    this.seed = (hashStr(def.id) % 1000) / 100; this.wanderT = 1 + this.seed % 3; this.target = null;
    this.bubble = null; this.bubbleT = 0; this.ambCd = 2 + this.seed % 4; this.marker = null; this.markerT = 0;
    this.face = Math.PI / 2; this.walking = false; this.talkPulse = 0;
    this.interact = { label: def.verb ? `${def.verb} ${def.name}` : `Talk to ${def.name}`, range: 34, fn: (scene) => talkTo(scene, this) };
  }
  get name() { return this.def.name; }
  update(dt, scene) {
    const p = scene.player; const d = p ? dist(p.x, p.y, this.x, this.y) : 9999;
    // look at player when near, else wander a little around home
    this.walking = false;
    if (d < 140) { this.face = Math.atan2(p.y - this.y, p.x - this.x); this.vx *= .8; this.vy *= .8; }
    else if (!this.def.still) {
      this.wanderT -= dt;
      if (this.wanderT <= 0) { this.wanderT = 2.5 + Math.random() * 4; const a = Math.random() * 6.28, rr = Math.random() * (this.def.wander ?? 46); this.target = { x: this.home.x + Math.cos(a) * rr, y: this.home.y + Math.sin(a) * rr }; if (scene.map.walkBlocked(this.target.x, this.target.y)) this.target = null; }
      if (this.target) { const dx = this.target.x - this.x, dy = this.target.y - this.y, l = Math.hypot(dx, dy); if (l < 4) this.target = null; else { this.vx = dx / l * 38; this.vy = dy / l * 38; this.face = Math.atan2(dy, dx); this.walking = true; } }
      else { this.vx *= .8; this.vy *= .8; }
    }
    // ambient one-liners
    this.ambCd -= dt; if (this.bubbleT > 0) this.bubbleT -= dt;
    if (d < 120 && this.ambCd <= 0 && G.time - (ambientGate.t || 0) > 3.5 && !p?.busy) {
      const line = ambientLine(this); if (line) { this.say(line); ambientGate.t = G.time; }
      this.ambCd = 14 + Math.random() * 10;
    }
    this.markerT -= dt; if (this.markerT <= 0) { this.markerT = .4; this.marker = R.storyApi?.markerFor?.(this.npcId) || null; }
    if (this.talkPulse > 0) this.talkPulse -= dt;
  }
  say(text, sec = 3.4) { this.bubble = vars(text); this.bubbleT = sec; }
  draw(ctx, scene) {
    const t = scene.time; const flip = Math.cos(this.face) < -.1;
    if (this.def.art) this.def.art(ctx, t + this.seed, this); else drawPerson(ctx, this.look, t + this.seed, { seed: this.seed, walk: this.walking, flip, talking: this.bubbleT > 0 && (t * 8 | 0) % 2 === 0, mood: this.def.mood, lookX: flip ? -1 : 1, scale: this.def.scale || 1 });
    const top = -62 * (this.def.scale || 1) - (this.look.hat && /tophat|helmet|chef|beehive|troll/.test(this.look.hat) ? 14 : 0);
    if (this.marker) {
      const b = Math.sin(t * 5) * 3; const col = this.marker === '!' ? GOLD : TEAL;
      ctx.save(); ctx.translate(0, top - 8 + b); ctx.font = "30px 'Luckiest Guy', system-ui"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.strokeText(this.marker, 0, 0); ctx.fillStyle = col; ctx.fillText(this.marker, 0, 0); ctx.restore();
    }
    if (this.bubbleT > 0 && this.bubble) drawWorldBubble(ctx, 0, top - (this.marker ? 30 : 6), this.bubble, Math.min(1, this.bubbleT * 3, (3.4 - this.bubbleT) * 6 + .2));
    else if (scene.interactTarget === this) { ctx.save(); ctx.font = "800 12px Nunito"; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(this.def.name, 0, top - (this.marker ? 28 : 2)); ctx.fillStyle = '#fff4dc'; ctx.fillText(this.def.name, 0, top - (this.marker ? 28 : 2)); ctx.restore(); }
  }
}
const ambientGate = { t: 0 };
export function drawWorldBubble(ctx, x, y, text, a = 1) {
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.font = '800 13px Nunito, system-ui';
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) { const tt = cur ? cur + ' ' + w : w; if (ctx.measureText(tt).width > 190 && cur) { lines.push(cur); cur = w; } else cur = tt; } lines.push(cur);
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 18, h = lines.length * 16 + 10;
  const bx = x - w / 2, by = y - h - 8;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, by, w, h, 9) : ctx.rect(bx, by, w, h); ctx.moveTo(x - 6, by + h); ctx.lineTo(x, by + h + 8); ctx.lineTo(x + 6, by + h);
  ctx.fillStyle = '#fff4dc'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
  ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; lines.forEach((l, i) => ctx.fillText(l, x, by + 6 + i * 16));
  ctx.restore();
}
function ambientLine(npc) {
  const d = npc.def; let pool = typeof d.ambient === 'function' ? d.ambient(G.state) : d.ambient;
  if (!pool || !pool.length) pool = AMBIENT_GENERIC[G.age] || AMBIENT_GENERIC[0];
  if (!pool || !pool.length) return null;
  npc._ambI = (npc._ambI ?? Math.floor(Math.random() * pool.length)) + 1; return pool[npc._ambI % pool.length];
}

// ---- talking ----
export async function talkTo(scene, npc) {
  const id = npc.npcId, st = S(); st.talked[id] = (st.talked[id] || 0) + 1;
  npc.bubbleT = 0; npc.face = Math.atan2(scene.player.y - npc.y, scene.player.x - npc.x);
  bus.emit('npc:talk', { id, scene, npc, story: true });
  if (await R.storyApi?.missionTalk?.(id, scene, npc)) return;
  const d = npc.def; let dlg = typeof d.dialogue === 'function' ? d.dialogue(G.state, npc) : d.dialogue;
  if (Array.isArray(dlg)) dlg = dlg[(st.talked[id] - 1) % dlg.length];
  if (dlg && R.dialogue[dlg]) return say(dlg);
  if (d.talk) return say({ speaker: id, lines: [{ who: id, text: pick(d.talk) }] });
  const tf = TOWNSFOLK[G.age] || TOWNSFOLK[0];
  return say({ speaker: id, lines: [{ who: id, text: pick(tf?.talk || ['...']) }] });
}

// ---- spawning ----
function resolvePos(scene, def, i = 0) {
  let a = typeof def.anchor === 'function' ? def.anchor(G.state) : def.anchor;
  const pt = (a && (scene.anchors[a] || scene.spawns[a])) || null;
  const rng = makeRng(hashStr(def.id + scene.regionId));
  let base = pt || scene.anchors.town || scene.anchors.default || scene.spawns.default || { x: scene.map.pw / 2, y: scene.map.ph / 2 };
  let x = base.x + (def.offset?.x || 0), y = base.y + (def.offset?.y || 0);
  if (!pt) { const ang = rng() * 6.28, rr = 80 + rng() * 90; x += Math.cos(ang) * rr; y += Math.sin(ang) * rr; }
  if (scene.map.walkBlocked(x, y)) { const p = scene.map.randomFloor(rng, { x, y }, 90); x = p.x; y = p.y; }
  return { x, y };
}
export function npcVisible(def, scene) {
  const reg = typeof def.region === 'function' ? def.region(G.state) : def.region;
  if (reg !== scene.regionId) return false;
  if (def.ages && !def.ages.includes(G.age)) return false;
  if (def.when && !def.when(G.state)) return false;
  return true;
}
export function spawnStoryNPCs(scene) {
  if (!scene || scene.kind !== 'world' || !G.state) return;
  for (const e of scene.entities.concat(scene.toAdd)) if (e instanceof StoryNPC) e.dead = true;
  let n = 0;
  for (const id in R.npcs) {
    const def = R.npcs[id]; if (!def || def.external) continue;
    try { if (!npcVisible(def, scene)) continue; const p = resolvePos(scene, def, n++); scene.add(new StoryNPC(def, p.x, p.y)); } catch (e) { console.error('[npc]', id, e); }
  }
  // generic townsfolk around the town anchor of age regions
  const tf = TOWNSFOLK[scene.region?.age ?? G.age];
  const town = scene.anchors.town;
  if (tf && town && scene.regionId !== 'lair' && !/^planet_hive|starmap/.test(scene.regionId)) {
    const rng = makeRng(hashStr(scene.regionId + 'folk'));
    const count = tf.count ?? 4;
    for (let i = 0; i < count; i++) {
      const look = tf.looks[i % tf.looks.length];
      const def = { id: `folk_${scene.regionId}_${i}`, name: tf.names?.[i % tf.names.length] || 'Local', look, ambient: tf.lines, talk: tf.talk, wander: 80, folk: true };
      const p = scene.map.randomFloor(rng, town, 190);
      scene.add(new StoryNPC(def, p.x, p.y));
    }
  }
}
export function refreshNPCs(scene = G.scene) { if (scene?.kind === 'world') spawnStoryNPCs(scene); }
bus.on('region:entered', ({ scene }) => spawnStoryNPCs(scene));
