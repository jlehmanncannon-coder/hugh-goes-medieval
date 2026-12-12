// Age 2 (Renaissance-ish, Vellenza) shared helpers: gating, save fields, smoke clouds that block AI sight,
// Panache bookkeeping and small drawing utilities used by the rest of this folder.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { rand, TAU, dist, clamp, makeRng } from '../../core/math.js';

export const AGE = 2;
export const INK = '#1b1426', GOLD = '#ffc53d', ROSE = '#b8577a', TEAL = '#2ec4b6', PAPER = '#fff4dc', RED = '#e0364c';
export const BIND_GOLD = '#ffc53d', FEINT_BLUE = '#9fd8ff', UNBIND = '#ff6a3d';
export const isA2 = () => G.state?.age === AGE;
export const inVellenza = (scene = G.scene) => scene?.regionId === 'vellenza';
export const a2on = (scene = G.scene) => isA2() || inVellenza(scene);
export const pick = a => a[Math.floor(rand() * a.length)];
export const RNG = () => makeRng((Math.random() * 2 ** 32) >>> 0);

// ---------------------------------------------------------------- save fields
const initA2 = s => {
  s.a2 = Object.assign({
    ethicsPings: 0, bank: { deposit: 0, loan: 0, loanDue: 0, interestT: 0, closedUntil: 0 }, duel: { rung: 0, infamy: 0, wins: 0, best: 0 },
    masterpieces: 0, forgeries: 0, heists: 0, flourishes: 0, tips: 0, panacheBest: 0, swans: null, academy: 0, ventaglio: false,
    gadgets: {}, scale: false, portrait: false, union: false, sentryFriend: false,
  }, s.a2 || {});
  s.a2.bank = Object.assign({ deposit: 0, loan: 0, loanDue: 0, interestT: 0, closedUntil: 0 }, s.a2.bank || {});
  s.a2.duel = Object.assign({ rung: 0, infamy: 0, wins: 0, best: 0 }, s.a2.duel || {});
  s.a2.gadgets = s.a2.gadgets || {};
};
R.stateInit.push(initA2); R.migrations.push(initA2);
export const A2 = () => { if (G.state && !G.state.a2) initA2(G.state); return G.state?.a2; };

// ---------------------------------------------------------------- smoke clouds
// Every black-powder shot leaves one. Enemies cannot see through them (Hugh's visor can: "thermal mode").
export class Smoke extends Entity {
  constructor(x, y, r = 56, life = 4, o = {}) {
    super({ x, y, r, body: false, solid: false, autoMove: false, layer: 2, hp: null, ...o });
    this.life = this.max = life; this.seed = rand() * 10; this.tags.add('a2_smoke'); this.drift = o.drift ?? 10; this.da = rand() * TAU;
  }
  update(dt, scene) {
    this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    this.x += Math.cos(this.da) * this.drift * dt; this.y += Math.sin(this.da) * this.drift * dt * .6;
    if (scene.player && this.fanNear) { /* reserved */ }
  }
  get cr() { const age = this.max - this.life; return this.r * Math.min(1, .45 + age * 2.5) * Math.min(1, this.life / .6 + .3); }
  draw(ctx, scene) {
    const t = scene.time, a = Math.min(1, this.life / .9, (this.max - this.life) / .15 + .2) * (this.alphaMult ?? .78), r = this.cr;
    ctx.save(); ctx.globalAlpha = a;
    for (let i = 0; i < 7; i++) {
      const aa = this.seed + i * .9, rr = r * (.42 + .14 * Math.sin(t * .8 + i * 1.7));
      ctx.fillStyle = i % 3 === 0 ? '#c9c4d2' : i % 3 === 1 ? '#aaa4b6' : '#e4e0ea';
      ctx.beginPath(); ctx.arc(Math.cos(aa) * r * .5, -18 + Math.sin(aa) * r * .32 - i * 1.5, rr, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
}
export function addSmoke(scene, x, y, r = 56, life = 4, o) { if (!scene?.add) return null; const s = new Smoke(x, y, r, life, o); scene.add(s); return s; }
export const smokes = scene => (scene?.entities || []).filter(e => e instanceof Smoke && !e.dead);
// does a segment pass through any smoke cloud? (endpoint inside counts: hiding in smoke works)
export function smokeBlocks(scene, x1, y1, x2, y2, ignoreNear = 80) {
  if (!scene) return false;
  if (dist(x1, y1, x2, y2) < ignoreNear) return false;
  for (const s of scene.entities) {
    if (!(s instanceof Smoke) || s.dead) continue;
    const r = s.cr * .85; if (r < 10) continue;
    const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1;
    const k = clamp(((s.x - x1) * dx + (s.y - y1) * dy) / L, 0, 1);
    const px = x1 + dx * k - s.x, py = y1 + dy * k - s.y;
    if (px * px + py * py < r * r) return true;
  }
  return false;
}

// ---------------------------------------------------------------- Panache
export const PAN = { max: 100, showOff: 50, idleDelay: 5, idleDecay: 6, onHit: 15, tipGoldPer: 2.5 };
export function gainPanache(p, n, scene, why) {
  if (!p || !isA2() || n <= 0) return;
  const before = p.panache || 0;
  p.panache = Math.min(PAN.max, before + n); p.panacheIdle = 0; p.panacheFlash = .35;
  const a2 = A2(); if (a2 && p.panache > a2.panacheBest) a2.panacheBest = Math.round(p.panache);
  if (before < 100 && p.panache >= 100 && scene) { scene.floatText(p.x, p.y - 80, 'PANACHE MAX! (Light + Heavy: Flourish)', GOLD, 15, 2); G.sfx('levelup'); }
  // crowd tips: stylish fighting in town (or in a duel) makes onlookers throw coins
  if (scene && (crowdNear(scene, p) || p.inDuel)) {
    const g = Math.round(n * PAN.tipGoldPer * (p.inDuel ? 1.5 : 1));
    if (g > 0) { G.give({ gold: g }, 'tips'); if (a2) a2.tips += g; if (rand() < .6) scene.floatText(p.x + (rand() - .5) * 40, p.y - 50, `+${g}g ${pick(['Bravo!', 'Brava!', 'Encore!', 'Magnifico!', '*roses*'])}`, GOLD, 13, 1.1); G.fx('coins', scene, p.x, p.y - 30, { n: 3 }); }
  }
  bus.emit('a2:panache', { n, why });
}
export function losePanache(p, n) { if (!p || !isA2()) return; p.panache = Math.max(0, (p.panache || 0) - n); }
export function crowdNear(scene, p) { const a = scene?.anchors?.town; return !!(a && inVellenza(scene) && dist(a.x, a.y, p.x, p.y) < 600); }

// ---------------------------------------------------------------- tiny draw kit
export function ol(ctx, w = 3) { ctx.lineWidth = w; ctx.strokeStyle = INK; }
export function circ(ctx, x, y, r, fill, w = 3) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (w) { ol(ctx, w); ctx.stroke(); } }
export function ell(ctx, x, y, rx, ry, fill, w = 3, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, TAU); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (w) { ol(ctx, w); ctx.stroke(); } }
export function rr(ctx, x, y, w, h, r, fill, lw = 3) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ol(ctx, lw); ctx.stroke(); } }
export function poly(ctx, pts, fill, w = 3) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (w) { ol(ctx, w); ctx.stroke(); } }
export function seg(ctx, x1, y1, x2, y2, col = INK, w = 3) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
export function label(ctx, text, x, y, size = 14, col = PAPER, font = 'Luckiest Guy') {
  ctx.save(); ctx.font = `${size}px '${font}', Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore();
}
export function hudScale() { return clamp(Math.min(G.w / 1280, G.h / 760) * 1.05, .62, 1.3); }
export function bark(text) { try { if (R.bark) R.bark(text, { who: 'hugh' }); else G.toast(text); } catch (e) { } }
export const say = (lines, speaker) => R.screens.dialogue?.open ? R.screens.dialogue.open({ lines, speaker }) : Promise.resolve();
