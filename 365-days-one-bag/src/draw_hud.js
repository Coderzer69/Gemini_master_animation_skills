// Top HUD Block (Y = 180..410px), Floating Character Captions, Transition Cards & End-Frame Slam

const W = 1080, H = 1920;

export function drawLaneDividers(ctx) {
  ctx.save();
  const g = ctx.createLinearGradient(0, 290, 0, 1545);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.15, 'rgba(255,255,255,0.14)');
  g.addColorStop(0.85, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = g;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(360, 290); ctx.lineTo(360, 1545);
  ctx.moveTo(720, 290); ctx.lineTo(720, 1545);
  ctx.stroke();
  ctx.restore();
}

export function drawSpeedLines(ctx, intensity) {
  if (intensity <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = intensity * 0.75;
  ctx.strokeStyle = '#FFFFFF';
  const cx = 860, cy = 1080;
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r0 = 180 + (i % 3) * 45;
    const r1 = 820;
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawFloatingCaptions(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const c of state.captions) {
    const alpha = Math.min(1, c.p * 5) * Math.min(1, (1 - c.p) * 4.5);
    if (alpha <= 0.02) continue;
    const cx = c.lane === 0 ? 180 : (c.lane === 1 ? 540 : 885);
    const baseY = c.lane === 0 ? 1165 : 1030;
    const cy = baseY - c.p * 36;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '800 32px Condensed, sans-serif';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = 12;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(6, 9, 14, 0.92)';
    ctx.strokeText(c.text, cx, cy);
    ctx.fillStyle = c.col;
    ctx.fillText(c.text, cx, cy);
    ctx.restore();
  }
  ctx.restore();
}

export function drawTopHud(ctx, state) {
  const { seg, t } = state;
  if (seg.card) return;

  // Strict top safe zone: Y = 180..410px
  ctx.save();
  // Subtle dark HUD backdrop gradient for razor-sharp contrast
  const bg = ctx.createLinearGradient(0, 175, 0, 420);
  bg.addColorStop(0, 'rgba(6, 9, 14, 0.85)');
  bg.addColorStop(0.8, 'rgba(6, 9, 14, 0.55)');
  bg.addColorStop(1, 'rgba(6, 9, 14, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 175, W, 245);

  // Glitch/snap entrance on first 5 frames of each day
  const dtSeg = t - seg.t0;
  const glitchX = dtSeg < 0.16 ? Math.sin(dtSeg * 190) * 14 * (1 - dtSeg / 0.16) : 0;

  // DAY X Title at Y = 232px
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 58px Condensed, sans-serif';
  if (dtSeg < 0.16) {
    ctx.fillStyle = 'rgba(255, 30, 45, 0.75)';
    ctx.fillText(seg.label, 540 - glitchX * 1.3, 232);
    ctx.fillStyle = 'rgba(59, 158, 255, 0.75)';
    ctx.fillText(seg.label, 540 + glitchX * 1.3, 232);
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 14;
  ctx.fillText(seg.label, 540 + glitchX, 232);
  ctx.shadowBlur = 0;

  // Thin divider line at Y = 274px
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 274);
  ctx.lineTo(W - 48, 274);
  ctx.stroke();

  // 3 Column Headers (Y = 308px) + Odometer Counters (Y = 366px)
  const cols = [
    { name: 'MOTIVATION', x: 180, val: state.motCount, df: state.dfMot, locked: t >= 5.0, col: '#FFFFFF', lockCol: '#64748B', glow: false },
    { name: 'DISCIPLINE', x: 540, val: state.disCount, df: state.dfDis, locked: false, col: '#FFFFFF', lockCol: '#FFFFFF', glow: false },
    { name: 'OBSESSION',  x: 900, val: state.obsCount, df: state.dfObs, locked: false, col: '#FF1E2D', lockCol: '#FF1E2D', glow: true },
  ];

  for (const c of cols) {
    ctx.save();
    ctx.font = '800 32px Condensed, sans-serif';
    ctx.fillStyle = c.glow ? '#FF1E2D' : (c.locked ? '#94A3B8' : '#FFFFFF');
    if (c.glow) {
      ctx.shadowColor = 'rgba(255, 30, 45, 0.75)';
      ctx.shadowBlur = 16;
    }
    ctx.fillText(c.name, c.x, 308);
    ctx.restore();

    // Odometer pop strictly on exact punch-impact frames (df === 0..2)
    const pop = c.df >= 0 && c.df <= 2 ? 1 + 0.11 * (1 - c.df / 3) : 1.0;
    ctx.save();
    ctx.translate(c.x, 366);
    ctx.scale(pop, pop);
    ctx.font = '500 50px Mono, monospace';
    ctx.fillStyle = c.locked ? c.lockCol : c.col;
    if (c.glow) {
      ctx.shadowColor = 'rgba(255, 30, 45, 0.55)';
      ctx.shadowBlur = 14;
    }
    ctx.fillText(c.val.toLocaleString('en-US'), 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

export function drawTransitionCard(ctx, state) {
  const { seg, t } = state;
  if (!seg.card) return;
  const p = Math.min(1, Math.max(0, (t - seg.t0) / (seg.t1 - seg.t0)));

  ctx.save();
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);

  // Sharp thunderclap flash on 100 DAYS LATER
  if (seg.thunder && p < 0.18) {
    ctx.fillStyle = `rgba(225, 240, 255, ${(1 - p / 0.18) * 0.75})`;
    ctx.fillRect(0, 0, W, H);
  }

  const lineW = Math.min(1, p * 2.2) * 460;
  ctx.strokeStyle = '#FF1E2D';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(540 - lineW / 2, 998);
  ctx.lineTo(540 + lineW / 2, 998);
  ctx.stroke();

  const sc = 0.94 + 0.06 * Math.min(1, p * 4);
  ctx.translate(540, 932);
  ctx.scale(sc, sc);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 76px Condensed, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(seg.card, 0, 0);
  ctx.restore();
}

export function drawEndSlam(ctx, state) {
  if (state.t < 46.8) return;
  const p = Math.min(1, (state.t - 46.8) / 0.22);
  const sc = p < 1 ? 1.45 - 0.45 * (1 - Math.pow(1 - p, 3)) : 1.0;

  ctx.save();
  ctx.translate(540, 620);
  ctx.scale(sc, sc);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 78px Condensed, sans-serif';

  const partA = 'WHICH ONE ARE ';
  const partB = 'YOU?';
  const wA = ctx.measureText(partA).width;
  const wB = ctx.measureText(partB).width;
  const startX = -(wA + wB) * 0.5;

  // Dark backing pill for crisp readability over I-beam/snow
  ctx.fillStyle = 'rgba(6, 9, 14, 0.78)';
  ctx.beginPath();
  ctx.roundRect(-(wA + wB) * 0.5 - 38, -56, wA + wB + 76, 112, 20);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(partA, startX, 2);

  ctx.fillStyle = '#FF1E2D';
  ctx.shadowColor = 'rgba(255, 30, 45, 0.85)';
  ctx.shadowBlur = 24;
  ctx.fillText(partB, startX + wA, 2);
  ctx.restore();
}

