// The train: a stationary row of cars (locomotive on the right) while the world scrolls past underneath.
// Region 'a3_express' is rebuilt per job (A3().trainMode): 'signal' (main mission 8), 'payroll' (repeatable crime),
// 'boss' (the Iron Matron). Train hazards: Low Bridge, Tunnel, Uncoupling, Brake Slam, Water Tower, Thrown Clear,
// plus wind on open cars and the Tender Mortar. Every iron surface ricochets (scene.a3allIron).
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { TileMap, T, TILE } from '../../core/map.js';
import { clamp, dist, angleTo, rand, TAU, lerp } from '../../core/math.js';
import { Lob, Hazard } from '../../bosses/boss.js';
import { sealArena } from '../../world/props_interact.js';
import { REGION, TRAIN, A3, isA3, INK, GOLD, RED, TEAL, PAPER, BRASS, rrect, ellipse, line, text, hughSay, pick, steamPuff, onA3 } from './util3.js';
import { SteamCloud, addPressure } from './kettle.js';
import { startEncounter, ENC } from './encounter.js';

const Y0 = 8, CH = 6;                       // car rows Y0..Y0+CH-1
const MIDY = (Y0 + CH / 2) * TILE;          // world y of the train's centre line
const LEN = { caboose: 8, flat: 12, coal: 10, box: 12, payroll: 10, passenger: 14, tender: 8, engine: 15 };
const ROOFED = new Set(['box', 'payroll']);  // interiors shielded from Low Bridges
export const LAYOUT = {
  signal: ['caboose', 'flat', 'coal', 'box', 'payroll', 'engine'],
  payroll: ['caboose', 'flat', 'payroll', 'engine'],
  boss: ['caboose', 'flat', 'box', 'passenger', 'tender', 'engine'],
};

// ---------------------------------------------------------------- region
R.regions[TRAIN] = {
  id: TRAIN, name: 'The Gold Standard Express', age: 3, biome: 'smog', ambient: 'soot', noMap: true,
  tagline: 'Please keep your limbs inside the train. And your crimes.',
  desc: 'A train. Moving. You are on top of it.',
  get darkness() { return 0; },
  build(scene, rng) {
    const mode = A3().trainMode || 'signal';
    const cars = LAYOUT[mode] || LAYOUT.signal;
    let x = 6; const list = [];
    for (const type of cars) { list.push({ type, x0: x, x1: x + LEN[type] - 1 }); x += LEN[type] + 1; }
    const W = x + 8, H = Y0 + CH + 8;
    const m = scene.map = new TileMap(W, H, 'smog', T.PIT); m.under = new Uint8Array(W * H);
    for (const c of list) carve(m, c);
    for (let i = 0; i < list.length - 1; i++) { const gx = list[i].x1 + 1; for (let y = Y0 + 2; y <= Y0 + 3; y++) m.set(gx, y, T.BRIDGE); }
    scene.a3allIron = true;
    scene.a3t = { mode, cars: list, speed: mode === 'signal' ? 0 : 520, scroll: 0, hazards: [], dark: 0, slide: 0, tw: 0, events: [], t: 0, mortarT: 6, matronPass: -1, finale: null, rear: 0 };
    const first = list[0], mid = c => ({ x: ((c.x0 + c.x1 + 1) / 2) * TILE, y: MIDY });
    scene.anchors.default = { x: (first.x0 + 2) * TILE, y: MIDY }; scene.spawns.default = scene.anchors.default;
    list.forEach((c, i) => { scene.anchors['car_' + i] = mid(c); c.i = i; });
    scene.anchors.engine = mid(list[list.length - 1]);
    furnish(scene, list, mode);
  },
  onEnter(scene) {
    if (!A3().trainMode) { setTimeout(() => G.scene === scene && scene.travel(REGION, 'a3_signal'), 50); return; }
    try { R.music.play('boss'); } catch (e) { }
    startMode(scene);
  },
};
function carve(m, c) {
  const floor = { caboose: T.FLOOR2, flat: T.FLOOR2, coal: T.DIRT, box: T.FLOOR3, payroll: T.FLOOR3, passenger: T.FLOOR2, tender: T.FLOOR3, engine: T.FLOOR3 }[c.type];
  for (let y = Y0; y < Y0 + CH; y++) for (let x = c.x0; x <= c.x1; x++) m.set(x, y, floor);
  if (ROOFED.has(c.type)) { // iron walls with doors at both ends
    for (let x = c.x0; x <= c.x1; x++) { m.set(x, Y0, T.WALL); m.set(x, Y0 + CH - 1, T.WALL); }
    for (let y = Y0; y < Y0 + CH; y++) if (y < Y0 + 2 || y > Y0 + 3) { m.set(c.x0, y, T.WALL); m.set(c.x1, y, T.WALL); }
  }
  if (c.type === 'engine') { for (let x = c.x0; x <= c.x1; x++) { m.set(x, Y0, T.WALL); m.set(x, Y0 + CH - 1, T.WALL); } for (let y = Y0; y < Y0 + CH; y++) m.set(c.x1, y, T.WALL); }
  if (c.type === 'caboose') for (let y = Y0; y < Y0 + CH; y++) m.set(c.x0, y, T.WALL);
}
const cx = (c, k) => (c.x0 + (c.x1 - c.x0 + 1) * k) * TILE;
function furnish(scene, cars, mode) {
  for (const c of cars) {
    if (c.type === 'flat') for (const [k, dy] of [[.25, -60], [.45, 50], [.7, -40], [.85, 60]]) scene.spawnProp(rand() < .7 ? 'a3_crate' : 'a3_barrel', cx(c, k), MIDY + dy);
    if (c.type === 'coal') for (const k of [.3, .7]) { const e = scene.spawnProp('a3_coalcart', cx(c, k), MIDY + (k < .5 ? -50 : 50), { hot: true }); }
    if (c.type === 'box') for (const k of [.35, .65]) scene.spawnProp('a3_girder', cx(c, k), MIDY + (k < .5 ? 45 : -45));
    if (c.type === 'passenger') for (const k of [.2, .5, .8]) { scene.spawnProp('a3_sandbag', cx(c, k), MIDY - 70); scene.spawnProp('a3_sandbag', cx(c, k), MIDY + 70); }
    if (c.type === 'tender') scene.spawnProp('a3_boiler', cx(c, .5), MIDY, { hot: true });
  }
  scene.add(new TrainPainter(scene));
}

// ---------------------------------------------------------------- modes
function enemiesOn(scene, c, list) { list.forEach(([id, n]) => { for (let i = 0; i < n; i++) { const x = cx(c, .3 + rand() * .55), y = MIDY + (rand() - .5) * 120; const e = scene.spawnEnemy(id, x, y, {}); if (e) e.tags?.add('a3_train_foe'); } }); }
function startMode(scene) {
  const T_ = scene.a3t, cars = T_.cars, mode = T_.mode;
  if (mode === 'signal') {
    enemiesOn(scene, cars[0], [['constable', 2]]); enemiesOn(scene, cars[1], [['gunslinger', 2]]); enemiesOn(scene, cars[2], [['urchin_gang', 1]]); enemiesOn(scene, cars[3], [['gunslinger', 2]]); enemiesOn(scene, cars[4], [['a3_bank_guard', 1]]);
    const boxes = [[cx(cars[1], .55), MIDY], [cx(cars[2], .5), MIDY], [cx(cars[3], .5), MIDY], [cx(cars[4], .3), MIDY - 40], [cx(cars[4], .7), MIDY + 40]];
    startEncounter(scene, { id: 'a3_signal_job', kind: 'loot', title: 'The Gold Standard Express', at: { x: 0, y: 0 }, leash: 1e9, boxes, boxTime: 3.5, time: 240, minBoxes: 3, winText: 'Strongboxes cracked',
      onBox: (sc, b) => { if (T_.speed === 0) alarm(sc); sc.floatText(b.x, b.y - 60, pick(['LEAD?', '...painted?', 'Heavy. Suspiciously.', '+ GOLD (ish)']), GOLD, 15, 1.4); G.give({ gold: 220 }, 'train'); },
      onWin: (sc) => signalReveal(sc), onFail: (sc) => signalReveal(sc, true), routOnWin: false });
    T_.events.push({ at: 28, fn: sc => alarm(sc) });
    hughSay('Train: stopped. Guards: confused. Strongboxes: five. Let\'s be quick and courteous.', 1, 'tr0');
  } else if (mode === 'payroll') {
    enemiesOn(scene, cars[0], [['constable', 2]]); enemiesOn(scene, cars[1], [['constable', 2]]); enemiesOn(scene, cars[2], [['a3_sergeant', 1]]);
    const boxes = [[cx(cars[2], .35), MIDY - 30], [cx(cars[2], .7), MIDY + 30]];
    startEncounter(scene, { id: 'a3_payroll_job', kind: 'loot', title: 'The Payroll Wagon', at: { x: 0, y: 0 }, leash: 1e9, boxes, boxTime: 3, time: 120, minBoxes: 1,
      onWin: (sc, e, got) => { R.a3crime?.finishTrain(true, got ?? 2); }, onFail: () => { R.a3crime?.finishTrain(false, 0); } });
    T_.events.push({ at: 15, fn: sc => lowBridge(sc) }, { at: 45, fn: sc => brakeSlam(sc) }, { at: 70, fn: sc => lowBridge(sc) }, { at: 95, fn: sc => tunnel(sc, 4) });
    hughSay('A moving payroll. Mind the bridges. Mind the couplings. Mind your manners.', 1, 'tr1');
  } else if (mode === 'boss') {
    enemiesOn(scene, cars[0], [['constable', 2]]); enemiesOn(scene, cars[1], [['gunslinger', 3]]); enemiesOn(scene, cars[2], [['gunslinger', 2], ['urchin_gang', 1]]);
    // the bullion boxcar's front door stays shut until the boarding party is dealt with
    const bx = cars[2].x1; for (let y = Y0 + 2; y <= Y0 + 3; y++) scene.map.set(bx, y, T.WALL); bumpMap(scene.map);
    T_.boarding = true; T_.events.push({ at: 30, fn: sc => lowBridge(sc) });
    hughSay('I was only holding the rail to ask a QUESTION.', 1, 'tr2');
    setTimeout(() => R.bark?.('PRUDENCE (megaphone): This is a scheduled service! You are not on the schedule!', { who: 'hugh' }), 2500);
  }
}
function bumpMap(m) { m.chunks.clear(); m.version = (m.version || 0) + 1; }
function alarm(sc) {
  const T_ = sc.a3t; if (T_.alarmed) return; T_.alarmed = true; T_.targetSpeed = 600;
  G.toast('ALARM! The Express is pulling out!', 2600); G.sfx('whistle'); sc.shake(8, .6);
  hughSay('We\'re moving! Fine. Robbery, now with scenery.', 1, 'tralarm');
  const t = T_.t;
  T_.events.push({ at: t + 18, fn: s => lowBridge(s) }, { at: t + 34, fn: s => tunnel(s, 4) }, { at: t + 50, fn: s => uncouple(s) }, { at: t + 66, fn: s => waterTower(s) }, { at: t + 80, fn: s => tunnel(s, 4) }, { at: t + 96, fn: s => lowBridge(s) }, { at: t + 112, fn: s => brakeSlam(s) });
  for (let k = 1; k <= 5; k++) T_.events.push({ at: t + k * 24, fn: s => { const eng = s.a3t.cars[s.a3t.cars.length - 1]; const c = s.a3t.cars[s.a3t.cars.length - 2]; enemiesOn(s, c, [[pick(['gunslinger', 'constable', 'a3_twin_iron']), 2]]); } });
}
function signalReveal(sc, failed) {
  const T_ = sc.a3t; T_.matronPass = 0;
  R.screens.dialogue?.open({ speaker: 'fingers', lines: [
    { who: 'fingers', mood: 'angry', text: failed ? 'Out of time! And look at this: what we did get is LEAD. Painted gold.' : 'Lead. Lead bricks. Painted gold. Every box.' },
    { who: 'narr', text: 'On the parallel track, something enormous thunders past: an armoured locomotive with a riveted skirt. A woman in a top hat waves from the cab.' },
    { who: 'prudence', text: 'Your margins are PATHETIC, machine! The real reserve rides with Mother!' },
    { who: 'hugh', mood: 'thinking', text: 'The Iron Matron. She\'s carrying the city\'s gold. And she\'s heading for the Grand Roundhouse.' },
    { who: 'fingers', text: 'Handcar. Now. Before Plinth works out which forty Belgians we are.' },
  ] }).then(() => { G.flag('a3_signal_done', true); G.give({ gold: 600 }, 'train'); leaveTrain(sc); });
}
export function leaveTrain(sc, where = 'a3_signal') {
  A3().trainMode = null; G.toast('You hop onto a handcar and pump your way back to Smogport.', 2600);
  setTimeout(() => { if (G.scene === sc) sc.travel(REGION, where); }, 600);
}
export function board(mode) {
  const s = A3(); s.trainMode = mode; const sc = G.scene;
  if (sc?.kind === 'world') sc.travel(TRAIN, 'default'); else G.enterWorld(TRAIN, 'default');
}
R.a3train = { board, leave: leaveTrain, get hazards() { return { lowBridge, tunnel, brakeSlam, waterTower, uncouple }; } };

// ---------------------------------------------------------------- hazards
function carAt(sc, x) { return sc.a3t?.cars.find(c => !c.gone && x >= c.x0 * TILE && x < (c.x1 + 1) * TILE) || null; }
function roofed(sc, e) { const c = carAt(sc, e.x); return !!c && ROOFED.has(c.type) && e.y > (Y0 + 1) * TILE && e.y < (Y0 + CH - 1) * TILE && e.x > (c.x0 + 1) * TILE && e.x < c.x1 * TILE; }
export function lowBridge(sc, delay = 1.5) {
  const T_ = sc.a3t; G.sfx('whistle'); hughSay(pick(['LOW BRIDGE! Duck! Or dodge! Ducking is not in my firmware!', 'Bridge! Roll through it!']), 1, 'lb');
  T_.hazards.push({ kind: 'bridge', t: -delay, x: sc.map.pw + 200, hit: new Set() });
}
export function tunnel(sc, dur = 4) { const T_ = sc.a3t; G.sfx('whistle', { pitch: .7 }); T_.hazards.push({ kind: 'tunnel', t: -1, dur }); hughSay('Tunnel! Shoot at the muzzle flashes.', 1, 'tun'); }
export function brakeSlam(sc, toward = 1) { const T_ = sc.a3t; T_.hazards.push({ kind: 'brake', t: -1, dir: toward }); hughSay('Brakes! Block or aim to brace!', 1, 'brk'); }
export function waterTower(sc, car) {
  const T_ = sc.a3t; const live = T_.cars.filter(c => !c.gone && c.type !== 'engine'); const c = car || pick(live);
  T_.hazards.push({ kind: 'water', t: -2, car: c }); hughSay('Water tower ahead! Free cooling!', 1, 'wt');
}
export function uncouple(sc) {
  const T_ = sc.a3t; const live = T_.cars.filter(c => !c.gone); if (live.length <= 2) return false;
  const c = live[0]; T_.hazards.push({ kind: 'uncouple', t: -3, car: c }); G.sfx('hit_heavy'); hughSay('The rear coupling! Get off that car!', 1, 'unc'); return true;
}
export function throwClear(sc, e, why = 'THROWN CLEAR') {
  const T_ = sc.a3t; const live = T_.cars.filter(c => !c.gone);
  if (e === sc.player) {
    const back = live[0]; const tgt = carAt(sc, e.x) || back;
    const dmg = Math.min(e.hp - 1, Math.round(e.maxHp * .2)); if (dmg > 0) e.hp -= dmg;
    e.x = cx(tgt, .5); e.y = MIDY; e.vx = e.vy = 0; e.invuln = Math.max(e.invuln || 0, 1.2); sc.cam.x = e.x;
    sc.floatText(e.x, e.y - 70, why, RED, 20, 1.6); G.sfx('hurt'); sc.shake(10, .4);
    hughSay(pick(['I ran alongside and climbed back on. Very sorry. Very sweaty. I don\'t sweat.', 'Back aboard! Ticket, please? No? Good.']), 2, 'tc');
  } else if (e.isBoss) { e.x = cx(live[live.length - 2] || live[0], .5); e.y = MIDY; }
  else { e.loot = null; e.dead = true; G.fx('poof', sc, e.x, e.y, { size: 20 }); if (e.team === 'enemy') bus.emit('enemy:killed', { scene: sc, e, spec: {} }); }
}
function updateHazards(dt, sc) {
  const T_ = sc.a3t, p = sc.player;
  for (const h of T_.hazards) {
    h.t += dt;
    if (h.kind === 'bridge' && h.t >= 0) {
      h.x -= 900 * dt;
      for (const e of sc.entities) { if (e.dead || e.hp == null || e.isProp || h.hit.has(e) || e.invuln > 0 || e.z > 20) continue; if (Math.abs(e.x - h.x) < 30 && !roofed(sc, e)) { h.hit.add(e); const r = e.takeHit({ dmg: e === p ? 30 : 45, poise: 200, knock: 300, angle: Math.PI, kind: 'blunt', team: 'wild', unblockable: true, unparryable: true, owner: null }, sc); if (r) { e.stagger?.(1); sc.floatText(e.x, e.y - 60, 'BONK', PAPER, 16, .9); } } }
      if (h.x < -200) h.done = true;
    }
    if (h.kind === 'tunnel') { T_.dark = h.t < 0 ? clamp(1 + h.t, 0, 1) * .85 : h.t < h.dur ? .85 : clamp(1 - (h.t - h.dur), 0, 1) * .85; if (h.t > h.dur + 1) { h.done = true; T_.dark = 0; } }
    if (h.kind === 'brake') {
      if (h.t < 0 && rand() < dt * 30) { const c = pick(T_.cars.filter(c => !c.gone)); sc.particles.push({ x: cx(c, rand()), y: rand() < .5 ? Y0 * TILE : (Y0 + CH) * TILE, vx: (rand() - .5) * 200, vy: (rand() - .5) * 200, life: .3, max: .3, size: 3, color: GOLD, top: true }); }
      if (h.t >= 0 && h.t < .4) for (const e of sc.entities) { if (e.dead || e.hp == null || e.isProp || e.isBoss || e.mass === Infinity) continue; if (e === p && (p.blocking || p.aiming)) continue; e.vx += 300 * h.dir * dt * 10; if (e !== p && !h.st?.has(e)) { (h.st ||= new Set()).add(e); e.stagger?.(.6); } }
      if (h.t >= 0 && !h.fx) { h.fx = 1; sc.shake(14, .5); G.sfx('hit_heavy'); if (p && (p.blocking || p.aiming)) sc.floatText(p.x, p.y - 60, 'BRACED', TEAL, 15, 1); }
      if (h.t > .6) h.done = true;
    }
    if (h.kind === 'water' && h.t >= 0 && !h.fx) {
      h.fx = 1; const c = h.car; G.sfx('fire', { pitch: .5 }); sc.shake(6, .4);
      for (let i = 0; i < 40; i++) sc.particles.push({ x: cx(c, rand()), y: MIDY + (rand() - .5) * CH * TILE, z: 120, vx: (rand() - .5) * 40, vy: 0, vz: -200, gz: 600, life: 1, max: 1, size: 6, color: '#8ac8f0', top: true });
      for (const e of sc.entities) { if (e.dead) continue; const inCar = e.x >= c.x0 * TILE && e.x < (c.x1 + 1) * TILE;
        if (!inCar) continue; if (e === p) { p.a3psi = Math.max(0, (p.a3psi || 0) - 30); sc.floatText(p.x, p.y - 60, '-30 PSI', TEAL, 15, 1); }
        if (e instanceof Hazard || e.style === 'fire') e.life = Math.min(e.life, .2); if (e.isBoss && e.a3psi != null) { e.a3psi = Math.max(0, e.a3psi - 40); e.onDrench?.(); } if (e.kind === 'steam_brute') e.stagger?.(1.2); }
      h.done = true;
    }
    if (h.kind === 'uncouple' && h.t >= 0 && !h.fx) {
      // everything behind this coupling falls away
      h.fx = 1; const c = h.car; const cut = (c.x1 + 2) * TILE;
      for (const k of T_.cars) if (!k.gone && k.x0 <= c.x0) { k.gone = true; k.goneT = 0; T_.rear++; }
      for (let y = 0; y < sc.map.h; y++) for (let x = 0; x <= c.x1 + 1; x++) sc.map.set(x, y, T.PIT);
      bumpMap(sc.map); G.sfx('explosion', { vol: .4 });
      for (const e of sc.entities) { if (e.dead || e === sc.player && false) continue; if (e.x >= cut) continue;
        if (e.hp != null && !e.isProp) throwClear(sc, e); else if (e.isProp || e.tags?.has('prop') || e.interact) e.dead = true; }
      h.done = true;
    }
  }
  T_.hazards = T_.hazards.filter(h => !h.done);
}

// ---------------------------------------------------------------- director system
R.systems.push({
  id: 'a3_train',
  update(dt, sc) {
    const T_ = sc.a3t; if (!T_ || sc.regionId !== TRAIN) return;
    T_.t += dt;
    if (T_.targetSpeed != null) T_.speed = lerp(T_.speed, T_.targetSpeed, 1 - Math.exp(-dt * .6));
    T_.scroll += T_.speed * dt;
    for (const ev of T_.events) if (!ev.done && T_.t >= ev.at) { ev.done = true; try { ev.fn(sc); } catch (e) { console.error('[train]', e); } }
    updateHazards(dt, sc);
    for (const c of T_.cars) if (c.gone) c.goneT += dt;
    const p = sc.player;
    // wind on open cars pushes toward the rear
    if (p && !p.dead && T_.speed > 100) { const c = carAt(sc, p.x); if (c && !roofed(sc, p) && p.state !== 'roll') p.x -= 22 * (T_.speed / 600) * dt; }
    // anything that ends up off the train is Thrown Clear
    for (const e of sc.entities) { if (e.dead || e.hp == null || e.isProp || e.z > 10) continue; const t = sc.map.at(e.x, e.y); if (t === T.PIT && !e.flying) throwClear(sc, e); }
    // Tender Mortar during the boarding run
    if (T_.mode === 'boss' && T_.boarding) {
      if ((T_.mortarT -= dt) <= 0 && p && !p.dead) { T_.mortarT = 6; mortar(sc, p.x + p.vx * .5, p.y + p.vy * .5); }
      const foes = sc.entities.filter(e => !e.dead && e.team === 'enemy' && e.tags?.has('a3_train_foe'));
      if (!T_.doorOpen && foes.length === 0) { T_.doorOpen = true; const bx = T_.cars[2].x1; for (let y = Y0 + 2; y <= Y0 + 3; y++) sc.map.set(bx, y, T.FLOOR3); bumpMap(sc.map); G.toast('The bullion car\'s front door swings open.'); G.sfx('ui_open'); hughSay('Door open. Bullion: present. Gold reserve: present. Prudence: presumably furious.', 1, 'door'); G.give({ gold: 800 }, 'bullion'); }
      if (T_.doorOpen && p && p.x > T_.cars[3].x0 * TILE + 60 && !T_.bossSpawned) { T_.bossSpawned = true; T_.boarding = false; spawnPrudence(sc); }
    }
    if (T_.matronPass >= 0) T_.matronPass += dt;
    // finale: reach the brake
    if (T_.finale) { const F = T_.finale; F.t -= dt; if (F.t <= 0 && !F.done) { F.done = true; F.late = true; finaleEnd(sc, false); } }
  },
  drawWorld(ctx, sc) {
    const T_ = sc.a3t; if (!T_ || sc.regionId !== TRAIN) return;
    for (const h of T_.hazards) {
      if (h.kind === 'bridge') { const v = sc.view(); if (h.t < 0) { text(ctx, 'LOW BRIDGE', clamp(v.x1 - 220, v.x0 + 100, v.x1), (Y0 - 1) * TILE, 22, RED, 'center', 'lucky'); continue; }
        ctx.save(); ctx.fillStyle = 'rgba(20,14,26,.55)'; ctx.fillRect(h.x - 40, (Y0 - 3) * TILE, 80, (CH + 6) * TILE); ctx.fillStyle = '#5a4a44'; ctx.fillRect(h.x - 46, (Y0 - 4) * TILE, 92, 24); ctx.fillRect(h.x - 46, (Y0 + CH + 3) * TILE, 92, 24); ctx.restore(); }
      if (h.kind === 'uncouple' && h.t < 0) { const c = h.car; ctx.save(); ctx.globalAlpha = .25 + .2 * Math.sin(sc.time * 18); ctx.fillStyle = RED; ctx.fillRect(c.x0 * TILE, Y0 * TILE, (c.x1 - c.x0 + 1) * TILE, CH * TILE); ctx.restore(); text(ctx, `UNCOUPLING ${Math.ceil(-h.t)}`, cx(c, .5), (Y0 - .6) * TILE, 18, RED, 'center', 'lucky'); }
      if (h.kind === 'water' && h.t < 0) { const c = h.car; ctx.save(); ctx.globalAlpha = .2; ctx.fillStyle = '#8ac8f0'; ctx.fillRect(c.x0 * TILE, Y0 * TILE, (c.x1 - c.x0 + 1) * TILE, CH * TILE); ctx.restore(); text(ctx, 'WATER TOWER', cx(c, .5), (Y0 - .6) * TILE, 16, '#8ac8f0', 'center', 'lucky'); }
      if (h.kind === 'brake' && h.t < 0) { const p = sc.player; if (p) text(ctx, 'SCREEEECH', p.x, p.y - 90, 16, GOLD, 'center', 'lucky'); }
    }
    if (T_.matronPass >= 0 && T_.matronPass < 6) drawMatronPass(ctx, sc, T_.matronPass);
    if (T_.dark > .01) { ctx.save(); ctx.setTransform(G.dpr || 1, 0, 0, G.dpr || 1, 0, 0); drawTunnel(ctx, sc, T_.dark); ctx.restore(); }
  },
  drawScreen(ctx, sc) {
    const T_ = sc.a3t; if (!T_ || sc.regionId !== TRAIN) return;
    if (T_.finale && !T_.finale.done) { const F = T_.finale; text(ctx, `BUFFER STOP AHEAD: ${Math.max(0, F.t).toFixed(1)}s`, G.w / 2, 120, 22, RED, 'center', 'lucky'); text(ctx, 'Run to the brake lever at the front of the engine!', G.w / 2, 146, 14, PAPER); }
    text(ctx, `${Math.round(T_.speed / 10)} MPH`, G.w - 70, G.h - 150, 14, BRASS);
  },
});

// ---------------------------------------------------------------- Tender Mortar
export function mortar(sc, tx, ty, owner) {
  const eng = sc.a3t.cars[sc.a3t.cars.length - 1]; const sx = cx(eng, .3), sy = MIDY - 60;
  const own = owner || { team: 'enemy', D: n => Math.round(n * 1.6), x: sx, y: sy };
  const L = new Lob({ owner: own, sx, sy, tx, ty, t: 1.2, h: 220, drawFn: (ctx) => { ellipse(ctx, 0, 0, 9, 9, '#3a2630', 2.5); ellipse(ctx, -2, -2, 4, 4, '#ff8a2a', 0); }, onLand: (s, x, y) => {
    G.fx('explosion', s, x, y, { r: 70 }); G.sfx('explosion', { vol: .5 }); s.shake(6, .25);
    s.hit({ owner: own, team: 'enemy', shape: 'circle', x, y, r: 70, dmg: 25, poise: 30, knock: 260, kind: 'fire', hitSet: new Set(), srcX: x, srcY: y, unparryable: true });
    s.add(new Hazard({ x, y, r: 46, life: 3, owner: own, dps: 10, style: 'fire', kind: 'fire' }));
  } });
  sc.decals.push({ x: tx, y: ty, life: 1.2, max: 1.2, fade: .05, draw: (ctx, d) => { const k = 1 - d.life / d.max; ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.ellipse(0, 0, 70, 56, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = .3; ctx.fillStyle = RED; ctx.beginPath(); ctx.ellipse(0, 0, 70 * k, 56 * k, 0, 0, TAU); ctx.fill(); } });
  sc.add(L);
}

// ---------------------------------------------------------------- finale
export function startFinale(sc) {
  const T_ = sc.a3t; if (T_.finale) return; const eng = T_.cars[T_.cars.length - 1];
  T_.finale = { t: 12, done: false }; T_.targetSpeed = 760;
  sc.add(new BrakeLever((eng.x1 - 1) * TILE - 10, MIDY));
  T_.events.push({ at: T_.t + 4, fn: s => lowBridge(s, 1.2) });
  for (let i = 0; i < 6; i++) T_.events.push({ at: T_.t + 1 + i * 1.6, fn: s => { const p = s.player; if (p) mortar(s, p.x + 120 + rand() * 120, MIDY + (rand() - .5) * 120); } });
}
function finaleEnd(sc, braked) {
  const T_ = sc.a3t; T_.finale.done = true; T_.targetSpeed = 0; T_.speed = braked ? 60 : 0; sc.shake(braked ? 10 : 24, 1);
  if (braked) { G.give({ gold: Math.round(2600 * .15) }, 'on_schedule'); G.toast('ON SCHEDULE! The Matron stops one polite inch from the buffer. (+15% gold)', 3600); }
  else G.toast('The Matron hits the buffer. Everyone is thrown clear into a coal hopper. Nobody is hurt. Everyone is filthy.', 3600);
  T_.finaleResult = braked ? 'braked' : 'late';
}
class BrakeLever extends Entity {
  constructor(x, y) { super({ x, y, r: 16, body: true, solid: false, mass: Infinity, autoMove: false, layer: 1, team: 'neutral' });
    this.interact = { label: 'PULL THE EMERGENCY BRAKE', range: 40, get hidden() { return !G.scene?.a3t?.finale || G.scene.a3t.finale.done; }, fn: (sc) => { if (!sc.a3t.finale.done) { G.sfx('hit_heavy'); finaleEnd(sc, true); hughSay('...I\'ll have the paperwork drawn up.', 1, 'brake'); } } }; }
  draw(ctx, sc) { rrect(ctx, -14, -14, 28, 14, 3, '#5a5a6a', 3); const a = sc.a3t?.finaleResult ? .9 : -.4; line(ctx, 0, -10, Math.sin(a) * 28, -10 - Math.cos(a) * 28, 5, RED); ellipse(ctx, Math.sin(a) * 28, -10 - Math.cos(a) * 28, 6, 6, RED, 2.5); if (sc.a3t?.finale && !sc.a3t.finale.done) text(ctx, 'BRAKE', 0, -56 + Math.sin(sc.time * 8) * 3, 14, GOLD, 'center', 'lucky'); }
}

// ---------------------------------------------------------------- the boss hand-off (smogport gate -> the train)
let Prudence = null; export function setPrudence(cls) { Prudence = cls; }
function spawnPrudence(sc) {
  const c = sc.a3t.cars[3]; const b = sc.spawnEnemy('iron_matron', cx(c, .6), MIDY, {});
  if (b) sc.boss = b;
}
const origBoss = R.bosses.iron_matron;
R.bosses.iron_matron = (scene, x, y, opts = {}) => {
  if (scene.regionId === TRAIN && Prudence) return new Prudence(scene, x, y, { ...opts, age: 3 });
  if (scene.regionId === REGION && isA3() && Prudence) return new GateStub(scene, x, y);
  return origBoss(scene, x, y, opts);
};
class GateStub extends Entity {
  constructor(scene, x, y) { super({ x, y, r: 1, body: false, solid: false, autoMove: false, team: 'neutral', shadow: false }); this.hp = 1; this.maxHp = 1; this.untargetable = true; this.name = 'The Iron Matron'; this.t = 0; }
  update(dt, sc) {
    if (this.t++ > 0) return;
    sealArena(sc, false); if (sc.boss === this) sc.boss = null; sc.flags.arenaBoss = null; this.dead = true;
    const p = sc.player, gate = sc.anchors.boss_gate;
    if (!G.flag('a3_gate_open') && !G.flag('boss_iron_matron')) {
      if (p && gate) { p.x = gate.x; p.y = gate.y + 30; }
      R.screens.dialogue?.open({ speaker: 'fingers', lines: [{ who: 'hugh', mood: 'thinking', text: 'Iron doors. Very thick. Very rude.' }, { who: 'fingers', text: 'Not yet, tin man. We need to know what she\'s carrying first. (Finish "Signal Failure".)' }] });
      return;
    }
    R.screens.dialogue?.open({ speaker: 'prudence', lines: [
      { who: 'narr', text: 'Fingers lights twelve sticks. The roundhouse doors stop being doors.' },
      { who: 'prudence', text: 'Do you know what she weighs, machine? Two hundred tons of compounded interest.' },
      { who: 'hugh', mood: 'happy', text: 'I\'d love to discuss this calmly. Is there a supervisor I could speak to?' },
      { who: 'prudence', text: 'I am the supervisor. She is the supervisor. Everything here is supervision.' },
      { who: 'hugh', mood: 'smug', text: 'Then I\'m afraid I\'ll have to escalate.' },
      { who: 'narr', text: 'The Matron smashes out through the far wall. Hugh, who had politely grabbed the caboose rail to ask a question, goes with her.' },
    ] }).then(() => board('boss'));
  }
  draw() { }
}
// re-boarding: a handcar at Signal Junction while a train job is pending
class Handcar extends Entity {
  constructor(x, y) { super({ x, y, r: 18, body: true, solid: false, mass: Infinity, autoMove: false, layer: 1, team: 'neutral' });
    this.interact = { get label() { return 'Board the Gold Standard Express'; }, range: 34, get hidden() { return !(R.storyApi?.isActive?.('ind_signal') && R.storyApi.curStep(R.missions.ind_signal)?.target === 'a3_signal_done'); }, fn: () => board('signal') }; }
  draw(ctx) { if (this.interact.hidden) return; rrect(ctx, -24, -20, 48, 16, 3, '#6a5a4a', 3); ellipse(ctx, -14, -4, 6, 6, '#3a3a44', 2.5); ellipse(ctx, 14, -4, 6, 6, '#3a3a44', 2.5); line(ctx, -10, -30, 10, -22, 4); }
}
onA3('region:entered', ({ scene }) => { if (scene?.regionId === REGION) { const a = scene.anchors.a3_signal; if (a) scene.add(new Handcar(a.x + 90, a.y + 40)); } });

// ---------------------------------------------------------------- drawing
class TrainPainter extends Entity {
  constructor(sc) { super({ x: 0, y: 0, r: 1, body: false, solid: false, autoMove: false, layer: 0, team: 'neutral', shadow: false }); this.untargetable = true; }
  draw() { }
}
const SLEEPER = 44;
R.systems.push({
  id: 'a3_train_ground',
  drawGround(ctx, sc) {
    const T_ = sc.a3t; if (!T_ || sc.regionId !== TRAIN) return;
    const v = sc.view(), s = T_.scroll, t = sc.time;
    // countryside rushing past
    ctx.fillStyle = '#4a4a3a'; ctx.fillRect(v.x0, v.y0, v.x1 - v.x0, v.y1 - v.y0);
    const band = (y0, y1, col) => { ctx.fillStyle = col; ctx.fillRect(v.x0, y0, v.x1 - v.x0, y1 - y0); };
    band((Y0 - 1) * TILE, (Y0 + CH + 1) * TILE, '#5a5048');
    band((Y0 - 6) * TILE, (Y0 - 3) * TILE, '#55504a');
    // sleepers + rails, main line and the parallel track
    for (const [ya, yb] of [[(Y0 - .5) * TILE, (Y0 + CH + .5) * TILE], [(Y0 - 5.7) * TILE, (Y0 - 3.3) * TILE]]) {
      ctx.fillStyle = '#5a3a22'; for (let x = Math.floor((v.x0 + s) / SLEEPER) * SLEEPER - s; x < v.x1; x += SLEEPER) ctx.fillRect(x, ya, 14, yb - ya);
      ctx.fillStyle = '#9aa4b0'; ctx.fillRect(v.x0, ya + (yb - ya) * .22, v.x1 - v.x0, 5); ctx.fillRect(v.x0, ya + (yb - ya) * .74, v.x1 - v.x0, 5);
    }
    // speed streaks + telegraph poles
    if (T_.speed > 50) { ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 3; for (let i = 0; i < 18; i++) { const y = v.y0 + ((i * 97) % (v.y1 - v.y0)), x = v.x1 - ((s * 1.3 + i * 211) % (v.x1 - v.x0 + 400)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120, y); ctx.stroke(); } }
    for (let x = Math.floor((v.x0 + s * .9) / 420) * 420 - s * .9; x < v.x1; x += 420) { line(ctx, x, (Y0 - 2) * TILE, x, (Y0 - 2) * TILE - 6, 6, '#3a2a1a'); ellipse(ctx, x, (Y0 - 2) * TILE, 6, 4, '#3a2a1a', 2); line(ctx, x, (Y0 + CH + 2) * TILE, x, (Y0 + CH + 2) * TILE - 6, 6, '#3a2a1a'); }
    // coupling plates
    for (let i = 0; i < T_.cars.length - 1; i++) { const a = T_.cars[i]; if (a.gone) continue; const gx = (a.x1 + 1) * TILE; rrect(ctx, gx - 8, (Y0 + 2) * TILE + 4, TILE + 16, 2 * TILE - 8, 3, '#6a5a4a', 3); line(ctx, gx - 4, (Y0 + 3) * TILE, gx + TILE + 4, (Y0 + 3) * TILE, 4, '#3a3440'); }
    // cars
    for (const c of T_.cars) {
      let ox = 0; if (c.gone) { ox = -c.goneT * c.goneT * 260; if (c.goneT > 4) continue; }
      drawCar(ctx, sc, c, ox, t);
    }
  },
});
function drawCar(ctx, sc, c, ox, t) {
  const x0 = c.x0 * TILE + ox, x1 = (c.x1 + 1) * TILE + ox, y0 = Y0 * TILE, y1 = (Y0 + CH) * TILE, w = x1 - x0, h = y1 - y0;
  // bogies
  for (const k of [.15, .85]) { rrect(ctx, x0 + w * k - 30, y0 - 10, 60, 14, 4, '#2a2630', 2.5); rrect(ctx, x0 + w * k - 30, y1 - 4, 60, 14, 4, '#2a2630', 2.5); }
  const deck = { caboose: '#8a3a2a', flat: '#9a6a3a', coal: '#3a3440', box: '#5a6270', payroll: '#4a5262', passenger: '#6a2a3a', tender: '#3a3440', engine: '#2e3440' }[c.type];
  rrect(ctx, x0, y0, w, h, 6, deck, 4);
  if (c.type === 'flat' || c.type === 'caboose' || c.type === 'passenger') { ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2; for (let y = y0 + 20; y < y1; y += 20) { ctx.beginPath(); ctx.moveTo(x0 + 4, y); ctx.lineTo(x1 - 4, y); ctx.stroke(); } }
  if (c.type === 'coal') { for (let i = 0; i < 26; i++) ellipse(ctx, x0 + 20 + ((i * 53) % (w - 40)), y0 + 20 + ((i * 37) % (h - 40)), 9, 6, '#2a2630', 1.5); }
  if (c.type === 'box' || c.type === 'payroll') { ctx.fillStyle = '#3e4652'; ctx.fillRect(x0, y0, w, TILE); ctx.fillRect(x0, y1 - TILE, w, TILE); ctx.fillRect(x0, y0, TILE, TILE * 2); ctx.fillRect(x0, y1 - TILE * 2, TILE, TILE * 2); ctx.fillRect(x1 - TILE, y0, TILE, TILE * 2); ctx.fillRect(x1 - TILE, y1 - TILE * 2, TILE, TILE * 2);
    ctx.fillStyle = '#c8d0dc'; for (let x = x0 + 10; x < x1; x += 24) { ctx.fillRect(x, y0 + 6, 3, 3); ctx.fillRect(x, y1 - 9, 3, 3); }
    if (c.type === 'payroll') text(ctx, 'GALL CONSOLIDATED', (x0 + x1) / 2, y0 + 20, 12, GOLD);
    const T_ = sc.a3t; if (T_.mode === 'boss' && c.i === 2 && !T_.doorOpen) { ctx.fillStyle = '#2a2e38'; ctx.fillRect(x1 - TILE, y0 + 2 * TILE, TILE, 2 * TILE); text(ctx, 'LOCKED', x1 - TILE / 2, y0 + 3 * TILE, 9, RED); } }
  if (c.type === 'passenger') { ctx.fillStyle = '#8a3a4a'; ctx.fillRect(x0, y0, w, 10); ctx.fillRect(x0, y1 - 10, w, 10); text(ctx, 'FIRST CLASS (SHAREHOLDERS ONLY)', (x0 + x1) / 2, y0 + 26, 11, GOLD); }
  if (c.type === 'tender') text(ctx, 'COAL', (x0 + x1) / 2, y0 + 22, 12, PAPER);
  if (c.type === 'engine') {
    rrect(ctx, x0 + 10, y0 + 2, w - 3 * TILE, TILE - 4, 14, '#4a5262', 3); rrect(ctx, x0 + 10, y1 - TILE + 2, w - 3 * TILE, TILE - 4, 14, '#4a5262', 3);
    ctx.fillStyle = '#c8304a'; ctx.fillRect(x0 + 10, y0 + TILE - 8, w - 3 * TILE, 4); ctx.fillRect(x0 + 10, y1 - TILE + 4, w - 3 * TILE, 4);
    rrect(ctx, x1 - 3 * TILE, y0, 3 * TILE, h, 8, '#2a2630', 4); // cab
    ellipse(ctx, x1 - 1.5 * TILE, y0 + h / 2, 22, 22, '#3a3440', 3); // dome
    rrect(ctx, x1 - 2.4 * TILE, y0 + h * .3, 26, h * .4, 4, '#ffb040', 2); // firebox glow
    ellipse(ctx, x1 + 30, y0 + h / 2, 26, h / 2 - 8, '#2a2630', 4); // cowcatcher-ish nose
    if (Math.random() < .6) steamPuff(sc, x1 - 1.5 * TILE + ox, y0 + h / 2, 1, 10, 80, 'rgba(40,36,46,.55)', 18);
  }
  if (c.type === 'caboose') { rrect(ctx, x0 + 4, y0 + 30, 2 * TILE, h - 60, 6, '#a04a3a', 3); }
}
function drawMatronPass(ctx, sc, t) {
  const v = sc.view(), x = lerp(v.x0 - 900, v.x1 + 300, t / 6), y = (Y0 - 4.5) * TILE;
  for (let i = 0; i < 3; i++) rrect(ctx, x - 300 - i * 300, y - 50, 280, 100, 8, i ? '#4a5262' : '#3a3440', 4);
  rrect(ctx, x - 20, y - 60, 340, 120, 20, '#2e3440', 5); ctx.fillStyle = '#c8304a'; ctx.fillRect(x - 20, y - 10, 340, 10);
  ellipse(ctx, x + 330, y, 40, 60, '#4a5262', 4); text(ctx, 'THE IRON MATRON', x + 150, y - 30, 16, GOLD, 'center', 'lucky');
  steamPuff(sc, x + 200, y, 2, 20, 100, 'rgba(40,36,46,.6)', 22);
}
function drawTunnel(ctx, sc, k) {
  const W = G.w, H = G.h; const cv = drawTunnel.cv || (drawTunnel.cv = document.createElement('canvas')); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = `rgba(4,3,8,${k})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r) => { const gr = g.createRadialGradient(x, y, r * .1, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const z = sc.cam.zoom || 1, p = sc.player; if (p) { const q = sc.worldToScreen(p.x, p.y - 20); hole(q.x, q.y, 70 * z); }
  for (const e of sc.entities) { if (e.dead) continue; if (e.speed && e.owner && e.px != null) { const q = sc.worldToScreen(e.x, e.y); hole(q.x, q.y, 60 * z); } else if (e.style === 'fire' || e.tags?.has('a3_furnace')) { const q = sc.worldToScreen(e.x, e.y); hole(q.x, q.y, 90 * z); } }
  g.globalCompositeOperation = 'source-over'; ctx.drawImage(cv, 0, 0, W, H);
}
