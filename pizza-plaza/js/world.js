// Builds the expanded Pizza Plaza 3D world: Francisca, Daniela, Heladería, Mesas VIP, Moto Delivery & 4 Sucursales!
(function () {
  const T = window.PizzaTextures;

  function shadow(mesh, cast, receive) {
    mesh.castShadow = cast !== false;
    mesh.receiveShadow = receive !== false;
    return mesh;
  }

  function makeRoundedBox(w, h, d, mat) {
    const g = new THREE.BoxGeometry(w, h, d);
    return shadow(new THREE.Mesh(g, mat));
  }

  function makeFenceSegment(x1, z1, x2, z2, matPost, matRail, height) {
    const group = new THREE.Group();
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const count = Math.max(2, Math.round(len / 0.88) + 1);
    const postGeo = new THREE.CylinderGeometry(0.18, 0.21, height, 8);
    const capGeo = new THREE.SphereGeometry(0.18, 8, 6);
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const px = x1 + dx * t;
      const pz = z1 + dz * t;
      const post = shadow(new THREE.Mesh(postGeo, matPost));
      post.position.set(px, height * 0.5, pz);
      group.add(post);
      const cap = shadow(new THREE.Mesh(capGeo, matPost));
      cap.position.set(px, height, pz);
      group.add(cap);
    }

    const railGeo = new THREE.BoxGeometry(0.14, 0.16, len);
    [height * 0.34, height * 0.72].forEach((ry) => {
      const rail = shadow(new THREE.Mesh(railGeo, matRail));
      rail.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      rail.rotation.y = angle;
      group.add(rail);
    });

    return group;
  }

  function makeTree(x, z, scale) {
    const g = new THREE.Group();
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });
    const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.5, 8), trunkMat));
    trunk.position.y = 0.75;
    g.add(trunk);

    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x4db848, roughness: 0.75 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x62cf55, roughness: 0.75 });

    const b1 = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), leafMat1));
    b1.position.set(0, 2.0, 0);
    g.add(b1);

    const b2 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), leafMat2));
    b2.position.set(0.55, 2.55, 0.35);
    g.add(b2);

    const b3 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), leafMat2));
    b3.position.set(-0.5, 2.4, -0.35);
    g.add(b3);

    // Optional snow cap on top of tree (visible in Snow branch!)
    const snowCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.84, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 })
    );
    snowCap.position.set(0.1, 2.65, 0.05);
    snowCap.visible = false;
    g.add(snowCap);

    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    g.userData = { leafMat1, leafMat2, snowCap };
    return g;
  }

  function makeUmbrellaTable(x, z, color) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0xc2894f, roughness: 0.8 });
    const top = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.14, 12), wood));
    top.position.y = 0.85;
    g.add(top);

    const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.85, 8), wood));
    leg.position.y = 0.425;
    g.add(leg);

    const pole = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 2.45, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6e6e6, metalness: 0.3, roughness: 0.5 })
      )
    );
    pole.position.y = 1.85;
    g.add(pole);

    const canopy = shadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(1.62, 0.62, 8),
        new THREE.MeshStandardMaterial({ color: color || 0xe8453c, roughness: 0.6 })
      )
    );
    canopy.position.y = 2.92;
    g.add(canopy);

    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const stool = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.48, 8), wood));
      stool.position.set(Math.cos(a) * 1.18, 0.24, Math.sin(a) * 1.18);
      g.add(stool);
    }

    g.position.set(x, 0, z);
    return g;
  }

  function makeFoodTruck(x, z) {
    const g = new THREE.Group();
    const cream = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.5 });
    const red = new THREE.MeshStandardMaterial({ color: 0xe8453c, roughness: 0.45 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.6 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x99dcff, roughness: 0.2, metalness: 0.1 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.9 });
    const awningMat = new THREE.MeshStandardMaterial({ map: T.awning, roughness: 0.55 });

    const lower = makeRoundedBox(6.6, 1.4, 3.2, red);
    lower.position.y = 1.15;
    g.add(lower);

    const upper = makeRoundedBox(6.4, 2.0, 3.1, cream);
    upper.position.y = 2.8;
    g.add(upper);

    const cab = makeRoundedBox(1.5, 1.2, 2.5, glass);
    cab.position.set(-2.55, 2.6, 0);
    g.add(cab);

    const windowFrame = makeRoundedBox(3.2, 1.25, 0.18, dark);
    windowFrame.position.set(0.55, 2.45, 1.56);
    g.add(windowFrame);

    const awning = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.3), awningMat));
    awning.position.set(0.55, 3.25, 2.1);
    awning.rotation.x = 0.4;
    g.add(awning);

    const signBack = makeRoundedBox(4.4, 1.15, 0.26, red);
    signBack.position.set(0.3, 4.45, 0.9);
    g.add(signBack);

    const signFaceMat = new THREE.MeshBasicMaterial({ map: T.signPlaza });
    const signFace = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.0), signFaceMat);
    signFace.position.set(0.3, 4.45, 1.05);
    g.add(signFace);

    const roofTrim = makeRoundedBox(6.6, 0.22, 3.3, red);
    roofTrim.position.y = 3.85;
    g.add(roofTrim);

    [[-2.1, 1.55], [2.0, 1.55], [-2.1, -1.55], [2.0, -1.55]].forEach(([wx, wz]) => {
      const wheel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.4, 14), wheelMat));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.62, wz);
      g.add(wheel);
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.44, 10),
        new THREE.MeshStandardMaterial({ color: 0xe6e8eb, metalness: 0.4 })
      );
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.62, wz);
      g.add(hub);
    });

    g.position.set(x, 0, z);
    g.userData = { signFaceMat, lowerMat: red };
    return g;
  }

  function makeChef(x, z, ovenId) {
    // Oven #1 = FRANCISCA (delantal F roja), Oven #2 = DANIELA (delantal D violeta)
    const isFrancisca = ovenId === 1;
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xffd1b3, roughness: 0.6 });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const accent = new THREE.MeshStandardMaterial({
      color: isFrancisca ? 0xe8453c : 0x9333ea,
      roughness: 0.5
    });
    const pants = new THREE.MeshStandardMaterial({ color: 0x364152, roughness: 0.7 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const hairColor = isFrancisca ? 0x4f2c1b : 0x261710;
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff9aa2, transparent: true, opacity: 0.75 });
    const apronMat = new THREE.MeshStandardMaterial({
      map: isFrancisca ? T.apronF : T.apronD,
      roughness: 0.55
    });

    const legGeo = new THREE.CylinderGeometry(0.13, 0.115, 0.52, 8);
    [-0.16, 0.16].forEach((lx) => {
      const leg = shadow(new THREE.Mesh(legGeo, pants));
      leg.position.set(lx, 0.28, 0);
      g.add(leg);
      const shoe = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.34), shoeMat));
      shoe.position.set(lx, 0.06, 0.06);
      g.add(shoe);
    });

    const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.98, 12), white));
    torso.position.y = 0.92;
    g.add(torso);

    // Big initial apron ("F" for Francisca, "D" for Daniela)
    const apronFront = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.68), apronMat);
    apronFront.position.set(0, 0.86, 0.415);
    g.add(apronFront);

    const leftArm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.48, 8), white));
    leftArm.position.set(-0.42, 1.06, 0.08);
    leftArm.rotation.z = 0.28;
    leftArm.rotation.x = 0.35;
    g.add(leftArm);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.065, 8, 16), accent);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.4;
    g.add(scarf);

    const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), skin));
    head.position.y = 1.72;
    g.add(head);

    const hairTop = shadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.365, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      )
    );
    hairTop.position.y = 1.76;
    g.add(hairTop);

    [-0.24, 0.24].forEach((bx) => {
      const bang = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), hairMat);
      bang.scale.set(0.85, isFrancisca ? 1.35 : 1.65, 0.8);
      bang.position.set(bx, isFrancisca ? 1.76 : 1.68, 0.2);
      g.add(bang);
    });

    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 12), accent);
    tie.position.set(0, 1.74, -0.36);
    g.add(tie);
    const pony = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.58, 8), hairMat));
    pony.position.set(0, 1.48, -0.46);
    pony.rotation.x = 0.42;
    g.add(pony);
    const ponyTip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), hairMat);
    ponyTip.position.set(0, 1.24, -0.58);
    g.add(ponyTip);

    const darkMat = new THREE.MeshBasicMaterial({ color: 0x2c211a });
    [-0.12, 0.12].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), darkMat);
      eye.position.set(ex, 1.76, 0.31);
      g.add(eye);
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 5, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(ex + 0.015, 1.78, 0.355);
      g.add(glint);
    });
    [-0.2, 0.2].forEach((cx) => {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.06, 8), blushMat);
      blush.position.set(cx, 1.66, 0.305);
      blush.rotation.y = cx > 0 ? 0.38 : -0.38;
      g.add(blush);
    });
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xb83e36 })
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, 1.64, 0.335);
    g.add(smile);

    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 2.02, -0.02);
    hatGroup.rotation.x = -0.14;
    const hatBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.24, 12), white));
    hatBase.position.y = 0.08;
    hatGroup.add(hatBase);
    const hatPuff1 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), white));
    hatPuff1.position.set(0, 0.34, 0);
    hatGroup.add(hatPuff1);
    const hatPuff2 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), white));
    hatPuff2.position.set(0.17, 0.28, 0);
    hatGroup.add(hatPuff2);
    const hatPuff3 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), white));
    hatPuff3.position.set(-0.17, 0.28, 0);
    hatGroup.add(hatPuff3);
    g.add(hatGroup);

    const armGroup = new THREE.Group();
    armGroup.position.set(0.4, 1.24, 0.1);
    const arm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.5, 8), white));
    arm.rotation.x = Math.PI * 0.42;
    arm.position.set(0, -0.05, 0.24);
    armGroup.add(arm);

    const handle = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 1.18, 6),
        new THREE.MeshStandardMaterial({ color: 0xc2894f })
      )
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.set(0, -0.1, 0.7);
    armGroup.add(handle);

    const paddle = shadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.05, 0.6),
        new THREE.MeshStandardMaterial({ color: 0xd9a162 })
      )
    );
    paddle.position.set(0, -0.1, 1.28);
    armGroup.add(paddle);
    g.add(armGroup);

    // Floating crisp name badge ("FRANCISCA" / "DANIELA")
    const nameTag = new THREE.Sprite(isFrancisca ? T.nameFrancisca : T.nameDaniela);
    nameTag.scale.set(1.72, 0.48, 1);
    nameTag.position.set(0, 2.85, 0);
    g.add(nameTag);

    const bubble = new THREE.Sprite(T.bubbleRaw);
    bubble.scale.set(1.22, 1.22, 1);
    bubble.position.set(0, 3.65, 0);
    bubble.visible = false;
    g.add(bubble);

    g.position.set(x, 0, z);
    g.userData = { armGroup, bubble, nameTag, baseY: 0 };
    return g;
  }

  function makeOvenStation(id, x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const brickMat = new THREE.MeshStandardMaterial({ map: T.brick, roughness: 0.85 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x5c5552, roughness: 0.8 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffbe2e, metalness: 0.55, roughness: 0.3 });

    const base = makeRoundedBox(2.4, 0.9, 2.25, stoneMat);
    base.position.y = 0.45;
    group.add(base);

    const dome = shadow(
      new THREE.Mesh(new THREE.SphereGeometry(1.14, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), brickMat)
    );
    dome.position.y = 0.9;
    group.add(dome);

    const turboRing = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.1, 8, 24), goldMat);
    turboRing.rotation.x = Math.PI / 2;
    turboRing.position.y = 0.95;
    turboRing.visible = false;
    group.add(turboRing);

    const chimney = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 1.35, 10), brickMat));
    chimney.position.set(-0.55, 2.18, -0.45);
    group.add(chimney);
    const chimCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 10), stoneMat));
    chimCap.position.set(-0.55, 2.86, -0.45);
    group.add(chimCap);

    const archOuter = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.45, 14), brickMat));
    archOuter.rotation.x = Math.PI / 2;
    archOuter.position.set(0, 1.05, 0.96);
    group.add(archOuter);

    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff7b1c });
    const fireGlow = new THREE.Mesh(new THREE.CircleGeometry(0.42, 14), fireMat);
    fireGlow.position.set(0, 1.05, 1.195);
    group.add(fireGlow);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.46, 8), flameMat);
    flame.position.set(0, 0.98, 1.17);
    group.add(flame);

    const fireLight = new THREE.PointLight(0xff8c2e, 1.1, 6.5);
    fireLight.position.set(0, 1.2, 1.55);
    group.add(fireLight);

    const progGroup = new THREE.Group();
    progGroup.position.set(-0.15, 3.22, 0.85);
    const progBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.65, 0.27),
      new THREE.MeshBasicMaterial({ color: 0x2c211a, side: THREE.DoubleSide })
    );
    progGroup.add(progBg);
    const progFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.17),
      new THREE.MeshBasicMaterial({ color: 0xffc833, side: THREE.DoubleSide })
    );
    progFill.position.z = 0.01;
    progGroup.add(progFill);
    progGroup.rotation.x = -0.65;
    progGroup.visible = false;
    group.add(progGroup);

    const inputPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.3), padMat), false, true);
    inputPad.position.set(-2.05, 0.07, 0);
    group.add(inputPad);
    const inputTrim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.42), trimMat);
    inputTrim.position.set(-2.05, 0.04, 0);
    group.add(inputTrim);

    const outputPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.48), padMat), false, true);
    outputPad.position.set(0, 0.07, 2.35);
    group.add(outputPad);
    const outputTrim = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 1.6), trimMat);
    outputTrim.position.set(0, 0.04, 2.35);
    group.add(outputTrim);

    const chef = makeChef(1.5, 0.35, id);
    chef.rotation.y = -0.35;
    group.add(chef);

    return {
      id,
      group,
      x,
      z,
      inputPos: new THREE.Vector3(x - 2.05, 0.15, z),
      outputPos: new THREE.Vector3(x, 0.15, z + 2.35),
      ovenCenter: new THREE.Vector3(x, 1.25, z + 0.3),
      chimneyPos: new THREE.Vector3(x - 0.55, 2.95, z - 0.45),
      chef,
      flame,
      fireLight,
      fireMat,
      turboRing,
      progGroup,
      progFill,
      rawStack: [],
      bakedStack: [],
      cookTimer: 0,
      isCooking: false,
      unlocked: id === 1,
      hasOutBelt: false,
      outBeltTimer: 0
    };
  }

  // Second Business in the Plaza: HELADERÍA 3D!
  function makeIceCreamStation(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const pink = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.45 });
    const sky = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 });
    const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.55, roughness: 0.3 });
    const awningMat = new THREE.MeshStandardMaterial({ map: T.awningIce, roughness: 0.5 });
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6 });

    // Kiosk counter base
    const base = makeRoundedBox(2.5, 1.15, 2.1, pink);
    base.position.y = 0.575;
    group.add(base);

    // Upper booth
    const booth = makeRoundedBox(2.35, 1.25, 1.85, sky);
    booth.position.y = 1.75;
    group.add(booth);

    // Soft-serve dispenser machine inside front window
    const machine = makeRoundedBox(0.95, 0.85, 0.5, chrome);
    machine.position.set(0, 1.55, 0.82);
    group.add(machine);

    // Striped canopy roof + sign
    const canopy = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.22, 2.35), awningMat));
    canopy.position.set(0, 2.48, 0.15);
    group.add(canopy);

    const signBack = makeRoundedBox(2.5, 0.64, 0.18, pink);
    signBack.position.set(0, 2.9, 0.9);
    group.add(signBack);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.36, 0.54),
      new THREE.MeshBasicMaterial({ map: T.signHelado })
    );
    signFace.position.set(0, 2.9, 1.0);
    group.add(signFace);

    // Giant rotating 3D Ice Cream Cone prop on roof!
    const roofProp = new THREE.Group();
    roofProp.position.set(0, 3.35, -0.1);
    const cone = shadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.95, 12),
        new THREE.MeshStandardMaterial({ color: 0xd98a36, roughness: 0.65 })
      )
    );
    cone.rotation.x = Math.PI;
    cone.position.y = 0.22;
    roofProp.add(cone);
    const scoop1 = shadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.44, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xff70a6, roughness: 0.45 })
      )
    );
    scoop1.position.y = 0.82;
    roofProp.add(scoop1);
    const scoop2 = shadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xfff8ed, roughness: 0.45 })
      )
    );
    scoop2.position.y = 1.28;
    roofProp.add(scoop2);
    const cherry = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xe8453c, roughness: 0.3 })
    );
    cherry.position.y = 1.62;
    roofProp.add(cherry);
    group.add(roofProp);

    // Output tray pad
    const outputPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.48), padMat), false, true);
    outputPad.position.set(0, 0.07, 2.35);
    group.add(outputPad);
    const outputTrim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.08, 1.62), trimMat);
    outputTrim.position.set(0, 0.04, 2.35);
    group.add(outputTrim);

    group.visible = false;

    return {
      group,
      x,
      z,
      roofProp,
      machineCenter: new THREE.Vector3(x, 1.45, z + 0.9),
      outputPos: new THREE.Vector3(x, 0.15, z + 2.35),
      stack: [],
      prodTimer: 0,
      unlocked: false,
      hasOutBelt: false,
      outBeltTimer: 0
    };
  }

  // Terraza de Mesas VIP inside the left-front plaza!
  function makeVipPatio() {
    const group = new THREE.Group();
    const deck = shadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(4.9, 0.08, 3.6),
        new THREE.MeshStandardMaterial({ color: 0xa47148, roughness: 0.85 })
      ),
      false,
      true
    );
    deck.position.set(-11.4, 0.04, 3.0);
    group.add(deck);

    const t1 = makeUmbrellaTable(-12.6, 3.1, 0x0ea5e9);
    t1.scale.setScalar(0.82);
    group.add(t1);

    const t2 = makeUmbrellaTable(-10.1, 3.1, 0xf59e0b);
    t2.scale.setScalar(0.82);
    group.add(t2);

    group.visible = false;
    return {
      group,
      unlocked: false,
      seatPositions: [
        new THREE.Vector3(-12.6, 0, 3.1),
        new THREE.Vector3(-10.1, 0, 3.1)
      ],
      tipPos: new THREE.Vector3(-11.3, 0.2, 1.5),
      tipTimer: 3.5
    };
  }

  // Moto Delivery Station on the far-right lane for IGNACIO!
  function makeDeliveryStation() {
    const group = new THREE.Group();
    // Asphalt lane
    const lane = shadow(
      new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.06, 17.5),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
      ),
      false,
      true
    );
    lane.position.set(12.6, 0.03, -4.8);
    group.add(lane);

    // Yellow dashed parking box lines
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (let i = 0; i < 5; i++) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.1), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(12.6, 0.07, -8.8 + i * 2.4);
      group.add(dash);
    }

    // Loading counter pad where Joaquín / Cinta Moto drops boxes for Ignacio
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
    const loadPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.42), padMat), false, true);
    loadPad.position.set(10.8, 0.07, -0.8);
    group.add(loadPad);
    const loadTrim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.56), trimMat);
    loadTrim.position.set(10.8, 0.04, -0.8);
    group.add(loadTrim);

    // Archway sign over delivery gate at back fence (x: 12.6, z: -7.8)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    [-1.4, 1.4].forEach((ox) => {
      const p = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 3.5, 8), postMat));
      p.position.set(12.6 + ox, 1.75, -7.8);
      group.add(p);
    });
    const signBack = makeRoundedBox(3.2, 0.78, 0.22, new THREE.MeshStandardMaterial({ color: 0xf59e0b }));
    signBack.position.set(12.6, 3.55, -7.8);
    group.add(signBack);
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 0.64),
      new THREE.MeshBasicMaterial({ map: T.signDelivery })
    );
    signFace.position.set(12.6, 3.55, -7.67);
    group.add(signFace);

    group.visible = false;
    return {
      group,
      unlocked: false,
      hasBelt: false,
      beltTimer: 0,
      loadPos: new THREE.Vector3(10.8, 0.15, -0.8),
      parkPos: new THREE.Vector3(12.6, 0, -0.8)
    };
  }

  function makeConveyorSegment(points, width) {
    const g = new THREE.Group();
    const beltTextures = [];
    const railMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.4, metalness: 0.25 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const w = width || 1.22;

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const angle = Math.atan2(dx, dz);
      const mx = (a.x + b.x) / 2;
      const mz = (a.z + b.z) / 2;
      const my = (a.y + b.y) / 2;

      const tex = T.conveyor.clone();
      tex.needsUpdate = true;
      tex.repeat.set(1, Math.max(1, len * 0.75));
      beltTextures.push(tex);

      const beltMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
      const belt = shadow(new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, len + 0.2), beltMat));
      belt.position.set(mx, my, mz);
      belt.rotation.y = angle;
      g.add(belt);

      const railGeo = new THREE.BoxGeometry(0.14, 0.36, len + 0.26);
      [-w / 2 - 0.05, w / 2 + 0.05].forEach((offset) => {
        const rail = shadow(new THREE.Mesh(railGeo, railMat));
        rail.position.set(mx + Math.cos(angle) * offset, my + 0.08, mz - Math.sin(angle) * offset);
        rail.rotation.y = angle;
        g.add(rail);
      });

      const legCount = Math.max(2, Math.floor(len / 2.4) + 1);
      for (let l = 0; l < legCount; l++) {
        const t = legCount === 1 ? 0.5 : l / (legCount - 1);
        const lx = a.x + dx * t;
        const lz = a.z + dz * t;
        const ly = a.y + (b.y - a.y) * t;
        if (ly > 0.2) {
          const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, ly, 6), legMat));
          leg.position.set(lx, ly / 2, lz);
          g.add(leg);
        }
      }
    }

    return { group: g, beltTextures, points };
  }

  function makeUpgradePad(config) {
    const canvas = T.createPadCanvas(config.title, config.cost, 0, false, !!config.goldTheme);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;

    const g = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.18, 2.18),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.05;
    g.add(plate);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.32, 1.5, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);

    g.position.set(config.x, 0, config.z);

    return Object.assign({}, config, {
      baseCost: config.cost,
      remaining: config.cost,
      completed: false,
      visible: config.startVisible !== false,
      group: g,
      plate,
      ring,
      canvas,
      tex,
      lastAfford: null,
      lastRemInt: -1,
      lastTitle: config.title,
      redraw(affordable) {
        const remInt = Math.ceil(this.remaining);
        if (this.lastAfford === affordable && this.lastRemInt === remInt && this.lastTitle === this.title) return;
        this.lastAfford = affordable;
        this.lastRemInt = remInt;
        this.lastTitle = this.title;
        const progress = 1 - this.remaining / Math.max(1, this.cost);
        const fresh = T.createPadCanvas(this.title, this.remaining, progress, affordable, !!this.goldTheme);
        const ctx = this.canvas.getContext("2d");
        ctx.clearRect(0, 0, 256, 256);
        ctx.drawImage(fresh, 0, 0);
        this.tex.needsUpdate = true;
      }
    });
  }

  function buildWorld(scene) {
    // 1. World outer ground (Grass / Beach Sand / Snow / Night Park)
    const groundMat = new THREE.MeshStandardMaterial({ map: T.grass, roughness: 0.95 });
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(130, 130), groundMat);
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.06;
    grass.receiveShadow = true;
    scene.add(grass);

    // Animated Ocean strip at the far north (visible in Beach branch!)
    const ocean = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 28),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.25, metalness: 0.1 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.set(0, -0.03, -27);
    ocean.visible = false;
    scene.add(ocean);

    // 2. Expanded Plaza Floor (29.4 wide x 15.6 deep)
    const plazaFloorMat = new THREE.MeshStandardMaterial({ map: T.plazaTile, roughness: 0.85 });
    const plazaFloor = new THREE.Mesh(new THREE.BoxGeometry(29.6, 0.14, 15.6), plazaFloorMat);
    plazaFloor.position.set(0, -0.04, -1.6);
    plazaFloor.receiveShadow = true;
    scene.add(plazaFloor);

    // Outer crowd patio floor
    const crowdFloorMat = new THREE.MeshStandardMaterial({ color: 0xb9aa96, roughness: 0.95 });
    const crowdFloor = new THREE.Mesh(new THREE.BoxGeometry(36, 0.12, 12), crowdFloorMat);
    crowdFloor.position.set(0, -0.05, 11.4);
    crowdFloor.receiveShadow = true;
    scene.add(crowdFloor);

    // 3. Wooden perimeter fence (-14.6 .. +14.6) with right-back opening for Ignacio's Moto!
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8f5626, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xa86b35, roughness: 0.8 });

    scene.add(makeFenceSegment(-14.6, 5.4, 14.6, 5.4, postMat, railMat, 1.05));
    scene.add(makeFenceSegment(-14.6, -7.8, -14.6, 5.4, postMat, railMat, 1.35));
    scene.add(makeFenceSegment(14.6, -7.8, 14.6, 5.4, postMat, railMat, 1.35));
    // Back fence leaves a clean gate gap at x: 11.1 .. 14.1 for Ignacio's Moto lane!
    scene.add(makeFenceSegment(-14.6, -7.8, 11.0, -7.8, postMat, railMat, 1.35));

    const counter = makeRoundedBox(
      27.4,
      0.16,
      0.66,
      new THREE.MeshStandardMaterial({ color: 0xe6c397, roughness: 0.7 })
    );
    counter.position.set(0, 1.08, 5.4);
    scene.add(counter);

    // 4. Food truck behind the dough zone
    const foodTruck = makeFoodTruck(-11.4, -10.8);
    scene.add(foodTruck);

    // 5. Raw Pizza Supply Bin (Left-Back Zone, leaving Left-Front free for Mesas VIP!)
    const binGroup = new THREE.Group();
    const binFloor = makeRoundedBox(
      4.5,
      0.24,
      5.1,
      new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.8 })
    );
    binFloor.position.set(-11.5, 0.12, -1.9);
    binGroup.add(binFloor);

    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6a145, roughness: 0.65 });
    const tFront = makeRoundedBox(4.7, 0.36, 0.24, trimMat);
    tFront.position.set(-11.5, 0.22, 0.68);
    binGroup.add(tFront);
    const tBack = makeRoundedBox(4.7, 0.36, 0.24, trimMat);
    tBack.position.set(-11.5, 0.22, -4.48);
    binGroup.add(tBack);
    const tRight = makeRoundedBox(0.24, 0.36, 5.2, trimMat);
    tRight.position.set(-9.25, 0.22, -1.9);
    binGroup.add(tRight);
    const tLeft = makeRoundedBox(0.24, 0.36, 5.2, trimMat);
    tLeft.position.set(-13.75, 0.22, -1.9);
    binGroup.add(tLeft);
    scene.add(binGroup);

    const supplyBelt = makeConveyorSegment(
      [
        new THREE.Vector3(-11.4, 1.55, -9.2),
        new THREE.Vector3(-11.4, 0.9, -4.5)
      ],
      1.7
    );
    scene.add(supplyBelt.group);

    // 6. Stations: Francisca (#1), Daniela (#2), Heladería (#3), Mesas VIP, Moto Delivery Ignacio!
    const oven1 = makeOvenStation(1, -4.6, -3.4);
    scene.add(oven1.group);

    const oven2 = makeOvenStation(2, 1.4, -3.4);
    oven2.group.visible = false;
    scene.add(oven2.group);

    const iceCreamStand = makeIceCreamStation(7.4, -3.4);
    scene.add(iceCreamStand.group);

    const vipPatio = makeVipPatio();
    scene.add(vipPatio.group);

    const deliveryStation = makeDeliveryStation();
    scene.add(deliveryStation.group);

    // 7. Automation Conveyor Belts
    const beltDough1 = makeConveyorSegment(
      [
        new THREE.Vector3(-9.15, 0.62, -3.4),
        new THREE.Vector3(-6.65, 0.62, -3.4)
      ],
      1.15
    );
    beltDough1.group.visible = false;
    scene.add(beltDough1.group);

    const beltDough2 = makeConveyorSegment(
      [
        new THREE.Vector3(-10.8, 0.68, -4.35),
        new THREE.Vector3(-10.8, 0.68, -5.55),
        new THREE.Vector3(-0.65, 0.68, -5.55),
        new THREE.Vector3(-0.65, 0.68, -3.4)
      ],
      1.12
    );
    beltDough2.group.visible = false;
    scene.add(beltDough2.group);

    const beltPizza1 = makeConveyorSegment(
      [
        new THREE.Vector3(-4.6, 0.56, -1.05),
        new THREE.Vector3(-4.6, 0.56, 4.9)
      ],
      1.22
    );
    beltPizza1.group.visible = false;
    scene.add(beltPizza1.group);

    const beltPizza2 = makeConveyorSegment(
      [
        new THREE.Vector3(1.4, 0.56, -1.05),
        new THREE.Vector3(1.4, 0.56, 4.9)
      ],
      1.22
    );
    beltPizza2.group.visible = false;
    scene.add(beltPizza2.group);

    const beltIceCream = makeConveyorSegment(
      [
        new THREE.Vector3(7.4, 0.56, -1.05),
        new THREE.Vector3(7.4, 0.56, 4.9)
      ],
      1.22
    );
    beltIceCream.group.visible = false;
    scene.add(beltIceCream.group);

    const beltDelivery = makeConveyorSegment(
      [
        new THREE.Vector3(7.4, 0.66, -1.05),
        new THREE.Vector3(10.8, 0.66, -0.8)
      ],
      1.08
    );
    beltDelivery.group.visible = false;
    scene.add(beltDelivery.group);

    // 8. Scenery trees & string lights
    const trees = [
      makeTree(-17.4, -6.5, 1.35),
      makeTree(-18.0, -0.8, 1.15),
      makeTree(-17.2, 4.2, 1.2),
      makeTree(17.4, -6.2, 1.3),
      makeTree(18.0, -0.4, 1.25),
      makeTree(17.2, 4.2, 1.1),
      makeTree(-3.5, -11.5, 1.35),
      makeTree(4.2, -11.4, 1.3),
      makeTree(9.2, -11.2, 1.15)
    ];
    trees.forEach((tr) => scene.add(tr));

    scene.add(makeUmbrellaTable(0.5, -10.4, 0xe8453c));
    scene.add(makeUmbrellaTable(6.8, -10.2, 0xf59e0b));

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f3731, roughness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const poleXs = [-14.2, -6.0, 2.2, 10.6];
    poleXs.forEach((px) => {
      const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.3, 8), poleMat));
      pole.position.set(px, 2.15, -7.8);
      scene.add(pole);
    });
    for (let i = 0; i < poleXs.length - 1; i++) {
      const x1 = poleXs[i];
      const x2 = poleXs[i + 1];
      const bulbs = 6;
      for (let b = 1; b < bulbs; b++) {
        const t = b / bulbs;
        const bx = x1 + (x2 - x1) * t;
        const sag = Math.sin(t * Math.PI) * 0.65;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bulbMat);
        bulb.position.set(bx, 4.15 - sag, -7.8);
        scene.add(bulb);
      }
    }

    // 9. Interactive Upgrade Ground Pads (14 total — unlocks + infinite upgrades + new branches!)
    const pads = [
      makeUpgradePad({ id: "belt_dough_1", title: "CINTA MASA", cost: 120, x: -7.8, z: -0.8, startVisible: true }),
      makeUpgradePad({ id: "oven_2", title: "DANIELA #2", cost: 240, x: 1.4, z: -0.6, startVisible: true }),
      makeUpgradePad({ id: "belt_pizza_1", title: "CINTA PIZZA", cost: 320, x: -4.6, z: 2.3, startVisible: true }),
      makeUpgradePad({ id: "pana_rabit", title: "PANA RABIT", cost: 420, x: -1.6, z: 0.5, startVisible: true }),
      makeUpgradePad({ id: "patineta", title: "PATINETA", cost: 520, x: -1.6, z: 3.2, startVisible: true }),
      makeUpgradePad({ id: "belt_pizza_2", title: "CINTA DANIELA", cost: 480, x: 1.4, z: 2.3, startVisible: false }),
      makeUpgradePad({ id: "mesas_vip", title: "MESAS VIP", cost: 560, x: -11.4, z: 3.0, startVisible: true }),
      makeUpgradePad({ id: "heladeria", title: "HELADERÍA", cost: 680, x: 7.4, z: -0.6, startVisible: true }),
      makeUpgradePad({ id: "belt_helado", title: "CINTA HELADO", cost: 950, x: 7.4, z: 2.3, startVisible: false }),
      makeUpgradePad({ id: "moto_ignacio", title: "MOTO IGNACIO", cost: 820, x: 11.4, z: -0.6, startVisible: true }),
      makeUpgradePad({ id: "belt_delivery", title: "CINTA MOTO", cost: 1250, x: 11.4, z: 2.3, startVisible: false }),
      makeUpgradePad({ id: "turbo", title: "TURBO NV.1", cost: 380, x: 4.4, z: 0.5, startVisible: true, goldTheme: true }),
      makeUpgradePad({ id: "gourmet", title: "GOURMET +$", cost: 500, x: 4.4, z: 3.2, startVisible: true, goldTheme: true }),
      makeUpgradePad({ id: "nueva_sucursal", title: "SUCURSAL 2", cost: 2400, x: -7.8, z: 1.85, startVisible: false, goldTheme: true })
    ];
    pads.forEach((p) => {
      p.group.visible = p.visible;
      scene.add(p.group);
    });

    const guideArrow = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.72, 4),
      new THREE.MeshBasicMaterial({ color: 0xffd633, transparent: true, opacity: 0.9 })
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.z = 1.35;
    guideArrow.add(cone);
    guideArrow.position.y = 0.2;
    scene.add(guideArrow);

    // Dynamic World Theme switcher for Sucursales 1, 2, 3, 4+
    function applyBranchTheme(branchNumber, hemiLight, sunLight) {
      const idx = (branchNumber - 1) % 4;
      if (idx === 0) {
        // 1: Plaza del Parque
        scene.background.setHex(0x8ed6ff);
        scene.fog.color.setHex(0x9ce0ff);
        groundMat.map = T.grass;
        plazaFloorMat.map = T.plazaTile;
        crowdFloorMat.color.setHex(0xb9aa96);
        foodTruck.userData.signFaceMat.map = T.signPlaza;
        foodTruck.userData.lowerMat.color.setHex(0xe8453c);
        ocean.visible = false;
        bulbMat.color.setHex(0xfff3b0);
        hemiLight.intensity = 0.56;
        sunLight.intensity = 0.86;
        sunLight.color.setHex(0xfff2d2);
        trees.forEach((tr) => {
          tr.userData.leafMat1.color.setHex(0x4db848);
          tr.userData.leafMat2.color.setHex(0x62cf55);
          tr.userData.snowCap.visible = false;
        });
      } else if (idx === 1) {
        // 2: Costanera en la Playa
        scene.background.setHex(0x5cc8ff);
        scene.fog.color.setHex(0x7fd8ff);
        groundMat.map = T.sand;
        plazaFloorMat.map = T.beachTile;
        crowdFloorMat.color.setHex(0xe8cd92);
        foodTruck.userData.signFaceMat.map = T.signPlaya;
        foodTruck.userData.lowerMat.color.setHex(0x0284c7);
        ocean.visible = true;
        bulbMat.color.setHex(0xfef08a);
        hemiLight.intensity = 0.62;
        sunLight.intensity = 0.92;
        sunLight.color.setHex(0xfff6db);
        trees.forEach((tr) => {
          tr.userData.leafMat1.color.setHex(0x16a34a);
          tr.userData.leafMat2.color.setHex(0x4ade80);
          tr.userData.snowCap.visible = false;
        });
      } else if (idx === 2) {
        // 3: Campamento en la Nieve (tribute to original snow video!)
        scene.background.setHex(0xbfe0ff);
        scene.fog.color.setHex(0xd6ebff);
        groundMat.map = T.snow;
        plazaFloorMat.map = T.snowTile;
        crowdFloorMat.color.setHex(0xdbeafe);
        foodTruck.userData.signFaceMat.map = T.signNieve;
        foodTruck.userData.lowerMat.color.setHex(0x1d4ed8);
        ocean.visible = false;
        bulbMat.color.setHex(0xffedd5);
        hemiLight.intensity = 0.6;
        sunLight.intensity = 0.82;
        sunLight.color.setHex(0xfff9eb);
        trees.forEach((tr) => {
          tr.userData.leafMat1.color.setHex(0x1e6b52);
          tr.userData.leafMat2.color.setHex(0x2b8a6b);
          tr.userData.snowCap.visible = true;
        });
      } else {
        // 4: Feria Nocturna Neón
        scene.background.setHex(0x172554);
        scene.fog.color.setHex(0x1e1b4b);
        groundMat.map = T.nightGrass;
        plazaFloorMat.map = T.neonTile;
        crowdFloorMat.color.setHex(0x334155);
        foodTruck.userData.signFaceMat.map = T.signNeon;
        foodTruck.userData.lowerMat.color.setHex(0x7c3aed);
        ocean.visible = false;
        bulbMat.color.setHex(0xf0abfc);
        hemiLight.intensity = 0.52;
        sunLight.intensity = 0.78;
        sunLight.color.setHex(0xe0e7ff);
        trees.forEach((tr) => {
          tr.userData.leafMat1.color.setHex(0x312e81);
          tr.userData.leafMat2.color.setHex(0x4f46e5);
          tr.userData.snowCap.visible = false;
        });
      }
      groundMat.needsUpdate = true;
      plazaFloorMat.needsUpdate = true;
      foodTruck.userData.signFaceMat.needsUpdate = true;
    }

    return {
      ovens: [oven1, oven2],
      iceCreamStand,
      vipPatio,
      deliveryStation,
      ocean,
      supplyBelt,
      beltDough1,
      beltDough2,
      beltPizza1,
      beltPizza2,
      beltIceCream,
      beltDelivery,
      pads,
      guideArrow,
      applyBranchTheme,
      binBounds: { minX: -13.4, maxX: -9.55, minZ: -4.15, maxZ: 0.35 },
      arenaBounds: { minX: -13.65, maxX: 13.7, minZ: -6.8, maxZ: 4.55 }
    };
  }

  window.PizzaWorld = { buildWorld };
})();
