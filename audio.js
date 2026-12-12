/* Tetris Arcade Audio Engine — Classic Korobeiniki Theme A (Multi-Track Synth) + Earth-Shaking Line Clear SFX */

const TETRIS_MUSIC_KEY = 'tetris_usb_music_on_v1';
const TETRIS_SFX_KEY = 'tetris_usb_sfx_on_v1';

function midiToFreq(m) {
  return 440 * Math.pow(2, (m - 69) / 12);
}

// Classic Tetris Theme A (Korobeiniki — Russian Folk Melody, E minor / A minor cadence)
// Format: [midiNote (0 = rest), durationInEighthNotes]
const THEME_A_MELODY = [
  // Section A (Bars 1-8)
  [76, 2], [71, 1], [72, 1], [74, 2], [72, 1], [71, 1],
  [69, 2], [69, 1], [72, 1], [76, 2], [74, 1], [72, 1],
  [71, 3], [72, 1], [74, 2], [76, 2],
  [72, 2], [69, 2], [69, 4],
  [0, 1],  [74, 2], [77, 1], [81, 2], [79, 1], [77, 1],
  [76, 3], [72, 1], [76, 2], [74, 1], [72, 1],
  [71, 2], [71, 1], [72, 1], [74, 2], [76, 2],
  [72, 2], [69, 2], [69, 4],
  // Section A repeat (Bars 9-16)
  [76, 2], [71, 1], [72, 1], [74, 2], [72, 1], [71, 1],
  [69, 2], [69, 1], [72, 1], [76, 2], [74, 1], [72, 1],
  [71, 3], [72, 1], [74, 2], [76, 2],
  [72, 2], [69, 2], [69, 4],
  [0, 1],  [74, 2], [77, 1], [81, 2], [79, 1], [77, 1],
  [76, 3], [72, 1], [76, 2], [74, 1], [72, 1],
  [71, 2], [71, 1], [72, 1], [74, 2], [76, 2],
  [72, 2], [69, 2], [69, 4],
  // Section B (Bars 17-24)
  [76, 4], [72, 4],
  [74, 4], [71, 4],
  [72, 4], [69, 4],
  [68, 4], [71, 2], [0, 2],
  [76, 4], [72, 4],
  [74, 4], [71, 4],
  [72, 2], [76, 2], [81, 4],
  [80, 6], [0, 2]
];

// Counter-harmony line (same total 192 eighth-note steps)
const THEME_A_HARMONY = [
  // Section A
  [71, 2], [68, 1], [69, 1], [71, 2], [69, 1], [68, 1],
  [64, 2], [64, 1], [69, 1], [72, 2], [71, 1], [69, 1],
  [68, 3], [69, 1], [71, 2], [71, 2],
  [69, 2], [64, 2], [64, 4],
  [0, 1],  [69, 2], [74, 1], [77, 2], [76, 1], [74, 1],
  [72, 3], [67, 1], [72, 2], [71, 1], [69, 1],
  [68, 2], [68, 1], [69, 1], [71, 2], [71, 2],
  [69, 2], [64, 2], [64, 4],
  // Section A repeat
  [71, 2], [68, 1], [69, 1], [71, 2], [69, 1], [68, 1],
  [64, 2], [64, 1], [69, 1], [72, 2], [71, 1], [69, 1],
  [68, 3], [69, 1], [71, 2], [71, 2],
  [69, 2], [64, 2], [64, 4],
  [0, 1],  [69, 2], [74, 1], [77, 2], [76, 1], [74, 1],
  [72, 3], [67, 1], [72, 2], [71, 1], [69, 1],
  [68, 2], [68, 1], [69, 1], [71, 2], [71, 2],
  [69, 2], [64, 2], [64, 4],
  // Section B
  [72, 4], [69, 4],
  [71, 4], [68, 4],
  [69, 4], [64, 4],
  [64, 4], [68, 2], [0, 2],
  [72, 4], [69, 4],
  [71, 4], [68, 4],
  [69, 2], [72, 2], [76, 4],
  [76, 6], [0, 2]
];

// Driving octave chiptune bassline (24 bars x 8 eighth-notes = 192 steps)
const BAR_BASS = [
  // Section A (8 bars)
  [40, 52, 40, 52, 40, 52, 40, 52],
  [45, 57, 45, 57, 45, 57, 45, 57],
  [44, 56, 40, 52, 44, 56, 40, 52],
  [45, 57, 45, 57, 45, 47, 48, 50],
  [50, 62, 50, 62, 50, 62, 50, 62],
  [48, 60, 48, 60, 48, 60, 48, 60],
  [47, 59, 40, 52, 44, 56, 40, 52],
  [45, 52, 45, 52, 45, 52, 45, 0],
  // Section A repeat (8 bars)
  [40, 52, 40, 52, 40, 52, 40, 52],
  [45, 57, 45, 57, 45, 57, 45, 57],
  [44, 56, 40, 52, 44, 56, 40, 52],
  [45, 57, 45, 57, 45, 47, 48, 50],
  [50, 62, 50, 62, 50, 62, 50, 62],
  [48, 60, 48, 60, 48, 60, 48, 60],
  [47, 59, 40, 52, 44, 56, 40, 52],
  [45, 52, 45, 52, 45, 52, 45, 0],
  // Section B (8 bars)
  [45, 52, 45, 52, 45, 52, 45, 52],
  [40, 47, 40, 47, 40, 47, 40, 47],
  [45, 52, 45, 52, 45, 52, 45, 52],
  [40, 44, 47, 52, 47, 44, 40, 0],
  [45, 52, 45, 52, 45, 52, 45, 52],
  [40, 47, 40, 47, 40, 47, 40, 47],
  [45, 52, 45, 52, 45, 52, 45, 52],
  [40, 44, 47, 52, 56, 52, 47, 44]
];

// Expand [note, len] into a 192-step event map
function expandTrack(events) {
  const map = new Map();
  let cursor = 0;
  for (const [midi, len] of events) {
    if (midi > 0) map.set(cursor, { midi, len });
    cursor += len;
  }
  return { map, totalSteps: cursor };
}

const MELODY_TRACK = expandTrack(THEME_A_MELODY);
const HARMONY_TRACK = expandTrack(THEME_A_HARMONY);
const TOTAL_STEPS = MELODY_TRACK.totalSteps; // 192 eighth notes

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.musicFilter = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.musicEnabled = localStorage.getItem(TETRIS_MUSIC_KEY) !== '0';
    this.sfxEnabled = localStorage.getItem(TETRIS_SFX_KEY) !== '0';

    // BGM Sequencer State
    this.bgmActive = false;
    this.bgmPaused = false;
    this.level = 1;
    this.timerId = null;
    this.nextStepTime = 0;
    this.stepIdx = 0;

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.stopScheduler();
        if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
      } else {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        if (this.bgmActive && !this.bgmPaused && this.musicEnabled) {
          this.startScheduler();
        }
      }
    });
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      // Warm lowpass bus for BGM so classic chiptune sounds rich and never piercing
      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 3400;

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.28 : 0;
      this.musicFilter.connect(this.musicGain);
      this.musicGain.connect(this.ctx.destination);

      // High-impact SFX bus
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 1.0 : 0;
      this.sfxGain.connect(this.ctx.destination);

      // 0.6s white noise buffer for explosive line-clear blasts & retro drums
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    try { localStorage.setItem(TETRIS_MUSIC_KEY, this.musicEnabled ? '1' : '0'); } catch (_) {}
    const ctx = this.ensureContext();
    if (ctx && this.musicGain) {
      const now = ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.28 : 0, now, 0.04);
    }
    if (this.musicEnabled && this.bgmActive && !this.bgmPaused) {
      this.startScheduler();
    } else {
      this.stopScheduler();
    }
    return this.musicEnabled;
  }

  toggleSfx() {
    this.sfxEnabled = !this.sfxEnabled;
    try { localStorage.setItem(TETRIS_SFX_KEY, this.sfxEnabled ? '1' : '0'); } catch (_) {}
    const ctx = this.ensureContext();
    if (ctx && this.sfxGain) {
      this.sfxGain.gain.setValueAtTime(this.sfxEnabled ? 1.0 : 0, ctx.currentTime);
    }
    if (this.sfxEnabled) this.rotate();
    return this.sfxEnabled;
  }

  // Backward-compatible alias
  toggle() {
    return this.toggleSfx();
  }

  setLevel(lvl) {
    this.level = Math.max(1, lvl);
  }

  getCurrentBpm() {
    // Starts at iconic 140 BPM and ramps up to 196 BPM at Level 30!
    if (this.level <= 20) {
      return 140 + (this.level - 1) * 2.0; // Lv 1: 140 -> Lv 20: 178 BPM
    }
    return Math.min(196, 178 + (this.level - 20) * 1.8); // Lv 21-30: 180 -> 196 BPM
  }

  startBgm(resetPosition = true) {
    this.ensureContext();
    this.bgmActive = true;
    this.bgmPaused = false;
    if (resetPosition) this.stepIdx = 0;
    if (this.musicEnabled) {
      this.stopScheduler();
      this.startScheduler();
    }
  }

  pauseBgm() {
    this.bgmPaused = true;
    this.stopScheduler();
  }

  resumeBgm() {
    if (!this.bgmActive) return;
    this.bgmPaused = false;
    if (this.musicEnabled) {
      this.ensureContext();
      this.startScheduler();
    }
  }

  stopBgm() {
    this.bgmActive = false;
    this.bgmPaused = false;
    this.stopScheduler();
  }

  startScheduler() {
    if (this.timerId || !this.ctx || !this.musicEnabled) return;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    this.nextStepTime = this.ctx.currentTime + 0.05;
    this.timerId = setInterval(() => this.schedulerTick(), 30);
  }

  stopScheduler() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  schedulerTick() {
    if (!this.ctx || !this.musicEnabled || !this.bgmActive || this.bgmPaused) return;
    const stepSec = 60 / this.getCurrentBpm() / 2; // eighth-note duration
    while (this.nextStepTime < this.ctx.currentTime + 0.15) {
      this.scheduleStep(this.stepIdx, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIdx = (this.stepIdx + 1) % TOTAL_STEPS;
    }
  }

  playMusicOsc(freq, t, dur, type, vol, attack = 0.008) {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(vol, t + attack);
    gain.gain.setValueAtTime(vol * 0.82, Math.max(t + attack, t + dur * 0.65));
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(t);
    osc.stop(t + dur + 0.025);
  }

  scheduleStep(step, t, stepSec) {
    // 1. Lead Melody (classic crisp square wave)
    const mel = MELODY_TRACK.map.get(step);
    if (mel) {
      const dur = Math.max(0.08, mel.len * stepSec * 0.9);
      this.playMusicOsc(midiToFreq(mel.midi), t, dur, 'square', 0.19, 0.006);
    }

    // 2. Counter-Harmony (soft pulse/triangle blend)
    const harm = HARMONY_TRACK.map.get(step);
    if (harm) {
      const dur = Math.max(0.08, harm.len * stepSec * 0.85);
      this.playMusicOsc(midiToFreq(harm.midi), t, dur, 'triangle', 0.14, 0.01);
    }

    // 3. Driving Octave Bass
    const barIdx = Math.floor(step / 8);
    const subIdx = step % 8;
    const bassMidi = BAR_BASS[barIdx]?.[subIdx] || 0;
    if (bassMidi > 0) {
      this.playMusicOsc(midiToFreq(bassMidi), t, stepSec * 0.82, 'triangle', 0.24, 0.006);
    }

    // 4. Light Retro Percussion (kick on 0 & 4, crisp hat on odd eighths)
    if (subIdx === 0 || subIdx === 4) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g);
      g.connect(this.musicFilter);
      osc.start(t);
      osc.stop(t + 0.11);
    } else if (subIdx % 2 === 1 && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.045, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.musicFilter);
      src.start(t);
      src.stop(t + 0.04);
    }
  }

  /* ==================== High-Impact Arcade SFX ==================== */

  tone({ freq = 440, freqEnd = null, type = 'square', duration = 0.08, volume = 0.08, delay = 0 }) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.007);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  noiseBlast({ startFreq = 2400, endFreq = 220, duration = 0.25, volume = 0.28, delay = 0 }) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;

    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(startFreq, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, endFreq), now + duration);
    filter.Q.value = 1.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    src.start(now);
    src.stop(now + duration + 0.03);
  }

  move() {
    this.tone({ freq: 220, freqEnd: 265, type: 'triangle', duration: 0.04, volume: 0.08 });
  }

  rotate() {
    this.tone({ freq: 410, freqEnd: 610, type: 'square', duration: 0.055, volume: 0.065 });
  }

  softDrop() {
    this.tone({ freq: 155, freqEnd: 120, type: 'triangle', duration: 0.035, volume: 0.055 });
  }

  hardDrop() {
    // Heavy punchy slam!
    this.tone({ freq: 175, freqEnd: 42, type: 'sine', duration: 0.14, volume: 0.34 });
    this.tone({ freq: 210, freqEnd: 62, type: 'sawtooth', duration: 0.11, volume: 0.14 });
    this.noiseBlast({ startFreq: 1400, endFreq: 200, duration: 0.09, volume: 0.16 });
  }

  lock() {
    this.tone({ freq: 140, freqEnd: 88, type: 'triangle', duration: 0.065, volume: 0.11 });
  }

  hold() {
    this.tone({ freq: 340, freqEnd: 490, type: 'sine', duration: 0.085, volume: 0.1 });
  }

  lineClear(lines) {
    // 1. EARTH-SHAKING Sub-Bass Boom scaled by line count
    const isTetris = lines >= 4;
    const subDur = isTetris ? 0.46 : 0.24 + lines * 0.05;
    const subVol = isTetris ? 0.58 : 0.34 + lines * 0.06;
    this.tone({ freq: isTetris ? 150 : 125, freqEnd: 30, type: 'sine', duration: subDur, volume: subVol });
    this.tone({ freq: isTetris ? 190 : 160, freqEnd: 42, type: 'sawtooth', duration: subDur * 0.72, volume: isTetris ? 0.22 : 0.13 });

    // 2. Explosive Shatter Shockwave (filtered noise sweep)
    this.noiseBlast({
      startFreq: isTetris ? 4200 : 2400 + lines * 400,
      endFreq: 160,
      duration: isTetris ? 0.42 : 0.22 + lines * 0.04,
      volume: isTetris ? 0.38 : 0.22 + lines * 0.04
    });

    // 3. Dramatic Power Chord / TETRIS Victory Fanfare!
    if (isTetris) {
      // Second thunder punch + soaring brassy arcade fanfare!
      this.tone({ freq: 135, freqEnd: 32, type: 'sine', duration: 0.36, volume: 0.44, delay: 0.1 });
      const fanfare = [523.25, 659.25, 783.99, 1046.5, 1318.51];
      fanfare.forEach((n, i) => {
        this.tone({ freq: n, type: 'sawtooth', duration: 0.22, volume: 0.13, delay: i * 0.055 });
        this.tone({ freq: n * 0.5, type: 'square', duration: 0.2, volume: 0.09, delay: i * 0.055 });
      });
    } else if (lines === 3) {
      // Triple thunder chord
      [440, 554.37, 659.25, 880].forEach((n, i) => {
        this.tone({ freq: n, type: 'sawtooth', duration: 0.18, volume: 0.11, delay: i * 0.045 });
      });
    } else if (lines === 2) {
      // Double punchy power chord
      this.tone({ freq: 440, freqEnd: 587.33, type: 'sawtooth', duration: 0.16, volume: 0.11 });
      this.tone({ freq: 659.25, freqEnd: 880, type: 'square', duration: 0.18, volume: 0.09, delay: 0.045 });
    } else {
      // Single crisp punch + metallic shatter chime
      this.tone({ freq: 392, freqEnd: 587.33, type: 'sawtooth', duration: 0.14, volume: 0.1 });
      this.tone({ freq: 783.99, type: 'triangle', duration: 0.16, volume: 0.09, delay: 0.04 });
    }
  }

  levelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone({ freq: n, type: 'triangle', duration: 0.15, volume: 0.11, delay: i * 0.065 });
    });
  }

  gameOver() {
    this.stopBgm();
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.tone({ freq: n, type: 'sawtooth', duration: 0.24, volume: 0.11, delay: i * 0.13 });
    });
  }
}

window.SoundEngine = SoundEngine;
