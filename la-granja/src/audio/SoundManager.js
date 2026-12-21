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
    this.bgmTrackIndex = 0;
    this.bgmLoopCount = 0;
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

  midiToFreq(midi) {
    if (!midi) return 0;
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  getChillTracks() {
    if (this.chillTracks) return this.chillTracks;

    // 4 pistas originales estilo 16-bit SNES / N64 chill (0 KB extra, sin copyright)
    this.chillTracks = [
      {
        // Pista 1: Piano eléctrico soñador + pad cálido (vibra N64 acuática/chill)
        id: 'muelle-estrellas',
        stepDur: 0.24,
        leadType: 'sine',
        arpType: 'triangle',
        echoLead: true,
        arp: [
          60, 64, 67, 71, 74, 71, 67, 64, 60, 64, 67, 71, 74, 72, 71, 67,
          57, 60, 64, 69, 72, 69, 64, 60, 57, 60, 64, 69, 72, 71, 69, 64,
          57, 64, 67, 71, 72, 71, 67, 64, 57, 64, 67, 71, 74, 72, 71, 67,
          55, 62, 64, 67, 71, 67, 64, 62, 55, 60, 62, 65, 67, 65, 62, 60,
        ],
        lead: {
          0: 79, 8: 76, 12: 74,
          16: 72, 22: 74, 24: 76, 30: 74,
          32: 76, 38: 79, 40: 76, 44: 72,
          48: 74, 56: 72, 60: 71,
        },
        bass: {
          0: 48, 8: 48, 16: 41, 24: 41,
          32: 45, 40: 45, 48: 43, 56: 43,
        },
        chords: {
          0: [60, 64, 67, 71],
          16: [53, 60, 64, 69],
          32: [57, 64, 67, 71],
          48: [55, 62, 64, 71],
        },
      },
      {
        // Pista 2: Brisa pastoral de granja (vibra Harvest Moon / Yoshi's Island)
        id: 'brisa-del-valle',
        stepDur: 0.22,
        leadType: 'triangle',
        arpType: 'sine',
        echoLead: false,
        arp: [
          65, 0, 69, 0, 72, 0, 69, 0, 64, 0, 67, 0, 72, 0, 67, 0,
          62, 0, 65, 0, 69, 0, 65, 0, 60, 0, 64, 0, 69, 0, 64, 0,
          58, 0, 62, 0, 65, 0, 62, 0, 65, 0, 69, 0, 72, 0, 69, 0,
          58, 0, 62, 0, 67, 0, 62, 0, 60, 0, 64, 0, 67, 0, 64, 0,
        ],
        lead: {
          0: 77, 3: 76, 4: 74, 6: 72,
          8: 79, 12: 76, 14: 72,
          16: 74, 19: 72, 20: 69, 24: 72, 28: 69,
          32: 70, 34: 72, 36: 74, 38: 77,
          40: 81, 43: 79, 44: 77, 46: 74,
          48: 79, 52: 77, 54: 74,
          56: 76, 59: 74, 60: 72,
        },
        bass: {
          0: 41, 8: 40, 16: 38, 24: 48,
          32: 46, 40: 45, 48: 43, 56: 48,
        },
        chords: {
          0: [65, 69, 72],
          8: [64, 67, 72],
          16: [62, 65, 69],
          24: [60, 64, 69],
          32: [58, 62, 65],
          40: [65, 69, 72],
          48: [58, 62, 67],
          56: [60, 64, 67],
        },
      },
      {
        // Pista 3: Bosque de luciérnagas (celesta suave + guitarra 16-bit)
        id: 'bosque-luciernagas',
        stepDur: 0.25,
        leadType: 'sine',
        arpType: 'triangle',
        echoLead: true,
        arp: [
          67, 71, 74, 71, 67, 71, 74, 0, 66, 69, 74, 69, 66, 69, 74, 0,
          64, 67, 71, 67, 64, 67, 71, 0, 62, 67, 71, 67, 62, 67, 71, 0,
          60, 64, 67, 72, 67, 64, 60, 0, 59, 64, 67, 71, 67, 64, 59, 0,
          57, 60, 64, 69, 64, 60, 57, 0, 62, 66, 69, 74, 69, 66, 62, 0,
        ],
        lead: {
          0: 79, 4: 83, 6: 81,
          8: 78, 12: 74, 14: 76,
          16: 79, 20: 76, 24: 74, 28: 71,
          32: 72, 34: 74, 36: 76, 38: 79,
          40: 79, 44: 76, 46: 74,
          48: 72, 52: 71, 54: 69,
          56: 74, 60: 78, 62: 79,
        },
        bass: {
          0: 43, 8: 42, 16: 40, 24: 38,
          32: 48, 40: 47, 48: 45, 56: 50,
        },
        chords: {
          0: [67, 71, 74],
          8: [66, 69, 74],
          16: [64, 67, 71],
          24: [62, 67, 71],
          32: [60, 64, 67],
          40: [59, 64, 67],
          48: [57, 60, 64],
          56: [62, 66, 69],
        },
      },
      {
        // Pista 4: Noche de estrellas (arrullo chiptune aterciopelado)
        id: 'noche-estrellas',
        stepDur: 0.26,
        leadType: 'sine',
        arpType: 'sine',
        echoLead: true,
        arp: [
          63, 0, 67, 70, 75, 0, 70, 67, 62, 0, 67, 70, 74, 0, 70, 67,
          60, 0, 63, 67, 72, 0, 67, 63, 58, 0, 63, 67, 70, 0, 67, 63,
          56, 0, 60, 63, 68, 0, 63, 60, 55, 0, 60, 63, 67, 0, 63, 60,
          53, 0, 56, 60, 65, 0, 60, 56, 58, 0, 62, 65, 70, 0, 65, 62,
        ],
        lead: {
          0: 79, 4: 75, 6: 77,
          8: 79, 12: 74,
          16: 72, 20: 75, 24: 79, 28: 77,
          32: 75, 36: 80, 40: 79, 44: 75,
          48: 77, 52: 75, 54: 72,
          56: 74, 60: 77, 62: 75,
        },
        bass: {
          0: 39, 8: 38, 16: 48, 24: 46,
          32: 44, 40: 43, 48: 41, 56: 46,
        },
        chords: {
          0: [63, 67, 70],
          8: [62, 67, 70],
          16: [60, 63, 67],
          24: [58, 63, 67],
          32: [56, 60, 63],
          40: [55, 60, 63],
          48: [53, 56, 60],
          56: [58, 62, 65],
        },
      },
    ];
    return this.chillTracks;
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
    this.bgmTrackIndex = 0;
    this.bgmLoopCount = 0;
    this.bgmNextTime = ctx.currentTime + 0.08;
    this.bgmTimer = window.setInterval(() => this.scheduleBgmTick(), 220);
    this.scheduleBgmTick();
  }

  getCurrentBgmTrackId() {
    const tracks = this.getChillTracks();
    return tracks[this.bgmTrackIndex % tracks.length].id;
  }

  nextBgmTrack() {
    const tracks = this.getChillTracks();
    this.bgmTrackIndex = (this.bgmTrackIndex + 1) % tracks.length;
    this.bgmLoopCount = 0;
    this.bgmStep = 0;
    if (this.ctx) {
      this.bgmNextTime = this.ctx.currentTime + 0.06;
    }
    this.playTone({ freq: 523.25, duration: 0.08, type: 'triangle', volume: 0.1 });
    this.playTone({ freq: 783.99, duration: 0.12, type: 'sine', volume: 0.11, delay: 0.06 });
    return tracks[this.bgmTrackIndex].id;
  }

  scheduleBgmNote(freq, startTime, duration, type = 'sine', volume = 0.08, attack = 0.045) {
    if (!this.ctx || !this.bgmFilter || !freq) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + Math.min(attack, duration * 0.28));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.bgmFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  scheduleBgmTick() {
    if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
    const tracks = this.getChillTracks();
    if (this.bgmNextTime < this.ctx.currentTime - 0.5) {
      this.bgmNextTime = this.ctx.currentTime + 0.05;
    }

    while (this.bgmNextTime < this.ctx.currentTime + 0.65) {
      const track = tracks[this.bgmTrackIndex % tracks.length];
      const stepDur = track.stepDur;
      const s = this.bgmStep % 64;
      const t = this.bgmNextTime;

      // Arpegio 16-bit (Rhodes / arpa / celesta suave)
      const arpMidi = track.arp[s];
      if (arpMidi) {
        const arpFreq = this.midiToFreq(arpMidi);
        const arpType = this.bgmSeason === 'summer' ? 'triangle' : track.arpType;
        this.scheduleBgmNote(arpFreq, t, stepDur * 1.45, arpType, 0.038, 0.02);
      }

      // Voz melódica principal cálida + eco suave estilo N64
      const leadMidi = track.lead[s];
      if (leadMidi) {
        const leadFreq = this.midiToFreq(leadMidi);
        const leadType = this.bgmSeason === 'summer' && track.id === 'brisa-del-valle' ? 'triangle' : track.leadType;
        this.scheduleBgmNote(leadFreq, t, stepDur * 4.2, leadType, 0.082, 0.055);
        if (track.echoLead) {
          this.scheduleBgmNote(leadFreq, t + stepDur * 0.75, stepDur * 2.6, 'sine', 0.026, 0.04);
        }
        // Destello sutil de campanita navideña en Navidad
        if (this.bgmSeason === 'christmas' && s % 8 === 0) {
          this.scheduleBgmNote(leadFreq * 2, t + 0.02, stepDur * 1.9, 'sine', 0.022, 0.015);
        }
      }

      // Bajo cálido de soporte
      const bassMidi = track.bass[s];
      if (bassMidi) {
        this.scheduleBgmNote(this.midiToFreq(bassMidi), t, stepDur * 7.2, 'sine', 0.088, 0.05);
      }

      // Pad de acordes suaves
      const chord = track.chords[s];
      if (chord) {
        chord.forEach((midi) => {
          this.scheduleBgmNote(this.midiToFreq(midi), t, stepDur * 7.5, 'sine', 0.02, 0.14);
        });
      }

      this.bgmStep += 1;
      if (this.bgmStep >= 64) {
        this.bgmStep = 0;
        this.bgmLoopCount += 1;
        // 2 vueltas por canción (~30s) y rota suavemente a la siguiente pista
        if (this.bgmLoopCount >= 2) {
          this.bgmLoopCount = 0;
          this.bgmTrackIndex = (this.bgmTrackIndex + 1) % tracks.length;
        }
      }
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

  playFrog() {
    this.playTone({ freq: 240, endFreq: 380, duration: 0.09, type: 'triangle', volume: 0.12, delay: 0 });
    this.playTone({ freq: 320, endFreq: 520, duration: 0.11, type: 'triangle', volume: 0.11, delay: 0.1 });
  }

  playBubble() {
    this.playTone({ freq: 340, endFreq: 680, duration: 0.1, type: 'sine', volume: 0.11, delay: 0 });
    this.playTone({ freq: 420, endFreq: 860, duration: 0.12, type: 'sine', volume: 0.11, delay: 0.11 });
    this.playTone({ freq: 523.25, endFreq: 1046.5, duration: 0.14, type: 'triangle', volume: 0.1, delay: 0.22 });
  }

  playBuy() {
    const notes = [659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.12, type: 'triangle', volume: 0.13, delay: idx * 0.06 });
    });
  }

  playPowerup() {
    const notes = [440, 554.37, 659.25, 880, 1174.66];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.11, type: 'sine', volume: 0.13, delay: idx * 0.045 });
    });
  }

  playTreasure() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1318.5];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.18, type: 'triangle', volume: 0.14, delay: idx * 0.08 });
    });
  }
}

export const soundManager = new SoundManager();
