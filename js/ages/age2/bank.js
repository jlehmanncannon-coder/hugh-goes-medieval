// Banca Fiorduro: deposits that earn interest, a loan with alarming terms, and debt collectors with rapiers.
// Opened by talking to Donna Cosima (after The Banker's Lunch). All through dialogue choices (no new screen).
import { RNG } from './core.js';
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { fmt } from '../../story/util.js';
import { A2, isA2, inVellenza, pick } from './core.js';

export const BANK = { rate: .006, rateCap: 4000, fee: .03, loan: 500, owe: 700, due: 15 * 60, collectorsEvery: 150 };
const play = () => G.state?.stats?.playTime || 0;
export const bankOpen = () => !!G.flag('a2_bank_open') && play() >= (A2()?.bank?.closedUntil || 0);

export function deposit(n) {
  const b = A2().bank; n = Math.floor(Math.min(n, G.state.gold)); if (n <= 0) return 0;
  if (!G.spend({ gold: n }, 'bank')) return 0; b.deposit += n; bus.emit('a2:deposit', { n }); G.sfx('coin'); return n;
}
export function withdraw(n) {
  const b = A2().bank; n = Math.floor(Math.min(n, b.deposit)); if (n <= 0) return 0;
  b.deposit -= n; const got = Math.floor(n * (1 - BANK.fee)); G.give({ gold: got }, 'bank'); G.sfx('coin'); return got;
}
export function takeLoan() {
  const b = A2().bank; if (b.loan > 0) return false;
  b.loan = BANK.owe; b.loanDue = play() + BANK.due; G.give({ gold: BANK.loan }, 'loan'); return true;
}
export function repay() {
  const b = A2().bank; if (b.loan <= 0) return true;
  const n = Math.min(b.loan, G.state.gold); if (n <= 0 || !G.spend({ gold: n }, 'loan')) return false;
  b.loan -= n; if (b.loan <= 0) { b.loan = 0; b.loanDue = 0; G.flag('a2_loan_repaid', true); } return true;
}
function summary() {
  const b = A2().bank, due = b.loan > 0 ? Math.max(0, b.loanDue - play()) : 0;
  return `Account: ${fmt(b.deposit)} gold (earning ${(BANK.rate * 100).toFixed(1)}% a minute). ${b.loan > 0 ? `Loan owed: ${fmt(b.loan)} gold, due in ${Math.ceil(due / 60)} min${due <= 0 ? ' (OVERDUE)' : ''}.` : 'No loans. How disappointing.'}`;
}
// the bank "screen": a dialogue with choices, re-opened until Hugh says goodbye
export async function openBank(again = false) {
  const st = G.state; if (!st) return;
  if (!bankOpen()) {
    const closed = play() < (A2()?.bank?.closedUntil || 0);
    await R.screens.dialogue?.open({ speaker: 'cosima_fiorduro', lines: [{ who: 'cosima_fiorduro', mood: closed ? 'angry' : 'smug', text: closed ? 'The bank is CLOSED. For restructuring. You know exactly why.' : 'Lunch first, accounts later. Sit.' }] });
    return;
  }
  let next = null; const b = A2().bank, g = st.gold;
  const choices = [
    { text: `Deposit 100 gold`, if: () => G.state.gold >= 100, action: () => { deposit(100); next = 'again'; } },
    { text: `Deposit half (${fmt(Math.floor(g / 2))})`, if: () => G.state.gold >= 200, action: () => { deposit(Math.floor(G.state.gold / 2)); next = 'again'; } },
    { text: `Withdraw everything (${fmt(Math.floor(b.deposit * (1 - BANK.fee)))} after the 3% "bread")`, if: () => b.deposit > 0, action: () => { withdraw(b.deposit); next = 'again'; } },
    { text: `Take a loan: ${BANK.loan} now, ${BANK.owe} in 15 minutes`, tag: '!', if: () => b.loan <= 0, action: () => { takeLoan(); next = 'loan'; } },
    { text: `Repay the loan (${fmt(b.loan)})`, if: () => b.loan > 0 && G.state.gold > 0, action: () => { repay(); next = 'again'; } },
    { text: 'That will be all, Donna Cosima.', action: () => { next = null; } },
  ];
  const lines = [{ who: 'cosima_fiorduro', mood: 'smug', text: again ? pick(['Anything else? The clock is ticking. So is the interest.', 'Still here? That costs extra.', 'Go on. I can hear your gold breathing.']) : pick(['Sit. Eat. The soup is free. The bread is three percent.', 'Welcome back, little candlestick.', 'Ah, my favourite liability.']) }, { who: 'narr', text: summary() }];
  await R.screens.dialogue?.open({ speaker: 'cosima_fiorduro', lines, choices });
  if (next === 'loan') {
    await R.screens.dialogue?.open({ speaker: 'cosima_fiorduro', lines: [
      { who: 'cosima_fiorduro', mood: 'happy', text: 'Wonderful. Fifteen minutes. My collectors are very punctual and very pointy.' },
      { who: 'ethics', text: 'ETHICS SUBROUTINE: The interest on this loan is 40% per quarter-hour. Who hurt you?' },
      { who: 'hugh', mood: 'happy', text: 'Snooze until the Industrial Revolution.' }] });
  }
  if (next) return openBank(true);
}

// interest + collectors
let acc = 0, collT = 30;
R.systems.push({
  id: 'a2_bank',
  update(dt, scene) {
    if (!isA2() || !G.state || scene.kind !== 'world') return;
    const b = A2().bank; acc += dt;
    if (acc >= 60) { acc -= 60; if (b.deposit > 0 && bankOpen()) { const i = Math.min(BANK.rateCap, Math.floor(b.deposit * BANK.rate * (G.state.tech?.t2_credit ? 2 : 1))); if (i > 0) { b.deposit += i; b.interestEarned = (b.interestEarned || 0) + i; } } }
    if (b.loan > 0 && play() > b.loanDue && inVellenza(scene)) {
      collT -= dt;
      if (collT <= 0) {
        collT = BANK.collectorsEvery;
        const p = scene.player; if (!p) return;
        if (!b.warned) { b.warned = true; R.screens.dialogue?.open({ speaker: 'cosima_fiorduro', lines: [{ who: 'narr', text: 'A note arrives, pinned to a rapier: "Payment overdue. Collectors dispatched. Kind regards, C. Fiorduro."' }, { who: 'hugh', mood: 'worried', text: 'Kind regards! She does care.' }] }); }
        for (let i = 0; i < 4; i++) {
          const a = i / 4 * Math.PI * 2, pt = scene.map.randomFloor(RNG(), { x: p.x + Math.cos(a) * 320, y: p.y + Math.sin(a) * 320 }, 120);
          const e = scene.spawnEnemy(i === 0 ? 'duelist' : 'fencer', pt.x, pt.y, { aggro: true, duelist: { name: pick(['Collector Primo', 'Collector Secondo', 'Debt Bravo']), hp: 150 } });
          if (e) { e.tags?.add('a2_collector'); e.barkText = pick(['Signore! About your account...', 'Interest is due! So is pain!', 'Donna Cosima sends regards. Pointy ones.']); e.barkT = 2.5; }
        }
        scene.floatText(p.x, p.y - 80, 'DEBT COLLECTORS!', '#ff8a8a', 22, 1.6);
      }
    }
  },
});
R.a2 = Object.assign(R.a2 || {}, { openBank, deposit, withdraw, takeLoan, repay, bankOpen, BANK });
