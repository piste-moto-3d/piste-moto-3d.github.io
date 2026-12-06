/**
 * Contrôleur caméra Freecam 3D / Vue Motard (1,55 m)
 * Support complet Clavier (AZERTY & QWERTY + Flèches), Souris (Glisser ou Pointer Lock),
 * et Manette (HTML5 Gamepad API : Xbox, PlayStation, générique).
 */

window.PlateauControls = (function () {
  const SPEED_PRESETS_KMH = [6, 18, 40, 50, 90];

  function createCameraController(camera, domElement, callbacks = {}) {
    camera.rotation.order = 'YXZ';

    const state = {
      mode: 'freecam', // 'freecam' | 'rider'
      speedKmh: 25,
      mouseSensitivity: 0.0024,
      gamepadLookSensitivity: 2.3,
      gamepadDeadzone: 0.12,
      invertY: false,
      pointerLocked: false,
      dragging: false,
      yaw: 0,
      pitch: 0,
      velocity: new THREE.Vector3(),
      currentSpeedKmh: 0,
      gamepadConnected: false,
      gamepadName: '',
    };

    const keys = {};
    const prevGamepadButtons = {};

    // Helpers d'orientation
    function setPose(posWorld, lookAtWorld) {
      camera.position.copy(posWorld);
      if (state.mode === 'rider') {
        camera.position.y = window.PlateauData.TRACK.riderEyeHeight;
      }
      camera.lookAt(lookAtWorld);
      const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
      state.yaw = euler.y;
      state.pitch = Math.max(-Math.PI * 0.48, Math.min(Math.PI * 0.48, euler.x));
      state.velocity.set(0, 0, 0);
      applyEuler();
    }

    function applyEuler() {
      camera.rotation.set(state.pitch, state.yaw, 0, 'YXZ');
    }

    function setMode(newMode) {
      state.mode = newMode === 'rider' ? 'rider' : 'freecam';
      if (state.mode === 'rider') {
        camera.position.y = window.PlateauData.TRACK.riderEyeHeight;
        state.pitch = Math.max(-0.45, Math.min(0.45, state.pitch));
        applyEuler();
      }
      if (callbacks.onModeChange) callbacks.onModeChange(state.mode);
    }

    function setSpeedKmh(val) {
      state.speedKmh = Math.max(3, Math.min(120, Math.round(val)));
      if (callbacks.onSpeedChange) callbacks.onSpeedChange(state.speedKmh);
    }

    function cycleSpeedPreset(dir) {
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let i = 0; i < SPEED_PRESETS_KMH.length; i++) {
        const d = Math.abs(SPEED_PRESETS_KMH[i] - state.speedKmh);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      const nextIdx = Math.max(0, Math.min(SPEED_PRESETS_KMH.length - 1, bestIdx + dir));
      setSpeedKmh(SPEED_PRESETS_KMH[nextIdx]);
    }

    // --- ÉVÉNEMENTS CLAVIER ---
    function isTypingInUI(e) {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    }

    function onKeyDown(e) {
      if (isTypingInUI(e)) return;
      keys[e.code] = true;

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
      }
      if (callbacks.onKeyShortcut && !e.repeat) {
        callbacks.onKeyShortcut(e.code, e);
      }
    }

    function onKeyUp(e) {
      keys[e.code] = false;
    }

    function onWindowBlur() {
      Object.keys(keys).forEach((k) => (keys[k] = false));
      state.dragging = false;
    }

    // --- ÉVÉNEMENTS SOURIS ---
    let lastMouseX = 0;
    let lastMouseY = 0;

    function onMouseDown(e) {
      if (e.button !== 0 && e.button !== 2) return;
      if (state.pointerLocked) return;
      state.dragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }

    function onMouseUp() {
      state.dragging = false;
    }

    function onMouseMove(e) {
      let dx = 0;
      let dy = 0;
      if (state.pointerLocked) {
        dx = e.movementX || 0;
        dy = e.movementY || 0;
      } else if (state.dragging) {
        dx = e.clientX - lastMouseX;
        dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
      } else {
        return;
      }

      const ySign = state.invertY ? 1 : -1;
      state.yaw -= dx * state.mouseSensitivity;
      state.pitch += dy * state.mouseSensitivity * ySign;
      const limit = state.mode === 'rider' ? 0.65 : Math.PI * 0.48;
      state.pitch = Math.max(-limit, Math.min(limit, state.pitch));
      applyEuler();
    }

    function onWheel(e) {
      e.preventDefault();
      const step = state.speedKmh >= 40 ? 5 : 2;
      setSpeedKmh(state.speedKmh + (e.deltaY < 0 ? step : -step));
    }

    function onDblClick() {
      togglePointerLock();
    }

    function togglePointerLock() {
      if (document.pointerLockElement === domElement) {
        document.exitPointerLock();
      } else if (domElement.requestPointerLock) {
        domElement.requestPointerLock();
      }
    }

    function onPointerLockChange() {
      state.pointerLocked = document.pointerLockElement === domElement;
      if (callbacks.onPointerLockChange) callbacks.onPointerLockChange(state.pointerLocked);
    }

    // --- SUPPORT TACTILE MULTI-TOUCH (Mobile & Tablette) ---
    let lookTouchId = null;
    let touchX = 0;
    let touchY = 0;
    let joyTouchId = null;
    let joyOriginX = 0;
    let joyOriginY = 0;
    let joyMoveX = 0;
    let joyMoveY = 0;
    let touchUpHold = 0;
    let touchDownHold = 0;

    function onTouchStart(e) {
      if (lookTouchId !== null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyTouchId) continue;
        lookTouchId = t.identifier;
        touchX = t.clientX;
        touchY = t.clientY;
        break;
      }
    }

    function onTouchMove(e) {
      if (lookTouchId === null) return;
      for (let i = 0; i < e.touches.length; i++) {
        const t = e.touches[i];
        if (t.identifier === lookTouchId) {
          e.preventDefault();
          const dx = t.clientX - touchX;
          const dy = t.clientY - touchY;
          touchX = t.clientX;
          touchY = t.clientY;
          const ySign = state.invertY ? 1 : -1;
          state.yaw -= dx * state.mouseSensitivity * 1.55;
          state.pitch += dy * state.mouseSensitivity * 1.45 * ySign;
          const limit = state.mode === 'rider' ? 0.65 : Math.PI * 0.48;
          state.pitch = Math.max(-limit, Math.min(limit, state.pitch));
          applyEuler();
          break;
        }
      }
    }

    function onTouchEnd(e) {
      if (lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === lookTouchId) {
          lookTouchId = null;
          break;
        }
      }
    }

    function attachTouchUI({ joystickEl, knobEl, btnUp, btnDown }) {
      if (joystickEl && knobEl) {
        const maxRadius = () => Math.max(28, joystickEl.clientWidth * 0.34);

        const updateKnob = (clientX, clientY) => {
          const maxR = maxRadius();
          let dx = clientX - joyOriginX;
          let dy = clientY - joyOriginY;
          const dist = Math.hypot(dx, dy);
          if (dist > maxR) {
            dx = (dx / dist) * maxR;
            dy = (dy / dist) * maxR;
          }
          knobEl.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
          joyMoveX = applyDeadzone(dx / maxR, 0.12);
          joyMoveY = applyDeadzone(-dy / maxR, 0.12);
        };

        const resetJoy = () => {
          joyTouchId = null;
          joyMoveX = 0;
          joyMoveY = 0;
          knobEl.style.transform = 'translate(0px, 0px)';
          joystickEl.classList.remove('active');
        };

        joystickEl.addEventListener('touchstart', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (joyTouchId !== null) return;
          const t = e.changedTouches[0];
          if (!t) return;
          joyTouchId = t.identifier;
          const rect = joystickEl.getBoundingClientRect();
          joyOriginX = rect.left + rect.width * 0.5;
          joyOriginY = rect.top + rect.height * 0.5;
          joystickEl.classList.add('active');
          updateKnob(t.clientX, t.clientY);
        }, { passive: false });

        joystickEl.addEventListener('touchmove', (e) => {
          if (joyTouchId === null) return;
          for (let i = 0; i < e.touches.length; i++) {
            const t = e.touches[i];
            if (t.identifier === joyTouchId) {
              e.preventDefault();
              e.stopPropagation();
              updateKnob(t.clientX, t.clientY);
              break;
            }
          }
        }, { passive: false });

        const endJoy = (e) => {
          if (joyTouchId === null) return;
          for (let i = 0; i < e.changedTouches.length; i++) {
            if (e.changedTouches[i].identifier === joyTouchId) {
              e.preventDefault();
              resetJoy();
              break;
            }
          }
        };
        joystickEl.addEventListener('touchend', endJoy, { passive: false });
        joystickEl.addEventListener('touchcancel', endJoy, { passive: false });
      }

      const bindHoldBtn = (el, onChange) => {
        if (!el) return;
        const start = (e) => {
          e.preventDefault();
          e.stopPropagation();
          el.classList.add('active');
          onChange(1);
        };
        const stop = (e) => {
          if (e) e.preventDefault();
          el.classList.remove('active');
          onChange(0);
        };
        el.addEventListener('touchstart', start, { passive: false });
        el.addEventListener('touchend', stop, { passive: false });
        el.addEventListener('touchcancel', stop, { passive: false });
        el.addEventListener('mousedown', start);
        window.addEventListener('mouseup', () => {
          el.classList.remove('active');
          onChange(0);
        });
      };

      bindHoldBtn(btnUp, (v) => { touchUpHold = v; });
      bindHoldBtn(btnDown, (v) => { touchDownHold = v; });
    }

    // --- ÉVÉNEMENTS MANETTE (HTML5 Gamepad API) ---
    function applyDeadzone(val, dz) {
      if (Math.abs(val) < dz) return 0;
      const sign = Math.sign(val);
      const norm = (Math.abs(val) - dz) / (1 - dz);
      // Courbe douce quadratique-linéaire pour grande précision au lent + réactivité au rapide
      return sign * (norm * 0.45 + norm * norm * 0.55);
    }

    function readActiveGamepad() {
      if (!navigator.getGamepads) return null;
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) return pads[i];
      }
      return null;
    }

    function checkGamepadButtonEdge(gp, index) {
      const pressed = !!(gp.buttons[index] && gp.buttons[index].pressed);
      const wasPressed = !!prevGamepadButtons[index];
      prevGamepadButtons[index] = pressed;
      return pressed && !wasPressed;
    }

    function onGamepadConnected(e) {
      state.gamepadConnected = true;
      state.gamepadName = e.gamepad.id || 'Manette détectée';
      if (callbacks.onGamepadChange) callbacks.onGamepadChange(true, state.gamepadName);
    }

    function onGamepadDisconnected() {
      const stillActive = readActiveGamepad();
      state.gamepadConnected = !!stillActive;
      state.gamepadName = stillActive ? stillActive.id : '';
      if (callbacks.onGamepadChange) callbacks.onGamepadChange(state.gamepadConnected, state.gamepadName);
    }

    // Attache des listeners
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    domElement.addEventListener('wheel', onWheel, { passive: false });
    domElement.addEventListener('dblclick', onDblClick);
    domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', onPointerLockChange);
    domElement.addEventListener('touchstart', onTouchStart, { passive: true });
    domElement.addEventListener('touchmove', onTouchMove, { passive: false });
    domElement.addEventListener('touchend', onTouchEnd, { passive: true });
    domElement.addEventListener('touchcancel', onTouchEnd, { passive: true });
    window.addEventListener('gamepadconnected', onGamepadConnected);
    window.addEventListener('gamepaddisconnected', onGamepadDisconnected);

    // Vecteurs réutilisés à chaque frame
    const forward = new THREE.Vector3();
    const right = new THREE.Vector3();
    const moveDir = new THREE.Vector3();
    const prevPos = new THREE.Vector3();

    function update(dt) {
      prevPos.copy(camera.position);

      let inputForward = 0;
      let inputRight = 0;
      let inputUp = 0;
      let speedMultiplier = 1.0;

      // 1. Clavier (AZERTY ZQSD + QWERTY WASD + Flèches)
      if (keys['KeyW'] || keys['ArrowUp']) inputForward += 1;
      if (keys['KeyS'] || keys['ArrowDown']) inputForward -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) inputRight += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) inputRight -= 1;

      if (state.mode === 'freecam') {
        if (keys['Space'] || keys['KeyE']) inputUp += 1;
        if (keys['ControlLeft'] || keys['ControlRight'] || keys['KeyX']) inputUp -= 1;
      }

      if (keys['ShiftLeft'] || keys['ShiftRight']) speedMultiplier *= 2.0;
      if (keys['AltLeft']) speedMultiplier *= 0.35;

      // 1b. Joystick & boutons tactiles mobiles
      inputRight += joyMoveX;
      inputForward += joyMoveY;
      if (state.mode === 'freecam') {
        inputUp += touchUpHold - touchDownHold;
      }

      // 2. Manette (polling temps réel)
      const gp = readActiveGamepad();
      if (gp) {
        if (!state.gamepadConnected) {
          state.gamepadConnected = true;
          state.gamepadName = gp.id || 'Manette';
          if (callbacks.onGamepadChange) callbacks.onGamepadChange(true, state.gamepadName);
        }

        const dz = state.gamepadDeadzone;
        const lx = applyDeadzone(gp.axes[0] || 0, dz);
        const ly = applyDeadzone(gp.axes[1] || 0, dz);
        const rx = applyDeadzone(gp.axes[2] || 0, dz);
        const ry = applyDeadzone(gp.axes[3] || 0, dz);

        // Stick gauche : déplacement
        inputRight += lx;
        inputForward -= ly;

        // Stick droit : rotation caméra
        if (rx !== 0 || ry !== 0) {
          const ySign = state.invertY ? 1 : -1;
          state.yaw -= rx * state.gamepadLookSensitivity * dt;
          state.pitch += ry * state.gamepadLookSensitivity * 0.85 * dt * ySign;
          const limit = state.mode === 'rider' ? 0.65 : Math.PI * 0.48;
          state.pitch = Math.max(-limit, Math.min(limit, state.pitch));
          applyEuler();
        }

        // Gâchettes analogiques LT (6) & RT (7)
        const lt = gp.buttons[6] ? gp.buttons[6].value : 0;
        const rt = gp.buttons[7] ? gp.buttons[7].value : 0;

        if (state.mode === 'freecam') {
          if (rt > 0.05) inputUp += rt;
          if (lt > 0.05) inputUp -= lt;
        } else {
          // En Vue Motard : RT accélère (jusqu'à x2), LT ralentit (jusqu'à x0.25)
          if (rt > 0.05) speedMultiplier *= 1 + rt * 1.1;
          if (lt > 0.05) speedMultiplier *= Math.max(0.22, 1 - lt * 0.78);
        }

        // Boutons sur front montant
        if (checkGamepadButtonEdge(gp, 4)) cycleSpeedPreset(-1); // LB / L1
        if (checkGamepadButtonEdge(gp, 5)) cycleSpeedPreset(+1); // RB / R1
        if (checkGamepadButtonEdge(gp, 3)) setMode(state.mode === 'freecam' ? 'rider' : 'freecam'); // Y / Triangle
        if (checkGamepadButtonEdge(gp, 2) && callbacks.onCycleTrajectory) callbacks.onCycleTrajectory(); // X / Carré
        if (checkGamepadButtonEdge(gp, 1) && callbacks.onResetCamera) callbacks.onResetCamera(); // B / Rond
        if (checkGamepadButtonEdge(gp, 0)) {
          // A / Croix : recentre l'horizon en Vue Motard
          if (state.mode === 'rider') {
            state.pitch = 0;
            applyEuler();
          }
        }
        if ((checkGamepadButtonEdge(gp, 8) || checkGamepadButtonEdge(gp, 9)) && callbacks.onToggleParcours) {
          callbacks.onToggleParcours(); // Select / Start
        }
        if (checkGamepadButtonEdge(gp, 12) && callbacks.onCycleWeather) callbacks.onCycleWeather(-1); // D-Pad Haut
        if (checkGamepadButtonEdge(gp, 13) && callbacks.onCycleWeather) callbacks.onCycleWeather(+1); // D-Pad Bas
        if (checkGamepadButtonEdge(gp, 14) && callbacks.onCyclePreset) callbacks.onCyclePreset(-1); // D-Pad Gauche
        if (checkGamepadButtonEdge(gp, 15) && callbacks.onCyclePreset) callbacks.onCyclePreset(+1); // D-Pad Droite
      } else if (state.gamepadConnected) {
        state.gamepadConnected = false;
        state.gamepadName = '';
        if (callbacks.onGamepadChange) callbacks.onGamepadChange(false, '');
      }

      // Signale une reprise en main manuelle (coupe la visite guidée si active)
      if ((Math.abs(inputForward) > 0.05 || Math.abs(inputRight) > 0.05 || Math.abs(inputUp) > 0.05) && callbacks.onManualMove) {
        callbacks.onManualMove();
      }

      // 3. Calcul directionnel & intégration fluide
      if (state.mode === 'rider') {
        forward.set(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)).normalize();
        right.set(Math.cos(state.yaw), 0, -Math.sin(state.yaw)).normalize();
      } else {
        camera.getWorldDirection(forward).normalize();
        right.crossVectors(forward, camera.up).normalize();
      }

      moveDir.set(0, 0, 0);
      moveDir.addScaledVector(forward, inputForward);
      moveDir.addScaledVector(right, inputRight);
      if (state.mode === 'freecam') {
        moveDir.y += inputUp;
      }

      // Limiter la norme si diagonale clavier > 1 (préserve l'analogique < 1 de la manette)
      const mag = moveDir.length();
      if (mag > 1) moveDir.divideScalar(mag);

      // Conversion exacte km/h -> m/s
      const targetSpeedMs = (state.speedKmh / 3.6) * speedMultiplier;
      const targetVel = moveDir.multiplyScalar(targetSpeedMs);

      // Amortissement souple (réactif, sans à-coups)
      const smooth = 1 - Math.exp(-12 * dt);
      state.velocity.lerp(targetVel, smooth);

      camera.position.addScaledVector(state.velocity, dt);

      // Contraintes de sécurité (ne passe pas sous le bitume, reste dans le site)
      if (state.mode === 'rider') {
        camera.position.y = window.PlateauData.TRACK.riderEyeHeight;
      } else {
        camera.position.y = Math.max(0.30, Math.min(95.0, camera.position.y));
      }
      camera.position.x = Math.max(-45, Math.min(45, camera.position.x));
      camera.position.z = Math.max(-165, Math.min(35, camera.position.z));

      // Vitesse instantanée réelle en km/h
      const moved = camera.position.distanceTo(prevPos);
      const instKmh = dt > 0.0001 ? (moved / dt) * 3.6 : 0;
      state.currentSpeedKmh += (instKmh - state.currentSpeedKmh) * Math.min(1, dt * 10);
    }

    return {
      state,
      setPose,
      setMode,
      setSpeedKmh,
      cycleSpeedPreset,
      togglePointerLock,
      attachTouchUI,
      update,
    };
  }

  return { createCameraController, SPEED_PRESETS_KMH };
})();
