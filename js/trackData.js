/**
 * Données réglementaires officielles du plateau moto français
 * Arrêté du 18 février 2020 (modifiant l'arrêté du 23 avril 2012) — Catégories A1, A2 et A.
 *
 * Système de coordonnées monde (en mètres) :
 *  - s ∈ [0, 130]  : distance longitudinale depuis la ligne de départ (z = -s dans Three.js)
 *  - x ∈ [-3, +3]  : décalage latéral depuis l'axe central (-3 = rive gauche, +3 = rive droite
 *                    en regardant depuis le départ s=0 vers le fond de piste s=130)
 *  - y             : hauteur verticale au-dessus du bitume
 *
 * Parcours 1 : mirror = +1
 * Parcours 2 : mirror = -1 (symétrie axiale exacte x -> -x)
 */

window.PlateauData = (function () {
  const TRACK = {
    length: 130.0,
    width: 6.0,
    halfWidth: 3.0,
    borderLineWidth: 0.10,
    transverseLineWidth: 0.08,
    dashLength: 0.30,
    dashGap: 0.20,
    squareSize: 0.15,
    coneHeight: 0.20,
    coneBaseSize: 0.15,
    piquetHeight: 1.20,
    riderEyeHeight: 1.55,
  };

  // Lignes transversales discontinues officielles (largeur 8 cm, tirets 30 cm / espaces 20 cm)
  const TRANSVERSE_LINES = [
    {
      id: 'C4',
      s: 21.20,
      label: 'C4',
      sublabel: 'Arrêt freinage (sol humide)',
      color: 0xffffff,
    },
    {
      id: 'C5',
      s: 25.10,
      label: 'C5',
      sublabel: 'Arrêt freinage (sol sec)',
      color: 0xffffff,
    },
    {
      id: 'C6',
      s: 40.85,
      label: 'C6',
      sublabel: 'Radar 50 km/h (freinage & évitement)',
      color: 0xffffff,
    },
    {
      id: 'C7',
      s: 81.60,
      label: 'C7',
      sublabel: 'Radar 40 km/h (slalom)',
      color: 0xffffff,
    },
  ];

  // 3 lignes discontinues longitudinales au Point 4 (largeur 10 cm, longueur 2,00 m : s = 64.10 -> 66.10)
  const POINT4_DASHED_LINES = [
    { x: -0.80, sStart: 64.10, sEnd: 66.10, width: 0.10 },
    { x:  0.00, sStart: 64.10, sEnd: 66.10, width: 0.10 },
    { x: +0.80, sStart: 64.10, sEnd: 66.10, width: 0.10 },
  ];

  // Tous les carrés blancs permanents peints au sol (15 × 15 cm) pour les DEUX parcours
  // Conformément au plan d'implantation du Ministère de l'Intérieur (réforme 2020)
  const PERMANENT_GROUND_SQUARES = [
    // Départ / Poussette
    { s: 0.00, x: 0.00 },
    { s: 1.20, x: 0.00 },

    // Rangée 1 du lent & arrière zone d'arrêt final (s = 5.00 m)
    { s: 5.00, x: -3.00 },
    { s: 5.00, x: -1.80 },
    { s: 5.00, x: -1.20 },
    { s: 5.00, x:  0.00 },
    { s: 5.00, x: +1.20 },
    { s: 5.00, x: +1.80 },
    { s: 5.00, x: +3.00 },

    // Rangée 2 du lent & avant zone d'arrêt final (s = 9.50 m)
    { s: 9.50, x: -3.00 },
    { s: 9.50, x: -1.80 },
    { s: 9.50, x: -1.20 },
    { s: 9.50, x:  0.00 },
    { s: 9.50, x: +1.20 },
    { s: 9.50, x: +1.80 },
    { s: 9.50, x: +3.00 },

    // Rangée 3 du lent — Porte B (s = 13.40 m)
    { s: 13.40, x: -3.00 },
    { s: 13.40, x: -1.80 },
    { s: 13.40, x: +1.80 },
    { s: 13.40, x: +3.00 },

    // Mur d'évitement (s = 31.10 m) : 3 emplacements de chaque côté (1,50 m de large, pas de 0,75 m)
    { s: 31.10, x: -3.00 },
    { s: 31.10, x: -2.25 },
    { s: 31.10, x: -1.50 },
    { s: 31.10, x: +1.50 },
    { s: 31.10, x: +2.25 },
    { s: 31.10, x: +3.00 },

    // Couloir d'évitement (s = 36.60 -> 40.85 m) : largeur 1,00 m, pas longitudinal 0,75 m / 1,50 m / 2,00 m
    { s: 36.60, x: -3.00 },
    { s: 36.60, x: +3.00 },
    { s: 37.35, x: -2.00 },
    { s: 37.35, x: +2.00 },
    { s: 38.10, x: -3.00 },
    { s: 38.10, x: +3.00 },
    { s: 38.85, x: -2.00 },
    { s: 38.85, x: +2.00 },
    { s: 40.85, x: -3.00 },
    { s: 40.85, x: +3.00 },

    // Slalom (espacements 17,50 m, décalage latéral ±0,80 m)
    { s: 46.60, x: -0.80 },
    { s: 46.60, x: +0.80 },
    { s: 64.10, x: -0.80 },
    { s: 64.10, x: +0.80 },

    // Point 4 (cône bleu central, 2,00 m après le 2e cône de slalom)
    { s: 66.10, x: 0.00 },

    // Slalom 3 (sur C7) & Slalom 4
    { s: 81.60, x: -0.80 },
    { s: 81.60, x: +0.80 },
    { s: 99.10, x: -0.80 },
    { s: 99.10, x: +0.80 },

    // Demi-tour fond de piste (25,00 m après slalom 4, 5,90 m avant la ligne des 130 m)
    { s: 124.10, x: 0.00 },

    // Coins fond de piste (s = 130.00 m)
    { s: 130.00, x: -3.00 },
    { s: 130.00, x: +3.00 },
  ];

  // Zones de demi-tour à rives renforcées (10 m au Point 4 et 10 m en fond de piste)
  const TURNAROUND_BORDER_ZONES = [
    { sStart: 59.60, sEnd: 69.60, label: 'Zone demi-tour Point 4 (10 m)' },
    { sStart: 120.00, sEnd: 130.00, label: 'Zone demi-tour fond de piste (10 m)' },
  ];

  /**
   * Retourne l'ensemble des plots, piquets, radars, zones et trajectoires pour le Parcours 1 ou 2.
   * Total matériel : exactement 19 cônes orange + 5 cônes bleus (24 cônes) + 4 piquets (1,20 m).
   */
  function getParcoursLayout(parcoursNumber) {
    const m = parcoursNumber === 2 ? -1 : 1;

    // 19 cônes orange (h = 0,20 m, embase 15×15 cm)
    const orangeCones = [
      // Porte départ / poussette (2)
      { s: 0.00, x: 0.00, role: 'Départ / Poussette (arrière)' },
      { s: 1.20, x: 0.00, role: 'Départ / Poussette (avant)' },

      // Porte B — fin du lent chronométré & dépose passager (2)
      { s: 13.40, x: -3.00 * m, role: 'Porte B lent (extérieur)' },
      { s: 13.40, x: -1.80 * m, role: 'Porte B lent (intérieur)' },

      // Mur d'évitement (3)
      { s: 31.10, x: +3.00 * m, role: "Mur d'évitement (extérieur)" },
      { s: 31.10, x: +2.25 * m, role: "Mur d'évitement (centre)" },
      { s: 31.10, x: +1.50 * m, role: "Mur d'évitement (intérieur)" },

      // Couloir d'évitement (5)
      { s: 36.60, x: +3.00 * m, role: "Couloir d'évitement (sortie ext.)" },
      { s: 38.10, x: +3.00 * m, role: "Couloir d'évitement (milieu ext.)" },
      { s: 40.85, x: +3.00 * m, role: "Couloir d'évitement (entrée C6)" },
      { s: 37.35, x: +2.00 * m, role: "Couloir d'évitement (sortie int.)" },
      { s: 38.85, x: +2.00 * m, role: "Couloir d'évitement (entrée int.)" },

      // Slalom rapide (4)
      { s: 46.60, x: -0.80 * m, role: '1er cône de slalom' },
      { s: 64.10, x: +0.80 * m, role: '2e cône de slalom' },
      { s: 81.60, x: -0.80 * m, role: '3e cône de slalom (ligne C7)' },
      { s: 99.10, x: +0.80 * m, role: '4e cône de slalom' },

      // Fond de piste (3)
      { s: 124.10, x: 0.00, role: 'Cône demi-tour fond de piste' },
      { s: 130.00, x: -3.00, role: 'Coin fond de piste gauche' },
      { s: 130.00, x: +3.00, role: 'Coin fond de piste droit' },
    ];

    // 5 cônes bleus (h = 0,20 m, embase 15×15 cm)
    const blueCones = [
      // Zone d'arrêt final (4) — rectangle de 4,50 m × 1,20 m
      { s: 5.00, x: 0.00 * m, role: "Zone d'arrêt final (arrière)" },
      { s: 5.00, x: +1.20 * m, role: "Zone d'arrêt final (arrière)" },
      { s: 9.50, x: 0.00 * m, role: "Zone d'arrêt final (avant)" },
      { s: 9.50, x: +1.20 * m, role: "Zone d'arrêt final (avant)" },

      // Point 4 (1) — arrêt-redémarrage et demi-tour
      { s: 66.10, x: 0.00, role: 'Point 4 — Arrêt-redémarrage / Demi-tour' },
    ];

    // 4 piquets orange avec capuchon (h = 1,20 m)
    const piquets = [
      // Porte 1 du lent (départ chrono)
      { s: 5.00, x: +3.00 * m, role: 'Porte 1 lent (départ chrono — ext.)' },
      { s: 5.00, x: +1.80 * m, role: 'Porte 1 lent (départ chrono — int.)' },

      // Porte 2 du lent
      { s: 9.50, x: -3.00 * m, role: 'Porte 2 lent (extérieur)' },
      { s: 9.50, x: -1.80 * m, role: 'Porte 2 lent (intérieur)' },
    ];

    // Positions des radars (cinémomètres) hors-piste
    const radars = [
      {
        id: 'radar-freinage',
        s: 40.85,
        x: -3.95 * m,
        targetS: 40.85,
        targetX: -2.20 * m,
        label: 'Radar C6 — Freinage ≥ 50 km/h',
        color: 0xf59e0b,
      },
      {
        id: 'radar-slalom',
        s: 81.60,
        x: -3.95 * m,
        targetS: 81.60,
        targetX: -2.10 * m,
        label: 'Radar C7 — Slalom ≥ 40 km/h',
        color: 0xef4444,
      },
      {
        id: 'radar-evitement',
        s: 40.85,
        x: +3.95 * m,
        targetS: 40.85,
        targetX: +2.45 * m,
        label: 'Radar C6 — Évitement ≥ 50 km/h',
        color: 0xef4444,
      },
    ];

    // Zones neutralisées et zones d'arrêt réglementaires
    const zones = [
      {
        id: 'zone-depart',
        type: 'rect',
        sMin: 0.00,
        sMax: 2.20,
        xMin: -3.00,
        xMax: +3.00,
        color: 0x38bdf8,
        label: 'Zone neutralisée — Départ & Poussette',
      },
      {
        id: 'zone-arret-final',
        type: 'rect',
        sMin: 5.00,
        sMax: 9.50,
        xMin: Math.min(0.00, +1.20 * m),
        xMax: Math.max(0.00, +1.20 * m),
        color: 0x0ea5e9,
        label: "Zone d'arrêt final (4 plots bleus)",
      },
      {
        id: 'zone-depose-passager',
        type: 'rect',
        sMin: 9.50,
        sMax: 13.40,
        xMin: Math.min(-3.00 * m, -1.80 * m),
        xMax: Math.max(-3.00 * m, -1.80 * m),
        color: 0x3b82f6,
        label: 'Zone neutralisée — Dépose passager',
      },
      {
        id: 'zone-freinage-sec',
        type: 'rect',
        sMin: 25.10,
        sMax: 30.00,
        xMin: Math.min(-3.00 * m, -1.40 * m),
        xMax: Math.max(-3.00 * m, -1.40 * m),
        color: 0xf59e0b,
        label: 'Freinage sol sec (avant C5)',
      },
      {
        id: 'zone-freinage-humide',
        type: 'rect',
        sMin: 21.20,
        sMax: 25.10,
        xMin: Math.min(-3.00 * m, -1.40 * m),
        xMax: Math.max(-3.00 * m, -1.40 * m),
        color: 0x0284c7,
        label: 'Tolérance sol humide (avant C4) & Passager',
      },
      {
        id: 'zone-point4',
        type: 'rect',
        sMin: 64.10,
        sMax: 67.10,
        xMin: -0.95,
        xMax: +0.95,
        color: 0x38bdf8,
        label: 'Point 4 — Zone neutralisée (±50 cm)',
      },
    ];

    // 5 trajectoires réglementaires fidèles aux fiches officielles Parcours 1 & Parcours 2
    const trajectories = [
      {
        id: 'poussette',
        step: 1,
        name: '1. Sans moteur (Poussette)',
        shortName: '1. Poussette',
        color: 0x06b6d4,
        cssColor: '#06b6d4',
        description:
          'Débéquiller, pousser la moto en marche avant jusqu’à franchir entièrement la porte (s = 0 à 1,20 m), reculer et rebéquiller au point A.',
        points: [
          [0.60, -2.00 * m],
          [0.60, -0.70 * m],
          [0.60,  0.00],
          [0.60, +0.70 * m],
          [0.60, +2.00 * m],
        ],
        bidirectional: true,
      },
      {
        id: 'lent1',
        step: 2,
        name: '2. Lent solo (Chrono ≥ 16 s + Point 4)',
        shortName: '2. Lent solo',
        color: 0x22c55e,
        cssColor: '#22c55e',
        description:
          'Démarrer en 1re, franchir la porte 1 (départ chrono roue arrière), slalomer entre les plots bleus, franchir porte 2 et porte B (fin chrono ≥ 16 s), passer dans le couloir d’évitement, viser le carré vide opposé au 1er cône de slalom puis s’arrêter au Point 4 (cône bleu).',
        points: [
          [0.60, -1.80 * m],
          [0.75, +0.20 * m],
          [1.60, +1.85 * m],
          [3.20, +2.45 * m],
          [5.00, +2.40 * m],
          [6.85, +2.35 * m],
          [7.45, +1.40 * m],
          [7.20,  0.00],
          [6.95, -1.50 * m],
          [7.60, -2.35 * m],
          [9.50, -2.40 * m],
          [13.40, -2.40 * m],
          [18.00, -1.95 * m],
          [24.00, -0.80 * m],
          [30.50, +0.85 * m],
          [34.50, +2.10 * m],
          [36.60, +2.48 * m],
          [38.85, +2.48 * m],
          [40.85, +2.15 * m],
          [46.60, +0.80 * m],
          [52.50, -1.10 * m],
          [58.00, -2.25 * m],
          [62.50, -2.10 * m],
          [64.90, -1.00 * m],
          [65.40,  0.00],
        ],
      },
      {
        id: 'freinage',
        step: 3,
        name: "3. Demi-tour Point 4 & Freinage d'urgence",
        shortName: '3. Freinage',
        color: 0xf59e0b,
        cssColor: '#f59e0b',
        description:
          'Redémarrer au Point 4, boucler le demi-tour dans les limites de la piste, accélérer jusqu’en fond de piste (3e min), demi-tour autour du plot (124,1 m), atteindre ≥ 50 km/h en C6 puis freiner et s’arrêter avant C5 (sec) ou C4 (humide).',
        points: [
          [65.40,  0.00],
          [65.70, +1.65 * m],
          [63.20, +2.45 * m],
          [58.80, +1.50 * m],
          [57.20, -0.25 * m],
          [59.60, -1.90 * m],
          [64.50, -1.80 * m],
          [71.00, -0.45 * m],
          [81.60, +1.05 * m],
          [94.00, +1.95 * m],
          [108.00, +2.25 * m],
          [120.50, +2.35 * m],
          [126.20, +1.65 * m],
          [128.00,  0.00],
          [126.20, -1.65 * m],
          [120.00, -2.35 * m],
          [95.00, -2.35 * m],
          [65.00, -2.35 * m],
          [40.85, -2.35 * m],
          [32.00, -2.35 * m],
          [25.10, -2.35 * m],
          [22.40, -2.35 * m],
        ],
      },
      {
        id: 'passager',
        step: 4,
        name: '4. Lent avec passager',
        shortName: '4. Passager',
        color: 0x3b82f6,
        cssColor: '#3b82f6',
        description:
          'Faire monter le passager en zone de freinage (C4/C5), passer la porte 1 (piquets), franchir la porte de cônes du départ (s = 0 à 1,20 m), remonter par la porte 2 et s’arrêter avant la porte B pour déposer le passager.',
        points: [
          [21.60, -2.35 * m],
          [18.20, -2.15 * m],
          [15.40, -0.60 * m],
          [13.20, +1.45 * m],
          [9.60,  +2.40 * m],
          [5.00,  +2.40 * m],
          [2.55,  +2.30 * m],
          [0.95,  +1.35 * m],
          [0.60,   0.00],
          [0.95,  -1.35 * m],
          [2.55,  -2.30 * m],
          [5.80,  -2.40 * m],
          [9.50,  -2.40 * m],
          [12.70, -2.40 * m],
        ],
      },
      {
        id: 'slalom_evitement',
        step: 5,
        name: '5. Slalom (40 km/h) & Évitement (50 km/h)',
        shortName: '5. Slalom & Évitement',
        color: 0xef4444,
        cssColor: '#ef4444',
        description:
          'Passer la 3e avant C6, slalomer entre les 4 cônes (≥ 40 km/h en C7), demi-tour au fond (124,1 m), revenir à ≥ 50 km/h en C6 dans le couloir d’évitement, esquiver le mur de 3 plots puis s’immobiliser dans le rectangle des 4 plots bleus.',
        points: [
          [13.40, -2.40 * m],
          [22.00, -2.35 * m],
          [32.00, -2.15 * m],
          [40.85, -2.05 * m],
          [46.60, -2.15 * m],
          [55.35,  0.00],
          [64.10, +2.15 * m],
          [72.85,  0.00],
          [81.60, -2.15 * m],
          [90.35,  0.00],
          [99.10, +2.15 * m],
          [110.00, +0.90 * m],
          [119.00, -1.65 * m],
          [125.80, -1.85 * m],
          [128.00,  0.00],
          [125.80, +1.90 * m],
          [118.00, +2.48 * m],
          [90.00, +2.48 * m],
          [60.00, +2.48 * m],
          [40.85, +2.48 * m],
          [38.85, +2.48 * m],
          [37.35, +2.48 * m],
          [36.25, +2.44 * m],
          [34.60, +1.95 * m],
          [31.10, +0.72 * m],
          [25.10, +0.60 * m],
          [16.00, +0.60 * m],
          [9.50, +0.60 * m],
          [7.10, +0.60 * m],
        ],
      },
    ];

    // Points de vue rapides (téléportation caméra) adaptés au parcours actif
    const presets = [
      {
        id: 'depart',
        key: '1',
        label: 'Départ & Lent',
        pos: { s: -1.8, x: -1.8 * m, y: 1.55 },
        lookAt: { s: 10.0, x: +1.5 * m, y: 0.7 },
      },
      {
        id: 'point4',
        key: '2',
        label: 'Point 4',
        pos: { s: 55.0, x: -1.5 * m, y: 1.55 },
        lookAt: { s: 66.1, x: 0.0, y: 0.2 },
      },
      {
        id: 'freinage',
        key: '3',
        label: 'Freinage C6→C5',
        pos: { s: 58.0, x: -2.35 * m, y: 1.55 },
        lookAt: { s: 25.1, x: -2.35 * m, y: 0.3 },
      },
      {
        id: 'passager',
        key: '4',
        label: 'Passager',
        pos: { s: 22.0, x: -2.35 * m, y: 1.55 },
        lookAt: { s: 5.0, x: +2.0 * m, y: 0.5 },
      },
      {
        id: 'slalom',
        key: '5',
        label: 'Slalom C7',
        pos: { s: 32.0, x: -2.2 * m, y: 1.55 },
        lookAt: { s: 81.6, x: 0.0, y: 0.4 },
      },
      {
        id: 'evitement',
        key: '6',
        label: 'Évitement C6',
        pos: { s: 58.0, x: +2.48 * m, y: 1.55 },
        lookAt: { s: 31.1, x: +1.6 * m, y: 0.2 },
      },
      {
        id: 'aerienne',
        key: '7',
        label: 'Vue aérienne',
        pos: { s: -14.0, x: 0.0, y: 34.0 },
        lookAt: { s: 52.0, x: 0.0, y: 0.0 },
      },
    ];

    return {
      parcoursNumber,
      mirror: m,
      orangeCones,
      blueCones,
      piquets,
      radars,
      zones,
      trajectories,
      presets,
    };
  }

  /**
   * Identifie la zone réglementaire dans laquelle se trouve une position (s, x).
   */
  function getZoneName(s, x) {
    if (s >= -3.0 && s < 0 && Math.abs(x) <= 3.2) {
      return 'Approche Départ (Poussette)';
    }
    if (s < 0 || s > 131 || Math.abs(x) > 3.2) {
      return 'Hors-piste';
    }
    if (s <= 2.5) return 'Départ / Poussette';
    if (s <= 14.5) return 'Parcours Lent & Arrêt final';
    if (s <= 21.2) return 'Transition Lent / C4';
    if (s <= 25.1) return 'Zone Freinage (C4 humide – C5 sec)';
    if (s <= 31.5) return 'Mur d’évitement (s = 31,10 m)';
    if (s <= 41.5) return 'Couloir d’évitement & Ligne C6';
    if (s <= 60.0) return 'Slalom (1er cône — 46,60 m)';
    if (s <= 70.0) return 'Point 4 — Demi-tour & 2e cône';
    if (s <= 86.0) return 'Slalom — Ligne C7 (40 km/h)';
    if (s <= 108.0) return 'Slalom (4e cône — 99,10 m)';
    return 'Zone Demi-tour Fond de Piste';
  }

  return {
    TRACK,
    TRANSVERSE_LINES,
    POINT4_DASHED_LINES,
    PERMANENT_GROUND_SQUARES,
    TURNAROUND_BORDER_ZONES,
    getParcoursLayout,
    getZoneName,
  };
})();
