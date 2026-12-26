// Player, wobbling dual stacks, hungry crowd, flying items & particles
(function () {
  const T = window.PizzaTextures;

  // Shared geometries & materials for silky smooth performance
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

  function createPizzaMesh(isBaked) {
    const m = new THREE.Mesh(isBaked ? bakedPizzaGeo : rawPizzaGeo, isBaked ? bakedPizzaMats : rawPizzaMats);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createCashMesh() {
    const m = new THREE.Mesh(cashGeo, cashMats);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function createPlayer(scene) {
    // Joaquín: adorable 4-year-old little boy helper!
    const group = new THREE.Group();

    const shirt = new THREE.MeshStandardMaterial({ color: 0xe8453c, roughness: 0.5 });
    const apronMat = new THREE.MeshStandardMaterial({ map: T.apronJ, roughness: 0.55 });
    const overalls = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xffd2b5, roughness: 0.6 });
    const capRed = new THREE.MeshStandardMaterial({ color: 0xd62d24, roughness: 0.48 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x4f301d, roughness: 0.78 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff9aa2, transparent: true, opacity: 0.72 });

    // Soft contact shadow blob (smaller for little 4yo!)
    const blob = new THREE.Mesh(
      new THREE.CircleGeometry(0.56, 18),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22 })
    );
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.03;
    group.add(blob);

    // Cute short toddler legs + little white/red sneakers
    const legGeo = new THREE.CylinderGeometry(0.135, 0.12, 0.34, 8);
    const leftLeg = new THREE.Mesh(legGeo, overalls);
    leftLeg.position.set(-0.17, 0.22, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    const leftShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.32), shoeMat);
    leftShoe.position.set(0, -0.15, 0.06);
    leftLeg.add(leftShoe);

    const rightLeg = new THREE.Mesh(legGeo, overalls);
    rightLeg.position.set(0.17, 0.22, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    const rightShoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.32), shoeMat);
    rightShoe.position.set(0, -0.15, 0.06);
    rightLeg.add(rightShoe);

    // Small chunky 4-year-old torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.64, 12), shirt);
    torso.position.y = 0.66;
    torso.castShadow = true;
    group.add(torso);

    // Blue shorts band
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.43, 0.24, 12), overalls);
    shorts.position.y = 0.44;
    group.add(shorts);

    // Mini front white apron with crisp "J"
    const apronMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.46), apronMat);
    apronMesh.position.set(0, 0.62, 0.415);
    group.add(apronMesh);

    // Cute little arms
    const armGeo = new THREE.CylinderGeometry(0.1, 0.095, 0.42, 8);
    const leftArm = new THREE.Mesh(armGeo, shirt);
    leftArm.position.set(-0.42, 0.72, 0.18);
    leftArm.rotation.x = 0.85;
    leftArm.castShadow = true;
    group.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, shirt);
    rightArm.position.set(0.42, 0.72, 0.18);
    rightArm.rotation.x = 0.85;
    rightArm.castShadow = true;
    group.add(rightArm);

    // Big adorable toddler head (proportionally larger = unmistakable 4-year-old!)
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), skin);
    head.position.y = 1.3;
    head.castShadow = true;
    group.add(head);

    // Little hair tufts peeking under cap
    const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.415, 12, 10), hairMat);
    hairBack.position.set(0, 1.32, -0.06);
    group.add(hairBack);

    // Big sparkling eyes, rosy cheeks & cute smile
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x2c211a });
    [-0.145, 0.145].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), eyeMat);
      eye.position.set(ex, 1.33, 0.375);
      group.add(eye);
      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.02, 5, 5),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      glint.position.set(ex + 0.018, 1.355, 0.425);
      group.add(glint);
    });
    [-0.23, 0.23].forEach((cx) => {
      const blush = new THREE.Mesh(new THREE.CircleGeometry(0.068, 8), blushMat);
      blush.position.set(cx, 1.22, 0.36);
      blush.rotation.y = cx > 0 ? 0.35 : -0.35;
      group.add(blush);
    });
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0xb83e36 })
    );
    smile.rotation.z = Math.PI;
    smile.position.set(0, 1.2, 0.39);
    group.add(smile);

    // Playful red cap with brim tilted up
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.44, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      capRed
    );
    capDome.position.y = 1.4;
    capDome.rotation.x = -0.1;
    capDome.castShadow = true;
    group.add(capDome);

    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.065, 0.38), capRed);
    brim.position.set(0, 1.42, 0.42);
    brim.rotation.x = -0.04;
    group.add(brim);

    // Subtle crisp name badge "JOAQUÍN"
    const nameTag = new THREE.Sprite(T.nameJoaquin);
    nameTag.scale.set(1.42, 0.4, 1);
    nameTag.position.set(0, 2.24, 0);
    group.add(nameTag);

    group.position.set(-4.6, 0, 2.35);
    scene.add(group);

    // Dual wobbling towers (food carried in front, cash carried on back!)
    const foodItems = []; // { mesh, type: 'raw'|'baked', pos: Vec3 }
    const cashVisuals = []; // { mesh, pos: Vec3 }

    return {
      group,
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
      updateVisuals(dt) {
        // Bob & walk animation
        const moving = Math.hypot(this.velX, this.velZ) > 0.25;
        if (moving) {
          this.walkPhase += dt * 15;
          const swing = Math.sin(this.walkPhase) * 0.6;
          leftLeg.rotation.x = swing;
          rightLeg.rotation.x = -swing;
          group.position.y = Math.abs(Math.sin(this.walkPhase)) * 0.12;
        } else {
          leftLeg.rotation.x *= 0.8;
          rightLeg.rotation.x *= 0.8;
          group.position.y *= 0.8;
        }

        // Smooth facing
        if (moving) {
          const target = Math.atan2(this.velX, this.velZ);
          let diff = target - this.facing;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.facing += diff * Math.min(1, dt * 14);
        }
        group.rotation.y = this.facing;

        // Forward vector & backward vector
        const fx = Math.sin(this.facing);
        const fz = Math.cos(this.facing);

        // Update wobbling food tower in front of chest (sized for little Joaquín!)
        const carryBaseX = this.pos.x + fx * 0.64;
        const carryBaseZ = this.pos.z + fz * 0.64;
        const carryBaseY = 0.78;

        for (let i = 0; i < foodItems.length; i++) {
          const item = foodItems[i];
          const prevX = i === 0 ? carryBaseX : foodItems[i - 1].mesh.position.x;
          const prevZ = i === 0 ? carryBaseZ : foodItems[i - 1].mesh.position.z;
          const targetY = carryBaseY + i * 0.17;
          const follow = i === 0 ? 28 : 20;
          const alpha = Math.min(1, dt * follow);
          item.mesh.position.x += (prevX - item.mesh.position.x) * alpha;
          item.mesh.position.z += (prevZ - item.mesh.position.z) * alpha;
          item.mesh.position.y += (targetY - item.mesh.position.y) * Math.min(1, dt * 26);

          // Tilt slightly with lag for bouncy juice
          item.mesh.rotation.z = Math.max(-0.35, Math.min(0.35, (item.mesh.position.x - prevX) * -1.4));
          item.mesh.rotation.x = Math.max(-0.35, Math.min(0.35, (item.mesh.position.z - prevZ) * 1.4));
        }

        // Update wobbling green cash tower on Joaquín's back
        const backBaseX = this.pos.x - fx * 0.56;
        const backBaseZ = this.pos.z - fz * 0.56;
        const backBaseY = 0.84;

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

  // Hungry crowd pressing excitedly behind the wooden fence (saturated vibrant outfits!)
  const CROWD_COLORS = [
    0x149e92, 0x2563eb, 0xe8453c, 0xeab308, 0x7c3aed, 0x059669, 0xdb2777, 0x0284c7
  ];

  function createCustomer(scene, isVip) {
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

    // Simple cute hair/cap or VIP golden crown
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

    // Little arms
    const armGeo = new THREE.CylinderGeometry(0.085, 0.08, 0.42, 6);
    const armL = new THREE.Mesh(armGeo, bodyMat);
    armL.position.set(-0.4, 0.82, 0.08);
    armL.rotation.z = 0.25;
    g.add(armL);
    const armR = new THREE.Mesh(armGeo, bodyMat);
    armR.position.set(0.4, 0.82, 0.08);
    armR.rotation.z = -0.25;
    g.add(armR);

    // Speech bubble (clone material so each customer's impatience tint is independent!)
    const bubbleMat = (isVip ? T.bubbleVip : T.bubblePizza).clone();
    const bubble = new THREE.Sprite(bubbleMat);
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
      x: (Math.random() - 0.5) * 19,
      z: 11 + Math.random() * 4.5,
      targetX: 0,
      targetZ: 6.4,
      bobPhase: Math.random() * Math.PI * 2,
      state: "hungry", // 'hungry' | 'leaving'
      leaveTimer: 0,
      reserved: false
    };
  }

  // Particle system (steam puffs, sparkles, confetti)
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
    createCashMesh,
    createPlayer,
    createCustomer,
    createParticles
  };
})();
