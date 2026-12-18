import * as THREE from 'three';
import { makeCharacter } from './characters.js';
import {
  makeRunwayStrip,
  makeConcreteSaw,
  makeJet,
  makeRivalTruck,
  makePushBroom,
  makeMacroGrooveBlock,
  makeMacroTire,
  makeCockpitCoffee,
  makeRainSystem,
} from './runway_assets.js';
import {
  drawTopBadge,
  drawPill,
  drawWarningVignette,
  drawSplitChrome,
  drawCaliperHud,
  drawTelemetryHud,
  project3D,
} from './hud.js';
import { cam, place, shake, range, smooth, clamp } from './anim.js';

export const FADES = [
  [0.00, 0.00, 0.02, 0.16],
  [84.02, 84.28, 84.30, 84.30],
];

const STORM_PALETTE = { top: 0x131b26, mid: 0x263547, horizon: 0x3f4f63, floorC: 0x1b222b };

function blinkAt(t, times) {
  let b = 0;
  for (const bt of times) {
    const dt = Math.abs(t - bt);
    if (dt < 0.09) b = Math.max(b, Math.cos((dt / 0.09) * (Math.PI / 2)));
  }
  return b;
}

function addAirfieldBase(scene) {
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x4b6e3a, roughness: 0.92 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -0.05;
  grass.receiveShadow = true;
  scene.add(grass);
}

// ---------- BEAT 1A [0.00 - 5.80]: TIGHT CONCRETE SAW CUTTING ----------
function shotBeat1Saw({ makeStage }) {
  const scene = makeStage({ shadowSize: 4.0 });
  addAirfieldBase(scene);
  const strip = makeRunwayStrip({ grooved: true, width: 3.6, length: 18 });
  scene.add(strip);

  const saw = makeConcreteSaw();
  scene.add(saw.group);

  const eng = makeCharacter('youngEng');
  scene.add(eng.root);

  const camera = cam(32);

  return {
    scene,
    camera,
    update(lt, t) {
      const zPos = -1.2 + lt * 0.28;
      saw.group.position.set(0, 0, zPos);
      saw.update(t, true);

      // Young engineer walking behind saw pushing handlebars
      eng.root.position.set(0, 0, zPos - 0.92);
      const step = Math.sin(t * 5.0) * 0.16;
      eng.setPose({
        spine: [0.18, 0, 0],
        head: [0.22, 0, 0],
        lSh: [-0.72, 0.08, 0.06],
        lEl: [-0.35, 0, -0.05],
        rSh: [-0.72, -0.08, -0.06],
        rEl: [-0.35, 0, 0.05],
        lHip: [step, 0, 0],
        rHip: [-step, 0, 0],
      });
      eng.setSmile(0.35);

      const shk = shake(t * 2.0, 0.55, 3);
      const k = smooth(range(t, 0, 5.8));
      place(camera, [1.28 - k * 0.22 + shk[0], 0.56 + k * 0.18 + shk[1], zPos + 1.62], [0, 0.24, zPos + 0.25]);

      return {
        dof: { focus: 1.25, aperture: 0.0022, maxblur: 0.01 },
        bloom: 0.3,
        drawFx(ctx) {
          drawTopBadge(ctx, 'RUNWAY TEST', 'CUTTING 10,000 GROOVES', '#FFD60A', smooth(range(t, 0.2, 0.7)));
        },
      };
    },
  };
}

// ---------- BEAT 1B [5.80 - 14.35]: ENGINEER vs FURIOUS COMMISSIONER ----------
function shotBeat1Confront({ makeStage }) {
  const scene = makeStage({ shadowSize: 4.5 });
  addAirfieldBase(scene);
  scene.add(makeRunwayStrip({ grooved: true, width: 4.0, length: 18 }));

  const saw = makeConcreteSaw();
  saw.group.position.set(0.05, 0, -1.05);
  saw.update(0, false);
  scene.add(saw.group);

  const eng = makeCharacter('youngEng');
  eng.root.position.set(-0.34, 0, -0.15);
  eng.root.rotation.y = 0.55;
  scene.add(eng.root);

  const comm = makeCharacter('commissioner');
  comm.root.position.set(0.38, 0, -0.10);
  comm.root.rotation.y = -0.65;
  scene.add(comm.root);

  const camera = cam(33);

  return {
    scene,
    camera,
    update(lt, t) {
      // Young engineer wipes brow confidently (t=6..8.5), then gestures calmly
      const wipe = smooth(range(t, 6.0, 6.7)) * (1 - smooth(range(t, 8.1, 8.8)));
      eng.setPose({
        spine: [0.02, 0.08, 0],
        head: [-0.04, 0.14, 0.04],
        rSh: [-0.3 - 1.25 * wipe, -0.25 * wipe, -0.15 - 0.3 * wipe],
        rEl: [-0.5 - 1.35 * wipe, 0, 0.45 * wipe],
        lSh: [-0.25, 0.1, 0.1],
        lEl: [-0.45, 0, -0.15],
      });
      eng.setSmile(0.65 * (1 - range(t, 10.5, 11.2)));
      eng.setMouth(smooth(range(t, 6.8, 7.1)) * (1 - smooth(range(t, 9.0, 9.3))) * Math.abs(Math.sin(t * 10)) * 0.45);
      eng.setBlink(blinkAt(t, [7.4, 11.8]));

      // Commissioner stares in disbelief, then points angrily at the scarred runway (t=9.6..14.3)
      const angry = smooth(range(t, 9.4, 10.1));
      const pointOsc = Math.sin(t * 9.0) * 0.08 * angry;
      comm.setPose({
        spine: [0.10 * angry, -0.10, 0],
        head: [0.12 * angry, -0.22 + 0.12 * angry, -0.05],
        lSh: [-0.85 * angry + pointOsc, 0.15, 0.25 * angry],
        lEl: [-0.25 * angry, 0, -0.1],
        rSh: [-0.25, -0.1, -0.28 * angry],
        rEl: [-0.75 * angry, 0, 0.2],
      });
      comm.setBrows(-0.35 * angry, -0.85 * angry);
      comm.setSmile(0.0);
      comm.setMouth(angry * Math.abs(Math.sin(t * 11)) * 0.65);
      comm.setBlink(blinkAt(t, [8.2, 12.6]));

      const dr = shake(t, 0.35, 9);
      const pull = smooth(range(t, 5.8, 8.8));
      place(camera, [dr[0], 1.54 + dr[1], 2.55 + pull * 0.55], [0.02, 1.24, -0.25]);

      return {
        dof: { focus: 2.75 + pull * 0.55, aperture: 0.0016, maxblur: 0.008 },
        bloom: 0.28,
        drawFx(ctx) {
          const pillTxt = t < 9.5 ? '"NOW PLANES CAN LAND IN A HURRICANE"' : '"YOU RUINED A $10M STRIP!"';
          const pillCol = t < 9.5 ? '#00E5FF' : '#FF3B30';
          drawTopBadge(ctx, t < 9.5 ? 'ENGINEER' : 'COMMISSIONER', pillTxt, pillCol, 1);
        },
      };
    },
  };
}

// ---------- BEAT 2A [14.35 - 21.45]: MONSOON SKIDDING FLASHBACK ----------
function shotBeat2Skid({ makeStage }) {
  const scene = makeStage({
    palette: STORM_PALETTE,
    fogColor: 0x2b3a4a,
    fogDensity: 0.032,
    sunColor: 0x9bb8d4,
    sun: 1.4,
    rimColor: 0xff4d4d,
    rimInt: 1.0,
  });
  addAirfieldBase(scene);
  const strip = makeRunwayStrip({ grooved: false, wet: true, width: 3.8, length: 24 });
  scene.add(strip);

  const jet = makeJet({ accentColor: 0xdc2626, scale: 0.95 });
  scene.add(jet.group);

  const rain = makeRainSystem(240);
  scene.add(rain.lines);

  const camera = cam(36);

  return {
    scene,
    camera,
    update(lt, t) {
      rain.update(t);
      const k = range(t, 14.35, 21.45);
      const z = THREE.MathUtils.lerp(-5.5, 6.2, k);
      const yaw = Math.sin(k * Math.PI * 1.1) * 0.42;
      const x = Math.sin(k * 2.4) * 0.55;
      jet.group.position.set(x, 0.02, z);
      jet.group.rotation.y = yaw;
      jet.group.rotation.z = -yaw * 0.14;
      jet.setSpin(t * 28);
      jet.setReverseThrust(0.8);

      const shk = shake(t * 2.2, 1.35, 19);
      place(camera, [1.55 + shk[0], 1.18 + shk[1], z + 4.4], [x, 0.42, z]);

      return {
        dof: { focus: 4.5, aperture: 0.0018, maxblur: 0.009 },
        bloom: 0.45,
        exposure: 0.96,
        drawFx(ctx) {
          drawWarningVignette(ctx, t, 0.9);
          drawTopBadge(ctx, 'THE HAZARD', 'HYDROPLANING ON SMOOTH ASPHALT', '#FF3B30', 1);
        },
      };
    },
  };
}

// ---------- BEAT 2B [21.45 - 32.15]: AERIAL TWIN PARALLEL RUNWAYS ----------
function shotBeat2Aerial({ makeStage }) {
  const scene = makeStage({ shadowSize: 12.0 });
  addAirfieldBase(scene);

  const leftStrip = makeRunwayStrip({ grooved: false, width: 3.0, length: 24 });
  leftStrip.position.x = -2.2;
  const rightStrip = makeRunwayStrip({ grooved: true, width: 3.0, length: 24 });
  rightStrip.position.x = 2.2;
  scene.add(leftStrip, rightStrip);

  // Bold physical white safety line spanning across BOTH runways near far end (z = -7.6)
  const safetyMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const safetyLine = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.02, 0.34), safetyMat);
  safetyLine.position.set(0, 0.012, -7.6);
  scene.add(safetyLine);

  const comm = makeCharacter('commissioner');
  comm.root.position.set(0, 0, 5.2);
  comm.root.rotation.y = Math.PI;
  scene.add(comm.root);

  const camera = cam(38);

  return {
    scene,
    camera,
    update(lt, t) {
      const k = smooth(range(t, 21.45, 32.15));
      const dr = shake(t, 0.25, 29);
      const cy = THREE.MathUtils.lerp(7.5, 5.8, k);
      const cz = THREE.MathUtils.lerp(9.5, 1.5, k);
      place(camera, [dr[0], cy, cz], [0, 0, -4.5]);

      const leftPos = project3D(new THREE.Vector3(-2.2, 0.1, -2.5), camera);
      const rightPos = project3D(new THREE.Vector3(2.2, 0.1, -2.5), camera);
      const linePos = project3D(new THREE.Vector3(0, 0.1, -7.6), camera);

      return {
        dof: { focus: 9.0, aperture: 0.0008, maxblur: 0.005 },
        bloom: 0.25,
        drawFx(ctx) {
          drawTopBadge(ctx, 'THE BET', 'TWIN RUNWAYS • 1 STORM TEST', '#FFD60A', 1);
          const lblA = smooth(range(t, 23.0, 23.8));
          if (lblA > 0.02) {
            drawPill(ctx, clamp(leftPos.x, 125, 275), clamp(leftPos.y, 260, 740), 'RIVAL: SMOOTH', '#FF3B30', lblA);
            drawPill(ctx, clamp(rightPos.x, 445, 595), clamp(rightPos.y, 260, 740), 'KID: GROOVED', '#00E5FF', lblA);
          }
          const lineA = smooth(range(t, 27.8, 28.5));
          if (lineA > 0.02) {
            drawPill(ctx, 360, clamp(linePos.y - 45, 230, 560), 'PAST WHITE LINE = LOSE CONTRACT', '#FFFFFF', lineA);
          }
        },
      };
    },
  };
}

// ---------- BEAT 3A [32.15 - 48.90]: RIVAL MOCKERY & PUSH BROOM TOSS ----------
function shotBeat3Rival({ makeStage }) {
  const scene = makeStage({ shadowSize: 7.0 });
  addAirfieldBase(scene);

  const leftStrip = makeRunwayStrip({ grooved: false, width: 3.0, length: 20 });
  leftStrip.position.x = -2.1;
  const rightStrip = makeRunwayStrip({ grooved: true, width: 3.0, length: 20 });
  rightStrip.position.x = 2.1;
  scene.add(leftStrip, rightStrip);

  const truck = makeRivalTruck();
  truck.position.set(-2.35, 0, -2.0);
  truck.rotation.y = -1.48; // Side slogan faces straight toward camera!
  scene.add(truck);

  const rival = makeCharacter('rival');
  rival.root.position.set(-1.35, 0, -0.35);
  rival.root.rotation.y = 0.65;
  scene.add(rival.root);

  const eng = makeCharacter('youngEng');
  eng.root.position.set(1.65, 0, -0.65);
  eng.root.rotation.y = -0.85;
  scene.add(eng.root);

  const saw = makeConcreteSaw();
  saw.group.position.set(2.15, 0, -0.2);
  scene.add(saw.group);

  const broom = makePushBroom();
  scene.add(broom);

  const camera = cam(34);

  return {
    scene,
    camera,
    update(lt, t) {
      saw.update(t, true);

      // Phase A (32.15..39.2): Rival admires truck & polishes smooth concrete
      // Phase B (39.2..48.9): Rival laughs & tosses push broom spinning across the grass to youngEng
      const laughP = smooth(range(t, 39.2, 41.2));
      const throwP = range(t, 42.4, 44.3);

      const polish = Math.sin(t * 7.0) * 0.25 * (1 - laughP);
      const throwSwing = throwP > 0 && throwP < 1 ? Math.sin(throwP * Math.PI) * 1.4 : 0;
      rival.setPose({
        spine: [0.06 - 0.1 * laughP, laughP * 0.35, 0],
        head: [-0.14 * laughP, laughP * 0.35, 0],
        rSh: [-0.65 + polish - throwSwing, -0.25, -0.18],
        rEl: [-0.75 + polish * 0.5, 0, 0.25],
      });
      rival.setSmile(0.85);
      rival.setMouth(laughP > 0.2 ? 0.35 + 0.35 * Math.abs(Math.sin(t * 11)) : 0.15);
      rival.setBlink(blinkAt(t, [35.0, 40.5, 46.2]));

      // Broom: held by rival until 42.6, then arcs across grass to land at youngEng's feet
      if (throwP <= 0.05) {
        broom.position.set(-1.12, 0.08, -0.22);
        broom.rotation.set(0.1, 0.3, -0.25);
      } else if (throwP < 1.0) {
        const arc = Math.sin(throwP * Math.PI);
        broom.position.set(
          THREE.MathUtils.lerp(-1.12, 1.15, throwP),
          0.12 + arc * 1.35,
          THREE.MathUtils.lerp(-0.22, -0.55, throwP)
        );
        broom.rotation.set(throwP * 6.5, 0.4, throwP * 4.2);
      } else {
        broom.position.set(1.15, 0.06, -0.55);
        broom.rotation.set(Math.PI / 2, 0.55, 0.2);
      }

      // Young engineer watches calmly then shakes head slightly
      eng.setPose({
        head: [0, Math.sin(t * 2) * 0.08, 0],
        lSh: [-0.3, 0.1, 0.1],
        lEl: [-0.6, 0, -0.15],
      });
      eng.setSmile(0.45);

      const pan = smooth(range(t, 38.8, 45.2));
      const dr = shake(t, 0.35, 39);
      const cx = THREE.MathUtils.lerp(-1.65, 0.15, pan);
      const cz = THREE.MathUtils.lerp(3.55, 5.15, pan);
      const lx = THREE.MathUtils.lerp(-1.75, 0.15, pan);
      place(camera, [cx + dr[0], 1.72 + dr[1], cz], [lx, 0.98, -0.8]);

      return {
        dof: { focus: cz + 0.5, aperture: 0.0014, maxblur: 0.007 },
        bloom: 0.3,
        drawFx(ctx) {
          drawTopBadge(ctx, 'THE RIVAL', t < 39.2 ? 'MIRROR-SMOOTH CONCRETE' : 'MOCKS THE GROOVES', '#FFD60A', 1);
        },
      };
    },
  };
}

// ---------- BEAT 3B [48.90 - 55.75]: MACRO CUTAWAY BEVELED GROOVES + 3CM CALIPER ----------
function shotBeat3Macro({ makeStage }) {
  const scene = makeStage({ shadowSize: 3.0 });
  const block = makeMacroGrooveBlock({ grooved: true });
  scene.add(block.group);

  const tire = makeMacroTire();
  scene.add(tire);

  const camera = cam(30);

  return {
    scene,
    camera,
    update(lt, t) {
      const p = smooth(range(t, 48.90, 55.75));
      // Tire rolls smoothly across the beveled grooves without catching
      const tz = THREE.MathUtils.lerp(-0.95, 0.85, p);
      tire.position.set(0, 0.58, tz);
      tire.rotation.x = tz * 1.72;

      const dr = shake(t, 0.22, 49);
      place(camera, [2.25 + dr[0], 0.88 + dr[1], 1.78], [0, 0.22, 0.0]);

      const rib1 = project3D(new THREE.Vector3(0.45, 0.02, -0.12), camera);
      const rib2 = project3D(new THREE.Vector3(0.45, 0.02, 0.12), camera);

      return {
        dof: { focus: 2.75, aperture: 0.0020, maxblur: 0.009 },
        bloom: 0.32,
        drawFx(ctx) {
          drawTopBadge(ctx, 'HIDDEN ENGINEERING', 'BEVELED EDGES • 3CM SPACING', '#00E5FF', 1);
          const calA = smooth(range(t, 51.0, 52.0));
          if (calA > 0.02) {
            drawCaliperHud(ctx, rib1, rib2, calA);
          }
        },
      };
    },
  };
}

// ---------- BEAT 4A [55.75 - 65.15]: MONSOON TOUCHDOWN AT 250 KM/H ----------
function shotBeat4Monsoon({ makeStage }) {
  const scene = makeStage({
    palette: STORM_PALETTE,
    fogColor: 0x2a394a,
    fogDensity: 0.026,
    sunColor: 0xa6c4e0,
    sun: 1.5,
    rimColor: 0x38bdf8,
    rimInt: 1.1,
    shadowSize: 10.0,
  });
  addAirfieldBase(scene);

  const leftStrip = makeRunwayStrip({ grooved: false, wet: true, width: 2.3, length: 28 });
  leftStrip.position.x = -1.45;
  const rightStrip = makeRunwayStrip({ grooved: true, wet: true, width: 2.3, length: 28 });
  rightStrip.position.x = 1.45;
  scene.add(leftStrip, rightStrip);

  const jetL = makeJet({ accentColor: 0xef4444, scale: 0.72 });
  const jetR = makeJet({ accentColor: 0x0284c7, scale: 0.72 });
  scene.add(jetL.group, jetR.group);

  const rain = makeRainSystem(280);
  scene.add(rain.lines);

  const camera = cam(38);

  return {
    scene,
    camera,
    update(lt, t) {
      rain.update(t);
      const touchP = range(t, 58.2, 65.15);
      const zL = THREE.MathUtils.lerp(-10.5, 4.2, touchP);
      const zR = THREE.MathUtils.lerp(-10.5, 3.6, touchP);
      const dropY = touchP < 0.18 ? THREE.MathUtils.lerp(1.45, 0.0, touchP / 0.18) : 0.0;
      const pitch = touchP < 0.22 ? THREE.MathUtils.lerp(-0.14, 0.0, touchP / 0.22) : 0.0;

      jetL.group.position.set(-1.45, dropY, zL);
      jetL.group.rotation.x = pitch;
      jetL.setSpin(t * 36);
      jetL.setReverseThrust(touchP > 0.18 ? 1.0 : 0.0);

      jetR.group.position.set(1.45, dropY, zR);
      jetR.group.rotation.x = pitch;
      jetR.setSpin(t * 36);
      jetR.setReverseThrust(touchP > 0.18 ? 1.0 : 0.0);

      const shk = shake(t * 2.5, touchP > 0.18 ? 1.15 : 0.4, 55);
      const camZ = touchP > 0.05 ? zL + 9.2 : 5.5;
      place(camera, [shk[0], 2.55 + shk[1], camZ], [0, 0.45, zL + 0.5]);

      const spd = touchP < 0.25 ? 250 : 250 - (touchP - 0.25) * 90;

      return {
        dof: { focus: 9.2, aperture: 0.001, maxblur: 0.005 },
        bloom: 0.42,
        exposure: 0.96,
        drawFx(ctx) {
          drawTopBadge(ctx, 'STORM TEST', 'MONSOON HITS BOTH RUNWAYS', '#38BDF8', 1);
          if (touchP > 0.05) {
            drawTelemetryHud(ctx, spd, 'REVERSE THRUSTERS + MAX BRAKES', '#FFD60A', smooth(range(t, 58.5, 59.1)));
          }
        },
      };
    },
  };
}

// ---------- BEAT 4B [65.15 - 71.15]: HYDROPLANING DISASTER (RED WEDGE + MUD) ----------
function shotBeat4Hydroplane({ makeStage }) {
  // Left panel: X-Ray red water wedge under smooth tire
  const leftScene = makeStage({ palette: STORM_PALETTE, fogColor: 0x1e293b, sun: 1.4, rimColor: 0xff3b30 });
  const smoothBlock = makeMacroGrooveBlock({ grooved: false });
  leftScene.add(smoothBlock.group);
  const tire = makeMacroTire();
  tire.position.set(0, 0.68, 0); // lifted slightly above slab!
  leftScene.add(tire);

  // Glowing RED trapped water wedge underneath tire
  const wedgeMat = new THREE.MeshBasicMaterial({ color: 0xff2d38, transparent: true, opacity: 0.86 });
  const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 1.35), wedgeMat);
  wedge.position.set(0, 0.06, 0.10);
  leftScene.add(wedge);
  const leftCam = cam(32);

  // Right panel: smooth jet slides across white safety line into mud splash + rival drops clipboard
  const rightScene = makeStage({ palette: STORM_PALETTE, fogColor: 0x263445, sun: 1.5, rimColor: 0xff3b30 });
  addAirfieldBase(rightScene);
  const wetStrip = makeRunwayStrip({ grooved: false, wet: true, width: 3.2, length: 16 });
  rightScene.add(wetStrip);

  // Mud pit past the end of the runway
  const mud = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.8, 0.08, 28),
    new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.92 })
  );
  mud.position.set(0, -0.02, 7.8);
  rightScene.add(mud);

  const jet = makeJet({ accentColor: 0xef4444, scale: 0.85 });
  rightScene.add(jet.group);

  const rival = makeCharacter('rival');
  rival.root.position.set(1.35, 0, 5.8);
  rival.root.rotation.y = -1.2;
  rightScene.add(rival.root);

  const clipboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.32, 0.02),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.7 })
  );
  rightScene.add(clipboard);

  const rain = makeRainSystem(180);
  rightScene.add(rain.lines);
  const rightCam = cam(36);

  return {
    scene: rightScene,
    camera: rightCam,
    update(lt, t) {
      rain.update(t);
      // Left X-ray tire floating like hockey puck
      wedgeMat.opacity = 0.65 + 0.25 * Math.sin(t * 14);
      tire.position.y = 0.68 + Math.sin(t * 10) * 0.015;
      place(leftCam, [2.15, 0.72, 1.75], [0, 0.26, 0.0]);

      // Right jet sliding helplessly across safety line into mud
      const slideP = smooth(range(t, 65.15, 70.6));
      const jz = THREE.MathUtils.lerp(2.0, 7.6, slideP);
      const jYaw = slideP * 0.38;
      jet.group.position.set(0, 0.02 - Math.max(0, slideP - 0.75) * 0.35, jz);
      jet.group.rotation.y = jYaw;
      jet.group.rotation.x = Math.max(0, slideP - 0.75) * 0.32;
      jet.setReverseThrust(1.0);

      // Rival drops clipboard in shock!
      const dropP = smooth(range(t, 67.8, 69.2));
      rival.setEyesWide(0.95);
      rival.setMouth(0.7);
      rival.setPose({
        lSh: [-0.65 * (1 - dropP), 0, 0.2],
        rSh: [-0.65 * (1 - dropP), 0, -0.2],
      });
      clipboard.position.set(1.12, THREE.MathUtils.lerp(0.98, 0.03, dropP), 5.65);
      clipboard.rotation.set(dropP * 1.4, 0.4, dropP * 0.5);

      const shk = shake(t * 2.2, 1.0, 65);
      place(rightCam, [0.4 + shk[0], 1.75 + shk[1], jz + 4.8], [0.2, 0.55, jz + 0.2]);

      return {
        split: {
          splitX: 360,
          left: { scene: leftScene, camera: leftCam, opts: { bloom: 0.6, exposure: 1.0 } },
          right: { scene: rightScene, camera: rightCam, opts: { bloom: 0.35, exposure: 0.96 } },
          drawOverlay(ctx) {
            drawSplitChrome(ctx, 360, 'TRAPPED WATER WEDGE', 'SKIDS INTO MUD', '#FF3B30', '#FF3B30');
            drawWarningVignette(ctx, t, 0.65);
          },
        },
      };
    },
  };
}

// ---------- BEAT 5A [71.15 - 79.10]: CYAN ESCAPE CHANNELS MACRO ----------
function shotBeat5Escape({ makeStage }) {
  const scene = makeStage({ palette: STORM_PALETTE, fogColor: 0x1e2c3a, sun: 1.7, rimColor: 0x00e5ff, rimInt: 1.4 });
  const block = makeMacroGrooveBlock({ grooved: true });
  scene.add(block.group);

  const tire = makeMacroTire();
  scene.add(tire);

  // Pressurized CYAN water streams shooting sideways out of the grooves!
  const jetsGroup = new THREE.Group();
  const streamMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85 });
  const streams = [];
  for (let i = -3; i <= 3; i++) {
    for (const s of [-1, 1]) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.048, 0.85, 10), streamMat);
      st.rotation.z = s * Math.PI / 2;
      st.userData.noShadow = true;
      jetsGroup.add(st);
      streams.push({ mesh: st, z: i * 0.24, side: s, idx: i });
    }
  }
  scene.add(jetsGroup);

  const rain = makeRainSystem(150);
  scene.add(rain.lines);
  const camera = cam(30);

  return {
    scene,
    camera,
    update(lt, t) {
      rain.update(t);
      const k = smooth(range(t, 71.15, 79.10));
      const tz = THREE.MathUtils.lerp(-0.45, 0.45, k);
      tire.position.set(0, 0.56, tz); // Firmly biting dry concrete!
      tire.rotation.x = tz * 1.72;

      streams.forEach((st, idx) => {
        const dist = Math.abs(st.z - tz);
        const active = Math.max(0, 1 - dist / 0.55);
        const pulse = 0.75 + 0.35 * Math.sin(t * 22 + idx);
        st.mesh.visible = active > 0.05;
        st.mesh.position.set(st.side * (0.42 + 0.35 * pulse), 0.02, st.z);
        st.mesh.scale.set(1, active * pulse, 1);
      });

      const dr = shake(t, 0.25, 71);
      place(camera, [2.20 + dr[0], 0.85 + dr[1], 1.75], [0, 0.20, tz * 0.5]);

      return {
        dof: { focus: 2.75, aperture: 0.0018, maxblur: 0.008 },
        bloom: 0.58,
        exposure: 1.02,
        drawFx(ctx) {
          drawTopBadge(ctx, 'THE FIX', 'PRESSURIZED ESCAPE CHANNELS', '#00E5FF', 1);
          drawPill(ctx, 360, 240, 'RAW RUBBER BITES DRY CONCRETE', '#00E5FF', smooth(range(t, 75.5, 76.5)));
        },
      };
    },
  };
}

// ---------- BEAT 5B1 [79.10 - 81.10]: STOPPED 40M SHORT OF LINE ----------
function shotBeat5Stop({ makeStage }) {
  const scene = makeStage({ palette: STORM_PALETTE, fogColor: 0x2a3b4c, sun: 1.7, rimColor: 0x00e5ff });
  addAirfieldBase(scene);
  scene.add(makeRunwayStrip({ grooved: true, wet: true, width: 3.2, length: 20 }));
  const jet = makeJet({ accentColor: 0x0284c7, scale: 0.85 });
  jet.group.position.set(0, 0, 2.0);
  scene.add(jet.group);
  const safety = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.02, 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  safety.position.set(0, 0.015, 5.2);
  scene.add(safety);
  const camera = cam(34);

  return {
    scene,
    camera,
    update(lt, t) {
      const k = smooth(range(t, 79.10, 81.10));
      jet.group.position.z = THREE.MathUtils.lerp(1.0, 2.0, k);
      jet.setReverseThrust(1 - k);
      place(camera, [2.35, 1.72, 7.8], [0, 0.25, 3.6]);
      return {
        dof: { focus: 4.5, aperture: 0.0014, maxblur: 0.007 },
        bloom: 0.35,
        drawFx(ctx) {
          drawTopBadge(ctx, 'STOPPED', '40 METERS SHORT OF LINE  ✓', '#00E5FF', 1);
        },
      };
    },
  };
}

// ---------- BEAT 5B2 [81.10 - 84.30]: UNTOUCHED COCKPIT COFFEE CUP ----------
function shotBeat5Coffee({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x26384d, mid: 0x455f78, horizon: 0x8aa2b8, floorC: 0x1a2029 },
    sunDir: [-2.5, 5.0, 3.5],
    sun: 2.2,
    rimColor: 0xffd584,
    rimInt: 1.3,
  });
  const cockpit = makeCockpitCoffee();
  scene.add(cockpit.group);
  const camera = cam(30);

  return {
    scene,
    camera,
    update(lt, t) {
      cockpit.update(t);
      const k = smooth(range(t, 81.10, 84.30));
      const dr = shake(t, 0.12, 81);
      place(camera, [-0.18 + dr[0], 0.72 + dr[1], 1.06 - k * 0.12], [-0.02, 0.15, -0.08]);

      return {
        dof: { focus: 1.06 - k * 0.12, aperture: 0.0024, maxblur: 0.010 },
        bloom: 0.40,
        exposure: 1.08,
        drawFx(ctx) {
          drawTopBadge(ctx, 'COCKPIT PAYOFF', '0.0 ML COFFEE SPILLED  ☕', '#FFD60A', 1);
        },
      };
    },
  };
}

export const SHOTS = [
  { start: 0.00,  end: 5.80,  build: shotBeat1Saw },
  { start: 5.80,  end: 14.35, build: shotBeat1Confront },
  { start: 14.35, end: 21.45, build: shotBeat2Skid },
  { start: 21.45, end: 32.15, build: shotBeat2Aerial },
  { start: 32.15, end: 48.90, build: shotBeat3Rival },
  { start: 48.90, end: 55.75, build: shotBeat3Macro },
  { start: 55.75, end: 65.15, build: shotBeat4Monsoon },
  { start: 65.15, end: 71.15, build: shotBeat4Hydroplane },
  { start: 71.15, end: 79.10, build: shotBeat5Escape },
  { start: 79.10, end: 81.10, build: shotBeat5Stop },
  { start: 81.10, end: 84.30, build: shotBeat5Coffee },
];
