// WorldScene: one loaded region. Owns map, entities, camera, hit resolution, particles.
import { R } from './registry.js';
import { G } from './game.js';
import { bus } from './bus.js';
import { input } from './input.js';
import { TileMap, TILE } from './map.js';
import { makeRng, hashStr, clamp, dist2, angleTo, angleDiff, lerp, rand } from './math.js';
import { autosaveTick } from './save.js';

export class WorldScene {
  constructor(regionId, spawn = 'default') {
    this.kind = 'world';
    this.regionId = regionId; this.region = R.regions[regionId];
    if (!this.region) throw new Error(`Unknown region ${regionId}`);
    this.entities = []; this.toAdd = [];
    this.particles = [];          // { x,y,vx,vy,life,max, size, color, grav, drag, draw?(ctx,p), layer? }
    this.decals = [];             // long-lived ground marks: { x,y,life,draw(ctx,d) }
    this.texts = [];              // floating text: { x,y,text,color,life,max,size }
    this.time = 0;
    this.cam = { x: 0, y: 0, zoom: 1, targetZoom: 1, shakeT: 0, shakeAmp: 0, sx: 0, sy: 0 };
    this.player = null;
    this.spawns = { default: null };
    this.anchors = {};            // named points {x,y} (see CONTRACTS.md)
    this.pois = [];               // { id, x, y, r, label, fn(scene, player), hidden? } (static interactables)
    this.interactTarget = null;
    this.lockTarget = null;       // lock-on target (combat sets)
    this.darkness = 0;            // 0..1 overlay (art system may use)
    this.ambient = null;
    this.flags = {};              // per-visit scratch
    this.rng = makeRng(hashStr(regionId) ^ (G.state?.created || 1));
    this.map = new TileMap(60, 60, this.region.biome || 'default');
    this.region.build(this, this.rng);
    // place player
    if (!this.spawns.default && this.anchors.default) this.spawns.default = this.anchors.default;
    const sp = typeof spawn === 'object' && spawn ? spawn : (this.spawns[spawn] || this.anchors[spawn] || this.spawns.default || { x: this.map.pw / 2, y: this.map.ph / 2 });
    if (R.player) this.player = this.add(R.player.create(this, sp.x, sp.y));
    this.flushAdds();
    this.cam.x = sp.x; this.cam.y = sp.y;
  }
  enter() {
    G.state.region = this.regionId;
    this.region.onEnter?.(this);
    bus.emit('region:entered', { scene: this, region: this.region });
  }
  exit() { this.region.onExit?.(this); bus.emit('region:exited', { scene: this, region: this.region }); }

  add(e) { e.scene = this; this.toAdd.push(e); e.onAdd?.(this); return e; }
  flushAdds() { if (this.toAdd.length) { this.entities.push(...this.toAdd); this.toAdd.length = 0; } }
  spawnEnemy(type, x, y, opts = {}) { const f = R.enemies[type] || R.bosses[type]; if (!f) { console.warn('no enemy', type); return null; } return this.add(f(this, x, y, opts)); }
  spawnProp(type, x, y, opts = {}) { const f = R.props[type]; if (!f) { console.warn('no prop', type); return null; } return this.add(f(this, x, y, opts)); }
  byTag(tag) { return this.entities.filter(e => !e.dead && e.tags.has(tag)); }
  query(x, y, r, filter) { const out = []; for (const e of this.entities) { if (e.dead) continue; if (dist2(x, y, e.x, e.y) <= (r + e.r) ** 2 && (!filter || filter(e))) out.push(e); } return out; }
  nearest(x, y, filter, maxDist = Infinity) { let best = null, bd = maxDist * maxDist; for (const e of this.entities) { if (e.dead || (filter && !filter(e))) continue; const d = dist2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } } return best; }
  hostile(a, b) { if (!a || !b || a === b) return false; if (a.team === 'wild' || b.team === 'wild') return a.team !== b.team || a.team === 'wild'; return a.team !== b.team && a.team !== 'neutral' && b.team !== 'neutral'; }

  // ---- Hit resolution ----
  // spec: { owner, team, shape:'circle'|'arc'|'line', x,y,r, angle, arc(rad), x2,y2,w (line),
  //         dmg, poise, knock, kind:'slash'|'blunt'|'pierce'|'bullet'|'fire'|'explosion'|'laser', hitSet:Set, hitsNeutral, z }
  // returns array of { target, res }
  hit(spec) {
    for (const s of R.systems) if (s.onHit) try { s.onHit(spec, this); } catch (e) { console.error(e); }
    const out = []; const team = spec.team ?? spec.owner?.team;
    for (const e of this.entities) {
      if (e.dead || e.hp == null || e === spec.owner || e.invuln > 0 || e.untargetable) continue;
      if (spec.hitSet?.has(e)) continue;
      const hostile = (team === 'wild' || e.team === 'wild') ? true : (e.team !== team && (e.team !== 'neutral' || spec.hitsNeutral));
      if (!hostile) continue;
      if (spec.z != null && Math.abs((e.z || 0) - spec.z) > (e.height || 40)) continue;
      let inside = false, ang = spec.angle ?? angleTo(spec.x, spec.y, e.x, e.y);
      if (spec.shape === 'line') {
        const dx = spec.x2 - spec.x, dy = spec.y2 - spec.y, L = dx * dx + dy * dy || 1;
        const t = clamp(((e.x - spec.x) * dx + (e.y - spec.y) * dy) / L, 0, 1);
        inside = dist2(e.x, e.y, spec.x + dx * t, spec.y + dy * t) <= ((spec.w || 0) + e.r) ** 2;
        ang = Math.atan2(dy, dx);
      } else {
        const d2 = dist2(spec.x, spec.y, e.x, e.y);
        if (d2 <= (spec.r + e.r) ** 2) {
          if (spec.shape === 'arc') { const a = angleTo(spec.x, spec.y, e.x, e.y); inside = d2 <= e.r * e.r || Math.abs(angleDiff(spec.angle, a)) <= spec.arc / 2 + Math.atan2(e.r, Math.sqrt(d2)); ang = a; }
          else { inside = true; ang = angleTo(spec.x, spec.y, e.x, e.y); }
        }
      }
      if (!inside) continue;
      spec.hitSet?.add(e);
      const res = e.takeHit({ ...spec, angle: ang, team }, this);
      if (res) { out.push({ target: e, res }); bus.emit('hit', { scene: this, target: e, spec, res }); if (res.killed && e.team === 'enemy' && !e._killEmitted) { e._killEmitted = true; G.state.stats.kills++; bus.emit('enemy:killed', { scene: this, e, spec }); } }
    }
    return out;
  }

  // ---- camera ----
  shake(amp, time = .25) { amp *= G.settings.shake; if (amp > this.cam.shakeAmp * (this.cam.shakeT > 0 ? 1 : 0)) { this.cam.shakeAmp = amp; } this.cam.shakeT = Math.max(this.cam.shakeT, time); }
  screenToWorld(sx, sy) { const c = this.cam; return { x: (sx - G.w / 2) / c.zoom + c.x, y: (sy - G.h / 2) / c.zoom + c.y }; }
  worldToScreen(x, y) { const c = this.cam; return { x: (x - c.x) * c.zoom + G.w / 2, y: (y - c.y) * c.zoom + G.h / 2 }; }
  floatText(x, y, text, color = '#fff', size = 18, life = .9) { if (G.settings.showDamage || typeof text !== 'number') this.texts.push({ x, y, text: String(text), color, size, life, max: life, vy: -50 }); }

  travel(regionId, spawn = 'default') { G.state.region = regionId; G.state.spawn = typeof spawn === 'string' ? spawn : 'default'; G.setScene(new WorldScene(regionId, spawn)); }

  update(dt) {
    this.time += dt;
    // base zoom fits ~ 1100 world px across on desktop, closer on phones
    const baseZoom = clamp(Math.min(G.w / 1100, G.h / 700), .55, 1.4);
    this.cam.zoom = lerp(this.cam.zoom, baseZoom * this.cam.targetZoom, 1 - Math.exp(-dt * 4));
    const mw = this.screenToWorld(input.mouse.sx, input.mouse.sy); input.mouse.x = mw.x; input.mouse.y = mw.y;
    for (const s of R.systems) try { s.update?.(dt, this); } catch (e) { console.error(`[system ${s.id}]`, e); }
    for (const e of this.entities) {
      if (e.dead) continue;
      if (e.flash > 0) e.flash -= dt; if (e.invuln > 0) e.invuln -= dt; e.animT += dt;
      e.update(dt, this);
      if (e.autoMove && !e.dead) { e.x += e.vx * dt; e.y += e.vy * dt; }
    }
    // body separation (cheap O(n^2) with radius gate; fine for < 300 bodies)
    const bodies = this.entities.filter(e => e.body && !e.dead);
    for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i], b = bodies[j]; if ((a.z > 30) !== (b.z > 30)) continue;
      const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 === 0) continue;
      if (a.ghost || b.ghost) continue;
      const d = Math.sqrt(d2), ov = rr - d, nx = dx / d, ny = dy / d;
      const ia = a.mass === Infinity ? 0 : 1 / a.mass, ib = b.mass === Infinity ? 0 : 1 / b.mass, s = ia + ib; if (!s) continue;
      a.x -= nx * ov * ia / s; a.y -= ny * ov * ia / s; b.x += nx * ov * ib / s; b.y += ny * ov * ib / s;
    }
    for (const e of this.entities) if (e.solid && !e.dead) { if (this.map.collide(e)) e.onWall?.(this); e.x = clamp(e.x, e.r, this.map.pw - e.r); e.y = clamp(e.y, e.r, this.map.ph - e.r); }
    // particles & texts
    for (const p of this.particles) { p.life -= dt; p.vx *= 1 - (p.drag || 0) * dt; p.vy *= 1 - (p.drag || 0) * dt; p.vy += (p.grav || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.vz != null) { p.z += p.vz * dt; p.vz -= (p.gz || 600) * dt; if (p.z < 0) { p.z = 0; p.vz *= -.3; p.vx *= .6; p.vy *= .6; } } }
    this.particles = this.particles.filter(p => p.life > 0); if (this.particles.length > 1500) this.particles.splice(0, this.particles.length - 1500);
    for (const d of this.decals) d.life -= dt; this.decals = this.decals.filter(d => d.life > 0); if (this.decals.length > 300) this.decals.splice(0, this.decals.length - 300);
    for (const t of this.texts) { t.life -= dt; t.y += t.vy * dt; t.vy *= .94; } this.texts = this.texts.filter(t => t.life > 0);
    this.entities = this.entities.filter(e => !e.dead); this.flushAdds();
    // camera follow
    const p = this.player, c = this.cam;
    if (p && !p.dead) {
      let tx = p.x, ty = p.y;
      if (this.lockTarget && !this.lockTarget.dead) { tx = lerp(p.x, this.lockTarget.x, .35); ty = lerp(p.y, this.lockTarget.y, .35); }
      else if (!input.usingPad) { tx += clamp(input.mouse.x - p.x, -260, 260) * .18; ty += clamp(input.mouse.y - p.y, -200, 200) * .18; }
      c.x = lerp(c.x, tx, 1 - Math.exp(-dt * 8)); c.y = lerp(c.y, ty, 1 - Math.exp(-dt * 8));
    }
    const hw = G.w / 2 / c.zoom, hh = G.h / 2 / c.zoom;
    c.x = this.map.pw > hw * 2 ? clamp(c.x, hw, this.map.pw - hw) : this.map.pw / 2;
    c.y = this.map.ph > hh * 2 ? clamp(c.y, hh, this.map.ph - hh) : this.map.ph / 2;
    if (c.shakeT > 0) { c.shakeT -= dt; const a = c.shakeAmp * Math.min(1, c.shakeT * 6); c.sx = (rand() - .5) * 2 * a; c.sy = (rand() - .5) * 2 * a; } else { c.sx = c.sy = 0; c.shakeAmp = 0; }
    // interaction target
    this.interactTarget = null;
    if (p && !p.dead && !p.busy) {
      let best = null, bd = Infinity;
      for (const e of this.entities) if (e.interact && !e.dead && !e.interact.hidden) { const r = (e.interact.range || 50) + e.r + p.r; const d = dist2(p.x, p.y, e.x, e.y); if (d < r * r && d < bd) { bd = d; best = e; } }
      for (const poi of this.pois) if (!poi.hidden && poi.fn) { const r = (poi.r || 50) + p.r; const d = dist2(p.x, p.y, poi.x, poi.y); if (d < r * r && d < bd) { bd = d; best = poi; } }
      this.interactTarget = best;
      if (best && input.pressed('interact')) { input.consume('interact'); const fn = best.interact ? best.interact.fn : best.fn; try { fn(this, p, best); } catch (e) { console.error(e); } }
    }
    autosaveTick();
  }
  updatePaused(dt) { /* time stops; UI handles itself */ }

  view() { const c = this.cam, hw = G.w / 2 / c.zoom, hh = G.h / 2 / c.zoom; return { x0: c.x - hw - 80, y0: c.y - hh - 120, x1: c.x + hw + 80, y1: c.y + hh + 160 }; }
  draw(ctx) {
    const c = this.cam, ts = R.tiles[this.map.biome] || R.tiles.default;
    ctx.fillStyle = ts?.void || '#120d1c'; ctx.fillRect(0, 0, G.w, G.h);
    ctx.save();
    ctx.translate(G.w / 2 + c.sx, G.h / 2 + c.sy); ctx.scale(c.zoom, c.zoom); ctx.translate(-c.x, -c.y);
    const v = this.view();
    this.map.draw(ctx, v);
    for (const s of R.systems) s.drawGround?.(ctx, this);
    for (const d of this.decals) { ctx.save(); ctx.translate(d.x, d.y); ctx.globalAlpha = Math.min(1, d.life / (d.fade || 1)); d.draw(ctx, d); ctx.restore(); }
    const vis = this.entities.filter(e => e.x > v.x0 - 200 && e.x < v.x1 + 200 && e.y > v.y0 - 200 && e.y < v.y1 + 300);
    const drawE = e => { ctx.save(); ctx.translate(Math.round(e.x * 2) / 2, Math.round(e.y * 2) / 2); try { e.draw(ctx, this); } catch (err) { if (!e._drawErr) { e._drawErr = 1; console.error(err); } } ctx.restore(); };
    for (const e of vis) if (e.layer === 0) drawE(e);
    // shadows first so they never overlap sprites
    for (const e of vis) if (e.layer === 1 && e.shadow !== false) { ctx.fillStyle = 'rgba(10,5,20,.28)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * .55, e.r * (e.shadowW || 1.05) * (1 - Math.min(.5, e.z / 300)), e.r * .42 * (1 - Math.min(.5, e.z / 300)), 0, 0, Math.PI * 2); ctx.fill(); }
    vis.filter(e => e.layer === 1).sort((a, b) => (a.y + (a.sortY || 0)) - (b.y + (b.sortY || 0))).forEach(drawE);
    for (const p of this.particles) if (!p.top) drawParticle(ctx, p);
    for (const e of vis) if (e.layer === 2) drawE(e);
    for (const p of this.particles) if (p.top) drawParticle(ctx, p);
    for (const s of R.systems) s.drawWorld?.(ctx, this);
    for (const t of this.texts) { ctx.globalAlpha = Math.min(1, t.life / t.max * 2); ctx.font = `900 ${t.size}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = '#1b1426'; ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); }
    ctx.globalAlpha = 1;
    ctx.restore();
    for (const s of R.systems) s.drawScreen?.(ctx, this);
    R.hud?.draw(ctx, this, G.w, G.h);
  }
}
function drawParticle(ctx, p) {
  const t = p.life / p.max; ctx.globalAlpha = p.fade === false ? 1 : Math.min(1, t * 2);
  if (p.draw) { ctx.save(); ctx.translate(p.x, p.y - (p.z || 0)); p.draw(ctx, p, t); ctx.restore(); }
  else { ctx.fillStyle = p.color || '#fff'; const s = (p.size || 4) * (p.shrink === false ? 1 : (.4 + .6 * t)); ctx.fillRect(p.x - s / 2, p.y - (p.z || 0) - s / 2, s, s); }
  ctx.globalAlpha = 1;
}
