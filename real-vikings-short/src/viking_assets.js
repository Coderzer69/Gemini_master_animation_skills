import * as THREE from 'three';
import { woodTexture } from './textures.js';

function shadowAll(o) {
  o.traverse(c => {
    if (c.isMesh && !c.userData.noShadow) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function makeSailTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  // Red-and-cream striped woven wool square sail
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#8c2320' : '#dfd6c2';
    ctx.fillRect(i * 64, 0, 64, 512);
  }
  // Subtle woven wool cross-hatch
  ctx.fillStyle = 'rgba(20,16,12,0.08)';
  for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 2);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeRunestoneTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5c6166';
  ctx.fillRect(0, 0, 256, 512);
  ctx.strokeStyle = '#9a3b2e';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(38, 44, 180, 420, 80);
  ctx.stroke();
  ctx.strokeStyle = '#2d3034';
  ctx.lineWidth = 4;
  // Geometric Elder/Younger Futhark-inspired rune strokes
  for (let i = 0; i < 9; i++) {
    const y = 85 + i * 38;
    ctx.beginPath();
    ctx.moveTo(118, y); ctx.lineTo(118, y + 26);
    ctx.moveTo(118, y + 6); ctx.lineTo(136, y + (i % 2 ? 18 : 2));
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeLongship({ oars = true, sail = true, scale = 1.0, burning = false } = {}) {
  const g = new THREE.Group();
  const oak = new THREE.MeshStandardMaterial({ map: woodTexture(19), color: 0x4c3525, roughness: 0.78 });
  const darkOak = new THREE.MeshStandardMaterial({ map: woodTexture(31), color: 0x332217, roughness: 0.82 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x484d54, metalness: 0.8, roughness: 0.45 });

  // Clinker-built overlapping hull strakes
  for (let strake = 0; strake < 5; strake++) {
    const y = 0.06 + strake * 0.13;
    const w = 0.55 + strake * 0.18;
    const len = 3.8 + strake * 0.34;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(w, 0.15, len), strake % 2 ? oak : darkOak);
    hull.position.y = y;
    g.add(hull);
  }

  // Tapered bow & stern prows sweeping upward
  for (const s of [-1, 1]) {
    const prow = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.72), darkOak);
    prow.position.set(0, 0.58, s * 2.55);
    prow.rotation.x = s * 0.48;
    const tip = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 18, Math.PI * 1.4), darkOak);
    tip.position.set(0, 1.18, s * 2.86);
    tip.rotation.y = Math.PI / 2;
    g.add(prow, tip);
  }

  // Round painted wooden shields along the gunwales
  const shCols = [0x8c2320, 0xc99a32, 0x243b55, 0xd8d0be];
  for (let i = 0; i < 6; i++) {
    for (const s of [-1, 1]) {
      const sh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.19, 0.03, 18),
        new THREE.MeshStandardMaterial({ color: shCols[(i + (s > 0 ? 1 : 0)) % shCols.length], roughness: 0.78 })
      );
      sh.rotation.z = Math.PI / 2;
      sh.position.set(s * 0.69, 0.62, -1.35 + i * 0.54);
      const boss = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), iron);
      boss.position.set(s * 0.71, 0.62, -1.35 + i * 0.54);
      g.add(sh, boss);
    }
  }

  // Mast + billowing red-and-cream striped woven wool square sail
  let sailMesh = null;
  if (sail) {
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 3.2, 12), darkOak);
    mast.position.set(0, 1.85, 0.05);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 2.35, 10), darkOak);
    yard.rotation.z = Math.PI / 2;
    yard.position.set(0, 2.95, 0.05);
    const sGeo = new THREE.PlaneGeometry(2.2, 1.75, 12, 8);
    // Curve sail slightly forward to look taut in the wind
    const pos = sGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const curve = Math.cos((y / 1.75) * Math.PI) * 0.34;
      pos.setZ(i, curve);
    }
    sGeo.computeVertexNormals();
    sailMesh = new THREE.Mesh(
      sGeo,
      new THREE.MeshStandardMaterial({ map: makeSailTexture(), roughness: 0.9, side: THREE.DoubleSide })
    );
    sailMesh.position.set(0, 2.08, 0.12);
    g.add(mast, yard, sailMesh);
  }

  // Animated wooden oars
  const oarGroups = [];
  if (oars) {
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) {
        const og = new THREE.Group();
        og.position.set(s * 0.62, 0.52, -1.25 + i * 0.50);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 1.85, 8), oak);
        shaft.rotation.z = s * Math.PI / 2;
        shaft.position.x = s * 0.88;
        const paddle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.14), oak);
        paddle.position.x = s * 1.72;
        og.add(shaft, paddle);
        g.add(og);
        oarGroups.push({ g: og, side: s, idx: i });
      }
    }
  }

  // Optional ceremonial burial flames & tall white smoke ribbons (Shot 07)
  const flames = [], smokes = [];
  if (burning) {
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(
        new THREE.ConeGeometry(0.18 + (i % 3) * 0.06, 0.72 + (i % 3) * 0.25, 10),
        new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7b00 : 0xffb703, transparent: true, opacity: 0.88 })
      );
      f.userData.noShadow = true;
      f.position.set((i % 3 - 1) * 0.22, 0.95, -1.0 + i * 0.28);
      g.add(f);
      flames.push(f);
    }
    for (let i = 0; i < 12; i++) {
      const sm = new THREE.Mesh(
        new THREE.SphereGeometry(0.32, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xd9e1e8, transparent: true, opacity: 0.32, depthWrite: false })
      );
      sm.userData.noShadow = true;
      g.add(sm);
      smokes.push(sm);
    }
    const fireLight = new THREE.PointLight(0xff8c1a, 6.5, 16);
    fireLight.position.set(0, 1.5, 0);
    g.add(fireLight);
  }

  g.scale.setScalar(scale);
  shadowAll(g);
  return {
    group: g,
    update(t) {
      // Rhythmic rowing stroke
      const stroke = Math.sin(t * 2.6);
      const dip = Math.cos(t * 2.6);
      for (const o of oarGroups) {
        o.g.rotation.y = o.side * stroke * 0.36;
        o.g.rotation.z = o.side * (-0.32 + dip * 0.18);
      }
      if (sailMesh) {
        sailMesh.scale.z = 1 + 0.06 * Math.sin(t * 4.2);
      }
      flames.forEach((f, i) => {
        f.scale.y = 0.82 + 0.38 * Math.abs(Math.sin(t * 9.5 + i * 1.3));
        f.scale.x = 0.9 + 0.18 * Math.sin(t * 7 + i);
      });
      smokes.forEach((sm, i) => {
        const ph = (t * 0.22 + i / smokes.length) % 1;
        sm.position.set(Math.sin(t * 0.8 + i) * 0.45 * ph, 1.2 + ph * 5.2, (i % 3 - 1) * 0.4 + ph * 0.9);
        sm.scale.setScalar(0.5 + ph * 2.1);
        sm.material.opacity = Math.sin(ph * Math.PI) * 0.14;
      });
    },
  };
}

export function makeFjordEnvironment(scene, { dusk = false, sunrise = false } = {}) {
  // Cold dark reflective Nordic fjord water
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: dusk ? 0x101c28 : 0x162838,
    roughness: 0.14,
    metalness: 0.22,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.receiveShadow = true;
  scene.add(water);

  // Towering slate-grey jagged fjord peaks with snow-dusted caps
  const rockMat = new THREE.MeshStandardMaterial({ color: dusk ? 0x1e252e : 0x2c3640, roughness: 0.92 });
  const snowMat = new THREE.MeshStandardMaterial({ color: sunrise ? 0xf5e8d8 : 0xdde6ee, roughness: 0.82 });

  const peaks = [
    [-14, 0, -24, 9, 14],
    [-4, 0, -32, 12, 19],
    [10, 0, -26, 10, 16],
    [20, 0, -20, 9, 13],
    [-22, 0, -14, 8, 11],
    [16, 0, -10, 7, 10],
  ];
  for (const [x, y, z, r, h] of peaks) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
    m.position.set(x, h * 0.46, z);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.46, h * 0.42, 7), snowMat);
    cap.position.set(x, h * 0.78, z);
    scene.add(m, cap);
  }
  return { water };
}

export function makeForgeSet(scene) {
  const darkWood = new THREE.MeshStandardMaterial({ map: woodTexture(41), color: 0x251b14, roughness: 0.92 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.95 });
  const iron = new THREE.MeshPhysicalMaterial({ color: 0x3b3f47, metalness: 0.85, roughness: 0.45 });
  const brass = new THREE.MeshPhysicalMaterial({ color: 0xc8963e, metalness: 0.85, roughness: 0.28 });

  // Dark smithy floor & walls
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), stone);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const wall = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 0.2), darkWood);
  wall.position.set(0, 2.5, -2.4);
  scene.add(wall);

  // Glowing forge coal hearth on left
  const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.95, 1.1), stone);
  hearth.position.set(-1.35, 0.475, -1.2);
  const coals = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 10),
    new THREE.MeshBasicMaterial({ color: 0xff5a00 })
  );
  coals.scale.set(1.2, 0.35, 1.0);
  coals.position.set(-1.35, 0.98, -1.2);
  const forgeLight = new THREE.PointLight(0xff6b00, 4.2, 8);
  forgeLight.position.set(-0.9, 1.35, -0.7);
  scene.add(hearth, coals, forgeLight);

  // Heavy oak stump + weathered iron anvil center
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.72, 16), darkWood);
  stump.position.set(0, 0.36, 0);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.22, 0.24), iron);
  anvil.position.set(0, 0.82, 0);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.32, 12), iron);
  horn.rotation.z = Math.PI / 2;
  horn.position.set(-0.42, 0.84, 0);

  // Glowing white-hot iron ship rivet on anvil
  const rivet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.14, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
  );
  rivet.rotation.z = Math.PI / 2;
  rivet.position.set(0, 0.945, 0);
  const rivetGlow = new THREE.PointLight(0xffa200, 2.8, 4);
  rivetGlow.position.set(0, 1.05, 0.15);
  scene.add(stump, anvil, horn, rivet, rivetGlow);

  // Wooden bench with ploughshare & brass balance scales in background
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.52), darkWood);
  bench.position.set(1.05, 0.78, -0.95);
  const scaleStand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.34, 8), brass);
  scaleStand.position.set(0.85, 0.98, -0.95);
  const scaleBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.014, 0.014), brass);
  scaleBeam.position.set(0.85, 1.14, -0.95);
  scene.add(bench, scaleStand, scaleBeam);

  // Slow-motion orange spark shower
  const sparks = [];
  const spMat = new THREE.MeshBasicMaterial({ color: 0xffae2b });
  for (let i = 0; i < 36; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.07), spMat);
    s.userData.noShadow = true;
    const ang = (i / 36) * Math.PI * 2 + (i % 3) * 0.2;
    const spd = 0.8 + (i % 5) * 0.35;
    sparks.push({ m: s, vx: Math.cos(ang) * spd, vy: 0.7 + (i % 4) * 0.38, vz: Math.sin(ang) * spd, ph: (i % 7) * 0.14 });
    scene.add(s);
  }

  return {
    forgeLight,
    updateSparks(t, strikePhase) {
      forgeLight.intensity = 4.0 + Math.sin(t * 14) * 0.8;
      for (const sp of sparks) {
        const dt = (strikePhase + sp.ph) % 1.0;
        sp.m.position.set(sp.vx * dt, 0.95 + sp.vy * dt - 1.6 * dt * dt, sp.vz * dt);
        sp.m.scale.setScalar(Math.max(0.01, 1 - dt));
      }
    },
  };
}

export function makeLonghouseSet(scene) {
  const timber = new THREE.MeshStandardMaterial({ map: woodTexture(27), color: 0x453122, roughness: 0.86 });
  const earth = new THREE.MeshStandardMaterial({ color: 0x332a22, roughness: 0.96 });
  const stone = new THREE.MeshStandardMaterial({ color: 0x4b4e52, roughness: 0.94 });
  const wool = new THREE.MeshStandardMaterial({ color: 0xd8cdb8, roughness: 0.92, side: THREE.DoubleSide });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), earth);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(12, 4.5, 0.2), timber);
  backWall.position.set(0, 2.25, -3.2);
  scene.add(backWall);

  // Heavy oak roof pillars
  for (const x of [-1.8, 1.8]) {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.2, 12), timber);
    pil.position.set(x, 2.1, -1.8);
    scene.add(pil);
  }

  // Central stone hearth with warm amber firelight
  const pit = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.14, 10, 24), stone);
  pit.rotation.x = Math.PI / 2;
  pit.position.set(-0.35, 0.08, -1.35);
  const fire = new THREE.Mesh(
    new THREE.ConeGeometry(0.32, 0.65, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8c1a })
  );
  fire.position.set(-0.35, 0.36, -1.35);
  const hearthLight = new THREE.PointLight(0xff9b30, 8.5, 12);
  hearthLight.position.set(-0.35, 1.15, -1.2);
  scene.add(pit, fire, hearthLight);

  // Authentic upright warp-weighted loom on right side
  const loom = new THREE.Group();
  for (const lx of [-0.52, 0.52]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.042, 2.05, 10), timber);
    post.position.set(lx, 1.02, 0);
    loom.add(post);
  }
  const topBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.25, 10), timber);
  topBeam.rotation.z = Math.PI / 2;
  topBeam.position.set(0, 1.92, 0);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.15), wool);
  cloth.position.set(0, 1.32, 0.01);
  loom.add(topBeam, cloth);
  // Hanging stone loom weights along bottom
  for (let i = 0; i < 6; i++) {
    const wt = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), stone);
    wt.position.set(-0.38 + i * 0.15, 0.58, 0.02);
    loom.add(wt);
  }
  loom.position.set(1.15, 0, -0.75);
  loom.rotation.y = -0.55;
  scene.add(loom);

  return {
    update(t) {
      fire.scale.y = 0.85 + 0.25 * Math.sin(t * 11);
      hearthLight.intensity = 8.0 + Math.sin(t * 9.5) * 1.2;
    },
  };
}

export function makeTradingWharfSet(scene) {
  const wetWood = new THREE.MeshStandardMaterial({ map: woodTexture(35), color: 0x423225, roughness: 0.72 });
  const bronze = new THREE.MeshPhysicalMaterial({ color: 0xc48e3a, metalness: 0.85, roughness: 0.28 });
  const silver = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.16 });
  const amber = new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, roughness: 0.12, clearcoat: 1.0, emissive: 0x7c2d12, emissiveIntensity: 0.25 });
  const fur = new THREE.MeshStandardMaterial({ color: 0x7c4a2b, roughness: 0.98 });

  // Damp wharf table
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.4), wetWood);
  table.position.set(0, 0.72, 0);
  table.receiveShadow = true;
  scene.add(table);

  // Hanging bronze balance scale
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(0, 1.15, 0);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.50, 12), bronze);
  stand.position.set(0, -0.18, -0.08);
  const beam = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.64, 10), bronze);
  bar.rotation.z = Math.PI / 2;
  beam.add(bar);

  for (const s of [-1, 1]) {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.025, 20), bronze);
    pan.position.set(s * 0.30, -0.24, 0);
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.24, 6), bronze);
    chain.position.set(s * 0.30, -0.12, 0);
    beam.add(pan, chain);
  }
  scaleGroup.add(stand, beam);
  scene.add(scaleGroup);

  // Dropping Arabic silver dirham coins & chopped hacksilver on left pan
  const coins = [];
  for (let i = 0; i < 6; i++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.006, 16), silver);
    scene.add(coin);
    coins.push(coin);
  }

  // Fox furs & golden Baltic amber beads on table
  const pelt = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12), fur);
  pelt.scale.set(1.4, 0.22, 0.9);
  pelt.position.set(-0.62, 0.82, 0.18);
  scene.add(pelt);
  for (let i = 0; i < 7; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 10), amber);
    bead.position.set(0.45 + Math.cos(i * 0.9) * 0.12, 0.805, 0.18 + Math.sin(i * 0.9) * 0.09);
    scene.add(bead);
  }

  return {
    update(t, dropProgress) {
      // Scale tips smoothly as silver coins drop onto left pan!
      const tip = Math.sin(Math.min(1, dropProgress) * Math.PI * 0.5) * 0.22 + Math.sin(t * 5) * 0.03;
      beam.rotation.z = tip;
      coins.forEach((c, i) => {
        const p = Math.min(1, Math.max(0, (dropProgress * 1.4) - i * 0.14));
        const y = THREE.MathUtils.lerp(1.45, 0.92 + i * 0.007 - tip * 0.28, p * p);
        c.position.set(-0.30 + Math.sin(i * 2.1) * 0.03, y, Math.cos(i * 1.7) * 0.03);
      });
    },
  };
}

export function makeRunestone() {
  const g = new THREE.Group();
  const stone = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 1.85, 0.24),
    new THREE.MeshStandardMaterial({ map: makeRunestoneTexture(), roughness: 0.92 })
  );
  stone.position.y = 0.92;
  g.add(stone);
  shadowAll(g);
  return g;
}

export function makeTurfLonghouse(scale = 1.0) {
  const g = new THREE.Group();
  const timber = new THREE.MeshStandardMaterial({ color: 0x3b2c20, roughness: 0.9 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x3b4d38, roughness: 0.95 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xdce4ec, roughness: 0.85 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.65, 2.8), timber);
  body.position.y = 0.325;
  const rMesh = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.72, 4), roof);
  rMesh.rotation.y = Math.PI / 4;
  rMesh.scale.set(1.0, 1.0, 1.9);
  rMesh.position.y = 0.98;
  const snowCap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.42, 4), snow);
  snowCap.rotation.y = Math.PI / 4;
  snowCap.scale.set(1.0, 1.0, 1.85);
  snowCap.position.y = 1.16;

  // Warm amber doorway glow
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.42), new THREE.MeshBasicMaterial({ color: 0xf5a623 }));
  door.position.set(0, 0.22, 1.41);
  g.add(body, rMesh, snowCap, door);
  g.scale.setScalar(scale);
  shadowAll(g);
  return g;
}
