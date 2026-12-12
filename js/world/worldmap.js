// World map (R.screens.worldmap) and star chart (R.screens.starmap): illustrated travel screens with
// fast travel to discovered ley-line outlets, objective highlight, "Return to Lair".
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { h, modal, injectCSS } from '../core/ui.js';
import { INK, shade, rgba, blob, ol, ell, poly, line, makeRng } from './util.js';
import { outletKey } from './props_interact.js';

injectCSS('worldmap', `
.wm{width:min(96vw,1080px);max-width:96vw!important;max-height:96vh;overflow:auto;padding:16px 18px 18px;background:#2a2140}
.wm h2{margin:0 0 10px;display:flex;align-items:center;gap:12px}
.wm h2 small{font:700 14px Nunito,sans-serif;color:#cfc4e8;letter-spacing:0}
.wm .wm-x{margin-left:auto;font-size:16px;padding:6px 14px;min-height:36px}
.wm-body{display:flex;gap:16px;align-items:stretch;flex-wrap:nowrap}
.wm-mapwrap{position:relative;flex:1 1 auto;min-width:0;width:100%;max-width:calc((96vh - 110px) * 16 / 10.5);aspect-ratio:16/10.5;align-self:flex-start;border:4px solid #1b1426;border-radius:14px;overflow:hidden;box-shadow:0 5px 0 #1b1426;background:#e9d8b0}
.wm-mapwrap canvas{position:absolute;inset:0;width:100%;height:100%}
.wm-pin{position:absolute;transform:translate(-50%,-50%);width:13%;aspect-ratio:1;border-radius:50%;background:transparent;border:0;cursor:pointer;padding:0}
.wm-pin:focus-visible{outline:3px solid #fff;outline-offset:2px}
.wm-pin:disabled{cursor:not-allowed}
.wm-side{flex:0 1 300px;min-width:240px;display:flex;flex-direction:column;gap:10px}
.wm-card{background:#fff4dc;color:#1b1426;border:3px solid #1b1426;border-radius:12px;padding:12px 14px;box-shadow:0 4px 0 #1b1426}
.wm-card h3{margin:0;font:24px/1.05 'Luckiest Guy',system-ui;color:#1b1426}
.wm-card .age{font-weight:900;font-size:13px;color:#7a3a6a;margin:2px 0 6px}
.wm-card p{margin:4px 0;font-size:14px;line-height:1.35}
.wm-card .tag{font-style:italic;color:#5a4a6a}
.wm-dest{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.wm-dest .btn{font-size:15px;padding:8px 12px;min-height:40px;text-align:left;display:flex;justify-content:space-between;gap:8px}
.wm-dest .btn .sub{font:700 12px Nunito,sans-serif;opacity:.8;align-self:center}
.wm-foot{display:flex;gap:8px;flex-wrap:wrap;margin-top:auto}
.wm-foot .btn{flex:1 1 auto}
.wm-hint{font-size:12px;color:#cfc4e8}
.wm .obj{display:inline-block;background:#ffc53d;color:#1b1426;border:2px solid #1b1426;border-radius:8px;padding:1px 6px;font-weight:900;font-size:12px;margin-left:6px}
@media (max-width:760px){.wm{padding:10px}.wm-body{flex-wrap:wrap}.wm-mapwrap{max-width:none}.wm-side{flex-basis:100%}}
`);

// map layout (fractions of the map canvas) — a winding road through history
const SPOTS = {
  bogmire: [.15, .72], castlereach: [.25, .34], vellenza: [.43, .66], smogport: [.56, .28], metroburg: [.74, .58], launchpad: [.88, .26],
};
const LAIR_SPOT = [.36, .9];
const ICON = {
  bogmire(g, s) { // stilt hut + reeds
    g.fillStyle = '#5a7a3a'; ell(g, 0, s * .25, s * .55, s * .2); g.fill();
    for (const x of [-.25, .25]) line(g, x * s, s * .25, x * s, s * .05, INK, 3);
    g.beginPath(); g.rect(-s * .3, -s * .15, s * .6, s * .22); ol(g, '#a08058', 2.5);
    poly(g, [[-s * .42, -s * .12], [s * .42, -s * .12], [0, -s * .45]]); ol(g, '#c8a448', 2.5);
    for (const x of [-.45, -.38, .4]) line(g, x * s, s * .3, x * s + 3, s * .02, '#7a9a3a', 2.5);
  },
  castlereach(g, s) { g.beginPath(); g.rect(-s * .35, -s * .15, s * .7, s * .4); ol(g, '#9a948a', 2.5); for (const x of [-.42, .28]) { g.beginPath(); g.rect(x * s, -s * .4, s * .14, s * .65); ol(g, '#8a847a', 2.5); poly(g, [[x * s - 3, -s * .4], [x * s + s * .14 + 3, -s * .4], [x * s + s * .07, -s * .6]]); ol(g, '#3a4a90', 2); } g.beginPath(); g.arc(0, s * .25, s * .1, Math.PI, 0); g.lineTo(s * .1, s * .25); ol(g, '#3a2a20', 2); line(g, s * .35, -s * .6, s * .35, -s * .75, INK, 2); },
  vellenza(g, s) { g.fillStyle = '#2a9aa0'; ell(g, 0, s * .3, s * .55, s * .14); g.fill(); g.beginPath(); g.rect(-s * .1, -s * .55, s * .2, s * .8); ol(g, '#e0a080', 2.5); poly(g, [[-s * .14, -s * .55], [s * .14, -s * .55], [0, -s * .75]]); ol(g, '#a04a3a', 2); g.beginPath(); g.arc(0, -s * .35, s * .06, 0, 7); ol(g, '#fff4dc', 1.5); g.beginPath(); g.rect(-s * .45, -s * .05, s * .3, s * .3); ol(g, '#f0c890', 2); g.beginPath(); g.rect(s * .15, 0, s * .3, s * .25); ol(g, '#f0b8a8', 2); },
  smogport(g, s) { for (const [x, hh] of [[-.3, .7], [-.1, .85]]) { g.beginPath(); g.rect(x * s, -hh * s, s * .12, hh * s); ol(g, '#8a4232', 2.5); g.fillStyle = 'rgba(60,56,64,.6)'; g.beginPath(); g.arc(x * s + s * .06, -hh * s - 8, 8, 0, 7); g.arc(x * s + s * .14, -hh * s - 16, 10, 0, 7); g.fill(); } g.beginPath(); g.rect(-s * .45, -s * .1, s * .9, s * .35); ol(g, '#9a4a38', 2.5); for (let i = 0; i < 4; i++) { g.fillStyle = '#ffd870'; g.fillRect(-s * .38 + i * s * .2, 0, s * .1, s * .08); } },
  metroburg(g, s) { for (const [x, w, hh, c] of [[-.45, .25, .6, '#b89a80'], [-.18, .3, .95, '#4a7aa8'], [.16, .26, .75, '#9a96a0']]) { g.beginPath(); g.rect(x * s, (0.3 - hh) * s, w * s, hh * s); ol(g, c, 2.5); for (let r = 0; r < 4; r++) { g.fillStyle = (r + x * 10) % 2 > 1 ? '#ffe08a' : 'rgba(255,255,255,.4)'; g.fillRect(x * s + 4, (0.3 - hh) * s + 6 + r * hh * s / 5, w * s - 8, 3); } } },
  launchpad(g, s) { g.fillStyle = '#d8b070'; ell(g, 0, s * .3, s * .55, s * .14); g.fill(); g.beginPath(); g.moveTo(-s * .1, s * .25); g.lineTo(-s * .1, -s * .35); g.quadraticCurveTo(0, -s * .7, s * .1, -s * .35); g.lineTo(s * .1, s * .25); g.closePath(); ol(g, '#f0f0f0', 2.5); poly(g, [[-s * .1, s * .05], [-s * .22, s * .25], [-s * .1, s * .2]]); ol(g, '#e0364c', 2); poly(g, [[s * .1, s * .05], [s * .22, s * .25], [s * .1, s * .2]]); ol(g, '#e0364c', 2); g.beginPath(); g.arc(0, -s * .2, s * .05, 0, 7); ol(g, '#6ad0ff', 1.5); },
};
function drawMap(cv, sel, hover) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), rng = makeRng(42), s = G.state;
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = g.lineCap = 'round';
  // sea + parchment
  g.fillStyle = '#7ab0c8'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = rng() * W, y = rng() * H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 4, x + 16, y); g.stroke(); }
  // continent
  g.save(); blob(g, W * .5, H * .5, W * .47, H * .43, rng, .07, 26); g.fillStyle = INK; g.fill(); g.restore();
  blob(g, W * .5, H * .5 - 4, W * .46, H * .42, makeRng(42 + 1), .07, 26); g.fillStyle = '#ead9b0'; g.fill();
  // terrain tints per region
  const tint = { bogmire: '#8aa060', castlereach: '#9ac070', vellenza: '#d8c080', smogport: '#a0988a', metroburg: '#b0b0b8', launchpad: '#e0b878' };
  for (const id in SPOTS) { const [fx, fy] = SPOTS[id]; g.fillStyle = rgba(tint[id], .55); blob(g, fx * W, fy * H, W * .1, H * .12, rng, .2, 10); g.fill(); }
  // mountains & trees doodles
  for (let i = 0; i < 26; i++) { const x = W * (.1 + rng() * .8), y = H * (.12 + rng() * .76); if (Object.values(SPOTS).some(([fx, fy]) => Math.hypot(fx * W - x, fy * H - y) < W * .08)) continue; if (rng() < .5) { poly(g, [[x - 10, y], [x, y - 16], [x + 10, y]]); ol(g, '#b8a888', 2); } else { g.beginPath(); g.arc(x, y - 6, 6, 0, 7); ol(g, '#7a9a5a', 2); line(g, x, y, x, y - 2, INK, 2); } }
  // path of history
  const order = ['bogmire', 'castlereach', 'vellenza', 'smogport', 'metroburg', 'launchpad'];
  g.setLineDash([8, 8]); g.lineWidth = 3; g.strokeStyle = 'rgba(122,58,40,.7)'; g.beginPath();
  order.forEach((id, i) => { const [fx, fy] = SPOTS[id]; i ? g.lineTo(fx * W, fy * H) : g.moveTo(fx * W, fy * H); }); g.stroke(); g.setLineDash([]);
  const [lx, ly] = LAIR_SPOT; g.setLineDash([4, 6]); g.strokeStyle = 'rgba(46,196,182,.8)'; g.beginPath(); g.moveTo(lx * W, ly * H); const cur = R.ages[s.age]?.region; const cs = SPOTS[cur] || SPOTS.bogmire; g.lineTo(cs[0] * W, cs[1] * H); g.stroke(); g.setLineDash([]);
  // lair
  g.save(); g.translate(lx * W, ly * H); g.beginPath(); g.arc(0, 0, 22, Math.PI, 0); g.lineTo(22, 6); g.lineTo(-22, 6); g.closePath(); ol(g, '#6a5a4a', 3); g.beginPath(); g.arc(0, 4, 10, Math.PI, 0); g.fillStyle = INK; g.fill(); g.fillStyle = '#2ec4b6'; g.beginPath(); g.arc(0, -4, 3, 0, 7); g.fill(); label(g, 'LAIR', 0, 24, 13); g.restore();
  // regions
  const t = performance.now() / 1000;
  for (const id of order) {
    const [fx, fy] = SPOTS[id], x = fx * W, y = fy * H, reg = R.regions[id], unlocked = reg && reg.age <= s.age, r = W * .055;
    g.save(); g.translate(x, y);
    const isObj = R.objective?.region === id;
    if (isObj) { g.strokeStyle = rgba('#ffc53d', .5 + Math.sin(t * 4) * .3); g.lineWidth = 6; g.beginPath(); g.arc(0, 0, r + 10 + Math.sin(t * 4) * 2, 0, 7); g.stroke(); }
    g.beginPath(); g.arc(0, 3, r, 0, 7); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(0, 0, r, 0, 7); ol(g, unlocked ? (id === sel ? '#fff4dc' : '#f4e6c4') : '#a8a0b0', id === sel || id === hover ? 4 : 3);
    if (unlocked) { g.save(); g.beginPath(); g.arc(0, 0, r - 2, 0, 7); g.clip(); ICON[id](g, r * 1.3); g.restore(); }
    else { g.fillStyle = 'rgba(120,110,140,.6)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(-r * .4 + k * r * .27, Math.sin(k) * 4, r * .35, 0, 7); g.fill(); } g.fillStyle = INK; g.font = `${Math.round(r * .8)}px 'Luckiest Guy', Nunito`; g.textAlign = 'center'; g.fillText('?', 0, r * .3); }
    label(g, unlocked ? reg.name : `Year ${R.ages[reg?.age ?? 0]?.years[0] ?? '????'}`, 0, r + 18, 14, unlocked ? '#fff4dc' : '#cfc4e8');
    if (isObj) { g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(r * .75, -r * .75, 10, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = INK; g.font = "15px 'Luckiest Guy'"; g.textAlign = 'center'; g.fillText('!', r * .75, -r * .75 + 6); }
    if (G.scene?.regionId === id) { g.fillStyle = '#2ec4b6'; g.beginPath(); g.arc(-r * .78, -r * .7, 9, 0, 7); g.fill(); g.lineWidth = 2.5; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.fillRect(-r * .78 - 4, -r * .7 - 2, 3, 3); g.fillRect(-r * .78 + 1, -r * .7 - 2, 3, 3); }
    g.restore();
  }
  // compass + title cartouche
  g.save(); g.translate(W * .93, H * .86); g.beginPath(); g.arc(0, 0, 22, 0, 7); ol(g, '#f4e6c4', 2.5); poly(g, [[0, -20], [5, 0], [0, 20], [-5, 0]]); ol(g, '#e0364c', 1.5); label(g, 'N', 0, -26, 11); g.restore();
  g.save(); g.translate(W * .5, H * .06); g.font = "18px 'Luckiest Guy', Nunito"; const title = ['Map of the Known World (mostly mud)', 'The Realm, As Surveyed By A Robot', 'Cartographia Hughiensis', 'Ordnance Survey of Progress', 'Metro Area & Surroundings', 'Earth: Launch Window Edition', 'Earth (the old neighbourhood)'][Math.min(6, s.age)]; const tw = g.measureText(title).width + 30; g.beginPath(); g.roundRect(-tw / 2, -14, tw, 28, 8); ol(g, '#fff4dc', 3); g.fillStyle = INK; g.textAlign = 'center'; g.fillText(title, 0, 7); g.restore();
}
function label(g, text, x, y, size = 13, col = '#fff4dc') { g.font = `900 ${size}px Nunito, sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y); }

// destinations for a region: road entrance + discovered outlets
export function destinations(id) {
  const reg = R.regions[id]; const out = [{ label: reg.entryName || 'Arrive by the road', spawn: 'default', sub: 'entrance' }];
  for (const oid of ['outlet', 'outlet_2']) if (G.flag(outletKey(id, oid))) out.push({ label: reg.outlets?.[oid] || (oid === 'outlet' ? 'Ley-line outlet' : 'Outlet near the arena'), spawn: oid, sub: 'outlet ✦' });
  return out;
}
function travel(id, spawn, close) { close(); setTimeout(() => { if (G.scene?.travel) G.scene.travel(id, spawn); else G.enterWorld(id, spawn); }, 30); }
function regionCard(id, close) {
  const reg = R.regions[id], age = R.ages[reg.age ?? 0], unlocked = reg.age <= G.age;
  const card = h('div', { class: 'wm-card' });
  if (!unlocked) { card.append(h('h3', { text: '??? (the future)' }), h('div', { class: 'age', text: `${age.name} · ${age.years[0]}–${age.years[1]}` }), h('p', { text: 'Not invented yet. Hugh would need to fund about a century of progress first. Crime helps.' })); return card; }
  const isObj = R.objective?.region === id;
  card.append(h('h3', {}, reg.name, isObj ? h('span', { class: 'obj', text: 'OBJECTIVE' }) : null), h('div', { class: 'age', text: `${age.name} · ${age.years[0]}–${age.years[1]}` }), h('p', { class: 'tag', text: reg.tagline || '' }), h('p', { text: reg.desc || '' }));
  if (isObj && R.objective.label) card.append(h('p', { text: '★ ' + R.objective.label }));
  const d = h('div', { class: 'wm-dest' });
  for (const dst of destinations(id)) d.append(h('button', { class: 'btn', onclick: () => travel(id, dst.spawn, close) }, h('span', { text: dst.label }), h('span', { class: 'sub', text: dst.sub })));
  card.append(d); return card;
}
let openWM = null;
R.screens.worldmap = {
  open(arg = {}) {
    if (openWM) return; if (!G.state) return;
    G.sfx('ui_open');
    const s = G.state, here = G.scene?.regionId;
    let sel = SPOTS[here] ? here : (R.ages[s.age]?.region in SPOTS ? R.ages[s.age].region : 'bogmire'), hover = null;
    openWM = modal((el, close) => {
      el.classList.add('wm');
      const cv = h('canvas', { width: 960, height: 630 }); const wrap = h('div', { class: 'wm-mapwrap' }, cv);
      const side = h('div', { class: 'wm-side' });
      const redraw = () => { drawMap(cv, sel, hover); side.replaceChildren(regionCard(sel, close), foot()); };
      const foot = () => {
        const f = h('div', { class: 'wm-foot' });
        if (here !== 'lair') f.append(h('button', { class: 'btn', onclick: () => travel('lair', 'default', close) }, 'Return to Lair'));
        if (s.age >= 6 && R.screens.starmap) f.append(h('button', { class: 'btn', onclick: () => { close(); setTimeout(() => R.screens.starmap.open({}), 40); } }, 'Star Chart ✦'));
        f.append(h('div', { class: 'wm-hint', text: 'Discover ley-line outlets to fast travel to them. Esc closes.' }));
        return f;
      };
      for (const id in SPOTS) {
        const reg = R.regions[id]; if (!reg) continue; const [fx, fy] = SPOTS[id]; const unlocked = reg.age <= s.age;
        const b = h('button', { class: 'wm-pin', 'aria-label': unlocked ? reg.name : 'Locked region', style: { left: fx * 100 + '%', top: fy * 100 + '%' }, onclick: () => { sel = id; G.sfx('ui_click'); redraw(); }, onmouseenter: () => { hover = id; drawMap(cv, sel, hover); }, onmouseleave: () => { hover = null; drawMap(cv, sel, hover); } });
        wrap.append(b);
      }
      const [lx, ly] = LAIR_SPOT; wrap.append(h('button', { class: 'wm-pin', 'aria-label': 'Return to Lair', style: { left: lx * 100 + '%', top: ly * 100 + '%', width: '8%' }, onclick: () => travel('lair', 'default', close) }));
      el.append(h('h2', {}, 'World Map', h('small', { text: `${R.ages[s.age]?.name || ''} · Year ${s.year}` }), h('button', { class: 'btn wm-x', onclick: close }, 'Close')), h('div', { class: 'wm-body' }, wrap, side));
      redraw();
      let raf = 0; const loop = () => { if (!el.isConnected) return; drawMap(cv, sel, hover); raf = setTimeout(loop, 66); }; loop();
    }, { onClose: () => { openWM = null; G.sfx('ui_close'); } });
  },
  close() { openWM?.close(); openWM = null; },
};

// ---------------- star chart ----------------
const PLANETS = {
  lair: { name: 'Earth', sub: 'Home. Mostly paved now.', pos: [.14, .62], r: 34, col: '#3a8ac0', land: '#6aaa4a', region: 'lair' },
  starmap: { name: 'Orbital Dock', sub: 'Your fleet, your coffee, your staging ground.', pos: [.3, .3], r: 18, col: '#8a90a0', station: true, region: 'starmap' },
  planet_verdigris: { name: 'Verdigris', sub: 'Overgrown jungle world. The Swarm moved in first.', pos: [.52, .68], r: 30, col: '#2ab07a', land: '#1e6a5a', region: 'planet_verdigris' },
  planet_cinder: { name: 'Cinder', sub: 'Lava world. Bring sunscreen. Bring more.', pos: [.66, .26], r: 26, col: '#ff6a1a', land: '#3a2020', region: 'planet_cinder' },
  planet_hive: { name: 'The Hive', sub: 'Swarm homeworld. The Overmind is waiting. Rudely.', pos: [.86, .56], r: 40, col: '#6a2a6a', land: '#b0ff60', region: 'planet_hive', hive: true },
};
function drawStars(cv, sel, hover) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d'), rng = makeRng(7), t = performance.now() / 1000;
  g.setTransform(1, 0, 0, 1, 0, 0); g.lineJoin = g.lineCap = 'round';
  const bg = g.createRadialGradient(W * .7, H * .5, 10, W * .5, H * .5, W * .8); bg.addColorStop(0, '#2a1040'); bg.addColorStop(1, '#05040c'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 220; i++) { const x = rng() * W, y = rng() * H, s = rng() < .1 ? 2 : 1; g.globalAlpha = .4 + .6 * Math.abs(Math.sin(t * (.5 + rng()) + i)); g.fillStyle = rng() < .2 ? '#ffe9a0' : '#cfe0ff'; g.fillRect(x, y, s, s); } g.globalAlpha = 1;
  // swarm nebula creeping in from the right
  for (let i = 0; i < 6; i++) { const gr = g.createRadialGradient(W * (.92 + i * .02), H * (.2 + i * .13), 0, W * (.92 + i * .02), H * (.2 + i * .13), W * .18); gr.addColorStop(0, 'rgba(160,40,200,.25)'); gr.addColorStop(1, 'rgba(160,40,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
  // routes
  g.setLineDash([6, 8]); g.lineWidth = 2; g.strokeStyle = 'rgba(106,240,255,.45)'; const ids = Object.keys(PLANETS);
  g.beginPath(); ids.forEach((id, i) => { const [fx, fy] = PLANETS[id].pos; i ? g.lineTo(fx * W, fy * H) : g.moveTo(fx * W, fy * H); }); g.stroke(); g.setLineDash([]);
  for (const id of ids) {
    const P = PLANETS[id], [fx, fy] = P.pos, x = fx * W, y = fy * H, r = P.r * (W / 960);
    const isObj = R.objective?.region === P.region, colonized = G.flag('colonized_' + id.replace('planet_', '')) || G.flag('colonized_' + id);
    g.save(); g.translate(x, y);
    if (isObj) { g.strokeStyle = rgba('#ffc53d', .5 + Math.sin(t * 4) * .3); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, r + 14, 0, 7); g.stroke(); }
    const gl = g.createRadialGradient(0, 0, r * .8, 0, 0, r * 1.8); gl.addColorStop(0, rgba(P.col, .4)); gl.addColorStop(1, rgba(P.col, 0)); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, r * 1.8, 0, 7); g.fill();
    if (P.station) { g.rotate(t * .3); g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.lineWidth = 4; g.strokeStyle = P.col; g.stroke(); for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.rect(-3, -r, 6, r); ol(g, '#a0a8b8', 2); } g.beginPath(); g.arc(0, 0, r * .35, 0, 7); ol(g, '#6af0ff', 2.5); }
    else {
      g.beginPath(); g.arc(0, 0, r, 0, 7); ol(g, P.col, 3.5);
      g.save(); g.beginPath(); g.arc(0, 0, r - 2, 0, 7); g.clip(); const lr = makeRng(id.length * 31); g.fillStyle = P.land; for (let k = 0; k < 5; k++) { blob(g, (lr() - .5) * r * 1.4, (lr() - .5) * r * 1.4, r * (.2 + lr() * .3), r * (.15 + lr() * .2), lr, .3, 7); g.fill(); } g.fillStyle = 'rgba(10,5,20,.35)'; g.beginPath(); g.arc(r * .4, r * .3, r * 1.05, 0, 7); g.fill(); g.restore();
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-r * .35, -r * .4, r * .25, r * .14, -.6, 0, 7); g.fill();
      if (P.hive) { g.strokeStyle = rgba('#c05aff', .6 + Math.sin(t * 3) * .3); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, r * 1.5, r * .35, -.3, 0, 7); g.stroke(); }
    }
    g.restore();
    label(g, P.name, x, y + r + 20, 15, id === sel ? '#ffc53d' : '#fff4dc');
    if (colonized) { g.save(); g.translate(x + r * .6, y - r * .9); line(g, 0, 0, 0, -22, INK, 3); poly(g, [[0, -22], [16, -17], [0, -12]]); ol(g, '#2ec4b6', 2); g.restore(); }
    if (G.scene?.regionId === P.region) { g.fillStyle = '#2ec4b6'; g.beginPath(); g.arc(x - r * .8, y - r * .8, 8, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
  }
  g.font = '900 12px Nunito'; g.fillStyle = rgba('#e080ff', .55 + Math.sin(t * 2) * .2); g.textAlign = 'right'; g.fillText('INCOMING BROADCAST: "WE SEE YOU, LITTLE MACHINE" — marked as spam', W - 14, H - 14);
}
let openSM = null;
R.screens.starmap = {
  open(arg = {}) {
    if (openSM || !G.state) return; G.sfx('ui_open');
    const here = G.scene?.regionId; let sel = Object.keys(PLANETS).find(k => PLANETS[k].region === here && k !== 'lair') || 'starmap', hover = null;
    openSM = modal((el, close) => {
      el.classList.add('wm');
      const cv = h('canvas', { width: 960, height: 630 }); const wrap = h('div', { class: 'wm-mapwrap', style: { background: '#05040c' } }, cv);
      const side = h('div', { class: 'wm-side' });
      const card = () => {
        const P = PLANETS[sel], reg = R.regions[P.region], c = h('div', { class: 'wm-card' });
        const locked = G.age < 6 && P.region !== 'lair';
        const colonized = G.flag('colonized_' + sel.replace('planet_', '')) || G.flag('colonized_' + sel);
        c.append(h('h3', {}, P.name, R.objective?.region === P.region ? h('span', { class: 'obj', text: 'OBJECTIVE' }) : null), h('div', { class: 'age', text: colonized ? 'COLONIZED ✦' : P.region === 'lair' ? 'Home' : 'Combat zone' }), h('p', { text: P.sub }));
        if (reg?.desc && P.region !== 'lair') c.append(h('p', { class: 'tag', text: reg.desc }));
        if (locked) c.append(h('p', { text: 'Requires the Galactic Campaign. Spaceships first, conquest second.' }));
        else if (!reg) c.append(h('p', { text: 'Coordinates corrupted. Try again later.' }));
        else {
          const d = h('div', { class: 'wm-dest' });
          if (P.region === 'lair') d.append(h('button', { class: 'btn', onclick: () => travel('lair', 'default', close) }, h('span', { text: 'Return to Lair' }), h('span', { class: 'sub', text: 'home' })));
          else for (const dst of destinations(P.region)) d.append(h('button', { class: 'btn', onclick: () => travel(P.region, dst.spawn, close) }, h('span', { text: dst.label === 'Arrive by the road' ? 'Land at the drop zone' : dst.label }), h('span', { class: 'sub', text: dst.sub })));
          d.append(h('button', { class: 'btn', onclick: () => { close(); setTimeout(() => R.screens.worldmap.open({}), 40); } }, h('span', { text: 'Earth map' }), h('span', { class: 'sub', text: 'regions' })));
          c.append(d);
        }
        return c;
      };
      const redraw = () => { drawStars(cv, sel, hover); side.replaceChildren(card(), h('div', { class: 'wm-hint', text: 'Pick a world. Colonized worlds fly a teal flag.' })); };
      for (const id in PLANETS) { const [fx, fy] = PLANETS[id].pos; wrap.append(h('button', { class: 'wm-pin', 'aria-label': PLANETS[id].name, style: { left: fx * 100 + '%', top: fy * 100 + '%', width: '10%' }, onclick: () => { sel = id; G.sfx('ui_click'); redraw(); } })); }
      el.append(h('h2', {}, 'Star Chart', h('small', { text: `Year ${G.state.year}` }), h('button', { class: 'btn wm-x', onclick: close }, 'Close')), h('div', { class: 'wm-body' }, wrap, side));
      redraw();
      const loop = () => { if (!el.isConnected) return; drawStars(cv, sel, hover); setTimeout(loop, 66); }; loop();
    }, { onClose: () => { openSM = null; G.sfx('ui_close'); } });
  },
  close() { openSM?.close(); openSM = null; },
};
