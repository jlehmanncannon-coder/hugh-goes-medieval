// GRISTLEMAW THE UNPAID, rebuilt for the Muck Ages (design/combat/01-dark-ages.md section 6).
// Subclasses the base boss (we fish its class out of the registry factory) so all the art and
// framework stay; only the moveset, weak point and arena change. Every move calls the shared
// Boss helpers, so nothing here touches base modules.
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { Entity } from '../../core/entity.js';
import { Projectile } from '../../core/projectile.js';
import { clamp, dist, angleTo, angleDiff } from '../../core/math.js';
import { puffDraw } from '../../bosses/boss.js';
import { INK, GOLD, PAPER, TAU, ell, circ, poly, txt, rand, pickOne, A0, inBog } from './util.js';
import { inMuck, spawnMuck, Reeds, igniteNear } from './muck.js';
import { dropJunk, JunkProp, ThrownJunk } from './junk.js';

const RED = '#ff2a3a', YELLOW = '#ffec5c';
const hugh = (text) => { try { R.bark ? R.bark(text, { who: 'hugh', priority: true }) : G.toast(text); } catch (e) { G.toast(text); } };

// ------------------------------------------------------------------ arena pillars
export class Pillar extends Entity {
  constructor(x, y) {
    super({ x, y, r: 26, body: true, mass: Infinity, solid: false, autoMove: false, layer: 1, team: 'neutral' });
    this.tags.add('a0_pillar'); this.broken = false; this.cracked = false; this.chunks = 0; this.seed = rand(10);
  }
  crack() { if (!this.broken) this.cracked = true; }
  smash(scene) {
    if (this.broken) return; this.broken = true; this.body = false; this.chunks = 2;
    G.sfx('explosion', { vol: .6 }); scene.shake(10, .4); G.fx('dust', scene, this.x, this.y, { n: 30 });
    scene.floatText(this.x, this.y - 90, 'CRUMBLE', PAPER, 18, 1.2);
    for (let i = 0; i < 2; i++) { const a = rand(TAU); dropJunk(scene, this.x + Math.cos(a) * 46, this.y + Math.sin(a) * 30, 'pillar_chunk', 3, { x: Math.cos(a) * 120, y: Math.sin(a) * 90 }); }
  }
  // does this pillar stand between (sx,sy) and (px,py)?
  shields(sx, sy, px, py) {
    if (this.broken) return false;
    const dx = px - sx, dy = py - sy, L = dx * dx + dy * dy || 1, t = clamp(((this.x - sx) * dx + (this.y - sy) * dy) / L, 0, 1);
    if (t >= .98) return false;
    return (this.x - sx - dx * t) ** 2 + (this.y - sy - dy * t) ** 2 < (this.r + 10) ** 2;
  }
  draw(ctx) {
    if (this.broken) { ell(ctx, 0, 0, 30, 12, '#8a8274'); poly(ctx, [-24, 0, -18, -22, -4, -14, 6, -28, 20, -10, 24, 0], '#b8ae98'); return; }
    ell(ctx, 0, 0, 30, 12, '#7a7264');
    ctx.beginPath(); ctx.rect(-22, -120, 44, 120); ctx.fillStyle = '#c8bea8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(8, -120, 14, 120);
    for (let i = 1; i < 4; i++) { ctx.strokeStyle = 'rgba(27,20,38,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-22, -i * 30); ctx.lineTo(22, -i * 30); ctx.stroke(); }
    ctx.beginPath(); ctx.rect(-28, -132, 56, 14); ctx.fillStyle = '#d8cfb8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#5a8a3a'; ctx.beginPath(); ctx.ellipse(-12, -60, 8, 14, .3, 0, TAU); ctx.fill(); // moss
    if (this.cracked) { ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-6, -118); ctx.lineTo(4, -90); ctx.lineTo(-8, -64); ctx.lineTo(6, -30); ctx.moveTo(4, -90); ctx.lineTo(16, -80); ctx.stroke(); }
  }
}
const pillars = (sc) => sc.entities.filter(e => e instanceof Pillar && !e.dead);
const sheltered = (sc, sx, sy, px, py) => pillars(sc).some(p => p.shields(sx, sy, px, py));

// ------------------------------------------------------------------ hoard coins (pick up: +3 gold, cap 40 coins a fight)
class Coin extends Entity {
  constructor(x, y, boss) { super({ x, y, r: 8, body: false, solid: false, autoMove: false, layer: 0, team: 'neutral' }); this.boss = boss; this.t = 0; this.life = 40; }
  update(dt, sc) {
    this.t += dt; this.life -= dt; if (this.life <= 0) { this.dead = true; return; }
    const p = sc.player; if (!p || p.dead || this.t < .4) return;
    if ((p.x - this.x) ** 2 + (p.y - this.y) ** 2 < 26 * 26) {
      this.dead = true; const b = this.boss; b.coinsTaken = (b.coinsTaken || 0) + 1;
      if (b.coinsTaken <= 40) { G.give({ gold: 3 }, 'hoard'); sc.floatText(this.x, this.y - 20, '+3g', GOLD, 13, .8); G.sfx('coin', { vol: .4 }); }
      if (!b.dead && !b.dying && (b.coinsTaken === 1 || b.coinsTaken % 6 === 0)) b.say("That's my PENSION.", 1.6);
    }
  }
  draw(ctx, sc) { const b = Math.sin(sc.time * 5 + this.x) * 1.5; ell(ctx, 0, -2 + b, 7, 5, GOLD, 2); ctx.fillStyle = '#fff4b0'; ctx.fillRect(-2, -4 + b, 3, 2); }
}
function drawCoins(ctx) { for (let i = 0; i < 3; i++) ell(ctx, (i - 1) * 6, -14 - (i % 2) * 4, 6, 4, GOLD, 2); }
function drawRock(ctx) { ctx.save(); ctx.translate(0, -30); ctx.rotate(G.time * 6); poly(ctx, [-26, -8, -12, -26, 14, -22, 28, -2, 16, 22, -14, 24, -28, 8], '#c8bea8'); ctx.restore(); }

// ------------------------------------------------------------------ the boss
const LINES = {
  intro: [],
  hurt: ['Ow! My good scale!', 'Mind the hip!', "That's assault! On a pensioner!", 'Why are you APOLOGISING while you hit me?!'],
  hitPlayer: ['Back in my day, knights STAYED down.', 'Hah! Still got it.', 'Sorry, was that your face?', "Stop saying 'thank you for your patience'!"],
  stagger: ['Oh, my back... my BACK...', 'Give me a moment. Give me a moment.', 'Where are my spectacles...'],
  parried: ['Polite AND pointy. Rude.', 'Did you just... file that under "handled"?'],
  blocked: ["Lovely shield. I'll melt it later.", 'Is that a tin tray? Are you a tea trolley?'],
  phase2: ["Right. That's it. I'm getting the wings out."],
  phase3: ['Fine. FINE. One... last... nap...'],
  death: ["Oh, that's nice. Lying down's nice."],
};
const HUGH_TAUNTS = ['Have you tried lifting with your legs?', "I can recommend a barber-surgeon. Actually I can't, they're all terrible.", 'On a scale of one to ten, how would you rate your back pain?'];

function makeDef(base) {
  return {
    ...base, hp: 1700, poise: 260, poiseRegen: 20, armor: .1, r: 60, speed: 70, knockResist: 1,
    resist: { fire: 0, blunt: 1.1, slash: 1, pierce: .9, poise: 1 }, phases: [.6, .25], gap: [.95, .8, .75], idleDist: 110, zoom: .8,
    title: 'the Unpaid', defeatLine: 'Gristlemaw is resting his eyes. Permanently.', lines: LINES,
    moves: [
      { id: 'g_bite', w: 3, max: 160 },
      { id: 'g_tail', w: (b) => b.playerBehind() ? 7 : b.playerSide() ? 2 : .3, max: 200, cd: 2.2 },
      { id: 'g_stomp', w: 2, max: 280, cd: 3, maxPh: 2 },
      { id: 'g_buffet', w: 1.4, max: 240, cd: 7, maxPh: 2 },
      { id: 'g_breath', w: 2.2, min: 150, max: 420, cd: 5 },
      { id: 'g_kick', w: (b, d) => d > 300 ? 4 : 0, min: 280, cd: 6, maxPh: 2 },
      { id: 'g_air', w: 9, ph: 2, maxPh: 2, cd: 4, can: b => (b.groundCount || 0) >= 3 },
      { id: 'g_toss', w: 3, ph: 2, cd: 7, can: b => b.rubbleLeft() > 0 && b.phase === 2 },
      { id: 'g_hop', w: 1.5, ph: 3, min: 120, cd: 6 },
      { id: 'g_nap', w: 50, ph: 3, can: b => b.napT <= 0 },
      { id: 'g_inferno', w: 100, ph: 3, can: b => !b.infernoDone && b.hpFrac < .2 },
    ],
  };
}

let Base = null;
try { const probe = R.bosses.gristlemaw?.(null, 0, 0, {}); if (probe) Base = Object.getPrototypeOf(probe).constructor; } catch (e) { console.warn('[a0] gristlemaw probe failed', e); }

function defineMuckGristlemaw(Base) {
  return class MuckGristlemaw extends Base {
    constructor(scene, x, y, opts = {}) {
      super(scene, x, y, opts);
      const k = this.maxHp / 820, def = makeDef(this.def);
      this.def = def; this.lines = def.lines; this.title = def.title;
      this.maxHp = this.hp = Math.round(1700 * k);
      this.maxPoise = this.poise = 260; this.poiseRegen = 20; this.armor = .1; this.resist = { ...def.resist }; this.r = 60; this.speed = 70; this.knockResist = 1;
      this.phases = def.phases; this.backHits = []; this.napT = 6; this.groundCount = 0; this.coinsTaken = 0; this.a0 = true;
      this.loot = { gold: [800, 800], timber: [15, 15] };
    }
    get tm() { return this.phase >= 2 ? .9 : 1; }
    playerSide() { const p = this.target; if (!p) return false; const d = Math.abs(angleDiff(this.face, this.angP())); return d > 1.1 && d <= 2.1; }
    rubbleLeft() { return this.scene ? pillars(this.scene).reduce((s, p) => s + (p.broken ? p.chunks : 0), 0) : 0; }
    onAbort() { super.onAbort?.(); this.headDown = 0; this.napping = false; this.a0air = false; this.untargetable = false; }
    moveEnded() {
      super.moveEnded();
      this.headDown = 0; this.napping = false; this.a0air = false;
      if (this.lastMove === 'g_air') this.groundCount = 0; else if (this.lastMove !== 'g_toss') this.groundCount = (this.groundCount || 0) + 1;
      this.recoverT = Math.max(.5, this.recoverT);
    }
    pickMove() { // never the same move three times running
      const m = super.pickMove();
      if (m && m.id === this.lastMove && m.id === this.prevMove) { const alt = this.def.moves.find(x => x.id === 'g_bite' && x.id !== m.id) || null; this.prevMove = m.id; return alt || m; }
      this.prevMove = this.lastMove; return m;
    }
    update(dt, scene) {
      if (this.phase >= 3 && !this.co && !this.dying) this.napT -= dt;
      if (this.headDown > 0) this.headDown -= dt;
      const now = scene.time; this.backHits = this.backHits.filter(t => now - t < 3);
      super.update(dt, scene);
    }
    // ---- damage: bad back, head, airborne
    takeHit(info, scene) {
      if (this.dying || this.dead) return super.takeHit(info, scene);
      const pl = info.owner?.team === 'player';
      if (this.a0air && !info.projectile) return null; // only slings and yeeted junk reach him up there
      if (pl) {
        const sx = info.projectile ? info.projectile.x : info.owner.x, sy = info.projectile ? info.projectile.y : info.owner.y;
        const rear = Math.abs(angleDiff(this.face, angleTo(this.x, this.y, sx, sy))) > Math.PI * 2 / 3;
        if (info.projectile?.a0pillar) info = { ...info, poise: 150 };
        if (this.a0air && info.projectile) info = { ...info, poise: Math.max(info.poise || 0, 50) };
        if (rear && !this.a0air) {
          info = { ...info, dmg: (info.dmg || 0) * 1.25, poise: (info.poise ?? info.dmg ?? 0) * 1.5 };
          const n = info.snap ? (info.junkId === 'pillar_chunk' ? 3 : 2) : 1;
          for (let i = 0; i < n; i++) this.backHits.push(scene.time);
          if (info.snap) this.say('Who throws FURNITURE at a pensioner?', 1.8);
          if (this.backHits.length >= 3) { this.backHits.length = 0; this.later(0, () => this.owMyBack()); }
          else scene.floatText(this.x, this.y - 150, 'BACK ' + this.backHits.length + '/3', '#ffb02e', 14, .7);
        } else if (this.headDown > 0 && !rear) { info = { ...info, dmg: (info.dmg || 0) * 1.3 }; scene.floatText(this.x + Math.cos(this.face) * 90, this.y - 40, 'HEAD!', YELLOW, 15, .6); }
      }
      return super.takeHit(info, scene);
    }
    owMyBack() {
      if (this.dying || this.a0air || this.napping) return;
      this.abort(); this.exhaust(G.state?.tech?.muck_dragon_lore ? 1.7 : 1.2, 'Ow, my BACK!'); this.vis = { dizzy: 1, crouch: 1 };
      G.sfx('stagger'); this.scene.shake(6, .25); this.scene.floatText(this.x, this.y - 170, 'OW, MY BACK', '#ffb02e', 22, 1.2);
      A0().backStuns = (A0().backStuns || 0) + 1;
      if (A0().backStuns === 1) R.a0?.tip?.('back', 'BAD BACK: three hits from behind within 3 s stun him. A junk Snap counts as two. A Pillar Chunk counts as three.');
    }
    onParried(p, sc) { // Grumpy Bite is parryable: big poise hit
      if (this.moveName !== 'g_bite') return;
      this.poise -= 120; sc.floatText(this.x, this.y - 160, 'DECLINED', '#7ff6ff', 18, .9);
      if (this.poise <= 0) { this.poise = this.maxPoise; this.abort(); this.exhaust(1.4); }
    }

    *intro() {
      this.noStagger = true; this.invuln = 99; this.setPose('intro'); this.vis = { lid: 1 };
      const sk = A0().bossSeen; A0().bossSeen = true;
      this.say("Is it tribute day already? You're early. Nobody's ever early.", 2.6); yield 2.1;
      if (!sk) {
        hugh("Hello! I'm here about your account. I'd like to discuss restructuring your hoard."); yield 2.3;
        this.vis = { lid: .4 }; this.say("...You're a tin man.", 1.8); yield 1.5;
        hugh('Android. Same metal, better manners.'); yield 1.7;
      }
      this.vis = { lid: .2, hy: -10, crouch: 1 }; this.say("Oh, my back. Oh, my aching back. I'm going to have to eat you standing up.", 3); G.sfx('stagger', { vol: .4 }); yield 2.2;
      if (!sk) { hugh('I could recommend some stretches!'); yield 1.4; }
      this.vis = { hy: -16, jaw: 1 }; this.say('RAAAARGH.', 1.4); G.sfx('dragon_roar'); this.scene.shake(8, .6); this.ring(this.x, this.y, 220, '#fff4dc', .6); this.introT = 3.4;
      yield 1.0;
      this.vis = {}; this.invuln = 0; this.noStagger = false;
    }
    // ---------------- phase 1 moves
    *m_g_bite() {
      const tell = .8 * this.tm;
      this.tele(tell, 'bite_wind'); this.vis = { hx: -26, hy: -14, jaw: .3 };
      yield { t: tell, each: dt => { const p = this.target; if (p) this.faceToward(p.x, p.y, 2.5, dt); } };
      if (rand() < .4) this.say('Hold STILL.', 1);
      this.setPose('bite'); this.vis = { hx: 30, hy: 34, jaw: 1 }; G.sfx('swing_heavy');
      const a = this.face; this.vx += Math.cos(a) * 420; this.vy += Math.sin(a) * 420; // ~120 px lunge
      yield .05;
      this.hitArc(150, 70 / 180 * Math.PI + .3, 30, { off: 20, kind: 'pierce', knock: 320, poise: 40, unparryable: false });
      yield .1; this.vis = { hx: 34, hy: 44, jaw: .1 }; G.sfx('hit_heavy', { vol: .4 });
      this.headDown = 1.0; yield 1.0; // head rests on the ground: hit it
    }
    *m_g_tail() {
      const tell = .9 * this.tm;
      this.teleRed(tell, 'tail_wind'); this.vis = { tailA: Math.PI * .7, crouch: 1 }; this.say('Hrrmph.', .8);
      this.warnCone(this.x, this.y, this.face + Math.PI, 220 / 180 * Math.PI, 200, tell, { red: true });
      yield tell;
      this.setPose('tail'); G.sfx('swing_heavy'); const set = new Set(), back = this.face + Math.PI;
      yield { t: .22, each: (dt, k) => {
        this.vis = { tailA: Math.PI * .7 + k * Math.PI, crouch: 1 };
        const p = this.target; if (!p || set.has(p)) return;
        const d = dist(this.x, this.y, p.x, p.y), a = angleTo(this.x, this.y, p.x, p.y);
        if (d < 200 + p.r && d > 52 && Math.abs(angleDiff(back, a)) < 110 / 180 * Math.PI) // hugging his hips is safe
          this.scene.hit({ ...this.hitSpec({ dmg: 25, knock: 400, poise: 40, kind: 'blunt', unblockable: false, unparryable: true, set }), shape: 'circle', x: p.x, y: p.y, r: 2, srcX: this.x, srcY: this.y, guardCostMult: 2.4 });
      } };
      G.fx('dust', this.scene, this.x, this.y, { n: 16 });
      if (rand() < .3) this.say('Whoa. Room is spinning.', 1.2);
      this.vis = { dizzy: 1 }; yield .7;
    }
    *m_g_stomp() {
      const tell = .7 * this.tm;
      this.teleRed(tell, 'stomp_wind'); this.vis = { lift: 1 }; this.say('Ooh.', .8);
      yield tell;
      this.vis = { lift: -.2 }; G.sfx('hit_heavy'); this.scene.shake(6, .2); G.fx('dust', this.scene, this.x, this.y, { n: 14 });
      const set = new Set(), x = this.x, y = this.y; let rr = 0;
      this.scene.decals.push({ x, y, life: .55, max: .55, fade: .55, draw: (ctx, d) => { const k = 1 - d.life / d.max, r = 240 * Math.min(1, k / .9); ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 10; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.stroke(); } });
      yield { t: .5, each: (dt, k) => {
        rr = 240 * k; const p = this.target; if (!p || set.has(p)) return;
        const d = dist(x, y, p.x, p.y);
        if (Math.abs(d - rr) < 20 + p.r && !(p.invuln > 0)) this.scene.hit({ ...this.hitSpec({ dmg: 20, knock: 300, poise: 30, kind: 'blunt', set }), shape: 'circle', x: p.x, y: p.y, r: 2, srcX: x, srcY: y });
      } };
      this.say(pickOne(['*rubs knee*', 'Oh, the knee. The KNEE.', 'That one went right through me.']), 1);
      this.vis = { crouch: .6 }; yield .9;
    }
    *m_g_buffet() {
      const tell = .6 * this.tm;
      this.teleRed(tell, 'gust_wind'); this.vis = { spread: 1, flap: -.6 }; this.say('*creak*', .7);
      this.warnCircle(this.x, this.y, 220, tell, { red: true });
      yield tell;
      this.setPose('gust'); G.sfx('swing_heavy'); this.pushWave(220, 380);
      for (const j of this.scene.entities) if (j instanceof JunkProp && !j.dead && dist(j.x, j.y, this.x, this.y) < 240) {
        const a = angleTo(this.x, this.y, j.x, j.y); j.dead = true;
        const pr = new ThrownJunk({ x: j.x, y: j.y, team: 'wild', dmgMult: 1 }, j.junkId, j.dur, a);
        pr.owner = null; pr.team = 'wild'; pr.dmg = 8; pr.x = j.x; pr.y = j.y; pr.a0buffet = true; this.scene.add(pr);
      }
      yield { t: .3, each: () => { this.vis = { spread: 1, flap: Math.sin(this.t * 30) }; } };
      if (rand() < .5) { this.vis = {}; yield* this.m_g_breath(true); return; }
      yield .5;
    }
    *m_g_breath(chained) {
      const p0 = this.target; if (!p0) return;
      let aim = this.angP(); this.face = aim;
      const feint = this.phase >= 3 && !this.feintDone && rand() < .5;
      const tell = (chained ? .8 : 1.1) * this.tm;
      this.tele(tell, 'inhale'); this.vis = { hy: -18, hx: -10, chest: 1, cheeks: 1 };
      if (!feint) this.warnCone(this.x, this.y, aim, Math.PI / 3 + .7, 320, tell);
      G.sfx('fire', { vol: .3 });
      if (feint) {
        this.feintDone = true; yield .6; this.telegraph = 0;
        this.vis = { hy: -24, cheeks: 1, lid: .6 }; this.say('Ah... ahh...', .5); yield .3;
        this.vis = { hy: 16, jaw: 1 }; this.say('ACHOO!', 1); G.sfx('fire', { vol: .5 });
        this.breathTick(aim, .6, 160, 8, new Set());
        for (let i = 0; i < 14; i++) { const a = aim + rand(-.4, .4), s = rand(200, 380); this.scene.particles.push({ draw: puffDraw, x: this.x + Math.cos(aim) * 60, y: this.y - 40, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .5, max: .5, size: 10, grow: 1, color: '#ffb02e', drag: 2, top: true }); }
        yield .8; this.say('Ha! Got you. Wait, did I? My eyes aren\'t what they were.', 2.4); yield .8; return;
      }
      this.setPose('breath'); this.vis = { hy: 18, hx: 16, jaw: 1, chest: .6 };
      let tick = 0, patch = 0, swept = 0; const maxSweep = 40 / 180 * Math.PI;
      G.sfx('fire');
      yield { t: 1.6, each: (dt) => {
        const q = this.target; if (q && swept < maxSweep) { const want = angleTo(this.x, this.y, q.x, q.y), st = clamp(angleDiff(aim, want), -.45 * dt, .45 * dt); aim += st; swept += Math.abs(st); }
        this.face = aim; this.fireParticles(aim, 4);
        tick -= dt; if (tick <= 0) { tick = .2; this.breathTick(aim, Math.PI / 3, 320, 8); }
        patch -= dt; if (patch <= 0) { patch = .35; const d = rand(90, 300), a = aim + rand(-.4, .4), x = this.x + Math.cos(a) * d, y = this.y + Math.sin(a) * d; if (!sheltered(this.scene, this.x, this.y, x, y)) { this.hazard(x, y, 34, 3, { dps: 8 }); igniteNear(this.scene, x, y, 40); } }
      } };
      this.setPose('cough'); this.vis = { hy: 20, hx: 6, jaw: .5, cough: 1 };
      this.say(pickOne(['*HACK* ...smoke inhalation...', '*wheeze* ...I used to do that for an hour...', '*cough* ...wrong pipe...']), 1.4);
      yield 1.4;
    }
    fireParticles(aim, n) {
      for (let i = 0; i < n; i++) { const a = aim + (rand() - .5) * .9, s = 420 + rand() * 200; this.scene.particles.push({ draw: puffDraw, x: this.x + Math.cos(aim) * 60, y: this.y + Math.sin(aim) * 40, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: .55 + rand() * .2, max: .75, size: 12 + rand() * 14, grow: 1, color: rand() < .3 ? '#fff2a0' : rand() < .6 ? '#ffb02e' : '#ff5a2a', drag: 1.5, top: true }); }
    }
    // fire cone tick that respects pillars
    breathTick(aim, arc, len, dmg, set) {
      const sc = this.scene, p = this.target, hs = set || new Set();
      if (p && sheltered(sc, this.x, this.y, p.x, p.y)) hs.add(p);
      sc.hit({ ...this.hitSpec({ dmg, kind: 'fire', knock: 60, poise: 8 }), hitSet: hs, shape: 'arc', x: this.x, y: this.y, r: len, angle: aim, arc });
      for (const r of sc.entities) if (r instanceof Reeds && dist(r.x, r.y, this.x, this.y) < len && Math.abs(angleDiff(aim, angleTo(this.x, this.y, r.x, r.y))) < arc / 2) r.ignite();
    }
    *m_g_kick() {
      const tell = .6 * this.tm, p = this.target; if (!p) return;
      this.tele(tell, 'stomp_wind'); this.vis = { lift: .6, tailA: .5 }; yield tell;
      G.sfx('coin'); G.sfx('swing_heavy'); const base = this.angP(), n = 6 + (rand() * 3 | 0);
      this.vis = { lift: -.2 };
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * .16 + rand(-.05, .05);
        const pr = this.shoot({ angle: a, speed: rand(300, 380), dmg: 10, kind: 'blunt', r: 9, life: rand(.9, 1.3), color: GOLD, width: 6, knock: 100, poise: 10 });
        if (pr) { pr.draw = drawCoins; const old = pr.expire.bind(pr); pr.expire = (sc, imp) => { if (pr.dead) return; old(sc, imp); for (let c = 0; c < 2; c++) sc.add(new Coin(pr.x + rand(-14, 14), pr.y + rand(-10, 10), this)); }; }
      }
      yield .6;
    }
    // ---------------- phase 2: the air cycle
    *m_g_air() {
      this.noStagger = true;
      this.tele(.8 * this.tm, 'takeoff'); this.vis = { spread: 1, flap: 0, crouch: 1 }; G.fx('dust', this.scene, this.x, this.y, { n: 26 });
      yield .8 * this.tm;
      this.a0air = true; this.airborne = true; this.setPose('fly'); G.sfx('swing_heavy');
      this.say(pickOne(['Up we go... oof... UP we go...', 'Wheee... ow. Wheee.', 'Mind the gap. The gap is me.']), 1.6);
      if (!A0().tipAir) { A0().tipAir = true; R.a0?.tip?.('air', 'HE FLIES: melee can\'t reach him. Yeet junk (X) or use the sling. Bait the Belly Flop onto a muck pool.'); }
      yield { t: .7, each: (dt, k) => { this.z = 420 * k; this.vis = { spread: 1, flap: Math.sin(this.t * 14) }; } };
      for (let i = 0; i < 2 && this.target; i++) yield* this.strafe();
      yield* this.bellyFlop(true);
      this.noStagger = false;
    }
    *strafe() {
      const p = this.target; if (!p) return;
      const H = this.home, R0 = Math.min(this.arenaR, 330), a = angleTo(H.x, H.y, p.x, p.y) + (rand() < .5 ? 1 : -1) * Math.PI / 2 + rand(-.4, .4);
      const sx = H.x + Math.cos(a) * R0, sy = H.y + Math.sin(a) * R0;
      const ex = 2 * p.x - sx, ey = 2 * p.y - sy, ea = angleTo(sx, sy, ex, ey), L = Math.min(2 * R0, dist(sx, sy, ex, ey));
      const tx = sx + Math.cos(ea) * L, ty = sy + Math.sin(ea) * L;
      // glide to the edge
      yield { t: .7, each: (dt, k) => { this.x += (sx - this.x) * Math.min(1, dt * 6); this.y += (sy - this.y) * Math.min(1, dt * 6); this.vx = this.vy = 0; this.face = ea; this.vis = { spread: 1, flap: Math.sin(this.t * 14) }; } };
      this.tele(1.0 * this.tm, 'inhale'); this.vis = { spread: 1, chest: 1, cheeks: 1 };
      this.warnLine(sx, sy, tx, ty, 40, 1.0 * this.tm);
      yield 1.0 * this.tm;
      G.sfx('fire'); let tick = 0, drop = 0; const set = new Set();
      yield { t: .9, each: (dt, k) => {
        this.x = sx + (tx - sx) * k; this.y = sy + (ty - sy) * k; this.vx = this.vy = 0; this.face = ea; this.vis = { spread: 1, flap: Math.sin(this.t * 16), jaw: 1 };
        for (let i = 0; i < 3; i++) this.scene.particles.push({ draw: puffDraw, x: this.x + rand(-30, 30), y: this.y + rand(-16, 16), vx: rand(-40, 40), vy: rand(-40, 40), life: .5, max: .5, size: 14 + rand() * 12, grow: 1, color: rand() < .5 ? '#ffb02e' : '#ff5a2a', drag: 2 });
        tick -= dt; if (tick <= 0) { tick = .2; this.hitCircle(this.x, this.y, 40, 10, { kind: 'fire', knock: 60, poise: 10, set: new Set() }); }
        drop -= dt; if (drop <= 0) { drop = .09; this.hazard(this.x, this.y, 36, 4, { dps: 9 }); igniteNear(this.scene, this.x, this.y, 50); }
      } };
    }
    *bellyFlop(fromAir) {
      const p = this.target; if (!p) { this.z = 0; this.airborne = this.a0air = false; return; }
      if (!fromAir) { // phase 3: short hop
        this.tele(.5, 'takeoff'); this.vis = { spread: 1, crouch: 1 }; yield .5; this.a0air = true; this.airborne = true;
        yield { t: .35, each: (dt, k) => { this.z = 260 * k; this.vis = { spread: 1, flap: Math.sin(this.t * 14) }; } };
      }
      this.teleRed(1.2, 'fly'); let locked = false;
      this.scene.decals.push({ x: 0, y: 0, life: 1.2, max: 1.2, fade: .1, b: this, draw: (ctx, d) => { const b = d.b; ctx.save(); ctx.translate(b.x - d.x, b.y - d.y); const k = 1 - d.life / d.max; ctx.fillStyle = `rgba(20,8,20,${.15 + .25 * k})`; ctx.beginPath(); ctx.ellipse(0, 0, 160 * (.5 + .5 * k), 128 * (.5 + .5 * k), 0, 0, TAU); ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.ellipse(0, 0, 160, 128, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore(); } });
      yield { t: 1.2, each: (dt, k) => { const q = this.target; if (q && k < 1 - .4 / 1.2) this.moveToward(q.x, q.y, 300, dt, 6); else { this.vx = this.vy = 0; locked = true; } this.vis = { spread: 1, flap: Math.sin(this.t * 14) }; } };
      const z0 = this.z;
      yield { t: .16, each: (dt, k) => { this.z = z0 * (1 - k); this.vx = this.vy = 0; this.vis = { spread: .6, flap: -1 }; } };
      this.z = 0; this.airborne = false; this.a0air = false;
      this.hitCircle(this.x, this.y, 160, 35, { knock: 520, kind: 'blunt', unblockable: true, poise: 60 });
      this.scene.shake(18, .6); G.sfx('explosion'); G.fx('shockwave', this.scene, this.x, this.y, { r: 180 }); G.fx('dust', this.scene, this.x, this.y, { n: 30 });
      const x = this.x, y = this.y, set = new Set();
      this.scene.decals.push({ x, y, life: .5, max: .5, fade: .5, draw: (ctx, d) => { const k = 1 - d.life / d.max, r = 160 + 120 * k; ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 8; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .8, 0, 0, TAU); ctx.stroke(); } });
      for (const pl of pillars(this.scene)) if (!pl.broken && dist(pl.x, pl.y, x, y) < 190) pl.smash(this.scene);
      const bogged = !!inMuck(this.scene, x, y, 30);
      if (this.phase === 2 || !fromAir) spawnMuck(this.scene, x + rand(-20, 20), y + 30, 70);
      // the ring keeps going while he wheezes
      const ringStep = (k) => { const q = this.target; if (!q || set.has(q)) return; const d = dist(x, y, q.x, q.y), rr = 160 + 120 * k; if (Math.abs(d - rr) < 22 + q.r && !(q.invuln > 0)) this.scene.hit({ ...this.hitSpec({ dmg: 20, knock: 300, poise: 25, kind: 'blunt', set }), shape: 'circle', x: q.x, y: q.y, r: 2, srcX: x, srcY: y }); };
      if (bogged) {
        A0().bogs = (A0().bogs || 0) + 1;
        this.noStagger = false; this.exhaust(3.5, 'Not the mud. Not at my age.'); this.vis = { hy: 40, hx: 20, jaw: .2, crouch: 1, dizzy: 1 };
        this.scene.floatText(x, y - 170, 'BOGGED!', '#c8a070', 24, 1.4);
        for (let i = 0; i < 6; i++) { const k = (i + 1) / 6; this.later(k * .5, () => ringStep(k)); }
        if (A0().bogs === 1) setTimeout(() => hugh("Have you tried lifting with your legs?"), 600);
        return;
      }
      yield { t: .5, each: (dt, k) => ringStep(k) };
      this.setPose('cough'); this.vis = { hy: 26, cough: 1, crouch: 1 }; this.say(pickOne(['*wheeze*', 'Give me... a minute...', 'I felt that in my grandfather.']), 1.4);
      yield 1.5;
    }
    *m_g_hop() { this.noStagger = true; yield* this.bellyFlop(false); this.noStagger = false; }
    *m_g_toss() {
      const pl = pillars(this.scene).filter(p => p.broken && p.chunks > 0).sort((a, b) => dist(a.x, a.y, this.x, this.y) - dist(b.x, b.y, this.x, this.y))[0];
      if (!pl) return;
      this.setPose('walk');
      yield { t: 1.2, until: () => dist(this.x, this.y, pl.x, pl.y) < 110, each: dt => { this.moveToward(pl.x, pl.y, this.speed * 1.6, dt, 6); this.faceToward(pl.x, pl.y, 4, dt); } };
      pl.chunks--; this.tele(1.0 * this.tm, 'bite_wind'); this.vis = { hy: -30, jaw: .4, lift: .5 };
      yield { t: 1.0 * this.tm, each: dt => { const p = this.target; if (p) this.faceToward(p.x, p.y, 3, dt); } };
      const pr = this.shoot({ angle: this.angP(), speed: 260, dmg: 30, kind: 'blunt', r: 30, life: 2.4, color: '#c8bea8', width: 30, knock: 400, poise: 40, deflectable: true });
      if (pr) {
        pr.a0pillar = true; pr.draw = drawRock;
        const old = pr.expire.bind(pr); pr.expire = (sc, imp) => { if (pr.dead) return; old(sc, imp); G.fx('dust', sc, pr.x, pr.y, { n: 12 }); if (rand() < .5) dropJunk(sc, pr.x, pr.y, 'pillar_chunk', 3); };
      }
      this.say(pickOne(['Catch, tin man!', 'That pillar was older than YOU.', 'Load-bearing, my foot!']), 1.4);
      yield .8;
    }
    // ---------------- phase 3
    *m_g_nap() {
      this.napT = 15; this.napping = true;
      this.tele(1.0, 'idle'); this.vis = { lid: .6, jaw: 1, hy: -10 }; this.say('*YAAAWN*', 1); yield 1.0;
      this.say('Just... resting... my eyes...', 2.4); this.scene.floatText(this.x, this.y - 180, 'Zzz', '#a8e0ff', 30, 2.2);
      A0().nap = (A0().nap || 0) + 1; if (A0().nap === 1) { setTimeout(() => hugh("I'll keep it down."), 700); R.a0?.tip?.('nap', 'NAP: he is asleep and wide open. Critical hits while he snoozes. Don\'t stand at his face when he wakes.'); }
      let crits = 0, prevHp = this.hp;
      yield { t: 3, each: (dt) => {
        this.vis = { lid: 1, hy: 34, hx: 10, jaw: .2, crouch: 1 };
        if (this.hp < prevHp && !(this.riposteT > 0)) crits++;
        prevHp = this.hp; if (crits < 3) this.riposteT = Math.max(this.riposteT, .1);
        if (rand() < dt * 1.5) this.scene.floatText(this.x + 40, this.y - 160, 'z', '#a8e0ff', 18, 1.2);
      } };
      this.riposteT = 0; this.napping = false;
      this.tele(.4, 'roar', RED); this.vis = { jaw: 1, spread: 1, flap: 1 }; this.say('WHO-WHAT-WHERE?!', 1);
      yield .4;
      this.hitCircle(this.x + Math.cos(this.face) * 50, this.y + Math.sin(this.face) * 30, 90, 15, { knock: 380, kind: 'blunt', poise: 30 });
      G.sfx('swing_heavy'); this.scene.shake(5, .2); yield .4;
    }
    *m_g_inferno() {
      this.infernoDone = true; this.noStagger = true; this.invuln = 0;
      const H = this.home; this.setPose('walk');
      yield { t: 1.2, until: () => dist(this.x, this.y, H.x, H.y) < 40, each: dt => this.moveToward(H.x, H.y, this.speed * 2, dt, 6) };
      this.vx = this.vy = 0; this.face = Math.PI / 2;
      try { R.music?.stop?.(); } catch (e) {}
      this.tele(2.0, 'inhale', RED); this.vis = { hy: -30, chest: 1, cheeks: 1, spread: 1 }; this.say('One... last... BIG one...', 2);
      this.a0inferno = { t: 0, phase: 'in' }; G.sfx('fire', { vol: .4 });
      if (!A0().tipInferno) { A0().tipInferno = true; R.a0?.tip?.('inferno', 'INFERNO: hide under his wings, behind a standing pillar, or wear a Mud Coat. The muck pools were the hint all along.'); }
      yield { t: 2.0, each: (dt) => { this.a0inferno.t += dt; this.vis = { hy: -30, chest: 1, cheeks: 1, spread: 1 }; } };
      this.a0inferno.phase = 'out'; G.sfx('fire'); G.sfx('dragon_roar', { vol: .6 }); let tick = 0;
      yield { t: 3, each: (dt) => {
        this.vis = { hy: 10, jaw: 1, spread: 1, chest: .5 }; this.a0inferno.t += dt;
        const sc = this.scene;
        for (let i = 0; i < 6; i++) { const q = this.randomArenaPoint(0, this.arenaR); sc.particles.push({ draw: puffDraw, x: q.x, y: q.y, vx: rand(-30, 30), vy: -60, life: .6, max: .6, size: 18 + rand() * 18, grow: 1, color: rand() < .5 ? '#ffb02e' : '#ff5a2a', drag: 1 }); }
        tick -= dt; if (tick > 0) return; tick = .2;
        const p = this.target; if (!p) return;
        const safe = this.wingSpots().some(s => dist(s.x, s.y, p.x, p.y) < 52) || sheltered(sc, this.x, this.y, p.x, p.y);
        if (!safe) sc.hit({ ...this.hitSpec({ dmg: 12, kind: 'fire', knock: 0, poise: 6, unblockable: true }), hitSet: new Set(), shape: 'circle', x: p.x, y: p.y, r: 2, srcX: this.x, srcY: this.y, hazardNoBurn: false });
        for (const r of sc.entities) if (r instanceof Reeds && rand() < .1) r.ignite();
      } };
      this.a0inferno = null; try { R.music?.play?.('boss'); } catch (e) {}
      this.noStagger = false;
      this.setPose('cough'); this.vis = { cough: 1, hy: 24, crouch: 1 }; this.say('*HACK*... I think... I broke something... in my soul...', 2);
      this.exhaust(2.4);
    }
    wingSpots() { return [-1, 1].map(s => ({ x: this.x + s * 130, y: this.y + 20 })); }
    *onPhase(n) {
      this.vis = { hy: -28, jaw: 1, spread: 1, flap: 0 };
      if (n === 2) {
        yield .6; G.sfx('dragon_roar'); this.pushWave(240, 520);
        for (const p of pillars(this.scene)) p.crack();
        this.say("Right. That's it. I'm getting the wings out. I haven't used the wings since the Romans.", 3.4);
        yield { t: 2.6, each: () => { this.vis = { hy: -28, jaw: 1, spread: 1, flap: Math.sin(this.t * 20) * .5 }; } };
        hugh('Who are the Romans?'); yield 1.4;
        this.say('EXACTLY.', 1.4); yield 1.4;
        hugh('...Oh, those Romans. Sorry. Timezone.');
        this.groundCount = 3; // straight into the first air cycle
      } else {
        yield .4; G.sfx('dragon_roar', { vol: .7 }); this.pushWave(200, 400);
        yield { t: 1.6, each: () => { this.vis = { hy: 20, cough: 1, crouch: 1 }; } };
        this.napT = 4; hugh(pickOne(HUGH_TAUNTS));
      }
      this.vis = {};
    }
    *deathSeq() {
      this.setPose('dying'); this.vis = { hy: 20, jaw: .4, crouch: 1 };
      yield 1.0;
      this.say("Oh, that's nice. Lying down's nice. Take the gold. It was giving me a bad back anyway.", 3.4); yield 3.0;
      hugh('Thank you for your business. Would you rate this interaction one to five stars?'); yield 2.4;
      this.vis = { hy: 30, lid: .7 }; this.say('...Three.', 1.8); yield 1.6;
      hugh("I'll take it!"); yield 1.0;
      for (let i = 0; i < 3; i++) { this.vis = { hy: 30 + i * 8, jaw: .3, sway: i, lid: .8 }; G.fx('smoke', this.scene, this.x, this.y - 60, {}); yield .35; }
      this.say("I'll just... rest my eyes.", 2); this.setPose('dead'); this.scene.shake(10, .5); G.sfx('hit_heavy'); G.fx('dust', this.scene, this.x, this.y, { n: 40 });
      yield 1.2;
      setTimeout(() => hugh("...Resting. Permanently. I'll update his status."), 1500);
    }
    drawBoss(ctx, t, sc) {
      ctx.save(); try { super.drawBoss(ctx, t, sc); } finally { ctx.restore(); }
    }
    draw(ctx, scene) {
      super.draw(ctx, scene);
      // inferno: mark the safe spots under the wings
      if (this.a0inferno) { for (const s of this.wingSpots()) { const x = s.x - this.x, y = s.y - this.y, k = .6 + .4 * Math.sin(scene.time * 8); ctx.strokeStyle = `rgba(127,246,255,${k})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(x, y, 50, 36, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(127,246,255,.15)'; ctx.fill(); } }
      if (this.napping) txt(ctx, 'Zzz', 70, -210 - Math.sin(scene.time * 2) * 8, 22, '#a8e0ff');
    }
  };
}

let Muck = null;
if (Base) {
  try { Muck = defineMuckGristlemaw(Base); } catch (e) { console.warn('[a0] gristlemaw subclass failed', e); }
}
if (Muck) {
  const orig = R.bosses.gristlemaw;
  R.bosses.gristlemaw = (scene, x, y, opts = {}) => {
    const muck = scene?.regionId === 'bogmire' || G.state?.age === 0;
    if (!muck) return orig(scene, x, y, opts);
    try { return new Muck(scene, x, y, opts); } catch (e) { console.error('[a0] muck gristlemaw', e); return orig(scene, x, y, opts); }
  };
  R.a0.MuckGristlemaw = Muck;
}

// ------------------------------------------------------------------ arena dressing + junk respawn
const ARENA_JUNK = ['cartwheel', 'bell', 'stool', 'stool'];
R.a0.dressArena = function (scene) {
  const A = scene.world?.arena; if (!A || A.bossId !== 'gristlemaw' && scene.regionId !== 'bogmire') return;
  const c = A.center; if (!c) return;
  scene.a0arena = { x: c.x, y: c.y, r: (A.r || 8) * 40, junkT: 25 };
  for (const [dx, dy] of [[-150, 60], [150, 60]]) scene.add(new Pillar(c.x + dx, c.y + dy));
  for (const [dx, dy] of [[0, 190], [-210, -70], [210, -70]]) spawnMuck(scene, c.x + dx, c.y + dy, 55);
  for (const [dx, dy] of [[-250, 120], [250, 120], [-200, -200], [200, -200]]) { const x = c.x + dx, y = c.y + dy; if (!scene.map.walkBlocked(x, y)) scene.add(new Reeds(x, y)); }
  ARENA_JUNK.forEach((id, i) => { const a = i / 4 * TAU + .6; dropJunk(scene, c.x + Math.cos(a) * 120, c.y + 40 + Math.sin(a) * 90, id); });
};
R.systems.push({
  id: 'a0_arena', update(dt, sc) {
    const A = sc.a0arena; if (!A || !sc.boss || sc.boss.kind !== 'gristlemaw' || sc.boss.dying) return;
    A.junkT -= dt; if (A.junkT > 0) return; A.junkT = 25;
    const n = sc.entities.filter(e => e instanceof JunkProp && !e.dead && dist(e.x, e.y, A.x, A.y) < A.r).length;
    if (n >= 5) return;
    const id = pickOne(['stool', 'stool', 'cabbage', 'bell', 'cartwheel', 'ham']), a = rand(TAU), r = rand(60, A.r - 70);
    const j = dropJunk(sc, A.x + Math.cos(a) * r, A.y + Math.sin(a) * r * .8, id);
    if (j) { G.fx('dust', sc, j.x, j.y, { n: 8 }); sc.floatText(j.x, j.y - 30, 'Fresh junk!', PAPER, 12, 1); }
  },
  drawScreen(ctx, sc) {
    const b = sc.boss; if (!b?.a0inferno) return;
    const I = b.a0inferno, k = I.phase === 'in' ? Math.min(1, I.t / 2) * .25 : .3 + .08 * Math.sin(sc.time * 20);
    ctx.fillStyle = `rgba(255,120,30,${k})`; ctx.fillRect(0, 0, G.w, G.h);
  },
});
// count deaths to the dragon (story hints use it)
bus.on('player:died', ({ scene } = {}) => { const sc = scene || G.scene; if (sc?.boss?.kind === 'gristlemaw' && inBog(sc)) A0().bossDeaths = (A0().bossDeaths || 0) + 1; });
// the dragon scale key item
bus.on('boss:defeated', ({ id } = {}) => { if (id === 'gristlemaw' && G.state?.age === 0) { G.flag('muck_scale', true); A0().scale = 1; setTimeout(() => G.toast?.('Key item: Dragon Scale (muck_scale). Smiths will want this later.'), 3600); } });
