import * as THREE from 'three';
import { makeCharacter, sittingPose } from './characters.js';
import {
  makeCafeSet,
  makeLoungeSet,
  makeGroupTableSet,
  makeChair,
  makeCoffeeCup,
  makePhoneProp,
  makeFloatingHearts,
} from './environments.js';
import {
  drawTopBadge,
  drawSplitChrome,
  drawGlanceBadge,
  drawOrbitHud,
  drawThoughtBubble,
  drawSightlineHud,
  drawCheckmarksAndRule,
  project3D,
} from './hud.js';
import { cam, place, shake, kf, range, smooth, easeOut, clamp } from './anim.js';

// Subtle warm loop fade at very start and very end for seamless 60s loop
export const FADES = [
  [0.00, 0.00, 0.02, 0.16],
  [59.72, 59.98, 60.00, 60.00],
];

// Blink helper: deterministic natural eye blinks at given timestamps
function blinkAt(t, times = [1.4, 4.1, 6.3, 8.8]) {
  let b = 0;
  for (const bt of times) {
    const dt = Math.abs(t - bt);
    if (dt < 0.09) b = Math.max(b, Math.cos((dt / 0.09) * (Math.PI / 2)));
  }
  return b;
}

// ---------- BEAT 1A [0.00 - 5.20]: SPLIT COMPARISON (CLICHE vs REALITY) ----------
function shotBeat1Split({ makeStage }) {
  // Left scene: exaggerated pop-pink cartoon cliché
  const leftScene = makeStage({
    palette: { top: 0xff8ec4, mid: 0xff69b4, horizon: 0xffb3d9, floorC: 0x802a58 },
    fogColor: 0xffa6d2,
    fogDensity: 0.03,
    sunColor: 0xffe0f0,
    sun: 2.3,
    rimColor: 0xff4da6,
    motes: false,
  });
  const leftFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12),
    new THREE.MeshStandardMaterial({ color: 0xf7a8ce, roughness: 0.7 })
  );
  leftFloor.rotation.x = -Math.PI / 2;
  leftFloor.receiveShadow = true;
  leftScene.add(leftFloor);

  const cliche = makeCharacter('cliche');
  cliche.root.position.set(0, 0, 0);
  leftScene.add(cliche.root);
  const hearts = makeFloatingHearts(8);
  leftScene.add(hearts.group);
  const leftCam = cam(32);

  // Right scene: warm coffee shop reality (Claire adjusting sleeve + quick glance)
  const rightScene = makeStage({
    sunDir: [-2.8, 6.2, 4.5],
    sun: 2.6,
    rimColor: 0xffca7a,
    rimInt: 1.25,
  });
  makeCafeSet(rightScene);
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5d3d28, roughness: 0.65 });
  const chairC = makeChair(darkWood, 0x6e4738);
  chairC.position.set(0, 0, -0.34);
  rightScene.add(chairC);

  const claire = makeCharacter('claire');
  claire.root.position.set(0, 0, -0.30);
  rightScene.add(claire.root);

  const alexBg = makeCharacter('alex');
  alexBg.root.position.set(0.85, 0, -1.65);
  alexBg.root.rotation.y = -0.65;
  rightScene.add(alexBg.root);

  const rightCam = cam(32);

  return {
    scene: rightScene,
    camera: rightCam,
    update(lt, t) {
      // Left: cartoon swaying + heart eyes pulsing + big wave
      const sway = Math.sin(t * 4.5) * 0.08;
      cliche.setPose({
        spine: [0.06, sway, sway * 0.5],
        head: [-0.05 + Math.sin(t * 6) * 0.05, Math.sin(t * 3) * 0.12, 0.10],
        lSh: [-0.65, 0, 0.55 + Math.sin(t * 7) * 0.2],
        lEl: [-1.1, 0, -0.35],
        rSh: [-0.65, 0, -0.55 - Math.sin(t * 7) * 0.2],
        rEl: [-1.1, 0, 0.35],
      });
      cliche.setMouth(0.45 + 0.25 * Math.sin(t * 9));
      cliche.setSmile(1.0);
      cliche.pulseHearts(t);
      hearts.update(t);

      // Stamp shake on left camera at t=3.55
      const stampP = range(t, 3.50, 4.10);
      const shk = stampP > 0 && stampP < 0.55 ? shake(t * 5, 2.2 * (1 - stampP * 1.8), 3) : [0, 0, 0];
      place(leftCam, [0.02 + shk[0], 1.46 + shk[1], 2.55], [0, 1.24, 0]);

      // Right: Claire sitting at café table, right hand gently tugging left sleeve cuff, sneaking quick glance
      const glance = smooth(range(t, 1.8, 2.4)) * (1 - smooth(range(t, 3.8, 4.35)));
      const sleeveTug = Math.sin(t * 3.8) * 0.04;
      const baseSit = sittingPose(0.06);
      claire.setPose({
        ...baseSit,
        head: [0.04 - glance * 0.06, -0.18 * glance + 0.05, -0.05],
        lSh: [-0.52, 0.28, 0.14],
        lEl: [-0.95, 0, -0.38],
        rSh: [-0.58 + sleeveTug, -0.35, -0.15],
        rEl: [-1.05 - sleeveTug, 0, 0.52],
      });
      claire.setGaze(-0.46 * glance + 0.12, 0.05);
      claire.setBlink(blinkAt(t, [1.2, 3.9]));
      claire.setSmile(0.32);
      claire.setBlush(0.24 * glance);

      const dr = shake(t, 0.45, 7);
      place(rightCam, [-0.10 + dr[0], 1.28 + dr[1], 1.88], [0.02, 1.02, -0.28]);

      return {
        split: {
          splitX: 360,
          left: { scene: leftScene, camera: leftCam, opts: { bloom: 0.65, exposure: 1.08 } },
          right: { scene: rightScene, camera: rightCam, opts: { dof: { focus: 2.05, aperture: 0.0022, maxblur: 0.01 }, bloom: 0.35 } },
          drawOverlay(ctx) {
            drawSplitChrome(ctx, 360, 'MOVIE CLICHÉ', 'REAL ATTRACTION', stampP);
            if (glance > 0.25) {
              drawGlanceBadge(ctx, 540, 760, 'SUBTLE GLANCE + SLEEVE TUG', glance, '#00E5FF');
            }
          },
        },
      };
    },
  };
}

// ---------- BEAT 1B [5.20 - 10.48]: REALITY HERO CLOSE-UP ----------
function shotBeat1Reality({ makeStage }) {
  const scene = makeStage({ sunDir: [-2.8, 6.2, 4.5], sun: 2.6, rimColor: 0xffc97e, rimInt: 1.3 });
  makeCafeSet(scene);
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5d3d28, roughness: 0.65 });
  const chairC = makeChair(darkWood, 0x6e4738);
  chairC.position.set(0, 0, -0.34);
  scene.add(chairC);

  const claire = makeCharacter('claire');
  claire.root.position.set(0, 0, -0.30);
  scene.add(claire.root);

  const alex = makeCharacter('alex');
  alex.root.position.set(0.95, 0, -1.7);
  alex.root.rotation.y = -0.65;
  scene.add(alex.root);

  const camera = cam(30);

  return {
    scene,
    camera,
    update(lt, t) {
      const k = range(t, 5.20, 10.48);
      // Glance nervously up toward Alex around t=6.8..8.5, then shyly look down with soft smile
      const glance = smooth(range(t, 6.4, 7.0)) * (1 - smooth(range(t, 8.6, 9.2)));
      const tug = Math.sin(t * 4.2) * 0.05;
      const baseSit = sittingPose(0.08);
      claire.setPose({
        ...baseSit,
        head: [0.06 - glance * 0.09, 0.16 - 0.34 * glance, -0.06 + glance * 0.08],
        lSh: [-0.50, 0.28, 0.12],
        lEl: [-0.95, 0, -0.36],
        rSh: [-0.56 + tug, -0.36, -0.16],
        rEl: [-1.08 - tug, 0, 0.54],
      });
      claire.setGaze(-0.44 * glance + 0.08, glance * 0.08 - 0.06 * (1 - glance));
      claire.setBlink(blinkAt(t, [6.2, 8.5, 9.8]));
      claire.setSmile(0.35 + 0.35 * smooth(range(t, 8.3, 9.8)));
      claire.setBlush(0.20 + 0.26 * smooth(range(t, 7.0, 9.5)));
      claire.setBrows(0.15 * glance, 0.35 * glance);

      const dr = shake(t, 0.4, 11);
      const cz = 1.62 - k * 0.22;
      place(camera, [-0.16 + dr[0], 1.28 + dr[1], cz], [0.0, 1.02, -0.28]);

      return {
        dof: { focus: cz + 0.28, aperture: 0.0026, maxblur: 0.012 },
        bloom: 0.38,
        drawFx(ctx) {
          drawTopBadge(ctx, 'REALITY', 'SUBTLE NERVOUSNESS & EFFORT', '#FFD60A', smooth(range(t, 5.3, 5.8)));
        },
      };
    },
  };
}

// ---------- BEAT 2 [10.48 - 19.63]: SIGN 1 — ENGINEERED PROXIMITY ----------
function shotBeat2Orbit({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0xffe9c9, mid: 0xf6d3a7, horizon: 0xdfb184, floorC: 0x705139 },
    sunDir: [-3.5, 6.8, 3.8],
    sun: 2.5,
  });
  makeLoungeSet(scene);

  const alex = makeCharacter('alex');
  alex.root.position.set(0.58, 0, -0.22);
  alex.root.rotation.y = -0.55;
  scene.add(alex.root);

  const claire = makeCharacter('claire');
  scene.add(claire.root);

  const f1 = makeCharacter('friend1');
  const f2 = makeCharacter('friend2');
  const f3 = makeCharacter('friend3');
  scene.add(f1.root, f2.root, f3.root);

  const camera = cam(34);

  return {
    scene,
    camera,
    update(lt, t) {
      // Friends walk from center-left group out toward exit door (-2.4, 0, -2.0)
      const walkP = smooth(range(t, 11.4, 16.2));
      const stride = Math.sin(t * 7.5) * 0.42 * (walkP > 0.02 && walkP < 0.98 ? 1 : 0);

      const placeWalker = (ch, startPos, endPos, phase) => {
        const px = THREE.MathUtils.lerp(startPos[0], endPos[0], walkP);
        const pz = THREE.MathUtils.lerp(startPos[2], endPos[2], walkP);
        ch.root.position.set(px, Math.abs(Math.sin(t * 7.5 + phase)) * 0.025 * (walkP < 0.98 ? 1 : 0), pz);
        ch.root.rotation.y = -2.35;
        const s = Math.sin(t * 7.5 + phase) * 0.42 * (walkP < 0.96 ? 1 : 0);
        ch.setPose({
          lHip: [s, 0, 0],
          rHip: [-s, 0, 0],
          lKn: [Math.max(0, -s * 0.8), 0, 0],
          rKn: [Math.max(0, s * 0.8), 0, 0],
          lSh: [-s * 0.7, 0, 0.08],
          rSh: [s * 0.7, 0, -0.08],
        });
      };
      placeWalker(f1, [-0.55, 0, -0.35], [-2.35, 0, -2.05], 0);
      placeWalker(f2, [-0.85, 0, -0.65], [-2.55, 0, -2.25], 1.2);
      placeWalker(f3, [-0.25, 0, -0.75], [-2.15, 0, -2.15], 2.4);

      // Claire starts near friends, takes 2 steps toward water dispenser, pauses right next to Alex!
      const lingerP = smooth(range(t, 11.2, 14.5));
      const cx = THREE.MathUtils.lerp(-0.22, -0.06, lingerP);
      const cz = THREE.MathUtils.lerp(-0.25, -0.30, lingerP);
      claire.root.position.set(cx, 0, cz);
      claire.root.rotation.y = THREE.MathUtils.lerp(-1.2, 1.05, smooth(range(t, 12.8, 14.8)));

      const cStep = Math.sin(t * 6.5) * 0.25 * (1 - smooth(range(t, 13.8, 14.6))) * smooth(range(t, 11.2, 12.0));
      const talking = smooth(range(t, 16.0, 16.5)) * (1 - smooth(range(t, 19.3, 19.6)));
      claire.setPose({
        spine: [0.05, 0.06 * talking, 0],
        head: [-0.04, 0.14 * talking, 0.05],
        lHip: [cStep, 0, 0],
        rHip: [-cStep, 0, 0],
        lSh: [-0.35, 0.12, 0.10],
        lEl: [-0.85, 0, -0.25],
        rSh: [-0.18, 0, -0.10],
        rEl: [-0.35, 0, 0.15],
      });
      claire.setMouth(talking * Math.abs(Math.sin(t * 11)) * 0.45);
      claire.setSmile(0.45 + 0.25 * talking);
      claire.setBlink(blinkAt(t, [12.5, 15.8, 18.4]));
      claire.setGaze(0.25 * talking, 0.04);

      // Alex turns slightly toward her and smiles
      const alexReact = smooth(range(t, 14.5, 16.0));
      alex.root.rotation.y = THREE.MathUtils.lerp(-0.35, -1.05, alexReact);
      alex.setPose({
        head: [0, -0.12 * alexReact, -0.04 * alexReact],
        rSh: [-0.38, -0.1, -0.1],
        rEl: [-0.88, 0, 0.2],
      });
      alex.setSmile(0.25 + 0.5 * alexReact);
      alex.setBlink(blinkAt(t, [13.4, 17.2]));

      const dr = shake(t, 0.4, 21);
      const camX = THREE.MathUtils.lerp(-0.22, 0.24, smooth(range(t, 11.5, 16.5)));
      const camZ = THREE.MathUtils.lerp(3.15, 2.82, smooth(range(t, 11.5, 16.5)));
      place(camera, [camX + dr[0], 1.54 + dr[1], camZ], [0.22, 1.24, -0.35]);

      const orbitCenter = project3D(new THREE.Vector3(0.26, 0.28, -0.26), camera);

      return {
        dof: { focus: 2.75, aperture: 0.0018, maxblur: 0.008 },
        bloom: 0.35,
        drawFx(ctx) {
          drawTopBadge(ctx, 'SIGN 01', 'ENGINEERED PROXIMITY', '#00E5FF', smooth(range(t, 10.6, 11.2)));
          const orbAlpha = smooth(range(t, 13.5, 14.5));
          if (orbAlpha > 0.02) {
            drawOrbitHud(ctx, clamp(orbitCenter.x, 190, 530), clamp(orbitCenter.y, 580, 740), 155, 44, t, orbAlpha);
          }
        },
      };
    },
  };
}

// ---------- BEAT 3 [19.63 - 30.45]: SIGN 2 — SELECTIVE MEMORY ----------
function shotBeat3Memory({ makeStage }) {
  const scene = makeStage({ sunDir: [-2.6, 6.4, 4.2], sun: 2.6, rimColor: 0xffc670, rimInt: 1.3 });
  makeCafeSet(scene);
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x5d3d28, roughness: 0.65 });

  const c1 = makeChair(darkWood, 0x6e4738); c1.position.set(-0.46, 0, 0.12); c1.rotation.y = 1.45;
  const c2 = makeChair(darkWood, 0x4b6355); c2.position.set(0.48, 0, 0.12); c2.rotation.y = -1.45;
  scene.add(c1, c2);

  const claire = makeCharacter('claire');
  claire.root.position.set(-0.42, 0, 0.12);
  claire.root.rotation.y = 1.40;
  scene.add(claire.root);

  const alex = makeCharacter('alex');
  alex.root.position.set(0.44, 0, 0.12);
  alex.root.rotation.y = -1.40;
  scene.add(alex.root);

  const camera = cam(32);

  return {
    scene,
    camera,
    update(lt, t) {
      const talk = smooth(range(t, 20.0, 20.5)) * (1 - smooth(range(t, 26.2, 26.8)));
      const gesture = Math.sin(t * 5.2) * 0.12 * talk;
      const sitL = sittingPose(0.10);
      claire.setPose({
        ...sitL,
        head: [-0.04, 0.08, 0.04],
        rSh: [-0.52 + gesture, -0.25, -0.15],
        rEl: [-0.95 - gesture, 0, 0.35],
        lSh: [-0.40, 0.15, 0.10],
        lEl: [-0.75, 0, -0.25],
      });
      claire.setMouth(talk * Math.abs(Math.sin(t * 10.5)) * 0.48);
      claire.setSmile(0.55 + 0.25 * talk);
      claire.setBlink(blinkAt(t, [21.5, 25.0, 28.4]));

      // Alex reacts with pleasant surprise around t=24.2+
      const surprise = smooth(range(t, 23.8, 25.2));
      const sitR = sittingPose(0.06 + 0.08 * surprise);
      alex.setPose({
        ...sitR,
        head: [-0.06 * surprise, -0.08, -0.05 * surprise],
        lSh: [-0.42, 0.1, 0.12],
        lEl: [-0.82, 0, -0.22],
      });
      alex.setEyesWide(surprise * 0.95);
      alex.setBrows(surprise * 0.95, 0);
      alex.setSmile(0.25 + 0.70 * surprise);
      alex.setBlink(blinkAt(t, [22.1, 27.6]));

      // Camera starts centered on Claire + thought bubble, then glides closer to Alex's surprised face
      const panP = smooth(range(t, 24.4, 27.8));
      const dr = shake(t, 0.35, 31);
      const cx = THREE.MathUtils.lerp(-0.14, 0.12, panP);
      const cz = THREE.MathUtils.lerp(2.48, 2.15, panP);
      const lx = THREE.MathUtils.lerp(-0.08, 0.12, panP);
      place(camera, [cx + dr[0], 1.36 + dr[1], cz], [lx, 1.18, 0.12]);

      const claireHeadPos = project3D(new THREE.Vector3(-0.42, 1.48, 0.12), camera);

      return {
        dof: { focus: cz - 0.12, aperture: 0.002, maxblur: 0.01 },
        bloom: 0.4,
        drawFx(ctx) {
          drawTopBadge(ctx, 'SIGN 02', 'SELECTIVE MEMORY', '#FFD60A', smooth(range(t, 19.7, 20.3)));
          const bubP = smooth(range(t, 20.3, 21.1)) * (1 - smooth(range(t, 26.8, 27.5)));
          if (bubP > 0.02) {
            const bx = clamp(claireHeadPos.x + 195, 290, 470);
            const by = clamp(claireHeadPos.y - 125, 295, 345);
            drawThoughtBubble(ctx, bx, by, t, bubP);
          }
          if (surprise > 0.45) {
            const alexHead = project3D(new THREE.Vector3(0.44, 1.44, 0.12), camera);
            drawGlanceBadge(
              ctx,
              clamp(alexHead.x - 10, 180, 530),
              clamp(alexHead.y - 88, 210, 480),
              'PLEASANT SURPRISE!',
              smooth(range(t, 24.8, 25.5)),
              '#00E5FF'
            );
          }
        },
      };
    },
  };
}

// ---------- BEAT 4 [30.45 - 38.24]: SIGN 3 — THE GROUP-LAUGH GLANCE ----------
function shotBeat4GroupLaugh({ makeStage }) {
  const scene = makeStage({ sunDir: [-2.5, 6.8, 3.8], sun: 2.55, rimColor: 0xffd285, rimInt: 1.25 });
  makeGroupTableSet(scene);
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x513320, roughness: 0.62 });

  // 4 chairs & 4 friends neatly framed around the compact round table
  const seats = [
    { name: 'friend2', pos: [-0.30, -0.58], rot: 0.35, col: 0x446387 },
    { name: 'friend1', pos: [0.30, -0.58], rot: -0.35, col: 0x826032 },
    { name: 'claire', pos: [-0.56, 0.12], rot: 1.22, col: 0x6e4738 },
    { name: 'alex', pos: [0.56, 0.12], rot: -1.22, col: 0x4b6355 },
  ];

  const chars = {};
  for (const s of seats) {
    const ch = makeChair(darkWood, s.col);
    ch.position.set(s.pos[0], 0, s.pos[1]);
    ch.rotation.y = s.rot;
    scene.add(ch);
    const p = makeCharacter(s.name);
    p.root.position.set(s.pos[0], 0, s.pos[1]);
    p.root.rotation.y = s.rot;
    scene.add(p.root);
    chars[s.name] = p;
  }

  const camera = cam(38);

  return {
    scene,
    camera,
    update(lt, t) {
      // Slow-motion ramp starts at t=32.15 when "her eyes check your reaction first"
      const slowP = smooth(range(t, 32.0, 32.6));
      const animT = t < 32.0 ? t : 32.0 + (t - 32.0) * 0.24;

      // Everyone laughs heartily at friend2's joke
      const laughBob = (ph) => Math.sin(animT * 14 + ph) * 0.07;
      for (const [idx, nm] of ['friend2', 'friend1', 'alex'].entries()) {
        const p = chars[nm];
        const b = laughBob(idx * 1.4);
        const sit = sittingPose(0.05 - b);
        p.setPose({
          ...sit,
          head: [-0.14 + b * 0.8, nm === 'friend2' ? 0.1 : (nm === 'friend1' ? 0.35 : 0.42), 0],
          lSh: [-0.38, 0, 0.12],
          rSh: [-0.38, 0, -0.12],
        });
        p.setMouth(0.48 + 0.25 * Math.abs(Math.sin(animT * 9 + idx)));
        p.setSmile(0.9);
      }

      // Claire laughs, then in slow-mo snaps her head & eyes directly to Alex across the table!
      const snapP = smooth(range(t, 32.25, 33.15));
      const cBob = laughBob(2.5);
      const sitC = sittingPose(0.06 - cBob * (1 - snapP * 0.7));
      chars.claire.setPose({
        ...sitC,
        // Initially looking toward friend2 (yaw +0.42), snaps to Alex (yaw -0.18 in local frame -> straight across!)
        head: [-0.08 * (1 - snapP), THREE.MathUtils.lerp(0.38, -0.22, snapP), 0.04 * snapP],
      });
      chars.claire.setGaze(THREE.MathUtils.lerp(0.15, -0.35, snapP), 0.02);
      chars.claire.setMouth(0.45 * (1 - snapP * 0.55));
      chars.claire.setSmile(0.85);
      chars.claire.setBlush(0.28 * snapP);

      const dr = shake(t, 0.3, 41);
      const cz = THREE.MathUtils.lerp(3.48, 3.18, smooth(range(t, 32.0, 35.0)));
      place(camera, [dr[0], 1.66 + dr[1], cz], [0.0, 1.04, -0.20]);

      // Exact seated eye height = 0.94 - 0.38 + 0.20 + 0.355 + 0.082 + 0.108 = 1.305
      const claireEye = project3D(new THREE.Vector3(-0.46, 1.305, 0.12), camera);
      const alexFace = project3D(new THREE.Vector3(0.46, 1.305, 0.12), camera);

      return {
        dof: { focus: cz + 0.12, aperture: 0.0022 * slowP, maxblur: 0.011 },
        bloom: 0.38,
        drawFx(ctx) {
          drawTopBadge(ctx, 'SIGN 03', 'THE GROUP-LAUGH GLANCE', '#00E5FF', smooth(range(t, 30.55, 31.1)));
          const beamP = smooth(range(t, 32.6, 33.45));
          if (beamP > 0.02) {
            drawSightlineHud(ctx, claireEye, alexFace, beamP, t);
          }
        },
      };
    },
  };
}

// ---------- BEAT 5 [38.24 - 47.51]: SIGN 4 — RESCUING DYING CONVERSATIONS ----------
function shotBeat5Phone({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x3b2c26, mid: 0x6b4732, horizon: 0xc28658, floorC: 0x261a14 },
    sunDir: [-2.0, 5.0, 4.0],
    sun: 2.1,
    rimColor: 0x00e5ff,
    rimInt: 1.0,
    fogDensity: 0.04,
  });
  makeCafeSet(scene);

  const phone = makePhoneProp();
  phone.group.position.set(0, 1.16, 0.65);
  phone.group.rotation.set(-0.10, 0.05, -0.03);
  scene.add(phone.group);

  // Stylized warm hand cradling bezel edge (kept off chat bubbles!)
  const handMat = new THREE.MeshPhysicalMaterial({ color: 0xe2a888, roughness: 0.48, sheen: 0.5 });
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.055), handMat);
  palm.position.set(0.14, -0.22, -0.025);
  phone.group.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.075, 6, 10), handMat);
    f.position.set(-0.188, -0.22 + i * 0.068, 0.002);
    f.rotation.z = Math.PI / 2;
    phone.group.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.12, 6, 10), handMat);
  thumb.position.set(0.192, -0.08, 0.018);
  thumb.rotation.z = 0.22;
  phone.group.add(thumb);

  const camera = cam(30);

  return {
    scene,
    camera,
    update(lt, t) {
      phone.updateScreen(t);
      const k = smooth(range(t, 38.24, 47.51));
      const tilt = Math.sin(t * 1.4) * 0.025;
      phone.group.rotation.set(-0.08 + tilt * 0.4, 0.05 - k * 0.08, -0.02 + tilt * 0.3);
      const dr = shake(t, 0.22, 51);
      place(camera, [0.02 + dr[0], 1.24 + dr[1], 2.28 - k * 0.12], [0, 1.18, 0.65]);

      return {
        dof: { focus: 1.63 - k * 0.12, aperture: 0.0032, maxblur: 0.014 },
        bloom: 0.40,
        drawFx(ctx) {
          drawTopBadge(ctx, 'SIGN 04', 'RESCUES DYING CHATS', '#FFD60A', smooth(range(t, 38.35, 38.9)));
          const reopenP = smooth(range(t, 45.6, 46.2));
          if (reopenP > 0.02) {
            drawGlanceBadge(ctx, 360, 1005, 'DOOR REOPENED  ✓', reopenP, '#00E5FF');
          }
        },
      };
    },
  };
}

// ---------- BEAT 6A [47.51 - 53.50]: SIGN 5 — BASELINE SHIFT SPLIT ----------
function shotBeat6Split({ makeStage }) {
  // Left: Claire chatting effortlessly in cool-neutral campus lounge
  const leftScene = makeStage({
    palette: { top: 0xdbe6f2, mid: 0xbacde0, horizon: 0x9ab0c7, floorC: 0x45515e },
    fogColor: 0xc8d8e8,
    sunColor: 0xf4f8ff,
    sun: 2.3,
    rimColor: 0xaad4ff,
  });
  makeLoungeSet(leftScene);
  const claireL = makeCharacter('claire');
  claireL.root.position.set(-0.08, 0, -0.2);
  claireL.root.rotation.y = 0.45;
  const f1 = makeCharacter('friend1');
  f1.root.position.set(0.45, 0, -0.45);
  f1.root.rotation.y = -1.9;
  leftScene.add(claireL.root, f1.root);
  const leftCam = cam(32);

  // Right: Warm golden café lighting, Alex walks up -> Claire gets adorably flustered/playful
  const rightScene = makeStage({ sunDir: [-2.6, 6.2, 4.4], sun: 2.65, rimColor: 0xffc66e, rimInt: 1.35 });
  makeCafeSet(rightScene);
  const claireR = makeCharacter('claire');
  claireR.root.position.set(0.10, 0, -0.15);
  claireR.root.rotation.y = -0.45;
  const alexR = makeCharacter('alex');
  rightScene.add(claireR.root, alexR.root);
  const rightCam = cam(34);

  return {
    scene: rightScene,
    camera: rightCam,
    update(lt, t) {
      // Left: steady, relaxed, smooth chatting
      const talkL = Math.abs(Math.sin(t * 9.5)) * 0.40;
      claireL.setPose({
        spine: [0.03, Math.sin(t * 2) * 0.04, 0],
        head: [0, 0.12, 0.02],
        rSh: [-0.30, -0.1, -0.1],
        rEl: [-0.65 + Math.sin(t * 4) * 0.08, 0, 0.2],
      });
      claireL.setMouth(talkL);
      claireL.setSmile(0.4);
      claireL.setBlush(0);
      claireL.setBlink(blinkAt(t, [48.6, 51.4]));
      f1.setSmile(0.5);
      place(leftCam, [0.0, 1.46, 2.38], [-0.04, 1.24, -0.20]);

      // Right: Alex walks up from left-back to beside Claire, Claire blushes & smiles playfully
      const walkP = smooth(range(t, 47.6, 49.8));
      const ax = THREE.MathUtils.lerp(-0.95, -0.36, walkP);
      const az = THREE.MathUtils.lerp(-0.85, -0.18, walkP);
      alexR.root.position.set(ax, 0, az);
      alexR.root.rotation.y = 1.05;
      const step = Math.sin(t * 7.5) * 0.35 * (walkP < 0.96 ? 1 : 0);
      alexR.setPose({
        lHip: [step, 0, 0], rHip: [-step, 0, 0],
        lKn: [Math.max(0, -step * 0.7), 0, 0], rKn: [Math.max(0, step * 0.7), 0, 0],
      });
      alexR.setSmile(0.65);

      const shiftP = smooth(range(t, 48.8, 50.6));
      const wiggle = Math.sin(t * 6.5) * 0.06 * shiftP;
      claireR.setPose({
        spine: [0.06 * shiftP, -0.08 * shiftP, wiggle * 0.5],
        head: [0.05 * shiftP, -0.24 * shiftP, 0.10 * shiftP],
        lSh: [-0.45 * shiftP, 0.25 * shiftP, 0.15],
        lEl: [-0.95 * shiftP, 0, -0.38 * shiftP],
        rSh: [-0.25, -0.1, -0.12],
        rEl: [-0.55, 0, 0.22],
      });
      claireR.setGaze(-0.36 * shiftP, 0.06 * shiftP);
      claireR.setSmile(0.4 + 0.55 * shiftP);
      claireR.setBlush(0.48 * shiftP);
      claireR.setBrows(0.3 * shiftP, 0.45 * shiftP);
      claireR.setBlink(blinkAt(t, [49.2, 49.55, 52.0])); // cute double blink!

      const dr = shake(t, 0.3, 61);
      place(rightCam, [-0.14 + dr[0], 1.46 + dr[1], 2.65], [-0.14, 1.24, -0.18]);

      return {
        split: {
          splitX: 360,
          left: { scene: leftScene, camera: leftCam, opts: { bloom: 0.25, exposure: 1.0 } },
          right: { scene: rightScene, camera: rightCam, opts: { dof: { focus: 2.75, aperture: 0.002, maxblur: 0.009 }, bloom: 0.42 } },
          drawOverlay(ctx) {
            drawSplitChrome(ctx, 360, 'AROUND OTHERS', 'AROUND YOU', 0);
            if (shiftP > 0.3) {
              drawGlanceBadge(ctx, 540, 795, 'BASELINE SHIFT!', shiftP, '#FFD60A');
            }
          },
        },
      };
    },
  };
}

// ---------- BEAT 6B [53.50 - 60.00]: HERO FINALE + CHECKMARKS + RULE ----------
function shotBeat6Finale({ makeStage }) {
  const scene = makeStage({ sunDir: [-2.6, 6.4, 4.4], sun: 2.7, rimColor: 0xffcd78, rimInt: 1.4 });
  makeCafeSet(scene);

  const claire = makeCharacter('claire');
  claire.root.position.set(-0.38, 0, -0.22);
  claire.root.rotation.y = 0.85;
  scene.add(claire.root);

  const alex = makeCharacter('alex');
  alex.root.position.set(0.38, 0, -0.22);
  alex.root.rotation.y = -0.85;
  scene.add(alex.root);

  const camera = cam(34);

  return {
    scene,
    camera,
    update(lt, t) {
      const k = smooth(range(t, 53.50, 60.00));
      const banter = Math.sin(t * 4.5) * 0.06;
      claire.setPose({
        spine: [0.05, 0.06 + banter * 0.5, 0.04],
        head: [-0.04, 0.14, 0.08],
        lSh: [-0.42, 0.20, 0.12],
        lEl: [-0.88, 0, -0.28],
        rSh: [-0.24, -0.1, -0.1],
        rEl: [-0.45, 0, 0.18],
      });
      claire.setSmile(0.88);
      claire.setBlush(0.36);
      claire.setBlink(blinkAt(t, [54.8, 57.9]));

      // Alex steps/leans in slightly to make his move!
      const moveP = smooth(range(t, 57.6, 59.4));
      alex.root.position.set(THREE.MathUtils.lerp(0.38, 0.30, moveP), 0, -0.22);
      alex.setPose({
        spine: [0.06 * moveP, -0.05, 0],
        head: [-0.03, -0.14, -0.04],
        lSh: [-0.36, 0.12, 0.12],
        lEl: [-0.72, 0, -0.2],
      });
      alex.setSmile(0.85);
      alex.setMouth(Math.abs(Math.sin(t * 8)) * 0.28 * moveP);
      alex.setBlink(blinkAt(t, [55.9, 58.6]));

      const dr = shake(t, 0.35, 71);
      place(camera, [dr[0], 1.48 + dr[1], 2.75 - k * 0.18], [0.0, 1.18, -0.22]);

      // 3 checkmarks light up sequentially at 55.7, 56.1, 56.5
      let checks = 0;
      if (t >= 55.6) checks += Math.min(1, (t - 55.6) / 0.25);
      if (t >= 56.0) checks += Math.min(1, (t - 56.0) / 0.25);
      if (t >= 56.4) checks += Math.min(1, (t - 56.4) / 0.25);

      const ruleAlpha = smooth(range(t, 53.7, 54.4));

      return {
        dof: { focus: 2.35 - k * 0.22, aperture: 0.0018, maxblur: 0.008 },
        bloom: 0.42,
        drawFx(ctx) {
          drawTopBadge(ctx, 'SIGN 05', 'BASELINE SHIFT', '#FFD60A', smooth(range(t, 53.55, 54.0)));
          drawCheckmarksAndRule(ctx, checks, ruleAlpha, t);
        },
      };
    },
  };
}

export const SHOTS = [
  { start: 0.00,  end: 5.20,  build: shotBeat1Split },
  { start: 5.20,  end: 10.48, build: shotBeat1Reality },
  { start: 10.48, end: 19.63, build: shotBeat2Orbit },
  { start: 19.63, end: 30.45, build: shotBeat3Memory },
  { start: 30.45, end: 38.24, build: shotBeat4GroupLaugh },
  { start: 38.24, end: 47.51, build: shotBeat5Phone },
  { start: 47.51, end: 53.50, build: shotBeat6Split },
  { start: 53.50, end: 60.00, build: shotBeat6Finale },
];
