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

export const CHARACTER_PRESETS = {
  youngEng: {
    skin: 0xe3aa86,
    hair: 0x382418,
    iris: 0x3b5870,
    lip: 0xb06b60,
    top: 0xea9b26,     // hi-vis orange/gold safety vest over chambray sleeves
    sleeve: 0x456990,
    pants: 0x2c3645,
    shoes: 0x5c3c24,
    accent: 0xffd100,  // yellow hard hat
    hairStyle: 'quiff',
    hardHat: 0xffc800,
    vest: true,
  },
  commissioner: {
    skin: 0xdca584,
    hair: 0x8d9299,    // distinguished silver-gray hair
    iris: 0x2f3b4a,
    lip: 0xa2645a,
    top: 0x1e2430,     // sharp charcoal suit
    sleeve: 0x1e2430,
    pants: 0x1a1f29,
    shoes: 0x141416,
    accent: 0xb3262e,  // crimson tie
    hairStyle: 'short',
    suit: true,
  },
  rival: {
    skin: 0xebba98,
    hair: 0xa7a19a,    // smug silver-blond hair
    iris: 0x48627a,
    lip: 0xaf6b62,
    top: 0xf4f6f9,     // crisp white polo/shirt
    sleeve: 0xf4f6f9,
    pants: 0x3a4352,
    shoes: 0x2a2c30,
    accent: 0x1d4ed8,  // blue cap
    hairStyle: 'short',
    mustache: true,
    capColor: 0x1d4ed8,
  },
};

export function makeCharacter(presetName = 'youngEng', overrides = {}) {
  const cfg = { ...(CHARACTER_PRESETS[presetName] || CHARACTER_PRESETS.youngEng), ...overrides };
  const T = sharedTex();

  const M = {
    skin: new THREE.MeshPhysicalMaterial({
      color: cfg.skin, roughness: 0.46, sheen: 0.6,
      sheenColor: new THREE.Color(0xffcbb8), sheenRoughness: 0.5,
      bumpMap: T.skinN, bumpScale: 0.25, clearcoat: 0.06,
    }),
    lip: new THREE.MeshStandardMaterial({ color: cfg.lip, roughness: 0.45 }),
    hair: new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.65, bumpMap: T.fab, bumpScale: 0.4 }),
    eyeWhite: new THREE.MeshPhysicalMaterial({ color: 0xfaf7f2, roughness: 0.1, clearcoat: 1 }),
    iris: new THREE.MeshPhysicalMaterial({ color: cfg.iris, roughness: 0.18, clearcoat: 1 }),
    pupil: new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.15 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x3b1214, roughness: 0.85 }),
    teeth: new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.3 }),
    top: new THREE.MeshStandardMaterial({ color: cfg.top, roughness: 0.82, bumpMap: T.fab, bumpScale: 1.0 }),
    sleeve: new THREE.MeshStandardMaterial({ color: cfg.sleeve || cfg.top, roughness: 0.84, bumpMap: T.fab, bumpScale: 1.0 }),
    pants: new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.88, bumpMap: T.fab, bumpScale: 0.9 }),
    shoes: new THREE.MeshStandardMaterial({ color: cfg.shoes, roughness: 0.52 }),
    accent: new THREE.MeshStandardMaterial({ color: cfg.accent, roughness: 0.35 }),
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

  const hipBlock = sph(0.148, M.pants, [0, -0.06, 0], [1.15, 0.72, 0.74], 24);
  pelvis.add(hipBlock);

  const lowerGeo = torsoShell(-0.02, 0.20, 0.006);
  spine.add(new THREE.Mesh(lowerGeo, M.top));
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 10, 36), M.top);
  hem.rotation.x = Math.PI / 2;
  hem.scale.set(1.12, 0.72, 1);
  hem.position.y = -0.015;
  spine.add(hem);

  const upperGeo = torsoShell(0.18, 0.56, 0.008);
  upperGeo.translate(0, -0.2, 0);
  chest.add(new THREE.Mesh(upperGeo, M.top));

  // Collar / vest / suit tie details
  if (cfg.vest) {
    // Reflective hi-vis stripes across vest
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xe8f542 });
    for (const yOff of [0.02, 0.14]) {
      const st = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.011, 8, 36), stripeMat);
      st.rotation.x = Math.PI / 2;
      st.scale.set(1.13, 0.68, 1);
      st.position.y = yOff;
      chest.add(st);
    }
    const shirtCol = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.015, 10, 32), M.sleeve);
    shirtCol.rotation.x = Math.PI / 2 + 0.14;
    shirtCol.position.set(0, 0.358, 0.005);
    chest.add(shirtCol);
  } else if (cfg.suit) {
    const whiteShirt = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.015, 10, 32), new THREE.MeshStandardMaterial({ color: 0xf6f6f6, roughness: 0.6 }));
    whiteShirt.rotation.x = Math.PI / 2 + 0.14;
    whiteShirt.position.set(0, 0.358, 0.006);
    chest.add(whiteShirt);
    const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.28, 8), M.accent);
    tie.position.set(0, 0.19, 0.125);
    tie.scale.set(1, 1, 0.35);
    chest.add(tie);
  } else {
    const col = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.015, 10, 32), M.top);
    col.rotation.x = Math.PI / 2 + 0.14;
    col.position.set(0, 0.355, 0.005);
    chest.add(col);
  }

  // Neck + Head
  const neck = new THREE.Group();
  neck.position.y = 0.355;
  chest.add(neck);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.055, 0.105, 20), M.skin);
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

  head.add(sph(0.106, M.skin, [0, 0.092, 0.004], [0.93, 1.07, 1.00], 40));
  jaw.add(sph(0.054, M.skin, [0, -0.024, 0.026], [1.02, 0.78, 0.94], 24));
  head.add(sph(0.0135, M.skin, [0, 0.086, 0.105], [0.85, 1.35, 1.05], 16));
  head.add(sph(0.0145, M.skin, [0, 0.073, 0.110], [1.15, 0.88, 1.05], 16));
  for (const s of [-1, 1]) {
    head.add(sph(0.021, M.skin, [s * 0.095, 0.092, -0.004], [0.36, 0.95, 0.68], 16));
  }

  const parts = { lids: [], brows: [], irisGroups: [] };
  for (const s of [-1, 1]) {
    const ex = s * 0.036, ey = 0.108, ez = 0.086;
    head.add(sph(0.0195, M.eyeWhite, [ex, ey, ez], [1.0, 1.04, 0.85], 24));
    const eyePivot = new THREE.Group();
    eyePivot.position.set(ex, ey, ez);
    head.add(eyePivot);
    eyePivot.add(sph(0.0112, M.iris, [0, 0, 0.0128], [1, 1, 0.42], 20));
    eyePivot.add(sph(0.0058, M.pupil, [0, 0, 0.0160], [1, 1, 0.35], 16));
    const glint = sph(0.0024, M.eyeWhite, [0.004, 0.004, 0.0174], [1, 1, 0.5], 10);
    glint.userData.noShadow = true;
    eyePivot.add(glint);
    parts.irisGroups.push(eyePivot);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0205, 24, 12, 0, Math.PI * 2, 0, 1.38), M.skin);
    lid.position.set(ex, ey, ez);
    lid.rotation.x = 0.12;
    head.add(lid);
    parts.lids.push({ mesh: lid, baseX: 0.12 });

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.004, 0.029, 4, 8), M.hair);
    brow.scale.z = 0.55;
    brow.position.set(ex + s * 0.002, 0.136, 0.097);
    brow.rotation.z = Math.PI / 2 + s * 0.08;
    head.add(brow);
    parts.brows.push({ mesh: brow, s, baseY: 0.136, baseZ: Math.PI / 2 + s * 0.08 });
  }

  if (cfg.mustache) {
    const mst = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.044, 4, 8), M.hair);
    mst.scale.z = 0.6;
    mst.rotation.z = Math.PI / 2;
    mst.position.set(0, 0.052, 0.104);
    head.add(mst);
  }

  const mouth = sph(0.016, M.mouth, [0, 0.036, 0.099], [1.05, 0.10, 0.42], 16);
  const lipU = sph(0.016, M.lip, [0, 0.039, 0.100], [1.05, 0.14, 0.40], 16);
  const lipL = sph(0.015, M.lip, [0, -0.022, 0.098], [0.95, 0.16, 0.40], 16);
  const teeth = sph(0.013, M.teeth, [0, 0.038, 0.095], [1.1, 0.25, 0.38], 16);
  head.add(mouth, lipU, teeth);
  jaw.add(lipL);

  // Hair & Hard Hat / Cap
  const capHair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 32, 18, 0, Math.PI * 2, 0, 1.50), M.hair);
  capHair.scale.set(0.95, 1.08, 1.02);
  capHair.position.set(0, 0.101, -0.008);
  capHair.rotation.x = -0.44;
  head.add(capHair);
  if (cfg.hairStyle === 'quiff') {
    const quiff = sph(0.068, M.hair, [0.01, 0.180, 0.034], [1.10, 0.54, 0.90], 20);
    quiff.rotation.z = -0.16;
    head.add(quiff);
  }

  if (cfg.hardHat) {
    const hatMat = new THREE.MeshPhysicalMaterial({ color: cfg.hardHat, roughness: 0.25, clearcoat: 0.7 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.122, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.54), hatMat);
    dome.position.set(0, 0.128, 0);
    dome.scale.set(0.98, 0.95, 1.08);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.135, 0.012, 28), hatMat);
    brim.position.set(0, 0.128, 0.018);
    brim.scale.set(0.98, 1, 1.15);
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.20), hatMat);
    ridge.position.set(0, 0.235, 0);
    head.add(dome, brim, ridge);
  } else if (cfg.capColor) {
    const capMat = new THREE.MeshStandardMaterial({ color: cfg.capColor, roughness: 0.75 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.116, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
    dome.position.set(0, 0.125, -0.005);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.095, 0.01, 20, 1, false, -1.1, 2.2), capMat);
    visor.position.set(0, 0.124, 0.088);
    visor.rotation.x = 0.08;
    head.add(dome, visor);
  }

  // Arms & legs
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r';
    const sh = new THREE.Group();
    sh.position.set(s * 0.205, 0.26, -0.005);
    chest.add(sh);
    sh.add(sph(0.059, M.sleeve, [0, -0.01, 0]));
    sh.add(cap(0.051, 0.24, M.sleeve));

    const el = new THREE.Group();
    el.position.y = -0.28;
    sh.add(el);
    el.add(sph(0.046, M.sleeve));
    el.add(cap(0.044, 0.20, M.sleeve));

    const wr = new THREE.Group();
    wr.position.y = -0.22;
    el.add(wr);
    const hand = new THREE.Group();
    hand.add(sph(0.034, M.skin, [0, -0.028, 0.004], [0.85, 1.05, 0.58], 16));
    for (let i = 0; i < 4; i++) {
      hand.add(sph(0.0105, M.skin, [-0.020 + i * 0.013, -0.064, 0.014], [1, 1.12, 1.05], 10));
    }
    wr.add(hand);

    j[k + 'Sh'] = sh; j[k + 'El'] = el; j[k + 'Wr'] = wr;

    const hip = new THREE.Group();
    hip.position.set(s * 0.095, -0.06, 0);
    pelvis.add(hip);
    hip.add(cap(0.074, 0.34, M.pants));
    const kn = new THREE.Group();
    kn.position.y = -0.44;
    hip.add(kn);
    kn.add(sph(0.062, M.pants));
    kn.add(cap(0.058, 0.36, M.pants));
    const an = new THREE.Group();
    an.position.y = -0.44;
    kn.add(an);
    an.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.09, 16), M.skin));
    an.add(sph(0.048, M.shoes, [0, -0.038, 0.048], [0.94, 0.64, 2.25], 18));
    j[k + 'Hip'] = hip; j[k + 'Kn'] = kn; j[k + 'An'] = an;
  }

  shadowAll(root);

  const state = { mouth: 0, smile: 0.2, blink: 0, eyesWide: 0, browRaise: 0, browTilt: 0 };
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
    for (const ld of parts.lids) ld.mesh.rotation.x = ld.baseX + state.blink * 1.38 - state.eyesWide * 0.34;
    for (const br of parts.brows) {
      br.mesh.position.y = br.baseY + state.browRaise * 0.012 + state.eyesWide * 0.010 - state.blink * 0.004;
      br.mesh.rotation.z = br.baseZ + br.s * (state.browTilt * 0.24);
    }
  }

  const char = {
    root, j, parts,
    setPose(p = {}) {
      for (const k of ['pelvis', 'spine', 'chest', 'neck', 'head', 'lSh', 'lEl', 'lWr', 'rSh', 'rEl', 'rWr', 'lHip', 'lKn', 'lAn', 'rHip', 'rKn', 'rAn']) {
        const v = p[k] || [0, 0, 0];
        j[k].rotation.set(v[0], v[1], v[2], 'YXZ');
      }
      j.pelvis.position.y = 0.94 + (p.drop || 0);
    },
    setMouth(v = 0) { state.mouth = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setSmile(v = 0.2) { state.smile = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setBlink(v = 0) { state.blink = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setEyesWide(v = 0) { state.eyesWide = THREE.MathUtils.clamp(v, 0, 1); applyFace(); },
    setBrows(raise = 0, tilt = 0) { state.browRaise = raise; state.browTilt = tilt; applyFace(); },
    setGaze(yaw = 0, pitch = 0) {
      for (const g of parts.irisGroups) {
        g.rotation.y = THREE.MathUtils.clamp(yaw, -0.55, 0.55);
        g.rotation.x = THREE.MathUtils.clamp(-pitch, -0.38, 0.38);
      }
    },
  };
  char.setPose({});
  applyFace();
  return char;
}
