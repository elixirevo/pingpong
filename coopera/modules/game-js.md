---
title: game.js — single-file game module
type: module
anchors: ["src/game.js"]
triggers: [game loop, state machine, phase, paddle, canvas]
summary: All gameplay lives in one IIFE in src/game.js — frozen constant blocks (WORLD/PADDLE/BALL/COLORS), a single mutable state object with a phase machine, and a fixed-timestep loop.
last_verified: 95f3941
confidence: draft
---

## Structure
- Frozen constant blocks at the top are the only tuning surface: `WORLD`
  (field 960×540, winningScore 7, fixedStep 1/120), `PADDLE` (speed 620),
  `BALL` (initialSpeed 430 → maximumSpeed 820, acceleration 1.055/hit),
  `COLORS`.
- One mutable `state` object; `state.phase` is a four-state machine:
  `ready → playing ⇄ paused → gameover` (Space toggles, R restarts,
  window blur/hidden auto-pauses).

## Invariants
- `update()` runs ONLY while `phase === "playing"`, always with the fixed
  `WORLD.fixedStep` delta — never the raw frame delta.
- Rendering happens every frame regardless of phase; game logic must not
  live in `render()`/`draw*()`.
- After any phase change mid-step the accumulator is reset to 0.
- Serve state: while `serveTimer > 0` the ball does not move; scoring
  re-serves toward the player who conceded.

## Gotchas
- Ball reset (`prepareServe`) resets `ball.speed` to `initialSpeed` —
  speed only compounds within a rally.
- DOM overlay text/labels are Korean and set in `updateInterface()`; new
  phases must extend that function or the overlay silently goes stale.
- Canvas is resolution-scaled in `resizeCanvas()` (devicePixelRatio capped
  at 2); world coordinates are always 960×540 regardless of canvas size.
