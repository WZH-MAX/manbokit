// 2D top-down arena minimap matching RoverKit's bottom-left 196x196 canvas overlay.

export function drawMinimap(canvas, { dogX, dogZ, dogYaw, obstacles, arenaHalfSize }) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#f8f5ea';
  ctx.fillRect(0, 0, w, h);

  // Subtle grid
  ctx.strokeStyle = '#e4dfd1';
  ctx.lineWidth = 1;
  const step = w / 8;
  for (let i = 1; i < 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, 0);
    ctx.lineTo(i * step, h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * step);
    ctx.lineTo(w, i * step);
    ctx.stroke();
  }

  const toPx = (v) => ((v + arenaHalfSize) / (arenaHalfSize * 2)) * w;

  // Obstacles
  for (const obs of obstacles) {
    const px = toPx(obs.x);
    const pz = toPx(obs.z);
    ctx.fillStyle = obs.color || '#d59f63';
    if (obs.kind === 'cylinder') {
      const r = (obs.r / (arenaHalfSize * 2)) * w;
      ctx.beginPath();
      ctx.arc(px, pz, Math.max(4, r), 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bw = (obs.w / (arenaHalfSize * 2)) * w;
      const bd = (obs.d / (arenaHalfSize * 2)) * h;
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-(obs.rot || 0));
      ctx.fillRect(-bw / 2, -bd / 2, bw, bd);
      ctx.restore();
    }
  }

  // Robot dog marker + heading
  const dx = toPx(dogX);
  const dz = toPx(dogZ);
  ctx.save();
  ctx.translate(dx, dz);
  // In world: forward is +Z when yaw = 0, and +X when yaw = +PI/2 -> canvas +Y is +Z, +X is +X
  ctx.rotate(-dogYaw);

  // Ultrasonic cone hint
  ctx.fillStyle = 'rgba(235, 112, 82, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(-10, 26);
  ctx.lineTo(10, 26);
  ctx.closePath();
  ctx.fill();

  // Dog body
  ctx.fillStyle = '#1e3a5c';
  ctx.beginPath();
  ctx.roundRect(-6, -8, 12, 16, 3);
  ctx.fill();

  // Amber head tip
  ctx.fillStyle = '#fdd062';
  ctx.beginPath();
  ctx.arc(0, 6, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
