// Age 4 signature system: DESTRUCTIBLE COVER.
// Cover pieces are neutral, axis-aligned boxes with a material. Bullets that cross them hit them; actors pressed
// against them are "Snug" and protected inside a frontal arc that SHRINKS as the cover is shot apart
// (75° -> 55° -> 35° half-angle). Cars burn and explode, concrete crumbles once, sandbags only fall to explosives.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { Actor } from '../../core/actor.js';
import { WorldScene } from '../../core/worldscene.js';
import { clamp, angleTo, angleDiff, rand, TAU, makeRng, hashStr } from '../../core/math.js';
import { A4, INK, PAPER, GOLD, RED, TEAL, rrect, circ, ell, poly, line, shade, deg, wrap, hughBark, pick } from './util.js';

// ---------------------------------------------------------------- materials
export const MAT = {
  paper: { hp: 80, mult: { bullet: 1.5, pellet: 1.5, explosion: 3, fire: 3, melee: 1.5 }, pass: .5, chips: ['#e8dcc0', '#c8b890', '#fff4dc'], name: 'flimsy' },
  wood: { hp: 140, mult: { bullet: 1.2, pellet: 1.4, explosion: 2.5, fire: 2.5, melee: 1.2 }, chips: ['#b08040', '#8a6030', '#d0a060'], name: 'wooden' },
  glass: { hp: 40, mult: { bullet: 2, pellet: 2, explosion: 4, fire: 1, melee: 2 }, chips: ['#bfe8ff', '#ffffff', '#8ac8e8'], name: 'glass' },
  sandbag: { hp: 420, mult: { bullet: .5, pellet: .4, explosion: 1.2, fire: .2, melee: .4 }, floorFrac: .34, chips: ['#c8a870', '#a88850', '#e0c890'], name: 'sandbag' },
  sheetmetal: { hp: 340, mult: { bullet: 1, pellet: 1.3, explosion: 1.5, fire: 1, melee: .6 }, chips: ['#c8d0d8', '#ffec5c', '#8a98a8'], name: 'metal' },
  concrete: { hp: 650, mult: { bullet: .25, pellet: .2, explosion: 2, fire: 0, melee: .2 }, crumble: { scale: .62, hp: 200 }, chips: ['#c8c4bc', '#a8a49c', '#e0dcd4'], name: 'concrete' },
  steel: { hp: Infinity, mult: { bullet: 0, pellet: 0, explosion: 0, fire: 0, melee: 0 }, chips: ['#8a98a8', '#fff'], name: 'steel' },
};
const STAGES = [{ min: .67, arc: deg(75) }, { min: .34, arc: deg(55) }, { min: 0, arc: deg(35) }];

// ---------------------------------------------------------------- kinds (footprint w x d, height H)
export const KINDS = {
  sedan: { mat: 'sheetmetal', w: 84, d: 36, H: 26, fuel: true, label: 'sedan' },
  cop_car: { mat: 'sheetmetal', w: 86, d: 36, H: 26, fuel: true, label: 'squad car' },
  van: { mat: 'sheetmetal', w: 96, d: 42, H: 36, fuel: true, label: 'delivery van' },
  jeep: { mat: 'sheetmetal', w: 72, d: 38, H: 24, fuel: true, label: 'army jeep' },
  dumpster: { mat: 'sheetmetal', w: 60, d: 32, H: 30, label: 'dumpster' },
  sandbags: { mat: 'sandbag', w: 84, d: 22, H: 22, label: 'sandbags' },
  sandbags_v: { mat: 'sandbag', w: 22, d: 72, H: 22, label: 'sandbags' },
  jersey: { mat: 'concrete', w: 78, d: 18, H: 20, label: 'jersey barrier' },
  jersey_v: { mat: 'concrete', w: 18, d: 70, H: 20, label: 'jersey barrier' },
  planter: { mat: 'concrete', w: 42, d: 42, H: 18, label: 'planter' },
  pillar: { mat: 'concrete', w: 30, d: 30, H: 60, tall: true, label: 'pillar' },
  podium: { mat: 'concrete', w: 76, d: 46, H: 30, label: 'podium' },
  newsstand: { mat: 'paper', w: 52, d: 30, H: 34, label: 'newsstand' },
  cafe: { mat: 'paper', w: 36, d: 36, H: 16, label: 'café table' },
  hedge: { mat: 'paper', w: 76, d: 22, H: 24, label: 'hedge' },
  desk: { mat: 'paper', w: 66, d: 30, H: 20, label: 'desk' },
  bingo: { mat: 'paper', w: 70, d: 34, H: 16, label: 'bingo table' },
  crates: { mat: 'wood', w: 46, d: 40, H: 34, label: 'crates' },
  bar: { mat: 'concrete', w: 110, d: 26, H: 26, label: 'bar counter' },
  phonebooth: { mat: 'glass', w: 34, d: 34, H: 56, tall: true, label: 'phone booth' },
  busstop: { mat: 'glass', w: 84, d: 24, H: 44, label: 'bus stop' },
  armored: { mat: 'steel', w: 104, d: 46, H: 40, label: 'armored car' },
  flagpole: { mat: 'steel', w: 12, d: 12, H: 90, tall: true, label: 'flagpole' },
  bleachers: { mat: 'steel', w: 220, d: 44, H: 40, tall: true, label: 'bleachers' },
  drums: { mat: 'sheetmetal', w: 40, d: 34, H: 30, fuel: true, small: true, label: 'fuel drums' },
};
const CAR_COLS = ['#e0364c', '#3a7ab8', '#2ec4b6', '#ffc53d', '#8a5ad8', '#e8eef4', '#5a8a3a'];

// ---------------------------------------------------------------- the Cover entity
export class Cover extends Actor {
  constructor(kind, x, y, o = {}) {
    const K = KINDS[kind] || KINDS.sandbags, M = MAT[o.mat || K.mat];
    super({ x, y, team: 'neutral', body: false, solid: false, autoMove: false, mass: Infinity, knockResist: 1, maxPoise: 9999, poise: 9999, shadow: false, layer: 1 });
    this.kind = 'cover'; this.ckind = kind; this.K = K; this.M = M; this.mat = o.mat || K.mat;
    this.hw = K.w / 2; this.hh = K.d / 2; this.H = K.H; this.r = Math.max(this.hw, this.hh);
    this.maxHp = this.hp = (o.hp ?? M.hp) * (o.hpMult || 1); this.sortY = this.hh;
    this.tags.add('cover'); this.noLock = true; this.untargetable = false; this.isCover = true;
    this.seed = hashStr(`${kind}${x | 0}${y | 0}`); this.color = o.color || CAR_COLS[this.seed % CAR_COLS.length];
    this.burnT = 0; this.flashT = 0; this.shakeT = 0; this.crumbled = false; this.hpShowT = 0; this.vaultLock = 0;
    this.tagName = o.name || K.label; this.owner = o.owner || null; this.mission = o.mission || null;
  }
  onAdd(scene) { (scene.a4covers ||= []).push(this); }
  get frac() { return this.M.hp === Infinity ? 1 : this.hp / this.maxHp; }
  get stage() { const f = this.frac; return f >= .67 ? 0 : f >= .34 ? 1 : 2; }
  get halfArc() { return STAGES[this.stage].arc; }
  // closest point on the footprint to (px,py)
  closest(px, py) { return { x: clamp(px, this.x - this.hw, this.x + this.hw), y: clamp(py, this.y - this.hh, this.y + this.hh) }; }
  edgeDist(px, py) { const c = this.closest(px, py); return Math.hypot(px - c.x, py - c.y); }
  // segment entry param (slab test) against the footprint grown by pad, or null
  segEnter(x0, y0, x1, y1, pad = 0) {
    const dx = x1 - x0, dy = y1 - y0; let t0 = 0, t1 = 1;
    const ax = [this.x - this.hw - pad, this.x + this.hw + pad], ay = [this.y - this.hh - pad, this.y + this.hh + pad];
    for (const [p, d, lo, hi] of [[x0, dx, ax[0], ax[1]], [y0, dy, ay[0], ay[1]]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return null; continue; }
      let a = (lo - p) / d, b = (hi - p) / d; if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) return null;
    }
    return t0;
  }
  update(dt, scene) {
    this.tickActor(dt); this.vx = this.vy = 0;
    if (this.flashT > 0) this.flashT -= dt; if (this.shakeT > 0) this.shakeT -= dt; if (this.hpShowT > 0) this.hpShowT -= dt; if (this.vaultLock > 0) this.vaultLock -= dt;
    if (this.burnT > 0) {
      this.burnT -= dt;
      if (rand() < dt * 30) scene.particles.push({ x: this.x + (rand() - .5) * this.hw * 1.4, y: this.y, z: this.H + rand() * 6, vx: (rand() - .5) * 20, vy: 0, vz: 60 + rand() * 60, gz: -10, life: .5, max: .5, size: 7, color: rand() < .5 ? '#ff8a2a' : '#ffd23a', top: true });
      if (rand() < dt * 8) G.fx('smoke', scene, this.x, this.y - this.H, { n: 1 });
      if (this.burnT <= 0) this.explodeFuel(scene);
    }
  }
  // all damage to cover goes through here; kind: bullet|pellet|explosion|fire|melee
  damage(amount, kind, scene, src = {}) {
    if (this.dead || this.M.hp === Infinity) { if (scene && kind !== 'explosion' && rand() < .5) this.chips(scene, src, 2); return 0; }
    const k = kind === 'laser' || kind === 'plasma' ? 'bullet' : kind === 'slash' || kind === 'blunt' || kind === 'pierce' ? 'melee' : kind;
    let dmg = amount * (this.M.mult[k] ?? 1); if (dmg <= 0) return 0;
    const before = this.stage;
    this.hp -= dmg; this.flashT = .08; this.shakeT = .12; this.hpShowT = 3;
    if (this.M.floorFrac && k !== 'explosion' && this.hp < this.maxHp * this.M.floorFrac) this.hp = this.maxHp * this.M.floorFrac;
    if (scene) this.chips(scene, src, k === 'explosion' ? 10 : 3);
    if (this.hp <= 0) { this.hp = 0; this.breakDown(scene, src); return dmg; }
    if (this.stage !== before && scene) { G.fx('dust', scene, this.x, this.y - this.H / 2, { n: 8 }); G.sfx(this.mat === 'glass' ? 'parry' : 'hit_heavy', { vol: .5 }); }
    return dmg;
  }
  chips(scene, src, n) {
    const a0 = src.angle != null ? src.angle + Math.PI : rand() * TAU, cx = src.x ?? this.x, cy = src.y ?? this.y;
    const p = this.closest(cx, cy);
    for (let i = 0; i < n; i++) { const a = a0 + (rand() - .5) * 1.6, s = 60 + rand() * 140; scene.particles.push({ x: p.x, y: p.y, z: this.H * (.3 + rand() * .7), vz: 80 + rand() * 120, gz: 600, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6, life: .5 + rand() * .3, max: .8, size: 3 + rand() * 3, color: pick(this.M.chips), fade: false }); }
  }
  breakDown(scene, src) {
    if (this.burnT > 0) return;
    if (this.K.fuel && scene) { this.hp = 1; this.burnT = 2.0; this.hpShowT = 3; G.sfx('fire'); scene.floatText(this.x, this.y - this.H - 20, 'FUEL LEAK!', '#ff8a2a', 16, 1.4); const p = scene.player; if (p && Math.hypot(p.x - this.x, p.y - this.y) < 260) hughBark(pick(["That car's warranty is about to expire.", 'Everyone, please step away from the flammable sedan.', 'Burning car. Not ideal. Moving!']), 3); return; }
    if (this.M.crumble && !this.crumbled) {
      this.crumbled = true; const c = this.M.crumble; this.hw *= c.scale; this.hh *= c.scale; this.H *= .7; this.maxHp = this.hp = c.hp; this.r = Math.max(this.hw, this.hh); this.sortY = this.hh;
      if (scene) { G.fx('dust', scene, this.x, this.y, { n: 18 }); G.sfx('hit_heavy'); }
      return;
    }
    this.destroy(scene);
  }
  destroy(scene) {
    if (this.dead) return; this.dead = true;
    if (scene) {
      G.fx('dust', scene, this.x, this.y, { n: 20 }); G.sfx(this.mat === 'glass' ? 'parry' : 'hit_heavy', { vol: .7 });
      for (let i = 0; i < 16; i++) { const a = rand() * TAU, s = 80 + rand() * 180; scene.particles.push({ x: this.x + (rand() - .5) * this.hw, y: this.y, z: 10, vz: 120 + rand() * 160, gz: 700, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .6, life: .9, max: .9, size: 4 + rand() * 4, color: pick(this.M.chips), fade: false }); }
      const hw = this.hw, hh = this.hh, col = this.M.chips[1], seed = this.seed;
      scene.decals.push({ x: this.x, y: this.y, life: 60, fade: 5, draw(ctx) { const r = makeRng(seed); ctx.fillStyle = 'rgba(27,20,38,.22)'; ctx.beginPath(); ctx.ellipse(0, 0, hw * .9, hh * .9 + 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = col; for (let i = 0; i < 9; i++) { ctx.fillRect((r() - .5) * hw * 1.6, (r() - .5) * hh * 1.4, 3 + r() * 6, 3 + r() * 4); } } });
    }
    this.die(scene, {});
  }
  explodeFuel(scene) {
    if (this.dead) return; this.dead = true; const x = this.x, y = this.y;
    G.fx('explosion', scene, x, y, { r: 120 }); G.sfx('explosion'); scene.shake(16, .5); G.hitstop(.05);
    const hs = new Set(); if (scene.player) hs.add(scene.player); // Hugh takes a gentler share: it's the city's car, not his fault
    scene.hit({ owner: this, team: 'wild', shape: 'circle', x, y, r: 120, dmg: this.K.small ? 60 : 90, poise: 160, knock: 520, kind: 'explosion', hitSet: hs, a4src: this });
    const pl = scene.player; if (pl && !pl.dead && Math.hypot(pl.x - x, pl.y - y) < 120 + pl.r) pl.takeHit?.({ owner: this, team: 'wild', dmg: this.K.small ? 26 : 38, poise: 120, knock: 460, kind: 'explosion', x, y, angle: Math.atan2(pl.y - y, pl.x - x), a4src: this }, scene);
    for (let i = 0; i < 4; i++) scene.decals.push({ x: x + (rand() - .5) * 60, y: y + (rand() - .5) * 30, life: 30, fade: 6, draw(ctx) { ctx.fillStyle = 'rgba(30,20,20,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 26, 16, 0, 0, TAU); ctx.fill(); } });
    const wreck = new Cover(this.ckind === 'drums' ? 'crates' : 'dumpster', x, y, { mat: 'sheetmetal', hp: 160, color: '#3a3438' }); wreck.burnedOut = true; wreck.hw = this.hw * .9; wreck.hh = this.hh * .9; wreck.H = this.H * .6; wreck.ckind = 'wreck'; wreck.K = { ...this.K, fuel: false }; scene.add(wreck);
    this.die(scene, {});
  }
  // takeHit: only reached by 'wild' hits or hitsNeutral specs
  takeHit(info, scene) { if (this.dead) return null; this.damage(info.dmg || 0, info.pellet ? 'pellet' : info.kind || 'bullet', scene, info); return { hit: true, killed: this.dead, dmg: 0 }; }
  draw(ctx, scene) {
    const t = scene.time; ctx.save();
    if (this.shakeT > 0) ctx.translate(Math.sin(t * 90) * 2 * this.shakeT / .12, 0);
    drawCover(ctx, this, t);
    ctx.restore();
  }
}

// ---------------------------------------------------------------- art
function holes(ctx, c, n, w, h, oy) { const r = makeRng(c.seed); ctx.fillStyle = INK; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc((r() - .5) * w * .85, oy + (r() - .5) * h * .8, 1.6 + r() * 2.2, 0, TAU); ctx.fill(); } }
function bites(ctx, c, w, top, n, col) { const r = makeRng(c.seed + 7); for (let i = 0; i < n; i++) { const x = (r() - .5) * w * .9, s = 6 + r() * 9; ctx.beginPath(); ctx.moveTo(x - s, top - 1); ctx.lineTo(x - s * .3, top + s * .8); ctx.lineTo(x + s * .4, top + s * .5); ctx.lineTo(x + s, top - 1); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); } }
function box3(ctx, hw, hh, H, side, top, lw = 3) {
  // front face (y from hh-H .. hh) and top face (y from -hh-H .. hh-H)
  ctx.beginPath(); ctx.roundRect(-hw, -hh - H, hw * 2, hh * 2 + H, 5); ctx.fillStyle = side; ctx.fill();
  ctx.beginPath(); ctx.roundRect(-hw, -hh - H, hw * 2, hh * 2, 5); ctx.fillStyle = top; ctx.fill();
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.beginPath(); ctx.roundRect(-hw, -hh - H, hw * 2, hh * 2 + H, 5); ctx.stroke();
  ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-hw + 2, hh - H); ctx.lineTo(hw - 2, hh - H); ctx.stroke();
}
export function drawCover(ctx, c, t) {
  const hw = c.hw, hh = c.hh, st = c.stage, H = c.H * (st === 2 ? .8 : 1), k = c.ckind, fl = c.flashT > 0;
  // ground shadow
  ctx.fillStyle = 'rgba(10,5,20,.25)'; ctx.beginPath(); ctx.ellipse(0, hh * .4, hw + 6, hh * .8 + 6, 0, 0, TAU); ctx.fill();
  const W = v => fl ? '#ffffff' : v;
  if (k === 'sedan' || k === 'cop_car' || k === 'jeep' || k === 'van') {
    const body = k === 'cop_car' ? '#2a3a6a' : k === 'jeep' ? '#6a7a3a' : c.color, dark = shade(body, .72);
    for (const sx of [-1, 1]) { circ(ctx, sx * hw * .62, hh - 2, 8, '#2a2630', 3); circ(ctx, sx * hw * .62, hh - 2, 3, '#8a8a96', 0); }
    box3(ctx, hw, hh, H * .62, W(dark), W(body));
    if (k !== 'jeep') { const cw = k === 'van' ? hw * .95 : hw * .55, cx = k === 'van' ? 0 : -hw * .05; ctx.beginPath(); ctx.roundRect(cx - cw, -hh - H, cw * 2, hh * 1.5, 7); ctx.fillStyle = W(body); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); rrect(ctx, cx - cw + 5, -hh - H + 4, cw * 2 - 10, hh * .7, 4, W(c.burnedOut ? '#3a3438' : '#9ad8ff'), 2); }
    else { line(ctx, -hw * .2, -hh - H * .62, -hw * .1, -hh - H * 1.2, 3); rrect(ctx, -hw * .9, -hh - H * .62 - 3, hw * .5, 8, 2, W('#4a5a28'), 2); }
    if (k === 'cop_car') { rrect(ctx, -10, -hh - H - 6, 9, 6, 2, (t * 4 | 0) % 2 ? RED : '#5a1a2a', 2); rrect(ctx, 1, -hh - H - 6, 9, 6, 2, (t * 4 | 0) % 2 ? '#2a3a8a' : '#5ab0ff', 2); ctx.fillStyle = PAPER; ctx.font = '900 8px Nunito'; ctx.textAlign = 'center'; ctx.fillText('POLICE', 0, hh - H * .25); }
    if (k === 'van') { ctx.fillStyle = INK; ctx.font = "11px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.fillText('HELPFUL', 0, hh - H * .3); }
    ctx.fillStyle = '#fff4a0'; ctx.beginPath(); ctx.arc(hw - 4, hh - H * .4, 3, 0, TAU); ctx.fill();
  } else if (k === 'sandbags' || k === 'sandbags_v') {
    const r = makeRng(c.seed), rows = st === 2 ? 1 : 2, bw = 18, n = Math.max(2, Math.round(hw * 2 / bw));
    box3(ctx, hw, hh, H * (rows / 2), W('#a88850'), W('#c8a870'), 2);
    for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) { const x = -hw + (i + .5 + (row % 2) * .5) * (hw * 2 / (n + .5)); ell(ctx, x, hh - 6 - row * 10 - H * 0 + (r() - .5), bw * .55, 6, W(row ? '#d8b880' : '#c8a870'), 2); }
  } else if (k === 'jersey' || k === 'jersey_v' || k === 'planter' || k === 'pillar' || k === 'podium' || k === 'bar') {
    const base = k === 'bar' ? '#8a4a2a' : k === 'podium' ? '#c8c4bc' : '#bcb8b0';
    box3(ctx, hw, hh, H, W(shade(base, .8)), W(base));
    if (k === 'jersey' || k === 'jersey_v') { ctx.fillStyle = 'rgba(255,197,61,.8)'; for (let i = -2; i <= 2; i++) ctx.fillRect(i * hw * .4 - 4, hh - H * .6, 8, 4); }
    if (k === 'planter') { for (let i = 0; i < 5; i++) circ(ctx, (i - 2) * hw * .35, -hh - H - 4 + (i % 2) * 3, 8, W(i % 2 ? '#5aa84a' : '#4a903a'), 2); circ(ctx, 0, -hh - H - 12, 4, '#ff6a8a', 1.5); }
    if (k === 'podium') { rrect(ctx, -12, -hh - H - 26, 24, 22, 3, W('#8a3a2a'), 2.5); ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -hh - H - 15, 5, 0, TAU); ctx.fill(); }
    if (k === 'bar') { for (let i = -3; i <= 3; i++) { rrect(ctx, i * 14 - 3, -hh - H - 12, 6, 12, 2, W(['#7ac85a', '#c8703a', '#ffc53d'][(i + 3) % 3]), 1.5); } }
  } else if (k === 'newsstand') {
    box3(ctx, hw, hh, H, W('#2a6a4a'), W('#3a8a5a')); rrect(ctx, -hw + 4, hh - H + 4, hw * 2 - 8, H - 10, 2, W(PAPER), 2);
    ctx.fillStyle = INK; ctx.font = '900 7px Nunito'; ctx.textAlign = 'center'; ctx.fillText(pick2(c, ['ROBOT ROBS BANK', 'SODA BANNED', 'TANTRUM FUMES', 'CRIME UP 300%', 'SWARM? FAKE']), 0, hh - H / 2 + 2);
  } else if (k === 'cafe') {
    line(ctx, 0, hh - 2, 0, -hh, 4); ell(ctx, 0, -hh - H * .4, hw, hh * .6, W('#e8e0d0'), 2.5); ell(ctx, 0, -hh - H * .4 - 26, hw * 1.2, hh * .5, W(c.seed % 2 ? '#e0364c' : '#2ec4b6'), 2.5); line(ctx, 0, -hh - H * .4, 0, -hh - H * .4 - 26, 2);
  } else if (k === 'hedge') {
    const r = makeRng(c.seed); box3(ctx, hw, hh, H, W('#3a7a3a'), W('#5aa84a'));
    for (let i = 0; i < 6; i++) circ(ctx, -hw + 6 + r() * (hw * 2 - 12), -hh - H + 2 + r() * hh, 6 + r() * 4, W(r() < .5 ? '#6ab85a' : '#4a983a'), 0);
  } else if (k === 'desk' || k === 'bingo') {
    for (const sx of [-1, 1]) line(ctx, sx * (hw - 6), hh - 2, sx * (hw - 6), hh - H, 4);
    box3(ctx, hw, hh, 7, W('#7a5030'), W(k === 'bingo' ? '#3a8a5a' : '#9a6a3a'), 2.5);
    if (k === 'bingo') { for (let i = 0; i < 4; i++) rrect(ctx, -hw + 8 + i * (hw / 2), -hh - 4, 12, 9, 1, W(PAPER), 1.5); } else { rrect(ctx, -10, -hh - 22, 20, 14, 2, W('#3a3a48'), 2); rrect(ctx, hw - 22, -hh - 10, 14, 6, 1, W(PAPER), 1.5); }
  } else if (k === 'crates' || k === 'wreck' && c.mat !== 'sheetmetal') {
    box3(ctx, hw, hh, H, W('#a07038'), W('#c8944a')); line(ctx, -hw, hh - H, hw, hh, 2.5); line(ctx, hw, hh - H, -hw, hh, 2.5);
  } else if (k === 'phonebooth' || k === 'busstop') {
    ctx.save(); ctx.globalAlpha = .55; box3(ctx, hw, hh, H, W('#8ac8e8'), W('#bfe8ff'), 0); ctx.restore();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.roundRect(-hw, -hh - H, hw * 2, hh * 2 + H, 4); ctx.stroke();
    rrect(ctx, -hw, -hh - H - 6, hw * 2, 8, 2, W(k === 'phonebooth' ? RED : '#3a7ab8'), 2.5);
    if (st >= 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2; for (let i = 0; i < 4 + st * 3; i++) { const r = makeRng(c.seed + i); const x = (r() - .5) * hw * 1.6, y = hh - r() * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (r() - .5) * 18, y + (r() - .5) * 18); ctx.stroke(); } }
  } else if (k === 'armored') {
    for (const sx of [-1, 1]) circ(ctx, sx * hw * .62, hh - 2, 9, '#2a2630', 3);
    box3(ctx, hw, hh, H, W('#4a5a4a'), W('#6a7a6a')); rrect(ctx, -14, -hh - H - 14, 28, 14, 3, W('#3a4a3a'), 2.5); line(ctx, 8, -hh - H - 8, 26, -hh - H - 10, 4);
    ctx.fillStyle = GOLD; ctx.font = "10px 'Luckiest Guy'"; ctx.textAlign = 'center'; ctx.fillText('BANK', 0, hh - H / 2 + 3);
  } else if (k === 'flagpole') {
    ell(ctx, 0, 0, 10, 5, '#8a8a96', 2); line(ctx, 0, 0, 0, -H, 4); line(ctx, 0, 0, 0, -H, 2, '#c8d0d8');
    const wv = Math.sin(t * 4 + c.seed) * 4; poly(ctx, [0, -H, 34, -H + 4 + wv, 34, -H + 20 + wv, 0, -H + 18], W(c.seed % 2 ? '#e0364c' : '#6a7a3a'), 2.5);
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(17, -H + 11 + wv, 3.5, 0, TAU); ctx.fill();
  } else if (k === 'bleachers') {
    for (let row = 0; row < 3; row++) { rrect(ctx, -hw + row * 6, -hh - row * 13, hw * 2 - row * 12, 14, 3, W(row % 2 ? '#8a98a8' : '#a8b4c0'), 2.5); }
    const r = makeRng(c.seed); for (let i = 0; i < 9; i++) { const x = -hw + 20 + i * (hw * 2 - 40) / 8, y = -hh - (i % 3) * 13 - 10, bob = c.cheer ? Math.abs(Math.sin(t * 9 + i)) * -5 : Math.sin(t * 2 + i) * 1; circ(ctx, x, y + bob - 8, 6, '#e8b890', 2); rrect(ctx, x - 6, y + bob - 3, 12, 10, 3, '#6a7a3a', 2); if (c.duck) { rrect(ctx, x - 7, y - 16, 14, 6, 2, '#4a5a28', 2); } }
  } else if (k === 'drums') {
    for (const sx of [-1, 1]) { rrect(ctx, sx * 10 - 10, -H, 20, H + 2, 6, W(sx < 0 ? '#c03a2a' : '#3a5a8a'), 2.5); line(ctx, sx * 10 - 10, -H * .5, sx * 10 + 10, -H * .5, 2); }
  } else if (k === 'wreck') {
    box3(ctx, hw, hh, H, W('#2a2428'), W('#3a3438')); for (let i = 0; i < 3; i++) circ(ctx, (i - 1) * hw * .5, -hh - H, 5, '#ff8a2a', 0);
  } else {
    box3(ctx, hw, hh, H, W('#5a6a7a'), W('#7a8a9a'));
  }
  // damage decals by stage
  if (st >= 1 && c.M.hp !== Infinity && k !== 'phonebooth' && k !== 'busstop') holes(ctx, c, st === 1 ? 5 : 10, hw * 2, H, hh - H / 2);
  if (st >= 2 && c.M.hp !== Infinity) bites(ctx, c, hw * 2, -hh - H, 3, 'rgba(27,20,38,.55)');
  if (c.burnT > 0) { const k2 = 1 - c.burnT / 2; ctx.save(); ctx.globalAlpha = .3 + .4 * Math.abs(Math.sin(t * 20)); ctx.fillStyle = RED; ctx.beginPath(); ctx.roundRect(-hw, -hh - H, hw * 2, hh * 2 + H, 5); ctx.fill(); ctx.restore(); ctx.save(); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.globalAlpha = .5; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.ellipse(0, 0, 120 * k2, 84 * k2, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  // hp bar
  if (c.hpShowT > 0 && c.M.hp !== Infinity) { const w = Math.min(60, hw * 1.4), y = -hh - H - 16; ctx.globalAlpha = Math.min(1, c.hpShowT); ctx.fillStyle = INK; ctx.fillRect(-w / 2 - 2, y - 2, w + 4, 7); ctx.fillStyle = ['#7ac85a', '#ffc53d', '#e0364c'][st]; ctx.fillRect(-w / 2, y, w * c.frac, 3); ctx.globalAlpha = 1; }
}
const pick2 = (c, a) => a[c.seed % a.length];

// ---------------------------------------------------------------- queries
export const coversOf = scene => { const a = scene?.a4covers; if (!a) return []; if (a._dirtyT !== G.time) { a._dirtyT = G.time; for (let i = a.length - 1; i >= 0; i--) if (a[i].dead) a.splice(i, 1); } return a; };
export function spawnCover(scene, kind, x, y, o = {}) { const c = new Cover(kind, x, y, o); scene.add(c); return c; }
// first cover crossed by a segment (ignoring `skip`), with its entry param
export function firstCoverOnSeg(scene, x0, y0, x1, y1, skip, pad = 2) {
  let best = null, bt = 2; const minx = Math.min(x0, x1) - 120, maxx = Math.max(x0, x1) + 120, miny = Math.min(y0, y1) - 120, maxy = Math.max(y0, y1) + 120;
  for (const c of coversOf(scene)) {
    if (c.dead || c.x < minx || c.x > maxx || c.y < miny || c.y > maxy) continue;
    if (skip && (skip === c || skip.has?.(c))) continue;
    const t = c.segEnter(x0, y0, x1, y1, pad); if (t != null && t < bt) { bt = t; best = c; }
  }
  return best ? { c: best, t: bt } : null;
}
// is (target) protected by its snug cover from a shot coming from (sx,sy)?
export function snugProtects(target, sx, sy) {
  const c = target?.snugCover; if (!c || c.dead) return null;
  if (target.a4exposedT > 0) return null;
  const p = c.closest(target.x, target.y), toCover = angleTo(target.x, target.y, p.x, p.y), toSrc = angleTo(target.x, target.y, sx, sy);
  return Math.abs(angleDiff(toCover, toSrc)) <= c.halfArc ? c : null;
}
export function lineBlockedByCover(scene, x0, y0, x1, y1, ignore) { const h = firstCoverOnSeg(scene, x0, y0, x1, y1, ignore, 0); return h && h.c.mat !== 'paper' && h.c.mat !== 'glass' ? h : null; }

// ---------------------------------------------------------------- explosions damage cover (wrap scene.hit, age 4 only)
wrap(WorldScene.prototype, 'hit', 'coverhit', orig => function (spec) {
  const out = orig.call(this, spec);
  if (A4() && spec && spec.shape === 'circle' && (spec.kind === 'explosion' || spec.kind === 'fire') && this.a4covers?.length && !spec.a4noCover) {
    for (const c of coversOf(this)) {
      if (c.dead || c === spec.owner) continue;
      const d = c.edgeDist(spec.x, spec.y); if (d > spec.r) continue;
      const fall = spec.kind === 'fire' ? 1 : 1 - .5 * d / Math.max(1, spec.r);
      if (spec.a4destroyCover && c.M.hp !== Infinity) { c.hp = 0; c.breakDown(this, spec); if (!c.dead && c.burnT <= 0) c.destroy(this); continue; }
      c.damage((spec.dmg || 0) * fall, spec.kind, this, { x: spec.x, y: spec.y, angle: angleTo(spec.x, spec.y, c.x, c.y) });
    }
  }
  return out;
});

// ---------------------------------------------------------------- snug, collisions, vaults, charges (system)
function snugTick(scene, e, dt, isPlayer) {
  if (e.dead || e.flying || (e.z || 0) > 20) { e.snugCover = null; return; }
  let best = null, bd = 1e9;
  for (const c of coversOf(scene)) { if (c.dead || Math.abs(c.x - e.x) > c.hw + 60 || Math.abs(c.y - e.y) > c.hh + 60) continue; const d = c.edgeDist(e.x, e.y); if (d < bd) { bd = d; best = c; } }
  const contact = best && bd <= e.r + (isPlayer ? 12 : 10);
  if (!contact) { e.snugCover = null; e._snugT = 0; return; }
  const sp = Math.hypot(e.vx, e.vy);
  if (isPlayer) {
    if (e.state === 'roll' || e.sprinting) { e._snugT = 0; e.snugCover = null; return; }
    e._snugT = (e._snugT || 0) + dt;
    if (e._snugT >= .12 && e.snugCover !== best) { const was = e.snugCover; e.snugCover = best; if (!was) { G.sfx('step'); scene.floatText(e.x, e.y - 58, best.mat === 'paper' ? 'hidden (flimsy!)' : 'snug', best.mat === 'paper' ? '#ffc53d' : '#7ff6ff', 12, .6); if (rand() < .25) hughBark(pick(['Taking a quick break behind this ' + best.tagName + '!', `This ${best.tagName} is now my office.`, 'Snug as a bug in a server rack.']), 8); } }
  } else {
    if (sp < 70 || e.a4wantCover === best) e.snugCover = best; else e.snugCover = null;
  }
}
function pushOut(scene, e, c) {
  const p = c.closest(e.x, e.y); let dx = e.x - p.x, dy = e.y - p.y, d = Math.hypot(dx, dy);
  if (d >= e.r) return false;
  if (d < .01) { // center inside the box: push out along the shallowest axis
    const ox = c.hw - Math.abs(e.x - c.x), oy = c.hh - Math.abs(e.y - c.y);
    if (ox < oy) { e.x = c.x + Math.sign(e.x - c.x || 1) * (c.hw + e.r); } else { e.y = c.y + Math.sign(e.y - c.y || 1) * (c.hh + e.r); }
    return true;
  }
  const k = (e.r - d) / d; e.x += dx * k; e.y += dy * k;
  const n = { x: dx / d, y: dy / d }, vn = e.vx * n.x + e.vy * n.y; if (vn < 0) { e.vx -= vn * n.x; e.vy -= vn * n.y; }
  return true;
}
R.systems.push({
  id: 'a4_cover',
  update(dt, scene) {
    if (!A4() || !scene.a4covers?.length) return;
    const covers = coversOf(scene), p = scene.player;
    for (const e of scene.entities) {
      if (e.dead || e.isCover || e.hp == null || e.flying || (e.z || 0) > 26 || e.isProp || e.mass === Infinity && !e.isBoss) continue;
      if (!e.body && e !== p) continue;
      const isP = e === p;
      for (const c of covers) {
        if (c.dead || Math.abs(c.x - e.x) > c.hw + e.r + 4 || Math.abs(c.y - e.y) > c.hh + e.r + 4) continue;
        // vault: Hugh rolls over low cover (not steel / tall); i-frames carry him through
        if (isP && e.state === 'roll' && !c.K.tall && c.mat !== 'steel' && !(c.vaultLock > 0)) {
          if (!e._vaulted || e._vaulted.c !== c || G.time - e._vaulted.t > .6) { e._vaulted = { c, t: G.time }; G.fx('dust', scene, e.x, e.y, { n: 6 }); scene.floatText(e.x, e.y - 60, 'vault!', '#7ff6ff', 13, .5); e.invuln = Math.max(e.invuln, .18); }
          continue;
        }
        if (isP && e._vaulted?.c === c && G.time - e._vaulted.t < .5) continue;
        // bosses flatten what they drive through
        if (e.isBoss) { if (e.a4crush && c.mat !== 'steel') { c.hp = 0; c.burnT = 0; c.K.fuel ? c.breakDown(scene, {}) : c.destroy(scene); } else if (e.a4crush && c.mat === 'steel') { e.a4hitSteel?.(c); } continue; }
        if (pushOut(scene, e, c) && e.chargeOn && e.isEnemyAI && !e._coverBonk) {
          e._coverBonk = true; c.damage(120, 'melee', scene, { x: e.x, y: e.y }); e.cancelAttack?.(); e.chargeOn = false; e.stagger(1.2); e.riposteT = 1.2; scene.shake(8, .25); G.sfx('hit_heavy'); e.bark?.('bonk', 1, true);
          setTimeout(() => { e._coverBonk = false; }, 1500);
        }
      }
      if (isP) snugTick(scene, e, dt, true); else if (e.isEnemyAI) snugTick(scene, e, dt, false);
    }
  },
  drawGround(ctx, scene) {
    if (!A4()) return; const p = scene.player;
    const arc = (e, col, a) => { const c = e.snugCover; if (!c || c.dead) return; const q = c.closest(e.x, e.y), dir = angleTo(e.x, e.y, q.x, q.y), ha = c.halfArc; ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(e.x, e.y, 30, 22, 0, dir - ha, dir + ha); ctx.stroke(); ctx.globalAlpha = a * .35; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.ellipse(e.x, e.y, 30, 22, 0, dir - ha, dir + ha); ctx.closePath(); ctx.fill(); ctx.restore(); };
    if (p?.snugCover) arc(p, p.aiming ? '#ffc53d' : '#7ff6ff', p.aiming ? .35 : .8);
    const v = scene.view();
    for (const e of scene.entities) if (e.isEnemyAI && e.snugCover && !e.dead && e.x > v.x0 && e.x < v.x1 && e.y > v.y0 && e.y < v.y1) arc(e, e.atk ? '#ffc53d' : '#c8c0d8', e.atk ? .25 : .45);
  },
});
