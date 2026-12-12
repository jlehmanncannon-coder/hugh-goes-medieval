// Duels of honour: a chalk ring, a named opponent (the `duelist` enemy), first to yield loses.
// Used by the Masquerade (Captain Brisa), Lessons in Pointiness (the Headmistress) and the Duel Ladder.
// Rules: leave the ring for 2 s and you forfeit; a "killing" blow on Hugh is converted into a touché (you lose,
// you live); hitting an opponent who has yielded is Dishonourable (+Heat, crowd boos, no wager).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { dist, TAU, rand } from '../../core/math.js';
import { Player } from '../../combat/player.js';
import { addHeat } from '../../econ/systems.js';
import { preHitHooks } from './combat.js';
import { isA2, gainPanache, GOLD, PAPER, INK, pick, label, hudScale } from './core.js';

const RING_R = 260;
export const duelActive = (scene = G.scene) => scene?._a2duel && !scene._a2duel.over ? scene._a2duel : null;

// spec: { id (enemy id, default 'duelist'), duelist: {...opts}, name, x, y, wager, intro, onWin(scene,d), onLose(scene,d), lineWin, lineLose }
export function startDuel(scene, spec) {
  if (!scene || scene.kind !== 'world' || duelActive(scene)) return null;
  const p = scene.player; if (!p) return null;
  const cx = spec.x ?? p.x, cy = spec.y ?? p.y;
  for (const e of scene.entities) if (e.isEnemyAI && !e.dead && dist(e.x, e.y, cx, cy) < RING_R + 120 && !e.isBoss) { e.dead = true; G.fx('poof', scene, e.x, e.y, { size: 16 }); }
  const opts = { aggro: true, duelist: { yieldAt: .12, ...(spec.duelist || {}), name: spec.name || spec.duelist?.name } };
  const e = scene.spawnEnemy(spec.id || 'duelist', cx + 110, cy, opts); if (!e) return null;
  e.tags?.add('a2_duel'); e.loot = null; e.noLeash = true;
  if (dist(p.x, p.y, cx, cy) > RING_R - 40) { p.x = cx - 110; p.y = cy; }
  const d = scene._a2duel = { e, x: cx, y: cy, r: RING_R, out: 0, spec, t: 0, over: false, dishonour: false };
  p.inDuel = true;
  G.sfx('parry'); scene.shake(4, .2);
  scene.floatText(cx, cy - 120, 'EN GARDE!', GOLD, 30, 1.6);
  if (spec.wager) scene.floatText(cx, cy - 90, `Wager: ${spec.wager} gold`, PAPER, 15, 1.6);
  bus.emit('a2:duel_start', { scene, d });
  return d;
}
function endDuel(scene, won, why) {
  const d = scene._a2duel; if (!d || d.over) return; d.over = true; d.won = won;
  const p = scene.player; if (p) p.inDuel = false;
  const e = d.e;
  if (e && !e.dead) {
    e.dead = true; G.fx('poof', scene, e.x, e.y, { size: 22 });
    // leave a harmless bowing figure behind for a moment (just text)
    scene.floatText(e.x, e.y - 70, won ? pick(['I yield! Splendid form.', 'Touché. Well, touché-d.', 'My compliments to your tailor.']) : pick(['Touché, metal man.', 'Better luck next century.', 'Honour is satisfied. Mine, anyway.']), PAPER, 14, 2.2);
  }
  if (won) {
    G.sfx('victory'); scene.floatText(d.x, d.y - 130, 'VICTORY', GOLD, 30, 1.8);
    if (p) gainPanache(p, 30, scene, 'duel');
    if (d.spec.wager && !d.dishonour) G.give({ gold: d.spec.wager * 2 }, 'duel');
  } else {
    G.sfx('stagger'); scene.floatText(d.x, d.y - 130, why || 'TOUCHÉ', '#ff8a8a', 26, 1.8);
    if (p && p.hp < p.maxHp * .3) p.hp = Math.round(p.maxHp * .3);
  }
  try { (won ? d.spec.onWin : d.spec.onLose)?.(scene, d); } catch (err) { console.error(err); }
  bus.emit('a2:duel_end', { scene, d, won });
  setTimeout(() => { if (scene._a2duel === d) scene._a2duel = null; }, 3000);
}

// d.extra: additional opponents (the Gemelli twins). The duel ends when the principal AND all extras are out.
function opponentOut(scene, e, yielded) {
  const d = duelActive(scene); if (!d) return;
  if (d.extra?.includes(e)) { d.extra = d.extra.filter(x => x !== e); if (yielded) { e.dead = true; G.fx('poof', scene, e.x, e.y, { size: 18 }); scene.floatText(e.x, e.y - 70, 'Brother, I yield!', PAPER, 14, 1.6); } return; }
  if (d.e !== e) return;
  const next = d.extra?.find(x => !x.dead);
  if (next) { if (yielded) { e.dead = true; G.fx('poof', scene, e.x, e.y, { size: 18 }); scene.floatText(e.x, e.y - 70, 'I yield! Avenge me, brother!', PAPER, 14, 1.6); } d.e = next; d.extra = d.extra.filter(x => x !== next); return; }
  endDuel(scene, true);
}
bus.on('a2:duelist_yield', ({ e, scene }) => opponentOut(scene, e, true));
bus.on('enemy:killed', ({ e, scene }) => opponentOut(scene, e, false));
bus.on('a2:hit_yielded', ({ e, scene }) => {
  if (!e.tags?.has('a2_duel') || e._dish) return; e._dish = true; const d = scene._a2duel; if (d) d.dishonour = true;
  addHeat(15, 'dishonour'); scene.floatText(e.x, e.y - 90, 'DISHONOURABLE! (the crowd boos)', '#ff6a6a', 16, 1.8); G.sfx('ui_error');
});
// a fatal blow during a duel becomes a touché
preHitHooks.push((t, info, scene) => {
  const d = duelActive(scene); if (!d || !(t instanceof Player)) return null;
  if (info.owner !== d.e && !d.extra?.includes(info.owner)) return null;
  const dmg = (info.dmg || 0) * (1 - (t.armor || 0));
  if (t.hp - dmg <= t.maxHp * .12) { endDuel(scene, false); return { hit: false }; }
  return null;
});

R.systems.push({
  id: 'a2_duel',
  update(dt, scene) {
    const d = duelActive(scene); if (!d) return; d.t += dt;
    const p = scene.player; if (!p) return;
    if (p.dead) { endDuel(scene, false); return; }
    if (d.e.dead && !d.over) { opponentOut(scene, d.e, false); return; }
    // keep the opponent inside the ring
    const de = dist(d.e.x, d.e.y, d.x, d.y); if (de > d.r - 20) { const k = (d.r - 20) / de; d.e.x = d.x + (d.e.x - d.x) * k; d.e.y = d.y + (d.e.y - d.y) * k; }
    if (dist(p.x, p.y, d.x, d.y) > d.r) { d.out += dt; if (d.out > 2) endDuel(scene, false, 'FORFEIT (left the ring)'); }
    else d.out = Math.max(0, d.out - dt);
  },
  drawGround(ctx, scene) {
    const d = scene._a2duel; if (!d) return;
    ctx.save(); ctx.globalAlpha = d.over ? .35 : .8; ctx.strokeStyle = '#f4f0e6'; ctx.lineWidth = 4; ctx.setLineDash([14, 8]);
    ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r, d.r * .82, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(d.x + s * 110, d.y - 20); ctx.lineTo(d.x + s * 110, d.y + 20); ctx.stroke(); }
    ctx.restore();
  },
  drawScreen(ctx, scene) {
    const d = duelActive(scene); if (!d) return;
    const s = hudScale(), cx = G.w / 2;
    label(ctx, `DUEL: ${d.e?.name || 'Duelist'}${d.spec.wager ? `  ·  wager ${d.spec.wager}g` : ''}`, cx, 112 * s, 18 * s, PAPER);
    if (d.out > 0) label(ctx, `Back in the ring! ${Math.max(0, 2 - d.out).toFixed(1)}`, cx, 140 * s, 18 * s, '#ff8a8a');
  },
});
export { endDuel };
R.a2 = Object.assign(R.a2 || {}, { startDuel, endDuel: (sc, w) => endDuel(sc, w) });
