/* Guideline Tetris Engine with SRS, 7-Bag, DAS/ARR, Lock Delay, Particle Effects & USB Gamepad */

(() => {
  const COLS = 10;
  const VISIBLE_ROWS = 20;
  const BUFFER_ROWS = 4;
  const TOTAL_ROWS = VISIBLE_ROWS + BUFFER_ROWS;
  const CELL = 32; // logical pixel size per block
  const HIGH_SCORE_KEY = 'tetris_usb_high_score_v1';
  const DIFF_STORAGE_KEY = 'tetris_usb_diff_v1';
  const START_LVL_STORAGE_KEY = 'tetris_usb_start_lvl_v1';

  const DIFFICULTIES = {
    classic: {
      name: '經典難度',
      hint: '溫和漸進・封頂 45ms/格・固定 550ms 鎖定',
      scoreMult: 1.0,
      masterLevel20G: 999
    },
    arcade: {
      name: '街機難度',
      hint: 'Lv 20 進入 20G 瞬落・貼地鎖定逐步壓縮',
      scoreMult: 1.0,
      masterLevel20G: 20
    },
    master: {
      name: '極限難度',
      hint: 'Lv 10 即達 20G・極速鎖定 180ms・分數 ×1.5',
      scoreMult: 1.5,
      masterLevel20G: 10
    }
  };

  const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

  // 1988 Sega Tetris block colors
  const COLORS = {
    I: { fill: '#ef4444', light: '#fca5a5', dark: '#b91c1c', glow: 'rgba(239, 68, 68, 0.5)' },
    O: { fill: '#facc15', light: '#fef08a', dark: '#ca8a04', glow: 'rgba(250, 204, 21, 0.5)' },
    T: { fill: '#22d3ee', light: '#a5f3fc', dark: '#0891b2', glow: 'rgba(34, 211, 238, 0.5)' },
    S: { fill: '#d946ef', light: '#f5d0fe', dark: '#a21caf', glow: 'rgba(217, 70, 239, 0.5)' },
    Z: { fill: '#22c55e', light: '#bbf7d0', dark: '#15803d', glow: 'rgba(34, 197, 94, 0.5)' },
    J: { fill: '#3b82f6', light: '#93c5fd', dark: '#1d4ed8', glow: 'rgba(59, 130, 246, 0.5)' },
    L: { fill: '#f97316', light: '#fed7aa', dark: '#c2410c', glow: 'rgba(249, 115, 22, 0.5)' }
  };

  // Base matrices in SRS spawn orientation (state 0)
  const BASE_SHAPES = {
    I: [
      [0, 0, 0, 0],
      [1, 1, 1, 1],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ],
    O: [
      [0, 1, 1, 0],
      [0, 1, 1, 0],
      [0, 0, 0, 0]
    ],
    T: [
      [0, 1, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    S: [
      [0, 1, 1],
      [1, 1, 0],
      [0, 0, 0]
    ],
    Z: [
      [1, 1, 0],
      [0, 1, 1],
      [0, 0, 0]
    ],
    J: [
      [1, 0, 0],
      [1, 1, 1],
      [0, 0, 0]
    ],
    L: [
      [0, 0, 1],
      [1, 1, 1],
      [0, 0, 0]
    ]
  };

  // SRS Wall Kick Offsets in Canvas coordinates (+x right, +y down)
  const JLSTZ_KICKS = {
    '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]
  };

  const I_KICKS = {
    '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
    '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
    '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
    '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
    '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]
  };

  function rotateMatrixCW(mat) {
    const n = mat.length;
    const out = Array.from({ length: n }, () => Array(n).fill(0));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        out[c][n - 1 - r] = mat[r][c];
      }
    }
    return out;
  }

  function buildRotations(type) {
    if (type === 'O') {
      const m = BASE_SHAPES.O.map((r) => r.slice());
      return [m, m, m, m];
    }
    const r0 = BASE_SHAPES[type].map((r) => r.slice());
    const r1 = rotateMatrixCW(r0);
    const r2 = rotateMatrixCW(r1);
    const r3 = rotateMatrixCW(r2);
    return [r0, r1, r2, r3];
  }

  const ROTATIONS = {};
  for (const t of PIECE_TYPES) {
    ROTATIONS[t] = buildRotations(t);
  }

  // Gravity drop interval in ms by level & selected difficulty
  function getDropInterval(lvl, diff = difficulty) {
    const l = Math.max(1, lvl);
    if (diff === 'classic') {
      const c = Math.min(20, l);
      return Math.max(45, Math.round(1050 * Math.pow(0.83 - (c - 1) * 0.005, c - 1)));
    }
    if (diff === 'master') {
      if (l >= 10) return 0; // True 20G starting at Level 10!
      const table = [260, 180, 120, 75, 42, 22, 11, 5.5, 2.2];
      return table[l - 1];
    }
    // 'arcade' (default):
    // Lv 1-15: smooth ramp 1000ms -> 18ms (near 1G)
    // Lv 16-19: multi-cell gravity (1.8G -> 12G)
    // Lv 20+: true 20G instant drop (0ms = drops straight to floor every frame)
    if (l >= 20) return 0;
    if (l === 19) return 1.4;
    if (l === 18) return 2.8;
    if (l === 17) return 5.0;
    if (l === 16) return 9.0;
    return Math.max(18, Math.round(1000 * Math.pow(0.8 - (l - 1) * 0.007, l - 1)));
  }

  // Dynamic Lock Delay (ms) by level & difficulty
  function getLockDelay(lvl, diff = difficulty) {
    if (diff === 'classic') return 550;
    if (diff === 'master') {
      if (lvl < 10) return Math.round(440 - (lvl - 1) * 9); // 440 -> 368ms
      return Math.max(180, Math.round(360 - (lvl - 10) * 10)); // Lv10: 360ms -> Lv28+: 180ms
    }
    // 'arcade'
    if (lvl <= 15) return 500;
    if (lvl <= 19) return Math.round(500 - (lvl - 15) * 20); // 480 -> 420ms
    return Math.max(220, Math.round(400 - (lvl - 20) * 10)); // Lv20: 400ms -> Lv38+: 220ms
  }

  // Max lock-delay resets by move/rotate before forced lock
  function getMaxLockMoves(lvl, diff = difficulty) {
    if (diff === 'classic') return 15;
    if (diff === 'master') {
      if (lvl < 10) return 12;
      if (lvl < 18) return 9;
      if (lvl < 25) return 7;
      return 5;
    }
    // 'arcade'
    if (lvl <= 15) return 15;
    if (lvl <= 19) return 12;
    if (lvl <= 24) return 10;
    if (lvl <= 29) return 8;
    return 7;
  }

  // Snappier line-clear animation at high levels
  function getClearAnimDuration(lvl, diff = difficulty) {
    if (diff === 'classic') return 190;
    if (diff === 'master') return lvl >= 10 ? 95 : 135;
    if (lvl <= 15) return 190;
    if (lvl <= 24) return 145;
    return 105;
  }

  // DOM References
  const boardCanvas = document.getElementById('boardCanvas');
  const holdCanvas = document.getElementById('holdCanvas');
  const nextCanvas = document.getElementById('nextCanvas');
  const boardFrame = document.getElementById('boardFrame');
  const calloutLayer = document.getElementById('calloutLayer');

  const scoreVal = document.getElementById('scoreVal');
  const highScoreVal = document.getElementById('highScoreVal');
  const levelVal = document.getElementById('levelVal');
  const linesVal = document.getElementById('linesVal');
  const modeBadge = document.getElementById('modeBadge');
  const gravityBadge = document.getElementById('gravityBadge');

  const gameOverlay = document.getElementById('gameOverlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayDesc = document.getElementById('overlayDesc');
  const finalStats = document.getElementById('finalStats');
  const finalScore = document.getElementById('finalScore');
  const finalLines = document.getElementById('finalLines');
  const finalLevel = document.getElementById('finalLevel');

  const setupPanel = document.getElementById('setupPanel');
  const diffPicker = document.getElementById('diffPicker');
  const diffHint = document.getElementById('diffHint');
  const btnLvlDown = document.getElementById('btnLvlDown');
  const btnLvlUp = document.getElementById('btnLvlUp');
  const startLevelVal = document.getElementById('startLevelVal');
  const lvlPresets = document.getElementById('lvlPresets');

  const btnStart = document.getElementById('btnStart');
  const btnBackMenu = document.getElementById('btnBackMenu');
  const btnPause = document.getElementById('btnPause');
  const btnMusic = document.getElementById('btnMusic');
  const btnSound = document.getElementById('btnSound');
  const btnRemap = document.getElementById('btnRemap');
  const btnOverlayRemap = document.getElementById('btnOverlayRemap');

  const gamepadStatus = document.getElementById('gamepadStatus');
  const gamepadText = document.getElementById('gamepadText');
  const padLiveName = document.getElementById('padLiveName');
  const padLiveInputs = document.getElementById('padLiveInputs');
  const chkRumble = document.getElementById('chkRumble');
  const chkUpHardDrop = document.getElementById('chkUpHardDrop');

  // Remap Modal DOM
  const remapModal = document.getElementById('remapModal');
  const btnCloseRemap = document.getElementById('btnCloseRemap');
  const btnSaveRemap = document.getElementById('btnSaveRemap');
  const btnResetBindings = document.getElementById('btnResetBindings');
  const modalPadName = document.getElementById('modalPadName');
  const testerButtons = document.getElementById('testerButtons');
  const testerAxes = document.getElementById('testerAxes');
  const remapList = document.getElementById('remapList');

  // HiDPI canvas setup
  function setupCanvas(canvas, width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  const boardCtx = setupCanvas(boardCanvas, COLS * CELL, VISIBLE_ROWS * CELL);
  const holdCtx = setupCanvas(holdCanvas, 120, 84);
  const nextCtx = setupCanvas(nextCanvas, 120, 320);

  // Core instances
  const sound = new window.SoundEngine();
  const gamepad = new window.GamepadManager();

  // Game State
  let board = [];
  let bag = [];
  let nextQueue = [];
  let active = null;
  let holdType = null;
  let holdUsed = false;

  let score = 0;
  let difficulty = DIFFICULTIES[localStorage.getItem(DIFF_STORAGE_KEY)] ? localStorage.getItem(DIFF_STORAGE_KEY) : 'arcade';
  let startLevel = Math.min(30, Math.max(1, Number(localStorage.getItem(START_LVL_STORAGE_KEY) || 1)));

  function getHighScoreKey(diff = difficulty) {
    return `${HIGH_SCORE_KEY}_${diff}`;
  }

  function loadHighScore(diff = difficulty) {
    return Math.max(0, Number(localStorage.getItem(getHighScoreKey(diff)) || 0));
  }

  let highScore = loadHighScore(difficulty);
  let level = startLevel;
  let lines = 0;
  let combo = -1;
  let backToBack = false;
  let lastActionWasRotate = false;

  let state = 'idle'; // 'idle' | 'playing' | 'paused' | 'gameover'
  let dropTimer = 0;
  let lockTimer = 0;
  let lockMoves = 0;

  // Line clear animation & particles
  let clearingRows = [];
  let clearAnimTimer = 0;
  let particles = [];

  // Unified DAS / ARR input handling (Keyboard + Gamepad — tuned snappy enough for 20G play!)
  const DAS_DELAY = 132;
  const ARR_RATE = 32;
  const SOFT_DROP_RATE = 35;

  const keyDown = new Set();
  let horizDir = 0; // -1 left, 1 right, 0 none
  let horizTimer = 0;
  let horizRepeating = false;
  let softDropTimer = 0;

  // Remap modal state
  let listeningActionKey = null;
  let wasPlayingBeforeModal = false;

  highScoreVal.textContent = highScore.toLocaleString();

  function createEmptyBoard() {
    return Array.from({ length: TOTAL_ROWS }, () => Array(COLS).fill(null));
  }

  function refillBag() {
    const chunk = PIECE_TYPES.slice();
    for (let i = chunk.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [chunk[i], chunk[j]] = [chunk[j], chunk[i]];
    }
    bag.push(...chunk);
  }

  function pullPieceType() {
    while (nextQueue.length < 6) {
      if (bag.length === 0) refillBag();
      nextQueue.push(bag.shift());
    }
    const type = nextQueue.shift();
    if (bag.length === 0) refillBag();
    nextQueue.push(bag.shift());
    return type;
  }

  function spawnPiece(type = null) {
    const chosen = type || pullPieceType();
    const matrix = ROTATIONS[chosen][0];
    const width = matrix[0].length;
    const x = Math.floor((COLS - width) / 2);
    const y = chosen === 'I' ? BUFFER_ROWS - 2 : BUFFER_ROWS - 1;

    active = {
      type: chosen,
      rot: 0,
      x,
      y
    };

    dropTimer = 0;
    lockTimer = 0;
    lockMoves = 0;
    lastActionWasRotate = false;

    if (collides(active.type, active.rot, active.x, active.y)) {
      triggerGameOver();
    }
  }

  function collides(type, rot, px, py) {
    const mat = ROTATIONS[type][rot];
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (!mat[r][c]) continue;
        const bx = px + c;
        const by = py + r;
        if (bx < 0 || bx >= COLS || by >= TOTAL_ROWS) return true;
        if (by >= 0 && board[by][bx] !== null) return true;
      }
    }
    return false;
  }

  function isGrounded() {
    if (!active) return false;
    return collides(active.type, active.rot, active.x, active.y + 1);
  }

  function tryMove(dx, dy, fromSoftDrop = false) {
    if (!active || state !== 'playing' || clearingRows.length > 0) return false;
    if (!collides(active.type, active.rot, active.x + dx, active.y + dy)) {
      active.x += dx;
      active.y += dy;
      lastActionWasRotate = false;

      if (dx !== 0) {
        sound.move();
        if (isGrounded() && lockMoves < getMaxLockMoves(level)) {
          lockTimer = 0;
          lockMoves++;
        }
      }
      if (fromSoftDrop && dy > 0) {
        score += dy;
        updateHUD();
        sound.softDrop();
        dropTimer = 0;
      }
      return true;
    }
    return false;
  }

  function tryRotate(dir) {
    if (!active || state !== 'playing' || clearingRows.length > 0) return false;
    const fromRot = active.rot;
    const toRot = (fromRot + dir + 4) % 4;
    const kickKey = `${fromRot}>${toRot}`;
    const kicks = active.type === 'O'
      ? [[0, 0]]
      : active.type === 'I'
        ? I_KICKS[kickKey]
        : JLSTZ_KICKS[kickKey];

    for (const [kx, ky] of kicks) {
      if (!collides(active.type, toRot, active.x + kx, active.y + ky)) {
        active.rot = toRot;
        active.x += kx;
        active.y += ky;
        lastActionWasRotate = true;
        sound.rotate();

        if (isGrounded() && lockMoves < getMaxLockMoves(level)) {
          lockTimer = 0;
          lockMoves++;
        }
        return true;
      }
    }
    return false;
  }

  function getGhostY() {
    if (!active) return 0;
    let gy = active.y;
    while (!collides(active.type, active.rot, active.x, gy + 1)) {
      gy++;
    }
    return gy;
  }

  function hardDrop() {
    if (!active || state !== 'playing' || clearingRows.length > 0) return;
    const gy = getGhostY();
    const dist = gy - active.y;
    active.y = gy;
    if (dist > 0) {
      score += dist * 2;
      lastActionWasRotate = false;
    }
    sound.hardDrop();
    gamepad.rumble(65, 0.28, 0.35);
    triggerBoardShake();
    lockActivePiece();
  }

  function holdPiece() {
    if (!active || holdUsed || state !== 'playing' || clearingRows.length > 0) return;
    const currentType = active.type;
    if (holdType === null) {
      holdType = currentType;
      spawnPiece();
    } else {
      const swap = holdType;
      holdType = currentType;
      spawnPiece(swap);
    }
    holdUsed = true;
    sound.hold();
  }

  function detectTSpin() {
    if (!active || active.type !== 'T' || !lastActionWasRotate) return false;
    // Center of 3x3 T matrix is at (active.x + 1, active.y + 1)
    const cx = active.x + 1;
    const cy = active.y + 1;
    const corners = [
      [cx - 1, cy - 1],
      [cx + 1, cy - 1],
      [cx - 1, cy + 1],
      [cx + 1, cy + 1]
    ];
    let occupied = 0;
    for (const [x, y] of corners) {
      if (x < 0 || x >= COLS || y >= TOTAL_ROWS || (y >= 0 && board[y][x] !== null)) {
        occupied++;
      }
    }
    return occupied >= 3;
  }

  function lockActivePiece() {
    const mat = ROTATIONS[active.type][active.rot];
    const tSpin = detectTSpin();
    let lockedAboveVisible = true;

    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (!mat[r][c]) continue;
        const bx = active.x + c;
        const by = active.y + r;
        if (by >= BUFFER_ROWS) lockedAboveVisible = false;
        if (by >= 0 && by < TOTAL_ROWS && bx >= 0 && bx < COLS) {
          board[by][bx] = active.type;
        }
      }
    }

    if (lockedAboveVisible) {
      triggerGameOver();
      return;
    }

    // Check full rows
    const fullRows = [];
    for (let r = 0; r < TOTAL_ROWS; r++) {
      if (board[r].every((cell) => cell !== null)) {
        fullRows.push(r);
      }
    }

    active = null;
    holdUsed = false;

    if (fullRows.length > 0) {
      clearingRows = fullRows;
      clearAnimTimer = 0;
      spawnLineParticles(fullRows);
      scoreClearedLines(fullRows.length, tSpin);
    } else {
      combo = -1;
      if (tSpin) {
        score += 400 * level;
        showCallout('T-SPIN!', '#c084fc');
      }
      sound.lock();
      updateHUD();
      spawnPiece();
    }
  }

  function scoreClearedLines(count, tSpin) {
    combo++;
    const basePoints = tSpin
      ? [0, 800, 1200, 1600, 2000][count] || 800
      : [0, 100, 300, 500, 800][count] || 800;

    const isDifficult = count === 4 || tSpin;
    let gained = basePoints * level;

    let label = '';
    let color = '#38bdf8';

    if (tSpin) {
      const names = ['', 'T-SPIN SINGLE!', 'T-SPIN DOUBLE!', 'T-SPIN TRIPLE!'];
      label = names[count] || 'T-SPIN!';
      color = '#c084fc';
    } else if (count === 4) {
      label = 'TETRIS!';
      color = '#facc15';
      boardFrame.classList.add('tetris-flash');
      setTimeout(() => boardFrame.classList.remove('tetris-flash'), 340);
    } else if (count === 3) {
      label = 'TRIPLE!';
      color = '#fb923c';
    } else if (count === 2) {
      label = 'DOUBLE!';
      color = '#4ade80';
    }

    if (isDifficult && backToBack) {
      gained = Math.round(gained * 1.5);
      label = `B2B ${label}`;
    }
    backToBack = isDifficult;

    if (combo > 0) {
      gained += 50 * combo * level;
      if (label) {
        showCallout(`${label}  +${gained}`, color);
      }
      setTimeout(() => showCallout(`COMBO x${combo}`, '#38bdf8'), 120);
    } else if (label) {
      showCallout(`${label}  +${gained}`, color);
    }

    const diffCfg = DIFFICULTIES[difficulty] || DIFFICULTIES.arcade;
    if (diffCfg.scoreMult !== 1) {
      gained = Math.round(gained * diffCfg.scoreMult);
    }

    score += gained;
    lines += count;

    sound.lineClear(count);
    triggerBoardShake();

    const newLevel = startLevel + Math.floor(lines / 10);
    if (newLevel > level) {
      const prevLevel = level;
      level = newLevel;
      sound.setLevel(level);
      const lvl20G = diffCfg.masterLevel20G;
      setTimeout(() => {
        sound.levelUp();
        if (prevLevel < lvl20G && level >= lvl20G) {
          showCallout(`⚡ LV ${level} — 20G MASTER!`, '#f43f5e');
        } else if (difficulty !== 'classic' && prevLevel < lvl20G + 5 && level >= lvl20G + 5) {
          showCallout(`🔥 LV ${level} — HYPER LOCK!`, '#fb923c');
        } else if (difficulty !== 'classic' && prevLevel < lvl20G + 10 && level >= lvl20G + 10) {
          showCallout(`👑 LV ${level} — GRAND MASTER!`, '#facc15');
        } else {
          showCallout(`LEVEL ${level}`, '#22d3ee');
        }
      }, 240);
    }

    // Rumble scaled by line count
    if (count >= 4) {
      gamepad.rumble(240, 0.85, 0.9);
    } else {
      gamepad.rumble(110 + count * 25, 0.35 + count * 0.12, 0.4 + count * 0.15);
    }

    updateHUD();
  }

  function finishLineClear() {
    const rowSet = new Set(clearingRows);
    const remaining = board.filter((_, idx) => !rowSet.has(idx));
    while (remaining.length < TOTAL_ROWS) {
      remaining.unshift(Array(COLS).fill(null));
    }
    board = remaining;
    clearingRows = [];
    clearAnimTimer = 0;
    spawnPiece();
  }

  function spawnLineParticles(rows) {
    for (const r of rows) {
      const visY = (r - BUFFER_ROWS) * CELL + CELL / 2;
      if (visY < 0) continue;
      for (let c = 0; c < COLS; c++) {
        const type = board[r][c] || 'I';
        const col = COLORS[type].fill;
        for (let i = 0; i < 3; i++) {
          particles.push({
            x: c * CELL + CELL / 2 + (Math.random() - 0.5) * 14,
            y: visY + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 220,
            vy: -40 - Math.random() * 140,
            size: 3 + Math.random() * 4,
            color: col,
            life: 1
          });
        }
      }
    }
  }

  function triggerBoardShake() {
    boardFrame.classList.remove('shake');
    void boardFrame.offsetWidth;
    boardFrame.classList.add('shake');
    setTimeout(() => boardFrame.classList.remove('shake'), 90);
  }

  function showCallout(text, color = '#38bdf8') {
    const el = document.createElement('div');
    el.className = 'callout';
    el.textContent = text;
    el.style.color = color;
    calloutLayer.appendChild(el);
    setTimeout(() => el.remove(), 980);
  }

  function formatSpeedBadge(lvl) {
    const interval = getDropInterval(lvl);
    const lockMs = getLockDelay(lvl);
    if (interval === 0) return `20G・${lockMs}ms`;
    if (interval < 17) return `${(16.67 / interval).toFixed(1)}G・${lockMs}ms`;
    return `${interval}ms / 格`;
  }

  function updateHUD() {
    scoreVal.textContent = score.toLocaleString();
    levelVal.textContent = level;
    linesVal.textContent = lines;

    const diffCfg = DIFFICULTIES[difficulty] || DIFFICULTIES.arcade;
    if (modeBadge) {
      modeBadge.textContent = diffCfg.name;
      modeBadge.className = `mode-badge ${difficulty}`;
    }
    if (gravityBadge) {
      const interval = getDropInterval(level);
      gravityBadge.textContent = formatSpeedBadge(level);
      gravityBadge.classList.toggle('fast-20g', interval === 0);
    }

    if (state === 'playing' && score > highScore) {
      highScore = score;
      try {
        localStorage.setItem(getHighScoreKey(difficulty), String(highScore));
      } catch (_) {
        // ignore
      }
    }
    highScoreVal.textContent = highScore.toLocaleString();
  }

  function syncSetupUI() {
    const diffCfg = DIFFICULTIES[difficulty] || DIFFICULTIES.arcade;
    if (diffHint) diffHint.textContent = diffCfg.hint;
    if (diffPicker) {
      diffPicker.querySelectorAll('.diff-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.diff === difficulty);
      });
    }
    if (startLevelVal) startLevelVal.textContent = `LV ${startLevel}`;
    if (lvlPresets) {
      lvlPresets.querySelectorAll('.lvl-chip').forEach((chip) => {
        chip.classList.toggle('active', Number(chip.dataset.lvl) === startLevel);
      });
    }
    if (state === 'idle' || state === 'gameover') {
      level = startLevel;
      updateHUD();
    }
  }

  function setDifficulty(nextDiff) {
    if (!DIFFICULTIES[nextDiff]) return;
    difficulty = nextDiff;
    highScore = loadHighScore(difficulty);
    try { localStorage.setItem(DIFF_STORAGE_KEY, difficulty); } catch (_) {}
    sound.move();
    syncSetupUI();
  }

  function setStartLevel(nextLvl) {
    startLevel = Math.min(30, Math.max(1, Math.round(nextLvl)));
    try { localStorage.setItem(START_LVL_STORAGE_KEY, String(startLevel)); } catch (_) {}
    sound.move();
    syncSetupUI();
  }

  function startNewGame() {
    board = createEmptyBoard();
    bag = [];
    nextQueue = [];
    holdType = null;
    holdUsed = false;
    score = 0;
    highScore = loadHighScore(difficulty);
    level = startLevel;
    lines = 0;
    combo = -1;
    backToBack = false;
    clearingRows = [];
    particles = [];
    horizDir = 0;
    horizTimer = 0;
    horizRepeating = false;
    softDropTimer = 0;

    state = 'playing';
    hideOverlay();
    btnPause.textContent = '⏸ 暫停';
    updateHUD();
    spawnPiece();
    sound.setLevel(level);
    sound.startBgm(true);
    if (getDropInterval(level) === 0) {
      showCallout(`⚡ LV ${level} — 20G START!`, '#f43f5e');
    } else if (level > 1) {
      showCallout(`START LEVEL ${level}`, '#22d3ee');
    }
  }

  function togglePause() {
    if (state === 'playing') {
      state = 'paused';
      btnPause.textContent = '▶ 繼續';
      sound.pauseBgm();
      showOverlay('已暫停', '按 P / Esc 或搖桿 Start 繼續遊戲', '繼續遊戲', false, false);
    } else if (state === 'paused') {
      state = 'playing';
      btnPause.textContent = '⏸ 暫停';
      hideOverlay();
      sound.resumeBgm();
    }
  }

  function returnToStartMenu() {
    state = 'idle';
    sound.stopBgm();
    btnPause.textContent = '⏸ 暫停';
    level = startLevel;
    syncSetupUI();
    showOverlay('TETRIS', '選擇難度與起始等級，按開始立即挑戰！', '開始遊戲', false, true);
  }

  function triggerGameOver() {
    state = 'gameover';
    sound.gameOver();
    gamepad.rumble(360, 0.7, 0.85);
    finalScore.textContent = score.toLocaleString();
    finalLines.textContent = lines;
    finalLevel.textContent = level;
    showOverlay('GAME OVER', '方塊已堆疊至頂端，調整難度或再挑戰一次！', '再玩一局', true, true);
  }

  function showOverlay(title, desc, btnLabel, showFinal, showSetup = true) {
    overlayTitle.textContent = title;
    overlayDesc.innerHTML = desc;
    btnStart.textContent = btnLabel;
    finalStats.classList.toggle('hidden', !showFinal);
    if (setupPanel) setupPanel.classList.toggle('hidden', !showSetup);
    if (btnBackMenu) btnBackMenu.classList.toggle('hidden', state !== 'paused');
    gameOverlay.classList.add('visible');
  }

  function hideOverlay() {
    gameOverlay.classList.remove('visible');
  }

  // Keyboard Listeners
  window.addEventListener('keydown', (e) => {
    if (!remapModal.classList.contains('hidden')) {
      if (e.code === 'Escape') closeRemapModal();
      return;
    }

    const handledCodes = [
      'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp',
      'Space', 'KeyZ', 'KeyX', 'KeyC', 'ShiftLeft', 'ShiftRight',
      'KeyP', 'Escape', 'Enter'
    ];
    if (handledCodes.includes(e.code)) {
      e.preventDefault();
    }

    if (e.repeat) return;
    keyDown.add(e.code);

    if (state === 'idle' || state === 'gameover') {
      if (e.code === 'Enter' || e.code === 'Space') {
        startNewGame();
      }
      return;
    }

    if (e.code === 'KeyP' || e.code === 'Escape') {
      togglePause();
      return;
    }

    if (state !== 'playing') return;

    switch (e.code) {
      case 'ArrowLeft':
        horizDir = -1;
        horizTimer = 0;
        horizRepeating = false;
        tryMove(-1, 0);
        break;
      case 'ArrowRight':
        horizDir = 1;
        horizTimer = 0;
        horizRepeating = false;
        tryMove(1, 0);
        break;
      case 'ArrowDown':
        softDropTimer = 0;
        tryMove(0, 1, true);
        break;
      case 'Space':
        hardDrop();
        break;
      case 'ArrowUp':
      case 'KeyX':
        tryRotate(1);
        break;
      case 'KeyZ':
        tryRotate(-1);
        break;
      case 'KeyC':
      case 'ShiftLeft':
      case 'ShiftRight':
        holdPiece();
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    keyDown.delete(e.code);
  });

  window.addEventListener('blur', () => {
    keyDown.clear();
  });

  // Process Gamepad discrete & held actions each frame
  function processInputs(dt) {
    gamepad.poll();

    if (!remapModal.classList.contains('hidden')) {
      return;
    }

    // Start / Resume via Gamepad
    if (state === 'idle' || state === 'gameover') {
      if (gamepad.justPressed('pause') || gamepad.justPressed('rotateCW')) {
        startNewGame();
      }
      return;
    }

    if (gamepad.justPressed('pause')) {
      togglePause();
      return;
    }

    if (state !== 'playing') return;

    // Discrete gamepad actions
    if (gamepad.justPressed('rotateCW')) tryRotate(1);
    if (gamepad.justPressed('rotateCCW')) tryRotate(-1);
    if (gamepad.justPressed('hardDrop')) hardDrop();
    if (gamepad.justPressed('hold')) holdPiece();

    // Horizontal DAS / ARR combining keyboard + gamepad
    const leftHeld = keyDown.has('ArrowLeft') || gamepad.isDown('left');
    const rightHeld = keyDown.has('ArrowRight') || gamepad.isDown('right');
    const padLeftJust = gamepad.justPressed('left');
    const padRightJust = gamepad.justPressed('right');

    let desiredDir = 0;
    if (padLeftJust) desiredDir = -1;
    else if (padRightJust) desiredDir = 1;
    else if (leftHeld && !rightHeld) desiredDir = -1;
    else if (rightHeld && !leftHeld) desiredDir = 1;
    else if (leftHeld && rightHeld) desiredDir = horizDir;

    if (desiredDir === 0) {
      horizDir = 0;
      horizTimer = 0;
      horizRepeating = false;
    } else if (desiredDir !== horizDir || padLeftJust || padRightJust) {
      horizDir = desiredDir;
      horizTimer = 0;
      horizRepeating = false;
      if (padLeftJust || padRightJust) {
        tryMove(horizDir, 0);
      }
    } else {
      horizTimer += dt;
      if (!horizRepeating && horizTimer >= DAS_DELAY) {
        horizRepeating = true;
        horizTimer -= DAS_DELAY;
        tryMove(horizDir, 0);
      } else if (horizRepeating && horizTimer >= ARR_RATE) {
        while (horizTimer >= ARR_RATE) {
          horizTimer -= ARR_RATE;
          if (!tryMove(horizDir, 0)) break;
        }
      }
    }

    // Soft Drop combining keyboard + gamepad
    const softHeld = keyDown.has('ArrowDown') || gamepad.isDown('softDrop');
    if (gamepad.justPressed('softDrop')) {
      softDropTimer = 0;
      tryMove(0, 1, true);
    } else if (softHeld) {
      softDropTimer += dt;
      if (softDropTimer >= SOFT_DROP_RATE) {
        while (softDropTimer >= SOFT_DROP_RATE) {
          softDropTimer -= SOFT_DROP_RATE;
          if (!tryMove(0, 1, true)) break;
        }
      }
    } else {
      softDropTimer = 0;
    }
  }

  function updateGame(dt) {
    // Update particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * (dt / 1000);
      p.y += p.vy * (dt / 1000);
      p.vy += 420 * (dt / 1000);
      p.life -= dt / 460;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (state !== 'playing') return;

    if (clearingRows.length > 0) {
      clearAnimTimer += dt;
      if (clearAnimTimer >= getClearAnimDuration(level)) {
        finishLineClear();
      }
      return;
    }

    if (!active) return;

    const interval = getDropInterval(level);
    const currentLockDelay = getLockDelay(level);

    if (interval === 0) {
      // True 20G Master gravity: piece drops instantly onto stack
      while (!isGrounded()) {
        active.y++;
        lastActionWasRotate = false;
      }
      lockTimer += dt;
      if (lockTimer >= currentLockDelay) {
        lockActivePiece();
      }
    } else if (isGrounded()) {
      lockTimer += dt;
      if (lockTimer >= currentLockDelay) {
        lockActivePiece();
      }
    } else {
      lockTimer = 0;
      dropTimer += dt;
      let steps = 0;
      while (dropTimer >= interval && steps < 20) {
        dropTimer -= interval;
        steps++;
        if (!collides(active.type, active.rot, active.x, active.y + 1)) {
          active.y++;
          lastActionWasRotate = false;
        } else {
          dropTimer = 0;
          break;
        }
      }
    }
  }

  // Drawing Helpers
  function drawBlock(ctx, x, y, size, type, alpha = 1) {
    const col = COLORS[type];
    ctx.save();
    ctx.globalAlpha = alpha;

    // Base fill
    ctx.fillStyle = col.fill;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);

    // Top/Left highlight bevel
    ctx.fillStyle = col.light;
    ctx.fillRect(x + 1, y + 1, size - 2, 4);
    ctx.fillRect(x + 1, y + 1, 4, size - 2);

    // Bottom/Right shadow bevel
    ctx.fillStyle = col.dark;
    ctx.fillRect(x + 1, y + size - 5, size - 2, 4);
    ctx.fillRect(x + size - 5, y + 1, 4, size - 2);

    // Subtle inner shine
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(x + 6, y + 6, size - 12, size - 12);

    ctx.restore();
  }

  function drawGhostBlock(ctx, x, y, size, type) {
    const col = COLORS[type];
    ctx.save();
    ctx.fillStyle = col.glow;
    ctx.globalAlpha = 0.22;
    ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = col.fill;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2.5, y + 2.5, size - 5, size - 5);
    ctx.restore();
  }

  function renderBoard() {
    const w = COLS * CELL;
    const h = VISIBLE_ROWS * CELL;

    // Background
    boardCtx.fillStyle = '#070b14';
    boardCtx.fillRect(0, 0, w, h);

    // Subtle grid
    boardCtx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
    boardCtx.lineWidth = 1;
    boardCtx.beginPath();
    for (let c = 1; c < COLS; c++) {
      boardCtx.moveTo(c * CELL + 0.5, 0);
      boardCtx.lineTo(c * CELL + 0.5, h);
    }
    for (let r = 1; r < VISIBLE_ROWS; r++) {
      boardCtx.moveTo(0, r * CELL + 0.5);
      boardCtx.lineTo(w, r * CELL + 0.5);
    }
    boardCtx.stroke();

    // Locked blocks
    const clearSet = new Set(clearingRows);
    const flashProgress = clearingRows.length > 0 ? clearAnimTimer / getClearAnimDuration(level) : 0;

    for (let r = BUFFER_ROWS; r < TOTAL_ROWS; r++) {
      const py = (r - BUFFER_ROWS) * CELL;
      for (let c = 0; c < COLS; c++) {
        const type = board[r][c];
        if (!type) continue;
        if (clearSet.has(r)) {
          // Bright flash & shrink out
          boardCtx.save();
          boardCtx.fillStyle = `rgba(255, 255, 255, ${1 - flashProgress * 0.6})`;
          const pad = flashProgress * (CELL * 0.35);
          boardCtx.fillRect(c * CELL + pad, py + pad, CELL - pad * 2, CELL - pad * 2);
          boardCtx.restore();
        } else {
          drawBlock(boardCtx, c * CELL, py, CELL, type);
        }
      }
    }

    // Ghost & Active Piece
    if (active && clearingRows.length === 0) {
      const mat = ROTATIONS[active.type][active.rot];
      const ghostY = getGhostY();

      // Draw ghost
      if (ghostY !== active.y) {
        for (let r = 0; r < mat.length; r++) {
          for (let c = 0; c < mat[r].length; c++) {
            if (!mat[r][c]) continue;
            const visRow = ghostY + r - BUFFER_ROWS;
            if (visRow >= 0) {
              drawGhostBlock(boardCtx, (active.x + c) * CELL, visRow * CELL, CELL, active.type);
            }
          }
        }
      }

      // Active piece (slight pulse when locking)
      const lockPulse = isGrounded() ? 1 - (lockTimer / getLockDelay(level)) * 0.25 : 1;
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const visRow = active.y + r - BUFFER_ROWS;
          if (visRow >= 0) {
            drawBlock(boardCtx, (active.x + c) * CELL, visRow * CELL, CELL, active.type, lockPulse);
          }
        }
      }
    }

    // Particles
    for (const p of particles) {
      boardCtx.save();
      boardCtx.globalAlpha = Math.max(0, p.life);
      boardCtx.fillStyle = p.color;
      boardCtx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
      boardCtx.restore();
    }
  }

  function drawMiniPiece(ctx, type, boxX, boxY, boxW, boxH, cellSize, alpha = 1) {
    if (!type) return;
    const mat = ROTATIONS[type][0];
    // Trim bounding box for exact visual centering
    let minR = 99, maxR = -1, minC = 99, maxC = -1;
    for (let r = 0; r < mat.length; r++) {
      for (let c = 0; c < mat[r].length; c++) {
        if (mat[r][c]) {
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
          if (c < minC) minC = c;
          if (c > maxC) maxC = c;
        }
      }
    }
    const pieceW = (maxC - minC + 1) * cellSize;
    const pieceH = (maxR - minR + 1) * cellSize;
    const startX = boxX + Math.floor((boxW - pieceW) / 2);
    const startY = boxY + Math.floor((boxH - pieceH) / 2);

    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        if (!mat[r][c]) continue;
        drawBlock(
          ctx,
          startX + (c - minC) * cellSize,
          startY + (r - minR) * cellSize,
          cellSize,
          type,
          alpha
        );
      }
    }
  }

  function renderSideCanvases() {
    // Hold canvas
    holdCtx.clearRect(0, 0, 120, 84);
    if (holdType) {
      drawMiniPiece(holdCtx, holdType, 0, 0, 120, 84, 22, holdUsed ? 0.38 : 1);
    }

    // Next queue canvas (show next 4)
    nextCtx.clearRect(0, 0, 120, 320);
    for (let i = 0; i < 4; i++) {
      const t = nextQueue[i];
      if (!t) continue;
      drawMiniPiece(nextCtx, t, 0, i * 78 + 4, 120, 74, i === 0 ? 22 : 19, i === 0 ? 1 : 0.85);
    }
  }

  // Gamepad Status & Remap UI Wiring
  gamepad.onStatusChange = ({ connected, name }) => {
    if (connected) {
      gamepadStatus.classList.remove('disconnected');
      gamepadStatus.classList.add('connected');
      const shortName = name.length > 26 ? `${name.slice(0, 26)}…` : name;
      gamepadText.textContent = `已連線：${shortName}`;
      padLiveName.textContent = name;
      modalPadName.textContent = name;
    } else {
      gamepadStatus.classList.remove('connected');
      gamepadStatus.classList.add('disconnected');
      gamepadText.textContent = '未偵測到搖桿（插入後按任意鍵）';
      padLiveName.textContent = '尚未連線';
      padLiveInputs.textContent = '按下手把按鈕或方向鍵測試…';
      modalPadName.textContent = '尚未偵測到（請插上 USB 搖桿並按任意鍵）';
    }
  };

  gamepad.onLiveUpdate = (info) => {
    if (!info) return;
    if (padLiveName.textContent === '尚未連線') {
      padLiveName.textContent = info.name;
      modalPadName.textContent = info.name;
    }

    const parts = [];
    if (info.pressedButtons.length) parts.push(`按鈕: ${info.pressedButtons.join(', ')}`);
    if (info.activeAxes.length) parts.push(`搖桿軸: ${info.activeAxes.join(', ')}`);

    padLiveInputs.textContent = parts.length ? parts.join(' | ') : '待命中（無輸入）';

    if (!remapModal.classList.contains('hidden')) {
      testerButtons.textContent = info.pressedButtons.length
        ? `按下中：${info.pressedButtons.join(' / ')}`
        : '按下任意搖桿按鈕以測試…';
      testerAxes.textContent = info.activeAxes.length
        ? `類比軸 / 方向帽：${info.activeAxes.join('  ')}`
        : '類比軸 / 方向帽：置中';
    }
  };

  function renderRemapList() {
    remapList.innerHTML = '';
    for (const meta of window.GAMEPAD_ACTION_META) {
      const row = document.createElement('div');
      row.className = 'remap-row';

      const label = document.createElement('span');
      label.className = 'action-label';
      label.textContent = meta.label;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bind-btn';
      if (listeningActionKey === meta.key) {
        btn.classList.add('listening');
        btn.textContent = '請按下搖桿按鍵…';
      } else {
        btn.textContent = window.formatBindingList(gamepad.bindings[meta.key]);
      }

      btn.addEventListener('click', () => {
        if (listeningActionKey === meta.key) {
          listeningActionKey = null;
          gamepad.cancelCapture();
          renderRemapList();
          return;
        }
        listeningActionKey = meta.key;
        renderRemapList();
        gamepad.startCapture((detected) => {
          gamepad.setActionBinding(meta.key, detected);
          listeningActionKey = null;
          renderRemapList();
          sound.rotate();
        });
      });

      row.appendChild(label);
      row.appendChild(btn);
      remapList.appendChild(row);
    }
  }

  function openRemapModal() {
    wasPlayingBeforeModal = state === 'playing';
    if (wasPlayingBeforeModal) {
      state = 'paused';
      btnPause.textContent = '▶ 繼續';
      sound.pauseBgm();
    }
    listeningActionKey = null;
    gamepad.cancelCapture();
    renderRemapList();
    remapModal.classList.remove('hidden');
  }

  function closeRemapModal() {
    listeningActionKey = null;
    gamepad.cancelCapture();
    remapModal.classList.add('hidden');
    if (wasPlayingBeforeModal && state === 'paused') {
      state = 'playing';
      btnPause.textContent = '⏸ 暫停';
      sound.resumeBgm();
    }
  }

  // UI Button Listeners
  btnStart.addEventListener('click', () => {
    if (state === 'paused') {
      togglePause();
    } else {
      startNewGame();
    }
  });

  if (btnBackMenu) {
    btnBackMenu.addEventListener('click', returnToStartMenu);
  }

  if (diffPicker) {
    diffPicker.querySelectorAll('.diff-btn').forEach((btn) => {
      btn.addEventListener('click', () => setDifficulty(btn.dataset.diff));
    });
  }

  if (btnLvlDown) btnLvlDown.addEventListener('click', () => setStartLevel(startLevel - 1));
  if (btnLvlUp) btnLvlUp.addEventListener('click', () => setStartLevel(startLevel + 1));

  if (lvlPresets) {
    lvlPresets.querySelectorAll('.lvl-chip').forEach((chip) => {
      chip.addEventListener('click', () => setStartLevel(Number(chip.dataset.lvl)));
    });
  }

  syncSetupUI();

  btnPause.addEventListener('click', () => {
    if (state === 'idle' || state === 'gameover') {
      startNewGame();
    } else {
      togglePause();
    }
  });

  function syncAudioButtons() {
    btnMusic.textContent = sound.musicEnabled ? '🎵 音樂' : '🔇 音樂關';
    btnSound.textContent = sound.sfxEnabled ? '🔊 音效' : '🔇 音效關';
  }

  syncAudioButtons();

  btnMusic.addEventListener('click', () => {
    sound.toggleMusic();
    syncAudioButtons();
  });

  btnSound.addEventListener('click', () => {
    sound.toggleSfx();
    syncAudioButtons();
  });

  btnRemap.addEventListener('click', openRemapModal);
  btnOverlayRemap.addEventListener('click', openRemapModal);
  btnCloseRemap.addEventListener('click', closeRemapModal);
  btnSaveRemap.addEventListener('click', closeRemapModal);

  btnResetBindings.addEventListener('click', () => {
    listeningActionKey = null;
    gamepad.cancelCapture();
    gamepad.resetBindings();
    renderRemapList();
    sound.hold();
  });

  chkRumble.addEventListener('change', () => {
    gamepad.rumbleEnabled = chkRumble.checked;
    if (chkRumble.checked) gamepad.rumble(100, 0.4, 0.4);
  });

  chkUpHardDrop.addEventListener('change', () => {
    gamepad.upHardDropEnabled = chkUpHardDrop.checked;
  });

  // Main Animation Loop
  board = createEmptyBoard();
  let lastTime = performance.now();

  function frame(now) {
    const dt = Math.min(50, now - lastTime);
    lastTime = now;

    processInputs(dt);
    updateGame(dt);
    renderBoard();
    renderSideCanvases();

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
