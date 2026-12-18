// 2D World, Lighting, Overhead I-Beam, Chains, Squash-Stretch Heavy Bags & Particles

const W = 1080, H = 1920;
const BEAM_Y = 472;
const FLOOR_Y = 1532;
const BAG_ANCHORS = [245, 600, 945]; // X anchors for Motivation, Discipline, Obsession bags
const PILLAR_X = 1022;

export { BEAM_Y, FLOOR_Y, BAG_ANCHORS, PILLAR_X };

const SKY_PALETTES = {
  1:   ['#060910', '#0A0D14', '#131A26'],
  30:  ['#100D10', '#1C1618', '#2C2022'],
  100: ['#05080E', '#070B12', '#101824'],
  365: ['#060B11', '#0B131C', '#142230'],
};

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

export function drawBackdrop(ctx, state) {
  const day = state.seg.day;
  const pal = SKY_PALETTES[day] || SKY_PALETTES[1];

  const grad = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  grad.addColorStop(0, pal[0]);
  grad.addColorStop(0.55, pal[1]);
  grad.addColorStop(1, pal[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, FLOOR_Y);

  // Faint distant skyline silhouette
  ctx.fillStyle = 'rgba(6, 9, 14, 0.55)';
  const roofs = [
    [0, 1080, 160, 452], [150, 1140, 130, 392], [310, 1050, 180, 482],
    [520, 1110, 160, 422], [720, 1030, 190, 502], [930, 1130, 150, 402],
  ];
  for (const [rx, ry, rw, rh] of roofs) ctx.fillRect(rx, ry, rw, rh);

  // 2 Sodium Streetlights behind chain-link fence (warm amber #FF9E3D with volumetric cone + flicker)
  const lamps = [295, 785];
  for (let i = 0; i < lamps.length; i++) {
    const lx = lamps[i];
    const flicker = 0.88 + 0.12 * Math.sin(state.t * 17 + i * 3.1) * Math.sin(state.t * 7.3 + i);
    // Pole
    ctx.strokeStyle = '#1d2430';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(lx, FLOOR_Y);
    ctx.lineTo(lx, 565);
    ctx.lineTo(lx + (i === 0 ? 28 : -28), 548);
    ctx.stroke();

    const bx = lx + (i === 0 ? 28 : -28);
    const by = 554;

    // Volumetric cone
    ctx.save();
    const coneGrad = ctx.createLinearGradient(bx, by, bx, FLOOR_Y);
    coneGrad.addColorStop(0, `rgba(255, 158, 61, ${(0.22 * flicker).toFixed(3)})`);
    coneGrad.addColorStop(0.55, `rgba(255, 158, 61, ${(0.07 * flicker).toFixed(3)})`);
    coneGrad.addColorStop(1, 'rgba(255, 158, 61, 0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(bx - 12, by);
    ctx.lineTo(bx + 12, by);
    ctx.lineTo(bx + 210, FLOOR_Y);
    ctx.lineTo(bx - 210, FLOOR_Y);
    ctx.closePath();
    ctx.fill();

    // Bulb glow halo
    const halo = ctx.createRadialGradient(bx, by, 2, bx, by, 72);
    halo.addColorStop(0, `rgba(255, 225, 175, ${(0.95 * flicker).toFixed(3)})`);
    halo.addColorStop(0.3, `rgba(255, 158, 61, ${(0.55 * flicker).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(255, 158, 61, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(bx, by, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Chain-link fence across background (Y = 820..FLOOR_Y)
  ctx.save();
  ctx.strokeStyle = 'rgba(130, 148, 170, 0.14)';
  ctx.lineWidth = 1.5;
  const fTop = 830;
  ctx.beginPath();
  for (let x = -400; x < W + 400; x += 38) {
    ctx.moveTo(x, fTop);
    ctx.lineTo(x + (FLOOR_Y - fTop) * 0.65, FLOOR_Y);
    ctx.moveTo(x + (FLOOR_Y - fTop) * 0.65, fTop);
    ctx.lineTo(x, FLOOR_Y);
  }
  ctx.stroke();
  // Fence top rail & posts
  ctx.strokeStyle = 'rgba(90, 105, 125, 0.42)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, fTop);
  ctx.lineTo(W, fTop);
  for (const px of [12, 360, 720, 1068]) {
    ctx.moveTo(px, fTop);
    ctx.lineTo(px, FLOOR_Y);
  }
  ctx.stroke();
  ctx.restore();

  // Day 100 lightning sky flash
  if (state.lightning > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(215, 235, 255, ${(state.lightning * 0.52).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

export function drawStructureAndFloor(ctx, state) {
  const day = state.seg.day;

  // Concrete ground (Y = FLOOR_Y..1920)
  const flGrad = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  flGrad.addColorStop(0, day === 365 ? '#16212c' : '#161b22');
  flGrad.addColorStop(0.35, '#0e1218');
  flGrad.addColorStop(1, '#06080b');
  ctx.fillStyle = flGrad;
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);

  // Subtle concrete horizontal texture lines & seam
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, FLOOR_Y);
  ctx.lineTo(W, FLOOR_Y);
  ctx.stroke();
  for (let i = 0; i < 40; i++) {
    const gx = hash(i * 3) * W;
    const gy = FLOOR_Y + 18 + hash(i * 7) * 320;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.fillRect(gx, gy, 18 + hash(i * 11) * 44, 2);
  }

  // Day 100 dynamic puddles under each fighter
  if (day === 100) {
    const pxs = [110, 515, 825];
    for (let i = 0; i < 3; i++) {
      const px = pxs[i];
      ctx.save();
      ctx.fillStyle = 'rgba(70, 125, 175, 0.22)';
      ctx.beginPath();
      ctx.ellipse(px, FLOOR_Y + 26, 78, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ripple ring on punch foot-pivot
      const df = i === 1 ? state.dfDis : (i === 2 ? state.dfObs : 99);
      if (df >= 0 && df < 10) {
        const rp = df / 10;
        ctx.strokeStyle = i === 2
          ? `rgba(255, 45, 70, ${(1 - rp) * 0.75})`
          : `rgba(180, 225, 255, ${(1 - rp) * 0.65})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(px, FLOOR_Y + 26, 26 + rp * 82, 5 + rp * 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  // Day 365 snowdrifts along fence & floor
  if (day === 365) {
    ctx.save();
    ctx.fillStyle = 'rgba(218, 232, 245, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y + 4);
    for (let x = 0; x <= W; x += 60) {
      const h = 10 + Math.sin(x * 0.015) * 7 + (x < 360 ? 10 : 0);
      ctx.lineTo(x, FLOOR_Y - h);
    }
    ctx.lineTo(W, FLOOR_Y + 18);
    ctx.lineTo(0, FLOOR_Y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Progressive concrete spiderweb cracks under Obsession's pivot foot (Day 100 & Day 365)
  if (day >= 100) {
    ctx.save();
    const cx = 795, cy = FLOOR_Y + 20;
    ctx.strokeStyle = day === 365 ? 'rgba(255, 40, 55, 0.55)' : 'rgba(18, 22, 28, 0.9)';
    ctx.lineWidth = day === 365 ? 3.2 : 2.4;
    const rays = day === 365 ? 9 : 6;
    for (let i = 0; i < rays; i++) {
      const ang = (i / rays) * Math.PI * 2 + 0.3;
      const len = (day === 365 ? 72 : 44) * (0.65 + hash(i + 5) * 0.5);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const mx = cx + Math.cos(ang) * len * 0.5 + (hash(i * 9) - 0.5) * 14;
      const my = cy + Math.sin(ang) * len * 0.22;
      ctx.lineTo(mx, my);
      ctx.lineTo(cx + Math.cos(ang) * len, cy + Math.sin(ang) * len * 0.32);
      ctx.stroke();
    }
    // Chipped concrete shards on Day 365
    if (day === 365) {
      ctx.fillStyle = '#2a323d';
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(cx - 48 + i * 16, cy - 6 + (i % 3) * 5, 7, 5);
      }
    }
    ctx.restore();
  }

  // Overhead steel I-beam (Y = 445..495) + right vertical support steel pillar (X = 1022)
  ctx.save();
  // Vertical support pillar on far right
  const pilGrad = ctx.createLinearGradient(PILLAR_X, 0, PILLAR_X + 46, 0);
  pilGrad.addColorStop(0, '#2a323d');
  pilGrad.addColorStop(0.35, '#465263');
  pilGrad.addColorStop(1, '#181e26');
  ctx.fillStyle = pilGrad;
  ctx.fillRect(PILLAR_X, BEAM_Y, 46, FLOOR_Y - BEAM_Y + 20);
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.strokeRect(PILLAR_X, BEAM_Y, 46, FLOOR_Y - BEAM_Y + 20);

  // Pillar impact flash when Obsession punches solid steel!
  if (state.t >= 43.0 && state.dfObs >= 0 && state.dfObs <= 2) {
    const k = 1 - state.dfObs / 2;
    const g = ctx.createRadialGradient(PILLAR_X, 1140, 4, PILLAR_X, 1140, 95);
    g.addColorStop(0, `rgba(255, 240, 180, ${(0.95 * k).toFixed(2)})`);
    g.addColorStop(0.35, `rgba(255, 110, 30, ${(0.65 * k).toFixed(2)})`);
    g.addColorStop(1, 'rgba(255, 30, 45, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(PILLAR_X, 1140, 95, 0, Math.PI * 2);
    ctx.fill();
  }

  // Horizontal I-beam
  ctx.fillStyle = '#252d38';
  ctx.fillRect(0, BEAM_Y - 26, W, 38);
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, BEAM_Y - 26, W, 7);
  ctx.fillRect(0, BEAM_Y + 6, W, 7);
  // Rivets along I-beam
  ctx.fillStyle = '#64748b';
  for (let x = 28; x < W; x += 64) {
    ctx.beginPath();
    ctx.arc(x, BEAM_Y - 7, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Motivation lane props: dropped gloves (t>=5.45) + 2 crushed soda cans (Day 30+)
  if (state.t >= 5.45) {
    ctx.save();
    ctx.fillStyle = '#4a5568';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(195, FLOOR_Y + 12, 22, 11, 0.2, 0, Math.PI * 2);
    ctx.ellipse(228, FLOOR_Y + 16, 20, 10, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (day >= 30) {
    ctx.save();
    // 2 crushed soda cans beside Motivation
    const cans = [[148, FLOOR_Y + 16, '#ef4444'], [172, FLOOR_Y + 22, '#3b82f6']];
    for (const [cx, cy, col] of cans) {
      ctx.fillStyle = col;
      ctx.fillRect(cx, cy - 12, 16, 11);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(cx, cy - 12, 3, 11);
      ctx.fillRect(cx + 13, cy - 12, 3, 11);
    }
    ctx.restore();
  }
}

export function drawBagAndChain(ctx, laneIdx, state) {
  const bag = state.bags[laneIdx];
  const ax = BAG_ANCHORS[laneIdx];
  const ay = BEAM_Y + 12;
  const day = state.seg.day;
  const chainLen = 290;
  const bagW = 104, bagH = 385;

  // Spiderweb on Motivation's unused bag (Day 30+)
  if (laneIdx === 0 && day >= 30) {
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 230, 240, 0.34)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ax - 75, ay);
    ctx.lineTo(ax - 28, ay + chainLen + 45);
    ctx.moveTo(ax - 55, ay);
    ctx.lineTo(ax - 10, ay + chainLen + 15);
    ctx.moveTo(ax - 95, ay + 65);
    ctx.lineTo(ax - 18, ay + chainLen + 115);
    for (let r = 1; r <= 4; r++) {
      ctx.arc(ax - 55, ay + 20, r * 28, 0.25, 1.35);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Draw steel chain links (8 links, with wave ripple or snapped top half)
  const numLinks = bag.detached ? 4 : 8;
  const linkH = chainLen / 8;
  ctx.save();
  for (let i = 0; i < numLinks; i++) {
    const u = (i + 0.5) / 8;
    const rippleOff = Math.sin(u * Math.PI * 3 + state.t * 28) * bag.ripple * 14 * (1 - u);
    const lx = ax + Math.sin(bag.ang) * (u * chainLen) + rippleOff;
    const ly = ay + Math.cos(bag.ang) * (u * chainLen);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(-bag.ang);
    ctx.strokeStyle = laneIdx === 2 ? '#94a3b8' : '#64748b';
    ctx.lineWidth = i % 2 === 0 ? 5 : 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, i % 2 === 0 ? 8 : 5, linkH * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Compute bag pivot & transform (attached vs flying off-screen!)
  ctx.save();
  let bx = ax + Math.sin(bag.ang) * chainLen;
  let by = ay + Math.cos(bag.ang) * chainLen;
  let rot = -bag.ang;
  if (bag.detached) {
    bx += bag.bx;
    by += bag.by;
    rot += bag.brot;
  }
  ctx.translate(bx, by);
  ctx.rotate(rot);

  // Heavy bag body with concave squash-and-stretch on hit-side (left side of bag!)
  const dent = Math.min(26, bag.dent * 22);
  const stretch = Math.min(18, bag.dent * 14);
  const topR = 18;
  const xL = -bagW / 2;
  const xR = bagW / 2;
  const h = bagH + stretch;

  const bagGrad = ctx.createLinearGradient(xL, 0, xR, 0);
  if (laneIdx === 2) {
    bagGrad.addColorStop(0, '#18181f');
    bagGrad.addColorStop(0.5, '#2b242a');
    bagGrad.addColorStop(1, '#100c10');
  } else if (laneIdx === 1) {
    bagGrad.addColorStop(0, '#1b222c');
    bagGrad.addColorStop(0.5, '#2d3748');
    bagGrad.addColorStop(1, '#141920');
  } else {
    bagGrad.addColorStop(0, '#1f242c');
    bagGrad.addColorStop(0.5, '#2a303b');
    bagGrad.addColorStop(1, '#151920');
  }

  ctx.fillStyle = bagGrad;
  ctx.strokeStyle = laneIdx === 2 ? '#ef4444' : (laneIdx === 1 ? '#94a3b8' : '#475569');
  ctx.lineWidth = laneIdx === 2 ? 3 : 2.5;

  ctx.beginPath();
  ctx.moveTo(xL + topR, 0);
  ctx.lineTo(xR - topR, 0);
  ctx.quadraticCurveTo(xR, 0, xR, topR);
  // Right side subtle outward bulge when hit from left
  ctx.bezierCurveTo(xR + dent * 0.45, h * 0.35, xR + dent * 0.55, h * 0.65, xR, h - topR);
  ctx.quadraticCurveTo(xR, h, xR - topR, h);
  ctx.lineTo(xL + topR, h);
  ctx.quadraticCurveTo(xL, h, xL, h - topR);
  // Left hit-side concave indent!
  ctx.bezierCurveTo(xL + dent * 1.15, h * 0.72, xL + dent * 1.15, h * 0.42, xL, topR);
  ctx.quadraticCurveTo(xL, 0, xL + topR, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Progressive bag details
  if (laneIdx === 2) {
    if (day >= 30) {
      // Crimson knuckle ring-imprints on dented leather
      ctx.strokeStyle = 'rgba(255, 30, 45, 0.58)';
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(xL + 26 + k * 4, h * 0.52 + (k - 1) * 28, 12, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (day >= 100) {
      // Duct-tape wraps + cracking top seam
      ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.fillRect(xL + 4, 34, bagW - 8, 22);
      ctx.fillRect(xL + 4, h * 0.62, bagW - 8, 20);
      ctx.strokeStyle = '#ff1e2d';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(xL + 20, 12);
      ctx.lineTo(xL + 44, 28);
      ctx.lineTo(xL + 68, 18);
      ctx.stroke();
    }
  } else if (laneIdx === 0 && day === 365) {
    // Snow piled gently on top of Motivation's untouched bag
    ctx.fillStyle = '#e2edf7';
    ctx.beginPath();
    ctx.ellipse(0, 0, bagW * 0.48, 12, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Dark sand spray trailing behind detached flying bag (Day 365 t >= 39.8s)
  if (bag.detached && state.t >= 39.8 && state.t <= 41.8) {
    ctx.save();
    ctx.fillStyle = '#181412';
    for (let i = 0; i < 28; i++) {
      const u = i / 28;
      const sx = bx - u * 260 + (hash(i * 19) - 0.5) * 45;
      const sy = by + 160 + u * 90 + (hash(i * 23) - 0.5) * 45;
      ctx.beginPath();
      ctx.arc(sx, sy, 3 + hash(i * 29) * 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

export function drawParticles(ctx, state) {
  const { t, seg } = state;
  const day = seg.day;

  // 1. Day 30: Blowing autumn leaves & wind dust + shredded black leather strips at 19.00..19.7s
  if (day === 30) {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const lx = ((t * (260 + (i % 4) * 55) + hash(i * 7) * W) % (W + 80)) - 40;
      const ly = 540 + hash(i * 13) * 960 + Math.sin(t * 4 + i) * 28;
      ctx.fillStyle = i % 2 ? 'rgba(194, 120, 62, 0.55)' : 'rgba(148, 163, 184, 0.35)';
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(t * 3 + i);
      ctx.fillRect(-6, -2, 12, 4);
      ctx.restore();
    }
    // Shredded leather strips exploding off Obsession's glove at 19.00..19.75s
    if (t >= 19.00 && t <= 19.75) {
      const p = (t - 19.00) / 0.75;
      for (let i = 0; i < 14; i++) {
        const sx = 885 + (140 + hash(i * 3) * 280) * p;
        const sy = 1090 + (hash(i * 5) - 0.55) * 260 * p + 220 * p * p;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(p * 8 + i);
        ctx.fillStyle = i % 3 === 0 ? '#ef4444' : '#111827';
        ctx.globalAlpha = 1 - p;
        ctx.fillRect(-14, -4, 28, 7);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  // 2. Day 100: Torrential diagonal rain sheets + Discipline/Obsession water splash fans + Obsession steam
  if (day === 100) {
    ctx.save();
    ctx.strokeStyle = 'rgba(175, 215, 250, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 120; i++) {
      const rx = ((hash(i * 11) * W - t * 340) % W + W) % W;
      const ry = (hash(i * 17) * 1400 + t * 1450) % FLOOR_Y;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 14, ry + 42);
    }
    ctx.stroke();

    // Radial rainwater splash fan on Discipline & Obsession hits
    for (const [df, cx, col] of [
      [state.dfDis, 585, 'rgba(220, 242, 255, '],
      [state.dfObs, 925, 'rgba(255, 55, 80, '],
    ]) {
      if (df >= 0 && df <= 6) {
        const k = df / 6;
        ctx.strokeStyle = `${col}${(0.85 * (1 - k)).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        for (let r = 0; r < 10; r++) {
          const a = (r / 10) * Math.PI * 2;
          const r0 = 18 + k * 45;
          const r1 = 36 + k * 85;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r0, 1110 + Math.sin(a) * r0);
          ctx.lineTo(cx + Math.cos(a) * r1, 1110 + Math.sin(a) * r1);
          ctx.stroke();
        }
      }
    }

    // Continuous white steam hissing off Obsession's wet shoulders/arms
    ctx.fillStyle = 'rgba(230, 242, 255, 0.22)';
    for (let i = 0; i < 10; i++) {
      const ph = (t * 0.9 + i * 0.1) % 1;
      const sx = 815 + Math.sin(t * 3 + i) * 24;
      const sy = 1090 - ph * 115;
      ctx.beginPath();
      ctx.arc(sx, sy, 10 + ph * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Day 365: Swirling blizzard snow layers + Discipline snow bursts + Obsession steel sparks
  if (day === 365) {
    ctx.save();
    for (let i = 0; i < 95; i++) {
      const layer = i % 2 === 0 ? 1.0 : 1.7;
      const sx = ((hash(i * 19) * W + t * 240 * layer + Math.sin(t * 2 + i) * 35) % W + W) % W;
      const sy = (hash(i * 23) * H + t * 280 * layer) % H;
      ctx.fillStyle = `rgba(235, 245, 255, ${layer > 1 ? 0.65 : 0.35})`;
      ctx.beginPath();
      ctx.arc(sx, sy, layer > 1 ? 4.2 : 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clean white snow burst off Discipline's bag on punch
    if (state.dfDis >= 0 && state.dfDis <= 6) {
      const k = state.dfDis / 6;
      ctx.fillStyle = `rgba(235, 248, 255, ${(1 - k) * 0.8})`;
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI * 0.4 + (i / 10) * Math.PI * 0.8;
        ctx.beginPath();
        ctx.arc(595 + Math.cos(a) * (20 + k * 75), 1120 + Math.sin(a) * (20 + k * 65), 4 * (1 - k * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Massive orange-and-red spark showers off steel pillar + chain snap!
    const sparkAge = state.t >= 43.0 ? state.dfObs : (state.t >= 39.8 && state.t <= 40.8 ? Math.round((state.t - 39.8) * 30) : 99);
    const sparkOriginX = state.t >= 43.0 ? PILLAR_X : 945;
    const sparkOriginY = state.t >= 43.0 ? 1140 : 770;
    if (sparkAge >= 0 && sparkAge <= 14) {
      const sp = sparkAge / 14;
      for (let i = 0; i < 24; i++) {
        const ang = (state.t >= 43.0 ? Math.PI : 0) + (hash(i * 13 + state.f) - 0.5) * 2.2;
        const spd = 220 + hash(i * 29) * 380;
        const sx = sparkOriginX + Math.cos(ang) * spd * sp;
        let sy = sparkOriginY + Math.sin(ang) * spd * sp + 420 * sp * sp;
        if (sy > FLOOR_Y) sy = FLOOR_Y - (sy - FLOOR_Y) * 0.45; // floor bounce!
        ctx.strokeStyle = i % 2 ? '#FF9B26' : '#FF1E2D';
        ctx.lineWidth = 3.2 * (1 - sp * 0.6);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx - Math.cos(ang) * 18, sy - Math.sin(ang) * 18);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

