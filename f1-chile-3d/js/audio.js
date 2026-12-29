// f1-chile-3d/js/audio.js - Motor F1 3.0L V10 Realista (Síntesis física por pulsos de combustión + caja de dientes rectos)
// Cero melodías infantiles: modela las 10 explosiones asimétricas por ciclo de 720° con turbulencia ciclo-a-ciclo,
// resonadores fijos de escape de titanio, retención en desaceleración (overrun), silbido mecánico de transmisión,
// vibración de neumáticos en pianos (kerbs), viento aerodinámico y efectos secos estilo transmisión FIA F1 TV.
(function () {
  let ctx = null;
  let muted = false;

  // Fuentes y nodos del motor V10 físico
  let loadSrc = null;
  let overrunSrc = null;
  let loadGain = null;
  let overrunGain = null;
  let gearboxOsc = null;
  let gearboxGain = null;
  let aeroFilter = null;
  let aeroGain = null;
  let kerbOsc = null;
  let kerbGain = null;
  let throttleFilter = null;
  let masterEngineGain = null;
  let rainGain = null;
  let noiseBuffer = null;

  // Frecuencia de referencia exacta del buffer físico circular
  let refRpm = 6000;

  // Caja secuencial F1 de 7 marchas
  const GEAR_TOPS = [0.18, 0.32, 0.46, 0.60, 0.74, 0.88, 1.03];
  let currentRpm = 5200;
  let lastGear = 0;
  let shiftCutTimer = 0;
  let downshiftBlipTimer = 0;
  let lastUpdateTime = 0;
  let crackleCooldown = 0;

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

  // PRNG determinista para generar textura de combustión consistente
  function seededRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Genera un buffer circular de 40 revoluciones de cigüeñal con pulsos reales de apertura de válvula de escape V10
  function createPhysicalV10Buffer(c, isOverrun) {
    const sr = c.sampleRate;
    const samplesPerRev = Math.round(sr / 100); // ~100 rev/s = 6.000 RPM exactos al sample
    refRpm = (sr / samplesPerRev) * 60;
    const numRevs = 40; // 20 ciclos completos de 4 tiempos (200 explosiones con micro-variación real)
    const totalSamples = samplesPerRev * numRevs;
    const buf = c.createBuffer(1, totalSamples, sr);
    const out = buf.getChannelData(0);
    const rng = seededRng(isOverrun ? 9091 : 2004);

    // Ángulos de encendido de un V10 a 90°/72° con leve asimetría de bancadas (da el rugido rasposo real del V10)
    const firingAnglesDeg = [0, 68, 144, 212, 288, 356, 432, 500, 576, 644];
    const cylBalance = [1.0, 0.93, 1.05, 0.96, 1.02, 0.91, 1.04, 0.95, 0.99, 0.94];
    const kernelSamples = Math.floor(sr * 0.0055); // 5.5 ms por pulso de escape

    for (let cycle = 0; cycle < numRevs / 2; cycle++) {
      const cycleBase = cycle * 2 * samplesPerRev;
      for (let cyl = 0; cyl < 10; cyl++) {
        // Jitter real de combustión entre ciclos (rompe cualquier tono artificial de sintetizador)
        const jitterDeg = (rng() - 0.5) * (isOverrun ? 3.2 : 1.1);
        const ampJitter = cylBalance[cyl] * (isOverrun ? (0.55 + rng() * 0.75) : (0.90 + rng() * 0.20));
        const angleFrac = (firingAnglesDeg[cyl] + jitterDeg) / 360.0;
        const startIdx = cycleBase + Math.floor(angleFrac * samplesPerRev);

        for (let k = 0; k < kernelSamples; k++) {
          const t = k / sr;
          let sample = 0;
          if (!isOverrun) {
            // Pulso de carga (acelerador abierto): onda de choque asimétrica de válvula + resonancia metálica de múltiple 5-en-1
            const attack = Math.min(1.0, t / 0.00018);
            const shock = attack * Math.exp(-t * 1450) * 1.15;
            const ring1 = Math.sin(2 * Math.PI * 1080 * t) * Math.exp(-t * 920) * 0.72;
            const ring2 = Math.sin(2 * Math.PI * 2260 * t + 0.4) * Math.exp(-t * 1350) * 0.54;
            const ring3 = Math.sin(2 * Math.PI * 3480 * t) * Math.exp(-t * 1850) * 0.30;
            const gasTurb = (rng() * 2 - 1) * Math.exp(-t * 1700) * 0.34;
            sample = (shock + ring1 + ring2 + ring3 + gasTurb) * ampJitter;
          } else {
            // Pulso en retención (acelerador cerrado / frenando): succión hueca + gorgoteo rasposo de escape
            const hollow = Math.sin(2 * Math.PI * 640 * t) * Math.exp(-t * 780) * 0.75;
            const rasp = Math.sin(2 * Math.PI * 1480 * t) * Math.exp(-t * 1150) * 0.42;
            const burble = (rng() * 2 - 1) * Math.exp(-t * 1100) * 0.48;
            sample = (hollow + rasp + burble) * ampJitter;
          }
          const idx = (startIdx + k + totalSamples) % totalSamples;
          out[idx] += sample;
        }
      }
    }

    // Eliminar offset DC y normalizar limpio
    let mean = 0;
    for (let i = 0; i < totalSamples; i++) mean += out[i];
    mean /= totalSamples;
    let peak = 0.001;
    for (let i = 0; i < totalSamples; i++) {
      out[i] -= mean;
      const a = Math.abs(out[i]);
      if (a > peak) peak = a;
    }
    const norm = 0.88 / peak;
    for (let i = 0; i < totalSamples; i++) {
      out[i] *= norm;
    }
    return buf;
  }

  function createSaturationCurve() {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      // Saturación asimétrica cálida (emula compresión acústica de cámara onboard F1)
      curve[i] = x >= 0 ? Math.tanh(x * 1.85) : Math.tanh(x * 1.45) * 0.92;
    }
    return curve;
  }

  function startEngineAndRain() {
    const c = ensureCtx();
    if (!c || loadSrc) return;

    const loadBuf = createPhysicalV10Buffer(c, false);
    const overrunBuf = createPhysicalV10Buffer(c, true);

    loadSrc = c.createBufferSource();
    loadSrc.buffer = loadBuf;
    loadSrc.loop = true;
    loadSrc.playbackRate.value = 5200 / refRpm;

    overrunSrc = c.createBufferSource();
    overrunSrc.buffer = overrunBuf;
    overrunSrc.loop = true;
    overrunSrc.playbackRate.value = 5200 / refRpm;

    loadGain = c.createGain();
    overrunGain = c.createGain();
    loadGain.gain.value = 0.65;
    overrunGain.gain.value = 0.35;

    // Formantes acústicos fijos de escapes de titanio y airbox de carbono F1
    const bodyRes = c.createBiquadFilter();
    bodyRes.type = "peaking";
    bodyRes.frequency.value = 420;
    bodyRes.Q.value = 1.1;
    bodyRes.gain.value = 3.5;

    const headerRes = c.createBiquadFilter();
    headerRes.type = "peaking";
    headerRes.frequency.value = 1350;
    headerRes.Q.value = 1.4;
    headerRes.gain.value = 4.5;

    const trumpetRes = c.createBiquadFilter();
    trumpetRes.type = "peaking";
    trumpetRes.frequency.value = 2650;
    trumpetRes.Q.value = 1.8;
    trumpetRes.gain.value = 3.8;

    const shaper = c.createWaveShaper();
    shaper.curve = createSaturationCurve();
    shaper.oversample = "2x";

    throttleFilter = c.createBiquadFilter();
    throttleFilter.type = "lowpass";
    throttleFilter.frequency.value = 2100;
    throttleFilter.Q.value = 0.85;

    // Silbido sutil de transmisión F1 de engranajes rectos (straight-cut gearbox whine, proporcional a km/h)
    gearboxOsc = c.createOscillator();
    gearboxOsc.type = "sine";
    gearboxOsc.frequency.value = 350;
    gearboxGain = c.createGain();
    gearboxGain.gain.value = 0.0;
    gearboxOsc.connect(gearboxGain);

    // Buffer de ruido blanco compartido (viento/asfalto a 300 km/h, disparos neumáticos de caja y lluvia)
    const nLen = c.sampleRate * 2;
    noiseBuffer = c.createBuffer(1, nLen, c.sampleRate);
    const nd = noiseBuffer.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1);

    // Rugido aerodinámico y de rodadura de neumáticos F1 a alta velocidad
    const aeroSrc = c.createBufferSource();
    aeroSrc.buffer = noiseBuffer;
    aeroSrc.loop = true;
    aeroFilter = c.createBiquadFilter();
    aeroFilter.type = "lowpass";
    aeroFilter.frequency.value = 360;
    aeroGain = c.createGain();
    aeroGain.gain.value = 0.0;
    aeroSrc.connect(aeroFilter);
    aeroFilter.connect(aeroGain);

    // Vibración grave de neumáticos sobre los pianos dentados (kerb rumble)
    kerbOsc = c.createOscillator();
    kerbOsc.type = "sawtooth";
    kerbOsc.frequency.value = 95;
    const kerbFilter = c.createBiquadFilter();
    kerbFilter.type = "lowpass";
    kerbFilter.frequency.value = 220;
    kerbGain = c.createGain();
    kerbGain.gain.value = 0.0;
    kerbOsc.connect(kerbFilter);
    kerbFilter.connect(kerbGain);

    // Micro-reflexión exterior (slapback de 18 ms en muros/pista para quitar sonido seco de auricular)
    masterEngineGain = c.createGain();
    masterEngineGain.gain.value = 0.0001;

    const slapDelay = c.createDelay(0.1);
    slapDelay.delayTime.value = 0.018;
    const slapFilter = c.createBiquadFilter();
    slapFilter.type = "bandpass";
    slapFilter.frequency.value = 1100;
    slapFilter.Q.value = 0.7;
    const slapGain = c.createGain();
    slapGain.gain.value = 0.20;

    loadSrc.connect(loadGain);
    overrunSrc.connect(overrunGain);
    loadGain.connect(bodyRes);
    overrunGain.connect(bodyRes);
    bodyRes.connect(headerRes);
    headerRes.connect(trumpetRes);
    trumpetRes.connect(shaper);
    shaper.connect(throttleFilter);

    throttleFilter.connect(masterEngineGain);
    gearboxGain.connect(masterEngineGain);
    aeroGain.connect(masterEngineGain);
    kerbGain.connect(masterEngineGain);

    masterEngineGain.connect(c.destination);
    masterEngineGain.connect(slapDelay);
    slapDelay.connect(slapFilter);
    slapFilter.connect(slapGain);
    slapGain.connect(c.destination);

    loadSrc.start();
    overrunSrc.start();
    gearboxOsc.start();
    aeroSrc.start();
    kerbOsc.start();

    // Ambiente climático (lluvia / viento según localidad)
    const rainSrc = c.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = c.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1750;
    rainFilter.Q.value = 0.65;
    rainGain = c.createGain();
    rainGain.gain.value = 0.0001;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(c.destination);
    rainSrc.start();

    lastUpdateTime = c.currentTime;
  }

  // Disparo corto de ruido filtrado (golpe neumático real de caja secuencial / backfire seco de escape)
  function playPneumaticTransient(centerFreq, dur, vol, qVal) {
    if (muted || !ctx || !noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(centerFreq, now);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, centerFreq * 0.45), now + dur);
    f.Q.value = qVal || 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 1.2, dur + 0.02);
  }

  function computeGearAndTargetRpm(speedKmh, maxSpeed, isNitro, throttle, phase, cornerLoad) {
    if (phase === "countdown") {
      return { gear: 0, targetRpm: throttle ? 14600 : 5300 };
    }
    if (speedKmh < 3 && !throttle) {
      return { gear: 0, targetRpm: 5100 };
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

    const minGearRpm = gear === 1 ? 6200 : 13100;
    const maxGearRpm = isNitro ? 19600 : 18950;
    let targetRpm = minGearRpm + inGearFrac * (maxGearRpm - minGearRpm);

    // En curvas exigentes, la carga lateral de los neumáticos frena/carga el motor bajando las RPM de forma palpable
    if (cornerLoad > 0.05) {
      targetRpm -= cornerLoad * 1650;
    }

    if (throttle && speedKmh < 18) {
      targetRpm = Math.max(targetRpm, 9600);
    }
    return { gear, targetRpm: Math.max(5000, targetRpm) };
  }

  function updateEngine(speedKmh, maxSpeed, isNitro, isSilent, weather, throttle, braking, phase, cornerLoad, onKerb) {
    const cLoad = Math.max(0, Math.min(1.2, cornerLoad || 0));
    const info = computeGearAndTargetRpm(speedKmh, maxSpeed, isNitro, !!throttle, phase || "racing", cLoad);

    if (!ctx || !loadSrc || !masterEngineGain) {
      const rpmPct = Math.max(0, Math.min(100, ((info.targetRpm - 4800) / (19400 - 4800)) * 100));
      return { gear: info.gear, rpm: Math.round(info.targetRpm), rpmPct };
    }

    const now = ctx.currentTime;
    const dt = Math.min(0.06, Math.max(0.001, now - (lastUpdateTime || now)));
    lastUpdateTime = now;

    if (muted || isSilent) {
      masterEngineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      if (rainGain) rainGain.gain.setTargetAtTime(0.0001, now, 0.1);
      return { gear: info.gear, rpm: Math.round(currentRpm), rpmPct: 0 };
    }

    if (rainGain) {
      const ambVol = weather === "dry" ? 0.0001
        : weather === "storm" ? 0.028
        : weather === "rain" ? 0.018
        : 0.007;
      rainGain.gain.setTargetAtTime(ambVol, now, 0.15);
    }

    // Cambios de la caja secuencial F1 de 7 marchas
    if (phase === "racing" && info.gear !== lastGear) {
      if (info.gear > lastGear && lastGear >= 1) {
        // Corte neumático seco de 45 ms al subir cambio
        shiftCutTimer = 0.045;
        playPneumaticTransient(950, 0.038, 0.09, 1.3);
      } else if (info.gear < lastGear && info.gear >= 1 && speedKmh > 35) {
        // Rebaje secuencial con golpe de acelerador automático (throttle blip)
        downshiftBlipTimer = 0.085;
        playPneumaticTransient(1350, 0.045, 0.08, 1.6);
      }
      lastGear = info.gear;
    } else if (phase === "countdown") {
      lastGear = 0;
    }

    if (shiftCutTimer > 0) shiftCutTimer = Math.max(0, shiftCutTimer - dt);
    if (downshiftBlipTimer > 0) downshiftBlipTimer = Math.max(0, downshiftBlipTimer - dt);
    if (crackleCooldown > 0) crackleCooldown = Math.max(0, crackleCooldown - dt);

    // Gorgoteo/backfire seco de escape al levantar el pie o frenar a altas vueltas
    if ((!throttle || braking) && speedKmh > 130 && currentRpm > 12500 && crackleCooldown <= 0 && Math.random() < 0.22) {
      crackleCooldown = 0.11 + Math.random() * 0.18;
      playPneumaticTransient(340 + Math.random() * 260, 0.042, 0.075, 1.1);
    }

    let desiredRpm = info.targetRpm;
    if (downshiftBlipTimer > 0) {
      desiredRpm = Math.min(19300, desiredRpm + 2300);
    }

    const rpmResp = desiredRpm > currentRpm ? 19.0 : 14.5;
    currentRpm += (desiredRpm - currentRpm) * Math.min(1, dt * rpmResp);

    const onLimiter = (phase === "countdown" && throttle && currentRpm > 14000) || currentRpm > 18800;
    const limiterMod = onLimiter ? Math.sin(now * 175) * 260 : 0;
    const effectiveRpm = Math.max(4600, Math.min(19800, currentRpm + limiterMod));

    // Velocidad de reproducción del buffer físico de 10 cilindros
    const rate = effectiveRpm / refRpm;
    loadSrc.playbackRate.setTargetAtTime(rate, now, 0.018);
    overrunSrc.playbackRate.setTargetAtTime(rate, now, 0.018);

    const rpmNorm = Math.max(0, Math.min(1, (effectiveRpm - 4800) / (19400 - 4800)));
    const isLoaded = (throttle || isNitro || downshiftBlipTimer > 0);
    // En curva fuerte se ahoga ligeramente la admisión como en un auto real bajo carga lateral
    const effectiveLoad = isLoaded ? Math.max(0.45, 1.0 - cLoad * 0.32) : 0.08;

    // Mezcla continua entre combustión bajo carga y retención hueca (overrun)
    loadGain.gain.setTargetAtTime(0.22 + effectiveLoad * 0.78, now, 0.03);
    overrunGain.gain.setTargetAtTime(0.82 - effectiveLoad * 0.65, now, 0.03);

    // Filtro de mariposas de admisión: se cierra al soltar gas o al doblar forzado, se abre en recta a fondo
    const cutoff = 1150 + effectiveLoad * 2400 + rpmNorm * 1850 - cLoad * 520 + (isNitro ? 550 : 0);
    throttleFilter.frequency.setTargetAtTime(Math.max(950, cutoff), now, 0.035);

    // Silbido mecánico de engranajes rectos de la caja F1 (sube con la velocidad real en pista)
    const spdNorm = Math.max(0, Math.min(1.2, speedKmh / Math.max(1, maxSpeed)));
    gearboxOsc.frequency.setTargetAtTime(340 + spdNorm * 1950, now, 0.04);
    gearboxGain.gain.setTargetAtTime(spdNorm * 0.022, now, 0.05);

    // Viento y rodadura aerodinámica a 200-350 km/h
    aeroFilter.frequency.setTargetAtTime(260 + spdNorm * 680, now, 0.06);
    aeroGain.gain.setTargetAtTime(spdNorm * spdNorm * 0.095, now, 0.06);

    // Vibración de neumático pisando los pianos rojo/blanco (kerbs)
    if (kerbOsc && kerbGain) {
      kerbOsc.frequency.setTargetAtTime(65 + spdNorm * 95, now, 0.02);
      kerbGain.gain.setTargetAtTime(onKerb && speedKmh > 40 ? 0.09 : 0.0001, now, 0.02);
    }

    // Volumen maestro equilibrado + corte de encendido de 45 ms al pasar de marcha
    const loudnessComp = 1.0 - rpmNorm * 0.18;
    let masterVol = (0.10 + effectiveLoad * 0.075 + rpmNorm * 0.035) * loudnessComp;
    if (shiftCutTimer > 0) masterVol *= 0.22;
    masterEngineGain.gain.setTargetAtTime(masterVol, now, shiftCutTimer > 0 ? 0.005 : 0.025);

    const rpmPct = Math.max(6, Math.min(100, Math.round(rpmNorm * 100)));
    return { gear: info.gear, rpm: Math.round(effectiveRpm), rpmPct };
  }

  // Efectos serios estilo transmisión FIA F1 TV (sin melodías arcade infantiles)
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

    // Pulso seco oficial del semáforo FIA (y golpe limpio de embrague en largada)
    playBeep(isGo) {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const sub = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      sub.type = "triangle";
      const f = isGo ? 740 : 540;
      osc.frequency.setValueAtTime(f, now);
      sub.frequency.setValueAtTime(f * 0.5, now);
      const dur = isGo ? 0.22 : 0.11;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isGo ? 0.13 : 0.10, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      sub.connect(g);
      g.connect(c.destination);
      osc.start(now);
      sub.start(now);
      osc.stop(now + dur + 0.01);
      sub.stop(now + dur + 0.01);
      if (isGo) playPneumaticTransient(720, 0.09, 0.10, 1.0);
    },

    // Spool de admisión / MGU-K serio (soplido aerodinámico + presión de turbina, sin silbato caricaturesco)
    playNitro() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playPneumaticTransient(1650, 0.24, 0.13, 0.8);
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.32);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.065, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.38);
    },

    playMiniTurbo() {
      if (muted) return;
      ensureCtx();
      playPneumaticTransient(1400, 0.16, 0.11, 1.0);
    },

    // Golpe seco real de neumático / fibra de carbono
    playBump() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playPneumaticTransient(220, 0.11, 0.18, 0.9);
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(115, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.14);
    },

    // Paso por línea de meta: efecto Doppler de muro de boxes + pulso sobrio de transponder FIA
    playLap() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playPneumaticTransient(900, 0.28, 0.14, 0.65);
      const now = c.currentTime;
      [880, 1174].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.075;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.06, t0 + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + 0.12);
      });
    },

    // Bandera a cuadros final: rugido Doppler de recta principal + doble pulso broadcast F1 TV
    playFinish() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playPneumaticTransient(1100, 0.45, 0.18, 0.55);
      const now = c.currentTime;
      [659.25, 987.77].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "sine";
        const t0 = now + idx * 0.11;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.08, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + 0.30);
      });
    }
  };
})();
