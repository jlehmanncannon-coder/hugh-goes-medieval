// Interactive world props: ley-line outlet (checkpoint), exit (world map), boss gate, chests,
// resource nodes (gathering), the soulslike "lost wallet", and cracked walls (secret shortcuts).
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { INK, shade, rgba, ol, blob, ell, poly, line, shadowEll, sprite } from './util.js';
import { Prop, Breakable, blockTiles, unblockTiles, reg, eraOf, tileOf } from './propbase.js';
import { glow } from './props_era.js';

const say = (text) => { if (R.bark) { try { R.bark(text, { who: 'hugh' }); return; } catch (e) { } } G.toast(text); };
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------------- outlet (checkpoint) ----------------
const REST_LINES = [
  ['Ahh. Ley energy. Tastes like thunder and moss.', 'Plugging into the earth\'s ancient socket. Please do not unplug Hugh.', 'Battery at 100%. Ethics at… let\'s not check.'],
  ['Recharging. The druids called it holy. I call it 240 volts of vibes.', 'Ley line located. Firmware feels feudal-er already.'],
  ['This socket is gilded. Very Renaissance. Still charges.', 'Resting. A patron would call this a "sabbatical".'],
  ['Coal-fired electrons. Gritty, but they count.', 'Plugging in. The socket looks surprised to see me. Same.'],
  ['Standard wall outlet. After centuries of runes, this feels luxurious.', 'Charging. Please enjoy this complimentary hum.'],
  ['Fast-charge pylon engaged. Space-grade naps.', 'Topping off. Mission control says I look rested.'],
  ['Plasma tap. My battery has never felt so galactic.', 'Recharging on an alien world. Still no USB standard. Typical.'],
];
function outletSprite(era) {
  return sprite('outlet:' + Math.min(era, 6), 90, 120, 45, 100, (g, rng) => {
    shadowEll(g, 0, 3, 26, 8);
    if (era <= 1) { // rune standing stone with a glowing socket
      blob(g, 0, -34, 22, 36, rng, .08, 10); ol(g, '#8a8a90', 3);
      g.fillStyle = '#a0a0a8'; blob(g, -7, -46, 9, 16, rng, .15, 8); g.fill();
      g.fillStyle = '#5a8030'; blob(g, 6, -4, 14, 5, rng, .2, 7); g.fill();
      g.beginPath(); g.arc(0, -40, 12, 0, 7); ol(g, '#1a3a3a', 2.5);
      g.fillStyle = '#7affea'; g.fillRect(-6, -46, 3, 9); g.fillRect(3, -46, 3, 9); g.beginPath(); g.arc(0, -33, 2.4, 0, 7); g.fill();
      g.strokeStyle = '#7affea'; g.lineWidth = 2; for (const [a, b] of [[-14, -60], [14, -58]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(a * .7, b + 8); g.lineTo(a * 1.1, b + 14); g.stroke(); }
    } else if (era === 2) { // brass socket on a carved post
      g.beginPath(); g.rect(-10, -50, 20, 50); ol(g, '#8a5a34', 3); g.beginPath(); g.roundRect(-20, -78, 40, 34, 8); ol(g, '#d8a040', 3);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.beginPath(); g.arc(-14 + Math.cos(a) * 9, -70 + Math.sin(a) * 9, 3, 0, 7); ol(g, '#c09030', 1.5); }
      g.beginPath(); g.arc(4, -61, 11, 0, 7); ol(g, '#2a2020', 2.5); g.fillStyle = '#7affea'; g.fillRect(-1, -66, 3, 7); g.fillRect(7, -66, 3, 7);
    } else if (era === 3) { // cast-iron pillar with a huge, alarmed-looking socket
      g.beginPath(); g.roundRect(-18, -86, 36, 86, [12, 12, 2, 2]); ol(g, '#3a3440', 3); g.fillStyle = '#e0364c'; g.fillRect(-18, -60, 36, 6);
      g.beginPath(); g.roundRect(-13, -50, 26, 34, 5); ol(g, '#e8e0d0', 2.5); g.fillStyle = INK; g.fillRect(-7, -44, 4, 10); g.fillRect(3, -44, 4, 10); g.beginPath(); g.arc(0, -26, 3, 0, Math.PI, true); g.fill();
      g.fillStyle = '#ffc53d'; poly(g, [[-2, -82], [4, -74], [0, -74], [3, -66], [-4, -76], [0, -76]]); g.fill();
    } else if (era === 4) { // the humble wall outlet, on a concrete post, looking shocked
      g.beginPath(); g.rect(-20, -84, 40, 84); ol(g, '#b8b4ac', 3); g.beginPath(); g.roundRect(-14, -74, 28, 44, 5); ol(g, '#fff4dc', 2.5);
      g.fillStyle = INK; g.beginPath(); g.roundRect(-8, -66, 4, 11, 2); g.roundRect(4, -66, 4, 11, 2); g.fill(); g.beginPath(); g.ellipse(0, -44, 3.5, 4.5, 0, 0, 7); g.fill();
      g.fillStyle = '#e0364c'; g.font = '900 7px Nunito'; g.textAlign = 'center'; g.fillText('HUGH ONLY', 0, -16);
    } else if (era === 5) { // fast-charge pylon
      g.beginPath(); g.roundRect(-16, -96, 32, 96, 10); ol(g, '#e8ecf0', 3); g.fillStyle = '#2ec4b6'; g.fillRect(-16, -30, 32, 8);
      g.beginPath(); g.roundRect(-10, -84, 20, 26, 5); ol(g, '#1a2430', 2.5); g.fillStyle = '#7affea'; g.fillRect(-6, -78, 12, 3); g.fillRect(-6, -72, 8, 3);
      g.beginPath(); g.moveTo(16, -50); g.quadraticCurveTo(34, -40, 26, -10); g.lineWidth = 5; g.strokeStyle = INK; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = '#3a3e4a'; g.stroke();
    } else { // plasma tap spire
      poly(g, [[-18, 0], [-8, -100], [8, -100], [18, 0]]); ol(g, '#3a3e50', 3); g.beginPath(); g.arc(0, -104, 13, 0, 7); ol(g, '#c05aff', 3);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-3, -107, 4, 0, 7); g.fill(); g.strokeStyle = '#6af0ff'; g.lineWidth = 2; for (let y = -84; y < -10; y += 14) { g.beginPath(); g.moveTo(-10, y); g.lineTo(10, y + 4); g.stroke(); }
    }
  });
}
export const outletKey = (region, id = 'outlet') => `outlet:${region}:${id}`;
reg('outlet', (scene, x, y, o = {}) => {
  const era = eraOf(scene), id = o.id || 'outlet', key = outletKey(scene.regionId, id);
  const e = new Prop({ x, y, r: 16, kind: 'outlet', spr: outletSprite(era), outletId: id, label: o.label, body: true, mass: Infinity });
  e.tags.add('outlet'); e.discovered = !!G.flag(key);
  const glowY = era <= 1 ? -40 : era === 2 ? -61 : era === 3 ? -34 : era === 4 ? -52 : era === 5 ? -72 : -104;
  e.update = function (dt, sc) {
    const p = sc.player; if (!p || this.discovered) return;
    if (Math.hypot(p.x - this.x, p.y - this.y) < 110) { this.discovered = true; G.flag(key, true); G.toast('Ley-line outlet discovered! Fast travel unlocked.'); G.sfx('levelup'); bus.emit('poi:discovered', { id: key, scene: sc }); G.fx('sparks', sc, this.x, this.y + glowY, { n: 14, color: '#7affea' }); }
  };
  e.drawLive = function (ctx, sc) {
    const t = sc.time, pulse = .35 + Math.sin(t * 3) * .12;
    if (era <= 1) { // ley lines along the ground
      ctx.strokeStyle = rgba('#7affea', .25 + Math.sin(t * 2) * .1); ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 6 + 2); ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 22 + 2); ctx.stroke(); }
    }
    glow(ctx, 0, glowY, 70, era >= 6 ? '#c05aff' : '#7affea', this.discovered ? pulse : pulse * .5);
    if (!this.discovered) { ctx.globalAlpha = .5 + Math.sin(t * 5) * .4; ctx.fillStyle = '#ffc53d'; ctx.font = "900 18px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.fillText('?', 0, glowY - 34); ctx.globalAlpha = 1; }
  };
  e.interact = {
    label: 'Plug in & rest', range: 30,
    fn(sc, p) {
      if (!e.discovered) { e.discovered = true; G.flag(key, true); bus.emit('poi:discovered', { id: key, scene: sc }); }
      if (sc.boss && !sc.boss.dead) { G.toast('Cannot rest: something large is actively trying to delete you.'); return; }
      say(pick(REST_LINES[Math.min(era, 6)]));
      G.sfx('heal'); G.fx('heal', sc, p.x, p.y); G.fx('sparks', sc, e.x, e.y + glowY, { n: 20, color: '#7affea' });
      if (p.hp != null && p.maxHp) p.hp = p.maxHp;
      sc.flags.resting = true;
      setTimeout(() => { if (G.scene === sc) G.restAtCheckpoint(sc, e.x, e.y); }, 550);
    },
  };
  return e;
});

// ---------------- exit (world map) ----------------
reg('exit', (scene, x, y, o = {}) => {
  const era = eraOf(scene), space = scene.regionId === 'starmap' || scene.regionId.startsWith('planet_');
  const kind = space ? 'pad' : era <= 2 ? 'cart' : era === 3 ? 'coach' : era === 4 ? 'busstop' : 'pad';
  const e = new Prop({ x, y, r: 18, kind: 'exit', spr: sprite('exit:' + kind, 120, 120, 60, 96, (g) => {
    shadowEll(g, 0, 3, 34, 8);
    if (kind === 'cart') { for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 22, -12, 12, 0, 7); ol(g, '#7a5a34', 3); line(g, s * 22 - 8, -12, s * 22 + 8, -12, INK, 2); line(g, s * 22, -20, s * 22, -4, INK, 2); } g.beginPath(); g.rect(-34, -40, 68, 24); ol(g, '#a0703e', 3); line(g, 34, -24, 52, -10, '#7a5a34', 4); g.beginPath(); g.rect(-12, -76, 6, 38); ol(g, '#7a5a34', 2.5); poly(g, [[-30, -78], [22, -78], [30, -70], [22, -62], [-30, -62]]); ol(g, '#e8d8b0', 2.5); g.fillStyle = INK; g.font = '900 9px Nunito'; g.textAlign = 'center'; g.fillText('MAP & LAIR', -2, -67); }
    else if (kind === 'coach') { g.beginPath(); g.roundRect(-38, -56, 76, 44, 10); ol(g, '#2a3a5a', 3); g.beginPath(); g.rect(-28, -48, 22, 16); ol(g, '#ffd870', 2); g.beginPath(); g.rect(6, -48, 22, 16); ol(g, '#ffd870', 2); for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 26, -10, 10, 0, 7); ol(g, '#3a3440', 3); } g.fillStyle = '#ffc53d'; g.font = '900 8px Nunito'; g.textAlign = 'center'; g.fillText('DEPARTURES', 0, -60); }
    else if (kind === 'busstop') { g.beginPath(); g.rect(-34, -70, 6, 70); ol(g, '#5a5e68', 2.5); g.beginPath(); g.rect(-36, -74, 72, 8); ol(g, '#3a6ac0', 2.5); g.beginPath(); g.rect(28, -70, 6, 70); ol(g, '#5a5e68', 2.5); g.beginPath(); g.rect(-24, -24, 48, 6); ol(g, '#8a5a34', 2); g.beginPath(); g.arc(-31, -86, 10, 0, 7); ol(g, '#ffc53d', 2.5); g.fillStyle = INK; g.font = '900 9px Nunito'; g.textAlign = 'center'; g.fillText('M', -31, -83); }
    else { g.beginPath(); g.ellipse(0, -6, 40, 14, 0, 0, 7); ol(g, '#5a6070', 3); g.beginPath(); g.ellipse(0, -10, 32, 10, 0, 0, 7); ol(g, '#3a3e50', 2.5); g.strokeStyle = '#6af0ff'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -10, 24, 7, 0, 0, 7); g.stroke(); }
  }) });
  if (kind === 'pad') e.drawLive = function (ctx, sc) { const t = sc.time; for (let i = 0; i < 3; i++) { const k = (t * .6 + i / 3) % 1; ctx.strokeStyle = rgba('#6af0ff', (1 - k) * .7); ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, -10 - k * 60, 24 - k * 6, 7 - k * 2, 0, 0, 7); ctx.stroke(); } glow(ctx, 0, -20, 60, '#6af0ff', .25); };
  e.body = true; e.mass = Infinity;
  e.interact = { label: space ? 'Star chart' : 'World map', range: 34, fn(sc) { const s = space ? (R.screens.starmap || R.screens.worldmap) : R.screens.worldmap; if (s) s.open({ from: sc.regionId }); else sc.travel('lair'); } };
  e.tags.add('exit'); return e;
});

// ---------------- boss gate ----------------
const GATE_LINES = {
  gristlemaw: 'A sign: "DRAGON. NO REFUNDS." I appreciate the clear terms of service.',
  baron_bastion: 'The Baron is home. His siege tower is parked inside. Indoors. Bold.',
  maestro_volo: 'Sign: "TEST FLIGHT IN PROGRESS. STAND CLEAR." Standing unclear in 3… 2…',
  iron_matron: 'A roundhouse. Something inside is idling at a volume I can only call "angry".',
  general_tantrum: 'I hear treads, shouting, and a man insisting this is HIS parade ground.',
  rival_rocket: 'Launch pad occupied by a mech with a tycoon\'s ego. Initiating polite hostilities.',
  swarm_overmind: 'The Overmind. It flung me back a thousand years. I brought a thank-you note.',
};
reg('boss_gate', (scene, x, y, o = {}) => {
  const e = new Prop({ x, y, r: 44, kind: 'boss_gate', bossId: o.bossId, body: true, mass: Infinity, solid: false });
  e.tags.add('boss_gate');
  const open = () => !e.bossId || G.flag('boss_' + e.bossId);
  e.isOpen = open();
  if (e.isOpen) e.body = false;
  e.update = function (dt, sc) { const o2 = open(); if (o2 !== this.isOpen) { this.isOpen = o2; this.body = !o2; } };
  e.draw = function (ctx, sc) {
    const t = sc.time, w = (o.gapW || 3) * 40;
    if (this.isOpen) { ctx.globalAlpha = .35; ctx.fillStyle = '#ffc53d'; ctx.font = "900 12px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.fillText('ARENA', 0, -60); ctx.globalAlpha = 1; return; }
    // the suspiciously dramatic curtain of fog
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 14; i++) { const k = i / 13 - .5, ph = t * 1.6 + i * 1.3; const hh = 90 + Math.sin(ph) * 14; const gr = ctx.createLinearGradient(0, -hh, 0, 0); gr.addColorStop(0, 'rgba(200,60,255,0)'); gr.addColorStop(.6, 'rgba(200,70,255,.22)'); gr.addColorStop(1, 'rgba(255,120,200,.35)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(k * w + Math.sin(ph * .7) * 6, -hh / 2, 16, hh / 2, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    for (let i = 0; i < 6; i++) { const a = t * 2 + i; ctx.fillStyle = 'rgba(255,220,255,.7)'; ctx.beginPath(); ctx.arc(Math.sin(a * 1.3) * w * .45, -20 - ((t * 30 + i * 17) % 80), 1.8, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ffc53d'; ctx.font = "900 13px 'Luckiest Guy', Nunito"; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText('☠ BOSS ☠', 0, -104 + Math.sin(t * 2) * 3); ctx.fillText('☠ BOSS ☠', 0, -104 + Math.sin(t * 2) * 3);
  };
  e.interact = { label: 'Step through the fog', range: 40, get hidden() { return e.isOpen; }, fn(sc, p) { enterArena(sc, p, e); } };
  return e;
});
export function enterArena(sc, p, gate) {
  const A = sc.world?.arena; const bossId = gate.bossId;
  if (!A || !bossId) return;
  if (bossId.startsWith('nest_')) return enterNest(sc, p, gate, A);
  if (!R.bosses[bossId] && !R.enemies[bossId]) { G.toast(`${bossId.replace(/_/g, ' ')} is running late (boss not loaded). The fog stays polite.`); return; }
  if (sc.flags.arenaSealed) return;
  say(GATE_LINES[bossId] || 'Entering the arena. Stretching my servos.');
  p.x = A.inside.x; p.y = A.inside.y; p.vx = p.vy = 0; sc.cam.x = p.x; sc.cam.y = p.y;
  sealArena(sc, true);
  G.sfx('boss_intro');
  const b = sc.spawnEnemy(bossId, A.center.x, A.center.y - 80, { arena: A });
  if (b && !sc.boss) sc.boss = b;
  sc.flags.arenaBoss = bossId;
}
export function sealArena(sc, on) {
  const A = sc.world?.arena; if (!A) return;
  const m = sc.map;
  for (const [tx, ty, orig] of A.gap) { m.set(tx, ty, on ? 1 /* WALL */ : orig); }
  m.chunks.clear(); m.version = (m.version || 0) + 1;
  sc.flags.arenaSealed = on;
  if (on) G.fx('dust', sc, A.gapX, A.gapY, { n: 20 });
}
// Planet "nests": a sealed arena wave fight instead of a named boss. Clearing it sets flag boss_nest_<planet>.
function enterNest(sc, p, gate, A) {
  if (sc.flags.arenaSealed) return;
  say(pick(['A Swarm nest. It smells like a gym bag full of ambition.', 'Brood nest detected. Initiating pest control, politely.', 'The Swarm built a nursery. I am the very strict babysitter.']));
  p.x = A.inside.x; p.y = A.inside.y; p.vx = p.vy = 0; sc.cam.x = p.x; sc.cam.y = p.y;
  sealArena(sc, true); G.sfx('boss_intro');
  const before = new Set(sc.entities.concat(sc.toAdd));
  const waves = [[2, 0], [3, 120]]; // [difficulty, delay frames]
  const spawnWave = (d) => { if (R.enemyApi?.spawnCamp) R.enemyApi.spawnCamp(sc, A.center.x, A.center.y - 40, 6, d); else for (let i = 0; i < 4; i++) sc.spawnEnemy(R.enemies.swarm_warrior ? 'swarm_warrior' : 'swarm_drone', A.center.x + (Math.random() - .5) * 200, A.center.y + (Math.random() - .5) * 200); if (R.enemies.swarm_brood) sc.spawnEnemy('swarm_brood', A.center.x, A.center.y - 120); };
  spawnWave(waves[0][0]);
  sc.flags.nest = { id: gate.bossId, wave: 1, t: 0, before };
}
R.systems.push({ id: 'world_nest', update(dt, sc) {
  const n = sc.flags?.nest; if (!n) return; n.t += dt; if (n.t < 1.5) return;
  const A = sc.world.arena; const alive = sc.entities.concat(sc.toAdd).filter(e => !e.dead && e.team === 'enemy' && !n.before.has(e) && Math.hypot(e.x - A.center.x, e.y - A.center.y) < (A.r + 3) * 40);
  if (alive.length) return;
  if (n.wave === 1) { n.wave = 2; n.t = 0; G.toast('Second wave! The nest is calling its cousins.'); if (R.enemyApi?.spawnCamp) R.enemyApi.spawnCamp(sc, A.center.x, A.center.y - 40, 6, 3); else if (R.enemies.swarm_warrior) for (let i = 0; i < 5; i++) sc.spawnEnemy('swarm_warrior', A.center.x + (Math.random() - .5) * 220, A.center.y + (Math.random() - .5) * 200); return; }
  sc.flags.nest = null; G.flag('boss_' + n.id, true); sealArena(sc, false);
  const planet = n.id.slice(5); G.give({ xenite: 6, gold: 400 }, 'nest'); G.sfx('victory');
  G.toast(`Nest cleared! ${planet[0].toUpperCase() + planet.slice(1)} is open for colonization. +6 xenite`);
  bus.emit('world:nest_cleared', { planet, scene: sc });
} });
bus.on('boss:defeated', ({ scene }) => { const sc = scene || G.scene; if (sc?.flags?.arenaSealed) { sealArena(sc, false); setTimeout(() => G.toast('The arena unseals. Polite applause from nobody.'), 1200); } });

// ---------------- chests ----------------
function chestSprite(open, hidden, era) {
  return sprite(`chest:${open}:${hidden}:${era}`, 70, 70, 35, 54, (g) => {
    shadowEll(g, 0, 2, 22, 6);
    const wood = era >= 4 ? '#5a6070' : '#8a5a30', trim = hidden ? '#c05aff' : '#ffc53d';
    g.beginPath(); g.rect(-20, -22, 40, 22); ol(g, wood, 3);
    g.fillStyle = trim; g.fillRect(-20, -14, 40, 4); g.fillRect(-14, -22, 4, 22); g.fillRect(10, -22, 4, 22);
    if (open) { poly(g, [[-20, -22], [20, -22], [16, -40], [-16, -40]]); ol(g, shade(wood, .15), 3); g.fillStyle = '#2a1a10'; g.fillRect(-17, -24, 34, 4); }
    else { g.beginPath(); g.moveTo(-20, -22); g.quadraticCurveTo(0, -38, 20, -22); g.closePath(); ol(g, shade(wood, .1), 3); g.beginPath(); g.rect(-4, -26, 8, 8); ol(g, trim, 2); }
  });
}
reg('chest', (scene, x, y, o = {}) => {
  const era = eraOf(scene), key = `chest:${scene.regionId}:${o.id ?? (Math.round(x) + '_' + Math.round(y))}`;
  const hidden = !!o.hidden, gold = o.gold ?? Math.round((hidden ? 120 : 35) * (1 + era * .9) * (.8 + Math.random() * .4));
  const e = new Prop({ x, y, r: 14, kind: 'chest', opened: !!G.flag(key) });
  blockTiles(scene.map, tileOf(x), tileOf(y));
  e.draw = function (ctx, sc) { ctx.drawImage((this.s = chestSprite(this.opened, hidden, era >= 4 ? 4 : 0)).c, -35, -54, 70, 70); if (!this.opened) glow(ctx, 0, -18, 44, hidden ? '#c05aff' : '#ffc53d', .18 + Math.sin(sc.time * 3) * .06); };
  e.interact = { label: 'Open chest', range: 28, get hidden() { return e.opened; }, fn(sc, p) {
    e.opened = true; G.flag(key, true);
    const bundle = { gold, ...(o.bundle || {}) }; G.give(bundle, 'chest');
    G.sfx('coin'); G.fx('coins', sc, e.x, e.y - 20, { n: 16 }); sc.floatText(e.x, e.y - 50, `+${gold}g`, '#ffc53d', 22, 1.6);
    if (hidden) G.toast(pick(['Secret stash found! Finders keepers is a legally binding medieval statute.', 'A hidden chest! I will log this as "found property". In my favour.', 'Hidden loot. Someone hid this from the tax man. I am, technically, the tax man now.']));
    bus.emit('poi:discovered', { id: key, scene: sc });
  } };
  return e;
});

// ---------------- resource nodes ----------------
const NODE = {
  timber: { label: 'Chop timber', verb: 'Chopping', col: '#a0703a', sfx: 'hit' },
  iron: { label: 'Mine iron', verb: 'Mining', col: '#9aa4b0', sfx: 'hit_heavy' },
  saltpeter: { label: 'Scrape saltpeter', verb: 'Scraping', col: '#f0eadc', sfx: 'hit' },
  coal: { label: 'Shovel coal', verb: 'Shovelling', col: '#3a3440', sfx: 'hit' },
  oil: { label: 'Siphon oil', verb: 'Siphoning', col: '#1a1a24', sfx: 'pickup' },
  silicon: { label: 'Harvest silicon', verb: 'Harvesting', col: '#7ad0e0', sfx: 'hit' },
  xenite: { label: 'Extract xenite', verb: 'Extracting', col: '#c05aff', sfx: 'hit' },
};
function nodeSprite(res, depleted) {
  return sprite(`node:${res}:${depleted}`, 120, 160, 60, 140, (g, rng) => {
    shadowEll(g, 0, 2, 26, 8);
    if (res === 'timber') {
      if (depleted) { g.beginPath(); g.moveTo(-14, 0); g.lineTo(-12, -16); g.lineTo(12, -16); g.lineTo(15, 0); g.closePath(); ol(g, '#7a4e2c', 3); ell(g, 0, -16, 12, 5); ol(g, '#e0b880', 2.5); return; }
      g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-8, -30, -8, -60); g.lineTo(8, -60); g.quadraticCurveTo(8, -30, 11, 0); g.closePath(); ol(g, '#8a5a30', 3);
      g.fillStyle = '#e0b880'; poly(g, [[-9, -22], [2, -16], [-9, -12]]); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      g.fillStyle = INK; for (const [x, y, r] of [[-16, -84, 26], [14, -84, 26], [0, -104, 28]]) { blob(g, x, y, r + 3, r * .85 + 3, rng, .08, 9); g.fill(); }
      g.fillStyle = '#3a8a34'; for (const [x, y, r] of [[-16, -84, 26], [14, -84, 26], [0, -104, 28]]) { blob(g, x, y, r, r * .85, rng, .08, 9); g.fill(); }
      g.fillStyle = '#5aaa48'; ell(g, -6, -112, 12, 7); g.fill();
      g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(18, -40, 7, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = '900 9px Nunito'; g.textAlign = 'center'; g.fillText('T', 18, -37);
    } else if (res === 'oil') {
      g.fillStyle = depleted ? '#3a3440' : '#1a1a24'; blob(g, 0, -6, 26, 10, rng, .15, 10); ol(g, null, 3); if (!depleted) { g.fillStyle = 'rgba(160,80,255,.35)'; ell(g, -6, -8, 10, 3); g.fill(); }
      g.beginPath(); g.rect(-16, -54, 6, 50); ol(g, '#7a7a84', 2.5); g.beginPath(); g.rect(10, -54, 6, 50); ol(g, '#7a7a84', 2.5); g.beginPath(); g.rect(-20, -60, 40, 8); ol(g, '#e0a020', 2.5); g.beginPath(); g.rect(-6, -60, 12, 40); ol(g, '#4a4a52', 2);
    } else {
      const base = { iron: '#7a7680', saltpeter: '#a89a88', coal: '#2a2630', silicon: '#c8b080', xenite: '#4a1a4e' }[res];
      const shard = NODE[res].col;
      blob(g, 0, -16, 30, 22, rng, .14, 9); ol(g, base, 3); g.fillStyle = shade(base, .18); blob(g, -8, -24, 14, 8, rng, .2, 7); g.fill();
      if (!depleted) {
        if (res === 'silicon' || res === 'xenite') { for (const [x, h, a] of [[-10, 30, -.3], [6, 40, .1], [16, 24, .45]]) { g.save(); g.translate(x, -18); g.rotate(a); poly(g, [[-6, 0], [-5, -h * .8], [0, -h], [5, -h * .8], [6, 0]]); ol(g, shard, 2.5); g.fillStyle = 'rgba(255,255,255,.55)'; poly(g, [[-3, -2], [-2, -h * .75], [0, -h * .9], [0, -2]]); g.fill(); g.restore(); } }
        else if (res === 'coal') { for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#1a1820' : '#3a3644'; blob(g, -18 + rng() * 36, -16 - rng() * 22, 8, 7, rng, .25, 6); ol(g, null, 2); } g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 5; i++) g.fillRect(-15 + rng() * 30, -30 + rng() * 18, 2, 2); }
        else { for (let i = 0; i < 6; i++) { g.fillStyle = shard; blob(g, -18 + rng() * 36, -26 + rng() * 22, 4.5, 3.5, rng, .3, 6); ol(g, null, 1.5); g.lineWidth = 1.5; g.strokeStyle = INK; g.stroke(); } }
      } else { g.strokeStyle = shade(base, -.4); g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -30); g.lineTo(-2, -18); g.lineTo(-8, -6); g.stroke(); }
    }
  });
}
reg('node', (scene, x, y, o = {}) => {
  const res = o.res || 'timber', def = NODE[res] || NODE.timber;
  const e = new Prop({ x, y, r: 16, kind: 'node', res, charges: o.charges ?? 3, gather: null });
  blockTiles(scene.map, tileOf(x), tileOf(y));
  e.tags.add('node');
  e.update = function (dt, sc) {
    const gt = this.gather; if (!gt) return;
    const p = sc.player; if (!p || p.dead || Math.hypot(p.x - this.x, p.y - this.y) > 80 || (p.hp != null && p.hp < gt.hp)) { this.gather = null; sc.floatText(this.x, this.y - 70, 'interrupted!', '#ff8a8a', 14); return; }
    gt.t += dt; if (Math.random() < dt * 5) { G.fx('dust', sc, this.x + (Math.random() - .5) * 30, this.y - 10, { n: 2 }); }
    if (gt.t >= gt.dur) {
      this.gather = null; this.charges--; const n = 1 + Math.floor(Math.random() * 2) + (Math.random() < .2 ? 1 : 0);
      G.give({ [res]: n }, 'gather'); G.sfx(def.sfx); G.sfx('pickup');
      sc.floatText(this.x, this.y - 80, `+${n} ${R.resources[res]?.name || res}`, def.col === '#1a1a24' || def.col === '#3a3440' ? '#d0c8e0' : def.col, 20, 1.4);
      for (let i = 0; i < 8; i++) sc.particles.push({ x: this.x, y: this.y - 20, vx: (Math.random() - .5) * 160, vy: -40 - Math.random() * 80, z: 10, vz: 160, life: 1, max: 1, size: 5, color: def.col, drag: 1.5 });
      if (this.charges <= 0) sc.floatText(this.x, this.y - 104, 'depleted', '#aaa', 13, 1.4);
    }
  };
  e.draw = function (ctx, sc) {
    const depleted = this.charges <= 0, s = nodeSprite(res, depleted && res !== 'oil' ? true : depleted);
    let sh = 0; if (this.gather) sh = Math.sin(sc.time * 40) * 1.5;
    ctx.drawImage(s.c, -s.ax + sh, -s.ay, s.w, s.h);
    if (!depleted && (res === 'xenite' || res === 'silicon')) glow(ctx, 0, -36, 50, def.col, .2 + Math.sin(sc.time * 2.5 + x) * .08);
    if (this.gather) { const k = Math.min(1, this.gather.t / this.gather.dur), bw = 56, by = res === 'timber' ? -150 : -78; ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(-bw / 2 - 3, by - 3, bw + 6, 14, 7); ctx.fill(); ctx.fillStyle = '#3a3040'; ctx.beginPath(); ctx.roundRect(-bw / 2, by, bw, 8, 4); ctx.fill(); ctx.fillStyle = '#ffc53d'; ctx.beginPath(); ctx.roundRect(-bw / 2, by, bw * k, 8, 4); ctx.fill(); ctx.fillStyle = '#fff4dc'; ctx.font = '900 11px Nunito'; ctx.textAlign = 'center'; ctx.fillText(def.verb + '…', 0, by - 6); }
  };
  e.interact = { get label() { return `${def.label} (${e.charges} left)`; }, range: 34, get hidden() { return e.charges <= 0 || !!e.gather; }, fn(sc, p) { e.gather = { t: 0, dur: 1.3, hp: p.hp ?? 0 }; G.sfx(def.sfx, { vol: .6 }); } };
  return e;
});

// ---------------- lost wallet (soulslike corpse run) ----------------
reg('lost_wallet', (scene, x, y, o = {}) => {
  const e = new Prop({ x, y, r: 16, kind: 'lost_wallet', gold: o.gold || 0, layer: 1 });
  e.tags.add('lost_wallet');
  const take = (sc) => {
    if (e.dead) return; e.dead = true; const s = G.state;
    G.give({ gold: e.gold }, 'recovered'); s.droppedLoot = null;
    G.sfx('coin'); G.sfx('pickup'); G.fx('coins', sc, e.x, e.y - 10, { n: 24 }); sc.floatText(e.x, e.y - 50, `+${e.gold}g recovered`, '#ffc53d', 22, 1.8);
    G.toast(pick(['Wallet recovered! It smelled faintly of my own defeat.', 'Got my gold back. Nobody touched it. Even thieves pity a dead robot.', 'Lost wallet found. My dignity remains at large.']));
  };
  e.update = function (dt, sc) { const p = sc.player; if (p && !p.dead && Math.hypot(p.x - this.x, p.y - this.y) < 34) take(sc); };
  e.draw = function (ctx, sc) {
    const t = sc.time, b = Math.sin(t * 3) * 3;
    ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createLinearGradient(0, -220, 0, 0); gr.addColorStop(0, 'rgba(255,197,61,0)'); gr.addColorStop(1, 'rgba(255,197,61,.35)'); ctx.fillStyle = gr; ctx.fillRect(-14, -220, 28, 220); ctx.globalCompositeOperation = 'source-over';
    glow(ctx, 0, -14, 60, '#ffc53d', .35 + Math.sin(t * 4) * .1);
    shadowEll(ctx, 0, 2, 16, 5);
    ctx.save(); ctx.translate(0, -8 + b);
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.quadraticCurveTo(-20, -22, -6, -26); ctx.lineTo(6, -26); ctx.quadraticCurveTo(20, -22, 16, 0); ctx.closePath(); ol(ctx, '#8a5ac0', 3);
    ctx.beginPath(); ctx.rect(-6, -32, 12, 7); ol(ctx, '#ffc53d', 2.5);
    ctx.fillStyle = '#fff4dc'; ctx.font = '900 8px Nunito'; ctx.textAlign = 'center'; ctx.fillText('HU-9', 0, -10);
    ctx.restore();
    for (let i = 0; i < 3; i++) { const a = t * 2 + i * 2.1; ctx.fillStyle = '#ffe080'; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, -18 + Math.sin(a * 1.5) * 10, 2, 0, 7); ctx.fill(); }
  };
  e.interact = { label: 'Recover wallet', range: 30, fn(sc) { take(sc); } };
  return e;
});

// ---------------- cracked wall (secret shortcut) ----------------
reg('cracked_wall', (scene, x, y, o = {}) => {
  const tx = tileOf(x), ty = tileOf(y);
  const e = new Breakable({ x: tx * 40 + 20, y: ty * 40 + 20, r: 18, hp: 25, maxHp: 25, layer: 0, bleed: 'dust', deathFx: 'dust', kind: 'cracked_wall', name: 'Cracked wall', chipColor: '#8a8478', solid: false, body: false });
  scene.map.set(tx, ty, 1);
  e.draw = function (ctx) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-12, -16); ctx.lineTo(-3, -6); ctx.lineTo(-8, 4); ctx.lineTo(2, 14); ctx.moveTo(-3, -6); ctx.lineTo(10, -10); ctx.moveTo(-8, 4); ctx.lineTo(-16, 8); ctx.stroke(); if (this.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-20, -20, 40, 40); } };
  e.onDeath = function (sc) { for (const [ax, ay] of (o.tiles || [[tx, ty]])) sc.map.set(ax, ay, o.ground ?? 5 /* DIRT */); sc.map.chunks.clear(); sc.map.version = (sc.map.version || 0) + 1; G.sfx('explosion', { vol: .4 }); sc.shake(6, .3); G.toast('A secret passage! Structural integrity was clearly optional.'); for (let i = 0; i < 14; i++) sc.particles.push({ x: e.x, y: e.y, vx: (Math.random() - .5) * 260, vy: (Math.random() - .5) * 200, z: 10, vz: 150, life: 1.2, max: 1.2, size: 6, color: '#8a8478', drag: 2 }); };
  return e;
});
export { NODE };
