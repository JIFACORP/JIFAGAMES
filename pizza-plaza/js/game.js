// Core game loop: Joaquín, Francisca, Daniela, Ignacio (Moto Delivery), Pana Rabit, Heladería, Mesas VIP & Sucursales!
(function () {
  const E = window.PizzaEntities;
  const W = window.PizzaWorld;
  const SFX = window.SoundFX;

  const SAVE_KEY = "pizza_plaza_3d_save_v4";
  const STARTING_CASH = 80;
  const MAX_HEARTS = 3;

  // DOM refs
  const container = document.getElementById("game-container");
  const hud = document.getElementById("hud");
  const cashValueEl = document.getElementById("cash-value");
  const cashPillEl = document.getElementById("cash-pill");
  const expensePillEl = document.getElementById("expense-pill");
  const expenseValueEl = document.getElementById("expense-value");
  const servedValueEl = document.getElementById("served-value");
  const autoValueEl = document.getElementById("auto-value");
  const branchIconEl = document.getElementById("branch-icon");
  const branchValueEl = document.getElementById("branch-value");
  const levelBadgeEl = document.getElementById("level-badge");
  const levelHeartsEl = document.getElementById("level-hearts");
  const levelGoalEl = document.getElementById("level-goal");
  const levelTimerEl = document.getElementById("level-timer");
  const levelProgressFillEl = document.getElementById("level-progress-fill");
  const levelTitleEl = document.getElementById("level-title");
  const levelModal = document.getElementById("level-modal");
  const modalEmojiEl = document.getElementById("modal-emoji");
  const modalTitleEl = document.getElementById("modal-title");
  const modalSubtitleEl = document.getElementById("modal-subtitle");
  const modalBonusEl = document.getElementById("modal-bonus");
  const modalBreakdownEl = document.getElementById("modal-breakdown");
  const btnModalAction = document.getElementById("btn-modal-action");
  const hintChipEl = document.getElementById("hint-chip");
  const toastEl = document.getElementById("toast");
  const startOverlay = document.getElementById("start-overlay");
  const btnPlay = document.getElementById("btn-play");
  const btnMute = document.getElementById("btn-mute");
  const btnReset = document.getElementById("btn-reset");
  const joystickZone = document.getElementById("joystick-zone");
  const joystickBase = document.getElementById("joystick-base");
  const joystickKnob = document.getElementById("joystick-knob");

  // Smart 3-tier device detection:
  // - "high": iPhone/iPad (incl. iPhone 17 Pro Max), Mac/PC, flagship Android -> crisp Retina DPR + 2048 soft shadows
  // - "mid": mid-range Android tablets/phones -> balanced DPR 1.5 + 1024 soft shadows
  // - "low": budget Android (Galaxy A04, A20, etc.) & Smart TVs -> fast DPR 1 + 512 basic shadows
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

  // Three.js scene setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8ed6ff);
  scene.fog = new THREE.Fog(0x9ce0ff, 34, 78);

  const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.5, 130);
  camera.position.set(0, 18.0, 16.0);
  camera.lookAt(0, 0, 0.8);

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
  renderer.toneMappingExposure = 0.88;
  container.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xfff7e6, 0x4b7a38, perfTier === "low" ? 0.68 : 0.56);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d2, perfTier === "low" ? 0.96 : 0.86);
  sunLight.position.set(18, 28, 15);
  sunLight.castShadow = true;
  const initShadowSize = perfTier === "low" ? 512 : (perfTier === "mid" ? 1024 : 2048);
  sunLight.shadow.mapSize.set(initShadowSize, initShadowSize);

  // Refine tier using actual WebGL GPU string when exposed (only downgrades known weak mobile GPUs)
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
        hemiLight.intensity = 0.68;
        sunLight.intensity = 0.96;
        sunLight.shadow.mapSize.set(512, 512);
      }
    }
  } catch (_) {}

  function applyPerfTier(newTier) {
    perfTier = newTier;
    renderer.setPixelRatio(getTargetPixelRatio());
    const isLow = perfTier === "low";
    renderer.shadowMap.type = isLow ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = !isLow;
    renderer.toneMapping = isLow ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
    hemiLight.intensity = isLow ? 0.68 : 0.56;
    sunLight.intensity = isLow ? 0.96 : 0.86;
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

  window.__PIZZA_PLAZA_PERF__ = () => ({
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
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 78;
  sunLight.shadow.camera.left = -24;
  sunLight.shadow.camera.right = 24;
  sunLight.shadow.camera.top = 22;
  sunLight.shadow.camera.bottom = -22;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Build world & cast of characters!
  const world = W.buildWorld(scene);
  const player = E.createPlayer(scene);
  const panaRabit = E.createPanaRabit(scene);
  const ignacioMoto = E.createIgnacioMoto(scene);
  const particles = E.createParticles(scene);

  // Sucursales / Branches configuration
  const BRANCHES = [
    { icon: "🌳", short: "Plaza", fullName: "Plaza del Parque", mult: 1, nextCost: 2400 },
    { icon: "🏖️", short: "Playa", fullName: "Costanera en la Playa", mult: 2, nextCost: 5800 },
    { icon: "❄️", short: "Nieve", fullName: "Campamento en la Nieve", mult: 3.5, nextCost: 12500 },
    { icon: "🎡", short: "Neón", fullName: "Feria Nocturna Neón", mult: 5.5, nextCost: 25000 }
  ];

  function getBranchInfo(branchNum) {
    const idx = (branchNum - 1) % BRANCHES.length;
    const preset = BRANCHES[idx];
    const loops = Math.floor((branchNum - 1) / BRANCHES.length);
    const mult = +(preset.mult * Math.pow(2.5, loops)).toFixed(1);
    const nextCost = Math.round(preset.nextCost * Math.pow(3.2, loops));
    return {
      icon: preset.icon,
      short: preset.short,
      fullName: loops > 0 ? preset.fullName + " ★" + (loops + 1) : preset.fullName,
      mult,
      nextCost
    };
  }

  // Level definitions (calmer, relaxed pace focused on cozy money management)
  const LEVEL_PRESETS = [
    { target: 10, time: 110, cookMult: 1.0, bonus: 80, vipGap: 26, patience: 0, title: "Apertura Tranquila" },
    { target: 18, time: 115, cookMult: 1.0, bonus: 130, vipGap: 24, patience: 38, title: "Mañana en la Plaza" },
    { target: 28, time: 120, cookMult: 1.02, bonus: 190, vipGap: 22, patience: 34, title: "Tarde de Pizzas" },
    { target: 40, time: 125, cookMult: 1.04, bonus: 260, vipGap: 20, patience: 30, title: "Festival Gourmet" },
    { target: 55, time: 130, cookMult: 1.06, bonus: 350, vipGap: 18, patience: 27, title: "Gran Franquicia" }
  ];

  function getLevelConfig(lvl) {
    if (lvl <= LEVEL_PRESETS.length) return LEVEL_PRESETS[lvl - 1];
    const extra = lvl - LEVEL_PRESETS.length;
    return {
      target: Math.round(55 * Math.pow(1.22, extra)),
      time: 130,
      cookMult: Math.min(1.18, 1.06 + extra * 0.02),
      bonus: Math.round((350 + extra * 110) * getBranchInfo(state.branch).mult),
      vipGap: Math.max(14, 18 - extra),
      patience: Math.max(20, 27 - extra * 1.2),
      title: "Día " + lvl + " en la Plaza"
    };
  }

  // Game state
  const state = {
    started: false,
    paused: false,
    branch: 1,
    level: 1,
    levelServed: 0,
    levelTimeLeft: LEVEL_PRESETS[0].time,
    cash: STARTING_CASH,
    hearts: MAX_HEARTS,
    served: 0,
    turboLevel: 0,
    gourmetLevel: 0,
    beltDough1: false,
    oven2: false,
    beltPizza1: false,
    beltPizza2: false,
    panaRabit: false,
    patineta: false,
    mesasVip: false,
    heladeria: false,
    beltHelado: false,
    motoIgnacio: false,
    beltDelivery: false,
    cashCombo: 0,
    cashComboTimer: 0,
    lastHint: ""
  };

  function createBeltRoute(points) {
    const segLens = [];
    let totalLen = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const len = points[i].distanceTo(points[i + 1]);
      segLens.push(len);
      totalLen += len;
    }
    return { points, segLens, totalLen };
  }

  function sampleBeltRoute(route, dist) {
    let rem = Math.max(0, Math.min(route.totalLen, dist));
    for (let i = 0; i < route.segLens.length; i++) {
      const sl = route.segLens[i];
      if (rem <= sl || i === route.segLens.length - 1) {
        const lt = sl > 0.0001 ? rem / sl : 0;
        return new THREE.Vector3().lerpVectors(route.points[i], route.points[i + 1], lt);
      }
      rem -= sl;
    }
    return route.points[route.points.length - 1].clone();
  }

  const routeDough1 = createBeltRoute([
    new THREE.Vector3(-9.15, 0.82, -3.4),
    new THREE.Vector3(-6.65, 0.82, -3.4)
  ]);
  const routeDough2 = createBeltRoute([
    new THREE.Vector3(-10.8, 0.88, -4.35),
    new THREE.Vector3(-10.8, 0.88, -5.55),
    new THREE.Vector3(-0.65, 0.88, -5.55),
    new THREE.Vector3(-0.65, 0.88, -3.4)
  ]);
  const routePizza1 = createBeltRoute([
    new THREE.Vector3(-4.6, 0.78, -1.05),
    new THREE.Vector3(-4.6, 0.78, 4.9)
  ]);
  const routePizza2 = createBeltRoute([
    new THREE.Vector3(1.4, 0.78, -1.05),
    new THREE.Vector3(1.4, 0.78, 4.9)
  ]);
  const routeIceCream = createBeltRoute([
    new THREE.Vector3(7.4, 0.78, -1.05),
    new THREE.Vector3(7.4, 0.78, 4.9)
  ]);
  const routeDelivery = createBeltRoute([
    new THREE.Vector3(7.4, 0.86, -1.05),
    new THREE.Vector3(10.8, 0.86, -0.8)
  ]);

  // Dynamic collections
  const binPizzas = [];
  const supplyBeltItems = [];
  const autoBeltItems = [];
  const flyingItems = [];
  const groundCash = [];
  const customers = [];
  const vipDiners = [];
  const popAnims = [];

  // Timers
  let supplySpawnTimer = 0;
  let binRefillTimer = 0;
  let pickupTimer = 0;
  let depositTimer = 0;
  let outputPickupTimer = 0;
  let serveTimer = 0;
  let deliveryLoadTimer = 0;
  let spendTimer = 0;
  let activeDwellPad = null;
  let padDwellTimer = 0;
  let padSpendUnlocked = false;
  const PAD_TRIGGER_RADIUS = 1.08;
  const PAD_STAY_RADIUS = 1.28;
  const PAD_DWELL_SECONDS = 0.6;

  // Shared lightweight radial progress ring shown only while standing still on a pad to confirm purchase
  const dwellCanvas = document.createElement("canvas");
  dwellCanvas.width = 128;
  dwellCanvas.height = 128;
  const dwellCtx = dwellCanvas.getContext("2d");
  const dwellTex = new THREE.CanvasTexture(dwellCanvas);
  dwellTex.encoding = THREE.sRGBEncoding;
  const dwellRingMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.15, 3.15),
    new THREE.MeshBasicMaterial({ map: dwellTex, transparent: true, depthWrite: false })
  );
  dwellRingMesh.rotation.x = -Math.PI / 2;
  dwellRingMesh.position.y = 0.09;
  dwellRingMesh.visible = false;
  scene.add(dwellRingMesh);
  let lastDwellPct = -1;
  let lastDwellReady = false;

  function drawDwellRing(progress, ready) {
    const pct = Math.max(0, Math.min(100, Math.round(progress * 100)));
    if (pct === lastDwellPct && ready === lastDwellReady) return;
    lastDwellPct = pct;
    lastDwellReady = ready;
    dwellCtx.clearRect(0, 0, 128, 128);
    // Subtle dark track
    dwellCtx.beginPath();
    dwellCtx.arc(64, 64, 54, 0, Math.PI * 2);
    dwellCtx.strokeStyle = "rgba(17, 92, 42, 0.35)";
    dwellCtx.lineWidth = 10;
    dwellCtx.stroke();
    // Bright radial charge arc
    const start = -Math.PI / 2;
    const end = start + Math.PI * 2 * (ready ? 1 : progress);
    dwellCtx.beginPath();
    dwellCtx.arc(64, 64, 54, start, end);
    dwellCtx.strokeStyle = ready ? "#22e564" : "#ffe066";
    dwellCtx.lineWidth = 10;
    dwellCtx.lineCap = "round";
    dwellCtx.stroke();
    dwellTex.needsUpdate = true;
  }

  let noSupplyTimer = 0;
  let noSupplyToastCooldown = 0;
  let autoDough1Timer = 0;
  let autoDough2Timer = 0;
  let steamTimer = 0;
  let vipCooldown = 14;
  let saveTimer = 0;
  let elapsed = 0;
  let toastTimer = 0;

  // Input
  const keys = {};
  const joy = { active: false, id: null, originX: 0, originY: 0, dx: 0, dy: 0, maxR: 46 };

  function getBillValue() {
    const bMult = getBranchInfo(state.branch).mult;
    const gMult = Math.pow(1.34, state.gourmetLevel);
    return Math.max(10, Math.round(10 * bMult * gMult));
  }

  function getDoughCost() {
    const bMult = getBranchInfo(state.branch).mult;
    return Math.max(3, Math.round(3 * bMult));
  }

  function getDailyExpenses() {
    const bMult = getBranchInfo(state.branch).mult;
    const rent = Math.round((25 + Math.min(6, state.level - 1) * 12) * bMult);
    const staff =
      Math.round(15 * bMult) + // Francisca
      (state.oven2 ? Math.round(18 * bMult) : 0) +
      (state.panaRabit ? Math.round(12 * bMult) : 0) +
      (state.heladeria ? Math.round(20 * bMult) : 0) +
      (state.motoIgnacio ? Math.round(22 * bMult) : 0);
    const beltCount =
      (state.beltDough1 ? 1 : 0) +
      (state.beltPizza1 ? 1 : 0) +
      (state.beltPizza2 ? 1 : 0) +
      (state.beltHelado ? 1 : 0) +
      (state.beltDelivery ? 1 : 0);
    const upkeep = beltCount * Math.round(6 * bMult);
    return {
      rent,
      staff,
      upkeep,
      total: rent + staff + upkeep
    };
  }

  function hasActiveSupplyInFlight() {
    if (player.foodItems.length > 0) return true;
    if (groundCash.length > 0) return true;
    if (autoBeltItems.length > 0) return true;
    if (flyingItems.some((f) => !f.isBinRefill)) return true;
    for (let i = 0; i < world.ovens.length; i++) {
      const ov = world.ovens[i];
      if (!ov.unlocked) continue;
      if (ov.isCooking || ov.rawStack.length > 0 || ov.bakedStack.length > 0) return true;
    }
    if (state.heladeria && world.iceCreamStand.stack.length > 0) return true;
    if (state.motoIgnacio && (ignacioMoto.state === "delivering" || ignacioMoto.orderCount > 0)) return true;
    return false;
  }

  function formatCash(n) {
    const v = Math.floor(n);
    if (v >= 1000000) return (v / 1000000).toFixed(2) + "M";
    if (v >= 10000) return (v / 1000).toFixed(1) + "k";
    return String(v);
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function countUnlockedMajor() {
    return (
      (state.beltDough1 ? 1 : 0) +
      (state.oven2 ? 1 : 0) +
      (state.beltPizza1 ? 1 : 0) +
      (state.beltPizza2 ? 1 : 0) +
      (state.panaRabit ? 1 : 0) +
      (state.patineta ? 1 : 0) +
      (state.mesasVip ? 1 : 0) +
      (state.heladeria ? 1 : 0) +
      (state.beltHelado ? 1 : 0) +
      (state.motoIgnacio ? 1 : 0)
    );
  }

  function seedBin(count) {
    for (let i = 0; i < count; i++) spawnBinPizza(false);
  }

  function spawnBinPizza(fromChute) {
    if (binPizzas.length >= 76) return;
    const mesh = E.createPizzaMesh(false);
    const b = world.binBounds;
    const idx = binPizzas.length;
    const layer = Math.floor(idx / 20);
    const col = idx % 4;
    const row = Math.floor((idx % 20) / 4);
    const tx = b.minX + 0.52 + col * 0.92 + (Math.random() - 0.5) * 0.35;
    const tz = b.minZ + 0.48 + row * 0.88 + (Math.random() - 0.5) * 0.35;
    const ty = 0.32 + layer * 0.145 + Math.random() * 0.04;

    if (fromChute) {
      const start = new THREE.Vector3(-11.4, 1.0, -4.5);
      const end = new THREE.Vector3(tx, ty, tz);
      scene.add(mesh);
      mesh.position.copy(start);
      flyingItems.push({
        mesh,
        start,
        end,
        height: 1.15,
        t: 0,
        duration: 0.3,
        spin: 2.2,
        isBinRefill: true,
        onArrive() {
          mesh.rotation.set(0, Math.random() * Math.PI * 2, 0);
          mesh.position.copy(end);
          binPizzas.push(mesh);
        }
      });
    } else {
      mesh.position.set(tx, ty, tz);
      mesh.rotation.set((Math.random() - 0.5) * 0.12, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.12);
      scene.add(mesh);
      binPizzas.push(mesh);
    }
  }

  function seedCrowd() {
    const total = 82;
    for (let i = 0; i < total; i++) {
      const c = E.createCustomer(scene, false, "pizza");
      const row = Math.floor(i / 17);
      const col = i % 17;
      c.targetX = -12.6 + col * 1.56 + (row % 2) * 0.45 + (Math.random() - 0.5) * 0.3;
      c.targetZ = 6.45 + row * 1.05 + Math.random() * 0.28;
      c.x = c.targetX + (Math.random() - 0.5) * 1.2;
      c.z = c.targetZ + Math.random() * 1.4;
      c.group.position.set(c.x, 0, c.z);
      customers.push(c);
    }
  }

  function ensureVipDiners() {
    if (vipDiners.length > 0) return;
    world.vipPatio.seatPositions.forEach((sp, idx) => {
      const d = E.createCustomer(scene, true, idx % 2 === 0 ? "pizza" : "icecream");
      d.group.position.set(sp.x, 0, sp.z + 0.92);
      d.group.rotation.y = Math.PI;
      d.bubble.visible = false;
      vipDiners.push(d);
    });
  }

  function assignCustomerSlot(c) {
    c.targetX = (Math.random() - 0.5) * 25.4;
    c.targetZ = 6.45 + Math.random() * 4.2;
    if (!c.isVip) {
      c.setWantType(state.heladeria && Math.random() < 0.36 ? "icecream" : "pizza");
    }
  }

  function showToast(text, duration) {
    toastEl.textContent = text;
    toastEl.classList.remove("hidden");
    toastEl.style.animation = "none";
    toastEl.offsetHeight;
    toastEl.style.animation = "";
    toastTimer = duration || 2.8;
  }

  function bumpCashPill() {
    cashPillEl.classList.remove("bump");
    cashPillEl.offsetHeight;
    cashPillEl.classList.add("bump");
    setTimeout(() => cashPillEl.classList.remove("bump"), 140);
  }

  let modalMode = null; // 'win' | 'fail' | 'branch' | 'bankrupt'

  function openBankruptcyModal(reason) {
    state.paused = true;
    modalMode = "bankrupt";
    if (SFX.playBankrupt) SFX.playBankrupt();
    else SFX.playSpend();
    modalEmojiEl.textContent = reason === "reputation" ? "💔" : "💸";
    modalTitleEl.textContent = reason === "reputation" ? "¡Local Cerrado!" : "¡Quiebra!";
    if (reason === "reputation") {
      modalSubtitleEl.textContent = "Se fueron demasiados clientes sin atender y perdiste tus 3 corazones.";
      modalBonusEl.textContent = "Reputación 0/3 ❤️";
    } else if (reason === "supplies") {
      modalSubtitleEl.textContent = "Te quedaste sin efectivo para comprar masa ($" + getDoughCost() + ") y sin pedidos en curso.";
      modalBonusEl.textContent = "Sin insumos • Día " + state.level;
    } else {
      const exp = getDailyExpenses();
      modalSubtitleEl.textContent = "La caja no alcanzó para pagar arriendo y sueldos al cierre del Día " + state.level + ".";
      modalBonusEl.textContent = "Faltó caja • Gastos -$" + formatCash(exp.total);
    }
    modalBonusEl.classList.remove("fail");
    modalBonusEl.classList.add("bankrupt");
    modalBreakdownEl.classList.add("hidden");
    btnModalAction.textContent = "REINICIAR LOCAL";
    levelModal.classList.remove("hidden");
    updateHUD();
  }

  function openLevelWinModal() {
    const cfg = getLevelConfig(state.level);
    const bonus = Math.round(cfg.bonus * getBranchInfo(state.branch).mult);
    const exp = getDailyExpenses();
    const cashBefore = Math.floor(state.cash);
    const cashAfter = cashBefore + bonus - exp.total;

    state.paused = true;
    state.cash = Math.max(0, cashAfter);

    const breakdownHtml =
      '<div class="bd-row"><span>Caja del día</span><span>$' + formatCash(cashBefore) + "</span></div>" +
      '<div class="bd-row"><span>Bono Día ' + state.level + '</span><span class="bd-pos">+$' + formatCash(bonus) + "</span></div>" +
      '<div class="bd-row"><span>Arriendo plaza</span><span class="bd-neg">-$' + formatCash(exp.rent) + "</span></div>" +
      '<div class="bd-row"><span>Sueldos equipo</span><span class="bd-neg">-$' + formatCash(exp.staff) + "</span></div>" +
      (exp.upkeep > 0
        ? '<div class="bd-row"><span>Mantención cintas</span><span class="bd-neg">-$' + formatCash(exp.upkeep) + "</span></div>"
        : "") +
      '<div class="bd-row bd-total"><span>Saldo final</span><span class="' +
      (cashAfter < 0 ? "bd-neg" : "bd-pos") +
      '">' +
      (cashAfter < 0 ? "-$" + formatCash(Math.abs(cashAfter)) : "$" + formatCash(cashAfter)) +
      "</span></div>";

    modalBreakdownEl.innerHTML = breakdownHtml;
    modalBreakdownEl.classList.remove("hidden");

    if (cashAfter < 0) {
      modalMode = "bankrupt";
      if (SFX.playBankrupt) SFX.playBankrupt();
      modalEmojiEl.textContent = "💸";
      modalTitleEl.textContent = "¡Quiebra en Día " + state.level + "!";
      modalSubtitleEl.textContent = "La caja no alcanzó para cubrir el arriendo y sueldos al cierre.";
      modalBonusEl.textContent = "Déficit -$" + formatCash(Math.abs(cashAfter));
      modalBonusEl.classList.remove("fail");
      modalBonusEl.classList.add("bankrupt");
      btnModalAction.textContent = "REINICIAR LOCAL";
      levelModal.classList.remove("hidden");
      updateHUD();
      return;
    }

    modalMode = "win";
    state.hearts = Math.min(MAX_HEARTS, (state.hearts || MAX_HEARTS) + 1);
    SFX.playUpgrade();
    particles.spawnConfetti(new THREE.Vector3(0, 3.2, 1.2), 45);
    modalEmojiEl.textContent = "🎉";
    modalTitleEl.textContent = "¡Día " + state.level + " Cerrado!";
    modalSubtitleEl.textContent = "Pagaste todos los gastos y recuperaste +1 ❤️ si faltaba.";
    const net = bonus - exp.total;
    modalBonusEl.textContent = (net >= 0 ? "+$" : "-$") + formatCash(Math.abs(net)) + " balance cierre";
    modalBonusEl.classList.remove("fail", "bankrupt");
    btnModalAction.textContent = "¡SIGUIENTE DÍA!";
    levelModal.classList.remove("hidden");
    updateHUD();
    saveProgress();
  }

  function openLevelFailModal() {
    const cfg = getLevelConfig(state.level);
    state.paused = true;
    modalMode = "fail";
    modalEmojiEl.textContent = "⏰";
    modalTitleEl.textContent = "¡Cerró el día!";
    modalSubtitleEl.textContent =
      "Atendieron " + state.levelServed + " / " + cfg.target + " pedidos. ¡Intenta nuevamente con calma!";
    modalBonusEl.textContent = "Día " + state.level + " • " + cfg.title;
    modalBonusEl.classList.remove("bankrupt");
    modalBonusEl.classList.add("fail");
    modalBreakdownEl.classList.add("hidden");
    btnModalAction.textContent = "REINTENTAR DÍA";
    levelModal.classList.remove("hidden");
  }

  function openNewBranchModal() {
    const bInfo = getBranchInfo(state.branch);
    state.paused = true;
    modalMode = "branch";
    SFX.playBranchUnlock();
    particles.spawnConfetti(new THREE.Vector3(0, 3.5, 1.0), 65);
    modalEmojiEl.textContent = bInfo.icon;
    modalTitleEl.textContent = "¡Nueva Sucursal!";
    modalSubtitleEl.textContent =
      "Abrieron \"" + bInfo.fullName + "\". ¡Todas las ventas ahora valen ×" + bInfo.mult + "!";
    modalBonusEl.textContent = "Ganancias ×" + bInfo.mult;
    modalBonusEl.classList.remove("fail", "bankrupt");
    modalBreakdownEl.classList.add("hidden");
    btnModalAction.textContent = "¡INAUGURAR SUCURSAL!";
    levelModal.classList.remove("hidden");
  }

  btnModalAction.addEventListener("click", () => {
    SFX.unlock();
    if (modalMode === "bankrupt") {
      try {
        localStorage.removeItem(SAVE_KEY);
      } catch (_) {}
      location.reload();
      return;
    }
    if (modalMode === "win") {
      state.level += 1;
    }
    const nextCfg = getLevelConfig(state.level);
    if (modalMode === "win" || modalMode === "fail" || modalMode === "branch") {
      state.levelServed = 0;
      state.levelTimeLeft = nextCfg.time;
    }
    state.paused = false;
    modalMode = null;
    noSupplyTimer = 0;
    modalBreakdownEl.classList.add("hidden");
    levelModal.classList.add("hidden");
    customers.forEach((c) => {
      c.waitTime = 0;
      c.bubble.material.color.setHex(0xffffff);
    });
    updateHUD();
    saveProgress();
    showToast("Día " + state.level + ": " + nextCfg.title, 2.4);
  });

  function updateHUD() {
    cashValueEl.textContent = formatCash(state.cash);
    servedValueEl.textContent = state.served;
    autoValueEl.textContent = countUnlockedMajor() + "/10";

    const exp = getDailyExpenses();
    if (expenseValueEl) expenseValueEl.textContent = "-$" + formatCash(exp.total);
    if (expensePillEl) expensePillEl.classList.toggle("warn", state.started && state.cash < exp.total);

    const bInfo = getBranchInfo(state.branch);
    branchIconEl.textContent = bInfo.icon;
    branchValueEl.textContent = bInfo.short + " ×" + bInfo.mult;

    const cfg = getLevelConfig(state.level);
    levelBadgeEl.textContent = "DÍA " + state.level;
    if (levelHeartsEl) {
      const h = Math.max(0, Math.min(MAX_HEARTS, state.hearts));
      levelHeartsEl.textContent = "❤️".repeat(h) + "🖤".repeat(MAX_HEARTS - h);
    }
    levelGoalEl.textContent = Math.min(state.levelServed, cfg.target) + " / " + cfg.target + " 🍕";
    levelTimerEl.textContent = formatTime(state.levelTimeLeft);
    levelTimerEl.classList.toggle("urgent", state.levelTimeLeft <= 15 && state.started && !state.paused);
    const pct = Math.min(100, (state.levelServed / cfg.target) * 100);
    levelProgressFillEl.style.width = pct + "%";
    levelTitleEl.textContent = cfg.title;

    // Visual cash tower on Joaquín's back (scaled smoothly to current bill value)
    const unit = Math.max(10, getBillValue());
    const targetBills = Math.min(20, Math.floor(state.cash / unit));
    while (player.cashVisuals.length < targetBills) {
      const m = E.createCashMesh();
      m.position.set(player.pos.x, 1.0 + player.cashVisuals.length * 0.145, player.pos.z);
      scene.add(m);
      player.cashVisuals.push({ mesh: m });
    }
    while (player.cashVisuals.length > targetBills) {
      const removed = player.cashVisuals.pop();
      scene.remove(removed.mesh);
    }
  }

  function flyItem(mesh, start, end, height, duration, onArrive, spin) {
    if (!mesh.parent) scene.add(mesh);
    mesh.position.copy(start);
    flyingItems.push({
      mesh,
      start: start.clone(),
      end: end.clone(),
      height: height || 2.0,
      t: 0,
      duration: duration || 0.34,
      spin: spin || 0,
      onArrive: onArrive || null
    });
  }

  function addPopAnim(obj) {
    obj.visible = true;
    obj.scale.setScalar(0.05);
    popAnims.push({ obj, t: 0, duration: 0.45 });
  }

  function getCookDuration() {
    // Ritmo más tranquilo y predecible (nunca se vuelve frenético)
    const base = Math.max(0.78, 1.55 * Math.pow(0.88, state.turboLevel));
    const cfg = getLevelConfig(state.level);
    return base * Math.min(1.2, cfg.cookMult);
  }

  function getBeltSpeed() {
    return Math.min(1.65, 0.72 + state.turboLevel * 0.16);
  }

  function applyStatsAndVisuals() {
    player.setSkateboard(state.patineta);
    // Velocidad controlada para jugar sin estrés en celular o PC
    player.speed = 5.6 + (state.patineta ? 1.3 : 0) + Math.min(1.4, state.turboLevel * 0.25);
    player.maxFood = 10 + (state.patineta ? 4 : 0) + Math.min(6, state.turboLevel * 2);
    world.ovens.forEach((ov) => {
      ov.turboRing.visible = state.turboLevel > 0;
    });
    panaRabit.unlocked = state.panaRabit;
    panaRabit.group.visible = state.panaRabit;
    world.vipPatio.unlocked = state.mesasVip;
    world.vipPatio.group.visible = state.mesasVip;
    if (state.mesasVip) {
      ensureVipDiners();
      vipDiners.forEach((d) => (d.group.visible = true));
    } else {
      vipDiners.forEach((d) => (d.group.visible = false));
    }
    world.iceCreamStand.unlocked = state.heladeria;
    world.iceCreamStand.group.visible = state.heladeria;
    world.iceCreamStand.hasOutBelt = state.beltHelado;
    world.beltIceCream.group.visible = state.beltHelado;

    world.deliveryStation.unlocked = state.motoIgnacio;
    world.deliveryStation.group.visible = state.motoIgnacio;
    world.deliveryStation.hasBelt = state.beltDelivery;
    world.beltDelivery.group.visible = state.beltDelivery;
    if (state.motoIgnacio && ignacioMoto.state === "hidden") {
      startIgnacioArrival();
    } else if (!state.motoIgnacio) {
      ignacioMoto.state = "hidden";
      ignacioMoto.group.visible = false;
    }

    world.applyBranchTheme(state.branch, hemiLight, sunLight);
  }

  function startIgnacioArrival() {
    ignacioMoto.state = "arriving";
    ignacioMoto.group.visible = true;
    ignacioMoto.group.position.set(12.6, 0, -13.5);
    ignacioMoto.group.rotation.set(0, 0, 0);
    ignacioMoto.orderCount = 0;
    ignacioMoto.orderTarget = 5 + Math.min(5, Math.floor(state.level / 2));
    ignacioMoto.setOrderUI(0, ignacioMoto.orderTarget);
    ignacioMoto.orderSprite.visible = false;
  }

  function updatePadVisibility() {
    const unlockedCount = countUnlockedMajor();
    const bInfo = getBranchInfo(state.branch);

    world.pads.forEach((p) => {
      if (p.id === "belt_pizza_2") {
        const show = state.oven2 && !state.beltPizza2;
        if (show && !p.visible) {
          p.visible = true;
          addPopAnim(p.group);
        }
        p.group.visible = p.visible && !p.completed;
      } else if (p.id === "belt_helado") {
        const show = state.heladeria && !state.beltHelado;
        if (show && !p.visible) {
          p.visible = true;
          addPopAnim(p.group);
        }
        p.group.visible = p.visible && !p.completed;
      } else if (p.id === "belt_delivery") {
        const show = state.motoIgnacio && !state.beltDelivery;
        if (show && !p.visible) {
          p.visible = true;
          addPopAnim(p.group);
        }
        p.group.visible = p.visible && !p.completed;
      } else if (p.id === "nueva_sucursal") {
        const show = unlockedCount >= 4;
        p.title = "SUCURSAL " + (state.branch + 1);
        if (p.cost !== bInfo.nextCost && p.remaining === p.cost) {
          p.cost = bInfo.nextCost;
          p.remaining = bInfo.nextCost;
        }
        if (show && !p.visible) {
          p.visible = true;
          p.cost = bInfo.nextCost;
          p.remaining = bInfo.nextCost;
          addPopAnim(p.group);
          showToast("🚚 ¡Ya podés abrir la Sucursal " + (state.branch + 1) + "!", 3.2);
        }
        p.group.visible = show && !p.completed;
      } else if (p.id === "turbo" || p.id === "gourmet") {
        p.group.visible = true;
      } else {
        p.group.visible = p.visible && !p.completed;
      }
      if (p.group.visible) {
        p.redraw(state.cash >= 1 && state.cash >= p.remaining);
      }
    });
  }

  function transitionToNewBranch() {
    // Clear dynamic meshes from old plaza cleanly before starting fresh in the new themed Sucursal!
    while (player.foodItems.length > 0) scene.remove(player.foodItems.pop().mesh);
    while (autoBeltItems.length > 0) scene.remove(autoBeltItems.pop().mesh);
    while (groundCash.length > 0) scene.remove(groundCash.pop().mesh);
    world.ovens.forEach((ov) => {
      while (ov.rawStack.length > 0) scene.remove(ov.rawStack.pop());
      while (ov.bakedStack.length > 0) scene.remove(ov.bakedStack.pop());
      ov.isCooking = false;
      ov.cookTimer = 0;
      ov.progGroup.visible = false;
      ov.hasOutBelt = false;
    });
    while (world.iceCreamStand.stack.length > 0) scene.remove(world.iceCreamStand.stack.pop());

    state.branch += 1;
    state.cash = 0;
    state.turboLevel = 0;
    state.gourmetLevel = 0;
    state.beltDough1 = false;
    state.oven2 = false;
    state.beltPizza1 = false;
    state.beltPizza2 = false;
    state.panaRabit = false;
    state.patineta = false;
    state.mesasVip = false;
    state.heladeria = false;
    state.beltHelado = false;
    state.motoIgnacio = false;
    state.beltDelivery = false;

    world.ovens[1].unlocked = false;
    world.ovens[1].group.visible = false;
    world.beltDough1.group.visible = false;
    world.beltDough2.group.visible = false;
    world.beltPizza1.group.visible = false;
    world.beltPizza2.group.visible = false;
    world.beltIceCream.group.visible = false;
    world.beltDelivery.group.visible = false;

    // Reset all pads scaled mildly for the higher income multiplier so pacing stays snappy!
    const costScale = Math.pow(1.45, state.branch - 1);
    const nextBInfo = getBranchInfo(state.branch);
    world.pads.forEach((p) => {
      p.completed = false;
      if (p.id === "nueva_sucursal") {
        p.visible = false;
        p.cost = nextBInfo.nextCost;
      } else {
        p.visible = p.startVisible !== false;
        p.cost = Math.round(p.baseCost * costScale);
      }
      if (p.id === "turbo") p.title = "TURBO NV.1";
      if (p.id === "gourmet") p.title = "GOURMET +$";
      p.remaining = p.cost;
      p.lastRemInt = -1;
      p.group.visible = p.visible;
    });

    customers.forEach((c) => c.setWantType("pizza"));
    player.pos.set(-7.6, 0, 3.85);

    applyStatsAndVisuals();
    updatePadVisibility();
    updateHUD();
    saveProgress();
    openNewBranchModal();
  }

  function completeUpgrade(pad) {
    SFX.playUpgrade();
    particles.spawnConfetti(new THREE.Vector3(pad.x, 1.5, pad.z), 34);

    if (pad.id === "nueva_sucursal") {
      transitionToNewBranch();
      return;
    }

    if (pad.id === "turbo") {
      state.turboLevel++;
      const costScale = Math.pow(1.45, state.branch - 1);
      pad.cost = Math.round(380 * costScale * Math.pow(1.62, state.turboLevel));
      pad.remaining = pad.cost;
      pad.title = "TURBO NV." + (state.turboLevel + 1);
      pad.lastRemInt = -1;
      applyStatsAndVisuals();
      showToast("⚡ ¡Turbo Chef Nv." + state.turboLevel + "!", 2.5);
      updatePadVisibility();
      saveProgress();
      return;
    }

    if (pad.id === "gourmet") {
      state.gourmetLevel++;
      const costScale = Math.pow(1.45, state.branch - 1);
      pad.cost = Math.round(500 * costScale * Math.pow(1.6, state.gourmetLevel));
      pad.remaining = pad.cost;
      pad.title = "GOURMET NV." + (state.gourmetLevel + 1);
      pad.lastRemInt = -1;
      showToast("👑 ¡Receta Gourmet Nv." + state.gourmetLevel + "! (+34% $)", 2.6);
      updatePadVisibility();
      updateHUD();
      saveProgress();
      return;
    }

    pad.completed = true;
    pad.group.visible = false;

    if (pad.id === "belt_dough_1") {
      state.beltDough1 = true;
      addPopAnim(world.beltDough1.group);
      showToast("⚙️ ¡Cinta de Masa para Francisca!", 2.5);
      if (state.oven2) addPopAnim(world.beltDough2.group);
    } else if (pad.id === "oven_2") {
      state.oven2 = true;
      world.ovens[1].unlocked = true;
      addPopAnim(world.ovens[1].group);
      showToast("👩‍🍳 ¡Llegó la maestra pizzera Daniela!", 2.8);
      if (state.beltDough1) addPopAnim(world.beltDough2.group);
    } else if (pad.id === "belt_pizza_1") {
      state.beltPizza1 = true;
      world.ovens[0].hasOutBelt = true;
      addPopAnim(world.beltPizza1.group);
      showToast("🚀 ¡Cinta de Pizzas de Francisca!", 2.5);
    } else if (pad.id === "belt_pizza_2") {
      state.beltPizza2 = true;
      world.ovens[1].hasOutBelt = true;
      addPopAnim(world.beltPizza2.group);
      showToast("🚀 ¡Cinta de Pizzas de Daniela!", 2.5);
    } else if (pad.id === "pana_rabit") {
      state.panaRabit = true;
      panaRabit.unlocked = true;
      panaRabit.pos.set(pad.x, 0, pad.z);
      addPopAnim(panaRabit.group);
      showToast("🐰🖤 ¡El Pana Rabit junta los billetes!", 3.0);
    } else if (pad.id === "patineta") {
      state.patineta = true;
      applyStatsAndVisuals();
      showToast("🛹 ¡Patineta Turbo para Joaquín!", 2.8);
    } else if (pad.id === "mesas_vip") {
      state.mesasVip = true;
      world.vipPatio.unlocked = true;
      ensureVipDiners();
      vipDiners.forEach((d) => (d.group.visible = true));
      addPopAnim(world.vipPatio.group);
      showToast("⛱️ ¡Terraza Mesas VIP abierta!", 2.7);
    } else if (pad.id === "heladeria") {
      state.heladeria = true;
      world.iceCreamStand.unlocked = true;
      addPopAnim(world.iceCreamStand.group);
      // Let part of the crowd immediately crave ice cream!
      customers.forEach((c, idx) => {
        if (!c.isVip && idx % 3 === 0) c.setWantType("icecream");
      });
      showToast("🍦 ¡Nuevo negocio: Heladería abierta!", 2.9);
    } else if (pad.id === "belt_helado") {
      state.beltHelado = true;
      world.iceCreamStand.hasOutBelt = true;
      addPopAnim(world.beltIceCream.group);
      showToast("🍦 ¡Cinta de Helados automática!", 2.6);
    } else if (pad.id === "moto_ignacio") {
      state.motoIgnacio = true;
      world.deliveryStation.unlocked = true;
      addPopAnim(world.deliveryStation.group);
      startIgnacioArrival();
      showToast("🛵 ¡Ignacio llegó en su Moto Delivery!", 3.0);
    } else if (pad.id === "belt_delivery") {
      state.beltDelivery = true;
      world.deliveryStation.hasBelt = true;
      addPopAnim(world.beltDelivery.group);
      showToast("📦 ¡Cinta directa a la Moto de Ignacio!", 2.8);
    }

    updatePadVisibility();
    updateHUD();
    saveProgress();
  }

  function spawnCashExplosion(originX, originZ, billsCount, valueEach, customMinZ, customMaxZ) {
    const minZ = typeof customMinZ === "number" ? customMinZ : 3.05;
    const maxZ = typeof customMaxZ === "number" ? customMaxZ : 4.7;
    for (let i = 0; i < billsCount; i++) {
      if (groundCash.length >= 165) {
        const idx = Math.floor(Math.random() * groundCash.length);
        groundCash[idx].value += valueEach;
        continue;
      }
      const mesh = E.createCashMesh();
      const start = new THREE.Vector3(originX, 1.4, originZ);
      const targetX = Math.max(-13.2, Math.min(10.6, originX + (Math.random() - 0.5) * 3.6));
      const targetZ = minZ + Math.random() * (maxZ - minZ);
      const targetY = 0.14 + Math.random() * 0.18;
      const bill = { mesh, value: valueEach, landed: false };
      flyItem(
        mesh,
        start,
        new THREE.Vector3(targetX, targetY, targetZ),
        2.5 + Math.random() * 1.4,
        0.36 + Math.random() * 0.16,
        () => {
          bill.landed = true;
          mesh.rotation.set(0, Math.random() * Math.PI, 0);
          groundCash.push(bill);
        },
        4.5
      );
    }
    SFX.playCashDrop();
  }

  function findHungryFrontCustomer(preferX, itemType) {
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < customers.length; i++) {
      const c = customers[i];
      if (c.state !== "hungry" || c.reserved) continue;
      if (c.z > 8.8) continue;
      const dx = Math.abs(c.x - preferX);
      const matchBonus = itemType && c.wantType === itemType ? -4.5 : 0;
      const vipBonus = c.isVip ? -3.0 : 0;
      const score = dx + (c.z - 6.2) * 1.8 + matchBonus + vipBonus;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  function recordOrderServed(count) {
    state.served += count;
    state.levelServed += count;
    const cfg = getLevelConfig(state.level);
    if (!state.paused && state.levelServed >= cfg.target) {
      openLevelWinModal();
    } else {
      updateHUD();
    }
  }

  function serveCustomerWithItem(itemMesh, itemType, startPos, customer) {
    customer.reserved = true;
    const endPos = new THREE.Vector3(customer.x, 1.35, customer.z);
    const bv = getBillValue();
    const isIce = itemType === "icecream";
    SFX.playServe();
    flyItem(
      itemMesh,
      startPos,
      endPos,
      2.3,
      0.29,
      () => {
        scene.remove(itemMesh);
        customer.state = "leaving";
        customer.leaveTimer = 0.45;
        customer.waitTime = 0;
        customer.bubble.visible = false;
        customer.bubble.material.color.setHex(0xffffff);

        if (customer.isVip) {
          SFX.playVip();
          particles.spawnBurst(endPos, 0xffe066, 14);
          spawnCashExplosion(customer.x, customer.z, 5, bv);
          showToast("👑 ¡Cliente VIP! +$" + formatCash(bv * 5), 1.7);
        } else if (isIce) {
          particles.spawnBurst(endPos, 0xff8fab, 7);
          spawnCashExplosion(customer.x, customer.z, 3, bv);
        } else {
          particles.spawnBurst(endPos, 0xfff3b0, 6);
          spawnCashExplosion(customer.x, customer.z, 2, bv);
        }
        recordOrderServed(1);
      },
      2.8
    );
  }

  function loadItemIntoIgnacioMoto(itemMesh, startPos) {
    const endPos = new THREE.Vector3(12.6, 1.45, -1.45);
    SFX.playDeposit(ignacioMoto.orderCount);
    flyItem(itemMesh, startPos, endPos, 1.75, 0.24, () => {
      scene.remove(itemMesh);
      if (ignacioMoto.state !== "waiting") return;
      ignacioMoto.orderCount += 1;
      ignacioMoto.setOrderUI(ignacioMoto.orderCount, ignacioMoto.orderTarget);
      // Bounce thermal box
      ignacioMoto.thermalBox.scale.set(1.18, 1.18, 1.18);
      setTimeout(() => ignacioMoto.thermalBox.scale.set(1, 1, 1), 110);

      if (ignacioMoto.orderCount >= ignacioMoto.orderTarget) {
        // Delivery complete! Ignacio honks, wheelies & drops a HUGE cash jackpot!
        ignacioMoto.state = "departing";
        ignacioMoto.orderSprite.visible = false;
        SFX.playHorn();
        const bv = getBillValue();
        const totalPay = bv * 11;
        particles.spawnBurst(endPos, 0xfacc15, 16);
        spawnCashExplosion(10.2, 0.2, 9, Math.round(totalPay / 9), 0.6, 3.6);
        showToast("🛵 ¡Ignacio salió a repartir! +$" + formatCash(totalPay), 2.3);
        recordOrderServed(3);
      }
    });
  }

  function stackMeshesOnPad(stack, padPos, maxPerCol, yStep) {
    const perCol = maxPerCol || 12;
    const step = yStep || 0.16;
    for (let i = 0; i < stack.length; i++) {
      const col = Math.floor(i / perCol);
      const idx = i % perCol;
      const ox = col === 0 ? 0 : col % 2 === 1 ? -0.52 : 0.52;
      const tx = padPos.x + (stack.length > perCol ? ox : 0);
      const ty = padPos.y + 0.08 + idx * step;
      const tz = padPos.z;
      const m = stack[i];
      m.position.x += (tx - m.position.x) * 0.25;
      m.position.y += (ty - m.position.y) * 0.25;
      m.position.z += (tz - m.position.z) * 0.25;
    }
  }

  // Controls
  function getMoveInput() {
    let ix = 0;
    let iz = 0;
    if (keys["KeyW"] || keys["ArrowUp"]) iz -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) iz += 1;
    if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
    if (joy.active) {
      ix += joy.dx;
      iz += joy.dy;
    }
    const len = Math.hypot(ix, iz);
    if (len > 1) {
      ix /= len;
      iz /= len;
    }
    return { x: ix, z: iz };
  }

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    if (!state.started && (e.code === "Enter" || e.code === "Space")) {
      startGame();
    }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
  });

  function onPointerDown(e) {
    if (!state.started || state.paused) return;
    if (e.target.closest("button") || e.target.closest("a")) return;
    SFX.unlock();
    if (joy.active) return;
    joy.active = true;
    joy.id = e.pointerId;
    joy.originX = e.clientX;
    joy.originY = e.clientY;
    joy.dx = 0;
    joy.dy = 0;
    joystickBase.style.left = joy.originX + "px";
    joystickBase.style.top = joy.originY + "px";
    joystickKnob.style.transform = "translate(0px, 0px)";
    joystickZone.classList.remove("hidden");
  }

  function onPointerMove(e) {
    if (!joy.active || e.pointerId !== joy.id) return;
    const rawX = e.clientX - joy.originX;
    const rawY = e.clientY - joy.originY;
    const dist = Math.hypot(rawX, rawY);
    const clamp = Math.min(dist, joy.maxR);
    const nx = dist > 0.001 ? rawX / dist : 0;
    const ny = dist > 0.001 ? rawY / dist : 0;
    joy.dx = nx * (clamp / joy.maxR);
    joy.dy = ny * (clamp / joy.maxR);
    joystickKnob.style.transform = `translate(${nx * clamp}px, ${ny * clamp}px)`;
  }

  function onPointerUp(e) {
    if (!joy.active || e.pointerId !== joy.id) return;
    joy.active = false;
    joy.id = null;
    joy.dx = 0;
    joy.dy = 0;
    joystickZone.classList.add("hidden");
  }

  container.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  function startGame() {
    SFX.unlock();
    state.started = true;
    startOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    updateHUD();
    updatePadVisibility();
  }

  btnPlay.addEventListener("click", startGame);

  btnMute.addEventListener("click", () => {
    SFX.unlock();
    const muted = SFX.toggleMute();
    btnMute.textContent = muted ? "🔇" : "🔊";
  });

  btnReset.addEventListener("click", () => {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (_) {}
    location.reload();
  });

  // Save / Load
  function saveProgress() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          branch: state.branch,
          level: state.level,
          levelServed: state.levelServed,
          levelTimeLeft: state.levelTimeLeft,
          cash: Math.floor(state.cash),
          hearts: state.hearts,
          served: state.served,
          turboLevel: state.turboLevel,
          gourmetLevel: state.gourmetLevel,
          beltDough1: state.beltDough1,
          oven2: state.oven2,
          beltPizza1: state.beltPizza1,
          beltPizza2: state.beltPizza2,
          panaRabit: state.panaRabit,
          patineta: state.patineta,
          mesasVip: state.mesasVip,
          heladeria: state.heladeria,
          beltHelado: state.beltHelado,
          motoIgnacio: state.motoIgnacio,
          beltDelivery: state.beltDelivery,
          pads: world.pads.map((p) => ({
            id: p.id,
            remaining: p.remaining,
            completed: p.completed,
            cost: p.cost,
            visible: p.visible
          }))
        })
      );
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.branch === "number" && d.branch >= 1) state.branch = Math.floor(d.branch);
      if (typeof d.level === "number" && d.level >= 1) state.level = Math.floor(d.level);
      if (typeof d.levelServed === "number") state.levelServed = Math.max(0, d.levelServed);
      state.levelTimeLeft =
        typeof d.levelTimeLeft === "number" && d.levelTimeLeft > 1
          ? d.levelTimeLeft
          : getLevelConfig(state.level).time;
      if (typeof d.cash === "number") state.cash = d.cash;
      if (typeof d.hearts === "number") {
        state.hearts = Math.max(1, Math.min(MAX_HEARTS, Math.floor(d.hearts)));
      }
      if (typeof d.served === "number") state.served = d.served;
      if (typeof d.turboLevel === "number") state.turboLevel = d.turboLevel;
      if (typeof d.gourmetLevel === "number") state.gourmetLevel = d.gourmetLevel;

      state.beltDough1 = !!d.beltDough1;
      state.oven2 = !!d.oven2;
      state.beltPizza1 = !!d.beltPizza1;
      state.beltPizza2 = !!d.beltPizza2;
      state.panaRabit = !!d.panaRabit;
      state.patineta = !!d.patineta;
      state.mesasVip = !!d.mesasVip;
      state.heladeria = !!d.heladeria;
      state.beltHelado = !!d.beltHelado;
      state.motoIgnacio = !!d.motoIgnacio;
      state.beltDelivery = !!d.beltDelivery;

      if (state.beltDough1) world.beltDough1.group.visible = true;
      if (state.oven2) {
        world.ovens[1].unlocked = true;
        world.ovens[1].group.visible = true;
      }
      if (state.beltDough1 && state.oven2) world.beltDough2.group.visible = true;
      if (state.beltPizza1) {
        world.ovens[0].hasOutBelt = true;
        world.beltPizza1.group.visible = true;
      }
      if (state.beltPizza2) {
        world.ovens[1].hasOutBelt = true;
        world.beltPizza2.group.visible = true;
      }

      if (Array.isArray(d.pads)) {
        d.pads.forEach((sp) => {
          const pad = world.pads.find((p) => p.id === sp.id);
          if (!pad) return;
          if (typeof sp.cost === "number") pad.cost = sp.cost;
          pad.remaining = typeof sp.remaining === "number" ? sp.remaining : pad.cost;
          pad.completed = !!sp.completed;
          if (typeof sp.visible === "boolean") pad.visible = sp.visible;
        });
      }
      const turboPad = world.pads.find((p) => p.id === "turbo");
      if (turboPad && state.turboLevel > 0) turboPad.title = "TURBO NV." + (state.turboLevel + 1);
      const gourmetPad = world.pads.find((p) => p.id === "gourmet");
      if (gourmetPad && state.gourmetLevel > 0) gourmetPad.title = "GOURMET NV." + (state.gourmetLevel + 1);

      if (state.heladeria) {
        customers.forEach((c, idx) => {
          if (!c.isVip && idx % 3 === 0) c.setWantType("icecream");
        });
      }

      applyStatsAndVisuals();
      updatePadVisibility();
    } catch (_) {}
  }

  function updateGuide() {
    let target = null;
    let hint = "";
    const carrying = player.getFoodType();

    if (!state.started || state.paused) {
      world.guideArrow.visible = false;
      return;
    }

    if (carrying === "baked" || carrying === "icecream") {
      if (state.motoIgnacio && ignacioMoto.state === "waiting" && !state.beltDelivery) {
        target = world.deliveryStation.loadPos;
        hint = "🛵 ¡Cargá el pedido en la moto de Ignacio!";
      } else {
        target = new THREE.Vector3(player.pos.x, 0, 5.1);
        hint = carrying === "icecream" ? "🍦 ¡Serví los helados en la cerca!" : "🍕 ¡Serví las pizzas a la multitud!";
      }
    } else if (carrying === "raw") {
      const ov = world.ovens.find((o) => o.unlocked && o.rawStack.length < 18) || world.ovens[0];
      target = ov.inputPos;
      hint = "¡Llevale la masa al horno!";
    } else {
      const affordablePad = world.pads
        .filter((p) => p.group.visible && !p.completed && state.cash >= p.remaining)
        .sort((a, b) => a.remaining - b.remaining)[0];

      if (affordablePad) {
        target = new THREE.Vector3(affordablePad.x, 0, affordablePad.z);
        hint = "¡Comprá " + affordablePad.title + " ($" + formatCash(affordablePad.remaining) + ")!";
      } else if (!state.panaRabit && groundCash.length >= 4) {
        target = groundCash[0].mesh.position;
        hint = "¡Juntá los billetes (o desbloqueá al Pana Rabit)!";
      } else if (state.heladeria && !state.beltHelado && world.iceCreamStand.stack.length > 0) {
        target = world.iceCreamStand.outputPos;
        hint = "🍦 ¡Agarrá helados de la Heladería!";
      } else {
        const ovWithBaked = world.ovens.find((o) => o.unlocked && o.bakedStack.length > 0 && !o.hasOutBelt);
        if (ovWithBaked) {
          target = ovWithBaked.outputPos;
          hint = "¡Agarrá las pizzas recién horneadas!";
        } else if (!state.beltDough1) {
          target = new THREE.Vector3(-10.4, 0, -1.5);
          hint = "Juntá pizzas crudas en el cajón";
        } else {
          hint = "✨ Mejorá Gourmet +$, Turbo o abrí la próxima Sucursal";
        }
      }
    }

    if (hint !== state.lastHint) {
      state.lastHint = hint;
      hintChipEl.textContent = hint;
      hintChipEl.classList.toggle("empty", !hint);
    }

    if (target) {
      world.guideArrow.visible = true;
      world.guideArrow.position.set(player.pos.x, 0.22, player.pos.z);
      const dx = target.x - player.pos.x;
      const dz = target.z - player.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.8) {
        world.guideArrow.rotation.y = Math.atan2(dx, dz);
        world.guideArrow.scale.setScalar(1 + Math.sin(elapsed * 8) * 0.14);
      } else {
        world.guideArrow.visible = false;
      }
    } else {
      world.guideArrow.visible = false;
    }
  }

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
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitCamera);
  }

  // Main simulation loop
  function update(dt) {
    elapsed += dt;

    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add("hidden");
    }

    // Level countdown
    if (state.started && !state.paused) {
      state.levelTimeLeft = Math.max(0, state.levelTimeLeft - dt);
      if (Math.floor(elapsed * 4) !== Math.floor((elapsed - dt) * 4)) {
        const cfg = getLevelConfig(state.level);
        levelTimerEl.textContent = formatTime(state.levelTimeLeft);
        levelTimerEl.classList.toggle("urgent", state.levelTimeLeft <= 15);
        levelGoalEl.textContent = Math.min(state.levelServed, cfg.target) + " / " + cfg.target + " 🍕";
      }
      if (state.levelTimeLeft <= 0) {
        openLevelFailModal();
      }
    }

    // Animate beach ocean gently if visible
    if (world.ocean.visible) {
      world.ocean.position.z = -27 + Math.sin(elapsed * 1.8) * 0.55;
    }

    // Scroll conveyor belt textures
    const beltSpd = getBeltSpeed();
    world.supplyBelt.beltTextures.forEach((tex) => (tex.offset.y += dt * 1.45));
    if (state.beltDough1) world.beltDough1.beltTextures.forEach((t) => (t.offset.y += dt * 1.8 * beltSpd));
    if (state.beltDough1 && state.oven2) world.beltDough2.beltTextures.forEach((t) => (t.offset.y += dt * 1.8 * beltSpd));
    if (state.beltPizza1) world.beltPizza1.beltTextures.forEach((t) => (t.offset.y += dt * 1.9 * beltSpd));
    if (state.beltPizza2) world.beltPizza2.beltTextures.forEach((t) => (t.offset.y += dt * 1.9 * beltSpd));
    if (state.beltHelado) world.beltIceCream.beltTextures.forEach((t) => (t.offset.y += dt * 1.9 * beltSpd));
    if (state.beltDelivery) world.beltDelivery.beltTextures.forEach((t) => (t.offset.y += dt * 1.9 * beltSpd));

    // Food truck chute raw dough stream
    supplySpawnTimer -= dt;
    if (supplySpawnTimer <= 0) {
      supplySpawnTimer = 0.44;
      const m = E.createPizzaMesh(false);
      m.position.set(-11.4 + (Math.random() - 0.5) * 0.5, 1.72, -9.0);
      scene.add(m);
      supplyBeltItems.push({ mesh: m, t: 0 });
    }
    for (let i = supplyBeltItems.length - 1; i >= 0; i--) {
      const it = supplyBeltItems[i];
      it.t += dt * 0.44;
      if (it.t >= 1) {
        scene.remove(it.mesh);
        supplyBeltItems.splice(i, 1);
        spawnBinPizza(true);
      } else {
        it.mesh.position.z = -9.0 + it.t * 4.5;
        it.mesh.position.y = 1.72 - it.t * 0.65;
        it.mesh.rotation.y += dt * 0.6;
      }
    }

    binRefillTimer -= dt;
    if (binRefillTimer <= 0 && binPizzas.length < 56) {
      binRefillTimer = 0.2;
      spawnBinPizza(true);
    }

    // Joaquín movement
    const input = state.started && !state.paused ? getMoveInput() : { x: 0, z: 0 };
    player.velX = input.x * player.speed;
    player.velZ = input.z * player.speed;
    player.pos.x += player.velX * dt;
    player.pos.z += player.velZ * dt;

    const ab = world.arenaBounds;
    player.pos.x = Math.max(ab.minX, Math.min(ab.maxX, player.pos.x));
    player.pos.z = Math.max(ab.minZ, Math.min(ab.maxZ, player.pos.z));

    // Keep Joaquín from clipping into Francisca/Daniela ovens or Heladería booth
    world.ovens.forEach((ov) => {
      if (!ov.unlocked) return;
      const dx = player.pos.x - ov.x;
      const dz = player.pos.z - ov.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.65 && d > 0.001) {
        player.pos.x = ov.x + (dx / d) * 1.65;
        player.pos.z = ov.z + (dz / d) * 1.65;
      }
    });
    if (state.heladeria) {
      const ic = world.iceCreamStand;
      const dx = player.pos.x - ic.x;
      const dz = player.pos.z - ic.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.65 && d > 0.001) {
        player.pos.x = ic.x + (dx / d) * 1.65;
        player.pos.z = ic.z + (dz / d) * 1.65;
      }
    }

    player.updateVisuals(dt);

    // EL PANA RABIT AI (Black Bunny hopping around collecting bills!)
    if (state.panaRabit && !state.paused) {
      const bunnySpd = 6.5 + state.turboLevel * 0.95;
      let targetX = player.pos.x + 1.75;
      let targetZ = Math.min(4.2, player.pos.z + 0.6);
      let chasingBill = false;

      if (groundCash.length > 0) {
        let nearest = null;
        let bestD = Infinity;
        for (let i = 0; i < groundCash.length; i++) {
          const b = groundCash[i];
          const d = Math.hypot(b.mesh.position.x - panaRabit.pos.x, b.mesh.position.z - panaRabit.pos.z);
          if (d < bestD) {
            bestD = d;
            nearest = b;
          }
        }
        if (nearest) {
          targetX = nearest.mesh.position.x;
          targetZ = nearest.mesh.position.z;
          chasingBill = true;
        }
      }

      const dx = targetX - panaRabit.pos.x;
      const dz = targetZ - panaRabit.pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist > (chasingBill ? 0.15 : 0.45)) {
        const step = Math.min(dist, bunnySpd * dt);
        panaRabit.pos.x += (dx / dist) * step;
        panaRabit.pos.z += (dz / dist) * step;
        panaRabit.facing = Math.atan2(dx, dz);
        panaRabit.hopPhase += dt * 16;
        panaRabit.rig.position.y = Math.abs(Math.sin(panaRabit.hopPhase)) * 0.46;
        const earFlop = Math.sin(panaRabit.hopPhase) * 0.28;
        panaRabit.ears[0].rotation.x = earFlop;
        panaRabit.ears[1].rotation.x = -earFlop * 0.7;
      } else {
        panaRabit.hopPhase += dt * 5;
        panaRabit.rig.position.y = Math.abs(Math.sin(panaRabit.hopPhase)) * 0.1;
        panaRabit.ears[0].rotation.x = Math.sin(elapsed * 4) * 0.1;
        panaRabit.ears[1].rotation.x = Math.cos(elapsed * 4) * 0.1;
      }
      panaRabit.group.rotation.y = panaRabit.facing;

      // Pana Rabit collects nearby bills!
      for (let i = groundCash.length - 1; i >= 0; i--) {
        const b = groundCash[i];
        const bdx = panaRabit.pos.x - b.mesh.position.x;
        const bdz = panaRabit.pos.z - b.mesh.position.z;
        const bd = Math.hypot(bdx, bdz);
        if (bd < 2.2) {
          const pull = Math.min(1, dt * 16);
          b.mesh.position.x += bdx * pull;
          b.mesh.position.z += bdz * pull;
          b.mesh.position.y += (0.85 - b.mesh.position.y) * pull;
          if (bd < 1.05) {
            particles.spawnBurst(b.mesh.position, 0x69ff8d, 3);
            scene.remove(b.mesh);
            groundCash.splice(i, 1);
            state.cash += b.value;
            SFX.playCashCollect(3);
            bumpCashPill();
            updateHUD();
          }
        }
      }
    }

    // IGNACIO MOTO DELIVERY state machine
    if (state.motoIgnacio && !state.paused) {
      if (ignacioMoto.state === "arriving") {
        ignacioMoto.group.position.z += dt * 10.5;
        ignacioMoto.group.rotation.x = 0.06;
        if (ignacioMoto.group.position.z >= -0.8) {
          ignacioMoto.group.position.z = -0.8;
          ignacioMoto.group.rotation.x = 0;
          ignacioMoto.state = "waiting";
          ignacioMoto.orderSprite.visible = true;
          SFX.playHorn();
        }
      } else if (ignacioMoto.state === "waiting") {
        // Gentle idle engine rumble
        ignacioMoto.group.position.y = Math.abs(Math.sin(elapsed * 24)) * 0.03;
      } else if (ignacioMoto.state === "departing") {
        ignacioMoto.group.position.z -= dt * 13.5;
        ignacioMoto.group.rotation.x = -0.18; // cool wheelie!
        if (Math.random() < 0.45) {
          particles.spawnSteam(new THREE.Vector3(12.6, 0.4, ignacioMoto.group.position.z + 0.9));
        }
        if (ignacioMoto.group.position.z <= -14.0) {
          ignacioMoto.state = "cooldown";
          ignacioMoto.group.visible = false;
          ignacioMoto.timer = Math.max(2.6, 4.5 - state.turboLevel * 0.35);
        }
      } else if (ignacioMoto.state === "cooldown") {
        ignacioMoto.timer -= dt;
        if (ignacioMoto.timer <= 0) {
          startIgnacioArrival();
        }
      }
    }

    // TERRAZA MESAS VIP passive high-tip diners
    if (state.mesasVip && state.started && !state.paused) {
      vipDiners.forEach((d, idx) => {
        d.group.position.y = Math.abs(Math.sin(elapsed * 5 + idx)) * 0.08;
      });
      world.vipPatio.tipTimer -= dt * (1 + state.turboLevel * 0.18);
      if (world.vipPatio.tipTimer <= 0) {
        world.vipPatio.tipTimer = 5.2;
        const bv = getBillValue();
        particles.spawnBurst(new THREE.Vector3(-11.3, 1.3, 3.0), 0xffe066, 8);
        spawnCashExplosion(-11.3, 2.2, 3, Math.round(bv * 1.4), 1.1, 2.1);
      }
    }

    // Joaquín player interactions
    if (state.started && !state.paused) {
      const carryingType = player.getFoodType();

      // Scoop raw dough from bin (costs real ingredient money!)
      pickupTimer -= dt;
      if (noSupplyToastCooldown > 0) noSupplyToastCooldown -= dt;
      const doughCost = getDoughCost();
      const nearBin = player.pos.x <= -8.4 && player.pos.z >= -4.7 && player.pos.z <= 1.0;
      if (
        nearBin &&
        pickupTimer <= 0 &&
        (carryingType === null || carryingType === "raw") &&
        player.foodItems.length < player.maxFood &&
        binPizzas.length > 0
      ) {
        if (state.cash >= doughCost) {
          pickupTimer = 0.13;
          state.cash -= doughCost;
          const m = binPizzas.pop();
          player.foodItems.push({ mesh: m, type: "raw" });
          SFX.playPickup(player.foodItems.length);
          updateHUD();
        } else if (noSupplyToastCooldown <= 0) {
          noSupplyToastCooldown = 2.6;
          showToast("🌾 ¡Sin dinero para masa ($" + doughCost + ")!", 2.2);
        }
      }

      // Deposit raw dough at Francisca / Daniela ovens
      depositTimer -= dt;
      if (carryingType === "raw" && depositTimer <= 0) {
        for (let i = 0; i < world.ovens.length; i++) {
          const ov = world.ovens[i];
          if (!ov.unlocked) continue;
          const dist = Math.hypot(player.pos.x - ov.inputPos.x, player.pos.z - ov.inputPos.z);
          if (dist < 2.35 && ov.rawStack.length < 22) {
            depositTimer = 0.12;
            const item = player.foodItems.pop();
            const start = item.mesh.position.clone();
            const target = ov.inputPos.clone();
            target.y += ov.rawStack.length * 0.16;
            flyItem(item.mesh, start, target, 1.35, 0.24, () => ov.rawStack.push(item.mesh));
            SFX.playDeposit(ov.rawStack.length);
            break;
          }
        }
      }

      // Pick up baked pizzas from Francisca / Daniela output pads
      outputPickupTimer -= dt;
      if ((carryingType === null || carryingType === "baked") && outputPickupTimer <= 0) {
        for (let i = 0; i < world.ovens.length; i++) {
          const ov = world.ovens[i];
          if (!ov.unlocked || ov.bakedStack.length === 0) continue;
          const dist = Math.hypot(player.pos.x - ov.outputPos.x, player.pos.z - ov.outputPos.z);
          if (dist < 2.15 && player.foodItems.length < player.maxFood) {
            outputPickupTimer = 0.13;
            const m = ov.bakedStack.pop();
            player.foodItems.push({ mesh: m, type: "baked" });
            SFX.playPickup(player.foodItems.length);
            break;
          }
        }
      }

      // Pick up Ice Cream Cones from Heladería output pad!
      if (
        state.heladeria &&
        (carryingType === null || carryingType === "icecream") &&
        outputPickupTimer <= 0 &&
        world.iceCreamStand.stack.length > 0
      ) {
        const ic = world.iceCreamStand;
        const dist = Math.hypot(player.pos.x - ic.outputPos.x, player.pos.z - ic.outputPos.z);
        if (dist < 2.15 && player.foodItems.length < Math.min(10, player.maxFood)) {
          outputPickupTimer = 0.15;
          const m = ic.stack.pop();
          player.foodItems.push({ mesh: m, type: "icecream" });
          SFX.playPickup(player.foodItems.length);
        }
      }

      // Load pizzas or ice creams into Ignacio's Moto Delivery!
      deliveryLoadTimer -= dt;
      if (
        state.motoIgnacio &&
        ignacioMoto.state === "waiting" &&
        (carryingType === "baked" || carryingType === "icecream") &&
        deliveryLoadTimer <= 0
      ) {
        const dp = world.deliveryStation.loadPos;
        const dist = Math.hypot(player.pos.x - dp.x, player.pos.z - dp.z);
        if (dist < 2.35 && ignacioMoto.orderCount < ignacioMoto.orderTarget) {
          deliveryLoadTimer = 0.16;
          const item = player.foodItems.pop();
          loadItemIntoIgnacioMoto(item.mesh, item.mesh.position.clone());
        }
      }

      // Serve hungry crowd at front fence (supports both baked pizzas & ice creams!)
      serveTimer -= dt;
      if ((carryingType === "baked" || carryingType === "icecream") && player.pos.z > 2.9 && serveTimer <= 0) {
        const want = carryingType === "icecream" ? "icecream" : "pizza";
        const cust = findHungryFrontCustomer(player.pos.x, want);
        if (cust) {
          serveTimer = 0.16;
          const item = player.foodItems.pop();
          serveCustomerWithItem(item.mesh, want, item.mesh.position.clone(), cust);
        }
      }

      // Joaquín collects nearby cash bills
      if (state.cashComboTimer > 0) {
        state.cashComboTimer -= dt;
        if (state.cashComboTimer <= 0) state.cashCombo = 0;
      }
      for (let i = groundCash.length - 1; i >= 0; i--) {
        const b = groundCash[i];
        const dx = player.pos.x - b.mesh.position.x;
        const dz = player.pos.z - b.mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.8) {
          const pull = Math.min(1, dt * 15);
          b.mesh.position.x += dx * pull;
          b.mesh.position.z += dz * pull;
          b.mesh.position.y += (1.0 - b.mesh.position.y) * pull;
          if (d < 0.92) {
            scene.remove(b.mesh);
            groundCash.splice(i, 1);
            state.cash += b.value;
            state.cashCombo++;
            state.cashComboTimer = 0.8;
            SFX.playCashCollect(state.cashCombo);
            bumpCashPill();
            updateHUD();
          }
        }
      }

      // Spend cash on upgrade pads only after standing still briefly (~0.6s) to prevent accidental buys
      spendTimer -= dt;
      const moveSpeed = Math.hypot(player.velX || 0, player.velZ || 0);
      const isStandingStill = moveSpeed < 0.9;
      let candidatePad = null;
      let candidateDist = Infinity;

      if (state.cash > 0) {
        for (let i = 0; i < world.pads.length; i++) {
          const p = world.pads[i];
          if (!p.group.visible || p.completed) continue;
          const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
          const radius = (activeDwellPad === p && padSpendUnlocked) ? PAD_STAY_RADIUS : PAD_TRIGGER_RADIUS;
          if (d < radius && d < candidateDist) {
            candidatePad = p;
            candidateDist = d;
          }
        }
      }

      if (!candidatePad) {
        activeDwellPad = null;
        padDwellTimer = 0;
        padSpendUnlocked = false;
        dwellRingMesh.visible = false;
      } else {
        if (activeDwellPad !== candidatePad) {
          activeDwellPad = candidatePad;
          padDwellTimer = 0;
          padSpendUnlocked = false;
        }

        if (!padSpendUnlocked) {
          if (isStandingStill) {
            padDwellTimer += dt;
            if (padDwellTimer >= PAD_DWELL_SECONDS) {
              padSpendUnlocked = true;
            }
          } else {
            // Walking across the pad never drains cash and resets confirmation progress
            padDwellTimer = 0;
          }
        }

        if (padDwellTimer > 0.04 || padSpendUnlocked) {
          dwellRingMesh.position.set(candidatePad.x, 0.09, candidatePad.z);
          dwellRingMesh.visible = true;
          drawDwellRing(padDwellTimer / PAD_DWELL_SECONDS, padSpendUnlocked);
        } else {
          dwellRingMesh.visible = false;
        }

        if (padSpendUnlocked && spendTimer <= 0) {
          const p = candidatePad;
          spendTimer = 0.03;
          const chunk = Math.min(state.cash, p.remaining, Math.max(5, Math.ceil(p.cost / 24)));
          state.cash -= chunk;
          p.remaining -= chunk;
          SFX.playSpend();

          const billMesh = E.createCashMesh();
          flyItem(
            billMesh,
            new THREE.Vector3(player.pos.x, 1.3, player.pos.z),
            new THREE.Vector3(p.x, 0.18, p.z),
            1.3,
            0.17,
            () => scene.remove(billMesh),
            3.0
          );

          updateHUD();
          p.redraw(state.cash >= p.remaining);
          if (p.remaining <= 0.01) {
            p.remaining = 0;
            activeDwellPad = null;
            padDwellTimer = 0;
            padSpendUnlocked = false;
            dwellRingMesh.visible = false;
            completeUpgrade(p);
          }
        }
      }
    } else {
      dwellRingMesh.visible = false;
    }

    // Soft-lock bankruptcy check: out of cash for dough and nothing in flight
    if (state.started && !state.paused) {
      const dCostCheck = getDoughCost();
      if (state.cash < dCostCheck && !hasActiveSupplyInFlight()) {
        noSupplyTimer += dt;
        if (noSupplyTimer >= 2.2) {
          openBankruptcyModal("supplies");
          return;
        }
      } else {
        noSupplyTimer = 0;
      }
    }

    // Automation conveyor belts spawning items (calmer pace + real dough cost)
    const spawnGap = Math.max(0.62, 1.15 / beltSpd);
    const beltDoughCost = getDoughCost();
    if (state.beltDough1) {
      autoDough1Timer -= dt;
      if (
        autoDough1Timer <= 0 &&
        binPizzas.length > 0 &&
        world.ovens[0].rawStack.length < 10 &&
        state.cash >= beltDoughCost
      ) {
        autoDough1Timer = spawnGap;
        state.cash -= beltDoughCost;
        updateHUD();
        autoBeltItems.push({
          mesh: binPizzas.pop(),
          route: routeDough1,
          dist: 0,
          speed: 2.5 * beltSpd,
          kind: "dough_to_oven",
          ovenIdx: 0
        });
      }
    }
    if (state.beltDough1 && state.oven2) {
      autoDough2Timer -= dt;
      if (
        autoDough2Timer <= 0 &&
        binPizzas.length > 0 &&
        world.ovens[1].rawStack.length < 10 &&
        state.cash >= beltDoughCost
      ) {
        autoDough2Timer = spawnGap;
        state.cash -= beltDoughCost;
        updateHUD();
        autoBeltItems.push({
          mesh: binPizzas.pop(),
          route: routeDough2,
          dist: 0,
          speed: 2.8 * beltSpd,
          kind: "dough_to_oven",
          ovenIdx: 1
        });
      }
    }

    world.ovens.forEach((ov, idx) => {
      if (!ov.unlocked || !ov.hasOutBelt) return;
      ov.outBeltTimer -= dt;
      if (ov.outBeltTimer <= 0 && ov.bakedStack.length > 0) {
        ov.outBeltTimer = Math.max(0.55, 0.95 / beltSpd);
        autoBeltItems.push({
          mesh: ov.bakedStack.pop(),
          route: idx === 0 ? routePizza1 : routePizza2,
          dist: 0,
          speed: 2.8 * beltSpd,
          kind: "pizza_to_crowd",
          ovenIdx: idx
        });
      }
    });

    // Heladería automatic production + Cinta Helado + Cinta Moto Delivery!
    if (state.heladeria) {
      const ic = world.iceCreamStand;
      ic.roofProp.rotation.y += dt * 1.1;
      const icCook = Math.max(0.95, 2.0 * Math.pow(0.88, state.turboLevel));
      if (ic.stack.length < 12) {
        ic.prodTimer += dt;
        if (ic.prodTimer >= icCook) {
          ic.prodTimer = 0;
          const coneMesh = E.createIceCreamMesh();
          const target = ic.outputPos.clone();
          target.y += ic.stack.length * 0.4;
          flyItem(coneMesh, ic.machineCenter.clone(), target, 1.1, 0.28, () => ic.stack.push(coneMesh));
        }
      }
      stackMeshesOnPad(ic.stack, ic.outputPos, 6, 0.4);

      // Cinta Delivery feeds Ignacio's Moto first when Ignacio is waiting!
      if (state.beltDelivery && state.motoIgnacio && ignacioMoto.state === "waiting") {
        world.deliveryStation.beltTimer -= dt;
        if (
          world.deliveryStation.beltTimer <= 0 &&
          ignacioMoto.orderCount < ignacioMoto.orderTarget
        ) {
          let feedMesh = null;
          if (ic.stack.length > 0) {
            feedMesh = ic.stack.pop();
          } else if (world.ovens[1].unlocked && world.ovens[1].bakedStack.length > 0) {
            feedMesh = world.ovens[1].bakedStack.pop();
          } else if (world.ovens[0].bakedStack.length > 0) {
            feedMesh = world.ovens[0].bakedStack.pop();
          }
          if (feedMesh) {
            world.deliveryStation.beltTimer = Math.max(0.24, 0.48 / beltSpd);
            autoBeltItems.push({
              mesh: feedMesh,
              route: routeDelivery,
              dist: 0,
              speed: 3.6 * beltSpd,
              kind: "item_to_moto"
            });
          }
        }
      }

      if (ic.hasOutBelt) {
        ic.outBeltTimer -= dt;
        if (ic.outBeltTimer <= 0 && ic.stack.length > 0) {
          ic.outBeltTimer = Math.max(0.26, 0.5 / beltSpd);
          autoBeltItems.push({
            mesh: ic.stack.pop(),
            route: routeIceCream,
            dist: 0,
            speed: 3.5 * beltSpd,
            kind: "ice_to_crowd"
          });
        }
      }
    } else if (state.beltDelivery && state.motoIgnacio && ignacioMoto.state === "waiting") {
      // Cinta Moto works even if Heladería wasn't bought yet (pulls baked pizzas!)
      world.deliveryStation.beltTimer -= dt;
      if (world.deliveryStation.beltTimer <= 0 && ignacioMoto.orderCount < ignacioMoto.orderTarget) {
        const srcOven =
          world.ovens[1].unlocked && world.ovens[1].bakedStack.length > 0 ? world.ovens[1] : world.ovens[0];
        if (srcOven.bakedStack.length > 0) {
          world.deliveryStation.beltTimer = Math.max(0.25, 0.5 / beltSpd);
          autoBeltItems.push({
            mesh: srcOven.bakedStack.pop(),
            route: routeDelivery,
            dist: 0,
            speed: 3.6 * beltSpd,
            kind: "item_to_moto"
          });
        }
      }
    }

    for (let i = autoBeltItems.length - 1; i >= 0; i--) {
      const it = autoBeltItems[i];
      it.dist += dt * it.speed;
      if (it.dist >= it.route.totalLen) {
        autoBeltItems.splice(i, 1);
        if (it.kind === "dough_to_oven") {
          world.ovens[it.ovenIdx].rawStack.push(it.mesh);
        } else if (it.kind === "pizza_to_crowd") {
          const ov = world.ovens[it.ovenIdx];
          const cust = findHungryFrontCustomer(ov.x, "pizza");
          if (cust) serveCustomerWithItem(it.mesh, "pizza", it.mesh.position.clone(), cust);
          else ov.bakedStack.push(it.mesh);
        } else if (it.kind === "ice_to_crowd") {
          const ic = world.iceCreamStand;
          const cust = findHungryFrontCustomer(ic.x, "icecream");
          if (cust) serveCustomerWithItem(it.mesh, "icecream", it.mesh.position.clone(), cust);
          else ic.stack.push(it.mesh);
        } else if (it.kind === "item_to_moto") {
          if (ignacioMoto.state === "waiting" && ignacioMoto.orderCount < ignacioMoto.orderTarget) {
            loadItemIntoIgnacioMoto(it.mesh, it.mesh.position.clone());
          } else {
            const cust = findHungryFrontCustomer(10.0, "pizza");
            if (cust) serveCustomerWithItem(it.mesh, "pizza", it.mesh.position.clone(), cust);
            else scene.remove(it.mesh);
          }
        }
        continue;
      }
      it.mesh.position.copy(sampleBeltRoute(it.route, it.dist));
    }

    // Francisca & Daniela brick ovens
    steamTimer -= dt;
    const cookDuration = getCookDuration();
    world.ovens.forEach((ov) => {
      if (!ov.unlocked) return;
      const flick = 0.9 + Math.sin(elapsed * 16 + ov.id) * 0.14;
      ov.flame.scale.set(flick, 0.9 + Math.cos(elapsed * 22 + ov.id) * 0.22, flick);
      ov.fireLight.intensity = 1.0 + Math.sin(elapsed * 14 + ov.id) * 0.22;

      stackMeshesOnPad(ov.rawStack, ov.inputPos, 12, 0.16);
      stackMeshesOnPad(ov.bakedStack, ov.outputPos, 12, 0.16);

      if (!ov.isCooking && ov.rawStack.length > 0 && ov.bakedStack.length < 24) {
        const rawMesh = ov.rawStack.pop();
        ov.isCooking = true;
        ov.cookTimer = 0;
        flyItem(rawMesh, rawMesh.position.clone(), ov.ovenCenter, 0.9, 0.18, () => scene.remove(rawMesh));
      }

      if (ov.isCooking) {
        ov.cookTimer += dt;
        const pct = Math.min(1, ov.cookTimer / cookDuration);
        ov.progGroup.visible = true;
        ov.progFill.scale.x = Math.max(0.05, pct);
        ov.progFill.position.x = -0.76 * (1 - pct);

        ov.chef.userData.armGroup.rotation.x = Math.sin(elapsed * (12 + state.turboLevel * 3)) * 0.3;
        ov.chef.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.08;
        ov.chef.userData.bubble.visible = false;

        if (ov.cookTimer >= cookDuration) {
          ov.isCooking = false;
          ov.progGroup.visible = false;
          const baked = E.createPizzaMesh(true);
          const target = ov.outputPos.clone();
          target.y += ov.bakedStack.length * 0.16;
          flyItem(baked, ov.ovenCenter.clone(), target, 1.5, 0.25, () => ov.bakedStack.push(baked));
          SFX.playBaked();
          particles.spawnSteam(new THREE.Vector3(ov.x, 1.6, ov.z + 1.1));
        }
      } else {
        ov.progGroup.visible = false;
        ov.chef.userData.armGroup.rotation.x *= 0.85;
        ov.chef.position.y *= 0.85;
        ov.chef.userData.bubble.visible = ov.rawStack.length === 0;
        if (ov.chef.userData.bubble.visible) {
          ov.chef.userData.bubble.position.y = 3.65 + Math.sin(elapsed * 5 + ov.id) * 0.12;
        }
      }

      if (steamTimer <= 0 && Math.random() > 0.25) {
        particles.spawnSteam(ov.chimneyPos);
      }
    });
    if (steamTimer <= 0) steamTimer = 0.32;

    // VIP customers
    const levelCfg = getLevelConfig(state.level);
    vipCooldown -= dt;
    if (vipCooldown <= 0 && state.started && !state.paused) {
      vipCooldown = levelCfg.vipGap + Math.random() * 8;
      if (!customers.some((c) => c.isVip)) {
        const vip = E.createCustomer(scene, true, "pizza");
        vip.targetX = (Math.random() - 0.5) * 18;
        vip.targetZ = 6.4;
        vip.x = vip.targetX;
        vip.z = 11.8;
        vip.group.position.set(vip.x, 0, vip.z);
        customers.push(vip);
      }
    }

    // Hungry crowd behind front fence
    if (window._ppHeartCd > 0) window._ppHeartCd -= dt;
    for (let i = customers.length - 1; i >= 0; i--) {
      const c = customers[i];
      if (c.state === "hungry") {
        c.targetZ = Math.max(6.35, c.targetZ - dt * 0.22);
        c.x += (c.targetX - c.x) * Math.min(1, dt * 1.5);
        c.z += (c.targetZ - c.z) * Math.min(1, dt * 1.5);

        for (let j = i - 1; j >= 0; j--) {
          const o = customers[j];
          if (o.state !== "hungry") continue;
          const dx = c.x - o.x;
          const dz = c.z - o.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < 0.85 * 0.85 && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const push = (0.85 - d) * 0.5;
            c.x += (dx / d) * push;
            c.z += (dz / d) * push;
            o.x -= (dx / d) * push;
            o.z -= (dz / d) * push;
          }
        }
        c.x = Math.max(-13.6, Math.min(13.6, c.x));
        c.z = Math.max(6.3, Math.min(12.2, c.z));

        c.bobPhase += dt * (c.isVip ? 6 : 4.5);
        c.group.position.set(c.x, Math.abs(Math.sin(c.bobPhase)) * 0.08, c.z);
        c.group.rotation.y = Math.PI;
        const wave = Math.sin(c.bobPhase * 1.4) * 0.38;
        c.armL.rotation.x = -0.75 + wave;
        c.armR.rotation.x = -0.75 - wave;

        c.bubble.visible = c.isVip || (c.z < 7.3 && i % 3 === 0);
        if (c.bubble.visible) {
          c.bubble.position.y = 2.15 + Math.sin(c.bobPhase) * 0.08;
        }

        if (levelCfg.patience > 0 && state.started && !state.paused && c.z < 7.1 && !c.reserved) {
          c.waitTime = (c.waitTime || 0) + dt;
          const ratio = c.waitTime / levelCfg.patience;
          if (ratio > 0.72) c.bubble.material.color.setHex(0xff9a8b);
          else if (ratio > 0.48) c.bubble.material.color.setHex(0xffe099);
          else c.bubble.material.color.setHex(0xffffff);

          if (ratio >= 1 && !c.isVip) {
            c.waitTime = 0;
            c.bubble.material.color.setHex(0xffffff);
            c.z = 11.4 + Math.random() * 1.2;
            assignCustomerSlot(c);

            // Reputación: si un cliente se va enojado pierdes 1 corazón (con breve enfriamiento)
            if (!(window._ppHeartCd > 0)) {
              window._ppHeartCd = 2.5;
              state.hearts = Math.max(0, state.hearts - 1);
              if (SFX.playHeartLost) SFX.playHeartLost();
              updateHUD();
              if (state.hearts <= 0) {
                openBankruptcyModal("reputation");
                return;
              }
              showToast("💔 ¡Un cliente se fue! (" + state.hearts + "/" + MAX_HEARTS + " ❤️)", 2.2);
            }
          }
        }
      } else {
        c.leaveTimer -= dt;
        c.group.position.y = Math.abs(Math.sin(elapsed * 18)) * 0.35;
        c.group.rotation.y += dt * 8;
        if (c.leaveTimer <= 0) {
          if (c.isVip) {
            scene.remove(c.group);
            customers.splice(i, 1);
          } else {
            c.state = "hungry";
            c.reserved = false;
            c.z = 11.4 + Math.random() * 1.4;
            assignCustomerSlot(c);
            c.group.rotation.y = Math.PI;
          }
        }
      }
    }

    // Parabolic flying items
    for (let i = flyingItems.length - 1; i >= 0; i--) {
      const f = flyingItems[i];
      f.t += dt / f.duration;
      if (f.t >= 1) {
        flyingItems.splice(i, 1);
        if (f.onArrive) f.onArrive();
        continue;
      }
      f.mesh.position.lerpVectors(f.start, f.end, f.t);
      f.mesh.position.y += Math.sin(f.t * Math.PI) * f.height;
      if (f.spin) f.mesh.rotation.y += dt * f.spin;
    }

    // Pop-in unlock animations
    for (let i = popAnims.length - 1; i >= 0; i--) {
      const pa = popAnims[i];
      pa.t += dt / pa.duration;
      if (pa.t >= 1) {
        pa.obj.scale.setScalar(1);
        popAnims.splice(i, 1);
        continue;
      }
      const t = pa.t - 1;
      const s = 1 + 2.2 * t * t * t + 1.2 * t * t;
      pa.obj.scale.setScalar(Math.max(0.05, s));
    }

    // Upgrade pads pulse
    world.pads.forEach((p) => {
      if (!p.group.visible) return;
      const afford = state.cash >= p.remaining;
      p.redraw(afford);
      const pulse = 1 + Math.sin(elapsed * (afford ? 7 : 3)) * 0.05;
      p.ring.scale.setScalar(pulse);
      p.ring.material.color.setHex(afford ? 0x69ff8d : p.goldTheme ? 0xfacc15 : 0xffe066);
      p.ring.material.opacity = afford ? 0.92 : 0.48;
    });

    particles.update(dt);
    updateGuide();

    // Smooth close-up chase camera so characters and stations look big & clear on phones
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isPortrait = vw < vh;
    const isShortLandscape = !isPortrait && vh < 500;
    const followX = isPortrait ? 0.86 : isShortLandscape ? 0.76 : 0.42;
    const followZ = isPortrait ? 0.68 : isShortLandscape ? 0.56 : 0.24;
    const camHeight = isPortrait ? 15.6 : isShortLandscape ? 16.0 : 22.4;
    const camDistZ = isPortrait ? 13.8 : isShortLandscape ? 14.6 : 20.4;

    const idlePanX = Math.sin(elapsed * 0.25) * 1.4;
    const targetCamX = state.started ? player.pos.x * followX : idlePanX;
    const targetCamZ = camDistZ + (state.started ? player.pos.z * followZ : 0);

    camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 5.2);
    camera.position.y += (camHeight - camera.position.y) * Math.min(1, dt * 4.8);
    camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 5.2);
    const lookX = state.started ? (camera.position.x * 0.94) : (camera.position.x * 0.75);
    const lookZ = 0.6 + (state.started ? player.pos.z * (followZ * 0.92) : 0);
    camera.lookAt(lookX, 0.35, lookZ);

    if (state.started && !state.paused) {
      saveTimer += dt;
      if (saveTimer > 4) {
        saveTimer = 0;
        saveProgress();
      }
    }
  }

  let lastTime = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    const rawDt = (now - lastTime) / 1000;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));
    lastTime = now;

    // Graduated dynamic fallback only if device genuinely sustains < 24 FPS
    if (perfTier !== "low" && state.started) {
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

  // Boot!
  fitCamera();
  seedBin(60);
  seedCrowd();
  loadProgress();
  applyStatsAndVisuals();
  updateHUD();
  updatePadVisibility();
  requestAnimationFrame(loop);
})();
