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
  const cx = 360, y = 168;
  ctx.font = '800 20px Cap, sans-serif';
  const full = tag ? `${tag}  •  ${title}` : title;
  const tw = ctx.measureText(full).width;
  const pw = Math.min(590, tw + 52);
  const ph = 46;

  ctx.fillStyle = 'rgba(12, 16, 26, 0.80)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(cx - pw / 2, y - ph / 2, pw, ph, 23);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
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
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(title, cx, y + 1);
  }
  ctx.restore();
}

export function drawSplitChrome(ctx, splitX, leftLabel, rightLabel, xStamp = 0) {
  ctx.save();
  // Vertical glowing divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(splitX, 0);
  ctx.lineTo(splitX, 1280);
  ctx.stroke();

  // Subtle dark gradient at top for pill legibility
  const drawPill = (cx, y, text, bg, border, col) => {
    ctx.font = '800 20px Cap, sans-serif';
    const w = ctx.measureText(text).width + 34;
    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, y - 20, w, 40, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, y + 1);
  };

  if (leftLabel) drawPill(splitX * 0.5, 168, leftLabel, 'rgba(30, 12, 20, 0.82)', '#FF3B30', '#FF6B6B');
  if (rightLabel) drawPill(splitX + (720 - splitX) * 0.5, 168, rightLabel, 'rgba(12, 22, 30, 0.82)', '#00E5FF', '#00E5FF');

  // Red "X" stamp over left half
  if (xStamp > 0.01) {
    const p = Math.min(1, xStamp);
    const sc = p < 0.3 ? 1.85 - 0.85 * (p / 0.3) : 1.0 + Math.sin((p - 0.3) * 14) * 0.04 * (1 - p);
    ctx.save();
    ctx.translate(splitX * 0.5, 500);
    ctx.scale(sc, sc);
    ctx.globalAlpha = Math.min(1, p * 2.5);

    // Subtle red tint over left panel
    ctx.fillStyle = 'rgba(255, 30, 50, 0.16)';
    ctx.fillRect(-splitX * 0.5, -500, splitX, 1280);

    // Bold stamp circle + X
    ctx.strokeStyle = '#FF3B30';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(255, 59, 48, 0.75)';
    ctx.shadowBlur = 24;
    const r = 92;
    ctx.beginPath();
    ctx.moveTo(-r, -r); ctx.lineTo(r, r);
    ctx.moveTo(r, -r); ctx.lineTo(-r, r);
    ctx.stroke();

    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 134, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

export function drawGlanceBadge(ctx, x, y, text, alpha = 1, accent = '#FFD60A') {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '800 18px Cap, sans-serif';
  const w = ctx.measureText(text).width + 28;
  ctx.fillStyle = 'rgba(12, 16, 26, 0.84)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - 18, w, 36, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
  ctx.restore();
}

export function drawOrbitHud(ctx, cx, cy, rx, ry, t, alpha = 1) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);

  for (let i = 0; i < 2; i++) {
    ctx.save();
    ctx.strokeStyle = i === 0 ? '#00E5FF' : '#FFD60A';
    ctx.lineWidth = i === 0 ? 3.5 : 2;
    ctx.setLineDash([16, 12]);
    ctx.lineDashOffset = -t * (i === 0 ? 55 : -40);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * (1 + i * 0.16), ry * (1 + i * 0.16), -0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Orbiting node dot
  const ang = t * 2.2;
  const nx = Math.cos(ang) * rx;
  const ny = Math.sin(ang) * ry;
  ctx.fillStyle = '#00E5FF';
  ctx.shadowColor = '#00E5FF';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(nx, ny, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.font = '800 17px Cap, sans-serif';
  ctx.fillStyle = '#00E5FF';
  ctx.textAlign = 'center';
  ctx.fillText('LOW-STAKES PROXIMITY ZONE', 0, ry + 34);
  ctx.restore();
}

export function drawThoughtBubble(ctx, bx, by, t, progress = 1) {
  if (progress <= 0.01) return;
  ctx.save();
  const sc = Math.min(1, progress * 1.15);
  ctx.globalAlpha = Math.min(1, progress * 1.4);

  // Trail dots rising from head toward bubble
  const dots = [
    { dx: -18, dy: 120, r: 7 },
    { dx: -8, dy: 92, r: 11 },
  ];
  for (const d of dots) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.arc(bx + d.dx, by + d.dy, d.r * sc, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.translate(bx, by);
  ctx.scale(sc, sc);

  // Translucent frosted cloud/card bubble
  ctx.fillStyle = 'rgba(24, 30, 48, 0.82)';
  ctx.strokeStyle = 'rgba(255, 214, 10, 0.88)';
  ctx.lineWidth = 3;
  ctx.shadowColor = 'rgba(255, 214, 10, 0.35)';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.roundRect(-146, -74, 318, 148, 34);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Glowing golden bookmark ribbon inside thought bubble
  ctx.save();
  ctx.translate(-92, -34);
  const pulse = 1 + 0.06 * Math.sin(t * 6);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#FFD60A';
  ctx.shadowColor = '#FFD60A';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.moveTo(-18, -26);
  ctx.lineTo(18, -26);
  ctx.lineTo(18, 34);
  ctx.lineTo(0, 18);
  ctx.lineTo(-18, 34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Memory text snippets
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFD60A';
  ctx.font = '800 17px Cap, sans-serif';
  ctx.fillText('SAVED DETAIL', -54, -36);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 18px Cap, sans-serif';
  ctx.fillText('♪ Offhand song', -54, -4);
  ctx.fillStyle = '#8BE9FD';
  ctx.fillText('★ Tough week check-in', -54, 26);

  // Twinkling sparkles around the bookmark
  for (let i = 0; i < 4; i++) {
    const a = t * 2.5 + i * 1.57;
    const sx = -92 + Math.cos(a) * 34;
    const sy = -32 + Math.sin(a) * 30;
    const r = 3 + 2.5 * Math.abs(Math.sin(t * 5 + i));
    ctx.fillStyle = '#FFF5B8';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawSightlineHud(ctx, p0, p1, progress = 1, t = 0) {
  if (progress <= 0.01) return;
  ctx.save();
  const curX = p0.x + (p1.x - p0.x) * progress;
  const curY = p0.y + (p1.y - p0.y) * progress;

  // Outer glow cyan beam
  ctx.strokeStyle = 'rgba(0, 229, 255, 0.35)';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(curX, curY);
  ctx.stroke();

  // Crisp core dashed cyan sightline
  ctx.strokeStyle = '#00E5FF';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 8]);
  ctx.lineDashOffset = -t * 70;
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(curX, curY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Eye origin node
  ctx.fillStyle = '#00E5FF';
  ctx.beginPath();
  ctx.arc(p0.x, p0.y, 7, 0, Math.PI * 2);
  ctx.fill();

  // Target lock reticle on Alex once beam connects
  if (progress > 0.7) {
    const k = Math.min(1, (progress - 0.7) / 0.3);
    ctx.save();
    ctx.translate(p1.x, p1.y);
    ctx.globalAlpha = k;
    const rad = 46 - 8 * k + Math.sin(t * 8) * 2;
    ctx.strokeStyle = '#00E5FF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.stroke();

    // Label pill above target (clamped inside safe margins)
    ctx.font = '800 17px Cap, sans-serif';
    const lbl = 'CHECKS YOUR REACTION 1ST';
    const w = ctx.measureText(lbl).width + 24;
    const pillX = Math.max(-p1.x + 28 + w / 2, Math.min(720 - 28 - w / 2 - p1.x, 0));
    ctx.fillStyle = 'rgba(6, 20, 32, 0.90)';
    ctx.beginPath();
    ctx.roundRect(pillX - w / 2, -rad - 44, w, 30, 15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#00E5FF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, pillX, -rad - 28);
    ctx.restore();
  }
  ctx.restore();
}

export function drawCheckmarksAndRule(ctx, numChecks, ruleAlpha, t) {
  ctx.save();
  // Three glowing checkmarks neatly grouped in upper-center safe area
  const labels = ['ORBIT', 'MEMORY', 'GLANCE'];
  for (let i = 0; i < 3; i++) {
    const lit = numChecks > i;
    const cx = 250 + i * 110;
    const cy = 236;
    const p = lit ? Math.min(1, (numChecks - i) * 3) : 0;
    const sc = lit ? 1 + 0.12 * Math.sin(p * Math.PI) : 0.9;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc, sc);
    ctx.fillStyle = lit ? 'rgba(0, 229, 255, 0.22)' : 'rgba(18, 24, 36, 0.55)';
    ctx.strokeStyle = lit ? '#00E5FF' : 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3.2;
    if (lit) {
      ctx.shadowColor = '#00E5FF';
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    ctx.arc(0, 0, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (lit) {
      ctx.strokeStyle = '#FFD60A';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-12, 2);
      ctx.lineTo(-3, 12);
      ctx.lineTo(14, -11);
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.font = '800 14px Cap, sans-serif';
    ctx.fillStyle = lit ? '#FFFFFF' : 'rgba(255,255,255,0.45)';
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], 0, 50);
    ctx.restore();
  }

  // On-screen rule banner: 1 SIGN = FRIENDLY. 3+ SIGNS = YOUR MOVE.
  if (ruleAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = ruleAlpha;
    const bw = 590, bh = 116;
    const x = 360 - bw / 2, y = 695;
    ctx.fillStyle = 'rgba(10, 14, 24, 0.88)';
    ctx.strokeStyle = '#FFD60A';
    ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 22);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 25px Cap, sans-serif';
    ctx.fillStyle = '#CBD5E1';
    ctx.fillText('1 SIGN  =  FRIENDLY.', 360, y + 38);

    ctx.font = '900 30px Cap, sans-serif';
    ctx.fillStyle = '#00E5FF';
    ctx.fillText('3+ SIGNS  =  YOUR MOVE.', 360, y + 80);
    ctx.restore();
  }
  ctx.restore();
}
