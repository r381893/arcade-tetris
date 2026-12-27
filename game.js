// Retro Arcade Tetris - Core Engine, Progressive Speed Curve, FX & Controls
(function () {
  const COLS = 10;
  const VISIBLE_ROWS = 20;
  const HIDDEN_ROWS = 2;
  const TOTAL_ROWS = VISIBLE_ROWS + HIDDEN_ROWS;
  const CELL = 30; // Logical canvas cell size (300 x 600)

  // Arcade Tetromino Definitions (4 rotation states in a 3x3 or 4x4 bounding box)
  const PIECES = {
    I: {
      color: "#00f0ff",
      light: "#9bfaff",
      dark: "#00798c",
      glow: "rgba(0, 240, 255, 0.55)",
      shapes: [
        [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]],
        [[0,0,1,0],[0,0,1,0],[0,0,1,0],[0,0,1,0]],
        [[0,0,0,0],[0,0,0,0],[1,1,1,1],[0,0,0,0]],
        [[0,1,0,0],[0,1,0,0],[0,1,0,0],[0,1,0,0]]
      ]
    },
    O: {
      color: "#ffdf00",
      light: "#fff394",
      dark: "#9e7b00",
      glow: "rgba(255, 223, 0, 0.5)",
      shapes: [
        [[1,1],[1,1]],
        [[1,1],[1,1]],
        [[1,1],[1,1]],
        [[1,1],[1,1]]
      ]
    },
    T: {
      color: "#c77dff",
      light: "#eabfff",
      dark: "#6c2bd9",
      glow: "rgba(199, 125, 255, 0.5)",
      shapes: [
        [[0,1,0],[1,1,1],[0,0,0]],
        [[0,1,0],[0,1,1],[0,1,0]],
        [[0,0,0],[1,1,1],[0,1,0]],
        [[0,1,0],[1,1,0],[0,1,0]]
      ]
    },
    S: {
      color: "#39ff14",
      light: "#abff99",
      dark: "#158a00",
      glow: "rgba(57, 255, 20, 0.5)",
      shapes: [
        [[0,1,1],[1,1,0],[0,0,0]],
        [[0,1,0],[0,1,1],[0,0,1]],
        [[0,0,0],[0,1,1],[1,1,0]],
        [[1,0,0],[1,1,0],[0,1,0]]
      ]
    },
    Z: {
      color: "#ff2a6d",
      light: "#ff94b5",
      dark: "#990937",
      glow: "rgba(255, 42, 109, 0.5)",
      shapes: [
        [[1,1,0],[0,1,1],[0,0,0]],
        [[0,0,1],[0,1,1],[0,1,0]],
        [[0,0,0],[1,1,0],[0,1,1]],
        [[0,1,0],[1,1,0],[1,0,0]]
      ]
    },
    J: {
      color: "#3a86ff",
      light: "#9cc2ff",
      dark: "#154599",
      glow: "rgba(58, 134, 255, 0.5)",
      shapes: [
        [[1,0,0],[1,1,1],[0,0,0]],
        [[0,1,1],[0,1,0],[0,1,0]],
        [[0,0,0],[1,1,1],[0,0,1]],
        [[0,1,0],[0,1,0],[1,1,0]]
      ]
    },
    L: {
      color: "#ff9f1c",
      light: "#ffd08a",
      dark: "#9e5400",
      glow: "rgba(255, 159, 28, 0.5)",
      shapes: [
        [[0,0,1],[1,1,1],[0,0,0]],
        [[0,1,0],[0,1,0],[0,1,1]],
        [[0,0,0],[1,1,1],[1,0,0]],
        [[1,1,0],[0,1,0],[0,1,0]]
      ]
    }
  };

  const PIECE_TYPES = Object.keys(PIECES);

  // Arcade Gravity Table (ms per row) - progressively gets much faster!
  const LEVEL_SPEED_MS = [
    820, // Lv 1
    700, // Lv 2
    595, // Lv 3
    500, // Lv 4
    415, // Lv 5
    340, // Lv 6
    275, // Lv 7
    220, // Lv 8
    175, // Lv 9
    138, // Lv 10
    108, // Lv 11
    84,  // Lv 12
    65,  // Lv 13
    49,  // Lv 14
    36,  // Lv 15
    26,  // Lv 16
    18,  // Lv 17
    12,  // Lv 18
    7,   // Lv 19
    3    // Lv 20+ (20G Arcade Master Speed!)
  ];

  // Wall kick offsets (SRS-inspired arcade kicks so fast spins feel natural)
  const WALL_KICKS = [
    [0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1], [-2, 0], [2, 0], [0, -2]
  ];

  const HIGH_SCORE_KEY = "arcade_tetris_highscore_v1";

  // DOM Elements
  const boardCanvas = document.getElementById("boardCanvas");
  const nextCanvas = document.getElementById("nextCanvas");
  const holdCanvas = document.getElementById("holdCanvas");
  const boardFrame = document.getElementById("boardFrame");
  const crtScreen = document.getElementById("crtScreen");

  const scoreVal = document.getElementById("scoreVal");
  const highScoreVal = document.getElementById("highScoreVal");
  const linesVal = document.getElementById("linesVal");
  const levelVal = document.getElementById("levelVal");
  const speedMeterBar = document.getElementById("speedMeterBar");
  const speedTag = document.getElementById("speedTag");

  const mScore = document.getElementById("mScore");
  const mHighScore = document.getElementById("mHighScore");
  const mLevel = document.getElementById("mLevel");
  const mLines = document.getElementById("mLines");

  const creditDisplay = document.getElementById("creditDisplay");
  const actionToast = document.getElementById("actionToast");

  const screenOverlay = document.getElementById("screenOverlay");
  const overlayHeader = document.getElementById("overlayHeader");
  const overlayTitle = document.getElementById("overlayTitle");
  const overlayDesc = document.getElementById("overlayDesc");
  const levelPickerWrap = document.getElementById("levelPickerWrap");
  const finalStats = document.getElementById("finalStats");
  const finalScore = document.getElementById("finalScore");
  const finalLevel = document.getElementById("finalLevel");
  const finalLines = document.getElementById("finalLines");

  const btnInsertCoin = document.getElementById("btnInsertCoin");
  const btnStartGame = document.getElementById("btnStartGame");
  const btnSound = document.getElementById("btnSound");
  const btnPause = document.getElementById("btnPause");

  function setupHiDPICanvas(canvas, logicalW, logicalH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = logicalW * dpr;
    canvas.height = logicalH * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  const ctx = setupHiDPICanvas(boardCanvas, COLS * CELL, VISIBLE_ROWS * CELL);
  const nextCtx = setupHiDPICanvas(nextCanvas, 96, 210);
  const holdCtx = setupHiDPICanvas(holdCanvas, 96, 76);

  // Game State
  let state = "title"; // "title" | "playing" | "clearing" | "paused" | "gameover"
  let credits = 1;
  let selectedStartLevel = 1;

  let grid = [];
  let bag = [];
  let nextQueue = [];
  let current = null;
  let holdType = null;
  let holdUsed = false;

  let score = 0;
  let highScore = Math.max(10000, parseInt(localStorage.getItem(HIGH_SCORE_KEY) || "10000", 10) || 10000);
  let lines = 0;
  let level = 1;
  let combo = -1;
  let backToBack = false;

  // Timing & Lock Delay
  let lastTime = 0;
  let dropAccumulator = 0;
  let lockTimer = 0;
  let lockMoves = 0;
  const LOCK_DELAY_MS = 480;
  const MAX_LOCK_MOVES = 15;

  // Animations & FX
  let clearingRows = [];
  let clearAnimTimer = 0;
  const CLEAR_ANIM_MS = 210;
  let particles = [];
  let dropTrail = null; // { x, topY, bottomY, width, color, alpha }
  let lockFlashes = []; // [{ x, y, alpha }]
  let toastTimeout = null;

  // Input Repeat (DAS / ARR)
  const DAS_MS = 140;
  const ARR_MS = 34;
  const SOFT_DROP_MS = 34;
  let moveDir = 0; // -1 left, 1 right, 0 none
  let moveHoldTimer = 0;
  let moveRepeatTimer = 0;
  let softDropHeld = false;
  let softDropTimer = 0;

  function createEmptyGrid() {
    return Array.from({ length: TOTAL_ROWS }, () => Array(COLS).fill(null));
  }

  function refillBag() {
    const types = [...PIECE_TYPES];
    for (let i = types.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [types[i], types[j]] = [types[j], types[i]];
    }
    bag.push(...types);
  }

  function pullFromBag() {
    if (bag.length < 7) refillBag();
    return bag.shift();
  }

  function getDropInterval(lvl) {
    const idx = Math.min(LEVEL_SPEED_MS.length - 1, Math.max(0, lvl - 1));
    return LEVEL_SPEED_MS[idx];
  }

  function formatPad(num, len) {
    return String(Math.floor(num)).padStart(len, "0");
  }

  function showToast(text, color = "#ffbe0b") {
    actionToast.textContent = text;
    actionToast.style.color = color;
    actionToast.style.textShadow = `0 0 14px ${color}, 0 2px 4px rgba(0,0,0,0.95)`;
    actionToast.classList.add("show");
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      actionToast.classList.remove("show");
    }, 1150);
  }

  function updateHUD() {
    if (score > highScore) {
      highScore = score;
      try {
        localStorage.setItem(HIGH_SCORE_KEY, String(highScore));
      } catch (_) {}
    }

    const sStr = formatPad(score, 6);
    const hiStr = formatPad(highScore, 6);
    const lStr = formatPad(lines, 3);
    const lvStr = formatPad(level, 2);

    scoreVal.textContent = sStr;
    highScoreVal.textContent = hiStr;
    linesVal.textContent = lStr;
    levelVal.textContent = lvStr;

    mScore.textContent = sStr;
    mHighScore.textContent = hiStr;
    mLines.textContent = lStr;

    const interval = getDropInterval(level);
    const mult = (LEVEL_SPEED_MS[0] / interval);
    const speedLabel = level >= 20 ? "MAX 20G!" : `SPEED ${mult < 10 ? mult.toFixed(1) : Math.round(mult)}x`;
    speedTag.textContent = speedLabel;
    mLevel.textContent = `LV${lvStr}`;

    const pct = Math.min(100, Math.max(8, (level / 20) * 100));
    speedMeterBar.style.width = `${pct}%`;

    creditDisplay.textContent = `CREDIT ${formatPad(credits, 2)}`;
  }

  function checkDangerZone() {
    // Check if any block is in the top 5 visible rows (rows 2..6)
    let danger = false;
    for (let r = HIDDEN_ROWS; r < HIDDEN_ROWS + 5; r++) {
      if (grid[r] && grid[r].some((cell) => cell !== null)) {
        danger = true;
        break;
      }
    }
    crtScreen.classList.toggle("danger-glow", danger && state === "playing");
    window.arcadeAudio.setSpeedFactor(level, danger);
  }

  function spawnPiece(forcedType = null) {
    const type = forcedType || nextQueue.shift();
    while (nextQueue.length < 3) {
      nextQueue.push(pullFromBag());
    }

    const def = PIECES[type];
    const size = def.shapes[0].length;
    current = {
      type,
      rot: 0,
      x: Math.floor((COLS - size) / 2),
      y: type === "I" ? 0 : 1
    };

    dropAccumulator = 0;
    lockTimer = 0;
    lockMoves = 0;

    drawNextQueue();
    drawHoldPiece();

    if (collides(current.x, current.y, current.rot)) {
      // Try spawning 1 row higher before declaring top-out
      if (!collides(current.x, current.y - 1, current.rot)) {
        current.y -= 1;
      } else {
        triggerGameOver();
        return;
      }
    }

    // At 20G / ultra-high speed, drop immediately onto sight if interval is tiny
    if (getDropInterval(level) <= 5) {
      while (!collides(current.x, current.y + 1, current.rot)) {
        current.y += 1;
      }
    }
  }

  function collides(nx, ny, nrot, pieceType = current.type) {
    const matrix = PIECES[pieceType].shapes[nrot];
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        const gx = nx + c;
        const gy = ny + r;
        if (gx < 0 || gx >= COLS || gy >= TOTAL_ROWS) return true;
        if (gy >= 0 && grid[gy][gx] !== null) return true;
      }
    }
    return false;
  }

  function isOnGround() {
    if (!current) return false;
    return collides(current.x, current.y + 1, current.rot);
  }

  function registerLockReset() {
    if (isOnGround() && lockMoves < MAX_LOCK_MOVES) {
      lockTimer = 0;
      lockMoves++;
    }
  }

  function moveHorizontal(dx) {
    if (state !== "playing" || !current) return false;
    if (!collides(current.x + dx, current.y, current.rot)) {
      current.x += dx;
      registerLockReset();
      window.arcadeAudio.move();
      return true;
    }
    return false;
  }

  function rotatePiece(dir) {
    if (state !== "playing" || !current) return false;
    const nextRot = (current.rot + dir + 4) % 4;
    for (const [kx, ky] of WALL_KICKS) {
      const testX = current.x + kx;
      const testY = current.y + ky;
      if (!collides(testX, testY, nextRot)) {
        current.x = testX;
        current.y = testY;
        current.rot = nextRot;
        registerLockReset();
        window.arcadeAudio.rotate();
        return true;
      }
    }
    return false;
  }

  function softDropStep() {
    if (state !== "playing" || !current) return false;
    if (!collides(current.x, current.y + 1, current.rot)) {
      current.y += 1;
      score += 1;
      dropAccumulator = 0;
      window.arcadeAudio.softDrop();
      updateHUD();
      return true;
    }
    return false;
  }

  function hardDrop() {
    if (state !== "playing" || !current) return;
    const startY = current.y;
    let dropped = 0;
    while (!collides(current.x, current.y + 1, current.rot)) {
      current.y += 1;
      dropped += 1;
    }
    score += dropped * 2;

    // Laser trail visual
    const matrix = PIECES[current.type].shapes[current.rot];
    let minC = 4, maxC = -1;
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (matrix[r][c]) {
          minC = Math.min(minC, c);
          maxC = Math.max(maxC, c);
        }
      }
    }
    if (dropped > 0 && maxC >= minC) {
      dropTrail = {
        x: (current.x + minC) * CELL,
        topY: Math.max(0, (startY - HIDDEN_ROWS) * CELL),
        bottomY: Math.max(0, (current.y + 2 - HIDDEN_ROWS) * CELL),
        width: (maxC - minC + 1) * CELL,
        color: PIECES[current.type].color,
        alpha: 0.55
      };
    }

    boardFrame.classList.remove("shake");
    void boardFrame.offsetWidth;
    boardFrame.classList.add("shake");
    setTimeout(() => boardFrame.classList.remove("shake"), 75);

    window.arcadeAudio.hardDrop();
    updateHUD();
    lockCurrentPiece();
  }

  function holdPiece() {
    if (state !== "playing" || !current || holdUsed) return;
    window.arcadeAudio.hold();
    const prevHold = holdType;
    holdType = current.type;
    holdUsed = true;
    if (prevHold) {
      spawnPiece(prevHold);
    } else {
      spawnPiece();
    }
  }

  function getGhostY() {
    if (!current) return 0;
    let gy = current.y;
    while (!collides(current.x, gy + 1, current.rot)) {
      gy += 1;
    }
    return gy;
  }

  function lockCurrentPiece() {
    if (!current) return;
    const matrix = PIECES[current.type].shapes[current.rot];
    let aboveVisible = true;

    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix[r].length; c++) {
        if (!matrix[r][c]) continue;
        const gx = current.x + c;
        const gy = current.y + r;
        if (gy >= HIDDEN_ROWS) aboveVisible = false;
        if (gy >= 0 && gy < TOTAL_ROWS && gx >= 0 && gx < COLS) {
          grid[gy][gx] = current.type;
          if (gy >= HIDDEN_ROWS) {
            lockFlashes.push({ x: gx, y: gy - HIDDEN_ROWS, alpha: 0.75 });
          }
        }
      }
    }

    if (aboveVisible) {
      triggerGameOver();
      return;
    }

    holdUsed = false;

    // Check full rows
    const fullRows = [];
    for (let r = 0; r < TOTAL_ROWS; r++) {
      if (grid[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }

    if (fullRows.length > 0) {
      current = null;
      clearingRows = fullRows;
      clearAnimTimer = 0;
      state = "clearing";
      spawnRowParticles(fullRows);
      processLineScoring(fullRows.length);
    } else {
      combo = -1;
      window.arcadeAudio.lock();
      checkDangerZone();
      spawnPiece();
    }
  }

  function spawnRowParticles(rows) {
    rows.forEach((r) => {
      const visY = r - HIDDEN_ROWS;
      if (visY < 0) return;
      for (let c = 0; c < COLS; c++) {
        const pType = grid[r][c] || "I";
        const color = PIECES[pType].color;
        for (let k = 0; k < 3; k++) {
          particles.push({
            x: (c + 0.5) * CELL,
            y: (visY + 0.5) * CELL,
            vx: (Math.random() - 0.5) * 240,
            vy: (Math.random() - 0.75) * 220,
            size: 3 + Math.random() * 4,
            color,
            life: 1.0
          });
        }
      }
    });
  }

  function processLineScoring(count) {
    combo += 1;
    const basePoints = [0, 100, 300, 500, 800][count] || 800;
    let earned = basePoints * level;

    let label = "";
    let toastColor = "#00f0ff";

    if (count === 4) {
      if (backToBack) {
        earned = Math.floor(earned * 1.5);
        label = "★ B2B TETRIS! ★";
      } else {
        label = "★ TETRIS! ★";
      }
      backToBack = true;
      toastColor = "#ffbe0b";
    } else {
      backToBack = false;
      if (count === 1) label = "SINGLE";
      if (count === 2) { label = "DOUBLE!"; toastColor = "#39ff14"; }
      if (count === 3) { label = "TRIPLE!!"; toastColor = "#ff9f1c"; }
    }

    if (combo > 0) {
      earned += 50 * combo * level;
      label = `${label} · ${combo + 1}連擊!`;
    }

    score += earned;
    lines += count;

    const newLevel = selectedStartLevel + Math.floor(lines / 10);
    const leveledUp = newLevel > level;

    window.arcadeAudio.clearLines(count, Math.max(0, combo));

    if (leveledUp) {
      level = newLevel;
      setTimeout(() => {
        if (state === "playing" || state === "clearing") {
          window.arcadeAudio.levelUp();
          showToast(`⚡ SPEED UP! LV ${formatPad(level, 2)}`, "#ff2a85");
          boardFrame.classList.add("level-up-flash");
          setTimeout(() => boardFrame.classList.remove("level-up-flash"), 500);
        }
      }, 220);
    } else if (count >= 2 || combo > 0) {
      showToast(label, toastColor);
    }

    updateHUD();
  }

  function finishLineClear() {
    // Remove cleared rows and insert empty ones at top
    const remaining = grid.filter((_, idx) => !clearingRows.includes(idx));
    while (remaining.length < TOTAL_ROWS) {
      remaining.unshift(Array(COLS).fill(null));
    }
    grid = remaining;
    clearingRows = [];
    state = "playing";
    checkDangerZone();
    spawnPiece();
  }

  // --- Game Lifecycle ---
  function insertCoin() {
    credits = Math.min(99, credits + 1);
    window.arcadeAudio.coin();
    updateHUD();
    overlayHeader.textContent = `CREDIT ${formatPad(credits, 2)} - PUSH 1P START`;
  }

  function startNewGame() {
    if (credits > 0) {
      credits -= 1;
    }
    window.arcadeAudio.init();
    window.arcadeAudio.startJingle();

    grid = createEmptyGrid();
    bag = [];
    nextQueue = [];
    refillBag();
    for (let i = 0; i < 3; i++) nextQueue.push(pullFromBag());

    holdType = null;
    holdUsed = false;
    score = 0;
    lines = 0;
    level = selectedStartLevel;
    combo = -1;
    backToBack = false;
    particles = [];
    lockFlashes = [];
    dropTrail = null;
    clearingRows = [];

    state = "playing";
    screenOverlay.classList.add("hidden");
    btnPause.textContent = "⏸ 暫停";

    updateHUD();
    checkDangerZone();
    spawnPiece();
    window.arcadeAudio.startBGM();
    showToast(`READY! LV ${formatPad(level, 2)} START`, "#00f0ff");
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      window.arcadeAudio.pauseBGM();
      btnPause.textContent = "▶ 繼續";
      overlayHeader.textContent = "GAME PAUSED";
      overlayTitle.textContent = "遊戲暫停";
      overlayDesc.textContent = "按 P 鍵或點擊下方按鈕繼續挑戰";
      levelPickerWrap.classList.add("hidden");
      finalStats.classList.add("hidden");
      btnInsertCoin.classList.add("hidden");
      btnStartGame.textContent = "▶ 繼續遊戲";
      screenOverlay.classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      lastTime = performance.now();
      window.arcadeAudio.resumeBGM();
      btnPause.textContent = "⏸ 暫停";
      screenOverlay.classList.add("hidden");
    }
  }

  function triggerGameOver() {
    state = "gameover";
    current = null;
    moveDir = 0;
    softDropHeld = false;
    crtScreen.classList.remove("danger-glow");
    window.arcadeAudio.stopBGM();
    window.arcadeAudio.gameOver();

    if (credits === 0) credits = 1;
    updateHUD();

    overlayHeader.textContent = "GAME OVER // INSERT COIN";
    overlayTitle.textContent = "挑戰結束";
    overlayDesc.textContent = "再投一枚硬幣，突破更高速度極限！";
    finalScore.textContent = score.toLocaleString();
    finalLevel.textContent = `LV ${level}`;
    finalLines.textContent = `${lines}`;
    finalStats.classList.remove("hidden");
    levelPickerWrap.classList.remove("hidden");
    btnInsertCoin.classList.remove("hidden");
    btnStartGame.textContent = "▶ 再玩一局 (1P START)";
    screenOverlay.classList.remove("hidden");
  }

  // --- Rendering ---
  function drawArcadeBlock(context, px, py, size, type, alpha = 1) {
    const def = PIECES[type];
    context.save();
    context.globalAlpha = alpha;

    // Base fill
    context.fillStyle = def.color;
    context.fillRect(px + 1, py + 1, size - 2, size - 2);

    const bev = Math.max(3, Math.floor(size * 0.14));

    // Top & Left bright bevel
    context.fillStyle = def.light;
    context.beginPath();
    context.moveTo(px + 1, py + 1);
    context.lineTo(px + size - 1, py + 1);
    context.lineTo(px + size - 1 - bev, py + 1 + bev);
    context.lineTo(px + 1 + bev, py + 1 + bev);
    context.lineTo(px + 1 + bev, py + size - 1 - bev);
    context.lineTo(px + 1, py + size - 1);
    context.closePath();
    context.fill();

    // Bottom & Right shadow bevel
    context.fillStyle = def.dark;
    context.beginPath();
    context.moveTo(px + size - 1, py + size - 1);
    context.lineTo(px + 1, py + size - 1);
    context.lineTo(px + 1 + bev, py + size - 1 - bev);
    context.lineTo(px + size - 1 - bev, py + size - 1 - bev);
    context.lineTo(px + size - 1 - bev, py + 1 + bev);
    context.lineTo(px + size - 1, py + 1);
    context.closePath();
    context.fill();

    // Inner arcade jewel shine dot
    context.fillStyle = "rgba(255, 255, 255, 0.35)";
    context.fillRect(px + bev + 2, py + bev + 2, Math.max(2, size * 0.16), Math.max(2, size * 0.16));

    context.restore();
  }

  function drawGhostBlock(context, px, py, size, type) {
    const def = PIECES[type];
    context.save();
    context.strokeStyle = def.color;
    context.lineWidth = 2;
    context.globalAlpha = 0.42;
    context.strokeRect(px + 2.5, py + 2.5, size - 5, size - 5);
    context.fillStyle = def.glow;
    context.globalAlpha = 0.12;
    context.fillRect(px + 3, py + 3, size - 6, size - 6);
    context.restore();
  }

  function drawMiniPiece(context, canvasW, canvasH, type, offsetY = 0, boxH = canvasH, dimmed = false) {
    if (!type) return;
    const shape = PIECES[type].shapes[0];
    const cell = 19;

    // Calculate tight bounds to center nicely
    let minR = 4, maxR = -1, minC = 4, maxC = -1;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) {
          minR = Math.min(minR, r);
          maxR = Math.max(maxR, r);
          minC = Math.min(minC, c);
          maxC = Math.max(maxC, c);
        }
      }
    }
    const w = (maxC - minC + 1) * cell;
    const h = (maxR - minR + 1) * cell;
    const startX = Math.floor((canvasW - w) / 2);
    const startY = offsetY + Math.floor((boxH - h) / 2);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (shape[r][c]) {
          drawArcadeBlock(
            context,
            startX + (c - minC) * cell,
            startY + (r - minR) * cell,
            cell,
            type,
            dimmed ? 0.38 : 1
          );
        }
      }
    }
  }

  function drawNextQueue() {
    nextCtx.clearRect(0, 0, 96, 210);
    nextQueue.slice(0, 3).forEach((type, idx) => {
      drawMiniPiece(nextCtx, 96, 210, type, idx * 68, 68, false);
    });
  }

  function drawHoldPiece() {
    holdCtx.clearRect(0, 0, 96, 76);
    if (holdType) {
      drawMiniPiece(holdCtx, 96, 76, holdType, 0, 76, holdUsed);
    }
  }

  function renderBoard() {
    const W = COLS * CELL;
    const H = VISIBLE_ROWS * CELL;
    ctx.clearRect(0, 0, W, H);

    // Subtle arcade grid lines
    ctx.strokeStyle = "rgba(56, 78, 148, 0.22)";
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(c * CELL + 0.5, 0);
      ctx.lineTo(c * CELL + 0.5, H);
      ctx.stroke();
    }
    for (let r = 1; r < VISIBLE_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * CELL + 0.5);
      ctx.lineTo(W, r * CELL + 0.5);
      ctx.stroke();
    }

    // Danger line indicator at row 4
    ctx.strokeStyle = "rgba(255, 42, 109, 0.26)";
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, 4 * CELL + 0.5);
    ctx.lineTo(W, 4 * CELL + 0.5);
    ctx.stroke();
    ctx.setLineDash([]);

    // Hard drop laser streak
    if (dropTrail && dropTrail.alpha > 0.01) {
      const grad = ctx.createLinearGradient(0, dropTrail.topY, 0, dropTrail.bottomY);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(1, dropTrail.color);
      ctx.save();
      ctx.globalAlpha = dropTrail.alpha;
      ctx.fillStyle = grad;
      ctx.fillRect(dropTrail.x, dropTrail.topY, dropTrail.width, Math.max(0, dropTrail.bottomY - dropTrail.topY));
      ctx.restore();
    }

    // Locked blocks on board
    for (let r = HIDDEN_ROWS; r < TOTAL_ROWS; r++) {
      const visY = r - HIDDEN_ROWS;
      const isClearing = state === "clearing" && clearingRows.includes(r);
      for (let c = 0; c < COLS; c++) {
        const cellType = grid[r][c];
        if (!cellType) continue;
        if (isClearing) {
          // Arcade row clear strobe flash
          const progress = clearAnimTimer / CLEAR_ANIM_MS;
          ctx.fillStyle = progress < 0.5 ? "#ffffff" : "#ffbe0b";
          ctx.globalAlpha = 1 - progress * 0.65;
          ctx.fillRect(c * CELL + 1, visY * CELL + 1, CELL - 2, CELL - 2);
          ctx.globalAlpha = 1;
        } else {
          drawArcadeBlock(ctx, c * CELL, visY * CELL, CELL, cellType);
        }
      }
    }

    // Lock flashes
    for (const lf of lockFlashes) {
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = lf.alpha;
      ctx.fillRect(lf.x * CELL + 1, lf.y * CELL + 1, CELL - 2, CELL - 2);
      ctx.restore();
    }

    // Ghost & Current Active Piece
    if (current && state === "playing") {
      const matrix = PIECES[current.type].shapes[current.rot];
      const ghostY = getGhostY();

      // Ghost
      if (ghostY > current.y) {
        for (let r = 0; r < matrix.length; r++) {
          for (let c = 0; c < matrix[r].length; c++) {
            if (!matrix[r][c]) continue;
            const vy = ghostY + r - HIDDEN_ROWS;
            if (vy >= 0) {
              drawGhostBlock(ctx, (current.x + c) * CELL, vy * CELL, CELL, current.type);
            }
          }
        }
      }

      // Active piece (pulses slightly while in lock delay)
      const lockAlpha = isOnGround() ? 0.78 + 0.22 * Math.cos((lockTimer / LOCK_DELAY_MS) * Math.PI * 3) : 1;
      for (let r = 0; r < matrix.length; r++) {
        for (let c = 0; c < matrix[r].length; c++) {
          if (!matrix[r][c]) continue;
          const vy = current.y + r - HIDDEN_ROWS;
          if (vy >= 0) {
            drawArcadeBlock(ctx, (current.x + c) * CELL, vy * CELL, CELL, current.type, lockAlpha);
          }
        }
      }
    }

    // Particles
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      ctx.restore();
    }
  }

  // --- Main Game Loop ---
  function gameLoop(timestamp) {
    if (!lastTime) lastTime = timestamp;
    const dt = Math.min(80, timestamp - lastTime);
    lastTime = timestamp;

    // Update FX
    if (dropTrail) {
      dropTrail.alpha -= dt * 0.0045;
      if (dropTrail.alpha <= 0) dropTrail = null;
    }
    for (let i = lockFlashes.length - 1; i >= 0; i--) {
      lockFlashes[i].alpha -= dt * 0.0055;
      if (lockFlashes[i].alpha <= 0) lockFlashes.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += (p.vx * dt) / 1000;
      p.y += (p.vy * dt) / 1000;
      p.vy += (520 * dt) / 1000;
      p.life -= dt / 360;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (state === "clearing") {
      clearAnimTimer += dt;
      if (clearAnimTimer >= CLEAR_ANIM_MS) {
        finishLineClear();
      }
    } else if (state === "playing" && current) {
      // DAS / ARR horizontal movement
      if (moveDir !== 0) {
        moveHoldTimer += dt;
        if (moveHoldTimer >= DAS_MS) {
          moveRepeatTimer += dt;
          while (moveRepeatTimer >= ARR_MS) {
            moveRepeatTimer -= ARR_MS;
            if (!moveHorizontal(moveDir)) break;
          }
        }
      }

      // Continuous Soft Drop
      if (softDropHeld) {
        softDropTimer += dt;
        while (softDropTimer >= SOFT_DROP_MS) {
          softDropTimer -= SOFT_DROP_MS;
          if (!softDropStep()) break;
        }
      }

      // Progressive Gravity (handles ultra-fast multi-row drops per frame cleanly)
      const interval = getDropInterval(level);
      if (!isOnGround()) {
        dropAccumulator += dt;
        while (dropAccumulator >= interval && current && !isOnGround()) {
          dropAccumulator -= interval;
          current.y += 1;
        }
        if (isOnGround()) {
          dropAccumulator = 0;
        }
      } else {
        lockTimer += dt;
        if (lockTimer >= LOCK_DELAY_MS) {
          lockCurrentPiece();
        }
      }
    }

    renderBoard();
    requestAnimationFrame(gameLoop);
  }

  // --- Controls Binding ---
  function startMoveDir(dir) {
    if (moveDir === dir) return;
    moveDir = dir;
    moveHoldTimer = 0;
    moveRepeatTimer = 0;
    moveHorizontal(dir);
  }

  function stopMoveDir(dir) {
    if (moveDir === dir) {
      moveDir = 0;
      moveHoldTimer = 0;
      moveRepeatTimer = 0;
    }
  }

  window.addEventListener("keydown", (e) => {
    const code = e.code;

    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp", "Space"].includes(code)) {
      e.preventDefault();
    }

    if (code === "KeyM") {
      toggleSoundBtn();
      return;
    }

    if (code === "KeyP" || code === "Escape") {
      if (state === "playing" || state === "paused") {
        togglePause();
      }
      return;
    }

    if (state === "title" || state === "gameover") {
      if (code === "Enter" || code === "Space") {
        startNewGame();
      } else if (code === "Digit5" || code === "KeyC") {
        insertCoin();
      }
      return;
    }

    if (state === "paused") {
      if (code === "Enter" || code === "Space") {
        togglePause();
      }
      return;
    }

    if (e.repeat) return;

    switch (code) {
      case "ArrowLeft":
      case "KeyA":
        startMoveDir(-1);
        break;
      case "ArrowRight":
      case "KeyD":
        startMoveDir(1);
        break;
      case "ArrowDown":
      case "KeyS":
        softDropHeld = true;
        softDropTimer = 0;
        softDropStep();
        break;
      case "ArrowUp":
      case "KeyW":
      case "KeyX":
        rotatePiece(1);
        break;
      case "KeyZ":
      case "ControlLeft":
      case "ControlRight":
        rotatePiece(-1);
        break;
      case "Space":
        hardDrop();
        break;
      case "KeyC":
      case "ShiftLeft":
      case "ShiftRight":
        holdPiece();
        break;
    }
  });

  window.addEventListener("keyup", (e) => {
    switch (e.code) {
      case "ArrowLeft":
      case "KeyA":
        stopMoveDir(-1);
        break;
      case "ArrowRight":
      case "KeyD":
        stopMoveDir(1);
        break;
      case "ArrowDown":
      case "KeyS":
        softDropHeld = false;
        softDropTimer = 0;
        break;
    }
  });

  window.addEventListener("blur", () => {
    moveDir = 0;
    softDropHeld = false;
  });

  // Touch & Mouse Arcade Deck Buttons
  document.querySelectorAll(".arcade-btn").forEach((btn) => {
    const action = btn.dataset.action;

    const releaseAction = () => {
      btn.classList.remove("pressed");
      if (action === "left") stopMoveDir(-1);
      if (action === "right") stopMoveDir(1);
      if (action === "down") {
        softDropHeld = false;
        softDropTimer = 0;
      }
    };

    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      btn.setPointerCapture(e.pointerId);
      btn.classList.add("pressed");
      window.arcadeAudio.init();

      if (state !== "playing") return;

      switch (action) {
        case "left":
          startMoveDir(-1);
          break;
        case "right":
          startMoveDir(1);
          break;
        case "down":
          softDropHeld = true;
          softDropTimer = 0;
          softDropStep();
          break;
        case "rotateCW":
          rotatePiece(1);
          break;
        case "rotateCCW":
          rotatePiece(-1);
          break;
        case "hardDrop":
          hardDrop();
          break;
        case "hold":
          holdPiece();
          break;
      }
    });

    btn.addEventListener("pointerup", releaseAction);
    btn.addEventListener("pointercancel", releaseAction);
    btn.addEventListener("lostpointercapture", releaseAction);
  });

  // UI Buttons
  function toggleSoundBtn() {
    const muted = window.arcadeAudio.toggleMute();
    btnSound.textContent = muted ? "🔇 靜音" : "🔊 音樂";
    btnSound.classList.toggle("muted", muted);
  }

  btnSound.addEventListener("click", toggleSoundBtn);
  btnPause.addEventListener("click", () => {
    if (state === "playing" || state === "paused") togglePause();
  });

  btnInsertCoin.addEventListener("click", () => {
    insertCoin();
  });

  btnStartGame.addEventListener("click", () => {
    if (state === "paused") {
      togglePause();
    } else {
      startNewGame();
    }
  });

  document.querySelectorAll(".lvl-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll(".lvl-chip").forEach((c) => c.classList.remove("active"));
      chip.classList.add("active");
      selectedStartLevel = parseInt(chip.dataset.startLevel, 10) || 1;
      level = selectedStartLevel;
      window.arcadeAudio.init();
      window.arcadeAudio.move();
      updateHUD();
    });
  });

  // Initialize Decorative Demo Grid on Title Screen
  function seedTitleBackdrop() {
    grid = createEmptyGrid();
    const demoRows = [
      [null, "J", null, null, "T", null, null, "S", "S", null],
      ["J", "J", "J", "T", "T", "T", "Z", "S", "L", "L"],
      ["O", "O", "I", "I", "I", "I", "Z", "Z", "L", "L"],
      ["O", "O", "Z", "Z", "S", "S", "J", "J", "J", "L"]
    ];
    for (let i = 0; i < demoRows.length; i++) {
      grid[TOTAL_ROWS - demoRows.length + i] = [...demoRows[i]];
    }
  }

  seedTitleBackdrop();
  updateHUD();
  requestAnimationFrame(gameLoop);
})();
