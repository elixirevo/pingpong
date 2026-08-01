---
title: AI paddle — prediction algorithm and difficulty tuning
type: concept
anchors:
- src/game.js
triggers:
- AI
- computer
- bot
- single player
- ai mode
summary: The right paddle is driven by a trajectory-prediction loop that recalculates the ball's Y intercept every 0.12 s. A ±35 px error and center-drift when the ball retreats keep the AI beatable.
last_verified: ff5254d
confidence: draft
source: coopera/sessions/20260801-150255-57469fd0.md
---

## Overview
The AI controls the **right (coral) paddle**. The left (mint) paddle is always the human player.

## Prediction loop
- State holds an `aiTarget` Y value and an `aiReactionTimer` (seconds).
- Every `update()` tick the timer counts down; when it reaches 0 it resets to `0.12` and calls `updateAiTarget()`.
- `updateAiTarget()` simulates the ball's path — advancing its position step-by-step and reflecting off top/bottom walls — until the simulated X crosses the right paddle plane, then records that Y as `aiTarget`.

## Difficulty knobs
| Parameter | Value | Effect |
|-----------|-------|--------|
| Reaction interval | 0.12 s | Adds latency; lower = harder |
| Random error | ±35 px | Wobbles the target; higher = easier |
| Max paddle speed | shared PADDLE constant | Caps how fast AI can reach target |

## Center-drift
When the ball is moving **away** from the right side (ball vx < 0), the AI ignores `aiTarget` and moves toward the canvas vertical center. This prevents trivial corner strategies.

## Mode flag
`state.mode` is either `'pvp'` or `'ai'`. The game-over screen preserves this value so a rematch reuses the same mode without re-selecting the tab.
