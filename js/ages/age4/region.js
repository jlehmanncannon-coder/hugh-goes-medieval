// Metroburg, extended: named districts with a district card, the new story anchors (Broadcast Tower, Velvet Club,
// Restful Pines, Gusher Flats, Antenna Farm, Pleasantview, Fort Grumble...), destructible cover across the whole
// city, the twelve Swarm Tapes as collectibles, and new crime-site anchors. Wraps the canon build; nothing else changes.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { T, TILE } from '../../core/map.js';
import { makeRng, dist, TAU } from '../../core/math.js';
import { REGION, S4, toast, hughBark, INK, GOLD, PURPLE, rrect, circ, text } from './util.js';
import { spawnCover } from './cover.js';

const wc = t => t * TILE + TILE / 2;
// tile spots for the new anchors (searched outward for a free walkable tile)
export const SPOTS = {
  tower: [60, 26], velvet: [36, 48], pines: [22, 96], gusher: [99, 72], antenna: [24, 28], pleasantview: [82, 82], fort: [86, 90],
  diner: [70, 74], studio: [64, 30], sewer: [30, 66], museum: [78, 34], stadium: [48, 20],
  npc_velma: [40, 52], npc_nana: [26, 92], npc_chet: [56, 30], npc_wrench: [78, 86], npc_paperwork: [66, 78], npc_hatpicker: [74, 92], npc_archivist: [60, 34], npc_newsie: [50, 66],
  crime_7: [70, 20], crime_8: [100, 56], crime_9: [30, 22], crime_10: [44, 80],
};
export const DISTRICTS = [
  { name: 'Gusher Flats', sub: 'Oil, derricks, and a general who owns both', test: (x, y) => x >= 93 && y < 90 },
  { name: 'Fort Grumble', sub: 'Keep off the parade ground. Unless invited to be shouted at.', test: (x, y) => x >= 74 && y >= 92 },
  { name: 'The Antenna Farm', sub: 'Rooftops. Aerials. Cultists in colanders.', test: (x, y) => x < 52 && y < 52 },
  { name: 'Downtown', sub: 'Banks, the Broadcast Tower, and the stock of the exchange', test: (x, y) => x >= 52 && y < 52 },
  { name: 'Old Town', sub: 'Speakeasies, soda, and the Pinstripe Syndicate', test: (x, y) => x < 52 && y >= 52 && y < 90 },
  { name: 'Restful Pines', sub: 'A retirement home with a very competitive bingo night', test: (x, y) => x < 34 && y >= 90 },
  { name: 'Central Station', sub: 'All trains late. Robot on time.', test: (x, y) => x < 74 && y >= 90 },
  { name: 'Pleasantview', sub: 'Lawns, hedges, curfew', test: (x, y) => x >= 74 && y >= 72 },
  { name: 'Midtown', sub: 'The park, the precinct, the pigeons', test: () => true },
];

function freeSpot(scene, tx, ty, rad = 7) {
  const m = scene.map;
  const ok = (x, y) => { const w = wc(x), h = wc(y); if (m.walkBlocked(w, h)) return false; const t = m.get(x, y); if (t === T.WATER || t === T.PIT) return false; for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (m.walkBlocked(wc(x + ax), wc(y + ay))) return false; for (const e of scene.entities.concat(scene.toAdd || [])) if (e.body !== false && e.solid !== false && e.mass === Infinity && Math.abs(e.x - w) < 36 && Math.abs(e.y - h) < 36) return false; return true; };
  for (let r = 0; r <= rad; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue; if (ok(tx + dx, ty + dy)) return { x: wc(tx + dx), y: wc(ty + dy) }; }
  return { x: wc(tx), y: wc(ty) };
}

// encounter anchors want open ground: pick the most open free tile near the requested spot
const OPEN = new Set(['tower', 'antenna', 'stadium', 'pines', 'fort', 'studio', 'gusher', 'pleasantview', 'velvet', 'museum', 'sewer']);
function openSpot(scene, tx, ty, rad = 8) {
  const m = scene.map; let best = null, bs = -1;
  for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
    const x = tx + dx, y = ty + dy; if (m.walkBlocked(wc(x), wc(y))) continue;
    let n = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (!m.walkBlocked(wc(x + i), wc(y + j))) n++;
    const sc = n - Math.hypot(dx, dy) * 1.5; if (sc > bs) { bs = sc; best = [x, y]; }
  }
  return best ? freeSpot(scene, best[0], best[1], 3) : freeSpot(scene, tx, ty);
}

// ------------------------------------------------------------------ Swarm Tapes (12 collectibles)
export const TAPES = [
  { id: 1, t: [62, 28], title: 'PILOT', text: 'PRIMITIVES. YOUR WORLD WILL BE CONSUMED. (Studio note: "love the energy, needs a love interest.")' },
  { id: 2, t: [20, 60], title: 'THE CONSUMING, EP. 2', text: 'WE ARE THE END OF YOUR LINE. (Sponsored by Cola-ish.)' },
  { id: 3, t: [44, 86], title: 'EP. 3: THE SWARM HUNGERS', text: 'WE HUNGER. (A focus group asked if the Swarm could also be a detective.)' },
  { id: 4, t: [26, 30], title: 'EP. 4: RESISTANCE IS ADORABLE', text: 'YOUR RESISTANCE IS NOTED AND FILED. (The Overmind appears to have a filing system. Hugh relates.)' },
  { id: 5, t: [98, 66], title: 'EP. 5: OIL AND TROUBLE', text: 'YOUR FOSSILS BURN. GOOD. BURN FASTER. (General Tantrum\'s favourite episode.)' },
  { id: 6, t: [80, 40], title: 'EP. 6: THE BANK JOB', text: 'WE DO NOT USE MONEY. WE USE YOU. (Banned in three states for "upsetting accountants".)' },
  { id: 7, t: [24, 96], title: 'EP. 7: BINGO', text: 'B-4. B-4 THE END. (Restful Pines residents rate it "the scariest bingo call ever".)' },
  { id: 8, t: [84, 84], title: 'EP. 8: SUBURBIA', text: 'YOUR LAWNS WILL BE OUR LAWNS. (Pleasantview HOA has filed a complaint. Against the Overmind.)' },
  { id: 9, t: [66, 76], title: 'EP. 9: PAPERWORK', text: 'RESISTANCE FORM 27-B IS DENIED. (Commissioner Paperwork has framed this one.)' },
  { id: 10, t: [38, 44], title: 'EP. 10: VELVET', text: 'WE HAVE NO MANNERS. (The Duchess has requested this episode be destroyed.)' },
  { id: 11, t: [90, 30], title: 'EP. 11: THE GENERAL', text: 'YOUR GENERALS ARE LOUD. WE ARE LOUDER. (Tantrum took that personally.)' },
  { id: 12, t: [48, 104], title: 'SEASON FINALE', text: 'HU-9. WE SEE YOU. WE ARE COMING. (Not in any TV guide. Hugh would like to stop watching now.)' },
];
class Tape extends Entity {
  constructor(x, y, tape) { super({ x, y, r: 14, body: false, solid: false, autoMove: false, layer: 1, team: 'neutral' }); this.tape = tape; this.interact = { label: `Pick up Swarm Tape #${tape.id}`, range: 34, fn: (sc) => this.take(sc) }; }
  update() { if (S4().tapes?.[this.tape.id]) this.dead = true; }
  take(sc) {
    if (this.dead) return; this.dead = true; const s = S4(); s.tapes = s.tapes || {}; s.tapes[this.tape.id] = true;
    const n = Object.keys(s.tapes).length; G.sfx('pickup'); G.fx('sparks', sc, this.x, this.y - 10, { n: 12, color: '#c05aff' });
    toast(`Swarm Tape #${this.tape.id} "${this.tape.title}" (${n}/12)`);
    try { R.screens.dialogue?.open({ lines: [{ who: 'swarm', text: this.tape.text }, { who: 'hugh', mood: n >= 12 ? 'surprised' : 'thinking', text: n >= 12 ? 'That\'s all twelve. The box set is complete. I would like to un-watch it now.' : 'Filed under "evidence". And "do not binge".' }] }); } catch (e) {}
    bus.emit('a4:tape', { id: this.tape.id, n });
  }
  draw(ctx, sc) {
    const t = sc.time, b = Math.sin(t * 3 + this.tape.id) * 3;
    ctx.save(); ctx.globalAlpha = .5; ctx.strokeStyle = '#c05aff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, TAU); ctx.stroke(); ctx.restore();
    ctx.translate(0, -16 + b); rrect(ctx, -12, -8, 24, 16, 3, '#2a2140'); circ(ctx, -5, 0, 3.5, '#c8c0d8', 2); circ(ctx, 5, 0, 3.5, '#c8c0d8', 2); rrect(ctx, -8, -7, 16, 4, 1, '#c05aff', 0);
  }
}

// ------------------------------------------------------------------ city cover dressing
const STREET_KINDS = ['newsstand', 'planter', 'busstop', 'dumpster', 'phonebooth', 'planter', 'cafe', 'hedge', 'jersey', 'sedan'];
function dressCity(scene, rng) {
  const m = scene.map, A = scene.anchors, near = (x, y, r) => Object.values(A).some(a => Math.abs(a.x - x) < r && Math.abs(a.y - y) < r);
  let n = 0;
  for (let k = 0; k < 900 && n < 70; k++) {
    const tx = 5 + Math.floor(rng() * (m.w - 14)), ty = 5 + Math.floor(rng() * (m.h - 10)), t = m.get(tx, ty);
    if (!(t === T.FLOOR || t === T.FLOOR2 || t === T.FLOOR3 || t === T.GRASS || t === T.DIRT)) continue;
    const x = wc(tx), y = wc(ty);
    if (near(x, y, 150)) continue;
    let blocked = false; for (let dy = -1; dy <= 1 && !blocked; dy++) for (let dx = -2; dx <= 2; dx++) if (m.walkBlocked(wc(tx + dx), wc(ty + dy))) { blocked = true; break; }
    if (blocked) continue;
    if (scene.entities.concat(scene.toAdd || []).some(e => Math.abs(e.x - x) < 70 && Math.abs(e.y - y) < 60 && (e.isCover || e.mass === Infinity))) continue;
    const kind = t === T.GRASS ? (rng() < .6 ? 'hedge' : 'planter') : t === T.DIRT ? (rng() < .5 ? 'crates' : 'drums') : STREET_KINDS[Math.floor(rng() * STREET_KINDS.length)];
    spawnCover(scene, kind, x, y); n++;
  }
  // set pieces: police barricade, speakeasy bar, army sandbags at the fort and the oil field
  const P = (k, tx, ty, o) => { const p = freeSpot(scene, tx, ty, 3); spawnCover(scene, k, p.x, p.y, o); };
  P('jersey', 62, 76); P('cop_car', 60, 80); P('jersey_v', 68, 76);
  P('sandbags', 84, 88); P('sandbags', 90, 88); P('jeep', 80, 88); P('sandbags_v', 94, 80); P('drums', 100, 68); P('drums', 95, 78);
  P('bar', 40, 82); P('crates', 46, 86); P('bingo', 20, 94); P('bingo', 26, 98);
  P('desk', 58, 28); P('desk', 66, 32); P('podium', 62, 34);
}

// ------------------------------------------------------------------ build wrapper
const reg = R.regions[REGION];
if (reg && !reg.__a4) {
  const orig = reg.build; reg.__a4 = true;
  reg.build = function (scene, rng) {
    const r = orig.call(this, scene, rng);
    try {
      for (const k in SPOTS) if (!scene.anchors[k]) scene.anchors[k] = OPEN.has(k) ? openSpot(scene, SPOTS[k][0], SPOTS[k][1]) : freeSpot(scene, SPOTS[k][0], SPOTS[k][1]);
      dressCity(scene, makeRng(4242));
      for (const tp of TAPES) { if (S4().tapes?.[tp.id]) continue; const p = freeSpot(scene, tp.t[0], tp.t[1], 4); scene.add(new Tape(p.x, p.y, tp)); }
    } catch (e) { console.error('[age4 region]', e); }
    return r;
  };
}

// ------------------------------------------------------------------ district cards
let lastD = null, chk = 0;
R.systems.push({
  id: 'a4_district',
  update(dt, scene) {
    if (scene.regionId !== REGION || !scene.player) return; chk -= dt; if (chk > 0) return; chk = .8;
    const tx = scene.player.x / TILE, ty = scene.player.y / TILE, d = DISTRICTS.find(q => q.test(tx, ty));
    if (d && d !== lastD) { const first = lastD === null; lastD = d; if (!first) { scene.a4card = { d, t: 2.6 }; } }
  },
  drawScreen(ctx, scene) {
    const c = scene.a4card; if (!c || scene.regionId !== REGION) return; c.t -= 1 / 60; if (c.t <= 0) { scene.a4card = null; return; }
    const a = Math.min(1, c.t * 2, (2.6 - c.t) * 4); ctx.save(); ctx.globalAlpha = a;
    const W = G.w;
    text(ctx, c.d.name.toUpperCase(), W / 2, 120, 30, GOLD, 'display'); text(ctx, c.d.sub, W / 2, 150, 14, '#e8dcff');
    ctx.restore();
  },
});
bus.on('region:entered', ({ scene }) => { lastD = null; });
export { freeSpot, Tape };
