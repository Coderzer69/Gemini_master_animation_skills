import * as THREE from 'three';

const _v = new THREE.Vector3();
export function project3D(worldPos, camera, W = 720, H = 1280) {
  camera.aspect = W / H;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  _v.copy(worldPos).project(camera);
  return {
    x: (_v.x * 0.5 + 0.5) * W,
    y: (-_v.y * 0.5 + 0.5) * H,
    z: _v.z,
  };
}

export function drawTopBadge(ctx, tag, title, accent = '#00E5FF', alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const cx = 360, y = 166;
  ctx.font = '800 18px Cap, sans-serif';
  const full = tag ? `${tag}  •  ${title}` : title;
  const tw = ctx.measureText(full).width;
  const pw = Math.min(600, tw + 46);
  const ph = 44;

  ctx.fillStyle = 'rgba(10, 15, 24, 0.84)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(cx - pw / 2, y - ph / 2, pw, ph, 23);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = 'middle';
  if (tag) {
    const tagW = ctx.measureText(tag).width;
    const sepW = ctx.measureText('  •  ').width;
    const titleW = ctx.measureText(title).width;
    const startX = cx - (tagW + sepW + titleW) / 2;
    ctx.textAlign = 'left';
    ctx.fillStyle = accent;
    ctx.fillText(tag, startX, y + 1);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillText('  •  ', startX + tagW, y + 1);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(title, startX + tagW + sepW, y + 1);
  } else {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(title, cx, y + 1);
  }
  ctx.restore();
}

export function drawPill(ctx, cx, y, text, accent = '#FFD60A', alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 18px Cap, sans-serif';
  const w = ctx.measureText(text).width + 30;
  ctx.fillStyle = 'rgba(10, 15, 24, 0.86)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(cx - w / 2, y - 19, w, 38, 19);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 1);
  ctx.restore();
}

export function drawWarningVignette(ctx, t, alpha = 1) {
  if (alpha <= 0.01) return;
  const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * 7.5));
  ctx.save();
  const g = ctx.createRadialGradient(360, 640, 220, 360, 640, 740);
  g.addColorStop(0, 'rgba(255, 59, 48, 0)');
  g.addColorStop(1, `rgba(255, 45, 38, ${(0.38 * alpha * pulse).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 720, 1280);
  ctx.restore();
}

export function drawSplitChrome(ctx, splitX, leftLabel, rightLabel, leftAccent = '#FF3B30', rightAccent = '#00E5FF') {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(splitX, 0);
  ctx.lineTo(splitX, 1280);
  ctx.stroke();

  if (leftLabel) drawPill(ctx, splitX * 0.5, 166, leftLabel, leftAccent, 1);
  if (rightLabel) drawPill(ctx, splitX + (720 - splitX) * 0.5, 166, rightLabel, rightAccent, 1);
  ctx.restore();
}

export function drawCaliperHud(ctx, p1, p2, alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = (p1.y + p2.y) * 0.5;
  ctx.strokeStyle = '#00E5FF';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(p1.x, y - 34); ctx.lineTo(p1.x, y + 12);
  ctx.moveTo(p2.x, y - 34); ctx.lineTo(p2.x, y + 12);
  ctx.moveTo(p1.x, y - 12); ctx.lineTo(p2.x, y - 12);
  ctx.stroke();

  // Arrows
  ctx.fillStyle = '#00E5FF';
  ctx.beginPath();
  ctx.moveTo(p1.x, y - 12); ctx.lineTo(p1.x + 12, y - 18); ctx.lineTo(p1.x + 12, y - 6); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p2.x, y - 12); ctx.lineTo(p2.x - 12, y - 18); ctx.lineTo(p2.x - 12, y - 6); ctx.closePath(); ctx.fill();

  const pillX = Math.max(175, Math.min(545, (p1.x + p2.x) * 0.5));
  drawPill(ctx, pillX, y - 54, '3.0 CM GAP  •  BEVELED EDGES', '#00E5FF', alpha);
  ctx.restore();
}

export function drawTelemetryHud(ctx, speedKmh, label, accent = '#FFD60A', alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  const x = 360, y = 248, w = 360, h = 64;
  ctx.fillStyle = 'rgba(10, 15, 24, 0.85)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - h / 2, w, h, 18);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 28px Cap, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(`${Math.round(speedKmh)} KM/H`, x, y - 10);
  ctx.font = '700 15px Cap, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(label, x, y + 16);
  ctx.restore();
}
