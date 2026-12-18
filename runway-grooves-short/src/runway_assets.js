import * as THREE from 'three';

function shadowAll(o) {
  o.traverse(c => {
    if (c.isMesh && !c.userData.noShadow) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

// Procedural runway color + bump texture (with optional 10,000 grooves + white safety line)
export function makeRunwayTexture({ grooved = false, wet = false, safetyLineAt = 0.82 } = {}) {
  const W = 512, H = 2048;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = W; b.height = H;
  const bctx = b.getContext('2d');

  // Base concrete
  ctx.fillStyle = wet ? '#4a525d' : (grooved ? '#9ea3ab' : '#b7bcc4');
  ctx.fillRect(0, 0, W, H);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, W, H);

  // Subtle concrete grain
  let s = 17;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 4500; i++) {
    const v = 135 + rnd() * 55;
    ctx.fillStyle = `rgba(${v},${v},${v},0.12)`;
    ctx.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 4, 2 + rnd() * 6);
  }

  // Runway edge lines
  ctx.fillStyle = '#f2f4f7';
  ctx.fillRect(26, 0, 12, H);
  ctx.fillRect(W - 38, 0, 12, H);

  // Centerline dashes
  for (let y = 40; y < H - 160; y += 140) {
    ctx.fillRect(W / 2 - 9, y, 18, 78);
  }

  // Threshold piano keys near start (y = H - 130)
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(62 + i * 68, H - 135, 36, 95);
  }

  // Parallel transverse grooves (if grooved)
  if (grooved) {
    for (let y = 0; y < H; y += 8) {
      ctx.fillStyle = 'rgba(28, 32, 38, 0.42)';
      ctx.fillRect(16, y, W - 32, 3);
      bctx.fillStyle = '#1a1a1a';
      bctx.fillRect(16, y, W - 32, 3);
    }
  }

  // Bold white safety line near far end (y = (1 - safetyLineAt) * H)
  const sy = Math.round((1 - safetyLineAt) * H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, sy - 16, W - 20, 32);
  ctx.fillStyle = '#ff3b30';
  for (let x = 16; x < W - 24; x += 48) {
    ctx.fillRect(x, sy - 16, 22, 10);
    ctx.fillRect(x, sy + 6, 22, 10);
  }

  const colorTex = new THREE.CanvasTexture(c);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(b);
  bumpTex.anisotropy = 8;
  return { colorTex, bumpTex };
}

export function makeRunwayStrip({ grooved = false, wet = false, width = 3.2, length = 22 } = {}) {
  const { colorTex, bumpTex } = makeRunwayTexture({ grooved, wet });
  const mat = new THREE.MeshPhysicalMaterial({
    map: colorTex,
    bumpMap: bumpTex,
    bumpScale: grooved ? 0.04 : 0.005,
    roughness: wet ? 0.08 : (grooved ? 0.72 : 0.35),
    metalness: wet ? 0.15 : 0.02,
    clearcoat: wet ? 0.95 : (grooved ? 0.05 : 0.45),
    clearcoatRoughness: wet ? 0.06 : 0.18,
  });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, 0.08, length), mat);
  mesh.position.y = -0.04;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeConcreteSaw() {
  const g = new THREE.Group();
  const orange = new THREE.MeshPhysicalMaterial({ color: 0xf97316, roughness: 0.32, clearcoat: 0.5 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xbac0c8, metalness: 0.85, roughness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.75 });

  // Chassis
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.62), orange);
  body.position.set(0, 0.28, 0);
  const motor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.36), dark);
  motor.position.set(0, 0.52, -0.05);
  g.add(body, motor);

  // Wheels
  for (const sx of [-0.24, 0.24]) {
    for (const sz of [-0.22, 0.22]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), dark);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.11, sz);
      g.add(w);
    }
  }

  // Handlebars
  for (const sx of [-0.17, 0.17]) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.75, 10), dark);
    bar.position.set(sx, 0.68, -0.45);
    bar.rotation.x = -0.68;
    g.add(bar);
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 12), orange);
  grip.rotation.z = Math.PI / 2;
  grip.position.set(0, 0.96, -0.68);
  g.add(grip);

  // Blade guard + spinning diamond blade
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24, 1, false, -0.3, Math.PI * 1.1), orange);
  guard.rotation.z = Math.PI / 2;
  guard.position.set(0, 0.18, 0.38);
  g.add(guard);

  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.012, 36), steel);
  blade.rotation.z = Math.PI / 2;
  blade.position.set(0, 0.16, 0.38);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 16), dark);
  hub.rotation.z = Math.PI / 2;
  blade.add(hub);
  for (let i = 0; i < 6; i++) {
    const notch = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.006, 0.40), dark);
    notch.rotation.x = (i / 6) * Math.PI;
    blade.add(notch);
  }
  g.add(blade);

  // Dust plume particles group
  const dust = new THREE.Group();
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xe8e4dc, transparent: true, opacity: 0.55, depthWrite: false });
  const puffs = [];
  for (let i = 0; i < 10; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), dustMat.clone());
    p.userData.noShadow = true;
    dust.add(p);
    puffs.push(p);
  }
  g.add(dust);

  shadowAll(g);
  return {
    group: g,
    update(t, cutting = true) {
      blade.rotation.x = t * 38;
      puffs.forEach((p, i) => {
        if (!cutting) { p.visible = false; return; }
        p.visible = true;
        const ph = (t * 2.4 + i * 0.1) % 1;
        p.position.set((Math.sin(i * 7.3) * 0.08) * ph, 0.05 + ph * 0.36, 0.28 - ph * 0.52);
        p.scale.setScalar(0.6 + ph * 1.8);
        p.material.opacity = (1 - ph) * 0.52;
      });
    },
  };
}

export function makeJet({ accentColor = 0x2563eb, scale = 1.0 } = {}) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0xf4f7fb, roughness: 0.22, clearcoat: 0.85, metalness: 0.05 });
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xdbe2ec, roughness: 0.30, metalness: 0.25 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: accentColor, roughness: 0.28, clearcoat: 0.6 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x101828, roughness: 0.08, clearcoat: 1.0, metalness: 0.2 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.88 });
  const metalMat = new THREE.MeshPhysicalMaterial({ color: 0x9aa3af, metalness: 0.85, roughness: 0.25 });

  // Fuselage
  const fuse = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 1.85, 12, 28), bodyMat);
  fuse.rotation.x = Math.PI / 2;
  fuse.position.y = 0.52;
  g.add(fuse);

  // Nose cone & cockpit windshield
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.235, 0.52, 24), bodyMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.50, 1.15);
  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.20, 20, 12, 0, Math.PI, 0.4, 0.7), glassMat);
  cockpit.position.set(0, 0.58, 0.96);
  cockpit.rotation.x = -0.3;
  g.add(nose, cockpit);

  // Tail fin & horizontal stabilizers
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.58, 0.48), accentMat);
  tail.position.set(0, 0.88, -0.92);
  tail.rotation.x = -0.38;
  const hStab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.035, 0.26), wingMat);
  hStab.position.set(0, 0.60, -0.96);
  g.add(tail, hStab);

  // Swept wings
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.045, 0.48), wingMat);
    wing.position.set(s * 0.68, 0.44, -0.05);
    wing.rotation.y = -s * 0.28;
    wing.rotation.z = s * 0.04;
    g.add(wing);

    // Underwing turbofan engine + reverse thrust glow ring
    const eng = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.44, 20), accentMat);
    eng.rotation.x = Math.PI / 2;
    eng.position.set(s * 0.55, 0.32, 0.06);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.04, 18), metalMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(s * 0.55, 0.32, 0.27);
    const revGlow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.145, 0.14, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    revGlow.rotation.x = Math.PI / 2;
    revGlow.position.set(s * 0.55, 0.32, 0.08);
    revGlow.userData.noShadow = true;
    g.add(eng, intake, revGlow);
    if (!g.userData.revGlows) g.userData.revGlows = [];
    g.userData.revGlows.push(revGlow);
  }

  // Tricycle landing gear (nose + 2 main)
  const wheels = [];
  const addGear = (x, z, r) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.32, 10), metalMat);
    strut.position.set(x, 0.22, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.075, 20), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, r, z);
    g.add(strut, tire);
    wheels.push(tire);
  };
  addGear(0, 0.85, 0.085);
  addGear(-0.28, -0.05, 0.105);
  addGear(0.28, -0.05, 0.105);

  g.scale.setScalar(scale);
  shadowAll(g);
  return {
    group: g,
    setSpin(angle) { for (const w of wheels) w.rotation.x = angle; },
    setReverseThrust(v = 0) {
      for (const rg of (g.userData.revGlows || [])) {
        rg.material.opacity = v * 0.55;
      }
    },
  };
}

export function makeRivalTruck() {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x1d4ed8, roughness: 0.25, clearcoat: 0.8 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.8 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x172536, roughness: 0.1, clearcoat: 1.0 });

  // Truck body & bed
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.92), paint);
  cab.position.set(0, 0.72, 0.38);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.58), paint);
  hood.position.set(0, 0.48, 1.05);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.38, 1.05), paint);
  bed.position.set(0, 0.48, -0.58);
  const wind = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.32), glass);
  wind.position.set(0, 0.80, 0.85);
  wind.rotation.x = -0.25;
  g.add(cab, hood, bed, wind);

  // Slogan decal painted on truck door/side
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#1d4ed8';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 176);
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SMOOTH CONCRETE,', 256, 82);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillText('SMOOTH LANDINGS.', 256, 134);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const signMat = new THREE.MeshBasicMaterial({ map: tex });
  for (const s of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.34), signMat);
    sign.position.set(s * 0.48, 0.50, -0.55);
    sign.rotation.y = s * Math.PI / 2;
    g.add(sign);
  }

  for (const sx of [-0.46, 0.46]) {
    for (const sz of [-0.72, 0.86]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 20), dark);
      w.rotation.z = Math.PI / 2;
      w.position.set(sx, 0.22, sz);
      g.add(w);
    }
  }
  shadowAll(g);
  return g;
}

export function makePushBroom() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0xc28a53, roughness: 0.72 });
  const bristle = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.9 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.35, 10), wood);
  handle.position.y = 0.68;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.09), wood);
  head.position.y = 0.06;
  const br = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.08), bristle);
  br.position.y = -0.01;
  g.add(handle, head, br);
  shadowAll(g);
  return g;
}

export function makeMacroGrooveBlock({ grooved = true } = {}) {
  const g = new THREE.Group();
  const concMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.78 });
  const dryDarkMat = new THREE.MeshStandardMaterial({ color: 0x3f4652, roughness: 0.85 });

  if (!grooved) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 2.0), concMat);
    slab.position.y = -0.21;
    slab.receiveShadow = true;
    g.add(slab);
    return { group: g };
  }

  // Build parallel concrete ribs with beveled top edges & 3 cm gap spacing!
  const ribMat = concMat;
  for (let i = -5; i <= 5; i++) {
    const z = i * 0.24;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 0.16), i === 0 ? dryDarkMat : ribMat);
    rib.position.set(0, -0.21, z);
    rib.receiveShadow = true;
    // Chamfered upper bevel strips
    for (const bs of [-1, 1]) {
      const bev = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 2.8, 8), i === 0 ? dryDarkMat : ribMat);
      bev.rotation.z = Math.PI / 2;
      bev.position.set(0, -0.012, z + bs * 0.072);
      g.add(bev);
    }
    g.add(rib);
  }
  // Sub-base floor inside grooves
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.16, 2.8), new THREE.MeshStandardMaterial({ color: 0x5c636e, roughness: 0.9 }));
  base.position.y = -0.34;
  g.add(base);

  return { group: g };
}

export function makeMacroTire() {
  const g = new THREE.Group();
  const rubber = new THREE.MeshStandardMaterial({ color: 0x1b1e24, roughness: 0.82 });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });

  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.46, 36), rubber);
  tire.rotation.z = Math.PI / 2;
  // Treads
  for (let i = -1; i <= 1; i++) {
    const tread = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.014, 8, 36), new THREE.MeshStandardMaterial({ color: 0x0d0f12, roughness: 0.95 }));
    tread.rotation.y = Math.PI / 2;
    tread.position.x = i * 0.12;
    g.add(tread);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 24), rimMat);
  hub.rotation.z = Math.PI / 2;
  g.add(tire, hub);
  shadowAll(g);
  return g;
}

export function makeCockpitCoffee() {
  const g = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x1e242e, roughness: 0.65 });
  const consoleMat = new THREE.MeshStandardMaterial({ color: 0x2b3340, roughness: 0.55 });
  const mugMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, clearcoat: 0.9 });
  const coffeeMat = new THREE.MeshPhysicalMaterial({ color: 0x3b1f0e, roughness: 0.08, clearcoat: 1.0 });

  // Center cockpit console & throttle levers
  const console = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 1.3), consoleMat);
  console.position.set(0, -0.21, 0);
  const glare = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.35, 0.55), dashMat);
  glare.position.set(0, 0.18, -0.58);
  g.add(console, glare);

  // Glowing cockpit MFD screen on glare shield
  const mfd = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.24),
    new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
  );
  mfd.position.set(-0.42, 0.16, -0.29);
  g.add(mfd);

  // Throttle levers on right
  for (const lx of [0.36, 0.46]) {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 10), dashMat);
    shaft.position.set(lx, 0.10, -0.15);
    shaft.rotation.x = -0.25;
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 12), new THREE.MeshStandardMaterial({ color: 0x111317 }));
    knob.rotation.z = Math.PI / 2;
    knob.position.set(lx, 0.20, -0.18);
    g.add(shaft, knob);
  }

  // Hero open-top Coffee Mug sitting cleanly on console!
  const mug = new THREE.Group();
  const mugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.102, 0.22, 28, 1, true), mugMat);
  mugBody.material.side = THREE.DoubleSide;
  mugBody.position.y = 0.11;
  const mugBot = new THREE.Mesh(new THREE.CircleGeometry(0.102, 24), mugMat);
  mugBot.rotation.x = -Math.PI / 2;
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.113, 0.008, 10, 28), mugMat);
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 0.22;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 10, 20, Math.PI), mugMat);
  handle.position.set(0.11, 0.115, 0);
  handle.rotation.z = -Math.PI / 2;
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.014, 24), coffeeMat);
  liq.position.y = 0.195;
  mug.add(mugBody, mugBot, mugRim, handle, liq);
  mug.position.set(-0.04, 0, 0.08);
  g.add(mug);

  // Ultra-subtle steam wisps
  const steamGroup = new THREE.Group();
  const wisps = [];
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, depthWrite: false })
    );
    w.userData.noShadow = true;
    steamGroup.add(w);
    wisps.push(w);
  }
  mug.add(steamGroup);

  shadowAll(g);
  return {
    group: g,
    update(t) {
      liq.rotation.z = Math.sin(t * 9) * 0.003;
      liq.rotation.x = Math.cos(t * 7) * 0.003;
      wisps.forEach((w, i) => {
        const ph = (t * 0.55 + i * 0.25) % 1;
        w.position.set(Math.sin(t * 2 + i) * 0.02, 0.23 + ph * 0.16, Math.cos(t * 1.8 + i) * 0.015);
        w.scale.setScalar(0.6 + ph * 1.0);
        w.material.opacity = Math.sin(ph * Math.PI) * 0.09;
      });
    },
  };
}

export function makeRainSystem(count = 220) {
  const pos = new Float32Array(count * 6);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453 % 1) * 7.5;
    const y = Math.abs(Math.sin(i * 78.233) * 43758.5453 % 1) * 7.0;
    const z = (Math.sin(i * 45.164) * 43758.5453 % 1) * 8.0 - 1.0;
    seeds.push({ x, y, z, spd: 8.5 + (i % 5) * 1.1 });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0xcbe8ff, transparent: true, opacity: 0.58 });
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;

  return {
    lines,
    update(t) {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < count; i++) {
        const s = seeds[i];
        const yTop = 6.5 - ((s.y + t * s.spd) % 7.0);
        arr[i * 6] = s.x;
        arr[i * 6 + 1] = yTop;
        arr[i * 6 + 2] = s.z;
        arr[i * 6 + 3] = s.x - 0.06;
        arr[i * 6 + 4] = yTop - 0.34;
        arr[i * 6 + 5] = s.z;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
