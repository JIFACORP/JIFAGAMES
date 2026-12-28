// f1-chile-3d/js/world.js
// Implementa Prompts 1 (InstancedMesh >10.000 piezas), 3 (Reflejos planares + charcos + Fresnel),
// 4 (Faroles reales que iluminan pista y auto), 5 (Luz volumétrica con niebla animada) y 7 (Lluvia + ondas en charcos).
(function () {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const CIRCUIT_THEMES = [
    {
      name: "Desierto de Atacama",
      subtitle: "DESIERTO SECO · NOCHE ESTRELLADA",
      weather: "dry",
      wetness: 0.08,
      rippleStrength: 0.0,
      frostTint: 0.0,
      dustTint: 0.42,
      seed: 1011,
      fogColor: 0x160f16,
      skyTop: 0x070612,
      skyHorizon: 0x2a1820,
      lampColor: 0xffb347,
      neonPalette: [0xff6b35, 0xfacc15, 0x38bdf8, 0xff2e93, 0x34d399],
      buildingTint: [0x594542, 0x4b3b3d, 0x634d44, 0x3b323b],
      curveFreq: 0.0045,
      curveAmp: 0.72,
      rainDensity: 0.0
    },
    {
      name: "Circuito Temuco Real",
      subtitle: "AV. ALEMANIA · LLUVIA NEÓN",
      weather: "rain",
      wetness: 0.95,
      rippleStrength: 1.0,
      frostTint: 0.0,
      dustTint: 0.0,
      seed: 2026,
      fogColor: 0x0b121c,
      skyTop: 0x050912,
      skyHorizon: 0x152536,
      lampColor: 0xffc46b,
      neonPalette: [0x00f5d4, 0xff2a85, 0xfacc15, 0x38bdf8, 0x4ade80],
      buildingTint: [0x3d4959, 0x474f5c, 0x36434f, 0x4f464c],
      curveFreq: 0.0055,
      curveAmp: 0.92,
      rainDensity: 1.0
    },
    {
      name: "Cordillera de los Andes",
      subtitle: "FARELLONES · NIEVE NOCTURNA",
      weather: "snow",
      wetness: 0.55,
      rippleStrength: 0.0,
      frostTint: 0.42,
      dustTint: 0.0,
      seed: 3037,
      fogColor: 0x0d1829,
      skyTop: 0x050a18,
      skyHorizon: 0x1a304d,
      lampColor: 0xffd28a,
      neonPalette: [0x38bdf8, 0x818cf8, 0x22d3ee, 0xf472b6, 0xfacc15],
      buildingTint: [0x3b4a62, 0x46546b, 0x2f3c52, 0x525e73],
      curveFreq: 0.0062,
      curveAmp: 1.05,
      rainDensity: 0.0
    },
    {
      name: "Lagos y Araucarias",
      subtitle: "SUR DE CHILE · TORMENTA NEÓN",
      weather: "storm",
      wetness: 1.0,
      rippleStrength: 1.3,
      frostTint: 0.0,
      dustTint: 0.0,
      seed: 4049,
      fogColor: 0x08171a,
      skyTop: 0x040d11,
      skyHorizon: 0x102c30,
      lampColor: 0xffe082,
      neonPalette: [0x2dd4bf, 0x4ade80, 0x38bdf8, 0xfb7185, 0xfbbf24],
      buildingTint: [0x334b4a, 0x3b4d52, 0x2d4240, 0x465259],
      curveFreq: 0.0068,
      curveAmp: 1.15,
      rainDensity: 1.25
    },
    {
      name: "Glaciares de la Patagonia",
      subtitle: "TORRES DEL PAINE · HIELO Y NIEVE",
      weather: "ice",
      wetness: 0.84,
      rippleStrength: 0.0,
      frostTint: 0.62,
      dustTint: 0.0,
      seed: 5051,
      fogColor: 0x091322,
      skyTop: 0x040814,
      skyHorizon: 0x132b46,
      lampColor: 0x7dd3fc,
      neonPalette: [0x00e5ff, 0xa855f7, 0x22d3ee, 0x34d399, 0xf43f5e],
      buildingTint: [0x35465e, 0x2d3f57, 0x3f4e66, 0x29364a],
      curveFreq: 0.0074,
      curveAmp: 1.25,
      rainDensity: 0.0
    }
  ];

  const ROAD_WIDTH = 17.0;
  const CHUNK_LEN = 240.0;
  const LAMP_STEP = 24.0;

  // Shader Prompt 3 (Reflejo planar + charcos con ruido + Fresnel) + Prompt 7 (Ondas solo donde llueve) + Clima real chileno
  function createWetRoadMaterial(theme, reflectionRT, perfTier) {
    const isLow = perfTier === "low";
    return new THREE.ShaderMaterial({
      uniforms: {
        tReflection: { value: reflectionRT ? reflectionRT.texture : null },
        uHasReflection: { value: reflectionRT ? 1.0 : 0.0 },
        uTime: { value: 0 },
        uScrollZ: { value: 0 },
        uRoadWidth: { value: ROAD_WIDTH },
        uLampColor: { value: new THREE.Color(theme.lampColor) },
        uFogColor: { value: new THREE.Color(theme.fogColor) },
        uCurvature: { value: 0 },
        uWetness: { value: theme.wetness },
        uRainStrength: { value: isLow ? theme.rippleStrength * 0.5 : theme.rippleStrength },
        uFrostTint: { value: theme.frostTint },
        uDustTint: { value: theme.dustTint },
        uCarPos: { value: new THREE.Vector3(0, 0, 0) }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec4 vClipPos;
        varying float vDist;
        uniform float uCurvature;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float dz = max(0.0, -(wp.z - cameraPosition.z));
          wp.x += uCurvature * dz * dz * 0.00055;
          vWorldPos = wp.xyz;
          vDist = dz;
          vec4 cp = projectionMatrix * viewMatrix * wp;
          vClipPos = cp;
          gl_Position = cp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying vec4 vClipPos;
        varying float vDist;

        uniform sampler2D tReflection;
        uniform float uHasReflection;
        uniform float uTime;
        uniform float uScrollZ;
        uniform float uRoadWidth;
        uniform vec3 uLampColor;
        uniform vec3 uFogColor;
        uniform float uWetness;
        uniform float uRainStrength;
        uniform float uFrostTint;
        uniform float uDustTint;
        uniform vec3 uCarPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise(p);
            p *= 2.07;
            a *= 0.5;
          }
          return v;
        }

        // Prompt 7: Ondas circulares donde cae cada gota de lluvia (0.0 en desierto seco y nieve!)
        vec2 rainRipples(vec2 p, float distFade) {
          if (distFade <= 0.01 || uRainStrength <= 0.01) return vec2(0.0);
          vec2 offset = vec2(0.0);
          for (int layer = 0; layer < 2; layer++) {
            float scale = layer == 0 ? 1.45 : 2.35;
            vec2 gp = p * scale;
            vec2 cell = floor(gp);
            vec2 f = fract(gp) - 0.5;
            float rnd = hash21(cell + float(layer) * 31.7);
            float t = fract(uTime * (0.95 + rnd * 0.6) + rnd * 7.13);
            vec2 center = (vec2(hash21(cell + 1.3), hash21(cell + 5.7)) - 0.5) * 0.55;
            vec2 d = f - center;
            float r = length(d);
            float ring = sin((r - t * 0.48) * 38.0) * exp(-abs(r - t * 0.48) * 16.0) * (1.0 - t);
            offset += normalize(d + 0.0001) * ring;
          }
          return offset * 0.018 * distFade * uRainStrength;
        }

        void main() {
          float worldZ = vWorldPos.z - uScrollZ;
          float roadX = vWorldPos.x;
          vec2 asphaltCoord = vec2(roadX, worldZ);

          // Prompt 2: Asfalto oscuro + grano fino + grietas procedurales
          float grain = noise(asphaltCoord * 4.5);
          float crackNoise = abs(fbm(asphaltCoord * 0.42) - 0.5);
          float crack = 1.0 - smoothstep(0.008, 0.024, crackNoise);

          // Asfalto más mate y cálido en Atacama seco, más oscuro y brillante en lluvia/hielo
          vec3 dryTone = vec3(0.042, 0.036, 0.032);
          vec3 wetTone = vec3(0.016, 0.020, 0.028);
          vec3 baseAsphalt = mix(dryTone, wetTone, uWetness) * (0.85 + grain * 0.3);
          baseAsphalt *= (1.0 - crack * 0.65);

          float halfW = uRoadWidth * 0.5;
          float absX = abs(roadX);

          // Polvo seco del desierto en las bermas de Atacama
          if (uDustTint > 0.01) {
            float dustBand = smoothstep(halfW - 3.6, halfW - 0.4, absX) * (0.55 + 0.45 * fbm(asphaltCoord * 0.25));
            baseAsphalt = mix(baseAsphalt, vec3(0.16, 0.10, 0.06), dustBand * uDustTint);
          }

          // Escarcha y hielo azulado en Andes y Patagonia
          if (uFrostTint > 0.01) {
            float frostNoise = fbm(asphaltCoord * 0.22);
            float frostEdge = smoothstep(halfW - 4.2, halfW - 0.6, absX);
            float frostMask = clamp((frostEdge * 0.7 + smoothstep(0.56, 0.78, frostNoise) * 0.45) * uFrostTint, 0.0, 0.65);
            baseAsphalt = mix(baseAsphalt, vec3(0.24, 0.34, 0.46), frostMask);
          }

          // Pianos (kerbs) en los bordes exteriores
          float kerbZone = smoothstep(halfW - 1.15, halfW - 1.05, absX) * (1.0 - smoothstep(halfW - 0.05, halfW + 0.05, absX));
          float kerbStripe = step(0.5, fract(worldZ * 0.22));
          vec3 kerbCol = mix(vec3(0.72, 0.06, 0.06), vec3(0.75, 0.78, 0.82), kerbStripe);
          baseAsphalt = mix(baseAsphalt, kerbCol * 0.48, kerbZone);

          // Doble línea amarilla junto al piano
          float yLine1 = smoothstep(0.11, 0.04, abs(absX - (halfW - 1.45)));
          float yLine2 = smoothstep(0.11, 0.04, abs(absX - (halfW - 1.72)));
          baseAsphalt = mix(baseAsphalt, vec3(0.85, 0.62, 0.10), max(yLine1, yLine2) * 0.58);

          // Líneas discontinuas de 3 carriles
          float dash = step(0.42, fract(worldZ * 0.11));
          float laneLine = max(
            smoothstep(0.11, 0.04, abs(roadX - 2.65)),
            smoothstep(0.11, 0.04, abs(roadX + 2.65))
          ) * dash;
          baseAsphalt = mix(baseAsphalt, vec3(0.72, 0.76, 0.84), laneLine * 0.58);

          // Prompt 9: Oclusión ambiental en las juntas laterales (vereda / barandas)
          float curbAO = smoothstep(halfW - 2.2, halfW + 0.3, absX);
          baseAsphalt *= (1.0 - curbAO * 0.55);

          // Prompt 3: Mapa de charcos/hielo con ruido FBM escalado por uWetness (0.08 en Atacama seco!)
          float puddleRaw = fbm(asphaltCoord * vec2(0.14, 0.085));
          float puddleMask = smoothstep(0.42, 0.62, puddleRaw) * uWetness;

          // Prompt 7: Ondas de lluvia fuertes cerca de la cámara (desactivadas en seco/nieve)
          float rippleFade = 1.0 - smoothstep(10.0, 58.0, vDist);
          vec2 rippleUV = rainRipples(asphaltCoord * 0.55, rippleFade) * (0.35 + puddleMask * 0.95);

          // Prompt 4: Iluminación real de los faroles en el asfalto
          float lampPhase = mod(worldZ, 24.0) - 12.0;
          float lampDistL = length(vec2(roadX + halfW - 0.5, lampPhase));
          float lampDistR = length(vec2(roadX - halfW + 0.5, lampPhase));
          float lampPool = exp(-lampDistL * lampDistL * 0.022) + exp(-lampDistR * lampDistR * 0.022);
          vec3 streetLight = uLampColor * lampPool * (0.16 + puddleMask * 0.22);

          // Luz de los faros del auto del jugador delante de él
          vec2 toHead = vec2(roadX - uCarPos.x, vWorldPos.z - (uCarPos.z - 8.5));
          float headPool = exp(-dot(toHead, toHead) * 0.032) * smoothstep(3.0, -3.0, vWorldPos.z - uCarPos.z);
          vec3 carLight = vec3(0.65, 0.78, 0.95) * headPool * 0.18;

          // Prompt 3: Reflejo planar + Fresnel al mirar de lado / ángulo rasante
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 N = normalize(vec3(rippleUV.x * 18.0, 1.0, rippleUV.y * 18.0));
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
          fresnel = clamp(0.22 + fresnel * 0.78, 0.0, 1.0);

          vec3 reflColor = vec3(0.0);
          if (uHasReflection > 0.5 && uWetness > 0.05) {
            vec2 ndc = (vClipPos.xy / max(0.0001, vClipPos.w)) * 0.5 + 0.5;
            vec2 reflUv = vec2(ndc.x, 1.0 - ndc.y) + rippleUV;
            // Fuera del charco muestreo más borroso/rugoso
            float blurAmt = mix(0.014, 0.0012, puddleMask);
            vec3 r0 = texture2D(tReflection, clamp(reflUv, 0.002, 0.998)).rgb;
            vec3 r1 = texture2D(tReflection, clamp(reflUv + vec2(blurAmt, 0.0), 0.002, 0.998)).rgb;
            vec3 r2 = texture2D(tReflection, clamp(reflUv - vec2(blurAmt, 0.0), 0.002, 0.998)).rgb;
            vec3 r3 = texture2D(tReflection, clamp(reflUv + vec2(0.0, blurAmt * 1.6), 0.002, 0.998)).rgb;
            reflColor = (r0 * 0.4 + (r1 + r2 + r3) * 0.2);
          }

          float reflStrength = mix(0.04, 0.88, puddleMask) * fresnel * uWetness;
          vec3 col = baseAsphalt + streetLight + carLight;
          col = mix(col, col * 0.35 + reflColor * 0.95, reflStrength);

          // Brillo especular sobre charcos/hielo bajo los faroles
          col += uLampColor * puddleMask * lampPool * fresnel * 0.16;

          // Niebla nocturna de profundidad
          float fogFactor = 1.0 - exp(-vDist * vDist * 0.000046);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }

  // Prompt 5: Material de cono de luz volumétrica con niebla animada
  function createVolumetricConeMaterial(lampColorHex) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(lampColorHex) }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vNormal = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uTime;
        uniform vec3 uColor;
        void main() {
          float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 1.6);
          float verticalFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float drift = 0.78 + 0.22 * sin(vUv.y * 12.0 - uTime * 1.8 + vUv.x * 6.283);
          float alpha = edge * verticalFade * drift * 0.14;
          gl_FragColor = vec4(uColor * 1.35, alpha);
        }
      `
    });
  }

  // Prompt 1: Construye un chunk de ciudad de 240u con miles de piezas InstancedMesh desde UNA sola caja base
  function buildCityChunk(theme, materials, perfTier) {
    const group = new THREE.Group();
    const rng = mulberry32(theme.seed);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    const facadeList = []; // edificios, cornisas, columnas, balcones
    const metalList = [];  // faroles, postes, tuberías, pórticos, barandas, cables
    const winList = [];    // ventanas iluminadas HDR
    const neonList = [];   // letreros neón y semáforos emisivos
    const lampHeadList = []; // cabezales de faroles HDR

    const pushItem = (arr, x, y, z, sx, sy, sz, colorHex) => {
      arr.push({ x, y, z, sx, sy, sz, color: colorHex });
    };

    const detailLevel = perfTier === "low" ? 0 : (perfTier === "mid" ? 1 : 2);
    const halfW = ROAD_WIDTH * 0.5;
    const sidewalkX = halfW + 1.6;

    // 1. Edificios a ambos lados + cornisas + columnas + ventanas + tuberías + letreros neón
    for (let side = -1; side <= 1; side += 2) {
      let z = 0;
      while (z < CHUNK_LEN) {
        const bLen = 11 + rng() * 11;
        const bDepth = 8 + rng() * 9;
        const bHeight = 16 + rng() * 34;
        const bx = side * (sidewalkX + 1.5 + bDepth * 0.5);
        const bz = -(z + bLen * 0.5);
        const tint = theme.buildingTint[Math.floor(rng() * theme.buildingTint.length)];

        // Cuerpo principal del edificio
        pushItem(facadeList, bx, bHeight * 0.5, bz, bDepth, bHeight, bLen - 0.6, tint);

        // Cornisas horizontales y molduras
        const floors = Math.max(3, Math.floor(bHeight / 3.6));
        const faceX = side * (sidewalkX + 1.45);
        for (let f = 1; f <= floors; f++) {
          const fy = f * 3.5;
          if (fy > bHeight - 0.8) break;
          // Cornisa
          if (detailLevel >= 1 || f % 2 === 0) {
            pushItem(facadeList, faceX - side * 0.12, fy, bz, 0.35, 0.24, bLen - 0.5, 0x262e3a);
          }
          // Ventanas iluminadas (emisivas HDR) con variación determinista
          const winCols = detailLevel === 0 ? 2 : (detailLevel === 1 ? 3 : 4);
          for (let wc = 0; wc < winCols; wc++) {
            const litChance = f <= 2 ? 0.68 : 0.42;
            if (rng() < litChance) {
              const wz = -(z + 1.4 + (wc + 0.5) * ((bLen - 2.8) / winCols));
              const wColor = rng() < 0.78 ? 0xffdfa0 : theme.neonPalette[Math.floor(rng() * theme.neonPalette.length)];
              pushItem(winList, faceX - side * 0.08, fy - 1.45, wz, 0.14, 1.8, 1.55, wColor);
            }
          }
        }

        // Columnas verticales, tuberías y detalles metálicos en fachada
        const colCount = detailLevel === 0 ? 2 : (detailLevel === 1 ? 3 : 5);
        for (let c = 0; c < colCount; c++) {
          const cz = -(z + 0.8 + (c / Math.max(1, colCount - 1)) * (bLen - 1.6));
          pushItem(facadeList, faceX - side * 0.14, bHeight * 0.5, cz, 0.28, bHeight, 0.36, 0x242c38);
          if (detailLevel >= 1 && rng() < 0.55) {
            // Tubería metálica vertical oxidada
            pushItem(metalList, faceX - side * 0.26, bHeight * 0.42, cz + 0.55, 0.14, bHeight * 0.82, 0.14, 0x52463d);
          }
        }

        // Unidades de aire acondicionado / techos (solo mid/high)
        if (detailLevel >= 1) {
          const acCount = detailLevel === 2 ? 4 : 2;
          for (let a = 0; a < acCount; a++) {
            const ay = 4 + rng() * (bHeight - 6);
            const az = -(z + 1.5 + rng() * (bLen - 3));
            pushItem(metalList, faceX - side * 0.38, ay, az, 0.55, 0.45, 0.75, 0x3b444f);
          }
        }

        // Letreros Neón sobresaliendo hacia la avenida (Prompt 4)
        const neonCount = detailLevel === 0 ? 1 : (detailLevel === 1 ? 2 : 3);
        for (let n = 0; n < neonCount; n++) {
          if (rng() < 0.75) {
            const ny = 5.2 + rng() * 14.0;
            const nz = -(z + 2 + rng() * (bLen - 4));
            const nCol = theme.neonPalette[Math.floor(rng() * theme.neonPalette.length)];
            const isVertical = rng() < 0.65;
            if (isVertical) {
              pushItem(neonList, faceX - side * 0.95, ny, nz, 0.22, 3.8 + rng() * 2.8, 1.05, nCol);
              // Soporte metálico del letrero
              pushItem(metalList, faceX - side * 0.45, ny + 1.2, nz, 0.95, 0.10, 0.10, 0x2c333f);
              pushItem(metalList, faceX - side * 0.45, ny - 1.2, nz, 0.95, 0.10, 0.10, 0x2c333f);
            } else {
              pushItem(neonList, faceX - side * 0.65, ny, nz, 0.24, 1.15, 3.6 + rng() * 2.2, nCol);
            }
          }
        }

        z += bLen;
      }

      // 2. Vereda, barandas metálicas y bolardos cada 4u
      pushItem(facadeList, side * (halfW + 1.25), 0.18, -CHUNK_LEN * 0.5, 2.5, 0.36, CHUNK_LEN, 0x2c3340);
      const bollardStep = detailLevel === 0 ? 8 : 4;
      for (let bz = 2; bz < CHUNK_LEN; bz += bollardStep) {
        pushItem(metalList, side * (halfW + 0.35), 0.55, -bz, 0.16, 0.85, 0.16, 0x454f5e);
        if (detailLevel >= 2) {
          pushItem(neonList, side * (halfW + 0.35), 0.96, -bz, 0.17, 0.08, 0.17, theme.lampColor);
        }
      }
    }

    // 3. Faroles callejeros, cables aéreos, pórticos y semáforos cada LAMP_STEP (24u)
    const volConeMat = createVolumetricConeMaterial(theme.lampColor);
    const volConeGeo = new THREE.ConeGeometry(4.8, 11.5, 14, 1, true);

    for (let lz = 12; lz < CHUNK_LEN; lz += LAMP_STEP) {
      for (let side = -1; side <= 1; side += 2) {
        const px = side * (halfW + 0.65);
        // Poste
        pushItem(metalList, px, 5.4, -lz, 0.24, 10.8, 0.24, 0x3b444f);
        // Brazo inclinado hacia la pista
        pushItem(metalList, px - side * 1.4, 10.65, -lz, 2.9, 0.18, 0.18, 0x4b5563);
        // Cabezal luminoso HDR
        pushItem(lampHeadList, px - side * 2.55, 10.45, -lz, 0.95, 0.18, 0.42, theme.lampColor);

        // Prompt 5: Cono de luz volumétrica debajo del farol
        if (detailLevel >= 1 || lz % (LAMP_STEP * 2) === 12) {
          const cone = new THREE.Mesh(volConeGeo, volConeMat);
          cone.position.set(px - side * 2.55, 4.75, -lz);
          group.add(cone);
        }
      }

      // Cable aéreo / pórtico con semáforos cada 48u
      if (Math.round(lz) % 48 === 12) {
        pushItem(metalList, 0, 10.2, -lz, ROAD_WIDTH + 1.6, 0.18, 0.22, 0x262e3a);
        // 3 Semáforos F1 / ciudad colgando del pórtico
        [-4.2, 0, 4.2].forEach((sx, idx) => {
          pushItem(metalList, sx, 9.65, -lz, 0.52, 0.95, 0.35, 0x161b24);
          const sigColor = idx === 1 ? 0x22c55e : theme.neonPalette[idx % theme.neonPalette.length];
          pushItem(neonList, sx, 9.65, -lz + 0.2, 0.28, 0.28, 0.08, sigColor);
        });
      }
    }

    // Construir los InstancedMesh desde la única caja base (mínimas llamadas de dibujo)
    function makeInstanced(list, mat, hdrMult) {
      const mesh = new THREE.InstancedMesh(unitBox, mat, Math.max(1, list.length));
      mesh.frustumCulled = false;
      const dummy = new THREE.Object3D();
      const col = new THREE.Color();
      for (let i = 0; i < list.length; i++) {
        const it = list[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        col.setHex(it.color);
        if (hdrMult && hdrMult !== 1) col.multiplyScalar(hdrMult);
        mesh.setColorAt(i, col);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      return mesh;
    }

    const totalPieces = facadeList.length + metalList.length + winList.length + neonList.length + lampHeadList.length;

    group.add(makeInstanced(facadeList, materials.facadeMat, 1.0));
    group.add(makeInstanced(metalList, materials.metalMat, 1.0));
    group.add(makeInstanced(winList, materials.winMat, 1.9));
    group.add(makeInstanced(neonList, materials.neonMat, 2.7));
    group.add(makeInstanced(lampHeadList, materials.lampMat, 3.4));

    return { group, volConeMat, totalPieces };
  }

  // Clima real por localidad: polvo dorado en Atacama seco, copos de nieve en Andes/Patagonia, lluvia inclinada en Temuco/Lagos
  function createWeatherSystem(theme, perfTier) {
    const rng = mulberry32(9981);

    // 1. DESIERTO DE ATACAMA (SECO): motas finas de polvo dorado brillando bajo los faroles, CERO lluvia
    if (theme.weather === "dry") {
      const count = perfTier === "low" ? 160 : (perfTier === "mid" ? 320 : 520);
      const pos = new Float32Array(count * 3);
      const seeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (rng() - 0.5) * 28;
        pos[i * 3 + 1] = 0.5 + rng() * 13;
        pos[i * 3 + 2] = -rng() * 82 + 8;
        seeds[i] = rng();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: 0 },
          uLampColor: { value: new THREE.Color(theme.lampColor) }
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uSpeed;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            p.x += sin(uTime * 0.7 + aSeed * 12.0) * 1.1;
            p.y += cos(uTime * 0.5 + aSeed * 9.0) * 0.35;
            p.z = mod(p.z + uTime * (4.0 + uSpeed * 22.0) + 82.0, 90.0) - 82.0;
            float nearLamp = smoothstep(3.5, 9.0, abs(p.x)) * smoothstep(14.0, 8.5, abs(p.x));
            vAlpha = (1.0 - smoothstep(18.0, 72.0, -p.z)) * (0.14 + nearLamp * 0.34);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((24.0 + aSeed * 18.0) / max(1.0, -mv.z), 1.5, 5.0);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          precision mediump float;
          uniform vec3 uLampColor;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.08, d);
            gl_FragColor = vec4(uLampColor * 1.25, soft * vAlpha);
          }
        `
      });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      return { lines: pts, mat };
    }

    // 2. CORDILLERA DE LOS ANDES & PATAGONIA: copos de nieve cayendo con deriva de viento
    if (theme.weather === "snow" || theme.weather === "ice") {
      const count = perfTier === "low" ? 320 : (perfTier === "mid" ? 680 : 1100);
      const pos = new Float32Array(count * 3);
      const seeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (rng() - 0.5) * 32;
        pos[i * 3 + 1] = rng() * 18;
        pos[i * 3 + 2] = -rng() * 86 + 10;
        seeds[i] = rng();
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
      const windX = theme.weather === "ice" ? 4.2 : 1.4;
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: 0 },
          uWindX: { value: windX },
          uLampColor: { value: new THREE.Color(theme.lampColor) }
        },
        vertexShader: /* glsl */ `
          attribute float aSeed;
          uniform float uTime;
          uniform float uSpeed;
          uniform float uWindX;
          varying float vGlow;
          varying float vAlpha;
          void main() {
            vec3 p = position;
            float fall = mod(uTime * (2.6 + aSeed * 2.2), 18.0);
            p.y = mod(p.y - fall + 18.0, 18.0);
            p.x = mod(p.x + uTime * uWindX + sin(uTime * 1.6 + aSeed * 15.0) * 1.2 + 16.0, 32.0) - 16.0;
            p.z = mod(p.z + uTime * (6.0 + uSpeed * 26.0) + 86.0, 96.0) - 86.0;
            float nearLamp = smoothstep(4.0, 9.5, abs(p.x)) * smoothstep(14.0, 8.5, abs(p.x));
            vGlow = nearLamp;
            vAlpha = (1.0 - smoothstep(22.0, 78.0, -p.z)) * (0.42 + nearLamp * 0.35);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((36.0 + aSeed * 28.0) / max(1.0, -mv.z), 2.0, 7.5);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          precision mediump float;
          uniform vec3 uLampColor;
          varying float vGlow;
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float soft = smoothstep(0.5, 0.1, d);
            vec3 col = mix(vec3(0.86, 0.94, 1.0), uLampColor * 1.35, vGlow * 0.5);
            gl_FragColor = vec4(col, soft * vAlpha);
          }
        `
      });
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      return { lines: pts, mat };
    }

    // 3. TEMUCO & LAGOS (LLUVIA / TORMENTA): trazos finos inclinados que brillan cerca de los faroles
    const mult = theme.weather === "storm" ? 1.25 : 1.0;
    const count = Math.round((perfTier === "low" ? 400 : (perfTier === "mid" ? 800 : 1300)) * mult);
    const positions = new Float32Array(count * 6);
    const seeds = new Float32Array(count * 2);

    for (let i = 0; i < count; i++) {
      const x = (rng() - 0.5) * 32;
      const y = rng() * 18;
      const z = -rng() * 88 + 10;
      const len = 0.65 + rng() * 0.75;
      const slant = theme.weather === "storm" ? 0.24 : 0.14;
      const idx = i * 6;
      positions[idx] = x;
      positions[idx + 1] = y;
      positions[idx + 2] = z;
      positions[idx + 3] = x + slant;
      positions[idx + 4] = y - len;
      positions[idx + 5] = z;
      seeds[i * 2] = rng();
      seeds[i * 2 + 1] = rng();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 1 },
        uLampColor: { value: new THREE.Color(theme.lampColor) }
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uSpeed;
        varying float vGlow;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          float fall = mod(uTime * (20.0 + aSeed * 8.0), 18.0);
          p.y = mod(p.y - fall + 18.0, 18.0);
          p.z = mod(p.z + uTime * (12.0 + uSpeed * 28.0) + 88.0, 98.0) - 88.0;
          // Brilla más cuando cae cerca de los faroles laterales (|x| ~ 7..10)
          float nearLamp = smoothstep(4.0, 9.5, abs(p.x)) * smoothstep(14.0, 8.5, abs(p.x));
          vGlow = nearLamp;
          vAlpha = (1.0 - smoothstep(22.0, 76.0, -p.z)) * (0.14 + nearLamp * 0.26);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uLampColor;
        varying float vGlow;
        varying float vAlpha;
        void main() {
          vec3 col = mix(vec3(0.68, 0.82, 0.98), uLampColor * 1.5, vGlow);
          gl_FragColor = vec4(col, vAlpha);
        }
      `
    });

    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    return { lines, mat };
  }

  function createWorld(scene, trackIndex, reflectionRT, perfTier) {
    const theme = CIRCUIT_THEMES[trackIndex % CIRCUIT_THEMES.length];
    const T = window.F1Textures;

    scene.background = new THREE.Color(theme.skyTop);
    scene.fog = new THREE.FogExp2(theme.fogColor, theme.weather === "dry" ? 0.0046 : 0.0068);

    // Materiales PBR compartidos (Prompt 2 & 4)
    const facadePBR = T.createFacadePBR();
    const rustPBR = T.createRustMetalPBR();
    const winTex = T.createWindowTexture();

    const materials = {
      facadeMat: new THREE.MeshStandardMaterial({
        map: facadePBR.map,
        normalMap: facadePBR.normalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: facadePBR.roughnessMap,
        roughness: 0.78,
        metalness: 0.12
      }),
      metalMat: new THREE.MeshStandardMaterial({
        map: rustPBR.map,
        normalMap: rustPBR.normalMap,
        roughnessMap: rustPBR.roughnessMap,
        roughness: 0.55,
        metalness: 0.75
      }),
      winMat: new THREE.MeshBasicMaterial({
        map: winTex
      }),
      neonMat: new THREE.MeshBasicMaterial({
        color: 0xffffff
      }),
      lampMat: new THREE.MeshBasicMaterial({
        color: 0xffffff
      })
    };

    // Dos chunks reciclables de 240u = 480u de avenida continua
    const chunkA = buildCityChunk(theme, materials, perfTier);
    const chunkB = buildCityChunk(theme, materials, perfTier);
    chunkA.group.position.z = 20;
    chunkB.group.position.z = 20 - CHUNK_LEN;
    scene.add(chunkA.group, chunkB.group);

    // Asfalto adaptado al clima (seco en Atacama, mojado espejo en Temuco/Lagos, escarcha/hielo en Andes/Patagonia)
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 2.2, 260, 24, 60);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = createWetRoadMaterial(theme, reflectionRT, perfTier);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -110);
    scene.add(roadMesh);

    // Luz real de faroles que ilumina la carrocería del auto cuando pasa por debajo (Prompt 4)
    const movingLampL = new THREE.PointLight(theme.lampColor, 2.8, 28, 1.5);
    const movingLampR = new THREE.PointLight(theme.lampColor, 2.8, 28, 1.5);
    movingLampL.position.set(-ROAD_WIDTH * 0.5, 9.8, -6);
    movingLampR.position.set(ROAD_WIDTH * 0.5, 9.8, -6);
    scene.add(movingLampL, movingLampR);

    // Partículas climáticas por localidad (polvo / nieve / lluvia)
    const rain = createWeatherSystem(theme, perfTier);
    scene.add(rain.lines);

    const totalInstancedPieces = chunkA.totalPieces + chunkB.totalPieces;

    function update(dt, elapsed, scrollZ, speedNorm, curvature, carPos) {
      // Reciclar chunks sin saltos
      const offset = scrollZ % CHUNK_LEN;
      chunkA.group.position.z = 20 + offset;
      chunkB.group.position.z = 20 + offset - CHUNK_LEN;

      // Mover los faroles reales al ritmo del paso del auto por debajo
      const lampZ = (scrollZ % LAMP_STEP) - LAMP_STEP * 0.5;
      movingLampL.position.z = lampZ;
      movingLampR.position.z = lampZ;

      roadMat.uniforms.uTime.value = elapsed;
      roadMat.uniforms.uScrollZ.value = scrollZ;
      roadMat.uniforms.uCurvature.value = curvature;
      if (carPos) roadMat.uniforms.uCarPos.value.copy(carPos);

      chunkA.volConeMat.uniforms.uTime.value = elapsed;
      chunkB.volConeMat.uniforms.uTime.value = elapsed;

      rain.mat.uniforms.uTime.value = elapsed;
      rain.mat.uniforms.uSpeed.value = speedNorm;
    }

    return {
      theme,
      roadMesh,
      roadMat,
      rainLines: rain.lines,
      totalInstancedPieces,
      ROAD_WIDTH,
      update
    };
  }

  window.F1World = {
    CIRCUIT_THEMES,
    ROAD_WIDTH,
    createWorld
  };
})();
