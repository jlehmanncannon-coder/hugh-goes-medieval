// Generic townsfolk per age: looks, names, ambient one-liners and short talk lines.
import { TOWNSFOLK, AMBIENT_GENERIC } from './npc.js';

const sk = ['#f0c0a0', '#e8b088', '#c89070', '#8a5a3a', '#f8d8c0', '#6a4028'];
TOWNSFOLK[0] = { count: 5, names: ['Peasant', 'Mud Farmer', 'Turnip Enthusiast', 'Goatherd', 'Village Elder'],
  looks: [
    { skin: sk[0], hair: '#6a4a2a', hairStyle: 'mop', hat: 'hood', hatColor: '#7a6a4a', shirt: '#8a6a4a', pants: '#5a4a3a', acc: 'pitchfork', beard: 'stubble' },
    { skin: sk[1], hair: '#3a2a1a', hairStyle: 'long', shirt: '#7a5a5a', apron: '#c8b890', pants: '#4a3a2a', body: 'round' },
    { skin: sk[2], hairStyle: 'bald', beard: 'full', beardColor: '#9a8a7a', shirt: '#6a6a4a', pants: '#4a4a3a', body: 'short', acc: 'stick' },
    { skin: sk[4], hair: '#c8903a', hairStyle: 'pigtails', shirt: '#9a8a5a', pants: '#5a4a3a', body: 'short', headScale: 1.1, blush: true },
    { skin: sk[3], hair: '#2a1a1a', hairStyle: 'mop', hat: 'straw', hatColor: '#c8a850', shirt: '#6a7a5a', pants: '#4a4a3a', acc: 'lantern' },
  ],
  lines: ['Is that a demon?', 'Mum, the lamp-man is back!', 'Have you seen my goat? It\'s got a hat on.', 'Mud again today. Lovely.', 'Dragon\'s due Tuesday.', 'I\'ve heard he talks to the Reeve like a person.', 'Shiny. Too shiny. Suspicious shiny.', 'I paid my dragon tax and all I got was this limp.'],
  talk: ['Please don\'t eat my turnips. Or my soul.', 'You\'re the shiny one what robbed the dragon! Thank you! Please leave.', 'Me nan says you\'re a saint. Me dad says you\'re a demon. I think you\'re a lamp.', 'We don\'t get many visitors. We get mostly dragons and plague.'] };
TOWNSFOLK[1] = { count: 5, names: ['Serf', 'Blacksmith', 'Squire', 'Washerwoman', 'Town Crier'],
  looks: [
    { skin: sk[0], hair: '#5a3a1a', hairStyle: 'mop', hat: 'hood', hatColor: '#5a5a3a', shirt: '#6a5a3a', pants: '#4a3a2a', acc: 'pitchfork' },
    { skin: sk[2], hairStyle: 'bald', beard: 'full', beardColor: '#3a2a1a', shirt: '#4a4a4a', apron: '#6a4a2a', pants: '#3a3a3a', body: 'broad', acc: 'wrench' },
    { skin: sk[4], hair: '#e8c860', hairStyle: 'mop', shirt: '#3a5ab8', trim: '#ffc53d', pants: '#5a5a6a', body: 'thin', acc: 'sword' },
    { skin: sk[1], hair: '#8a3a2a', hairStyle: 'bun', hat: 'wimple', hatColor: '#e8e0d0', shirt: '#7a6a8a', pants: '#4a3a4a', body: 'round' },
    { skin: sk[5], hair: '#1a1a1a', hairStyle: 'slick', hat: 'beret', hatColor: '#8a2a2a', shirt: '#c8a050', pants: '#5a3a2a', acc: 'scroll', beard: 'goatee' },
  ],
  lines: ['Hear ye! The Baron raises taxes! Again!', 'Is that Sir Hugh? Of the Bog?', 'My lord says bow. So... bowing.', 'Another tax. On hats this time.', 'Three moats. THREE.', 'The tower walked past my house yesterday. It waved.'],
  talk: ['Sir Hugh! An honor! Please don\'t rob me, I\'m very poor.', 'The Baron\'s men took my cow for the "cow tax".', 'Is it true you\'ve got no face, just a window?', 'I\'d curtsy but my knees are owned by the Baron.'] };
TOWNSFOLK[2] = { count: 5, names: ['Painter', 'Merchant', 'Poet', 'Gondolier', 'Sculptor'],
  looks: [
    { skin: sk[1], hair: '#3a2a1a', hairStyle: 'curly', hat: 'beret', hatColor: '#3a3a6a', shirt: '#c8577a', ruff: true, pants: '#3a2a4a', acc: 'brush' },
    { skin: sk[0], hair: '#2a1a1a', hairStyle: 'slick', hat: 'beret', hatColor: '#5a2a2a', feather: '#ffc53d', shirt: '#8a5a2a', pants: '#3a2a2a', body: 'round', beard: 'goatee' },
    { skin: sk[4], hair: '#c8903a', hairStyle: 'long', shirt: '#5a8a6a', pants: '#3a4a3a', acc: 'quill', body: 'thin', eyes: 'sleepy' },
    { skin: sk[2], hair: '#1a1a1a', hairStyle: 'mop', hat: 'straw', hatColor: '#e0c060', shirt: '#f4f0e8', trim: '#e0364c', pants: '#2a2a3a', beard: 'mustache' },
    { skin: sk[3], hair: '#8a8a8a', hairStyle: 'curly', beard: 'full', beardColor: '#9a9a9a', shirt: '#e8dcc0', pants: '#6a5a4a', acc: 'wrench', body: 'broad' },
  ],
  lines: ['Perspective! Have you SEEN perspective?', 'My patron wants another portrait of his horse.', 'O lamp, O shining lamp, thy face is a window...', 'The Maestro flew over my house. He threw a fish.', 'Everything I sculpt comes out looking like my mother.', 'Gunpowder is the future. Of eyebrows.'],
  talk: ['You must be the forger! Your fakes are better than the originals. It\'s infuriating.', 'Would you pose for me? You have a very... reflective face.', 'I wrote a sonnet about you. It rhymes "lamp" with "damp".', 'The Contessa says you\'re "a darling thief". High praise.'] };
TOWNSFOLK[3] = { count: 6, names: ['Factory Hand', 'Chimney Sweep', 'Newsboy', 'Dockworker', 'Clerk', 'Lamplighter'],
  looks: [
    { skin: sk[0], hair: '#3a2a1a', hairStyle: 'mop', hat: 'flatcap', hatColor: '#4a4a4a', shirt: '#6a5a4a', pants: '#3a3a3a', acc: 'wrench', beard: 'stubble' },
    { skin: '#a08070', hair: '#1a1a1a', hairStyle: 'spiky', hat: 'tophat', hatColor: '#2a2a2a', shirt: '#3a3a3a', pants: '#2a2a2a', acc: 'brush', body: 'short' },
    { skin: sk[4], hair: '#c8903a', hairStyle: 'mop', hat: 'flatcap', hatColor: '#6a5a4a', shirt: '#8a7a6a', pants: '#4a3a3a', body: 'short', headScale: 1.1, acc: 'scroll' },
    { skin: sk[2], hairStyle: 'bald', beard: 'full', beardColor: '#4a3a2a', shirt: '#5a6a7a', pants: '#3a3a4a', body: 'broad' },
    { skin: sk[1], hair: '#5a4a3a', hairStyle: 'slick', hat: 'bowler', hatColor: '#2a2a2a', shirt: '#3a3a4a', collar: '#fff', pants: '#2a2a3a', acc: 'ledger', glasses: true },
    { skin: sk[5], hair: '#2a1a1a', hairStyle: 'curly', hat: 'cap', hatColor: '#3a4a5a', shirt: '#4a5a6a', pants: '#2a3a4a', acc: 'lantern' },
  ],
  lines: ['Sixteen hours on, eight hours coughing.', 'Extra! Extra! Lamp robs train! Politely!', 'Union forever! Or at least till Friday.', 'Smog\'s thick today. Like soup. Black soup.', 'The Iron Matron ran over my lunch.', 'Vexwold Rail: late again.'],
  talk: ['You\'re the lamp what stood with the union! Here, have a lump of coal. It\'s all I\'ve got.', 'Me lungs are black and me heart\'s gold, guv.', 'I hear you\'ve bought everyone waistcoats. Bless you.', 'Is it true you don\'t breathe? Must be nice, round here.'] };
TOWNSFOLK[4] = { count: 6, names: ['Commuter', 'Newsie', 'Bank Teller', 'Jazz Musician', 'Shoeshine', 'Socialite'],
  looks: [
    { skin: sk[0], hair: '#3a2a1a', hairStyle: 'slick', hat: 'fedora', hatColor: '#4a4a5a', shirt: '#3a3a4a', collar: '#fff', tie: '#3a5ab8', pants: '#2a2a3a', acc: 'phone' },
    { skin: sk[4], hair: '#c8903a', hairStyle: 'mop', hat: 'flatcap', hatColor: '#6a5a4a', shirt: '#8a7a6a', pants: '#4a3a3a', body: 'short', acc: 'scroll' },
    { skin: sk[1], hair: '#2a1a1a', hairStyle: 'bun', shirt: '#5a6a8a', collar: '#fff', pants: '#3a3a4a', glasses: true, acc: 'ledger' },
    { skin: sk[3], hair: '#1a1a1a', hairStyle: 'slick', hat: 'fedora', hatColor: '#2a2a2a', shirt: '#6a2a3a', tie: '#ffc53d', pants: '#2a2a2a', beard: 'mustache' },
    { skin: sk[5], hair: '#1a1a1a', hairStyle: 'curly', hat: 'cap', hatColor: '#5a3a2a', shirt: '#8a6a4a', pants: '#4a3a2a', body: 'short', acc: 'brush' },
    { skin: sk[4], hair: '#e8d080', hairStyle: 'curly', shirt: '#e07ab0', pants: '#5a2a4a', body: 'thin', blush: true, acc: 'mug' },
  ],
  lines: ['Did you hear? The bank got robbed by a lamp!', 'Electric everything! My toaster has opinions.', 'Swing, baby, swing!', 'The General\'s tank parked on my car again.', 'Read all about it! Vexwold Daily, now with fewer facts!', 'Shine, mister? Real cheap.'],
  talk: ['You\'re the guy from the papers! The "polite menace"! Can I get an autograph?', 'My bank got robbed. I\'m a teller. Best day of my life, honestly.', 'Ever been to the pictures? They\'re pictures. That move. Wild.', 'Rosalind says you\'re alright. That\'s good enough for me.'] };
TOWNSFOLK[5] = { count: 5, names: ['Engineer', 'Technician', 'Astronaut Trainee', 'Reporter', 'Tourist'],
  looks: [
    { skin: sk[0], hair: '#3a2a1a', hairStyle: 'slick', glasses: true, shirt: '#f4f8fa', tie: '#3a3a4a', pants: '#3a4a5a', acc: 'clipboard' },
    { skin: sk[2], hair: '#2a1a1a', hairStyle: 'mop', hat: 'hardhat', hatColor: '#ffc53d', shirt: '#e07a3a', pants: '#3a3a4a', acc: 'wrench' },
    { skin: sk[4], hair: '#c8903a', hairStyle: 'bun', shirt: '#f0f4f8', badge: true, pants: '#e8eef2', acc: 'helmet_under' },
    { skin: sk[5], hair: '#1a1a1a', hairStyle: 'curly', shirt: '#5a3a8a', pants: '#2a2a3a', acc: 'phone' },
    { skin: sk[1], hair: '#8a5a3a', hairStyle: 'mop', hat: 'cap', hatColor: '#e0364c', shirt: '#5ac8f0', pants: '#e8dcc0', acc: 'phone', body: 'round' },
  ],
  lines: ['T-minus forever.', 'Did you see Vexwold\'s rocket? It sighed.', 'Space! Finally! Somewhere with no smog!', 'Who funds HUGH-SA? Nobody knows. Nobody asks.', 'I want to be the first human on the Moon. Or the second. I\'m flexible.'],
  talk: ['Is it true you\'re a thousand years old? You look great.', 'They say the money for the space program comes from crimes. Crazy rumor, right?', 'I\'m in astronaut training. Today: spinning in a chair until I cry.', 'Vexwold Aerospace offered me a job. Then sued me for accepting it.'] };
TOWNSFOLK[6] = { count: 4, names: ['Colonist', 'Marine', 'Xenobotanist', 'Space Trucker'],
  looks: [
    { skin: sk[0], hair: '#6a4a2a', hairStyle: 'mop', hat: 'visor', hatColor: '#5ac8f0', shirt: '#4a6a5a', pants: '#3a4a3a', acc: 'datapad' },
    { skin: sk[3], hairStyle: 'bald', shirt: '#3a4a6a', badge: true, pants: '#2a3a4a', body: 'broad', acc: 'sword' },
    { skin: sk[4], hair: '#3aa060', hairStyle: 'long', glasses: true, shirt: '#e8f0e8', pants: '#4a6a4a', acc: 'probe' },
    { skin: sk[2], hair: '#2a1a1a', hairStyle: 'slick', hat: 'cap', hatColor: '#c05a2a', shirt: '#6a4a3a', pants: '#3a3a3a', beard: 'full', beardColor: '#2a1a1a', acc: 'mug' },
  ],
  lines: ['New planet! New dirt! Same Swarm.', 'My kids think you\'re a legend. My wife thinks you\'re a lamp.', 'Hydroponics are up! Morale is up! Swarm is... also up.', 'Two hundred years early. Feels like cheating.'],
  talk: ['Thank you for the colony. The bugs are big, but the rent is free.', 'They teach you in school, you know. "Hugh: Hero or Felon?" Big essay question.', 'I\'ve heard the Overmind sends spam. I\'ve been getting it too!', 'Is the goose really a Commodore? He bit me on the parade ground.'] };
for (const a in TOWNSFOLK) AMBIENT_GENERIC[a] = TOWNSFOLK[a].lines;
