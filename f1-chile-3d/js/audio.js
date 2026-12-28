// f1-chile-3d/js/audio.js - Sintetizador procedural Web Audio F1 Nocturno (motor V6 turbo, lluvia, nitro, drift)
(function () {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineSub = null;
  let engineGain = null;
  let engineFilter = null;
  let rainGain = null;

  function ensureCtx() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function startEngineAndRain() {
    const c = ensureCtx();
    if (!c || engineOsc) return;

    // Motor F1 V6 Turbo híbrido (diente de sierra + sub armónico + filtro resonante)
    engineOsc = c.createOscillator();
    engineSub = c.createOscillator();
    engineFilter = c.createBiquadFilter();
    engineGain = c.createGain();

    engineOsc.type = "sawtooth";
    engineSub.type = "triangle";
    engineOsc.frequency.value = 68;
    engineSub.frequency.value = 136;

    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineFilter.Q.value = 3.2;

    engineGain.gain.value = 0.0001;

    engineOsc.connect(engineFilter);
    engineSub.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(c.destination);

    engineOsc.start();
    engineSub.start();

    // Lluvia nocturna suave (ruido blanco filtrado)
    const bufSize = c.sampleRate * 2;
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.35;
    }
    const rainSrc = c.createBufferSource();
    rainSrc.buffer = buf;
    rainSrc.loop = true;

    const rainFilter = c.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.7;

    rainGain = c.createGain();
    rainGain.gain.value = muted ? 0.0001 : 0.025;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(c.destination);
    rainSrc.start();
  }

  function updateEngine(speedKmh, maxSpeed, isNitro, isPaused, weather) {
    if (!ctx || !engineOsc || !engineGain) return;
    const now = ctx.currentTime;
    if (muted || isPaused) {
      engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
      if (rainGain) rainGain.gain.setTargetAtTime(0.0001, now, 0.1);
      return;
    }
    if (rainGain) {
      const ambVol = weather === "dry" ? 0.0001
        : weather === "storm" ? 0.032
        : weather === "rain" ? 0.022
        : 0.008; // brisa suave en nieve/hielo
      rainGain.gain.setTargetAtTime(ambVol, now, 0.15);
    }

    const norm = Math.max(0, Math.min(1.25, speedKmh / Math.max(1, maxSpeed)));
    // Simular cambios de marcha en el tono del motor
    const gear = Math.min(8, Math.max(1, Math.floor(norm * 7.2) + 1));
    const gearFrac = (norm * 7.2) % 1;
    const baseFreq = 62 + gear * 16 + gearFrac * 62 + (isNitro ? 42 : 0);

    engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
    engineSub.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.05);
    engineFilter.frequency.setTargetAtTime(340 + norm * 1650 + (isNitro ? 900 : 0), now, 0.06);
    engineGain.gain.setTargetAtTime(0.032 + norm * 0.048, now, 0.06);
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol || 0.12, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  window.F1Audio = {
    unlock() {
      startEngineAndRain();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    updateEngine,
    playBeep(isGo) {
      tone(isGo ? 880 : 440, isGo ? 0.35 : 0.16, "square", isGo ? 0.14 : 0.1, isGo ? 1175 : null);
    },
    playNitro() {
      tone(220, 0.45, "sawtooth", 0.14, 780);
      tone(520, 0.38, "triangle", 0.1, 1240);
    },
    playMiniTurbo() {
      tone(420, 0.28, "triangle", 0.12, 920);
    },
    playBump() {
      tone(130, 0.18, "sawtooth", 0.16, 48);
    },
    playLap() {
      tone(523, 0.14, "triangle", 0.12);
      setTimeout(() => tone(659, 0.14, "triangle", 0.12), 110);
      setTimeout(() => tone(784, 0.24, "triangle", 0.14), 220);
    },
    playFinish() {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, 0.26, "triangle", 0.14), i * 110);
      });
    }
  };
})();
