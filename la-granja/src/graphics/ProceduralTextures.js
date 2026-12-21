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
  // Aro brillante de proximidad (dorado de alto contraste)
  makeTex(scene, 'glow-ring', 140, 106, (ctx) => {
    ctx.strokeStyle = 'rgba(255, 232, 82, 0.50)';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.ellipse(70, 53, 54, 37, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(68, 38, 12, 0.55)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(70, 53, 54, 37, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFE642';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(70, 53, 54, 37, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFCE6';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(70, 53, 47, 31, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Aro de destino de alto contraste (base blanca para teñir con .setTint)
  makeTex(scene, 'target-ring', 168, 128, (ctx) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.50)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.ellipse(84, 64, 62, 42, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.beginPath();
    ctx.ellipse(84, 64, 58, 39, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(34, 20, 8, 0.65)';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.ellipse(84, 64, 60, 41, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.ellipse(84, 64, 60, 41, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(84, 64, 46, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  });

  // Onda expansiva secundaria para el faro de destino
  makeTex(scene, 'target-ripple', 168, 128, (ctx) => {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(84, 64, 60, 41, 0, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Flecha gruesa flotante hacia abajo sobre el destino
  makeTex(scene, 'guide-arrow', 50, 54, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2B1A0E';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(17, 6);
    ctx.lineTo(33, 6);
    ctx.lineTo(33, 24);
    ctx.lineTo(42, 24);
    ctx.lineTo(25, 47);
    ctx.lineTo(8, 24);
    ctx.lineTo(17, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(20, 9, 10, 4);
  });

  // Flecha brújula direccional (apunta a la derecha en ángulo 0)
  makeTex(scene, 'compass-arrow', 44, 44, (ctx) => {
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#2B1A0E';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(8, 10);
    ctx.lineTo(38, 22);
    ctx.lineTo(8, 34);
    ctx.lineTo(15, 22);
    ctx.closePath();
    ctx.fill();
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

function generateExpandedFarmTextures(scene) {
  // Brillo cálido de ventana al anochecer
  makeTex(scene, 'cabin-window-glow', 36, 32, (ctx) => {
    fillRoundRect(ctx, 2, 2, 32, 28, 6, '#FFE57F', '#704728', 2.5);
    ctx.strokeStyle = '#704728';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(18, 2);
    ctx.lineTo(18, 30);
    ctx.moveTo(2, 16);
    ctx.lineTo(34, 16);
    ctx.stroke();
  });

  // Pozo de agua acogedor (88x92)
  makeTex(scene, 'well-cozy', 88, 92, (ctx) => {
    ctx.fillStyle = 'rgba(40, 62, 28, 0.24)';
    ctx.beginPath();
    ctx.ellipse(44, 78, 36, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base circular de piedra
    fillRoundRect(ctx, 14, 44, 60, 34, 14, '#B5B8BE', '#5E6168', 3.2);
    drawCircle(ctx, 44, 46, 28, '#C8CBD0', '#5E6168', 3);
    drawCircle(ctx, 44, 46, 20, '#4CB6EB', '#296E96', 2.5);
    drawCircle(ctx, 38, 42, 4, 'rgba(255,255,255,0.65)');

    // Postes y techito de madera
    fillRoundRect(ctx, 18, 16, 8, 32, 3, '#A96B3E', '#5E361C', 2.5);
    fillRoundRect(ctx, 62, 16, 8, 32, 3, '#A96B3E', '#5E361C', 2.5);
    ctx.beginPath();
    ctx.moveTo(8, 24);
    ctx.quadraticCurveTo(44, -2, 80, 24);
    ctx.closePath();
    ctx.fillStyle = '#E67954';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = '#6D4123';
    ctx.stroke();

    // Cubeta colgada
    ctx.strokeStyle = '#6D4123';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(44, 24);
    ctx.lineTo(44, 34);
    ctx.stroke();
    fillRoundRect(ctx, 38, 33, 12, 11, 3, '#C68B59', '#5E361C', 2);
  });

  // Caja de zanahorias para el conejo (76x60)
  makeTex(scene, 'feed-box', 76, 60, (ctx) => {
    ctx.fillStyle = 'rgba(40, 60, 25, 0.22)';
    ctx.beginPath();
    ctx.ellipse(38, 50, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Zanahorias asomando
    [22, 38, 54].forEach((cx, i) => {
      ctx.save();
      ctx.translate(cx, 20 + (i === 1 ? -3 : 0));
      ctx.strokeStyle = '#47A33A';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -2);
      ctx.lineTo(-4, -12);
      ctx.moveTo(0, -2);
      ctx.lineTo(4, -12);
      ctx.stroke();
      ctx.fillStyle = '#FF8A2B';
      ctx.strokeStyle = '#9C450B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 4, 7, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    fillRoundRect(ctx, 10, 24, 56, 28, 8, '#D4955A', '#6D4123', 3.2);
    ctx.strokeStyle = '#8F572D';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(12, 38);
    ctx.lineTo(64, 38);
    ctx.stroke();
  });

  // Canasta de cosecha (76x60)
  makeTex(scene, 'harvest-basket', 76, 60, (ctx) => {
    ctx.fillStyle = 'rgba(40, 60, 25, 0.22)';
    ctx.beginPath();
    ctx.ellipse(38, 50, 32, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Asa
    ctx.strokeStyle = '#7A4924';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(38, 25, 22, Math.PI, 0);
    ctx.stroke();

    // Cuerpo tejido
    fillRoundRect(ctx, 12, 23, 52, 29, 12, '#DFAA6E', '#6D4123', 3.2);
    fillRoundRect(ctx, 10, 20, 56, 9, 5, '#EEBD82', '#6D4123', 2.6);
    ctx.strokeStyle = '#B87E45';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 29);
    ctx.lineTo(22, 50);
    ctx.moveTo(38, 29);
    ctx.lineTo(38, 50);
    ctx.moveTo(54, 29);
    ctx.lineTo(54, 50);
    ctx.stroke();
  });

  // Manzanos sacudibles (124x136)
  const drawAppleTree = (key, withApples) => {
    makeTex(scene, key, 124, 136, (ctx) => {
      ctx.fillStyle = 'rgba(42, 82, 34, 0.22)';
      ctx.beginPath();
      ctx.ellipse(62, 118, 40, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      fillRoundRect(ctx, 49, 74, 26, 44, 9, '#A96B3E', '#693E1E', 3);

      drawCircle(ctx, 38, 60, 27, '#58A844', '#39732A', 3);
      drawCircle(ctx, 86, 60, 27, '#58A844', '#39732A', 3);
      drawCircle(ctx, 62, 42, 33, '#6BC250', '#39732A', 3);
      drawCircle(ctx, 40, 59, 24, '#67BA4C');
      drawCircle(ctx, 84, 59, 24, '#67BA4C');
      drawCircle(ctx, 62, 43, 30, '#78CE5B');

      if (withApples) {
        const apples = [
          [38, 56],
          [62, 32],
          [85, 56],
          [52, 66],
          [75, 42],
        ];
        apples.forEach(([ax, ay]) => {
          drawCircle(ctx, ax, ay, 7.5, '#FF4747', '#8F1919', 2);
          drawCircle(ctx, ax - 2, ay - 2.5, 2, '#FFB3B3');
        });
      }
    });
  };
  drawAppleTree('tree-apple-full', true);
  drawAppleTree('tree-apple-empty', false);

  // Ítems que Joaquín puede llevar sobre la cabeza
  makeTex(scene, 'item-apple', 48, 48, (ctx) => {
    ctx.strokeStyle = '#6D4123';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, 14);
    ctx.lineTo(26, 8);
    ctx.stroke();
    drawCircle(ctx, 29, 10, 4, '#6FD155', '#2E6E22', 1.6);
    drawCircle(ctx, 24, 27, 13, '#FF4747', '#8F1919', 2.6);
    drawCircle(ctx, 19, 22, 3.5, '#FFB3B3');
  });

  makeTex(scene, 'item-carrot-food', 48, 48, (ctx) => {
    ctx.save();
    ctx.translate(24, 26);
    ctx.rotate(-0.45);
    ctx.strokeStyle = '#47A33A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-5, -20);
    ctx.moveTo(0, -10);
    ctx.lineTo(0, -21);
    ctx.moveTo(0, -10);
    ctx.lineTo(5, -20);
    ctx.stroke();

    ctx.fillStyle = '#FF8A2B';
    ctx.strokeStyle = '#9C450B';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, -10);
    ctx.quadraticCurveTo(0, -14, 7, -10);
    ctx.lineTo(2, 14);
    ctx.quadraticCurveTo(0, 17, -2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });

  makeTex(scene, 'item-harvest-strawberry', 48, 48, (ctx) => {
    ctx.fillStyle = '#FF4D6A';
    ctx.strokeStyle = '#991F36';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(13, 18);
    ctx.quadraticCurveTo(24, 11, 35, 18);
    ctx.quadraticCurveTo(33, 35, 24, 38);
    ctx.quadraticCurveTo(15, 35, 13, 18);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 24, 13, 4.5, '#59B444', '#336E26', 1.8);
    drawCircle(ctx, 20, 24, 1.5, '#FFE885');
    drawCircle(ctx, 28, 26, 1.5, '#FFE885');
  });

  makeTex(scene, 'item-harvest-sunflower', 48, 48, (ctx) => {
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8;
      drawCircle(ctx, 24 + Math.cos(a) * 11, 24 + Math.sin(a) * 11, 5.5, '#FFD93D', '#C98316', 1.5);
    }
    drawCircle(ctx, 24, 24, 8.5, '#8C522B', '#542D14', 2);
  });

  makeTex(scene, 'item-harvest-carrot', 48, 48, (ctx) => {
    ctx.strokeStyle = '#47A33A';
    ctx.lineWidth = 3.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(24, 16);
    ctx.lineTo(19, 7);
    ctx.moveTo(24, 16);
    ctx.lineTo(29, 7);
    ctx.stroke();
    ctx.fillStyle = '#FF8A2B';
    ctx.strokeStyle = '#9C450B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(16, 16);
    ctx.lineTo(32, 16);
    ctx.lineTo(25, 40);
    ctx.lineTo(23, 40);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'item-harvest-tomato', 48, 48, (ctx) => {
    drawCircle(ctx, 24, 26, 13, '#FF473A', '#9E1F16', 2.6);
    drawCircle(ctx, 20, 21, 3.2, '#FFB3AD');
    drawCircle(ctx, 24, 13, 3.5, '#3C8C30');
  });

  // Gallinita feliz (2 frames)
  [0, 1].forEach((frame) => {
    makeTex(scene, `animal-hen-${frame}`, 56, 56, (ctx) => {
      const bob = frame === 1 ? -3 : 0;
      ctx.fillStyle = 'rgba(30, 55, 22, 0.22)';
      ctx.beginPath();
      ctx.ellipse(28, 48, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Patitas
      ctx.strokeStyle = '#E67E22';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(23, 40);
      ctx.lineTo(23, 47);
      ctx.moveTo(33, 40);
      ctx.lineTo(33, 47);
      ctx.stroke();

      // Cresta roja
      drawCircle(ctx, 24, 12 + bob, 4.5, '#FF4757', '#9E1F2D', 1.8);
      drawCircle(ctx, 30, 11 + bob, 5, '#FF4757', '#9E1F2D', 1.8);

      // Cuerpo gordito
      ctx.fillStyle = '#FFFDF5';
      ctx.strokeStyle = '#8C6E54';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(28, 30 + bob, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Ala
      ctx.fillStyle = '#F2E5CE';
      ctx.beginPath();
      ctx.ellipse(23, 30 + bob + (frame === 1 ? -2 : 0), 8, 5.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pico + ojito
      ctx.fillStyle = '#FFA502';
      ctx.beginPath();
      ctx.moveTo(42, 24 + bob);
      ctx.lineTo(49, 27 + bob);
      ctx.lineTo(42, 30 + bob);
      ctx.closePath();
      ctx.fill();
      drawCircle(ctx, 36, 23 + bob, 2.3, '#1E1A18');
    });
  });

  // Ovejita esponjosa (2 frames)
  [0, 1].forEach((frame) => {
    makeTex(scene, `animal-sheep-${frame}`, 66, 58, (ctx) => {
      const bob = frame === 1 ? -3 : 0;
      ctx.fillStyle = 'rgba(30, 55, 22, 0.22)';
      ctx.beginPath();
      ctx.ellipse(33, 50, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      fillRoundRect(ctx, 21, 38, 6, 11, 2.5, '#4A3B32');
      fillRoundRect(ctx, 39, 38, 6, 11, 2.5, '#4A3B32');

      // Lana esponjosa
      drawCircle(ctx, 22, 27 + bob, 11, '#FFFDF7', '#B5A895', 2.4);
      drawCircle(ctx, 40, 27 + bob, 11, '#FFFDF7', '#B5A895', 2.4);
      drawCircle(ctx, 31, 20 + bob, 12, '#FFFDF7', '#B5A895', 2.4);
      drawCircle(ctx, 31, 31 + bob, 11, '#FFFDF7', '#B5A895', 2.4);
      drawCircle(ctx, 31, 26 + bob, 14, '#FFFDF7');

      // Carita y orejas
      drawCircle(ctx, 48, 25 + bob, 8.5, '#4A3B32', '#2B221D', 2);
      ctx.fillStyle = '#4A3B32';
      ctx.beginPath();
      ctx.ellipse(42, 20 + bob, 5, 3, -0.5, 0, Math.PI * 2);
      ctx.fill();
      drawCircle(ctx, 50, 23 + bob, 2, '#FFFFFF');
      drawCircle(ctx, 50.5, 23 + bob, 1, '#111111');
      drawCircle(ctx, 31, 14 + bob, 6, '#FFFDF7');
    });
  });

  // Conejo negro adorable (idle, salto, dormido)
  const drawBlackBunny = (key, mode) => {
    makeTex(scene, key, 56, 62, (ctx) => {
      const lift = mode === 'hop' ? -4 : 0;
      ctx.fillStyle = 'rgba(20, 40, 15, 0.25)';
      ctx.beginPath();
      ctx.ellipse(28, 54, mode === 'hop' ? 14 : 18, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      if (mode === 'sleep') {
        // Conejito negro acurrucado en bolita
        ctx.fillStyle = '#26242C';
        ctx.strokeStyle = '#141318';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(28, 40, 17, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Orejitas relajadas
        ctx.beginPath();
        ctx.ellipse(20, 28, 4.5, 10, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(30, 27, 4.5, 10, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Ojo cerrado tierno
        ctx.strokeStyle = '#EFE6D8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(36, 40, 3.5, 0.2, Math.PI - 0.2);
        ctx.stroke();
        drawCircle(ctx, 42, 41, 2, '#D6A882');
        return;
      }

      // Colita esponjosa atrás
      drawCircle(ctx, 13, 42 + lift, 5.5, '#3A3745', '#141318', 2);

      // Orejas largas negras con interior tono piel cálido
      const earTilt = mode === 'hop' ? 0.14 : 0;
      [
        { x: 22, r: -0.15 + earTilt },
        { x: 34, r: 0.15 + earTilt },
      ].forEach((e) => {
        ctx.save();
        ctx.translate(e.x, 19 + lift);
        ctx.rotate(e.r);
        ctx.fillStyle = '#26242C';
        ctx.strokeStyle = '#121116';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, -6, 5.5, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#D8AE88';
        ctx.beginPath();
        ctx.ellipse(0, -5, 2.6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Cuerpo
      ctx.fillStyle = '#26242C';
      ctx.strokeStyle = '#121116';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(28, 41 + lift, 13, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cabeza
      drawCircle(ctx, 28, 28 + lift, 13.5, '#26242C', '#121116', 2.6);
      // Brillo sutil pelaje
      ctx.fillStyle = '#3D3A46';
      ctx.beginPath();
      ctx.ellipse(24, 22 + lift, 5, 3, -0.3, 0, Math.PI * 2);
      ctx.fill();

      // Patitas
      fillRoundRect(ctx, 17, 47 + lift, 8, 7, 3.5, '#33303B', '#121116', 1.8);
      fillRoundRect(ctx, 31, 47 + lift, 8, 7, 3.5, '#33303B', '#121116', 1.8);

      // Ojos brillantes y naricita tono piel cálido
      drawCircle(ctx, 23, 27 + lift, 2.8, '#FFFFFF');
      drawCircle(ctx, 33, 27 + lift, 2.8, '#FFFFFF');
      drawCircle(ctx, 23.4, 27 + lift, 1.8, '#111111');
      drawCircle(ctx, 33.4, 27 + lift, 1.8, '#111111');
      drawCircle(ctx, 28, 31.5 + lift, 2.4, '#CFA07A');
    });
  };
  drawBlackBunny('bunny-black-idle', 'idle');
  drawBlackBunny('bunny-black-hop', 'hop');
  drawBlackBunny('bunny-black-sleep', 'sleep');

  // Mariposa diurna (2 frames)
  [0, 1].forEach((f) => {
    makeTex(scene, `butterfly-${f}`, 34, 30, (ctx) => {
      const wingW = f === 0 ? 10 : 5;
      ctx.fillStyle = '#64D2FF';
      ctx.strokeStyle = '#1D6FA5';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(17 - wingW * 0.75, 13, wingW, 7, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(17 + wingW * 0.75, 13, wingW, 7, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE066';
      drawCircle(ctx, 17 - wingW * 0.65, 20, wingW * 0.55, '#FFE066', '#B37812', 1.4);
      drawCircle(ctx, 17 + wingW * 0.65, 20, wingW * 0.55, '#FFE066', '#B37812', 1.4);
      fillRoundRect(ctx, 15, 9, 4, 15, 2, '#4A3B32');
    });
  });

  // Luciérnaga de atardecer/noche
  makeTex(scene, 'firefly-glow', 28, 28, (ctx) => {
    drawCircle(ctx, 14, 14, 12, 'rgba(255, 232, 102, 0.35)');
    drawCircle(ctx, 14, 14, 6.5, 'rgba(255, 240, 130, 0.7)');
    drawCircle(ctx, 14, 14, 3.2, '#FFFCE0');
  });

  // Corazón rosa y Zzz
  makeTex(scene, 'heart-pink', 32, 30, (ctx) => {
    ctx.fillStyle = '#FF6B93';
    ctx.strokeStyle = '#A8264C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(16, 26);
    ctx.bezierCurveTo(4, 18, 4, 7, 11, 6);
    ctx.bezierCurveTo(14.5, 5.5, 16, 9, 16, 10.5);
    ctx.bezierCurveTo(16, 9, 17.5, 5.5, 21, 6);
    ctx.bezierCurveTo(28, 7, 28, 18, 16, 26);
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'zzz-bubble', 38, 34, (ctx) => {
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#293D7A';
    ctx.strokeText('Z', 19, 18);
    ctx.fillStyle = '#FFF599';
    ctx.fillText('Z', 19, 18);
  });

  makeTex(scene, 'alert-bubble', 36, 36, (ctx) => {
    drawCircle(ctx, 18, 18, 15, '#FFF5CC', '#CC6614', 2.8);
    ctx.font = 'bold 21px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#D94318';
    ctx.fillText('!', 18, 18);
  });

  // Interior acogedor de la casa
  makeTex(scene, 'room-rug', 236, 148, (ctx) => {
    ctx.fillStyle = '#E89B74';
    ctx.strokeStyle = '#995334';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(118, 74, 110, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF3D6';
    ctx.beginPath();
    ctx.ellipse(118, 74, 82, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#9AD481';
    ctx.beginPath();
    ctx.ellipse(118, 74, 52, 28, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  makeTex(scene, 'room-lamp-glow', 220, 220, (ctx) => {
    const grad = ctx.createRadialGradient(110, 110, 12, 110, 110, 108);
    grad.addColorStop(0, 'rgba(255, 225, 130, 0.52)');
    grad.addColorStop(0.6, 'rgba(255, 210, 100, 0.2)');
    grad.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 220, 220);
  });

  [true, false].forEach((isOn) => {
    makeTex(scene, isOn ? 'room-lamp-on' : 'room-lamp-off', 56, 76, (ctx) => {
      // Mesita de noche
      fillRoundRect(ctx, 8, 38, 40, 32, 8, '#B87B49', '#61381B', 3);
      fillRoundRect(ctx, 13, 46, 30, 10, 4, '#D69964', '#61381B', 2);
      drawCircle(ctx, 28, 51, 2.2, '#FFE066');
      // Base lámpara
      fillRoundRect(ctx, 24, 28, 8, 12, 3, '#7A5134');
      // Pantalla
      ctx.beginPath();
      ctx.moveTo(18, 10);
      ctx.lineTo(38, 10);
      ctx.lineTo(44, 30);
      ctx.lineTo(12, 30);
      ctx.closePath();
      ctx.fillStyle = isOn ? '#FFE680' : '#C8C2B4';
      ctx.fill();
      ctx.lineWidth = 2.8;
      ctx.strokeStyle = '#6D4123';
      ctx.stroke();
    });
  });

  makeTex(scene, 'room-door-mat', 94, 58, (ctx) => {
    fillRoundRect(ctx, 6, 8, 82, 42, 12, '#A96B3E', '#5E3418', 3.2);
    fillRoundRect(ctx, 14, 14, 66, 30, 8, '#DFAC78', '#7A4924', 2);
    drawStarShape(ctx, 47, 29, 5, 9, 4, '#FFE066', '#9C6812', 1.6);
  });

  makeTex(scene, 'room-shelf', 118, 46, (ctx) => {
    fillRoundRect(ctx, 6, 26, 106, 12, 5, '#B87B49', '#61381B', 2.8);
    fillRoundRect(ctx, 18, 36, 10, 8, 3, '#8C552B');
    fillRoundRect(ctx, 90, 36, 10, 8, 3, '#8C552B');
  });

  makeTex(scene, 'room-cushion', 76, 54, (ctx) => {
    ctx.fillStyle = 'rgba(60, 35, 18, 0.2)';
    ctx.beginPath();
    ctx.ellipse(38, 32, 32, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8AD979';
    ctx.strokeStyle = '#3C8530';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(38, 26, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 38, 26, 5, '#FFE066', '#B37812', 1.6);
  });

  makeTex(scene, 'room-teddy', 46, 52, (ctx) => {
    drawCircle(ctx, 14, 14, 6, '#B87642', '#5E3418', 2.2);
    drawCircle(ctx, 32, 14, 6, '#B87642', '#5E3418', 2.2);
    drawCircle(ctx, 23, 35, 12, '#C8844E', '#5E3418', 2.4);
    drawCircle(ctx, 23, 21, 11, '#C8844E', '#5E3418', 2.4);
    drawCircle(ctx, 23, 24, 5, '#F2CFA6');
    drawCircle(ctx, 19, 19, 1.8, '#1E1A18');
    drawCircle(ctx, 27, 19, 1.8, '#1E1A18');
    drawCircle(ctx, 23, 23, 2, '#5E3418');
  });

  makeTex(scene, 'room-f1-poster', 68, 54, (ctx) => {
    fillRoundRect(ctx, 4, 4, 60, 46, 8, '#FFFDF5', '#7A4924', 3);
    fillRoundRect(ctx, 10, 10, 48, 34, 4, '#CBEBFF');
    // Mini auto rojo F1
    fillRoundRect(ctx, 18, 24, 30, 10, 4, '#E10600', '#7F0000', 1.8);
    drawCircle(ctx, 23, 34, 4, '#222222');
    drawCircle(ctx, 43, 34, 4, '#222222');
  });

  // Cama interior con Joaquín o Ignacio durmiendo arropado
  ['joaquin', 'ignacio'].forEach((pilot) => {
    makeTex(scene, `bed-sleeping-${pilot}`, 78, 68, (ctx) => {
      ctx.fillStyle = 'rgba(40, 25, 15, 0.24)';
      drawRoundedRectPath(ctx, 6, 12, 66, 52, 12);
      ctx.fill();

      fillRoundRect(ctx, 6, 6, 66, 54, 12, '#B67747', '#61381B', 3.2);
      fillRoundRect(ctx, 11, 13, 56, 41, 9, '#FFFDF7', '#8F6A4A', 2);
      fillRoundRect(ctx, 15, 14, 48, 16, 6, '#FFF1C9', '#C79B59', 2);

      // Cabecita dormida en la almohada
      drawCircle(ctx, 39, 24, 12, '#F4CBA6', '#7A4F33', 2.2);
      if (pilot === 'joaquin') {
        fillRoundRect(ctx, 27, 11, 24, 9, 5, '#C68B49', '#8C5826', 1.8);
      } else {
        fillRoundRect(ctx, 27, 11, 24, 8, 5, '#2B211E', '#181210', 1.8);
      }
      // Ojos cerrados felices
      ctx.strokeStyle = '#5E3A24';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(34, 24, 2.5, 0.2, Math.PI - 0.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(44, 24, 2.5, 0.2, Math.PI - 0.2);
      ctx.stroke();

      // Cobija cubriendo el cuerpo
      fillRoundRect(ctx, 11, 30, 56, 25, 8, '#66B2F0', '#3876A8', 2.5);
      drawStarShape(ctx, 26, 42, 5, 5.5, 2.5, '#FFE066');
      drawStarShape(ctx, 49, 43, 5, 4.5, 2.1, '#FFE066');
    });
  });

  // Nuevos iconos 64x64 para botón de acción y HUD
  makeTex(scene, 'icon-door', 64, 64, (ctx) => {
    fillRoundRect(ctx, 16, 10, 32, 44, 12, '#A96B3E', '#5D361C', 3.2);
    drawCircle(ctx, 40, 34, 3.8, '#FFD447', '#8F6314', 1.6);
    // Flecha verde entrando
    ctx.fillStyle = '#5FD352';
    ctx.strokeStyle = '#24661D';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(6, 30);
    ctx.lineTo(18, 30);
    ctx.lineTo(18, 24);
    ctx.lineTo(28, 34);
    ctx.lineTo(18, 44);
    ctx.lineTo(18, 38);
    ctx.lineTo(6, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'icon-door-out', 64, 64, (ctx) => {
    fillRoundRect(ctx, 14, 10, 32, 44, 12, '#A96B3E', '#5D361C', 3.2);
    ctx.fillStyle = '#FFD447';
    ctx.strokeStyle = '#8F570A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(34, 30);
    ctx.lineTo(48, 30);
    ctx.lineTo(48, 24);
    ctx.lineTo(58, 34);
    ctx.lineTo(48, 44);
    ctx.lineTo(48, 38);
    ctx.lineTo(34, 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'icon-refill', 64, 64, (ctx) => {
    drawCircle(ctx, 32, 34, 18, '#58C4F6', '#1D709C', 3.2);
    drawCircle(ctx, 27, 29, 4.5, 'rgba(255,255,255,0.7)');
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = '#A66E0C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(32, 10);
    ctx.lineTo(42, 22);
    ctx.lineTo(36, 22);
    ctx.lineTo(36, 30);
    ctx.lineTo(28, 30);
    ctx.lineTo(28, 22);
    ctx.lineTo(22, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'icon-pet', 64, 64, (ctx) => {
    ctx.fillStyle = '#FF6B93';
    ctx.strokeStyle = '#A8264C';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(32, 50);
    ctx.bezierCurveTo(10, 35, 10, 16, 22, 14);
    ctx.bezierCurveTo(29, 13, 32, 19, 32, 22);
    ctx.bezierCurveTo(32, 19, 35, 13, 42, 14);
    ctx.bezierCurveTo(54, 16, 54, 35, 32, 50);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 22, 24, 3.5, 'rgba(255,255,255,0.55)');
  });

  const drawBunnyIcon = (ctx) => {
    [
      { x: 25, r: -0.15 },
      { x: 39, r: 0.15 },
    ].forEach((e) => {
      ctx.save();
      ctx.translate(e.x, 19);
      ctx.rotate(e.r);
      ctx.fillStyle = '#26242C';
      ctx.strokeStyle = '#111116';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D8AE88';
      ctx.beginPath();
      ctx.ellipse(0, 1, 2.2, 7.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
    drawCircle(ctx, 32, 36, 15, '#26242C', '#111116', 2.8);
    drawCircle(ctx, 27, 34, 2.8, '#FFFFFF');
    drawCircle(ctx, 37, 34, 2.8, '#FFFFFF');
    drawCircle(ctx, 27.3, 34, 1.6, '#111111');
    drawCircle(ctx, 37.3, 34, 1.6, '#111111');
    drawCircle(ctx, 32, 39, 2.6, '#CFA07A');
  };
  makeTex(scene, 'icon-catch', 64, 64, drawBunnyIcon);
  makeTex(scene, 'icon-bunny', 64, 64, drawBunnyIcon);

  const drawCarrotIcon = (ctx) => {
    ctx.save();
    ctx.translate(32, 34);
    ctx.rotate(-0.45);
    ctx.strokeStyle = '#47A33A';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(-6, -24);
    ctx.moveTo(0, -12);
    ctx.lineTo(0, -26);
    ctx.moveTo(0, -12);
    ctx.lineTo(6, -24);
    ctx.stroke();

    ctx.fillStyle = '#FF8A2B';
    ctx.strokeStyle = '#9C450B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(-9, -12);
    ctx.quadraticCurveTo(0, -16, 9, -12);
    ctx.lineTo(2, 18);
    ctx.quadraticCurveTo(0, 22, -2, 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  makeTex(scene, 'icon-feed', 64, 64, drawCarrotIcon);
  makeTex(scene, 'icon-carrot', 64, 64, drawCarrotIcon);

  makeTex(scene, 'icon-shake', 64, 64, (ctx) => {
    drawCircle(ctx, 32, 34, 15, '#FF4747', '#8F1919', 3);
    drawCircle(ctx, 26, 28, 4, '#FFB3B3');
    drawCircle(ctx, 38, 17, 5, '#6FD155', '#2E6E22', 2);
    ctx.strokeStyle = '#5E3A24';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(32, 19);
    ctx.lineTo(34, 12);
    ctx.stroke();
  });

  makeTex(scene, 'icon-lamp', 64, 64, (ctx) => {
    ctx.beginPath();
    ctx.moveTo(20, 14);
    ctx.lineTo(44, 14);
    ctx.lineTo(52, 36);
    ctx.lineTo(12, 36);
    ctx.closePath();
    ctx.fillStyle = '#FFE680';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#7A4924';
    ctx.stroke();
    fillRoundRect(ctx, 28, 36, 8, 16, 3, '#A96B3E', '#5E361C', 2.4);
  });

  makeTex(scene, 'icon-sparkle', 64, 64, (ctx) => {
    drawStarShape(ctx, 32, 32, 4, 22, 8, '#FFE866', '#C98316', 2.8);
  });

  makeTex(scene, 'icon-animal', 64, 64, (ctx) => {
    // Cabecita de ovejita/gallina amigable para HUD de animales
    drawCircle(ctx, 22, 28, 9, '#FFFDF7', '#8C7A6B', 2.2);
    drawCircle(ctx, 42, 28, 9, '#FFFDF7', '#8C7A6B', 2.2);
    drawCircle(ctx, 32, 22, 10, '#FFFDF7', '#8C7A6B', 2.2);
    drawCircle(ctx, 32, 34, 11, '#4A3B32', '#261D18', 2.2);
    drawCircle(ctx, 28, 32, 2, '#FFFFFF');
    drawCircle(ctx, 36, 32, 2, '#FFFFFF');
    drawCircle(ctx, 32, 19, 6, '#FFFDF7');
  });

  // Gotitas indicadoras de carga de regadera en HUD
  makeTex(scene, 'drop-full', 18, 22, (ctx) => {
    ctx.fillStyle = '#4DBDF2';
    ctx.strokeStyle = '#1D709C';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, 2);
    ctx.quadraticCurveTo(16, 10, 14, 15);
    ctx.arc(9, 14, 5.2, 0, Math.PI);
    ctx.quadraticCurveTo(2, 10, 9, 2);
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'drop-empty', 18, 22, (ctx) => {
    ctx.fillStyle = 'rgba(200, 214, 224, 0.45)';
    ctx.strokeStyle = '#8FA3B0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(9, 2);
    ctx.quadraticCurveTo(16, 10, 14, 15);
    ctx.arc(9, 14, 5.2, 0, Math.PI);
    ctx.quadraticCurveTo(2, 10, 9, 2);
    ctx.fill();
    ctx.stroke();
  });
}

function generateZombieAndZonesTextures(scene) {
  // 1) Zombie tierno en pijama con almohada (2 frames caminando + 1 riendo)
  const drawCuteZombie = (ctx, w, h, frame, laughing = false) => {
    const bob = frame === 1 ? -3 : 0;
    const stepL = frame === 1 ? 3 : -2;
    const stepR = frame === 1 ? -2 : 3;

    // Sombra suave
    ctx.fillStyle = 'rgba(20, 35, 22, 0.22)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 7, 20, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pantuflas suaves
    fillRoundRect(ctx, 22, h - 18 + stepL, 12, 9, 4, '#5B8FD9', '#2E4C7A', 2);
    fillRoundRect(ctx, 36, h - 18 + stepR, 12, 9, 4, '#5B8FD9', '#2E4C7A', 2);

    // Pijama celeste con rayas
    fillRoundRect(ctx, 20, 38 + bob, 30, 26, 10, '#8AD0F5', '#3B6F99', 2.4);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(27, 40 + bob);
    ctx.lineTo(27, 62 + bob);
    ctx.moveTo(35, 40 + bob);
    ctx.lineTo(35, 62 + bob);
    ctx.moveTo(43, 40 + bob);
    ctx.lineTo(43, 62 + bob);
    ctx.stroke();

    // Cabeza verde menta amigable
    drawCircle(ctx, 35, 27 + bob, 16, '#9BE082', '#3B6E2A', 2.6);

    // Gorrito de dormir
    ctx.fillStyle = '#6FAEE6';
    ctx.strokeStyle = '#335B85';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(20, 20 + bob);
    ctx.quadraticCurveTo(34, 2 + bob, 54, 14 + bob);
    ctx.quadraticCurveTo(44, 22 + bob, 20, 20 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 54, 15 + bob, 5, '#FFF9EB', '#335B85', 2);

    // Ojos grandes tiernos
    if (laughing) {
      ctx.strokeStyle = '#253D1B';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(29, 27 + bob, 3.5, Math.PI, 0);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(41, 27 + bob, 3.5, Math.PI, 0);
      ctx.stroke();
      // Sonrisa feliz
      ctx.beginPath();
      ctx.arc(35, 32 + bob, 5.5, 0.15, Math.PI - 0.15);
      ctx.stroke();
      // Chapita de sandía divertida
      drawCircle(ctx, 25, 33 + bob, 3, '#FF7A8A');
      drawCircle(ctx, 45, 33 + bob, 3, '#FF7A8A');
    } else {
      drawCircle(ctx, 29, 26 + bob, 4, '#FFFFFF', '#253D1B', 1.8);
      drawCircle(ctx, 41, 26 + bob, 4, '#FFFFFF', '#253D1B', 1.8);
      drawCircle(ctx, 29, 27 + bob, 2, '#253D1B');
      drawCircle(ctx, 41, 27 + bob, 2, '#253D1B');
      // Boca bostezando tierna
      ctx.fillStyle = '#E87373';
      ctx.strokeStyle = '#253D1B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(35, 34 + bob, 4.2, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Almohada esponjosa en el brazo
    ctx.save();
    ctx.translate(15, 47 + bob);
    ctx.rotate(-0.2);
    fillRoundRect(ctx, -11, -8, 22, 16, 6, '#FFFDF7', '#B5C7DB', 2.2);
    ctx.restore();
  };

  makeTex(scene, 'zombie-pajama-0', 70, 82, (ctx, w, h) => drawCuteZombie(ctx, w, h, 0, false));
  makeTex(scene, 'zombie-pajama-1', 70, 82, (ctx, w, h) => drawCuteZombie(ctx, w, h, 1, false));
  makeTex(scene, 'zombie-pajama-laugh', 70, 82, (ctx, w, h) => drawCuteZombie(ctx, w, h, 1, true));

  // 2) Casilla de catapulta y Catapulta de sandías muy notoria estilo PvZ
  makeTex(scene, 'launcher-pad-empty', 96, 78, (ctx) => {
    ctx.fillStyle = 'rgba(20, 40, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(48, 56, 38, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Base brillante de piedra/madera
    fillRoundRect(ctx, 16, 30, 64, 26, 10, '#D47B48', '#6D3616', 3.2);
    fillRoundRect(ctx, 11, 20, 74, 16, 7, '#F09D67', '#6D3616', 3.2);
    // Aro guía súper llamativo
    ctx.strokeStyle = '#C8FF47';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(48, 26, 26, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawCircle(ctx, 48, 26, 6, '#FFE66D', '#8C5208', 2);
  });

  makeTex(scene, 'launcher-watermelon', 108, 108, (ctx) => {
    // Sombra y aura base
    ctx.fillStyle = 'rgba(20, 40, 18, 0.3)';
    ctx.beginPath();
    ctx.ellipse(54, 88, 40, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hojas grandes en la base
    ctx.fillStyle = '#5FD149';
    ctx.strokeStyle = '#236619';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(26, 74, 18, 9, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(82, 74, 18, 9, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Base de catapulta de madera con ruedas
    fillRoundRect(ctx, 22, 62, 64, 22, 8, '#C68B59', '#5E3418', 3.2);
    fillRoundRect(ctx, 28, 48, 52, 18, 6, '#D99F6C', '#5E3418', 3);
    drawCircle(ctx, 30, 82, 10, '#8C542D', '#4A2810', 3);
    drawCircle(ctx, 30, 82, 3.5, '#FFD447');
    drawCircle(ctx, 78, 82, 10, '#8C542D', '#4A2810', 3);
    drawCircle(ctx, 78, 82, 3.5, '#FFD447');
    // Brazo de la catapulta levantado
    ctx.strokeStyle = '#5E3418';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(46, 56);
    ctx.lineTo(66, 26);
    ctx.stroke();
    ctx.strokeStyle = '#E0A46B';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(46, 56);
    ctx.lineTo(66, 26);
    ctx.stroke();
    // Cuchara y gran sandía lista para lanzar
    drawCircle(ctx, 72, 24, 18, '#4FD44A', '#1B5E19', 3.2);
    ctx.strokeStyle = '#257022';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(72, 24, 11, -1.1, 1.1);
    ctx.stroke();
    drawCircle(ctx, 66, 17, 4, '#C2FAAD');
    // Carita tierna en el frente de la catapulta
    drawCircle(ctx, 44, 56, 4.2, '#FFFFFF', '#2E1A0E', 1.6);
    drawCircle(ctx, 60, 56, 4.2, '#FFFFFF', '#2E1A0E', 1.6);
    drawCircle(ctx, 45, 56, 2, '#2E1A0E');
    drawCircle(ctx, 61, 56, 2, '#2E1A0E');
  });

  makeTex(scene, 'watermelon-proj', 34, 34, (ctx) => {
    drawCircle(ctx, 17, 17, 13, '#52D44C', '#1B5E19', 2.8);
    ctx.strokeStyle = '#257022';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(17, 17, 8, -1, 1);
    ctx.stroke();
    drawCircle(ctx, 12, 12, 3, '#C2FAAD');
  });

  // Espada de héroe amigable para Joaquín + arco de corte
  makeTex(scene, 'sword-swing', 58, 58, (ctx) => {
    ctx.save();
    ctx.translate(29, 29);
    ctx.rotate(-Math.PI / 4);
    // Hoja celeste brillante
    fillRoundRect(ctx, -5, -26, 10, 32, 5, '#BCEBFF', '#246B94', 2.6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-1.5, -22, 3, 24);
    // Guarda dorada
    fillRoundRect(ctx, -12, 4, 24, 7, 3.5, '#FFD447', '#8C5208', 2.4);
    // Mango
    fillRoundRect(ctx, -4, 11, 8, 12, 3, '#9E643B', '#5E3418', 2.2);
    drawCircle(ctx, 0, 24, 4.5, '#FFD447', '#8C5208', 2);
    ctx.restore();
  });

  makeTex(scene, 'sword-arc', 96, 96, (ctx) => {
    ctx.strokeStyle = '#FFF6B3';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(48, 48, 34, -0.95, 0.95);
    ctx.stroke();
    ctx.strokeStyle = '#7CE0FF';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(48, 48, 34, -0.85, 0.85);
    ctx.stroke();
  });

  makeTex(scene, 'icon-sword', 64, 64, (ctx) => {
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(Math.PI / 4);
    fillRoundRect(ctx, -5, -24, 10, 30, 5, '#BCEBFF', '#1E5C82', 2.8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-1.5, -20, 3, 22);
    fillRoundRect(ctx, -12, 4, 24, 7, 3.5, '#FFD447', '#8C5208', 2.6);
    fillRoundRect(ctx, -4, 11, 8, 12, 3, '#9E643B', '#5E3418', 2.4);
    drawCircle(ctx, 0, 24, 4.5, '#FFD447', '#8C5208', 2.2);
    ctx.restore();
  });

  makeTex(scene, 'watermelon-splat', 56, 56, (ctx) => {
    drawCircle(ctx, 28, 28, 16, 'rgba(255, 107, 129, 0.88)');
    drawCircle(ctx, 14, 18, 6, '#65D155');
    drawCircle(ctx, 43, 20, 5, '#FF6B81');
    drawCircle(ctx, 18, 42, 5, '#FF6B81');
    drawCircle(ctx, 40, 41, 6, '#65D155');
    drawCircle(ctx, 25, 25, 2, '#3B1E1E');
    drawCircle(ctx, 33, 30, 2, '#3B1E1E');
  });

  // Caja de sandías
  makeTex(scene, 'watermelon-crate', 74, 64, (ctx) => {
    ctx.fillStyle = 'rgba(20, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(37, 56, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRoundRect(ctx, 10, 24, 54, 30, 7, '#C68B59', '#6D4123', 2.8);
    drawCircle(ctx, 25, 22, 11, '#4DC248', '#1F631D', 2.4);
    drawCircle(ctx, 49, 22, 11, '#4DC248', '#1F631D', 2.4);
    drawCircle(ctx, 37, 17, 11, '#5CD456', '#1F631D', 2.4);
    fillRoundRect(ctx, 10, 32, 54, 9, 3, '#D89F6C', '#6D4123', 2.2);
  });

  // 3) Objetos llevables nuevos: sandía, pez, hongo
  makeTex(scene, 'item-watermelon', 42, 42, (ctx) => {
    drawCircle(ctx, 21, 22, 14, '#4DC248', '#1F631D', 2.6);
    ctx.strokeStyle = '#256E22';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(21, 22, 8.5, -1.1, 1.1);
    ctx.stroke();
    drawCircle(ctx, 16, 16, 3, '#B7F5A6');
  });

  makeTex(scene, 'item-fish', 44, 36, (ctx) => {
    ctx.fillStyle = '#5BC8F5';
    ctx.strokeStyle = '#1B5E85';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(34, 18);
    ctx.lineTo(41, 10);
    ctx.lineTo(41, 26);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(20, 18, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 12, 16, 2.2, '#FFFFFF');
    drawCircle(ctx, 11.5, 16, 1.1, '#102A3D');
  });

  makeTex(scene, 'item-mushroom', 40, 40, (ctx) => {
    fillRoundRect(ctx, 15, 20, 10, 14, 4, '#FFF3DA', '#8C6C52', 2.2);
    ctx.fillStyle = '#FF5C6C';
    ctx.strokeStyle = '#8F1D2B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(20, 21, 14, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 14, 15, 2.5, '#FFF9EB');
    drawCircle(ctx, 24, 13, 2.8, '#FFF9EB');
    drawCircle(ctx, 28, 18, 1.8, '#FFF9EB');
  });

  // 4) Estanque, patitos y muelle
  makeTex(scene, 'pond-water', 380, 230, (ctx) => {
    // Borde de arena/piedra suave
    ctx.fillStyle = '#D9C398';
    ctx.beginPath();
    ctx.ellipse(190, 115, 182, 106, 0, 0, Math.PI * 2);
    ctx.fill();
    // Agua celeste cálida
    ctx.fillStyle = '#5CC7F2';
    ctx.strokeStyle = '#3393BA';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(190, 115, 168, 94, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Brillos del agua
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(145, 92, 26, 0.2, 1.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(235, 136, 32, 3.4, 4.6);
    ctx.stroke();
    // Nenúfares
    drawCircle(ctx, 108, 128, 14, '#6AD15B', '#2F7D27', 2);
    drawCircle(ctx, 268, 86, 12, '#6AD15B', '#2F7D27', 2);
  });

  const drawPondDuck = (ctx, flap) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.ellipse(22, 30, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = '#996D14';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(22, 24, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 29, 15, 7, '#FFE066', '#996D14', 2.2);
    fillRoundRect(ctx, 34, 14, 7, 4, 2, '#FF8C3B', '#994814', 1.6);
    drawCircle(ctx, 31, 13.5, 1.5, '#2E2318');
    if (flap) {
      ctx.beginPath();
      ctx.ellipse(19, 21, 7, 4, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#FFD13B';
      ctx.fill();
      ctx.stroke();
    }
  };
  makeTex(scene, 'pond-duck-0', 46, 40, (ctx) => drawPondDuck(ctx, false));
  makeTex(scene, 'pond-duck-1', 46, 40, (ctx) => drawPondDuck(ctx, true));

  makeTex(scene, 'fishing-dock', 72, 54, (ctx) => {
    fillRoundRect(ctx, 6, 10, 60, 34, 6, '#C68B59', '#6D4123', 2.8);
    ctx.strokeStyle = '#6D4123';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(22, 10);
    ctx.lineTo(22, 44);
    ctx.moveTo(38, 10);
    ctx.lineTo(38, 44);
    ctx.moveTo(54, 10);
    ctx.lineTo(54, 44);
    ctx.stroke();
  });

  // 5) Parches de sandía y hongos del bosque
  makeTex(scene, 'watermelon-vine-empty', 84, 64, (ctx) => {
    ctx.fillStyle = '#9C6F44';
    ctx.beginPath();
    ctx.ellipse(42, 36, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4B9E38';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(20, 36);
    ctx.quadraticCurveTo(42, 24, 64, 38);
    ctx.stroke();
    drawCircle(ctx, 28, 30, 7, '#64C74C', '#2B7322', 2);
    drawCircle(ctx, 56, 34, 7, '#64C74C', '#2B7322', 2);
  });

  makeTex(scene, 'watermelon-vine-full', 84, 64, (ctx) => {
    ctx.fillStyle = '#9C6F44';
    ctx.beginPath();
    ctx.ellipse(42, 36, 36, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCircle(ctx, 26, 34, 8, '#64C74C', '#2B7322', 2);
    drawCircle(ctx, 58, 36, 8, '#64C74C', '#2B7322', 2);
    drawCircle(ctx, 42, 32, 15, '#4DC248', '#1F631D', 2.8);
    ctx.strokeStyle = '#256E22';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(42, 32, 9, -1.1, 1.1);
    ctx.stroke();
    drawCircle(ctx, 36, 26, 3, '#B7F5A6');
  });

  makeTex(scene, 'mushroom-glow', 52, 52, (ctx) => {
    drawCircle(ctx, 26, 28, 22, 'rgba(255, 228, 122, 0.28)');
    fillRoundRect(ctx, 20, 26, 12, 16, 5, '#FFF3DA', '#8C6C52', 2.2);
    ctx.fillStyle = '#FF5C6C';
    ctx.strokeStyle = '#8F1D2B';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(26, 27, 16, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 19, 20, 2.8, '#FFF9EB');
    drawCircle(ctx, 30, 18, 3.2, '#FFF9EB');
    drawCircle(ctx, 35, 24, 2, '#FFF9EB');
  });

  // 6) Portones de zonas con candado de estrella
  makeTex(scene, 'gate-v-locked', 44, 130, (ctx) => {
    fillRoundRect(ctx, 10, 6, 24, 118, 6, '#B87B49', '#5E361C', 3);
    drawStarShape(ctx, 22, 65, 5, 16, 7, '#FFD447', '#9C5E08', 2.4);
  });
  makeTex(scene, 'gate-v-open', 44, 130, (ctx) => {
    fillRoundRect(ctx, 10, 4, 24, 20, 5, '#B87B49', '#5E361C', 2.5);
    fillRoundRect(ctx, 10, 106, 24, 20, 5, '#B87B49', '#5E361C', 2.5);
  });
  makeTex(scene, 'gate-h-locked', 130, 44, (ctx) => {
    fillRoundRect(ctx, 6, 10, 118, 24, 6, '#B87B49', '#5E361C', 3);
    drawStarShape(ctx, 65, 22, 5, 16, 7, '#FFD447', '#9C5E08', 2.4);
  });
  makeTex(scene, 'gate-h-open', 130, 44, (ctx) => {
    fillRoundRect(ctx, 4, 10, 20, 24, 5, '#B87B49', '#5E361C', 2.5);
    fillRoundRect(ctx, 106, 10, 20, 24, 5, '#B87B49', '#5E361C', 2.5);
  });

  // 7) Iconos nuevos para botones y HUD
  makeTex(scene, 'icon-watermelon', 64, 64, (ctx) => {
    drawCircle(ctx, 32, 33, 20, '#4DC248', '#1F631D', 3);
    ctx.strokeStyle = '#256E22';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(32, 33, 12, -1.1, 1.1);
    ctx.stroke();
    drawCircle(ctx, 24, 25, 4, '#B7F5A6');
  });

  makeTex(scene, 'icon-launcher', 64, 64, (ctx) => {
    fillRoundRect(ctx, 18, 38, 28, 16, 6, '#D47B48', '#7A3E1D', 2.6);
    drawCircle(ctx, 30, 27, 13, '#4DC248', '#1F631D', 2.6);
    fillRoundRect(ctx, 37, 20, 15, 11, 4, '#3B9E38', '#1F631D', 2.4);
  });

  makeTex(scene, 'icon-fish', 64, 64, (ctx) => {
    ctx.fillStyle = '#5BC8F5';
    ctx.strokeStyle = '#1B5E85';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(42, 32);
    ctx.lineTo(54, 20);
    ctx.lineTo(54, 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(27, 32, 17, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 18, 29, 3, '#FFFFFF');
    drawCircle(ctx, 17, 29, 1.4, '#102A3D');
  });

  makeTex(scene, 'icon-mushroom', 64, 64, (ctx) => {
    fillRoundRect(ctx, 24, 34, 16, 18, 5, '#FFF3DA', '#8C6C52', 2.6);
    ctx.fillStyle = '#FF5C6C';
    ctx.strokeStyle = '#8F1D2B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(32, 35, 19, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 23, 26, 3.5, '#FFF9EB');
    drawCircle(ctx, 37, 24, 4, '#FFF9EB');
  });

  makeTex(scene, 'icon-boop', 64, 64, (ctx) => {
    drawStarShape(ctx, 32, 32, 6, 22, 11, '#FFE066', '#B5630A', 2.8);
    drawCircle(ctx, 32, 32, 8, '#4DC248', '#1F631D', 2);
  });

  makeTex(scene, 'icon-zombie', 64, 64, (ctx) => {
    drawCircle(ctx, 32, 34, 17, '#9BE082', '#3B6E2A', 2.8);
    ctx.fillStyle = '#6FAEE6';
    ctx.strokeStyle = '#335B85';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(16, 24);
    ctx.quadraticCurveTo(32, 6, 52, 18);
    ctx.quadraticCurveTo(40, 26, 16, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 26, 33, 4, '#FFFFFF', '#253D1B', 1.8);
    drawCircle(ctx, 38, 33, 4, '#FFFFFF', '#253D1B', 1.8);
    drawCircle(ctx, 26, 34, 2, '#253D1B');
    drawCircle(ctx, 38, 34, 2, '#253D1B');
  });

  makeTex(scene, 'icon-retry', 64, 64, (ctx) => {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(32, 32, 17, 0.55, Math.PI * 1.92);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(49, 19);
    ctx.lineTo(52, 34);
    ctx.lineTo(37, 30);
    ctx.closePath();
    ctx.fill();
  });
}

function generateSeasonalTextures(scene) {
  // === NAVIDAD (hasta el 26 de diciembre) ===
  makeTex(scene, 'cabin-garland-xmas', 206, 44, (ctx) => {
    // Guirnalda verde de pino ondulada
    ctx.strokeStyle = '#256B27';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 16);
    ctx.quadraticCurveTo(56, 30, 103, 18);
    ctx.quadraticCurveTo(150, 30, 194, 16);
    ctx.stroke();

    ctx.strokeStyle = '#42A843';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(12, 15);
    ctx.quadraticCurveTo(56, 29, 103, 17);
    ctx.quadraticCurveTo(150, 29, 194, 15);
    ctx.stroke();

    // Luces de colores cálidas
    const lights = [
      [24, 21, '#FF5964'],
      [48, 25, '#FFE066'],
      [74, 24, '#5CD6FF'],
      [103, 19, '#FF5964'],
      [132, 24, '#FFE066'],
      [158, 25, '#6DFF7A'],
      [182, 21, '#FF5964'],
    ];
    lights.forEach(([lx, ly, color]) => {
      drawCircle(ctx, lx, ly + 4, 4.5, color, '#FFF9EB', 1.4);
    });

    // Moño rojo central
    drawCircle(ctx, 97, 17, 6, '#E83A4B', '#7A141D', 1.8);
    drawCircle(ctx, 109, 17, 6, '#E83A4B', '#7A141D', 1.8);
    drawCircle(ctx, 103, 18, 4, '#FF6B78', '#7A141D', 1.8);
  });

  makeTex(scene, 'xmas-tree', 94, 124, (ctx) => {
    // Sombra suave
    ctx.fillStyle = 'rgba(20, 40, 18, 0.25)';
    ctx.beginPath();
    ctx.ellipse(47, 112, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tronco
    fillRoundRect(ctx, 39, 92, 16, 20, 4, '#8C542D', '#4A2810', 2.4);

    // Capas del pino navideño
    const drawTier = (cy, w, h, fill) => {
      ctx.fillStyle = fill;
      ctx.strokeStyle = '#1D5221';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(47, cy - h);
      ctx.quadraticCurveTo(47 + w * 0.6, cy - h * 0.3, 47 + w, cy);
      ctx.quadraticCurveTo(47, cy + 8, 47 - w, cy);
      ctx.quadraticCurveTo(47 - w * 0.6, cy - h * 0.3, 47, cy - h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawTier(94, 34, 36, '#2E8537');
    drawTier(70, 28, 34, '#389E41');
    drawTier(48, 20, 28, '#46B54F');

    // Esferas de colores y estrellita dorada arriba
    const baubles = [
      [34, 84, '#FF5468'],
      [58, 86, '#52C8FF'],
      [47, 76, '#FFE066'],
      [38, 62, '#FFE066'],
      [56, 60, '#FF5468'],
      [47, 46, '#52C8FF'],
    ];
    baubles.forEach(([bx, by, c]) => {
      drawCircle(ctx, bx, by, 4.4, c, '#FFF9EB', 1.4);
    });
    drawStarShape(ctx, 47, 17, 5, 11, 5, '#FFE066', '#A66E0C', 2.2);
  });

  makeTex(scene, 'xmas-snowman', 72, 88, (ctx) => {
    ctx.fillStyle = 'rgba(20, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(36, 78, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cuerpo y cabeza de nieve
    drawCircle(ctx, 36, 60, 20, '#FFFFFF', '#A5C2D6', 2.6);
    drawCircle(ctx, 36, 33, 14, '#FFFFFF', '#A5C2D6', 2.6);

    // Bufanda roja alegre
    fillRoundRect(ctx, 23, 42, 26, 7, 3.5, '#E84855', '#851A24', 2);
    fillRoundRect(ctx, 40, 46, 7, 14, 3, '#E84855', '#851A24', 2);

    // Ojitos, botones y nariz de zanahoria
    drawCircle(ctx, 31, 30, 2, '#2B2B2B');
    drawCircle(ctx, 41, 30, 2, '#2B2B2B');
    drawCircle(ctx, 36, 56, 2.2, '#2B2B2B');
    drawCircle(ctx, 36, 64, 2.2, '#2B2B2B');
    ctx.fillStyle = '#FF8C3B';
    ctx.beginPath();
    ctx.moveTo(36, 33);
    ctx.lineTo(46, 35);
    ctx.lineTo(36, 37);
    ctx.closePath();
    ctx.fill();

    // Sombrerito cálido
    fillRoundRect(ctx, 24, 16, 24, 5, 2.5, '#4A3B32', '#261D18', 1.8);
    fillRoundRect(ctx, 28, 7, 16, 10, 3, '#4A3B32', '#261D18', 1.8);
  });

  makeTex(scene, 'hat-santa', 38, 28, (ctx) => {
    ctx.fillStyle = '#E83A4B';
    ctx.strokeStyle = '#7A141D';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(7, 20);
    ctx.quadraticCurveTo(18, 2, 31, 14);
    ctx.quadraticCurveTo(26, 21, 7, 20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillRoundRect(ctx, 5, 17, 24, 7, 3.5, '#FFFFFF', '#9EAAB5', 1.8);
    drawCircle(ctx, 32, 15, 4.5, '#FFFFFF', '#9EAAB5', 1.8);
  });

  makeTex(scene, 'snowflake', 14, 14, (ctx) => {
    drawCircle(ctx, 7, 7, 4.5, 'rgba(255, 255, 255, 0.92)', 'rgba(186, 228, 255, 0.8)', 1.5);
  });

  // === VERANO (después del 26 de diciembre) ===
  makeTex(scene, 'cabin-garland-summer', 206, 38, (ctx) => {
    ctx.strokeStyle = '#8C5E35';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.quadraticCurveTo(103, 28, 194, 12);
    ctx.stroke();

    const colors = ['#FF6B81', '#FFD447', '#4DBDF2', '#70D65C', '#FF9F43', '#FF6B81', '#4DBDF2'];
    colors.forEach((col, i) => {
      const fx = 24 + i * 26;
      const fy = 15 + Math.sin(((i + 1) / 8) * Math.PI) * 6;
      ctx.fillStyle = col;
      ctx.strokeStyle = '#6E4523';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy);
      ctx.lineTo(fx + 9, fy);
      ctx.lineTo(fx, fy + 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  });

  makeTex(scene, 'summer-umbrella', 112, 112, (ctx) => {
    // Toalla de playa rayada
    fillRoundRect(ctx, 18, 66, 74, 34, 8, '#FFE066', '#B57B14', 2.4);
    ctx.fillStyle = '#FF708A';
    ctx.fillRect(26, 68, 12, 30);
    ctx.fillRect(50, 68, 12, 30);
    ctx.fillRect(74, 68, 12, 30);

    // Sombra de quitasol
    ctx.fillStyle = 'rgba(20, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(62, 74, 28, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Poste
    ctx.strokeStyle = '#8C542D';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(56, 72);
    ctx.lineTo(56, 26);
    ctx.stroke();

    // Sombrilla rayada alegre
    ctx.fillStyle = '#4DBDF2';
    ctx.strokeStyle = '#1D5E82';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(56, 36, 34, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FFF9EB';
    ctx.beginPath();
    ctx.moveTo(56, 2);
    ctx.arc(56, 36, 34, Math.PI * 1.25, Math.PI * 1.55);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FF6B81';
    ctx.beginPath();
    ctx.moveTo(56, 2);
    ctx.arc(56, 36, 34, Math.PI * 1.55, Math.PI * 1.85);
    ctx.closePath();
    ctx.fill();

    drawCircle(ctx, 56, 3, 4, '#FFD447', '#8C5208', 1.8);
  });

  makeTex(scene, 'summer-pool', 92, 68, (ctx) => {
    ctx.fillStyle = 'rgba(20, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(46, 40, 40, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Borde inflable celeste
    ctx.fillStyle = '#5CC7F2';
    ctx.strokeStyle = '#1E7AA1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(46, 34, 38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Agua interior
    ctx.fillStyle = '#A8EBFF';
    ctx.beginPath();
    ctx.ellipse(46, 33, 28, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Patito flotador amarillo
    drawCircle(ctx, 48, 32, 7, '#FFE066', '#996D14', 1.8);
    drawCircle(ctx, 53, 26, 4.5, '#FFE066', '#996D14', 1.8);
    fillRoundRect(ctx, 56, 25, 5, 3, 1.5, '#FF8C3B');
  });

  makeTex(scene, 'hat-sun', 44, 24, (ctx) => {
    // Ala de sombrero de paja
    ctx.fillStyle = '#F7D272';
    ctx.strokeStyle = '#9C6D1E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(22, 16, 19, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Copa y cinta celeste
    ctx.beginPath();
    ctx.arc(22, 14, 10, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillRoundRect(ctx, 12, 11, 20, 4, 2, '#4DBDF2', '#1E5E85', 1.4);
  });

  makeTex(scene, 'sunflower-decor', 48, 54, (ctx) => {
    ctx.strokeStyle = '#3E8C33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(24, 48);
    ctx.lineTo(24, 24);
    ctx.stroke();

    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI * 2) / 8;
      drawCircle(ctx, 24 + Math.cos(a) * 11, 20 + Math.sin(a) * 11, 5.5, '#FFD447', '#BA7B14', 1.6);
    }
    drawCircle(ctx, 24, 20, 8, '#7A4924', '#4A2810', 2);
  });
}

function generateExtraFunTextures(scene) {
  // === TIENDITA Y SOMBREROS ===
  makeTex(scene, 'shop-stand', 120, 104, (ctx) => {
    ctx.fillStyle = 'rgba(20, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(60, 92, 50, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    // Mostrador de madera
    fillRoundRect(ctx, 18, 48, 84, 42, 8, '#B87B48', '#5C3418', 3);
    fillRoundRect(ctx, 12, 42, 96, 12, 5, '#E0A46B', '#5C3418', 2.6);
    // Postes
    fillRoundRect(ctx, 20, 18, 8, 28, 3, '#8C542D', '#4A2810', 2);
    fillRoundRect(ctx, 92, 18, 8, 28, 3, '#8C542D', '#4A2810', 2);
    // Toldo a rayas
    const stripes = ['#FF6B81', '#FFF9EB', '#FF6B81', '#FFF9EB', '#FF6B81', '#FFF9EB'];
    stripes.forEach((col, i) => {
      fillRoundRect(ctx, 10 + i * 16.5, 8, 17, 22, 5, col, '#7A2433', 1.8);
    });
    // Estrella decorativa en el frente
    drawStarShape(ctx, 60, 70, 5, 11, 5, '#FFD447', '#8C5208', 2);
  });

  makeTex(scene, 'hat-crown', 38, 28, (ctx) => {
    ctx.fillStyle = '#FFD447';
    ctx.strokeStyle = '#9C620C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6, 22);
    ctx.lineTo(8, 8);
    ctx.lineTo(15, 15);
    ctx.lineTo(19, 5);
    ctx.lineTo(23, 15);
    ctx.lineTo(30, 8);
    ctx.lineTo(32, 22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 19, 17, 2.8, '#FF5964', '#FFF9EB', 1);
  });

  makeTex(scene, 'hat-knight', 40, 32, (ctx) => {
    ctx.fillStyle = '#B8C6D6';
    ctx.strokeStyle = '#4A5B6E';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(20, 19, 13, Math.PI, 0);
    ctx.lineTo(33, 25);
    ctx.lineTo(7, 25);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    fillRoundRect(ctx, 12, 17, 16, 4, 2, '#2B3A4A');
    // Pluma roja arriba
    drawCircle(ctx, 20, 6, 5.5, '#FF5468', '#8C1D2B', 1.8);
  });

  makeTex(scene, 'hat-chef', 40, 32, (ctx) => {
    drawCircle(ctx, 13, 12, 7.5, '#FFFFFF', '#A3B1BD', 2);
    drawCircle(ctx, 20, 9, 8.5, '#FFFFFF', '#A3B1BD', 2);
    drawCircle(ctx, 27, 12, 7.5, '#FFFFFF', '#A3B1BD', 2);
    fillRoundRect(ctx, 10, 16, 20, 10, 4, '#FFFFFF', '#A3B1BD', 2);
  });

  makeTex(scene, 'icon-golden-can', 56, 56, (ctx) => {
    fillRoundRect(ctx, 16, 22, 24, 22, 6, '#FFD447', '#9C620C', 2.8);
    ctx.strokeStyle = '#9C620C';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(17, 30, 8, Math.PI * 0.5, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#FFE885';
    ctx.beginPath();
    ctx.moveTo(40, 28);
    ctx.lineTo(51, 18);
    ctx.lineTo(53, 23);
    ctx.lineTo(40, 35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  makeTex(scene, 'icon-shiny-sword', 56, 56, (ctx) => {
    ctx.save();
    ctx.translate(28, 28);
    ctx.rotate(-Math.PI / 4);
    fillRoundRect(ctx, -4.5, -22, 9, 28, 4, '#7CE8FF', '#1D709C', 2.5);
    fillRoundRect(ctx, -11, 4, 22, 5, 2.5, '#FFD447', '#9C620C', 2.2);
    fillRoundRect(ctx, -3.5, 9, 7, 12, 2.5, '#9E643B', '#4A2810', 2);
    ctx.restore();
    drawStarShape(ctx, 41, 15, 4, 6, 2.5, '#FFF9C4', '#D49E1C', 1.4);
  });

  makeTex(scene, 'icon-double-launcher', 56, 56, (ctx) => {
    drawCircle(ctx, 20, 30, 12, '#58CF48', '#1F631D', 2.6);
    drawCircle(ctx, 36, 26, 12, '#58CF48', '#1F631D', 2.6);
    drawCircle(ctx, 20, 30, 5, '#FF6B81', '#8F1D2B', 1.2);
    drawCircle(ctx, 36, 26, 5, '#FF6B81', '#8F1D2B', 1.2);
  });

  makeTex(scene, 'icon-shop', 56, 56, (ctx) => {
    fillRoundRect(ctx, 10, 26, 36, 22, 6, '#C68B59', '#5C3418', 2.6);
    fillRoundRect(ctx, 8, 12, 40, 15, 6, '#FF6B81', '#7A2433', 2.6);
    drawStarShape(ctx, 28, 37, 5, 7, 3.2, '#FFD447', '#8C5208', 1.6);
  });

  makeTex(scene, 'icon-album', 44, 44, (ctx) => {
    fillRoundRect(ctx, 8, 6, 28, 32, 6, '#7E65D6', '#3A2875', 2.6);
    fillRoundRect(ctx, 11, 9, 5, 26, 2, '#5B45B0');
    drawStarShape(ctx, 25, 22, 5, 7.5, 3.5, '#FFD447', '#8C5208', 1.5);
  });

  // === DECORACIÓN CABAÑA ===
  makeTex(scene, 'decor-rug-star', 120, 74, (ctx) => {
    ctx.fillStyle = '#FF8FA3';
    ctx.strokeStyle = '#B84258';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(60, 37, 54, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawStarShape(ctx, 60, 37, 5, 16, 7, '#FFE066', '#B57B14', 2);
  });

  makeTex(scene, 'decor-star-frame', 52, 44, (ctx) => {
    fillRoundRect(ctx, 4, 4, 44, 36, 6, '#A66C3E', '#4F2D15', 2.6);
    fillRoundRect(ctx, 9, 9, 34, 26, 4, '#5264B8');
    drawStarShape(ctx, 26, 22, 5, 9, 4, '#FFD447', '#8C5208', 1.6);
  });

  makeTex(scene, 'decor-warm-lamp', 42, 56, (ctx) => {
    fillRoundRect(ctx, 16, 30, 10, 18, 3, '#A66C3E', '#4F2D15', 2.2);
    fillRoundRect(ctx, 10, 44, 22, 6, 3, '#8C542D', '#4F2D15', 2);
    ctx.fillStyle = '#FFE066';
    ctx.strokeStyle = '#C98A1A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(9, 32);
    ctx.lineTo(15, 12);
    ctx.lineTo(27, 12);
    ctx.lineTo(33, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // === OLLA MÁGICA Y RECETAS ===
  makeTex(scene, 'cooking-pot', 66, 64, (ctx) => {
    ctx.fillStyle = 'rgba(20, 40, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(33, 56, 26, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Leñita + fuego cálido
    drawCircle(ctx, 33, 51, 10, '#FF9F43', '#D64933', 2);
    drawCircle(ctx, 33, 51, 5.5, '#FFE066');
    // Olla redondeada
    fillRoundRect(ctx, 11, 20, 44, 30, 14, '#4C525E', '#23262E', 2.8);
    // Caldo mágico celeste/rosado
    ctx.fillStyle = '#FF9ECD';
    ctx.beginPath();
    ctx.ellipse(33, 22, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCircle(ctx, 27, 20, 3.2, '#FFFFFF');
    drawCircle(ctx, 38, 22, 2.4, '#FFF9C4');
  });

  makeTex(scene, 'icon-pot', 56, 56, (ctx) => {
    fillRoundRect(ctx, 10, 22, 36, 24, 10, '#4C525E', '#23262E', 2.6);
    ctx.fillStyle = '#FF9ECD';
    ctx.beginPath();
    ctx.ellipse(28, 23, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    drawCircle(ctx, 24, 12, 4, '#FFE066', '#B57B14', 1.4);
    drawCircle(ctx, 33, 14, 3, '#A8EBFF', '#1E7AA1', 1.2);
  });

  const makeRecipeTex = (key, bowlColor, topColor) => {
    makeTex(scene, key, 52, 52, (ctx) => {
      fillRoundRect(ctx, 8, 24, 36, 18, 9, bowlColor, '#5C3418', 2.4);
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.ellipse(26, 24, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      drawStarShape(ctx, 26, 13, 4, 5, 2, '#FFE066', '#9C620C', 1.2);
    });
  };
  makeRecipeTex('recipe-juice', '#FFD447', '#FF6B81');
  makeRecipeTex('recipe-smoothie', '#FFF3DA', '#66CC5A');
  makeRecipeTex('recipe-tart', '#D69F68', '#FF7AA2');
  makeRecipeTex('recipe-feast', '#84D2F6', '#FFA94D');
  makeRecipeTex('recipe-stew', '#A66C3E', '#9BE082');
  makeRecipeTex('recipe-soup', '#C68B59', '#B983FF');

  // === CLIMA, CHARCOS, RANITA, MARIPOSA DORADA, TESORO ===
  makeTex(scene, 'rain-puddle', 84, 50, (ctx) => {
    ctx.fillStyle = 'rgba(104, 196, 255, 0.78)';
    ctx.strokeStyle = 'rgba(42, 125, 184, 0.85)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(42, 26, 36, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(32, 20, 12, 4, -0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  makeTex(scene, 'raindrop', 8, 16, (ctx) => {
    ctx.fillStyle = 'rgba(165, 224, 255, 0.85)';
    ctx.beginPath();
    ctx.moveTo(4, 1);
    ctx.quadraticCurveTo(8, 10, 4, 15);
    ctx.quadraticCurveTo(0, 10, 4, 1);
    ctx.fill();
  });

  makeTex(scene, 'frog-happy', 40, 36, (ctx) => {
    drawCircle(ctx, 20, 22, 12, '#62CC47', '#256B1E', 2.4);
    drawCircle(ctx, 13, 12, 5.5, '#62CC47', '#256B1E', 2.2);
    drawCircle(ctx, 27, 12, 5.5, '#62CC47', '#256B1E', 2.2);
    drawCircle(ctx, 13, 11, 2.2, '#222222');
    drawCircle(ctx, 27, 11, 2.2, '#222222');
    drawCircle(ctx, 12, 22, 2.5, '#FF9EBB');
    drawCircle(ctx, 28, 22, 2.5, '#FF9EBB');
  });

  makeTex(scene, 'butterfly-gold', 40, 32, (ctx) => {
    drawCircle(ctx, 12, 12, 8.5, '#FFE066', '#B57B14', 2);
    drawCircle(ctx, 28, 12, 8.5, '#FFE066', '#B57B14', 2);
    drawCircle(ctx, 14, 22, 6, '#FFD447', '#B57B14', 1.8);
    drawCircle(ctx, 26, 22, 6, '#FFD447', '#B57B14', 1.8);
    fillRoundRect(ctx, 18, 8, 4, 16, 2, '#5E3A24');
  });

  makeTex(scene, 'treasure-x', 54, 42, (ctx) => {
    ctx.strokeStyle = '#FFD447';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 10);
    ctx.lineTo(42, 32);
    ctx.moveTo(42, 10);
    ctx.lineTo(12, 32);
    ctx.stroke();
    ctx.strokeStyle = '#B83333';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(12, 10);
    ctx.lineTo(42, 32);
    ctx.moveTo(42, 10);
    ctx.lineTo(12, 32);
    ctx.stroke();
  });

  makeTex(scene, 'treasure-chest-open', 52, 46, (ctx) => {
    fillRoundRect(ctx, 8, 20, 36, 20, 5, '#B87B48', '#5C3418', 2.6);
    fillRoundRect(ctx, 10, 10, 32, 12, 5, '#D49A5E', '#5C3418', 2.4);
    drawCircle(ctx, 26, 22, 5, '#FFD447', '#8C5208', 1.6);
    drawStarShape(ctx, 26, 13, 5, 6, 3, '#FFF07C', '#B57B14', 1.4);
  });

  // === TRAMPA DE MIEL Y POWER-UPS ZOMBIE ===
  makeTex(scene, 'honey-trap-empty', 76, 46, (ctx) => {
    ctx.strokeStyle = 'rgba(255, 212, 71, 0.9)';
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(38, 23, 30, 15, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  });

  makeTex(scene, 'honey-trap-active', 78, 48, (ctx) => {
    ctx.fillStyle = 'rgba(255, 191, 46, 0.88)';
    ctx.strokeStyle = '#B56E0C';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(39, 24, 34, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawCircle(ctx, 28, 20, 5, '#FFE885');
    drawCircle(ctx, 50, 27, 4, '#FFE885');
  });

  makeTex(scene, 'powerup-melon', 44, 44, (ctx) => {
    drawCircle(ctx, 22, 22, 15, '#FFD447', '#8C5208', 2.8);
    drawCircle(ctx, 22, 22, 9, '#FFF07C');
    drawStarShape(ctx, 22, 22, 4, 6, 2.5, '#FF6B81', '#8F1D2B', 1.2);
  });

  makeTex(scene, 'powerup-wings', 46, 44, (ctx) => {
    drawCircle(ctx, 23, 22, 15, '#4DBDF2', '#1D5E82', 2.8);
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(12, 26);
    ctx.quadraticCurveTo(22, 10, 34, 18);
    ctx.quadraticCurveTo(28, 28, 12, 26);
    ctx.fill();
  });

  // === VARIANTES DE ZOMBIES CHISTOSOS ===
  makeTex(scene, 'zombie-fast', 46, 60, (ctx) => {
    fillRoundRect(ctx, 13, 30, 20, 22, 7, '#5BA4E5', '#214A70', 2.4);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(19, 32, 4, 18);
    ctx.fillRect(27, 32, 4, 18);
    drawCircle(ctx, 23, 19, 13, '#A2E38F', '#325E24', 2.6);
    drawCircle(ctx, 18, 18, 2.6, '#233B1B');
    drawCircle(ctx, 28, 18, 2.6, '#233B1B');
    ctx.fillStyle = '#5BA4E5';
    ctx.beginPath();
    ctx.moveTo(14, 11);
    ctx.lineTo(28, 2);
    ctx.lineTo(31, 12);
    ctx.closePath();
    ctx.fill();
  });

  makeTex(scene, 'zombie-big', 58, 70, (ctx) => {
    fillRoundRect(ctx, 11, 32, 36, 28, 10, '#8A63C9', '#3F2766', 2.8);
    drawCircle(ctx, 29, 20, 15, '#9CE088', '#325E24', 2.8);
    drawCircle(ctx, 23, 19, 2.8, '#233B1B');
    drawCircle(ctx, 35, 19, 2.8, '#233B1B');
    // Almohada abrazada
    fillRoundRect(ctx, 18, 38, 22, 14, 6, '#FFF9EB', '#9E9E9E', 2.2);
  });

  makeTex(scene, 'zombie-king', 68, 82, (ctx) => {
    fillRoundRect(ctx, 13, 36, 42, 36, 12, '#E05B78', '#6B1C2E', 3);
    drawCircle(ctx, 34, 24, 17, '#9CE088', '#2C5920', 3);
    drawCircle(ctx, 27, 23, 3.2, '#1F3618');
    drawCircle(ctx, 41, 23, 3.2, '#1F3618');
    // Corona dorada del Rey Dormilón
    ctx.fillStyle = '#FFD447';
    ctx.strokeStyle = '#9C620C';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(21, 14);
    ctx.lineTo(23, 3);
    ctx.lineTo(29, 9);
    ctx.lineTo(34, 1);
    ctx.lineTo(39, 9);
    ctx.lineTo(45, 3);
    ctx.lineTo(47, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // === INTERIOR: TOCADISCOS Y CAMITA DE PANA ===
  makeTex(scene, 'room-radio', 54, 42, (ctx) => {
    fillRoundRect(ctx, 5, 10, 44, 28, 8, '#D96B52', '#5C261A', 2.6);
    drawCircle(ctx, 18, 24, 7, '#2E2B38', '#FFF9EB', 1.8);
    drawCircle(ctx, 36, 24, 7, '#2E2B38', '#FFF9EB', 1.8);
    fillRoundRect(ctx, 14, 4, 26, 6, 3, '#8C542D', '#4A2810', 2);
  });

  makeTex(scene, 'icon-music', 44, 44, (ctx) => {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(15, 31, 6.2, 0, Math.PI * 2);
    ctx.arc(31, 27, 6.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#4353A8';
    ctx.beginPath();
    ctx.arc(15, 31, 6.2, 0, Math.PI * 2);
    ctx.arc(31, 27, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4353A8';
    ctx.fillRect(19, 10, 4.5, 21);
    ctx.fillRect(35, 6, 4.5, 21);
    ctx.fillRect(19, 6, 20.5, 7);
  });

  makeTex(scene, 'pet-bed', 64, 42, (ctx) => {
    ctx.fillStyle = '#5264B8';
    ctx.strokeStyle = '#2C3870';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(32, 22, 28, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE066';
    ctx.beginPath();
    ctx.ellipse(32, 21, 19, 10, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  makeTex(scene, 'icon-honey', 48, 48, (ctx) => {
    drawCircle(ctx, 24, 26, 15, '#FFC22E', '#9C620C', 2.8);
    drawCircle(ctx, 19, 20, 4, '#FFF2A6');
  });

  makeTex(scene, 'icon-alert', 38, 38, (ctx) => {
    drawCircle(ctx, 19, 19, 15, '#FF5964', '#FFFFFF', 2.8);
    fillRoundRect(ctx, 16.5, 9, 5, 13, 2.5, '#FFFFFF');
    drawCircle(ctx, 19, 27, 2.8, '#FFFFFF');
  });
}

export function generateAllTextures(scene) {
  generateTerrainTextures(scene);
  generateStructureTextures(scene);
  generateFarmPlotTextures(scene);
  generateClutterTextures(scene);
  generateJoaquinSprites(scene);
  generateFxAndIcons(scene);
  generateExpandedFarmTextures(scene);
  generateZombieAndZonesTextures(scene);
  generateSeasonalTextures(scene);
  generateExtraFunTextures(scene);
}
