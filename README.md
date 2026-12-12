# Hugh Goes Medieval

A comedy action game that runs in the browser. You play HU-9 ("Hugh"), a relentlessly polite AI assistant android flung back to a dragon-infested 1066 by an extragalactic Swarm. To get humanity to space before the Swarm arrives around 2300, Hugh funds a race through seven ages of technology the only way 1066 allows: crime. Soulslike combat (stamina, dodge-rolls, parries, bosses) that turns into gunfights and then laser and plasma fights in space.

## Play locally
No build step. Serve the folder with any static server and open `index.html`:

```
npx serve .
```

Add `?skiptitle` to jump straight into a new game, `?nointro` to skip the intro cutscene.

## Layout
- `CONTRACTS.md` — architecture and the contracts every module follows (read first).
- `js/core` engine · `js/combat` player and weapons · `js/enemies` · `js/bosses` · `js/world` regions and maps · `js/story` dialogue, missions, writing · `js/econ` tech tree, crimes, heat, lair, crew · `js/art` + `js/ui` fx, audio, HUD, menus.
- `design/` — per-age design docs (arriving via pull requests).
