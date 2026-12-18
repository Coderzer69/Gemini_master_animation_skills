// Deterministic 1,500-frame (50.0s @ 30fps) simulation + punch schedule + physics state.
// Shared by both browser renderer and Node.js audio event exporter.

export const FPS = 30;
export const DURATION = 50.0;
export const TOTAL_FRAMES = Math.round(DURATION * FPS); // 1500

export const SEGMENTS = [
  { id: 'day1',    day: 1,   label: 'DAY 1',          t0: 0.0,  t1: 13.5, card: null },
  { id: 'card30',  day: 30,  label: '30 DAYS LATER',  t0: 13.5, t1: 14.7, card: '30 DAYS LATER' },
  { id: 'day30',   day: 30,  label: 'DAY 30',         t0: 14.7, t1: 23.5, card: null },
  { id: 'card100', day: 100, label: '100 DAYS LATER', t0: 23.5, t1: 24.7, card: '100 DAYS LATER', thunder: true },
  { id: 'day100',  day: 100, label: 'DAY 100',        t0: 24.7, t1: 34.5, card: null },
  { id: 'card365', day: 365, label: '365 DAYS LATER', t0: 34.5, t1: 35.8, card: '365 DAYS LATER', blizzard: true },
  { id: 'day365',  day: 365, label: 'DAY 365',        t0: 35.8, t1: 50.0, card: null },
];

export function getSegment(t) {
  for (const s of SEGMENTS) {
    if (t >= s.t0 && t < s.t1) return s;
  }
  return SEGMENTS[SEGMENTS.length - 1];
}

// Distribute N exact contact frames cleanly across [tStart, tEnd], optionally skipping pause windows
function scheduleHits(count, tStart, tEnd, pauses = [], comboStyle = 'even') {
  const valid = [];
  const f0 = Math.ceil(tStart * FPS);
  const f1 = Math.floor(tEnd * FPS);
  for (let f = f0; f <= f1; f++) {
    const t = f / FPS;
    let inPause = false;
    for (const [pa, pb] of pauses) {
      if (t >= pa && t <= pb) { inPause = true; break; }
    }
    if (!inPause) valid.push(f);
  }
  const hits = [];
  if (count <= 0 || valid.length === 0) return hits;
  for (let i = 0; i < count; i++) {
    let u = count === 1 ? 0.5 : i / (count - 1);
    if (comboStyle === '1-2') {
      const pair = Math.floor(i / 2);
      const isSecond = i % 2 === 1;
      const totalPairs = Math.ceil(count / 2);
      const baseU = (pair + 0.25) / totalPairs;
      u = Math.min(0.995, baseU + (isSecond ? 0.22 / totalPairs : 0));
    } else if (comboStyle === 'wild') {
      u = Math.pow(u, 0.92);
    }
    const idx = Math.min(valid.length - 1, Math.round(u * (valid.length - 1)));
    let f = valid[idx];
    if (hits.length > 0 && f <= hits[hits.length - 1]) {
      f = Math.min(f1, hits[hits.length - 1] + 1);
    }
    hits.push(f);
  }
  return hits;
}

export function buildTimeline() {
  // Exact punch contact frames per lane (matching every prompt target exactly)
  const motHits = [
    ...scheduleHits(14, 0.12, 4.92, [], 'wild'), // 0 -> 14, permanently frozen at 14 after 00:05.0
  ];

  const disDay1a = scheduleHits(12, 0.18, 4.88, [], '1-2');                  // 0 -> 12
  const disDay1b = scheduleHits(12, 5.20, 13.35, [[9.0, 10.2]], '1-2');      // 12 -> 24
  const disDay30 = scheduleHits(22, 14.85, 23.35, [], '1-2');                // 3840 -> 3862
  const disDay100 = scheduleHits(28, 24.85, 34.35, [[29.8, 30.45]], '1-2');  // 13410 -> 13438
  const disDay365 = scheduleHits(32, 35.95, 49.85, [], '1-2');               // 48200 -> 48232

  const obsDay1a = scheduleHits(38, 0.08, 4.95, [], 'even');                 // 0 -> 38
  const obsDay1b = scheduleHits(36, 5.08, 13.40, [[9.55, 9.95]], 'even');    // 38 -> 74
  const obsDay30a = scheduleHits(48, 14.78, 18.95, [], 'even');              // 14210 -> 14258
  const obsGloveBurstFrame = Math.round(19.00 * FPS);                        // 14259 (frame 570)
  const obsDay30b = scheduleHits(51, 19.35, 23.42, [], 'even');              // 14259 -> 14310
  const obsDay100 = scheduleHits(115, 24.78, 34.42, [], 'even');             // 52880 -> 52995
  const obsDay365Pre = scheduleHits(55, 35.88, 39.25, [], 'even');           // 215800 -> 215855
  const obsSnapFrame = Math.round(39.80 * FPS);                              // 215856 (frame 1194)
  const obsPillarHits = scheduleHits(54, 43.05, 49.88, [], 'even');          // 215856 -> 215910

  const motSet = new Set(motHits);
  const disSet = new Set([...disDay1a, ...disDay1b, ...disDay30, ...disDay100, ...disDay365]);
  const obsBagSet = new Set([...obsDay1a, ...obsDay1b, ...obsDay30a, obsGloveBurstFrame, ...obsDay30b, ...obsDay100, ...obsDay365Pre]);
  const obsPillarSet = new Set(obsPillarHits);

  const CAPTIONS = [
    { lane: 0, t0: 5.5,  t1: 7.4,  text: 'MY WRISTS HURT.',    col: '#C8CDD6' },
    { lane: 0, t0: 7.8,  t1: 10.2, text: 'MAYBE TOMORROW.',    col: '#94A3B8' },
    { lane: 2, t0: 9.6,  t1: 11.4, text: 'NOT ENOUGH.',        col: '#FF1E2D' },
    { lane: 0, t0: 25.8, t1: 28.4, text: "IT'S JUST GENETICS.", col: '#C8CDD6' },
    { lane: 0, t0: 29.2, t1: 32.0, text: 'HE GOT LUCKY.',      col: '#94A3B8' },
    { lane: 0, t0: 36.4, t1: 39.0, text: "I'LL START MONDAY.", col: '#C8CDD6' },
    { lane: 2, t0: 41.8, t1: 43.6, text: 'STILL NOT ENOUGH.',  col: '#FF1E2D' },
    { lane: 2, t0: 44.4, t1: 46.8, text: "WHO'S GONNA STOP ME?", col: '#FF1E2D' },
  ];

  const bags = [
    { ang: 0.08, vel: 0, dent: 0, ripple: 0, detached: false, bx: 0, by: 0, bvx: 0, bvy: 0, brot: 0 },
    { ang: 0.05, vel: 0, dent: 0, ripple: 0, detached: false, bx: 0, by: 0, bvx: 0, bvy: 0, brot: 0 },
    { ang: 0.25, vel: 0, dent: 0, ripple: 0, detached: false, bx: 0, by: 0, bvx: 0, bvy: 0, brot: 0 },
  ];

  let motCount = 0, disCount = 0, obsCount = 0;
  let lastMotHit = -100, lastDisHit = -100, lastObsHit = -100;
  let obsHand = 0, disHand = 0, motHand = 0;
  let hitStopLeft = 0;
  let camShake = 0, camShakeX = 0, camShakeY = 0;

  let seed = 1337;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

  const frames = new Array(TOTAL_FRAMES);
  const audioEvents = [];

  const lightningFrames = [Math.round(27.4 * FPS), Math.round(31.8 * FPS)];
  for (const lf of lightningFrames) audioEvents.push({ t: +(lf / FPS).toFixed(3), type: 'thunder' });
  audioEvents.push({ t: 5.45, type: 'glove_drop' });
  audioEvents.push({ t: 6.75, type: 'phone_ding' });
  for (let tt = 7.2; tt < 13.4; tt += 0.48) audioEvents.push({ t: +tt.toFixed(3), type: 'phone_click' });
  for (let tt = 15.2; tt < 23.3; tt += 0.55) audioEvents.push({ t: +tt.toFixed(3), type: 'phone_click' });
  for (let tt = 25.4; tt < 34.3; tt += 0.62) audioEvents.push({ t: +tt.toFixed(3), type: 'phone_click' });
  for (let tt = 36.2; tt < 49.5; tt += 0.68) audioEvents.push({ t: +tt.toFixed(3), type: 'phone_click' });
  audioEvents.push({ t: 9.20, type: 'dis_breath' });
  audioEvents.push({ t: 9.65, type: 'knuckle_crack' });

  const dt = 1 / FPS;

  for (let f = 0; f < TOTAL_FRAMES; f++) {
    const t = f / FPS;
    const seg = getSegment(t);

    if (f === Math.round(14.7 * FPS)) {
      disCount = 3840; obsCount = 14210;
      bags[0].ang = 0; bags[0].vel = 0;
      bags[1].ang = 0.08; bags[2].ang = 0.25;
    } else if (f === Math.round(24.7 * FPS)) {
      disCount = 13410; obsCount = 52880;
    } else if (f === Math.round(35.8 * FPS)) {
      disCount = 48200; obsCount = 215800;
    }

    let motHitNow = false, disHitNow = false, obsHitNow = false, obsPillarNow = false;
    let bwFlash = false, speedLines = 0;
    let gloveBurstNow = false, chainSnapNow = false;

    if (motSet.has(f)) {
      motHitNow = true;
      motCount++;
      lastMotHit = f;
      motHand = 1 - motHand;
      bags[0].vel += 2.2;
      bags[0].dent = 1.0;
      bags[0].ripple = 1.0;
      audioEvents.push({ t: +t.toFixed(3), type: 'mot_thud' });
    }

    if (disSet.has(f)) {
      disHitNow = true;
      disCount++;
      lastDisHit = f;
      disHand = 1 - disHand;
      bags[1].vel += 3.3 + (seg.day >= 100 ? 0.5 : 0);
      bags[1].dent = 1.0;
      bags[1].ripple = 1.0;
      audioEvents.push({ t: +t.toFixed(3), type: 'dis_pop', day: seg.day });
    }

    if (obsBagSet.has(f)) {
      obsHitNow = true;
      obsCount++;
      lastObsHit = f;
      obsHand = 1 - obsHand;
      const isBurst = f === obsGloveBurstFrame;
      bags[2].vel += isBurst ? 7.8 : (5.4 + (seg.day >= 100 ? 1.0 : 0));
      bags[2].dent = 1.35;
      bags[2].ripple = 1.4;
      camShake = Math.max(camShake, isBurst ? 11.0 : (seg.day >= 100 ? 4.2 : 2.6));
      if (isBurst) {
        gloveBurstNow = true;
        bwFlash = true;
        speedLines = 1.0;
        hitStopLeft = 2;
        audioEvents.push({ t: +t.toFixed(3), type: 'glove_burst' });
      } else {
        if (seg.day >= 100 && f % 4 === 0) hitStopLeft = Math.max(hitStopLeft, 1);
        audioEvents.push({ t: +t.toFixed(3), type: 'obs_crack', day: seg.day });
      }
    }

    if (f === obsSnapFrame) {
      obsHitNow = true;
      chainSnapNow = true;
      obsCount++;
      lastObsHit = f;
      obsHand = 1;
      bwFlash = true;
      speedLines = 1.0;
      hitStopLeft = 3;
      camShake = 12.5;
      bags[2].detached = true;
      bags[2].bx = 0; bags[2].by = 0;
      bags[2].bvx = 960; bags[2].bvy = -240;
      bags[2].brot = 0.25;
      audioEvents.push({ t: +t.toFixed(3), type: 'chain_snap' });
    }

    if (obsPillarSet.has(f)) {
      obsPillarNow = true;
      obsCount++;
      lastObsHit = f;
      obsHand = 1 - obsHand;
      camShake = Math.max(camShake, 5.2);
      audioEvents.push({ t: +t.toFixed(3), type: 'pillar_clang' });
    }

    const slowMo = (t >= 19.00 && t <= 19.32) || (t >= 39.80 && t <= 40.15);
    const stepDt = hitStopLeft > 0 ? 0.0 : (slowMo ? dt * 0.28 : dt);
    if (hitStopLeft > 0) hitStopLeft--;

    for (let i = 0; i < 3; i++) {
      const b = bags[i];
      if (!b.detached) {
        const kSpring = i === 2 ? 26.0 : 18.0;
        const damp = i === 2 ? 2.4 : 2.8;
        const acc = -kSpring * Math.sin(b.ang) - damp * b.vel;
        b.vel += acc * stepDt;
        b.ang += b.vel * stepDt;
        b.ang = Math.max(-0.55, Math.min(0.85, b.ang));
        b.dent = Math.max(0, b.dent - stepDt * 6.5);
        b.ripple = Math.max(0, b.ripple - stepDt * 3.8);
      } else {
        b.bx += b.bvx * stepDt;
        b.by += b.bvy * stepDt;
        b.bvy += 980 * stepDt;
        b.brot += 7.5 * stepDt;
        const acc = -22.0 * Math.sin(b.ang) - 1.2 * b.vel;
        b.vel += acc * stepDt;
        b.ang += b.vel * stepDt;
      }
    }

    if (camShake > 0.15) {
      camShakeX = (rnd() * 2 - 1) * camShake;
      camShakeY = (rnd() * 2 - 1) * camShake * 0.75;
      camShake *= 0.76;
    } else {
      camShake = 0; camShakeX = 0; camShakeY = 0;
    }

    let camZoom = 1.0, camFocusX = 540, camFocusY = 960;
    if (t >= 39.2 && t < 46.8) {
      const inP = Math.min(1, (t - 39.2) / 0.7);
      const easeIn = inP * inP * (3 - 2 * inP);
      camZoom = 1.0 + 0.12 * easeIn;
      camFocusX = 540 + 260 * easeIn;
      camFocusY = 960 + 60 * easeIn;
    } else if (t >= 46.8 && t < 47.4) {
      const outP = (t - 46.8) / 0.6;
      const easeOut = 1 - outP * outP * (3 - 2 * outP);
      camZoom = 1.0 + 0.12 * easeOut;
      camFocusX = 540 + 260 * easeOut;
      camFocusY = 960 + 60 * easeOut;
    }

    let lightning = 0;
    for (const lf of lightningFrames) {
      const df = f - lf;
      if (df >= 0 && df <= 4) lightning = Math.max(lightning, df === 0 || df === 2 ? 1.0 : 0.45);
    }

    let obsX = 825;
    if (t >= 42.0 && t < 43.0) {
      const sp = (t - 42.0) / 1.0;
      const e = sp * sp * (3 - 2 * sp);
      obsX = 825 + 108 * e;
    } else if (t >= 43.0) {
      obsX = 933;
    }

    frames[f] = {
      f, t, seg,
      motCount, disCount, obsCount,
      motHitNow, disHitNow, obsHitNow, obsPillarNow,
      gloveBurstNow, chainSnapNow,
      dfMot: f - lastMotHit, dfDis: f - lastDisHit, dfObs: f - lastObsHit,
      motHand, disHand, obsHand,
      bwFlash,
      speedLines: speedLines || (f - obsSnapFrame > 0 && f - obsSnapFrame < 8 ? 1 - (f - obsSnapFrame) / 8 : 0),
      lightning,
      camZoom, camFocusX, camFocusY, camShakeX, camShakeY,
      obsX,
      bags: bags.map(b => ({ ...b })),
      captions: CAPTIONS.filter(c => t >= c.t0 && t <= c.t1).map(c => ({ ...c, p: (t - c.t0) / (c.t1 - c.t0) })),
    };
  }

  return { frames, audioEvents };
}

