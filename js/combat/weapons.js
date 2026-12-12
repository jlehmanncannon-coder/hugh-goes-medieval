// Weapon definitions (R.weapons), ammo types, and R.weaponsApi.
// Melee swings: { shape:'arc'|'thrust'|'slam'|'spin', from,to (rad, relative to attack dir, + = clockwise),
//   wind, act, rec (seconds), reach (x def.reach), dmg/poise (x def), knock, lunge (px/s), stam (x def.stam),
//   multi (n separate hit windows), r (slam radius), wave (projectile), pull (vacuum radius) }
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { bus } from '../core/bus.js';
import { drawWeaponIcon } from './weapon_art.js';

const S = o => ({ shape: 'arc', from: -1.1, to: 1.1, wind: .1, act: .1, rec: .22, reach: 1, dmg: 1, poise: 1, knock: 170, lunge: 110, stam: 1, ...o });

export const AMMO = {
  stones:  { name: 'Stones',       start: 40, max: 99,  rest: 30, color: '#a8a0a0' },
  bolts:   { name: 'Bolts',        start: 16, max: 40,  rest: 12, color: '#c08850' },
  shot:    { name: 'Powder & Shot', start: 18, max: 60, rest: 12, color: '#5a5a66' },
  rounds:  { name: 'Rounds',       start: 60, max: 240, rest: 48, color: '#ffc53d' },
  cells:   { name: 'Power Cells',  start: 60, max: 200, rest: 48, color: '#7ff6ff' },
  plasma:  { name: 'Plasma Gel',   start: 12, max: 40,  rest: 8,  color: '#d27bff' },
  firepot: { name: 'Firepots',     start: 5,  max: 10,  rest: 3,  color: '#ff9a2e' },
  dynamite:{ name: 'Dynamite',     start: 4,  max: 10,  rest: 3,  color: '#e0364c' },
  grenade: { name: 'Grenades',     start: 5,  max: 12,  rest: 3,  color: '#6a8a3a' },
};

const MELEE = {
  fists: { name: 'Fists', age: 0, desc: 'Two standard-issue manipulators. Rated for typing, apologetic gestures, and punching.',
    dmg: 9, kind: 'blunt', weight: 1, reach: 36, stam: 8, poise: 9, speed: 1, guard: .45, guardCost: 1.1, parryWin: .2, riposteMult: 3, color: '#fff4dc',
    combo: [S({ shape: 'thrust', wind: .05, act: .06, rec: .13, w: 13, lunge: 150, knock: 110, side: 1 }),
            S({ shape: 'thrust', wind: .05, act: .07, rec: .15, w: 13, lunge: 170, dmg: 1.1, knock: 130, side: -1 }),
            S({ from: 1.0, to: -1.1, wind: .1, act: .08, rec: .26, dmg: 1.7, poise: 2.4, knock: 360, lunge: 200, reach: 1.1, stam: 1.4 })],
    heavy: S({ shape: 'thrust', wind: .16, act: .1, rec: .32, w: 16, reach: 1.35, dmg: 2.4, poise: 3.2, knock: 460, lunge: 300, stam: 2 }),
    run: S({ shape: 'thrust', wind: .08, act: .14, rec: .26, w: 16, reach: 1.2, dmg: 1.6, poise: 2, knock: 380, lunge: 420, stam: 1.5 }),
    roll: S({ shape: 'spin', wind: .04, act: .14, rec: .2, reach: 1.15, dmg: 1.2, poise: 1.4, knock: 220, lunge: 60, stam: 1.2 }) },
  club: { name: 'Knobbly Club', age: 0, desc: 'A stick with ambitions. Technically counts as customer feedback.',
    dmg: 15, kind: 'blunt', weight: 2, reach: 50, stam: 13, poise: 15, speed: 1, guard: .6, guardCost: .9, parryWin: .15, riposteMult: 3.2, color: '#fff4dc',
    combo: [S({ from: -1.3, to: 1.2, wind: .12, act: .1, rec: .22 }),
            S({ from: 1.2, to: -1.3, wind: .1, act: .1, rec: .24, dmg: 1.1 }),
            S({ shape: 'slam', from: -2.2, to: 0, wind: .2, act: .07, rec: .34, r: 34, reach: .8, dmg: 1.8, poise: 2.4, knock: 300, lunge: 160, stam: 1.4 })],
    heavy: S({ shape: 'slam', from: -2.6, to: 0, wind: .22, act: .08, rec: .38, r: 48, reach: .85, dmg: 2.3, poise: 3.2, knock: 420, lunge: 160, stam: 2 }),
    run: S({ from: -1.6, to: 1.0, wind: .08, act: .12, rec: .3, dmg: 1.5, poise: 2, knock: 360, lunge: 380, stam: 1.4 }),
    roll: S({ shape: 'spin', wind: .04, act: .16, rec: .22, dmg: 1.2, poise: 1.5, lunge: 60, stam: 1.2 }) },
  rusty_sword: { name: 'Rusty Sword', age: 0, desc: 'Mostly rust, partly sword. Tetanus counts as bonus damage.',
    dmg: 17, kind: 'slash', weight: 2, reach: 56, stam: 12, poise: 12, speed: 1.05, guard: .65, guardCost: .85, parryWin: .15, riposteMult: 3.5, color: '#ffd9a8',
    combo: [S({ from: -1.2, to: 1.1, wind: .09, act: .09, rec: .2 }),
            S({ from: 1.1, to: -1.2, wind: .08, act: .09, rec: .22, dmg: 1.05 }),
            S({ shape: 'thrust', wind: .12, act: .1, rec: .3, w: 12, reach: 1.2, dmg: 1.5, poise: 1.8, knock: 260, lunge: 260, stam: 1.3 })],
    heavy: S({ from: -1.9, to: .5, wind: .2, act: .1, rec: .36, reach: 1.15, dmg: 2.3, poise: 2.8, knock: 360, lunge: 180, stam: 1.9 }),
    run: S({ shape: 'thrust', wind: .07, act: .14, rec: .28, w: 13, reach: 1.25, dmg: 1.6, poise: 1.8, knock: 300, lunge: 440, stam: 1.4 }),
    roll: S({ from: 1.4, to: -1.4, wind: .04, act: .12, rec: .22, dmg: 1.3, lunge: 160, stam: 1.1 }) },
  longsword: { name: 'Longsword', age: 1, desc: 'Long. Sword. The naming department was closed that day.',
    dmg: 24, kind: 'slash', weight: 2, reach: 68, stam: 16, poise: 18, speed: .95, guard: .75, guardCost: .75, parryWin: .15, riposteMult: 3.5, color: '#e8f4ff',
    combo: [S({ from: -1.4, to: 1.3, wind: .12, act: .11, rec: .24 }),
            S({ from: 1.3, to: -1.4, wind: .11, act: .11, rec: .26, dmg: 1.1 }),
            S({ shape: 'spin', wind: .16, act: .18, rec: .34, dmg: 1.6, poise: 2, knock: 320, lunge: 140, stam: 1.4 })],
    heavy: S({ shape: 'thrust', wind: .22, act: .12, rec: .38, w: 15, reach: 1.3, dmg: 2.5, poise: 3, knock: 420, lunge: 320, stam: 1.8 }),
    run: S({ from: -1.6, to: 1.4, wind: .08, act: .14, rec: .3, dmg: 1.6, poise: 2, knock: 320, lunge: 420, stam: 1.3 }),
    roll: S({ shape: 'thrust', wind: .05, act: .12, rec: .26, w: 13, reach: 1.1, dmg: 1.4, lunge: 260, stam: 1.1 }) },
  warhammer: { name: 'Warhammer', age: 1, desc: 'For when a problem needs to be flattened into a smaller problem.',
    dmg: 36, kind: 'blunt', weight: 3, reach: 58, stam: 24, poise: 40, speed: .78, guard: .85, guardCost: .6, parryWin: .12, riposteMult: 3, color: '#fff4dc', hyperLight: true,
    combo: [S({ shape: 'slam', from: -2.4, to: 0, wind: .24, act: .08, rec: .34, r: 40, reach: .85, knock: 340, lunge: 120 }),
            S({ from: 1.6, to: -1.5, wind: .2, act: .14, rec: .34, dmg: 1.1, knock: 380 }),
            S({ shape: 'slam', from: -3, to: 0, wind: .3, act: .08, rec: .45, r: 72, reach: .4, dmg: 1.6, poise: 1.6, knock: 520, lunge: 60, stam: 1.3, quake: true })],
    heavy: S({ shape: 'slam', from: -3.2, to: 0, wind: .3, act: .08, rec: .5, r: 82, reach: .7, dmg: 2.2, poise: 2.2, knock: 620, lunge: 340, stam: 1.6, quake: true }),
    run: S({ from: -1.8, to: 1.4, wind: .12, act: .16, rec: .38, dmg: 1.4, poise: 1.4, knock: 520, lunge: 360, stam: 1.2 }),
    roll: S({ shape: 'spin', wind: .08, act: .2, rec: .32, dmg: 1.1, knock: 420, lunge: 60, stam: 1.1 }) },
  rapier: { name: 'Rapier', age: 2, desc: 'Pointy, fashionable, and extremely judgmental. Crits like it has something to prove.',
    dmg: 15, kind: 'pierce', weight: 1, reach: 74, stam: 9, poise: 8, speed: 1.25, guard: .35, guardCost: 1.2, parryWin: .22, riposteMult: 5, color: '#fff',
    combo: [S({ shape: 'thrust', wind: .07, act: .07, rec: .15, w: 9, lunge: 150 }),
            S({ shape: 'thrust', wind: .06, act: .07, rec: .16, w: 9, lunge: 170, dmg: 1.05 }),
            S({ shape: 'thrust', wind: .12, act: .1, rec: .26, w: 11, reach: 1.15, dmg: 1.7, poise: 2, knock: 220, lunge: 420, stam: 1.3 })],
    heavy: S({ shape: 'thrust', wind: .16, act: .3, rec: .3, w: 11, multi: 4, reach: 1.1, dmg: 1.0, poise: 1.2, knock: 90, lunge: 90, stam: 2 }),
    run: S({ shape: 'thrust', wind: .06, act: .14, rec: .26, w: 11, reach: 1.2, dmg: 1.7, poise: 1.6, knock: 220, lunge: 520, stam: 1.2 }),
    roll: S({ shape: 'thrust', wind: .04, act: .1, rec: .2, w: 10, reach: 1.1, dmg: 1.6, lunge: 280, stam: 1 }) },
  saber: { name: 'Cavalry Saber', age: 3, desc: 'A curved sword for people who find straight lines too committal.',
    dmg: 22, kind: 'slash', weight: 2, reach: 60, stam: 12, poise: 14, speed: 1.15, guard: .65, guardCost: .8, parryWin: .17, riposteMult: 3.8, color: '#e8f4ff',
    combo: [S({ from: -1.3, to: 1.2, wind: .08, act: .08, rec: .18 }),
            S({ from: 1.2, to: -1.3, wind: .07, act: .08, rec: .2 }),
            S({ from: -1.6, to: 1.6, wind: .1, act: .12, rec: .28, dmg: 1.5, poise: 1.8, knock: 280, lunge: 460, stam: 1.3 })],
    heavy: S({ shape: 'spin', wind: .18, act: .2, rec: .32, reach: 1.15, dmg: 2.1, poise: 2.4, knock: 380, lunge: 260, stam: 1.8 }),
    run: S({ from: -1.4, to: 1.2, wind: .06, act: .12, rec: .26, dmg: 1.7, poise: 1.8, knock: 300, lunge: 500, stam: 1.2 }),
    roll: S({ from: 1.4, to: -1.4, wind: .04, act: .12, rec: .2, dmg: 1.4, lunge: 200, stam: 1 }) },
  energy_blade: { name: 'Energy Blade', age: 5, desc: 'A sword made of light. Do not look down the blade to check if it is on.',
    dmg: 30, kind: 'laser', weight: 1, reach: 66, stam: 11, poise: 16, speed: 1.25, guard: .9, guardCost: .6, parryWin: .2, riposteMult: 4, color: '#7ff6ff', glow: true,
    combo: [S({ from: -1.5, to: 1.3, wind: .07, act: .09, rec: .17 }),
            S({ from: 1.3, to: -1.5, wind: .07, act: .09, rec: .18 }),
            S({ shape: 'spin', wind: .1, act: .16, rec: .26, dmg: 1.4, poise: 1.6, knock: 260, lunge: 220, stam: 1.3 })],
    heavy: S({ from: -1.6, to: 1.6, wind: .2, act: .1, rec: .32, reach: 1.1, dmg: 1.8, poise: 2.2, knock: 300, lunge: 140, stam: 1.8, wave: { speed: 620, dmg: 1.2, range: 420 } }),
    run: S({ shape: 'thrust', wind: .05, act: .14, rec: .24, w: 14, reach: 1.25, dmg: 1.6, lunge: 540, stam: 1.2 }),
    roll: S({ shape: 'spin', wind: .03, act: .14, rec: .2, dmg: 1.3, lunge: 80, stam: 1 }) },
  gravity_hammer: { name: 'Gravity Hammer', age: 6, desc: 'Locally redefines "down". Complaints may be filed with physics.',
    dmg: 48, kind: 'blunt', weight: 3, reach: 62, stam: 22, poise: 50, speed: .85, guard: .9, guardCost: .5, parryWin: .13, riposteMult: 3.2, color: '#d27bff', glow: true, hyperLight: true,
    combo: [S({ from: -1.6, to: 1.4, wind: .2, act: .12, rec: .3, knock: 420 }),
            S({ from: 1.4, to: -1.6, wind: .18, act: .12, rec: .32, knock: 420 }),
            S({ shape: 'slam', from: -3, to: 0, wind: .28, act: .08, rec: .42, r: 90, reach: .45, dmg: 1.5, poise: 1.6, knock: 560, lunge: 60, stam: 1.3, quake: true, pull: 170 })],
    heavy: S({ shape: 'slam', from: -3.2, to: 0, wind: .32, act: .08, rec: .5, r: 120, reach: .5, dmg: 2.2, poise: 2.4, knock: 700, lunge: 200, stam: 1.6, quake: true, pull: 230 }),
    run: S({ from: -1.8, to: 1.4, wind: .1, act: .16, rec: .36, dmg: 1.4, knock: 560, lunge: 380, stam: 1.2 }),
    roll: S({ shape: 'spin', wind: .06, act: .2, rec: .3, dmg: 1.1, knock: 460, lunge: 60, stam: 1.1, pull: 120 }) },
};

const RANGED = {
  sling: { name: 'Sling', age: 0, desc: 'Rock delivery service. Same-day, same-second. Hold to wind up.', ammo: 'stones', mag: 0,
    dmg: 13, kind: 'blunt', speed: 620, speedMax: 900, rate: 2.6, spread: .07, aimSpread: .025, knock: 140, poise: 10, range: 520, charge: { min: .12, max: .6, mult: 1.9 }, recoil: 2, kick: 0, weight: 1, sfx: 'swing', sprite: 'cb_stone', heavy: 'bash' },
  crossbow: { name: 'Crossbow', age: 1, desc: 'A bow that went to engineering school. Reloads like it is doing your taxes.', ammo: 'bolts', mag: 1, reload: 1.1,
    dmg: 36, kind: 'pierce', speed: 980, rate: 2, spread: .025, aimSpread: 0, knock: 260, poise: 30, pierce: 1, range: 700, recoil: 4, kick: 30, weight: 2, sfx: 'bow', sprite: 'cb_bolt', heavy: 'bash' },
  flintlock: { name: 'Flintlock Pistol', age: 2, desc: 'One shot, one hit, one full minute of muttering while you reload.', ammo: 'shot', mag: 1, reload: 1.7, delay: .13,
    dmg: 60, kind: 'bullet', speed: 1300, rate: 2, spread: .05, aimSpread: .006, knock: 340, poise: 48, range: 640, recoil: 12, kick: 120, weight: 2, sfx: 'gunshot_heavy', smoke: true, sprite: 'cb_ball', heavy: 'bash' },
  blunderbuss: { name: 'Blunderbuss', age: 2, desc: 'A trumpet that only plays one note: everything, everywhere.', ammo: 'shot', mag: 1, reload: 1.9,
    dmg: 9, pellets: 9, kind: 'bullet', speed: 820, rate: 1.5, spread: .55, aimSpread: .34, knock: 120, poise: 7, range: 290, recoil: 16, kick: 280, weight: 2, sfx: 'gunshot_heavy', smoke: true, sprite: 'cb_pellet', heavy: 'bash' },
  revolver: { name: 'Revolver', age: 3, desc: 'Six chances to make a good first impression. Heavy: six bad ones, very fast.', ammo: 'rounds', mag: 6, reload: 1.3,
    dmg: 22, kind: 'bullet', speed: 1350, rate: 4, spread: .05, aimSpread: .01, knock: 150, poise: 14, range: 640, recoil: 6, kick: 40, weight: 1, sfx: 'gunshot', sprite: 'cb_bullet', heavy: 'fan' },
  shotgun: { name: 'Pump Shotgun', age: 3, desc: 'Each pump is a small "Are you sure?" dialog. You are always sure.', ammo: 'shot', mag: 5, reload: .36, reloadStyle: 'shell',
    dmg: 9, pellets: 7, kind: 'bullet', speed: 1000, rate: 1.4, spread: .36, aimSpread: .22, knock: 120, poise: 7, range: 360, recoil: 12, kick: 150, weight: 2, sfx: 'gunshot_heavy', sprite: 'cb_pellet', heavy: 'bash', pump: true },
  rifle: { name: 'Bolt Rifle', age: 4, desc: 'Accurate to the length of a football pitch, which has not been invented yet.', ammo: 'rounds', mag: 5, reload: 1.6,
    dmg: 52, kind: 'bullet', speed: 1900, rate: 1.5, spread: .04, aimSpread: 0, knock: 220, poise: 36, pierce: 2, range: 900, recoil: 10, kick: 60, weight: 2, sfx: 'gunshot_heavy', sprite: 'cb_bullet', heavy: 'bash', bolt: true },
  smg: { name: 'Submachine Gun', age: 4, desc: 'Trades accuracy for enthusiasm. So, so much enthusiasm.', ammo: 'rounds', mag: 30, reload: 1.5, auto: true,
    dmg: 8, kind: 'bullet', speed: 1200, rate: 13, spread: .16, aimSpread: .07, knock: 50, poise: 4, range: 520, recoil: 2.5, kick: 10, weight: 1, sfx: 'gunshot', sprite: 'cb_bullet', heavy: 'bash' },
  laser_pistol: { name: 'Laser Pistol', age: 5, desc: 'Pew. The official sound is "pew". Legal has checked.', ammo: 'cells', mag: 12, reload: 1.0,
    dmg: 17, kind: 'laser', speed: 1400, rate: 5, spread: .03, aimSpread: 0, knock: 90, poise: 10, range: 700, recoil: 3, kick: 10, weight: 1, sfx: 'laser', sprite: 'cb_laser', color: '#7ff6ff', heavy: 'bash' },
  laser_rifle: { name: 'Laser Rifle', age: 5, desc: 'Like the pistol, but with more pew per minute. Heavy: one very large pew.', ammo: 'cells', mag: 30, reload: 1.3, auto: true,
    dmg: 14, kind: 'laser', speed: 1500, rate: 9, spread: .06, aimSpread: .015, knock: 70, poise: 7, range: 760, recoil: 2.5, kick: 8, weight: 1, sfx: 'laser', sprite: 'cb_laser', color: '#ff5af0', heavy: 'overcharge' },
  plasma_cannon: { name: 'Plasma Cannon', age: 6, desc: 'Hold to charge. Release to apologize to the landscape.', ammo: 'plasma', mag: 4, reload: 2.2,
    dmg: 40, kind: 'plasma', speed: 520, speedMax: 760, rate: 1.2, spread: .02, aimSpread: 0, knock: 300, poise: 40, range: 700, charge: { min: .15, max: 1.1, mult: 2 }, explode: { r: 54, rMax: 110 }, recoil: 18, kick: 220, weight: 3, sfx: 'plasma', sprite: 'cb_plasma', color: '#d27bff', heavy: 'bash' },
};

const THROW = {
  firepot: { name: 'Firepot', age: 0, desc: 'A clay pot full of lamp oil and poor decisions. Shatters into a lovely fire.', dmg: 14, fire: { r: 52, dps: 16, life: 4 }, shatter: true, range: 330, flight: .55, kind: 'fire' },
  dynamite: { name: 'Dynamite', age: 3, desc: 'A stick that says "stand back" in every language at once. Including yours.', dmg: 75, fuse: 1.8, bounce: .45, explode: { r: 95 }, range: 360, flight: .6, selfDamage: .5, kind: 'explosion' },
  grenade: { name: 'Grenade', age: 4, desc: 'Pull pin, throw grenade. Not the other way round. We have had incidents.', dmg: 60, fuse: 1.4, bounce: .55, explode: { r: 80 }, range: 380, flight: .55, shrapnel: 8, kind: 'explosion' },
};

for (const id in MELEE) R.weapons[id] = { id, type: 'melee', ...MELEE[id] };
for (const id in RANGED) R.weapons[id] = { id, type: 'ranged', reloadStyle: 'mag', ...RANGED[id] };
for (const id in THROW) R.weapons[id] = { id, type: 'throw', ammo: id, ...THROW[id] };

// ---- save fields ----
const initPlayer = s => { const p = s.player; p.ammo ||= {}; p.mags ||= {}; if (p.slot == null) p.slot = 0; p.weapons ||= ['fists']; p.equipped ||= ['fists']; p.upgrades ||= {}; };
R.stateInit.push(initPlayer); R.migrations.push(initPlayer);

const P = () => G.state?.player;
export function ammoTypeOf(id) { const d = R.weapons[id]; return d ? (d.ammo || null) : null; }
export function giveAmmo(type, n) {
  const p = P(); if (!p || !type) return 0; const a = AMMO[type]; const before = p.ammo[type] || 0;
  p.ammo[type] = Math.max(0, Math.min(a ? a.max : 999, before + n)); return p.ammo[type] - before;
}
export function grant(id, { equip = true, silent = false } = {}) {
  const p = P(); const d = R.weapons[id];
  if (!p) return false;
  if (!d) { console.warn('[combat] unknown weapon', id); if (!p.weapons.includes(id)) p.weapons.push(id); return false; }
  const fresh = !p.weapons.includes(id);
  if (fresh) p.weapons.push(id);
  if (d.ammo) giveAmmo(d.ammo, fresh ? AMMO[d.ammo].start : Math.ceil(AMMO[d.ammo].start / 2));
  if (d.type === 'ranged' && d.mag && p.mags[id] == null) { const take = Math.min(d.mag, p.ammo[d.ammo] || 0); p.mags[id] = take; p.ammo[d.ammo] -= take; }
  if (equip && !p.equipped.includes(id)) {
    if (p.equipped.length < 4) p.equipped.push(id);
    else if (p.equipped.includes('fists')) p.equipped[p.equipped.indexOf('fists')] = id;
  }
  if (fresh) {
    // if Hugh is bare-handed, put the new toy straight in his hand
    const pl = G.scene?.player; const slot = p.equipped.indexOf(id);
    if (equip && slot >= 0 && pl && pl.weaponId === 'fists' && d.type !== 'throw') p.slot = slot;
    bus.emit('weapon:gained', { id });
  }
  return true;
}
export function equip(id, slot) {
  const p = P(); if (!p || !p.weapons.includes(id)) return false;
  slot = Math.max(0, Math.min(3, slot | 0));
  const eq = p.equipped, i = eq.indexOf(id);
  if (slot >= eq.length) { if (i < 0) eq.push(id); return true; }
  if (i >= 0) eq[i] = eq[slot];
  eq[slot] = id; return true;
}
// Top up ammo of owned weapons to a minimum (resting at an outlet: Hugh 3D-prints the basics).
export function restRefill() {
  const p = P(); if (!p) return;
  const types = new Set(p.weapons.map(ammoTypeOf).filter(Boolean));
  for (const t of types) { const a = AMMO[t]; if ((p.ammo[t] || 0) < a.rest) p.ammo[t] = a.rest; }
  for (const id of p.weapons) { const d = R.weapons[id]; if (d?.type === 'ranged' && d.mag) { const need = d.mag - (p.mags[id] || 0); const take = Math.min(need, p.ammo[d.ammo] || 0); p.mags[id] = (p.mags[id] || 0) + take; p.ammo[d.ammo] -= take; } }
}
bus.on('checkpoint:rest', restRefill);
bus.on('player:respawn', restRefill);
// flask bonus from upgrades: flow refills to maxFlasks, we add the bonus
const flaskTop = () => { const p = P(); if (p) p.flasks = (p.maxFlasks || 3) + (p.upgrades?.flaskBonus || 0); };
bus.on('checkpoint:rest', flaskTop); bus.on('player:respawn', flaskTop);

R.weaponsApi = {
  grant, equip, giveAmmo, ammoTypeOf, restRefill, defs: R.weapons, ammoTypes: AMMO,
  drawIcon: drawWeaponIcon, // (ctx, id, x, y, size) HUD/menus may use this
  owned: () => P()?.weapons || [],
};
