// Age 4 arsenal and gadgets: The Persuader (marksman rifle), The Quarterly Report (LMG), The Sincere Apology
// (rocket launcher), gunfight tuning for the canon guns (pressure, colours), plus three age-4 keys:
//   G  quick grenade (no weapon swap)       V  Helpdesk Drone (an ally drone, after Ratings Week)
//   C  Nana's Drive-By (after Nana Needs a Ride): a hearse tears across the screen, shooting and ramming enemies
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { input, BINDINGS } from '../../core/input.js';
import { Projectile } from '../../core/projectile.js';
import { dist, angleTo, rand, TAU, clamp } from '../../core/math.js';
import { AMMO } from '../../combat/weapons.js';
import { throwItem } from '../../combat/throwables.js';
import { A4, S4, pick, hughBark, toast, INK, GOLD, RED, TEAL, PAPER, rrect, circ, text } from './util.js';
import { hijack } from './combat.js';

// ------------------------------------------------------------------ ammo + weapons
if (!AMMO.rockets) AMMO.rockets = { name: 'Rockets', start: 4, max: 10, rest: 2, color: '#e0364c' };
const def = (id, o) => { if (!R.weapons[id]) R.weapons[id] = { id, type: 'ranged', reloadStyle: 'mag', age: 4, ...o }; };
def('marksman', { name: 'The Persuader', desc: 'A marksman rifle that persuades through walls. Paper walls. Mostly.', lookAs: 'rifle', ammo: 'rounds', mag: 8, reload: 1.7,
  dmg: 38, kind: 'bullet', speed: 2000, rate: 3, spread: .03, aimSpread: 0, knock: 160, poise: 26, pierce: 1, range: 1000, recoil: 8, kick: 50, weight: 2, sfx: 'gunshot_heavy', sprite: 'cb_bullet', heavy: 'bash',
  a4pressure: 16, a4coverPierce: 1, a4color: '#b8f0ff' });
def('lmg', { name: 'The Quarterly Report', desc: 'Sixty rounds of feedback. Suppresses entire departments.', lookAs: 'smg', ammo: 'rounds', mag: 60, reload: 3.0, auto: true,
  dmg: 10, kind: 'bullet', speed: 1250, rate: 11, spread: .2, aimSpread: .08, knock: 60, poise: 6, range: 620, recoil: 3, kick: 12, weight: 3, sfx: 'gunshot', sprite: 'cb_bullet', heavy: 'bash',
  a4pressure: 14, a4color: '#ffe066' });
def('launcher', { name: 'The Sincere Apology', desc: 'A rocket launcher. Deeply sorry. Deeply, deeply sorry. Destroys cover.', lookAs: 'shotgun', ammo: 'rockets', mag: 1, reload: 2.0,
  dmg: 90, kind: 'explosion', speed: 720, rate: .8, spread: .02, aimSpread: 0, knock: 300, poise: 120, range: 800, recoil: 20, kick: 240, weight: 3, sfx: 'gunshot_heavy', sprite: 'cb_bullet', heavy: 'bash',
  a4pressure: 60, a4explode: { r: 95, poise: 200 }, a4color: '#ff8a3a' });
// pressure / tracer tuning for the canon guns (fields only read by the age-4 gunfight code)
for (const [id, pr, col] of [['rifle', 18, '#b8f0ff'], ['smg', 7, '#7ff6ff'], ['shotgun', 22, '#ffd27a'], ['revolver', 12, '#ffe8a0']]) { const w = R.weapons[id]; if (w) { w.a4pressure ??= pr; w.a4color ??= col; if (id === 'shotgun') w.a4pellet = true; } }

// art: new guns borrow a canon gun's drawing (hugh_art keys poses on the weapon id)
const hughArt = R.art.hugh;
if (hughArt && !hughArt.__a4) {
  R.art.hugh = (ctx, e, t, scene) => {
    const w = e.weapon; if (!w?.lookAs || !R.weapons[w.lookAs]) return hughArt(ctx, e, t, scene);
    e.weapon = { ...R.weapons[w.lookAs], mag: w.mag }; try { return hughArt(ctx, e, t, scene); } finally { e.weapon = w; }
  };
  R.art.hugh.__a4 = true;
}

// ------------------------------------------------------------------ keys
for (const [a, k] of [['a4_drive', 'KeyC'], ['a4_drone', 'KeyV'], ['a4_nade', 'KeyG']]) { BINDINGS[a] ||= []; if (!BINDINGS[a].includes(k)) BINDINGS[a].push(k); }

// ------------------------------------------------------------------ Nana's Drive-By
class Hearse extends Entity {
  constructor(scene, x0, y0, x1, y1) {
    super({ x: x0, y: y0, r: 34, body: false, solid: false, autoMove: false, layer: 2, team: 'player' });
    this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1; this.a = angleTo(x0, y0, x1, y1); this.L = dist(x0, y0, x1, y1); this.d = 0; this.speed = 900; this.set = new Set(); this.fireT = 0; this.a4source = true; this.a4pressure = 10; this.a4tracer = '#ff9ad8';
  }
  update(dt, sc) {
    this.d += this.speed * dt; this.x = this.x0 + Math.cos(this.a) * this.d; this.y = this.y0 + Math.sin(this.a) * this.d;
    if (this.d > this.L) { this.dead = true; return; }
    if (rand() < dt * 30) G.fx('dust', sc, this.x - Math.cos(this.a) * 50, this.y - Math.sin(this.a) * 50, { n: 2 });
    // ram
    sc.hit({ owner: this, team: 'player', shape: 'circle', x: this.x, y: this.y, r: 46, dmg: 60, poise: 120, knock: 700, kind: 'blunt', hitSet: this.set, angle: this.a + Math.PI / 2 });
    // Nana leans out the window with a shotgun
    this.fireT -= dt;
    if (this.fireT <= 0) {
      this.fireT = .09; const tgt = sc.nearest(this.x, this.y, e => e.team === 'enemy' && !e.dead && e.hp != null && !e.isA4Mine, 360);
      if (tgt) { const a = angleTo(this.x, this.y, tgt.x, tgt.y) + (rand() - .5) * .12; sc.add(new Projectile({ x: this.x, y: this.y - 10, angle: a, speed: 1100, owner: this, team: 'player', dmg: 12, poise: 14, knock: 90, kind: 'bullet', r: 4, life: .5, color: '#ff9ad8', width: 4 })); G.sfx('gunshot', { vol: .25 }); }
    }
  }
  draw(ctx, sc) {
    const s = Math.cos(this.a) < 0 ? -1 : 1; ctx.save(); ctx.scale(s, 1);
    ctx.fillStyle = 'rgba(20,10,30,.25)'; ctx.beginPath(); ctx.ellipse(0, 4, 64, 14, 0, 0, TAU); ctx.fill();
    rrect(ctx, -60, -44, 120, 34, 10, '#2a2230'); rrect(ctx, -40, -64, 70, 24, 8, '#2a2230'); rrect(ctx, -34, -60, 26, 16, 4, '#9ae0f0', 2); rrect(ctx, -4, -60, 28, 16, 4, '#9ae0f0', 2);
    circ(ctx, 12, -52, 6, '#f0d0b8', 2); ctx.fillStyle = '#f4f4f8'; ctx.beginPath(); ctx.arc(12, -58, 6, Math.PI, 0); ctx.fill();
    for (const x of [-38, 38]) circ(ctx, x, -10, 12, '#101016');
    text(ctx, 'NANA', -6, -27, 10, '#ffc53d', 'display'); ctx.restore();
  }
}
const nanaCd = () => G.state?.flags?.a4_nana_fast ? 60 : 90;
function driveBy(scene) {
  const p = scene.player, s = S4(); if (!G.state.flags.a4_nana) return false;
  if ((s.nanaT || 0) > G.state.stats.playTime) { toast(`Nana is ${Math.ceil(s.nanaT - G.state.stats.playTime)}s away. She's stopping for gas. And speed.`); return true; }
  s.nanaT = G.state.stats.playTime + nanaCd();
  // drive perpendicular to Hugh's aim, through the area he's looking at
  const a = p.aim ?? p.face, cx = p.x + Math.cos(a) * 160, cy = p.y + Math.sin(a) * 160, n = a + Math.PI / 2, L = 900;
  scene.add(new Hearse(scene, cx - Math.cos(n) * L, cy - Math.sin(n) * L, cx + Math.cos(n) * L, cy + Math.sin(n) * L));
  G.sfx('whistle', { vol: .5, pitch: .7 }); hughBark(pick(['NANA! Drive-by, please!', 'Nana, a little help?', 'Calling the hearse!']), 1);
  setTimeout(() => R.storyApi && hughBark(pick(['Nana: "HUG THE CURVE, SUGAR!"', 'Nana: "Brakes are for quitters!"', 'Nana: "B-12! ...Sorry. Bingo reflex."']), .5), 900);
  return true;
}

// ------------------------------------------------------------------ Helpdesk Drone
function helpdesk(scene) {
  const p = scene.player, s = S4(); if (G.state.missions?.mod_ratings_week?.status !== 'done' && !G.state.tech?.t4_helpdesk) return false;
  if ((s.droneT || 0) > G.state.stats.playTime) { toast(`Helpdesk Drone recharging: ${Math.ceil(s.droneT - G.state.stats.playTime)}s`); return true; }
  const e = scene.spawnEnemy('drone', p.x - Math.cos(p.face) * 40, p.y - Math.sin(p.face) * 40); if (!e) return false;
  s.droneT = G.state.stats.playTime + 40;
  hijack(e, scene); e.a4hijackT = 18; e.loot = null; e.maxHp = e.hp = 80;
  hughBark(pick(['Helpdesk Drone: "Have you tried turning them off and on again?"', 'Helpdesk Drone online. Ticket #1: everyone shooting me.']), 1);
  return true;
}

// ------------------------------------------------------------------ quick grenade
function quickNade(scene) {
  const p = scene.player, sp = G.state.player, def = R.weapons.grenade; if (!def) return false;
  if (!sp.weapons.includes('grenade') || !(sp.ammo.grenade > 0)) { toast('No grenades. I could throw a strongly worded memo?'); return true; }
  if (p.state !== 'free') return false;
  sp.ammo.grenade--; const tx = input.mouse.x, ty = input.mouse.y, d = dist(p.x, p.y, tx, ty), k = Math.min(1, (def.range || 380) / Math.max(1, d));
  const a = (input.usingPad || input.usingTouch) ? (p.aim ?? p.face) : angleTo(p.x, p.y, tx, ty), D = Math.min(d, def.range || 380) || 260;
  throwItem(p, scene, def, p.x + Math.cos(a) * D, p.y + Math.sin(a) * D); p.vx *= .5; p.vy *= .5;
  if (rand() < .4) hughBark(pick(['Catch! Sorry!', 'Incoming! Apologies!', 'Grenade! It means well!']), 3);
  return true;
}

R.systems.push({
  id: 'a4_gadgets',
  update(dt, scene) {
    if (!A4() || scene.kind !== 'world' || G.paused || !input.enabled) return; const p = scene.player; if (!p || p.dead || p.dying || p.frozen) return;
    try {
      if (input.pressed('a4_drive')) driveBy(scene);
      if (input.pressed('a4_drone')) helpdesk(scene);
      if (input.pressed('a4_nade')) quickNade(scene);
    } catch (e) { console.error('[a4 gadgets]', e); }
  },
  drawScreen(ctx, scene) {
    if (!A4() || scene.kind !== 'world' || !scene.player) return; const s = S4(), now = G.state.stats.playTime, items = [];
    if (G.state.flags.a4_nana) items.push(['C', 'Nana', (s.nanaT || 0) - now]);
    if (G.state.missions?.mod_ratings_week?.status === 'done' || G.state.tech?.t4_helpdesk) items.push(['V', 'Drone', (s.droneT || 0) - now]);
    if (G.state.player.weapons.includes('grenade')) items.push(['G', `Nade x${G.state.player.ammo.grenade || 0}`, 0]);
    let x = 16; const y = G.h - 132;
    for (const [k, l, cd] of items) { ctx.save(); ctx.globalAlpha = cd > 0 ? .55 : .95; rrect(ctx, x, y, 78, 24, 8, '#2a2140', 2.5); text(ctx, cd > 0 ? `${k}: ${Math.ceil(cd)}s` : `${k}: ${l}`, x + 39, y + 12, 11, cd > 0 ? '#c8c0d8' : GOLD); ctx.restore(); x += 84; }
  },
});
// rest stops top up rockets a little
bus.on('checkpoint:rest', () => { const p = G.state?.player; if (!p || !A4()) return; if (p.weapons.includes('launcher') && (p.ammo.rockets || 0) < 2) p.ammo.rockets = 2; });
export { driveBy, helpdesk, quickNade, Hearse };
