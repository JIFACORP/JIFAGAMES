// f1-chile-3d/js/game.js - Gran Premio de Chile 3D (Motor Three.js + 10 Prompts de Realismo)
(function () {
  const RACE_PREFS_KEY = "jifagames_race_prefs_v1";

  // 1. Leer preferencias de Piloto / Escudería / Circuito guardadas desde el Hub
  function loadPrefs() {
    let prefs = { selectedRider: "joaquin", selectedTeam: "ferrari", selectedTrackIndex: 1 };
    try {
      const raw = localStorage.getItem(RACE_PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p.selectedRider) prefs.selectedRider = p.selectedRider;
        if (p.selectedTeam) prefs.selectedTeam = p.selectedTeam;
        if (typeof p.selectedTrackIndex === "number") prefs.selectedTrackIndex = p.selectedTrackIndex;
      }
    } catch (_) {}
    const params = new URLSearchParams(window.location.search);
    if (params.has("track")) prefs.selectedTrackIndex = parseInt(params.get("track"), 10) || 0;
    if (params.has("team")) prefs.selectedTeam = params.get("team");
    if (params.has("rider")) prefs.selectedRider = params.get("rider");
    return prefs;
  }

  const prefs = loadPrefs();

  // 2. Detección inteligente de equipo (Prompt 10: iPhone 17 Pro Max / 12 Pro en high Retina, Galaxy A04 / TV en low)
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const isAndroid = /Android/i.test(ua);
  const isSmartTV = /Web0S|webOS|NetCast|SMART-TV|Tizen|BRAVIA|AppleTV|Roku/i.test(ua);
  const cores = navigator.hardwareConcurrency || 0;
  const mem = navigator.deviceMemory || 0;
  const rawDpr = window.devicePixelRatio || 1;
  const isBudgetAndroidModel = /SM-A0[1-6]|SM-A1[0-5]|SM-A20|SM-A21|SM-M0|SM-J|Moto E|Redmi [789A]|Redmi Go|C[123]0/i.test(ua);
  const isBudgetAndroid = isAndroid && (
    isBudgetAndroidModel ||
    (mem > 0 && mem <= 3) ||
    (mem > 0 && mem <= 4 && cores > 0 && cores <= 4) ||
    (mem === 0 && cores > 0 && cores <= 4 && rawDpr <= 2)
  );
  let perfTier = (isSmartTV || isBudgetAndroid) ? "low" : (isAndroid && mem > 0 && mem <= 4 ? "mid" : "high");

  function getTargetDpr() {
    if (perfTier === "low") return 1;
    if (perfTier === "mid") return Math.min(window.devicePixelRatio || 1, 1.5);
    // En high usamos hasta 2x para el render-target HDR (nítido en iPhone Pro Max y fluido a 60 FPS)
    return Math.min(window.devicePixelRatio || 1, isIOS ? 2.0 : 1.75);
  }

  // DOM refs
  const canvas = document.getElementById("game-canvas");
  const posEl = document.getElementById("hud-pos");
  const lapEl = document.getElementById("hud-lap");
  const trackNameEl = document.getElementById("hud-track-name");
  const sectorEl = document.getElementById("hud-sector");
  const progressFillEl = document.getElementById("hud-progress-fill");
  const fpsEl = document.getElementById("hud-fps");
  const gearEl = document.getElementById("hud-gear");
  const speedEl = document.getElementById("hud-speed");
  const rpmEl = document.getElementById("hud-rpm");
  const nitroDotsEl = document.getElementById("hud-nitro-dots");
  const nitroCountEl = document.getElementById("nitro-count");
  const startLightsEl = document.getElementById("start-lights");
  const lightsLabelEl = document.getElementById("lights-label");
  const toastEl = document.getElementById("race-toast");
  const raceModal = document.getElementById("race-modal");
  const modalIcon = document.getElementById("modal-icon");
  const modalTitle = document.getElementById("modal-title");
  const modalSub = document.getElementById("modal-sub");
  const statPos = document.getElementById("stat-pos");
  const statTime = document.getElementById("stat-time");
  const statTopSpeed = document.getElementById("stat-topspeed");
  const btnResume = document.getElementById("btn-resume");
  const btnRestart = document.getElementById("btn-restart");
  const btnNextTrack = document.getElementById("btn-next-track");
  const btnSound = document.getElementById("btn-sound");
  const btnPause = document.getElementById("btn-pause");

  // 3. Renderer WebGL
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: perfTier === "high",
    powerPreference: "high-performance",
    alpha: false
  });
  renderer.setPixelRatio(getTargetDpr());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.NoToneMapping; // El mapeo ACES se aplica en postprocess.js (Prompt 6)

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 340);
  const reflCamera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.3, 240);

  // Iluminación nocturna base (fría arriba, cálida desde abajo por el asfalto mojado)
  const hemiLight = new THREE.HemisphereLight(0x4b74a8, 0x2e221a, 0.72);
  scene.add(hemiLight);
  const moonLight = new THREE.DirectionalLight(0x9bc5ff, 0.75);
  moonLight.position.set(16, 36, 18);
  scene.add(moonLight);

  // Post-proceso (Prompts 3, 4, 6, 8, 10)
  const post = window.F1PostProcess.createPostProcess(renderer, perfTier);

  // Mundo procedural InstancedMesh + Asfalto mojado + Lluvia (Prompts 1, 2, 3, 5, 7)
  let currentTrackIndex = Math.max(0, Math.min(window.F1World.CIRCUIT_THEMES.length - 1, prefs.selectedTrackIndex));
  let world = window.F1World.createWorld(scene, currentTrackIndex, post.reflRT, perfTier);

  // Estadísticas del piloto
  const pilot = prefs.selectedRider === "ignacio"
    ? { name: "IGNACIO", startNitro: 3, maxNitro: 4, topSpeed: 310, turboSpeed: 378, accel: 1.04, steer: 1.06 }
    : { name: "JOAQUÍN", startNitro: 4, maxNitro: 5, topSpeed: 298, turboSpeed: 368, accel: 1.08, steer: 1.14 };

  // Monoplaza F1 del jugador
  const playerCar = window.F1Cars.createF1Car(prefs.selectedTeam, true, 777);
  scene.add(playerCar.group);

  // 7 Rivales IA de otras escuderías
  const ALL_TEAMS = ["ferrari", "mercedes", "redbull", "mclaren", "aston", "alpine", "williams", "haas"];
  const rivalTeams = ALL_TEAMS.filter((t) => t !== prefs.selectedTeam).slice(0, 7);
  const rivals = [];

  rivalTeams.forEach((teamKey, idx) => {
    const car = window.F1Cars.createF1Car(teamKey, false, 900 + idx * 37);
    scene.add(car.group);
    rivals.push({
      teamKey,
      car,
      x: (idx % 2 === 0 ? -3.0 : 3.0),
      targetX: (idx % 2 === 0 ? -3.0 : 3.0),
      dist: 35 + idx * 32,
      speed: 220 + idx * 8,
      baseSpeed: 238 + idx * 7.5,
      laneTimer: 1.5 + idx * 0.6
    });
  });

  // Estado de carrera
  const TOTAL_LAPS = 3;
  const LAP_DIST = 3600;
  const TOTAL_DIST = TOTAL_LAPS * LAP_DIST;
  const ROAD_HALF = window.F1World.ROAD_WIDTH * 0.5 - 1.65;

  const state = {
    phase: "countdown", // 'countdown' | 'racing' | 'paused' | 'finished'
    countdownTimer: 3.4,
    lastBeepStep: 6,
    raceTime: 0,
    elapsed: 0,
    playerX: 0,
    playerVx: 0,
    dist: 0,
    lap: 1,
    speed: 0, // km/h
    topSpeedReached: 0,
    nitroCount: pilot.startNitro,
    turboTimer: 0,
    miniTurboTimer: 0,
    driftTimer: 0,
    steerAxis: 0,
    curvature: 0,
    position: 8,
    toastTimer: 0,
    frameCount: 0,
    fpsAccum: 0,
    fps: 60,
    reflSkipFrame: 0
  };

  // Inputs (teclado + táctil + gamepad)
  const keys = { left: false, right: false, gas: false, brake: false };

  function showToast(msg, dur) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    state.toastTimer = dur || 1.8;
  }

  function renderNitroDots() {
    nitroDotsEl.innerHTML = "";
    for (let i = 0; i < pilot.maxNitro; i++) {
      const d = document.createElement("div");
      d.className = "nitro-dot" + (i < state.nitroCount ? " active" : "");
      nitroDotsEl.appendChild(d);
    }
    nitroCountEl.textContent = String(state.nitroCount);
  }

  function triggerNitro() {
    if (state.phase !== "racing" || state.nitroCount <= 0 || state.turboTimer > 0.3) return;
    state.nitroCount--;
    state.turboTimer = 2.6;
    renderNitroDots();
    window.F1Audio.playNitro();
    showToast("⚡ ¡NITRO ACTIVADO!", 1.5);
  }

  function formatRaceTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const d = Math.floor((sec % 1) * 10);
    return `${m}:${String(s).padStart(2, "0")}.${d}`;
  }

  function resetRace() {
    state.phase = "countdown";
    state.countdownTimer = 3.2;
    state.lastBeepStep = 6;
    state.raceTime = 0;
    state.playerX = 0;
    state.playerVx = 0;
    state.dist = 0;
    state.lap = 1;
    state.speed = 0;
    state.topSpeedReached = 0;
    state.nitroCount = pilot.startNitro;
    state.turboTimer = 0;
    state.miniTurboTimer = 0;
    state.driftTimer = 0;
    state.steerAxis = 0;
    state.position = 8;

    rivals.forEach((r, idx) => {
      r.x = (idx % 2 === 0 ? -3.1 : 3.1);
      r.targetX = r.x;
      r.dist = 28 + idx * 24;
      r.speed = 0;
      r.laneTimer = 1.4 + idx * 0.5;
    });

    trackNameEl.textContent = world.theme.name.toUpperCase();
    sectorEl.textContent = world.theme.subtitle;
    renderNitroDots();
    raceModal.classList.add("hidden");
    startLightsEl.classList.remove("hidden");
    for (let i = 1; i <= 5; i++) {
      const el = document.getElementById("light-" + i);
      if (el) el.className = "light-dot";
    }
    lightsLabelEl.textContent = "¡PREPÁRATE!";
  }

  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = getTargetDpr();
    camera.aspect = w / h;
    camera.fov = w < h ? 68 : 60;
    camera.updateProjectionMatrix();
    reflCamera.aspect = camera.aspect;
    reflCamera.fov = camera.fov;
    reflCamera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    post.resize(w, h, dpr);
  }
  window.addEventListener("resize", resize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  resize();

  // Controles de Teclado
  window.addEventListener("keydown", (e) => {
    window.F1Audio.unlock();
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = true;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = true;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.gas = true;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.brake = true;
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      e.preventDefault();
      triggerNitro();
    }
    if (e.code === "Escape") togglePause();
  });
  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowUp" || e.code === "KeyW") keys.gas = false;
    if (e.code === "ArrowDown" || e.code === "KeyS") keys.brake = false;
  });

  // Controles Táctiles (Volante deslizable + Pedales)
  const steerPad = document.getElementById("steer-pad");
  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");
  const btnGas = document.getElementById("btn-gas");
  const btnBrake = document.getElementById("btn-brake");
  const btnNitro = document.getElementById("btn-nitro");

  function setSteerButtons(l, r) {
    keys.left = l;
    keys.right = r;
    btnLeft.classList.toggle("pressed", l);
    btnRight.classList.toggle("pressed", r);
  }

  let steerTouchId = null;
  function updateSteerFromClientX(clientX) {
    const rect = steerPad.getBoundingClientRect();
    const mid = rect.left + rect.width * 0.5;
    if (clientX < mid - 6) setSteerButtons(true, false);
    else if (clientX > mid + 6) setSteerButtons(false, true);
    else setSteerButtons(false, false);
  }

  steerPad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    window.F1Audio.unlock();
    steerTouchId = e.pointerId;
    steerPad.setPointerCapture(e.pointerId);
    updateSteerFromClientX(e.clientX);
  });
  steerPad.addEventListener("pointermove", (e) => {
    if (e.pointerId !== steerTouchId) return;
    updateSteerFromClientX(e.clientX);
  });
  const endSteer = (e) => {
    if (e.pointerId !== steerTouchId) return;
    steerTouchId = null;
    setSteerButtons(false, false);
  };
  steerPad.addEventListener("pointerup", endSteer);
  steerPad.addEventListener("pointercancel", endSteer);

  function bindHold(el, onDown, onUp) {
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      window.F1Audio.unlock();
      el.classList.add("pressed");
      el.setPointerCapture(e.pointerId);
      onDown();
    });
    const release = () => {
      el.classList.remove("pressed");
      onUp();
    };
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
  }

  bindHold(btnGas, () => { keys.gas = true; }, () => { keys.gas = false; });
  bindHold(btnBrake, () => { keys.brake = true; }, () => { keys.brake = false; });
  btnNitro.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    window.F1Audio.unlock();
    triggerNitro();
  });

  btnSound.addEventListener("click", () => {
    window.F1Audio.unlock();
    const m = window.F1Audio.toggleMute();
    btnSound.textContent = m ? "🔇" : "🔊";
  });

  function togglePause() {
    if (state.phase === "racing") {
      state.phase = "paused";
      modalIcon.textContent = "⏸️";
      modalTitle.textContent = "PAUSA";
      modalSub.textContent = `${world.theme.name} · ${pilot.name}`;
      statPos.textContent = state.position + "°";
      statTime.textContent = formatRaceTime(state.raceTime);
      statTopSpeed.textContent = Math.round(state.topSpeedReached) + " km/h";
      btnResume.classList.remove("hidden");
      raceModal.classList.remove("hidden");
    } else if (state.phase === "paused") {
      state.phase = "racing";
      raceModal.classList.add("hidden");
    }
  }

  btnPause.addEventListener("click", togglePause);
  btnResume.addEventListener("click", togglePause);
  btnRestart.addEventListener("click", resetRace);
  btnNextTrack.addEventListener("click", () => {
    currentTrackIndex = (currentTrackIndex + 1) % window.F1World.CIRCUIT_THEMES.length;
    try {
      const p = loadPrefs();
      p.selectedTrackIndex = currentTrackIndex;
      localStorage.setItem(RACE_PREFS_KEY, JSON.stringify(p));
    } catch (_) {}
    window.location.href = `./?track=${currentTrackIndex}&team=${encodeURIComponent(prefs.selectedTeam)}&rider=${encodeURIComponent(prefs.selectedRider)}`;
  });

  // Poll Bluetooth Gamepad
  function pollGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && pads[0];
    if (!gp) return null;
    const axisX = Math.abs(gp.axes[0] || 0) > 0.16 ? gp.axes[0] : 0;
    const gas = (gp.buttons[7] && gp.buttons[7].value > 0.2) || (gp.buttons[0] && gp.buttons[0].pressed);
    const brake = (gp.buttons[6] && gp.buttons[6].value > 0.2) || (gp.buttons[1] && gp.buttons[1].pressed);
    const nitro = (gp.buttons[2] && gp.buttons[2].pressed) || (gp.buttons[3] && gp.buttons[3].pressed);
    return { axisX, gas, brake, nitro };
  }

  // Exponer telemetría de los 10 prompts para pruebas y verificación (Prompt 10)
  window.__F1_3D_PERF__ = () => ({
    tier: perfTier,
    fps: Math.round(state.fps),
    pixelRatio: renderer.getPixelRatio(),
    canvasW: renderer.domElement.width,
    canvasH: renderer.domElement.height,
    reflW: post.reflRT.width,
    reflH: post.reflRT.height,
    hdrHalfFloat: post.supportsHalfFloat,
    instancedPieces: world.totalInstancedPieces,
    track: world.theme.name,
    weather: world.theme.weather,
    team: prefs.selectedTeam,
    pilot: pilot.name,
    phase: state.phase,
    speed: Math.round(state.speed),
    position: state.position,
    lap: state.lap
  });

  resetRace();

  // 4. Loop Principal
  let lastNow = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const rawDt = (now - lastNow) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastNow = now;
    state.elapsed += dt;

    // Medidor FPS (Prompt 10)
    state.frameCount++;
    state.fpsAccum += rawDt;
    if (state.fpsAccum >= 0.6) {
      state.fps = state.frameCount / state.fpsAccum;
      state.frameCount = 0;
      state.fpsAccum = 0;
      fpsEl.textContent = `${Math.round(state.fps)} FPS · ${perfTier.toUpperCase()}`;
    }

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) toastEl.classList.add("hidden");
    }

    const gp = pollGamepad();
    if (gp && gp.nitro) triggerNitro();

    // Fase Semáforo de Largada
    if (state.phase === "countdown") {
      state.countdownTimer -= dt;
      const lit = Math.min(5, Math.max(0, Math.ceil((3.2 - state.countdownTimer) / 0.52)));
      if (lit !== state.lastBeepStep && lit >= 1 && lit <= 5) {
        state.lastBeepStep = lit;
        window.F1Audio.playBeep(false);
        for (let i = 1; i <= 5; i++) {
          const dot = document.getElementById("light-" + i);
          if (dot) dot.classList.toggle("on", i <= lit);
        }
      }
      if (state.countdownTimer <= 0) {
        state.phase = "racing";
        window.F1Audio.playBeep(true);
        for (let i = 1; i <= 5; i++) {
          const dot = document.getElementById("light-" + i);
          if (dot) {
            dot.classList.remove("on");
            dot.classList.add("go");
          }
        }
        lightsLabelEl.textContent = "¡LARGADA!";
        setTimeout(() => startLightsEl.classList.add("hidden"), 750);
      }
    }

    // Fase Carrera Activa
    if (state.phase === "racing") {
      state.raceTime += dt;
      const gasPressed = keys.gas || (gp && gp.gas);
      const brakePressed = keys.brake || (gp && gp.brake);
      let rawSteer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      if (gp && gp.axisX !== 0) rawSteer = gp.axisX;

      state.steerAxis += (rawSteer - state.steerAxis) * Math.min(1, dt * 11);

      // Curvatura dinámica del circuito chileno
      const theme = world.theme;
      const targetCurve = Math.sin(state.dist * theme.curveFreq) * theme.curveAmp +
                          Math.sin(state.dist * theme.curveFreq * 2.3) * theme.curveAmp * 0.45;
      state.curvature += (targetCurve - state.curvature) * Math.min(1, dt * 2.5);

      // Aceleración, frenado, nitro y drift mini-turbo
      const boosting = state.turboTimer > 0 || state.miniTurboTimer > 0;
      if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
      if (state.miniTurboTimer > 0) state.miniTurboTimer = Math.max(0, state.miniTurboTimer - dt);

      const maxV = boosting ? pilot.turboSpeed : pilot.topSpeed;
      if (gasPressed || boosting) {
        const accelRate = (boosting ? 260 : 145) * pilot.accel;
        state.speed = Math.min(maxV, state.speed + accelRate * dt);
      } else if (brakePressed) {
        state.speed = Math.max(0, state.speed - 250 * dt);
      } else {
        // Desaceleración natural suave
        state.speed = Math.max(0, state.speed - 58 * dt);
      }

      if (state.speed > state.topSpeedReached) state.topSpeedReached = state.speed;

      // Dirección suave sin tirones + Drift Mini-Turbo
      const speedFrac = Math.min(1, state.speed / 120);
      const steerForce = state.steerAxis * 13.8 * pilot.steer * speedFrac;
      const curvePush = -state.curvature * (state.speed / 280) * 3.4;
      state.playerVx += ((steerForce + curvePush) - state.playerVx) * Math.min(1, dt * 9.5);
      state.playerX += state.playerVx * dt;

      if (Math.abs(state.playerX) > ROAD_HALF) {
        state.playerX = Math.sign(state.playerX) * ROAD_HALF;
        state.playerVx *= -0.2;
        state.speed *= 0.992;
      }

      // Acumular drift para Mini-Turbo
      if (Math.abs(state.steerAxis) > 0.72 && state.speed > 190) {
        state.driftTimer += dt;
        if (state.driftTimer >= 1.15) {
          state.driftTimer = 0;
          state.miniTurboTimer = 1.25;
          window.F1Audio.playMiniTurbo();
          showToast("🔥 ¡DRIFT MINI-TURBO!", 1.3);
        }
      } else {
        state.driftTimer = Math.max(0, state.driftTimer - dt * 1.5);
      }

      // Avanzar distancia en pista (km/h -> unidades 3D/s)
      const worldUnitsPerSec = state.speed * 0.34;
      state.dist += worldUnitsPerSec * dt;

      // Verificar vuelta y meta
      const newLap = Math.min(TOTAL_LAPS, Math.floor(state.dist / LAP_DIST) + 1);
      if (newLap > state.lap) {
        state.lap = newLap;
        window.F1Audio.playLap();
        if (state.nitroCount < pilot.maxNitro) {
          state.nitroCount++;
          renderNitroDots();
        }
        showToast(state.lap === TOTAL_LAPS ? "🏁 ¡ÚLTIMA VUELTA! +1 NITRO" : `🏁 ¡VUELTA ${state.lap}/${TOTAL_LAPS}! +1 NITRO`, 2.0);
      }

      if (state.dist >= TOTAL_DIST) {
        state.phase = "finished";
        window.F1Audio.playFinish();
        modalIcon.textContent = state.position === 1 ? "🏆" : state.position <= 3 ? "🥈" : "🏁";
        modalTitle.textContent = state.position === 1 ? "¡VICTORIA EN CHILE!" : "¡CARRERA COMPLETADA!";
        modalSub.textContent = `${world.theme.name} · ${pilot.name}`;
        statPos.textContent = state.position + "°";
        statTime.textContent = formatRaceTime(state.raceTime);
        statTopSpeed.textContent = Math.round(state.topSpeedReached) + " km/h";
        btnResume.classList.add("hidden");
        raceModal.classList.remove("hidden");
      }

      // Actualizar 7 Rivales IA + colisiones suaves + posición en carrera
      let aheadCount = 0;
      rivals.forEach((r, idx) => {
        // Rubber-banding suave para carreras emocionantes
        const gap = r.dist - state.dist;
        const desiredSpd = r.baseSpeed + (gap < -120 ? 28 : gap > 140 ? -24 : 0);
        r.speed += (desiredSpd - r.speed) * Math.min(1, dt * 2.2);
        r.dist += r.speed * 0.34 * dt;

        r.laneTimer -= dt;
        if (r.laneTimer <= 0) {
          r.laneTimer = 2.0 + Math.random() * 2.5;
          r.targetX = (Math.random() - 0.5) * (ROAD_HALF * 1.6);
        }
        r.x += (r.targetX - r.x) * Math.min(1, dt * 2.6);

        if (r.dist > state.dist) aheadCount++;

        // Posición 3D relativa al jugador (adelante es -Z)
        const relZ = -(r.dist - state.dist);
        const visible = relZ > -230 && relZ < 28;
        r.car.group.visible = visible;
        if (visible) {
          const curveOff = state.curvature * Math.max(0, -relZ) * Math.max(0, -relZ) * 0.00055;
          r.car.group.position.set(r.x + curveOff, 0, relZ);
          r.car.group.rotation.y = (r.x - r.targetX) * 0.04;
          r.car.wheels.forEach((w) => { w.rotation.x -= r.speed * 0.08 * dt; });

          // Colisión suave con el jugador
          if (Math.abs(relZ) < 4.3 && Math.abs(r.x - state.playerX) < 2.15) {
            const push = state.playerX >= r.x ? 1 : -1;
            state.playerX = Math.max(-ROAD_HALF, Math.min(ROAD_HALF, state.playerX + push * 0.45));
            state.speed *= 0.90;
            window.F1Audio.playBump();
          }
        }
      });
      state.position = aheadCount + 1;
    } else if (state.phase === "countdown") {
      // Posicionar rivales en grilla delante del jugador durante el semáforo
      rivals.forEach((r) => {
        const relZ = -(r.dist - state.dist);
        r.car.group.visible = relZ > -220 && relZ < 20;
        r.car.group.position.set(r.x, 0, relZ);
      });
    }

    // Animar carro F1 del jugador
    playerCar.group.position.set(state.playerX, 0, 0);
    playerCar.group.rotation.y = -state.steerAxis * 0.14;
    playerCar.group.rotation.z = -state.steerAxis * 0.05;
    playerCar.wheels.forEach((w) => { w.rotation.x -= state.speed * 0.09 * dt; });

    const isBoosting = state.turboTimer > 0 || state.miniTurboTimer > 0;
    playerCar.flameL.visible = isBoosting;
    playerCar.flameR.visible = isBoosting;
    if (isBoosting) {
      const fScale = 0.85 + Math.sin(state.elapsed * 42) * 0.25;
      playerCar.flameL.scale.set(1, 1, fScale);
      playerCar.flameR.scale.set(1, 1, fScale);
    }

    // Luz de freno más intensa cuando frena
    const brakeIntensity = keys.brake ? 5.2 : 2.8;
    playerCar.tailLedMat.color.setRGB(brakeIntensity, 0.18, 0.10);

    // Cámara trasera cinematográfica (un poco más baja y cercana al asfalto mojado para lucir los reflejos)
    const speedNorm = Math.min(1.0, state.speed / pilot.turboSpeed);
    const camTargetX = state.playerX * 0.72;
    const camY = 3.15 + (isBoosting ? -0.18 : 0);
    const camZ = 7.45 + speedNorm * 0.65;
    camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 8);
    camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 6);
    camera.position.z += (camZ - camera.position.z) * Math.min(1, dt * 6);
    camera.lookAt(state.playerX * 0.45 + state.curvature * 2.5, 1.35, -24);

    // Actualizar mundo procedural, asfalto, faroles y lluvia
    world.update(dt, state.elapsed, state.dist, speedNorm, state.curvature, playerCar.group.position);

    // Actualizar audio motor F1 y clima de la localidad
    window.F1Audio.updateEngine(state.speed, pilot.topSpeed, isBoosting, state.phase !== "racing", world.theme.weather);

    // Actualizar HUD
    const kmh = Math.round(state.speed);
    speedEl.textContent = String(kmh);
    const gear = kmh < 5 ? "N" : String(Math.min(8, Math.max(1, Math.floor((kmh / pilot.topSpeed) * 7.4) + 1)));
    gearEl.textContent = gear;
    rpmEl.style.width = Math.min(100, Math.round((kmh / pilot.turboSpeed) * 100)) + "%";
    posEl.innerHTML = `P${state.position}<small>/8</small>`;
    lapEl.innerHTML = `${state.lap}<small>/${TOTAL_LAPS}</small>`;
    progressFillEl.style.width = Math.min(100, (state.dist / TOTAL_DIST) * 100).toFixed(1) + "%";

    // Prompt 3 & 10: Renderizar reflejo planar (cámara espejada bajo y=0 a 1/2 res; cada 2 frames en low)
    const renderRefl = perfTier !== "low" || ((state.reflSkipFrame++ % 2) === 0);
    if (renderRefl) {
      world.roadMesh.visible = false;
      world.rainLines.visible = false;
      reflCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
      reflCamera.up.set(0, 1, 0);
      reflCamera.lookAt(state.playerX * 0.45 + state.curvature * 2.5, -1.35, -24);
      renderer.setRenderTarget(post.reflRT);
      renderer.render(scene, reflCamera);
      world.roadMesh.visible = true;
      world.rainLines.visible = true;
    }

    // Prompts 4, 6, 8: Post-proceso completo (HDR Bloom + Motion Blur Radial + ACES Color Grading + Viñeta + Grano)
    post.render(scene, camera, state.phase === "racing" ? speedNorm : 0, state.elapsed);
  }

  requestAnimationFrame(animate);
})();
