// Econ shared helpers: age scaling, cost formatting, drawing primitives, resource icons, fallback enemies.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { Actor } from '../core/actor.js';
import { angleTo, dist, rand } from '../core/math.js';

export const INK = '#1b1426', PAPER = '#fff4dc', GOLD = '#ffc53d', RED = '#e0364c', TEAL = '#2ec4b6', UIP = '#2a2140';
export const RES_IDS = ['timber', 'iron', 'saltpeter', 'coal', 'oil', 'silicon', 'xenite'];
export const GUARDS = ['muck_knight', 'man_at_arms', 'musketeer', 'constable', 'cop', 'security_bot', 'swarm_warrior'];
// Generic per-age enemy pools used for "the muscle" in crimes when a guard alone would be boring.
export const MUSCLE = [
  ['bandit', 'peasant_mob', 'muck_knight'], ['man_at_arms', 'war_dog', 'crossbowman'], ['musketeer', 'fencer', 'alchemist_bomber'],
  ['constable', 'gunslinger', 'urchin_gang'], ['cop', 'mobster', 'riot_shield'], ['security_bot', 'rival_agent', 'jetpack_trooper'],
  ['swarm_warrior', 'swarm_drone', 'swarm_spitter'],
];
import { AGE_MULT } from './balance.js';
export { AGE_MULT };
export const ageMult = a => AGE_MULT[Math.max(0, Math.min(6, a))];
export const resOf = a => RES_IDS[Math.max(0, Math.min(6, a))];
export const resName = id => id === 'gold' ? 'Gold' : (R.resources[id]?.name || id);
export const resColor = id => id === 'gold' ? GOLD : (R.resources[id]?.color || '#ccc');

// Econ-wide mutable bonuses live in state.econ (see stateInit in index.js).
export const E = () => G.state.econ;
export const fmt = n => n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : String(Math.round(n));

// Cost -> HTML chips with have/need coloring.
export function costHTML(cost, mult = 1) {
  const out = [];
  for (const k in cost) {
    const need = Math.ceil(cost[k] * (k === 'gold' ? mult : 1)), have = G.has(k);
    out.push(`<span class="ec-chip ${have >= need ? 'ok' : 'no'}"><i style="background:${resColor(k)}"></i>${fmt(have)}/${fmt(need)} ${resName(k)}</span>`);
  }
  return out.join(' ');
}
export function bundleText(b) { return Object.entries(b).filter(([, v]) => v).map(([k, v]) => `${v > 0 ? '+' : ''}${fmt(v)} ${k === 'gold' ? 'g' : resName(k)}`).join(', '); }
export function scaleCost(cost, mult) { const o = {}; for (const k in cost) o[k] = Math.ceil(cost[k] * (k === 'gold' ? mult : 1)); return o; }

// ------------------------------------------------------------------ drawing primitives (chunky sticker style)
export function ol(ctx, w = 3) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
export function fillStroke(ctx, fill, w = 3) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } ol(ctx, w); ctx.stroke(); }
export function rr(ctx, x, y, w, h, r = 6) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
export function box(ctx, x, y, w, h, fill, r = 6, lw = 3) { rr(ctx, x, y, w, h, r); fillStroke(ctx, fill, lw); }
export function circ(ctx, x, y, r, fill, lw = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); fillStroke(ctx, fill, lw); }
export function ell(ctx, x, y, rx, ry, fill, lw = 3) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); fillStroke(ctx, fill, lw); }
export function poly(ctx, pts, fill, lw = 3) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); fillStroke(ctx, fill, lw); }
export function shade(hex, f) { // f<1 darker, >1 lighter
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
  const m = v => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
  return '#' + ((1 << 24) | (m(r) << 16) | (m(g) << 8) | m(b)).toString(16).slice(1);
}
export function eyes(ctx, x, y, sp = 5, r = 3.2, look = 0) { for (const s of [-1, 1]) { circ(ctx, x + s * sp, y, r, '#fff', 1.6); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + s * sp + look, y + .5, r * .55, 0, 7); ctx.fill(); } }
export function label(ctx, text, x, y, size = 13, color = PAPER) { ctx.font = `900 ${size}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); }
// little human used for marks, shopkeepers, watchmen, crew (cheap, consistent with the house style)
export function person(ctx, t, o = {}) {
  const { body = '#7a5a9a', skin = '#f2c59a', hat = null, hatColor = INK, face = 1, bob = Math.sin(t * 4 + (o.seed || 0)) * 1.5, scale = 1, flash = 0, look = 0, extra } = o;
  ctx.save(); ctx.scale(face < 0 ? -scale : scale, scale);
  ctx.translate(0, bob);
  // legs
  ctx.fillStyle = INK; ctx.fillRect(-7, -10, 5, 10); ctx.fillRect(2, -10, 5, 10);
  // body
  rr(ctx, -12, -30, 24, 22, 8); fillStroke(ctx, flash > 0 ? '#fff' : body);
  ctx.fillStyle = shade(body, .78); ctx.fillRect(-10, -14, 20, 4);
  // head
  circ(ctx, 0, -40, 12, flash > 0 ? '#fff' : skin);
  eyes(ctx, 2, -41, 4.5, 3, 1 + look);
  if (hat === 'cap') { ctx.beginPath(); ctx.arc(0, -44, 12, Math.PI, 0); fillStroke(ctx, hatColor); }
  else if (hat === 'helm') { ctx.beginPath(); ctx.arc(0, -43, 13, Math.PI, 0); ctx.lineTo(13, -40); ctx.lineTo(-13, -40); fillStroke(ctx, hatColor); }
  else if (hat === 'tall') { box(ctx, -9, -66, 18, 20, hatColor, 2); box(ctx, -14, -49, 28, 5, hatColor, 2); }
  else if (hat === 'feather') { ctx.beginPath(); ctx.ellipse(0, -50, 15, 6, 0, 0, 7); fillStroke(ctx, hatColor); ctx.beginPath(); ctx.moveTo(4, -54); ctx.quadraticCurveTo(14, -70, 20, -62); fillStroke(ctx, RED, 2); }
  else if (hat === 'robot') { ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, -60); ol(ctx, 2); ctx.stroke(); circ(ctx, 0, -61, 3, RED, 1.5); }
  else if (hat === 'bug') { for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 5, -50); ctx.quadraticCurveTo(s * 14, -64, s * 18, -58); ol(ctx, 2.5); ctx.stroke(); } }
  else if (hat === 'hood') { ctx.beginPath(); ctx.arc(0, -42, 14, Math.PI * 1.05, -0.05); ctx.lineTo(10, -30); ctx.lineTo(-10, -30); fillStroke(ctx, hatColor); circ(ctx, 0, -40, 9, skin, 2); eyes(ctx, 2, -41, 4, 2.6, 1); }
  extra?.(ctx);
  ctx.restore();
}
// Age-themed look for watchmen/marks
export const GUARD_LOOK = [
  { body: '#7a6a4a', hat: 'helm', hatColor: '#8a8a90', skin: '#e9b98f' },
  { body: '#b03a3a', hat: 'helm', hatColor: '#b8c0c8', skin: '#f2c59a' },
  { body: '#3a5ab0', hat: 'feather', hatColor: '#2a2a3a', skin: '#f2c59a' },
  { body: '#2a3a6a', hat: 'tall', hatColor: '#1e1e2a', skin: '#f2c59a' },
  { body: '#2a4a8a', hat: 'cap', hatColor: '#1e2a4a', skin: '#d9a57a' },
  { body: '#c8d0d8', hat: 'robot', hatColor: '#c8d0d8', skin: '#9ab0c0' },
  { body: '#6a2a8a', hat: 'bug', hatColor: '#4a1a6a', skin: '#9a5ac0' },
];

// ------------------------------------------------------------------ enemies (with fallback so crimes work even before the enemies module lands)
class EconThug extends Actor {
  constructor(o) { super({ r: 14, maxHp: 40, speed: 105, team: 'enemy', loot: { gold: [3, 8] }, name: 'Hired Muscle', ...o }); this.cd = 1; this.look = GUARD_LOOK[G.age] || GUARD_LOOK[0]; }
  update(dt, scene) {
    this.tickActor(dt); const p = scene.player; if (!p || p.dead || this.staggerT > 0) return;
    const d = dist(this.x, this.y, p.x, p.y); this.face = angleTo(this.x, this.y, p.x, p.y); this.cd -= dt;
    if (this.telegraph > 0) { if (this.telegraph < dt * 1.5) scene.hit({ owner: this, shape: 'arc', x: this.x, y: this.y, r: 40, angle: this.face, arc: 1.6, dmg: 8 + G.age * 4, knock: 200, kind: 'blunt' }); return; }
    if (d > 34) this.moveToward(p.x, p.y, this.speed, dt); else if (this.cd <= 0) { this.telegraph = .45; this.cd = 1.4; }
  }
  draw(ctx, scene) { person(ctx, scene.time, { ...this.look, face: Math.cos(this.face) < 0 ? -1 : 1, flash: this.flash }); if (this.telegraph > 0) { ctx.globalAlpha = .6; circ(ctx, 0, -40, 18, null, 3); ctx.strokeStyle = this.telegraphColor; ctx.stroke(); ctx.globalAlpha = 1; } }
}
export function spawnFoe(scene, id, x, y, opts = {}) {
  let e = null;
  if (R.enemies[id]) { try { e = scene.spawnEnemy(id, x, y, opts); } catch (err) { console.error(err); } }
  if (!e) { e = scene.add(new EconThug({ x, y, kind: id, maxHp: 30 + G.age * 18, hp: 30 + G.age * 18 })); }
  e.tags?.add('crimefoe');
  if (GUARDS.includes(id)) e.tags?.add('guard');
  return e;
}
export function spawnSquad(scene, x, y, ids, opts = {}) {
  if (R.enemyApi?.spawnSquad && ids.every(i => R.enemies[i])) {
    try { const out = R.enemyApi.spawnSquad(scene, x, y, ids, opts); if (out && out.length) { out.forEach(e => { e.tags?.add('crimefoe'); if (GUARDS.includes(e.kind)) e.tags?.add('guard'); }); return out; } } catch (e) { console.error(e); }
  }
  return ids.map((id, i) => { const a = i / ids.length * Math.PI * 2; const p = scene.map.randomFloor(scene.rng, { x: x + Math.cos(a) * 40, y: y + Math.sin(a) * 40 }, 40); return spawnFoe(scene, id, p.x, p.y, opts); });
}
export const guardFor = age => { try { const g = R.enemyApi?.guardFor?.(age); if (g) return g; } catch (e) {} return GUARDS[Math.max(0, Math.min(6, age))]; };
export const muscleFor = (age, n) => { const pool = MUSCLE[Math.max(0, Math.min(6, age))]; const out = []; for (let i = 0; i < n; i++) out.push(pool[Math.floor(rand() * pool.length)]); return out; };

export function bark(text) { if (R.bark) { try { R.bark(text, { who: 'hugh' }); return; } catch (e) {} } G.toast(text); }
// Floating ring of coins + text at the player when rewarded
export function rewardFx(scene, bundle) {
  const p = scene?.player; if (!p) return;
  G.fx('coins', scene, p.x, p.y, { n: 16 }); G.sfx('coin');
  scene.floatText(p.x, p.y - 60, bundleText(bundle), GOLD, 18, 1.8);
}
export function emit(evt, d) { bus.emit(evt, d); }
