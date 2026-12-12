// Age 1 (The Feudal Bit) shared helpers: gates, save fields, tell colours, readouts.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { rand, TAU } from '../../core/math.js';
import { addHeat } from '../../econ/systems.js';

export const AGE = 1;
export const REGION = 'castlereach';
export const A1 = () => G.state?.age === AGE;
export const inCR = scene => scene?.regionId === REGION;
// tell-colour rule (design/combat/02-feudal.md §1)
export const YELLOW = '#ffec5c', RED = '#e0364c', TEAL = '#2ec4b6', WHITE = '#fff4dc', INK = '#1b1426', GOLD = '#ffc53d', PAPER = '#fff4dc';
export const pick = a => a[Math.floor(rand() * a.length)];

// ---- save fields (G.state.feudal) ----
const initFeudal = s => {
  const f = s.feudal || (s.feudal = {});
  f.title ??= 'bandit'; f.lineage ??= null; f.renown ??= 0; f.ransoms ??= 0; f.ransomGold ??= 0; f.platesPopped ??= 0;
  f.grips ??= {}; f.hamlets ??= {}; f.toll ??= { owned: false, chest: 0, t: 0 }; f.indulgences ??= 0; f.ledgerPages ??= [];
  f.retainers ??= []; f.medical ??= {}; f.knightsMet ??= 0; f.seen ??= {}; f.gerald ??= false; f.lances ??= 3;
};
R.stateInit.push(initFeudal); R.migrations.push(initFeudal);
export const F = () => { const s = G.state; if (!s) return {}; if (!s.feudal) initFeudal(s); return s.feudal; };
export const once = key => { const f = F(); if (f.seen[key]) return false; f.seen[key] = true; return true; };

export const TITLES = { bandit: 'Bandit', hedge_knight: 'Hedge Knight', landed_lord: 'Landed Lord', lord_of_castlereach: 'Lord of Castlereach (Disputed)', petty_warlord: 'Petty Warlord' };
export function setTitle(id) { const f = F(); if (f.title === id) return; f.title = id; G.toast(`New title: ${TITLES[id] || id}`); G.sfx('levelup'); bus.emit('a1:title', { id }); }

// Hugh's quip helper (story builder's bark, or a toast fallback)
let barkT = 0;
export function hughBark(text, { force = false, cd = 6 } = {}) {
  if (!force && G.time - barkT < cd) return;
  barkT = G.time;
  try { if (R.bark) R.bark(text, { who: 'hugh' }); else G.toast(text); } catch (e) { }
}
// Hugh's Diagnostic Scan readout: a short terminal line at the bottom-left of the screen.
export const scan = { lines: [] };
export function scanMsg(text, color = TEAL) {
  scan.lines.push({ text, color, t: 3.2 });
  if (scan.lines.length > 3) scan.lines.shift();
}
R.systems.push({
  id: 'a1_scan_readout',
  update(dt) { for (const l of scan.lines) l.t -= dt; scan.lines = scan.lines.filter(l => l.t > 0); },
  drawScreen(ctx, scene) {
    if (!scan.lines.length || !A1()) return;
    ctx.save(); ctx.font = '800 13px Nunito, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const x = 22, y0 = G.h - 150;
    scan.lines.forEach((l, i) => {
      const y = y0 + i * 22, a = Math.min(1, l.t * 2);
      ctx.globalAlpha = a; const w = ctx.measureText(l.text).width + 22;
      ctx.fillStyle = 'rgba(16,40,44,.82)'; ctx.beginPath(); ctx.roundRect(x, y - 10, w, 20, 6); ctx.fill();
      ctx.strokeStyle = l.color; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = l.color; ctx.fillText('▸ ' + l.text, x + 8, y + 1);
    });
    ctx.restore();
  },
});

// floating text with an outline (scene.floatText already exists; this is a thin wrapper)
export const ftext = (scene, x, y, text, color = WHITE, size = 16, life = 1) => scene?.floatText?.(x, y, text, color, size, life);

// small particle helpers
export function burst(scene, x, y, n, colors, spd = 160, size = 4, life = .4, grav = 0) {
  for (let i = 0; i < n; i++) { const a = rand() * TAU, s = spd * (.4 + rand() * .8); scene.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (grav ? 80 : 0), life: life * (.6 + rand() * .6), max: life, size: size * (.6 + rand() * .7), color: Array.isArray(colors) ? colors[i % colors.length] : colors, drag: 3, grav, top: true }); }
}
// world-space outlined label
export function label(ctx, text, x, y, size = 12, color = WHITE, font = 'Nunito') {
  ctx.save(); ctx.font = `900 ${size}px ${font}, system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 3.5); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
export function addHeatSafe(n, why) { try { addHeat(n, why); } catch (e) { } }
