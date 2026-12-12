// MORALE & RANSOM (design/combat/02-feudal.md §5). Every enemy group shares morale 0-100. Break it and the
// non-elite kneel and offer ransom (pays 2-4x a corpse); break it further and they rout. Mercy is the most
// profitable crime. Hitting a kneeling enemy pings the Ethics Subroutine (+heat, no ransom).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { dist, dist2, angleTo, rand, clamp, TAU } from '../../core/math.js';
import { A1, F, TEAL, RED, GOLD, INK, WHITE, YELLOW, pick, hughBark, scanMsg, label, burst, addHeatSafe } from './common.js';

// gold values already in age-1 money (x2.5 of age-0 units)
export const RANSOM = { man_at_arms: { gold: 45 }, sergeant: { gold: 70 }, handler: { gold: 55 }, crossbowman: { gold: 30 }, knight_heavy: { gold: 150, iron: 2 }, bandit: { gold: 25 }, peasant_mob: { gold: 10 }, default: { gold: 25 } };
const ELITE = new Set(['knight_heavy', 'wyvern', 'dragon_whelp']);
const NO_YIELD = new Set(['war_dog', 'wyvern', 'dragon_whelp']);
export const DIFF = () => ({ yieldAt: 30 });

const groupsOf = scene => scene.a1morale || (scene.a1morale = new Map());
let seq = 1;
export function ensureGroup(e, scene) {
  if (e.group) return e.group;
  // ungrouped enemies join the nearest grouped neighbour, or start their own group
  let best = null, bd = 280 * 280;
  for (const o of scene.entities) if (o !== e && o.a1 && o.group && !o.dead) { const d = dist2(o.x, o.y, e.x, e.y); if (d < bd) { bd = d; best = o; } }
  e.group = best ? best.group : 'a1g' + (seq++);
  return e.group;
}
export function moraleOf(scene, gid) {
  const M = groupsOf(scene); let m = M.get(gid);
  if (!m) { m = { v: 100, max: 100, lastLoss: -99, waver: false, breakMsg: false, rout: false, hasSgt: false }; M.set(gid, m); }
  return m;
}
export function members(scene, gid) { return scene.entities.filter(e => e.a1 && e.group === gid && !e.dead && e.hp > 0); }
export function hitMorale(scene, gid, delta, why = '') {
  if (!gid || !A1()) return;
  const m = moraleOf(scene, gid);
  m.v = clamp(m.v + delta, 0, m.max);
  if (delta < 0) m.lastLoss = G.time;
  bus.emit('morale:changed', { group: gid, value: m.v, why });
}

// ---- yielding ----
export function canYield(e) { return e.a1 && !NO_YIELD.has(e.kind) && !e.isBoss && !e.a1y && !e.dead && !e.a1.noYield; }
export function yieldEnemy(e, scene, why = '') {
  if (!canYield(e)) return false;
  e.cancelAttack?.(); e.a1y = { t: 0, leaving: false, betrayed: false };
  e.state = 'a1yield'; e.stateT = 0; e.noLock = true; e.telegraph = 0; e.aiming = false;
  if (e.ai) e.ai.target = null;
  if (scene.player?.lockTarget === e) scene.player.setLock?.(scene, null);
  const r = ransomFor(e);
  e.interact = { label: `Accept surrender (+${r.gold}g${r.iron ? ` +${r.iron} iron` : ''})`, range: 40, fn: (sc) => acceptSurrender(e, sc) };
  e.barkText = pick(["I yield! Please don't dent me!", 'Mercy! I have a goat!', 'I surrender! Is there a form?', 'Parley! PARLEY!', 'White rag! Look, a white rag!']);
  if (e.kind === 'knight_heavy') e.barkText = "A knight's honour permits strategic kneeling.";
  e.barkT = 2.6;
  scene.floatText(e.x, e.y - 70, 'YIELDS!', WHITE, 18, 1.2); G.sfx('ui_open');
  hitMorale(scene, e.group, -10, 'yield');
  F().yieldSeen = (F().yieldSeen || 0) + 1;
  if (F().yieldSeen === 1) { hughBark('They yielded! F to accept surrender. Ransoms pay much better than loot.', { force: true }); scanMsg('NON-LETHAL REVENUE OPPORTUNITY DETECTED.', GOLD); }
  bus.emit('enemy:yielded', { e, scene });
  return true;
}
export function ransomFor(e) {
  const k = e.a1?.sergeant ? 'sergeant' : e.a1?.handler ? 'handler' : e.kind;
  const b = { ...(RANSOM[k] || RANSOM.default) };
  if (e.a1?.ransomMult) b.gold = Math.round(b.gold * e.a1.ransomMult);
  return b;
}
export function acceptSurrender(e, scene) {
  if (!e.a1y || e.a1y.leaving || e.dead) return;
  const r = ransomFor(e);
  G.give(r, 'ransom'); G.sfx('coin'); G.fx('coins', scene, e.x, e.y, { n: 14 });
  scene.floatText(e.x, e.y - 60, `RANSOM +${r.gold}g${r.iron ? ` +${r.iron} iron` : ''}`, GOLD, 18, 1.4);
  if (e.kind === 'crossbowman') { try { R.weaponsApi?.giveAmmo?.('bolts', 2); } catch (er) { } }
  const f = F(); f.ransoms++; f.ransomGold += r.gold;
  e.a1y.leaving = true; e.a1y.t = 0; e.interact = null; e.team = 'neutral'; e.untargetable = true; e.loot = null;
  e.barkText = pick(['Thank you kindly, sir robot.', "I'll tell my goat about you.", 'Pleasure doing business!', 'Do I get a receipt?']); e.barkT = 2.2;
  hughBark(pick(['Thank you for choosing to yield!', 'Your ransom helps fund the future. Literally.', 'Pleasure doing business! Mind the step.']), { cd: 4 });
  bus.emit('enemy:ransomed', { e, scene, bundle: r });
  // counts as "defeated" for missions and the codex
  bus.emit('enemy:killed', { scene, e, spec: { owner: scene.player, ransom: true } });
}
export function updateYield(e, dt, scene) {
  e.tickActor(dt); const y = e.a1y; y.t += dt;
  if (e.barkT > 0) e.barkT -= dt;
  const p = scene.player;
  if (y.leaving) {
    const a = p ? angleTo(p.x, p.y, e.x, e.y) : e.face; e.face = a;
    e.drive(Math.cos(a), Math.sin(a), 95, dt, 6); e.alpha = Math.max(0, 1 - Math.max(0, y.t - 1.6) / 1.2);
    if (y.t > 2.8) { e.dead = true; }
    return;
  }
  e.vx *= .85; e.vy *= .85;
  if (p) e.face = angleTo(e.x, e.y, p.x, p.y);
  if (y.t > 40) { y.leaving = true; y.t = 0; e.interact = null; e.team = 'neutral'; e.untargetable = true; e.loot = null; } // wandered off
}
export function drawYield(ctx, e, t, orig, scene) {
  const y = e.a1y;
  ctx.save(); if (!y.leaving) { ctx.translate(0, 0); ctx.scale(1, .82); }
  if (e.alpha != null && e.alpha < 1) ctx.globalAlpha = e.alpha;
  orig.call(e, ctx, scene);
  ctx.restore();
  if (y.leaving) return;
  // little white rag on a stick
  const h = (e.headH || 50) * .82, w = Math.sin(t * 6) * 3;
  ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(10, -h * .4); ctx.lineTo(16, -h - 10); ctx.stroke();
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(16, -h - 10); ctx.quadraticCurveTo(26, -h - 14 + w, 34, -h - 8 + w); ctx.lineTo(32, -h + 2 + w); ctx.quadraticCurveTo(24, -h, 16, -h); ctx.closePath();
  ctx.fillStyle = y.betrayed ? '#c8b8b8' : '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
  if (!y.betrayed && scene.player && dist(scene.player.x, scene.player.y, e.x, e.y) < 200) label(ctx, 'F: ransom', 0, 18, 10, GOLD);
}
export function hitYielder(e, info, scene) {
  if (!e.a1y || e.a1y.leaving || info.owner?.team !== 'player') return;
  if (!e.a1y.betrayed) {
    e.a1y.betrayed = true; e.interact = null;
    G.toast('⚠ Ethics Subroutine: Reminder: they said please. [Snooze] [Snooze]', 3200);
    hughBark(pick(['Reminder: they said please.', 'Ethics Subroutine pinged. Snoozing.', 'That was rude of me. Logging it.']), { force: true });
    addHeatSafe(10, 'yielder');
    try { G.state.story && (G.state.story.snoozes = (G.state.story.snoozes || 0) + 1); } catch (er) { }
  }
}

// ---- per-frame: thresholds, regen, routs, the droop-o-meter banner ----
let tickT = 0;
R.systems.push({
  id: 'a1_morale',
  update(dt, scene) {
    if (!A1() || scene.kind !== 'world') return;
    const M = groupsOf(scene);
    tickT -= dt; const slow = tickT <= 0; if (slow) tickT = .25;
    if (slow) {
      // collect live groups
      const live = new Map();
      for (const e of scene.entities) { if (!e.a1 || e.dead || e.hp <= 0 || e.a1y || e.isBoss) continue; ensureGroup(e, scene); let g = live.get(e.group); if (!g) live.set(e.group, g = []); g.push(e); }
      for (const [gid, list] of live) {
        const m = moraleOf(scene, gid);
        const sgt = list.some(e => e.a1.sergeant);
        if (sgt && !m.hasSgt) { m.hasSgt = true; m.max = 110; m.v = Math.min(110, m.v + 10); }
        if (!sgt && m.hasSgt) { m.hasSgt = false; m.max = 100; m.v = Math.min(m.v, 100); }
        const engaged = list.some(e => e.engaged);
        if (!engaged) { m.v = Math.min(m.max, m.v + 8 * .25); continue; }
        if (G.time - m.lastLoss > 6) m.v = Math.min(m.max, m.v + 2 * .25);
        const yAt = DIFF().yieldAt;
        if (m.v <= 50 && !m.waver) { m.waver = true; const s = list.find(e => !ELITE.has(e.kind)); if (s) { s.barkText = pick(['Is the pay good enough for this?', "I've got a family. Well, a goat.", 'Lads? LADS?', 'This was not in the contract.']); s.barkT = 2.4; } }
        if (m.v > 60) m.waver = false;
        for (const e of list) {
          if (m.v <= 10 && !ELITE.has(e.kind) && !e.a1rout && e.kind !== 'war_dog') { rout(e, scene); continue; }
          if (e.kind === 'war_dog' && m.v <= yAt && !e.a1rout) { rout(e, scene, true); continue; }
          if (m.v <= yAt && canYield(e)) {
            const thr = ELITE.has(e.kind) ? .25 : .4;
            if (e.hp < e.maxHp * thr) yieldEnemy(e, scene);
          }
          // wavering: hesitate between attacks
          if (m.v <= 50 && e.ai && !e.atk && rand() < .2) e.ai.gcd = Math.max(e.ai.gcd, .3);
        }
        if (m.v <= 10 && !m.rout) { m.rout = true; if (list.some(e => !ELITE.has(e.kind))) hughBark('They are routing! Customer churn, in real time.', { cd: 10 }); }
      }
    }
    // routers despawn
    for (const e of scene.entities) if (e.a1rout && !e.dead && G.time - e.a1rout > 5) { e.loot = null; e.dead = true; }
  },
  drawWorld(ctx, scene) {
    if (!A1() || !scene.a1morale) return;
    const p = scene.player; if (!p) return; const L = p.lockTarget;
    const shown = new Set();
    for (const e of scene.entities) {
      if (!e.a1 || e.dead || e.a1y || !e.group || shown.has(e.group) || !e.engaged) continue;
      const isBearer = e.a1.sergeant || (L && L.group === e.group && L === e);
      if (!isBearer) continue;
      if (dist(p.x, p.y, e.x, e.y) > 700) continue;
      shown.add(e.group); drawBanner(ctx, e, moraleOf(scene, e.group), scene.time);
    }
    if (L && L.a1 && L.group && !shown.has(L.group) && !L.a1y) drawBanner(ctx, L, moraleOf(scene, L.group), scene.time);
  },
});
function drawBanner(ctx, e, m, t) {
  const f = clamp(m.v / 100, 0, 1.1); const x = e.x + 18, y = e.y - (e.headH || 50) - 24 - (e.z || 0);
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(0, -16); ctx.stroke();
  ctx.strokeStyle = '#8a5a2a'; ctx.lineWidth = 1.5; ctx.stroke();
  const droop = (1 - Math.min(1, f)) * 1.25; const w = Math.sin(t * 5) * 2 * f;
  ctx.rotate(droop);
  const col = f > .5 ? '#3a5ab8' : f > .3 ? '#c89a3a' : '#9a3a3a';
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(10, -18 + w, 20, -14 + w); ctx.lineTo(18, -4 + w); ctx.quadraticCurveTo(9, -6, 0, -4); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(9, -10 + w * .5, 2.5, 0, TAU); ctx.fill();
  ctx.restore();
  if (m.v <= 30) label(ctx, m.v <= 10 ? 'ROUT!' : 'BREAKING', x + 6, y - 26, 10, m.v <= 10 ? RED : GOLD);
  else if (m.v <= 50) label(ctx, 'wavering', x + 6, y - 26, 9, '#e8d8b0');
}
export function rout(e, scene, dog = false) {
  e.a1rout = G.time; e.cancelAttack?.(); if (e.ai) { e.ai.fleeT = 99; e.ai.fled = true; } e.setState?.('flee'); e.noLock = true;
  e.barkText = dog ? '*whimpers and runs home*' : pick(['RUN AWAY!', 'Every man for himself!', 'I left the stew on!', 'Retreat! Strategically!']); e.barkT = 2;
}

// ---- event wiring ----
bus.on('enemy:killed', ({ e, scene, spec }) => {
  if (!A1() || !e?.a1 || !scene || spec?.ransom) return;
  const big = e.a1.sergeant || e.a1.handler;
  hitMorale(scene, e.group, big ? -35 : -15, 'death');
  if (e.a1.handler) { hitMorale(scene, e.group, -25, 'handler'); for (const d of members(scene, e.group)) if (d.kind === 'war_dog') { rout(d, scene, true); } const h = members(scene, e.group).find(x => !x.a1rout); if (h) { h.barkText = 'Traitors. Every one of you.'; h.barkT = 2; } }
  if (e.a1.sergeant) for (const o of members(scene, e.group)) o.a1.wall = false;
});
bus.on('enemy:yielded', ({ e, scene }) => { if (e?.a1?.sergeant) hitMorale(scene, e.group, -25, 'sergeant'); if (e?.a1?.handler) { hitMorale(scene, e.group, -50, 'handler'); for (const d of members(scene, e.group)) if (d.kind === 'war_dog') rout(d, scene, true); } });
bus.on('plate:popped', ({ e, scene }) => { if (e?.a1 && scene) hitMorale(scene, e.group, -3, 'plate'); });
bus.on('hit', ({ scene, target, spec, res }) => {
  if (!A1() || !scene || !res?.hit) return;
  if (target?.team === 'player' && target === scene.player && spec?.owner?.a1?.kind) hitMorale(scene, spec.owner.group, 3, 'hurt hugh');
});
