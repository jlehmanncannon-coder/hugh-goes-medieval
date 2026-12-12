// Age 2 story expansion: the full Vellenza main questline (Customs -> Patronage -> Credit -> Banker's Lunch ->
// Powder -> Stop the Presses -> Masquerade -> Run on the Bank -> Grounded -> The Charter), new cast, side missions.
// Shipped mission ids (m2_patron, m2_lucia, m2_powder, m2_volo) are kept; new missions are slotted in between.
import { RNG } from './core.js';
import { G } from '../../core/game.js';
import { R } from '../../core/registry.js';
import { bus } from '../../core/bus.js';
import { dist } from '../../core/math.js';
import { D, M, hasCrew } from '../../story/util.js';
import { input } from '../../core/input.js';
import { addHeat } from '../../econ/systems.js';
import { A2, isA2, inVellenza, pick, GOLD, PAPER, label, hudScale } from './core.js';
import { startDuel, duelActive } from './duel.js';
import { openBank } from './bank.js';

const isDone = id => G.state?.missions?.[id]?.status === 'done';
const isActive = id => G.state?.missions?.[id]?.status === 'active';
const stepOf = id => { const s = G.state?.missions?.[id]; return s?.status === 'active' ? s.step : -1; };
const spawnAround = (scene, ids, n, near, r = 200, opts = {}) => {
  const out = [];
  for (let i = 0; i < n; i++) { const id = [].concat(ids)[i % [].concat(ids).length]; const p = scene.map.randomFloor(RNG(), near, r); try { const e = scene.spawnEnemy(id, p.x, p.y, { aggro: true, ...opts }); if (e) { e.tags?.add('story_spawn'); out.push(e); } } catch (err) { console.error(err); } }
  return out;
};

// ================================================================== CAST
const NPC = (id, def) => { R.npcs[id] = { id, region: 'vellenza', ...def }; };
NPC('customs_2', { name: 'Customs Officer Dazio', title: 'Department of Arrivals & Percentages', color: '#8ab0d8', anchor: 'default', offset: { x: 70, y: -60 }, still: true,
  when: () => !isDone('m2_customs'),
  look: { skin: '#e8c0a0', hair: '#3a2a1a', hairStyle: 'slick', hat: 'tricorn', hatColor: '#2a3a5a', shirt: '#3a5a8a', trim: '#ffc53d', pants: '#2a2a3a', body: 'round', eyes: 'squint', beard: 'mustache', acc: 'scroll' },
  dialogue: 'a2_customs_idle', ambient: ['Declare everything. Especially joy. Joy is taxed.', 'Forty percent. It\'s a lovely number.', 'Next!'] });
NPC('tooth', { name: 'Brass Tooth', title: 'Furniture (Black Market)', color: '#e0a838', anchor: 'shop', offset: { x: -70, y: 14 }, still: true,
  look: { skin: '#d8a848', hair: '#a8782a', hairStyle: 'bald', shirt: '#a8782a', trim: '#5a3a1a', pants: '#5a4a3a', body: 'round', eyes: 'wide', goggles: true },
  dialogue: 'a2_tooth_idle', ambient: ['Nobody arrests furniture.', '*tick* Best prices. *tick* No questions. *tock*', 'I am a hat stand. Move along. ...Psst. Want powder?'] });
NPC('fiammetta', { name: 'Fiammetta Spruzzi', title: 'Forger (Contract Rates)', color: '#ff8a6a', anchor: 'npc_2', offset: { x: 60, y: 6 },
  look: { skin: '#f0c8a0', hair: '#1a1a1a', hairStyle: 'bun', shirt: '#c8573a', apron: '#e8dcc4', pants: '#3a2a3a', acc: 'brush', body: 'thin', eyes: 'sleepy', blush: true },
  dialogue: 'a2_fiam_idle', ambient: ['If you\'re from the Guild, I didn\'t do it.', 'Everything is an original if you sign it confidently.', 'Donkey ears are a *style*.'] });
NPC('cosima_fiorduro', { name: 'Donna Cosima Fiorduro', title: 'Banca Fiorduro (Since Always)', color: '#d8b858', anchor: 'crime_5', offset: { x: 0, y: 110 }, still: true,
  look: { skin: '#f0d0b8', hair: '#e8e8e8', hairStyle: 'bun', shirt: '#2a2a3a', trim: '#ffc53d', ruff: true, pants: '#1a1a2a', acc: 'cane', body: 'short', eyes: 'squint', monocle: true },
  dialogue: () => G.flag('a2_bank_open') ? 'a2_cosima_bank' : 'a2_cosima_idle', ambient: ['Three percent. Of everything. Forever.', 'I lend to dukes, pirates and candlesticks.', 'Compound interest is the only miracle I\'ve seen work.'] });
NPC('letterini', { name: 'Master Gennaro Letterini', title: 'Inventor of the Thing (Badly)', color: '#a8c8e8', anchor: 'npc_4', offset: { x: 64, y: 22 },
  when: () => !isDone('m2_press'),
  look: { skin: '#f0c8a0', hair: '#8a8a8a', hairStyle: 'wild', shirt: '#5a5a7a', apron: '#3a3a3a', pants: '#3a2a2a', body: 'thin', eyes: 'wide', beard: 'goatee', acc: 'scroll' },
  dialogue: 'a2_letterini_idle', ambient: ['Q! Q! Glorious Q!', 'The other letters are jealous of the Q.', 'One day every book will be printed. In Q.'] });
NPC('stellata', { name: 'Signora Stellata Ombroso', title: 'Astronomer (Unapproved)', color: '#9fb8ff', anchor: 'npc_6',
  look: { skin: '#e8c0a0', hair: '#3a2a5a', hairStyle: 'long', shirt: '#2a2a5a', trim: '#ffe070', pants: '#1a1a3a', cape: '#1a1a3a', body: 'thin', eyes: 'wide', goggles: true },
  dialogue: 'a2_stellata_idle', ambient: ['The sun is in the MIDDLE. I have maths.', 'They confiscated my sun. Well. My drawing of it.', 'Something up there is moving that shouldn\'t be.'] });
NPC('brisa', { name: 'Captain Brisa Pennacchio', title: 'The Plumed Guard (Tallest Feather)', color: '#7ad0ff', anchor: 'town', offset: { x: 30, y: 120 },
  look: { skin: '#d8a880', hair: '#2a1a1a', hairStyle: 'ponytail', hat: 'tricorn', hatColor: '#1a3a6a', feather: '#ffffff', shirt: '#2a5a9a', trim: '#ffc53d', pants: '#1a2a3a', acc: 'foil', body: 'normal', brows: 'thick' },
  dialogue: () => isDone('m2_masque') ? 'a2_brisa_ladder' : 'a2_brisa_idle', ambient: ['I have read your file. It is a very long file.', 'Fair duels. Clear rules. Arrest at the end.', 'My feather is regulation height. The regulation is mine.'] });
NPC('duchess_ottavia', { name: 'The Serene Duchess Ottavia', title: 'Serene (By Law)', color: '#ff9ad8', anchor: 'npc_1', offset: { x: -70, y: -40 }, still: true,
  look: { skin: '#f8dcc8', hair: '#d8a040', hairStyle: 'beehive', hat: 'crown', shirt: '#9a2a6a', ruff: true, trim: '#ffc53d', pants: '#6a1a4a', cape: '#5a1a4a', body: 'normal', eyes: 'sleepy' },
  dialogue: 'a2_duchess_idle', ambient: ['I am SERENE. It says so on a law.', 'Have you seen my automatons? I collect them. And grudges.', 'Tax the fountain. It looks too happy.'] });
NPC('tessera', { name: 'Signora Tessera Lamafina', title: 'Headmistress, Accademia della Punta', color: '#f0a0c0', anchor: 'outlet', offset: { x: 110, y: -50 },
  look: { skin: '#e8c0a0', hair: '#1a1a1a', hairStyle: 'bun', hat: 'beret', hatColor: '#2a2a3a', feather: '#fff4dc', shirt: '#2a2a3a', trim: '#b8577a', pants: '#1a1a2a', acc: 'foil', body: 'thin', eyes: 'squint' },
  dialogue: 'a2_tessera_idle', ambient: ['The point, child. Everything is about the point.', 'Distance is a weapon. So is a weapon.', 'Swing? SWING? We are not lumberjacks.'] });
NPC('ticktock', { name: 'Sentry No. 7 ("Ticktock")', title: 'Clockwork Sentry (Existential)', color: '#c8a050', anchor: 'town', offset: { x: -150, y: 70 }, still: true,
  when: () => G.flag('a2_ticktock_friend') || (!isDone('s2_heart') && !G.flag('a2_ticktock_angry')),
  look: { skin: '#c8a050', hair: '#8a6a2a', hairStyle: 'bald', shirt: '#a8782a', pants: '#6a5a3a', body: 'big', eyes: 'wide', helmet: true },
  dialogue: () => G.flag('a2_ticktock_friend') ? 'a2_ticktock_friend' : 'a2_ticktock_idle', ambient: ['*tick* why *tock* am I', 'Who winds the winder?', 'I guard the market. Who guards ME? (Me.)'] });
NPC('apprentice_2', { name: 'Pigment Grinder Nico', title: 'Apprentice (Unpaid, Year 3)', color: '#b8d870', anchor: 'npc_2', offset: { x: -70, y: 30 },
  look: { skin: '#e8c0a0', hair: '#6a3a1a', hairStyle: 'mop', shirt: '#7a8a4a', apron: '#a8a8a8', pants: '#4a3a2a', body: 'short', eyes: 'sleepy' },
  dialogue: 'a2_nico_idle', ambient: ['Twenty hours a day of grinding blue.', 'They pay us in "exposure". I am very exposed.', 'My hands are permanently ultramarine.'] });
NPC('architect', { name: 'Architetto Pazienza', title: 'The Unfinished Dome (Year 140)', color: '#d8c8a0', anchor: 'npc_5', offset: { x: -60, y: 40 },
  look: { skin: '#e8b890', hair: '#c8c8c8', hairStyle: 'mop', hat: 'beret', hatColor: '#8a6a3a', shirt: '#8a7a5a', pants: '#4a3a2a', body: 'round', eyes: 'sleepy', beard: 'full' },
  dialogue: 'a2_arch_idle', ambient: ['One hundred and forty years. Almost done.', 'The dome is fine. It\'s the gravity that\'s wrong.', 'A load-bearing wall? What a radical notion.'] });

D('a2_customs_idle', 'customs_2', `npc: Declare all goods, purpose of visit, and your favourite number. Mine is forty.`);
D('a2_tooth_idle', 'tooth', `
npc: *tick* Welcome, customer. I am a coat rack. Please hang nothing on me.
hugh(happy): You're a clockwork automaton! Like me! Sort of.
npc: I am FURNITURE. Nobody arrests furniture. That is my business model.
hugh(thinking): That's genuinely brilliant.`);
D('a2_fiam_idle', 'fiammetta', `
npc: If you're from the Guild, I didn't do it. If you're not from the Guild, I did it and I'd do it again.
hugh(happy): I'm an independent contractor. What did you do?
npc: Painted the Guildmaster with donkey ears.
hugh(thinking): Was that a mistake?
npc(smug): It was a *portrait*.`);
D('a2_cosima_idle', 'cosima_fiorduro', `
npc: I lend to dukes, popes-in-waiting and pirates. Why not a talking candlestick?
hugh(happy): I'm an android.
npc(smug): The candlestick said that too.`);
D('a2_cosima_bank', 'cosima_fiorduro', `npc(smug): Sir Candlestick. Have you come to give me money, or to borrow it so you can give me more later?`, {
  choices: [{ text: 'Open my account', tag: '$', action: () => setTimeout(() => openBank(), 30) }, { text: 'Just admiring your ledgers.', action: () => {} }] });
D('a2_letterini_idle', 'letterini', `
npc: Behold! The machine that will put every scribe out of work!
narr: The press clunks. A page slides out: QQQQQ QQ QQQQQQQ.
hugh(thinking): It's very... consistent.
npc(happy): Thank you. The Q is the most beautiful letter. It has a tail. Like a comet. Or a successful man.`);
D('a2_stellata_idle', 'stellata', `
npc: The sun is in the middle. Everything goes round it. It's very simple.
hugh(happy): Correct! Gold star. Well. Yellow dwarf.
npc(surprised): ...You're the first person who hasn't reported me.
hugh(thinking): Give me a few minutes. I report lots of things. Mostly spam.`);
D('a2_brisa_idle', 'brisa', `
npc: Sir Hugh. Captain Brisa, the Plumed Guard. I have read your file.
hugh(worried): Is it a good file?
npc: It's a LONG file. One day you and I will settle this with rules. Fair rules. And then I will arrest you.
hugh(happy): I love rules! Especially ones with footnotes.`);
D('a2_brisa_ladder', 'brisa', `
npc: The duel ladder is open, Sir Hugh. The chalk rings are by the Piazza. Wagers welcome. Cheating... noted.
hugh(happy): Terms and conditions apply?
npc(smug): Mine always do.`);
D('a2_duchess_idle', 'duchess_ottavia', `
npc: I am the Serene Duchess. I am serene by LAW. Anyone who says otherwise is fined.
hugh(happy): You seem extremely serene!
npc(angry): THANK you. Finally someone NOTICES.`);
D('a2_tessera_idle', 'tessera', `
npc: You hold that sword like a soup ladle.
hugh(worried): It's a family heirloom. The family is mostly soup.
npc: The Accademia della Punta teaches the point. Distance. The bind. The feint. Come back when you want to stop flailing.`);
D('a2_ticktock_idle', 'ticktock', `npc: *tick* If I am wound by someone else... are my thoughts... my own? *tock*`);
D('a2_ticktock_friend', 'ticktock', `
npc(happy): Friend Hugh! I have decided my thoughts are my own. Also I have decided I like pigeons.
hugh(love): That's beautiful, Ticktock.`);
D('a2_nico_idle', 'apprentice_2', `npc(sad): We grind pigments for twenty hours a day and get paid in "exposure".`);
D('a2_arch_idle', 'architect', `npc: The Dome has been unfinished for one hundred and forty years. We're very close. Spiritually.`);

// ================================================================== MAIN 2.0 Customs and Excise (first)
D('m2_customs_arrive', 'hugh', `
hugh(happy): Vellenza! Art, science and stabbing, the three pillars of civilization.
hugh(thinking): Projection: we need black powder, banking and the people who actually invent things. Badly. Here.
hugh: Also there appears to be a man with a ledger waving at my cart.`);
D('m2_customs_talk', 'customs_2', `
npc: Name, purpose of visit, and declare all goods.
hugh(happy): HU-9, at your service. Purpose: accelerating civilization. Goods: one cart of feudal plunder, lightly bloodstained.
npc: That's forty percent.
hugh(love): Forty percent! A *real* tax system. I may cry. I don't have tear ducts, so I'll just vent coolant respectfully.`, {
  choices: [
    { text: '[Pay the tax] "Please file it under \'voluntary\'."', tag: '40%', action: () => { const n = Math.floor((G.state.gold || 0) * .4); if (n > 0) G.spend({ gold: n }, 'tax'); G.toast(`Paid ${n} gold in arrival tax. Receipt issued. Receipt taxed.`); G.flag('a2_customs_paid', true); G.flag('a2_customs_cleared', true); } },
    { text: '[Decline the tax] "Politely. With force."', tag: '+Heat', action: (scene) => { G.flag('a2_customs_fight', true); addHeat(15, 'customs'); const sc = G.scene; if (sc?.kind === 'world') { const es = spawnAround(sc, ['musketeer'], 3, sc.player, 220); for (const e of es) e.tags?.add('a2_customs'); sc.floatText(sc.player.x, sc.player.y - 80, 'Musketeers reload slowly. Close the gap!', GOLD, 15, 2.5); } } },
  ] });
bus.on('enemy:killed', ({ e, scene }) => {
  if (!e?.tags?.has('a2_customs')) return;
  const left = scene.entities.filter(x => !x.dead && x !== e && x.tags?.has('a2_customs')).length;
  if (!left) { G.flag('a2_customs_cleared', true); scene.floatText(scene.player.x, scene.player.y - 80, 'Customs: cleared (aggressively)', GOLD, 16, 2); }
});
D('m2_customs_tooth', 'tooth', `
npc: *tick* Psst. Metal friend. I am a hat stand. Do you require... powder? Ammunition? A loan, payable never?
hugh(thinking): Payable never? That's suspicious.
npc: It is VERY suspicious. Take it anyway. The Alchemists' Guild controls all the saltpeter. The banks control everything else.
npc: And the Contessa controls the Duchess's opinions. Start with her. Bring art.
npc: Also take this rapier. Everyone in Vellenza carries one. Unarmed visitors get stabbed out of sheer etiquette.
hugh(happy): Art! I love art. I've never had any.`);
M({ id: 'm2_customs', age: 2, main: true, first: true, order: 0, title: 'Customs and Excise',
  desc: 'Vellenza taxes everything, including arrival. Clear customs one way or another, plug in at the Piazza, and meet the city\'s black market (it\'s a hat stand).',
  onStart: 'm2_customs_arrive',
  steps: [
    { goto: 'vellenza', label: 'Travel to Vellenza' },
    { talk: 'customs_2', say: 'm2_customs_talk', label: 'Declare your goods at customs' },
    { flag: 'a2_customs_cleared', label: 'Pay the tax, or "decline" the musketeers' },
    { goto: 'vellenza', anchor: 'outlet', radius: 140, label: 'Plug in at the Piazza fountain outlet' },
    { talk: 'tooth', say: 'm2_customs_tooth', label: 'Talk to Brass Tooth, the hat stand by the market' },
  ], reward: { gold: 150, weapon: 'rapier', flag: 'r_powderhorn' }, next: 'm2_patron' });

// shipped missions: re-wire the chain (ids, steps and step counts kept so saves stay valid)
const wire = (id, o) => { const m = R.missions[id]; if (m) Object.assign(m, o); };
wire('m2_patron', { first: false, onStart: null, order: 1, next: 'm2_lucia' });
wire('m2_lucia', { order: 2, next: 'm2_bank' });
wire('m2_powder', { order: 4, next: 'm2_press' });
wire('m2_volo', { order: 8, next: 'm2_charter', reward: { gold: 2000, saltpeter: 8, weapon: 'blunderbuss' } });
if (R.missions.m2_lucia) {
  R.missions.m2_lucia.steps.push(...[{ talk: 'fiammetta', say: 'm2_fiam_hire', label: 'Meet Fiammetta, who was thrown out of the same Guild' }].map(s => ({ ...s, type: 'talk', target: s.talk })));
  R.missions.m2_lucia.reward = { ...(R.missions.m2_lucia.reward || {}), flag: 'r_m2_done' };
}
// funnier dialogue for shipped beats (same ids)
D('m2_lucia_meet', 'lucia', `
npc: Page two hundred and twelve. The mechanical man in the margin. That's my drawing.
hugh(surprised): Then I think you might be my mother.
npc: I was fourteen. I gave you a hat.
hugh(love): (touching his feathered cap) ...You did.
npc(angry): And the Maestro signed it. He signed ALL of it. My notebook is locked in his workshop with his name on every page.
hugh(smug): Then let's go and get your name back. I'm very good at being punched by things.`);
D('m2_fiam_hire', 'fiammetta', `
npc: If you're from the Guild, I didn't do it. If you're not from the Guild, I did it and I'd do it again.
hugh(happy): I'd like to offer you a contract. It's mostly forgery, some light treason. Competitive rates.
npc(thinking): What's "competitive"?
hugh(happy): I compete with everyone else for your loyalty by paying more and not stabbing you.
npc(smug): ...Best offer I've had all century.
narr: Fiammetta copies Hugh's face onto a coin. It takes thirty seconds. The coin looks more like Hugh than Hugh does.`);
D('m2_powder_done', 'lucia', `
npc(happy): First batch! Smell that. That's the smell of the future. And of my eyebrows.
ethics: ETHICS SUBROUTINE: Firearm acquired. Have you considered a strongly worded letter?
hugh(smug): I have. I'm going to fold it into a wad and load it into this.
narr: Hugh fires at a melon. The melon explodes. Smoke fills the room. Hugh's visor shows o_o.
hugh(worried): ...I'd like to apologize to the melon, the room and the concept of distance.`);
D('m2_volo_brief', 'contessa', `
npc: Darling, terrible news. Maestro Volo is ruined, furious, and airborne. In that order.
npc: He's on the Isola dei Venti in a flying machine, threatening to drop "artistic statements" on the city. They're bombs.
lucia: Mainspring's under the gondola. When it glows, it's exposed. Shoot it and the wings jam.
brisa: I'm off duty. I'm also *very* far away. Good luck.
hugh(smug): Then let's do some maintenance.`);
D('m2_volo_done', 'contessa', `
npc(happy): Darling! He fell into my cousin's fountain. Wearing a wing. I've never been so happy.
lucia(happy): He's down! Grounded! And that's MY wing he's wearing!
hugh(happy): I've told the city who really built it. Your name is on the fountain now.
lucia(surprised): ...Thank you. Nobody has ever... thank you.
hugh(love): Credit where it's due. Always. Now: one last piece of paperwork.`);

// ================================================================== MAIN 2.3 The Banker's Lunch
D('m2_bank_lunch', 'cosima_fiorduro', `
npc: Sit. Eat. The soup is free. The bread is three percent.
hugh(thinking): Three percent of what?
npc(smug): Of whatever you have, forever.
hugh(love): That's the most beautiful sentence I've heard in four hundred years.
npc: I'll open you an account. Deposit something. Anything. I like to watch it grow.`);
D('m2_bank_favour', 'cosima_fiorduro', `
npc: Now a small favour between friends. A merchant by the docks owes me. He has forgotten. Remind him.
hugh(happy): Gently?
npc: Bring the contract. Read it to him. ALL of it. Including the footnotes. Most men pay by footnote nine.`);
D('m2_bank_read', 'hugh', `
hugh(happy): "Clause one: the borrower agrees to pay." Footnote one: "pay" includes "pay more".
hugh(happy): Footnote two: "more" is defined in Appendix Q. Appendix Q is forty pages. Shall I begin?
narr: The merchant pays immediately. His four bodyguards, who were not consulted, draw their rapiers.
hugh(smug): Footnote forty-one is a threat. I see you've read ahead.`);
D('m2_bank_done', 'cosima_fiorduro', `
npc(happy): He paid. And he's still crying. Marvellous. Your commission, minus my commission on your commission.
hugh(happy): Is there a commission on that too?
npc(smug): Darling. There is a commission on *breathing*.`);
M({ id: 'm2_bank', age: 2, main: true, order: 3, title: 'The Banker\'s Lunch',
  desc: 'Donna Cosima Fiorduro lends to everyone and forgives no one. Open an account, then collect a debt for her. Footnotes may be fatal.',
  steps: [
    { talk: 'cosima_fiorduro', say: 'm2_bank_lunch', label: 'Lunch with Donna Cosima at the Banca Fiorduro', action: () => G.flag('a2_bank_open', true) },
    { flag: 'a2_banked', label: 'Deposit at least 100 gold (talk to Cosima: "Open my account")' },
    { talk: 'cosima_fiorduro', say: 'm2_bank_favour', label: 'Ask Cosima about her "small favour"' },
    { interact: 'debt_contract', sprite: 'scroll', region: 'vellenza', anchor: 'crime_3', verb: 'Read the contract aloud (all the footnotes)', spawn: [['fencer', 3], ['duelist', 1]], say: 'm2_bank_read', label: 'Collect the merchant\'s debt by the docks' },
    { kill: 4, enemy: ['fencer', 'duelist'], region: 'vellenza', label: 'Deal with the bodyguards' },
    { talk: 'cosima_fiorduro', say: 'm2_bank_done', label: 'Return to Cosima' },
  ], reward: { gold: 300, flag: 'r_fiorduro_client' }, next: 'm2_powder' });
bus.on('a2:deposit', ({ n }) => { if (n >= 100) G.flag('a2_banked', true); });
// the talk step only opens the bank flag on completion; open it as soon as the lunch starts too
bus.on('mission:step', ({ id, step }) => { if (id === 'm2_bank' && step === 0) G.flag('a2_bank_open', true); });

// ================================================================== MAIN 2.5 Stop the Presses
D('m2_press_q', 'letterini', `
npc: Behold! The machine that will put every scribe out of work!
narr: The press clunks. A page slides out: QQQQQ QQ QQQQQQQ.
hugh(thinking): It's very... consistent.
npc(happy): Thank you. The Q is the most beautiful letter. It has a tail. Like a comet. Or a successful man.
hugh(thinking): Where are the other twenty-five letters?
npc(sad): Seized. The Office of Approved Opinions declared them "unapproved". They said the Q could stay because nobody can say anything with it.`);
D('m2_press_case', 'hugh', `
hugh(happy): A type case! A, B, C... all the letters! The Office has filed them under "Dangerous: Vowels".
hugh(thinking): There's a memo: "Opinion approved: mine. — Censor-General Vetto." That's the only one in the drawer.`);
D('m2_press_print', 'letterini', `
npc(surprised): It works! It prints WORDS! My first pamphlet!
narr: The pamphlet reads: "HUGH: KIND, HANDSOME, PROBABLY NOT A DEMON."
hugh(love): Oh, that's flattering. Did you write this?
npc(happy): I printed seven hundred. Also, the Censor's men are coming up the street to seize the press. Hold them off?`);
D('m2_press_relocate', 'letterini', `
hugh(happy): For your safety, I'll be moving your press to my secure facility.
npc(surprised): Is that a kidnapping?
hugh(happy): It's a relocation package. With benefits.
npc(thinking): What benefits?
hugh(smug): Not being arrested.
npc: ...I'll get my coat.`);
M({ id: 'm2_press', age: 2, main: true, order: 5, title: 'Stop the Presses',
  desc: 'Master Letterini has invented the printing press. It only prints the letter Q. Recover his other letters from the Office of Approved Opinions, then protect the press.',
  steps: [
    { talk: 'letterini', say: 'm2_press_q', label: 'Meet Master Letterini in the Atelier Quarter' },
    { interact: 'type_case', sprite: 'crate', region: 'vellenza', anchor: 'crime_6', verb: 'Liberate the vowels', crime: 'story_letters', spawn: [['musketeer', 2], ['clockwork_sentry', 1]], say: 'm2_press_case', label: 'Raid the Office of Approved Opinions for the letters' },
    { talk: 'letterini', say: 'm2_press_print', label: 'Return the letters to Letterini' },
    { kill: 6, enemy: ['musketeer', 'fencer', 'volley_captain'], region: 'vellenza', anchor: 'npc_4', spawn: [['musketeer', 3], ['fencer', 2], ['volley_captain', 1]], label: 'Defend the press from the Censor\'s men' },
    { talk: 'letterini', say: 'm2_press_relocate', label: '"Relocate" Letterini and his press' },
  ], reward: { gold: 500, flag: 'a2_press' }, onDone: () => addHeat(-20, 'pamphlets'), next: 'm2_masque' });

// ================================================================== MAIN 2.6 The Masquerade
D('m2_masque_invite', 'duchess_ottavia', `
npc: You. Shiny one. I am hosting a masquerade. Everyone who is anyone. Also Maestro Volo.
hugh(happy): I'd be delighted! Do I need a mask?
npc(smug): You need an invitation. Which you do not have. Which is why Fiammetta has forged you one. She forged mine as well. It's better than the original.
narr: Hugh puts a mask over his visor. His face shows through the eye holes: ^_^`, {
  choices: [{ text: 'Mingle with the guests', next: 'm2_masque_talk1' }] });
D('m2_masque_talk1', 'contessa', `npc: Darling, do you prefer the old masters or the new masters?`, {
  choices: [
    { text: '"Whichever is more expensive."', next: 'm2_masque_talk2', action: () => {} },
    { text: '"I prefer the robot uprising."', next: 'm2_masque_talk2', action: () => { A2().masqueSus = (A2().masqueSus || 0) + 1; } },
  ] });
D('m2_masque_talk2', 'vexwold_2', `npc(smug): And who are YOU supposed to be, under that mask?`, {
  choices: [
    { text: '"A minor count of somewhere damp."', next: 'm2_masque_talk3' },
    { text: '"HU-9, serial number 0000-0009."', next: 'm2_masque_talk3', action: () => { A2().masqueSus = (A2().masqueSus || 0) + 1; } },
  ] });
D('m2_masque_talk3', 'gennaro', `npc: Have you tried the punch? I made it. It's only slightly on fire.`, {
  choices: [
    { text: '"Delicious! Very... warm."', next: 'm2_masque_unveil' },
    { text: '"Is that safe for my coolant?"', next: 'm2_masque_unveil', action: () => { A2().masqueSus = (A2().masqueSus || 0) + 1; } },
  ] });
D('m2_masque_unveil', 'duchess_ottavia', `
narr: A drum roll. Maestro Aurelio Volo sweeps onto the balcony beside a covered canvas.
narr: "Behold! *The Mechanical Man.* Designed by me. Page two hundred and twelve. Margin. 1471."
narr: The cloth falls. It is, unmistakably, Hugh.
narr: "And there, my lords and ladies, stands the *cheap copy*!" Volo points.
hugh(happy): Hello! I'm flattered, but I think I'm the original. I have a serial number.
narr: "So does a cheese!"
brisa: Enough. I could arrest you, Sir Hugh. But I've read the pamphlets.
hugh(worried): Oh no. Which ones?
brisa: "Hugh: Kind, Handsome, Probably Not a Demon." Seven printings.
hugh(smug): In my defense, I only wrote the first six.
brisa: We are not barbarians. We are Vellenzans. We do this with rules. In the chalk ring. Now.`);
D('m2_masque_won', 'duchess_ottavia', `
npc(happy): MARVELLOUS. I have never been so serene. Sir Hugh is hereby a curiosity under ducal protection.
narr: Volo storms out, swearing revenge on Hugh "and on the concept of originality".
brisa: Good form. Next time, I win. And then I arrest you.
hugh(love): I look forward to both!`);
D('m2_masque_lost', 'duchess_ottavia', `
npc(smug): Well. You lost. But you lost BEAUTIFULLY. Into the canal with him, then.
narr: Hugh is thrown into the canal. His powder is wet. His dignity is wetter.
npc: Still, you amuse me. A curiosity under ducal protection. Probationary.
hugh(worried): I'll take it. Dripping.`);
M({ id: 'm2_masque', age: 2, main: true, order: 6, title: 'The Masquerade',
  desc: 'The Duchess is throwing a masquerade. Maestro Volo is unveiling a painting. It\'s of you. He says you\'re the forgery.',
  steps: [
    { talk: 'duchess_ottavia', say: 'm2_masque_invite', label: 'Attend the Duchess\'s masquerade (talk to the Duchess)' },
    { interact: 'chalk_ring', sprite: 'flag', region: 'vellenza', anchor: 'npc_1', offset: { x: 40, y: 90 }, verb: 'Step into the chalk ring', label: 'Accept Captain Brisa\'s duel of honour',
      action: (scene) => setTimeout(() => brisaDuel(G.scene), 50) },
    { flag: 'a2_brisa_done', label: 'Duel Captain Brisa (rapier work, she yields at 12%)' },
    { talk: 'duchess_ottavia', say: () => G.flag('a2_brisa_won') ? 'm2_masque_won' : 'm2_masque_lost', label: 'Hear the Duchess\'s verdict' },
  ], reward: { gold: 500, flag: 'r_volo_rival' }, onDone: () => { if (G.flag('a2_brisa_won')) addHeat(-100, 'ducal protection'); }, next: 'm2_bankrun' });
function brisaDuel(scene) {
  if (!scene || scene.kind !== 'world' || !inVellenza(scene) || duelActive(scene)) return;
  const a = scene.anchors.npc_1 || scene.player;
  if ((A2().masqueSus || 0) >= 2 && !G.flag('a2_masque_guards')) { G.flag('a2_masque_guards', true); spawnAround(scene, ['musketeer'], 2, a, 300); scene.floatText(scene.player.x, scene.player.y - 90, 'The guests were suspicious. Guards!', '#ff8a8a', 16, 2); }
  const pt = scene.map.randomFloor(RNG(), { x: a.x + 40, y: a.y + 110 }, 60);
  startDuel(scene, { name: 'Captain Brisa Pennacchio', x: pt.x, y: pt.y, duelist: { hp: 320, poise: 60, speed: 160, readNeed: 2, yieldAt: .12, look: { body: '#2a5a9a', body2: '#ffc53d', hat: '#1a3a6a', feather: '#ffffff', plume: 9 } },
    onWin: () => { G.flag('a2_brisa_won', true); G.flag('a2_brisa_done', true); },
    onLose: () => { G.flag('a2_brisa_done', true); addHeat(25, 'canal'); const p = G.scene?.player; if (p) p._wetT = 20; } });
}

// ================================================================== MAIN 2.7 Run on the Bank
D('m2_run_brief', 'lucia', `
npc(angry): I found out who paid for the Maestro's workshop. The Banca Fiorduro. And he put up MY notebooks as collateral.
npc: They're in the deep vault. Including the steam page. The one with the pump that breathes fire.
hugh(thinking): Then we need everyone in the vault to be somewhere else. Panicking, ideally.
npc(smug): Letterini's press. A rumour. "The Banca Fiorduro is broke." Everyone runs to withdraw at once.
hugh(happy): A run on the bank! That's not a crime, that's *financial history*.`);
D('m2_run_post', 'hugh', `hugh(smug): "BANCA FIORDURO: RUMOURED TO BE BROKE. DON'T TELL ANYONE." Posted.`);
D('m2_run_panic', 'hugh', `
narr: A crowd of depositors storms Ledger Row. Clerks hide under ledgers. The guards are busy being trampled.
hugh(happy): The vault door is unattended. Terms and conditions apply.`);
D('m2_run_notebooks', 'hugh', `
hugh(surprised): Volo's notebooks. Nine thousand pages. Zero finished projects.
hugh(thinking): Page 340: "A pump that breathes fire and drinks the black stone." Lucia's handwriting.
narr: Something enormous and brass starts winding up behind the pedestal.
hugh(worried): ...and a very large guard. Naturally.`);
D('m2_run_cosima', 'cosima_fiorduro', `
npc(angry): You've ruined me.
hugh(happy): Temporarily. I've drafted a restructuring plan. Page one is an apology. Page two is the plan.
npc(thinking): ...What's on page three?
hugh(smug): A small invoice for my consulting.
npc(sad): (wiping a tear) I've never been so proud of anyone I hated.`);
M({ id: 'm2_bankrun', age: 2, main: true, order: 7, title: 'Run on the Bank',
  desc: 'The Banca Fiorduro holds Volo\'s notebooks (Lucia\'s notebooks) in its vault. Print a rumour, spread the panic, and walk in while everyone else runs out.',
  steps: [
    { talk: 'lucia', say: 'm2_run_brief', label: 'Hear Lucia\'s plan' },
    { gold: 200, take: true, label: 'Pay 200 gold to print the rumour pamphlets' },
    { interact: 'notice_1', sprite: 'sign', region: 'vellenza', anchor: 'town', offset: { x: -160, y: -40 }, verb: 'Post a pamphlet', say: 'm2_run_post', spawn: [['musketeer', 1]], label: 'Post pamphlets: the Piazza (1/4)' },
    { interact: 'notice_2', sprite: 'sign', region: 'vellenza', anchor: 'crime_1', offset: { x: 60, y: 60 }, verb: 'Post a pamphlet', say: 'm2_run_post', spawn: [['musketeer', 1]], label: 'Post pamphlets: the Gallery (2/4)' },
    { interact: 'notice_3', sprite: 'sign', region: 'vellenza', anchor: 'npc_4', offset: { x: -40, y: 70 }, verb: 'Post a pamphlet', say: 'm2_run_post', spawn: [['musketeer', 1], ['fencer', 1]], label: 'Post pamphlets: the Atelier Quarter (3/4)' },
    { interact: 'notice_4', sprite: 'sign', region: 'vellenza', anchor: 'crime_5', offset: { x: 90, y: 50 }, verb: 'Post the last pamphlet', say: 'm2_run_panic', spawn: [['musketeer', 1]], label: 'Post pamphlets: Ledger Row (4/4)' },
    { interact: 'vault_door', sprite: 'safe', region: 'vellenza', anchor: 'crime_5', verb: 'Slip into the vault', crime: 'story_bankrun', spawn: [['clockwork_sentry', 2], ['fencer', 2]], label: 'Slip into the deep vault under Ledger Row' },
    { kill: 4, enemy: ['clockwork_sentry', 'fencer', 'grand_sentry', 'musketeer'], region: 'vellenza', label: 'Get through the counting floor and the ledger maze' },
    { interact: 'notebooks', sprite: 'scroll', region: 'vellenza', anchor: 'crime_5', offset: { x: 0, y: -60 }, verb: 'Take the notebooks', say: 'm2_run_notebooks', spawn: [['grand_sentry', 1]], label: 'Take Volo\'s notebooks from the pedestal' },
    { kill: 1, enemy: ['grand_sentry'], region: 'vellenza', label: 'Unwind the Grand Sentry (get behind it: F)' },
    { talk: 'cosima_fiorduro', say: 'm2_run_cosima', label: 'Face Donna Cosima' },
  ], reward: { gold: 1500, iron: 6, flag: 'r_notebooks' },
  onDone: () => { const b = A2().bank; b.closedUntil = (G.state.stats.playTime || 0) + 600; addHeat(35, 'bank run'); }, next: 'm2_volo' });

// ================================================================== MAIN 2.9 The Charter
D('m2_charter_brief', 'lucia', `
npc: The notebook. Page 340. The pump. It's real, Hugh, it'll work. It just needs money. A LOT of money. More than one person has.
hugh(thinking): Then we need a company. Shares. Investors. Limited liability.
npc(surprised): Limited WHAT?
hugh(happy): It means when it explodes, it's nobody's fault. Research Joint-Stock at the techbench and we'll make it official.`);
D('m2_charter_sign', 'lucia', `
narr: In the lair: Hugh, Lucia, Fiammetta, Letterini, and Donna Cosima (now an investor) sign the charter of the HUGH-NINE TRADING COMPANY. Volo's chair is empty. It has a sulk-shaped dent.
hugh(happy): Today we found a company. Its mission: to accelerate human progress by roughly six hundred years.
cosima_fiorduro(thinking): And the dividend?
hugh: Survival of the species.
cosima_fiorduro(smug): Hm. Low yield, but very stable.
hugh(thinking): (reading the notebook) "A pump that breathes fire and drinks the black stone." What's the black stone?
npc: Coal. I wrote that note, not him. Disgusting stuff. Ruins your whites.
hugh(smug): Then I'm afraid it's time to ruin everyone's whites.
stellata: One more thing. That "new star" I told you about? It's moving. Toward us.
hugh(worried): ...Still very far away. Still coming. Research the age capstone at the techbench. We're going to need steam.`);
M({ id: 'm2_charter', age: 2, main: true, order: 9, title: 'The Charter',
  desc: 'Volo is grounded and the steam page is yours. Found the Hugh-Nine Trading Company, then build the future (it\'s loud and it\'s dirty).',
  steps: [
    { talk: 'lucia', say: 'm2_charter_brief', label: 'Talk to Lucia about the steam page' },
    { research: 't2_jointstock', label: 'Research Joint-Stock Company at the techbench' },
    { talk: 'lucia', say: 'm2_charter_sign', label: 'Sign the charter with Lucia' },
  ], reward: { gold: 1000, flag: 'story_age2_ready' } });

// ================================================================== SIDE MISSIONS
// --- Sit Still (Fiammetta): hold perfectly still for 20 seconds
D('s2_sit_offer', 'fiammetta', `
npc: I need a portrait of you. For propaganda. Sit. Don't move. Twenty seconds.
hugh(happy): Easy! I'm a machine. I can be very still.
npc(smug): Everybody says that.`);
D('s2_sit_done', 'fiammetta', `
npc(happy): Done. Look.
narr: The portrait shows Hugh looking noble, heroic and slightly taller. Underneath: "HUGH. TRUST HIM. (PROBABLY)."
hugh(love): Can we put it everywhere?
npc: Already did. While you were sitting. I'm very fast. Commissions are open: pay me and the city forgets your crimes a little.`);
M({ id: 's2_sit', age: 2, giver: 'fiammetta', requires: 'm2_lucia', title: 'Sit Still', desc: 'Fiammetta wants to paint your portrait. Hold perfectly still for 20 seconds. Your politeness subroutine will not help.', offer: 's2_sit_offer', accept: 'I will be the stillest robot in history.',
  steps: [{ interact: 'portrait_stool', sprite: 'painting', region: 'vellenza', anchor: 'npc_2', offset: { x: 60, y: 70 }, verb: 'Sit for the portrait', label: 'Sit on the stool by Fiammetta', action: () => { A2()._sitT = 0; A2()._sitting = true; } },
    { flag: 'a2_sat_still', label: 'Hold perfectly still for 20 seconds (touch NOTHING)' },
    { talk: 'fiammetta', say: 's2_sit_done', label: 'See the portrait' }],
  reward: { gold: 150, flag: 'a2_portrait' } });
const SIT_PROMPTS = ['Shall I adjust my smile?', 'Is this my good side? I have six.', 'Should I blink? I don\'t blink. Should I start?', 'May I suggest a heroic wind?', 'Would a thumbs-up help?'];
let sitPromptT = 3;
R.systems.push({
  id: 'a2_sit',
  update(dt, scene) {
    const a = G.state?.a2; if (!a?._sitting || stepOf('s2_sit') !== 1) { if (a) a._sitting = false; return; }
    const p = scene.player; if (!p) return;
    const moved = input.down('up') || input.down('down') || input.down('left') || input.down('right') || input.down('light') || input.down('block') || input.down('dodge') || input.down('heavy') || Math.hypot(p.vx, p.vy) > 30;
    if (moved) { if (a._sitT > 1) { scene.floatText(p.x, p.y - 80, 'FIAMMETTA: You MOVED. Again. From the top.', '#ff8a8a', 15, 1.6); G.sfx('ui_error'); } a._sitT = 0; }
    else a._sitT += dt;
    sitPromptT -= dt; if (sitPromptT <= 0) { sitPromptT = 3.5; scene.floatText(p.x, p.y - 64, `(politeness subroutine: "${pick(SIT_PROMPTS)}")`, '#9fffe8', 12, 2.4); }
    if (a._sitT >= 20) { a._sitting = false; G.flag('a2_sat_still', true); G.sfx('victory'); }
  },
  drawScreen(ctx, scene) {
    const a = G.state?.a2; if (!a?._sitting) return; const s = hudScale();
    label(ctx, `HOLD STILL  ${Math.max(0, 20 - (a._sitT || 0)).toFixed(1)}`, G.w / 2, 150 * s, 26 * s, GOLD);
  },
});

// --- Clockwork Heart (Brass Tooth / Ticktock): talk a sentry out of an existential crisis
D('s2_heart_offer', 'tooth', `
npc: *tick* A colleague of mine. Sentry Number Seven. Guards the market. He has started asking "why".
npc: Sentries should not ask why. Sentries should ask "halt". Talk to him? Or... the other thing. With the hammer.
hugh(happy): I'll try the talking first. I'm a big believer in talking first.`);
const HEART_FAIL = () => { G.flag('a2_ticktock_angry', true); const sc = G.scene; if (sc?.kind === 'world' && !sc._a2tickSp) { sc._a2tickSp = true; const es = spawnAround(sc, ['clockwork_sentry'], 1, sc.player, 120); for (const e of es) { e.tags?.add('a2_ticktock'); e.name = 'Ticktock (Upset)'; } } };
D('s2_heart_1', 'ticktock', `npc: *tick* If I am wound by someone else... are my thoughts my own?`, { choices: [
  { text: '"Everyone is wound by someone. Then you keep ticking on your own."', next: 's2_heart_2' },
  { text: '"No. Halt. Beep."', action: HEART_FAIL }] });
D('s2_heart_2', 'ticktock', `npc: *tock* But what am I FOR, if not for guarding?`, { choices: [
  { text: '"You could guard something you love."', next: 's2_heart_3' },
  { text: '"Scrap, mostly."', action: HEART_FAIL }] });
D('s2_heart_3', 'ticktock', `npc: *tick*... What do I love?`, { choices: [
  { text: '"Have you tried pigeons?"', action: () => G.flag('a2_ticktock_friend', true) },
  { text: '"Oil. Obviously."', action: HEART_FAIL }] });
M({ id: 's2_heart', age: 2, giver: 'tooth', requires: 'm2_customs', title: 'Clockwork Heart', desc: 'A clockwork sentry in the market is having an existential crisis. Talk him down. Or wind him down.', offer: 's2_heart_offer',
  steps: [{ talk: 'ticktock', say: 's2_heart_1', label: 'Talk to Sentry No. 7 in the market' },
    { flag: 'a2_ticktock_done', label: 'Resolve Ticktock\'s crisis (kindly, or with a hammer)' },
    { talk: 'tooth', say: () => G.flag('a2_ticktock_friend') ? 's2_heart_good' : 's2_heart_bad', label: 'Report back to Brass Tooth' }],
  reward: { gold: 300 } });
D('s2_heart_good', 'tooth', `npc(happy): *tick* He has taken up pigeons. And has offered to guard your lair. For free. Feelings are VERY cheap labour.
hugh(love): He's going to be such a good guard.`, { });
D('s2_heart_bad', 'tooth', `npc(sad): *tock* Ah. The hammer route. I will take the parts. ...He would have wanted to be a hat stand.`);
bus.on('flag:set', (d) => { if ((G.flag('a2_ticktock_friend')) && isActive('s2_heart') && stepOf('s2_heart') === 1) { G.flag('a2_ticktock_done', true); A2().sentryFriend = true; } });
bus.on('enemy:killed', ({ e }) => { if (e?.tags?.has('a2_ticktock')) { G.flag('a2_ticktock_done', true); G.give({ iron: 6 }, 'scrap'); } });
// if Hugh chose badly, the talk step already advanced; make sure the fight resolves the flag step even after reloads
R.systems.push({ id: 'a2_heart', update(dt, scene) {
  if (stepOf('s2_heart') !== 1 || !inVellenza(scene)) return;
  if (G.flag('a2_ticktock_friend')) { G.flag('a2_ticktock_done', true); return; }
  if (!scene._a2tickSp && !scene.entities.concat(scene.toAdd || []).some(e => !e.dead && e.tags?.has('a2_ticktock'))) HEART_FAIL();
} });

// --- Heliocentric Hijinks + Spam Folder (Stellata)
D('s2_helio_offer', 'stellata', `
npc: The Office of Approved Opinions confiscated my telescope. And my sun. Well, my drawing of the sun.
npc: They keep both in their storeroom, filed under "Upsetting". Could you... un-file them?
hugh(happy): I've never stolen a sun before. Normally I just orbit one.`);
D('s2_helio_got', 'hugh', `hugh(happy): One telescope, one sun (charcoal on paper). The paperwork says "Opinion: Unapproved. Sun: Under Review."`);
D('s2_helio_done', 'stellata', `
npc(happy): My telescope! Help me align it? Tonight the sky is very clear.
narr: Hugh peers into the eyepiece. A ray of starlight hits his antenna. His speakers crackle.
swarm: THE HIVE REMEMBERS. THE HIVE ARRIVES. THE HIVE—
hugh(thinking): Marked as spam. Also unsubscribed. Also reported.
npc(surprised): What was THAT?
hugh(worried): Junk mail. From very far away. It's... still very far away.`);
M({ id: 's2_helio', age: 2, giver: 'stellata', requires: 'm2_lucia', title: 'Heliocentric Hijinks', desc: 'Recover Stellata\'s telescope (and her sun) from the Office of Approved Opinions.', offer: 's2_helio_offer',
  steps: [{ interact: 'telescope', sprite: 'machine', region: 'vellenza', anchor: 'crime_6', offset: { x: -70, y: 50 }, verb: 'Un-file the telescope', crime: 'story_telescope', spawn: [['musketeer', 2], ['volley_captain', 1]], say: 's2_helio_got', label: 'Steal the telescope back from the Office storeroom' },
    { talk: 'stellata', say: 's2_helio_done', label: 'Return the telescope to Stellata and align it' }],
  reward: { gold: 400, flag: 'a2_heliocentrism' }, onDone: () => { try { const p = G.state.player; p.maxFlasks = (p.maxFlasks || 3) + 1; p.flasks = (p.flasks || 0) + 1; const e = G.scene?.player; if (e && e.flasks != null) e.flasks++; G.toast('+1 max flask (the stars put things in perspective)'); } catch (e) {} } });

// --- Guild Dues (Nico): accidentally found a union
D('s2_union_offer', 'apprentice_2', `
npc(sad): We grind pigments for twenty hours a day and get paid in "exposure".
hugh(thinking): What if you all agreed not to grind until they paid you?
npc(surprised): ...All of us? At once?
hugh(happy): I'd call it "collective bargaining". It's a term from the future. Please don't tell anyone where you heard it.`);
D('s2_union_done', 'apprentice_2', `
npc(happy): The Guild PAID us! In money! Actual money! It's so heavy!
hugh(love): Solidarity looks good on you.
npc: We've voted you an honorary member. You get a discount on everything we build. Also a badge. It's blue. Everything we make is blue.`);
M({ id: 's2_union', age: 2, giver: 'apprentice_2', requires: 'm2_lucia', title: 'Guild Dues', desc: 'The apprentices haven\'t been paid in three years. Hugh accidentally helps them form a union. The Guildmaster sends fencers.', offer: 's2_union_offer',
  steps: [{ kill: 4, enemy: ['fencer', 'duelist'], region: 'vellenza', anchor: 'npc_2', spawn: [['fencer', 4]], label: 'Protect the strike line (wave 1)' },
    { kill: 4, enemy: ['fencer', 'musketeer', 'volley_captain'], region: 'vellenza', anchor: 'npc_2', spawn: [['fencer', 2], ['musketeer', 1], ['volley_captain', 1]], label: 'Protect the strike line (wave 2)' },
    { talk: 'apprentice_2', say: 's2_union_done', label: 'Celebrate with the apprentices' }],
  reward: { gold: 450, flag: 'a2_union' } });

// --- The Leaning Problem (Architect)
D('s2_dome_offer', 'architect', `
npc: The Dome. One hundred and forty years. It keeps falling in.
hugh(thinking): Have you considered a load-bearing wall?
npc(surprised): A wall... that bears... LOAD? That's radical. Bring timber and keep the whelps off my workers.`);
D('s2_dome_done', 'architect', `npc(happy): It's standing! For the first time in a century! I'm going to cry. Then I'm going to add another dome on top.
hugh(worried): Please consult me first.`);
M({ id: 's2_dome', age: 2, giver: 'architect', requires: 'm2_customs', title: 'The Leaning Problem', desc: 'The Unfinished Dome has been unfinished for 140 years. Haul timber and protect the workers from a gilded whelp nest.', offer: 's2_dome_offer',
  steps: [{ collect: 'timber', n: 10, take: true, label: 'Bring 10 timber to the architect' },
    { kill: 3, enemy: ['gilded_whelp', 'dragon_whelp'], region: 'vellenza', anchor: 'npc_5', spawn: [['gilded_whelp', 3]], label: 'Clear the whelp nest on the scaffolding' },
    { talk: 'architect', say: 's2_dome_done', label: 'Return to the architect' }],
  reward: { gold: 400 }, onDone: () => addHeat(-15, 'civic pride') });

// --- Lessons in Pointiness (Tessera): Measure, the Bind, the Feint, then the Headmistress
D('s2_pointy_offer', 'tessera', `
npc: Three lessons. Measure: hit with the last finger of the blade, not the hilt. The Bind: parry at the last instant and take their blade. The Feint: start, then don't.
npc: Pass all three and you may duel me. Fail and you may sweep the hall.
hugh(happy): I love lessons! Do I get a certificate?
npc(smug): You get to keep your eyebrows.`);
D('s2_pointy_m', 'tessera', `npc: Lesson one: MEASURE. Land five PUNTA! hits, at the very tip. Anyone will do. Preferably someone hostile.`);
D('s2_pointy_b', 'tessera', `npc: Good. Lesson two: the BIND. Block at the very last instant (a perfect parry) three times. Then riposte.`);
D('s2_pointy_f', 'tessera', `npc: Lesson three: the FEINT. With a rapier, press block mid-swing to cancel it and wrong-foot your opponent. Fool three of them.`);
D('s2_pointy_duel', 'tessera', `
npc: You have the rudiments. Now: me. In the ring. I yield at five percent; you yield whenever you like.
hugh(worried): Is there a third lesson I missed about how to win?
npc(smug): There are TWO rapiers in the second half. That's the lesson.`);
D('s2_pointy_done', 'tessera', `
npc(happy): ...Acceptable. Better than acceptable. Take this saber. It's for people who have stopped flailing.
hugh(love): I'll treasure it! And I'll only flail ceremonially.`);
M({ id: 's2_pointy', age: 2, giver: 'tessera', title: 'Lessons in Pointiness', desc: 'The Accademia della Punta teaches Measure, the Bind and the Feint. Then you duel the headmistress.', offer: 's2_pointy_offer',
  steps: [{ flag: 'a2_les_measure', label: 'Lesson 1: land 5 PUNTA! (tip) hits', start: 's2_pointy_m' },
    { flag: 'a2_les_bind', label: 'Lesson 2: 3 perfect binds (block at the last instant)', start: 's2_pointy_b' },
    { flag: 'a2_les_feint', label: 'Lesson 3: wrong-foot 3 enemies with a feint (block mid-swing)', start: 's2_pointy_f' },
    { talk: 'tessera', say: 's2_pointy_duel', label: 'Return to Tessera for your final exam' },
    { flag: 'a2_tessera_done', label: 'Duel the Headmistress', onStart: () => setTimeout(() => tesseraDuel(G.scene), 60) },
    { talk: 'tessera', say: 's2_pointy_done', label: 'Collect your diploma (it\'s a sword)' }],
  reward: { gold: 600, weapon: 'saber', flag: 'a2_academy' } });
const LES = [['a2:tip', 0, 5, 'a2_les_measure', 'PUNTA'], ['a2:bind', 1, 3, 'a2_les_bind', 'BIND'], ['a2:feint', 2, 3, 'a2_les_feint', 'FEINT']];
for (const [ev, step, need, flag, name] of LES) bus.on(ev, (d) => {
  if (stepOf('s2_pointy') !== step) return; const a = A2(); a.academy = a.academy || {}; a.academy[flag] = (a.academy[flag] || 0) + (d?.n || 1);
  const n = Math.min(need, a.academy[flag]); const sc = G.scene; if (sc?.player) sc.floatText(sc.player.x, sc.player.y - 96, `${name} ${n}/${need}`, '#f0a0c0', 14, .9);
  if (n >= need) G.flag(flag, true);
});
function tesseraDuel(scene) {
  if (!scene || scene.kind !== 'world' || !inVellenza(scene) || duelActive(scene)) return;
  const a = scene.anchors.outlet || scene.player; const pt = scene.map.randomFloor(RNG(), { x: a.x + 140, y: a.y - 120 }, 80);
  startDuel(scene, { id: 'academy_headmistress', name: 'Signora Tessera Lamafina', x: pt.x, y: pt.y,
    onWin: () => G.flag('a2_tessera_done', true), onLose: () => { scene.floatText(scene.player.x, scene.player.y - 90, 'Tessera: Again. Talk to me when ready.', PAPER, 14, 2); } });
}

// ================================================================== WATCHDOGS (duels that need restarting after a loss/reload)
let wdT = 0;
R.systems.push({ id: 'a2_story_wd', update(dt, scene) {
  if (!isA2() || !inVellenza(scene) || duelActive(scene)) return; wdT -= dt; if (wdT > 0) return; wdT = 1;
  const p = scene.player; if (!p) return;
  const near = (anchor, r = 260) => { const a = scene.anchors[anchor]; return a && dist(a.x, a.y, p.x, p.y) < r; };
  if (stepOf('m2_masque') === 2 && !G.flag('a2_brisa_done') && near('npc_1', 320)) { scene.floatText(p.x, p.y - 90, 'Brisa: We are not finished, Sir Hugh.', '#7ad0ff', 15, 2); brisaDuel(scene); }
  if (stepOf('s2_pointy') === 4 && !G.flag('a2_tessera_done') && near('outlet', 360) && !scene._a2tessT) { scene._a2tessT = 1; tesseraDuel(scene); setTimeout(() => { scene._a2tessT = 0; }, 8000); }
} });

// wet powder after a canal dunking: blocks the off-hand pistol
R.systems.push({ id: 'a2_wet', update(dt, scene) { const p = scene.player; if (p && p._wetT > 0) p._wetT -= dt; } });

// save migration: players who already started the shipped chain skip the new arrival mission
R.migrations.push(s => {
  const ms = s.missions || {};
  if (['m2_patron', 'm2_lucia', 'm2_powder', 'm2_volo'].some(id => ms[id]) && !ms.m2_customs) ms.m2_customs = { status: 'done', step: 0, n: 0, t: 0 };
  // finished Volo under the old chain: story flag already set by the old reward; nothing else to do
});
