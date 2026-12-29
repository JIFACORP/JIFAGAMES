// f1-chile-3d/js/cars.js - Monoplazas F1 3D con Piloto Articulado (saludo de victoria a ambos lados), PBR, luces HDR y AO
(function () {
  const TEAM_PRESETS = {
    ferrari:  { name: "Ferrari",  primary: "#DC0000", accent: "#FFCC00", exhaust: 0x38bdf8, helmet: "#ffe066", glove: "#fde047" },
    mercedes: { name: "Mercedes", primary: "#1E293B", accent: "#00D2BE", exhaust: 0x00f5d4, helmet: "#38bdf8", glove: "#2dd4bf" },
    redbull:  { name: "Red Bull", primary: "#121F45", accent: "#E10600", exhaust: 0xfacc15, helmet: "#ef4444", glove: "#facc15" },
    mclaren:  { name: "McLaren",  primary: "#FF8000", accent: "#18181B", exhaust: 0x38bdf8, helmet: "#ffffff", glove: "#fb923c" },
    aston:    { name: "Aston",    primary: "#006F62", accent: "#CEDC00", exhaust: 0x34d399, helmet: "#f8fafc", glove: "#d9f99d" },
    alpine:   { name: "Alpine",   primary: "#0090FF", accent: "#FF87BC", exhaust: 0xf472b6, helmet: "#38bdf8", glove: "#f472b6" },
    williams: { name: "Williams", primary: "#005AFF", accent: "#00A3E0", exhaust: 0x60a5fa, helmet: "#e2e8f0", glove: "#7dd3fc" },
    haas:     { name: "Haas",     primary: "#E2E8F0", accent: "#E6002B", exhaust: 0xfb7185, helmet: "#ef4444", glove: "#f8fafc" }
  };

  let sharedCarbonMat = null;
  let sharedTireMat = null;
  let sharedRimMat = null;
  let sharedVisorMat = null;
  let sharedAoTex = null;

  function initShared() {
    if (sharedCarbonMat) return;
    sharedCarbonMat = new THREE.MeshStandardMaterial({
      color: 0x161a22,
      roughness: 0.42,
      metalness: 0.55
    });
    sharedTireMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      roughness: 0.78,
      metalness: 0.08
    });
    sharedRimMat = new THREE.MeshStandardMaterial({
      color: 0xb8c4d4,
      roughness: 0.25,
      metalness: 0.88
    });
    sharedVisorMat = new THREE.MeshStandardMaterial({
      color: 0x050811,
      roughness: 0.42,
      metalness: 0.22
    });
    sharedAoTex = window.F1Textures.createSoftRadialTexture("rgba(0,0,0,0.92)", "rgba(0,0,0,0.0)");
  }

  // Construye un brazo articulado de piloto F1 (hombro -> brazo -> codo -> antebrazo -> guante abierto para saludar)
  function createDriverArm(sideSign, suitMat, accentMat, gloveMat) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.26, 0.93, -0.17);

    // Hombro + brazo superior (apunta hacia +Y en reposo local para facilitar levantar y saludar)
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 8), accentMat);
    shoulder.add(shoulderCap);

    const upperLen = 0.31;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.070, 0.078, upperLen, 8), suitMat);
    upperArm.position.y = upperLen * 0.5;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = upperLen;
    shoulder.add(elbow);

    const foreLen = 0.29;
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.068, foreLen, 8), suitMat);
    forearm.position.y = foreLen * 0.5;
    elbow.add(forearm);

    // Muñeca y guante de competición brillante (muy visible en cámara nocturna al saludar)
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.065, 0.065, 8), gloveMat);
    cuff.position.y = foreLen + 0.01;
    elbow.add(cuff);

    const hand = new THREE.Group();
    hand.position.y = foreLen + 0.08;
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.15, 0.06), gloveMat);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.085, 0.046), gloveMat);
    thumb.position.set(-sideSign * 0.072, -0.01, -0.01);
    thumb.rotation.z = sideSign * 0.45;
    hand.add(palm, thumb);
    elbow.add(hand);

    return { shoulder, elbow, hand, sideSign };
  }

  function createF1Car(teamKey, isPlayer, seedVal) {
    initShared();
    const preset = TEAM_PRESETS[teamKey] || TEAM_PRESETS.ferrari;
    const pbr = window.F1Textures.createCarPaintPBR(preset.primary, preset.accent, seedVal || 101);

    const bodyMat = new THREE.MeshStandardMaterial({
      map: pbr.map,
      normalMap: pbr.normalMap,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: pbr.roughnessMap,
      roughness: 0.42,
      metalness: 0.62
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(preset.accent),
      roughness: 0.35,
      metalness: 0.5
    });

    const suitMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(preset.primary),
      roughness: 0.52,
      metalness: 0.18
    });

    const gloveMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(preset.glove || preset.accent),
      emissive: new THREE.Color(preset.glove || preset.accent).multiplyScalar(0.22),
      roughness: 0.35,
      metalness: 0.15
    });

    // Materiales emisivos HDR (> 1.0 para activar el Bloom del Prompt 4)
    const tailLedMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.2, 0.22, 0.12)
    });
    const exhaustRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(preset.exhaust).multiplyScalar(2.4)
    });
    const headLightMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(2.6, 2.5, 2.1)
    });

    const group = new THREE.Group();

    // Prompt 9: Oclusión ambiental de contacto pegada debajo del auto
    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 6.0),
      new THREE.MeshBasicMaterial({
        map: sharedAoTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.92
      })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = 0.03;
    group.add(aoShadow);

    // Piso aerodinámico (fondo plano de fibra de carbono)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.14, 4.45), sharedCarbonMat);
    floor.position.set(0, 0.24, 0.05);
    group.add(floor);

    // Chasis principal / monocasco
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.46, 3.65), bodyMat);
    chassis.position.set(0, 0.54, 0.15);
    group.add(chassis);

    // Trompa afilada delantera (-Z es hacia adelante)
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.30, 1.55), bodyMat);
    nose.position.set(0, 0.42, -2.0);
    nose.rotation.x = 0.08;
    group.add(nose);

    // Pontones laterales (sidepods)
    const sidePodGeo = new THREE.BoxGeometry(0.46, 0.42, 1.95);
    const podL = new THREE.Mesh(sidePodGeo, bodyMat);
    podL.position.set(-0.78, 0.50, 0.35);
    const podR = new THREE.Mesh(sidePodGeo, bodyMat);
    podR.position.set(0.78, 0.50, 0.35);
    group.add(podL, podR);

    // Tapa motor + airbox superior
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 1.35), accentMat);
    airbox.position.set(0, 0.90, 0.55);
    group.add(airbox);

    // Cabina + Volante F1 + Piloto Articulado + Halo
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.22, 0.98), sharedCarbonMat);
    cockpit.position.set(0, 0.78, -0.25);
    group.add(cockpit);

    // Cabeza / Casco con Visera Oscura y Franja (gira hacia las tribunas al saludar)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.01, -0.16);

    const helmetMat = new THREE.MeshStandardMaterial({
      color: preset.helmet,
      roughness: 0.18,
      metalness: 0.38
    });
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), helmetMat);
    headGroup.add(helmet);

    // Visera curva mirando hacia -Z (frente del auto)
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.246, 0.246, 0.12, 14, 1, false, Math.PI * 0.68, Math.PI * 0.64),
      sharedVisorMat
    );
    visor.position.y = 0.01;
    headGroup.add(visor);

    // Franja superior de visera para notar claramente el giro del casco
    const visorStrip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.248, 0.248, 0.032, 14, 1, false, Math.PI * 0.68, Math.PI * 0.64),
      accentMat
    );
    visorStrip.position.y = 0.075;
    headGroup.add(visorStrip);
    group.add(headGroup);

    let driverRig = null;
    if (isPlayer) {
      // Torso con buzo antiflama + collar HANS
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.30), suitMat);
      torso.position.set(0, 0.84, -0.16);
      const hans = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.26), sharedCarbonMat);
      hans.position.set(0, 0.94, -0.17);
      group.add(torso, hans);

      // Volante F1 con barra LED de revoluciones
      const steeringWheel = new THREE.Group();
      steeringWheel.position.set(0, 0.88, -0.50);
      steeringWheel.rotation.x = 0.32;
      const wheelBody = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.17, 0.045), sharedCarbonMat);
      const wheelLed = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.025, 0.05),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 2.4, 1.0) })
      );
      wheelLed.position.y = 0.065;
      steeringWheel.add(wheelBody, wheelLed);
      group.add(steeringWheel);

      // Brazos izquierdo y derecho articulados
      const leftArm = createDriverArm(-1, suitMat, accentMat, gloveMat);
      const rightArm = createDriverArm(1, suitMat, accentMat, gloveMat);
      group.add(leftArm.shoulder, rightArm.shoulder);

      // Luz suave dedicada a iluminar casco y brazos del ganador durante la vuelta de honor nocturna
      const heroLight = new THREE.PointLight(0xfff4d6, 0.0, 7.5, 1.5);
      heroLight.position.set(0, 2.15, -1.55);
      group.add(heroLight);

      driverRig = {
        headGroup,
        torso,
        steeringWheel,
        leftArm,
        rightArm,
        heroLight,
        leftRaise: 0,
        rightRaise: 0,
        headYaw: 0,
        headPitch: 0
      };
    }

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.042, 6, 14, Math.PI), sharedCarbonMat);
    halo.position.set(0, 0.92, -0.35);
    halo.rotation.x = Math.PI * 0.46;
    group.add(halo);

    // Alerón delantero
    const frontWing = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.08, 0.52), sharedCarbonMat);
    frontWing.position.set(0, 0.22, -2.55);
    const fwFlap = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.07, 0.24), accentMat);
    fwFlap.position.set(0, 0.29, -2.38);
    group.add(frontWing, fwFlap);

    // Alerón trasero alto con placas laterales
    const rwPillarL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.42), sharedCarbonMat);
    rwPillarL.position.set(-0.92, 0.88, 2.08);
    const rwPillarR = rwPillarL.clone();
    rwPillarR.position.x = 0.92;
    const rwMain = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.10, 0.42), accentMat);
    rwMain.position.set(0, 1.18, 2.12);
    const rwDrs = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.07, 0.24), bodyMat);
    rwDrs.position.set(0, 1.04, 2.02);
    group.add(rwPillarL, rwPillarR, rwMain, rwDrs);

    // 4 Neumáticos anchos F1 con pivote de dirección delantero + giro de rodado independiente
    const wheels = [];
    const frontSteerPivots = [];
    const wheelCoords = [
      { x: -1.10, z: -1.62, r: 0.38, w: 0.42, front: true },
      { x:  1.10, z: -1.62, r: 0.38, w: 0.42, front: true },
      { x: -1.14, z:  1.52, r: 0.44, w: 0.52, front: false },
      { x:  1.14, z:  1.52, r: 0.44, w: 0.52, front: false }
    ];
    wheelCoords.forEach((wc) => {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wc.x, wc.r, wc.z);
      const spinGroup = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(wc.r, wc.r, wc.w, 16), sharedTireMat);
      tire.rotation.z = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(wc.r * 0.58, wc.r * 0.58, wc.w + 0.02, 10), sharedRimMat);
      rim.rotation.z = Math.PI / 2;
      spinGroup.add(tire, rim);
      steerPivot.add(spinGroup);
      group.add(steerPivot);
      wheels.push(spinGroup);
      if (wc.front) frontSteerPivots.push(steerPivot);
    });

    // Luces traseras LED HDR
    const tailCenter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.08), tailLedMat);
    tailCenter.position.set(0, 0.62, 2.28);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.08), tailLedMat);
    tailL.position.set(-0.68, 0.56, 2.24);
    const tailR = tailL.clone();
    tailR.position.x = 0.68;
    group.add(tailCenter, tailL, tailR);

    // Doble aro de turbina / escape neón trasero
    const ringGeo = new THREE.TorusGeometry(0.24, 0.045, 8, 20);
    const exL = new THREE.Mesh(ringGeo, exhaustRingMat);
    exL.position.set(-0.42, 0.36, 2.30);
    const exR = new THREE.Mesh(ringGeo, exhaustRingMat);
    exR.position.set(0.42, 0.36, 2.30);
    group.add(exL, exR);

    // Llamas de Nitro
    const flameMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0.5, 2.6, 3.8),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const flameGeo = new THREE.ConeGeometry(0.22, 1.5, 10);
    flameGeo.rotateX(Math.PI / 2);
    const flameL = new THREE.Mesh(flameGeo, flameMat);
    flameL.position.set(-0.42, 0.36, 3.05);
    const flameR = new THREE.Mesh(flameGeo, flameMat);
    flameR.position.set(0.42, 0.36, 3.05);
    flameL.visible = false;
    flameR.visible = false;
    group.add(flameL, flameR);

    // Chispas en ruedas traseras al cargar Drift Mini-Turbo en curvas
    const sparkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(3.4, 1.8, 0.35),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sparkGeo = new THREE.ConeGeometry(0.16, 0.95, 8);
    sparkGeo.rotateX(Math.PI / 2);
    const sparkL = new THREE.Mesh(sparkGeo, sparkMat);
    sparkL.position.set(-1.12, 0.14, 2.10);
    const sparkR = new THREE.Mesh(sparkGeo, sparkMat);
    sparkR.position.set(1.12, 0.14, 2.10);
    sparkL.visible = false;
    sparkR.visible = false;
    group.add(sparkL, sparkR);

    // Faros delanteros emisivos
    const headL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.08), headLightMat);
    headL.position.set(-0.65, 0.44, -2.02);
    const headR = headL.clone();
    headR.position.x = 0.65;
    group.add(headL, headR);

    let headSpot = null;
    let tailGlow = null;
    if (isPlayer) {
      headSpot = new THREE.PointLight(0xe0f2fe, 2.6, 34, 1.6);
      headSpot.position.set(0, 1.1, -4.5);
      group.add(headSpot);

      tailGlow = new THREE.PointLight(0xff3322, 1.8, 12, 1.8);
      tailGlow.position.set(0, 0.65, 3.1);
      group.add(tailGlow);
    }

    const carObj = {
      group,
      wheels,
      frontSteerPivots,
      driverRig,
      flameL,
      flameR,
      sparkL,
      sparkR,
      sparkMat,
      tailLedMat,
      exhaustRingMat,
      headSpot,
      tailGlow,
      preset
    };

    if (driverRig) {
      poseDriver(carObj, "drive", 0, 0, 1);
    }

    return carObj;
  }

  // Interpola la postura de un brazo entre sujetar el volante F1 (raise=0) y levantarse alto saludando al público (raise=1)
  function applyArmPose(arm, raise, waveAngle, steerAxis) {
    const s = arm.sideSign; // -1 brazo izquierdo, +1 brazo derecho
    // Pose en el volante: brazo inclinado hacia adelante (-Z => rotX ~ -1.38) y convergiendo al centro del volante
    const driveRotX = -1.42 + s * steerAxis * 0.14;
    const driveRotZ = s * 0.28;
    const driveElbowX = -0.36;
    const driveElbowZ = -s * 0.22;

    // Pose levantado bien alto sobre el casco/Halo saludando amplio de lado a lado a las tribunas
    const waveRotX = -0.06 + Math.cos(waveAngle * 0.5) * 0.06;
    const waveRotZ = -s * 0.46 + Math.sin(waveAngle) * 0.38;
    const waveElbowX = -0.08;
    const waveElbowZ = Math.sin(waveAngle - 0.35) * 0.46;

    arm.shoulder.rotation.x = driveRotX + (waveRotX - driveRotX) * raise;
    arm.shoulder.rotation.z = driveRotZ + (waveRotZ - driveRotZ) * raise;
    arm.shoulder.rotation.y = (-s * 0.22) * raise;

    arm.elbow.rotation.x = driveElbowX + (waveElbowX - driveElbowX) * raise;
    arm.elbow.rotation.z = driveElbowZ + (waveElbowZ - driveElbowZ) * raise;

    // Giro expresivo de la mano/guante hacia las tribunas
    arm.hand.rotation.y = (s * 0.35 + Math.sin(waveAngle * 1.1) * 0.25) * raise;
    arm.hand.rotation.z = (Math.sin(waveAngle) * 0.24) * raise;
  }

  // Actualiza cabeza, volante y brazos del piloto ('drive' | 'wave_left' | 'wave_right' | 'wave_both')
  function poseDriver(car, mode, elapsed, steerAxis, dt) {
    const rig = car && car.driverRig;
    if (!rig) return;

    const k = Math.min(1, (dt || 0.016) * 14.0);
    const targetLeft = (mode === "wave_left" || mode === "wave_both") ? 1 : 0;
    const targetRight = (mode === "wave_right" || mode === "wave_both") ? 1 : 0;

    rig.leftRaise += (targetLeft - rig.leftRaise) * k;
    rig.rightRaise += (targetRight - rig.rightRaise) * k;

    let targetYaw = -steerAxis * 0.22;
    let targetPitch = 0.04;
    if (mode === "wave_left") {
      targetYaw = 0.58 + Math.sin(elapsed * 4.5) * 0.10;
      targetPitch = -0.06 + Math.sin(elapsed * 6.2) * 0.05;
    } else if (mode === "wave_right") {
      targetYaw = -0.58 + Math.sin(elapsed * 4.5) * 0.10;
      targetPitch = -0.06 + Math.sin(elapsed * 6.2) * 0.05;
    } else if (mode === "wave_both") {
      targetYaw = Math.sin(elapsed * 3.4) * 0.44;
      targetPitch = -0.10 + Math.sin(elapsed * 7.0) * 0.06;
    }

    rig.headYaw += (targetYaw - rig.headYaw) * k;
    rig.headPitch += (targetPitch - rig.headPitch) * k;

    rig.headGroup.rotation.y = rig.headYaw;
    rig.headGroup.rotation.x = rig.headPitch;
    rig.headGroup.rotation.z = -steerAxis * 0.08 + (rig.rightRaise - rig.leftRaise) * 0.06;

    rig.steeringWheel.rotation.z = -steerAxis * 0.65;

    const wavePhase = elapsed * 8.4;
    applyArmPose(rig.leftArm, rig.leftRaise, wavePhase, steerAxis);
    applyArmPose(rig.rightArm, rig.rightRaise, wavePhase + 0.8, steerAxis);

    const isWaving = mode !== "drive";
    const targetLight = isWaving ? 1.15 : 0.0;
    rig.heroLight.intensity += (targetLight - rig.heroLight.intensity) * k;
  }

  window.F1Cars = {
    TEAM_PRESETS,
    createF1Car,
    poseDriver
  };
})();
