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
  const hudEl = document.getElementById("hud");
  const posEl = document.getElementById("hud-pos");
  const lapEl = document.getElementById("hud-lap");
  const trackNameEl = document.getElementById("hud-track-name");
  const sectorEl = document.getElementById("hud-sector");
  const progressFillEl = document.getElementById("hud-progress-fill");
  const fpsEl = document.getElementById("hud-fps");
  const gearEl = document.getElementById("hud-gear");
  const speedEl = document.getElementById("hud-speed");
  const rpmEl = document.getElementById("hud-rpm");
  const rpmNumEl = document.getElementById("hud-rpm-num");
  const nitroDotsEl = document.getElementById("hud-nitro-dots");
  const nitroCountEl = document.getElementById("nitro-count");
  const towerRowsEl = document.getElementById("f1-tower-rows");
  const lapBannerEl = document.getElementById("lap-banner");
  const lapBannerTagEl = document.getElementById("lap-banner-tag");
  const lapBannerMainEl = document.getElementById("lap-banner-main");
  const lapBannerSubEl = document.getElementById("lap-banner-sub");
  const finishFlashEl = document.getElementById("finish-flash");
  const startLightsEl = document.getElementById("start-lights");
  const lightsLabelEl = document.getElementById("lights-label");
  const toastEl = document.getElementById("race-toast");
  const victoryBroadcastEl = document.getElementById("victory-broadcast");
  const vbCamLabelEl = document.getElementById("vb-cam-label");
  const vbTeamStripeEl = document.getElementById("vb-team-stripe");
  const vbTrackKickerEl = document.getElementById("vb-track-kicker");
  const vbWinnerNameEl = document.getElementById("vb-winner-name");
  const btnSkipVictory = document.getElementById("btn-skip-victory");
  const btnReplayVictory = document.getElementById("btn-replay-victory");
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

  // Mundo procedural InstancedMesh + Asfalto + Clima real + Pórtico de Meta
  let currentTrackIndex = Math.max(0, Math.min(window.F1World.CIRCUIT_THEMES.length - 1, prefs.selectedTrackIndex));
  let world = window.F1World.createWorld(scene, currentTrackIndex, post.reflRT, perfTier);

  // Metadatos oficiales estilo F1 TV para la Torre de Posiciones
  const F1_TEAM_META = {
    ferrari:  { code: "LEC", color: "#ef4444" },
    mercedes: { code: "RUS", color: "#00d2be" },
    redbull:  { code: "VER", color: "#3671c6" },
    mclaren:  { code: "NOR", color: "#ff8000" },
    aston:    { code: "ALO", color: "#229971" },
    alpine:   { code: "GAS", color: "#0090ff" },
    williams: { code: "ALB", color: "#64c4ff" },
    haas:     { code: "OCO", color: "#cbd5e1" }
  };

  // Estadísticas del piloto
  const pilot = prefs.selectedRider === "ignacio"
    ? { name: "IGNACIO", code: "IGN", startNitro: 3, maxNitro: 4, topSpeed: 310, turboSpeed: 378, accel: 1.04, steer: 1.06 }
    : { name: "JOAQUÍN", code: "JOA", startNitro: 4, maxNitro: 5, topSpeed: 298, turboSpeed: 368, accel: 1.08, steer: 1.14 };

  const playerTeamColor = (F1_TEAM_META[prefs.selectedTeam] || F1_TEAM_META.ferrari).color;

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
    const meta = F1_TEAM_META[teamKey] || { code: "RIV", color: "#94a3b8" };
    rivals.push({
      teamKey,
      code: meta.code,
      teamColor: meta.color,
      car,
      x: (idx % 2 === 0 ? -2.9 : 2.9),
      targetX: (idx % 2 === 0 ? -2.9 : 2.9),
      dist: -4 - idx * 3.0,
      speed: 0,
      baseSpeed: 232 + idx * 7.2,
      laneTimer: 1.5 + idx * 0.6
    });
  });

  // Crear las 8 filas persistentes de la Torre Lateral F1 TV (cero recreación de DOM por frame)
  const towerRowEls = [];
  if (towerRowsEl) {
    towerRowsEl.innerHTML = "";
    for (let i = 0; i < 8; i++) {
      const row = document.createElement("div");
      row.className = "tower-row";
      row.innerHTML = `<span class="t-pos">${i + 1}</span><span class="t-team"></span><span class="t-code">---</span><span class="t-gap">+0.0s</span>`;
      towerRowsEl.appendChild(row);
      towerRowEls.push({
        row,
        pos: row.querySelector(".t-pos"),
        team: row.querySelector(".t-team"),
        code: row.querySelector(".t-code"),
        gap: row.querySelector(".t-gap")
      });
    }
  }

  // Fuegos artificiales HDR y flashes fotográficos de tribunas para la Vuelta de Honor del Ganador
  function createVictoryFx(parentScene) {
    const group = new THREE.Group();
    group.visible = false;
    parentScene.add(group);

    const sparkPalette = [
      new THREE.Color(3.6, 2.8, 0.45), // Oro campeón HDR
      new THREE.Color(3.2, 3.2, 3.4),  // Blanco destello
      new THREE.Color(3.6, 0.45, 0.35), // Rojo chileno
      new THREE.Color(0.45, 2.2, 3.8)  // Azul eléctrico chileno
    ];
    const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const bursts = [];

    for (let b = 0; b < 2; b++) {
      const particles = [];
      const mat = new THREE.MeshBasicMaterial({
        color: sparkPalette[b % sparkPalette.length].clone(),
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      for (let p = 0; p < 18; p++) {
        const m = new THREE.Mesh(sparkGeo, mat);
        group.add(m);
        const theta = (p / 18) * Math.PI * 2 + (b * 0.3);
        const elev = 0.25 + (p % 3) * 0.34;
        const spd = 4.5 + (p % 4) * 1.4;
        particles.push({
          mesh: m,
          vx: Math.cos(theta) * Math.cos(elev) * spd,
          vy: Math.sin(elev) * spd + 3.6,
          vz: Math.sin(theta) * Math.cos(elev) * spd
        });
      }
      bursts.push({
        side: b === 0 ? -1 : 1,
        age: b * 0.75,
        period: 1.55,
        originX: (b === 0 ? -7.2 : 7.2),
        originY: 5.8 + b * 1.1,
        originZ: 14 + b * 6,
        colorIdx: b,
        mat,
        particles
      });
    }

    // Flashes de cámaras de miles de fanáticos en ambas tribunas laterales
    const flashGeo = new THREE.SphereGeometry(0.24, 6, 6);
    const flashes = [];
    for (let i = 0; i < 16; i++) {
      const fMat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(3.8, 3.7, 3.4),
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const fm = new THREE.Mesh(flashGeo, fMat);
      group.add(fm);
      const side = i % 2 === 0 ? -1 : 1;
      flashes.push({
        mesh: fm,
        mat: fMat,
        relX: side * (9.6 + (i % 4) * 1.8),
        relY: 1.5 + ((i * 3) % 5) * 0.85,
        relZ: 4.5 + i * 2.1,
        phase: i * 1.37
      });
    }

    function update(dt, elapsed, carX, carZ) {
      for (let b = 0; b < bursts.length; b++) {
        const br = bursts[b];
        br.age += dt;
        if (br.age >= br.period) {
          br.age = 0;
          br.colorIdx = (br.colorIdx + 1) % sparkPalette.length;
          br.mat.color.copy(sparkPalette[br.colorIdx]);
          br.originX = br.side * (6.2 + Math.random() * 3.8);
          br.originY = 5.2 + Math.random() * 2.6;
          br.originZ = 11 + Math.random() * 13;
          if (window.F1Audio && window.F1Audio.playFireworkPop) {
            window.F1Audio.playFireworkPop();
          }
        }
        const t = br.age;
        const fade = Math.max(0, 1 - t / br.period);
        br.mat.opacity = fade;
        const s = 0.4 + fade * 0.9;
        for (let p = 0; p < br.particles.length; p++) {
          const pt = br.particles[p];
          pt.mesh.position.set(
            carX * 0.35 + br.originX + pt.vx * t,
            Math.max(0.3, br.originY + pt.vy * t - 4.9 * t * t),
            carZ + br.originZ + pt.vz * t
          );
          pt.mesh.scale.setScalar(s);
        }
      }

      for (let i = 0; i < flashes.length; i++) {
        const fl = flashes[i];
        const pulse = Math.sin(elapsed * 14.0 + fl.phase) * Math.sin(elapsed * 5.3 + fl.phase * 1.7);
        const on = pulse > 0.78 ? (pulse - 0.78) * 4.5 : 0;
        fl.mat.opacity = Math.min(1, on);
        fl.mesh.position.set(fl.relX, fl.relY, carZ + fl.relZ);
        fl.mesh.scale.setScalar(0.6 + on * 1.1);
      }
    }

    return { group, update };
  }

  const victoryFx = createVictoryFx(scene);

  // Estado de carrera
  const TOTAL_LAPS = 3;
  const LAP_DIST = 3600;
  const TOTAL_DIST = TOTAL_LAPS * LAP_DIST;
  const ROAD_HALF = window.F1World.ROAD_WIDTH * 0.5 - 1.15;
  const KERB_START = window.F1World.ROAD_WIDTH * 0.5 - 2.25;
  const VICTORY_CAR_Z = -125; // Centro del tramo 3D iluminado para tomas frontales de TV sin cortes de horizonte

  const state = {
    phase: "countdown", // 'countdown' | 'racing' | 'finishing' | 'victory_lap' | 'paused' | 'finished'
    countdownTimer: 3.4,
    lastBeepStep: 6,
    raceTime: 0,
    lapStartTime: 0,
    finishingTimer: 0,
    victoryElapsed: 0,
    victoryDuration: 7.8,
    victoryWaveMode: "drive",
    victoryCamCut: 0,
    lapBannerTimer: 0,
    towerTimer: 0,
    elapsed: 0,
    playerX: 0,
    dist: -25,
    lap: 1,
    speed: 0, // km/h
    prevSpeed: 0,
    topSpeedReached: 0,
    cornerLoad: 0,
    nitroCount: pilot.startNitro,
    turboTimer: 0,
    miniTurboTimer: 0,
    driftTimer: 0,
    driftDir: 0,
    steerAxis: 0,
    curveNear: 0,
    curveFar: 0,
    camRoll: 0,
    onKerb: false,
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

  function showLapBanner(tag, mainText, subText, dur) {
    if (!lapBannerEl) return;
    lapBannerTagEl.textContent = tag;
    lapBannerMainEl.textContent = mainText;
    lapBannerSubEl.textContent = subText;
    lapBannerEl.classList.remove("hidden");
    state.lapBannerTimer = dur || 3.2;

    if (finishFlashEl) {
      finishFlashEl.classList.add("active");
      setTimeout(() => finishFlashEl.classList.remove("active"), 90);
    }
  }

  function updateTimingTower() {
    if (!towerRowEls.length) return;
    const entries = [
      { isPlayer: true, code: pilot.code, color: playerTeamColor, dist: state.dist }
    ];
    for (let i = 0; i < rivals.length; i++) {
      const r = rivals[i];
      entries.push({ isPlayer: false, code: r.code, color: r.teamColor, dist: r.dist });
    }
    entries.sort((a, b) => b.dist - a.dist);

    // Escala de conversión distancia -> segundos de diferencia (~95 unidades/seg a ritmo de carrera F1)
    const refUnitsPerSec = Math.max(68, (state.speed > 110 ? state.speed * 0.7 + 80 : 255) * 0.36);

    for (let i = 0; i < towerRowEls.length; i++) {
      const el = towerRowEls[i];
      const item = entries[i];
      if (!item) continue;
      el.row.className = "tower-row" + (item.isPlayer ? " is-player" : "") + (i === 0 ? " is-p1" : "");
      el.pos.textContent = String(i + 1);
      el.team.style.background = item.color;
      el.code.textContent = item.code;

      if (item.isPlayer) {
        state.position = i + 1;
        el.gap.textContent = i === 0 ? "LÍDER" : "TÚ";
        el.gap.className = "t-gap gap-self";
      } else {
        const deltaSec = (state.dist - item.dist) / refUnitsPerSec;
        if (deltaSec < 0) {
          // Competidor adelante tuyo: diferencia negativa en rojo suave (-0.45s)
          el.gap.textContent = deltaSec.toFixed(2) + "s";
          el.gap.className = "t-gap gap-ahead";
        } else {
          // Competidor detrás tuyo: ventaja positiva en verde (+0.62s)
          el.gap.textContent = "+" + deltaSec.toFixed(2) + "s";
          el.gap.className = "t-gap gap-behind";
        }
      }
    }
  }

  function openFinishModal() {
    state.phase = "finished";
    state.victoryWaveMode = "drive";
    if (lapBannerEl) lapBannerEl.classList.add("hidden");
    if (victoryBroadcastEl) victoryBroadcastEl.classList.add("hidden");
    if (hudEl) hudEl.classList.remove("victory-hidden");
    victoryFx.group.visible = false;
    playerCar.group.position.z = 0;
    window.F1Cars.poseDriver(playerCar, "drive", state.elapsed, 0, 1);

    modalIcon.textContent = state.position === 1 ? "🏆" : state.position <= 3 ? "🥈" : "🏁";
    modalTitle.textContent = state.position === 1 ? "¡VICTORIA EN CHILE!" : "¡CARRERA COMPLETADA!";
    modalSub.textContent = `${world.theme.name} · ${pilot.name}`;
    statPos.textContent = state.position + "°";
    statTime.textContent = formatRaceTime(state.raceTime);
    statTopSpeed.textContent = Math.round(state.topSpeedReached) + " km/h";
    btnResume.classList.add("hidden");
    if (btnReplayVictory) {
      btnReplayVictory.classList.toggle("hidden", state.position !== 1);
    }
    raceModal.classList.remove("hidden");
  }

  function startVictoryLap() {
    state.phase = "victory_lap";
    state.victoryElapsed = 0;
    state.victoryDuration = 7.8;
    state.victoryCamCut = 0;
    state.victoryWaveMode = "wave_left";
    state.onKerb = false;
    state.turboTimer = 0;
    state.miniTurboTimer = 0;
    state.driftTimer = 0;
    state.speed = Math.min(135, Math.max(98, state.speed * 0.45));

    if (lapBannerEl) lapBannerEl.classList.add("hidden");
    raceModal.classList.add("hidden");
    if (hudEl) hudEl.classList.add("victory-hidden");
    if (vbTeamStripeEl) vbTeamStripeEl.style.background = playerTeamColor;
    if (vbTrackKickerEl) vbTrackKickerEl.textContent = `GANADOR · ${world.theme.name.toUpperCase()}`;
    if (vbWinnerNameEl) vbWinnerNameEl.textContent = `${pilot.name} · ${playerCar.preset.name.toUpperCase()}`;
    if (vbCamLabelEl) vbCamLabelEl.textContent = "🎥 CAM 1 · TRIBUNA IZQUIERDA";
    if (victoryBroadcastEl) victoryBroadcastEl.classList.remove("hidden");

    rivals.forEach((r) => { r.car.group.visible = false; });
    victoryFx.group.visible = true;
  }

  function resetRace() {
    state.phase = "countdown";
    state.countdownTimer = 3.2;
    state.lastBeepStep = 6;
    state.raceTime = 0;
    state.lapStartTime = 0;
    state.finishingTimer = 0;
    state.victoryElapsed = 0;
    state.victoryWaveMode = "drive";
    state.victoryCamCut = 0;
    state.lapBannerTimer = 0;
    state.towerTimer = 0;
    state.playerX = -2.8; // Cajón P8 en la grilla oficial FIA
    state.dist = -30;     // 30 m detrás del Pórtico Monumental de Largada y Meta (s = 0)
    state.lap = 1;
    state.speed = 0;
    state.prevSpeed = 0;
    state.topSpeedReached = 0;
    state.cornerLoad = 0;
    state.nitroCount = pilot.startNitro;
    state.turboTimer = 0;
    state.miniTurboTimer = 0;
    state.driftTimer = 0;
    state.driftDir = 0;
    state.steerAxis = 0;
    state.curveNear = world.sampleCurve(0);
    state.curveFar = world.sampleCurve(85) - state.curveNear;
    state.camRoll = 0;
    state.onKerb = false;
    state.position = 8;

    victoryFx.group.visible = false;
    playerCar.group.position.z = 0;
    window.F1Cars.poseDriver(playerCar, "drive", 0, 0, 1);

    // Alinear los 7 rivales en los cajones P1..P7 delante tuyo y justo detrás de la línea de largada (s = 0)
    rivals.forEach((r, idx) => {
      // idx=6 es Pole Position (s = -4.5), idx=0 es P7 (s = -25.5)
      const gridRank = 7 - idx; // 7..1
      r.x = (gridRank % 2 === 1 ? 2.8 : -2.8);
      r.targetX = r.x;
      r.dist = -3.5 - (gridRank - 1) * 3.6;
      r.speed = 0;
      r.laneTimer = 1.4 + idx * 0.45;
    });

    trackNameEl.textContent = world.theme.name.toUpperCase();
    sectorEl.textContent = world.theme.subtitle;
    renderNitroDots();
    updateTimingTower();
    if (lapBannerEl) lapBannerEl.classList.add("hidden");
    if (victoryBroadcastEl) victoryBroadcastEl.classList.add("hidden");
    if (hudEl) hudEl.classList.remove("victory-hidden");
    if (btnReplayVictory) btnReplayVictory.classList.add("hidden");
    raceModal.classList.add("hidden");
    startLightsEl.classList.remove("hidden");
    for (let i = 1; i <= 5; i++) {
      const el = document.getElementById("light-" + i);
      if (el) el.className = "light-dot";
    }
    lightsLabelEl.textContent = "¡PREPÁRATE!";
  }

  let baseFov = 60;
  function resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = getTargetDpr();
    baseFov = w < h ? 66 : 58;
    camera.aspect = w / h;
    camera.fov = baseFov;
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

  // Controles Táctiles (Toque directo en ⬅️ / ➡️ + deslizamiento continuo entre ambos)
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
    if (clientX < mid - 2) setSteerButtons(true, false);
    else if (clientX > mid + 2) setSteerButtons(false, true);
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
      if (btnReplayVictory) btnReplayVictory.classList.add("hidden");
      raceModal.classList.remove("hidden");
    } else if (state.phase === "paused") {
      state.phase = "racing";
      raceModal.classList.add("hidden");
    }
  }

  btnPause.addEventListener("click", togglePause);
  btnResume.addEventListener("click", togglePause);
  btnRestart.addEventListener("click", resetRace);
  if (btnSkipVictory) {
    btnSkipVictory.addEventListener("click", () => {
      window.F1Audio.unlock();
      openFinishModal();
    });
  }
  if (btnReplayVictory) {
    btnReplayVictory.addEventListener("click", () => {
      window.F1Audio.unlock();
      startVictoryLap();
    });
  }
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
    const axisX = Math.abs(gp.axes[0] || 0) > 0.14 ? gp.axes[0] : 0;
    const gas = (gp.buttons[7] && gp.buttons[7].value > 0.2) || (gp.buttons[0] && gp.buttons[0].pressed);
    const brake = (gp.buttons[6] && gp.buttons[6].value > 0.2) || (gp.buttons[1] && gp.buttons[1].pressed);
    const nitro = (gp.buttons[2] && gp.buttons[2].pressed) || (gp.buttons[3] && gp.buttons[3].pressed);
    return { axisX, gas, brake, nitro };
  }

  // Exponer telemetría de los 10 prompts + bioma, curvas y vuelta de honor para verificación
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
    biome: world.theme.biome,
    weather: world.theme.weather,
    curveNear: Number(state.curveNear.toFixed(3)),
    curveFar: Number(state.curveFar.toFixed(3)),
    playerX: Number(state.playerX.toFixed(2)),
    team: prefs.selectedTeam,
    pilot: pilot.name,
    phase: state.phase,
    victoryWaveMode: state.victoryWaveMode,
    victoryCamCut: state.victoryCamCut,
    speed: Math.round(state.speed),
    position: state.position,
    lap: state.lap
  });

  window.__F1_3D_TEST_CORNER__ = (distVal, speedVal, steerVal) => {
    startLightsEl.classList.add("hidden");
    state.phase = "racing";
    state.dist = typeof distVal === "number" ? distVal : 250;
    state.speed = typeof speedVal === "number" ? speedVal : 280;
    state.prevSpeed = state.speed;
    state.curveNear = world.sampleCurve(state.dist + 8);
    state.curveFar = world.sampleCurve(state.dist + 95) - state.curveNear;
    state.steerAxis = typeof steerVal === "number" ? steerVal : Math.sign(state.curveNear) * 0.75;
    keys.gas = true;
    keys.right = state.steerAxis > 0.1;
    keys.left = state.steerAxis < -0.1;
  };

  window.__F1_3D_TEST_VICTORY__ = (atSec) => {
    startLightsEl.classList.add("hidden");
    state.position = 1;
    state.lap = TOTAL_LAPS;
    state.dist = TOTAL_DIST + 18;
    state.raceTime = 104.2;
    state.topSpeedReached = 358;
    state.curveNear = 0;
    state.curveFar = 0;
    startVictoryLap();
    if (typeof atSec === "number") {
      state.victoryElapsed = atSec;
      const mode = atSec < 2.6 ? "wave_left" : atSec < 5.2 ? "wave_right" : "wave_both";
      state.victoryWaveMode = mode;
      window.F1Cars.poseDriver(playerCar, mode, state.elapsed + atSec, 0, 1.0);
    }
  };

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
    if (state.lapBannerTimer > 0) {
      state.lapBannerTimer -= dt;
      if (state.lapBannerTimer <= 0 && lapBannerEl) lapBannerEl.classList.add("hidden");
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
        state.lapStartTime = 0;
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

    // Fase Carrera Activa o Cruce triunfal bajo el Pórtico de Meta
    if (state.phase === "racing" || state.phase === "finishing") {
      if (state.phase === "racing") state.raceTime += dt;
      state.prevSpeed = state.speed;

      const isFinishing = state.phase === "finishing";
      const gasPressed = isFinishing ? true : (keys.gas || (gp && gp.gas));
      const brakePressed = isFinishing ? false : (keys.brake || (gp && gp.brake));
      let rawSteer = isFinishing ? 0 : ((keys.right ? 1 : 0) - (keys.left ? 1 : 0));
      if (!isFinishing && gp && gp.axisX !== 0) rawSteer = gp.axisX;

      // Dirección directa sin doble retardo
      const steerFollowRate = rawSteer === 0 ? 26.0 : 15.0;
      state.steerAxis += (rawSteer - state.steerAxis) * Math.min(1, dt * steerFollowRate);
      if (rawSteer === 0 && Math.abs(state.steerAxis) < 0.01) state.steerAxis = 0;

      // Curvatura espacial real por sectores
      const targetNear = world.sampleCurve(state.dist + 8);
      const targetAhead = world.sampleCurve(state.dist + 95);
      state.curveNear += (targetNear - state.curveNear) * Math.min(1, dt * 5.2);
      state.curveFar += ((targetAhead - state.curveNear) - state.curveFar) * Math.min(1, dt * 4.5);

      // Carga lateral real de neumáticos en curva: hace caer velocidad, marchas y RPM del V10 al doblar
      const absCurve = Math.abs(state.curveNear);
      const absSteer = Math.abs(state.steerAxis);
      const rawCornerLoad = (state.speed > 75)
        ? Math.min(1.25, absCurve * 0.56 + absSteer * (0.30 + absCurve * 0.46))
        : 0;
      state.cornerLoad += (rawCornerLoad - state.cornerLoad) * Math.min(1, dt * 6.5);

      // Aceleración, frenado, nitro y arrastre inducido en curvas (cornering scrub)
      const boosting = state.turboTimer > 0 || state.miniTurboTimer > 0;
      if (state.turboTimer > 0) state.turboTimer = Math.max(0, state.turboTimer - dt);
      if (state.miniTurboTimer > 0) state.miniTurboTimer = Math.max(0, state.miniTurboTimer - dt);

      const straightMaxV = boosting ? pilot.turboSpeed : pilot.topSpeed;
      const cornerSpeedFactor = boosting ? (1.0 - Math.min(0.14, state.cornerLoad * 0.11)) : (1.0 - Math.min(0.30, state.cornerLoad * 0.25));
      const effectiveMaxV = straightMaxV * cornerSpeedFactor;

      if (gasPressed || boosting) {
        if (state.speed > effectiveMaxV) {
          // El arrastre lateral de neumáticos en la curva reduce la velocidad y obliga al V10 a bajar vueltas y marchas
          state.speed -= (state.speed - effectiveMaxV) * Math.min(1, dt * 3.5);
        } else {
          const cornerAccelPenalty = 1.0 - Math.min(0.45, state.cornerLoad * 0.36);
          const accelRate = (boosting ? 265 : 154 * cornerAccelPenalty) * pilot.accel;
          state.speed = Math.min(effectiveMaxV, state.speed + accelRate * dt);
        }
      } else if (brakePressed) {
        state.speed = Math.max(0, state.speed - 268 * dt);
      } else {
        state.speed = Math.max(0, state.speed - (58 + state.cornerLoad * 42) * dt);
      }

      if (state.speed > state.topSpeedReached) state.topSpeedReached = state.speed;

      // Agarre F1 estilo Mario Kart / Horizon Chase
      const shapedSteer = Math.sign(state.steerAxis) * Math.pow(Math.abs(state.steerAxis), 1.15);
      const speedTurnAuthority = Math.min(1, 0.22 + state.speed / 105);
      const turnLatSpeed = shapedSteer * 12.6 * pilot.steer * speedTurnAuthority;
      const centrifugalPull = -state.curveNear * Math.pow(state.speed / pilot.topSpeed, 1.35) * 8.4;

      state.playerX += (turnLatSpeed + centrifugalPull) * dt;

      // Pianos (kerbs) y borde exterior
      state.onKerb = Math.abs(state.playerX) > KERB_START && state.speed > 40;
      if (Math.abs(state.playerX) > ROAD_HALF) {
        state.playerX = Math.sign(state.playerX) * ROAD_HALF;
        if (!boosting) state.speed *= (1 - 0.34 * dt);
      } else if (state.onKerb && !boosting) {
        state.speed *= (1 - 0.10 * dt);
      }

      // Acumular Drift Mini-Turbo al trazar curvas
      const inRealCorner = absCurve > 0.35;
      const steeringIntoTurn = absSteer > 0.65 && (inRealCorner || absSteer > 0.85);
      if (!isFinishing && steeringIntoTurn && state.speed > 170) {
        state.driftDir = Math.sign(state.steerAxis);
        state.driftTimer += dt * (inRealCorner ? 1.25 : 0.85);
        if (state.driftTimer >= 1.05) {
          state.driftTimer = 0;
          state.miniTurboTimer = 1.35;
          window.F1Audio.playMiniTurbo();
          showToast("🔥 ¡DRIFT MINI-TURBO!", 1.3);
        }
      } else {
        state.driftTimer = Math.max(0, state.driftTimer - dt * 1.8);
      }

      // Avanzar distancia en pista
      const worldUnitsPerSec = state.speed * 0.36;
      state.dist += worldUnitsPerSec * dt;

      // Cruce notorio por el Pórtico de Meta en cada vuelta y en la Bandera a Cuadros final
      if (state.phase === "racing") {
        const currentLapCalc = Math.min(TOTAL_LAPS, Math.floor(Math.max(0, state.dist) / LAP_DIST) + 1);
        if (currentLapCalc > state.lap && state.dist < TOTAL_DIST) {
          const lapDuration = state.raceTime - state.lapStartTime;
          state.lapStartTime = state.raceTime;
          state.lap = currentLapCalc;
          window.F1Audio.playLap();
          if (state.nitroCount < pilot.maxNitro) {
            state.nitroCount++;
            renderNitroDots();
          }
          const isFinalLap = state.lap === TOTAL_LAPS;
          showLapBanner(
            isFinalLap ? "★ ÚLTIMA VUELTA · +1 NITRO ★" : "★ PASO POR META · +1 NITRO ★",
            isFinalLap ? `🏁 ¡VUELTA FINAL ${state.lap}/${TOTAL_LAPS}!` : `🏁 VUELTA ${state.lap} / ${TOTAL_LAPS}`,
            `TIEMPO VUELTA ${formatRaceTime(lapDuration)}  ·  POSICIÓN P${state.position}`,
            3.3
          );
        }

        if (state.dist >= TOTAL_DIST) {
          state.phase = "finishing";
          state.finishingTimer = 1.05;
          window.F1Audio.playFinish();
          showLapBanner(
            "★ GRAN PREMIO DE CHILE ★",
            state.position === 1 ? "🏆 ¡BANDERA A CUADROS · P1!" : `🏁 ¡META · POSICIÓN P${state.position}!`,
            `TIEMPO FINAL ${formatRaceTime(state.raceTime)}  ·  MÁX ${Math.round(state.topSpeedReached)} KM/H`,
            3.5
          );
        }
      } else if (state.phase === "finishing") {
        state.finishingTimer -= dt;
        if (state.finishingTimer <= 0) {
          if (state.position === 1) {
            startVictoryLap();
          } else {
            openFinishModal();
          }
        }
      }

      // Actualizar 7 Rivales IA (también desaceleran de forma realista en curvas)
      if (state.phase === "racing" || state.phase === "finishing") {
        let aheadCount = 0;
        rivals.forEach((r) => {
          const gap = r.dist - state.dist;
          const rCurve = Math.abs(world.sampleCurve(r.dist + 22));
          const cornerSlow = rCurve * 46;
          const desiredSpd = r.baseSpeed - cornerSlow + (gap < -120 ? 30 : gap > 140 ? -24 : 0);
          r.speed += (desiredSpd - r.speed) * Math.min(1, dt * 2.4);
          r.dist += r.speed * 0.36 * dt;

          r.laneTimer -= dt;
          if (r.laneTimer <= 0) {
            r.laneTimer = 1.8 + Math.random() * 2.2;
            const cHere = world.sampleCurve(r.dist + 20);
            r.targetX = Math.abs(cHere) > 0.45
              ? Math.sign(cHere) * (2.2 + Math.random() * 2.4)
              : (Math.random() - 0.5) * (KERB_START * 1.6);
          }
          r.x += (r.targetX - r.x) * Math.min(1, dt * 2.6);

          if (r.dist > state.dist) aheadCount++;

          const relZ = -(r.dist - state.dist);
          const visible = relZ > -225 && relZ < 24;
          r.car.group.visible = visible;
          if (visible) {
            const dz = Math.max(0, -relZ);
            const curveOff = world.bendOffsetAtDz(dz);
            const curveSlope = world.bendSlopeAtDz(dz);
            r.car.group.position.set(r.x + curveOff, 0, relZ);
            r.car.group.rotation.y = -Math.atan(curveSlope) + (r.x - r.targetX) * 0.04;
            r.car.wheels.forEach((w) => { w.rotation.x -= r.speed * 0.08 * dt; });

            if (!isFinishing && Math.abs(relZ) < 4.2 && Math.abs(r.x - state.playerX) < 2.1) {
              const push = state.playerX >= r.x ? 1 : -1;
              state.playerX = Math.max(-ROAD_HALF, Math.min(ROAD_HALF, state.playerX + push * 0.5));
              state.speed *= 0.91;
              window.F1Audio.playBump();
            }
          }
        });
        if (!isFinishing) state.position = aheadCount + 1;

        // Actualizar Torre Lateral F1 TV a 5 Hz
        state.towerTimer -= dt;
        if (state.towerTimer <= 0) {
          state.towerTimer = 0.18;
          updateTimingTower();
        }
      }
    } else if (state.phase === "countdown") {
      rivals.forEach((r) => {
        const relZ = -(r.dist - state.dist);
        const dz = Math.max(0, -relZ);
        r.car.group.visible = relZ > -220 && relZ < 20;
        r.car.group.position.set(r.x + world.bendOffsetAtDz(dz), 0, relZ);
        r.car.group.rotation.y = -Math.atan(world.bendSlopeAtDz(dz));
      });
    } else if (state.phase === "victory_lap") {
      // Video en tiempo real estilo F1 TV: el ganador pasea por la recta iluminada saludando a ambos lados
      state.victoryElapsed += dt;
      state.prevSpeed = state.speed;
      state.speed += (106 - state.speed) * Math.min(1, dt * 2.6);
      state.dist += state.speed * 0.36 * dt;
      state.cornerLoad = 0;

      // Enderezar suavemente el tramo de celebración para tener 145 m limpios de pista iluminada detrás
      state.curveNear *= Math.max(0, 1 - dt * 5.5);
      state.curveFar *= Math.max(0, 1 - dt * 5.5);

      const vt = state.victoryElapsed;
      let targetWeaveX = 0;
      let cutIdx = 1;
      if (vt < 2.6) {
        cutIdx = 1;
        state.victoryWaveMode = "wave_left";
        targetWeaveX = -1.55;
      } else if (vt < 5.2) {
        cutIdx = 2;
        state.victoryWaveMode = "wave_right";
        targetWeaveX = 1.55;
      } else {
        cutIdx = 3;
        state.victoryWaveMode = "wave_both";
        targetWeaveX = Math.sin(vt * 2.1) * 0.65;
      }

      if (cutIdx !== state.victoryCamCut) {
        state.victoryCamCut = cutIdx;
        if (vbCamLabelEl) {
          vbCamLabelEl.textContent = cutIdx === 1
            ? "🎥 CAM 1 · TRIBUNA IZQUIERDA"
            : cutIdx === 2
              ? "🎥 CAM 2 · TRIBUNA DERECHA"
              : "🎥 CAM 3 · ONBOARD GANADOR";
        }
      }

      const prevX = state.playerX;
      state.playerX += (targetWeaveX - state.playerX) * Math.min(1, dt * 1.85);
      const weaveVel = (state.playerX - prevX) / Math.max(0.001, dt);
      state.steerAxis = Math.max(-0.55, Math.min(0.55, weaveVel * 0.22));

      victoryFx.update(dt, state.elapsed, state.playerX, VICTORY_CAR_Z);

      if (vt >= state.victoryDuration) {
        openFinishModal();
      }
    }

    // Animar carro F1 del jugador + piloto articulado
    const isVictoryLap = state.phase === "victory_lap";
    const carZ = isVictoryLap ? VICTORY_CAR_Z : 0;
    const kerbShake = state.onKerb ? Math.sin(state.elapsed * 58) * 0.045 : 0;
    const driftYaw = state.driftTimer > 0.2 ? -state.driftDir * Math.min(0.14, state.driftTimer * 0.13) : 0;
    const accelG = (state.speed - state.prevSpeed) / Math.max(0.016, dt);

    playerCar.group.position.set(state.playerX, Math.max(0, kerbShake), carZ);
    playerCar.group.rotation.y = -state.steerAxis * (isVictoryLap ? 0.12 : 0.18) + driftYaw;
    playerCar.group.rotation.z = -state.steerAxis * (isVictoryLap ? 0.03 : 0.055);
    playerCar.group.rotation.x = Math.max(-0.035, Math.min(0.035, accelG * 0.00018));

    if (playerCar.frontSteerPivots) {
      const wheelSteer = -state.steerAxis * 0.36;
      playerCar.frontSteerPivots.forEach((p) => { p.rotation.y = wheelSteer; });
    }
    playerCar.wheels.forEach((w) => { w.rotation.x -= state.speed * 0.09 * dt; });

    window.F1Cars.poseDriver(
      playerCar,
      isVictoryLap ? state.victoryWaveMode : "drive",
      state.elapsed,
      state.steerAxis,
      dt
    );

    // Chispas de carga de Drift Mini-Turbo
    const showSparks = state.phase === "racing" && state.driftTimer > 0.25;
    if (playerCar.sparkL && playerCar.sparkR) {
      playerCar.sparkL.visible = showSparks;
      playerCar.sparkR.visible = showSparks;
      if (showSparks) {
        const ready = state.driftTimer > 0.78;
        playerCar.sparkMat.color.setRGB(ready ? 0.4 : 3.4, ready ? 2.8 : 1.7, ready ? 3.8 : 0.3);
        const sPulse = 0.75 + Math.sin(state.elapsed * 50) * 0.3;
        playerCar.sparkL.scale.set(1, 1, sPulse);
        playerCar.sparkR.scale.set(1, 1, sPulse);
      }
    }

    const isBoosting = !isVictoryLap && (state.turboTimer > 0 || state.miniTurboTimer > 0);
    playerCar.flameL.visible = isBoosting;
    playerCar.flameR.visible = isBoosting;
    if (isBoosting) {
      const fScale = 0.85 + Math.sin(state.elapsed * 42) * 0.25;
      playerCar.flameL.scale.set(1, 1, fScale);
      playerCar.flameR.scale.set(1, 1, fScale);
    }

    // Luz de freno HDR
    const brakeIntensity = keys.brake ? 5.2 : 2.8;
    playerCar.tailLedMat.color.setRGB(brakeIntensity, 0.18, 0.10);

    // Cámara: persecución firme en carrera vs. 3 cámaras frontales de TV en Vuelta de Honor
    const speedNorm = Math.min(1.0, state.speed / pilot.turboSpeed);
    const targetFov = isVictoryLap ? 50 : (baseFov + speedNorm * 4.5 + (isBoosting ? 4.5 : 0));
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 8);
      camera.updateProjectionMatrix();
      reflCamera.fov = camera.fov;
      reflCamera.updateProjectionMatrix();
    }

    let camLookX = 0;
    let camLookY = 1.32;
    let camLookZ = -26;

    if (isVictoryLap) {
      const vt = state.victoryElapsed;
      const bobY = Math.sin(vt * 2.6) * 0.04;
      if (state.victoryCamCut === 1) {
        // Toma 1: Cámara TV delantera-izquierda enfocando al piloto girando y saludando a la tribuna izquierda
        camera.position.set(state.playerX - 2.15, 1.50 + bobY, VICTORY_CAR_Z - 3.35);
        camLookX = state.playerX + 0.14;
        camLookY = 0.98;
        camLookZ = VICTORY_CAR_Z + 0.18;
      } else if (state.victoryCamCut === 2) {
        // Toma 2: Corte directo a cámara TV delantera-derecha enfocando el saludo a la tribuna derecha
        camera.position.set(state.playerX + 2.15, 1.50 + bobY, VICTORY_CAR_Z - 3.35);
        camLookX = state.playerX - 0.14;
        camLookY = 0.98;
        camLookZ = VICTORY_CAR_Z + 0.18;
      } else {
        // Toma 3: Nose-Cam Onboard central F1 TV con ambos brazos arriba y fuegos artificiales detrás
        camera.position.set(state.playerX + Math.sin(vt * 1.7) * 0.24, 1.44 + bobY * 0.5, VICTORY_CAR_Z - 2.95);
        camLookX = state.playerX;
        camLookY = 1.01;
        camLookZ = VICTORY_CAR_Z + 0.35;
      }
      state.camRoll = 0;
      camera.up.set(0, 1, 0);
      camera.lookAt(camLookX, camLookY, camLookZ);
    } else {
      const camTargetX = state.playerX * 0.88;
      const camY = 3.25 + (isBoosting ? -0.15 : 0) + kerbShake * 0.5;
      const camZ = 7.35 + speedNorm * 0.55;
      camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 15);
      camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 8);
      camera.position.z += (camZ - camera.position.z) * Math.min(1, dt * 8);

      const targetRoll = (state.steerAxis * 0.022 + state.curveNear * speedNorm * 0.018);
      state.camRoll += (targetRoll - state.camRoll) * Math.min(1, dt * 8);
      camera.up.set(state.camRoll, 1, 0).normalize();

      const lookAheadCurveX = world.bendOffsetAtDz(26) * 0.62;
      camLookX = state.playerX * 0.76 + lookAheadCurveX;
      camLookY = 1.32;
      camLookZ = -26;
      camera.lookAt(camLookX, camLookY, camLookZ);
    }

    // Actualizar mundo procedural, curvas 3D, Pórtico de Meta, carteles chevron y clima
    if (world.rainLines) {
      world.rainLines.position.z = isVictoryLap ? (VICTORY_CAR_Z + 14) : 0;
    }
    world.update(dt, state.elapsed, state.dist, speedNorm, state.curveNear, state.curveFar, state.playerX);

    // Actualizar audio motor F1 ronco (incluyendo acelerones y público en Vuelta de Honor)
    const activeGas = !!(keys.gas || (gp && gp.gas) || isBoosting || state.phase === "finishing");
    const activeBrake = !!(keys.brake || (gp && gp.brake));
    const isSilent = state.phase === "paused" || state.phase === "finished";
    const engState = window.F1Audio.updateEngine(
      state.speed,
      pilot.topSpeed,
      isBoosting,
      isSilent,
      world.theme.weather,
      activeGas,
      activeBrake,
      state.phase === "finishing" ? "racing" : state.phase,
      state.cornerLoad,
      state.onKerb
    );

    // Actualizar HUD sincronizado con las RPM y las 7 marchas reales
    const kmh = Math.round(state.speed);
    speedEl.textContent = String(kmh);
    const gear = (!engState || engState.gear === 0) ? "N" : String(engState.gear);
    gearEl.textContent = gear;
    rpmEl.style.width = (engState ? engState.rpmPct : Math.min(100, Math.round((kmh / pilot.turboSpeed) * 100))) + "%";
    if (rpmNumEl && engState) {
      rpmNumEl.textContent = engState.rpm.toLocaleString("es-CL") + " RPM · V10";
    }
    posEl.innerHTML = `P${state.position}<small>/8</small>`;
    lapEl.innerHTML = `${state.lap}<small>/${TOTAL_LAPS}</small>`;
    progressFillEl.style.width = Math.max(0, Math.min(100, (state.dist / TOTAL_DIST) * 100)).toFixed(1) + "%";

    // Prompt 3 & 10: Renderizar reflejo planar SOLO si la localidad tiene humedad/hielo
    const needsReflection = world.theme.wetness > 0.08;
    const renderRefl = needsReflection && (perfTier !== "low" || ((state.reflSkipFrame++ % 2) === 0));
    if (renderRefl) {
      world.roadMesh.visible = false;
      world.groundMesh.visible = false;
      world.rainLines.visible = false;
      reflCamera.position.set(camera.position.x, -camera.position.y, camera.position.z);
      reflCamera.up.set(0, 1, 0);
      reflCamera.lookAt(camLookX, -camLookY, camLookZ);
      renderer.setRenderTarget(post.reflRT);
      renderer.render(scene, reflCamera);
      world.roadMesh.visible = true;
      world.groundMesh.visible = true;
      world.rainLines.visible = true;
    }

    // Prompts 4, 6, 8: Post-proceso completo (HDR Bloom + Motion Blur Radial + ACES Color Grading + Viñeta + Grano)
    post.render(scene, camera, state.phase === "racing" ? speedNorm : 0, state.elapsed);
  }

  requestAnimationFrame(animate);
})();
