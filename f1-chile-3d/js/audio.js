// f1-chile-3d/js/audio.js - Sintetizador procedural Web Audio Motor F1 3.0L V10 (~19.200 RPM)
// Modela las dos bancadas de 5 cilindros (orden principal 5° = RPM/12 hasta ~1.600 Hz + armónicos de trompetas de admisión),
// caja secuencial de 7 marchas con corte neumático de encendido (upshift cut) y golpe de gas al rebajar (downshift blip).
(function () {
  let ctx = null;
  let muted = false;

  // Nodos del motor V10
  let bankOscA = null;
  let bankOscB = null;
  let subOsc = null;
  let subGain = null;
  let intakeGain = null;
  let intakeFilter = null;
  let formant1 = null;
  let formant2 = null;
  let engineFilter = null;
  let engineGain = null;
  let rainGain = null;

  // Estado dinámico de transmisión secuencial F1 V10 (7 marchas)
  const GEAR_TOPS = [0.18, 0.32, 0.46, 0.60, 0.74, 0.88, 1.02];
  let currentRpm = 5200;
  let lastGear = 0;
  let shiftCutTimer = 0;
  let downshiftBlipTimer = 0;
  let lastUpdateTime = 0;
  let overrunPopCooldown = 0;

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

  // Onda periódica con el espectro armónico real de un V10 a 72°/90° (dominante en n=2 -> orden 5 de encendido = RPM/12)
  function createV10PeriodicWave(c) {
    const imag = new Float32Array([
      0.0,   // DC
      0.40,  // n=1: orden 2.5 de media bancada (rugido característico V10)
      1.00,  // n=2: orden 5 principal del V10 (aullido agudo ~1.600 Hz a 19.200 RPM)
      0.34,  // n=3: orden 7.5 (textura metálica)
      0.52,  // n=4: orden 10 (armónico brillante de trompetas ~3.200 Hz)
      0.18,  // n=5
      0.24,  // n=6: resonancia aguda de escape
      0.11,  // n=7
      0.08,  // n=8
      0.04,  // n=9
      0.03   // n=10
    ]);
    const real = new Float32Array(imag.length);
    for (let i = 1; i < imag.length; i++) {
      // Ligero desfase entre armónicos para timbre orgánico de escape múltiple 5-en-1
      real[i] = imag[i] * ((i % 2 === 0) ? 0.18 : -0.14);
    }
    return c.createPeriodicWave(real, imag, { disableNormalization: false });
  }

  // Saturador suave tipo tubo/escape caliente
  function createExhaustWaveShaper(c) {
    const shaper = c.createWaveShaper();
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * 1.65);
    }
    shaper.curve = curve;
    shaper.oversample = "2x";
    return shaper;
  }

  function startEngineAndRain() {
    const c = ensureCtx();
    if (!c || bankOscA) return;

    const v10Wave = createV10PeriodicWave(c);

    // Dos bancadas de 5 cilindros con leve desafinación natural entre múltiples izquierdo y derecho
    bankOscA = c.createOscillator();
    bankOscB = c.createOscillator();
    bankOscA.setPeriodicWave(v10Wave);
    bankOscB.setPeriodicWave(v10Wave);
    bankOscA.frequency.value = 216;
    bankOscB.frequency.value = 217;

    const bankGainA = c.createGain();
    const bankGainB = c.createGain();
    bankGainA.gain.value = 0.52;
    bankGainB.gain.value = 0.48;

    // Sub-orden del cigüeñal para darle cuerpo al V10 sin perder el grito agudo
    subOsc = c.createOscillator();
    subOsc.type = "triangle";
    subOsc.frequency.value = 108;
    subGain = c.createGain();
    subGain.gain.value = 0.24;

    // Ruido compartido de 2 segundos (para admisión airbox V10 + ambiente climático)
    const bufSize = c.sampleRate * 2;
    const noiseBuf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.38;
    }

    // Soplido agudo de las 10 trompetas de admisión (airbox shriek a altas RPM)
    const intakeSrc = c.createBufferSource();
    intakeSrc.buffer = noiseBuf;
    intakeSrc.loop = true;
    intakeFilter = c.createBiquadFilter();
    intakeFilter.type = "bandpass";
    intakeFilter.frequency.value = 1900;
    intakeFilter.Q.value = 2.6;
    intakeGain = c.createGain();
    intakeGain.gain.value = 0.01;
    intakeSrc.connect(intakeFilter);
    intakeFilter.connect(intakeGain);

    // Formantes acústicos de los escapes de titanio F1 V10 + saturación suave
    formant1 = c.createBiquadFilter();
    formant1.type = "peaking";
    formant1.frequency.value = 1180;
    formant1.Q.value = 1.5;
    formant1.gain.value = 4.2;

    formant2 = c.createBiquadFilter();
    formant2.type = "peaking";
    formant2.frequency.value = 2480;
    formant2.Q.value = 2.1;
    formant2.gain.value = 5.0;

    const shaper = createExhaustWaveShaper(c);

    engineFilter = c.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 1600;
    engineFilter.Q.value = 1.35;

    engineGain = c.createGain();
    engineGain.gain.value = 0.0001;

    // Conectar cadena V10
    bankOscA.connect(bankGainA);
    bankOscB.connect(bankGainB);
    subOsc.connect(subGain);

    bankGainA.connect(formant1);
    bankGainB.connect(formant1);
    subGain.connect(formant1);
    intakeGain.connect(formant1);

    formant1.connect(formant2);
    formant2.connect(shaper);
    shaper.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(c.destination);

    bankOscA.start();
    bankOscB.start();
    subOsc.start();
    intakeSrc.start();

    // Ambiente climático (lluvia / viento según localidad)
    const rainSrc = c.createBufferSource();
    rainSrc.buffer = noiseBuf;
    rainSrc.loop = true;

    const rainFilter = c.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1800;
    rainFilter.Q.value = 0.7;

    rainGain = c.createGain();
    rainGain.gain.value = 0.0001;

    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(c.destination);
    rainSrc.start();

    lastUpdateTime = c.currentTime;
  }

  // Petardeo corto de escape en corte neumático de subida o rebaje (shift bark / overrun pop)
  function playShiftBark(isUpshift) {
    if (muted || !ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(isUpshift ? 320 : 540, now);
    osc.frequency.exponentialRampToValueAtTime(isUpshift ? 115 : 260, now + (isUpshift ? 0.045 : 0.065));
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(isUpshift ? 0.055 : 0.065, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isUpshift ? 0.048 : 0.07));
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  function computeGearAndTargetRpm(speedKmh, maxSpeed, isNitro, throttle, phase) {
    // En la grilla de largada: ralentí neumático F1 (5.200 RPM) o control de largada (~14.800 RPM) si acelera
    if (phase === "countdown") {
      const launchRpm = throttle ? 14800 : 5200;
      return { gear: 0, targetRpm: launchRpm };
    }

    if (speedKmh < 3 && !throttle) {
      return { gear: 0, targetRpm: 5000 };
    }

    const norm = Math.max(0, speedKmh / Math.max(1, maxSpeed));
    let gear = 7;
    for (let i = 0; i < GEAR_TOPS.length; i++) {
      if (norm <= GEAR_TOPS[i]) {
        gear = i + 1;
        break;
      }
    }

    const lowNorm = gear === 1 ? 0 : GEAR_TOPS[gear - 2];
    const highNorm = GEAR_TOPS[gear - 1];
    const inGearFrac = Math.max(0, Math.min(1.12, (norm - lowNorm) / Math.max(0.05, highNorm - lowNorm)));

    // En 1ra sube desde 5.800 a 18.900 RPM; de 2da a 7ma cae a la banda de potencia (13.300 -> 19.200 RPM)
    const minGearRpm = gear === 1 ? 5800 : 13350;
    const maxGearRpm = isNitro ? 19800 : 19150;
    let targetRpm = minGearRpm + inGearFrac * (maxGearRpm - minGearRpm);

    if (throttle && speedKmh < 18) {
      targetRpm = Math.max(targetRpm, 9800);
    }
    return { gear, targetRpm };
  }

  function updateEngine(speedKmh, maxSpeed, isNitro, isSilent, weather, throttle, braking, phase) {
    const info = computeGearAndTargetRpm(speedKmh, maxSpeed, isNitro, !!throttle, phase || "racing");

    if (!ctx || !bankOscA || !engineGain) {
      const rpmPct = Math.max(0, Math.min(100, ((info.targetRpm - 4800) / (19600 - 4800)) * 100));
      return { gear: info.gear, rpm: Math.round(info.targetRpm), rpmPct };
    }

    const now = ctx.currentTime;
    const dt = Math.min(0.06, Math.max(0.001, now - (lastUpdateTime || now)));
    lastUpdateTime = now;

    if (muted || isSilent) {
      engineGain.gain.setTargetAtTime(0.0001, now, 0.07);
      if (rainGain) rainGain.gain.setTargetAtTime(0.0001, now, 0.1);
      return { gear: info.gear, rpm: Math.round(currentRpm), rpmPct: 0 };
    }

    if (rainGain) {
      const ambVol = weather === "dry" ? 0.0001
        : weather === "storm" ? 0.030
        : weather === "rain" ? 0.020
        : 0.008;
      rainGain.gain.setTargetAtTime(ambVol, now, 0.15);
    }

    // Detectar cambios de la caja secuencial de 7 marchas
    if (phase === "racing" && info.gear !== lastGear) {
      if (info.gear > lastGear && lastGear >= 1) {
        // Corte neumático ultrarrápido al subir marcha (48 ms)
        shiftCutTimer = 0.048;
        playShiftBark(true);
      } else if (info.gear < lastGear && info.gear >= 1 && speedKmh > 35) {
        // Golpe de gas automático al rebajar marcha frenando ("BAP!")
        downshiftBlipTimer = 0.088;
        playShiftBark(false);
      }
      lastGear = info.gear;
    } else if (phase === "countdown") {
      lastGear = 0;
    }

    if (shiftCutTimer > 0) shiftCutTimer = Math.max(0, shiftCutTimer - dt);
    if (downshiftBlipTimer > 0) downshiftBlipTimer = Math.max(0, downshiftBlipTimer - dt);
    if (overrunPopCooldown > 0) overrunPopCooldown = Math.max(0, overrunPopCooldown - dt);

    // Petardeo ocasional de retención al soltar el acelerador a altas RPM
    if (!throttle && speedKmh > 140 && currentRpm > 13800 && overrunPopCooldown <= 0 && Math.random() < 0.16) {
      overrunPopCooldown = 0.18 + Math.random() * 0.22;
      playShiftBark(true);
    }

    let desiredRpm = info.targetRpm;
    if (downshiftBlipTimer > 0) {
      desiredRpm = Math.min(19600, desiredRpm + 2500);
    }

    // Inercia mínima de volante de motor liviano F1 V10 + vibración del limitador a tope de vueltas
    const rpmResp = desiredRpm > currentRpm ? 20.0 : 15.0;
    currentRpm += (desiredRpm - currentRpm) * Math.min(1, dt * rpmResp);

    const onLimiter = (phase === "countdown" && throttle && currentRpm > 14200) || currentRpm > 18950;
    const limiterFlutter = onLimiter ? Math.sin(now * 165) * 290 : (currentRpm < 6000 ? Math.sin(now * 58) * 95 : 0);
    const effectiveRpm = Math.max(4500, Math.min(20000, currentRpm + limiterFlutter));

    // Frecuencia base de cada bancada de 5 cilindros: fBank = RPM / 24
    // (El armónico dominante n=2 suena a 2 * fBank = RPM / 12 -> 1.600 Hz a 19.200 RPM, puro grito V10!)
    const fBank = effectiveRpm / 24.0;
    bankOscA.frequency.setTargetAtTime(fBank, now, 0.022);
    bankOscB.frequency.setTargetAtTime(fBank * 1.0045, now, 0.022);
    subOsc.frequency.setTargetAtTime(fBank * 0.5, now, 0.025);

    const rpmNorm = Math.max(0, Math.min(1, (effectiveRpm - 4800) / (19600 - 4800)));
    const load = (throttle || isNitro || downshiftBlipTimer > 0) ? 1.0 : (braking ? 0.42 : 0.35);

    // Abrir el filtro de trompetas de admisión y escape cuando pisa el acelerador a fondo
    const cutoff = 1250 + rpmNorm * (1550 + load * 1950) + (isNitro ? 500 : 0);
    engineFilter.frequency.setTargetAtTime(cutoff, now, 0.035);

    // El soplido del airbox crece arriba de 13.000 RPM con acelerador abierto
    if (intakeFilter && intakeGain) {
      intakeFilter.frequency.setTargetAtTime(1400 + rpmNorm * 2100, now, 0.04);
      intakeGain.gain.setTargetAtTime(0.008 + rpmNorm * load * 0.045, now, 0.04);
    }

    // Menos sub-grave arriba de 15.000 RPM para que domine el aullido metálico limpio del V10
    if (subGain) {
      subGain.gain.setTargetAtTime(0.28 - rpmNorm * 0.13, now, 0.04);
    }

    // Compensación de sonoridad (Fletcher-Munson) + corte neumático de 48 ms en upshift
    const loudnessComp = 1.0 - rpmNorm * 0.24;
    let targetVol = (0.042 + load * 0.038 + rpmNorm * 0.022) * loudnessComp;
    if (shiftCutTimer > 0) {
      targetVol *= 0.26;
    }
    engineGain.gain.setTargetAtTime(targetVol, now, shiftCutTimer > 0 ? 0.006 : 0.028);

    const rpmPct = Math.max(6, Math.min(100, Math.round(rpmNorm * 100)));
    return { gear: info.gear, rpm: Math.round(effectiveRpm), rpmPct };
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
      tone(540, 0.38, "sawtooth", 0.11, 1480);
      tone(820, 0.34, "triangle", 0.09, 1960);
    },
    playMiniTurbo() {
      tone(580, 0.25, "triangle", 0.11, 1320);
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
