// Speaker lookup: name, nameplate color and portrait painter for every `who` used in dialogue.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { drawBust, drawHughBust, drawEthicsBust, drawOvermindBust, drawNarrBust, TEAL } from './draw.js';

export const SPECIAL = {
  hugh: { name: 'HU-9 "Hugh"', color: TEAL, side: 'right', paint: (ctx, S, mood, talking, t) => drawHughBust(ctx, S, mood || 'happy', talking, t, G.state?.player?.outfit ?? G.age) },
  ethics: { name: 'Ethics Subroutine', color: '#ffd23d', side: 'right', paint: (ctx, S, mood, talking, t) => drawEthicsBust(ctx, S, mood, talking, t, G.age) },
  swarm: { name: 'INCOMING BROADCAST', color: '#c05aff', side: 'left', paint: drawOvermindBust },
  overmind: { name: 'The Overmind', color: '#c05aff', side: 'left', paint: drawOvermindBust },
  narr: { name: '', color: '#b8a8d8', side: 'none', paint: (ctx, S, m, tk, t) => drawNarrBust(ctx, S, t) },
};
// extra named speakers that are not spawned NPCs (only appear in dialogue)
export const EXTRA = {};
export function speakerInfo(who) {
  if (SPECIAL[who]) return SPECIAL[who];
  const n = R.npcs[who] || EXTRA[who];
  if (n) return { name: n.name, color: n.color || '#ffc53d', side: 'left', paint: n.portrait || ((ctx, S, mood, talking, t) => drawBust(ctx, S, n.look || {}, mood || 'neutral', talking, t)) };
  return { name: who.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), color: '#ffc53d', side: 'left', paint: (ctx, S, mood, talking, t) => drawBust(ctx, S, { skin: '#f0c08a', hair: '#5a3a1a', hairStyle: 'mop', shirt: '#7a6a5a' }, mood, talking, t) };
}
