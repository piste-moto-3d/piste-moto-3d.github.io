/**
 * Environnement 3D Three.js pour le plateau moto réglementaire français.
 * Construit le bitume, le décor du centre d'examen, les marquages permanents au sol,
 * les 24 cônes (19 orange + 5 bleus), les 4 piquets (1,20 m), les radars,
 * les zones neutralisées et les rubans de trajectoire animés.
 */

window.PlateauEnvironment = (function () {
  const {
    TRACK,
    TRANSVERSE_LINES,
    POINT4_DASHED_LINES,
    PERMANENT_GROUND_SQUARES,
    TURNAROUND_BORDER_ZONES,
  } = window.PlateauData;

  function toWorld(s, x, y = 0) {
    return new THREE.Vector3(x, y, -s);
  }

  /**
   * Génère une texture procédurale de bitume réaliste avec granulat minéral
   * ainsi qu'une carte de rugosité (flaques / zones humides en sol mouillé).
   */
  function createAsphaltTextures(mode = 'dry') {
    const wet = mode === 'wet';
    const winter = mode === 'winter';
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const roughCanvas = document.createElement('canvas');
    roughCanvas.width = size;
    roughCanvas.height = size;
    const rCtx = roughCanvas.getContext('2d');

    ctx.fillStyle = wet ? '#252a32' : winter ? '#2d343e' : '#3d424b';
    ctx.fillRect(0, 0, size, size);

    rCtx.fillStyle = wet ? '#969696' : winter ? '#b6b6b6' : '#dfdfdf';
    rCtx.fillRect(0, 0, size, size);

    // Subtil grain minéral multi-échelle
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    let seed = wet ? 1338 : winter ? 1339 : 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const baseR = wet ? 36 : winter ? 44 : 62;
    const baseG = wet ? 41 : winter ? 51 : 67;
    const baseB = wet ? 49 : winter ? 61 : 75;

    for (let i = 0; i < data.length; i += 4) {
      const n = (rand() - 0.5) * (wet ? 26 : 36);
      const speckle = rand() > 0.96 ? 26 : rand() < 0.04 ? -22 : 0;
      data[i] = Math.max(0, Math.min(255, baseR + n + speckle));
      data[i + 1] = Math.max(0, Math.min(255, baseG + n + speckle));
      data[i + 2] = Math.max(0, Math.min(255, baseB + n + speckle));
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    // Légères nuances longitudinales très douces
    for (let k = 0; k < 10; k++) {
      const rx = rand() * size;
      const rw = 24 + rand() * 54;
      const grad = ctx.createLinearGradient(rx, 0, rx + rw, 0);
      const alpha = wet ? 0.05 : 0.025;
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, wet ? `rgba(10,16,24,${alpha})` : `rgba(255,255,255,${alpha})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, 0, rw, size);
    }

    // Plaques de rugosité plus lisses (flaques fines sur sol humide sans effet miroir excessif)
    if (wet || winter) {
      const patches = wet ? 22 : 14;
      for (let p = 0; p < patches; p++) {
        const px = rand() * size;
        const py = rand() * size;
        const pr = 26 + rand() * 64;
        const g = rCtx.createRadialGradient(px, py, 2, px, py, pr);
        g.addColorStop(0, wet ? 'rgba(84,84,84,0.65)' : 'rgba(110,110,110,0.45)');
        g.addColorStop(1, 'rgba(150,150,150,0)');
        rCtx.fillStyle = g;
        rCtx.beginPath();
        rCtx.arc(px, py, pr, 0, Math.PI * 2);
        rCtx.fill();

        if (wet) {
          const dg = ctx.createRadialGradient(px, py, 2, px, py, pr);
          dg.addColorStop(0, 'rgba(14,20,30,0.20)');
          dg.addColorStop(1, 'rgba(14,20,30,0)');
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(6, 39);
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 8;

    const roughnessMap = new THREE.CanvasTexture(roughCanvas);
    roughnessMap.wrapS = THREE.RepeatWrapping;
    roughnessMap.wrapT = THREE.RepeatWrapping;
    roughnessMap.repeat.set(6, 39);
    roughnessMap.anisotropy = 4;

    return { map, roughnessMap };
  }

  /**
   * Texture herbe naturelle pour le pourtour du terrain (version été & hiver givré/enneigé).
   */
  function createGrassTexture(winter = false) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = winter ? '#3c423c' : '#4a7340';
    ctx.fillRect(0, 0, size, size);

    let seed = winter ? 7474 : 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Larges taches organiques de terrain pour éviter l'effet damier
    for (let i = 0; i < 48; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rad = 28 + rand() * 75;
      const g = ctx.createRadialGradient(x, y, 4, x, y, rad);
      if (winter) {
        const frosty = rand() > 0.42;
        g.addColorStop(
          0,
          frosty
            ? `rgba(182, 196, 210, ${0.34 + rand() * 0.36})`
            : `rgba(44, 48, 42, ${0.35 + rand() * 0.25})`
        );
        g.addColorStop(1, 'rgba(60, 66, 60, 0)');
      } else {
        const lush = rand() > 0.45;
        g.addColorStop(
          0,
          lush
            ? `rgba(92, 134, 68, ${0.22 + rand() * 0.18})`
            : `rgba(54, 82, 44, ${0.22 + rand() * 0.18})`
        );
        g.addColorStop(1, 'rgba(74, 115, 64, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Brins fins d'herbe ou cristaux de givre
    for (let i = 0; i < 9500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      if (winter) {
        const isFrost = rand() > 0.62;
        if (isFrost) {
          const v = Math.floor(178 + rand() * 58);
          ctx.fillStyle = `rgba(${v - 6}, ${v}, ${Math.min(255, v + 12)}, ${0.42 + rand() * 0.4})`;
        } else {
          const r = Math.floor(54 + rand() * 34);
          const g = Math.floor(58 + rand() * 30);
          const b = Math.floor(48 + rand() * 24);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
        }
        ctx.fillRect(x, y, 2, 3);
      } else {
        const g = Math.floor(96 + rand() * 54);
        const r = Math.floor(58 + rand() * 34);
        const b = Math.floor(42 + rand() * 26);
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(x, y, 2, 4);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(32, 40);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * Texture grillage métallique semi-transparent pour la clôture périmétrique.
   */
  function createFenceMeshTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.52)';
    ctx.lineWidth = 3;
    const step = 32;
    for (let i = -size; i <= size * 2; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(i, size);
      ctx.lineTo(i + size, 0);
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(160, 2);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Halo lumineux doux pour les projecteurs de piste en météo sombre / crépuscule.
   */
  function createLightHaloTexture() {
    const size = 128;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255, 244, 214, 0.95)');
    g.addColorStop(0.25, 'rgba(255, 214, 150, 0.52)');
    g.addColorStop(0.6, 'rgba(255, 196, 120, 0.14)');
    g.addColorStop(1, 'rgba(255, 196, 120, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  /**
   * Construit des collines douces lointaines entourant le centre d'examen pour
   * éliminer la coupure artificielle d'un plan plat à l'horizon.
   */
  function createHorizonHills(scene) {
    const geom = new THREE.CylinderGeometry(235, 255, 26, 72, 4, true);
    const pos = geom.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      if (y > 0) {
        // Crêtes vallonnées naturelles à l'horizon
        const wave =
          Math.sin(ang * 3.0 + 0.5) * 6.5 +
          Math.sin(ang * 7.0 - 1.2) * 3.8 +
          Math.cos(ang * 13.0 + 2.1) * 1.9;
        pos.setY(i, Math.max(4.5, 12.0 + wave));
      } else {
        pos.setY(i, -4.0);
      }
    }
    geom.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0x3b593c,
      roughness: 0.98,
      metalness: 0.0,
      side: THREE.BackSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.position.set(0, 0, -65);
    scene.add(mesh);
    return { mesh, mat };
  }

  function drawRoundRect(ctx, x, y, w, h, r) {
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /**
   * Crée un décalque peint au sol (ex: "C4", "C5", "C6", "C7", "DÉPART").
   */
  function createGroundStencil(text, widthMeters, heightMeters, color = '#f1f5f9', bgAlpha = 0) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 256);

    if (bgAlpha > 0) {
      ctx.fillStyle = `rgba(15, 23, 42, ${bgAlpha})`;
      drawRoundRect(ctx, 24, 34, 464, 188, 28);
      ctx.fill();
    }

    ctx.font = '800 132px "Segoe UI", system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, 256, 134);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;

    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(widthMeters, heightMeters), mat);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  /**
   * Crée un panneau flottant lisible (sprite) avec ajustement automatique du texte.
   */
  function createFloatingBadge(text, accentColor = '#f97316', scaleX = 1.9, scaleY = 0.44) {
    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 148;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
    drawRoundRect(ctx, 12, 14, 616, 120, 26);
    ctx.fill();

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 8;
    ctx.stroke();

    let fontSize = 42;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    do {
      ctx.font = `700 ${fontSize}px "Segoe UI", system-ui, sans-serif`;
      if (ctx.measureText(text).width <= 564) break;
      fontSize -= 2;
    } while (fontSize > 22);

    ctx.fillStyle = '#f8fafc';
    ctx.fillText(text, 320, 76);

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      opacity: 0.92,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(scaleX, scaleY, 1);
    return sprite;
  }

  /**
   * Crée une texture fléchée animable pour les rubans de trajectoire au sol.
   */
  function createChevronTexture(hexColor, bidirectional = false) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = hexColor;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, 256, 128);

    ctx.globalAlpha = 0.95;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (bidirectional) {
      // Flèches opposées bien séparées (←  →) pour marche avant / arrière
      ctx.beginPath();
      ctx.moveTo(86, 34);
      ctx.lineTo(52, 64);
      ctx.lineTo(86, 94);
      ctx.moveTo(170, 34);
      ctx.lineTo(204, 64);
      ctx.lineTo(170, 94);
      ctx.moveTo(60, 64);
      ctx.lineTo(196, 64);
      ctx.stroke();
    } else {
      // Chevron de direction vers +U (sens du parcours)
      ctx.beginPath();
      ctx.moveTo(96, 26);
      ctx.lineTo(164, 64);
      ctx.lineTo(96, 102);
      ctx.stroke();
    }

    // Liserés latéraux nets
    ctx.fillStyle = hexColor;
    ctx.globalAlpha = 0.95;
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillRect(0, 116, 256, 12);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * Construit un ruban plat suivant une courbe CatmullRom3D juste au-dessus du bitume.
   */
  function createRibbonMesh(curve, width, segments, material) {
    const points = curve.getSpacedPoints(segments);
    const positions = [];
    const uvs = [];
    const indices = [];
    const totalLength = curve.getLength();
    const halfW = width / 2;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(points.length - 1, i + 1)];
      const tangent = new THREE.Vector3().subVectors(next, prev);
      tangent.y = 0;
      if (tangent.lengthSq() < 1e-8) tangent.set(0, 0, -1);
      tangent.normalize();

      // Vecteur normal latéral sur le plan horizontal
      const right = new THREE.Vector3(-tangent.z, 0, tangent.x);

      const leftPt = p.clone().addScaledVector(right, -halfW);
      const rightPt = p.clone().addScaledVector(right, halfW);

      positions.push(leftPt.x, leftPt.y, leftPt.z);
      positions.push(rightPt.x, rightPt.y, rightPt.z);

      const u = (i / segments) * (totalLength / 1.4);
      uvs.push(u, 0);
      uvs.push(u, 1);

      if (i < points.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    const mesh = new THREE.Mesh(geom, material);
    mesh.renderOrder = 2;
    return mesh;
  }

  /**
   * Construit un cône de Lübeck réglementaire (embase 15×15 cm, hauteur 20 cm, bandes blanches).
   */
  function createConeMesh(colorHex) {
    const group = new THREE.Group();

    const coneMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.42,
      metalness: 0.05,
    });
    const baseMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.55,
      metalness: 0.06,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0x334155,
      emissiveIntensity: 0.28,
      roughness: 0.25,
      metalness: 0.1,
    });

    // Embase carrée 15 × 15 cm, épaisseur 1,8 cm
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.018, 0.15), baseMat);
    base.position.y = 0.009;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Corps conique : hauteur totale 20 cm (0,018 + 0,182 = 0,20 m)
    const rBot = 0.062;
    const rTop = 0.015;
    const bodyH = 0.182;
    const baseH = 0.018;
    const body = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, bodyH, 20), coneMat);
    body.position.y = baseH + bodyH / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 2 bandes rétro-réfléchissantes blanches calculées exactement sur l'enveloppe extérieure (+1,5 mm)
    const radiusAtY = (y) => rBot + (rTop - rBot) * ((y - baseH) / bodyH);
    const addStripe = (yCenter, stripeH) => {
      const yLow = yCenter - stripeH / 2;
      const yHigh = yCenter + stripeH / 2;
      const sMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radiusAtY(yHigh) + 0.0015, radiusAtY(yLow) + 0.0015, stripeH, 20, 1, true),
        stripeMat
      );
      sMesh.position.y = yCenter;
      group.add(sMesh);
    };
    addStripe(0.088, 0.030);
    addStripe(0.146, 0.026);

    return group;
  }

  /**
   * Construit un piquet réglementaire de 1,20 m avec socle lesté et capuchon de protection.
   */
  function createPiquetMesh() {
    const group = new THREE.Group();

    const rubberMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.85,
      metalness: 0.1,
    });
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xff5a14,
      roughness: 0.35,
      metalness: 0.05,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x334155,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      roughness: 0.4,
    });

    // Socle lesté
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.18), rubberMat);
    base.position.y = 0.016;
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.04, 14), rubberMat);
    collar.position.y = 0.048;
    group.add(collar);

    // Piquet vertical jusqu'à 1,175 m
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 1.14, 16), poleMat);
    pole.position.y = 0.032 + 0.57;
    pole.castShadow = true;
    group.add(pole);

    // Bandes blanches haute visibilité
    [0.42, 0.72, 1.00].forEach((h) => {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.0162, 0.0162, 0.09, 16), stripeMat);
      band.position.y = h;
      group.add(band);
    });

    // Capuchon de protection au sommet (culmine exactement à 1,20 m)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 14, 10), capMat);
    cap.position.y = 1.176;
    cap.castShadow = true;
    group.add(cap);

    return group;
  }

  /**
   * Construit un trépied cinémomètre (radar) réaliste hors-piste.
   */
  function createRadarProp(radar) {
    const group = new THREE.Group();
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
    const headMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.4 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: radar.color,
      emissive: radar.color,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });

    // 3 pieds du trépied
    for (let i = 0; i < 3; i++) {
      const angle = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.01, 1.18, 8), metalMat);
      leg.position.set(Math.cos(angle) * 0.22, 0.54, Math.sin(angle) * 0.22);
      leg.rotation.z = Math.cos(angle) * 0.34;
      leg.rotation.x = -Math.sin(angle) * 0.34;
      leg.castShadow = true;
      group.add(leg);
    }

    // Boîtier cinémomètre orienté vers la piste
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.14, 0.26), headMat);
    head.position.y = 1.12;
    head.castShadow = true;
    group.add(head);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 16), accentMat);
    lens.rotation.z = Math.PI / 2;
    lens.position.set(radar.x < 0 ? 0.11 : -0.11, 1.12, 0);
    group.add(lens);

    group.position.copy(toWorld(radar.s, radar.x, 0));

    // Étiquette flottante
    const badgeColor = '#' + radar.color.toString(16).padStart(6, '0');
    const badge = createFloatingBadge(radar.label, badgeColor, 2.35, 0.52);
    badge.position.set(0, 1.72, 0);
    group.add(badge);

    // Rayon visuel discret traversant la piste au niveau de la ligne
    const beamStart = toWorld(radar.s, radar.x, 1.12);
    const beamEnd = toWorld(radar.targetS, radar.targetX, 0.55);
    const beamGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.12, 0),
      beamEnd.clone().sub(beamStart).add(new THREE.Vector3(0, 1.12, 0)),
    ]);
    const beamMat = new THREE.LineDashedMaterial({
      color: radar.color,
      dashSize: 0.25,
      gapSize: 0.18,
      transparent: true,
      opacity: 0.75,
    });
    const beam = new THREE.Line(beamGeom, beamMat);
    beam.computeLineDistances();
    group.add(beam);

    return group;
  }

  /**
   * Initialise et gère toute la scène 3D du plateau.
   */
  function createSceneManager(scene, renderer) {
    // Éclairage principal (piloté dynamiquement par PlateauWeather)
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4b5c48, 0.78);
    hemiLight.position.set(0, 60, -65);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff8e6, 1.22);
    sunLight.position.set(42, 72, -35);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 15;
    sunLight.shadow.camera.far = 250;
    sunLight.shadow.camera.left = -74;
    sunLight.shadow.camera.right = 74;
    sunLight.shadow.camera.top = 98;
    sunLight.shadow.camera.bottom = -98;
    sunLight.shadow.bias = -0.0003;
    sunLight.shadow.normalBias = 0.03;
    sunLight.target.position.set(0, 0, -65);
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Lumière de remplissage douce côté opposé
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.25);
    fillLight.position.set(-40, 28, -95);
    scene.add(fillLight);

    // Système météo + dôme céleste + précipitations
    const weatherSystem = window.PlateauWeather.createWeatherSystem(scene, renderer, {
      hemiLight,
      sunLight,
      fillLight,
    });

    // --- SOL : PRAIRIE SAISONNIÈRE + COLLINES + ACCOTEMENTS + DALLE BITUME ---
    const summerGrassTex = createGrassTexture(false);
    const winterGrassTex = createGrassTexture(true);
    const grassMat = new THREE.MeshStandardMaterial({
      map: summerGrassTex,
      roughness: 0.95,
      metalness: 0.0,
    });
    const grassMesh = new THREE.Mesh(new THREE.PlaneGeometry(520, 560), grassMat);
    grassMesh.rotation.x = -Math.PI / 2;
    grassMesh.position.set(0, -0.04, -65);
    grassMesh.receiveShadow = true;
    scene.add(grassMesh);

    const horizonHills = createHorizonHills(scene);

    const dryAsphalt = createAsphaltTextures('dry');
    const wetAsphalt = createAsphaltTextures('wet');
    const winterAsphalt = createAsphaltTextures('winter');

    const asphaltMat = new THREE.MeshStandardMaterial({
      map: dryAsphalt.map,
      roughnessMap: dryAsphalt.roughnessMap,
      roughness: 0.92,
      metalness: 0.04,
    });

    // Aire asphaltée du centre d'examen : 156 m × 24 m (marge généreuse autour des 130 m × 6 m)
    const padLength = 156;
    const padWidth = 24;
    const asphaltMesh = new THREE.Mesh(new THREE.PlaneGeometry(padWidth, padLength), asphaltMat);
    asphaltMesh.rotation.x = -Math.PI / 2;
    asphaltMesh.position.set(0, 0, -65);
    asphaltMesh.receiveShadow = true;
    scene.add(asphaltMesh);

    // Accotements stabilisés (gravier) entre bordures béton et clôture
    const vergeMat = new THREE.MeshStandardMaterial({
      color: 0x7b7870,
      roughness: 0.96,
      metalness: 0.0,
    });
    [-padWidth / 2 - 0.95, padWidth / 2 + 0.95].forEach((vx) => {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.9, padLength + 3.6), vergeMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(vx, -0.025, -65);
      strip.receiveShadow = true;
      scene.add(strip);
    });

    // Bordures en béton périphériques autour de l'aire bitumée
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xb8bec7, roughness: 0.85 });
    const curbLongGeo = new THREE.BoxGeometry(0.24, 0.14, padLength + 0.24);
    const curbShortGeo = new THREE.BoxGeometry(padWidth + 0.24, 0.14, 0.24);
    [
      { geo: curbLongGeo, pos: [-padWidth / 2, 0.05, -65] },
      { geo: curbLongGeo, pos: [padWidth / 2, 0.05, -65] },
      { geo: curbShortGeo, pos: [0, 0.05, -65 + padLength / 2] },
      { geo: curbShortGeo, pos: [0, 0.05, -65 - padLength / 2] },
    ].forEach((c) => {
      const m = new THREE.Mesh(c.geo, curbMat);
      m.position.set(c.pos[0], c.pos[1], c.pos[2]);
      m.receiveShadow = true;
      m.castShadow = true;
      scene.add(m);
    });

    // Clôture métallique périmétrique avec grillage losange (repères de vitesse et profondeur)
    const fenceGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.5 });
    const meshFenceTex = createFenceMeshTexture();
    const meshFenceMat = new THREE.MeshStandardMaterial({
      map: meshFenceTex,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      roughness: 0.6,
      metalness: 0.5,
      depthWrite: false,
    });
    const fenceX = padWidth / 2 + 1.8;
    const postGeo = new THREE.CylinderGeometry(0.035, 0.035, 1.8, 6);
    for (let z = 14; z >= -144; z -= 6) {
      [-fenceX, fenceX].forEach((fx) => {
        const p = new THREE.Mesh(postGeo, postMat);
        p.position.set(fx, 0.9, z);
        p.castShadow = true;
        fenceGroup.add(p);
      });
    }
    [-fenceX, fenceX].forEach((fx) => {
      [0.12, 0.95, 1.74].forEach((h) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 158), railMat);
        rail.position.set(fx, h, -65);
        fenceGroup.add(rail);
      });
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(158, 1.66), meshFenceMat);
      panel.rotation.y = Math.PI / 2;
      panel.position.set(fx, 0.92, -65);
      fenceGroup.add(panel);
    });
    scene.add(fenceGroup);

    // Abri examinateur / moto-école hors piste (côté gauche à s = 18 m)
    const shelter = new THREE.Group();
    const shelterWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
    const shelterTrimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.35 });
    const shelterRoofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 5.4), shelterWallMat);
    cabin.position.y = 1.3;
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    shelter.add(cabin);

    // Soubassement sombre
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.24, 5.46), shelterTrimMat);
    plinth.position.y = 0.12;
    shelter.add(plinth);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.18, 6.4), shelterRoofMat);
    roof.position.set(0.15, 2.69, 0);
    roof.castShadow = true;
    roof.receiveShadow = true;
    shelter.add(roof);

    // Fine couche de neige sur le toit de l'abri (visible en météo Hiver)
    const roofSnowMat = new THREE.MeshStandardMaterial({
      color: 0xaab8c8,
      roughness: 0.96,
      metalness: 0.0,
    });
    const roofSnow = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.08, 6.34), roofSnowMat);
    roofSnow.position.set(0.15, 2.81, 0);
    roofSnow.visible = false;
    shelter.add(roofSnow);

    // Poteaux de l'auvent avant
    const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 2.6, 8);
    [-2.5, 2.5].forEach((pz) => {
      const pillar = new THREE.Mesh(pillarGeo, shelterTrimMat);
      pillar.position.set(2.05, 1.3, pz);
      pillar.castShadow = true;
      shelter.add(pillar);
    });

    // Porte d'entrée + encadrement
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.05, 0.92), shelterTrimMat);
    door.position.set(1.61, 1.05, -1.85);
    shelter.add(door);

    // Baie vitrée examinateur avec éclairage intérieur chaud en météo sombre
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x3b6e8c,
      emissive: 0xffb860,
      emissiveIntensity: 0.0,
      roughness: 0.18,
      metalness: 0.45,
    });
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.05, 2.7), windowMat);
    win.position.set(1.61, 1.56, 0.65);
    shelter.add(win);

    // Montants de fenêtre
    [-0.25, 0.65, 1.55].forEach((mz) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.08, 0.05), shelterTrimMat);
      mullion.position.set(1.62, 1.56, mz);
      shelter.add(mullion);
    });

    // Lumière douce issue de l'abri en météo sombre
    const shelterWarmLight = new THREE.PointLight(0xffc982, 0, 14, 1.6);
    shelterWarmLight.position.set(2.3, 2.25, 0.5);
    shelter.add(shelterWarmLight);

    shelter.position.copy(toWorld(18, -9.2, 0));
    scene.add(shelter);

    // --- CANDÉLABRES / PROJECTEURS DE PISTE (allumés en Hiver sombre, Pluie & Crépuscule) ---
    const lampPostsGroup = new THREE.Group();
    const poleSteelMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.48, metalness: 0.72 });
    const fixtureBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.6 });
    const lampLensMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      emissive: 0xffdca8,
      emissiveIntensity: 0.0,
      roughness: 0.2,
    });
    const haloTex = createLightHaloTexture();
    const lampHaloSprites = [];
    const lampPointLights = [];

    const lampSList = [6, 36, 68, 100, 130];
    lampSList.forEach((ls) => {
      const post = new THREE.Group();
      const basePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.55, 8), poleSteelMat);
      basePedestal.position.y = 0.275;
      basePedestal.castShadow = true;
      post.add(basePedestal);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.105, 7.6, 8), poleSteelMat);
      mast.position.y = 3.8;
      mast.castShadow = true;
      post.add(mast);

      // Potence orientée vers la piste (+X)
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.85, 6), poleSteelMat);
      arm.rotation.z = -Math.PI / 2 + 0.16;
      arm.position.set(0.88, 7.65, 0);
      arm.castShadow = true;
      post.add(arm);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.34), fixtureBodyMat);
      head.position.set(1.78, 7.76, 0);
      head.castShadow = true;
      post.add(head);

      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.26), lampLensMat);
      lens.rotation.x = Math.PI / 2;
      lens.position.set(1.78, 7.69, 0);
      post.add(lens);

      // Halo volumétrique doux autour du luminaire
      const haloMat = new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xffe4b8,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.position.set(1.78, 7.55, 0);
      halo.scale.set(4.8, 4.8, 1);
      post.add(halo);
      lampHaloSprites.push(halo);

      // Source lumineuse chaude éclairant doucement le bitume et les plots
      const pLight = new THREE.PointLight(0xffd6a0, 0.0, 38, 1.65);
      pLight.position.set(2.4, 7.35, 0);
      post.add(pLight);
      lampPointLights.push(pLight);

      post.position.copy(toWorld(ls, -padWidth / 2 - 0.85, 0));
      lampPostsGroup.add(post);
    });
    scene.add(lampPostsGroup);

    // --- FORÊT RÉALISTE MULTI-ESSENCES (Chênes, Bouleaux, Épicéas, Pins + Buissons) ---
    const forest = window.PlateauTrees.createForest(scene);

    // --- MARQUAGES AU SOL PERMANENTS RÉGLEMENTAIRES ---
    const paintMat = new THREE.MeshBasicMaterial({
      color: 0xf8fafc,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const highlightLineMats = {};

    const permanentGroup = new THREE.Group();
    scene.add(permanentGroup);

    // 1. Périmètre réglementaire 130 m × 6 m (bande blanche continue de 10 cm)
    const bw = TRACK.borderLineWidth;
    const addRectPaint = (sCenter, xCenter, lenS, lenX, mat = paintMat, y = 0.005) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lenX, lenS), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.copy(toWorld(sCenter, xCenter, y));
      permanentGroup.add(mesh);
      return mesh;
    };

    // Rives gauche & droite (x = ±3,00 m)
    addRectPaint(TRACK.length / 2, -TRACK.halfWidth, TRACK.length + bw, bw);
    addRectPaint(TRACK.length / 2, +TRACK.halfWidth, TRACK.length + bw, bw);
    // Lignes de bout de piste (s = 0 m et s = 130 m)
    addRectPaint(0.0, 0.0, bw, TRACK.width + bw);
    addRectPaint(TRACK.length, 0.0, bw, TRACK.width + bw);

    // Renforcement discret des deux zones de demi-tour de 10 m (comme sur le schéma ministériel)
    const boldBorderMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    TURNAROUND_BORDER_ZONES.forEach((z) => {
      const len = z.sEnd - z.sStart;
      const mid = (z.sStart + z.sEnd) / 2;
      addRectPaint(mid, -TRACK.halfWidth, len, 0.13, boldBorderMat, 0.006);
      addRectPaint(mid, +TRACK.halfWidth, len, 0.13, boldBorderMat, 0.006);
    });

    // 2. Lignes transversales discontinues C4, C5, C6, C7 (largeur 8 cm, tirets 30 cm / espaces 20 cm)
    TRANSVERSE_LINES.forEach((line) => {
      const lineMat = new THREE.MeshBasicMaterial({
        color: 0xf8fafc,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      highlightLineMats[line.id] = lineMat;

      const step = TRACK.dashLength + TRACK.dashGap; // 0.50 m
      for (let x = -TRACK.halfWidth + TRACK.dashLength / 2 + 0.05; x < TRACK.halfWidth; x += step) {
        const dashW = Math.min(TRACK.dashLength, TRACK.halfWidth - (x - TRACK.dashLength / 2));
        if (dashW <= 0.04) continue;
        const dash = new THREE.Mesh(
          new THREE.PlaneGeometry(dashW, TRACK.transverseLineWidth),
          lineMat
        );
        dash.rotation.x = -Math.PI / 2;
        dash.position.copy(toWorld(line.s, x, 0.006));
        permanentGroup.add(dash);
      }
    });

    // 3. 3 lignes longitudinales discontinues au Point 4 (largeur 10 cm, longueur 2,00 m : s = 64.10 -> 66.10)
    POINT4_DASHED_LINES.forEach((dl) => {
      const step = 0.45;
      const dashLen = 0.26;
      for (let s = dl.sStart + dashLen / 2; s < dl.sEnd; s += step) {
        const actualLen = Math.min(dashLen, dl.sEnd - (s - dashLen / 2));
        if (actualLen <= 0.04) continue;
        addRectPaint(s, dl.x, actualLen, dl.width, paintMat, 0.006);
      }
    });

    // 4. Tous les carrés blancs permanents peints au sol (15 × 15 cm) pour les 2 parcours
    const sqGeo = new THREE.PlaneGeometry(TRACK.squareSize, TRACK.squareSize);
    PERMANENT_GROUND_SQUARES.forEach((pt) => {
      const sq = new THREE.Mesh(sqGeo, paintMat);
      sq.rotation.x = -Math.PI / 2;
      sq.position.copy(toWorld(pt.s, pt.x, 0.007));
      permanentGroup.add(sq);
    });

    // --- REPÈRES MÉTRIQUES & MARQUAGES TEXTUELS AU SOL (toggleable) ---
    const markersGroup = new THREE.Group();
    scene.add(markersGroup);

    TRANSVERSE_LINES.forEach((line) => {
      // Stencil C4/C5/C6/C7 des deux côtés hors-piste
      [-3.85, +3.85].forEach((sideX) => {
        const st = createGroundStencil(line.label, 1.35, 0.68, '#ffffff', 0.55);
        st.position.copy(toWorld(line.s, sideX, 0.009));
        markersGroup.add(st);
      });
    });

    // Repères de distance tous les 10 m le long de la rive extérieure
    for (let s = 0; s <= 130; s += 10) {
      const distLabel = createGroundStencil(`${s} m`, 1.15, 0.52, '#cbd5e1', 0.35);
      distLabel.position.copy(toWorld(s, -5.0, 0.008));
      markersGroup.add(distLabel);
    }

    const startStencil = createGroundStencil('DÉPART', 2.4, 0.9, '#e2e8f0', 0.35);
    startStencil.position.copy(toWorld(-1.1, 0, 0.008));
    markersGroup.add(startStencil);

    const endStencil = createGroundStencil('130 m', 2.2, 0.9, '#e2e8f0', 0.35);
    endStencil.position.copy(toWorld(131.2, 0, 0.008));
    markersGroup.add(endStencil);

    // --- GROUPES DYNAMIQUES (dépendants du Parcours 1 / 2) ---
    const hardwareGroup = new THREE.Group();
    const radarsGroup = new THREE.Group();
    const zonesGroup = new THREE.Group();
    const trajectoriesGroup = new THREE.Group();
    const labelsGroup = new THREE.Group();

    scene.add(hardwareGroup);
    scene.add(radarsGroup);
    scene.add(zonesGroup);
    scene.add(trajectoriesGroup);
    scene.add(labelsGroup);

    let animatedChevronMaterials = [];
    let trajectoryMeshesById = {};
    let currentSurface = 'sec';
    let currentLayout = null;

    function clearGroup(grp) {
      while (grp.children.length > 0) {
        const obj = grp.children[0];
        obj.traverse((child) => {
          if (child.geometry) child.geometry.dispose();
          if (child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach((m) => {
              if (m.map) m.map.dispose();
              m.dispose();
            });
          }
        });
        grp.remove(obj);
      }
    }

    /**
     * Charge les cônes, piquets, radars, zones et trajectoires pour le Parcours 1 ou 2.
     */
    function applyParcours(layout) {
      currentLayout = layout;
      clearGroup(hardwareGroup);
      clearGroup(radarsGroup);
      clearGroup(zonesGroup);
      clearGroup(trajectoriesGroup);
      clearGroup(labelsGroup);
      animatedChevronMaterials = [];
      trajectoryMeshesById = {};

      const m = layout.mirror;

      // 19 cônes orange
      layout.orangeCones.forEach((c) => {
        const mesh = createConeMesh(0xff5a14);
        mesh.position.copy(toWorld(c.s, c.x, 0));
        hardwareGroup.add(mesh);
      });

      // 5 cônes bleus
      layout.blueCones.forEach((c) => {
        const mesh = createConeMesh(0x0077eb);
        mesh.position.copy(toWorld(c.s, c.x, 0));
        hardwareGroup.add(mesh);
      });

      // 4 piquets réglementaires (1,20 m)
      layout.piquets.forEach((p) => {
        const mesh = createPiquetMesh();
        mesh.position.copy(toWorld(p.s, p.x, 0));
        hardwareGroup.add(mesh);
      });

      // Radars hors-piste
      layout.radars.forEach((r) => {
        radarsGroup.add(createRadarProp(r));
      });

      // Zones neutralisées et zones d'arrêt
      layout.zones.forEach((z) => {
        const lenS = z.sMax - z.sMin;
        const lenX = z.xMax - z.xMin;
        const midS = (z.sMin + z.sMax) / 2;
        const midX = (z.xMin + z.xMax) / 2;

        const fillMat = new THREE.MeshBasicMaterial({
          color: z.color,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
        const fill = new THREE.Mesh(new THREE.PlaneGeometry(lenX, lenS), fillMat);
        fill.rotation.x = -Math.PI / 2;
        fill.position.copy(toWorld(midS, midX, 0.011));
        zonesGroup.add(fill);

        // Contour net de la zone
        const edges = new THREE.EdgesGeometry(new THREE.PlaneGeometry(lenX, lenS));
        const border = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({ color: z.color, transparent: true, opacity: 0.85 })
        );
        border.rotation.x = -Math.PI / 2;
        border.position.copy(toWorld(midS, midX, 0.014));
        zonesGroup.add(border);
      });

      // Panneaux flottants compacts (au-dessus de la ligne de regard pour ne pas masquer les plots)
      const badgeDefs = [
        { s: 5.0, x: +2.4 * m, y: 1.85, text: 'Porte 1 • Départ Chrono', color: '#22c55e' },
        { s: 13.4, x: -2.4 * m, y: 1.85, text: 'Porte B • Fin Chrono / Passager', color: '#3b82f6' },
        { s: 7.25, x: +0.6 * m, y: 1.05, text: 'Arrêt final (4 plots bleus)', color: '#0ea5e9' },
        { s: 31.1, x: +2.25 * m, y: 1.55, text: "Mur d'évitement (1,50 m)", color: '#ef4444' },
        { s: 66.1, x: 0.0, y: 1.65, text: 'Point 4 • Arrêt & Demi-tour', color: '#38bdf8' },
        { s: 124.1, x: 0.0, y: 1.75, text: 'Demi-tour fond de piste (124,1 m)', color: '#f59e0b' },
      ];
      badgeDefs.forEach((b) => {
        const sp = createFloatingBadge(b.text, b.color, 1.95, 0.44);
        sp.position.copy(toWorld(b.s, b.x, b.y));
        labelsGroup.add(sp);
      });

      // Rubans de trajectoires 3D animés
      layout.trajectories.forEach((traj, idx) => {
        const yElev = 0.022 + idx * 0.004;
        const vectors = traj.points.map(([s, x]) => toWorld(s, x, yElev));
        const curve = new THREE.CatmullRomCurve3(vectors, false, 'centripetal', 0.45);
        const tex = createChevronTexture(traj.cssColor, !!traj.bidirectional);
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
          depthWrite: false,
        });

        const segs = Math.max(40, Math.round(curve.getLength() * 3.5));
        const ribbon = createRibbonMesh(curve, 0.34, segs, mat);
        ribbon.userData.trajId = traj.id;
        trajectoriesGroup.add(ribbon);

        trajectoryMeshesById[traj.id] = ribbon;
        animatedChevronMaterials.push({ tex, bidirectional: !!traj.bidirectional });
      });

      setSurfaceCondition(currentSurface);
    }

    /**
     * Filtre l'affichage des trajectoires ('none', 'all', ou un id spécifique).
     */
    function setTrajectoryFilter(filter) {
      trajectoriesGroup.visible = filter !== 'none';
      Object.entries(trajectoryMeshesById).forEach(([id, mesh]) => {
        mesh.visible = filter === 'all' || filter === id;
      });
    }

    let currentWeatherId = 'soleil';

    function refreshAsphaltMaterial() {
      const wet = currentSurface === 'humide';
      const isWinter = currentWeatherId === 'hiver';
      if (wet) {
        asphaltMat.map = wetAsphalt.map;
        asphaltMat.roughnessMap = wetAsphalt.roughnessMap;
        asphaltMat.roughness = isWinter ? 0.72 : 0.66;
        asphaltMat.metalness = 0.06;
      } else if (isWinter) {
        asphaltMat.map = winterAsphalt.map;
        asphaltMat.roughnessMap = winterAsphalt.roughnessMap;
        asphaltMat.roughness = 0.80;
        asphaltMat.metalness = 0.04;
      } else {
        asphaltMat.map = dryAsphalt.map;
        asphaltMat.roughnessMap = dryAsphalt.roughnessMap;
        asphaltMat.roughness = 0.90;
        asphaltMat.metalness = 0.03;
      }
      asphaltMat.needsUpdate = true;
    }

    /**
     * Bascule l'état de piste 'sec' (met en évidence C5) ou 'humide' (bitume mouillé + C4).
     */
    function setSurfaceCondition(condition) {
      currentSurface = condition;
      const wet = condition === 'humide';
      refreshAsphaltMaterial();

      if (highlightLineMats.C5 && highlightLineMats.C4) {
        highlightLineMats.C5.color.setHex(wet ? 0xdbe3ec : 0xfef08a);
        highlightLineMats.C4.color.setHex(wet ? 0x38bdf8 : 0xdbe3ec);
      }
    }

    /**
     * Applique un preset météo complet (ciel, brume, lumières, arbres saisonniers,
     * prairie/collines, précipitations, lampadaires de piste & abri examinateur).
     */
    function setWeather(weatherId) {
      const preset = weatherSystem.setWeather(weatherId);
      currentWeatherId = preset.id;
      const isWinter = preset.id === 'hiver';
      const isRain = preset.id === 'pluie';
      const isDusk = preset.id === 'crepuscule';
      const isOvercast = preset.id === 'couvert';

      // Forêt & végétation (feuillus nus/givrés + sapins enneigés en hiver)
      forest.setWeatherMode(preset.id);

      // Sol prairie & collines d'horizon
      grassMat.map = isWinter ? winterGrassTex : summerGrassTex;
      grassMat.color.setHex(
        isWinter ? 0xd0dce8 :
        isRain ? 0xb4c2be :
        isOvercast ? 0xcfd8d2 :
        isDusk ? 0xdcc0a8 :
        0xffffff
      );
      grassMat.roughness = isWinter ? 0.92 : isRain ? 0.86 : 0.95;
      grassMat.needsUpdate = true;

      horizonHills.mat.color.setHex(
        isWinter ? 0x293545 :
        isRain ? 0x2c3c36 :
        isOvercast ? 0x3e5244 :
        isDusk ? 0x3b3546 :
        0x3b5c3e
      );

      // Accotements & bordures béton (légèrement givrés en hiver)
      vergeMat.color.setHex(isWinter ? 0x9aa8b6 : isRain ? 0x5c5b58 : 0x7b7870);
      curbMat.color.setHex(isWinter ? 0xcbd5e0 : 0xb8bec7);

      // Neige sur le toit de l'abri examinateur
      roofSnow.visible = isWinter;

      // Éclairage de l'abri et des candélabres périmétriques en météo sombre / soir
      const lamp = preset.lampIntensity || 0;
      lampLensMat.emissiveIntensity = lamp * 2.2;
      lampLensMat.color.setHex(lamp > 0.1 ? 0xfff3d4 : 0xcbd5e1);
      lampHaloSprites.forEach((sp) => {
        sp.material.opacity = lamp * 0.72;
        sp.visible = lamp > 0.05;
      });
      lampPointLights.forEach((pl) => {
        pl.intensity = lamp * 0.96;
      });

      windowMat.emissiveIntensity = lamp * 1.35;
      windowMat.color.setHex(lamp > 0.1 ? 0xffd599 : 0x3b6e8c);
      shelterWarmLight.intensity = lamp * 1.0;

      // Peinture réglementaire légèrement tempérée en hiver/soir pour rester naturelle mais très lisible
      paintMat.color.setHex(isWinter ? 0xe0e8f2 : isDusk ? 0xf2ebe4 : 0xf8fafc);

      refreshAsphaltMaterial();
      return preset;
    }

    function setZonesVisible(v) {
      zonesGroup.visible = v;
      radarsGroup.visible = v;
    }

    function setMarkersVisible(v) {
      markersGroup.visible = v;
      labelsGroup.visible = v;
    }

    function setQuality(isEco) {
      const targetSize = isEco ? 1024 : 2048;
      if (sunLight.shadow.mapSize.width !== targetSize) {
        sunLight.shadow.mapSize.set(targetSize, targetSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
      weatherSystem.setQuality(isEco);
    }

    function update(dt, cameraPos) {
      for (let i = 0; i < animatedChevronMaterials.length; i++) {
        const item = animatedChevronMaterials[i];
        if (!item.bidirectional) {
          item.tex.offset.x -= dt * 0.95;
        }
      }
      forest.update(dt);
      weatherSystem.update(dt, cameraPos);
    }

    return {
      applyParcours,
      setTrajectoryFilter,
      setSurfaceCondition,
      setWeather,
      setQuality,
      getWeather: () => weatherSystem.getWeather(),
      getWeatherOrder: () => weatherSystem.order,
      setZonesVisible,
      setMarkersVisible,
      update,
      toWorld,
    };
  }

  return { createSceneManager, toWorld };
})();
