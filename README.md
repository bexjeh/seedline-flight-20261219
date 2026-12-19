# seedline-flight-20261219

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/bexjeh/seedline-flight-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/bexjeh/seedline-flight-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# SEEDLINE — Seed-Bomber Reforestation

Pilot a seed-spraying aircraft restoring a wildfire burn scar in Ember Valley.
Scoop seed from Mirror Lake, make low spray passes over brown burn plots and
watch them turn green, and land before smoke fronts close the airfields.
A complete flight game in one HTML file and fourteen small JavaScript modules —
no downloads, no external assets, keyboard and mouse.

## The season in numbers

- **12 sorties** on the mission board, from First Green to Whole Valley
- **24 burn plots**, each with its own coverage percentage and name
- **4 airframes** — Moth, Heron, Albatross, Kestrel — with different tank,
  power, agility and economy
- **18 refits** in the hangar (wide boom, scoop lip, smoke filters, PAPI lens…)
- **24 feats** in the logbook, plus a timestamped flight recorder
- 3 airfields (Ember Field, Pine Flat, Ash Creek), 6 damageable parts
  (engine, flap, gear, tank, wing, radio) repaired on turnaround

## How it flies

- **W / S** or **Shift / Ctrl** — throttle, with gradual spool-up
- **Arrow keys / mouse** — pitch and roll; inputs are buffered so taps count
- **SPACE** — release the seed plume (fly low; wind drifts it downwind)
- **C** — cockpit view with seven lit gauges / chase view
- **G** gear · **F** flaps · **P** pause · **R** restart · **M** mute · **H** help
- **1** mission board · **2** hangar · **3** valley map · **4** logbook

Stall below 58 kt, overspeed shake above 168 kt, a full seed tank makes the
aircraft sluggish, fuel burn forces decisions, and crosswind pushes every
approach sideways. Skim Mirror Lake low and fast to scoop a refill. When a
smoke front closes a field you choose: push through and hurt the engine, or
divert like a professional. Every landing is graded on sink rate, centreline
and touchdown speed, with PAPI lights (two white, two red means on glide).

Progress — credits, airframe, refits, feats, landings — persists in
localStorage between sessions. Sound is procedural WebAudio: engine hum,
spray, scoop splash and warning tones.

## Run it

Open `game/index.html` through any static file server, for example:

```sh
cd game && python3 -m http.server 8000
# then visit http://localhost:8000/
```

Screenshot staging modes render fixed deterministic scenes:
`?shot=cover`, `?shot=cockpit`, `?shot=spray`, `?shot=landing`.

## Source layout

Each file in `game/src/` owns one system: `flight-model.js`,
`terrain-valley.js`, `aircraft-render.js`, `cockpit-panel.js`,
`hud-instruments.js`, `missions-sorties.js`, `smoke-fronts-weather.js`,
`spray-coverage.js`, `hangar-refits.js`, `damage-repairs.js`,
`landing-grader.js`, `flight-recorder.js`, `audio-engine.js`,
`save-season.js`, wired together by `main.js`.
