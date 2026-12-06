/**
 * Système météo et atmosphère dynamique pour le Plateau Moto 3D.
 * 5 ambiances complètes :
 *  - soleil     : Beau temps ensoleillé, ciel bleu clair et nuages légers
 *  - couvert    : Ciel gris couvert de journée d'examen classique
 *  - pluie      : Pluie soutenue, ciel chargé, averse 3D animée et chaussée mouillée
 *  - hiver      : Hiver sombre, ciel plombé glacé, brume froide, neige 3D et lampadaires allumés
 *  - crepuscule : Fin d'après-midi / crépuscule doré, ombres longues et éclairage piste
 */

window.PlateauWeather = (function () {
  const WEATHER_PRESETS = {
    soleil: {
      id: 'soleil',
      label: 'Soleil',
      shortLabel: 'Soleil',
      description: 'Temps clair et lumineux — visibilité optimale',
      recommendedSurface: 'sec',
      skyZenith: 0x0e347a,
      skyMid: 0x3b7bc4,
      skyHorizon: 0x8ab8e4,
      sunColor: 0xfff2c8,
      sunDir: [0.46, 0.72, 0.34],
      sunDiscStrength: 1.0,
      cloudCover: 0.36,
      cloudDarkness: 0.10,
      cloudTint: 0xcfdbe6,
      cloudSpeed: 0.012,
      fogColor: 0x8ab8e4,
      fogDensity: 0.0022,
      hemiSky: 0xdbeafe,
      hemiGround: 0x4b5c48,
      hemiIntensity: 0.78,
      dirColor: 0xfff8e6,
      dirIntensity: 1.22,
      fillColor: 0x93c5fd,
      fillIntensity: 0.25,
      exposure: 1.06,
      lampIntensity: 0.0,
      precipitation: 'none',
    },
    couvert: {
      id: 'couvert',
      label: 'Couvert',
      shortLabel: 'Couvert',
      description: "Ciel gris diffus — lumière douce de journée d'examen",
      recommendedSurface: null,
      skyZenith: 0x26313e,
      skyMid: 0x45515e,
      skyHorizon: 0x697684,
      sunColor: 0xcfd9e5,
      sunDir: [0.35, 0.62, 0.25],
      sunDiscStrength: 0.20,
      cloudCover: 0.80,
      cloudDarkness: 0.36,
      cloudTint: 0x8e99a6,
      cloudSpeed: 0.018,
      fogColor: 0x697684,
      fogDensity: 0.0040,
      hemiSky: 0xc2cedc,
      hemiGround: 0x454e49,
      hemiIntensity: 0.82,
      dirColor: 0xe5ecf4,
      dirIntensity: 0.68,
      fillColor: 0x94a3b8,
      fillIntensity: 0.28,
      exposure: 0.96,
      lampIntensity: 0.0,
      precipitation: 'none',
    },
    pluie: {
      id: 'pluie',
      label: 'Pluie',
      shortLabel: 'Pluie',
      description: 'Averse soutenue — chaussée humide (repère freinage C4)',
      recommendedSurface: 'humide',
      skyZenith: 0x101620,
      skyMid: 0x1e2733,
      skyHorizon: 0x333f4d,
      sunColor: 0x8da0b6,
      sunDir: [0.28, 0.56, 0.22],
      sunDiscStrength: 0.07,
      cloudCover: 0.92,
      cloudDarkness: 0.64,
      cloudTint: 0x566475,
      cloudSpeed: 0.032,
      fogColor: 0x333f4d,
      fogDensity: 0.0068,
      hemiSky: 0x8799ae,
      hemiGround: 0x262f38,
      hemiIntensity: 0.64,
      dirColor: 0xb8c8da,
      dirIntensity: 0.42,
      fillColor: 0x64748b,
      fillIntensity: 0.24,
      exposure: 0.88,
      lampIntensity: 0.58,
      precipitation: 'rain',
    },
    hiver: {
      id: 'hiver',
      label: 'Hiver sombre',
      shortLabel: 'Hiver',
      description: 'Ambiance hivernale sombre — brume glacée, neige, arbres dénudés & projecteurs piste',
      recommendedSurface: 'humide',
      skyZenith: 0x060b14,
      skyMid: 0x101b2a,
      skyHorizon: 0x222f40,
      sunColor: 0x9ab4d2,
      sunDir: [-0.52, 0.23, 0.48],
      sunDiscStrength: 0.34,
      cloudCover: 0.86,
      cloudDarkness: 0.72,
      cloudTint: 0x46566a,
      cloudSpeed: 0.020,
      fogColor: 0x222f40,
      fogDensity: 0.0072,
      hemiSky: 0x566f8d,
      hemiGround: 0x1e2733,
      hemiIntensity: 0.48,
      dirColor: 0xb5cde8,
      dirIntensity: 0.56,
      fillColor: 0x415874,
      fillIntensity: 0.22,
      exposure: 0.84,
      lampIntensity: 1.0,
      precipitation: 'snow',
    },
    crepuscule: {
      id: 'crepuscule',
      label: 'Crépuscule',
      shortLabel: 'Soir',
      description: 'Fin de journée — lumière rasante dorée et éclairage de piste',
      recommendedSurface: null,
      skyZenith: 0x070d24,
      skyMid: 0x241c38,
      skyHorizon: 0x5e3b36,
      sunColor: 0xff8b3d,
      sunDir: [0.68, 0.16, -0.35],
      sunDiscStrength: 1.1,
      cloudCover: 0.48,
      cloudDarkness: 0.36,
      cloudTint: 0x9e5f4b,
      cloudSpeed: 0.011,
      fogColor: 0x5e3b36,
      fogDensity: 0.0046,
      hemiSky: 0x7b6a94,
      hemiGround: 0x2b2430,
      hemiIntensity: 0.52,
      dirColor: 0xffa65a,
      dirIntensity: 0.94,
      fillColor: 0x5670a0,
      fillIntensity: 0.26,
      exposure: 0.94,
      lampIntensity: 0.90,
      precipitation: 'none',
    },
  };

  const WEATHER_ORDER = ['soleil', 'couvert', 'pluie', 'hiver', 'crepuscule'];

  // =========================================================================
  // 1. DÔME CÉLESTE PROCÉDURAL GLSL (CIEL + SOLEIL + NUAGES ANIMÉS)
  // =========================================================================

  function createSkyDome() {
    const uniforms = {
      uZenithColor: { value: new THREE.Color(0x2d6cb5) },
      uMidColor: { value: new THREE.Color(0x7cb4e8) },
      uHorizonColor: { value: new THREE.Color(0xcfe4f8) },
      uSunColor: { value: new THREE.Color(0xfff8dc) },
      uCloudTint: { value: new THREE.Color(0xffffff) },
      uSunDir: { value: new THREE.Vector3(0.46, 0.72, 0.34).normalize() },
      uSunDiscStrength: { value: 1.0 },
      uCloudCover: { value: 0.36 },
      uCloudDarkness: { value: 0.08 },
      uTime: { value: 0 },
    };

    const vertexShader = `
      varying vec3 vLocalPos;
      void main() {
        vLocalPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `;

    const fragmentShader = `
      uniform vec3 uZenithColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uCloudTint;
      uniform vec3 uSunDir;
      uniform float uSunDiscStrength;
      uniform float uCloudCover;
      uniform float uCloudDarkness;
      uniform float uTime;

      varying vec3 vLocalPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vLocalPos);
        float h = clamp(dir.y, 0.0, 1.0);

        // Gradient ciel 3 bandes (horizon -> mi-ciel -> zénith)
        vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
        sky = mix(sky, uZenithColor, smoothstep(0.22, 0.85, h));

        // Soleil + halo atmosphérique
        float sunAmt = max(dot(dir, normalize(uSunDir)), 0.0);
        float sunHalo = pow(sunAmt, 10.0) * 0.35 + pow(sunAmt, 64.0) * 0.42;
        float sunDisc = smoothstep(0.9982, 0.9994, sunAmt) * 1.15;
        sky += uSunColor * (sunHalo + sunDisc) * uSunDiscStrength * smoothstep(-0.04, 0.06, dir.y);

        // Couche nuageuse procédurale animée sur la voûte céleste
        if (dir.y > 0.005) {
          vec2 cloudUV = dir.xz / (dir.y + 0.17) * 1.35;
          cloudUV += vec2(uTime * 1.0, uTime * 0.42);
          float n1 = fbm(cloudUV);
          float n2 = fbm(cloudUV * 2.15 - vec2(uTime * 0.6, -uTime * 0.3));
          float density = n1 * 0.68 + n2 * 0.32;

          float thresh = mix(0.66, 0.24, uCloudCover);
          float cloudMask = smoothstep(thresh, thresh + 0.32, density);
          // Estompage doux près de l'horizon pour fusionner avec la brume
          cloudMask *= smoothstep(0.01, 0.20, dir.y);

          // Relief lumineux des nuages (dessous plus sombres, crêtes éclairées par le soleil)
          float cloudShade = mix(1.0, 0.44, uCloudDarkness);
          vec3 cloudCol = mix(uCloudTint * cloudShade * 0.72, uCloudTint * cloudShade, smoothstep(0.32, 0.78, n2));
          cloudCol += uSunColor * pow(sunAmt, 6.0) * 0.28 * (1.0 - uCloudDarkness * 0.65);

          sky = mix(sky, cloudCol, cloudMask * mix(0.65, 0.92, uCloudCover));
        }

        // Fusion parfaite sous la ligne d'horizon avec la brume
        sky = mix(uHorizonColor, sky, smoothstep(-0.04, 0.04, dir.y));

        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }
    `;

    const mat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(360, 32, 20), mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -10;

    return { mesh, uniforms };
  }

  // =========================================================================
  // 2. PRÉCIPITATIONS 3D AUTOUR DE LA CAMÉRA (PLUIE + NEIGE)
  // =========================================================================

  function createRainSystem(scene) {
    const count = 2100;
    const boxW = 48;
    const boxH = 24;
    const boxD = 48;

    const positions = new Float32Array(count * 6);
    const drops = new Float32Array(count * 4); // x, y, z, speed

    let seed = 918273;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      drops[i * 4 + 0] = (rand() - 0.5) * boxW;
      drops[i * 4 + 1] = rand() * boxH;
      drops[i * 4 + 2] = (rand() - 0.5) * boxD;
      drops[i * 4 + 3] = 17.0 + rand() * 7.0;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.LineBasicMaterial({
      color: 0xd4e2f2,
      transparent: true,
      opacity: 0.40,
      depthWrite: false,
    });

    const lines = new THREE.LineSegments(geom, mat);
    lines.visible = false;
    lines.frustumCulled = false;
    scene.add(lines);

    let activeCount = count;
    geom.setDrawRange(0, activeCount * 2);

    function wrap(val, center, size) {
      const half = size * 0.5;
      let d = val - center;
      d = (((d + half) % size) + size) % size - half;
      return center + d;
    }

    function update(dt, camPos) {
      if (!lines.visible) return;
      const windX = 2.6;
      const windZ = 1.2;
      const streakTime = 0.036;
      const minY = Math.max(0.05, camPos.y - 8);
      const maxY = minY + boxH;

      for (let i = 0; i < activeCount; i++) {
        const idx = i * 4;
        const spd = drops[idx + 3];
        let x = drops[idx + 0] + windX * dt;
        let y = drops[idx + 1] - spd * dt;
        let z = drops[idx + 2] + windZ * dt;

        if (y < minY) y = maxY - ((minY - y) % boxH);
        if (y > maxY) y = minY + ((y - minY) % boxH);
        x = wrap(x, camPos.x, boxW);
        z = wrap(z, camPos.z, boxD);

        drops[idx + 0] = x;
        drops[idx + 1] = y;
        drops[idx + 2] = z;

        const pIdx = i * 6;
        positions[pIdx + 0] = x;
        positions[pIdx + 1] = y;
        positions[pIdx + 2] = z;
        positions[pIdx + 3] = x - windX * streakTime;
        positions[pIdx + 4] = y + spd * streakTime;
        positions[pIdx + 5] = z - windZ * streakTime;
      }

      geom.attributes.position.needsUpdate = true;
    }

    return {
      setVisible(v) {
        lines.visible = v;
      },
      setDensity(factor) {
        activeCount = Math.max(200, Math.min(count, Math.round(count * factor)));
        geom.setDrawRange(0, activeCount * 2);
      },
      update,
    };
  }

  function createSnowflakeTexture() {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.35, 'rgba(235, 245, 255, 0.92)');
    grad.addColorStop(0.7, 'rgba(205, 222, 242, 0.35)');
    grad.addColorStop(1, 'rgba(200, 220, 240, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSnowSystem(scene) {
    const count = 2100;
    const boxW = 58;
    const boxH = 26;
    const boxD = 58;

    const positions = new Float32Array(count * 3);
    const meta = new Float32Array(count * 3); // fallSpeed, phase, flutterAmp

    let seed = 543219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i++) {
      positions[i * 3 + 0] = (rand() - 0.5) * boxW;
      positions[i * 3 + 1] = rand() * boxH;
      positions[i * 3 + 2] = (rand() - 0.5) * boxD;

      meta[i * 3 + 0] = 1.15 + rand() * 1.45;
      meta[i * 3 + 1] = rand() * Math.PI * 2;
      meta[i * 3 + 2] = 0.55 + rand() * 0.95;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      map: createSnowflakeTexture(),
      color: 0xe6f0fa,
      size: 0.17,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geom, mat);
    points.visible = false;
    points.frustumCulled = false;
    scene.add(points);

    let elapsed = 0;
    let activeCount = count;
    geom.setDrawRange(0, activeCount);

    function wrap(val, center, size) {
      const half = size * 0.5;
      let d = val - center;
      d = (((d + half) % size) + size) % size - half;
      return center + d;
    }

    function update(dt, camPos) {
      if (!points.visible) return;
      elapsed += dt;
      const breezeX = 1.25;
      const breezeZ = 0.65;
      const minY = Math.max(0.05, camPos.y - 8);
      const maxY = minY + boxH;

      for (let i = 0; i < activeCount; i++) {
        const idx = i * 3;
        const fall = meta[idx + 0];
        const phase = meta[idx + 1];
        const amp = meta[idx + 2];

        let x = positions[idx + 0] + (breezeX + Math.sin(elapsed * 1.35 + phase) * amp) * dt;
        let y = positions[idx + 1] - fall * dt;
        let z = positions[idx + 2] + (breezeZ + Math.cos(elapsed * 1.1 + phase * 1.3) * amp * 0.8) * dt;

        if (y < minY) y = maxY - ((minY - y) % boxH);
        if (y > maxY) y = minY + ((y - minY) % boxH);
        x = wrap(x, camPos.x, boxW);
        z = wrap(z, camPos.z, boxD);

        positions[idx + 0] = x;
        positions[idx + 1] = y;
        positions[idx + 2] = z;
      }

      geom.attributes.position.needsUpdate = true;
    }

    return {
      setVisible(v) {
        points.visible = v;
      },
      setDensity(factor) {
        activeCount = Math.max(250, Math.min(count, Math.round(count * factor)));
        geom.setDrawRange(0, activeCount);
      },
      update,
    };
  }

  // =========================================================================
  // 3. GESTIONNAIRE MÉTÉO PRINCIPAL
  // =========================================================================

  function createWeatherSystem(scene, renderer, lights) {
    const sky = createSkyDome();
    scene.add(sky.mesh);

    const rain = createRainSystem(scene);
    const snow = createSnowSystem(scene);

    let currentId = 'soleil';
    let currentPreset = WEATHER_PRESETS.soleil;

    function setWeather(weatherId) {
      const preset = WEATHER_PRESETS[weatherId] || WEATHER_PRESETS.soleil;
      currentId = preset.id;
      currentPreset = preset;

      // Dôme céleste & fond
      scene.background = new THREE.Color(preset.fogColor);
      scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);

      sky.uniforms.uZenithColor.value.setHex(preset.skyZenith);
      sky.uniforms.uMidColor.value.setHex(preset.skyMid);
      sky.uniforms.uHorizonColor.value.setHex(preset.skyHorizon);
      sky.uniforms.uSunColor.value.setHex(preset.sunColor);
      sky.uniforms.uCloudTint.value.setHex(preset.cloudTint);
      sky.uniforms.uSunDir.value.set(preset.sunDir[0], preset.sunDir[1], preset.sunDir[2]).normalize();
      sky.uniforms.uSunDiscStrength.value = preset.sunDiscStrength;
      sky.uniforms.uCloudCover.value = preset.cloudCover;
      sky.uniforms.uCloudDarkness.value = preset.cloudDarkness;

      // Éclairages principaux synchronisés avec le soleil du dôme céleste
      if (lights.hemiLight) {
        lights.hemiLight.color.setHex(preset.hemiSky);
        lights.hemiLight.groundColor.setHex(preset.hemiGround);
        lights.hemiLight.intensity = preset.hemiIntensity;
      }

      if (lights.sunLight) {
        const sDir = sky.uniforms.uSunDir.value;
        // Centre la lumière solaire sur le milieu de la piste (0, 0, -65)
        lights.sunLight.position.set(sDir.x * 110, Math.max(22, sDir.y * 110), -65 + sDir.z * 110);
        lights.sunLight.color.setHex(preset.dirColor);
        lights.sunLight.intensity = preset.dirIntensity;
      }

      if (lights.fillLight) {
        lights.fillLight.color.setHex(preset.fillColor);
        lights.fillLight.intensity = preset.fillIntensity;
      }

      if (renderer) {
        renderer.toneMappingExposure = preset.exposure;
      }

      // Précipitations
      rain.setVisible(preset.precipitation === 'rain');
      snow.setVisible(preset.precipitation === 'snow');

      return preset;
    }

    function update(dt, cameraPos) {
      sky.uniforms.uTime.value += dt * currentPreset.cloudSpeed;
      if (cameraPos) {
        sky.mesh.position.copy(cameraPos);
        rain.update(dt, cameraPos);
        snow.update(dt, cameraPos);
      }
    }

    function setQuality(isEco) {
      rain.setDensity(isEco ? 0.42 : 1.0);
      snow.setDensity(isEco ? 0.45 : 1.0);
    }

    setWeather('soleil');

    return {
      presets: WEATHER_PRESETS,
      order: WEATHER_ORDER,
      getWeather: () => currentPreset,
      getWeatherId: () => currentId,
      setWeather,
      setQuality,
      update,
    };
  }

  return {
    createWeatherSystem,
    WEATHER_PRESETS,
    WEATHER_ORDER,
  };
})();
