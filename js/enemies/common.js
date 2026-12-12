// Shared enemy behaviours (frontal shields, theft) and weapon/prop drawings used across ages.
import { G } from '../core/game.js';
import { angleTo, angleDiff, rand, dist2 } from '../core/math.js';
import * as D from './draw.js';

// ---------- frontal shield block (muck_knight, riot_shield, ...) ----------
// o: { arc, guardMax, breakStun, regen }
export function frontalBlock(e, info, scene, o = {}) {
  if (e.staggerT > 0 || e.shieldDown > 0 || info.hazard) return null;
  if (e.atk && e.atk.phase !== 'windup' && !o.duringAttack) return null;
  if (info.kind === 'explosion' || info.unblockable || info.crit) return null;
  const src = info.projectile || info.owner;
  const from = src ? angleTo(e.x, e.y, src.x, src.y) : info.angle + Math.PI;
  if (Math.abs(angleDiff(e.face, from)) > (o.arc || 1.25)) return null;
  const max = o.guardMax || 40; if (e.guard == null) e.guard = max;
  e.guard -= (info.poise ?? info.dmg ?? 10) * (info.heavy ? 1.7 : 1); e.guardT = 1.5;
  G.fx('sparks', scene, e.x + Math.cos(from) * e.r, e.y + Math.sin(from) * e.r - 18, { n: 8, angle: from });
  if (e.guard <= 0) { // guard break: open for a riposte, shield down for a while
    e.guard = max; e.shieldDown = o.downTime ?? 3.5; e.stagger(o.breakStun || 1.6); e.riposteT = o.breakStun || 1.6;
    G.sfx('stagger'); scene.floatText(e.x, e.y - e.headH - 10, 'GUARD BREAK!', '#ffc53d', 18, 1.2); e.bark('guardbreak', 1, true);
    return null; // the breaking hit lands
  }
  G.sfx('block'); e.blockFlash = .18; e.vx -= Math.cos(from) * 60; e.vy -= Math.sin(from) * 60;
  if (info.owner?.team === 'player' && !info.projectile && info.owner.vx != null) { info.owner.vx += Math.cos(from) * 160; info.owner.vy += Math.sin(from) * 160; }
  if (rand() < .4) e.bark('block', .6);
  scene.floatText(e.x, e.y - e.headH, 'BLOCK', '#cfd8e0', 14, .6);
  return { hit: false, blocked: true };
}
export function tickGuard(e, dt, o = {}) {
  if (e.shieldDown > 0) e.shieldDown -= dt; if (e.blockFlash > 0) e.blockFlash -= dt;
  if (e.guardT > 0) e.guardT -= dt; else if (e.guard != null) e.guard = Math.min(o.guardMax || 40, e.guard + (o.regen || 12) * dt);
}

// ---------- theft (bog_goblin, urchin_gang) ----------
export function steal(e, scene, target, amount) {
  if (target !== scene.player || e.stolen) return 0;
  const have = G.state?.gold || 0; if (have <= 0) { if (!e.brokeSaid) { e.brokeSaid = true; e.bark('broke', 1, true); } return 0; }
  const n = Math.max(1, Math.min(have, Math.round(amount[0] + rand() * (amount[1] - amount[0]))));
  G.give({ gold: -n }, 'stolen'); e.stolen = n;
  if (e.loot) { const g = e.loot.gold || [0, 0]; e.loot.gold = [g[0] + n, g[1] + n]; }
  scene.floatText(target.x, target.y - 40, `-${n}g`, '#ffc53d', 20, 1.3); G.fx('coins', scene, target.x, target.y - 20, { n: 6 }); G.sfx('coin');
  e.bark('steal', 1, true); e.tags.add('thief');
  e.ai.fleeT = 99; e.setState('flee'); e.cancelAttack();
  return n;
}
// fleeing thieves vanish once far away and out of sight, taking the gold with them
export function thiefEscape(e, scene) {
  const p = scene.player; if (!e.stolen || !p) return;
  const far = dist2(e.x, e.y, p.x, p.y) > 640 * 640, hidden = !scene.map.los(e.x, e.y, p.x, p.y);
  if ((far && (hidden || e.stateT > 6)) || e.stateT > 14) {
    e.dead = true; G.fx('poof', scene, e.x, e.y, { size: e.r }); G.toast?.(`A ${e.name} got away with ${e.stolen}g. Rude.`);
  }
}

// ---------- weapon drawings (local: hand at 0,0, pointing +x) ----------
const W = {};
W.sword = (ctx, P, len = 28, c = '#d8dee8') => { D.poly(ctx, [4, -3, len, -2, len + 6, 0, len, 2, 4, 3], c); D.bar(ctx, 3, -7, 3, 7, '#8a6a3a', 3); D.bar(ctx, -6, 0, 0, 0, '#5a3a2a', 4); };
W.dagger = (ctx) => { D.poly(ctx, [3, -2.5, 15, -1, 19, 0, 15, 1.5, 3, 2.5], '#c8d0d8'); D.bar(ctx, 2, -4, 2, 4, '#6a4a2a', 2.5); };
W.pitchfork = (ctx) => { D.bar(ctx, -16, 0, 30, 0, '#a07040', 3.5); D.bar(ctx, 30, -6, 30, 6, '#8a8a96', 3); for (const y of [-6, 0, 6]) D.bar(ctx, 30, y, 42, y, '#8a8a96', 2.5); };
W.torch = (ctx, P) => { D.bar(ctx, -4, 0, 16, 0, '#8a5a2a', 4); const f = Math.sin(P.t * 20) * 2; D.poly(ctx, [15, -5, 22 + f, -12, 30 + f, -2, 27, 5, 16, 5], '#ff8a2a'); D.poly(ctx, [17, -2, 23, -6, 26, 1, 18, 3], '#ffe066', true, true); };
W.pan = (ctx) => { D.bar(ctx, -2, 0, 12, 0, '#3a3440', 3.5); D.ell(ctx, 20, 0, 9, 8, '#4a4458'); D.ell(ctx, 20, 0, 6, 5, '#2a2638', 0, true); };
W.club = (ctx) => { D.poly(ctx, [-4, -3, 14, -6, 26, -7, 28, 0, 26, 7, 14, 6, -4, 3], '#9a6a3a'); };
W.spear = (ctx) => { D.bar(ctx, -24, 0, 38, 0, '#9a7040', 3.5); D.poly(ctx, [36, -5, 50, 0, 36, 5], '#d0d6e0'); D.bar(ctx, 34, -3, 36, 3, '#e0364c', 2); };
W.axe = (ctx) => { D.bar(ctx, -10, 0, 32, 0, '#8a5a2a', 4.5); D.poly(ctx, [22, -3, 26, -16, 38, -14, 36, 0], '#b8c0cc'); };
W.greatsword = (ctx) => { D.poly(ctx, [6, -4.5, 44, -3, 52, 0, 44, 3, 6, 4.5], '#e0e6f0'); D.bar(ctx, 5, -10, 5, 10, '#c8a040', 4); D.bar(ctx, -10, 0, 2, 0, '#4a2a2a', 5); D.circ(ctx, -12, 0, 3, '#c8a040'); };
W.mace = (ctx) => { D.bar(ctx, -6, 0, 24, 0, '#6a4a3a', 4); D.circ(ctx, 28, 0, 8, '#8a8a96'); for (let i = 0; i < 5; i++) { const a = i * 1.26; D.poly(ctx, [28 + Math.cos(a) * 7, Math.sin(a) * 7 - 2, 28 + Math.cos(a) * 13, Math.sin(a) * 13, 28 + Math.cos(a + .3) * 7, Math.sin(a + .3) * 7], '#aab0bc'); } };
W.rapier = (ctx) => { D.bar(ctx, 4, 0, 40, 0, '#e8eef8', 2); D.arcLine(ctx, 3, 0, 6, -1.6, 1.6, '#c8a040', 3); D.bar(ctx, -5, 0, 1, 0, '#5a2a3a', 4); };
W.truncheon = (ctx) => { D.bar(ctx, -4, 0, 24, 0, '#2a2420', 5.5); D.bar(ctx, -6, 0, -1, 0, '#8a6a4a', 6); };
W.baton = (ctx) => { D.bar(ctx, -4, 0, 26, 0, '#1a1a22', 5); D.bar(ctx, 4, -1, 4, 7, '#1a1a22', 3.5); };
W.crossbow = (ctx) => { D.bar(ctx, -10, 0, 22, 0, '#8a5a2a', 5); D.arcLine(ctx, 18, 0, 13, -1.4, 1.4, '#1b1426', 5); D.arcLine(ctx, 18, 0, 13, -1.4, 1.4, '#c8a060', 2.5); D.thin(ctx, 20, -13, 8, 0, '#eee', 1); D.thin(ctx, 20, 13, 8, 0, '#eee', 1); };
W.musket = (ctx) => { D.bar(ctx, -12, 2, 4, 1, '#7a4a2a', 6); D.bar(ctx, 0, 0, 44, 0, '#4a4a58', 3.5); D.bar(ctx, 40, -2, 40, -4, '#4a4a58', 2); };
W.pistol = (ctx) => { D.bar(ctx, 0, 0, 16, 0, '#3a3a48', 4); D.bar(ctx, 0, 0, -2, 6, '#5a3a2a', 4); };
W.revolver = (ctx) => { D.bar(ctx, 0, -1, 20, -1, '#9aa0ac', 4); D.circ(ctx, 6, -1, 4, '#7a808c'); D.bar(ctx, 0, 0, -3, 7, '#6a3a2a', 4.5); };
W.smg = (ctx) => { D.bar(ctx, -10, 1, 0, 1, '#6a3a2a', 6); D.rrect(ctx, -2, -4, 22, 8, 3, '#2a2a34'); D.circ(ctx, 8, 7, 5.5, '#2a2a34'); D.bar(ctx, 20, 0, 30, 0, '#2a2a34', 3); };
W.cop_pistol = (ctx) => { D.rrect(ctx, -1, -4, 18, 6, 2, '#2a2a34'); D.bar(ctx, 2, 1, 0, 8, '#2a2a34', 4.5); };
W.laser_gun = (ctx, P) => { D.rrect(ctx, -2, -4, 22, 8, 3, '#e8eef4'); D.rrect(ctx, 16, -2.5, 8, 5, 2, '#ff3a5a'); D.bar(ctx, 2, 2, 0, 9, '#c8d0dc', 4); };
W.blaster = (ctx) => { D.rrect(ctx, -6, -5, 28, 9, 3, '#3a4458'); D.rrect(ctx, 20, -3, 8, 6, 2, '#ffd23a'); D.bar(ctx, 2, 3, 0, 10, '#3a4458', 4.5); };
export { W };
