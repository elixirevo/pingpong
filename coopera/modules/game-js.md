---
title: game.js — single-file game module
type: module
anchors:
- src/game.js
triggers:
- game loop
- state machine
- phase
- paddle
- canvas
summary: 'game.js now also contains an AI mode: a state.mode flag (''pvp''|''ai''), an AI prediction function, a reaction timer, and conditional UI hiding for P2 key hints.'
last_verified: 95f3941
confidence: draft
source: coopera/sessions/20260801-150255-57469fd0.md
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


### Session update
## AI mode additions (2026-08-02)
- `state.mode` — `'pvp'` | `'ai'`; persists across rematches.
- `state.aiTarget`, `state.aiReactionTimer` — prediction state for the right paddle.
- `updateAiTarget()` — simulates ball trajectory with wall reflections to find Y intercept at the right paddle plane.
- `update()` branches on `state.mode`: in `'ai'` mode the right paddle moves toward `aiTarget` (with ±35 px error) or center-drifts when the ball retreats.
- `updateInterface()` hides P2 key hints and labels the right side 'COMPUTER / AI' when `state.mode === 'ai'`.
