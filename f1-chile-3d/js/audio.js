// f1-chile-3d/js/audio.js - Motor F1 Ronco, Gutural y Rasposo (Síntesis física de escape asimétrico + sub-armónicos de cigüeñal)
// Elimina cualquier timbre agudo/infantil: prioriza cuerpo grave de pecho (75–380 Hz), ronquera rasposa de colectores (240–880 Hz),
// distorsión asimétrica cálida, petardeo grave en rebajes y rugido de público + acelerones de celebración en la Vuelta de Honor.
(function () {
  let ctx = null;
  let muted = false;

  // Fuentes y nodos del motor F1 ronco
  let loadSrc = null;
  let overrunSrc = null;
  let loadGain = null;
  let overrunGain = null;
  let subCrankOsc = null;
  let raspGrowlOsc = null;
  let subGrowlGain = null;
  let gritFilter = null;
  let gritGain = null;
  let aeroFilter = null;
  let aeroGain = null;
  let kerbOsc = null;
  let kerbGain = null;
  let throttleFilter = null;
  let masterEngineGain = null;
  let rainGain = null;
  let crowdGain = null;
  let crowdFilter = null;
  let noiseBuffer = null;

  // Referencia base del buffer circular (100 rev/s = 6.000 RPM base)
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

  function seededRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Buffer circular de 40 revoluciones con fuerte asimetría de bancadas y pulsos graves de presión
  // (Al dominar una bancada de 5 cilindros + armónico 0.5x/1x de cigüeñal, conserva el rugido grave y ronco real)
  function createRoncoEngineBuffer(c, isOverrun) {
    const sr = c.sampleRate;
    const samplesPerRev = Math.round(sr / 100); // 100 Hz de cigüeñal base
    refRpm = (sr / samplesPerRev) * 60;
    const numRevs = 40;
    const totalSamples = samplesPerRev * numRevs;
    const buf = c.createBuffer(1, totalSamples, sr);
    const out = buf.getChannelData(0);
    const rng = seededRng(isOverrun ? 7719 : 3317);

    // Encendido irregular V-engine con fuerte dominancia de la bancada cercana al micrófono onboard
    // Esto evita que se cancelen los sub-armónicos graves (1x, 1.5x, 2.5x) y da textura ronca de pecho
    const firingAnglesDeg = [0, 58, 144, 206, 288, 350, 432, 494, 576, 638];
    const cylBankWeight = [1.05, 0.44, 0.96, 0.48, 1.08, 0.41, 0.94, 0.50, 1.02, 0.45];
    const kernelSamples = Math.floor(sr * 0.0095); // 9.5 ms por pulso (pulso ancho y carnoso, no agudo)

    for (let cycle = 0; cycle < numRevs / 2; cycle++) {
      const cycleBase = cycle * 2 * samplesPerRev;

      // Onda de presión baja de cárter / admisión por revolución (da peso gutural en 80-170 Hz)
      for (let r = 0; r < 2; r++) {
        const revStart = cycleBase + r * samplesPerRev;
        const revAmp = (0.28 + rng() * 0.08) * (r === 0 ? 1.0 : 0.84);
        for (let n = 0; n < samplesPerRev; n++) {
          const phase = (n / samplesPerRev) * 2 * Math.PI;
          const crankWave = (Math.sin(phase) + 0.45 * Math.sin(2 * phase + 0.6)) * revAmp;
          out[(revStart + n) % totalSamples] += crankWave;
        }
      }

      for (let cyl = 0; cyl < 10; cyl++) {
        const jitterDeg = (rng() - 0.5) * (isOverrun ? 5.5 : 2.2);
        const misfire = isOverrun && rng() < 0.24 ? 0.25 : 1.0; // Gorgoteo irregular real al soltar acelerador
        const ampJitter = cylBankWeight[cyl] * misfire * (isOverrun ? (0.50 + rng() * 0.85) : (0.86 + rng() * 0.28));
        const angleFrac = (firingAnglesDeg[cyl] + jitterDeg) / 360.0;
        const startIdx = cycleBase + Math.floor(angleFrac * samplesPerRev);

        for (let k = 0; k < kernelSamples; k++) {
          const t = k / sr;
          let sample = 0;
          if (!isOverrun) {
            // Golpe de escape profundo y rasposo (frecuencias graves/medias 135 Hz, 275 Hz, 540 Hz + turbulencia)
            const attack = Math.min(1.0, t / 0.00032);
            const thump = attack * Math.exp(-t * 580) * 1.25;
            const lowBody = Math.sin(2 * Math.PI * 155 * t) * Math.exp(-t * 420) * 0.95;
            const midGrowl = Math.sin(2 * Math.PI * 330 * t + 0.35) * Math.exp(-t * 690) * 0.78;
            const rasp = Math.sin(2 * Math.PI * 640 * t + 0.8) * Math.exp(-t * 1050) * 0.42;
            const gasGrit = (rng() * 2 - 1) * Math.exp(-t * 920) * 0.52;
            sample = (thump + lowBody + midGrowl + rasp + gasGrit) * ampJitter;
          } else {
            // Retención ronca y hueca (gorgoteo grave de escape cerrado)
            const deepHollow = Math.sin(2 * Math.PI * 125 * t) * Math.exp(-t * 390) * 1.05;
            const throatBurble = Math.sin(2 * Math.PI * 265 * t) * Math.exp(-t * 640) * 0.68;
            const rawCackle = (rng() * 2 - 1) * Math.exp(-t * 780) * 0.62;
            sample = (deepHollow + throatBurble + rawCackle) * ampJitter;
          }
          const idx = (startIdx + k + totalSamples) % totalSamples;
          out[idx] += sample;
        }
      }
    }

    // Suavizado ligero de 1 polo para quitar filo digital áspero y dejar puro músculo grave
    let lp = 0;
    for (let i = 0; i < totalSamples; i++) {
      lp = lp * 0.42 + out[i] * 0.58;
      out[i] = lp;
    }

    // Eliminar DC y normalizar
    let mean = 0;
    for (let i = 0; i < totalSamples; i++) mean += out[i];
    mean /= totalSamples;
    let peak = 0.001;
    for (let i = 0; i < totalSamples; i++) {
      out[i] -= mean;
      const a = Math.abs(out[i]);
      if (a > peak) peak = a;
    }
    const norm = 0.90 / peak;
    for (let i = 0; i < totalSamples; i++) {
      out[i] *= norm;
    }
    return buf;
  }

  // Saturación valvular pesada y asimétrica (agrega armónicos pares e impares que engordan y enronquecen el motor)
  function createHeavyGrowlCurve() {
    const n = 512;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      const pos = Math.tanh(x * 3.1);
      const neg = Math.tanh(x * 2.15) * 0.88 - 0.04 * (x * x);
      curve[i] = x >= 0 ? pos : neg;
    }
    return curve;
  }

  function startEngineAndRain() {
    const c = ensureCtx();
    if (!c || loadSrc) return;

    const loadBuf = createRoncoEngineBuffer(c, false);
    const overrunBuf = createRoncoEngineBuffer(c, true);

    loadSrc = c.createBufferSource();
    loadSrc.buffer = loadBuf;
    loadSrc.loop = true;
    loadSrc.playbackRate.value = 0.50;

    overrunSrc = c.createBufferSource();
    overrunSrc.buffer = overrunBuf;
    overrunSrc.loop = true;
    overrunSrc.playbackRate.value = 0.50;

    loadGain = c.createGain();
    overrunGain = c.createGain();
    loadGain.gain.value = 0.72;
    overrunGain.gain.value = 0.28;

    // Capa Sub-Gutural (cigüeñal 1x + sub-octava irregular 0.75x para dar ronquera grave de pecho)
    subCrankOsc = c.createOscillator();
    subCrankOsc.type = "sawtooth";
    subCrankOsc.frequency.value = 55;

    raspGrowlOsc = c.createOscillator();
    raspGrowlOsc.type = "sawtooth";
    raspGrowlOsc.frequency.value = 82;

    const subLowpass = c.createBiquadFilter();
    subLowpass.type = "lowpass";
    subLowpass.frequency.value = 340;
    subLowpass.Q.value = 1.6;

    subGrowlGain = c.createGain();
    subGrowlGain.gain.value = 0.36;

    subCrankOsc.connect(subLowpass);
    raspGrowlOsc.connect(subLowpass);
    subLowpass.connect(subGrowlGain);

    // Buffer de ruido blanco compartido (turbulencia de escape, viento, lluvia y rugido de tribunas)
    const nLen = c.sampleRate * 2;
    noiseBuffer = c.createBuffer(1, nLen, c.sampleRate);
    const nd = noiseBuffer.getChannelData(0);
    for (let i = 0; i < nLen; i++) nd[i] = (Math.random() * 2 - 1);

    // Capa de aire/combustión rasposa en la garganta del motor (ronquera de admisión y escape)
    const gritSrc = c.createBufferSource();
    gritSrc.buffer = noiseBuffer;
    gritSrc.loop = true;
    gritFilter = c.createBiquadFilter();
    gritFilter.type = "bandpass";
    gritFilter.frequency.value = 310;
    gritFilter.Q.value = 1.25;
    gritGain = c.createGain();
    gritGain.gain.value = 0.14;
    gritSrc.connect(gritFilter);
    gritFilter.connect(gritGain);

    // Refuerzo grave de pecho (+8.5 dB bajo 210 Hz) + Resonadores oscuros de airbox y colector
    const chestShelf = c.createBiquadFilter();
    chestShelf.type = "lowshelf";
    chestShelf.frequency.value = 210;
    chestShelf.gain.value = 8.5;

    const throatRes = c.createBiquadFilter();
    throatRes.type = "peaking";
    throatRes.frequency.value = 285;
    throatRes.Q.value = 1.3;
    throatRes.gain.value = 5.0;

    const collectorRes = c.createBiquadFilter();
    collectorRes.type = "peaking";
    collectorRes.frequency.value = 620;
    collectorRes.Q.value = 1.35;
    collectorRes.gain.value = 4.2;

    // Atenuar zona nasal/chillona (>1.5 kHz) para que nunca suene a juguete ni mosquito
    const antiTinnyShelf = c.createBiquadFilter();
    antiTinnyShelf.type = "highshelf";
    antiTinnyShelf.frequency.value = 1450;
    antiTinnyShelf.gain.value = -9.5;

    const shaper = c.createWaveShaper();
    shaper.curve = createHeavyGrowlCurve();
    shaper.oversample = "2x";

    throttleFilter = c.createBiquadFilter();
    throttleFilter.type = "lowpass";
    throttleFilter.frequency.value = 1050;
    throttleFilter.Q.value = 1.15;

    // Rugido grave de asfalto y viento aerodinámico a 250-360 km/h
    const aeroSrc = c.createBufferSource();
    aeroSrc.buffer = noiseBuffer;
    aeroSrc.loop = true;
    aeroFilter = c.createBiquadFilter();
    aeroFilter.type = "lowpass";
    aeroFilter.frequency.value = 260;
    aeroGain = c.createGain();
    aeroGain.gain.value = 0.0;
    aeroSrc.connect(aeroFilter);
    aeroFilter.connect(aeroGain);

    // Vibración pesada de neumáticos sobre pianos (kerbs)
    kerbOsc = c.createOscillator();
    kerbOsc.type = "sawtooth";
    kerbOsc.frequency.value = 72;
    const kerbFilter = c.createBiquadFilter();
    kerbFilter.type = "lowpass";
    kerbFilter.frequency.value = 180;
    kerbGain = c.createGain();
    kerbGain.gain.value = 0.0;
    kerbOsc.connect(kerbFilter);
    kerbFilter.connect(kerbGain);

    // Ganancia maestra + reflexión corta de pista/tribunas (24 ms grave)
    masterEngineGain = c.createGain();
    masterEngineGain.gain.value = 0.0001;

    const slapDelay = c.createDelay(0.1);
    slapDelay.delayTime.value = 0.024;
    const slapFilter = c.createBiquadFilter();
    slapFilter.type = "lowpass";
    slapFilter.frequency.value = 780;
    const slapGain = c.createGain();
    slapGain.gain.value = 0.24;

    loadSrc.connect(loadGain);
    overrunSrc.connect(overrunGain);
    loadGain.connect(chestShelf);
    overrunGain.connect(chestShelf);
    subGrowlGain.connect(chestShelf);
    gritGain.connect(chestShelf);

    chestShelf.connect(throatRes);
    throatRes.connect(collectorRes);
    collectorRes.connect(shaper);
    shaper.connect(antiTinnyShelf);
    antiTinnyShelf.connect(throttleFilter);

    throttleFilter.connect(masterEngineGain);
    aeroGain.connect(masterEngineGain);
    kerbGain.connect(masterEngineGain);

    masterEngineGain.connect(c.destination);
    masterEngineGain.connect(slapDelay);
    slapDelay.connect(slapFilter);
    slapFilter.connect(slapGain);
    slapGain.connect(c.destination);

    loadSrc.start();
    overrunSrc.start();
    subCrankOsc.start();
    raspGrowlOsc.start();
    gritSrc.start();
    aeroSrc.start();
    kerbOsc.start();

    // Ambiente climático (lluvia / viento)
    const rainSrc = c.createBufferSource();
    rainSrc.buffer = noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = c.createBiquadFilter();
    rainFilter.type = "bandpass";
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.65;
    rainGain = c.createGain();
    rainGain.gain.value = 0.0001;
    rainSrc.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(c.destination);
    rainSrc.start();

    // Rugido de tribunas / público F1 para la Vuelta de Honor del Ganador
    const crowdSrc = c.createBufferSource();
    crowdSrc.buffer = noiseBuffer;
    crowdSrc.loop = true;
    crowdFilter = c.createBiquadFilter();
    crowdFilter.type = "bandpass";
    crowdFilter.frequency.value = 520;
    crowdFilter.Q.value = 0.55;
    const crowdLow = c.createBiquadFilter();
    crowdLow.type = "peaking";
    crowdLow.frequency.value = 240;
    crowdLow.gain.value = 6.0;
    crowdGain = c.createGain();
    crowdGain.gain.value = 0.0001;
    crowdSrc.connect(crowdFilter);
    crowdFilter.connect(crowdLow);
    crowdLow.connect(crowdGain);
    crowdGain.connect(c.destination);
    crowdSrc.start();

    lastUpdateTime = c.currentTime;
  }

  // Explosión corta grave de escape / golpe mecánico de transmisión (petardeo ronco real)
  function playExhaustThump(centerFreq, dur, vol, qVal) {
    if (muted || !ctx || !noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(centerFreq, now);
    f.frequency.exponentialRampToValueAtTime(Math.max(55, centerFreq * 0.42), now + dur);
    f.Q.value = qVal || 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f);
    f.connect(g);
    g.connect(ctx.destination);
    src.start(now, Math.random() * 1.1, dur + 0.02);

    // Sub-golpe de pecho acompañante
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(Math.min(130, centerFreq * 0.55), now);
    sub.frequency.exponentialRampToValueAtTime(42, now + dur);
    sg.gain.setValueAtTime(vol * 0.65, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    sub.connect(sg);
    sg.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + dur + 0.01);
  }

  function computeGearAndTargetRpm(speedKmh, maxSpeed, isNitro, throttle, phase, cornerLoad, nowSec) {
    if (phase === "victory_lap") {
      // En la Vuelta de Honor el piloto pasea en 2ª marcha dando acelerones roncos de festejo al público
      const revCycle = Math.sin((nowSec || 0) * 3.4) + 0.45 * Math.sin((nowSec || 0) * 7.1);
      const blip = Math.max(0, revCycle) * 4400;
      return { gear: 2, targetRpm: 6800 + blip, isBlipping: revCycle > 0.15 };
    }
    if (phase === "countdown") {
      return { gear: 0, targetRpm: throttle ? 13800 : 5200, isBlipping: false };
    }
    if (speedKmh < 3 && !throttle) {
      return { gear: 0, targetRpm: 5000, isBlipping: false };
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

    const minGearRpm = gear === 1 ? 6000 : 12400;
    const maxGearRpm = isNitro ? 19200 : 18400;
    let targetRpm = minGearRpm + inGearFrac * (maxGearRpm - minGearRpm);

    if (cornerLoad > 0.05) {
      targetRpm -= cornerLoad * 1850;
    }

    if (throttle && speedKmh < 18) {
      targetRpm = Math.max(targetRpm, 9200);
    }
    return { gear, targetRpm: Math.max(4900, targetRpm), isBlipping: false };
  }

  function updateEngine(speedKmh, maxSpeed, isNitro, isSilent, weather, throttle, braking, phase, cornerLoad, onKerb) {
    const cLoad = Math.max(0, Math.min(1.2, cornerLoad || 0));
    const nowWall = ctx ? ctx.currentTime : performance.now() * 0.001;
    const info = computeGearAndTargetRpm(speedKmh, maxSpeed, isNitro, !!throttle, phase || "racing", cLoad, nowWall);

    if (!ctx || !loadSrc || !masterEngineGain) {
      const rpmPct = Math.max(0, Math.min(100, ((info.targetRpm - 4800) / (19000 - 4800)) * 100));
      return { gear: info.gear, rpm: Math.round(info.targetRpm), rpmPct };
    }

    const now = ctx.currentTime;
    const dt = Math.min(0.06, Math.max(0.001, now - (lastUpdateTime || now)));
    lastUpdateTime = now;

    if (muted || isSilent) {
      masterEngineGain.gain.setTargetAtTime(0.0001, now, 0.06);
      if (rainGain) rainGain.gain.setTargetAtTime(0.0001, now, 0.1);
      if (crowdGain) crowdGain.gain.setTargetAtTime(0.0001, now, 0.15);
      return { gear: info.gear, rpm: Math.round(currentRpm), rpmPct: 0 };
    }

    if (rainGain) {
      const ambVol = weather === "dry" ? 0.0001
        : weather === "storm" ? 0.025
        : weather === "rain" ? 0.016
        : 0.006;
      rainGain.gain.setTargetAtTime(ambVol, now, 0.15);
    }

    // Rugido vivo de las tribunas cuando el piloto gana y da la Vuelta de Honor saludando
    if (crowdGain && crowdFilter) {
      if (phase === "victory_lap") {
        const swell = 0.052 + 0.016 * Math.sin(now * 2.3);
        crowdGain.gain.setTargetAtTime(swell, now, 0.25);
        crowdFilter.frequency.setTargetAtTime(520 + 110 * Math.sin(now * 1.7), now, 0.2);
      } else {
        crowdGain.gain.setTargetAtTime(0.0001, now, 0.25);
      }
    }

    // Cambios de marcha con golpe grave de escape (sin clicks agudos)
    if (phase === "racing" && info.gear !== lastGear) {
      if (info.gear > lastGear && lastGear >= 1) {
        shiftCutTimer = 0.058;
        playExhaustThump(185, 0.065, 0.13, 1.0);
      } else if (info.gear < lastGear && info.gear >= 1 && speedKmh > 35) {
        downshiftBlipTimer = 0.095;
        playExhaustThump(240, 0.075, 0.12, 1.2);
      }
      lastGear = info.gear;
    } else if (phase === "countdown") {
      lastGear = 0;
    }

    if (shiftCutTimer > 0) shiftCutTimer = Math.max(0, shiftCutTimer - dt);
    if (downshiftBlipTimer > 0) downshiftBlipTimer = Math.max(0, downshiftBlipTimer - dt);
    if (crackleCooldown > 0) crackleCooldown = Math.max(0, crackleCooldown - dt);

    // Petardeo grave y ronco de escape al levantar el pie, frenar en curvas o soltar un acelerón en la vuelta de honor
    const decelPopCond = (phase === "victory_lap" && !info.isBlipping && currentRpm > 8200) ||
      ((!throttle || braking) && speedKmh > 110 && currentRpm > 11500);
    if (decelPopCond && crackleCooldown <= 0 && Math.random() < 0.28) {
      crackleCooldown = 0.09 + Math.random() * 0.15;
      playExhaustThump(130 + Math.random() * 110, 0.065, 0.11, 0.95);
    }

    let desiredRpm = info.targetRpm;
    if (downshiftBlipTimer > 0) {
      desiredRpm = Math.min(18900, desiredRpm + 2100);
    }

    const rpmResp = desiredRpm > currentRpm ? 17.5 : 13.5;
    currentRpm += (desiredRpm - currentRpm) * Math.min(1, dt * rpmResp);

    // Vibración rasposa irregular en ralentí y en el corte de limitador (da carácter mecánico bruto)
    const idleLump = currentRpm < 6800 ? (Math.sin(now * 39) * 160 + Math.sin(now * 63) * 110) : 0;
    const onLimiter = (phase === "countdown" && throttle && currentRpm > 13200) || currentRpm > 18300;
    const limiterMod = onLimiter ? (Math.sin(now * 142) * 380) : 0;
    const effectiveRpm = Math.max(4600, Math.min(19400, currentRpm + idleLump + limiterMod));

    const rpmNorm = Math.max(0, Math.min(1, (effectiveRpm - 4800) / (19000 - 4800)));

    // REGISTRO ACÚSTICO RONCO:
    // En lugar de escalar playbackRate hasta 3.2x (que chillaba a 1.500 Hz como juguete),
    // mapeamos el registro acústico entre 0.44x (ralentí grave y gordo) y 1.38x (rugido ronco furioso a fondo).
    const acousticRate = 0.44 + Math.pow(rpmNorm, 0.88) * 0.94;
    loadSrc.playbackRate.setTargetAtTime(acousticRate, now, 0.02);
    overrunSrc.playbackRate.setTargetAtTime(acousticRate, now, 0.02);

    // Sub-armónicos guturales de cigüeñal (45 Hz -> 142 Hz) y garganta asimétrica (68 Hz -> 212 Hz)
    const crankHz = acousticRate * 100;
    if (subCrankOsc && raspGrowlOsc) {
      subCrankOsc.frequency.setTargetAtTime(crankHz, now, 0.02);
      raspGrowlOsc.frequency.setTargetAtTime(crankHz * 1.48, now, 0.02);
    }

    const isLoaded = (throttle || isNitro || downshiftBlipTimer > 0 || info.isBlipping);
    const effectiveLoad = isLoaded ? Math.max(0.42, 1.0 - cLoad * 0.34) : 0.10;

    loadGain.gain.setTargetAtTime(0.24 + effectiveLoad * 0.78, now, 0.03);
    overrunGain.gain.setTargetAtTime(0.84 - effectiveLoad * 0.62, now, 0.03);
    if (subGrowlGain) {
      subGrowlGain.gain.setTargetAtTime(0.26 + effectiveLoad * 0.24 - rpmNorm * 0.06, now, 0.03);
    }

    // Ronquera de turbulencia de escape sincronizada con la apertura del acelerador
    if (gritFilter && gritGain) {
      gritFilter.frequency.setTargetAtTime(220 + rpmNorm * 460 + effectiveLoad * 180, now, 0.03);
      gritGain.gain.setTargetAtTime(0.08 + effectiveLoad * 0.16, now, 0.03);
    }

    // Filtro de mariposas: oscuro y gutural al cerrar gas o doblar en curva, rugido ronco abierto en recta
    const cutoff = 680 + effectiveLoad * 920 + rpmNorm * 720 - cLoad * 340 + (isNitro ? 280 : 0);
    throttleFilter.frequency.setTargetAtTime(Math.max(560, cutoff), now, 0.035);

    // Viento grave y rodadura a alta velocidad (sin silbidos agudos)
    const spdNorm = Math.max(0, Math.min(1.2, speedKmh / Math.max(1, maxSpeed)));
    aeroFilter.frequency.setTargetAtTime(190 + spdNorm * 420, now, 0.06);
    aeroGain.gain.setTargetAtTime(spdNorm * spdNorm * 0.085, now, 0.06);

    // Vibración pesada sobre pianos (kerbs)
    if (kerbOsc && kerbGain) {
      kerbOsc.frequency.setTargetAtTime(55 + spdNorm * 75, now, 0.02);
      kerbGain.gain.setTargetAtTime(onKerb && speedKmh > 40 ? 0.11 : 0.0001, now, 0.02);
    }

    // Volumen maestro con corte seco de encendido en cambios
    const loudnessComp = 1.0 - rpmNorm * 0.14;
    let masterVol = (0.13 + effectiveLoad * 0.095 + rpmNorm * 0.03) * loudnessComp;
    if (shiftCutTimer > 0) masterVol *= 0.18;
    masterEngineGain.gain.setTargetAtTime(masterVol, now, shiftCutTimer > 0 ? 0.005 : 0.025);

    const rpmPct = Math.max(6, Math.min(100, Math.round(rpmNorm * 100)));
    return { gear: info.gear, rpm: Math.round(effectiveRpm), rpmPct };
  }

  // Efectos graves y cinematográficos estilo transmisión oficial F1 TV (cero pitidos infantiles)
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

    // Pulso grave estilo semáforo oficial F1 TV (golpe bajo + tono sobrio oscuro)
    playBeep(isGo) {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const sub = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      sub.type = "sine";
      const f = isGo ? 330 : 220;
      osc.frequency.setValueAtTime(f, now);
      sub.frequency.setValueAtTime(f * 0.5, now);
      const dur = isGo ? 0.24 : 0.12;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(isGo ? 0.15 : 0.11, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g);
      sub.connect(g);
      g.connect(c.destination);
      osc.start(now);
      sub.start(now);
      osc.stop(now + dur + 0.01);
      sub.stop(now + dur + 0.01);
      if (isGo) playExhaustThump(190, 0.14, 0.16, 0.85);
    },

    // Rugido de admisión / sobrepresión grave al activar Nitro (sin silbato agudo)
    playNitro() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playExhaustThump(260, 0.28, 0.18, 0.75);
      const now = c.currentTime;
      const osc = c.createOscillator();
      const f = c.createBiquadFilter();
      const g = c.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(95, now);
      osc.frequency.exponentialRampToValueAtTime(210, now + 0.34);
      f.type = "lowpass";
      f.frequency.value = 460;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc.connect(f);
      f.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.40);
    },

    playMiniTurbo() {
      if (muted) return;
      ensureCtx();
      playExhaustThump(230, 0.18, 0.15, 0.9);
    },

    playBump() {
      if (muted) return;
      ensureCtx();
      playExhaustThump(145, 0.13, 0.20, 0.85);
    },

    // Paso por recta de meta: ráfaga Doppler grave de muro de boxes + impacto sub-grave F1 TV
    playLap() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playExhaustThump(320, 0.32, 0.18, 0.65);
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.26);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.30);
    },

    // Bandera a cuadros / Victoria: impacto cinematográfico F1 TV + rugido Doppler de meta
    playFinish() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      playExhaustThump(280, 0.50, 0.22, 0.55);
      const now = c.currentTime;
      [110, 82.4].forEach((freq, idx) => {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = "triangle";
        const t0 = now + idx * 0.14;
        osc.frequency.setValueAtTime(freq * 1.35, t0);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, t0 + 0.42);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.16, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + 0.48);
      });
    },

    // Estallido grave de fuegos artificiales de podio durante la vuelta de honor
    playFireworkPop() {
      if (muted) return;
      ensureCtx();
      playExhaustThump(195 + Math.random() * 140, 0.22, 0.075, 0.8);
    }
  };
})();
