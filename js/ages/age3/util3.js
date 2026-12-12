// Age 3 (The Smoggening) shared helpers: gating, persistent state, small draw + text utilities.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';

export const AGE = 3;
export const REGION = 'smogport';
export const TRAIN = 'a3_express';
export const INK = '#1b1426', GOLD = '#ffc53d', TEAL = '#2ec4b6', RED = '#e0364c', PAPER = '#fff4dc', BRASS = '#d8a038', STEAM = 'rgba(240,240,250,.75)';

export const isA3 = () => G.state?.age === AGE;
// active in this scene: the age-3 regions always, anywhere else only during age 3
export const a3Scene = sc => !!sc && (sc.regionId === REGION || sc.regionId === TRAIN || (isA3() && sc.kind === 'world'));
export const combatOn = sc => isA3() && !!sc && sc.kind === 'world';
export const tech = id => !!G.state?.tech?.[id];
export const flag = (n, v) => G.state ? G.flag(n, v) : undefined;
export const kettleOn = () => isA3() && (G.flag('a3_kettle') || tech('t3_steam_engine'));

// persistent age-3 state
const init = s => { s.a3 = Object.assign({ trainMode: null, headline: null, clarionDay: -1, wager: 0, posters: {}, chimney: false, ring: 0, tutorial: {} }, s.a3 || {}); };
R.stateInit.push(init); R.migrations.push(init);
export const A3 = () => { if (G.state && !G.state.a3) init(G.state); return G.state?.a3 || {}; };

export const pick = a => a[Math.floor(Math.random() * a.length)];
export const rnd = (a, b) => a + Math.random() * (b - a);

// a once-per-cooldown bark over Hugh's head (uses the story bark if available)
const barkCd = {};
export function hughSay(text, cd = 6, key = text) {
  const now = G.time || 0; if (barkCd[key] && now - barkCd[key] < cd) return; barkCd[key] = now;
  if (R.bark) { try { R.bark(text, { who: 'hugh' }); return; } catch (e) { /* fall through */ } }
  const sc = G.scene, p = sc?.player; if (p) sc.floatText(p.x, p.y - 70, text, '#bff8ff', 14, 2.2);
}
export function tutorial(id, text, ms = 4200) { const t = A3().tutorial || (A3().tutorial = {}); if (t[id]) return; t[id] = 1; G.toast(text, ms); }

export function ellipse(ctx, x, y, rx, ry, fill, lw = 3, stroke = INK) { ctx.beginPath(); ctx.ellipse(x, y, Math.abs(rx), Math.abs(ry), 0, 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } }
export function rrect(ctx, x, y, w, h, r, fill, lw = 3, stroke = INK) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } }
export function line(ctx, x0, y0, x1, y1, w = 3, c = INK) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.stroke(); }
export function text(ctx, s, x, y, size = 14, color = PAPER, align = 'center', font = 'Nunito') {
  ctx.save(); ctx.font = font === 'lucky' ? `${size}px 'Luckiest Guy', Nunito, sans-serif` : `900 ${size}px Nunito, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 4); ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.restore();
}
// top hat (Hugh's, gunslingers', Prudence's): drawn around (0,0) = brim centre
export function topHat(ctx, s = 1, color = '#2a2230', band = RED) {
  ctx.save(); ctx.scale(s, s);
  ellipse(ctx, 0, 0, 14, 4.5, color, 2.5);
  rrect(ctx, -8, -18, 16, 18, 3, color, 2.5);
  ctx.fillStyle = band; ctx.fillRect(-8, -6, 16, 4);
  ctx.restore();
}
export function steamPuff(scene, x, y, n = 6, spread = 30, z = 10, color = STEAM, size = 14) {
  for (let i = 0; i < n; i++) scene.particles.push({ x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread * .5, z, vx: (Math.random() - .5) * 60, vy: (Math.random() - .5) * 30, vz: 40 + Math.random() * 40, gz: -20, life: .9 + Math.random() * .5, max: 1.4, size: size + Math.random() * 10, color, drag: 2, top: true });
}
export const onA3 = (evt, fn) => bus.on(evt, d => { try { fn(d); } catch (e) { console.error('[age3]', evt, e); } });
