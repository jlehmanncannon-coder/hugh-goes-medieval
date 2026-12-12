// THE RACE BOARD: Hugh's rocket (HR) vs House Vexwold's rocket (TR). Both race to 100.
//  HR = rocket parts from the main story (blueprint 20, engine 20, pilot 15, permit 15, guidance 20) + 5 per ROCKETRY tech.
//  TR starts at 40 and creeps up +2 per minute of age-5 play once the race is on. Sabotage (crimes, missions,
//  repelling raids) knocks it back; ignored raids push it forward.
//  HR >= 100 opens the gantry arena. If TR hits 100 first, Vexwold launches early: the boss fight becomes a CHASE
//  (+20% boss HP, +5 years on the calendar) - the race is never a fail state, just a worse day.
import { R } from '../../core/registry.js';
import { G } from '../../core/game.js';
import { bus } from '../../core/bus.js';
import { rand, dist, TAU } from '../../core/math.js';
import { A5, isA5, physOn, INK, GOLD, RED, TEAL, CYAN, PAPER, PURPLE, rect, text, circ, poly, line, hughBark, pick, fmt } from './util.js';
import { RNG } from './util.js';
import { ROCKETRY } from './tech.js';

export const PARTS = { blueprint: ['Stage 1: Stolen Blueprints', 20], engine: ['Stage 2: The Relic Engine', 20], pilot: ['Pilot: Major Payload', 15], permit: ['Launch Permit 77-B', 15], guidance: ['Guidance Computer', 20] };
export function hr() { const S = A5(); let n = 0; for (const k in S.parts) if (S.parts[k] && PARTS[k]) n += PARTS[k][1]; for (const t of ROCKETRY) if (G.state?.tech?.[t]) n += 5; return Math.min(100, n); }
export function tr() { return Math.min(100, Math.round(A5().tr)); }
export function raceOn() { return !!A5().flags.board && !G.flag('boss_rival_rocket'); }
export function addTR(n, why) {
  const S = A5(); if (!raceOn() || S.chase) return;
  S.tr = Math.max(0, Math.min(100, S.tr + n)); S.trLog = S.trLog || []; S.trLog.unshift({ n, why, t: G.state.stats.playTime }); S.trLog.length = Math.min(S.trLog.length, 6);
  G.toast(n < 0 ? `RACE BOARD: Vexwold rocket ${n}% (${why})` : `RACE BOARD: Vexwold rocket +${n}% (${why})`);
  checkChase();
}
export function givePart(k) {
  const S = A5(); if (S.parts[k]) return; S.parts[k] = true;
  G.toast(`ROCKET PART: ${PARTS[k][0]} (+${PARTS[k][1]}%)`); G.sfx('levelup'); bus.emit('a5:part', { k });
  if (hr() >= 100) hughBark('The rocket\'s ready! Vexwold\'s gantry, here I come.', 'ready', 99);
}
function checkChase() {
  const S = A5(); if (S.chase || tr() < 100 || hr() >= 100) return;
  S.chase = true; S.tr = 100;
  try { R.econ?.addYears?.(5, 'race'); } catch (e) {}
  G.toast('VEXWOLD LAUNCHED FIRST! The Heirloom is on the gantry. Chase him down (boss is tougher, +5 years).', 6000);
  hughBark('He launched first. Fine. I\'ll catch him. Uphill. In a spacesuit. Politely.', 'chase', 99);
}

// ------------------------------------------------------------ ticking + raids
let tAcc = 0;
R.systems.push({
  id: 'a5_race',
  update(dt, scene) {
    if (!isA5() || !raceOn() || scene.kind !== 'world' || G.paused) return;
    const S = A5();
    // creep: +2 per minute
    if (!S.chase) { tAcc += dt; if (tAcc >= 30) { tAcc = 0; S.tr = Math.min(100, S.tr + 1); checkChase(); } }
    // raids on the HUGH-SA pad (launchpad only), every ~5 minutes of play after the race starts
    if (scene.regionId !== 'launchpad' || scene.boss || S.chase) return;
    if (!S.flags.raidInit) { S.flags.raidInit = true; S.raidT = 240; }
    S.raidT -= dt;
    const R0 = scene.a5raid;
    if (!R0 && S.raidT <= 0) startRaid(scene);
    if (R0) {
      R0.t -= dt;
      const left = R0.ents.filter(e => !e.dead && e.hp > 0);
      if (!left.length) { scene.a5raid = null; S.raidT = 300; addTR(-3, 'raid repelled'); G.give({ gold: 1500 + Math.round(rand() * 800) }, 'raid'); hughBark(pick(['Raid repelled! I\'ll send them a fruit basket.', 'Please leave our pad alone. Thank you. Goodbye.']), 'raid', 30); }
      else if (R0.t <= 0) { scene.a5raid = null; S.raidT = 300; for (const e of left) e.dead = true; addTR(8, 'raiders stole parts'); }
    }
  },
  drawScreen(ctx, scene) {
    if (!isA5() || !raceOn() || scene.kind !== 'world' || !physOn(scene)) return;
    drawBoard(ctx, G.w - 182, 244, 168, scene);
  },
});
function startRaid(scene) {
  const a = scene.anchors.npc_3 || scene.anchors.town; if (!a) return;
  const ents = [];
  for (let i = 0; i < 4; i++) { const p = scene.map.randomFloor(RNG, { x: a.x + 260, y: a.y - 120 }, 140); try { const e = scene.spawnEnemy(i < 3 ? 'a5_raider' : 'jetpack_trooper', p.x, p.y, { aggro: true }); if (e) { e.tags?.add('a5_raid'); ents.push(e); } } catch (err) { console.error(err); } }
  scene.a5raid = { t: 75, ents };
  G.toast('RAID! Vexwold retainers are hitting the HUGH-SA pad. Repel them in 75 s or lose ground in the race.', 5000); G.sfx('whistle');
}
function drawBoard(ctx, x, y, w, scene) {
  const h = hr(), t = tr(), S = A5();
  ctx.save();
  rect(ctx, x, y, w, 70 + (scene.a5raid ? 16 : 0), 'rgba(42,33,64,.88)', 3, 10);
  text(ctx, 'THE RACE', x + w / 2, y + 16, 13, GOLD, 'center');
  const bar = (yy, v, col, lab) => { rect(ctx, x + 10, yy, w - 20, 12, '#1b1426', 0, 5); rect(ctx, x + 10, yy, (w - 20) * v / 100, 12, col, 0, 5); line(ctx, x + w - 10, yy - 2, x + w - 10, yy + 14, PAPER, 2); text(ctx, `${lab} ${v}%`, x + 12, yy - 2, 10, PAPER, 'left', 'nunito'); };
  bar(y + 34, h, TEAL, 'HUGH-SA');
  bar(y + 58, t, S.chase ? RED : '#b87ad8', S.chase ? 'VEXWOLD (LAUNCHED!)' : 'VEXWOLD');
  if (scene.a5raid) text(ctx, `RAID! ${Math.ceil(scene.a5raid.t)}s`, x + w / 2, y + 82, 12, Math.sin(G.time * 8) > 0 ? RED : GOLD, 'center');
  ctx.restore();
}
// the town billboard
function drawBillboard(ctx, t) {
  if (!G.state) return; const h = hr(), v = tr(), S = A5();
  line(ctx, -40, 0, -40, -70, INK, 5); line(ctx, 40, 0, 40, -70, INK, 5);
  rect(ctx, -70, -150, 140, 86, '#2a2140', 3, 6);
  text(ctx, 'THE SPACE RACE', 0, -132, 12, GOLD, 'center');
  rect(ctx, -60, -120, 120 * h / 100, 14, TEAL, 2, 4); text(ctx, `HUGH-SA ${h}%`, 0, -108, 10, PAPER, 'center', 'nunito');
  rect(ctx, -60, -96, 120 * v / 100, 14, S.chase ? RED : '#b87ad8', 2, 4); text(ctx, `VEXWOLD ${v}%`, 0, -84, 10, PAPER, 'center', 'nunito');
  if (!S.flags.board) text(ctx, 'COMING SOON', 0, -70, 10, GOLD, 'center', 'nunito');
}
R.a5 = Object.assign(R.a5 || {}, { drawBillboard, hr, tr, addTR, givePart, raceOn });

// ------------------------------------------------------------ sabotage crimes slow Vexwold down
const SABOTAGE = { burgle_lab: 6, hack_control: 6, a5_story_sabotage: 0 };
bus.on('crime:completed', d => { if (!isA5() || !d) return; const n = SABOTAGE[d.id]; if (n) addTR(-n, 'sabotage'); });
bus.on('tech:researched', d => { if (isA5() && ROCKETRY.includes(d?.id)) { G.toast(`ROCKETRY: HUGH-SA rocket +5% (now ${hr()}%)`); } });

// ------------------------------------------------------------ the gantry only opens once the rocket is ready (or he launched)
const baseGate = R.props.boss_gate;
if (baseGate) R.props.boss_gate = (scene, x, y, o = {}) => {
  const e = baseGate(scene, x, y, o);
  if (o.bossId === 'rival_rocket' && e?.interact) {
    const fn = e.interact.fn;
    e.interact.fn = function (sc, p) {
      if (isA5() && sc.regionId === 'launchpad' && !G.flag('boss_rival_rocket')) {
        const ready = hr() >= 100 || A5().chase;
        const briefed = R.storyApi?.isActive?.('m5_rival') && R.storyApi.curStep(R.missions.m5_rival)?.type === 'boss';
        if (!ready) { G.toast(`The gantry is Vexwold property until launch day. HUGH-SA rocket: ${hr()}% (need 100%). Finish the story parts or research ROCKETRY tech.`, 4500); return; }
        if (!briefed && !A5().chase) { G.toast('Talk to Flight Director Okafor before storming the gantry. (She insists on a briefing. There are slides.)', 4000); return; }
      }
      return fn.call(this, sc, p);
    };
  }
  return e;
};
