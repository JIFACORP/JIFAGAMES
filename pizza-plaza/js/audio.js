// Procedural Web Audio SFX — zero external files required!
(function () {
  class SoundFX {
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

    tone(freqStart, freqEnd, duration, type, volume, delay) {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (delay || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freqStart, t0);
      if (freqEnd && freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(volume || 0.12, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    }

    playPickup(stackHeight) {
      if (!this.canPlay("pickup", 55)) return;
      const base = 320 + Math.min(stackHeight || 0, 18) * 22;
      this.tone(base, base * 1.35, 0.085, "triangle", 0.11);
    }

    playDeposit(stackHeight) {
      if (!this.canPlay("deposit", 60)) return;
      const base = 270 + Math.min(stackHeight || 0, 12) * 18;
      this.tone(base, base * 0.72, 0.075, "sine", 0.09);
    }

    playBaked() {
      if (!this.canPlay("baked", 120)) return;
      this.tone(620, 880, 0.11, "triangle", 0.08);
      this.tone(930, 1240, 0.14, "sine", 0.06, 0.06);
    }

    playServe() {
      if (!this.canPlay("serve", 60)) return;
      this.tone(420, 690, 0.09, "sine", 0.09);
    }

    playCashCollect(combo) {
      if (!this.canPlay("cash", 42)) return;
      const step = Math.min(combo || 0, 14);
      const base = 660 * Math.pow(1.045, step);
      this.tone(base, base * 1.25, 0.1, "triangle", 0.095);
    }

    playCashDrop() {
      if (!this.canPlay("cashDrop", 90)) return;
      this.tone(900, 1300, 0.08, "sine", 0.05);
    }

    playSpend() {
      if (!this.canPlay("spend", 40)) return;
      this.tone(480, 360, 0.045, "square", 0.04);
    }

    playUpgrade() {
      if (!this.canPlay("upgrade", 200)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.01, 0.24, "triangle", 0.14, i * 0.075);
      });
    }

    playVip() {
      if (!this.canPlay("vip", 200)) return;
      const notes = [784, 988, 1175, 1568];
      notes.forEach((n, i) => {
        this.tone(n, n, 0.16, "sine", 0.12, i * 0.055);
      });
    }

    playHorn() {
      if (!this.canPlay("horn", 250)) return;
      this.tone(440, 460, 0.12, "sawtooth", 0.09, 0);
      this.tone(554, 580, 0.18, "sawtooth", 0.1, 0.14);
    }

    playBunnyHop() {
      if (!this.canPlay("hop", 180)) return;
      this.tone(520, 760, 0.06, "sine", 0.035);
    }

    playBranchUnlock() {
      if (!this.canPlay("branch", 400)) return;
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((n, i) => {
        this.tone(n, n * 1.01, 0.28, "triangle", 0.15, i * 0.08);
      });
    }

    playHeartLost() {
      if (!this.canPlay("heartLost", 300)) return;
      this.tone(330, 220, 0.18, "triangle", 0.11, 0);
      this.tone(240, 155, 0.24, "sine", 0.1, 0.12);
    }

    playBankrupt() {
      if (!this.canPlay("bankrupt", 500)) return;
      const notes = [392, 349.23, 311.13, 261.63];
      notes.forEach((n, i) => {
        this.tone(n, n * 0.94, 0.28, "triangle", 0.12, i * 0.13);
      });
    }
  }

  window.SoundFX = new SoundFX();
})();
