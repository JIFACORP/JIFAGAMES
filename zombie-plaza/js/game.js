// Joaquín vs Zombies 3D — Survivor & Turret Defense with Family Squad!
(function () {
  const E = window.ZombieEntities;
  const SFX = window.ZombieAudio;
  const BEST_KEY = "joaquin_vs_zombies_best_v1";

  // DOM refs
  const container = document.getElementById("game-container");
  const hud = document.getElementById("hud");
  const coinPillEl = document.getElementById("coin-pill");
  const coinValueEl = document.getElementById("coin-value");
  const killValueEl = document.getElementById("kill-value");
  const squadValueEl = document.getElementById("squad-value");
  const waveBadgeEl = document.getElementById("wave-badge");
  const hpTextEl = document.getElementById("hp-text");
  const waveTimerEl = document.getElementById("wave-timer");
  const hpBarFillEl = document.getElementById("hp-bar-fill");
  const xpBarFillEl = document.getElementById("xp-bar-fill");
  const bossBannerEl = document.getElementById("boss-banner");
  const bossLabelEl = document.getElementById("boss-label");
  const bossBarFillEl = document.getElementById("boss-bar-fill");
  const hintChipEl = document.getElementById("hint-chip");
  const toastEl = document.getElementById("toast");
  const startOverlay = document.getElementById("start-overlay");
  const bestRecordEl = document.getElementById("best-record");
  const btnModeChill = document.getElementById("btn-mode-chill");
  const btnModeChallenge = document.getElementById("btn-mode-challenge");
  const btnMute = document.getElementById("btn-mute");
  const btnPause = document.getElementById("btn-pause");
  const upgradeModal = document.getElementById("upgrade-modal");
  const upgradeChoicesEl = document.getElementById("upgrade-choices");
  const endModal = document.getElementById("end-modal");
  const endEmojiEl = document.getElementById("end-emoji");
  const endTitleEl = document.getElementById("end-title");
  const endSubtitleEl = document.getElementById("end-subtitle");
  const endStatsEl = document.getElementById("end-stats");
  const btnRetry = document.getElementById("btn-retry");
  const btnChangeMode = document.getElementById("btn-change-mode");
  const joystickZone = document.getElementById("joystick-zone");
  const joystickBase = document.getElementById("joystick-base");
  const joystickKnob = document.getElementById("joystick-knob");

  // Smart 3-tier device detection (crisp Retina 3x on iPhone 17 Pro Max / 12 Pro; smooth 60 FPS on Galaxy A04 & Smart TV)
  const ua = navigator.userAgent || "";
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
  const isAndroid = /Android/i.test(ua);
  const isSmartTV = /Web0S|webOS|NetCast|SMART-TV|Tizen|BRAVIA|AppleTV|Roku/i.test(ua);
  const cores = navigator.hardwareConcurrency || 0;
  const mem = navigator.deviceMemory || 0;
  const rawDpr = window.devicePixelRatio || 1;
  const isBudgetAndroidModel = /SM-A0[1-6]|SM-A1[0-5]|SM-A20|SM-A21|SM-M0|SM-J|Moto E|Redmi [789A]|Redmi Go|C[123]0/i.test(ua);
  const isBudgetAndroid =
    isAndroid &&
    (isBudgetAndroidModel ||
      (mem > 0 && mem <= 3) ||
      (mem > 0 && mem <= 4 && cores > 0 && cores <= 4) ||
      (mem === 0 && cores > 0 && cores <= 4 && rawDpr <= 2));
  const isMidAndroid = isAndroid && !isBudgetAndroid && ((mem > 0 && mem <= 6) || (cores > 0 && cores <= 6));

  let perfTier = (isSmartTV || isBudgetAndroid) ? "low" : (isMidAndroid ? "mid" : "high");
  let shadowFrame = 0;
  let slowFrames = 0;

  function getTargetPixelRatio() {
    if (perfTier === "low") return 1;
    if (perfTier === "mid") return Math.min(rawDpr, 1.5);
    return Math.min(rawDpr, isIOS ? 3 : 2);
  }

  // Three.js Scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x88c9ff);
  scene.fog = new THREE.Fog(0x88c9ff, 34, 72);

  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.5, 110);
  camera.position.set(0, 18.5, 16.5);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: perfTier !== "low",
    powerPreference: "high-performance",
    precision: perfTier === "low" ? "mediump" : "highp"
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(getTargetPixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = perfTier === "low" ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = perfTier !== "low";
  renderer.shadowMap.needsUpdate = true;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = perfTier === "low" ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  container.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xfff7e6, 0x4b7a38, perfTier === "low" ? 0.72 : 0.62);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff5db, perfTier === "low" ? 0.96 : 0.88);
  sunLight.position.set(16, 26, 14);
  sunLight.castShadow = true;
  const initShadowSize = perfTier === "low" ? 512 : (perfTier === "mid" ? 1024 : 2048);
  sunLight.shadow.mapSize.set(initShadowSize, initShadowSize);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -26;
  sunLight.shadow.camera.right = 26;
  sunLight.shadow.camera.top = 26;
  sunLight.shadow.camera.bottom = -26;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Weak GPU refinement
  try {
    const gl = renderer.getContext();
    const dbg = gl && gl.getExtension("WEBGL_debug_renderer_info");
    if (dbg && !isIOS) {
      const gpuName = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
      if (/PowerVR GE8320|PowerVR GE8322|Mali-G31|Mali-T|Adreno \(TM\) 3|Adreno \(TM\) 4|Adreno \(TM\) 50\d/i.test(gpuName)) {
        perfTier = "low";
        renderer.setPixelRatio(1);
        renderer.shadowMap.type = THREE.BasicShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.toneMapping = THREE.NoToneMapping;
        hemiLight.intensity = 0.72;
        sunLight.intensity = 0.96;
        sunLight.shadow.mapSize.set(512, 512);
      }
    }
  } catch (_) {}

  function fitCamera() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 0.72 ? 48 : aspect < 1.0 ? 45 : h < 500 ? 41 : 43;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.setSize(w, h);
  }
  window.addEventListener("resize", fitCamera);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", fitCamera);

  function applyPerfTier(newTier) {
    perfTier = newTier;
    const isLow = perfTier === "low";
    renderer.setPixelRatio(getTargetPixelRatio());
    renderer.shadowMap.type = isLow ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = !isLow;
    renderer.toneMapping = isLow ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    hemiLight.intensity = isLow ? 0.72 : 0.62;
    sunLight.intensity = isLow ? 0.96 : 0.88;
    const targetShadow = isLow ? 512 : (perfTier === "mid" ? 1024 : 2048);
    if (sunLight.shadow.mapSize.x !== targetShadow) {
      sunLight.shadow.mapSize.set(targetShadow, targetShadow);
      if (sunLight.shadow.map) {
        sunLight.shadow.map.dispose();
        sunLight.shadow.map = null;
      }
    }
    renderer.shadowMap.needsUpdate = true;
    fitCamera();
  }

  window.__ZOMBIE_PLAZA_PERF__ = () => ({
    tier: perfTier,
    isIOS,
    isAndroid,
    isSmartTV,
    pixelRatio: renderer.getPixelRatio(),
    canvasW: renderer.domElement.width,
    canvasH: renderer.domElement.height,
    shadowSize: sunLight.shadow.mapSize.x,
    antialias: renderer.getContext().getContextAttributes().antialias
  });

  // Build static arena & turret pads
  const arena = E.buildArena(scene);
  const TURRET_COORDS = [
    { x: -8.5, z: -6.5 },
    { x: 8.5, z: -6.5 },
    { x: -8.5, z: 6.5 },
    { x: 8.5, z: 6.5 }
  ];
  const turrets = TURRET_COORDS.map((c) => E.createTurretSlot(scene, c.x, c.z, 35));

  // Shared dwell ring for turret pads (0.45s stand-still to prevent accidental buys while dodging)
  const dwellCanvas = document.createElement("canvas");
  dwellCanvas.width = 128;
  dwellCanvas.height = 128;
  const dwellCtx = dwellCanvas.getContext("2d");
  const dwellTex = new THREE.CanvasTexture(dwellCanvas);
  dwellTex.encoding = THREE.sRGBEncoding;
  const dwellRing = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 3.4),
    new THREE.MeshBasicMaterial({ map: dwellTex, transparent: true, depthWrite: false })
  );
  dwellRing.rotation.x = -Math.PI / 2;
  dwellRing.position.y = 0.08;
  dwellRing.visible = false;
  scene.add(dwellRing);
  let lastDwellPct = -1;

  function drawDwellRing(progress) {
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
    if (pct === lastDwellPct) return;
    lastDwellPct = pct;
    dwellCtx.clearRect(0, 0, 128, 128);
    dwellCtx.beginPath();
    dwellCtx.arc(64, 64, 54, 0, Math.PI * 2);
    dwellCtx.strokeStyle = "rgba(15, 23, 42, 0.35)";
    dwellCtx.lineWidth = 10;
    dwellCtx.stroke();
    dwellCtx.beginPath();
    dwellCtx.arc(64, 64, 54, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    dwellCtx.strokeStyle = pct >= 98 ? "#22c55e" : "#facc15";
    dwellCtx.lineWidth = 10;
    dwellCtx.lineCap = "round";
    dwellCtx.stroke();
    dwellTex.needsUpdate = true;
  }

  // Hero Joaquín
  const heroMesh = E.createHeroMesh("joaquin");
  scene.add(heroMesh);

  // Rescue order for Family Squad!
  const ALLY_ROSTER = [
    { kind: "pana", name: "PANA RABIT", offset: { x: -1.8, z: 0.9 }, fireRate: 0.72, dmg: 14, color: 0xf97316, special: "carrot" },
    { kind: "ignacio", name: "IGNACIO", offset: { x: 1.8, z: 0.9 }, fireRate: 0.42, dmg: 12, color: 0x38bdf8, special: "rapid" },
    { kind: "francisca", name: "FRANCISCA", offset: { x: -1.6, z: -1.4 }, fireRate: 1.05, dmg: 22, color: 0xfb923c, special: "splash" },
    { kind: "daniela", name: "DANIELA", offset: { x: 1.6, z: -1.4 }, fireRate: 0.85, dmg: 15, color: 0x22d3ee, special: "freeze" }
  ];

  // Dynamic game collections
  const allies = [];
  const sawblades = [];
  const zombies = [];
  const bullets = [];
  const grenades = [];
  const coins = [];
  const effects = [];
  let activeCapsule = null;

  // Game state
  const state = {
    started: false,
    paused: false,
    gameOver: false,
    mode: "chill", // 'chill' | 'challenge'
    wave: 1,
    waveTimeLeft: 32,
    hp: 150,
    maxHp: 150,
    coins: 0,
    kills: 0,
    xp: 0,
    xpToNext: 12,
    level: 1,
    nextAllyIndex: 0,
    sawCount: 1,
    sawAngle: 0,
    fireRateMult: 1.0,
    damageMult: 1.0,
    magnetRadius: 4.2,
    grenadeLevel: 0,
    grenadeTimer: 2.5,
    playerX: 0,
    playerZ: 0,
    playerVx: 0,
    playerVz: 0,
    playerSpeed: 6.4,
    shootTimer: 0,
    hurtCooldown: 0,
    coinCombo: 0,
    coinComboTimer: 0,
    spawnTimer: 0,
    capsuleCooldown: 10,
    dwellSlot: null,
    dwellTimer: 0,
    toastTimer: 0,
    elapsed: 0
  };

  function loadBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      return raw ? JSON.parse(raw) : { wave: 0, kills: 0 };
    } catch (_) {
      return { wave: 0, kills: 0 };
    }
  }

  function saveBest() {
    const prev = loadBest();
    const next = {
      wave: Math.max(prev.wave || 0, state.wave),
      kills: Math.max(prev.kills || 0, state.kills)
    };
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(next));
    } catch (_) {}
    renderBest();
  }

  function renderBest() {
    const b = loadBest();
    if (bestRecordEl) {
      bestRecordEl.textContent = b.wave > 0 ? `🏆 Récord: Oleada ${b.wave} · ${b.kills} zombies` : "";
    }
  }
  renderBest();

  function showToast(msg, dur) {
    toastEl.textContent = msg;
    toastEl.classList.remove("hidden");
    state.toastTimer = dur || 2.4;
  }

  function bumpCoins() {
    coinPillEl.classList.remove("bump");
    coinPillEl.offsetHeight;
    coinPillEl.classList.add("bump");
    setTimeout(() => coinPillEl.classList.remove("bump"), 130);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function syncSawblades() {
    while (sawblades.length < state.sawCount) {
      const m = E.createSawbladeMesh();
      scene.add(m);
      sawblades.push({ mesh: m, hitMap: new Map() });
    }
    while (sawblades.length > state.sawCount) {
      const rm = sawblades.pop();
      scene.remove(rm.mesh);
    }
  }

  function clearEntities() {
    allies.forEach((a) => scene.remove(a.mesh));
    allies.length = 0;
    zombies.forEach((z) => scene.remove(z.mesh));
    zombies.length = 0;
    bullets.forEach((b) => scene.remove(b.mesh));
    bullets.length = 0;
    grenades.forEach((g) => scene.remove(g.mesh));
    grenades.length = 0;
    coins.forEach((c) => scene.remove(c.mesh));
    coins.length = 0;
    effects.forEach((e) => scene.remove(e.mesh));
    effects.length = 0;
    if (activeCapsule) {
      scene.remove(activeCapsule.group);
      activeCapsule = null;
    }
    turrets.forEach((t) => {
      t.level = 0;
      t.cost = 35;
      t.fireTimer = 0;
      t.tower.visible = false;
      t.b3.visible = false;
      t.lastKey = "";
      t.redraw(false);
    });
  }

  function startRun(mode) {
    SFX.unlock();
    clearEntities();
    const isChill = mode === "chill";
    state.mode = mode;
    state.started = true;
    state.paused = false;
    state.gameOver = false;
    state.wave = 1;
    state.waveTimeLeft = isChill ? 34 : 36;
    state.maxHp = isChill ? 120 : 100;
    state.hp = state.maxHp;
    state.coins = isChill ? 15 : 10;
    state.kills = 0;
    state.xp = 0;
    state.xpToNext = 32;
    state.level = 1;
    state.levelUpCooldown = 0;
    state.nextAllyIndex = 0;
    state.sawCount = 1;
    state.sawAngle = 0;
    state.fireRateMult = 1.0;
    state.damageMult = 1.0;
    state.magnetRadius = isChill ? 4.3 : 3.8;
    state.grenadeLevel = 0;
    state.grenadeTimer = 2.2;
    state.playerX = 0;
    state.playerZ = 0;
    state.playerVx = 0;
    state.playerVz = 0;
    state.playerSpeed = isChill ? 6.3 : 6.2;
    state.shootTimer = 0;
    state.hurtCooldown = 0;
    state.spawnTimer = 0.5;
    state.capsuleCooldown = 7;
    state.dwellSlot = null;
    state.dwellTimer = 0;
    dwellRing.visible = false;

    heroMesh.position.set(0, 0, 0);
    syncSawblades();

    startOverlay.classList.add("hidden");
    endModal.classList.add("hidden");
    upgradeModal.classList.add("hidden");
    bossBannerEl.classList.add("hidden");
    hud.classList.remove("hidden");

    // Oleada inicial inmediata para acción desde el segundo 1
    for (let i = 0; i < 6; i++) {
      spawnZombie(i === 0 ? "fast" : "normal", 10.5 + Math.random() * 3.0);
    }

    updateHUD();
    showToast(isChill ? "😌 ¡Modo Tranquilo! ¡A defender!" : "🔥 ¡Modo Desafío! ¡Vienen los zombies!", 2.4);
  }

  function updateHUD() {
    coinValueEl.textContent = String(state.coins);
    killValueEl.textContent = String(state.kills);
    squadValueEl.textContent = (1 + allies.length) + "/5";
    waveBadgeEl.textContent = "OLEADA " + state.wave;
    hpTextEl.textContent = "❤️ " + Math.max(0, Math.ceil(state.hp)) + "/" + state.maxHp;
    waveTimerEl.textContent = formatTime(state.waveTimeLeft);
    hpBarFillEl.style.width = Math.max(0, Math.min(100, (state.hp / state.maxHp) * 100)) + "%";
    xpBarFillEl.style.width = Math.max(0, Math.min(100, (state.xp / state.xpToNext) * 100)) + "%";

    // Contextual hint
    let hint = "";
    if (activeCapsule) {
      hint = "🔓 ¡Dispara a la cápsula dorada para rescatar a " + activeCapsule.allyName + "!";
    } else if (turrets.some((t) => t.level < 3 && state.coins >= t.cost)) {
      hint = "🗼 ¡Detente en un pad verde para construir una Torreta!";
    } else {
      hint = "🪙 Junta monedas para subir de nivel y armar torretas";
    }
    hintChipEl.textContent = hint;
  }

  // Visual burst effect
  function spawnExplosion(x, z, color, radius) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.25, radius || 1.6, 20),
      new THREE.MeshBasicMaterial({ color: color || 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.14, z);
    scene.add(ring);
    effects.push({ mesh: ring, life: 0.28, maxLife: 0.28, startScale: 0.3, endScale: 1.25 });
  }

  function spawnCoin(x, z, value) {
    if (coins.length >= 110) {
      // Merge into oldest coin to avoid performance drops
      coins[0].value += value;
      return;
    }
    const m = new THREE.Mesh(E.SHARED.coinGeo, E.SHARED.coinMat);
    m.position.set(x + (Math.random() - 0.5) * 0.9, 0.22, z + (Math.random() - 0.5) * 0.9);
    m.rotation.z = Math.PI * 0.08;
    scene.add(m);
    coins.push({ mesh: m, x: m.position.x, z: m.position.z, value: value || 1, spin: Math.random() * 6 });
  }

  function spawnZombie(type, customDist) {
    const maxZombies = perfTier === "low" ? 42 : 70;
    if (type !== "boss" && zombies.length >= maxZombies) return;

    const ang = Math.random() * Math.PI * 2;
    const dist = typeof customDist === "number" ? customDist : (arena.arenaHalf - 1.2);
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist;
    const isChill = state.mode === "chill";
    const waveScale = 1 + (state.wave - 1) * (isChill ? 0.22 : 0.28);

    const cfg = {
      normal: { hp: (isChill ? 25 : 28) * waveScale, spd: isChill ? 2.55 : 2.9, dmg: isChill ? 9 : 13, coins: 2, radius: 0.65 },
      fast: { hp: (isChill ? 18 : 21) * waveScale, spd: isChill ? 3.55 : 4.05, dmg: isChill ? 8 : 11, coins: 2, radius: 0.55 },
      tank: { hp: (isChill ? 68 : 80) * waveScale, spd: isChill ? 1.9 : 2.15, dmg: isChill ? 14 : 19, coins: 5, radius: 0.95 },
      boss: { hp: (isChill ? 440 : 580) * waveScale, spd: isChill ? 2.15 : 2.45, dmg: isChill ? 22 : 28, coins: 22, radius: 1.65 }
    }[type];

    const mesh = E.createZombieMesh(type);
    mesh.position.set(x, 0, z);
    scene.add(mesh);

    const zObj = {
      type,
      x,
      z,
      hp: cfg.hp,
      maxHp: cfg.hp,
      speed: cfg.spd,
      dmg: cfg.dmg,
      coinDrop: cfg.coins,
      radius: cfg.radius,
      hitFlash: 0,
      freezeTimer: 0,
      bob: Math.random() * 6,
      mesh
    };
    zombies.push(zObj);

    if (type === "boss") {
      SFX.playBoss();
      bossLabelEl.textContent = "🦍 JEFE GORILA · OLEADA " + state.wave;
      bossBannerEl.classList.remove("hidden");
      showToast("🦍 ¡APARECIÓ UN JEFE GIGANTE!", 2.8);
    }
  }

  function spawnNextRescueCapsule() {
    if (activeCapsule || state.nextAllyIndex >= ALLY_ROSTER.length) return;
    const info = ALLY_ROSTER[state.nextAllyIndex];
    const isChill = state.mode === "chill";
    const hp = Math.round((isChill ? 115 : 140) * (1 + state.nextAllyIndex * 0.65));
    const ang = Math.random() * Math.PI * 2;
    const dist = 5.5 + Math.random() * 5.5;
    const cx = Math.max(-13, Math.min(13, Math.cos(ang) * dist));
    const cz = Math.max(-11, Math.min(11, Math.sin(ang) * dist));
    activeCapsule = E.createRescueCapsule(scene, info.kind, info.name, hp, cx, cz);
    showToast("📦 ¡Cápsula de " + info.name + " en la arena!", 2.6);
    updateHUD();
  }

  function rescueAllyFromCapsule() {
    if (!activeCapsule) return;
    const info = ALLY_ROSTER[state.nextAllyIndex];
    const cx = activeCapsule.x;
    const cz = activeCapsule.z;
    scene.remove(activeCapsule.group);
    activeCapsule = null;
    state.nextAllyIndex++;

    const allyMesh = E.createHeroMesh(info.kind);
    allyMesh.position.set(cx, 0, cz);
    scene.add(allyMesh);
    allies.push({
      info,
      x: cx,
      z: cz,
      fireTimer: 0.2,
      mesh: allyMesh
    });

    spawnExplosion(cx, cz, 0xfacc15, 2.8);
    SFX.playRescue();
    showToast("🎉 ¡" + info.name + " se unió al escuadrón!", 3.0);
    state.capsuleCooldown = 16;
    updateHUD();
  }

  function fireBullet(x, z, tx, tz, dmg, color, special) {
    const dx = tx - x;
    const dz = tz - z;
    const len = Math.hypot(dx, dz) || 1;
    const mat = new THREE.MeshBasicMaterial({ color: color || 0x38bdf8 });
    const mesh = new THREE.Mesh(E.SHARED.bulletGeo, mat);
    mesh.position.set(x, 0.72, z);
    scene.add(mesh);
    bullets.push({
      mesh,
      x,
      z,
      vx: (dx / len) * 20,
      vz: (dz / len) * 20,
      dmg,
      special: special || null,
      life: 1.15
    });
  }

  function throwGrenade(tx, tz) {
    const mesh = new THREE.Mesh(E.SHARED.grenadeGeo, E.SHARED.grenadeMat);
    mesh.position.set(state.playerX, 1.1, state.playerZ);
    scene.add(mesh);
    grenades.push({
      mesh,
      sx: state.playerX,
      sz: state.playerZ,
      tx,
      tz,
      t: 0,
      dur: 0.55,
      dmg: (38 + state.grenadeLevel * 18) * state.damageMult,
      radius: 3.1 + state.grenadeLevel * 0.35
    });
  }

  function damageZombie(zObj, amount, freeze) {
    zObj.hp -= amount;
    zObj.hitFlash = 0.09;
    if (freeze) zObj.freezeTimer = Math.max(zObj.freezeTimer, 2.2);
    if (zObj.hp <= 0) {
      const idx = zombies.indexOf(zObj);
      if (idx >= 0) zombies.splice(idx, 1);
      scene.remove(zObj.mesh);
      state.kills++;
      const coinCount = zObj.type === "boss" ? 10 : Math.min(4, zObj.coinDrop);
      const valPer = Math.max(1, Math.round(zObj.coinDrop / coinCount));
      for (let c = 0; c < coinCount; c++) {
        spawnCoin(zObj.x, zObj.z, valPer);
      }
      if (zObj.type === "boss") {
        spawnExplosion(zObj.x, zObj.z, 0xfacc15, 4.0);
        SFX.playRescue();
        showToast("🏆 ¡JEFE DERROTADO! +MONEDAS", 2.8);
        bossBannerEl.classList.add("hidden");
      }
      updateHUD();
    }
  }

  function findBestTarget(fromX, fromZ, maxRange, allowCapsule) {
    let best = null;
    let bestD = maxRange;
    for (let i = 0; i < zombies.length; i++) {
      const z = zombies[i];
      const d = Math.hypot(z.x - fromX, z.z - fromZ);
      if (d < bestD) {
        bestD = d;
        best = { kind: "zombie", obj: z, x: z.x, z: z.z };
      }
    }
    if (allowCapsule && activeCapsule) {
      const dc = Math.hypot(activeCapsule.x - fromX, activeCapsule.z - fromZ);
      if (dc < maxRange && (!best || dc < bestD * 0.92)) {
        best = { kind: "capsule", obj: activeCapsule, x: activeCapsule.x, z: activeCapsule.z };
      }
    }
    return best;
  }

  // Level-up upgrade cards
  const UPGRADE_POOL = [
    {
      id: "saw",
      ico: "🌀",
      title: "+1 Sierra de Energía",
      desc: "Disco azul giratorio que corta zombies",
      canPick: () => state.sawCount < 4,
      apply: () => {
        state.sawCount = Math.min(4, state.sawCount + 1);
        syncSawblades();
      }
    },
    {
      id: "grenade",
      ico: "💣",
      title: "Granadas de Energía",
      desc: "Lanza bombas explosivas a la horda",
      canPick: () => state.grenadeLevel < 4,
      apply: () => {
        state.grenadeLevel++;
      }
    },
    {
      id: "rate",
      ico: "⚡",
      title: "Disparo Rápido",
      desc: "+22% velocidad de disparo al equipo",
      canPick: () => true,
      apply: () => {
        state.fireRateMult *= 1.22;
      }
    },
    {
      id: "dmg",
      ico: "🔥",
      title: "Súper Poder",
      desc: "+25% daño de Joaquín y su escuadrón",
      canPick: () => true,
      apply: () => {
        state.damageMult *= 1.25;
      }
    },
    {
      id: "magnet",
      ico: "🧲",
      title: "Imán de Monedas",
      desc: "Atrae monedas doradas desde más lejos",
      canPick: () => state.magnetRadius < 9.5,
      apply: () => {
        state.magnetRadius += 1.6;
      }
    },
    {
      id: "heal",
      ico: "❤️",
      title: "Botiquín + Vida",
      desc: "Recupera 50% vida y +25 vida máx",
      canPick: () => true,
      apply: () => {
        state.maxHp += 25;
        state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.5));
      }
    }
  ];

  function openUpgradePicker() {
    state.paused = true;
    SFX.playLevelUp();
    const avail = UPGRADE_POOL.filter((u) => u.canPick());
    for (let i = avail.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [avail[i], avail[j]] = [avail[j], avail[i]];
    }
    const picks = avail.slice(0, 3);
    upgradeChoicesEl.innerHTML = "";
    picks.forEach((u) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "upg-option";
      btn.innerHTML = `<span class="upg-ico">${u.ico}</span><div><div class="upg-title">${u.title}</div><div class="upg-desc">${u.desc}</div></div>`;
      btn.addEventListener("click", () => {
        u.apply();
        SFX.playBuild();
        upgradeModal.classList.add("hidden");
        state.paused = false;
        updateHUD();
        showToast(u.ico + " " + u.title + "!", 2.0);
      });
      upgradeChoicesEl.appendChild(btn);
    });
    upgradeModal.classList.remove("hidden");
  }

  function openEndModal(isPause) {
    state.paused = true;
    if (!isPause) {
      state.gameOver = true;
      SFX.playGameOver();
      saveBest();
    }
    endEmojiEl.textContent = isPause ? "⏸️" : "🛡️";
    endTitleEl.textContent = isPause ? "Juego en Pausa" : "¡Fin de la Defensa!";
    endSubtitleEl.textContent = isPause
      ? "Tómate un respiro y sigue defendiendo la arena."
      : "Joaquín y su escuadrón resistieron hasta la Oleada " + state.wave + ".";
    endStatsEl.innerHTML =
      `<div class="stat-box"><b>${state.wave}</b><small>Oleada</small></div>` +
      `<div class="stat-box"><b>${state.kills}</b><small>Zombies</small></div>` +
      `<div class="stat-box"><b>${1 + allies.length}/5</b><small>Escuadrón</small></div>`;
    btnRetry.textContent = isPause ? "CONTINUAR" : "¡JUGAR DE NUEVO!";
    endModal.classList.remove("hidden");
  }

  // Input: keyboard, touch/mouse joystick, and Bluetooth Gamepad
  const keys = {};
  const joy = { active: false, id: null, ox: 0, oy: 0, dx: 0, dy: 0, maxR: 46 };

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if ((e.code === "Escape" || e.code === "KeyP") && state.started && !state.gameOver && upgradeModal.classList.contains("hidden")) {
      if (state.paused) {
        state.paused = false;
        endModal.classList.add("hidden");
      } else {
        openEndModal(true);
      }
    }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });
  window.addEventListener("blur", () => {
    Object.keys(keys).forEach((k) => (keys[k] = false));
    joy.active = false;
    joy.dx = 0;
    joy.dy = 0;
    joystickZone.classList.add("hidden");
  });

  function isUiTarget(el) {
    return !!(el && el.closest && el.closest("button, a, .overlay"));
  }

  function startJoy(id, x, y) {
    if (!state.started || state.paused) return;
    SFX.unlock();
    joy.active = true;
    joy.id = id;
    joy.ox = x;
    joy.oy = y;
    joy.dx = 0;
    joy.dy = 0;
    joystickBase.style.left = x + "px";
    joystickBase.style.top = y + "px";
    joystickKnob.style.transform = "translate(0px, 0px)";
    joystickZone.classList.remove("hidden");
  }

  function moveJoy(x, y) {
    if (!joy.active) return;
    const rx = x - joy.ox;
    const ry = y - joy.oy;
    const d = Math.hypot(rx, ry);
    const clamp = Math.min(d, joy.maxR);
    const ang = Math.atan2(ry, rx);
    const kx = d > 1 ? Math.cos(ang) * clamp : 0;
    const ky = d > 1 ? Math.sin(ang) * clamp : 0;
    joy.dx = kx / joy.maxR;
    joy.dy = ky / joy.maxR;
    joystickKnob.style.transform = `translate(${kx}px, ${ky}px)`;
  }

  function endJoy() {
    joy.active = false;
    joy.id = null;
    joy.dx = 0;
    joy.dy = 0;
    joystickZone.classList.add("hidden");
  }

  window.addEventListener("pointerdown", (e) => {
    if (isUiTarget(e.target)) return;
    startJoy(e.pointerId, e.clientX, e.clientY);
  });
  window.addEventListener("pointermove", (e) => {
    if (joy.active && e.pointerId === joy.id) moveJoy(e.clientX, e.clientY);
  });
  window.addEventListener("pointerup", (e) => {
    if (joy.active && e.pointerId === joy.id) endJoy();
  });
  window.addEventListener("pointercancel", (e) => {
    if (joy.active && e.pointerId === joy.id) endJoy();
  });

  function getMoveInput() {
    let x = 0;
    let z = 0;
    if (keys.KeyA || keys.ArrowLeft) x -= 1;
    if (keys.KeyD || keys.ArrowRight) x += 1;
    if (keys.KeyW || keys.ArrowUp) z -= 1;
    if (keys.KeyS || keys.ArrowDown) z += 1;
    if (joy.active) {
      x += joy.dx;
      z += joy.dy;
    }
    if (navigator.getGamepads) {
      try {
        const pads = navigator.getGamepads();
        for (let i = 0; i < pads.length; i++) {
          const gp = pads[i];
          if (!gp || !gp.connected) continue;
          const ax = gp.axes && gp.axes[0] ? gp.axes[0] : 0;
          const ay = gp.axes && gp.axes[1] ? gp.axes[1] : 0;
          if (Math.abs(ax) > 0.18) x += ax;
          if (Math.abs(ay) > 0.18) z += ay;
          break;
        }
      } catch (_) {}
    }
    const len = Math.hypot(x, z);
    if (len > 1) {
      x /= len;
      z /= len;
    }
    return { x, z };
  }

  // UI Button handlers
  btnModeChill.addEventListener("click", () => startRun("chill"));
  btnModeChallenge.addEventListener("click", () => startRun("challenge"));
  btnMute.addEventListener("click", () => {
    SFX.unlock();
    const muted = SFX.toggleMute();
    btnMute.textContent = muted ? "🔇" : "🔊";
  });
  btnPause.addEventListener("click", () => {
    if (!state.started || state.gameOver || !upgradeModal.classList.contains("hidden")) return;
    if (state.paused) {
      state.paused = false;
      endModal.classList.add("hidden");
    } else {
      openEndModal(true);
    }
  });
  btnRetry.addEventListener("click", () => {
    if (!state.gameOver && state.paused) {
      state.paused = false;
      endModal.classList.add("hidden");
    } else {
      startRun(state.mode);
    }
  });
  btnChangeMode.addEventListener("click", () => {
    state.started = false;
    state.paused = true;
    endModal.classList.add("hidden");
    hud.classList.add("hidden");
    startOverlay.classList.remove("hidden");
  });

  // Main simulation update
  function update(dt) {
    state.elapsed += dt;

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) toastEl.classList.add("hidden");
    }

    if (!state.started || state.paused) {
      // Gentle idle camera orbit on start screen
      const a = state.elapsed * 0.22;
      camera.position.set(Math.sin(a) * 4, 18.5, 16.5);
      camera.lookAt(0, 0, 0);
      return;
    }

    const isChill = state.mode === "chill";

    // 1. Wave progression
    state.waveTimeLeft -= dt;
    if (Math.floor(state.elapsed * 4) !== Math.floor((state.elapsed - dt) * 4)) {
      waveTimerEl.textContent = formatTime(state.waveTimeLeft);
    }
    if (state.waveTimeLeft <= 0) {
      state.wave++;
      state.waveTimeLeft = (isChill ? 34 : 38) + Math.min(18, state.wave * 2);
      if (isChill) {
        state.hp = Math.min(state.maxHp, state.hp + 20);
      } else {
        state.hp = Math.min(state.maxHp, state.hp + 15);
      }
      saveBest();
      updateHUD();
      showToast("🌊 ¡OLEADA " + state.wave + "!", 2.4);
      if (state.wave % 2 === 0) {
        spawnZombie("boss");
      }
    }

    // 2. Spawn zombies
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const baseGap = isChill ? Math.max(0.36, 1.05 - state.wave * 0.08) : Math.max(0.28, 0.94 - state.wave * 0.07);
      state.spawnTimer = baseGap;
      const batch = isChill ? 1 + Math.min(2, Math.floor(state.wave / 2)) : 1 + Math.min(3, Math.floor((state.wave + 1) / 2));
      for (let k = 0; k < batch; k++) {
        const r = Math.random();
        const type = state.wave >= 2 && r < 0.14 ? "tank" : state.wave >= 1 && r < 0.34 ? "fast" : "normal";
        spawnZombie(type);
      }
    }

    // 3. Rescue Capsule spawn timer
    if (!activeCapsule && state.nextAllyIndex < ALLY_ROSTER.length) {
      state.capsuleCooldown -= dt;
      if (state.capsuleCooldown <= 0) {
        spawnNextRescueCapsule();
      }
    }
    if (activeCapsule) {
      activeCapsule.preview.rotation.y += dt * 1.4;
      activeCapsule.cyl.material.opacity = 0.34 + Math.sin(state.elapsed * 5) * 0.09;
    }

    // 4. Move Joaquín
    const inp = getMoveInput();
    state.playerVx = inp.x * state.playerSpeed;
    state.playerVz = inp.z * state.playerSpeed;
    state.playerX = Math.max(-arena.arenaHalf + 1.1, Math.min(arena.arenaHalf - 1.1, state.playerX + state.playerVx * dt));
    state.playerZ = Math.max(-arena.arenaHalf + 1.1, Math.min(arena.arenaHalf - 1.1, state.playerZ + state.playerVz * dt));
    const speedMag = Math.hypot(state.playerVx, state.playerVz);
    heroMesh.position.set(state.playerX, speedMag > 0.2 ? Math.abs(Math.sin(state.elapsed * 14)) * 0.14 : 0, state.playerZ);
    if (speedMag > 0.25) {
      heroMesh.rotation.y = Math.atan2(state.playerVx, state.playerVz);
    }

    // 5. Move Family Squad in formation + auto-fire
    allies.forEach((a) => {
      const tx = state.playerX + a.info.offset.x;
      const tz = state.playerZ + a.info.offset.z;
      a.x += (tx - a.x) * Math.min(1, dt * 5.2);
      a.z += (tz - a.z) * Math.min(1, dt * 5.2);
      a.mesh.position.set(a.x, Math.abs(Math.sin(state.elapsed * 12 + a.info.offset.x)) * 0.1, a.z);

      a.fireTimer -= dt;
      if (a.fireTimer <= 0) {
        const tgt = findBestTarget(a.x, a.z, 13.5, true);
        if (tgt) {
          a.fireTimer = a.info.fireRate / state.fireRateMult;
          a.mesh.rotation.y = Math.atan2(tgt.x - a.x, tgt.z - a.z);
          fireBullet(a.x, a.z, tgt.x, tgt.z, a.info.dmg * state.damageMult, a.info.color, a.info.special);
        }
      }
    });

    // 6. Joaquín auto-shoot & auto-grenades
    state.shootTimer -= dt;
    if (state.shootTimer <= 0) {
      const tgt = findBestTarget(state.playerX, state.playerZ, 14.5, true);
      if (tgt) {
        state.shootTimer = 0.36 / state.fireRateMult;
        if (speedMag <= 0.25) heroMesh.rotation.y = Math.atan2(tgt.x - state.playerX, tgt.z - state.playerZ);
        fireBullet(state.playerX, state.playerZ, tgt.x, tgt.z, 16 * state.damageMult, 0x38bdf8, null);
        SFX.playShoot();
      }
    }

    if (state.grenadeLevel > 0) {
      state.grenadeTimer -= dt;
      if (state.grenadeTimer <= 0) {
        const tgt = findBestTarget(state.playerX, state.playerZ, 12.5, false);
        if (tgt) {
          state.grenadeTimer = Math.max(1.3, 3.2 - state.grenadeLevel * 0.4);
          throwGrenade(tgt.x, tgt.z);
        }
      }
    }

    // 7. Orbiting Energy Sawblades (like the 4 glowing discs in photo-1.jpg!)
    state.sawAngle += dt * 3.4;
    const orbitR = 2.85;
    for (let i = 0; i < sawblades.length; i++) {
      const s = sawblades[i];
      const ang = state.sawAngle + (i / sawblades.length) * Math.PI * 2;
      const sx = state.playerX + Math.cos(ang) * orbitR;
      const sz = state.playerZ + Math.sin(ang) * orbitR;
      s.mesh.position.set(sx, 0.55, sz);
      s.mesh.rotation.y += dt * 14;

      for (let j = zombies.length - 1; j >= 0; j--) {
        const z = zombies[j];
        const d = Math.hypot(z.x - sx, z.z - sz);
        if (d < z.radius + 0.95) {
          const prev = s.hitMap.get(z) || 0;
          if (state.elapsed - prev > 0.34) {
            s.hitMap.set(z, state.elapsed);
            damageZombie(z, 22 * state.damageMult, false);
            SFX.playSawHit();
          }
        }
      }
    }

    // 8. Defense Turret pads (stand-still 0.45s to build/upgrade) + Turret auto-fire
    let dwellCandidate = null;
    const standingStill = speedMag < 0.9;
    turrets.forEach((t) => {
      const afford = t.level < 3 && state.coins >= t.cost;
      t.redraw(afford);
      if (afford) {
        const d = Math.hypot(state.playerX - t.x, state.playerZ - t.z);
        if (d < 1.35) dwellCandidate = t;
      }
      if (t.level > 0) {
        t.fireTimer -= dt;
        if (t.fireTimer <= 0) {
          const tgt = findBestTarget(t.x, t.z, 13.5 + t.level * 1.5, true);
          if (tgt) {
            t.fireTimer = Math.max(0.24, (0.62 - t.level * 0.12) / Math.sqrt(state.fireRateMult));
            t.head.rotation.y = Math.atan2(tgt.x - t.x, tgt.z - t.z);
            const dmg = (14 + t.level * 7) * state.damageMult;
            fireBullet(t.x, t.z, tgt.x, tgt.z, dmg, 0xfacc15, null);
            SFX.playTurretShoot();
          }
        }
      }
    });

    if (!dwellCandidate) {
      state.dwellSlot = null;
      state.dwellTimer = 0;
      dwellRing.visible = false;
    } else {
      if (state.dwellSlot !== dwellCandidate) {
        state.dwellSlot = dwellCandidate;
        state.dwellTimer = 0;
      }
      if (standingStill) {
        state.dwellTimer += dt;
        dwellRing.position.set(dwellCandidate.x, 0.08, dwellCandidate.z);
        dwellRing.visible = true;
        drawDwellRing(state.dwellTimer / 0.45);
        if (state.dwellTimer >= 0.45) {
          state.coins -= dwellCandidate.cost;
          dwellCandidate.level++;
          dwellCandidate.cost = dwellCandidate.level === 1 ? 75 : 135;
          dwellCandidate.tower.visible = true;
          dwellCandidate.b3.visible = dwellCandidate.level >= 3;
          dwellCandidate.redraw(state.coins >= dwellCandidate.cost);
          spawnExplosion(dwellCandidate.x, dwellCandidate.z, 0x22c55e, 2.2);
          SFX.playBuild();
          showToast("🗼 ¡Torreta Nivel " + dwellCandidate.level + " lista!", 2.2);
          state.dwellSlot = null;
          state.dwellTimer = 0;
          dwellRing.visible = false;
          updateHUD();
        }
      } else {
        state.dwellTimer = 0;
        dwellRing.visible = false;
      }
    }

    // 9. Bullets & Grenades
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.set(b.x, 0.72, b.z);
      let hit = false;

      if (activeCapsule && Math.hypot(activeCapsule.x - b.x, activeCapsule.z - b.z) < 1.5) {
        activeCapsule.hp -= b.dmg;
        activeCapsule.updateCounter(activeCapsule.hp);
        hit = true;
        if (activeCapsule.hp <= 0) rescueAllyFromCapsule();
      }

      if (!hit) {
        for (let j = zombies.length - 1; j >= 0; j--) {
          const z = zombies[j];
          if (Math.hypot(z.x - b.x, z.z - b.z) < z.radius + 0.35) {
            if (b.special === "splash") {
              spawnExplosion(b.x, b.z, 0xf97316, 2.1);
              for (let k = zombies.length - 1; k >= 0; k--) {
                const zk = zombies[k];
                if (Math.hypot(zk.x - b.x, zk.z - b.z) < 2.2 + zk.radius) {
                  damageZombie(zk, b.dmg, false);
                }
              }
            } else {
              damageZombie(z, b.dmg, b.special === "freeze");
            }
            hit = true;
            break;
          }
        }
      }

      if (hit || b.life <= 0) {
        scene.remove(b.mesh);
        b.mesh.material.dispose();
        bullets.splice(i, 1);
      }
    }

    for (let i = grenades.length - 1; i >= 0; i--) {
      const gr = grenades[i];
      gr.t += dt / gr.dur;
      if (gr.t >= 1) {
        spawnExplosion(gr.tx, gr.tz, 0x38bdf8, gr.radius);
        SFX.playGrenade();
        for (let j = zombies.length - 1; j >= 0; j--) {
          const z = zombies[j];
          if (Math.hypot(z.x - gr.tx, z.z - gr.tz) < gr.radius + z.radius) {
            damageZombie(z, gr.dmg, false);
          }
        }
        scene.remove(gr.mesh);
        grenades.splice(i, 1);
      } else {
        const x = gr.sx + (gr.tx - gr.sx) * gr.t;
        const z = gr.sz + (gr.tz - gr.sz) * gr.t;
        const y = 0.8 + Math.sin(gr.t * Math.PI) * 3.8;
        gr.mesh.position.set(x, y, z);
      }
    }

    // 10. Move Zombies & Check Player Damage
    if (state.hurtCooldown > 0) state.hurtCooldown -= dt;
    let activeBoss = null;

    for (let i = 0; i < zombies.length; i++) {
      const z = zombies[i];
      if (z.type === "boss") activeBoss = z;
      if (z.freezeTimer > 0) z.freezeTimer -= dt;
      const spd = z.speed * (z.freezeTimer > 0 ? 0.48 : 1);
      const dx = state.playerX - z.x;
      const dz = state.playerZ - z.z;
      const dist = Math.hypot(dx, dz) || 1;
      z.x += (dx / dist) * spd * dt;
      z.z += (dz / dist) * spd * dt;

      // Light separation from neighboring zombies
      for (let j = Math.max(0, i - 6); j < i; j++) {
        const o = zombies[j];
        const sx = z.x - o.x;
        const sz = z.z - o.z;
        const sd2 = sx * sx + sz * sz;
        const minD = (z.radius + o.radius) * 0.78;
        if (sd2 > 0.001 && sd2 < minD * minD) {
          const sd = Math.sqrt(sd2);
          const push = (minD - sd) * 0.35;
          z.x += (sx / sd) * push;
          z.z += (sz / sd) * push;
        }
      }

      z.bob += dt * 7;
      z.mesh.position.set(z.x, Math.abs(Math.sin(z.bob)) * 0.1, z.z);
      z.mesh.rotation.y = Math.atan2(dx, dz);

      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        z.mesh.userData.head.material = E.SHARED.zHitMat;
        z.mesh.userData.body.material = E.SHARED.zHitMat;
      } else if (z.freezeTimer > 0) {
        z.mesh.userData.head.material = E.SHARED.zFreezeMat;
        z.mesh.userData.body.material = E.SHARED.zFreezeMat;
      } else {
        z.mesh.userData.head.material = z.mesh.userData.baseSkin;
        z.mesh.userData.body.material = z.mesh.userData.baseShirt;
      }

      if (dist < z.radius + 0.65 && state.hurtCooldown <= 0) {
        state.hurtCooldown = isChill ? 0.72 : 0.48;
        state.hp -= z.dmg;
        SFX.playHurt();
        updateHUD();
        if (state.hp <= 0) {
          state.hp = 0;
          updateHUD();
          openEndModal(false);
          return;
        }
      }
    }

    if (activeBoss) {
      bossBannerEl.classList.remove("hidden");
      bossBarFillEl.style.width = Math.max(0, Math.min(100, (activeBoss.hp / activeBoss.maxHp) * 100)) + "%";
    } else {
      bossBannerEl.classList.add("hidden");
    }

    // 11. Magnetize & Collect Gold Coins + XP Level-Up
    if (state.levelUpCooldown > 0) {
      state.levelUpCooldown = Math.max(0, state.levelUpCooldown - dt);
    }
    if (state.coinComboTimer > 0) {
      state.coinComboTimer -= dt;
      if (state.coinComboTimer <= 0) state.coinCombo = 0;
    }
    for (let i = coins.length - 1; i >= 0; i--) {
      const c = coins[i];
      c.spin += dt * 3.5;
      c.mesh.rotation.y = c.spin;
      const dx = state.playerX - c.x;
      const dz = state.playerZ - c.z;
      const d = Math.hypot(dx, dz);
      if (d < state.magnetRadius) {
        const pull = Math.min(1, dt * 11);
        c.x += dx * pull;
        c.z += dz * pull;
        c.mesh.position.set(c.x, 0.35, c.z);
        if (d < 0.85) {
          scene.remove(c.mesh);
          coins.splice(i, 1);
          state.coins += c.value;
          state.xp += c.value;
          state.coinCombo++;
          state.coinComboTimer = 0.7;
          SFX.playCoin(state.coinCombo);
          bumpCoins();
          if (state.xp >= state.xpToNext && state.levelUpCooldown <= 0) {
            state.xp = Math.max(0, state.xp - state.xpToNext);
            state.level++;
            state.xpToNext = Math.round(state.xpToNext * 1.55 + 18);
            state.levelUpCooldown = 12;
            updateHUD();
            openUpgradePicker();
            return;
          }
          updateHUD();
        }
      }
    }

    // 12. Visual ring effects
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      e.life -= dt;
      if (e.life <= 0) {
        scene.remove(e.mesh);
        e.mesh.geometry.dispose();
        e.mesh.material.dispose();
        effects.splice(i, 1);
      } else {
        const p = 1 - e.life / e.maxLife;
        const sc = e.startScale + (e.endScale - e.startScale) * p;
        e.mesh.scale.setScalar(sc);
        e.mesh.material.opacity = (1 - p) * 0.85;
      }
    }

    // 13. Smooth Close-Up Chase Camera (tuned for portrait phones & landscape!)
    const isPortrait = window.innerWidth < window.innerHeight;
    const isShortLand = !isPortrait && window.innerHeight < 500;
    const camH = isPortrait ? 21.2 : isShortLand ? 16.0 : 19.2;
    const camZOff = isPortrait ? 17.2 : isShortLand ? 13.4 : 15.5;
    const tx = state.playerX * 0.88;
    const tz = state.playerZ * 0.88 + camZOff;
    camera.position.x += (tx - camera.position.x) * Math.min(1, dt * 6);
    camera.position.y += (camH - camera.position.y) * Math.min(1, dt * 5);
    camera.position.z += (tz - camera.position.z) * Math.min(1, dt * 6);
    camera.lookAt(state.playerX * 0.92, 0.3, state.playerZ * 0.92);
  }

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const rawDt = (now - lastTime) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;

    // Graduated fallback only if device genuinely sustains < 24 FPS
    if (perfTier !== "low" && state.started && !state.paused) {
      if (rawDt > 0.042) {
        slowFrames++;
        if (slowFrames >= 45) {
          slowFrames = 0;
          applyPerfTier(perfTier === "high" ? "mid" : "low");
        }
      } else {
        slowFrames = 0;
      }
    }

    update(dt);
    if (perfTier === "low") {
      shadowFrame = (shadowFrame + 1) % 3;
      if (shadowFrame === 0) renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }

  fitCamera();
  requestAnimationFrame(loop);
})();
