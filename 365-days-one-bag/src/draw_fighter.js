// Procedural 2D Skeletal Stick Fighters, Kinetic Chains, Anime Smears, Torn Wraps & Cold Breath
import { FLOOR_Y } from './draw_world.js';

function drawLimb(ctx, x0, y0, x1, y1, w0, w1, color, rimColor = null) {
  // Tapered ink-brush limb segment
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;

  if (rimColor) {
    ctx.fillStyle = rimColor;
    ctx.beginPath();
    ctx.moveTo(x0 + nx * (w0 + 2.5), y0 + ny * (w0 + 2.5));
    ctx.lineTo(x1 + nx * (w1 + 2), y1 + ny * (w1 + 2));
    ctx.lineTo(x1 - nx * (w1 + 1), y1 - ny * (w1 + 1));
    ctx.lineTo(x0 - nx * (w0 + 1), y0 - ny * (w0 + 1));
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
  ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
  ctx.arc(x1, y1, w1, Math.atan2(ny, nx), Math.atan2(-ny, -nx));
  ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
  ctx.arc(x0, y0, w0, Math.atan2(-ny, -nx), Math.atan2(ny, nx));
  ctx.closePath();
  ctx.fill();
}

function solve2Bone(sx, sy, tx, ty, l1, l2, bendDir = 1) {
  const dx = tx - sx, dy = ty - sy;
  const d = Math.min(l1 + l2 - 2, Math.max(8, Math.hypot(dx, dy)));
  const a = Math.atan2(dy, dx);
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
  const ang = a + bendDir * Math.acos(cosA);
  return [sx + Math.cos(ang) * l1, sy + Math.sin(ang) * l1];
}

function drawAnimeSmear(ctx, sx, sy, fx, fy, isObsession, isMot, intensity) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = intensity;
  const midX = (sx + fx) * 0.5;
  const midY = (sy + fy) * 0.5 - 38;
  if (isObsession) {
    // Razor-sharp jagged double-layered crimson smear + orange core
    ctx.strokeStyle = '#FF0033';
    ctx.lineWidth = 16 * intensity;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 20, sy + 28);
    ctx.quadraticCurveTo(midX, midY - 18, fx + 24, fy);
    ctx.stroke();

    ctx.strokeStyle = '#FF9B26';
    ctx.lineWidth = 6 * intensity;
    ctx.beginPath();
    ctx.moveTo(sx - 8, sy + 18);
    ctx.quadraticCurveTo(midX + 10, midY - 8, fx + 18, fy);
    ctx.stroke();
  } else {
    // Crisp white/cool-blue crescent smear for Discipline (or pale off-white for Motivation)
    ctx.strokeStyle = isMot ? '#C8CDD6' : '#E6F2FF';
    ctx.lineWidth = (isMot ? 10 : 12) * intensity;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, sy + 14);
    ctx.quadraticCurveTo(midX, midY, fx + 12, fy);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFighters(ctx, state) {
  const { t, seg } = state;
  const day = seg.day;

  // 1. MOTIVATION (Left column X: 0..360)
  drawMotivation(ctx, state, day, t);

  // 2. DISCIPLINE (Center column X: 360..720)
  drawActiveFighter(ctx, {
    lane: 1,
    baseX: 485,
    bagX: 600,
    df: state.dfDis,
    hand: state.disHand,
    day,
    t,
    pausePose: (t >= 9.0 && t <= 10.2) ? 'hips' : (t >= 29.8 && t <= 30.45 ? 'wipe' : null),
    color: '#FFFFFF',
    rimColor: 'rgba(130, 195, 255, 0.38)',
    thickScale: day === 1 ? 1.0 : (day === 30 ? 1.07 : (day === 100 ? 1.14 : 1.20)),
    bareKnuckle: false,
  });

  // 3. OBSESSION (Right column X: 720..1080)
  const isWindup = t >= 39.25 && t < 39.80;
  const isKnuckle = t >= 9.55 && t <= 9.95;
  const isWatching = t >= 41.45 && t < 42.0;
  const isWalking = t >= 42.0 && t < 43.0;
  drawActiveFighter(ctx, {
    lane: 2,
    baseX: state.obsX,
    bagX: t >= 43.0 ? 1022 : 945,
    df: state.dfObs,
    hand: state.obsHand,
    day,
    t,
    pausePose: isWindup ? 'coil' : (isKnuckle ? 'knuckle' : (isWatching ? 'watch' : (isWalking ? 'walk' : null))),
    color: '#F8FAFC',
    rimColor: 'rgba(255, 30, 45, 0.65)',
    thickScale: day === 1 ? 1.05 : (day === 30 ? 1.14 : (day === 100 ? 1.22 : 1.28)),
    bareKnuckle: t >= 19.0,
    tornWraps: t >= 19.0,
    heatHaze: day >= 30,
  });
}

function drawMotivation(ctx, state, day, t) {
  const sitting = t >= 5.55;
  if (!sitting) {
    drawActiveFighter(ctx, {
      lane: 0,
      baseX: 132,
      bagX: 245,
      df: state.dfMot,
      hand: state.motHand,
      day,
      t,
      pausePose: t >= 4.95 ? 'gasp' : null,
      color: '#C8CDD6',
      rimColor: null,
      thickScale: 0.96,
      bareKnuckle: false,
    });
    return;
  }

  // Sitting / slouching against fence on floor scrolling phone
  const sx = 92;
  const sy = FLOOR_Y + 12;
  const slouch = day === 1 ? 0 : (day === 30 ? 8 : 14);
  const hipX = sx, hipY = sy - 22;
  const shX = sx - 12, shY = hipY - 94 + slouch;
  const headX = shX + 12, headY = shY - 36 + (day >= 100 ? 4 : 0);

  ctx.save();
  // Soft shadow under sitting body
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(sx + 28, FLOOR_Y + 18, 66, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs bent forward on floor
  drawLimb(ctx, hipX, hipY, hipX + 44, hipY - 26, 9, 7, '#C8CDD6');
  drawLimb(ctx, hipX + 44, hipY - 26, hipX + 68, FLOOR_Y + 14, 7, 5.5, '#C8CDD6');

  // Torso
  drawLimb(ctx, hipX, hipY, shX, shY, 11, 13, '#C8CDD6');

  // Phone + volumetric cool-blue #3B9EFF glow
  const phoneX = shX + 54, phoneY = shY + 26;
  const glow = ctx.createRadialGradient(phoneX, phoneY, 4, phoneX, phoneY, 115);
  glow.addColorStop(0, 'rgba(59, 158, 255, 0.42)');
  glow.addColorStop(0.5, 'rgba(59, 158, 255, 0.14)');
  glow.addColorStop(1, 'rgba(59, 158, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(phoneX, phoneY, 115, 0, Math.PI * 2);
  ctx.fill();

  // Arms holding phone + thumb scrolling!
  const thumbBob = Math.sin(t * 14) * 3;
  drawLimb(ctx, shX, shY + 4, shX + 26, shY + 38, 7, 5.5, '#C8CDD6');
  drawLimb(ctx, shX + 26, shY + 38, phoneX - 4, phoneY + thumbBob, 5.5, 4.5, '#C8CDD6');

  // Phone rectangle
  ctx.save();
  ctx.translate(phoneX, phoneY);
  ctx.rotate(-0.45);
  ctx.fillStyle = '#3B9EFF';
  ctx.fillRect(-4, -14, 8, 26);
  ctx.restore();

  // Head + Day 100 hoodie + Day 365 snow accumulation + shivering
  const shiver = day === 365 ? Math.sin(t * 28) * 1.6 : 0;
  ctx.fillStyle = '#C8CDD6';
  ctx.beginPath();
  ctx.arc(headX + shiver, headY, 22, 0, Math.PI * 2);
  ctx.fill();
  if (day >= 100) {
    // Pulled-up hoodie silhouette
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(headX + shiver, headY, 24, Math.PI * 0.75, Math.PI * 1.95);
    ctx.stroke();
  }
  if (day === 365) {
    // Snow cap on head & shoulders + cold breath vapour
    ctx.fillStyle = '#e2edf7';
    ctx.beginPath();
    ctx.ellipse(headX + shiver, headY - 21, 18, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(shX - 4, shY - 6, 16, 6, -0.2, Math.PI, Math.PI * 2);
    ctx.fill();

    // Cold breath cloud
    const brP = (t * 0.7) % 1;
    ctx.fillStyle = `rgba(220, 238, 255, ${(1 - brP) * 0.35})`;
    ctx.beginPath();
    ctx.arc(headX + 24 + brP * 26, headY + 4 - brP * 18, 7 + brP * 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawActiveFighter(ctx, cfg) {
  const { lane, baseX, bagX, df, hand, day, t, pausePose, color, rimColor, thickScale, bareKnuckle, tornWraps, heatHaze } = cfg;

  const isObs = lane === 2;
  const isMot = lane === 0;
  const footY = FLOOR_Y + 12;

  // Kinetic chain punch cycle:
  // df === 0: full crisp extension!
  // df === 1..3: follow-through recoil
  // df < 0 or > 5: guard / rhythm bobbing (or anticipation if upcoming)
  let ext = 0;
  let coil = 0;
  if (df === 0) ext = 1.0;
  else if (df === 1) ext = 0.78;
  else if (df === 2) ext = 0.42;
  else if (df === 3) ext = 0.16;

  if (pausePose === 'coil') {
    const p = Math.min(1, (t - 39.25) / 0.50);
    coil = p;
    ext = 0;
  }

  // Subtle rhythm bobbing & tightened footwork for Discipline across days
  const bobFreq = isObs ? 12 : (day >= 30 ? 8.5 : 6.0);
  const bob = pausePose ? 0 : Math.sin(t * bobFreq) * (isObs ? 4 : 6);
  const pivotShift = ext * (isObs ? 22 : 14) - coil * 24;

  let cx = baseX + pivotShift;
  if (pausePose === 'walk') {
    bob;
  }
  const stride = pausePose === 'walk' ? Math.sin(t * 9) * 26 : 0;

  // Joints
  const hipX = cx - 4 + pivotShift * 0.35;
  const hipY = footY - 122 + bob + coil * 14;
  const shX = hipX + 10 + ext * 18 - coil * 24;
  const shY = hipY - 102 + coil * 12;
  const headX = shX + 10 + ext * 6 - coil * 10;
  const headY = shY - 38;

  ctx.save();
  // Ground contact shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.beginPath();
  ctx.ellipse(baseX, FLOOR_Y + 18, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Day 30+ subtle dark crimson heat-haze shimmering off Obsession's back
  if (heatHaze) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const ph = (t * 1.4 + i * 0.25) % 1;
      ctx.fillStyle = `rgba(255, 30, 45, ${(1 - ph) * 0.14})`;
      ctx.beginPath();
      ctx.arc(shX - 24 + Math.sin(t * 8 + i) * 6, shY + 20 - ph * 95, 16 + ph * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Legs (back foot pivot -> knee -> hip!)
  const bFootX = baseX - 38 + stride + ext * 10;
  const fFootX = baseX + 34 - stride;
  const bKnee = solve2Bone(hipX, hipY, bFootX, footY, 64, 64, -1);
  const fKnee = solve2Bone(hipX, hipY, fFootX, footY, 64, 64, -1);

  drawLimb(ctx, hipX, hipY, bKnee[0], bKnee[1], 11 * thickScale, 8.5 * thickScale, color, rimColor);
  drawLimb(ctx, bKnee[0], bKnee[1], bFootX, footY, 8.5 * thickScale, 6 * thickScale, color, rimColor);
  drawLimb(ctx, hipX, hipY, fKnee[0], fKnee[1], 11 * thickScale, 8.5 * thickScale, color, rimColor);
  drawLimb(ctx, fKnee[0], fKnee[1], fFootX, footY, 8.5 * thickScale, 6 * thickScale, color, rimColor);

  // Torso
  drawLimb(ctx, hipX, hipY, shX, shY, 13 * thickScale, 17 * thickScale, color, rimColor);

  // Head
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(headX, headY, 23, 0, Math.PI * 2);
  ctx.fill();
  if (isObs) {
    // Glowing crimson eyes / brow rim on Obsession
    ctx.fillStyle = '#FF1E2D';
    ctx.beginPath();
    ctx.ellipse(headX + 12, headY - 2, 6, 3, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cold breath vapour in Day 365 (plus exhaustion gasp at 4.95s for Motivation)
  if (day === 365 || pausePose === 'gasp') {
    const brP = (t * 0.9) % 1;
    ctx.fillStyle = `rgba(225, 240, 255, ${(1 - brP) * 0.35})`;
    ctx.beginPath();
    ctx.arc(headX + 26 + brP * 32, headY + 2 - brP * 22, 8 + brP * 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Arms & Fists
  const bagImpactX = bagX - 48;
  const bagImpactY = 1110 + (hand === 1 ? -14 : 14);

  let lFist = [shX + 46, shY + 12];
  let rFist = [shX + 34, shY + 22];

  if (pausePose === 'hips') {
    lFist = [hipX - 18, hipY - 8];
    rFist = [hipX + 18, hipY - 8];
  } else if (pausePose === 'wipe') {
    rFist = [headX + 14, headY - 12];
  } else if (pausePose === 'knuckle') {
    lFist = [shX + 32, shY + 24];
    rFist = [shX + 36, shY + 24];
  } else if (pausePose === 'coil') {
    lFist = [shX + 42, shY + 8];
    rFist = [shX - 48 * coil, shY + 18]; // deep rear hook anticipation!
  } else if (pausePose === 'watch' || pausePose === 'walk') {
    lFist = [shX + 14, shY + 58];
    rFist = [shX - 12, shY + 58];
  } else if (ext > 0.05) {
    const reachX = shX + (bagImpactX - shX) * ext;
    const reachY = shY + (bagImpactY - shY) * ext;
    if (hand === 0) lFist = [reachX, reachY];
    else rFist = [reachX, reachY];
  }

  const lElb = solve2Bone(shX, shY, lFist[0], lFist[1], 56, 54, 1);
  const rElb = solve2Bone(shX, shY, rFist[0], rFist[1], 56, 54, 1);

  // Back arm
  drawLimb(ctx, shX, shY, rElb[0], rElb[1], 8.5 * thickScale, 7 * thickScale, color, rimColor);
  drawLimb(ctx, rElb[0], rElb[1], rFist[0], rFist[1], 7 * thickScale, 6 * thickScale, color, rimColor);
  // Front arm
  drawLimb(ctx, shX, shY, lElb[0], lElb[1], 9 * thickScale, 7.5 * thickScale, color, rimColor);
  drawLimb(ctx, lElb[0], lElb[1], lFist[0], lFist[1], 7.5 * thickScale, 6 * thickScale, color, rimColor);

  // Dynamic anime smear arcs on contact + 1 frame after
  if (df >= 0 && df <= 1 && !pausePose) {
    const activeFist = hand === 0 ? lFist : rFist;
    drawAnimeSmear(ctx, shX + 18, shY + 16, activeFist[0], activeFist[1], isObs, isMot, df === 0 ? 0.95 : 0.45);
  }

  // Gloves or Bare Knuckles + Torn Wraps!
  for (const [fx, fy] of [rFist, lFist]) {
    if (bareKnuckle) {
      // Bare fist with glowing crimson knuckle aura
      ctx.fillStyle = '#FF1E2D';
      ctx.beginPath();
      ctx.arc(fx, fy, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(fx - 2, fy, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = isObs ? '#991b1b' : (isMot ? '#475569' : '#e2e8f0');
      ctx.strokeStyle = isObs ? '#FF1E2D' : '#1e293b';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx, fy, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Fluttering torn hand-wrap ribbon strips off Obsession's wrists!
    if (tornWraps) {
      ctx.save();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fx - 6, fy + 2);
      const w1x = fx - 24 - Math.sin(t * 16 + fy) * 8;
      const w1y = fy + 16 + Math.cos(t * 13) * 6;
      const w2x = w1x - 22 - Math.cos(t * 19 + fx) * 10;
      const w2y = w1y + 14 + Math.sin(t * 15) * 9;
      ctx.quadraticCurveTo(w1x, w1y, w2x, w2y);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

