# seedline-flight-20261219

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/bexjeh/seedline-flight-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/bexjeh/seedline-flight-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# SEEDLINE — Reforestation Flight

A true-3D browser flight game built on a hand-written raw WebGL engine.
No libraries, no CDN, no network requests, no external assets — every mesh,
texture-free vertex colour, particle and sound is procedural code.

You fly a crop-duster over Kestrel Valley, reseeding 24 burn plots across
12 sorties. Spray seed over ash-brown plots and watch them turn green,
scoop refills from the lake, thread the floating target ring, decide
whether to push through the smoke front or divert, and bring the aircraft
home to one of 3 airfields for a graded landing.

## The world

- Heightfield 3D valley with vertex-coloured terrain: green fields, dry
  ridges, rock, snow peaks, a reflective lake, a winding river, and
  burn scars that green up as coverage rises.
- 600+ 3D pine trees, a marked runway with threshold bars, centreline,
  edge lights and PAPI, hangars, a lookout tower, windsock and fuel drums.
- A geometry-built Seedhawk: tapered fuselage, glass canopy, dihedral
  wings with aileron stripes, tail feathers, spinning propeller, seed
  hopper, spray boom with 15 nozzles, struts, wheel pants and nav lights.
- Gradient sky with sun glow, puffy cloud clusters, distance fog,
  directional lambert shading on every mesh, soft particle spray plume,
  smoke-front wall, night rain and stars.

## Flying

| Key | Action |
| --- | --- |
| W / S | Throttle up / down (with spool lag) |
| A / D or ← / → | Roll (banked turns) |
| ↑ / ↓ or mouse | Pitch |
| SPACE | Spray seed |
| L | Scoop refill over the lake |
| C | Camera: chase / cockpit / low spray cam |
| P | Pause · R restart · M mute |

The flight model includes smoothed/buffered inputs, low-speed stall with
nose drop and shake, overspeed shake, fuel burn, tank weight affecting
handling, wind drift on the spray plume, per-part damage
(engine/flap/gear/tank/wing/radio), graded landings
(sink rate, centreline, touchdown speed, bounces, rollout) and a crash
report naming the failed part. Engine audio is procedural WebAudio.

Campaign scope shown on the sortie board and logbook: 12 sorties,
24 burn plots, 4 airframes, 18 refits, 24 feats, 3 airfields.

## Run it

Serve the `game/` folder with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8000
# http://localhost:8000/
```

Deterministic staging modes render fixed scenes for screenshots:
`index.html?shot=cover|cockpit|spray|landing`
(golden-hour chase, midday cockpit, dusk spray run, night storm landing).

## Source layout

- `game/src/gl-engine.js` — matrices, seeded RNG, geometry builder, shaders
- `game/src/terrain-valley.js` — valley, lake, airfield, forest, ring
- `game/src/aircraft-model.js` — Seedhawk + propeller geometry
- `game/src/sky-weather.js` — sky dome shader, clouds, stars
- `game/src/spray-particles.js` — spray plume, smoke front, rain
- `game/src/flight-model.js` — flight state and handling model
- `game/src/missions-sorties.js` — campaign data
- `game/src/hud-instruments.js` — DOM HUD, gauges, landing grade
- `game/src/main.js` — scene assembly, cameras, input, audio, staging
