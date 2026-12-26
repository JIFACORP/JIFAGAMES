// Core game loop, physics, automation belts, progression & controls for Pizza Plaza 3D
(function () {
  const E = window.PizzaEntities;
  const W = window.PizzaWorld;
  const SFX = window.SoundFX;

  const SAVE_KEY = "pizza_plaza_3d_save_v2";

  // DOM refs
  const container = document.getElementById("game-container");
  const hud = document.getElementById("hud");
  const cashValueEl = document.getElementById("cash-value");
  const cashPillEl = document.getElementById("cash-pill");
  const servedValueEl = document.getElementById("served-value");
  const autoValueEl = document.getElementById("auto-value");
  const levelBadgeEl = document.getElementById("level-badge");
  const levelGoalEl = document.getElementById("level-goal");
  const levelTimerEl = document.getElementById("level-timer");
  const levelProgressFillEl = document.getElementById("level-progress-fill");
  const levelTitleEl = document.getElementById("level-title");
  const levelModal = document.getElementById("level-modal");
  const modalEmojiEl = document.getElementById("modal-emoji");
  const modalTitleEl = document.getElementById("modal-title");
  const modalSubtitleEl = document.getElementById("modal-subtitle");
  const modalBonusEl = document.getElementById("modal-bonus");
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

  // Three.js scene setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8ed6ff);
  scene.fog = new THREE.Fog(0x9ce0ff, 34, 72);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 120);
  camera.position.set(0, 21.5, 19.5);
  camera.lookAt(0, 0, 0.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.86;
  container.appendChild(renderer.domElement);

  // Crisp sunny daylight rig (balanced contrast so colors POP!)
  const hemiLight = new THREE.HemisphereLight(0xfff7e6, 0x4b7a38, 0.56);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d2, 0.86);
  sunLight.position.set(16, 26, 14);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 70;
  sunLight.shadow.camera.left = -20;
  sunLight.shadow.camera.right = 20;
  sunLight.shadow.camera.top = 20;
  sunLight.shadow.camera.bottom = -20;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Build world & entities
  const world = W.buildWorld(scene);
  const player = E.createPlayer(scene);
  const particles = E.createParticles(scene);

  // Level definitions (increasingly challenging!)
  const LEVEL_PRESETS = [
    { target: 15, time: 75, cookMult: 1.0, bonus: 80, vipGap: 20, patience: 0, title: "Apertura en la Plaza" },
    { target: 35, time: 85, cookMult: 1.08, bonus: 140, vipGap: 18, patience: 22, title: "Hora Pico" },
    { target: 60, time: 90, cookMult: 1.16, bonus: 220, vipGap: 15, patience: 18, title: "Lluvia de Pedidos" },
    { target: 95, time: 95, cookMult: 1.24, bonus: 320, vipGap: 13, patience: 15, title: "Festival de Pizzas" },
    { target: 140, time: 100, cookMult: 1.32, bonus: 450, vipGap: 11, patience: 13, title: "Gran Inauguración" }
  ];

  function getLevelConfig(lvl) {
    if (lvl <= LEVEL_PRESETS.length) return LEVEL_PRESETS[lvl - 1];
    const extra = lvl - LEVEL_PRESETS.length;
    return {
      target: Math.round(140 * Math.pow(1.36, extra)),
      time: Math.max(75, 100 - extra * 3),
      cookMult: Math.min(1.85, 1.32 + extra * 0.08),
      bonus: 450 + extra * 120,
      vipGap: Math.max(8, 11 - extra),
      patience: Math.max(9, 13 - extra * 0.8),
      title: "Fiebre de Pizzas " + lvl
    };
  }

  // Game state
  const state = {
    started: false,
    paused: false,
    level: 1,
    levelServed: 0,
    levelTimeLeft: LEVEL_PRESETS[0].time,
    cash: 0,
    served: 0,
    turboLevel: 0,
    beltDough1: false,
    oven2: false,
    beltPizza1: false,
    beltPizza2: false,
    celebratedAllAuto: false,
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
    new THREE.Vector3(-6.3, 0.82, -3.2),
    new THREE.Vector3(-3.65, 0.82, -3.2)
  ]);
  const routeDough2 = createBeltRoute([
    new THREE.Vector3(-8.0, 0.88, -3.7),
    new THREE.Vector3(-8.0, 0.88, -5.15),
    new THREE.Vector3(3.35, 0.88, -5.15),
    new THREE.Vector3(3.35, 0.88, -3.2)
  ]);
  const routePizza1 = createBeltRoute([
    new THREE.Vector3(-1.6, 0.78, -0.85),
    new THREE.Vector3(-1.6, 0.78, 4.9)
  ]);
  const routePizza2 = createBeltRoute([
    new THREE.Vector3(5.4, 0.78, -0.85),
    new THREE.Vector3(5.4, 0.78, 4.9)
  ]);

  // Dynamic collections
  const binPizzas = []; // raw pizzas piled in the bin
  const supplyBeltItems = []; // decorative raw pizzas traveling from food truck to bin
  const autoBeltItems = []; // { mesh, route, dist, speed, kind, ovenIdx }
  const flyingItems = []; // { mesh, start, end, height, t, duration, onArrive, spin }
  const groundCash = []; // { mesh, value, pos, vel, landed }
  const customers = []; // hungry crowd
  const popAnims = []; // { obj, t, duration }

  // Timers
  let supplySpawnTimer = 0;
  let binRefillTimer = 0;
  let pickupTimer = 0;
  let depositTimer = 0;
  let outputPickupTimer = 0;
  let serveTimer = 0;
  let spendTimer = 0;
  let autoDough1Timer = 0;
  let autoDough2Timer = 0;
  let steamTimer = 0;
  let vipCooldown = 14;
  let saveTimer = 0;
  let elapsed = 0;
  let toastTimer = 0;

  // Input state
  const keys = {};
  const joy = {
    active: false,
    id: null,
    originX: 0,
    originY: 0,
    dx: 0,
    dy: 0,
    maxR: 46
  };

  // Initialize raw pizza bin with generous overflowing mound
  function seedBin(count) {
    for (let i = 0; i < count; i++) {
      spawnBinPizza(false);
    }
  }

  function spawnBinPizza(fromChute) {
    if (binPizzas.length >= 96) return;
    const mesh = E.createPizzaMesh(false);
    const b = world.binBounds;
    const idx = binPizzas.length;
    const layer = Math.floor(idx / 24);
    const col = idx % 4;
    const row = Math.floor((idx % 24) / 4);
    const tx = b.minX + 0.55 + col * 0.96 + (Math.random() - 0.5) * 0.45;
    const tz = b.minZ + 0.5 + row * 0.92 + (Math.random() - 0.5) * 0.45;
    const ty = 0.32 + layer * 0.145 + Math.random() * 0.04;

    if (fromChute) {
      const start = new THREE.Vector3(-8.4, 1.0, -4.1);
      const end = new THREE.Vector3(tx, ty, tz);
      scene.add(mesh);
      mesh.position.copy(start);
      flyingItems.push({
        mesh,
        start,
        end,
        height: 1.2,
        t: 0,
        duration: 0.32,
        spin: 2.2,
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

  // Initialize lively hungry crowd behind the fence
  function seedCrowd() {
    const total = 74;
    for (let i = 0; i < total; i++) {
      const c = E.createCustomer(scene, false);
      const row = Math.floor(i / 15);
      const col = i % 15;
      c.targetX = -10.2 + col * 1.44 + (row % 2) * 0.45 + (Math.random() - 0.5) * 0.3;
      c.targetZ = 6.45 + row * 1.05 + Math.random() * 0.28;
      c.x = c.targetX + (Math.random() - 0.5) * 1.4;
      c.z = c.targetZ + Math.random() * 1.5;
      c.group.position.set(c.x, 0, c.z);
      customers.push(c);
    }
  }

  function assignCustomerSlot(c) {
    c.targetX = (Math.random() - 0.5) * 19.8;
    c.targetZ = 6.45 + Math.random() * 4.2;
  }

  function showToast(text, duration) {
    toastEl.textContent = text;
    toastEl.classList.remove("hidden");
    // retrigger animation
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

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  let modalMode = null; // 'win' | 'fail'

  function openLevelWinModal() {
    const cfg = getLevelConfig(state.level);
    state.paused = true;
    modalMode = "win";
    state.cash += cfg.bonus;
    SFX.playUpgrade();
    particles.spawnConfetti(new THREE.Vector3(0, 3.2, 1.2), 55);
    particles.spawnConfetti(new THREE.Vector3(-4, 2.8, 0.5), 30);
    particles.spawnConfetti(new THREE.Vector3(4, 2.8, 0.5), 30);
    modalEmojiEl.textContent = "🎉";
    modalTitleEl.textContent = "¡Nivel " + state.level + " Superado!";
    modalSubtitleEl.textContent = "¡Francisca y Joaquín son un equipazo! El próximo nivel será más rápido.";
    modalBonusEl.textContent = "+$" + cfg.bonus + " bono";
    modalBonusEl.classList.remove("fail");
    btnModalAction.textContent = "¡SIGUIENTE NIVEL!";
    levelModal.classList.remove("hidden");
    updateHUD();
    saveProgress();
  }

  function openLevelFailModal() {
    const cfg = getLevelConfig(state.level);
    state.paused = true;
    modalMode = "fail";
    modalEmojiEl.textContent = "⏰";
    modalTitleEl.textContent = "¡Se acabó el tiempo!";
    modalSubtitleEl.textContent = "Llegaron a " + state.levelServed + " / " + cfg.target + " pizzas. ¡Conservás todas tus mejoras!";
    modalBonusEl.textContent = "Nivel " + state.level + " • " + cfg.title;
    modalBonusEl.classList.add("fail");
    btnModalAction.textContent = "REINTENTAR NIVEL";
    levelModal.classList.remove("hidden");
  }

  btnModalAction.addEventListener("click", () => {
    SFX.unlock();
    if (modalMode === "win") {
      state.level += 1;
    }
    const nextCfg = getLevelConfig(state.level);
    state.levelServed = 0;
    state.levelTimeLeft = nextCfg.time;
    state.paused = false;
    modalMode = null;
    levelModal.classList.add("hidden");
    customers.forEach((c) => {
      c.waitTime = 0;
      c.bubble.material.color.setHex(0xffffff);
    });
    updateHUD();
    saveProgress();
    showToast("Nivel " + state.level + ": " + nextCfg.title, 2.4);
  });

  function updateHUD() {
    cashValueEl.textContent = Math.floor(state.cash);
    servedValueEl.textContent = state.served;
    const autoCount =
      (state.beltDough1 ? 1 : 0) +
      (state.oven2 ? 1 : 0) +
      (state.beltPizza1 ? 1 : 0) +
      (state.beltPizza2 ? 1 : 0);
    autoValueEl.textContent = autoCount + "/4";

    // Level HUD
    const cfg = getLevelConfig(state.level);
    levelBadgeEl.textContent = "NIVEL " + state.level;
    levelGoalEl.textContent = Math.min(state.levelServed, cfg.target) + " / " + cfg.target + " 🍕";
    levelTimerEl.textContent = formatTime(state.levelTimeLeft);
    levelTimerEl.classList.toggle("urgent", state.levelTimeLeft <= 15 && state.started && !state.paused);
    const pct = Math.min(100, (state.levelServed / cfg.target) * 100);
    levelProgressFillEl.style.width = pct + "%";
    levelTitleEl.textContent = cfg.title;

    // Sync Joaquín's back cash visual tower smoothly (1 visual bill per $10, capped at 36)
    const targetBills = Math.min(36, Math.floor(state.cash / 10));
    while (player.cashVisuals.length < targetBills) {
      const m = E.createCashMesh();
      m.position.set(player.pos.x, 1.2 + player.cashVisuals.length * 0.145, player.pos.z);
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
    const speeds = [1.05, 0.62, 0.4, 0.27];
    const base = speeds[Math.min(state.turboLevel, speeds.length - 1)];
    const cfg = getLevelConfig(state.level);
    // Higher levels slightly increase baking challenge, encouraging conveyor & Turbo upgrades!
    return base * Math.min(1.45, cfg.cookMult);
  }

  function getBeltSpeed() {
    return 1.0 + state.turboLevel * 0.38;
  }

  function applyTurboStats() {
    player.speed = 7.4 + state.turboLevel * 1.15;
    player.maxFood = 16 + state.turboLevel * 6;
    world.ovens.forEach((ov) => {
      ov.turboRing.visible = state.turboLevel > 0;
    });
  }

  function updatePadVisibility() {
    world.pads.forEach((p) => {
      if (p.id === "belt_pizza_2") {
        const shouldShow = state.oven2 && !state.beltPizza2;
        if (shouldShow && !p.visible) {
          p.visible = true;
          addPopAnim(p.group);
        }
        p.group.visible = p.visible && !p.completed;
      } else if (p.id === "turbo") {
        p.group.visible = !p.completed;
      } else {
        p.group.visible = p.visible && !p.completed;
      }
      if (p.group.visible) {
        p.redraw(state.cash >= 1 && state.cash >= p.remaining);
      }
    });
  }

  function completeUpgrade(pad) {
    pad.completed = true;
    pad.group.visible = false;
    SFX.playUpgrade();
    particles.spawnConfetti(new THREE.Vector3(pad.x, 1.5, pad.z), 34);

    if (pad.id === "belt_dough_1") {
      state.beltDough1 = true;
      addPopAnim(world.beltDough1.group);
      showToast("⚙️ ¡Cinta de Masa lista!", 2.5);
      if (state.oven2) {
        addPopAnim(world.beltDough2.group);
      }
    } else if (pad.id === "oven_2") {
      state.oven2 = true;
      world.ovens[1].unlocked = true;
      addPopAnim(world.ovens[1].group);
      showToast("🔥 ¡Horno #2 + Pizzero!", 2.6);
      if (state.beltDough1) {
        addPopAnim(world.beltDough2.group);
      }
    } else if (pad.id === "belt_pizza_1") {
      state.beltPizza1 = true;
      world.ovens[0].hasOutBelt = true;
      addPopAnim(world.beltPizza1.group);
      showToast("🚀 ¡Cinta de Pizzas lista!", 2.6);
    } else if (pad.id === "belt_pizza_2") {
      state.beltPizza2 = true;
      world.ovens[1].hasOutBelt = true;
      addPopAnim(world.beltPizza2.group);
      showToast("🚀 ¡Cinta de Pizzas #2 lista!", 2.6);
    } else if (pad.id === "turbo") {
      state.turboLevel++;
      applyTurboStats();
      if (state.turboLevel < 3) {
        const nextCosts = [380, 720, 1150];
        pad.completed = false;
        pad.cost = nextCosts[state.turboLevel];
        pad.remaining = pad.cost;
        pad.title = "TURBO NV." + (state.turboLevel + 1);
        pad.lastRemInt = -1;
        pad.group.visible = true;
        showToast("⚡ ¡Turbo Chef Nv." + state.turboLevel + "!", 2.6);
      } else {
        showToast("⚡ ¡Turbo Chef al MÁXIMO!", 3.0);
      }
    }

    updatePadVisibility();
    saveProgress();

    // Check full automation celebration!
    if (
      !state.celebratedAllAuto &&
      state.beltDough1 &&
      state.oven2 &&
      state.beltPizza1 &&
      state.beltPizza2
    ) {
      state.celebratedAllAuto = true;
      particles.spawnConfetti(new THREE.Vector3(0, 3.2, 1.5), 60);
      particles.spawnConfetti(new THREE.Vector3(-4, 3.2, 1.5), 40);
      particles.spawnConfetti(new THREE.Vector3(4, 3.2, 1.5), 40);
      setTimeout(() => showToast("🎉 ¡PIZZERÍA 100% AUTOMATIZADA!", 4.2), 600);
    }
  }

  function spawnCashExplosion(originX, originZ, billsCount, valueEach) {
    for (let i = 0; i < billsCount; i++) {
      if (groundCash.length >= 165) {
        // Merge value into a random landed bill so performance stays 60fps
        const idx = Math.floor(Math.random() * groundCash.length);
        groundCash[idx].value += valueEach;
        continue;
      }
      const mesh = E.createCashMesh();
      const start = new THREE.Vector3(originX, 1.4, Math.max(5.5, originZ));
      const targetX = Math.max(-10.8, Math.min(10.8, originX + (Math.random() - 0.5) * 3.8));
      const targetZ = 3.05 + Math.random() * 1.65;
      const targetY = 0.14 + Math.random() * 0.18;
      const bill = {
        mesh,
        value: valueEach,
        landed: false
      };
      flyItem(
        mesh,
        start,
        new THREE.Vector3(targetX, targetY, targetZ),
        2.6 + Math.random() * 1.4,
        0.38 + Math.random() * 0.16,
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

  function findHungryFrontCustomer(preferX) {
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < customers.length; i++) {
      const c = customers[i];
      if (c.state !== "hungry" || c.reserved) continue;
      if (c.z > 8.6) continue;
      const dx = Math.abs(c.x - preferX);
      const vipBonus = c.isVip ? -3.0 : 0;
      const score = dx + (c.z - 6.2) * 1.8 + vipBonus;
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
    }
    return best;
  }

  function serveCustomerWithPizza(pizzaMesh, startPos, customer) {
    customer.reserved = true;
    const endPos = new THREE.Vector3(customer.x, 1.35, customer.z);
    SFX.playServe();
    flyItem(
      pizzaMesh,
      startPos,
      endPos,
      2.3,
      0.29,
      () => {
        scene.remove(pizzaMesh);
        customer.state = "leaving";
        customer.leaveTimer = 0.45;
        customer.waitTime = 0;
        customer.bubble.visible = false;
        customer.bubble.material.color.setHex(0xffffff);
        state.served += 1;
        state.levelServed += 1;

        if (customer.isVip) {
          SFX.playVip();
          particles.spawnBurst(endPos, 0xffe066, 14);
          spawnCashExplosion(customer.x, customer.z, 5, 10);
          showToast("👑 ¡Cliente VIP! +$50", 1.8);
        } else {
          particles.spawnBurst(endPos, 0xfff3b0, 6);
          spawnCashExplosion(customer.x, customer.z, 2, 10);
        }

        const cfg = getLevelConfig(state.level);
        if (!state.paused && state.levelServed >= cfg.target) {
          openLevelWinModal();
        } else {
          updateHUD();
        }
      },
      2.8
    );
  }

  function stackMeshesOnPad(stack, padPos, maxPerCol) {
    const perCol = maxPerCol || 12;
    for (let i = 0; i < stack.length; i++) {
      const col = Math.floor(i / perCol);
      const idx = i % perCol;
      const ox = col === 0 ? 0 : (col % 2 === 1 ? -0.55 : 0.55);
      const tx = padPos.x + (stack.length > perCol ? ox : 0);
      const ty = padPos.y + 0.08 + idx * 0.16;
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

  // Floating joystick pointer events
  function onPointerDown(e) {
    if (!state.started) return;
    if (e.target.closest("button")) return;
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

  // Buttons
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

  // Save / Load (gentle persistence)
  function saveProgress() {
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          level: state.level,
          levelServed: state.levelServed,
          levelTimeLeft: state.levelTimeLeft,
          cash: Math.floor(state.cash),
          served: state.served,
          turboLevel: state.turboLevel,
          beltDough1: state.beltDough1,
          oven2: state.oven2,
          beltPizza1: state.beltPizza1,
          beltPizza2: state.beltPizza2,
          celebratedAllAuto: state.celebratedAllAuto,
          pads: world.pads.map((p) => ({ id: p.id, remaining: p.remaining, completed: p.completed, cost: p.cost }))
        })
      );
    } catch (_) {}
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      if (typeof data.level === "number" && data.level >= 1) state.level = Math.floor(data.level);
      if (typeof data.levelServed === "number") state.levelServed = Math.max(0, data.levelServed);
      if (typeof data.levelTimeLeft === "number" && data.levelTimeLeft > 1) {
        state.levelTimeLeft = data.levelTimeLeft;
      } else {
        state.levelTimeLeft = getLevelConfig(state.level).time;
      }
      if (typeof data.cash === "number") state.cash = data.cash;
      if (typeof data.served === "number") state.served = data.served;
      if (typeof data.turboLevel === "number") state.turboLevel = data.turboLevel;
      state.beltDough1 = !!data.beltDough1;
      state.oven2 = !!data.oven2;
      state.beltPizza1 = !!data.beltPizza1;
      state.beltPizza2 = !!data.beltPizza2;
      state.celebratedAllAuto = !!data.celebratedAllAuto;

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

      if (Array.isArray(data.pads)) {
        data.pads.forEach((sp) => {
          const pad = world.pads.find((p) => p.id === sp.id);
          if (!pad) return;
          pad.remaining = typeof sp.remaining === "number" ? sp.remaining : pad.cost;
          pad.completed = !!sp.completed;
          if (typeof sp.cost === "number") pad.cost = sp.cost;
          if (pad.id === "turbo" && state.turboLevel > 0 && !pad.completed) {
            pad.title = "TURBO NV." + (state.turboLevel + 1);
          }
          if (pad.id === "belt_pizza_2" && state.oven2 && !pad.completed) {
            pad.visible = true;
          }
        });
      }
      applyTurboStats();
      updatePadVisibility();
    } catch (_) {}
  }

  // Contextual objective arrow + short Spanish chip
  function updateGuide(dt) {
    let target = null;
    let hint = "";
    const carrying = player.getFoodType();

    if (!state.started) {
      world.guideArrow.visible = false;
      return;
    }

    if (carrying === "baked") {
      target = new THREE.Vector3(player.pos.x, 0, 5.1);
      hint = "¡Llevá las pizzas a la multitud!";
    } else if (carrying === "raw") {
      const ov = world.ovens.find((o) => o.unlocked && (!state.beltDough1 || o.rawStack.length < 4)) || world.ovens[0];
      target = ov.inputPos;
      hint = "¡Dejalas al lado del horno!";
    } else {
      // Check affordable upgrade pad
      const affordablePad = world.pads
        .filter((p) => p.group.visible && !p.completed && state.cash >= p.remaining)
        .sort((a, b) => a.remaining - b.remaining)[0];

      if (affordablePad) {
        target = new THREE.Vector3(affordablePad.x, 0, affordablePad.z);
        hint = "¡Parate en " + affordablePad.title + " ($" + Math.ceil(affordablePad.remaining) + ")!";
      } else if (groundCash.length >= 4) {
        target = groundCash[0].mesh.position;
        hint = "¡Juntá los billetes del piso!";
      } else {
        const ovWithBaked = world.ovens.find((o) => o.unlocked && o.bakedStack.length > 0 && !o.hasOutBelt);
        if (ovWithBaked) {
          target = ovWithBaked.outputPos;
          hint = "¡Agarrá las pizzas recién horneadas!";
        } else if (!state.beltDough1) {
          target = new THREE.Vector3(-7.4, 0, 0.2);
          hint = "Juntá pizzas crudas en el cajón";
        } else {
          hint = state.celebratedAllAuto
            ? "🎉 ¡Fábrica automática! Mejorá Turbo Chef"
            : "Seguí juntando billetes para automatizar";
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
        const pulse = 1 + Math.sin(elapsed * 8) * 0.14;
        world.guideArrow.scale.setScalar(pulse);
      } else {
        world.guideArrow.visible = false;
      }
    } else {
      world.guideArrow.visible = false;
    }
  }

  // Responsive camera framing (works nicely on desktop landscape & phone portrait)
  function fitCamera() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const aspect = w / h;
    camera.aspect = aspect;
    camera.fov = aspect < 0.85 ? 54 : aspect < 1.25 ? 46 : 42;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener("resize", fitCamera);

  // Main update loop
  function update(dt) {
    elapsed += dt;

    // 1. Toast timer
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) toastEl.classList.add("hidden");
    }

    // 1b. Level countdown timer (only while actively playing!)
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

    // 2. Conveyor belt roller texture scrolling along travel direction (+Z)
    const beltSpd = getBeltSpeed();
    world.supplyBelt.beltTextures.forEach((tex) => {
      tex.offset.y += dt * 1.45;
    });
    if (state.beltDough1) {
      world.beltDough1.beltTextures.forEach((tex) => {
        tex.offset.y += dt * 1.8 * beltSpd;
      });
    }
    if (state.beltDough1 && state.oven2) {
      world.beltDough2.beltTextures.forEach((tex) => {
        tex.offset.y += dt * 1.8 * beltSpd;
      });
    }
    if (state.beltPizza1) {
      world.beltPizza1.beltTextures.forEach((tex) => {
        tex.offset.y += dt * 1.9 * beltSpd;
      });
    }
    if (state.beltPizza2) {
      world.beltPizza2.beltTextures.forEach((tex) => {
        tex.offset.y += dt * 1.9 * beltSpd;
      });
    }

    // 3. Decorative raw pizzas rolling out of the food truck chute into the bin
    supplySpawnTimer -= dt;
    if (supplySpawnTimer <= 0) {
      supplySpawnTimer = 0.42;
      const m = E.createPizzaMesh(false);
      m.position.set(-8.4 + (Math.random() - 0.5) * 0.55, 1.72, -9.0);
      scene.add(m);
      supplyBeltItems.push({ mesh: m, t: 0 });
    }
    for (let i = supplyBeltItems.length - 1; i >= 0; i--) {
      const it = supplyBeltItems[i];
      it.t += dt * 0.42;
      if (it.t >= 1) {
        scene.remove(it.mesh);
        supplyBeltItems.splice(i, 1);
        spawnBinPizza(true);
      } else {
        it.mesh.position.z = -9.0 + it.t * 4.9;
        it.mesh.position.y = 1.72 - it.t * 0.65;
        it.mesh.rotation.y += dt * 0.6;
      }
    }

    // Ensure bin always stays plentiful
    binRefillTimer -= dt;
    if (binRefillTimer <= 0 && binPizzas.length < 70) {
      binRefillTimer = 0.2;
      spawnBinPizza(true);
    }

    // 4. Player movement (paused when level modal is open)
    const input = state.started && !state.paused ? getMoveInput() : { x: 0, z: 0 };
    player.velX = input.x * player.speed;
    player.velZ = input.z * player.speed;
    player.pos.x += player.velX * dt;
    player.pos.z += player.velZ * dt;

    // Clamp player within arena fence
    const ab = world.arenaBounds;
    player.pos.x = Math.max(ab.minX, Math.min(ab.maxX, player.pos.x));
    player.pos.z = Math.max(ab.minZ, Math.min(ab.maxZ, player.pos.z));

    // Gently keep player from clipping through brick oven domes
    world.ovens.forEach((ov) => {
      if (!ov.unlocked) return;
      const dx = player.pos.x - ov.x;
      const dz = player.pos.z - ov.z;
      const minD = 1.68;
      const d = Math.hypot(dx, dz);
      if (d < minD && d > 0.001) {
        player.pos.x = ov.x + (dx / d) * minD;
        player.pos.z = ov.z + (dz / d) * minD;
      }
    });

    player.updateVisuals(dt);

    // 5. Player interactions (when game started & not paused)
    if (state.started && !state.paused) {
      const carryingType = player.getFoodType();

      // 5a. Scoop raw pizzas from the bin
      pickupTimer -= dt;
      const nearBin =
        player.pos.x <= -5.2 && player.pos.z >= -4.2 && player.pos.z <= 3.3;
      if (
        nearBin &&
        pickupTimer <= 0 &&
        (carryingType === null || carryingType === "raw") &&
        player.foodItems.length < player.maxFood &&
        binPizzas.length > 0
      ) {
        pickupTimer = 0.068;
        const m = binPizzas.pop();
        player.foodItems.push({ mesh: m, type: "raw" });
        SFX.playPickup(player.foodItems.length);
      }

      // 5b. Deposit raw pizzas at any unlocked oven's input pad
      depositTimer -= dt;
      if (carryingType === "raw" && depositTimer <= 0) {
        for (let i = 0; i < world.ovens.length; i++) {
          const ov = world.ovens[i];
          if (!ov.unlocked) continue;
          const dist = Math.hypot(player.pos.x - ov.inputPos.x, player.pos.z - ov.inputPos.z);
          if (dist < 2.25 && ov.rawStack.length < 22) {
            depositTimer = 0.065;
            const item = player.foodItems.pop();
            const start = item.mesh.position.clone();
            const target = ov.inputPos.clone();
            target.y += ov.rawStack.length * 0.16;
            flyItem(item.mesh, start, target, 1.35, 0.2, () => {
              ov.rawStack.push(item.mesh);
            });
            SFX.playDeposit(ov.rawStack.length);
            break;
          }
        }
      }

      // 5c. Pick up baked pizzas from oven output pads
      outputPickupTimer -= dt;
      if ((carryingType === null || carryingType === "baked") && outputPickupTimer <= 0) {
        for (let i = 0; i < world.ovens.length; i++) {
          const ov = world.ovens[i];
          if (!ov.unlocked || ov.bakedStack.length === 0) continue;
          const dist = Math.hypot(player.pos.x - ov.outputPos.x, player.pos.z - ov.outputPos.z);
          if (dist < 2.15 && player.foodItems.length < player.maxFood) {
            outputPickupTimer = 0.068;
            const m = ov.bakedStack.pop();
            player.foodItems.push({ mesh: m, type: "baked" });
            SFX.playPickup(player.foodItems.length);
            break;
          }
        }
      }

      // 5d. Serve hungry crowd from player's baked pizza stack near the front fence
      serveTimer -= dt;
      if (carryingType === "baked" && player.pos.z > 2.95 && serveTimer <= 0) {
        const cust = findHungryFrontCustomer(player.pos.x);
        if (cust) {
          serveTimer = 0.095;
          const item = player.foodItems.pop();
          serveCustomerWithPizza(item.mesh, item.mesh.position.clone(), cust);
        }
      }

      // 5e. Collect green cash bills on the plaza floor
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
          // Magnetize smoothly into player!
          const pull = Math.min(1, dt * 15);
          b.mesh.position.x += dx * pull;
          b.mesh.position.z += dz * pull;
          b.mesh.position.y += (1.1 - b.mesh.position.y) * pull;
          if (d < 0.9) {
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

      // 5f. Spend cash smoothly on upgrade pads
      spendTimer -= dt;
      for (let i = 0; i < world.pads.length; i++) {
        const p = world.pads[i];
        if (!p.group.visible || p.completed) continue;
        const d = Math.hypot(player.pos.x - p.x, player.pos.z - p.z);
        if (d < 1.5 && state.cash > 0 && spendTimer <= 0) {
          spendTimer = 0.032;
          const chunk = Math.min(
            state.cash,
            p.remaining,
            Math.max(4, Math.ceil(p.cost / 26))
          );
          state.cash -= chunk;
          p.remaining -= chunk;
          SFX.playSpend();

          // Visual bill flying from player to pad
          const billMesh = E.createCashMesh();
          const start = new THREE.Vector3(player.pos.x, 1.5, player.pos.z);
          const end = new THREE.Vector3(p.x, 0.18, p.z);
          flyItem(billMesh, start, end, 1.35, 0.18, () => scene.remove(billMesh), 3.0);

          updateHUD();
          p.redraw(state.cash >= p.remaining);
          if (p.remaining <= 0.01) {
            p.remaining = 0;
            completeUpgrade(p);
          }
          break;
        }
      }
    }

    // 6. Automation conveyor belts spawning items (constant arc-length speed)
    const spawnGap = Math.max(0.28, 0.58 / beltSpd);
    if (state.beltDough1) {
      autoDough1Timer -= dt;
      if (autoDough1Timer <= 0 && binPizzas.length > 0 && world.ovens[0].rawStack.length < 18) {
        autoDough1Timer = spawnGap;
        const m = binPizzas.pop();
        autoBeltItems.push({
          mesh: m,
          route: routeDough1,
          dist: 0,
          speed: 3.1 * beltSpd,
          kind: "dough_to_oven",
          ovenIdx: 0
        });
      }
    }
    if (state.beltDough1 && state.oven2) {
      autoDough2Timer -= dt;
      if (autoDough2Timer <= 0 && binPizzas.length > 0 && world.ovens[1].rawStack.length < 18) {
        autoDough2Timer = spawnGap;
        const m = binPizzas.pop();
        autoBeltItems.push({
          mesh: m,
          route: routeDough2,
          dist: 0,
          speed: 3.4 * beltSpd,
          kind: "dough_to_oven",
          ovenIdx: 1
        });
      }
    }

    // Output pizza serving conveyors
    world.ovens.forEach((ov, idx) => {
      if (!ov.unlocked || !ov.hasOutBelt) return;
      ov.outBeltTimer -= dt;
      if (ov.outBeltTimer <= 0 && ov.bakedStack.length > 0) {
        ov.outBeltTimer = Math.max(0.22, 0.42 / beltSpd);
        const m = ov.bakedStack.pop();
        autoBeltItems.push({
          mesh: m,
          route: idx === 0 ? routePizza1 : routePizza2,
          dist: 0,
          speed: 3.5 * beltSpd,
          kind: "pizza_to_crowd",
          ovenIdx: idx
        });
      }
    });

    // Advance items along automation conveyor routes
    for (let i = autoBeltItems.length - 1; i >= 0; i--) {
      const it = autoBeltItems[i];
      it.dist += dt * it.speed;
      if (it.dist >= it.route.totalLen) {
        autoBeltItems.splice(i, 1);
        if (it.kind === "dough_to_oven") {
          world.ovens[it.ovenIdx].rawStack.push(it.mesh);
        } else if (it.kind === "pizza_to_crowd") {
          const ov = world.ovens[it.ovenIdx];
          const cust = findHungryFrontCustomer(ov.x);
          if (cust) {
            serveCustomerWithPizza(it.mesh, it.mesh.position.clone(), cust);
          } else {
            // Drop back gently onto oven output stack if no one is in front row
            ov.bakedStack.push(it.mesh);
          }
        }
        continue;
      }
      it.mesh.position.copy(sampleBeltRoute(it.route, it.dist));
    }

    // 7. Brick ovens baking & chef animations
    steamTimer -= dt;
    const cookDuration = getCookDuration();
    world.ovens.forEach((ov) => {
      if (!ov.unlocked) return;

      // Flickering cozy firelight
      const flick = 0.9 + Math.sin(elapsed * 16 + ov.id) * 0.14;
      ov.flame.scale.set(flick, 0.9 + Math.cos(elapsed * 22 + ov.id) * 0.22, flick);
      ov.fireLight.intensity = 1.0 + Math.sin(elapsed * 14 + ov.id) * 0.22;

      // Organize neat visual stacks on pads
      stackMeshesOnPad(ov.rawStack, ov.inputPos, 12);
      stackMeshesOnPad(ov.bakedStack, ov.outputPos, 12);

      // Start cooking if idle & have raw pizza & space in output
      if (!ov.isCooking && ov.rawStack.length > 0 && ov.bakedStack.length < 24) {
        const rawMesh = ov.rawStack.pop();
        ov.isCooking = true;
        ov.cookTimer = 0;
        flyItem(rawMesh, rawMesh.position.clone(), ov.ovenCenter, 0.9, 0.18, () => {
          scene.remove(rawMesh);
        });
      }

      if (ov.isCooking) {
        ov.cookTimer += dt;
        const pct = Math.min(1, ov.cookTimer / cookDuration);
        ov.progGroup.visible = true;
        ov.progFill.scale.x = Math.max(0.05, pct);
        ov.progFill.position.x = -0.78 * (1 - pct);

        // Chef working animation
        ov.chef.userData.armGroup.rotation.x = Math.sin(elapsed * (12 + state.turboLevel * 4)) * 0.3;
        ov.chef.position.y = Math.abs(Math.sin(elapsed * 9)) * 0.08;
        ov.chef.userData.bubble.visible = false;

        if (ov.cookTimer >= cookDuration) {
          ov.isCooking = false;
          ov.progGroup.visible = false;
          const baked = E.createPizzaMesh(true);
          const start = ov.ovenCenter.clone();
          const target = ov.outputPos.clone();
          target.y += ov.bakedStack.length * 0.16;
          flyItem(baked, start, target, 1.5, 0.26, () => {
            ov.bakedStack.push(baked);
          });
          SFX.playBaked();
          particles.spawnSteam(new THREE.Vector3(ov.x, 1.6, ov.z + 1.1));
        }
      } else {
        ov.progGroup.visible = false;
        ov.chef.userData.armGroup.rotation.x *= 0.85;
        ov.chef.position.y *= 0.85;
        // Show "need raw pizza" speech bubble cleanly above Francisca's / Sofía's name badge
        ov.chef.userData.bubble.visible = ov.rawStack.length === 0;
        if (ov.chef.userData.bubble.visible) {
          ov.chef.userData.bubble.position.y = 3.65 + Math.sin(elapsed * 5 + ov.id) * 0.12;
        }
      }

      // Chimney steam puffs
      if (steamTimer <= 0 && Math.random() > 0.25) {
        particles.spawnSteam(ov.chimneyPos);
      }
    });
    if (steamTimer <= 0) steamTimer = 0.32;

    // 8. VIP customer spawning (more frequent on harder levels!)
    const levelCfg = getLevelConfig(state.level);
    vipCooldown -= dt;
    if (vipCooldown <= 0 && state.started && !state.paused) {
      vipCooldown = levelCfg.vipGap + Math.random() * 8;
      const hasVip = customers.some((c) => c.isVip);
      if (!hasVip) {
        const vip = E.createCustomer(scene, true);
        vip.targetX = (Math.random() - 0.5) * 14;
        vip.targetZ = 6.4;
        vip.x = vip.targetX;
        vip.z = 11.8;
        vip.group.position.set(vip.x, 0, vip.z);
        customers.push(vip);
      }
    }

    // 9. Hungry crowd simulation
    for (let i = customers.length - 1; i >= 0; i--) {
      const c = customers[i];
      if (c.state === "hungry") {
        // Gently push toward the serving fence!
        c.targetZ = Math.max(6.35, c.targetZ - dt * 0.35);
        c.x += (c.targetX - c.x) * Math.min(1, dt * 1.8);
        c.z += (c.targetZ - c.z) * Math.min(1, dt * 1.8);

        // Simple neighbor separation (keep crowd dense & lively)
        for (let j = i - 1; j >= 0; j--) {
          const o = customers[j];
          if (o.state !== "hungry") continue;
          const dx = c.x - o.x;
          const dz = c.z - o.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < 0.85 * 0.85 && d2 > 0.0001) {
            const d = Math.sqrt(d2);
            const push = (0.85 - d) * 0.5;
            const nx = dx / d;
            const nz = dz / d;
            c.x += nx * push;
            c.z += nz * push;
            o.x -= nx * push;
            o.z -= nz * push;
          }
        }
        c.x = Math.max(-10.8, Math.min(10.8, c.x));
        c.z = Math.max(6.3, Math.min(12.2, c.z));

        c.bobPhase += dt * (c.isVip ? 7 : 5.5);
        c.group.position.set(c.x, Math.abs(Math.sin(c.bobPhase)) * 0.1, c.z);
        c.group.rotation.y = Math.PI; // face the fence & plaza!
        // Waving arms for pizza
        const wave = Math.sin(c.bobPhase * 1.5) * 0.45;
        c.armL.rotation.x = -0.8 + wave;
        c.armR.rotation.x = -0.8 - wave;
        // Keep bubbles crisp & spaced instead of a crowded solid wall
        c.bubble.visible = c.isVip || (c.z < 7.25 && i % 3 === 0);
        if (c.bubble.visible) {
          c.bubble.position.y = 2.15 + Math.sin(c.bobPhase) * 0.08;
        }
        // Progressive impatience from Level 2+ (front row customers shift amber -> red!)
        if (levelCfg.patience > 0 && state.started && !state.paused && c.z < 7.1 && !c.reserved) {
          c.waitTime = (c.waitTime || 0) + dt;
          const ratio = c.waitTime / levelCfg.patience;
          if (ratio > 0.7) {
            c.bubble.material.color.setHex(0xff9a8b);
          } else if (ratio > 0.45) {
            c.bubble.material.color.setHex(0xffe099);
          } else {
            c.bubble.material.color.setHex(0xffffff);
          }
          if (ratio >= 1 && !c.isVip) {
            c.waitTime = 0;
            c.bubble.material.color.setHex(0xffffff);
            c.z = 11.4 + Math.random() * 1.2;
            assignCustomerSlot(c);
          }
        }
      } else {
        // Happy bounce & cycle back to the rear of the crowd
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

    // 10. Flying parabolic items
    for (let i = flyingItems.length - 1; i >= 0; i--) {
      const f = flyingItems[i];
      f.t += dt / f.duration;
      if (f.t >= 1) {
        flyingItems.splice(i, 1);
        if (f.onArrive) f.onArrive();
        continue;
      }
      const p = f.t;
      f.mesh.position.lerpVectors(f.start, f.end, p);
      f.mesh.position.y += Math.sin(p * Math.PI) * f.height;
      if (f.spin) {
        f.mesh.rotation.y += dt * f.spin;
      }
    }

    // 11. Pop-in unlock bounce animations
    for (let i = popAnims.length - 1; i >= 0; i--) {
      const pa = popAnims[i];
      pa.t += dt / pa.duration;
      if (pa.t >= 1) {
        pa.obj.scale.setScalar(1);
        popAnims.splice(i, 1);
        continue;
      }
      // Back-out overshoot curve
      const t = pa.t - 1;
      const s = 1 + 2.2 * t * t * t + 1.2 * t * t;
      pa.obj.scale.setScalar(Math.max(0.05, s));
    }

    // 12. Upgrade pad pulse rings & affordability updates
    world.pads.forEach((p) => {
      if (!p.group.visible) return;
      const afford = state.cash >= p.remaining;
      p.redraw(afford);
      const pulse = 1 + Math.sin(elapsed * (afford ? 7 : 3)) * 0.05;
      p.ring.scale.setScalar(pulse);
      p.ring.material.color.setHex(afford ? 0x69ff8d : 0xffe066);
      p.ring.material.opacity = afford ? 0.9 : 0.45;
    });

    // 13. Particles
    particles.update(dt);

    // 14. Guide arrow & HUD hint
    updateGuide(dt);

    // 15. Smooth overhead follow camera
    const targetCamX = state.started ? player.pos.x * 0.28 : Math.sin(elapsed * 0.25) * 1.4;
    const isPortrait = window.innerWidth < window.innerHeight;
    const camHeight = isPortrait ? 25.5 : 21.0;
    const camDistZ = isPortrait ? 21.5 : 19.2;
    const targetCamZ = camDistZ + (state.started ? player.pos.z * 0.22 : 0);

    camera.position.x += (targetCamX - camera.position.x) * Math.min(1, dt * 4.5);
    camera.position.y += (camHeight - camera.position.y) * Math.min(1, dt * 4.5);
    camera.position.z += (targetCamZ - camera.position.z) * Math.min(1, dt * 4.5);
    camera.lookAt(camera.position.x * 0.72, 0.2, 0.9 + (state.started ? player.pos.z * 0.14 : 0));

    // Periodic save
    if (state.started) {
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
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    renderer.render(scene, camera);
  }

  // Boot!
  fitCamera();
  seedBin(68);
  seedCrowd();
  loadProgress();
  updateHUD();
  updatePadVisibility();
  requestAnimationFrame(loop);
})();
