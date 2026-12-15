// Generador procedural de texturas en Canvas 2D con paleta cálida estilo Animal Crossing
// Compatible con Android antiguo (no depende de ctx.roundRect nativo)

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fillRoundRect(ctx, x, y, w, h, r, fillStyle, strokeStyle = null, lineWidth = 3) {
  drawRoundedRectPath(ctx, x, y, w, h, r);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function drawCircle(ctx, x, y, r, fillStyle, strokeStyle = null, lineWidth = 2.5) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function drawStarShape(ctx, cx, cy, spikes, outerR, innerR, fillStyle, strokeStyle = null, lineWidth = 3) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i += 1) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
  if (fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }
  if (strokeStyle) {
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

function makeTex(scene, key, w, h, drawFn) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, w, h);
  drawFn(ctx, w, h);
  tex.refresh();
}

function generateTerrainTextures(scene) {
  // Baldosa de pasto suave y cálida (160x160)
  makeTex(scene, 'grass-tile', 160, 160, (ctx, w, h) => {
    ctx.fillStyle = '#84CC62';
    ctx.fillRect(0, 0, w, h);

    // Parches sutiles de pasto más claro
    const patches = [
      { x: 26, y: 28, rx: 18, ry: 12 },
      { x: 112, y: 42, rx: 22, ry: 13 },
      { x: 64, y: 114, rx: 20, ry: 12 },
      { x: 132, y: 128, rx: 16, ry: 10 },
    ];
    ctx.fillStyle = '#92D86F';
    patches.forEach((p) => {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Briznas suaves redondeadas
    ctx.strokeStyle = '#69B14A';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    const tufts = [
      [34, 86],
      [120, 92],
      [84, 34],
      [24, 138],
      [138, 22],
    ];
    tufts.forEach(([tx, ty]) => {
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty);
      ctx.lineTo(tx - 6, ty - 7);
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + 1, ty - 9);
      ctx.moveTo(tx + 4, ty);
      ctx.lineTo(tx + 7, ty - 6);
      ctx.stroke();
    });
  });

  // Flores decorativas pequeñas sobre el pasto
  makeTex(scene, 'flower-patch', 44, 44, (ctx) => {
    const flowers = [
      { x: 14, y: 16, c: '#FFF7AE' },
      { x: 30, y: 24, c: '#FFB3C6' },
      { x: 18, y: 31, c: '#FFFFFF' },
    ];
    flowers.forEach((f) => {
      for (let i = 0; i < 5; i += 1) {
        const a = (i * Math.PI * 2) / 5;
        drawCircle(ctx, f.x + Math.cos(a) * 4.5, f.y + Math.sin(a) * 4.5, 3, f.c);
      }
      drawCircle(ctx, f.x, f.y, 2.8, '#FFD43B');
    });
  });

  // Cerca de madera horizontal (64x36)
  makeTex(scene, 'fence-h', 64, 36, (ctx) => {
    fillRoundRect(ctx, 0, 12, 64, 7, 3, '#D89E68', '#7A4924', 2);
    fillRoundRect(ctx, 0, 23, 64, 7, 3, '#C78A54', '#7A4924', 2);
    fillRoundRect(ctx, 8, 4, 14, 30, 5, '#E2AA74', '#7A4924', 2.5);
    fillRoundRect(ctx, 42, 4, 14, 30, 5, '#E2AA74', '#7A4924', 2.5);
  });

  // Cerca de madera vertical (28x64)
  makeTex(scene, 'fence-v', 28, 64, (ctx) => {
    fillRoundRect(ctx, 9, 0, 10, 64, 4, '#C78A54', '#7A4924', 2);
    fillRoundRect(ctx, 5, 6, 18, 18, 6, '#E2AA74', '#7A4924', 2.5);
    fillRoundRect(ctx, 5, 40, 18, 18, 6, '#E2AA74', '#7A4924', 2.5);
  });

  // Árbol redondeado acogedor (116x130)
  makeTex(scene, 'tree-cozy', 116, 130, (ctx) => {
    // Sombra suelo
    ctx.fillStyle = 'rgba(42, 82, 34, 0.22)';
    ctx.beginPath();
    ctx.ellipse(58, 114, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tronco
    fillRoundRect(ctx, 46, 72, 24, 42, 8, '#A96B3E', '#693E1E', 3);

    // Copa frondosa
    drawCircle(ctx, 36, 58, 26, '#59A644', '#39732A', 3);
    drawCircle(ctx, 80, 58, 26, '#59A644', '#39732A', 3);
    drawCircle(ctx, 58, 42, 32, '#6CC050', '#39732A', 3);

    // Relleno interior sin costuras
    drawCircle(ctx, 38, 57, 23, '#67BA4C');
    drawCircle(ctx, 78, 57, 23, '#67BA4C');
    drawCircle(ctx, 58, 44, 29, '#76CB59');
    drawCircle(ctx, 48, 34, 15, '#8CE06B');

    // Manzanas / frutos rosados decorativos
    drawCircle(ctx, 40, 52, 5.5, '#FF7B7B', '#B33B3B', 1.8);
    drawCircle(ctx, 74, 54, 5.5, '#FF7B7B', '#B33B3B', 1.8);
    drawCircle(ctx, 58, 30, 5.5, '#FF7B7B', '#B33B3B', 1.8);
  });

  // Arbusto florido (70x56)
  makeTex(scene, 'bush-cozy', 70, 56, (ctx) => {
    ctx.fillStyle = 'rgba(42, 82, 34, 0.2)';
    ctx.beginPath();
    ctx.ellipse(35, 45, 28, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    drawCircle(ctx, 22, 30, 16, '#5FB347', '#3B782A', 2.8);
    drawCircle(ctx, 48, 30, 16, '#5FB347', '#3B782A', 2.8);
    drawCircle(ctx, 35, 23, 19, '#72C956', '#3B782A', 2.8);
    drawCircle(ctx, 24, 29, 13, '#72C956');
    drawCircle(ctx, 46, 29, 13, '#72C956');
    drawCircle(ctx, 35, 22, 16, '#84DC66');

    drawCircle(ctx, 22, 26, 4.5, '#FFE066', '#D49A1A', 1.5);
    drawCircle(ctx, 46, 28, 4.5, '#FFB5C5', '#C95A76', 1.5);
    drawCircle(ctx, 35, 16, 4.5, '#FFFFFF', '#D49A1A', 1.5);
  });
}

function generateStructureTextures(scene) {
  // Cabaña acogedora (224x186)
  makeTex(scene, 'cabin-cozy', 224, 186, (ctx) => {
    // Sombra suave
    ctx.fillStyle = 'rgba(42, 70, 30, 0.24)';
    drawRoundedRectPath(ctx, 18, 146, 188, 28, 14);
    ctx.fill();

    // Paredes crema
    fillRoundRect(ctx, 24, 72, 176, 94, 18, '#FFF3DA', '#704728', 4);
    // Zócalo inferior de madera
    fillRoundRect(ctx, 24, 140, 176, 26, 10, '#C78A54', '#704728', 3.5);

    // Chimenea ladrillo suave
    fillRoundRect(ctx, 148, 12, 32, 48, 7, '#DC765B', '#704728', 3.5);
    fillRoundRect(ctx, 144, 10, 40, 11, 5, '#E9947A', '#704728', 3);

    // Techo terracota redondeado estilo Animal Crossing
    ctx.beginPath();
    ctx.moveTo(10, 84);
    ctx.quadraticCurveTo(112, -2, 214, 84);
    ctx.quadraticCurveTo(216, 96, 202, 96);
    ctx.lineTo(22, 96);
    ctx.quadraticCurveTo(8, 96, 10, 84);
    ctx.closePath();
    ctx.fillStyle = '#E67954';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#704728';
    ctx.stroke();

    // Brillo de tejas
    ctx.strokeStyle = '#F29C7D';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(48, 66);
    ctx.quadraticCurveTo(112, 32, 176, 66);
    ctx.stroke();

    // Puerta acogedora
    fillRoundRect(ctx, 90, 104, 44, 62, 18, '#A96B3E', '#5D361C', 3.5);
    drawCircle(ctx, 124, 136, 4.5, '#FFD447', '#8F6314', 1.5);

    // Ventana luminosa con flores
    fillRoundRect(ctx, 40, 104, 36, 32, 8, '#9FE3FF', '#704728', 3);
    ctx.strokeStyle = '#704728';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(58, 104);
    ctx.lineTo(58, 136);
    ctx.moveTo(40, 120);
    ctx.lineTo(76, 120);
    ctx.stroke();
    fillRoundRect(ctx, 36, 134, 44, 10, 4, '#C68852', '#704728', 2);
    drawCircle(ctx, 46, 132, 4, '#FF7A9E');
    drawCircle(ctx, 58, 131, 4, '#FFE066');
    drawCircle(ctx, 70, 132, 4, '#FF7A9E');

    // Ventana derecha
    fillRoundRect(ctx, 148, 104, 36, 32, 8, '#9FE3FF', '#704728', 3);
    ctx.beginPath();
    ctx.moveTo(166, 104);
    ctx.lineTo(166, 136);
    ctx.moveTo(148, 120);
    ctx.lineTo(184, 120);
    ctx.stroke();
  });

  // Porche de madera junto a la cabaña (116x100)
  makeTex(scene, 'porch-deck', 116, 100, (ctx) => {
    ctx.fillStyle = 'rgba(42, 70, 30, 0.2)';
    drawRoundedRectPath(ctx, 6, 8, 106, 88, 14);
    ctx.fill();

    fillRoundRect(ctx, 4, 4, 106, 86, 14, '#DFAC78', '#7A4924', 3.5);
    ctx.strokeStyle = '#BC844F';
    ctx.lineWidth = 2.5;
    for (let y = 22; y < 80; y += 18) {
      ctx.beginPath();
      ctx.moveTo(8, y);
      ctx.lineTo(106, y);
      ctx.stroke();
    }
  });

  // Cama acogedora en el porche (78x68)
  makeTex(scene, 'bed-cozy', 78, 68, (ctx) => {
    ctx.fillStyle = 'rgba(60, 40, 20, 0.24)';
    drawRoundedRectPath(ctx, 6, 12, 66, 52, 12);
    ctx.fill();

    // Marco y cabecera de madera
    fillRoundRect(ctx, 6, 6, 66, 54, 12, '#B67747', '#61381B', 3.2);
    // Colchón crema
    fillRoundRect(ctx, 11, 13, 56, 41, 9, '#FFFDF7', '#8F6A4A', 2);
    // Almohada esponjosa
    fillRoundRect(ctx, 15, 16, 48, 14, 6, '#FFF1C9', '#C79B59', 2);
    // Cobija azul suave con estrellitas
    fillRoundRect(ctx, 11, 30, 56, 25, 8, '#66B2F0', '#3876A8', 2.5);
    drawStarShape(ctx, 26, 42, 5, 5.5, 2.5, '#FFE066');
    drawStarShape(ctx, 49, 43, 5, 4.5, 2.1, '#FFE066');
  });

  // Baúl de guardado cerrado (82x68)
  makeTex(scene, 'chest-closed', 82, 68, (ctx) => {
    ctx.fillStyle = 'rgba(40, 60, 25, 0.25)';
    ctx.beginPath();
    ctx.ellipse(41, 57, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    fillRoundRect(ctx, 8, 12, 66, 46, 12, '#C87E45', '#5C3317', 3.5);
    fillRoundRect(ctx, 8, 12, 66, 22, 10, '#DD9456', '#5C3317', 3);
    // Bandas doradas
    fillRoundRect(ctx, 17, 13, 8, 44, 3, '#F4C144', '#7A5210', 2);
    fillRoundRect(ctx, 57, 13, 8, 44, 3, '#F4C144', '#7A5210', 2);
    // Cerradura central
    fillRoundRect(ctx, 34, 27, 14, 14, 5, '#FFE066', '#7A5210', 2.4);
    drawCircle(ctx, 41, 34, 2.5, '#7A5210');
  });

  // Baúl abierto para animación breve al guardar (82x72)
  makeTex(scene, 'chest-open', 82, 72, (ctx) => {
    ctx.fillStyle = 'rgba(40, 60, 25, 0.25)';
    ctx.beginPath();
    ctx.ellipse(41, 61, 36, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tapa abierta arriba
    fillRoundRect(ctx, 8, 4, 66, 22, 10, '#DD9456', '#5C3317', 3);
    // Interior oscuro cálido
    fillRoundRect(ctx, 12, 24, 58, 16, 6, '#5E381E', '#3D2210', 2.5);
    // Base
    fillRoundRect(ctx, 8, 32, 66, 30, 10, '#C87E45', '#5C3317', 3.5);
    fillRoundRect(ctx, 17, 33, 8, 28, 3, '#F4C144', '#7A5210', 2);
    fillRoundRect(ctx, 57, 33, 8, 28, 3, '#F4C144', '#7A5210', 2);
  });
}

function generateFarmPlotTextures(scene) {
  const drawPlotBase = (ctx, isWet) => {
    ctx.fillStyle = 'rgba(42, 72, 28, 0.2)';
    drawRoundedRectPath(ctx, 6, 8, 98, 76, 18);
    ctx.fill();

    // Marco madera redondeado
    fillRoundRect(ctx, 4, 4, 98, 76, 18, '#B87C4C', '#6A3F1F', 3.5);
    // Tierra
    const soilColor = isWet ? '#6A4024' : '#C79665';
    const furrowColor = isWet ? '#522F18' : '#AF7E4E';
    fillRoundRect(ctx, 12, 12, 82, 60, 12, soilColor, '#7E4F2C', 2);

    ctx.strokeStyle = furrowColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    [26, 42, 58].forEach((y) => {
      ctx.beginPath();
      ctx.moveTo(22, y);
      ctx.lineTo(84, y);
      ctx.stroke();
    });

    if (isWet) {
      // Brillo húmedo suave
      ctx.fillStyle = 'rgba(132, 210, 246, 0.35)';
      drawCircle(ctx, 30, 24, 3.5, 'rgba(155, 224, 255, 0.45)');
      drawCircle(ctx, 76, 52, 3, 'rgba(155, 224, 255, 0.45)');
    }
  };

  makeTex(scene, 'plot-dry', 106, 86, (ctx) => drawPlotBase(ctx, false));
  makeTex(scene, 'plot-wet', 106, 86, (ctx) => drawPlotBase(ctx, true));

  // Etapa 0 vacía (transparente pequeño puntito indicador de surco)
  makeTex(scene, 'crop-seed', 64, 64, (ctx) => {
    drawCircle(ctx, 24, 42, 4, '#E8C58E', '#8C5B32', 1.8);
    drawCircle(ctx, 38, 45, 4, '#E8C58E', '#8C5B32', 1.8);
    drawCircle(ctx, 32, 36, 4, '#E8C58E', '#8C5B32', 1.8);
  });

  // Etapa 1: Brote verde alegre
  makeTex(scene, 'crop-sprout', 72, 72, (ctx) => {
    ctx.strokeStyle = '#3F8A36';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(36, 56);
    ctx.quadraticCurveTo(36, 40, 36, 30);
    ctx.stroke();

    ctx.save();
    ctx.translate(26, 34);
    ctx.rotate(-0.45);
    ctx.fillStyle = '#80DF5B';
    ctx.strokeStyle = '#367A2E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.translate(46, 34);
    ctx.rotate(0.45);
    ctx.fillStyle = '#94EE6E';
    ctx.strokeStyle = '#367A2E';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  // Etapa 2: Planta frondosa con capullos
  makeTex(scene, 'crop-plant', 76, 78, (ctx) => {
    drawCircle(ctx, 24, 48, 13, '#5EB947', '#357327', 2.5);
    drawCircle(ctx, 52, 48, 13, '#5EB947', '#357327', 2.5);
    drawCircle(ctx, 38, 38, 16, '#75D259', '#357327', 2.5);
    drawCircle(ctx, 25, 47, 10, '#75D259');
    drawCircle(ctx, 51, 47, 10, '#75D259');
    drawCircle(ctx, 38, 37, 13, '#8BE46C');

    // Capullitos amarillos
    drawCircle(ctx, 29, 34, 4.5, '#FFF099', '#C99824', 1.6);
    drawCircle(ctx, 47, 36, 4.5, '#FFF099', '#C99824', 1.6);
  });

  // Etapa 3a: Fresas cosechables
  makeTex(scene, 'crop-ripe-strawberry', 80, 82, (ctx) => {
    drawCircle(ctx, 25, 48, 14, '#59B444', '#336E26', 2.5);
    drawCircle(ctx, 55, 48, 14, '#59B444', '#336E26', 2.5);
    drawCircle(ctx, 40, 38, 17, '#70CE55', '#336E26', 2.5);
    drawCircle(ctx, 40, 38, 14, '#83DF67');

    const berries = [
      { x: 25, y: 50 },
      { x: 54, y: 49 },
      { x: 40, y: 37 },
    ];
    berries.forEach((b) => {
      ctx.fillStyle = '#FF4D6A';
      ctx.strokeStyle = '#991F36';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y - 4);
      ctx.quadraticCurveTo(b.x, b.y - 9, b.x + 8, b.y - 4);
      ctx.quadraticCurveTo(b.x + 7, b.y + 8, b.x, b.y + 10);
      ctx.quadraticCurveTo(b.x - 7, b.y + 8, b.x - 8, b.y - 4);
      ctx.fill();
      ctx.stroke();

      drawCircle(ctx, b.x - 2, b.y, 1.3, '#FFE885');
      drawCircle(ctx, b.x + 2, b.y + 2, 1.3, '#FFE885');
    });
  });

  // Etapa 3b: Girasol radiante
  makeTex(scene, 'crop-ripe-sunflower', 80, 88, (ctx) => {
    ctx.strokeStyle = '#438F36';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(40, 74);
    ctx.lineTo(40, 36);
    ctx.stroke();

    // Hojas laterales
    ctx.fillStyle = '#73CF55';
    ctx.strokeStyle = '#336E26';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(27, 58, 11, 6, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(53, 55, 11, 6, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pétalos
    for (let i = 0; i < 10; i += 1) {
      const a = (i * Math.PI * 2) / 10;
      const px = 40 + Math.cos(a) * 16;
      const py = 30 + Math.sin(a) * 16;
      drawCircle(ctx, px, py, 7.5, '#FFD93D', '#C98316', 1.8);
    }
    drawCircle(ctx, 40, 30, 12, '#8C522B', '#542D14', 2.5);
    drawCircle(ctx, 36, 28, 1.8, '#FFF5C0');
    drawCircle(ctx, 44, 28, 1.8, '#FFF5C0');
  });

  // Etapa 3c: Zanahorias jugosas
  makeTex(scene, 'crop-ripe-carrot', 80, 82, (ctx) => {
    const carrots = [
      { x: 26, y: 50, r: -0.15 },
      { x: 54, y: 50, r: 0.15 },
      { x: 40, y: 46, r: 0 },
    ];
    carrots.forEach((c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.r);

      // Penacho verde
      ctx.strokeStyle = '#47A33A';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(-6, -22);
      ctx.moveTo(0, -8);
      ctx.lineTo(0, -24);
      ctx.moveTo(0, -8);
      ctx.lineTo(6, -22);
      ctx.stroke();

      // Cuerpo naranja
      ctx.fillStyle = '#FF8A2B';
      ctx.strokeStyle = '#A64B0C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.quadraticCurveTo(0, -12, 8, -8);
      ctx.lineTo(2, 14);
      ctx.quadraticCurveTo(0, 17, -2, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
  });

  // Etapa 3d: Tomatitos brillantes
  makeTex(scene, 'crop-ripe-tomato', 80, 82, (ctx) => {
    drawCircle(ctx, 25, 48, 14, '#54AC41', '#316A25', 2.5);
    drawCircle(ctx, 55, 48, 14, '#54AC41', '#316A25', 2.5);
    drawCircle(ctx, 40, 36, 17, '#6BC652', '#316A25', 2.5);
    drawCircle(ctx, 40, 36, 14, '#7FD865');

    const tomatoes = [
      { x: 26, y: 48 },
      { x: 53, y: 46 },
      { x: 39, y: 34 },
    ];
    tomatoes.forEach((t) => {
      drawCircle(ctx, t.x, t.y, 9, '#FF473A', '#9E1F16', 2.2);
      drawCircle(ctx, t.x - 3, t.y - 3, 2.5, '#FFB3AD');
      drawCircle(ctx, t.x, t.y - 8, 2.5, '#3C8C30');
    });
  });
}

function generateClutterTextures(scene) {
  // Rama con hojitas
  makeTex(scene, 'clutter-branch', 52, 52, (ctx) => {
    ctx.strokeStyle = '#8F5832';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, 36);
    ctx.lineTo(40, 18);
    ctx.moveTo(24, 28);
    ctx.lineTo(30, 12);
    ctx.stroke();

    ctx.fillStyle = '#7FD657';
    ctx.strokeStyle = '#3A782C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(34, 12, 7, 4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(41, 22, 6, 3.8, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  // Hoja otoñal dorada
  makeTex(scene, 'clutter-leaf', 52, 52, (ctx) => {
    ctx.save();
    ctx.translate(26, 26);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#FFA43B';
    ctx.strokeStyle = '#9C4D10';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.quadraticCurveTo(16, -6, 12, 8);
    ctx.quadraticCurveTo(4, 15, 0, 14);
    ctx.quadraticCurveTo(-4, 15, -12, 8);
    ctx.quadraticCurveTo(-16, -6, 0, -16);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#B85E16';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(0, -11);
    ctx.stroke();
    ctx.restore();
  });

  // Patito de madera/goma amarillo
  makeTex(scene, 'clutter-duck', 52, 52, (ctx) => {
    // Cuerpo
    ctx.fillStyle = '#FFE047';
    ctx.strokeStyle = '#B87C14';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(25, 33, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Cabeza
    drawCircle(ctx, 32, 20, 9.5, '#FFE047', '#B87C14', 2.6);
    // Pico naranja
    ctx.fillStyle = '#FF7E29';
    ctx.strokeStyle = '#9E4208';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(42, 21, 5.5, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ojo
    drawCircle(ctx, 34, 18, 2, '#2C221E');
  });

  // Pelota colorida
  makeTex(scene, 'clutter-ball', 52, 52, (ctx) => {
    drawCircle(ctx, 26, 26, 17, '#FFFDF5', '#5C4636', 2.8);
    ctx.save();
    ctx.beginPath();
    ctx.arc(26, 26, 15.5, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#FF5C6C';
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.arc(26, 26, 18, -0.5, 1.6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#4DA6FF';
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.arc(26, 26, 18, 1.6, 3.7);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFD93D';
    ctx.beginPath();
    ctx.moveTo(26, 26);
    ctx.arc(26, 26, 18, 3.7, 5.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    drawCircle(ctx, 26, 26, 17, null, '#5C4636', 2.8);
    drawCircle(ctx, 21, 19, 4, 'rgba(255,255,255,0.65)');
  });

  // Piña de pino
  makeTex(scene, 'clutter-pinecone', 52, 52, (ctx) => {
    ctx.fillStyle = '#9B6036';
    ctx.strokeStyle = '#522E16';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(26, 27, 13, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#6B3D1D';
    ctx.lineWidth = 2;
    [-6, 1, 8].forEach((dy) => {
      ctx.beginPath();
      ctx.arc(26, 26 + dy, 9, 0.2, Math.PI - 0.2);
      ctx.stroke();
    });
  });

  // Cubo de madera con estrella
  makeTex(scene, 'clutter-block', 52, 52, (ctx) => {
    fillRoundRect(ctx, 11, 11, 30, 30, 7, '#64B5F6', '#2A5C8A', 2.8);
    drawStarShape(ctx, 26, 26, 5, 9, 4.2, '#FFE066', '#B37B12', 1.6);
  });
}

function generateJoaquinSprites(scene) {
  makeTex(scene, 'shadow-soft', 54, 24, (ctx) => {
    ctx.fillStyle = 'rgba(25, 50, 20, 0.28)';
    ctx.beginPath();
    ctx.ellipse(27, 12, 23, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  const drawJoaquin = (dir, step) => {
    makeTex(scene, `joaquin-${dir}-${step}`, 64, 78, (ctx) => {
      const bob = step === 1 ? -2.5 : 0;
      const footL = step === 1 ? 3 : -2;
      const footR = step === 1 ? -3 : 2;

      // Zapatitos marrones
      if (dir === 'side') {
        fillRoundRect(ctx, 22 + footL, 62, 13, 9, 4, '#6D4325', '#3D2210', 2);
        fillRoundRect(ctx, 30 + footR, 62, 13, 9, 4, '#6D4325', '#3D2210', 2);
      } else {
        fillRoundRect(ctx, 18, 62 + footL * 0.6, 12, 9, 4, '#6D4325', '#3D2210', 2);
        fillRoundRect(ctx, 34, 62 + footR * 0.6, 12, 9, 4, '#6D4325', '#3D2210', 2);
      }

      // Pantalón azul + suéter rojo tejido estilo "Mi Pobre Angelito"
      fillRoundRect(ctx, 19, 51 + bob, 26, 14, 6, '#4B7FB5', '#27496E', 2.4);
      fillRoundRect(ctx, 17, 39 + bob, 30, 17, 8, '#D32F2F', '#7F1D1D', 2.4);
      ctx.fillStyle = '#B71C1C';
      ctx.fillRect(19, 45 + bob, 26, 2.5);
      ctx.fillRect(19, 50 + bob, 26, 2.5);

      if (dir === 'down') {
        // Cuello blanco de camisa asomando sobre el suéter rojo
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#7F1D1D';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(23, 39 + bob);
        ctx.lineTo(41, 39 + bob);
        ctx.lineTo(36, 45 + bob);
        ctx.lineTo(32, 42 + bob);
        ctx.lineTo(28, 45 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (dir === 'side') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(31, 39 + bob);
        ctx.lineTo(41, 39 + bob);
        ctx.lineTo(37, 45 + bob);
        ctx.closePath();
        ctx.fill();
      }

      // Brazos con mangas del suéter rojo y manitos
      const armSwing = step === 1 ? 2.5 : -1.5;
      if (dir === 'side') {
        fillRoundRect(ctx, 27 + armSwing, 41 + bob, 11, 10, 4, '#D32F2F', '#7F1D1D', 2.0);
        fillRoundRect(ctx, 28 + armSwing, 49 + bob, 9, 7, 4, '#F2C7A2', '#7A4F33', 2.0);
      } else {
        fillRoundRect(ctx, 10, 41 + bob + armSwing * 0.5, 9, 10, 4, '#D32F2F', '#7F1D1D', 2.0);
        fillRoundRect(ctx, 10.5, 49 + bob + armSwing * 0.5, 8, 7, 4, '#F2C7A2', '#7A4F33', 2.0);
        fillRoundRect(ctx, 45, 41 + bob - armSwing * 0.5, 9, 10, 4, '#D32F2F', '#7F1D1D', 2.0);
        fillRoundRect(ctx, 45.5, 49 + bob - armSwing * 0.5, 8, 7, 4, '#F2C7A2', '#7A4F33', 2.0);
      }

      // Cabeza grande tierna estilo chibi
      fillRoundRect(ctx, 14, 11 + bob, 36, 32, 15, '#F4CBA6', '#7A4F33', 2.8);

      // Melena castaña dorada esponjosa y despeinada (sin boina, estilo "Mi Pobre Angelito")
      if (dir === 'up') {
        fillRoundRect(ctx, 13, 9 + bob, 38, 30, 14, '#C68B49', '#8C5826', 2.4);
        drawCircle(ctx, 23, 12 + bob, 7, '#C68B49');
        drawCircle(ctx, 36, 11 + bob, 7.5, '#C68B49');
        drawCircle(ctx, 30, 14 + bob, 8, '#E0AC69');
      } else if (dir === 'side') {
        fillRoundRect(ctx, 13, 9 + bob, 32, 15, 9, '#C68B49', '#8C5826', 2.2);
        fillRoundRect(ctx, 13, 15 + bob, 11, 14, 5, '#C68B49', '#8C5826', 2.0);
        // Flequillo despeinado al frente
        ctx.fillStyle = '#E0AC69';
        ctx.beginPath();
        ctx.moveTo(27, 10 + bob);
        ctx.quadraticCurveTo(42, 10 + bob, 47, 20 + bob);
        ctx.quadraticCurveTo(37, 19 + bob, 28, 17 + bob);
        ctx.closePath();
        ctx.fill();
      } else {
        fillRoundRect(ctx, 13, 8 + bob, 38, 14, 9, '#C68B49', '#8C5826', 2.2);
        // Mechones despeinados con flequillo lateral suave
        drawCircle(ctx, 22, 11 + bob, 5.5, '#C68B49');
        drawCircle(ctx, 33, 10 + bob, 6, '#C68B49');
        drawCircle(ctx, 43, 12 + bob, 5, '#C68B49');
        ctx.fillStyle = '#E0AC69';
        ctx.beginPath();
        ctx.moveTo(19, 13 + bob);
        ctx.quadraticCurveTo(30, 9 + bob, 44, 16 + bob);
        ctx.quadraticCurveTo(36, 21 + bob, 27, 18 + bob);
        ctx.quadraticCurveTo(22, 20 + bob, 19, 13 + bob);
        ctx.fill();
      }

      // Carita
      if (dir === 'down') {
        drawCircle(ctx, 24, 29 + bob, 3.3, '#1E1A18');
        drawCircle(ctx, 40, 29 + bob, 3.3, '#1E1A18');
        drawCircle(ctx, 25, 27.8 + bob, 1.1, '#FFFFFF');
        drawCircle(ctx, 41, 27.8 + bob, 1.1, '#FFFFFF');
        // Mejillas rosadas
        drawCircle(ctx, 20, 34 + bob, 3.4, 'rgba(255, 138, 138, 0.55)');
        drawCircle(ctx, 44, 34 + bob, 3.4, 'rgba(255, 138, 138, 0.55)');
        // Sonrisa alegre
        ctx.strokeStyle = '#7A4932';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(32, 33 + bob, 4.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
      } else if (dir === 'side') {
        drawCircle(ctx, 39, 29 + bob, 3.3, '#1E1A18');
        drawCircle(ctx, 40, 27.8 + bob, 1.1, '#FFFFFF');
        drawCircle(ctx, 36, 34 + bob, 3.3, 'rgba(255, 138, 138, 0.55)');
        ctx.strokeStyle = '#7A4932';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(39, 34 + bob, 4, 0.1, 1.3);
        ctx.stroke();
      }
    });
  };

  const drawIgnacio = (dir, step) => {
    makeTex(scene, `ignacio-${dir}-${step}`, 64, 78, (ctx) => {
      const bob = step === 1 ? -2.5 : 0;
      const footL = step === 1 ? 3 : -2;
      const footR = step === 1 ? -3 : 2;

      // Zapatillas oscuras
      if (dir === 'side') {
        fillRoundRect(ctx, 22 + footL, 62, 13, 9, 4, '#2B3A4A', '#111827', 2);
        fillRoundRect(ctx, 30 + footR, 62, 13, 9, 4, '#2B3A4A', '#111827', 2);
      } else {
        fillRoundRect(ctx, 18, 62 + footL * 0.6, 12, 9, 4, '#2B3A4A', '#111827', 2);
        fillRoundRect(ctx, 34, 62 + footR * 0.6, 12, 9, 4, '#2B3A4A', '#111827', 2);
      }

      // Pantalón oscuro + chaqueta amarilla con capucha estilo Funko Pop Ignacio
      fillRoundRect(ctx, 19, 51 + bob, 26, 14, 6, '#2B3A4A', '#111827', 2.4);
      fillRoundRect(ctx, 17, 39 + bob, 30, 17, 8, '#F5A623', '#9A5B00', 2.4);
      // Cuello de capucha naranja/dorado
      fillRoundRect(ctx, 21, 37 + bob, 22, 7, 4, '#D98200', '#9A5B00', 1.8);

      // Brazos chaqueta amarilla y manitos
      const armSwing = step === 1 ? 2.5 : -1.5;
      if (dir === 'side') {
        fillRoundRect(ctx, 27 + armSwing, 41 + bob, 11, 10, 4, '#F5A623', '#9A5B00', 2.0);
        fillRoundRect(ctx, 28 + armSwing, 49 + bob, 9, 7, 4, '#F2C7A2', '#7A4F33', 2.0);
      } else {
        fillRoundRect(ctx, 10, 41 + bob + armSwing * 0.5, 9, 10, 4, '#F5A623', '#9A5B00', 2.0);
        fillRoundRect(ctx, 10.5, 49 + bob + armSwing * 0.5, 8, 7, 4, '#F2C7A2', '#7A4F33', 2.0);
        fillRoundRect(ctx, 45, 41 + bob - armSwing * 0.5, 9, 10, 4, '#F5A623', '#9A5B00', 2.0);
        fillRoundRect(ctx, 45.5, 49 + bob - armSwing * 0.5, 8, 7, 4, '#F2C7A2', '#7A4F33', 2.0);
      }

      // Cabeza grande estilo Funko/chibi
      fillRoundRect(ctx, 14, 11 + bob, 36, 32, 15, '#F4CBA6', '#7A4F33', 2.8);

      // Cabello corto oscuro
      if (dir === 'up') {
        fillRoundRect(ctx, 14, 10 + bob, 36, 29, 14, '#2B211E', '#181210', 2.4);
      } else if (dir === 'side') {
        fillRoundRect(ctx, 14, 9 + bob, 31, 14, 9, '#2B211E', '#181210', 2.2);
      } else {
        fillRoundRect(ctx, 14, 9 + bob, 36, 13, 8, '#2B211E', '#181210', 2.2);
      }

      // Lentes de sol sobre la cabeza
      if (dir === 'side') {
        fillRoundRect(ctx, 24, 5 + bob, 20, 6, 2.5, '#181818', '#000000', 1.4);
        ctx.fillStyle = '#546E7A';
        ctx.fillRect(34, 6.5 + bob, 8, 3);
      } else {
        fillRoundRect(ctx, 18, 5 + bob, 28, 6, 2.5, '#181818', '#000000', 1.4);
        ctx.fillStyle = '#546E7A';
        ctx.fillRect(20, 6.5 + bob, 10, 3);
        ctx.fillRect(34, 6.5 + bob, 10, 3);
      }

      // Carita con barba sutil
      if (dir === 'down') {
        ctx.fillStyle = 'rgba(60, 45, 38, 0.25)';
        drawRoundedRectPath(ctx, 18, 31 + bob, 28, 10, 5);
        ctx.fill();
        drawCircle(ctx, 24, 28 + bob, 3.3, '#1E1A18');
        drawCircle(ctx, 40, 28 + bob, 3.3, '#1E1A18');
        drawCircle(ctx, 25, 26.8 + bob, 1.1, '#FFFFFF');
        drawCircle(ctx, 41, 26.8 + bob, 1.1, '#FFFFFF');
        ctx.strokeStyle = '#7A4932';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(32, 33 + bob, 4.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
      } else if (dir === 'side') {
        ctx.fillStyle = 'rgba(60, 45, 38, 0.25)';
        drawRoundedRectPath(ctx, 28, 31 + bob, 18, 10, 5);
        ctx.fill();
        drawCircle(ctx, 39, 28 + bob, 3.3, '#1E1A18');
        drawCircle(ctx, 40, 26.8 + bob, 1.1, '#FFFFFF');
        ctx.strokeStyle = '#7A4932';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(39, 34 + bob, 4, 0.1, 1.3);
        ctx.stroke();
      }
    });
  };

  ['down', 'up', 'side'].forEach((dir) => {
    drawJoaquin(dir, 0);
    drawJoaquin(dir, 1);
    drawIgnacio(dir, 0);
    drawIgnacio(dir, 1);
  });
}

function generateFxAndIcons(scene) {
  // Aro brillante de proximidad
  makeTex(scene, 'glow-ring', 120, 92, (ctx) => {
    ctx.strokeStyle = 'rgba(255, 232, 102, 0.45)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(60, 46, 48, 34, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFE047';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(60, 46, 48, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Burbuja flotante
  makeTex(scene, 'bubble-bg', 66, 72, (ctx) => {
    fillRoundRect(ctx, 5, 4, 56, 52, 18, '#FFFDF5', '#7A5134', 3.5);
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#7A5134';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(25, 54);
    ctx.lineTo(33, 66);
    ctx.lineTo(41, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Limpiar línea interna de unión
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(24, 51, 18, 6);
  });

  // Gotita de agua
  makeTex(scene, 'droplet', 20, 26, (ctx) => {
    ctx.fillStyle = '#58C4F6';
    ctx.strokeStyle = '#1D74A8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 2);
    ctx.quadraticCurveTo(18, 12, 16, 18);
    ctx.arc(10, 17, 6.5, 0, Math.PI);
    ctx.quadraticCurveTo(2, 12, 10, 2);
    ctx.fill();
    ctx.stroke();
  });

  // Destello dorado
  makeTex(scene, 'sparkle', 32, 32, (ctx) => {
    drawStarShape(ctx, 16, 16, 4, 13, 4.5, '#FFE866', '#E59B1A', 2);
  });

  // Estrella gigante de celebración
  makeTex(scene, 'big-star', 164, 164, (ctx) => {
    drawCircle(ctx, 82, 82, 74, 'rgba(255, 224, 102, 0.25)');
    drawStarShape(ctx, 82, 82, 5, 68, 32, '#FFD43B', '#A66308', 6);
    drawStarShape(ctx, 82, 82, 5, 46, 22, '#FFE87A');
    // Caritas tierna en la estrella
    drawCircle(ctx, 68, 76, 5, '#7A4208');
    drawCircle(ctx, 96, 76, 5, '#7A4208');
    ctx.strokeStyle = '#7A4208';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(82, 84, 10, 0.2, Math.PI - 0.2);
    ctx.stroke();
  });

  // Luna de descanso
  makeTex(scene, 'icon-moon', 64, 64, (ctx) => {
    drawCircle(ctx, 32, 32, 22, '#FFE066', '#B37812', 3);
    ctx.globalCompositeOperation = 'destination-out';
    drawCircle(ctx, 41, 24, 17, '#000000');
    ctx.globalCompositeOperation = 'source-over';
    drawStarShape(ctx, 45, 20, 4, 6, 2.2, '#FFF6B3');
  });

  // Sol cálido
  makeTex(scene, 'icon-sun', 64, 64, (ctx) => {
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4;
      ctx.strokeStyle = '#FFA928';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(32 + Math.cos(a) * 18, 32 + Math.sin(a) * 18);
      ctx.lineTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26);
      ctx.stroke();
    }
    drawCircle(ctx, 32, 32, 15, '#FFD93D', '#D97B12', 3);
  });

  // Estrella pequeña HUD
  makeTex(scene, 'icon-star', 64, 64, (ctx) => {
    drawStarShape(ctx, 32, 33, 5, 24, 11, '#FFD43B', '#A8640B', 3.2);
    drawCircle(ctx, 25, 25, 3, '#FFF6B3');
  });

  // Icono Regadera (64x64)
  const drawCan = (ctx) => {
    // Asa superior y trasera
    ctx.strokeStyle = '#1E709E';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(22, 34, 11, Math.PI * 0.65, Math.PI * 1.9);
    ctx.stroke();

    // Pico regador
    ctx.strokeStyle = '#1E709E';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(40, 38);
    ctx.lineTo(54, 24);
    ctx.stroke();
    drawCircle(ctx, 55, 23, 5, '#FFD43B', '#1E709E', 2);

    // Cuerpo de la regadera
    fillRoundRect(ctx, 18, 28, 26, 22, 7, '#4DBDF2', '#1E709E', 3);
    // Gotita
    drawCircle(ctx, 54, 38, 3.5, '#99E6FF', '#1E709E', 1.6);
  };
  makeTex(scene, 'icon-water', 64, 64, drawCan);
  makeTex(scene, 'icon-can', 64, 64, drawCan);

  // Icono Mano para recoger (64x64)
  makeTex(scene, 'icon-pickup', 64, 64, (ctx) => {
    // Palma cálida
    fillRoundRect(ctx, 20, 28, 24, 22, 9, '#F7C9A4', '#7A4928', 3);
    // Dedos redondeados
    [20, 27, 34, 41].forEach((fx, i) => {
      const h = i === 1 || i === 2 ? 17 : 14;
      fillRoundRect(ctx, fx, 28 - h + 4, 6.5, h, 3.2, '#F7C9A4', '#7A4928', 2.4);
    });
    // Pulgar
    fillRoundRect(ctx, 13, 33, 10, 7, 3.5, '#F7C9A4', '#7A4928', 2.4);
  });

  // Icono Caja / Baúl para guardar (64x64)
  const drawChestIcon = (ctx) => {
    fillRoundRect(ctx, 12, 20, 40, 28, 8, '#CF8448', '#5E3418', 3);
    fillRoundRect(ctx, 12, 20, 40, 12, 6, '#E49C5C', '#5E3418', 2.5);
    fillRoundRect(ctx, 28, 28, 8, 9, 3, '#FFE066', '#7A5210', 2);
  };
  makeTex(scene, 'icon-store', 64, 64, (ctx) => {
    drawChestIcon(ctx);
    // Flecha verde hacia abajo encima
    ctx.fillStyle = '#5FD352';
    ctx.strokeStyle = '#2A6E23';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(28, 6);
    ctx.lineTo(36, 6);
    ctx.lineTo(36, 13);
    ctx.lineTo(41, 13);
    ctx.lineTo(32, 22);
    ctx.lineTo(23, 13);
    ctx.lineTo(28, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });
  makeTex(scene, 'icon-chest', 64, 64, drawChestIcon);

  // Icono Dormir / Cama (64x64)
  makeTex(scene, 'icon-sleep', 64, 64, (ctx) => {
    // Cama estilizada + luna
    fillRoundRect(ctx, 10, 34, 44, 16, 6, '#B87B49', '#5E3418', 2.5);
    fillRoundRect(ctx, 13, 30, 14, 9, 4, '#FFFDF5', '#8C6239', 2);
    fillRoundRect(ctx, 26, 30, 25, 14, 5, '#66B2F0', '#2E699B', 2.2);
    // Lunita arriba
    drawCircle(ctx, 44, 16, 9, '#FFE066', '#B37812', 2);
    ctx.fillStyle = '#FFE066';
    drawCircle(ctx, 24, 18, 3, '#FFE066');
  });

  // Icono Cosechar fruto maduro (64x64)
  makeTex(scene, 'icon-harvest', 64, 64, (ctx) => {
    // Canasta cálida + fruto
    fillRoundRect(ctx, 14, 30, 36, 22, 8, '#D9965B', '#6D4123', 3);
    drawCircle(ctx, 27, 26, 9, '#FF5263', '#9E1F2D', 2.5);
    drawCircle(ctx, 39, 25, 8.5, '#FFD43B', '#B37812', 2.5);
    drawStarShape(ctx, 47, 15, 4, 7, 2.5, '#FFF599', '#C98914', 1.5);
  });

  // Icono Idle (botón en reposo amigable: manita suave)
  makeTex(scene, 'icon-idle', 64, 64, (ctx) => {
    drawCircle(ctx, 32, 32, 16, 'rgba(255, 255, 255, 0.35)', 'rgba(255,255,255,0.65)', 3);
    drawStarShape(ctx, 32, 32, 4, 10, 4, 'rgba(255,255,255,0.85)');
  });

  // Checkmark verde
  makeTex(scene, 'icon-check', 32, 32, (ctx) => {
    drawCircle(ctx, 16, 16, 13, '#52C448', '#256B1F', 2.5);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(10, 16);
    ctx.lineTo(14.5, 20.5);
    ctx.lineTo(22.5, 11.5);
    ctx.stroke();
  });

  // Botones utilitarios HUD (Sonido, Pantalla Completa, Home)
  makeTex(scene, 'icon-sound-on', 44, 44, (ctx) => {
    ctx.fillStyle = '#5E3A24';
    ctx.beginPath();
    ctx.moveTo(10, 17);
    ctx.lineTo(18, 17);
    ctx.lineTo(27, 10);
    ctx.lineTo(27, 34);
    ctx.lineTo(18, 27);
    ctx.lineTo(10, 27);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5E3A24';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(28, 22, 6, -0.8, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(28, 22, 11, -0.8, 0.8);
    ctx.stroke();
  });

  makeTex(scene, 'icon-sound-off', 44, 44, (ctx) => {
    ctx.fillStyle = '#8C7A6B';
    ctx.beginPath();
    ctx.moveTo(10, 17);
    ctx.lineTo(18, 17);
    ctx.lineTo(27, 10);
    ctx.lineTo(27, 34);
    ctx.lineTo(18, 27);
    ctx.lineTo(10, 27);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#D9534F';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(31, 16);
    ctx.lineTo(39, 28);
    ctx.moveTo(39, 16);
    ctx.lineTo(31, 28);
    ctx.stroke();
  });

  makeTex(scene, 'icon-fullscreen', 44, 44, (ctx) => {
    ctx.strokeStyle = '#5E3A24';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // 4 esquinas
    ctx.beginPath();
    ctx.moveTo(10, 17); ctx.lineTo(10, 10); ctx.lineTo(17, 10);
    ctx.moveTo(27, 10); ctx.lineTo(34, 10); ctx.lineTo(34, 17);
    ctx.moveTo(34, 27); ctx.lineTo(34, 34); ctx.lineTo(27, 34);
    ctx.moveTo(17, 34); ctx.lineTo(10, 34); ctx.lineTo(10, 27);
    ctx.stroke();
  });

  makeTex(scene, 'icon-lock-off', 44, 44, (ctx) => {
    // Candado abierto (orientación libre)
    ctx.strokeStyle = '#5E3A24';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(24, 15, 6.5, Math.PI, Math.PI * 1.92);
    ctx.stroke();
    fillRoundRect(ctx, 13, 19, 18, 15, 4, '#EFE2C6', '#5E3A24', 2.8);
    drawCircle(ctx, 22, 26.5, 2.3, '#5E3A24');
  });

  makeTex(scene, 'icon-lock-on', 44, 44, (ctx) => {
    // Candado cerrado dorado (orientación bloqueada)
    ctx.strokeStyle = '#5E3A24';
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(22, 16, 6.5, Math.PI, 0);
    ctx.lineTo(28.5, 20);
    ctx.moveTo(15.5, 16);
    ctx.lineTo(15.5, 20);
    ctx.stroke();
    fillRoundRect(ctx, 12.5, 19.5, 19, 15, 4, '#FFD447', '#5E3A24', 2.8);
    drawCircle(ctx, 22, 27, 2.5, '#5E3A24');
  });

  makeTex(scene, 'icon-home', 44, 44, (ctx) => {
    ctx.fillStyle = '#E67954';
    ctx.strokeStyle = '#5E3A24';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(22, 8);
    ctx.lineTo(37, 21);
    ctx.lineTo(7, 21);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillRoundRect(ctx, 12, 21, 20, 14, 3, '#FFF3DA', '#5E3A24', 2.6);
    fillRoundRect(ctx, 19, 26, 6, 9, 2, '#A96B3E');
  });
}

export function generateAllTextures(scene) {
  generateTerrainTextures(scene);
  generateStructureTextures(scene);
  generateFarmPlotTextures(scene);
  generateClutterTextures(scene);
  generateJoaquinSprites(scene);
  generateFxAndIcons(scene);
}
