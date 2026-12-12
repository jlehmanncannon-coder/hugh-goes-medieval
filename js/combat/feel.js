// Combat "feel" helpers: hitstop, shake, camera kick, sfx/fx wrappers with small local fallbacks
// (so combat still reads well before/without the art module's fx).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { rand, TAU } from '../core/math.js';

export const INK = '#1b1426';

export function sfx(key, opts) { G.sfx(key, opts); }

// Call the shared fx if the art module provides it; otherwise draw a small fallback burst.
export function fx(key, scene, x, y, opts = {}) {
  if (!scene) return;
  if (R.fx[key]) return G.fx(key, scene, x, y, opts);
  const F = FALLBACK[key]; if (F) F(scene, x, y, opts);
}

function burst(scene, x, y, n, color, spd = 160, size = 4, life = .35, extra = {}) {
  for (let i = 0; i < n; i++) {
    const a = extra.angle != null ? extra.angle + (rand() - .5) * (extra.spread ?? 1.4) : rand() * TAU;
    const s = spd * (.4 + rand() * .8);
    scene.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (.6 + rand() * .6), max: life, size: size * (.6 + rand() * .7), color: Array.isArray(color) ? color[i % color.length] : color, drag: 4, grav: extra.grav || 0, top: true });
  }
}
const ring = (scene, x, y, r, color, life = .3, width = 4) => scene.particles.push({ x, y, vx: 0, vy: 0, life, max: life, top: true, draw(ctx, p, t) { ctx.strokeStyle = color; ctx.lineWidth = width * t; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.15 - t * .9), r * (1.15 - t * .9) * .7, 0, 0, TAU); ctx.stroke(); } });

const FALLBACK = {
  hit: (s, x, y, o) => burst(s, x, y, o.n || 8, o.color || (o.kind === 'laser' ? '#7ff6ff' : o.kind === 'plasma' ? '#d27bff' : ['#fff', '#ffc53d']), 200, 4, .3, { angle: o.angle, spread: 1.6 }),
  sparks: (s, x, y, o) => burst(s, x, y, o.n || 10, ['#ffec5c', '#fff', '#ffb02e'], 240, 3, .35, { angle: o.angle, spread: o.spread ?? 2.2, grav: 300 }),
  impact: (s, x, y, o) => burst(s, x, y, 5, o.color || '#ffe28a', 120, 3, .25, { angle: o.angle, spread: 2 }),
  dust: (s, x, y, o) => burst(s, x, y, o.n || 6, 'rgba(220,200,170,.7)', 60, 7, .45),
  dodge: (s, x, y, o) => burst(s, x, y, 6, 'rgba(180,250,245,.7)', 50, 6, .35),
  parry: (s, x, y, o) => { burst(s, x, y, 16, ['#fff', '#ffec5c', '#7ff6ff'], 320, 4, .35); ring(s, x, y, 34, '#fff', .3, 5); },
  muzzle: (s, x, y, o) => burst(s, x, y, 5, ['#fff6b0', '#ffb02e'], 260, 5, .12, { angle: o.angle, spread: .5 }),
  explosion: (s, x, y, o) => { const r = o.r || 60; burst(s, x, y, 26, ['#fff6b0', '#ffc53d', '#ff7a2e', '#e0364c'], r * 5, 9, .5); burst(s, x, y, 12, 'rgba(60,50,60,.6)', r * 2, 16, .9); ring(s, x, y, r, '#ffec5c', .35, 8); },
  smoke: (s, x, y, o) => burst(s, x, y, o.n || 8, 'rgba(200,200,210,.55)', 40, 12, .9, { grav: -40 }),
  fire: (s, x, y, o) => burst(s, x, y, o.n || 4, ['#ffec5c', '#ff9a2e', '#e0364c'], 50, 6, .5, { grav: -120 }),
  heal: (s, x, y, o) => burst(s, x, y, 10, ['#2ec4b6', '#9fffe8'], 70, 5, .6, { grav: -100 }),
  shockwave: (s, x, y, o) => ring(s, x, y, o.r || 60, o.color || '#fff4dc', .35, 6),
  poof: (s, x, y, o) => burst(s, x, y, 14, 'rgba(240,235,225,.85)', 120, 10, .5),
  slash: () => {},
  blood: (s, x, y, o) => burst(s, x, y, 8, ['#e0364c', '#ff6b7d'], 160, 4, .4, { angle: o.angle, grav: 200 }),
};

// hitstop scaled by weight (1 light .. 3 heavy). Range ~40-90ms
export function hitstopFor(weight = 1, bonus = 0) { G.hitstop(.04 + (weight - 1) * .022 + bonus); }

// Camera kick opposite to an angle (recoil) - nudges camera, which lerps back on its own.
export function camKick(scene, angle, amt) { if (!scene?.cam) return; const k = amt * (G.settings.shake ?? 1); scene.cam.x -= Math.cos(angle) * k; scene.cam.y -= Math.sin(angle) * k; }

// short throttled quip above Hugh (uses story bark if present, else floating text)
let lastQuip = -99;
export function quip(scene, p, text, { chance = 1, cd = 6, color = '#9fffe8' } = {}) {
  if (!scene || G.time - lastQuip < cd || rand() > chance) return;
  lastQuip = G.time;
  scene.floatText(p.x, p.y - 64, text, color, 14, 1.8);
}

// Ground scorch mark decal
export function scorch(scene, x, y, r) {
  scene.decals.push({ x, y, life: 14, fade: 4, draw(ctx) { ctx.fillStyle = 'rgba(20,12,20,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, r * .7, r * .45, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(20,12,20,.25)'; ctx.beginPath(); ctx.ellipse(0, 0, r * .45, r * .3, 0, 0, TAU); ctx.fill(); } });
}

// little spark particles flung off Hugh when he's hurt/low
export function hughSparks(scene, x, y, n = 3) { burst(scene, x, y, n, ['#ffec5c', '#7ff6ff', '#fff'], 150, 3, .35, { grav: 500 }); }
export function oilDrip(scene, x, y) { scene.particles.push({ x: x + (rand() - .5) * 10, y, vx: 0, vy: 30, life: .5, max: .5, size: 3, color: '#2a2433', grav: 300 }); }
