// The game object G: state, loop, scenes, money helpers, hitstop & time scale.
import { R } from './registry.js';
import { bus } from './bus.js';
import { input, attachInput, pollGamepad } from './input.js';

export const STEP = 1 / 60; // fixed simulation step (seconds)
export const G = {
  canvas: null, ctx: null, w: 0, h: 0, dpr: 1,
  state: null,          // persisted save data (see save.js newState)
  scene: null,          // active scene: { update(dt), draw(ctx), enter?(), exit?() }
  bus, input, R,
  time: 0,              // seconds of simulated time since boot
  realTime: 0,
  timeScale: 1,         // slow-mo
  hitstopT: 0,          // seconds of frozen simulation left
  paused: false,        // set by modal overlays
  modalCount: 0,
  settings: { shake: 1, volume: .7, music: .5, showDamage: true },

  setScene(scene) {
    if (this.scene?.exit) this.scene.exit();
    this.scene = scene; input.clear();
    if (scene.enter) scene.enter();
    bus.emit('scene:changed', scene);
  },
  hitstop(seconds) { this.hitstopT = Math.max(this.hitstopT, seconds); },
  slowmo(scale, seconds) { this.timeScale = scale; this._slowT = seconds; },
  pushModal() { this.modalCount++; this.paused = true; input.clear(); },
  popModal() { this.modalCount = Math.max(0, this.modalCount - 1); this.paused = this.modalCount > 0; input.clear(); },

  // ---- wallet / resources ----
  // cost/bundle objects look like { gold: 100, iron: 3 }
  give(bundle, reason = '') {
    if (!bundle) return;
    const s = this.state;
    for (const k in bundle) { const v = bundle[k]; if (!v) continue;
      if (k === 'gold') s.gold = Math.max(0, s.gold + v); else s.res[k] = Math.max(0, (s.res[k] || 0) + v);
      if (v > 0) s.stats.earned[k] = (s.stats.earned[k] || 0) + v; }
    bus.emit('wallet:changed', { bundle, reason });
  },
  canAfford(cost) { if (!cost) return true; const s = this.state; for (const k in cost) { const have = k === 'gold' ? s.gold : (s.res[k] || 0); if (have < cost[k]) return false; } return true; },
  spend(cost, reason = '') { if (!this.canAfford(cost)) return false; const neg = {}; for (const k in cost) neg[k] = -cost[k]; this.give(neg, reason); return true; },
  has(resource) { return resource === 'gold' ? this.state.gold : (this.state.res[resource] || 0); },
  flag(name, value) { if (value === undefined) return this.state.flags[name]; this.state.flags[name] = value; bus.emit('flag:set', { name, value }); },
  get age() { return this.state?.age ?? 0; },
  get ageDef() { return R.ages[this.age]; },
  toast(msg, ms) { R.screens.toast?.open({ msg, ms }); },
  sfx(key, opts) { try { R.sfx[key]?.(opts); } catch (e) {} },
  fx(key, scene, x, y, opts) { try { R.fx[key]?.(scene || this.scene, x, y, opts || {}); } catch (e) { console.error(e); } },
};

export function boot(canvas) {
  G.canvas = canvas; G.ctx = canvas.getContext('2d');
  attachInput(canvas);
  const resize = () => { G.dpr = Math.min(devicePixelRatio || 1, 2); G.w = canvas.clientWidth; G.h = canvas.clientHeight; canvas.width = G.w * G.dpr; canvas.height = G.h * G.dpr; bus.emit('resize'); };
  addEventListener('resize', resize); resize();
  let last = performance.now(), acc = 0;
  const frame = now => {
    requestAnimationFrame(frame);
    let dt = Math.min(.1, (now - last) / 1000); last = now; G.realTime += dt;
    pollGamepad();
    if (G._slowT > 0) { G._slowT -= dt; if (G._slowT <= 0) G.timeScale = 1; }
    if (!G.paused) {
      if (G.hitstopT > 0) { G.hitstopT -= dt; }
      else {
        acc += dt * G.timeScale;
        let n = 0;
        while (acc >= STEP && n++ < 6) { try { G.scene?.update(STEP); } catch (e) { reportError(e); } G.time += STEP; if (G.state) G.state.stats.playTime += STEP; input.endFrame(); }
        if (n >= 6) acc = 0;
      }
    } else { acc = 0; try { G.scene?.updatePaused?.(dt); } catch (e) { reportError(e); } input.endFrame(); }
    const ctx = G.ctx; ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    try { G.scene?.draw(ctx); } catch (e) { reportError(e); }
  };
  requestAnimationFrame(frame);
}
let errCount = 0;
function reportError(e) { if (errCount++ < 20) console.error(e); bus.emit('error', e); }
