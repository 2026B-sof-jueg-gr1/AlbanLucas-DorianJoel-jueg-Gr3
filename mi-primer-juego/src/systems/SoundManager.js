import { AUDIO_MANIFEST, versionedAssetUrl } from '../config/constants.js';

/**
 * SoundManager — Hybrid External Audio + 16-Bit Web Audio Procedural Fallback
 *
 * - Automatically loads any real `.wav` / `.mp3` / `.ogg` placed in `assets/audio/sfx/` or `assets/audio/bgm/`.
 * - If an external audio file is not yet placed on disk, seamlessly synthesizes crisp 16-bit
 *   chiptune SFX & ambient BGM via Web Audio API without throwing console errors or blocking boot.
 */
class SoundManager {
  constructor() {
    this.muted = false;
    this.ctx = null;
    this.phaserScene = null;
    this.availableExternal = { bgm: {}, sfx: {} };
    this.loadedKeys = new Set();
    this.currentBgmKey = null;
    this.currentPhaserBgm = null;
    this.bgmTimer = null;
    this.bgmStep = 0;

    try {
      const saved = localStorage.getItem('aeterna_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // Ignore storage restrictions
    }
  }

  /**
   * Probes `/assets/audio/manifest-probe.json` (served dynamically by Vite in dev
   * and generated into `dist/` on build) so Phaser only loads files that actually exist,
   * avoiding 404 console spam when folders are empty.
   */
  async discoverExternalAudio() {
    try {
      const res = await fetch(versionedAssetUrl('./assets/audio/manifest-probe.json'), { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data === 'object') {
          this.availableExternal = {
            bgm: data.bgm || {},
            sfx: data.sfx || {},
          };
        }
      }
    } catch {
      // Safe fallback to procedural Web Audio synthesis
      this.availableExternal = { bgm: {}, sfx: {} };
    }
  }

  /**
   * Enqueues any discovered external audio files into Phaser's Loader during BootScene.preload().
   */
  queuePhaserLoads(scene) {
    this.phaserScene = scene;

    // Prevent any corrupt or missing file from halting Phaser boot
    scene.load.on('loaderror', (fileObj) => {
      if (fileObj && fileObj.key) {
        this.loadedKeys.delete(fileObj.key);
      }
    });

    scene.load.on('filecomplete-audio', (key) => {
      this.loadedKeys.add(key);
    });

    for (const key of Object.keys(AUDIO_MANIFEST.bgm)) {
      const url = this.availableExternal.bgm[key];
      if (url) {
        scene.load.audio(`bgm_${key}`, versionedAssetUrl(url));
      }
    }

    for (const key of Object.keys(AUDIO_MANIFEST.sfx)) {
      if (key === 'parry_success') continue; // Preloaded directly from ./assets/audio/sfx/parry_vellocino_aeterna.wav
      const url = this.availableExternal.sfx[key];
      if (url) {
        scene.load.audio(`sfx_${key}`, versionedAssetUrl(url));
      }
    }
  }

  bindScene(scene) {
    this.phaserScene = scene;
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isMuted() {
    return this.muted;
  }

  setMuted(value) {
    this.muted = Boolean(value);
    try {
      localStorage.setItem('aeterna_muted', String(this.muted));
    } catch {
      // Ignore
    }

    if (this.phaserScene && this.phaserScene.sound) {
      this.phaserScene.sound.mute = this.muted;
    }

    if (this.muted) {
      this.stopProceduralBgm();
      if (this.currentPhaserBgm && this.currentPhaserBgm.isPlaying) {
        this.currentPhaserBgm.pause();
      }
    } else if (this.currentBgmKey) {
      if (this.currentPhaserBgm && this.currentPhaserBgm.isPaused) {
        this.currentPhaserBgm.resume();
      } else if (!this.currentPhaserBgm) {
        this.startProceduralBgm(this.currentBgmKey);
      }
    }
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  /**
   * Plays an SFX key. Uses external file if loaded in Phaser cache; otherwise synthesizes 16-bit Web Audio SFX.
   */
  playSFX(key, config = {}) {
    if (this.muted) return;

    const phaserKey = `sfx_${key}`;
    if (
      this.phaserScene &&
      this.phaserScene.cache &&
      this.phaserScene.cache.audio &&
      this.phaserScene.cache.audio.exists(phaserKey)
    ) {
      try {
        this.phaserScene.sound.play(phaserKey, {
          volume: config.volume ?? 0.75,
          rate: config.rate ?? 1.0,
        });
        return;
      } catch {
        // Fallback to procedural if playback fails
      }
    }

    this.playProceduralSFX(key);
  }

  /**
   * Plays a BGM track (`menu_theme`, `prologue_theme`, `level1_tayos`).
   */
  playBGM(key) {
    if (this.currentBgmKey === key) {
      if (!this.muted && !this.currentPhaserBgm && !this.bgmTimer) {
        this.startProceduralBgm(key);
      }
      return;
    }

    this.stopBGM();
    this.currentBgmKey = key;
    if (this.muted) return;

    const phaserKey = `bgm_${key}`;
    if (
      this.phaserScene &&
      this.phaserScene.cache &&
      this.phaserScene.cache.audio &&
      this.phaserScene.cache.audio.exists(phaserKey)
    ) {
      try {
        this.currentPhaserBgm = this.phaserScene.sound.add(phaserKey, {
          loop: true,
          volume: 0.48,
        });
        this.currentPhaserBgm.play();
        return;
      } catch {
        this.currentPhaserBgm = null;
      }
    }

    this.startProceduralBgm(key);
  }

  stopBGM() {
    this.currentBgmKey = null;
    this.stopProceduralBgm();
    if (this.currentPhaserBgm) {
      try {
        this.currentPhaserBgm.stop();
        this.currentPhaserBgm.destroy();
      } catch {
        // Ignore
      }
      this.currentPhaserBgm = null;
    }
  }

  stopProceduralBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  startProceduralBgm(key) {
    this.stopProceduralBgm();
    const patterns = {
      menu_theme: {
        stepMs: 280,
        bass: [110, 110, 130.81, 130.81, 98, 98, 82.41, 98],
        arp: [220, 261.63, 329.63, 440, 261.63, 329.63, 392, 329.63, 196, 246.94, 293.66, 392, 164.81, 207.65, 246.94, 329.63],
        gain: 0.045,
      },
      prologue_theme: {
        stepMs: 320,
        bass: [73.42, 73.42, 87.31, 87.31, 65.41, 65.41, 69.3, 82.41],
        arp: [293.66, 349.23, 440, 349.23, 261.63, 349.23, 440, 523.25, 261.63, 329.63, 392, 329.63, 277.18, 329.63, 440, 329.63],
        gain: 0.042,
      },
      level1_tayos: {
        stepMs: 185,
        bass: [146.83, 146.83, 174.61, 146.83, 130.81, 130.81, 110, 130.81],
        arp: [293.66, 440, 349.23, 587.33, 523.25, 440, 392, 349.23, 261.63, 392, 329.63, 523.25, 440, 392, 329.63, 293.66],
        gain: 0.042,
      },
    };

    const p = patterns[key] || patterns.level1_tayos;
    this.bgmStep = 0;

    this.bgmTimer = setInterval(() => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const arpNote = p.arp[this.bgmStep % p.arp.length];
      const bassNote = p.bass[Math.floor(this.bgmStep / 2) % p.bass.length];

      // Pluck arpeggio (filtered triangle/square SNES harp feel)
      this.tone(ctx, {
        type: 'triangle',
        freqStart: arpNote,
        freqEnd: arpNote,
        duration: (p.stepMs / 1000) * 0.82,
        gain: p.gain,
        startTime: now,
      });

      // Bass pulse every 2 steps
      if (this.bgmStep % 2 === 0) {
        this.tone(ctx, {
          type: 'sawtooth',
          freqStart: bassNote,
          freqEnd: bassNote * 0.995,
          duration: (p.stepMs / 1000) * 1.6,
          gain: p.gain * 0.65,
          filterFreq: 380,
          startTime: now,
        });
      }

      this.bgmStep++;
    }, p.stepMs);
  }

  tone(ctx, { type = 'square', freqStart = 440, freqEnd = 440, duration = 0.12, gain = 0.12, startTime = ctx.currentTime, filterFreq = null }) {
    try {
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
      }

      amp.gain.setValueAtTime(0.0001, startTime);
      amp.gain.linearRampToValueAtTime(gain, startTime + Math.min(0.012, duration * 0.2));
      amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      if (filterFreq) {
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(filterFreq, startTime);
        osc.connect(filter);
        filter.connect(amp);
      } else {
        osc.connect(amp);
      }

      amp.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.01);
    } catch {
      // Never throw on Web Audio edge cases
    }
  }

  noise(ctx, { duration = 0.1, gain = 0.1, bandFreq = 1200, startTime = ctx.currentTime }) {
    try {
      const sampleRate = ctx.sampleRate;
      const length = Math.max(1, Math.floor(sampleRate * duration));
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(bandFreq, startTime);
      filter.Q.setValueAtTime(1.4, startTime);

      const amp = ctx.createGain();
      amp.gain.setValueAtTime(gain, startTime);
      amp.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      src.connect(filter);
      filter.connect(amp);
      amp.connect(ctx.destination);
      src.start(startTime);
      src.stop(startTime + duration + 0.01);
    } catch {
      // Ignore
    }
  }

  playProceduralSFX(key) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (key) {
      case 'jump':
        this.tone(ctx, { type: 'square', freqStart: 185, freqEnd: 470, duration: 0.13, gain: 0.11, filterFreq: 1800, startTime: now });
        break;

      case 'wall_run':
        this.noise(ctx, { duration: 0.12, gain: 0.09, bandFreq: 950, startTime: now });
        this.tone(ctx, { type: 'triangle', freqStart: 240, freqEnd: 350, duration: 0.11, gain: 0.09, startTime: now });
        break;

      case 'wall_jump':
        this.noise(ctx, { duration: 0.06, gain: 0.1, bandFreq: 1400, startTime: now });
        this.tone(ctx, { type: 'square', freqStart: 280, freqEnd: 640, duration: 0.14, gain: 0.12, filterFreq: 2400, startTime: now + 0.02 });
        break;

      case 'spear_attack':
        // Metallic slash + chain clink
        this.noise(ctx, { duration: 0.11, gain: 0.14, bandFreq: 2400, startTime: now });
        this.tone(ctx, { type: 'sawtooth', freqStart: 520, freqEnd: 170, duration: 0.11, gain: 0.1, filterFreq: 2200, startTime: now });
        this.tone(ctx, { type: 'square', freqStart: 1350, freqEnd: 980, duration: 0.045, gain: 0.06, startTime: now + 0.045 });
        break;

      case 'parry_activate':
        // Raising the Golden Fleece shield
        this.tone(ctx, { type: 'triangle', freqStart: 360, freqEnd: 580, duration: 0.09, gain: 0.11, startTime: now });
        this.tone(ctx, { type: 'sine', freqStart: 720, freqEnd: 920, duration: 0.08, gain: 0.07, startTime: now + 0.02 });
        break;

      case 'parry_success':
        // Heavy GoW II Golden Fleece clang: sub impact + bright metallic solar bell
        this.tone(ctx, { type: 'sine', freqStart: 150, freqEnd: 46, duration: 0.24, gain: 0.24, startTime: now });
        this.tone(ctx, { type: 'square', freqStart: 880, freqEnd: 1320, duration: 0.22, gain: 0.14, filterFreq: 3800, startTime: now });
        this.tone(ctx, { type: 'triangle', freqStart: 1760, freqEnd: 1720, duration: 0.34, gain: 0.12, startTime: now + 0.01 });
        this.noise(ctx, { duration: 0.12, gain: 0.16, bandFreq: 3200, startTime: now });
        break;

      case 'parry_counter':
        // Expanding solar shockwave & return orb
        this.tone(ctx, { type: 'sawtooth', freqStart: 330, freqEnd: 990, duration: 0.24, gain: 0.12, filterFreq: 3000, startTime: now + 0.05 });
        this.tone(ctx, { type: 'sine', freqStart: 660, freqEnd: 1320, duration: 0.26, gain: 0.11, startTime: now + 0.07 });
        break;

      case 'hurt':
        this.noise(ctx, { duration: 0.16, gain: 0.16, bandFreq: 600, startTime: now });
        this.tone(ctx, { type: 'sawtooth', freqStart: 240, freqEnd: 85, duration: 0.22, gain: 0.16, filterFreq: 900, startTime: now });
        break;

      case 'enemy_hit':
        this.noise(ctx, { duration: 0.09, gain: 0.14, bandFreq: 1100, startTime: now });
        this.tone(ctx, { type: 'square', freqStart: 220, freqEnd: 95, duration: 0.12, gain: 0.13, filterFreq: 1300, startTime: now });
        break;

      case 'collect_coin':
        this.tone(ctx, { type: 'square', freqStart: 987.77, freqEnd: 987.77, duration: 0.065, gain: 0.09, filterFreq: 3400, startTime: now });
        this.tone(ctx, { type: 'square', freqStart: 1318.51, freqEnd: 1318.51, duration: 0.13, gain: 0.1, filterFreq: 3600, startTime: now + 0.06 });
        break;

      case 'collect_relic':
        [523.25, 659.25, 783.99, 1046.5].forEach((n, idx) => {
          this.tone(ctx, {
            type: 'triangle',
            freqStart: n,
            freqEnd: n * 1.01,
            duration: 0.16,
            gain: 0.13,
            startTime: now + idx * 0.075,
          });
        });
        break;

      case 'checkpoint':
        [440, 554.37, 659.25, 880].forEach((n, idx) => {
          this.tone(ctx, {
            type: 'sine',
            freqStart: n,
            freqEnd: n,
            duration: 0.24,
            gain: 0.12,
            startTime: now + idx * 0.06,
          });
        });
        break;

      case 'prologue_impact':
        this.noise(ctx, { duration: 0.55, gain: 0.22, bandFreq: 420, startTime: now });
        this.tone(ctx, { type: 'sawtooth', freqStart: 120, freqEnd: 34, duration: 0.6, gain: 0.22, filterFreq: 480, startTime: now });
        this.tone(ctx, { type: 'triangle', freqStart: 660, freqEnd: 220, duration: 0.4, gain: 0.1, startTime: now + 0.04 });
        break;

      case 'ui_click':
      default:
        this.tone(ctx, { type: 'square', freqStart: 620, freqEnd: 840, duration: 0.05, gain: 0.08, filterFreq: 2400, startTime: now });
        break;
    }
  }
}

export const soundManager = new SoundManager();
export default soundManager;
