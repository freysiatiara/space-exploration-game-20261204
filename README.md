# space-exploration-game-20261204

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/freysiatiara/space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/freysiatiara/space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Stellar Drift — Cartographer of the Far Belt**

An entry for the make.fun bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Pilot the surveyor **SV Kestrel** across a procedurally charted belt. Thrust and
drift with real inertia, mind your fuel, scan six sites — an ice planet, a
fuel depot, a derelict station, a volcanic moon, a pale comet, and an alien
artifact — fill the catalog, and bring the data home before the six-minute
survey window closes. The further a site, the richer its data; the derelict's
deep-scan array charts the far belt.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No build step, no network requests, no libraries — plain Canvas 2D.

```sh
node serve.ts
# open http://localhost:8080
```

| Key | Action |
| --- | --- |
| W / ↑ | Thrust (burns fuel) |
| A D / ← → | Steer |
| S / ↓ | Brake |
| E (hold) | Scan a nearby site |
| Q | Long-range signal ping |
| P | Pause · M mute · R restart after a mission ends |

Win by cataloguing all 6 sites and returning to Home Base. Lose by running
dry adrift or by letting the survey window close.

## Layout

- `game/index.html` — page shell, one canvas
- `game/src/main.js` — boot, frame loop, screen flow
- `game/src/config.js` — mission, ship, scan and palette tunables
- `game/src/random.js` — seeded generator (mulberry32)
- `game/src/world.js` — procedural belt: stars, nebulas, base, six sites
- `game/src/ship.js` — inertia, thrust, drag, fuel
- `game/src/input.js` — keyboard and mouse state
- `game/src/scan.js` — hold-to-scan, discoveries, signal ping
- `game/src/log.js` — the discovery log
- `game/src/render.js` — all canvas drawing: belt, ship, HUD, screens
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/shots.js` — deterministic screenshot scenes (autopilot)
- `game/src/state.js` — the whole game state in one place
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (Node 22 stdlib only)
- `screenshots/` — 4 real renders of the game in a browser

## Hand in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged with `?shot=start|play|scan|end&seed=1` — each scene
plays the real rules forward with an autopilot, so every frame is a genuine
render of the game.
