// Audio: WebAudio-synthesized SFX (R.sfx) and procedural looping music (R.music). No external files.
// Audio starts on the first user gesture (browsers block autoplay). Honors G.settings.volume / G.settings.music.
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { makeRng, hashStr } from '../core/math.js';

let ac = null, master, comp, sfxBus, musicBus, musicTone, noiseBuf, crunch;
const rnd = (a, b) => a + Math.random() * (b - a);
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

function ensure() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { ac = new AC({ latencyHint: 'interactive' }); } catch { return null; }
  comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .2;
  master = ac.createGain(); master.connect(comp); comp.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.connect(master);
  musicTone = ac.createBiquadFilter(); musicTone.type = 'lowpass'; musicTone.frequency.value = 9000;
  musicBus = ac.createGain(); musicBus.connect(musicTone); musicTone.connect(master);
  const len = ac.sampleRate * 1.5; noiseBuf = ac.createBuffer(1, len, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  crunch = ac.createWaveShaper(); const curve = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 4) * .8; } crunch.curve = curve; crunch.connect(sfxBus);
  applyVolume();
  return ac;
}
export function applyVolume() {
  if (!ac) return; const s = G.settings, t = ac.currentTime;
  master.gain.setTargetAtTime(Math.max(0, s.volume ?? .7), t, .03);
  musicBus.gain.setTargetAtTime(Math.max(0, s.music ?? .5) * .55, t, .05);
}
const running = () => ac && ac.state === 'running';

function unlock() {
  if (!ensure()) return;
  if (ac.state !== 'running') ac.resume().then(() => { if (want && !cur) startTrack(want); }).catch(() => {});
  else if (want && !cur) startTrack(want);
}
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'touchend', 'mousedown']) addEventListener(ev, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });

// ---------------- primitives ----------------
function out(dest) { return dest || sfxBus; }
/** oscillator with pitch slide and gain envelope */
function tone({ type = 'sine', f = 440, f2, dur = .15, vol = .3, t = 0, a = .004, curve = 'exp', dest, detune = 0, lp, q = 1, vib }) {
  const T = ac.currentTime + t;
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, T); o.detune.value = detune;
  if (f2) { if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), T + dur); else o.frequency.linearRampToValueAtTime(f2, T + dur); }
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(vol, T + a); g.gain.exponentialRampToValueAtTime(.0001, T + dur);
  let node = o;
  if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; fl.Q.value = q; o.connect(fl); node = fl; }
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(T); l.stop(T + dur + .05); }
  node.connect(g); g.connect(out(dest)); o.start(T); o.stop(T + dur + .05);
  return o;
}
/** filtered noise burst with optional filter sweep */
function noise({ dur = .2, vol = .3, t = 0, type = 'lowpass', f = 2000, f2, q = 1, a = .002, dest, decay = 'exp' }) {
  const T = ac.currentTime + t;
  const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rnd(.9, 1.1);
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, T); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f2), T + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(vol, T + a);
  if (decay === 'exp') g.gain.exponentialRampToValueAtTime(.0001, T + dur); else { g.gain.setValueAtTime(vol, T + dur * .7); g.gain.linearRampToValueAtTime(.0001, T + dur); }
  s.connect(fl); fl.connect(g); g.connect(out(dest)); s.start(T, Math.random() * .5); s.stop(T + dur + .05);
}
const metal = (base, t = 0, vol = .12, dur = .35, dest) => { for (const r of [1, 2.41, 3.76, 5.2]) tone({ type: r === 1 ? 'triangle' : 'square', f: base * r * rnd(.99, 1.01), dur: dur / Math.sqrt(r), vol: vol / r, t, dest, lp: 7000 }); };

// ---------------- SFX ----------------
const last = {};
const SFX = {
  swing(o) { const p = rnd(.9, 1.15) * (o.pitch || 1); noise({ dur: .16, vol: .32, type: 'bandpass', f: 700 * p, f2: 2600 * p, q: 1.4, a: .03 }); },
  swing_heavy(o) { const p = rnd(.9, 1.1) * (o.pitch || 1); noise({ dur: .3, vol: .42, type: 'bandpass', f: 300 * p, f2: 1500 * p, q: 1.2, a: .06 }); tone({ f: 90, f2: 50, dur: .25, vol: .18, a: .05 }); },
  hit(o) { const p = rnd(.9, 1.15); tone({ f: 190 * p, f2: 60, dur: .12, vol: .55 }); noise({ dur: .08, vol: .45, f: 3200, f2: 500 }); noise({ dur: .02, vol: .3, type: 'highpass', f: 4000 }); },
  hit_heavy() { tone({ f: 140, f2: 38, dur: .3, vol: .7, dest: crunch }); noise({ dur: .22, vol: .55, f: 2200, f2: 200, dest: crunch }); noise({ dur: .04, vol: .35, type: 'highpass', f: 3000 }); },
  block() { metal(rnd(480, 560), 0, .14, .35); noise({ dur: .05, vol: .3, type: 'highpass', f: 2500 }); },
  parry() { metal(rnd(1100, 1250), 0, .16, .6); tone({ type: 'triangle', f: 900, f2: 2600, dur: .25, vol: .12 }); noise({ dur: .3, vol: .12, type: 'highpass', f: 6000 }); },
  dodge() { noise({ dur: .18, vol: .22, type: 'bandpass', f: 1800, f2: 600, q: .8, a: .02 }); },
  step() { noise({ dur: .045, vol: .08, f: rnd(300, 520), q: 2 }); },
  hurt() { tone({ type: 'square', f: 720, f2: 260, dur: .16, vol: .13, lp: 2400 }); SFX.hit({}); },
  death() { tone({ type: 'sawtooth', f: 700, f2: 40, dur: 1.2, vol: .22, lp: 1800 }); tone({ type: 'square', f: 350, f2: 25, dur: 1.2, vol: .1, t: .05, lp: 900 }); noise({ dur: .5, vol: .2, f: 1200, f2: 100, t: .1 }); },
  heal() { [0, 4, 7, 12, 16].forEach((s, i) => tone({ type: 'sine', f: mtof(72 + s), dur: .35, vol: .14, t: i * .06 })); noise({ dur: .5, vol: .05, type: 'highpass', f: 7000, a: .2 }); },
  gunshot(o) { const p = (o.pitch || 1) * rnd(.92, 1.08); noise({ dur: .14, vol: .7, f: 5000 * p, f2: 700, dest: crunch }); tone({ f: 170 * p, f2: 45, dur: .14, vol: .5 }); noise({ dur: .35, vol: .12, type: 'bandpass', f: 900, f2: 300, t: .03 }); },
  gunshot_heavy(o) { const p = (o.pitch || 1) * rnd(.92, 1.05); noise({ dur: .3, vol: .9, f: 3500 * p, f2: 200, dest: crunch }); tone({ f: 110 * p, f2: 30, dur: .35, vol: .75, dest: crunch }); noise({ dur: .8, vol: .16, type: 'bandpass', f: 600, f2: 120, t: .05 }); },
  reload() { noise({ dur: .03, vol: .35, type: 'highpass', f: 2500 }); noise({ dur: .12, vol: .15, type: 'bandpass', f: 1200, f2: 2400, t: .08, q: 3 }); noise({ dur: .035, vol: .4, type: 'highpass', f: 2000, t: .26 }); tone({ type: 'square', f: 1400, dur: .03, vol: .06, t: .26 }); },
  empty() { noise({ dur: .025, vol: .35, type: 'highpass', f: 3000 }); tone({ type: 'square', f: 1800, dur: .02, vol: .05 }); },
  bow() { tone({ type: 'triangle', f: 240, f2: 170, dur: .22, vol: .3 }); noise({ dur: .12, vol: .2, type: 'bandpass', f: 1500, f2: 3000, q: 2 }); },
  laser(o) { const p = (o.pitch || 1) * rnd(.95, 1.08); tone({ type: 'square', f: 1700 * p, f2: 180, dur: .2, vol: .16, lp: 5000 }); tone({ type: 'sawtooth', f: 2300 * p, f2: 300, dur: .14, vol: .08 }); },
  plasma() { tone({ type: 'sawtooth', f: 220, f2: 900, dur: .3, vol: .2, lp: 1800, q: 6, vib: [24, 40] }); noise({ dur: .25, vol: .18, type: 'bandpass', f: 600, f2: 3000, q: 3 }); tone({ f: 80, f2: 40, dur: .25, vol: .35 }); },
  explosion(o) { const k = o.big ? 1.4 : 1; noise({ dur: 1.3 * k, vol: .9, f: 1400, f2: 80, dest: crunch }); tone({ f: 90, f2: 25, dur: .9 * k, vol: .9, dest: crunch }); noise({ dur: .08, vol: .5, type: 'highpass', f: 1500 }); for (let i = 0; i < 5; i++) noise({ dur: .05, vol: .12, type: 'bandpass', f: rnd(800, 3000), q: 4, t: rnd(.15, .7) }); },
  fire() { noise({ dur: .6, vol: .25, type: 'bandpass', f: 900, f2: 400, q: .7, a: .08 }); for (let i = 0; i < 6; i++) noise({ dur: .02, vol: .18, type: 'highpass', f: 3000, t: rnd(0, .5) }); },
  roar(o) { const p = (o.pitch || 1) * rnd(.9, 1.1); tone({ type: 'sawtooth', f: 160 * p, f2: 85 * p, dur: .8, vol: .3, a: .08, lp: 1400, vib: [9, 14], dest: crunch }); noise({ dur: .8, vol: .3, f: 900, f2: 300, a: .1 }); },
  dragon_roar() { for (const d of [0, 7, -5]) tone({ type: 'sawtooth', f: 110 + d, f2: 52, dur: 1.7, vol: .28, a: .15, lp: 1100, q: 3, vib: [7, 9], dest: crunch }); noise({ dur: 1.6, vol: .45, f: 1600, f2: 200, a: .2, dest: crunch }); tone({ f: 60, f2: 30, dur: 1.4, vol: .5, a: .1 }); },
  coin(o) { const n = Math.min(4, Math.max(1, Math.round((o.n || 1) / 4))); for (let i = 0; i < n; i++) { const t = i * .07 + rnd(0, .03); tone({ type: 'square', f: 1976, dur: .07, vol: .06, t, lp: 6000 }); tone({ type: 'square', f: 2637, dur: .22, vol: .06, t: t + .06, lp: 6000 }); } },
  pickup() { tone({ type: 'square', f: 660, f2: 1320, dur: .12, vol: .08, lp: 4000, curve: 'lin' }); tone({ type: 'sine', f: 1320, dur: .15, vol: .1, t: .08 }); },
  ui_click() { tone({ type: 'sine', f: 1100, f2: 700, dur: .05, vol: .16 }); noise({ dur: .015, vol: .1, type: 'highpass', f: 5000 }); },
  ui_open() { tone({ type: 'triangle', f: mtof(72), dur: .08, vol: .14 }); tone({ type: 'triangle', f: mtof(79), dur: .14, vol: .14, t: .06 }); },
  ui_close() { tone({ type: 'triangle', f: mtof(79), dur: .08, vol: .12 }); tone({ type: 'triangle', f: mtof(72), dur: .12, vol: .12, t: .06 }); },
  research() { [0, 7, 12, 16, 19, 24].forEach((s, i) => { tone({ type: 'sine', f: mtof(67 + s), dur: .5, vol: .12, t: i * .07 }); tone({ type: 'triangle', f: mtof(79 + s), dur: .2, vol: .04, t: i * .07 }); }); noise({ dur: .8, vol: .05, type: 'highpass', f: 8000, a: .3 }); },
  levelup() { [[0, 0], [4, .1], [7, .2], [12, .3]].forEach(([s, t]) => tone({ type: 'square', f: mtof(72 + s), dur: .16, vol: .08, t, lp: 3500 })); for (const s of [0, 4, 7, 12]) tone({ type: 'sawtooth', f: mtof(72 + s), dur: .9, vol: .05, t: .42, lp: 3000, a: .02 }); tone({ type: 'sine', f: mtof(48), dur: .9, vol: .2, t: .42 }); },
  crime_alarm() { for (let i = 0; i < 4; i++) metal(i % 2 ? 660 : 880, i * .22, .12, .3); },
  whistle() { tone({ type: 'sine', f: 2500, f2: 2600, dur: .65, vol: .16, a: .02, vib: [32, 140], curve: 'lin' }); noise({ dur: .6, vol: .05, type: 'bandpass', f: 2600, q: 5 }); },
  stagger() { tone({ type: 'sine', f: 420, f2: 140, dur: .45, vol: .25, vib: [14, 30] }); tone({ type: 'triangle', f: 1600, f2: 1300, dur: .3, vol: .05, t: .1, vib: [10, 60] }); },
  riposte() { SFX.hit_heavy(); metal(1500, .02, .12, .5); tone({ type: 'sawtooth', f: 400, f2: 1600, dur: .18, vol: .08, lp: 4000 }); },
  boss_intro() { tone({ f: 70, f2: 34, dur: 1.6, vol: .8, dest: crunch }); noise({ dur: 1.8, vol: .22, type: 'highpass', f: 2500, f2: 8000, a: 1.2, decay: 'lin' }); for (const s of [0, 3, 7, 12]) tone({ type: 'sawtooth', f: mtof(40 + s), dur: 2, vol: .09, a: .05, lp: 900 }); for (const s of [0, 1]) tone({ type: 'sawtooth', f: mtof(52 + s * 6), dur: .9, vol: .07, t: .9, lp: 1500 }); },
  victory() { const seq = [[0, 0, .14], [4, .13, .14], [7, .26, .14], [12, .39, .5]]; for (const [s, t, d] of seq) { tone({ type: 'square', f: mtof(72 + s), dur: d, vol: .08, t, lp: 3000 }); tone({ type: 'triangle', f: mtof(60 + s), dur: d, vol: .1, t }); } for (const s of [0, 4, 7, 12, 16]) tone({ type: 'sawtooth', f: mtof(60 + s), dur: 1.5, vol: .05, t: .55, lp: 2500 }); },
};
for (const k in SFX) R.sfx[k] = (o = {}) => {
  if (!running()) return;
  const now = performance.now(); if (now - (last[k] || 0) < (o.gap ?? 35)) return; last[k] = now;
  try { SFX[k](o || {}); } catch (e) { /* never let audio break gameplay */ }
};

// ---------------- Music ----------------
const MODES = { ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], lydian: [0, 2, 4, 6, 7, 9, 11] };

// generic subtractive voice
function synth(dest, t, m, dur, vel, { osc = [['sawtooth', 1, 0, 1]], a = .005, d = .2, s = .5, r = .1, lp = 3000, lpEnd, lpT = .2, q = 1, vib } = {}) {
  const f = mtof(m), g = ac.createGain(), fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.Q.value = q;
  fl.frequency.setValueAtTime(lp, t); if (lpEnd) fl.frequency.setTargetAtTime(lpEnd, t + a, lpT);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel, t + a); g.gain.setTargetAtTime(vel * s, t + a, d); g.gain.setTargetAtTime(.0001, t + dur, r);
  fl.connect(g); g.connect(dest);
  const end = t + dur + r * 6;
  for (const [type, ratio, det, gv] of osc) { const o = ac.createOscillator(); o.type = type; o.frequency.value = f * ratio; o.detune.value = det; let n = o; if (gv !== 1) { const og = ac.createGain(); og.gain.value = gv; o.connect(og); n = og; } n.connect(fl); if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.detune); l.start(t); l.stop(end); } o.start(t); o.stop(end); }
}
const INST = {
  lute: (o, t, m, d, v) => synth(o, t, m, d, v * .5, { osc: [['sawtooth', 1, 0, 1], ['triangle', 2, 3, .5]], a: .003, d: .12, s: .15, r: .15, lp: 3800, lpEnd: 700, lpT: .08 }),
  recorder: (o, t, m, d, v) => synth(o, t, m, d * .92, v * .42, { osc: [['sine', 1, 0, 1], ['triangle', 1, 4, .35], ['sine', 2, 0, .12]], a: .04, d: .3, s: .85, r: .06, lp: 4000, vib: [5, 8] }),
  harpsi: (o, t, m, d, v) => synth(o, t, m, d, v * .3, { osc: [['sawtooth', 1, 0, 1], ['square', 2, 2, .3]], a: .002, d: .18, s: .1, r: .12, lp: 5000, lpEnd: 1800, lpT: .1 }),
  strings: (o, t, m, d, v) => synth(o, t, m, d, v * .22, { osc: [['sawtooth', 1, -6, 1], ['sawtooth', 1, 6, 1]], a: .12, d: .4, s: .8, r: .25, lp: 2200, vib: [5.5, 7] }),
  pluckbass: (o, t, m, d, v) => synth(o, t, m, d, v * .65, { osc: [['triangle', 1, 0, 1], ['sine', .5, 0, .4]], a: .004, d: .2, s: .3, r: .08, lp: 1200 }),
  tuba: (o, t, m, d, v) => synth(o, t, m, d * .75, v * .55, { osc: [['sawtooth', 1, 0, 1], ['sine', 1, 0, .8]], a: .02, d: .15, s: .6, r: .06, lp: 520, q: 2 }),
  brass: (o, t, m, d, v) => synth(o, t, m, d * .85, v * .26, { osc: [['sawtooth', 1, -4, 1], ['sawtooth', 1, 5, .8]], a: .04, d: .15, s: .7, r: .08, lp: 900, lpEnd: 2400, lpT: .06, q: 2, vib: [5, 6] }),
  epiano: (o, t, m, d, v) => synth(o, t, m, d, v * .38, { osc: [['sine', 1, 0, 1], ['sine', 2, 1, .25], ['triangle', 4, 0, .06]], a: .004, d: .5, s: .35, r: .2, lp: 4000 }),
  walkbass: (o, t, m, d, v) => synth(o, t, m, d * .9, v * .75, { osc: [['triangle', 1, 0, 1], ['sine', 1, 0, .6]], a: .006, d: .25, s: .45, r: .06, lp: 900 }),
  funkbass: (o, t, m, d, v) => synth(o, t, m, d * .7, v * .55, { osc: [['sawtooth', 1, 0, .7], ['square', 1, 0, .4]], a: .003, d: .1, s: .4, r: .04, lp: 2000, lpEnd: 400, lpT: .05, q: 5 }),
  synthbass: (o, t, m, d, v) => synth(o, t, m, d * .8, v * .5, { osc: [['sawtooth', 1, -5, 1], ['sawtooth', 1, 5, 1], ['square', .5, 0, .5]], a: .004, d: .12, s: .5, r: .05, lp: 1800, lpEnd: 300, lpT: .07, q: 6 }),
  pad: (o, t, m, d, v) => synth(o, t, m, d, v * .14, { osc: [['sawtooth', 1, -9, 1], ['sawtooth', 1, 9, 1], ['triangle', .5, 0, .6]], a: .4, d: 1, s: .9, r: .6, lp: 1300 }),
  darkpad: (o, t, m, d, v) => synth(o, t, m, d, v * .16, { osc: [['sawtooth', 1, -12, 1], ['sawtooth', 1, 12, 1], ['sawtooth', .5, 0, .6]], a: .6, d: 1, s: .9, r: .8, lp: 700, q: 3, vib: [.3, 10] }),
  arp: (o, t, m, d, v) => synth(o, t, m, d * .6, v * .2, { osc: [['square', 1, 0, 1], ['square', 1, 7, .5]], a: .003, d: .08, s: .3, r: .05, lp: 3200, lpEnd: 900, lpT: .06, q: 4 }),
  lead: (o, t, m, d, v) => synth(o, t, m, d * .9, v * .2, { osc: [['sawtooth', 1, -7, 1], ['square', 1, 7, .6]], a: .015, d: .2, s: .7, r: .1, lp: 2800, q: 2, vib: [5.5, 12] }),
  bell: (o, t, m, d, v) => { synth(o, t, m, d, v * .3, { osc: [['sine', 1, 0, 1], ['sine', 2.76, 0, .25], ['sine', 5.4, 0, .08]], a: .002, d: .5, s: .1, r: .6, lp: 7000 }); },
  organ: (o, t, m, d, v) => synth(o, t, m, d * .95, v * .18, { osc: [['sine', 1, 0, 1], ['sine', 2, 0, .6], ['sine', 3, 0, .35], ['sine', 4, 0, .2]], a: .02, d: .3, s: .9, r: .08, lp: 5000 }),
};
const DRUM = {
  kick: (o, t, v) => { const os = ac.createOscillator(), g = ac.createGain(); os.frequency.setValueAtTime(150, t); os.frequency.exponentialRampToValueAtTime(42, t + .12); g.gain.setValueAtTime(v * .9, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); os.connect(g); g.connect(o); os.start(t); os.stop(t + .32); },
  snare: (o, t, v) => { dn(o, t, .16, v * .45, 'highpass', 1500); dt(o, t, 190, 120, .08, v * .3); },
  clap: (o, t, v) => { for (let i = 0; i < 3; i++) dn(o, t + i * .012, .09, v * .3, 'bandpass', 1300, 2); },
  hat: (o, t, v) => dn(o, t, .04, v * .18, 'highpass', 8000),
  ohat: (o, t, v) => dn(o, t, .22, v * .14, 'highpass', 7000),
  ride: (o, t, v) => { dn(o, t, .3, v * .08, 'highpass', 6000); dt(o, t, 3200, 3150, .25, v * .03, 'square'); },
  shaker: (o, t, v) => dn(o, t, .06, v * .12, 'bandpass', 6000, 1.5),
  tabor: (o, t, v) => { dt(o, t, 210, 140, .16, v * .5); dn(o, t, .08, v * .2, 'bandpass', 900, 1); },
  tom: (o, t, v) => { dt(o, t, 120, 60, .4, v * .7); dn(o, t, .1, v * .15, 'lowpass', 800); },
  clank: (o, t, v) => { for (const r of [1, 2.7, 4.1]) dt(o, t, 820 * r, 820 * r, .12 / r, v * .05, 'square'); dn(o, t, .03, v * .2, 'highpass', 3000); },
  timpani: (o, t, v) => { dt(o, t, 90, 80, .7, v * .6); dn(o, t, .2, v * .15, 'lowpass', 400); },
};
function dn(o, t, dur, vol, type, f, q = 1) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(o); s.start(t, Math.random()); s.stop(t + dur + .02); }
function dt(o, t, f, f2, dur, vol, type = 'sine') { const os = ac.createOscillator(); os.type = type; os.frequency.setValueAtTime(f, t); os.frequency.exponentialRampToValueAtTime(f2, t + dur); const g = ac.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); os.connect(g); g.connect(o); os.start(t); os.stop(t + dur + .02); }

const RHYTHMS = {
  folk: ['x.x.x.x.x...x...', 'x..xx.x.x.x.x...', 'x...x.x.x.......', 'x.x.x.x.x.x.x.x.', 'x.xxx...x.x.x...'],
  jig: ['x.xx.xx.xx.x', 'x..x.xx..x..', 'x.x.x.x.x...', 'x...x.x.x.x.'],
  baroque: ['xxxxx.x.x.x.x...', 'x.xxx.xxx.x.x...', 'xxxxxxxxx...x...', 'x.x.xxxxx.x.x.x.'],
  swing: ['x..x..x.x.......', 'x.x...x..x.x....', '..x.x.x.x...x...', 'x...x..x..x.x...'],
  funk: ['x..x..x...x.x...', '...x.x..x..x.x..', 'x.....x.x..x....', 'x.x...x...x..x..'],
  synth: ['x.x.x.x.x.x.x.x.', 'x...x...x.x.x...', 'x..x..x.x..x..x.', 'x.......x.x.x...'],
  epic: ['x.......x...x...', 'x...........x...', 'x.......x.......', 'x...x...x.......'],
  boss: ['x.x.x.xxx.x.x.x.', 'x..x..x.x.x.x...', 'xx.xx.x.x...x...', 'x.x.x...x..x..x.'],
  lair: ['x...x...x.x.x...', 'x.x.x.......x...', 'x.....x.x...x...', 'x...x.x.x.......'],
  fanfare: ['x.xxx...x.x.x...', 'x...x.x.x.......', 'x.x.x.x.x.......', 'x...............'],
};

// Track definitions. prog = scale degree (0-based) of the chord for each bar.
const TRACKS = {
  title: { bpm: 100, root: 62, mode: 'dorian', prog: [0, 6, 2, 3, 0, 6, 4, 0], rhythm: 'folk', lead: ['recorder', 72, .9], chord: ['lute', 'strum', 55], bass: ['pluckbass', 'root', 38], drums: { tabor: 'x...x.x.x...x.x.', shaker: '..x...x...x...x.', timpani: 'x...............' }, counter: ['strings', 60] },
  lair: { bpm: 84, root: 65, mode: 'ionian', prog: [0, 5, 3, 4, 0, 5, 1, 4], rhythm: 'lair', lead: ['bell', 77, .9], chord: ['epiano', 'arp8', 53], bass: ['pluckbass', 'root', 41], drums: { shaker: '..x...x...x...x.' }, byAge: [['recorder', 'lute'], ['recorder', 'lute'], ['harpsi', 'harpsi'], ['brass', 'epiano'], ['epiano', 'epiano'], ['arp', 'pad'], ['lead', 'darkpad']] },
  bogmire: { bpm: 132, beats: 3, root: 57, mode: 'dorian', prog: [0, 0, 6, 6, 2, 3, 4, 0], rhythm: 'jig', lead: ['recorder', 69, .85], chord: ['lute', 'waltz', 52], bass: ['pluckbass', 'root', 33], drums: { tabor: 'x.....x.x...', shaker: '..x.x...x.x.' } },
  castlereach: { bpm: 116, root: 55, mode: 'mixolydian', prog: [0, 6, 3, 0, 0, 6, 4, 0], rhythm: 'folk', lead: ['recorder', 67, .9], chord: ['lute', 'strum', 55], bass: ['tuba', 'root', 31], drums: { tabor: 'x.x.x...x.x.x...', timpani: 'x.......x.......', shaker: '....x.......x...' }, counter: ['brass', 55] },
  vellenza: { bpm: 108, root: 57, mode: 'harmonic', prog: [0, 3, 4, 0, 5, 3, 4, 0], rhythm: 'baroque', lead: ['recorder', 69, .85], chord: ['harpsi', 'alberti', 57], bass: ['pluckbass', 'walk', 33], drums: { shaker: 'x...x...x...x...' }, counter: ['strings', 57] },
  smogport: { bpm: 132, root: 58, mode: 'ionian', prog: [0, 0, 4, 4, 3, 0, 4, 0], rhythm: 'swing', swing: .28, lead: ['brass', 70, .8], chord: ['brass', 'oompah', 58], bass: ['tuba', 'oompah', 34], drums: { kick: 'x.......x.......', snare: '....x.......x...', clank: '..x...x...x...x.', hat: 'x.x.x.x.x.x.x.x.' } },
  metroburg: { bpm: 100, root: 52, mode: 'dorian', prog: [0, 0, 3, 3, 0, 0, 4, 3], rhythm: 'funk', swing: .12, lead: ['epiano', 76, .8], chord: ['epiano', 'comp', 64], bass: ['funkbass', 'funk', 40], drums: { kick: 'x.....x...x.....', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', clap: '............x...' } },
  launchpad: { bpm: 118, root: 60, mode: 'aeolian', prog: [0, 5, 2, 6, 0, 5, 3, 4], rhythm: 'synth', lead: ['lead', 72, .85], chord: ['arp', 'arp16', 60], bass: ['synthbass', 'drive', 36], drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', ohat: '..............x.' }, pad: 'pad' },
  starmap: { bpm: 90, root: 50, mode: 'phrygian', prog: [0, 0, 1, 0, 5, 5, 6, 4], rhythm: 'epic', lead: ['lead', 62, .9], chord: ['arp', 'arp8', 62], bass: ['synthbass', 'drive', 26], drums: { kick: 'x.......x.x.....', tom: '......x.......x.', snare: '....x.......x...' }, pad: 'darkpad' },
  boss: { bpm: 152, root: 52, mode: 'phrygian', prog: [0, 0, 1, 0, 5, 6, 1, 0], rhythm: 'boss', lead: ['brass', 64, .9], chord: ['strings', 'stab', 52], bass: ['synthbass', 'drive16', 28], drums: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', timpani: 'x.......x.......' }, byAge: [['recorder', 'strings'], ['brass', 'strings'], ['harpsi', 'strings'], ['brass', 'brass'], ['lead', 'brass'], ['lead', 'arp'], ['lead', 'darkpad']] },
  victory: { bpm: 120, root: 60, mode: 'ionian', prog: [0, 3, 4, 0], rhythm: 'fanfare', lead: ['brass', 72, 1], chord: ['strings', 'pad', 60], bass: ['tuba', 'root', 36], drums: { timpani: 'x...x...x...x...', snare: 'x.x.x.x.........' } },
};
TRACKS.default = TRACKS.lair;
const AGE_TRACK = ['bogmire', 'castlereach', 'vellenza', 'smogport', 'metroburg', 'launchpad', 'starmap'];
function resolve(id) {
  if (TRACKS[id]) return id;
  if (id && id.startsWith('planet_')) return 'starmap';
  return AGE_TRACK[G.state?.age ?? 0] || 'lair';
}

// Compose a phrase (melody notes per bar) deterministically for a track.
function compose(id, def) {
  const rng = makeRng(hashStr('hugh-music-' + id));
  const beats = def.beats || 4, steps = beats * 4, scale = MODES[def.mode];
  const rhythms = RHYTHMS[def.rhythm];
  const motif = [rng.int(0, rhythms.length - 1), rng.int(0, rhythms.length - 1), rng.int(0, rhythms.length - 1)];
  const bars = [];
  let deg = 4;
  def.prog.forEach((chord, bi) => {
    const last = bi === def.prog.length - 1;
    let pat = last ? (steps === 12 ? 'x.....x.....' : 'x.......x.......') : rhythms[motif[bi % 4 === 3 ? 2 : bi % 2]].slice(0, steps);
    if (pat.length < steps) pat = pat.padEnd(steps, '.');
    const on = []; for (let i = 0; i < steps; i++) if (pat[i] === 'x') on.push(i);
    const notes = [];
    on.forEach((st, k) => {
      const next = on[k + 1] ?? steps; const len = Math.min(8, next - st);
      const strong = st % 4 === 0;
      const tones = [chord, chord + 2, chord + 4, chord + 7, chord - 3, chord + 9];
      if (strong || last) { let best = tones[0], bd = 99; for (const tt of tones) { const dd = Math.abs(tt - deg) + rng() * 1.5; if (dd < bd) { bd = dd; best = tt; } } deg = best; }
      else deg += rng.pick([-1, -1, 1, 1, 2, -2, 0]);
      if (deg > 10) deg -= 3; if (deg < -2) deg += 3;
      if (last && k === on.length - 1) deg = chord <= 3 ? chord : chord - 7;
      notes.push({ st, len, deg });
    });
    bars.push(notes);
  });
  return bars;
}
const degToMidi = (root, scale, deg) => { const o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7; return root + o * 12 + scale[i]; };

class Player {
  constructor(id) {
    this.id = id; this.def = TRACKS[id];
    this.out = ac.createGain(); this.out.gain.value = .0001; this.out.connect(musicBus);
    this.phrase = compose(id, this.def);
    this.step = 0; this.next = ac.currentTime + .08; this.loop = 0; this.stopped = false;
    this.out.gain.setTargetAtTime(1, ac.currentTime, .5);
  }
  fadeOut(sec = 1.2) { this.out.gain.cancelScheduledValues(ac.currentTime); this.out.gain.setTargetAtTime(.0001, ac.currentTime, sec / 4); setTimeout(() => { this.stopped = true; try { this.out.disconnect(); } catch { } }, sec * 1000 + 600); this.fading = true; }
  tick() {
    const def = this.def, spb = 60 / def.bpm / 4, steps = (def.beats || 4) * 4, horizon = ac.currentTime + .2;
    if (this.next < ac.currentTime - .5) this.next = ac.currentTime + .05; // tab was asleep
    while (this.next < horizon) { this.schedule(this.step, this.next, spb, steps); this.step++; this.next += spb; }
  }
  schedule(n, t, spb, steps) {
    const def = this.def, scale = MODES[def.mode], o = this.out;
    const bar = Math.floor(n / steps) % def.prog.length, st = n % steps;
    if (n > 0 && st === 0 && bar === 0) this.loop++;
    if (def.swing && st % 4 === 2) t += def.swing * spb;
    const chord = def.prog[bar];
    const age = Math.max(0, Math.min(6, G.state?.age ?? 0));
    const leadInst = def.byAge ? def.byAge[age][0] : def.lead[0];
    const chordInst = def.byAge ? def.byAge[age][1] : def.chord[0];
    const ct = k => degToMidi(def.chord[2], scale, chord + k);
    // lead (rests every third loop for breathing room, playing a counter-melody instead)
    const rest = this.loop % 3 === 2;
    for (const nt of this.phrase[bar]) if (nt.st === st) {
      const m = degToMidi(def.lead[1], scale, nt.deg);
      if (!rest) INST[leadInst](o, t, m + (this.loop % 3 === 1 && def.rhythm !== 'boss' ? 0 : 0), nt.len * spb * def.lead[2], .9);
      else if (def.counter && st % 8 === 0) INST[def.counter[0]](o, t, degToMidi(def.counter[1], scale, nt.deg - 2), spb * 7, .7);
    }
    // chords
    const beat = st % 4 === 0, b = st / 4;
    switch (def.chord[1]) {
      case 'strum': if (st === 0 || st === 8 || (st === 14 && bar % 2)) [0, 2, 4, 7].forEach((k, i) => INST[chordInst](o, t + i * .018, ct(k), spb * 6, .5)); break;
      case 'waltz': if (st === 4 || st === 8) [0, 2, 4].forEach((k, i) => INST[chordInst](o, t + i * .012, ct(k), spb * 3, .45)); break;
      case 'arp8': if (st % 2 === 0) INST[chordInst](o, t, ct([0, 2, 4, 7, 4, 2, 0, 2][st / 2 % 8]), spb * 3, .5); break;
      case 'arp16': INST[chordInst](o, t, ct([0, 2, 4, 7, 9, 7, 4, 2][st % 8]) + (st >= 8 ? 12 : 0), spb * 1.5, .55); break;
      case 'alberti': if (st % 2 === 0) INST[chordInst](o, t, ct([0, 4, 2, 4][(st / 2) % 4]), spb * 2, .5); break;
      case 'oompah': if (st === 4 || st === 12) [2, 4, 7].forEach(k => INST[chordInst](o, t, ct(k), spb * 1.5, .45)); break;
      case 'comp': if ([3, 6, 10, 14].includes(st)) [0, 2, 4, 6].forEach(k => INST[chordInst](o, t, ct(k), spb * 1.2, .4)); break;
      case 'stab': if ([0, 3, 6, 10].includes(st)) [0, 2, 4].forEach(k => INST[chordInst](o, t, ct(k), spb * 1.4, .5)); break;
      case 'pad': if (st === 0) [0, 2, 4].forEach(k => INST[chordInst](o, t, ct(k), spb * steps, .6)); break;
    }
    if (def.pad && st === 0) [0, 2, 4].forEach(k => INST[def.pad](o, t, degToMidi(def.chord[2] - 12, scale, chord + k), spb * steps * .95, .7));
    // bass
    const bi = def.bass[0], bm = k => degToMidi(def.bass[2], scale, chord + k);
    switch (def.bass[1]) {
      case 'root': if (st === 0 || (st === steps / 2 && steps === 16)) INST[bi](o, t, bm(st === 0 ? 0 : 4), spb * 4, .9); break;
      case 'oompah': if (st === 0 || st === 8) INST[bi](o, t, bm(st === 0 ? 0 : 4) , spb * 3, .9); break;
      case 'walk': if (beat) { const nextC = def.prog[(bar + 1) % def.prog.length]; const seq = [bm(0), bm(2), bm(4), degToMidi(def.bass[2], scale, nextC + 1)]; INST[bi](o, t, seq[b], spb * 3.6, .85); } break;
      case 'drive': if (st % 2 === 0) INST[bi](o, t, bm(0) + (st === 14 ? 12 : 0), spb * 1.8, .8); break;
      case 'drive16': INST[bi](o, t, bm(0) + (st % 8 === 6 ? 12 : 0) + (st >= 12 && bar % 2 ? 1 : 0), spb * .9, .75); break;
      case 'funk': { const pat = 'x..x..x.x.x..x..'; if (pat[st] === 'x') INST[bi](o, t, bm(0) + (st === 6 || st === 13 ? 12 : 0) + (st === 10 ? 7 : 0), spb * 1.4, .9); break; }
    }
    // drums
    if (def.drums) for (const k in def.drums) { const p = def.drums[k]; if (p[st % p.length] === 'x') DRUM[k](o, t, k === 'kick' || k === 'timpani' ? 1 : (st % 4 === 0 ? 1 : .7)); }
    // fill at the end of the phrase
    if (bar === def.prog.length - 1 && st >= steps - 4 && def.drums && (def.drums.snare || def.drums.tabor)) DRUM[def.drums.snare ? 'snare' : 'tabor'](o, t, .5 + (st - steps + 4) * .12);
  }
}

let cur = null, want = null, timer = null;
function startTrack(id) {
  if (!running()) return;
  if (cur && cur.id === id && !cur.fading) return;
  if (cur) cur.fadeOut(1.4);
  const old = cur; cur = new Player(id); players.add(cur); if (old) setTimeout(() => players.delete(old), 2600);
  if (!timer) timer = setInterval(() => { for (const p of players) if (!p.stopped) { try { p.tick(); } catch (e) { console.error('[music]', e); p.stopped = true; } } }, 45);
}
const players = new Set();
R.music = {
  play(trackId) { const id = resolve(trackId); want = id; if (running()) startTrack(id); },
  stop(sec = 1) { want = null; if (cur) { cur.fadeOut(sec); cur = null; } },
  setVolume(v) { if (v != null) G.settings.music = v; applyVolume(); },
  get current() { return cur?.id || null; },
  get wanted() { return want; },
  tracks: Object.keys(TRACKS),
};
R.audio = { applyVolume, unlock, get ctx() { return ac; }, get running() { return running(); }, ensure };

// Region music: follow the active scene; bosses switch to 'boss' themselves (we also catch boss:spawned).
let victoryTimer = null;
bus.on('scene:changed', s => {
  clearTimeout(victoryTimer);
  if (s?.kind === 'world') R.music.play(s.regionId);
});
bus.on('boss:spawned', () => { clearTimeout(victoryTimer); R.music.play('boss'); });
bus.on('boss:defeated', ({ scene } = {}) => {
  R.sfx.victory?.(); R.music.play('victory');
  clearTimeout(victoryTimer); victoryTimer = setTimeout(() => { if (G.scene?.kind === 'world' && !G.scene.boss) R.music.play(G.scene.regionId); }, 9000);
});
bus.on('player:died', () => R.music.stop(1.5));
bus.on('age:advanced', () => R.sfx.levelup?.());
// after a cutscene that changed the music, return to the region (or boss) track
bus.on('cutscene:end', () => setTimeout(() => { const s = G.scene; if (s?.kind === 'world' && !G.paused) R.music.play(s.boss && !s.boss.dead ? 'boss' : s.regionId); }, 50));
