import * as THREE from 'three';
import { makeMermaid, makePressureArrows, makeKelpBundle } from './mermaid.js';
import { kf, lerp, smooth, easeOut, easeIn, easeInOut, range, clamp, cam, place, shake } from './anim.js';

export const DURATION = 59.94;

// [start, text, endOrStyle?, style?]
// style: 'red' (#FF3B30 problem), 'cyan' (#00E5FF upgrade), default white
export const CAPTIONS = [
  [0.00, 'If you bolt'], [0.56, 'a human torso'], [1.36, 'onto a fish'], [2.11, 'tail and drop'],
  [2.72, 'into the ocean'], [3.68, 'you die in fifteen', 'red'], [4.64, 'minutes', 'red'],
  [5.28, 'Cold water strips', 'red'], [6.24, 'body heat 25x', 'red'], [7.52, 'faster than'], [8.48, 'air'],
  [9.04, 'while deep pressure', 'red'], [9.92, 'crushes air-filled', 'red'], [11.04, 'human lungs like a', 'red'], [11.92, 'soda can', 'red'],
  [12.64, 'So you wrap'], [13.12, 'the torso in thick'], [14.08, 'whale blubber', 'cyan'], [14.88, 'and collapsible', 'cyan'], [15.68, 'ribs', 'cyan'],
  [16.24, 'Now you survive', 'cyan'], [17.04, 'the cold—until'], [18.08, 'your first'], [18.40, 'tail stroke'],
  [19.10, 'A fish tail'], [20.00, 'swings side to side'], [21.36, 'twisting a human'], [22.24, 'lower back until'],
  [23.04, 'your spine snaps', 'red'], [23.92, 'like dry pasta', 'red'],
  [25.04, 'You fuse the lower'], [25.92, 'spine into rigid', 'cyan'], [26.88, 'dolphin vertebrae', 'cyan'], [28.16, 'braced with'], [29.04, 'steel-cable tendons', 'cyan'],
  [30.16, 'Now you swim', 'cyan'], [31.20, 'fast—except'], [31.92, 'human eyes', 'red'], [32.56, 'go blurry underwater', 'red'],
  [33.92, 'and human ears', 'red'], [34.80, "can't tell which", 'red'], [35.60, 'direction sound comes', 'red'], [36.56, 'from', 'red'],
  [36.96, 'You add clear'], [37.52, 'shark eyelids', 'cyan'], [38.24, 'and forehead', 'cyan'], [38.80, 'sonar clicks', 'cyan'],
  [39.76, 'Now you see', 'cyan'], [40.40, 'and navigate—but', 'cyan'], [41.60, 'fueling a'], [42.36, 'blubber-wrapped mammal'],
  [43.20, 'takes 15,000', 'red'], [44.16, 'calories a day', 'red'],
  [45.04, 'Chewing seaweed', 'red'], [45.84, 'with flat'], [46.32, 'human teeth'], [47.04, 'would take'], [47.52, '20 hours', 'red'], [48.08, 'straight', 'red'],
  [48.56, "You don't need"], [48.96, 'more kelp—you need'], [50.08, 'denser fuel', 'cyan'],
  [51.04, 'So you trade'], [51.60, 'flat molars'], [52.40, 'for razor-sharp', 'cyan'], [53.20, 'conical shark teeth', 'cyan'],
  [54.40, 'and webbed claws', 'cyan'], [55.68, 'turning a fairy-tale'], [56.72, 'singer into a'], [57.88, '300-kilo', 'cyan'],
  [58.48, 'apex predator', 59.74, 'cyan'],
];

// Split-second black dip right after "denser fuel" before the Apex Predator reveal
export const FADES = [[50.72, 50.82, 50.92, 51.04]];

// ---------- 2D HUD / FX helpers ----------
function drawFrostVignette(ctx, amount) {
  if (amount <= 0) return;
  const g = ctx.createRadialGradient(360, 560, 140, 360, 560, 660);
  g.addColorStop(0, 'rgba(0,229,255,0)');
  g.addColorStop(0.65, `rgba(0,229,255,${(0.18 * amount).toFixed(3)})`);
  g.addColorStop(1, `rgba(180,248,255,${(0.62 * amount).toFixed(3)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 720, 1280);
}

function drawCalorieMeter(ctx, pct, t) {
  const x = 90, y = 175, w = 540, h = 44;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 18, 28, 0.84)';
  ctx.strokeStyle = '#FF3B30';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(x - 16, y - 52, w + 32, h + 74, 16);
  ctx.fill();
  ctx.stroke();

  ctx.font = '900 26px Cap, sans-serif';
  ctx.fillStyle = '#FF3B30';
  ctx.textAlign = 'left';
  ctx.fillText('DAILY TARGET: 15,000 KCAL', x, y - 16);
  ctx.textAlign = 'right';
  const blink = Math.sin(t * 14) > 0 ? '#FF3B30' : '#FFFFFF';
  ctx.fillStyle = blink;
  ctx.fillText(`${Math.round(pct * 100)}%`, x + w, y - 16);

  ctx.fillStyle = 'rgba(255,59,48,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();

  ctx.fillStyle = '#FF3B30';
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(18, w * pct), h, 10);
  ctx.fill();
  ctx.restore();
}

function drawConfusedSonar(ctx, t) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 59, 48, 0.72)';
  ctx.lineWidth = 4;
  for (let side of [-1, 1]) {
    const cx = 360 + side * 210;
    const cy = 460;
    for (let i = 0; i < 3; i++) {
      const p = (t * 1.4 + i * 0.33 + (side > 0 ? 0.17 : 0)) % 1;
      ctx.globalAlpha = Math.sin(p * Math.PI) * 0.85;
      ctx.beginPath();
      const ang = side * Math.sin(t * 5 + i) * 0.8;
      ctx.arc(cx, cy, 24 + p * 120, ang - 0.65, ang + 0.65);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 0.9;
  ctx.font = '800 24px Cap, sans-serif';
  ctx.fillStyle = '#FF3B30';
  ctx.textAlign = 'center';
  ctx.fillText('? AUDIO DIRECTION LOST ?', 360, 210);
  ctx.restore();
}

function drawNightVisionHud(ctx, k, t) {
  if (k <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(0, 229, 255, ${(0.55 * k).toFixed(3)})`;
  ctx.lineWidth = 2.5;
  // Corner brackets inside Instagram safe area
  const l = 76, r = 644, top = 165, bot = 840, len = 34;
  ctx.beginPath();
  ctx.moveTo(l, top + len); ctx.lineTo(l, top); ctx.lineTo(l + len, top);
  ctx.moveTo(r - len, top); ctx.lineTo(r, top); ctx.lineTo(r, top + len);
  ctx.moveTo(l, bot - len); ctx.lineTo(l, bot); ctx.lineTo(l + len, bot);
  ctx.moveTo(r - len, bot); ctx.lineTo(r, bot); ctx.lineTo(r, bot - len);
  ctx.stroke();

  ctx.font = '800 20px Cap, sans-serif';
  ctx.fillStyle = `rgba(0, 229, 255, ${(0.9 * k).toFixed(3)})`;
  ctx.textAlign = 'left';
  ctx.fillText('OPTICS: SHARK MEMBRANE LOCKED', l + 12, top + 30);
  ctx.fillText(`SONAR PING: ${(140 + Math.sin(t * 8) * 12).toFixed(0)} kHz`, l + 12, top + 58);
  ctx.restore();
}

// ---------- SHOTS ----------
export const SHOTS = [
  // SHOT 0 (0.00 - 5.28): Beat 1A — Punch-zoom onto hybrid mermaid dropping into ocean
  {
    start: 0.00, end: 5.28,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x1aa6d1, mid: 0x0c5b85, horizon: 0x052c4a, floorC: 0x021222 } });
      const m = makeMermaid();
      scene.add(m.root);
      const camera = cam(36);
      return {
        scene, camera,
        update(lt, t) {
          // Drop into the ocean from above, settle into hero framing
          const drop = easeOut(range(lt, 0.0, 1.4));
          m.root.position.set(0, lerp(0.85, 0.18, drop) + Math.sin(t * 2.2) * 0.04, 0);
          m.root.rotation.set(0.08, Math.sin(t * 0.9) * 0.18, 0);
          m.arms.lSh.rotation.set(-0.15, 0, -0.35 - Math.sin(t * 2.5) * 0.10);
          m.arms.rSh.rotation.set(-0.15, 0, 0.35 + Math.sin(t * 2.5) * 0.10);
          m.arms.lEl.rotation.set(-0.3, 0, 0);
          m.arms.rEl.rotation.set(-0.3, 0, 0);
          m.setTail(t * 4.2, { mode: 'fish', amp: 0.24 });

          // Punch-zoom 100% -> 118% in first 0.25s, then subtle push-in
          const punch = easeOut(range(lt, 0.0, 0.25));
          const z = lerp(4.45, 3.75, punch) - lt * 0.05;
          const s = shake(t, 0.8, 1);
          place(camera, [s[0], 0.22 + s[1], z], [0, 0.08, 0]);
          return { bloom: 0.35 };
        },
      };
    },
  },

  // SHOT 1 (5.28 - 12.64): Beat 1B — Cyan frost vignette + X-ray blue lungs crushed by red pressure arrows
  {
    start: 5.28, end: 12.64,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x09456b, mid: 0x052845, horizon: 0x021629, floorC: 0x010912 }, fogDensity: 0.08 });
      const m = makeMermaid();
      m.setXray(true, 0.24);
      scene.add(m.root);
      const arrows = makePressureArrows();
      arrows.group.position.set(0, 0.34, 0.05);
      m.torso.add(arrows.group);
      const camera = cam(32);
      return {
        scene, camera,
        update(lt, t) {
          const frost = smooth(range(lt, 0.0, 3.2));
          const crush = easeInOut(range(lt, 3.8, 6.8));
          m.root.position.set(0, 0.02 + Math.sin(t * 2.5) * 0.02, 0);
          m.root.rotation.set(0, Math.sin(t * 0.8) * 0.14, 0);
          m.arms.lSh.rotation.set(-0.35, 0, 0.35);
          m.arms.rSh.rotation.set(-0.35, 0, -0.35);
          m.setTail(t * 3.2, { mode: 'fish', amp: 0.16 });
          m.setLungs(true, crush);
          arrows.group.visible = lt > 3.5;
          arrows.setProgress(crush);

          const slamShake = lt > 4.2 && lt < 6.9 ? 2.6 : 0.7;
          const s = shake(t * 3.0, slamShake, 7);
          place(camera, [s[0], 0.36 + s[1], lerp(1.95, 1.52, smooth(range(lt, 0, 6.5)))], [0, 0.28, 0]);
          return {
            bloom: 0.7 + crush * 0.6,
            drawFx(ctx) { drawFrostVignette(ctx, frost); },
          };
        },
      };
    },
  },

  // SHOT 2 (12.64 - 16.24): Beat 2A — Whip-pan to torso; whale blubber + collapsible cyan wireframe ribs snap on
  {
    start: 12.64, end: 16.24,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x0e6e96, mid: 0x074066, horizon: 0x04233d, floorC: 0x02101e } });
      const m = makeMermaid();
      scene.add(m.root);
      const camera = cam(33);
      return {
        scene, camera,
        update(lt, t) {
          const snap = easeOut(range(lt, 0.4, 2.2));
          m.root.position.set(0, 0.04, 0);
          m.root.rotation.set(0, lerp(-0.55, 0.25, easeOut(range(lt, 0, 3.2))), 0);
          m.arms.lSh.rotation.set(0, 0, 0.55);
          m.arms.rSh.rotation.set(0, 0, -0.55);
          m.setTail(t * 3.6, { mode: 'fish', amp: 0.18 });
          m.setXray(true, 0.42);
          m.setBlubber(true, snap);

          const whip = easeOut(range(lt, 0, 0.28));
          const s = shake(t, 0.7, 3);
          place(camera, [lerp(1.4, 0.0, whip) + s[0], 0.32 + s[1], lerp(2.3, 1.85, snap)], [0, 0.24, 0]);
          return { bloom: 0.65 };
        },
      };
    },
  },

  // SHOT 3 (16.24 - 25.04): Beat 2B — Fish-tail kick twists lower back until X-ray spine snaps sideways + red ripple + white flash
  {
    start: 16.24, end: 25.04,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x0a5378, mid: 0x06304e, horizon: 0x031a30, floorC: 0x010a15 } });
      const m = makeMermaid();
      m.setXray(true, 0.26);
      m.setBlubber(true, 1.0);
      scene.add(m.root);

      // 3D red force-ripple rings erupting at the snapping lower vertebrae
      const rippleGroup = new THREE.Group();
      rippleGroup.position.set(0, -0.02, 0.14);
      const rRings = [];
      for (let i = 0; i < 3; i++) {
        const rm = new THREE.MeshBasicMaterial({ color: 0xff2b20, transparent: true, opacity: 0, side: THREE.DoubleSide });
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 10, 40), rm);
        rippleGroup.add(ring);
        rRings.push(ring);
      }
      scene.add(rippleGroup);
      const camera = cam(34);
      return {
        scene, camera,
        update(lt, t) {
          // Spine snap happens right at "your spine snaps" (t=23.04 => lt=6.80)
          const snapK = easeOut(range(lt, 6.65, 7.25));
          const flashRed = range(lt, 5.8, 6.75);
          const kickSpeed = lt < 2.8 ? 3.5 : lerp(3.5, 9.5, range(lt, 2.8, 6.6));
          const kickAmp = lt < 6.7 ? lerp(0.18, 0.42, range(lt, 2.5, 6.6)) : 0.42;

          m.root.position.set(0, 0.12, 0);
          m.root.rotation.set(0.05, Math.sin(lt * 1.4) * 0.25, snapK * -0.14);
          m.arms.lSh.rotation.set(-0.2, 0, 0.45);
          m.arms.rSh.rotation.set(-0.2, 0, -0.45);
          m.setTail(lt < 6.7 ? lt * kickSpeed : 6.7 * kickSpeed, { mode: 'fish', amp: kickAmp });
          m.setSpine(true, snapK, flashRed);

          const rp = range(lt, 6.72, 8.3);
          for (let i = 0; i < rRings.length; i++) {
            const p = clamp((rp - i * 0.14) / 0.72);
            rRings[i].scale.setScalar(0.5 + p * 3.8);
            rRings[i].material.opacity = rp > 0 ? Math.sin(p * Math.PI) * 0.95 : 0;
          }
          const impactShake = lt > 6.65 && lt < 7.6 ? 4.2 : 0.9;
          const s = shake(t * 4, impactShake, 11);
          const z = lerp(2.85, 1.85, smooth(range(lt, 2.0, 6.6)));
          place(camera, [s[0], 0.08 + s[1], z], [0, -0.02, 0]);
          // 3-frame white flash right at spine snap (6.72 - 6.84)
          const flash = lt >= 6.72 && lt <= 6.84 ? 0.85 : 0;
          return { bloom: 0.75 + snapK * 0.8, flash };
        },
      };
    },
  },

  // SHOT 4 (25.04 - 30.16): Beat 3A — Magnetic snap rotates tail fluke horizontal + locks dolphin vertebrae & steel-cable tendons
  {
    start: 25.04, end: 30.16,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x107aa8, mid: 0x08486e, horizon: 0x042642, floorC: 0x021020 } });
      const m = makeMermaid();
      m.setXray(true, 0.35);
      m.setBlubber(true, 0.8);
      scene.add(m.root);
      const camera = cam(34);
      return {
        scene, camera,
        update(lt, t) {
          const rotK = easeInOut(range(lt, 0.5, 2.1));
          const rigK = easeOut(range(lt, 1.6, 3.6));
          m.root.position.set(0, 0.25, 0);
          m.root.rotation.set(0.12, lerp(0.5, -0.35, smooth(range(lt, 0, 4.8))), 0);
          m.arms.lSh.rotation.set(0.1, 0, 0.25);
          m.arms.rSh.rotation.set(0.1, 0, -0.25);
          // Rotate fluke from vertical (PI/2) to horizontal (0)
          m.setTail(t * 4.5, { mode: 'dolphin', amp: 0.22 * rotK, flukeRoll: lerp(Math.PI / 2, 0, rotK) });
          m.setDolphinRig(true, rigK);

          const s = shake(t, 0.8, 15);
          place(camera, [lerp(-0.9, 0.6, smooth(range(lt, 0, 5.0))) + s[0], -0.15 + s[1], 2.55], [0, -0.22, 0]);
          return { bloom: 0.7 };
        },
      };
    },
  },

  // SHOT 5 (30.16 - 36.96): Beat 3B — Fast dolphin swim, then murky POV blur + erratic ear sonar waves
  {
    start: 30.16, end: 36.96,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x116b87, mid: 0x083e54, horizon: 0x042333, floorC: 0x02101a }, fogDensity: 0.10 });
      const m = makeMermaid();
      m.setBlubber(true, 0.65);
      m.setDolphinRig(true, 1.0);
      scene.add(m.root);
      const camera = cam(36);
      return {
        scene, camera,
        update(lt, t) {
          // Fast dolphin swimming glide
          m.root.position.set(0, 0.10 + Math.sin(t * 5.2) * 0.08, 0);
          m.root.rotation.set(0.32, Math.sin(lt * 0.7) * 0.22, 0);
          m.arms.lSh.rotation.set(0.25, 0, 0.2);
          m.arms.rSh.rotation.set(0.25, 0, -0.2);
          m.setTail(t * 6.8, { mode: 'dolphin', amp: 0.28, flukeRoll: 0 });

          // Blur slams on at "human eyes go blurry underwater" (t=31.92 => lt=1.76)
          const blurAmt = smooth(range(lt, 1.7, 2.3)) * 8.5;
          const sonarErr = lt > 3.6;
          const s = shake(t * 1.8, 1.1, 21);
          place(camera, [s[0], 0.42 + s[1], lerp(2.7, 1.45, smooth(range(lt, 0, 3.5)))], [0, 0.45, 0]);
          return {
            blur: blurAmt,
            bloom: 0.4,
            drawFx(ctx, _lt, _t) { if (sonarErr) drawConfusedSonar(ctx, _t); },
          };
        },
      };
    },
  },

  // SHOT 6 (36.96 - 41.60): Beat 4A — Extreme face close-up: clear shark eyelids sweep across eyes + cyan forehead sonar rings
  {
    start: 36.96, end: 41.60,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x0c5f7d, mid: 0x06354d, horizon: 0x031c2e, floorC: 0x010c16 } });
      const m = makeMermaid();
      scene.add(m.root);
      const camera = cam(28);
      return {
        scene, camera,
        update(lt, t) {
          const lidSweep = easeInOut(range(lt, 0.45, 1.15));
          const sonarOn = lt > 1.5;
          m.root.position.set(0, 0, 0);
          m.root.rotation.set(0, Math.sin(lt * 0.6) * 0.08, 0);
          m.setSharkEyelids(true, lidSweep);
          m.setSonar(sonarOn, lt - 1.5);

          // Blurry BEFORE eyelid closes, razor-sharp night-vision AFTER!
          const blurAmt = (1 - smooth(range(lt, 0.6, 1.1))) * 6.0;
          const nv = smooth(range(lt, 0.9, 1.35));
          const s = shake(t, 0.5, 29);
          place(camera, [s[0], 0.77 + s[1], lerp(0.95, 1.12, smooth(range(lt, 1.4, 4.4)))], [0, 0.75, 0]);
          return {
            blur: blurAmt,
            bloom: 0.85,
            exposure: 1.05 + nv * 0.18,
            drawFx(ctx, _lt, _t) { drawNightVisionHud(ctx, nv, _t); },
          };
        },
      };
    },
  },

  // SHOT 7 (41.60 - 48.56): Beat 4B — 400% speed-ramp seaweed chewing montage + red 15,000 KCAL meter stuck at 4%
  {
    start: 41.60, end: 48.56,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x0e6e78, mid: 0x074048, horizon: 0x032228, floorC: 0x011014 } });
      const m = makeMermaid();
      m.setBlubber(true, 1.0);
      scene.add(m.root);
          const kelp = makeKelpBundle();
      kelp.group.position.set(0, 0.50, 0.25);
      scene.add(kelp.group);
      const camera = cam(34);
      return {
        scene, camera,
        update(lt, t) {
          // Comical 400% rapid chewing motion
          const chew = Math.sin(t * 28);
          m.root.position.set(0, 0.04, 0);
          m.head.rotation.x = chew * 0.12;
          m.mouthGroup.scale.y = 0.7 + Math.abs(chew) * 0.9;
          m.arms.lSh.rotation.set(-0.85 + chew * 0.22, 0.25, -0.22);
          m.arms.rSh.rotation.set(-0.85 - chew * 0.22, -0.25, 0.22);
          m.arms.lEl.rotation.set(-1.1, 0, 0);
          m.arms.rEl.rotation.set(-1.1, 0, 0);
          m.setTail(t * 9.0, { mode: 'dolphin', amp: 0.16, flukeRoll: 0 });
          kelp.wave(t * 3.0);
          kelp.group.position.set(0, 0.56 + Math.abs(chew) * 0.04, 0.24);

          const s = shake(t * 3, 1.0, 33);
          place(camera, [s[0], 0.62 + s[1], 1.78], [0, 0.58, 0]);
          const pct = lerp(0.01, 0.04, smooth(range(lt, 0.4, 6.5)));
          return {
            bloom: 0.4,
            drawFx(ctx, _lt, _t) { drawCalorieMeter(ctx, pct, _t); },
          };
        },
      };
    },
  },

  // SHOT 8 (48.56 - 51.04): Beat 5A — "You don't need more kelp—you need denser fuel" (darkening abyss + cut to black)
  {
    start: 48.56, end: 51.04,
    build({ makeStage }) {
      const scene = makeStage({ palette: { top: 0x05283d, mid: 0x021424, horizon: 0x010a14, floorC: 0x000408 }, fogDensity: 0.11 });
      const m = makeMermaid();
      m.setBlubber(true, 1.0);
      scene.add(m.root);
      const kelp = makeKelpBundle();
      scene.add(kelp.group);
      const camera = cam(32);
      return {
        scene, camera,
        update(lt, t) {
          // Toss kelp away downward
          const toss = easeIn(range(lt, 0.1, 1.2));
          kelp.group.position.set(toss * 1.4, 0.35 - toss * 1.6, 0.3);
          kelp.group.rotation.z = toss * 1.8;

          m.root.position.set(0, 0.06, 0);
          m.arms.lSh.rotation.set(-0.3, 0, 0.5);
          m.arms.rSh.rotation.set(-0.3, 0, -0.5);
          m.setTail(t * 4.0, { mode: 'dolphin', amp: 0.2, flukeRoll: 0 });
          const s = shake(t, 0.9, 41);
          place(camera, [s[0], 0.48 + s[1], lerp(1.9, 1.25, easeIn(range(lt, 0, 2.3)))], [0, 0.56, 0]);
          return { bloom: 0.55, exposure: lerp(1.0, 0.65, range(lt, 1.2, 2.3)) };
        },
      };
    },
  },

  // SHOT 9 (51.04 - 59.94): Beat 5B — 300kg Armored Deep-Sea Apex Predator Reveal + Conical Shark Teeth & Webbed Claws + Loop Dissolve
  {
    start: 51.04, end: 59.94,
    build({ makeStage }) {
      const scene = makeStage({
        palette: { top: 0x0b4c6e, mid: 0x042338, horizon: 0x02101d, floorC: 0x00060c },
        sun: 2.9, fogDensity: 0.055,
      });
      const apex = makeMermaid({ apex: true });
      scene.add(apex.root);
      const camera = cam(36);
      return {
        scene, camera,
        update(lt, t) {
          // Gliding forward menacingly through volumetric rays
          apex.root.position.set(0, 0.08 + Math.sin(t * 2.4) * 0.05, 0);
          apex.root.rotation.set(0.10, Math.sin(lt * 0.7) * 0.22, 0);
          // Raise webbed claws outward/forward during teeth/claws beat (lt 2.0 - 5.2)
          const clawUp = smooth(range(lt, 1.6, 3.0)) * (1 - smooth(range(lt, 5.2, 6.4)));
          apex.arms.lSh.rotation.set(-0.25 - clawUp * 0.75, 0.20 * clawUp, -0.45);
          apex.arms.rSh.rotation.set(-0.25 - clawUp * 0.75, -0.20 * clawUp, 0.45);
          apex.arms.lEl.rotation.set(-0.45 - clawUp * 0.40, 0, 0);
          apex.arms.rEl.rotation.set(-0.45 - clawUp * 0.40, 0, 0);
          apex.mouthGroup.scale.y = 1.0 + clawUp * 0.45;
          apex.setTail(t * 5.4, { mode: 'dolphin', amp: 0.28, flukeRoll: 0 });
          apex.setSonar(lt > 5.5, lt);

          // Whip-zoom out reveal -> punch-zoom onto conical shark teeth & claws -> hero wide predator shot
          let pos, look;
          if (lt < 2.1) {
            const k = easeOut(range(lt, 0, 1.2));
            pos = [0, 0.22, lerp(1.5, 3.35, k)];
            look = [0, 0.05, 0];
          } else if (lt < 5.3) {
            const k = easeOut(range(lt, 2.1, 2.8));
            pos = [lerp(0, 0.12, k), lerp(0.22, 0.68, k), lerp(3.35, 1.15, k)];
            look = [0, lerp(0.05, 0.68, k), 0];
          } else {
            const k = easeInOut(range(lt, 5.3, 7.6));
            pos = [lerp(0.12, 0, k), lerp(0.68, 0.15, k), lerp(1.15, 3.75, k)];
            look = [0, lerp(0.68, -0.08, k), 0];
          }
          const s = shake(t * 1.4, 1.0, 55);
          place(camera, [pos[0] + s[0], pos[1] + s[1], pos[2]], look);
          return { bloom: 0.85, exposure: 1.14 };
        },
      };
    },
  },
];
