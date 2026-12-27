// Procedural Web Audio SFX for Joaquín vs Zombies 3D — zero external files!
(function () {
  class ZombieAudio {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.lastPlay = {};
    }

    unlock() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    canPlay(key, minGapMs) {
      if (this.muted || !this.ctx || this.ctx.state !== "running") return false;
      const now = performance.now();
      const prev = this.lastPlay[key] || 0;
      if (now - prev < minGapMs) return false;
      this.lastPlay[key] = now;
      return true;
    }

    tone(f0, f1, dur, type, vol, delay) {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "triangle";
      osc.frequency.setValueAtTime(f0, t0);
      if (f1 && f1 !== f0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    playShoot() {
      if (!this.canPlay("shoot", 75)) return;
      this.tone(720, 260, 0.065, "triangle", 0.055);
    }

    playTurretShoot() {
      if (!this.canPlay("turret", 110)) return;
      this.tone(540, 210, 0.055, "square", 0.035);
    }

    playSawHit() {
      if (!this.canPlay("saw", 120)) return;
      this.tone(920, 620, 0.05, "sawtooth", 0.03);
    }

    playGrenade() {
      if (!this.canPlay("grenade", 180)) return;
      this.tone(180, 48, 0.24, "sawtooth", 0.12);
      this.tone(120, 42, 0.28, "triangle", 0.1, 0.03);
    }

    playCoin(combo) {
      if (!this.canPlay("coin", 40)) return;
      const step = Math.min(combo || 0, 12);
      const base = 740 * Math.pow(1.04, step);
      this.tone(base, base * 1.3, 0.075, "sine", 0.065);
    }

    playBuild() {
      if (!this.canPlay("build", 200)) return;
      [440, 554, 659, 880].forEach((n, i) => {
        this.tone(n, n * 1.01, 0.18, "triangle", 0.11, i * 0.065);
      });
    }

    playRescue() {
      if (!this.canPlay("rescue", 300)) return;
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
        this.tone(n, n * 1.01, 0.24, "triangle", 0.12, i * 0.07);
      });
    }

    playLevelUp() {
      if (!this.canPlay("lvl", 250)) return;
      [587.33, 739.99, 880, 1174.66].forEach((n, i) => {
        this.tone(n, n, 0.22, "sine", 0.11, i * 0.065);
      });
    }

    playBoss() {
      if (!this.canPlay("boss", 500)) return;
      this.tone(150, 72, 0.42, "sawtooth", 0.12, 0);
      this.tone(110, 58, 0.45, "triangle", 0.12, 0.18);
    }

    playHurt() {
      if (!this.canPlay("hurt", 240)) return;
      this.tone(240, 120, 0.14, "sawtooth", 0.085);
    }

    playGameOver() {
      if (!this.canPlay("over", 500)) return;
      [392, 349.23, 311.13, 261.63].forEach((n, i) => {
        this.tone(n, n * 0.94, 0.28, "triangle", 0.11, i * 0.12);
      });
    }
  }

  window.ZombieAudio = new ZombieAudio();
})();
