// R.screens.tech: per-age tech graph (canvas) + detail pane, with Swarm-ETA deadline bar.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { modal, h, injectCSS, esc } from '../core/ui.js';
import { techOfAge, techStatus, techCost, research, capFlags, unlocksOf } from './tech.js';
import { drawIcon, iconURL } from './icons.js';
import { costHTML, INK, GOLD, PAPER, TEAL, RED, rr, fmt, resColor, resName, RES_IDS } from './util.js';
import { SWARM_ETA, yearsLeft } from './systems.js';
import { bonuses } from './stats.js';

const CAT = { weapon: ['#e0364c', 'Weapon'], body: ['#2ec4b6', 'Body upgrade'], crime: ['#9a5aff', 'Crime tool'], build: ['#ff9a3a', 'Lair building'], logi: ['#ffc53d', 'Logistics'], cap: ['#ff5ac8', 'AGE CAPSTONE'] };
const COLW = 190, ROWH = 118, NODE = 34;

injectCSS('econ-ui', `
.ec-wide{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(96vw,1240px);height:min(92vh,800px);background:#2a2140;border:4px solid #1b1426;border-radius:20px;box-shadow:0 10px 0 #1b1426,0 0 0 9999px rgba(10,5,20,.55);display:flex;flex-direction:column;color:#fff4dc;overflow:hidden}
.ec-head{display:flex;align-items:center;gap:14px;padding:12px 16px 8px;flex-wrap:wrap;border-bottom:3px solid #1b1426;background:linear-gradient(#352a52,#2a2140)}
.ec-head h2{font:30px/1 'Luckiest Guy',system-ui;color:#ffc53d;margin:0;letter-spacing:.5px;text-shadow:0 3px 0 #1b1426}
.ec-x{margin-left:auto}
.ec-eta{flex:1 1 300px;min-width:260px}
.ec-eta .yr{font:20px 'Luckiest Guy',system-ui;display:flex;justify-content:space-between;gap:8px}
.ec-eta .yr b{color:#ffc53d}.ec-eta .yr .left{color:#ff8a9a}
.ec-bar{position:relative;height:16px;border:3px solid #1b1426;border-radius:10px;background:#3e2f5c;overflow:hidden;margin-top:3px}
.ec-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#2ec4b6,#ffc53d 60%,#e0364c);border-radius:6px}
.ec-bar .ages{position:absolute;inset:0;display:flex}
.ec-bar .ages span{border-right:2px solid rgba(27,20,38,.55)}
.ec-wallet{display:flex;gap:6px;flex-wrap:wrap;font-weight:900;font-size:14px}
.ec-chip{display:inline-flex;align-items:center;gap:5px;background:#1b1426;border-radius:999px;padding:2px 9px 2px 5px;font-weight:900;font-size:14px;white-space:nowrap}
.ec-chip i{width:12px;height:12px;border-radius:50%;border:2px solid #000;display:inline-block}
.ec-chip.ok{color:#9dffb0}.ec-chip.no{color:#ff8a9a}
.ec-tabs{display:flex;gap:4px;padding:8px 12px 0;overflow-x:auto}
.ec-tab{font:15px 'Luckiest Guy',system-ui;border:3px solid #1b1426;border-bottom:none;border-radius:12px 12px 0 0;padding:7px 12px 5px;background:#3e2f5c;color:#fff4dc;cursor:pointer;white-space:nowrap;opacity:.8}
.ec-tab.on{opacity:1;transform:translateY(2px);box-shadow:inset 0 -4px 0 var(--c)}
.ec-tab:disabled{opacity:.35;cursor:default}
.ec-body{flex:1;display:flex;min-height:0;border-top:3px solid #1b1426}
.ec-graph{flex:1;position:relative;min-width:0;background:radial-gradient(ellipse at 50% 40%,#3a2d58,#1f1830)}
.ec-graph canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
.ec-side{width:310px;flex:none;border-left:3px solid #1b1426;padding:14px;overflow:auto;background:#251c3a;display:flex;flex-direction:column;gap:8px}
.ec-side h3{font:24px/1.05 'Luckiest Guy',system-ui;margin:0;color:#fff4dc}
.ec-side .cat{font-weight:900;font-size:12px;letter-spacing:1px;text-transform:uppercase}
.ec-side p{margin:0;font-size:15px;line-height:1.35}
.ec-side .req{font-size:14px;font-weight:700}.ec-side .req .y{color:#9dffb0}.ec-side .req .n{color:#ff8a9a}
.ec-side .yrs{font-weight:900;color:#ffb3c0}
.ec-side .icon{width:84px;height:84px;align-self:center;background:#1b1426;border-radius:20px;border:3px solid #000;padding:6px}
.ec-side .btn{margin-top:auto}
.ec-hint{font-size:12px;opacity:.7;text-align:center}
.ec-list{display:flex;flex-direction:column;gap:8px}
.ec-row{display:flex;align-items:center;gap:10px;background:#3e2f5c;border:3px solid #1b1426;border-radius:14px;padding:8px 10px}
.ec-row img{width:44px;height:44px;flex:none;background:#1b1426;border-radius:10px;padding:3px}
.ec-row .t{flex:1;min-width:0}.ec-row .t b{font:18px 'Luckiest Guy',system-ui;letter-spacing:.3px}.ec-row .t div{font-size:13px;opacity:.9}
.ec-row .btn{font-size:15px;padding:6px 12px;min-height:38px}
.ec-sub{font-size:14px;opacity:.85;margin:0 0 8px}
.ec-pnl{width:min(94vw,640px)}
.ec-cols{display:flex;gap:14px;flex-wrap:wrap}.ec-cols>*{flex:1 1 260px}
.ec-sect{font:17px 'Luckiest Guy',system-ui;color:#ffc53d;margin:10px 0 4px;letter-spacing:.4px}
.ec-quote{font-style:italic;opacity:.85;font-size:14px;border-left:4px solid #2ec4b6;padding-left:8px;margin:6px 0}
.ec-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(92vw,560px);background:#2a2140;border:4px solid #1b1426;border-radius:20px;box-shadow:0 10px 0 #1b1426,0 0 0 9999px rgba(10,5,20,.45);padding:18px;color:#fff4dc}
.ec-card h2{font:30px/1.05 'Luckiest Guy',system-ui;color:#ffc53d;margin:0 0 6px}
.ec-card .fine{font-size:11px;opacity:.6;margin-top:10px}
.ec-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.ec-mg{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);background:#2a2140;border:4px solid #1b1426;border-radius:20px;box-shadow:0 10px 0 #1b1426,0 0 0 9999px rgba(10,5,20,.5);padding:12px;color:#fff4dc;display:flex;flex-direction:column;gap:6px;max-width:96vw}
.ec-mg canvas{display:block;border-radius:12px;border:3px solid #1b1426;max-width:100%;touch-action:none}
.ec-mg .top{display:flex;justify-content:space-between;align-items:center;gap:10px}
.ec-mg h2{font:24px 'Luckiest Guy',system-ui;color:#ffc53d;margin:0}
.ec-mg .help{font-size:13px;opacity:.85}
.ec-choice{display:block;width:100%;text-align:left;font:700 15px Nunito,sans-serif;background:#3e2f5c;color:#fff4dc;border:3px solid #1b1426;border-radius:12px;padding:9px 12px;margin:6px 0;cursor:pointer}
.ec-choice:hover,.ec-choice:focus-visible{background:#4c3a72;outline:2px solid #ffc53d}
.ec-choice small{float:right;color:#ffc53d;font-weight:900}
@media (max-width:760px){.ec-body{flex-direction:column}.ec-side{width:auto;max-height:42%;border-left:none;border-top:3px solid #1b1426}}
`);

export function etaHTML() {
  const y = G.state.year, left = yearsLeft(), pct = Math.max(0, Math.min(100, (y - 1066) / (SWARM_ETA - 1066) * 100));
  const spans = R.ages.map(a => `<span style="width:${(a.years[1] - a.years[0]) / (SWARM_ETA - 1066) * 100}%"></span>`).join('');
  return `<div class="yr"><span>Year <b>${y}</b></span><span class="left">${left > 0 ? `Swarm ETA ${SWARM_ETA} · ${left} yrs left` : 'The Swarm is here. Fight anyway.'}</span></div><div class="ec-bar"><i style="width:${pct}%"></i><div class="ages">${spans}</div></div>`;
}
export function walletHTML(ids) {
  const s = G.state; const list = ids || ['gold', ...RES_IDS.slice(0, s.age + 1)];
  return list.map(k => `<span class="ec-chip"><i style="background:${resColor(k)}"></i>${fmt(G.has(k))} ${k === 'gold' ? '' : resName(k)}</span>`).join('');
}

let open = null;
R.screens.tech = {
  open(arg = {}) {
    if (open) return; const scene = G.scene; if (scene?.player) scene.player.busy = true;
    let age = Math.min(arg.age ?? G.age, G.age), sel = null, cam = { x: 0, y: 0, s: 1 }, drag = null, hover = null, bursts = [], raf = 0, t0 = performance.now();
    const m = modal((el, close) => {
      el.innerHTML = `<div class="ec-head"><h2>R&amp;D Department</h2><div class="ec-eta"></div><div class="ec-wallet"></div><button class="btn ec-x" title="Close (Esc)">Close</button></div>
        <div class="ec-tabs"></div><div class="ec-body"><div class="ec-graph"><canvas></canvas></div><div class="ec-side"></div></div>`;
      el.querySelector('.ec-x').onclick = close;
      const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), side = el.querySelector('.ec-side'), tabs = el.querySelector('.ec-tabs');
      const nodes = () => techOfAge(age);
      const pos = t => ({ x: 90 + t.col * COLW, y: 70 + t.row * ROWH });
      const fit = () => {
        const W = cv.clientWidth, H = cv.clientHeight; const ns = nodes(), mc = Math.max(4, ...ns.map(t => t.col)), mr = Math.max(3, ...ns.map(t => t.row)); const needW = 90 * 2 + mc * COLW, needH = 70 * 2 + mr * ROWH + 30;
        cam.s = Math.min(1.15, Math.max(.55, Math.min(W / needW, H / needH))); cam.x = (W - needW * cam.s) / 2; cam.y = Math.max(0, (H - needH * cam.s) / 2);
      };
      const refreshHead = () => { el.querySelector('.ec-eta').innerHTML = etaHTML(); el.querySelector('.ec-wallet').innerHTML = walletHTML(['gold', ...new Set([RES_IDS[age], RES_IDS[Math.max(0, age - 1)]])]); };
      const buildTabs = () => {
        tabs.innerHTML = '';
        R.ages.forEach((a, i) => {
          const unlocked = i <= G.age; const done = techOfAge(i).filter(t => G.state.tech[t.id]).length, tot = techOfAge(i).length;
          const b = h('button', { class: 'ec-tab' + (i === age ? ' on' : ''), style: `--c:${a.color}`, disabled: !unlocked, title: unlocked ? a.name : 'Locked: a future age' }, unlocked ? `${a.name.replace(/^The /, '')} ${done}/${tot}` : `??? ${i + 1}`);
          b.onclick = () => { age = i; sel = null; buildTabs(); showSide(); G.sfx('ui_click'); };
          tabs.append(b);
        });
      };
      const showSide = () => {
        refreshHead();
        const t = sel ? R.tech[sel] : null;
        if (!t) {
          const a = R.ages[age], b = bonuses();
          side.innerHTML = `<h3>${esc(a.name)}</h3><p>Pick a node to see what it does. Researching advances the calendar, so every breakthrough costs <b>years</b>. The Swarm arrives in ${SWARM_ETA}. Choose wisely, but also quickly.</p>
            <div class="ec-sect">Current perks</div><p class="req">Research discount: ${Math.round(b.research * 100)}%<br>Progress speed: +${Math.round(b.yearRate * 100)}% (fewer years per tech)<br>Lair income: +${Math.round(b.income * 100)}%<br>Crime gold: +${Math.round((b.crimeLoot + b.crimeGold) * 100)}%</p>
            <p class="ec-quote">"Progress is just crime with better paperwork." — HU-9</p><div class="ec-hint">Drag to pan · wheel to zoom · click a node · arrows/Enter · Q/E switch ages</div>`;
          return;
        }
        const st = techStatus(t), [cc, cn] = CAT[t.cat];
        const reqs = t.req.map(r => `<span class="${G.state.tech[r] ? 'y' : 'n'}">${G.state.tech[r] ? '✔' : '✘'} ${esc(R.tech[r].name)}</span>`);
        if (t.capstone) for (const f of capFlags(t)) reqs.push(`<span class="${G.flag(f.flag) ? 'y' : 'n'}">${G.flag(f.flag) ? '✔' : '✘'} ${esc(f.label)}</span>`);
        const un = unlocksOf(t.id);
        const yrs = Math.max(1, Math.round(t.years * (1 - bonuses().yearRate)));
        side.innerHTML = `<img class="icon" src="${iconURL(t.icon, 72)}" alt=""><div class="cat" style="color:${cc}">${cn}</div><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p>
          ${un.length ? `<p class="req" style="color:#ffc53d">Unlocks: ${un.map(esc).join(', ')}</p>` : ''}
          ${reqs.length ? `<div class="req">Requires:<br>${reqs.join('<br>')}</div>` : ''}
          ${st === 'researched' ? '<p class="req y" style="color:#9dffb0">✔ Researched. Ethics Subroutine: snoozed.</p>' : `<div>${costHTML(techCost(t))}</div><div class="yrs">⏳ Takes ${yrs} year${yrs > 1 ? 's' : ''} (calendar → ${G.state.year + yrs})</div>`}
          <button class="btn" ${st === 'available' ? '' : 'disabled'}>${st === 'researched' ? 'Done' : st === 'gated' ? 'Story-locked' : st === 'locked' ? 'Needs prerequisites' : st === 'ready' ? "Can't afford yet" : t.capstone ? (t.age >= 6 ? 'LAUNCH THE FLEET' : 'ADVANCE THE AGE') : 'Research'}</button>`;
        const btn = side.querySelector('.btn');
        btn.onclick = () => {
          if (!research(t.id)) { G.sfx('empty'); return; }
          const p = pos(t); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, v = 60 + Math.random() * 220; bursts.push({ x: p.x, y: p.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: [GOLD, TEAL, '#fff', CAT[t.cat][0]][i % 4] }); }
          bursts.push({ ring: true, x: p.x, y: p.y, life: 1 });
          buildTabs(); showSide();
          if (t.capstone && t.age < 6) setTimeout(close, 700);
        };
      };
      const toWorld = (mx, my) => ({ x: (mx - cam.x) / cam.s, y: (my - cam.y) / cam.s });
      const pick = (mx, my) => { const w = toWorld(mx, my); return nodes().find(t => { const p = pos(t); return Math.hypot(p.x - w.x, p.y - w.y) < NODE + 6; }); };
      cv.addEventListener('pointerdown', e => { drag = { x: e.offsetX, y: e.offsetY, cx: cam.x, cy: cam.y, moved: false }; cv.setPointerCapture(e.pointerId); });
      cv.addEventListener('pointermove', e => {
        if (drag) { const dx = e.offsetX - drag.x, dy = e.offsetY - drag.y; if (Math.hypot(dx, dy) > 4) drag.moved = true; if (drag.moved) { cam.x = drag.cx + dx; cam.y = drag.cy + dy; } }
        const n = pick(e.offsetX, e.offsetY); hover = n?.id || null; cv.style.cursor = n ? 'pointer' : drag ? 'grabbing' : 'grab';
      });
      cv.addEventListener('pointerup', e => { if (drag && !drag.moved) { const n = pick(e.offsetX, e.offsetY); sel = n?.id || null; if (n) G.sfx('ui_click'); showSide(); } drag = null; });
      cv.addEventListener('wheel', e => { e.preventDefault(); const w = toWorld(e.offsetX, e.offsetY); cam.s = Math.max(.45, Math.min(1.6, cam.s * (e.deltaY > 0 ? .9 : 1.1))); cam.x = e.offsetX - w.x * cam.s; cam.y = e.offsetY - w.y * cam.s; }, { passive: false });
      el.addEventListener('keydown', e => {
        const list = nodes().sort((a, b) => a.col - b.col || a.row - b.row); let i = list.findIndex(t => t.id === sel);
        if (e.code === 'ArrowRight' || e.code === 'ArrowDown') { sel = list[(i + 1) % list.length].id; showSide(); e.preventDefault(); }
        else if (e.code === 'ArrowLeft' || e.code === 'ArrowUp') { sel = list[(i - 1 + list.length) % list.length].id; showSide(); e.preventDefault(); }
        else if (e.code === 'KeyQ' || e.code === 'KeyE') { const na = age + (e.code === 'KeyE' ? 1 : -1); if (na >= 0 && na <= G.age) { age = na; sel = null; buildTabs(); showSide(); } }
        else if (e.code === 'Enter' && sel) side.querySelector('.btn')?.click();
        else if (e.code === 'KeyT') close();
      });
      el.tabIndex = -1;
      const draw = () => {
        raf = requestAnimationFrame(draw);
        const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); if (!cam.fitted) { fit(); cam.fitted = true; } }
        const time = (performance.now() - t0) / 1000;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        // backdrop: age-colored blueprint grid
        const ac = R.ages[age].color; ctx.globalAlpha = .12; ctx.strokeStyle = ac; ctx.lineWidth = 1;
        for (let x = (cam.x % 40 + 40) % 40; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = (cam.y % 40 + 40) % 40; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        ctx.globalAlpha = 1;
        ctx.save(); ctx.translate(cam.x, cam.y); ctx.scale(cam.s, cam.s);
        const ns = nodes();
        // prerequisite lines
        for (const t of ns) for (const r of t.req) {
          const a = pos(R.tech[r]), b = pos(t), done = G.state.tech[r], both = done && G.state.tech[t.id];
          ctx.beginPath(); ctx.moveTo(a.x + NODE, a.y); const mx = (a.x + b.x) / 2; ctx.bezierCurveTo(mx, a.y, mx, b.y, b.x - NODE, b.y);
          ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.setLineDash([]); ctx.stroke();
          ctx.lineWidth = 4.5; ctx.strokeStyle = both ? GOLD : done ? '#c9b8ff' : '#5a4a78'; if (!done) ctx.setLineDash([8, 7]); ctx.lineDashOffset = done && !both ? -time * 30 : 0; ctx.stroke(); ctx.setLineDash([]);
        }
        for (const t of ns) {
          const p = pos(t), st = techStatus(t), [cc] = CAT[t.cat], cap = t.capstone, R0 = cap ? NODE + 8 : NODE, hov = hover === t.id, isSel = sel === t.id;
          ctx.save(); ctx.translate(p.x, p.y); const sc = (hov ? 1.07 : 1) * (st === 'available' ? 1 + Math.sin(time * 4) * .03 : 1); ctx.scale(sc, sc);
          if (st === 'available') { ctx.shadowColor = cc; ctx.shadowBlur = 22 + Math.sin(time * 4) * 8; }
          if (isSel) { ctx.beginPath(); ctx.arc(0, 0, R0 + 9, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -time * 20; ctx.stroke(); ctx.setLineDash([]); }
          // body
          ctx.beginPath(); if (cap) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 - Math.PI / 2, r = i % 2 ? R0 - 5 : R0 + 3; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); } else rr(ctx, -R0, -R0, R0 * 2, R0 * 2, 18);
          const dim = st === 'locked' || st === 'future';
          ctx.fillStyle = st === 'researched' ? cc : dim ? '#3a3050' : st === 'gated' ? '#4a2a5a' : '#463a66'; ctx.fill();
          ctx.shadowBlur = 0; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
          ctx.lineWidth = 3; ctx.strokeStyle = st === 'researched' ? GOLD : st === 'available' ? cc : dim ? '#4a4060' : '#7a6a9a';
          ctx.beginPath(); if (cap) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 - Math.PI / 2, r = (i % 2 ? R0 - 5 : R0 + 3) - 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); } else rr(ctx, -R0 + 5, -R0 + 5, R0 * 2 - 10, R0 * 2 - 10, 13); ctx.stroke();
          ctx.globalAlpha = dim ? .35 : 1; drawIcon(ctx, t.icon, 0, 0, cap ? 44 : 38); ctx.globalAlpha = 1;
          if (st === 'researched') { ctx.beginPath(); ctx.arc(R0 - 6, -R0 + 6, 11, 0, 7); ctx.fillStyle = '#5bc06a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.moveTo(R0 - 11, -R0 + 6); ctx.lineTo(R0 - 7, -R0 + 10); ctx.lineTo(R0 - 1, -R0 + 1); ctx.strokeStyle = '#fff'; ctx.stroke(); }
          if (dim || st === 'gated') { ctx.save(); ctx.translate(R0 - 8, -R0 + 8); ctx.fillStyle = st === 'gated' ? '#ff5ac8' : '#8a7aa8'; rr(ctx, -8, -3, 16, 12, 3); ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -3, 5, Math.PI, 0); ctx.stroke(); ctx.restore(); }
          if (st === 'available' || st === 'ready') { ctx.beginPath(); ctx.arc(-R0 + 6, -R0 + 6, 7, 0, 7); ctx.fillStyle = st === 'available' ? '#9dffb0' : '#ff8a9a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke(); }
          ctx.restore();
          // label
          ctx.font = `900 ${cap ? 14 : 12.5}px Nunito, sans-serif`; ctx.textAlign = 'center';
          const words = t.name.split(' '), lines = []; let cur = '';
          for (const w of words) { const tryS = cur ? cur + ' ' + w : w; if (ctx.measureText(tryS).width > COLW - 40 && cur) { lines.push(cur); cur = w; } else cur = tryS; } lines.push(cur);
          lines.slice(0, 2).forEach((ln, i) => { const y = p.y + R0 + 18 + i * 14; ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(ln, p.x, y); ctx.fillStyle = st === 'locked' || st === 'future' ? '#8a7aa8' : st === 'researched' ? GOLD : PAPER; ctx.fillText(ln, p.x, y); });
        }
        // bursts
        for (const b of bursts) {
          b.life -= 1 / 60;
          if (b.ring) { ctx.beginPath(); ctx.arc(b.x, b.y, (1 - b.life) * 140, 0, 7); ctx.globalAlpha = Math.max(0, b.life); ctx.lineWidth = 6; ctx.strokeStyle = GOLD; ctx.stroke(); ctx.globalAlpha = 1; continue; }
          b.x += b.vx / 60; b.y += b.vy / 60; b.vy += 4; b.vx *= .97; b.vy *= .97;
          ctx.globalAlpha = Math.max(0, b.life); ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x, b.y, 5 * b.life + 1, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        }
        bursts = bursts.filter(b => b.life > 0);
        ctx.restore();
        // age title watermark
        ctx.font = "28px 'Luckiest Guy', system-ui"; ctx.textAlign = 'left'; ctx.globalAlpha = .18; ctx.fillStyle = ac; ctx.fillText(R.ages[age].name.toUpperCase(), 14, H - 14); ctx.globalAlpha = 1;
      };
      buildTabs(); showSide(); draw();
      if (arg.select) { sel = arg.select; showSide(); }
      setTimeout(() => el.focus(), 0);
    }, { cls: 'ec-wide', onClose: () => { cancelAnimationFrame(raf); open = null; G.sfx('ui_close'); if (scene?.player) scene.player.busy = false; } });
    open = m; G.sfx('ui_open');
  },
  close() { open?.close(); },
};
