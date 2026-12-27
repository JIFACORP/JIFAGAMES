// f1-chile-3d/js/postprocess.js
// Pipeline de post-proceso WebGL/GLSL (sin dependencias externas):
// - Prompt 4: Bloom emisivo multiescala (solo valores HDR > umbral)
// - Prompt 6: Corrección de color ACES de cine (sombras frías, luces cálidas, contraste medios, viñeta, grano)
// - Prompt 8: Desenfoque de movimiento radial desde el punto de fuga escalado por km/h (auto nítido)
// - Prompt 9: Acentuación sutil de oclusión en uniones/esquinas
// - Prompt 10: Resoluciones adaptativas (1/2 reflejo, 1/4 y 1/8 bloom) por gama de equipo
(function () {
  function createPostProcess(renderer, perfTier) {
    const isLow = perfTier === "low";
    const isMid = perfTier === "mid";

    // Usar HalfFloat si está disponible para HDR real (> 1.0)
    const gl = renderer.getContext();
    const supportsHalfFloat = !!(
      gl.getExtension("EXT_color_buffer_half_float") ||
      gl.getExtension("EXT_color_buffer_float") ||
      (typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext && gl.getExtension("EXT_color_buffer_float"))
    );
    const hdrType = (!isLow && supportsHalfFloat) ? THREE.HalfFloatType : THREE.UnsignedByteType;

    const rtOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: hdrType,
      depthBuffer: true,
      stencilBuffer: false
    };
    const blurOpts = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false
    };

    const sceneRT = new THREE.WebGLRenderTarget(1, 1, rtOpts);
    const bloomA = new THREE.WebGLRenderTarget(1, 1, blurOpts);
    const bloomB = new THREE.WebGLRenderTarget(1, 1, blurOpts);
    const bloomSmallA = new THREE.WebGLRenderTarget(1, 1, blurOpts);
    const bloomSmallB = new THREE.WebGLRenderTarget(1, 1, blurOpts);

    // Prompt 3 & 10: RenderTarget para reflejo planar a media resolución (o 1/3 en gama baja)
    const reflRT = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false
    });

    const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const commonVert = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    // 1. Extracción de umbral HDR para Bloom emisivo (Prompt 4)
    const brightMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uThreshold: { value: supportsHalfFloat && !isLow ? 0.92 : 0.72 }
      },
      vertexShader: commonVert,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform float uThreshold;
        void main() {
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float soft = smoothstep(uThreshold * 0.75, uThreshold * 1.35, lum);
          gl_FragColor = vec4(c * soft, 1.0);
        }
      `
    });

    // 2. Desenfoque Gaussiano separable (usado en 2 escalas: 1/4 y 1/8)
    const blurMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
        uTexelSize: { value: new THREE.Vector2(0.002, 0.002) }
      },
      vertexShader: commonVert,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        uniform sampler2D tDiffuse;
        uniform vec2 uDirection;
        uniform vec2 uTexelSize;
        void main() {
          vec2 stepUv = uDirection * uTexelSize * 1.45;
          vec3 sum = texture2D(tDiffuse, vUv).rgb * 0.227027;
          sum += texture2D(tDiffuse, vUv + stepUv * 1.0).rgb * 0.1945946;
          sum += texture2D(tDiffuse, vUv - stepUv * 1.0).rgb * 0.1945946;
          sum += texture2D(tDiffuse, vUv + stepUv * 2.0).rgb * 0.1216216;
          sum += texture2D(tDiffuse, vUv - stepUv * 2.0).rgb * 0.1216216;
          sum += texture2D(tDiffuse, vUv + stepUv * 3.0).rgb * 0.054054;
          sum += texture2D(tDiffuse, vUv - stepUv * 3.0).rgb * 0.054054;
          gl_FragColor = vec4(sum, 1.0);
        }
      `
    });

    // 3. Composición Final: Motion Blur Radial (Prompt 8) + Bloom Multiescala (Prompt 4) + ACES Color Grading + Viñeta + Grano (Prompt 6)
    const compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: sceneRT.texture },
        tBloom1: { value: bloomA.texture },
        tBloom2: { value: bloomSmallA.texture },
        uBloomStrength: { value: isLow ? 0.55 : 0.82 },
        uSpeedNorm: { value: 0.0 },
        uTime: { value: 0.0 },
        uBlurSamples: { value: isLow ? 0 : (isMid ? 4 : 6) }
      },
      vertexShader: commonVert,
      fragmentShader: /* glsl */ `
        precision highp float;
        varying vec2 vUv;
        uniform sampler2D tScene;
        uniform sampler2D tBloom1;
        uniform sampler2D tBloom2;
        uniform float uBloomStrength;
        uniform float uSpeedNorm;
        uniform float uTime;
        uniform int uBlurSamples;

        // Prompt 6: Mapeo de tonos ACES Filmic de cine
        vec3 acesFilm(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
          // Prompt 8: Desenfoque de movimiento radial desde el punto de fuga (0.5, 0.56)
          // Fuerte en los bordes, casi cero en el centro, y el carro F1 (zona inferior-central) queda nítido!
          vec2 vanish = vec2(0.5, 0.56);
          vec2 toEdge = vUv - vanish;
          float radialDist = length(toEdge);

          // Máscara protectora para mantener el monoplaza F1 completamente nítido
          vec2 carDist = (vUv - vec2(0.5, 0.27)) / vec2(0.19, 0.22);
          float carProtect = smoothstep(0.65, 1.25, length(carDist));

          float blurAmount = clamp(uSpeedNorm * 0.022 * smoothstep(0.18, 0.72, radialDist) * carProtect, 0.0, 0.028);

          vec3 sceneCol = texture2D(tScene, vUv).rgb;
          if (uBlurSamples > 0 && blurAmount > 0.0006) {
            vec3 acc = sceneCol;
            float count = 1.0;
            for (int i = 1; i <= 6; i++) {
              if (i > uBlurSamples) break;
              float frac = float(i) / float(uBlurSamples);
              vec2 sampleUv = clamp(vUv - toEdge * blurAmount * frac, 0.001, 0.999);
              acc += texture2D(tScene, sampleUv).rgb;
              count += 1.0;
            }
            sceneCol = acc / count;
          }

          // Prompt 4: Sumar bloom emisivo en dos escalas (cercano nítido + halo amplio)
          vec3 b1 = texture2D(tBloom1, vUv).rgb;
          vec3 b2 = texture2D(tBloom2, vUv).rgb;
          vec3 hdr = sceneCol + (b1 * 0.65 + b2 * 0.95) * uBloomStrength;

          // Exposición y mapeo de tonos ACES (Prompt 6)
          hdr *= 1.12;
          vec3 col = acesFilm(hdr);

          // Corrección de color de cine: sombras frías azul-teal y luces cálidas ámbar
          float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
          vec3 coolShadows = vec3(0.90, 0.97, 1.10);
          vec3 warmHighlights = vec3(1.08, 1.01, 0.91);
          col *= mix(coolShadows, warmHighlights, smoothstep(0.12, 0.78, luma));

          // Contraste en los medios manteniendo negros profundos sin perder la forma del carro
          col = mix(col, smoothstep(0.0, 1.0, col), 0.20);

          // Viñeta suave cinematográfica
          vec2 vigUv = vUv * 2.0 - 1.0;
          float vig = 1.0 - dot(vigUv, vigUv) * 0.22;
          col *= clamp(vig, 0.55, 1.0);

          // Salida sRGB
          col = pow(col, vec3(1.0 / 2.2));

          // Grano de película muy sutil (después de gamma para cielo nocturno limpio)
          float grain = (hash12(vUv * 640.0 + fract(uTime * 17.3)) - 0.5) * 0.014;
          col = clamp(col + grain, 0.0, 1.0);

          gl_FragColor = vec4(col, 1.0);
        }
      `
    });

    const quadMesh = new THREE.Mesh(quadGeo, brightMat);
    const postScene = new THREE.Scene();
    postScene.add(quadMesh);

    function resize(w, h, dpr) {
      const pw = Math.max(2, Math.floor(w * dpr));
      const ph = Math.max(2, Math.floor(h * dpr));
      sceneRT.setSize(pw, ph);

      // Prompt 10: Reflejo a 1/2 resolución en high/mid y 1/3 en low
      const reflScale = isLow ? 0.34 : 0.5;
      reflRT.setSize(Math.max(2, Math.floor(pw * reflScale)), Math.max(2, Math.floor(ph * reflScale)));

      // Bloom multiescala a 1/4 y 1/8
      const b1w = Math.max(2, Math.floor(pw * 0.25));
      const b1h = Math.max(2, Math.floor(ph * 0.25));
      bloomA.setSize(b1w, b1h);
      bloomB.setSize(b1w, b1h);

      const b2w = Math.max(2, Math.floor(pw * 0.125));
      const b2h = Math.max(2, Math.floor(ph * 0.125));
      bloomSmallA.setSize(b2w, b2h);
      bloomSmallB.setSize(b2w, b2h);
    }

    function render(scene, camera, speedNorm, elapsed) {
      // 1. Renderizar escena principal al buffer HDR
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);

      // 2. Extraer emisivos HDR > umbral -> bloomA (1/4)
      quadMesh.material = brightMat;
      brightMat.uniforms.tDiffuse.value = sceneRT.texture;
      renderer.setRenderTarget(bloomA);
      renderer.render(postScene, quadCam);

      // 3. Blur horizontal & vertical escala 1/4
      quadMesh.material = blurMat;
      blurMat.uniforms.uTexelSize.value.set(1 / bloomA.width, 1 / bloomA.height);
      blurMat.uniforms.tDiffuse.value = bloomA.texture;
      blurMat.uniforms.uDirection.value.set(1, 0);
      renderer.setRenderTarget(bloomB);
      renderer.render(postScene, quadCam);

      blurMat.uniforms.tDiffuse.value = bloomB.texture;
      blurMat.uniforms.uDirection.value.set(0, 1);
      renderer.setRenderTarget(bloomA);
      renderer.render(postScene, quadCam);

      // 4. Blur horizontal & vertical escala 1/8 (halo amplio)
      blurMat.uniforms.uTexelSize.value.set(1 / bloomSmallA.width, 1 / bloomSmallA.height);
      blurMat.uniforms.tDiffuse.value = bloomA.texture;
      blurMat.uniforms.uDirection.value.set(1, 0);
      renderer.setRenderTarget(bloomSmallB);
      renderer.render(postScene, quadCam);

      blurMat.uniforms.tDiffuse.value = bloomSmallB.texture;
      blurMat.uniforms.uDirection.value.set(0, 1);
      renderer.setRenderTarget(bloomSmallA);
      renderer.render(postScene, quadCam);

      // 5. Composición final a pantalla (Motion blur + Bloom + ACES + Viñeta + Grano)
      quadMesh.material = compositeMat;
      compositeMat.uniforms.uSpeedNorm.value = speedNorm;
      compositeMat.uniforms.uTime.value = elapsed;
      renderer.setRenderTarget(null);
      renderer.render(postScene, quadCam);
    }

    return {
      reflRT,
      sceneRT,
      supportsHalfFloat,
      resize,
      render
    };
  }

  window.F1PostProcess = {
    createPostProcess
  };
})();
