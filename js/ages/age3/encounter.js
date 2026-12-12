// Age 3 encounter director: scripted set-pieces that mission steps (and repeatable crimes) hang off.
// A mission step like { flag: 'a3e_x', region: 'smogport', anchor: 'a3_gallery', enc: {...} } starts its encounter
// when Hugh walks near the anchor, and the encounter sets the flag when won (the step is a plain 'flag' step, so the
// base mission engine advances it). Dying reloads the region, which removes the director, so it simply re-arms.
// Kinds: waves | survive | defend | hold | chase | tumbler | loot | duel. Options: darkness, title, intro, lines.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Actor } from '../../core/actor.js';
import { clamp, dist, angleTo, rand, TAU } from '../../core/math.js';
import { makeRng, hashStr } from '../../core/math.js';
import { addHeat } from '../../econ/systems.js';
import { REGION, INK, GOLD, RED, TEAL, PAPER, BRASS, rrect, ellipse, line, text, hughSay, pick, onA3, steamPuff } from './util3.js';

export const ENC = { cur: null };
const say = (txt, who = 'hugh') => { try { R.bark?.(txt, { who }); } catch (e) { G.toast(txt); } };

// ---------------------------------------------------------------- director
export class Encounter extends Entity {
  constructor(def, scene, at) {
    super({ x: at.x, y: at.y, r: 1, body: false, solid: false, autoMove: false, shadow: false, team: 'neutral', layer: 0 });
    this.def = def; this.kind = def.kind || 'waves'; this.t = 0; this.wave = 0; this.spawned = []; this.meter = 0; this.done = false; this.nextT = def.firstDelay ?? .6;
    this.at = at; this.hpObj = null; this.boxes = []; this.notches = 0; this.tags.add('a3_enc'); this.untargetable = true; this.noLock = true; this.fails = 0;
  }
  onAdd(scene) {
    this.scene = scene; ENC.cur = this;
    const d = this.def;
    if (d.intro) R.bark ? say(d.intro) : G.toast(d.intro);
    if (d.title) G.toast(`⚑ ${d.title}`, 2600);
    if (this.kind === 'defend') this.hpObj = scene.add(new Defendable(this.at.x, this.at.y, d.defend || {}));
    if (this.kind === 'hold') scene.add(new HoldZone(this));
    if (this.kind === 'chase') this.leader = scene.add(new Runner(this.at.x + 60, this.at.y, this));
    if (this.kind === 'tumbler') this.vault = scene.add(new TumblerVault(this.at.x, this.at.y, this));
    if (this.kind === 'loot') for (const [i, o] of (d.boxes || [[0, 0]]).entries()) this.boxes.push(scene.add(new Strongbox(this.at.x + o[0], this.at.y + o[1], this, i)));
    if (this.kind === 'duel') { const e = this.spawn(d.boss, this.at.x + (d.bossOff?.[0] ?? 0), this.at.y + (d.bossOff?.[1] ?? -80)); this.bossE = e; }
    if (d.cover) for (const [k, x, y] of d.cover) scene.spawnProp(k, this.at.x + x, this.at.y + y);
    try { d.onStart?.(scene, this); } catch (e) { console.error(e); }
    bus.emit('a3:enc:start', { id: d.id });
  }
  spawn(id, x, y, o = {}) {
    const sc = this.scene; if (!R.enemies[id] && !R.bosses[id]) return null;
    let p = { x, y }; if (sc.map.walkBlocked(x, y)) p = sc.map.randomFloor(makeRng(hashStr(id + this.t)), { x, y }, 140);
    const e = sc.spawnEnemy(id, p.x, p.y, { aggro: true, alert: true, ...o });
    if (e) { e.tags?.add('a3_enc_spawn'); e.alertTo?.(sc.player); e.loot = e.loot && this.def.noLoot ? null : e.loot; this.spawned.push(e); G.fx('poof', sc, p.x, p.y, { size: 18 }); }
    return e;
  }
  spawnGroup(spec) {
    const R0 = this.def.spawnR ?? 300, a0 = rand() * TAU;
    let i = 0; for (const [id, n] of spec) for (let k = 0; k < n; k++, i++) {
      const a = a0 + i * 1.3, src = this.def.from ? this.def.from[i % this.def.from.length] : null;
      this.spawn(id, src ? this.at.x + src[0] : this.at.x + Math.cos(a) * R0, src ? this.at.y + src[1] : this.at.y + Math.sin(a) * R0 * .7);
    }
  }
  alive() { return this.spawned.filter(e => e && !e.dead); }
  update(dt, scene) {
    if (this.done) return;
    const d = this.def, p = scene.player; if (!p) return;
    if (d.flag && G.flag(d.flag) && this.t > .5) { this.done = true; this.dead = true; if (ENC.cur === this) ENC.cur = null; for (const e of scene.entities) if (e.encOwner === this) e.dead = true; return; }
    this.t += dt;
    const waves = d.waves || [];
    // waves: next one when its delay passes or the field is clear
    if (this.wave < waves.length) {
      const w = waves[this.wave], gate = w.after ?? (this.kind === 'waves' || this.kind === 'duel' ? 'clear' : 0);
      this.nextT -= dt;
      const ready = gate === 'clear' ? this.alive().length === 0 && this.nextT <= 0 : this.nextT <= 0;
      if (ready) { this.spawnGroup(w.spawn); if (w.say) say(w.say, w.who); this.wave++; this.nextT = typeof (waves[this.wave]?.after) === 'number' ? waves[this.wave].after : 1.2; }
    } else if (d.loopWaves && this.kind !== 'waves') { this.nextT -= dt; if (this.nextT <= 0 && this.alive().length < (d.cap ?? 6)) { const w = pick(waves); this.spawnGroup(w.spawn); this.nextT = d.loopWaves; } }
    switch (this.kind) {
      case 'waves': if (this.wave >= waves.length && this.alive().length === 0) this.win(); break;
      case 'duel': if (this.bossE && this.bossE.dead) this.win(); break;
      case 'survive': if (this.t >= d.time) this.win(); break;
      case 'defend': if (this.hpObj?.hp <= 0) this.fail('The ' + (d.defend?.name || 'objective') + ' was wrecked!'); else if (this.t >= d.time) this.win(); break;
      case 'hold': if (this.meter >= 1) this.win(); break;
      case 'chase': if (this.leader?.caught) this.win(); break;
      case 'tumbler': if (this.notches >= (d.notches || 3) && (!d.clearAfter || this.alive().length === 0)) this.win(); break;
      case 'loot': {
        const got = this.boxes.filter(b => b.opened).length;
        if (got >= this.boxes.length) this.win();
        else if (d.time && this.t >= d.time) { if (got >= (d.minBoxes ?? 1)) this.win(got); else this.fail('The train pulled out!'); }
        break;
      }
    }
    // abandoned: Hugh wandered off
    if (dist(p.x, p.y, this.at.x, this.at.y) > (d.leash ?? 1400)) this.fail('You left the fight.', true);
    try { d.tick?.(dt, scene, this); } catch (e) { console.error(e); }
  }
  win(extra) {
    if (this.done) return; this.done = true; this.dead = true; if (ENC.cur === this) ENC.cur = null;
    const d = this.def, sc = this.scene;
    for (const e of this.alive()) if (d.routOnWin !== false) { e.loot = null; e.takeHit?.({ dmg: 9999, kind: 'blunt', owner: sc.player, team: 'player', poise: 999 }, sc); }
    for (const e of sc.entities) if (e.encOwner === this) e.dead = true;
    G.sfx('victory'); if (d.winText !== false) G.toast(`✔ ${d.winText || d.title || 'Done!'}`, 2400);
    if (d.flag) G.flag(d.flag, true);
    setTimeout(() => { try { if (G.scene === sc) R.storyApi?.refreshNPCs?.(sc); } catch (e) { } }, 50);
    try { d.onWin?.(sc, this, extra); } catch (e) { console.error(e); }
    bus.emit('a3:enc:won', { id: d.id, extra });
  }
  fail(why, quiet) {
    if (this.done) return; this.done = true; this.dead = true; if (ENC.cur === this) ENC.cur = null;
    const sc = this.scene, d = this.def;
    for (const e of sc.entities) if (e.encOwner === this) e.dead = true;
    for (const e of this.alive()) { e.dead = true; G.fx('poof', sc, e.x, e.y, { size: 16 }); }
    if (!quiet) { G.toast(`✖ ${why} Try again.`, 3000); G.sfx('ui_close'); }
    try { d.onFail?.(sc, this); } catch (e) { console.error(e); }
    cooldown[d.id] = G.time + (quiet ? 1 : 4);
    bus.emit('a3:enc:failed', { id: d.id });
  }
  draw() { }
}
const cooldown = {};

// ---------------------------------------------------------------- pieces
class Defendable extends Actor {
  constructor(x, y, o) {
    super({ x, y, team: 'player', hp: o.hp ?? 400, maxHp: o.hp ?? 400, maxPoise: 999, poise: 999, mass: Infinity, knockResist: 1, r: o.r ?? 26, autoMove: false });
    this.name = o.name || 'Boiler'; this.look = o.look || 'boiler'; this.noLock = true; this.isProp = true; this.tags.add('a3_defend'); this.isA3Defend = true;
  }
  update(dt, scene) { this.tickActor(dt); this.vx = this.vy = 0; if (rand() < dt * 2) steamPuff(scene, this.x, this.y - 60, 1, 10, 40, 'rgba(240,240,250,.5)', 8); }
  die(scene) { this.hp = 0; G.fx('explosion', scene, this.x, this.y, { r: 60 }); G.sfx('explosion'); this.dead = true; }
  draw(ctx, scene) {
    const fl = this.flash > 0;
    rrect(ctx, -26, -64, 52, 64, 14, fl ? '#fff' : '#9a6a3a', 3); for (const y of [-50, -32, -14]) line(ctx, -26, y, 26, y, 2.5, '#6a4a2a');
    rrect(ctx, -9, -86, 18, 24, 3, '#5a5a66', 3); ellipse(ctx, 0, -40, 10, 10, '#e8e0d0', 2.5); line(ctx, 0, -40, 6 * Math.cos(scene.time * 3), -40 + 6 * Math.sin(scene.time * 3), 2, RED);
    const w = 70, f = clamp(this.hp / this.maxHp, 0, 1);
    rrect(ctx, -w / 2, -104, w, 9, 3, '#3a1a22', 2); ctx.fillStyle = f > .4 ? '#6ad06a' : RED; ctx.fillRect(-w / 2 + 2, -102, (w - 4) * f, 5);
    text(ctx, this.name, 0, -114, 11, PAPER);
  }
}
// enemies target the defended object too: steer them at it when Hugh is far
R.systems.push({ id: 'a3_defend_ai', update(dt, scene) {
  const obj = ENC.cur?.hpObj; if (!obj || obj.dead || ENC.cur.scene !== scene) return;
  for (const e of ENC.cur.alive()) { if (!e.ai || rand() > dt * 2) continue; const p = scene.player; if (p && dist(e.x, e.y, p.x, p.y) > dist(e.x, e.y, obj.x, obj.y) + 80) { e.ai.target = obj; e.ai.lastX = obj.x; e.ai.lastY = obj.y; e.ai.seen = true; } }
} });

class HoldZone extends Entity {
  constructor(enc) { super({ x: enc.at.x, y: enc.at.y, r: enc.def.radius ?? 70, body: false, solid: false, autoMove: false, layer: 0, shadow: false, team: 'neutral' }); this.enc = enc; this.encOwner = enc; this.in = false; }
  update(dt, scene) {
    const p = scene.player, d = this.enc.def; if (!p) return;
    this.in = dist(p.x, p.y, this.x, this.y) < this.r;
    if (this.in) this.enc.meter = Math.min(1, this.enc.meter + dt / d.time);
    else if (d.drain) this.enc.meter = Math.max(0, this.enc.meter - dt * d.drain / d.time);
    if (!this.in && d.leaveLine && rand() < dt * .5) hughSay(d.leaveLine, 6, 'leave' + d.id);
  }
  draw(ctx, scene) {
    const k = this.enc.meter, t = scene.time;
    ctx.save(); ctx.globalAlpha = .25 + (this.in ? .15 : 0); ellipse(ctx, 0, 0, this.r, this.r * .7, this.in ? TEAL : GOLD, 0); ctx.restore();
    ctx.save(); ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 30; ellipse(ctx, 0, 0, this.r, this.r * .7, null, 3, this.in ? TEAL : GOLD); ctx.restore();
    ctx.beginPath(); ctx.ellipse(0, 0, this.r + 6, this.r * .7 + 5, 0, -Math.PI / 2, -Math.PI / 2 + k * TAU); ctx.lineWidth = 5; ctx.strokeStyle = TEAL; ctx.stroke();
    if (this.enc.def.prop === 'soapbox') { rrect(ctx, -22, -18, 44, 18, 3, '#9a6a3a', 3); ctx.fillStyle = INK; ctx.font = '900 7px Nunito'; ctx.textAlign = 'center'; ctx.fillText('SOAP', 0, -6); }
    if (this.enc.def.prop === 'camera') { line(ctx, 60, 0, 52, -40, 3); line(ctx, 60, 0, 68, -40, 3); line(ctx, 60, 0, 60, -40, 3); rrect(ctx, 46, -62, 28, 22, 3, '#5a3a2a', 3); ellipse(ctx, 50, -51, 6, 6, '#3a3a4a', 2); }
  }
}

// the chase: an urchin who runs, ducks, and taunts; three hits (or one stagger) catches them
class Runner extends Actor {
  constructor(x, y, enc) {
    super({ x, y, team: 'enemy', hp: 9999, maxHp: 9999, maxPoise: 9999, poise: 9999, r: 11, speed: 210, friction: 10 });
    this.enc = enc; this.encOwner = enc; this.hits = 0; this.need = enc.def.hits ?? 3; this.caught = false; this.dodgeT = 0; this.noLock = false; this.name = enc.def.runnerName || 'Thimble Kid'; this.tags.add('a3_runner'); this.isA3Runner = true; this.wp = 0; this.home = { x, y };
    this.route = enc.def.route || [[0, 0]];
  }
  onBeforeHit(info) { if (this.caught) return { ignore: true }; return null; }
  takeHit(info, scene) {
    if (this.caught || !info || info.team === 'enemy') return null;
    if (this.dodgeT > 0) { scene.floatText(this.x, this.y - 40, 'DUCKED!', GOLD, 14, .8); return null; }
    this.hits++; this.flash = .15; this.dodgeT = .5; G.sfx('hit'); scene.floatText(this.x, this.y - 40, `${this.hits}/${this.need}`, GOLD, 16, .9);
    this.vx += Math.cos(info.angle ?? 0) * 200; this.vy += Math.sin(info.angle ?? 0) * 200;
    if (this.hits >= this.need) { this.caught = true; say(pick(['Oi! Leggo! Fine! FINE! I\'ll take you to her!', 'Caught fair and square, tin man. Mostly square.']), 'hugh'); G.sfx('victory'); }
    else if (rand() < .6) this.bubble = { text: pick(['Too slow, kettle!', 'Can\'t catch me, I\'m the Gingerbread Lad!', 'Nyeh!']), t: 1.6 };
    return { hit: true };
  }
  update(dt, scene) {
    this.tickActor(dt); if (this.dodgeT > 0) this.dodgeT -= dt; if (this.bubble) { this.bubble.t -= dt; if (this.bubble.t <= 0) this.bubble = null; }
    if (this.caught) { this.vx *= .8; this.vy *= .8; return; }
    const p = scene.player; if (!p) return;
    const d = dist(p.x, p.y, this.x, this.y);
    const wp = this.route[this.wp % this.route.length], tx = this.enc.at.x + wp[0], ty = this.enc.at.y + wp[1];
    if (dist(this.x, this.y, tx, ty) < 40) this.wp++;
    if (d < 260) { // flee along the route, away from Hugh
      const ax = tx - this.x, ay = ty - this.y, fx = this.x - p.x, fy = this.y - p.y, L1 = Math.hypot(ax, ay) || 1, L2 = Math.hypot(fx, fy) || 1;
      this.drive(ax / L1 + fx / L2 * 1.2, ay / L1 + fy / L2 * 1.2, this.speed * (d < 90 ? 1.1 : .95), dt, 10);
    } else this.drive(tx - this.x, ty - this.y, this.speed * .4, dt, 6);
    this.face = Math.atan2(this.vy, this.vx);
    if (this.enc.def.leash && d > 900) { this.x += (p.x - this.x) * .02; this.y += (p.y - this.y) * .02; }
  }
  draw(ctx, scene) {
    const t = scene.time, bob = Math.abs(Math.sin(t * 16)) * 3, fl = this.flash > 0;
    ellipse(ctx, 0, -14 - bob, 9, 11, fl ? '#fff' : '#6a5a4a', 2.5); ellipse(ctx, 0, -30 - bob, 8, 8, '#d8b090', 2.5);
    rrect(ctx, -9, -40 - bob, 18, 5, 2, '#4a4a4a', 2); line(ctx, -4, -4, -6, 0 - bob, 3); line(ctx, 4, -4, 6, 0 + bob, 3);
    ellipse(ctx, 7, -18 - bob, 4, 3, '#9ae0f0', 2); // Hugh's antenna, stolen
    if (this.caught) text(ctx, 'CAUGHT', 0, -56, 12, GOLD);
    else if (this.bubble) text(ctx, this.bubble.text, 0, -58, 11, PAPER);
  }
}

// the vault dial: press interact as the needle passes a gold notch
class TumblerVault extends Entity {
  constructor(x, y, enc) {
    super({ x, y, r: 24, body: true, solid: false, mass: Infinity, autoMove: false, layer: 1, team: 'neutral' }); this.enc = enc; this.encOwner = enc; this.a = 0; this.lockT = 0; this.notch = this.newNotch(); this.speed = 2.6;
    this.interact = { get label() { return `Crack the tumbler (${enc.notches}/${enc.def.notches || 3}): press on the gold`; }, range: 40, fn: (sc) => this.press(sc) };
  }
  newNotch() { return rand() * TAU; }
  update(dt) { if (this.lockT > 0) { this.lockT -= dt; return; } this.a = (this.a + dt * this.speed) % TAU; }
  press(sc) {
    if (this.lockT > 0) return;
    let d = Math.abs(((this.a - this.notch + Math.PI * 3) % TAU) - Math.PI);
    if (d < .32) { this.enc.notches++; G.sfx('coin'); sc.floatText(this.x, this.y - 60, '*click*', GOLD, 18, 1); this.notch = this.newNotch(); this.speed += .7; bus.emit('a3:tumbler', { ok: true }); if (this.enc.notches >= (this.enc.def.notches || 3)) hughSay('Click, click, CLICK. That\'s the sound of an account being closed.', 1, 'tumbler'); }
    else { this.lockT = 1.4; G.sfx('ui_close'); sc.floatText(this.x, this.y - 60, 'CLUNK (+5s)', RED, 16, 1); try { addHeat(3, 'tumbler'); } catch (e) { } this.enc.t -= 5; bus.emit('a3:tumbler', { ok: false }); hughSay(pick(['Bad tumble. Retumbling.', 'That was a practice click.', 'Fingers is judging me through the wall.']), 2, 'tumbmiss'); }
  }
  draw(ctx, scene) {
    rrect(ctx, -30, -70, 60, 70, 5, '#5a6a7a', 3); ellipse(ctx, 0, -36, 22, 22, '#9aa4b0', 3);
    ctx.beginPath(); ctx.arc(0, -36, 18, this.notch - .32, this.notch + .32); ctx.lineWidth = 7; ctx.strokeStyle = GOLD; ctx.stroke();
    line(ctx, 0, -36, Math.cos(this.a) * 18, -36 + Math.sin(this.a) * 18, 3, this.lockT > 0 ? RED : INK);
    for (let i = 0; i < (this.enc.def.notches || 3); i++) ellipse(ctx, -12 + i * 12, -78, 4, 4, i < this.enc.notches ? GOLD : '#3a3440', 2);
  }
}

// strongboxes: hold interact near them for N seconds (interrupted by getting hit or walking off)
class Strongbox extends Entity {
  constructor(x, y, enc, i) {
    super({ x, y, r: 18, body: true, solid: false, mass: Infinity, autoMove: false, layer: 1, team: 'neutral' }); this.enc = enc; this.encOwner = enc; this.i = i; this.opened = false; this.prog = 0; this.working = false;
    this.interact = { get label() { return 'Open the strongbox (stay close)'; }, range: 34, get hidden() { return this._h; }, fn: (sc, p) => { this.working = true; this.hp0 = p.hp; } };
  }
  get _h() { return this.opened || this.working; }
  update(dt, scene) {
    const p = scene.player; if (!p || this.opened) return;
    if (this.working) {
      if (dist(p.x, p.y, this.x, this.y) > 70 || p.hp < this.hp0 - 0.5) { this.working = false; this.prog = Math.max(0, this.prog - .25); hughSay('Interrupted! Rude.', 2, 'sbint'); return; }
      this.prog += dt / (this.enc.def.boxTime ?? 4);
      if (rand() < dt * 8) scene.particles.push({ x: this.x + (rand() - .5) * 20, y: this.y - 20, z: 10, vx: (rand() - .5) * 100, vy: -30, vz: 80, life: .4, max: .4, size: 3, color: GOLD, top: true });
      if (this.prog >= 1) { this.opened = true; this.working = false; G.sfx('coin'); G.fx('coins', scene, this.x, this.y - 20, { n: 12 }); try { this.enc.def.onBox?.(scene, this); } catch (e) { console.error(e); } }
    }
  }
  draw(ctx, scene) {
    rrect(ctx, -20, -30, 40, 30, 4, this.opened ? '#7a6a5a' : '#6a7488', 3); line(ctx, -20, -18, 20, -18, 2.5); ellipse(ctx, 0, -14, 5, 5, GOLD, 2);
    if (this.opened) { rrect(ctx, -18, -44, 36, 12, 3, '#5a6a7a', 2.5); }
    if (this.working || (this.prog > 0 && !this.opened)) { rrect(ctx, -24, -52, 48, 8, 3, INK, 0); ctx.fillStyle = GOLD; ctx.fillRect(-22, -50, 44 * this.prog, 4); }
  }
}

// ---------------------------------------------------------------- triggering from mission steps
function stepsWithEnc() {
  const api = R.storyApi; if (!api?.activeList) return [];
  const out = [];
  for (const m of api.activeList()) { const st = api.curStep(m); if (st?.enc && !G.flag(st.target)) out.push({ m, st }); }
  return out;
}
export function startEncounter(scene, def) {
  if (ENC.cur && !ENC.cur.dead && ENC.cur.scene === scene) return null;
  const at = (def.anchor && scene.anchors[def.anchor]) || def.at || scene.player;
  const e = new Encounter(def, scene, { x: at.x + (def.off?.[0] || 0), y: at.y + (def.off?.[1] || 0) });
  scene.add(e); return e;
}
let pollT = 0;
R.systems.push({
  id: 'a3_encounters',
  update(dt, scene) {
    if (!G.state || scene.kind !== 'world') return;
    if (ENC.cur && (ENC.cur.dead || ENC.cur.scene !== scene)) ENC.cur = null;
    if ((pollT -= dt) > 0) return; pollT = .3;
    if (ENC.cur) return;
    const p = scene.player; if (!p || p.dead) return;
    for (const { m, st } of stepsWithEnc()) {
      const def = st.enc, region = def.region || st.region || REGION; if (scene.regionId !== region) continue;
      const id = def.id || st.target; if (cooldown[id] > G.time) continue;
      const a = scene.anchors[def.anchor || st.anchor]; if (!a) continue;
      if (dist(p.x, p.y, a.x, a.y) > (def.trigger ?? 300)) continue;
      startEncounter(scene, { ...def, id, flag: st.target, anchor: def.anchor || st.anchor });
      break;
    }
  },
  drawWorld(ctx, scene) {
    const e = ENC.cur; if (!e || e.dead || e.scene !== scene || !e.def.darkness) return;
    ctx.save(); ctx.setTransform(G.dpr || 1, 0, 0, G.dpr || 1, 0, 0); drawDark(ctx, scene, e.def.darkness); ctx.restore();
  },
  drawScreen(ctx, scene) {
    const e = ENC.cur; if (!e || e.dead || e.scene !== scene) return;
    const d = e.def, W = G.w;
    let label = d.title || 'Encounter', prog = null, sub = '';
    switch (e.kind) {
      case 'survive': prog = e.t / d.time; sub = `Survive ${Math.max(0, Math.ceil(d.time - e.t))}s`; break;
      case 'defend': prog = e.t / d.time; sub = `Protect the ${d.defend?.name || 'objective'}: ${Math.max(0, Math.ceil(d.time - e.t))}s`; break;
      case 'hold': prog = e.meter; sub = d.holdLabel || 'Stay in the circle'; break;
      case 'waves': sub = `Wave ${Math.min(e.wave, (d.waves || []).length)}/${(d.waves || []).length} · ${e.alive().length} left`; break;
      case 'chase': sub = `Catch the ${e.leader?.name || 'runner'}: ${e.leader?.hits || 0}/${e.leader?.need || 3} hits`; break;
      case 'tumbler': prog = e.notches / (d.notches || 3); sub = 'Press F as the needle passes the gold notch'; break;
      case 'loot': { const got = e.boxes.filter(b => b.opened).length; prog = got / e.boxes.length; sub = `Strongboxes ${got}/${e.boxes.length}` + (d.time ? ` · ${Math.max(0, Math.ceil(d.time - e.t))}s` : ''); break; }
      case 'duel': sub = d.duelLabel || 'Defeat them'; break;
    }
    const w = Math.min(420, W * .5), x = W / 2 - w / 2, y = 64;
    rrect(ctx, x, y, w, prog != null ? 50 : 38, 8, 'rgba(27,20,38,.82)', 3);
    text(ctx, label.toUpperCase(), W / 2, y + 12, 14, GOLD, 'center', 'lucky');
    text(ctx, sub, W / 2, y + 28, 12, PAPER);
    if (prog != null) { rrect(ctx, x + 12, y + 38, w - 24, 7, 3, '#3a2a40', 0); ctx.fillStyle = TEAL; ctx.fillRect(x + 13, y + 39, (w - 26) * clamp(prog, 0, 1), 5); }
  },
});
// darkness with a lamp cone from Hugh's visor (and a halo around fires/lamps)
function drawDark(ctx, scene, k) {
  const W = G.w, H = G.h, p = scene.player; if (!p) return;
  const s = scene.worldToScreen(p.x, p.y - 30), z = scene.cam.zoom || 1, a = p.aim ?? p.face ?? 0;
  const cv = drawDark.cv || (drawDark.cv = document.createElement('canvas')); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  g.fillStyle = `rgba(6,4,10,${k})`; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, al = 1) => { const gr = g.createRadialGradient(x, y, r * .2, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${al})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  hole(s.x, s.y, 90 * z);
  g.beginPath(); g.moveTo(s.x, s.y); g.arc(s.x, s.y, 360 * z, a - .45, a + .45); g.closePath(); const gr = g.createRadialGradient(s.x, s.y, 20, s.x, s.y, 360 * z); gr.addColorStop(0, 'rgba(0,0,0,.95)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fill();
  for (const e of scene.entities) { if (e.dead) continue; if (e.tags?.has('a3_furnace') || e.style === 'fire' || e.look === 'lamp') { const q = scene.worldToScreen(e.x, e.y - 20); if (q.x > -200 && q.x < W + 200 && q.y > -200 && q.y < H + 200) hole(q.x, q.y, 110 * z, .8); } }
  g.globalCompositeOperation = 'source-over';
  ctx.drawImage(cv, 0, 0, W, H);
}
