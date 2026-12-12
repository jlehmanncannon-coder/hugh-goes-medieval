// Journal screen (R.screens.journal): missions (active/completed, steps, rewards, tracking) and Hugh's Notes.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { modal, h, injectCSS } from '../core/ui.js';
import { S, fmt, vars } from './util.js';
import { mstate, curStep, stepLabel, stepRegion, trackedMission, updateObjective } from './missions.js';
import { CODEX, CATS, isUnlocked } from './codex.js';

injectCSS('story-journal', `
.jr{width:min(980px,94vw);height:min(640px,86vh);display:flex;flex-direction:column;padding:0!important;overflow:hidden!important;background:#2a2140}
.jr-head{display:flex;align-items:center;gap:14px;padding:14px 18px 10px;background:#1b1426;border-bottom:4px solid #1b1426}
.jr-head h2{margin:0!important;font-size:30px!important}
.jr-tabs{display:flex;gap:6px;margin-left:12px}
.jr-tab{all:unset;cursor:pointer;font:18px 'Luckiest Guy',system-ui;padding:7px 14px 4px;border:3px solid #1b1426;border-radius:10px;background:#4a3a6a;color:#fff4dc}
.jr-tab.on{background:#ffc53d;color:#1b1426}
.jr-x{margin-left:auto}
.jr-obj{padding:8px 18px;background:#3a2f58;font:800 15px Nunito;color:#fff4dc;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.jr-obj b{color:#ffc53d}.jr-obj .eta{margin-left:auto;color:#ff9aa8}
.jr-body{flex:1;display:flex;min-height:0}
.jr-list{width:330px;flex:0 0 330px;overflow:auto;padding:10px;border-right:3px solid #1b1426;background:#251d38}
.jr-sec{font:15px 'Luckiest Guy',system-ui;color:#b8a8d8;margin:10px 6px 4px;letter-spacing:.5px}
.jr-item{all:unset;display:block;box-sizing:border-box;width:100%;cursor:pointer;padding:8px 10px;border-radius:10px;margin:3px 0;font:800 15px/1.25 Nunito;color:#fff4dc;border:2px solid transparent}
.jr-item:hover{background:#3a2f58}.jr-item.on{background:#4a3a6a;border-color:#ffc53d}
.jr-item.done{color:#9a8ab8;text-decoration:line-through;text-decoration-color:rgba(255,255,255,.25)}
.jr-item .tg{display:inline-block;width:18px;color:#ffc53d}.jr-item .tg.side{color:#7ff5e8}
.jr-item.locked{color:#6a5a8a;font-style:italic;cursor:default}
.jr-detail{flex:1;overflow:auto;padding:18px 22px;color:#fff4dc}
.jr-detail h3{font:28px/1.1 'Luckiest Guy',system-ui;color:#ffc53d;margin:0 0 4px}
.jr-detail .kind{font:800 13px Nunito;color:#b8a8d8;text-transform:uppercase;letter-spacing:1px}
.jr-detail p{font:600 16px/1.5 Nunito;margin:10px 0}
.jr-steps{list-style:none;margin:12px 0;padding:0}
.jr-steps li{padding:7px 10px 7px 34px;position:relative;font:700 15px/1.3 Nunito;border-radius:8px;margin:3px 0}
.jr-steps li:before{content:'';position:absolute;left:9px;top:9px;width:14px;height:14px;border-radius:4px;border:2px solid #b8a8d8}
.jr-steps li.done{color:#9a8ab8;text-decoration:line-through}.jr-steps li.done:before{background:#5ae0a0;border-color:#5ae0a0}
.jr-steps li.cur{background:#3a2f58;color:#fff}.jr-steps li.cur:before{border-color:#ffc53d;box-shadow:0 0 0 3px rgba(255,197,61,.3)}
.jr-steps li.hid{color:#6a5a8a;font-style:italic}
.jr-steps .where{display:block;font-size:12px;color:#7ff5e8;font-weight:800}
.jr-rew{font:800 14px Nunito;color:#ffc53d}
.jr-note{background:#fff4dc;color:#1b1426;border:3px solid #1b1426;border-radius:6px 16px 10px 14px;padding:16px 18px;box-shadow:0 5px 0 #1b1426;transform:rotate(-.6deg);font:600 17px/1.5 Nunito;position:relative}
.jr-note:before{content:'';position:absolute;top:-10px;left:40%;width:80px;height:20px;background:rgba(255,197,61,.7);transform:rotate(2deg)}
.jr-note .sig{display:block;text-align:right;font-style:italic;color:#6a5a8a;margin-top:8px;font-size:14px}
.jr-empty{color:#9a8ab8;font:700 15px Nunito;padding:16px}
.jr-count{font:800 13px Nunito;color:#b8a8d8;margin-left:6px}
@media (max-width:700px){.jr-body{flex-direction:column}.jr-list{width:auto;flex:0 0 40%;border-right:0;border-bottom:3px solid #1b1426}}
`);

let cur = null;
function missionSteps(m) {
  const s = mstate(m.id); const done = s?.status === 'done';
  return m.steps.map((st, i) => {
    let cls = 'hid', text = '???', where = '';
    if (done || (s && i < s.step)) { cls = 'done'; text = st.label || stepLabel(st, m); }
    else if (s && i === s.step) { cls = 'cur'; text = stepLabel(st, m); const r = stepRegion(st, m); if (r) where = R.regions[r]?.name || r; }
    return h('li', { class: cls }, text, where ? h('span', { class: 'where', text: '→ ' + where }) : null);
  });
}
function rewardText(r) {
  if (!r) return '';
  const parts = [];
  for (const k in r) { const v = r[k]; if (k === 'gold') parts.push(`${fmt(v)} gold`); else if (k === 'crew') parts.push(`Crew: ${R.crew?.[v]?.name || R.npcs[v]?.name || v}`); else if (k === 'weapon') parts.push(`Weapon: ${R.weapons[v]?.name || v}`); else if (typeof v === 'number' && R.resources[k]) parts.push(`${v} ${R.resources[k].name}`); }
  return parts.join(' · ');
}
function open(arg = {}) {
  if (cur) { cur.close(); return; }
  if (!G.state) return;
  let tab = arg.tab || 'missions', selM = trackedMission()?.id || null, selCat = 'people', selNote = null;
  G.sfx('ui_open');
  cur = modal((el, close) => {
    el.classList.add('jr');
    const onKey = e => { if (e.code === 'KeyN' || e.code === 'KeyJ') { e.preventDefault(); e.stopPropagation(); close(); } };
    addEventListener('keydown', onKey, true); el._off = () => removeEventListener('keydown', onKey, true);
    const render = () => {
      el.innerHTML = '';
      const head = h('div', { class: 'jr-head' }, h('h2', { text: 'Journal' }),
        h('div', { class: 'jr-tabs' },
          h('button', { class: 'jr-tab' + (tab === 'missions' ? ' on' : ''), onclick: () => { tab = 'missions'; render(); }, text: 'Missions' }),
          h('button', { class: 'jr-tab' + (tab === 'notes' ? ' on' : ''), onclick: () => { tab = 'notes'; render(); }, text: 'Hugh\'s Notes' })),
        h('button', { class: 'btn jr-x', onclick: close, text: 'Close (N)' }));
      el.append(head);
      const o = R.objective; const s = G.state; const left = 2300 - s.year;
      el.append(h('div', { class: 'jr-obj' }, h('span', {}, 'Current objective: ', h('b', { text: o ? o.label : (s.flags[`story_age${s.age}_ready`] ? 'Research the age capstone at the techbench' : 'Explore, commit crimes, get rich') })),
        h('span', { class: 'eta', text: `Year ${s.year} · ${left > 0 ? `Swarm ETA: ${left} years` : 'The Swarm is due!'}` })));
      const body = h('div', { class: 'jr-body' }); el.append(body);
      const list = h('div', { class: 'jr-list' }), det = h('div', { class: 'jr-detail' }); body.append(list, det);
      if (tab === 'missions') renderMissions(list, det, render); else renderNotes(list, det, render);
    };
    const renderMissions = (list, det, rr) => {
      const all = Object.values(R.missions);
      const act = all.filter(m => mstate(m.id)?.status === 'active').sort((a, b) => (b.main - a.main) || (a.age - b.age) || ((a.order || 0) - (b.order || 0)));
      const done = all.filter(m => mstate(m.id)?.status === 'done').sort((a, b) => (mstate(b.id).doneAt || 0) - (mstate(a.id).doneAt || 0));
      if (!selM || !mstate(selM)) selM = act[0]?.id || done[0]?.id || null;
      const item = m => { const st = mstate(m.id); const b = h('button', { class: 'jr-item' + (m.id === selM ? ' on' : '') + (st.status === 'done' ? ' done' : ''), onclick: () => { selM = m.id; rr(); } }, h('span', { class: 'tg' + (m.main ? '' : ' side'), text: m.main ? '★' : '◆' }), m.title); return b; };
      list.append(h('div', { class: 'jr-sec', text: `Active (${act.length})` }));
      if (!act.length) list.append(h('div', { class: 'jr-empty', text: 'No active missions. Look for "!" above people\'s heads.' }));
      act.forEach(m => list.append(item(m)));
      list.append(h('div', { class: 'jr-sec', text: `Completed (${done.length})` }));
      done.forEach(m => list.append(item(m)));
      const m = R.missions[selM];
      if (!m) { det.append(h('div', { class: 'jr-empty', text: 'Nothing here yet. Hugh is between customers.' })); return; }
      const st = mstate(m.id);
      det.append(h('div', { class: 'kind', text: `${m.main ? 'Main mission' : 'Side mission'} · ${R.ages[m.age]?.name || ''}${st.status === 'done' ? ' · Complete' : ''}` }), h('h3', { text: m.title }), h('p', { text: vars(m.desc || '') }), h('ul', { class: 'jr-steps' }, missionSteps(m)));
      const rw = rewardText(m.reward); if (rw) det.append(h('div', { class: 'jr-rew', text: 'Reward: ' + rw }));
      if (st.status === 'active') {
        const tracked = (S().tracked || trackedMission()?.id) === m.id;
        det.append(h('div', { style: 'margin-top:14px' }, h('button', { class: 'btn', disabled: tracked, onclick: () => { S().tracked = m.id; updateObjective(); rr(); }, text: tracked ? 'Tracking' : 'Track this mission' })));
      }
    };
    const renderNotes = (list, det, rr) => {
      for (const [cat, name] of CATS) {
        const entries = Object.values(CODEX).filter(c => c.cat === cat);
        const un = entries.filter(c => isUnlocked(c.id));
        list.append(h('div', { class: 'jr-sec' }, name, h('span', { class: 'jr-count', text: `${un.length}/${entries.length}` })));
        for (const c of entries) {
          if (isUnlocked(c.id)) list.append(h('button', { class: 'jr-item' + (selNote === c.id ? ' on' : ''), onclick: () => { selNote = c.id; rr(); }, text: c.title }));
        }
        if (entries.length > un.length) list.append(h('div', { class: 'jr-item locked', text: `+ ${entries.length - un.length} undiscovered` }));
      }
      const c = CODEX[selNote] || Object.values(CODEX).find(x => isUnlocked(x.id));
      if (!c) { det.append(h('div', { class: 'jr-empty', text: 'No notes yet.' })); return; }
      det.append(h('div', { class: 'kind', text: CATS.find(x => x[0] === c.cat)?.[1] || '' }), h('h3', { text: c.title }), h('div', { class: 'jr-note' }, vars(c.text), h('span', { class: 'sig', text: '- H.' })));
    };
    render();
  }, { onClose: () => { cur?.el?._off?.(); cur = null; G.sfx('ui_close'); } });
}
R.screens.journal = { open, close() { cur?.close(); } };
