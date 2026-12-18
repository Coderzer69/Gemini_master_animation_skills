import * as THREE from 'three';
import { makeViking } from './viking_chars.js';
import {
  makeLongship,
  makeFjordEnvironment,
  makeForgeSet,
  makeLonghouseSet,
  makeTradingWharfSet,
  makeRunestone,
  makeTurfLonghouse,
} from './viking_assets.js';
import { cam, place, shake, range, smooth, clamp } from './anim.js';

// Subtle seamless loop dip at 0.00 and 41.30..41.50
export const FADES = [
  [0.00, 0.00, 0.01, 0.14],
  [41.22, 41.48, 41.50, 41.50],
];

function makeSprayPoints(count = 70, col = 0xcce0ee) {
  const pos = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 3.0;
    const y = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 2.5 + 0.4;
    const z = ((Math.sin(i * 45.164) * 43758.5453) % 1) * 2.5;
    seeds.push({ x, y, z, spd: 2.2 + (i % 4) * 0.6 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: 0.025, transparent: true, opacity: 0.55, depthWrite: false }));
  return {
    pts,
    update(t) {
      const a = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        a[i * 3] = ((s.x + t * s.spd + 1.5) % 3.0) - 1.5;
        a[i * 3 + 1] = s.y + Math.sin(t * 3 + i) * 0.08;
        a[i * 3 + 2] = s.z;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- SHOT 01 [0.00 - 4.48]: THE MYTH-BREAKER ----------
function shot01Navigator({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x182532, mid: 0x35495c, horizon: 0x6f8394, floorC: 0x111a22 },
    fogColor: 0x4b5f70,
    fogDensity: 0.024,
    sun: 1.7,
    rimColor: 0x9ec0dc,
    rimInt: 1.25,
  });
  makeFjordEnvironment(scene);

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.25, 5.5),
    new THREE.MeshStandardMaterial({ color: 0x36261a, roughness: 0.85 })
  );
  deck.position.set(0, 0.12, 0);
  scene.add(deck);

  const nav = makeViking('navigator');
  nav.root.position.set(0, 0.24, 0);
  scene.add(nav.root);

  const spray = makeSprayPoints(80);
  scene.add(spray.pts);
  const camera = cam(32);

  return {
    scene,
    camera,
    update(lt, t) {
      spray.update(t);
      const lift = smooth(range(t, 0.35, 1.85));
      nav.setPose({
        spine: [0.04, Math.sin(t * 1.1) * 0.03, Math.sin(t * 0.9) * 0.02],
        head: [THREE.MathUtils.lerp(0.24, -0.02, lift), Math.sin(t * 0.8) * 0.04, 0],
        rSh: [-0.2, 0, -0.1],
        lSh: [-0.2, 0, 0.1],
      });
      nav.setGaze(0, THREE.MathUtils.lerp(-0.18, 0.04, lift));
      nav.setBlink(Math.abs(t - 2.3) < 0.08 ? 1 : 0);

      // Slow pull back (0..3.8), then 4-frame dramatic punch-in on "engineered it" (3.84..4.48)!
      const pull = smooth(range(t, 0.0, 3.6));
      const punch = smooth(range(t, 3.84, 4.02));
      const sway = shake(t, 0.45, 1);
      const cz = THREE.MathUtils.lerp(1.02, 1.62, pull) - punch * 0.36;
      place(camera, [sway[0], 1.84 + sway[1] - pull * 0.05, cz], [0, 1.76 - pull * 0.08, 0]);

      return {
        dof: { focus: cz, aperture: 0.0028, maxblur: 0.012 },
        bloom: 0.25,
        exposure: 1.04,
      };
    },
  };
}

// ---------- SHOT 02 [4.48 - 10.76]: CLINKER LONGSHIP ENGINEERING ----------
function shot02Longship({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x1a2836, mid: 0x3b4f61, horizon: 0x798c9c, floorC: 0x121d26 },
    fogColor: 0x526475,
    fogDensity: 0.018,
    sun: 1.9,
    rimColor: 0xa8c6de,
  });
  makeFjordEnvironment(scene);

  const ship = makeLongship({ oars: true, sail: true, scale: 1.05 });
  scene.add(ship.group);

  // Silver water wake ribbons trailing behind longship
  const wakeMat = new THREE.MeshBasicMaterial({ color: 0xc2d8e8, transparent: true, opacity: 0.42 });
  const wakeL = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 8.5), wakeMat);
  wakeL.rotation.x = -Math.PI / 2;
  wakeL.rotation.z = -0.14;
  wakeL.position.set(-0.7, 0.03, -5.8);
  const wakeR = wakeL.clone();
  wakeR.rotation.z = 0.14;
  wakeR.position.x = 0.7;
  ship.group.add(wakeL, wakeR);

  const spray = makeSprayPoints(90);
  scene.add(spray.pts);
  const camera = cam(36);

  return {
    scene,
    camera,
    update(lt, t) {
      ship.update(t);
      spray.update(t);
      const k = range(t, 4.48, 10.76);
      const sz = THREE.MathUtils.lerp(-3.5, 4.2, k);
      ship.group.position.set(0, Math.sin(t * 2.2) * 0.08, sz);
      ship.group.rotation.z = Math.sin(t * 1.9) * 0.04;
      ship.group.rotation.x = Math.cos(t * 2.2) * 0.03;

      const dr = shake(t, 0.35, 12);
      const ang = THREE.MathUtils.lerp(0.65, 1.05, k);
      place(camera, [Math.sin(ang) * 7.6 + dr[0], 2.75 + dr[1], sz + Math.cos(ang) * 7.6], [0, 1.25, sz + 0.3]);

      return {
        dof: { focus: 6.0, aperture: 0.0014, maxblur: 0.007 },
        bloom: 0.25,
        exposure: 1.02,
      };
    },
  };
}

// ---------- SHOT 03 [10.76 - 16.52]: BOG IRON & FORGE CRAFTSMANSHIP ----------
function shot03Forge({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x0b0908, mid: 0x17110d, horizon: 0x26170e, floorC: 0x090706 },
    fogColor: 0x1a110b,
    fogDensity: 0.055,
    sun: 0.25,
    sunColor: 0xff8c33,
    hemiSky: 0x452815,
    hemiGround: 0x140d09,
    hemiInt: 0.55,
    rimColor: 0xff7700,
    rimInt: 1.6,
  });
  const forge = makeForgeSet(scene);

  const smith = makeViking('blacksmith');
  smith.root.position.set(0.18, 0, -0.58);
  smith.root.rotation.y = -0.15;
  scene.add(smith.root);

  // Heavy iron blacksmith hammer attached to right hand
  const hammer = new THREE.Group();
  const hShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), new THREE.MeshStandardMaterial({ color: 0x4a3320 }));
  hShaft.position.y = -0.16;
  const hHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.16), new THREE.MeshStandardMaterial({ color: 0x3b3f47, metalness: 0.85, roughness: 0.4 }));
  hHead.position.y = -0.36;
  hammer.add(hShaft, hHead);
  hammer.rotation.x = Math.PI / 2;
  smith.j.rWr.add(hammer);

  const camera = cam(32);

  return {
    scene,
    camera,
    update(lt, t) {
      // Rhythmic slow-motion hammer strikes every 1.45s
      const cycle = (lt * 0.72) % 1.0;
      const raise = cycle < 0.65 ? smooth(cycle / 0.65) : 1 - smooth((cycle - 0.65) / 0.18);
      smith.setPose({
        spine: [0.16 - raise * 0.14, -0.12, 0],
        head: [0.22 - raise * 0.10, 0.05, 0],
        rSh: [-0.65 - raise * 1.15, -0.15, -0.18],
        rEl: [-0.85 - raise * 0.45, 0, 0.2],
        lSh: [-0.55, 0.22, 0.14],
        lEl: [-0.75, 0, -0.25],
      });

      const sparkPhase = (cycle - 0.82 + 1) % 1.0;
      forge.updateSparks(t, sparkPhase);

      const shk = shake(t * 2.5, cycle > 0.80 && cycle < 0.92 ? 1.5 : 0.35, 22);
      const push = smooth(range(t, 10.76, 16.52));
      place(camera, [0.55 - push * 0.20 + shk[0], 1.48 + shk[1], 2.05 - push * 0.25], [0.05, 1.18, -0.20]);

      // 3-frame warm orange light-leak into Shot 04 at 16.38..16.52
      const leak = smooth(range(t, 16.36, 16.50)) * 0.72;

      return {
        dof: { focus: 2.05 - push * 0.25, aperture: 0.0020, maxblur: 0.009 },
        bloom: 0.55,
        exposure: 1.02,
        flash: leak,
      };
    },
  };
}

// ---------- SHOT 04 [16.52 - 22.20]: KEEPERS OF THE LONGHOUSE ----------
function shot04Longhouse({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x120e0b, mid: 0x241911, horizon: 0x3b2617, floorC: 0x100c09 },
    fogColor: 0x291c12,
    fogDensity: 0.04,
    sun: 0.35,
    sunColor: 0xffad42,
    hemiSky: 0x6b472b,
    hemiGround: 0x1c140e,
    hemiInt: 0.75,
    rimColor: 0xf5a623,
    rimInt: 1.5,
    motes: true,
  });
  const hall = makeLonghouseSet(scene);

  const woman = makeViking('norseWoman');
  scene.add(woman.root);

  const weaver = makeViking('norseWoman', { apronDress: 0x8c3b2b, keys: false });
  weaver.root.position.set(0.85, 0, -0.58);
  weaver.root.rotation.y = 0.85;
  scene.add(weaver.root);

  const camera = cam(32);

  return {
    scene,
    camera,
    update(lt, t) {
      hall.update(t);
      const k = smooth(range(t, 16.52, 22.20));
      const wx = THREE.MathUtils.lerp(-0.45, 0.15, k);
      const wz = THREE.MathUtils.lerp(-0.35, 0.35, k);
      woman.root.position.set(wx, Math.abs(Math.sin(t * 4.2)) * 0.018, wz);
      woman.root.rotation.y = 0.32;
      woman.setPose({
        spine: [0.02, 0.05, 0],
        head: [-0.02, -0.08, 0],
        lSh: [-0.15, 0.08, 0.08],
        lEl: [-0.35, 0, -0.15],
        rSh: [-0.22, -0.1, -0.08],
        rEl: [-0.45, 0, 0.15],
      });
      if (woman.j.keyRing) {
        woman.j.keyRing.rotation.z = Math.sin(t * 4.5) * 0.18;
      }

      // Background weaver moving arms at loom
      weaver.setPose({
        lSh: [-0.65, 0.15, 0.1],
        rSh: [-0.65 + Math.sin(t * 3.5) * 0.15, -0.15, -0.1],
        lEl: [-0.5, 0, 0],
        rEl: [-0.5, 0, 0],
      });

      const dr = shake(t, 0.25, 32);
      place(camera, [wx - 0.15 + dr[0], 1.48 + dr[1], wz + 2.25], [wx + 0.08, 1.24, wz]);

      // Gentle incoming warm leak fade from Shot 03
      const leakIn = (1 - smooth(range(t, 16.52, 16.66))) * 0.65;

      return {
        dof: { focus: 1.85, aperture: 0.0022, maxblur: 0.01 },
        bloom: 0.55,
        exposure: 1.06,
        flash: leakIn,
      };
    },
  };
}

// ---------- SHOT 05 [22.20 - 27.64]: SILVER-WEIGHING GLOBAL TRADERS ----------
function shot05Traders({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x1e2c3a, mid: 0x455869, horizon: 0x899aa8, floorC: 0x1a222b },
    fogColor: 0x627382,
    fogDensity: 0.026,
    sun: 1.5,
    sunColor: 0xe6f0fa,
    rimColor: 0xf5a623,
    rimInt: 1.2,
  });
  makeFjordEnvironment(scene);

  // Misty harbor background turf longhouses & docked longship
  const h1 = makeTurfLonghouse(0.95); h1.position.set(-2.6, 0.05, -5.2); h1.rotation.y = 0.4;
  const h2 = makeTurfLonghouse(0.85); h2.position.set(2.4, 0.05, -5.8); h2.rotation.y = -0.3;
  const dockShip = makeLongship({ oars: false, sail: false, scale: 0.65 });
  dockShip.group.position.set(0.4, 0.02, -4.5);
  dockShip.group.rotation.y = 1.2;
  scene.add(h1, h2, dockShip.group);

  const wharf = makeTradingWharfSet(scene);
  // Warm lantern light beside scale
  const lantern = new THREE.PointLight(0xf5a623, 5.0, 5);
  lantern.position.set(0.75, 1.25, 0.35);
  scene.add(lantern);

  const camera = cam(32);

  return {
    scene,
    camera,
    update(lt, t) {
      const k = smooth(range(t, 22.20, 27.64));
      wharf.update(t, smooth(range(t, 22.5, 25.2)));

      // Tactile top-down macro slowly tilting up toward foggy Nordic harbor & sky
      const tilt = smooth(range(t, 24.8, 27.64));
      const dr = shake(t, 0.22, 42);
      const cy = THREE.MathUtils.lerp(1.88, 1.42, tilt);
      const cz = THREE.MathUtils.lerp(1.68, 1.95, tilt);
      const ly = THREE.MathUtils.lerp(0.95, 1.65, tilt);
      place(camera, [dr[0], cy + dr[1], cz], [0, ly, -0.15 - tilt * 2.5]);

      return {
        dof: { focus: 1.35 + tilt * 1.5, aperture: 0.0024, maxblur: 0.011 },
        bloom: 0.42,
        exposure: 1.05,
      };
    },
  };
}

// ---------- SHOT 06 [27.64 - 32.28]: REACHING NORTH AMERICA FIRST ----------
function shot06America({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x0b1324, mid: 0x1a2a47, horizon: 0x455c78, floorC: 0x080e18 },
    fogColor: 0x263850,
    fogDensity: 0.018,
    sun: 0.85,
    sunColor: 0x99b8db,
    hemiSky: 0x3b5375,
    hemiGround: 0x0e1824,
    rimColor: 0x80b0d8,
    rimInt: 1.2,
  });
  makeFjordEnvironment(scene, { dusk: true });

  // Early twilight stars overhead
  const nStars = 120;
  const sPos = new Float32Array(nStars * 3);
  for (let i = 0; i < nStars; i++) {
    sPos[i * 3] = ((Math.sin(i * 19.1) * 43758.5) % 1) * 45;
    sPos[i * 3 + 1] = 10 + Math.abs((Math.sin(i * 73.7) * 43758.5) % 1) * 24;
    sPos[i * 3 + 2] = -35 - Math.abs((Math.sin(i * 31.3) * 43758.5) % 1) * 20;
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  scene.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xeaf4ff, size: 0.16, depthWrite: false })));

  // Emerging rugged evergreen coastline of ancient Newfoundland on horizon
  const coastMat = new THREE.MeshStandardMaterial({ color: 0x1b2e26, roughness: 0.95 });
  for (let i = -3; i <= 3; i++) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(4.5, 4.2 + (i % 2) * 1.4, 7), coastMat);
    hill.position.set(i * 4.2, 1.8, -19.5);
    scene.add(hill);
  }

  // Carved oak prow + recurring navigator gripping hemp rope
  const prowShip = makeLongship({ oars: false, sail: false, scale: 1.15 });
  prowShip.group.position.set(0, 0, 1.6);
  scene.add(prowShip.group);

  const nav = makeViking('navigatorNoHelm');
  nav.root.position.set(-0.22, 0.55, 0.25);
  nav.root.rotation.y = Math.PI - 0.18; // Facing forward toward Newfoundland!
  scene.add(nav.root);

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x8c775c }));
  rope.position.set(0.08, 1.75, -0.55);
  rope.rotation.x = 0.42;
  scene.add(rope);

  const camera = cam(34);

  return {
    scene,
    camera,
    update(lt, t) {
      const sway = Math.sin(t * 1.6) * 0.04;
      prowShip.group.rotation.z = sway;
      nav.root.rotation.z = sway;
      nav.setPose({
        spine: [0.10, 0.10, 0],
        head: [-0.04, 0.05, 0],
        rSh: [-0.85, -0.2, -0.1],
        rEl: [-0.45, 0, 0.2],
      });

      const dr = shake(t, 0.42, 52);
      const push = smooth(range(t, 27.64, 32.28));
      place(camera, [-0.62 + dr[0], 2.28 + dr[1], 2.05 - push * 0.35], [0.05, 1.92, -6.5]);

      return {
        dof: { focus: 4.5, aperture: 0.0014, maxblur: 0.007 },
        bloom: 0.35,
        exposure: 1.06,
      };
    },
  };
}

// ---------- SHOT 07 [32.28 - 36.44]: SACRED SHIP BURIAL ----------
function shot07Burial({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x161930, mid: 0x2f3554, horizon: 0x625a75, floorC: 0x111520 },
    fogColor: 0x3b3d54,
    fogDensity: 0.018,
    sun: 0.65,
    sunColor: 0xb0a6d4,
    hemiSky: 0x4b4c70,
    hemiGround: 0x181c26,
    rimColor: 0xff8c1a,
    rimInt: 1.25,
  });
  makeFjordEnvironment(scene, { dusk: true });

  // Snow-dusted hillside foreground
  const hill = new THREE.Mesh(
    new THREE.BoxGeometry(14, 2.2, 6.0),
    new THREE.MeshStandardMaterial({ color: 0xc8d4df, roughness: 0.88 })
  );
  hill.position.set(0, 0.75, 4.2);
  hill.rotation.x = 0.14;
  scene.add(hill);

  const rune = makeRunestone();
  rune.position.set(-1.35, 1.48, 2.4);
  rune.rotation.y = 0.35;
  scene.add(rune);

  // Solemn crowd of dark-cloaked villagers watching from hillside
  for (const [x, z] of [[-0.55, 2.7], [0.25, 2.85], [0.95, 2.55], [1.45, 2.95]]) {
    const v = makeViking('villager');
    v.root.position.set(x, 1.52, z);
    v.root.rotation.y = Math.PI + (x * -0.12);
    scene.add(v.root);
  }

  // Burning ceremonial wooden burial ship along misty shoreline below
  const burialShip = makeLongship({ oars: false, sail: false, scale: 1.15, burning: true });
  burialShip.group.position.set(0.2, 0.02, -5.2);
  burialShip.group.rotation.y = Math.PI / 2 - 0.18;
  scene.add(burialShip.group);

  const camera = cam(36);

  return {
    scene,
    camera,
    update(lt, t) {
      burialShip.update(t);
      const push = smooth(range(t, 32.28, 36.44));
      const dr = shake(t, 0.22, 62);
      place(camera, [dr[0], 3.95 - push * 0.25 + dr[1], 8.25 - push * 1.45], [0.0, 2.05, -4.5]);

      return {
        dof: { focus: 8.5, aperture: 0.0012, maxblur: 0.006 },
        bloom: 0.72,
        exposure: 1.06,
      };
    },
  };
}

// ---------- SHOT 08 [36.44 - 41.50]: THE UNSTOPPABLE LEGACY ----------
function shot08Legacy({ makeStage }) {
  const scene = makeStage({
    palette: { top: 0x1d2b3b, mid: 0x4f6478, horizon: 0xe3b06b, floorC: 0x1a222b },
    fogColor: 0x878c94,
    fogDensity: 0.012,
    sunDir: [8, 4.5, -14],
    sun: 2.35,
    sunColor: 0xffc778,
    hemiSky: 0x9cb4c9,
    hemiGround: 0x262e36,
    rimColor: 0xf5a623,
    rimInt: 1.4,
  });
  makeFjordEnvironment(scene, { sunrise: true });

  // Snow-covered shoreline on the left, keeping dark reflective fjord water clear on the right!
  const shore = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.2, 9.5),
    new THREE.MeshStandardMaterial({ color: 0xd8e2eb, roughness: 0.86 })
  );
  shore.position.set(-5.6, 0.2, -3.5);
  shore.rotation.y = 0.18;
  scene.add(shore);

  const houses = [
    [-4.2, 0.8, -4.2, 0.3, 1.1],
    [-2.4, 0.8, -2.5, 0.15, 0.95],
    [-6.0, 0.8, -2.0, 0.45, 0.9],
    [-3.6, 0.8, -0.8, 0.25, 0.85],
  ];
  for (const [x, y, z, rot, sc] of houses) {
    const lh = makeTurfLonghouse(sc);
    lh.position.set(x, y, z);
    lh.rotation.y = rot;
    scene.add(lh);
  }

  // Three clinker oak longships cutting silver wakes across the mirror-dark fjord!
  const ships = [];
  const fleet = [
    { x: 2.2, z: -1.5, sc: 0.72 },
    { x: 4.5, z: -4.2, sc: 0.68 },
    { x: 1.2, z: -6.5, sc: 0.65 },
  ];
  for (const f of fleet) {
    const s = makeLongship({ oars: true, sail: true, scale: f.sc });
    s.group.position.set(f.x, 0.02, f.z);
    s.group.rotation.y = 0.25;
    // Crisp silver wake behind each ship
    const wk = new THREE.Mesh(
      new THREE.PlaneGeometry(0.45, 6.5),
      new THREE.MeshBasicMaterial({ color: 0xdcebf7, transparent: true, opacity: 0.45 })
    );
    wk.rotation.x = -Math.PI / 2;
    wk.position.set(0, 0.03, -4.2);
    s.group.add(wk);
    scene.add(s.group);
    ships.push({ s, baseZ: f.z });
  }

  const camera = cam(40);

  return {
    scene,
    camera,
    update(lt, t) {
      const pull = smooth(range(t, 36.44, 41.10));
      ships.forEach(({ s, baseZ }, i) => {
        s.update(t + i * 0.5);
        s.group.position.z = baseZ + pull * 2.2;
      });

      const dr = shake(t, 0.2, 72);
      // Breathtaking high-altitude drone pull-back & rise
      place(camera, [1.5 + pull * 2.8 + dr[0], 3.8 + pull * 5.2 + dr[1], 4.5 + pull * 8.5], [-0.5, 1.2, -3.8]);

      return {
        dof: { focus: 12.0, aperture: 0.0006, maxblur: 0.004 },
        bloom: 0.48,
        exposure: 1.08,
      };
    },
  };
}

export const SHOTS = [
  { start: 0.00,  end: 4.48,  build: shot01Navigator },
  { start: 4.48,  end: 10.76, build: shot02Longship },
  { start: 10.76, end: 16.52, build: shot03Forge },
  { start: 16.52, end: 22.20, build: shot04Longhouse },
  { start: 22.20, end: 27.64, build: shot05Traders },
  { start: 27.64, end: 32.28, build: shot06America },
  { start: 32.28, end: 36.44, build: shot07Burial },
  { start: 36.44, end: 41.50, build: shot08Legacy },
];
