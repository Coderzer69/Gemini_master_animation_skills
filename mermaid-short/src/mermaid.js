import * as THREE from 'three';
import { materials } from './materials.js';
import { torsoShell } from './human.js';

function mat(opts) { return new THREE.MeshPhysicalMaterial(opts); }

export function makeMermaid(opts = {}) {
  const { apex = false } = opts;
  const M = materials();
  const root = new THREE.Group();

  // Custom mermaid materials
  const skinMat = mat({
    color: apex ? 0x3b5868 : 0xe2a889,
    roughness: apex ? 0.35 : 0.48,
    metalness: apex ? 0.18 : 0.0,
    clearcoat: apex ? 0.65 : 0.18,
    clearcoatRoughness: 0.25,
    transparent: false,
    opacity: 1.0,
  });
  const scaleMat = mat({
    color: apex ? 0x162c3b : 0x129a94,
    roughness: apex ? 0.26 : 0.30,
    metalness: apex ? 0.55 : 0.35,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
    emissive: apex ? 0x05283a : 0x04282b,
    emissiveIntensity: apex ? 0.6 : 0.25,
  });
  const finMat = mat({
    color: apex ? 0x00d4ff : 0x26e0c8,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: apex ? 0.72 : 0.68,
    emissive: apex ? 0x0088bb : 0x064c52,
    emissiveIntensity: apex ? 0.5 : 0.2,
    side: THREE.DoubleSide,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: apex ? 0x0b1721 : 0x8e2a24,
    roughness: 0.65,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: apex ? 0x1a3446 : 0x197b84,
    roughness: 0.45,
    metalness: apex ? 0.4 : 0.1,
  });

  // Hip pivot (center of mermaid at y = 0.0)
  const hips = new THREE.Group();
  root.add(hips);

  // ---------- TORSO ----------
  const torso = new THREE.Group();
  hips.add(torso);

  const torsoScaleX = apex ? 1.38 : 1.0;
  const torsoScaleZ = apex ? 1.35 : 1.0;
  const torsoGeo = torsoShell(-0.14, 0.57, apex ? 0.035 : 0.0, { segs: 48, rows: 30 });
  const torsoMesh = new THREE.Mesh(torsoGeo, skinMat);
  torsoMesh.scale.set(torsoScaleX, 1, torsoScaleZ);
  torsoMesh.castShadow = torsoMesh.receiveShadow = true;
  torso.add(torsoMesh);

  // Swim top / chest armor
  const chestBand = new THREE.Mesh(torsoShell(0.24, 0.43, apex ? 0.044 : 0.008, { segs: 40, rows: 14 }), topMat);
  chestBand.scale.set(torsoScaleX, 1, torsoScaleZ);
  torso.add(chestBand);

  // Apex dorsal armor plates
  if (apex) {
    const plateMat = mat({ color: 0x0e202c, metalness: 0.65, roughness: 0.28, clearcoat: 0.6 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff });
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14 - i * 0.012, 5), plateMat);
      sp.position.set(0, 0.48 - i * 0.12, -0.19);
      sp.rotation.x = -1.25;
      torso.add(sp);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.012), glowMat);
      gl.position.set(0, 0.48 - i * 0.12, -0.22);
      torso.add(gl);
    }
  }

  // ---------- INTERNAL X-RAY LUNGS ----------
  const lungsGroup = new THREE.Group();
  lungsGroup.position.set(0, 0.34, 0.01);
  lungsGroup.visible = false;
  const lungMat = mat({
    color: 0x00d9ff, emissive: 0x00aaff, emissiveIntensity: 1.6,
    transparent: true, opacity: 0.85, roughness: 0.25,
  });
  const leftLung = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 10, 20), lungMat);
  leftLung.position.set(-0.072, 0, 0); leftLung.rotation.z = 0.12;
  const rightLung = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 10, 20), lungMat);
  rightLung.position.set(0.072, 0, 0); rightLung.rotation.z = -0.12;
  const trachea = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.15, 12), lungMat);
  trachea.position.set(0, 0.13, 0);
  lungsGroup.add(leftLung, rightLung, trachea);
  torso.add(lungsGroup);

  // ---------- INTERNAL X-RAY SPINE ----------
  const spineGroup = new THREE.Group();
  spineGroup.visible = false;
  const vertebrae = [];
  const vertBaseMat = mat({ color: 0xeaf6ff, emissive: 0x66ccff, emissiveIntensity: 0.9, roughness: 0.3 });
  const vertHotMat = mat({ color: 0xff3b30, emissive: 0xff2211, emissiveIntensity: 2.2, roughness: 0.25 });
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const y = 0.50 - i * 0.078;
    g.position.set(0, y, -0.02);
    const v = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.030, 0.052, 12), i >= 6 ? vertHotMat.clone() : vertBaseMat.clone());
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.032, 0.05), v.material);
    fin.position.z = -0.032;
    g.add(v, fin);
    spineGroup.add(g);
    vertebrae.push({ group: g, mesh: v, baseY: y });
  }
  torso.add(spineGroup);

  // ---------- WHALE BLUBBER + COLLAPSIBLE CYAN RIBS ----------
  const blubberGroup = new THREE.Group();
  blubberGroup.visible = false;
  const blubberMat = mat({
    color: 0x6fe8ff, emissive: 0x0077aa, emissiveIntensity: 0.35,
    transparent: true, opacity: 0.34, roughness: 0.18, clearcoat: 1.0,
    depthWrite: false,
  });
  const blubberShell = new THREE.Mesh(torsoShell(-0.14, 0.55, 0.048, { segs: 44, rows: 24 }), blubberMat);
  blubberGroup.add(blubberShell);

  const ribMat = new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: false });
  const ribs = [];
  for (let i = 0; i < 6; i++) {
    const ry = 0.14 + i * 0.062;
    const rad = 0.185 + (i === 3 || i === 4 ? 0.018 : 0);
    const rib = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.0085, 8, 42, Math.PI * 1.65), ribMat);
    rib.rotation.x = Math.PI / 2;
    rib.rotation.z = -Math.PI * 0.32;
    rib.scale.set(1.15, 0.72, 1.0);
    rib.position.y = ry;
    blubberGroup.add(rib);
    ribs.push(rib);
  }
  torso.add(blubberGroup);

  // ---------- DOLPHIN VERTEBRAE + STEEL-CABLE TENDONS ----------
  const dolphinRig = new THREE.Group();
  dolphinRig.visible = false;
  const cableMat = mat({ color: 0xd8ecff, metalness: 0.92, roughness: 0.2, emissive: 0x0088cc, emissiveIntensity: 0.5 });
  for (let side of [-1, 1]) {
    for (let zOff of [-0.04, 0.04]) {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.68, 10), cableMat);
      cable.position.set(side * 0.09, -0.14, zOff);
      dolphinRig.add(cable);
    }
  }
  for (let i = 0; i < 6; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115 - i * 0.008, 0.016, 10, 24), cableMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12 - i * 0.09;
    dolphinRig.add(ring);
  }
  torso.add(dolphinRig);

  // ---------- HEAD & FACE ----------
  const neck = new THREE.Group();
  neck.position.set(0, 0.56, 0.0);
  torso.add(neck);

  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 18), skinMat);
  neckMesh.position.y = 0.04;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.12, 0.0);
  neck.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(apex ? 0.132 : 0.118, 36, 28), skinMat);
  skull.scale.set(0.92, 1.12, 1.02);
  skull.position.set(0, 0.08, 0);
  skull.castShadow = true;
  head.add(skull);

  // Eyes
  const eyeWhiteMat = new THREE.MeshPhysicalMaterial({ color: apex ? 0x051520 : 0xf6f8fa, roughness: 0.12, clearcoat: 1.0 });
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: apex ? 0x00f0ff : 0x1d8a99,
    emissive: apex ? 0x00c8ff : 0x000000,
    emissiveIntensity: apex ? 1.8 : 0.0,
    roughness: 0.15, clearcoat: 1.0,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x04070a });
  const sharkLidMat = mat({
    color: 0x80f4ff, emissive: 0x00d9ff, emissiveIntensity: 0.8,
    transparent: true, opacity: 0.52, roughness: 0.08, clearcoat: 1.0,
  });

  const sharkLids = [];
  const eyeZ = apex ? 0.116 : 0.098;
  for (const side of [-1, 1]) {
    const eg = new THREE.Group();
    eg.position.set(side * (apex ? 0.048 : 0.042), 0.095, eyeZ);
    const eb = new THREE.Mesh(new THREE.SphereGeometry(apex ? 0.025 : 0.022, 18, 14), eyeWhiteMat);
    const ir = new THREE.Mesh(new THREE.SphereGeometry(apex ? 0.016 : 0.013, 16, 12), irisMat);
    ir.position.z = 0.015; ir.scale.set(1, 1, 0.5);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(apex ? 0.006 : 0.007, 12, 10), pupilMat);
    pu.position.z = 0.021; pu.scale.set(apex ? 0.42 : 1, 1.15, 0.4);
    eg.add(eb, ir, pu);

    // Clear horizontal nictitating shark eyelid
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.0265, 16, 12, -Math.PI * 0.35, Math.PI * 0.7, 0.3, Math.PI - 0.6), sharkLidMat);
    lid.rotation.y = side * 1.15;
    lid.visible = false;
    eg.add(lid);
    sharkLids.push({ mesh: lid, side });

    // Eyebrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.010, 0.014), hairMat);
    brow.position.set(side * (apex ? 0.048 : 0.042), 0.130, eyeZ + 0.012);
    brow.rotation.z = apex ? side * -0.32 : side * 0.08;
    head.add(eg, brow);
  }

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.036, 10), skinMat);
  nose.position.set(0, 0.068, eyeZ + 0.022);
  nose.rotation.x = 1.25;
  head.add(nose);

  // Mouth + Jaw (flat teeth or razor-sharp conical shark teeth!)
  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.022, apex ? 0.108 : 0.095);
  head.add(mouthGroup);

  const mouthCav = new THREE.Mesh(new THREE.SphereGeometry(apex ? 0.044 : 0.028, 16, 12), M.mouth);
  mouthCav.scale.set(1.35, apex ? 0.95 : 0.55, 0.65);
  mouthGroup.add(mouthCav);

  const toothMat = mat({ color: 0xf4f8ff, roughness: 0.18, metalness: 0.12, clearcoat: 0.9 });
  if (apex) {
    // 14 razor-sharp conical shark teeth (upper + lower rows!)
    for (let row of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        const ang = i * 0.24;
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.0075, 0.028, 6), toothMat);
        cone.position.set(Math.sin(ang) * 0.046, row * 0.017, Math.cos(ang) * 0.026 - 0.004);
        cone.rotation.x = row > 0 ? Math.PI : 0;
        cone.rotation.z = -ang * 0.25;
        mouthGroup.add(cone);
      }
    }
  } else {
    const flatTeeth = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.011, 0.012), toothMat);
    flatTeeth.position.set(0, 0.005, 0.014);
    mouthGroup.add(flatTeeth);
  }

  // Forehead sonar rings
  const sonarGroup = new THREE.Group();
  sonarGroup.position.set(0, 0.135, 0.125);
  sonarGroup.visible = false;
  const sonarRings = [];
  for (let i = 0; i < 4; i++) {
    const rm = new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.006, 8, 36), rm);
    sonarGroup.add(ring);
    sonarRings.push(ring);
  }
  head.add(sonarGroup);

  // Flowing underwater hair (or sleek apex fin crest)
  const hairGroup = new THREE.Group();
  if (!apex) {
    const capHair = new THREE.Mesh(new THREE.SphereGeometry(0.124, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.43), hairMat);
    capHair.scale.set(0.96, 1.12, 1.04);
    capHair.position.set(0, 0.094, -0.024);
    hairGroup.add(capHair);
    for (let i = -3; i <= 3; i++) {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.28 + Math.abs(i) * 0.02, 6, 10), hairMat);
      strand.position.set(i * 0.032, -0.04, -0.102 - Math.abs(i) * 0.005);
      strand.rotation.x = 0.22;
      hairGroup.add(strand);
    }
  } else {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.22, 5), finMat);
    crest.position.set(0, 0.20, -0.04);
    crest.rotation.x = -0.8;
    hairGroup.add(crest);
  }
  head.add(hairGroup);

  // ---------- ARMS (+ WEBBED CLAWS IN APEX MODE) ----------
  const arms = {};
  for (const side of [-1, 1]) {
    const key = side < 0 ? 'l' : 'r';
    const sh = new THREE.Group();
    sh.position.set(side * (apex ? 0.27 : 0.21), 0.46, 0);
    torso.add(sh);

    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(apex ? 0.058 : 0.042, 0.24, 8, 16), skinMat);
    upper.position.y = -0.14; upper.castShadow = true;
    sh.add(upper);

    const el = new THREE.Group();
    el.position.y = -0.28;
    sh.add(el);

    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(apex ? 0.05 : 0.036, 0.22, 8, 16), skinMat);
    lower.position.y = -0.13; lower.castShadow = true;
    el.add(lower);

    const hand = new THREE.Group();
    hand.position.y = -0.27;
    el.add(hand);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(apex ? 0.048 : 0.036, 14, 12), skinMat);
    palm.scale.set(1.1, 1.2, 0.6);
    hand.add(palm);

    if (apex) {
      // Webbed fin + 4 metallic razor claws
      const web = new THREE.Mesh(new THREE.CircleGeometry(0.075, 6, Math.PI, Math.PI), finMat);
      web.position.set(0, -0.03, 0);
      hand.add(web);
      const clawMat = mat({ color: 0xe6f4ff, metalness: 0.85, roughness: 0.15 });
      for (let f = -1.5; f <= 1.5; f += 1) {
        const cl = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.068, 6), clawMat);
        cl.position.set(f * 0.022, -0.068, 0.012);
        cl.rotation.x = Math.PI + 0.28;
        hand.add(cl);
      }
    }
    arms[key + 'Sh'] = sh;
    arms[key + 'El'] = el;
    arms[key + 'Hand'] = hand;
  }

  // ---------- ARTICULATED 8-SEGMENT FISH / DOLPHIN TAIL ----------
  const tailRoot = new THREE.Group();
  tailRoot.position.set(0, -0.10, 0);
  hips.add(tailRoot);

  const tailSegs = [];
  let parent = tailRoot;
  const radii = apex
    ? [0.22, 0.195, 0.168, 0.140, 0.112, 0.088, 0.066, 0.048]
    : [0.165, 0.148, 0.128, 0.108, 0.088, 0.068, 0.050, 0.036];
  const segLen = apex ? 0.175 : 0.155;

  for (let i = 0; i < radii.length; i++) {
    const seg = new THREE.Group();
    if (i > 0) seg.position.y = -segLen;
    parent.add(seg);

    const r0 = radii[i];
    const r1 = radii[Math.min(i + 1, radii.length - 1)] * 0.92;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, segLen * 1.14, 24), scaleMat);
    cyl.scale.set(1.06, 1, 0.72);
    cyl.position.y = -segLen * 0.5;
    cyl.castShadow = cyl.receiveShadow = true;
    seg.add(cyl);

    // Subtle scale ridge ring
    const ridge = new THREE.Mesh(new THREE.TorusGeometry(r0 * 0.98, 0.007, 6, 24), finMat);
    ridge.rotation.x = Math.PI / 2;
    ridge.scale.set(1.06, 0.72, 1);
    ridge.position.y = -segLen * 0.15;
    seg.add(ridge);

    tailSegs.push(seg);
    parent = seg;
  }

  // Tail fluke (rotatable around Y: 0 = horizontal dolphin, PI/2 = vertical fish!)
  const flukePivot = new THREE.Group();
  flukePivot.position.y = -segLen;
  parent.add(flukePivot);

  const fSpan = apex ? 0.44 : 0.34;
  const fShape = new THREE.Shape();
  fShape.moveTo(0, 0);
  fShape.bezierCurveTo(fSpan * 0.45, -0.06, fSpan, -0.22, fSpan * 0.92, -0.38);
  fShape.bezierCurveTo(fSpan * 0.55, -0.32, fSpan * 0.18, -0.24, 0, -0.16);
  fShape.bezierCurveTo(-fSpan * 0.18, -0.24, -fSpan * 0.55, -0.32, -fSpan * 0.92, -0.38);
  fShape.bezierCurveTo(-fSpan, -0.22, -fSpan * 0.45, -0.06, 0, 0);
  const fGeo = new THREE.ExtrudeGeometry(fShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
  fGeo.translate(0, 0, -0.011);
  const flukeMesh = new THREE.Mesh(fGeo, finMat);
  flukePivot.add(flukeMesh);

  // ---------- CONTROL API (purely stateless per-frame!) ----------
  function setTail(phase, { mode = 'fish', amp = 0.22, flukeRoll = null } = {}) {
    // mode 'fish': swings side-to-side (rotation.z), fluke vertical (rotation.y = Math.PI/2)
    // mode 'dolphin': pumps front-to-back (rotation.x), fluke horizontal (rotation.y = 0)
    const targetRoll = flukeRoll !== null ? flukeRoll : (mode === 'dolphin' ? 0 : Math.PI / 2);
    flukePivot.rotation.y = targetRoll;
    for (let i = 0; i < tailSegs.length; i++) {
      const w = Math.sin(phase - i * 0.52) * amp * (0.45 + i * 0.14);
      if (mode === 'dolphin') {
        tailSegs[i].rotation.set(w, 0, 0);
      } else {
        tailSegs[i].rotation.set(0, 0, w);
      }
    }
  }

  function setXray(on, opacity = 0.24) {
    skinMat.transparent = on;
    skinMat.opacity = on ? opacity : 1.0;
    skinMat.depthWrite = !on;
    chestBand.visible = !on;
    skinMat.needsUpdate = true;
  }

  function setLungs(visible, crush = 0) {
    lungsGroup.visible = visible;
    const s = 1 - crush * 0.58;
    leftLung.scale.set(s * (1 - crush * 0.25), 1 - crush * 0.35, s);
    rightLung.scale.set(s * (1 - crush * 0.25), 1 - crush * 0.35, s);
    leftLung.position.x = -0.072 * (1 - crush * 0.32);
    rightLung.position.x = 0.072 * (1 - crush * 0.32);
    lungMat.color.setHex(crush > 0.35 ? 0xff3b30 : 0x00d9ff);
    lungMat.emissive.setHex(crush > 0.35 ? 0xff1e14 : 0x00aaff);
    lungMat.emissiveIntensity = 1.4 + crush * 1.4;
  }

  function setSpine(visible, snap = 0, flashRed = 0) {
    spineGroup.visible = visible;
    for (let i = 0; i < vertebrae.length; i++) {
      const v = vertebrae[i];
      if (i >= 6) {
        const k = (i - 5) / 4;
        v.group.position.x = snap * 0.095 * k;
        v.group.rotation.z = snap * 0.65 * k;
        v.mesh.material.color.setHex(flashRed > 0.1 ? 0xff3b30 : 0xeaf6ff);
        v.mesh.material.emissive.setHex(flashRed > 0.1 ? 0xff1100 : 0x66ccff);
        v.mesh.material.emissiveIntensity = 0.9 + flashRed * 2.4;
      } else {
        v.group.position.x = 0;
        v.group.rotation.z = 0;
      }
    }
  }

  function setBlubber(visible, amount = 1) {
    blubberGroup.visible = visible;
    blubberShell.scale.setScalar(0.85 + 0.15 * amount);
    blubberMat.opacity = 0.34 * amount;
    for (let i = 0; i < ribs.length; i++) {
      const k = Math.max(0, Math.min(1, amount * 1.5 - i * 0.08));
      ribs[i].scale.set(1.15 * (1.35 - 0.35 * k), 0.72 * (1.35 - 0.35 * k), 1);
      ribs[i].visible = k > 0.05;
    }
  }

  function setDolphinRig(visible, amount = 1) {
    dolphinRig.visible = visible;
    dolphinRig.scale.setScalar(0.75 + 0.25 * amount);
  }

  function setSharkEyelids(visible, closed = 0) {
    for (const l of sharkLids) {
      l.mesh.visible = visible;
      // sweep horizontally across the eye
      l.mesh.rotation.y = l.side * (1.2 - closed * 1.2);
    }
  }

  function setSonar(visible, t = 0) {
    sonarGroup.visible = visible;
    for (let i = 0; i < sonarRings.length; i++) {
      const p = ((t * 1.35 + i * 0.25) % 1);
      const sc = 0.5 + p * 6.5;
      sonarRings[i].scale.setScalar(sc);
      sonarRings[i].position.z = p * 0.85;
      sonarRings[i].material.opacity = Math.sin(p * Math.PI) * 0.85;
    }
  }

  return {
    root, hips, torso, neck, head, mouthGroup, hairGroup, arms, tailRoot, flukePivot,
    setTail, setXray, setLungs, setSpine, setBlubber, setDolphinRig, setSharkEyelids, setSonar,
  };
}

export function makePressureArrows() {
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const arrows = [];
  const dirs = [
    [-1, 0.2, 0.3], [1, 0.2, 0.3],
    [-1, -0.25, 0.2], [1, -0.25, 0.2],
    [0, 0.55, 0.35], [0, -0.55, 0.35],
  ];
  for (const [dx, dy, dz] of dirs) {
    const a = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.18, 10), m);
    shaft.position.y = 0.12;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.095, 12), m);
    tip.position.y = 0.0;
    tip.rotation.x = Math.PI;
    a.add(shaft, tip);
    const v = new THREE.Vector3(dx, dy, dz).normalize();
    a.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    g.add(a);
    arrows.push({ group: a, dir: v });
  }
  return {
    group: g,
    setProgress(p) {
      for (const a of arrows) {
        const dist = 0.58 - p * 0.34;
        a.group.position.copy(a.dir).multiplyScalar(dist);
      }
    },
  };
}

export function makeKelpBundle() {
  const g = new THREE.Group();
  const mat1 = new THREE.MeshStandardMaterial({ color: 0x268a44, roughness: 0.65, side: THREE.DoubleSide });
  const mat2 = new THREE.MeshStandardMaterial({ color: 0x38b35a, roughness: 0.6, side: THREE.DoubleSide });
  const stalks = [];
  for (let i = 0; i < 10; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.22 + (i % 3) * 0.06, 0.008), i % 2 ? mat1 : mat2);
    s.position.set((i - 4.5) * 0.028, 0.0, (i % 3 - 1) * 0.03);
    s.rotation.z = (i - 4.5) * 0.14;
    g.add(s);
    stalks.push(s);
  }
  return {
    group: g,
    wave(t) {
      for (let i = 0; i < stalks.length; i++) {
        stalks[i].rotation.z = (i - 4.5) * 0.14 + Math.sin(t * 6 + i) * 0.14;
      }
    },
  };
}
