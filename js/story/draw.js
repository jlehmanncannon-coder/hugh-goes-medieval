// Story art: chunky sticker-style people (in-world sprites + dialogue busts), Hugh's visor face,
// and special speakers (Ethics Subroutine, Swarm, geese). Everything is code-drawn.
export const INK = '#1b1426';
export const TEAL = '#2ec4b6', GOLD = '#ffc53d', PAPER = '#fff4dc', RED = '#e0364c', PURPLE = '#2a2140';

export function shade(hex, f = .72) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (f < 1) { r *= f; g *= f; b *= f; } else { r += (255 - r) * (f - 1); g += (255 - g) * (f - 1); b += (255 - b) * (f - 1); }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
export function ink(ctx, lw = 3) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; }
export function fs(ctx, fill, lw = 3) { if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (lw) { ink(ctx, lw); ctx.stroke(); } }
export function circ(ctx, x, y, r, fill, lw = 3) { ctx.beginPath(); ctx.arc(x, y, Math.max(.1, r), 0, Math.PI * 2); fs(ctx, fill, lw); }
export function ell(ctx, x, y, rx, ry, fill, lw = 3, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, Math.PI * 2); fs(ctx, fill, lw); }
export function rrect(ctx, x, y, w, h, r, fill, lw = 3) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); fs(ctx, fill, lw); }
export function poly(ctx, pts, fill, lw = 3, close = true) { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (close) ctx.closePath(); fs(ctx, close ? fill : null, lw); }
export function line(ctx, x0, y0, x1, y1, lw = 3, color = INK) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = lw; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.stroke(); }
export function stick(ctx, x0, y0, x1, y1, w, fill) { line(ctx, x0, y0, x1, y1, w + 3); line(ctx, x0, y0, x1, y1, w, fill); }

// ============ PEOPLE ============
// look: { skin, hair, hairStyle, beard, hat, hatColor, shirt, trim, pants, body, acc, eyes, brows, species, cape }
const BODY = { normal: [1, 1], thin: [.8, 1.08], round: [1.3, .96], broad: [1.3, 1.05], short: [1, .86], tall: [.92, 1.16] };

// eyes in local head space; mood changes them
function eyes(ctx, x, y, r, look, mood, blink, lookX = 0) {
  const sp = r * .42, er = r * .27;
  const style = look.eyes || 'normal';
  for (const sx of [-1, 1]) {
    const ex = x + sx * sp, ey = y;
    if (blink || style === 'closed') { line(ctx, ex - er * .8, ey, ex + er * .8, ey, Math.max(2, r * .1)); continue; }
    if (mood === 'happy' && style !== 'squint') { ctx.beginPath(); ctx.arc(ex, ey + er * .3, er * .75, Math.PI * 1.1, Math.PI * 1.9); ink(ctx, Math.max(2, r * .11)); ctx.stroke(); continue; }
    const ry = style === 'squint' ? er * .45 : style === 'sleepy' ? er * .7 : style === 'wide' ? er * 1.15 : er;
    ell(ctx, ex, ey, er * .85, ry, '#fff', Math.max(1.5, r * .07));
    const pr = mood === 'surprised' ? er * .3 : er * .5;
    circ(ctx, ex + lookX * er * .3, ey + (style === 'sleepy' ? ry * .2 : 0), Math.min(pr, ry * .85), INK, 0);
    circ(ctx, ex + lookX * er * .3 - pr * .35, ey - pr * .35, pr * .35, '#fff', 0);
    if (style === 'sleepy') { ctx.beginPath(); ctx.ellipse(ex, ey, er * .9, ry * 1.05, 0, Math.PI, Math.PI * 2); ctx.fillStyle = look.skin || '#f0c08a'; ctx.fill(); line(ctx, ex - er * .9, ey, ex + er * .9, ey, Math.max(1.5, r * .07)); }
  }
  // brows
  const b = look.brows || 'normal'; const bw = Math.max(2, r * (b === 'thick' ? .16 : .1)); const by = y - er * 1.35;
  const bc = look.hair && look.hairStyle !== 'bald' ? shade(look.hair, .6) : INK;
  for (const sx of [-1, 1]) {
    const ex = x + sx * sp; let a = 0;
    if (mood === 'angry' || b === 'angry') a = .35; else if (mood === 'worried' || mood === 'sad') a = -.35; else if (mood === 'surprised') a = 0;
    const lift = mood === 'surprised' ? -r * .1 : 0;
    const dx = er * .8, dy = Math.sin(a) * er * .8 * sx;
    line(ctx, ex - dx, by + lift - dy, ex + dx, by + lift + dy, bw, bc);
  }
}
function mouth(ctx, x, y, r, mood, talking, look) {
  const w = r * .32;
  if (look.beard === 'full' && !talking) { return; }
  if (talking) { ell(ctx, x, y, w * .6, r * .14, '#6a1f2e', Math.max(1.5, r * .07)); return; }
  ctx.beginPath();
  if (mood === 'happy' || mood === 'smug') { ctx.arc(x + (mood === 'smug' ? w * .3 : 0), y - r * .08, w * (mood === 'smug' ? .6 : 1), .2 * Math.PI, (mood === 'smug' ? .55 : .8) * Math.PI); }
  else if (mood === 'sad' || mood === 'angry' || mood === 'worried') { ctx.arc(x, y + r * .14, w * .8, 1.2 * Math.PI, 1.8 * Math.PI); }
  else if (mood === 'surprised') { ell(ctx, x, y, w * .35, r * .12, '#6a1f2e', Math.max(1.5, r * .07)); return; }
  else { ctx.moveTo(x - w * .6, y); ctx.lineTo(x + w * .6, y); }
  ink(ctx, Math.max(2, r * .09)); ctx.stroke();
}
function hairBack(ctx, x, y, r, look) {
  const hs = look.hairStyle, c = look.hair || '#5a3a1a';
  if (hs === 'long' || hs === 'braid') ell(ctx, x, y + r * .35, r * 1.08, r * 1.1, c, Math.max(2, r * .1));
  if (hs === 'pigtails') { circ(ctx, x - r * 1.05, y + r * .3, r * .38, c, Math.max(2, r * .1)); circ(ctx, x + r * 1.05, y + r * .3, r * .38, c, Math.max(2, r * .1)); }
  if (hs === 'bun') circ(ctx, x, y - r * 1.05, r * .38, c, Math.max(2, r * .1));
}
function hairFront(ctx, x, y, r, look) {
  const hs = look.hairStyle, c = look.hair || '#5a3a1a', lw = Math.max(2, r * .1);
  if (!hs || hs === 'bald') { ell(ctx, x - r * .35, y - r * .65, r * .18, r * .1, 'rgba(255,255,255,.5)', 0, -.5); return; }
  ctx.save();
  if (hs === 'spiky') { const pts = []; for (let i = 0; i <= 8; i++) { const a = Math.PI + i / 8 * Math.PI; const rr = i % 2 ? r * 1.35 : r * 1.02; pts.push([x + Math.cos(a) * rr, y - r * .1 + Math.sin(a) * rr]); } poly(ctx, pts, c, lw); }
  else if (hs === 'mohawk') { poly(ctx, [[x - r * .2, y - r * .8], [x - r * .1, y - r * 1.55], [x + r * .15, y - r * 1.45], [x + r * .22, y - r * .8]], c, lw); }
  else if (hs === 'curly') { for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + i * .15); circ(ctx, x + Math.cos(a) * r * .9, y + Math.sin(a) * r * .9, r * .32, c, lw); } }
  else {
    ctx.beginPath(); ctx.arc(x, y, r * 1.03, Math.PI * 1.02, Math.PI * 1.98);
    if (hs === 'slick') { ctx.quadraticCurveTo(x + r * .2, y - r * .55, x - r * .5, y - r * .45); }
    else if (hs === 'mop' || hs === 'long' || hs === 'braid' || hs === 'pigtails' || hs === 'bun') {
      for (let i = 0; i < 4; i++) { const xx = x + r * (.75 - i * .5); ctx.quadraticCurveTo(xx - r * .05, y - r * .2, xx - r * .25, y - r * .48); }
    } else ctx.quadraticCurveTo(x, y - r * .6, x - r, y - r * .1);
    ctx.closePath(); fs(ctx, c, lw);
  }
  ctx.restore();
}
function beardDraw(ctx, x, y, r, look) {
  const b = look.beard, c = look.hair && look.hairStyle !== 'bald' ? look.hair : (look.beardColor || '#7a6a5a'); const lw = Math.max(2, r * .09);
  if (!b || b === 'none') return;
  if (look.beardColor) { /* explicit */ }
  const bc = look.beardColor || c;
  if (b === 'full') { ctx.beginPath(); ctx.moveTo(x - r * .9, y + r * .05); ctx.quadraticCurveTo(x - r * .9, y + r * 1.2, x, y + r * 1.3); ctx.quadraticCurveTo(x + r * .9, y + r * 1.2, x + r * .9, y + r * .05); ctx.quadraticCurveTo(x, y + r * .55, x - r * .9, y + r * .05); fs(ctx, bc, lw); }
  else if (b === 'goatee') { poly(ctx, [[x - r * .2, y + r * .62], [x + r * .2, y + r * .62], [x, y + r * 1.05]], bc, lw); }
  if (b === 'mustache' || b === 'full' || b === 'twirl') {
    ctx.beginPath(); ctx.moveTo(x, y + r * .38);
    if (b === 'twirl') { ctx.quadraticCurveTo(x - r * .5, y + r * .25, x - r * .7, y + r * .2); ctx.arc(x - r * .62, y + r * .1, r * .1, Math.PI * .7, Math.PI * 2.2); ctx.moveTo(x, y + r * .38); ctx.quadraticCurveTo(x + r * .5, y + r * .25, x + r * .7, y + r * .2); ctx.arc(x + r * .62, y + r * .1, r * .1, Math.PI * .3, -Math.PI * 1.2, true); ink(ctx, Math.max(3, r * .14)); ctx.stroke(); return; }
    ctx.ellipse(x - r * .25, y + r * .4, r * .3, r * .13, -.2, 0, Math.PI * 2); ctx.moveTo(x + r * .55, y + r * .4); ctx.ellipse(x + r * .25, y + r * .4, r * .3, r * .13, .2, 0, Math.PI * 2); fs(ctx, bc, lw);
  }
  if (b === 'stubble') { ctx.fillStyle = 'rgba(40,30,30,.25)'; ctx.beginPath(); ctx.ellipse(x, y + r * .55, r * .7, r * .35, 0, 0, Math.PI); ctx.fill(); }
}
function hatDraw(ctx, x, y, r, look, t = 0) {
  const h = look.hat, c = look.hatColor || '#6a4a3a', lw = Math.max(2, r * .1);
  switch (h) {
    case 'hood': { ctx.beginPath(); ctx.arc(x, y, r * 1.22, Math.PI * .85, Math.PI * 2.15); ctx.quadraticCurveTo(x + r * .2, y - r * 2, x - r * .1, y - r * 1.35); ctx.closePath(); fs(ctx, c, lw); ctx.beginPath(); ctx.arc(x, y + r * .08, r * .92, Math.PI * .9, Math.PI * 2.1); ctx.strokeStyle = shade(c, .6); ctx.lineWidth = lw; ctx.stroke(); break; }
    case 'straw': ell(ctx, x, y - r * .6, r * 1.6, r * .45, c, lw); ell(ctx, x, y - r * .85, r * .8, r * .5, c, lw); line(ctx, x - r * .75, y - r * .7, x + r * .75, y - r * .7, lw, shade(c, .7)); break;
    case 'crown': poly(ctx, [[x - r * .8, y - r * .6], [x - r * .9, y - r * 1.4], [x - r * .45, y - r * 1.0], [x, y - r * 1.55], [x + r * .45, y - r * 1.0], [x + r * .9, y - r * 1.4], [x + r * .8, y - r * .6]], GOLD, lw); circ(ctx, x, y - r * .9, r * .13, RED, lw * .6); break;
    case 'helmet': { ctx.beginPath(); ctx.arc(x, y - r * .1, r * 1.12, Math.PI, 0); ctx.lineTo(x + r * 1.12, y + r * .1); ctx.lineTo(x - r * 1.12, y + r * .1); ctx.closePath(); fs(ctx, c, lw); line(ctx, x, y - r * 1.2, x, y - r * .3, lw * .8, shade(c, .6)); rrect(ctx, x - r * 1.0, y - r * .55, r * 2, r * .3, r * .1, shade(c, 1.2), lw * .8); if (look.plume) { ctx.beginPath(); ctx.moveTo(x, y - r * 1.2); ctx.quadraticCurveTo(x - r * .9, y - r * 2.2, x - r * 1.5, y - r * 1.3); ctx.quadraticCurveTo(x - r * .7, y - r * 1.6, x, y - r * 1.2); fs(ctx, look.plume, lw); } break; }
    case 'tophat': rrect(ctx, x - r * .65, y - r * 2.1, r * 1.3, r * 1.4, r * .1, c, lw); line(ctx, x - r * .63, y - r * .95, x + r * .63, y - r * .95, r * .2, look.hatBand || RED); ell(ctx, x, y - r * .72, r * 1.15, r * .22, c, lw); break;
    case 'bowler': ctx.beginPath(); ctx.arc(x, y - r * .7, r * .78, Math.PI, 0); ctx.closePath(); fs(ctx, c, lw); ell(ctx, x, y - r * .7, r * 1.1, r * .2, c, lw); break;
    case 'flatcap': ctx.beginPath(); ctx.ellipse(x, y - r * .72, r * 1.05, r * .45, 0, Math.PI, 0); ctx.quadraticCurveTo(x + r * 1.5, y - r * .5, x + r * .9, y - r * .55); ctx.closePath(); fs(ctx, c, lw); break;
    case 'fedora': ell(ctx, x, y - r * .65, r * 1.35, r * .3, c, lw); ctx.beginPath(); ctx.moveTo(x - r * .75, y - r * .7); ctx.lineTo(x - r * .65, y - r * 1.45); ctx.quadraticCurveTo(x, y - r * 1.2, x + r * .65, y - r * 1.45); ctx.lineTo(x + r * .75, y - r * .7); ctx.closePath(); fs(ctx, c, lw); line(ctx, x - r * .72, y - r * .85, x + r * .72, y - r * .85, r * .18, look.hatBand || INK); break;
    case 'beret': ell(ctx, x + r * .15, y - r * .8, r * 1.05, r * .42, c, lw, -.12); circ(ctx, x + r * .3, y - r * 1.2, r * .1, c, lw * .7); if (look.feather) { ctx.beginPath(); ctx.moveTo(x + r * .7, y - r * .95); ctx.quadraticCurveTo(x + r * 1.8, y - r * 1.8, x + r * 1.2, y - r * 2.1); ctx.quadraticCurveTo(x + r * 1.1, y - r * 1.4, x + r * .7, y - r * .95); fs(ctx, look.feather, lw * .8); } break;
    case 'cap': ctx.beginPath(); ctx.arc(x, y - r * .55, r * .95, Math.PI, 0); ctx.closePath(); fs(ctx, c, lw); ell(ctx, x + r * .9, y - r * .55, r * .6, r * .16, shade(c, .8), lw); break;
    case 'hardhat': ctx.beginPath(); ctx.arc(x, y - r * .55, r * .95, Math.PI, 0); ctx.closePath(); fs(ctx, c, lw); ell(ctx, x, y - r * .55, r * 1.25, r * .18, c, lw); break;
    case 'headset': ctx.beginPath(); ctx.arc(x, y - r * .1, r * 1.1, Math.PI * 1.1, Math.PI * 1.9); ink(ctx, r * .22); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = r * .12; ctx.stroke(); rrect(ctx, x - r * 1.25, y - r * .35, r * .35, r * .6, r * .1, c, lw); line(ctx, x - r * 1.0, y + r * .2, x - r * .3, y + r * .6, lw); circ(ctx, x - r * .3, y + r * .6, r * .1, INK, 0); break;
    case 'pilot': ctx.beginPath(); ctx.arc(x, y - r * .1, r * 1.08, Math.PI * 1.0, Math.PI * 2.0); ctx.lineTo(x + r * 1.1, y + r * .5); ctx.lineTo(x + r * .8, y + r * .5); ctx.lineTo(x + r * .8, y - r * .1); ctx.lineTo(x - r * .8, y - r * .1); ctx.lineTo(x - r * .8, y + r * .5); ctx.lineTo(x - r * 1.1, y + r * .5); ctx.closePath(); fs(ctx, c, lw); circ(ctx, x - r * .35, y - r * .72, r * .26, '#9ae0f0', lw * .8); circ(ctx, x + r * .35, y - r * .72, r * .26, '#9ae0f0', lw * .8); break;
    case 'nightcap': ctx.beginPath(); ctx.moveTo(x - r, y - r * .5); ctx.quadraticCurveTo(x, y - r * 2.3, x + r * 1.6, y - r * .9); ctx.lineTo(x + r, y - r * .5); ctx.closePath(); fs(ctx, c, lw); circ(ctx, x + r * 1.6, y - r * .9, r * .2, '#fff', lw * .7); break;
    case 'wimple': ctx.beginPath(); ctx.arc(x, y, r * 1.2, Math.PI * .75, Math.PI * 2.25); ctx.closePath(); fs(ctx, c, lw); break;
    case 'bandana': ctx.beginPath(); ctx.arc(x, y - r * .25, r * 1.0, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); fs(ctx, c, lw); poly(ctx, [[x + r * .9, y - r * .4], [x + r * 1.5, y - r * .2], [x + r * 1.3, y + r * .1]], c, lw * .8); break;
    case 'troll': { // a man in a troll costume: green hood with felt ears and googly eyes
      ctx.beginPath(); ctx.arc(x, y, r * 1.25, 0, Math.PI * 2); ctx.moveTo(x + r * .8, y + r * .15); ctx.ellipse(x, y + r * .15, r * .8, r * .78, 0, 0, Math.PI * 2, true); ctx.fillStyle = '#6f9a3a'; ctx.fill('evenodd'); ink(ctx, lw); ctx.stroke();
      poly(ctx, [[x - r * 1.0, y - r * .7], [x - r * 1.8, y - r * 1.3], [x - r * .6, y - r * 1.05]], '#6f9a3a', lw); poly(ctx, [[x + r * 1.0, y - r * .7], [x + r * 1.8, y - r * 1.3], [x + r * .6, y - r * 1.05]], '#6f9a3a', lw);
      circ(ctx, x - r * .35, y - r * 1.05, r * .25, '#fff', lw * .6); circ(ctx, x - r * .3, y - r * 1.0, r * .1, INK, 0); circ(ctx, x + r * .35, y - r * 1.05, r * .25, '#fff', lw * .6); circ(ctx, x + r * .42, y - r * 1.1, r * .1, INK, 0);
      break; }
    case 'visor': rrect(ctx, x - r * 1.05, y - r * .45, r * 2.1, r * .45, r * .2, c, lw); break;
    case 'antennae': line(ctx, x - r * .3, y - r * .8, x - r * .7, y - r * 1.6, lw); line(ctx, x + r * .3, y - r * .8, x + r * .7, y - r * 1.6, lw); circ(ctx, x - r * .7, y - r * 1.6, r * .15, c, lw * .7); circ(ctx, x + r * .7, y - r * 1.6, r * .15, c, lw * .7); break;
    case 'beehive': ell(ctx, x, y - r * 1.05, r * .85, r * .9, look.hair || c, lw); break;
    case 'chef': rrect(ctx, x - r * .7, y - r * 1.9, r * 1.4, r * 1.1, r * .3, '#fff', lw); break;
    case 'police': ctx.beginPath(); ctx.arc(x, y - r * .6, r * .9, Math.PI, 0); ctx.closePath(); fs(ctx, c, lw); rrect(ctx, x - r * 1.0, y - r * .7, r * 2.0, r * .25, r * .1, INK, 0); circ(ctx, x, y - r * 1.0, r * .14, GOLD, lw * .6); break;
    case 'laurel': for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ell(ctx, x + s * r * (.35 + i * .22), y - r * (.95 - i * .18), r * .15, r * .08, '#6ac04a', lw * .5, s * (.8 + i * .2)); break;
  }
  if (look.goggles && h !== 'pilot') { line(ctx, x - r, y - r * .5, x + r, y - r * .5, r * .16); circ(ctx, x - r * .35, y - r * .55, r * .24, '#f0b040', lw * .8); circ(ctx, x + r * .35, y - r * .55, r * .24, '#f0b040', lw * .8); }
}
function faceExtras(ctx, x, y, r, look) {
  if (look.monocle) { circ(ctx, x + r * .42, y, r * .32, 'rgba(200,240,255,.25)', Math.max(2, r * .08)); line(ctx, x + r * .7, y + r * .15, x + r * .8, y + r * .9, 1.5); }
  if (look.glasses) { ink(ctx, Math.max(2, r * .08)); for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(x + s * r * .42, y, r * .3, 0, Math.PI * 2); ctx.stroke(); } line(ctx, x - r * .12, y, x + r * .12, y, Math.max(2, r * .08)); }
  if (look.blush) { ell(ctx, x - r * .62, y + r * .3, r * .16, r * .09, 'rgba(255,90,110,.5)', 0); ell(ctx, x + r * .62, y + r * .3, r * .16, r * .09, 'rgba(255,90,110,.5)', 0); }
  if (look.scar) line(ctx, x + r * .2, y - r * .45, x + r * .55, y + r * .2, 2, '#a04050');
  if (look.eyepatch) { line(ctx, x - r * .95, y - r * .4, x + r * .9, y - r * .1, 2); ell(ctx, x - r * .42, y, r * .3, r * .26, INK, 0); }
  if (look.nose) ell(ctx, x, y + r * .22, r * .16, r * .2, look.nose === true ? shade(look.skin || '#f0c08a', .85) : look.nose, Math.max(1.5, r * .07));
}
export function drawHead(ctx, x, y, r, look, { mood = 'neutral', talking = false, blink = false, lookX = 0, t = 0 } = {}) {
  if (look.species === 'swarm') return drawSwarmHead(ctx, x, y, r, look, { mood, talking, t });
  if (look.species === 'goose') return drawGooseHead(ctx, x, y, r, { mood, talking, t });
  hairBack(ctx, x, y, r, look);
  const lw = Math.max(2, r * .11);
  if (look.ears !== false) { circ(ctx, x - r * .98, y + r * .1, r * .22, look.skin || '#f0c08a', lw * .8); circ(ctx, x + r * .98, y + r * .1, r * .22, look.skin || '#f0c08a', lw * .8); }
  circ(ctx, x, y, r, look.skin || '#f0c08a', lw);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - lw / 2, 0, Math.PI * 2); ctx.clip(); ell(ctx, x + r * .55, y + r * .35, r * .7, r * .9, 'rgba(0,0,0,.08)', 0); ctx.restore();
  beardDraw(ctx, x, y, r, look);
  eyes(ctx, x, y - r * .05, r, look, mood, blink, lookX);
  if (look.nose) faceExtras(ctx, x, y, r, { nose: look.nose, skin: look.skin });
  mouth(ctx, x, y + r * .55, r, mood, talking, look);
  if (look.beard === 'mustache' || look.beard === 'twirl') beardDraw(ctx, x, y, r, { ...look, beard: look.beard });
  faceExtras(ctx, x, y, r, { ...look, nose: false });
  if (look.hat !== 'hood' && look.hat !== 'troll' && look.hat !== 'wimple') hairFront(ctx, x, y, r, look);
  hatDraw(ctx, x, y, r, look, t);
}
function drawSwarmHead(ctx, x, y, r, look, { mood, talking, t }) {
  const c = look.skin || '#8a4ac0', lw = Math.max(2, r * .11);
  // mandibles
  const m = talking ? Math.sin(t * 30) * .25 : 0;
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(x + s * r * .35, y + r * .75); ctx.rotate(s * (.3 + m)); poly(ctx, [[0, 0], [s * r * .1, r * .55], [-s * r * .25, r * .3]], shade(c, .7), lw * .8); ctx.restore(); }
  ell(ctx, x, y, r * 1.05, r * .95, c, lw);
  ell(ctx, x, y - r * .35, r * .8, r * .4, shade(c, 1.25), 0);
  // compound eyes (4)
  const glow = look.eyeColor || '#7aff9a';
  for (const [ex, ey, er] of [[-.45, -.05, .26], [.45, -.05, .26], [-.25, .3, .15], [.25, .3, .15]]) { circ(ctx, x + ex * r, y + ey * r, er * r, glow, lw * .6); circ(ctx, x + ex * r - er * r * .3, y + ey * r - er * r * .3, er * r * .3, '#fff', 0); }
  if (mood === 'angry' || mood === 'sad' || mood === 'worried') { for (const s of [-1, 1]) line(ctx, x + s * r * .7, y - r * (mood === 'angry' ? .45 : .5), x + s * r * .2, y - r * (mood === 'angry' ? .3 : .45), lw, INK); }
  if (look.hat) hatDraw(ctx, x, y, r, look, t);
}
function drawGooseHead(ctx, x, y, r, { mood, talking, t }) {
  const lw = Math.max(2, r * .11);
  ell(ctx, x, y, r * .75, r * .95, '#fafaf4', lw);
  const o = talking ? Math.abs(Math.sin(t * 22)) * r * .18 : 0;
  poly(ctx, [[x + r * .5, y - r * .05], [x + r * 1.45, y + r * .05], [x + r * .5, y + r * .2]], '#ff9a2a', lw * .8);
  poly(ctx, [[x + r * .5, y + r * .2 + o * .3], [x + r * 1.3, y + r * .2 + o], [x + r * .5, y + r * .35 + o * .3]], '#e07a10', lw * .8);
  circ(ctx, x + r * .2, y - r * .25, r * .15, INK, 0);
  if (mood === 'angry' || true) line(ctx, x - r * .05, y - r * .5, x + r * .4, y - r * .35, lw * .9);
}

// ---------- full-body world sprite (origin = feet) ----------
export function drawPerson(ctx, look, t = 0, o = {}) {
  const [bw, bh] = BODY[look.body || 'normal'] || BODY.normal; const seed = o.seed || 0;
  const bob = Math.sin(t * 3.2 + seed) * 1.2 * (o.still ? 0 : 1);
  const walk = o.walk ? Math.sin(t * 12) : 0;
  const S = o.scale || 1; ctx.save(); ctx.scale(S * (o.flip ? -1 : 1), S);
  if (look.species === 'goose') { drawGooseBody(ctx, t, o); ctx.restore(); return; }
  const pants = look.pants || '#5a4a3a', shirt = look.shirt || '#8a6a4a';
  // legs
  const legH = 8 * bh;
  for (const s of [-1, 1]) { const lx = s * 4.5 * bw, sw = walk * s * 3; rrect(ctx, lx - 3 + sw * .3, -legH - 1, 6, legH + 1, 2, pants, 2.5); ell(ctx, lx + sw * .3 + 1, -1, 4.2, 2.6, look.shoes || INK, 0); }
  // cape
  if (look.cape) { ctx.beginPath(); ctx.moveTo(-9 * bw, -26 * bh + bob); ctx.quadraticCurveTo(-13 * bw, -8, -10 * bw, -4); ctx.lineTo(10 * bw, -4); ctx.quadraticCurveTo(13 * bw, -8, 9 * bw, -26 * bh + bob); ctx.closePath(); fs(ctx, look.cape, 2.5); }
  // torso
  const tw = 11 * bw, th = 17 * bh, ty = -legH - th + 2 + bob;
  ctx.beginPath(); ctx.moveTo(-tw * .8, ty + 2); ctx.quadraticCurveTo(-tw * 1.05, ty + th * .6, -tw, ty + th); ctx.lineTo(tw, ty + th); ctx.quadraticCurveTo(tw * 1.05, ty + th * .6, tw * .8, ty + 2); ctx.quadraticCurveTo(0, ty - 3, -tw * .8, ty + 2); fs(ctx, shirt, 3);
  if (look.trim) { line(ctx, 0, ty + 1, 0, ty + th - 1, 3, look.trim); }
  if (look.belt) line(ctx, -tw * .95, ty + th * .72, tw * .95, ty + th * .72, 3, look.belt);
  if (look.apron) rrect(ctx, -tw * .6, ty + th * .3, tw * 1.2, th * .75, 3, look.apron, 2);
  if (look.tie) poly(ctx, [[-1.5, ty + 2], [1.5, ty + 2], [2.5, ty + th * .65], [0, ty + th * .8], [-2.5, ty + th * .65]], look.tie, 1.5);
  // arms (hand toward accessory side)
  const armSwing = walk * 3;
  for (const s of [-1, 1]) { const ax = s * tw * .95, ay = ty + 5; ell(ctx, ax + s * 1.5, ay + 7 + (s > 0 ? -armSwing : armSwing), 3.6, 7, shirt, 2.5); circ(ctx, ax + s * 2, ay + 14 + (s > 0 ? -armSwing : armSwing), 3.4, look.glove || look.skin || '#f0c08a', 2.2); }
  // accessory
  drawAcc(ctx, look.acc, tw, ty, t, o);
  // head
  const hr = 11.5 * (look.headScale || 1);
  drawHead(ctx, 0, ty - hr + 3, hr, look, { mood: o.mood || 'neutral', talking: o.talking, blink: blinkAt(t, seed), lookX: o.lookX || 0, t });
  ctx.restore();
}
export function blinkAt(t, seed = 0) { return ((t + seed * 1.7) % 3.7) < .12; }
function drawAcc(ctx, acc, tw, ty, t, o) {
  if (!acc) return; const hx = tw + 2, hy = ty + 19;
  switch (acc) {
    case 'stick': stick(ctx, hx, hy + 4, hx + 9, hy - 26, 3, '#8a5a2a'); break;
    case 'pitchfork': stick(ctx, hx, hy + 6, hx + 4, hy - 30, 3, '#8a5a2a'); for (const d of [-4, 0, 4]) line(ctx, hx + 4 + d, hy - 30, hx + 4 + d, hy - 38, 2.5, '#9aa4b0'); line(ctx, hx, hy - 30, hx + 8, hy - 30, 2.5, '#9aa4b0'); break;
    case 'spear': stick(ctx, hx, hy + 6, hx + 3, hy - 34, 3, '#8a5a2a'); poly(ctx, [[hx + 3, hy - 44], [hx, hy - 34], [hx + 6, hy - 34]], '#cfd6de', 2); break;
    case 'foil': stick(ctx, hx, hy, hx + 14, hy - 26, 1.5, '#dfe6ee'); circ(ctx, hx, hy, 3, GOLD, 2); break;
    case 'cane': stick(ctx, hx + 2, hy + 14, hx + 2, hy - 4, 2.5, INK); ctx.beginPath(); ctx.arc(hx - 1, hy - 4, 3, Math.PI, 0); ink(ctx, 2.5); ctx.stroke(); break;
    case 'umbrella': stick(ctx, hx + 2, hy + 10, hx + 2, hy - 20, 2, INK); ctx.beginPath(); ctx.arc(hx + 2, hy - 20, 12, Math.PI, 0); ctx.closePath(); fs(ctx, '#3a3a4a', 2); break;
    case 'ledger': rrect(ctx, hx - 5, hy - 8, 10, 13, 2, '#7a3a3a', 2); line(ctx, hx - 3, hy - 4, hx + 3, hy - 4, 1.2, GOLD); break;
    case 'clipboard': rrect(ctx, hx - 5, hy - 9, 10, 13, 2, '#c89a5a', 2); rrect(ctx, hx - 4, hy - 7, 8, 10, 1, '#fff', 0); break;
    case 'wrench': stick(ctx, hx, hy + 2, hx + 6, hy - 14, 3, '#9aa4b0'); circ(ctx, hx + 7, hy - 16, 4, '#9aa4b0', 2); break;
    case 'probe': stick(ctx, hx, hy + 2, hx + 10, hy - 24, 2, '#cfd6de'); circ(ctx, hx + 10, hy - 24, 3, '#ff5a6e', 2); break;
    case 'pointer': stick(ctx, hx, hy, hx + 4, hy - 8, 3, '#3a3a4a'); if ((t * 2 | 0) % 2) line(ctx, hx + 4, hy - 8, hx + 30, hy - 30, 1.2, '#ff3050'); break;
    case 'baton': stick(ctx, hx, hy + 4, hx + 4, hy - 12, 3.5, INK); break;
    case 'quill': line(ctx, hx, hy, hx + 6, hy - 14, 2); ctx.beginPath(); ctx.ellipse(hx + 6, hy - 14, 2.5, 7, .4, 0, Math.PI * 2); fs(ctx, '#fff', 1.5); break;
    case 'brush': stick(ctx, hx, hy, hx + 6, hy - 14, 2, '#8a5a2a'); circ(ctx, hx + 6, hy - 15, 2.5, '#e0364c', 1.5); break;
    case 'lantern': line(ctx, hx, hy, hx, hy + 4, 1.5); rrect(ctx, hx - 4, hy + 4, 8, 9, 2, '#ffd860', 2); break;
    case 'mug': rrect(ctx, hx - 4, hy - 6, 8, 9, 2, '#c8a070', 2); break;
    case 'phone': rrect(ctx, hx - 3, hy - 8, 6, 10, 1.5, '#2a2a34', 2); break;
    case 'helmet_under': circ(ctx, hx + 1, hy - 2, 7, '#e8eef2', 2.5); rrect(ctx, hx - 3, hy - 5, 8, 5, 2, '#5ac8f0', 1.5); break;
    case 'sword': stick(ctx, hx, hy + 2, hx + 2, hy - 24, 3, '#cfd6de'); line(ctx, hx - 4, hy - 1, hx + 6, hy - 1, 3); break;
    case 'datapad': rrect(ctx, hx - 5, hy - 9, 10, 12, 2, '#2a3a4a', 2); rrect(ctx, hx - 3, hy - 7, 6, 8, 1, '#5ae0d0', 0); break;
  }
}
function drawGooseBody(ctx, t, o) {
  const bob = Math.sin(t * 4) * 1, peck = Math.max(0, Math.sin(t * 1.3)) > .97 ? 6 : 0;
  ell(ctx, 0, -9 + bob, 12, 8, '#fafaf4', 2.5); poly(ctx, [[-10, -12 + bob], [-17, -15 + bob], [-11, -7 + bob]], '#e8e8e0', 2.5);
  for (const s of [-3, 3]) line(ctx, s, -2, s, 0, 2.5, '#ff9a2a');
  ctx.beginPath(); ctx.moveTo(6, -12 + bob); ctx.quadraticCurveTo(10, -22 + bob + peck, 8, -28 + bob + peck); ink(ctx, 8); ctx.stroke(); ctx.strokeStyle = '#fafaf4'; ctx.lineWidth = 4.5; ctx.stroke();
  drawGooseHead(ctx, 8, -30 + bob + peck, 6, { mood: 'angry', talking: o.talking, t });
}

// ---------- dialogue bust (S x S canvas) ----------
export function drawBust(ctx, S, look, mood, talking, t) {
  ctx.save();
  const cx = S / 2, hr = S * .27, hy = S * .47;
  if (look.species === 'goose') { ell(ctx, cx - S * .05, S * 1.02, S * .28, S * .34, '#fafaf4', 3); ctx.beginPath(); ctx.moveTo(cx - S * .08, S * .78); ctx.quadraticCurveTo(cx - S * .15, S * .6, cx - S * .05, hy); ink(ctx, S * .16); ctx.stroke(); ctx.strokeStyle = '#fafaf4'; ctx.lineWidth = S * .12; ctx.stroke(); drawGooseHead(ctx, cx - S * .05, hy - S * .02, hr * .9, { mood, talking, t }); ctx.restore(); return; }
  // shoulders
  const sw = S * .38 * ((BODY[look.body || 'normal'] || BODY.normal)[0] * .25 + .78);
  if (look.cape) ell(ctx, cx, S * 1.0, sw * 1.15, S * .33, look.cape, 3);
  ctx.beginPath(); ctx.moveTo(cx - sw, S + 4); ctx.quadraticCurveTo(cx - sw, S * .74, cx - sw * .45, S * .72); ctx.lineTo(cx + sw * .45, S * .72); ctx.quadraticCurveTo(cx + sw, S * .74, cx + sw, S + 4); ctx.closePath(); fs(ctx, look.shirt || '#8a6a4a', 3);
  if (look.collar) { poly(ctx, [[cx - S * .13, S * .72], [cx, S * .86], [cx + S * .13, S * .72]], look.collar, 2.5); }
  if (look.ruff) { for (let i = -3; i <= 3; i++) ell(ctx, cx + i * S * .045, S * .75, S * .04, S * .035, '#fff', 2); }
  if (look.tie) poly(ctx, [[cx - S * .025, S * .75], [cx + S * .025, S * .75], [cx + S * .04, S * .95], [cx, S * 1.0], [cx - S * .04, S * .95]], look.tie, 2);
  if (look.trim) line(ctx, cx, S * .76, cx, S, 4, look.trim);
  if (look.badge) circ(ctx, cx + sw * .55, S * .88, S * .04, GOLD, 2);
  if (look.species !== 'swarm') rrect(ctx, cx - hr * .32, hy + hr * .7, hr * .64, hr * .45, 3, look.skin || '#f0c08a', 2.5);
  const bob = Math.sin(t * 2.4) * S * .006;
  drawHead(ctx, cx, hy + bob, hr, look, { mood, talking, blink: blinkAt(t, 1), t });
  ctx.restore();
}

// ============ HUGH ============
// Outfits per age: 0 sack cloak, 1 tabard, 2 doublet, 3 waistcoat+top hat, 4 suit, 5 spacesuit, 6 power armor
export const HUGH_OUTFIT = [
  { name: 'sack cloak', body: '#9a7a4a', hood: '#8a6a3a' },
  { name: 'tabard', body: '#3a5ab8', trim: GOLD },
  { name: 'doublet', body: '#b8577a', ruff: true, beret: '#5a2a4a' },
  { name: 'waistcoat', body: '#4a4a5a', vest: '#8a2a3a', tophat: '#2a2430' },
  { name: 'suit', body: '#2a3448', tie: RED, fedora: '#3a3a4a' },
  { name: 'spacesuit', body: '#e8eef2', ring: '#ff8a3a' },
  { name: 'power armor', body: '#3a4a6a', pauldron: '#5a7ab8', glowC: '#8af0ff' },
];
// Visor face. mood: happy|neutral|worried|smug|sad|glitch|surprised|hurt|angry|thinking|wink|love
export function drawVisorFace(ctx, x, y, w, h, mood = 'happy', t = 0, talking = false) {
  const g = '#7ff5e8'; ctx.save();
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - w / 2, y - h / 2, w, h, h * .45) : ctx.rect(x - w / 2, y - h / 2, w, h); ctx.fillStyle = '#0c1a22'; ctx.fill(); ctx.clip();
  // scanlines
  ctx.fillStyle = 'rgba(127,245,232,.06)'; for (let yy = y - h / 2; yy < y + h / 2; yy += 3) ctx.fillRect(x - w / 2, yy, w, 1);
  ctx.shadowColor = g; ctx.shadowBlur = h * .25;
  const ex = w * .2, ey = y - h * .08, s = h * .17, lw = Math.max(2, h * .09);
  const L = (x0, y0, x1, y1) => line(ctx, x0, y0, x1, y1, lw, g);
  const blink = !talking && blinkAt(t, 2) && mood !== 'glitch';
  const arcEye = (cx, up = true) => { ctx.beginPath(); ctx.arc(cx, ey + (up ? s * .5 : -s * .5), s, up ? Math.PI * 1.15 : .15 * Math.PI, up ? Math.PI * 1.85 : .85 * Math.PI); ctx.strokeStyle = g; ctx.lineWidth = lw; ctx.stroke(); };
  const dotEye = (cx, r = s * .55) => { ctx.beginPath(); ctx.arc(cx, ey, r, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill(); };
  let mouthKind = 'smile';
  if (blink) { L(x - ex - s, ey, x - ex + s, ey); L(x + ex - s, ey, x + ex + s, ey); }
  else switch (mood) {
    case 'worried': dotEye(x - ex, s * .45); dotEye(x + ex, s * .45); L(x - ex - s, ey - s * 1.1, x - ex + s * .7, ey - s * 1.6); L(x + ex + s, ey - s * 1.1, x + ex - s * .7, ey - s * 1.6); mouthKind = 'wobble';
      ctx.shadowBlur = 0; ctx.beginPath(); ctx.ellipse(x + w * .38, y - h * .15 + (t * 20 % 8), s * .35, s * .55, 0, 0, Math.PI * 2); ctx.fillStyle = '#8ac8ff'; ctx.fill(); break;
    case 'smug': L(x - ex - s, ey - s * .1, x - ex + s, ey - s * .1); L(x + ex - s, ey - s * .1, x + ex + s, ey - s * .1); dotEye(x - ex + s * .4, s * .35); dotEye(x + ex + s * .4, s * .35); mouthKind = 'smirk'; break;
    case 'sad': L(x - ex - s, ey - s * .3, x - ex + s, ey - s * .3); L(x - ex, ey - s * .3, x - ex, ey + s * .9); L(x + ex - s, ey - s * .3, x + ex + s, ey - s * .3); L(x + ex, ey - s * .3, x + ex, ey + s * .9); mouthKind = 'frown'; break;
    case 'surprised': ctx.beginPath(); ctx.arc(x - ex, ey, s * .8, 0, Math.PI * 2); ctx.moveTo(x + ex + s * .8, ey); ctx.arc(x + ex, ey, s * .8, 0, Math.PI * 2); ctx.strokeStyle = g; ctx.lineWidth = lw; ctx.stroke(); mouthKind = 'o'; break;
    case 'hurt': L(x - ex - s, ey - s, x - ex + s * .6, ey); L(x - ex - s, ey + s, x - ex + s * .6, ey); L(x + ex + s, ey - s, x + ex - s * .6, ey); L(x + ex + s, ey + s, x + ex - s * .6, ey); mouthKind = 'wobble'; break;
    case 'angry': dotEye(x - ex, s * .5); dotEye(x + ex, s * .5); L(x - ex - s, ey - s * 1.5, x - ex + s, ey - s * .8); L(x + ex + s, ey - s * 1.5, x + ex - s, ey - s * .8); mouthKind = 'frown'; break;
    case 'thinking': L(x - ex - s, ey, x - ex + s, ey); dotEye(x + ex, s * .5); mouthKind = 'flat'; for (let i = 0; i < 3; i++) if ((t * 3 | 0) % 4 > i) { ctx.beginPath(); ctx.arc(x + w * .25 + i * s * .9, y - h * .32, s * .22, 0, Math.PI * 2); ctx.fillStyle = g; ctx.fill(); } break;
    case 'wink': arcEye(x - ex); L(x + ex - s, ey, x + ex + s, ey); break;
    case 'love': for (const cx of [x - ex, x + ex]) { ctx.beginPath(); ctx.moveTo(cx, ey + s * .8); ctx.bezierCurveTo(cx - s * 1.4, ey - s * .2, cx - s * .5, ey - s * 1.3, cx, ey - s * .4); ctx.bezierCurveTo(cx + s * .5, ey - s * 1.3, cx + s * 1.4, ey - s * .2, cx, ey + s * .8); ctx.fillStyle = '#ff7aa8'; ctx.fill(); } break;
    case 'glitch': {
      const j = () => (Math.random() - .5) * s;
      ctx.globalCompositeOperation = 'lighter';
      for (const [col, off] of [['#ff3070', -2], ['#30ffd0', 2]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x - ex - s + off + j(), ey - s); ctx.lineTo(x - ex + s + off, ey + s + j()); ctx.moveTo(x - ex + s + off, ey - s); ctx.lineTo(x - ex - s + off, ey + s); ctx.stroke(); ctx.beginPath(); ctx.arc(x + ex + off + j(), ey, s * .7, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
      for (let i = 0; i < 4; i++) { ctx.fillStyle = `rgba(${Math.random() < .5 ? '255,60,120' : '60,255,220'},.5)`; ctx.fillRect(x - w / 2, y - h / 2 + Math.random() * h, w, 2 + Math.random() * 3); }
      mouthKind = 'static'; break;
    }
    default: arcEye(x - ex); arcEye(x + ex); // ^_^
  }
  // mouth
  const my = y + h * .26, mw = w * .14;
  ctx.shadowBlur = h * .2;
  if (talking) { for (let i = -3; i <= 3; i++) { const bh = (Math.abs(Math.sin(t * 18 + i * 1.7)) * .8 + .2) * h * .14; line(ctx, x + i * mw * .3, my - bh, x + i * mw * .3, my + bh, lw * .6, g); } }
  else if (mouthKind === 'smile') { ctx.beginPath(); ctx.arc(x, my - mw * .6, mw * .7, .2 * Math.PI, .8 * Math.PI); ctx.strokeStyle = g; ctx.lineWidth = lw * .8; ctx.stroke(); }
  else if (mouthKind === 'smirk') { ctx.beginPath(); ctx.moveTo(x - mw * .5, my); ctx.quadraticCurveTo(x + mw * .3, my + mw * .2, x + mw * .8, my - mw * .4); ctx.strokeStyle = g; ctx.lineWidth = lw * .8; ctx.stroke(); }
  else if (mouthKind === 'frown') { ctx.beginPath(); ctx.arc(x, my + mw * .6, mw * .6, 1.2 * Math.PI, 1.8 * Math.PI); ctx.strokeStyle = g; ctx.lineWidth = lw * .8; ctx.stroke(); }
  else if (mouthKind === 'o') { ctx.beginPath(); ctx.arc(x, my, mw * .3, 0, Math.PI * 2); ctx.strokeStyle = g; ctx.lineWidth = lw * .8; ctx.stroke(); }
  else if (mouthKind === 'wobble') { ctx.beginPath(); for (let i = 0; i <= 6; i++) { const xx = x - mw * .6 + i * mw * .2; i ? ctx.lineTo(xx, my + (i % 2 ? -2 : 2)) : ctx.moveTo(xx, my); } ctx.strokeStyle = g; ctx.lineWidth = lw * .7; ctx.stroke(); }
  else if (mouthKind === 'flat') L(x - mw * .4, my, x + mw * .4, my);
  ctx.restore();
  // glass shine
  ctx.save(); ctx.globalAlpha = .18; ell(ctx, x - w * .22, y - h * .28, w * .18, h * .08, '#fff', 0, -.3); ctx.restore();
}
// Hugh's head (helmet + visor + antenna + age headwear). Centered at x,y, radius r.
export function drawHughHead(ctx, x, y, r, { mood = 'happy', t = 0, talking = false, outfit = 0 } = {}) {
  const o = outfit < 0 ? {} : (HUGH_OUTFIT[Math.max(0, Math.min(6, outfit))] || HUGH_OUTFIT[0]); const lw = Math.max(2.5, r * .09);
  // antenna
  const sway = Math.sin(t * 2.5) * r * .08;
  if (outfit !== 5) { line(ctx, x + r * .3, y - r * .85, x + r * .45 + sway, y - r * 1.45, lw); circ(ctx, x + r * .45 + sway, y - r * 1.5, r * .13, (t * 2 % 1) < .5 ? '#ff5a6e' : '#ffd0d6', lw * .7); }
  if (o.hood) { ctx.beginPath(); ctx.arc(x, y + r * .05, r * 1.22, Math.PI * .82, Math.PI * 2.18); ctx.quadraticCurveTo(x + r * .3, y - r * 1.9, x - r * .25, y - r * 1.4); ctx.closePath(); fs(ctx, o.hood, lw); }
  // helmet
  circ(ctx, x, y, r, '#f4f8fa', lw);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r - lw / 2, 0, Math.PI * 2); ctx.clip(); ell(ctx, x + r * .5, y + r * .45, r * .8, r * .9, 'rgba(60,80,110,.13)', 0); ctx.restore();
  // ear pucks
  for (const s of [-1, 1]) { circ(ctx, x + s * r * .98, y + r * .05, r * .2, TEAL, lw * .8); }
  ctx.beginPath(); ctx.arc(x, y, r * .98, Math.PI * 1.15, Math.PI * 1.85); ctx.strokeStyle = TEAL; ctx.lineWidth = r * .1; ctx.stroke();
  // visor
  ctx.save(); ink(ctx, lw); ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - r * .78, y - r * .48, r * 1.56, r * 1.04, r * .46) : ctx.rect(x - r * .78, y - r * .48, r * 1.56, r * 1.04); ctx.stroke(); ctx.restore();
  drawVisorFace(ctx, x, y + r * .04, r * 1.52, r * 1.0, mood, t, talking);
  // age headwear
  if (o.beret) { ell(ctx, x + r * .1, y - r * .82, r * .95, r * .34, o.beret, lw, -.12); ctx.beginPath(); ctx.moveTo(x + r * .6, y - r * .95); ctx.quadraticCurveTo(x + r * 1.5, y - r * 1.8, x + r * 1.1, y - r * 2.0); ctx.quadraticCurveTo(x + r * .95, y - r * 1.4, x + r * .6, y - r * .95); fs(ctx, '#fff4dc', lw * .7); }
  if (o.tophat) { rrect(ctx, x - r * .55, y - r * 2.05, r * 1.1, r * 1.2, r * .08, o.tophat, lw); line(ctx, x - r * .53, y - r * 1.05, x + r * .53, y - r * 1.05, r * .17, '#8a2a3a'); ell(ctx, x, y - r * .86, r * 1.0, r * .2, o.tophat, lw); }
  if (o.fedora) { ell(ctx, x, y - r * .78, r * 1.25, r * .26, o.fedora, lw); ctx.beginPath(); ctx.moveTo(x - r * .7, y - r * .82); ctx.lineTo(x - r * .6, y - r * 1.5); ctx.quadraticCurveTo(x, y - r * 1.25, x + r * .6, y - r * 1.5); ctx.lineTo(x + r * .7, y - r * .82); ctx.closePath(); fs(ctx, o.fedora, lw); line(ctx, x - r * .66, y - r * .97, x + r * .66, y - r * .97, r * .15, INK); }
  if (outfit === 5) { ctx.save(); ctx.globalAlpha = .28; circ(ctx, x, y, r * 1.35, '#cfefff', lw); ctx.restore(); ctx.beginPath(); ctx.arc(x, y, r * 1.35, 0, Math.PI * 2); ink(ctx, lw); ctx.stroke(); ell(ctx, x - r * .55, y - r * .7, r * .25, r * .12, 'rgba(255,255,255,.7)', 0, -.6); }
  if (outfit === 6) { poly(ctx, [[x - r * .5, y - r * .9], [x, y - r * 1.35], [x + r * .5, y - r * .9]], o.pauldron, lw); }
}
// Hugh bust for dialogue portraits
export function drawHughBust(ctx, S, mood, talking, t, outfit = 0) {
  const o = HUGH_OUTFIT[Math.max(0, Math.min(6, outfit))] || HUGH_OUTFIT[0];
  const cx = S / 2, hr = S * .27, hy = S * .45 + Math.sin(t * 2.4) * S * .006;
  const sw = S * .36;
  ctx.beginPath(); ctx.moveTo(cx - sw, S + 4); ctx.quadraticCurveTo(cx - sw, S * .72, cx - sw * .45, S * .7); ctx.lineTo(cx + sw * .45, S * .7); ctx.quadraticCurveTo(cx + sw, S * .72, cx + sw, S + 4); ctx.closePath(); fs(ctx, o.body, 3);
  if (outfit === 6) { ell(ctx, cx - sw * .9, S * .82, sw * .45, S * .14, o.pauldron, 3); ell(ctx, cx + sw * .9, S * .82, sw * .45, S * .14, o.pauldron, 3); circ(ctx, cx, S * .9, S * .05, o.glowC, 2); }
  if (o.trim) { poly(ctx, [[cx - S * .12, S * .72], [cx, S * .95], [cx + S * .12, S * .72]], o.trim, 2.5); }
  if (o.vest) { poly(ctx, [[cx - S * .15, S * .72], [cx, S * .98], [cx + S * .15, S * .72], [cx + S * .2, S], [cx - S * .2, S]], o.vest, 2.5); }
  if (o.tie) { poly(ctx, [[cx - S * .1, S * .71], [cx, S * .8], [cx + S * .1, S * .71]], '#fff', 2); poly(ctx, [[cx - S * .025, S * .77], [cx + S * .025, S * .77], [cx + S * .04, S * .95], [cx, S], [cx - S * .04, S * .95]], o.tie, 2); }
  if (o.ruff) for (let i = -3; i <= 3; i++) ell(ctx, cx + i * S * .045, S * .72, S * .04, S * .035, '#fff', 2);
  if (o.ring) ell(ctx, cx, S * .73, S * .22, S * .06, o.ring, 3);
  if (o.hood) { ctx.beginPath(); ctx.moveTo(cx - S * .08, S * .72); ctx.lineTo(cx - S * .02, S * .9); ink(ctx, 2); ctx.stroke(); }
  rrect(ctx, cx - hr * .28, hy + hr * .75, hr * .56, hr * .35, 3, '#c8d4da', 2.5);
  drawHughHead(ctx, cx, hy, hr, { mood, t, talking, outfit });
}
// Ethics Subroutine: a little yellow warning-triangle face, increasingly drowsy
export function drawEthicsBust(ctx, S, mood, talking, t, age = 0) {
  const cx = S / 2, cy = S * .55, r = S * .36 + Math.sin(t * 6) * S * .008;
  poly(ctx, [[cx, cy - r], [cx + r * .95, cy + r * .65], [cx - r * .95, cy + r * .65]], '#ffd23d', 4);
  poly(ctx, [[cx, cy - r * .72], [cx + r * .7, cy + r * .5], [cx - r * .7, cy + r * .5]], null, 2.5);
  const sleepy = Math.min(1, age / 5);
  for (const s of [-1, 1]) { ell(ctx, cx + s * r * .22, cy + r * .02, r * .12, r * .15 * (1 - sleepy * .6), '#fff', 2); circ(ctx, cx + s * r * .22, cy + r * .05, r * .06, INK, 0); if (sleepy > .3) line(ctx, cx + s * r * .22 - r * .13, cy - r * .06 + sleepy * r * .05, cx + s * r * .22 + r * .13, cy - r * .06 + sleepy * r * .05, 2.5); }
  if (talking) ell(ctx, cx, cy + r * .33, r * .12, r * .07 + Math.abs(Math.sin(t * 20)) * r * .05, '#6a1f2e', 2); else line(ctx, cx - r * .1, cy + r * .33, cx + r * .1, cy + r * .33, 2.5);
  if (age >= 2) { ctx.font = `900 ${S * .14}px Nunito, sans-serif`; ctx.fillStyle = '#9ad0ff'; ctx.fillText('z', cx + r * .7, cy - r * .5 - (t * 10 % 10)); }
  ctx.font = `900 ${S * .1}px Nunito, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = INK; ctx.fillText('ETHICS', cx, cy + r * .58);
}
// The Overmind / Swarm broadcast: a purple brain-eye with glitchy static
export function drawOvermindBust(ctx, S, mood, talking, t) {
  const cx = S / 2, cy = S * .5, r = S * .34;
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + t * .4; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * .7, cy + Math.sin(a) * r * .7); ctx.quadraticCurveTo(cx + Math.cos(a + .4) * r * 1.4, cy + Math.sin(a + .4) * r * 1.4, cx + Math.cos(a + .1) * r * 1.6, cy + Math.sin(a + .1) * r * 1.6 + Math.sin(t * 3 + i) * 4); ink(ctx, 7); ctx.stroke(); ctx.strokeStyle = '#6a2a9a'; ctx.lineWidth = 4; ctx.stroke(); }
  circ(ctx, cx, cy, r, '#9a3ab8', 3.5);
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(cx + (i - 2) * r * .3, cy - r * .5, r * .25, Math.PI, 0); ctx.strokeStyle = '#c070e0'; ctx.lineWidth = 2; ctx.stroke(); }
  const open = talking ? .75 + Math.sin(t * 14) * .2 : .9;
  ell(ctx, cx, cy + r * .1, r * .55, r * .4 * open, '#ffe46a', 3);
  circ(ctx, cx + Math.sin(t * 1.3) * r * .12, cy + r * .1, r * .22 * open, '#e0364c', 0); circ(ctx, cx + Math.sin(t * 1.3) * r * .12, cy + r * .1, r * .08, INK, 0);
  ctx.globalAlpha = .35; for (let i = 0; i < 3; i++) { ctx.fillStyle = Math.random() < .5 ? '#ff30a0' : '#30ffe0'; ctx.fillRect(0, Math.random() * S, S, 1 + Math.random() * 3); } ctx.globalAlpha = 1;
}
export function drawNarrBust(ctx, S, t) {
  const cx = S / 2, cy = S / 2;
  rrect(ctx, cx - S * .3, cy - S * .35, S * .6, S * .7, 6, '#e8d8b0', 3);
  for (let i = 0; i < 5; i++) line(ctx, cx - S * .2, cy - S * .2 + i * S * .1, cx + S * .2 - (i === 4 ? S * .15 : 0), cy - S * .2 + i * S * .1, 2.5, '#8a7a5a');
}
