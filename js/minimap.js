/**
 * Minimap tactique 2D interactive (vue de dessus, Départ en bas -> 130 m en haut,
 * fidèle à l'orientation des fiches officielles Parcours 1 & Parcours 2).
 * Cliquer sur la minimap téléporte instantanément la caméra à cet endroit de la piste.
 */

window.PlateauMinimap = (function () {
  const { TRACK, TRANSVERSE_LINES } = window.PlateauData;

  function createMinimap(canvas, onTeleport) {
    const ctx = canvas.getContext('2d');
    const padX = 28;
    const padTop = 18;
    const padBottom = 18;

    let currentLayout = null;
    let trajectoryFilter = 'all';
    let surfaceCondition = 'sec';

    function trackToCanvas(s, x) {
      const innerW = canvas.width - padX * 2;
      const innerH = canvas.height - padTop - padBottom;
      const cx = padX + ((x + TRACK.halfWidth) / TRACK.width) * innerW;
      const cy = canvas.height - padBottom - (s / TRACK.length) * innerH;
      return [cx, cy];
    }

    function canvasToTrack(px, py) {
      const innerW = canvas.width - padX * 2;
      const innerH = canvas.height - padTop - padBottom;
      const xNorm = (px - padX) / innerW;
      const sNorm = (canvas.height - padBottom - py) / innerH;
      const x = Math.max(-5, Math.min(5, xNorm * TRACK.width - TRACK.halfWidth));
      const s = Math.max(-4, Math.min(134, sNorm * TRACK.length));
      return { s, x };
    }

    canvas.addEventListener('click', (e) => {
      if (!onTeleport) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const { s, x } = canvasToTrack(px, py);
      onTeleport(s, x);
    });

    function setLayout(layout) {
      currentLayout = layout;
    }

    function setTrajectoryFilter(filter) {
      trajectoryFilter = filter;
    }

    function setSurfaceCondition(cond) {
      surfaceCondition = cond;
    }

    function render(cameraPosWorld, cameraYaw) {
      const w = canvas.width;
      const h = canvas.height;

      // Fond ardoise sombre
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      // Rectangle piste 130 m × 6 m
      const [leftX, topY] = trackToCanvas(TRACK.length, -TRACK.halfWidth);
      const [rightX, botY] = trackToCanvas(0, TRACK.halfWidth);
      const trackW = rightX - leftX;
      const trackH = botY - topY;

      ctx.fillStyle = surfaceCondition === 'humide' ? '#1e293b' : '#27303f';
      ctx.fillRect(leftX, topY, trackW, trackH);

      // Axe central subtil
      ctx.save();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      const [midX] = trackToCanvas(0, 0);
      ctx.beginPath();
      ctx.moveTo(midX, topY);
      ctx.lineTo(midX, botY);
      ctx.stroke();
      ctx.restore();

      // Bordures réglementaires blanches
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(leftX, topY, trackW, trackH);

      // Lignes transversales C4, C5, C6, C7
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.font = '700 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      TRANSVERSE_LINES.forEach((line) => {
        const [, ly] = trackToCanvas(line.s, 0);
        const isHighlighted =
          (surfaceCondition === 'sec' && line.id === 'C5') ||
          (surfaceCondition === 'humide' && line.id === 'C4');
        ctx.strokeStyle = isHighlighted
          ? (surfaceCondition === 'humide' ? '#38bdf8' : '#fde047')
          : 'rgba(241, 245, 249, 0.72)';
        ctx.lineWidth = isHighlighted ? 1.8 : 1.1;
        ctx.beginPath();
        ctx.moveTo(leftX, ly);
        ctx.lineTo(rightX, ly);
        ctx.stroke();

        ctx.fillStyle = isHighlighted
          ? (surfaceCondition === 'humide' ? '#38bdf8' : '#fde047')
          : '#cbd5e1';
        ctx.fillText(line.id, leftX - 4, ly);
      });
      ctx.restore();

      if (currentLayout) {
        // Trajectoires actives
        if (trajectoryFilter !== 'none') {
          currentLayout.trajectories.forEach((traj) => {
            if (trajectoryFilter !== 'all' && trajectoryFilter !== traj.id) return;
            ctx.save();
            ctx.strokeStyle = traj.cssColor;
            ctx.lineWidth = 1.8;
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            traj.points.forEach(([s, x], idx) => {
              const [px, py] = trackToCanvas(s, x);
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
            ctx.restore();
          });
        }

        // 19 cônes orange
        ctx.fillStyle = '#ff6a1a';
        currentLayout.orangeCones.forEach((c) => {
          const [px, py] = trackToCanvas(c.s, c.x);
          ctx.beginPath();
          ctx.arc(px, py, 2.7, 0, Math.PI * 2);
          ctx.fill();
        });

        // 5 cônes bleus
        ctx.fillStyle = '#38bdf8';
        currentLayout.blueCones.forEach((c) => {
          const [px, py] = trackToCanvas(c.s, c.x);
          ctx.beginPath();
          ctx.arc(px, py, 3.1, 0, Math.PI * 2);
          ctx.fill();
        });

        // 4 piquets (carrés orange à liseré jaune)
        currentLayout.piquets.forEach((p) => {
          const [px, py] = trackToCanvas(p.s, p.x);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(px - 3, py - 3, 6, 6);
          ctx.fillStyle = '#ff5a14';
          ctx.fillRect(px - 2, py - 2, 4, 4);
        });
      }

      // Position caméra + cône de vision (FOV)
      const camS = -cameraPosWorld.z;
      const camX = cameraPosWorld.x;
      const [cx, cy] = trackToCanvas(camS, camX);
      const clampedX = Math.max(6, Math.min(w - 6, cx));
      const clampedY = Math.max(6, Math.min(h - 6, cy));

      // Direction horizontale de la caméra :
      // yaw = 0 regarde vers -Z (haut sur la minimap, angle canvas = -PI/2)
      const dirAngle = -Math.PI / 2 - cameraYaw;
      const fovHalf = 0.45;
      const coneLen = 22;

      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
      ctx.beginPath();
      ctx.moveTo(clampedX, clampedY);
      ctx.arc(clampedX, clampedY, coneLen, dirAngle - fovHalf, dirAngle + fovHalf);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ff6a1a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(clampedX, clampedY, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Mention discrète Départ / 130 m
      ctx.fillStyle = '#64748b';
      ctx.font = '600 9px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('130 m', w / 2, 10);
      ctx.fillText('DÉPART (0 m)', w / 2, h - 6);
    }

    return {
      setLayout,
      setTrajectoryFilter,
      setSurfaceCondition,
      render,
    };
  }

  return { createMinimap };
})();
