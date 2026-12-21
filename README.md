# SLINGSPAN

**Reeling a weighted gyro-drogue in or out on a winch cable behind your tail continuously alters your center of gravity, pendulum whip tension, and gyroscopic precession steering, letting you slingshot around sky-pylons, snap-tighten turn radius, or fight cable resonance.**

Zero-dependency desktop-browser flight game: golden-hour Canvas 2D 3D projection, 6× sub-stepped coupled flight + 14-segment cable + gyro precession solver, lit cockpit gauges, procedural WebAudio.

## How to Play
1. Pick any of **1440 rigs** (`6×5×6×8`) and **8 courses** in the Hangar Matrix.
2. Clear the 5-pylon chain (`P1`→`P5`): long cable = stable weathervane / wide arcs / dive-slack risk; reel in mid-turn (`Q`/`R`/Wheel Up) for ice-skater whip turns; high-RPM **gyro precession** resists swing-plane change and precesses the whip plane orthogonally when reeling during sway; dive-to-pullup triggers clamped taut snaps; sweep cable onto a pylon collar to orbit then press `Space` to fling; counter-bank or reel to damp sway resonance.
3. Land cleanly on Valley Runway (`00/18`) after all 5 pylons.

## Controls
- **Pitch/Roll:** `W`/`S`/`A`/`D`, Arrows, Left-Mouse Drag · **Throttle:** `Shift`/`Ctrl`
- **Reel In/Out:** `Q`/`E`, `R`/`F`, Mouse Wheel · **Release Anchor:** `Space`
- **Camera / Pause / Help / Hangar / Mute / Restart:** `C` / `P` or `Esc` / `H` / `M` / `V` / `Backspace`

## Matrix (`1440 RIGS · 8 COURSES`)
`6 Airframes` (distinct ODEs, liveries, wings, `conv`/`twin`/`vtail`/`ttail`) × `5 Winches` (`13.8–27.5 kN`) × `6 Drogues` (`105–275 kg`, `gyroInertia`, distinct silhouettes) × `8 Winds` (laminar to `14 m/s` cross-gale) × `8 Courses` (distinct valley geometry, palettes, 5-pylon layouts = `11,520` sorties).

## File Map
`main.ts`, `shots.json`, `game/index.html`, `game/style.css`, and 33 ES modules in `game/src/`:
`vec3`, `physicsConstants`, `cameraMath`, `airframeCatalog`, `winchCatalog`, `drogueCatalog`, `windCatalog`, `courseCatalog`, `sortieMatrix`, `windField`, `terrainHeight`, `pylonField`, `drogueAero`, `gyroPrecession`, `tetherSolver`, `airframePhysics`, `coupledSim`, `skyRenderer`, `terrainMesh`, `runwayRenderer`, `pylonRenderer`, `aircraftRenderer`, `cableRenderer`, `sceneCompositor`, `hudTelemetry`, `cockpitGauges`, `minimap`, `audioSynth`, `inputController`, `menus`, `results`, `shotPresets`, `main`.

<!-- badges -->

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/loong20001018-sys/slingspan/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/loong20001018-sys/slingspan/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
