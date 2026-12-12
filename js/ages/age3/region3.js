// Smogport dressing for the expanded age 3: iron zones for ricochets, rail-yard ironmongery, cover for gunfights,
// gas lamps, steam vents, wanted posters (tear them down to cool the Headline), chimney shortcuts, and the named
// places the age-3 story uses (anchors a3_*). Wraps Builder.prototype.finish, gated to the smogport region.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { TILE } from '../../core/map.js';
import { rand, TAU, dist } from '../../core/math.js';
import { Builder } from '../../world/builder.js';
import { addHeat } from '../../econ/systems.js';
import { REGION, INK, GOLD, RED, PAPER, TEAL, A3, tech, rrect, ellipse, line, text, hughSay, pick, steamPuff, onA3 } from './util3.js';
import { addIronZone, coverCluster } from './ricochet.js';
import { SteamCloud } from './kettle.js';

// named places (tile coords) for missions, NPCs and crimes
export const PLACES = {
  a3_alley: [42, 80], a3_gallery: [62, 79], a3_pub: [53, 70], a3_wattle: [68, 37], a3_rooftop: [24, 54],
  a3_office: [80, 27], a3_mill: [36, 37], a3_clarion: [23, 66], a3_bank: [41, 52], a3_sewer: [16, 86],
  a3_mine: [14, 30], a3_signal: [108, 50], a3_barge: [70, 89], a3_ring: [22, 74], a3_studio: [57, 64],
  a3_tonic: [61, 74], a3_junction: [104, 66], a3_station: [44, 62], a3_tea: [92, 89], a3_brack: [32, 40],
  a3_heights: [46, 47], a3_lockup: [40, 64],
};
const POSTERS = [[47, 68], [56, 76], [34, 56], [26, 62], [44, 79], [62, 62], [86, 60], [30, 70]];

const origFinish = Builder.prototype.finish;
Builder.prototype.finish = function (o) {
  if (this.sc?.regionId === REGION) { try { dress(this); } catch (e) { console.error('[age3] region dress', e); } }
  return origFinish.call(this, o);
};

function dress(B) {
  const sc = B.sc;
  for (const k in PLACES) { const [x, y] = PLACES[k]; B.anchor(k, x, y, { r: 1 }); }
  // iron: the rail yard, the roundhouse, the factories
  addIronZone(sc, 68, 36, 119, 64); addIronZone(sc, 86, 6, 110, 30);
  for (const [x, y] of [[36, 28], [76, 32], [44, 20]]) addIronZone(sc, x - 6, y - 6, x + 6, y + 6);
  B.later.push(() => {
    // rail-yard ironmongery: boilers, girders and coal carts between the tracks
    for (const [x, y, k] of [[76, 43, 'a3_boiler'], [88, 44, 'a3_girder'], [98, 49, 'a3_coalcart'], [80, 50, 'a3_girder'], [92, 56, 'a3_boiler'], [106, 56, 'a3_girder'], [110, 44, 'a3_coalcart'], [84, 61, 'a3_girder'], [102, 61, 'a3_boiler']])
      B.put(k, x, y, k === 'a3_boiler' && rand() < .5 ? { hot: true } : {}, false);
    // gas lamps (iron) along the town streets
    for (const [x, y] of [[46, 66], [54, 66], [42, 76], [58, 80], [36, 60], [28, 64], [50, 58], [62, 68], [70, 60], [80, 58]]) B.put('a3_lamp', x, y, {}, false);
    // gunfight cover: the shooting gallery, camps, the docks
    for (const k of ['camp_1', 'camp_2', 'camp_3', 'camp_4', 'a3_gallery', 'a3_barge', 'a3_signal', 'a3_mill']) { const a = sc.anchors[k]; if (a) coverCluster(sc, a.x, a.y, k === 'a3_gallery' ? 5 : 3, k === 'a3_signal' ? ['a3_crate', 'a3_girder', 'a3_crate'] : k === 'a3_mill' ? ['a3_sandbag', 'a3_crate'] : undefined); }
    // steam vents in the yards and factory streets
    for (const [x, y] of [[74, 47], [90, 51], [104, 43], [40, 30], [72, 34], [60, 58]]) { const p = B.spot(x, y, 3); sc.add(new SteamVent(p[0] * TILE + TILE / 2, p[1] * TILE + TILE / 2)); }
    // wanted posters (one per spot; torn ones stay torn until the next Headline)
    POSTERS.forEach(([x, y], i) => { const p = B.spot(x, y, 3); sc.add(new Poster(p[0] * TILE + TILE / 2, p[1] * TILE + TILE / 2 - 6, i)); });
    // chimney shortcut (Fingers opens it: rooftops <-> the Gall office district)
    const a = sc.anchors.a3_rooftop, b = sc.anchors.a3_office;
    if (a && b) { sc.add(new Chimney(a.x + 60, a.y - 10, b, 'the Gall Office district')); sc.add(new Chimney(b.x - 60, b.y + 30, a, 'the Sootlands rooftops')); }
  });
}

// ---------------------------------------------------------------- steam vent: periodic cloud (blocks sight, warms the Kettle)
class SteamVent extends Entity {
  constructor(x, y) { super({ x, y, r: 12, body: false, solid: false, autoMove: false, layer: 0, shadow: false, team: 'neutral' }); this.t = rand() * 6; this.period = 6 + rand() * 3; this.tags.add('a3_furnace'); }
  update(dt, scene) {
    this.t += dt;
    if (this.t > this.period - 1 && rand() < dt * 10) steamPuff(scene, this.x, this.y, 1, 10, 2, 'rgba(240,240,250,.5)', 6);
    if (this.t >= this.period) { this.t = 0; scene.add(new SteamCloud({ x: this.x, y: this.y, r: 64, life: 2.4, dmg: 0, team: 'neutral' })); }
  }
  draw(ctx) { ellipse(ctx, 0, 0, 14, 7, '#3a3440', 2.5); for (let i = -1; i <= 1; i++) line(ctx, i * 6, -4, i * 6, 4, 2, '#6a7488'); }
}

// ---------------------------------------------------------------- wanted posters (the Headline made physical)
const POSTER_TEXT = ['THE KETTLE GANG', 'WANTED: 40 BELGIANS', 'HAVE YOU SEEN THIS KETTLE?', 'REWARD: 5 SHILLINGS', 'ARMED & COURTEOUS'];
class Poster extends Entity {
  constructor(x, y, i) { super({ x, y, r: 12, body: false, solid: false, autoMove: false, layer: 1, shadow: false, team: 'neutral' }); this.i = i; this.txt = POSTER_TEXT[i % POSTER_TEXT.length];
    this.interact = { label: 'Tear down wanted poster', range: 26, get hidden() { return !posterUp(i); }, fn: (sc) => this.tear(sc) }; }
  tear(sc) {
    const s = A3(); s.posters[this.i] = G.state.year || 1; s.torn = (s.torn || 0) + 1;
    const cool = tech('t3_penny') ? 9 : 5; addHeat(-cool, 'poster');
    G.sfx('pickup'); sc.floatText(this.x, this.y - 40, `-${cool} heat`, TEAL, 16, 1.2);
    for (let k = 0; k < 8; k++) sc.particles.push({ x: this.x, y: this.y - 30, z: 20, vx: (rand() - .5) * 120, vy: (rand() - .5) * 60, vz: 60 + rand() * 80, life: 1.4, max: 1.4, size: 5, color: PAPER, drag: 2 });
    hughSay(pick(['Litter: cleaned. Reputation: laundered.', 'I look nothing like that. My moustache is imaginary.', 'Forty men strong! Flattering. I\'m one man and a Kettle.', 'Recycling!']), 3, 'poster');
    bus.emit('a3:poster', { i: this.i });
  }
  draw(ctx, scene) {
    if (!posterUp(this.i)) { line(ctx, 0, 0, 0, -48, 4, '#5a4a3a'); return; }
    line(ctx, 0, 0, 0, -30, 4, '#5a4a3a');
    rrect(ctx, -16, -62, 32, 38, 2, '#efe0b8', 2.5);
    ctx.fillStyle = INK; ctx.font = '900 6px Nunito'; ctx.textAlign = 'center'; ctx.fillText('WANTED', 0, -54);
    ellipse(ctx, 0, -43, 7, 8, '#9aa4b0', 1.5); ctx.fillStyle = INK; ctx.fillRect(-8, -52, 16, 3);
    ctx.font = '800 4px Nunito'; ctx.fillText(this.txt.slice(0, 18), 0, -30);
  }
}
const posterUp = i => { const s = A3(); const y = s.posters?.[i]; return !(y && (G.state.year || 1) - y < 4); };

// ---------------------------------------------------------------- chimney shortcut (unlocked by Fingers, mission ind_fingers)
class Chimney extends Entity {
  constructor(x, y, to, name) { super({ x, y, r: 16, body: true, solid: false, mass: Infinity, autoMove: false, layer: 1, team: 'neutral' }); this.to = to; this.name = name;
    this.interact = { get label() { return A3().chimney ? `Slide down the chimney to ${name}` : 'A chimney (Fingers knows the way)'; }, range: 30, fn: (sc, p) => this.use(sc, p) }; }
  use(sc, p) {
    if (!A3().chimney) { hughSay('Sealed. Fingers says chimneys are "employee only". She\'s the only employee.', 3, 'chim'); return; }
    G.sfx('whoosh'); steamPuff(sc, p.x, p.y, 10, 30, 10, 'rgba(40,36,46,.7)', 14);
    p.x = this.to.x; p.y = this.to.y + 40; p.vx = p.vy = 0; sc.cam.x = p.x; sc.cam.y = p.y;
    steamPuff(sc, p.x, p.y, 10, 30, 10, 'rgba(40,36,46,.7)', 14);
    hughSay(pick(['Ho ho h-- no. Wrong century. Wrong job.', 'Soot rating: thorough.', 'Fingers calls this "the express".']), 4, 'chim2');
  }
  draw(ctx, scene) {
    rrect(ctx, -14, -56, 28, 56, 2, '#8a4a3a', 3); for (let y = -48; y < 0; y += 10) line(ctx, -14, y, 14, y, 1.5, '#5a2a22');
    rrect(ctx, -17, -62, 34, 8, 2, '#5a3a32', 3);
    if (A3().chimney && rand() < .2) steamPuff(scene, this.x, this.y - 60, 1, 6, 60, 'rgba(40,36,46,.5)', 8);
    if (A3().chimney) { ctx.fillStyle = GOLD; ctx.font = '900 10px Nunito'; ctx.textAlign = 'center'; ctx.fillText('▼', 0, -70 + Math.sin(scene.time * 4) * 3); }
  }
}

// ---------------------------------------------------------------- smog: a drifting soot layer on screen + headline ticker
R.systems.push({
  id: 'a3_smog',
  drawScreen(ctx, scene) {
    if (scene.regionId !== REGION) return;
    const W = G.w, H = G.h, t = scene.time;
    ctx.save(); ctx.globalAlpha = .1;
    for (let i = 0; i < 5; i++) { const x = ((t * (12 + i * 5) + i * 400) % (W + 600)) - 300, y = H * (.15 + i * .18); const g = ctx.createRadialGradient(x, y, 10, x, y, 300); g.addColorStop(0, '#2a2630'); g.addColorStop(1, 'rgba(42,38,48,0)'); ctx.fillStyle = g; ctx.fillRect(x - 300, y - 300, 600, 600); }
    ctx.restore();
  },
});

// restore posters when the Headline changes (new day of crime)
onA3('a3:headline', () => { A3().posters = {}; });
