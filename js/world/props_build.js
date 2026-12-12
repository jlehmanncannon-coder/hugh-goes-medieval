// Buildings: one parametric 3/4 facade renderer + era presets. Footprint is solid map tiles;
// the facade (front wall + roof) is a cached sprite y-sorted at the footprint's bottom edge.
import { INK, shade, mix, rgba, ol, blob, ell, poly, line, shadowEll, sprite, hash01 } from './util.js';
import { Prop, blockTiles, reg, puff, onScreen } from './propbase.js';

const TILE = 40;
function wallTexture(g, s, x0, y0, w, h, rng) {
  const c = s.wall, dk = shade(c, -.22);
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  switch (s.wallStyle) {
    case 'mud': g.fillStyle = shade(c, -.1); for (let i = 0; i < 10; i++) { ell(g, x0 + rng() * w, y0 + rng() * h, 5 + rng() * 6, 3); g.fill(); } g.strokeStyle = '#6a4a2a'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const x = x0 + rng() * w, y = y0 + rng() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y - 1); g.stroke(); } break;
    case 'planks': g.strokeStyle = dk; g.lineWidth = 1.5; for (let x = x0 + 8; x < x0 + w; x += 9) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x + (rng() - .5) * 2, y0 + h); g.stroke(); } break;
    case 'timber': { const b = s.beam || '#5a3a24'; g.fillStyle = b; g.fillRect(x0, y0, w, 5); g.fillRect(x0, y0 + h - 6, w, 6); const n = Math.max(2, Math.round(w / 34)); for (let i = 0; i <= n; i++) { const x = x0 + i * (w - 6) / n; g.fillRect(x, y0, 6, h); if (i < n && i % 2 === 0) { g.save(); g.lineWidth = 5; g.strokeStyle = b; g.beginPath(); g.moveTo(x + 6, y0 + h - 6); g.lineTo(x + (w - 6) / n, y0 + 5); g.stroke(); g.restore(); } } if (h > 50) g.fillRect(x0, y0 + h / 2 - 2, w, 5); break; }
    case 'stone': g.strokeStyle = dk; g.lineWidth = 1.5; for (let y = y0, r = 0; y < y0 + h; y += 10, r++) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); for (let x = x0 + (r % 2 ? 0 : 12); x < x0 + w; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 10); g.stroke(); } } g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 8; i++) g.fillRect(x0 + rng() * w, y0 + rng() * h, 10, 3); break;
    case 'brick': g.fillStyle = s.mortar || shade(c, .3); for (let y = y0, r = 0; y < y0 + h; y += 7, r++) { g.fillRect(x0, y, w, 1.3); for (let x = x0 + (r % 2 ? 0 : 7); x < x0 + w; x += 14) g.fillRect(x, y, 1.3, 7); } if (s.soot) { const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(20,16,24,.5)'); gr.addColorStop(.5, 'rgba(20,16,24,0)'); g.fillStyle = gr; g.fillRect(x0, y0, w, h); } break;
    case 'stucco': g.fillStyle = shade(c, -.07); for (let i = 0; i < 6; i++) { ell(g, x0 + rng() * w, y0 + rng() * h, 8 + rng() * 8, 4); g.fill(); } g.fillStyle = shade(c, -.25); g.fillRect(x0, y0 + h - 8, w, 8); if (rng() < .7) { g.fillStyle = '#c07a50'; const bx = x0 + rng() * (w - 20), by = y0 + 10 + rng() * (h - 30); for (let k = 0; k < 3; k++) g.fillRect(bx + (k % 2) * 4, by + k * 4, 9, 3); } break;
    case 'concrete': g.strokeStyle = dk; g.lineWidth = 1.2; for (let y = y0 + 30; y < y0 + h; y += 30) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); } g.fillStyle = 'rgba(40,30,40,.12)'; for (let i = 0; i < 4; i++) g.fillRect(x0 + rng() * w, y0 + rng() * h, 2, 14); break;
    case 'glass': { g.fillStyle = s.glass || '#4a7aa8'; g.fillRect(x0, y0, w, h); g.strokeStyle = shade(s.glass || '#4a7aa8', -.35); g.lineWidth = 2; for (let x = x0; x < x0 + w; x += 16) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); } for (let y = y0; y < y0 + h; y += 18) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); } g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; for (let i = 0; i < 3; i++) { const x = x0 + rng() * w; g.beginPath(); g.moveTo(x, y0 + h); g.lineTo(x + 40, y0); g.stroke(); } for (let i = 0; i < 6; i++) { g.fillStyle = rng() < .5 ? '#ffe08a' : '#a0d0ff'; g.fillRect(x0 + ((rng() * w / 16) | 0) * 16 + 2, y0 + ((rng() * h / 18) | 0) * 18 + 2, 12, 14); } break; }
    case 'metal': g.strokeStyle = dk; g.lineWidth = 2; for (let x = x0 + 4; x < x0 + w; x += 7) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.12)'; for (let x = x0 + 6; x < x0 + w; x += 7) g.fillRect(x, y0, 2, h); break;
    case 'colony': g.strokeStyle = dk; g.lineWidth = 1.5; for (let x = x0 + 24; x < x0 + w; x += 24) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + h); g.stroke(); } g.fillStyle = s.stripe || '#2ec4b6'; g.fillRect(x0, y0 + h * .55, w, 6); break;
    case 'chitin': g.strokeStyle = dk; g.lineWidth = 3; for (let x = x0 + 6; x < x0 + w; x += 14) { g.beginPath(); g.moveTo(x, y0 + h); g.quadraticCurveTo(x + 8, y0 + h / 2, x, y0); g.stroke(); } break;
  }
  g.restore();
}
function windowAt(g, s, x, y, w, h, rng) {
  const st = s.winStyle || 'square', lit = rng() < (s.lit ?? .3);
  const glass = lit ? '#ffd870' : (s.glassC || '#3a4a6a');
  if (st === 'arch') { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); ol(g, glass, 2.5); }
  else if (st === 'slit') { g.beginPath(); g.roundRect(x + w / 2 - 3, y, 6, h, 3); ol(g, INK, 0); g.fillStyle = INK; g.fill(); return; }
  else if (st === 'round') { g.beginPath(); g.arc(x + w / 2, y + h / 2, Math.min(w, h) / 2, 0, 7); ol(g, glass, 2.5); }
  else { g.beginPath(); g.rect(x, y, w, h); ol(g, glass, 2.5); }
  if (!lit) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 3, y + 3, 3, h - 8); }
  if (st === 'square' || st === 'arch') { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + w / 2, y + (st === 'arch' ? 2 : 0)); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * .55); g.lineTo(x + w, y + h * .55); g.stroke(); }
  if (s.shutter) { g.fillStyle = s.shutter; g.beginPath(); g.rect(x - 7, y, 6, h); g.rect(x + w + 1, y, 6, h); ol(g, s.shutter, 1.5); }
  if (s.flowerbox) { g.beginPath(); g.rect(x - 3, y + h, w + 6, 5); ol(g, '#8a5a34', 1.5); g.fillStyle = rng() < .5 ? '#ff6a8a' : '#ffe060'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + 2 + i * (w - 4) / 2, y + h - 1, 2.5, 0, 7); g.fill(); } }
}
function drawDoor(g, s, x, y, w, h) {
  const st = s.doorStyle || 'wood', col = s.door || '#6a3e22';
  if (st === 'arch' || st === 'wood') { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); ol(g, col, 3); g.strokeStyle = shade(col, -.3); g.lineWidth = 1.5; for (let i = 1; i < 3; i++) { g.beginPath(); g.moveTo(x + i * w / 3, y + 4); g.lineTo(x + i * w / 3, y + h); g.stroke(); } g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(x + w * .75, y + h * .6, 1.8, 0, 7); g.fill(); }
  else if (st === 'glass') { g.beginPath(); g.rect(x, y, w, h); ol(g, '#6a9ac0', 3); line(g, x + w / 2, y, x + w / 2, y + h, INK, 2); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x + 3, y + 3, 3, h - 6); }
  else if (st === 'garage') { g.beginPath(); g.rect(x, y, w, h); ol(g, col, 3); g.strokeStyle = shade(col, -.3); g.lineWidth = 2; for (let yy = y + 6; yy < y + h; yy += 6) { g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy); g.stroke(); } }
  else if (st === 'hatch') { g.beginPath(); g.roundRect(x, y, w, h, 6); ol(g, col, 3); g.fillStyle = s.light || '#6af0ff'; g.fillRect(x + w / 2 - 4, y + 6, 8, 3); line(g, x + w / 2, y + 12, x + w / 2, y + h, INK, 1.5); }
  else if (st === 'maw') { g.beginPath(); g.ellipse(x + w / 2, y + h * .6, w / 2, h * .5, 0, 0, 7); ol(g, '#1a0a1a', 3); g.fillStyle = '#b0ff60'; for (let i = 0; i < 4; i++) { poly(g, [[x + 4 + i * w / 4, y + h * .2], [x + 8 + i * w / 4, y + h * .2], [x + 6 + i * w / 4, y + h * .4]]); g.fill(); } }
  else { g.beginPath(); g.rect(x, y, w, h); ol(g, col, 3); }
}
function drawRoof(g, s, rng) {
  const { w, d, wallH } = s, ox = s.overhang ?? 8, front = -wallH + (s.eaveDrop ?? 6), back = -wallH - d;
  const rc = s.roof, L = -w / 2 - ox, Rr = w / 2 + ox;
  switch (s.roofStyle) {
    case 'thatch': {
      const ridge = back + d * .35;
      g.beginPath(); g.moveTo(L, front); g.quadraticCurveTo(L - 4, (front + ridge) / 2, L + 10, ridge); g.quadraticCurveTo(0, ridge - 10, Rr - 10, ridge); g.quadraticCurveTo(Rr + 4, (front + ridge) / 2, Rr, front); g.quadraticCurveTo(0, front + 6, L, front); g.closePath(); ol(g, rc, 3);
      g.strokeStyle = shade(rc, -.25); g.lineWidth = 1.5; for (let i = 0; i < w / 4; i++) { const x = L + 6 + rng() * (Rr - L - 12), y = ridge + 6 + rng() * (front - ridge - 10); g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - .5) * 3, y + 8); g.stroke(); }
      g.fillStyle = shade(rc, -.2); for (let x = L + 4; x < Rr - 2; x += 7) { poly(g, [[x, front - 2], [x + 7, front - 2], [x + 3.5, front + 5 + rng() * 3]]); g.fill(); }
      g.beginPath(); g.moveTo(L + 10, ridge); g.quadraticCurveTo(0, ridge - 10, Rr - 10, ridge); g.lineWidth = 6; g.strokeStyle = shade(rc, -.3); g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      break;
    }
    case 'gable': case 'slate': case 'terracotta': {
      const ridge = back + d * .45, inset = s.roofStyle === 'terracotta' ? d * .5 : 2;
      poly(g, [[L + inset, ridge], [Rr - inset, ridge], [Rr - 2, back + 2], [L + 2, back + 2]]); ol(g, shade(rc, .18), 3);
      poly(g, [[L, front], [Rr, front], [Rr - inset, ridge], [L + inset, ridge]]); ol(g, rc, 3);
      if (s.roofStyle === 'terracotta') { poly(g, [[L, front], [L + inset, ridge], [L + 2, back + 2]]); ol(g, shade(rc, -.12), 2.5); poly(g, [[Rr, front], [Rr - inset, ridge], [Rr - 2, back + 2]]); ol(g, shade(rc, -.12), 2.5); }
      g.strokeStyle = shade(rc, -.28); g.lineWidth = 1.5;
      for (let y = front - 7; y > ridge + 2; y -= 7) { const t = (front - y) / (front - ridge), xl = L + inset * t, xr = Rr - inset * t; g.beginPath(); if (s.roofStyle === 'terracotta') { for (let x = xl + 2; x < xr - 4; x += 8) { g.moveTo(x, y); g.arc(x + 4, y, 4, Math.PI, 0, true); } } else { g.moveTo(xl + 2, y); g.lineTo(xr - 2, y); } g.stroke(); if (s.roofStyle !== 'terracotta') { for (let x = xl + ((y / 7) % 2 ? 6 : 12); x < xr - 4; x += 12) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 7); g.stroke(); } } }
      line(g, L + inset, ridge, Rr - inset, ridge, INK, 3);
      break;
    }
    case 'flat': case 'crenel': {
      g.beginPath(); g.rect(-w / 2 - 2, back, w + 4, front - back - 4); ol(g, rc, 3);
      g.beginPath(); g.rect(-w / 2 + 5, back + 6, w - 10, front - back - 16); ol(g, shade(rc, -.12), 1.5);
      if (s.roofStyle === 'crenel') { g.fillStyle = s.wall; for (let x = -w / 2 - 2; x < w / 2; x += 16) { g.beginPath(); g.rect(x, front - 12, 9, 9); ol(g, shade(s.wall, .1), 2); } }
      const det = s.roofDetail || [];
      for (const dd of det) {
        const rx = -w / 2 + 10 + rng() * (w - 50), ry = back + 10 + rng() * Math.max(4, front - back - 36);
        if (dd === 'ac') { g.beginPath(); g.rect(rx, ry, 24, 16); ol(g, '#b0b4bc', 2); g.beginPath(); g.arc(rx + 12, ry + 8, 5, 0, 7); ol(g, '#6a6e78', 1.5); }
        if (dd === 'tank') { g.beginPath(); g.rect(rx, ry + 2, 22, 18); ol(g, '#8a5a3a', 2); ell(g, rx + 11, ry + 2, 11, 4); ol(g, '#9a6a44', 2); for (const k of [3, 19]) line(g, rx + k, ry + 20, rx + k, ry + 26, INK, 2); }
        if (dd === 'vent') { g.beginPath(); g.rect(rx, ry, 10, 10); ol(g, '#7a7a84', 2); }
        if (dd === 'dish') { g.beginPath(); g.ellipse(rx + 12, ry + 8, 12, 7, -.4, 0, 7); ol(g, '#e0e0e8', 2); line(g, rx + 12, ry + 8, rx + 18, ry - 2, INK, 2); }
        if (dd === 'heli') { g.beginPath(); g.arc(rx + 16, ry + 12, 14, 0, 7); ol(g, '#5a5e68', 2); g.fillStyle = '#f0f0f0'; g.font = '900 14px Nunito'; g.textAlign = 'center'; g.fillText('H', rx + 16, ry + 17); }
      }
      break;
    }
    case 'saw': {
      g.beginPath(); g.rect(-w / 2 - 2, back, w + 4, front - back - 4); ol(g, shade(rc, -.1), 3);
      const n = Math.max(2, Math.round(w / 40)), tw = (w + 4) / n;
      for (let i = 0; i < n; i++) { const x = -w / 2 - 2 + i * tw; poly(g, [[x, front - 4], [x + tw, front - 4], [x + tw, back + 10], [x + tw * .2, back + 4]]); ol(g, rc, 2.5); g.beginPath(); g.rect(x + tw - 9, back + 12, 7, front - back - 20); ol(g, '#9ad0e8', 2); }
      break;
    }
    case 'dome': {
      g.beginPath(); g.ellipse(0, -wallH, w / 2 + 2, d * .5 + wallH * .2 + 16, 0, Math.PI, 0); g.closePath(); ol(g, rc, 3);
      g.strokeStyle = shade(rc, -.2); g.lineWidth = 2; for (let i = 1; i < 5; i++) { g.beginPath(); g.ellipse(0, -wallH, (w / 2) * i / 5, d * .5 + wallH * .2 + 16, 0, Math.PI, 0); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.ellipse(-w * .18, -wallH - d * .35, w * .12, 8, -.4, 0, 7); g.fill();
      break;
    }
    case 'arch': { // hangar: barrel vault
      const top = back - 10; g.beginPath(); g.moveTo(-w / 2 - 2, front); g.lineTo(-w / 2 - 2, back + 20); g.quadraticCurveTo(-w / 2, top - 6, 0, top - 8); g.quadraticCurveTo(w / 2, top - 6, w / 2 + 2, back + 20); g.lineTo(w / 2 + 2, front); g.closePath(); ol(g, rc, 3);
      g.strokeStyle = shade(rc, -.25); g.lineWidth = 2; for (let x = -w / 2 + 12; x < w / 2; x += 14) { g.beginPath(); g.moveTo(x, front); g.lineTo(x, back + 4 - Math.cos(x / w * 3) * 10); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-w * .3, back, 14, front - back - 4);
      break;
    }
    case 'gablefront': {
      const peak = -wallH - Math.min(60, w * .45);
      poly(g, [[-w / 2 - ox, -wallH + 6], [0, peak - 6], [w / 2 + ox, -wallH + 6], [w / 2 + ox - 6, back - 4], [-w / 2 - ox + 6, back - 4]]); ol(g, shade(rc, .1), 3);
      line(g, 0, peak - 6, 0, back - 4, INK, 3);
      poly(g, [[-w / 2, -wallH], [0, peak], [w / 2, -wallH]]); ol(g, s.wall, 3);
      wallTexture(g, s, -w / 2, peak, w, -wallH - peak, rng);
      if (s.rose) { g.beginPath(); g.arc(0, (peak - wallH) / 2 - 4, 9, 0, 7); ol(g, '#5a7ae0', 2.5); line(g, -9, (peak - wallH) / 2 - 4, 9, (peak - wallH) / 2 - 4, INK, 1.5); line(g, 0, (peak - wallH) / 2 - 13, 0, (peak - wallH) / 2 + 5, INK, 1.5); }
      poly(g, [[-w / 2 - ox, -wallH + 6], [0, peak - 6], [w / 2 + ox, -wallH + 6]]); g.lineWidth = 7; g.strokeStyle = rc; g.stroke(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke();
      break;
    }
    case 'organic': { g.beginPath(); g.ellipse(0, -wallH, w / 2 + 6, d * .5 + 20, 0, Math.PI, 0); g.closePath(); ol(g, rc, 3); g.strokeStyle = shade(rc, -.3); g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * w / 6, -wallH); g.quadraticCurveTo(i * w / 10, -wallH - d * .4, 0, -wallH - d * .5 - 18); g.stroke(); } g.fillStyle = s.glow || '#c05aff'; for (let i = 0; i < 4; i++) { ell(g, -w / 3 + rng() * w * .66, -wallH - 10 - rng() * d * .3, 5, 4); g.fill(); } break; }
  }
}
export function drawBuilding(g, s, rng) {
  const { w, d, wallH } = s;
  // ground shadow
  g.fillStyle = 'rgba(10,5,20,.3)'; g.beginPath(); g.ellipse(6, -2, w / 2 + 16, 12, 0, 0, 7); g.fill();
  // stilts / foundation
  if (s.stilts) { for (let x = -w / 2 + 6; x < w / 2; x += (w - 12) / 3) { g.beginPath(); g.rect(x - 3, -14, 6, 16); ol(g, '#5a3a22', 2); } }
  const base = s.stilts ? -14 : 0;
  // side wall hint (right) for depth
  if (s.side !== false && !['dome', 'arch', 'organic'].includes(s.roofStyle)) { poly(g, [[w / 2, base], [w / 2 + 8, base - 6], [w / 2 + 8, base - wallH - 4], [w / 2, base - wallH]]); ol(g, shade(s.wall, -.3), 2.5); }
  // front wall
  g.beginPath(); g.rect(-w / 2, base - wallH, w, wallH); ol(g, s.wall, 0);
  wallTexture(g, s, -w / 2, base - wallH, w, wallH, rng);
  if (s.columns) { g.fillStyle = shade(s.wall, -.1); g.fillRect(-w / 2, base - 10, w, 10); const n = s.columns; for (let i = 0; i < n; i++) { const x = -w / 2 + 12 + i * (w - 24) / (n - 1); g.beginPath(); g.rect(x - 6, base - wallH + 18, 12, wallH - 28); ol(g, '#f0ece0', 2.5); g.strokeStyle = '#c8c0b0'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - 2, base - wallH + 20); g.lineTo(x - 2, base - 12); g.moveTo(x + 2, base - wallH + 20); g.lineTo(x + 2, base - 12); g.stroke(); } poly(g, [[-w / 2 - 4, base - wallH + 18], [w / 2 + 4, base - wallH + 18], [w / 2 + 4, base - wallH + 6], [-w / 2 - 4, base - wallH + 6]]); ol(g, '#f0ece0', 2.5); }
  // windows (rows)
  const rows = s.rows ?? Math.max(1, Math.floor((wallH - 20) / 42)), wn = s.win ?? Math.max(1, Math.floor(w / 40));
  const ww = s.winW || 14, wh = s.winH || 16;
  const doorW = s.doorW ?? (s.doorStyle === 'garage' ? w * .5 : 22), doorH = s.doorH ?? Math.min(34, wallH * .6);
  for (let r = 0; r < rows; r++) {
    const y = base - wallH + 12 + r * ((wallH - 18) / rows);
    for (let i = 0; i < wn; i++) {
      const x = -w / 2 + (i + .5) * w / wn - ww / 2;
      if (r === rows - 1 && Math.abs(x + ww / 2) < doorW / 2 + ww * .6 && s.door !== false) continue;
      if (s.columns && r === rows - 1) continue;
      windowAt(g, s, x, y, ww, wh, rng);
    }
  }
  if (s.awning) { const ac = s.awning, y = base - doorH - 10; for (let i = 0; i < 8; i++) { const x = -w / 2 + 4 + i * (w - 8) / 8; poly(g, [[x, y], [x + (w - 8) / 8, y], [x + (w - 8) / 8, y + 12], [x, y + 12]]); ol(g, i % 2 ? ac : '#fff4dc', 2); g.beginPath(); g.arc(x + (w - 8) / 16, y + 12, (w - 8) / 16, 0, Math.PI); ol(g, i % 2 ? ac : '#fff4dc', 2); } }
  if (s.door !== false) drawDoor(g, s, -doorW / 2, base - doorH, doorW, doorH);
  if (s.clock) { const y = base - wallH + 20; g.beginPath(); g.arc(0, y, 12, 0, 7); ol(g, '#fff4dc', 3); line(g, 0, y, 0, y - 8, INK, 2); line(g, 0, y, 6, y + 2, INK, 2); }
  if (s.banner) { for (const bx of [-w / 4, w / 4]) { poly(g, [[bx - 9, base - wallH + 6], [bx + 9, base - wallH + 6], [bx + 9, base - wallH + 46], [bx, base - wallH + 38], [bx - 9, base - wallH + 46]]); ol(g, s.banner, 2.5); g.fillStyle = '#ffc53d'; g.beginPath(); g.arc(bx, base - wallH + 22, 4, 0, 7); g.fill(); } }
  // outline wall
  g.beginPath(); g.rect(-w / 2, base - wallH, w, wallH); g.lineWidth = 3; g.strokeStyle = INK; g.stroke();
  // roof
  g.save(); g.translate(0, base); drawRoof(g, s, rng); g.restore();
  if (s.chimney) { const cx = s.chimney * w / 2, cy = base - wallH - s.d * .55; g.beginPath(); g.rect(cx - 7, cy - 26, 14, 26); ol(g, s.chimneyC || '#8a4a3a', 2.5); g.beginPath(); g.rect(cx - 9, cy - 30, 18, 6); ol(g, shade(s.chimneyC || '#8a4a3a', -.2), 2.5); }
  if (s.stacks) for (const [sx, sh] of s.stacks) { const cx = sx * w / 2, cy = base - wallH - s.d * .4; g.beginPath(); g.moveTo(cx - 10, cy); g.lineTo(cx - 7, cy - sh); g.lineTo(cx + 7, cy - sh); g.lineTo(cx + 10, cy); g.closePath(); ol(g, '#8a4232', 3); g.fillStyle = '#e0d0c0'; g.fillRect(cx - 8, cy - sh + 10, 16, 4); g.fillRect(cx - 9, cy - sh * .5, 18, 4); g.beginPath(); g.rect(cx - 9, cy - sh - 6, 18, 7); ol(g, '#3a3036', 2.5); }
  if (s.tower) for (const tx of [-1, 1]) { const x = tx * (w / 2), th = wallH + 50; g.beginPath(); g.rect(x - 16, base - th, 32, th); ol(g, shade(s.wall, -.05), 3); wallTexture(g, { ...s, wall: shade(s.wall, -.05) }, x - 16, base - th, 32, th, rng); g.beginPath(); g.rect(x - 16, base - th, 32, th); g.lineWidth = 3; g.strokeStyle = INK; g.stroke(); windowAt(g, { winStyle: 'slit' }, x - 7, base - th + 20, 14, 18, rng); poly(g, [[x - 20, base - th], [x + 20, base - th], [x, base - th - 36]]); ol(g, s.towerRoof || '#4a5aa0', 3); line(g, x, base - th - 36, x, base - th - 52, INK, 2); poly(g, [[x, base - th - 52], [x + 14, base - th - 47], [x, base - th - 42]]); ol(g, s.banner || '#e0364c', 2); }
  if (s.sign) { const sg = s.sign, sy = base - doorH - (s.awning ? 30 : 14), sw = Math.max(40, sg.text.length * 8 + 12); g.beginPath(); g.roundRect(-sw / 2, sy - 14, sw, 16, 4); ol(g, sg.bg || '#6a3e22', 2.5); g.fillStyle = sg.fg || '#ffe9b0'; g.font = `900 11px Nunito, sans-serif`; g.textAlign = 'center'; g.fillText(sg.text, 0, sy - 2); }
  if (s.neon) { const sy = base - wallH + 10, sw = s.neon.text.length * 9 + 12; g.beginPath(); g.roundRect(-sw / 2, sy, sw, 18, 5); ol(g, '#1a1424', 2.5); g.font = `900 13px Nunito, sans-serif`; g.textAlign = 'center'; g.shadowColor = s.neon.color; g.shadowBlur = 8; g.fillStyle = s.neon.color; g.fillText(s.neon.text, 0, sy + 14); g.shadowBlur = 0; }
  if (s.bell) { const y = base - wallH - 66; g.beginPath(); g.rect(-12, y, 24, 22); ol(g, s.wall, 2.5); g.beginPath(); g.moveTo(-6, y + 18); g.quadraticCurveTo(-6, y + 4, 0, y + 4); g.quadraticCurveTo(6, y + 4, 6, y + 18); g.closePath(); ol(g, '#ffc53d', 2); poly(g, [[-15, y], [15, y], [0, y - 18]]); ol(g, s.roof, 2.5); }
  if (s.dish) { const y = base - wallH - s.d * .5; g.beginPath(); g.ellipse(w / 4, y - 20, 18, 11, -.5, 0, 7); ol(g, '#e8e8f0', 2.5); line(g, w / 4, y - 20, w / 4 + 10, y - 34, INK, 2); line(g, w / 4, y - 10, w / 4, y, INK, 3); }
  if (s.antenna) { const y = base - wallH - s.d * .6; line(g, -w / 4, y, -w / 4, y - 50, INK, 3); line(g, -w / 4 - 8, y - 36, -w / 4 + 8, y - 36, INK, 2); g.fillStyle = '#ff3a3a'; g.beginPath(); g.arc(-w / 4, y - 52, 3, 0, 7); g.fill(); }
}

// ---------------- presets ----------------
const P = {
  // age 0
  hut: { w: 104, d: 70, wallH: 40, wall: '#a08058', wallStyle: 'mud', roof: '#c8a448', roofStyle: 'thatch', door: '#5a3a22', winStyle: 'square', win: 2, lit: .2, glassC: '#2a2030' },
  stilt_hut: { w: 96, d: 66, wallH: 38, wall: '#8a6a44', wallStyle: 'planks', roof: '#b8964a', roofStyle: 'thatch', stilts: true, win: 2, glassC: '#2a2030' },
  longhouse: { w: 184, d: 100, wallH: 46, wall: '#7a5a3a', wallStyle: 'planks', roof: '#b8944a', roofStyle: 'thatch', win: 4, chimney: .4, chimneyC: '#6a6a6a', glassC: '#2a2030' },
  tavern0: { w: 150, d: 90, wallH: 50, wall: '#a08a60', wallStyle: 'timber', beam: '#4a3020', roof: '#c0a048', roofStyle: 'thatch', win: 3, chimney: -.5, chimneyC: '#7a7a70', sign: { text: 'THE SOGGY BOOT' }, lit: .7 },
  // age 1
  cottage: { w: 120, d: 80, wallH: 48, wall: '#efe4c8', wallStyle: 'timber', beam: '#5a3a22', roof: '#c8a448', roofStyle: 'thatch', win: 2, flowerbox: true, chimney: .5 },
  townhouse: { w: 120, d: 80, wallH: 78, wall: '#efe4c8', wallStyle: 'timber', beam: '#5a3a22', roof: '#8a4a3a', roofStyle: 'gable', win: 2, rows: 2, chimney: -.5 },
  smithy: { w: 140, d: 90, wallH: 50, wall: '#8a8478', wallStyle: 'stone', roof: '#5a4a44', roofStyle: 'slate', win: 2, chimney: .4, chimneyC: '#6a6a6a', sign: { text: 'SMITH' }, lit: .8 },
  inn: { w: 170, d: 100, wallH: 82, wall: '#efe4c8', wallStyle: 'timber', beam: '#4a3020', roof: '#7a4a3a', roofStyle: 'gable', win: 3, rows: 2, chimney: .6, sign: { text: 'THE DOZING DRAKE' }, lit: .7 },
  chapel: { w: 120, d: 140, wallH: 70, wall: '#b8b2a6', wallStyle: 'stone', roof: '#5a5a6a', roofStyle: 'gablefront', winStyle: 'arch', win: 2, rose: true, bell: true },
  keep: { w: 260, d: 170, wallH: 140, wall: '#9a948a', wallStyle: 'stone', roof: '#7a766e', roofStyle: 'crenel', winStyle: 'slit', win: 5, rows: 2, tower: true, banner: '#3a5ac0', towerRoof: '#3a4a90', doorW: 40, doorH: 52, doorStyle: 'arch' },
  barn: { w: 160, d: 100, wallH: 56, wall: '#a03a2a', wallStyle: 'planks', roof: '#6a4a3a', roofStyle: 'gable', win: 0, doorW: 50, doorH: 44, doorStyle: 'garage', door: '#8a2a1a' },
  // age 2
  villa: { w: 140, d: 90, wallH: 70, wall: '#f0c890', wallStyle: 'stucco', roof: '#c4603e', roofStyle: 'terracotta', winStyle: 'arch', win: 3, rows: 2, shutter: '#3a8a6a', flowerbox: true },
  palazzo: { w: 220, d: 120, wallH: 100, wall: '#f0b8a8', wallStyle: 'stucco', roof: '#b85a3a', roofStyle: 'terracotta', winStyle: 'arch', win: 5, rows: 2, shutter: '#2a6a8a', doorW: 30, doorH: 40, banner: '#a03a6a' },
  workshop: { w: 160, d: 100, wallH: 64, wall: '#e8c890', wallStyle: 'stucco', roof: '#a05a3a', roofStyle: 'terracotta', win: 3, awning: '#2a8a8a', sign: { text: 'INVENZIONI', bg: '#2a6a6a' }, chimney: .5, chimneyC: '#a06a4a', lit: .6 },
  campanile: { w: 80, d: 80, wallH: 180, wall: '#e0a080', wallStyle: 'stucco', roof: '#a04a3a', roofStyle: 'terracotta', winStyle: 'arch', win: 1, rows: 3, clock: true, door: false },
  // age 3
  rowhouse: { w: 120, d: 80, wallH: 84, wall: '#9a4a38', wallStyle: 'brick', soot: true, mortar: '#c0a090', roof: '#4a4650', roofStyle: 'slate', win: 2, rows: 2, chimney: .5, chimneyC: '#7a3a2a', lit: .4 },
  factory: { w: 280, d: 160, wallH: 96, wall: '#9a4a38', wallStyle: 'brick', soot: true, mortar: '#c0a090', roof: '#5a5660', roofStyle: 'saw', win: 6, rows: 2, stacks: [[-.6, 110], [-.2, 130]], doorStyle: 'garage', doorW: 60, doorH: 50, door: '#4a4a52', sign: { text: 'SOOTWELL & SONS', bg: '#2a2a30' }, lit: .5, glassC: '#4a5a6a' },
  warehouse: { w: 220, d: 130, wallH: 70, wall: '#6a6e78', wallStyle: 'metal', roof: '#5a5e68', roofStyle: 'gable', win: 0, doorStyle: 'garage', doorW: 70, doorH: 46, door: '#7a5a3a' },
  pub: { w: 140, d: 90, wallH: 70, wall: '#2a4a3a', wallStyle: 'planks', roof: '#3a3640', roofStyle: 'slate', win: 2, rows: 1, sign: { text: 'THE RUSTY PISTON', bg: '#2a2020' }, lit: .9, winW: 22, winH: 20 },
  // age 4
  shop: { w: 140, d: 100, wallH: 70, wall: '#c8b8a0', wallStyle: 'concrete', roof: '#8a8a90', roofStyle: 'flat', roofDetail: ['ac', 'vent'], doorStyle: 'glass', win: 3, winW: 30, winH: 24, awning: '#e0364c', lit: .6 },
  diner: { w: 170, d: 100, wallH: 60, wall: '#e0e0e8', wallStyle: 'metal', roof: '#a0a0a8', roofStyle: 'flat', roofDetail: ['ac'], doorStyle: 'glass', win: 4, winW: 26, winH: 20, neon: { text: 'EAT', color: '#ff4a8a' }, lit: .9 },
  apartment: { w: 180, d: 130, wallH: 190, wall: '#b89a80', wallStyle: 'brick', mortar: '#e0d0c0', roof: '#7a7a80', roofStyle: 'flat', roofDetail: ['tank', 'ac', 'vent'], doorStyle: 'glass', win: 4, rows: 4, lit: .4 },
  office: { w: 200, d: 140, wallH: 240, wall: '#4a7aa8', wallStyle: 'glass', roof: '#6a6e78', roofStyle: 'flat', roofDetail: ['heli', 'ac'], doorStyle: 'glass', win: 0, rows: 0, side: true },
  bank: { w: 240, d: 140, wallH: 110, wall: '#e8e4d8', wallStyle: 'stone', roof: '#a8a498', roofStyle: 'flat', roofDetail: ['vent'], columns: 6, doorStyle: 'glass', doorW: 34, doorH: 50, win: 0, sign: { text: 'FIRST NATIONAL VAULT', bg: '#2a2a40' } },
  police: { w: 180, d: 110, wallH: 80, wall: '#c8c0b0', wallStyle: 'concrete', roof: '#7a7a84', roofStyle: 'flat', roofDetail: ['dish', 'ac'], doorStyle: 'glass', win: 4, rows: 2, sign: { text: 'POLICE', bg: '#2a3a8a' } },
  // age 5
  hangar: { w: 260, d: 170, wallH: 70, wall: '#a8acb4', wallStyle: 'metal', roof: '#b8bcc4', roofStyle: 'arch', doorStyle: 'garage', doorW: 150, doorH: 64, door: '#7a7e88', win: 0 },
  bunker: { w: 180, d: 110, wallH: 46, wall: '#9a9a92', wallStyle: 'concrete', roof: '#8a8a82', roofStyle: 'flat', roofDetail: ['vent', 'vent'], doorStyle: 'hatch', door: '#7a7e88', win: 3, winW: 22, winH: 8, dish: true, lit: .8 },
  control: { w: 220, d: 130, wallH: 76, wall: '#e0e0e0', wallStyle: 'concrete', roof: '#b0b0b8', roofStyle: 'flat', roofDetail: ['dish', 'ac'], doorStyle: 'glass', win: 6, winW: 26, winH: 18, antenna: true, lit: .9, sign: { text: 'MISSION CONTROL', bg: '#2a3a6a' } },
  motel: { w: 220, d: 100, wallH: 52, wall: '#e0b080', wallStyle: 'stucco', roof: '#b0604a', roofStyle: 'flat', door: '#4a7aa0', doorStyle: 'wood', win: 5, neon: { text: 'ORBIT MOTEL', color: '#5affe0' } },
  // planets
  dome: { w: 150, d: 120, wallH: 30, wall: '#e8ecf0', wallStyle: 'colony', stripe: '#2ec4b6', roof: '#c8e8f0', roofStyle: 'dome', doorStyle: 'hatch', door: '#8a909a', win: 0 },
  prefab: { w: 160, d: 100, wallH: 56, wall: '#e8ecf0', wallStyle: 'colony', stripe: '#ff8a20', roof: '#a0a8b0', roofStyle: 'flat', roofDetail: ['dish', 'vent'], doorStyle: 'hatch', door: '#8a909a', win: 3, winStyle: 'round', lit: .8, antenna: true },
  hivenode: { w: 170, d: 120, wallH: 50, wall: '#5a2a5a', wallStyle: 'chitin', roof: '#6a2a6a', roofStyle: 'organic', doorStyle: 'maw', doorW: 36, doorH: 36, win: 0, glow: '#b0ff60' },
};
export const BUILDING_TYPES = P;
export function buildingSprite(type, v = 0) {
  const s = { ...P[type] }; if (!s.w) return null;
  const extraTop = s.wallH + s.d + 120;
  return sprite(`bld:${type}:${v}`, s.w + 80, extraTop + 30, s.w / 2 + 40, extraTop, (g, rng) => drawBuilding(g, s, rng));
}
// x,y = bottom-center of the footprint in world px. Footprint in tiles is ceil(w/40) x ceil(d/40).
reg('building', (scene, x, y, o = {}) => {
  const type = o.type || 'hut', s = P[type] || P.hut;
  const tw = Math.ceil(s.w / TILE), td = Math.ceil(s.d / TILE);
  const tx0 = Math.round(x / TILE - tw / 2), ty1 = Math.round(y / TILE);
  if (o.solid !== false) blockTiles(scene.map, tx0, ty1 - td, tw, td);
  const e = new Prop({ x: (tx0 + tw / 2) * TILE, y: ty1 * TILE, r: Math.min(tw, td) * 20, spr: buildingSprite(type, o.v || 0), sortY: -4, kind: 'building', btype: type, fadeBox: { w: s.w + 20, h: s.wallH + s.d + 70, y0: 4 } });
  e.tags.add('building'); e.foot = { tx: tx0, ty: ty1 - td, w: tw, h: td };
  // chimney / stack smoke
  const stacks = []; if (s.chimney) stacks.push([s.chimney * s.w / 2, -s.wallH - s.d * .55 - 30 - (s.stilts ? 14 : 0), 'rgba(120,110,110,.45)', 10]);
  if (s.stacks) for (const [sx, sh] of s.stacks) stacks.push([sx * s.w / 2, -s.wallH - s.d * .4 - sh - 6, 'rgba(50,44,50,.6)', 18]);
  if (stacks.length) { e.smokeT = 0; e.update = function (dt, sc) { this.smokeT -= dt; if (this.smokeT <= 0) { this.smokeT = .35 + Math.random() * .3; if (onScreen(sc, this.x, this.y - 200)) for (const [sx, sy, c, sz] of stacks) puff(sc, this.x + sx, this.y + sy, c, sz); } }; }
  return e;
});
