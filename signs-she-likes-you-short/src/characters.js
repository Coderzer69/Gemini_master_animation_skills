import * as THREE from 'three';
import { torsoShell } from './human.js';
import { fabricTexture, skinTexture } from './textures.js';

let _sharedTex = null;
function sharedTex() {
  if (!_sharedTex) _sharedTex = { fab: fabricTexture(), skinN: skinTexture() };
  return _sharedTex;
}

function sph(r, mat, pos = [0, 0, 0], scl = [1, 1, 1], seg = 28) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  m.position.set(...pos);
  m.scale.set(...scl);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function cap(r, len, mat, seg = 18) {
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, seg), mat);
  m.position.y = -len / 2;
  m.castShadow = m.receiveShadow = true;
  return m;
}

function shadowAll(o) {
  o.traverse(c => {
    if (c.isMesh && !c.userData.noShadow) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function makeHeartMesh(color = 0xff2a6d) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.015);
  s.bezierCurveTo(0.018, -0.004, 0.024, 0.014, 0.011, 0.020);
  s.bezierCurveTo(0.004, 0.023, 0, 0.015, 0, 0.011);
  s.bezierCurveTo(0, 0.015, -0.004, 0.023, -0.011, 0.020);
  s.bezierCurveTo(-0.024, 0.014, -0.018, -0.004, 0, -0.015);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 3 });
  geo.center();
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.85,
    roughness: 0.2,
    clearcoat: 1.0,
  });
  return new THREE.Mesh(geo, mat);
}

export const CHARACTER_PRESETS = {
  claire: {
    female: true,
    skin: 0xebb494,
    hair: 0x4b2a1c,
    iris: 0x4b6b4c,
    lip: 0xc96b67,
    top: 0xf4ebe1,
    pants: 0x2c3b52,
    shoes: 0xf5f2ec,
    accent: 0xd97458,
    hairStyle: 'longWaves',
  },
  alex: {
    female: false,
    skin: 0xdfa682,
    hair: 0x281c16,
    iris: 0x3b2a20,
    lip: 0xa66358,
    top: 0x4d6b5d,
    tee: 0xf3ede4,
    pants: 0x222c3c,
    shoes: 0xebe8e1,
    accent: 0xc49562,
    hairStyle: 'quiff',
  },
  cliche: {
    female: true,
    skin: 0xf0be9f,
    hair: 0xd48e48,
    iris: 0x3a6fa8,
    lip: 0xe04f73,
    top: 0xff4d8d,
    pants: 0x2a2538,
    shoes: 0xffffff,
    accent: 0xffd166,
    hairStyle: 'bob',
    heartEyes: true,
  },
  friend1: {
    female: true,
    skin: 0x9b6647,
    hair: 0x1b1514,
    iris: 0x2e1f18,
    lip: 0x9e5352,
    top: 0xd99b38,
    pants: 0x252e3a,
    shoes: 0xf0ede6,
    accent: 0xf2d08a,
    hairStyle: 'ponytail',
  },
  friend2: {
    female: false,
    skin: 0xf0c2a4,
    hair: 0x6b4528,
    iris: 0x4a6b82,
    lip: 0xb67066,
    top: 0x446387,
    tee: 0xeae6df,
    pants: 0x36312e,
    shoes: 0xe8e5de,
    accent: 0xc28a53,
    hairStyle: 'short',
  },
  friend3: {
    female: true,
    skin: 0xe4ac8c,
    hair: 0x2e1c24,
    iris: 0x3b2d22,
    lip: 0xb86262,
    top: 0x7c536e,
    pants: 0x262933,
    shoes: 0xf2efe9,
    accent: 0xe4b8c8,
    hairStyle: 'bob',
  },
};

export function makeCharacter(presetName = 'claire', overrides = {}) {
  const cfg = { ...(CHARACTER_PRESETS[presetName] || CHARACTER_PRESETS.claire), ...overrides };
  const T = sharedTex();

  const M = {
    skin: new THREE.MeshPhysicalMaterial({
      color: cfg.skin,
      roughness: 0.45,
      sheen: 0.65,
      sheenColor: new THREE.Color(0xffcbb8),
      sheenRoughness: 0.48,
      bumpMap: T.skinN,
      bumpScale: 0.25,
      clearcoat: 0.06,
    }),
    lip: new THREE.MeshStandardMaterial({ color: cfg.lip, roughness: 0.42 }),
    hair: new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.58, bumpMap: T.fab, bumpScale: 0.45 }),
    eyeWhite: new THREE.MeshPhysicalMaterial({ color: 0xfaf7f2, roughness: 0.1, clearcoat: 1.0 }),
    iris: new THREE.MeshPhysicalMaterial({ color: cfg.iris, roughness: 0.18, clearcoat: 1.0 }),
    pupil: new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.15 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x3b1214, roughness: 0.85 }),
    teeth: new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.3 }),
    top: new THREE.MeshStandardMaterial({ color: cfg.top, roughness: 0.84, bumpMap: T.fab, bumpScale: 1.0 }),
    tee: new THREE.MeshStandardMaterial({ color: cfg.tee || cfg.top, roughness: 0.85 }),
    pants: new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.88, bumpMap: T.fab, bumpScale: 0.9 }),
    shoes: new THREE.MeshStandardMaterial({ color: cfg.shoes, roughness: 0.55 }),
    accent: new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.45 }),
    blush: new THREE.MeshBasicMaterial({ color: 0xff6e7f, transparent: true, opacity: 0.0, depthWrite: false }),
  };

  const root = new THREE.Group();
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.94;
  root.add(pelvis);

  const spine = new THREE.Group();
  pelvis.add(spine);
  const chest = new THREE.Group();
  chest.position.y = 0.2;
  spine.add(chest);

  const j = { root, pelvis, spine, chest };

  const sx = cfg.female ? 0.89 : 1.02;
  const sz = cfg.female ? 0.90 : 1.00;

  // Clean pants pelvis block so there is ZERO z-fighting with the sweater hem
  const hipBlock = sph(0.145, M.pants, [0, -0.06, 0], [sx * 1.15, 0.72, sz * 0.74], 24);
  pelvis.add(hipBlock);

  // Lower & upper torso ending cleanly at y = -0.02 (above pelvis pants!)
  const lowerGeo = torsoShell(-0.02, 0.20, cfg.female ? 0.002 : 0.008);
  lowerGeo.scale(sx, 1, sz);
  spine.add(new THREE.Mesh(lowerGeo, M.top));

  // Ribbed hem band at waist
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.018, 10, 36), cfg.female ? M.top : M.top);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(sx * 1.12, sz * 0.72, 1);
  hem.position.y = -0.015;
  spine.add(hem);

  const upperGeo = torsoShell(0.18, 0.56, cfg.female ? 0.002 : 0.009);
  upperGeo.translate(0, -0.2, 0);
  upperGeo.scale(sx, 1, sz);
  chest.add(new THREE.Mesh(upperGeo, M.top));

  // Clean crew-neck / cozy sweater collar for all presets (zero z-clipping!)
  if (cfg.female) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 10, 32), M.top);
    collar.rotation.x = Math.PI / 2 + 0.14;
    collar.position.set(0, 0.355, 0.005);
    chest.add(collar);
  } else {
    const innerTee = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.015, 10, 32), M.tee);
    innerTee.rotation.x = Math.PI / 2 + 0.14;
    innerTee.position.set(0, 0.362, 0.005);
    const outerCol = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 10, 32), M.top);
    outerCol.rotation.x = Math.PI / 2 + 0.16;
    outerCol.position.set(0, 0.348, 0.006);
    chest.add(innerTee, outerCol);
  }

  // Neck + Head
  const neck = new THREE.Group();
  neck.position.y = 0.355;
  chest.add(neck);
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(cfg.female ? 0.041 : 0.048, cfg.female ? 0.047 : 0.055, 0.105, 20),
    M.skin
  );
  neckMesh.position.y = 0.04;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.y = 0.082;
  neck.add(head);
  j.neck = neck;
  j.head = head;

  const jaw = new THREE.Group();
  jaw.position.set(0, 0.055, 0);
  head.add(jaw);

  // Unified smooth Pixar-style head sphere (eliminates cheek seam!)
  head.add(sph(0.106, M.skin, [0, 0.092, 0.004], [0.93, 1.07, 1.00], 44));
  // Subtle blended chin under jaw
  jaw.add(sph(0.054, M.skin, [0, -0.024, 0.026], [1.02, 0.78, 0.94], 24));

  // Cute stylized button nose
  head.add(sph(0.0135, M.skin, [0, 0.086, 0.105], [0.85, 1.35, 1.05], 16));
  head.add(sph(0.0145, M.skin, [0, 0.073, 0.110], [1.15, 0.88, 1.05], 16));

  // Ears
  for (const s of [-1, 1]) {
    head.add(sph(0.021, M.skin, [s * 0.095, 0.092, -0.004], [0.36, 0.95, 0.68], 16));
  }

  // Expressive Eyes + Pupils + Eyelids + Eyebrows + Blush
  const parts = { lids: [], brows: [], irisGroups: [], hearts: [], blushes: [] };
  for (const s of [-1, 1]) {
    const ex = s * 0.036, ey = 0.108, ez = 0.086;
    head.add(sph(0.0195, M.eyeWhite, [ex, ey, ez], [1.0, 1.04, 0.85], 24));

    const eyePivot = new THREE.Group();
    eyePivot.position.set(ex, ey, ez);
    head.add(eyePivot);

    const iris = sph(0.0112, M.iris, [0, 0, 0.0128], [1, 1, 0.42], 20);
    const pupil = sph(0.0058, M.pupil, [0, 0, 0.0160], [1, 1, 0.35], 16);
    const glint = sph(0.0024, M.eyeWhite, [0.004, 0.004, 0.0174], [1, 1, 0.5], 10);
    glint.userData.noShadow = true;
    eyePivot.add(iris, pupil, glint);
    parts.irisGroups.push(eyePivot);

    if (cfg.heartEyes) {
      const hm = makeHeartMesh(0xff2a6d);
      hm.position.set(ex, ey, ez + 0.022);
      hm.scale.setScalar(1.32);
      hm.userData.noShadow = true;
      head.add(hm);
      parts.hearts.push(hm);
    }

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.0205, 24, 12, 0, Math.PI * 2, 0, 1.38),
      M.skin
    );
    lid.position.set(ex, ey, ez);
    lid.rotation.x = 0.12;
    head.add(lid);
    parts.lids.push({ mesh: lid, baseX: 0.12 });

    if (cfg.female) {
      const lash = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0022, 6, 18, Math.PI * 0.72), M.hair);
      lash.position.set(ex, ey + 0.002, ez + 0.004);
      lash.rotation.set(-0.25, 0, 0.42);
      head.add(lash);
    }

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0038, 0.028, 4, 8), M.hair);
    brow.scale.z = 0.55;
    brow.position.set(ex + s * 0.002, 0.136, 0.097);
    brow.rotation.z = Math.PI / 2 + s * 0.08;
    head.add(brow);
    parts.brows.push({ mesh: brow, s, baseY: 0.136, baseZ: Math.PI / 2 + s * 0.08 });

    const bl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), M.blush);
    bl.position.set(s * 0.055, 0.074, 0.084);
    bl.scale.set(1.22, 0.72, 0.32);
    bl.userData.noShadow = true;
    head.add(bl);
    parts.blushes.push(bl);
  }

  // Warm expressive mouth
  const mouth = sph(0.016, M.mouth, [0, 0.036, 0.099], [1.05, 0.10, 0.42], 16);
  const lipU = sph(0.016, M.lip, [0, 0.039, 0.100], [1.05, 0.14, 0.40], 16);
  const lipL = sph(0.015, M.lip, [0, -0.022, 0.098], [0.95, 0.16, 0.40], 16);
  const teeth = sph(0.013, M.teeth, [0, 0.038, 0.095], [1.1, 0.25, 0.38], 16);
  head.add(mouth, lipU, teeth);
  jaw.add(lipL);

  // Stylized Hairstyles (cleanly hugging skull without lumpy forehead blobs!)
  const hairGroup = new THREE.Group();
  head.add(hairGroup);
  const capHair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 36, 20, 0, Math.PI * 2, 0, 1.50), M.hair);
  capHair.scale.set(0.95, 1.08, 1.02);
  capHair.position.set(0, 0.101, -0.008);
  capHair.rotation.x = -0.44;
  hairGroup.add(capHair);

  if (cfg.hairStyle === 'longWaves') {
    for (const s of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 8, 16), M.hair);
      sideLock.position.set(s * 0.088, 0.005, -0.022);
      sideLock.rotation.set(0.10, 0, s * 0.11);
      hairGroup.add(sideLock);
      // Soft flat curtain bangs hugging the upper forehead cleanly
      const frontBang = sph(0.046, M.hair, [s * 0.046, 0.168, 0.048], [1.15, 0.46, 0.62], 16);
      frontBang.rotation.set(0.28, s * 0.2, -s * 0.32);
      hairGroup.add(frontBang);
    }
    const backCurtain = new THREE.Mesh(new THREE.CapsuleGeometry(0.086, 0.20, 10, 20), M.hair);
    backCurtain.scale.set(1.16, 1.0, 0.62);
    backCurtain.position.set(0, 0.005, -0.066);
    backCurtain.rotation.x = 0.16;
    hairGroup.add(backCurtain);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.009, 0.012), M.accent);
    clip.position.set(-0.078, 0.148, 0.052);
    clip.rotation.set(-0.2, -0.5, 0.35);
    hairGroup.add(clip);
  } else if (cfg.hairStyle === 'bob') {
    for (const s of [-1, 1]) {
      const cheekLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 8, 14), M.hair);
      cheekLock.position.set(s * 0.092, 0.05, -0.01);
      cheekLock.rotation.z = s * 0.09;
      hairGroup.add(cheekLock);
    }
    hairGroup.add(sph(0.104, M.hair, [0, 0.072, -0.045], [1.04, 1.02, 0.85], 24));
    const swoop = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.07, 8, 14), M.hair);
    swoop.position.set(0.03, 0.168, 0.065);
    swoop.rotation.set(0.3, 0.3, -1.25);
    hairGroup.add(swoop);
  } else if (cfg.hairStyle === 'ponytail') {
    const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 8, 16), M.hair);
    pony.position.set(0, 0.06, -0.142);
    pony.rotation.x = 0.55;
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), M.accent);
    tie.position.set(0, 0.125, -0.104);
    tie.rotation.x = 0.55;
    hairGroup.add(pony, tie);
  } else if (cfg.hairStyle === 'quiff') {
    const quiff = sph(0.068, M.hair, [0.01, 0.180, 0.034], [1.10, 0.54, 0.90], 20);
    quiff.rotation.z = -0.16;
    hairGroup.add(quiff);
    for (const s of [-1, 1]) {
      hairGroup.add(sph(0.019, M.hair, [s * 0.088, 0.115, -0.002], [0.34, 1.2, 0.9], 12));
    }
  } else {
    hairGroup.add(sph(0.076, M.hair, [0, 0.172, 0.014], [1.04, 0.54, 0.98], 18));
  }

  // Arms with seamlessly attached hands inside sleeve cuffs!
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r';
    const sh = new THREE.Group();
    sh.position.set(s * (cfg.female ? 0.180 : 0.205), 0.26, -0.005);
    chest.add(sh);
    const armR = cfg.female ? 0.044 : 0.051;
    sh.add(sph(armR + 0.008, M.top, [0, -0.01, 0]));
    sh.add(cap(armR, 0.24, M.top));

    const el = new THREE.Group();
    el.position.y = -0.28;
    sh.add(el);
    el.add(sph(armR * 0.9, M.top));
    el.add(cap(armR * 0.86, 0.20, M.top));

    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(armR * 0.95, armR * 1.00, 0.045, 18),
      cfg.female ? M.accent : M.top
    );
    cuff.position.y = -0.205;
    el.add(cuff);

    const wr = new THREE.Group();
    wr.position.y = -0.220; // Seated cleanly inside sleeve cuff!
    el.add(wr);

    const hand = new THREE.Group();
    hand.add(sph(0.034, M.skin, [0, -0.028, 0.004], [0.85, 1.05, 0.58], 16));
    for (let i = 0; i < 4; i++) {
      hand.add(sph(0.0105, M.skin, [-0.020 + i * 0.013, -0.064, 0.014], [1, 1.12, 1.05], 10));
    }
    const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.023, 4, 8), M.skin);
    th.position.set(s * -0.024, -0.035, 0.020);
    th.rotation.set(0.55, 0, s * 0.48);
    hand.add(th);
    wr.add(hand);

    j[k + 'Sh'] = sh; j[k + 'El'] = el; j[k + 'Wr'] = wr;

    // Legs & sneakers
    const hip = new THREE.Group();
    hip.position.set(s * (cfg.female ? 0.086 : 0.095), -0.06, 0);
    pelvis.add(hip);
    const legR = cfg.female ? 0.066 : 0.074;
    hip.add(cap(legR, 0.34, M.pants));

    const kn = new THREE.Group();
    kn.position.y = -0.44;
    hip.add(kn);
    kn.add(sph(legR * 0.84, M.pants));
    kn.add(cap(legR * 0.78, 0.36, M.pants));

    const an = new THREE.Group();
    an.position.y = -0.44;
    kn.add(an);
    const ank = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.09, 16), M.skin);
    an.add(ank);
    const shoe = sph(0.048, M.shoes, [0, -0.038, 0.048], [0.94, 0.64, 2.25], 18);
    an.add(shoe);

    j[k + 'Hip'] = hip; j[k + 'Kn'] = kn; j[k + 'An'] = an;
  }

  shadowAll(root);

  const state = { mouth: 0, smile: 0.25, blink: 0, eyesWide: 0, browRaise: 0, browTilt: 0 };

  function applyFace() {
    const v = state.mouth;
    const sm = state.smile;
    jaw.rotation.x = v * 0.18;
    mouth.scale.set(1.0 + v * 0.36 + sm * 0.28, 0.08 + v * 1.55 + sm * 0.10, 0.42);
    mouth.position.y = 0.036 - v * 0.009 + sm * 0.002;
    teeth.visible = v > 0.15 || sm > 0.55;
    teeth.position.y = 0.038 + v * 0.002;
    lipU.position.y = 0.039 + v * 0.003 + sm * 0.003;
    lipU.scale.set(1.02 + sm * 0.24, 0.14, 0.40);
    lipL.scale.set(0.95 + sm * 0.20, 0.16, 0.40);

    for (let i = 0; i < parts.lids.length; i++) {
      const ld = parts.lids[i];
      ld.mesh.rotation.x = ld.baseX + state.blink * 1.38 - state.eyesWide * 0.34;
    }
    for (let i = 0; i < parts.brows.length; i++) {
      const br = parts.brows[i];
      br.mesh.position.y = br.baseY + state.browRaise * 0.012 + state.eyesWide * 0.010 - state.blink * 0.004;
      br.mesh.rotation.z = br.baseZ + br.s * (state.browTilt * 0.24);
    }
  }

  const char = {
    root,
    j,
    parts,
    setPose(p = {}) {
      for (const k of ['pelvis', 'spine', 'chest', 'neck', 'head', 'lSh', 'lEl', 'lWr', 'rSh', 'rEl', 'rWr', 'lHip', 'lKn', 'lAn', 'rHip', 'rKn', 'rAn']) {
        const v = p[k] || [0, 0, 0];
        j[k].rotation.set(v[0], v[1], v[2], 'YXZ');
      }
      j.pelvis.position.y = 0.94 + (p.drop || 0);
    },
    setMouth(v = 0) { state.mouth = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setSmile(v = 0.25) { state.smile = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setBlink(v = 0) { state.blink = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setEyesWide(v = 0) { state.eyesWide = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setBrows(raise = 0, tilt = 0) { state.browRaise = raise; state.browTilt = tilt; applyFace(); },
    setGaze(yaw = 0, pitch = 0) {
      for (const g of parts.irisGroups) {
        g.rotation.y = THREE.MathUtils.clamp(yaw, -0.55, 0.55);
        g.rotation.x = THREE.MathUtils.clamp(-pitch, -0.38, 0.38);
      }
    },
    setBlush(v = 0) {
      M.blush.opacity = THREE.MathUtils.clamp(v, 0, 0.52);
    },
    pulseHearts(t) {
      for (let i = 0; i < parts.hearts.length; i++) {
        const s = 1.25 + 0.22 * Math.sin(t * 7.5 + i * 0.4);
        parts.hearts[i].scale.setScalar(s);
      }
    },
  };

  char.setPose({});
  applyFace();
  return char;
}

export function sittingPose(leanForward = 0.08) {
  return {
    drop: -0.38,
    spine: [leanForward, 0, 0],
    lHip: [-1.48, 0.08, 0],
    rHip: [-1.48, -0.08, 0],
    lKn: [1.46, 0, 0],
    rKn: [1.46, 0, 0],
    lAn: [0.05, 0, 0],
    rAn: [0.05, 0, 0],
    lSh: [-0.35, 0, 0.08],
    lEl: [-0.65, 0, -0.25],
    rSh: [-0.35, 0, -0.08],
    rEl: [-0.65, 0, 0.25],
  };
}
