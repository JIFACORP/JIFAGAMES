// Builds the sunlit Pizza Plaza 3D food-truck world, ovens, chefs, conveyors & upgrade pads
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

    // Posts every ~0.85 units
    const count = Math.max(2, Math.round(len / 0.85) + 1);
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

    // Two horizontal rails
    const railGeo = new THREE.BoxGeometry(0.14, 0.16, len);
    [height * 0.34, height * 0.72].forEach((ry) => {
      const rail = shadow(new THREE.Mesh(railGeo, matRail));
      rail.position.set((x1 + x2) / 2, ry, (z1 + z2) / 2);
      rail.rotation.y = angle;
      group.add(rail);
    });

    return group;
  }

  function makeTree(x, z, scale, leafColor) {
    const g = new THREE.Group();
    const trunk = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.34, 1.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 })
      )
    );
    trunk.position.y = 0.75;
    g.add(trunk);

    const leafMat = new THREE.MeshStandardMaterial({ color: leafColor || 0x4db848, roughness: 0.75 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: leafColor ? leafColor : 0x62cf55, roughness: 0.75 });

    const b1 = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), leafMat));
    b1.position.set(0, 2.0, 0);
    g.add(b1);

    const b2 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8), leafMat2));
    b2.position.set(0.55, 2.55, 0.35);
    g.add(b2);

    const b3 = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.72, 10, 8), leafMat2));
    b3.position.set(-0.5, 2.4, -0.35);
    g.add(b3);

    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    return g;
  }

  function makeUmbrellaTable(x, z, color) {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0xc2894f, roughness: 0.8 });
    const top = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.14, 12), wood));
    top.position.y = 0.85;
    g.add(top);

    const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.85, 8), wood));
    leg.position.y = 0.425;
    g.add(leg);

    const pole = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6e6e6, metalness: 0.3, roughness: 0.5 })
      )
    );
    pole.position.y = 1.9;
    g.add(pole);

    const canopy = shadow(
      new THREE.Mesh(
        new THREE.ConeGeometry(1.75, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: color || 0xe8453c, roughness: 0.6 })
      )
    );
    canopy.position.y = 3.0;
    g.add(canopy);

    // Little stools
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.4;
      const stool = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.48, 8), wood));
      stool.position.set(Math.cos(a) * 1.28, 0.24, Math.sin(a) * 1.28);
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

    // Lower red body
    const lower = makeRoundedBox(6.6, 1.4, 3.2, red);
    lower.position.y = 1.15;
    g.add(lower);

    // Upper cream body
    const upper = makeRoundedBox(6.4, 2.0, 3.1, cream);
    upper.position.y = 2.8;
    g.add(upper);

    // Cab window
    const cab = makeRoundedBox(1.5, 1.2, 2.5, glass);
    cab.position.set(-2.55, 2.6, 0);
    g.add(cab);

    // Serving window opening
    const windowFrame = makeRoundedBox(3.2, 1.25, 0.18, dark);
    windowFrame.position.set(0.55, 2.45, 1.56);
    g.add(windowFrame);

    // Striped awning over window
    const awning = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 1.3), awningMat));
    awning.position.set(0.55, 3.25, 2.1);
    awning.rotation.x = 0.4;
    g.add(awning);

    // Sign on roof
    const signBack = makeRoundedBox(4.4, 1.15, 0.26, red);
    signBack.position.set(0.3, 4.45, 0.9);
    g.add(signBack);

    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(4.1, 1.0),
      new THREE.MeshBasicMaterial({ map: T.sign })
    );
    signFace.position.set(0.3, 4.45, 1.05);
    g.add(signFace);

    // Roof vent
    const roofTrim = makeRoundedBox(6.6, 0.22, 3.3, red);
    roofTrim.position.y = 3.85;
    g.add(roofTrim);

    // Wheels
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
    return g;
  }

  function makeChef(x, z, ovenId) {
    const isFrancisca = ovenId === 1;
    const g = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0xffd1b3, roughness: 0.6 });
    const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const accent = new THREE.MeshStandardMaterial({
      color: isFrancisca ? 0xe8453c : 0x0ea5e9,
      roughness: 0.5
    });
    const pants = new THREE.MeshStandardMaterial({ color: 0x364152, roughness: 0.7 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
    const hairColor = isFrancisca ? 0x4f2c1b : 0x2a1d17;
    const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.72 });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff9aa2, transparent: true, opacity: 0.75 });
    const apronMat = new THREE.MeshStandardMaterial({
      map: isFrancisca ? T.apronF : T.apronA,
      roughness: 0.55
    });

    // Teen chef legs + sneakers
    const legGeo = new THREE.CylinderGeometry(0.13, 0.115, 0.52, 8);
    [-0.16, 0.16].forEach((lx) => {
      const leg = shadow(new THREE.Mesh(legGeo, pants));
      leg.position.set(lx, 0.28, 0);
      g.add(leg);
      const shoe = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.34), shoeMat));
      shoe.position.set(lx, 0.06, 0.06);
      g.add(shoe);
    });

    // Slender 15yo teen torso
    const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.42, 0.98, 12), white));
    torso.position.y = 0.92;
    g.add(torso);

    // Big crisp apron front with big "F" for Francisca ("A" for assistant)
    const apronFront = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.68), apronMat);
    apronFront.position.set(0, 0.86, 0.415);
    g.add(apronFront);

    // Left arm
    const leftArm = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.48, 8), white));
    leftArm.position.set(-0.42, 1.06, 0.08);
    leftArm.rotation.z = 0.28;
    leftArm.rotation.x = 0.35;
    g.add(leftArm);

    // Neckerchief
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.065, 8, 16), accent);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.4;
    g.add(scarf);

    // Head
    const head = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 12), skin));
    head.position.y = 1.72;
    g.add(head);

    // Cute hair cap + bangs + long bouncy ponytail!
    const hairTop = shadow(
      new THREE.Mesh(
        new THREE.SphereGeometry(0.365, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
        hairMat
      )
    );
    hairTop.position.y = 1.76;
    g.add(hairTop);

    // Side bangs framing teen face
    [-0.24, 0.24].forEach((bx) => {
      const bang = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), hairMat);
      bang.scale.set(0.85, 1.35, 0.8);
      bang.position.set(bx, 1.76, 0.2);
      g.add(bang);
    });

    // Hair tie + bouncy ponytail behind head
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

    // Expressive eyes, rosy cheeks & friendly teen smile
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

    // Chef toque hat (slightly tilted cute style)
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

    // Right arm holding wooden pizza peel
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

    // Floating crisp name badge ("FRANCISCA" / "SOFÍA")
    const nameTag = new THREE.Sprite(isFrancisca ? T.nameFrancisca : T.nameAssistant);
    nameTag.scale.set(1.65, 0.46, 1);
    nameTag.position.set(0, 2.85, 0);
    g.add(nameTag);

    // Speech bubble when needing raw pizza
    const bubble = new THREE.Sprite(T.bubbleRaw);
    bubble.scale.set(1.22, 1.22, 1);
    bubble.position.set(0, 3.62, 0);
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

    // Base plinth
    const base = makeRoundedBox(2.5, 0.9, 2.3, stoneMat);
    base.position.y = 0.45;
    group.add(base);

    // Brick dome
    const dome = shadow(
      new THREE.Mesh(new THREE.SphereGeometry(1.18, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), brickMat)
    );
    dome.position.y = 0.9;
    group.add(dome);

    // Turbo gold ring (hidden until Turbo upgrade)
    const turboRing = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 8, 24), goldMat);
    turboRing.rotation.x = Math.PI / 2;
    turboRing.position.y = 0.95;
    turboRing.visible = false;
    group.add(turboRing);

    // Chimney
    const chimney = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.4, 10), brickMat));
    chimney.position.set(-0.55, 2.2, -0.45);
    group.add(chimney);
    const chimCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 10), stoneMat));
    chimCap.position.set(-0.55, 2.9, -0.45);
    group.add(chimCap);

    // Firebox arch & glowing embers
    const archOuter = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.45, 14), brickMat));
    archOuter.rotation.x = Math.PI / 2;
    archOuter.position.set(0, 1.05, 0.98);
    group.add(archOuter);

    const fireMat = new THREE.MeshBasicMaterial({ color: 0xff7b1c });
    const fireGlow = new THREE.Mesh(new THREE.CircleGeometry(0.44, 14), fireMat);
    fireGlow.position.set(0, 1.05, 1.215);
    group.add(fireGlow);

    const flameMat = new THREE.MeshBasicMaterial({ color: 0xffe45e });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.48, 8), flameMat);
    flame.position.set(0, 0.98, 1.19);
    group.add(flame);

    // Oven light
    const fireLight = new THREE.PointLight(0xff8c2e, 1.1, 6.5);
    fireLight.position.set(0, 1.2, 1.55);
    group.add(fireLight);

    // Baking progress bar sprite (positioned cleanly above oven dome front)
    const progGroup = new THREE.Group();
    progGroup.position.set(0.25, 3.18, 0.85);
    const progBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 0.28),
      new THREE.MeshBasicMaterial({ color: 0x2c211a, side: THREE.DoubleSide })
    );
    progGroup.add(progBg);
    const progFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 0.18),
      new THREE.MeshBasicMaterial({ color: 0xffc833, side: THREE.DoubleSide })
    );
    progFill.position.z = 0.01;
    progGroup.add(progFill);
    progGroup.rotation.x = -0.65;
    progGroup.visible = false;
    group.add(progGroup);

    // Input pad (left side of oven)
    const inputPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.14, 1.35), padMat), false, true);
    inputPad.position.set(-2.05, 0.07, 0);
    group.add(inputPad);
    const inputTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.48), trimMat);
    inputTrim.position.set(-2.05, 0.04, 0);
    group.add(inputTrim);

    // Output pad (front of oven)
    const outputPad = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 1.55), padMat), false, true);
    outputPad.position.set(0, 0.07, 2.35);
    group.add(outputPad);
    const outputTrim = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.08, 1.68), trimMat);
    outputTrim.position.set(0, 0.04, 2.35);
    group.add(outputTrim);

    // Chef beside oven (Oven #1 = Francisca, 15yo teen!)
    const chef = makeChef(1.55, 0.35, id);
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
      chimneyPos: new THREE.Vector3(x - 0.55, 3.0, z - 0.45),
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

      // Side blue rails
      const railGeo = new THREE.BoxGeometry(0.14, 0.36, len + 0.26);
      [-w / 2 - 0.05, w / 2 + 0.05].forEach((offset) => {
        const rail = shadow(new THREE.Mesh(railGeo, railMat));
        rail.position.set(
          mx + Math.cos(angle) * offset,
          my + 0.08,
          mz - Math.sin(angle) * offset
        );
        rail.rotation.y = angle;
        g.add(rail);
      });

      // Support legs
      const legCount = Math.max(2, Math.floor(len / 2.2) + 1);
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
    const canvas = T.createPadCanvas(config.title, config.cost, 0, false);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;

    const g = new THREE.Group();
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.35, 2.35),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.05;
    g.add(plate);

    // Glowing ring around pad
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.42, 1.62, 32),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    g.add(ring);

    g.position.set(config.x, 0, config.z);

    return Object.assign({}, config, {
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
      redraw(affordable) {
        const remInt = Math.ceil(this.remaining);
        if (this.lastAfford === affordable && this.lastRemInt === remInt) return;
        this.lastAfford = affordable;
        this.lastRemInt = remInt;
        const progress = 1 - this.remaining / this.cost;
        const fresh = T.createPadCanvas(this.title, this.remaining, progress, affordable);
        const ctx = this.canvas.getContext("2d");
        ctx.clearRect(0, 0, 256, 256);
        ctx.drawImage(fresh, 0, 0);
        this.tex.needsUpdate = true;
      }
    });
  }

  function buildWorld(scene) {
    // 1. Lush grass world ground
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshStandardMaterial({ map: T.grass, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.06;
    grass.receiveShadow = true;
    scene.add(grass);

    // 2. Warm cobblestone plaza floor (main playable arena + crowd patio)
    const plazaFloor = new THREE.Mesh(
      new THREE.BoxGeometry(24.6, 0.14, 15.6),
      new THREE.MeshStandardMaterial({ map: T.plazaTile, roughness: 0.85 })
    );
    plazaFloor.position.set(0, -0.04, -1.6);
    plazaFloor.receiveShadow = true;
    scene.add(plazaFloor);

    // Outer sidewalk behind fence where crowd stands
    const crowdFloor = new THREE.Mesh(
      new THREE.BoxGeometry(30, 0.12, 11.5),
      new THREE.MeshStandardMaterial({ color: 0xb9aa96, roughness: 0.95 })
    );
    crowdFloor.position.set(0, -0.05, 11.4);
    crowdFloor.receiveShadow = true;
    scene.add(crowdFloor);

    // 3. Wooden perimeter fence (rich warm wood for crisp contrast)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x8f5626, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xa86b35, roughness: 0.8 });

    // Front serving fence (low enough to see food & bills flying clearly!)
    scene.add(makeFenceSegment(-12, 5.4, 12, 5.4, postMat, railMat, 1.05));
    // Left, right, back fences
    scene.add(makeFenceSegment(-12, -7.8, -12, 5.4, postMat, railMat, 1.35));
    scene.add(makeFenceSegment(12, -7.8, 12, 5.4, postMat, railMat, 1.35));
    scene.add(makeFenceSegment(-12, -7.8, 12, -7.8, postMat, railMat, 1.35));

    // Serving counter ledge along the front fence
    const counter = makeRoundedBox(
      21.6,
      0.16,
      0.66,
      new THREE.MeshStandardMaterial({ color: 0xe6c397, roughness: 0.7 })
    );
    counter.position.set(0, 1.08, 5.4);
    scene.add(counter);

    // 4. Food truck parked behind the dough zone
    const foodTruck = makeFoodTruck(-8.2, -10.8);
    scene.add(foodTruck);

    // 5. Raw Pizza Supply Bin (Left Zone)
    const binGroup = new THREE.Group();
    const binFloor = makeRoundedBox(
      4.9,
      0.24,
      6.9,
      new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.8 })
    );
    binFloor.position.set(-8.6, 0.12, -0.5);
    binGroup.add(binFloor);

    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe6a145, roughness: 0.65 });
    const tFront = makeRoundedBox(5.1, 0.36, 0.24, trimMat);
    tFront.position.set(-8.6, 0.22, 2.95);
    binGroup.add(tFront);
    const tBack = makeRoundedBox(5.1, 0.36, 0.24, trimMat);
    tBack.position.set(-8.6, 0.22, -3.95);
    binGroup.add(tBack);
    const tRight = makeRoundedBox(0.24, 0.36, 7.0, trimMat);
    tRight.position.set(-6.15, 0.22, -0.5);
    binGroup.add(tRight);
    const tLeft = makeRoundedBox(0.24, 0.36, 7.0, trimMat);
    tLeft.position.set(-11.05, 0.22, -0.5);
    binGroup.add(tLeft);
    scene.add(binGroup);

    // Always-active incoming chute conveyor from Food Truck into the Dough Bin!
    const supplyBelt = makeConveyorSegment(
      [
        new THREE.Vector3(-8.4, 1.55, -9.2),
        new THREE.Vector3(-8.4, 0.9, -4.1)
      ],
      1.75
    );
    scene.add(supplyBelt.group);

    // 6. Brick Pizza Ovens & Chefs
    const oven1 = makeOvenStation(1, -1.6, -3.2);
    scene.add(oven1.group);

    const oven2 = makeOvenStation(2, 5.4, -3.2);
    oven2.group.visible = false;
    scene.add(oven2.group);

    // 7. Upgradeable Automation Conveyor Belts (start hidden, pop in with bounce!)
    const beltDough1 = makeConveyorSegment(
      [
        new THREE.Vector3(-6.3, 0.62, -3.2),
        new THREE.Vector3(-3.65, 0.62, -3.2)
      ],
      1.15
    );
    beltDough1.group.visible = false;
    scene.add(beltDough1.group);

    const beltDough2 = makeConveyorSegment(
      [
        new THREE.Vector3(-6.3, 0.68, -5.15),
        new THREE.Vector3(3.35, 0.68, -5.15),
        new THREE.Vector3(3.35, 0.68, -3.2)
      ],
      1.15
    );
    // Connecting feed stub from dough bin north side
    const beltDough2Stub = makeConveyorSegment(
      [
        new THREE.Vector3(-8.0, 0.68, -3.7),
        new THREE.Vector3(-8.0, 0.68, -5.15),
        new THREE.Vector3(-6.3, 0.68, -5.15)
      ],
      1.15
    );
    beltDough2.group.add(beltDough2Stub.group);
    beltDough2.beltTextures.push(...beltDough2Stub.beltTextures);
    beltDough2.group.visible = false;
    scene.add(beltDough2.group);

    const beltPizza1 = makeConveyorSegment(
      [
        new THREE.Vector3(-1.6, 0.56, -0.85),
        new THREE.Vector3(-1.6, 0.56, 4.9)
      ],
      1.25
    );
    beltPizza1.group.visible = false;
    scene.add(beltPizza1.group);

    const beltPizza2 = makeConveyorSegment(
      [
        new THREE.Vector3(5.4, 0.56, -0.85),
        new THREE.Vector3(5.4, 0.56, 4.9)
      ],
      1.25
    );
    beltPizza2.group.visible = false;
    scene.add(beltPizza2.group);

    // 8. Scenery: stylized park trees, café umbrellas & string light poles
    scene.add(makeTree(-14.8, -6.5, 1.35, 0x4db848));
    scene.add(makeTree(-15.5, -1.2, 1.1, 0x5cc951));
    scene.add(makeTree(-14.5, 4.0, 1.2, 0x46ad42));
    scene.add(makeTree(14.8, -6.2, 1.3, 0x5cc951));
    scene.add(makeTree(15.6, -0.4, 1.25, 0x4db848));
    scene.add(makeTree(14.5, 4.2, 1.1, 0x62cf55));
    scene.add(makeTree(2.0, -11.5, 1.4, 0x4db848));
    scene.add(makeTree(9.5, -10.8, 1.25, 0x5cc951));
    scene.add(makeTree(-2.5, -12.0, 1.05, 0x66d458));

    scene.add(makeUmbrellaTable(6.2, -10.6, 0xe8453c));
    scene.add(makeUmbrellaTable(12.2, -9.8, 0xf59e0b));
    scene.add(makeUmbrellaTable(-13.8, -10.2, 0x3b82f6));

    // Cute festive string light poles along back fence
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x3f3731, roughness: 0.7 });
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const poleXs = [-11.5, -4, 4, 11.5];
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

    // 9. Interactive Upgrade Ground Pads
    const pads = [
      makeUpgradePad({
        id: "belt_dough_1",
        title: "CINTA MASA",
        cost: 120,
        x: -4.9,
        z: -0.6,
        startVisible: true
      }),
      makeUpgradePad({
        id: "oven_2",
        title: "HORNO #2",
        cost: 240,
        x: 5.4,
        z: -0.4,
        startVisible: true
      }),
      makeUpgradePad({
        id: "belt_pizza_1",
        title: "CINTA PIZZA",
        cost: 320,
        x: -1.6,
        z: 2.35,
        startVisible: true
      }),
      makeUpgradePad({
        id: "turbo",
        title: "TURBO CHEF",
        cost: 380,
        x: 1.9,
        z: 0.4,
        startVisible: true
      }),
      makeUpgradePad({
        id: "belt_pizza_2",
        title: "CINTA PIZZA 2",
        cost: 480,
        x: 5.4,
        z: 2.35,
        startVisible: false
      })
    ];
    pads.forEach((p) => {
      p.group.visible = p.visible;
      scene.add(p.group);
    });

    // Helper guide ring under player (points smoothly toward next step)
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

    return {
      ovens: [oven1, oven2],
      supplyBelt,
      beltDough1,
      beltDough2,
      beltPizza1,
      beltPizza2,
      pads,
      guideArrow,
      binBounds: { minX: -10.7, maxX: -6.5, minZ: -3.6, maxZ: 2.5 },
      arenaBounds: { minX: -10.65, maxX: 10.9, minZ: -6.8, maxZ: 4.55 }
    };
  }

  window.PizzaWorld = { buildWorld };
})();
