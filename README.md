# SLINGSPAN

**Reeling a weighted gyro-drogue in or out on a winch cable behind your tail continuously alters your center of gravity and pendulum whip tension, letting you slingshot around sky-pylons, snap-tighten turn radius, or fight cable resonance.**

Zero-dependency desktop-browser flight game: Canvas 2D 3D projection, 6× sub-stepped coupled flight + 14-segment cable solver, lit cockpit gauges, procedural WebAudio.

## How to Play
1. Pick a rig in Hangar Matrix (or fly the default rig).
2. Clear the 5-pylon slingshot chain (`P1`→`P5`): long cable = stable weathervane / wide arcs / dive-slack risk; reel in mid-turn (`Q`/`R`/Wheel Up) for ice-skater whip turns; diving creates cyan slack, pulling up snaps taut with pitch/yaw impulse; sweep cable across a pylon collar to latch pivot orbit, then `Space` to fling; counter-bank or change reel length to damp sway resonance.
3. Land on Valley Runway (`00/18`) after clearing all 5 pylons.

## Controls
- **Pitch / Roll:** `W`/`S`/`A`/`D`, Arrows, or Left-Mouse Drag · **Throttle:** `Shift`/`Ctrl`
- **Reel In/Out:** `Q`/`E`, `R`/`F`, or Mouse Wheel · **Release Anchor:** `Space`
- **Camera / Pause / Help / Hangar / Mute / Restart:** `C` / `P` or `Esc` / `H` / `M` / `V` / `Backspace`

## Matrix (`16 RIGS FLYING - 1440 MATRIX`)
- **V1 Flying:** `2 Airframes × 2 Winches × 2 Drogues × 2 Winds = 16 rigs` (real coupled ODE constants).
- **Expansion Schema:** `6 × 5 × 6 × 8 = 1440 rigs` via catalog rows only.

## File Map
`main.ts`, `shots.json`, `game/index.html`, `game/style.css`, and 31 ES modules in `game/src/`:
`vec3`, `physicsConstants`, `cameraMath`, `airframeCatalog`, `winchCatalog`, `drogueCatalog`, `windCatalog`, `sortieMatrix`, `windField`, `terrainHeight`, `pylonField`, `drogueAero`, `tetherSolver`, `airframePhysics`, `coupledSim`, `skyRenderer`, `terrainMesh`, `runwayRenderer`, `pylonRenderer`, `aircraftRenderer`, `cableRenderer`, `sceneCompositor`, `hudTelemetry`, `cockpitGauges`, `minimap`, `audioSynth`, `inputController`, `menus`, `results`, `shotPresets`, `main`.

<!-- badges -->

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/loong20001018-sys/slingspan/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/loong20001018-sys/slingspan/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
