// Joaquín (with skateboard), Pana Rabit (black bunny), Ignacio (moto delivery), pizzas, ice creams, crowd & particles
(function () {
  const T = window.PizzaTextures;

  // Shared geometries & materials for silky smooth 60fps performance
  const rawPizzaGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.13, 14);
  const rawSideMat = new THREE.MeshStandardMaterial({ color: 0xf1d5a8, roughness: 0.75 });
  const rawTopMat = new THREE.MeshStandardMaterial({ map: T.rawPizzaTop, roughness: 0.65 });
  const rawPizzaMats = [rawSideMat, rawTopMat, rawSideMat];

  const bakedPizzaGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.15, 14);
  const bakedSideMat = new THREE.MeshStandardMaterial({ color: 0xd98a36, roughness: 0.6 });
  const bakedTopMat = new THREE.MeshStandardMaterial({ map: T.bakedPizzaTop, roughness: 0.45 });
  const bakedPizzaMats = [bakedSideMat, bakedTopMat, bakedSideMat];

  const cashGeo = new THREE.BoxGeometry(0.68, 0.13, 0.36);
  const cashSideMat = new THREE.MeshStandardMaterial({ color: 0x25a84e, roughness: 0.55 });
  const cashTopMat = new THREE.MeshStandardMaterial({ map: T.cash, roughness: 0.45 });
  const cashMats = [cashSideMat, cashTopMat, cashTopMat, cashSideMat, cashSideMat, cashSideMat];

  const coneGeo = new THREE.ConeGeometry(0.24, 0.42, 10);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xd98a36, roughness: 0.65 });
  const scoopPinkGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const scoopPinkMat = new THREE.MeshStandardMaterial({ color: 0xff70a6, roughness: 0.45 });
  const scoopCreamGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const scoopCreamMat = new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.45 });

  function createPizzaMesh(isBaked) {
    const m = new THREE.Mesh(isBaked ? bakedPizzaGeo : rawPizzaGeo, isBaked ? bakedPizzaMats : rawPizzaMats);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createIceCreamMesh() {
    const g = new THREE.Group();
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.rotation.x = Math.PI;
    cone.position.y = 0.08;
    cone.castShadow = true;
    g.add(cone);

    const s1 = new THREE.Mesh(scoopPinkGeo, scoopPinkMat);
    s1.position.y = 0.32;
    s1.castShadow = true;
    g.add(s1);

    const s2 = new THREE.Mesh(scoopCreamGeo, scoopCreamMat);
    s2.position.y = 0.52;
    g.add(s2);
    return g;
  }

  function createCashMesh() {
    const m = new THREE.Mesh(cashGeo, cashMats);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createPlayer(scene) {
    // Joaquín: adorable 4-year-old little boy helper (+ unlockable 3D skateboard!)
    const group = new THREE.Group();
    const bodyRig = new THREE.Group();
    group.add(bodyRig);

    const shirt = new THREE.MeshStandardMaterial({ color: 0xe8453c, roughness: 0.5 });
    const apronMat = new THREE.MeshStandardMaterial({ map: T.apronJ, roughness: 0.55 });
    const overalls = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xffd2b5, roughness: 0.6 });
    const capRed = new THREE.MeshStandardMaterial({ color: 0xd62d24, roughness: 0.48 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x4f301d, roughness: 0.78 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff9aa2, transparent: true, opacity: 0.72 });

    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 18),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    group.add(blob);

    // 3D Skateboard (hidden until PATINETA upgrade!)
    const skateboard = new THREE.Group();
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe8453c, roughness: 0.4 });
    const wheelBlack = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 1.32), deckMat);
    deck.position.y = 0.14;
    deck.castShadow = true;
    skateboard.add(deck);
    const deckStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 1.28), stripeMat);
    deckStripe.position.y = 0.142;
    skateboard.add(deckStripe);
    [[-0.28, 0.42], [0.28, 0.42], [-0.28, -0.42], [0.28, -0.42]].forEach(([wx, wz]) => {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 10), wheelBlack);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(wx, 0.09, wz);
      skateboard.add(wh);
    });
    skateboard.visible = false;
    group.add(skateboard);

    // Legs & sneakers
    const legGeo = new THREE.CylinderGeometry(0.135, 0.12, 0.34, 8);
    const leftLeg = new THREE.Mesh(legGeo, overalls);
    leftLeg.position.set(-0.17, 0.22, 0);
    leftLeg.castShadow = true;
    bodyRig.add(leftLeg);

    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.32), shoeMat);
    leftShoe.position.set(0, -0.15, 0.06);
    leftLeg.add(leftShoe);

    const rightLeg = new THREE.Mesh(legGeo, overalls);
    rightLeg.position.set(0.17, 0.22, 0);
    rightLeg.castShadow = true;
    bodyRig.add(rightLeg);

    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.32), shoeMat);
    rightShoe.position.set(0, -0.15, 0.06);
    rightLeg.add(rightShoe);

    // Torso & shorts
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.64, 12), shirt);
    torso.position.y = 0.66;
    torso.castShadow = true;
    bodyRig.add(torso);

    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.43, 0.24, 12), overalls);
    shorts.position.y = 0.44;
    bodyRig.add(shorts);

    const apronMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.46), apronMat);
    apronMesh.position.set(0, 0.62, 0.415);
    bodyRig.add(apronMesh);

    const armGeo = new THREE.CylinderGeometry(0.1, 0.095, 0.42, 8);
    const leftArm = new THREE.Mesh(armGeo, shirt);
    leftArm.position.set(-0.42, 0.72, 0.18);
    leftArm.rotation.x = 0.85;
    leftArm.castShadow = true;
    bodyRig.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, shirt);
    rightArm.position.set(0.42, 0.72, 0.18);
    rightArm.rotation.x = 0.85;
    rightArm.castShadow = true;
    bodyRig.add(rightArm);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), skin);
    head.position.y = 1.3;
    head.castShadow = true;
    bodyRig.add(head);

    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.415, 12, 10), hairMat);
    hairBack.position.set(0, 1.32, -0.06);
    bodyRig.add(hairBack);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2c211a });
    [-0.145, 0.145].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eye.position.set(ex, 1.33, 0.375);
      bodyRig.add(eye);
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 5, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(ex + 0.018, 1.355, 0.425);
      bodyRig.add(glint);
    });
    [-0.23, 0.23].forEach((cx) => {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.068, 8), blushMat);
      blush.position.set(cx, 1.22, 0.36);
      blush.rotation.y = cx > 0 ? 0.35 : -0.35;
      bodyRig.add(blush);
    });
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xb83e36 })
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, 1.2, 0.39);
    bodyRig.add(smile);

    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capRed
    );
    capDome.position.y = 1.4;
    capDome.rotation.x = -0.1;
    capDome.castShadow = true;
    bodyRig.add(capDome);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.065, 0.38), capRed);
    brim.position.set(0, 1.42, 0.42);
    brim.rotation.x = -0.04;
    bodyRig.add(brim);

    const nameTag = new THREE.Sprite(T.nameJoaquin);
    nameTag.scale.set(1.42, 0.4, 1);
    nameTag.position.set(0, 2.24, 0);
    bodyRig.add(nameTag);

    group.position.set(-7.6, 0, 3.85);
    scene.add(group);

    const foodItems = []; // { mesh, type: 'raw'|'baked'|'icecream' }
    const cashVisuals = [];

    return {
      group,
      bodyRig,
      skateboard,
      hasSkateboard: false,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      pos: group.position,
      facing: 0,
      speed: 7.4,
      maxFood: 16,
      walkPhase: 0,
      velX: 0,
      velZ: 0,
      foodItems,
      cashVisuals,
      getFoodType() {
        return foodItems.length === 0 ? null : foodItems[0].type;
      },
      setSkateboard(enabled) {
        this.hasSkateboard = !!enabled;
        skateboard.visible = !!enabled;
        bodyRig.position.y = enabled ? 0.16 : 0;
      },
      updateVisuals(dt) {
        const moving = Math.hypot(this.velX, this.velZ) > 0.25;
        if (this.hasSkateboard) {
          leftLeg.rotation.x = 0.08;
          rightLeg.rotation.x = -0.08;
          if (moving) {
            this.walkPhase += dt * 10;
            bodyRig.position.y = 0.16 + Math.sin(this.walkPhase) * 0.03;
          } else {
            bodyRig.position.y = 0.16;
          }
        } else if (moving) {
          this.walkPhase += dt * 15;
          const swing = Math.sin(this.walkPhase) * 0.6;
          leftLeg.rotation.x = swing;
          rightLeg.rotation.x = -swing;
          bodyRig.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.12;
        } else {
          leftLeg.rotation.x *= 0.8;
          rightLeg.rotation.x *= 0.8;
          bodyRig.position.y *= 0.8;
        }

        if (moving) {
          const target = Math.atan2(this.velX, this.velZ);
          let diff = target - this.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.facing += diff * Math.min(1, dt * 14);
          if (this.hasSkateboard) {
            skateboard.rotation.z = Math.max(-0.2, Math.min(0.2, -diff * 0.35));
          }
        } else {
          skateboard.rotation.z *= 0.85;
        }
        group.rotation.y = this.facing;

        const fx = Math.sin(this.facing);
        const fz = Math.cos(this.facing);

        const carryBaseX = this.pos.x + fx * 0.64;
        const carryBaseZ = this.pos.z + fz * 0.64;
        const carryBaseY = 0.78 + (this.hasSkateboard ? 0.16 : 0);

        for (let i = 0; i < foodItems.length; i++) {
          const item = foodItems[i];
          const spacing = item.type === "icecream" ? 0.42 : 0.17;
          const prevX = i === 0 ? carryBaseX : foodItems[i - 1].mesh.position.x;
          const prevZ = i === 0 ? carryBaseZ : foodItems[i - 1].mesh.position.z;
          const targetY = carryBaseY + i * spacing;
          const follow = i === 0 ? 28 : 20;
          const alpha = Math.min(1, dt * follow);
          item.mesh.position.x += (prevX - item.mesh.position.x) * alpha;
          item.mesh.position.z += (prevZ - item.mesh.position.z) * alpha;
          item.mesh.position.y += (targetY - item.mesh.position.y) * Math.min(1, dt * 26);

          item.mesh.rotation.z = Math.max(-0.35, Math.min(0.35, (item.mesh.position.x - prevX) * -1.4));
          item.mesh.rotation.x = Math.max(-0.35, Math.min(0.35, (item.mesh.position.z - prevZ) * 1.4));
        }

        const backBaseX = this.pos.x - fx * 0.56;
        const backBaseZ = this.pos.z - fz * 0.56;
        const backBaseY = 0.84 + (this.hasSkateboard ? 0.16 : 0);

        for (let i = 0; i < cashVisuals.length; i++) {
          const c = cashVisuals[i];
          const prevX = i === 0 ? backBaseX : cashVisuals[i - 1].mesh.position.x;
          const prevZ = i === 0 ? backBaseZ : cashVisuals[i - 1].mesh.position.z;
          const targetY = backBaseY + i * 0.145;
          const follow = i === 0 ? 30 : 21;
          const alpha = Math.min(1, dt * follow);
          c.mesh.position.x += (prevX - c.mesh.position.x) * alpha;
          c.mesh.position.z += (prevZ - c.mesh.position.z) * alpha;
          c.mesh.position.y += (targetY - c.mesh.position.y) * Math.min(1, dt * 28);
          c.mesh.rotation.y = this.facing;
          c.mesh.rotation.z = Math.max(-0.3, Math.min(0.3, (c.mesh.position.x - prevX) * -1.2));
        }
      }
    };
  }

  // EL PANA RABIT: Adorable Black Bunny cash collector!
  function createPanaRabit(scene) {
    const group = new THREE.Group();
    const rig = new THREE.Group();
    group.add(rig);

    const blackFur = new THREE.MeshStandardMaterial({ color: 0x1c1c24, roughness: 0.52, metalness: 0.08 });
    const tummyFur = new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.65 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xff8fab, roughness: 0.5 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.45, roughness: 0.3 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Contact shadow
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 16),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    group.add(blob);

    // Chubby round black bunny body
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), blackFur);
    body.scale.set(0.95, 1.05, 1.12);
    body.position.y = 0.42;
    body.castShadow = true;
    rig.add(body);

    // Soft grey tummy patch
    const tummy = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), tummyFur);
    tummy.scale.set(0.85, 0.95, 0.45);
    tummy.position.set(0, 0.4, 0.29);
    rig.add(tummy);

    // Fluffy round bunny tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), tummyFur);
    tail.position.set(0, 0.38, -0.4);
    rig.add(tail);

    // Little hind feet
    [-0.18, 0.18].forEach((fx) => {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), blackFur);
      foot.scale.set(0.85, 0.55, 1.45);
      foot.position.set(fx, 0.1, 0.12);
      foot.castShadow = true;
      rig.add(foot);
    });

    // Golden collar + bow-tie!
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.04, 6, 14), goldMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.68;
    rig.add(collar);

    // Cute round bunny head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), blackFur);
    head.position.set(0, 0.88, 0.08);
    head.castShadow = true;
    rig.add(head);

    // Bright expressive eyes (white outer sparkle so they pop clearly on black fur!)
    [-0.12, 0.12].forEach((ex) => {
      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), whiteMat);
      eyeWhite.position.set(ex, 0.93, 0.34);
      rig.add(eyeWhite);
      const pupil = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 6, 6),
        new THREE.MeshBasicMaterial({ color: 0x111827 })
      );
      pupil.position.set(ex, 0.93, 0.375);
      rig.add(pupil);
      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 5, 5), whiteMat);
      glint.position.set(ex + 0.016, 0.955, 0.408);
      rig.add(glint);
    });

    // Pink bunny nose
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), pinkMat);
    nose.position.set(0, 0.86, 0.39);
    rig.add(nose);

    // Tall expressive black bunny ears with pink inner stripe!
    const ears = [];
    [-0.13, 0.13].forEach((ex, idx) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(ex, 1.12, 0.04);
      earPivot.rotation.z = idx === 0 ? 0.14 : -0.14;
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.56, 10), blackFur);
      outer.scale.set(1, 1, 0.55);
      outer.position.y = 0.28;
      outer.castShadow = true;
      earPivot.add(outer);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), blackFur);
      tip.scale.set(1, 1.1, 0.55);
      tip.position.y = 0.56;
      earPivot.add(tip);
      const inner = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.42), pinkMat);
      inner.position.set(0, 0.28, 0.055);
      earPivot.add(inner);
      rig.add(earPivot);
      ears.push(earPivot);
    });

    // Floating crisp name badge "PANA RABIT"
    const nameTag = new THREE.Sprite(T.namePanaRabit);
    nameTag.scale.set(1.58, 0.44, 1);
    nameTag.position.set(0, 1.98, 0);
    rig.add(nameTag);

    group.position.set(-1.6, 0, 0.5);
    group.visible = false;
    scene.add(group);

    return {
      group,
      rig,
      ears,
      pos: group.position,
      unlocked: false,
      facing: 0,
      hopPhase: 0
    };
  }

  // IGNACIO on his Delivery Motorcycle!
  function createIgnacioMoto(scene) {
    const group = new THREE.Group();

    const motoRed = new THREE.MeshStandardMaterial({ color: 0xe8453c, roughness: 0.35, metalness: 0.2 });
    const motoBlue = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.25 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xffcfb0, roughness: 0.6 });
    const boxGold = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });

    // Wheels
    [0.82, -0.82].forEach((wz) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14), darkMat);
      tire.rotation.z = Math.PI / 2;
      tire.position.set(0, 0.42, wz);
      tire.castShadow = true;
      group.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 10), chrome);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.42, wz);
      group.add(rim);
    });

    // Scooter chassis & front fairing
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.45, 1.55), motoRed);
    chassis.position.set(0, 0.62, 0);
    chassis.castShadow = true;
    group.add(chassis);

    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.32), motoRed);
    frontShield.position.set(0, 1.0, 0.62);
    frontShield.rotation.x = -0.22;
    frontShield.castShadow = true;
    group.add(frontShield);

    // Headlight
    const headlight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 1.18, 0.78);
    group.add(headlight);

    // Handlebars
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.95, 8), chrome);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 1.32, 0.52);
    group.add(bar);

    // Thermal Delivery Box on rear rack
    const thermalBox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.82, 0.88), boxGold);
    thermalBox.position.set(0, 1.24, -0.68);
    thermalBox.castShadow = true;
    group.add(thermalBox);

    // Rider: IGNACIO!
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.78, 10), motoBlue);
    torso.position.set(0, 1.22, 0.05);
    torso.rotation.x = 0.18;
    torso.castShadow = true;
    group.add(torso);

    [-0.22, 0.22].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.56, 8), darkMat);
      leg.position.set(lx, 0.78, 0.24);
      leg.rotation.x = -0.45;
      group.add(leg);
    });

    [-0.34, 0.34].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.52, 8), motoBlue);
      arm.position.set(ax, 1.26, 0.28);
      arm.rotation.x = 1.05;
      group.add(arm);
    });

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), skin);
    head.position.set(0, 1.78, 0.12);
    group.add(head);

    // Sporty open-face helmet
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.355, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
      motoRed
    );
    helmet.position.set(0, 1.82, 0.1);
    helmet.rotation.x = -0.25;
    helmet.castShadow = true;
    group.add(helmet);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    [-0.11, 0.11].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), eyeMat);
      eye.position.set(ex, 1.8, 0.41);
      group.add(eye);
    });

    // Name tag "IGNACIO"
    const nameTag = new THREE.Sprite(T.nameIgnacio);
    nameTag.scale.set(1.56, 0.44, 1);
    nameTag.position.set(0, 2.55, 0);
    group.add(nameTag);

    // Order progress badge ("📦 0/5")
    const orderCanvas = T.createOrderCounterCanvas(0, 5);
    const orderTex = new THREE.CanvasTexture(orderCanvas);
    orderTex.encoding = THREE.sRGBEncoding;
    const orderSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: orderTex, transparent: true, depthTest: false })
    );
    orderSprite.scale.set(1.45, 0.72, 1);
    orderSprite.position.set(0, 3.22, 0);
    orderSprite.visible = false;
    group.add(orderSprite);

    group.position.set(12.6, 0, -13.0);
    group.visible = false;
    scene.add(group);

    return {
      group,
      thermalBox,
      orderSprite,
      orderCanvas,
      orderTex,
      state: "hidden", // 'hidden' | 'arriving' | 'waiting' | 'departing' | 'cooldown'
      timer: 0,
      orderCount: 0,
      orderTarget: 5,
      setOrderUI(curr, total) {
        const fresh = T.createOrderCounterCanvas(curr, total);
        const ctx = this.orderCanvas.getContext("2d");
        ctx.clearRect(0, 0, 192, 96);
        ctx.drawImage(fresh, 0, 0);
        this.orderTex.needsUpdate = true;
      }
    };
  }

  // Hungry crowd pressing excitedly behind the wooden fence
  const CROWD_COLORS = [
    0x149e92, 0x2563eb, 0xe8453c, 0xeab308, 0x7c3aed, 0x059669, 0xdb2777, 0x0284c7
  ];

  function createCustomer(scene, isVip, wantType) {
    const g = new THREE.Group();
    const bodyColor = isVip
      ? 0xffc82c
      : CROWD_COLORS[Math.floor(Math.random() * CROWD_COLORS.length)];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: bodyColor,
      roughness: isVip ? 0.3 : 0.65,
      metalness: isVip ? 0.45 : 0
    });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcfb0, roughness: 0.65 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.38, 0.9, 10), bodyMat);
    body.position.y = 0.52;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 10, 8), skinMat);
    head.position.y = 1.18;
    head.castShadow = true;
    g.add(head);

    if (isVip) {
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.35, 5),
        new THREE.MeshStandardMaterial({ color: 0xffe04a, metalness: 0.6, roughness: 0.25 })
      );
      crown.position.y = 1.58;
      g.add(crown);
    } else if (Math.random() > 0.35) {
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.315, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({
          color: [0x4a3525, 0x2c211a, 0xd4a34a, 0x8b4513][Math.floor(Math.random() * 4)],
          roughness: 0.8
        })
      );
      hair.position.y = 1.24;
      g.add(hair);
    }

    const armGeo = new THREE.CylinderGeometry(0.085, 0.08, 0.42, 6);
    const armL = new THREE.Mesh(armGeo, bodyMat);
    armL.position.set(-0.4, 0.82, 0.08);
    armL.rotation.z = 0.25;
    g.add(armL);
    const armR = new THREE.Mesh(armGeo, bodyMat);
    armR.position.set(0.4, 0.82, 0.08);
    armR.rotation.z = -0.25;
    g.add(armR);

    const wType = wantType || "pizza";
    const baseSpriteMat = isVip ? T.bubbleVip : wType === "icecream" ? T.bubbleIceCream : T.bubblePizza;
    const bubble = new THREE.Sprite(baseSpriteMat.clone());
    bubble.scale.set(isVip ? 1.22 : 0.96, isVip ? 1.22 : 0.96, 1);
    bubble.position.set(0, 2.15, 0);
    bubble.visible = false;
    g.add(bubble);

    scene.add(g);

    return {
      group: g,
      armL,
      armR,
      bubble,
      isVip: !!isVip,
      wantType: wType,
      setWantType(newType) {
        if (this.isVip) return;
        this.wantType = newType;
        const src = newType === "icecream" ? T.bubbleIceCream : T.bubblePizza;
        this.bubble.material.map = src.map;
        this.bubble.material.needsUpdate = true;
      },
      x: (Math.random() - 0.5) * 24,
      z: 11 + Math.random() * 4.5,
      targetX: 0,
      targetZ: 6.4,
      bobPhase: Math.random() * Math.PI * 2,
      state: "hungry",
      leaveTimer: 0,
      reserved: false
    };
  }

  function createParticles(scene) {
    const list = [];
    const puffGeo = new THREE.SphereGeometry(0.24, 6, 6);
    const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 });
    const sparkGeo = new THREE.OctahedronGeometry(0.16, 0);

    function spawnSteam(pos) {
      const m = new THREE.Mesh(puffGeo, puffMat.clone());
      m.position.set(pos.x + (Math.random() - 0.5) * 0.25, pos.y, pos.z + (Math.random() - 0.5) * 0.25);
      m.scale.setScalar(0.55 + Math.random() * 0.35);
      scene.add(m);
      list.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 0.4,
        vy: 1.4 + Math.random() * 0.8,
        vz: (Math.random() - 0.5) * 0.3,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.4,
        kind: "steam"
      });
    }

    function spawnBurst(pos, color, count) {
      const n = count || 7;
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color: color || 0xffe066, transparent: true, opacity: 1 })
        );
        m.position.copy(pos);
        scene.add(m);
        const a = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 3.5;
        list.push({
          mesh: m,
          vx: Math.cos(a) * spd,
          vy: 3.4 + Math.random() * 3.2,
          vz: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.3,
          kind: "spark"
        });
      }
    }

    function spawnConfetti(pos, count) {
      const cols = [0xe8453c, 0xffbe2e, 0x2ecc5e, 0x3b82f6, 0xf472b6, 0xffffff];
      const n = count || 36;
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.08, 0.14),
          new THREE.MeshBasicMaterial({ color: cols[i % cols.length] })
        );
        m.position.copy(pos);
        scene.add(m);
        const a = Math.random() * Math.PI * 2;
        const spd = 3 + Math.random() * 6;
        list.push({
          mesh: m,
          vx: Math.cos(a) * spd,
          vy: 6 + Math.random() * 6,
          vz: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.4 + Math.random() * 0.7,
          kind: "confetti"
        });
      }
    }

    function update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life += dt;
        const t = p.life / p.maxLife;
        if (t >= 1) {
          scene.remove(p.mesh);
          if (p.mesh.material && p.mesh.material !== puffMat) p.mesh.material.dispose();
          list.splice(i, 1);
          continue;
        }
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        if (p.kind === "steam") {
          p.mesh.scale.addScalar(dt * 0.85);
          p.mesh.material.opacity = (1 - t) * 0.65;
        } else if (p.kind === "spark") {
          p.vy -= 10 * dt;
          p.mesh.rotation.x += dt * 7;
          p.mesh.rotation.y += dt * 5;
          p.mesh.scale.setScalar(1 - t * 0.8);
          p.mesh.material.opacity = 1 - t;
        } else if (p.kind === "confetti") {
          p.vy -= 11 * dt;
          p.mesh.rotation.x += dt * 8;
          p.mesh.rotation.z += dt * 6;
        }
      }
    }

    return { spawnSteam, spawnBurst, spawnConfetti, update };
  }

  window.PizzaEntities = {
    createPizzaMesh,
    createIceCreamMesh,
    createCashMesh,
    createPlayer,
    createPanaRabit,
    createIgnacioMoto,
    createCustomer,
    createParticles
  };
})();
