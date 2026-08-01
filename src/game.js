(() => {
  "use strict";

  const WORLD = Object.freeze({
    width: 960,
    height: 540,
    winningScore: 7,
    fixedStep: 1 / 120,
    maximumFrameTime: 0.05,
  });

  const PADDLE = Object.freeze({
    width: 18,
    height: 112,
    inset: 42,
    speed: 620,
  });

  const BALL = Object.freeze({
    radius: 10,
    initialSpeed: 430,
    maximumSpeed: 820,
    acceleration: 1.055,
    maximumBounceAngle: Math.PI / 3,
    serveDelay: 0.85,
  });

  const COLORS = Object.freeze({
    mint: "#52f2cb",
    coral: "#ff7968",
    ink: "#f5f7fb",
    yellow: "#f6d45f",
  });

  const AI = Object.freeze({
    reactionInterval: 0.12,
    errorRange: 35,
  });

  const canvas = document.querySelector("#gameCanvas");
  const context = canvas.getContext("2d");
  const overlay = document.querySelector("#gameOverlay");
  const overlayEyebrow = document.querySelector("#overlayEyebrow");
  const overlayTitle = document.querySelector("#overlayTitle");
  const overlayCopy = document.querySelector("#overlayCopy");
  const primaryAction = document.querySelector("#primaryAction");
  const primaryActionLabel = primaryAction.querySelector("span");
  const resetButton = document.querySelector("#resetButton");
  const matchStatus = document.querySelector("#matchStatus");
  const leftScore = document.querySelector("#leftScore");
  const rightScore = document.querySelector("#rightScore");
  const modeSelector = document.querySelector("#modeSelector");
  const mode2pButton = document.querySelector("#mode2pButton");
  const modeAiButton = document.querySelector("#modeAiButton");
  const rightPlayerIndex = document.querySelector("#rightPlayerIndex");
  const rightPlayerName = document.querySelector("#rightPlayerName");
  const p2Controls = document.querySelector("#p2Controls");

  if (!context) {
    throw new Error("Canvas 2D context를 사용할 수 없습니다.");
  }

  const pressedKeys = new Set();
  const gameplayKeys = new Set([
    "KeyW",
    "KeyS",
    "ArrowUp",
    "ArrowDown",
    "Space",
    "KeyR",
  ]);

  const state = {
    phase: "ready",
    mode: "2p",
    scores: { left: 0, right: 0 },
    winner: null,
    serveTimer: 0,
    nextServeDirection: 1,
    lastTimestamp: performance.now(),
    accumulator: 0,
    aiTarget: WORLD.height / 2,
    aiReactionTimer: 0,
    leftPaddle: createPaddle(PADDLE.inset, COLORS.mint),
    rightPaddle: createPaddle(
      WORLD.width - PADDLE.inset - PADDLE.width,
      COLORS.coral,
    ),
    ball: {
      x: WORLD.width / 2,
      y: WORLD.height / 2,
      vx: 0,
      vy: 0,
      speed: BALL.initialSpeed,
    },
  };

  function createPaddle(x, color) {
    return {
      x,
      y: (WORLD.height - PADDLE.height) / 2,
      width: PADDLE.width,
      height: PADDLE.height,
      velocity: 0,
      color,
      flash: 0,
    };
  }

  function clamp(value, minimum, maximum) {
    return Math.min(Math.max(value, minimum), maximum);
  }

  function randomServeAngle() {
    const minimumAngle = 0.08;
    const maximumAngle = 0.34;
    const magnitude =
      minimumAngle + Math.random() * (maximumAngle - minimumAngle);
    return Math.random() < 0.5 ? -magnitude : magnitude;
  }

  function centerPaddles() {
    const centeredY = (WORLD.height - PADDLE.height) / 2;
    state.leftPaddle.y = centeredY;
    state.leftPaddle.velocity = 0;
    state.leftPaddle.flash = 0;
    state.rightPaddle.y = centeredY;
    state.rightPaddle.velocity = 0;
    state.rightPaddle.flash = 0;
  }

  function prepareServe(direction = Math.random() < 0.5 ? -1 : 1) {
    const angle = randomServeAngle();
    state.nextServeDirection = direction;
    state.serveTimer = BALL.serveDelay;
    state.ball.x = WORLD.width / 2;
    state.ball.y = WORLD.height / 2;
    state.ball.speed = BALL.initialSpeed;
    state.ball.vx = Math.cos(angle) * state.ball.speed * direction;
    state.ball.vy = Math.sin(angle) * state.ball.speed;
  }

  function resetMatch({ startPlaying }) {
    pressedKeys.clear();
    state.scores.left = 0;
    state.scores.right = 0;
    state.winner = null;
    state.accumulator = 0;
    state.lastTimestamp = performance.now();
    state.aiTarget = WORLD.height / 2;
    state.aiReactionTimer = 0;
    centerPaddles();
    prepareServe();
    state.phase = startPlaying ? "playing" : "ready";
    updateInterface();
    canvas.focus({ preventScroll: true });
  }

  function startMatch() {
    resetMatch({ startPlaying: true });
  }

  function pauseMatch() {
    if (state.phase !== "playing") {
      return;
    }

    state.phase = "paused";
    pressedKeys.clear();
    updateInterface();
  }

  function resumeMatch() {
    if (state.phase !== "paused") {
      return;
    }

    state.phase = "playing";
    state.accumulator = 0;
    state.lastTimestamp = performance.now();
    updateInterface();
    canvas.focus({ preventScroll: true });
  }

  function toggleMatch() {
    if (state.phase === "ready" || state.phase === "gameover") {
      startMatch();
      return;
    }

    if (state.phase === "playing") {
      pauseMatch();
      return;
    }

    resumeMatch();
  }

  function updateInterface() {
    leftScore.textContent = String(state.scores.left);
    rightScore.textContent = String(state.scores.right);
    canvas.dataset.gameState = state.phase;

    const isAi = state.mode === "ai";
    rightPlayerIndex.textContent = isAi ? "COMPUTER" : "PLAYER 02";
    rightPlayerName.textContent = isAi ? "AI" : "코랄";
    p2Controls.hidden = isAi;

    if (state.phase === "ready") {
      matchStatus.textContent = "READY";
      overlay.hidden = false;
      modeSelector.hidden = false;
      overlayEyebrow.textContent = isAi ? "VS AI" : "LOCAL 2P";
      overlayTitle.textContent = isAi ? "AI와 대결" : "두 명, 하나의 키보드";
      overlayCopy.textContent = isAi
        ? "AI 상대로 실력을 겨뤄보세요. 먼저 7점을 얻으면 승리합니다."
        : "같은 화면에서 바로 겨뤄보세요. 먼저 7점을 얻는 플레이어가 승리합니다.";
      primaryActionLabel.textContent = "게임 시작";
      return;
    }

    if (state.phase === "paused") {
      matchStatus.textContent = "PAUSED";
      overlay.hidden = false;
      modeSelector.hidden = true;
      overlayEyebrow.textContent = "PAUSED";
      overlayTitle.textContent = "잠시 멈췄어요";
      overlayCopy.textContent =
        "준비되면 이어서 시작하세요. 현재 점수와 공의 위치는 그대로 유지됩니다.";
      primaryActionLabel.textContent = "계속하기";
      return;
    }

    if (state.phase === "gameover") {
      const winnerName = isAi
        ? (state.winner === "left" ? "플레이어" : "AI")
        : (state.winner === "left" ? "민트" : "코랄");
      matchStatus.textContent = "MATCH OVER";
      overlay.hidden = false;
      modeSelector.hidden = false;
      overlayEyebrow.textContent = "WINNER";
      overlayTitle.textContent = `${winnerName} 승리!`;
      overlayCopy.textContent =
        `최종 스코어 ${state.scores.left} : ${state.scores.right}. ` +
        "Space 또는 아래 버튼으로 새 경기를 시작하세요.";
      primaryActionLabel.textContent = "다시 겨루기";
      return;
    }

    modeSelector.hidden = true;
    overlay.hidden = true;
    matchStatus.textContent = state.serveTimer > 0 ? "SERVE" : "RALLY";
  }

  function setMode(mode) {
    state.mode = mode;
    mode2pButton.classList.toggle("is-active", mode === "2p");
    modeAiButton.classList.toggle("is-active", mode === "ai");
    updateInterface();
  }

  function animateScore(side) {
    const element = side === "left" ? leftScore : rightScore;
    element.classList.remove("is-scored");
    requestAnimationFrame(() => {
      element.classList.add("is-scored");
      window.setTimeout(() => element.classList.remove("is-scored"), 240);
    });
  }

  function scorePoint(side) {
    state.scores[side] += 1;
    animateScore(side);

    if (state.scores[side] >= WORLD.winningScore) {
      state.phase = "gameover";
      state.winner = side;
      state.ball.vx = 0;
      state.ball.vy = 0;
      updateInterface();
      return;
    }

    const directionTowardOpponent = side === "left" ? 1 : -1;
    prepareServe(directionTowardOpponent);
    updateInterface();
  }

  function updatePaddle(paddle, direction, deltaTime) {
    paddle.velocity = direction * PADDLE.speed;
    paddle.y += paddle.velocity * deltaTime;
    paddle.y = clamp(paddle.y, 0, WORLD.height - paddle.height);
    paddle.flash = Math.max(0, paddle.flash - deltaTime * 5);
  }

  function ballOverlapsPaddle(paddle) {
    return (
      state.ball.x + BALL.radius >= paddle.x &&
      state.ball.x - BALL.radius <= paddle.x + paddle.width &&
      state.ball.y + BALL.radius >= paddle.y &&
      state.ball.y - BALL.radius <= paddle.y + paddle.height
    );
  }

  function reflectBallFromPaddle(paddle, direction) {
    const paddleCenter = paddle.y + paddle.height / 2;
    const impactPosition = clamp(
      (state.ball.y - paddleCenter) / (paddle.height / 2),
      -1,
      1,
    );
    const bounceAngle = impactPosition * BALL.maximumBounceAngle;
    const nextSpeed = Math.min(
      Math.hypot(state.ball.vx, state.ball.vy) * BALL.acceleration,
      BALL.maximumSpeed,
    );
    const paddleInfluence = (paddle.velocity / PADDLE.speed) * 0.08;
    const influencedAngle = clamp(
      bounceAngle + paddleInfluence,
      -BALL.maximumBounceAngle,
      BALL.maximumBounceAngle,
    );

    state.ball.speed = nextSpeed;
    state.ball.vx = Math.cos(influencedAngle) * nextSpeed * direction;
    state.ball.vy = Math.sin(influencedAngle) * nextSpeed;
    paddle.flash = 1;

    if (direction > 0) {
      state.ball.x = paddle.x + paddle.width + BALL.radius;
    } else {
      state.ball.x = paddle.x - BALL.radius;
    }
  }

  function predictBallY() {
    const { x, y, vx, vy } = state.ball;
    if (vx <= 0) return WORLD.height / 2;

    const t = (state.rightPaddle.x - x) / vx;
    let predictedY = y + vy * t;

    const lo = BALL.radius;
    const span = WORLD.height - 2 * BALL.radius;
    predictedY -= lo;
    predictedY = ((predictedY % (2 * span)) + 2 * span) % (2 * span);
    if (predictedY > span) predictedY = 2 * span - predictedY;
    return predictedY + lo;
  }

  function updateAI(deltaTime) {
    state.aiReactionTimer -= deltaTime;
    if (state.aiReactionTimer <= 0) {
      state.aiReactionTimer = AI.reactionInterval;
      const base = state.ball.vx > 0 ? predictBallY() : WORLD.height / 2;
      const error = (Math.random() * 2 - 1) * AI.errorRange;
      state.aiTarget = clamp(
        base + error,
        BALL.radius + PADDLE.height / 2,
        WORLD.height - BALL.radius - PADDLE.height / 2,
      );
    }

    const paddleCenter = state.rightPaddle.y + PADDLE.height / 2;
    const diff = state.aiTarget - paddleCenter;
    const direction = diff > 5 ? 1 : diff < -5 ? -1 : 0;
    updatePaddle(state.rightPaddle, direction, deltaTime);
  }

  function updateBall(deltaTime) {
    if (state.serveTimer > 0) {
      state.serveTimer = Math.max(0, state.serveTimer - deltaTime);

      if (state.serveTimer === 0) {
        updateInterface();
      }
      return;
    }

    state.ball.x += state.ball.vx * deltaTime;
    state.ball.y += state.ball.vy * deltaTime;

    if (state.ball.y - BALL.radius <= 0 && state.ball.vy < 0) {
      state.ball.y = BALL.radius;
      state.ball.vy *= -1;
    } else if (
      state.ball.y + BALL.radius >= WORLD.height &&
      state.ball.vy > 0
    ) {
      state.ball.y = WORLD.height - BALL.radius;
      state.ball.vy *= -1;
    }

    if (state.ball.vx < 0 && ballOverlapsPaddle(state.leftPaddle)) {
      reflectBallFromPaddle(state.leftPaddle, 1);
    } else if (
      state.ball.vx > 0 &&
      ballOverlapsPaddle(state.rightPaddle)
    ) {
      reflectBallFromPaddle(state.rightPaddle, -1);
    }

    if (state.ball.x + BALL.radius < 0) {
      scorePoint("right");
    } else if (state.ball.x - BALL.radius > WORLD.width) {
      scorePoint("left");
    }
  }

  function update(deltaTime) {
    const leftDirection =
      Number(pressedKeys.has("KeyS")) - Number(pressedKeys.has("KeyW"));
    updatePaddle(state.leftPaddle, leftDirection, deltaTime);

    if (state.mode === "ai") {
      updateAI(deltaTime);
    } else {
      const rightDirection =
        Number(pressedKeys.has("ArrowDown")) -
        Number(pressedKeys.has("ArrowUp"));
      updatePaddle(state.rightPaddle, rightDirection, deltaTime);
    }

    updateBall(deltaTime);
  }

  function drawBackground() {
    const background = context.createLinearGradient(
      0,
      0,
      WORLD.width,
      WORLD.height,
    );
    background.addColorStop(0, "#0a1a28");
    background.addColorStop(0.48, "#07131f");
    background.addColorStop(1, "#101522");
    context.fillStyle = background;
    context.fillRect(0, 0, WORLD.width, WORLD.height);

    const mintGlow = context.createRadialGradient(0, 0, 0, 0, 0, 420);
    mintGlow.addColorStop(0, "rgba(82, 242, 203, 0.10)");
    mintGlow.addColorStop(1, "rgba(82, 242, 203, 0)");
    context.fillStyle = mintGlow;
    context.fillRect(0, 0, 430, WORLD.height);

    const coralGlow = context.createRadialGradient(
      WORLD.width,
      WORLD.height,
      0,
      WORLD.width,
      WORLD.height,
      440,
    );
    coralGlow.addColorStop(0, "rgba(255, 121, 104, 0.09)");
    coralGlow.addColorStop(1, "rgba(255, 121, 104, 0)");
    context.fillStyle = coralGlow;
    context.fillRect(WORLD.width - 450, 80, 450, WORLD.height - 80);

    context.strokeStyle = "rgba(255, 255, 255, 0.035)";
    context.lineWidth = 1;

    for (let x = 60; x < WORLD.width; x += 60) {
      context.beginPath();
      context.moveTo(x, 0);
      context.lineTo(x, WORLD.height);
      context.stroke();
    }

    for (let y = 60; y < WORLD.height; y += 60) {
      context.beginPath();
      context.moveTo(0, y);
      context.lineTo(WORLD.width, y);
      context.stroke();
    }

    context.strokeStyle = "rgba(255, 255, 255, 0.16)";
    context.lineWidth = 2;
    context.setLineDash([10, 14]);
    context.beginPath();
    context.moveTo(WORLD.width / 2, 22);
    context.lineTo(WORLD.width / 2, WORLD.height - 22);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "rgba(255, 255, 255, 0.18)";
    context.fillRect(0, 0, WORLD.width, 2);
    context.fillRect(0, WORLD.height - 2, WORLD.width, 2);
  }

  function drawPaddle(paddle) {
    const flashAmount = paddle.flash;

    context.save();
    context.shadowColor = paddle.color;
    context.shadowBlur = 16 + flashAmount * 18;
    context.fillStyle = paddle.color;
    context.beginPath();
    context.roundRect(
      paddle.x,
      paddle.y,
      paddle.width,
      paddle.height,
      PADDLE.width / 2,
    );
    context.fill();

    context.globalAlpha = 0.45;
    context.fillStyle = COLORS.ink;
    context.beginPath();
    context.roundRect(
      paddle.x + 4,
      paddle.y + 8,
      3,
      paddle.height - 16,
      2,
    );
    context.fill();
    context.restore();
  }

  function drawBall() {
    const ballSpeed = Math.hypot(state.ball.vx, state.ball.vy);

    if (state.serveTimer === 0 && ballSpeed > 0) {
      for (let index = 5; index >= 1; index -= 1) {
        const offset = index * 0.012;
        const trailX = state.ball.x - state.ball.vx * offset;
        const trailY = state.ball.y - state.ball.vy * offset;
        context.beginPath();
        context.arc(
          trailX,
          trailY,
          Math.max(2, BALL.radius - index * 1.35),
          0,
          Math.PI * 2,
        );
        context.fillStyle = `rgba(245, 247, 251, ${0.035 * (6 - index)})`;
        context.fill();
      }
    }

    context.save();
    context.shadowColor = COLORS.ink;
    context.shadowBlur = 20;
    context.fillStyle = COLORS.ink;
    context.beginPath();
    context.arc(
      state.ball.x,
      state.ball.y,
      BALL.radius,
      0,
      Math.PI * 2,
    );
    context.fill();

    context.shadowBlur = 0;
    context.fillStyle = "rgba(82, 242, 203, 0.65)";
    context.beginPath();
    context.arc(
      state.ball.x - 2.5,
      state.ball.y - 2.5,
      3,
      0,
      Math.PI * 2,
    );
    context.fill();
    context.restore();
  }

  function drawServeIndicator() {
    if (state.phase !== "playing" || state.serveTimer <= 0) {
      return;
    }

    const progress = 1 - state.serveTimer / BALL.serveDelay;
    context.save();
    context.globalAlpha = 0.34 + Math.sin(progress * Math.PI) * 0.34;
    context.fillStyle = COLORS.yellow;
    context.font =
      '800 13px "SFMono-Regular", Consolas, "Liberation Mono", monospace';
    context.textAlign = "center";
    context.letterSpacing = "4px";
    context.fillText("SERVE", WORLD.width / 2, WORLD.height / 2 - 30);
    context.restore();
  }

  function render() {
    const horizontalScale = canvas.width / WORLD.width;
    const verticalScale = canvas.height / WORLD.height;
    context.setTransform(horizontalScale, 0, 0, verticalScale, 0, 0);
    context.clearRect(0, 0, WORLD.width, WORLD.height);

    drawBackground();
    drawPaddle(state.leftPaddle);
    drawPaddle(state.rightPaddle);
    drawBall();
    drawServeIndicator();
  }

  function gameLoop(timestamp) {
    const frameTime = Math.min(
      (timestamp - state.lastTimestamp) / 1000,
      WORLD.maximumFrameTime,
    );
    state.lastTimestamp = timestamp;

    if (state.phase === "playing") {
      state.accumulator += frameTime;

      while (state.accumulator >= WORLD.fixedStep) {
        update(WORLD.fixedStep);
        state.accumulator -= WORLD.fixedStep;

        if (state.phase !== "playing") {
          state.accumulator = 0;
          break;
        }
      }
    }

    render();
    requestAnimationFrame(gameLoop);
  }

  function resizeCanvas() {
    const bounds = canvas.getBoundingClientRect();
    const deviceScale = Math.min(window.devicePixelRatio || 1, 2);
    const nextWidth = Math.max(1, Math.round(bounds.width * deviceScale));
    const nextHeight = Math.max(1, Math.round(bounds.height * deviceScale));

    if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
      canvas.width = nextWidth;
      canvas.height = nextHeight;
    }

    render();
  }

  window.addEventListener("keydown", (event) => {
    if (!gameplayKeys.has(event.code)) {
      return;
    }

    if (event.code === "Space" && event.target instanceof HTMLButtonElement) {
      return;
    }

    event.preventDefault();

    if (event.code === "Space" && !event.repeat) {
      toggleMatch();
      return;
    }

    if (event.code === "KeyR" && !event.repeat) {
      startMatch();
      return;
    }

    pressedKeys.add(event.code);
  });

  window.addEventListener("keyup", (event) => {
    if (!gameplayKeys.has(event.code)) {
      return;
    }

    if (event.code === "Space" && event.target instanceof HTMLButtonElement) {
      return;
    }

    event.preventDefault();
    pressedKeys.delete(event.code);
  });

  window.addEventListener("blur", pauseMatch);
  window.addEventListener("resize", resizeCanvas);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseMatch();
    }
  });

  canvas.addEventListener("pointerdown", () => {
    canvas.focus({ preventScroll: true });
  });

  primaryAction.addEventListener("click", toggleMatch);
  resetButton.addEventListener("click", startMatch);
  mode2pButton.addEventListener("click", () => setMode("2p"));
  modeAiButton.addEventListener("click", () => setMode("ai"));

  centerPaddles();
  prepareServe(1);
  updateInterface();
  resizeCanvas();
  requestAnimationFrame(gameLoop);
})();
