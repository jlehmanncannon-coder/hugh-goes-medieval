// MAKE DO, part 1: the junk. Fourteen improvised weapons (R.weapons entries with junk:true), their art,
// ground props (R.props.a0_junk), thrown junk, and each item's Snap effect.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { Entity } from '../../core/entity.js';
import { Projectile } from '../../core/projectile.js';
import { angleTo, angleDiff, dist } from '../../core/math.js';
import { INK, GOLD, PAPER, RED, TAU, ell, circ, rrect, poly, bar, thin, rand, pickOne, txt, A0, hughBark } from './util.js';
import { spawnMuck, igniteNear } from './muck.js';

// ------------------------------------------------------------------ data (combat doc numbers; ms -> s)
// L/H: [startup, active, recovery, dmg, poise, stamina, reach, arcDeg]
const J = {
  stool:        { name: 'Three-Legged Stool', dur: 6, kind: 'blunt', L: [230, 90, 310, 13, 14, 12, 46, 110], H: [480, 100, 540, 26, 36, 26, 48, 80], th: [14, 16], weight: 2, desc: 'Seats one. Defeats several.', bark: 'This will do.' },
  cabbage:      { name: 'Cabbage', dur: 1, kind: 'blunt', L: [120, 60, 180, 4, 4, 6, 36, 70], th: [5, 6], weight: 1, desc: 'Leafy. Round. Tactically underrated.', bark: 'A tactical vegetable.' },
  chicken:      { name: 'Live Chicken', dur: 4, kind: 'pierce', L: [140, 70, 200, 6, 5, 7, 40, 90], th: [3, 2], weight: 1, desc: 'Not a weapon. Is a weapon.', bark: 'Please hold still, ma\'am.' },
  pitchfork:    { name: 'Pitchfork', dur: 8, kind: 'pierce', L: [200, 90, 280, 11, 9, 11, 78, 24], H: [420, 140, 520, 22, 24, 24, 84, 24], thrust: true, th: [18, 10], weight: 2, desc: 'They have more. They always have more.', bark: 'Borrowing this. Forever.' },
  cartwheel:    { name: 'Cartwheel', dur: 10, kind: 'blunt', L: [380, 140, 520, 22, 30, 20, 58, 160], H: [650, 160, 700, 40, 60, 34, 60, 200], th: [24, 40], weight: 3, desc: 'Reinventing it would be a waste. Repurposing it is not.', bark: 'The wheel. Version two.' },
  eel:          { name: 'Bog Eel', dur: 5, kind: 'blunt', L: [190, 110, 260, 9, 7, 10, 90, 50], th: [6, 4], weight: 1, desc: 'Mildly electric. Hugh considers it a distant cousin.', bark: 'Hello, cousin.' },
  bell:         { name: 'Small Church Bell', dur: 6, kind: 'blunt', L: [420, 120, 560, 20, 34, 22, 50, 140], H: [700, 120, 760, 36, 55, 34, 52, 160], th: [22, 30], weight: 3, desc: 'Ask not for whom it bonks.', bark: 'I\'ll ring you later.' },
  lute:         { name: 'Confiscated Lute', dur: 3, kind: 'blunt', L: [220, 90, 300, 10, 12, 11, 46, 110], H: [460, 100, 520, 20, 26, 24, 48, 80], th: [10, 10], weight: 2, desc: 'The ballad was about you. It was not flattering.', bark: 'I\'ll take requests.' },
  ham:          { name: 'Entire Ham', dur: 7, kind: 'blunt', L: [240, 90, 320, 12, 13, 12, 46, 110], H: [470, 100, 540, 24, 30, 26, 48, 80], th: [8, 6], weight: 2, desc: 'Hugh cannot eat. Hugh can still appreciate a good ham.', bark: 'Respect.' },
  torch:        { name: 'Torch', dur: 8, kind: 'fire', L: [160, 80, 230, 8, 6, 9, 44, 100], th: [8, 4], weight: 1, desc: 'Fire: humanity\'s first app. Still in beta.', bark: 'Open flame. Very on-brand.' },
  bandit_sword: { name: 'Bandit\'s Sword (Borrowed)', dur: 10, kind: 'slash', L: [160, 80, 210, 14, 9, 11, 58, 120], H: [420, 120, 500, 32, 32, 26, 64, 200], th: [20, 14], weight: 2, desc: 'He said you could borrow it. He said it by dropping it.', bark: 'Borrowing! Not stealing. Borrowing.' },
  knight_shield:{ name: 'Muck Knight\'s Shield', dur: 8, kind: 'blunt', L: [200, 90, 300, 10, 22, 12, 40, 100], thrust: true, th: [18, 30], weight: 2, shield: true, desc: 'Heraldry: a brown blob on a brown field.', bark: 'Defensive posture: engaged.' },
  pillar_chunk: { name: 'Pillar Chunk', dur: 3, kind: 'blunt', L: [450, 130, 600, 24, 40, 24, 50, 130], H: [720, 140, 780, 42, 70, 36, 52, 90], th: [30, 60], weight: 3, desc: 'Load-bearing. Formerly.', bark: 'Structural integrity: mine now.' },
  goblin_door:  { name: 'Goblin Door', dur: 4, kind: 'blunt', L: [260, 100, 360, 14, 26, 14, 44, 120], thrust: true, th: [20, 30], weight: 2, shield: true, desc: 'Knock knock. Who\'s there? Consequences.', bark: 'I\'ll see myself in.' },
};
export const JUNK = J;
export const JUNK_IDS = Object.keys(J);
export const wid = id => 'junk_' + id;
export const junkOf = wpnId => wpnId?.startsWith('junk_') ? wpnId.slice(5) : null;

function swing(a, base, o = {}) {
  const [st, ac, rc, dmg, po, sta, reach, arc] = a, half = arc * Math.PI / 360;
  const sw = { shape: o.thrust ? 'thrust' : 'arc', from: -half, to: half, wind: st / 1000, act: ac / 1000, rec: rc / 1000, reach: reach / base[6], dmg: dmg / base[3], poise: po / base[4], knock: o.knock ?? (170 + po * 4), lunge: o.lunge ?? 120, stam: sta / base[5], w: 12 };
  return sw;
}
for (const id of JUNK_IDS) {
  const j = J[id], L = j.L, H = j.H || [L[0] * 1.9, L[1] * 1.2, L[2] * 1.6, L[3] * 1.8, L[4] * 2.1, L[5] * 2, L[6] + 2, L[7]];
  const light = swing(L, L, { thrust: j.thrust }), light2 = { ...light, from: light.to, to: light.from };
  const heavy = swing(H, L, { thrust: j.thrust, knock: 360 + H[4] * 3, lunge: 160 });
  R.weapons[wid(id)] = {
    id: wid(id), type: 'melee', junk: true, junkId: id, name: j.name, age: 0, desc: j.desc, dur: j.dur,
    dmg: L[3], kind: j.kind, weight: j.weight, reach: L[6], stam: L[5], poise: L[4], speed: 1,
    guard: j.shield ? .92 : .55, guardCost: j.shield ? .5 : 1, parryWin: j.shield ? .2 : .16, riposteMult: 3, color: '#fff4dc',
    combo: [light, light2], heavy,
    run: { ...light, lunge: 380, dmg: light.dmg * 1.25, poise: light.poise * 1.3, wind: Math.max(.08, light.wind * .7) },
    roll: { ...light, shape: j.thrust ? 'thrust' : 'spin', lunge: 80, wind: Math.max(.05, light.wind * .5) },
  };
}

// ------------------------------------------------------------------ art (grip at 0,0, pointing +x)
const ART = {
  stool(c) { rrect(c, -4, -6, 36, 9, 3, '#b07a42', 2.5); bar(c, 6, 3, 2, 14, '#8a5a2a', 3); bar(c, 18, 3, 18, 15, '#8a5a2a', 3); bar(c, 28, 3, 32, 14, '#8a5a2a', 3); },
  cabbage(c, t) { circ(c, 12, 0, 11, '#8ac850'); ell(c, 9, -2, 6, 8, '#a8e070', 2); thin(c, 12, -9, 12, 8, '#5a8a30', 2); thin(c, 4, 0, 20, 0, '#5a8a30', 1.5); },
  chicken(c, t) { const f = Math.sin(t * 30) * 4; ell(c, 14, 0, 12, 9, '#fff4dc'); poly(c, [6, -4, -2, -12 - f, 0, 2], '#f0e0c0', 2); circ(c, 24, -7, 6, '#fff4dc', 2.5); poly(c, [29, -8, 35, -6, 29, -4], GOLD, 2); poly(c, [22, -13, 24, -18, 26, -13], RED, 2); circ(c, 25, -8, 1.4, INK, 0); thin(c, 12, 8, 10, 14, GOLD, 2); thin(c, 16, 8, 18, 14, GOLD, 2); },
  pitchfork(c) { bar(c, -12, 0, 56, 0, '#a07040', 3.5); bar(c, 56, -7, 56, 7, '#8a8a96', 3); for (const y of [-7, 0, 7]) bar(c, 56, y, 70, y, '#9aa0aa', 2.2); },
  cartwheel(c, t) { c.save(); c.translate(20, 0); circ(c, 0, 0, 20, null, 6); c.strokeStyle = '#8a5a2a'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 20, 0, TAU); c.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 0; thin(c, 0, 0, Math.cos(a) * 18, Math.sin(a) * 18, '#6a4020', 3); } circ(c, 0, 0, 5, '#5a3a1a', 2.5); c.restore(); },
  eel(c, t) { c.lineCap = 'round'; const w = k => Math.sin(t * 14 + k * 5) * 5; c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); for (let i = 0; i <= 10; i++) { const x = i * 8; i ? c.lineTo(x, w(i / 10)) : c.moveTo(x, w(0)); } c.stroke(); c.strokeStyle = '#4a6a5a'; c.lineWidth = 6; c.stroke(); circ(c, 80, w(1), 6, '#5a7a6a', 2.5); circ(c, 82, w(1) - 2, 1.6, '#ffec5c', 0); if (Math.sin(t * 9) > .5) { thin(c, 40, -10, 46, -18, '#ffec5c', 2); thin(c, 46, -18, 50, -12, '#ffec5c', 2); } },
  bell(c) { bar(c, -4, 0, 10, 0, '#6a4a2a', 4); poly(c, [12, -8, 30, -16, 36, -16, 36, 16, 30, 16, 12, 8], '#d8a840'); ell(c, 36, 0, 4, 16, '#b88a30', 2.5); circ(c, 40, 0, 4, '#8a6a2a', 2); },
  lute(c) { bar(c, -6, 0, 18, 0, '#8a5a2a', 4); ell(c, 30, 0, 14, 11, '#c88a4a'); circ(c, 30, 0, 4, '#4a2a1a', 1.5); for (const y of [-2, 0, 2]) thin(c, -6, y * .6, 36, y, '#fff4dc', .8); rrect(c, -12, -4, 8, 8, 2, '#6a3a1a', 2); },
  ham(c) { bar(c, -4, 0, 8, 0, '#fff4dc', 4); ell(c, 22, 0, 16, 12, '#d06a5a'); ell(c, 24, -2, 10, 6, '#e8927a', 0); circ(c, 8, 0, 4, '#fff4dc', 2); },
  torch(c, t) { bar(c, -4, 0, 26, 0, '#8a5a2a', 4.5); const f = Math.sin(t * 20) * 2; poly(c, [25, -6, 33 + f, -14, 42 + f, -2, 38, 6, 26, 6], '#ff8a2a', 2.5); poly(c, [28, -2, 34, -7, 37, 1, 29, 3], '#ffec5c', 0); },
  bandit_sword(c) { poly(c, [4, -3, 32, -2, 38, 0, 32, 2, 4, 3], '#c8ced8', 2.5); thin(c, 6, -1, 30, -1, '#fff', 1); bar(c, 3, -7, 3, 7, '#8a6a3a', 3); bar(c, -7, 0, 0, 0, '#5a3a2a', 4); },
  knight_shield(c) { ell(c, 12, 0, 11, 16, '#7a5a3a'); ell(c, 12, 0, 7, 11, '#6a9a4a', 2); circ(c, 14, -3, 1.6, INK, 0); circ(c, 10, -3, 1.6, INK, 0); },
  pillar_chunk(c) { poly(c, [0, -12, 30, -16, 40, -4, 34, 14, 6, 12, -4, 2], '#b8ae9a'); thin(c, 10, -8, 18, 6, '#7a7262', 2); thin(c, 24, -12, 28, 0, '#7a7262', 2); },
  goblin_door(c) { rrect(c, 2, -18, 26, 36, 3, '#8a5a2a'); for (const y of [-10, 0, 10]) thin(c, 4, y, 26, y, '#5a3a1a', 2); circ(c, 24, 2, 2.5, GOLD, 1.5); },
};
export function drawJunk(ctx, id, t = 0) { const f = ART[id]; if (f) f(ctx, t); else circ(ctx, 10, 0, 9, '#aaa'); }

// ------------------------------------------------------------------ ground prop
export class JunkProp extends Entity {
  constructor(x, y, id, dur) {
    super({ x, y, r: 13, body: false, solid: false, autoMove: true, friction: 6, layer: 1, team: 'neutral' });
    this.junkId = id; this.max = J[id].dur; this.dur = Math.max(1, Math.min(this.max, dur ?? this.max)); this.tags.add('junk');
    this.rot = rand(-.5, .5); this.seed = rand(10); this.age = 0; this.hop = 0;
    this.interact = { label: `Grab: ${J[id].name}`, range: 16, fn: (scene, p) => R.a0?.grabJunk?.(p, this) };
  }
  update(dt, scene) {
    this.age += dt; const f = Math.exp(-5 * dt); this.vx *= f; this.vy *= f;
    if (this.junkId === 'chicken') { this.hop -= dt; if (this.hop <= 0) { this.hop = rand(.8, 2.2); const a = rand(TAU); this.vx += Math.cos(a) * 40; this.vy += Math.sin(a) * 40; } }
    const p = scene.player; this.interact.label = p?.a0junk ? `Swap for: ${J[this.junkId].name}` : `Grab: ${J[this.junkId].name}`;
  }
  draw(ctx, scene) {
    const t = scene.time, last = this.dur === 1 && this.max > 1;
    const pop = Math.min(1, this.age * 5), bob = Math.sin(t * 3 + this.seed) * 1.5;
    ctx.fillStyle = 'rgba(20,10,30,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 6, 0, 0, TAU); ctx.fill();
    // soft pickup ring so players read "this is grabbable"
    ctx.save(); ctx.globalAlpha = .3 + .2 * Math.sin(t * 4 + this.seed); ctx.strokeStyle = last ? GOLD : '#fff4dc'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.ellipse(0, 0, 22, 9, 0, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.translate(-14, -10 + bob); ctx.scale(pop, pop); ctx.rotate(this.rot);
    if (last) { ctx.shadowColor = GOLD; ctx.shadowBlur = 10 + Math.sin(t * 8) * 5; }
    drawJunk(ctx, this.junkId, t); ctx.restore();
    if (this.dur < this.max) drawCracks(ctx, this.dur, this.max, 0, -32);
  }
}
export function drawCracks(ctx, dur, max, x, y) { // tiny durability pips
  const n = Math.min(max, 10), w = n * 6; for (let i = 0; i < n; i++) { const on = i < Math.ceil(dur / max * n); ctx.fillStyle = on ? (dur === 1 ? GOLD : PAPER) : 'rgba(27,20,38,.6)'; ctx.fillRect(x - w / 2 + i * 6, y, 4, 4); }
}
R.props.a0_junk = (scene, x, y, o = {}) => new JunkProp(x, y, o.id || pickOne(['stool', 'cabbage', 'pitchfork']), o.dur);
export function dropJunk(scene, x, y, id, dur, fling) {
  if (!J[id] || !scene) return null;
  if (scene.map.walkBlocked(x, y)) { const p = scene.map.randomFloor(scene.rng, { x, y }, 60); x = p.x; y = p.y; }
  const e = scene.add(new JunkProp(x, y, id, dur)); if (fling) { e.vx = fling.x; e.vy = fling.y; }
  return e;
}

// ------------------------------------------------------------------ thrown junk (Yeet)
export class ThrownJunk extends Projectile {
  constructor(owner, id, dur, angle) {
    const j = J[id];
    super({ x: owner.x + Math.cos(angle) * 14, y: owner.y + Math.sin(angle) * 14, angle, speed: 520, owner, team: 'player', dmg: j.th[0] * (owner.dmgMult || 1), poise: j.th[1], knock: 160 + j.th[1] * 3, kind: j.kind === 'fire' ? 'fire' : j.kind, r: 12, range: 320, life: 1.2 });
    this.junkId = id; this.dur = dur; this.spin = 0; this.junkThrow = true; this.trail = false;
  }
  update(dt, scene) { this.spin += dt * 16; super.update(dt, scene); }
  expire(scene, impact) {
    if (this.dead) return; super.expire(scene, impact);
    const left = this.dur - 1, back = impact ? 26 : 0;
    const x = this.x - Math.cos(this.angle) * back, y = this.y - Math.sin(this.angle) * back;
    if (left > 0) dropJunk(scene, x, y, this.junkId, left, { x: Math.cos(this.angle) * 60, y: Math.sin(this.angle) * 60 });
    else { G.fx('dust', scene, x, y, { n: 8 }); G.sfx('hit', { pitch: .7 }); scene.floatText(x, y - 30, 'Snap!', PAPER, 14, .8); }
    if (this.junkId === 'torch') igniteNear(scene, x, y, 40);
  }
  draw(ctx) { const k = Math.min(1, this.traveled / 320); ctx.fillStyle = 'rgba(20,10,30,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, 12, 4, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.translate(0, -18 - Math.sin(k * Math.PI) * 18); ctx.rotate(this.spin); ctx.translate(-16, 0); drawJunk(ctx, this.junkId, G.time); ctx.restore(); }
}

// ------------------------------------------------------------------ snap effects
const hostiles = (scene, p, x, y, r) => scene.entities.filter(e => !e.dead && e.hp != null && e.hp > 0 && scene.hostile(p, e) && !e.untargetable && (e.x - x) ** 2 + (e.y - y) ** 2 < (r + (e.r || 0)) ** 2);
const zap = (scene, p, x, y, r, dmg, o = {}) => scene.hit({ owner: p, team: 'player', shape: 'circle', x, y, r, dmg: dmg * (p.dmgMult || 1), poise: o.poise ?? dmg, knock: o.knock ?? 260, kind: o.kind || 'blunt', hitSet: o.set || new Set(), snapFx: true });
function shard(scene, p, x, y, a, dmg, color = '#b07a42', o = {}) {
  const s = new Projectile({ x, y, angle: a, speed: o.speed || 560, owner: p, team: 'player', dmg: dmg * (p.dmgMult || 1), poise: o.poise ?? 6, knock: o.knock ?? 120, kind: o.kind || 'pierce', r: o.r || 6, range: o.range || 220, life: 1.5, pierce: o.pierce || 0, color, width: 4 });
  if (o.draw) s.draw = o.draw; scene.add(s); return s;
}
export function distract(e, target, t) { if (!e || e.isBoss || !e.isEnemyAI) return; e.a0distract = { target, t }; e.cancelAttack?.(); }

const SNAP = {
  stool(scene, p, tg, a) { for (let i = -1; i <= 1; i++) shard(scene, p, p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30, a + i * .52, 6); scene.floatText(p.x, p.y - 60, 'Legs everywhere!', PAPER, 14); },
  cabbage(scene, p, tg, a) {
    const x = p.x + Math.cos(a) * 30, y = p.y + Math.sin(a) * 30;
    for (const e of hostiles(scene, p, x, y, 60)) if (e.isEnemyAI) { e.a0blind = 1.5; e.cancelAttack?.(); }
    for (let i = 0; i < 18; i++) { const b = rand(TAU), s = rand(40, 180); scene.particles.push({ x, y, z: 14, vx: Math.cos(b) * s, vy: Math.sin(b) * s, vz: rand(40, 160), life: .9, max: .9, size: 6, color: Math.random() < .5 ? '#8ac850' : '#c8f090', grav: 300 }); }
    scene.floatText(x, y - 40, 'SLAW BURST', '#a8e070', 16);
  },
  chicken(scene, p, tg, a) {
    const c = scene.add(new Decoy(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, a));
    for (const e of hostiles(scene, p, p.x, p.y, 200)) distract(e, c, 2);
    scene.floatText(p.x, p.y - 70, 'The chicken leaves, deeply offended.', PAPER, 13, 2.2);
    scene.floatText(p.x, p.y - 52, '(No chickens were harmed.)', '#c8c0d8', 11, 2.2);
  },
  pitchfork(scene, p, tg) { if (tg && !tg.isBoss) { tg.a0bleed = { t: 4, dps: 4, acc: 0 }; tg.poiseRegen0 ??= tg.poiseRegen; tg.poiseRegen = 0; scene.floatText(tg.x, tg.y - 50, 'Tines stay in.', PAPER, 13); } else if (tg) tg.a0bleed = { t: 4, dps: 4, acc: 0 }; },
  cartwheel(scene, p, tg, a) {
    shard(scene, p, p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, a, 20, '#8a5a2a', { speed: 340, range: 300, r: 16, pierce: 9, poise: 30, knock: 300, kind: 'blunt', draw(ctx, sc) { ctx.save(); ctx.translate(0, -18); ctx.rotate(sc.time * 18); ctx.translate(-20, 0); ART.cartwheel(ctx, 0); ctx.restore(); } });
    scene.floatText(p.x, p.y - 60, 'Wheel: deployed.', PAPER, 14);
  },
  eel(scene, p, tg) {
    const x = tg?.x ?? p.x, y = tg?.y ?? p.y;
    for (const e of hostiles(scene, p, x, y, 40)) if (!e.isBoss) e.stagger(1.2); else e.poise -= 30;
    p.hp = Math.max(1, p.hp - 3); scene.floatText(p.x, p.y - 50, '-3 (conductive)', '#ffec5c', 13);
    for (let i = 0; i < 10; i++) scene.particles.push({ x: x + rand(-30, 30), y: y + rand(-20, 20), z: rand(5, 40), vx: 0, vy: 0, life: .25, max: .25, size: 3, color: '#ffec5c', top: true });
    G.sfx('laser', { pitch: 1.6 });
  },
  bell(scene, p, tg, a) {
    const x = p.x + Math.cos(a) * 26, y = p.y + Math.sin(a) * 26;
    G.fx('shockwave', scene, x, y, { r: 110, color: GOLD }); scene.shake(10, .4); G.sfx('hit_heavy', { pitch: .5 });
    for (const e of hostiles(scene, p, x, y, 110)) { if (e.isBoss) { e.poise -= 30; if (e.poise <= 0) { e.poise = e.maxPoise; e.stagger(1.4); e.riposteT = 1.4; } } else e.stagger(1.4); }
    scene.floatText(x, y - 60, 'BONG', GOLD, 30, 1.2);
  },
  lute(scene, p, tg, a) {
    for (const e of hostiles(scene, p, p.x, p.y, 140)) { if (Math.abs(angleDiff(a, angleTo(p.x, p.y, e.x, e.y))) < Math.PI / 4) { e.poise -= 40; if (e.poise <= 0 && !e.isBoss) { e.poise = e.maxPoise; e.stagger(1); } const k = 520 * (1 - (e.knockResist || 0)); e.vx += Math.cos(a) * k; e.vy += Math.sin(a) * k; } }
    for (let i = 0; i < 6; i++) scene.particles.push({ x: p.x + Math.cos(a) * 30, y: p.y + Math.sin(a) * 30, z: 20, vx: Math.cos(a + rand(-.7, .7)) * 260, vy: Math.sin(a + rand(-.7, .7)) * 260, life: .6, max: .6, size: 10, color: '#d27bff', top: true, draw(ctx) { txt(ctx, '♪', 0, 0, 18, '#d27bff'); } });
    scene.floatText(p.x, p.y - 60, 'FINAL CHORD', '#d27bff', 18);
  },
  ham(scene, p, tg, a) {
    for (let i = 0; i < 3; i++) dropHamlet(scene, p.x + rand(-60, 60), p.y + rand(-50, 50));
    for (const e of hostiles(scene, p, p.x, p.y, 220)) if (e.kind === 'wolf' || e.kind === 'dragon_whelp') { const h = scene.entities.filter(o => o.tags?.has('hamlet') && !o.dead).sort((a, b) => dist(e.x, e.y, a.x, a.y) - dist(e.x, e.y, b.x, b.y))[0]; if (h) distract(e, h, 3); }
    scene.floatText(p.x, p.y - 60, 'Hamlets!', '#e8927a', 16);
  },
  torch(scene, p, tg, a) {
    zap(scene, p, p.x, p.y, 70, 18, { kind: 'fire', poise: 20 }); igniteNear(scene, p.x, p.y, 80); G.fx('fire', scene, p.x, p.y, { n: 20 });
    for (const e of hostiles(scene, p, p.x, p.y, 300)) if (e.kind === 'wolf' && e.isEnemyAI) { e.ai.fleeT = 5; e.cancelAttack(); e.setState('flee'); }
  },
  bandit_sword(scene, p, tg, a, spec) { if (tg && !tg.dead) { const r = tg.takeHit({ ...spec, dmg: (spec.dmg || 10) * .5, poise: 10, hitSet: null, angle: a }, scene); if (r) scene.floatText(tg.x, tg.y - 70, 'Hilt, too!', PAPER, 13); } },
  knight_shield(scene, p, tg, a) { zap(scene, p, p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30, 50, 12, { poise: 40, knock: 500 }); for (const e of hostiles(scene, p, p.x, p.y, 320)) if (e.kind === 'muck_knight' && e.isEnemyAI) { e.stagger(3); scene.floatText(e.x, e.y - 60, 'My shield!', PAPER, 13); } },
  pillar_chunk(scene, p, tg, a) { if (tg?.kind === 'gristlemaw') return; const x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 34; zap(scene, p, x, y, 60, 18, { poise: 40 }); G.fx('dust', scene, x, y, { n: 20 }); for (let i = 0; i < 6; i++) shard(scene, p, x, y, rand(TAU), 4, '#b8ae9a', { speed: 300, range: 90 }); },
  goblin_door(scene, p, tg, a) { const x = p.x + Math.cos(a) * 34, y = p.y + Math.sin(a) * 34; const hits = zap(scene, p, x, y, 70, 22, { poise: 50, knock: 300 }); for (const h of hits) if (!h.target.isBoss) h.target.stagger?.(1.2); G.fx('dust', scene, x, y, { n: 16 }); scene.floatText(x, y - 50, 'SLAM', PAPER, 20); scene.shake(8, .3); },
};
export function snapEffect(id, scene, p, tg, a, spec) { try { SNAP[id]?.(scene, p, tg, a, spec); } catch (e) { console.error('[a0 snap]', e); } }

// ---- decoy chicken + hamlets ----
class Decoy extends Entity {
  constructor(x, y, a) { super({ x, y, r: 10, body: false, solid: true, team: 'neutral', layer: 1 }); this.a = a + rand(-.8, .8); this.t = 0; this.tags.add('decoy'); }
  update(dt, scene) { this.t += dt; if (Math.random() < dt * 3) this.a += rand(-1.5, 1.5); this.vx = Math.cos(this.a) * 190; this.vy = Math.sin(this.a) * 190; if (this.t > 3) { this.dead = true; G.fx('poof', scene, this.x, this.y, { size: 10 }); } if (Math.random() < dt * 6) scene.particles.push({ x: this.x, y: this.y, z: 12, vx: rand(-30, 30), vy: -20, life: .7, max: .7, size: 4, color: '#fff4dc', grav: 120 }); }
  draw(ctx, scene) { ctx.save(); ctx.translate(-16, -14 + Math.abs(Math.sin(scene.time * 18)) * -6); if (Math.cos(this.a) < 0) { ctx.scale(-1, 1); ctx.translate(-32, 0); } ART.chicken(ctx, scene.time); ctx.restore(); }
}
class Hamlet extends Entity {
  constructor(x, y) { super({ x, y, r: 8, body: false, solid: false, autoMove: false, team: 'neutral', layer: 1 }); this.t = 0; this.tags.add('hamlet'); }
  update(dt) { this.t += dt; if (this.t > 5) this.dead = true; }
  draw(ctx) { ell(ctx, 0, -5, 8, 6, '#d06a5a', 2.5); circ(ctx, -6, -5, 2.5, '#fff4dc', 1.5); }
}
export function dropHamlet(scene, x, y) { return scene.add(new Hamlet(x, y)); }

// pool of junk by place (used by spawners)
export const JUNK_TABLE = {
  town: ['stool', 'stool', 'cabbage', 'cabbage', 'chicken', 'ham', 'lute', 'torch', 'pitchfork'],
  wild: ['stool', 'cabbage', 'pitchfork', 'cartwheel', 'eel', 'torch', 'ham', 'chicken'],
  bog: ['eel', 'eel', 'pitchfork', 'cabbage', 'stool'],
  arena: ['cartwheel', 'bell', 'stool', 'stool', 'torch', 'ham'],
};
export function junkPick(kind = 'wild') { return pickOne(JUNK_TABLE[kind] || JUNK_TABLE.wild); }
void hughBark; void A0; void spawnMuck;
