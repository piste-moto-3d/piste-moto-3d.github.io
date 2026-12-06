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
   * Génère une texture procédurale de bitume réaliste avec granulat minéral.
   */
  function createAsphaltTexture(wet = false) {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = wet ? '#282d35' : '#3d424b';
    ctx.fillRect(0, 0, size, size);

    // Subtil grain minéral multi-échelle
    const img = ctx.getImageData(0, 0, size, size);
    const data = img.data;
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < data.length; i += 4) {
      const n = (rand() - 0.5) * (wet ? 28 : 38);
      const speckle = rand() > 0.96 ? 26 : rand() < 0.04 ? -22 : 0;
      const baseR = wet ? 40 : 62;
      const baseG = wet ? 45 : 67;
      const baseB = wet ? 53 : 75;
      data[i] = Math.max(0, Math.min(255, baseR + n + speckle));
      data[i + 1] = Math.max(0, Math.min(255, baseG + n + speckle));
      data[i + 2] = Math.max(0, Math.min(255, baseB + n + speckle));
      data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);

    // Légères nuances longitudinales très douces (sans bandes marquées)
    for (let k = 0; k < 10; k++) {
      const rx = rand() * size;
      const rw = 24 + rand() * 54;
      const grad = ctx.createLinearGradient(rx, 0, rx + rw, 0);
      const alpha = wet ? 0.045 : 0.025;
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, wet ? `rgba(12,18,26,${alpha})` : `rgba(255,255,255,${alpha})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(rx, 0, rw, size);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    // Ratio exact 1:1 (tuiles carrées de 4 m × 4 m sur dalle 24 m × 156 m)
    tex.repeat.set(6, 39);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    return tex;
  }

  /**
   * Texture herbe naturelle pour le pourtour du terrain.
   */
  function createGrassTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#4f7a44';
    ctx.fillRect(0, 0, size, size);

    let seed = 4242;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 4500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const g = Math.floor(105 + rand() * 48);
      const r = Math.floor(62 + rand() * 32);
      const b = Math.floor(48 + rand() * 26);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 3);
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(55, 70);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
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
  function createSceneManager(scene) {
    // Ciel lumineux clair (ciel de centre d'examen français)
    scene.background = new THREE.Color(0xbad6f5);
    scene.fog = new THREE.FogExp2(0xc4dcf4, 0.0028);

    // Éclairage naturel solaire + hémisphérique
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x4b5563, 0.78);
    hemiLight.position.set(0, 60, -65);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.15);
    sunLight.position.set(42, 72, -35);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 220;
    sunLight.shadow.camera.left = -45;
    sunLight.shadow.camera.right = 45;
    sunLight.shadow.camera.top = 90;
    sunLight.shadow.camera.bottom = -90;
    sunLight.shadow.bias = -0.0004;
    sunLight.target.position.set(0, 0, -65);
    scene.add(sunLight);
    scene.add(sunLight.target);

    // Lumière de remplissage douce côté opposé
    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.25);
    fillLight.position.set(-40, 28, -95);
    scene.add(fillLight);

    // --- SOL : PRAIRIE + DALLE BITUME + BORDURES + CLÔTURE + DÉCOR ---
    const grassTex = createGrassTexture();
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      roughness: 0.95,
      metalness: 0.0,
    });
    const grassMesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 480), grassMat);
    grassMesh.rotation.x = -Math.PI / 2;
    grassMesh.position.set(0, -0.04, -65);
    grassMesh.receiveShadow = true;
    scene.add(grassMesh);

    const dryAsphaltTex = createAsphaltTexture(false);
    const wetAsphaltTex = createAsphaltTexture(true);

    const asphaltMat = new THREE.MeshStandardMaterial({
      map: dryAsphaltTex,
      roughness: 0.88,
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

    // Clôture métallique périmétrique (repères de vitesse et profondeur)
    const fenceGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.6 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.5 });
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
      [0.6, 1.2, 1.72].forEach((h) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 158), railMat);
        rail.position.set(fx, h, -65);
        fenceGroup.add(rail);
      });
    });
    scene.add(fenceGroup);

    // Abri examinateur / moto-école hors piste (côté gauche à s = 18 m)
    const shelter = new THREE.Group();
    const shelterWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
    const shelterRoofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 5.4), shelterWallMat);
    cabin.position.y = 1.3;
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    shelter.add(cabin);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.18, 6.2), shelterRoofMat);
    roof.position.y = 2.68;
    roof.castShadow = true;
    shelter.add(roof);
    const windowMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.4 });
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.0, 2.8), windowMat);
    win.position.set(1.61, 1.55, 0);
    shelter.add(win);
    shelter.position.copy(toWorld(18, -9.2, 0));
    scene.add(shelter);

    // Arbres stylisés en arrière-plan (pour richesse spatiale et perception de la vitesse)
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x3b6e38, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2f5a2d, roughness: 0.85 });
    const treeCoords = [
      [-18, 6], [-22, -18], [-19, -46], [-25, -72], [-20, -104], [-24, -132],
      [18, 4], [21, -24], [19, -56], [23, -84], [19, -112], [22, -138],
      [-8, -152], [0, -155], [9, -151], [-12, 22], [11, 24],
    ];
    treeCoords.forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      const h = 4.2 + (idx % 3) * 1.1;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, h * 0.45, 7), trunkMat);
      trunk.position.y = h * 0.225;
      trunk.castShadow = true;
      tree.add(trunk);
      const foliage = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.8 + (idx % 3) * 0.45, 1),
        idx % 2 === 0 ? leafMat1 : leafMat2
      );
      foliage.position.y = h * 0.68;
      foliage.scale.y = 1.25;
      foliage.castShadow = true;
      tree.add(foliage);
      tree.position.set(tx, 0, tz);
      scene.add(tree);
    });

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

    /**
     * Bascule l'état de piste 'sec' (met en évidence C5) ou 'humide' (bitume mouillé + C4).
     */
    function setSurfaceCondition(condition) {
      currentSurface = condition;
      const wet = condition === 'humide';
      asphaltMat.map = wet ? wetAsphaltTex : dryAsphaltTex;
      asphaltMat.roughness = wet ? 0.36 : 0.88;
      asphaltMat.metalness = wet ? 0.22 : 0.04;
      asphaltMat.needsUpdate = true;

      if (highlightLineMats.C5 && highlightLineMats.C4) {
        highlightLineMats.C5.color.setHex(wet ? 0xe2e8f0 : 0xfef08a);
        highlightLineMats.C4.color.setHex(wet ? 0x38bdf8 : 0xe2e8f0);
      }
    }

    function setZonesVisible(v) {
      zonesGroup.visible = v;
      radarsGroup.visible = v;
    }

    function setMarkersVisible(v) {
      markersGroup.visible = v;
      labelsGroup.visible = v;
    }

    function update(dt) {
      for (let i = 0; i < animatedChevronMaterials.length; i++) {
        const item = animatedChevronMaterials[i];
        if (!item.bidirectional) {
          item.tex.offset.x -= dt * 0.95;
        }
      }
    }

    return {
      applyParcours,
      setTrajectoryFilter,
      setSurfaceCondition,
      setZonesVisible,
      setMarkersVisible,
      update,
      toWorld,
    };
  }

  return { createSceneManager, toWorld };
})();
