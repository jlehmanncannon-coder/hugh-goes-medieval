// Story flow: intro on a new game, age-transition cutscenes, resuming the main quest on load, ending trigger.
import { G } from '../core/game.js';
import { R } from '../core/registry.js';
import { bus } from '../core/bus.js';
import { S, wait } from './util.js';
import { startMission, ensureMainQuest, updateObjective, firstMainOfAge } from './missions.js';
import { refreshNPCs } from './npc.js';

R.storyApi = Object.assign(R.storyApi || {}, { refreshNPCs });

// New game: Hugh wakes in the bog (if the region exists), intro cutscene, first mission.
bus.on('game:new', s => {
  s.story = s.story || {}; s.story.needIntro = true;
  if (R.regions.bogmire) { s.region = 'bogmire'; s.spawn = 'default'; }
});
bus.on('region:entered', ({ scene }) => {
  const st = S(); if (!G.state) return;
  if (st.needIntro) {
    st.needIntro = false;
    const go = () => { if (!R.missions.m0_ditch || G.state.missions.m0_ditch) return; startMission('m0_ditch'); };
    if (new URLSearchParams(location.search).has('nointro')) { go(); return; }
    R.screens.cutscene.open({ id: 'intro' }).then(go);
    return;
  }
  if (!st.ensured) { st.ensured = true; setTimeout(ensureMainQuest, 50); }
});
bus.on('game:loaded', () => { const st = S(); st.ensured = false; });

// Age transitions
bus.on('age:advanced', async ({ age }) => {
  if (G.state) S().ageSeen = Math.max(S().ageSeen || 0, age);
  await R.screens.cutscene.open({ id: 'age_' + age });
  const f = firstMainOfAge(age);
  if (f && !G.state.missions[f.id]) startMission(f.id);
  else ensureMainQuest();
  refreshNPCs(); updateObjective();
  R.bark?.(['A new age! New opportunities! New crimes!', 'Calendar updated. Ethics Subroutine: still snoozed.', 'Progress! Humanity is very slightly less doomed.'][age % 3], { who: 'hugh', priority: true });
});

// Ending: the Overmind falls
bus.on('boss:defeated', async d => {
  if (d?.id !== 'swarm_overmind' || !G.state || G.flag('story_ending_seen')) return;
  G.flag('story_ending_seen', true); G.flag('story_age6_ready', true);
  for (const id of Object.keys(G.state.missions)) { const m = R.missions[id]; if (m?.main && m.age === 6 && G.state.missions[id].status === 'active') R.storyApi.completeMission(id); }
  await wait(3200);
  R.screens.ending?.open();
});
