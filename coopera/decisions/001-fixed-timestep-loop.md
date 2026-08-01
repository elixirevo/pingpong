---
title: Fixed-timestep simulation (1/120s) with accumulator
type: decision
anchors: ["src/game.js"]
triggers: [timestep, deltaTime, frame, tick, loop]
summary: Game logic advances in fixed 1/120s steps drained from an accumulator; rendering is per-frame. Frame time is clamped to 50ms so tab switches cannot cause huge catch-up jumps.
last_verified: 95f3941
confidence: draft
---

## Decision
`gameLoop` accumulates real frame time (clamped to
`WORLD.maximumFrameTime` = 0.05s) and drains it in fixed
`WORLD.fixedStep` = 1/120s slices through `update()`. Rendering runs once
per animation frame, independent of the step count.

## Why
- Physics identical across 60/120/144Hz displays — bounce angles and
  rally speed must not depend on the player's monitor.
- The 50ms clamp prevents the "spiral of death" and teleporting balls
  after a background-tab stall (blur/hidden also auto-pause).

## Consequences for future work
- Any new gameplay feature (AI paddle, spin, power-ups) must mutate state
  inside `update(fixedStep)` — never in render or with raw frame deltas.
- Interpolation between steps is NOT implemented; at 1/120 it has not been
  needed. Revisit only if paddle motion looks steppy on high-Hz displays.
