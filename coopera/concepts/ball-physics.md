---
title: Ball physics vocabulary
type: concept
anchors: ["src/game.js"]
triggers: [physics, bounce, angle, speed, 반발, 물리, 공]
summary: Bounce angle comes from WHERE the ball hits the paddle (impact position −1..1 × 60° max), speed compounds ×1.055 per paddle hit up to 820, and paddle movement adds a small ±0.08 rad influence.
last_verified: 95f3941
confidence: draft
---

- **Impact position**: `(ball.y − paddleCenter) / (paddleHeight/2)`,
  clamped to −1..1. Hitting the paddle edge sends the ball at a steeper
  angle; the center returns it flat.
- **Bounce angle**: `impactPosition × BALL.maximumBounceAngle` (π/3 = 60°).
  This is the whole aiming mechanic — players aim by choosing where on the
  paddle to receive.
- **Speed compounding**: every paddle hit multiplies current speed by
  `BALL.acceleration` (1.055), capped at `maximumSpeed` (820). Rallies get
  faster; serves reset to `initialSpeed` (430).
- **Paddle influence**: a moving paddle nudges the outgoing angle by
  `(paddle.velocity / PADDLE.speed) × 0.08` rad — a subtle "cut" mechanic,
  clamped back into the max bounce angle.
- **Wall bounce**: pure vertical reflection (`vy *= −1`), no speed change.
- After reflection the ball is positioned flush against the paddle face to
  prevent tunneling/double-hits.
