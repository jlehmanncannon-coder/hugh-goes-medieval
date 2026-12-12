// Lair buildings: defs (R.buildings), plot & building props, R.screens.build, income per minute.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { Entity } from '../core/entity.js';
import { modal, h, esc } from '../core/ui.js';
import { INK, GOLD, RED, TEAL, PAPER, box, circ, ell, poly, rr, fillStroke, ol, shade, label, costHTML, bundleText, ageMult, resOf, scaleCost, fmt, E } from './util.js';
import { bonuses, invalidate } from './stats.js';
import { applyEffects } from './tech.js';
import { iconURL } from './icons.js';
import { walletHTML } from './techscreen.js';

const smoke = (ctx, t, x, y, c = 'rgba(230,230,240,.8)', n = 3) => { for (let i = 0; i < n; i++) { const k = (t * .5 + i / n) % 1; ctx.globalAlpha = (1 - k) * .8; circ(ctx, x + Math.sin(t * 2 + i) * 5 * k, y - k * 40, 5 + k * 9, c, 2); } ctx.globalAlpha = 1; };
const win = (ctx, x, y, w = 10, h = 10, lit = true) => box(ctx, x, y, w, h, lit ? '#ffe08a' : '#3a3050', 2, 2.5);
const roof = (ctx, x0, x1, y, peak, col) => poly(ctx, [x0 - 6, y, (x0 + x1) / 2, y - peak, x1 + 6, y], col);
const stars = (ctx, n, x, y) => { for (let i = 0; i < n; i++) { const px = x + (i - (n - 1) / 2) * 12; const p = []; for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + j * Math.PI / 5, r = j % 2 ? 2.4 : 5.5; p.push(px + Math.cos(a) * r, y + Math.sin(a) * r); } poly(ctx, p, GOLD, 1.5); } };

// lvlFx: per-level one-time player deltas (index 0 = level 1). bonus: soft bonus per level. income: per level per minute. ammo: rounds/min/level.
const B = [
  { id: 'goose_pen', age: 0, name: 'Goose Pen', icon: 'goose', g: 70, r: 4, income: { gold: 9, timber: .6 }, desc: 'Geese guard the lair and lay golden-ish eggs. Income: gold + timber.', line: 'HONK. (Translation: we are unionizing.)',
    draw(c, t, L) { box(c, -50, -18, 100, 30, '#8a6a3a', 4); for (let x = -46; x <= 46; x += 11) box(c, x - 2, -34, 4, 20, '#b9844a', 1, 2); box(c, -50, -30, 100, 5, '#b9844a', 1, 2); for (let i = 0; i < L + 1; i++) { const gx = -30 + i * 22, gy = -4 + Math.sin(t * 3 + i) * 2; ell(c, gx, gy, 9, 6, '#fff', 2.5); c.beginPath(); c.moveTo(gx - 5, gy - 3); c.quadraticCurveTo(gx - 9, gy - 14, gx - 4, gy - 16); ol(c, 6); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); poly(c, [gx - 6, gy - 16, gx - 12, gy - 14, gx - 6, gy - 13], '#ff9a3a', 1.5); } circ(c, 36, -2, 5, GOLD, 2); } },
  { id: 'bog_still', age: 0, tech: 't0_still', name: 'Bog Still', icon: 'flask', g: 110, r: 6, lvlFx: [{ maxFlasks: 1 }, { up: { healMult: .15 } }, { maxFlasks: 1 }], desc: 'Distills swamp into medicine. +Flasks, better healing.', line: 'It bubbles. It gurgles. Once, it said my name.',
    draw(c, t, L) { box(c, -14, -70, 10, 30, '#8a7a6a', 2); ell(c, 0, -24, 32, 26, '#c8783a'); ell(c, 0, -46, 20, 8, '#d8884a'); c.beginPath(); c.moveTo(14, -40); c.quadraticCurveTo(46, -50, 42, -10); ol(c, 6); c.stroke(); c.strokeStyle = '#d8884a'; c.lineWidth = 3; c.stroke(); box(c, 34, -12, 18, 14, '#5bc06a', 3); smoke(c, t, -9, -74, 'rgba(160,220,120,.8)'); circ(c, -40, -6, 8, '#ff7a2a', 2); circ(c, -40, -10, 4, GOLD, 0); } },
  { id: 'lookout_tree', age: 0, name: 'Lookout Tree', icon: 'eye', g: 90, r: 5, bonus: { heatDecay: .3, squadLess: .34 }, desc: 'A treehouse with a view. Heat fades faster; fewer guard squads.', line: 'I can see my lair from here. It is directly below me.',
    draw(c, t) { box(c, -8, -70, 16, 72, '#7a5028', 3); ell(c, 0, -92, 46, 30, '#4a9a3a'); ell(c, -20, -80, 24, 16, '#5aaa4a', 2); box(c, -26, -86, 52, 20, '#b9844a', 3); poly(c, [-30, -86, 0, -104, 30, -86], RED); circ(c, 8, -76, 5, '#fff', 2); c.fillStyle = INK; c.beginPath(); c.arc(9 + Math.sin(t) * 2, -76, 2.5, 0, 7); c.fill(); } },
  { id: 'smithy', age: 1, tech: 't1_smithy', name: 'Smithy', icon: 'anvil', g: 120, r: 6, o: 5, income: { iron: .7 }, lvlFx: [{ up: { dmgMult: .06 } }, { up: { dmgMult: .06 } }, { up: { dmgMult: .08 } }], desc: 'Sharpens everything. Weapon damage up; iron trickle.', line: 'He has hit the same sword 9,000 times. He says it is "almost".',
    draw(c, t) { box(c, -54, -50, 108, 52, '#8a8a96', 4); roof(c, -54, 54, -50, 30, '#6a4a3a'); box(c, -20, -34, 40, 36, '#2a1a1a', 3); c.fillStyle = `rgba(255,${120 + Math.sin(t * 8) * 40},40,.9)`; c.fillRect(-16, -22, 32, 22); box(c, 30, -96, 14, 30, '#6a6a76', 2); smoke(c, t, 37, -100); poly(c, [-50, 2, -30, 2, -34, -6, -46, -6], '#4a4a5a', 2); } },
  { id: 'counting_house', age: 1, name: 'Counting House', icon: 'coin', g: 130, r: 6, o: 4, income: { gold: 14 }, bonus: { crimeGold: .05 }, desc: 'Mildred-approved. Gold income, and crime pays slightly better.', line: 'Every coin is counted twice. Once by a goose.',
    draw(c, t) { box(c, -48, -60, 96, 62, '#d8c8a8', 4); for (let x = -40; x <= 36; x += 19) box(c, x, -56, 8, 56, '#e8dcc0', 1, 2); poly(c, [-56, -60, 0, -86, 56, -60], '#c8b898'); circ(c, 0, -70, 8, GOLD, 2.5); box(c, -10, -22, 20, 24, '#6a4028', 2); } },
  { id: 'artist_studio', age: 2, name: "Forger's Studio", icon: 'quill', g: 140, r: 7, o: 5, income: { gold: 22 }, bonus: { research: .03 }, desc: '"Original" masterpieces. Gold income, slightly cheaper research.', line: 'Our latest original is a copy of a copy. Very avant-garde.',
    draw(c, t) { box(c, -52, -56, 104, 58, '#e8b8c8', 4); roof(c, -52, 52, -56, 26, '#8a3a5a'); box(c, -40, -44, 30, 24, '#fff4dc', 2); c.fillStyle = '#3a8aff'; c.fillRect(-36, -40, 10, 8); c.fillStyle = GOLD; c.fillRect(-24, -34, 10, 10); win(c, 12, -44, 28, 20); box(c, 60, -30, 4, 32, '#7a5028', 1, 2); box(c, 50, -48, 26, 22, '#fff4dc', 2, 2.5); c.fillStyle = RED; c.beginPath(); c.arc(63, -37, 5, 0, 7); c.fill(); } },
  { id: 'powder_mill', age: 2, tech: 't2_powder', name: 'Powder Mill', icon: 'bomb', g: 150, r: 7, o: 5, income: { saltpeter: .7 }, ammo: 6, desc: 'Grinds boom-dust. Produces ammo and saltpeter every minute.', line: 'No open flames. No closed flames. No flames with opinions.',
    draw(c, t) { box(c, -46, -54, 76, 56, '#b8a888', 4); roof(c, -46, 30, -54, 22, '#7a5a3a'); c.save(); c.translate(40, -40); c.rotate(t * 1.2); for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); box(c, -4, -38, 8, 34, '#e8dcc0', 2, 2.5); } c.restore(); circ(c, 40, -40, 6, '#6a4a3a'); for (let i = 0; i < 3; i++) circ(c, -32 + i * 13, -6, 6, '#3a3448', 2); } },
  { id: 'gymnasium', age: 3, name: 'Boxing Gymnasium', icon: 'heart', g: 170, r: 8, o: 6, lvlFx: [{ maxHp: 20, maxStamina: 10 }, { maxHp: 20, maxStamina: 10 }, { maxHp: 30, maxStamina: 15 }], desc: 'Gentlemanly fisticuffs. More HP and stamina for Hugh.', line: 'I punched a bag. I apologized to the bag. We are friends now.',
    draw(c, t) { box(c, -50, -58, 100, 60, '#a85a4a', 4); box(c, -50, -66, 100, 10, '#7a3a2a', 2); label(c, 'GYM', 0, -48, 14, GOLD); box(c, -12, -26, 24, 28, '#4a2a2a', 2); c.save(); c.translate(36, -30 + Math.sin(t * 5) * 2); c.rotate(Math.sin(t * 3) * .2); box(c, -6, 0, 12, 22, RED, 5, 2.5); c.restore(); } },
  { id: 'steam_works', age: 3, tech: 't3_works', name: 'Steam Works', icon: 'factory', g: 180, r: 8, o: 6, income: { gold: 36, coal: 1 }, desc: 'Turns coal into gold, and air into character. Big income.', line: 'Productivity is up 400%. Visibility is down 400%.',
    draw(c, t) { poly(c, [-58, 2, -58, -40, -36, -56, -36, -40, -14, -56, -14, -40, 30, -40, 30, 2], '#8a5a4a'); for (let i = 0; i < 3; i++) win(c, -50 + i * 22, -30, 12, 12, Math.sin(t * 2 + i) > -.5); box(c, 34, -100, 16, 102, '#6a5a5a', 2); box(c, 32, -104, 20, 8, '#4a3a3a', 2, 2.5); smoke(c, t, 42, -108, 'rgba(90,85,100,.8)', 4); c.save(); c.translate(-2, -14); c.rotate(t * 2); for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); box(c, -2, -12, 4, 6, '#c9a04a', 1, 1.5); } circ(c, 0, 0, 9, '#c9a04a', 2.5); c.restore(); } },
  { id: 'fixers_office', age: 3, tech: 't3_fixer', name: "Fixer's Office", icon: 'mask', g: 160, r: 7, o: 5, bonus: { heatDecay: .4, heatGain: .08 }, desc: 'A man who knows a man who forgets things. Heat fades much faster.', line: '"What robbery?" — the Fixer, about every robbery.',
    draw(c, t) { box(c, -44, -56, 88, 58, '#4a4a5a', 4); box(c, -32, -48, 64, 14, '#2a2a3a', 2); label(c, 'NOT A SPEAKEASY', 0, -37, 9, '#ff8acb'); box(c, -10, -28, 20, 30, '#2a1a1a', 2); box(c, -4, -20, 8, 3, '#ffe08a', 0, 0); win(c, -36, -26, 14, 12, Math.sin(t * 1.3) > 0); win(c, 22, -26, 14, 12); } },
  { id: 'armory', age: 4, name: 'Armory', icon: 'ammo', g: 190, r: 8, o: 6, ammo: 14, lvlFx: [{ up: { dmgMult: .05 } }, { up: { dmgMult: .05 } }, { up: { dmgMult: .05 } }], desc: 'Racks of polite persuasion. Ammo every minute, and a bit more damage.', line: 'Every gun is labeled. The labels say "please".',
    draw(c, t) { box(c, -52, -50, 104, 52, '#5a6a5a', 4); box(c, -52, -58, 104, 10, '#3a4a3a', 2); box(c, -40, -38, 80, 30, '#2a2a2a', 2); for (let i = 0; i < 6; i++) box(c, -34 + i * 12, -36, 5, 26, '#8a8a8a', 1, 1.5); label(c, 'ARMORY', 0, -51, 10, PAPER); } },
  { id: 'server_room', age: 4, tech: 't4_server', name: 'Server Room', icon: 'chip', g: 210, r: 9, o: 7, income: { gold: 62 }, bonus: { crimeType: { hack: .1 } }, desc: 'Blinking lights that print money. Huge gold income; hacking pays more.', line: 'The fans are loud. The money is quiet. I like the money.',
    draw(c, t) { for (let i = 0; i < 3; i++) { const x = -48 + i * 34; box(c, x, -76, 28, 78, '#2a2a3a', 3); for (let j = 0; j < 7; j++) { c.fillStyle = (Math.sin(t * 9 + i * 7 + j * 3) > 0) ? '#5bff8a' : '#1a4a2a'; c.fillRect(x + 6, -68 + j * 10, 4, 4); c.fillStyle = (Math.sin(t * 7 + i + j * 5) > .3) ? '#ffc53d' : '#4a3a1a'; c.fillRect(x + 14, -68 + j * 10, 4, 4); } } } },
  { id: 'pr_firm', age: 4, tech: 't4_pr', name: 'PR Firm', icon: 'mask', g: 200, r: 8, o: 6, bonus: { heatDecay: .5, squadLess: .34 }, desc: 'Spin doctors. Heat fades fast; fewer squads come knocking.', line: 'Today\'s headline: "Local Robot Extremely Polite, Probably Fine."',
    draw(c, t) { box(c, -40, -88, 80, 90, '#8ab0d8', 4); for (let y = -80; y < -10; y += 16) for (let x = -32; x < 32; x += 16) win(c, x, y, 10, 10, (x + y) % 3 !== 0); box(c, -10, -14, 20, 16, '#3a4a6a', 2); box(c, -30, -100, 60, 14, '#fff', 3); label(c, 'SPIN & CO', 0, -89, 10, RED); } },
  { id: 'hangar', age: 5, name: 'Hangar', icon: 'rocket', g: 240, r: 9, o: 7, income: { gold: 70, oil: .8 }, bonus: { crimeType: { highway: .1 } }, desc: 'Fuel and getaway ships. Gold + oil income; cargo jobs pay more.', line: 'Our getaway rocket has cupholders. I fought for the cupholders.',
    draw(c, t) { c.beginPath(); c.moveTo(-62, 2); c.lineTo(-62, -30); c.quadraticCurveTo(0, -90, 62, -30); c.lineTo(62, 2); c.closePath(); fillStroke(c, '#b8c0c8', 4); box(c, -36, -36, 72, 38, '#2a2a3a', 3); c.save(); c.translate(0, -4); poly(c, [0, -32, 10, -10, 8, 4, -8, 4, -10, -10], '#eef', 2.5); circ(c, 0, -14, 3.5, TEAL, 1.5); c.restore(); } },
  { id: 'uplink', age: 5, tech: 't5_uplink', name: 'Satellite Uplink', icon: 'dish', g: 250, r: 10, o: 7, income: { gold: 80, silicon: 1 }, desc: 'Sells your neighbors\' data back to your neighbors. Gold + silicon.', line: 'We now receive 4,000 channels. All of them are geese.',
    draw(c, t) { box(c, -30, -26, 60, 28, '#8a9aa8', 4); box(c, -4, -56, 8, 32, '#6a7a88', 2); c.save(); c.translate(0, -60); c.rotate(-.5 + Math.sin(t * .5) * .2); c.beginPath(); c.ellipse(0, 0, 36, 20, 0, 0, Math.PI); fillStroke(c, '#e8eef4'); box(c, -2, -24, 4, 24, '#555', 1, 2); circ(c, 0, -26, 4, RED, 2); c.restore(); } },
  { id: 'med_bay', age: 5, tech: 't5_medbay', name: 'Med Bay', icon: 'cross', g: 240, r: 10, o: 7, lvlFx: [{ maxHp: 30 }, { maxFlasks: 1 }, { maxHp: 40, up: { healMult: .15 } }], desc: 'Robot repair & lollipops. More HP, a flask, better healing.', line: 'The lollipop dispenser is the real medicine.',
    draw(c, t) { box(c, -48, -54, 96, 56, '#f0f4f8', 4); box(c, -14, -50, 28, 28, '#fff', 2); c.fillStyle = RED; c.fillRect(-4, -46, 8, 20); c.fillRect(-10, -40, 20, 8); box(c, -10, -18, 20, 20, '#9ad0e0', 2); c.globalAlpha = .5 + Math.sin(t * 4) * .3; circ(c, 40, -60, 5, RED, 2); c.globalAlpha = 1; } },
  { id: 'war_room', age: 6, name: 'War Room', icon: 'planet', g: 260, r: 10, o: 8, bonus: { research: .05, yearRate: .03 }, desc: 'Holographic star charts. Cheaper research, faster progress.', line: 'I move tiny ships around a big table. Then the big ships copy me.',
    draw(c, t) { box(c, -54, -40, 108, 42, '#3a2a5a', 4); ell(c, 0, -46, 44, 12, '#2a1a4a'); c.globalAlpha = .7; for (let i = 0; i < 5; i++) { const a = t * .6 + i * 1.25; circ(c, Math.cos(a) * 32, -60 + Math.sin(a) * 8 - 10, 4 + i % 3, ['#6a7aff', TEAL, '#c05aff', GOLD, RED][i], 1.5); } c.globalAlpha = 1; } },
  { id: 'xenite_refinery', age: 6, tech: 't6_refinery', name: 'Xenite Refinery', icon: 'factory', g: 280, r: 10, o: 8, income: { gold: 120, xenite: 1.2 }, desc: 'Purple rocks in, purple money out. Gold + xenite income.', line: 'The fumes taste like grape. Do not taste the fumes.',
    draw(c, t) { box(c, -56, -50, 82, 52, '#4a3a6a', 4); box(c, 30, -90, 22, 92, '#5a4a7a', 3); c.shadowColor = '#c05aff'; c.shadowBlur = 14; ell(c, -14, -64, 20, 14, '#c05aff'); c.shadowBlur = 0; smoke(c, t, 41, -94, 'rgba(200,120,255,.7)'); for (let i = 0; i < 3; i++) win(c, -48 + i * 18, -34, 10, 10, true); } },
  { id: 'shield_gen', age: 6, tech: 't6_shield', name: 'Shield Generator', icon: 'shield', g: 280, r: 10, o: 8, lvlFx: [{ up: { armor: .04 } }, { up: { armor: .04 } }, { up: { armor: .05 } }], bonus: { squadLess: .5 }, desc: 'A dome of nope. Armor for Hugh, fewer squads.', line: 'The dome is impenetrable. Except by birds. Birds are exempt.',
    draw(c, t) { box(c, -24, -30, 48, 32, '#5a6a7a', 4); box(c, -6, -70, 12, 42, '#8a9aa8', 2); c.shadowColor = TEAL; c.shadowBlur = 16; circ(c, 0, -74, 9, '#9ff', 2.5); c.shadowBlur = 0; c.globalAlpha = .18 + Math.sin(t * 2) * .06; c.beginPath(); c.arc(0, 0, 70, Math.PI, 0); c.fillStyle = TEAL; c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(0, 0, 70, Math.PI, 0); c.strokeStyle = 'rgba(46,196,182,.6)'; c.lineWidth = 2; c.stroke(); } },
];
for (const b of B) R.buildings[b.id] = { levels: 3, ...b };

export const buildingCost = (def, level) => { const k = [1, 2.2, 4][level - 1] || 4, rk = [1, 2, 3][level - 1] || 3; const c = { gold: Math.round(def.g * ageMult(def.age) * k / 5) * 5 }; if (def.r) c[resOf(def.age)] = def.r * rk; if (def.o && def.age > 0) c[resOf(def.age - 1)] = def.o * rk; return c; };
export const buildingUnlocked = def => def.age <= G.age && (!def.tech || G.state.tech[def.tech]);
const crewBoost = id => Object.values(G.state.crew).some(c => c.recruited && c.assigned === id) ? 1.5 : 1;

export function incomePerMin() {
  const out = {}, s = G.state, mult = 1 + bonuses().income;
  for (const id in s.lair.buildings) {
    const def = R.buildings[id], st = s.lair.buildings[id]; if (!def?.income) continue;
    for (const k in def.income) out[k] = (out[k] || 0) + def.income[k] * ageMult(k === 'gold' ? def.age : 0) * st.level * mult * crewBoost(id);
  }
  for (const k in s.econ.protection) out.gold = (out.gold || 0) + s.econ.protection[k] * mult;
  return out;
}
export function ammoPerMin() { let n = 0; for (const id in G.state.lair.buildings) { const d = R.buildings[id]; if (d?.ammo) n += d.ammo * G.state.lair.buildings[id].level * crewBoost(id); } return Math.round(n); }
// n = "rounds" in generic units (20 = one shop bundle); spread over every ammo type Hugh's weapons use.
export function ammoTypes() { const W = R.weaponsApi; const p = G.state.player; return [...new Set(p.weapons.map(id => W?.ammoTypeOf ? W.ammoTypeOf(id) : (R.weapons[id]?.type === 'ranged' ? id : null)).filter(Boolean))]; }
export function giveAmmo(n) {
  if (!n) return 0; const p = G.state.player, W = R.weaponsApi, types = ammoTypes(); let got = 0;
  for (const t of types) { const max = W?.ammoTypes?.[t]?.max || 60, k = Math.max(1, Math.round(n * max / 60)); if (W?.giveAmmo) got += W.giveAmmo(t, k) || 0; else { p.ammo[t] = (p.ammo[t] || 0) + k; got += k; } }
  return got;
}
R.econ = Object.assign(R.econ || {}, { incomePerMin, ammoPerMin, giveAmmo });
// ammo production piggybacks on the income tick
let ammoT = 0;
R.systems.push({ id: 'econ_ammo', update(dt) { if (!G.state) return; ammoT += dt; if (ammoT >= 60) { ammoT = 0; const n = ammoPerMin(); if (n) { giveAmmo(n); } } } });

export function construct(id, plot) {
  const def = R.buildings[id], s = G.state; const st = s.lair.buildings[id];
  const level = st ? st.level + 1 : 1; if (level > def.levels) return false;
  if (!buildingUnlocked(def) || !G.spend(buildingCost(def, level), 'build:' + id)) return false;
  if (st) st.level = level; else { s.lair.buildings[id] = { level: 1, plot }; s.econ.plots[plot] = id; }
  invalidate();
  const fx = def.lvlFx?.[level - 1]; if (fx) applyEffects({ eff: fx });
  G.sfx('levelup'); const sc = G.scene; const e = sc?.entities?.find(x => x.plotId === plot);
  if (e && sc) { G.fx('dust', sc, e.x, e.y, { n: 30 }); G.fx('levelup', sc, e.x, e.y); sc.shake?.(6, .3); e.buildT = 1; }
  bus.emit('building:built', { id, level, plot });
  return true;
}

// ------------------------------------------------------------------ props: plot (empty or built)
class Plot extends Entity {
  constructor(x, y, plot) { super({ x, y, r: 40, mass: Infinity, team: 'neutral', solid: false, plotId: plot, sortY: -10 }); this.buildT = 0; this.refresh(); }
  get bid() { return G.state.econ.plots[this.plotId]; }
  refresh() { const id = this.bid, def = R.buildings[id]; this.interact = { label: def ? `${def.name} (Lv ${G.state.lair.buildings[id].level})` : 'Build here', range: 30, fn: () => R.screens.build.open({ plot: this.plotId }) }; this.body = !!def; }
  update(dt) { if (this.buildT > 0) this.buildT -= dt; this.refresh(); }
  draw(ctx, scene) {
    const t = scene.time, id = this.bid, def = R.buildings[id];
    if (!def) { // empty dirt plot w/ sign
      ctx.globalAlpha = .9; ell(ctx, 0, 0, 46, 20, '#7a5a3a', 3); ctx.globalAlpha = 1;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 14 - 6, -4); ctx.lineTo(i * 14 + 6, 6); ol(ctx, 2); ctx.strokeStyle = '#5a3a2a'; ctx.stroke(); }
      box(ctx, -3, -40, 6, 38, '#8a6a3a', 1, 2.5); box(ctx, -28, -62, 56, 28, PAPER, 4, 2.5); ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.font = "13px 'Luckiest Guy', sans-serif"; ctx.fillText('BUILD', 0, -47); ctx.fillStyle = RED; ctx.font = '900 9px Nunito, sans-serif'; ctx.fillText('HERE :)', 0, -38);
      const can = Object.values(R.buildings).some(d => buildingUnlocked(d) && !G.state.lair.buildings[d.id]);
      if (can) { ctx.globalAlpha = .6 + Math.sin(t * 4) * .3; circ(ctx, 26, -60, 7, GOLD, 2); label(ctx, '!', 26, -56, 11, INK); ctx.globalAlpha = 1; }
      return;
    }
    const L = G.state.lair.buildings[id].level, k = this.buildT > 0 ? 1 + Math.sin(this.buildT * 20) * .08 * this.buildT : 1;
    ctx.save(); ctx.scale(1.25 * k, 1.25 * (2 - k)); def.draw(ctx, t, L); ctx.restore();
    stars(ctx, L, 0, 14);
  }
}
R.props.econ_plot = (scene, x, y, o = {}) => new Plot(x, y, o.plot || 'build_1');

// ------------------------------------------------------------------ build screen
let cur = null;
R.screens.build = {
  open({ plot = 'build_1' } = {}) {
    if (cur) return;
    const sc = G.scene; if (sc?.player) sc.player.busy = true;
    cur = modal((el, close) => {
      const render = () => {
        const id = G.state.econ.plots[plot], def = R.buildings[id];
        el.innerHTML = '';
        const head = h('div', { class: 'ec-head', style: 'margin:-20px -20px 12px;border-radius:14px 14px 0 0' }, h('h2', {}, def ? def.name : 'Lair Construction'), h('div', { class: 'ec-wallet' }), h('button', { class: 'btn ec-x', onclick: close }, 'Close'));
        head.querySelector('.ec-wallet').innerHTML = walletHTML();
        el.append(head);
        const inc = incomePerMin();
        el.append(h('p', { class: 'ec-sub' }, `Empire income: ${bundleText(Object.fromEntries(Object.entries(inc).map(([k, v]) => [k, Math.round(v * 10) / 10]))) || 'nothing yet'} per minute${ammoPerMin() ? ` · ${ammoPerMin()} ammo/min` : ''}. Paid even while you're away (up to 2h).`));
        if (def) {
          const st = G.state.lair.buildings[id], L = st.level, list = h('div', { class: 'ec-list' });
          list.append(row(def, L < def.levels ? `Upgrade to Lv ${L + 1}` : 'Max level', L < def.levels ? buildingCost(def, L + 1) : null, () => { if (construct(id, plot)) render(); else G.sfx('empty'); }, `Level ${L}/${def.levels}. ${def.desc}`));
          el.append(list, h('p', { class: 'ec-quote' }, `"${def.line}"`));
          const crewHere = Object.entries(G.state.crew).find(([, c]) => c.assigned === id);
          el.append(h('p', { class: 'ec-sub' }, crewHere ? `${R.crew[crewHere[0]]?.name} is assigned here: output +50%.` : 'Tip: assign crew here from the Crew screen for +50% output.'));
          if (R.screens.crew) el.append(h('button', { class: 'btn', onclick: () => { close(); R.screens.crew.open({}); } }, 'Manage crew'));
        } else {
          const list = h('div', { class: 'ec-list' }); let any = false;
          for (const d of Object.values(R.buildings)) {
            if (G.state.lair.buildings[d.id] || d.age > G.age) continue; any = true;
            const unl = buildingUnlocked(d);
            list.append(row(d, unl ? 'Build' : 'Locked', unl ? buildingCost(d, 1) : null, () => { if (construct(d.id, plot)) render(); else G.sfx('empty'); }, unl ? d.desc : `Requires tech: ${R.tech[d.tech]?.name}. ${d.desc}`, !unl));
          }
          if (!any) list.append(h('p', {}, 'Nothing new to build this age. Research tech, or advance the age, to unlock more.'));
          el.append(list);
        }
      };
      const row = (d, btnText, cost, fn, desc, locked) => {
        const r = h('div', { class: 'ec-row' }, h('img', { src: iconURL(d.icon, 44), alt: '' }), h('div', { class: 't' }, h('b', {}, d.name), h('div', {}, desc), cost ? (() => { const x = h('div'); x.innerHTML = costHTML(cost); return x; })() : null));
        const b = h('button', { class: 'btn', disabled: locked || !cost || !G.canAfford(cost) }, btnText); b.onclick = fn; r.append(b); return r;
      };
      render();
    }, { cls: 'panel ec-pnl', onClose: () => { cur = null; if (sc?.player) sc.player.busy = false; } });
    G.sfx('ui_open');
  },
  close() { cur?.close(); },
};
