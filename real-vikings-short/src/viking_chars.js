import * as THREE from 'three';
import { torsoShell } from './human.js';
import { fabricTexture, skinTexture, steelTextures, chainmailTextures } from './textures.js';

let _tex = null;
function getTex() {
  if (!_tex) {
    _tex = {
      fab: fabricTexture(11),
      skin: skinTexture(5),
      steel: steelTextures(4),
      cm: chainmailTextures([10, 6]),
    };
  }
  return _tex;
}

function sph(r, mat, pos = [0, 0, 0], scl = [1, 1, 1], seg = 24) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
  m.position.set(...pos);
  m.scale.set(...scl);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function cap(r, len, mat, seg = 16) {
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

// Authentic 10th-century iron Gjermundbu helmet with spectacle guard + chainmail aventail (ZERO horns!)
function buildGjermundbuHelmet(M) {
  const g = new THREE.Group();
  // Domed iron cap
  const bowl = new THREE.Mesh(
    new THREE.SphereGeometry(0.118, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    M.iron
  );
  bowl.position.set(0, 0.118, 0);
  bowl.scale.set(0.96, 1.0, 1.04);
  g.add(bowl);

  // Raised iron brow band & central crest band
  const browBand = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.009, 8, 32), M.ironDark);
  browBand.rotation.x = Math.PI / 2;
  browBand.position.set(0, 0.122, 0);
  browBand.scale.set(0.96, 1.04, 1);
  const crest = new THREE.Mesh(new THREE.TorusGeometry(0.121, 0.007, 8, 24, Math.PI), M.ironDark);
  crest.rotation.y = Math.PI / 2;
  crest.position.set(0, 0.122, 0);
  g.add(browBand, crest);

  // Iconic Gjermundbu spectacle eye-guard + nasal bridge
  const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.055, 0.012), M.ironDark);
  nasal.position.set(0, 0.098, 0.114);
  g.add(nasal);
  for (const s of [-1, 1]) {
    const spec = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.005, 8, 20), M.ironDark);
    spec.position.set(s * 0.036, 0.106, 0.106);
    spec.rotation.y = s * 0.25;
    g.add(spec);
  }

  // Draped chainmail aventail around sides & back of neck
  const aventail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.112, 0.132, 0.145, 28, 1, true, Math.PI * 0.22, Math.PI * 1.56),
    M.chainmail
  );
  aventail.position.set(0, 0.052, -0.006);
  g.add(aventail);

  return g;
}

export const VIKING_PRESETS = {
  navigator: {
    female: false,
    skin: 0xd49c7c,
    hair: 0x8c7146,       // dark-blonde weathered hair & braided beard
    iris: 0x4b6a7c,
    top: 0x24364a,        // damp indigo wool tunic
    cloak: 0x1e3044,      // salt-damp indigo wool cloak
    pants: 0x2d2a26,
    shoes: 0x3b2a1e,
    brooch: 0xc28b42,     // bronze ring brooch
    helmet: true,
    beard: 'braided',
  },
  navigatorNoHelm: {
    female: false,
    skin: 0xd49c7c,
    hair: 0x8c7146,
    iris: 0x4b6a7c,
    top: 0x24364a,
    cloak: 0x1e3044,
    pants: 0x2d2a26,
    shoes: 0x3b2a1e,
    brooch: 0xc28b42,
    helmet: false,
    beard: 'braided',
  },
  blacksmith: {
    female: false,
    skin: 0xc78d6c,       // soot-weathered skin
    hair: 0x3b2a1e,
    iris: 0x3a2b20,
    top: 0xbeb3a0,        // coarse undyed linen tunic
    apron: 0x3d281a,      // scorched leather apron
    pants: 0x2a2420,
    shoes: 0x2b1e16,
    beard: 'full',
  },
  norseWoman: {
    female: true,
    skin: 0xdfb092,
    hair: 0x9b7a48,       // braided blonde-amber hair
    iris: 0x4b6a7c,
    top: 0x9c3d2c,        // madder-red wool underdress
    apronDress: 0xc28e3a, // ochre wool apron dress
    pants: 0x8f3425,
    shoes: 0x3d2a1c,
    brooch: 0xc8923e,     // ornate bronze oval tortoise brooches
    keys: true,           // iron key ring at woven belt!
  },
  villager: {
    female: false,
    skin: 0xd19c7e,
    hair: 0x5c4632,
    iris: 0x3c4d59,
    top: 0x34383b,
    cloak: 0x252a2e,
    pants: 0x22201e,
    shoes: 0x291f18,
    beard: 'short',
  },
};

export function makeViking(presetName = 'navigator', overrides = {}) {
  const cfg = { ...(VIKING_PRESETS[presetName] || VIKING_PRESETS.navigator), ...overrides };
  const T = getTex();

  const M = {
    skin: new THREE.MeshPhysicalMaterial({
      color: cfg.skin, roughness: 0.56, sheen: 0.45,
      sheenColor: new THREE.Color(0xeec0a6), bumpMap: T.skin, bumpScale: 0.45,
    }),
    hair: new THREE.MeshStandardMaterial({ color: cfg.hair, roughness: 0.78, bumpMap: T.fab, bumpScale: 0.8 }),
    eyeWhite: new THREE.MeshPhysicalMaterial({ color: 0xf0ece4, roughness: 0.14, clearcoat: 0.8 }),
    iris: new THREE.MeshPhysicalMaterial({ color: cfg.iris, roughness: 0.2, clearcoat: 0.9 }),
    pupil: new THREE.MeshStandardMaterial({ color: 0x0e0f12, roughness: 0.2 }),
    mouth: new THREE.MeshStandardMaterial({ color: 0x301414, roughness: 0.85 }),
    lip: new THREE.MeshStandardMaterial({ color: 0x9e6458, roughness: 0.55 }),
    top: new THREE.MeshStandardMaterial({ color: cfg.top, roughness: 0.92, bumpMap: T.fab, bumpScale: 1.6 }),
    cloak: new THREE.MeshStandardMaterial({ color: cfg.cloak || cfg.top, roughness: 0.94, bumpMap: T.fab, bumpScale: 1.8, side: THREE.DoubleSide }),
    apron: new THREE.MeshStandardMaterial({ color: cfg.apron || cfg.apronDress || 0x4a3222, roughness: 0.85, bumpMap: T.fab, bumpScale: 1.4 }),
    pants: new THREE.MeshStandardMaterial({ color: cfg.pants, roughness: 0.9, bumpMap: T.fab, bumpScale: 1.2 }),
    shoes: new THREE.MeshStandardMaterial({ color: cfg.shoes, roughness: 0.75 }),
    bronze: new THREE.MeshPhysicalMaterial({ color: cfg.brooch || 0xc48f3e, metalness: 0.82, roughness: 0.32 }),
    iron: new THREE.MeshPhysicalMaterial({ color: 0x7e858f, map: T.steel.color, metalness: 0.88, roughness: 0.42, roughnessMap: T.steel.rough }),
    ironDark: new THREE.MeshPhysicalMaterial({ color: 0x454a52, metalness: 0.85, roughness: 0.48 }),
    chainmail: new THREE.MeshPhysicalMaterial({ color: 0x8b9098, map: T.cm.color, metalness: 0.85, roughness: 0.45, bumpMap: T.cm.bump, bumpScale: 4, side: THREE.DoubleSide }),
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

  const sx = cfg.female ? 0.90 : 1.05;
  const sz = cfg.female ? 0.90 : 1.02;

  // Tunic / Skirt base
  if (cfg.female) {
    // Full-length wool dress skirt
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.26, 0.88, 28), M.top);
    skirt.position.y = -0.44;
    pelvis.add(skirt);
  } else {
    pelvis.add(sph(0.15, M.pants, [0, -0.06, 0], [sx * 1.12, 0.72, sz * 0.74], 20));
    // Tunic hem skirt over hips
    const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.195, 0.28, 24), M.top);
    tunicSkirt.position.y = -0.08;
    pelvis.add(tunicSkirt);
  }

  const lowerGeo = torsoShell(-0.02, 0.20, 0.008);
  lowerGeo.scale(sx, 1, sz);
  spine.add(new THREE.Mesh(lowerGeo, M.top));

  const upperGeo = torsoShell(0.18, 0.56, 0.01);
  upperGeo.translate(0, -0.2, 0);
  upperGeo.scale(sx, 1, sz);
  chest.add(new THREE.Mesh(upperGeo, M.top));

  // Woven leather/wool belt
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.152, 0.018, 8, 32), new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.75 }));
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(sx * 1.10, sz * 0.72, 1);
  belt.position.y = 0.02;
  spine.add(belt);

  // Norse woman: ochre apron dress + ornate bronze oval tortoise brooches + iron key ring!
  if (cfg.apronDress) {
    const apronMesh = new THREE.Mesh(torsoShell(0.02, 0.44, 0.018), M.apron);
    apronMesh.scale.set(sx, 1, sz);
    spine.add(apronMesh);
    for (const s of [-1, 1]) {
      const brooch = sph(0.028, M.bronze, [s * 0.075, 0.21, 0.118], [0.85, 1.35, 0.55], 16);
      chest.add(brooch);
    }
  }
  if (cfg.keys) {
    const keyRing = new THREE.Group();
    keyRing.position.set(0.14, -0.04, 0.09);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.005, 8, 18), M.iron);
    keyRing.add(ring);
    for (let i = 0; i < 3; i++) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.095, 8), M.ironDark);
      shaft.position.set((i - 1) * 0.014, -0.065, 0);
      shaft.rotation.z = (i - 1) * 0.16;
      const bit = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.005), M.ironDark);
      bit.position.set((i - 1) * 0.014 + 0.008, -0.105, 0);
      keyRing.add(shaft, bit);
    }
    spine.add(keyRing);
    j.keyRing = keyRing;
  }

  // Blacksmith scorched leather apron
  if (cfg.apron) {
    const apr = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.62, 0.02), M.apron);
    apr.position.set(0, 0.02, 0.135);
    spine.add(apr);
  }

  // Heavy wool cloak + bronze ring brooch pinned at right shoulder
  if (cfg.cloak) {
    const cloakGeo = new THREE.CylinderGeometry(0.21, 0.34, 1.02, 24, 1, true, Math.PI * 0.2, Math.PI * 1.6);
    const cloak = new THREE.Mesh(cloakGeo, M.cloak);
    cloak.position.set(0, -0.18, -0.04);
    chest.add(cloak);
    // Cloak shoulder wrap
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.045, 10, 28), M.cloak);
    wrap.rotation.x = Math.PI / 2 + 0.18;
    wrap.position.set(0, 0.30, 0.0);
    chest.add(wrap);
    // Bronze ring brooch on right shoulder
    if (cfg.brooch) {
      const br = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 20), M.bronze);
      br.position.set(-0.11, 0.27, 0.125);
      br.rotation.y = -0.35;
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.075, 8), M.bronze);
      pin.position.set(-0.11, 0.27, 0.13);
      pin.rotation.z = 0.9;
      chest.add(br, pin);
    }
  }

  // Neck + Head
  const neck = new THREE.Group();
  neck.position.y = 0.355;
  chest.add(neck);
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.056, 0.105, 20), M.skin);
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

  head.add(sph(0.106, M.skin, [0, 0.092, 0.004], [0.93, 1.07, 1.00], 36));
  jaw.add(sph(0.054, M.skin, [0, -0.024, 0.026], [1.02, 0.78, 0.94], 20));
  head.add(sph(0.014, M.skin, [0, 0.086, 0.105], [0.88, 1.4, 1.05], 14));
  head.add(sph(0.015, M.skin, [0, 0.072, 0.111], [1.18, 0.9, 1.05], 14));

  const parts = { lids: [], brows: [], irisGroups: [] };
  for (const s of [-1, 1]) {
    const ex = s * 0.036, ey = 0.108, ez = 0.086;
    head.add(sph(0.019, M.eyeWhite, [ex, ey, ez], [1.0, 1.02, 0.85], 20));
    const eyePivot = new THREE.Group();
    eyePivot.position.set(ex, ey, ez);
    head.add(eyePivot);
    eyePivot.add(sph(0.011, M.iris, [0, 0, 0.0128], [1, 1, 0.42], 16));
    eyePivot.add(sph(0.0056, M.pupil, [0, 0, 0.0160], [1, 1, 0.35], 14));
    parts.irisGroups.push(eyePivot);

    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.020, 20, 10, 0, Math.PI * 2, 0, 1.38), M.skin);
    lid.position.set(ex, ey, ez);
    lid.rotation.x = 0.18;
    head.add(lid);
    parts.lids.push({ mesh: lid, baseX: 0.18 });

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.030, 4, 8), M.hair);
    brow.scale.z = 0.55;
    brow.position.set(ex + s * 0.002, 0.134, 0.097);
    brow.rotation.z = Math.PI / 2 + s * 0.06;
    head.add(brow);
    parts.brows.push({ mesh: brow, s, baseY: 0.134, baseZ: Math.PI / 2 + s * 0.06 });
  }

  // Beard (braided / full / short)
  if (cfg.beard) {
    const beardBase = sph(0.065, M.hair, [0, -0.035, 0.048], [1.22, 1.15, 0.85], 20);
    jaw.add(beardBase);
    const mst = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.052, 4, 8), M.hair);
    mst.rotation.z = Math.PI / 2;
    mst.position.set(0, 0.052, 0.104);
    head.add(mst);
    if (cfg.beard === 'braided') {
      for (let i = 0; i < 3; i++) {
        jaw.add(sph(0.024 - i * 0.003, M.hair, [0, -0.095 - i * 0.030, 0.066], [1.0, 1.15, 0.85], 12));
      }
      // Bronze beard bead at bottom of braid
      const bead = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 12), M.bronze);
      bead.position.set(0, -0.165, 0.066);
      jaw.add(bead);
    }
  }

  // Hair + optional Gjermundbu helmet
  if (cfg.helmet) {
    head.add(buildGjermundbuHelmet(M));
  } else {
    const capHair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 28, 16, 0, Math.PI * 2, 0, 1.5), M.hair);
    capHair.scale.set(0.95, 1.08, 1.02);
    capHair.position.set(0, 0.101, -0.008);
    capHair.rotation.x = -0.44;
    head.add(capHair);
    if (cfg.female) {
      for (const s of [-1, 1]) {
        const braid = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.24, 8, 12), M.hair);
        braid.position.set(s * 0.082, -0.02, -0.015);
        braid.rotation.z = s * 0.08;
        head.add(braid);
      }
    }
  }

  // Arms & legs
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r';
    const sh = new THREE.Group();
    sh.position.set(s * (cfg.female ? 0.185 : 0.21), 0.26, -0.005);
    chest.add(sh);
    sh.add(sph(0.056, M.top, [0, -0.01, 0]));
    sh.add(cap(0.049, 0.24, M.top));

    const el = new THREE.Group();
    el.position.y = -0.28;
    sh.add(el);
    el.add(sph(0.044, M.top));
    el.add(cap(0.042, 0.20, M.top));

    const wr = new THREE.Group();
    wr.position.y = -0.22;
    el.add(wr);
    wr.add(sph(0.034, M.skin, [0, -0.028, 0.004], [0.85, 1.05, 0.58], 14));
    j[k + 'Sh'] = sh; j[k + 'El'] = el; j[k + 'Wr'] = wr;

    if (!cfg.female) {
      const hip = new THREE.Group();
      hip.position.set(s * 0.095, -0.06, 0);
      pelvis.add(hip);
      hip.add(cap(0.072, 0.34, M.pants));
      const kn = new THREE.Group();
      kn.position.y = -0.44;
      hip.add(kn);
      kn.add(sph(0.06, M.pants));
      kn.add(cap(0.056, 0.36, M.pants));
      const an = new THREE.Group();
      an.position.y = -0.44;
      kn.add(an);
      an.add(sph(0.048, M.shoes, [0, -0.038, 0.048], [0.94, 0.64, 2.25], 16));
      j[k + 'Hip'] = hip; j[k + 'Kn'] = kn; j[k + 'An'] = an;
    }
  }

  shadowAll(root);

  const char = {
    root, j, parts,
    setPose(p = {}) {
      for (const k of ['pelvis', 'spine', 'chest', 'neck', 'head', 'lSh', 'lEl', 'lWr', 'rSh', 'rEl', 'rWr', 'lHip', 'lKn', 'lAn', 'rHip', 'rKn', 'rAn']) {
        if (!j[k]) continue;
        const v = p[k] || [0, 0, 0];
        j[k].rotation.set(v[0], v[1], v[2], 'YXZ');
      }
      j.pelvis.position.y = 0.94 + (p.drop || 0);
    },
    setBlink(v = 0) {
      for (const ld of parts.lids) ld.mesh.rotation.x = ld.baseX + v * 1.35;
    },
    setGaze(yaw = 0, pitch = 0) {
      for (const g of parts.irisGroups) {
        g.rotation.y = THREE.MathUtils.clamp(yaw, -0.5, 0.5);
        g.rotation.x = THREE.MathUtils.clamp(-pitch, -0.35, 0.35);
      }
    },
  };
  char.setPose({});
  return char;
}
