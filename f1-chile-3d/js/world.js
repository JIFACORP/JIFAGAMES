// f1-chile-3d/js/world.js
// Geografía auténtica de Chile por circuito (Desierto de Atacama sin edificios, Temuco urbano,
// Cordillera nevada, Bosque de Araucarias + Lago, Glaciares de Torres del Paine)
// + Curvatura 3D espacial unificada en todo el mundo (pista, terreno, InstancedMesh, conos de luz y carteles chevron)
// + Los 10 prompts técnicos (InstancedMesh, PBR, Reflejos planares, Bloom HDR, Luz volumétrica, Clima real).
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

  // 16 sectores por vuelta de 3600u (225u cada sector): rectas reales + curvas rápidas + eses + horquillas
  const CIRCUIT_THEMES = [
    {
      name: "Desierto de Atacama",
      subtitle: "RUTA DEL DESIERTO · CIELO ESTRELLADO",
      biome: "desert",
      weather: "dry",
      wetness: 0.06,
      rippleStrength: 0.0,
      frostTint: 0.0,
      dustTint: 0.52,
      seed: 1011,
      fogColor: 0x170e12,
      skyTop: 0x050510,
      groundColor: 0x3b2116,
      lampColor: 0xffb347,
      lampStep: 48,
      neonPalette: [0xff8c42, 0xfacc15, 0xff5a36],
      rockPalette: [0x8c4a32, 0x733b28, 0xa1583c, 0x5c2f22],
      // Rectas largas del desierto + curvones rápidos del Valle de la Luna
      sectors: [0, 0.85, 0.55, 0, -0.95, -0.65, 0, 1.10, 0, -0.80, 0.80, 0, -1.05, 0, 0.75, 0]
    },
    {
      name: "Circuito Temuco Real",
      subtitle: "AV. ALEMANIA · LLUVIA NEÓN",
      biome: "city",
      weather: "rain",
      wetness: 0.95,
      rippleStrength: 1.0,
      frostTint: 0.0,
      dustTint: 0.0,
      seed: 2026,
      fogColor: 0x0b121c,
      skyTop: 0x050912,
      groundColor: 0x141a24,
      lampColor: 0xffc46b,
      lampStep: 24,
      neonPalette: [0x00f5d4, 0xff2a85, 0xfacc15, 0x38bdf8, 0x4ade80],
      buildingTint: [0x3d4959, 0x474f5c, 0x36434f, 0x4f464c],
      // Esquinas urbanas reales: Av. Alemania -> Prat -> Isla Cautín -> UFRO -> Pablo Neruda
      sectors: [0, 1.05, 0, -1.15, 0, 0.90, -0.90, 0, 1.25, 0.45, -1.10, 0, 1.00, -1.00, 0.65, 0]
    },
    {
      name: "Cordillera de los Andes",
      subtitle: "CARACOLES DE FARELLONES · NIEVE",
      biome: "mountain",
      weather: "snow",
      wetness: 0.55,
      rippleStrength: 0.0,
      frostTint: 0.45,
      dustTint: 0.0,
      seed: 3037,
      fogColor: 0x0d1829,
      skyTop: 0x050a18,
      groundColor: 0x243247,
      lampColor: 0xffd28a,
      lampStep: 36,
      neonPalette: [0xfacc15, 0xf97316, 0x38bdf8],
      rockPalette: [0x333d4d, 0x3f4b5e, 0x293240, 0x4a566b],
      // Famosos Caracoles de Farellones: horquillas enlazadas de montaña
      sectors: [0, 1.25, 0.35, -1.30, -0.35, 1.20, 0, -1.15, 1.15, 0, -1.35, 0.25, 1.15, -0.95, 0.55, 0]
    },
    {
      name: "Lagos y Araucarias",
      subtitle: "SUR DE CHILE · BOSQUE Y TORMENTA",
      biome: "forest",
      weather: "storm",
      wetness: 1.0,
      rippleStrength: 1.3,
      frostTint: 0.0,
      dustTint: 0.0,
      seed: 4049,
      fogColor: 0x08171a,
      skyTop: 0x040d11,
      groundColor: 0x102419,
      lampColor: 0xffe082,
      lampStep: 32,
      neonPalette: [0xfbbf24, 0x34d399, 0x38bdf8],
      // Eses fluidas bordeando el lago y bosque de araucarias
      sectors: [0, -1.00, -0.75, 0.95, 0.85, 0, -1.25, 0, 1.15, -1.05, 0.95, 0, -1.20, 0.85, 0, 0]
    },
    {
      name: "Glaciares de la Patagonia",
      subtitle: "TORRES DEL PAINE · HIELO AUSTRAL",
      biome: "glacier",
      weather: "ice",
      wetness: 0.85,
      rippleStrength: 0.0,
      frostTint: 0.65,
      dustTint: 0.0,
      seed: 5051,
      fogColor: 0x091322,
      skyTop: 0x040814,
      groundColor: 0x16293d,
      lampColor: 0x7dd3fc,
      lampStep: 36,
      neonPalette: [0x00e5ff, 0x38bdf8, 0x34d399],
      rockPalette: [0x384454, 0x465468, 0x2c3645, 0x536378],
      // Curvas técnicas rápidas y horquillas entre glaciares
      sectors: [0, 1.20, -1.20, 0, 1.38, 0.60, -1.30, 0, 1.10, -1.15, 1.15, 0, -1.38, 0.85, -0.65, 0]
    }
  ];

  const ROAD_WIDTH = 17.0;
  const CHUNK_LEN = 240.0;
  const LAP_DIST = 3600.0;

  // Curvatura suave determinista en cualquier distancia S del circuito
  function sampleTrackCurve(theme, dist) {
    const sectors = theme.sectors;
    const n = sectors.length;
    const segLen = LAP_DIST / n; // 225u por sector
    const wrapped = ((dist % LAP_DIST) + LAP_DIST) % LAP_DIST;
    const fIdx = wrapped / segLen;
    const i0 = Math.floor(fIdx) % n;
    const i1 = (i0 + 1) % n;
    const t = fIdx - Math.floor(fIdx);
    // Interpolación coseno/smoothstep para entrada y salida de curva súper natural
    const s = t * t * (3 - 2 * t);
    return sectors[i0] * (1 - s) + sectors[i1] * s;
  }

  // Desplazamiento lateral 3D exacto para cualquier distancia dz delante del jugador (z = -dz)
  function bendOffsetAtDz(dz, curveNear, curveFar) {
    if (dz <= 0) return 0;
    return curveNear * dz * dz * 0.0022 + curveFar * dz * dz * dz * 0.000012;
  }

  function bendSlopeAtDz(dz, curveNear, curveFar) {
    if (dz <= 0) return 0;
    return curveNear * 2.0 * dz * 0.0022 + curveFar * 3.0 * dz * dz * 0.000012;
  }

  // Inyecta la misma curvatura 3D en cualquier MeshStandardMaterial / MeshBasicMaterial (incl. InstancedMesh!)
  function applyWorldBend(mat, bendUniforms, keySuffix) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uCurveNear = bendUniforms.uCurveNear;
      shader.uniforms.uCurveFar = bendUniforms.uCurveFar;
      shader.vertexShader =
        "uniform float uCurveNear;\nuniform float uCurveFar;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
          vec4 mvPosition = vec4( transformed, 1.0 );
          #ifdef USE_INSTANCING
            mvPosition = instanceMatrix * mvPosition;
          #endif
          vec4 bendWorldPos = modelMatrix * mvPosition;
          float bendDz = max( 0.0, -bendWorldPos.z );
          bendWorldPos.x += uCurveNear * bendDz * bendDz * 0.0022 + uCurveFar * bendDz * bendDz * bendDz * 0.000012;
          mvPosition = viewMatrix * bendWorldPos;
          gl_Position = projectionMatrix * mvPosition;
          `
        );
    };
    mat.customProgramCacheKey = () => "f1_world_bend_" + (keySuffix || "std");
    return mat;
  }

  // Shader Asfalto F1 con vLocalX (las líneas, pianos y charcos doblan perfecto junto con la curva!)
  function createWetRoadMaterial(theme, reflectionRT, perfTier, bendUniforms) {
    const isLow = perfTier === "low";
    return new THREE.ShaderMaterial({
      uniforms: {
        tReflection: { value: reflectionRT ? reflectionRT.texture : null },
        uHasReflection: { value: reflectionRT ? 1.0 : 0.0 },
        uTime: { value: 0 },
        uScrollZ: { value: 0 },
        uRoadWidth: { value: ROAD_WIDTH },
        uLampColor: { value: new THREE.Color(theme.lampColor) },
        uLampStep: { value: theme.lampStep || 24.0 },
        uFogColor: { value: new THREE.Color(theme.fogColor) },
        uCurveNear: bendUniforms.uCurveNear,
        uCurveFar: bendUniforms.uCurveFar,
        uWetness: { value: theme.wetness },
        uRainStrength: { value: isLow ? theme.rippleStrength * 0.5 : theme.rippleStrength },
        uFrostTint: { value: theme.frostTint },
        uDustTint: { value: theme.dustTint },
        uCarLocalX: { value: 0.0 },
        uLapDist: { value: LAP_DIST }
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vLocalX;
        varying float vUnbentZ;
        varying vec4 vClipPos;
        varying float vDist;
        uniform float uCurveNear;
        uniform float uCurveFar;
        void main() {
          vUv = uv;
          vec4 unbent = modelMatrix * vec4(position, 1.0);
          vLocalX = unbent.x;
          vUnbentZ = unbent.z;
          float dz = max(0.0, -unbent.z);
          vec4 wp = unbent;
          wp.x += uCurveNear * dz * dz * 0.0022 + uCurveFar * dz * dz * dz * 0.000012;
          vWorldPos = wp.xyz;
          vDist = max(0.0, -(unbent.z - cameraPosition.z));
          vec4 cp = projectionMatrix * viewMatrix * wp;
          vClipPos = cp;
          gl_Position = cp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vLocalX;
        varying float vUnbentZ;
        varying vec4 vClipPos;
        varying float vDist;

        uniform sampler2D tReflection;
        uniform float uHasReflection;
        uniform float uTime;
        uniform float uScrollZ;
        uniform float uRoadWidth;
        uniform vec3 uLampColor;
        uniform float uLampStep;
        uniform vec3 uFogColor;
        uniform float uWetness;
        uniform float uRainStrength;
        uniform float uFrostTint;
        uniform float uDustTint;
        uniform float uCarLocalX;
        uniform float uLapDist;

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
          float trackS = uScrollZ - vUnbentZ;
          float worldZ = -trackS;
          float roadX = vLocalX;
          vec2 asphaltCoord = vec2(roadX, worldZ);

          float grain = noise(asphaltCoord * 4.5);
          float crackNoise = abs(fbm(asphaltCoord * 0.42) - 0.5);
          float crack = 1.0 - smoothstep(0.008, 0.024, crackNoise);

          vec3 dryTone = vec3(0.048, 0.040, 0.035);
          vec3 wetTone = vec3(0.016, 0.020, 0.028);
          vec3 baseAsphalt = mix(dryTone, wetTone, uWetness) * (0.85 + grain * 0.3);
          baseAsphalt *= (1.0 - crack * 0.65);

          float halfW = uRoadWidth * 0.5;
          float absX = abs(roadX);

          // Tierra ocre / arena en las bermas de Atacama
          if (uDustTint > 0.01) {
            float dustBand = smoothstep(halfW - 3.6, halfW - 0.2, absX) * (0.55 + 0.45 * fbm(asphaltCoord * 0.25));
            baseAsphalt = mix(baseAsphalt, vec3(0.19, 0.11, 0.065), dustBand * uDustTint);
          }

          // Escarcha y hielo azulado en Cordillera y Patagonia
          if (uFrostTint > 0.01) {
            float frostNoise = fbm(asphaltCoord * 0.22);
            float frostEdge = smoothstep(halfW - 4.2, halfW - 0.6, absX);
            float frostMask = clamp((frostEdge * 0.7 + smoothstep(0.56, 0.78, frostNoise) * 0.45) * uFrostTint, 0.0, 0.65);
            baseAsphalt = mix(baseAsphalt, vec3(0.24, 0.34, 0.46), frostMask);
          }

          // Pianos (kerbs) F1 en los bordes exteriores
          float kerbZone = smoothstep(halfW - 1.15, halfW - 1.05, absX) * (1.0 - smoothstep(halfW - 0.05, halfW + 0.05, absX));
          float kerbStripe = step(0.5, fract(worldZ * 0.22));
          vec3 kerbCol = mix(vec3(0.76, 0.07, 0.07), vec3(0.82, 0.85, 0.88), kerbStripe);
          baseAsphalt = mix(baseAsphalt, kerbCol * 0.52, kerbZone);

          // Doble línea amarilla junto al piano
          float yLine1 = smoothstep(0.11, 0.04, abs(absX - (halfW - 1.45)));
          float yLine2 = smoothstep(0.11, 0.04, abs(absX - (halfW - 1.72)));
          baseAsphalt = mix(baseAsphalt, vec3(0.88, 0.65, 0.12), max(yLine1, yLine2) * 0.62);

          // Líneas discontinuas de 3 carriles
          float dash = step(0.42, fract(worldZ * 0.11));
          float laneLine = max(
            smoothstep(0.11, 0.04, abs(roadX - 2.65)),
            smoothstep(0.11, 0.04, abs(roadX + 2.65))
          ) * dash;
          baseAsphalt = mix(baseAsphalt, vec3(0.76, 0.80, 0.88), laneLine * 0.62);

          // FRANJA GIGANTE DE LARGADA Y META A CUADROS (en s = 0, 3600, 7200, 10800)
          float signedFinish = mod(trackS + uLapDist * 0.5, uLapDist) - uLapDist * 0.5;
          float distToFinish = abs(signedFinish);
          if (distToFinish < 2.75 && absX < halfW - 1.1) {
            if (distToFinish < 2.15) {
              float cx = floor((roadX + halfW) / 0.95);
              float cz = floor((signedFinish + 2.15) / 1.075);
              float checker = mod(cx + cz, 2.0);
              vec3 chkCol = mix(vec3(0.05, 0.06, 0.08), vec3(0.96, 0.97, 0.99), checker);
              baseAsphalt = mix(baseAsphalt, chkCol, 0.94);
            } else {
              // Bordes rojo y dorado FIA enmarcando la bandera a cuadros
              vec3 borderCol = signedFinish < 0.0 ? vec3(0.95, 0.78, 0.15) : vec3(0.92, 0.12, 0.12);
              baseAsphalt = mix(baseAsphalt, borderCol, 0.9);
            }
          }

          // Cajones de salida FIA en la grilla inicial
          if (trackS > -8.0 && trackS < 195.0) {
            float gPhase = mod(trackS + 8.0, 24.0);
            float gFront = smoothstep(0.16, 0.04, abs(gPhase - 4.0));
            float gSides = smoothstep(0.12, 0.04, abs(abs(absX - 2.9) - 1.15)) * step(gPhase, 4.1) * step(1.2, gPhase);
            float boxMask = clamp(gFront * step(abs(absX - 2.9), 1.2) + gSides, 0.0, 1.0);
            baseAsphalt = mix(baseAsphalt, vec3(0.85, 0.88, 0.92), boxMask * 0.7);
          }

          // Oclusión ambiental en bordes
          float curbAO = smoothstep(halfW - 2.2, halfW + 0.3, absX);
          baseAsphalt *= (1.0 - curbAO * 0.52);

          // Charcos / hielo según humedad de la localidad
          float puddleRaw = fbm(asphaltCoord * vec2(0.14, 0.085));
          float puddleMask = smoothstep(0.42, 0.62, puddleRaw) * uWetness;

          float rippleFade = 1.0 - smoothstep(10.0, 58.0, vDist);
          vec2 rippleUV = rainRipples(asphaltCoord * 0.55, rippleFade) * (0.35 + puddleMask * 0.95);

          // Piscinas de luz de faroles + reflectores potentes sobre la línea de Meta
          float lampPhase = mod(worldZ, uLampStep) - uLampStep * 0.5;
          float lampDistL = length(vec2(roadX + halfW - 0.5, lampPhase));
          float lampDistR = length(vec2(roadX - halfW + 0.5, lampPhase));
          float lampPool = exp(-lampDistL * lampDistL * 0.020) + exp(-lampDistR * lampDistR * 0.020);
          float finishFlood = exp(-distToFinish * distToFinish * 0.022) * step(absX, halfW + 1.0);
          vec3 streetLight = uLampColor * lampPool * (0.16 + puddleMask * 0.22) + vec3(1.0, 0.96, 0.86) * finishFlood * 0.42;

          // Faros delanteros del F1 del jugador
          vec2 toHead = vec2(roadX - uCarLocalX, vWorldPos.z + 8.5);
          float headPool = exp(-dot(toHead, toHead) * 0.030) * smoothstep(3.0, -3.0, vWorldPos.z);
          vec3 carLight = vec3(0.68, 0.82, 0.98) * headPool * 0.22;

          // Reflejo planar + Fresnel
          vec3 V = normalize(cameraPosition - vWorldPos);
          vec3 N = normalize(vec3(rippleUV.x * 18.0, 1.0, rippleUV.y * 18.0));
          float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
          fresnel = clamp(0.22 + fresnel * 0.78, 0.0, 1.0);

          vec3 reflColor = vec3(0.0);
          if (uHasReflection > 0.5 && uWetness > 0.08) {
            vec2 ndc = (vClipPos.xy / max(0.0001, vClipPos.w)) * 0.5 + 0.5;
            vec2 reflUv = vec2(ndc.x, 1.0 - ndc.y) + rippleUV;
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
          col += uLampColor * puddleMask * lampPool * fresnel * 0.16;

          float fogFactor = 1.0 - exp(-vDist * vDist * 0.000046);
          col = mix(col, uFogColor, clamp(fogFactor, 0.0, 0.96));

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });
  }

  // Cono de luz volumétrica con la misma curvatura 3D del camino
  function createVolumetricConeMaterial(lampColorHex, bendUniforms) {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(lampColorHex) },
        uCurveNear: bendUniforms.uCurveNear,
        uCurveFar: bendUniforms.uCurveFar
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        uniform float uCurveNear;
        uniform float uCurveFar;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          float dz = max(0.0, -wp.z);
          wp.x += uCurveNear * dz * dz * 0.0022 + uCurveFar * dz * dz * dz * 0.000012;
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
          float alpha = edge * verticalFade * drift * 0.13;
          gl_FragColor = vec4(uColor * 1.35, alpha);
        }
      `
    });
  }

  // Cielo estrellado nítido (especialmente brillante en el Desierto de Atacama y Cordillera)
  function createStarfield(theme, perfTier) {
    const isDesert = theme.biome === "desert";
    const count = perfTier === "low" ? (isDesert ? 350 : 160) : (isDesert ? 750 : 320);
    const pos = new Float32Array(count * 3);
    const cols = new Float32Array(count * 3);
    const rng = mulberry32(4242 + theme.seed);

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rng() - 0.5) * 340;
      pos[i * 3 + 1] = 22 + rng() * 115;
      pos[i * 3 + 2] = -40 - rng() * 250;
      const b = isDesert ? (0.75 + rng() * 0.85) : (0.45 + rng() * 0.55);
      const warm = rng() < 0.25 ? 1.12 : 0.96;
      cols[i * 3] = b * warm;
      cols[i * 3 + 1] = b;
      cols[i * 3 + 2] = b * (2.0 - warm);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    const mat = new THREE.PointsMaterial({
      size: isDesert ? 2.0 : 1.5,
      sizeAttenuation: false,
      vertexColors: true,
      transparent: true,
      opacity: theme.weather === "storm" ? 0.25 : (isDesert ? 0.92 : 0.65),
      fog: false,
      depthWrite: false
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return pts;
  }

  // Prompt 1: Construye el escenario procedural por BIOMA REAL CHILENO usando InstancedMesh
  function buildBiomeChunk(theme, materials, perfTier, bendUniforms) {
    const group = new THREE.Group();
    const rng = mulberry32(theme.seed);
    const unitBox = new THREE.BoxGeometry(1, 1, 1);

    const facadeList = []; // solo edificios urbanos en Temuco
    const rockList = [];   // rocas de Atacama, montañas andinas, troncos de araucaria, granito patagónico
    const metalList = [];  // guardrails, postes, faroles, antenas
    const winList = [];    // ventanas de edificios (Temuco) o cabañas sureñas (Lagos)
    const neonList = [];   // neones (Temuco), reflectores viales, glaciares luminosos, balizas
    const lampHeadList = []; // luminarias HDR

    const pushItem = (arr, x, y, z, sx, sy, sz, colorHex) => {
      arr.push({ x, y, z, sx, sy, sz, color: colorHex });
    };

    const detailLevel = perfTier === "low" ? 0 : (perfTier === "mid" ? 1 : 2);
    const halfW = ROAD_WIDTH * 0.5;
    const biome = theme.biome;

    // =========================================================================
    // BIOMA 1: DESIERTO DE ATACAMA (CERO edificios! Llanura árida, mesetas Valle de la Luna, cactus cardón y observatorios)
    // =========================================================================
    if (biome === "desert") {
      for (let side = -1; side <= 1; side += 2) {
        // Berma de ripio rojizo + hitos reflectantes de carretera cada 10m (sin veredas ni edificios)
        for (let bz = 4; bz < CHUNK_LEN; bz += 10) {
          pushItem(metalList, side * (halfW + 0.55), 0.42, -bz, 0.12, 0.84, 0.12, 0x3a322d);
          pushItem(neonList, side * (halfW + 0.55), 0.72, -bz, 0.14, 0.14, 0.14, side < 0 ? 0xff9f1c : 0xff3b30);
        }

        // Rocas bajas, dunas y cactus cardón atacameños a mediana distancia (12m..34m)
        let z = 6;
        while (z < CHUNK_LEN) {
          const rCol = theme.rockPalette[Math.floor(rng() * theme.rockPalette.length)];
          // Roca / promontorio desértico
          if (rng() < 0.75) {
            const rx = side * (halfW + 5.5 + rng() * 16);
            const rw = 3.5 + rng() * 7.5;
            const rh = 1.2 + rng() * 3.8;
            const rl = 3.5 + rng() * 8.0;
            pushItem(rockList, rx, rh * 0.5, -z, rw, rh, rl, rCol);
            if (rng() < 0.5) {
              pushItem(rockList, rx + side * 1.4, rh + 0.7, -z + 0.8, rw * 0.55, 1.5, rl * 0.55, rCol);
            }
          }

          // Cactus Cardón del norte de Chile (tronco + brazos clásicos)
          if (rng() < 0.62) {
            const cx = side * (halfW + 4.2 + rng() * 18);
            const cz = -(z + rng() * 6);
            const ch = 3.2 + rng() * 2.8;
            const cCol = rng() < 0.5 ? 0x36532b : 0x2b4422;
            pushItem(rockList, cx, ch * 0.5, cz, 0.48, ch, 0.48, cCol);
            // Brazo izquierdo
            pushItem(rockList, cx - 0.58, ch * 0.55, cz, 0.72, 0.36, 0.36, cCol);
            pushItem(rockList, cx - 0.82, ch * 0.55 + 0.85, cz, 0.38, 1.7, 0.38, cCol);
            // Brazo derecho
            if (rng() < 0.75) {
              pushItem(rockList, cx + 0.58, ch * 0.42, cz, 0.72, 0.36, 0.36, cCol);
              pushItem(rockList, cx + 0.82, ch * 0.42 + 0.95, cz, 0.38, 1.9, 0.38, cCol);
            }
          }
          z += 12 + rng() * 10;
        }

        // Mesetas escalonadas lejanas del Valle de la Luna / Cordillera de la Sal (34m..75m afuera)
        let mz = 10;
        while (mz < CHUNK_LEN) {
          const mLen = 22 + rng() * 26;
          const mDepth = 14 + rng() * 18;
          const mHeight = 9 + rng() * 19;
          const mx = side * (halfW + 28 + rng() * 24 + mDepth * 0.5);
          const rCol = theme.rockPalette[Math.floor(rng() * theme.rockPalette.length)];
          pushItem(rockList, mx, mHeight * 0.5, -(mz + mLen * 0.5), mDepth, mHeight, mLen, rCol);
          // Terraza superior de la meseta
          pushItem(rockList, mx + side * 1.5, mHeight + 2.2, -(mz + mLen * 0.5), mDepth * 0.65, 4.4, mLen * 0.68, 0x9e563b);
          mz += mLen + 8 + rng() * 14;
        }
      }

      // Observatorios Astronómicos (estilo Paranal / ALMA) en cerros lejanos (cada 120m)
      for (let oz = 55; oz < CHUNK_LEN; oz += 120) {
        const side = oz < 120 ? 1 : -1;
        const ox = side * (halfW + 38);
        // Cerro base
        pushItem(rockList, ox, 4.0, -oz, 18, 8.0, 18, 0x733b28);
        // Domo blanco del telescopio VLT / Paranal
        pushItem(rockList, ox, 10.6, -oz, 7.2, 5.4, 7.2, 0xdbe4ee);
        pushItem(rockList, ox, 13.8, -oz, 5.2, 1.4, 5.2, 0xf1f5f9);
        // Baliza roja aérea sobre el observatorio
        pushItem(neonList, ox, 14.9, -oz, 0.35, 0.35, 0.35, 0xff2a2a);
      }
    }

    // =========================================================================
    // BIOMA 2: CIRCUITO TEMUCO REAL (Ciudad nocturna lluviosa con edificios, ventanas, neones y semáforos)
    // =========================================================================
    else if (biome === "city") {
      const sidewalkX = halfW + 1.6;
      for (let side = -1; side <= 1; side += 2) {
        let z = 0;
        while (z < CHUNK_LEN) {
          const bLen = 11 + rng() * 11;
          const bDepth = 8 + rng() * 9;
          const bHeight = 16 + rng() * 32;
          const bx = side * (sidewalkX + 1.5 + bDepth * 0.5);
          const bz = -(z + bLen * 0.5);
          const tint = theme.buildingTint[Math.floor(rng() * theme.buildingTint.length)];

          pushItem(facadeList, bx, bHeight * 0.5, bz, bDepth, bHeight, bLen - 0.6, tint);

          const floors = Math.max(3, Math.floor(bHeight / 3.6));
          const faceX = side * (sidewalkX + 1.45);
          for (let f = 1; f <= floors; f++) {
            const fy = f * 3.5;
            if (fy > bHeight - 0.8) break;
            if (detailLevel >= 1 || f % 2 === 0) {
              pushItem(facadeList, faceX - side * 0.12, fy, bz, 0.35, 0.24, bLen - 0.5, 0x262e3a);
            }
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

          const colCount = detailLevel === 0 ? 2 : (detailLevel === 1 ? 3 : 5);
          for (let c = 0; c < colCount; c++) {
            const cz = -(z + 0.8 + (c / Math.max(1, colCount - 1)) * (bLen - 1.6));
            pushItem(facadeList, faceX - side * 0.14, bHeight * 0.5, cz, 0.28, bHeight, 0.36, 0x242c38);
            if (detailLevel >= 1 && rng() < 0.55) {
              pushItem(metalList, faceX - side * 0.26, bHeight * 0.42, cz + 0.55, 0.14, bHeight * 0.82, 0.14, 0x52463d);
            }
          }

          const neonCount = detailLevel === 0 ? 1 : (detailLevel === 1 ? 2 : 3);
          for (let n = 0; n < neonCount; n++) {
            if (rng() < 0.75) {
              const ny = 5.2 + rng() * 14.0;
              const nz = -(z + 2 + rng() * (bLen - 4));
              const nCol = theme.neonPalette[Math.floor(rng() * theme.neonPalette.length)];
              if (rng() < 0.65) {
                pushItem(neonList, faceX - side * 0.95, ny, nz, 0.22, 3.8 + rng() * 2.8, 1.05, nCol);
                pushItem(metalList, faceX - side * 0.45, ny + 1.2, nz, 0.95, 0.10, 0.10, 0x2c333f);
                pushItem(metalList, faceX - side * 0.45, ny - 1.2, nz, 0.95, 0.10, 0.10, 0x2c333f);
              } else {
                pushItem(neonList, faceX - side * 0.65, ny, nz, 0.24, 1.15, 3.6 + rng() * 2.2, nCol);
              }
            }
          }
          z += bLen;
        }

        // Vereda urbana segmentada cada 8m para acompañar las curvas sin cuerdas rectas + bolardos
        for (let sz = 4; sz < CHUNK_LEN; sz += 8) {
          pushItem(facadeList, side * (halfW + 1.25), 0.18, -sz, 2.5, 0.36, 8.1, 0x2c3340);
        }
        const bollardStep = detailLevel === 0 ? 8 : 4;
        for (let bz = 2; bz < CHUNK_LEN; bz += bollardStep) {
          pushItem(metalList, side * (halfW + 0.35), 0.55, -bz, 0.16, 0.85, 0.16, 0x454f5e);
          if (detailLevel >= 2) {
            pushItem(neonList, side * (halfW + 0.35), 0.96, -bz, 0.17, 0.08, 0.17, theme.lampColor);
          }
        }
      }
    }

    // =========================================================================
    // BIOMA 3: CORDILLERA DE LOS ANDES (CERO edificios! Murallones rocosos, cumbres nevadas, pinos y balizas de nieve)
    // =========================================================================
    else if (biome === "mountain") {
      for (let side = -1; side <= 1; side += 2) {
        // Barrera metálica de alta montaña segmentada cada 8m (sigue la curva perfecto) + balizas de nieve
        for (let bz = 4; bz < CHUNK_LEN; bz += 8) {
          pushItem(metalList, side * (halfW + 0.55), 0.52, -bz, 0.16, 0.30, 8.05, 0x64748b);
          pushItem(metalList, side * (halfW + 0.62), 1.05, -bz, 0.14, 2.1, 0.14, 0xf59e0b);
          pushItem(neonList, side * (halfW + 0.62), 1.95, -bz, 0.16, 0.24, 0.16, 0xff9f1c);
        }

        // Pinos cordilleranos nevados junto a la ruta (5m..18m afuera)
        let pz = 5;
        while (pz < CHUNK_LEN) {
          if (rng() < 0.78) {
            const px = side * (halfW + 4.5 + rng() * 11);
            const ph = 4.5 + rng() * 4.5;
            pushItem(rockList, px, 1.2, -pz, 0.55, 2.4, 0.55, 0x3d2b1f);
            for (let t = 0; t < 3; t++) {
              const w = (3.2 - t * 0.85) * (0.85 + rng() * 0.3);
              const ty = 2.4 + t * (ph * 0.26);
              pushItem(rockList, px, ty, -pz, w, 1.25, w, 0x1b3629);
              pushItem(rockList, px, ty + 0.68, -pz, w * 0.88, 0.32, w * 0.88, 0xdce8f5);
            }
          }
          pz += 7 + rng() * 6;
        }

        // Grandes cumbres y murallones de la Cordillera de los Andes con nieve en la cima (16m..58m)
        let mz = 0;
        while (mz < CHUNK_LEN) {
          const mLen = 18 + rng() * 20;
          const mDepth = 16 + rng() * 20;
          const mHeight = 20 + rng() * 36;
          const mx = side * (halfW + 16 + rng() * 14 + mDepth * 0.5);
          const bz = -(mz + mLen * 0.5);
          const rCol = theme.rockPalette[Math.floor(rng() * theme.rockPalette.length)];
          pushItem(rockList, mx, mHeight * 0.45, bz, mDepth, mHeight * 0.9, mLen, rCol);
          pushItem(rockList, mx - side * 1.2, mHeight * 0.95, bz, mDepth * 0.72, mHeight * 0.28, mLen * 0.74, 0xd8e6f5);
          pushItem(rockList, mx - side * 1.8, mHeight * 1.12, bz, mDepth * 0.42, mHeight * 0.18, mLen * 0.44, 0xf1f5f9);
          mz += mLen * 0.85;
        }
      }
    }

    // =========================================================================
    // BIOMA 4: LAGOS Y ARAUCARIAS (Bosque milenario de Araucarias Pewén, espejo de lago y cabañas bajas de madera)
    // =========================================================================
    else if (biome === "forest") {
      // Espejo del Lago Villarrica / Conguillío en el lado derecho segmentado para seguir las curvas
      for (let wz = 10; wz < CHUNK_LEN; wz += 20) {
        pushItem(rockList, halfW + 44, -0.04, -wz, 62, 0.10, 20.5, 0x0a2229);
      }

      for (let side = -1; side <= 1; side += 2) {
        // Cerco sureño de madera segmentado cada 8m + reflectores cálidos
        for (let bz = 4; bz < CHUNK_LEN; bz += 8) {
          pushItem(rockList, side * (halfW + 0.62), 0.55, -bz, 0.14, 0.16, 8.05, 0x4a3222);
          pushItem(rockList, side * (halfW + 0.62), 0.45, -bz, 0.20, 0.9, 0.20, 0x3b2618);
          if (bz % 16 === 4) {
            pushItem(neonList, side * (halfW + 0.62), 0.95, -bz, 0.16, 0.14, 0.16, 0xfbbf24);
          }
        }

        // Bosque denso de Araucarias (tronco recto alto + copa paraguas característica!)
        let az = 4;
        while (az < CHUNK_LEN) {
          const treesHere = side < 0 ? 2 : 1;
          for (let k = 0; k < treesHere; k++) {
            const ax = side * (halfW + 4.2 + k * 8.5 + rng() * 8.0);
            const tz = -(az + rng() * 5.0);
            const th = 8.5 + rng() * 6.5;
            pushItem(rockList, ax, th * 0.5, tz, 0.68, th, 0.68, 0x473325);
            pushItem(rockList, ax, th - 1.1, tz, 4.4, 0.55, 4.4, 0x184529);
            const cw = 5.6 + rng() * 2.4;
            pushItem(rockList, ax, th - 0.2, tz, cw, 1.15, cw, 0x1f5734);
            pushItem(rockList, ax, th + 0.75, tz, cw * 0.68, 0.85, cw * 0.68, 0x286b40);
          }
          az += 8.5 + rng() * 5.5;
        }
      }

      // Cabañas sureñas bajas de madera con ventana cálida (solo 2 por chunk en el lado del bosque)
      for (let cz = 52; cz < CHUNK_LEN; cz += 96) {
        const cx = -(halfW + 12.5);
        pushItem(rockList, cx, 2.2, -cz, 6.8, 4.4, 8.4, 0x5c3a24);
        pushItem(rockList, cx, 4.9, -cz, 7.6, 1.2, 9.2, 0x241b18);
        pushItem(rockList, cx, 5.9, -cz, 4.8, 1.0, 8.8, 0x1c1513);
        pushItem(rockList, cx - 1.5, 6.8, -cz + 2.0, 0.85, 1.8, 0.85, 0x3d3532);
        pushItem(winList, cx + 3.45, 2.3, -cz - 1.8, 0.14, 1.4, 1.6, 0xffcf78);
        pushItem(winList, cx + 3.45, 2.3, -cz + 1.8, 0.14, 1.4, 1.6, 0xffcf78);
      }
    }

    // =========================================================================
    // BIOMA 5: GLACIARES DE LA PATAGONIA (Torres del Paine + paredes de glaciar azul/cian luminoso)
    // =========================================================================
    else if (biome === "glacier") {
      for (let side = -1; side <= 1; side += 2) {
        // Guardrail austral segmentado cada 10m + balizas cian
        for (let bz = 5; bz < CHUNK_LEN; bz += 10) {
          pushItem(metalList, side * (halfW + 0.55), 0.48, -bz, 0.15, 0.26, 10.05, 0x475569);
          pushItem(metalList, side * (halfW + 0.62), 0.72, -bz, 0.14, 1.4, 0.14, 0x64748b);
          pushItem(neonList, side * (halfW + 0.62), 1.45, -bz, 0.18, 0.18, 0.18, 0x00e5ff);
        }

        // Bloques y paredes de glaciar azul/cian cerca de la pista (6m..22m)
        let gz = 8;
        while (gz < CHUNK_LEN) {
          const gx = side * (halfW + 6.5 + rng() * 14);
          const gw = 4.5 + rng() * 7.5;
          const gh = 4.0 + rng() * 11.0;
          const gl = 6.0 + rng() * 10.0;
          const iceCol = rng() < 0.5 ? 0x67e8f9 : 0x38bdf8;
          pushItem(rockList, gx, gh * 0.5, -gz, gw, gh, gl, 0x88c9e8);
          // Veta interna luminosa del glaciar
          pushItem(neonList, gx - side * (gw * 0.42), gh * 0.45, -gz, 0.35, gh * 0.65, gl * 0.75, iceCol);
          pushItem(rockList, gx, gh + 0.6, -gz, gw * 0.78, 1.2, gl * 0.78, 0xe0f2fe);
          gz += 16 + rng() * 12;
        }

        // Agujas de granito estilo Cuernos / Torres del Paine al fondo (24m..65m)
        let tz = 14;
        while (tz < CHUNK_LEN) {
          const tx = side * (halfW + 28 + rng() * 24);
          const tw = 10 + rng() * 12;
          const th = 28 + rng() * 38;
          const tl = 10 + rng() * 14;
          const rCol = theme.rockPalette[Math.floor(rng() * theme.rockPalette.length)];
          pushItem(rockList, tx, th * 0.4, -tz, tw, th * 0.8, tl, rCol);
          // Torre afilada superior + nieve
          pushItem(rockList, tx, th * 0.88, -tz, tw * 0.48, th * 0.36, tl * 0.48, 0x526075);
          pushItem(rockList, tx, th * 1.08, -tz, tw * 0.28, th * 0.16, tl * 0.28, 0xe2e8f0);
          tz += 26 + rng() * 18;
        }
      }
    }

    // =========================================================================
    // ILUMINACIÓN CAMINERA ADAPTADA A CADA LOCALIDAD
    // =========================================================================
    const volConeMat = createVolumetricConeMaterial(theme.lampColor, bendUniforms);
    const volConeGeo = new THREE.ConeGeometry(4.6, 11.2, 14, 1, true);
    const lampStep = theme.lampStep || 24;

    for (let lz = 12; lz < CHUNK_LEN; lz += lampStep) {
      // En Atacama los postes solares están más espaciados y alternados; en ciudad/montaña en ambos lados
      const sides = biome === "desert" ? [(Math.floor(lz / lampStep) % 2 === 0) ? 1 : -1] : [-1, 1];
      sides.forEach((side) => {
        const px = side * (halfW + 0.75);
        pushItem(metalList, px, 5.2, -lz, 0.22, 10.4, 0.22, 0x3b444f);
        pushItem(metalList, px - side * 1.3, 10.25, -lz, 2.7, 0.16, 0.16, 0x4b5563);
        pushItem(lampHeadList, px - side * 2.4, 10.05, -lz, 0.88, 0.16, 0.38, theme.lampColor);

        if (detailLevel >= 1 || lz % (lampStep * 2) === 12) {
          const cone = new THREE.Mesh(volConeGeo, volConeMat);
          cone.position.set(px - side * 2.4, 4.55, -lz);
          group.add(cone);
        }
      });

      // Pórticos con semáforos SOLO en Circuito Temuco Real (ciudad)
      if (biome === "city" && Math.round(lz) % 48 === 12) {
        pushItem(metalList, 0, 10.2, -lz, ROAD_WIDTH + 1.6, 0.18, 0.22, 0x262e3a);
        [-4.2, 0, 4.2].forEach((sx, idx) => {
          pushItem(metalList, sx, 9.65, -lz, 0.52, 0.95, 0.35, 0x161b24);
          const sigColor = idx === 1 ? 0x22c55e : theme.neonPalette[idx % theme.neonPalette.length];
          pushItem(neonList, sx, 9.65, -lz + 0.2, 0.28, 0.28, 0.08, sigColor);
        });
      }
    }

    function makeInstanced(list, mat, hdrMult) {
      if (!list.length) return null;
      const mesh = new THREE.InstancedMesh(unitBox, mat, list.length);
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

    const totalPieces = facadeList.length + rockList.length + metalList.length + winList.length + neonList.length + lampHeadList.length;

    [
      makeInstanced(facadeList, materials.facadeMat, 1.0),
      makeInstanced(rockList, materials.rockMat, 1.0),
      makeInstanced(metalList, materials.metalMat, 1.0),
      makeInstanced(winList, materials.winMat, 1.85),
      makeInstanced(neonList, materials.neonMat, biome === "city" ? 2.6 : 1.75),
      makeInstanced(lampHeadList, materials.lampMat, 3.2)
    ].forEach((m) => { if (m) group.add(m); });

    return { group, volConeMat, totalPieces };
  }

  // Clima real por localidad: polvo dorado en Atacama seco, nieve en Andes/Patagonia, lluvia en Temuco/Lagos
  function createWeatherSystem(theme, perfTier) {
    const rng = mulberry32(9981);

    if (theme.weather === "dry") {
      const count = perfTier === "low" ? 140 : (perfTier === "mid" ? 280 : 440);
      const pos = new Float32Array(count * 3);
      const seeds = new Float32Array(count);
      for (let i = 0; i < count; i++) {
        pos[i * 3] = (rng() - 0.5) * 32;
        pos[i * 3 + 1] = 0.5 + rng() * 11;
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
            vAlpha = (1.0 - smoothstep(18.0, 72.0, -p.z)) * (0.12 + nearLamp * 0.28);
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_PointSize = clamp((22.0 + aSeed * 16.0) / max(1.0, -mv.z), 1.5, 4.5);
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

  // Carteles luminosos de advertencia de curva (>>> / <<<) en el borde exterior de curvas pronunciadas
  function createCornerChevrons(scene, T) {
    const texRight = T.createChevronTexture(1);
    const texLeft = T.createChevronTexture(-1);
    const matRight = new THREE.MeshBasicMaterial({ map: texRight, color: new THREE.Color(1.8, 1.65, 1.1) });
    const matLeft = new THREE.MeshBasicMaterial({ map: texLeft, color: new THREE.Color(1.8, 1.65, 1.1) });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.7 });
    const signGeo = new THREE.PlaneGeometry(2.1, 1.05);
    const postGeo = new THREE.BoxGeometry(0.14, 1.6, 0.14);

    const signs = [];
    for (let i = 0; i < 6; i++) {
      const grp = new THREE.Group();
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.y = 0.8;
      const board = new THREE.Mesh(signGeo, matRight);
      board.position.set(0, 1.45, 0.09);
      grp.add(post, board);
      grp.visible = false;
      scene.add(grp);
      signs.push({ grp, board, matRight, matLeft, spacingIdx: i });
    }
    return signs;
  }

  // Pórtico Monumental 3D de Largada y Meta F1 (visible a >220 m en cada vuelta y en el final)
  function createFinishGantry(scene, T) {
    const grp = new THREE.Group();
    const halfW = ROAD_WIDTH * 0.5;
    const towerX = halfW + 1.35; // 9.85 m a cada lado

    const pylonTex = T.createCheckeredPylonTexture();
    pylonTex.repeat.set(1, 3);
    const pylonMat = new THREE.MeshBasicMaterial({
      map: pylonTex,
      color: new THREE.Color(1.35, 1.35, 1.4)
    });
    const trussMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.85
    });
    const redLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 0.22, 0.22) });
    const cyanLedMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 2.2, 3.4) });
    const goldStrobeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.4, 2.7, 0.5) });
    const floodLightMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.6, 3.4, 2.9) });

    // Torres laterales gemelas a cuadros blanco/negro + tiras LED rojo/azul chilenas
    [-1, 1].forEach((side) => {
      const tx = side * towerX;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.55, 10.4, 1.55), pylonMat);
      tower.position.set(tx, 5.2, 0);
      grp.add(tower);

      // Base de concreto/acero
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.8, 2.1), trussMat);
      base.position.set(tx, 0.4, 0);
      grp.add(base);

      // Tiras verticales LED HDR mirando al conductor
      const ledIn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 9.8, 0.16), side < 0 ? cyanLedMat : redLedMat);
      ledIn.position.set(tx - side * 0.82, 5.2, 0.82);
      grp.add(ledIn);

      // Banderas a cuadros superiores sobresaliendo de cada torre
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.5, 0.22), pylonMat);
      wing.position.set(tx + side * 1.1, 10.1, 0);
      grp.add(wing);
    });

    // Gran Puente Superior con Banner Luminoso "GRAN PREMIO DE CHILE · LARGADA · META"
    const spanW = towerX * 2 + 1.5;
    const bridgeCore = new THREE.Mesh(new THREE.BoxGeometry(spanW, 2.55, 1.15), trussMat);
    bridgeCore.position.set(0, 8.75, 0);
    grp.add(bridgeCore);

    const bannerTex = T.createFinishBannerTexture();
    const bannerMat = new THREE.MeshBasicMaterial({
      map: bannerTex,
      color: new THREE.Color(1.55, 1.55, 1.55)
    });
    const bannerFront = new THREE.Mesh(new THREE.PlaneGeometry(spanW - 0.4, 2.45), bannerMat);
    bannerFront.position.set(0, 8.75, 0.60);
    grp.add(bannerFront);

    const bannerBack = new THREE.Mesh(new THREE.PlaneGeometry(spanW - 0.4, 2.45), bannerMat);
    bannerBack.position.set(0, 8.75, -0.60);
    bannerBack.rotation.y = Math.PI;
    grp.add(bannerBack);

    // Viga inferior de cronometraje FIA + 6 reflectores de estadio apuntando a la línea a cuadros
    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(spanW - 1.6, 0.36, 0.55), trussMat);
    lowerBeam.position.set(0, 7.15, 0);
    grp.add(lowerBeam);

    const strobes = [];
    for (let i = -2.5; i <= 2.5; i += 1.0) {
      const lx = i * 3.1;
      const flood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 0.45), floodLightMat);
      flood.position.set(lx, 6.94, 0.12);
      grp.add(flood);

      // Baliza estroboscópica dorada en la cornisa superior del pórtico
      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.42), goldStrobeMat);
      beacon.position.set(lx, 10.25, 0.35);
      grp.add(beacon);
      strobes.push(beacon);
    }

    // Cortina volumétrica de luz blanca-dorada iluminando la línea de Meta
    const curtainMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.4, 1.25, 0.9),
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const curtain = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, 7.0), curtainMat);
    curtain.position.set(0, 3.5, 0);
    grp.add(curtain);

    scene.add(grp);
    return { grp, strobes, goldStrobeMat, curtainMat };
  }

  function createWorld(scene, trackIndex, reflectionRT, perfTier) {
    const theme = CIRCUIT_THEMES[trackIndex % CIRCUIT_THEMES.length];
    const T = window.F1Textures;

    const bendUniforms = {
      uCurveNear: { value: 0 },
      uCurveFar: { value: 0 }
    };

    scene.background = new THREE.Color(theme.skyTop);
    scene.fog = new THREE.FogExp2(theme.fogColor, theme.weather === "dry" ? 0.0042 : 0.0064);

    // Cielo estrellado nocturno
    const stars = createStarfield(theme, perfTier);
    scene.add(stars);

    // Terreno lateral continuo que acompaña las curvas
    const groundGeo = new THREE.PlaneGeometry(280, 280, 32, 64);
    groundGeo.rotateX(-Math.PI / 2);
    const rockPBR = T.createNaturalRockPBR();
    const groundMat = applyWorldBend(
      new THREE.MeshStandardMaterial({
        color: theme.groundColor,
        normalMap: rockPBR.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughness: theme.biome === "glacier" ? 0.55 : 0.92,
        metalness: theme.biome === "glacier" ? 0.25 : 0.05
      }),
      bendUniforms,
      "ground"
    );
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.set(0, -0.06, -115);
    scene.add(groundMesh);

    // Materiales PBR compartidos con curvatura 3D unificada
    const facadePBR = T.createFacadePBR();
    const rustPBR = T.createRustMetalPBR();
    const winTex = T.createWindowTexture();

    const materials = {
      facadeMat: applyWorldBend(
        new THREE.MeshStandardMaterial({
          map: facadePBR.map,
          normalMap: facadePBR.normalMap,
          normalScale: new THREE.Vector2(0.85, 0.85),
          roughnessMap: facadePBR.roughnessMap,
          roughness: 0.78,
          metalness: 0.12
        }),
        bendUniforms,
        "facade"
      ),
      rockMat: applyWorldBend(
        new THREE.MeshStandardMaterial({
          map: rockPBR.map,
          normalMap: rockPBR.normalMap,
          normalScale: new THREE.Vector2(1.0, 1.0),
          roughnessMap: rockPBR.roughnessMap,
          roughness: 0.88,
          metalness: 0.06
        }),
        bendUniforms,
        "rock"
      ),
      metalMat: applyWorldBend(
        new THREE.MeshStandardMaterial({
          map: rustPBR.map,
          normalMap: rustPBR.normalMap,
          roughnessMap: rustPBR.roughnessMap,
          roughness: 0.55,
          metalness: 0.75
        }),
        bendUniforms,
        "metal"
      ),
      winMat: applyWorldBend(new THREE.MeshBasicMaterial({ map: winTex }), bendUniforms, "win"),
      neonMat: applyWorldBend(new THREE.MeshBasicMaterial({ color: 0xffffff }), bendUniforms, "neon"),
      lampMat: applyWorldBend(new THREE.MeshBasicMaterial({ color: 0xffffff }), bendUniforms, "lamp")
    };

    const chunkA = buildBiomeChunk(theme, materials, perfTier, bendUniforms);
    const chunkB = buildBiomeChunk(theme, materials, perfTier, bendUniforms);
    chunkA.group.position.z = 20;
    chunkB.group.position.z = 20 - CHUNK_LEN;
    scene.add(chunkA.group, chunkB.group);

    // Asfalto F1 con alta subdivisión longitudinal (100 segmentos) para curvas súper suaves
    const roadGeo = new THREE.PlaneGeometry(ROAD_WIDTH + 2.2, 260, 24, 100);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = createWetRoadMaterial(theme, reflectionRT, perfTier, bendUniforms);
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.position.set(0, 0, -110);
    scene.add(roadMesh);

    // Carteles chevron luminosos en el exterior de las curvas + Pórtico Monumental de Meta
    const chevrons = createCornerChevrons(scene, T);
    const finishGantry = createFinishGantry(scene, T);

    // Faroles reales que iluminan la carrocería del auto al pasar por debajo
    const lampStep = theme.lampStep || 24.0;
    const movingLampL = new THREE.PointLight(theme.lampColor, 2.6, 30, 1.5);
    const movingLampR = new THREE.PointLight(theme.lampColor, 2.6, 30, 1.5);
    movingLampL.position.set(-ROAD_WIDTH * 0.5, 9.8, -6);
    movingLampR.position.set(ROAD_WIDTH * 0.5, 9.8, -6);
    scene.add(movingLampL, movingLampR);

    const rain = createWeatherSystem(theme, perfTier);
    scene.add(rain.lines);

    const totalInstancedPieces = chunkA.totalPieces + chunkB.totalPieces;

    function update(dt, elapsed, scrollZ, speedNorm, curveNear, curveFar, carLocalX) {
      const offset = ((scrollZ % CHUNK_LEN) + CHUNK_LEN) % CHUNK_LEN;
      chunkA.group.position.z = 20 + offset;
      chunkB.group.position.z = 20 + offset - CHUNK_LEN;

      bendUniforms.uCurveNear.value = curveNear;
      bendUniforms.uCurveFar.value = curveFar;

      const lampMod = ((scrollZ % lampStep) + lampStep) % lampStep;
      const lampZ = lampMod - lampStep * 0.5;
      const lampBend = bendOffsetAtDz(Math.max(0, -lampZ), curveNear, curveFar);
      movingLampL.position.set(-ROAD_WIDTH * 0.5 + lampBend, 9.8, lampZ);
      movingLampR.position.set(ROAD_WIDTH * 0.5 + lampBend, 9.8, lampZ);

      roadMat.uniforms.uTime.value = elapsed;
      roadMat.uniforms.uScrollZ.value = scrollZ;
      roadMat.uniforms.uCarLocalX.value = carLocalX || 0;

      chunkA.volConeMat.uniforms.uTime.value = elapsed;
      chunkB.volConeMat.uniforms.uTime.value = elapsed;

      rain.mat.uniforms.uTime.value = elapsed;
      rain.mat.uniforms.uSpeed.value = speedNorm;

      // Posicionar Pórtico Monumental de Largada / Meta en cada vuelta (s = 0, 3600, 7200, 10800)
      let nearestLapS = Math.round(scrollZ / LAP_DIST) * LAP_DIST;
      if (nearestLapS - scrollZ < -20) {
        nearestLapS += LAP_DIST;
      }
      const gantryDz = nearestLapS - scrollZ; // >0 delante del auto, <0 recién cruzado
      if (gantryDz > -20 && gantryDz < 235) {
        const clampedDz = Math.max(0, gantryDz);
        const gx = bendOffsetAtDz(clampedDz, curveNear, curveFar);
        const gSlope = bendSlopeAtDz(clampedDz, curveNear, curveFar);
        finishGantry.grp.visible = true;
        finishGantry.grp.position.set(gx, 0, -gantryDz);
        finishGantry.grp.rotation.y = -Math.atan(gSlope);

        // Destello estroboscópico de celebración cuando estás por cruzar la meta (<110 m)
        const nearBoost = gantryDz < 110 ? (0.5 + 0.5 * Math.sin(elapsed * 26.0)) : 0.25;
        finishGantry.goldStrobeMat.color.setRGB(1.8 + nearBoost * 2.8, 1.4 + nearBoost * 2.2, 0.3 + nearBoost * 0.8);
        finishGantry.curtainMat.opacity = 0.09 + nearBoost * 0.08;
      } else {
        finishGantry.grp.visible = false;
      }

      // Posicionar carteles chevron >>> / <<< cada 18m en el exterior de curvas reales
      const chevStep = 18.0;
      const baseGrid = Math.floor(scrollZ / chevStep) * chevStep;
      const halfW = ROAD_WIDTH * 0.5;
      for (let i = 0; i < chevrons.length; i++) {
        const ch = chevrons[i];
        const worldS = baseGrid + (i + 1) * chevStep;
        const dz = worldS - scrollZ;
        const cAt = sampleTrackCurve(theme, worldS);
        if (dz > 4 && dz < 115 && Math.abs(cAt) > 0.52) {
          const dir = cAt > 0 ? 1 : -1;
          const outSide = -dir;
          const bx = bendOffsetAtDz(dz, curveNear, curveFar) + outSide * (halfW + 1.15);
          const slope = bendSlopeAtDz(dz, curveNear, curveFar);
          ch.grp.visible = true;
          ch.grp.position.set(bx, 0, -dz);
          ch.grp.rotation.y = -Math.atan(slope) * 0.65 + outSide * -0.18;
          ch.board.material = dir > 0 ? ch.matRight : ch.matLeft;
        } else {
          ch.grp.visible = false;
        }
      }
    }

    return {
      theme,
      roadMesh,
      groundMesh,
      roadMat,
      finishGantry: finishGantry.grp,
      rainLines: rain.lines,
      totalInstancedPieces,
      ROAD_WIDTH,
      sampleCurve: (d) => sampleTrackCurve(theme, d),
      bendOffsetAtDz: (dz) => bendOffsetAtDz(dz, bendUniforms.uCurveNear.value, bendUniforms.uCurveFar.value),
      bendSlopeAtDz: (dz) => bendSlopeAtDz(dz, bendUniforms.uCurveNear.value, bendUniforms.uCurveFar.value),
      update
    };
  }

  window.F1World = {
    CIRCUIT_THEMES,
    ROAD_WIDTH,
    LAP_DIST,
    sampleTrackCurve,
    bendOffsetAtDz,
    bendSlopeAtDz,
    createWorld
  };
})();
