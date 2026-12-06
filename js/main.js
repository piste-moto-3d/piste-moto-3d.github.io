/**
 * Point d'entrée principal — Plateau Moto 3D (Réglementation Française 2020)
 */

(function () {
  const Data = window.PlateauData;
  const Env = window.PlateauEnvironment;
  const Ctrl = window.PlateauControls;
  const Minimap = window.PlateauMinimap;

  // --- INITIALISATION THREE.JS ---
  const viewport = document.getElementById('viewport');
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    68,
    window.innerWidth / window.innerHeight,
    0.1,
    500
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  viewport.appendChild(renderer.domElement);

  const sceneMgr = Env.createSceneManager(scene, renderer);

  // --- ÉTAT GLOBAL DE L'APPLICATION ---
  const isCoarsePointer = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  const isMobileUA = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  const isMobileDevice = isCoarsePointer || isMobileUA;

  let currentParcours = 1;
  let currentLayout = Data.getParcoursLayout(1);
  let currentTrajectoryFilter = 'all';
  let currentSurface = 'sec';
  let currentWeather = 'soleil';
  let currentQualityMode = 'auto';
  let currentPresetIdx = 0;
  let hudHidden = false;
  let toastTimer = null;

  const TRAJ_CYCLE = ['all', 'none', 'poussette', 'lent1', 'freinage', 'passager', 'slalom_evitement'];
  const WEATHER_CYCLE = sceneMgr.getWeatherOrder();

  // --- RÉFÉRENCES DOM ---
  const hud = document.getElementById('hud');
  const panelLeft = document.getElementById('panelLeft');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const btnOpenDrawer = document.getElementById('btnOpenDrawer');
  const btnCloseDrawer = document.getElementById('btnCloseDrawer');
  const btnToggleMinimap = document.getElementById('btnToggleMinimap');
  const minimapCard = document.getElementById('minimapCard');

  const btnShowHud = document.getElementById('btnShowHud');
  const btnHideHud = document.getElementById('btnHideHud');
  const crosshair = document.getElementById('crosshair');
  const toastEl = document.getElementById('toast');

  const btnParcours1 = document.getElementById('btnParcours1');
  const btnParcours2 = document.getElementById('btnParcours2');
  const btnModeFreecam = document.getElementById('btnModeFreecam');
  const btnModeRider = document.getElementById('btnModeRider');
  const btnSurfSec = document.getElementById('btnSurfSec');
  const btnSurfHumide = document.getElementById('btnSurfHumide');
  const weatherButtons = Array.from(document.querySelectorAll('.weather-btn'));

  const selectTrajectory = document.getElementById('selectTrajectory');
  const trajectoryInfo = document.getElementById('trajectoryInfo');
  const btnAutoTour = document.getElementById('btnAutoTour');
  const btnQuickTour = document.getElementById('btnQuickTour');
  const chkZones = document.getElementById('chkZones');
  const chkMarkers = document.getElementById('chkMarkers');

  const sliderSpeed = document.getElementById('sliderSpeed');
  const lblSpeedTarget = document.getElementById('lblSpeedTarget');
  const speedChips = Array.from(document.querySelectorAll('.chip-btn'));
  const presetsGrid = document.getElementById('presetsGrid');

  const btnGamepadStatus = document.getElementById('btnGamepadStatus');
  const gamepadDot = document.getElementById('gamepadDot');
  const gamepadText = document.getElementById('gamepadText');
  const modalGamepadInfo = document.getElementById('modalGamepadInfo');
  const btnPointerLock = document.getElementById('btnPointerLock');

  const minimapTitle = document.getElementById('minimapTitle');
  const minimapCanvas = document.getElementById('minimapCanvas');

  const mobileJoystick = document.getElementById('mobileJoystick');
  const mobileJoystickKnob = document.getElementById('mobileJoystickKnob');
  const touchAltStack = document.getElementById('touchAltStack');
  const btnTouchUp = document.getElementById('btnTouchUp');
  const btnTouchDown = document.getElementById('btnTouchDown');
  const btnTouchMode = document.getElementById('btnTouchMode');

  const teleSpeed = document.getElementById('teleSpeed');
  const teleDist = document.getElementById('teleDist');
  const teleCoords = document.getElementById('teleCoords');
  const teleZone = document.getElementById('teleZone');

  const helpModal = document.getElementById('helpModal');
  const btnHelp = document.getElementById('btnHelp');
  const btnCloseHelp = document.getElementById('btnCloseHelp');
  const btnCloseHelpOk = document.getElementById('btnCloseHelpOk');
  const sliderGpSens = document.getElementById('sliderGpSens');
  const lblGpSens = document.getElementById('lblGpSens');
  const sliderMouseSens = document.getElementById('sliderMouseSens');
  const lblMouseSens = document.getElementById('lblMouseSens');
  const chkInvertY = document.getElementById('chkInvertY');
  const qualityButtons = Array.from(document.querySelectorAll('.quality-btn'));
  const lblQualityInfo = document.getElementById('lblQualityInfo');
  const btnShareView = document.getElementById('btnShareView');

  // --- TOAST ---
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2400);
  }

  // --- CONTRÔLEUR CAMÉRA, TACTILE & MANETTE ---
  function syncTouchModeUI(mode) {
    const isRider = mode === 'rider';
    if (touchAltStack) touchAltStack.classList.toggle('hidden', isRider);
    if (btnTouchMode) {
      btnTouchMode.textContent = isRider ? 'Motard' : 'Freecam';
      btnTouchMode.classList.toggle('rider-active', isRider);
    }
  }

  const controller = Ctrl.createCameraController(camera, renderer.domElement, {
    onModeChange(mode) {
      btnModeFreecam.classList.toggle('active', mode === 'freecam');
      btnModeRider.classList.toggle('active', mode === 'rider');
      syncTouchModeUI(mode);
      showToast(mode === 'rider' ? 'Mode Vue Motard (hauteur 1,55 m)' : 'Mode Freecam 3D libre');
    },
    onManualMove() {
      if (autoTour.active) {
        stopAutoTour('Reprise en main manuelle');
      }
    },
    onSpeedChange(kmh) {
      sliderSpeed.value = kmh;
      lblSpeedTarget.textContent = `${kmh} km/h`;
      speedChips.forEach((chip) => {
        chip.classList.toggle('active', Number(chip.dataset.speed) === kmh);
      });
    },
    onPointerLockChange(locked) {
      crosshair.classList.toggle('hidden', !locked);
      btnPointerLock.classList.toggle('active', locked);
      btnPointerLock.innerHTML = locked
        ? 'Souris active <kbd>Échap</kbd>'
        : 'Souris FPS <kbd>F</kbd>';
    },
    onGamepadChange(connected, name) {
      gamepadDot.classList.toggle('connected', connected);
      if (connected) {
        const shortName = name.length > 26 ? name.slice(0, 26) + '…' : name;
        gamepadText.textContent = 'Manette connectée';
        modalGamepadInfo.textContent = `Manette active : ${name}`;
        showToast(`Manette détectée : ${shortName}`);
      } else {
        gamepadText.textContent = 'Manette : en attente';
        modalGamepadInfo.textContent =
          'Branchez ou allumez votre manette puis appuyez sur un bouton pour l’activer.';
      }
    },
    onToggleParcours() {
      setParcours(currentParcours === 1 ? 2 : 1, true);
    },
    onCycleTrajectory() {
      const idx = TRAJ_CYCLE.indexOf(currentTrajectoryFilter);
      const next = TRAJ_CYCLE[(idx + 1) % TRAJ_CYCLE.length];
      setTrajectoryFilter(next);
      showToast(`Tracés : ${selectTrajectory.options[selectTrajectory.selectedIndex].text}`);
    },
    onResetCamera() {
      jumpToPreset(0);
    },
    onCyclePreset(dir) {
      const count = currentLayout.presets.length;
      const next = (currentPresetIdx + dir + count) % count;
      jumpToPreset(next);
    },
    onCycleWeather(dir) {
      const idx = WEATHER_CYCLE.indexOf(currentWeather);
      const next = WEATHER_CYCLE[(idx + dir + WEATHER_CYCLE.length) % WEATHER_CYCLE.length];
      setWeather(next, true, true);
    },
    onKeyShortcut(code, e) {
      if (code === 'KeyP') {
        setParcours(currentParcours === 1 ? 2 : 1, true);
      } else if (code === 'KeyC') {
        controller.setMode(controller.state.mode === 'freecam' ? 'rider' : 'freecam');
      } else if (code === 'KeyT') {
        const idx = TRAJ_CYCLE.indexOf(currentTrajectoryFilter);
        const next = TRAJ_CYCLE[(idx + 1) % TRAJ_CYCLE.length];
        setTrajectoryFilter(next);
        showToast(`Tracés : ${selectTrajectory.options[selectTrajectory.selectedIndex].text}`);
      } else if (code === 'KeyG') {
        toggleAutoTour();
      } else if (code === 'KeyL') {
        const idx = WEATHER_CYCLE.indexOf(currentWeather);
        const next = WEATHER_CYCLE[(idx + 1) % WEATHER_CYCLE.length];
        setWeather(next, true, true);
      } else if (code === 'KeyF') {
        controller.togglePointerLock();
      } else if (code === 'KeyH') {
        setHudHidden(!hudHidden);
      } else if (code === 'KeyR') {
        jumpToPreset(0);
      } else if (code === 'KeyM' || (code === 'Escape' && !helpModal.classList.contains('hidden'))) {
        toggleHelpModal(code === 'Escape' ? false : undefined);
      } else if (code.startsWith('Digit')) {
        const num = parseInt(code.replace('Digit', ''), 10);
        if (num >= 1 && num <= currentLayout.presets.length) {
          e.preventDefault();
          jumpToPreset(num - 1);
        }
      }
    },
  });

  // Branchement du joystick virtuel & boutons tactiles
  controller.attachTouchUI({
    joystickEl: mobileJoystick,
    knobEl: mobileJoystickKnob,
    btnUp: btnTouchUp,
    btnDown: btnTouchDown,
  });

  if (isMobileDevice) {
    document.body.classList.add('touch-ui');
  }
  window.addEventListener('touchstart', () => {
    document.body.classList.add('touch-ui');
  }, { once: true, passive: true });

  // --- TIROIR RÉGLAGES & MINIMAP PLIABLE SUR MOBILE ---
  function isCompactViewport() {
    return window.innerWidth <= 900 || window.innerHeight <= 540;
  }

  function setDrawerOpen(open) {
    panelLeft.classList.toggle('drawer-open', open);
    drawerBackdrop.classList.toggle('hidden', !open);
    btnOpenDrawer.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function setMinimapMobileOpen(open) {
    minimapCard.classList.toggle('mobile-open', open);
    btnToggleMinimap.classList.toggle('active', open);
    btnToggleMinimap.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  // --- VISITE GUIDÉE / SUIVI AUTOMATIQUE DES TRACÉS ---
  const AUTO_TOUR_SPEEDS_KMH = {
    poussette: 7,
    lent1: 10,
    freinage: 46,
    passager: 11,
    slalom_evitement: 45,
  };

  const autoTour = {
    active: false,
    queue: [],
    queueIdx: 0,
    curve: null,
    curveLength: 1,
    distance: 0,
    speedKmh: 20,
    tmpPos: new THREE.Vector3(),
    tmpAhead: new THREE.Vector3(),
  };

  function updateAutoTourButtons() {
    const label = autoTour.active ? '⏹ Stop' : '▶ Suivre';
    if (btnAutoTour) {
      btnAutoTour.textContent = label;
      btnAutoTour.classList.toggle('playing', autoTour.active);
    }
    if (btnQuickTour) {
      btnQuickTour.textContent = label;
      btnQuickTour.classList.toggle('playing', autoTour.active);
    }
  }

  function loadAutoTourSegment(idx) {
    const traj = autoTour.queue[idx];
    if (!traj) return false;
    autoTour.queueIdx = idx;
    const yEye = Data.TRACK.riderEyeHeight;
    const pts = traj.points.map(([s, x]) => Env.toWorld(s, x, yEye));
    autoTour.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.45);
    autoTour.curveLength = Math.max(0.5, autoTour.curve.getLength());
    autoTour.distance = 0;
    autoTour.speedKmh = AUTO_TOUR_SPEEDS_KMH[traj.id] || 20;

    // Positionne immédiatement au départ du tracé en orientant le regard vers l'avant
    const startPt = autoTour.curve.getPointAt(0);
    const lookPt = autoTour.curve.getPointAt(Math.min(1, 4.5 / autoTour.curveLength));
    camera.position.copy(startPt);
    controller.state.yaw = Math.atan2(-(lookPt.x - startPt.x), -(lookPt.z - startPt.z));
    controller.state.pitch = -0.10;
    controller.state.velocity.set(0, 0, 0);
    camera.rotation.set(controller.state.pitch, controller.state.yaw, 0, 'YXZ');

    showToast(`Visite guidée : ${traj.name} (${autoTour.speedKmh} km/h)`);
    return true;
  }

  function startAutoTour() {
    const selected = currentLayout.trajectories.find((t) => t.id === currentTrajectoryFilter);
    autoTour.queue = selected ? [selected] : currentLayout.trajectories.slice();
    if (autoTour.queue.length === 0) return;

    if (controller.state.mode !== 'rider') {
      controller.state.mode = 'rider';
      btnModeFreecam.classList.remove('active');
      btnModeRider.classList.add('active');
      syncTouchModeUI('rider');
    }

    autoTour.active = true;
    updateAutoTourButtons();
    if (isCompactViewport()) setDrawerOpen(false);
    loadAutoTourSegment(0);
  }

  function stopAutoTour(message) {
    if (!autoTour.active) return;
    autoTour.active = false;
    autoTour.curve = null;
    controller.state.velocity.set(0, 0, 0);
    controller.state.currentSpeedKmh = 0;
    updateAutoTourButtons();
    if (message) showToast(message);
  }

  function toggleAutoTour() {
    if (autoTour.active) {
      stopAutoTour('Visite guidée arrêtée');
    } else {
      startAutoTour();
    }
  }

  function updateAutoTour(dt) {
    if (!autoTour.active || !autoTour.curve) return;

    const speedMs = autoTour.speedKmh / 3.6;
    autoTour.distance += speedMs * dt;

    if (autoTour.distance >= autoTour.curveLength) {
      if (autoTour.queueIdx + 1 < autoTour.queue.length) {
        loadAutoTourSegment(autoTour.queueIdx + 1);
      } else {
        stopAutoTour('Visite guidée terminée');
      }
      return;
    }

    const u = Math.max(0, Math.min(1, autoTour.distance / autoTour.curveLength));
    const lookDist = Math.min(autoTour.curveLength, autoTour.distance + Math.max(2.6, speedMs * 0.65));
    const uAhead = Math.max(0, Math.min(1, lookDist / autoTour.curveLength));

    autoTour.curve.getPointAt(u, autoTour.tmpPos);
    autoTour.curve.getPointAt(uAhead, autoTour.tmpAhead);

    camera.position.copy(autoTour.tmpPos);

    const dx = autoTour.tmpAhead.x - autoTour.tmpPos.x;
    const dz = autoTour.tmpAhead.z - autoTour.tmpPos.z;
    if (dx * dx + dz * dz > 1e-5) {
      const targetYaw = Math.atan2(-dx, -dz);
      const diff = ((targetYaw - controller.state.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      controller.state.yaw += diff * (1 - Math.exp(-6.5 * dt));
    }
    controller.state.pitch += (-0.10 - controller.state.pitch) * (1 - Math.exp(-5 * dt));
    camera.rotation.set(controller.state.pitch, controller.state.yaw, 0, 'YXZ');
    controller.state.currentSpeedKmh += (autoTour.speedKmh - controller.state.currentSpeedKmh) * Math.min(1, dt * 8);
  }

  // --- QUALITÉ GRAPHIQUE (AUTO / ÉCO MOBILE / HAUTE) ---
  function setQualityMode(mode, notify = false) {
    currentQualityMode = mode === 'eco' || mode === 'high' ? mode : 'auto';
    const isEco = currentQualityMode === 'eco' || (currentQualityMode === 'auto' && isMobileDevice);

    const maxDpr = isEco ? 1.35 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    sceneMgr.setQuality(isEco);

    qualityButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.quality === currentQualityMode);
    });
    if (lblQualityInfo) {
      lblQualityInfo.textContent =
        currentQualityMode === 'auto'
          ? isEco
            ? '(Auto — Éco mobile)'
            : '(Auto — Haute)'
          : isEco
            ? '(Éco)'
            : '(Haute)';
    }
    if (notify) {
      showToast(isEco ? 'Qualité Éco activée (optimisée mobile)' : 'Qualité Haute activée');
    }
  }

  // --- MINIMAP TACTIQUE INTERACTIVE ---
  const minimap = Minimap.createMinimap(minimapCanvas, (s, x) => {
    stopAutoTour();
    const keepY = controller.state.mode === 'rider'
      ? Data.TRACK.riderEyeHeight
      : Math.min(camera.position.y, 12);
    const targetPos = Env.toWorld(s, x, keepY);
    // Regarde dans la direction du fond de piste (ou vers le départ si près du fond)
    const lookS = s > 110 ? s - 15 : s + 15;
    controller.setPose(targetPos, Env.toWorld(lookS, x, 0.4));
    showToast(`Téléporté à ${s.toFixed(1).replace('.', ',')} m`);
  });

  // --- GESTION PARCOURS 1 ↔ PARCOURS 2 ---
  function renderPresetButtons() {
    presetsGrid.innerHTML = '';
    currentLayout.presets.forEach((p, idx) => {
      const btn = document.createElement('button');
      btn.className = 'preset-btn';
      btn.innerHTML = `<span>${p.label}</span><kbd>${p.key}</kbd>`;
      btn.addEventListener('click', () => jumpToPreset(idx));
      presetsGrid.appendChild(btn);
    });
  }

  function jumpToPreset(idx) {
    const p = currentLayout.presets[idx];
    if (!p) return;
    stopAutoTour();
    currentPresetIdx = idx;
    if (p.id === 'aerienne' && controller.state.mode === 'rider') {
      controller.setMode('freecam');
    }
    const pos = Env.toWorld(p.pos.s, p.pos.x, p.pos.y);
    const look = Env.toWorld(p.lookAt.s, p.lookAt.x, p.lookAt.y);
    controller.setPose(pos, look);
    if (isCompactViewport()) setDrawerOpen(false);
    showToast(`Vue : ${p.label} (Parcours ${currentParcours})`);
  }

  function setParcours(num, mirrorCamera = true) {
    const changed = num !== currentParcours;
    if (changed) stopAutoTour();
    currentParcours = num === 2 ? 2 : 1;
    currentLayout = Data.getParcoursLayout(currentParcours);

    btnParcours1.classList.toggle('active', currentParcours === 1);
    btnParcours2.classList.toggle('active', currentParcours === 2);
    minimapTitle.textContent = `PLAN — PARCOURS ${currentParcours}`;

    sceneMgr.applyParcours(currentLayout);
    sceneMgr.setTrajectoryFilter(currentTrajectoryFilter);
    sceneMgr.setZonesVisible(chkZones.checked);
    sceneMgr.setMarkersVisible(chkMarkers.checked);
    minimap.setLayout(currentLayout);
    renderPresetButtons();
    updateTrajectoryDescription();

    if (changed && mirrorCamera) {
      // Miroir fluide de la caméra (x -> -x, yaw -> -yaw) pour rester face au même atelier en symétrique
      camera.position.x = -camera.position.x;
      controller.state.yaw = -controller.state.yaw;
      camera.rotation.set(controller.state.pitch, controller.state.yaw, 0, 'YXZ');
      showToast(`Parcours ${currentParcours} activé (configuration symétrique)`);
    }
  }

  function updateTrajectoryDescription() {
    if (currentTrajectoryFilter === 'all' || currentTrajectoryFilter === 'none') {
      trajectoryInfo.classList.add('hidden');
      return;
    }
    const found = currentLayout.trajectories.find((t) => t.id === currentTrajectoryFilter);
    if (!found) {
      trajectoryInfo.classList.add('hidden');
      return;
    }
    trajectoryInfo.style.borderLeftColor = found.cssColor;
    trajectoryInfo.textContent = found.description;
    trajectoryInfo.classList.remove('hidden');
  }

  function setTrajectoryFilter(val) {
    currentTrajectoryFilter = val;
    selectTrajectory.value = val;
    sceneMgr.setTrajectoryFilter(val);
    minimap.setTrajectoryFilter(val);
    updateTrajectoryDescription();
    if (autoTour.active) {
      startAutoTour();
    }
  }

  function setSurface(cond, notify = true) {
    currentSurface = cond === 'humide' ? 'humide' : 'sec';
    btnSurfSec.classList.toggle('active', currentSurface === 'sec');
    btnSurfHumide.classList.toggle('active', currentSurface === 'humide');
    sceneMgr.setSurfaceCondition(currentSurface);
    minimap.setSurfaceCondition(currentSurface);
    if (notify) {
      showToast(
        currentSurface === 'humide'
          ? 'Piste humide — Arrêt freinage avant ligne C4 (19,65 m)'
          : 'Piste sèche — Arrêt freinage avant ligne C5 (15,75 m)'
      );
    }
  }

  function setWeather(weatherId, syncSurface = true, notify = true) {
    const preset = sceneMgr.setWeather(weatherId);
    currentWeather = preset.id;
    weatherButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.weather === currentWeather);
    });
    if (syncSurface && preset.recommendedSurface && preset.recommendedSurface !== currentSurface) {
      setSurface(preset.recommendedSurface, false);
    }
    if (notify) {
      showToast(`Météo : ${preset.label} — ${preset.description}`);
    }
  }

  function setHudHidden(hidden) {
    hudHidden = hidden;
    hud.classList.toggle('hidden', hudHidden);
    btnShowHud.classList.toggle('hidden', !hudHidden);
  }

  function toggleHelpModal(force) {
    const show = typeof force === 'boolean' ? force : helpModal.classList.contains('hidden');
    helpModal.classList.toggle('hidden', !show);
    if (show && document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  // --- BRANCHEMENT DES ÉVÉNEMENTS UI ---
  btnParcours1.addEventListener('click', () => setParcours(1, true));
  btnParcours2.addEventListener('click', () => setParcours(2, true));

  btnModeFreecam.addEventListener('click', () => controller.setMode('freecam'));
  btnModeRider.addEventListener('click', () => controller.setMode('rider'));
  if (btnTouchMode) {
    btnTouchMode.addEventListener('click', () => {
      controller.setMode(controller.state.mode === 'freecam' ? 'rider' : 'freecam');
    });
  }

  btnOpenDrawer.addEventListener('click', () => setDrawerOpen(true));
  btnCloseDrawer.addEventListener('click', () => setDrawerOpen(false));
  drawerBackdrop.addEventListener('click', () => setDrawerOpen(false));
  btnToggleMinimap.addEventListener('click', () => {
    setMinimapMobileOpen(!minimapCard.classList.contains('mobile-open'));
  });

  if (btnAutoTour) btnAutoTour.addEventListener('click', toggleAutoTour);
  if (btnQuickTour) btnQuickTour.addEventListener('click', toggleAutoTour);

  qualityButtons.forEach((btn) => {
    btn.addEventListener('click', () => setQualityMode(btn.dataset.quality, true));
  });

  if (btnShareView) {
    btnShareView.addEventListener('click', () => {
      const shareParams = new URLSearchParams();
      shareParams.set('parcours', String(currentParcours));
      shareParams.set('preset', String(currentPresetIdx));
      if (currentTrajectoryFilter !== 'all') shareParams.set('traj', currentTrajectoryFilter);
      if (currentSurface !== 'sec') shareParams.set('surface', currentSurface);
      if (currentWeather !== 'soleil') shareParams.set('weather', currentWeather);
      const url = `${window.location.origin}${window.location.pathname}?${shareParams.toString()}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(() => {
          showToast('Lien de cette vue copié dans le presse-papiers !');
        }).catch(() => {
          showToast(url);
        });
      } else {
        showToast(url);
      }
    });
  }

  btnSurfSec.addEventListener('click', () => setSurface('sec', true));
  btnSurfHumide.addEventListener('click', () => setSurface('humide', true));
  weatherButtons.forEach((btn) => {
    btn.addEventListener('click', () => setWeather(btn.dataset.weather, true, true));
  });

  selectTrajectory.addEventListener('change', (e) => setTrajectoryFilter(e.target.value));
  chkZones.addEventListener('change', (e) => sceneMgr.setZonesVisible(e.target.checked));
  chkMarkers.addEventListener('change', (e) => sceneMgr.setMarkersVisible(e.target.checked));

  sliderSpeed.addEventListener('input', (e) => controller.setSpeedKmh(Number(e.target.value)));
  speedChips.forEach((chip) => {
    chip.addEventListener('click', () => controller.setSpeedKmh(Number(chip.dataset.speed)));
  });

  btnPointerLock.addEventListener('click', () => controller.togglePointerLock());
  btnHideHud.addEventListener('click', () => setHudHidden(true));
  btnShowHud.addEventListener('click', () => setHudHidden(false));

  btnHelp.addEventListener('click', () => toggleHelpModal(true));
  btnGamepadStatus.addEventListener('click', () => toggleHelpModal(true));
  btnCloseHelp.addEventListener('click', () => toggleHelpModal(false));
  btnCloseHelpOk.addEventListener('click', () => toggleHelpModal(false));
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) toggleHelpModal(false);
  });

  sliderGpSens.addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    controller.state.gamepadLookSensitivity = v;
    lblGpSens.textContent = v.toFixed(1);
  });

  sliderMouseSens.addEventListener('input', (e) => {
    const v = parseFloat(e.target.value);
    controller.state.mouseSensitivity = 0.0024 * v;
    lblMouseSens.textContent = v.toFixed(1);
  });

  chkInvertY.addEventListener('change', (e) => {
    controller.state.invertY = e.target.checked;
  });

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (!isCompactViewport()) {
      setDrawerOpen(false);
    }
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    handleResize();
    setTimeout(handleResize, 150);
  });

  function updateHudReadout() {
    if (hudHidden) return;
    if (minimapCard.offsetParent !== null) {
      minimap.render(camera.position, controller.state.yaw);
    }

    const spd = Math.round(controller.state.currentSpeedKmh);
    teleSpeed.innerHTML = `${spd} <small>km/h</small>`;
    teleSpeed.classList.toggle('speed-40', spd >= 38 && spd < 48);
    teleSpeed.classList.toggle('speed-50', spd >= 48);

    const s = -camera.position.z;
    const x = camera.position.x;
    const y = camera.position.y;
    teleDist.innerHTML = `${s.toFixed(1).replace('.', ',')} <small>/ 130 m</small>`;
    const signX = x >= 0 ? '+' : '';
    teleCoords.textContent = `${signX}${x.toFixed(2).replace('.', ',')} m • ${y.toFixed(2).replace('.', ',')} m`;
    teleZone.textContent = Data.getZoneName(s, x);
  }

  // --- DÉMARRAGE INITIAL (supporte ?parcours=2&preset=5&traj=all&surface=humide&weather=hiver&touch=1&quality=eco) ---
  const params = new URLSearchParams(window.location.search);
  const initParcours = params.get('parcours') === '2' ? 2 : 1;
  const initPreset = Math.max(0, Math.min(6, parseInt(params.get('preset') || '0', 10) || 0));
  const initTraj = params.get('traj');
  const initSurf = params.get('surface');
  const initWeather = params.get('weather');
  const initQuality = params.get('quality');
  if (params.get('touch') === '1') {
    document.body.classList.add('touch-ui');
  }

  setParcours(initParcours, false);
  if (initTraj && TRAJ_CYCLE.includes(initTraj)) {
    setTrajectoryFilter(initTraj);
  }
  if (initWeather && WEATHER_CYCLE.includes(initWeather)) {
    setWeather(initWeather, !initSurf, false);
  } else {
    setWeather('soleil', false, false);
  }
  if (initSurf === 'humide' || initSurf === 'sec') {
    setSurface(initSurf, false);
  }
  setQualityMode(initQuality || 'auto', false);
  syncTouchModeUI(controller.state.mode);
  controller.setSpeedKmh(25);
  jumpToPreset(initPreset);
  if (params.get('tour') === '1') {
    startAutoTour();
  }
  if (params.get('drawer') === '1' && isCompactViewport()) {
    setDrawerOpen(true);
  }
  if (params.get('minimap') === '1' && isCompactViewport()) {
    setMinimapMobileOpen(true);
  }
  if (params.get('hud') === '0') {
    setHudHidden(true);
    btnShowHud.classList.add('hidden');
  }
  // Masque le toast initial au chargement pour garder la vue propre
  toastEl.classList.add('hidden');
  updateHudReadout();

  // --- BOUCLE D'ANIMATION PRINCIPALE ---
  let lastTime = performance.now();
  let hudTick = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.max(0, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;

    if (autoTour.active) {
      controller.update(dt);
      updateAutoTour(dt);
    } else {
      controller.update(dt);
    }
    sceneMgr.update(dt, camera.position);
    renderer.render(scene, camera);

    // Mise à jour fluide minimap + télémétrie (~30 Hz)
    hudTick += dt;
    if (hudTick >= 0.033) {
      hudTick = 0;
      updateHudReadout();
    }
  }

  requestAnimationFrame(animate);
})();
