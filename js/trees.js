/**
 * Forêt et végétation procédurales haute fidélité pour le Plateau Moto 3D.
 * 4 essences réalistes (Chêne/Feuillu, Bouleau, Épicéa, Pin sylvestre) + buissons :
 *  - Troncs organiques courbés avec empatement racinaire et branches 3D ramifiées
 *  - Textures d'écorce procédurales avec carte de relief (bumpMap)
 *  - Grappes de feuillage botaniques alpha-testées multi-plans à normales sphériques
 *  - Ombres découpées réalistes (customDepthMaterial alphaTest)
 *  - Balancement subtil au vent sur GPU (shader vertex hook synchronisé ombres + feuillage)
 *  - Transformation saisonnière instantanée pour la météo Hiver sombre (feuillus dénudés
 *    givrés à rameaux fins + conifères sombres poudrés de neige)
 */

window.PlateauTrees = (function () {
  function createRng(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  // =========================================================================
  // 1. TEXTURES PROCÉDURALES D'ÉCORCE (DIFFUSE + BUMP)
  // =========================================================================

  function createBarkTextures(kind) {
    const w = 256;
    const h = 512;
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = w;
    diffCanvas.height = h;
    const dCtx = diffCanvas.getContext('2d');

    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = w;
    bumpCanvas.height = h;
    const bCtx = bumpCanvas.getContext('2d');

    const rand = createRng(kind === 'birch' ? 771 : kind === 'conifer' ? 919 : 313);

    if (kind === 'birch') {
      // Bouleau : écorce papier blanc-argenté avec lenticelles noires horizontales
      dCtx.fillStyle = '#d9d5cc';
      dCtx.fillRect(0, 0, w, h);
      bCtx.fillStyle = '#a0a0a0';
      bCtx.fillRect(0, 0, w, h);

      // Bandes subtiles crème / gris perle
      for (let i = 0; i < 90; i++) {
        const y = rand() * h;
        const bh = 3 + rand() * 14;
        const shade = Math.floor(195 + rand() * 40);
        dCtx.fillStyle = `rgba(${shade}, ${shade - 4}, ${shade - 10}, 0.35)`;
        dCtx.fillRect(0, y, w, bh);
      }

      // Lenticelles sombres horizontales typiques du bouleau
      for (let i = 0; i < 160; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const lw = 10 + rand() * 38;
        const lh = 1.5 + rand() * 3.5;
        const dark = Math.floor(38 + rand() * 36);
        dCtx.fillStyle = `rgba(${dark}, ${dark - 4}, ${dark - 8}, ${0.55 + rand() * 0.4})`;
        dCtx.fillRect(x, y, lw, lh);
        if (x + lw > w) dCtx.fillRect(x - w, y, lw, lh);

        bCtx.fillStyle = 'rgba(40,40,40,0.65)';
        bCtx.fillRect(x, y, lw, lh);
      }

      // Quelques plaques fissurées sombres (nœuds d'anciennes branches)
      for (let i = 0; i < 14; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const rw = 12 + rand() * 24;
        const rh = 10 + rand() * 28;
        dCtx.fillStyle = 'rgba(44, 38, 34, 0.78)';
        dCtx.beginPath();
        dCtx.ellipse(x, y, rw * 0.5, rh * 0.5, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
        dCtx.fill();
        bCtx.fillStyle = 'rgba(25,25,25,0.85)';
        bCtx.beginPath();
        bCtx.ellipse(x, y, rw * 0.5, rh * 0.5, 0, 0, Math.PI * 2);
        bCtx.fill();
      }
    } else if (kind === 'conifer') {
      // Conifère : écorce écailleuse brun-rougeâtre / gris profond
      dCtx.fillStyle = '#4e382b';
      dCtx.fillRect(0, 0, w, h);
      bCtx.fillStyle = '#707070';
      bCtx.fillRect(0, 0, w, h);

      for (let i = 0; i < 320; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const pw = 8 + rand() * 20;
        const ph = 18 + rand() * 48;
        const r = Math.floor(66 + rand() * 46);
        const g = Math.floor(44 + rand() * 28);
        const b = Math.floor(33 + rand() * 22);
        dCtx.fillStyle = `rgb(${r},${g},${b})`;
        dCtx.fillRect(x, y, pw, ph);

        // Bord sombre de l'écaille
        dCtx.fillStyle = 'rgba(22,14,10,0.65)';
        dCtx.fillRect(x, y, 2, ph);
        dCtx.fillRect(x, y + ph - 2, pw, 2);

        const bv = Math.floor(110 + rand() * 110);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + 2, y + 2, pw - 3, ph - 4);
      }
    } else {
      // Chêne / Feuillu : écorce profondément crevassée gris-brun + touches de lichen
      dCtx.fillStyle = '#4b3f35';
      dCtx.fillRect(0, 0, w, h);
      bCtx.fillStyle = '#808080';
      bCtx.fillRect(0, 0, w, h);

      // Sillons verticaux sinueux
      for (let i = 0; i < 140; i++) {
        const x0 = rand() * w;
        const y0 = rand() * h;
        const segLen = 50 + rand() * 140;
        const ridge = rand() > 0.45;
        const width = 2.5 + rand() * 6.5;

        dCtx.strokeStyle = ridge
          ? `rgba(${86 + Math.floor(rand() * 28)}, ${74 + Math.floor(rand() * 22)}, ${62 + Math.floor(rand() * 18)}, 0.72)`
          : `rgba(${30 + Math.floor(rand() * 16)}, ${25 + Math.floor(rand() * 14)}, ${21 + Math.floor(rand() * 12)}, 0.85)`;
        dCtx.lineWidth = width;
        dCtx.beginPath();
        dCtx.moveTo(x0, y0);
        dCtx.bezierCurveTo(
          x0 + (rand() - 0.5) * 14,
          y0 + segLen * 0.33,
          x0 + (rand() - 0.5) * 14,
          y0 + segLen * 0.66,
          x0 + (rand() - 0.5) * 10,
          y0 + segLen
        );
        dCtx.stroke();

        bCtx.strokeStyle = ridge ? 'rgba(215,215,215,0.65)' : 'rgba(20,20,20,0.8)';
        bCtx.lineWidth = width;
        bCtx.beginPath();
        bCtx.moveTo(x0, y0);
        bCtx.lineTo(x0 + (rand() - 0.5) * 8, y0 + segLen);
        bCtx.stroke();
      }

      // Légères touches de mousse / lichen naturel
      for (let i = 0; i < 24; i++) {
        const x = rand() * w;
        const y = rand() * h;
        dCtx.fillStyle = `rgba(82, 98, 66, ${0.14 + rand() * 0.16})`;
        dCtx.beginPath();
        dCtx.ellipse(x, y, 5 + rand() * 12, 8 + rand() * 18, rand() * Math.PI, 0, Math.PI * 2);
        dCtx.fill();
      }
    }

    const map = new THREE.CanvasTexture(diffCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.anisotropy = 4;

    return { map, bumpMap };
  }

  // =========================================================================
  // 2. TEXTURES BOTANIQUES DE FEUILLAGE ALPHA-TESTÉES (ÉTÉ + HIVER)
  // =========================================================================

  function drawBroadleafSingle(ctx, x, y, len, wid, angle, fill, veinColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Feuille lobée organique (type chêne / hêtre)
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-wid * 0.55, -len * 0.2, -wid * 0.95, -len * 0.45, -wid * 0.62, -len * 0.62);
    ctx.bezierCurveTo(-wid * 0.9, -len * 0.78, -wid * 0.45, -len * 0.95, 0, -len);
    ctx.bezierCurveTo(wid * 0.45, -len * 0.95, wid * 0.9, -len * 0.78, wid * 0.62, -len * 0.62);
    ctx.bezierCurveTo(wid * 0.95, -len * 0.45, wid * 0.55, -len * 0.2, 0, 0);
    ctx.closePath();

    ctx.fillStyle = fill;
    ctx.fill();

    // Nervure centrale discrète
    ctx.strokeStyle = veinColor;
    ctx.lineWidth = Math.max(1, wid * 0.08);
    ctx.beginPath();
    ctx.moveTo(0, -len * 0.06);
    ctx.lineTo(0, -len * 0.88);
    ctx.stroke();

    ctx.restore();
  }

  function drawBirchLeafSingle(ctx, x, y, len, wid, angle, fill) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-wid, -len * 0.38, 0, -len);
    ctx.quadraticCurveTo(wid, -len * 0.38, 0, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }

  /**
   * Crée un sprite botanique de grappe de feuilles pour feuillus (été ou hiver dénudé/givré).
   */
  function createBroadleafTexture(variant) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const rand = createRng(
      variant === 'oak_summer' ? 101 :
      variant === 'oak_winter' ? 102 :
      variant === 'birch_summer' ? 201 :
      variant === 'birch_winter' ? 202 :
      variant === 'bush_summer' ? 301 : 302
    );

    const cx = size * 0.5;
    const cy = size * 0.52;

    const isWinter = variant.endsWith('winter');
    const isBirch = variant.startsWith('birch');
    const isBush = variant.startsWith('bush');

    // 1. Rameaux ligneux fins au cœur de la grappe (très visibles en hiver, subtils en été)
    const drawTwigBranch = (x, y, ang, len, thick, depth) => {
      const ex = x + Math.cos(ang) * len;
      const ey = y + Math.sin(ang) * len;
      ctx.strokeStyle = isWinter
        ? (depth === 0 ? '#322b26' : '#433c38')
        : '#3d3024';
      ctx.lineWidth = thick;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Fin liseré de givre sur le dessus des rameaux en hiver
      if (isWinter && depth <= 2) {
        ctx.strokeStyle = 'rgba(218, 232, 245, 0.52)';
        ctx.lineWidth = Math.max(1.0, thick * 0.42);
        ctx.beginPath();
        ctx.moveTo(x, y - thick * 0.35);
        ctx.lineTo(ex, ey - thick * 0.35);
        ctx.stroke();
      }

      if (depth < (isWinter ? 3 : 2)) {
        const subCount = isWinter ? 2 + (rand() > 0.5 ? 1 : 0) : 2;
        for (let k = 0; k < subCount; k++) {
          const frac = 0.45 + rand() * 0.5;
          const sx = x + (ex - x) * frac;
          const sy = y + (ey - y) * frac;
          const spread = (k % 2 === 0 ? 1 : -1) * (0.35 + rand() * 0.55);
          drawTwigBranch(sx, sy, ang + spread, len * (0.52 + rand() * 0.2), thick * 0.62, depth + 1);
        }
      }
    };

    const mainTwigs = isWinter ? (isBirch ? 7 : 6) : 5;
    for (let i = 0; i < mainTwigs; i++) {
      const ang = (i / mainTwigs) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      const len = isWinter ? (56 + rand() * 34) : (48 + rand() * 24);
      drawTwigBranch(cx, cy, ang, len, isWinter ? (isBirch ? 3.2 : 4.2) : 3.5, 0);
    }

    // 2. Feuilles botaniques
    if (isWinter) {
      if (isBirch) {
        // Bouleau en hiver : quasiment nu, fines brindilles pendantes et touches de givre
        for (let i = 0; i < 18; i++) {
          const a = rand() * Math.PI * 2;
          const dist = 28 + rand() * 76;
          const px = cx + Math.cos(a) * dist;
          const py = cy + Math.sin(a) * dist;
          ctx.fillStyle = 'rgba(210, 224, 238, 0.45)';
          ctx.beginPath();
          ctx.arc(px, py, 1.5 + rand() * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (isBush) {
        // Buisson hivernal : rameaux sombres + feuilles persistantes sombres givrées
        for (let i = 0; i < 28; i++) {
          const a = rand() * Math.PI * 2;
          const dist = 12 + rand() * 78;
          const lx = cx + Math.cos(a) * dist;
          const ly = cy + Math.sin(a) * dist;
          const lLen = 18 + rand() * 14;
          const lWid = 10 + rand() * 7;
          const frost = rand() > 0.65;
          const fill = frost
            ? `rgb(${155 + Math.floor(rand() * 35)}, ${168 + Math.floor(rand() * 32)}, ${175 + Math.floor(rand() * 30)})`
            : `rgb(${48 + Math.floor(rand() * 22)}, ${56 + Math.floor(rand() * 24)}, ${44 + Math.floor(rand() * 18)})`;
          drawBirchLeafSingle(ctx, lx, ly, lLen, lWid, a + Math.PI * 0.5 + (rand() - 0.5) * 0.8, fill);
        }
      } else {
        // Chêne en hiver : rameaux nus dominants + quelques rares feuilles sèches marcescentes rousses/brunes
        for (let i = 0; i < 10; i++) {
          const a = rand() * Math.PI * 2;
          const dist = 24 + rand() * 68;
          const lx = cx + Math.cos(a) * dist;
          const ly = cy + Math.sin(a) * dist;
          const r = Math.floor(96 + rand() * 42);
          const g = Math.floor(66 + rand() * 26);
          const b = Math.floor(42 + rand() * 18);
          drawBroadleafSingle(
            ctx,
            lx,
            ly,
            24 + rand() * 14,
            13 + rand() * 7,
            a + Math.PI * 0.5 + (rand() - 0.5) * 0.9,
            `rgb(${r},${g},${b})`,
            'rgba(48,32,20,0.6)'
          );
        }
      }
    } else {
      // Feuillage luxuriant été / printemps : couches internes sombres (AO) -> externes lumineuses
      const leafCount = isBirch ? 68 : isBush ? 58 : 48;
      for (let i = 0; i < leafCount; i++) {
        const layer = i / leafCount; // 0 = cœur sombre, 1 = couronne ensoleillée
        const a = rand() * Math.PI * 2;
        const maxR = isBirch ? 92 : 94;
        const dist = (0.12 + Math.pow(rand(), 0.72) * 0.88) * maxR * (0.55 + 0.45 * layer);
        const lx = cx + Math.cos(a) * dist;
        const ly = cy + Math.sin(a) * dist;
        const ang = a + Math.PI * 0.5 + (rand() - 0.5) * 1.1;

        if (isBirch) {
          const r = Math.floor(72 + layer * 44 + rand() * 22);
          const g = Math.floor(114 + layer * 52 + rand() * 26);
          const b = Math.floor(48 + layer * 24 + rand() * 16);
          drawBirchLeafSingle(ctx, lx, ly, 20 + rand() * 12, 10 + rand() * 6, ang, `rgb(${r},${g},${b})`);
        } else {
          const r = Math.floor(46 + layer * 38 + rand() * 20);
          const g = Math.floor(82 + layer * 56 + rand() * 24);
          const b = Math.floor(36 + layer * 22 + rand() * 14);
          const lLen = isBush ? 26 + rand() * 14 : 34 + rand() * 18;
          const lWid = isBush ? 15 + rand() * 8 : 19 + rand() * 10;
          drawBroadleafSingle(
            ctx,
            lx,
            ly,
            lLen,
            lWid,
            ang,
            `rgb(${r},${g},${b})`,
            `rgba(${Math.max(20, r - 18)}, ${Math.max(30, g - 22)}, ${Math.max(15, b - 12)}, 0.55)`
          );
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  /**
   * Crée un sprite botanique de rameaux d'aiguilles de conifère (été ou hiver poudré de neige).
   */
  function createConiferTexture(winter = false) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    const rand = createRng(winter ? 502 : 501);
    const cx = size * 0.5;
    const cy = size * 0.52;

    // 7 à 9 rameaux d'aiguilles rayonnants
    const shoots = 9;
    for (let s = 0; s < shoots; s++) {
      const baseAngle = (s / shoots) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const shootLen = 68 + rand() * 34;

      const ex = cx + Math.cos(baseAngle) * shootLen;
      const ey = cy + Math.sin(baseAngle) * shootLen;

      // Rameau central brun
      ctx.strokeStyle = '#4a3525';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Aiguilles serrées tout le long du rameau
      const needlePairs = 26;
      for (let n = 2; n < needlePairs; n++) {
        const t = n / needlePairs;
        const bx = cx + (ex - cx) * t;
        const by = cy + (ey - cy) * t;
        const nLen = (15 + (1 - t * 0.55) * 18) * (0.8 + rand() * 0.35);

        [-1, 1].forEach((side) => {
          const nAng = baseAngle + side * (0.55 + rand() * 0.45);
          const nx = bx + Math.cos(nAng) * nLen;
          const ny = by + Math.sin(nAng) * nLen;

          let r, g, b;
          if (winter) {
            // Vert sapin froid et sombre en hiver
            r = Math.floor(24 + t * 18 + rand() * 12);
            g = Math.floor(50 + t * 24 + rand() * 14);
            b = Math.floor(42 + t * 20 + rand() * 14);
          } else {
            r = Math.floor(26 + t * 26 + rand() * 14);
            g = Math.floor(64 + t * 44 + rand() * 20);
            b = Math.floor(32 + t * 18 + rand() * 12);
          }
          ctx.strokeStyle = `rgb(${r},${g},${b})`;
          ctx.lineWidth = 2.4 + rand() * 1.1;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(nx, ny);
          ctx.stroke();
        });
      }
    }

    // Touches de neige fraîche poudrée sur les branches de conifères en hiver
    if (winter) {
      for (let i = 0; i < 42; i++) {
        const a = rand() * Math.PI * 2;
        const dist = 10 + rand() * 76;
        const sx = cx + Math.cos(a) * dist;
        const sy = cy + Math.sin(a) * dist - 6;
        // Neige concentrée sur la moitié supérieure des rameaux
        const snowProb = sy < cy + 28 ? 0.85 : 0.25;
        if (rand() > snowProb) continue;
        const rx = 5 + rand() * 12;
        const ry = 3.5 + rand() * 7;
        const shade = Math.floor(220 + rand() * 30);
        ctx.fillStyle = `rgba(${shade - 6}, ${shade}, ${Math.min(255, shade + 10)}, ${0.72 + rand() * 0.24})`;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, (rand() - 0.5) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  // =========================================================================
  // 3. GÉOMÉTRIE DE GRAPPE DE FEUILLAGE MULTI-PLANS À NORMALES SPHÉRIQUES
  // =========================================================================

  /**
   * Construit une grappe de feuillage 3D (3 plans croisés inclinés) dont les normales
   * pointent radialement vers l'extérieur/haut pour un ombrage volumétrique sans arêtes dures.
   */
  function createFoliageClusterGeometry(style = 'round') {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const addQuad = (rotX, rotY, rotZ, scaleX, scaleY, offsetY = 0) => {
      const baseIdx = positions.length / 3;
      const mat = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ'));
      mat.compose(new THREE.Vector3(0, offsetY, 0), q, new THREE.Vector3(scaleX, scaleY, 1));

      const corners = [
        [-0.5, -0.5, 0, 0, 0],
        [+0.5, -0.5, 0, 1, 0],
        [+0.5, +0.5, 0, 1, 1],
        [-0.5, +0.5, 0, 0, 1],
      ];

      const v = new THREE.Vector3();
      const n = new THREE.Vector3();
      corners.forEach(([x, y, z, u, tv]) => {
        v.set(x, y, z).applyMatrix4(mat);
        positions.push(v.x, v.y, v.z);
        // Normale sphérique poussée légèrement vers le ciel pour une lumière naturelle douce
        n.set(v.x, v.y + 0.42, v.z).normalize();
        normals.push(n.x, n.y, n.z);
        uvs.push(u, tv);
      });

      indices.push(baseIdx, baseIdx + 1, baseIdx + 2, baseIdx, baseIdx + 2, baseIdx + 3);
    };

    if (style === 'conifer') {
      // Rameau de conifère volumétrique (jupe retombante + 2 plans croisés verticaux)
      // évitant l'aspect « disque plat » vu de côté
      addQuad(-Math.PI * 0.34, 0.0, 0.0, 1.18, 1.12, 0.06);
      addQuad(0.18, 0.48, 0.14, 1.06, 0.98, -0.06);
      addQuad(-0.18, -1.04, -0.14, 1.06, 0.98, -0.06);
      addQuad(0.08, 1.58, 0.08, 0.94, 0.90, 0.0);
    } else {
      // Grappe feuillue volumétrique 3 plans croisés à angles variés
      addQuad(0.14, 0.0, 0.06, 1.06, 1.04, 0);
      addQuad(-0.16, Math.PI / 3, -0.08, 1.04, 1.0, 0.02);
      addQuad(0.52, (2 * Math.PI) / 3, 0.1, 1.02, 0.96, 0.06);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  }

  // =========================================================================
  // 4. CONSTRUCTEUR DE GÉOMÉTRIE BOIS FUSIONNÉE (TRONCS + RACINES + BRANCHES)
  // =========================================================================

  function createWoodAccumulator() {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    const upRef = new THREE.Vector3(0, 1, 0);
    const altRef = new THREE.Vector3(1, 0, 0);
    const tangent = new THREE.Vector3();
    const sideA = new THREE.Vector3();
    const sideB = new THREE.Vector3();
    const center = new THREE.Vector3();
    const p = new THREE.Vector3();
    const n = new THREE.Vector3();

    function addLimb(opts) {
      const {
        start,
        dir,
        length,
        rStart,
        rEnd,
        bend,
        radialSegs = 6,
        rings = 4,
        rootFlare = false,
        flarePhase = 0,
        vTile = 0.65,
      } = opts;

      const baseVertex = positions.length / 3;
      const dNorm = dir.clone().normalize();

      for (let r = 0; r <= rings; r++) {
        const t = r / rings;
        // Position courbe quadratique
        center.copy(start).addScaledVector(dNorm, length * t);
        if (bend) center.addScaledVector(bend, t * t);

        // Tangente locale
        tangent.copy(dNorm).multiplyScalar(length);
        if (bend) tangent.addScaledVector(bend, 2 * t);
        tangent.normalize();

        const ref = Math.abs(tangent.dot(upRef)) > 0.94 ? altRef : upRef;
        sideA.crossVectors(tangent, ref).normalize();
        sideB.crossVectors(tangent, sideA).normalize();

        let radius = rStart + (rEnd - rStart) * t;
        const flareFactor = rootFlare && t < 0.28 ? Math.pow(1 - t / 0.28, 2) : 0;

        for (let s = 0; s <= radialSegs; s++) {
          const uFrac = s / radialSegs;
          const angle = uFrac * Math.PI * 2;
          const cosA = Math.cos(angle);
          const sinA = Math.sin(angle);

          let localR = radius;
          if (flareFactor > 0) {
            localR *= 1 + flareFactor * (0.42 + 0.18 * Math.cos(angle * 4 + flarePhase));
          }

          n.set(0, 0, 0).addScaledVector(sideA, cosA).addScaledVector(sideB, sinA).normalize();
          p.copy(center).addScaledVector(n, localR);

          positions.push(p.x, p.y, p.z);
          normals.push(n.x, n.y, n.z);
          uvs.push(uFrac * Math.max(1, Math.round(rStart * 5)), t * length * vTile);
        }
      }

      const stride = radialSegs + 1;
      for (let r = 0; r < rings; r++) {
        for (let s = 0; s < radialSegs; s++) {
          const a = baseVertex + r * stride + s;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }

      // Retourne le point d'extrémité et la direction finale pour chaîner les branches
      const endPos = start.clone().addScaledVector(dNorm, length);
      if (bend) endPos.add(bend);
      const endDir = dNorm.clone().multiplyScalar(length);
      if (bend) endDir.addScaledVector(bend, 2);
      endDir.normalize();
      return { endPos, endDir };
    }

    function buildGeometry() {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
      geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geom.setIndex(indices);
      return geom;
    }

    return { addLimb, buildGeometry };
  }

  // =========================================================================
  // 5. GÉNÉRATEURS DES 4 ESSENCES D'ARBRES + BUISSONS
  // =========================================================================

  function buildOakTree(wood, leafInstances, pos, scale, rand) {
    const trunkH = (3.4 + rand() * 1.4) * scale;
    const rBase = (0.34 + rand() * 0.1) * scale;
    const rTop = rBase * 0.56;
    const lean = new THREE.Vector3((rand() - 0.5) * 0.55 * scale, 0, (rand() - 0.5) * 0.55 * scale);

    const trunk = wood.addLimb({
      start: new THREE.Vector3(pos.x, -0.06, pos.z),
      dir: new THREE.Vector3(0, 1, 0),
      length: trunkH,
      rStart: rBase,
      rEnd: rTop,
      bend: lean,
      radialSegs: 8,
      rings: 6,
      rootFlare: true,
      flarePhase: rand() * Math.PI * 2,
    });

    // Continuité haute du tronc au cœur du houppier
    const leaderH = (2.2 + rand() * 1.1) * scale;
    const leader = wood.addLimb({
      start: trunk.endPos.clone().add(new THREE.Vector3(0, -0.15, 0)),
      dir: trunk.endDir.clone().add(new THREE.Vector3((rand() - 0.5) * 0.25, 0.2, (rand() - 0.5) * 0.25)),
      length: leaderH,
      rStart: rTop * 0.72,
      rEnd: rTop * 0.22,
      bend: new THREE.Vector3((rand() - 0.5) * 0.4, 0.1, (rand() - 0.5) * 0.4),
      radialSegs: 6,
      rings: 4,
    });

    const crownMinY = trunkH * 0.85;
    const crownMaxY = trunkH + leaderH + 2.4 * scale;

    const pushCluster = (pt, cScale) => {
      const hNorm = Math.max(0, Math.min(1, (pt.y - crownMinY) / Math.max(1, crownMaxY - crownMinY)));
      leafInstances.push({
        pos: pt.clone(),
        scale: cScale,
        rotY: rand() * Math.PI * 2,
        rotX: (rand() - 0.5) * 0.55,
        rotZ: (rand() - 0.5) * 0.55,
        hNorm,
        hueJitter: (rand() - 0.5) * 0.08,
      });
    };

    // 5 à 7 grosses branches charpentières + sous-branches
    const boughCount = 5 + Math.floor(rand() * 3);
    const startAngle = rand() * Math.PI * 2;
    for (let i = 0; i < boughCount; i++) {
      const az = startAngle + i * 2.39996 + (rand() - 0.5) * 0.35;
      const heightFrac = 0.68 + (i / boughCount) * 0.34;
      const attach = new THREE.Vector3(
        pos.x + lean.x * heightFrac * heightFrac,
        trunkH * heightFrac + (i > 3 ? leaderH * 0.45 : 0),
        pos.z + lean.z * heightFrac * heightFrac
      );

      const elev = 0.48 + rand() * 0.40;
      const bDir = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev));
      const bLen = (2.15 + rand() * 1.25) * scale;
      const bRad = rTop * (0.45 + rand() * 0.16);
      const bEnd = wood.addLimb({
        start: attach,
        dir: bDir,
        length: bLen,
        rStart: bRad,
        rEnd: bRad * 0.32,
        bend: new THREE.Vector3(Math.cos(az) * 0.22, 0.30 + rand() * 0.22, Math.sin(az) * 0.22),
        radialSegs: 5,
        rings: 3,
      });

      // Feuillage de cœur de houppier le long de la charpentière pour une masse cohérente
      pushCluster(attach.clone().lerp(bEnd.endPos, 0.58), (2.05 + rand() * 0.65) * scale);

      // 2 à 3 branches secondaires par charpentière
      const subCount = 2 + (rand() > 0.45 ? 1 : 0);
      for (let j = 0; j < subCount; j++) {
        const subAz = az + (j === 0 ? -0.62 : j === 1 ? 0.62 : 0.05) + (rand() - 0.5) * 0.28;
        const subElev = 0.30 + rand() * 0.50;
        const subDir = new THREE.Vector3(
          Math.cos(subAz) * Math.cos(subElev),
          Math.sin(subElev),
          Math.sin(subAz) * Math.cos(subElev)
        );
        const subStart = attach.clone().lerp(bEnd.endPos, 0.48 + rand() * 0.42);
        const subLen = (1.15 + rand() * 0.8) * scale;
        const subRes = wood.addLimb({
          start: subStart,
          dir: subDir,
          length: subLen,
          rStart: bRad * 0.38,
          rEnd: bRad * 0.12,
          bend: new THREE.Vector3(0, 0.16, 0),
          radialSegs: 4,
          rings: 2,
        });

        // Grappes de feuillage autour de l'extrémité et du milieu des rameaux
        pushCluster(subRes.endPos, (2.05 + rand() * 0.72) * scale);
        pushCluster(
          subStart.clone().lerp(subRes.endPos, 0.6).add(new THREE.Vector3((rand() - 0.5) * 0.6 * scale, 0.32 * scale, (rand() - 0.5) * 0.6 * scale)),
          (1.85 + rand() * 0.65) * scale
        );
      }

      pushCluster(bEnd.endPos, (2.25 + rand() * 0.72) * scale);
    }

    // Couronne sommitale dense
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + rand() * 0.5;
      const rad = (0.45 + rand() * 1.15) * scale;
      pushCluster(
        leader.endPos.clone().add(new THREE.Vector3(Math.cos(a) * rad, (0.1 + rand() * 0.85) * scale, Math.sin(a) * rad)),
        (2.15 + rand() * 0.65) * scale
      );
    }
    pushCluster(leader.endPos.clone().add(new THREE.Vector3(0, 0.9 * scale, 0)), (2.3 + rand() * 0.5) * scale);
  }

  function buildBirchTree(wood, leafInstances, pos, scale, rand) {
    // Parfois double tronc gracieux
    const stems = rand() > 0.62 ? 2 : 1;

    for (let st = 0; st < stems; st++) {
      const stemScale = st === 0 ? scale : scale * (0.76 + rand() * 0.14);
      const totalH = (7.2 + rand() * 2.2) * stemScale;
      const rBase = (0.16 + rand() * 0.05) * stemScale;
      const angleLean = rand() * Math.PI * 2;
      const leanMag = (stems === 2 ? 0.85 : 0.45) * stemScale;
      const lean = new THREE.Vector3(Math.cos(angleLean) * leanMag, 0, Math.sin(angleLean) * leanMag);
      const stemBase = new THREE.Vector3(
        pos.x + (st === 1 ? Math.cos(angleLean) * 0.22 : 0),
        -0.05,
        pos.z + (st === 1 ? Math.sin(angleLean) * 0.22 : 0)
      );

      wood.addLimb({
        start: stemBase,
        dir: new THREE.Vector3(0, 1, 0),
        length: totalH * 0.86,
        rStart: rBase,
        rEnd: rBase * 0.22,
        bend: lean,
        radialSegs: 7,
        rings: 7,
        rootFlare: true,
        flarePhase: rand() * 6,
        vTile: 0.9,
      });

      const branchCount = 8 + Math.floor(rand() * 4);
      for (let i = 0; i < branchCount; i++) {
        const frac = 0.34 + (i / branchCount) * 0.56;
        const az = i * 2.39996 + rand() * 0.45;
        const attach = new THREE.Vector3(
          stemBase.x + lean.x * frac * frac,
          totalH * 0.86 * frac,
          stemBase.z + lean.z * frac * frac
        );
        const taper = 1.0 - (frac - 0.34) * 0.72;
        const bLen = (1.6 + rand() * 1.1) * stemScale * taper;
        const bDir = new THREE.Vector3(Math.cos(az) * 0.72, 0.68, Math.sin(az) * 0.72);
        const bRes = wood.addLimb({
          start: attach,
          dir: bDir,
          length: bLen,
          rStart: rBase * 0.28 * taper,
          rEnd: rBase * 0.08,
          // Légère retombée gracieuse typique du bouleau
          bend: new THREE.Vector3(Math.cos(az) * 0.22, -0.35 * taper, Math.sin(az) * 0.22),
          radialSegs: 4,
          rings: 3,
        });

        const hNorm = Math.max(0, Math.min(1, (frac - 0.3) / 0.7));
        leafInstances.push({
          pos: bRes.endPos.clone(),
          scale: (1.55 + rand() * 0.65) * stemScale * (0.75 + 0.35 * taper),
          rotY: rand() * Math.PI * 2,
          rotX: (rand() - 0.5) * 0.4,
          rotZ: (rand() - 0.5) * 0.4,
          hNorm,
          hueJitter: (rand() - 0.5) * 0.08,
        });
        leafInstances.push({
          pos: attach.clone().lerp(bRes.endPos, 0.58),
          scale: (1.35 + rand() * 0.5) * stemScale * (0.75 + 0.35 * taper),
          rotY: rand() * Math.PI * 2,
          rotX: (rand() - 0.5) * 0.4,
          rotZ: (rand() - 0.5) * 0.4,
          hNorm: hNorm * 0.9,
          hueJitter: (rand() - 0.5) * 0.08,
        });
      }

      // Sommet fin et aérien
      const topPt = new THREE.Vector3(stemBase.x + lean.x, totalH * 0.88, stemBase.z + lean.z);
      leafInstances.push({
        pos: topPt.clone().add(new THREE.Vector3(0, 0.35 * stemScale, 0)),
        scale: (1.5 + rand() * 0.4) * stemScale,
        rotY: rand() * Math.PI * 2,
        rotX: 0,
        rotZ: 0,
        hNorm: 1.0,
        hueJitter: 0.02,
      });
    }
  }

  function buildSpruceTree(wood, leafInstances, pos, scale, rand) {
    const totalH = (9.5 + rand() * 3.8) * scale;
    const rBase = (0.26 + rand() * 0.07) * scale;
    const lean = new THREE.Vector3((rand() - 0.5) * 0.25 * scale, 0, (rand() - 0.5) * 0.25 * scale);

    wood.addLimb({
      start: new THREE.Vector3(pos.x, -0.06, pos.z),
      dir: new THREE.Vector3(0, 1, 0),
      length: totalH * 0.94,
      rStart: rBase,
      rEnd: 0.035 * scale,
      bend: lean,
      radialSegs: 7,
      rings: 6,
      rootFlare: true,
      flarePhase: rand() * 6,
    });

    // Étages (verticilles) serrés et irréguliers de branches retombantes d'épicéa
    const whorls = 14 + Math.floor(rand() * 3);
    for (let w = 0; w < whorls; w++) {
      const t = w / (whorls - 1); // 0 = bas large, 1 = cime pointue
      const yBase = totalH * (0.14 + t * 0.79);
      // Profil conique naturel légèrement bombé au tiers inférieur
      const profile = Math.pow(1 - t * 0.92, 0.85);
      const radiusCone = (2.45 * profile + 0.28) * scale;
      const bCount = t > 0.82 ? 4 : t > 0.45 ? 5 : 6;
      const offsetAng = w * 1.15 + rand() * 0.45;

      for (let i = 0; i < bCount; i++) {
        const az = offsetAng + (i / bCount) * Math.PI * 2 + (rand() - 0.5) * 0.34;
        const yJitter = (rand() - 0.5) * 0.42 * scale;
        const y = Math.max(totalH * 0.12, Math.min(totalH * 0.95, yBase + yJitter));
        const yf = y / totalH;
        const attach = new THREE.Vector3(
          pos.x + lean.x * yf * yf,
          y,
          pos.z + lean.z * yf * yf
        );
        const droop = -0.28 + t * 0.48 + (rand() - 0.5) * 0.12;
        const bDir = new THREE.Vector3(Math.cos(az), droop, Math.sin(az)).normalize();
        const bLen = radiusCone * (0.78 + rand() * 0.34);

        const bRes = wood.addLimb({
          start: attach,
          dir: bDir,
          length: bLen * 0.78,
          rStart: rBase * 0.26 * (1 - t * 0.65),
          rEnd: 0.022,
          bend: new THREE.Vector3(0, -0.22 * (1 - t), 0),
          radialSegs: 4,
          rings: 2,
        });

        const frondScale = (1.72 * profile + 0.58) * scale * (0.86 + rand() * 0.28);
        leafInstances.push({
          pos: bRes.endPos.clone().add(new THREE.Vector3(0, -0.04 * scale, 0)),
          scale: frondScale,
          rotY: -az + (rand() - 0.5) * 0.5,
          rotX: 0.20 * (1 - t) + (rand() - 0.5) * 0.14,
          rotZ: (rand() - 0.5) * 0.28,
          hNorm: t,
          hueJitter: (rand() - 0.5) * 0.06,
        });

        // Garniture interne près du tronc pour supprimer tout vide entre les étages
        if (i % 2 === 0 && t < 0.85) {
          leafInstances.push({
            pos: attach.clone().lerp(bRes.endPos, 0.44).add(new THREE.Vector3(0, 0.08 * scale, 0)),
            scale: frondScale * 0.92,
            rotY: -az + 0.65,
            rotX: 0.12,
            rotZ: (rand() - 0.5) * 0.2,
            hNorm: t * 0.82,
            hueJitter: -0.03,
          });
        }
      }
    }

    // Flèche terminale conique dense
    const spireY = totalH * 0.93;
    leafInstances.push({
      pos: new THREE.Vector3(pos.x + lean.x, spireY, pos.z + lean.z),
      scale: 1.05 * scale,
      rotY: rand() * Math.PI * 2,
      rotX: 0,
      rotZ: 0,
      hNorm: 1.0,
      hueJitter: 0.03,
    });
    leafInstances.push({
      pos: new THREE.Vector3(pos.x + lean.x, spireY + 0.52 * scale, pos.z + lean.z),
      scale: 0.68 * scale,
      rotY: rand() * Math.PI * 2,
      rotX: 0,
      rotZ: 0,
      hNorm: 1.0,
      hueJitter: 0.04,
    });
  }

  function buildScotsPineTree(wood, leafInstances, pos, scale, rand) {
    // Pin sylvestre : grand fût dégagé brun-rougeâtre + couronne haute asymétrique en coussins
    const trunkH = (6.4 + rand() * 2.4) * scale;
    const rBase = (0.28 + rand() * 0.06) * scale;
    const lean = new THREE.Vector3((rand() - 0.5) * 0.95 * scale, 0, (rand() - 0.5) * 0.95 * scale);

    const trunk = wood.addLimb({
      start: new THREE.Vector3(pos.x, -0.06, pos.z),
      dir: new THREE.Vector3(0, 1, 0),
      length: trunkH,
      rStart: rBase,
      rEnd: rBase * 0.42,
      bend: lean,
      radialSegs: 7,
      rings: 6,
      rootFlare: true,
      flarePhase: rand() * 6,
    });

    // 2 petits chicots secs sur la partie nue du tronc
    for (let s = 0; s < 2; s++) {
      const f = 0.42 + s * 0.16;
      const az = rand() * Math.PI * 2;
      wood.addLimb({
        start: new THREE.Vector3(pos.x + lean.x * f * f, trunkH * f, pos.z + lean.z * f * f),
        dir: new THREE.Vector3(Math.cos(az), -0.15, Math.sin(az)),
        length: (0.45 + rand() * 0.35) * scale,
        rStart: rBase * 0.16,
        rEnd: 0.02,
        radialSegs: 4,
        rings: 1,
      });
    }

    // 5 à 6 branches hautes tortueuses en parasol
    const boughs = 5 + Math.floor(rand() * 2);
    for (let i = 0; i < boughs; i++) {
      const f = 0.72 + (i / boughs) * 0.28;
      const az = i * 2.39996 + rand() * 0.5;
      const attach = new THREE.Vector3(pos.x + lean.x * f * f, trunkH * f, pos.z + lean.z * f * f);
      const bLen = (2.1 + rand() * 1.4) * scale;
      const bDir = new THREE.Vector3(Math.cos(az) * 0.85, 0.32 + rand() * 0.32, Math.sin(az) * 0.85).normalize();

      const bRes = wood.addLimb({
        start: attach,
        dir: bDir,
        length: bLen,
        rStart: rBase * 0.36,
        rEnd: rBase * 0.12,
        bend: new THREE.Vector3(Math.cos(az) * 0.35, 0.25, Math.sin(az) * 0.35),
        radialSegs: 5,
        rings: 3,
      });

      // Coussins d'aiguilles étalés et cohérents au sommet des branches
      leafInstances.push({
        pos: attach.clone().lerp(bRes.endPos, 0.65).add(new THREE.Vector3(0, 0.18 * scale, 0)),
        scale: (1.75 + rand() * 0.5) * scale,
        rotY: rand() * Math.PI * 2,
        rotX: 0,
        rotZ: 0,
        hNorm: 0.62 + (i / boughs) * 0.32,
        hueJitter: -0.02,
      });
      for (let c = 0; c < 3; c++) {
        const offA = (c / 3) * Math.PI * 2 + rand();
        const offR = (0.32 + rand() * 0.68) * scale;
        leafInstances.push({
          pos: bRes.endPos.clone().add(new THREE.Vector3(Math.cos(offA) * offR, (0.14 + rand() * 0.42) * scale, Math.sin(offA) * offR)),
          scale: (1.75 + rand() * 0.55) * scale,
          rotY: rand() * Math.PI * 2,
          rotX: (rand() - 0.5) * 0.22,
          rotZ: (rand() - 0.5) * 0.22,
          hNorm: 0.68 + (i / boughs) * 0.32,
          hueJitter: (rand() - 0.5) * 0.07,
        });
      }
    }

    // Calotte supérieure du pin
    leafInstances.push({
      pos: trunk.endPos.clone().add(new THREE.Vector3(0, 0.85 * scale, 0)),
      scale: 2.15 * scale,
      rotY: rand() * Math.PI * 2,
      rotX: 0,
      rotZ: 0,
      hNorm: 1.0,
      hueJitter: 0.03,
    });
  }

  function buildBush(bushInstances, pos, scale, rand) {
    const clusters = 4 + Math.floor(rand() * 3);
    for (let i = 0; i < clusters; i++) {
      const a = (i / clusters) * Math.PI * 2 + rand() * 0.6;
      const r = (i === 0 ? 0.1 : 0.45 + rand() * 0.55) * scale;
      const h = (0.45 + rand() * 0.55) * scale;
      bushInstances.push({
        pos: new THREE.Vector3(pos.x + Math.cos(a) * r, h, pos.z + Math.sin(a) * r),
        scale: (0.95 + rand() * 0.55) * scale,
        rotY: rand() * Math.PI * 2,
        rotX: (rand() - 0.5) * 0.45,
        rotZ: (rand() - 0.5) * 0.45,
        hNorm: Math.min(1, h / (1.1 * scale)),
        hueJitter: (rand() - 0.5) * 0.08,
      });
    }
  }

  // =========================================================================
  // 6. SHADER VENT SUBTIL SUR GPU (FEUILLAGE + OMBRES SYNCHRONISÉES)
  // =========================================================================

  function attachWindShader(material, windUniforms) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniforms.uWindTime;
      shader.uniforms.uWindStrength = windUniforms.uWindStrength;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;
        uniform float uWindStrength;`
      );

      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `vec4 mvPosition = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          mvPosition = instanceMatrix * mvPosition;
        #endif
        float windMask = clamp((mvPosition.y - 0.6) * 0.13, 0.0, 1.35);
        float windPhase = mvPosition.x * 0.34 + mvPosition.z * 0.27 + mvPosition.y * 0.22;
        float swayX = sin(uWindTime * 1.45 + windPhase) * 0.68 + sin(uWindTime * 3.2 + windPhase * 1.85 + transformed.x * 2.2) * 0.32;
        float swayZ = cos(uWindTime * 1.18 + windPhase * 0.88) * 0.58;
        mvPosition.x += swayX * uWindStrength * windMask;
        mvPosition.z += swayZ * uWindStrength * windMask;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`
      );
    };
  }

  // =========================================================================
  // 7. IMPLANTATION PAYSAGÈRE DU BOISEMENT AUTOUR DU PLATEAU
  // =========================================================================

  function generateTreeLayout() {
    const rand = createRng(20200218);
    const trees = [];

    // Helper pour vérifier qu'on reste bien à l'extérieur de la clôture (±13.8 m)
    // et du couloir dégagé de la caméra aérienne (s = -14, x = 0, y = 34)
    const isClear = (x, z, minDist = 4.6) => {
      if (Math.abs(x) < 16.5 && z > -148 && z < 19) return false;
      if (Math.abs(x) < 9.5 && z >= 12 && z <= 32) return false; // vue aérienne dégagée
      for (let i = 0; i < trees.length; i++) {
        const dx = trees[i].x - x;
        const dz = trees[i].z - z;
        if (dx * dx + dz * dz < minDist * minDist) return false;
      }
      return true;
    };

    const speciesPool = ['oak', 'spruce', 'birch', 'pine', 'oak', 'spruce'];

    // 1. Premier rang d'arbres « héros » encadrant la piste (gauche, droite, fond)
    const heroSpecs = [
      // Côté gauche (ouest)
      { x: -19.2, z: 8, species: 'oak', s: 1.05 },
      { x: -21.5, z: -8, species: 'birch', s: 1.0 },
      { x: -20.5, z: -26, species: 'spruce', s: 1.08 },
      { x: -23.0, z: -44, species: 'oak', s: 1.15 },
      { x: -19.8, z: -62, species: 'pine', s: 1.05 },
      { x: -22.2, z: -79, species: 'birch', s: 1.04 },
      { x: -20.4, z: -98, species: 'spruce', s: 1.12 },
      { x: -23.5, z: -116, species: 'oak', s: 1.1 },
      { x: -20.2, z: -134, species: 'spruce', s: 1.06 },

      // Côté droit (est)
      { x: 18.8, z: 6, species: 'birch', s: 0.98 },
      { x: 21.2, z: -14, species: 'oak', s: 1.12 },
      { x: 19.6, z: -34, species: 'spruce', s: 1.04 },
      { x: 22.8, z: -53, species: 'pine', s: 1.08 },
      { x: 19.4, z: -71, species: 'oak', s: 1.06 },
      { x: 21.8, z: -89, species: 'spruce', s: 1.14 },
      { x: 19.6, z: -108, species: 'birch', s: 1.02 },
      { x: 22.4, z: -126, species: 'oak', s: 1.14 },
      { x: 19.8, z: -142, species: 'pine', s: 1.02 },

      // Rideau boisé en fond de piste (au-delà de s = 130 m -> z < -149)
      { x: -15.5, z: -152, species: 'spruce', s: 1.12 },
      { x: -7.2, z: -154, species: 'oak', s: 1.15 },
      { x: 1.5, z: -156, species: 'spruce', s: 1.18 },
      { x: 9.8, z: -153, species: 'birch', s: 1.05 },
      { x: 17.5, z: -154, species: 'pine', s: 1.1 },

      // Arrière départ (encadrant sans gêner la vue aérienne)
      { x: -14.8, z: 24, species: 'spruce', s: 1.02 },
      { x: 14.5, z: 25, species: 'oak', s: 1.04 },
    ];

    heroSpecs.forEach((h) => {
      trees.push({ x: h.x, z: h.z, species: h.species, scale: h.s });
    });

    // 2. Second rang forestier (profondeur de lisière boisée tout autour)
    const addBand = (count, xMin, xMax, zMin, zMax, scaleMin, scaleMax, minDist) => {
      let placed = 0;
      let tries = 0;
      while (placed < count && tries < count * 18) {
        tries++;
        const x = xMin + rand() * (xMax - xMin);
        const z = zMin + rand() * (zMax - zMin);
        if (!isClear(x, z, minDist)) continue;
        const species = speciesPool[Math.floor(rand() * speciesPool.length)];
        const scale = scaleMin + rand() * (scaleMax - scaleMin);
        trees.push({ x, z, species, scale });
        placed++;
      }
    };

    // Lisière gauche profonde
    addBand(16, -54, -25, -162, 28, 0.92, 1.32, 7.2);
    // Lisière droite profonde
    addBand(16, 25, 54, -162, 28, 0.92, 1.32, 7.2);
    // Forêt fond de piste
    addBand(14, -46, 46, -186, -158, 0.96, 1.38, 6.8);
    // Bois arrière-départ (hors axe caméra aérienne)
    addBand(5, -42, -16, 22, 48, 0.9, 1.2, 7.0);
    addBand(5, 16, 42, 22, 48, 0.9, 1.2, 7.0);

    // 3. Buissons et haies basses au pied de la clôture et des arbres
    const bushes = [];
    for (let z = 12; z >= -146; z -= 9.5) {
      if (rand() > 0.28) {
        bushes.push({ x: -16.2 - rand() * 3.5, z: z + (rand() - 0.5) * 4, scale: 0.78 + rand() * 0.55 });
      }
      if (rand() > 0.28) {
        bushes.push({ x: 16.2 + rand() * 3.5, z: z + (rand() - 0.5) * 4, scale: 0.78 + rand() * 0.55 });
      }
    }
    for (let x = -18; x <= 18; x += 6.5) {
      bushes.push({ x: x + (rand() - 0.5) * 2.5, z: -148.5 - rand() * 4, scale: 0.85 + rand() * 0.5 });
    }

    return { trees, bushes };
  }

  // =========================================================================
  // 8. CRÉATION ET PILOTAGE DE LA FORÊT (INSTANCING + ADAPTATION MÉTÉO)
  // =========================================================================

  function createForest(scene) {
    const group = new THREE.Group();
    group.name = 'RealisticForest';
    scene.add(group);

    const windUniforms = {
      uWindTime: { value: 0 },
      uWindStrength: { value: 0.08 },
    };

    // Textures d'écorce
    const oakBarkTex = createBarkTextures('oak');
    const birchBarkTex = createBarkTextures('birch');
    const coniferBarkTex = createBarkTextures('conifer');

    // Textures de feuillage (Été + Hiver)
    const textures = {
      oakSummer: createBroadleafTexture('oak_summer'),
      oakWinter: createBroadleafTexture('oak_winter'),
      birchSummer: createBroadleafTexture('birch_summer'),
      birchWinter: createBroadleafTexture('birch_winter'),
      coniferSummer: createConiferTexture(false),
      coniferWinter: createConiferTexture(true),
      bushSummer: createBroadleafTexture('bush_summer'),
      bushWinter: createBroadleafTexture('bush_winter'),
    };

    // Matériaux d'écorce
    const oakBarkMat = new THREE.MeshStandardMaterial({
      map: oakBarkTex.map,
      bumpMap: oakBarkTex.bumpMap,
      bumpScale: 0.045,
      roughness: 0.92,
      metalness: 0.0,
    });
    const birchBarkMat = new THREE.MeshStandardMaterial({
      map: birchBarkTex.map,
      bumpMap: birchBarkTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.84,
      metalness: 0.0,
    });
    const coniferBarkMat = new THREE.MeshStandardMaterial({
      map: coniferBarkTex.map,
      bumpMap: coniferBarkTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.9,
      metalness: 0.0,
    });

    // Accumulateurs de géométries bois & listes d'instances de feuillage
    const oakWood = createWoodAccumulator();
    const birchWood = createWoodAccumulator();
    const coniferWood = createWoodAccumulator();

    const oakLeaves = [];
    const birchLeaves = [];
    const coniferLeaves = [];
    const bushLeaves = [];

    const layout = generateTreeLayout();
    const rng = createRng(884422);

    layout.trees.forEach((t) => {
      const p = new THREE.Vector3(t.x, 0, t.z);
      if (t.species === 'oak') {
        buildOakTree(oakWood, oakLeaves, p, t.scale, rng);
      } else if (t.species === 'birch') {
        buildBirchTree(birchWood, birchLeaves, p, t.scale, rng);
      } else if (t.species === 'spruce') {
        buildSpruceTree(coniferWood, coniferLeaves, p, t.scale, rng);
      } else {
        buildScotsPineTree(coniferWood, coniferLeaves, p, t.scale, rng);
      }
    });

    layout.bushes.forEach((b) => {
      buildBush(bushLeaves, new THREE.Vector3(b.x, 0, b.z), b.scale, rng);
    });

    // Meshes bois fusionnés (3 draw calls pour tous les troncs et branches de la forêt)
    [
      { acc: oakWood, mat: oakBarkMat },
      { acc: birchWood, mat: birchBarkMat },
      { acc: coniferWood, mat: coniferBarkMat },
    ].forEach(({ acc, mat }) => {
      const mesh = new THREE.Mesh(acc.buildGeometry(), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    });

    // Helper pour créer un InstancedMesh de feuillage avec ombres alpha-testées et vent GPU
    const roundClusterGeo = createFoliageClusterGeometry('round');
    const coniferClusterGeo = createFoliageClusterGeometry('conifer');

    function createFoliageLayer(instances, geom, summerTex, winterTex, baseSummerHex, baseWinterHex) {
      const mat = new THREE.MeshStandardMaterial({
        map: summerTex,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        roughness: 0.82,
        metalness: 0.0,
      });
      attachWindShader(mat, windUniforms);

      const depthMat = new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        map: summerTex,
        alphaTest: 0.42,
      });
      attachWindShader(depthMat, windUniforms);

      const mesh = new THREE.InstancedMesh(geom, mat, instances.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.customDepthMaterial = depthMat;

      const dummy = new THREE.Object3D();
      const baseColor = new THREE.Color();

      for (let i = 0; i < instances.length; i++) {
        const inst = instances[i];
        dummy.position.copy(inst.pos);
        dummy.rotation.set(inst.rotX, inst.rotY, inst.rotZ);
        dummy.scale.setScalar(inst.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;

      function applyPalette(isWinter, tintHex, brightness = 1.0) {
        const targetTex = isWinter ? winterTex : summerTex;
        mat.map = targetTex;
        mat.alphaTest = isWinter ? 0.24 : 0.36;
        mat.roughness = isWinter ? 0.88 : 0.80;
        mat.needsUpdate = true;

        depthMat.map = targetTex;
        depthMat.alphaTest = isWinter ? 0.28 : 0.42;
        depthMat.needsUpdate = true;

        const tint = new THREE.Color(tintHex);
        const refHex = isWinter ? baseWinterHex : baseSummerHex;

        for (let i = 0; i < instances.length; i++) {
          const inst = instances[i];
          baseColor.setHex(refHex);
          // Occlusion ambiante verticale : bas/intérieur de couronne plus sombre, sommet plus clair
          const ao = 0.72 + inst.hNorm * 0.36;
          baseColor.offsetHSL(inst.hueJitter * (isWinter ? 0.3 : 1.0), 0, (ao - 0.92) * 0.22);
          baseColor.multiply(tint);
          baseColor.multiplyScalar(brightness);
          mesh.setColorAt(i, baseColor);
        }
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }

      group.add(mesh);
      return { mesh, mat, depthMat, applyPalette };
    }

    const layers = {
      oak: createFoliageLayer(oakLeaves, roundClusterGeo, textures.oakSummer, textures.oakWinter, 0xd8e8c8, 0xc8d2dc),
      birch: createFoliageLayer(birchLeaves, roundClusterGeo, textures.birchSummer, textures.birchWinter, 0xe8f2cf, 0xc4d0dc),
      conifer: createFoliageLayer(coniferLeaves, coniferClusterGeo, textures.coniferSummer, textures.coniferWinter, 0xd8ebd8, 0xdce8f4),
      bush: createFoliageLayer(bushLeaves, roundClusterGeo, textures.bushSummer, textures.bushWinter, 0xd2e4c4, 0xc4d0dc),
    };

    // État initial ensoleillé
    function setWeatherMode(weatherId) {
      const isWinter = weatherId === 'hiver';
      const isRain = weatherId === 'pluie';
      const isOvercast = weatherId === 'couvert';
      const isDusk = weatherId === 'crepuscule';

      if (isWinter) {
        windUniforms.uWindStrength.value = 0.14;
        oakBarkMat.color.setHex(0xb8c2ce);
        birchBarkMat.color.setHex(0xc6d0dc);
        coniferBarkMat.color.setHex(0xb2bcc8);
        layers.oak.applyPalette(true, 0xc6d4e4, 0.95);
        layers.birch.applyPalette(true, 0xc8d6e6, 0.96);
        layers.conifer.applyPalette(true, 0xcce0f0, 0.98);
        layers.bush.applyPalette(true, 0xc2d0de, 0.92);
      } else if (isRain) {
        windUniforms.uWindStrength.value = 0.22;
        oakBarkMat.color.setHex(0x9ca4ac);
        birchBarkMat.color.setHex(0xd4dce2);
        coniferBarkMat.color.setHex(0x98a0a8);
        layers.oak.applyPalette(false, 0xbfd0c8, 0.88);
        layers.birch.applyPalette(false, 0xc6d8ce, 0.90);
        layers.conifer.applyPalette(false, 0xb8ccc6, 0.88);
        layers.bush.applyPalette(false, 0xbad0c4, 0.88);
      } else if (isOvercast) {
        windUniforms.uWindStrength.value = 0.11;
        oakBarkMat.color.setHex(0xd4d8dc);
        birchBarkMat.color.setHex(0xebeff2);
        coniferBarkMat.color.setHex(0xd0d4d8);
        layers.oak.applyPalette(false, 0xd6e2d8, 0.96);
        layers.birch.applyPalette(false, 0xdce8dc, 0.97);
        layers.conifer.applyPalette(false, 0xd0ded4, 0.95);
        layers.bush.applyPalette(false, 0xd4e0d4, 0.95);
      } else if (isDusk) {
        windUniforms.uWindStrength.value = 0.06;
        oakBarkMat.color.setHex(0xe8d2c2);
        birchBarkMat.color.setHex(0xf2dfd0);
        coniferBarkMat.color.setHex(0xe0c8ba);
        layers.oak.applyPalette(false, 0xf2cfa8, 0.96);
        layers.birch.applyPalette(false, 0xf6d8b4, 0.98);
        layers.conifer.applyPalette(false, 0xdcc4b4, 0.92);
        layers.bush.applyPalette(false, 0xe8c8a4, 0.94);
      } else {
        // Soleil (par défaut)
        windUniforms.uWindStrength.value = 0.075;
        oakBarkMat.color.setHex(0xffffff);
        birchBarkMat.color.setHex(0xffffff);
        coniferBarkMat.color.setHex(0xffffff);
        layers.oak.applyPalette(false, 0xf8fff0, 1.02);
        layers.birch.applyPalette(false, 0xfcfff4, 1.04);
        layers.conifer.applyPalette(false, 0xf2faf4, 1.0);
        layers.bush.applyPalette(false, 0xf6fff0, 1.0);
      }
    }

    setWeatherMode('soleil');

    function update(dt) {
      windUniforms.uWindTime.value += dt;
    }

    return {
      group,
      setWeatherMode,
      update,
      stats: {
        treeCount: layout.trees.length,
        bushCount: layout.bushes.length,
        foliageClusters: oakLeaves.length + birchLeaves.length + coniferLeaves.length + bushLeaves.length,
      },
    };
  }

  return { createForest };
})();
