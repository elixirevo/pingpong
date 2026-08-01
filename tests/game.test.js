const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");

class FakeClassList {
  constructor() {
    this.values = new Set();
  }

  add(value) {
    this.values.add(value);
  }

  remove(value) {
    this.values.delete(value);
  }

  contains(value) {
    return this.values.has(value);
  }
}

class FakeElement {
  constructor() {
    this.dataset = {};
    this.hidden = false;
    this.textContent = "";
    this.listeners = new Map();
    this.classList = new FakeClassList();
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  dispatch(type, init = {}) {
    const event = {
      target: this,
      repeat: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
      ...init,
    };

    for (const listener of this.listeners.get(type) ?? []) {
      listener(event);
    }

    return event;
  }

  focus() {
    this.focused = true;
  }
}

class FakeButton extends FakeElement {
  constructor() {
    super();
    this.label = new FakeElement();
  }

  querySelector(selector) {
    return selector === "span" ? this.label : null;
  }
}

function createDrawingContext() {
  const gradient = () => ({ addColorStop() {} });

  return {
    roundRects: [],
    arc() {},
    beginPath() {},
    clearRect() {
      this.roundRects = [];
    },
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    fill() {},
    fillRect() {},
    fillText() {},
    lineTo() {},
    moveTo() {},
    restore() {},
    roundRect(...values) {
      this.roundRects.push(values);
    },
    save() {},
    setLineDash() {},
    setTransform() {},
    stroke() {},
  };
}

class FakeCanvas extends FakeElement {
  constructor(drawingContext) {
    super();
    this.width = 960;
    this.height = 540;
    this.drawingContext = drawingContext;
  }

  getContext(type) {
    return type === "2d" ? this.drawingContext : null;
  }

  getBoundingClientRect() {
    return { width: 960, height: 540 };
  }
}

function createHarness() {
  const drawingContext = createDrawingContext();
  const canvas = new FakeCanvas(drawingContext);
  const overlay = new FakeElement();
  const overlayEyebrow = new FakeElement();
  const overlayTitle = new FakeElement();
  const overlayCopy = new FakeElement();
  const primaryAction = new FakeButton();
  const resetButton = new FakeButton();
  const matchStatus = new FakeElement();
  const leftScore = new FakeElement();
  const rightScore = new FakeElement();
  const animationFrames = [];
  let now = 0;

  const elements = new Map([
    ["#gameCanvas", canvas],
    ["#gameOverlay", overlay],
    ["#overlayEyebrow", overlayEyebrow],
    ["#overlayTitle", overlayTitle],
    ["#overlayCopy", overlayCopy],
    ["#primaryAction", primaryAction],
    ["#resetButton", resetButton],
    ["#matchStatus", matchStatus],
    ["#leftScore", leftScore],
    ["#rightScore", rightScore],
  ]);

  const document = new FakeElement();
  document.hidden = false;
  document.querySelector = (selector) => elements.get(selector) ?? null;

  const window = new FakeElement();
  window.devicePixelRatio = 2;
  window.setTimeout = (callback) => {
    callback();
    return 1;
  };

  const deterministicMath = Object.create(Math);
  deterministicMath.random = () => 0.5;

  const source = fs.readFileSync(
    path.join(projectRoot, "src", "game.js"),
    "utf8",
  );

  vm.runInNewContext(source, {
    console,
    document,
    HTMLButtonElement: FakeButton,
    Math: deterministicMath,
    performance: { now: () => now },
    requestAnimationFrame(callback) {
      animationFrames.push(callback);
      return animationFrames.length;
    },
    window,
  });

  return {
    canvas,
    context: drawingContext,
    leftScore,
    matchStatus,
    overlay,
    primaryAction,
    resetButton,
    rightScore,
    window,
    runNextFrame(timestamp) {
      const callback = animationFrames.shift();
      assert.ok(callback, "실행할 animation frame이 있어야 합니다.");
      now = timestamp;
      callback(timestamp);
    },
  };
}

test("HTML 문서가 게임 리소스와 주요 UI를 연결한다", () => {
  const html = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");

  assert.match(html, /href="\.\/styles\.css"/);
  assert.match(html, /src="\.\/src\/game\.js"/);
  assert.match(html, /id="gameCanvas"/);
  assert.match(html, /id="leftScore"/);
  assert.match(html, /id="rightScore"/);
  assert.match(html, /id="primaryAction"/);
});

test("게임은 시작, 동시 입력, 일시정지, 7점 승리 흐름을 처리한다", () => {
  const game = createHarness();

  assert.equal(game.canvas.dataset.gameState, "ready");
  assert.equal(game.matchStatus.textContent, "READY");
  assert.equal(game.overlay.hidden, false);

  const buttonSpaceUp = game.window.dispatch("keyup", {
    code: "Space",
    target: game.primaryAction,
  });

  assert.notEqual(buttonSpaceUp.defaultPrevented, true);

  game.primaryAction.dispatch("click");

  assert.equal(game.canvas.dataset.gameState, "playing");
  assert.equal(game.overlay.hidden, true);
  assert.equal(game.leftScore.textContent, "0");
  assert.equal(game.rightScore.textContent, "0");

  game.window.dispatch("keydown", {
    code: "KeyS",
    target: game.canvas,
  });
  game.window.dispatch("keydown", {
    code: "ArrowUp",
    target: game.canvas,
  });
  game.runNextFrame(20);

  const paddleRects = game.context.roundRects.filter(
    ([, , width, height]) => width === 18 && height === 112,
  );

  assert.equal(paddleRects.length, 2);
  assert.ok(paddleRects[0][1] > 214, "왼쪽 패들이 아래로 이동해야 합니다.");
  assert.ok(paddleRects[1][1] < 214, "오른쪽 패들이 위로 이동해야 합니다.");

  game.window.dispatch("keyup", { code: "KeyS", target: game.canvas });
  game.window.dispatch("keyup", { code: "ArrowUp", target: game.canvas });
  game.window.dispatch("keydown", { code: "Space", target: game.canvas });

  assert.equal(game.canvas.dataset.gameState, "paused");
  assert.equal(game.matchStatus.textContent, "PAUSED");
  assert.equal(game.overlay.hidden, false);

  game.window.dispatch("keydown", { code: "Space", target: game.canvas });

  assert.equal(game.canvas.dataset.gameState, "playing");
  assert.equal(game.overlay.hidden, true);

  game.window.dispatch("keydown", { code: "KeyR", target: game.canvas });

  let timestamp = 20;
  let iterations = 0;

  while (
    game.canvas.dataset.gameState !== "gameover" &&
    iterations < 1_200
  ) {
    timestamp += 50;
    game.runNextFrame(timestamp);
    iterations += 1;
  }

  assert.equal(game.canvas.dataset.gameState, "gameover");
  assert.equal(game.matchStatus.textContent, "MATCH OVER");
  assert.equal(game.leftScore.textContent, "7");
  assert.equal(game.rightScore.textContent, "0");
  assert.equal(game.overlay.hidden, false);

  game.resetButton.dispatch("click");

  assert.equal(game.canvas.dataset.gameState, "playing");
  assert.equal(game.leftScore.textContent, "0");
  assert.equal(game.rightScore.textContent, "0");
});
