// f1-chile-3d/js/textures.js - Prompt 2: Texturas PBR procedurales sin imágenes externas
// Genera mapas de color, normales, rugosidad y metalicidad para fachadas (ladrillo/concreto + manchas de agua),
// metales oxidados, carrocería F1 con rayones/pintura saltada/suciedad y carteles neón.
(function () {
  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // Convierte un canvas de altura (escala de grises) a NormalMap RGB (tangent space)
  function heightToNormalMap(heightCanvas, strength) {
    const w = heightCanvas.width;
    const h = heightCanvas.height;
    const src = heightCanvas.getContext("2d").getImageData(0, 0, w, h).data;
    const outC = makeCanvas(w, h);
    const outCtx = outC.getContext("2d");
    const outImg = outCtx.createImageData(w, h);
    const dst = outImg.data;
    const str = strength || 2.4;

    const at = (x, y) => {
      const xx = (x + w) % w;
      const yy = (y + h) % h;
      return src[(yy * w + xx) * 4] / 255;
    };

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (at(x + 1, y) - at(x - 1, y)) * str;
        const dy = (at(x, y + 1) - at(x, y - 1)) * str;
        const dz = 1.0;
        const inv = 1 / Math.hypot(dx, dy, dz);
        const idx = (y * w + x) * 4;
        dst[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        dst[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
        dst[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
        dst[idx + 3] = 255;
      }
    }
    outCtx.putImageData(outImg, 0, 0);
    const tex = new THREE.CanvasTexture(outC);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function wrapTex(canvas, isColor, repX, repY) {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (isColor) t.encoding = THREE.sRGBEncoding;
    if (repX || repY) t.repeat.set(repX || 1, repY || 1);
    return t;
  }

  // 1. PBR Fachadas: ladrillo, concreto, manchas verticales de agua y juntas oscuras (AO)
  function createFacadePBR() {
    const size = 256;
    const colC = makeCanvas(size, size);
    const col = colC.getContext("2d");
    const hC = makeCanvas(size, size);
    const hc = hC.getContext("2d");
    const rC = makeCanvas(size, size);
    const rc = rC.getContext("2d");
    const rng = seeded(1337);

    // Base concreto húmedo
    col.fillStyle = "#525864";
    col.fillRect(0, 0, size, size);
    hc.fillStyle = "#888888";
    hc.fillRect(0, 0, size, size);
    rc.fillStyle = "#c8c8c8"; // rugoso
    rc.fillRect(0, 0, size, size);

    // Filas de ladrillo y bloques de concreto
    const rows = 16;
    const cols = 8;
    const bh = size / rows;
    const bw = size / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (bw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + off;
        const y = r * bh;
        const v = 64 + Math.floor(rng() * 34);
        const warm = Math.floor(rng() * 14);
        col.fillStyle = `rgb(${v + warm}, ${v + 4}, ${v - 4})`;
        col.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);

        const hv = 135 + Math.floor(rng() * 50);
        hc.fillStyle = `rgb(${hv},${hv},${hv})`;
        hc.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);

        const rv = 175 + Math.floor(rng() * 55);
        rc.fillStyle = `rgb(${rv},${rv},${rv})`;
        rc.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
      }
      // Juntas horizontales oscuras (Prompt 9: AO en uniones)
      col.fillStyle = "rgba(10,14,20,0.45)";
      col.fillRect(0, r * bh, size, 2);
      hc.fillStyle = "#303030";
      hc.fillRect(0, r * bh, size, 2);
    }

    // Manchas de agua que bajan por la fachada (más oscuras y más brillosas en roughness)
    for (let i = 0; i < 34; i++) {
      const sx = rng() * size;
      const sy = rng() * size * 0.45;
      const sw = 3 + rng() * 10;
      const sh = 50 + rng() * 160;
      const g = col.createLinearGradient(sx, sy, sx, sy + sh);
      g.addColorStop(0, "rgba(12,18,26,0.48)");
      g.addColorStop(0.7, "rgba(16,24,34,0.25)");
      g.addColorStop(1, "rgba(16,24,34,0.0)");
      col.fillStyle = g;
      col.fillRect(sx, sy, sw, sh);

      // Donde baja el agua la pared queda más lisa/mojada (roughness bajo)
      const rg = rc.createLinearGradient(sx, sy, sx, sy + sh);
      rg.addColorStop(0, "rgba(55,55,55,0.75)");
      rg.addColorStop(1, "rgba(190,190,190,0.0)");
      rc.fillStyle = rg;
      rc.fillRect(sx, sy, sw, sh);
    }

    // Oscurecimiento AO en la base inferior de cada bloque
    const aoGrad = col.createLinearGradient(0, size * 0.72, 0, size);
    aoGrad.addColorStop(0, "rgba(0,0,0,0)");
    aoGrad.addColorStop(1, "rgba(6,8,14,0.58)");
    col.fillStyle = aoGrad;
    col.fillRect(0, size * 0.72, size, size * 0.28);

    return {
      map: wrapTex(colC, true, 2, 3),
      normalMap: heightToNormalMap(hC, 2.2),
      roughnessMap: wrapTex(rC, false, 2, 3)
    };
  }

  // 2. PBR Metal Oxidado: faroles, vigas, barandas y tuberías
  function createRustMetalPBR() {
    const size = 128;
    const colC = makeCanvas(size, size);
    const col = colC.getContext("2d");
    const hC = makeCanvas(size, size);
    const hc = hC.getContext("2d");
    const rC = makeCanvas(size, size);
    const rc = rC.getContext("2d");
    const rng = seeded(4049);

    col.fillStyle = "#3f4954";
    col.fillRect(0, 0, size, size);
    hc.fillStyle = "#888888";
    hc.fillRect(0, 0, size, size);
    rc.fillStyle = "#707070"; // metal semiliso
    rc.fillRect(0, 0, size, size);

    // Parches de óxido naranja-café (rugoso donde hay óxido)
    for (let i = 0; i < 65; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const rad = 4 + rng() * 16;
      const g = col.createRadialGradient(x, y, 1, x, y, rad);
      g.addColorStop(0, "rgba(138, 66, 30, 0.72)");
      g.addColorStop(0.6, "rgba(96, 48, 26, 0.35)");
      g.addColorStop(1, "rgba(96, 48, 26, 0)");
      col.fillStyle = g;
      col.beginPath();
      col.arc(x, y, rad, 0, Math.PI * 2);
      col.fill();

      rc.fillStyle = "rgba(230,230,230,0.45)";
      rc.beginPath();
      rc.arc(x, y, rad * 0.85, 0, Math.PI * 2);
      rc.fill();

      hc.fillStyle = "rgba(180,180,180,0.35)";
      hc.beginPath();
      hc.arc(x, y, rad * 0.6, 0, Math.PI * 2);
      hc.fill();
    }

    return {
      map: wrapTex(colC, true, 1, 2),
      normalMap: heightToNormalMap(hC, 1.8),
      roughnessMap: wrapTex(rC, false, 1, 2)
    };
  }

  // 3. PBR Carrocería F1: pintura metálica + rayones finos + pintura saltada en bordes + suciedad abajo
  function createCarPaintPBR(baseHex, accentHex, seedVal) {
    const size = 256;
    const colC = makeCanvas(size, size);
    const col = colC.getContext("2d");
    const hC = makeCanvas(size, size);
    const hc = hC.getContext("2d");
    const rC = makeCanvas(size, size);
    const rc = rC.getContext("2d");
    const rng = seeded(seedVal || 777);

    col.fillStyle = baseHex;
    col.fillRect(0, 0, size, size);
    hc.fillStyle = "#808080";
    hc.fillRect(0, 0, size, size);
    rc.fillStyle = "#3c3c3c"; // pintura barnizada brillante
    rc.fillRect(0, 0, size, size);

    // Franja racing deportiva
    col.fillStyle = accentHex || "#ffffff";
    col.fillRect(0, size * 0.44, size, size * 0.12);

    // Rayones finos aerodinámicos
    col.strokeStyle = "rgba(235, 242, 250, 0.28)";
    hc.strokeStyle = "#484848";
    rc.strokeStyle = "#b0b0b0";
    for (let i = 0; i < 42; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const len = 14 + rng() * 44;
      const ang = (rng() - 0.5) * 0.25;
      col.lineWidth = 0.8 + rng() * 0.8;
      col.beginPath();
      col.moveTo(x, y);
      col.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      col.stroke();

      hc.lineWidth = 1.2;
      hc.beginPath();
      hc.moveTo(x, y);
      hc.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      hc.stroke();

      rc.lineWidth = 1.4;
      rc.beginPath();
      rc.moveTo(x, y);
      rc.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      rc.stroke();
    }

    // Pintura saltada en los bordes (metal oscuro expuesto)
    for (let i = 0; i < 38; i++) {
      const edgeY = rng() < 0.5 ? rng() * 24 : size - rng() * 26;
      const x = rng() * size;
      const rw = 3 + rng() * 9;
      const rh = 2 + rng() * 5;
      col.fillStyle = "#2b3038";
      col.fillRect(x, edgeY, rw, rh);
      hc.fillStyle = "#2a2a2a";
      hc.fillRect(x, edgeY, rw, rh);
      rc.fillStyle = "#a8a8a8";
      rc.fillRect(x, edgeY, rw, rh);
    }

    // Suciedad de lluvia/asfalto en la parte baja
    const grime = col.createLinearGradient(0, size * 0.68, 0, size);
    grime.addColorStop(0, "rgba(20, 18, 16, 0)");
    grime.addColorStop(1, "rgba(22, 20, 18, 0.62)");
    col.fillStyle = grime;
    col.fillRect(0, size * 0.68, size, size * 0.32);

    const grimeR = rc.createLinearGradient(0, size * 0.68, 0, size);
    grimeR.addColorStop(0, "rgba(210,210,210,0)");
    grimeR.addColorStop(1, "rgba(235,235,235,0.85)");
    rc.fillStyle = grimeR;
    rc.fillRect(0, size * 0.68, size, size * 0.32);

    return {
      map: wrapTex(colC, true, 1, 1),
      normalMap: heightToNormalMap(hC, 1.5),
      roughnessMap: wrapTex(rC, false, 1, 1)
    };
  }

  // 4. Textura de Ventanas Iluminadas con marco oscuro (AO en marco + luz cálida HDR)
  function createWindowTexture() {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext("2d");
    // Marco oscuro (AO)
    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(0, 0, 128, 128);
    // Vidrio cálido con persianas
    const g = ctx.createLinearGradient(0, 8, 0, 120);
    g.addColorStop(0, "#fff4d2");
    g.addColorStop(0.55, "#ffd27d");
    g.addColorStop(1, "#e59a4c");
    ctx.fillStyle = g;
    ctx.fillRect(10, 10, 108, 108);
    // Divisiones de ventana
    ctx.fillStyle = "#181d26";
    ctx.fillRect(61, 8, 6, 112);
    ctx.fillRect(8, 61, 112, 6);
    // Líneas sutiles de cortina/persiana
    ctx.fillStyle = "rgba(30,22,12,0.16)";
    for (let y = 16; y < 116; y += 9) {
      ctx.fillRect(10, y, 108, 2);
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // 5. Textura de Letrero Neón (texto vertical/horizontal estilo cyberpunk chileno)
  function createNeonSignTexture(text, colorHex, bgHex) {
    const c = makeCanvas(256, 96);
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex || "#090d16";
    ctx.fillRect(0, 0, 256, 96);
    // Borde neón
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 84);
    // Texto brillante
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 14;
    ctx.font = "900 34px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 50);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // 6. Textura radial suave para halos volumétricos y sombra AO bajo autos
  function createSoftRadialTexture(innerColor, outerColor) {
    const c = makeCanvas(128, 128);
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.55, innerColor.replace(/[\d.]+\)$/, "0.35)"));
    g.addColorStop(1, outerColor);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // 7. PBR Roca / Corteza / Montaña Natural (sin ladrillos urbanos: estratos geológicos + grietas + rugosidad)
  function createNaturalRockPBR() {
    const size = 256;
    const colC = makeCanvas(size, size);
    const col = colC.getContext("2d");
    const hC = makeCanvas(size, size);
    const hc = hC.getContext("2d");
    const rC = makeCanvas(size, size);
    const rc = rC.getContext("2d");
    const rng = seeded(8123);

    col.fillStyle = "#b8bcc4";
    col.fillRect(0, 0, size, size);
    hc.fillStyle = "#808080";
    hc.fillRect(0, 0, size, size);
    rc.fillStyle = "#dcdcdc";
    rc.fillRect(0, 0, size, size);

    // Estratos naturales ondulados (mesetas de Atacama / roca cordillerana / corteza)
    for (let y = 0; y < size; y += 5) {
      const shade = 148 + Math.floor(rng() * 68);
      col.fillStyle = `rgba(${shade},${shade - 4},${shade - 8},0.55)`;
      col.fillRect(0, y, size, 4 + rng() * 5);

      const hv = 105 + Math.floor(rng() * 90);
      hc.fillStyle = `rgb(${hv},${hv},${hv})`;
      hc.fillRect(0, y, size, 3 + rng() * 4);
    }

    // Grietas e irregularidades minerales
    for (let i = 0; i < 95; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const rad = 5 + rng() * 22;
      const dark = rng() < 0.55;
      col.fillStyle = dark ? "rgba(38,36,34,0.22)" : "rgba(245,245,245,0.18)";
      col.beginPath();
      col.ellipse(x, y, rad, rad * (0.4 + rng() * 0.5), rng() * Math.PI, 0, Math.PI * 2);
      col.fill();

      hc.fillStyle = dark ? "rgba(55,55,55,0.45)" : "rgba(215,215,215,0.4)";
      hc.beginPath();
      hc.ellipse(x, y, rad * 0.85, rad * 0.4, rng() * Math.PI, 0, Math.PI * 2);
      hc.fill();

      rc.fillStyle = dark ? "rgba(245,245,245,0.5)" : "rgba(150,150,150,0.35)";
      rc.beginPath();
      rc.arc(x, y, rad * 0.7, 0, Math.PI * 2);
      rc.fill();
    }

    // Oclusión suave en la base
    const ao = col.createLinearGradient(0, size * 0.75, 0, size);
    ao.addColorStop(0, "rgba(0,0,0,0)");
    ao.addColorStop(1, "rgba(0,0,0,0.42)");
    col.fillStyle = ao;
    col.fillRect(0, size * 0.75, size, size * 0.25);

    return {
      map: wrapTex(colC, true, 1, 1),
      normalMap: heightToNormalMap(hC, 2.5),
      roughnessMap: wrapTex(rC, false, 1, 1)
    };
  }

  // 8. Cartel luminoso de curva F1 (Chevron amarillo/negro '>>>' o '<<<')
  function createChevronTexture(dir) {
    const c = makeCanvas(128, 64);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#11161f";
    ctx.fillRect(0, 0, 128, 64);
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 122, 58);

    ctx.fillStyle = "#facc15";
    for (let i = 0; i < 3; i++) {
      const cx = dir > 0 ? (24 + i * 34) : (104 - i * 34);
      const s = dir > 0 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(cx - 10 * s, 12);
      ctx.lineTo(cx + 4 * s, 12);
      ctx.lineTo(cx + 18 * s, 32);
      ctx.lineTo(cx + 4 * s, 52);
      ctx.lineTo(cx - 10 * s, 52);
      ctx.lineTo(cx + 4 * s, 32);
      ctx.closePath();
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // 9. Banner Gigante Luminoso del Pórtico de Largada y Meta F1
  function createFinishBannerTexture() {
    const c = makeCanvas(1024, 160);
    const ctx = c.getContext("2d");

    // Fondo carbono oscuro FIA
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, 1024, 160);

    // Bandera a cuadros en ambos extremos (160 px a cada lado)
    const sq = 26;
    for (let y = 12; y < 148; y += sq) {
      for (let x = 12; x < 168; x += sq) {
        const white = ((Math.floor(x / sq) + Math.floor(y / sq)) % 2) === 0;
        ctx.fillStyle = white ? "#f8fafc" : "#0f172a";
        ctx.fillRect(x, y, sq, Math.min(sq, 148 - y));
        ctx.fillRect(1024 - 12 - (x - 12) - sq, y, sq, Math.min(sq, 148 - y));
      }
    }

    // Franja superior roja F1 e inferior azul/blanca chilena
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(0, 0, 1024, 12);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(0, 148, 512, 12);
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(512, 148, 512, 12);

    // Marco interior dorado luminoso
    ctx.strokeStyle = "#facc15";
    ctx.lineWidth = 4;
    ctx.strokeRect(180, 18, 664, 124);

    // Texto principal estilo F1 Broadcast
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 44px Orbitron, sans-serif";
    ctx.fillText("GRAN PREMIO DE CHILE", 512, 62);

    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#facc15";
    ctx.font = "900 32px Orbitron, sans-serif";
    ctx.fillText("★  LARGADA  ·  META  ★", 512, 112);

    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  // 10. Textura vertical a cuadros blanco/negro para las torres del pórtico de Meta
  function createCheckeredPylonTexture() {
    const c = makeCanvas(128, 256);
    const ctx = c.getContext("2d");
    const sq = 32;
    for (let y = 0; y < 256; y += sq) {
      for (let x = 0; x < 128; x += sq) {
        const white = ((x / sq + y / sq) % 2) === 0;
        ctx.fillStyle = white ? "#f1f5f9" : "#0f172a";
        ctx.fillRect(x, y, sq, sq);
      }
    }
    // Borde rojo vertical F1
    ctx.fillStyle = "#ef4444";
    ctx.fillRect(0, 0, 10, 256);
    ctx.fillRect(118, 0, 10, 256);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.encoding = THREE.sRGBEncoding;
    return t;
  }

  window.F1Textures = {
    createFacadePBR,
    createRustMetalPBR,
    createCarPaintPBR,
    createWindowTexture,
    createNeonSignTexture,
    createSoftRadialTexture,
    createNaturalRockPBR,
    createChevronTexture,
    createFinishBannerTexture,
    createCheckeredPylonTexture
  };
})();
