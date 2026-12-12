# Age 3: The Renaissance-ish (Vellenza)

> Canon: age index `2`, id `renaissance`, nominal years 1450–1700 (flavour; see §8.5), region `vellenza`, boss `maestro_volo`, new resource `saltpeter`, weapon tier `blackpowder`, guard `musketeer`. Everything below plugs into `CONTRACTS.md` ids. New ids proposed here are flagged **(new)** and repeated in [Cross-age hooks](#14-cross-age-hooks).

---

## 0. The age in one paragraph

Hugh has beaten a baron in a walking siege tower and now owns a lot of iron and a reputation. He follows the money south to **Vellenza**, a canal city-state where everyone is painting, inventing, lending or stabbing, often in the same afternoon. Here crime goes **white-collar**: forgery, counterfeiting, fake noble titles, bank runs and speculative bubbles, with the occasional gondola ambush to keep the sword arm limber. Hugh discovers **black powder** (one loud shot, a long reload, a big cloud of smoke), **banking** (keep your gold safe from death drops, earn interest, borrow against crimes you haven't committed yet) and **patronage** (pay artists to paint you as a saint and the guards stop looking for you). The age's rival is **Maestro Aurelio Volo**, a genius polymath who is furious that Hugh exists, because he drew something just like Hugh in a margin in 1471 and considers Hugh a plagiarism. The age ends on the roof of Volo's tower, fighting his flapping flying machine, and with Hugh holding the notebook sketch that leads to steam.

**The theme of the age: "Everything has a price, and Hugh is learning to read the invoice."** The feudal age taught Hugh that power is violence. Vellenza teaches him that power is paperwork.

---

## 0.5 How this doc fits the game already built on `main`

`main` already ships a compact, playable Vellenza (`js/story/a2.js`, `js/econ/techdata.js`, `js/econ/crimedata.js`): 4 main missions (`m2_patron`, `m2_lucia`, `m2_powder`, `m2_volo`), crew `lucia`, 13 `t2_*` techs ending in the capstone `t2_cap` "Steam, Probably", and 5 crimes. **This doc is the full-size expansion of that chapter.** It's written to grow the shipped version, not replace it:

- **Crew is `lucia`**, per `CONTRACTS.md` (Volo's overlooked apprentice, the real inventor of his flying machine). Fiammetta stays as a forger NPC who works with Hugh on contract, not a crew slot.
- **Age gating follows `CONTRACTS.md`:** the capstone tech (shipped `t2_cap`; this doc's `atmospheric_pump` is a richer version of it) requires `boss_maestro_volo` and `story_age2_ready`, and researching it calls `G.advanceAge()`. `r_m9` "The Charter" is the cutscene the story module plays around that, and sets `story_age2_ready` at its end.
- **Id mapping.** Where a shipped id already covers an idea here, keep the shipped id:

| This doc | Shipped on `main` |
|---|---|
| `fencing_treatise` / rapier grant | `t2_rapier` |
| `corned_powder` (flintlock grant) | `t2_flintlock` |
| `bell_mouth` | `t2_blunder` |
| Powder Mill unlock | `t2_powder` |
| `movable_type` | `t2_press` |
| `patronage` | `t2_patron` |
| `linear_perspective` | `t2_persp` |
| `anatomy` | `t2_tincture` (+ `t2_cardio`) |
| `letters_of_credit` / bank heist | `t2_banking`, crime `heist_banco` |
| `masterpiece_swap` | crime `forge_master` |
| `saltpeter_smuggling` | crime `smuggle_salt` |
| `atmospheric_pump` (capstone) | `t2_cap` |
| `r_m2` (Lucia part) | `m2_lucia` |
| `r_m8` boss mission | `m2_volo` |

  Everything else (bank deposits and loans, the duel ladder, swan futures, peerage printing, Usuria, the masquerade, Heat buy-downs, wet powder) is new content to add.
- **Gold scale.** Shipped age-2 techs cost 70–480 gold; this doc's cost 300–3,000. Treat gold numbers here as **ratios**: multiply every gold figure in this doc by about **0.2** to match `main`'s economy, and keep the relationships (costs vs. crime rewards vs. Heat buy-downs).
- **Calendar** is the decided one from `CONTRACTS.md` (see §8.5).

---

## 1. Design goals

1. **Crime gets clever.** Feudal crimes were mostly "hit things, take chest". Renaissance crimes add stealth, social disguise, timing and market risk. At least half the crimes here can be finished without a fight, and all of them can go loud.
2. **Black powder changes the rhythm.** The gun is a commitment: a huge, poise-breaking shot followed by a vulnerable reload. Melee becomes the *fast* option for the first time, and the rapier teaches the parry game that later ages lean on.
3. **Money becomes a system, not a number.** The bank, loans, interest and the bubble market make gold something you manage. This is the age where "resource management" in John's brief really shows up, and it should feel good, not like homework.
4. **Heat has a social answer.** Beyond hiding and waiting, you can buy your reputation back (patronage, printed propaganda). Heat management becomes a choice between gold and risk.
5. **One rival, used well.** Volo shows up in missions 1, 6 and 8, interrupts two others, and has a running feud with Hugh that pays off in the boss fight and the epilogue.

---

## 2. Story

### 2.1 Arc summary

| Beat | What happens | Player learns |
|---|---|---|
| Arrival | Hugh arrives by barge with a cart of feudal loot. Customs taxes 40% of it. Hugh is impressed by the bureaucracy. | Vellenza map, outlet, musketeers |
| Credit | Hugh meets Lucia Ferretti, the apprentice who actually built Volo's inventions, and Fiammetta Spruzzi, a disgraced fresco painter. Lucia joins the crew; Fiammetta takes forgery contracts. | Crew recruit, forgery crimes |
| Bank | The banker matriarch Donna Cosima Fiorduro offers Hugh an account, and a loan with interest that alarms even Hugh. | Bank, deposits, loans |
| Powder | Hugh needs gunpowder. The Guild of Alchemists controls saltpeter in the grottoes. Hugh disagrees. | Saltpeter, flintlock, smoke |
| Press | A printer has invented movable type but can only print the letter Q. Hugh fixes it and steals it, in that order. | Printing, pamphlets, propaganda |
| Masquerade | At the Duchess's ball, Volo unveils a painting of "his" automaton. It's Hugh. He calls Hugh a forgery. | Social stealth, duels, Volo |
| Bank run | Volo is financed by Fiorduro. Hugh crashes the bank with rumors to get Volo's notebooks out of the vault. | Big heist, market crime |
| Flight | Volo, ruined and furious, takes to the air in his Grand Ornithopter. Boss fight on the tower roof. | Boss |
| Charter | Hugh charters the Hugh-Nine Trading Company, reads the steam sketch, and sets sail for coal country. | Age hand-off |

### 2.2 Cast

| id | Name | Role | One-line pitch |
|---|---|---|---|
| `duchess_ottavia` **(new npc)** | The Serene Duchess Ottavia | Ruler of Vellenza | Called "Serene" by law. Has never been serene. Collects automatons, grudges and taxes. |
| `cosima_fiorduro` **(new npc)** | Donna Cosima Fiorduro | Head of the Banca Fiorduro | Eighty years old, lends to everyone, forgives no one. Calculates interest in her sleep, out loud. |
| `lucia` **(crew)** | Lucia Ferretti | Crew recruit: the Overlooked Apprentice | Built Volo's flying machine, his sentries and half his reputation. Every page of "his" notebooks is in her handwriting. Goggles, wrench, grudge. |
| `fiammetta` **(new npc)** | Fiammetta Spruzzi | Forger on contract | Brilliant painter, expelled from the Guild for painting a bishop-equivalent with donkey ears "by accident" (it was not an accident). |
| `maestro_volo` (boss) | Maestro Aurelio Volo | Rival, boss | Inventor, painter, anatomist, engineer, and the most jealous man in the hemisphere. Owns 9,000 pages of notes and has finished zero projects. |
| `letterini` **(new npc)** | Master Gennaro Letterini | "Inventor of the thing, badly" | Has invented the printing press. It only prints the letter Q. He is very proud of the Q. |
| `stellata` **(new npc)** | Signora Stellata Ombroso | Astronomer | Has proven the sun is in the middle. The Office of Approved Opinions has confiscated her telescope and her sun. |
| `captain_brisa` **(new npc)** | Captain Brisa Pennacchio | Captain of the Plumed Guard (musketeers) | Hugh's Heat personified. Wears the tallest feather in the city. Believes in rules, fair duels and arresting Hugh. Grudging respect grows. |
| `censor_vetto` **(new npc)** | Censor-General Vetto | Office of Approved Opinions | Decides which opinions are approved. Has approved one (his). Comic antagonist for the printing and astronomy threads. |
| `tooth` **(new npc, minor)** | Brass Tooth | Fence / shop | A clockwork automaton who runs the black market because "nobody arrests furniture". |

All names are original. Vellenza is a fictional canal city loosely inspired by the general idea of Renaissance Italian city-states; no real places, people or institutions are named. The Office of Approved Opinions is deliberately secular and bureaucratic, not religious.

### 2.3 Hugh in this age

- **Outfit tier 2: doublet.** White-and-teal doublet with puffed sleeves, a ruff that his visor sits on like a plate, a feathered cap perched on the antenna. The feather twitches when he's surprised.
- **New verbal habit:** Hugh has discovered contracts and footnotes. He now adds terms and conditions to his threats. "I'll be removing your purse now. Terms and conditions apply. You have the right to be mildly upset."
- **Ethics Subroutine running gag, Renaissance edition:** it starts pinging about *financial* ethics instead of violence, which Hugh finds much more alarming. "ETHICS SUBROUTINE: Counterfeiting detected. Also, the interest rate on this loan is 41%. Who hurt you?" [Snooze 15 minutes] [Snooze until the Industrial Revolution]
- **Swarm spam of the age:** while fixing Stellata's telescope, Hugh briefly picks up a Swarm broadcast in a ray of starlight: "THE HIVE REMEMBERS. THE HIVE ARRIVES. THE HIVE—" Hugh: "Marked as spam. Also unsubscribed. Also reported." (S7.)

### 2.4 Main missions

Mission ids are `r_m1`…`r_m9`. Steps follow the mission runner's `step` index. Each mission lists start trigger, steps, fail conditions, rewards and sample dialogue. Dialogue ids are `r_m<n>_<beat>`.

---

#### `r_m1` Customs and Excise (arrival)
- **Start:** automatic on first `region:entered` for `vellenza`.
- **Steps:**
  1. Hugh's barge docks at Saltmouth Docks (`default` spawn). Customs officer stops him. Dialogue.
  2. Pay 40% of carried gold as "arrival tax", or refuse and fight 3 musketeers (tutorial for the musketeer reload window). Either is fine; refusing gives +15 Heat.
  3. Walk to the Piazza Grande fountain (`outlet`) and plug in. Teaches the checkpoint.
  4. Talk to Brass Tooth at `shop`. He sells the first flintlock-adjacent item: a **Powder Horn** (key item, story flag `r_powderhorn`) and explains saltpeter is controlled by the Alchemists' Guild.
- **Rewards:** 150 gold (from Tooth, "a welcome loan, payable never, which is suspicious"), map of Vellenza (reveals districts).
- **Teaches:** musketeers, outlet, shop, the idea that this age is about money.

Sample dialogue `r_m1_customs`:
> **CUSTOMS OFFICER:** Name, purpose of visit, and declare all goods.
> **HUGH:** HU-9, at your service. Purpose: accelerating civilization. Goods: one cart of feudal plunder, lightly bloodstained.
> **CUSTOMS OFFICER:** That's forty percent.
> **HUGH:** Forty percent! A *real* tax system. I may cry. I don't have tear ducts, so I'll just vent coolant respectfully.

Choice: **[Pay the tax]** "Here you are. Please file it under 'voluntary'." / **[Decline the tax]** "I'm afraid I'll have to decline. Politely. With force."

---

#### `r_m2` Credit Where It's Due (crew recruit; expands shipped `m2_lucia`)
- **Start:** after `r_m1`. NPC `lucia` at `npc_2` (Atelier Quarter), outside the Guild hall, sharing a bench with Fiammetta, who was thrown out of the same Guild.
- **Steps:**
  1. Talk to Lucia. Volo has locked her notebook in his workshop and signed every page.
  2. Break into the workshop storeroom (`crime_2` area, light stealth). Two fencers, a clockwork sentry (one of Lucia's, which she can switch off if Hugh reaches its key) and an alchemist bomber. Take back the **notebook** and Fiammetta's confiscated **Paint Chest** from the same shelf.
  3. Return. Lucia joins the crew (`R.crewApi.recruit('lucia')`). Fiammetta demonstrates forging by copying Hugh's face onto a coin in 30 seconds and offers her services on contract.
  4. Assign Lucia in the lair (crew screen, `crew_1` slot).
- **Rewards:** crew `lucia`; Fiammetta becomes a lair contractor (flag `r_m2_done`); unlocks crimes `counterfeit_coin` and `masterpiece_swap`; 200 gold.

Sample `r_m2_lucia`:
> **LUCIA:** Page two hundred and twelve. The mechanical man in the margin. That's my drawing.
> **HUGH:** Then I think you might be my mother.
> **LUCIA:** I was fourteen. I gave you a hat.
> **HUGH:** (touching his feathered cap) ...You did.

Sample `r_m2_meet`:
> **FIAMMETTA:** If you're from the Guild, I didn't do it. If you're not from the Guild, I did it and I'd do it again.
> **HUGH:** I'm an independent contractor. What did you do?
> **FIAMMETTA:** Painted the Guildmaster with donkey ears.
> **HUGH:** Was that a mistake?
> **FIAMMETTA:** It was a *portrait*.

Sample `r_m2_hire`:
> **HUGH:** I'd like to offer you a contract. It's mostly forgery, some light treason. Competitive rates.
> **FIAMMETTA:** What's "competitive"?
> **HUGH:** I compete with everyone else for your loyalty by paying more and not stabbing you.
> **FIAMMETTA:** ...Best offer I've had all century.

---

#### `r_m3` The Banker's Lunch (banking system)
- **Start:** after `r_m2`, or on first time carrying 1,000+ gold in Vellenza (a Fiorduro clerk "notices" you).
- **Steps:**
  1. Go to Banca Fiorduro on Ledger Row (`npc_3`). Lunch with Donna Cosima. Dialogue.
  2. She offers an account and a loan. **Tutorial**: open the bank screen, deposit at least 100 gold. Optional: take the starter loan (500 gold, repay 700 within 15 minutes of play or her collectors, a group of 4 bravos, come for you).
  3. She asks a favour: "collect" a debt from a merchant who owes her. Go to the merchant (crime_3 area). He's protected by 4 bravos. Hugh can fight, or use the new **Intimidate** prompt (Hugh reads the debt contract aloud, slowly, with all the footnotes; the merchant pays to make him stop).
- **Rewards:** bank unlocked (see §8.3), 300 gold commission, flag `r_fiorduro_client`.

Sample `r_m3_lunch`:
> **COSIMA:** Sit. Eat. The soup is free. The bread is three percent.
> **HUGH:** Three percent of what?
> **COSIMA:** Of whatever you have, forever.
> **HUGH:** That's the most beautiful sentence I've heard in four hundred years.

> **COSIMA:** I lend to dukes, popes-in-waiting and pirates. Why not a talking candlestick?
> **HUGH:** I'm an android.
> **COSIMA:** The candlestick said that too.

---

#### `r_m4` Powder to the People (saltpeter, flintlock)
- **Start:** after `r_m3`. Brass Tooth points Hugh to the Batcrown Grottoes in the northern hills.
- **Steps:**
  1. Travel to the grottoes (`camp_1`). Alchemist bombers and bats. The grotto is dark (`scene.darkness = .6` inside the cave volume); bombs light it up.
  2. Reach the Guild's nitre works. Fight the **Alchemist Foreman** (an elite `alchemist_bomber`, `opts.elite`) who throws three bomb types in rotation.
  3. Haul one keg of saltpeter back to the lair (the smuggling-carry mechanic tutorial, §5.4; no guards on this one).
  4. Research **Corned Powder** at the tech bench (first saltpeter node; cost is reduced for this first research).
  5. Test the flintlock on a row of melons in the lair. Ethics Subroutine pings.
- **Rewards:** `flintlock` granted via `R.weaponsApi.grant('flintlock')`, 20 shots of ammo, 8 saltpeter, unlocks crime `saltpeter_smuggling` and lair building **Nitre Shed**.

Sample `r_m4_firstshot`:
> **ETHICS SUBROUTINE:** Firearm acquired. Have you considered a strongly worded letter?
> **HUGH:** I have. I'm going to fold it into a wad and load it into this.
> *(Hugh fires. The melon explodes. Smoke fills the room. Hugh's visor shows o_o.)*
> **HUGH:** ...I'd like to apologize to the melon, the room and the concept of distance.

---

#### `r_m5` Stop the Presses (printing, propaganda)
- **Start:** after `r_m4`. Letterini's workshop is at `npc_4` in the Atelier Quarter.
- **Steps:**
  1. Meet Letterini, who demonstrates his press. It prints "QQQQ QQQ QQQQQQ". He considers this a triumph.
  2. Find the missing type case: Censor-General Vetto's men seized the other 25 letters as "unapproved". Raid the Office of Approved Opinions evidence room (`crime_6` area). Light stealth or fight. Enemies: musketeers, one clockwork sentry.
  3. Return the letters. The press works. Letterini prints his first pamphlet: it is about Hugh, and it's flattering. Hugh learns that printed words reduce Heat.
  4. The Censor's men arrive to seize the press. Defend the workshop for 90 seconds (wave fight: musketeers + fencers). Then Hugh "relocates" the press to the lair for safekeeping. Letterini comes along, unclear whether by choice.
- **Rewards:** tech **Movable Type** unlocked for research at half cost; lair building **Print Shop**; crimes `peerage_printing` unlocked; Letterini becomes a lair NPC (`npc_2` in lair).

Sample `r_m5_q`:
> **LETTERINI:** Behold! The machine that will put every scribe out of work!
> *(The press clunks. A page slides out: QQQQQ QQ QQQQQQQ.)*
> **HUGH:** It's very... consistent.
> **LETTERINI:** Thank you. The Q is the most beautiful letter. It has a tail. Like a comet. Or a successful man.

Sample `r_m5_relocate`:
> **HUGH:** For your safety, I'll be moving your press to my secure facility.
> **LETTERINI:** Is that a kidnapping?
> **HUGH:** It's a relocation package. With benefits.
> **LETTERINI:** What benefits?
> **HUGH:** Not being arrested.
> **LETTERINI:** ...I'll get my coat.

---

#### `r_m6` The Masquerade (Volo reveal, social stealth, duel)
- **Start:** after `r_m5` and having at least 2 Renaissance crimes completed. An invitation (forged by Fiammetta, of course) arrives.
- **Location:** Villa Serenissima, the Duchess's palace (interior sub-area reached from `npc_1`; world builder can implement as a walled courtyard zone inside Vellenza rather than a separate region).
- **Steps:**
  1. Enter in disguise (Hugh wears a mask over his visor; his visor face shows through the eye holes as ^_^). **Social stealth:** guests have "suspicion" meters. Talking to guests with the correct small talk (3 dialogue choice exchanges) lowers suspicion; running, drawing weapons or standing next to the automaton display raises it.
  2. Hear the Duchess's unveiling: Maestro Volo unveils his painting, *The Mechanical Man*, which is obviously Hugh. Volo announces the "real" automaton is a "stolen forgery" and points at Hugh.
  3. Captain Brisa challenges Hugh to an honor duel instead of arresting him on the spot ("We are not barbarians. We are Vellenzans. We do this with rules."). **Duel:** rapier-only (Hugh is lent a rapier: `R.weaponsApi.grant('rapier')`), vs Brisa (an elite `fencer`, `opts.boss: 'brisa'` style naming, no death: she yields at 10% HP).
  4. Win: the Duchess, delighted, declares Hugh "a curiosity under ducal protection" (Heat set to 0, Heat gain halved for 10 minutes). Volo storms out swearing revenge on Hugh "and on the concept of originality".
- **Fail:** losing the duel is not game over: Hugh is thrown in the canal (wet powder for 20 s, +25 Heat) and the mission continues to step 4 with a less flattering speech.
- **Rewards:** `rapier` kept, 500 gold "ducal stipend", flag `r_volo_rival`, unlocks duel ladder crime `duel_for_hire`.

Sample `r_m6_unveil`:
> **VOLO:** Behold! *The Mechanical Man.* Designed by me. Page two hundred and twelve. Margin. 1471.
> **VOLO:** And there, my lords and ladies, stands the *cheap copy*.
> **HUGH:** Hello! I'm flattered, but I think I'm the original. I have a serial number.
> **VOLO:** So does a cheese.

Sample `r_m6_duel`:
> **BRISA:** I could arrest you. But I've read the pamphlets.
> **HUGH:** Oh no. Which ones?
> **BRISA:** "Hugh: Kind, Handsome, Probably Not a Demon." Seven printings.
> **HUGH:** In my defense, I only wrote the first six.

---

#### `r_m7` Run on the Bank (big heist)
- **Start:** after `r_m6`. Lucia learns that Banca Fiorduro financed Volo and holds his notebooks (collateral for a huge loan) in its vault. One notebook contains the steam sketch Hugh needs.
- **Steps:**
  1. **Plan the run.** Print 20 rumor pamphlets at the lair Print Shop (costs 200 gold, needs Movable Type).
  2. **Spread the rumor.** Post pamphlets at 4 notice boards around the city within 3 minutes (timed, marked on the minimap). Musketeers tear them down; if one is torn down before the timer ends, re-post it.
  3. **Panic.** Crowds of depositors (non-hostile mobs) storm Ledger Row. Fiorduro's guards are busy with the crowd. Hugh slips into the vault.
  4. **The Vault.** Three-room dungeon under the bank: (a) the counting floor (clockwork sentries), (b) the ledger maze (fencers; alarms are bells on tripwires), (c) the deep vault: Volo's notebooks on a pedestal. **Optional:** the sleeping dragon Usuria lies under the coin pile in a side chamber (`r_s6`).
  5. **Get out.** Exit through the canal sluice gate. A gondola chase back to Saltmouth: Hugh rides, musketeer gondolas fire volleys; Hugh shoots back. (Simple on-rails scroll: the world builder can implement as a long canal corridor the player is auto-moved along with `autoMove`.)
- **Consequences:** Banca Fiorduro collapses for 10 minutes of real time (no bank deposits possible; your own deposits are safe "because you robbed them first"), then reopens under new management. **Cosima becomes a Hugh-Nine Trading Company investor in the epilogue.**
- **Rewards:** Volo's notebooks (flag `r_notebooks`), 1,500 gold, 6 iron, unlocks boss gate. Heat +35 (big).

Sample `r_m7_cosima`:
> **COSIMA:** You've ruined me.
> **HUGH:** Temporarily. I've drafted a restructuring plan. Page one is an apology. Page two is the plan.
> **COSIMA:** ...What's on page three?
> **HUGH:** A small invoice for my consulting.
> **COSIMA:** (wiping a tear) I've never been so proud of anyone I hated.

---

#### `r_m8` Lift-Off, More or Less (boss: Maestro Volo)
- **Start:** after `r_m7`. Volo's tower on the Isola dei Venti in the lagoon (`boss_gate`, `boss_arena`). The Duchess's guards are suddenly all elsewhere. Brisa: "I'm off duty. I'm also *very* far away. Good luck."
- **Steps:** walk the causeway (a short gauntlet: 2 musketeers, 2 clockwork sentries, alchemist bombers on the tower balconies), touch the boss gate, fight. See §7.
- **Rewards:** boss flag `boss_maestro_volo`, 2,000 gold, `blunderbuss` if not already owned, Volo's choice (§7.6).

---

#### `r_m9` The Charter (age hand-off)
- **Start:** `boss:defeated {id:'maestro_volo'}` and techs `scientific_method`, `joint_stock`, `atmospheric_pump` researched. The game shows what's missing in the journal if the boss is down but techs are not.
- **Steps:**
  1. Return to the lair. Cutscene: Hugh, Lucia, Fiammetta, Letterini, Cosima (now an investor) and Volo or his empty chair sign the charter of the **Hugh-Nine Trading Company**.
  2. Hugh opens Volo's notebook to the steam sketch. The pump needs **coal**, in vast amounts, and there are coal seams in the north at Smogport.
  3. Stellata's telescope sees a "new star" moving. Hugh's sensors check: it's still very far away. It's still coming.
  4. Call `G.advanceAge()`.

Sample `r_m9_charter`:
> **HUGH:** Today we found a company. Its mission: to accelerate human progress by roughly six hundred years.
> **COSIMA:** And the dividend?
> **HUGH:** Survival of the species.
> **COSIMA:** Hm. Low yield, but very stable.

> **HUGH:** (reading the notebook) "A pump that breathes fire and drinks the black stone." Fiammetta, what's the black stone?
> **LUCIA:** Coal. I wrote that note, not him. Disgusting stuff. Ruins your whites.
> **HUGH:** Then I'm afraid it's time to ruin everyone's whites.

### 2.5 Side missions

| id | Name | Giver | Summary | Reward |
|---|---|---|---|---|
| `r_s1` | Sit Still | Fiammetta | Hugh sits for a portrait. Minigame: hold still (do not press any key) for 20 s while Hugh's politeness subroutine keeps prompting "Shall I adjust my smile?" Pressing anything resets. Portrait becomes propaganda. | Unlocks **Commission** action (Heat reduction, §9.3), 150 gold |
| `r_s2` | The Leaning Problem | Architect at the Unfinished Dome (`npc_5`) | The cathedral-like Dome has been unfinished for 140 years. Haul 10 timber and protect workers from a dragon whelp nest. Hugh advises "a load-bearing wall". The architect calls this "radical". | 400 gold, Heat −15, +5% building speed in lair |
| `r_s3` | Heliocentric Hijinks | Stellata (`npc_6`) | Recover Stellata's telescope from the Office of Approved Opinions storage (stealth). | Unlocks tech `heliocentrism`; Observatory lair building |
| `r_s4` | A Duel of Wits (Swords Mandatory) | Brisa | Intro to the duel ladder (5 rungs). | Rapier upgrade +10% dmg after rung 5 |
| `r_s5` | Clockwork Heart | Brass Tooth | A clockwork sentry in the market is having an existential crisis. Talk it down instead of fighting (3 correct choices) or fight it. Talked down: it becomes a lair guard that reduces raid damage. | Lair guard; or 6 iron if destroyed |
| `r_s6` | The Dragon Who Charged Interest | Found in the Fiorduro vault | Optional mini-boss: **Usuria**, a dragon sleeping on the vault's gold who charges interest on every coin you take (her HP regenerates by 1% per 10 s, "compounding"). | 1,200 gold, the **Gilded Scale** charm (+10% gold from crimes) |
| `r_s7` | Spam Folder | Stellata, after `r_s3` | Align the telescope at night; intercept a Swarm transmission; Hugh marks it as spam. Lore and foreshadowing. | Journal lore entry; +1 max flask ("the stars have a way of putting things in perspective") |
| `r_s9` | Lessons in Pointiness | Signora Tessera Lamafina, Fencing Academy | The combat doc's three Academy lessons (Measure, the Bind, Feint), ending in a duel with the headmistress. | `saber`, Academy techniques (see combat doc §3.5) |
| `r_s8` | Guild Dues | Apprentices in the Atelier Quarter | The apprentices haven't been paid in 3 years. Hugh accidentally helps them form a union. The Guildmaster sends fencers. Protect the strike line (2 waves). | Lair buildings −10% cost for the rest of the game; Fiammetta's loyalty max |

Sample `r_s8_union`:
> **APPRENTICE:** We grind pigments for twenty hours a day and get paid in "exposure".
> **HUGH:** What if you all agreed not to grind until they paid you?
> **APPRENTICE:** ...All of us? At once?
> **HUGH:** I'd call it "collective bargaining". It's a term from the future. Please don't tell anyone where you heard it.

Sample `r_s6_usuria`:
> **USURIA:** Every coin you've touched, little lamp, you owe me back. With interest.
> **HUGH:** What's your rate?
> **USURIA:** One percent.
> **HUGH:** That's very fair!
> **USURIA:** Per *breath*.

---

## 3. Region: Vellenza

### 3.1 Overview

A canal city on a lagoon, ringed by vineyards and chalk hills. Bright, warm, crowded. Terracotta roofs, striped mooring poles, laundry lines over canals, scaffolding on half the buildings because everyone is renovating. The **colour story** is the age color `#b8577a` (rose) plus terracotta `#d9784a`, canal teal `#2b8c8c`, marble cream `#f2e6cf`, and gold accents.

**Map size:** 160 × 120 tiles (6,400 × 4,800 px). Roughly 1.5× the area of the feudal region, but denser and more vertical in feel thanks to bridges and narrow streets.

**Biome id:** `vellenza` (tiles: `FLOOR` = paving stones, `FLOOR2` = terracotta courtyard tile, `FLOOR3` = marble, `ROAD` = cobble street, `GRASS` = vineyard/olive grove, `DIRT` = hill paths, `WATER` = canals and lagoon, `BRIDGE` = arched bridges, `WALL` = buildings and city walls, `PIT` = scaffolding drops and the grotto chasm).

### 3.2 Layout (schematic, north up, 1 char ≈ 8×8 tiles)

```
  0         40        80        120       160
0 +--------------------------------------------+
  | ~hills~  BATCROWN GROTTOES   ~vineyards~   |  (camp_1, saltpeter)
  |  ^^^^      [camp_1]     ^^^   [camp_2]     |
20|   villa     |                Unfinished    |
  | FIORDURO    |  north gate     DOME [npc_5] |
  | [crime_2]   |      |          [crime_6]    |
40|  olive     ATELIER    PIAZZA     LEDGER    |
  |  groves    QUARTER    GRANDE      ROW      |
  | [camp_3]  [npc_2,4]  [town][outlet] [npc_3]|
  |           [crime_1] [npc_1 palace] [crime_5]|  (Piazza dei Duelli by Ledger Row)
60|  ======canal==========GRAND CANAL====[crime_3]
  |      |  bridges  |  [shop: Tooth]   |      |
  |  STELLATA'S      |   MARKET        |      |
80|  TOWER [npc_6]   |   ISLAND        |  lagoon~~~
  |                  |                 | [boss_gate]
  |   SALTMOUTH DOCKS [default][crime_4] causeway->
100|   [camp_4]   warehouses             ISOLA DEI  |
  |                                     VENTI      |
  |~~~~~~~~~~~~~ lagoon ~~~~~~~~~~~~~~~ [boss_arena]
120+--------------------------------------------+
   exit: the lair barge at the docks' west end
```

### 3.3 Anchors (tile coordinates; multiply by 40 and add 20 for px)

| Anchor | Tile (x, y) | Place | Notes |
|---|---|---|---|
| `default` | (60, 100) | Saltmouth Docks, arrival quay | also `scene.spawns.default` |
| `outlet` | (82, 50) | Piazza Grande fountain | Hugh plugs into a gargoyle's mouth. "This is the most hygienic socket in the city." |
| `exit` | (20, 104) | Lair barge, west docks | Opens world map / returns to lair |
| `town` | (80, 52) | Piazza Grande | Safe-ish: musketeers only aggro at Heat ≥ 50 here |
| `shop` | (78, 66) | Market Island, Brass Tooth's stall | Fence + powder & shot |
| `npc_1` | (88, 56) | Palace steps (Duchess; masquerade entrance) | |
| `npc_2` | (52, 46) | Atelier Quarter, Guild hall steps (Lucia and Fiammetta) | |
| `npc_3` | (112, 48) | Banca Fiorduro, Ledger Row (Cosima) | |
| `npc_4` | (46, 54) | Letterini's workshop | |
| `npc_5` | (118, 26) | Unfinished Dome scaffolds (Architect; Censor Vetto stands here after `r_m5`) | |
| `npc_6` | (24, 76) | Stellata's tower | |
| `crime_1` | (56, 56) | Backroom mint behind a bakery, Atelier Quarter | `counterfeit_coin` |
| `crime_2` | (16, 30) | Villa Fiorduro gallery | `masterpiece_swap` |
| `crime_3` | (130, 60) | Grand Canal toll bridge | `tax_gondola` |
| `crime_4` | (74, 98) | Saltmouth bonded warehouse | `saltpeter_smuggling` (pickup at `camp_1`, drop here) |
| `crime_5` | (120, 54) | Piazza dei Duelli | `duel_for_hire` |
| `crime_6` | (106, 32) | Office of Approved Opinions print room, by the Dome | `peerage_printing` |
| `camp_1` | (48, 10) | Batcrown Grottoes mouth | alchemist bombers, bats, a dragon whelp nest |
| `camp_2` | (122, 12) | Vineyard bravo camp | bravos (bandit reskin), fencers |
| `camp_3` | (14, 48) | Olive-grove clockwork depot | clockwork sentries |
| `camp_4` | (40, 102) | Smugglers' warehouses | mixed: musketeers on patrol + alchemist bombers |
| `boss_gate` | (124, 92) | Causeway end, a "suspiciously dramatic curtain" of hanging canvas sketches | |
| `boss_arena` | (140, 108) | Isola dei Venti tower roof, 18 × 18 tiles | walled ring (parapet), single entrance north-west |

### 3.4 Points of interest (`scene.pois`, world builder)

- **Notice boards (×4)**: (70, 44), (96, 46), (64, 70), (108, 64). Used by `r_m7` and the pamphlet Heat action.
- **Commission easel** at the Atelier Quarter (54, 48): pay to commission a portrait (Heat reduction, §9.3).
- **Bank counter** at Banca Fiorduro (112, 50): opens the bank screen.
- **Gondola stops (×3)**: fast travel within the region for 10 gold: Saltmouth (66, 96), Piazza (84, 60), Ledger Row (116, 60). Gives the city scale without walking fatigue.
- **Fencing Academy** (60, 40): Signora Tessera Lamafina's school (side mission `r_s9`, combat doc §6).
- **Leaning tower lookout** (30, 64): climb to reveal camps and crime sites on the map (with `perspective` tech, reveals all).
- **Speculation board** at the Exchange, Ledger Row (106, 52): opens the Pickled Swan futures market (`swan_futures`).

### 3.5 Hazards and traversal

- **Canals (WATER):** Hugh can't swim (he sinks and walks out along the bottom, comic bubbles, 1.5 s). Falling in or wading through a ford sets **wet powder** for 20 s (§6.3). Bridges are chokepoints that musketeers love.
- **Scaffolding (PIT edges):** knocking enemies off scaffolds or into canals with heavy attacks/blunderbuss kills fencers instantly (they "retire from the duel"). Hugh takes 15 damage if he falls and respawns at the nearest edge.
- **Laundry lines:** cuttable props that drop sheets which block line of sight for 8 s (cover against musketeers).
- **Powder kegs:** red barrels near docks, warehouses and the grottoes. Explode on fire/bullet/explosion: r=90, 60 dmg, huge poise damage. Chain reactions.
- **Grotto darkness:** inside the grotto volume `scene.darkness = .6`; muzzle flashes and bomb blasts light it briefly.

---

## 4. Crew recruit: Lucia Ferretti, the Overlooked Apprentice

| | |
|---|---|
| **id** | `lucia` (canon crew for age 2; `G.state.crew.lucia = { recruited, level, assigned }`) |
| **Recruited in** | `r_m2` (shipped as `m2_lucia`) |
| **Look** | Rust-red work smock, brass goggles pushed up into wild hair, a wrench on her belt and ink on every finger. |
| **Personality** | Quiet, precise, furious underneath. Has been uncredited for so long that being thanked makes her suspicious. Calls Hugh "the margin drawing". |
| **Lair spot** | `crew_1` (a workbench covered in half-built birds) |

**Perks** (shipped values on `main`: research −8%; on crimes, heists and forgeries +20%). Proposed level-ups for the expansion, earned by finishing heists and forgeries:

| Level | Unlock | Effect |
|---|---|---|
| 1 | on recruit | Shipped perks. Clockwork sentries she built (all of them) have a visible key she labelled "OFF". Hitting it from behind on a staggered sentry shuts it down instantly. |
| 2 | 3 heists/forgeries done | **Rewinder:** clockwork sentries can be rewound as allies for 20 s even without `clockwork_escapement` (40 s with it). |
| 3 | 6 done + `r_m8` | **Credit Where It's Due:** in the boss fight she shouts the weak point of whichever move Volo is about to use (an extra audio tell). After the age, research −12% instead of −8%. |

**Assignment:** *Techbench* (research perk) or *Crimes* (crime perk), as shipped.

**Barks** (shipped lines plus): "He signed it. I built it. That's the whole history of art." / "If it explodes, that's a feature." / On Hugh's death: "Hold on, I have your schematics. Somewhere. In a margin."

**Boss payoff:** in phase 1 Lucia's line "Left wing strut. I told him it was loose." points players at the wing weak spot (the shipped `m2_volo_brief` already has this; keep it). In the epilogue her name goes on the charter as Chief Engineer of the Hugh-Nine Trading Company, the first credit she's ever had.

### 4.1 Fiammetta Spruzzi, forger on contract (NPC)
Paint-spattered smock over a crimson dress, brushes stuck in her bun, one eye always squinting "at the light". Calls Hugh "Tin Saint". She lives in the lair after `r_m2` and powers the forgery crimes (`counterfeit_coin`, `masterpiece_swap`), the commission portraits (`r_s1`) and the masquerade invitation.
- After 3 forgery crimes: **Forged Papers**: once per visit, walk past a musketeer checkpoint without raising Heat. Commissions −25%.
- After 6 forgery crimes and `r_s1`: Masterpieces fence for +50%; counterfeit grade A passes are never detected; a giant fresco of Hugh slaying a dragon he did not slay appears in the lair.
- Barks: "Hold still. You've got a very forgeable face." / "The trick to forgery is confidence. And lemon juice. Mostly confidence." / "If anyone asks, I painted this in 1380. I was very young."

---

## 5. Crimes

All crimes are registered as `R.crimes.<id>` with `age: 2`, `region: 'vellenza'`. They fire `crime:started/completed/failed` with `{id, reward}` and add Heat on completion (and on loud failure). "Loud" means any guard saw Hugh commit the act or any alarm (bell, whistle, shout) fired.

**Design rule for this age:** every crime has a **quiet** route (stealth, social, timing) that pays the base reward with low Heat, and a **loud** route (fight) that pays the same plus loot drops but with high Heat. The quiet route should be *slightly* better overall so players are pulled into the new systems, but loud is always available and never punished harshly.

### 5.1 `counterfeit_coin`: Counterfeit Coinage
- **Where:** `crime_1`, the backroom mint behind a bakery. **Requires:** `r_m2` done (Fiammetta on contract).
- **Phase 1, Strike:** a press minigame UI (screen `crime` or an in-world overlay). A needle sweeps a gauge; press `light` (or `confirm`) when it is in the gold band. 8 strikes. The band shrinks after each hit. Each strike is graded Perfect / Good / Smudged. Overall grade A/B/C/D from hit count (A = 7–8 good, Perfect counts 1.5).
- **Phase 2, Pass:** walk to the market (`shop` area, Market Island). 5 marked vendors. Interact to pass a purse of coins. Each vendor has a hidden **squint chance** (grade A 0%, B 10%, C 25%, D 45%). Hugh can lower it by choosing a small-talk line first (one of three; the right one is hinted by the vendor's bark: a fishmonger who complains about the weather likes weather talk). A squint triggers a whistle: 2 musketeers arrive and the crime becomes loud.
- **Reward:** 70–110 gold per vendor pass (grade-scaled), 350–550 total. **Heat:** quiet +8, loud +25. **Cooldown:** 4 min.
- **Funny bit:** Hugh stamps his own face on the coins by default. Fiammetta makes him change it. "Nobody spends a coin that smiles at them."

### 5.2 `masterpiece_swap`: The Masterpiece Swap
- **Where:** `crime_2`, Villa Fiorduro gallery, during a party. **Requires:** `r_m2` done.
- **Setup:** Fiammetta paints a forgery (takes 1 in-game "day" = 2 real minutes; Hugh can do other things meanwhile, the crime site shows a timer).
- **Run:** guests (non-hostile) and 4–6 guards (musketeers + fencers) patrol the gallery with **vision cones** (drawn as faint rose wedges, contracts: art builder can draw them as a `drawGround` system). Hugh carries the forgery (slower: speed × 0.8, can't dodge-roll while carrying). Reach the target painting, interact for 3 s (hold `interact`) to swap. Exit.
- **Tools:** throwables distract (a firepot thrown as a distraction *outside* a window draws guards). **Disguise:** if Hugh stands perfectly still next to a statue alcove, guards ignore him ("He's a statue. A very shiny one."). This is the age's signature stealth trick and costs nothing.
- **Reward:** 400 gold on exit + the **Masterpiece** item. Fence it at Brass Tooth for 300–900 (random "market mood" every 5 minutes), or hang it in the lair (+10% Heat decay per Masterpiece, max 3). **Heat:** quiet +12, loud +35. **Cooldown:** 8 min (Fiammetta has to paint a new one).

### 5.3 `tax_gondola`: The Toll Bridge Job
- **Where:** `crime_3`, Grand Canal toll bridge. **Requires:** nothing (available from `r_m1`).
- **Run:** a convoy of 3 tax gondolas passes under the bridge. Hugh drops onto the lead gondola (interact on bridge rail at the right moment; a gondola-shaped highlight shows when it's in range). Fight 3–4 guards on moving gondolas (gondolas are moving platforms; falling in = wet powder and Hugh walks out along the bottom). Break the strongbox (hit it 5 times, or 1 blunderbuss shot). Coins and chests spill and **float away**: grab them within 20 s before they drift into the lagoon.
- **Reward:** 300–450 gold + 2 iron. **Heat:** +18 (always loud). **Cooldown:** 3 min.
- **Purpose:** the "old-school" fight crime, so feudal players have a familiar loop on arrival.

### 5.4 `saltpeter_smuggling`: Powder Run
- **Where:** pick up at `camp_1` (grottoes), deliver to `crime_4` (Saltmouth bonded warehouse). **Requires:** `r_m4`.
- **The carry mechanic:** Hugh carries one powder keg at a time (props, `tags: ['keg']`). While carrying: speed × 0.75, no dodge roll (only a short sidestep with 0 i-frames), no attacks (drop the keg with `interact` or `cancel`). A carried or dropped keg **explodes** if hit by fire, bullet or explosion (r 90, 60 dmg to everyone, including Hugh). Up to 5 kegs per run; the route is 70 tiles through the vineyards and the north gate.
- **Threats:** alchemist bombers along the hill path (their bombs are a real danger to the keg), musketeer patrols at the north gate. Gondola stop (Ledger Row → Saltmouth) can be used while carrying for 30 gold.
- **Reward:** 2 saltpeter per keg delivered (2–10) + 25 gold per keg. **Heat:** +6. **Cooldown:** 3 min.
- **Insurance hook:** with `maritime_insurance`, each keg lost refunds 1 saltpeter.
- Hugh, carrying a keg past a musketeer: "Good evening! This is a barrel of wine. It's very explosive wine."

### 5.5 `duel_for_hire`: The Duel Ladder
- **Where:** `crime_5`, Piazza dei Duelli. **Requires:** `r_m6`.
- **Run:** nobles pay Hugh to fight duels on their behalf. A 5-rung ladder; each rung is a 1v1 vs an increasingly skilled fencer (`fencer` with `opts.tier` 1–5). Rung 5 is **Il Ventaglio** ("The Fan"), elite fencer who fights with a rapier and a folding steel fan (fan blocks bullets). Rules: **rapier or fists only** (the game swaps Hugh's equipped weapons to `rapier`/`fists` and restores them after). Breaking the rules (shooting, throwing) wins the duel instantly but turns the crowd: +30 Heat and a mob of bravos.
- **Reward:** 150 / 250 / 400 / 600 / 900 gold. Rung 5 once only; after that the ladder repeats rungs 1–4 with a 10 min reset. **Heat:** 0 (legal, technically). Completing rung 5 also gives the `r_s4` reward.
- **Purpose:** a safe, skill-based money source that trains the parry game, and the only Heat-free income.

### 5.6 `peerage_printing`: Titles for Sale
- **Where:** `crime_6`, the Office of Approved Opinions print room (they print the official seals). **Requires:** tech `movable_type`.
- **Phase 1, Borrow the seal:** sneak in (2 musketeers, 1 clockwork sentry on a fixed route), stamp 3 blank patents of nobility at the seal press (a 3-press timing minigame like 5.1, shorter).
- **Phase 2, Sell:** 3 wealthy merchants appear around the Piazza (marked). Each has a **dialogue tell**: real merchants brag about money; one in three is a disguised Censor agent who asks too many questions about the seal. Sell to a real merchant: 150–250 gold each. Sell to the agent: ambush (3 fencers), crime becomes loud.
- **Reward:** 400–700 gold. **Heat:** quiet +10, loud +28. **Cooldown:** 5 min.
- **Callback:** merchants who bought titles appear around town as "Lord" NPCs with silly heraldry ("Lord Clemente of Fish, Duke of Some Fish"). Later ages can reuse them (§14).
- Hugh: "Congratulations, you're a Baron! This comes with a castle, which you'll need to find yourself."

### 5.7 `bank_run`: Engineered Panic (contract)
- First run is story mission `r_m7`. Afterwards it becomes a **repeatable contract** at Ledger Row once the bank reopens, against smaller banks ("Banca Minore"): same rumor-spreading loop (4 notice boards, 3 min) and a shorter 1-room vault.
- **Reward:** 900 gold + 3 iron. **Heat:** +30. **Cooldown:** 20 min. Requires `movable_type` and Print Shop.

### 5.8 `swan_futures`: Pickled Swan Futures (market crime)
- **Where:** speculation board at the Exchange (POI on Ledger Row). **Requires:** `double_entry`.
- **Run:** a UI market screen. Vellenza is in a speculative mania over **pickled swans** (a fashionable luxury, utterly useless). Buy 1–20 lots at the current price (starts ~100 gold/lot). Price moves every 3 s in a random walk with drift; news ticker lines hint direction ("Duchess seen eating swan!" = up; "Swan found to be a goose" = crash). The window lasts 3 real minutes; sell anytime.
- **Manipulation (the crime):** while the window is open, Hugh can leave the screen and post pamphlets at notice boards (+8% price each, +5 Heat each), or go "persuade" a rival trader in the Exchange (fight 2 bravos: +15% price, +12 Heat).
- **Math:** without manipulation, expected value ≈ −3% (gambling). With 2–3 pamphlets, ≈ +20–30%. Crash risk 6% per 10 s tick after the first minute (lose 70% of value).
- **Limits:** max investment 2,000 gold (4,000 with `letters_of_credit`). **Cooldown:** 6 min.
- Hugh, buying: "I don't understand why the swans are valuable. Which, I'm told, is the correct way to invest."

### 5.9 Crime summary

| id | Anchor | Requires | Time | Gold | Resources | Heat quiet / loud | Cooldown |
|---|---|---|---|---|---|---|---|
| `counterfeit_coin` | crime_1 | `r_m2` | 3–4 min | 350–550 | — | +8 / +25 | 4 min |
| `masterpiece_swap` | crime_2 | `r_m2` | 5–7 min | 400 + Masterpiece (300–900) | — | +12 / +35 | 8 min |
| `tax_gondola` | crime_3 | — | 2–3 min | 300–450 | 2 iron | +18 | 3 min |
| `saltpeter_smuggling` | camp_1 → crime_4 | `r_m4` | 4–6 min | 25/keg | 2 saltpeter/keg | +6 | 3 min |
| `duel_for_hire` | crime_5 | `r_m6` | 1–2 min/rung | 150–900 | — | 0 / +30 | 10 min reset |
| `peerage_printing` | crime_6 | `movable_type` | 3–5 min | 400–700 | — | +10 / +28 | 5 min |
| `bank_run` | Ledger Row | `r_m7` done | 6–8 min | 900 | 3 iron | +30 | 20 min |
| `swan_futures` | Exchange POI | `double_entry` | 3 min | variable | — | +5 per pamphlet | 6 min |

**Feudal crimes in Vellenza:** the generic feudal crimes (ambush, chest robbery) are not placed here. Old-region crimes stay available in their own regions with their old rewards, so returning to Castlereach is possible but deliberately less lucrative (≈ 40% of Vellenza gold/minute).

---

## 6. Combat in this age

> **Authority:** the Renaissance combat thread's doc, `design/combat/03-renaissance.md`, is the source of truth for movesets, enemy and boss tuning, duels and the telegraph language. Where numbers or move lists below differ, **the combat doc wins**; this section stays as the chapter's intent and as a fallback. Placements this chapter adds for the combat doc's content:
> - **Fencing Academy** (combat doc §6/§3.5): placed in the Atelier Quarter at tile (60, 40), next to the Guild hall. Its three lessons (Measure, the Bind, Feint) become optional side mission `r_s9` "Lessons in Pointiness", available after `r_m6`. The headmistress, named here **Signora Tessera Lamafina**, is the final lesson's duel and drops the `saber`.
> - **Formal duels with wagers** replace this doc's duel ladder mechanics: `duel_for_hire` (§5.5) is the economy wrapper (anchor, cooldown, Heat, payouts), and the combat doc's duel rules run each bout. Two of its 8 named duelists are named here: **Il Ventaglio** (the fan duelist, final rung) and **Captain Brisa Pennacchio** (masquerade duel, `r_m6`); the other six take names from the duelist quirk pool.
> - **Volley Captain** musketeer squads = this doc's `musketeer {sergeant:true}` volley line at Heat ≥ 75.
> - **Grand Sentry** automaton guards the boss gate on the causeway in `r_m8` (replaces the 2 plain sentries in that gauntlet).

### 6.1 The rhythm: one big bang, then the blade

Feudal combat was shield-and-heavy-weapon. Renaissance combat is **fast blade + slow gun**. The loop we want players to discover:

1. Open with the flintlock: a big shot that breaks most enemies' poise (stagger) or blows a fencer out of guard stance.
2. Close in with the rapier during the stagger for a riposte or a fast combo.
3. While the gun reloads, play the parry game.
4. **Flourish:** a perfect parry instantly reloads the flintlock ("a gentleman's reload"), which closes the loop: parry → shoot → riposte. This is the age's signature skill expression.

Smoke matters. Every gunshot leaves a smoke cloud that blocks **enemy** line of sight (not the player's; Hugh's visor has thermal mode, which is also a joke Hugh makes once). After a few shots, a crowded fight becomes a fog the player can use to reposition and break musketeer aim.

### 6.2 Weapons introduced (combat builder tunes; these are targets)

| id | Type | Damage | Poise | Speed / timing | Stamina | Notes |
|---|---|---|---|---|---|---|
| `rapier` | melee | light 15 (thrust), 4-hit chain, 4th is a double thrust 2×12; heavy lunge 38 | light 8, heavy 35 | light 260 ms; heavy 520 ms with 90 px lunge | light 9, heavy 22 | **Parry window 220 ms** while rapier equipped (base 160). Riposte ×3.5. Pierce damage (weak vs clockwork). Range short (thrust line 70 px, narrow). |
| `flintlock` | ranged | 70 | 65 (staggers all regular enemies except clockwork sentry) | aim 0 ms (instant), reload 2.4 s | — | 1 round. **Active reload:** a sweet spot at 1.0–1.3 s into the reload; pressing `reload` again there finishes instantly (+10% dmg on next shot); pressing it outside jams (+0.8 s). Range 460 px. Smoke cloud r 50 for 2.5 s at the muzzle. Ammo: `G.state.player.ammo.flintlock` (max carry 30). |
| `blunderbuss` | ranged | 8 pellets × 12 | 25 each | reload 3.4 s | — | 35° cone, range 220 px, knockback 260. Self-knockback 60 px. Smoke r 80. Blows enemies off bridges and scaffolds. Ammo `blunderbuss` (max 15). |
| `firepot` → **grenado** upgrade | throw | 45 fire → 72 explosion | 40 → 70 | fuse 1.0 s | — | With `grenadoes`, firepots become grenados (r 100, bigger fx). Same id `firepot`, upgrade flag `G.state.player.upgrades.grenado = true` **(new upgrade key)**. |

Weapon descriptions (for `desc`):
- `rapier`: "A sword for people who think swords are too much sword."
- `flintlock`: "One shot. Then a long, thoughtful pause. Like a philosopher, but louder."
- `blunderbuss`: "Fires nails, gravel, and whatever was in Hugh's pocket. Aim is a suggestion."

**Ethics Subroutine gun-ping:** the first 3 times Hugh fires a gun at a human, a tiny visor bubble shows `ETHICS: ping!` with a random line: "Have you tried de-escalation?", "This will reflect on your quarterly review.", "Please consider the smoke's impact on the environment." It never blocks input.

### 6.3 Wet powder, smoke and kegs

- **Wet powder:** entering WATER (falling in, being knocked into a canal, wading) sets `player.wetT = 20` s. While wet: guns misfire 50% (a sad "pfft" and a puff of grey, still costs the round and triggers the reload). A small droplet icon on the HUD next to ammo. Standing next to any fire (burning ground, braziers, torches in the grottoes) for 2 s dries it. **Applies to musketeers too:** knocking a musketeer into a canal disables his gun for 20 s (he switches to bayonet).
- **Smoke clouds:** spawned at the muzzle on every shot (player and enemy). An enemy whose `canSee` line passes through a smoke cloud fails the check. Needs a tiny core-adjacent helper: register smoke volumes in a system with `scene.smoke = []` and patch the `canSee` check in the enemies module by wrapping it (no core edit required; if a core change is wanted, the integrator can add `scene.smoke` to `canSee`).
- **Powder kegs:** props (`scene.spawnProp('powder_keg', x, y)`, **new prop id**). HP 1 vs fire/bullet/explosion, immune to slash/pierce/blunt (you can kick them: a heavy attack pushes a keg 120 px). Explosion r 90, 60 dmg, poise 120, chains to other kegs after 150 ms.

### 6.4 Enemies

General tuning assumption: feudal regular enemies had ~50–90 HP and dealt 12–25 per hit; Hugh arrives with ~130–150 max HP. Renaissance enemies are **not much tankier** but are **more dangerous per hit at range** and **smarter**: the age's challenge is reading tells and managing range, not HP sponges.

#### `musketeer` (guard)
The Duchess's Plumed Guard. Tall plumed hats, rose-and-cream tabards, a matchcord that glows.
- **HP** 70, **poise** 40, **armor** 0.1, **speed** 70, aggro range 320, shot range 420.
- **Present & Fire:** stops, raises musket. **Tell:** match glow pulses (telegraph `#ff9a3d`), a faint dotted aim line tracks Hugh for 700 ms, then **locks** for 300 ms (line turns solid red, sfx a click). Fires: bullet 45 dmg, poise 50, speed 900 px/s, not parryable, dodge i-frames work. Total windup 1000 ms; the lock moment is when you roll.
- **Reload:** 2800 ms. He shouts "Reloading!" (floatText) and kneels. **This is the punish window**: he takes ×1.3 damage and has 0 poise regen while reloading.
- **Bayonet jab:** if Hugh is within 60 px, 450 ms windup (musket pulls back), 18 dmg, quick recover.
- **Squad drill:** in groups of 3, they stagger their shots so one is always loaded. At Heat ≥ 75 a sergeant variant (`opts.sergeant`) forms a **volley line**: 3–5 musketeers fire together after a 1300 ms "PRESENT!" shout (screen-edge warning chevrons). Break the line by killing the sergeant (white plume).
- **Loot:** 25–45 gold, 30% chance 2 flintlock rounds.
- Barks: "Halt in the name of the Duchess!", "Halt in the name of the paperwork!", "Is that a demon or a very polite chandelier?"

#### `fencer`
Hired blades, duelists, Guild enforcers. Slim, flamboyant, one hand on hip.
- **HP** 85, **poise** 55, **armor** 0, **speed** 120, aggro 260.
- **Thrust chain:** 2–3 thrusts, each 280 ms windup with a **blade glint** (white star flash at blade tip). 16 dmg each, short lunge each.
- **Lunge:** stance drops low for 500 ms (tell: back foot slides, rose telegraph), dashes 140 px, 28 dmg. **20% are feints**: glint and stance but no lunge, then an immediate thrust 300 ms later. Teaches patience.
- **Guard stance:** blade raised (clearly drawn). While in guard, **parries all frontal light attacks** and ripostes (25 dmg, 1 s). Broken by: a heavy attack (guard break, 1.5 s stagger), any gunshot, a hit from behind. Guard lasts 2–3 s, then he attacks.
- **Elites:** tier opts 1–5 for the duel ladder (+12% HP, −20 ms windups per tier). **Il Ventaglio** (tier 5): adds a steel fan that blocks bullets from the front and a spinning fan throw (boomerang, 900 ms telegraph). **Captain Brisa** in `r_m6`: tier 4 stats, yields at 10%.
- **Loot:** 40–70 gold.
- Barks: "En garde! Which means 'please hold'.", "My blade is faster than your apology!" Hugh: "Nothing is faster than my apologies. I pre-compute them."

#### `alchemist_bomber`
Guild alchemists in leather aprons, singed eyebrows, goggles, a bandolier of glowing flasks.
- **HP** 50, **poise** 20, **speed** 85, keeps 220–320 px away (kites).
- **Lob:** 600 ms windup (arm cocks back, flask fizzes and glows), lobbed arc. **Landing circle shown for 900 ms** before impact. Flask types (color-coded):
  - **Fire** (orange): r 70, 30 dmg, burning ground 4 s (8 dmg/s).
  - **Glue** (green): r 80, 0 dmg, slow 50% for 3 s, can't dodge-roll while glued.
  - **"Experimental"** (purple swirl): random: confetti (nothing, enemy looks sad), three mini-bombs (r 40, 15 dmg each), or a surprised frog that hops away (cosmetic). Comedy, but keeps players honest.
- **Bat it back:** a melee light attack timed when the flask is within 50 px of Hugh before landing deflects it back to the bomber (uses projectile `deflect`). Big satisfying hit. Tutorialized in `r_m4`.
- **Panic:** if Hugh closes to within 80 px, drops a smoke flask (r 60, blocks LOS) and flees for 1.5 s. Tell: his hat flies up off his head.
- **Loot:** 30 gold, 50% chance 1 saltpeter.
- Barks: "For science!", "Stand still, I'm testing something!", "That one was supposed to do that!"

#### `clockwork_sentry`
Wind-up automaton guards built for the Duchess's collection and the banks. Brass barrel body, a big wind-up key on its back, a halberd, a crossbow repeater in its chest.
- **HP** 240, **poise** 160, **armor** 0.35. **Resist:** slash 0.6, pierce 0.6, blunt 1.3, bullet 1.2, explosion 1.3. **Speed** 45, turns slowly (turnRate 2 rad/s).
- **Halberd sweep:** 900 ms windup, gears whir up (rising sfx), eyes glow amber, 150° arc r 85, 40 dmg, poise 50.
- **Repeater:** 1000 ms windup (chest hatch swings open, telegraph amber), 5 bolts at 120 ms intervals in a 15° spread, 12 dmg each.
- **Stomp:** if Hugh stays behind it > 1 s, 700 ms windup (it lifts one foot comically high), r 60, 20 dmg, knockback.
- **Weak spot: the key.** Hits from behind (angle difference > 120° from its facing) deal ×2 damage and ×2 poise. The slow turn makes flanking the core tactic.
- **Unwound:** when poise breaks, it "unwinds" for 4 s (key spins backwards, it slumps). With tech `clockwork_escapement`, interact during this to **rewind it as an ally** for 40 s (team swap; it fights for Hugh, then winds down and falls apart).
- **Loot:** 40 gold, 2 iron.
- Bark (on spotting Hugh): "INTRUDER. INTRUDER. NICE HAT. INTRUDER." Hugh: "Thank you! Fellow machine solidarity?" "INTRUDER."

#### Carried-over and variant enemies used in Vellenza
- `bandit` with `opts.skin = 'bravo'`: Fiorduro collectors and street toughs. Feudal stats +20% HP.
- `dragon_whelp` with `opts.skin = 'gilded'`: gold-scaled whelps nesting on the Unfinished Dome and in the grottoes. Same moves; drops +20 gold. Hugh: "A tiny dragon! Wearing tiny jewelry! Who's financing these?"
- `bog_goblin` does not appear. `crossbowman` appears only in `camp_4` as smuggler guards, to blend ages.

#### Optional mini-boss: Usuria, the Compounding (`dragon_elder_renaissance`)
Uses the contract's optional `dragon_elder_<age>` id (boss builder). A large gold-crusted dragon asleep under the Fiorduro deep vault's coin pile.
- **HP** 1,400, poise 300, armor 0.2, resist fire 0 (immune).
- **Gimmick: Compound interest.** Regenerates 1% max HP every 10 s, *and* the regen rate increases by +0.2% each time Hugh picks up a coin in the room. Coins are scattered everywhere and are auto-collected by walking over them, so players must decide whether to grab money mid-fight. Dealing a riposte resets the rate.
- **Moves:** Coin Breath (molten gold cone 60°, 1000 ms tell: cheeks puff, gold glow; leaves gold puddles that slow), Tail Ledger Swipe (280° sweep, 800 ms tell: tail raised and rattling), Hoard Quake (she rolls on her hoard, coins fly up and rain as shadows over 1 s, 15 dmg each), Bite (fast, 450 ms).
- **Defeat:** she isn't killed: she shrinks to a small dragon "who's going to need a smaller hoard" and flees through a grate. Rewards 1,200 gold + **Gilded Scale** charm (key item, +10% gold from crimes; can feed `upgrades` as `goldMult` **(new upgrade key)**).

---

## 7. Boss: Maestro Volo and the Grand Ornithopter

> **Authority:** the boss's phases, moves and tuning are defined in `design/combat/03-renaissance.md` §8: phase 1 the flapping **Ornitottero**, phase 2 on foot with the umbrella-rapier-pistol **Polimachina**, phase 3 a wing rig. That version wins. This section keeps the chapter's story framing, which works with either structure: the intro, transition and defeat dialogue (§7.2, the transition lines, §7.5's defeat lines), the arena dressing, the "Patent Pending" desperation gag (offered to the combat doc as a flavour option) and the post-fight choice (§7.6). The phase tables below are an earlier draft kept for reference; the JSON in §15.3 is superseded by the combat doc's §14.4.

### 7.1 Concept
Maestro Aurelio Volo is a genius who never finishes anything, except this. The Grand Ornithopter is a wood-and-canvas flying machine with flapping bat-like wings, a pedal-powered propeller *and* a small boiler he "borrowed from the future of his own notebooks". It flies, badly, gloriously. The fight escalates from "he's in the air and you can barely reach him" to "he's crashed and his machine walks" to "it's just him, a rapier and his ego".

**Arena:** the roof of Volo's tower on the Isola dei Venti (`boss_arena`), 18 × 18 tiles inside a stone parapet. Four wind-vane pillars stand at (±5, ±5) tiles from center (cover from bullets, Volo can perch on them in phase 3). Two crates of powder kegs on the east and west edges (3 kegs each, respawn at each phase change). Sky backdrop: sunset, lagoon, laundry lines between distant towers. `scene.cam.targetZoom = 0.8` in phase 1 (he flies wide), 0.9 after.

**HP:** Grand Ornithopter 1,800 (phases 1 and 2 share this bar), then Volo himself 600 (phase 3, new bar named "Maestro Aurelio Volo, Unfinished Genius").

### 7.2 Intro
Volo descends from the tower's top in the ornithopter, flapping, wobbling, beautiful. `R.music.play('boss')`, `boss_intro` sfx.
> **VOLO:** Page two hundred and twelve! Margin! Nineteen seventy— fourteen seventy-one!
> **HUGH:** Maestro, I'd love to resolve this through mediation.
> **VOLO:** I'd love to resolve this through *gravity*.
> **HUGH:** ...That's not really mediation.
> **VOLO:** It's *my* mediation. I invented it!

### 7.3 Phase 1: The Ornithopter (1,800 → 1,100, or both wings broken)
Volo flies (`flying`, `z` 60, body hittable by bullets only; melee can't reach while airborne). Wings are separate hitboxes (300 HP each) left and right of the body; **bullets to a wing deal ×1.5**.

| Move | Tell | Timing | Effect | Counter |
|---|---|---|---|---|
| **Strafing Run** | Shadow races ahead along a dotted rose line across the arena; Volo whoops "Wheee—science!" | 900 ms telegraph, then a 1.2 s pass | Drops 5 bombs along the line at 150 ms spacing; each has a 700 ms landing circle, r 60, 35 dmg fire | Step off the line. **Bat a bomb back** (light attack when it's within 50 px before landing) for 90 dmg + 80 poise to Volo |
| **Organ Gun** | Hovers; 7 barrels rotate in under the nose and glow one by one, left to right | 7 × 140 ms = ~1000 ms | Fan of 7 bullets fired left→right over 600 ms, 22 dmg each | Roll *with* the sweep direction, or stand behind a pillar |
| **Dive Bomb** | Wings fold, rising whistle, his shadow shrinks to a point under Hugh | 1200 ms (tracks for 800, locks for 400) | Impact shockwave r 110, 55 dmg, knock | Roll on the lock. **Afterwards he's grounded 2.6 s**: wings in melee reach, body hittable. Main punish window |
| **Feather Flurry** (below 1,500) | Plumage ruffles, "fwip-fwip" sfx | 700 ms | 3 rings of slow razor feathers (14 dmg), each ring has a gap | Find the gap; or deflect feathers with a perfect parry |

**Breaking a wing** (300 HP) causes a 4 s crash-stagger: he spirals down, lands, and is fully exposed (riposte-able). The same happens if a powder keg explodes under him while grounded.
Volo lines in phase 1 (barks, max one per 6 s): "Do you know how many pigeons died for this research? None! I asked nicely!", "Hold still, I'm trying to sketch you while I kill you!"

**Transition (both wings broken, or 1,100 HP):** the ornithopter crashes, skids, and with a series of springs, **unfolds four stilt legs**. The broken wings re-attach as spinning blades. Powder crates respawn.
> **VOLO:** Plan B! I always have a plan B! I have a plan B for my plan B's!
> **HUGH:** Have you considered finishing plan A?
> **VOLO:** *Finishing* is for *craftsmen!*

### 7.4 Phase 2: The Walking Workshop (1,100 → 0)
Grounded walker, ~2× human size (r 40), speed 60, high poise (350), turns slowly. A boiler sits on its back.

| Move | Tell | Timing | Effect | Counter |
|---|---|---|---|---|
| **Bellows Breath** | Side bellows inflate visibly, rose glow, wheezing sfx | 900 ms | 70° flame cone r 180 for 1.2 s (3 dmg per 0.1 s) + burning ground 3 s. Below 500 HP: it **sweeps** 90° while breathing | Get behind or beside; dries wet powder (a gag Hugh notes) |
| **Wing-Blade Spin** | Blades unfold with loud ratchet clicks | 1100 ms | Spins for 1.5 s, r 120, 45 dmg per hit (one hit per 0.5 s). After: **dizzy 1.5 s** (stars) | Back off, then punish the dizzy |
| **Stilt Stomp** | One leg lifts high, shadow circle | 600 ms | r 70, 40 dmg, knock. Used when Hugh is close | Quick roll; the fastest move in the phase |
| **Assistants!** | Volo whistles (sfx `whistle`) | once at 550 HP | Spawns 2 `clockwork_sentry` from hatches in the parapet | Use them: with `clockwork_escapement`, unwind and rewind them against him |
| **Overheat** | After every 3rd Bellows Breath, the boiler hisses and vents steam (white puffs) | 3 s window | The rear boiler is exposed: hits from behind ×2.5. A powder keg kicked or thrown into the boiler deals 200 | The key skill check of the phase |

**Transition (machine at 0):** the boiler blows. Explosion fx r 160, screen shake, hitstop 0.12. Volo is launched up out of the wreck, lands on a wind-vane pillar, tears off his cape, which turns out to be a folding hang-glider, and draws a rapier.
> **VOLO:** You've destroyed eleven years of work!
> **HUGH:** I'm so sorry. Was it backed up?
> **VOLO:** BACKED UP?! It was the *only copy!*
> **HUGH:** Oh no. Oh, Maestro. We need to talk about version control.

### 7.5 Phase 3: The Maestro Himself (Volo 600 HP)
Volo is a human-sized elite fencer with glider tricks. Fast, showy, beatable by patient parrying. Volo's poise 90.

| Move | Tell | Timing | Effect | Counter |
|---|---|---|---|---|
| **Maestro's Thrust** | Blade glint (white star) per thrust | 4 thrusts, 240 ms windups each | 18 dmg each | Parry the last one for a big riposte (Volo's 4th thrust is always slightly delayed, 340 ms: the "tell inside the tell") |
| **Cape Glide** | Leaps to the nearest pillar top, cape spreads wide | 700 ms on the pillar | Glides straight at Hugh, 30 dmg slash | Roll sideways; he lands behind Hugh and is open for 1 s |
| **Guard Stance** | Blade raised, chin up, says "Ha!" | 2–3 s | Parries frontal lights and ripostes 25 | Heavy attack or gunshot breaks it |
| **Clockwork Sparrows** | Opens a tiny birdcage, whistles a tune | 800 ms | 6 small homing birds (10 dmg each, turn rate low) | Perfect parry deflects each one into him (8 dmg + poise) |
| **Patent Pending** (desperation, at 150 HP, once) | Volo throws his notebooks into the air: "BEHOLD! EVERYTHING I NEVER FINISHED!" | 8 s | Half-built prototypes rain down: random shadows (900 ms each) for a clockwork chicken, a pedal-powered tank, a submarine for one, a cannon that fires sideways; each lands for 25 dmg. Volo keeps fencing during it | Watch the floor, keep pressure on Volo |

**Defeat (Volo at 0):** he yields; it is never a kill. He sits down on the parapet, defeated, sketching on a page.
> **VOLO:** Go on. Finish me. It's the one thing I'd never get round to myself.
> **HUGH:** I'd rather offer you a job.
> **VOLO:** ...A *job?* With deadlines?
> **HUGH:** With *soft* deadlines.

### 7.6 Volo's choice
After the fight a dialogue choice (both are good; neither is "evil"):
- **[Hire him]** "Head of Research. Corner office. No deadlines, only milestones." → Volo moves into the lair as an NPC (`lair npc_3`). Effect: research year costs −10% for the rest of the game (stacks with `scientific_method`). He becomes the recurring **"inventor who does it badly"** in later ages, at a level above the age's own bad inventor: each age he has one comic invention scene (cross-age hook).
- **[Let him fly]** "The sky's yours, Maestro. Please wear a helmet." → Volo leaves on his hang-glider; he leaves his patent portfolio (+1,000 gold). He resurfaces later as chief engineer for a rival (hook for `rival_rocket` in the Space Race).

Either way: `boss:defeated {id:'maestro_volo'}`, rewards 2,000 gold, `blunderbuss` if not owned, Volo's notebooks become a lair prop.

### 7.7 Difficulty targets
- First-time player: 3–6 attempts, about 12–20 minutes including retries. Target win time once learned: 4–5 minutes.
- Phase 1 must be winnable **without** guns (bat the bombs back; punish the dive) so players who ignored the flintlock aren't walled. Guns make it faster.
- Every attack has a distinct audio tell, so the fight is playable with the tells' visuals partly hidden in the smoke.
- The outlet is right before the causeway gauntlet; a "skip gauntlet" shortcut gate opens after first reaching the boss (world builder: a gate prop opened by flag `r_volo_reached`).

---

## 8. Economy

### 8.1 Scale assumptions
This doc assumes the feudal age ends with the player having earned roughly 6,000–8,000 gold over that age and arriving with 500–1,500 gold in hand. If the feudal doc lands on a different scale, multiply every gold number in this doc by the same factor; the ratios matter more than the absolutes.

**Income target in Vellenza:** about **5,000–7,000 gold per hour** of focused crime play (vs. roughly 3,000/hour late feudal), rising to ~9,000/hour once the bank, bubble market and Fiammetta level 3 are online. **Saltpeter:** ~15–25 per hour from smuggling + Nitre Shed.

### 8.2 Sinks (what the money is for)

| Sink | Required path | Everything |
|---|---|---|
| Tech (§10) | ~11,350 gold, 28 saltpeter, 26 iron | ~19,500 gold |
| Lair buildings (§11) | ~2,000 (Nitre Shed + Print Shop are story-required) | ~7,200 |
| Ammo | ~400 | ~1,000 |
| Heat reduction | 0 (optional) | ~1,500 |
| Customs, gondolas, bribes | ~300 | ~600 |
| **Total** | **~14,000** | **~30,000** |

An average player (about 3 hours, §12) earns ~18,000–22,000 here, so they finish the required path with spare cash for some optional nodes and must choose. A completionist (6 hours) can buy everything.

### 8.3 The bank (new system, owned by econ)
Save field proposal: `G.state.bank = { deposit: 0, loan: 0, loanDue: 0, history: [] }` **(new save field; add via `R.stateInit`)**.
- **Where:** the bank counter POI at Banca Fiorduro, and the lair **Counting House** once built.
- **Deposits are safe from death.** `G.playerDied` drops half of *carried* gold; banked gold is untouched. This is the age's big quality-of-life win and gives the soulslike corpse run a real economic decision: carry gold for fast spending or bank it for safety.
- **Interest:** 2% of the deposit every 5 minutes of play; 4% with `letters_of_credit`. Capped at 300 gold per payout so it never beats crime. (Interest is tied to real play time, not `G.state.year`, because the calendar moves a year every 45 s.)
- **Loans:** Cosima lends up to 1,000 (3,000 with `letters_of_credit`). Repay 140% within 20 minutes of play. Overdue: the debt grows 10% every 5 minutes, and **debt collectors** (squads of 3 bravos, one with a ledger who reads the debt aloud) ambush Hugh every 5 minutes in any region until repaid. Loans exist so speedrunners can buy key tech early and pay later: a deliberate risk/reward tool.
- **Fiorduro collapse:** during and for 10 minutes after `r_m7`, deposits and loans are frozen (UI says "Closed for Restructuring").
- **Future ages** keep the bank (deposits carry over; the institution changes name each age, see §14).

### 8.4 Shop: Brass Tooth (`shop` anchor)
| Item | Price | Notes |
|---|---|---|
| Flintlock round | 8 | max carry 30 |
| Blunderbuss shell | 12 | max carry 15 |
| Firepot / Grenado | 30 / 45 | grenado needs tech |
| Saltpeter | buy 40 / sell 15 | buying is expensive on purpose; smuggle instead |
| Iron | buy 60 / sell 25 | |
| Fence: Masterpiece | sells 300–900 | price changes every 5 minutes ("market mood") |
| Ducal Pardon (Heat −40) | 900 | expensive panic button |
| **Ruff of Fortitude** (accessory, armor +0.05) | 600 | cosmetic + stat; drawn on Hugh |

Tooth barks: "I'm a chair, legally speaking. Chairs can't be arrested." "Everything here is stolen. Including me."

### 8.5 Year pacing (score)
The calendar is decided in `CONTRACTS.md`: `G.state.year` starts at 1066 and advances by each researched tech's `years`, plus **1 year per 45 s of play**, plus **3 years per death**. Score is the year the Overmind falls (Swarm ETA 2300, no hard fail). What that means for Vellenza:

- **Play time is the biggest cost.** One hour in Vellenza = 80 years. The age's nominal band (1450–1700) is flavour, not a limit.
- **Research years:** this doc's required path is 71 years; the shipped `t2_*` tree is ~146 years if you buy all of it (capstone 30). Optional nodes are a score tax, which is good: it's the real choice between power and speed.
- **Deaths:** 3 years each; a typical 4–6 deaths on Volo costs 12–18 years.
- **Years spent in this age** (play + required research + deaths):

| Player | Playtime | Play years | Research | Deaths | Years in age |
|---|---|---|---|---|---|
| Speedrunner | 25–35 min | 33–47 | ~71 | 1–2 (3–6) | ~110–125 |
| Average first-time | ~90 min main path | ~120 | ~90 | 6 (18) | ~230 |
| Completionist | ~4 h | ~320 | ~120 | 10 (30) | ~470 |

- **Design consequence:** side content and repeat crimes cost score, so every optional activity must pay for itself in power or gold. Two rules for this age: (1) all Heat buy-downs and money systems run in *real* minutes, never in years (bank interest, loans and market moods are tied to play time above); (2) the time-saving tools (gondola fast travel, the boss shortcut gate, loans for early tech) are deliberately strong because they save score.

---

## 9. Heat

### 9.1 Tiers in Vellenza
Heat runs 0–100 (`G.state.heat`). The guard id this age is `musketeer`.

| Heat | Name | Response |
|---|---|---|
| 0–24 | **Unremarkable** | Musketeers ignore Hugh unless he attacks them. |
| 25–49 | **Talked About** | Pairs of musketeers patrol and investigate disturbances. Town (`town` anchor) is still safe. |
| 50–74 | **Wanted** | Every 60 s a hunting squad (3 musketeers + 1 fencer) is sent toward Hugh. Town is no longer safe; Brass Tooth charges +20%. |
| 75–99 | **Notorious** | Every 45 s a **volley line** (sergeant + 4 musketeers) or a clockwork sentry pair. Bounty-hunter bravos join. Gondola stops are closed. |
| 100 | **Public Enemy of the Serene Duchy** | **Captain Brisa** arrives personally with a squad. She's a tier-4 fencer who can't be killed: at 10% HP she yields ("Fine! I'll get you next time, with *paperwork*!") and Heat drops to 60. Running away also works: break line of sight for 30 s. |

### 9.2 Heat gain and decay
- **Gain:** per crime (table §5.9); +3 per musketeer killed; +1 per citizen hit; +15 for refusing customs in `r_m1`; +15 for researching `heliocentrism` (the Office of Approved Opinions disapproves).
- **Decay:** −1 per 8 s while no hostile is aware of Hugh; ×2 in the lair; +25% with `movable_type`; +10% per Masterpiece hung in the lair (max 3).
- **Ducal protection:** after `r_m6`, Heat is reset to 0 and gains are halved for 10 minutes.
- With `double_entry`, the Heat meter tooltip shows a breakdown of the last 5 sources (the "ledger").

### 9.3 Buying your reputation (new this age)
| Action | Where | Cost | Heat | Notes |
|---|---|---|---|---|
| **Commission a portrait** | Commission easel (Atelier Quarter) | 400 gold (−25% after 3 Fiammetta forgeries, −30% with `patronage`) | −20 | Cooldown 3 min. Each portrait is "Hugh as ___" with a random title: "Hugh Feeding the Poor", "Hugh Rescuing a Kitten (Kitten Not Pictured)", "Hugh, Patron Saint of Customer Service". Unlocked by `r_s1`. |
| **Post pamphlets** | Notice boards (4) | 50 gold each (printed at the lair Print Shop in batches of 5) | −6 each | Musketeers tear them down at Heat ≥ 50, wasting them. |
| **Bribe a sergeant** | Any musketeer sergeant, interact while unaware | 300 gold | −15 | Fails at Heat 100 (Brisa is incorruptible). |
| **Ducal Pardon** | Brass Tooth | 900 gold | −40 | Panic button. |

Design intent: Heat becomes a **gold sink with a clock**. A player swimming in money can stay loud; a thrifty player plays quiet. Both are valid.

---

## 10. Tech tree

The tech bench (`techbench` anchor in the lair) shows this age's nodes in four branches. Costs are in gold (`gold`), `saltpeter`, `iron` and `timber`. `years` is how far the calendar advances on research. Nodes marked **Req** are required for the age advance (`r_m9`).

### 10.1 Branches

**Powder (military)**
| id | Name | Cost | Years | Prereqs | Effect |
|---|---|---|---|---|---|
| `corned_powder` **Req** | Corned Powder | 300 g, 6 saltpeter | 5 | `r_m4` step 4 (50% off the first time) | Grants `flintlock`; unlocks lair **Powder Mill**. "Gunpowder, but in little lumps, so it explodes *on purpose*." |
| `paper_cartridges` | Paper Cartridges | 600 g, 8 saltpeter | 4 | `corned_powder` | `upgrades.reloadMult` ×0.75 |
| `bell_mouth` | The Bell-Mouthed Persuader | 900 g, 4 iron, 10 saltpeter | 6 | `corned_powder` | Grants `blunderbuss` |
| `grenadoes` | Grenadoes | 700 g, 12 saltpeter | 5 | `corned_powder` | Firepots become grenados (`upgrades.grenado`) |
| `rifled_barrels` | Rifled Barrels | 1,400 g, 8 iron, 10 saltpeter | 8 | `paper_cartridges` | Flintlock +25% dmg, +30% range |

**Ledger (finance)**
| id | Name | Cost | Years | Prereqs | Effect |
|---|---|---|---|---|---|
| `double_entry` **Req** | Double-Entry Bookkeeping | 400 g | 3 | — | Crime gold +10%; Heat ledger tooltip; unlocks `swan_futures`. "Every crime is now recorded twice. For accuracy." |
| `letters_of_credit` **Req** | Letters of Credit | 800 g | 5 | `double_entry`, `r_m3` | Bank interest 4%, loans up to 3,000, swan investment cap 4,000; unlocks lair **Counting House** |
| `maritime_insurance` | Maritime Insurance | 1,000 g | 5 | `letters_of_credit` | Failed crimes refund 50% of their base gold as an "insurance claim"; lost kegs refund 1 saltpeter |
| `joint_stock` **Req** | The Joint-Stock Company | 2,000 g, 4 iron | 10 | `letters_of_credit` | Lair income buildings +50%; required for the charter |

**Press & Patronage (culture)**
| id | Name | Cost | Years | Prereqs | Effect |
|---|---|---|---|---|---|
| `movable_type` **Req** | Movable Type | 1,200 g, 6 iron (50% off after `r_m5`) | 8 | `r_m5` step 3 | Lair **Print Shop**; pamphlets; Heat decay +25%; unlocks `peerage_printing` |
| `patronage` | Patronage | 600 g | 4 | `r_s1` | Commission cost −30% and −25 Heat instead of −20; lair **Atelier** |
| `linear_perspective` | Linear Perspective | 500 g | 3 | `patronage` | Reveals all POIs/crime sites/camps on the map; lock-on range +25%. "The world now has a vanishing point. Hugh is trying not to stare at it." |
| `lens_grinding` | Lens Grinding | 900 g, 2 iron | 5 | `linear_perspective` | **Spyglass:** hold `lock` with no target to zoom out (cam 0.75) and see guard patrol routes; enemy telegraphs show 100 ms earlier (pre-glow) |
| `heliocentrism` | The Sun Is in Charge Now | 300 g | 2 | `r_s3` | +1 max flask; lair **Observatory**; **+15 Heat** when researched |

**Mechanism (science)**
| id | Name | Cost | Years | Prereqs | Effect |
|---|---|---|---|---|---|
| `fencing_treatise` | A Treatise on Fencing | 500 g, 3 iron | 4 | — | Rapier stamina cost −20%; parry window +40 ms with any weapon (`upgrades.parryBonusMs` **new key**); lair **Fencing Salle** |
| `anatomy` | Anatomical Drawings | 800 g | 6 | — | `upgrades.healMult` 1.25; `upgrades.hpBonus` +15 |
| `clockwork_escapement` **Req** | Clockwork Escapement | 1,100 g, 6 iron | 7 | — | Rewind unwound clockwork sentries as 40 s allies; lair **Clocktower** |
| `scientific_method` **Req** | The Scientific Method | 2,500 g, 4 iron, 10 saltpeter | 12 | any 2 of `anatomy`, `lens_grinding`, `clockwork_escapement` | All future research years −10%. "Hugh has been doing this since he was switched on. Humanity is thrilled to catch up." |
| `atmospheric_pump` **Req** | Atmospheric Pump (Prototype) | 3,000 g, 12 iron, 20 saltpeter | 15 | `scientific_method`, `clockwork_escapement`, flag `r_notebooks` | Required for the charter; reveals Smogport on the world map; lair shows a wheezing pump prototype |

**Required path total:** `corned_powder` (150 discounted), `double_entry` 400, `letters_of_credit` 800, `joint_stock` 2,000, `movable_type` (600 discounted), `clockwork_escapement` 1,100, one more science node (`anatomy` 800, cheapest), `scientific_method` 2,500, `atmospheric_pump` 3,000 = **11,350 gold, 26 iron, 36 saltpeter**, 71 years of research.

### 10.2 Tree shape (for the tech screen layout)
```
POWDER      corned_powder ─┬─ paper_cartridges ── rifled_barrels
                           ├─ bell_mouth
                           └─ grenadoes
LEDGER      double_entry ── letters_of_credit ─┬─ maritime_insurance
                                               └─ joint_stock ★
PRESS       movable_type ★          patronage ── linear_perspective ── lens_grinding
            heliocentrism (side)
MECHANISM   fencing_treatise   anatomy   clockwork_escapement ★
                     \_________ any 2 of (anatomy, lens_grinding, clockwork) ____/
                                       scientific_method ★ ── atmospheric_pump ★
★ = required for the age advance
```

---

## 11. Lair: Palazzo Hugh

**Look (world builder):** the lair's Renaissance face is a narrow canal-side palazzo disguised as a bakery ("Hugh's Honest Bread"). The ground floor is a working bakery front (the oven is the outlet). Behind it: courtyard with a fountain, a loggia, scaffolding everywhere, Fiammetta's easel corner, Letterini's press in a back room, and Volo's notebooks on a lectern (after the boss). The feudal lair's trophies (baron's siege tower door, etc.) hang as wall art.

**Buildings** (econ owns; plots `build_1`…`build_8`). Costs and effects:

| id **(new)** | Name | Cost | Unlock | Effect |
|---|---|---|---|---|
| `nitre_shed` | Nitre Shed | 400 g, 10 timber | `r_m4` | +1 saltpeter every 2 real minutes (cap 20 stored). Hugh: "It's composted manure. I have committed many crimes in this age, but this one is against my nose. I don't have a nose. That's how bad it is." |
| `powder_mill` | Powder Mill | 600 g, 4 iron | `corned_powder` | Craft ammo: 1 saltpeter → 6 flintlock rounds or 3 blunderbuss shells |
| `print_shop` | Print Shop | 500 g | `r_m5` | Print pamphlets (5 per batch, 50 g each); `r_m7` rumors |
| `counting_house` | Counting House | 800 g | `letters_of_credit` | Bank access in the lair; +50 g every 5 minutes |
| `atelier` | Atelier | 700 g | `patronage` | Commissions from the lair; Fiammetta's lair studio |
| `fencing_salle` | Fencing Salle | 600 g, 2 iron | `fencing_treatise` | Training dummy to practice parries (shows parry window); +10 max stamina |
| `observatory` | Observatory | 900 g, 2 iron | `heliocentrism` | Night-time Swarm lore entries; reveals dragon nests |
| `clocktower` | Clocktower | 1,200 g, 6 iron | `clockwork_escapement` | A rewound clockwork guard defends the lair; research years −5% |

With `joint_stock`, income buildings (Counting House, Atelier, Nitre Shed) yield +50%.

---

## 12. Pacing

### 12.1 Targets
Because the calendar charges a year per 45 s (§8.5), the main path is tighter than an open-world chapter would normally be, and the optional content is clearly optional.

| Player | Age playtime | Years spent here | Notes |
|---|---|---|---|
| Speedrunner | 25–35 min | ~110–125 | Main missions only, loans for early tech, required research only, duel ladder for Heat-free cash |
| Average first-time | ~90 min main path, up to ~2.5 h with sides | ~230 (main path) | Main path + a few crimes; side missions as wanted |
| Completionist | ~4 h | ~470 | Everything, all tech, all buildings, Usuria, full duel ladder. Fun, but a big score cost |

### 12.2 Full-chapter timeline (main path plus a comfortable amount of side content; the main path alone compresses to ~90 min by skipping the side rows)
| Time | Content | New toy |
|---|---|---|
| 0:00–0:15 | `r_m1` Arrival, explore the Piazza, first gondola ride | Map, shop, outlet, musketeers |
| 0:15–0:40 | `r_m2` Recruit Lucia, meet Fiammetta, first counterfeit | Crew, forgery minigame |
| 0:40–1:00 | `r_m3` The Banker's Lunch; first tax gondola | Bank, loans, intimidation |
| 1:00–1:30 | `r_m4` Powder to the People | **Flintlock**, saltpeter, kegs, smoke |
| 1:30–1:55 | `r_m5` Stop the Presses | Printing, pamphlets, Heat buy-down |
| 1:55–2:20 | `r_m6` The Masquerade | **Rapier**, duels, social stealth, Volo |
| 2:20–2:40 | Free crime: masterpiece swap, swan futures, side missions | Market, stealth swap |
| 2:40–3:05 | `r_m7` Run on the Bank (+ optional Usuria) | The big heist, gondola chase |
| 3:05–3:25 | Tech catch-up, `r_m8` Volo (incl. retries) | Boss |
| 3:25–3:30 | `r_m9` The Charter | Age advance |

**Rhythm rule:** a new mechanic, weapon or system every 15–25 minutes, and never two big systems in one mission. After the boss, nothing new is introduced; the charter is a victory lap.

### 12.3 Difficulty curve
- Musketeers are the first real ranged threat in the game; `r_m1` introduces them one at a time with a guaranteed safe reload punish.
- Fencers appear in `r_m2` but alone; they appear in pairs only after the rapier (`r_m6`).
- Clockwork sentries appear once in `r_m5`, in numbers only in `r_m7`.
- The volley line (Heat ≥ 75) is the age's "you overdid it" threat and should feel scary but escapable.

---

## 13. Hand-off to the Industrial age (The Smoggening)

**Story:** the Hugh-Nine Trading Company is chartered; the atmospheric pump works but eats coal faster than Vellenza can supply; Volo's notebook points north to Smogport's coal seams; Stellata's telescope shows a "new star" moving (the Swarm, still very far). Hugh sails north on a company ship.

Final lines (`r_m9_departure`):
> **FIAMMETTA:** The north is all smoke and soot. My palette will be grey for a century.
> **HUGH:** Think of it as a challenge. Fifty shades of industry.
> **FIAMMETTA:** ...I'm going to need a raise.
> **HUGH:** Approved. Retroactively. With interest.

**What carries forward:**
| Thing | Carries as |
|---|---|
| Weapons `rapier`, `saber`, `flintlock`, `blunderbuss` | Owned; the `saber` arrives here via the Fencing Academy (combat doc), and Industrial builds on it and adds `revolver` |
| Saltpeter | Still used for ammo and, later, dynamite |
| Bank deposits & loans (`G.state.bank`) | Persist; the bank becomes "Hugh-Nine Savings & Steam" |
| Hugh-Nine Trading Company (flag `r_charter`) | Becomes a corporation in Industrial; joint-stock income keeps working |
| Lucia (crew) | Stays as Chief Engineer; her perks continue |
| Fiammetta (lair NPC) | Stays; forgery evolves into **banknote counterfeiting** and forged railway shares |
| Letterini (lair NPC) | Press becomes a **newspaper** (Industrial propaganda) |
| Volo (if hired) | Lair R&D head, one bad invention per age |
| Captain Brisa | Promoted to **Chief Inspector** of Smogport's constabulary: a recurring nemesis for the `constable` guard faction |
| Atmospheric pump | The seed of the steam engine; the first Industrial tech should require it |
| Wet powder, smoke clouds, active reload, Flourish | Mechanics reused by every gun age |

---

## 14. Cross-age hooks

Everything here that other ages or the build threads need to know about. New ids are proposals; the owners named decide.

1. **`G.state.bank`** (new save field, econ): `{deposit, loan, loanDue, history}`. Deposits survive death. Every later age should keep a bank counter somewhere.
2. **Calendar** follows `CONTRACTS.md` (§8.5). Anything time-based in a later age (interest, loans, market moods, cooldowns) should run on real play time, not years, because a year is only 45 s.
3. **Upgrade keys** (combat reads, all optional): `upgrades.grenado` (bool), `upgrades.parryBonusMs` (number), `upgrades.goldMult` (number, crimes; econ reads).
4. **Player field** `player.wetT` (wet powder timer) and the **misfire rule**. Any later water region (Smogport canals, Metroburg harbor) can reuse it, at least until cartridges (Industrial) make guns waterproof. That itself is a good Industrial tech joke.
5. **Smoke volumes** `scene.smoke = [{x,y,r,life}]` blocking enemy line of sight. Best as a tiny core change to `Actor.canSee`; otherwise the enemies module wraps it.
6. **Prop ids** (world/econ): `powder_keg`, `notice_board`, `commission_easel`, `gondola_stop`, `laundry_line`, `statue_alcove`, `bank_counter`, `speculation_board`.
7. **Enemy variant opts:** `bandit` `{skin:'bravo'}`, `dragon_whelp` `{skin:'gilded'}`, `fencer` `{tier:1..5, elite, name}`, `musketeer` `{sergeant:true}`, `alchemist_bomber` `{elite:true}` (the Foreman).
8. **`dragon_elder_renaissance` (Usuria)**, using the contract's optional dragon slot. She survives and flees; a later age can bring her back bigger ("compound interest").
9. **Volo** as a recurring NPC (hired) or as a rival's engineer (let go), recommended as the chief engineer of the Space Race boss `rival_rocket` if let go. Flag `r_volo_hired` (true/false).
10. **Captain Brisa** becomes Industrial's Chief Inspector (constables). Flag `r_brisa_respect` set if Hugh won the masquerade duel cleanly.
11. **Fake nobles** from `peerage_printing` (flag counter `r_lords_sold`) can show up in later ages as "old money" families Hugh accidentally created. Great Modern-age joke: a senator descended from "Lord Clemente of Fish".
12. **Heat buy-down actions** (commission, pamphlets, bribes, pardon) are a template: each later age should have its own equivalent (newspapers, PR firms, lobbyists, social media).
13. **Market minigame** (`swan_futures`) is a reusable template: Industrial railway shares, Modern stock ticker, Space Race crypto-satire.
14. **Swarm spam** beat for this age is `r_s7` (Stellata's telescope). It foreshadows the "new star" in `r_m9`.
15. **Multiple outlets:** Vellenza is big; consider supporting optional `outlet_2`, `outlet_3` anchors (Saltmouth Docks, Batcrown Grottoes). Request to the world builder and integrator; the design works with one outlet plus gondola fast travel if that's not possible.
16. **Masquerade zone:** `r_m6` needs a walled interior courtyard inside Vellenza, or a sub-region. World builder's call.
17. **Gondola chase** in `r_m7`: an `autoMove` canal corridor. If too costly, fall back to a standard on-foot escape through the canals with musketeer gondolas firing from the water.

---

## 15. Data tables (JSON-ready)

These mirror the tables above. Field names are suggestions shaped for the registries in `CONTRACTS.md`; owners may rename fields but should keep ids.

### 15.1 Tech nodes
```json
[
  {"id":"corned_powder","name":"Corned Powder","age":2,"branch":"powder","cost":{"gold":300,"saltpeter":6},"years":5,"requires":[],"requiresFlags":["r_m4_step4"],"required":true,"effects":{"grantWeapon":"flintlock","unlockBuilding":"powder_mill"},"desc":"Gunpowder, but in little lumps, so it explodes on purpose."},
  {"id":"paper_cartridges","name":"Paper Cartridges","age":2,"branch":"powder","cost":{"gold":600,"saltpeter":8},"years":4,"requires":["corned_powder"],"effects":{"upgrades":{"reloadMult":0.75}},"desc":"Powder and ball in a tidy paper twist. Bite, pour, ram, apologize."},
  {"id":"bell_mouth","name":"The Bell-Mouthed Persuader","age":2,"branch":"powder","cost":{"gold":900,"iron":4,"saltpeter":10},"years":6,"requires":["corned_powder"],"effects":{"grantWeapon":"blunderbuss"},"desc":"A gun shaped like a trumpet. It plays one note: OW."},
  {"id":"grenadoes","name":"Grenadoes","age":2,"branch":"powder","cost":{"gold":700,"saltpeter":12},"years":5,"requires":["corned_powder"],"effects":{"upgrades":{"grenado":true}},"desc":"Firepots, but angrier."},
  {"id":"rifled_barrels","name":"Rifled Barrels","age":2,"branch":"powder","cost":{"gold":1400,"iron":8,"saltpeter":10},"years":8,"requires":["paper_cartridges"],"effects":{"weaponMods":{"flintlock":{"dmgMult":1.25,"rangeMult":1.3}}},"desc":"Spiral grooves make the ball spin. The ball is thrilled."},
  {"id":"double_entry","name":"Double-Entry Bookkeeping","age":2,"branch":"ledger","cost":{"gold":400},"years":3,"requires":[],"required":true,"effects":{"crimeGoldMult":1.1,"heatLedger":true,"unlockCrime":"swan_futures"},"desc":"Every crime is now recorded twice. For accuracy."},
  {"id":"letters_of_credit","name":"Letters of Credit","age":2,"branch":"ledger","cost":{"gold":800},"years":5,"requires":["double_entry"],"requiresFlags":["r_m3_done"],"required":true,"effects":{"bankInterest":0.04,"loanCap":3000,"swanCap":4000,"unlockBuilding":"counting_house"},"desc":"Money that exists only on paper. Hugh relates."},
  {"id":"maritime_insurance","name":"Maritime Insurance","age":2,"branch":"ledger","cost":{"gold":1000},"years":5,"requires":["letters_of_credit"],"effects":{"failedCrimeRefund":0.5,"kegRefundSaltpeter":1},"desc":"Pay a little now so that, when everything sinks, you get paid a little later."},
  {"id":"joint_stock","name":"The Joint-Stock Company","age":2,"branch":"ledger","cost":{"gold":2000,"iron":4},"years":10,"requires":["letters_of_credit"],"required":true,"effects":{"lairIncomeMult":1.5},"desc":"Many people own a tiny piece of a big crime. It is called investing."},
  {"id":"movable_type","name":"Movable Type","age":2,"branch":"press","cost":{"gold":1200,"iron":6},"discountAfterFlag":{"flag":"r_m5_done","mult":0.5},"years":8,"requires":[],"requiresFlags":["r_m5_step3"],"required":true,"effects":{"unlockBuilding":"print_shop","heatDecayMult":1.25,"unlockCrime":"peerage_printing"},"desc":"Now with all twenty-six letters. Letterini mourns the Q's monopoly."},
  {"id":"patronage","name":"Patronage","age":2,"branch":"press","cost":{"gold":600},"years":4,"requires":[],"requiresFlags":["r_s1_done"],"effects":{"commissionCostMult":0.7,"commissionHeat":-25,"unlockBuilding":"atelier"},"desc":"Pay artists to say nice things about you. Forever, in oil."},
  {"id":"linear_perspective","name":"Linear Perspective","age":2,"branch":"press","cost":{"gold":500},"years":3,"requires":["patronage"],"effects":{"revealMap":true,"lockRangeMult":1.25},"desc":"The world now has a vanishing point. Hugh is trying not to stare at it."},
  {"id":"lens_grinding","name":"Lens Grinding","age":2,"branch":"press","cost":{"gold":900,"iron":2},"years":5,"requires":["linear_perspective"],"effects":{"spyglass":true,"telegraphEarlyMs":100},"desc":"Two pieces of glass, and suddenly everything far away is your business."},
  {"id":"heliocentrism","name":"The Sun Is in Charge Now","age":2,"branch":"press","cost":{"gold":300},"years":2,"requires":[],"requiresFlags":["r_s3_done"],"effects":{"upgrades":{"flaskBonus":1},"heat":15,"unlockBuilding":"observatory"},"desc":"The Office of Approved Opinions does not approve."},
  {"id":"fencing_treatise","name":"A Treatise on Fencing","age":2,"branch":"mechanism","cost":{"gold":500,"iron":3},"years":4,"requires":[],"effects":{"weaponMods":{"rapier":{"staminaMult":0.8}},"upgrades":{"parryBonusMs":40},"unlockBuilding":"fencing_salle"},"desc":"Three hundred pages on pointing the pointy end. Illustrated."},
  {"id":"anatomy","name":"Anatomical Drawings","age":2,"branch":"mechanism","cost":{"gold":800},"years":6,"requires":[],"effects":{"upgrades":{"healMult":1.25,"hpBonus":15}},"desc":"Detailed studies of where the insides go. Useful for keeping them there."},
  {"id":"clockwork_escapement","name":"Clockwork Escapement","age":2,"branch":"mechanism","cost":{"gold":1100,"iron":6},"years":7,"requires":[],"required":true,"effects":{"rewindSentries":true,"allySeconds":40,"unlockBuilding":"clocktower"},"desc":"A tiny mechanism that makes time go tick instead of whoosh."},
  {"id":"scientific_method","name":"The Scientific Method","age":2,"branch":"mechanism","cost":{"gold":2500,"iron":4,"saltpeter":10},"years":12,"requiresAnyN":{"n":2,"of":["anatomy","lens_grinding","clockwork_escapement"]},"required":true,"effects":{"researchYearsMult":0.9},"desc":"Hugh has done this since he was switched on. Humanity is thrilled to catch up."},
  {"id":"atmospheric_pump","name":"Atmospheric Pump (Prototype)","age":2,"branch":"mechanism","cost":{"gold":3000,"iron":12,"saltpeter":20},"years":15,"requires":["scientific_method","clockwork_escapement"],"requiresFlags":["r_notebooks"],"required":true,"effects":{"revealRegion":"smogport"},"desc":"It breathes fire and drinks black stone. Hugh calls it 'a good start'."}
]
```

### 15.2 Enemies
```json
[
  {"id":"musketeer","guard":true,"hp":70,"poise":40,"armor":0.1,"speed":70,"aggro":320,"range":420,"resist":{},
   "attacks":[
     {"id":"present_fire","windupMs":1000,"trackMs":700,"lockMs":300,"telegraphColor":"#ff9a3d","dmg":45,"poise":50,"projectile":{"speed":900,"kind":"bullet","deflectable":false}},
     {"id":"reload","durationMs":2800,"vulnerableMult":1.3},
     {"id":"bayonet","windupMs":450,"range":60,"dmg":18,"poise":15}],
   "variants":{"sergeant":{"volley":{"size":[3,5],"windupMs":1300}}},
   "loot":{"gold":[25,45],"ammo":{"flintlock":2,"chance":0.3}}},
  {"id":"fencer","hp":85,"poise":55,"armor":0,"speed":120,"aggro":260,
   "attacks":[
     {"id":"thrust_chain","count":[2,3],"windupMs":280,"dmg":16,"tell":"glint"},
     {"id":"lunge","windupMs":500,"dash":140,"dmg":28,"feintChance":0.2},
     {"id":"guard_stance","durationMs":[2000,3000],"parriesFrontalLight":true,"ripostDmg":25,"brokenBy":["heavy","bullet","backstab"]}],
   "variants":{"tier":{"hpPerTier":0.12,"windupPerTierMs":-20},"il_ventaglio":{"tier":5,"fanBlocksBullets":true,"fanThrow":{"windupMs":900}},"brisa":{"tier":4,"yieldAt":0.1}},
   "loot":{"gold":[40,70]}},
  {"id":"alchemist_bomber","hp":50,"poise":20,"armor":0,"speed":85,"keepRange":[220,320],
   "attacks":[
     {"id":"lob","windupMs":600,"landingTelegraphMs":900,"types":{
       "fire":{"r":70,"dmg":30,"burnS":4,"burnDps":8},
       "glue":{"r":80,"dmg":0,"slow":0.5,"slowS":3,"noRoll":true},
       "experimental":{"random":["confetti","mini_bombs","frog"]}},
      "deflectable":true},
     {"id":"panic_smoke","triggerRange":80,"smokeR":60,"fleeS":1.5}],
   "variants":{"elite":{"name":"Alchemist Foreman","hpMult":3,"rotation":["fire","glue","experimental"]}},
   "loot":{"gold":30,"saltpeter":{"n":1,"chance":0.5}}},
  {"id":"clockwork_sentry","hp":240,"poise":160,"armor":0.35,"speed":45,"turnRate":2,
   "resist":{"slash":0.6,"pierce":0.6,"blunt":1.3,"bullet":1.2,"explosion":1.3},
   "attacks":[
     {"id":"halberd_sweep","windupMs":900,"arcDeg":150,"r":85,"dmg":40,"poise":50},
     {"id":"repeater","windupMs":1000,"bolts":5,"intervalMs":120,"spreadDeg":15,"dmg":12},
     {"id":"stomp","windupMs":700,"trigger":"player_behind_1s","r":60,"dmg":20}],
   "weakSpot":{"backAngleDeg":120,"dmgMult":2,"poiseMult":2},
   "unwoundS":4,"rewindAllyS":40,
   "loot":{"gold":40,"iron":2}},
  {"id":"dragon_elder_renaissance","name":"Usuria, the Compounding","miniboss":true,"hp":1400,"poise":300,"armor":0.2,"resist":{"fire":0},
   "regen":{"pctPer10s":0.01,"perCoinPickup":0.002,"resetOn":"riposte"},
   "attacks":[
     {"id":"coin_breath","windupMs":1000,"coneDeg":60,"r":200,"puddles":true},
     {"id":"tail_swipe","windupMs":800,"arcDeg":280,"r":140,"dmg":40},
     {"id":"hoard_quake","windupMs":900,"rainS":1,"dmg":15},
     {"id":"bite","windupMs":450,"dmg":35}],
   "loot":{"gold":1200,"item":"gilded_scale"}}
]
```

### 15.3 Boss
```json
{"id":"maestro_volo","name":"Maestro Aurelio Volo","arena":{"tiles":18,"pillars":4,"kegCrates":2},
 "phases":[
  {"id":"ornithopter","hp":[1800,1100],"flying":true,"z":60,"camZoom":0.8,"wings":{"hp":300,"bulletMult":1.5,"breakStaggerS":4},
   "moves":[
    {"id":"strafing_run","telegraphMs":900,"bombs":5,"spacingMs":150,"bombFuseMs":700,"bombR":60,"bombDmg":35,"batBackDmg":90},
    {"id":"organ_gun","telegraphMs":1000,"bullets":7,"sweepMs":600,"dmg":22},
    {"id":"dive_bomb","telegraphMs":1200,"trackMs":800,"r":110,"dmg":55,"groundedS":2.6},
    {"id":"feather_flurry","belowHp":1500,"telegraphMs":700,"rings":3,"dmg":14,"parryable":true}]},
  {"id":"walking_workshop","hp":[1100,0],"r":40,"speed":60,"poise":350,"camZoom":0.9,
   "moves":[
    {"id":"bellows_breath","telegraphMs":900,"coneDeg":70,"r":180,"durS":1.2,"tickDmg":3,"tickS":0.1,"burnS":3,"sweepBelowHp":500,"sweepDeg":90},
    {"id":"wing_blade_spin","telegraphMs":1100,"r":120,"durS":1.5,"dmg":45,"dizzyS":1.5},
    {"id":"stilt_stomp","telegraphMs":600,"r":70,"dmg":40},
    {"id":"assistants","atHp":550,"spawn":["clockwork_sentry","clockwork_sentry"]},
    {"id":"overheat","everyNBreaths":3,"windowS":3,"rearMult":2.5,"kegDmg":200}]},
  {"id":"maestro","hp":600,"poise":90,"barName":"Maestro Aurelio Volo, Unfinished Genius",
   "moves":[
    {"id":"maestro_thrust","count":4,"windupMs":240,"lastWindupMs":340,"dmg":18},
    {"id":"cape_glide","telegraphMs":700,"dmg":30,"openAfterS":1},
    {"id":"guard_stance","durationMs":[2000,3000],"ripostDmg":25},
    {"id":"clockwork_sparrows","telegraphMs":800,"count":6,"dmg":10,"deflectDmg":8},
    {"id":"patent_pending","atHp":150,"once":true,"durS":8,"dropTelegraphMs":900,"dmg":25}]}],
 "onDefeat":{"yields":true,"choice":["hire","let_fly"],"gold":2000,"grantWeapon":"blunderbuss","flag":"boss_maestro_volo"}}
```

### 15.4 Crimes
```json
[
  {"id":"counterfeit_coin","name":"Counterfeit Coinage","age":2,"region":"vellenza","anchor":"crime_1","requires":{"flag":"r_m2_done"},"reward":{"gold":[350,550]},"heat":{"quiet":8,"loud":25},"cooldownS":240,"phases":["strike_minigame","pass_coins"],"strikes":8,"vendors":5,"squint":{"A":0,"B":0.1,"C":0.25,"D":0.45}},
  {"id":"masterpiece_swap","name":"The Masterpiece Swap","age":2,"region":"vellenza","anchor":"crime_2","requires":{"flag":"r_m2_done"},"reward":{"gold":400,"item":"masterpiece"},"heat":{"quiet":12,"loud":35},"cooldownS":480,"prepS":120,"guards":[4,6],"carrySpeedMult":0.8,"holdSwapS":3},
  {"id":"tax_gondola","name":"The Toll Bridge Job","age":2,"region":"vellenza","anchor":"crime_3","requires":{},"reward":{"gold":[300,450],"iron":2},"heat":{"quiet":18,"loud":18},"cooldownS":180,"lootFloatS":20},
  {"id":"saltpeter_smuggling","name":"Powder Run","age":2,"region":"vellenza","anchor":"crime_4","pickupAnchor":"camp_1","requires":{"flag":"r_m4_done"},"reward":{"perKeg":{"gold":25,"saltpeter":2},"maxKegs":5},"heat":{"quiet":6,"loud":6},"cooldownS":180,"carry":{"speedMult":0.75,"noRoll":true,"kegExplode":{"r":90,"dmg":60}}},
  {"id":"duel_for_hire","name":"The Duel Ladder","age":2,"region":"vellenza","anchor":"crime_5","requires":{"flag":"r_m6_done"},"reward":{"ladderGold":[150,250,400,600,900]},"heat":{"quiet":0,"loud":30},"cooldownS":600,"rules":{"allowedWeapons":["rapier","fists"]}},
  {"id":"peerage_printing","name":"Titles for Sale","age":2,"region":"vellenza","anchor":"crime_6","requires":{"tech":"movable_type"},"reward":{"gold":[400,700]},"heat":{"quiet":10,"loud":28},"cooldownS":300,"buyers":3,"agentChance":0.33,"perSale":[150,250]},
  {"id":"bank_run","name":"Engineered Panic","age":2,"region":"vellenza","anchor":"npc_3","requires":{"flag":"r_m7_done","building":"print_shop"},"reward":{"gold":900,"iron":3},"heat":{"quiet":30,"loud":30},"cooldownS":1200,"boards":4,"timerS":180},
  {"id":"swan_futures","name":"Pickled Swan Futures","age":2,"region":"vellenza","anchor":"poi_exchange","requires":{"tech":"double_entry"},"reward":{"variable":true},"heat":{"perPamphlet":5,"perPersuade":12},"cooldownS":360,"market":{"startPrice":100,"tickS":3,"windowS":180,"crashChancePerTick":0.06,"crashAfterS":60,"crashLoss":0.7,"pamphletBoost":0.08,"persuadeBoost":0.15,"maxInvest":2000}}
]
```

### 15.5 Missions
```json
[
  {"id":"r_m1","name":"Customs and Excise","type":"main","start":{"event":"region:entered","region":"vellenza","first":true},"steps":["dock_dialogue","pay_or_fight","plug_in_outlet","meet_tooth"],"reward":{"gold":150,"flags":["r_powderhorn","r_map"]}},
  {"id":"r_m2","name":"Credit Where It's Due","shipsAs":"m2_lucia","type":"main","start":{"after":"r_m1","npc":"lucia"},"steps":["meet","raid_workshop_storeroom","recruit_and_demo_forgery","assign_crew"],"reward":{"gold":200,"crew":"lucia","flags":["r_m2_done"],"unlockCrimes":["counterfeit_coin","masterpiece_swap"]}},
  {"id":"r_m3","name":"The Banker's Lunch","type":"main","start":{"after":"r_m2","orCarryGold":1000},"steps":["lunch","open_account","collect_debt"],"reward":{"gold":300,"flags":["r_fiorduro_client","r_m3_done"],"unlock":"bank"}},
  {"id":"r_m4","name":"Powder to the People","type":"main","start":{"after":"r_m3"},"steps":["reach_grottoes","defeat_foreman","haul_keg","research_corned_powder","test_fire"],"reward":{"weapon":"flintlock","ammo":{"flintlock":20},"saltpeter":8,"unlockCrimes":["saltpeter_smuggling"],"unlockBuilding":"nitre_shed","flags":["r_m4_done"]}},
  {"id":"r_m5","name":"Stop the Presses","type":"main","start":{"after":"r_m4","npc":"letterini"},"steps":["meet_letterini","raid_censor_evidence","return_letters","defend_workshop_90s"],"reward":{"unlockTech":"movable_type","unlockBuilding":"print_shop","lairNpc":"letterini","flags":["r_m5_done"]}},
  {"id":"r_m6","name":"The Masquerade","type":"main","start":{"after":"r_m5","crimesDone":2},"steps":["enter_disguised","unveiling","duel_brisa","duchess_verdict"],"reward":{"gold":500,"weapon":"rapier","heatSet":0,"heatGainMult":{"mult":0.5,"s":600},"unlockCrimes":["duel_for_hire"],"flags":["r_volo_rival","r_m6_done"]}},
  {"id":"r_m7","name":"Run on the Bank","type":"main","start":{"after":"r_m6"},"steps":["print_rumors","post_4_boards","panic","vault_counting_floor","vault_ledger_maze","vault_deep","gondola_escape"],"reward":{"gold":1500,"iron":6,"heat":35,"flags":["r_notebooks","r_m7_done"],"unlock":"boss_gate"}},
  {"id":"r_m8","name":"Lift-Off, More or Less","type":"main","start":{"after":"r_m7"},"steps":["causeway_gauntlet","boss_maestro_volo","volo_choice"],"reward":{"gold":2000,"weapon":"blunderbuss","flags":["boss_maestro_volo"]}},
  {"id":"r_m9","name":"The Charter","type":"main","start":{"flags":["boss_maestro_volo"],"techs":["scientific_method","joint_stock","atmospheric_pump"]},"steps":["charter_cutscene","read_notebook","new_star","advance_age"],"reward":{"flags":["r_charter"],"advanceAge":true}},
  {"id":"r_s1","name":"Sit Still","type":"side","giver":"fiammetta","reward":{"gold":150,"unlock":"commission","flags":["r_s1_done"]}},
  {"id":"r_s2","name":"The Leaning Problem","type":"side","giver":"architect","cost":{"timber":10},"reward":{"gold":400,"heat":-15,"lairBuildSpeed":1.05}},
  {"id":"r_s3","name":"Heliocentric Hijinks","type":"side","giver":"stellata","reward":{"unlockTech":"heliocentrism","flags":["r_s3_done"]}},
  {"id":"r_s4","name":"A Duel of Wits (Swords Mandatory)","type":"side","giver":"captain_brisa","reward":{"weaponMods":{"rapier":{"dmgMult":1.1}}}},
  {"id":"r_s5","name":"Clockwork Heart","type":"side","giver":"tooth","reward":{"choice":{"talk":{"lairGuard":true},"fight":{"iron":6}}}},
  {"id":"r_s6","name":"The Dragon Who Charged Interest","type":"side","start":{"during":"r_m7","room":"vault_side"},"boss":"dragon_elder_renaissance","reward":{"gold":1200,"item":"gilded_scale","upgrades":{"goldMult":1.1}}},
  {"id":"r_s7","name":"Spam Folder","type":"side","giver":"stellata","start":{"after":"r_s3","night":true},"reward":{"lore":"swarm_broadcast_2","upgrades":{"flaskBonus":1}}},
  {"id":"r_s9","name":"Lessons in Pointiness","type":"side","giver":"tessera","start":{"after":"r_m6"},"steps":["lesson_measure","lesson_bind","lesson_feint","duel_headmistress"],"reward":{"weapon":"saber"}},
  {"id":"r_s8","name":"Guild Dues","type":"side","giver":"apprentices","reward":{"lairCostMult":0.9,"crewLoyalty":{"lucia":"max"}}}
]
```

### 15.6 Lair buildings
```json
[
  {"id":"nitre_shed","name":"Nitre Shed","age":2,"cost":{"gold":400,"timber":10},"unlock":{"flag":"r_m4_done"},"effect":{"produce":{"saltpeter":1,"everyS":120,"cap":20}}},
  {"id":"powder_mill","name":"Powder Mill","age":2,"cost":{"gold":600,"iron":4},"unlock":{"tech":"corned_powder"},"effect":{"craft":[{"in":{"saltpeter":1},"out":{"ammo.flintlock":6}},{"in":{"saltpeter":1},"out":{"ammo.blunderbuss":3}}]}},
  {"id":"print_shop","name":"Print Shop","age":2,"cost":{"gold":500},"unlock":{"flag":"r_m5_done"},"effect":{"pamphlets":{"batch":5,"costEach":50,"heatEach":-6}}},
  {"id":"counting_house","name":"Counting House","age":2,"cost":{"gold":800},"unlock":{"tech":"letters_of_credit"},"effect":{"bankAccess":true,"goldPerYear":50}},
  {"id":"atelier","name":"Atelier","age":2,"cost":{"gold":700},"unlock":{"tech":"patronage"},"effect":{"commissionFromLair":true,"contractor":"fiammetta","goldPerYear":60}},
  {"id":"fencing_salle","name":"Fencing Salle","age":2,"cost":{"gold":600,"iron":2},"unlock":{"tech":"fencing_treatise"},"effect":{"trainingDummy":true,"upgrades":{"staminaBonus":10}}},
  {"id":"observatory","name":"Observatory","age":2,"cost":{"gold":900,"iron":2},"unlock":{"tech":"heliocentrism"},"effect":{"loreAtNight":true,"revealNests":true}},
  {"id":"clocktower","name":"Clocktower","age":2,"cost":{"gold":1200,"iron":6},"unlock":{"tech":"clockwork_escapement"},"effect":{"lairGuard":"clockwork_sentry","researchYearsMult":0.95}}
]
```

### 15.7 Heat tiers
```json
{"guard":"musketeer","decay":{"perS":0.125,"lairMult":2},
 "tiers":[
  {"min":0,"name":"Unremarkable","spawn":null},
  {"min":25,"name":"Talked About","spawn":{"patrol":["musketeer","musketeer"]},"townSafe":true},
  {"min":50,"name":"Wanted","spawn":{"everyS":60,"squad":["musketeer","musketeer","musketeer","fencer"]},"townSafe":false,"shopMarkup":1.2},
  {"min":75,"name":"Notorious","spawn":{"everyS":45,"oneOf":[["musketeer:sergeant","musketeer","musketeer","musketeer","musketeer"],["clockwork_sentry","clockwork_sentry"]],"plus":["bandit:bravo"]},"gondolasClosed":true},
  {"min":100,"name":"Public Enemy of the Serene Duchy","spawn":{"boss":"fencer:brisa","squad":["musketeer","musketeer","fencer"]},"onBrisaYield":{"heatSet":60},"escape":{"losBreakS":30}}],
 "buyDown":[
  {"id":"commission","cost":400,"heat":-20,"cooldownS":180},
  {"id":"pamphlet","cost":50,"heat":-6},
  {"id":"bribe_sergeant","cost":300,"heat":-15,"failsAt":100},
  {"id":"ducal_pardon","cost":900,"heat":-40}]}
```

### 15.8 NPCs
```json
[
  {"id":"duchess_ottavia","name":"The Serene Duchess Ottavia","region":"vellenza","anchor":"npc_1"},
  {"id":"lucia","name":"Lucia Ferretti","region":"vellenza","anchor":"npc_2","crew":true},
  {"id":"fiammetta","name":"Fiammetta Spruzzi","region":"vellenza","anchor":"npc_2","movesToLair":true},
  {"id":"cosima_fiorduro","name":"Donna Cosima Fiorduro","region":"vellenza","anchor":"npc_3"},
  {"id":"letterini","name":"Master Gennaro Letterini","region":"vellenza","anchor":"npc_4","movesToLair":"npc_2"},
  {"id":"architect","name":"The Architect of the Unfinished Dome","region":"vellenza","anchor":"npc_5"},
  {"id":"censor_vetto","name":"Censor-General Vetto","region":"vellenza","anchor":"npc_5","afterFlag":"r_m5_done"},
  {"id":"stellata","name":"Signora Stellata Ombroso","region":"vellenza","anchor":"npc_6"},
  {"id":"tessera","name":"Signora Tessera Lamafina","region":"vellenza","anchor":"poi_fencing_academy"},
  {"id":"captain_brisa","name":"Captain Brisa Pennacchio","region":"vellenza","anchor":"town"},
  {"id":"tooth","name":"Brass Tooth","region":"vellenza","anchor":"shop"},
  {"id":"maestro_volo","name":"Maestro Aurelio Volo","region":"lair","anchor":"npc_3","afterFlag":"r_volo_hired"}
]
```
