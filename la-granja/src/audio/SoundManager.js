// Mapa de audios personalizados opcionales en public/audio/
// Cambia `null` por './audio/tu_archivo.mp3' o llama a soundManager.useCustomAudio(key, url)
export const CUSTOM_AUDIO_MAP = {
  celebration: null,
  sleep: null,
  water: null,
  pickup: null,
  store: null,
  harvest: null,
  step: null,
};

class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.customBuffers = new Map();
    this.customMap = { ...CUSTOM_AUDIO_MAP };
    this.lastStepAt = 0;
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

  unlock() {
    this.ensureContext();
    this.preloadCustomAudio(this.customMap);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  isMuted() {
    return this.muted;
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
        // Carga en segundo plano sin romper si falta el archivo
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

    // Gotitas alegres + brisa suave de agua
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

    // Tres notas burbujeantes ascendentes
    this.playTone({ freq: 523.25, endFreq: 659.25, duration: 0.11, type: 'sine', volume: 0.12, delay: 0.02 });
    this.playTone({ freq: 659.25, endFreq: 783.99, duration: 0.11, type: 'sine', volume: 0.12, delay: 0.1 });
    this.playTone({ freq: 783.99, endFreq: 1046.5, duration: 0.16, type: 'sine', volume: 0.13, delay: 0.18 });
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
    // Canción de cuna suave y cálida (arpegio tranquilo descendente-ascendente)
    const lullaby = [
      { f: 523.25, d: 0.32, t: 0.0 },
      { f: 440.0, d: 0.32, t: 0.28 },
      { f: 392.0, d: 0.36, t: 0.56 },
      { f: 329.63, d: 0.44, t: 0.88 },
      { f: 392.0, d: 0.32, t: 1.32 },
      { f: 523.25, d: 0.55, t: 1.62 },
    ];
    lullaby.forEach((n) => {
      this.playTone({ freq: n.f, duration: n.d, type: 'sine', volume: 0.11, delay: n.t });
    });
  }
}

export const soundManager = new SoundManager();
