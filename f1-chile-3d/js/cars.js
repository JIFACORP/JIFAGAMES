// f1-chile-3d/js/cars.js - Monoplazas F1 3D con PBR desgastado, luces HDR, aros de escape y sombra AO
(function () {
  const TEAM_PRESETS = {
    ferrari:  { name: "Ferrari",  primary: "#DC0000", accent: "#FFCC00", exhaust: 0x38bdf8, helmet: "#ffe066" },
    mercedes: { name: "Mercedes", primary: "#1E293B", accent: "#00D2BE", exhaust: 0x00f5d4, helmet: "#38bdf8" },
    redbull:  { name: "Red Bull", primary: "#121F45", accent: "#E10600", exhaust: 0xfacc15, helmet: "#ef4444" },
    mclaren:  { name: "McLaren",  primary: "#FF8000", accent: "#18181B", exhaust: 0x38bdf8, helmet: "#ffffff" },
    aston:    { name: "Aston",    primary: "#006F62", accent: "#CEDC00", exhaust: 0x34d399, helmet: "#f8fafc" },
    alpine:   { name: "Alpine",   primary: "#0090FF", accent: "#FF87BC", exhaust: 0xf472b6, helmet: "#38bdf8" },
    williams: { name: "Williams", primary: "#005AFF", accent: "#00A3E0", exhaust: 0x60a5fa, helmet: "#e2e8f0" },
    haas:     { name: "Haas",     primary: "#E2E8F0", accent: "#E6002B", exhaust: 0xfb7185, helmet: "#ef4444" }
  };

  let sharedCarbonMat = null;
  let sharedTireMat = null;
  let sharedRimMat = null;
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
    sharedAoTex = window.F1Textures.createSoftRadialTexture("rgba(0,0,0,0.92)", "rgba(0,0,0,0.0)");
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

    // Materiales emisivos HDR (> 1.0 para activar el Bloom del Prompt 4!)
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

    // Pontones laterales (sidepods) con tomas de aire
    const sidePodGeo = new THREE.BoxGeometry(0.46, 0.42, 1.95);
    const podL = new THREE.Mesh(sidePodGeo, bodyMat);
    podL.position.set(-0.78, 0.50, 0.35);
    const podR = new THREE.Mesh(sidePodGeo, bodyMat);
    podR.position.set(0.78, 0.50, 0.35);
    group.add(podL, podR);

    // Tapa motor + aleta dorsal
    const airbox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 1.35), accentMat);
    airbox.position.set(0, 0.90, 0.55);
    group.add(airbox);

    // Cabina + Casco del piloto + Halo
    const cockpit = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.95), sharedCarbonMat);
    cockpit.position.set(0, 0.78, -0.25);
    group.add(cockpit);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      new THREE.MeshStandardMaterial({ color: preset.helmet, roughness: 0.2, metalness: 0.4 })
    );
    helmet.position.set(0, 0.98, -0.18);
    group.add(helmet);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 6, 14, Math.PI), sharedCarbonMat);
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

    // Luces traseras LED HDR (barra roja brillante + par de barras laterales estilo PDF)
    const tailCenter = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.08), tailLedMat);
    tailCenter.position.set(0, 0.62, 2.28);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.08), tailLedMat);
    tailL.position.set(-0.68, 0.56, 2.24);
    const tailR = tailL.clone();
    tailR.position.x = 0.68;
    group.add(tailCenter, tailL, tailR);

    // Doble aro de turbina / escape neón trasero (inspirado en el look icónico del PDF!)
    const ringGeo = new THREE.TorusGeometry(0.24, 0.045, 8, 20);
    const exL = new THREE.Mesh(ringGeo, exhaustRingMat);
    exL.position.set(-0.42, 0.36, 2.30);
    const exR = new THREE.Mesh(ringGeo, exhaustRingMat);
    exR.position.set(0.42, 0.36, 2.30);
    group.add(exL, exR);

    // Llamas de Nitro (visibles cuando activa Nitro / Mini-Turbo)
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

    // Luz real delantera del jugador para iluminar el asfalto y autos cercanos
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

    return {
      group,
      wheels,
      frontSteerPivots,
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
  }

  window.F1Cars = {
    TEAM_PRESETS,
    createF1Car
  };
})();
