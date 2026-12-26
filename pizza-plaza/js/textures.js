// Procedural CanvasTextures for crisp, cheerful stylized 3D look
(function () {
  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  function configureRepeat(tex, rx, ry) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPlazaTileTexture(c1, c2, grout) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    ctx.fillStyle = grout || "#c99660";
    ctx.fillRect(0, 0, 256, 256);

    const tile = 64;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const alt = (x + y) % 2 === 0;
        ctx.fillStyle = alt ? (c1 || "#d9a973") : (c2 || "#c7945e");
        ctx.fillRect(x * tile + 2, y * tile + 2, tile - 4, tile - 4);

        ctx.fillStyle = alt ? "rgba(255,245,225,0.18)" : "rgba(0,0,0,0.08)";
        ctx.fillRect(x * tile + 4, y * tile + 4, tile - 8, 7);
        ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
        ctx.fillRect(x * tile + 8, y * tile + tile - 9, tile - 16, 4);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    return configureRepeat(tex, 6, 4);
  }

  function createGroundTexture(base, dot1, dot2) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i++) {
      const gx = (i * 47) % 256;
      const gy = (i * 93) % 256;
      ctx.fillStyle = i % 2 === 0 ? dot1 : dot2;
      ctx.beginPath();
      ctx.arc(gx, gy, 10 + (i % 8), 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    return configureRepeat(tex, 8, 8);
  }

  function createGrassTexture() {
    return createGroundTexture("#4fa839", "#5dbd42", "#449630");
  }

  function createPizzaTopTexture(isBaked) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    const cx = 128;
    const cy = 128;

    // Crust rim
    ctx.fillStyle = isBaked ? "#d98a36" : "#f3dcb4";
    ctx.beginPath();
    ctx.arc(cx, cy, 126, 0, Math.PI * 2);
    ctx.fill();

    // Inner rim highlight
    ctx.strokeStyle = isBaked ? "#e8a44d" : "#fae8c8";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(cx, cy, 114, 0, Math.PI * 2);
    ctx.stroke();

    // Sauce
    ctx.fillStyle = isBaked ? "#d93b28" : "#e34f3b";
    ctx.beginPath();
    ctx.arc(cx, cy, 100, 0, Math.PI * 2);
    ctx.fill();

    if (isBaked) {
      // Melted golden mozzarella cheese
      ctx.fillStyle = "#ffd654";
      ctx.beginPath();
      ctx.arc(cx, cy, 90, 0, Math.PI * 2);
      ctx.fill();

      // Lighter melted swirls
      ctx.fillStyle = "#ffe88a";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42, 26, 18, a, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pepperoni slices
      const peps = [
        [0, 0], [48, 0], [-48, 0], [0, 48], [0, -48],
        [36, 36], [-36, 36], [36, -36], [-36, -36]
      ];
      peps.forEach(([px, py]) => {
        ctx.fillStyle = "#c92a22";
        ctx.beginPath();
        ctx.arc(cx + px, cy + py, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#e2473c";
        ctx.beginPath();
        ctx.arc(cx + px - 2, cy + py - 2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,220,200,0.45)";
        ctx.beginPath();
        ctx.arc(cx + px - 5, cy + py - 5, 3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Basil leaves
      const basil = [[22, -24], [-28, 12], [18, 56], [-18, -58]];
      basil.forEach(([bx, by], i) => {
        ctx.save();
        ctx.translate(cx + bx, cy + by);
        ctx.rotate(i * 1.3);
        ctx.fillStyle = "#2f9e44";
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Slice cut lines (subtle)
      ctx.strokeStyle = "rgba(155, 76, 12, 0.35)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
        ctx.lineTo(cx - Math.cos(a) * 102, cy - Math.sin(a) * 102);
        ctx.stroke();
      }
    } else {
      // Raw pizza: dough rim + bright tomato sauce + fresh white mozzarella circles
      const spots = [
        [0, 0], [42, 12], [-42, 10], [18, -42], [-22, -38], [22, 46], [-26, 44]
      ];
      spots.forEach(([sx, sy]) => {
        ctx.fillStyle = "#fff9eb";
        ctx.beginPath();
        ctx.arc(cx + sx, cy + sy, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fffdf6";
        ctx.beginPath();
        ctx.arc(cx + sx - 3, cy + sy - 3, 10, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createCashTexture() {
    const c = makeCanvas(128, 64);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#2ecc5e";
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = "#1c8c3f";
    ctx.lineWidth = 5;
    ctx.strokeRect(5, 5, 118, 54);
    ctx.fillStyle = "#8af5a8";
    ctx.beginPath();
    ctx.arc(64, 32, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#166e30";
    ctx.font = "900 28px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("$", 64, 33);
    // White band
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.fillRect(10, 24, 14, 16);
    ctx.fillRect(104, 24, 14, 16);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createConveyorTexture() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#223042";
    ctx.fillRect(0, 0, 128, 128);
    // Moving metallic slats & bright blue chevrons pointing along +Z (travel direction)
    for (let y = 0; y < 128; y += 32) {
      ctx.fillStyle = "#334761";
      ctx.fillRect(4, y + 3, 120, 22);
      ctx.fillStyle = "#5fb0ff";
      ctx.beginPath();
      ctx.moveTo(40, y + 8);
      ctx.lineTo(64, y + 21);
      ctx.lineTo(88, y + 8);
      ctx.lineTo(76, y + 8);
      ctx.lineTo(64, y + 15);
      ctx.lineTo(52, y + 8);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    return configureRepeat(tex, 1, 3);
  }

  function createBrickTexture() {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#efe0ca";
    ctx.fillRect(0, 0, 256, 256);
    const rows = 8;
    const rh = 256 / rows;
    const bw = 64;
    const colors = ["#c95736", "#d46440", "#b8492c", "#dd7048"];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw / 2);
      for (let x = -bw; x < 256 + bw; x += bw) {
        ctx.fillStyle = colors[(r * 3 + Math.abs(Math.floor(x / bw))) % colors.length];
        ctx.fillRect(x + off + 3, r * rh + 3, bw - 6, rh - 6);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    return configureRepeat(tex, 2, 1.5);
  }

  function createAwningTexture(c1, c2) {
    const c = makeCanvas(256, 128);
    const ctx = c.getContext("2d");
    const stripe = 32;
    for (let x = 0; x < 256; x += stripe) {
      ctx.fillStyle = (x / stripe) % 2 === 0 ? (c1 || "#e8453c") : (c2 || "#fff8ed");
      ctx.fillRect(x, 0, stripe, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    return configureRepeat(tex, 2, 1);
  }

  function createSignTexture(text, bg, fg) {
    const c = makeCanvas(512, 128);
    const ctx = c.getContext("2d");
    ctx.fillStyle = bg || "#e8453c";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#fff8ed";
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 492, 108);
    ctx.fillStyle = fg || "#fff8ed";
    ctx.font = "900 62px 'Trebuchet MS', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 68);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createPadCanvas(title, price, progress, affordable, goldTheme) {
    const c = makeCanvas(256, 256);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);

    // Background square pad
    let bg = affordable ? "#1db954" : "#2b303a";
    let bgInner = affordable ? "#27cf63" : "#3a404c";
    if (goldTheme) {
      bg = affordable ? "#d97706" : "#4a3512";
      bgInner = affordable ? "#f59e0b" : "#664918";
    }
    ctx.fillStyle = bg;
    roundRect(ctx, 8, 8, 240, 240, 34);
    ctx.fill();

    // Inner fill
    ctx.fillStyle = bgInner;
    roundRect(ctx, 20, 20, 216, 216, 26);
    ctx.fill();

    // Progress overlay from bottom
    if (progress > 0) {
      ctx.save();
      roundRect(ctx, 20, 20, 216, 216, 26);
      ctx.clip();
      ctx.fillStyle = "rgba(255, 224, 92, 0.55)";
      const h = 216 * Math.min(1, progress);
      ctx.fillRect(20, 236 - h, 216, h);
      ctx.restore();
    }

    // Crisp border
    ctx.strokeStyle = goldTheme ? "#fde047" : affordable ? "#fff9c4" : "#ffffff";
    ctx.lineWidth = 10;
    roundRect(ctx, 14, 14, 228, 228, 30);
    ctx.stroke();

    // Label title (auto-shrink slightly if long)
    ctx.fillStyle = "#ffffff";
    const fontSize = title.length > 12 ? 23 : 27;
    ctx.font = "900 " + fontSize + "px 'Trebuchet MS', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 128, 82);

    // Cash pill inside pad
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    roundRect(ctx, 26, 124, 204, 74, 20);
    ctx.fill();

    const priceNum = Math.max(0, Math.ceil(price));
    const priceStr = priceNum >= 10000 ? "$" + (priceNum / 1000).toFixed(1) + "k" : "$" + priceNum;
    ctx.fillStyle = "#ffe66d";
    ctx.font = "900 " + (priceStr.length > 5 ? 42 : 48) + "px 'Trebuchet MS', Arial, sans-serif";
    ctx.fillText(priceStr, 128, 163);

    return c;
  }

  function createBubbleSprite(type) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext("2d");
    // White speech bubble circle with tail
    ctx.fillStyle = "rgba(44,33,26,0.16)";
    ctx.beginPath();
    ctx.arc(64, 58, 48, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fffdf8";
    ctx.strokeStyle = type === "raw" ? "#e8453c" : "#f5a618";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(64, 54, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tail
    ctx.fillStyle = "#fffdf8";
    ctx.beginPath();
    ctx.moveTo(52, 92);
    ctx.lineTo(64, 114);
    ctx.lineTo(76, 92);
    ctx.closePath();
    ctx.fill();

    if (type === "raw") {
      // Raw dough disc icon
      ctx.fillStyle = "#f2dbb2";
      ctx.beginPath();
      ctx.arc(64, 54, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e34f3b";
      ctx.beginPath();
      ctx.arc(64, 54, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(56, 48, 5, 0, Math.PI * 2);
      ctx.arc(72, 50, 5, 0, Math.PI * 2);
      ctx.arc(64, 62, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === "vip") {
      // Golden pizza slice + crown star
      drawPizzaSlice(ctx, 64, 58, 28, true);
      ctx.fillStyle = "#ffbe2e";
      ctx.beginPath();
      ctx.moveTo(46, 30);
      ctx.lineTo(52, 18);
      ctx.lineTo(64, 28);
      ctx.lineTo(76, 18);
      ctx.lineTo(82, 30);
      ctx.closePath();
      ctx.fill();
    } else if (type === "icecream") {
      // Cute 2-scoop strawberry & cream ice cream cone icon
      ctx.fillStyle = "#d98a36";
      ctx.beginPath();
      ctx.moveTo(64, 86);
      ctx.lineTo(48, 52);
      ctx.lineTo(80, 52);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ff70a6";
      ctx.beginPath();
      ctx.arc(56, 46, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#70d6ff";
      ctx.beginPath();
      ctx.arc(72, 46, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff8ed";
      ctx.beginPath();
      ctx.arc(64, 33, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e8453c";
      ctx.beginPath();
      ctx.arc(64, 20, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Baked pizza slice icon
      drawPizzaSlice(ctx, 64, 56, 30, false);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    return mat;
  }

  function drawPizzaSlice(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    // Slice body
    ctx.fillStyle = "#ffd654";
    ctx.beginPath();
    ctx.moveTo(0, r * 0.8);
    ctx.lineTo(-r * 0.72, -r * 0.52);
    ctx.quadraticCurveTo(0, -r * 0.86, r * 0.72, -r * 0.52);
    ctx.closePath();
    ctx.fill();
    // Crust
    ctx.strokeStyle = "#d98a36";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, -r * 0.5);
    ctx.quadraticCurveTo(0, -r * 0.84, r * 0.7, -r * 0.5);
    ctx.stroke();
    // Pepperonis
    ctx.fillStyle = "#d62d24";
    [[-9, -6], [10, -4], [0, 12]].forEach(([px, py]) => {
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function createInitialApronTexture(letter, letterColor, pocketColor) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext("2d");
    // Crisp white chef apron
    ctx.fillStyle = "#fffaf0";
    ctx.fillRect(0, 0, 128, 128);
    // Subtle fabric border
    ctx.strokeStyle = pocketColor || "#e8453c";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 120, 120);
    // Top straps strip
    ctx.fillStyle = pocketColor || "#e8453c";
    ctx.fillRect(0, 0, 128, 14);
    // Big bold initial letter!
    ctx.fillStyle = letterColor || "#e8453c";
    ctx.font = "900 88px 'Trebuchet MS', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter, 64, 72);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createNameTagSprite(name, bgColor) {
    const c = makeCanvas(256, 72);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 72);
    // Soft shadow pill
    ctx.fillStyle = "rgba(44,33,26,0.22)";
    roundRect(ctx, 18, 14, 220, 48, 24);
    ctx.fill();
    // Colored badge
    ctx.fillStyle = bgColor || "#e8453c";
    roundRect(ctx, 16, 10, 224, 48, 24);
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 5;
    roundRect(ctx, 18, 12, 220, 44, 22);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 28px 'Trebuchet MS', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, 128, 35);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  }

  function createOrderCounterCanvas(current, total) {
    const c = makeCanvas(192, 96);
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 192, 96);
    ctx.fillStyle = "#1e293b";
    roundRect(ctx, 10, 10, 172, 68, 26);
    ctx.fill();
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    roundRect(ctx, 12, 12, 168, 64, 24);
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px 'Trebuchet MS', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("📦 " + current + "/" + total, 96, 45);
    return c;
  }

  window.PizzaTextures = {
    plazaTile: createPlazaTileTexture("#d9a973", "#c7945e", "#c99660"),
    beachTile: createPlazaTileTexture("#f6deb0", "#ebd09c", "#dec089"),
    snowTile: createPlazaTileTexture("#c49a6c", "#b3885b", "#966f47"),
    neonTile: createPlazaTileTexture("#334155", "#273449", "#1e293b"),
    grass: createGrassTexture(),
    sand: createGroundTexture("#f4d58d", "#fae19f", "#e8c476"),
    snow: createGroundTexture("#eef6ff", "#ffffff", "#d9e9fb"),
    nightGrass: createGroundTexture("#172554", "#1e3a8a", "#0f172a"),
    rawPizzaTop: createPizzaTopTexture(false),
    bakedPizzaTop: createPizzaTopTexture(true),
    cash: createCashTexture(),
    conveyor: createConveyorTexture(),
    brick: createBrickTexture(),
    awning: createAwningTexture("#e8453c", "#fff8ed"),
    awningIce: createAwningTexture("#ec4899", "#e0f2fe"),
    signPlaza: createSignTexture("PIZZA PLAZA", "#e8453c", "#fff8ed"),
    signPlaya: createSignTexture("PIZZA PLAYA", "#0284c7", "#fef08a"),
    signNieve: createSignTexture("PIZZA NIEVE", "#1d4ed8", "#ffffff"),
    signNeon: createSignTexture("PIZZA NEÓN", "#7c3aed", "#fde047"),
    signHelado: createSignTexture("HELADERÍA", "#ec4899", "#ffffff"),
    signDelivery: createSignTexture("MOTO DELIVERY", "#f59e0b", "#1e293b"),
    apronF: createInitialApronTexture("F", "#e8453c", "#e8453c"),
    apronD: createInitialApronTexture("D", "#9333ea", "#9333ea"),
    apronJ: createInitialApronTexture("J", "#2563eb", "#e8453c"),
    nameFrancisca: createNameTagSprite("FRANCISCA", "#e8453c"),
    nameDaniela: createNameTagSprite("DANIELA", "#9333ea"),
    nameJoaquin: createNameTagSprite("JOAQUÍN", "#2563eb"),
    nameIgnacio: createNameTagSprite("IGNACIO", "#ea580c"),
    namePanaRabit: createNameTagSprite("PANA RABIT", "#18181b"),
    createPadCanvas,
    createOrderCounterCanvas,
    bubbleRaw: createBubbleSprite("raw"),
    bubblePizza: createBubbleSprite("pizza"),
    bubbleIceCream: createBubbleSprite("icecream"),
    bubbleVip: createBubbleSprite("vip")
  };
})();
