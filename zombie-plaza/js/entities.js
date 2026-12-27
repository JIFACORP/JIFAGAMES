// Procedural 3D entities, arena, family squad, turrets, capsules, sawblades & cartoon zombies
(function () {
  function shadow(mesh, cast, receive) {
    mesh.castShadow = cast !== false;
    mesh.receiveShadow = receive !== false;
    return mesh;
  }

  function makeLabelSprite(text, bgColor, textColor) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 72;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor || "#2563eb";
    ctx.beginPath();
    ctx.roundRect(14, 12, 228, 48, 24);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    ctx.fillStyle = textColor || "#ffffff";
    ctx.font = "900 28px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 37);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(2.2, 0.62, 1);
    return sp;
  }

  // Shared geometries & materials for smooth 60 FPS even with big zombie hordes
  const SHARED = {
    coinGeo: new THREE.CylinderGeometry(0.28, 0.28, 0.09, 10),
    coinMat: new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0x713f12, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.55 }),
    bulletGeo: new THREE.SphereGeometry(0.18, 7, 7),
    grenadeGeo: new THREE.SphereGeometry(0.26, 8, 8),
    grenadeMat: new THREE.MeshStandardMaterial({ color: 0x2563eb, emissive: 0x38bdf8, emissiveIntensity: 0.5, roughness: 0.3 }),
    zHeadGeo: new THREE.SphereGeometry(0.38, 9, 8),
    zBodyGeo: new THREE.CylinderGeometry(0.28, 0.36, 0.78, 8),
    zArmGeo: new THREE.BoxGeometry(0.18, 0.18, 0.62),
    zEyeGeo: new THREE.SphereGeometry(0.06, 6, 6),
    zEyeMat: new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    zBossEyeMat: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    zSkinNormal: new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.8 }),
    zShirtNormal: new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }),
    zSkinFast: new THREE.MeshStandardMaterial({ color: 0x10b981, roughness: 0.75 }),
    zShirtFast: new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.8 }),
    zSkinTank: new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.8 }),
    zShirtTank: new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.85 }),
    zSkinBoss: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 }),
    zFurBoss: new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 }),
    zHitMat: new THREE.MeshBasicMaterial({ color: 0xffffff }),
    zFreezeMat: new THREE.MeshStandardMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.4 })
  };

  function createGrassTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#6c8c4a";
    ctx.fillRect(0, 0, 512, 512);
    // Warm dirt/grass patches like the reference battlefield
    for (let i = 0; i < 60; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const r = 18 + Math.random() * 55;
      ctx.fillStyle = i % 3 === 0 ? "rgba(163, 146, 102, 0.24)" : "rgba(84, 118, 56, 0.28)";
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Subtle grid lines so movement speed feels tactile
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 2;
    for (let g = 0; g <= 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(9, 9);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function buildArena(scene) {
    const arenaHalf = 22;
    const groundMat = new THREE.MeshStandardMaterial({ map: createGrassTexture(), roughness: 0.95 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Subtle sandy central plaza ring
    const centerRing = new THREE.Mesh(
      new THREE.RingGeometry(8.5, 9.1, 48),
      new THREE.MeshBasicMaterial({ color: 0xe2c785, transparent: true, opacity: 0.38, side: THREE.DoubleSide })
    );
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.02;
    scene.add(centerRing);

    // Low perimeter barrier posts + decorative trees outside arena
    const postGeo = new THREE.BoxGeometry(1.6, 0.7, 0.5);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.75 });
    const warnMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
    for (let a = -arenaHalf; a <= arenaHalf; a += 4) {
      const m = Math.abs(a) % 8 === 0 ? warnMat : postMat;
      const n1 = shadow(new THREE.Mesh(postGeo, m), true, true);
      n1.position.set(a, 0.35, -arenaHalf - 0.6);
      scene.add(n1);
      const s1 = shadow(new THREE.Mesh(postGeo, m), true, true);
      s1.position.set(a, 0.35, arenaHalf + 0.6);
      scene.add(s1);
      const w1 = shadow(new THREE.Mesh(postGeo, m), true, true);
      w1.rotation.y = Math.PI / 2;
      w1.position.set(-arenaHalf - 0.6, 0.35, a);
      scene.add(w1);
      const e1 = shadow(new THREE.Mesh(postGeo, m), true, true);
      e1.rotation.y = Math.PI / 2;
      e1.position.set(arenaHalf + 0.6, 0.35, a);
      scene.add(e1);
    }

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.38, 1.5, 6);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafGeo = new THREE.DodecahedronGeometry(1.3, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6f3e, roughness: 0.85 });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const dist = arenaHalf + 4.5 + (i % 3) * 2.5;
      const tg = new THREE.Group();
      const trunk = shadow(new THREE.Mesh(trunkGeo, trunkMat), true, false);
      trunk.position.y = 0.75;
      const crown = shadow(new THREE.Mesh(leafGeo, leafMat), true, false);
      crown.position.y = 2.05;
      tg.add(trunk, crown);
      tg.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist);
      scene.add(tg);
    }

    return { arenaHalf };
  }

  function createHeroMesh(kind) {
    const g = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffd5b5, roughness: 0.7 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    if (kind === "pana") {
      // Pana Rabit: cute black bunny with warm skin-toned inner ears (never pink!)
      const furMat = new THREE.MeshStandardMaterial({ color: 0x1e222a, roughness: 0.75 });
      const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.7 });
      const body = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.62, 10), furMat));
      body.position.y = 0.36;
      const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 10), furMat));
      head.position.y = 0.86;
      const earGeo = new THREE.CylinderGeometry(0.08, 0.1, 0.48, 8);
      const earInGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.36, 6);
      [-0.14, 0.14].forEach((ex) => {
        const ear = shadow(new THREE.Mesh(earGeo, furMat));
        ear.position.set(ex, 1.32, -0.02);
        ear.rotation.z = ex < 0 ? 0.14 : -0.14;
        const inner = new THREE.Mesh(earInGeo, earInnerMat);
        inner.position.set(0, 0, 0.05);
        ear.add(inner);
        g.add(ear);
      });
      const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      eyeL.position.set(-0.11, 0.9, 0.29);
      const eyeR = eyeL.clone();
      eyeR.position.x = 0.11;
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), earInnerMat);
      nose.position.set(0, 0.82, 0.33);
      // Golden energy carrot blaster
      const carrot = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x9a3412, emissiveIntensity: 0.35 })));
      carrot.rotation.x = Math.PI / 2;
      carrot.position.set(0.32, 0.54, 0.26);
      g.add(body, head, eyeL, eyeR, nose, carrot);
      const label = makeLabelSprite("PANA RABIT", "#1e293b", "#fde047");
      label.position.y = 1.95;
      g.add(label);
      return g;
    }

    const palette = {
      joaquin: { shirt: 0xdc2626, pants: 0x1d4ed8, hat: 0xef4444, gun: 0x38bdf8, label: "JOAQUÍN", lbg: "#2563eb" },
      ignacio: { shirt: 0xf59e0b, pants: 0x1e293b, hat: 0x1e293b, gun: 0x60a5fa, label: "IGNACIO", lbg: "#d97706" },
      francisca: { shirt: 0xffffff, pants: 0xbe123c, hat: 0xffffff, gun: 0xf97316, label: "FRANCISCA", lbg: "#e11d48" },
      daniela: { shirt: 0x7c3aed, pants: 0x0f172a, hat: 0x06b6d4, gun: 0x22d3ee, label: "DANIELA", lbg: "#7c3aed" }
    }[kind];

    const body = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.72, 10), new THREE.MeshStandardMaterial({ color: palette.shirt, roughness: 0.7 })));
    body.position.y = 0.52;
    const legs = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.32, 10), new THREE.MeshStandardMaterial({ color: palette.pants, roughness: 0.8 })));
    legs.position.y = 0.16;
    const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), skinMat));
    head.position.y = 1.16;

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), eyeMat);
    eyeL.position.set(-0.13, 1.2, 0.33);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.13;

    if (kind === "francisca") {
      // Chef toque
      const toque = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.28, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 })));
      toque.position.y = 1.56;
      g.add(toque);
    } else {
      // Sporty cap / helmet
      const cap = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: palette.hat, roughness: 0.5 })));
      cap.position.y = 1.22;
      const visor = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.28), new THREE.MeshStandardMaterial({ color: palette.hat, roughness: 0.5 })));
      visor.position.set(0, 1.26, 0.34);
      g.add(cap, visor);
    }

    // Energy blaster
    const gun = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.2, 0.66), new THREE.MeshStandardMaterial({ color: palette.gun, emissive: palette.gun, emissiveIntensity: 0.3, roughness: 0.3 })));
    gun.position.set(0.38, 0.68, 0.28);

    g.add(legs, body, head, eyeL, eyeR, gun);

    if (kind === "joaquin") {
      // Bright yellow hero ring on the ground (like the reference screenshot!)
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.75, 0.96, 28),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.88, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);
      g.userData.heroRing = ring;
    }

    const label = makeLabelSprite(palette.label, palette.lbg, "#ffffff");
    label.position.y = 2.05;
    g.add(label);

    return g;
  }

  function createSawbladeMesh() {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.1, 16),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.25 })
    );
    const glow = new THREE.Mesh(
      new THREE.RingGeometry(0.74, 1.05, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    glow.rotation.x = -Math.PI / 2;
    glow.position.y = 0.04;
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.15, 10),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe })
    );
    g.add(disc, glow, core);
    g.position.y = 0.55;
    return g;
  }

  function createZombieMesh(type) {
    const g = new THREE.Group();
    const isBoss = type === "boss";
    const scale = isBoss ? 2.45 : type === "tank" ? 1.42 : type === "fast" ? 0.9 : 1.0;
    const skin = isBoss ? SHARED.zSkinBoss : type === "tank" ? SHARED.zSkinTank : type === "fast" ? SHARED.zSkinFast : SHARED.zSkinNormal;
    const shirt = isBoss ? SHARED.zFurBoss : type === "tank" ? SHARED.zShirtTank : type === "fast" ? SHARED.zShirtFast : SHARED.zShirtNormal;

    const body = shadow(new THREE.Mesh(SHARED.zBodyGeo, shirt), true, false);
    body.position.y = 0.45;
    const head = shadow(new THREE.Mesh(SHARED.zHeadGeo, skin), true, false);
    head.position.y = 1.05;
    const armL = new THREE.Mesh(SHARED.zArmGeo, skin);
    armL.position.set(-0.34, 0.68, 0.34);
    const armR = new THREE.Mesh(SHARED.zArmGeo, skin);
    armR.position.set(0.34, 0.68, 0.34);

    const eyeMat = isBoss ? SHARED.zBossEyeMat : SHARED.zEyeMat;
    const eyeL = new THREE.Mesh(SHARED.zEyeGeo, eyeMat);
    eyeL.position.set(-0.13, 1.09, 0.33);
    const eyeR = new THREE.Mesh(SHARED.zEyeGeo, eyeMat);
    eyeR.position.set(0.13, 1.09, 0.33);

    g.add(body, head, armL, armR, eyeL, eyeR);
    g.scale.setScalar(scale);
    g.userData = { body, head, armL, armR, baseSkin: skin, baseShirt: shirt, scale };
    return g;
  }

  function createTurretPadCanvas(title, cost, level, affordable) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);

    ctx.fillStyle = affordable ? "rgba(22, 163, 74, 0.9)" : "rgba(30, 41, 59, 0.86)";
    ctx.beginPath();
    ctx.roundRect(14, 14, 228, 228, 42);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = affordable ? "#86efac" : "#facc15";
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 26px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 128, 86);

    ctx.fillStyle = "#fde047";
    ctx.font = "900 42px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(level >= 3 ? "MAX" : "🪙 " + cost, 128, 156);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "800 20px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(level === 0 ? "CONSTRUIR" : level < 3 ? "MEJORAR NV." + (level + 1) : "TORRETA NV.3", 128, 206);
    return c;
  }

  function createTurretSlot(scene, x, z, baseCost) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const canvas = createTurretPadCanvas("TORRETA", baseCost, 0, false);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;

    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 2.7),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = 0.04;
    g.add(pad);

    // 3D Defense Turret (hidden until built, inspired by bottom-left turret in photo-1.jpg)
    const tower = new THREE.Group();
    const base = shadow(new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.12, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.45, metalness: 0.35 })
    ));
    base.position.y = 0.42;
    const trim = shadow(new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.45 })
    ));
    trim.position.y = 0.84;

    const head = new THREE.Group();
    head.position.y = 1.25;
    const turretBox = shadow(new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.65, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.4 })
    ));
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 8), barrelMat);
    b1.rotation.x = Math.PI / 2;
    b1.position.set(-0.22, 0.04, 0.68);
    const b2 = b1.clone();
    b2.position.x = 0.22;
    const b3 = b1.clone();
    b3.position.set(0, 0.24, 0.72);
    b3.visible = false;
    head.add(turretBox, b1, b2, b3);

    tower.add(base, trim, head);
    tower.visible = false;
    g.add(tower);

    scene.add(g);

    const slot = {
      x,
      z,
      level: 0,
      cost: baseCost,
      fireTimer: 0,
      group: g,
      pad,
      tower,
      head,
      b3,
      canvas,
      tex,
      lastKey: "",
      redraw(affordable) {
        const key = `${this.level}_${this.cost}_${affordable}`;
        if (this.lastKey === key) return;
        this.lastKey = key;
        const fresh = createTurretPadCanvas("TORRETA", this.cost, this.level, affordable);
        const ctx = this.canvas.getContext("2d");
        ctx.clearRect(0, 0, 256, 256);
        ctx.drawImage(fresh, 0, 0);
        this.tex.needsUpdate = true;
      }
    };
    return slot;
  }

  function createCapsuleCounterSprite(val, allyLabel) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(2.8, 1.4, 1);

    function draw(num) {
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, 256, 128);
      ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
      ctx.beginPath();
      ctx.roundRect(22, 10, 212, 108, 24);
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#fde047";
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 54px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(Math.max(0, Math.ceil(num))), 128, 66);

      ctx.fillStyle = "#fde047";
      ctx.font = "900 22px 'Segoe UI', system-ui, sans-serif";
      ctx.fillText("🔓 " + allyLabel, 128, 102);
      tex.needsUpdate = true;
    }
    draw(val);
    return { sprite: sp, draw };
  }

  function createRescueCapsule(scene, allyKind, allyName, hp, x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // Tall glowing golden cylinder just like the capsule in photo-1.jpg!
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.35, 4.4, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    cyl.position.y = 2.2;
    const baseRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.48, 1.56, 0.25, 18),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.5, roughness: 0.3 })
    );
    baseRing.position.y = 0.12;
    const preview = createHeroMesh(allyKind);
    preview.scale.setScalar(1.15);
    preview.position.y = 0.35;

    const counter = createCapsuleCounterSprite(hp, allyName);
    counter.sprite.position.y = 4.9;

    g.add(cyl, baseRing, preview, counter.sprite);
    scene.add(g);

    return {
      allyKind,
      allyName,
      x,
      z,
      hp,
      maxHp: hp,
      group: g,
      preview,
      cyl,
      updateCounter(v) {
        counter.draw(v);
      }
    };
  }

  window.ZombieEntities = {
    SHARED,
    buildArena,
    createHeroMesh,
    createSawbladeMesh,
    createZombieMesh,
    createTurretSlot,
    createRescueCapsule
  };
})();
