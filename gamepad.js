/* USB Gamepad Manager — supports Standard (Xbox/PS/Switch) and Generic DirectInput USB controllers */

const GAMEPAD_STORAGE_KEY = 'tetris_usb_gamepad_bindings_v1';

const DEFAULT_BINDINGS = {
  left: [
    { type: 'button', index: 14 },
    { type: 'axis', index: 0, dir: -1 },
    { type: 'pov', dir: 'left' }
  ],
  right: [
    { type: 'button', index: 15 },
    { type: 'axis', index: 0, dir: 1 },
    { type: 'pov', dir: 'right' }
  ],
  softDrop: [
    { type: 'button', index: 13 },
    { type: 'axis', index: 1, dir: 1 },
    { type: 'pov', dir: 'down' }
  ],
  hardDrop: [
    { type: 'button', index: 12, isUp: true },
    { type: 'axis', index: 1, dir: -1, isUp: true, threshold: 0.72 },
    { type: 'pov', dir: 'up', isUp: true },
    { type: 'button', index: 3 } // Y / Triangle
  ],
  rotateCW: [
    { type: 'button', index: 0 }, // A / Cross
    { type: 'button', index: 7 }  // RT
  ],
  rotateCCW: [
    { type: 'button', index: 1 }, // B / Circle
    { type: 'button', index: 2 }  // X / Square
  ],
  hold: [
    { type: 'button', index: 4 }, // LB / L1
    { type: 'button', index: 5 }, // RB / R1
    { type: 'button', index: 6 }  // LT / L2
  ],
  pause: [
    { type: 'button', index: 9 }, // Start / Options
    { type: 'button', index: 8 }  // Back / Select
  ]
};

const ACTION_META = [
  { key: 'left', label: '左移' },
  { key: 'right', label: '右移' },
  { key: 'softDrop', label: '軟降（加速下落）' },
  { key: 'hardDrop', label: '硬降（直接落底）' },
  { key: 'rotateCW', label: '順時針旋轉' },
  { key: 'rotateCCW', label: '逆時針旋轉' },
  { key: 'hold', label: '暫存方塊 (Hold)' },
  { key: 'pause', label: '暫停 / 開始' }
];

const STANDARD_BUTTON_NAMES = {
  0: 'B0 (A / ✕)',
  1: 'B1 (B / ○)',
  2: 'B2 (X / □)',
  3: 'B3 (Y / △)',
  4: 'B4 (LB / L1)',
  5: 'B5 (RB / R1)',
  6: 'B6 (LT / L2)',
  7: 'B7 (RT / R2)',
  8: 'B8 (Select / View)',
  9: 'B9 (Start / Menu)',
  10: 'B10 (L3)',
  11: 'B11 (R3)',
  12: 'B12 (十字鍵 ↑)',
  13: 'B13 (十字鍵 ↓)',
  14: 'B14 (十字鍵 ←)',
  15: 'B15 (十字鍵 →)',
  16: 'B16 (Home)'
};

function formatBindingItem(item) {
  if (item.type === 'button') {
    return STANDARD_BUTTON_NAMES[item.index] || `按鈕 #${item.index}`;
  }
  if (item.type === 'axis') {
    const sign = item.dir < 0 ? '-' : '+';
    if (item.index === 0) return item.dir < 0 ? '左搖桿 ←' : '左搖桿 →';
    if (item.index === 1) return item.dir < 0 ? '左搖桿 ↑' : '左搖桿 ↓';
    return `軸 #${item.index} (${sign})`;
  }
  if (item.type === 'pov') {
    const map = { up: '方向帽 ↑', down: '方向帽 ↓', left: '方向帽 ←', right: '方向帽 →' };
    return map[item.dir] || `POV ${item.dir}`;
  }
  return '未知';
}

function formatBindingList(list) {
  if (!list || list.length === 0) return '未設定';
  // Hide POV from compact label unless it's the only one
  const visible = list.filter((b) => b.type !== 'pov');
  const shown = visible.length > 0 ? visible : list;
  return shown.slice(0, 2).map(formatBindingItem).join(' / ');
}

function decodePovHat(val) {
  // Windows DirectInput POV Hat on axis 9:
  // Center is typically ~3.2857 (> 1.1) or NaN
  if (val === undefined || val === null || Number.isNaN(val) || val > 1.15 || val < -1.15) {
    return { up: false, down: false, left: false, right: false };
  }
  // Values map clockwise from -1.0 (Up) to +1.0 (Up-Left) in steps of 2/7 (~0.2857)
  const eps = 0.16;
  const near = (target) => Math.abs(val - target) < eps;
  const up = near(-1.0) || near(-0.714) || near(1.0);
  const right = near(-0.714) || near(-0.429) || near(-0.143);
  const down = near(-0.143) || near(0.143) || near(0.429);
  const left = near(0.429) || near(0.714) || near(1.0);
  return { up, down, left, right };
}

class GamepadManager {
  constructor() {
    this.activeIndex = null;
    this.connectedName = '';
    this.rumbleEnabled = true;
    this.upHardDropEnabled = true;
    this.deadzone = 0.45;
    this.bindings = this.loadBindings();

    // Action states
    this.current = {};
    this.previous = {};

    // Remapping capture state
    this.captureCallback = null;
    this.captureBaseline = null;

    // Status change listener
    this.onStatusChange = null;
    this.onLiveUpdate = null;

    window.addEventListener('gamepadconnected', (e) => {
      this.activeIndex = e.gamepad.index;
      this.connectedName = e.gamepad.id;
      this.emitStatus();
    });

    window.addEventListener('gamepaddisconnected', (e) => {
      if (this.activeIndex === e.gamepad.index) {
        this.activeIndex = null;
        this.connectedName = '';
        this.findAnyConnected();
      }
      this.emitStatus();
    });
  }

  loadBindings() {
    try {
      const raw = localStorage.getItem(GAMEPAD_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...this.cloneDefaults(), ...parsed };
      }
    } catch (_) {
      // ignore storage errors
    }
    return this.cloneDefaults();
  }

  cloneDefaults() {
    return JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
  }

  saveBindings() {
    try {
      localStorage.setItem(GAMEPAD_STORAGE_KEY, JSON.stringify(this.bindings));
    } catch (_) {
      // ignore
    }
  }

  resetBindings() {
    this.bindings = this.cloneDefaults();
    this.saveBindings();
  }

  setActionBinding(actionKey, bindingItem) {
    this.bindings[actionKey] = [bindingItem];
    this.saveBindings();
  }

  findAnyConnected() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        this.activeIndex = pads[i].index;
        this.connectedName = pads[i].id;
        return pads[i];
      }
    }
    return null;
  }

  getActiveGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (this.activeIndex !== null && pads[this.activeIndex] && pads[this.activeIndex].connected) {
      return pads[this.activeIndex];
    }
    // Check if any gamepad just woke up
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i].connected) {
        const wasDisconnected = this.activeIndex === null;
        this.activeIndex = pads[i].index;
        this.connectedName = pads[i].id;
        if (wasDisconnected) this.emitStatus();
        return pads[i];
      }
    }
    return null;
  }

  emitStatus() {
    if (typeof this.onStatusChange === 'function') {
      this.onStatusChange({
        connected: this.activeIndex !== null,
        name: this.connectedName
      });
    }
  }

  isBindingPressed(pad, item) {
    if (item.isUp && !this.upHardDropEnabled) return false;

    if (item.type === 'button') {
      const btn = pad.buttons[item.index];
      if (!btn) return false;
      return btn.pressed || btn.value > 0.5;
    }

    if (item.type === 'axis') {
      const val = pad.axes[item.index];
      if (val === undefined) return false;
      const threshold = item.threshold ?? this.deadzone;
      return item.dir < 0 ? val <= -threshold : val >= threshold;
    }

    if (item.type === 'pov') {
      if (pad.axes.length > 9) {
        const pov = decodePovHat(pad.axes[9]);
        return Boolean(pov[item.dir]);
      }
      return false;
    }

    return false;
  }

  startCapture(callback) {
    const pad = this.getActiveGamepad();
    this.captureCallback = callback;
    this.captureBaseline = pad
      ? {
          buttons: pad.buttons.map((b) => b.pressed || b.value > 0.5),
          axes: pad.axes.slice()
        }
      : { buttons: [], axes: [] };
  }

  cancelCapture() {
    this.captureCallback = null;
    this.captureBaseline = null;
  }

  poll() {
    const pad = this.getActiveGamepad();

    // Shift previous state
    this.previous = { ...this.current };

    if (!pad) {
      for (const { key } of ACTION_META) {
        this.current[key] = false;
      }
      if (typeof this.onLiveUpdate === 'function') {
        this.onLiveUpdate(null);
      }
      return;
    }

    // Handle remapping capture mode
    if (this.captureCallback) {
      const detected = this.detectNewInput(pad);
      if (detected) {
        const cb = this.captureCallback;
        this.captureCallback = null;
        this.captureBaseline = null;
        cb(detected);
      }
      this.emitLiveDebug(pad);
      // Suppress gameplay actions while remapping
      for (const { key } of ACTION_META) {
        this.current[key] = false;
      }
      return;
    }

    for (const { key } of ACTION_META) {
      const list = this.bindings[key] || [];
      this.current[key] = list.some((item) => this.isBindingPressed(pad, item));
    }

    this.emitLiveDebug(pad);
  }

  detectNewInput(pad) {
    // Check buttons (newly pressed)
    for (let i = 0; i < pad.buttons.length; i++) {
      const pressed = pad.buttons[i].pressed || pad.buttons[i].value > 0.5;
      const wasPressed = this.captureBaseline?.buttons[i] || false;
      if (pressed && !wasPressed) {
        return { type: 'button', index: i };
      }
      if (!pressed && wasPressed && this.captureBaseline) {
        this.captureBaseline.buttons[i] = false;
      }
    }

    // Check POV hat (axis 9)
    if (pad.axes.length > 9) {
      const pov = decodePovHat(pad.axes[9]);
      const prevPov = decodePovHat(this.captureBaseline?.axes[9]);
      for (const dir of ['up', 'down', 'left', 'right']) {
        if (pov[dir] && !prevPov[dir]) {
          return { type: 'pov', dir };
        }
      }
    }

    // Check standard axes (skip axis 9 which is POV hat)
    for (let i = 0; i < pad.axes.length; i++) {
      if (i === 9) continue;
      const val = pad.axes[i];
      const base = this.captureBaseline?.axes[i] ?? 0;
      if (Math.abs(val) > 0.72 && Math.abs(base) < 0.4) {
        return { type: 'axis', index: i, dir: val < 0 ? -1 : 1 };
      }
    }

    return null;
  }

  emitLiveDebug(pad) {
    if (typeof this.onLiveUpdate !== 'function') return;

    const pressedButtons = [];
    for (let i = 0; i < pad.buttons.length; i++) {
      if (pad.buttons[i].pressed || pad.buttons[i].value > 0.5) {
        pressedButtons.push(STANDARD_BUTTON_NAMES[i] || `B${i}`);
      }
    }

    const activeAxes = [];
    for (let i = 0; i < pad.axes.length; i++) {
      const v = pad.axes[i];
      if (i === 9) {
        const pov = decodePovHat(v);
        const dirs = Object.keys(pov).filter((d) => pov[d]);
        if (dirs.length) activeAxes.push(`POV:${dirs.join('+')}`);
      } else if (Math.abs(v) > 0.18) {
        activeAxes.push(`A${i}:${v.toFixed(2)}`);
      }
    }

    this.onLiveUpdate({
      name: pad.id,
      pressedButtons,
      activeAxes
    });
  }

  isDown(action) {
    return Boolean(this.current[action]);
  }

  justPressed(action) {
    return Boolean(this.current[action] && !this.previous[action]);
  }

  rumble(duration = 90, weak = 0.25, strong = 0.25) {
    if (!this.rumbleEnabled) return;
    const pad = this.getActiveGamepad();
    if (!pad) return;
    const actuator = pad.vibrationActuator;
    if (actuator && typeof actuator.playEffect === 'function') {
      actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration,
        weakMagnitude: weak,
        strongMagnitude: strong
      }).catch(() => {});
    }
  }
}

window.GamepadManager = GamepadManager;
window.GAMEPAD_ACTION_META = ACTION_META;
window.formatBindingList = formatBindingList;
