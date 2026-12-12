// Vellenza activities (crimes of the age that aren't base crime runners):
//  - The Duel Ladder (duel_for_hire): eight named duelists, each with one quirk, wagers, Infamy, rapier-or-fists rules.
//  - Counterfeit Coinage (counterfeit_coin): strike 8 coins on a press gauge, then pass them to vendors who may squint.
//  - Pickled Swan Futures (swan_futures): a live price ticker you can buy into, pump with pamphlets, and (hopefully) exit.
import { RNG } from './core.js';
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { input } from '../../core/input.js';
import { Entity } from '../../core/entity.js';
import { dist, rand, TAU, clamp } from '../../core/math.js';
import { Player } from '../../combat/player.js';
import { addHeat } from '../../econ/systems.js';
import { fmt } from '../../story/util.js';
import { preHitHooks } from './combat.js';
import { startDuel, duelActive } from './duel.js';
import { A2, isA2, inVellenza, pick, GOLD, PAPER, INK, ROSE, TEAL, label, hudScale, rr, circ, seg, poly, ell } from './core.js';

const isDone = id => G.state?.missions?.[id]?.status === 'done';
const play = () => G.state?.stats?.playTime || 0;
function crimeDone(id, gold, heat = 0, extra = {}) {
  const s = G.state; s.stats.crimes = (s.stats.crimes || 0) + 1; s.notoriety = (s.notoriety || 0) + 1;
  const reward = { gold, ...extra }; if (gold > 0 || Object.keys(extra).length) G.give(reward, 'crime:' + id);
  if (heat) addHeat(heat, id);
  bus.emit('crime:completed', { id, reward });
  G.toast(`Crime complete: ${NAMES[id] || id}${gold ? ` (+${fmt(gold)} gold)` : ''}`);
}
const NAMES = { duel_for_hire: 'The Duel Ladder', counterfeit_coin: 'Counterfeit Coinage', swan_futures: 'Pickled Swan Futures' };

// ------------------------------------------------------------------ props (interactable boards)
class Board extends Entity {
  constructor(x, y, kind, labelText, fn) { super({ x, y, r: 16, mass: Infinity, team: 'neutral', layer: 1 }); this.kind = kind; this.interact = { label: labelText, range: 34, fn }; this.tags.add('a2_board'); }
  update() { const L = typeof this.labelFn === 'function' ? this.labelFn() : null; if (L) this.interact.label = L; }
  draw(ctx, scene) {
    const t = scene.time;
    ctx.save(); ctx.globalAlpha = .35 + .2 * Math.sin(t * 3); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 28, 11, 0, 0, TAU); ctx.stroke(); ctx.restore();
    if (this.kind === 'duel') {
      seg(ctx, -12, 0, -12, -44, '#8a5a2a', 4); seg(ctx, 12, 0, 12, -44, '#8a5a2a', 4); rr(ctx, -22, -56, 44, 28, 3, '#3a2a4a');
      seg(ctx, -12, -36, 12, -48, '#e8eef8', 3); seg(ctx, 12, -36, -12, -48, '#e8eef8', 3); circ(ctx, 0, -42, 3, GOLD, 1.5);
    } else if (this.kind === 'mint') {
      rr(ctx, -18, -34, 36, 34, 4, '#6a5a4a'); rr(ctx, -6, -52, 12, 20, 2, '#9aa4b0'); circ(ctx, 0, -20, 8, GOLD, 2.5); seg(ctx, -4, -22, 4, -18, INK, 2);
    } else if (this.kind === 'swan') {
      seg(ctx, 0, 0, 0, -30, '#8a5a2a', 4); rr(ctx, -24, -60, 48, 32, 3, '#e8dcc4');
      ctx.strokeStyle = '#2a8a4a'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i < 8; i++) ctx.lineTo(-18 + i * 5, -40 - Math.sin(i * 1.7 + t) * 7); ctx.stroke();
      ell(ctx, 14, -52, 5, 3, '#fff', 1.5);
    } else if (this.kind === 'vendor') {
      circ(ctx, 0, -40, 9, GOLD, 2.5); label(ctx, '$', 0, -40, 12, INK);
    }
  }
}
function place(scene, anchor, ox, oy) { const a = scene.anchors[anchor] || scene.anchors.town; const q = scene.map.randomFloor(RNG(), { x: a.x + ox, y: a.y + oy }, 70); return q; }
R.systems.push({
  id: 'a2_props',
  update(dt, scene) {
    if (!inVellenza(scene) || !isA2() || scene._a2props) return; scene._a2props = true;
    let q = place(scene, 'town', -40, 150); const duel = scene.add(new Board(q.x, q.y, 'duel', 'Duel Ladder (rapier or fists)', () => ladderMenu(scene))); duel.labelFn = () => `Duel Ladder: rung ${Math.min(8, (A2().duel.rung || 0) + 1)} of 8`;
    q = place(scene, 'crime_1', -110, 50); scene.add(new Board(q.x, q.y, 'mint', 'Backroom mint (Counterfeit Coinage)', () => mintMenu(scene)));
    // the causeway to Volo's tower: a Grand Sentry and a volley line stand guard until the Maestro is grounded
    const gate = scene.anchors.boss_gate;
    if (gate && !G.flag('boss_maestro_volo')) { const g = scene.map.randomFloor(RNG(), { x: gate.x, y: gate.y + 160 }, 80); scene.spawnEnemy('grand_sentry', g.x, g.y, {}); for (let k = 0; k < 2; k++) { const m = scene.map.randomFloor(RNG(), { x: gate.x + (k ? 120 : -120), y: gate.y + 240 }, 80); scene.spawnEnemy(k ? 'volley_captain' : 'musketeer', m.x, m.y, {}); } }
    q = place(scene, 'crime_5', -120, 40); const sw = scene.add(new Board(q.x, q.y, 'swan', 'The Exchange: Pickled Swan Futures', () => swanMenu(scene))); sw.labelFn = () => SW.open ? `Swan Futures: ${SW.lots} lots @ ${Math.round(SW.price)}` : 'The Exchange: Pickled Swan Futures';
  },
});

// ================================================================== DUEL LADDER
const LOOKS = {
  red: { body: '#a83a3a', body2: '#ffc53d', hat: '#5a1a1a', feather: '#fff4dc' }, green: { body: '#3a7a4a', body2: '#e8dcc4', hat: '#1a3a2a', feather: '#ffe070' },
  twin: { body: '#5a4a8a', body2: '#c8c8e8', hat: '#2a1a4a', feather: '#c8a0ff' }, nerv: { body: '#e8c8e0', body2: '#9a5a8a', hat: '#c8a0c0', feather: '#ffffff', plume: 10 },
  brisa: { body: '#2a5a9a', body2: '#ffc53d', hat: '#1a3a6a', feather: '#ffffff', plume: 9 }, doc: { body: '#2a2a2a', body2: '#e8e8e8', hat: '#1a1a1a', feather: '#8a8a8a' },
  nella: { body: '#8a2a4a', body2: '#2a2a2a', hat: '#3a1a2a', feather: '#ff6a3d' }, fan: { body: '#e8e0f0', body2: '#3a3a5a', hat: '#c8c0d8', feather: '#9fd8ff', plume: 7 },
};
const LADDER = [
  { name: 'Lorenzo Mancino', quirk: 'Southpaw: steps and lunges go the other way. Same tells.', gold: 150, d: { hp: 150, mirror: true, look: LOOKS.red } },
  { name: 'Ser Ottaviano Rimabella', quirk: 'The Poet: always attacks on the last syllable. Listen.', gold: 220, d: { hp: 180, poet: true, look: LOOKS.green } },
  { name: 'The Gemelli Brothers', quirk: 'The Twins: two of them. Very rude.', gold: 300, d: { hp: 140, look: LOOKS.twin }, twin: true },
  { name: 'Count Pipino del Tremolo', quirk: 'The Nervous Nobleman: very fast, very fragile, very sorry.', gold: 400, d: { hp: 130, speed: 210, windMult: .85, look: LOOKS.nerv } },
  { name: 'Captain Brisa Pennacchio', quirk: 'The Plumed Guard: reads you after 2 same-rhythm attacks. Wrong-foot her and she staggers twice as long.', gold: 520, d: { hp: 300, readNeed: 2, wrongFoot: 2, speed: 165, look: LOOKS.brisa } },
  { name: 'Dottore Ambrogio Sillogismo', quirk: 'The Philosopher: stops to argue (free riposte) but heals 10% each time.', gold: 650, d: { hp: 280, philosopher: true, look: LOOKS.doc } },
  { name: 'Nella "Due Pistole" Fumagalli', quirk: 'The Pistoleer: fast and nasty. Pistols ARE allowed against her ("she started it").', gold: 800, d: { hp: 300, speed: 180, windMult: .8, look: LOOKS.nella }, pistols: true },
  { name: 'Il Ventaglio', quirk: 'The Fan: a steel fan blocks bullets from the front and fans away smoke. Feint to open it.', gold: 1000, d: { hp: 380, fan: true, readNeed: 2, look: LOOKS.fan } },
];
const ladderOpen = () => isDone('m2_lucia') || isDone('m2_masque');
async function ladderMenu(scene) {
  if (!ladderOpen()) { await R.screens.dialogue?.open({ speaker: 'brisa', lines: [{ who: 'brisa', text: 'The ladder is for citizens of standing, Sir Hugh. Make a name for yourself first. (Finish "Credit Where It\'s Due".)' }] }); return; }
  if (duelActive(scene)) return;
  const D = A2().duel; const i = Math.min(LADDER.length - 1, D.rung || 0), r = LADDER[i];
  const cool = (D.resetAt || 0) > play(); if ((D.rung || 0) >= LADDER.length && cool) { await R.screens.dialogue?.open({ speaker: 'brisa', lines: [{ who: 'brisa', text: `You've beaten all eight. The nobles are still finding new grudges. Come back in ${Math.ceil(((D.resetAt || 0) - play()) / 60)} minutes.` }] }); return; }
  let go = null;
  const W = [0, 100, 250, 500];
  await R.screens.dialogue?.open({ speaker: 'brisa', lines: [
    { who: 'brisa', text: `Rung ${i + 1}: ${r.name}. ${r.quirk}` },
    { who: 'narr', text: `Purse: ${fmt(r.gold)} gold. Rules: rapier or fists${r.pistols ? ' (pistols permitted this once)' : ''}. Leave the chalk ring and you forfeit. Hit someone who has yielded and the crowd will remember. Infamy: ${D.infamy || 0}.` }],
    choices: W.filter(w => !w || G.state.gold >= w).map(w => ({ text: w ? `Fight, and wager ${w} gold on myself` : 'Fight (no wager)', tag: w ? '$' : '⚔', action: () => { go = w; } })).concat([{ text: 'Not today.', action: () => {} }]) });
  if (go == null) return;
  if (go && !G.spend({ gold: go }, 'wager')) go = 0;
  const a = scene.anchors.town; const q = scene.map.randomFloor(RNG(), { x: a.x - 40, y: a.y + 260 }, 80);
  const d = startDuel(scene, { name: r.name, x: q.x, y: q.y, wager: go, duelist: { ...r.d, name: r.name, yieldAt: .12 },
    onWin: (sc, dd) => {
      const D2 = A2().duel; const first = (D2.rung || 0) === i && i < LADDER.length;
      const pay = first ? r.gold : Math.round(r.gold * .5);
      D2.wins = (D2.wins || 0) + 1; D2.infamy = (D2.infamy || 0) + (dd.dishonour ? 3 : 1);
      if (first) { D2.rung = i + 1; if (D2.rung >= LADDER.length) D2.resetAt = play() + 600; }
      if (dd.dishonour) addHeat(30, 'dishonour');
      crimeDone('duel_for_hire', dd.dishonour ? 0 : pay, 0);
      if (D2.rung >= 5 && !G.flag('a2_ladder5')) { G.flag('a2_ladder5', true); G.toast('Ladder rung 5: your rapier hits 10% harder. The nobles are talking.'); }
    },
    onLose: () => { const D2 = A2().duel; D2.losses = (D2.losses || 0) + 1; } });
  if (d) {
    d.rules = { pistols: !!r.pistols };
    if (r.twin) { const e2 = scene.spawnEnemy('duelist', q.x + 60, q.y + 80, { aggro: true, duelist: { ...r.d, name: 'Gemello Secondo', yieldAt: .12 } }); if (e2) { e2.tags?.add('a2_duel'); e2.loot = null; d.extra = [e2]; } }
  }
}
// rules: shooting a duelist (outside the Pistoleer's duel) is a dishonourable win; the twins must both yield
preHitHooks.push((t, info, scene) => {
  const d = duelActive(scene); if (!d || !(info.owner instanceof Player) || !info.projectile) return null;
  if (!t.tags?.has('a2_duel') || d.rules?.pistols || d.spec.id === 'academy_headmistress') return null;
  if (!d.dishonour) { d.dishonour = true; scene.floatText(t.x, t.y - 90, 'A GUN?! In a DUEL?! (+30 Heat)', '#ff6a6a', 18, 2); G.sfx('ui_error'); const p = scene.player; for (let k = 0; k < 2; k++) { const q = scene.map.randomFloor(RNG(), { x: p.x + (k ? 300 : -300), y: p.y }, 100); scene.spawnEnemy('fencer', q.x, q.y, { aggro: true }); } }
  return null;
});
// ladder rung 5 perk: +10% rapier damage
const origRS = Player.prototype.refreshStats;
Player.prototype.refreshStats = function (...a) { const r = origRS.apply(this, a); if (isA2() && G.flag('a2_ladder5') && this.weapon?.a2 && this.dmgMult != null) this.dmgMult *= 1.1; return r; };

// ================================================================== COUNTERFEIT COINAGE
const MINT = { active: false, phase: 0, strikes: [], needle: 0, dir: 1, band: .22, speed: 1.15, vendors: [], grade: null, cool: 0 };
async function mintMenu(scene) {
  if (!isDone('m2_lucia')) { await R.screens.dialogue?.open({ speaker: 'fiammetta', lines: [{ who: 'hugh', mood: 'thinking', text: 'A coin press. I need someone who can engrave a convincing duke. (Recruit Lucia and meet Fiammetta first.)' }] }); return; }
  if (MINT.active) return;
  const cd = (A2().mintCool || 0) - play(); if (cd > 0) { G.toast(`The press is cooling. ${Math.ceil(cd / 60)} min.`); return; }
  let go = false;
  await R.screens.dialogue?.open({ speaker: 'fiammetta', lines: [
    { who: 'fiammetta', text: 'Eight strikes. Hit the gold band on the gauge with Attack. Then pass the coins at the market. Vendors squint at bad coins.' },
    { who: 'hugh', mood: 'happy', text: 'Can I put my face on them?' },
    { who: 'fiammetta', mood: 'smug', text: 'Nobody spends a coin that smiles at them. You get the Duke.' }],
    choices: [{ text: 'Start the press', tag: '$', action: () => { go = true; } }, { text: 'Later.', action: () => {} }] });
  if (!go) return;
  Object.assign(MINT, { hp0: null, active: true, phase: 1, strikes: [], needle: 0, dir: 1, band: .22, speed: 1.15, vendors: [], grade: null, bandAt: .3 + rand() * .4, lock: .25 });
}
function gradeOf(strikes) { const pts = strikes.reduce((a, s) => a + (s === 'P' ? 1.5 : s === 'G' ? 1 : 0), 0); return pts >= 8 ? 'A' : pts >= 6 ? 'B' : pts >= 4 ? 'C' : 'D'; }
const SQUINT = { A: 0, B: .1, C: .25, D: .45 };
R.systems.push({
  id: 'a2_mint',
  update(dt, scene) {
    if (!MINT.active) return; if (!inVellenza(scene)) { MINT.active = false; if (scene.player) scene.player.frozen = false; return; }
    const p = scene.player; if (!p) return;
    if (MINT.phase === 1) {
      if (MINT.hp0 == null) MINT.hp0 = p.hp;
      if (p.hp < MINT.hp0) { p.frozen = false; MINT.active = false; MINT.phase = 0; MINT.hp0 = null; scene.floatText(p.x, p.y - 80, 'Interrupted! The press jammed. (Try again when nobody is stabbing you.)', '#ff8a8a', 14, 2); return; }
      p.vx = p.vy = 0; p.frozen = true; MINT.lock -= dt;
      MINT.needle += MINT.dir * MINT.speed * dt; if (MINT.needle > 1) { MINT.needle = 1; MINT.dir = -1; } if (MINT.needle < 0) { MINT.needle = 0; MINT.dir = 1; }
      const dn = input.down('light') || input.down('confirm') || input.down('interact'), edge = dn && !MINT.wasDown; MINT.wasDown = dn;
      if (MINT.lock <= 0 && edge) {
        const c = MINT.bandAt + MINT.band / 2, off = Math.abs(MINT.needle - c);
        const g = off < MINT.band * .18 ? 'P' : off < MINT.band / 2 ? 'G' : 'S'; MINT.strikes.push(g);
        G.sfx(g === 'S' ? 'block' : 'parry', { pitch: g === 'P' ? 1.5 : 1 }); scene.floatText(p.x, p.y - 80, g === 'P' ? 'PERFECT' : g === 'G' ? 'Good' : 'Smudged', g === 'S' ? '#c8a0a0' : GOLD, 16, .6);
        MINT.band *= .9; MINT.speed *= 1.07; MINT.bandAt = .1 + rand() * (.8 - MINT.band); MINT.lock = .12;
        if (MINT.strikes.length >= 8) {
          p.frozen = false; MINT.grade = gradeOf(MINT.strikes); MINT.phase = 2;
          const a = scene.anchors.shop || scene.anchors.town; MINT.vendors = [];
          for (let k = 0; k < 5; k++) { const q = scene.map.randomFloor(RNG(), { x: a.x + Math.cos(k * 1.26) * 220, y: a.y + Math.sin(k * 1.26) * 160 }, 60); const v = scene.add(new Board(q.x, q.y, 'vendor', 'Pass a purse of coins', () => passCoin(scene, v))); v.tags.add('a2_vendor'); MINT.vendors.push(v); }
          MINT.passed = 0; MINT.loud = false;
          scene.floatText(p.x, p.y - 100, `Grade ${MINT.grade}. Pass the coins at the 5 market stalls!`, GOLD, 18, 2.4);
        }
      }
    }
  },
  drawScreen(ctx, scene) {
    if (!MINT.active) return; const s = hudScale();
    if (MINT.phase === 1) {
      const w = 420 * s, h = 26 * s, x = G.w / 2 - w / 2, y = G.h * .7;
      rr(ctx, x - 8 * s, y - 40 * s, w + 16 * s, h + 60 * s, 10 * s, 'rgba(27,20,38,.85)', 3);
      label(ctx, `COIN PRESS  ${MINT.strikes.length}/8  (Attack in the gold band)`, G.w / 2, y - 22 * s, 16 * s, PAPER);
      rr(ctx, x, y, w, h, 6 * s, '#3a2a4a', 2); rr(ctx, x + MINT.bandAt * w, y, MINT.band * w, h, 4 * s, GOLD, 0);
      rr(ctx, x + (MINT.bandAt + MINT.band * .32) * w, y, MINT.band * .36 * w, h, 3 * s, '#fff6b0', 0);
      seg(ctx, x + MINT.needle * w, y - 6 * s, x + MINT.needle * w, y + h + 6 * s, '#ff4a6a', 4 * s);
      label(ctx, MINT.strikes.join(' '), G.w / 2, y + h + 14 * s, 14 * s, PAPER);
    } else if (MINT.phase === 2) label(ctx, `Counterfeit coins: grade ${MINT.grade} · passed ${MINT.passed}/5`, G.w / 2, 120 * s, 16 * s, GOLD);
  },
});
const VENDOR_TALK = [
  { bark: 'Fishmonger: "This weather! My fish are sweating."', good: '"Terrible weather. Dreadful. Here\'s some money."', bad: ['"Lovely fish. Are they real?"', '"I love the government."'] },
  { bark: 'Baker: "Three hundred loaves before dawn. Again."', good: '"Your bread is famous. Like this coin."', bad: ['"Is that a real duke on there?"', '"I hate bread."'] },
  { bark: 'Glassblower: "Mind the vases. They\'re worth more than you."', good: '"Exquisite work! Keep the change."', bad: ['"These coins are definitely metal."', '"What\'s a vase?"'] },
];
async function passCoin(scene, v) {
  if (!MINT.active || MINT.phase !== 2 || v.dead) return;
  const T = pick(VENDOR_TALK); let ok = false;
  const opts = [{ text: T.good, action: () => { ok = true; } }, ...T.bad.map(b => ({ text: b, action: () => {} }))].sort(() => rand() - .5);
  await R.screens.dialogue?.open({ speaker: 'narr', lines: [{ who: 'narr', text: T.bark }], choices: opts });
  v.dead = true; G.fx('poof', scene, v.x, v.y, { size: 14 });
  const chance = SQUINT[MINT.grade] + (ok ? -.1 : .15);
  if (rand() < chance) {
    MINT.loud = true; G.sfx('whistle'); scene.floatText(v.x, v.y - 60, '*squint* ...GUARDS!', '#ff8a8a', 18, 1.6); addHeat(8, 'squint');
    for (let k = 0; k < 2; k++) { const q = scene.map.randomFloor(RNG(), { x: v.x + (k ? 260 : -260), y: v.y }, 80); scene.spawnEnemy('musketeer', q.x, q.y, { aggro: true }); }
  } else { MINT.passed++; scene.floatText(v.x, v.y - 60, pick(['Thank you kindly!', 'Pleasure doing business!', 'What a handsome duke!']), PAPER, 14, 1.2); G.sfx('coin'); }
  if (!MINT.vendors.some(x => !x.dead)) {
    const per = { A: 110, B: 95, C: 80, D: 70 }[MINT.grade];
    MINT.active = false; MINT.phase = 0; A2().mintCool = play() + 240; A2().forgeries = (A2().forgeries || 0) + 1;
    crimeDone('counterfeit_coin', per * MINT.passed, MINT.loud ? 25 : 8);
  }
}

// ================================================================== PICKLED SWAN FUTURES
const SW = { open: false, t: 0, price: 100, lots: 0, cost: 0, tick: 0, news: '', newsT: 0, drift: 0, crashed: false };
const NEWS_UP = ['Duchess seen eating swan!', 'Swan declared "the new peacock".', 'Contessa buys forty swans. Refuses to explain.', 'Pickled swan cures gout, claims man selling pickled swan.'];
const NEWS_DN = ['Swan found to be a goose.', 'Doctors warn: pickled swan "mostly vinegar and regret".', 'Fashionable people now pretend swans never happened.', 'A swan bit a magistrate.'];
async function swanMenu(scene) {
  if (!G.state.tech?.t2_banking && !isDone('m2_bank')) { await R.screens.dialogue?.open({ speaker: 'cosima_fiorduro', lines: [{ who: 'narr', text: 'A broker sneers: "Clients of the Banca Fiorduro only." (Finish "The Banker\'s Lunch" or research Creative Banking.)' }] }); return; }
  const cd = (A2().swanCool || 0) - play(); if (!SW.open && cd > 0) { G.toast(`The swan market is closed. ${Math.ceil(cd / 60)} min.`); return; }
  const lim = G.state.tech?.t2_credit ? 4000 : 2000, room = Math.max(0, lim - SW.cost);
  const canBuy = n => G.state.gold >= Math.ceil(SW.price * n) && SW.price * n <= room + 1;
  const ch = [];
  if (!SW.open) ch.push({ text: 'Open a trading window (3 minutes)', tag: '🦢', action: () => { Object.assign(SW, { open: true, t: 180, price: 90 + rand() * 20, lots: 0, cost: 0, tick: 3, news: 'The swan market opens!', newsT: 3, drift: 0, crashed: false, pumps: 0 }); } });
  else {
    for (const n of [1, 5, 10]) ch.push({ text: `Buy ${n} lot${n > 1 ? 's' : ''} (${fmt(Math.ceil(SW.price * n))} gold)`, if: () => canBuy(n), action: () => { const c = Math.ceil(SW.price * n); if (G.spend({ gold: c }, 'swans')) { SW.lots += n; SW.cost += c; } } });
    ch.push({ text: `Sell everything (${fmt(Math.floor(SW.price * SW.lots))} gold)`, if: () => SW.lots > 0, action: () => sellSwans(scene) });
    ch.push({ text: 'Post a pamphlet: "SWANS: THE FUTURE" (+8% price, +5 Heat)', if: () => (SW.pumps || 0) < 3, tag: '!', action: () => { SW.pumps = (SW.pumps || 0) + 1; SW.price *= 1.08; SW.drift += .004; addHeat(5, 'swan pump'); SW.news = 'Mysterious pamphlet: "SWANS: THE FUTURE".'; SW.newsT = 3; } });
  }
  ch.push({ text: 'Leave', action: () => {} });
  await R.screens.dialogue?.open({ speaker: 'narr', lines: [{ who: 'narr', text: SW.open ? `Pickled swan: ${Math.round(SW.price)} gold a lot. You hold ${SW.lots} lots (cost ${fmt(SW.cost)}). Window closes in ${Math.ceil(SW.t)}s.` : 'The Exchange is in a speculative mania over pickled swans: a fashionable, utterly useless luxury.' }, ...(SW.open ? [] : [{ who: 'hugh', mood: 'thinking', text: 'I don\'t understand why the swans are valuable. Which, I\'m told, is the correct way to invest.' }])], choices: ch });
}
function sellSwans(scene) {
  const got = Math.floor(SW.price * SW.lots); const profit = got - SW.cost; if (got > 0) G.give({ gold: got }, 'swans');
  A2().swans = (A2().swans || 0) + SW.lots; SW.lots = 0;
  const p = scene?.player; if (p) scene.floatText(p.x, p.y - 80, profit >= 0 ? `Sold! Profit ${fmt(profit)}` : `Sold. Loss ${fmt(-profit)}. The swans won.`, profit >= 0 ? GOLD : '#ff8a8a', 16, 2);
  SW.cost = 0; endSwans(profit);
}
function endSwans(profit = 0) { if (!SW.open) return; SW.open = false; A2().swanCool = play() + 360; bus.emit('crime:completed', { id: 'swan_futures', reward: { gold: Math.max(0, profit) } }); G.state.stats.crimes = (G.state.stats.crimes || 0) + 1; }
R.systems.push({
  id: 'a2_swans',
  update(dt, scene) {
    if (!SW.open) return; SW.t -= dt; SW.newsT -= dt; SW.tick -= dt;
    if (SW.tick <= 0) {
      SW.tick = 3; const shock = rand() < .25 ? (rand() < .5 ? -1 : 1) : 0;
      if (shock) { SW.news = pick(shock > 0 ? NEWS_UP : NEWS_DN); SW.newsT = 3; }
      SW.price *= 1 + SW.drift - .004 + (rand() - .5) * .08 + shock * .07; SW.price = clamp(SW.price, 8, 2000);
      if (SW.t < 120 && rand() < .02 * (1 + (SW.pumps || 0) * .5)) { SW.price *= .3; SW.news = 'CRASH! Swans revealed to be "a bit of a fad".'; SW.newsT = 4; SW.crashed = true; }
    }
    if (SW.t <= 0) { if (SW.lots > 0) sellSwans(scene); else endSwans(0); }
  },
  drawScreen(ctx, scene) {
    if (!SW.open) return; const s = hudScale(), x = G.w - 250 * s, y = 250 * s;
    rr(ctx, x, y, 232 * s, 70 * s, 8 * s, 'rgba(27,20,38,.82)', 2.5);
    label(ctx, `SWAN ${Math.round(SW.price)}g · ${SW.lots} lots · ${Math.ceil(SW.t)}s`, x + 116 * s, y + 16 * s, 14 * s, SW.crashed ? '#ff8a8a' : GOLD);
    if (SW.newsT > 0) { ctx.save(); ctx.font = `${11 * s}px Nunito, sans-serif`; ctx.fillStyle = PAPER; ctx.textAlign = 'center'; ctx.fillText(SW.news.slice(0, 44), x + 116 * s, y + 40 * s); ctx.restore(); }
    ctx.save(); ctx.font = `${10 * s}px Nunito, sans-serif`; ctx.fillStyle = '#c8c0d8'; ctx.textAlign = 'center'; ctx.fillText('Trade at the Exchange board (Ledger Row)', x + 116 * s, y + 58 * s); ctx.restore();
  },
});
R.a2 = Object.assign(R.a2 || {}, { LADDER, ladderMenu, mintMenu, swanMenu, SW, MINT });
