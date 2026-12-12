// Boss overlay system: speech bubbles, intro name card, defeat banner, fallback HP bar (only if no HUD).
import { R } from '../core/registry.js';
import { G } from '../core/game.js';
import { INK, bubble } from './bart.js';

const DISPLAY = "'Luckiest Guy', 'Nunito', sans-serif";
R.systems.push({
  id: 'bosses',
  update(dt, scene) {
    if (scene._bossBanner) { scene._bossBanner.t -= dt; if (scene._bossBanner.t <= 0) scene._bossBanner = null; }
    if (scene._bossMusicT > 0) { scene._bossMusicT -= dt; if (scene._bossMusicT <= 0) try { R.music.play(scene.regionId); } catch (e) {} }
  },
  drawWorld(ctx, scene) {
    for (const e of scene.entities) {
      if (e.dead || !e.bubble || !e.tags?.has('boss')) continue;
      const b = e.bubble, a = Math.min(1, b.t * 3, (b.max - b.t) * 8);
      bubble(ctx, e.x + (e.bubbleX || 0), e.y - (e.bubbleY ?? e.height + 18) - (e.z || 0), b.text, a, e.bubbleStyle);
    }
  },
  drawScreen(ctx, scene) {
    const b = scene.boss;
    if (b && !b.dead) try { b.drawHud?.(ctx, scene); } catch (e) {}
    if (b && b.introT > 0) drawNameCard(ctx, b);
    if (scene._bossBanner) drawBanner(ctx, scene._bossBanner);
    if (b && !R.hud && !b.dead) drawFallbackBar(ctx, b);
  },
});

function drawNameCard(ctx, b) {
  const W = G.w, H = G.h, t = 3.4 - b.introT, a = Math.min(1, t * 3, b.introT * 2);
  ctx.save(); ctx.globalAlpha = a;
  const y = H * .72;
  ctx.fillStyle = 'rgba(27,20,38,.72)'; ctx.fillRect(0, y - 54, W, 96);
  ctx.fillStyle = '#ffc53d'; ctx.fillRect(0, y - 56, W, 3); ctx.fillRect(0, y + 42, W, 3);
  const slide = (1 - Math.min(1, t * 2.5)) * 60;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `48px ${DISPLAY}`; ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.strokeText(b.name.toUpperCase(), W / 2 - slide, y - 14);
  ctx.fillStyle = '#fff4dc'; ctx.fillText(b.name.toUpperCase(), W / 2 - slide, y - 14);
  ctx.font = 'italic 800 19px Nunito, sans-serif'; ctx.fillStyle = '#ffc53d'; ctx.fillText(b.title, W / 2 + slide, y + 22);
  ctx.restore();
}
function drawBanner(ctx, bn) {
  const W = G.w, H = G.h, a = Math.min(1, (5 - bn.t) * 2, bn.t);
  ctx.save(); ctx.globalAlpha = a; const y = H * .36;
  const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(27,20,38,0)'); g.addColorStop(.5, 'rgba(27,20,38,.8)'); g.addColorStop(1, 'rgba(27,20,38,0)');
  ctx.fillStyle = g; ctx.fillRect(0, y - 60, W, 110);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const s = 1 + Math.max(0, .3 - (5 - bn.t)) * 2; ctx.translate(W / 2, y - 12); ctx.scale(s, s);
  ctx.font = `64px ${DISPLAY}`; ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText('TICKET CLOSED', 0, 0); ctx.fillStyle = '#ffc53d'; ctx.fillText('TICKET CLOSED', 0, 0);
  ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  ctx.font = 'italic 800 20px Nunito, sans-serif'; ctx.fillStyle = '#fff4dc'; ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText(bn.line, W / 2, y + 36); ctx.fillText(bn.line, W / 2, y + 36);
  ctx.restore();
}
// Only drawn when the UI module has not provided a HUD.
function drawFallbackBar(ctx, b) {
  const W = G.w, H = G.h, w = Math.min(640, W * .6), x = (W - w) / 2, y = H - 54;
  ctx.save();
  ctx.font = `20px ${DISPLAY}`; ctx.textAlign = 'left'; ctx.fillStyle = '#fff4dc'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.strokeText(b.name, x, y - 10); ctx.fillText(b.name, x, y - 10);
  ctx.fillStyle = INK; ctx.fillRect(x - 3, y - 3, w + 6, 18);
  ctx.fillStyle = '#5a1a2a'; ctx.fillRect(x, y, w, 12);
  ctx.fillStyle = '#e0364c'; ctx.fillRect(x, y, w * Math.max(0, b.hp / b.maxHp), 12);
  for (const th of b.phases || []) if (typeof th === 'number') { ctx.fillStyle = '#ffc53d'; ctx.fillRect(x + w * th - 1, y - 3, 3, 18); }
  ctx.restore();
}
