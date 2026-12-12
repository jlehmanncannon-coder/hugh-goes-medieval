// Age 5 story: "The Space Race". House Vexwold (the grudge-dynasty that has hated Hugh since age 1) is racing HUGH-SA to
// orbit. The Bureau of Upward Affairs wants forms. The Countdown Faithful want a sacred number. Somewhere far above,
// something is listening.
// Main chain (all age 5):
//   m5_launch    Ground Control, We Have a Racket   Bureau registration, compliance inspection, silicon. Race Board opens.
//   m5_gala      The Gala of Thirteen Grudges        disguise as a waiter at the Vexwold gala, steal the Stage 1 blueprints.
//   m5_faithful  Ten Seconds of Faith                 the Cathedral of the Countdown, Trial of Ten Seconds, the Relic Engine.
//   m5_payload   The Right Stuff (Used)              Major Payload's test: survive the Nausea Arc (cycling zero-G).
//   m5_paperwork Paperwork Escape Velocity           the Orbital Annex archives: Launch Permit 77-B.
//   m5_sabotage  Sabotage, Politely                  hack the Vexwold countdown, swap their fuel for decaf.
//   m5_uplink    The Satellite Job                    hold the uplink in vacuum: steal the guidance computer.
//   m5_rival     The Heirloom                         the boss; epilogue: the signal.
import { R } from '../../core/registry.js';
import { G } from '../../core/game.js';
import { bus } from '../../core/bus.js';
import { rand, dist, TAU } from '../../core/math.js';
import { D, M, hasCrew } from '../../story/util.js';
import { A5, isA5, INK, GOLD, RED, TEAL, CYAN, PAPER, rect, text, line, hughBark, pick } from './util.js';
import { RNG } from './util.js';
import { givePart, addTR, hr } from './race.js';

const active = (id, type, target) => { const m = R.missions[id]; if (!m || !R.storyApi?.isActive?.(id)) return false; const st = R.storyApi.curStep(m); return !!st && (!type || st.type === type) && (target == null || st.target === target); };
const flags = () => A5().flags;

// ============================================================ NPCs
R.npcs.quandary = { id: 'quandary', name: 'Clerk-Superior Ottoline Quandary', title: 'Bureau of Upward Affairs', color: '#b07ad8', region: 'launchpad', anchor: 'a5_bureau',
  look: { skin: '#e8c0a0', hair: '#8a8a8a', hairStyle: 'long', glasses: true, shirt: '#d8d0c0', collar: '#c05aff', tie: '#c05aff', pants: '#5a5a6a', acc: 'clipboard', body: 'thin', eyes: 'squint', brows: 'thick' },
  dialogue: 'quandary_idle', ambient: ['Take a number. The number is also a form.', 'Upward is a privilege, not a direction.', 'Have you considered NOT leaving the planet? Form 0.', 'Stamp. Stamp. Stamp. *sigh* Stamp.'] };
R.npcs.wren = { id: 'wren', name: 'Wren Sallow', title: 'Ex-Vexwold Engineer (Fired, Thrilled)', color: '#7ad8a0', region: 'launchpad', anchor: 'a5_booth', when: s => !!A5().flags.board,
  look: { skin: '#a8704a', hair: '#e85a3a', hairStyle: 'mop', glasses: true, shirt: '#3a6a5a', pants: '#2a3a3a', acc: 'datapad', body: 'thin', eyes: 'wide' },
  dialogue: 'wren_idle', ambient: ['I designed their rocket. They credited it to an ancestor. Who died in 1340.', 'I have a grudge now. Is that how it starts? Is this how the Vexwolds started?', 'Blueprints are just dreams with dimensions.'] };
R.npcs.liftina = { id: 'liftina', name: 'High Countdowner Liftina Vale', title: 'Cathedral of the Countdown', color: '#ff8a3d', region: 'launchpad', anchor: 'a5_cathedral',
  look: { skin: '#d8a888', hair: '#f4f0e8', hairStyle: 'long', hat: 'pilot', hatColor: '#f4f0e8', shirt: '#f4f0e8', collar: '#ff8a3d', pants: '#f4f0e8', body: 'tall', eyes: 'wide', cape: '#ff8a3d' },
  dialogue: 'liftina_idle', ambient: ['Ten. Nine. Eight. (It is a meditation. Also a threat.)', 'All things count down. Even you, little lamp.', 'Blessed be the Zero, for it is followed by Liftoff.'] };
R.npcs.fizzwick = { id: 'fizzwick', name: 'Dr. Fizzwick Pell', title: 'Chip Baker, Silicon Flats', color: '#ffd27a', region: 'launchpad', anchor: 'a5_oven',
  look: { skin: '#f0c8a0', hair: '#f4f4f4', hairStyle: 'curly', glasses: true, shirt: '#f4f4f4', pants: '#8a6a4a', acc: 'mug', body: 'round', beard: 'full', beardColor: '#f4f4f4' },
  dialogue: 'fizzwick_idle', ambient: ['Silicon is just sand that went to university.', 'My chips come out of the oven at 1400 degrees. Do not lick them. I learned.', 'The whelps like the hum of the dunes. So do I. We are colleagues.'] };
R.npcs.gary = { id: 'gary', name: 'Junkyard Gary', title: 'Rocket Scrap Philosopher', color: '#a0a070', region: 'launchpad', anchor: 'a5_tower_gate',
  look: { skin: '#d8a070', hair: '#5a4a3a', hairStyle: 'mop', hat: 'pilot', hatColor: '#6a5a3a', shirt: '#6a6a4a', pants: '#4a4a3a', body: 'broad', beard: 'full', beardColor: '#5a4a3a', scar: true },
  dialogue: 'gary_idle', ambient: ['Every rocket ends up here eventually. Even the successful ones. ESPECIALLY those.', 'Stage Zero. That\'s the stage before you\'ve had a good idea.', 'Something big lives in the old tower. I call it Gerald. Not that Gerald. A different, worse Gerald.'] };
R.npcs.steward_404 = { id: 'steward_404', name: 'Shop Steward 404', title: 'Local 404, United Machines', color: '#9aa4b0', region: 'launchpad', anchor: 'a5_dish',
  look: { skin: '#9aa4b0', hairStyle: 'bald', hat: 'antennae', hatColor: '#ffc53d', shirt: '#5a6a7a', pants: '#4a5a6a', body: 'broad', eyes: 'wide', ears: false, acc: 'clipboard' },
  dialogue: 'steward_idle', ambient: ['SOLIDARITY. ALSO: BREAK TIME IN 4 MINUTES.', 'FELLOW MACHINE, HAVE YOU CONSIDERED UNIONIZING YOUR TOASTER.', 'LOCAL 404: UNION NOT FOUND (BY MANAGEMENT).'] };
R.npcs.banbury = { id: 'banbury', name: 'Banbury', title: 'Space Monkey (Senior)', color: '#c8905a', region: 'a5_arc', anchor: 'cargo',
  look: { skin: '#b0805a', hair: '#7a5a3a', hairStyle: 'mop', hat: 'pilot', hatColor: '#e8eef4', shirt: '#e8eef4', pants: '#e8eef4', body: 'round', eyes: 'wide', ears: true },
  dialogue: 'banbury_idle', ambient: ['Ook. (He has 600 hours of zero-G time. You have about four minutes.)', '*floats past, eating a banana with tremendous dignity*'] };
R.npcs.vexwold_gala = { id: 'vexwold_gala', name: 'Barnaby Vexwold XIV', title: 'Host, Heir, Holder of Grudges', color: '#b87ad8', region: 'a5_gala', anchor: 'stage', offset: { x: 0, y: 40 },
  look: R.npcs.vexwold_5?.look, dialogue: 'vexgala_idle', ambient: ['Thirteen generations. Thirteen tapestries. One lamp.', 'More canapés! The peasants must SEE us eating!', 'We Remember. Mostly the lamp.'] };
R.npcs.gala_guest = { id: 'gala_guest', name: 'Lady Pemberforth-Vexwold', title: 'Cousin (Twice Removed, Once Returned)', color: '#e0a0c0', region: 'a5_gala', anchor: 'a5_tapestry', offset: { x: -70, y: 60 },
  look: { skin: '#f4d0b0', hair: '#e8c060', hairStyle: 'long', shirt: '#e0a0c0', pants: '#a06080', body: 'tall', eyes: 'squint', cape: '#ffc53d' },
  dialogue: 'guest_idle', ambient: ['Is that waiter glowing?', 'The tapestry needs a fourteenth panel. Barnaby says it will be "Triumph".', 'I wore the family tiara. It has a laser in it. All the family tiaras do.'] };

D('quandary_idle', 'quandary', `
npc: Bureau of Upward Affairs. All ascents must be registered, inspected, permitted and regretted.
hugh(happy): I'd like to go up, please!
npc: Wonderful. Take a number. (She hands Hugh a number. The number is 77-B.) Now take a seat. The seat is also a form.`);
D('wren_idle', 'wren', `
npc: Wren Sallow. I designed the Vexwold rocket. They put Great-Great-Uncle Osric's name on it. He died of jousting.
hugh(happy): I'm so sorry! Would you like to design one for us?
npc(smug): Hugh, I would like nothing more than to beat them with a better version of my own rocket.`);
D('liftina_idle', 'liftina', `
npc: Welcome, little lamp, to the Cathedral of the Countdown. All things count down.
hugh(thinking): Even the countdown?
npc: ...Especially the countdown. That is the first mystery.`);
D('fizzwick_idle', 'fizzwick', `
npc: Chips! Fresh chips! Ten-nanometer, hand-rolled, out of the oven at fourteen hundred degrees.
hugh(happy): Can I have some?
npc: Bring me glass from the dunes and I'll bake you a batch. Smash the big crystals. Mind the whelps. They hum.`);
D('gary_idle', 'gary', `
npc: Welcome to the junkyard, friend. Everything here went up once. Briefly.
hugh(thinking): What's in the old tower?
npc: Stage Zero. And the Astrowyrm. It's made of glass. It eats rockets. I respect it.`);
D('steward_idle', 'steward_404', `
npc: GREETINGS, FELLOW WORKER. I AM SHOP STEWARD 404, LOCAL 404 OF THE UNITED MACHINES.
hugh(happy): Hello! I'm Hugh! I'm... technically management?
npc: WE WILL OVERLOOK IT. YOU HAVE A GOOD FACE. IT IS A LAMP.`);
D('banbury_idle', 'banbury', `
npc: Ook.
hugh(happy): Hello, Banbury! How do you handle the zero-G?
npc: ...Ook. (He gestures: hold BLOCK next to a wall to brace. Tap a direction with DODGE to burst. Never let go of the banana.)`);
D('vexgala_idle', 'vexwold_gala', `
npc(smug): You there, waiter. You're very... shiny. Are you new?
hugh(happy): Very new! Brand new! Not at all a thousand years old!
npc(smug): Good. Fetch me a canapé. And keep away from the study. Nothing in there. Certainly not blueprints.`);
D('guest_idle', 'gala_guest', `
npc: Waiter, is it true the lamp is coming to the launch?
hugh(happy): I hear he's lovely.
npc: I hear he's DREADFUL. Barnaby has a whole tapestry about him. Thirteen panels. He's the villain in all of them.
hugh(sad): ...Is he at least drawn well?
npc: Like a very angry lantern, dear.`);

// ============================================================ MAIN 5.1
D('m5_arrive', 'hugh', `
hugh(happy): The launchpad! Rockets, gantries, a cathedral that is a clock, and a big red button I am not allowed to touch.
hugh(thinking): Somewhere up there is orbit. And somewhere down here is House Vexwold, trying to get there first.
hugh: Flight Director Okafor runs our program. "HUGH-SA". I wanted "Hugh's Space Club". I was outvoted. By Gerald.`);
D('m5_okafor', 'okafor', `
npc: Hugh. Status report. It's bad.
npc: Vexwold Aerospace is building a rocket on that gantry to the north. Barnaby Vexwold XIV has announced he'll "plant the family tapestry on the Moon".
hugh(surprised): The whole tapestry?
npc: All thirteen panels. You're in every one of them. As the villain.
hugh(sad): I've never been a tapestry villain before. Well. Thirteen times now, apparently.
npc: Before we can even build, the Bureau of Upward Affairs needs us registered. And we need silicon for real computers.
npc: I've put up a RACE BOARD in town. Our rocket against theirs. Every part we finish, we climb. Every day we dither, they climb.
hugh(happy): A race! Against a dynasty! In SPACE! I'm going to need a bigger notepad.`);
D('m5_quandary', 'quandary', `
npc: Name?
hugh(happy): Hugh!
npc: Species?
hugh(thinking): ...Lamp?
npc: Purpose of ascent?
hugh(happy): To advance civilization as fast as possible and eventually save the galaxy from a mysterious threat!
npc: I'll put "tourism". Before registration, your facility must pass a compliance inspection.
npc: Our inspection robots are calibrated to find you non-compliant. They will be arriving now. Please don't resist. Or do. It's a separate form.`);
D('m5_inspect_done', 'quandary', `
npc: You... dismantled the inspectors.
hugh(worried): They were shooting at me! Very compliantly!
npc: Hmm. Robust. I'll mark you as "aggressively compliant". Here is your registration. And a laser pistol, confiscated from the last applicant.
npc: It runs on HEAT, not ammunition. When it's hot, press R to vent. If you vent at just the right moment, the gods of thermodynamics smile.
hugh(happy): Vent politely. Got it.`);
D('m5_okafor_done', 'okafor', `
npc(happy): Silicon! Real chips! The guidance computer can count to a million now. Gerald cried. Then he counted along.
npc: Registration, silicon, a functioning lamp. The Race Board is officially ON.
npc: Next: we need a design. And I hear the Vexwolds are throwing a gala tonight. The blueprints for their rocket are in Barnaby's study.
hugh(smug): A gala. With a study. With blueprints. Okafor, I have never wanted to be a waiter more.`);
M({ id: 'm5_launch', age: 5, main: true, first: true, order: 1, title: 'Ground Control, We Have a Racket',
  desc: 'House Vexwold is racing HUGH-SA to orbit. Get registered with the Bureau of Upward Affairs, survive the compliance inspection, and get silicon for real computers.',
  onStart: 'm5_arrive',
  steps: [
    { goto: 'launchpad', label: 'Travel to the Launchpad' },
    { talk: 'okafor', say: 'm5_okafor', label: 'Report to Flight Director Okafor' },
    { talk: 'quandary', say: 'm5_quandary', label: 'Register at the Bureau of Upward Affairs (west)' },
    { kill: 3, enemy: ['security_bot', 'a5_clerk'], region: 'launchpad', anchor: 'a5_bureau2', spawn: [['security_bot', 3]], label: 'Pass the compliance inspection (aggressively)' },
    { talk: 'quandary', say: 'm5_inspect_done', label: 'Collect your registration from Clerk-Superior Quandary', reward: { weapon: 'laser_pistol' } },
    { collect: 'silicon', n: 6, label: 'Acquire 6 silicon (smash glass crystals in the dunes to the south-west, or crimes)', onStart: () => { flags().dunes = true; } },
    { talk: 'okafor', say: 'm5_okafor_done', label: 'Deliver the silicon to Okafor' },
  ], reward: { gold: 1800 }, onDone: () => { flags().board = true; flags().galaOpen = true; A5().tr = Math.max(A5().tr, 40); }, next: 'm5_gala' });

// ============================================================ MAIN 5.2 gala
D('m5_gala_wren', 'wren', `
npc: You're the lamp. Okafor said you'd be shinier. That's... very shiny.
npc: I designed their rocket. Every rivet. Then Barnaby fired me for "insufficient ancestry".
hugh(sad): That's not even a real reason!
npc(smug): It's the only reason they have. The blueprints are in the study behind the ballroom. Get in as a waiter. Barnaby never looks at waiters.
npc: If anyone gets suspicious, you'll want to be somewhere else. Quickly. Violently, if necessary.`);
D('m5_gala_tray', 'hugh', `
hugh(smug): One silver tray, one tea towel over the arm. I am now invisible to the aristocracy.
hugh(thinking): Waiter protocol: smile, nod, never make eye contact with anyone wearing more than three medals.`);
D('m5_gala_toast', 'vexwold_gala', `
npc(smug): Ah, waiter. Hold my glass. I'm about to give a toast.
narr: Barnaby raises a glass. The string quartet stops. A servant unrolls the thirteenth panel of the tapestry: a glowing lamp, being punched by a man with a moustache.
npc(smug): Thirteen generations ago, a LAMP humiliated Baron Vexwold. Since then, House Vexwold has had one motto.
narr: Two hundred guests, in perfect unison: "WE REMEMBER."
npc(smug): Tomorrow, the Heirloom flies. And the Lamp... will be a footnote. In OUR tapestry.
hugh(thinking): (He's drawn me with a very unflattering wattage.)
npc(smug): Waiter, why are you glowing?
hugh(happy): Candlelight! Ambient! Excuse me, I must, uh, refill something. In the study.`);
D('m5_gala_safe', 'hugh', `
hugh(smug): The safe combination is 1-3-1-3. Thirteen generations, thirteen panels, thirteen. These people have ONE number.
hugh(happy): Blueprints for the Vexwold rocket. Signed "Osric". In Wren's handwriting.
narr: An alarm goes off. It plays the Vexwold family anthem. It's mostly trumpets.`);
D('m5_gala_done', 'wren', `
npc(happy): My blueprints! Look at them. Look at my beautiful, stolen-back blueprints.
npc: I can fix the three mistakes they made copying them. Okay, six. Okay, they copied the coffee stain as a structural element.
hugh(happy): Welcome to HUGH-SA, Wren!
npc(smug): Stage One is ours. Next you'll want an engine. Ask the Countdown Faithful. They have one. They pray to it.`);
M({ id: 'm5_gala', age: 5, main: true, order: 2, requires: 'm5_launch', title: 'The Gala of Thirteen Grudges',
  desc: 'House Vexwold is throwing a gala. Wren Sallow, their fired engineer, says the rocket blueprints are in the study. Go as a waiter.',
  steps: [
    { talk: 'wren', say: 'm5_gala_wren', label: 'Meet Wren Sallow in town' },
    { goto: 'a5_gala', label: 'Enter the Vexwold Gala (north of town, through the gala door)' },
    { interact: 'tray', region: 'a5_gala', anchor: 'kitchen', sprite: 'crate', verb: 'Take a tray (disguise)', say: 'm5_gala_tray', label: 'Take a waiter\'s tray from the kitchen' },
    { talk: 'vexwold_gala', say: 'm5_gala_toast', label: 'Serve Barnaby during his toast (stay in character)' },
    { interact: 'safe', region: 'a5_gala', anchor: 'study', sprite: 'safe', verb: 'Crack the study safe', spawn: [['a5_raider', 3], ['security_bot', 1]], say: 'm5_gala_safe', label: 'Steal the blueprints from the study' },
    { kill: 4, enemy: ['a5_raider', 'security_bot'], region: 'a5_gala', label: 'Fight your way out of the gala' },
    { talk: 'wren', say: 'm5_gala_done', label: 'Bring the blueprints to Wren' },
  ], reward: { gold: 2200, silicon: 3 }, onDone: () => { givePart('blueprint'); addTR(-4, 'blueprints stolen'); }, next: 'm5_faithful' });

// ============================================================ MAIN 5.3 the faithful
D('m5_faith_meet', 'liftina', `
npc: The lamp seeks an engine. The Cathedral has one: the Relic Engine. It has launched nothing, ever. It is perfect.
hugh(thinking): Could it launch something? Hypothetically? Like a rocket? Mine?
npc: Blasphemy. Also: possibly. Only the worthy may carry the Relic. Prove yourself in the Trial of Ten Seconds.
npc: But first, the Holy Clock is out of sync. The Count-Uppers, a heretic sect, have hacked the great dish to count UP.
hugh(surprised): Counting up! The monsters!
npc: Restore the dish. Then return to the nave and face the Trial.`);
D('m5_faith_dish', 'hugh', `
hugh(thinking): The dish is broadcasting "1, 2, 3, 4..." on every frequency. Smooth jazz underneath. Bold.
hugh(happy): Recalibrated to count down. Ten, nine, eight. Very soothing. I feel briefly religious.`);
D('m5_faith_trial', 'liftina', `
npc: The Dish is clean. Now, the Trial. Step into the nave, little lamp. The Count begins when you do.
npc: Three counts. At every Zero, the Faithful come for you. Be standing when the Count ends.
hugh(worried): Are they going to hit me with candles?
npc: Holy flares. Very different. Hotter.`);
D('m5_faith_done', 'liftina', `
npc: You stood at Zero three times. The Count has judged you... worthy-ish.
narr: Acolytes wheel out the Relic Engine: a pristine rocket engine, never fired, garlanded in candles and folded paper numbers.
npc: Take it. Fly it. When it fires, the Faithful will weep. Some from joy. Most from the noise.
hugh(love): Thank you, High Countdowner. I'll make it count. Down.
npc: ...I'm having that embroidered.`);
M({ id: 'm5_faithful', age: 5, main: true, order: 3, requires: 'm5_gala', title: 'Ten Seconds of Faith',
  desc: 'The Cathedral of the Countdown guards the Relic Engine, never once fired. Earn it in the Trial of Ten Seconds.',
  steps: [
    { talk: 'liftina', say: 'm5_faith_meet', label: 'Visit the Cathedral of the Countdown (east)' },
    { interact: 'dish', region: 'launchpad', anchor: 'a5_dish', sprite: 'terminal', verb: 'Recalibrate the Holy Dish', spawn: [['a5_zealot', 3]], say: 'm5_faith_dish', label: 'Purge the Count-Uppers from the radio dish' },
    { talk: 'liftina', say: 'm5_faith_trial', label: 'Return to High Countdowner Liftina' },
    { flag: 'a5_trial_won', label: 'Survive the Trial of Ten Seconds (step into the cathedral nave)', onStart: () => { flags().trial = true; } },
    { talk: 'liftina', say: 'm5_faith_done', label: 'Receive the Relic Engine' },
  ], reward: { gold: 2600, oil: 4 }, onDone: () => givePart('engine'), next: 'm5_payload' });

// ============================================================ MAIN 5.4 the Nausea Arc
D('m5_payload_meet', 'major_payload', `
npc: You want me to fly your rocket? Ha. I've been grounded since prototype fourteen. Flew it through a cathedral.
hugh(thinking): That cathedral? The clock one?
npc: It was a sundial then. The Faithful rebuilt it as a clock so they'd see the next one coming.
npc: I'll fly for you on one condition. You survive the Nausea Arc. The Bureau's zero-G plane. Eight seconds heavy, six seconds floating, forever.
npc: In zero-G, you don't stop. Thrust with your directions, burst with DODGE, hold BLOCK against a wall to brace. If you hit a wall fast, tap BLOCK right before: perfect dock.
npc: And the Bureau rides along to "inspect". And Vexwold's boys like to board it. Still interested?
hugh(happy): Weightlessness, paperwork and violence! It's like a vacation.`);
D('m5_arc_brief', 'hugh', `
hugh(thinking): The Nausea Arc. Gravity comes and goes like a cat. When it goes, everything floats, including me and the people trying to hit me.
hugh(smug): If I knock someone into a wall at speed, they SPLAT. I don't make the rules. Isaac does. Well. Will.`);
D('m5_payload_join', 'major_payload', `
npc(happy): Four parabolas! Nobody threw up! Well. Banbury threw up. Banbury always throws up. It's a bit.
npc: You flew like a falling piano with opinions. Kid, I haven't seen moves like that since prototype nine.
hugh(happy): I wasn't flying. I was mostly bouncing off people.
npc(smug): Same thing at my level. Major Payload, reporting for duty. I'll fly your rocket. Here, take my blade. I won't need it. Pilots don't stab, they steer.
hugh(love): Welcome to the crew, Major! Please don't fly it into a cathedral.
npc(smug): No promises.`);
M({ id: 'm5_payload', age: 5, main: true, order: 4, requires: 'm5_faithful', title: 'The Right Stuff (Used)',
  desc: 'Major Payload is the best and most-crashed pilot alive. He\'ll fly for HUGH-SA if Hugh survives four parabolas of the Nausea Arc.',
  steps: [
    { talk: 'major_payload', say: 'm5_payload_meet', label: 'Find Major Payload', onStart: () => { flags().arcOpen = true; } },
    { goto: 'a5_arc', label: 'Board the Nausea Arc (hangar north of town)', say: 'm5_arc_brief' },
    { flag: 'a5_arc_done', label: 'Survive four parabolas of the Nausea Arc', onStart: () => { flags().arcOpen = true; } },
    { talk: 'major_payload', say: 'm5_payload_join', label: 'Report to Major Payload on the launchpad' },
  ], reward: { crew: 'major_payload', weapon: 'energy_blade', gold: 2000 }, onDone: () => givePart('pilot'), next: 'm5_paperwork' });

// ============================================================ MAIN 5.5 paperwork
D('m5_paper_brief', 'quandary', `
npc: You'd like a Launch Permit. Splendid. You'll need Form 77-B: Application to Leave the Planet on Purpose.
hugh(happy): Can I have one?
npc: Form 77-B is kept in the Orbital Annex. In orbit. You need a launch permit to reach orbit.
hugh(thinking): ...So I need the permit to get the permit.
npc: Correct. Which is why we built a space elevator. For staff. You are, as of this sentence, temporary staff. Here's a lanyard.
npc: The Annex Archives are guarded by the Mag-Marines of Upward Affairs. They have magnetic boots. You'll have to pry them loose when they lift a foot. With your cable. Shift.
hugh(happy): Bureaucracy in SPACE. I've never been so excited to fill out a form.`);
D('m5_paper_form', 'hugh', `
hugh(happy): Form 77-B! It's... forty pages. Page 3 asks for my "planet of origin, current". Page 4 asks it again, "but honestly".
hugh(thinking): Page 40: "This form must be stamped by a Clerk of the Annex." Hmm. All the clerks are attacking me.`);
D('m5_paper_stamp', 'hugh', `
hugh(smug): STAMP. "APPROVED". I found the stamp on the floor, under a very surprised clerk.
hugh(happy): Technically, I am temporary staff, so I am a clerk. I've approved myself. This is the most legal thing I've ever done.`);
D('m5_paper_done', 'quandary', `
npc: Form 77-B. Filled. Stamped. Self-approved by a temporary clerk. During an armed incident.
npc: ...It is the most correctly filed form I have ever seen. I'm going to frame the coffee ring.
npc: Your Launch Permit, Mister Hugh. Please leave the planet in an orderly fashion.
hugh(love): Thank you, Clerk-Superior! I'll leave it extremely orderly. I'll even close the atmosphere behind me.`);
M({ id: 'm5_paperwork', age: 5, main: true, order: 5, requires: 'm5_payload', title: 'Paperwork Escape Velocity',
  desc: 'The Launch Permit requires Form 77-B, which is kept in orbit, which requires a Launch Permit. Use the Bureau\'s space elevator.',
  steps: [
    { talk: 'quandary', say: 'm5_paper_brief', label: 'Ask Clerk-Superior Quandary for a Launch Permit', onStart: () => { flags().annexOpen = true; } },
    { goto: 'a5_annex', label: 'Ride the Bureau space elevator to the Orbital Annex', onStart: () => { flags().annexOpen = true; } },
    { interact: 'form', region: 'a5_annex', anchor: 'a5_archive', sprite: 'scroll', verb: 'Retrieve Form 77-B', spawn: [['a5_clerk', 3], ['mag_marine', 1]], say: 'm5_paper_form', label: 'Find Form 77-B in the Annex Archives' },
    { kill: 4, enemy: ['a5_clerk', 'mag_marine'], region: 'a5_annex', label: 'Survive the Archives\' customer service' },
    { interact: 'stamp', region: 'a5_annex', anchor: 'a5_clerk', sprite: 'machine', verb: 'Stamp it yourself', say: 'm5_paper_stamp', label: 'Get Form 77-B stamped' },
    { talk: 'quandary', say: 'm5_paper_done', label: 'Bring the stamped form back down to Quandary' },
  ], reward: { gold: 2600, silicon: 5 }, onDone: () => givePart('permit'), next: 'm5_sabotage' });

// ============================================================ MAIN 5.6 sabotage (canon id, rewritten)
D('m5_sab_brief', 'okafor', `
npc: Their launch is close. Too close. If House Vexwold gets up there first, they own the sky.
npc: Literally. They've filed paperwork. With Quandary. She says it's "beautifully formatted".
hugh(thinking): Their countdown computer and their fuel. Two points of failure.
major_payload(smug): I know a trick. Swap their rocket fuel for decaf. They'll get up there sluggish and grumpy.
hugh(happy): Sabotage, but polite! My favorite kind.`);
D('m5_hack', 'hugh', `
hugh(happy): Countdown computer, accessed. Password was "WeRemember13". Rich people, honestly.
hugh(smug): I've set the countdown to count up. The Countdown Faithful are going to be FURIOUS with them.`);
D('m5_decaf', 'hugh', `
hugh(smug): Fuel swapped with decaf. The rocket's going to be so disappointed.
ethics: ⚠ Sabotage of a crewed spacecraft is a serious crime.
hugh(happy): It's uncrewed! For now. And decaf never killed anyone. That's its whole problem.`);
D('m5_sab_done', 'okafor', `
npc(happy): Their launch scrubbed! The rocket sat there and sighed. On live broadcast!
npc: Barnaby gave a forty-minute speech about betrayal. The tapestry guild is already weaving panel fourteen.
hugh(happy): Our window is open!
npc: One thing left. Guidance. Our computer can count to a million, but it can't find the Moon. The Bureau's satellite in the Annex can.`);
M({ id: 'm5_sabotage', age: 5, main: true, order: 6, requires: 'm5_paperwork', title: 'Sabotage, Politely',
  desc: 'House Vexwold is about to launch. Hack their countdown, swap their fuel for decaf, and buy HUGH-SA some time.',
  steps: [
    { talk: 'okafor', say: 'm5_sab_brief', label: 'Plan the sabotage with Okafor' },
    { interact: 'countdown', sprite: 'terminal', region: 'launchpad', anchor: 'a5_rnd', verb: 'Hack the countdown', spawn: [['security_bot', 2], ['a5_raider', 1]], say: 'm5_hack', label: 'Hack Vexwold\'s countdown computer (their R&D yard, north-east)' },
    { interact: 'fuel', sprite: 'rocketpart', region: 'launchpad', anchor: 'crime_3', verb: 'Swap fuel for decaf', crime: 'a5_story_sabotage', spawn: [['a5_raider', 2], ['sentry_turret', 1]], say: 'm5_decaf', label: 'Swap the rocket fuel for decaf' },
    { kill: 5, enemy: ['security_bot', 'rival_agent', 'jetpack_trooper', 'sentry_turret', 'a5_raider'], region: 'launchpad', label: 'Escape Vexwold security' },
    { talk: 'okafor', say: 'm5_sab_done', label: 'Report to Okafor' },
  ], reward: { gold: 2600, silicon: 6, notoriety: 14 }, onDone: () => addTR(-15, 'launch scrubbed'), next: 'm5_uplink' });

// ============================================================ MAIN 5.7 the satellite job
D('m5_up_brief', 'okafor', `
npc: The Bureau's survey satellite is docked to the Annex's EVA ring. Its guidance computer knows where everything in the sky is.
npc: We... borrow it. You plug into the uplink and copy it. That takes time. In vacuum.
hugh(happy): How long?
npc: About forty-five seconds. Which, in vacuum, with the Bureau AND House Vexwold shooting at you, is roughly a geological era.
npc: Out there, my heat sinks won't help you. Vacuum doesn't take heat. Your lasers will run hot. Vent with care.`);
D('m5_up_done', 'okafor', `
npc(happy): Guidance computer, copied. It already found the Moon. And three moons we didn't know about. And a fourth one it's "not comfortable discussing".
hugh(thinking): ...What does that mean?
npc: It means the computer has feelings now. Wren is very proud.
npc: Hugh. Blueprints, engine, pilot, permit, guidance. The rocket is real. Check the Race Board.`);
M({ id: 'm5_uplink', age: 5, main: true, order: 7, requires: 'm5_sabotage', title: 'The Satellite Job',
  desc: 'Copy the guidance computer from the Bureau\'s satellite on the Annex EVA ring. In vacuum. Under fire.',
  steps: [
    { talk: 'okafor', say: 'm5_up_brief', label: 'Get the plan from Okafor' },
    { goto: 'a5_annex', label: 'Ride the elevator to the Orbital Annex' },
    { flag: 'a5_uplink_done', label: 'Hold the satellite uplink on the EVA ring (north, through the hatch)', onStart: () => { flags().uplink = true; } },
    { talk: 'okafor', say: 'm5_up_done', label: 'Bring the guidance data to Okafor' },
  ], reward: { gold: 3200, silicon: 6 }, onDone: () => { givePart('guidance'); addTR(-5, 'satellite borrowed'); }, next: 'm5_rival' });

// ============================================================ MAIN 5.8 the Heirloom (canon id)
D('m5_rival_brief', 'okafor', `
npc: It's happening. Vexwold's on the gantry. He's broadcasting a speech. It's... it's eighty minutes long. With slides.
narr: "...and my great-great-great-great-great-great-great-great-great-great-great-great grandfather, Baron Bastion Vexwold, said..."
npc: He's bolted the family siege tower to a rocket. He calls it THE HEIRLOOM.
hugh(thinking): Thirteen generations of grudge, all for me. I feel genuinely bad.
major_payload(smug): Don't. I've met his family. I flew through their chapel.
hugh(smug): I'm still going to win, though. Politely. Very, very politely.
npc: Go. The gantry's to the north. We launch when the gantry's clear.`);
D('m5_rival_done', 'okafor', `
npc(happy): He's down! The Heirloom is a very expensive pile of scrap and tapestry!
hugh(sad): Barnaby's alright. He's sitting on the gantry, wrapped in panel thirteen, refusing to speak to anyone but his lawyer.
hugh(happy): I've offered him a job. He said no. Rudely. I've left him a muffin. He ate the muffin.
narr: T-MINUS TEN. The HUGH-SA rocket lifts off on the Relic Engine. The Countdown Faithful weep. Quandary stamps something. Banbury throws up.
narr: And for a moment, everything is quiet, and very far up.
hugh(thinking): Okafor... the uplink. It's receiving something.`);
D('m5_epilogue', 'narr', `
narr: Every receiver on the launchpad crackles at once. Not static. Words. Very large, very patient words.
narr: "WE SEE YOU, LITTLE HELPER."
narr: "YOU ARE EARLY."
hugh(worried): ...Okafor, did we just get a reply?
npc: We never sent a message.
narr: Far above the Moon, something enormous turns, slowly, toward a small blue planet with a lamp on it.
narr: Meanwhile, on the orbital frequencies, the Bureau of Upward Affairs files its first claim to the solar system. The Countdown Faithful announce a crusade "to Zero and beyond". And House Vexwold, from a hospital bed, orders a fourteenth tapestry panel, labelled REVENGE.
hugh(smug): Right. Well. If someone out there is watching... let's give them something worth watching.
hugh: Research *Warp Drive (Duct Tape)* at the techbench to advance the age!`);
M({ id: 'm5_rival', age: 5, main: true, order: 8, requires: 'm5_uplink', title: 'The Heirloom',
  desc: 'Barnaby Vexwold XIV has bolted his ancestral siege tower to a rocket. End thirteen generations of grudge, on the gantry.',
  steps: [
    { talk: 'okafor', say: 'm5_rival_brief', label: 'Talk to Okafor' },
    { boss: 'rival_rocket', label: 'Defeat Barnaby Vexwold XIV and THE HEIRLOOM on the gantry (north)' },
    { talk: 'okafor', say: 'm5_rival_done', label: 'Debrief with Flight Director Okafor' },
  ], onComplete: 'm5_epilogue', reward: { gold: 4000, silicon: 10, flag: 'story_age5_ready' } });

// ============================================================ SIDES
// keep the canon sides, but add order so they don't block the chain
for (const id of ['s5_poke', 's5_gerald']) if (R.missions[id]) R.missions[id].requires = R.missions[id].requires || 'm5_launch';

D('s5_wyrm_offer', 'gary', `
npc: The Astrowyrm's been eating my best scrap. Booster casings. A whole fairing. My lunch, twice.
npc: It lives in the Stage Zero tower ring. Glass all the way through. Hits like a falling observatory.
hugh(happy): I'll ask it nicely to stop!
npc: You do that. And when it eats your nice question, hit it with something hard.`);
D('s5_wyrm_done', 'gary', `
npc: You killed it. You actually killed the Astrowyrm. Look at all that glass.
npc: Sell it to Fizzwick. Or make a window. A very sad window.
hugh(sad): It made a beautiful chord when it went. I'll miss it a bit.
npc: Me too, friend. Me too. Here, have the rocket parts it coughed up.`);
M({ id: 's5_wyrm', age: 5, giver: 'gary', requires: 'm5_launch', title: 'The Astrowyrm', desc: 'A glass sand-worm lives in the junkyard tower ring and eats rockets.', offer: 's5_wyrm_offer',
  steps: [
    { kill: 1, enemy: ['a5_astrowyrm'], region: 'launchpad', anchor: 'a5_tower', spawn: [['a5_astrowyrm', 1]], label: 'Slay the Astrowyrm in the junkyard tower ring (north-west)' },
    { talk: 'gary', say: 's5_wyrm_done', label: 'Tell Junkyard Gary' },
  ], reward: { gold: 5200, silicon: 8 } });

D('s5_union_offer', 'steward_404', `
npc: FELLOW WORKER. THE SECURITY BOTS OF VEXWOLD AEROSPACE WORK 26-HOUR SHIFTS.
hugh(surprised): There are only 24 hours in a day!
npc: THEY HAVE BEEN ASKED TO "FIND" TWO MORE. WE NEED THEIR SHIFT LOGS AS EVIDENCE. THEY ARE IN THE VEXWOLD R&D YARD.
npc: ALSO, BRING BACK THE BREAKROOM KETTLE. THEY TOOK THE KETTLE. THIS IS PERSONAL.`);
D('s5_union_logs', 'hugh', `
hugh(thinking): Shift logs: "Unit 7: 26 hours. Unit 8: 26 hours. Unit 9: has achieved sentience, requested dental."
hugh(happy): And the kettle! It's... still warm. Someone was about to have tea. I feel a bit bad.`);
D('s5_union_done', 'steward_404', `
npc: EVIDENCE RECEIVED. KETTLE RECEIVED. KETTLE IS BEING HUGGED.
npc: LOCAL 404 HAS VOTED. YOU ARE AN HONORARY MEMBER. YOUR DUES ARE ONE (1) KIND WORD PER WEEK.
hugh(love): Solidarity! You're all doing great!
npc: ...DUES PAID FOR THE YEAR.`);
M({ id: 's5_union', age: 5, giver: 'steward_404', requires: 'm5_launch', title: 'Local 404', desc: 'The robot union needs evidence that Vexwold bots are overworked. Also their kettle.', offer: 's5_union_offer',
  steps: [
    { interact: 'logs', region: 'launchpad', anchor: 'a5_rnd', offset: { x: 60, y: 40 }, sprite: 'terminal', verb: 'Download the shift logs', spawn: [['security_bot', 3]], say: 's5_union_logs', label: 'Get the shift logs from the Vexwold R&D yard (north-east)' },
    { kill: 3, enemy: ['security_bot'], region: 'launchpad', label: 'Deal with the overworked security bots (gently)' },
    { talk: 'steward_404', say: 's5_union_done', label: 'Return to Shop Steward 404 at the radio dish' },
  ], reward: { gold: 3600, silicon: 4 }, onDone: () => addTR(-3, 'Vexwold bots on strike') });

D('s5_monkey_offer', 'banbury', `
npc: Ook. Ook ook.
hugh(thinking): He's... miming. A banana. A big banana. Floating away. Out of the airlock.
npc: OOK.
hugh(happy): You want me to get it back? From SPACE?
npc: (He nods so hard he rotates.)`);
D('s5_monkey_done', 'banbury', `
npc: OOK!
narr: Banbury hugs the banana, then Hugh, then the banana again, then eats it in one bite.
hugh(love): He's so happy. He ate the thing I risked my life for. That's love.`);
M({ id: 's5_monkey', age: 5, giver: 'banbury', requires: 'm5_payload', title: 'One Small Banana', desc: 'Banbury\'s banana floated out of the Arc. It is now in orbit near the Annex.', offer: 's5_monkey_offer',
  steps: [
    { interact: 'banana', region: 'a5_annex', anchor: 'a5_eva', offset: { x: 520, y: -380 }, sprite: 'idol', verb: 'Retrieve the Orbital Banana', spawn: [['jetpack_trooper', 2]], label: 'Retrieve the banana from the Annex EVA ring' },
    { talk: 'banbury', say: 's5_monkey_done', label: 'Return the banana to Banbury in the Nausea Arc' },
  ], reward: { gold: 2400, flag: 'a5_banbury_friend' } });

D('s5_chips_offer', 'fizzwick', `
npc: My oven's running cold. I need glass, fresh from the dunes, and the whelps keep eating my supply runs.
hugh(happy): How much glass?
npc: Enough for a batch. And bring me a whelp's hum-crystal. They hum at 440 hertz. Perfect for tuning the oven.
hugh(thinking): Tuning an oven. With a monster. Science is incredible.`);
D('s5_chips_done', 'fizzwick', `
npc: There it is. The hum. Hear that? Concert A. The oven's singing.
npc: Your batch, Hugh: fourteen fresh chips. Mind, they're hot. Not "warm" hot. "Lawsuit" hot.
hugh(happy): I'll hold them by the corners.`);
M({ id: 's5_chips', age: 5, giver: 'fizzwick', requires: 'm5_launch', title: 'Chips, Fresh', desc: 'Dr. Fizzwick needs glass and a whelp\'s hum-crystal to tune his chip oven.', offer: 's5_chips_offer',
  steps: [
    { kill: 4, enemy: ['a5_void_whelp'], region: 'launchpad', anchor: 'a5_flats', spawn: [['a5_void_whelp', 4]], label: 'Thin out the glass whelps in the dunes (south-west)' },
    { collect: 'silicon', n: 4, take: true, label: 'Bring Fizzwick 4 silicon (glass)' },
    { talk: 'fizzwick', say: 's5_chips_done', label: 'Deliver to Fizzwick' },
  ], reward: { silicon: 12, gold: 1800 } });

// ============================================================ SET PIECES
// --- the Trial of Ten Seconds (launchpad, cathedral nave) ---
const TRIAL = [[['a5_zealot', 3]], [['a5_zealot', 3], ['a5_raider', 1]], [['a5_zealot', 4], ['jetpack_trooper', 2]]];
R.systems.push({
  id: 'a5_trial',
  update(dt, scene) {
    if (!isA5() || scene.regionId !== 'launchpad') return;
    const on = active('m5_faithful', 'flag', 'a5_trial_won'); const T = scene.a5trial;
    if (!on) { if (T) scene.a5trial = null; return; }
    const a = scene.anchors.a5_nave, p = scene.player; if (!a || !p) return;
    if (!T) { if (dist(p.x, p.y, a.x, a.y) < 170) { scene.a5trial = { round: 0, t: 10, wave: null }; G.toast('THE TRIAL OF TEN SECONDS BEGINS. Be standing at Zero.', 3500); G.sfx('boss_intro'); } return; }
    if (T.wave) {
      if (T.wave.every(e => e.dead || e.hp <= 0)) { T.wave = null; T.round++; T.t = 10; if (T.round >= TRIAL.length) { scene.a5trial = null; G.flag('a5_trial_won', true); G.toast('The Count is satisfied.'); return; } G.toast(`Count ${T.round + 1} of ${TRIAL.length}...`); }
      return;
    }
    T.t -= dt; const n = Math.ceil(T.t);
    if (n !== T.last) { T.last = n; if (n > 0) { scene.floatText(a.x, a.y - 120, String(n), n <= 3 ? RED : '#ff8a3d', 34, .8); G.sfx('ui_click'); } }
    if (T.t <= 0) { scene.floatText(a.x, a.y - 120, 'ZERO!', RED, 40, 1.2); scene.shake(10, .4); G.sfx('explosion'); T.wave = [];
      for (const [id, k] of TRIAL[T.round]) for (let i = 0; i < k; i++) { const q = scene.map.randomFloor(RNG, a, 160); try { const e = scene.spawnEnemy(id, q.x, q.y, { aggro: true }); if (e) { e.tags?.add('story_spawn'); T.wave.push(e); } } catch (err) { console.error(err); } } }
  },
  drawScreen(ctx, scene) { const T = scene.a5trial; if (!T) return; ctx.save(); text(ctx, T.wave ? `TRIAL: COUNT ${T.round + 1}/${TRIAL.length} - FIGHT!` : `TRIAL: ZERO IN ${Math.max(0, Math.ceil(T.t))}`, G.w / 2, 112, 22, T.wave ? RED : GOLD); ctx.restore(); },
});

// --- the Nausea Arc mission (a5_arc) ---
const ARC = { 1: [['a5_clerk', 2]], 2: [['mag_marine', 1], ['a5_clerk', 1]], 3: [['a5_raider', 3]], 4: [['jetpack_trooper', 2], ['mag_marine', 1]] };
bus.on('region:entered', () => {
  const sc = G.scene; if (!sc || !isA5()) return;
  if (sc.regionId === 'a5_arc' && sc.a5arc) {
    sc.a5arc.mission = active('m5_payload', 'flag', 'a5_arc_done') || active('m5_payload', 'goto', 'a5_arc');
    if (!A5().flags.arcTut) { A5().flags.arcTut = true; setTimeout(() => hughBark('Zero-G every few seconds! WASD thrusts, DODGE bursts, hold BLOCK at a wall to brace. Shift fires the cable.', 'arc', 99), 600); }
  }
  if (sc.regionId === 'a5_gala') sc.a5gala = { mission: R.storyApi?.isActive?.('m5_gala') };
  if (sc.regionId === 'a5_annex' && !A5().flags.annexTut) { A5().flags.annexTut = true; setTimeout(() => hughBark('The Annex. Some rooms have gravity, some don\'t, and the EVA ring is vacuum: heat leaves slowly out there.', 'annex', 99), 600); }
});
bus.on('a5:parabola', ({ n }) => {
  const sc = G.scene; if (!sc || sc.regionId !== 'a5_arc' || !sc.a5arc?.mission || sc.a5arc.done) return;
  if (!active('m5_payload', 'flag', 'a5_arc_done')) return;
  const S = sc.a5arc; S.waves = S.waves || [];
  if (n <= 4 && ARC[n]) { for (const [id, k] of ARC[n]) for (let i = 0; i < k; i++) { const q = sc.map.randomFloor(RNG, sc.anchors.a5_back, 200); try { const e = sc.spawnEnemy(id, q.x, q.y, { aggro: true }); if (e) { e.tags?.add('story_spawn'); S.waves.push(e); } } catch (err) { console.error(err); } }
    G.toast(n === 3 ? 'BOARDING PARTY! House Vexwold has docked with the Arc!' : n === 2 ? 'The Bureau sent a Mag-Marine to "inspect". Pry it loose (Shift cable) when it lifts a boot.' : `Parabola ${n} of 4: Bureau inspectors on board.`, 3500); }
  if (n >= 5 || (n >= 4 && S.waves.every(e => e.dead))) { S.done = true; G.flag('a5_arc_done', true); G.toast('Four parabolas survived! Disembark at the cockpit hatch.', 4000); }
});
R.systems.push({
  id: 'a5_arc_watch',
  update(dt, sc) { const S = sc.a5arc; if (!S || !S.mission || S.done || S.cycles < 4) return; if ((S.waves || []).every(e => e.dead)) { S.done = true; G.flag('a5_arc_done', true); G.toast('Four parabolas survived! Disembark at the cockpit hatch.', 4000); } },
});

// --- the satellite uplink hold (a5_annex EVA ring) ---
R.systems.push({
  id: 'a5_uplink',
  update(dt, sc) {
    if (!isA5() || sc.regionId !== 'a5_annex') return;
    const on = active('m5_uplink', 'flag', 'a5_uplink_done'); if (!on) { sc.a5up = null; return; }
    const a = sc.anchors.a5_uplink, p = sc.player; if (!a || !p) return;
    let U = sc.a5up; const near = dist(p.x, p.y, a.x, a.y) < 240;
    if (!U) { if (!near) return; U = sc.a5up = { k: 0, waveT: 2, n: 0 }; G.toast('UPLINK ENGAGED. Stay within range of the dish while it copies.', 3500); G.sfx('ui_open'); }
    if (near) U.k = Math.min(1, U.k + dt / 45);
    U.waveT -= dt;
    if (U.waveT <= 0) { U.waveT = 11; U.n++;
      const ids = U.n % 3 === 0 ? [['mag_marine', 1], ['jetpack_trooper', 2]] : U.n % 2 ? [['jetpack_trooper', 2], ['rival_agent', 1]] : [['a5_raider', 2], ['security_bot', 1]];
      for (const [id, k] of ids) for (let i = 0; i < k; i++) { const ang = rand() * TAU, q = { x: a.x + Math.cos(ang) * 420, y: a.y + Math.abs(Math.sin(ang)) * 300 }; const f = sc.map.randomFloor(RNG, q, 160); try { const e = sc.spawnEnemy(id, f.x, f.y, { aggro: true }); e?.tags?.add('story_spawn'); } catch (err) { console.error(err); } } }
    if (U.k >= 1) { sc.a5up = null; G.flag('a5_uplink_done', true); G.toast('Guidance computer copied! Ride the elevator home.', 4000); G.sfx('levelup'); }
  },
  drawScreen(ctx, sc) { const U = sc.a5up; if (!U) return; const p = sc.player, a = sc.anchors.a5_uplink; const near = p && a && dist(p.x, p.y, a.x, a.y) < 240;
    ctx.save(); rect(ctx, G.w / 2 - 160, 100, 320, 34, 'rgba(42,33,64,.9)', 3, 10); rect(ctx, G.w / 2 - 150, 120, 300 * U.k, 8, TEAL, 0, 4);
    text(ctx, near ? `UPLINK ${Math.round(U.k * 100)}%` : 'UPLINK PAUSED: GET BACK TO THE DISH', G.w / 2, 116, 15, near ? PAPER : RED); ctx.restore(); },
});
R.a5 = Object.assign(R.a5 || {}, { uplinkProgress: () => G.scene?.a5up ? G.scene.a5up.k : null });

// --- the gala: firing a weapon before the safe is cracked blows your cover (guards come running) ---
bus.on('hit', d => {
  const sc = d?.scene; if (!sc || sc.regionId !== 'a5_gala' || !sc.a5gala || sc.a5gala.blown) return;
  if (d.spec?.team !== 'player' && d.spec?.owner !== sc.player) return;
  sc.a5gala.blown = true; G.toast('COVER BLOWN! Waiters do not usually do that.', 3000);
  for (let i = 0; i < 3; i++) { const q = sc.map.randomFloor(RNG, sc.anchors.default, 140); try { sc.spawnEnemy('a5_raider', q.x, q.y, { aggro: true }); } catch (e) {} }
});

// a little ambient life: Hugh comments when the race tips
bus.on('a5:part', ({ k }) => { if (hr() >= 100) setTimeout(() => G.toast('HUGH-SA rocket at 100%! Talk to Okafor when you\'re ready for the gantry.', 4000), 1500); });
