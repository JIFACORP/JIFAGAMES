// js/audio.js - Sistema de Sonido y Voces (Web Audio API & Speech Synthesis)

class SoundController {
    constructor() {
        this.ctx = null;
        this.muted = false;
        this.engineOsc = null;
        this.engineHarmonic = null;
        this.engineFilter = null;
        this.engineGain = null;
        this.isEngineRunning = false;
        this.bgMusicPlaying = false;
        this.bgTimer = null;
        this.raceMusicPlaying = false;
        this.raceTimer = null;
        this.noiseBuffer = null;
        this.activeMusicMode = null; // 'menu' | 'race' | null
        this.speechEnabled = false; // Desactivado completamente a petición
    }

    init() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        if (!this.noiseBuffer && this.ctx) {
            const sr = this.ctx.sampleRate || 44100;
            const len = Math.floor(sr * 0.4);
            this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
            const data = this.noiseBuffer.getChannelData(0);
            for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        }
    }

    toggleMute() {
        this.muted = !this.muted;
        if (this.muted) {
            this.stopEngine();
            this.stopBgMusic();
            this.stopRaceMusic16Bit();
        } else {
            if (this.activeMusicMode === 'race') {
                this.startEngine();
                this.startRaceMusic16Bit();
            } else if (this.activeMusicMode === 'menu') {
                this.startBgMusic();
            }
        }
        return this.muted;
    }

    // Bocina divertida "¡Pip-pip!"
    playHorn() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        
        [0, 0.12].forEach((offset) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(420, now + offset);
            osc.frequency.setValueAtTime(440, now + offset + 0.05);

            gain.gain.setValueAtTime(0.3, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.01, now + offset + 0.09);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + offset);
            osc.stop(now + offset + 0.1);
        });
    }

    // Sonido al agarrar estrellas o globos
    playStar() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const freqs = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        
        freqs.forEach((f, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now + i * 0.04);

            gain.gain.setValueAtTime(0.2, now + i * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.25);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + i * 0.04);
            osc.stop(now + i * 0.04 + 0.25);
        });
    }

    // Sonido de salto "¡Boing!"
    playJump() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(650, now + 0.22);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    // Sonido al chocar charco de agua "¡Splash!"
    playSplash() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        
        // Ruido blanco filtrado para agua
        const bufferSize = this.ctx.sampleRate * 0.25;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }

        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1200, now);
        filter.frequency.exponentialRampToValueAtTime(300, now + 0.25);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        noise.start(now);
        noise.stop(now + 0.25);
    }

    // Sonido de frenada / patinada en aceite ("¡Screeech!")
    playSkid() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, now);
        osc.frequency.linearRampToValueAtTime(350, now + 0.35);

        gain.gain.setValueAtTime(0.25, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
    }

    // Sonido de flechas de velocidad turbo ("¡Fiuuuuuum!")
    playTurbo() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(1100, now + 0.45);

        gain.gain.setValueAtTime(0.35, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.45);
    }

    // Sonido gracioso cuando tropieza o se inclina ("¡Ups!")
    playOops() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(280, now);
        osc.frequency.exponentialRampToValueAtTime(115, now + 0.25);

        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.26);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
    }

    // Sonido de victoria / meta "¡Tatatachán!"
    playWin() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const notes = [
            { f: 523.25, d: 0.15 }, // C
            { f: 659.25, d: 0.15 }, // E
            { f: 783.99, d: 0.15 }, // G
            { f: 1046.50, d: 0.45 } // High C
        ];

        let timeOffset = 0;
        notes.forEach((note) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(note.f, now + timeOffset);

            gain.gain.setValueAtTime(0.4, now + timeOffset);
            gain.gain.exponentialRampToValueAtTime(0.01, now + timeOffset + note.d);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now + timeOffset);
            osc.stop(now + timeOffset + note.d);
            timeOffset += note.d * 0.9;
        });
    }

    // Sonido aerodinámico muy suave (brisa / rodaje sobre asfalto sin zumbido electrónico)
    startEngine() {
        if (this.muted || this.isEngineRunning) return;
        this.init();
        try {
            const now = this.ctx.currentTime;
            const sr = this.ctx.sampleRate || 44100;
            const len = Math.floor(sr * 2.0);
            const buffer = this.ctx.createBuffer(1, len, sr);
            const data = buffer.getChannelData(0);

            // Ruido rosa cálido (suena como aire y neumáticos, sin tono molesto)
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < len; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
                b6 = white * 0.115926;
            }
            // Crossfade en los extremos del bucle para transición 100% invisible
            const fade = Math.min(4096, Math.floor(len * 0.05));
            for (let i = 0; i < fade; i++) {
                const a = i / fade;
                data[i] = data[i] * a + data[len - fade + i] * (1 - a);
            }

            this.engineOsc = this.ctx.createBufferSource();
            this.engineOsc.buffer = buffer;
            this.engineOsc.loop = true;

            this.engineFilter = this.ctx.createBiquadFilter();
            this.engineFilter.type = 'lowpass';
            this.engineFilter.frequency.setValueAtTime(160, now);
            this.engineFilter.Q.setValueAtTime(0.7, now);

            this.engineGain = this.ctx.createGain();
            this.engineGain.gain.setValueAtTime(0.012, now);

            this.engineOsc.connect(this.engineFilter);
            this.engineFilter.connect(this.engineGain);
            this.engineGain.connect(this.ctx.destination);

            this.engineOsc.start(now);
            this.isEngineRunning = true;
        } catch (e) {
            console.warn("AudioContext engine error", e);
        }
    }

    updateEngine(speedRatio, isAccelerating) {
        if (!this.isEngineRunning || this.muted || !this.engineOsc) return;
        const now = this.ctx.currentTime;
        const clamped = Math.max(0, Math.min(1.35, speedRatio || 0));
        if (this.engineFilter) {
            const cutoff = 140 + clamped * 230 + (isAccelerating ? 40 : 0);
            this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.14);
        }
        const targetGain = isAccelerating ? (0.016 + clamped * 0.014) : 0.008;
        this.engineGain.gain.setTargetAtTime(targetGain, now, 0.14);
    }

    stopEngine() {
        if (!this.isEngineRunning) return;
        try {
            if (this.engineOsc) {
                this.engineOsc.stop();
                this.engineOsc.disconnect();
            }
            if (this.engineHarmonic) {
                this.engineHarmonic.stop();
                this.engineHarmonic.disconnect();
            }
            if (this.engineFilter) {
                this.engineFilter.disconnect();
            }
        } catch(e) {}
        this.engineOsc = null;
        this.engineHarmonic = null;
        this.engineFilter = null;
        this.isEngineRunning = false;
    }

    // Sonido corto y suave de cambio de marcha estilo Top Gear 2
    playGearShift() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(190, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.055);
        gain.gain.setValueAtTime(0.045, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.065);
    }

    // Sonido potente de Nitro estilo Top Gear 2
    playNitro() {
        if (this.muted) return;
        this.init();
        const now = this.ctx.currentTime;
        // Ráfaga filtrada + barrido synth ascendente
        if (this.noiseBuffer) {
            const src = this.ctx.createBufferSource();
            src.buffer = this.noiseBuffer;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(600, now);
            filter.frequency.exponentialRampToValueAtTime(2200, now + 0.35);
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.18, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            src.connect(filter);
            filter.connect(g);
            g.connect(this.ctx.destination);
            src.start(now);
            src.stop(now + 0.4);
        }
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.42);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, now);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.connect(lp);
        lp.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.46);
    }

    // Música de fondo infantil suave y alegre (Menú)
    startBgMusic() {
        this.activeMusicMode = 'menu';
        this.stopRaceMusic16Bit();
        if (this.muted || this.bgMusicPlaying) return;
        this.init();
        this.bgMusicPlaying = true;
        
        const melody = [
            261.63, 293.66, 329.63, 392.00, 329.63, 392.00,
            440.00, 392.00, 329.63, 261.63, 293.66, 261.63
        ];
        let step = 0;

        const playNote = () => {
            if (!this.bgMusicPlaying || this.muted) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(melody[step % melody.length], now);

            gain.gain.setValueAtTime(0.04, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.4);

            step++;
            this.bgTimer = setTimeout(playNote, 420);
        };
        playNote();
    }

    stopBgMusic() {
        this.bgMusicPlaying = false;
        if (this.bgTimer) clearTimeout(this.bgTimer);
    }

    // Banda sonora 16-bit SNES estilo "Lose My Mind" (F1 feat. Doja Cat) a 110 BPM en Em/G
    startRaceMusic16Bit() {
        this.activeMusicMode = 'race';
        this.stopBgMusic();
        if (this.muted || this.raceMusicPlaying) return;
        this.init();
        this.raceMusicPlaying = true;

        const stepSec = 60 / (110 * 4); // 16avos a 110 BPM (~0.136s)
        // Notas (Hz) en Mi menor / Sol mayor
        const N = {
            E2: 82.41, F2: 92.50, G2: 98.00, A2: 110.00, B2: 123.47,
            C2: 65.41, D2: 73.42, C3: 130.81, D3: 146.83, E3: 164.81, G3: 196.00,
            E4: 329.63, F4: 369.99, G4: 392.00, A4: 440.00, B4: 493.88,
            C5: 523.25, D5: 587.33, E5: 659.25, F5: 739.99, G5: 783.99, A5: 880.00
        };

        // Bajo 16-bit pulsante (64 pasos = 4 compases: Em | C | G | D)
        const bassSeq = [
            // Em (0..15)
            N.E2, 0, N.E2, N.E3, N.E2, 0, N.E3, N.E2, N.E2, 0, N.E2, N.E3, N.E2, 0, N.G2, N.B2,
            // C (16..31)
            N.C2, 0, N.C2, N.C3, N.C2, 0, N.C3, N.C2, N.C2, 0, N.C2, N.C3, N.C2, 0, N.E2, N.G2,
            // G (32..47)
            N.G2, 0, N.G2, N.G3, N.G2, 0, N.G3, N.G2, N.G2, 0, N.G2, N.G3, N.G2, 0, N.B2, N.D3,
            // D (48..63)
            N.D2, 0, N.D2, N.D3, N.D2, 0, N.D3, N.D2, N.D2, 0, N.A2, N.F2, N.D2, 0, N.F2, N.A2
        ];

        // Melodía synth nocturna + cadencia rítmica estilo "Lose My Mind"
        const leadSeq = [
            // Compás 1 (Em): gancho principal
            N.B4, 0, N.D5, 0, N.E5, 0, 0, N.G5, 0, N.F5, N.E5, 0, N.D5, 0, N.B4, 0,
            // Compás 2 (C): respuesta sincopada
            N.E5, N.E5, 0, N.D5, N.E5, 0, 0, N.G5, 0, 0, N.E5, N.D5, 0, N.B4, N.A4, 0,
            // Compás 3 (G): ascenso épico
            N.B4, 0, N.D5, 0, N.G5, 0, 0, N.F5, 0, N.D5, N.B4, 0, N.D5, 0, N.E5, 0,
            // Compás 4 (D): cierre con tensión
            N.F5, 0, N.E5, N.D5, 0, 0, N.B4, 0, N.A4, 0, N.G4, 0, N.F4, 0, N.A4, 0
        ];

        // Acordes suaves tipo pad SNES al inicio de cada compás
        const padChords = {
            0:  [N.E4, N.G4, N.B4],
            16: [N.C5 * 0.5, N.E4, N.G4],
            32: [N.G4, N.B4, N.D5],
            48: [N.D5 * 0.5, N.F4, N.A4]
        };

        let step = 0;
        let nextTime = this.ctx.currentTime + 0.05;

        const scheduleStep = (s, t) => {
            const idx = s % 64;

            // 1. Bajo 16-bit
            const bf = bassSeq[idx];
            if (bf) {
                const osc = this.ctx.createOscillator();
                const flt = this.ctx.createBiquadFilter();
                const g = this.ctx.createGain();
                osc.type = 'sawtooth';
                osc.frequency.setValueAtTime(bf, t);
                flt.type = 'lowpass';
                flt.frequency.setValueAtTime(520, t);
                g.gain.setValueAtTime(0.065, t);
                g.gain.exponentialRampToValueAtTime(0.002, t + stepSec * 0.92);
                osc.connect(flt);
                flt.connect(g);
                g.connect(this.ctx.destination);
                osc.start(t);
                osc.stop(t + stepSec * 0.95);
            }

            // 2. Melodía Lead 16-bit (onda cuadrada filtrada)
            const lf = leadSeq[idx];
            if (lf) {
                const osc = this.ctx.createOscillator();
                const flt = this.ctx.createBiquadFilter();
                const g = this.ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(lf, t);
                flt.type = 'lowpass';
                flt.frequency.setValueAtTime(2200, t);
                g.gain.setValueAtTime(0.036, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 1.45);
                osc.connect(flt);
                flt.connect(g);
                g.connect(this.ctx.destination);
                osc.start(t);
                osc.stop(t + stepSec * 1.5);
            }

            // 3. Pad armónico SNES al cambiar acorde
            if (padChords[idx]) {
                padChords[idx].forEach((cf) => {
                    const osc = this.ctx.createOscillator();
                    const g = this.ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(cf, t);
                    g.gain.setValueAtTime(0.015, t);
                    g.gain.exponentialRampToValueAtTime(0.001, t + stepSec * 15);
                    osc.connect(g);
                    g.connect(this.ctx.destination);
                    osc.start(t);
                    osc.stop(t + stepSec * 15.2);
                });
            }

            // 4. Batería 16-bit (Kick / Snare / Hi-hat)
            const beatStep = idx % 16;
            if (beatStep === 0 || beatStep === 6 || beatStep === 10) {
                // Kick firme
                const osc = this.ctx.createOscillator();
                const g = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(135, t);
                osc.frequency.exponentialRampToValueAtTime(44, t + 0.09);
                g.gain.setValueAtTime(0.11, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
                osc.connect(g);
                g.connect(this.ctx.destination);
                osc.start(t);
                osc.stop(t + 0.12);
            }
            if ((beatStep === 4 || beatStep === 12) && this.noiseBuffer) {
                // Caja / Snare 16-bit
                const src = this.ctx.createBufferSource();
                src.buffer = this.noiseBuffer;
                const flt = this.ctx.createBiquadFilter();
                flt.type = 'bandpass';
                flt.frequency.setValueAtTime(1850, t);
                const g = this.ctx.createGain();
                g.gain.setValueAtTime(0.048, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
                src.connect(flt);
                flt.connect(g);
                g.connect(this.ctx.destination);
                src.start(t);
                src.stop(t + 0.12);
            }
            if ((idx % 2 === 0) && this.noiseBuffer) {
                // Hi-hat en corcheas
                const src = this.ctx.createBufferSource();
                src.buffer = this.noiseBuffer;
                const flt = this.ctx.createBiquadFilter();
                flt.type = 'highpass';
                flt.frequency.setValueAtTime(6200, t);
                const g = this.ctx.createGain();
                g.gain.setValueAtTime(beatStep % 4 === 2 ? 0.022 : 0.012, t);
                g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
                src.connect(flt);
                flt.connect(g);
                g.connect(this.ctx.destination);
                src.start(t);
                src.stop(t + 0.05);
            }
        };

        const tick = () => {
            if (!this.raceMusicPlaying || this.muted) return;
            const now = this.ctx.currentTime;
            if (nextTime < now - 0.1) nextTime = now + 0.02;
            while (nextTime < now + 0.14) {
                scheduleStep(step, nextTime);
                nextTime += stepSec;
                step++;
            }
            this.raceTimer = setTimeout(tick, 45);
        };
        tick();
    }

    stopRaceMusic16Bit() {
        this.raceMusicPlaying = false;
        if (this.raceTimer) clearTimeout(this.raceTimer);
        this.raceTimer = null;
    }

    // Voces sintéticas desactivadas (solo efectos de sonido de juego)
    speak(phrase) {
        if ('speechSynthesis' in window) {
            try { window.speechSynthesis.cancel(); } catch (e) {}
        }
        return;
    }
}

window.soundController = new SoundController();
