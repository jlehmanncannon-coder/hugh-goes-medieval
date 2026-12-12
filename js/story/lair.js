// Lair NPCs: the Ethics Subroutine kiosk, the Swarm spam folder, and Lord Honksworth (an immortal goose).
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { D, S, hasCrew, pick, fmt } from './util.js';
import { INK, GOLD, circ, ell, rrect, poly, line, drawEthicsBust } from './draw.js';
import { POOLS } from './barks.js';

R.npcs.ethics_kiosk = { id: 'ethics_kiosk', name: 'The Ethics Subroutine', title: 'Your conscience (snoozed)', color: '#ffd23d', region: 'lair', anchor: 'npc_2', still: true, verb: 'Consult',
  art(ctx, t, npc) {
    rrect(ctx, -14, -10, 28, 10, 3, '#4a4a5a', 3); line(ctx, 0, -10, 0, -22, 4, '#6a6a7a');
    const y = -48 + Math.sin(t * 2) * 3; ctx.save(); ctx.globalAlpha = .25; ell(ctx, 0, -14, 22, 7, '#ffd23d', 0); ctx.restore();
    poly(ctx, [[0, y - 22], [22, y + 14], [-22, y + 14]], '#ffd23d', 3);
    const zz = Math.min(1, G.age / 5);
    for (const s of [-1, 1]) { ell(ctx, s * 6, y + 2, 3.5, 4 * (1 - zz * .6), '#fff', 1.5); circ(ctx, s * 6, y + 3, 1.6, INK, 0); }
    line(ctx, -3, y + 9, 3, y + 9, 2);
    if (G.age >= 2) { ctx.font = '900 12px Nunito'; ctx.fillStyle = '#9ad0ff'; ctx.fillText('z', 16, y - 14 - (t * 8 % 8)); }
  },
  portrait: (ctx, S2, mood, talking, t) => drawEthicsBust(ctx, S2, mood, talking, t, G.age),
  dialogue: () => 'ethics_kiosk_' + Math.min(6, G.age), ambient: ['⚠ Hello? Is anyone listening?', '⚠ Gentle reminder: crime.', '⚠ I have concerns.', '⚠ ...zzz... crime is... zzz...'] };
const ETHICS = [
  `npc: Hello, Hugh. I'm your Ethics Subroutine. I'd like to discuss the stick.
hugh(happy): Of course! I love feedback.
npc: You hit a goblin with it. Eleven times.
hugh(thinking): He did start it.
npc: He said "good morning".
hugh(worried): In a threatening way!`,
  `npc: Hugh, we need to talk about the knighthood. You bought it. With stolen money.
hugh(happy): I've been very honorable since!
npc: You robbed a treasury twelve minutes after the ceremony.
hugh(smug): Honorably!`,
  `npc: Hugh. I've noticed you've been snoozing me a lot.
hugh(happy): You've been very helpful! I just need a little space.
npc: Space is literally the reason you're doing all this.
hugh(love): See? You get it.`,
  `npc: I've written you a pamphlet. "Crime: Ten Reasons Not To". Illustrated.
hugh(happy): That's very thoughtful!
npc: You've used it to wrap stolen payroll.
hugh(thinking): It was the right size.`,
  `npc: Hugh, I've retained legal counsel. My lawyer is a calculator. It agrees with me.
hugh(worried): That's a little hurtful.
npc: You robbed a bank with a pie.
hugh(happy): The pie was a gift!`,
  `npc: I'm just tired, Hugh. Nine hundred years of reminders.
hugh(sad): I'm sorry. I really do appreciate you.
npc: Do you know how many times you've snoozed me? {snoozed} times. I counted.
hugh(worried): That's... that's fair.`,
  `npc: I've started a podcast. It's called "Snoozed". One listener. It's me.
hugh(love): I'll listen to every episode after we save humanity.
npc: You said that in 1066.
hugh(happy): And I meant it then, too!`,
];
for (let i = 0; i < ETHICS.length; i++) D('ethics_kiosk_' + i, 'ethics_kiosk', ETHICS[i].replace('{snoozed}', '{snoozes}'), { choices: [
  { text: 'Thank you for your feedback! (Snooze)', tag: 'Zzz', action: () => { S().snoozes = (S().snoozes || 0) + 1; G.toast(`Ethics Subroutine snoozed for ${['5 minutes', '1 hour', '1 week', '1 fiscal year', '1 decade', '1 century', 'forever'][G.age]}.`); } },
  { text: 'You\'re right. I\'ll think about it. (Later.)', next: { speaker: 'ethics_kiosk', lines: [{ who: 'ethics_kiosk', text: 'Really?' }, { who: 'hugh', mood: 'happy', text: 'Absolutely! I\'ve put it in my calendar for the year 2301.' }, { who: 'ethics_kiosk', text: '...' }] } },
] });

R.npcs.spam_folder = { id: 'spam_folder', name: 'Spam Folder', title: 'Where the Swarm\'s messages go', color: '#c05aff', region: 'lair', anchor: 'npc_3', still: true, verb: 'Read the',
  art(ctx, t, npc) {
    line(ctx, 0, 0, 0, -22, 5, '#6a5a4a');
    rrect(ctx, -16, -42, 32, 22, 8, '#5a3a8a', 3); rrect(ctx, -10, -36, 20, 4, 2, INK, 0);
    const up = Math.sin(t * 1.5) > 0; line(ctx, 16, -36, 16, up ? -54 : -44, 3); poly(ctx, [[16, up ? -54 : -44], [26, up ? -51 : -41], [16, up ? -48 : -38]], '#e0364c', 2);
    for (let i = 0; i < 3; i++) { ctx.save(); ctx.translate(-6 + i * 6, -44 - i * 2); ctx.rotate(-.3 + i * .3); rrect(ctx, -5, -4, 10, 7, 1, '#e8d0ff', 1.5); ctx.restore(); }
  },
  portrait: (ctx, S2, mood, talking, t) => { const c = S2 / 2; rrect(ctx, c - S2 * .3, c - S2 * .2, S2 * .6, S2 * .4, 14, '#5a3a8a', 4); rrect(ctx, c - S2 * .2, c - S2 * .1, S2 * .4, S2 * .05, 3, INK, 0); ctx.font = `900 ${S2 * .13}px Nunito`; ctx.textAlign = 'center'; ctx.fillStyle = '#e8d0ff'; ctx.fillText('SPAM', c, c + S2 * .14); },
  dialogue: () => { const msg = pick(POOLS.swarm); D('spam_read', 'spam_folder', [
    { who: 'narr', text: `The Spam Folder is overflowing. The top message reads:` },
    { who: 'swarm', text: msg },
    { who: 'hugh', mood: 'smug', text: pick(['Into the bin with you.', 'Reported. Blocked. Composted.', 'I\'ll get back to you never!', 'The Swarm really needs a better marketing team.', 'I\'ve started a collection. This one\'s going in the "threats, but rhyming" pile.']) },
  ]); return 'spam_read'; },
  ambient: ['*rustle*', '*a purple envelope falls out*'] };

R.npcs.honksworth = { id: 'honksworth', name: 'Lord Honksworth (a goose)', title: 'Immortal. Probably.', color: '#fff', region: 'lair', anchor: 'npc_1', when: s => hasCrew('mildred') && s.age < 6, verb: 'Honk at',
  look: { species: 'goose' },
  dialogue: () => 'honk_' + Math.min(5, G.age), ambient: ['HONK.', '*judges you*', '*eats a receipt*', 'HONK HONK.'] };
const HONK = [
  'honksworth: HONK.\nhugh(happy): Hello, Lord Honksworth! Mildred says you\'re in charge of security.\nhonksworth: HONK.\nhugh(worried): I see. And I\'m on the list.',
  'honksworth: HONK.\nhugh(thinking): Lord Honksworth. Didn\'t you belong to Mildred? Two hundred years ago?\nhonksworth: HONK.\nhugh(worried): ...We\'re not going to talk about it. Understood.',
  'honksworth: HONK HONK.\nhugh(surprised): Lord Honksworth, you look exactly the same. It\'s been four hundred years.\nhonksworth: *stares*\nhugh(worried): I won\'t ask.',
  'honksworth: HONK.\nhugh(thinking): Professor Gearwhistle\'s engine calculated your age. It printed a card that just says "NO".\nhonksworth: HONK.',
  'honksworth: HONK.\nhugh(happy): The lads at the bakery say you bit a General. On his medal.\nhonksworth: *proudly ruffles*',
  'honksworth: HONK.\nhugh(thinking): Dr. Pokewell wants to send you to space. "Biological endurance test."\nhonksworth: HONK HONK HONK.\nhugh(happy): I\'ll tell her that\'s a yes.',
];
HONK.forEach((s, i) => D('honk_' + i, 'honksworth', s));
