// Mapa de audios personalizados opcionales en public/audio/
// Cambia `null` por './audio/tu_archivo.mp3' o llama a soundManager.useCustomAudio(key, url)
export const CUSTOM_AUDIO_MAP = {
  bgm: null,
  celebration: null,
  sleep: null,
  water: null,
  pickup: null,
  store: null,
  harvest: null,
  step: null,
  door: null,
  refill: null,
  catch: null,
  feed: null,
  escape: null,
};

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.customBuffers = new Map();
    this.customMap = { ...CUSTOM_AUDIO_MAP };
    this.lastStepAt = 0;
    this.bgmGain = null;
    this.bgmFilter = null;
    this.bgmTimer = null;
    this.bgmRunning = false;
    this.bgmStep = 0;
    this.bgmNextTime = 0;
    this.bgmSeason = 'normal';
    this.bgmDucked = false;
    this.bgmCustomSource = null;
  }

  ensureContext() {
    if (this.muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(season = this.bgmSeason) {
    if (season) this.bgmSeason = season;
    const ctx = this.ensureContext();
    this.preloadCustomAudio(this.customMap);
    if (ctx && !this.bgmRunning && !this.muted) {
      this.startBgm(this.bgmSeason);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx && this.bgmGain) {
      const target = this.muted ? 0 : this.bgmDucked ? 0.04 : 0.24;
      this.bgmGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
    if (!this.muted) {
      this.ensureContext();
      if (!this.bgmRunning) {
        this.startBgm(this.bgmSeason);
      }
    }
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  setBgmSeason(season) {
    this.bgmSeason = season || 'normal';
  }

  setBgmDucked(ducked) {
    this.bgmDucked = Boolean(ducked);
    if (this.ctx && this.bgmGain && !this.muted) {
      this.bgmGain.gain.setTargetAtTime(this.bgmDucked ? 0.04 : 0.24, this.ctx.currentTime, 0.25);
    }
  }

  ensureBgmBus() {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (!this.bgmGain) {
      this.bgmFilter = ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.setValueAtTime(1950, ctx.currentTime);
      this.bgmFilter.Q.setValueAtTime(0.6, ctx.currentTime);

      this.bgmGain = ctx.createGain();
      this.bgmGain.gain.setValueAtTime(this.muted ? 0 : this.bgmDucked ? 0.04 : 0.24, ctx.currentTime);

      this.bgmFilter.connect(this.bgmGain);
      this.bgmGain.connect(ctx.destination);
    }
    return ctx;
  }

  startBgm(season = this.bgmSeason) {
    if (season) this.bgmSeason = season;
    if (this.bgmRunning) return;
    const ctx = this.ensureBgmBus();
    if (!ctx) return;

    this.bgmRunning = true;
    const customBuf = this.customBuffers.get('bgm');
    if (customBuf) {
      const src = ctx.createBufferSource();
      src.buffer = customBuf;
      src.loop = true;
      src.connect(this.bgmGain);
      src.start(0);
      this.bgmCustomSource = src;
      return;
    }

    this.bgmStep = 0;
    this.bgmNextTime = ctx.currentTime + 0.08;
    this.bgmTimer = window.setInterval(() => this.scheduleBgmTick(), 240);
    this.scheduleBgmTick();
  }

  scheduleBgmNote(freq, startTime, duration, type = 'sine', volume = 0.08) {
    if (!this.ctx || !this.bgmFilter || !freq) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(0.045, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  scheduleBgmTick() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const stepDur = 0.41; // ~73 BPM, tempo relajado estilo SNES pastoral
    if (this.bgmNextTime < this.ctx.currentTime - 0.5) {
      this.bgmNextTime = this.ctx.currentTime + 0.05;
    }

    // Progresión cálida de 32 pasos en Fa mayor / Re menor (Harvest Moon / Yoshi's Island vibe)
    const melody = [
      523.25, 0, 659.25, 587.33, 523.25, 0, 440.0, 0,
      493.88, 0, 587.33, 523.25, 440.0, 0, 392.0, 0,
      349.23, 0, 440.0, 523.25, 587.33, 0, 523.25, 440.0,
      392.0, 0, 440.0, 523.25, 392.0, 0, 0, 0,
    ];
    const bass = [
      174.61, 0, 0, 0, 164.81, 0, 0, 0,
      146.83, 0, 0, 0, 130.81, 0, 0, 0,
      116.54, 0, 0, 0, 130.81, 0, 0, 0,
      174.61, 0, 0, 0, 130.81, 0, 0, 0,
    ];
    const chords = {
      0: [349.23, 440.0, 523.25],
      4: [329.63, 392.0, 523.25],
      8: [293.66, 349.23, 440.0],
      12: [261.63, 329.63, 392.0],
      16: [233.08, 293.66, 349.23],
      20: [261.63, 329.63, 392.0],
      24: [349.23, 440.0, 523.25],
      28: [261.63, 329.63, 392.0],
    };

    while (this.bgmNextTime < this.ctx.currentTime + 0.65) {
      const s = this.bgmStep % 32;
      const t = this.bgmNextTime;

      const melFreq = melody[s];
      if (melFreq) {
        // Voz principal tipo flauta/ocarina SNES cálida
        const leadType = this.bgmSeason === 'summer' ? 'triangle' : 'sine';
        this.scheduleBgmNote(melFreq, t, stepDur * 1.65, leadType, 0.085);
        // Toque sutil de campanita navideña en Navidad
        if (this.bgmSeason === 'christmas' && s % 4 === 0) {
          this.scheduleBgmNote(melFreq * 2, t + 0.02, stepDur * 1.1, 'sine', 0.028);
        }
      }

      const bassFreq = bass[s];
      if (bassFreq) {
        this.scheduleBgmNote(bassFreq, t, stepDur * 3.4, 'sine', 0.09);
      }

      const chord = chords[s];
      if (chord) {
        chord.forEach((f) => {
          this.scheduleBgmNote(f, t, stepDur * 3.6, 'triangle', 0.032);
        });
      }

      this.bgmStep = (this.bgmStep + 1) % 32;
      this.bgmNextTime += stepDur;
    }
  }

  async useCustomAudio(key, url) {
    this.customMap[key] = url;
    if (!url) {
      this.customBuffers.delete(key);
      return false;
    }
    return this.loadCustomBuffer(key, url);
  }

  async preloadCustomAudio(map = this.customMap) {
    const entries = Object.entries(map || {});
    for (const [key, url] of entries) {
      if (url && !this.customBuffers.has(key)) {
        this.loadCustomBuffer(key, url).catch(() => {});
      }
    }
  }

  async loadCustomBuffer(key, url) {
    const ctx = this.ensureContext();
    if (!ctx || !url) return false;
    try {
      const response = await fetch(url);
      if (!response.ok) return false;
      const arrayBuffer = await response.arrayBuffer();
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      this.customBuffers.set(key, decoded);
      return true;
    } catch {
      return false;
    }
  }

  playCustomIfAvailable(key, volume = 0.65) {
    if (this.muted) return true;
    const buffer = this.customBuffers.get(key);
    const ctx = this.ensureContext();
    if (!buffer || !ctx) return false;

    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = buffer;
    gain.gain.value = volume;
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
    return true;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.14, type = 'sine', volume = 0.14, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq !== null && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
    }

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + Math.min(0.02, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playStep() {
    if (this.muted) return;
    const now = performance.now();
    if (now - this.lastStepAt < 250) return;
    this.lastStepAt = now;

    if (this.playCustomIfAvailable('step', 0.25)) return;

    const pitch = 155 + Math.random() * 28;
    this.playTone({
      freq: pitch,
      endFreq: 95,
      duration: 0.065,
      type: 'triangle',
      volume: 0.055,
    });
  }

  playWater() {
    if (this.playCustomIfAvailable('water', 0.6)) return;

    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;

    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1900, ctx.currentTime + 0.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.playTone({ freq: 523.25, endFreq: 659.25, duration: 0.11, type: 'sine', volume: 0.12, delay: 0.02 });
    this.playTone({ freq: 659.25, endFreq: 783.99, duration: 0.11, type: 'sine', volume: 0.12, delay: 0.1 });
    this.playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.16, type: 'sine', volume: 0.13, delay: 0.18 });
  }

  playRefill() {
    if (this.playCustomIfAvailable('refill', 0.65)) return;
    // Chapoteo alegre ascendente al llenar la regadera en el pozo
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, idx) => {
      this.playTone({
        freq: f,
        endFreq: f * 1.08,
        duration: 0.11,
        type: 'sine',
        volume: 0.13,
        delay: idx * 0.055,
      });
    });
  }

  playDoor() {
    if (this.playCustomIfAvailable('door', 0.6)) return;
    this.playTone({ freq: 240, endFreq: 160, duration: 0.09, type: 'triangle', volume: 0.14, delay: 0 });
    this.playTone({ freq: 340, endFreq: 420, duration: 0.1, type: 'sine', volume: 0.11, delay: 0.07 });
  }

  playPickup() {
    if (this.playCustomIfAvailable('pickup', 0.6)) return;
    this.playTone({ freq: 440, endFreq: 587.33, duration: 0.09, type: 'triangle', volume: 0.13, delay: 0 });
    this.playTone({ freq: 659.25, endFreq: 880, duration: 0.12, type: 'sine', volume: 0.14, delay: 0.06 });
  }

  playStore() {
    if (this.playCustomIfAvailable('store', 0.65)) return;
    this.playTone({ freq: 392, endFreq: 392, duration: 0.09, type: 'triangle', volume: 0.14, delay: 0 });
    this.playTone({ freq: 523.25, endFreq: 523.25, duration: 0.1, type: 'triangle', volume: 0.14, delay: 0.08 });
    this.playTone({ freq: 659.25, endFreq: 783.99, duration: 0.18, type: 'sine', volume: 0.15, delay: 0.16 });
  }

  playHarvest() {
    if (this.playCustomIfAvailable('harvest', 0.65)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({
        freq: n,
        duration: 0.14,
        type: 'sine',
        volume: 0.14,
        delay: idx * 0.065,
      });
    });
  }

  playShake() {
    this.playTone({ freq: 310, endFreq: 210, duration: 0.09, type: 'triangle', volume: 0.12, delay: 0 });
    this.playTone({ freq: 520, endFreq: 740, duration: 0.12, type: 'sine', volume: 0.13, delay: 0.09 });
  }

  playAnimal(type = 'hen') {
    if (type === 'hen') {
      // Dos pío-cloc tiernos
      this.playTone({ freq: 780, endFreq: 980, duration: 0.09, type: 'triangle', volume: 0.12, delay: 0 });
      this.playTone({ freq: 860, endFreq: 1120, duration: 0.11, type: 'triangle', volume: 0.12, delay: 0.11 });
    } else if (type === 'sheep') {
      // Beee cálido y amistoso
      this.playTone({ freq: 295, endFreq: 265, duration: 0.15, type: 'triangle', volume: 0.12, delay: 0 });
      this.playTone({ freq: 280, endFreq: 250, duration: 0.19, type: 'triangle', volume: 0.11, delay: 0.14 });
    } else {
      // Conejito tierno
      this.playTone({ freq: 620, endFreq: 860, duration: 0.09, type: 'sine', volume: 0.11, delay: 0 });
      this.playTone({ freq: 760, endFreq: 1020, duration: 0.1, type: 'sine', volume: 0.11, delay: 0.09 });
    }
  }

  playCatch() {
    if (this.playCustomIfAvailable('catch', 0.7)) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.playTone({
        freq: f,
        duration: 0.11,
        type: 'triangle',
        volume: 0.13,
        delay: idx * 0.05,
      });
    });
  }

  playFeed() {
    if (this.playCustomIfAvailable('feed', 0.65)) return;
    // Ñam-ñam + nota alegre
    this.playTone({ freq: 280, endFreq: 200, duration: 0.07, type: 'triangle', volume: 0.13, delay: 0 });
    this.playTone({ freq: 310, endFreq: 220, duration: 0.07, type: 'triangle', volume: 0.13, delay: 0.1 });
    this.playTone({ freq: 659.25, endFreq: 987.77, duration: 0.18, type: 'sine', volume: 0.14, delay: 0.21 });
  }

  playEscape() {
    if (this.playCustomIfAvailable('escape', 0.65)) return;
    // Sonido gracioso de salto al escaparse
    this.playTone({ freq: 680, endFreq: 310, duration: 0.15, type: 'sine', volume: 0.13, delay: 0 });
    this.playTone({ freq: 360, endFreq: 540, duration: 0.14, type: 'triangle', volume: 0.11, delay: 0.14 });
  }

  playSparkle() {
    this.playTone({ freq: 987.77, endFreq: 1318.5, duration: 0.12, type: 'sine', volume: 0.11, delay: 0 });
    this.playTone({ freq: 1318.5, endFreq: 1567.98, duration: 0.16, type: 'sine', volume: 0.1, delay: 0.08 });
  }

  playCelebration() {
    if (this.playCustomIfAvailable('celebration', 0.75)) return;
    const melody = [
      { f: 523.25, d: 0.14, t: 0.0 },
      { f: 659.25, d: 0.14, t: 0.13 },
      { f: 783.99, d: 0.14, t: 0.26 },
      { f: 1046.5, d: 0.22, t: 0.39 },
      { f: 783.99, d: 0.14, t: 0.6 },
      { f: 1046.5, d: 0.42, t: 0.74 },
    ];
    melody.forEach((m) => {
      this.playTone({ freq: m.f, duration: m.d, type: 'triangle', volume: 0.15, delay: m.t });
      this.playTone({ freq: m.f * 2, duration: m.d * 0.85, type: 'sine', volume: 0.055, delay: m.t });
    });
  }

  playSleep() {
    if (this.playCustomIfAvailable('sleep', 0.7)) return;
    // Canción de cuna extendida (~4.6 segundos) suave y relajante
    const lullaby = [
      { f: 523.25, d: 0.42, t: 0.0 },
      { f: 440.0, d: 0.42, t: 0.38 },
      { f: 392.0, d: 0.48, t: 0.76 },
      { f: 329.63, d: 0.56, t: 1.24 },
      { f: 392.0, d: 0.42, t: 1.84 },
      { f: 440.0, d: 0.42, t: 2.24 },
      { f: 523.25, d: 0.54, t: 2.66 },
      { f: 440.0, d: 0.44, t: 3.24 },
      { f: 392.0, d: 0.48, t: 3.68 },
      { f: 523.25, d: 0.75, t: 4.18 },
    ];
    lullaby.forEach((n) => {
      this.playTone({ freq: n.f, duration: n.d, type: 'sine', volume: 0.1, delay: n.t });
    });
  }

  playZombieYawn() {
    // Bostezo tierno y chistoso (sin dar miedo)
    this.playTone({ freq: 240, endFreq: 310, duration: 0.18, type: 'sine', volume: 0.09, delay: 0 });
    this.playTone({ freq: 310, endFreq: 165, duration: 0.34, type: 'triangle', volume: 0.09, delay: 0.16 });
  }

  playLaunch() {
    // Disparo suave de sandía "plop-fiuu"
    this.playTone({ freq: 290, endFreq: 640, duration: 0.11, type: 'triangle', volume: 0.11, delay: 0 });
  }

  playSplat() {
    // Chapoteo jugoso de sandía
    this.playTone({ freq: 420, endFreq: 140, duration: 0.1, type: 'triangle', volume: 0.12, delay: 0 });
    this.playTone({ freq: 580, endFreq: 320, duration: 0.08, type: 'sine', volume: 0.09, delay: 0.04 });
  }

  playZombieLaugh() {
    // Risita alegre "¡ja-ja-ja!" cuando el zombie se va a casa
    [523.25, 659.25, 783.99, 987.77].forEach((f, idx) => {
      this.playTone({ freq: f, endFreq: f * 1.12, duration: 0.09, type: 'sine', volume: 0.11, delay: idx * 0.07 });
    });
  }

  playNightLose() {
    // Melodía cómica suave para reintentar
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, endFreq: f * 0.94, duration: 0.22, type: 'triangle', volume: 0.12, delay: idx * 0.18 });
    });
  }

  playGateUnlock() {
    // Campanitas mágicas al abrir una zona nueva
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.18, type: 'sine', volume: 0.13, delay: idx * 0.075 });
    });
  }

  playFishSplash() {
    this.playTone({ freq: 420, endFreq: 780, duration: 0.12, type: 'sine', volume: 0.12, delay: 0 });
    this.playTone({ freq: 620, endFreq: 980, duration: 0.15, type: 'triangle', volume: 0.12, delay: 0.09 });
  }

  playSwordSwing() {
    // "¡Shwing!" ligero y amigable al blandir la espada
    this.playTone({ freq: 620, endFreq: 1240, duration: 0.09, type: 'triangle', volume: 0.12, delay: 0 });
    this.playTone({ freq: 480, endFreq: 260, duration: 0.11, type: 'sine', volume: 0.1, delay: 0.04 });
  }
}

export const soundManager = new SoundManager();
